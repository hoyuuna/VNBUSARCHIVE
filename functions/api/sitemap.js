import { createClient } from '@supabase/supabase-js';
import { INTERNAL_SB_OPTS } from '../../src/api-security.js';

const CANONICAL_BASE = 'https://www.vnbusarchive.io.vn';

const escapeXML = (str) => {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
};

async function fetchApprovedPlates(supabase) {
  const step = 1000;
  const maxPages = 20;
  const batchSize = 2;
  const plates = new Set();

  for (let startPage = 0; startPage < maxPages; startPage += batchSize) {
    const pagePromises = [];
    for (let j = 0; j < batchSize && (startPage + j) < maxPages; j++) {
      const i = startPage + j;
      const from = i * step;
      const to = from + step - 1;
      pagePromises.push(
        supabase
          .from('vehicles')
          .select('license_plate, merged_into, photos!inner(id)')
          .eq('photos.status', 'approved')
          .is('merged_into', null)
          .order('license_plate', { ascending: true })
          .range(from, to)
      );
    }

    const results = await Promise.all(pagePromises);
    let reachedEnd = false;
    for (const res of results) {
      if (res.error) throw new Error('Sitemap query failed');
      if (!res.data || res.data.length === 0) {
        reachedEnd = true;
        break;
      }
      for (const v of res.data) {
        if (v && v.license_plate && !v.merged_into) plates.add(v.license_plate);
      }
      if (res.data.length < step) {
        reachedEnd = true;
        break;
      }
    }
    if (reachedEnd) break;
  }
  return Array.from(plates);
}

export async function onRequest(context) {
  const { request, env } = context;

  // Reject non-GET/HEAD requests so attackers cannot bypass caches.default via POST
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return new Response('Method Not Allowed', { status: 405 });
  }

  // Canonical cache key (strips arbitrary query strings & ignores forged Host/X-Forwarded-Proto)
  const cache = (typeof caches !== 'undefined' && caches.default) ? caches.default : null;
  const cacheKey = new Request(`${CANONICAL_BASE}/sitemap.xml`, { method: 'GET' });
  if (cache) {
    const cachedResponse = await cache.match(cacheKey);
    if (cachedResponse) return cachedResponse;
  }

  const key = env.SUPABASE_KEY || env.SUPABASE_ANON_KEY || env.SUPABASE_SERVICE_ROLE_KEY;
  if (!env.SUPABASE_URL || !key) {
    return new Response('', { status: 500, headers: { 'Cache-Control': 'no-store' } });
  }
  const supabase = createClient(env.SUPABASE_URL, key, INTERNAL_SB_OPTS);

  try {
    const plates = await fetchApprovedPlates(supabase);
    if (plates.length === 0) {
      throw new Error('Sitemap vehicles query returned empty result');
    }

    const xmlChunks = [
      `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">`,
      `\n  <url>\n    <loc>${CANONICAL_BASE}/</loc>\n    <priority>1.0</priority>\n    <changefreq>daily</changefreq>\n  </url>`
    ];

    for (const plate of plates) {
      xmlChunks.push(
        `\n  <url>\n    <loc>${escapeXML(`${CANONICAL_BASE}/vehicle/${encodeURIComponent(plate)}`)}</loc>\n    <priority>0.8</priority>\n    <changefreq>weekly</changefreq>\n  </url>`
      );
    }
    xmlChunks.push('\n</urlset>');

    const response = new Response(xmlChunks.join(''), {
      status: 200,
      headers: {
        'Cache-Control': 'public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400',
        'Content-Type': 'application/xml; charset=utf-8'
      }
    });

    if (cache) {
      context.waitUntil(cache.put(cacheKey, response.clone()));
    }
    return response;
  } catch (error) {
    console.error('Lỗi tạo sitemap:', error.message);
    return new Response('', { status: 500, headers: { 'Cache-Control': 'no-store' } });
  }
}
