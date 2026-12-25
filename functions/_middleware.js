const STATIC_PAGE_META = {
    '/hbds-map': {
        title: 'HBDS Map | VNBUSARCHIVE',
        desc: 'Bản đồ theo dõi xe buýt trực tuyến cho trò chơi HanoiBus Driving Simulator (HBDS) trên VNBUSARCHIVE.'
    },
    '/map': {
        title: 'Bản đồ | VNBUSARCHIVE',
        desc: 'Bản đồ điểm chụp, khu vực hạn chế và thời tiết cho cộng đồng xe buýt Việt Nam.'
    },
    '/search': {
        title: 'Tìm kiếm | VNBUSARCHIVE',
        desc: 'Tra cứu biển số xe, tuyến đường, đơn vị vận hành và dòng xe buýt tại Việt Nam.'
    },
    '/leaderboard': {
        title: 'Bảng xếp hạng đóng góp | VNBUSARCHIVE',
        desc: 'Bảng xếp hạng các thành viên đóng góp hình ảnh xe buýt tiêu biểu trên VNBUSARCHIVE.'
    },
    '/upload': {
        title: 'Đăng tải ảnh | VNBUSARCHIVE',
        desc: 'Đóng góp hình ảnh xe buýt, xe khách vào kho lưu trữ dữ liệu mở VNBUSARCHIVE.'
    },
    '/support-us': {
        title: 'Ủng hộ chúng tôi | VNBUSARCHIVE',
        desc: 'Đồng hành và ủng hộ duy trì dự án lưu trữ ảnh xe buýt phi lợi nhuận VNBUSARCHIVE.'
    },
    '/contact': {
        title: 'Liên hệ hỗ trợ | VNBUSARCHIVE',
        desc: 'Gửi yêu cầu hỗ trợ, góp ý hoặc báo cáo vi phạm đến đội ngũ VNBUSARCHIVE.'
    },
    '/help': {
        title: 'Trung tâm hỗ trợ | VNBUSARCHIVE',
        desc: 'Hướng dẫn sử dụng, quy định kiểm duyệt và giải đáp thắc mắc trên VNBUSARCHIVE.'
    },
    '/tos': {
        title: 'Chính sách & Điều khoản | VNBUSARCHIVE',
        desc: 'Chính sách bảo mật, bản quyền và các điều khoản khi sử dụng website.'
    },
    '/ar': {
        title: 'Quy định kiểm duyệt | VNBUSARCHIVE',
        desc: 'Điều kiện và tiêu chuẩn để ảnh được duyệt đăng tải lên hệ thống.'
    },
    '/cr': {
        title: 'Tiêu chuẩn bình luận | VNBUSARCHIVE',
        desc: 'Quy tắc ứng xử và tiêu chuẩn khi bình luận trên hệ thống.'
    },
    '/intro': {
        title: 'Giới thiệu dự án | VNBUSARCHIVE',
        desc: 'Tổng quan về mục tiêu, phạm vi và cách VNBUSARCHIVE hoạt động.'
    },
    '/profile': {
        title: 'Tài khoản của tôi | VNBUSARCHIVE',
        desc: 'Xem hồ sơ, thống kê đóng góp và bộ sưu tập ảnh của bạn trên VNBUSARCHIVE.'
    },
    '/profile/route': {
        title: "VNBA Route '26 | VNBUSARCHIVE",
        desc: 'Nhìn lại hành trình bấm máy và lưu trữ xe buýt trong năm của bạn trên VNBUSARCHIVE.'
    },
    '/profile/comments': {
        title: 'Quản lý bình luận | VNBUSARCHIVE',
        desc: 'Theo dõi và quản lý bình luận trên các bức ảnh của bạn tại VNBUSARCHIVE.'
    },
    '/auth': {
        title: 'Xác thực | VNBUSARCHIVE',
        desc: 'Đăng nhập hoặc tạo tài khoản để tham gia đóng góp cùng cộng đồng VNBUSARCHIVE.'
    },
    '/login': {
        title: 'Xác thực | VNBUSARCHIVE',
        desc: 'Đăng nhập hoặc tạo tài khoản để tham gia đóng góp cùng cộng đồng VNBUSARCHIVE.'
    },
    '/admin': {
        title: 'Quản trị hệ thống | VNBUSARCHIVE',
        desc: 'Khu vực kiểm duyệt và quản trị hệ thống VNBUSARCHIVE.'
    },
    '/admin/poster': {
        title: 'Poster Studio | VNBUSARCHIVE',
        desc: 'Công cụ thiết kế poster và banner chính thức của VNBUSARCHIVE.'
    }
};

export async function onRequest(context) {
    const { request, env, next } = context;
    const url = new URL(request.url);

    // Chuyển hướng subdomain hbds-map.vnbusarchive.io.vn về trang chính để dùng chung phiên đăng nhập & cài đặt
    if (url.hostname.toLowerCase() === 'hbds-map.vnbusarchive.io.vn') {
        return Response.redirect('https://vnbusarchive.io.vn/hbds-map', 302);
    }

    // Đồng bộ thẻ Open Graph / Twitter Card (<Tên trang> | VNBUSARCHIVE) cho mọi trang tĩnh SPA
    const normPath = (url.pathname.length > 1 && url.pathname.endsWith('/'))
        ? url.pathname.replace(/\/+$/, '')
        : url.pathname;
    const lookupPath = normPath === '/hbds-map.html' ? '/hbds-map' : (/^\/profile\/route\/\d{4}$/.test(normPath) ? '/profile/route' : normPath);
    const pageMeta = STATIC_PAGE_META[lookupPath];

    if (pageMeta) {
        try {
            const indexRes = await env.ASSETS.fetch(new URL('/', request.url));
            const canonicalUrl = `https://www.vnbusarchive.io.vn${lookupPath}`;
            const rewritten = new HTMLRewriter()
                .on('title', { element(e) { e.setInnerContent(pageMeta.title); } })
                .on('link[rel="canonical"]', { element(e) { e.setAttribute('href', canonicalUrl); } })
                .on('meta[name="description"]', { element(e) { e.setAttribute('content', pageMeta.desc); } })
                .on('meta[property="og:url"]', { element(e) { e.setAttribute('content', canonicalUrl); } })
                .on('meta[property="og:title"]', { element(e) { e.setAttribute('content', pageMeta.title); } })
                .on('meta[property="og:description"]', { element(e) { e.setAttribute('content', pageMeta.desc); } })
                .on('meta[name="twitter:url"]', { element(e) { e.setAttribute('content', canonicalUrl); } })
                .on('meta[name="twitter:title"]', { element(e) { e.setAttribute('content', pageMeta.title); } })
                .on('meta[name="twitter:description"]', { element(e) { e.setAttribute('content', pageMeta.desc); } })
                .transform(indexRes);

            const headers = new Headers(rewritten.headers);
            headers.set('Content-Type', 'text/html; charset=utf-8');
            headers.set('Cache-Control', 'no-cache, no-store, must-revalidate');
            return new Response(rewritten.body, {
                status: rewritten.status,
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
