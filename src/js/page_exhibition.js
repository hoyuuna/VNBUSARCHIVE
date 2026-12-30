// ==========================================
// EXHIBITION VIEW (Triển lãm)
// ==========================================
Object.assign(window.app, {
    exhibition: {
        filter: 'newest', // 'newest' | 'random'
        cols: null,       // 1 | 2 | 3
        pageSize: 24,
        offset: 0,
        totalCount: null,
        hasMore: true,
        isLoading: false,
        _loadedPref: null,
        _initialized: false,
        _seenIds: new Set(),
        _observer: null,
        _docClickBound: false,
        _forcedDark: false,

        enterDarkMode: () => {
            document.body.classList.add('exhibition-view-active');
            const html = document.documentElement;
            if (!html.classList.contains('theme-dark')) {
                app.exhibition._forcedDark = true;
                html.classList.remove('theme-light');
                html.classList.add('theme-dark');
                html.style.backgroundColor = '#09090b';
                const themeLink = document.getElementById('theme-css');
                if (themeLink) {
                    const darkHref = (window.__VNBA_THEME_CSS__ && window.__VNBA_THEME_CSS__.dark) || themeLink.href.replace(/\/css\/light(\.[0-9a-f]+)?\.css/, '/css/dark.css');
                    if (themeLink.href !== darkHref) themeLink.href = darkHref;
                }
                const metaTheme = document.querySelector('meta[name="theme-color"]');
                if (metaTheme) metaTheme.setAttribute('content', '#09090b');
            }
        },

        leaveDarkMode: () => {
            document.body.classList.remove('exhibition-view-active');
            app.exhibition.closeMenus();
            if (app.exhibition._forcedDark) {
                app.exhibition._forcedDark = false;
                const html = document.documentElement;
                html.classList.remove('theme-dark');
                html.classList.add('theme-light');
                html.style.backgroundColor = '#ffffff';
                const themeLink = document.getElementById('theme-css');
                if (themeLink) {
                    const lightHref = (window.__VNBA_THEME_CSS__ && window.__VNBA_THEME_CSS__.light) || themeLink.href.replace(/\/css\/dark(\.[0-9a-f]+)?\.css/, '/css/light.css');
                    if (themeLink.href !== lightHref) themeLink.href = lightHref;
                }
                const metaTheme = document.querySelector('meta[name="theme-color"]');
                if (metaTheme) metaTheme.setAttribute('content', '#FFFFFF');
            }
        },

        _getInitialCols: () => {
            try {
                const saved = parseInt(localStorage.getItem('vnbus_exh_cols'), 10);
                if (saved >= 1 && saved <= 3) return saved;
            } catch (e) {}
            return window.innerWidth >= 1024 ? 3 : 2;
        },

        toggleMenu: (type) => {
            const colsMenu = document.getElementById('exh-cols-menu');
            const filterMenu = document.getElementById('exh-filter-menu');
            if (type === 'cols') {
                if (filterMenu) filterMenu.classList.remove('active');
                if (colsMenu) colsMenu.classList.toggle('active');
            } else {
                if (colsMenu) colsMenu.classList.remove('active');
                if (filterMenu) filterMenu.classList.toggle('active');
            }
        },

        closeMenus: () => {
            document.getElementById('exh-cols-menu')?.classList.remove('active');
            document.getElementById('exh-filter-menu')?.classList.remove('active');
        },

        _bindEvents: () => {
            if (!app.exhibition._docClickBound) {
                app.exhibition._docClickBound = true;
                document.addEventListener('click', (e) => {
                    if (!e.target.closest('.exh-controls')) {
                        app.exhibition.closeMenus();
                    }
                });
            }
            if (!app.exhibition._observer && 'IntersectionObserver' in window) {
                const sentinel = document.getElementById('exh-sentinel');
                if (sentinel) {
                    app.exhibition._observer = new IntersectionObserver((entries) => {
                        if (!document.body.classList.contains('exhibition-view-active')) return;
                        if (entries[0] && entries[0].isIntersecting && app.exhibition.hasMore && !app.exhibition.isLoading) {
                            app.exhibition.loadMore();
                        }
                    }, { rootMargin: '400px 0px' });
                    app.exhibition._observer.observe(sentinel);
                }
            }
        },

        updateControlsUI: () => {
            const cols = app.exhibition.cols || app.exhibition._getInitialCols();
            app.exhibition.cols = cols;

            const grid = document.getElementById('exh-grid');
            if (grid) grid.setAttribute('data-cols', String(cols));

            const colsLabel = document.getElementById('exh-cols-label');
            if (colsLabel) colsLabel.innerText = `${cols} cột`;

            document.querySelectorAll('.exh-col-item').forEach(el => {
                const active = parseInt(el.dataset.cols, 10) === cols;
                el.classList.toggle('selected', active);
                const icon = el.querySelector('.check-icon');
                if (icon) icon.classList.toggle('opacity-0', !active);
            });

            const filterLabel = document.getElementById('exh-filter-label');
            const filterIcon = document.getElementById('exh-filter-icon');
            if (filterLabel) filterLabel.innerText = app.exhibition.filter === 'random' ? 'Bất kì' : 'Mới nhất';
            if (filterIcon) {
                filterIcon.className = app.exhibition.filter === 'random'
                    ? 'fa-solid fa-shuffle text-xs'
                    : 'fa-solid fa-clock text-xs';
            }

            document.querySelectorAll('.exh-filter-item').forEach(el => {
                const active = el.dataset.filter === app.exhibition.filter;
                el.classList.toggle('selected', active);
                const icon = el.querySelector('.check-icon');
                if (icon) icon.classList.toggle('opacity-0', !active);
            });
        },

        setCols: (n) => {
            const num = Math.max(1, Math.min(3, parseInt(n, 10) || 2));
            app.exhibition.cols = num;
            try { localStorage.setItem('vnbus_exh_cols', String(num)); } catch (e) {}
            app.exhibition.updateControlsUI();
            app.exhibition.closeMenus();
        },

        setFilter: (mode) => {
            const next = mode === 'random' ? 'random' : 'newest';
            app.exhibition.filter = next;
            app.exhibition.updateControlsUI();
            app.exhibition.closeMenus();
            app.exhibition.load(true);
        },

        _renderSkeletons: (count = 12) => {
            let html = '';
            for (let i = 0; i < count; i++) {
                html += `<div class="exh-tile-skeleton animate-pulse"></div>`;
            }
            return html;
        },

        _renderTile: (p, index) => {
            const safePlate = app.utils.displayPlate(app.utils.cleanText(p.license_plate || ''));
            const sizePreset = app.exhibition.cols === 1 ? 'full' : 'thumb';
            const imgUrl = app.utils.getProxiedUrl(p.url, `${safePlate || 'photo'}.jpg`, sizePreset);
            const priorityAttr = (typeof index === 'number' && index < 6) ? 'fetchpriority="high"' : 'loading="lazy"';
            return `
                <div class="exh-tile" data-id="${p.id}" onclick="app.views.loadDetail(${p.id})">
                    <div class="img-spinner absolute inset-0 flex items-center justify-center text-muted-foreground">
                        <i class="fa-solid fa-circle-notch fa-spin text-lg"></i>
                    </div>
                    <img ${priorityAttr} decoding="async" src="${imgUrl}"
                         alt="${safePlate}"
                         onload="app.utils.handleImgLoad(this)"
                         onerror="app.utils.handleImgError(this)"
                         class="opacity-0">
                    <div class="img-error absolute inset-0 hidden flex-col items-center justify-center p-2 text-center">
                        <i class="fa-solid fa-image-slash text-muted-foreground text-lg"></i>
                    </div>
                    <div class="exh-tile-scrim">
                        <span class="exh-tile-plate">${safePlate}</span>
                    </div>
                </div>
            `;
        },

        _fetchBatch: async () => {
            if (app.exhibition.filter === 'newest') {
                const from = app.exhibition.offset;
                const to = from + app.exhibition.pageSize - 1;
                let q = window.sb
                    .from('photos')
                    .select('id, url, license_plate, created_at, profiles!inner(ban_status)', { count: 'exact' })
                    .eq('status', 'approved')
                    .filter('profiles.ban_status->>banned', 'neq', 'true')
                    .order('created_at', { ascending: false })
                    .range(from, to);
                q = app.preference.applyFilter(q);
                const { data, count, error } = await q;
                if (error) throw error;
                if (typeof count === 'number') app.exhibition.totalCount = count;
                const items = (data || []).filter(p => p && p.url && !app.exhibition._seenIds.has(p.id));
                items.forEach(p => app.exhibition._seenIds.add(p.id));
                app.exhibition.offset += (data || []).length;
                if (!data || data.length < app.exhibition.pageSize) {
                    app.exhibition.hasMore = false;
                }
                return items;
            }

            // Random mode: sample random windows across total approved photos
            if (app.exhibition.totalCount === null) {
                let cq = window.sb
                    .from('photos')
                    .select('id, profiles!inner(ban_status)', { count: 'exact', head: true })
                    .eq('status', 'approved')
                    .filter('profiles.ban_status->>banned', 'neq', 'true');
                cq = app.preference.applyFilter(cq);
                const { count, error: cErr } = await cq;
                if (cErr) throw cErr;
                app.exhibition.totalCount = count || 0;
            }

            const total = app.exhibition.totalCount;
            if (total <= 0 || app.exhibition._seenIds.size >= total) {
                app.exhibition.hasMore = false;
                return [];
            }

            // Fetch 3 scattered random slices of 10 rows each for diverse results
            const sliceSize = 10;
            const slices = total <= app.exhibition.pageSize ? 1 : 3;
            const maxStart = Math.max(0, total - sliceSize);
            const promises = [];
            for (let s = 0; s < slices; s++) {
                const start = slices === 1 ? 0 : Math.floor(Math.random() * (maxStart + 1));
                const end = Math.min(total - 1, start + (slices === 1 ? total : sliceSize) - 1);
                let q = window.sb
                    .from('photos')
                    .select('id, url, license_plate, created_at, profiles!inner(ban_status)')
                    .eq('status', 'approved')
                    .filter('profiles.ban_status->>banned', 'neq', 'true')
                    .order('id', { ascending: false })
                    .range(start, end);
                q = app.preference.applyFilter(q);
                promises.push(q);
            }

            const results = await Promise.all(promises);
            const pool = [];
            results.forEach(res => {
                if (res && !res.error && Array.isArray(res.data)) {
                    res.data.forEach(p => {
                        if (p && p.url && !app.exhibition._seenIds.has(p.id)) {
                            app.exhibition._seenIds.add(p.id);
                            pool.push(p);
                        }
                    });
                }
            });

            // Fisher-Yates shuffle
            for (let i = pool.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                const tmp = pool[i];
                pool[i] = pool[j];
                pool[j] = tmp;
            }

            if (pool.length === 0 || app.exhibition._seenIds.size >= total) {
                app.exhibition.hasMore = false;
            }
            return pool.slice(0, app.exhibition.pageSize);
        },

        load: async (forceRefresh = false) => {
            app.currentViewMode = 'exhibition';
            app.exhibition._bindEvents();
            if (app.exhibition.cols === null) {
                app.exhibition.cols = app.exhibition._getInitialCols();
            }
            app.exhibition.updateControlsUI();

            const curPref = app.preference ? app.preference.current : 'both';
            const grid = document.getElementById('exh-grid');
            const loadMoreWrap = document.getElementById('exh-load-more-wrap');

            if (!forceRefresh && app.exhibition._initialized && app.exhibition._loadedPref === curPref && grid && grid.children.length > 0) {
                app.loadingBar.finish();
                return;
            }

            app.exhibition._initialized = true;
            app.exhibition._loadedPref = curPref;
            app.exhibition.offset = 0;
            app.exhibition.totalCount = null;
            app.exhibition.hasMore = true;
            app.exhibition._seenIds = new Set();
            app.exhibition.isLoading = true;

            if (loadMoreWrap) loadMoreWrap.classList.add('hidden');
            if (grid) grid.innerHTML = app.exhibition._renderSkeletons(12);

            try {
                const items = await app.exhibition._fetchBatch();
                if (app.currentViewMode !== 'exhibition') return;
                if (grid) {
                    if (items.length === 0) {
                        grid.innerHTML = `<div class="col-span-full py-16 text-center text-sm text-muted-foreground">Chưa có ảnh nào để hiển thị.</div>`;
                    } else {
                        grid.innerHTML = items.map((p, idx) => app.exhibition._renderTile(p, idx)).join('');
                    }
                }
                if (loadMoreWrap) {
                    loadMoreWrap.classList.toggle('hidden', !app.exhibition.hasMore);
                }
            } catch (err) {
                console.error('[Exhibition] Load error:', err);
                if (grid) {
                    grid.innerHTML = `<div class="col-span-full py-16 text-center text-sm text-muted-foreground">Không thể tải dữ liệu triển lãm.</div>`;
                }
            } finally {
                app.exhibition.isLoading = false;
                app.loadingBar.finish();
            }
        },

        loadMore: async () => {
            if (app.exhibition.isLoading || !app.exhibition.hasMore) return;
            app.exhibition.isLoading = true;

            const btn = document.getElementById('exh-load-more-btn');
            const loadMoreWrap = document.getElementById('exh-load-more-wrap');
            const grid = document.getElementById('exh-grid');
            if (btn) {
                btn.disabled = true;
                btn.innerHTML = '<span class="tracker-dots tracker-dots-sm" aria-hidden="true"><span></span><span></span><span></span></span> Đang tải';
            }

            try {
                const items = await app.exhibition._fetchBatch();
                if (app.currentViewMode !== 'exhibition') return;
                if (grid && items.length > 0) {
                    grid.insertAdjacentHTML('beforeend', items.map((p) => app.exhibition._renderTile(p, 99)).join(''));
                }
                if (loadMoreWrap) {
                    loadMoreWrap.classList.toggle('hidden', !app.exhibition.hasMore);
                }
            } catch (err) {
                console.error('[Exhibition] Load more error:', err);
            } finally {
                app.exhibition.isLoading = false;
                if (btn) {
                    btn.disabled = false;
                    btn.innerHTML = 'Tải thêm ảnh';
                }
            }
        }
    }
});
