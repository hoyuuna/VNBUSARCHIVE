import { isBannedProfile, parsePositiveSafeInt } from '../../src/api-security.js';

export async function onRequest(context) {
    const { request, env, params } = context;
    const rawId = params.id;
    const photoId = parsePositiveSafeInt(rawId);

    const url = new URL(request.url);
    const indexReq = new Request(url.origin + '/', { method: 'GET' });

    const photoPromise = (photoId && env.SUPABASE_URL && env.SUPABASE_KEY)
        ? (async () => {
            try {
                const query = new URLSearchParams({
                    select: 'url, license_plate, operator, route_no, vehicles(model), profiles(username, ban_status)',
                    status: 'eq.approved',
                    id: `eq.${photoId}`,
                    limit: '1'
                });
                const res = await fetch(`${env.SUPABASE_URL}/rest/v1/photos?${query.toString()}`, {
                    headers: {
                        'apikey': env.SUPABASE_KEY,
                        'Accept': 'application/json',
                        'Origin': 'https://www.vnbusarchive.io.vn',
                        'Referer': 'https://www.vnbusarchive.io.vn/'
                    }
                });
                if (!res.ok) return null;
                const data = await res.json();
                const photo = Array.isArray(data) && data.length > 0 ? data[0] : null;
                if (!photo || isBannedProfile(photo.profiles)) return null;
                return photo;
            } catch {
                return null;
            }
        })()
        : Promise.resolve(null);

    const [response, photo] = await Promise.all([env.ASSETS.fetch(indexReq), photoPromise]);
    if (!response.ok) return response;

    const canonicalUrl = `https://www.vnbusarchive.io.vn/photo/${encodeURIComponent(photoId || rawId || '')}`;
    let title = 'Ảnh xe | VNBUSARCHIVE';
    let desc = 'Xem ảnh xe buýt/xe khách trên VNBUSARCHIVE - Dự án lưu trữ ảnh xe buýt phi lợi nhuận.';
    let imageUrl = 'https://www.vnbusarchive.io.vn/media/banner.png';

    if (photo) {
        const model = photo.vehicles?.model || 'Đang cập nhật';
        const plate = photo.license_plate || 'Không rõ biển số';
        title = `${plate} - ${model} | VNBUSARCHIVE`;
        const parts = [
            photo.route_no && photo.route_no !== '---' ? `Tuyến ${photo.route_no}` : '',
            photo.operator ? `Đơn vị: ${photo.operator}` : '',
            photo.profiles?.username ? `Bởi ${photo.profiles.username}` : ''
        ].filter(Boolean);
        desc = parts.length > 0 ? `${parts.join(' | ')} | Xem ảnh ${plate}` : desc;
        if (typeof photo.url === 'string' && photo.url.startsWith('https://')) {
            imageUrl = photo.url;
        }
    }

    return new HTMLRewriter()
        .on('title', { element(e) { e.setInnerContent(title); } })
        .on('link[rel="canonical"]', { element(e) { e.setAttribute('href', canonicalUrl); } })
        .on('meta[property="og:url"]', { element(e) { e.setAttribute('content', canonicalUrl); } })
        .on('meta[name="twitter:url"]', { element(e) { e.setAttribute('content', canonicalUrl); } })
        .on('meta[property="og:title"]', { element(e) { e.setAttribute('content', title); } })
        .on('meta[name="twitter:title"]', { element(e) { e.setAttribute('content', title); } })
        .on('meta[property="og:description"]', { element(e) { e.setAttribute('content', desc); } })
        .on('meta[name="twitter:description"]', { element(e) { e.setAttribute('content', desc); } })
        .on('meta[name="description"]', { element(e) { e.setAttribute('content', desc); } })
        .on('meta[property="og:image"]', { element(e) { e.setAttribute('content', imageUrl); } })
        .on('meta[name="twitter:image"]', { element(e) { e.setAttribute('content', imageUrl); } })
        .on('meta[name="twitter:card"]', { element(e) { e.setAttribute('content', 'summary_large_image'); } })
        .transform(response);
}
