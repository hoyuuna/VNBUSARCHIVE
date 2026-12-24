export async function onRequest(context) {
    const { request, env, next } = context;
    const url = new URL(request.url);

    // Chuyển hướng subdomain hbds-map.vnbusarchive.io.vn về trang chính để dùng chung phiên đăng nhập & cài đặt
    if (url.hostname.toLowerCase() === 'hbds-map.vnbusarchive.io.vn') {
        return Response.redirect('https://vnbusarchive.io.vn/hbds-map', 302);
    }

    // Luôn trả về SPA root HTML với no-store cho /hbds-map (phá cache tĩnh cũ của Cloudflare Edge)
    // Lưu ý: Cloudflare Pages redirect /index.html -> / (308 body rỗng), nên phải fetch '/'!
    if (url.pathname === '/hbds-map' || url.pathname === '/hbds-map/' || url.pathname === '/hbds-map.html') {
        try {
            const indexRes = await env.ASSETS.fetch(new URL('/', request.url));
            const headers = new Headers(indexRes.headers);
            headers.set('Content-Type', 'text/html; charset=utf-8');
            headers.set('Cache-Control', 'no-cache, no-store, must-revalidate');
            return new Response(indexRes.body, {
                status: indexRes.status,
                headers
            });
        } catch (err) {}
    }

    // Xử lý fallback cho các bundle JS (app.*.js hoặc app.js)
    // Ngăn chặn triệt để lỗi Cloudflare Pages trả về text/html index.html khi bundle cũ bị yêu cầu
    if (/^\/app(\.[0-9a-f]+)?\.js$/i.test(url.pathname)) {
        try {
            const assetRes = await env.ASSETS.fetch(request);
            const contentType = assetRes.headers.get('content-type') || '';
            
            // Nếu tìm thấy asset tĩnh thực sự và là JS, trả về ngay
            if (assetRes.status === 200 && (contentType.includes('javascript') || contentType.includes('application/x-javascript'))) {
                return assetRes;
            }
        } catch (e) {}

        // Nếu file bị thiếu hoặc Cloudflare SPA trả về fallback text/html:
        // Luôn trả về nội dung của /app.js mới nhất với MIME type application/javascript
        try {
            const fallbackReq = new Request(new URL('/app.js', request.url), request);
            const fallbackRes = await env.ASSETS.fetch(fallbackReq);
            const headers = new Headers(fallbackRes.headers);
            headers.set('Content-Type', 'application/javascript; charset=utf-8');
            headers.set('Cache-Control', 'no-cache, no-store, must-revalidate');

            return new Response(fallbackRes.body, {
                status: 200,
                statusText: 'OK',
                headers
            });
        } catch (err) {
            return new Response('console.error("Failed to load app fallback");', {
                status: 200,
                headers: { 'Content-Type': 'application/javascript; charset=utf-8' }
            });
        }
    }

    return next();
}
