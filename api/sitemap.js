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
    // FIX QUAN TRỌNG: Dùng Supabase Join để kéo luôn dữ liệu từ bảng vehicles sang.
    // Lấy các cột ở photos, đồng thời lấy route_no, operator, model, type từ bảng vehicles thông qua license_plate
    const photos = await fetchAllData(
      'photos', 
      'id, url, license_plate, location, note, route_no, operator, type, model, vehicles(route_no, operator, model, type)', 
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
      // Ưu tiên lấy dữ liệu từ bảng photos (nếu có ghi đè), nếu rỗng thì lấy từ bảng vehicles gốc
      const vData = p.vehicles || {}; // Tránh lỗi undefined nếu không match được xe
      const routeInfo = p.route_no || vData.route_no;
      const operatorInfo = p.operator || vData.operator;
      const modelInfo = p.model || vData.model;
      
      // 1. GÓI GHÉM TIÊU ĐỀ (Title): Xe buýt [Biển số] - Tuyến [Tuyến] - [Model xe]
      let titleParts = [`Xe buýt ${p.license_plate}`];
      if (routeInfo) titleParts.push(`Tuyến ${routeInfo}`);
      if (modelInfo) titleParts.push(modelInfo);
      const title = titleParts.join(' - '); 

      // 2. GÓI GHÉM MÔ TẢ (Caption): Đơn vị vận hành, Model xe, ghi chú...
      let captionParts = [];
      if (operatorInfo) captionParts.push(`Đơn vị vận hành: ${operatorInfo}`);
      
      // Đã đổi từ Loại xe thành Model xe theo yêu cầu
      if (modelInfo) captionParts.push(`Model xe: ${modelInfo}`); 
      
      if (p.note) captionParts.push(`Ghi chú: ${p.note}`);
      const caption = captionParts.join('. '); 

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

    // Sitemap cho trang thông tin xe 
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
