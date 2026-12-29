Object.assign(window.app, {
    topUploaders: {},

    leaderboard: {
        load: async () => {
            if (window.location.pathname !== '/leaderboard') {
                app.utils.navigate('/leaderboard');
                return;
            }
            document.title = 'Bảng xếp hạng đóng góp | VNBUSARCHIVE';
            app.views.switch('leaderboard', false);
            const container = document.getElementById('leaderboard-content');
            if (!container) return;
            container.innerHTML = `
                <div class="py-16 text-center text-muted-foreground">
                    <span class="tracker-dots mb-3 text-foreground" aria-hidden="true"><span></span><span></span><span></span></span>
                    <span class="text-sm font-medium">Đang tải bảng xếp hạng...</span>
                </div>
            `;
            try {
                // Single SQL aggregation RPC replaces downloading 20,000+ photos to browser memory
                const { data: rows, error: rpcErr } = await window.sb.rpc('get_leaderboard_uploaders', { p_limit: 500 });
                if (rpcErr) throw rpcErr;
                const activeProfiles = (rows || [])
                    .filter(p => p && p.username && !app.utils.formatProfileDisplay(p).isBanned)
                    .map(p => ({
                        id: p.id,
                        username: p.username,
                        avatar_url: p.avatar_url,
                        role: p.role,
                        subroles: p.subroles || [],
                        ban_status: p.ban_status,
                        photoCount: Number(p.photo_count) || 0,
                        viewCount: Number(p.total_views) || 0
                    }));
                const counts = {};
                activeProfiles.forEach(p => { counts[p.id] = p.photoCount; });
                app.topUploadersCounts = counts;
                const totalAccounts = activeProfiles.length;
                const spotters = activeProfiles
                    .filter(p => p.photoCount > 0)
                    .sort((a, b) => (b.photoCount !== a.photoCount ? b.photoCount - a.photoCount : b.viewCount - a.viewCount));
                app.topUploaders = {};
                if (spotters[0]) app.topUploaders[spotters[0].id] = 1;
                if (spotters[1]) app.topUploaders[spotters[1].id] = 2;
                if (spotters[2]) app.topUploaders[spotters[2].id] = 3;
                const topSpotters = spotters.slice(0, 10);
                const adminManagers = activeProfiles
                    .filter(p => p.role === 'admin' || p.role === 'manager')
                    .sort((a, b) => {
                        if (a.role === 'manager' && b.role !== 'manager') return -1;
                        if (a.role !== 'manager' && b.role === 'manager') return 1;
                        if (b.photoCount !== a.photoCount) return b.photoCount - a.photoCount;
                        return b.viewCount - a.viewCount;
                    });
                const displayedIds = [...new Set([...topSpotters, ...adminManagers].map(u => u.id))];
                if (displayedIds.length > 0) {
                    try {
                        const { data: metaRows } = await window.sb
                            .from('profiles')
                            .select('id, reputation_score, created_at')
                            .in('id', displayedIds);
                        const metaMap = new Map((metaRows || []).map(m => [m.id, m]));
                        [...topSpotters, ...adminManagers].forEach(u => {
                            const m = metaMap.get(u.id);
                            if (m) {
                                u.reputation_score = m.reputation_score;
                                u.created_at = m.created_at;
                            }
                        });
                    } catch (e) {}
                }
                const otherCount = Math.max(0, totalAccounts - 10);
                app.leaderboard.render(topSpotters, adminManagers, otherCount);
            } catch (err) {
                container.innerHTML = `
                    <div class="bg-card border border-border rounded-2xl shadow-sm p-10 text-center text-red-500 font-medium">
                        <i class="fa-solid fa-triangle-exclamation text-2xl mb-2 block"></i>
                        Lỗi khi tải dữ liệu bảng xếp hạng: ${app.utils.escapeHtml(err?.message || 'Không rõ lỗi')}
                    </div>
                `;
            } finally {
                app.loadingBar.finish();
            }
        },
        render: (topSpotters, adminManagers, otherCount) => {
            const container = document.getElementById('leaderboard-content');
            if (!container) return;
            const oldHeader = container.previousElementSibling;
            if (oldHeader && oldHeader.innerHTML.includes('Top những spotter')) {
                oldHeader.remove();
            }
            const top1 = topSpotters[0];
            const top2 = topSpotters[1];
            const top3 = topSpotters[2];
            const headerHtml = `
                <div class="bg-card border border-border rounded-2xl p-6 md:p-10 mb-8 shadow-sm text-center relative overflow-hidden flex flex-col items-center justify-center">
                    <div class="w-16 h-16 bg-card text-foreground border border-border rounded-full flex items-center justify-center text-3xl mx-auto mb-4 shadow-sm">
                        <i class="fa-solid fa-ranking-star"></i>
                    </div>
                    <h2 class="text-2xl md:text-3xl font-bold text-foreground mb-2 tracking-tight">Bảng xếp hạng đóng góp</h2>
                    <p class="text-sm text-muted-foreground font-medium max-w-lg mx-auto leading-relaxed">
                        Vinh danh những Spotter xuất sắc nhất đã cống hiến xây dựng kho dữ liệu VNBUSARCHIVE.
                    </p>
                </div>
            `;
            const renderTopCard = (user, rank) => {
                if (!user) return '';
                const config = {
                    1: {
                        order: 'order-1 md:order-2', 
                        border: 'border-ring border-2 shadow-sm',
                        badgeStyle: 'bg-black text-white',
                        icon: '<i class="fa-solid fa-crown text-yellow-400"></i>',
                        title: 'TOP 1'
                    },
                    2: {
                        order: 'order-2 md:order-1',
                        border: 'border-border border shadow-sm',
                        badgeStyle: 'bg-muted text-foreground border border-border',
                        icon: '<i class="fa-solid fa-medal text-muted-foreground"></i>',
                        title: 'TOP 2'
                    },
                    3: {
                        order: 'order-3 md:order-3',
                        border: 'border-border border shadow-sm',
                        badgeStyle: 'bg-muted text-foreground border border-border',
                        icon: '<i class="fa-solid fa-award text-amber-700"></i>',
                        title: 'TOP 3'
                    }
                };
                const style = config[rank];
                const avatar = user.avatar_url ? app.utils.getProxiedUrl(user.avatar_url, 'avatar.jpg', 'avatar') : DEFAULT_AVATAR;
                return `
                    <div class="${style.order} flex-1 w-full min-w-0">
                        <div onclick="app.utils.navigate('/user/${encodeURIComponent(user.username)}')" 
                             class="cursor-pointer bg-card ${style.border} rounded-2xl p-6 flex flex-col items-center text-center group hover:border-ring transition-colors h-full relative">
                            <div class="inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-medium mb-5 ${style.badgeStyle}">
                                ${style.icon} ${style.title}
                            </div>
                            <div class="w-24 h-24 md:w-28 md:h-28 rounded-full overflow-hidden shrink-0 mx-auto border border-border bg-card shadow-inner mb-4 transition-transform">
                                <img loading="lazy" src="${avatar}" onerror="this.src='${DEFAULT_AVATAR}'" class="w-full h-full object-cover block">
                            </div>
                            <div class="font-semibold text-foreground text-xl md:text-2xl w-full truncate mb-2 transition-colors">${app.utils.cleanText(user.username)}</div>
                            <div class="flex items-center justify-center gap-1.5 flex-wrap mb-6 min-h-[20px]">
                                ${app.utils.getBadgesHTML(user.id, user.role, user.subroles, false, user)}
                            </div>
                            <div class="w-full border-t border-border pt-4 mt-auto grid grid-cols-2 gap-2 divide-x divide-border">
                                <div>
                                    <div class="font-semibold text-foreground text-xl leading-none mb-1 tabular-nums">${user.photoCount}</div>
                                    <div class="text-xs text-muted-foreground font-medium">Ảnh</div>
                                </div>
                                <div>
                                    <div class="font-semibold text-foreground text-xl leading-none mb-1 tabular-nums">${app.utils.formatCompact(user.viewCount)}</div>
                                    <div class="text-xs text-muted-foreground font-medium">Lượt xem</div>
                                </div>
                            </div>
                        </div>
                    </div>
                `;
            };
            const top3Html = (top1 || top2 || top3) ? `
                <div class="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-5 mb-10 items-stretch">
                    ${renderTopCard(top2, 2)}
                    ${renderTopCard(top1, 1)}
                    ${renderTopCard(top3, 3)}
                </div>
            ` : '';
            const restSpotters = topSpotters.slice(3, 10);
            const restHtml = restSpotters.length > 0 ? `
                <div class="bg-card border border-border rounded-2xl shadow-sm overflow-hidden mb-10">
                    <div class="divide-y divide-border">
                        ${restSpotters.map((user, idx) => {
                            const rank = idx + 4;
                            const avatar = user.avatar_url ? app.utils.getProxiedUrl(user.avatar_url, 'avatar.jpg', 'avatar') : DEFAULT_AVATAR;
                            return `
                                <div onclick="app.utils.navigate('/user/${encodeURIComponent(user.username)}')" 
                                     class="cursor-pointer px-5 md:px-6 py-4 flex items-center justify-between gap-3 hover:bg-accent transition-colors group">
                                    <div class="flex items-center gap-3 md:gap-4 min-w-0 flex-1">
                                        <div class="w-8 h-8 rounded-lg bg-muted border border-border text-foreground font-semibold text-sm flex items-center justify-center shrink-0 group-hover:bg-black group-hover:text-white transition-colors tabular-nums">
                                            #${rank}
                                        </div>
                                        <div class="w-10 h-10 md:w-12 md:h-12 rounded-full overflow-hidden shrink-0 border border-border bg-card">
                                            <img loading="lazy" src="${avatar}" onerror="this.src='${DEFAULT_AVATAR}'" class="w-full h-full object-cover block">
                                        </div>
                                        <div class="min-w-0 flex-1">
                                            <div class="font-semibold text-foreground text-sm md:text-base truncate transition-colors">${app.utils.cleanText(user.username)}</div>
                                            <div class="flex items-center gap-1.5 mt-1 flex-wrap">
                                                ${app.utils.getBadgesHTML(user.id, user.role, user.subroles, false, user)}
                                            </div>
                                        </div>
                                    </div>
                                    <div class="text-right shrink-0">
                                        <div class="font-semibold text-foreground text-base md:text-lg leading-none mb-1 tabular-nums">${user.photoCount}</div>
                                        <div class="text-xs text-muted-foreground font-medium tabular-nums">${app.utils.formatCompact(user.viewCount)} lượt xem</div>
                                    </div>
                                </div>
                            `;
                        }).join('')}
                    </div>
                </div>
            ` : '';
            const adminManagersHtml = adminManagers.length > 0 ? `
                <div class="mb-10">
                    <div class="flex items-center gap-3 mb-5">
                        <h3 class="font-semibold text-sm text-foreground"><i class="fa-solid fa-user-shield mr-1.5 text-muted-foreground"></i> Đội ngũ quản trị</h3>
                        <div class="h-px bg-secondary flex-1"></div>
                    </div>
                    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 md:gap-4">
                        ${adminManagers.map(user => {
                            const avatar = user.avatar_url ? app.utils.getProxiedUrl(user.avatar_url, 'avatar.jpg', 'avatar') : DEFAULT_AVATAR;
                            return `
                                <div onclick="app.utils.navigate('/user/${encodeURIComponent(user.username)}')" 
                                     class="cursor-pointer bg-card border border-border rounded-xl p-4 shadow-sm hover:border-ring transition-colors flex items-center gap-3 md:gap-4 group">
                                    <div class="w-12 h-12 rounded-full overflow-hidden shrink-0 border border-border bg-card">
                                        <img loading="lazy" src="${avatar}" onerror="this.src='${DEFAULT_AVATAR}'" class="w-full h-full object-cover block">
                                    </div>
                                    <div class="min-w-0 flex-1">
                                        <div class="font-semibold text-foreground text-sm truncate transition-colors">${app.utils.cleanText(user.username)}</div>
                                        <div class="mt-1 flex items-center gap-1 flex-wrap">${app.utils.getBadgesHTML(user.id, user.role, user.subroles, false, user)}</div>
                                    </div>
                                    <div class="text-right shrink-0 border-l border-border pl-3 md:pl-4">
                                        <div class="font-semibold text-foreground text-sm leading-none mb-1 tabular-nums">${user.photoCount}</div>
                                        <div class="text-xs text-muted-foreground font-medium">Ảnh</div>
                                    </div>
                                </div>
                            `;
                        }).join('')}
                    </div>
                </div>
            ` : '';
            const footerHtml = `
                <div class="text-center py-6">
                    <p class="text-[13px] font-medium text-muted-foreground">
                        Cùng với <span class="text-foreground font-semibold tabular-nums">${otherCount}</span> thành viên khác.
                    </p>
                    <p class="text-sm font-semibold text-foreground mt-1">
                        Cảm ơn mọi sự đóng góp của các bạn
                    </p>
                </div>
            `;
            container.innerHTML = headerHtml + top3Html + restHtml + adminManagersHtml + footerHtml;
        }
    }
});
