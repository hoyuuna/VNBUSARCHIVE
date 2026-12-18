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
    const AUTO_ADVANCE_MS = 9200;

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
        isHolding: false,
        touchStartX: 0,
        touchStartY: 0,
        keyHandler: null,
        countRafs: []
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
                0%   { opacity: 0; transform: translateY(22px); filter: blur(6px); }
                100% { opacity: 1; transform: translateY(0); filter: blur(0); }
            }
            @keyframes vnbaRecapScaleIn {
                0%   { opacity: 0; transform: scale(0.93) translateY(14px); filter: blur(4px); }
                100% { opacity: 1; transform: scale(1) translateY(0); filter: blur(0); }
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
            #${ROOT_ID} .recap-s1 { animation: vnbaRecapReveal 0.85s cubic-bezier(0.16, 1, 0.3, 1) 0.12s both; }
            #${ROOT_ID} .recap-s2 { animation: vnbaRecapReveal 0.90s cubic-bezier(0.16, 1, 0.3, 1) 0.42s both; }
            #${ROOT_ID} .recap-s3 { animation: vnbaRecapReveal 0.90s cubic-bezier(0.16, 1, 0.3, 1) 0.78s both; }
            #${ROOT_ID} .recap-s4 { animation: vnbaRecapReveal 0.90s cubic-bezier(0.16, 1, 0.3, 1) 1.12s both; }
            #${ROOT_ID} .recap-s5 { animation: vnbaRecapReveal 0.90s cubic-bezier(0.16, 1, 0.3, 1) 1.45s both; }
            #${ROOT_ID} .recap-scale-in { animation: vnbaRecapScaleIn 1.05s cubic-bezier(0.16, 1, 0.3, 1) 0.22s both; }
            #${ROOT_ID} .recap-line-draw {
                transform-origin: left center;
                animation: vnbaRecapLineDraw 1.25s cubic-bezier(0.22, 1, 0.36, 1) 0.55s both;
            }
            #${ROOT_ID} .recap-chart-bar {
                transform-origin: bottom center;
                animation: vnbaRecapBarRise 0.95s cubic-bezier(0.16, 1, 0.3, 1) var(--bar-delay, 0.4s) both;
            }
            #${ROOT_ID} .recap-bar-fill.is-running {
                animation: vnbaRecapProgress ${AUTO_ADVANCE_MS}ms linear forwards;
            }
            #${ROOT_ID} .recap-paused .recap-bar-fill,
            #${ROOT_ID} .recap-paused .recap-kenburns {
                animation-play-state: paused !important;
            }
            #${ROOT_ID} .recap-glass {
                background: rgba(24, 24, 27, 0.68);
                -webkit-backdrop-filter: blur(16px);
                backdrop-filter: blur(16px);
                border: 1px solid rgba(255, 255, 255, 0.13);
            }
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
            return { title: 'Hành Khách Đồng Hành', desc: 'Cùng dõi theo từng chuyến xe và ủng hộ cộng đồng suốt năm qua.' };
        }
        const topOpLower = (stats.topOperator?.name || '').toLowerCase();
        const topModelLower = (stats.topModel?.name || '').toLowerCase();
        if (topOpLower.includes('vinbus') || topOpLower.includes('điện') || topModelLower.includes('ev') || topModelLower.includes('vinfast') || topModelLower.includes('kimlong')) {
            return { title: 'Thợ Săn Xe Điện', desc: 'Đón đầu làn sóng giao thông xanh trên mọi cung đường.' };
        }
        if (topOpLower.includes('hà nội') || topOpLower.includes('transerco') || topOpLower.includes('hanoibus')) {
            return { title: 'Tín Đồ Hanoibus', desc: 'Gắn bó mật thiết cùng những chuyến xe mang cánh chim Hà Nội.' };
        }
        if (topModelLower.includes('thaco')) {
            return { title: 'Chiến Thần Thaco', desc: 'Ống kính luôn ưu ái những chiếc Thaco lăn bánh khắp phố phường.' };
        }
        if (stats.totalPhotos >= 100) {
            return { title: 'Nhà Lưu Trữ Huyền Thoại', desc: 'Đóng góp kho tư liệu khổng lồ cho cộng đồng yêu xe buýt Việt Nam.' };
        }
        if (stats.totalPhotos >= 30) {
            return { title: 'Tay Máy Bền Bỉ', desc: 'Không ngại nắng mưa, kiên trì ghi lại từng khoảnh khắc đẹp trên đường phố.' };
        }
        if (stats.totalViews >= 5000) {
            return { title: 'Tác Giả Triệu View', desc: 'Những góc máy của bạn luôn thu hút sự chú ý lớn từ cộng đồng.' };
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
            .select('id, url, views, license_plate, operator, route_no, location, camera_model, taken_at, created_at, vehicles(model)')
            .eq('uploader_id', userId)
            .eq('status', 'approved')
            .gte('created_at', startIso)
            .lte('created_at', endIso)
            .order('created_at', { ascending: false })
            .limit(2000);
        if (pErr) throw pErr;

        const list = Array.isArray(photos) ? photos : [];
        const photoIds = list.map(p => p.id);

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

        const [likeResArr, commentResArr, givenLikesRes, writtenCommentsRes] = await Promise.all([
            Promise.all(likeChunks),
            Promise.all(commentChunks),
            window.sb.from('photo_likes').select('id', { count: 'exact', head: true }).eq('user_id', userId).gte('created_at', startIso).lte('created_at', endIso),
            window.sb.from('photo_comments').select('id', { count: 'exact', head: true }).eq('user_id', userId).gte('created_at', startIso).lte('created_at', endIso)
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

        let totalViews = 0;
        const routeFreq = {}, routePhoto = {};
        const opFreq = {}, opPhoto = {};
        const plateFreq = {}, platePhoto = {};
        const modelFreq = {}, modelPhoto = {};
        const monthCounts = Array(12).fill(0);
        const camFreq = {};
        const cityFreq = {};
        let topPhoto = null;

        list.forEach(p => {
            const v = Number(p.views) || 0;
            const l = likesByPhoto[p.id] || 0;
            totalViews += v;
            const validUrl = (p.url && /^https?:\/\//i.test(p.url)) ? p.url : null;

            if (!topPhoto || v > topPhoto.views || (v === topPhoto.views && l > topPhoto.likes)) {
                topPhoto = { ...p, views: v, likes: l, validUrl };
            }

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
                const mIdx = new Date(p.created_at).getMonth();
                if (mIdx >= 0 && mIdx < 12) monthCounts[mIdx]++;
            }

            const cam = (p.camera_model || '').trim();
            if (cam && cam !== '---' && cam.toLowerCase() !== 'n/a') {
                camFreq[cam] = (camFreq[cam] || 0) + 1;
            }

            const city = extractCity(p.location);
            if (city) cityFreq[city] = (cityFreq[city] || 0) + 1;
        });

        const getTopEntry = (freqMap, photoMap) => {
            const entries = Object.entries(freqMap).sort((a, b) => b[1] - a[1]);
            if (entries.length === 0) return null;
            const [name, count] = entries[0];
            return { name, count, photoUrl: photoMap ? (photoMap[name] || null) : null };
        };

        const topRoute = getTopEntry(routeFreq, routePhoto);
        const topOperator = getTopEntry(opFreq, opPhoto);
        const topPlateRaw = getTopEntry(plateFreq, platePhoto);
        const topPlate = topPlateRaw ? {
            ...topPlateRaw,
            display: app.utils?.displayPlate ? app.utils.displayPlate(topPlateRaw.name) : topPlateRaw.name
        } : null;
        const topModel = getTopEntry(modelFreq, modelPhoto);
        const maxMonthCount = Math.max(...monthCounts);
        const busiestMonthIdx = maxMonthCount > 0 ? monthCounts.indexOf(maxMonthCount) : -1;
        const busiestMonth = busiestMonthIdx >= 0 ? { month: busiestMonthIdx + 1, count: maxMonthCount } : null;
        const topCamera = getTopEntry(camFreq, null);
        const topCity = getTopEntry(cityFreq, null);
        const uniquePlatesCount = Object.keys(plateFreq).length;

        const stats = {
            year,
            yy: String(year).slice(-2),
            title: getTitle(year),
            username: app.username || 'Thành viên',
            avatarUrl: app.avatarUrl || '',
            userId,
            totalPhotos: list.length,
            uniquePlatesCount,
            totalViews,
            totalLikesReceived,
            totalCommentsReceived,
            likesGiven: Number(givenLikesRes?.count) || 0,
            commentsWritten: Number(writtenCommentsRes?.count) || 0,
            topRoute,
            topOperator,
            topPlate,
            topModel,
            topPhoto,
            monthCounts,
            busiestMonth,
            topCamera,
            topCity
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
            const pct = cnt > 0 ? Math.max(15, Math.round((cnt / maxM) * 100)) : 6;
            const isPeak = d.busiestMonth && d.busiestMonth.month === (i + 1);
            const barColor = isPeak ? 'bg-white' : (cnt > 0 ? 'bg-white/40' : 'bg-white/12');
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

        // 1. COVER
        slides.push({
            id: 'cover',
            bgUrl: heroBg,
            bgMode: 'soft',
            html: `
                <div class="flex flex-col justify-between h-full p-6 pt-12 pb-7 text-left">
                    <div class="recap-s1 flex items-center justify-between">
                        <img src="/media/combination-b.png" alt="VNBUSARCHIVE" class="h-4 w-auto opacity-90">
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
                            <p class="recap-s1 text-[11px] font-bold uppercase tracking-[0.2em] text-white/55 mb-3">Trạm 01 · Dấu ấn đóng góp</p>
                            <div class="recap-s2">
                                <div class="text-7xl font-black text-white tracking-tighter tabular-nums leading-none" data-countup="${d.totalPhotos}">0</div>
                                <p class="text-lg font-semibold text-white/85 mt-2">bức ảnh đã được lưu trữ</p>
                                <p class="text-xs text-white/55 mt-1">Ghi lại ${fmtNum(d.uniquePlatesCount)} chiếc xe khác nhau trên khắp nẻo đường.</p>
                            </div>
                        </div>

                        <div class="space-y-2.5">
                            <div class="recap-s3 recap-glass rounded-xl px-4 py-3.5 flex items-center justify-between">
                                <div class="flex items-center gap-3">
                                    <span class="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center text-white/80"><i class="fa-regular fa-eye text-xs"></i></span>
                                    <span class="text-xs font-medium text-white/75">Tổng lượt xem</span>
                                </div>
                                <span class="text-xl font-extrabold text-white tabular-nums" data-countup="${d.totalViews}">0</span>
                            </div>
                            <div class="recap-s4 recap-glass rounded-xl px-4 py-3.5 flex items-center justify-between">
                                <div class="flex items-center gap-3">
                                    <span class="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center text-white/80"><i class="fa-regular fa-thumbs-up text-xs"></i></span>
                                    <span class="text-xs font-medium text-white/75">Lượt thích nhận được</span>
                                </div>
                                <span class="text-xl font-extrabold text-white tabular-nums" data-countup="${d.totalLikesReceived}">0</span>
                            </div>
                            <div class="recap-s5 recap-glass rounded-xl px-4 py-3.5 flex items-center justify-between">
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
                        <p class="recap-s1 text-[11px] font-bold uppercase tracking-[0.2em] text-white/55 mb-2">Trạm 01 · Hành khách năm ${d.year}</p>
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

        // 3. TOP ROUTE & OPERATOR
        if (d.topRoute || d.topOperator) {
            const routeBg = d.topRoute?.photoUrl ? proxied(d.topRoute.photoUrl, 'full') : heroBg;
            slides.push({
                id: 'route',
                bgUrl: routeBg,
                bgMode: 'hero',
                html: `
                    <div class="flex flex-col justify-between h-full p-6 pt-14 pb-8 text-left">
                        <div class="recap-s1">
                            <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md recap-glass text-[10px] font-bold uppercase tracking-[0.18em] text-white/85">
                                <i class="fa-solid fa-route text-[10px]"></i> Trạm 02 · Tuyến ruột
                            </span>
                        </div>

                        <div class="space-y-4">
                            ${d.topRoute ? `
                                <div class="recap-s2">
                                    <p class="text-xs font-medium text-white/70 mb-2">Tuyến bạn bấm máy nhiều nhất</p>
                                    <div class="inline-block px-4 py-2 rounded-xl bg-white text-zinc-950 font-black text-3xl sm:text-4xl tracking-tight shadow-xl max-w-full break-words">
                                        ${esc(d.topRoute.name)}
                                    </div>
                                    <p class="text-sm text-white/85 font-semibold mt-3">
                                        Xuất hiện <span class="font-black text-white" data-countup="${d.topRoute.count}">0</span> lần trong bộ sưu tập năm ${d.year}
                                    </p>
                                </div>
                            ` : ''}

                            ${d.topOperator ? `
                                <div class="recap-s4 recap-glass rounded-xl p-4">
                                    <p class="text-[10px] uppercase tracking-wider text-white/55 font-bold mb-1">Đơn vị vận hành gắn bó nhất</p>
                                    <p class="text-base font-bold text-white leading-snug">${esc(d.topOperator.name)}</p>
                                    <p class="text-xs text-white/65 mt-1">${fmtNum(d.topOperator.count)} bức ảnh được ghi nhận</p>
                                </div>
                            ` : ''}
                        </div>
                    </div>
                `
            });
        }

        // 4. TOP VEHICLE & MODEL
        if (d.topPlate || d.topModel) {
            const plateBg = d.topPlate?.photoUrl ? proxied(d.topPlate.photoUrl, 'full') : heroBg;
            slides.push({
                id: 'vehicle',
                bgUrl: plateBg,
                bgMode: 'hero',
                html: `
                    <div class="flex flex-col justify-between h-full p-6 pt-14 pb-8 text-left">
                        <div class="recap-s1">
                            <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md recap-glass text-[10px] font-bold uppercase tracking-[0.18em] text-white/85">
                                <i class="fa-solid fa-bus text-[10px]"></i> Trạm 03 · Chuyến xe có duyên
                            </span>
                        </div>

                        <div class="space-y-4">
                            ${d.topPlate ? `
                                <div class="recap-s2">
                                    <p class="text-xs font-medium text-white/70 mb-2.5">Chiếc xe lọt vào ống kính nhiều nhất</p>
                                    <div class="recap-plate-badge">
                                        <span class="font-mono font-black text-3xl sm:text-4xl text-white tracking-wider">${esc(d.topPlate.display)}</span>
                                    </div>
                                    <p class="text-sm text-white/85 font-semibold mt-3">
                                        Gặp nhau <span class="font-black text-white" data-countup="${d.topPlate.count}">0</span> lần suốt năm ${d.year}
                                    </p>
                                </div>
                            ` : ''}

                            ${d.topModel ? `
                                <div class="recap-s4 recap-glass rounded-xl p-4">
                                    <p class="text-[10px] uppercase tracking-wider text-white/55 font-bold mb-1">Dòng xe chân ái</p>
                                    <p class="text-lg font-extrabold text-white leading-snug">${esc(d.topModel.name)}</p>
                                    <p class="text-xs text-white/65 mt-1">${fmtNum(d.topModel.count)} bức ảnh trong năm</p>
                                </div>
                            ` : ''}
                        </div>
                    </div>
                `
            });
        }

        // 5. PHOTO OF THE YEAR
        if (d.topPhoto && d.topPhoto.validUrl) {
            const tp = d.topPhoto;
            const tpPlate = app.utils?.displayPlate ? app.utils.displayPlate(tp.license_plate) : (tp.license_plate || '');
            const tpImg = proxied(tp.validUrl, 'full');
            const takenStr = tp.taken_at ? new Date(tp.taken_at).toLocaleDateString('vi-VN') : '';
            slides.push({
                id: 'top-photo',
                bgUrl: proxied(tp.validUrl, 'thumb'),
                bgMode: 'dark-blur',
                html: `
                    <div class="flex flex-col justify-center h-full p-6 pt-14 pb-8 text-left">
                        <p class="recap-s1 text-[11px] font-bold uppercase tracking-[0.2em] text-white/60 mb-3">Trạm 04 · Khung hình tỏa sáng nhất</p>
                        <div class="recap-scale-in rounded-xl overflow-hidden border border-white/15 bg-black/50 shadow-2xl mb-4">
                            <img src="${escAttr(tpImg)}" alt="" class="w-full aspect-[4/3] object-cover block">
                            <div class="px-3.5 py-2.5 bg-zinc-950/90 border-t border-white/10 flex items-center justify-between gap-2 text-[11px]">
                                <span class="font-mono font-bold text-white">${esc(tpPlate)}</span>
                                <span class="text-white/55 truncate">${esc(takenStr || tp.camera_model || '')}</span>
                            </div>
                        </div>
                        <div class="recap-s3">
                            <p class="text-sm font-bold text-white truncate">${esc(tp.operator || 'VNBUSARCHIVE')}</p>
                            ${tp.location ? `<p class="text-xs text-white/60 truncate mt-0.5"><i class="fa-solid fa-location-dot mr-1"></i>${esc(tp.location)}</p>` : ''}
                        </div>
                        <div class="recap-s4 grid grid-cols-2 gap-2.5 mt-4">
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

        // 6. YEAR RHYTHM (12-Month Chart) + PERSONA
        slides.push({
            id: 'persona',
            bgUrl: heroBg,
            bgMode: 'dark-blur',
            html: `
                <div class="flex flex-col justify-between h-full p-6 pt-14 pb-8 text-left">
                    <div>
                        <p class="recap-s1 text-[11px] font-bold uppercase tracking-[0.2em] text-white/55 mb-2">Trạm 05 · Danh hiệu ${d.year}</p>
                        <h3 class="recap-s2 text-3xl sm:text-4xl font-black text-white tracking-tight leading-[1.12]">${esc(d.persona.title)}</h3>
                        <p class="recap-s3 text-xs sm:text-sm text-white/70 leading-relaxed mt-2.5">${esc(d.persona.desc)}</p>
                    </div>

                    ${d.totalPhotos > 0 ? `
                        <div class="recap-s3 recap-glass rounded-xl p-4 my-3">
                            <div class="flex items-center justify-between mb-3">
                                <span class="text-[10px] font-bold uppercase tracking-wider text-white/60">Nhịp độ săn xe 12 tháng</span>
                                ${d.busiestMonth ? `<span class="text-[11px] font-bold text-white">Đỉnh điểm: T${d.busiestMonth.month} (${fmtNum(d.busiestMonth.count)} ảnh)</span>` : ''}
                            </div>
                            <div class="h-24 flex items-end gap-1.5">${buildMonthBarsHtml(d, false)}</div>
                        </div>
                    ` : ''}

                    <div class="recap-s4 space-y-2">
                        ${d.topCamera ? `
                            <div class="recap-glass rounded-xl px-4 py-2.5 flex items-center justify-between gap-3">
                                <span class="text-xs text-white/60 shrink-0"><i class="fa-solid fa-camera mr-1.5"></i>Thiết bị</span>
                                <span class="text-xs font-bold text-white truncate">${esc(d.topCamera.name)}</span>
                            </div>
                        ` : ''}
                        ${d.topCity ? `
                            <div class="recap-glass rounded-xl px-4 py-2.5 flex items-center justify-between gap-3">
                                <span class="text-xs text-white/60 shrink-0"><i class="fa-solid fa-map-pin mr-1.5"></i>Địa bàn</span>
                                <span class="text-xs font-bold text-white truncate">${esc(d.topCity.name)}</span>
                            </div>
                        ` : ''}
                    </div>
                </div>
            `
        });

        // 7. SUMMARY — 100% WYSIWYG Collector's Transit Ticket (Matches 1080x1920 PNG!)
        const cardPhoto = d.topPhoto?.validUrl ? proxied(d.topPhoto.validUrl, 'full') : '';
        slides.push({
            id: 'summary',
            isSummary: true,
            bgUrl: '',
            bgMode: 'none',
            html: `
                <div class="flex flex-col h-full p-4 pt-10 pb-4 text-left">
                    <div class="recap-scale-in bg-[#101013] border border-white/15 rounded-2xl overflow-hidden shadow-2xl flex-1 flex flex-col justify-between">
                        <!-- Top Header + Hero Photo -->
                        <div>
                            <div class="px-4 pt-3.5 pb-2.5 flex items-center justify-between gap-2">
                                <img src="/media/combination-b.png" alt="VNBUSARCHIVE" class="h-3.5 w-auto opacity-95">
                                <span class="text-[11px] font-semibold text-zinc-400 truncate">@${esc(d.username)}</span>
                            </div>
                            <div class="px-4 pb-2.5">
                                <div class="flex items-baseline justify-between gap-2">
                                    <span class="text-2xl font-black text-white tracking-tight leading-none">${esc(d.title)}</span>
                                    <span class="text-[10px] font-bold text-zinc-300 bg-white/10 px-2 py-0.5 rounded truncate">${esc(d.persona.title)}</span>
                                </div>
                            </div>
                            <div class="px-4 pb-3">
                                <div class="relative w-full h-36 rounded-xl overflow-hidden border border-white/10 bg-zinc-900">
                                    ${cardPhoto
                                        ? `<img src="${escAttr(cardPhoto)}" alt="" class="w-full h-full object-cover block">`
                                        : `<div class="w-full h-full flex items-center justify-center text-zinc-600 text-xs font-medium">VNBUSARCHIVE ${d.year}</div>`
                                    }
                                </div>
                            </div>
                        </div>

                        <!-- 6-Stat Full Grid (2x3) -->
                        <div class="px-4 pb-2.5 grid grid-cols-2 gap-1.5">
                            <div class="bg-zinc-900/90 border border-white/10 rounded-lg px-2.5 py-2">
                                <p class="text-[9px] font-bold uppercase tracking-wider text-zinc-400">Ảnh đã duyệt</p>
                                <p class="text-sm font-extrabold text-white tabular-nums leading-tight mt-0.5">${fmtNum(d.totalPhotos)}${d.uniquePlatesCount ? ` <span class="text-[10px] font-medium text-zinc-400">(${fmtNum(d.uniquePlatesCount)} xe)</span>` : ''}</p>
                            </div>
                            <div class="bg-zinc-900/90 border border-white/10 rounded-lg px-2.5 py-2">
                                <p class="text-[9px] font-bold uppercase tracking-wider text-zinc-400">Tổng lượt xem</p>
                                <p class="text-sm font-extrabold text-white tabular-nums leading-tight mt-0.5">${fmtNum(d.totalViews)}</p>
                            </div>
                            <div class="bg-zinc-900/90 border border-white/10 rounded-lg px-2.5 py-2">
                                <p class="text-[9px] font-bold uppercase tracking-wider text-zinc-400">Lượt thích</p>
                                <p class="text-sm font-extrabold text-white tabular-nums leading-tight mt-0.5">${fmtNum(d.totalLikesReceived)}</p>
                            </div>
                            <div class="bg-zinc-900/90 border border-white/10 rounded-lg px-2.5 py-2">
                                <p class="text-[9px] font-bold uppercase tracking-wider text-zinc-400">Tuyến ruột</p>
                                <p class="text-xs font-extrabold text-white truncate leading-tight mt-0.5">${esc(d.topRoute?.name || '---')}</p>
                            </div>
                            <div class="bg-zinc-900/90 border border-white/10 rounded-lg px-2.5 py-2">
                                <p class="text-[9px] font-bold uppercase tracking-wider text-zinc-400">Xe có duyên</p>
                                <p class="text-xs font-extrabold text-white font-mono truncate leading-tight mt-0.5">${esc(d.topPlate?.display || '---')}</p>
                            </div>
                            <div class="bg-zinc-900/90 border border-white/10 rounded-lg px-2.5 py-2">
                                <p class="text-[9px] font-bold uppercase tracking-wider text-zinc-400">Dòng xe chân ái</p>
                                <p class="text-xs font-extrabold text-white truncate leading-tight mt-0.5">${esc(d.topModel?.name || '---')}</p>
                            </div>
                        </div>

                        <!-- 12-Month Activity Chart + Meta Strip -->
                        <div class="px-4 pb-3 space-y-2">
                            <div class="bg-zinc-900/90 border border-white/10 rounded-lg px-3 py-2">
                                <div class="flex items-center justify-between mb-1.5">
                                    <span class="text-[9px] font-bold uppercase tracking-wider text-zinc-400">Nhịp độ 12 tháng</span>
                                    <span class="text-[10px] font-bold text-white">${d.busiestMonth ? `Đỉnh điểm: T${d.busiestMonth.month} (${fmtNum(d.busiestMonth.count)} ảnh)` : `${d.year}`}</span>
                                </div>
                                <div class="h-11 flex items-end gap-1">${buildMonthBarsHtml(d, true)}</div>
                            </div>
                            ${(d.topCamera || d.topCity) ? `
                                <div class="flex items-center justify-between gap-2 text-[10px] text-zinc-400 px-0.5">
                                    <span class="truncate">${d.topCamera ? `<i class="fa-solid fa-camera mr-1 text-zinc-500"></i>${esc(d.topCamera.name)}` : ''}</span>
                                    <span class="truncate text-right">${d.topCity ? `<i class="fa-solid fa-location-dot mr-1 text-zinc-500"></i>${esc(d.topCity.name)}` : ''}</span>
                                </div>
                            ` : ''}
                        </div>

                        <!-- Perforated Transit Ticket Tear Strip -->
                        <div class="recap-ticket-cut px-4 py-2.5 flex items-center justify-between text-[10px] text-zinc-400">
                            <span class="font-semibold">VNBUSARCHIVE Foundation</span>
                            <span class="font-mono text-zinc-200">vnba.io.vn</span>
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
                renderCurrentSlide();
            }
        }, ms);
    }

    function setPaused(paused) {
        const stage = document.getElementById('vnba-recap-stage');
        if (!stage) return;
        if (paused === state.paused) return;
        state.paused = paused;
        stage.classList.toggle('recap-paused', paused);
        if (paused) {
            const elapsed = Date.now() - state.slideStartedAt;
            state.remainingMs = Math.max(400, state.remainingMs - elapsed);
            clearAutoTimer();
        } else {
            scheduleAutoAdvance(state.remainingMs);
        }
    }

    function renderCurrentSlide() {
        const root = document.getElementById(ROOT_ID);
        if (!root || !state.slides.length) return;
        clearAutoTimer();
        cancelCountUps();
        state.paused = false;

        const stage = root.querySelector('#vnba-recap-stage');
        if (stage) stage.classList.remove('recap-paused');

        const slide = state.slides[state.idx];
        const barsEl = root.querySelector('#vnba-recap-bars');
        const bgEl = root.querySelector('#vnba-recap-bg');
        const bodyEl = root.querySelector('#vnba-recap-body');
        const footerActions = root.querySelector('#vnba-recap-page-actions');

        if (barsEl) {
            barsEl.innerHTML = state.slides.map((_, i) => {
                let fillHtml = '';
                if (i < state.idx) {
                    fillHtml = '<div class="h-full bg-white w-full rounded-full"></div>';
                } else if (i === state.idx) {
                    const cls = slide.isSummary ? 'w-full' : 'recap-bar-fill is-running';
                    fillHtml = `<div class="h-full bg-white ${cls} rounded-full"></div>`;
                }
                return `<div class="flex-1 h-[3px] bg-white/25 rounded-full overflow-hidden cursor-pointer" onclick="event.stopPropagation(); app.routeRecap.goTo(${i})">${fillHtml}</div>`;
            }).join('');
        }

        if (bgEl) {
            if (slide.bgUrl) {
                let imgCls = 'w-full h-full object-cover recap-kenburns';
                let scrimCls = 'bg-gradient-to-b from-black/75 via-black/45 to-[#09090b]';
                if (slide.bgMode === 'hero') {
                    imgCls += ' opacity-80';
                    scrimCls = 'bg-gradient-to-b from-black/55 via-black/25 to-[#09090b]';
                } else if (slide.bgMode === 'dark-blur') {
                    imgCls += ' blur-lg opacity-30 scale-110';
                    scrimCls = 'bg-gradient-to-b from-[#09090b]/80 via-[#09090b]/70 to-[#09090b]';
                } else {
                    imgCls += ' blur-[2px] opacity-45';
                }
                bgEl.innerHTML = `
                    <img src="${escAttr(slide.bgUrl)}" alt="" class="${imgCls}">
                    <div class="absolute inset-0 ${scrimCls}"></div>
                    <div class="absolute inset-0 recap-grain opacity-60"></div>
                `;
            } else {
                bgEl.innerHTML = '<div class="absolute inset-0 bg-[#09090b]"></div><div class="absolute inset-0 recap-grain opacity-50"></div>';
            }
        }

        if (bodyEl) {
            bodyEl.innerHTML = slide.html;
            runCountUps(bodyEl);
        }

        if (footerActions) {
            if (slide.isSummary) {
                footerActions.classList.remove('hidden');
            } else {
                footerActions.classList.add('hidden');
            }
        }

        scheduleAutoAdvance(AUTO_ADVANCE_MS);
    }

    function goToSlide(index) {
        if (!state.slides.length) return;
        const clamped = Math.max(0, Math.min(state.slides.length - 1, index));
        state.idx = clamped;
        renderCurrentSlide();
    }

    function nextSlide() {
        if (!state.slides.length) return;
        if (state.idx < state.slides.length - 1) {
            state.idx++;
            renderCurrentSlide();
        }
    }

    function prevSlide() {
        if (!state.slides.length) return;
        if (state.idx > 0) {
            state.idx--;
            renderCurrentSlide();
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
            state.isHolding = false;
            clearTimeout(state.holdTimer);
            state.holdTimer = setTimeout(() => {
                state.isHolding = true;
                setPaused(true);
            }, 180);
        };
        const endHold = () => {
            clearTimeout(state.holdTimer);
            if (state.isHolding) {
                setPaused(false);
                setTimeout(() => { state.isHolding = false; }, 60);
            }
        };

        stage.addEventListener('mousedown', startHold);
        stage.addEventListener('mouseup', endHold);
        stage.addEventListener('mouseleave', endHold);
        stage.addEventListener('touchstart', (e) => {
            if (e.touches && e.touches[0]) {
                state.touchStartX = e.touches[0].clientX;
                state.touchStartY = e.touches[0].clientY;
            }
            startHold(e);
        }, { passive: true });
        stage.addEventListener('touchend', (e) => {
            const wasHolding = state.isHolding;
            endHold();
            if (wasHolding || !e.changedTouches || !e.changedTouches[0]) return;
            const dx = e.changedTouches[0].clientX - state.touchStartX;
            const dy = e.changedTouches[0].clientY - state.touchStartY;
            if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy)) {
                if (dx < 0) nextSlide();
                else prevSlide();
            }
        }, { passive: true });

        stage.addEventListener('click', (e) => {
            if (state.isHolding || e.target.closest('button, a')) return;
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

            // 2. Collector's Transit Ticket Card (100% WYSIWYG with final slide!)
            const pad = 64;
            const cardX = pad, cardY = 88, cardW = W - pad * 2, cardH = H - 176;
            ctx.fillStyle = '#101013';
            drawRoundRect(ctx, cardX, cardY, cardW, cardH, 36);
            ctx.fill();
            ctx.strokeStyle = '#27272a';
            ctx.lineWidth = 3;
            ctx.stroke();

            const innerX = cardX + 52;
            const innerW = cardW - 104;

            // Header: Logo + @username
            let curY = cardY + 56;
            if (logoImg) {
                const lh = 40;
                const lw = (logoImg.width / logoImg.height) * lh;
                ctx.drawImage(logoImg, innerX, curY, lw, lh);
            }
            ctx.fillStyle = '#a1a1aa';
            ctx.font = '600 28px "Be Vietnam Pro", system-ui, sans-serif';
            ctx.textAlign = 'right';
            ctx.fillText(`@${d.username}`, innerX + innerW, curY + 30);
            ctx.textAlign = 'left';

            // Title + Persona pill
            curY += 104;
            ctx.fillStyle = '#fafafa';
            ctx.font = '900 68px "Be Vietnam Pro", system-ui, sans-serif';
            ctx.fillText(d.title, innerX, curY);

            ctx.font = '700 24px "Be Vietnam Pro", system-ui, sans-serif';
            const personaLabel = d.persona.title;
            const pWidth = Math.min(390, ctx.measureText(personaLabel).width + 36);
            ctx.fillStyle = 'rgba(255,255,255,0.1)';
            drawRoundRect(ctx, innerX + innerW - pWidth, curY - 42, pWidth, 48, 12);
            ctx.fill();
            ctx.fillStyle = '#e4e4e7';
            ctx.textAlign = 'right';
            ctx.fillText(personaLabel, innerX + innerW - 18, curY - 10);
            ctx.textAlign = 'left';

            // Hero Photo Frame
            curY += 34;
            const imgH = 440;
            ctx.save();
            drawRoundRect(ctx, innerX, curY, innerW, imgH, 24);
            ctx.clip();
            ctx.fillStyle = '#18181b';
            ctx.fillRect(innerX, curY, innerW, imgH);
            if (heroImg) {
                const s = Math.max(innerW / heroImg.width, imgH / heroImg.height);
                const dw = heroImg.width * s;
                const dh = heroImg.height * s;
                ctx.drawImage(heroImg, innerX + (innerW - dw) / 2, curY + (imgH - dh) / 2, dw, dh);
            }
            ctx.restore();
            drawRoundRect(ctx, innerX, curY, innerW, imgH, 24);
            ctx.strokeStyle = '#27272a';
            ctx.lineWidth = 2;
            ctx.stroke();

            // 6-Cell Stat Grid (2x3)
            curY += imgH + 30;
            const gridGap = 20;
            const boxW = (innerW - gridGap) / 2;
            const boxH = 148;
            const statItems = [
                { label: 'ẢNH ĐÃ DUYỆT', val: d.uniquePlatesCount ? `${fmtNum(d.totalPhotos)} (${fmtNum(d.uniquePlatesCount)} xe)` : fmtNum(d.totalPhotos) },
                { label: 'TỔNG LƯỢT XEM', val: fmtNum(d.totalViews) },
                { label: 'LƯỢT THÍCH', val: fmtNum(d.totalLikesReceived) },
                { label: 'TUYẾN RUỘT', val: d.topRoute?.name || '---' },
                { label: 'XE CÓ DUYÊN', val: d.topPlate?.display || '---' },
                { label: 'DÒNG XE CHÂN ÁI', val: d.topModel?.name || '---' }
            ];
            statItems.forEach((st, i) => {
                const col = i % 2;
                const row = Math.floor(i / 2);
                const bx = innerX + col * (boxW + gridGap);
                const by = curY + row * (boxH + gridGap);
                ctx.fillStyle = '#18181b';
                drawRoundRect(ctx, bx, by, boxW, boxH, 20);
                ctx.fill();
                ctx.strokeStyle = '#27272a';
                ctx.lineWidth = 2;
                ctx.stroke();

                ctx.fillStyle = '#a1a1aa';
                ctx.font = '700 20px "Be Vietnam Pro", system-ui, sans-serif';
                ctx.fillText(st.label, bx + 28, by + 46);

                ctx.fillStyle = '#fafafa';
                ctx.font = '800 36px "Be Vietnam Pro", system-ui, sans-serif';
                let valStr = String(st.val);
                if (valStr.length > 16) valStr = valStr.slice(0, 15) + '…';
                ctx.fillText(valStr, bx + 28, by + 108);
            });

            // 12-Month Activity Bar Chart inside PNG!
            curY += (boxH + gridGap) * 3 + 12;
            const chartH = 224;
            ctx.fillStyle = '#18181b';
            drawRoundRect(ctx, innerX, curY, innerW, chartH, 20);
            ctx.fill();
            ctx.strokeStyle = '#27272a';
            ctx.lineWidth = 2;
            ctx.stroke();

            ctx.fillStyle = '#a1a1aa';
            ctx.font = '700 20px "Be Vietnam Pro", system-ui, sans-serif';
            ctx.fillText('NHỊP ĐỘ 12 THÁNG', innerX + 28, curY + 42);
            ctx.fillStyle = '#fafafa';
            ctx.textAlign = 'right';
            ctx.fillText(d.busiestMonth ? `Đỉnh điểm: Tháng ${d.busiestMonth.month} (${fmtNum(d.busiestMonth.count)} ảnh)` : `${d.year}`, innerX + innerW - 28, curY + 42);
            ctx.textAlign = 'left';

            const maxM = Math.max(1, ...d.monthCounts);
            const barAreaX = innerX + 28;
            const barAreaW = innerW - 56;
            const barGap = 14;
            const barW = (barAreaW - barGap * 11) / 12;
            const barMaxH = 112;
            const barBaseY = curY + 174;
            d.monthCounts.forEach((cnt, mIdx) => {
                const isPeak = d.busiestMonth && d.busiestMonth.month === (mIdx + 1);
                const bh = cnt > 0 ? Math.max(16, Math.round((cnt / maxM) * barMaxH)) : 8;
                const bx = barAreaX + mIdx * (barW + barGap);
                ctx.fillStyle = isPeak ? '#fafafa' : (cnt > 0 ? 'rgba(255,255,255,0.42)' : 'rgba(255,255,255,0.12)');
                drawRoundRect(ctx, bx, barBaseY - bh, barW, bh, 6);
                ctx.fill();

                ctx.fillStyle = isPeak ? '#fafafa' : '#71717a';
                ctx.font = (isPeak ? '700 ' : '500 ') + '18px ui-monospace, Menlo, monospace';
                ctx.textAlign = 'center';
                ctx.fillText(String(mIdx + 1), bx + barW / 2, barBaseY + 26);
            });
            ctx.textAlign = 'left';

            // Camera + City Meta Strip
            if (d.topCamera || d.topCity) {
                const metaY = curY + chartH + 44;
                ctx.fillStyle = '#a1a1aa';
                ctx.font = '600 22px "Be Vietnam Pro", system-ui, sans-serif';
                if (d.topCamera) ctx.fillText(`Thiết bị: ${d.topCamera.name}`, innerX, metaY);
                if (d.topCity) {
                    ctx.textAlign = 'right';
                    ctx.fillText(`Địa bàn: ${d.topCity.name}`, innerX + innerW, metaY);
                    ctx.textAlign = 'left';
                }
            }

            // Perforated Ticket Tear Line + Notches
            const tearY = cardY + cardH - 114;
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
            const footY = cardY + cardH - 46;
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
            if (app.toast && app.toast.show) app.toast.show('success', 'Đã tải xuống', 'Ảnh Story VNBA Route đã được lưu về máy!');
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
        downloadCard,
        shareProfile,
        isSeasonActive,
        getTargetYear,
        getTitle
    };
})();
