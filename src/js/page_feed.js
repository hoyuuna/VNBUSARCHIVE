Object.assign(window.app, {
    views: {
                currentProfileSort: 'newest',
                currentProfileFilter: 'all',
                _profileCache: {},
                _likedCache: {},
                updateSortFilterUI: () => {
                    const btns = ['all', 'approved', 'pending', 'denied'];
                    btns.forEach(btnId => {
                        const el = document.getElementById('btn-filter-' + btnId);
                        if (el) {
                            if (btnId === app.views.currentProfileFilter) el.className = "px-3 py-1.5 bg-black text-white text-xs font-bold rounded shadow-sm transition whitespace-nowrap border border-black";
                            else el.className = "px-3 py-1.5 bg-card text-foreground text-xs font-bold rounded hover:bg-accent transition whitespace-nowrap border border-border";
                        }
                    });
                    const labelEl = document.getElementById('profile-sort-label');
                    if (labelEl) {
                        if (app.views.currentProfileSort === 'newest') labelEl.innerText = 'Mới nhất';
                        else if (app.views.currentProfileSort === 'most_liked') labelEl.innerText = 'Được yêu thích nhất';
                        else labelEl.innerText = 'Phổ biến nhất';
                    }
                    document.querySelectorAll('.profile-sort-item').forEach(item => {
                        item.classList.remove('selected');
                        const icon = item.querySelector('.check-icon');
                        if (icon) icon.classList.add('opacity-0');
                        if (item.dataset.sort === app.views.currentProfileSort) {
                            item.classList.add('selected');
                            if (icon) icon.classList.remove('opacity-0');
                        }
                    });
                },
                sortProfilePhotos: (type) => {
                    app.views.currentProfileSort = type;
                    app.profilePage = 1;
                    const menu = document.getElementById('profile-sort-menu');
                    if (menu) menu.classList.remove('active');
                    app.views.updateSortFilterUI();
                    app.views.fetchProfilePhotosPage(1);
                },
                filterProfilePhotos: (status) => {
                    app.views.currentProfileFilter = status;
                    app.profilePage = 1;
                    app.views.updateSortFilterUI();
                    app.views.fetchProfilePhotosPage(1);
                },
                switch: async (id, updateUrl = true) => {
                    if (id === 'home' && window.location.pathname !== '/' && !window.location.pathname.startsWith('/search')) {
                        app.utils.navigate('/'); return;
                    }
                    if (id === 'upload' && window.location.pathname !== '/upload') {
                        app.utils.navigate('/upload'); return;
                    }
                    if (id === 'admin' && window.location.pathname !== '/admin') {
                        app.utils.navigate('/admin'); return;
                    }
                    if (id === 'leaderboard' && window.location.pathname !== '/leaderboard') {
                        app.utils.navigate('/leaderboard'); return;
                    }
                    if (id === 'support-us' && window.location.pathname !== '/support-us') {
                        app.utils.navigate('/support-us'); return;
                    }
                    if (id === 'admin') {
                        if (!app.user) { app.utils.navigate('/auth'); return; }
                        const { data: securityCheck } = await window.sb.from('profiles').select('role').eq('id', app.user.id).single();
                        if (!securityCheck || (securityCheck.role !== 'admin' && securityCheck.role !== 'manager')) {
                            app.ui.showAlert("Truy cập bị từ chối: Bạn không có quyền truy cập.");
                            if (window.location.pathname === '/admin') window.history.pushState({}, '', '/');
                            app.views.switch('home', false);
                            return;
                        }
                    }
                    let mtCheck = false;
                    if (['home', 'search', 'detail', 'vehicle', 'account'].includes(id)) mtCheck = app.maintenance.check('global');
                    else if (id === 'auth') mtCheck = app.maintenance.check('auth');
                    else if (id === 'upload') mtCheck = app.maintenance.check('upload');
                    else if (id === 'admin') mtCheck = app.maintenance.checkAdminHours();
                    if (mtCheck) {
                        app.maintenance.showScreen(mtCheck);
                        return; 
                    } else {
                        app.maintenance.hideScreen();
                    }
                    if (id === 'auth') {
                        window.dispatchEvent(new CustomEvent('auth-opened'));
                        app.utils.resetTurnstile('#auth .cf-turnstile');
                        if (app.auth && app.auth.updateNativeAppAuthUI) {
                            app.auth.updateNativeAppAuthUI();
                        }
                    }
                    const headerSpacer = document.getElementById('header-spacer');
                    const mainHeader = document.getElementById('vnb-sidebar');
                    const hamburgerPill = document.getElementById('vnb-sidebar-pill');
                    const floatingActions = document.getElementById('vnb-floating-actions');
                    const collapseExt = document.getElementById('vnb-sidebar-collapse');
                    const sidebarBackdrop = document.getElementById('vnb-sidebar-backdrop');
                    
                    if (id === 'auth') {
                        document.body.classList.add('auth-view-active');
                        document.body.classList.remove('upload-view-active', 'search-view-active');
                        if (mainHeader) mainHeader.style.display = 'none';
                        if (hamburgerPill) hamburgerPill.style.display = 'none';
                        if (floatingActions) floatingActions.style.display = 'none';
                        if (collapseExt) collapseExt.style.display = 'none';
                        if (sidebarBackdrop) sidebarBackdrop.style.display = 'none';
                        if (headerSpacer) headerSpacer.style.display = 'none';
                    } else {
                        document.body.classList.remove('auth-view-active');
                        document.body.classList.toggle('upload-view-active', id === 'upload' || id === 'mobile-upload');
                        document.body.classList.toggle('search-view-active', id === 'search');
                        if (mainHeader) mainHeader.style.display = '';
                        if (hamburgerPill) hamburgerPill.style.display = '';
                        if (floatingActions) floatingActions.style.display = '';
                        if (collapseExt) collapseExt.style.display = '';
                        if (sidebarBackdrop) sidebarBackdrop.style.display = '';
                        if (headerSpacer) headerSpacer.style.display = '';
                        if (app.sidebar && app.sidebar.updateActive) {
                            app.sidebar.updateActive(window.location.pathname);
                        }
                        
                        const footer = document.querySelector('footer');
                        if (footer) {
                            if (id === 'map' || id === 'hbds-map-view') {
                                footer.parentElement.style.display = 'none';
                                document.body.style.overflow = 'hidden';
                                if (id === 'map' && app.map && typeof app.map.startLocation === 'function') {
                                    app.map.startLocation();
                                }
                            } else {
                                footer.parentElement.style.display = '';
                                document.body.style.overflow = '';
                                if (app.map && typeof app.map.stopLocation === 'function') {
                                    app.map.stopLocation();
                                }
                            }
                        }
                        
                        if (id === 'upload') {
                            app.upload.fetchRequirements();
                            app.upload.checkQuota();
                            app.upload.checkAndPromptDraft();
                            app.utils.resetTurnstile('#upload .cf-turnstile');
                        }
                        if (app.toast && app.toast.updatePosition) app.toast.updatePosition();
                    }
                    if (id === 'upload' && !app.user) { app.utils.navigate('/auth'); return; }
                    if (app.currentViewMode === 'upload' && id !== 'upload') {
                        app.upload.saveDraft();
                    }
                    const depths = {
                        'home': 0,
                        'search': 1, 'account': 1, 'upload': 1, 'mobile-upload': 1, 'admin': 1, 'contact': 1, 'help-list': 1, 'comment-dashboard': 1, 'leaderboard': 1, 'support-us': 1,
                        'detail': 2, 'vehicle': 2, 'operator-view': 2, 'model-view': 2, 'route-view': 2, 'help-detail': 2, 'policy-detail': 2
                    };
                    const currentId = document.querySelector('.view-section.active')?.id || 'home';
                    const currentDepth = depths[currentId] || 0;
                    const targetDepth = depths[id] || 0;
                    let animationClass = 'slide-in-right'; 
                    if (targetDepth < currentDepth) {
                        animationClass = 'slide-in-left';  
                    } else if (targetDepth === currentDepth) {
                        animationClass = 'fade-zoom-in-page'; 
                    }
                    const targetEl = document.getElementById(id);
                    if (targetEl) {
                        targetEl.classList.add('active');
                        if (animationClass && app._initialLoadingDismissed && id !== 'map' && id !== 'hbds-map-view') {
                            targetEl.classList.add(animationClass);
                            targetEl.onanimationend = () => {
                                targetEl.classList.remove(animationClass);
                                targetEl.onanimationend = null;
                            };
                        }
                        if (app.transitionHeaderLogo) app.transitionHeaderLogo();
                    }
                    document.querySelectorAll('.view-section').forEach(el => {
                        if (el !== targetEl) {
                            el.classList.remove('active', 'slide-in-right', 'slide-in-left', 'fade-zoom-in-page');
                        }
                    });
                    const targetPath = window.location.pathname + window.location.search;
                    if (app.scrollPositions && app.scrollPositions[targetPath] !== undefined) {
                        window.scrollTo(0, app.scrollPositions[targetPath]);
                    } else {
                        window.scrollTo(0, 0);
                    }
                    if (app.utils && app.utils.updateCanonical) app.utils.updateCanonical();
                    if (app.dismissInitialLoadingScreen) app.dismissInitialLoadingScreen();
                },
                loadUserProfile: (username) => {
                    app.utils.navigate(`/user/${encodeURIComponent(username)}`);
                },
                loadHome: async (forceRefresh = false) => {
                    const wasSearch = app.currentViewMode === 'search';
                    app.currentViewMode = 'home';
                    document.title = 'VNBUSARCHIVE';
                    if (app.loadedCount > 0 && !forceRefresh && !wasSearch) {
                        document.getElementById('hero-section').style.display = 'block';
                        document.getElementById('db-stats-section').style.display = 'block';
                        document.getElementById('grid-title').innerText = "Ảnh mới nhất được đăng";
                        const hSearchInp1 = document.getElementById('search-input');
                        if (hSearchInp1) hSearchInp1.value = "";
                        document.getElementById('btn-clear-search')?.classList.add('hidden');
                        if (app.loadedCount >= 20) document.getElementById('load-more-container').classList.remove('hidden');
                        app.ui.unlockScroll();
                        app.loadingBar.finish();
                        return;
                    }
                    document.getElementById('hero-section').style.display = 'block';
                    document.getElementById('db-stats-section').style.display = 'block';
                    document.getElementById('grid-title').innerText = "Ảnh mới nhất được đăng";
                    const hSearchInp2 = document.getElementById('search-input');
                    if (hSearchInp2) hSearchInp2.value = "";
                    document.getElementById('btn-clear-search')?.classList.add('hidden');
                    document.getElementById('load-more-container').classList.add('hidden');
                    app.search.setFilter('all', false);
                    app.loadedCount = 0;
                    if (app.donate && typeof app.donate.loadHomeSupporters === 'function') {
                        app.donate.loadHomeSupporters();
                    }
                    const heroMainEl = document.getElementById('hero-main');
                    const heroSubEl = document.getElementById('hero-sub');
                    if (heroMainEl && heroSubEl) {
                        heroMainEl.className = "w-full md:w-3/5 relative group cursor-pointer bg-muted rounded-md overflow-hidden border border-border hover:border-ring transition-colors";
                        heroMainEl.innerHTML = `
                            <div class="w-full flex items-center justify-center text-muted-foreground" style="min-height: 404px;">
                                <i class="fa-solid fa-circle-notch fa-spin text-3xl"></i>
                            </div>
                        `;
                        heroSubEl.innerHTML = Array(4).fill(0).map(() => `
                            <div class="relative w-full h-[196px] bg-muted rounded-md overflow-hidden border border-border flex items-center justify-center text-muted-foreground">
                                <i class="fa-solid fa-circle-notch fa-spin text-2xl"></i>
                            </div>
                        `).join('');
                    }
                    const homeSize = 20;
                    app.homeCurrentPage = 1;
                    const prefFilter = app.preference.current || 'both';
                    let gridQuery = window.sb
                        .from('photos')
                        .select(`id, url, license_plate, operator, route_no, taken_at, created_at, profiles!inner(id, username, role, subroles, ban_status)`, { count: 'exact' })
                        .eq('status', 'approved')
                        .filter('profiles.ban_status->>banned', 'neq', 'true')
                        .order('created_at', { ascending: false })
                        .range(0, homeSize - 1);
                    gridQuery = app.preference.applyFilter(gridQuery);

                    const fetchTrending = async () => {
                        const cacheKey = `vnbus_trending_24h_${prefFilter}`;
                        if (!forceRefresh) {
                            if (Array.isArray(app.topPhotosCache) && app.topPhotosCache.length > 0 && app.topPhotosCachePref === prefFilter) {
                                return app.topPhotosCache;
                            }
                            try {
                                const cachedRaw = sessionStorage.getItem(cacheKey);
                                if (cachedRaw) {
                                    const cached = JSON.parse(cachedRaw);
                                    if (cached && Array.isArray(cached.data) && cached.data.length > 0 && (Date.now() - cached.ts) < 300000) {
                                        return cached.data;
                                    }
                                }
                            } catch (e) {}
                        }
                        try {
                            const { data: trendingData, error: trendingErr } = await window.sb.rpc('get_trending_photos_24h', {
                                filter_type: prefFilter,
                                limit_num: 5
                            });
                            if (!trendingErr && trendingData && trendingData.length > 0) return trendingData;
                        } catch (e) {
                            console.warn("Chưa chạy RPC get_trending_photos_24h hoặc lỗi:", e);
                        }
                        let topQuery = window.sb
                            .from('photos')
                            .select(`id, url, license_plate, operator, route_no, views, profiles!inner(id, username, role, subroles, ban_status)`)
                            .eq('status', 'approved')
                            .filter('profiles.ban_status->>banned', 'neq', 'true')
                            .order('views', { ascending: false, nullsFirst: false })
                            .limit(5);
                        topQuery = app.preference.applyFilter(topQuery);
                        const { data: fallbackPhotos } = await topQuery;
                        return fallbackPhotos;
                    };

                    const [topPhotos, gridResult] = await Promise.all([fetchTrending(), gridQuery]);
                    if (app.currentViewMode !== 'home') return;
                    const heroMain = document.getElementById('hero-main');
                    const heroSub = document.getElementById('hero-sub');
                    if (topPhotos && topPhotos.length > 0) {
                        app.topPhotosCache = topPhotos;
                        app.topPhotosCachePref = prefFilter;
                        try { sessionStorage.setItem(`vnbus_trending_24h_${prefFilter}`, JSON.stringify({ ts: Date.now(), data: topPhotos })); } catch (e) {}
                        const main = topPhotos[0];
                        const safeMainPlate = app.utils.displayPlate(app.utils.cleanText(main.license_plate));
                        // If route is "Dừng hoạt động", always show "Dừng hoạt động" for operator name
                        let safeMainOperator = app.utils.cleanText(main.operator || 'Đang cập nhật');
                        if (main.route_no && main.route_no.trim() === 'Dừng hoạt động') safeMainOperator = 'Dừng hoạt động';
                        heroMain.className = "img-wrapper w-full md:w-3/5 relative group cursor-pointer bg-muted rounded-md overflow-hidden border border-border hover:border-ring transition-colors";
                        const mainOverlayHtml = `
                            <div class="absolute bottom-0 left-0 w-full px-4 pb-5 pt-16 pointer-events-none z-20 flex flex-col items-start justify-end">
                                <p class="text-[11px] sm:text-xs text-white/85 font-bold mb-0.5 truncate max-w-full pointer-events-auto hero-main-views" style="text-shadow: 0 1px 2px rgba(0,0,0,0.45);">${safeMainOperator}</p>
                                <p class="text-2xl sm:text-3xl font-bold text-white tracking-tight leading-tight truncate max-w-full pointer-events-auto hero-main-text" style="text-shadow: 0 1px 2px rgba(0,0,0,0.45);">${safeMainPlate}</p>
                            </div>
                        `;
                        heroMain.innerHTML = `
                            <div class="img-spinner absolute inset-0 flex items-center justify-center text-muted-foreground z-0">
                                <i class="fa-solid fa-circle-notch fa-spin text-3xl"></i>
                            </div>
                            <img fetchpriority="high" decoding="async" src="${app.utils.getProxiedUrl(main.url, 'main.jpg', 'full')}"
                                 onload="app.utils.handleImgLoad(this)"
                                 onerror="app.utils.fallbackHeroImage(this, 'topPhotosCache', 0)"
                                 class="absolute inset-0 w-full h-full object-cover object-center block transition-opacity duration-200 opacity-0 z-10">
                            ${mainOverlayHtml}
                        `;
                        heroMain.onclick = () => app.views.loadDetail(main.id);
                        heroSub.innerHTML = '';
                        for (let i = 1; i < topPhotos.length; i++) {
                            const p = topPhotos[i];
                            const safeSubPlate = app.utils.displayPlate(app.utils.cleanText(p.license_plate));
                            // If route is "Dừng hoạt động", always show "Dừng hoạt động" for operator name
                            let safeSubOperator = app.utils.cleanText(p.operator || 'Đang cập nhật');
                            if (p.route_no && p.route_no.trim() === 'Dừng hoạt động') safeSubOperator = 'Dừng hoạt động';
                            const subOverlayHtml = `
                                <div class="absolute bottom-0 left-0 w-full p-3 pt-10 pointer-events-none z-20 flex flex-col items-start justify-end">
                                    <p class="text-[10px] text-white/85 font-bold mb-0.5 truncate max-w-full hero-sub-operator" style="text-shadow: 0 1px 2px rgba(0,0,0,0.45);">${safeSubOperator}</p>
                                    <p class="text-base sm:text-lg font-bold text-white tracking-tight leading-tight truncate max-w-full hero-sub-text" style="text-shadow: 0 1px 2px rgba(0,0,0,0.45);">${safeSubPlate}</p>
                                </div>
                            `;
                            heroSub.innerHTML += `
                                <div class="img-wrapper relative group cursor-pointer h-[196px] bg-muted rounded-md overflow-hidden border border-border hover:border-ring transition-colors" onclick="app.views.loadDetail(${p.id})">
                                    <div class="img-spinner absolute inset-0 flex items-center justify-center text-muted-foreground z-0">
                                        <i class="fa-solid fa-circle-notch fa-spin text-2xl"></i>
                                    </div>
                                    <img decoding="async" src="${app.utils.getProxiedUrl(p.url, 'sub.jpg', 'thumb')}"
                                         onload="app.utils.handleImgLoad(this)"
                                         onerror="app.utils.fallbackHeroImage(this, 'topPhotosCache', ${i})"
                                         class="absolute inset-0 w-full h-full object-cover transition-opacity duration-200 opacity-0 z-10">
                                    ${subOverlayHtml}
                                </div>`;
                        }
                    } else {
                        heroMain.className = "w-full md:w-3/5 relative group cursor-pointer bg-muted rounded-md overflow-hidden border border-border";
                        heroMain.innerHTML = '<div class="w-full flex items-center justify-center text-muted-foreground" style="min-height: 404px;">Chưa có dữ liệu nổi bật</div>';
                        heroSub.innerHTML = '';
                    }
                    const grid = document.getElementById('photo-grid');
                    const { data: photos, count: exactCount } = gridResult;
                    if (!photos || photos.length === 0) {
                        grid.innerHTML = (app.mascot && app.mascot.emptyStateHtml)
                            ? app.mascot.emptyStateHtml('Chưa có ảnh nào.', 'Hai bé vẫn đang đứng chờ chuyến xe đầu tiên đi qua...')
                            : '<div class="col-span-full text-center py-10">Chưa có ảnh nào.</div>';
                        document.getElementById('load-more-container').classList.add('hidden');
                        return;
                    }
                    app.loadedCount = exactCount || photos.length;
                    app.homeTotalPages = Math.ceil(app.loadedCount / homeSize);
                    grid.innerHTML = photos.map((p, idx) => app.views.renderPhotoCard(p, idx)).join('');
                    if (app.homeTotalPages > 1) {
                        const btnContainer = document.getElementById('load-more-container');
                        btnContainer.classList.remove('hidden');
                        btnContainer.innerHTML = `<button id="btn-home-load-more" onclick="app.views.loadMorePhotos()" class="bg-card border border-border text-foreground px-6 py-2.5 text-sm font-medium rounded-md hover:bg-accent hover:border-ring transition-colors shadow-sm">Xem thêm <i class="fa-solid fa-chevron-down ml-1"></i></button>`;
                    } else {
                        document.getElementById('load-more-container').classList.add('hidden');
                    }
                    try {
                        const prefFilter = app.preference.current || 'both';
                        const stats = await app.utils.getCachedStats('home_stats_' + prefFilter, 10 * 60 * 1000, async () => {
                            const rpc = await app.utils.getHomeStats(prefFilter);
                            if (rpc) return rpc;
                            let countQuery = window.sb.from('photos').select('id', { count: 'exact', head: true }).eq('status', 'approved');
                            countQuery = app.preference.applyFilter(countQuery);
                            const { count: photoCount } = await countQuery;
                            return { total_photos: photoCount || 0, total_vehicles: null, total_routes: null };
                        });
                        let photoCount = stats.total_photos || 0;
                        let uniquePlates = (stats.total_vehicles != null) ? stats.total_vehicles : null;
                        let uniqueRoutes = (stats.total_routes != null) ? stats.total_routes : null;
                        if (uniquePlates === null || uniqueRoutes === null) {
                            const plateSet = new Set();
                            const routeSet = new Set();
                            let lastCreatedAt = null;
                            let fetchMore = true;
                            while (fetchMore) {
                                let statsQuery = window.sb.from('photos')
                                    .select('license_plate, route_no, created_at')
                                    .eq('status', 'approved')
                                    .order('created_at', { ascending: false })
                                    .limit(1000);
                                if (lastCreatedAt) {
                                    statsQuery = statsQuery.lt('created_at', lastCreatedAt);
                                }
                                statsQuery = app.preference.applyFilter(statsQuery);
                                const { data, error } = await statsQuery;
                                if (error || !data || data.length === 0) break;
                                data.forEach(item => {
                                    if (item.license_plate) plateSet.add(item.license_plate.trim().toUpperCase());
                                    if (item.route_no && item.route_no !== '---') routeSet.add(item.route_no.trim().toLowerCase());
                                });
                                if (data.length < 1000) fetchMore = false;
                                else lastCreatedAt = data[data.length - 1].created_at;
                            }
                            uniquePlates = plateSet.size;
                            uniqueRoutes = routeSet.size;
                        }
                        document.getElementById('db-stat-photos').innerText = app.utils.formatCompact(photoCount || 0);
                        document.getElementById('db-stat-vehicles').innerText = app.utils.formatCompact(uniquePlates || 0);
                        document.getElementById('db-stat-routes').innerText = app.utils.formatCompact(uniqueRoutes || 0);
                        if (app.views && app.views.updateMilestoneBanner) app.views.updateMilestoneBanner(photoCount || 0);
                    } catch (e) {
                        console.error("Lỗi tải thông kê:", e);
                    }
                    app.newsboard.checkAndShow();
                    app.loadingBar.finish();
                },
                updateMilestoneBanner: async (photoCount = null) => {
                    const banner = document.getElementById('milestone-banner');
                    if (!banner) return;
                    let totalPhotos = photoCount;
                    if (totalPhotos === null || typeof totalPhotos !== 'number') {
                        try {
                            const prefFilter = app.preference.current || 'both';
                            const rpc = app.utils.getHomeStats ? await app.utils.getHomeStats(prefFilter) : null;
                            if (rpc && typeof rpc.total_photos === 'number') {
                                totalPhotos = rpc.total_photos;
                            } else {
                                let countQuery = window.sb.from('photos').select('id', { count: 'exact', head: true }).eq('status', 'approved');
                                countQuery = app.preference.applyFilter(countQuery);
                                const { count } = await countQuery;
                                totalPhotos = count || 0;
                            }
                        } catch (e) {
                            console.warn("Lỗi tính tổng ảnh cột mốc:", e);
                            return;
                        }
                    }
                    const floorMilestone = Math.floor(totalPhotos / 5000) * 5000;
                    const ceilMilestone = Math.ceil(totalPhotos / 5000) * 5000;
                    const isAchieved = floorMilestone > 0 && (totalPhotos - floorMilestone) <= 50;
                    const remaining = ceilMilestone - totalPhotos;
                    const isApproaching = !isAchieved && ceilMilestone > 0 && remaining <= 200 && remaining > 0;
                    if (isAchieved || isApproaching) {
                        const targetMilestone = isAchieved ? floorMilestone : ceilMilestone;
                        const prevMilestone = targetMilestone - 5000;
                        const progressPercent = isAchieved ? 100 : Math.min(100, Math.max(0, ((totalPhotos - prevMilestone) / (targetMilestone - prevMilestone)) * 100));
                        const mascotCelebrateHtml = (app.mascot && app.mascot.isEnabled && app.mascot.isEnabled())
                            ? app.mascot.celebrateSvg('md')
                            : '';
                        banner.innerHTML = `
                            <div class="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 mb-3">
                                <div class="flex items-center gap-2.5">
                                    ${mascotCelebrateHtml}
                                    <span class="font-semibold text-foreground text-sm md:text-base">
                                        Cột mốc ${targetMilestone.toLocaleString('vi-VN')} ảnh
                                    </span>
                                </div>
                                <span class="font-semibold text-sm md:text-base text-foreground tabular-nums">
                                    ${totalPhotos.toLocaleString('vi-VN')} / ${targetMilestone.toLocaleString('vi-VN')}
                                </span>
                            </div>
                            <div class="w-full bg-muted border border-border rounded-full mb-4 overflow-hidden flex items-center h-2.5">
                                <div class="rounded-full bg-primary transition-[width] duration-500 ease-out h-full" style="width: ${progressPercent}%; min-width: 6px;"></div>
                            </div>
                            <div class="flex justify-start sm:justify-end">
                                <button onclick="app.utils.navigate('/upload')" class="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-black text-white font-medium text-sm rounded-md transition-colors shadow-sm">
                                    <i class="fa-solid fa-cloud-arrow-up"></i>
                                    ${isAchieved ? `<span>Đóng góp ngay</span>` : `<span>Đóng góp ngay · còn ${remaining.toLocaleString('vi-VN')} ảnh</span>`}
                                </button>
                            </div>
                        `;
                        banner.classList.remove('hidden');
                    } else {
                        banner.classList.add('hidden');
                    }
                },

                loadMoreSearchCards: (isInitial = false) => {
                    const container = document.getElementById('search-profile-cards');
                    const btnContainer = document.getElementById('load-more-cards-container');
                    if (!container || !btnContainer) return;
                    if (isInitial) {
                        app.loadedSearchCardsCount = 0;
                        container.innerHTML = '';
                    }
                    const start = app.loadedSearchCardsCount || 0;
                    const limit = isInitial ? 4 : 12;
                    const end = start + limit;
                    const cardsToRender = app.currentSearchCards.slice(start, end);
                    if (cardsToRender.length > 0) {
                        container.innerHTML += cardsToRender.join('');
                        container.classList.remove('hidden');
                        app.loadedSearchCardsCount = start + cardsToRender.length;
                        if (app.loadedSearchCardsCount >= app.currentSearchCards.length) {
                            btnContainer.classList.add('hidden');
                        } else {
                            btnContainer.classList.remove('hidden');
                        }
                    } else if (isInitial) {
                        container.classList.add('hidden');
                        btnContainer.classList.add('hidden');
                    }
                },
                fetchSearchPage: async (page) => {
                    const grid = document.getElementById('search-photo-grid');
                    grid.innerHTML = '<div class="col-span-full text-center py-10"><span class="tracker-dots text-muted-foreground" aria-hidden="true"><span></span><span></span><span></span></span></div>';
                    const fromRow = (page - 1) * app.searchPageSize;
                    const toRow = fromRow + app.searchPageSize - 1;
                    try {
                        const filterType = app.currentFilter;
                        const profileSelect = 'profiles!inner(id, username, role, subroles, ban_status)';
                        let sQuery = window.sb.from('photos').select(`id, url, license_plate, operator, type, route_no, taken_at, created_at, uploader_id, note, exif_params, borrowed_route, camera_model, location, status, denial_reason, is_documentary, views, ${profileSelect}, vehicles${filterType === 'model' ? '!inner' : ''}(model)`).eq('status', 'approved').filter('profiles.ban_status->>banned', 'neq', 'true');
                        sQuery = app.preference.applyFilter(sQuery);
                        const query = (document.getElementById('page-search-input') || document.getElementById('search-input'))?.value.trim() || '';
                        const searchWords = query.toLowerCase().split(/\s+/).filter(w => w.length > 0);
                        if (filterType === 'route') {
                            const prefix = app.lastSearchPrefix || new URLSearchParams(window.location.search).get('prefix') || '';
                            if (prefix) {
                                let provName = null;
                                if (app.utils.provinceData) {
                                    const prov = app.utils.provinceData.find(p => {
                                        const k = Array.isArray(p.ky_hieu) ? p.ky_hieu : p.ky_hieu.split(',');
                                        return k.map(s => s.trim()).includes(prefix);
                                    });
                                    if (prov) provName = prov.ten;
                                }
                                const relatedPrefixes = app.utils.getRelatedPrefixes(prefix);
                                const plateFilter = relatedPrefixes.length > 1 ? `or(${relatedPrefixes.map(p => `license_plate.ilike.${p}%`).join(',')})` : `license_plate.ilike.${relatedPrefixes[0]}%`;
                                if (provName) {
                                    sQuery = sQuery.eq('route_no', query).or(`borrowed_route.eq."${query} - ${provName}",and(borrowed_route.is.null,${plateFilter})`);
                                } else {
                                    sQuery = sQuery.eq('route_no', query).or(`and(borrowed_route.is.null,${plateFilter})`);
                                }
                            } else {
                                searchWords.forEach(w => { sQuery = sQuery.ilike('route_no', `%${w}%`); });
                            }
                        } else if (filterType === 'plate') {
                            searchWords.forEach(w => { sQuery = sQuery.ilike('license_plate', `%${app.utils.normalizePlateQuery(w)}%`); });
                        } else if (filterType === 'operator') {
                            searchWords.forEach(w => { sQuery = sQuery.ilike('operator', `%${w}%`); });
                        } else if (filterType === 'camera') {
                            searchWords.forEach(w => { sQuery = sQuery.ilike('camera_model', `%${w}%`); });
                        } else if (filterType === 'location') {
                            searchWords.forEach(w => { sQuery = sQuery.ilike('location', `%${w}%`); });
                        } else if (filterType === 'uploader') {
                            searchWords.forEach(w => { sQuery = sQuery.ilike('profiles.username', `%${w}%`); });
                        } else if (filterType === 'model') {
                            searchWords.forEach(w => { sQuery = sQuery.ilike('vehicles.model', `%${w}%`); });
                        } else if (filterType === 'advanced') {
                            if (app.search.advancedFilters && app.search.advancedFilters.length > 0) {
                                sQuery = app.search.applyAdvancedFiltersToQuery(sQuery);
                            }
                        } else {
                            searchWords.forEach(w => {
                                const safeW = w.replace(/"/g, '');
                                const safeWPlate = app.utils.normalizePlateQuery(safeW);
                                let orConditions = [];
                                if (safeWPlate) orConditions.push(`license_plate.ilike."%${safeWPlate}%"`);
                                orConditions.push(`operator.ilike."%${safeW}%"`);
                                orConditions.push(`route_no.ilike."%${safeW}%"`);
                                orConditions.push(`camera_model.ilike."%${safeW}%"`);
                                orConditions.push(`location.ilike."%${safeW}%"`);
                                orConditions.push(`note.ilike."%${safeW}%"`);
                                sQuery = sQuery.or(orConditions.join(','));
                            });
                        }
                        const { data: photos } = await sQuery
                            .order('taken_at', { ascending: false, nullsFirst: false })
                            .order('created_at', { ascending: false })
                            .range(fromRow, toRow);
                        if (photos && photos.length > 0) {
                            grid.innerHTML = photos.map(p => app.views.renderPhotoCard(p)).join('');
                            app.currentSearchResults = photos;
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                        } else {
                            grid.innerHTML = (app.mascot && app.mascot.emptyStateHtml)
                                ? app.mascot.emptyStateHtml('Không tìm thấy kết quả phù hợp.', 'Thử đổi từ khóa hoặc biển số khác xem sao nhé.')
                                : '<div class="col-span-full text-center py-10 text-muted-foreground">Không tìm thấy kết quả phù hợp.</div>';
                        }
                        app.searchCurrentPage = page;
                        if (app.searchTotalPages > 1) {
                            document.getElementById('search-load-more-container').classList.remove('hidden');
                            app.utils.renderPagination('search-load-more-container', page, app.searchTotalPages, (newPage) => {
                                app.views.fetchSearchPage(newPage);
                            });
                        } else {
                            document.getElementById('search-load-more-container').classList.add('hidden');
                        }
                    } catch (e) {
                        console.error("Lỗi tải trang tìm kiếm:", e);
                        grid.innerHTML = `<div class="col-span-full text-center py-10 text-red-500">Lỗi hệ thống: ${e.message}</div>`;
                    }
                },
                loadMorePhotos: async () => {
                    const btn = document.getElementById('btn-home-load-more');
                    if (btn) { btn.disabled = true; btn.innerHTML = '<span class="tracker-dots tracker-dots-sm" aria-hidden="true"><span></span><span></span><span></span></span> Đang tải...'; }
                    const grid = document.getElementById('photo-grid');
                    app.homeCurrentPage++;
                    const homeSize = 20;
                    const fromRow = (app.homeCurrentPage - 1) * homeSize;
                    const toRow = fromRow + homeSize - 1;
                    try {
                        let moreQuery = window.sb
                            .from('photos')
                            .select(`id, url, license_plate, operator, type, route_no, taken_at, created_at, uploader_id, note, exif_params, borrowed_route, camera_model, location, status, denial_reason, is_documentary, views, profiles!inner(id, username, role, subroles, ban_status), vehicles(model)`)
                            .eq('status', 'approved')
                            .filter('profiles.ban_status->>banned', 'neq', 'true')
                            .order('created_at', { ascending: false })
                            .range(fromRow, toRow);
                        moreQuery = app.preference.applyFilter(moreQuery);
                        const { data: photos, error } = await moreQuery;
                        if (error) throw error;
                        if (photos && photos.length > 0) {
                            grid.innerHTML += photos.map(p => app.views.renderPhotoCard(p)).join('');
                        }
                    } catch(e) {
                        console.error("Lỗi khi tải thêm ảnh:", e);
                    } finally {
                        if (btn) {
                            if (app.homeCurrentPage >= app.homeTotalPages) {
                                document.getElementById('load-more-container').classList.add('hidden');
                            } else {
                                btn.disabled = false;
                                btn.innerHTML = 'Xem thêm <i class="fa-solid fa-chevron-down ml-1"></i>';
                            }
                        }
                    }
                },
                renderPhotoCard: (p, index) => {
                    const safePlate = app.utils.displayPlate(app.utils.cleanText(p.license_plate));
                    let safeOp = app.utils.cleanText(p.operator || 'Đã bị xóa');
                    // If route is "Dừng hoạt động", always show "Dừng hoạt động" for operator name
                    if (p.route_no && p.route_no.trim() === 'Dừng hoạt động') safeOp = 'Dừng hoạt động';
                    const uDisplay = app.utils.formatProfileDisplay(p.profiles);
                    const safeUser = app.utils.cleanText(uDisplay.username);
                    const proxyUrl = app.utils.getProxiedUrl(p.url, `${safePlate}.jpg`, 'thumb');
                    const dateHtml = p.taken_at ? `<span class="shrink-0"><i class="fa-regular fa-calendar mr-1"></i>${p.taken_at.split('T')[0].split('-').reverse().join('/')}</span>` : '';
                    const imgPriorityAttr = (typeof index === 'number' && index < 4) ? 'fetchpriority="high"' : 'loading="lazy"';
                    return `
                        <div data-id="${p.id}" class="group bg-card border border-border hover:border-ring hover:shadow-md cursor-pointer rounded-xl p-2 transition-colors flex flex-col fade-zoom-in-page" onclick="app.views.loadDetail(${p.id})">
                            <div class="img-wrapper relative w-full aspect-[4/3] bg-muted rounded-lg overflow-hidden shrink-0 border border-border">
                                <div class="img-spinner absolute inset-0 flex items-center justify-center text-muted-foreground">
                                    <i class="fa-solid fa-circle-notch fa-spin text-2xl"></i>
                                </div>
                                <img ${imgPriorityAttr} decoding="async" src="${proxyUrl}"
                                     onload="app.utils.handleImgLoad(this)"
                                     onerror="app.utils.handleImgError(this)"
                                     alt="Xe buýt ${safePlate}"
                                     class="absolute inset-0 w-full h-full object-cover opacity-0 transition-opacity duration-200">
                                <div class="img-error absolute inset-0 hidden flex-col items-center justify-center p-4 text-center bg-red-50/50">
                                    <i class="fa-solid fa-image-slash text-red-400 text-2xl mb-1"></i>
                                    <span class="text-[10px] font-bold text-red-500 leading-tight">Ảnh hiện không thể<br>được tải</span>
                                </div>
                            </div>
                            <div class="pt-3 px-1.5 pb-1 flex-1 flex flex-col justify-between">
                                <div>
                                    <div class="font-semibold text-sm text-foreground">${safePlate}</div>
                                    <div class="text-xs text-muted-foreground font-medium truncate">${safeOp}</div>
                                </div>
                                <div class="text-[10px] text-muted-foreground mt-2 flex justify-between">
                                    <span class="truncate pr-2">${safeUser}</span>
                                    ${dateHtml}
                                </div>
                            </div>
                        </div>
                    `;
                },
                
                renderGuestProfile: () => {
                    app.views.switch('account', false);
                    document.title = 'Tài khoản | VNBUSARCHIVE';
                    const nameEl = document.getElementById('acc-name');
                    if (nameEl) nameEl.innerText = 'Chưa đăng nhập';
                    const avatarImg = document.getElementById('acc-avatar-img');
                    const avatarIcon = document.getElementById('acc-avatar-icon');
                    if (avatarImg) avatarImg.classList.add('hidden');
                    if (avatarIcon) avatarIcon.classList.remove('hidden');

                    document.getElementById('btn-edit-profile')?.classList.add('hidden');
                    document.getElementById('btn-contact-profile')?.classList.add('hidden');
                    document.getElementById('btn-share-profile')?.classList.add('hidden');
                    document.getElementById('btn-report-profile')?.classList.add('hidden');
                    document.getElementById('btn-guest-login-wrapper')?.classList.remove('hidden');

                    document.getElementById('profile-auth-only-content')?.classList.add('hidden');
                    document.getElementById('profile-beta-alert-container')?.classList.add('hidden');
                    document.getElementById('btn-profile-logout')?.classList.add('hidden');
                    document.getElementById('btn-profile-admin')?.classList.add('hidden');
                                        if (app.loadingBar && app.loadingBar.finish) app.loadingBar.finish();
                },
                loadAccount: async (usernameStr = null, forceRefresh = false) => {
                    let targetUsername = usernameStr;
                    let isOwnProfile = false;
                    if (!targetUsername) {
                        if (!app.user) {
                            app.views.renderGuestProfile();
                            return;
                        }
                        targetUsername = app.username;
                        isOwnProfile = true;
                        if (window.location.pathname !== '/profile') return app.utils.navigate('/profile');
                    } else {
                        isOwnProfile = (app.user && (app.username === targetUsername || app.user.id === targetUsername));
                        if (isOwnProfile && window.location.pathname !== '/profile') return app.utils.navigate('/profile');
                        if (!isOwnProfile && !window.location.pathname.startsWith('/user/')) return app.utils.navigate(`/user/${encodeURIComponent(targetUsername)}`);
                    }
                    const isReturningToSameProfile = (app.lastLoadedUsername === targetUsername) && !forceRefresh;
                    app._isOwnProfile = isOwnProfile;
                    app.lastLoadedUsername = targetUsername;
                    app.views.switch('account', false);
                    document.title = isOwnProfile ? 'Tài khoản của tôi | VNBUSARCHIVE' : `Hồ sơ: ${targetUsername} | VNBUSARCHIVE`;
                    if (isReturningToSameProfile && !document.getElementById('acc-name').querySelector('.tracker-dots')) {
                        app.loadingBar.finish();
                        return;
                    }
                    document.getElementById('acc-name').innerHTML = '<span class="tracker-dots tracker-dots-sm text-muted-foreground" aria-hidden="true"><span></span><span></span><span></span></span>';
                    document.getElementById('profile-beta-alert-container')?.classList.add('hidden');
                    document.getElementById('acc-avatar-img').classList.add('hidden');
                    document.getElementById('acc-avatar-icon').classList.remove('hidden');
                    document.getElementById('profile-bio-content').innerHTML = '<span class="tracker-dots tracker-dots-sm text-muted-foreground" aria-hidden="true"><span></span><span></span><span></span></span>';
                    document.getElementById('profile-fav-photo-container').innerHTML = '';
                    if (app.role === 'admin' || app.role === 'manager') {
                        document.getElementById('btn-profile-admin')?.classList.remove('hidden');
                    } else {
                        document.getElementById('btn-profile-admin')?.classList.add('hidden');
                    }
                    if (isOwnProfile) {
                                                document.getElementById('btn-profile-logout')?.classList.remove('hidden');
                    } else {
                                                document.getElementById('btn-profile-logout')?.classList.add('hidden');
                    }
                    document.getElementById('my-stat-photos').innerHTML = '<span class="tracker-dots tracker-dots-sm text-muted-foreground" aria-hidden="true"><span></span><span></span><span></span></span>';
                    document.getElementById('my-stat-views').innerHTML = '<span class="tracker-dots tracker-dots-sm text-muted-foreground" aria-hidden="true"><span></span><span></span><span></span></span>';
                    document.getElementById('my-stat-likes').innerHTML = '<span class="tracker-dots tracker-dots-sm text-muted-foreground" aria-hidden="true"><span></span><span></span><span></span></span>';
                    document.getElementById('my-photos-grid').innerHTML = '<p class="text-xs text-muted-foreground col-span-4 text-center py-10"><span class="tracker-dots tracker-dots-sm" aria-hidden="true"><span></span><span></span><span></span></span> Đang tải dữ liệu...</p>';
                    document.getElementById('liked-photos-grid').innerHTML = '<p class="text-xs text-muted-foreground col-span-4 text-center py-10"><span class="tracker-dots tracker-dots-sm" aria-hidden="true"><span></span><span></span><span></span></span> Đang tải dữ liệu...</p>';

                    const isUUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(targetUsername);
                    const queryCol = isUUID ? 'id' : 'username';
                    const [profileRes] = await Promise.all([
                        window.sb.from('profiles').select('id, username, avatar_url, role, subroles, favorite_photo_id, created_at, ban_status, preferences, reputation_score').eq(queryCol, targetUsername).single(),
                        Object.keys(app.topUploaders).length === 0 ? app.utils.fetchTopUploaders().catch(() => {}) : Promise.resolve()
                    ]);
                    const profile = profileRes?.data;
                    if (!profile) {
                        app.ui.showAlert("Không tìm thấy người dùng này.");
                        return app.views.loadHome();
                    }
                    let banInfo = null;
                    if (profile.ban_status) {
                        try { banInfo = typeof profile.ban_status === 'string' ? JSON.parse(profile.ban_status) : profile.ban_status; } catch(e){}
                    }
                    const isBannedUser = banInfo && (banInfo.banned === true || banInfo.banned === 'true');
                    const isManagerOrAdmin = app.role === 'admin' || app.role === 'manager';
                    if (isBannedUser && !isManagerOrAdmin) {
                        app.ui.showAlert("Không tìm thấy người dùng này hoặc tài khoản đã bị khóa.");
                        return app.views.loadHome();
                    }
                    if (!isOwnProfile && window.location.pathname !== `/user/${profile.id}`) {
                        window.history.replaceState({}, '', `/user/${profile.id}`);
                    }
                    const displayUsername = isBannedUser ? 'Người dùng bị cấm' : profile.username;
                    document.title = isOwnProfile ? 'Tài khoản của tôi | VNBUSARCHIVE' : `Hồ sơ: ${displayUsername} | VNBUSARCHIVE`;
                    const targetUserId = profile.id;
                    app.currentProfileId = targetUserId;
                    const badges = isBannedUser ? '' : app.utils.getBadgesHTML(profile.id, profile.role, profile.subroles, true, profile);
                    document.getElementById('acc-name').innerHTML = isBannedUser 
                        ? '<span class="text-foreground font-bold">Người dùng bị cấm</span>' 
                        : `${profile.username} ${badges}`;
                    document.getElementById('btn-guest-login-wrapper')?.classList.add('hidden');
                    document.getElementById('profile-auth-only-content')?.classList.remove('hidden');
                    if (isOwnProfile) {
                        document.getElementById('btn-profile-logout')?.classList.remove('hidden');
                    } else {
                        document.getElementById('btn-profile-logout')?.classList.add('hidden');
                    }
                    const avatarIcon = document.getElementById('acc-avatar-icon');
                    const avatarImg = document.getElementById('acc-avatar-img');
                    const safeAvatar = isBannedUser 
                        ? DEFAULT_AVATAR 
                        : (profile.avatar_url ? app.utils.getProxiedUrl(profile.avatar_url, 'avatar.jpg', 'avatar') : DEFAULT_AVATAR);
                    avatarImg.src = safeAvatar;
                    avatarImg.onerror = () => { avatarImg.src = DEFAULT_AVATAR; };
                    avatarImg.classList.remove('hidden');
                    avatarIcon.classList.add('hidden');
                    const banAlertContainer = document.getElementById('profile-ban-alert-container');
                    if (app.beta && app.beta.renderProfileAlert) {
                        app.beta.renderProfileAlert(isOwnProfile && !isBannedUser, profile);
                    }
                    if (banAlertContainer) {
                        if (isBannedUser) {
                            banAlertContainer.innerHTML = `
                                <div class="p-4 bg-red-50 border border-red-200 rounded-xl text-red-900 flex items-start gap-3 shadow-sm">
                                    <i class="fa-solid fa-ban text-red-600 mt-0.5 text-base shrink-0"></i>
                                    <div>
                                        <h4 class="font-bold text-sm text-red-700 tracking-wide">Tài khoản bị cấm</h4>
                                        <p class="text-xs text-red-900 mt-1 leading-relaxed">Tài khoản này đã bị cấm với lí do: <b class="font-bold text-red-950">${app.utils.cleanText(banInfo.reason || 'Vi phạm quy định của VNBUSARCHIVE')}</b></p>
                                    </div>
                                </div>
                            `;
                            banAlertContainer.classList.remove('hidden');
                        } else {
                            banAlertContainer.innerHTML = '';
                            banAlertContainer.classList.add('hidden');
                        }
                    }
                    const bioContent = document.getElementById('profile-bio-content');
                    const bioControls = document.getElementById('profile-bio-controls');
                    const createDateStr = profile.created_at ? new Date(profile.created_at).toLocaleDateString('vi-VN') : 'Không rõ';
                    if (bioContent) {
                        bioContent.innerHTML = `<span class="text-foreground font-medium leading-relaxed">Tài khoản tạo vào ngày <b>${createDateStr}</b>.</span>`;
                    }
                    if (bioControls) {
                        bioControls.classList.add('hidden');
                        bioControls.classList.remove('flex');
                    }
                    const favContainer = document.getElementById('profile-fav-photo-container');
                    const favControls = document.getElementById('profile-fav-photo-controls');
                    const btnAddFav = document.getElementById('btn-add-fav-photo');
                    const placeholderWrap = document.getElementById('fav-photo-placeholder'); 
                    if (profile.favorite_photo_id) {
                        window.sb.from('photos').select('id, url').eq('id', profile.favorite_photo_id).single()
                        .then(({data: favPhoto}) => {
                            if (favPhoto) {
                                placeholderWrap.classList.add('hidden');
                                placeholderWrap.classList.remove('flex');
                                favContainer.innerHTML = `
                                    <img loading="lazy" decoding="async" src="${app.utils.getProxiedUrl(favPhoto.url, 'fav.jpg', 'thumb')}" class="absolute inset-0 w-full h-full object-cover cursor-pointer transition-transform duration-700 pointer-events-auto" onclick="app.views.loadDetail(${favPhoto.id})">
                                `;
                                if (isOwnProfile) {
                                    favControls.classList.remove('hidden');
                                    favControls.classList.add('flex');
                                    btnAddFav.classList.add('hidden');
                                    btnAddFav.classList.remove('flex');
                                } else {
                                    favControls.classList.add('hidden');
                                    btnAddFav.classList.add('hidden');
                                }
                            } else {
                                favContainer.innerHTML = '';
                                favControls.classList.add('hidden');
                                favControls.classList.remove('flex');
                                if (isOwnProfile) {
                                    btnAddFav.classList.remove('hidden');
                                    btnAddFav.classList.add('flex');
                                    placeholderWrap.classList.add('hidden');
                                    placeholderWrap.classList.remove('flex');
                                } else {
                                    placeholderWrap.classList.remove('hidden');
                                    placeholderWrap.classList.add('flex');
                                    btnAddFav.classList.add('hidden');
                                }
                            }
                        });
                    } else {
                        favContainer.innerHTML = '';
                        favControls.classList.add('hidden');
                        favControls.classList.remove('flex');
                        if (isOwnProfile) {
                            btnAddFav.classList.remove('hidden');
                            btnAddFav.classList.add('flex');
                            placeholderWrap.classList.add('hidden');
                            placeholderWrap.classList.remove('flex');
                        } else {
                            placeholderWrap.classList.remove('hidden');
                            placeholderWrap.classList.add('flex');
                            btnAddFav.classList.add('hidden');
                        }
                    }
                    const likedSection = document.getElementById('acc-liked-section');
                    const reportBtn = document.getElementById('btn-report-profile');
                    const editProfileBtn = document.getElementById('btn-edit-profile');
                    const shareProfileBtn = document.getElementById('btn-share-profile');
                    const manageCommentBtn = document.getElementById('btn-manage-comments'); 
                    if (shareProfileBtn) {
                        shareProfileBtn.onclick = () => app.utils.shareProfile(targetUserId, displayUsername);
                    }
                    
                    const contactBtn = document.getElementById('btn-contact-profile');
                    if (contactBtn) {
                        const preferences = profile.preferences || {};
                        if (preferences.contact_email && !isBannedUser) {
                            contactBtn.classList.remove('hidden');
                            contactBtn.classList.add('flex');
                            contactBtn.onclick = () => {
                                const emailEscaped = app.utils.escapeHtml(preferences.contact_email);
                                const copyBoxHtml = `
                                    <p class="text-sm text-foreground mb-3">Liên hệ với <b>${app.utils.escapeHtml(displayUsername)}</b>:</p>
                                    <div class="flex flex-col sm:flex-row gap-2">
                                        <input type="text" readonly value="${emailEscaped}" class="w-full border border-border py-3 px-3.5 text-xs md:text-sm rounded-xl bg-card font-mono text-center text-foreground select-all outline-none font-bold shadow-inner">
                                        <button onclick="navigator.clipboard.writeText('${emailEscaped}').then(()=>app.toast.show('success', 'Thành công', 'Đã copy email liên hệ!'))" class="w-full sm:w-auto bg-black text-white px-5 py-3 text-xs font-bold rounded-xl transition shrink-0 flex items-center justify-center gap-2 shadow-sm">
                                            <i class="fa-solid fa-copy"></i> Sao chép
                                        </button>
                                    </div>
                                    <div class="mt-5 text-center">
                                        <button onclick="app.ui.closeAlert(false); app.contact.openQuickReport('profile')" class="text-[10px] text-red-500 hover:text-red-700 font-bold items-center gap-1 transition">
                                            <i class="fa-solid fa-flag"></i> Báo cáo sai phạm
                                        </button>
                                    </div>
                                `;
                                app.ui.showAlert(
                                    copyBoxHtml,
                                    () => { window.location.href = `mailto:${preferences.contact_email}`; },
                                    null,
                                    { title: "Thông tin liên hệ", btnOkText: 'Gửi email <i class="fa-solid fa-arrow-up-right-from-square ml-1.5 text-xs"></i>', btnCancelText: "Đóng" }
                                );
                            };
                        } else {
                            contactBtn.classList.add('hidden');
                            contactBtn.classList.remove('flex');
                            contactBtn.onclick = null;
                        }
                    }
                    
                    if (isOwnProfile && document.getElementById('set-contact-email')) {
                        const preferences = profile.preferences || {};
                        document.getElementById('set-contact-email').value = preferences.contact_email || '';
                    }
                    if (isOwnProfile) {
                        likedSection.classList.remove('hidden');
                        reportBtn.classList.add('hidden');
                        if (editProfileBtn) {
                            if (isBannedUser) { editProfileBtn.classList.add('hidden'); editProfileBtn.classList.remove('flex'); }
                            else { editProfileBtn.classList.remove('hidden'); editProfileBtn.classList.add('flex'); }
                        }
                        if (document.getElementById('btn-detailed-stats')) document.getElementById('btn-detailed-stats').classList.remove('hidden');
                        if (manageCommentBtn) {
                            if (isBannedUser) manageCommentBtn.classList.add('hidden');
                            else {
                                manageCommentBtn.classList.remove('hidden');
                                if (app.comments && typeof app.comments.checkUnread === 'function') app.comments.checkUnread();
                            }
                        }
                        const routeRecapBtn = document.getElementById('btn-vnba-route-recap');
                        if (routeRecapBtn) {
                            const showRecap = !isBannedUser && app.routeRecap && typeof app.routeRecap.isSeasonActive === 'function' && app.routeRecap.isSeasonActive();
                            routeRecapBtn.classList.toggle('hidden', !showRecap);
                            if (showRecap) {
                                const targetY = app.routeRecap.getTargetYear();
                                const lbl = document.getElementById('btn-vnba-route-recap-label');
                                const sub = document.getElementById('btn-vnba-route-recap-sub');
                                if (lbl) lbl.textContent = app.routeRecap.getTitle(targetY);
                                if (sub) sub.textContent = `Nhìn lại hành trình năm ${targetY} của bạn`;
                                if (typeof app.routeRecap.loadBannerBg === 'function') app.routeRecap.loadBannerBg(targetUserId, targetY);
                            }
                        }

                        document.getElementById('profile-stats-title').innerText = "THỐNG KÊ HOẠT ĐỘNG";
                        document.getElementById('profile-photos-title').innerText = "Ảnh của bạn";
                    } else {
                        likedSection.classList.add('hidden');
                        reportBtn.classList.toggle('hidden', isBannedUser);
                        if (editProfileBtn) { editProfileBtn.classList.add('hidden'); editProfileBtn.classList.remove('flex'); }
                        if (document.getElementById('btn-detailed-stats')) document.getElementById('btn-detailed-stats').classList.add('hidden');
                        if (manageCommentBtn) manageCommentBtn.classList.add('hidden');
                        const routeRecapBtn = document.getElementById('btn-vnba-route-recap');
                        if (routeRecapBtn) routeRecapBtn.classList.add('hidden');

                        document.getElementById('profile-stats-title').innerText = "THỐNG KÊ CỦA " + displayUsername.toUpperCase();
                        document.getElementById('profile-photos-title').innerText = "Ảnh đã đăng";
                    }
                    document.getElementById('my-stat-photos').innerHTML = '<span class="tracker-dots tracker-dots-sm text-muted-foreground" aria-hidden="true"><span></span><span></span><span></span></span>';
                    document.getElementById('my-stat-views').innerHTML = '<span class="tracker-dots tracker-dots-sm text-muted-foreground" aria-hidden="true"><span></span><span></span><span></span></span>';
                    document.getElementById('my-stat-likes').innerHTML = '<span class="tracker-dots tracker-dots-sm text-muted-foreground" aria-hidden="true"><span></span><span></span><span></span></span>';
                    
                    // 1. CHẠY NGẦM THỐNG KÊ (BỎ AWAIT)
                    window.sb.rpc('get_user_profile_stats', { target_user_id: targetUserId, is_own_profile: isOwnProfile })
                        .then(({ data: stats, error: statsError }) => {
                            if (!statsError && stats && stats.length > 0) {
                                document.getElementById('my-stat-photos').innerText = app.utils.formatCompact(stats[0].total_photos);
                                document.getElementById('my-stat-views').innerText = app.utils.formatCompact(stats[0].total_views);
                                document.getElementById('my-stat-likes').innerText = app.utils.formatCompact(stats[0].total_likes);
                            } else {
                                document.getElementById('my-stat-photos').innerText = '0';
                                document.getElementById('my-stat-views').innerText = '0';
                                document.getElementById('my-stat-likes').innerText = '0';
                            }
                        });

                    if (isOwnProfile) {
                        // Cảnh báo xóa ảnh
                        window.sb.from('photos')
                            .select('id, license_plate, audit_date')
                            .eq('uploader_id', app.currentProfileId)
                            .eq('status', 'denied')
                            .neq('url', 'https://cdn.vnbusarchive.io.vn/file/daonguyenthanhnhan')
                            .not('audit_date', 'is', null)
                            .then(({ data, error }) => {
                                const alertBox = document.getElementById('profile-pending-deletion-alert');
                                if (!alertBox) return;
                                if (error || !data || data.length === 0) {
                                    alertBox.classList.add('hidden');
                                    return;
                                }
                                const now = new Date();
                                now.setHours(0,0,0,0);
                                const expiringPhotos = data.filter(p => {
                                    const auditDate = new Date(p.audit_date);
                                    auditDate.setDate(auditDate.getDate() + 7);
                                    const expiryDate = new Date(auditDate);
                                    expiryDate.setHours(0,0,0,0);
                                    return (expiryDate - now) >= 0; 
                                }).sort((a, b) => new Date(b.audit_date) - new Date(a.audit_date));
                                if (expiringPhotos.length > 0) {
                                    let html = 'Bạn có ảnh ';
                                    const links = expiringPhotos.map(p => `<a href="javascript:void(0)" onclick="app.views.loadDetail('${p.id}')" class="font-bold underline hover:text-red-900">${app.utils.displayPlate(p.license_plate)}</a>`);
                                    if (links.length === 1) html += links[0];
                                    else if (links.length === 2) html += links.join(' và ');
                                    else { const last = links.pop(); html += links.join(', ') + ' và ' + last; }
                                    html += ' bị từ chối và sắp tự động xóa! Vui lòng kiểm tra và gửi yêu cầu kháng cáo trước thời hạn này. Sau khi ảnh bị xóa, bạn sẽ không thể thực hiện kháng cáo.';
                                    document.getElementById('profile-pending-deletion-alert-text').innerHTML = html;
                                    alertBox.classList.remove('hidden');
                                } else {
                                    alertBox.classList.add('hidden');
                                }
                            });
                    } else {
                        const alertBox = document.getElementById('profile-pending-deletion-alert');
                        if (alertBox) alertBox.classList.add('hidden');
                    }

                    // Check for top viewed 24h photos (chạy nền song song, không chặn lưới ảnh hồ sơ)
                    if (isOwnProfile && app.topPhotosCache && app.topPhotosCache.length > 0) {
                        const topPhotoIds = app.topPhotosCache.map(p => p.id);
                        const expectedProfileId = app.currentProfileId;
                        window.sb
                            .from('photos')
                            .select('id, license_plate')
                            .eq('uploader_id', expectedProfileId)
                            .in('id', topPhotoIds)
                            .then(({ data: userTopPhotos }) => {
                                if (app.currentProfileId !== expectedProfileId) return;
                                if (userTopPhotos && userTopPhotos.length > 0) {
                                    let html = 'Bạn có ảnh ';
                                    const links = userTopPhotos.map(p => `<a href="javascript:void(0)" onclick="app.views.loadDetail('${p.id}')" class="font-bold underline hover:text-blue-900">${app.utils.displayPlate(p.license_plate)}</a>`);
                                    if (links.length === 1) html += links[0];
                                    else if (links.length === 2) html += links.join(' và ');
                                    else { const last = links.pop(); html += links.join(', ') + ' và ' + last; }
                                    html += ' đạt top Ảnh được xem nhiều nhất 24h qua. Hãy tiếp tục cố gắng nhé!';
                                    document.getElementById('profile-top-photos-alert-text').innerHTML = html;
                                    document.getElementById('profile-top-photos-alert').classList.remove('hidden');
                                } else {
                                    document.getElementById('profile-top-photos-alert').classList.add('hidden');
                                }
                            })
                            .catch((e) => {
                                console.warn('Lỗi kiểm tra top ảnh 24h:', e);
                                document.getElementById('profile-top-photos-alert').classList.add('hidden');
                            });
                    } else {
                        document.getElementById('profile-top-photos-alert').classList.add('hidden');
                    }

                    if (!isReturningToSameProfile) {
                        app.views.currentProfileSort = 'newest';
                        app.views.currentProfileFilter = 'all';
                        app.profilePage = 1;
                        app.likedPage = 1;
                    }
                    const filterContainer = document.getElementById('profile-photo-filters');
                    if (filterContainer) {
                        if (isOwnProfile) filterContainer.classList.remove('hidden');
                        else filterContainer.classList.add('hidden');
                    }
                    app.views.updateSortFilterUI();
                    
                    // 2. GỌI ĐỒNG LOẠT CÁC LƯỚI ẢNH (BỎ AWAIT ĐỂ CHẠY SONG SONG)
                    app.views.fetchProfilePhotosPage(app.profilePage || 1);
                    
                    if (isOwnProfile) {
                        app.views.fetchLikedPhotosPage(app.likedPage || 1);
                        app.views.fetchProfileRequests(1);
                        if (app.donate && typeof app.donate.fetchProfileDonations === 'function') {
                            app.donate.fetchProfileDonations();
                        }
                    } else {
                        const reqSec = document.getElementById('my-requests-section');
                        if (reqSec) reqSec.classList.add('hidden');
                        const likedSec = document.getElementById('acc-liked-section');
                        if (likedSec) likedSec.classList.add('hidden');
                        const donSec = document.getElementById('my-donations-section');
                        if (donSec) donSec.classList.add('hidden');
                    }
                    
                    app.lastLoadedUsername = targetUsername;
                    app.loadingBar.finish(); // Dừng thanh bar trên cùng ngay lập tức, nhường lại màn hình cho các ô tự quay.
                },
                fetchProfilePhotosPage: async (page) => {
                    app.profilePage = page;
                    const size = app.PROFILE_PAGE_SIZE || 12;
                    const fromRow = (page - 1) * size;
                    const toRow = fromRow + size - 1;
                    const grid = document.getElementById('my-photos-grid');
                    const cacheKey = `${app.currentProfileId}_${app.views.currentProfileFilter}_${app.views.currentProfileSort}_${page}`;
                    if (app.views._profileCache[cacheKey]) {
                        const { photos, count } = app.views._profileCache[cacheKey];
                        app.views.renderProfileGridHTML(photos, count, page);
                        return;
                    }
                    if (grid.children.length === 0) {
                        grid.innerHTML = '<p class="text-xs text-muted-foreground col-span-4 text-center py-10"><span class="tracker-dots tracker-dots-sm" aria-hidden="true"><span></span><span></span><span></span></span> Đang tải dữ liệu...</p>';
                    } else {
                        grid.style.opacity = '0.5';
                        grid.style.pointerEvents = 'none';
                    }
                    let photos, count, error;
                    if (app.views.currentProfileSort === 'most_liked') {
                        let allQuery = window.sb.from('photos').select('id, url, status, views, license_plate, review_progress').eq('uploader_id', app.currentProfileId);
                        if (!app._isOwnProfile) {
                            allQuery = allQuery.eq('status', 'approved');
                        } else if (app.views.currentProfileFilter !== 'all') {
                            if (app.views.currentProfileFilter === 'pending') {
                                allQuery = allQuery.in('status', ['pending', 'pending_quality', 'pending_info']);
                            } else {
                                allQuery = allQuery.eq('status', app.views.currentProfileFilter);
                            }
                        }
                        allQuery = app.preference.applyFilter(allQuery);
                        const { data: allPhotos, error: allErr } = await allQuery;
                        error = allErr;
                        if (!error && allPhotos && allPhotos.length > 0) {
                            const photoIds = allPhotos.map(p => p.id);
                            const likeCountMap = {};
                            const likeChunks = [];
                            for (let i = 0; i < photoIds.length; i += 300) {
                                likeChunks.push(photoIds.slice(i, i + 300));
                            }
                            const likeChunkResults = await Promise.all(
                                likeChunks.map(chunk => window.sb.from('photo_likes').select('photo_id').in('photo_id', chunk))
                            );
                            likeChunkResults.forEach(({ data: likeRows }) => {
                                (likeRows || []).forEach(r => {
                                    likeCountMap[r.photo_id] = (likeCountMap[r.photo_id] || 0) + 1;
                                });
                            });
                            allPhotos.sort((a, b) => {
                                const likesA = likeCountMap[a.id] || 0;
                                const likesB = likeCountMap[b.id] || 0;
                                if (likesB !== likesA) return likesB - likesA;
                                return (b.views || 0) - (a.views || 0);
                            });
                            count = allPhotos.length;
                            photos = allPhotos.slice(fromRow, toRow + 1);
                        }
                    } else {
                        let query = window.sb.from('photos').select('id, url, status, views, license_plate, review_progress', { count: 'exact' }).eq('uploader_id', app.currentProfileId);
                        if (!app._isOwnProfile) {
                            query = query.eq('status', 'approved');
                        } else if (app.views.currentProfileFilter !== 'all') {
                            if (app.views.currentProfileFilter === 'pending') {
                                query = query.in('status', ['pending', 'pending_quality', 'pending_info']);
                            } else {
                                query = query.eq('status', app.views.currentProfileFilter);
                            }
                        }
                        query = app.preference.applyFilter(query);
                        if (app.views.currentProfileSort === 'newest') query = query.order('id', { ascending: false });
                        else if (app.views.currentProfileSort === 'popular') query = query.order('views', { ascending: false, nullsFirst: false });
                        const res = await query.range(fromRow, toRow);
                        photos = res.data;
                        count = res.count;
                        error = res.error;
                    }
                    if (error || !photos || photos.length === 0) {
                        grid.style.opacity = '1';
                        grid.style.pointerEvents = 'auto';
                        grid.innerHTML = (app.mascot && app.mascot.emptyStateHtml)
                            ? app.mascot.emptyStateHtml('Chưa có ảnh nào.', 'Hành trình lưu trữ đang chờ bức ảnh đầu tiên.')
                            : '<p class="text-xs text-muted-foreground col-span-4 text-center py-4">Chưa có ảnh nào.</p>';
                        const pagerEl = document.getElementById('profile-pager');
                        if (pagerEl) pagerEl.innerHTML = '';
                        return;
                    }
                    app.views._profileCache[cacheKey] = { photos, count };
                    app.views.renderProfileGridHTML(photos, count, page);
                },
                renderProfileGridHTML: async (photos, count, page) => {
                    await app.utils.resolveSandboxUrls(photos);
                    const grid = document.getElementById('my-photos-grid');
                    grid.style.opacity = '1';
                    grid.style.pointerEvents = 'auto';
                    grid.innerHTML = photos.map(p => {
                        let footerStyleClasses = "absolute bottom-2 left-2 bg-white/90 text-foreground text-[10px] rounded-lg border border-border pl-1.5 pr-2.5 h-[28px] flex items-center backdrop-blur-md shadow-sm font-medium transition-colors duration-300 max-w-[calc(100%-1rem)] inline-flex";
                        let cardStyleClasses = "profile-photo-item cursor-pointer group relative bg-muted rounded-md overflow-hidden border border-border shadow-sm hover:border-ring transition-colors";
                        let textHtml = `<span class="block truncate">${app.utils.cleanText(app.utils.displayPlate(p.license_plate))}</span>`;
                        
                        if (app._isOwnProfile) {
                            let statusTone = '';
                            let statusInner = '';
                            let mainText = app.utils.cleanText(app.utils.displayPlate(p.license_plate));

                            if (p.status === 'approved') {
                                statusTone = 'green';
                                statusInner = '<i class="fa-solid fa-check text-[9px] leading-none"></i>';
                            } else if (p.status.startsWith('pending')) {
                                statusTone = 'yellow';
                                statusInner = '<span class="tracker-dots tracker-dots-xs" aria-hidden="true"><span></span><span></span><span></span></span>';
                            } else if (p.status === 'denied') {
                                statusTone = 'red';
                                statusInner = '<i class="fa-solid fa-xmark text-[9px] leading-none"></i>';
                            }

                            if (statusTone) {
                                textHtml = `
                                    <span class="tracker-step-icon tracker-step-${statusTone} status-badge-xs w-[18px] h-[18px] flex items-center justify-center shrink-0 mr-1.5">${statusInner}</span>
                                    <div class="flex-1 min-w-0">
                                        <span class="truncate block font-bold">${mainText}</span>
                                    </div>
                                `;
                            }
                        }
                        const proxyUrl = app.utils.getProxiedUrl(p.url, 'profile.jpg', 'thumb');
                        if (p.url === 'https://cdn.vnbusarchive.io.vn/file/daonguyenthanhnhan') {
                            return `
                                <div class="${cardStyleClasses}" onclick="app.views.loadDetail('${p.id}')">
                                    <div class="w-full h-full bg-gray-500 flex flex-col items-center justify-center p-2 text-center text-white select-none">
                                        <i class="fa-solid fa-clock-rotate-left text-xl text-muted-foreground mb-1"></i>
                                        <span class="font-bold text-xs">${app.utils.cleanText(app.utils.displayPlate(p.license_plate))}</span>
                                        <span class="text-[10px] text-gray-200 mt-0.5">Ảnh đã bị xóa</span>
                                    </div>
                                    <div class="${footerStyleClasses}">
                                        ${textHtml}
                                    </div>
                                </div>
                            `;
                        } else if (proxyUrl === 'SANDBOX_DELETED' || p._isSandboxMissing) {
                            return `
                                <div class="${cardStyleClasses}" onclick="app.views.loadDetail('${p.id}')">
                                    <div class="w-full h-full bg-gray-500 flex flex-col items-center justify-center p-2 text-center text-white select-none">
                                        <i class="fa-solid fa-clock-rotate-left text-xl text-muted-foreground mb-1"></i>
                                        <span class="font-bold text-xs">${app.utils.cleanText(app.utils.displayPlate(p.license_plate))}</span>
                                        <span class="text-[10px] text-gray-200 mt-0.5">Ảnh không khả dụng</span>
                                    </div>
                                    <div class="${footerStyleClasses}">
                                        ${textHtml}
                                    </div>
                                </div>
                            `;
                        }
                        return `
                            <div class="${cardStyleClasses}" onclick="app.views.loadDetail('${p.id}')">
                                <img loading="lazy" decoding="async" src="${proxyUrl}" class="w-full h-full object-cover">
                                <div class="${footerStyleClasses}">
                                    ${textHtml}
                                </div>
                            </div>
                        `;
                    }).join('');
                    const size = app.PROFILE_PAGE_SIZE || 12;
                    const totalPages = Math.ceil(count / size);
                    let pagerEl = document.getElementById('profile-pager');
                    if (!pagerEl) {
                        pagerEl = document.createElement('div');
                        pagerEl.id = 'profile-pager';
                        grid.parentNode.insertBefore(pagerEl, grid.nextSibling);
                    }
                    if (totalPages <= 1) { pagerEl.innerHTML = ''; return; }
                    pagerEl.innerHTML = `<div id="profile-pagination-container" class="mt-4 w-full"></div><p class="text-center text-[10px] text-muted-foreground mt-3">Trang ${page}/${totalPages} · Tổng ${count} ảnh</p>`;
                    app.utils.renderPagination('profile-pagination-container', page, totalPages, (newPage) => app.views.fetchProfilePhotosPage(newPage));
                },
                currentRequestFilter: 'all',
                filterProfileRequests: (status) => {
                    app.views.currentRequestFilter = status || 'all';
                    ['all', 'approved', 'pending', 'denied'].forEach(st => {
                        const btn = document.getElementById(`btn-req-filter-${st}`);
                        if (!btn) return;
                        if (st === app.views.currentRequestFilter) {
                            btn.className = "px-3 py-1.5 bg-black text-white text-xs font-bold rounded shadow-sm transition whitespace-nowrap border border-black";
                        } else {
                            btn.className = "px-3 py-1.5 bg-card text-foreground text-xs font-bold rounded hover:bg-accent transition whitespace-nowrap border border-border";
                        }
                    });
                    app.views.fetchProfileRequests(1);
                },
                fetchProfileRequests: async (page = 1) => {
                    const grid = document.getElementById('my-requests-grid');
                    if (!app.user) return;
                    if (page === 1) grid.innerHTML = '<p class="text-xs text-muted-foreground col-span-full text-center py-10"><span class="tracker-dots tracker-dots-sm" aria-hidden="true"><span></span><span></span><span></span></span> Đang tải dữ liệu...</p>';
                    const pageSize = 12;
                    const fromRow = (page - 1) * pageSize;
                    const toRow = fromRow + pageSize - 1;
                    const activeFilter = app.views.currentRequestFilter || 'all';
                    try {
                        let reqQuery = window.sb.from('edit_requests')
                            .select('*', { count: 'exact' })
                            .eq('requester_id', app.user.id);
                        if (activeFilter === 'approved') {
                            reqQuery = reqQuery.eq('status', 'approved');
                        } else if (activeFilter === 'pending') {
                            reqQuery = reqQuery.eq('status', 'pending');
                        } else if (activeFilter === 'denied') {
                            reqQuery = reqQuery.in('status', ['denied', 'rejected']);
                        }
                        const { data: reqs, error, count } = await reqQuery
                            .order('created_at', { ascending: false })
                            .range(fromRow, toRow);
                        if (error) throw error;
                        app.views.renderProfileRequestsGridHTML(reqs, count, page, activeFilter);
                    } catch (err) {
                        console.error(err);
                        grid.innerHTML = '<p class="text-xs text-red-500 col-span-full text-center py-4">Lỗi tải dữ liệu.</p>';
                    }
                },
                renderProfileRequestsGridHTML: (requests, count, page, activeFilter = 'all') => {
                    const grid = document.getElementById('my-requests-grid');
                    const section = document.getElementById('my-requests-section');
                    if (!requests || requests.length === 0) {
                        if (page === 1 && activeFilter === 'all') {
                            section.classList.add('hidden');
                            if (app.views._pendingScrollToRequests) {
                                app.views._pendingScrollToRequests = false;
                                if (app.toast && app.toast.show) {
                                    app.toast.show('info', 'Yêu cầu của bạn', 'Bạn chưa có yêu cầu hỗ trợ nào trước đây.');
                                }
                            }
                        } else {
                            section.classList.remove('hidden');
                            grid.innerHTML = '<p class="text-xs text-muted-foreground col-span-full text-center py-4">Không có yêu cầu nào trong mục này.</p>';
                        }
                        let pagerEl = document.getElementById('requests-pager');
                        if (pagerEl) pagerEl.innerHTML = '';
                        return;
                    }
                    section.classList.remove('hidden');
                    if (app.views._pendingScrollToRequests) {
                        app.views._pendingScrollToRequests = false;
                        requestAnimationFrame(() => {
                            setTimeout(() => {
                                section.scrollIntoView({ behavior: 'smooth', block: 'start' });
                                section.style.transition = 'box-shadow 0.3s ease';
                                section.style.boxShadow = '0 0 0 2px var(--ring)';
                                setTimeout(() => { section.style.boxShadow = ''; }, 1800);
                            }, 80);
                        });
                    }
                    const reqTypeMap = {
                        'update_history': 'sửa lịch sử',
                        'delete_photo': 'xóa ảnh',
                        'update_vehicle_details': 'sửa chi tiết xe',
                        'update_vehicle_info': 'sửa thông tin xe',
                        'update_operator_info': 'sửa thông tin nhà xe',
                        'update_model_info': 'sửa thông tin dòng xe',
                        'create_route_info': 'tạo tuyến mới',
                        'update_route_info': 'sửa thông tin tuyến',
                        'update_route_path': 'sửa lộ trình tuyến',
                        'delete_route': 'xóa tuyến',
                        'unmerge_vehicle': 'tách xe',
                        'support_ticket': 'hỗ trợ / báo cáo'
                    };
                    grid.innerHTML = requests.map(req => {
                        let cardStyleClasses = "cursor-pointer transition-colors relative flex flex-row items-center p-3 text-left bg-card rounded-xl border border-border shadow-sm hover:border-ring hover:bg-accent/50";
                        let typeText = reqTypeMap[req.new_data?.request_type] || 'khác';
                        let contextText = '';
                        if (req.new_data?.request_type === 'support_ticket') {
                            const tid = req.new_data?.ticket_id ? `#${req.new_data.ticket_id}` : '';
                            const sType = req.new_data?.support_type || 'Hỗ trợ';
                            contextText = tid ? `${tid} · ${sType}` : sType;
                        } else if (req.new_data?.request_type === 'delete_photo' && req.new_data?.photo_id) {
                            contextText = `Ảnh ${req.new_data.photo_id} ${req.license_plate ? '- ' + req.license_plate : ''}`;
                        } else if (req.new_data?.request_type === 'unmerge_vehicle' && req.new_data?.target_plate) {
                            contextText = `Tách [${req.new_data.target_plate}] khỏi [${req.license_plate}]`;
                        } else if (req.new_data?.route_name) {
                            contextText = req.new_data.route_name;
                        } else if (req.new_data?.model_name) {
                            contextText = req.new_data.model_name;
                        } else if (req.new_data?.operator_name) {
                            contextText = req.new_data.operator_name;
                        } else if (req.license_plate && !['MODEL_INFO', 'OP_INFO', 'ROUTE_INFO'].includes(req.license_plate)) {
                            contextText = req.license_plate;
                        } else if (req.license_plate) {
                            contextText = req.license_plate;
                        }
                        let dotHtml = '';
                        if (req.status === 'approved') {
                            dotHtml = '<span class="tracker-step-icon tracker-step-green status-badge-sm w-7 h-7 flex items-center justify-center shrink-0 mr-2.5"><i class="fa-solid fa-check text-[11px] leading-none"></i></span>';
                        } else if (req.status === 'pending') {
                            dotHtml = '<span class="tracker-step-icon tracker-step-yellow status-badge-sm w-7 h-7 flex items-center justify-center shrink-0 mr-2.5"><span class="tracker-dots tracker-dots-sm" aria-hidden="true"><span></span><span></span><span></span></span></span>';
                        } else if (req.status === 'denied' || req.status === 'rejected') {
                            dotHtml = '<span class="tracker-step-icon tracker-step-red status-badge-sm w-7 h-7 flex items-center justify-center shrink-0 mr-2.5"><i class="fa-solid fa-xmark text-[11px] leading-none"></i></span>';
                        }
                        if (!app.views._requestsCache) app.views._requestsCache = {};
                        app.views._requestsCache[req.id] = req;
                        const safeTitle = `Yêu cầu ${typeText}`;
                        const safeContext = contextText ? app.utils.cleanText(contextText) : 'Hệ thống';
                        return `
                            <div class="${cardStyleClasses}" onclick="app.views.showRequestDetails('${req.id}')">
                                ${dotHtml}
                                <div class="flex-1 min-w-0 flex flex-col justify-center">
                                    <span class="truncate font-bold text-foreground text-[13px] leading-tight mb-0.5" title="${app.utils.escapeAttr ? app.utils.escapeAttr(safeTitle) : safeTitle}">${safeTitle}</span>
                                    <span class="block text-muted-foreground text-xs tracking-wide w-full truncate" title="${app.utils.escapeAttr ? app.utils.escapeAttr(safeContext) : safeContext}">${safeContext}</span>
                                </div>
                            </div>
                        `;
                    }).join('');
                    const size = 12;
                    const totalPages = Math.ceil(count / size);
                    let pagerEl = document.getElementById('requests-pager');
                    if (!pagerEl) {
                        pagerEl = document.createElement('div');
                        pagerEl.id = 'requests-pager';
                        grid.parentNode.insertBefore(pagerEl, grid.nextSibling);
                    }
                    if (totalPages <= 1) { pagerEl.innerHTML = ''; return; }
                    pagerEl.innerHTML = `<div id="requests-pagination-container" class="mt-4 w-full"></div><p class="text-center text-[10px] text-muted-foreground mt-3">Trang ${page}/${totalPages} · Tổng ${count} yêu cầu</p>`;
                    app.utils.renderPagination('requests-pagination-container', page, totalPages, (newPage) => app.views.fetchProfileRequests(newPage));
                },
                showRequestDetails: (id) => {
                    const req = app.views._requestsCache?.[id];
                    if (!req) return;
                    const reqTypeMap = {
                        'update_history': 'Sửa lịch sử',
                        'delete_photo': 'Xóa ảnh',
                        'update_vehicle_details': 'Sửa thông tin chi tiết xe',
                        'update_vehicle_info': 'Sửa thông tin xe',
                        'update_operator_info': 'Sửa thông tin nhà xe',
                        'update_model_info': 'Sửa thông tin dòng xe',
                        'create_route_info': 'Tạo tuyến mới',
                        'update_route_info': 'Sửa thông tin tuyến',
                        'update_route_path': 'Sửa lộ trình tuyến',
                        'delete_route': 'Xóa tuyến',
                        'unmerge_vehicle': 'Tách xe',
                        'support_ticket': 'Hỗ trợ / Báo cáo'
                    };
                    let statusHtml = '';
                    const isSupportTicket = req.new_data?.request_type === 'support_ticket';
                    const isClaimedTicket = Boolean(isSupportTicket && req.status === 'pending' && req.new_data?.claimed_by_id);
                    if (req.status === 'approved') {
                        statusHtml = `<span class="text-green-600 font-bold bg-green-50 border border-green-200 px-2 py-0.5 rounded text-xs">${isSupportTicket ? 'Đã xử lý' : 'Đã duyệt'}</span>`;
                    } else if (req.status === 'pending') {
                        if (isSupportTicket) {
                            statusHtml = isClaimedTicket
                                ? '<span class="text-orange-500 font-bold bg-orange-50 border border-orange-200 px-2 py-0.5 rounded text-xs">Đang xử lý</span>'
                                : '<span class="text-orange-500 font-bold bg-orange-50 border border-orange-200 px-2 py-0.5 rounded text-xs">Chờ tiếp nhận</span>';
                        } else {
                            statusHtml = '<span class="text-orange-500 font-bold bg-orange-50 border border-orange-200 px-2 py-0.5 rounded text-xs">Đang chờ</span>';
                        }
                    } else {
                        statusHtml = '<span class="text-red-500 font-bold bg-red-50 border border-red-200 px-2 py-0.5 rounded text-xs">Từ chối</span>';
                    }
                    let contextText = '';
                    if (isSupportTicket) {
                        const tid = req.new_data?.ticket_id ? `#${req.new_data.ticket_id}` : '';
                        const sType = req.new_data?.support_type || 'Hỗ trợ';
                        contextText = tid ? `${tid} · ${sType}` : sType;
                    } else if (req.new_data?.request_type === 'delete_photo' && req.new_data?.photo_id) {
                        contextText = `Ảnh ${req.new_data.photo_id} ${req.license_plate ? '- ' + req.license_plate : ''}`;
                    } else if (req.new_data?.request_type === 'unmerge_vehicle' && req.new_data?.target_plate) {
                        contextText = `Tách [${req.new_data.target_plate}] khỏi [${req.license_plate}]`;
                    } else if (req.new_data?.route_name) {
                        contextText = req.new_data.route_name;
                    } else if (req.new_data?.model_name) {
                        contextText = req.new_data.model_name;
                    } else if (req.new_data?.operator_name) {
                        contextText = req.new_data.operator_name;
                    } else if (req.license_plate && !['MODEL_INFO', 'OP_INFO', 'ROUTE_INFO'].includes(req.license_plate)) {
                        contextText = req.license_plate;
                    } else if (req.license_plate) {
                        contextText = req.license_plate;
                    }
                    const nd = req.new_data || {};
                    const tableRows = [];
                    tableRows.push({ label: 'Trạng thái', valueHtml: statusHtml });
                    tableRows.push({ label: 'Loại yêu cầu', valueHtml: `<span class="font-bold text-foreground">${app.utils.cleanText(reqTypeMap[nd.request_type] || 'Khác')}</span>` });

                    if (isSupportTicket) {
                        const topic = nd.topic || 'other';
                        if (nd.ticket_id) {
                            tableRows.push({ label: 'Mã yêu cầu', valueHtml: `<span class="font-mono font-bold text-foreground">#${app.utils.cleanText(nd.ticket_id)}</span>` });
                        }
                        tableRows.push({ label: 'Chủ đề', valueHtml: `<span class="font-bold text-foreground">${app.utils.cleanText(nd.support_type || 'Hỗ trợ')}</span>` });
                        tableRows.push({ label: 'Ngày tạo', valueHtml: `<span class="text-foreground">${new Date(req.created_at).toLocaleString('vi-VN')}</span>` });

                        if (topic === 'copyright') {
                            const cTypeText = nd.copyright_type === 'external'
                                ? 'Ảnh trên nền tảng bị đăng trái luật lên nền tảng bên ngoài'
                                : 'Ảnh của tôi bị đăng trái luật lên nền tảng';
                            tableRows.push({ label: 'Hình thức vi phạm', valueHtml: `<span class="text-foreground">${app.utils.cleanText(cTypeText)}</span>` });
                        }
                        if (topic === 'privacy' && nd.privacy_action) {
                            const pActionText = nd.privacy_action === 'takedown'
                                ? 'Đặt ảnh về riêng tư và xóa hoàn toàn khỏi hệ thống'
                                : 'Che mờ các khuôn mặt xuất hiện trong ảnh';
                            tableRows.push({ label: 'Phương pháp xử lý', valueHtml: `<span class="text-foreground">${app.utils.cleanText(pActionText)}</span>` });
                        }
                        const renderLinkVal = (val) => {
                            const raw = String(val || '').trim();
                            if (!raw) return '';
                            if (/^https?:\/\//i.test(raw)) {
                                return `<a href="${app.utils.escapeAttr(raw)}" target="_blank" rel="noopener noreferrer" class="font-semibold text-foreground underline break-all">${app.utils.cleanText(raw)}</a>`;
                            }
                            return `<span class="text-foreground break-words">${app.utils.cleanText(raw)}</span>`;
                        };
                        if (nd.policy_content) {
                            tableRows.push({ label: 'Link vi phạm', valueHtml: renderLinkVal(nd.policy_content) });
                        }
                        if (nd.photo_id) {
                            if (String(nd.photo_id).startsWith('user:')) {
                                const uRef = String(nd.photo_id).slice(5);
                                tableRows.push({ label: 'Hồ sơ liên quan', valueHtml: `<span class="font-semibold text-foreground break-words">${app.utils.cleanText(uRef)}</span>` });
                            } else {
                                const targetLabel = (topic === 'copyright' || topic === 'report_violation') ? 'Nội dung vi phạm' : 'Ảnh liên quan';
                                const pids = String(nd.photo_id).split(',').map(s => s.trim()).filter(Boolean);
                                const labelStr = pids.map(pid => `#${app.utils.cleanText(pid)}`).join(', ');
                                tableRows.push({ label: targetLabel, valueHtml: `<span class="font-semibold text-foreground break-words">Ảnh ${labelStr}</span>` });
                            }
                        } else if (nd.external_link) {
                            const linkLabel = (topic === 'copyright' || topic === 'report_violation') ? 'Nội dung vi phạm' : 'Liên kết';
                            tableRows.push({ label: linkLabel, valueHtml: renderLinkVal(nd.external_link) });
                        }
                        if (nd.legal_name) {
                            tableRows.push({ label: 'Họ tên pháp lý', valueHtml: `<span class="text-foreground">${app.utils.cleanText(nd.legal_name)}</span>` });
                        }
                        if (nd.original_work) {
                            tableRows.push({ label: 'Minh chứng gốc', valueHtml: renderLinkVal(nd.original_work) });
                        }
                        if (nd.description) {
                            tableRows.push({ label: 'Nội dung đã gửi', valueHtml: `<div class="text-foreground whitespace-pre-wrap break-words leading-relaxed">${app.utils.cleanText(nd.description)}</div>` });
                        }
                        const contactVal = nd.sender_email || nd.contact_info || '';
                        if (contactVal) {
                            tableRows.push({ label: 'Email phản hồi', valueHtml: `<span class="text-foreground break-all">${app.utils.cleanText(contactVal)}</span>` });
                        }
                    } else {
                        tableRows.push({ label: 'Đối tượng', valueHtml: `<span class="font-bold text-foreground break-words">${contextText ? app.utils.cleanText(contextText) : 'Hệ thống'}</span>` });
                        tableRows.push({ label: 'Ngày tạo', valueHtml: `<span class="text-foreground">${new Date(req.created_at).toLocaleString('vi-VN')}</span>` });
                        if (nd.reason) {
                            tableRows.push({ label: 'Lý do / Ghi chú', valueHtml: `<div class="text-foreground whitespace-pre-wrap break-words leading-relaxed">${app.utils.cleanText(nd.reason)}</div>` });
                        }
                    }

                    const rowsHtml = tableRows.map(r => `
                        <tr>
                            <td class="label" style="width: 38%; vertical-align: top;">${app.utils.cleanText(r.label)}</td>
                            <td class="value" style="vertical-align: top; font-size: 12.5px;">${r.valueHtml}</td>
                        </tr>
                    `).join('');

                    let detailsHtml = `
                        <div class="text-left max-h-[55vh] overflow-y-auto custom-scrollbar space-y-3">
                            <table class="data-table w-full text-left">${rowsHtml}</table>
                    `;
                    const adminNoteText = nd.admin_note || nd.manager_reply || req.admin_note;
                    const isDenied = req.status === 'denied' || req.status === 'rejected';
                    if (isDenied) {
                        const reasonDisplay = adminNoteText ? app.utils.cleanText(adminNoteText) : 'Yêu cầu đã bị từ chối bởi người kiểm duyệt.';
                        detailsHtml += `
                            <div class="p-3 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 rounded-md text-left">
                                <span class="font-bold text-red-700 dark:text-red-400 block mb-1 text-xs">${isSupportTicket ? 'Phản hồi từ Ban Quản trị:' : 'Lý do từ chối:'}</span>
                                <span class="text-red-600 dark:text-red-300 text-xs break-words whitespace-pre-wrap">${reasonDisplay}</span>
                            </div>
                        `;
                    } else if (adminNoteText) {
                        detailsHtml += `
                            <div class="p-3 bg-card border border-border rounded-md text-left">
                                <span class="text-muted-foreground font-medium block mb-1 text-xs">${isSupportTicket ? 'Phản hồi từ Ban Quản trị:' : 'Ghi chú của Admin:'}</span>
                                <span class="text-foreground text-xs break-words whitespace-pre-wrap font-medium">${app.utils.cleanText(adminNoteText)}</span>
                            </div>
                        `;
                    }
                    if (isSupportTicket) {
                        const extraClaimNote = isClaimedTicket
                            ? ' Yêu cầu đã được Ban Quản trị tiếp nhận và đang xử lý nên không thể tự hủy.'
                            : '';
                        detailsHtml += `
                            <p class="text-[11px] text-muted-foreground leading-relaxed m-0 px-0.5">
                                <i class="fa-solid fa-circle-info mr-1"></i><strong>Lưu ý:</strong> Nếu cần bổ sung hoặc thay đổi thông tin yêu cầu, vui lòng gửi email tới <a href="mailto:lienhe@vnbusarchive.io.vn" class="underline font-semibold text-foreground">lienhe@vnbusarchive.io.vn</a> kèm theo <strong>Mã yêu cầu</strong>.${extraClaimNote}
                            </p>
                        `;
                    }
                    detailsHtml += `</div>`;
                    const canUserCancel = req.status === 'pending' && !(isClaimedTicket);
                    if (canUserCancel) {
                        app.ui.showAlert(detailsHtml, () => {
                            app.views.cancelRequest(id);
                        }, () => {}, { 
                            title: 'Chi tiết yêu cầu', 
                            iconHtml: '<i class="fa-solid fa-file-invoice text-xl text-foreground"></i>',
                            btnOkText: 'Hủy yêu cầu',
                            btnCancelText: 'Đồng ý',
                            isDestructive: true,
                            isCancelPrimary: true
                        });
                    } else {
                        app.ui.showAlert(detailsHtml, null, null, { 
                            title: 'Chi tiết yêu cầu',
                            iconHtml: '<i class="fa-solid fa-file-invoice text-xl text-foreground"></i>'
                        });
                    }
                },
                cancelRequest: async (id) => {
                    const req = app.views._requestsCache?.[id];
                    if (!req || req.status !== 'pending') return;
                    app.ui.showAlert("Bạn có chắc chắn muốn hủy yêu cầu này không? Hành động này không thể hoàn tác.", async () => {
                        try {
                            const { data: { session } } = await window.sb.auth.getSession();
                            const token = session?.access_token;
                            if (!token) throw new Error("Chưa đăng nhập.");

                            const res = await fetch('/api/cancel-request', {
                                method: 'POST',
                                headers: {
                                    'Content-Type': 'application/json',
                                    'Authorization': `Bearer ${token}`
                                },
                                body: JSON.stringify({ requestId: id })
                            });
                            const result = await res.json().catch(() => ({}));
                            if (!res.ok || !result.success) {
                                throw new Error(result.error || "Không thể hủy yêu cầu.");
                            }

                            delete app.views._requestsCache[id];
                            app.views.fetchProfileRequests(1);
                            app.ui.showAlert("Đã hủy yêu cầu thành công!", null, null, { title: 'Thành công' });
                        } catch (err) {
                            console.error(err);
                            app.ui.showAlert("Lỗi khi hủy yêu cầu: " + err.message);
                        }
                    }, () => {}, { title: "Xác nhận hủy", btnOkText: "Xác nhận", btnCancelText: "Hủy bỏ" });
                },
                fetchLikedPhotosPage: async (page) => {
                    app.likedPage = page;
                    const size = app.PROFILE_PAGE_SIZE || 12;
                    const fromRow = (page - 1) * size;
                    const toRow = fromRow + size - 1;
                    const grid = document.getElementById('liked-photos-grid');
                    const cacheKey = `liked_${app.currentProfileId}_${page}`;
                    if (app.views._likedCache[cacheKey]) {
                        const { likedData, count } = app.views._likedCache[cacheKey];
                        app.views.renderLikedGridHTML(likedData, count, page);
                        return;
                    }
                    if (grid.children.length === 0) {
                        grid.innerHTML = '<p class="text-xs text-muted-foreground col-span-4 text-center py-10"><span class="tracker-dots tracker-dots-sm" aria-hidden="true"><span></span><span></span><span></span></span> Đang tải ảnh đã thích...</p>';
                    } else {
                        grid.style.opacity = '0.5';
                        grid.style.pointerEvents = 'none';
                    }
                    let query = window.sb.from('photo_likes').select('photo_id, photos!inner(id, url, license_plate, operator, type, profiles!inner(ban_status))', { count: 'exact' }).eq('user_id', app.user.id).filter('photos.profiles.ban_status->>banned', 'neq', 'true').order('created_at', { ascending: false });
                    if (app.preference.current !== 'both') query = query.eq('photos.type', app.preference.current);
                    const { data: likedData, count, error } = await query.range(fromRow, toRow);
                    if (error || !likedData || likedData.length === 0) {
                        grid.style.opacity = '1';
                        grid.style.pointerEvents = 'auto';
                        grid.innerHTML = '<p class="text-xs text-muted-foreground col-span-4 text-center py-4">Bạn chưa thích ảnh nào.</p>';
                        const pagerEl = document.getElementById('liked-pager');
                        if (pagerEl) pagerEl.innerHTML = '';
                        return;
                    }
                    app.views._likedCache[cacheKey] = { likedData, count };
                    app.views.renderLikedGridHTML(likedData, count, page);
                },
                renderLikedGridHTML: (likedData, count, page) => {
                    const grid = document.getElementById('liked-photos-grid');
                    grid.style.opacity = '1';
                    grid.style.pointerEvents = 'auto';
                    grid.innerHTML = likedData.map(item => {
                        const p = item.photos;
                        return `
                        <div class="profile-photo-item cursor-pointer group relative bg-muted rounded-md overflow-hidden border border-border shadow-sm hover:border-ring transition-colors" onclick="app.views.loadDetail(${p.id})">
                            <img loading="lazy" decoding="async" src="${app.utils.getProxiedUrl(p.url, 'liked.jpg', 'thumb')}" class="w-full h-full object-cover">
                            <div class="absolute bottom-2 left-2 bg-card/90 text-foreground text-[11px] rounded-md border border-border px-2 h-7 flex items-center backdrop-blur-md shadow-sm font-medium max-w-[calc(100%-1rem)] inline-flex">
                                <span class="truncate w-full">${app.utils.displayPlate(p.license_plate)} - ${p.operator || 'N/A'}</span>
                            </div>
                        </div>`
                    }).join('');
                    const size = app.PROFILE_PAGE_SIZE || 12;
                    const totalPages = Math.ceil(count / size);
                    let pagerEl = document.getElementById('liked-pager');
                    if (!pagerEl) {
                        pagerEl = document.createElement('div');
                        pagerEl.id = 'liked-pager';
                        grid.parentNode.insertBefore(pagerEl, grid.nextSibling);
                    }
                    if (totalPages <= 1) { pagerEl.innerHTML = ''; return; }
                    pagerEl.innerHTML = `<div id="liked-pagination-container" class="mt-4 w-full"></div><p class="text-center text-[10px] text-muted-foreground mt-3">Trang ${page}/${totalPages} · Tổng ${count} ảnh</p>`;
                    app.utils.renderPagination('liked-pagination-container', page, totalPages, (newPage) => app.views.fetchLikedPhotosPage(newPage));
                },
                loadDetail: async (photoId, forceRefresh = false) => {
                    if (window.location.pathname !== `/photo/${photoId}`) {
                        app.utils.navigate(`/photo/${photoId}`);
                        return;
                    }
                    app.views.switch('detail', false);
                    if (app.currentPhoto && String(app.currentPhoto.id) === String(photoId) && !forceRefresh) {
                        app.loadingBar.finish();
                        return;
                    }
                    const _dotsSm = '<span class="tracker-dots tracker-dots-sm text-muted-foreground" aria-hidden="true"><span></span><span></span><span></span></span>';
                    document.getElementById('detail-title').innerHTML = '<span class="tracker-dots text-muted-foreground" aria-hidden="true"><span></span><span></span><span></span></span>';
                    document.getElementById('crumb-model').innerHTML = _dotsSm;
                    const btnToggleEdit = document.getElementById('btn-toggle-edit');
                    if (btnToggleEdit) btnToggleEdit.disabled = true;
                    const imgEl = document.getElementById('detail-img');
                    if (imgEl) {
                        imgEl.onload = null;
                        imgEl.onerror = null;
                        imgEl.style.opacity = '0';
                        imgEl.style.pointerEvents = 'none';
                        imgEl.removeAttribute('src'); 
                        const wrapper = imgEl.closest('.img-wrapper');
                        if (wrapper) {
                            wrapper.classList.add('min-h-[260px]');
                            const errorBox = wrapper.querySelector('.img-error');
                            const spinner = wrapper.querySelector('.img-spinner');
                            if (errorBox) errorBox.classList.add('hidden');
                            if (spinner) spinner.style.display = 'flex';
                        }
                    }
                    const statUploader = document.getElementById('stat-uploader');
                    if (statUploader) statUploader.innerHTML = _dotsSm;
                    const statDate = document.getElementById('stat-date');
                    if (statDate) statDate.innerHTML = _dotsSm;
                    const statViews = document.getElementById('stat-views');
                    if (statViews) statViews.innerHTML = _dotsSm;
                    const statLikes = document.getElementById('stat-likes');
                    if (statLikes) statLikes.innerHTML = _dotsSm;
                    const detailCopyright = document.getElementById('detail-copyright');
                    if (detailCopyright) detailCopyright.innerHTML = _dotsSm;
                    const commentCountEl = document.getElementById('comment-count');
                    if (commentCountEl) commentCountEl.innerHTML = '<span class="tracker-dots tracker-dots-xs text-muted-foreground" aria-hidden="true"><span></span><span></span><span></span></span>';
                    const infoTypeDisplay = document.getElementById('info-type-display');
                    if (infoTypeDisplay) infoTypeDisplay.innerHTML = _dotsSm;
                    const infoNoteDisplay = document.getElementById('info-note-display');
                    if (infoNoteDisplay) infoNoteDisplay.innerHTML = _dotsSm;
                    if (app.beta && app.beta.syncPhotoDetailNote) app.beta.syncPhotoDetailNote('', true);
                    const infoDateEl = document.getElementById('info-date');
                    if (infoDateEl) {
                        infoDateEl.value = '';
                        infoDateEl.classList.add('hidden');
                        const wrap = infoDateEl.parentElement;
                        if (wrap && !wrap.querySelector('.cell-loading-dots')) {
                            wrap.insertAdjacentHTML('beforeend', `<span class="cell-loading-dots info-input flex items-center text-muted-foreground pointer-events-none" aria-hidden="true">${_dotsSm}</span>`);
                        }
                    }
                    const trInfoDateLoading = document.getElementById('tr-info-date');
                    if (trInfoDateLoading) trInfoDateLoading.style.display = '';
                    ['info-plate', 'info-operator', 'info-route', 'info-model', 'info-location', 'info-camera', 'info-exif-params'].forEach(id => {
                        const el = document.getElementById(id);
                        if (el) {
                            el.value = '';
                            el.placeholder = '';
                            el.disabled = false;
                            delete el.dataset.oldValue;
                            el.classList.add('hidden');
                            const wrap = el.parentElement;
                            if (wrap && !wrap.querySelector('.cell-loading-dots')) {
                                wrap.insertAdjacentHTML('beforeend', `<span class="cell-loading-dots info-input flex items-center text-muted-foreground pointer-events-none" aria-hidden="true">${_dotsSm}</span>`);
                            }
                        }
                    });
                    const infoNoteEl = document.getElementById('info-note');
                    if (infoNoteEl) {
                        infoNoteEl.value = '';
                        infoNoteEl.disabled = false;
                        delete infoNoteEl.dataset.oldValue;
                    }
                    const opRow = document.getElementById('info-operator-row');
                    if (opRow) opRow.classList.remove('hidden');
                    const historyList = document.getElementById('history-list');
                    if (historyList) historyList.innerHTML = '<tr><td colspan="4" class="py-3 px-3"><div class="h-4 w-full rounded bg-muted animate-pulse"></div></td></tr>';
                    const commentList = document.getElementById('comment-list');
                    if (commentList) commentList.innerHTML = '<div class="space-y-2.5 p-1"><div class="p-3.5 rounded-xl border border-border bg-card space-y-2"><div class="flex items-center gap-2.5"><div class="w-7 h-7 rounded-full bg-muted animate-pulse shrink-0"></div><div class="h-3 w-28 rounded bg-muted animate-pulse"></div></div><div class="h-3 w-5/6 rounded bg-muted animate-pulse"></div></div><div class="p-3.5 rounded-xl border border-border bg-card space-y-2"><div class="flex items-center gap-2.5"><div class="w-7 h-7 rounded-full bg-muted animate-pulse shrink-0"></div><div class="h-3 w-24 rounded bg-muted animate-pulse"></div></div><div class="h-3 w-3/4 rounded bg-muted animate-pulse"></div></div></div>';
                    const detailRecGrid = document.getElementById('detail-rec-grid');
                    if (detailRecGrid) detailRecGrid.innerHTML = '';
                    const fbCommentsWrapper = document.getElementById('fb-comments-wrapper');
                    if (fbCommentsWrapper) fbCommentsWrapper.innerHTML = '';
                    let { data: photo } = await window.sb
                        .from('photos')
                        .select(`id, url, license_plate, operator, type, route_no, taken_at, created_at, uploader_id, note, exif_params, borrowed_route, camera_model, location, status, denial_reason, is_documentary, audit_date, views, review_progress, reviewer_count, profiles(id, username, avatar_url, role, subroles, ban_status, preferences, reputation_score, created_at), vehicles(model, merged_into)`)
                        .eq('id', photoId)
                        .single();
                    if (!photo && app.user) {
                        try {
                            const sessionRes = await window.sb.auth.getSession();
                            const token = sessionRes.data.session?.access_token;
                            if (token) {
                                const apiRes = await fetch(`/api/photo?id=${photoId}`, {
                                    headers: { 'Authorization': `Bearer ${token}` }
                                });
                                if (apiRes.ok) {
                                    const apiJson = await apiRes.json();
                                    if (apiJson && apiJson.data) photo = apiJson.data;
                                }
                            }
                        } catch(e) { console.warn('Lỗi tải chi tiết ảnh qua backend API:', e); }
                    }
                    if (window.location.pathname !== `/photo/${photoId}`) return;
                    if (!photo) {
                        app.ui.showAlert("Ảnh không tồn tại hoặc đã bị xóa khỏi hệ thống.");
                        return app.views.loadHome();
                    }
                    let uploaderBanInfo = null;
                    if (photo.profiles?.ban_status) {
                        try { uploaderBanInfo = typeof photo.profiles.ban_status === 'string' ? JSON.parse(photo.profiles.ban_status) : photo.profiles.ban_status; } catch(e){}
                    }
                    const isUploaderBanned = uploaderBanInfo && (uploaderBanInfo.banned === true || uploaderBanInfo.banned === 'true');
                    const isManagerOrAdminDetail = app.role === 'admin' || app.role === 'manager';
                    if (isUploaderBanned && !isManagerOrAdminDetail) {
                        app.ui.showAlert("Ảnh không tồn tại hoặc đã bị xóa khỏi hệ thống.");
                        return app.views.loadHome();
                    }
                    app.currentPhoto = photo;
                    app.currentPlate = photo.license_plate;
                    if (btnToggleEdit) btnToggleEdit.disabled = false;
                    await app.utils.resolveSandboxUrls([photo]);
                    const v = photo.vehicles;
                    const snapshot = {
                        operator: photo.operator,
                        type: photo.type || 'bus',
                        route_no: photo.route_no,
                        model: v?.model
                    };
                    app.currentVehicle = { ...v, ...snapshot };
                    if (snapshot) {
                        try {
                            let prefs = JSON.parse(localStorage.getItem('vnbus_prefs') || '{"routes":{}, "ops":{}, "models":{}}');
                            if (snapshot.route_no && snapshot.route_no !== '---') prefs.routes[snapshot.route_no] = (prefs.routes[snapshot.route_no] || 0) + 1;
                            if (snapshot.operator && snapshot.operator !== '---') prefs.ops[snapshot.operator] = (prefs.ops[snapshot.operator] || 0) + 1;
                            if (snapshot.model && snapshot.model !== '---') prefs.models[snapshot.model] = (prefs.models[snapshot.model] || 0) + 1;
                            const tracker = document.getElementById('photo-progress-tracker'); if (tracker) tracker.classList.add('hidden');
                            // removed
                            document.getElementById('denial-delete-warning-box').classList.add('hidden');
                            const discordBox = document.getElementById('denial-discord-box'); if (discordBox) discordBox.classList.add('hidden');
                            document.getElementById('denial-improvement-box').classList.add('hidden');
                            localStorage.setItem('vnbus_prefs', JSON.stringify(prefs));
                        } catch (e) { }
                    }
                    const isDenied = photo.status === 'denied';
                    const isPending = photo.status.startsWith('pending');
                    if (isPending) {
                        if (!app.user || app.user.id !== photo.uploader_id) {
                            app.ui.showAlert("Bạn không có quyền xem ảnh đang chờ duyệt này.");
                            return app.views.loadHome();
                        }
                    }
                    if (isDenied) {
                        if (!app.user || (app.user.id !== photo.uploader_id && app.role !== 'manager')) {
                            app.ui.showAlert("Bạn không có quyền xem ảnh bị từ chối này.");
                            return app.views.loadHome();
                        }
                        const discordBox = document.getElementById('denial-discord-box');
                        if (discordBox) discordBox.classList.remove('hidden');
                        // removed
                        if (photo.audit_date && photo.url !== 'https://cdn.vnbusarchive.io.vn/file/daonguyenthanhnhan') {
                            const auditDate = new Date(photo.audit_date);
                            auditDate.setDate(auditDate.getDate() + 7);
                            const dateStr = auditDate.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
                            const today = new Date();
                            today.setHours(0, 0, 0, 0);
                            const expiryDate = new Date(auditDate);
                            expiryDate.setHours(0, 0, 0, 0);
                            const diffTime = expiryDate - today;
                            const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24));
                            let countdownStr = '';
                            if (diffDays > 0) {
                                countdownStr = ` (${diffDays} ngày nữa)`;
                            } else if (diffDays === 0) {
                                countdownStr = ` (hôm nay)`;
                            } else {
                                countdownStr = ` (đã quá hạn)`;
                            }
                            document.getElementById('denial-delete-date').innerText = dateStr + countdownStr;
                            document.getElementById('denial-delete-warning-box').classList.remove('hidden');
                        }
                        const suggestBox = document.getElementById('denial-improvement-box');
                        const suggestContent = document.getElementById('denial-improvement-content');
                        if (suggestBox && suggestContent) {
                            const suggestionsMap = {
                                'B1.1': 'Thư viện của chúng ta hiện chỉ lưu trữ dữ liệu các phương tiện mang biển số và hoạt động tại Việt Nam. Nếu bạn bắt gặp những chiếc xe đẹp ở nước ngoài, hãy giữ lại làm kỷ niệm cá nhân thay vì tải lên hệ thống nhé. Lần tới đi tác nghiệp, bạn để ý chút đến biển số là ổn ngay!',
                                'B1.2': 'Mẹo nhỏ để bạn không mất công tác nghiệp: Hãy bỏ qua các xe mang biển Xanh hoặc Đỏ, xe gia đình và ĐẶC BIỆT là các xe đang gặp tai nạn, va chạm. Với xe khách, bạn cứ nhắm vào các xe có logo/tên nhà xe lớn, hoặc có bảng LED/mica chạy tuyến cố định rõ ràng.',
                                'B1.3': 'Bối cảnh phía sau tôn lên vẻ đẹp của xe rất nhiều! Lần tới, bạn thử nán lại chờ xe đi qua những đoạn đường gọn gàng, sạch sẽ hơn nhé. Tránh bấm máy vội vã lúc xe chạy ngang bãi rác hoặc khu vực quá lộn xộn. Một hậu cảnh đẹp sẽ làm bức ảnh của bạn giá trị hơn hẳn đấy.',
                                'B1.4': 'Thư viện luôn tìm kiếm những bức ảnh có góc nhìn sinh động và ánh sáng hài hòa. Thay vì bấm máy vội để lấy số lượng, bạn hãy chăm chút thêm cho khung hình nhé. Chọn thời điểm ban ngày đủ sáng, canh góc sao cho tôn được dáng xe. Một bức ảnh có hồn chắc chắn sẽ mang lại giá trị lưu trữ tuyệt vời!',
                                'B2.1': 'Hơi tiếc một chút vì chiếc xe chưa nằm trọn vẹn trong ảnh. Lần tới, bạn nhớ thu nhỏ góc chụp lại hoặc lùi ra sau một vài bước nhé. Hãy chừa một khoảng lề an toàn xung quanh xe, đảm bảo các chi tiết lồi ra như gương chiếu hậu, cục điều hòa trên nóc hay bánh xe không bị viền ảnh cắt cụt mất.',
                                'B2.2': 'Bức ảnh này xe đang bị lệch trọng tâm một chút. Để căn giữa chuẩn xác không trượt phát nào, bạn hãy dùng công cụ Thước ngang có sẵn trên web nhé! Mẹo canh như sau: Bạn xác định 2 mép ngoài cùng (trái/phải) của thân xe (không tính gương chiếu hậu), rồi chỉnh sao cho khoảng cách từ 2 mép này tới vạch tâm (0) của thước bằng nhau. Nhớ lưu ý: Dù không tính vào điểm canh mép, nhưng gương chiếu hậu vẫn phải nằm trọn trong ảnh, và tổng thể xe đừng để bị quá gần hay quá xa khung hình nhé.',
                                'B2.3': 'Khung hình đang bị nghiêng lệch so với thực tế rồi. Tùy vào góc chụp mà bạn áp dụng mẹo sau để canh thẳng máy nhé: Nếu chụp ngang tầm mắt, hãy căn lề ảnh dọc song song với các cột điện, tòa nhà phía sau. Nếu chụp từ trên cao xuống, hãy căn lề dọc song song với hai cạnh ngoài cùng của thân xe. Nếu lỡ tay chụp nghiêng, bạn hoàn toàn có thể dùng công cụ Cắt/Xoay ảnh trên web để cân bằng lại và đưa về tỷ lệ chuẩn (4:3, 3:2, 16:9) trước khi đăng tải.',
                                'B2.4': 'Chụp chính diện ngay đầu hoặc đuôi xe sẽ khó nhận diện được toàn bộ thiết kế. Lần tới, bạn thử chọn góc chếch (góc 3/4) xem sao nhé. Cứ chờ xe tiến lại gần hoặc chuẩn bị đi qua rồi bấm máy, như vậy ảnh sẽ lấy được cả mặt trước/sau và sườn xe, trông vừa mượt mắt lại vừa đúng chuẩn.',
                                'B2.5': 'Kiên nhẫn thêm một chút là có ảnh xịn ngay! Khi bấm máy, bạn cố gắng căn khoảnh khắc giao thông thông thoáng, không có xe máy, người đi đường hay cột điện vướng vào thân xe nhé. Chọn vị trí đứng thoáng đãng một chút sẽ giúp chủ thể xuất hiện trọn vẹn và đẹp mắt hơn rất nhiều.',
                                'B3.1': 'Bức ảnh đang bị mờ nhòe hoặc nhiễu hạt khá nặng. Để cải thiện, bạn nhớ giữ chắc tay máy, chạm vào màn hình để lấy nét vào thân xe và ưu tiên chụp ban ngày, đứng thuận chiều ánh sáng. Nếu trời thiếu sáng, bạn thử tì tay hoặc dùng chân máy để giảm rung nhé. Lưu ý hệ thống áp dụng quy chuẩn đồng bộ, không châm chước cho thiết bị đời cũ, nên nếu ảnh chưa đạt chất lượng thì mình cùng đi "săn" lại ở lần sau nhé!',
                                'B3.2': 'Hệ thống đề cao vẻ đẹp nguyên bản và chân thực. Bạn cứ đăng trực tiếp ảnh gốc từ máy ảnh hoặc điện thoại, hạn chế kéo tăng nét, tương phản hay màu quá rực vì dễ tạo viền giả quanh xe và làm sai lệch màu sơn thật của nhà xe. Tuyệt đối không dùng AI để xóa hay vẽ lại biển số, logo, chi tiết bị mất, và không dùng AI làm nét giả tạo. Ảnh gốc lỡ mờ thì mình "săn" lại lần sau nhé!',
                                'B3.4': 'Bạn hãy tải lên bức ảnh nguyên bản và sạch sẽ nhất nhé! Tuyệt đối không dùng app để chèn tên, logo cá nhân, và nhớ tắt cả tính năng tự đóng dấu watermark của camera điện thoại (ví dụ: chữ "Shot on..."). Bạn yên tâm, khi ảnh được duyệt, hệ thống sẽ tự động đóng dấu bản quyền xịn sò của VNBUSARCHIVE để bảo vệ tác phẩm cho bạn.',
                                'B3.5': 'Bức ảnh đang bị móp méo và sai lệch tỷ lệ thực tế. Lỗi này thường do bạn sử dụng camera góc siêu rộng (0.5x, 0.6x...) ở khoảng cách quá gần. Để cải thiện, hãy lùi ra xa hơn một chút và sử dụng camera chính (1x) hoặc camera zoom (2x, 3x) để giữ được hình dáng nguyên bản và bề thế của xe nhé.',
                                'B4.1': 'Biển số là linh hồn của dữ liệu! Bức ảnh này biển số đang bị lóa hoặc mờ quá. Lần sau, bạn để ý đứng ở khoảng cách vừa phải, chú ý hướng nắng để biển không bị chói trắng nhé. Bạn có thể chụp thử một tấm rồi zoom màn hình lên, nếu mắt thường đọc rõ mồn một được cả chữ và số thì hẵng chốt góc đó.',
                                'B4.2': 'Bức ảnh rất nét nhưng chúng ta cần bảo vệ quyền riêng tư của bác tài và hành khách nữa. Lưu ý cực kỳ quan trọng: Tuyệt đối không dùng app ngoài để bôi xóa (hệ thống sẽ từ chối tự động ảnh có nét vẽ từ app ngoài). Bạn cứ tải ảnh gốc trong vắt lên, sau đó dùng ngay công cụ Che mờ tích hợp sẵn trên web của chúng ta để làm mờ khuôn mặt, thao tác cực nhanh và đúng chuẩn!',
                                'B4.3': 'Vùng che mờ của bạn đang bị lem ra ngoài thân xe mất rồi. Nhớ là chúng ta chỉ sử dụng công cụ Che mờ có sẵn trên web nhé! Khi thao tác trên web, bạn chịu khó phóng to ảnh lên, chỉnh cỡ ô che nhỏ lại và kéo thật khéo léo đúng vào khuôn mặt cần che. Giữ cho kính xe và khung xe thật sạch sẽ là bức ảnh sẽ hoàn hảo ngay.',
                                'B4.4': 'Khung hình của bạn đang lọt biển số của các phương tiện khác đang có hành vi vi phạm giao thông. Để bảo vệ quyền riêng tư, bạn hãy tải ảnh gốc lên và dùng công cụ Che mờ trên web để che biển số của các phương tiện vi phạm đó đi (giữ nguyên không che biển số xe lưu thông bình thường) là ảnh sẽ đạt chuẩn duyệt.',
                                'B5.1': 'Thư viện chỉ tôn vinh những tác phẩm do chính tay bạn đi tác nghiệp. Đừng tải lại ảnh từ Facebook, hội nhóm hay các diễn đàn khác về đăng dưới tên mình nhé. Mỗi bức ảnh tự chụp là một trải nghiệm đẹp, hệ thống rất mong chờ những đóng góp "chính chủ" từ bạn!',
                                'B5.2': 'Hình ảnh gửi duyệt bắt buộc phải được chụp tại các địa điểm công cộng (như đường phố, trạm dừng, bến xe công cộng). Hệ thống nghiêm cấm hành vi chụp lén, leo trèo hoặc xâm nhập trái phép khuôn viên xí nghiệp, depot, xưởng kỹ thuật, bến bãi nội bộ, khu vực cấm và các khu vực hạn chế, nhạy cảm dù có sự đồng thuận hay không. Mọi trường hợp vi phạm sẽ bị từ chối phê duyệt và đình chỉ tài khoản.',
                                'B5.3': 'Trước khi đưa máy lên chụp ở khu vực lạ, bạn dành vài giây quan sát xem có biển báo "Cấm quay phim, chụp ảnh" không nhé. Kể cả có một chiếc xe cực kỳ hiếm chạy ngang qua các khu vực như an ninh quốc gia hay doanh trại quân đội, chúng ta cũng đành hạ máy xuống để tuân thủ pháp luật thôi. Cơ hội chụp xe đẹp còn rất nhiều mà!',
                                'B5.4': 'Góc chụp này có vẻ bạn đang đứng ở vị trí hơi nguy hiểm hoặc dưới lòng đường rồi. Khi đi săn ảnh, hãy chọn vị trí an toàn trên vỉa hè hoặc cầu vượt đi bộ nhé. Tuyệt đối không cản trở luồng giao thông. Nếu xe ở xa, cứ tận dụng tính năng zoom của camera. An toàn cho bạn và mọi người xung quanh là quan trọng nhất!'
                            };
                            const codes = [];
                            const fullReasons = {};
                            if (photo.denial_reason) {
                                const regex = /\[(B\d+\.\d+)\]([^\[]*)/g;
                                let match;
                                while ((match = regex.exec(photo.denial_reason)) !== null) {
                                    const code = match[1];
                                    let reasonText = match[2].trim();
                                    // Bỏ dấu +, dấu phẩy, hoặc các ký tự phân cách thừa ở cuối
                                    reasonText = reasonText.replace(/[\+\,\;]+$/, '').trim();
                                    // Bỏ đoạn kiểu `#2:` bị dính vào do format của chuỗi tổng
                                    reasonText = reasonText.replace(/#\d+:?$/, '').trim();
                                    // Đề phòng còn dấu + nữa
                                    reasonText = reasonText.replace(/\+$/, '').trim();
                                    if (suggestionsMap[code] && !codes.includes(code)) {
                                        codes.push(code);
                                        fullReasons[code] = reasonText;
                                    }
                                }
                            }
                            if (codes.length > 0) {
                                let html = '<p class="text-xs text-muted-foreground font-medium leading-relaxed mb-3">Đừng nản nhé! Hầu hết ảnh chưa đạt chỉ cần chỉnh nhẹ lại theo gợi ý bên dưới rồi đăng lại là duyệt được ngay.</p><div class="space-y-3">';
                                codes.forEach(c => {
                                    const titleStr = fullReasons[c] ? `LỖI [${c}]: ${fullReasons[c]}` : `LỖI [${c}]:`;
                                    html += `<div class="bg-card p-3.5 md:p-4 rounded-xl border border-border">
                                                <span class="text-sm font-bold text-foreground block mb-2 leading-snug">${titleStr}</span>
                                                <p class="text-[13px] text-foreground leading-relaxed">${suggestionsMap[c]}</p>
                                             </div>`;
                                });
                                html += '</div>';
                                html += '<p class="text-[11px] text-muted-foreground mt-4 flex items-start gap-1.5"><i class="fa-solid fa-circle-info mt-0.5 text-muted-foreground"></i> <span>Đây là góp ý tự động, có thể sẽ không phản ánh thực tế tình trạng ảnh. Vui lòng chỉ sử dụng để tham khảo.</span></p>';
                                suggestContent.innerHTML = html;
                                suggestBox.setAttribute('open', '');
                                suggestBox.classList.remove('hidden');
                            } else {
                                suggestBox.removeAttribute('open');
                                suggestBox.classList.add('hidden');
                            }
                        }
                    } else {
                        const discordBox = document.getElementById('denial-discord-box');
                        if (discordBox) discordBox.classList.add('hidden');
                        const suggestBox = document.getElementById('denial-improvement-box');
                        if (suggestBox) {
                            suggestBox.removeAttribute('open');
                            suggestBox.classList.add('hidden');
                        }
                    }
                    if (isPending || isDenied) {
                        if (isPending) {
                            window.sb.from('photos').select('id, created_at, status, profiles(role)').in('status', ['pending', 'pending_quality', 'pending_info'])
                                .then(({ data, error }) => {
                                    let ahead = '?';
                                    if (!error && data) {
                                        ahead = 0;
                                        const myRole = photo.profiles?.role || 'user';
                                        const isMePrivileged = (myRole === 'admin' || myRole === 'manager');
                                        const myTime = new Date(photo.created_at).getTime();
                                        data.forEach(p => {
                                            if (p.id === photo.id) return;
                                            const myQueue = (photo.status === 'pending' || photo.status === 'pending_quality') ? 'quality' : 'info';
                                            const pQueue = (p.status === 'pending' || p.status === 'pending_quality') ? 'quality' : 'info';
                                            if (myQueue !== pQueue) return;
                                            const pRole = p.profiles?.role || 'user';
                                            const pPrivileged = (pRole === 'admin' || pRole === 'manager');
                                            const pTime = new Date(p.created_at).getTime();
                                            if (isMePrivileged) {
                                                if (pPrivileged && pTime < myTime) ahead++;
                                            } else {
                                                if (pPrivileged) ahead++;
                                                else if (pTime < myTime) ahead++;
                                            }
                                        });
                                    }
                                    if (typeof app.feed.renderProgressTracker === 'function') {
                                        app.feed.renderProgressTracker(photo, ahead);
                                    }
                                });
                        } else {
                            if (typeof app.feed.renderProgressTracker === 'function') {
                                app.feed.renderProgressTracker(photo, 0);
                            }
                        }
                    } else {
                        const tracker = document.getElementById('photo-progress-tracker');
                        if (tracker) tracker.classList.add('hidden');
                    }
                    if (app.views._viewTimer) {
                        clearTimeout(app.views._viewTimer);
                        app.views._viewTimer = null;
                    }
                    const isLoggedIn = !!(app.user && app.user.id);
                    const isMyOwnPhoto = isLoggedIn && app.user.id === photo.uploader_id;
                    const isValidViewer = isLoggedIn && !isMyOwnPhoto && !isDenied && photo.status === 'approved';
                    const VIEW_COOLDOWN_MS = 30 * 60 * 1000; // 30 phút chống spam F5
                    const VIEW_STORE_KEY = 'vnb_viewed_photos_v1';
                    let shouldCountView = false;
                    if (isValidViewer) {
                        try {
                            const rawMap = JSON.parse(localStorage.getItem(VIEW_STORE_KEY) || '{}');
                            const nowTs = Date.now();
                            const viewKey = `${app.user.id}:${photoId}`;
                            const lastSeen = Number(rawMap[viewKey] || 0);
                            if (!lastSeen || (nowTs - lastSeen) >= VIEW_COOLDOWN_MS) {
                                shouldCountView = true;
                            }
                        } catch (e) {
                            shouldCountView = true;
                        }
                    }
                    const views = isDenied ? 0 : (photo.views || 0);
                    if (shouldCountView) {
                        const targetPid = String(photoId);
                        const targetUid = app.user.id;
                        app.views._viewTimer = setTimeout(() => {
                            app.views._viewTimer = null;
                            if (document.hidden || window.location.pathname !== `/photo/${targetPid}`) return;
                            if (!app.user || app.user.id !== targetUid) return;
                            try {
                                const nowTs = Date.now();
                                const rawMap = JSON.parse(localStorage.getItem(VIEW_STORE_KEY) || '{}');
                                // Dọn các mục hết hạn để tránh phình localStorage
                                const cleaned = {};
                                const keys = Object.keys(rawMap);
                                for (let i = 0; i < keys.length; i++) {
                                    if (nowTs - Number(rawMap[keys[i]] || 0) < VIEW_COOLDOWN_MS) {
                                        cleaned[keys[i]] = rawMap[keys[i]];
                                    }
                                }
                                const viewKey = `${targetUid}:${targetPid}`;
                                if (cleaned[viewKey]) return;
                                cleaned[viewKey] = nowTs;
                                localStorage.setItem(VIEW_STORE_KEY, JSON.stringify(cleaned));
                            } catch (e) {}
                            window.sb.rpc('record_photo_view', { target_photo_id: Number(targetPid) }).then(({ error }) => {
                                if (!error && window.location.pathname === `/photo/${targetPid}`) {
                                    const sv = document.getElementById('stat-views');
                                    if (sv) sv.innerText = ((photo.views || 0) + 1).toLocaleString('vi-VN');
                                }
                            });
                        }, 1500);
                    }
                    const pageDisplayOp = (snapshot.route_no || '').trim() === 'Dừng hoạt động' ? 'Dừng hoạt động' : (snapshot.operator || 'Đã bị xóa');
                    document.getElementById('detail-title').innerText = `${app.utils.displayPlate(photo.license_plate)} - ${pageDisplayOp}`;
                    const pageTitle = `${app.utils.displayPlate(photo.license_plate)} - ${pageDisplayOp} | VNBUSARCHIVE`;
                    const pageDesc = `Ảnh chụp chi tiết xe buýt/xe khách ${app.utils.formatPlateVariations(photo.license_plate)} thuộc đơn vị ${pageDisplayOp}, dòng xe ${snapshot.model}.`;
                    const pageImg = app.utils.getProxiedUrl(photo.url);
                    if (window.location.pathname === `/photo/${photoId}`) {
                        app.utils.updateMetaTags(pageTitle, pageDesc, pageImg);
                    }
                    document.getElementById('crumb-model').innerText = app.utils.displayPlate(photo.license_plate);
                    const proxyUrl = app.utils.getProxiedUrl(photo.url, `${app.utils.displayPlate(photo.license_plate)}.jpg`);
                    const wrapper2 = imgEl.closest('.img-wrapper');
                    const errBox2 = wrapper2 ? wrapper2.querySelector('.img-error') : null;
                    const spinner2 = wrapper2 ? wrapper2.querySelector('.img-spinner') : null;
                    if (photo.url === 'https://cdn.vnbusarchive.io.vn/file/daonguyenthanhnhan') {
                        imgEl.style.display = 'none';
                        if (spinner2) spinner2.style.display = 'none';
                        if (errBox2) {
                            errBox2.className = "img-error absolute inset-0 flex flex-col items-center justify-center p-6 text-center bg-secondary text-foreground z-10 select-none rounded-md";
                            errBox2.innerHTML = `
                                <i class="fa-solid fa-clock-rotate-left text-muted-foreground text-5xl mb-4"></i>
                                <p class="text-base text-foreground font-bold mb-2">Ảnh bị từ chối đã xóa sau 7 ngày</p>
                                <p class="text-sm text-foreground mb-4">Bạn sẽ không thể thực hiện kháng cáo. Bạn có thể xóa thông tin khỏi cơ sở dữ liệu bằng cách <a href="javascript:void(0)" onclick="app.photo.requestDelete()" class="font-bold underline hover:text-foreground cursor-pointer">Yêu cầu xóa ảnh</a>.</p>
                            `;
                            errBox2.classList.remove('hidden');
                        }
                    } else if (proxyUrl === 'SANDBOX_DELETED' || photo._isSandboxMissing) {
                        imgEl.style.display = 'none';
                        if (spinner2) spinner2.style.display = 'none';
                        if (errBox2) {
                            errBox2.className = "img-error absolute inset-0 flex flex-col items-center justify-center p-6 text-center bg-secondary text-foreground z-10 select-none rounded-md";
                            errBox2.innerHTML = `
                                <i class="fa-solid fa-clock-rotate-left text-muted-foreground text-5xl mb-4"></i>
                                <p class="text-base text-foreground font-bold mb-2">Ảnh không khả dụng (dữ liệu cũ).</p>
                                <p class="text-sm text-foreground mb-4">Bạn sẽ không thể kháng cáo hoặc làm hành động khác. Bạn có thể yêu cầu xóa cơ sở dữ liệu của ảnh này bằng nút "Yêu cầu xóa ảnh".</p>
                            `;
                            errBox2.classList.remove('hidden');
                        }
                    } else {
                        imgEl.style.display = 'block';
                        imgEl.style.opacity = '0';
                        if (errBox2) {
                            errBox2.className = "img-error absolute inset-0 hidden flex-col items-center justify-center p-6 text-center bg-card rounded-md";
                            errBox2.innerHTML = `
                                <i class="fa-solid fa-image-slash text-red-400 text-5xl mb-4"></i>
                                <p class="text-base text-foreground font-bold mb-2">Ảnh hiện không thể được tải</p>
                                <p class="text-sm text-foreground mb-2">Bạn có thể thử:</p>
                                <ul class="text-sm text-muted-foreground text-left list-disc pl-6 mb-4">
                                    <li>Báo cáo với bộ phận CSKH để kiểm tra</li>
                                    <li>Thử lại sau ít phút</li>
                                </ul>
                                <p class="text-xs text-muted-foreground">Bạn có thể truy cập vào <a href="https://www.vnbusarchive.io.vn/help/1519976872316764260" class="text-blue-600 hover:underline font-medium">đây</a> để tìm hiểu thêm và tham khảo các cách khắc phục. Xin cảm ơn sự thấu hiểu của bạn!</p>
                            `;
                            errBox2.classList.add('hidden');
                        }
                        if (spinner2) spinner2.style.display = 'flex';
                        imgEl.onload = () => {
                            if (wrapper2) wrapper2.classList.remove('min-h-[260px]');
                            app.utils.handleImgLoad(imgEl);
                        };
                        imgEl.onerror = () => {
                            if (wrapper2) wrapper2.classList.add('min-h-[260px]');
                            app.utils.handleImgError(imgEl);
                        };
                        imgEl.crossOrigin = "anonymous";
                        imgEl.src = proxyUrl;
                        imgEl.alt = `Hình ảnh xe buýt ${app.utils.displayPlate(photo.license_plate)} - ${snapshot.operator || 'Đã bị xóa'}`;
                        imgEl.title = "Nhấn vào ảnh để phóng to toàn màn hình";
                        imgEl.style.cursor = 'zoom-in';
                        imgEl.onclick = () => {
                            app.admin.openZoom(proxyUrl, true);
                        };
                    }
                    const uploaderDisplay = app.utils.formatProfileDisplay(photo.profiles);
                    const safeUploaderName = app.utils.cleanText(uploaderDisplay.username);
                    document.getElementById('detail-copyright').innerHTML = `Bản quyền &copy; <strong>${safeUploaderName}</strong>`;
                    app.edit.cancel();
                    const elInfoPlate = document.getElementById('info-plate');
                    const elInfoOperator = document.getElementById('info-operator');
                    if (elInfoOperator) {
                        elInfoOperator.disabled = false;
                        delete elInfoOperator.dataset.oldValue;
                    }
                    const elInfoRoute = document.getElementById('info-route');
                    const elInfoModel = document.getElementById('info-model');
                    const elInfoType = document.getElementById('info-type');
                    const elInfoLocation = document.getElementById('info-location');
                    
                    const elInfoNote = document.getElementById('info-note');
                    const elInfoDate = document.getElementById('info-date');
                    const elInfoCamera = document.getElementById('info-camera');
                    const elInfoExif = document.getElementById('info-exif-params');
                    document.querySelectorAll('#detail .cell-loading-dots').forEach(el => el.remove());
                    [elInfoPlate, elInfoDate, elInfoOperator, elInfoRoute, elInfoModel, elInfoLocation, elInfoCamera, elInfoExif].forEach(el => {
                        if (el) {
                            el.placeholder = '';
                            el.classList.remove('hidden');
                        }
                    });
                    if (elInfoPlate) elInfoPlate.value = photo.license_plate;
                    if (elInfoOperator) elInfoOperator.value = snapshot.operator || 'Đã bị xóa';
                    if (elInfoType) {
                        elInfoType.value = snapshot.type || 'bus';
                        const elInfoTypeDisplay = document.getElementById('info-type-display');
                        if (elInfoTypeDisplay) elInfoTypeDisplay.textContent = elInfoType.value === 'coach' ? 'Xe khách' : 'Xe buýt';
                    }
                    if (elInfoRoute) {
                        elInfoRoute.value = snapshot.route_no || 'Đã bị xóa';
                        let fullRoute = photo.borrowed_route;
                        if (!fullRoute && snapshot.route_no && (!app.route?.specialRoutes || !app.route.specialRoutes.includes(snapshot.route_no))) {
                            const provFromPlate = photo.license_plate ? app.utils.getProvinceFromPlate(photo.license_plate) : '';
                            if (provFromPlate && provFromPlate !== 'Không xác định' && provFromPlate !== 'Biển tạm') {
                                fullRoute = `${snapshot.route_no} - ${provFromPlate}`;
                            }
                        }
                        if (photo.borrowed_route) {
                            elInfoRoute.dataset.borrowed = photo.borrowed_route;
                        } else {
                            delete elInfoRoute.dataset.borrowed;
                        }
                        if (fullRoute) {
                            elInfoRoute.dataset.routeName = fullRoute;
                        } else {
                            delete elInfoRoute.dataset.routeName;
                        }
                    }
                    const lblDetailRoute = document.getElementById('lbl-detail-route');
                    if (lblDetailRoute) lblDetailRoute.innerText = snapshot.type === 'coach' ? 'Lộ trình' : 'Mã số tuyến';
                    if (elInfoRoute) app.utils.checkRouteStatus(elInfoRoute.value, 'info-operator', 'info-operator-row');
                    if (elInfoModel) elInfoModel.value = snapshot.model || 'Đã bị xóa';
                    if (elInfoLocation) {
                        elInfoLocation.value = photo.location || '---';
                    }
                    if (elInfoNote) {
                        elInfoNote.value = photo.note || '---';
                        const elInfoNoteDisplay = document.getElementById('info-note-display');
                        if (elInfoNoteDisplay) {
                            if (photo.note) {
                                elInfoNoteDisplay.innerHTML = app.utils.linkify(app.utils.escapeAttr(photo.note));
                            } else {
                                elInfoNoteDisplay.innerText = '---';
                            }
                        }
                        if (app.beta && app.beta.syncPhotoDetailNote) app.beta.syncPhotoDetailNote(photo.note || '');
                    }
                    const trInfoDate = document.getElementById('tr-info-date');
                    if (elInfoDate) {
                        if (photo.taken_at) {
                            elInfoDate.value = photo.taken_at.split('T')[0];
                            if (trInfoDate) trInfoDate.style.display = '';
                        } else {
                            elInfoDate.value = '';
                            if (trInfoDate) trInfoDate.style.display = 'none';
                        }
                    }
                    if (elInfoCamera) elInfoCamera.value = photo.camera_model || 'N/A';
                    if (elInfoExif) elInfoExif.value = photo.exif_params || 'N/A';
                    setTimeout(() => {
                        ['info-plate', 'info-operator', 'info-route', 'info-model', 'info-location', 'info-camera', 'info-exif-params'].forEach(id => {
                            const el = document.getElementById(id);
                            if (el && app.utils && app.utils.autoResizeTextarea) app.utils.autoResizeTextarea(el);
                        });
                    }, 0);
                    const statUploaderEl = document.getElementById('stat-uploader');
                    const historyPlate = v?.license_plate || photo.license_plate;
                    // Khởi chạy song song Lịch sử hoạt động + Bình luận ngay lập tức (không bị chặn bởi topUploaders & photo_likes)
                    if (window.location.pathname === `/photo/${photoId}`) {
                        app.views.loadHistory(historyPlate, v?.merged_into ?? null);
                        app.comments.init(photoId);
                    }
                    const topUploadersPromise = Object.keys(app.topUploaders).length === 0
                        ? app.utils.fetchTopUploaders().catch(() => {})
                        : Promise.resolve();
                    const likeCountPromise = isDenied
                        ? Promise.resolve({ count: 0 })
                        : window.sb.from('photo_likes').select('*', { count: 'exact', head: true }).eq('photo_id', photoId);
                    const myLikePromise = (app.user && !isDenied)
                        ? window.sb.from('photo_likes').select('user_id').eq('photo_id', photoId).eq('user_id', app.user.id).maybeSingle()
                        : Promise.resolve({ data: null });

                    const [, likeCountRes, myLikeRes] = await Promise.all([topUploadersPromise, likeCountPromise, myLikePromise]);
                    if (window.location.pathname !== `/photo/${photoId}`) return;

                    const badges = uploaderDisplay.isBanned ? '' : app.utils.getBadgesHTML(photo.profiles?.id, photo.profiles?.role, photo.profiles?.subroles, false, photo.profiles);
                    statUploaderEl.innerHTML = `<img loading="lazy" decoding="async" src="${uploaderDisplay.avatar}" onerror="this.onerror=null;this.src='${DEFAULT_AVATAR}';" class="w-5 h-5 rounded-full inline-block mr-1 object-cover align-middle"> ${safeUploaderName} ${badges}`;
                    statUploaderEl.onclick = () => app.views.loadUserProfile(uploaderDisplay.linkId);
                    document.getElementById('stat-date').innerText = new Date(photo.created_at).toLocaleDateString('vi-VN');
                    document.getElementById('stat-views').innerText = views;
                    const realLikeCount = isDenied ? 0 : (likeCountRes?.count || 0);
                    document.getElementById('stat-likes').innerText = realLikeCount;
                    const isLikedByMe = Boolean(myLikeRes?.data);
                    const likeBtn = document.getElementById('btn-like');
                    const deleteBtn = document.getElementById('btn-request-delete');
                    if (isLikedByMe || isDenied) {
                        likeBtn.classList.replace('bg-black', 'bg-gray-400');
                        likeBtn.innerHTML = isDenied ? 'Ảnh đã bị từ chối' : '<i class="fa-solid fa-check"></i> Đã thích';
                        likeBtn.disabled = isDenied;
                    } else {
                        likeBtn.classList.replace('bg-gray-400', 'bg-black');
                        likeBtn.innerHTML = '<i class="fa-regular fa-thumbs-up"></i> Thích ảnh này';
                        likeBtn.disabled = false;
                    }
                    const reapproveBtn = document.getElementById('btn-manager-reapprove');
                    deleteBtn.onclick = null;
                    deleteBtn.disabled = false;
                    deleteBtn.classList.add('hidden');
                    if (reapproveBtn) {
                        reapproveBtn.onclick = null;
                        reapproveBtn.disabled = false;
                        reapproveBtn.classList.add('hidden');
                    }
                    if (app.user && app.user.id === photo.uploader_id) {
                        deleteBtn.classList.remove('hidden');
                        deleteBtn.disabled = false;
                        if (proxyUrl === 'SANDBOX_DELETED' || photo._isSandboxMissing) {
                            deleteBtn.innerHTML = '<i class="fa-solid fa-trash-can mr-1"></i> Yêu cầu xóa ảnh';
                            deleteBtn.className = "w-full bg-card border border-border text-foreground py-2.5 text-sm font-bold rounded-md hover:bg-accent transition shadow-sm";
                        } else if (isPending || isDenied) {
                            deleteBtn.innerHTML = `<i class="fa-solid fa-trash-can mr-1"></i> Xóa ảnh ${isDenied ? '(Bị từ chối)' : '(Đang chờ duyệt)'}`;
                            deleteBtn.className = "w-full bg-card border border-border text-foreground py-2.5 text-sm font-bold rounded-md hover:bg-accent transition shadow-sm";
                        } else {
                            deleteBtn.innerHTML = '<i class="fa-solid fa-trash-can mr-1"></i> Yêu cầu xóa ảnh';
                            deleteBtn.className = "w-full bg-card border border-border text-foreground py-2.5 text-sm font-bold rounded-md hover:bg-accent transition shadow-sm";
                        }
                        deleteBtn.onclick = () => app.photo.requestDelete();
                    }
                    
                    const editBtn = document.getElementById('btn-manager-edit-photo');
                    if (editBtn) editBtn.classList.add('hidden');
                    
                    if (app.user && (app.role === 'manager' || app.role === 'admin') && !isDenied) {
                        if (editBtn) editBtn.classList.remove('hidden');
                        if (app.user.id !== photo.uploader_id && app.role === 'manager') {
                            deleteBtn.classList.remove('hidden');
                            deleteBtn.disabled = false;
                            deleteBtn.innerHTML = '<i class="fa-solid fa-radiation mr-1"></i> Quản lý: Xóa ảnh này';
                            deleteBtn.className = "w-full bg-red-600 border border-red-600 text-white py-2.5 text-sm font-bold rounded-md hover:bg-red-700 transition shadow-sm";
                            deleteBtn.onclick = () => {
                                app.denyFilterTab = null;
                                app.denyIsDoc = Boolean(photo?.is_documentary);
                                app.ui.showDenyPrompt("QUẢN LÝ - Xóa ảnh này", async (reason) => {
                                    try {
                                        const originalBtnText = deleteBtn.innerHTML;
                                        deleteBtn.innerHTML = '<span class="tracker-dots tracker-dots-sm mr-1" aria-hidden="true"><span></span><span></span><span></span></span> Đang xử lý...';
                                        deleteBtn.disabled = true;
                                        const res = await app.utils.authFetch('/api/admin/action', {
                                            method: 'POST',
                                            headers: { 'Content-Type': 'application/json' },
                                            body: JSON.stringify({
                                                action: 'deny',
                                                photoId: photo.id,
                                                reason: reason,
                                                plate: photo.license_plate
                                            })
                                        });
                                        if (!res.ok) {
                                            let errText = 'Lỗi server (' + res.status + ')';
                                            try {
                                                const rawText = await res.text();
                                                const json = JSON.parse(rawText);
                                                if (json && json.error) errText = json.error;
                                                else errText = rawText;
                                            } catch (e) {}
                                            throw new Error(errText);
                                        }
                                        app.toast.show('success', 'Đã xử lý', 'Ảnh đã bị từ chối và bắt đầu đếm ngược 7 ngày trước khi bị xóa vĩnh viễn.');
                                        deleteBtn.disabled = false;
                                        deleteBtn.innerHTML = '<i class="fa-solid fa-radiation mr-1"></i> Quản lý: Xóa ảnh này';
                                        if (typeof app.ui.closeModal === 'function') app.ui.closeModal('photo-detail-modal');
                                        app.views.loadHome();
                                    } catch (e) {
                                        app.ui.showAlert("Lỗi: " + e.message);
                                        deleteBtn.innerHTML = '<i class="fa-solid fa-radiation mr-1"></i> Quản lý: Xóa ảnh này';
                                        deleteBtn.disabled = false;
                                    }
                                });
                            };
                        }
                    }
                    if (app.user && app.role === 'manager' && isDenied) {
                        if (reapproveBtn) {
                            reapproveBtn.innerHTML = '<i class="fa-solid fa-rotate-left mr-1"></i> Quản lý: Duyệt lại ảnh này';
                            reapproveBtn.classList.remove('hidden');
                            reapproveBtn.disabled = false;
                            reapproveBtn.onclick = () => {
                                app.ui.showPrompt("Nhập ghi chú cho việc duyệt lại / đẩy ảnh lên CDN (Tùy chọn):", "", async (reason) => {
                                    try {
                                        const originalText = reapproveBtn.innerHTML;
                                        reapproveBtn.innerHTML = '<span class="tracker-dots tracker-dots-sm mr-1" aria-hidden="true"><span></span><span></span><span></span></span> Đang tải lên CDN...';
                                        reapproveBtn.disabled = true;
                                        const res = await app.utils.authFetch('/api/admin/action', {
                                            method: 'POST',
                                            headers: { 'Content-Type': 'application/json' },
                                            body: JSON.stringify({
                                                action: 'approve',
                                                photoId: photo.id,
                                                plate: photo.license_plate,
                                                op: photo.operator || '',
                                                type: photo.type || 'bus',
                                                route: photo.route_no || '',
                                                model: photo.vehicles?.model || photo.model || '',
                                                location: photo.location || '',
                                                note: photo.note || '',

                                            })
                                        });
                                        if (!res.ok) {
                                            let errText = 'Lỗi server (' + res.status + ')';
                                            try {
                                                const rawText = await res.text();
                                                const json = JSON.parse(rawText);
                                                if (json && json.error) errText = json.error;
                                                else errText = rawText.replace(/<[^>]*>?/gm, '').trim().slice(0, 200);
                                            } catch (e) {}
                                            throw new Error(errText);
                                        }
                                        app.admin.logAction('manager_reapprove', photo.id, { plate: photo.license_plate, reason: reason });
                                        app.toast.show('success', 'Đã duyệt & đẩy lên CDN', 'Ảnh đã được đẩy thành công lên máy chủ CDN thực và hiển thị trên hệ thống.');
                                        reapproveBtn.disabled = false;
                                        reapproveBtn.innerHTML = isDenied ? '<i class="fa-solid fa-rotate-left mr-1"></i> Quản lý: Duyệt lại ảnh này' : '<i class="fa-solid fa-cloud-arrow-up mr-1"></i> Quản lý: Đẩy ảnh này lên CDN';
                                        app.views.loadDetail(photo.id);
                                    } catch (e) {
                                        app.ui.showAlert("Lỗi: " + e.message);
                                        reapproveBtn.innerHTML = isDenied ? '<i class="fa-solid fa-rotate-left mr-1"></i> Quản lý: Duyệt lại ảnh này' : '<i class="fa-solid fa-cloud-arrow-up mr-1"></i> Quản lý: Đẩy ảnh này lên CDN';
                                        reapproveBtn.disabled = false;
                                    }
                                });
                            };
                        }
                    }
                    if (window.location.pathname !== `/photo/${photoId}`) return;
                    const fbSection = document.getElementById('fb-comments-section');
                    if (fbCommentsWrapper) {
                        if (photo.status === 'approved') {
                            if (fbSection) fbSection.classList.remove('hidden');
                            const currentUrl = window.location.origin + '/photo/' + photoId;
                            fbCommentsWrapper.innerHTML = '<div class="fb-comments" data-href="' + currentUrl + '" data-width="100%" data-numposts="5"></div>';
                            const tryRenderFB = () => {
                                if (window.FB) window.FB.XFBML.parse(fbCommentsWrapper);
                                else setTimeout(tryRenderFB, 300);
                            };
                            tryRenderFB();
                        } else {
                            if (fbSection) fbSection.classList.add('hidden');
                            fbCommentsWrapper.innerHTML = '';
                        }
                    }
                    app.loadingBar.finish();
                },

                renderHistoryRows: (rows, fallbackPlate = '', hasMoreForGuest = false) => {
                    if (!rows || rows.length === 0) {
                        return '<tr><td colspan="4" class="text-center py-4 text-muted-foreground">Chưa có lịch sử hoạt động.</td></tr>';
                    }
                    const formatRow = (h, isLatest) => {
                        let displayPlate = h.plate || h.license_plate || fallbackPlate;
                        let displayNote = h.note || '';
                        const match = displayNote.match(/BKS cũ:\s*([A-Z0-9.-]+)/i);
                        if (match) {
                            displayPlate = match[1];
                            displayNote = displayNote.replace(match[0], '').trim();
                        }
                        displayNote = displayNote.replace(/^[-,]\s*/, '').trim();
                        const safePlate = app.utils.cleanText(displayPlate);
                        let safeOp = app.utils.cleanText(h.operator);
                        if ((h.route || '').trim() === 'Dừng hoạt động') safeOp = '';
                        const rawRoute = (h.route || '').trim();
                        const specialList = (app.route && Array.isArray(app.route.specialRoutes)) ? app.route.specialRoutes : ['Dừng hoạt động'];
                        const baseRouteNo = rawRoute.includes(' - ') ? rawRoute.split(' - ')[0].trim() : rawRoute;
                        const routeProvPart = rawRoute.includes(' - ') ? rawRoute.split(' - ').slice(1).join(' - ').trim() : '';
                        const plateProvForDisplay = (displayPlate && app.utils && app.utils.getProvinceFromPlate) ? app.utils.getProvinceFromPlate(displayPlate) : '';
                        // Không bao giờ hiển thị đuôi "- Tỉnh/TP" cho xe buýt (kể cả xe mượn khác tỉnh); chỉ giữ ngầm để tạo link phân biệt
                        const provList = (app.utils && Array.isArray(app.utils.PROVINCE_LIST)) ? app.utils.PROVINCE_LIST : [];
                        const isProvSuffix = Boolean(routeProvPart && (provList.length === 0 || provList.some(p => p.toLowerCase() === routeProvPart.toLowerCase())));
                        const cleanDisplayRoute = (isProvSuffix && baseRouteNo) ? baseRouteNo : (rawRoute || '-');
                        const safeRoute = app.utils.cleanText(cleanDisplayRoute);
                        const canLinkRoute = Boolean(
                            rawRoute &&
                            rawRoute !== '-' &&
                            rawRoute !== '---' &&
                            rawRoute.toLowerCase() !== 'đang cập nhật' &&
                            rawRoute.toLowerCase() !== 'không rõ' &&
                            !specialList.includes(rawRoute) &&
                            !specialList.includes(baseRouteNo)
                        );
                        let routeHtml = safeRoute;
                        if (canLinkRoute) {
                            let rNo = baseRouteNo;
                            let rProv = routeProvPart;
                            if (!rProv && plateProvForDisplay && plateProvForDisplay !== 'Không xác định' && plateProvForDisplay !== 'Biển tạm') {
                                rProv = plateProvForDisplay;
                            }
                            const routeUrl = rProv
                                ? `/route/${encodeURIComponent(rProv)}/${encodeURIComponent(rNo)}`
                                : `/route/${encodeURIComponent(rNo)}`;
                            routeHtml = `<a href="${routeUrl}" class="font-bold text-foreground hover:underline transition-colors">${safeRoute}</a>`;
                        }
                        const safeNote = app.utils.cleanText(displayNote);
                        const textCheck = `${h.operator || ''} ${h.route || ''} ${h.note || ''}`.toLowerCase();
                        const isStopped = textCheck.includes('dừng hoạt động') || textCheck.includes('ngừng hoạt động') || textCheck.includes('thanh lý') || textCheck.includes('thu hồi');
                        const barColor = !isLatest ? '#9ca3af' : (isStopped ? '#ef4444' : '#22c55e');
                        return { safePlate, safeOp, safeRoute, routeHtml, safeNote, barColor };
                    };
                    const isGuestLimited = !app.user && (rows.length >= 4 || (rows.length === 3 && hasMoreForGuest));
                    const visibleRows = isGuestLimited ? rows.slice(-3) : rows;
                    let html = '';
                    if (isGuestLimited) {
                        const d = formatRow(rows[rows.length - 1], false);
                        html += `
                            <tr class="history-guest-blur-row" style="filter: blur(4px); opacity: 0.75; user-select: none; pointer-events: none;">
                                <td class="font-bold border-r border-border" style="border-left: 4px solid #9ca3af !important;">${d.safePlate}</td>
                                <td class="border-r border-border">${d.safeOp}</td>
                                <td class="border-r border-border">${d.safeRoute}</td>
                                <td class="text-xs text-muted-foreground whitespace-pre-wrap break-words">${app.utils.linkify(d.safeNote)}</td>
                            </tr>
                        `;
                    }
                    html += visibleRows.map((h, idx) => {
                        const r = formatRow(h, idx === visibleRows.length - 1);
                        return `
                            <tr>
                                <td class="font-bold border-r border-border" style="border-left: 4px solid ${r.barColor} !important;">${r.safePlate}</td>
                                <td class="border-r border-border">${r.safeOp}</td>
                                <td class="border-r border-border">${r.routeHtml}</td>
                                <td class="text-xs text-muted-foreground whitespace-pre-wrap break-words">${app.utils.linkify(r.safeNote)}</td>
                            </tr>
                        `;
                    }).join('');
                    return html;
                },
                attachHistoryGuestOverlay: (wrapperEl) => {
                    if (!wrapperEl || !wrapperEl.parentElement) return;
                    const host = wrapperEl.parentElement;
                    if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
                    host.querySelectorAll('.history-guest-overlay').forEach(el => el.remove());
                    const blurRow = wrapperEl.querySelector('tr.history-guest-blur-row');
                    if (!blurRow) return;
                    const thead = wrapperEl.querySelector('table.history-table thead');
                    const overlay = document.createElement('div');
                    overlay.className = 'history-guest-overlay text-xs font-semibold text-foreground leading-snug';
                    overlay.style.cssText = 'position: absolute; left: 0; right: 0; display: flex; align-items: center; justify-content: center; padding: 6px 14px; text-align: center; z-index: 5;';
                    overlay.innerHTML = `<span><a href="/auth" onclick="event.preventDefault(); app.utils.navigate('/auth');" class="underline font-bold">Đăng nhập</a> hoặc <a href="/auth" onclick="event.preventDefault(); app.utils.navigate('/auth');" class="underline font-bold">đăng ký</a> để xem toàn bộ thông tin nhé! <a href="https://www.vnbusarchive.io.vn/help/1576971938662842489" onclick="event.preventDefault(); app.utils.navigate('/help/1576971938662842489');" class="underline font-bold">Ủa tại sao??</a></span>`;
                    const syncPos = () => {
                        if (!blurRow.isConnected) return;
                        const topPx = thead ? thead.offsetHeight : 0;
                        const rowH = blurRow.offsetHeight || 48;
                        overlay.style.top = `${topPx}px`;
                        overlay.style.height = `${rowH}px`;
                    };
                    host.appendChild(overlay);
                    syncPos();
                    requestAnimationFrame(syncPos);
                    if (typeof ResizeObserver !== 'undefined') {
                        const ro = new ResizeObserver(syncPos);
                        if (thead) ro.observe(thead);
                        ro.observe(blurRow);
                    }
                },
                loadHistory: async (plate, knownMergedInto = undefined) => {
                    const btnEditHist = document.getElementById('btn-edit-history');
                    if (btnEditHist) btnEditHist.disabled = true;
                    const editUi = document.getElementById('history-edit-ui');
                    if(editUi) editUi.classList.add('hidden');
                    const tbody = document.getElementById('history-list');
                    const lockedMsg = document.getElementById('history-locked-message');
                    const tableContainer = document.getElementById('history-table-container');
                    const btnContainer = document.getElementById('btn-edit-history-container');
                    if(tbody) tbody.innerHTML = '<tr><td colspan="4" class="text-center py-2"><span class="tracker-dots tracker-dots-sm text-muted-foreground" aria-hidden="true"><span></span><span></span><span></span></span> Đang tải...</td></tr>';

                    let historyPlate = plate;
                    let prefetchedHistory = null;
                    const safePlate = String(plate || '').replace(/[",()]/g, '');

                    try {
                        if (knownMergedInto && knownMergedInto !== plate) {
                            historyPlate = knownMergedInto;
                        } else if (knownMergedInto === undefined) {
                            // Gọi song song vehicles.merged_into + vehicle_history trong 1 lượt duy nhất
                            const [vMetaRes, histRes] = await Promise.all([
                                window.sb.from('vehicles').select('merged_into').eq('license_plate', plate).maybeSingle(),
                                window.sb.from('vehicle_history')
                                    .select('id, license_plate, plate, operator, route, note, effective_date, display_order')
                                    .or(`license_plate.eq.${safePlate},plate.eq.${safePlate}`)
                            ]);
                            const vMeta = vMetaRes?.data;
                            if (vMeta && vMeta.merged_into && vMeta.merged_into !== plate) {
                                historyPlate = vMeta.merged_into;
                            } else {
                                const rows = histRes?.data || [];
                                const linked = rows.find(h => h.plate === plate && h.license_plate && h.license_plate !== plate);
                                if (linked) {
                                    historyPlate = linked.license_plate;
                                } else {
                                    prefetchedHistory = rows.filter(h => h.license_plate === plate);
                                }
                            }
                        } else {
                            // Đã biết vehicles.merged_into là null từ query photos -> chỉ cần 1 query vehicle_history duy nhất
                            const { data: rows } = await window.sb.from('vehicle_history')
                                .select('id, license_plate, plate, operator, route, note, effective_date, display_order')
                                .or(`license_plate.eq.${safePlate},plate.eq.${safePlate}`);
                            const list = rows || [];
                            const linked = list.find(h => h.plate === plate && h.license_plate && h.license_plate !== plate);
                            if (linked) {
                                historyPlate = linked.license_plate;
                            } else {
                                prefetchedHistory = list.filter(h => h.license_plate === plate);
                            }
                        }
                    } catch (e) {}

                    let isLocked = false;
                    if (tbody && app.currentPhoto && app.currentPhoto.status.startsWith('pending')) {
                        let platesToCheck = [plate, historyPlate];
                        try {
                            const [mergedRes, histPlatesRes] = await Promise.all([
                                window.sb.from('vehicles').select('license_plate').eq('merged_into', historyPlate),
                                prefetchedHistory
                                    ? Promise.resolve({ data: prefetchedHistory })
                                    : window.sb.from('vehicle_history').select('plate').eq('license_plate', historyPlate)
                            ]);
                            if (mergedRes.data) platesToCheck.push(...mergedRes.data.map(v => v.license_plate));
                            if (histPlatesRes.data) platesToCheck.push(...histPlatesRes.data.map(h => h.plate));
                        } catch (e) {}
                        const { count } = await window.sb
                            .from('photos')
                            .select('id', { count: 'exact', head: true })
                            .in('license_plate', [...new Set(platesToCheck.filter(Boolean))])
                            .eq('status', 'approved');
                        isLocked = (count || 0) === 0;
                    }
                    if (app.currentPlate !== plate) return;
                    if (isLocked) {
                        if (tableContainer) tableContainer.classList.add('hidden');
                        if (btnContainer) btnContainer.classList.add('hidden');
                        if (editUi) editUi.classList.add('hidden');
                        if (tbody) tbody.innerHTML = '';
                        if (lockedMsg) {
                            lockedMsg.innerText = "Á đù nhưng bạn chỉ có thể xem và chỉnh sửa lịch sử sau khi ảnh bạn được duyệt hoặc xe có ít nhất một ảnh được duyệt, quay lại sau nhé ;)";
                            lockedMsg.classList.remove('hidden');
                        }
                        return;
                    }
                    if (lockedMsg) { lockedMsg.classList.add('hidden'); lockedMsg.innerText = ''; }
                    if (tableContainer) tableContainer.classList.remove('hidden');
                    if (btnContainer) btnContainer.classList.remove('hidden');
                    let history = prefetchedHistory;
                    if (!history) {
                        const res = await window.sb
                            .from('vehicle_history')
                            .select('id, license_plate, plate, operator, route, note, effective_date, display_order')
                            .eq('license_plate', historyPlate);
                        history = res.data;
                    }
                    if (app.currentPlate !== plate) return;
                    let parsedHistory = (history || []).map(h => {
                        if (!h.effective_date && h.note) {
                            const dateMatch = h.note.match(/Từ ngày:\s*(\d{1,2}\/\d{1,2}\/\d{4})/i);
                            if (dateMatch) {
                                const parts = dateMatch[1].split('/');
                                h.effective_date = `${parts[2]}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`;
                                h.note = h.note.replace(dateMatch[0], '').trim();
                            }
                        }
                        return h;
                    }).sort((a, b) => new Date(a.effective_date || '1970-01-01') - new Date(b.effective_date || '1970-01-01'));
                    app.vehicle.currentHistoryData = parsedHistory;
                    let hasMoreForGuest = false;
                    if (!app.user && parsedHistory.length === 3) {
                        try {
                            const { data: hasMore } = await window.sb.rpc('has_more_vehicle_history', { p_plates: [historyPlate] });
                            hasMoreForGuest = !!hasMore;
                        } catch (e) {}
                    }
                    if(!tbody) return; 
                    tbody.innerHTML = app.views.renderHistoryRows(parsedHistory, plate, hasMoreForGuest);
                    if (tableContainer) app.views.attachHistoryGuestOverlay(tableContainer.querySelector('.history-table-wrapper'));
                    if (document.getElementById('hist-new-plate')) document.getElementById('hist-new-plate').value = plate;
                    if (btnEditHist) btnEditHist.disabled = false;
                },
                loadContact: () => {
                    const currentPath = window.location.pathname || '';
                    if (currentPath !== '/contact') {
                        if (app.contact) {
                            const photoMatch = currentPath.match(/^\/photo\/(\d+)/i);
                            const userMatch = currentPath.match(/^\/user\/([^\/?#]+)/i);
                            const buildUrl = (p) => app.utils?.getShortUrl
                                ? app.utils.getShortUrl(p)
                                : `https://www.vnbusarchive.io.vn${p}`;
                            if (photoMatch) {
                                app.contact._sourceContext = {
                                    type: 'photo',
                                    id: photoMatch[1],
                                    url: buildUrl('/photo/' + photoMatch[1]),
                                    ts: Date.now()
                                };
                            } else if (userMatch) {
                                app.contact._sourceContext = {
                                    type: 'user',
                                    id: decodeURIComponent(userMatch[1]),
                                    url: buildUrl('/user/' + userMatch[1]),
                                    ts: Date.now()
                                };
                            } else {
                                app.contact._sourceContext = null;
                            }
                        }
                        app.utils.navigate('/contact');
                        return;
                    }
                    if (app.contact && app.contact._sourceContext && (Date.now() - (app.contact._sourceContext.ts || 0) > 5000)) {
                        app.contact._sourceContext = null;
                    }
                    document.title = 'Liên hệ hỗ trợ | VNBUSARCHIVE';
                    app.views.switch('contact', false);
                    app.loadingBar.finish();
                },
                loadVehiclePage: async (plate, forceRefresh = false) => {
                    const decodedPath = decodeURIComponent(window.location.pathname);
                    if (decodedPath !== `/vehicle/${encodeURIComponent(plate)}`) {
                        app.utils.navigate(`/vehicle/${encodeURIComponent(plate)}`);
                        return;
                    }
                    app.views.switch('vehicle', false);
                    if (app.vehicle._renderedPlate === plate && document.getElementById('vehicle').innerHTML.includes('history-table') && !forceRefresh) {
                        app.loadingBar.finish();
                        return;
                    }
                    app.vehicle._renderedPlate = null; 
                    const container = document.getElementById('vehicle');
                    container.innerHTML = '<div class="text-center py-20"><span class="tracker-dots text-muted-foreground" aria-hidden="true"><span></span><span></span><span></span></span></div>';
                    try {
                        app.vehicle.currentPage = 1;
                        const vehSize = app.vehicle.VEHICLE_PAGE_SIZE || 12;
                        const [vehicleRes, historyRes, mergedFromRes] = await Promise.all([
                            window.sb.from('vehicles').select('license_plate, model, note, merged_into').eq('license_plate', plate).maybeSingle(),
                            window.sb.from('vehicle_history').select('id, license_plate, plate, operator, route, note, effective_date, display_order').eq('license_plate', plate).order('display_order', { ascending: true }),
                            window.sb.from('vehicles').select('license_plate').eq('merged_into', plate),
                            Object.keys(app.topUploaders).length === 0 ? app.utils.fetchTopUploaders().catch(() => {}) : Promise.resolve()
                        ]);
                        if (vehicleRes.data && vehicleRes.data.merged_into && vehicleRes.data.merged_into !== plate) {
                            return app.views.loadVehiclePage(vehicleRes.data.merged_into, forceRefresh);
                        }
                        let effectiveHistory = historyRes.data || [];
                        const mergedPlates = (mergedFromRes.data || []).map(v => v.license_plate).filter(Boolean);
                        if (effectiveHistory.length === 0 && mergedPlates.length > 0) {
                            const { data: oldHist } = await window.sb.from('vehicle_history')
                                .select('id, license_plate, plate, operator, route, note, effective_date, display_order')
                                .in('license_plate', mergedPlates)
                                .order('display_order', { ascending: true });
                            if (oldHist && oldHist.length > 0) effectiveHistory = oldHist;
                        }
                        if (effectiveHistory.length === 0 && mergedPlates.length === 0) {
                            const { data: linkedRow } = await window.sb.from('vehicle_history').select('license_plate').eq('plate', plate).limit(1).maybeSingle();
                            if (linkedRow && linkedRow.license_plate && linkedRow.license_plate !== plate) {
                                return app.views.loadVehiclePage(linkedRow.license_plate, forceRefresh);
                            }
                        }
                        const historyPlates = effectiveHistory.map(h => h.plate).filter(Boolean);
                        const allPlatesToFetch = [...new Set([plate, ...historyPlates, ...mergedPlates])];
                        let pQuery = window.sb.from('photos').select(`id, url, license_plate, operator, type, route_no, taken_at, created_at, location, borrowed_route, profiles!inner(id, username, avatar_url, role, subroles, ban_status, reputation_score, created_at), vehicles(model)`)
                                .in('license_plate', allPlatesToFetch)
                                .eq('status', 'approved')
                                .filter('profiles.ban_status->>banned', 'neq', 'true');
                        pQuery = app.preference.applyFilter(pQuery);
                        const guestHistPromise = (!app.user && effectiveHistory.length === 3)
                            ? window.sb.rpc('has_more_vehicle_history', { p_plates: [...new Set([plate, ...mergedPlates])] }).then(r => !!r.data).catch(() => false)
                            : Promise.resolve(false);
                        const [allPhotosRes, hasMoreForGuestVeh] = await Promise.all([pQuery, guestHistPromise]); 
                    if (window.location.pathname !== `/vehicle/${encodeURIComponent(plate)}`) return;
                        let allPhotos = allPhotosRes.data || [];
                        allPhotos.sort((a, b) => {
                            if (!a.taken_at && !b.taken_at) {
                                return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
                            }
                            if (!a.taken_at) return 1;
                            if (!b.taken_at) return -1;
                            return new Date(b.taken_at).getTime() - new Date(a.taken_at).getTime();
                        });
                        let vehicle = vehicleRes.data;
                        if (!vehicle) {
                            if (allPhotos.length === 0 && effectiveHistory.length === 0 && mergedPlates.length === 0) {
                                app.ui.showAlert("Không tìm thấy thông tin cho xe này.", () => app.views.loadHome());
                                return;
                            }
                            const topP = allPhotos[0];
                            const fallbackModel = allPhotos.find(p => p.vehicles?.model)?.vehicles?.model || null;
                            vehicle = {
                                license_plate: plate,
                                model: fallbackModel,
                                operator: topP.operator || null,
                                note: null
                            };
                        }
                        if (allPhotos.length === 0) {
                            app.ui.showAlert("Hồ sơ ẩn: Xe này chưa có ảnh nào được duyệt trên hệ thống.", () => app.views.loadHome());
                            return;
                        }
                        const pageTitle = `Hồ sơ xe ${vehicle.license_plate} | VNBUSARCHIVE`;
                        app.vehiclePhotosCache = allPhotos;
                        app.vehicle.totalCount = allPhotos.length;
                        app.vehicle.totalPages = Math.ceil(app.vehicle.totalCount / vehSize);
                        const firstPagePhotos = allPhotos.slice(0, vehSize);
                        let topPhoto = null;
                        if (allPhotos.length > 0) {
                            topPhoto = allPhotos.find(p => (p.location || '').trim().toLowerCase() !== 'chụp trong xe') || allPhotos[0];
                        }
                        const isCoach = topPhoto && topPhoto.type === 'coach';
                        const topUploader = topPhoto ? app.utils.formatProfileDisplay(topPhoto.profiles) : null;
                        const topUploaderBadges = (topPhoto && topUploader && !topUploader.isBanned)
                            ? app.utils.getBadgesHTML(topPhoto.profiles?.id, topPhoto.profiles?.role, topPhoto.profiles?.subroles, false, topPhoto.profiles)
                            : '';
                        let rawHistory = effectiveHistory;
                        let historyData = rawHistory.map(h => {
                            if (!h.effective_date && h.note) {
                                const dateMatch = h.note.match(/Từ ngày:\s*(\d{1,2}\/\d{1,2}\/\d{4})/i);
                                if (dateMatch) {
                                    const parts = dateMatch[1].split('/');
                                    h.effective_date = `${parts[2]}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`;
                                    h.note = h.note.replace(dateMatch[0], '').trim();
                                }
                            }
                            return h;
                        }).sort((a, b) => new Date(a.effective_date || '1970-01-01') - new Date(b.effective_date || '1970-01-01'));
                        const specialRoutes = ['Dừng hoạt động', 'Ngoài giờ hoạt động', 'Chưa hoạt động'];
                        let currentRouteClientSide = '';
let currentOpClientSide = '';
let currentRouteProvName = null;
                        if (allPhotos.length > 0) {
                            const latestPhoto = allPhotos[0];
                            currentOpClientSide = latestPhoto.operator || '';
                            const r = (latestPhoto.route_no || '').trim();
                            if (r && !specialRoutes.includes(r)) {
                                currentRouteClientSide = r;
                                if (latestPhoto.borrowed_route) { const parts = latestPhoto.borrowed_route.split(' - '); if (parts.length > 1) currentRouteProvName = parts[1].trim(); }
                            } else if (r === 'Ngoài giờ hoạt động') {
                                const validPhotos = allPhotos.filter(p => p.route_no && !specialRoutes.includes(p.route_no));
                                if (validPhotos.length > 0) {
                                    const latestValid = validPhotos[0];
                                    currentRouteClientSide = (latestValid.route_no || '').trim();
                                    currentOpClientSide = latestValid.operator || '';
                                    if (latestValid.borrowed_route) { const parts = latestValid.borrowed_route.split(' - '); if (parts.length > 1) currentRouteProvName = parts[1].trim(); }
                                }
                            } else if (r === 'Dừng hoạt động' || r === 'Chưa hoạt động') {
                                currentRouteClientSide = r;
                            }
                        }
                        if (historyData.length > 0) {
                            const latestHist = historyData[historyData.length - 1];
                            const histRoute = (latestHist.route || '').trim();
                            if (histRoute && histRoute !== '-' && histRoute !== '---') {
                                if (histRoute.includes(' - ')) {
                                    const parts = histRoute.split(' - ');
                                    currentRouteClientSide = parts[0].trim();
                                    if (parts.length > 1) currentRouteProvName = parts.slice(1).join(' - ').trim();
                                } else {
                                    currentRouteClientSide = histRoute;
                                }
                            }
                            const histOp = (latestHist.operator || '').trim();
                            if (histOp && histOp !== '-' && histOp !== '---') {
                                currentOpClientSide = histOp;
                            }
                        }
                        const baseDescClient = `Lịch sử hoạt động và thư viện ảnh của xe ${vehicle.model ? vehicle.model + ' ' : ''}biển kiểm soát ${app.utils.formatPlateVariations(vehicle.license_plate)}`;
                        const tailPartsClient = [];
                        if (currentOpClientSide) tailPartsClient.push(currentOpClientSide);
                        if (currentRouteClientSide && currentRouteClientSide !== '---') tailPartsClient.push(`Tuyến ${currentRouteClientSide}`);
                        const pageDesc = tailPartsClient.length > 0 ? `${baseDescClient} - ${tailPartsClient.join(' - ')}.` : `${baseDescClient}.`;
                        app.utils.updateMetaTags(pageTitle, pageDesc, topPhoto ? app.utils.getProxiedUrl(topPhoto.url) : '');
                        let vehPrefix = '';
                        const vehProvName = currentRouteProvName || app.utils.getProvinceFromPlate(vehicle.license_plate);
                        if (vehProvName && app.utils.provinceData && app.utils.provinceData.length) {
                            const pData = app.utils.provinceData.find(p => p.ten === vehProvName);
                            if (pData && pData.ky_hieu) {
                                vehPrefix = Array.isArray(pData.ky_hieu) ? String(pData.ky_hieu[0]).trim() : String(pData.ky_hieu).split(',')[0].trim();
                            }
                        }
                        app.currentPlate = vehicle.license_plate;
                        app.currentVehicle = vehicle;
                        app.vehicle.currentHistoryData = historyData;
                        let historyHTML = '<div class="p-3 text-xs text-muted-foreground">Chưa có lịch sử hoạt động.</div>';
                        if (historyData.length > 0) {
                            historyHTML = `
                                <div class="relative">
                                    <div class="history-table-wrapper">
                                        <table class="history-table" style="margin-bottom: 0 !important;">
                                            <thead><tr>
                                                <th class="border-r border-border" style="border-left: 4px solid #f4f4f5;">BKS</th>
                                                <th class="border-r border-border">Đơn vị</th>
                                                <th class="border-r border-border">Tuyến</th>
                                                <th>Ghi chú</th>
                                            </tr></thead>
                                            <tbody>
                                                ${app.views.renderHistoryRows(historyData, vehicle.license_plate, hasMoreForGuestVeh)}
                                            </tbody>
                                        </table>
                                    </div>
                                </div>`;
                        }
                        const editHistoryUI = `
                            <div id="veh-history-edit-ui" class="hidden mt-3 bg-card p-3 border border-border rounded-lg">
                                <div class="flex justify-between items-center mb-3">
                                    <h4 class="font-bold text-sm text-foreground">Sửa trực tiếp danh sách</h4>
                                    <span class="text-[10px] font-bold text-foreground bg-secondary px-2 py-1 rounded">Tự động sắp xếp</span>
                                </div>
                                <div id="veh-sortable-history" class="space-y-2 mb-4"></div>
                                <h4 class="font-bold text-xs text-foreground mt-4 mb-2">Thêm mốc lịch sử mới</h4>
                                <div class="flex flex-col gap-2 bg-card p-3 border border-border rounded-md text-xs">
                                    <div class="flex flex-col sm:flex-row gap-2 items-stretch sm:items-center">
                                        <div class="flex flex-col sm:flex-1 min-w-0">
                                            <span class="sm:hidden font-bold text-muted-foreground mb-1">Biển số</span>
                                            <input type="text" id="veh-hist-new-plate" placeholder="Biển số" class="hist-input" oninput="app.utils.formatPlateInput(this)">
                                        </div>
                                        <div class="flex flex-col sm:flex-1 min-w-0">
                                            <span class="sm:hidden font-bold text-muted-foreground mb-1">Ngày áp dụng</span>
                                            <input type="text" id="veh-hist-new-date" placeholder="DD/MM/YYYY" maxlength="10" oninput="app.utils.formatDateInput(this)" class="hist-input text-center font-mono w-full sm:w-28" title="Ngày áp dụng">
                                        </div>
                                        <div class="flex flex-col sm:flex-1 min-w-0" id="veh-hist-new-op-wrapper">
                                            <span class="sm:hidden font-bold text-muted-foreground mb-1">Đơn vị</span>
                                            <div class="relative w-full h-full">
                                                <input type="text" id="veh-hist-new-op" placeholder="Đơn vị" class="hist-input w-full" autocomplete="off" oninput="app.utils.formatNoPunctuation(this); app.utils.triggerSuggestion('veh-hist-new-op', 'veh-sug-hist-new-op', this.value, 'operator')">
                                                <div id="veh-sug-hist-new-op" class="suggestion-box"></div>
                                            </div>
                                        </div>
                                        <div class="flex flex-col sm:flex-1 min-w-0">
                                            <span class="sm:hidden font-bold text-muted-foreground mb-1">Tuyến</span>
                                            <input type="text" id="veh-hist-new-route" readonly placeholder="Chọn tuyến" onfocus="this.blur()" class="hist-input cursor-pointer bg-card select-none caret-transparent" onclick="this.blur(); app.route.openSelector({ targetInputId: 'veh-hist-new-route', isHistory: true, onSelect: (r) => { const plate = document.getElementById('veh-hist-new-plate')?.value.trim() || app.currentPlate || ''; const vehProv = plate ? app.utils.getProvinceFromPlate(plate) : ''; const routeProv = r.route_name && r.route_name.includes(' - ') ? r.route_name.split(' - ').slice(1).join(' - ').trim() : ''; const routeVal = (routeProv && vehProv && routeProv.toLowerCase() !== vehProv.toLowerCase()) ? r.route_name : r.route_no; const el = document.getElementById('veh-hist-new-route'); if (el) { el.value = routeVal; el.dataset.routeName = r.route_name || routeVal; } app.utils.checkRouteStatus(r.route_no, 'veh-hist-new-op', 'veh-hist-new-op-wrapper'); } })">
                                        </div>
                                    </div>
                                    <div class="flex flex-col sm:flex-row gap-2 items-start mt-1">
                                        <div class="flex flex-col flex-1 min-w-0 w-full">
                                            <span class="sm:hidden font-bold text-muted-foreground mb-1">Ghi chú</span>
                                            <textarea id="veh-hist-new-note" placeholder="Ghi chú" class="hist-input resize-y min-h-[50px] p-2 overflow-hidden w-full" oninput="this.style.height = 'auto'; this.style.height = (this.scrollHeight + (this.offsetHeight - this.clientHeight)) + 'px'"></textarea>
                                        </div>
                                        <div class="flex justify-end gap-2 mt-2 sm:mt-0 w-full sm:w-auto h-full">
                                            <button type="button" onclick="app.vehicle.addHistoryItem('veh-')" class="bg-black text-white px-4 py-2 text-xs rounded-md font-bold transition shadow-sm w-full sm:w-auto min-h-[42px] whitespace-nowrap">Thêm Mới</button>
                                        </div>
                                    </div>
                                </div>
                                <div class="mt-3 flex justify-end gap-3">
                                    <button onclick="app.vehicle.toggleEditHistory('veh-')" class="text-xs text-muted-foreground hover:text-foreground font-medium">Hủy bỏ</button>
                                    <button id="btn-save-veh-history" onclick="app.vehicle.saveHistory()" class="bg-black text-white px-4 py-2 text-xs font-bold rounded-md transition shadow-sm">Lưu thông tin</button>
                                </div>
                            </div>
                        `;
                        let photosHTML = '<p class="text-xs text-muted-foreground">Chưa có ảnh nào cho xe này.</p>';
                        let loadMoreHtml = '';
                        if (allPhotos.length > 0) {
                            photosHTML = `<div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4" id="vehicle-photo-grid">${firstPagePhotos.map((p, idx) => app.views.renderPhotoCard(p, idx)).join('')}</div>`;
                            if (app.vehicle.totalPages > 1) {
                                loadMoreHtml = '<div id="vehicle-load-more-container" class="mt-6 w-full flex justify-center hidden"></div>';
                            }
                        }
                        const html = `
                            <div class="text-[11px] sm:text-xs text-muted-foreground mb-4 bg-card px-3 py-2 border border-border rounded-md shadow-sm flex items-center gap-1.5 sm:gap-2 w-max max-w-full">
                                <span class="crumb-back cursor-pointer hover:text-foreground font-medium transition-colors truncate shrink min-w-0" onclick="app.views.loadHome()">Trang chủ</span>
                                <i class="fa-solid fa-chevron-right text-[8px] sm:text-[10px] shrink-0 text-muted-foreground"></i>
                                <span id="crumb-vehicle-profile" class="font-bold text-foreground shrink min-w-0 block">${app.utils.displayPlate(vehicle.license_plate)}</span>
                            </div>
                            <div class="vehicle-hero-banner rounded-lg border border-border bg-black text-white relative overflow-hidden mb-3 shadow-sm">
                                <div class="relative w-full min-h-[180px] sm:min-h-[220px] md:min-h-[260px] bg-black overflow-hidden flex items-end justify-center">
                                    ${topPhoto ? `
                                    <img loading="lazy" decoding="async" src="${app.utils.getProxiedUrl(topPhoto.url, 'vehicle-top.jpg', 'full')}" onerror="app.utils.fallbackHeroImage(this, 'vehiclePhotosCache', 0)" onclick="app.views.loadDetail(${topPhoto.id})" class="absolute inset-0 w-full h-full object-cover object-center block cursor-pointer transition duration-300">
                                    ` : `
                                    <div class="w-full h-full min-h-[180px] flex items-center justify-center text-muted-foreground font-bold text-4xl py-12">
                                        <i class="fa-solid fa-bus"></i>
                                    </div>
                                    `}
                                    <div class="vehicle-hero-fade pointer-events-none absolute inset-x-0 bottom-0 h-2/3 sm:h-1/2 z-10"></div>
                                    <div class="relative w-full pt-20 sm:pt-24 p-4 sm:p-6 z-20 flex flex-col items-start justify-end pointer-events-none">
                                        <div class="text-left min-w-0 max-w-full pointer-events-auto">
                                            <p class="text-[11px] sm:text-xs text-white/75 font-bold mb-1">${isCoach ? 'Xe khách' : 'Xe buýt'}</p>
                                            <h2 class="text-2xl sm:text-3xl md:text-4xl font-bold text-white tracking-tight leading-tight drop-shadow-md break-words">${app.utils.displayPlate(vehicle.license_plate)}</h2>
                                        </div>
                                    </div>
                                </div>
                            </div>
                            ${topPhoto && topUploader ? `
                            <div class="flex items-center gap-1.5 text-xs text-muted-foreground mb-6 px-1 flex-wrap">
                                <span>Ảnh mới nhất bởi</span>
                                <span class="font-bold text-foreground cursor-pointer hover:underline inline-flex items-center gap-1" onclick="app.views.loadUserProfile('${topUploader.linkId}')">
                                    <img loading="lazy" decoding="async" src="${topUploader.avatar}" onerror="this.onerror=null;this.src='${DEFAULT_AVATAR}';" class="w-4 h-4 rounded-full object-cover inline-block border border-border">
                                    ${app.utils.escapeHtml(topUploader.username)}
                                </span>
                            </div>
                            ` : ''}
                                <div class="mb-8">
                                    <h3 class="font-bold text-xs text-foreground mb-2.5 px-1">Thông tin chi tiết</h3>
                                    <div class="border border-border rounded-lg overflow-hidden bg-card mb-3 shadow-sm">
                                        <table class="info-table border-border w-full" style="margin-bottom: 0 !important;">
                                            <tr id="vehicle-edit-operator-row" ${currentRouteClientSide === 'Dừng hoạt động' ? 'class="hidden"' : ''}>
                                                <td class="label bg-card border-r border-b border-border" style="width: 35%">Đơn vị vận hành</td>
                                                <td class="value-cell border-b border-border">
                                                    <div class="relative w-full h-full flex flex-col justify-center">
                                                        <textarea rows="1" id="vehicle-edit-operator" class="info-input text-foreground w-full ${currentOpClientSide ? 'clickable-search' : 'cursor-not-allowed'}" readonly ${currentOpClientSide ? `onclick="if(this.readOnly && this.value && this.value!=='---' && this.value!=='N/A') app.utils.navigate('/operator/' + encodeURIComponent(this.value))"` : ''}>${currentRouteClientSide === 'Dừng hoạt động' ? 'N/A' : (currentOpClientSide || 'Đã bị xóa')}</textarea>
                                                    </div>
                                                </td>
                                            </tr>
                                            <tr>
                                                <td class="label bg-card border-r border-b border-border">${isCoach ? 'Lộ trình' : 'Mã số tuyến'} hiện tại</td>
                                                <td class="value-cell border-b border-border">
                                                    <div class="relative w-full h-full flex flex-col justify-center">
                                                        <textarea rows="1" id="vehicle-edit-route" autocomplete="off" class="info-input text-foreground w-full select-none caret-transparent ${currentRouteClientSide ? 'clickable-search' : 'cursor-not-allowed'}" readonly onfocus="this.blur()" ${currentRouteClientSide ? `onclick="this.blur(); if(this.readOnly && this.value && this.value!=='---') { const special = ['Dừng hoạt động', 'Ngoài giờ hoạt động', 'Chưa hoạt động']; if (${isCoach} || special.includes(this.value.trim())) { app.searchRedirect(this.value, 'route'); } else { const rawR = (this.value || '').trim(); const clnR = rawR.includes(' - ') ? rawR.split(' - ')[0].trim() : rawR; const pName = rawR.includes(' - ') ? rawR.split(' - ').slice(1).join(' - ').trim() : '${vehProvName}'; if (pName && pName !== 'Không xác định' && pName !== 'Biển tạm') { app.utils.navigate('/route/' + encodeURIComponent(pName) + '/' + encodeURIComponent(clnR)); } else { app.utils.navigate('/route/' + encodeURIComponent(clnR)); } } } else if(!this.readOnly) { app.route.openSelector({ targetInputId: 'vehicle-edit-route', vehicleType: '${isCoach ? 'coach' : 'bus'}', selectedRoute: this.dataset.routeName || this.value }); }"` : ''}>${currentRouteClientSide}</textarea>
                                                    </div>
                                                </td>
                                            </tr>
                                            <tr>
                                                <td class="label bg-card border-r border-b border-border">Dòng xe</td>
                                                <td class="value-cell border-b border-border">
                                                    <div class="relative w-full h-full flex flex-col justify-center">
                                                        <textarea rows="1" id="vehicle-edit-model" autocomplete="off" class="info-input text-foreground w-full ${vehicle.model ? 'clickable-search' : 'cursor-not-allowed'}" readonly ${vehicle.model ? `onclick="if(this.readOnly && this.value && this.value!=='---') app.utils.navigate('/model/' + encodeURIComponent(this.value))"` : ''} oninput="app.utils.triggerSuggestion('vehicle-edit-model', 'veh-sug-model', this.value, 'model')">${app.utils.escapeAttr(vehicle.model || '')}</textarea>
                                                        <div id="veh-sug-model" class="suggestion-box"></div>
                                                    </div>
                                                </td>
                                            </tr>
                                            <tr>
                                                <td class="label bg-card border-r border-border">Ghi chú</td>
                                                <td class="value-cell relative">
                                                    <div id="vehicle-note-display" class="info-input text-foreground w-full min-h-[40px] block bg-card cursor-not-allowed whitespace-pre-wrap break-words border border-transparent px-3 py-2 text-sm">${app.utils.linkify(app.utils.escapeAttr(vehicle.note || ''))}</div>
                                                    <textarea id="vehicle-edit-note" rows="2" class="info-input text-foreground w-full resize-y min-h-[40px] hidden cursor-not-allowed" readonly>${app.utils.escapeAttr(vehicle.note || '')}</textarea>
                                                </td>
                                            </tr>
                                        </table>
                                    </div>
                                    <div id="veh-edit-trigger-container" class="mb-6">
                                        <button id="btn-vehicle-edit" onclick="app.vehicle.toggleVehiclePageEdit('${plate}')" class="w-full bg-card border border-border text-foreground py-2.5 text-sm font-bold rounded-md hover:bg-accent transition shadow-sm flex justify-center items-center gap-1.5">
                                            <i class="fa-solid fa-pen-to-square"></i> Cập nhật thông tin
                                        </button>
                                    </div>
                                    <div id="vehicle-edit-actions" class="hidden mb-6 flex-col gap-3">
                                        <div class="flex justify-end gap-3">
                                            <button onclick="app.vehicle.toggleVehiclePageEdit('${plate}')" class="text-xs text-muted-foreground hover:text-foreground font-medium">Hủy bỏ</button>
                                            <button id="btn-vehicle-save" onclick="app.vehicle.saveVehiclePageChanges('${plate}')" class="bg-black text-white text-xs font-bold px-4 py-2 rounded-md transition shadow-sm">Lưu thông tin</button>
                                        </div>
                                        <div class="bg-amber-50 text-amber-800 text-xs p-3 border border-amber-200 rounded-lg">
                                            <div class="flex gap-2 items-start">
                                                <i class="fa-solid fa-circle-info mt-0.5"></i>
                                                <div class="leading-relaxed">
                                                    Hãy đánh dấu trích dẫn ngay sau nội dung bằng ký hiệu <code>(x)</code> (với x là số thứ tự bắt đầu từ 1, tăng dần liên tục), sau đó cách đúng một dòng trống để tạo phần danh sách nguồn ở dưới cùng theo cú pháp <code>(x): [URL báo chính thống]</code>; khi cần bổ sung thông tin, hãy viết tiếp nội dung mới lên phía trên dòng trống và chèn link nguồn tương ứng xuống cuối danh sách.
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                                <div>
                                    <h3 class="font-bold text-xs text-foreground mb-2.5 px-1">Lịch sử hoạt động</h3>
                                    <div id="veh-history-table-container" class="border border-border rounded-lg overflow-hidden bg-card mb-3 shadow-sm">
                                        ${historyHTML}
                                    </div>
                                    <div id="veh-btn-edit-history-container" class="mb-6">
                                        <button onclick="app.vehicle.toggleEditHistory('veh-')" class="w-full bg-card border border-border text-foreground py-2.5 text-sm font-bold rounded-md hover:bg-accent transition shadow-sm flex justify-center items-center gap-1.5">
                                            <i class="fa-solid fa-clock-rotate-left"></i> Cập nhật lịch sử
                                        </button>
                                    </div>
                                    ${editHistoryUI}
                                </div>
                            </div>
                            <div class="flex items-center gap-2 mb-4">
                                <h3 class="text-lg font-bold text-foreground tracking-tight">Thư viện ảnh (${app.vehicle.totalCount})</h3>
                            </div>
                            ${photosHTML}
                            ${loadMoreHtml}
                        `;
                        container.innerHTML = html;
                        app.views.attachHistoryGuestOverlay(container.querySelector('.history-table-wrapper'));
                        setTimeout(() => {
                            ['vehicle-edit-operator', 'vehicle-edit-route', 'vehicle-edit-model'].forEach(id => {
                                const el = document.getElementById(id);
                                if (el && app.utils && app.utils.autoResizeTextarea) app.utils.autoResizeTextarea(el);
                            });
                        }, 0);
                        if (typeof app.vehicle.renderVehiclePagination === 'function') {
                            app.vehicle.renderVehiclePagination();
                        }
                        app.vehicle._renderedPlate = plate; 
                        app.loadingBar.finish();
                    } catch (err) {
                        console.error("Lỗi khi tải trang xe:", err);
                        container.innerHTML = `<p class="text-center text-red-500 p-10">Đã xảy ra lỗi: ${err.message}</p>`;
                        app.loadingBar.finish();
                    }
                },
                currentOperator: '',
                operatorLoadedCount: 0,
                operatorPhotos: [],
                OPERATOR_PAGE_SIZE: 12,
                loadOperatorPage: async (operatorName, forceRefresh = false) => {
                    const decodedPath = decodeURIComponent(window.location.pathname);
                    if (decodedPath !== `/operator/${operatorName}`) {
                        app.utils.navigate(`/operator/${encodeURIComponent(operatorName)}`);
                        return;
                    }
                    app.views.switch('operator-view', false);
                    if (app.currentOperator === operatorName && app.operatorLoaded && !forceRefresh) {
                        app.loadingBar.finish();
                        return;
                    }
                    document.title = `${operatorName} | VNBUSARCHIVE`;
                    app.currentOperator = operatorName;
                    app.operatorLoaded = false;
                    app.operatorLoadedCount = 0;
                    app.operator.totalPages = 0;
                    document.getElementById('operator-empty-state').classList.add('hidden');
                    document.getElementById('operator-profile-content').classList.remove('hidden');
                    document.getElementById('crumb-operator').innerText = operatorName;
                    document.getElementById('operator-title').innerText = operatorName;
                    document.getElementById('operator-logo').classList.add('hidden');
                    document.getElementById('operator-badge').innerHTML = '';
                    const opBanner = document.getElementById('operator-hero-banner');
                    if (opBanner) opBanner.classList.add('hidden');
                    const opHeroImg = document.getElementById('operator-hero-img');
                    if (opHeroImg) opHeroImg.classList.add('hidden');
                    const opPlaceholder = document.getElementById('operator-hero-placeholder');
                    if (opPlaceholder) opPlaceholder.classList.remove('hidden');
                    const opUploaderRow = document.getElementById('operator-uploader-row');
                    if (opUploaderRow) {
                        opUploaderRow.innerHTML = '';
                        opUploaderRow.classList.add('hidden');
                    }
                    document.getElementById('operator-desc').classList.add('hidden');
                    const opDescSec = document.getElementById('operator-desc-section');
                    if (opDescSec) opDescSec.classList.add('hidden');
                    const parentChildEl = document.getElementById('operator-parent-child');
                    if (parentChildEl) {
                        parentChildEl.innerHTML = '';
                        parentChildEl.classList.add('hidden');
                    }
                    const _opDots = '<span class="tracker-dots tracker-dots-sm text-muted-foreground" aria-hidden="true"><span></span><span></span><span></span></span>';
                    document.getElementById('op-stat-photos').innerHTML = _opDots;
                    document.getElementById('op-stat-vehicles').innerHTML = _opDots;
                    document.getElementById('op-stat-routes').innerHTML = _opDots;
                    document.getElementById('op-stat-views').innerHTML = _opDots;
                    document.getElementById('op-stats-tabs-wrapper').classList.add('hidden');
                    document.getElementById('op-stats-grid').classList.remove('hidden');
                    const grid = document.getElementById('operator-photo-grid');
                    grid.innerHTML = '<div class="col-span-full text-center py-10 text-muted-foreground"><span class="tracker-dots tracker-dots-sm" aria-hidden="true"><span></span><span></span><span></span></span> Đang tổng hợp dữ liệu...</div>';
                    document.getElementById('operator-load-more-container').innerHTML = '';
                    document.getElementById('operator-load-more-container').classList.add('hidden');
                    const targetNorm = app.utils.normOperator(operatorName).toLowerCase();
                    let resolvedOperator = operatorName;
                    try {
                        const [opCandRes, allOpsRes] = await Promise.all([
                            window.sb.from('photos').select('operator').eq('status', 'approved').not('operator', 'is', null).limit(50).then(r => r, () => ({ data: null })),
                            window.sb.from('operator_info').select('operator_name, logo_url, description, parent_operator')
                        ]);
                        const opCandidates = opCandRes?.data;
                        if (opCandidates && opCandidates.length > 0) {
                            const match = opCandidates.find(r => app.utils.normOperator(r.operator).toLowerCase() === targetNorm);
                            if (match) resolvedOperator = match.operator;
                        }
                        const allOps = allOpsRes?.data;
                        let opInfo = null;
                        let rawChildOps = [];
                        if (allOps) {
                            opInfo = allOps.find(o => o.operator_name === operatorName) || allOps.find(o => app.utils.normOperator(o.operator_name).toLowerCase() === targetNorm);
                            rawChildOps = allOps.filter(o => o.parent_operator);
                        }
                        const childOps = rawChildOps.filter(op => {
                            const parents = op.parent_operator.split(';').map(s => app.utils.normOperator(s).toLowerCase());
                            return parents.includes(targetNorm);
                        }).sort((a, b) => a.operator_name.localeCompare(b.operator_name, 'vi'));
                        const logoEl = document.getElementById('operator-logo');
                        const descEl = document.getElementById('operator-desc');
                        if (opInfo && opInfo.logo_url) {
                            logoEl.src = opInfo.logo_url.includes('wsrv.nl') ? opInfo.logo_url : 'https://wsrv.nl/?url=' + encodeURIComponent(opInfo.logo_url);
                            logoEl.classList.remove('hidden');
                        } else {
                            logoEl.classList.add('hidden');
                        }
                        if (opInfo && opInfo.description) {
                            let desc = opInfo.description;
                            let inactiveBadge = '';
                            if (desc.startsWith('[STOPPED]')) {
                                inactiveBadge = '<span class="bg-black text-white text-[10px] px-2 py-0.5 rounded font-bold border border-black shrink-0">Dừng hoạt động</span>';
                                desc = desc.replace(/^\[STOPPED\]\s*/, '');
                            }
                            if (inactiveBadge) {
                                document.getElementById('operator-title').innerText = app.utils.escapeHtml(resolvedOperator);
                                document.getElementById('operator-badge').innerHTML = inactiveBadge;
                            }
                            const descSec = document.getElementById('operator-desc-section');
                            if (desc) {
                                descEl.innerHTML = app.utils.cleanText(desc).replace(/\n/g, '<br>');
                                descEl.classList.remove('hidden');
                                if (descSec) descSec.classList.remove('hidden');
                            } else {
                                descEl.classList.add('hidden');
                                if (descSec) descSec.classList.add('hidden');
                            }
                        } else {
                            descEl.classList.add('hidden');
                            const descSec = document.getElementById('operator-desc-section');
                            if (descSec) descSec.classList.add('hidden');
                        }
                        const ecoEl = document.getElementById('operator-parent-child');
                        let ecoHtml = '';
                        if (opInfo && opInfo.parent_operator) {
                            const parents = opInfo.parent_operator.split(';').map(s => s.trim()).filter(Boolean).sort((a, b) => a.localeCompare(b, 'vi'));
                            if (parents.length > 0) {
                                const parentLinks = parents.map(p => {
                                    let isParentInactive = false;
                                    if (allOps) {
                                        const pInfo = allOps.find(o => app.utils.normOperator(o.operator_name).toLowerCase() === app.utils.normOperator(p).toLowerCase());
                                        if (pInfo && pInfo.description && pInfo.description.startsWith('[STOPPED]')) isParentInactive = true;
                                    }
                                    const classes = isParentInactive ? "text-muted-foreground opacity-70 font-bold leading-tight" : "text-foreground font-bold hover:underline leading-tight";
                                    const suffix = isParentInactive ? " (Dừng hoạt động)" : "";
                                    return `<div><a href="javascript:void(0)" onclick="app.utils.navigate('/operator/' + encodeURIComponent('${app.utils.escapeAttr(p)}'))" class="${classes}">${app.utils.escapeHtml(p)}${suffix}</a></div>`;
                                }).join('');
                                ecoHtml += `<div class="flex items-baseline"><div class="font-bold text-muted-foreground text-[10px] mr-2 shrink-0">ĐVVH mẹ:</div><div class="flex flex-col gap-1.5">${parentLinks}</div></div>`;
                            }
                        }
                        if (childOps && childOps.length > 0) {
                            const childLinks = childOps.map(c => {
                                let isChildInactive = c.description && c.description.startsWith('[STOPPED]');
                                const classes = isChildInactive ? "text-muted-foreground opacity-70 font-bold leading-tight" : "text-foreground font-bold hover:underline leading-tight";
                                const suffix = isChildInactive ? " (Dừng hoạt động)" : "";
                                return `<div><a href="javascript:void(0)" onclick="app.utils.navigate('/operator/' + encodeURIComponent('${app.utils.escapeAttr(c.operator_name)}'))" class="${classes}">${app.utils.escapeHtml(c.operator_name)}${suffix}</a></div>`;
                            }).join('');
                            ecoHtml += `<div class="flex items-baseline"><div class="font-bold text-muted-foreground text-[10px] mr-2 shrink-0">ĐVVH con:</div><div class="flex flex-col gap-1.5">${childLinks}</div></div>`;
                        }
                        if (ecoHtml) {
                            ecoEl.innerHTML = ecoHtml;
                            ecoEl.classList.remove('hidden');
                        } else {
                            ecoEl.classList.add('hidden');
                        }
                        const [stats, platesRpc] = await Promise.all([
                            app.utils.getCachedStats('op_stats_' + resolvedOperator, 10 * 60 * 1000, async () => {
                                const rpc = await app.utils.getOperatorStats(resolvedOperator);
                                if (rpc) return rpc;
                                let cq = window.sb.from('photos').select('id', { count: 'exact', head: true }).eq('status', 'approved').ilike('operator', resolvedOperator);
                                const { count } = await cq;
                                return { total_photos: count || 0, total_views: 0, total_vehicles: null, total_routes: null };
                            }),
                            app.utils.getCachedStats('op_plates_' + resolvedOperator, 10 * 60 * 1000, async () => {
                                try {
                                    const { data } = await window.sb.rpc('get_operator_plates', { op_name: resolvedOperator });
                                    return data || [];
                                } catch (e) { return null; }
                            })
                        ]);
                        let allStatsData = [];
                        if (platesRpc && platesRpc.length > 0) {
                            allStatsData = platesRpc.map(p => ({
                                license_plate: p.license_plate,
                                route_no: p.route || null,
                                views: 0,
                                vehicles: p.model ? { model: p.model } : null
                            }));
                        } else {
                            const { data } = await window.sb.from('photos')
                                .select('views, license_plate, route_no, vehicles(model)')
                                .eq('status', 'approved')
                                .ilike('operator', resolvedOperator)
                                .order('taken_at', { ascending: false, nullsFirst: false })
                                .limit(200);
                            allStatsData = data || [];
                        }
                        let hasMainPhotos = true;
                        if (allStatsData.length === 0 && (!stats.total_photos || stats.total_photos === 0)) {
                            document.getElementById('op-main-photos-wrapper').classList.add('hidden');
                            document.getElementById('op-stat-photos').innerText = '0';
                            document.getElementById('op-stat-vehicles').innerText = '0';
                            document.getElementById('op-stat-routes').innerText = '0';
                            document.getElementById('op-stat-views').innerText = '0';
                            document.getElementById('op-stats-tabs-wrapper').classList.add('hidden');
                            document.getElementById('op-stats-grid').classList.add('hidden');
                            hasMainPhotos = false;
                        }
                        let totalViews = stats.total_views || 0;
                        let uniquePlates = new Set();
                        let uniqueRoutes = new Set();
                        allStatsData.forEach(p => {
                            if (p.license_plate) uniquePlates.add(p.license_plate.toUpperCase());
                            if (p.route_no && p.route_no !== '---') uniqueRoutes.add(p.route_no.toLowerCase());
                        });
                        const totalVehicles = (stats.total_vehicles != null) ? stats.total_vehicles : uniquePlates.size;
                        const totalRoutes = (stats.total_routes != null) ? stats.total_routes : uniqueRoutes.size;
                        const totalPhotosStat = stats.total_photos || allStatsData.length;
                        document.getElementById('op-stat-photos').innerText = app.utils.formatCompact(totalPhotosStat);
                        document.getElementById('op-stat-vehicles').innerText = app.utils.formatCompact(totalVehicles);
                        document.getElementById('op-stat-routes').innerText = app.utils.formatCompact(totalRoutes);
                        document.getElementById('op-stat-views').innerText = app.utils.formatCompact(totalViews);
                        if (totalPhotosStat === 0 && totalVehicles === 0 && totalRoutes === 0 && totalViews === 0) {
                            document.getElementById('op-stats-grid').classList.add('hidden');
                        } else {
                            document.getElementById('op-stats-grid').classList.remove('hidden');
                        }
                        const absoluteLatestStatus = new Map();
                        const uniquePlatesArr = Array.from(uniquePlates);
                        let plateToBorrowed = new Map();
                        let plateToType = new Map();
                        const plateChunks = [];
                        for (let i = 0; i < uniquePlatesArr.length; i += 150) {
                            plateChunks.push(uniquePlatesArr.slice(i, i + 150));
                        }
                        const [borrowedResults, histResults] = await Promise.all([
                            Promise.all(plateChunks.map(chunk =>
                                window.sb.from('photos')
                                    .select('license_plate, borrowed_route, type')
                                    .in('license_plate', chunk)
                                    .eq('status', 'approved')
                            )),
                            Promise.all(plateChunks.map(chunk =>
                                window.sb.from('vehicle_history')
                                    .select('license_plate, operator, route, vehicles(model)')
                                    .in('license_plate', chunk)
                                    .order('effective_date', { ascending: false, nullsFirst: false })
                                    .order('display_order', { ascending: false })
                            ))
                        ]);
                        borrowedResults.forEach(({ data: bData }) => {
                            if (bData) {
                                bData.forEach(p => {
                                    const pl = p.license_plate.toUpperCase();
                                    if (p.borrowed_route) plateToBorrowed.set(pl, p.borrowed_route);
                                    if (p.type === 'coach') plateToType.set(pl, 'coach');
                                });
                            }
                        });
                        histResults.forEach(({ data }) => {
                            if (data) {
                                data.forEach(h => {
                                    const pl = h.license_plate.toUpperCase();
                                    if (!absoluteLatestStatus.has(pl)) {
                                        absoluteLatestStatus.set(pl, h);
                                    }
                                });
                            }
                        });
                        const modelStats = {};
                        let totalActive = 0;
                        let totalInactive = 0;
                        absoluteLatestStatus.forEach((h) => {
                            const currentOp = h.operator || '';
                            const route = (h.route || '').trim();
                            const model = h.vehicles?.model || 'Chưa cập nhật';
                            let isInactive = false;
                            if (currentOp.toLowerCase() !== operatorName.toLowerCase()) isInactive = true;
                            else if (route === 'Dừng hoạt động') isInactive = true;
                            if (!modelStats[model]) modelStats[model] = { active: 0, inactive: 0, total: 0 };
                            if (!isInactive) { modelStats[model].active++; totalActive++; } 
                            else { modelStats[model].inactive++; totalInactive++; }
                            modelStats[model].total++;
                        });
                        const sortedModels = Object.entries(modelStats)
                            .map(([name, stats]) => ({ name, ...stats }))
                            .sort((a, b) => b.total - a.total);
                        app.operator.modelStatsData = sortedModels;
                        app.operator.modelStatsTotals = { active: totalActive, inactive: totalInactive, all: totalActive + totalInactive };
                        app.operator.isModelTableExpanded = false;
                        const specialRoutes = ['Dừng hoạt động', 'Ngoài giờ hoạt động', 'Chưa hoạt động', 'Hợp đồng', 'Xe hợp đồng / Đưa đón'];
                        const latestCleanRouteMap = new Map();
                        const sortedPhotos = [...allStatsData].sort((a,b) => new Date(b.taken_at || b.created_at || 0) - new Date(a.taken_at || a.created_at || 0));
                        sortedPhotos.forEach(p => {
                            if (p.license_plate && p.route_no && p.route_no !== '---') {
                                const pl = p.license_plate.toUpperCase();
                                if (!latestCleanRouteMap.has(pl)) {
                                    let r = p.route_no.trim();
                                    let prov = '';
                                    const bRoute = p.borrowed_route || plateToBorrowed.get(pl);
                                    if (bRoute) {
                                        const parts = bRoute.split(' - ');
                                        r = parts[0].trim();
                                        if (parts.length > 1) prov = parts[1].trim();
                                    } else {
                                        const extractedProv = app.utils.getProvinceFromPlate(pl);
                                        if (extractedProv && !extractedProv.includes('KhA') && !extractedProv.includes('Bi')) {
                                            prov = extractedProv;
                                        }
                                    }
                                    latestCleanRouteMap.set(pl, { route: r, prov: prov });
                                }
                            }
                        });
                        let activeRoutesMap = new Map();
                        const operatorProvinces = new Set();
                        absoluteLatestStatus.forEach((h) => {
                            const currentOp = h.operator || '';
                            const routeRaw = (h.route || '').trim();
                            const model = h.vehicles?.model || 'Chưa xác định';
                            const pl = h.license_plate.toUpperCase();
                            let isInactive = false;
                            if (currentOp.toLowerCase() !== operatorName.toLowerCase()) isInactive = true;
                            else if (routeRaw === 'Dừng hoạt động') isInactive = true;
                            if (!isInactive) {
                                const rDataMap = latestCleanRouteMap.get(pl);
                                if (rDataMap && rDataMap.route && rDataMap.route !== '---' && !specialRoutes.includes(rDataMap.route)) {
                                    const cleanRoute = rDataMap.route;
                                    const prov = rDataMap.prov;
                                    const routeKey = cleanRoute.toLowerCase() + '|' + prov;
                                    if (!activeRoutesMap.has(routeKey)) {
                                        activeRoutesMap.set(routeKey, { route: cleanRoute, prov: prov, count: 0, models: {}, isCoach: false });
                                    }
                                    const rData = activeRoutesMap.get(routeKey);
                                    if (plateToType.get(pl) === 'coach') rData.isCoach = true;
                                    rData.count++;
                                    rData.models[model] = (rData.models[model] || 0) + 1;
                                    if (prov) operatorProvinces.add(prov);
                                }
                            }
                        });
                        const operatesInMultipleProvinces = operatorProvinces.size > 1;
                        let activeRoutes = [];
                        activeRoutesMap.forEach(rData => {
                            let maxModel = 'Chưa xác định';
                            let maxCount = 0;
                            for (let m in rData.models) {
                                if (rData.models[m] > maxCount) {
                                    maxCount = rData.models[m];
                                    maxModel = m;
                                }
                            }
                            let displayName = rData.route;
                            let prefix = '';
                            if (operatesInMultipleProvinces && rData.prov) {
                                displayName = `${rData.route} (${rData.prov})`;
                            }
                            activeRoutes.push({ route: rData.route, displayName: displayName, prov: rData.prov, vehicleCount: rData.count, mainModel: maxModel, isCoach: rData.isCoach });
                        });
                        activeRoutes.sort((a, b) => {
                            if (b.vehicleCount !== a.vehicleCount) {
                                return b.vehicleCount - a.vehicleCount;
                            }
                            return a.route.localeCompare(b.route, undefined, {numeric: true});
                        });
                        app.operator.routeStatsData = activeRoutes;
                        app.operator.isRouteTableExpanded = false;
                        if (sortedModels.length > 0 || activeRoutes.length > 0) {
                            document.getElementById('op-stats-tabs-wrapper').classList.remove('hidden');
                            app.operator.renderModelTable();
                            app.operator.renderRouteTable();
                        } else {
                            document.getElementById('op-stats-tabs-wrapper').classList.add('hidden');
                        }
                        app.currentOperatorResolved = resolvedOperator;
                        app.views.operatorCurrentPage = 1;
                        const opSize = app.views.OPERATOR_PAGE_SIZE || 12;
                        let pQuery = window.sb.from('photos').select(`id, url, license_plate, operator, type, route_no, taken_at, created_at, uploader_id, note, exif_params, borrowed_route, camera_model, location, status, denial_reason, is_documentary, views, profiles!inner(id, username, avatar_url, role, subroles, ban_status), vehicles(model)`, { count: 'exact' })
                            .eq('status', 'approved')
                            .filter('profiles.ban_status->>banned', 'neq', 'true')
                            .ilike('operator', resolvedOperator)
                            .or('route_no.neq."Dừng hoạt động",route_no.is.null')
                            .order('taken_at', { ascending: false, nullsFirst: false })
                            .order('created_at', { ascending: false });
                        pQuery = app.preference.applyFilter(pQuery);
                        const { data: photos, error, count } = await pQuery.range(0, opSize - 1);
                        if (error) throw error;
                        app.operatorPhotos = photos || [];
                        app.operator.totalCount = count || (photos ? photos.length : 0);
                        app.operator.totalPages = Math.ceil(app.operator.totalCount / opSize);

                        // Xử lý Hero Banner & Uploader cho ĐVVH
                        let opTopPhoto = app.operatorPhotos.find(p => (p.location || '').trim().toLowerCase() !== 'chụp trong xe') || app.operatorPhotos[0] || null;
                        if (!opTopPhoto && childOps && childOps.length > 0) {
                            try {
                                const childNames = childOps.map(c => c.operator_name).filter(Boolean);
                                if (childNames.length > 0) {
                                    let cq = window.sb.from('photos').select(`id, url, license_plate, operator, type, route_no, taken_at, created_at, uploader_id, note, exif_params, borrowed_route, camera_model, location, status, denial_reason, is_documentary, views, profiles!inner(id, username, avatar_url, role, subroles, ban_status), vehicles(model)`)
                                        .eq('status', 'approved')
                                        .filter('profiles.ban_status->>banned', 'neq', 'true')
                                        .in('operator', childNames)
                                        .or('route_no.neq."Dừng hoạt động",route_no.is.null')
                                        .order('taken_at', { ascending: false, nullsFirst: false })
                                        .order('created_at', { ascending: false })
                                        .limit(5);
                                    cq = app.preference.applyFilter(cq);
                                    const { data: cData } = await cq;
                                    if (cData && cData.length > 0) {
                                        opTopPhoto = cData.find(p => (p.location || '').trim().toLowerCase() !== 'chụp trong xe') || cData[0];
                                    }
                                }
                            } catch (e) { console.warn("Lỗi tìm ảnh mới nhất từ ĐVVH con:", e); }
                        }

                        const opBanner = document.getElementById('operator-hero-banner');
                        const opHeroImg = document.getElementById('operator-hero-img');
                        const opPlaceholder = document.getElementById('operator-hero-placeholder');
                        const opUploaderRow = document.getElementById('operator-uploader-row');

                        if (opBanner) {
                            opBanner.classList.remove('hidden');
                            if (opTopPhoto) {
                                opHeroImg.src = app.utils.getProxiedUrl(opTopPhoto.url, 'operator-top.jpg', 'full');
                                opHeroImg.classList.remove('hidden');
                                opHeroImg.onclick = () => app.views.loadDetail(opTopPhoto.id);
                                if (opPlaceholder) opPlaceholder.classList.add('hidden');

                                const uploader = app.utils.formatProfileDisplay(opTopPhoto.profiles);
                                if (opUploaderRow && uploader) {
                                    opUploaderRow.innerHTML = `
                                        <span>Ảnh mới nhất bởi</span>
                                        <span class="font-bold text-foreground cursor-pointer hover:underline inline-flex items-center gap-1" onclick="app.views.loadUserProfile('${uploader.linkId}')">
                                            <img loading="lazy" decoding="async" src="${uploader.avatar}" onerror="this.onerror=null;this.src='${DEFAULT_AVATAR}';" class="w-4 h-4 rounded-full object-cover inline-block border border-border">
                                            ${app.utils.escapeHtml(uploader.username)}
                                        </span>
                                    `;
                                    opUploaderRow.classList.remove('hidden');
                                }
                            } else {
                                opHeroImg.classList.add('hidden');
                                if (opPlaceholder) opPlaceholder.classList.remove('hidden');
                                if (opUploaderRow) {
                                    opUploaderRow.innerHTML = '';
                                    opUploaderRow.classList.add('hidden');
                                }
                            }
                        }

                        if (photos && photos.length > 0) {
                            grid.innerHTML = photos.map(p => app.views.renderPhotoCard(p)).join('');
                            document.getElementById('op-main-photos-wrapper').classList.remove('hidden');
                        } else {
                            grid.innerHTML = '';
                            document.getElementById('op-main-photos-wrapper').classList.add('hidden');
                        }
                        app.views.renderOperatorPagination();
                        if (childOps && childOps.length > 0) {
                            app.operator.allChildOps = childOps;
                            await app.views.fetchChildOpsPage(1);
                        } else {
                            app.operator.allChildOps = [];
                            document.getElementById('op-child-photos-wrapper').classList.add('hidden');
                        }
                        if (!hasMainPhotos && childOps.length === 0) {
                            document.getElementById('operator-profile-content').classList.add('hidden');
                            document.getElementById('operator-empty-state').classList.remove('hidden');
                        }
                        app.operatorLoaded = true;
                    } catch (err) {
                        const grid = document.getElementById('operator-photo-grid');
                        grid.innerHTML = `<div class="col-span-full text-center py-10 text-red-500">Lỗi lấy dữ liệu: ${err.message}</div>`;
                        document.getElementById('op-main-photos-wrapper').classList.remove('hidden');
                    }
                    app.loadingBar.finish();
                },
                fetchChildOpsPage: async (page) => {
                    const container = document.getElementById('op-child-photos-container');
                    app.operator.childOpsCurrentPage = page;
                    const opSize = 5;
                    const childOps = app.operator.allChildOps || [];
                    const totalPages = Math.ceil(childOps.length / opSize);
                    app.operator.childOpsTotalPages = totalPages;
                    const fromIdx = (page - 1) * opSize;
                    const toIdx = fromIdx + opSize;
                    const pageChildOps = childOps.slice(fromIdx, toIdx);
                    container.style.opacity = '0.5';
                    container.style.pointerEvents = 'none';
                    try {
                        const childPhotosHtml = [];
                        for (const child of pageChildOps) {
                            let cQuery = window.sb.from('photos').select(`id, url, license_plate, operator, type, route_no, taken_at, created_at, uploader_id, note, exif_params, borrowed_route, camera_model, location, status, denial_reason, is_documentary, views, profiles!inner(id, username, avatar_url, role, subroles, ban_status), vehicles(model)`)
                                .eq('status', 'approved')
                                .filter('profiles.ban_status->>banned', 'neq', 'true')
                                .ilike('operator', child.operator_name)
                                .or('route_no.neq."Dừng hoạt động",route_no.is.null')
                                .order('taken_at', { ascending: false, nullsFirst: false })
                                .order('created_at', { ascending: false })
                                .limit(4);
                            cQuery = app.preference.applyFilter(cQuery);
                            const { data: cPhotos, error: cErr } = await cQuery;
                            if (!cErr && cPhotos && cPhotos.length > 0) {
                                const encodedName = encodeURIComponent(child.operator_name);
                                let html = `
                                    <div class="child-operator-section">
                                        <div class="flex items-center gap-2 mb-3">
                                            <h4 class="text-md font-bold text-foreground tracking-tight">${app.utils.escapeHtml(child.operator_name)}</h4>
                                        </div>
                                        <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                                            ${cPhotos.map(p => app.views.renderPhotoCard(p)).join('')}
                                        </div>
                                        <div class="text-center mt-4">
                                            <button onclick="app.utils.navigate('/operator/' + encodeURIComponent('${app.utils.escapeAttr(child.operator_name)}'))" class="bg-card border border-border text-foreground px-6 py-2 text-sm font-bold rounded-md hover:bg-accent hover:border-gray-400 transition shadow-sm">
                                                Xem chi tiết đơn vị này <i class="fa-solid fa-arrow-right ml-1"></i>
                                            </button>
                                        </div>
                                    </div>
                                `;
                                childPhotosHtml.push(html);
                            }
                        }
                        if (childPhotosHtml.length > 0) {
                            document.getElementById('op-child-photos-wrapper').classList.remove('hidden');
                            container.innerHTML = childPhotosHtml.join('');
                        } else {
                            container.innerHTML = `<div class="text-center text-muted-foreground py-4">Không có ảnh nào từ các đơn vị con trong danh sách này.</div>`;
                            document.getElementById('op-child-photos-wrapper').classList.remove('hidden');
                        }
                        app.views.renderChildOpsPagination();
                    } catch (err) {
                        console.error("Lỗi lấy ảnh công ty con:", err);
                    } finally {
                        container.style.opacity = '1';
                        container.style.pointerEvents = 'auto';
                    }
                },
                renderChildOpsPagination: () => {
                    const paginator = document.getElementById('op-child-pagination');
                    if (paginator) {
                        paginator.innerHTML = '';
                        if (app.operator.childOpsTotalPages > 1) {
                            paginator.classList.remove('hidden');
                            app.utils.renderPagination('op-child-pagination', app.operator.childOpsCurrentPage, app.operator.childOpsTotalPages, (newPage) => {
                                const container = document.getElementById('op-child-photos-container');
                                if (container) {
                                    const offset = 80; 
                                    const elementPosition = container.getBoundingClientRect().top;
                                    const offsetPosition = elementPosition + window.pageYOffset - offset;
                                    window.scrollTo({ top: offsetPosition, behavior: "smooth" });
                                }
                                app.views.fetchChildOpsPage(newPage);
                            });
                        } else {
                            paginator.classList.add('hidden');
                        }
                    }
                },
                fetchOperatorPhotosPage: async (page) => {
                    const grid = document.getElementById('operator-photo-grid');
                    app.views.operatorCurrentPage = page;
                    const opSize = app.views.OPERATOR_PAGE_SIZE || 12;
                    const fromRow = (page - 1) * opSize;
                    const toRow = fromRow + opSize - 1;
                    grid.style.opacity = '0.5';
                    grid.style.pointerEvents = 'none';
                    try {
                        let pQuery = window.sb.from('photos').select(`id, url, license_plate, operator, type, route_no, taken_at, created_at, uploader_id, note, exif_params, borrowed_route, camera_model, location, status, denial_reason, is_documentary, views, profiles!inner(id, username, role, subroles, ban_status), vehicles(model)`)
                            .eq('status', 'approved')
                            .filter('profiles.ban_status->>banned', 'neq', 'true')
                            .ilike('operator', app.currentOperatorResolved)
                            .or('route_no.neq."Dừng hoạt động",route_no.is.null')
                            .order('taken_at', { ascending: false, nullsFirst: false })
                            .order('created_at', { ascending: false });
                        pQuery = app.preference.applyFilter(pQuery);
                        const { data: photos, error } = await pQuery.range(fromRow, toRow);
                        if (error) throw error;
                        if (photos && photos.length > 0) {
                            grid.innerHTML = photos.map(p => app.views.renderPhotoCard(p)).join('');
                        } else {
                            grid.innerHTML = '<div class="col-span-full text-center py-10 text-muted-foreground">Không tìm thấy ảnh nào.</div>';
                        }
                    } catch (err) {
                        console.error("Lỗi tải trang ảnh đơn vị:", err);
                    } finally {
                        grid.style.opacity = '1';
                        grid.style.pointerEvents = 'auto';
                    }
                    app.views.renderOperatorPagination();
                },
                renderOperatorPagination: () => {
                    const btnContainer = document.getElementById('operator-load-more-container');
                    if (btnContainer) {
                        btnContainer.innerHTML = '';
                        if (app.operator.totalPages > 1) {
                            btnContainer.classList.remove('hidden');
                            app.utils.renderPagination('operator-load-more-container', app.views.operatorCurrentPage, app.operator.totalPages, (newPage) => {
                                const grid = document.getElementById('operator-photo-grid');
                                if (grid) {
                                    const offset = 80; 
                                    const elementPosition = grid.getBoundingClientRect().top;
                                    const offsetPosition = elementPosition + window.pageYOffset - offset;
                                    window.scrollTo({ top: offsetPosition, behavior: "smooth" });
                                }
                                app.views.fetchOperatorPhotosPage(newPage);
                            });
                        } else {
                            btnContainer.classList.add('hidden');
                        }
                    }
                },
                fetchModelPhotosPage: async (page) => {
                    const grid = document.getElementById('model-photo-grid');
                    app.views.modelCurrentPage = page;
                    const mdlSize = app.views.MODEL_PAGE_SIZE || 12;
                    const fromRow = (page - 1) * mdlSize;
                    const toRow = fromRow + mdlSize - 1;
                    grid.style.opacity = '0.5';
                    grid.style.pointerEvents = 'none';
                    try {
                        let pQuery = window.sb.from('photos').select(`id, url, license_plate, operator, type, route_no, taken_at, created_at, uploader_id, note, exif_params, borrowed_route, camera_model, location, status, denial_reason, is_documentary, views, profiles!inner(id, username, role, subroles, ban_status), vehicles!inner(model)`)
                            .eq('status', 'approved')
                            .filter('profiles.ban_status->>banned', 'neq', 'true')
                            .eq('vehicles.model', app.model.currentModel)
                            .order('taken_at', { ascending: false, nullsFirst: false })
                            .order('created_at', { ascending: false });
                        pQuery = app.preference.applyFilter(pQuery);
                        const { data: photos, error } = await pQuery.range(fromRow, toRow);
                        if (error) throw error;
                        if (photos && photos.length > 0) {
                            grid.innerHTML = photos.map(p => app.views.renderPhotoCard(p)).join('');
                        } else {
                            grid.innerHTML = '<div class="col-span-full text-center py-10 text-muted-foreground">Không tìm thấy ảnh nào.</div>';
                        }
                    } catch (err) {
                        console.error("Lỗi tải trang ảnh dòng xe:", err);
                    } finally {
                        grid.style.opacity = '1';
                        grid.style.pointerEvents = 'auto';
                    }
                    app.views.renderModelPagination();
                },
                renderModelPagination: () => {
                    const btnContainer = document.getElementById('model-load-more-container');
                    if (btnContainer) {
                        btnContainer.innerHTML = '';
                        if (app.model.totalPages > 1) {
                            btnContainer.classList.remove('hidden');
                            app.utils.renderPagination('model-load-more-container', app.views.modelCurrentPage, app.model.totalPages, (newPage) => {
                                const grid = document.getElementById('model-photo-grid');
                                if (grid) {
                                    const offset = 80; 
                                    const elementPosition = grid.getBoundingClientRect().top;
                                    const offsetPosition = elementPosition + window.pageYOffset - offset;
                                    window.scrollTo({ top: offsetPosition, behavior: "smooth" });
                                }
                                app.views.fetchModelPhotosPage(newPage);
                            });
                        } else {
                            btnContainer.classList.add('hidden');
                        }
                    }
                },
                fetchRoutePhotosPage: async (page) => {
                    const grid = document.getElementById('route-photo-grid');
                    app.views.routeCurrentPage = page;
                    const rteSize = app.route.ROUTE_PAGE_SIZE || 12;
                    const fromRow = (page - 1) * rteSize;
                    const toRow = fromRow + rteSize - 1;
                    grid.style.opacity = '0.5';
                    grid.style.pointerEvents = 'none';
                    try {
                        let pQuery = window.sb.from('photos').select(`id, url, license_plate, operator, type, route_no, taken_at, created_at, uploader_id, note, exif_params, borrowed_route, camera_model, location, status, denial_reason, is_documentary, views, profiles!inner(id, username, role, subroles, ban_status), vehicles(model)`)
                            .eq('status', 'approved')
                            .filter('profiles.ban_status->>banned', 'neq', 'true')
                            .eq('route_no', app.route.currentRoute)
                            .order('taken_at', { ascending: false, nullsFirst: false })
                            .order('created_at', { ascending: false });
                        
                        if (app.route.currentProvince) {
                            let prefix = '';
                            if (app.utils.provinceData) {
                                const prov = app.utils.provinceData.find(p => p.ten === app.route.currentProvince);
                                if (prov) {
                                    if (Array.isArray(prov.ky_hieu)) prefix = prov.ky_hieu[0];
                                    else prefix = String(prov.ky_hieu).split(',')[0].trim();
                                }
                            }
                            if (prefix) {
                                const relatedPrefixes = app.utils.getRelatedPrefixes(prefix);
                                const plateFilter = relatedPrefixes.length > 1 ? `or(${relatedPrefixes.map(p => `license_plate.ilike.${p}%`).join(',')})` : `license_plate.ilike.${relatedPrefixes[0]}%`;
                                pQuery = pQuery.or(`borrowed_route.eq."${app.route.currentRoute} - ${app.route.currentProvince}",and(borrowed_route.is.null,${plateFilter})`);
                            } else {
                                pQuery = pQuery.eq('borrowed_route', `${app.route.currentRoute} - ${app.route.currentProvince}`);
                            }
                        }
                        
                        pQuery = app.preference.applyFilter(pQuery);
                        const { data: photos, error } = await pQuery.range(fromRow, toRow);
                        if (error) throw error;
                        if (photos && photos.length > 0) {
                            grid.innerHTML = photos.map(p => app.views.renderPhotoCard(p)).join('');
                        } else {
                            grid.innerHTML = '<div class="col-span-full text-center py-10 text-muted-foreground">Không tìm thấy ảnh nào.</div>';
                        }
                    } catch (err) {
                        console.error("Lỗi tải trang ảnh tuyến:", err);
                    } finally {
                        grid.style.opacity = '1';
                        grid.style.pointerEvents = 'auto';
                    }
                    app.views.renderRoutePagination();
                },
                renderRoutePagination: () => {
                    const btnContainer = document.getElementById('route-load-more-container');
                    if (btnContainer) {
                        btnContainer.innerHTML = '';
                        if (app.route.totalPages > 1) {
                            btnContainer.classList.remove('hidden');
                            app.utils.renderPagination('route-load-more-container', app.views.routeCurrentPage, app.route.totalPages, (newPage) => {
                                const grid = document.getElementById('route-photo-grid');
                                if (grid) {
                                    const offset = 80; 
                                    const elementPosition = grid.getBoundingClientRect().top;
                                    const offsetPosition = elementPosition + window.pageYOffset - offset;
                                    window.scrollTo({ top: offsetPosition, behavior: "smooth" });
                                }
                                app.views.fetchRoutePhotosPage(newPage);
                            });
                        } else {
                            btnContainer.classList.add('hidden');
                        }
                    }
                },
                initInfoProvinceSelect: () => {
                    const menuEl = document.getElementById('info-province-menu');
                    if (!menuEl || !app.utils.provinceData) return;
                    const itemsHtml = app.utils.provinceData.map(p => {
                        return `<div class="filter-item" data-prov="${p.ten}" onclick="app.views.selectInfoProvince('${p.ten}', this)">
                            <span class="font-bold">${p.ten}</span>
                        </div>`;
                    }).join('');
                    menuEl.innerHTML = itemsHtml;
                },
                selectInfoProvince: (provName, el) => {
                    const hiddenInput = document.getElementById('info-province');
                    const labelEl = document.getElementById('info-province-label');
                    const menuEl = document.getElementById('info-province-menu');
                    if (hiddenInput) hiddenInput.value = provName || '';
                    if (labelEl) {
                        labelEl.innerText = provName || '-- Chọn Tuyến của tỉnh --';
                        if (provName) {
                            labelEl.classList.remove('text-muted-foreground');
                            labelEl.classList.add('text-foreground');
                        } else {
                            labelEl.classList.remove('text-foreground');
                            labelEl.classList.add('text-muted-foreground');
                        }
                    }
                    document.querySelectorAll('#info-province-menu .filter-item').forEach(item => {
                        item.classList.remove('selected');
                    });
                    if (el && el.classList) {
                        el.classList.add('selected');
                    } else if (menuEl) {
                        const target = menuEl.querySelector(`.filter-item[data-prov="${provName || ''}"]`);
                        if (target) target.classList.add('selected');
                    }
                    if (menuEl) menuEl.classList.remove('active');
                }
            }
});

app.feed = app.feed || {};
app.feed.renderProgressTracker = function(photo, queueCount) {
    const tracker = document.getElementById('photo-progress-tracker');
    if (!tracker) return;
    
    if (photo.status === 'approved') {
        tracker.classList.add('hidden');
        return;
    }
    
    tracker.classList.remove('hidden');
    const isDenied = photo.status === 'denied';
    
    document.getElementById('tracker-header').innerText = 'Trạng thái ảnh';
    
    const isDoc = photo.is_documentary;
    const TWO_YEARS_MS = 2 * 365 * 24 * 60 * 60 * 1000;
    const takenMs = photo.taken_at ? new Date(photo.taken_at).getTime() : NaN;
    const createdMs = photo.created_at ? new Date(photo.created_at).getTime() : Date.now();
    const isQualitySkipped = Boolean(isDoc && !Number.isNaN(takenMs) && !Number.isNaN(createdMs) && (createdMs - takenMs) > TWO_YEARS_MS);
    const warningEl = document.getElementById('tracker-warning');
    if (isDoc && !isDenied) {
        warningEl.classList.remove('hidden');
    } else {
        warningEl.classList.add('hidden');
    }
    
    const footerEl = document.getElementById('tracker-footer');
    let rawReason = photo.denial_reason || 'Không có lý do.';
    let reasonStr = rawReason;
    let failedStep = 'unknown';

    if (isDenied) {
        if (rawReason.startsWith('{quality}')) {
            failedStep = 'quality';
            reasonStr = rawReason.substring(9).trim();
        } else if (rawReason.startsWith('{info}')) {
            failedStep = 'info';
            reasonStr = rawReason.substring(6).trim();
        }
        
        let htmlReason = reasonStr.replace(/\n/g, '<br>');
        
        footerEl.innerHTML = `
            <div class="mb-3 p-3 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 rounded-md">
                <span class="font-bold text-red-700 dark:text-red-400 block mb-1">Lý do từ chối:</span>
                <span class="text-red-600 dark:text-red-300">${htmlReason}</span>
            </div>
            Không sao cả, bạn thử lại với một bức ảnh khác chất lượng hơn nhé! Cảm ơn đóng góp của bạn.<br>Bạn có thể tham khảo <a href="/ar" class="underline font-bold">Quy định kiểm duyệt</a> tại đây. Nếu cần giải thích thêm hoặc khiếu nại, hãy <a href="https://www.facebook.com/vnbusarchive" target="_blank" class="underline font-bold">Gửi yêu cầu hỗ trợ</a> cho tụi mình nhé! Bạn vui lòng không xóa ảnh nếu có nhu cầu kháng cáo!
        `;
    } else {
        let baseText = 'Thời gian phê duyệt sẽ linh hoạt tùy theo lượng ảnh, độ khó và tâm trạng admin (*^▽^*) thường sẽ kéo dài khoảng 6-48 tiếng mỗi ảnh. Cảm ơn bạn đã kiên nhẫn chờ đợi.';
        const opsData = app.maintenance.settings['admin_ops'];
        if (opsData && opsData.is_active && opsData.reason) {
            const times = opsData.reason.split('|');
            baseText += ` Chúng mình sẽ tạm ngưng tiếp nhận và xử lý yêu cầu trong khung giờ ${times[0] || '22:00'} - ${times[1] || '08:00'} hàng ngày. Các yêu cầu gửi trong thời gian này sẽ được ưu tiên xử lý vào ngày làm việc tiếp theo.`;
        }
        footerEl.innerText = baseText;
    }
    
    let qStatus = 'gray', iStatus = 'gray', pStatus = 'gray';
    let qText = 'Đang chờ kiểm duyệt ảnh...', iText = 'Đang chờ kiểm duyệt thông tin...', pText = 'Ảnh được công khai!';
    
    if (photo.status === 'pending_info') {
        qStatus = 'green';
        qText = isQualitySkipped ? 'Miễn kiểm duyệt ảnh (Ảnh tư liệu)' : 'Kiểm duyệt ảnh hoàn tất';
        iStatus = 'yellow';
    } else if (photo.status === 'pending' || photo.status === 'pending_quality') {
        qStatus = 'yellow';
    } else if (isDenied) {
        if (failedStep === 'info') {
            qStatus = 'green';
            qText = isQualitySkipped ? 'Miễn kiểm duyệt ảnh (Ảnh tư liệu)' : 'Kiểm duyệt ảnh hoàn tất';
            iStatus = 'red';
            iText = 'Từ chối thông tin ảnh';
        } else {
            qStatus = 'red';
            qText = 'Từ chối chất lượng ảnh';
        }
    }
    
    const steps = [
        { status: 'green', text: 'Ảnh được gửi đi thành công!', subtext: null, icon: 'fa-paper-plane' },
        { status: qStatus, text: qText, subtext: (qStatus === 'yellow' ? `Ảnh chờ trước bạn: ${queueCount}` : null), icon: 'fa-image' },
        { status: iStatus, text: iText, subtext: (iStatus === 'yellow' ? `Ảnh chờ trước bạn: ${queueCount}` : null), icon: 'fa-list-check' },
        { status: pStatus, text: pText, subtext: null, icon: 'fa-earth-asia' }
    ];
    
    let html = '';
    for (let i = 0; i < steps.length; i++) {
        const s = steps[i];
        let subtextHtml = s.subtext ? `<div class="text-xs text-muted-foreground mt-0.5">${s.subtext}</div>` : '';
        let textColor = (s.status === 'green') ? 'text-green-600 dark:text-green-400 font-bold' : (s.status === 'yellow') ? 'text-yellow-600 dark:text-yellow-400 font-bold' : (s.status === 'red') ? 'text-red-600 dark:text-red-400 font-bold' : 'text-muted-foreground ';
        let iconContent = `<i class="fa-solid ${s.icon} text-sm"></i>`;
        if (s.status === 'green') {
            iconContent = `<i class="fa-solid fa-check text-sm"></i>`;
        } else if (s.status === 'yellow') {
            iconContent = `<span class="tracker-dots" aria-hidden="true"><span></span><span></span><span></span></span>`;
        } else if (s.status === 'red') {
            iconContent = `<i class="fa-solid fa-xmark text-sm"></i>`;
        }
        
        html += `
        <div class="flex items-center gap-3.5">
            <div class="tracker-step-icon tracker-step-${s.status} w-9 h-9 flex items-center justify-center shrink-0">
                ${iconContent}
            </div>
            <div class="flex-1 min-w-0">
                <div class="${textColor} text-sm leading-snug">${s.text}</div>
                ${subtextHtml}
            </div>
        </div>
        ${i < steps.length - 1 ? '<div class="w-9 flex items-center justify-center py-0.5"><i class="fa-solid fa-chevron-down text-[9px] tracker-step-arrow leading-none"></i></div>' : ''}
        `;
    }
    
    document.getElementById('tracker-steps').innerHTML = html;
};
