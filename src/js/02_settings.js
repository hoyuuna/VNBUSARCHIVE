Object.assign(window.app, {
    notifications: { init: ()=>{}, add: async ()=>{} },

    settings: {
                search: (query, inputId = 'set-search-input-main', sugId = 'set-search-sug-main') => {
                    const box = document.getElementById(sugId);
                    if (!query.trim()) {
                        box.classList.remove('active');
                        return;
                    }
                    const keywords = [
                        { text: "Tùy chỉnh hồ sơ", tab: "profile", parent: "account", icon: "fa-user-pen" },
                        { text: "Avatar", tab: "profile", parent: "account", icon: "fa-user-pen" },
                        { text: "Đổi tên", tab: "profile", parent: "account", icon: "fa-user-pen" },
                        { text: "Bảo mật", tab: "security", parent: "account", icon: "fa-shield-halved" },
                        { text: "Xác thực 2 bước (2FA)", tab: "security", parent: "account", icon: "fa-shield-halved" },
                        { text: "2FA", tab: "security", parent: "account", icon: "fa-shield-halved" },
                        { text: "Mật khẩu", tab: "security", parent: "account", icon: "fa-shield-halved" },
                        { text: "Email", tab: "security", parent: "account", icon: "fa-shield-halved" },
                        { text: "Mã User ID", tab: "security", parent: "account", icon: "fa-shield-halved" },
                        { text: "API Key", tab: "security", parent: "account", icon: "fa-key" },
                        { text: "Liên kết tài khoản", tab: "links", parent: "account", icon: "fa-link" },
                        { text: "Google", tab: "links", parent: "account", icon: "fa-link" },
                        { text: "Discord", tab: "links", parent: "account", icon: "fa-link" },
                        { text: "Danh hiệu", tab: "badges", parent: "main", icon: "fa-medal" },
                        { text: "Role", tab: "badges", parent: "main", icon: "fa-discord" },
                        { text: "Cá nhân hóa", tab: "preference", parent: "main", icon: "fa-layer-group" },
                        { text: "Xe buýt", tab: "preference", parent: "main", icon: "fa-layer-group" },
                        { text: "Xe khách", tab: "preference", parent: "main", icon: "fa-layer-group" },
                        { text: "Gợi ý thông minh", tab: "preference", parent: "main", icon: "fa-layer-group" },
                        { text: "Cài đặt thông báo", tab: "notifications", parent: "account", icon: "fa-bell" },
                        { text: "Bật tắt thông báo", tab: "notifications", parent: "account", icon: "fa-bell" },
                    ];
                    const lowerQ = app.utils.cleanText(query.toLowerCase());
                    const words = lowerQ.split(/\s+/);
                    const results = keywords.filter(k => {
                        const target = k.text.toLowerCase();
                        return words.every(w => target.includes(w));
                    });
                    if (results.length > 0) {
                        box.innerHTML = results.map(r => `
                            <div class="suggestion-item border-b border-border last:border-0 flex items-center gap-3 py-3"
                                 onmousedown="event.preventDefault(); app.settings.jumpTo('${r.tab}', '${r.parent}'); document.getElementById('${inputId}').value=''; document.getElementById('${sugId}').classList.remove('active');">
                                <div class="w-8 h-8 rounded bg-muted flex items-center justify-center text-muted-foreground shrink-0"><i class="${r.icon.includes('discord') ? 'fa-brands' : 'fa-solid'} ${r.icon}"></i></div>
                                <div class="text-[13px] text-foreground font-medium leading-snug">${r.text}</div>
                            </div>
                        `).join('');
                        box.classList.add('active');
                    } else {
                        box.innerHTML = `<div class="p-4 text-xs text-muted-foreground text-center"><i class="fa-solid fa-magnifying-glass mr-1"></i> Không tìm thấy cài đặt nào phù hợp.</div>`;
                        box.classList.add('active');
                    }
                },
                jumpTo: (tab, parent) => {
                    app.settings.closeAccountMenu(true);
                    if (parent === 'account') app.settings.openAccountMenu(false);
                    app.settings.switchTab(tab);
                },
                openAccountMenu: (autoSelect = true) => {
                    const main = document.getElementById('set-menu-main');
                    const acc = document.getElementById('set-menu-account');
                    main.classList.add('hidden');
                    main.classList.remove('flex');
                    acc.classList.remove('hidden');
                    acc.classList.add('flex', 'slide-left-enter');
                    acc.classList.remove('slide-right-enter');
                    if (autoSelect) app.settings.switchTab('profile');
                },
                closeAccountMenu: (instant = false) => {
                    const main = document.getElementById('set-menu-main');
                    const acc = document.getElementById('set-menu-account');
                    if (instant) {
                        acc.classList.add('hidden');
                        acc.classList.remove('flex', 'slide-left-enter', 'slide-right-enter');
                        main.classList.remove('hidden', 'slide-left-enter', 'slide-right-enter');
                        main.classList.add('flex');
                    } else {
                        acc.classList.add('hidden');
                        acc.classList.remove('flex');
                        main.classList.remove('hidden');
                        main.classList.add('flex', 'slide-right-enter');
                        main.classList.remove('slide-left-enter');
                    }
                },
                open: async (targetTab = null, targetParent = null) => {
                    const modal = document.getElementById('settings-modal');
                    const content = document.getElementById('settings-content');
                    app.ui.toggleUserMenu(false);
                    app.settings.closeAccountMenu(true);
                    if (targetParent === 'account') app.settings.openAccountMenu(false);

                    if (app.user) {
                        document.querySelectorAll('.account-only-btn').forEach(el => el.style.display = '');
                        if (app.user.email) {
                            const currentEmailEl = document.getElementById('set-current-email');
                            if (currentEmailEl) currentEmailEl.innerText = app.user.email;
                        }
                        const usernameInput = document.getElementById('set-new-username');
                        if (usernameInput && app.username) usernameInput.value = app.username;
                        app.settings.switchTab(targetTab || 'preference');
                        app.settings.loadIdentities();
                        const avatarImg = document.getElementById('set-avatar-img');
                        try {
                            const { data: profile } = await window.sb.from('profiles').select('username, avatar_url, preferences').eq('id', app.user.id).single();
                            if (usernameInput) {
                                usernameInput.value = (profile && profile.username) ? profile.username : (app.username || '');
                            }
                            if (profile && profile.avatar_url) {
                                const safeUrl = profile.avatar_url.replace(/"/g, '');
                                avatarImg.src = app.utils.getProxiedUrl(safeUrl, 'avatar.jpg', 'avatar');
                            } else {
                                avatarImg.src = DEFAULT_AVATAR;
                            }
                            const contactInput = document.getElementById('set-contact-email');
                            if (contactInput) {
                                contactInput.value = (profile && profile.preferences && profile.preferences.contact_email) ? profile.preferences.contact_email : '';
                            }
                        } catch (e) {
                            avatarImg.src = app.user.user_metadata?.avatar_url ? app.utils.getProxiedUrl(app.user.user_metadata.avatar_url, 'avatar.jpg', 'avatar') : DEFAULT_AVATAR;
                        }
                        avatarImg.onerror = () => { avatarImg.src = DEFAULT_AVATAR; };
                    } else {
                        document.querySelectorAll('.account-only-btn').forEach(el => el.style.display = 'none');
                        app.settings.switchTab(targetTab || 'preference');
                        app.preference.updateUI();
                    }
                    modal.classList.remove('hidden');
                    app.ui.lockScroll();
                    setTimeout(() => {
                        content.classList.remove('opacity-0', 'scale-95');
                        content.classList.add('opacity-100', 'scale-100');
                    }, 10);
                },
                close: () => {
                    const modal = document.getElementById('settings-modal');
                    const content = document.getElementById('settings-content');
                    content.classList.remove('opacity-100', 'scale-100');
                    content.classList.add('opacity-0', 'scale-95');
                    setTimeout(() => {
                        modal.classList.add('hidden');
                        app.ui.unlockScroll();
                    }, 200);
                },
                switchTab: (tab) => {
                    const tabs = ['blank', 'profile', 'security', 'links', 'badges', 'preference', 'app'];
                    const activeClasses = ['bg-black', 'text-white', 'border-black', 'shadow-sm'];
                    const inactiveClasses = ['bg-card', 'text-foreground', 'hover:bg-accent', 'border-border'];
                    tabs.forEach(t => {
                        const btn = document.getElementById('set-tab-' + t);
                        const content = document.getElementById('set-content-' + t);
                        if(!btn || !content) return;
                        if(t === tab) {
                            btn.classList.remove(...inactiveClasses);
                            btn.classList.add(...activeClasses);
                            content.classList.remove('hidden');
                            content.classList.add('block');
                            if (t === 'profile') {
                                const usernameInput = document.getElementById('set-new-username');
                                if (usernameInput && !usernameInput.value && app.username) {
                                    usernameInput.value = app.username;
                                }
                            }
                            if (t === 'preference') {
                                app.preference.tempSelection = app.preference.current || 'both';
                                app.preference.updateUI();
                            }
                        } else {
                            btn.classList.remove(...activeClasses);
                            btn.classList.add(...inactiveClasses);
                            content.classList.add('hidden');
                            content.classList.remove('block');
                        }
                    });
                    if (tab === 'security') {
                        if (app.twofa && app.twofa.loadSettingsUI) app.twofa.loadSettingsUI();
                        if (app.apiKeys && app.apiKeys.loadSettingsUI) app.apiKeys.loadSettingsUI();
                    }
                    if (tab === 'links') {
                        app.settings.loadIdentities();
                        if (app.settings.loadDiscordVerifyStatus) app.settings.loadDiscordVerifyStatus();
                    }
                    if (tab === 'badges') {
                        app.settings.loadBadges();
                        app.settings.loadWebBadges();
                    }
                },
                loadDiscordVerifyStatus: async () => {
                    const actionBtn = document.getElementById('discord-verify-action');
                    if (!actionBtn) return;
                    actionBtn.innerHTML = `<button disabled class="px-4 py-2 bg-secondary text-muted-foreground text-xs font-bold rounded cursor-not-allowed border border-border whitespace-nowrap"><span class="tracker-dots tracker-dots-sm" aria-hidden="true"><span></span><span></span><span></span></span></button>`;
                    try {
                        const { data: { session } } = await window.sb.auth.getSession();
                        if (!session) return;
                        const { count } = await window.sb.from('photos').select('*', { count: 'exact', head: true }).eq('uploader_id', app.user.id).eq('status', 'approved');
                        const res = await fetch('/api/discord', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${session.access_token}` },
                            body: JSON.stringify({ action: 'status' })
                        });
                        const data = await res.json();
                        if (!data.linked) {
                            actionBtn.innerHTML = `<button onclick="app.settings.jumpTo('badges', 'main')" class="px-4 py-2 bg-black text-white text-xs font-bold rounded transition shadow-sm border border-black whitespace-nowrap">Liên kết Discord</button>`;
                            return;
                        }
                        if (!data.inServer) {
                            actionBtn.innerHTML = `<a href="https://discord.com/invite/BNWyqbuvwq" target="_blank" class="px-4 py-2 bg-black text-white text-xs font-bold rounded-md transition shadow-sm border border-black whitespace-nowrap inline-block text-center">Tham gia Server</a>`;
                            return;
                        }
                        const isClaimed = data.claimedRoles && data.claimedRoles.includes('1519296926477058203');
                        const isEligible = (count || 0) >= 1;
                        if (isClaimed) {
                            actionBtn.innerHTML = `<button disabled class="px-4 py-2 bg-muted text-muted-foreground text-xs font-bold rounded cursor-not-allowed border border-border whitespace-nowrap"><i class="fa-solid fa-check mr-1"></i> Đã xác minh</button>`;
                        } else if (isEligible) {
                            actionBtn.innerHTML = `<button id="btn-claim-discord-1" onclick="app.settings.claimDiscordVerify()" class="px-4 py-2 bg-black text-white text-xs font-bold rounded transition shadow-sm border border-black whitespace-nowrap">Xác minh ngay</button>`;
                        } else {
                            actionBtn.innerHTML = `<button disabled class="px-4 py-2 bg-card text-muted-foreground text-xs font-bold rounded cursor-not-allowed border border-border whitespace-nowrap"><i class="fa-solid fa-lock mr-1"></i> Chưa đủ đ/k</button>`;
                        }
                    } catch (err) {
                        actionBtn.innerHTML = `<p class="text-xs text-red-500">Lỗi: ${err.message}</p>`;
                    }
                },
                claimDiscordVerify: async () => {
                    const btn = document.getElementById('btn-claim-discord-1');
                    if (btn) btn.innerHTML = `<span class="tracker-dots tracker-dots-sm" aria-hidden="true"><span></span><span></span><span></span></span>`;
                    try {
                        const { data: { session } } = await window.sb.auth.getSession();
                        const res = await fetch('/api/discord', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${session.access_token}` },
                            body: JSON.stringify({ action: 'claim', tier: 1 })
                        });
                        const data = await res.json();
                        if (res.ok) {
                            app.ui.showAlert(data.message || 'Xác minh Discord thành công!');
                            app.settings.loadDiscordVerifyStatus();
                        } else {
                            app.ui.showAlert(data.error || 'Lỗi xác minh.');
                            app.settings.loadDiscordVerifyStatus();
                        }
                    } catch (err) {
                        app.ui.showAlert('Lỗi: ' + err.message);
                        app.settings.loadDiscordVerifyStatus();
                    }
                },
                loadIdentities: async () => {
                    const container = document.getElementById('linked-accounts-container');
                    if(!app.user) return;
                    try {
                        const { data: { user }, error } = await window.sb.auth.getUser();
                        if (error || !user) throw error;
                        const identities = user.identities || [];
                        const providers = identities.map(id => id.provider);
                        const renderProvider = (name, iconClass, providerKey) => {
                            const isLinked = providers.includes(providerKey);
                            const identity = identities.find(id => id.provider === providerKey);
                            const identityId = identity ? (identity.id || identity.identity_id) : null;
                            return `
                            <div class="flex flex-col sm:flex-row sm:items-center justify-between p-3 border border-border rounded-md bg-card gap-3">
                                <div class="flex items-center gap-3">
                                    <div class="w-8 h-8 rounded-full bg-muted border border-border text-foreground flex items-center justify-center text-base shrink-0">
                                        <i class="${iconClass}"></i>
                                    </div>
                                    <div>
                                        <p class="font-bold text-sm text-foreground">${name}</p>
                                        <p class="text-[10px] ${isLinked ? 'text-foreground font-bold' : 'text-muted-foreground'}">${isLinked ? '<i class="fa-solid fa-check mr-1"></i> Đã liên kết' : 'Chưa liên kết'}</p>
                                    </div>
                                </div>
                                <div>
                                    ${isLinked
                                        ? `<button onclick="app.settings.unlinkIdentity('${identityId}', '${name}')" class="w-full sm:w-auto text-xs font-bold text-foreground bg-card border border-border px-4 py-2 rounded-md hover:bg-accent transition shadow-sm">Hủy liên kết</button>`
                                        : `<button onclick="app.settings.linkIdentity('${providerKey}')" class="w-full sm:w-auto text-xs font-bold bg-black text-white px-4 py-2 rounded-md transition shadow-sm">Thêm liên kết</button>`
                                    }
                                </div>
                            </div>
                            `;
                        };
                        container.innerHTML =
                            renderProvider('Google', 'fa-brands fa-google', 'google') +
                            renderProvider('Discord', 'fa-brands fa-discord', 'discord') +
                            renderProvider('GitHub', 'fa-brands fa-github', 'github');
                    } catch (err) {
                        container.innerHTML = `<p class="text-xs text-red-500">Lỗi lấy thông tin liên kết: ${err.message}</p>`;
                    }
                },
                linkIdentity: async (provider) => {
                    try {
                        const { error } = await window.sb.auth.linkIdentity({
                            provider: provider,
                            options: { redirectTo: window.location.origin }
                        });
                        if (error) throw error;
                    } catch (err) {
                        app.ui.showAlert("Lỗi liên kết: " + err.message);
                    }
                },
                unlinkIdentity: async (identityId, providerName) => {
                    app.ui.showAlert(
                        `Bạn có chắc chắn muốn hủy liên kết tài khoản ${providerName}? Bạn sẽ không thể đăng nhập bằng nền tảng này nữa. Nếu đã được cấp danh hiệu thông qua nền tảng này, chúng cũng sẽ bị thu hồi.`,
                        async () => {
                            try {
                                const { data: { session } } = await window.sb.auth.getSession();
                                if (!session) throw new Error("Chưa đăng nhập");

                                // Call backend API to revoke roles/badges before unlinking
                                const apiRes = await fetch('/api/unlink', {
                                    method: 'POST',
                                    headers: {
                                        'Content-Type': 'application/json',
                                        'Authorization': `Bearer ${session.access_token}`
                                    },
                                    body: JSON.stringify({ provider: providerName.toLowerCase() })
                                });
                                
                                if (!apiRes.ok) {
                                    const apiData = await apiRes.json();
                                    console.error("Lỗi thu hồi quyền backend:", apiData.error);
                                    // Vẫn tiếp tục thực hiện unlink Identity dù backend có lỗi
                                }

                                const { error } = await window.sb.auth.unlinkIdentity({ identity_id: identityId });
                                if (error) throw error;

                                app.ui.showAlert(`Đã hủy liên kết với ${providerName} thành công!`);
                                app.settings.loadIdentities();
                            } catch (err) {
                                app.ui.showAlert("Lỗi hủy liên kết: " + err.message);
                            }
                        },
                        () => {},
                        { btnOkText: "Hủy liên kết", btnCancelText: "Đóng", title: "Xác nhận" }
                    );
                },
                claimWebBadge: async () => {
                    const btn = document.getElementById('web-req-claim-action');
                    if (btn) btn.innerHTML = `<span class="tracker-dots tracker-dots-sm" aria-hidden="true"><span></span><span></span><span></span></span>`;
                    try {
                        const { data: { session } } = await window.sb.auth.getSession();
                        const res = await fetch('/api/github', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${session.access_token}` },
                            body: JSON.stringify({ action: 'claim' })
                        });
                        const data = await res.json();
                        if (res.ok) {
                            app.ui.showAlert(data.message || 'Nhận danh hiệu thành công!');
                            app.settings.loadWebBadges();
                        } else {
                            app.ui.showAlert(data.error || 'Lỗi nhận danh hiệu.');
                            app.settings.loadWebBadges();
                        }
                    } catch (err) {
                        app.ui.showAlert('Lỗi: ' + err.message);
                        app.settings.loadWebBadges();
                    }
                },
                loadWebBadges: async () => {
                    const loading = document.getElementById('web-badge-loading');
                    const claimBox = document.getElementById('web-badge-claim-list');
                    
                    if (loading) loading.classList.remove('hidden');
                    if (claimBox) claimBox.classList.add('hidden');
                    
                    try {
                        const { data: { session } } = await window.sb.auth.getSession();
                        if (!session) return;
                        
                        const res = await fetch('/api/github', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${session.access_token}` },
                            body: JSON.stringify({ action: 'status' })
                        });
                        const data = await res.json();
                        
                        if (loading) loading.classList.add('hidden');
                        if (claimBox) claimBox.classList.remove('hidden');
                        
                        const claimActionContainer = document.getElementById('web-req-claim-action-container');
                        
                        if (data.isDev) {
                            if (claimActionContainer) {
                                claimActionContainer.innerHTML = `<button disabled class="px-4 py-2 bg-muted text-muted-foreground text-xs font-bold rounded cursor-not-allowed border border-border whitespace-nowrap"><i class="fa-solid fa-check mr-1"></i> Đã nhận</button>`;
                            }
                            return;
                        }
                        
                        if (data.linked) {
                            if (claimActionContainer) {
                                claimActionContainer.innerHTML = `<button id="web-req-claim-action" onclick="app.settings.claimWebBadge()" class="px-4 py-2 bg-black text-white text-xs font-bold rounded transition shadow-sm whitespace-nowrap w-full sm:w-auto">Xác minh ngay</button>`;
                            }
                        } else {
                            if (claimActionContainer) {
                                claimActionContainer.innerHTML = `<button onclick="app.settings.switchTab('links')" class="px-4 py-2 bg-black text-white text-xs font-bold rounded transition shadow-sm whitespace-nowrap w-full sm:w-auto">Liên kết GitHub</button>`;
                            }
                        }
                    } catch (err) {
                        if (loading) {
                            loading.innerHTML = `<p class="text-xs text-red-500">Lỗi: ${err.message}</p>`;
                            loading.classList.remove('hidden');
                        }
                    }
                },
                loadBadges: async () => {
                    const loading = document.getElementById('badge-loading');
                    const reqBox = document.getElementById('badge-requirements');
                    const claimBox = document.getElementById('badge-claim-list');
                    loading.classList.remove('hidden');
                    reqBox.classList.add('hidden');
                    claimBox.classList.add('hidden');
                    try {
                        const { data: { session } } = await window.sb.auth.getSession();
                        const token = session?.access_token;
                        if (!token) throw new Error("Chưa đăng nhập");
                        const res = await fetch('/api/discord', {
                            method: 'POST',
                            headers: {
                                'Content-Type': 'application/json',
                                'Authorization': `Bearer ${token}`
                            },
                            body: JSON.stringify({ action: 'status' })
                        });
                        const data = await res.json();
                        app.customRoleDetails = data.customRoleDetails || null;
                        if (!data.linked || !data.inServer) {
                            loading.classList.add('hidden');
                            reqBox.classList.remove('hidden');
                            const reqLinkContainer = document.getElementById('req-link-container');
                            const reqLinkStatus = document.getElementById('req-link-status');
                            const reqLinkAction = document.getElementById('req-link-action');
                            const reqServerContainer = document.getElementById('req-server-container');
                            const reqServerStatus = document.getElementById('req-server-status');
                            const reqServerAction = document.getElementById('req-server-action');
                            const incompleteClasses = ['bg-red-50', 'border', 'border-red-200'];
                            const completeClasses = ['bg-green-50', 'border', 'border-green-200'];
                            if (data.linked) {
                                reqLinkContainer.classList.add(...completeClasses);
                                reqLinkContainer.classList.remove(...incompleteClasses);
                                reqLinkStatus.className = 'flex items-center gap-3 text-sm font-medium text-green-800';
                                reqLinkStatus.innerHTML = `<i class="fa-solid fa-check-circle w-5 text-center text-green-600"></i> <span>Đã liên kết tài khoản Discord</span>`;
                                reqLinkAction.classList.add('hidden');
                            } else {
                                reqLinkContainer.classList.add(...incompleteClasses);
                                reqLinkContainer.classList.remove(...completeClasses);
                                reqLinkStatus.className = 'flex items-center gap-3 text-sm font-medium text-red-800';
                                reqLinkStatus.innerHTML = `<i class="fa-solid fa-times-circle w-5 text-center text-red-600"></i> <span>Chưa liên kết tài khoản Discord</span>`;
                                reqLinkAction.classList.remove('hidden');
                            }
                            if (data.inServer) {
                                reqServerContainer.classList.add(...completeClasses);
                                reqServerContainer.classList.remove(...incompleteClasses);
                                reqServerStatus.className = 'flex items-center gap-3 text-sm font-medium text-green-800';
                                reqServerStatus.innerHTML = `<i class="fa-solid fa-check-circle w-5 text-center text-green-600"></i> <span>Đã tham gia Server</span>`;
                                reqServerAction.classList.add('hidden');
                            } else {
                                reqServerContainer.classList.add(...incompleteClasses);
                                reqServerContainer.classList.remove(...completeClasses);
                                reqServerStatus.className = 'flex items-center gap-3 text-sm font-medium text-red-800';
                                reqServerStatus.innerHTML = `<i class="fa-solid fa-times-circle w-5 text-center text-red-600"></i> <span>Chưa tham gia Server VNBUSARCHIVE</span>`;
                                reqServerAction.classList.remove('hidden');
                            }
                            return;
                        }
                        const { count } = await window.sb.from('photos')
                            .select('*', { count: 'exact', head: true })
                            .eq('uploader_id', app.user.id)
                            .eq('status', 'approved');
                        document.getElementById('badge-photo-count').innerText = count || 0;
const ROLE_MAP_FRONTEND = {
    50: '1506239795175620728',
    100: '1505158627747561482',
    200: '1505158752372920320',
    500: '1505158986725462078',
    1000: '1505159111686488164'
};
const tiers = [50, 100, 200, 500, 1000, 2000];
const grid = document.getElementById('badges-grid');
grid.innerHTML = tiers.map(tier => {
    if (tier === 2000) {
        const hasCustomRole = !!data.customRoleId;
        const isEligible = (count || 0) >= 2000;
        let btnHtml = '';
        if (hasCustomRole) {
            btnHtml = `<button onclick="app.openCustomRolePrompt(true)" class="px-4 py-2 bg-muted text-foreground text-xs font-bold rounded-md border border-border hover:bg-accent transition whitespace-nowrap"><i class="fa-solid fa-pen mr-1"></i> Sửa Role</button>`;
        } else if (isEligible) {
            btnHtml = `<button onclick="app.openCustomRolePrompt(false)" class="px-4 py-2 bg-black text-white text-xs font-bold rounded-md transition shadow-sm whitespace-nowrap">Tạo Role Riêng</button>`;
        } else {
            btnHtml = `<button disabled class="px-4 py-2 bg-card text-muted-foreground text-xs font-bold rounded-md cursor-not-allowed border border-border whitespace-nowrap"><i class="fa-solid fa-lock mr-1"></i> Chưa đủ đ/k</button>`;
        }
        return `
        <div class="flex items-center justify-between p-3 border border-border rounded-md bg-card">
            <div class="flex items-center gap-3 overflow-hidden">
                <div class="w-10 h-10 rounded-full bg-muted border border-border flex items-center justify-center text-lg text-foreground shrink-0">
                    <i class="fa-solid fa-wand-magic-sparkles"></i>
                </div>
                <div class="overflow-hidden">
                    <p class="font-bold text-sm text-foreground truncate">Cột mốc 2000 ảnh</p>
                    <p class="text-[10px] text-muted-foreground">Đặc quyền tạo Role Custom riêng biệt.</p>
                </div>
            </div>
            <div>${btnHtml}</div>
        </div>`;
    }
    const roleId = ROLE_MAP_FRONTEND[tier];
    const isClaimed = data.claimedRoles.includes(roleId);
    const isEligible = (count || 0) >= tier;
    let btnHtml = '';
    if (isClaimed) {
        btnHtml = `<button disabled class="px-4 py-2 bg-muted text-muted-foreground text-xs font-bold rounded cursor-not-allowed border border-border whitespace-nowrap"><i class="fa-solid fa-check mr-1"></i> Đã nhận</button>`;
    } else if (isEligible) {
        btnHtml = `<button id="btn-claim-${tier}" onclick="app.settings.claimBadge(${tier})" class="px-4 py-2 bg-black text-white text-xs font-bold rounded transition shadow-sm border border-black whitespace-nowrap">Nhận Role</button>`;
    } else {
        btnHtml = `<button disabled class="px-4 py-2 bg-card text-muted-foreground text-xs font-bold rounded cursor-not-allowed border border-border whitespace-nowrap"><i class="fa-solid fa-lock mr-1"></i> Chưa đủ đ/k</button>`;
    }
    return `
    <div class="flex items-center justify-between p-3 border border-border rounded-md bg-card">
        <div class="flex items-center gap-3 overflow-hidden">
            <div class="w-10 h-10 rounded-full bg-muted border border-border flex items-center justify-center text-lg text-foreground shrink-0">
                <i class="fa-solid fa-medal"></i>
            </div>
            <div class="overflow-hidden">
                <p class="font-bold text-sm text-foreground truncate">Cột mốc ${tier} ảnh</p>
                <p class="text-[10px] text-muted-foreground">Yêu cầu: Đóng góp ${tier}+ ảnh được duyệt.</p>
            </div>
        </div>
        <div>${btnHtml}</div>
    </div>`;
}).join('');
                        loading.classList.add('hidden');
                        claimBox.classList.remove('hidden');
                    } catch (err) {
                        loading.innerHTML = `<span class="text-red-500"><i class="fa-solid fa-triangle-exclamation"></i> Lỗi: ${err.message}</span>`;
                    }
                },
                claimBadge: async (tier) => {
                    const btn = document.getElementById(`btn-claim-${tier}`);
                    const originalText = btn.innerHTML;
                    btn.innerHTML = '<span class="tracker-dots tracker-dots-sm" aria-hidden="true"><span></span><span></span><span></span></span>';
                    btn.disabled = true;
                    try {
                        const { data: { session } } = await window.sb.auth.getSession();
                        const token = session?.access_token;
                        const res = await fetch('/api/discord', {
                            method: 'POST',
                            headers: {
                                'Content-Type': 'application/json',
                                'Authorization': `Bearer ${token}`
                            },
                            body: JSON.stringify({ action: 'claim', tier: tier })
                        });
                        const data = await res.json();
                        if (!res.ok) throw new Error(data.error || 'Lỗi không xác định');
                        app.toast.show('success', 'Thành công', data.message || "Đã nhận Role thành công!");
                        app.settings.loadBadges();
                    } catch (err) {
                        app.ui.showAlert("Lỗi: " + err.message);
                        btn.innerHTML = originalText;
                        btn.disabled = false;
                    }
}
                },

    apiKeys: {
        _lastCreatedRawKey: null,

        loadSettingsUI: async () => {
            const body = document.getElementById('set-apikey-body');
            if (!body) return;
            if (!app.beta || !app.beta.has('public_api_keys')) return;

            body.innerHTML = '<p class="text-xs text-muted-foreground"><span class="tracker-dots tracker-dots-sm" aria-hidden="true"><span></span><span></span><span></span></span> Đang tải...</p>';
            try {
                const { data: { session } } = await window.sb.auth.getSession();
                if (!session?.access_token) {
                    body.innerHTML = '<p class="text-xs text-muted-foreground">Vui lòng đăng nhập để quản lý API Key.</p>';
                    return;
                }
                const res = await fetch('/api/keys', {
                    method: 'GET',
                    headers: { 'Authorization': `Bearer ${session.access_token}` }
                });
                const json = await res.json();
                if (!res.ok) throw new Error(json.error || 'Không thể tải API Key.');

                const keys = Array.isArray(json.keys) ? json.keys : [];
                let html = '';

                if (app.apiKeys._lastCreatedRawKey) {
                    const raw = app.apiKeys._lastCreatedRawKey;
                    html += `
                        <div class="mb-3 p-3 rounded-md border" style="background: var(--tone-amber-soft); border-color: var(--tone-amber-border);">
                            <p class="text-xs font-semibold mb-1.5" style="color: var(--tone-amber-text);">Lưu lại API Key ngay - chỉ hiển thị một lần duy nhất</p>
                            <div class="flex items-center gap-2">
                                <code class="flex-1 text-xs font-mono px-2.5 py-2 rounded bg-card border border-border text-foreground break-all select-all">${app.utils.escapeHtml(raw)}</code>
                                <button type="button" onclick="app.apiKeys.copyNewKey()" class="bg-black text-white px-3 py-2 text-xs font-medium rounded-md shrink-0">Sao chép</button>
                            </div>
                        </div>
                    `;
                }

                if (keys.length > 0) {
                    const k = keys[0];
                    const used = Number(k.daily_used || 0);
                    const limit = Number(k.daily_limit || 1000);
                    const createdStr = k.created_at ? new Date(k.created_at).toLocaleDateString('vi-VN') : '';
                    html += `
                        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 rounded-md border border-border bg-muted/40">
                            <div class="min-w-0">
                                <p class="text-xs font-semibold text-foreground truncate">${app.utils.escapeHtml(k.name || 'API Key')}</p>
                                <p class="text-[11px] font-mono text-muted-foreground mt-0.5">${app.utils.escapeHtml(k.key_prefix)}••••••••••••••••</p>
                                <p class="text-[11px] text-muted-foreground mt-1">Hôm nay: <b class="text-foreground">${used.toLocaleString('vi-VN')} / ${limit.toLocaleString('vi-VN')}</b>${createdStr ? ` - Tạo ngày ${createdStr}` : ''}</p>
                            </div>
                            <button type="button" onclick="app.apiKeys.revoke('${app.utils.escapeJsAttr(k.id)}', this)" class="px-3.5 py-2 text-xs font-medium rounded-md border shrink-0" style="background: var(--tone-red-soft); border-color: var(--tone-red-border); color: var(--tone-red-text);">Thu hồi key</button>
                        </div>
                    `;
                } else if (!json.email_verified) {
                    html += '<p class="text-xs text-muted-foreground">Tài khoản cần xác minh email trước khi tạo API Key.</p>';
                } else {
                    html += `
                        <div class="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                            <input type="text" id="set-apikey-name" maxlength="50" placeholder="Tên gợi nhớ (VD: Discord Bot)" class="flex-1 border border-border p-2.5 text-sm rounded-md focus:outline-none">
                            <button type="button" onclick="app.apiKeys.create(this)" class="bg-black text-white px-4 py-2.5 text-xs font-medium rounded-md shrink-0">Tạo API Key</button>
                        </div>
                    `;
                }

                body.innerHTML = html;
            } catch (err) {
                body.innerHTML = `<p class="text-xs text-red-500">${app.utils.escapeHtml(err.message || 'Lỗi tải API Key.')}</p>`;
            }
        },

        create: async (btn) => {
            const nameInput = document.getElementById('set-apikey-name');
            const name = (nameInput ? nameInput.value.trim() : '') || 'API Key';
            const origHtml = btn.innerHTML;
            btn.disabled = true;
            btn.innerHTML = '<span class="tracker-dots tracker-dots-sm" aria-hidden="true"><span></span><span></span><span></span></span>';
            try {
                const { data: { session } } = await window.sb.auth.getSession();
                const res = await fetch('/api/keys', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${session?.access_token}`
                    },
                    body: JSON.stringify({ name })
                });
                const json = await res.json();
                if (!res.ok) throw new Error(json.error || 'Không thể tạo API Key.');
                app.apiKeys._lastCreatedRawKey = json.key || null;
                app.toast.show('success', 'Thành công', 'Đã tạo API Key mới.');
                await app.apiKeys.loadSettingsUI();
            } catch (err) {
                app.ui.showAlert(err.message || 'Không thể tạo API Key.');
                btn.disabled = false;
                btn.innerHTML = origHtml;
            }
        },

        copyNewKey: async () => {
            if (!app.apiKeys._lastCreatedRawKey) return;
            try {
                await navigator.clipboard.writeText(app.apiKeys._lastCreatedRawKey);
                app.toast.show('success', 'Đã sao chép', 'API Key đã được sao chép vào bộ nhớ tạm.');
            } catch (_) {
                app.ui.showAlert('Không thể tự động sao chép, vui lòng bôi đen và copy thủ công.');
            }
        },

        revoke: (keyId, btn) => {
            app.ui.showAlert('Thu hồi API Key này? Các ứng dụng đang dùng khóa này sẽ lập tức bị từ chối truy cập.', async () => {
                const origHtml = btn.innerHTML;
                btn.disabled = true;
                btn.innerHTML = '<span class="tracker-dots tracker-dots-sm" aria-hidden="true"><span></span><span></span><span></span></span>';
                try {
                    const { data: { session } } = await window.sb.auth.getSession();
                    const res = await fetch(`/api/keys?id=${encodeURIComponent(keyId)}`, {
                        method: 'DELETE',
                        headers: { 'Authorization': `Bearer ${session?.access_token}` }
                    });
                    const json = await res.json();
                    if (!res.ok) throw new Error(json.error || 'Không thể thu hồi API Key.');
                    app.apiKeys._lastCreatedRawKey = null;
                    app.toast.show('success', 'Đã thu hồi', 'API Key đã bị vô hiệu hóa.');
                    await app.apiKeys.loadSettingsUI();
                } catch (err) {
                    app.ui.showAlert(err.message || 'Không thể thu hồi API Key.');
                    btn.disabled = false;
                    btn.innerHTML = origHtml;
                }
            }, () => {});
        }
    }

});
