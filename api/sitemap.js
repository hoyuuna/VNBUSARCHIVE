import { createClient } from '@supabase/supabase-js'

const supabase = createClient(
  process.env.SUPABASE_URL, 
  process.env.SUPABASE_ANON_KEY
);

// Hàm chống lỗi XML cực kỳ quan trọng khi gộp nhiều dữ liệu text
const escapeXML = (str) => {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
};

async function fetchAllData(table, select, conditions = {}) {
  let allData = [];
  let from = 0;
  const step = 1000;
  let hasMore = true;

  while (hasMore) {
    let query = supabase.from(table).select(select).range(from, from + step - 1);
    
    if (conditions.column && conditions.value) {
      query = query.eq(conditions.column, conditions.value);
    }

    const { data, error } = await query;

    if (error) {
      console.error(`Lỗi khi lấy dữ liệu bảng ${table}:`, error);
      break;
    }

    if (data && data.length > 0) {
      allData = [...allData, ...data];
      from += step;
      if (data.length < step) hasMore = false; 
    } else {
      hasMore = false;
    }
  }

  return allData;
}

export default async function handler(req, res) {
  try {
    // NÂNG CẤP VŨ TRỤ: Lấy TẤT CẢ các cột có ích cho SEO từ bảng photos
    const photos = await fetchAllData(
      'photos', 
      'id, url, license_plate, location, note, route_no, operator, type, model', 
      { column: 'status', value: 'approved' }
    );
    const vehicles = await fetchAllData('vehicles', 'license_plate');

    let xml = `<?xml version="1.0" encoding="UTF-8"?>
    <urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
            xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
      <url>
        <loc>https://vnbusarchive.qzz.io/</loc>
        <priority>1.0</priority>
      </url>
    `;

    photos.forEach(p => {
      // 1. GÓI GHÉM TIÊU ĐỀ (Title): Xe buýt [Biển số] - Tuyến [Tuyến] - [Loại xe]
      let titleParts = [`Xe buýt ${p.license_plate}`];
      if (p.route_no) titleParts.push(`Tuyến ${p.route_no}`);
      if (p.model) titleParts.push(p.model);
      const title = titleParts.join(' - '); // Ví dụ: Xe buýt 29B-123.45 - Tuyến 01 - Thaco TB120S

      // 2. GÓI GHÉM MÔ TẢ (Caption): Đơn vị vận hành, loại xe, ghi chú...
      let captionParts = [];
      if (p.operator) captionParts.push(`Đơn vị vận hành: ${p.operator}`);
      if (p.type) captionParts.push(`Loại xe: ${p.type}`);
      if (p.note) captionParts.push(`Ghi chú: ${p.note}`);
      const caption = captionParts.join('. '); // Ví dụ: Đơn vị vận hành: VinBus. Loại xe: Xe điện.

      xml += `
      <url>
        <loc>https://vnbusarchive.qzz.io/photo/${p.id}</loc>
        <priority>0.8</priority>
        <image:image>
          <image:loc>${escapeXML(p.url)}</image:loc>
          <image:title>${escapeXML(title)}</image:title>
          ${caption ? `<image:caption>${escapeXML(caption)}</image:caption>` : ''}
          ${p.location ? `<image:geo_location>${escapeXML(p.location)}</image:geo_location>` : ''}
        </image:image>
      </url>`;
    });

    // Sitemap cho trang thông tin xe (giữ nguyên)
    vehicles.forEach(v => {
      xml += `
      <url>
        <loc>https://vnbusarchive.qzz.io/vehicle/${encodeURIComponent(v.license_plate)}</loc>
        <priority>0.9</priority>
      </url>`;
    });

    xml += `\n    </urlset>`;

    res.setHeader('Cache-Control', 'public, s-maxage=86400, stale-while-revalidate=43200');
    res.setHeader('Content-Type', 'text/xml');
    
    res.status(200).send(xml);

  } catch (error) {
    console.error("Lỗi tạo sitemap:", error);
    res.status(500).end();
  }
}
