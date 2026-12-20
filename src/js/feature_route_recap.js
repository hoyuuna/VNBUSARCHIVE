/**
 * ============================================================================
 * [FEATURE: VNBA ROUTE 'YY — DEDICATED PAGE YEAR-IN-REVIEW STORY RECAP]
 * ============================================================================
 * Trang riêng tại /profile/route (và /profile/route/YYYY), nút mở chỉ hiện trong /profile.
 * Phong cách Editorial Dark Zinc + Transit Boarding Pass + Slow Choreographed Motion.
 * Thẻ tổng kết cuối cùng WYSIWYG 100% giống hệt ảnh 1080x1920 PNG tải về (đủ biểu đồ 12 tháng).
 * ============================================================================
 */
(function () {
    'use strict';

    const ROOT_ID = 'vnba-route-recap-page-root';
    const STYLE_ID = 'vnba-route-recap-style';
    const AUTO_ADVANCE_MS = 10200;

    const state = {
        isActive: false,
        year: 2026,
        slides: [],
        idx: 0,
        data: null,
        timerId: null,
        remainingMs: AUTO_ADVANCE_MS,
        slideStartedAt: 0,
        paused: false,
        holdTimer: null,
        justLockedPause: false,
        touchStartX: 0,
        touchStartY: 0,
        keyHandler: null,
        countRafs: [],
        rouletteTimers: []
    };

    function getVnDate() {
        return new Date(Date.now() + 7 * 3600000);
    }

    function getTargetYear() {
        const vn = getVnDate();
        const y = vn.getUTCFullYear();
        const m = vn.getUTCMonth() + 1;
        return (m === 1) ? (y - 1) : y;
    }

    function isSeasonActive() {
        const vn = getVnDate();
        const m = vn.getUTCMonth() + 1;
        const d = vn.getUTCDate();
        return (m === 12 && d >= 15) || (m === 1 && d <= 10);
    }

    function getTitle(year) {
        const y = year || getTargetYear();
        return `VNBA Route '${String(y).slice(-2)}`;
    }

    function fmtNum(n) {
        return new Intl.NumberFormat('vi-VN').format(Number(n) || 0);
    }

    function esc(s) {
        if (window.app && app.utils && app.utils.escapeHtml) return app.utils.escapeHtml(String(s ?? ''));
        return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    }

    function escAttr(s) {
        if (window.app && app.utils && app.utils.escapeAttr) return app.utils.escapeAttr(String(s ?? ''));
        return esc(s);
    }

    function isViewStillOpen() {
        const sec = document.getElementById('route-recap-view');
        return Boolean(state.isActive && sec && sec.classList.contains('active'));
    }

    function ensureStyles() {
        const existing = document.getElementById(STYLE_ID);
        if (existing) existing.remove();
        const style = document.createElement('style');
        style.id = STYLE_ID;
        style.textContent = `
            @keyframes vnbaRecapReveal {
                0%   { opacity: 0; transform: translateY(18px); filter: blur(4px); }
                100% { opacity: 1; transform: none; filter: none; }
            }
            @keyframes vnbaRecapScaleIn {
                0%   { opacity: 0; transform: scale(0.94) translateY(12px); filter: blur(3px); }
                100% { opacity: 1; transform: none; filter: none; }
            }
            @keyframes vnbaRecapKenBurns {
                0%   { transform: scale(1.02) translate3d(0, 0, 0); }
                100% { transform: scale(1.13) translate3d(-1.5%, -1.5%, 0); }
            }
            @keyframes vnbaRecapLineDraw {
                0%   { transform: scaleX(0); opacity: 0.3; }
                100% { transform: scaleX(1); opacity: 1; }
            }
            @keyframes vnbaRecapBarRise {
                0%   { transform: scaleY(0); opacity: 0.2; }
                100% { transform: scaleY(1); opacity: 1; }
            }
            @keyframes vnbaRecapProgress {
                from { width: 0%; }
                to   { width: 100%; }
            }
            #${ROOT_ID} .recap-kenburns {
                animation: vnbaRecapKenBurns 11s ease-out forwards;
                will-change: transform;
            }
            @keyframes vnbaRecapBoom {
                0%   { opacity: 0; transform: scale(0.82) translateY(22px); filter: blur(10px); }
                62%  { opacity: 1; transform: scale(1.035) translateY(-2px); filter: blur(0); }
                100% { opacity: 1; transform: none; filter: none; }
            }
            @keyframes vnbaRecapBgUnblur {
                0%   { filter: blur(18px) brightness(0.42); transform: scale(1.12); }
                100% { filter: none; transform: scale(1.04); }
            }
            @keyframes vnbaRecapTeaseDots {
                0%, 100% { opacity: 0.35; }
                50%      { opacity: 1; }
            }
            @keyframes vnbaRecapSlotLock {
                0%   { transform: scale(0.95); }
                52%  { transform: scale(1.045); }
                100% { transform: none; }
            }
            @keyframes vnbaRecapSlotSheen {
                0%   { transform: translateX(-140%) skewX(-22deg); }
                100% { transform: translateX(260%) skewX(-22deg); }
            }
            #${ROOT_ID} .recap-slot-shell {
                position: relative;
                overflow: hidden;
                border-radius: 14px;
                padding: 10px 16px;
                background: rgba(24, 24, 27, 0.52);
                border: 1px solid rgba(255, 255, 255, 0.16);
                transition: background-color 0.42s cubic-bezier(0.16, 1, 0.3, 1),
                            border-color 0.42s cubic-bezier(0.16, 1, 0.3, 1),
                            color 0.35s ease,
                            box-shadow 0.42s ease;
            }
            #${ROOT_ID} .recap-slot-shell.is-locked {
                background: rgba(255, 255, 255, 0.14);
                border-color: rgba(255, 255, 255, 0.45);
                box-shadow: 0 12px 32px rgba(0, 0, 0, 0.42), inset 0 1px 0 rgba(255, 255, 255, 0.28);
                animation: vnbaRecapSlotLock 0.45s cubic-bezier(0.16, 1, 0.3, 1) both;
            }
            #${ROOT_ID} .recap-slot-shell.recap-slot-route {
                display: inline-block;
                background: rgba(24, 24, 27, 0.72);
                color: #fafafa;
            }
            #${ROOT_ID} .recap-slot-shell.recap-slot-route.is-locked {
                background: #fafafa;
                border-color: #fafafa;
                color: #09090b;
                box-shadow: 0 14px 36px rgba(0, 0, 0, 0.5);
            }
            #${ROOT_ID} .recap-plate-badge.is-locked {
                border-color: #ffffff;
                background: rgba(9, 9, 11, 0.92);
                box-shadow: 0 0 0 1px rgba(255,255,255,0.35), 0 14px 36px rgba(0, 0, 0, 0.65);
                animation: vnbaRecapSlotLock 0.45s cubic-bezier(0.16, 1, 0.3, 1) both;
            }
            #${ROOT_ID} .recap-slot-shell.is-locked::after,
            #${ROOT_ID} .recap-plate-badge.is-locked::after {
                content: '';
                position: absolute;
                top: 0;
                bottom: 0;
                left: 0;
                width: 44%;
                background: linear-gradient(90deg, transparent, rgba(255,255,255,0.38), transparent);
                pointer-events: none;
                animation: vnbaRecapSlotSheen 0.95s cubic-bezier(0.22, 1, 0.36, 1) 0.05s both;
            }
            #${ROOT_ID} .recap-plate-badge {
                position: relative;
                overflow: hidden;
            }
            #${ROOT_ID} .recap-reel-window {
                overflow: hidden;
                position: relative;
                display: block;
            }
            #${ROOT_ID} .recap-reel-track {
                display: flex;
                flex-direction: column;
                will-change: transform;
                transform: translate3d(0, 0, 0);
            }
            #${ROOT_ID} .recap-reel-item {
                display: flex;
                align-items: center;
                flex-shrink: 0;
                width: 100%;
                overflow: hidden;
            }
            #${ROOT_ID} .recap-bg-unblur {
                animation: vnbaRecapBgUnblur 1.15s cubic-bezier(0.16, 1, 0.3, 1) 1.5s both;
            }
            #${ROOT_ID} .recap-tease {
                animation: vnbaRecapReveal 0.6s cubic-bezier(0.16, 1, 0.3, 1) 0.05s both;
            }
            #${ROOT_ID} .recap-boom {
                animation: vnbaRecapBoom 0.95s cubic-bezier(0.16, 1, 0.3, 1) var(--delay, 1.1s) both;
            }
            #${ROOT_ID} .recap-after {
                animation: vnbaRecapReveal 0.72s cubic-bezier(0.16, 1, 0.3, 1) var(--delay, 1.85s) both;
            }
            #${ROOT_ID} .recap-s1 { animation: vnbaRecapReveal 0.45s cubic-bezier(0.16, 1, 0.3, 1) 0s both; }
            #${ROOT_ID} .recap-s2 { animation: vnbaRecapReveal 0.55s cubic-bezier(0.16, 1, 0.3, 1) 0.25s both; }
            #${ROOT_ID} .recap-s3 { animation: vnbaRecapReveal 0.60s cubic-bezier(0.16, 1, 0.3, 1) 0.55s both; }
            #${ROOT_ID} .recap-s4 { animation: vnbaRecapReveal 0.62s cubic-bezier(0.16, 1, 0.3, 1) 0.85s both; }
            #${ROOT_ID} .recap-s5 { animation: vnbaRecapReveal 0.65s cubic-bezier(0.16, 1, 0.3, 1) 1.15s both; }
            #${ROOT_ID} .recap-scale-in { animation: vnbaRecapScaleIn 0.7s cubic-bezier(0.16, 1, 0.3, 1) var(--delay, 0.1s) both; }
            #${ROOT_ID} .recap-line-draw {
                transform-origin: left center;
                animation: vnbaRecapLineDraw 1.25s cubic-bezier(0.22, 1, 0.36, 1) 0.55s both;
            }
            #${ROOT_ID} .recap-chart-bar {
                transform-origin: bottom center;
                animation: vnbaRecapBarRise 0.95s cubic-bezier(0.16, 1, 0.3, 1) var(--bar-delay, 0.4s) both;
            }
            #${ROOT_ID} .recap-hbar {
                transform-origin: left center;
                animation: vnbaRecapLineDraw 1.05s cubic-bezier(0.16, 1, 0.3, 1) var(--bar-delay, 0.35s) both;
            }
            #${ROOT_ID} .recap-bar-fill.is-running {
                animation: vnbaRecapProgress ${AUTO_ADVANCE_MS}ms linear forwards;
            }
            @keyframes vnbaRecapBgFadeIn {
                0%   { opacity: 0; }
                100% { opacity: 1; }
            }
            @keyframes vnbaRecapActionsIn {
                0%   { opacity: 0; transform: translateY(8px); }
                100% { opacity: 1; transform: none; }
            }
            #${ROOT_ID} .recap-bg-layer {
                position: absolute;
                inset: 0;
                background: #09090b;
                transform: translateZ(0);
                animation: vnbaRecapBgFadeIn 0.32s ease-out both;
            }
            #${ROOT_ID} .recap-bg-old .recap-kenburns {
                animation-play-state: paused !important;
            }
            #${ROOT_ID} .recap-slide-in-fade {
                animation: vnbaRecapBgFadeIn 0.28s ease-out forwards;
            }
            #${ROOT_ID} .recap-actions-in {
                animation: vnbaRecapActionsIn 0.32s cubic-bezier(0.16, 1, 0.3, 1) both;
            }
            #${ROOT_ID} #vnba-recap-stage {
                transition: transform 0.34s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.34s ease;
                transform: scale(1);
                will-change: transform;
            }
            #${ROOT_ID} #vnba-recap-stage.recap-paused {
                transform: scale(0.962);
            }
            #${ROOT_ID} .recap-paused * {
                animation-play-state: paused !important;
            }
            #${ROOT_ID} .recap-glass {
                background: rgba(24, 24, 27, 0.72) !important;
                -webkit-backdrop-filter: blur(16px);
                backdrop-filter: blur(16px);
                border: 1px solid rgba(255, 255, 255, 0.14);
            }
            #${ROOT_ID} .recap-track {
                height: 6px;
                width: 100%;
                border-radius: 9999px;
                background: rgba(255, 255, 255, 0.14) !important;
                overflow: hidden;
            }
            #${ROOT_ID} .recap-bar-peak { background: #fafafa !important; }
            #${ROOT_ID} .recap-bar-active { background: rgba(255, 255, 255, 0.42) !important; }
            #${ROOT_ID} .recap-bar-empty { background: rgba(255, 255, 255, 0.12) !important; }
            #${ROOT_ID} .recap-progress-track { background: rgba(255, 255, 255, 0.24) !important; }
            #${ROOT_ID} .recap-progress-fill { background: #ffffff !important; }
            #${ROOT_ID} .recap-stage-auto {
                height: auto !important;
                min-height: 0 !important;
                max-height: none !important;
            }
            #${ROOT_ID} .recap-stack-2 { display: flex; flex-direction: column; gap: 8px; }
            #${ROOT_ID} .recap-stack-3 { display: flex; flex-direction: column; gap: 12px; }
            #${ROOT_ID} .recap-stack-4 { display: flex; flex-direction: column; gap: 16px; }
            #${ROOT_ID} .recap-plate-badge {
                display: inline-flex;
                align-items: center;
                padding: 8px 18px;
                border-radius: 10px;
                border: 2px solid rgba(250, 250, 250, 0.85);
                background: rgba(9, 9, 11, 0.82);
                -webkit-backdrop-filter: blur(12px);
                backdrop-filter: blur(12px);
                box-shadow: 0 12px 32px rgba(0, 0, 0, 0.55), inset 0 1px 0 rgba(255, 255, 255, 0.2);
            }
            #${ROOT_ID} .recap-grain {
                background-image: radial-gradient(rgba(255,255,255,0.06) 1px, transparent 0);
                background-size: 18px 18px;
            }
            #${ROOT_ID} .recap-ticket-cut {
                position: relative;
                border-top: 1px dashed rgba(255, 255, 255, 0.2);
            }
            #${ROOT_ID} .recap-ticket-cut::before,
            #${ROOT_ID} .recap-ticket-cut::after {
                content: '';
                position: absolute;
                top: -9px;
                width: 18px;
                height: 18px;
                border-radius: 9999px;
                background: #09090b;
                border: 1px solid rgba(255, 255, 255, 0.14);
            }
            #${ROOT_ID} .recap-ticket-cut::before { left: -10px; }
            #${ROOT_ID} .recap-ticket-cut::after  { right: -10px; }
        `;
        document.head.appendChild(style);
    }

    function extractCity(loc) {
        const raw = String(loc || '').trim();
        if (!raw || raw === '---' || raw.toLowerCase() === 'n/a') return null;
        const parts = raw.split(',').map(p => p.trim()).filter(Boolean);
        return parts.length > 0 ? parts[parts.length - 1] : raw;
    }

    function computePersona(stats) {
        if (stats.totalPhotos === 0) {
            if (stats.commentsWritten >= 10) {
                return { title: 'Cây Bình Luận Sôi Nổi', desc: 'Luôn góp tiếng nói và tiếp lửa cho các tác giả trên VNBUSARCHIVE.' };
            }
            if (stats.likesGiven >= 20) {
                return { title: 'Người Ủng Hộ Nhiệt Thành', desc: 'Không bỏ lỡ khung hình đẹp nào và luôn cổ vũ hết mình cho cộng đồng.' };
            }
            return { title: 'Hành Khách Đồng Hành', desc: 'Cùng dõi theo từng chuyến xe và ủng hộ cộng đồng suốt năm qua.' };
        }
        const topOpLower = (stats.topOperator?.name || '').toLowerCase();
        const topModelLower = (stats.topModel?.name || '').toLowerCase();

        if (stats.totalPhotos >= 150) {
            return { title: 'Nhà Lưu Trữ Huyền Thoại', desc: 'Đóng góp kho tư liệu khổng lồ cho cộng đồng yêu xe buýt Việt Nam.' };
        }
        if (stats.firstSpotCount >= 10 && stats.uniquePlatesCount > 0 && (stats.firstSpotCount / stats.uniquePlatesCount) >= 0.4) {
            return { title: 'Người Tiên Phong', desc: 'Chuyên gia săn xe mới — luôn là người đầu tiên đưa những biển số mới lên bản đồ VNBA.' };
        }
        if (stats.uniqueCitiesCount >= 15) {
            return { title: 'Lữ Khách Xuyên Việt', desc: `Dấu chân và ống kính của bạn đã đi qua ${stats.uniqueCitiesCount} địa điểm khác nhau trong năm qua.` };
        }
        if (stats.borrowedCount >= 5) {
            return { title: 'Thợ Săn Tăng Cường', desc: 'Có duyên đặc biệt với những chuyến xe mượn tuyến hiếm gặp trên phố.' };
        }
        if (topOpLower.includes('vinbus') || topOpLower.includes('điện') || topModelLower.includes('ev') || topModelLower.includes('vinfast') || topModelLower.includes('kimlong')) {
            return { title: 'Thợ Săn Xe Điện', desc: 'Đón đầu làn sóng giao thông xanh trên mọi cung đường.' };
        }
        if (topOpLower.includes('hà nội') || topOpLower.includes('transerco') || topOpLower.includes('hanoibus')) {
            return { title: 'Tín Đồ Hanoibus', desc: 'Gắn bó mật thiết cùng những chuyến xe mang cánh chim Hà Nội.' };
        }
        if (topOpLower.includes('futa') || topOpLower.includes('phương trang') || topOpLower.includes('samco') || topOpLower.includes('bảo yến') || topOpLower.includes('sài gòn') || topOpLower.includes('tp.hcm') || topOpLower.includes('hcm')) {
            return { title: 'Tín Đồ Xe Buýt Phương Nam', desc: 'Sôi nổi cùng nhịp sống và những tuyến xe buýt đặc trưng của miền Nam.' };
        }
        if (topModelLower.includes('thaco')) {
            return { title: 'Chiến Thần Thaco', desc: 'Ống kính luôn ưu ái những chiếc Thaco lăn bánh khắp phố phường.' };
        }
        if (stats.totalPhotos >= 30) {
            return { title: 'Tay Máy Bền Bỉ', desc: 'Không ngại nắng mưa, kiên trì ghi lại từng khoảnh khắc đẹp trên đường phố.' };
        }
        if (stats.totalViews >= 5000) {
            return { title: 'Tác Giả Triệu View', desc: 'Những góc máy của bạn luôn thu hút sự chú ý lớn từ cộng đồng.' };
        }
        if (stats.totalPhotos >= 5 && stats.weekendPct >= 55) {
            return { title: 'Cú Săn Cuối Tuần', desc: 'Cuối tuần nào cũng xách máy ra đường ghi lại những chuyến xe đẹp nhất.' };
        }
        return { title: 'Người Ghi Sử Đường Phố', desc: 'Mỗi bức ảnh là một dấu mốc đáng nhớ trong kho lưu trữ VNBUSARCHIVE.' };
    }

    async function fetchRecapData(year) {
        const userId = app.user?.id;
        if (!userId) throw new Error('Vui lòng đăng nhập để xem hành trình của bạn.');

        const startIso = `${year}-01-01T00:00:00.000Z`;
        const endIso = `${year}-12-31T23:59:59.999Z`;

        const { data: photos, error: pErr } = await window.sb
            .from('photos')
            .select('id, url, views, license_plate, operator, type, route_no, borrowed_route, location, camera_model, taken_at, created_at, is_documentary, vehicles(model)')
            .eq('uploader_id', userId)
            .eq('status', 'approved')
            .gte('created_at', startIso)
            .lte('created_at', endIso)
            .order('created_at', { ascending: false })
            .limit(2000);
        if (pErr) throw pErr;

        const list = Array.isArray(photos) ? photos : [];
        const photoIds = list.map(p => p.id);
        const uniquePlatesAll = [...new Set(list.map(p => (p.license_plate || '').trim()).filter(Boolean))];

        const likesByPhoto = {};
        let totalLikesReceived = 0;
        let totalCommentsReceived = 0;

        const likeChunks = [];
        const commentChunks = [];
        for (let i = 0; i < photoIds.length; i += 250) {
            const chunk = photoIds.slice(i, i + 250);
            likeChunks.push(window.sb.from('photo_likes').select('photo_id').in('photo_id', chunk));
            commentChunks.push(window.sb.from('photo_comments').select('id', { count: 'exact', head: true }).in('photo_id', chunk));
        }

        // First-spot lookup (capped to 400 plates in 5 parallel chunks so it's always snappy)
        const firstSpotChunks = [];
        const platesToCheck = uniquePlatesAll.slice(0, 400);
        for (let i = 0; i < platesToCheck.length; i += 80) {
            const chunk = platesToCheck.slice(i, i + 80);
            firstSpotChunks.push(
                window.sb
                    .from('photos')
                    .select('license_plate, uploader_id, created_at')
                    .eq('status', 'approved')
                    .in('license_plate', chunk)
                    .order('created_at', { ascending: true })
                    .limit(2000)
            );
        }

        const [
            likeResArr,
            commentResArr,
            firstSpotResArr,
            givenLikesDetailRes,
            writtenCommentsRes,
            commTotalRes,
            commApprovedRes,
            commNewAccRes,
            dbSampleRes
        ] = await Promise.all([
            Promise.all(likeChunks),
            Promise.all(commentChunks),
            Promise.all(firstSpotChunks),
            window.sb
                .from('photo_likes')
                .select('photo_id, photos!inner(uploader_id, profiles!inner(id, username, avatar_url))', { count: 'exact' })
                .eq('user_id', userId)
                .gte('created_at', startIso)
                .lte('created_at', endIso)
                .limit(1000),
            window.sb.from('photo_comments').select('id', { count: 'exact', head: true }).eq('user_id', userId).gte('created_at', startIso).lte('created_at', endIso),
            window.sb.from('photos').select('id', { count: 'exact', head: true }).gte('created_at', startIso).lte('created_at', endIso),
            window.sb.from('photos').select('id', { count: 'exact', head: true }).eq('status', 'approved').gte('created_at', startIso).lte('created_at', endIso),
            window.sb.from('profiles').select('id', { count: 'exact', head: true }).gte('created_at', startIso).lte('created_at', endIso),
            window.sb
                .from('photos')
                .select('route_no, operator, license_plate, vehicles(model)')
                .eq('status', 'approved')
                .order('created_at', { ascending: false })
                .limit(60)
        ]);

        likeResArr.forEach(r => {
            (r.data || []).forEach(row => {
                likesByPhoto[row.photo_id] = (likesByPhoto[row.photo_id] || 0) + 1;
                totalLikesReceived++;
            });
        });
        commentResArr.forEach(r => {
            totalCommentsReceived += Number(r.count) || 0;
        });

        // Compute First Spotting (vehicles where user's approved photo is the earliest ever on VNBA)
        const earliestByPlate = {};
        firstSpotResArr.forEach(r => {
            (r.data || []).forEach(row => {
                const pl = (row.license_plate || '').trim();
                if (!pl) return;
                if (!earliestByPlate[pl] || (row.created_at && row.created_at < earliestByPlate[pl].created_at)) {
                    earliestByPlate[pl] = row;
                }
            });
        });
        const firstSpottedPlates = [];
        Object.entries(earliestByPlate).forEach(([pl, row]) => {
            if (row.uploader_id === userId) firstSpottedPlates.push(pl);
        });

        // Compute Top Liked Authors (excluding self-likes)
        const likedAuthorMap = {};
        (givenLikesDetailRes?.data || []).forEach(row => {
            const prof = row.photos?.profiles;
            const authorId = prof?.id || row.photos?.uploader_id;
            if (!authorId || authorId === userId) return;
            if (!likedAuthorMap[authorId]) {
                likedAuthorMap[authorId] = {
                    id: authorId,
                    username: prof?.username || 'Thành viên',
                    avatarUrl: prof?.avatar_url || '',
                    count: 0
                };
            }
            likedAuthorMap[authorId].count++;
        });
        const topLikedAuthors = Object.values(likedAuthorMap)
            .sort((a, b) => b.count - a.count)
            .slice(0, 3);

        let totalViews = 0;
        let borrowedCount = 0;
        let docCount = 0;
        const routeFreq = {}, routePhoto = {};
        const opFreq = {}, opPhoto = {};
        const plateFreq = {}, platePhoto = {};
        const modelFreq = {}, modelPhoto = {};
        const monthCounts = Array(12).fill(0);
        const weekdayCounts = Array(7).fill(0); // 0=CN, 1=T2 ... 6=T7
        const dayFreq = {};
        const camFreq = {};
        const cityFreq = {};
        let topPhoto = null;
        let firstPhoto = null;
        let lastPhoto = null;

        list.forEach(p => {
            const v = Number(p.views) || 0;
            const l = likesByPhoto[p.id] || 0;
            totalViews += v;
            const validUrl = (p.url && /^https?:\/\//i.test(p.url)) ? p.url : null;
            const enriched = { ...p, views: v, likes: l, validUrl };

            if (!lastPhoto && validUrl) lastPhoto = enriched;
            if (validUrl) firstPhoto = enriched;

            if (!topPhoto || v > topPhoto.views || (v === topPhoto.views && l > topPhoto.likes)) {
                topPhoto = enriched;
            }

            const br = (p.borrowed_route || '').trim();
            if (br && br !== '---' && br.toLowerCase() !== 'n/a') borrowedCount++;
            if (p.is_documentary === true) docCount++;

            const r = (p.route_no || '').trim();
            if (r && r !== '---' && r !== 'N/A' && r !== 'Dừng hoạt động') {
                routeFreq[r] = (routeFreq[r] || 0) + 1;
                if (!routePhoto[r] && validUrl) routePhoto[r] = validUrl;
            }

            const op = (p.operator || '').trim();
            if (op && op !== '---' && op !== 'N/A') {
                opFreq[op] = (opFreq[op] || 0) + 1;
                if (!opPhoto[op] && validUrl) opPhoto[op] = validUrl;
            }

            const pl = (p.license_plate || '').trim();
            if (pl) {
                plateFreq[pl] = (plateFreq[pl] || 0) + 1;
                if (!platePhoto[pl] && validUrl) platePhoto[pl] = validUrl;
            }

            const mod = (p.vehicles?.model || '').trim();
            if (mod && mod !== '---' && mod !== 'N/A') {
                modelFreq[mod] = (modelFreq[mod] || 0) + 1;
                if (!modelPhoto[mod] && validUrl) modelPhoto[mod] = validUrl;
            }

            if (p.created_at) {
                const vnTs = new Date(new Date(p.created_at).getTime() + 7 * 3600000);
                const mIdx = vnTs.getUTCMonth();
                if (mIdx >= 0 && mIdx < 12) monthCounts[mIdx]++;
            }

            const dateRef = p.taken_at || p.created_at;
            if (dateRef) {
                const vnD = new Date(new Date(dateRef).getTime() + 7 * 3600000);
                if (!isNaN(vnD.getTime())) {
                    weekdayCounts[vnD.getUTCDay()]++;
                    const dd = String(vnD.getUTCDate()).padStart(2, '0');
                    const mm = String(vnD.getUTCMonth() + 1).padStart(2, '0');
                    const yyyy = vnD.getUTCFullYear();
                    const key = `${dd}/${mm}/${yyyy}`;
                    dayFreq[key] = (dayFreq[key] || 0) + 1;
                }
            }

            const cam = (p.camera_model || '').trim();
            if (cam && cam !== '---' && cam.toLowerCase() !== 'n/a') {
                camFreq[cam] = (camFreq[cam] || 0) + 1;
            }

            const city = extractCity(p.location);
            if (city) cityFreq[city] = (cityFreq[city] || 0) + 1;
        });

        const getTopEntries = (freqMap, photoMap, limit = 5) => {
            return Object.entries(freqMap)
                .sort((a, b) => b[1] - a[1])
                .slice(0, limit)
                .map(([name, count]) => ({ name, count, photoUrl: photoMap ? (photoMap[name] || null) : null }));
        };

        const topRoutes = getTopEntries(routeFreq, routePhoto, 5);
        const topRoute = topRoutes[0] || null;
        const topOperators = getTopEntries(opFreq, opPhoto, 3);
        const topOperator = topOperators[0] || null;
        const topPlateRaw = getTopEntries(plateFreq, platePhoto, 1)[0] || null;
        const topPlate = topPlateRaw ? {
            ...topPlateRaw,
            display: app.utils?.displayPlate ? app.utils.displayPlate(topPlateRaw.name) : topPlateRaw.name
        } : null;
        const topModels = getTopEntries(modelFreq, modelPhoto, 3);
        const topModel = topModels[0] || null;

        const maxMonthCount = Math.max(...monthCounts);
        const busiestMonthIdx = maxMonthCount > 0 ? monthCounts.indexOf(maxMonthCount) : -1;
        const busiestMonth = busiestMonthIdx >= 0 ? { month: busiestMonthIdx + 1, count: maxMonthCount } : null;

        const topCameras = getTopEntries(camFreq, null, 4);
        const topCamera = topCameras[0] || null;
        const topCities = getTopEntries(cityFreq, null, 3);
        const topCity = topCities[0] || null;
        const uniqueCitiesCount = Object.keys(cityFreq).length;
        const uniquePlatesCount = Object.keys(plateFreq).length;
        const uniqueRoutesCount = Object.keys(routeFreq).length;

        const fmtPlateLocal = (pl) => app.utils?.displayPlate ? app.utils.displayPlate(pl) : pl;
        const dbSample = Array.isArray(dbSampleRes?.data) ? dbSampleRes.data : [];
        const cleanVal = (s) => {
            const v = String(s || '').trim();
            return (v && v !== '---' && v.toLowerCase() !== 'n/a' && v !== 'Dừng hoạt động') ? v : null;
        };
        const mergeRealPool = (userItems, dbItems, maxLen) => {
            const out = [];
            const seen = new Set();
            [...userItems, ...dbItems].forEach(item => {
                if (!item || seen.has(item)) return;
                seen.add(item);
                if (out.length < maxLen) out.push(item);
            });
            return out;
        };

        const routePool = mergeRealPool(
            Object.keys(routeFreq),
            dbSample.map(r => cleanVal(r.route_no)),
            24
        );
        const operatorPool = mergeRealPool(
            Object.keys(opFreq),
            dbSample.map(r => cleanVal(r.operator)),
            20
        );
        const platePool = mergeRealPool(
            Object.keys(plateFreq).map(fmtPlateLocal),
            dbSample.map(r => cleanVal(r.license_plate)).filter(Boolean).map(fmtPlateLocal),
            28
        );
        const modelPool = mergeRealPool(
            Object.keys(modelFreq),
            dbSample.map(r => cleanVal(r.vehicles?.model)),
            20
        );

        const dayEntries = Object.entries(dayFreq).sort((a, b) => b[1] - a[1]);
        const busiestDay = dayEntries.length > 0 ? { dateStr: dayEntries[0][0], count: dayEntries[0][1] } : null;
        const uniqueDaysCount = dayEntries.length;

        const totalWd = weekdayCounts.reduce((a, b) => a + b, 0);
        const weekendCount = weekdayCounts[0] + weekdayCounts[6];
        const weekendPct = totalWd > 0 ? Math.round((weekendCount / totalWd) * 100) : 0;
        const wdLabels = ['Chủ Nhật', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7'];
        const maxWd = Math.max(...weekdayCounts);
        const peakWeekdayIdx = maxWd > 0 ? weekdayCounts.indexOf(maxWd) : -1;
        const peakWeekday = peakWeekdayIdx >= 0 ? { label: wdLabels[peakWeekdayIdx], count: maxWd } : null;

        const stats = {
            year,
            yy: String(year).slice(-2),
            title: getTitle(year),
            username: app.username || 'Thành viên',
            avatarUrl: app.avatarUrl || '',
            userId,
            totalPhotos: list.length,
            uniquePlatesCount,
            uniqueRoutesCount,
            uniqueCitiesCount,
            uniqueDaysCount,
            community: {
                totalSubmitted: Number(commTotalRes?.count) || 0,
                totalApproved: Number(commApprovedRes?.count) || 0,
                newAccounts: Number(commNewAccRes?.count) || 0
            },
            totalViews,
            totalLikesReceived,
            totalCommentsReceived,
            likesGiven: Number(givenLikesDetailRes?.count) || 0,
            commentsWritten: Number(writtenCommentsRes?.count) || 0,
            topRoute,
            topRoutes,
            routePool,
            topOperator,
            topOperators,
            operatorPool,
            topPlate,
            platePool,
            topModel,
            topModels,
            modelPool,
            topPhoto,
            firstPhoto,
            lastPhoto,
            firstSpotCount: firstSpottedPlates.length,
            firstSpottedSample: firstSpottedPlates.slice(0, 4).map(pl => app.utils?.displayPlate ? app.utils.displayPlate(pl) : pl),
            borrowedCount,
            docCount,
            monthCounts,
            busiestMonth,
            weekdayCounts,
            weekendPct,
            peakWeekday,
            busiestDay,
            topCamera,
            topCameras,
            topCity,
            topCities,
            topLikedAuthors
        };
        stats.persona = computePersona(stats);
        return stats;
    }

    function proxied(url, type = 'full') {
        if (!url) return '';
        return app.utils?.getProxiedUrl ? app.utils.getProxiedUrl(url, 'recap.jpg', type) : url;
    }

    function buildMonthBarsHtml(d, compact = false) {
        const maxM = Math.max(1, ...d.monthCounts);
        return d.monthCounts.map((cnt, i) => {
            const pct = cnt > 0 ? Math.max(16, Math.round((cnt / maxM) * 100)) : 8;
            const isPeak = d.busiestMonth && d.busiestMonth.month === (i + 1);
            const barColor = isPeak ? 'recap-bar-peak' : (cnt > 0 ? 'recap-bar-active' : 'recap-bar-empty');
            const delay = (0.3 + i * 0.045).toFixed(2);
            return `
                <div class="flex-1 flex flex-col items-center gap-1 h-full justify-end">
                    <div class="w-full flex-1 flex items-end">
                        <div class="w-full rounded-t-sm ${barColor} recap-chart-bar" style="height: ${pct}%; --bar-delay: ${delay}s;"></div>
                    </div>
                    <span class="${compact ? 'text-[8px]' : 'text-[9px]'} font-mono ${isPeak ? 'text-white font-bold' : 'text-white/45'}">${i + 1}</span>
                </div>
            `;
        }).join('');
    }

    function buildSlides(d) {
        const slides = [];
        const heroBg = d.topPhoto?.validUrl ? proxied(d.topPhoto.validUrl, 'full') : '';
        const avatarSrc = d.avatarUrl ? proxied(d.avatarUrl.replace(/"/g, ''), 'avatar') : 'https://files.catbox.moe/zzh1q1.png';
        let stationNum = 0;
        const nextStation = (label) => {
            stationNum++;
            return `Trạm ${String(stationNum).padStart(2, '0')} · ${label}`;
        };
        const fmtShortDate = (iso) => {
            if (!iso) return '';
            const dt = new Date(new Date(iso).getTime() + 7 * 3600000);
            if (isNaN(dt.getTime())) return '';
            return `${String(dt.getUTCDate()).padStart(2, '0')}/${String(dt.getUTCMonth() + 1).padStart(2, '0')}/${dt.getUTCFullYear()}`;
        };
        const fmtPlate = (pl) => app.utils?.displayPlate ? app.utils.displayPlate(pl) : (pl || '');

        // 1. COVER
        slides.push({
            id: 'cover',
            bgUrl: heroBg,
            bgMode: 'soft',
            html: `
                <div class="flex flex-col justify-between h-full p-6 pt-12 pb-7 text-left">
                    <div class="recap-s1 flex items-center justify-between">
                        <img src="/media/combination-b.png" alt="VNBUSARCHIVE" style="height: 38px; width: auto; margin: -8px 0;" class="opacity-95">
                        <span class="font-mono text-[10px] tracking-widest uppercase text-white/60">CHUYẾN CUỐI NĂM</span>
                    </div>

                    <div class="my-auto py-4">
                        <p class="recap-s1 text-[11px] font-bold uppercase tracking-[0.22em] text-white/60 mb-2">Hành trình lưu trữ</p>
                        <div class="recap-s2 flex items-baseline gap-2.5 leading-none">
                            <span class="text-4xl sm:text-5xl font-light tracking-tight text-white/90">ROUTE</span>
                            <span class="text-6xl sm:text-7xl font-black tracking-tighter text-white">'${esc(d.yy)}</span>
                        </div>

                        <div class="recap-s3 mt-6 mb-5 flex items-center gap-2.5">
                            <span class="font-mono text-[10px] font-bold text-white/75 shrink-0">01/${d.year}</span>
                            <div class="w-2 h-2 rounded-full bg-white shrink-0"></div>
                            <div class="flex-1 h-[2px] bg-white/25 overflow-hidden rounded-full">
                                <div class="h-full w-full bg-white recap-line-draw"></div>
                            </div>
                            <div class="w-2 h-2 rounded-full border-2 border-white bg-[#09090b] shrink-0"></div>
                            <span class="font-mono text-[10px] font-bold text-white/75 shrink-0">12/${d.year}</span>
                        </div>

                        <p class="recap-s4 text-sm text-white/75 leading-relaxed max-w-[300px]">
                            Mỗi điểm dừng là một bức ảnh. Cùng tua lại toàn bộ cung đường bạn đã đi qua trong năm ${d.year}.
                        </p>
                    </div>

                    <div class="recap-s5 space-y-3">
                        <div class="recap-glass rounded-xl p-3.5 flex items-center gap-3">
                            <img src="${escAttr(avatarSrc)}" alt="" class="w-11 h-11 rounded-full object-cover border border-white/25 shrink-0">
                            <div class="min-w-0 flex-1">
                                <p class="text-[10px] uppercase tracking-wider text-white/55 font-semibold">Tác giả</p>
                                <p class="text-base font-bold text-white truncate">${esc(d.username)}</p>
                            </div>
                            <i class="fa-solid fa-arrow-right text-xs text-white/50"></i>
                        </div>
                        <p class="text-center text-[10px] text-white/45 tracking-wide">Chạm để tiếp tục · Giữ màn hình để tạm dừng</p>
                    </div>
                </div>
            `
        });

        // 2. COMMUNITY IMPACT
        if (d.totalPhotos > 0) {
            slides.push({
                id: 'impact',
                bgUrl: heroBg,
                bgMode: 'dark-blur',
                html: `
                    <div class="flex flex-col justify-between h-full p-6 pt-14 pb-8 text-left">
                        <div>
                            <p class="recap-s1 text-[11px] font-bold uppercase tracking-[0.2em] text-white/55 mb-2">${nextStation('Dấu ấn đóng góp')}</p>
                            <p class="recap-tease text-xs text-white/75 mb-3">Trong suốt năm ${d.year}, ống kính của bạn đã lưu giữ...</p>
                            <div class="recap-boom" style="--delay: 1.0s;">
                                <div class="text-7xl font-black text-white tracking-tighter tabular-nums leading-none" data-countup="${d.totalPhotos}">0</div>
                                <p class="text-lg font-semibold text-white/85 mt-2">bức ảnh đã được lưu trữ</p>
                                <p class="text-xs text-white/55 mt-1">Ghi lại ${fmtNum(d.uniquePlatesCount)} chiếc xe khác nhau trong ${fmtNum(d.uniqueDaysCount)} ngày bấm máy.</p>
                            </div>
                        </div>

                        <div class="recap-stack-2">
                            <div class="recap-after recap-glass rounded-xl px-4 py-3.5 flex items-center justify-between" style="--delay: 1.75s;">
                                <div class="flex items-center gap-3">
                                    <span class="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center text-white/80"><i class="fa-regular fa-eye text-xs"></i></span>
                                    <span class="text-xs font-medium text-white/75">Tổng lượt xem</span>
                                </div>
                                <span class="text-xl font-extrabold text-white tabular-nums" data-countup="${d.totalViews}">0</span>
                            </div>
                            <div class="recap-after recap-glass rounded-xl px-4 py-3.5 flex items-center justify-between" style="--delay: 2.1s;">
                                <div class="flex items-center gap-3">
                                    <span class="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center text-white/80"><i class="fa-regular fa-thumbs-up text-xs"></i></span>
                                    <span class="text-xs font-medium text-white/75">Lượt thích nhận được</span>
                                </div>
                                <span class="text-xl font-extrabold text-white tabular-nums" data-countup="${d.totalLikesReceived}">0</span>
                            </div>
                            <div class="recap-after recap-glass rounded-xl px-4 py-3.5 flex items-center justify-between" style="--delay: 2.45s;">
                                <div class="flex items-center gap-3">
                                    <span class="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center text-white/80"><i class="fa-regular fa-comment text-xs"></i></span>
                                    <span class="text-xs font-medium text-white/75">Bình luận & tương tác</span>
                                </div>
                                <span class="text-xl font-extrabold text-white tabular-nums" data-countup="${d.totalCommentsReceived + d.likesGiven + d.commentsWritten}">0</span>
                            </div>
                        </div>
                    </div>
                `
            });
        } else {
            slides.push({
                id: 'supporter',
                bgUrl: '',
                bgMode: 'none',
                html: `
                    <div class="flex flex-col justify-center h-full p-6 pt-14 pb-8 text-left">
                        <p class="recap-s1 text-[11px] font-bold uppercase tracking-[0.2em] text-white/55 mb-2">${nextStation(`Hành khách năm ${d.year}`)}</p>
                        <h3 class="recap-s2 text-3xl font-extrabold text-white tracking-tight leading-tight mb-6">Cảm ơn bạn đã đồng hành cùng VNBUSARCHIVE</h3>
                        <div class="grid grid-cols-2 gap-3 mb-6">
                            <div class="recap-s3 recap-glass rounded-xl p-4">
                                <p class="text-[11px] text-white/60 mb-1">Ảnh đã thích</p>
                                <p class="text-3xl font-black text-white tabular-nums" data-countup="${d.likesGiven}">0</p>
                            </div>
                            <div class="recap-s4 recap-glass rounded-xl p-4">
                                <p class="text-[11px] text-white/60 mb-1">Bình luận đã góp</p>
                                <p class="text-3xl font-black text-white tabular-nums" data-countup="${d.commentsWritten}">0</p>
                            </div>
                        </div>
                        <p class="recap-s5 text-xs text-white/65 leading-relaxed">Năm ${d.year + 1}, hãy thử bấm máy và đăng bức ảnh xe buýt đầu tiên của riêng bạn lên kho lưu trữ nhé!</p>
                    </div>
                `
            });
        }

        // 3. FIRST & LAST SHOT OF THE YEAR
        if (d.totalPhotos >= 2 && d.firstPhoto && d.lastPhoto && d.firstPhoto.id !== d.lastPhoto.id) {
            const fp = d.firstPhoto;
            const lp = d.lastPhoto;
            slides.push({
                id: 'first-last',
                bgUrl: proxied(lp.validUrl, 'thumb'),
                bgMode: 'dark-blur',
                html: `
                    <div class="flex flex-col justify-between h-full p-5 pt-12 pb-6 text-left">
                        <div class="recap-s1">
                            <p class="text-[11px] font-bold uppercase tracking-[0.2em] text-white/55 mb-1">${nextStation('Khởi đầu & Hiện tại')}</p>
                            <h3 class="text-xl sm:text-2xl font-black text-white tracking-tight">Từ chuyến đầu tiên đến mới nhất</h3>
                        </div>

                        <div class="recap-stack-3 my-auto py-2">
                            <div class="recap-boom rounded-xl overflow-hidden border border-white/15 bg-zinc-950/90 shadow-xl" style="--delay: 0.85s;">
                                <div class="px-3 py-2 flex items-center justify-between gap-2 border-b border-white/10">
                                    <span class="px-2 py-0.5 rounded bg-white/10 text-[10px] font-bold uppercase tracking-wider text-white">Mở bát · ${esc(fmtShortDate(fp.created_at))}</span>
                                    <span class="font-mono text-xs font-bold text-white">${esc(fmtPlate(fp.license_plate))}</span>
                                </div>
                                <div style="height: 124px; overflow: hidden; background: #18181b;">
                                    <img src="${escAttr(proxied(fp.validUrl, 'full'))}" alt="" class="w-full h-full object-cover block">
                                </div>
                                <div class="px-3 py-1.5 flex items-center justify-between gap-2 text-[11px] text-white/65 border-t border-white/10">
                                    <span class="truncate">${esc(fp.operator || 'VNBUSARCHIVE')}</span>
                                    <span class="font-semibold text-white/85 shrink-0">${esc(fp.route_no && fp.route_no !== '---' ? `Tuyến ${fp.route_no}` : '')}</span>
                                </div>
                            </div>

                            <div class="recap-after flex items-center justify-center gap-2 text-white/45 text-[10px] font-mono" style="--delay: 1.55s;">
                                <span style="height: 1px; flex: 1; background: rgba(255,255,255,0.16);"></span>
                                <span><i class="fa-solid fa-angles-down mr-1"></i>${fmtNum(d.totalPhotos)} khung hình</span>
                                <span style="height: 1px; flex: 1; background: rgba(255,255,255,0.16);"></span>
                            </div>

                            <div class="recap-boom rounded-xl overflow-hidden border border-white/15 bg-zinc-950/90 shadow-xl" style="--delay: 2.0s;">
                                <div class="px-3 py-2 flex items-center justify-between gap-2 border-b border-white/10">
                                    <span class="px-2 py-0.5 rounded bg-white text-zinc-950 text-[10px] font-extrabold uppercase tracking-wider">Gần nhất · ${esc(fmtShortDate(lp.created_at))}</span>
                                    <span class="font-mono text-xs font-bold text-white">${esc(fmtPlate(lp.license_plate))}</span>
                                </div>
                                <div style="height: 124px; overflow: hidden; background: #18181b;">
                                    <img src="${escAttr(proxied(lp.validUrl, 'full'))}" alt="" class="w-full h-full object-cover block">
                                </div>
                                <div class="px-3 py-1.5 flex items-center justify-between gap-2 text-[11px] text-white/65 border-t border-white/10">
                                    <span class="truncate">${esc(lp.operator || 'VNBUSARCHIVE')}</span>
                                    <span class="font-semibold text-white/85 shrink-0">${esc(lp.route_no && lp.route_no !== '---' ? `Tuyến ${lp.route_no}` : '')}</span>
                                </div>
                            </div>
                        </div>
                    </div>
                `
            });
        }

        // 4A. TOP 5 ROUTES (STANDALONE)
        if (d.topRoute) {
            const routeBg = d.topRoute?.photoUrl ? proxied(d.topRoute.photoUrl, 'full') : heroBg;
            const maxRouteCnt = d.topRoutes.length > 0 ? Math.max(1, d.topRoutes[0].count) : 1;
            const routeBarsHtml = d.topRoutes.map((rt, idx) => {
                const pct = Math.max(14, Math.round((rt.count / maxRouteCnt) * 100));
                const delay = (2.15 + idx * 0.12).toFixed(2);
                return `
                    <div class="flex flex-col gap-1">
                        <div class="flex items-center justify-between gap-2 text-xs">
                            <span class="font-bold text-white truncate"><span class="font-mono text-white/45 mr-1.5">#${idx + 1}</span>${esc(rt.name)}</span>
                            <span class="font-mono text-[11px] font-bold text-white/85 shrink-0">${fmtNum(rt.count)} ảnh</span>
                        </div>
                        <div class="recap-track">
                            <div class="h-full rounded-full ${idx === 0 ? 'recap-bar-peak' : 'recap-bar-active'} recap-hbar" style="width: ${pct}%; --bar-delay: ${delay}s;"></div>
                        </div>
                    </div>
                `;
            }).join('');

            slides.push({
                id: 'route',
                bgUrl: routeBg,
                bgMode: 'hero',
                suspense: true,
                html: `
                    <div class="flex flex-col justify-between h-full p-6 pt-14 pb-8 text-left">
                        <div class="recap-s1">
                            <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md recap-glass text-[10px] font-bold uppercase tracking-[0.18em] text-white/85">
                                <i class="fa-solid fa-route text-[10px]"></i> ${nextStation('Tuyến ruột')}
                            </span>
                        </div>

                        <div class="recap-stack-4">
                            <div>
                                <p class="recap-tease text-xs font-medium text-white/80 mb-2">Tuyến bạn bấm máy nhiều nhất năm nay là...</p>
                                <div class="recap-s2 recap-slot-shell recap-slot-route font-black text-3xl sm:text-4xl tracking-tight max-w-full" data-roulette="route" data-roulette-final="${escAttr(d.topRoute.name)}">
                                    ${esc(d.topRoute.name)}
                                </div>
                                <p class="recap-after text-sm text-white/85 font-semibold mt-2.5" style="--delay: 2.05s;">
                                    Xuất hiện <span class="font-black text-white" data-countup="${d.topRoute.count}">0</span> lần trong năm ${d.year}
                                </p>
                            </div>

                            ${d.topRoutes.length > 1 ? `
                                <div class="recap-after recap-glass rounded-xl p-4 recap-stack-2" style="--delay: 2.25s;">
                                    <p class="text-[10px] uppercase tracking-wider text-white/55 font-bold mb-0.5">Top ${d.topRoutes.length} tuyến xuất hiện nhiều nhất</p>
                                    ${routeBarsHtml}
                                </div>
                            ` : ''}
                        </div>
                    </div>
                `
            });
        }

        // 4B. TOP OPERATORS (STANDALONE)
        if (d.topOperator) {
            const opBg = d.topOperator?.photoUrl ? proxied(d.topOperator.photoUrl, 'full') : heroBg;
            const maxOpCnt = d.topOperators.length > 0 ? Math.max(1, d.topOperators[0].count) : 1;
            const opBarsHtml = d.topOperators.map((op, idx) => {
                const pct = Math.max(16, Math.round((op.count / maxOpCnt) * 100));
                const delay = (2.15 + idx * 0.14).toFixed(2);
                return `
                    <div class="flex flex-col gap-1">
                        <div class="flex items-center justify-between gap-2 text-xs">
                            <span class="font-bold text-white truncate"><span class="font-mono text-white/45 mr-1.5">#${idx + 1}</span>${esc(op.name)}</span>
                            <span class="font-mono text-[11px] font-bold text-white/85 shrink-0">${fmtNum(op.count)} ảnh</span>
                        </div>
                        <div class="recap-track">
                            <div class="h-full rounded-full ${idx === 0 ? 'recap-bar-peak' : 'recap-bar-active'} recap-hbar" style="width: ${pct}%; --bar-delay: ${delay}s;"></div>
                        </div>
                    </div>
                `;
            }).join('');

            slides.push({
                id: 'operator',
                bgUrl: opBg,
                bgMode: 'hero',
                suspense: true,
                html: `
                    <div class="flex flex-col justify-between h-full p-6 pt-14 pb-8 text-left">
                        <div class="recap-s1">
                            <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md recap-glass text-[10px] font-bold uppercase tracking-[0.18em] text-white/85">
                                <i class="fa-solid fa-building text-[10px]"></i> ${nextStation('Đơn vị vận hành')}
                            </span>
                        </div>

                        <div class="recap-stack-4">
                            <div>
                                <p class="recap-tease text-xs font-medium text-white/80 mb-2">Đơn vị vận hành gắn bó nhất với ống kính của bạn...</p>
                                <div class="recap-s2 recap-slot-shell">
                                    <h3 class="text-xl sm:text-2xl font-black text-white tracking-tight leading-snug" data-roulette="operator" data-roulette-final="${escAttr(d.topOperator.name)}">${esc(d.topOperator.name)}</h3>
                                </div>
                                <p class="recap-after text-sm text-white/85 font-semibold mt-2.5" style="--delay: 2.05s;">
                                    <span class="font-black text-white" data-countup="${d.topOperator.count}">0</span> bức ảnh được ghi nhận trong năm ${d.year}
                                </p>
                            </div>

                            ${d.topOperators.length > 1 ? `
                                <div class="recap-after recap-glass rounded-xl p-4 recap-stack-2" style="--delay: 2.25s;">
                                    <p class="text-[10px] uppercase tracking-wider text-white/55 font-bold mb-0.5">Top ${d.topOperators.length} đơn vị vận hành</p>
                                    ${opBarsHtml}
                                </div>
                            ` : ''}
                        </div>
                    </div>
                `
            });
        }

        // 5A. TOP VEHICLE / LICENSE PLATE (STANDALONE)
        if (d.topPlate) {
            const plateBg = d.topPlate?.photoUrl ? proxied(d.topPlate.photoUrl, 'full') : heroBg;
            slides.push({
                id: 'vehicle',
                bgUrl: plateBg,
                bgMode: 'hero',
                suspense: true,
                html: `
                    <div class="flex flex-col justify-between h-full p-6 pt-14 pb-8 text-left">
                        <div class="recap-s1">
                            <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md recap-glass text-[10px] font-bold uppercase tracking-[0.18em] text-white/85">
                                <i class="fa-solid fa-bus text-[10px]"></i> ${nextStation('Chuyến xe có duyên')}
                            </span>
                        </div>

                        <div class="recap-stack-3">
                            <div>
                                <p class="recap-tease text-xs font-medium text-white/80 mb-2.5">Trong hàng trăm chuyến xe lướt qua, có một biển số cứ gặp mãi...</p>
                                <div class="recap-s2 recap-plate-badge">
                                    <span class="font-black text-3xl sm:text-4xl text-white tracking-wider" data-roulette="plate" data-roulette-final="${escAttr(d.topPlate.display)}">${esc(d.topPlate.display)}</span>
                                </div>
                            </div>
                            <div class="recap-after recap-glass rounded-xl p-4" style="--delay: 2.05s;">
                                <p class="text-sm text-white/90 font-semibold leading-relaxed">
                                    Cả hai đã tình cờ chạm mặt nhau <span class="text-xl font-black text-white tabular-nums" data-countup="${d.topPlate.count}">0</span> lần trên đường phố suốt năm ${d.year}.
                                </p>
                            </div>
                        </div>
                    </div>
                `
            });
        }

        // 5B. TOP 3 VEHICLE MODELS (STANDALONE)
        if (d.topModels.length > 0) {
            const modelBg = d.topModel?.photoUrl ? proxied(d.topModel.photoUrl, 'full') : heroBg;
            const maxModCnt = Math.max(1, d.topModels[0].count);
            const modelsHtml = d.topModels.map((md, idx) => {
                const pct = Math.max(16, Math.round((md.count / maxModCnt) * 100));
                const delay = (2.15 + idx * 0.14).toFixed(2);
                return `
                    <div class="flex flex-col gap-1">
                        <div class="flex items-center justify-between gap-2 text-xs">
                            <span class="font-bold text-white truncate"><span class="font-mono text-white/45 mr-1.5">#${idx + 1}</span>${esc(md.name)}</span>
                            <span class="font-mono text-[11px] font-bold text-white/85 shrink-0">${fmtNum(md.count)} ảnh</span>
                        </div>
                        <div class="recap-track">
                            <div class="h-full rounded-full ${idx === 0 ? 'recap-bar-peak' : 'recap-bar-active'} recap-hbar" style="width: ${pct}%; --bar-delay: ${delay}s;"></div>
                        </div>
                    </div>
                `;
            }).join('');

            slides.push({
                id: 'model',
                bgUrl: modelBg,
                bgMode: 'hero',
                suspense: true,
                html: `
                    <div class="flex flex-col justify-between h-full p-6 pt-14 pb-8 text-left">
                        <div class="recap-s1">
                            <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md recap-glass text-[10px] font-bold uppercase tracking-[0.18em] text-white/85">
                                <i class="fa-solid fa-van-shuttle text-[10px]"></i> ${nextStation('Dòng xe chân ái')}
                            </span>
                        </div>

                        <div class="recap-stack-4">
                            <div>
                                <p class="recap-tease text-xs font-medium text-white/80 mb-2">Và dòng xe chiếm sóng ống kính nhiều nhất là...</p>
                                <div class="recap-s2 recap-slot-shell">
                                    <h3 class="text-xl sm:text-2xl font-black text-white tracking-tight leading-snug" data-roulette="model" data-roulette-final="${escAttr(d.topModel.name)}">${esc(d.topModel.name)}</h3>
                                </div>
                                <p class="recap-after text-sm text-white/85 font-semibold mt-2.5" style="--delay: 2.05s;">
                                    <span class="font-black text-white" data-countup="${d.topModel.count}">0</span> bức ảnh trong năm ${d.year}
                                </p>
                            </div>

                            ${d.topModels.length > 1 ? `
                                <div class="recap-after recap-glass rounded-xl p-4 recap-stack-2" style="--delay: 2.25s;">
                                    <p class="text-[10px] uppercase tracking-wider text-white/55 font-bold mb-0.5">Top ${d.topModels.length} dòng xe yêu thích</p>
                                    ${modelsHtml}
                                </div>
                            ` : ''}
                        </div>
                    </div>
                `
            });
        }

        // 6. FIRST SPOTTING & RARE FINDS
        if (d.totalPhotos > 0 && (d.firstSpotCount > 0 || d.borrowedCount > 0 || d.uniqueRoutesCount > 0)) {
            slides.push({
                id: 'rare-finds',
                bgUrl: heroBg,
                bgMode: 'dark-blur',
                html: `
                    <div class="flex flex-col justify-between h-full p-6 pt-14 pb-8 text-left">
                        <div>
                            <p class="recap-s1 text-[11px] font-bold uppercase tracking-[0.2em] text-white/55 mb-2">${nextStation('Khai phá & Hàng hiếm')}</p>
                            <p class="recap-tease text-xs text-white/75 mb-3">Có những biển số mà bạn là người đầu tiên trên VNBA bắt gặp...</p>
                            <div class="recap-boom" style="--delay: 1.05s;">
                                <div class="text-7xl font-black text-white tracking-tighter tabular-nums leading-none" data-countup="${d.firstSpotCount}">0</div>
                                <p class="text-lg font-semibold text-white/85 mt-2">chiếc xe do bạn khai phá đầu tiên</p>
                                <p class="text-xs text-white/55 mt-1">Là người đầu tiên trên toàn VNBUSARCHIVE ghi lại những biển số này.</p>
                            </div>
                            ${d.firstSpottedSample.length > 0 ? `
                                <div class="recap-after flex flex-wrap gap-1.5 mt-4" style="--delay: 1.75s;">
                                    ${d.firstSpottedSample.map(pl => `<span class="px-2.5 py-1 rounded-md recap-glass font-mono text-[11px] font-bold text-white">${esc(pl)}</span>`).join('')}
                                    ${d.firstSpotCount > d.firstSpottedSample.length ? `<span class="px-2.5 py-1 rounded-md bg-white/10 font-mono text-[11px] text-white/70">+${fmtNum(d.firstSpotCount - d.firstSpottedSample.length)} xe nữa</span>` : ''}
                                </div>
                            ` : ''}
                        </div>

                        <div class="grid grid-cols-2 gap-3">
                            <div class="recap-after recap-glass rounded-xl p-4" style="--delay: 2.05s;">
                                <div class="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center text-white/80 mb-2.5">
                                    <i class="fa-solid fa-shuffle text-xs"></i>
                                </div>
                                <p class="text-2xl font-black text-white tabular-nums" data-countup="${d.borrowedCount}">0</p>
                                <p class="text-[11px] font-semibold text-white/75 mt-0.5">Xe tăng cường</p>
                                <p class="text-[10px] text-white/45 mt-0.5">Chạy mượn tuyến</p>
                            </div>
                            <div class="recap-after recap-glass rounded-xl p-4" style="--delay: 2.35s;">
                                <div class="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center text-white/80 mb-2.5">
                                    <i class="fa-solid fa-map-location-dot text-xs"></i>
                                </div>
                                <p class="text-2xl font-black text-white tabular-nums" data-countup="${d.uniqueRoutesCount}">0</p>
                                <p class="text-[11px] font-semibold text-white/75 mt-0.5">Tuyến đã đi qua</p>
                                <p class="text-[10px] text-white/45 mt-0.5">Trong bộ sưu tập</p>
                            </div>
                        </div>
                    </div>
                `
            });
        }

        // 7. TERRITORY & SPOTTING HABITS (Locations + Busiest Day + Weekday Chart)
        if (d.totalPhotos > 0) {
            const wdOrder = [1, 2, 3, 4, 5, 6, 0]; // T2..T7, CN
            const wdShort = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
            const maxWd = Math.max(1, ...d.weekdayCounts);
            const wdBarsHtml = wdOrder.map((wIdx, pos) => {
                const cnt = d.weekdayCounts[wIdx] || 0;
                const pct = cnt > 0 ? Math.max(18, Math.round((cnt / maxWd) * 100)) : 8;
                const isPeak = cnt > 0 && cnt === maxWd;
                const barCls = isPeak ? 'recap-bar-peak' : (cnt > 0 ? 'recap-bar-active' : 'recap-bar-empty');
                const delay = (2.2 + pos * 0.08).toFixed(2);
                return `
                    <div class="flex-1 flex flex-col items-center gap-1 h-full justify-end">
                        <div class="w-full flex-1 flex items-end">
                            <div class="w-full rounded-t-sm ${barCls} recap-chart-bar" style="height: ${pct}%; --bar-delay: ${delay}s;"></div>
                        </div>
                        <span class="text-[9px] font-mono ${isPeak ? 'text-white font-bold' : 'text-white/45'}">${wdShort[wIdx]}</span>
                    </div>
                `;
            }).join('');

            const habitLine = d.peakWeekday
                ? `${d.peakWeekday.label} là ngày bạn hay cầm máy ra đường nhất (${fmtNum(d.peakWeekday.count)} ảnh).`
                : '';

            slides.push({
                id: 'habits',
                bgUrl: heroBg,
                bgMode: 'dark-blur',
                html: `
                    <div class="flex flex-col justify-between h-full p-6 pt-14 pb-8 text-left">
                        <div>
                            <p class="recap-s1 text-[11px] font-bold uppercase tracking-[0.2em] text-white/55 mb-2">${nextStation('Địa bàn & Thói quen')}</p>
                            <p class="recap-tease text-xs text-white/75 mb-2.5">Dấu chân và ống kính của bạn đã đi qua...</p>
                            ${d.uniqueCitiesCount > 0 ? `
                                <div class="recap-boom" style="--delay: 1.0s;">
                                    <div class="flex items-baseline gap-2.5 flex-wrap">
                                        <span class="text-6xl font-black text-white tracking-tighter tabular-nums leading-none" data-countup="${d.uniqueCitiesCount}">0</span>
                                        <span class="text-lg font-bold text-white/85">địa điểm khác nhau</span>
                                    </div>
                                    <div class="flex flex-wrap gap-1.5 mt-3">
                                        ${d.topCities.map((c, idx) => `<span class="px-2.5 py-1 rounded-md recap-glass text-[11px] font-semibold ${idx === 0 ? 'text-white' : 'text-white/75'}"><i class="fa-solid fa-location-dot mr-1 text-white/50"></i>${esc(c.name)} <span class="text-white/45 font-mono">(${fmtNum(c.count)})</span></span>`).join('')}
                                    </div>
                                </div>
                            ` : `
                                <h3 class="recap-boom text-3xl font-black text-white tracking-tight" style="--delay: 1.0s;">Nhịp độ bấm máy của bạn</h3>
                            `}
                        </div>

                        <div class="recap-stack-3">
                            ${d.busiestDay ? `
                                <div class="recap-after recap-glass rounded-xl px-4 py-3.5 flex items-center justify-between gap-3" style="--delay: 1.75s;">
                                    <div>
                                        <p class="text-[10px] uppercase tracking-wider text-white/55 font-bold">Ngày năng suất nhất</p>
                                        <p class="text-base font-extrabold text-white font-mono mt-0.5">${esc(d.busiestDay.dateStr)}</p>
                                    </div>
                                    <div class="text-right">
                                        <span class="text-2xl font-black text-white tabular-nums" data-countup="${d.busiestDay.count}">0</span>
                                        <span class="text-xs text-white/60 block -mt-1">bức ảnh</span>
                                    </div>
                                </div>
                            ` : ''}

                            <div class="recap-after recap-glass rounded-xl p-4" style="--delay: 2.1s;">
                                <div class="flex items-center justify-between mb-3">
                                    <span class="text-[10px] font-bold uppercase tracking-wider text-white/60">Phân bố theo thứ trong tuần</span>
                                </div>
                                <div class="h-20 flex items-end gap-2">${wdBarsHtml}</div>
                                ${habitLine ? `<p class="text-[11px] text-white/65 mt-3 leading-relaxed">${esc(habitLine)}</p>` : ''}
                            </div>
                        </div>
                    </div>
                `
            });
        }

        // 8. PHOTO OF THE YEAR
        if (d.topPhoto && d.topPhoto.validUrl) {
            const tp = d.topPhoto;
            const tpPlate = fmtPlate(tp.license_plate);
            const tpImg = proxied(tp.validUrl, 'full');
            const takenStr = tp.taken_at ? new Date(tp.taken_at).toLocaleDateString('vi-VN') : '';
            slides.push({
                id: 'top-photo',
                bgUrl: proxied(tp.validUrl, 'thumb'),
                bgMode: 'dark-blur',
                html: `
                    <div class="flex flex-col justify-center h-full p-6 pt-14 pb-8 text-left">
                        <p class="recap-s1 text-[11px] font-bold uppercase tracking-[0.2em] text-white/60 mb-1.5">${nextStation('Khung hình tỏa sáng nhất')}</p>
                        <p class="recap-tease text-xs text-white/75 mb-3">Và bức ảnh tỏa sáng nhất năm ${d.year} của bạn chính là...</p>
                        <div class="recap-boom rounded-xl overflow-hidden border border-white/15 bg-black/50 shadow-2xl mb-4" style="--delay: 1.05s;">
                            <img src="${escAttr(tpImg)}" alt="" class="w-full aspect-[4/3] object-cover block">
                            <div class="px-3.5 py-2.5 bg-zinc-950/90 border-t border-white/10 flex items-center justify-between gap-2 text-[11px]">
                                <span class="font-mono font-bold text-white">${esc(tpPlate)}</span>
                                <span class="text-white/55 truncate">${esc(takenStr || tp.camera_model || '')}</span>
                            </div>
                        </div>
                        <div class="recap-after" style="--delay: 1.75s;">
                            <p class="text-sm font-bold text-white truncate">${esc(tp.operator || 'VNBUSARCHIVE')}</p>
                            ${tp.location ? `<p class="text-xs text-white/60 truncate mt-0.5"><i class="fa-solid fa-location-dot mr-1"></i>${esc(tp.location)}</p>` : ''}
                        </div>
                        <div class="recap-after grid grid-cols-2 gap-2.5 mt-4" style="--delay: 2.05s;">
                            <div class="recap-glass rounded-xl px-3.5 py-2.5">
                                <p class="text-[10px] text-white/55 uppercase font-semibold">Lượt xem</p>
                                <p class="text-xl font-black text-white tabular-nums" data-countup="${tp.views}">0</p>
                            </div>
                            <div class="recap-glass rounded-xl px-3.5 py-2.5">
                                <p class="text-[10px] text-white/55 uppercase font-semibold">Lượt thích</p>
                                <p class="text-xl font-black text-white tabular-nums" data-countup="${tp.likes}">0</p>
                            </div>
                        </div>
                    </div>
                `
            });
        }

        // 9. CAMERA GEAR (only if user used >= 2 distinct cameras)
        if (d.topCameras.length >= 2) {
            const totalCamPhotos = d.topCameras.reduce((s, c) => s + c.count, 0) || 1;
            const camBarsHtml = d.topCameras.map((c, idx) => {
                const pct = Math.max(8, Math.round((c.count / totalCamPhotos) * 100));
                const cardDelay = (0.95 + idx * 0.42).toFixed(2);
                const barDelay = (1.15 + idx * 0.42).toFixed(2);
                return `
                    <div class="recap-after recap-glass rounded-xl p-3.5 recap-stack-2" style="--delay: ${cardDelay}s;">
                        <div class="flex items-center justify-between gap-2">
                            <span class="text-xs font-bold text-white truncate"><i class="fa-solid fa-camera text-white/50 mr-2"></i>${esc(c.name)}</span>
                            <span class="font-mono text-xs font-extrabold text-white shrink-0">${pct}%</span>
                        </div>
                        <div class="recap-track">
                            <div class="h-full rounded-full ${idx === 0 ? 'recap-bar-peak' : 'recap-bar-active'} recap-hbar" style="width: ${pct}%; --bar-delay: ${barDelay}s;"></div>
                        </div>
                        <p class="text-[10px] text-white/50">${fmtNum(c.count)} bức ảnh trong năm ${d.year}</p>
                    </div>
                `;
            }).join('');

            slides.push({
                id: 'cameras',
                bgUrl: heroBg,
                bgMode: 'dark-blur',
                html: `
                    <div class="flex flex-col justify-between h-full p-6 pt-14 pb-8 text-left">
                        <div>
                            <p class="recap-s1 text-[11px] font-bold uppercase tracking-[0.2em] text-white/55 mb-2">${nextStation('Kho đồ nghề')}</p>
                            <h3 class="recap-tease text-3xl font-black text-white tracking-tight leading-tight">Những người bạn đồng hành qua từng khung hình...</h3>
                        </div>
                        <div class="recap-stack-2 my-auto py-3">
                            ${camBarsHtml}
                        </div>
                    </div>
                `
            });
        }

        // 10. COMMUNITY BOND — TOP LIKED AUTHORS
        if (d.topLikedAuthors.length > 0) {
            const authorsHtml = d.topLikedAuthors.map((au, idx) => {
                const av = au.avatarUrl ? proxied(au.avatarUrl.replace(/"/g, ''), 'avatar') : 'https://files.catbox.moe/zzh1q1.png';
                const cardDelay = (1.0 + idx * 0.45).toFixed(2);
                return `
                    <div class="recap-after recap-glass rounded-xl p-3.5 flex items-center gap-3" style="--delay: ${cardDelay}s;">
                        <span class="font-mono text-sm font-black ${idx === 0 ? 'text-white' : 'text-white/45'} w-5 text-center shrink-0">#${idx + 1}</span>
                        <img src="${escAttr(av)}" alt="" class="w-10 h-10 rounded-full object-cover border border-white/20 shrink-0">
                        <div class="min-w-0 flex-1">
                            <p class="text-sm font-bold text-white truncate">${esc(au.username)}</p>
                            <p class="text-[11px] text-white/55">Bạn đã thả thích ${fmtNum(au.count)} ảnh</p>
                        </div>
                        <i class="fa-solid fa-heart text-xs ${idx === 0 ? 'text-white' : 'text-white/40'} shrink-0"></i>
                    </div>
                `;
            }).join('');

            slides.push({
                id: 'community',
                bgUrl: heroBg,
                bgMode: 'dark-blur',
                html: `
                    <div class="flex flex-col justify-between h-full p-6 pt-14 pb-8 text-left">
                        <div>
                            <p class="recap-s1 text-[11px] font-bold uppercase tracking-[0.2em] text-white/55 mb-2">${nextStation('Kết nối cộng đồng')}</p>
                            <h3 class="recap-tease text-3xl font-black text-white tracking-tight leading-tight">Những tác giả bạn yêu thích nhất năm nay...</h3>
                            <p class="recap-after text-xs text-white/65 mt-2" style="--delay: 0.55s;">Bạn đã thả ${fmtNum(d.likesGiven)} lượt thích và viết ${fmtNum(d.commentsWritten)} bình luận trong năm ${d.year}.</p>
                        </div>

                        <div class="recap-stack-2 my-auto py-3">
                            ${authorsHtml}
                        </div>

                        <p class="recap-after text-[11px] text-white/50 text-center" style="--delay: 2.35s;">Mỗi lượt thích là nguồn động lực để các tác giả tiếp tục lên đường.</p>
                    </div>
                `
            });
        }

        // 11A. 12-MONTH RHYTHM (STANDALONE)
        if (d.totalPhotos > 0) {
            slides.push({
                id: 'rhythm',
                bgUrl: heroBg,
                bgMode: 'dark-blur',
                html: `
                    <div class="flex flex-col justify-between h-full p-6 pt-14 pb-8 text-left">
                        <div>
                            <p class="recap-s1 text-[11px] font-bold uppercase tracking-[0.2em] text-white/55 mb-2">${nextStation('Nhịp độ 12 tháng')}</p>
                            <p class="recap-tease text-xs text-white/75 mb-2.5">Có một tháng bạn cầm máy ra đường nhiệt nhất năm...</p>
                            ${d.busiestMonth ? `
                                <div class="recap-s2 recap-slot-shell inline-block">
                                    <span class="text-3xl sm:text-4xl font-black text-white tracking-tight leading-tight" data-roulette="month" data-roulette-final="Tháng ${d.busiestMonth.month}">Tháng ${d.busiestMonth.month}</span>
                                </div>
                                <p class="recap-after text-sm text-white/80 mt-2.5" style="--delay: 2.05s;">Là đỉnh cao năm ${d.year} với <strong class="text-white">${fmtNum(d.busiestMonth.count)} bức ảnh</strong> chỉ riêng trong tháng này.</p>
                            ` : `
                                <h3 class="recap-boom text-3xl font-black text-white tracking-tight" style="--delay: 1.1s;">Nhịp độ săn xe năm ${d.year}</h3>
                            `}
                        </div>

                        <div class="recap-after recap-glass rounded-xl p-4" style="--delay: 1.95s;">
                            <div class="flex items-center justify-between mb-4">
                                <span class="text-[10px] font-bold uppercase tracking-wider text-white/60">Biểu đồ hoạt động năm ${d.year}</span>
                                ${d.busiestMonth ? `<span class="text-[11px] font-bold text-white">Tháng ${d.busiestMonth.month} - ${fmtNum(d.busiestMonth.count)} ảnh</span>` : ''}
                            </div>
                            <div class="h-36 flex items-end gap-1.5">${buildMonthBarsHtml(d, false)}</div>
                        </div>
                    </div>
                `
            });
        }

        // 11B. PERSONA / RANK REVEAL (STANDALONE)
        slides.push({
            id: 'persona',
            bgUrl: heroBg,
            bgMode: 'dark-blur',
            html: `
                <div class="flex flex-col justify-center h-full p-6 pt-14 pb-8 text-left">
                    <p class="recap-s1 text-[11px] font-bold uppercase tracking-[0.22em] text-white/55 mb-3">${nextStation(`Danh hiệu ${d.year}`)}</p>
                    <p class="recap-tease text-sm text-white/75 mb-3">Sau một năm cầm máy cùng VNBUSARCHIVE, bạn chính là...</p>
                    <div class="recap-s2 recap-slot-shell">
                        <h3 class="text-3xl sm:text-4xl font-black text-white tracking-tight leading-[1.15]" data-roulette="persona" data-roulette-final="${escAttr(d.persona.title)}">${esc(d.persona.title)}</h3>
                    </div>
                    <div class="recap-after mt-5 h-[2px] w-16 bg-white/40 rounded-full" style="--delay: 2.1s;"></div>
                    <p class="recap-after text-sm text-white/75 leading-relaxed mt-5" style="--delay: 2.25s;">${esc(d.persona.desc)}</p>
                </div>
            `
        });

        // 12. VNBA COMMUNITY ACHIEVEMENTS (SITE-WIDE YEAR STATS)
        const comm = d.community || { totalSubmitted: 0, totalApproved: 0, newAccounts: 0 };
        const userSharePct = (comm.totalApproved > 0 && d.totalPhotos > 0)
            ? ((d.totalPhotos / comm.totalApproved) * 100).toFixed(d.totalPhotos / comm.totalApproved >= 0.01 ? 1 : 2)
            : null;
        slides.push({
            id: 'vnba-community',
            bgUrl: heroBg,
            bgMode: 'dark-blur',
            html: `
                <div class="flex flex-col justify-between h-full p-6 pt-14 pb-8 text-left">
                    <div>
                        <p class="recap-s1 text-[11px] font-bold uppercase tracking-[0.2em] text-white/55 mb-2">${nextStation(`Cả cộng đồng VNBA ${d.year}`)}</p>
                        <h3 class="recap-tease text-3xl font-black text-white tracking-tight leading-tight">Và đây là những gì cả cộng đồng VNBA đã cùng làm nên...</h3>
                    </div>

                    <div class="recap-stack-3 my-auto py-3">
                        <div class="recap-after recap-glass rounded-xl px-4 py-4 flex items-center justify-between gap-3" style="--delay: 0.9s;">
                            <div class="flex items-center gap-3">
                                <span class="w-9 h-9 rounded-lg bg-white/10 flex items-center justify-center text-white/85"><i class="fa-solid fa-cloud-arrow-up text-sm"></i></span>
                                <div>
                                    <p class="text-xs font-bold text-white">Tổng ảnh gửi lên</p>
                                    <p class="text-[10px] text-white/50">Toàn hệ thống năm ${d.year}</p>
                                </div>
                            </div>
                            <span class="text-2xl font-black text-white tabular-nums" data-countup="${comm.totalSubmitted}">0</span>
                        </div>

                        <div class="recap-after recap-glass rounded-xl px-4 py-4 flex items-center justify-between gap-3" style="--delay: 1.55s;">
                            <div class="flex items-center gap-3">
                                <span class="w-9 h-9 rounded-lg bg-white/10 flex items-center justify-center text-white/85"><i class="fa-solid fa-circle-check text-sm"></i></span>
                                <div>
                                    <p class="text-xs font-bold text-white">Ảnh đã được duyệt</p>
                                    <p class="text-[10px] text-white/50">Lưu trữ vĩnh viễn trên VNBA</p>
                                </div>
                            </div>
                            <span class="text-2xl font-black text-white tabular-nums" data-countup="${comm.totalApproved}">0</span>
                        </div>

                        <div class="recap-after recap-glass rounded-xl px-4 py-4 flex items-center justify-between gap-3" style="--delay: 2.2s;">
                            <div class="flex items-center gap-3">
                                <span class="w-9 h-9 rounded-lg bg-white/10 flex items-center justify-center text-white/85"><i class="fa-solid fa-user-plus text-sm"></i></span>
                                <div>
                                    <p class="text-xs font-bold text-white">Tài khoản tạo mới</p>
                                    <p class="text-[10px] text-white/50">Thành viên mới gia nhập</p>
                                </div>
                            </div>
                            <span class="text-2xl font-black text-white tabular-nums" data-countup="${comm.newAccounts}">0</span>
                        </div>
                    </div>

                    <p class="recap-after text-xs text-white/75 text-center" style="--delay: 2.85s;">
                        ${userSharePct ? `Riêng bạn đã đóng góp <strong class="text-white">${userSharePct}%</strong> kho ảnh được duyệt năm ${d.year}!` : `Cảm ơn bạn đã là một phần của VNBUSARCHIVE năm ${d.year}.`}
                    </p>
                </div>
            `
        });

        // 13. VNBA INSIDE-JOKE EASTER EGG SLIDE
        slides.push({
            id: 'vnba-iykyk',
            bgUrl: '',
            bgMode: 'none',
            html: `
                <div class="flex flex-col justify-between h-full p-6 pt-14 pb-8 text-left">
                    <div>
                        <span class="recap-s1 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md recap-glass text-[10px] font-bold uppercase tracking-[0.18em] text-white/75 mb-3">
                            <i class="fa-solid fa-user-secret text-[10px]"></i> Hồ sơ mật · VNBA '${esc(d.yy)}
                        </span>
                        <h3 class="recap-s2 text-3xl font-black text-white tracking-tight leading-tight">Những con số không nằm trong báo cáo...</h3>
                    </div>

                    <div class="recap-stack-3 my-auto py-3">
                        <div class="recap-after recap-glass rounded-xl px-4 py-4 flex items-center justify-between gap-3" style="--delay: 0.9s;">
                            <div class="flex items-center gap-3">
                                <span class="w-9 h-9 rounded-lg bg-white/10 flex items-center justify-center text-white/80"><i class="fa-solid fa-gavel text-sm"></i></span>
                                <span class="text-sm font-bold text-white">Số anh Tày đã ban</span>
                            </div>
                            <span class="text-3xl font-black text-white font-mono tabular-nums" data-countup="1">0</span>
                        </div>

                        <div class="recap-after recap-glass rounded-xl px-4 py-4 flex items-center justify-between gap-3" style="--delay: 1.65s;">
                            <div class="flex items-center gap-3">
                                <span class="w-9 h-9 rounded-lg bg-white/10 flex items-center justify-center text-white/80"><i class="fa-solid fa-ban text-sm"></i></span>
                                <span class="text-sm font-bold text-white">Số em Tày đã ban</span>
                            </div>
                            <span class="text-3xl font-black text-white font-mono tabular-nums" data-countup="1">0</span>
                        </div>

                        <div class="recap-after recap-glass rounded-xl px-4 py-4 flex items-center justify-between gap-3" style="--delay: 2.4s;">
                            <div class="flex items-center gap-3">
                                <span class="w-9 h-9 rounded-lg bg-white/10 flex items-center justify-center text-white/80"><i class="fa-solid fa-fire text-sm"></i></span>
                                <span class="text-sm font-bold text-white">Số page đã var</span>
                            </div>
                            <span class="text-3xl font-black text-white font-mono tabular-nums" data-countup="2">0</span>
                        </div>
                    </div>

                    <p class="recap-after text-center font-mono text-xs text-white/60 tracking-wide" style="--delay: 3.15s;">(if you know, you know 👀)</p>
                </div>
            `
        });

        // 13B. THANK YOU & FOUNDER'S NOTE SLIDE (BEFORE FINAL SUMMARY)
        slides.push({
            id: 'thank-you',
            bgUrl: 'https://cdn.vnbusarchive.io.vn/file/1797604106932_IMG_20261218_212751.jpg',
            bgMode: 'hero',
            suspense: true,
            html: `
                <div class="flex flex-col justify-between h-full p-6 pt-14 pb-8 text-left">
                    <div class="recap-s1">
                        <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md recap-glass text-[10px] font-bold uppercase tracking-[0.18em] text-white/90">
                            <i class="fa-solid fa-heart text-[10px]"></i> Lời cảm ơn · ${d.year}
                        </span>
                    </div>

                    <div class="recap-stack-3">
                        <div class="recap-boom" style="--delay: 0.95s;">
                            <h3 class="text-2xl sm:text-3xl font-black text-white tracking-tight leading-tight drop-shadow-md">
                                Cảm ơn bạn đã đồng hành cùng VNBUSARCHIVE
                            </h3>
                        </div>

                        <div class="recap-after recap-glass rounded-xl p-4 recap-stack-2" style="--delay: 1.65s;">
                            <i class="fa-solid fa-quote-left text-white/35 text-sm"></i>
                            <p class="text-[13px] sm:text-sm text-white/90 leading-relaxed italic">
                                “Chỉ một lần thất bại cũng có thể khiến bạn hoài nghi về mọi giấc mơ mà bạn từng ấp ủ trong tim. Một ngôi sao sa dẫu vậy cũng từng tỏa sáng rực rỡ, hãy đứng dậy một lần nữa và thắp sáng lại cho những giấc mơ của bạn.”
                            </p>
                            <div class="pt-2 border-t border-white/10 flex items-center justify-between gap-2 text-[11px]">
                                <span class="font-bold text-white">— Hoyuuna</span>
                                <span class="text-white/55 font-mono">Founder VNBUSARCHIVE</span>
                            </div>
                        </div>

                        <p class="recap-after text-center text-[11px] text-white/65 tracking-wide" style="--delay: 2.35s;">
                            Hẹn gặp lại bạn trên những cung đường năm ${d.year + 1}
                        </p>
                    </div>
                </div>
            `
        });

        // 14. SUMMARY — REDESIGNED COLLECTOR'S TRANSIT BOARDING PASS (Zero Clipping, Zero Truncation, 100% WYSIWYG PNG!)
        const cardPhoto = d.topPhoto?.validUrl ? proxied(d.topPhoto.validUrl, 'full') : '';
        slides.push({
            id: 'summary',
            isSummary: true,
            bgUrl: '',
            bgMode: 'none',
            html: `
                <div class="p-3.5 pt-9 pb-3.5 text-left">
                    <div class="recap-scale-in bg-[#101013] border border-white/15 rounded-2xl overflow-hidden shadow-2xl">
                        <!-- Top Brand Strip -->
                        <div class="px-4 py-3 flex items-center justify-between gap-2 border-b border-white/10">
                            <img src="/media/combination-b.png" alt="VNBUSARCHIVE" style="height: 34px; width: auto; margin: -8px 0;" class="opacity-95">
                            <span class="text-[11px] font-semibold text-zinc-400 truncate">@${esc(d.username)}</span>
                        </div>

                        <!-- Hero Photo Banner with Editorial Title + Full Rank Overlay -->
                        <div class="relative w-full overflow-hidden bg-zinc-900" style="height: 184px;">
                            ${cardPhoto
                                ? `<img src="${escAttr(cardPhoto)}" alt="" class="w-full h-full object-cover block">`
                                : `<div class="w-full h-full flex items-center justify-center text-zinc-600 text-xs font-medium">VNBUSARCHIVE ${d.year}</div>`
                            }
                            <div class="absolute inset-0" style="background: linear-gradient(180deg, rgba(9,9,11,0.08) 0%, rgba(9,9,11,0.45) 52%, rgba(16,16,19,0.98) 100%);"></div>
                            <div class="absolute inset-x-0 bottom-0 px-4 pb-3 pt-6 flex flex-col gap-1.5">
                                <span class="text-2xl font-black text-white tracking-tight leading-none whitespace-nowrap">${esc(d.title)}</span>
                                <div>
                                    <span class="inline-block text-[11px] font-bold text-zinc-100 px-2.5 py-0.5 rounded-md border border-white/20" style="background: rgba(24,24,27,0.78);">${esc(d.persona.title)}</span>
                                </div>
                            </div>
                        </div>

                        <!-- 3-Column Headline KPI Strip -->
                        <div class="px-4 pt-3 pb-2.5 grid grid-cols-3 gap-2">
                            <div class="bg-zinc-900/90 border border-white/10 rounded-xl px-2.5 py-2.5 text-center">
                                <p class="text-[9px] font-bold uppercase tracking-wider text-zinc-400">Ảnh duyệt</p>
                                <p class="text-base font-black text-white tabular-nums mt-0.5">${fmtNum(d.totalPhotos)}</p>
                            </div>
                            <div class="bg-zinc-900/90 border border-white/10 rounded-xl px-2.5 py-2.5 text-center">
                                <p class="text-[9px] font-bold uppercase tracking-wider text-zinc-400">Số xe</p>
                                <p class="text-base font-black text-white tabular-nums mt-0.5">${fmtNum(d.uniquePlatesCount)}</p>
                            </div>
                            <div class="bg-zinc-900/90 border border-white/10 rounded-xl px-2.5 py-2.5 text-center">
                                <p class="text-[9px] font-bold uppercase tracking-wider text-zinc-400">Lượt xem</p>
                                <p class="text-base font-black text-white tabular-nums mt-0.5">${fmtNum(d.totalViews)}</p>
                            </div>
                        </div>

                        <!-- Signature Favorites (Zero Truncation) -->
                        <div class="px-4 pb-2.5 recap-stack-2">
                            <div class="grid grid-cols-2 gap-2">
                                <div class="bg-zinc-900/90 border border-white/10 rounded-xl px-3 py-2">
                                    <p class="text-[9px] font-bold uppercase tracking-wider text-zinc-400">Tuyến ruột</p>
                                    <p class="text-sm font-extrabold text-white mt-0.5 break-words">${esc(d.topRoute?.name || '---')}</p>
                                </div>
                                <div class="bg-zinc-900/90 border border-white/10 rounded-xl px-3 py-2">
                                    <p class="text-[9px] font-bold uppercase tracking-wider text-zinc-400">Xe có duyên</p>
                                    <p class="text-sm font-extrabold text-white mt-0.5 break-words">${esc(d.topPlate?.display || '---')}</p>
                                </div>
                            </div>
                            <div class="bg-zinc-900/90 border border-white/10 rounded-xl px-3 py-2">
                                <p class="text-[9px] font-bold uppercase tracking-wider text-zinc-400">Dòng xe chân ái</p>
                                <p class="text-sm font-extrabold text-white mt-0.5 leading-snug">${esc(d.topModel?.name || '---')}</p>
                            </div>
                        </div>

                        <!-- 12-Month Activity Spark Chart + 3-Box Footer Meta -->
                        <div class="px-4 pb-3 recap-stack-2">
                            <div class="bg-zinc-900/90 border border-white/10 rounded-xl px-3 py-2.5">
                                <div class="flex items-center justify-between gap-2 mb-2">
                                    <span class="text-[9px] font-bold uppercase tracking-wider text-zinc-400">Nhịp độ 12 tháng</span>
                                    <span class="text-[10px] font-bold text-white">${d.busiestMonth ? `Đỉnh điểm: Tháng ${d.busiestMonth.month} - ${fmtNum(d.busiestMonth.count)} ảnh` : `${d.year}`}</span>
                                </div>
                                <div class="h-12 flex items-end gap-1">${buildMonthBarsHtml(d, true)}</div>
                            </div>

                            <div class="grid grid-cols-3 gap-2">
                                <div class="bg-zinc-900/90 border border-white/10 rounded-xl px-2.5 py-2">
                                    <p class="text-[9px] font-bold uppercase tracking-wider text-zinc-400">Lượt thích</p>
                                    <p class="text-xs font-extrabold text-white tabular-nums mt-0.5 truncate">${fmtNum(d.totalLikesReceived)}</p>
                                </div>
                                <div class="bg-zinc-900/90 border border-white/10 rounded-xl px-2.5 py-2">
                                    <p class="text-[9px] font-bold uppercase tracking-wider text-zinc-400">Thiết bị</p>
                                    <p class="text-xs font-extrabold text-white mt-0.5 truncate">${esc(d.topCamera?.name || '---')}</p>
                                </div>
                                <div class="bg-zinc-900/90 border border-white/10 rounded-xl px-2.5 py-2">
                                    <p class="text-[9px] font-bold uppercase tracking-wider text-zinc-400">Địa điểm</p>
                                    <p class="text-xs font-extrabold text-white mt-0.5 truncate">${esc(d.topCity?.name || '---')}</p>
                                </div>
                            </div>
                        </div>

                        <!-- Perforated Transit Ticket Tear Strip -->
                        <div class="recap-ticket-cut px-4 py-3 flex items-center justify-between text-[10px] text-zinc-400">
                            <span class="font-semibold">VNBUSARCHIVE Foundation</span>
                            <span class="font-mono font-bold text-zinc-200">vnba.io.vn</span>
                        </div>
                    </div>
                </div>
            `
        });

        return slides;
    }

    function cancelCountUps() {
        for (let i = 0; i < state.countRafs.length; i++) {
            window.cancelAnimationFrame(state.countRafs[i]);
        }
        state.countRafs = [];
    }

    function runCountUps(container) {
        cancelCountUps();
        if (!container) return;
        const els = container.querySelectorAll('[data-countup]');
        els.forEach((el, idx) => {
            const target = Number(el.getAttribute('data-countup')) || 0;
            const delay = 220 + idx * 140;
            const duration = 1350;
            const startAt = performance.now() + delay;
            el.textContent = '0';
            const tick = (now) => {
                if (!isViewStillOpen()) return;
                if (now < startAt) {
                    state.countRafs.push(window.requestAnimationFrame(tick));
                    return;
                }
                const t = Math.min(1, (now - startAt) / duration);
                const eased = 1 - Math.pow(1 - t, 3);
                el.textContent = fmtNum(Math.round(target * eased));
                if (t < 1) state.countRafs.push(window.requestAnimationFrame(tick));
                else el.textContent = fmtNum(target);
            };
            state.countRafs.push(window.requestAnimationFrame(tick));
        });
    }

    function cancelRoulettes() {
        for (let i = 0; i < state.rouletteTimers.length; i++) {
            clearTimeout(state.rouletteTimers[i]);
        }
        state.rouletteTimers = [];
    }

    function getRoulettePool(kind, finalVal) {
        const d = state.data || {};
        const months = ['Tháng 1', 'Tháng 2', 'Tháng 3', 'Tháng 4', 'Tháng 5', 'Tháng 6', 'Tháng 7', 'Tháng 8', 'Tháng 9', 'Tháng 10', 'Tháng 11', 'Tháng 12'];
        const personas = [
            'Nhà Lưu Trữ Huyền Thoại', 'Người Tiên Phong', 'Lữ Khách Xuyên Việt',
            'Thợ Săn Tăng Cường', 'Thợ Săn Xe Điện', 'Tín Đồ Hanoibus',
            'Tín Đồ Xe Buýt Phương Nam', 'Chiến Thần Thaco', 'Tay Máy Bền Bỉ',
            'Tác Giả Triệu View', 'Cú Săn Cuối Tuần', 'Người Ghi Sử Đường Phố',
            'Cây Bình Luận Sôi Nổi', 'Người Ủng Hộ Nhiệt Thành', 'Hành Khách Đồng Hành'
        ];
        let raw = [];
        if (kind === 'route') raw = d.routePool || [];
        else if (kind === 'operator') raw = d.operatorPool || [];
        else if (kind === 'plate') raw = d.platePool || [];
        else if (kind === 'model') raw = d.modelPool || [];
        else if (kind === 'month') raw = months;
        else if (kind === 'persona') raw = personas;

        return [...new Set(raw)].filter(x => x && x !== finalVal);
    }

    function runRoulettes(container) {
        cancelRoulettes();
        if (!container) return;
        const els = container.querySelectorAll('[data-roulette]');
        els.forEach((el) => {
            const kind = el.getAttribute('data-roulette') || 'route';
            const finalVal = el.getAttribute('data-roulette-final') || el.textContent || '';
            const lockBox = el.closest('.recap-slot-shell, .recap-plate-badge') || el;
            const pool = getRoulettePool(kind, finalVal);

            // If DB & user genuinely only have this 1 value, just lock straight in cleanly
            if (!pool.length) {
                state.rouletteTimers.push(setTimeout(() => {
                    if (isViewStillOpen()) lockBox.classList.add('is-locked');
                }, 400));
                return;
            }

            // Build 13 real items scrolling from bottom to top, ending on exact finalVal
            const spinCount = 12;
            const reelItems = [];
            for (let i = 0; i < spinCount; i++) {
                reelItems.push(pool[i % pool.length]);
            }
            // Shuffle only the decoy prefix while preserving real DB values
            for (let i = reelItems.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                const tmp = reelItems[i];
                reelItems[i] = reelItems[j];
                reelItems[j] = tmp;
            }
            reelItems.push(finalVal);

            // Measure exact height of finalVal so multi-line text never clips
            el.textContent = finalVal;
            const measuredH = Math.max(32, Math.ceil(el.getBoundingClientRect().height));

            el.innerHTML = `
                <span class="recap-reel-window" style="height: ${measuredH}px;">
                    <span class="recap-reel-track">
                        ${reelItems.map(txt => `<span class="recap-reel-item" style="height: ${measuredH}px;">${esc(txt)}</span>`).join('')}
                    </span>
                </span>
            `;

            const track = el.querySelector('.recap-reel-track');
            if (!track) return;

            // Start vertical bottom-to-top roll with mechanical deceleration
            state.rouletteTimers.push(setTimeout(() => {
                if (!isViewStillOpen()) return;
                const targetY = (reelItems.length - 1) * measuredH;
                track.style.transition = 'transform 1.55s cubic-bezier(0.12, 0.88, 0.18, 1)';
                track.style.transform = `translate3d(0, -${targetY}px, 0)`;

                // Right as reel lands on winner -> celebrate with background fill, sheen & spring pop!
                state.rouletteTimers.push(setTimeout(() => {
                    if (!isViewStillOpen()) return;
                    el.textContent = finalVal;
                    lockBox.classList.add('is-locked');
                }, 1580));
            }, 180));
        });
    }

    function clearAutoTimer() {
        if (state.timerId) {
            clearTimeout(state.timerId);
            state.timerId = null;
        }
    }

    function scheduleAutoAdvance(ms) {
        clearAutoTimer();
        const slide = state.slides[state.idx];
        if (!slide || slide.isSummary) return;
        state.remainingMs = ms;
        state.slideStartedAt = Date.now();
        state.timerId = setTimeout(() => {
            if (isViewStillOpen() && !state.paused && state.idx < state.slides.length - 1) {
                state.idx++;
                renderCurrentSlide(1);
            }
        }, ms);
    }

    function setPaused(paused) {
        const stage = document.getElementById('vnba-recap-stage');
        const pauseActions = document.getElementById('vnba-recap-pause-actions');
        const slide = state.slides[state.idx];
        if (!stage) return;
        if (paused && (!slide || slide.isSummary)) return;
        if (paused === state.paused) return;
        state.paused = paused;
        stage.classList.toggle('recap-paused', paused);
        if (pauseActions) {
            pauseActions.classList.toggle('hidden', !paused || !slide || slide.isSummary);
        }
        if (paused) {
            if (pauseActions) {
                pauseActions.classList.remove('recap-actions-in');
                void pauseActions.offsetWidth;
                pauseActions.classList.add('recap-actions-in');
            }
            const elapsed = Date.now() - state.slideStartedAt;
            state.remainingMs = Math.max(400, state.remainingMs - elapsed);
            clearAutoTimer();
        } else {
            scheduleAutoAdvance(state.remainingMs);
        }
    }

    function resume() {
        setPaused(false);
    }

    function renderCurrentSlide(dir = 0) {
        const root = document.getElementById(ROOT_ID);
        if (!root || !state.slides.length) return;
        clearAutoTimer();
        cancelCountUps();
        cancelRoulettes();
        state.paused = false;

        const stage = root.querySelector('#vnba-recap-stage');
        const slide = state.slides[state.idx];
        const barsEl = root.querySelector('#vnba-recap-bars');
        const bgEl = root.querySelector('#vnba-recap-bg');
        const bodyEl = root.querySelector('#vnba-recap-body');
        const footerActions = root.querySelector('#vnba-recap-page-actions');
        const pauseActions = root.querySelector('#vnba-recap-pause-actions');
        if (pauseActions) pauseActions.classList.add('hidden');

        if (stage) {
            stage.classList.remove('recap-paused');
            stage.classList.toggle('recap-stage-auto', Boolean(slide && slide.isSummary));
        }

        if (barsEl) {
            barsEl.innerHTML = state.slides.map((_, i) => {
                let fillHtml = '';
                if (i < state.idx) {
                    fillHtml = '<div class="h-full recap-progress-fill w-full rounded-full"></div>';
                } else if (i === state.idx) {
                    const cls = slide.isSummary ? 'w-full' : 'recap-bar-fill is-running';
                    fillHtml = `<div class="h-full recap-progress-fill ${cls} rounded-full"></div>`;
                }
                return `<div class="flex-1 h-[3px] recap-progress-track rounded-full overflow-hidden cursor-pointer" onclick="event.stopPropagation(); app.routeRecap.goTo(${i})">${fillHtml}</div>`;
            }).join('');
        }

        if (bgEl) {
            const newLayer = document.createElement('div');
            newLayer.className = 'recap-bg-layer';
            if (slide.bgUrl) {
                let imgCls = 'w-full h-full object-cover';
                let scrimCls = 'bg-gradient-to-b from-black/75 via-black/45 to-[#09090b]';
                if (slide.bgMode === 'hero') {
                    imgCls += slide.suspense ? ' opacity-80 recap-bg-unblur' : ' opacity-80 recap-kenburns';
                    scrimCls = 'bg-gradient-to-b from-black/55 via-black/25 to-[#09090b]';
                } else if (slide.bgMode === 'dark-blur') {
                    imgCls += ' blur-md opacity-25 scale-110';
                    scrimCls = 'bg-gradient-to-b from-[#09090b]/82 via-[#09090b]/74 to-[#09090b]';
                } else {
                    imgCls += ' blur-[2px] opacity-45 recap-kenburns';
                }
                newLayer.innerHTML = `
                    <img src="${escAttr(slide.bgUrl)}" decoding="async" alt="" class="${imgCls}">
                    <div class="absolute inset-0 ${scrimCls}"></div>
                    <div class="absolute inset-0 recap-grain opacity-60"></div>
                `;
            } else {
                newLayer.innerHTML = '<div class="absolute inset-0 bg-[#09090b]"></div><div class="absolute inset-0 recap-grain opacity-50"></div>';
            }
            const oldLayers = Array.from(bgEl.children);
            oldLayers.forEach(el => el.classList.add('recap-bg-old'));
            bgEl.appendChild(newLayer);
            if (oldLayers.length > 0) {
                setTimeout(() => {
                    oldLayers.forEach(el => { if (el.parentNode === bgEl) el.remove(); });
                }, 360);
            }
        }

        if (bodyEl) {
            if (state.bodyAnimTimer) {
                clearTimeout(state.bodyAnimTimer);
                state.bodyAnimTimer = null;
            }
            bodyEl.classList.remove('recap-slide-in-fade');
            void bodyEl.offsetWidth;
            bodyEl.innerHTML = slide.html;
            bodyEl.classList.add('recap-slide-in-fade');
            state.bodyAnimTimer = setTimeout(() => {
                bodyEl.classList.remove('recap-slide-in-fade');
                state.bodyAnimTimer = null;
            }, 310);
            runCountUps(bodyEl);
            runRoulettes(bodyEl);
        }

        if (footerActions) {
            if (slide.isSummary) {
                footerActions.classList.remove('hidden');
                footerActions.classList.remove('recap-actions-in');
                void footerActions.offsetWidth;
                footerActions.classList.add('recap-actions-in');
            } else {
                footerActions.classList.add('hidden');
            }
        }

        scheduleAutoAdvance(AUTO_ADVANCE_MS);
    }

    function goToSlide(index) {
        if (!state.slides.length) return;
        const clamped = Math.max(0, Math.min(state.slides.length - 1, index));
        if (clamped === state.idx) return;
        const dir = clamped > state.idx ? 1 : -1;
        state.idx = clamped;
        renderCurrentSlide(dir);
    }

    function nextSlide() {
        if (!state.slides.length) return;
        if (state.idx < state.slides.length - 1) {
            state.idx++;
            renderCurrentSlide(1);
        }
    }

    function prevSlide() {
        if (!state.slides.length) return;
        if (state.idx > 0) {
            state.idx--;
            renderCurrentSlide(-1);
        }
    }

    function mountPageShell() {
        ensureStyles();
        const root = document.getElementById(ROOT_ID);
        if (!root) return null;

        root.innerHTML = `
            <div class="w-full flex items-center justify-center gap-3 sm:gap-5">
                <button type="button" id="vnba-recap-prev-btn" class="hidden sm:flex items-center justify-center w-10 h-10 rounded-full bg-card border border-border text-foreground hover:bg-accent transition shrink-0" aria-label="Slide trước">
                    <i class="fa-solid fa-chevron-left text-sm"></i>
                </button>
                <div id="vnba-recap-stage" class="relative w-full max-w-[420px] h-[76vh] min-h-[620px] max-h-[760px] rounded-2xl overflow-hidden bg-[#09090b] border border-border shadow-xl select-none">
                    <div id="vnba-recap-bg" class="absolute inset-0 z-0 pointer-events-none"></div>
                    <div id="vnba-recap-bars" class="absolute top-3 left-3 right-3 z-30 flex items-center gap-1.5"></div>
                    <div id="vnba-recap-body" class="relative z-20 w-full h-full"></div>
                </div>
                <button type="button" id="vnba-recap-next-btn" class="hidden sm:flex items-center justify-center w-10 h-10 rounded-full bg-card border border-border text-foreground hover:bg-accent transition shrink-0" aria-label="Slide tiếp">
                    <i class="fa-solid fa-chevron-right text-sm"></i>
                </button>
            </div>

            <div id="vnba-recap-pause-actions" class="hidden w-full max-w-[420px] mt-4 grid grid-cols-2 gap-1">
                <button type="button" id="vnba-recap-resume-btn" onclick="app.routeRecap.resume()" class="py-3 px-3 rounded-md bg-black text-white font-bold text-xs flex items-center justify-center gap-2 transition shadow-sm">
                    <i class="fa-solid fa-play"></i> Tiếp tục
                </button>
                <button type="button" id="vnba-recap-pause-download-btn" onclick="app.routeRecap.downloadCurrentSlide()" class="py-3 px-3 rounded-md bg-card border border-border text-foreground hover:bg-accent font-bold text-xs flex items-center justify-center gap-2 transition shadow-sm">
                    <i class="fa-solid fa-download"></i> Chia sẻ trạm này
                </button>
            </div>

            <div id="vnba-recap-page-actions" class="hidden w-full max-w-[420px] mt-4 grid grid-cols-2 gap-1">
                <button type="button" id="vnba-recap-download-btn" onclick="app.routeRecap.downloadCard()" class="py-3 px-3 rounded-md bg-black text-white font-bold text-xs flex items-center justify-center gap-2 transition shadow-sm">
                    <i class="fa-solid fa-download"></i> Chia sẻ ảnh
                </button>
                <button type="button" id="vnba-recap-share-btn" onclick="app.routeRecap.shareProfile()" class="py-3 px-3 rounded-md bg-card border border-border text-foreground hover:bg-accent font-bold text-xs flex items-center justify-center gap-2 transition shadow-sm">
                    <i class="fa-solid fa-share-nodes"></i> Chia sẻ hồ sơ
                </button>
            </div>
        `;

        root.querySelector('#vnba-recap-prev-btn').addEventListener('click', prevSlide);
        root.querySelector('#vnba-recap-next-btn').addEventListener('click', nextSlide);

        const stage = root.querySelector('#vnba-recap-stage');
        const startHold = (e) => {
            if (e.target.closest('button, a')) return;
            const slide = state.slides[state.idx];
            if (!slide || slide.isSummary || state.paused) return;
            state.justLockedPause = false;
            clearTimeout(state.holdTimer);
            state.holdTimer = setTimeout(() => {
                state.justLockedPause = true;
                setPaused(true);
            }, 240);
        };
        const endHold = () => {
            clearTimeout(state.holdTimer);
            if (state.justLockedPause) {
                setTimeout(() => { state.justLockedPause = false; }, 160);
            }
        };

        stage.addEventListener('mousedown', startHold);
        stage.addEventListener('mouseup', endHold);
        stage.addEventListener('mouseleave', () => clearTimeout(state.holdTimer));
        stage.addEventListener('touchstart', (e) => {
            if (e.touches && e.touches[0]) {
                state.touchStartX = e.touches[0].clientX;
                state.touchStartY = e.touches[0].clientY;
            }
            startHold(e);
        }, { passive: true });
        stage.addEventListener('touchmove', (e) => {
            if (!e.touches || !e.touches[0]) return;
            const dx = Math.abs(e.touches[0].clientX - state.touchStartX);
            const dy = Math.abs(e.touches[0].clientY - state.touchStartY);
            if (dx > 14 || dy > 14) clearTimeout(state.holdTimer);
        }, { passive: true });
        stage.addEventListener('touchend', (e) => {
            const lockedNow = state.justLockedPause;
            endHold();
            if (lockedNow || !e.changedTouches || !e.changedTouches[0]) return;
            const dx = e.changedTouches[0].clientX - state.touchStartX;
            const dy = e.changedTouches[0].clientY - state.touchStartY;
            if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy)) {
                if (dx < 0) nextSlide();
                else prevSlide();
            }
        }, { passive: true });
        stage.addEventListener('touchcancel', () => clearTimeout(state.holdTimer), { passive: true });

        stage.addEventListener('click', (e) => {
            if (state.justLockedPause || e.target.closest('button, a')) return;
            if (state.paused) {
                setPaused(false);
                return;
            }
            const rect = stage.getBoundingClientRect();
            const relX = (e.clientX - rect.left) / rect.width;
            if (relX < 0.32) prevSlide();
            else nextSlide();
        });

        return root;
    }

    function cleanup() {
        state.isActive = false;
        clearAutoTimer();
        cancelCountUps();
        cancelRoulettes();
        clearTimeout(state.holdTimer);
    }

    async function openPage(year) {
        if (!app.user) return app.utils.navigate('/auth');
        const targetYear = year || getTargetYear();
        state.year = targetYear;
        state.isActive = true;
        state.idx = 0;

        app.views.switch('route-recap-view', false);
        const titleStr = getTitle(targetYear);
        document.title = `${titleStr} | VNBUSARCHIVE`;
        const crumbEl = document.getElementById('route-recap-crumb');
        if (crumbEl) crumbEl.textContent = titleStr;
        if (app.loadingBar && app.loadingBar.finish) app.loadingBar.finish();

        const root = mountPageShell();
        if (!root) return;

        const bodyEl = root.querySelector('#vnba-recap-body');
        const bgEl = root.querySelector('#vnba-recap-bg');
        if (bgEl) bgEl.innerHTML = '<div class="absolute inset-0 bg-[#09090b]"></div><div class="absolute inset-0 recap-grain opacity-50"></div>';
        if (bodyEl) {
            bodyEl.innerHTML = `
                <div class="flex flex-col items-center justify-center h-full text-center px-6">
                    <span class="tracker-dots text-white/85 mb-4" aria-hidden="true"><span></span><span></span><span></span></span>
                    <p class="text-lg font-black tracking-tight text-white">${esc(titleStr)}</p>
                    <p class="text-xs text-zinc-400 mt-1.5">Đang ghép lại hành trình năm ${targetYear} của bạn...</p>
                </div>
            `;
        }

        if (!state.keyHandler) {
            state.keyHandler = (e) => {
                if (!isViewStillOpen()) return;
                if (e.key === 'ArrowRight' || e.key === ' ') { e.preventDefault(); nextSlide(); }
                else if (e.key === 'ArrowLeft') { e.preventDefault(); prevSlide(); }
            };
            document.addEventListener('keydown', state.keyHandler);
        }

        try {
            const data = await fetchRecapData(targetYear);
            if (!isViewStillOpen()) return;
            state.data = data;
            state.slides = buildSlides(data);
            // Preload slide background images silently so crossfade has zero image pop-in
            const seenBg = new Set();
            state.slides.forEach(s => {
                if (s.bgUrl && !seenBg.has(s.bgUrl)) {
                    seenBg.add(s.bgUrl);
                    const pre = new Image();
                    pre.decoding = 'async';
                    pre.src = s.bgUrl;
                }
            });
            state.idx = 0;
            renderCurrentSlide();
        } catch (err) {
            if (!isViewStillOpen()) return;
            if (bodyEl) {
                bodyEl.innerHTML = `
                    <div class="flex flex-col items-center justify-center h-full text-center px-6">
                        <i class="fa-solid fa-triangle-exclamation text-red-400 text-2xl mb-3"></i>
                        <p class="text-sm font-bold text-white mb-1">Không thể tải dữ liệu</p>
                        <p class="text-xs text-zinc-400">${esc(err?.message || 'Vui lòng thử lại sau.')}</p>
                    </div>
                `;
            }
        }
    }

    function open(year) {
        const path = year ? `/profile/route/${year}` : '/profile/route';
        if (window.location.pathname !== path) {
            app.utils.navigate(path);
        } else {
            openPage(year);
        }
    }

    function loadImgSafe(url) {
        return new Promise((resolve) => {
            if (!url) return resolve(null);
            const img = new Image();
            img.crossOrigin = 'anonymous';
            img.onload = () => resolve(img);
            img.onerror = () => resolve(null);
            img.src = url;
        });
    }

    function drawRoundRect(ctx, x, y, w, h, r) {
        ctx.beginPath();
        ctx.moveTo(x + r, y);
        ctx.arcTo(x + w, y, x + w, y + h, r);
        ctx.arcTo(x + w, y + h, x, y + h, r);
        ctx.arcTo(x, y + h, x, y, r);
        ctx.arcTo(x, y, x + w, y, r);
        ctx.closePath();
    }

    async function downloadCard() {
        const d = state.data;
        if (!d) return;
        const btn = document.getElementById('vnba-recap-download-btn');
        const origHtml = btn ? btn.innerHTML : '';
        if (btn) {
            btn.disabled = true;
            btn.innerHTML = '<span class="tracker-dots tracker-dots-sm" aria-hidden="true"><span></span><span></span><span></span></span> Đang tạo...';
        }

        try {
            const W = 1080, H = 1920;
            const canvas = document.createElement('canvas');
            canvas.width = W;
            canvas.height = H;
            const ctx = canvas.getContext('2d');

            // 1. Background Dark Zinc
            ctx.fillStyle = '#09090b';
            ctx.fillRect(0, 0, W, H);

            const [heroImg, logoImg] = await Promise.all([
                loadImgSafe(d.topPhoto?.validUrl ? proxied(d.topPhoto.validUrl, 'full') : ''),
                loadImgSafe('/media/combination-b.png')
            ]);

            if (heroImg) {
                ctx.save();
                ctx.globalAlpha = 0.2;
                const scale = Math.max(W / heroImg.width, 960 / heroImg.height);
                const dw = heroImg.width * scale;
                const dh = heroImg.height * scale;
                ctx.drawImage(heroImg, (W - dw) / 2, 0, dw, dh);
                ctx.restore();
                const fadeGrad = ctx.createLinearGradient(0, 0, 0, 960);
                fadeGrad.addColorStop(0, 'rgba(9,9,11,0.3)');
                fadeGrad.addColorStop(1, '#09090b');
                ctx.fillStyle = fadeGrad;
                ctx.fillRect(0, 0, W, 980);
            }

            // 2. Collector's Transit Boarding Pass Card (100% WYSIWYG with final slide!)
            const pad = 64;
            const cardX = pad, cardY = 80, cardW = W - pad * 2, cardH = H - 160;
            ctx.save();
            drawRoundRect(ctx, cardX, cardY, cardW, cardH, 36);
            ctx.fillStyle = '#101013';
            ctx.fill();
            ctx.clip();

            const innerX = cardX + 48;
            const innerW = cardW - 96;

            // Header strip: Logo + @username
            let curY = cardY + 38;
            if (logoImg) {
                const lw = 310;
                const lh = (logoImg.height / logoImg.width) * lw;
                ctx.drawImage(logoImg, innerX - 10, curY + 18 - lh / 2, lw, lh);
            }
            ctx.fillStyle = '#a1a1aa';
            ctx.font = '600 28px "Be Vietnam Pro", system-ui, sans-serif';
            ctx.textAlign = 'right';
            ctx.fillText(`@${d.username}`, innerX + innerW, curY + 29);
            ctx.textAlign = 'left';

            curY += 66;
            ctx.fillStyle = 'rgba(255,255,255,0.1)';
            ctx.fillRect(cardX, curY, cardW, 2);

            // Full-bleed Hero Photo Banner with Gradient Overlay + Title + Full Persona Badge
            const imgH = 540;
            ctx.save();
            ctx.beginPath();
            ctx.rect(cardX, curY, cardW, imgH);
            ctx.clip();
            ctx.fillStyle = '#18181b';
            ctx.fillRect(cardX, curY, cardW, imgH);
            if (heroImg) {
                const s = Math.max(cardW / heroImg.width, imgH / heroImg.height);
                const dw = heroImg.width * s;
                const dh = heroImg.height * s;
                ctx.drawImage(heroImg, cardX + (cardW - dw) / 2, curY + (imgH - dh) / 2, dw, dh);
            }
            const heroGrad = ctx.createLinearGradient(0, curY, 0, curY + imgH);
            heroGrad.addColorStop(0, 'rgba(9,9,11,0.08)');
            heroGrad.addColorStop(0.52, 'rgba(9,9,11,0.48)');
            heroGrad.addColorStop(1, '#101013');
            ctx.fillStyle = heroGrad;
            ctx.fillRect(cardX, curY, cardW, imgH);
            ctx.restore();

            // Title (single line) + Full Rank Pill at bottom of Hero Photo
            ctx.fillStyle = '#fafafa';
            ctx.font = '900 72px "Be Vietnam Pro", system-ui, sans-serif';
            ctx.fillText(d.title, innerX, curY + imgH - 86);

            ctx.font = '700 26px "Be Vietnam Pro", system-ui, sans-serif';
            const personaLabel = d.persona.title;
            const pWidth = Math.min(innerW, ctx.measureText(personaLabel).width + 44);
            ctx.fillStyle = 'rgba(24,24,27,0.82)';
            drawRoundRect(ctx, innerX, curY + imgH - 62, pWidth, 48, 12);
            ctx.fill();
            ctx.strokeStyle = 'rgba(255,255,255,0.22)';
            ctx.lineWidth = 2;
            ctx.stroke();
            ctx.fillStyle = '#f4f4f5';
            ctx.fillText(personaLabel, innerX + 22, curY + imgH - 29);

            // 3-Column Headline KPI Strip (Ảnh duyệt | Số xe | Lượt xem)
            curY += imgH + 26;
            const kpiGap = 20;
            const kpiW = (innerW - kpiGap * 2) / 3;
            const kpiH = 148;
            const kpis = [
                { label: 'ẢNH DUYỆT', val: fmtNum(d.totalPhotos) },
                { label: 'SỐ XE', val: fmtNum(d.uniquePlatesCount) },
                { label: 'LƯỢT XEM', val: fmtNum(d.totalViews) }
            ];
            kpis.forEach((k, i) => {
                const bx = innerX + i * (kpiW + kpiGap);
                ctx.fillStyle = '#18181b';
                drawRoundRect(ctx, bx, curY, kpiW, kpiH, 22);
                ctx.fill();
                ctx.strokeStyle = '#27272a';
                ctx.lineWidth = 2;
                ctx.stroke();

                ctx.textAlign = 'center';
                ctx.fillStyle = '#a1a1aa';
                ctx.font = '700 20px "Be Vietnam Pro", system-ui, sans-serif';
                ctx.fillText(k.label, bx + kpiW / 2, curY + 48);
                ctx.fillStyle = '#fafafa';
                ctx.font = '900 44px "Be Vietnam Pro", system-ui, sans-serif';
                ctx.fillText(k.val, bx + kpiW / 2, curY + 110);
            });
            ctx.textAlign = 'left';

            // Signature Favorites Row 1: Tuyến ruột + Xe có duyên (2-col, SAME font)
            curY += kpiH + 22;
            const favGap = 20;
            const favW = (innerW - favGap) / 2;
            const favH = 144;
            [
                { label: 'TUYẾN RUỘT', val: d.topRoute?.name || '---' },
                { label: 'XE CÓ DUYÊN', val: d.topPlate?.display || '---' }
            ].forEach((f, i) => {
                const bx = innerX + i * (favW + favGap);
                ctx.fillStyle = '#18181b';
                drawRoundRect(ctx, bx, curY, favW, favH, 22);
                ctx.fill();
                ctx.strokeStyle = '#27272a';
                ctx.lineWidth = 2;
                ctx.stroke();

                ctx.fillStyle = '#a1a1aa';
                ctx.font = '700 20px "Be Vietnam Pro", system-ui, sans-serif';
                ctx.fillText(f.label, bx + 28, curY + 46);
                ctx.fillStyle = '#fafafa';
                ctx.font = '800 38px "Be Vietnam Pro", system-ui, sans-serif';
                ctx.fillText(String(f.val), bx + 28, curY + 106);
            });

            // Signature Favorites Row 2: Dòng xe chân ái (FULL WIDTH — zero truncation!)
            curY += favH + 22;
            const modH = 142;
            ctx.fillStyle = '#18181b';
            drawRoundRect(ctx, innerX, curY, innerW, modH, 22);
            ctx.fill();
            ctx.strokeStyle = '#27272a';
            ctx.lineWidth = 2;
            ctx.stroke();
            ctx.fillStyle = '#a1a1aa';
            ctx.font = '700 20px "Be Vietnam Pro", system-ui, sans-serif';
            ctx.fillText('DÒNG XE CHÂN ÁI', innerX + 28, curY + 46);
            ctx.fillStyle = '#fafafa';
            ctx.font = '800 36px "Be Vietnam Pro", system-ui, sans-serif';
            ctx.fillText(String(d.topModel?.name || '---'), innerX + 28, curY + 102);

            // 12-Month Activity Bar Chart inside PNG!
            curY += modH + 22;
            const chartH = 264;
            ctx.fillStyle = '#18181b';
            drawRoundRect(ctx, innerX, curY, innerW, chartH, 22);
            ctx.fill();
            ctx.strokeStyle = '#27272a';
            ctx.lineWidth = 2;
            ctx.stroke();

            ctx.fillStyle = '#a1a1aa';
            ctx.font = '700 20px "Be Vietnam Pro", system-ui, sans-serif';
            ctx.fillText('NHỊP ĐỘ 12 THÁNG', innerX + 28, curY + 46);
            ctx.fillStyle = '#fafafa';
            ctx.textAlign = 'right';
            ctx.fillText(d.busiestMonth ? `Đỉnh điểm: Tháng ${d.busiestMonth.month} - ${fmtNum(d.busiestMonth.count)} ảnh` : `${d.year}`, innerX + innerW - 28, curY + 46);
            ctx.textAlign = 'left';

            const maxM = Math.max(1, ...d.monthCounts);
            const barAreaX = innerX + 28;
            const barAreaW = innerW - 56;
            const barGap = 14;
            const barW = (barAreaW - barGap * 11) / 12;
            const barMaxH = 136;
            const barBaseY = curY + 210;
            d.monthCounts.forEach((cnt, mIdx) => {
                const isPeak = d.busiestMonth && d.busiestMonth.month === (mIdx + 1);
                const bh = cnt > 0 ? Math.max(18, Math.round((cnt / maxM) * barMaxH)) : 10;
                const bx = barAreaX + mIdx * (barW + barGap);
                ctx.fillStyle = isPeak ? '#fafafa' : (cnt > 0 ? 'rgba(255,255,255,0.42)' : 'rgba(255,255,255,0.12)');
                drawRoundRect(ctx, bx, barBaseY - bh, barW, bh, 6);
                ctx.fill();

                ctx.fillStyle = isPeak ? '#fafafa' : '#71717a';
                ctx.font = (isPeak ? '700 ' : '500 ') + '18px ui-monospace, Menlo, monospace';
                ctx.textAlign = 'center';
                ctx.fillText(String(mIdx + 1), bx + barW / 2, barBaseY + 28);
            });
            ctx.textAlign = 'left';

            // 3-Box Footer Meta Row: Lượt thích | Thiết bị | Địa điểm
            curY += chartH + 22;
            const metaGap = 20;
            const metaW = (innerW - metaGap * 2) / 3;
            const metaH = 138;
            const metaBoxes = [
                { label: 'LƯỢT THÍCH', val: fmtNum(d.totalLikesReceived) },
                { label: 'THIẾT BỊ', val: d.topCamera?.name || '---' },
                { label: 'ĐỊA ĐIỂM', val: d.topCity?.name || '---' }
            ];
            metaBoxes.forEach((mb, i) => {
                const bx = innerX + i * (metaW + metaGap);
                ctx.fillStyle = '#18181b';
                drawRoundRect(ctx, bx, curY, metaW, metaH, 22);
                ctx.fill();
                ctx.strokeStyle = '#27272a';
                ctx.lineWidth = 2;
                ctx.stroke();

                ctx.fillStyle = '#a1a1aa';
                ctx.font = '700 19px "Be Vietnam Pro", system-ui, sans-serif';
                ctx.fillText(mb.label, bx + 24, curY + 44);

                ctx.fillStyle = '#fafafa';
                ctx.font = '800 30px "Be Vietnam Pro", system-ui, sans-serif';
                let mVal = String(mb.val);
                while (mVal.length > 3 && ctx.measureText(mVal).width > metaW - 48) {
                    mVal = mVal.slice(0, -1);
                }
                if (mVal !== String(mb.val)) mVal = mVal.slice(0, -1) + '…';
                ctx.fillText(mVal, bx + 24, curY + 98);
            });

            // Restore clip before drawing outer card border + notches
            ctx.restore();
            drawRoundRect(ctx, cardX, cardY, cardW, cardH, 36);
            ctx.strokeStyle = '#27272a';
            ctx.lineWidth = 3;
            ctx.stroke();

            // Perforated Ticket Tear Line + Notches
            const tearY = cardY + cardH - 112;
            ctx.save();
            ctx.setLineDash([12, 10]);
            ctx.strokeStyle = '#3f3f46';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(cardX + 28, tearY);
            ctx.lineTo(cardX + cardW - 28, tearY);
            ctx.stroke();
            ctx.restore();

            ctx.fillStyle = '#09090b';
            ctx.beginPath();
            ctx.arc(cardX, tearY, 24, 0, Math.PI * 2);
            ctx.arc(cardX + cardW, tearY, 24, 0, Math.PI * 2);
            ctx.fill();

            // Footer
            const footY = cardY + cardH - 44;
            ctx.fillStyle = '#a1a1aa';
            ctx.font = '600 24px "Be Vietnam Pro", system-ui, sans-serif';
            ctx.fillText('VNBUSARCHIVE Foundation', innerX, footY);
            ctx.textAlign = 'right';
            ctx.fillStyle = '#fafafa';
            ctx.fillText('vnba.io.vn', innerX + innerW, footY);

            const dataUrl = canvas.toDataURL('image/png');
            const a = document.createElement('a');
            a.href = dataUrl;
            a.download = `VNBA-Route-${d.yy}-${(d.username || 'user').replace(/[^a-z0-9_-]/gi, '')}.png`;
            document.body.appendChild(a);
            a.click();
            a.remove();
            if (app.toast && app.toast.show) app.toast.show('success', 'Đã tải xuống', 'Ảnh đã được lưu về máy');
        } catch (err) {
            console.error('VNBA Route PNG export error:', err);
            if (app.toast && app.toast.show) app.toast.show('error', 'Lỗi', 'Không thể xuất ảnh Story, vui lòng thử lại.');
        } finally {
            if (btn) {
                btn.disabled = false;
                btn.innerHTML = origHtml;
            }
        }
    }

    function shareProfile() {
        const d = state.data;
        if (!d || !d.userId) return;
        if (app.utils && app.utils.shareProfile) {
            app.utils.shareProfile(d.userId, d.username);
        } else if (app.utils && app.utils.shareLink) {
            app.utils.shareLink('/user/' + d.userId, 'Hồ sơ của ' + (d.username || 'Thành viên'), 'Đã sao chép liên kết hồ sơ!');
        }
    }

    function drawWrapped(ctx, text, x, y, maxW, lineH, maxLines = 6) {
        const words = String(text || '').split(/\s+/);
        let line = '';
        let lines = [];
        for (let i = 0; i < words.length; i++) {
            const test = line ? `${line} ${words[i]}` : words[i];
            if (ctx.measureText(test).width > maxW && line) {
                lines.push(line);
                line = words[i];
                if (lines.length >= maxLines - 1) {
                    const rest = words.slice(i).join(' ');
                    line = rest;
                    break;
                }
            } else {
                line = test;
            }
        }
        if (line) lines.push(line);
        lines.forEach((ln, idx) => {
            ctx.fillText(ln, x, y + idx * lineH);
        });
        return y + lines.length * lineH;
    }

    function drawGlassBox(ctx, x, y, w, h, r = 24) {
        ctx.fillStyle = 'rgba(24, 24, 27, 0.82)';
        drawRoundRect(ctx, x, y, w, h, r);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
        ctx.lineWidth = 2;
        ctx.stroke();
    }

    function drawCoverImg(ctx, img, x, y, w, h) {
        if (!img) return;
        const s = Math.max(w / img.width, h / img.height);
        const dw = img.width * s;
        const dh = img.height * s;
        ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
    }

    async function downloadCurrentSlide() {
        const d = state.data;
        const slide = state.slides[state.idx];
        if (!d || !slide) return;
        if (slide.isSummary) return downloadCard();

        const btn = document.getElementById('vnba-recap-pause-download-btn');
        const origHtml = btn ? btn.innerHTML : '';
        if (btn) {
            btn.disabled = true;
            btn.innerHTML = '<span class="tracker-dots tracker-dots-sm" aria-hidden="true"><span></span><span></span><span></span></span> Đang tạo...';
        }

        try {
            const W = 1080, H = 1920;
            const canvas = document.createElement('canvas');
            canvas.width = W;
            canvas.height = H;
            const ctx = canvas.getContext('2d');

            ctx.fillStyle = '#09090b';
            ctx.fillRect(0, 0, W, H);

            // Load needed images in parallel
            const extraImgs = {};
            const loads = [
                loadImgSafe(slide.bgUrl || '').then(im => { extraImgs.bg = im; }),
                loadImgSafe('/media/combination-b.png').then(im => { extraImgs.logo = im; })
            ];
            if (slide.id === 'first-last' && d.firstPhoto?.validUrl && d.lastPhoto?.validUrl) {
                loads.push(loadImgSafe(proxied(d.firstPhoto.validUrl, 'full')).then(im => { extraImgs.first = im; }));
                loads.push(loadImgSafe(proxied(d.lastPhoto.validUrl, 'full')).then(im => { extraImgs.last = im; }));
            }
            if (slide.id === 'top-photo' && d.topPhoto?.validUrl) {
                loads.push(loadImgSafe(proxied(d.topPhoto.validUrl, 'full')).then(im => { extraImgs.top = im; }));
            }
            await Promise.all(loads);

            // Background photo + mode scrim
            if (extraImgs.bg) {
                ctx.save();
                ctx.globalAlpha = slide.bgMode === 'hero' ? 0.78 : (slide.bgMode === 'soft' ? 0.45 : 0.22);
                drawCoverImg(ctx, extraImgs.bg, 0, 0, W, H);
                ctx.restore();
                const scrim = ctx.createLinearGradient(0, 0, 0, H);
                if (slide.bgMode === 'hero') {
                    scrim.addColorStop(0, 'rgba(9,9,11,0.62)');
                    scrim.addColorStop(0.45, 'rgba(9,9,11,0.35)');
                    scrim.addColorStop(1, '#09090b');
                } else {
                    scrim.addColorStop(0, 'rgba(9,9,11,0.82)');
                    scrim.addColorStop(0.5, 'rgba(9,9,11,0.72)');
                    scrim.addColorStop(1, '#09090b');
                }
                ctx.fillStyle = scrim;
                ctx.fillRect(0, 0, W, H);
            }

            const pad = 76;
            const innerW = W - pad * 2;
            const fontSans = '"Be Vietnam Pro", system-ui, sans-serif';
            const fontMono = 'ui-monospace, Menlo, monospace';
            const fmtPlate = (pl) => app.utils?.displayPlate ? app.utils.displayPlate(pl) : (pl || '');
            const fmtDate = (iso) => {
                if (!iso) return '';
                const dt = new Date(new Date(iso).getTime() + 7 * 3600000);
                if (isNaN(dt.getTime())) return '';
                return `${String(dt.getUTCDate()).padStart(2, '0')}/${String(dt.getUTCMonth() + 1).padStart(2, '0')}/${dt.getUTCFullYear()}`;
            };

            // Top Brand Header
            if (extraImgs.logo) {
                const lw = 310;
                const lh = (extraImgs.logo.height / extraImgs.logo.width) * lw;
                ctx.drawImage(extraImgs.logo, pad - 10, 108 - lh / 2, lw, lh);
            }
            ctx.fillStyle = 'rgba(255,255,255,0.68)';
            ctx.font = `600 28px ${fontSans}`;
            ctx.textAlign = 'right';
            ctx.fillText(`@${d.username}`, W - pad, 118);
            ctx.textAlign = 'left';

            const drawTag = (text, y) => {
                ctx.font = `700 24px ${fontSans}`;
                const tw = ctx.measureText(text.toUpperCase()).width + 44;
                drawGlassBox(ctx, pad, y, tw, 52, 12);
                ctx.fillStyle = 'rgba(255,255,255,0.88)';
                ctx.fillText(text.toUpperCase(), pad + 22, y + 34);
            };

            const drawHList = (title, items, startY) => {
                const rowH = 92;
                const boxH = 82 + items.length * rowH;
                drawGlassBox(ctx, pad, startY, innerW, boxH, 26);
                ctx.fillStyle = 'rgba(255,255,255,0.55)';
                ctx.font = `700 22px ${fontSans}`;
                ctx.fillText(title.toUpperCase(), pad + 36, startY + 50);
                const maxVal = Math.max(1, items[0]?.count || 1);
                items.forEach((it, idx) => {
                    const ry = startY + 96 + idx * rowH;
                    ctx.fillStyle = '#fafafa';
                    ctx.font = `700 28px ${fontSans}`;
                    let label = `#${idx + 1}  ${it.name}`;
                    while (label.length > 6 && ctx.measureText(label).width > innerW - 220) label = label.slice(0, -1);
                    if (label !== `#${idx + 1}  ${it.name}`) label = label.slice(0, -1) + '…';
                    ctx.fillText(label, pad + 36, ry);

                    ctx.textAlign = 'right';
                    ctx.fillStyle = 'rgba(255,255,255,0.85)';
                    ctx.font = `700 26px ${fontMono}`;
                    ctx.fillText(it.rightText || `${fmtNum(it.count)} ảnh`, pad + innerW - 36, ry);
                    ctx.textAlign = 'left';

                    const barY = ry + 18;
                    const barFullW = innerW - 72;
                    ctx.fillStyle = 'rgba(255,255,255,0.14)';
                    drawRoundRect(ctx, pad + 36, barY, barFullW, 14, 7);
                    ctx.fill();
                    const pct = Math.max(0.12, it.count / maxVal);
                    ctx.fillStyle = idx === 0 ? '#fafafa' : 'rgba(255,255,255,0.44)';
                    drawRoundRect(ctx, pad + 36, barY, barFullW * pct, 14, 7);
                    ctx.fill();
                });
                return startY + boxH;
            };

            const drawStatRows = (rows, startY) => {
                rows.forEach((r, idx) => {
                    const ry = startY + idx * 144;
                    drawGlassBox(ctx, pad, ry, innerW, 122, 24);
                    ctx.fillStyle = 'rgba(255,255,255,0.75)';
                    ctx.font = `600 28px ${fontSans}`;
                    ctx.fillText(r.label, pad + 38, ry + 72);
                    ctx.textAlign = 'right';
                    ctx.fillStyle = '#fafafa';
                    ctx.font = `900 44px ${fontSans}`;
                    ctx.fillText(String(r.val), pad + innerW - 38, ry + 76);
                    ctx.textAlign = 'left';
                });
            };

            // Slide-specific content
            if (slide.id === 'cover') {
                ctx.fillStyle = 'rgba(255,255,255,0.6)';
                ctx.font = `700 28px ${fontSans}`;
                ctx.fillText('HÀNH TRÌNH LƯU TRỮ', pad, 680);
                ctx.fillStyle = '#fafafa';
                ctx.font = `900 132px ${fontSans}`;
                ctx.fillText(`ROUTE '${d.yy}`, pad, 825);
                ctx.fillStyle = 'rgba(255,255,255,0.28)';
                ctx.fillRect(pad, 890, innerW, 4);
                ctx.fillStyle = '#fafafa';
                ctx.fillRect(pad, 890, innerW * 0.7, 4);
                ctx.fillStyle = 'rgba(255,255,255,0.78)';
                ctx.font = `500 34px ${fontSans}`;
                drawWrapped(ctx, `Mỗi điểm dừng là một bức ảnh. Cùng tua lại toàn bộ cung đường bạn đã đi qua trong năm ${d.year}.`, pad, 975, innerW, 50, 4);
            } else if (slide.id === 'impact') {
                drawTag('Dấu ấn đóng góp', 220);
                ctx.fillStyle = '#fafafa';
                ctx.font = `900 164px ${fontSans}`;
                ctx.fillText(fmtNum(d.totalPhotos), pad, 490);
                ctx.fillStyle = 'rgba(255,255,255,0.9)';
                ctx.font = `700 42px ${fontSans}`;
                ctx.fillText('bức ảnh đã được lưu trữ', pad, 560);
                ctx.fillStyle = 'rgba(255,255,255,0.6)';
                ctx.font = `500 28px ${fontSans}`;
                ctx.fillText(`Ghi lại ${fmtNum(d.uniquePlatesCount)} chiếc xe trong ${fmtNum(d.uniqueDaysCount)} ngày bấm máy.`, pad, 620);
                drawStatRows([
                    { label: 'Tổng lượt xem', val: fmtNum(d.totalViews) },
                    { label: 'Lượt thích nhận được', val: fmtNum(d.totalLikesReceived) },
                    { label: 'Bình luận & tương tác', val: fmtNum(d.totalCommentsReceived + d.likesGiven + d.commentsWritten) }
                ], 1120);
            } else if (slide.id === 'supporter') {
                drawTag(`Hành khách năm ${d.year}`, 260);
                ctx.fillStyle = '#fafafa';
                ctx.font = `900 66px ${fontSans}`;
                drawWrapped(ctx, 'Cảm ơn bạn đã đồng hành cùng VNBUSARCHIVE', pad, 440, innerW, 84, 3);
                drawStatRows([
                    { label: 'Ảnh đã thích', val: fmtNum(d.likesGiven) },
                    { label: 'Bình luận đã góp', val: fmtNum(d.commentsWritten) }
                ], 960);
            } else if (slide.id === 'first-last' && d.firstPhoto && d.lastPhoto) {
                drawTag('Khởi đầu & Hiện tại', 210);
                ctx.fillStyle = '#fafafa';
                ctx.font = `900 54px ${fontSans}`;
                ctx.fillText('Từ chuyến đầu tiên đến mới nhất', pad, 340);
                const cards = [
                    { tag: `MỞ BÁT · ${fmtDate(d.firstPhoto.created_at)}`, p: d.firstPhoto, img: extraImgs.first, y: 400 },
                    { tag: `GẦN NHẤT · ${fmtDate(d.lastPhoto.created_at)}`, p: d.lastPhoto, img: extraImgs.last, y: 1090 }
                ];
                cards.forEach((c) => {
                    drawGlassBox(ctx, pad, c.y, innerW, 610, 28);
                    ctx.fillStyle = '#fafafa';
                    ctx.font = `700 26px ${fontSans}`;
                    ctx.fillText(c.tag, pad + 32, c.y + 52);
                    ctx.textAlign = 'right';
                    ctx.fillText(fmtPlate(c.p.license_plate), pad + innerW - 32, c.y + 52);
                    ctx.textAlign = 'left';
                    ctx.save();
                    ctx.beginPath();
                    ctx.rect(pad + 2, c.y + 76, innerW - 4, 456);
                    ctx.clip();
                    drawCoverImg(ctx, c.img, pad + 2, c.y + 76, innerW - 4, 456);
                    ctx.restore();
                    ctx.fillStyle = 'rgba(255,255,255,0.72)';
                    ctx.font = `600 24px ${fontSans}`;
                    ctx.fillText(String(c.p.operator || 'VNBUSARCHIVE').slice(0, 42), pad + 32, c.y + 576);
                });
            } else if (slide.id === 'route' && d.topRoute) {
                drawTag('Tuyến ruột', 220);
                ctx.fillStyle = 'rgba(255,255,255,0.78)';
                ctx.font = `600 32px ${fontSans}`;
                ctx.fillText('Tuyến bạn bấm máy nhiều nhất', pad, 860);
                ctx.font = `900 84px ${fontSans}`;
                const rw = Math.min(innerW, ctx.measureText(d.topRoute.name).width + 76);
                ctx.fillStyle = '#fafafa';
                drawRoundRect(ctx, pad, 895, rw, 120, 24);
                ctx.fill();
                ctx.fillStyle = '#09090b';
                ctx.fillText(d.topRoute.name, pad + 38, 982);
                ctx.fillStyle = 'rgba(255,255,255,0.88)';
                ctx.font = `700 34px ${fontSans}`;
                ctx.fillText(`Xuất hiện ${fmtNum(d.topRoute.count)} lần trong năm ${d.year}`, pad, 1080);
                if (d.topRoutes.length > 1) {
                    drawHList(`Top ${d.topRoutes.length} tuyến xuất hiện nhiều nhất`, d.topRoutes, 1140);
                }
            } else if (slide.id === 'operator' && d.topOperator) {
                drawTag('Đơn vị vận hành', 220);
                ctx.fillStyle = 'rgba(255,255,255,0.78)';
                ctx.font = `600 32px ${fontSans}`;
                ctx.fillText('Đơn vị vận hành gắn bó nhất', pad, 880);
                ctx.fillStyle = '#fafafa';
                ctx.font = `900 62px ${fontSans}`;
                const afterY = drawWrapped(ctx, d.topOperator.name, pad, 965, innerW, 76, 3);
                ctx.fillStyle = 'rgba(255,255,255,0.85)';
                ctx.font = `700 32px ${fontSans}`;
                ctx.fillText(`${fmtNum(d.topOperator.count)} bức ảnh được ghi nhận trong năm ${d.year}`, pad, afterY + 18);
                if (d.topOperators.length > 1) {
                    drawHList(`Top ${d.topOperators.length} đơn vị vận hành`, d.topOperators, afterY + 84);
                }
            } else if (slide.id === 'vehicle' && d.topPlate) {
                drawTag('Chuyến xe có duyên', 220);
                ctx.fillStyle = 'rgba(255,255,255,0.78)';
                ctx.font = `600 32px ${fontSans}`;
                ctx.fillText('Chiếc xe lọt vào ống kính nhiều nhất', pad, 1220);
                ctx.font = `900 84px ${fontSans}`;
                const pw = Math.min(innerW, ctx.measureText(d.topPlate.display).width + 88);
                ctx.fillStyle = 'rgba(9,9,11,0.85)';
                drawRoundRect(ctx, pad, 1255, pw, 126, 22);
                ctx.fill();
                ctx.strokeStyle = 'rgba(250,250,250,0.88)';
                ctx.lineWidth = 4;
                ctx.stroke();
                ctx.fillStyle = '#fafafa';
                ctx.fillText(d.topPlate.display, pad + 44, 1344);
                drawGlassBox(ctx, pad, 1425, innerW, 146, 24);
                ctx.fillStyle = 'rgba(255,255,255,0.9)';
                ctx.font = `700 34px ${fontSans}`;
                drawWrapped(ctx, `Cả hai đã tình cờ chạm mặt nhau ${fmtNum(d.topPlate.count)} lần trên đường phố suốt năm ${d.year}.`, pad + 36, 1488, innerW - 72, 48, 2);
            } else if (slide.id === 'model' && d.topModel) {
                drawTag('Dòng xe chân ái', 220);
                ctx.fillStyle = 'rgba(255,255,255,0.78)';
                ctx.font = `600 32px ${fontSans}`;
                ctx.fillText('Dòng xe chiếm sóng ống kính nhiều nhất', pad, 900);
                ctx.fillStyle = '#fafafa';
                ctx.font = `900 64px ${fontSans}`;
                const afterY = drawWrapped(ctx, d.topModel.name, pad, 985, innerW, 78, 3);
                ctx.fillStyle = 'rgba(255,255,255,0.85)';
                ctx.font = `700 32px ${fontSans}`;
                ctx.fillText(`${fmtNum(d.topModel.count)} bức ảnh trong năm ${d.year}`, pad, afterY + 18);
                if (d.topModels.length > 1) {
                    drawHList(`Top ${d.topModels.length} dòng xe yêu thích`, d.topModels, afterY + 84);
                }
            } else if (slide.id === 'rare-finds') {
                drawTag('Khai phá & Hàng hiếm', 220);
                ctx.fillStyle = '#fafafa';
                ctx.font = `900 164px ${fontSans}`;
                ctx.fillText(fmtNum(d.firstSpotCount), pad, 490);
                ctx.fillStyle = 'rgba(255,255,255,0.9)';
                ctx.font = `700 40px ${fontSans}`;
                ctx.fillText('chiếc xe do bạn khai phá đầu tiên', pad, 560);
                ctx.fillStyle = 'rgba(255,255,255,0.6)';
                ctx.font = `500 28px ${fontSans}`;
                ctx.fillText('Là người đầu tiên trên VNBUSARCHIVE ghi lại các biển số này.', pad, 620);
                const bw = (innerW - 28) / 2;
                [
                    { label: 'Xe tăng cường', sub: 'Chạy mượn tuyến', val: fmtNum(d.borrowedCount) },
                    { label: 'Tuyến đã đi qua', sub: 'Trong bộ sưu tập', val: fmtNum(d.uniqueRoutesCount) }
                ].forEach((b, i) => {
                    const bx = pad + i * (bw + 28);
                    drawGlassBox(ctx, bx, 1280, bw, 250, 26);
                    ctx.fillStyle = '#fafafa';
                    ctx.font = `900 64px ${fontSans}`;
                    ctx.fillText(b.val, bx + 36, 1380);
                    ctx.fillStyle = 'rgba(255,255,255,0.85)';
                    ctx.font = `700 28px ${fontSans}`;
                    ctx.fillText(b.label, bx + 36, 1440);
                    ctx.fillStyle = 'rgba(255,255,255,0.5)';
                    ctx.font = `500 24px ${fontSans}`;
                    ctx.fillText(b.sub, bx + 36, 1482);
                });
            } else if (slide.id === 'habits') {
                drawTag('Địa bàn & Thói quen', 220);
                ctx.fillStyle = '#fafafa';
                ctx.font = `900 144px ${fontSans}`;
                ctx.fillText(fmtNum(d.uniqueCitiesCount), pad, 465);
                ctx.fillStyle = 'rgba(255,255,255,0.88)';
                ctx.font = `700 42px ${fontSans}`;
                ctx.fillText('địa điểm khác nhau', pad, 535);
                if (d.busiestDay) {
                    drawGlassBox(ctx, pad, 980, innerW, 150, 26);
                    ctx.fillStyle = 'rgba(255,255,255,0.55)';
                    ctx.font = `700 22px ${fontSans}`;
                    ctx.fillText('NGÀY NĂNG SUẤT NHẤT', pad + 36, 1034);
                    ctx.fillStyle = '#fafafa';
                    ctx.font = `800 42px ${fontMono}`;
                    ctx.fillText(d.busiestDay.dateStr, pad + 36, 1094);
                    ctx.textAlign = 'right';
                    ctx.font = `900 54px ${fontSans}`;
                    ctx.fillText(`${fmtNum(d.busiestDay.count)} ảnh`, pad + innerW - 36, 1084);
                    ctx.textAlign = 'left';
                }
                // 7-day bar chart
                drawGlassBox(ctx, pad, 1168, innerW, 380, 26);
                ctx.fillStyle = 'rgba(255,255,255,0.6)';
                ctx.font = `700 22px ${fontSans}`;
                ctx.fillText('PHÂN BỐ THEO THỨ TRONG TUẦN', pad + 36, 1222);
                const wdOrder = [1, 2, 3, 4, 5, 6, 0];
                const wdShort = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
                const maxWd = Math.max(1, ...d.weekdayCounts);
                const areaW = innerW - 72;
                const gap = 24;
                const bw = (areaW - gap * 6) / 7;
                wdOrder.forEach((wIdx, pos) => {
                    const cnt = d.weekdayCounts[wIdx] || 0;
                    const isPeak = cnt > 0 && cnt === maxWd;
                    const bh = cnt > 0 ? Math.max(24, Math.round((cnt / maxWd) * 190)) : 14;
                    const bx = pad + 36 + pos * (bw + gap);
                    ctx.fillStyle = isPeak ? '#fafafa' : (cnt > 0 ? 'rgba(255,255,255,0.42)' : 'rgba(255,255,255,0.12)');
                    drawRoundRect(ctx, bx, 1465 - bh, bw, bh, 10);
                    ctx.fill();
                    ctx.textAlign = 'center';
                    ctx.fillStyle = isPeak ? '#fafafa' : '#71717a';
                    ctx.font = `700 24px ${fontMono}`;
                    ctx.fillText(wdShort[wIdx], bx + bw / 2, 1506);
                });
                ctx.textAlign = 'left';
            } else if (slide.id === 'top-photo' && d.topPhoto) {
                drawTag('Khung hình tỏa sáng nhất', 220);
                drawGlassBox(ctx, pad, 340, innerW, 820, 28);
                ctx.save();
                drawRoundRect(ctx, pad + 2, 342, innerW - 4, 680, 26);
                ctx.clip();
                drawCoverImg(ctx, extraImgs.top, pad + 2, 342, innerW - 4, 680);
                ctx.restore();
                ctx.fillStyle = '#fafafa';
                ctx.font = `800 34px ${fontSans}`;
                ctx.fillText(fmtPlate(d.topPhoto.license_plate), pad + 34, 1094);
                ctx.fillStyle = 'rgba(255,255,255,0.65)';
                ctx.font = `600 26px ${fontSans}`;
                ctx.fillText(String(d.topPhoto.operator || 'VNBUSARCHIVE').slice(0, 44), pad + 34, 1136);
                drawStatRows([
                    { label: 'Lượt xem', val: fmtNum(d.topPhoto.views) },
                    { label: 'Lượt thích', val: fmtNum(d.topPhoto.likes) }
                ], 1220);
            } else if (slide.id === 'cameras' && d.topCameras.length) {
                drawTag('Kho đồ nghề', 220);
                ctx.fillStyle = '#fafafa';
                ctx.font = `900 58px ${fontSans}`;
                drawWrapped(ctx, 'Những người bạn đồng hành qua từng khung hình', pad, 360, innerW, 74, 3);
                const totalCam = d.topCameras.reduce((s, c) => s + c.count, 0) || 1;
                drawHList('Tỷ lệ ảnh theo thiết bị', d.topCameras.map(c => ({
                    name: c.name,
                    count: c.count,
                    rightText: `${Math.round((c.count / totalCam) * 100)}%`
                })), 660);
            } else if (slide.id === 'community' && d.topLikedAuthors.length) {
                drawTag('Kết nối cộng đồng', 220);
                ctx.fillStyle = '#fafafa';
                ctx.font = `900 58px ${fontSans}`;
                drawWrapped(ctx, 'Những tác giả bạn yêu thích nhất', pad, 360, innerW, 74, 2);
                drawStatRows(d.topLikedAuthors.map((a, i) => ({
                    label: `#${i + 1}  ${a.username}`,
                    val: `${fmtNum(a.count)} thích`
                })), 700);
            } else if (slide.id === 'rhythm') {
                drawTag('Nhịp độ 12 tháng', 220);
                ctx.fillStyle = '#fafafa';
                ctx.font = `900 66px ${fontSans}`;
                const hText = d.busiestMonth ? `Tháng ${d.busiestMonth.month} là đỉnh cao của bạn` : `Nhịp độ săn xe năm ${d.year}`;
                drawWrapped(ctx, hText, pad, 380, innerW, 82, 2);
                if (d.busiestMonth) {
                    ctx.fillStyle = 'rgba(255,255,255,0.75)';
                    ctx.font = `600 32px ${fontSans}`;
                    ctx.fillText(`Bạn đã lưu trữ ${fmtNum(d.busiestMonth.count)} bức ảnh trong tháng này.`, pad, 560);
                }
                drawGlassBox(ctx, pad, 940, innerW, 520, 28);
                ctx.fillStyle = 'rgba(255,255,255,0.6)';
                ctx.font = `700 24px ${fontSans}`;
                ctx.fillText(`BIỂU ĐỒ HOẠT ĐỘNG NĂM ${d.year}`, pad + 36, 1000);
                const maxM = Math.max(1, ...d.monthCounts);
                const areaW = innerW - 72;
                const gap = 16;
                const bw = (areaW - gap * 11) / 12;
                d.monthCounts.forEach((cnt, idx) => {
                    const isPeak = d.busiestMonth && d.busiestMonth.month === (idx + 1);
                    const bh = cnt > 0 ? Math.max(22, Math.round((cnt / maxM) * 290)) : 12;
                    const bx = pad + 36 + idx * (bw + gap);
                    ctx.fillStyle = isPeak ? '#fafafa' : (cnt > 0 ? 'rgba(255,255,255,0.42)' : 'rgba(255,255,255,0.12)');
                    drawRoundRect(ctx, bx, 1365 - bh, bw, bh, 8);
                    ctx.fill();
                    ctx.textAlign = 'center';
                    ctx.fillStyle = isPeak ? '#fafafa' : '#71717a';
                    ctx.font = `700 22px ${fontMono}`;
                    ctx.fillText(String(idx + 1), bx + bw / 2, 1410);
                });
                ctx.textAlign = 'left';
            } else if (slide.id === 'persona') {
                drawTag(`Danh hiệu ${d.year}`, 580);
                ctx.fillStyle = 'rgba(255,255,255,0.72)';
                ctx.font = `600 32px ${fontSans}`;
                ctx.fillText('Sau một năm cầm máy cùng VNBUSARCHIVE, bạn chính là', pad, 710);
                ctx.fillStyle = '#fafafa';
                ctx.font = `900 84px ${fontSans}`;
                const afterY = drawWrapped(ctx, d.persona.title, pad, 825, innerW, 100, 3);
                ctx.fillStyle = 'rgba(255,255,255,0.4)';
                ctx.fillRect(pad, afterY + 20, 140, 6);
                ctx.fillStyle = 'rgba(255,255,255,0.8)';
                ctx.font = `500 34px ${fontSans}`;
                drawWrapped(ctx, d.persona.desc, pad, afterY + 86, innerW, 50, 4);
            } else if (slide.id === 'vnba-community') {
                const comm = d.community || { totalSubmitted: 0, totalApproved: 0, newAccounts: 0 };
                drawTag(`Cả cộng đồng VNBA ${d.year}`, 220);
                ctx.fillStyle = '#fafafa';
                ctx.font = `900 62px ${fontSans}`;
                drawWrapped(ctx, 'Một năm rực rỡ cùng VNBUSARCHIVE', pad, 370, innerW, 78, 2);
                drawStatRows([
                    { label: 'Tổng ảnh gửi lên', val: fmtNum(comm.totalSubmitted) },
                    { label: 'Ảnh đã được duyệt', val: fmtNum(comm.totalApproved) },
                    { label: 'Tài khoản tạo mới', val: fmtNum(comm.newAccounts) }
                ], 760);
            } else if (slide.id === 'vnba-iykyk') {
                drawTag(`Hồ sơ mật · VNBA '${d.yy}`, 220);
                ctx.fillStyle = '#fafafa';
                ctx.font = `900 62px ${fontSans}`;
                drawWrapped(ctx, 'Những con số không nằm trong báo cáo...', pad, 370, innerW, 78, 2);
                drawStatRows([
                    { label: 'Số anh Tày đã ban', val: '1' },
                    { label: 'Số em Tày đã ban', val: '1' },
                    { label: 'Số page đã var', val: '2' }
                ], 760);
                ctx.textAlign = 'center';
                ctx.fillStyle = 'rgba(255,255,255,0.62)';
                ctx.font = `600 30px ${fontMono}`;
                ctx.fillText('(if you know, you know 👀)', W / 2, 1340);
                ctx.textAlign = 'left';
            } else if (slide.id === 'thank-you') {
                drawTag(`Lời cảm ơn · ${d.year}`, 220);
                ctx.fillStyle = '#fafafa';
                ctx.font = `900 60px ${fontSans}`;
                drawWrapped(ctx, 'Cảm ơn bạn đã đồng hành cùng VNBUSARCHIVE', pad, 1020, innerW, 76, 2);
                drawGlassBox(ctx, pad, 1200, innerW, 430, 28);
                ctx.fillStyle = 'rgba(255,255,255,0.92)';
                ctx.font = `italic 500 32px ${fontSans}`;
                drawWrapped(ctx, '“Chỉ một lần thất bại cũng có thể khiến bạn hoài nghi về mọi giấc mơ mà bạn từng ấp ủ trong tim. Một ngôi sao sa dẫu vậy cũng từng tỏa sáng rực rỡ, hãy đứng dậy một lần nữa và thắp sáng lại cho những giấc mơ của bạn.”', pad + 40, 1272, innerW - 80, 48, 6);
                ctx.fillStyle = 'rgba(255,255,255,0.14)';
                ctx.fillRect(pad + 40, 1545, innerW - 80, 2);
                ctx.fillStyle = '#fafafa';
                ctx.font = `700 26px ${fontSans}`;
                ctx.fillText('— Hoyuuna', pad + 40, 1595);
                ctx.textAlign = 'right';
                ctx.fillStyle = 'rgba(255,255,255,0.6)';
                ctx.font = `600 24px ${fontMono}`;
                ctx.fillText('Founder VNBUSARCHIVE', pad + innerW - 40, 1595);
                ctx.textAlign = 'left';
            }

            // Bottom Brand Footer
            ctx.fillStyle = 'rgba(255,255,255,0.16)';
            ctx.fillRect(pad, H - 150, innerW, 2);
            ctx.fillStyle = '#a1a1aa';
            ctx.font = `600 26px ${fontSans}`;
            ctx.fillText('VNBUSARCHIVE Foundation', pad, H - 90);
            ctx.textAlign = 'right';
            ctx.fillStyle = '#fafafa';
            ctx.font = `700 26px ${fontMono}`;
            ctx.fillText('vnba.io.vn', W - pad, H - 90);
            ctx.textAlign = 'left';

            const dataUrl = canvas.toDataURL('image/png');
            const a = document.createElement('a');
            a.href = dataUrl;
            a.download = `VNBA-Route-${d.yy}-${slide.id}-${(d.username || 'user').replace(/[^a-z0-9_-]/gi, '')}.png`;
            document.body.appendChild(a);
            a.click();
            a.remove();
            if (app.toast && app.toast.show) app.toast.show('success', 'Đã tải xuống', 'Ảnh đã được lưu về máy');
        } catch (err) {
            console.error('VNBA Route slide export error:', err);
            if (app.toast && app.toast.show) app.toast.show('error', 'Lỗi', 'Không thể xuất ảnh trạm này, vui lòng thử lại.');
        } finally {
            if (btn) {
                btn.disabled = false;
                btn.innerHTML = origHtml;
            }
        }
    }

    async function loadBannerBg(userId, year) {
        const imgEl = document.getElementById('vnba-route-banner-img');
        const phEl = document.getElementById('vnba-route-banner-placeholder');
        if (!imgEl || !phEl || !userId) return;
        const targetY = year || getTargetYear();
        imgEl.onload = null;
        imgEl.onerror = null;
        imgEl.classList.add('opacity-0');
        imgEl.classList.remove('opacity-100');
        phEl.classList.remove('hidden');
        phEl.classList.add('animate-pulse');
        try {
            const { data } = await window.sb
                .from('photos')
                .select('url')
                .eq('uploader_id', userId)
                .eq('status', 'approved')
                .gte('created_at', `${targetY}-01-01T00:00:00.000Z`)
                .lte('created_at', `${targetY}-12-31T23:59:59.999Z`)
                .order('views', { ascending: false, nullsFirst: false })
                .limit(1);
            const rawUrl = data?.[0]?.url;
            if (rawUrl && /^https?:\/\//i.test(rawUrl)) {
                const reveal = () => {
                    imgEl.classList.remove('opacity-0');
                    imgEl.classList.add('opacity-100');
                    phEl.classList.remove('animate-pulse');
                    phEl.classList.add('hidden');
                };
                imgEl.onload = reveal;
                imgEl.onerror = () => { phEl.classList.remove('animate-pulse'); };
                imgEl.src = proxied(rawUrl, 'thumb');
                if (imgEl.complete && imgEl.naturalWidth > 0) reveal();
            } else {
                phEl.classList.remove('animate-pulse');
            }
        } catch (e) {
            phEl.classList.remove('animate-pulse');
        }
    }

    window.addEventListener('popstate', () => {
        if (!window.location.pathname.startsWith('/profile/route')) cleanup();
    });

    window.app = window.app || {};
    window.app.routeRecap = {
        open,
        openPage,
        cleanup,
        loadBannerBg,
        goTo: goToSlide,
        next: nextSlide,
        prev: prevSlide,
        resume,
        downloadCard,
        downloadCurrentSlide,
        shareProfile,
        isSeasonActive,
        getTargetYear,
        getTitle
    };
})();
