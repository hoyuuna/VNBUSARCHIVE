import { createClient } from '@supabase/supabase-js'

// Dùng đúng tên biến môi trường trong ảnh của bạn
const supabase = createClient(
  process.env.SUPABASE_URL, 
  process.env.SUPABASE_ANON_KEY
);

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
    const photos = await fetchAllData('photos', 'id', { column: 'status', value: 'approved' });
    const vehicles = await fetchAllData('vehicles', 'license_plate');

    let xml = `<?xml version="1.0" encoding="UTF-8"?>
    <urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
      <url><loc>https://vnbusarchive.qzz.io/</loc><priority>1.0</priority></url>
    `;

    photos.forEach(p => {
      xml += `<url><loc>https://vnbusarchive.qzz.io/photo/${p.id}</loc><priority>0.8</priority></url>`;
    });

    vehicles.forEach(v => {
      xml += `<url><loc>https://vnbusarchive.qzz.io/vehicle/${encodeURIComponent(v.license_plate)}</loc><priority>0.9</priority></url>`;
    });

    xml += `</urlset>`;

    // Set cache 24h để tiết kiệm request cho database của bạn
    res.setHeader('Cache-Control', 'public, s-maxage=86400, stale-while-revalidate=43200');
    res.setHeader('Content-Type', 'text/xml');
    
    res.status(200).send(xml);

  } catch (error) {
    console.error("Lỗi tạo sitemap:", error);
    res.status(500).end();
  }
}
