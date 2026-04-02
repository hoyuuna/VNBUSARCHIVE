import { createClient } from '@supabase/supabase-js'

// [TÙY CHỌN QUAN TRỌNG] Nếu bạn deploy trên Vercel bằng Next.js, 
// Dòng này tăng thời gian sống của API lên 60 giây (mặc định Vercel Free chỉ cho 10s là timeout)
export const maxDuration = 60; 

const supabase = createClient(
  process.env.SUPABASE_URL, 
  process.env.SUPABASE_ANON_KEY
);

// Hàm chống lỗi XML (Giữ nguyên - Rất nhanh rồi)
const escapeXML = (str) => {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
};

// Hàm làm sạch biển số để hiển thị Tiêu đề ảnh (Giữ nguyên)
const cleanLicensePlateForDisplay = (plate) => {
  if (!plate) return '';
  return plate.replace(/-\d+$/, '');
};

// Hàm lấy data theo Batch (Vòng lặp)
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
      console.error(`Lỗi lấy dữ liệu ${table}:`, error);
      break;
    }

    if (data && data.length > 0) {
      allData.push(...data); // Dùng push spread nhanh hơn concat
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
    // 🚀 TỐI ƯU 1: CHẠY SONG SONG 2 TRUY VẤN
    // Thay vì mất 4s (2s cho photos + 2s cho vehicles), bây giờ chỉ mất tổng 2s.
    const [photos, vehicles] = await Promise.all([
      fetchAllData(
        'photos', 
        'id, url, license_plate, location, note, route_no, operator, type, model, vehicles(route_no, operator, model, type)', 
        { column: 'status', value: 'approved' }
      ),
      fetchAllData('vehicles', 'license_plate')
    ]);

    // 🚀 TỐI ƯU 2: SỬ DỤNG MẢNG (ARRAY) ĐỂ BUILD XML THAY VÌ CỘNG CHUỖI (+=)
    // Giúp server không bị treo RAM khi xử lý hàng chục ngàn URL
    const xmlChunks = [];

    xmlChunks.push(`<?xml version="1.0" encoding="UTF-8"?>
    <urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
            xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
      <url>
        <loc>https://vnbusarchive.qzz.io/</loc>
        <priority>1.0</priority>
      </url>`);

    // Duyệt danh sách Photos
    photos.forEach(p => {
      const vData = p.vehicles || {}; 
      const routeInfo = p.route_no || vData.route_no;
      const operatorInfo = p.operator || vData.operator;
      const modelInfo = p.model || vData.model;
      
      const displayPlate = cleanLicensePlateForDisplay(p.license_plate);
      
      let titleParts = [`Xe buýt ${displayPlate}`];
      if (routeInfo) titleParts.push(`Tuyến ${routeInfo}`);
      if (modelInfo) titleParts.push(modelInfo);
      const title = titleParts.join(' - '); 

      let captionParts = [];
      if (operatorInfo) captionParts.push(`Đơn vị vận hành: ${operatorInfo}`);
      if (modelInfo) captionParts.push(`Model xe: ${modelInfo}`); 
      if (p.note) captionParts.push(`Ghi chú: ${p.note}`);
      const caption = captionParts.join('. '); 

      xmlChunks.push(`
      <url>
        <loc>https://vnbusarchive.qzz.io/photo/${p.id}</loc>
        <priority>0.8</priority>
        <image:image>
          <image:loc>${escapeXML(p.url)}</image:loc>
          <image:title>${escapeXML(title)}</image:title>
          ${caption ? `<image:caption>${escapeXML(caption)}</image:caption>` : ''}
          ${p.location ? `<image:geo_location>${escapeXML(p.location)}</image:geo_location>` : ''}
        </image:image>
      </url>`);
    });

    // Duyệt danh sách Vehicles (Giữ nguyên Link chứa biển định danh -1, -2)
    vehicles.forEach(v => {
      xmlChunks.push(`
      <url>
        <loc>https://vnbusarchive.qzz.io/vehicle/${encodeURIComponent(v.license_plate)}</loc>
        <priority>0.9</priority>
      </url>`);
    });

    xmlChunks.push(`\n    </urlset>`);

    // Ép mảng thành 1 chuỗi Text duy nhất cực nhanh
    const finalXML = xmlChunks.join(''); 

    // Gửi headers Cache (Rất quan trọng để bot Google không bắt server tính toán lại liên tục)
    res.setHeader('Cache-Control', 'public, s-maxage=86400, stale-while-revalidate=43200');
    res.setHeader('Content-Type', 'text/xml');
    
    res.status(200).send(finalXML);

  } catch (error) {
    console.error("Lỗi tạo sitemap:", error);
    res.status(500).end();
  }
}
