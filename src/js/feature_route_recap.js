/**
 * ============================================================================
 * [FEATURE: VNBA ROUTE 'YY — YEAR-IN-REVIEW STORY RECAP]
 * ============================================================================
 * Hiển thị độc quyền trong /profile của chính người dùng (dịp cuối năm 15/12 -> 10/01).
 * Tôn vinh hành trình săn xe thực tế của mỗi thành viên + xuất ảnh Story 9:16 sắc nét.
 * ============================================================================
 */
(function () {
    'use strict';

    const MODAL_ID = 'vnba-route-recap-modal';
    const STYLE_ID = 'vnba-route-recap-style';
    const AUTO_ADVANCE_MS = 7500;

    const state = {
        isOpen: false,
        year: 2026,
        slides: [],
        idx: 0,
        data: null,
        timerId: null,
        paused: false,
        touchStartX: 0,
        touchStartY: 0,
        keyHandler: null
    };

    function getVnDate() {
        return new Date(Date.now() + 7 * 3600000);
    }

    function getTargetYear() {
        const vn = getVnDate();
        const y = vn.getUTCFullYear();
        const m = vn.getUTCMonth() + 1; // 1..12
        // In early January (Jan 1 - Jan 10), recap is for the year that just ended (y - 1)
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
        const yy = String(y).slice(-2);
        return `VNBA Route '${yy}`;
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

    function ensureStyles() {
        if (document.getElementById(STYLE_ID)) return;
        const style = document.createElement('style');
        style.id = STYLE_ID;
        style.textContent = `
            @keyframes vnbaRecapFadeUp {
                from { opacity: 0; transform: translateY(10px); }
                to { opacity: 1; transform: translateY(0); }
            }
            @keyframes vnbaRecapProgress {
                from { width: 0%; }
                to { width: 100%; }
            }
            #${MODAL_ID} .recap-slide-enter {
                animation: vnbaRecapFadeUp 0.36s cubic-bezier(0.16, 1, 0.3, 1) both;
            }
            #${MODAL_ID} .recap-bar-fill.is-running {
                animation: vnbaRecapProgress ${AUTO_ADVANCE_MS}ms linear forwards;
            }
            #${MODAL_ID} .recap-bar-fill.is-paused {
                animation-play-state: paused !important;
            }
            #${MODAL_ID} .recap-glass-card {
                background: rgba(24, 24, 27, 0.74);
                -webkit-backdrop-filter: blur(14px);
                backdrop-filter: blur(14px);
                border: 1px solid rgba(255, 255, 255, 0.12);
            }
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

        // Fetch approved photos uploaded by user in target year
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

        // Fetch likes received + comments received + user's own likes/comments in parallel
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
        const monthFreq = {};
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
                const mIdx = new Date(p.created_at).getMonth() + 1;
                monthFreq[mIdx] = (monthFreq[mIdx] || 0) + 1;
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
        const busiestMonth = getTopEntry(monthFreq, null);
        const topCamera = getTopEntry(camFreq, null);
        const topCity = getTopEntry(cityFreq, null);

        const stats = {
            year,
            title: getTitle(year),
            username: app.username || 'Thành viên',
            avatarUrl: app.avatarUrl || '',
            userId,
            totalPhotos: list.length,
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

    function buildSlides(d) {
        const slides = [];
        const heroBg = d.topPhoto?.validUrl ? proxied(d.topPhoto.validUrl, 'thumb') : '';
        const avatarSrc = d.avatarUrl ? proxied(d.avatarUrl.replace(/"/g, ''), 'avatar') : 'https://files.catbox.moe/zzh1q1.png';

        // Slide 1: Cover
        slides.push({
            id: 'cover',
            bgUrl: heroBg,
            html: `
                <div class="recap-slide-enter flex flex-col justify-between h-full p-6 pt-12 pb-8 text-left">
                    <div>
                        <img src="/media/combination-b.png" alt="VNBUSARCHIVE" class="h-5 w-auto opacity-90 mb-8">
                        <span class="inline-block px-2.5 py-1 rounded-md text-[11px] font-bold tracking-wider uppercase text-white/80 recap-glass-card mb-4">Tổng kết năm ${d.year}</span>
                        <h2 class="text-4xl font-extrabold text-white tracking-tight leading-[1.1] mb-3">${esc(d.title)}</h2>
                        <p class="text-sm text-white/75 leading-relaxed">Cùng nhìn lại những chuyến xe, góc máy và dấu ấn của bạn trên VNBUSARCHIVE suốt năm ${d.year}.</p>
                    </div>
                    <div class="recap-glass-card rounded-xl p-3.5 flex items-center gap-3">
                        <img src="${escAttr(avatarSrc)}" alt="" class="w-11 h-11 rounded-full object-cover border border-white/20 shrink-0">
                        <div class="min-w-0">
                            <p class="text-[11px] text-white/60 font-medium">Hồ sơ hành trình của</p>
                            <p class="text-base font-bold text-white truncate">${esc(d.username)}</p>
                        </div>
                    </div>
                </div>
            `
        });

        // Slide 2: Community Impact
        if (d.totalPhotos > 0) {
            slides.push({
                id: 'impact',
                bgUrl: heroBg,
                html: `
                    <div class="recap-slide-enter flex flex-col justify-center h-full p-6 pt-12 pb-8 text-left">
                        <p class="text-xs font-bold uppercase tracking-wider text-white/60 mb-2">Dấu ấn năm ${d.year}</p>
                        <h3 class="text-2xl font-bold text-white tracking-tight leading-snug mb-6">Bạn đã góp <span class="underline decoration-white/40 underline-offset-4">${fmtNum(d.totalPhotos)} bức ảnh</span> vào kho lưu trữ</h3>
                        <div class="grid grid-cols-2 gap-3">
                            <div class="recap-glass-card rounded-xl p-4">
                                <p class="text-[11px] text-white/60 font-medium mb-1">Lượt xem</p>
                                <p class="text-2xl font-extrabold text-white tabular-nums">${fmtNum(d.totalViews)}</p>
                            </div>
                            <div class="recap-glass-card rounded-xl p-4">
                                <p class="text-[11px] text-white/60 font-medium mb-1">Lượt thích</p>
                                <p class="text-2xl font-extrabold text-white tabular-nums">${fmtNum(d.totalLikesReceived)}</p>
                            </div>
                            <div class="recap-glass-card rounded-xl p-4">
                                <p class="text-[11px] text-white/60 font-medium mb-1">Bình luận nhận được</p>
                                <p class="text-2xl font-extrabold text-white tabular-nums">${fmtNum(d.totalCommentsReceived)}</p>
                            </div>
                            <div class="recap-glass-card rounded-xl p-4">
                                <p class="text-[11px] text-white/60 font-medium mb-1">Tương tác đã gửi</p>
                                <p class="text-2xl font-extrabold text-white tabular-nums">${fmtNum(d.likesGiven + d.commentsWritten)}</p>
                            </div>
                        </div>
                    </div>
                `
            });
        } else {
            slides.push({
                id: 'supporter',
                bgUrl: '',
                html: `
                    <div class="recap-slide-enter flex flex-col justify-center h-full p-6 pt-12 pb-8 text-left">
                        <p class="text-xs font-bold uppercase tracking-wider text-white/60 mb-2">Hành khách năm ${d.year}</p>
                        <h3 class="text-2xl font-bold text-white tracking-tight leading-snug mb-6">Cảm ơn bạn đã đồng hành cùng VNBUSARCHIVE!</h3>
                        <div class="grid grid-cols-2 gap-3 mb-5">
                            <div class="recap-glass-card rounded-xl p-4">
                                <p class="text-[11px] text-white/60 font-medium mb-1">Ảnh đã thích</p>
                                <p class="text-2xl font-extrabold text-white tabular-nums">${fmtNum(d.likesGiven)}</p>
                            </div>
                            <div class="recap-glass-card rounded-xl p-4">
                                <p class="text-[11px] text-white/60 font-medium mb-1">Bình luận đã góp</p>
                                <p class="text-2xl font-extrabold text-white tabular-nums">${fmtNum(d.commentsWritten)}</p>
                            </div>
                        </div>
                        <p class="text-xs text-white/65 leading-relaxed">Năm ${d.year + 1} hãy thử đăng tải những bức ảnh xe buýt đầu tiên của riêng bạn nhé!</p>
                    </div>
                `
            });
        }

        // Slide 3: Top Route & Operator (only if user has uploads)
        if (d.topRoute || d.topOperator) {
            const routeBg = d.topRoute?.photoUrl ? proxied(d.topRoute.photoUrl, 'full') : heroBg;
            slides.push({
                id: 'route',
                bgUrl: routeBg,
                html: `
                    <div class="recap-slide-enter flex flex-col justify-end h-full p-6 pt-14 pb-8 text-left space-y-4">
                        ${d.topRoute ? `
                            <div>
                                <p class="text-xs font-bold uppercase tracking-wider text-white/70 mb-1">Tuyến ruột của năm</p>
                                <h3 class="text-4xl font-extrabold text-white tracking-tight leading-tight drop-shadow-md break-words">${esc(d.topRoute.name)}</h3>
                                <p class="text-sm text-white/80 font-medium mt-1">Xuất hiện trong ${fmtNum(d.topRoute.count)} bức ảnh của bạn</p>
                            </div>
                        ` : ''}
                        ${d.topOperator ? `
                            <div class="recap-glass-card rounded-xl p-4">
                                <p class="text-[11px] text-white/60 font-medium mb-1">Đơn vị vận hành quen mặt nhất</p>
                                <p class="text-base font-bold text-white leading-snug">${esc(d.topOperator.name)}</p>
                                <p class="text-xs text-white/65 mt-0.5">${fmtNum(d.topOperator.count)} ảnh được ghi nhận</p>
                            </div>
                        ` : ''}
                    </div>
                `
            });
        }

        // Slide 4: Top Vehicle & Top Model
        if (d.topPlate || d.topModel) {
            const plateBg = d.topPlate?.photoUrl ? proxied(d.topPlate.photoUrl, 'full') : heroBg;
            slides.push({
                id: 'vehicle',
                bgUrl: plateBg,
                html: `
                    <div class="recap-slide-enter flex flex-col justify-end h-full p-6 pt-14 pb-8 text-left space-y-4">
                        ${d.topPlate ? `
                            <div>
                                <p class="text-xs font-bold uppercase tracking-wider text-white/70 mb-1">Chiếc xe có duyên nhất</p>
                                <h3 class="text-4xl font-extrabold text-white tracking-tight font-mono drop-shadow-md">${esc(d.topPlate.display)}</h3>
                                <p class="text-sm text-white/80 font-medium mt-1">Gặp nhau ${fmtNum(d.topPlate.count)} lần qua ống kính</p>
                            </div>
                        ` : ''}
                        ${d.topModel ? `
                            <div class="recap-glass-card rounded-xl p-4">
                                <p class="text-[11px] text-white/60 font-medium mb-1">Dòng xe chân ái</p>
                                <p class="text-base font-bold text-white leading-snug">${esc(d.topModel.name)}</p>
                                <p class="text-xs text-white/65 mt-0.5">${fmtNum(d.topModel.count)} ảnh trong năm ${d.year}</p>
                            </div>
                        ` : ''}
                    </div>
                `
            });
        }

        // Slide 5: Photo of the Year
        if (d.topPhoto && d.topPhoto.validUrl) {
            const tp = d.topPhoto;
            const tpPlate = app.utils?.displayPlate ? app.utils.displayPlate(tp.license_plate) : (tp.license_plate || '');
            const tpImg = proxied(tp.validUrl, 'full');
            slides.push({
                id: 'top-photo',
                bgUrl: proxied(tp.validUrl, 'thumb'),
                html: `
                    <div class="recap-slide-enter flex flex-col justify-center h-full p-6 pt-12 pb-8 text-left">
                        <p class="text-xs font-bold uppercase tracking-wider text-white/65 mb-2">Bức ảnh tỏa sáng nhất</p>
                        <div class="rounded-xl overflow-hidden border border-white/15 bg-black/40 shadow-xl mb-4">
                            <img src="${escAttr(tpImg)}" alt="" class="w-full aspect-[4/3] object-cover block">
                        </div>
                        <h3 class="text-2xl font-extrabold text-white tracking-tight">${esc(tpPlate)}</h3>
                        <p class="text-xs text-white/75 truncate mt-0.5">${esc(tp.operator || 'VNBUSARCHIVE')}</p>
                        <div class="flex items-center gap-4 mt-3 text-xs font-bold text-white/90">
                            <span><i class="fa-regular fa-eye mr-1.5 text-white/60"></i>${fmtNum(tp.views)} lượt xem</span>
                            <span><i class="fa-regular fa-thumbs-up mr-1.5 text-white/60"></i>${fmtNum(tp.likes)} lượt thích</span>
                        </div>
                    </div>
                `
            });
        }

        // Slide 6: Spotting Habits & Persona
        slides.push({
            id: 'persona',
            bgUrl: heroBg,
            html: `
                <div class="recap-slide-enter flex flex-col justify-center h-full p-6 pt-12 pb-8 text-left space-y-4">
                    <div>
                        <p class="text-xs font-bold uppercase tracking-wider text-white/65 mb-1.5">Danh hiệu năm ${d.year}</p>
                        <h3 class="text-3xl font-extrabold text-white tracking-tight leading-tight">${esc(d.persona.title)}</h3>
                        <p class="text-sm text-white/75 leading-relaxed mt-2">${esc(d.persona.desc)}</p>
                    </div>
                    <div class="space-y-2.5 pt-2">
                        ${d.busiestMonth ? `
                            <div class="recap-glass-card rounded-xl px-4 py-3 flex items-center justify-between gap-3">
                                <span class="text-xs text-white/65">Tháng chăm chỉ nhất</span>
                                <span class="text-sm font-bold text-white">Tháng ${d.busiestMonth.name} (${fmtNum(d.busiestMonth.count)} ảnh)</span>
                            </div>
                        ` : ''}
                        ${d.topCamera ? `
                            <div class="recap-glass-card rounded-xl px-4 py-3 flex items-center justify-between gap-3">
                                <span class="text-xs text-white/65 shrink-0">Thiết bị đồng hành</span>
                                <span class="text-sm font-bold text-white truncate">${esc(d.topCamera.name)}</span>
                            </div>
                        ` : ''}
                        ${d.topCity ? `
                            <div class="recap-glass-card rounded-xl px-4 py-3 flex items-center justify-between gap-3">
                                <span class="text-xs text-white/65 shrink-0">Địa bàn quen thuộc</span>
                                <span class="text-sm font-bold text-white truncate">${esc(d.topCity.name)}</span>
                            </div>
                        ` : ''}
                    </div>
                </div>
            `
        });

        // Slide 7: Shareable Summary Card + High-Res Download
        const cardPhoto = d.topPhoto?.validUrl ? proxied(d.topPhoto.validUrl, 'thumb') : '';
        slides.push({
            id: 'summary',
            isSummary: true,
            bgUrl: '',
            html: `
                <div class="recap-slide-enter flex flex-col justify-between h-full p-5 pt-11 pb-6 text-left">
                    <div class="bg-[#09090b] border border-white/15 rounded-xl overflow-hidden shadow-2xl flex-1 flex flex-col">
                        ${cardPhoto ? `
                            <div class="relative w-full h-36 bg-zinc-900 overflow-hidden shrink-0">
                                <img src="${escAttr(cardPhoto)}" alt="" class="w-full h-full object-cover block">
                                <div class="absolute inset-0 bg-gradient-to-t from-[#09090b] via-[#09090b]/25 to-transparent"></div>
                                <div class="absolute top-3 left-3.5">
                                    <img src="/media/combination-b.png" alt="VNBUSARCHIVE" class="h-4 w-auto drop-shadow">
                                </div>
                                <div class="absolute bottom-2.5 left-3.5 right-3.5 flex items-end justify-between gap-2">
                                    <span class="text-xl font-extrabold text-white tracking-tight leading-none">${esc(d.title)}</span>
                                    <span class="text-[11px] font-semibold text-white/75 truncate">${esc(d.username)}</span>
                                </div>
                            </div>
                        ` : `
                            <div class="p-4 border-b border-white/10 flex items-center justify-between">
                                <span class="text-lg font-extrabold text-white tracking-tight">${esc(d.title)}</span>
                                <span class="text-xs font-semibold text-white/70">${esc(d.username)}</span>
                            </div>
                        `}
                        <div class="p-4 flex-1 flex flex-col justify-between gap-3">
                            <div>
                                <p class="text-[10px] font-bold uppercase tracking-wider text-zinc-400">Danh hiệu ${d.year}</p>
                                <p class="text-base font-extrabold text-white mt-0.5">${esc(d.persona.title)}</p>
                            </div>
                            <div class="grid grid-cols-2 gap-2">
                                <div class="bg-zinc-900/90 border border-white/10 rounded-lg p-2.5">
                                    <p class="text-[10px] text-zinc-400">Ảnh đã duyệt</p>
                                    <p class="text-base font-bold text-white tabular-nums">${fmtNum(d.totalPhotos)}</p>
                                </div>
                                <div class="bg-zinc-900/90 border border-white/10 rounded-lg p-2.5">
                                    <p class="text-[10px] text-zinc-400">Tổng lượt xem</p>
                                    <p class="text-base font-bold text-white tabular-nums">${fmtNum(d.totalViews)}</p>
                                </div>
                                <div class="bg-zinc-900/90 border border-white/10 rounded-lg p-2.5">
                                    <p class="text-[10px] text-zinc-400">Tuyến ruột</p>
                                    <p class="text-sm font-bold text-white truncate">${esc(d.topRoute?.name || '---')}</p>
                                </div>
                                <div class="bg-zinc-900/90 border border-white/10 rounded-lg p-2.5">
                                    <p class="text-[10px] text-zinc-400">Xe có duyên</p>
                                    <p class="text-sm font-bold text-white font-mono truncate">${esc(d.topPlate?.display || '---')}</p>
                                </div>
                            </div>
                            <div class="flex items-center justify-between text-[10px] text-zinc-500 pt-1 border-t border-white/10">
                                <span>VNBUSARCHIVE Foundation</span>
                                <span class="font-mono">vnba.io.vn</span>
                            </div>
                        </div>
                    </div>
                    <div class="grid grid-cols-2 gap-1.5 mt-3 shrink-0" onclick="event.stopPropagation()">
                        <button type="button" id="vnba-recap-download-btn" onclick="app.routeRecap.downloadCard()" class="py-2.5 px-3 rounded-md bg-white text-zinc-950 font-bold text-xs flex items-center justify-center gap-1.5 transition">
                            <i class="fa-solid fa-download"></i> Tải ảnh Story
                        </button>
                        <button type="button" onclick="app.utils.shareProfile()" class="py-2.5 px-3 rounded-md recap-glass-card text-white font-bold text-xs flex items-center justify-center gap-1.5 transition">
                            <i class="fa-solid fa-share-nodes"></i> Chia sẻ hồ sơ
                        </button>
                    </div>
                </div>
            `
        });

        return slides;
    }

    function clearAutoTimer() {
        if (state.timerId) {
            clearTimeout(state.timerId);
            state.timerId = null;
        }
    }

    function renderCurrentSlide() {
        const modal = document.getElementById(MODAL_ID);
        if (!modal || !state.slides.length) return;
        clearAutoTimer();

        const slide = state.slides[state.idx];
        const barsEl = modal.querySelector('#vnba-recap-bars');
        const bgEl = modal.querySelector('#vnba-recap-bg');
        const bodyEl = modal.querySelector('#vnba-recap-body');

        if (barsEl) {
            barsEl.innerHTML = state.slides.map((_, i) => {
                let fillHtml = '';
                if (i < state.idx) {
                    fillHtml = '<div class="h-full bg-white w-full rounded-full"></div>';
                } else if (i === state.idx) {
                    const cls = slide.isSummary ? 'w-full' : 'recap-bar-fill is-running';
                    fillHtml = `<div class="h-full bg-white ${cls} rounded-full"></div>`;
                }
                return `<div class="flex-1 h-[3px] bg-white/25 rounded-full overflow-hidden">${fillHtml}</div>`;
            }).join('');
        }

        if (bgEl) {
            if (slide.bgUrl) {
                const blurCls = (slide.id === 'route' || slide.id === 'vehicle') ? 'scale-105 opacity-75' : 'scale-110 blur-md opacity-40';
                bgEl.innerHTML = `
                    <img src="${escAttr(slide.bgUrl)}" alt="" class="w-full h-full object-cover ${blurCls} transition-opacity duration-300">
                    <div class="absolute inset-0 bg-gradient-to-b from-black/70 via-black/45 to-[#09090b]"></div>
                `;
            } else {
                bgEl.innerHTML = '<div class="absolute inset-0 bg-[#09090b]"></div>';
            }
        }

        if (bodyEl) {
            bodyEl.innerHTML = slide.html;
        }

        if (!slide.isSummary) {
            state.timerId = setTimeout(() => {
                if (state.isOpen && state.idx < state.slides.length - 1) {
                    state.idx++;
                    renderCurrentSlide();
                }
            }, AUTO_ADVANCE_MS);
        }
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

    function ensureModal() {
        ensureStyles();
        let modal = document.getElementById(MODAL_ID);
        if (modal) return modal;

        modal = document.createElement('div');
        modal.id = MODAL_ID;
        modal.className = 'fixed inset-0 z-[9999] hidden items-center justify-center bg-black/85 backdrop-blur-md p-0 sm:p-4';
        modal.innerHTML = `
            <button type="button" id="vnba-recap-prev-desktop" class="hidden sm:flex items-center justify-center w-10 h-10 rounded-full recap-glass-card text-white hover:bg-white/20 transition mr-4 shrink-0" aria-label="Slide trước">
                <i class="fa-solid fa-chevron-left text-sm"></i>
            </button>
            <div id="vnba-recap-stage" class="relative w-full h-full sm:w-[400px] sm:h-[710px] sm:max-h-[90vh] sm:rounded-2xl overflow-hidden bg-[#09090b] border-0 sm:border sm:border-white/15 shadow-2xl select-none">
                <div id="vnba-recap-bg" class="absolute inset-0 z-0 pointer-events-none"></div>
                <div id="vnba-recap-bars" class="absolute top-3 left-3 right-11 z-30 flex items-center gap-1.5 pointer-events-none"></div>
                <button type="button" id="vnba-recap-close" class="absolute top-2.5 right-3 z-30 w-7 h-7 rounded-full bg-black/50 text-white/85 hover:text-white flex items-center justify-center transition" aria-label="Đóng">
                    <i class="fa-solid fa-xmark text-sm"></i>
                </button>
                <div id="vnba-recap-body" class="relative z-20 w-full h-full"></div>
            </div>
            <button type="button" id="vnba-recap-next-desktop" class="hidden sm:flex items-center justify-center w-10 h-10 rounded-full recap-glass-card text-white hover:bg-white/20 transition ml-4 shrink-0" aria-label="Slide tiếp">
                <i class="fa-solid fa-chevron-right text-sm"></i>
            </button>
        `;
        document.body.appendChild(modal);

        modal.querySelector('#vnba-recap-close').addEventListener('click', (e) => { e.stopPropagation(); close(); });
        modal.querySelector('#vnba-recap-prev-desktop').addEventListener('click', (e) => { e.stopPropagation(); prevSlide(); });
        modal.querySelector('#vnba-recap-next-desktop').addEventListener('click', (e) => { e.stopPropagation(); nextSlide(); });
        modal.addEventListener('click', (e) => {
            if (e.target === modal) close();
        });

        const stage = modal.querySelector('#vnba-recap-stage');
        stage.addEventListener('click', (e) => {
            if (e.target.closest('button, a')) return;
            const rect = stage.getBoundingClientRect();
            const relX = (e.clientX - rect.left) / rect.width;
            if (relX < 0.32) prevSlide();
            else nextSlide();
        });
        stage.addEventListener('touchstart', (e) => {
            if (!e.touches || !e.touches[0]) return;
            state.touchStartX = e.touches[0].clientX;
            state.touchStartY = e.touches[0].clientY;
        }, { passive: true });
        stage.addEventListener('touchend', (e) => {
            if (!e.changedTouches || !e.changedTouches[0]) return;
            const dx = e.changedTouches[0].clientX - state.touchStartX;
            const dy = e.changedTouches[0].clientY - state.touchStartY;
            if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy)) {
                if (dx < 0) nextSlide();
                else prevSlide();
            }
        }, { passive: true });

        return modal;
    }

    async function open(year) {
        if (!app.user) return app.utils.navigate('/auth');
        const targetYear = year || getTargetYear();
        state.year = targetYear;
        state.isOpen = true;
        state.idx = 0;

        const modal = ensureModal();
        modal.classList.remove('hidden');
        modal.classList.add('flex');
        if (app.ui && app.ui.lockScroll) app.ui.lockScroll();

        const bodyEl = modal.querySelector('#vnba-recap-body');
        const barsEl = modal.querySelector('#vnba-recap-bars');
        const bgEl = modal.querySelector('#vnba-recap-bg');
        if (barsEl) barsEl.innerHTML = '';
        if (bgEl) bgEl.innerHTML = '<div class="absolute inset-0 bg-[#09090b]"></div>';
        if (bodyEl) {
            bodyEl.innerHTML = `
                <div class="flex flex-col items-center justify-center h-full text-center px-6">
                    <span class="tracker-dots text-white/80 mb-3" aria-hidden="true"><span></span><span></span><span></span></span>
                    <p class="text-sm font-bold text-white">${esc(getTitle(targetYear))}</p>
                    <p class="text-xs text-zinc-400 mt-1">Đang tổng hợp hành trình năm ${targetYear} của bạn...</p>
                </div>
            `;
        }

        if (!state.keyHandler) {
            state.keyHandler = (e) => {
                if (!state.isOpen) return;
                if (e.key === 'Escape') close();
                else if (e.key === 'ArrowRight' || e.key === ' ') { e.preventDefault(); nextSlide(); }
                else if (e.key === 'ArrowLeft') { e.preventDefault(); prevSlide(); }
            };
            document.addEventListener('keydown', state.keyHandler);
        }

        try {
            const data = await fetchRecapData(targetYear);
            if (!state.isOpen) return;
            state.data = data;
            state.slides = buildSlides(data);
            state.idx = 0;
            renderCurrentSlide();
        } catch (err) {
            if (!state.isOpen) return;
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

    function close() {
        state.isOpen = false;
        clearAutoTimer();
        const modal = document.getElementById(MODAL_ID);
        if (modal) {
            modal.classList.add('hidden');
            modal.classList.remove('flex');
        }
        if (app.ui && app.ui.unlockScroll) app.ui.unlockScroll();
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

            // Background Dark Zinc
            ctx.fillStyle = '#09090b';
            ctx.fillRect(0, 0, W, H);

            // Load hero photo + logo
            const [heroImg, logoImg] = await Promise.all([
                loadImgSafe(d.topPhoto?.validUrl ? proxied(d.topPhoto.validUrl, 'full') : ''),
                loadImgSafe('/media/combination-b.png')
            ]);

            // Subtle blurred hero backdrop at top
            if (heroImg) {
                ctx.save();
                ctx.globalAlpha = 0.22;
                const scale = Math.max(W / heroImg.width, 900 / heroImg.height);
                const dw = heroImg.width * scale;
                const dh = heroImg.height * scale;
                ctx.drawImage(heroImg, (W - dw) / 2, 0, dw, dh);
                ctx.restore();
                const fadeGrad = ctx.createLinearGradient(0, 0, 0, 920);
                fadeGrad.addColorStop(0, 'rgba(9,9,11,0.35)');
                fadeGrad.addColorStop(1, '#09090b');
                ctx.fillStyle = fadeGrad;
                ctx.fillRect(0, 0, W, 940);
            }

            // Outer Zinc Card
            const pad = 72;
            const cardX = pad, cardY = 120, cardW = W - pad * 2, cardH = H - 240;
            ctx.fillStyle = '#09090b';
            drawRoundRect(ctx, cardX, cardY, cardW, cardH, 36);
            ctx.fill();
            ctx.strokeStyle = '#27272a';
            ctx.lineWidth = 3;
            ctx.stroke();

            // Header inside card
            let curY = cardY + 64;
            if (logoImg) {
                const lh = 46;
                const lw = (logoImg.width / logoImg.height) * lh;
                ctx.drawImage(logoImg, cardX + 56, curY, lw, lh);
            }
            ctx.fillStyle = '#a1a1aa';
            ctx.font = '600 28px "Be Vietnam Pro", system-ui, sans-serif';
            ctx.textAlign = 'right';
            ctx.fillText(`@${d.username}`, cardX + cardW - 56, curY + 34);
            ctx.textAlign = 'left';

            curY += 108;
            ctx.fillStyle = '#fafafa';
            ctx.font = '800 72px "Be Vietnam Pro", system-ui, sans-serif';
            ctx.fillText(d.title, cardX + 56, curY);

            curY += 44;
            ctx.fillStyle = '#a1a1aa';
            ctx.font = '500 30px "Be Vietnam Pro", system-ui, sans-serif';
            ctx.fillText(`Danh hiệu ${d.year}: ${d.persona.title}`, cardX + 56, curY);

            // Showcase Photo inside card
            curY += 48;
            const imgX = cardX + 56, imgW = cardW - 112, imgH = 540;
            ctx.save();
            drawRoundRect(ctx, imgX, curY, imgW, imgH, 24);
            ctx.clip();
            ctx.fillStyle = '#18181b';
            ctx.fillRect(imgX, curY, imgW, imgH);
            if (heroImg) {
                const s = Math.max(imgW / heroImg.width, imgH / heroImg.height);
                const dw = heroImg.width * s;
                const dh = heroImg.height * s;
                ctx.drawImage(heroImg, imgX + (imgW - dw) / 2, curY + (imgH - dh) / 2, dw, dh);
            }
            ctx.restore();
            drawRoundRect(ctx, imgX, curY, imgW, imgH, 24);
            ctx.strokeStyle = '#27272a';
            ctx.lineWidth = 2;
            ctx.stroke();

            // 2x2 Stat Grid
            curY += imgH + 44;
            const gridGap = 24;
            const boxW = (imgW - gridGap) / 2;
            const boxH = 190;
            const statItems = [
                { label: 'ẢNH ĐÃ DUYỆT', val: fmtNum(d.totalPhotos) },
                { label: 'TỔNG LƯỢT XEM', val: fmtNum(d.totalViews) },
                { label: 'TUYẾN RUỘT', val: d.topRoute?.name || '---' },
                { label: 'XE CÓ DUYÊN', val: d.topPlate?.display || '---' }
            ];
            statItems.forEach((st, i) => {
                const col = i % 2;
                const row = Math.floor(i / 2);
                const bx = imgX + col * (boxW + gridGap);
                const by = curY + row * (boxH + gridGap);
                ctx.fillStyle = '#18181b';
                drawRoundRect(ctx, bx, by, boxW, boxH, 22);
                ctx.fill();
                ctx.strokeStyle = '#27272a';
                ctx.lineWidth = 2;
                ctx.stroke();

                ctx.fillStyle = '#a1a1aa';
                ctx.font = '700 22px "Be Vietnam Pro", system-ui, sans-serif';
                ctx.fillText(st.label, bx + 32, by + 56);

                ctx.fillStyle = '#fafafa';
                ctx.font = '800 44px "Be Vietnam Pro", system-ui, sans-serif';
                let valStr = String(st.val);
                if (valStr.length > 14) valStr = valStr.slice(0, 13) + '…';
                ctx.fillText(valStr, bx + 32, by + 132);
            });

            // Footer
            const footY = cardY + cardH - 56;
            ctx.fillStyle = '#71717a';
            ctx.font = '600 26px "Be Vietnam Pro", system-ui, sans-serif';
            ctx.fillText('VNBUSARCHIVE Foundation', cardX + 56, footY);
            ctx.textAlign = 'right';
            ctx.fillStyle = '#a1a1aa';
            ctx.fillText('vnba.io.vn', cardX + cardW - 56, footY);

            const dataUrl = canvas.toDataURL('image/png');
            const a = document.createElement('a');
            a.href = dataUrl;
            a.download = `VNBA-Route-${String(d.year).slice(-2)}-${(d.username || 'user').replace(/[^a-z0-9_-]/gi, '')}.png`;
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

    window.app = window.app || {};
    window.app.routeRecap = {
        open,
        close,
        next: nextSlide,
        prev: prevSlide,
        downloadCard,
        isSeasonActive,
        getTargetYear,
        getTitle
    };
})();
