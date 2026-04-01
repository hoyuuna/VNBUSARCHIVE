import { createClient } from '@supabase/supabase-js'

export default async function handler(req, res) {
  const supabase = createClient('URL_CUA_BAN', 'KEY_CUA_BAN');
  
  // Lấy danh sách ID ảnh và Biển số xe
  const { data: photos } = await supabase.from('photos').select('id').eq('status', 'approved');
  const { data: vehicles } = await supabase.from('vehicles').select('license_plate');

  let xml = `<?xml version="1.0" encoding="UTF-8"?>
  <urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
    <url><loc>https://vnbusarchive.qzz.io/</loc><priority>1.0</priority></url>
  `;

  photos?.forEach(p => {
    xml += `<url><loc>https://vnbusarchive.qzz.io/photo/${p.id}</loc><priority>0.8</priority></url>`;
  });

  vehicles?.forEach(v => {
    xml += `<url><loc>https://vnbusarchive.qzz.io/vehicle/${encodeURIComponent(v.license_plate)}</loc><priority>0.9</priority></url>`;
  });

  xml += `</urlset>`;

  res.setHeader('Content-Type', 'text/xml');
  res.status(200).send(xml);
}
