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
        _snippetLang: 'curl',
        _selectedTier: 'public',
        _canCreateAdvanced: false,
        _advancedRequestPending: false,

        _getSnippetText: (lang) => {
            const keySample = app.apiKeys._lastCreatedRawKey || 'vnba_live_YOUR_API_KEY';
            if (lang === 'js') {
                return `const res = await fetch('https://www.vnbusarchive.io.vn/api/v1/search?q=51B&limit=5', {\n  headers: { 'X-API-Key': '${keySample}' }\n});\nconst { data, pagination } = await res.json();`;
            }
            if (lang === 'py') {
                return `import requests\n\nres = requests.get(\n    'https://www.vnbusarchive.io.vn/api/v1/search',\n    params={'q': '51B', 'limit': 5},\n    headers={'X-API-Key': '${keySample}'},\n    timeout=10\n)\nprint(res.json())`;
            }
            return `curl -H "X-API-Key: ${keySample}" \\\n  "https://www.vnbusarchive.io.vn/api/v1/search?q=51B&limit=5"`;
        },

        copyText: async (text, label = 'Nội dung') => {
            try {
                await navigator.clipboard.writeText(text);
                app.toast.show('success', 'Đã sao chép', `${label} đã được sao chép.`);
            } catch (_) {
                app.ui.showAlert('Không thể sao chép tự động.');
            }
        },

        switchSnippet: (lang) => {
            app.apiKeys._snippetLang = lang || 'curl';
            const pre = document.getElementById('dev-snippet-code');
            if (pre) pre.textContent = app.apiKeys._getSnippetText(app.apiKeys._snippetLang);
            ['curl', 'js', 'py'].forEach((t) => {
                const btn = document.getElementById(`dev-tab-${t}`);
                if (!btn) return;
                btn.className = t === app.apiKeys._snippetLang
                    ? 'h-8 px-3 text-xs font-semibold bg-black text-white rounded-md'
                    : 'h-8 px-3 text-xs font-semibold border border-border bg-card text-foreground hover:bg-accent rounded-md';
            });
        },

        copySnippet: () => app.apiKeys.copyText(app.apiKeys._getSnippetText(app.apiKeys._snippetLang), 'Mã mẫu'),

        setPlaygroundPath: (p) => {
            const inp = document.getElementById('dev-pg-path');
            if (inp) inp.value = p;
        },

        selectTier: (tier) => {
            const chosen = tier === 'advanced' ? 'advanced' : 'public';
            app.apiKeys._selectedTier = chosen;

            const pubBtn = document.getElementById('apikey-tier-public');
            const advBtn = document.getElementById('apikey-tier-advanced');
            const advBadge = document.getElementById('apikey-tier-advanced-badge');
            const createFields = document.getElementById('apikey-create-fields');
            const reqFields = document.getElementById('apikey-request-fields');
            const pendingBox = document.getElementById('apikey-request-pending-box');

            const activeCls = 'w-full text-left px-3.5 py-3 rounded-md bg-black text-white transition-colors cursor-pointer';
            const idleCls = 'w-full text-left px-3.5 py-3 rounded-md bg-card border border-border text-foreground hover:bg-accent transition-colors cursor-pointer';
            if (pubBtn) pubBtn.className = chosen === 'public' ? activeCls : idleCls;
            if (advBtn) advBtn.className = chosen === 'advanced' ? activeCls : idleCls;

            if (advBadge) {
                if (app.apiKeys._canCreateAdvanced) advBadge.textContent = 'Miễn phí - Đã cấp quyền';
                else if (app.apiKeys._advancedRequestPending) advBadge.textContent = 'Miễn phí - Đang chờ duyệt';
                else advBadge.textContent = 'Miễn phí - Cần xin phép';
            }

            const showCreate = chosen === 'public' || app.apiKeys._canCreateAdvanced;
            const showPending = chosen === 'advanced' && !app.apiKeys._canCreateAdvanced && app.apiKeys._advancedRequestPending;
            const showReq = chosen === 'advanced' && !app.apiKeys._canCreateAdvanced && !app.apiKeys._advancedRequestPending;

            createFields?.classList.toggle('hidden', !showCreate);
            pendingBox?.classList.toggle('hidden', !showPending);
            reqFields?.classList.toggle('hidden', !showReq);

            if (app.ui && typeof app.ui.syncPressedCorners === 'function') app.ui.syncPressedCorners();
        },

        openCreateModal: () => {
            const modal = document.getElementById('apikey-create-modal');
            const content = document.getElementById('apikey-create-content');
            const stepForm = document.getElementById('apikey-modal-step-form');
            const stepRes = document.getElementById('apikey-modal-step-result');
            const titleEl = document.getElementById('apikey-modal-title');
            const nameInp = document.getElementById('apikey-modal-name');
            const projInp = document.getElementById('apikey-req-project');
            const purpInp = document.getElementById('apikey-req-purpose');
            if (!modal) return;
            if (titleEl) titleEl.innerHTML = '<i class="fa-solid fa-key text-muted-foreground shrink-0"></i><span class="truncate">Tạo API Key</span>';
            if (stepForm) stepForm.classList.remove('hidden');
            if (stepRes) stepRes.classList.add('hidden');
            if (nameInp) nameInp.value = '';
            if (projInp) projInp.value = '';
            if (purpInp) purpInp.value = '';
            app.apiKeys.selectTier('public');
            if (nameInp) setTimeout(() => nameInp.focus(), 80);
            if (content) {
                content.classList.remove('opacity-100', 'scale-100');
                content.classList.add('opacity-0', 'scale-95');
            }
            modal.classList.remove('hidden');
            if (app.ui && typeof app.ui.lockScroll === 'function') app.ui.lockScroll();
            if (content) {
                void content.offsetWidth;
                setTimeout(() => {
                    content.classList.remove('opacity-0', 'scale-95');
                    content.classList.add('opacity-100', 'scale-100');
                    if (app.ui && typeof app.ui.syncPressedCorners === 'function') app.ui.syncPressedCorners();
                }, 16);
            }
        },

        closeCreateModal: () => {
            const modal = document.getElementById('apikey-create-modal');
            const content = document.getElementById('apikey-create-content');
            if (!modal) return;
            if (content) {
                content.classList.remove('opacity-100', 'scale-100');
                content.classList.add('opacity-0', 'scale-95');
            }
            setTimeout(() => {
                modal.classList.add('hidden');
                if (app.ui && typeof app.ui.unlockScroll === 'function') app.ui.unlockScroll();
            }, 180);
        },

        submitCreate: async (btn) => {
            const nameInput = document.getElementById('apikey-modal-name');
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
                    body: JSON.stringify({ name, tier: app.apiKeys._selectedTier || 'public' })
                });
                const json = await res.json();
                if (!res.ok) throw new Error(json.error || 'Không thể tạo API Key.');

                app.apiKeys._lastCreatedRawKey = json.key || null;
                const rawEl = document.getElementById('apikey-modal-raw-val');
                if (rawEl) rawEl.textContent = app.apiKeys._lastCreatedRawKey || '';
                const pgKey = document.getElementById('dev-pg-key');
                if (pgKey && app.apiKeys._lastCreatedRawKey) pgKey.value = app.apiKeys._lastCreatedRawKey;

                const titleEl = document.getElementById('apikey-modal-title');
                if (titleEl) titleEl.innerHTML = '<i class="fa-solid fa-check text-muted-foreground shrink-0"></i><span class="truncate">Đã tạo API Key</span>';
                document.getElementById('apikey-modal-step-form')?.classList.add('hidden');
                document.getElementById('apikey-modal-step-result')?.classList.remove('hidden');
                if (app.ui && typeof app.ui.syncPressedCorners === 'function') app.ui.syncPressedCorners();
                app.apiKeys.switchSnippet(app.apiKeys._snippetLang || 'curl');
                await app.apiKeys.loadDashboard(true);
            } catch (err) {
                app.ui.showAlert(err.message || 'Không thể tạo API Key.');
            } finally {
                btn.disabled = false;
                btn.innerHTML = origHtml;
            }
        },

        submitAdvancedRequest: async (btn) => {
            const projInp = document.getElementById('apikey-req-project');
            const purpInp = document.getElementById('apikey-req-purpose');
            const projectName = projInp ? projInp.value.trim() : '';
            const purpose = purpInp ? purpInp.value.trim() : '';
            if (!projectName || projectName.length < 2) {
                return app.ui.showAlert('Vui lòng nhập tên dự án hoặc ứng dụng.');
            }
            if (!purpose || purpose.length < 15) {
                return app.ui.showAlert('Vui lòng mô tả rõ mục đích sử dụng (tối thiểu 15 ký tự).');
            }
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
                    body: JSON.stringify({
                        action: 'request_advanced',
                        project_name: projectName,
                        purpose
                    })
                });
                const json = await res.json();
                if (!res.ok) throw new Error(json.error || 'Không thể gửi yêu cầu.');
                app.apiKeys._advancedRequestPending = true;
                app.toast.show('success', 'Đã gửi yêu cầu', 'Quản trị viên sẽ xem xét và phản hồi yêu cầu API Nâng cao của bạn.');
                app.apiKeys.closeCreateModal();
                await app.apiKeys.loadDashboard(true);
            } catch (err) {
                app.ui.showAlert(err.message || 'Không thể gửi yêu cầu.');
            } finally {
                btn.disabled = false;
                btn.innerHTML = origHtml;
            }
        },

        copyNewKey: () => {
            if (!app.apiKeys._lastCreatedRawKey) return;
            app.apiKeys.copyText(app.apiKeys._lastCreatedRawKey, 'API Key');
        },

        runPlayground: async (btn) => {
            const pathInp = document.getElementById('dev-pg-path');
            const keyInp = document.getElementById('dev-pg-key');
            const outEl = document.getElementById('dev-pg-output');
            const metaEl = document.getElementById('dev-pg-meta');
            if (!pathInp || !outEl) return;

            let reqPath = (pathInp.value || '').trim();
            if (!reqPath.startsWith('/api/v1/')) {
                reqPath = '/api/v1/' + reqPath.replace(/^\/+/, '');
                pathInp.value = reqPath;
            }
            const apiKey = (keyInp ? keyInp.value.trim() : '') || app.apiKeys._lastCreatedRawKey || '';
            const origHtml = btn.innerHTML;
            btn.disabled = true;
            btn.innerHTML = '<span class="tracker-dots tracker-dots-sm" aria-hidden="true"><span></span><span></span><span></span></span>';
            outEl.textContent = '// Đang gửi...';

            const t0 = performance.now();
            try {
                const headers = {};
                if (apiKey) headers['X-API-Key'] = apiKey;
                const res = await fetch(reqPath, { method: 'GET', headers });
                const ms = Math.round(performance.now() - t0);
                const rawText = await res.text();
                let pretty = rawText;
                try { pretty = JSON.stringify(JSON.parse(rawText), null, 2); } catch (_) {}

                if (metaEl) {
                    const ok = res.ok;
                    const remDay = res.headers.get('X-RateLimit-Remaining-Day');
                    const limDay = res.headers.get('X-RateLimit-Limit-Day');
                    const quotaTag = limDay === 'unlimited'
                        ? '<span class="text-muted-foreground">Không giới hạn</span>'
                        : (remDay !== null ? `<span class="text-muted-foreground">${app.utils.escapeHtml(remDay)}/${app.utils.escapeHtml(limDay || '1000')}</span>` : '');
                    metaEl.classList.remove('hidden');
                    metaEl.classList.add('flex');
                    metaEl.innerHTML = `
                        <span class="px-2 py-0.5 rounded font-semibold border" style="background:${ok ? 'var(--tone-green-soft)' : 'var(--tone-red-soft)'};border-color:${ok ? 'var(--tone-green-border)' : 'var(--tone-red-border)'};color:${ok ? 'var(--tone-green-text)' : 'var(--tone-red-text)'};">${res.status}</span>
                        <span class="text-muted-foreground">${ms}ms</span>
                        ${quotaTag}
                    `;
                }
                outEl.textContent = pretty;
                if (res.ok) app.apiKeys.loadDashboard(true);
            } catch (err) {
                outEl.textContent = `// Lỗi: ${err.message || err}`;
            } finally {
                btn.disabled = false;
                btn.innerHTML = origHtml;
            }
        },

        loadSettingsUI: () => {},

        loadDashboard: async (silent = false) => {
            const container = document.getElementById('dev-apikey-container');
            const dailyEl = document.getElementById('dev-stat-daily');
            const barEl = document.getElementById('dev-stat-daily-bar');
            const barWrapEl = document.getElementById('dev-stat-daily-bar-wrap');
            const dailySubEl = document.getElementById('dev-stat-daily-sub');
            const rpmEl = document.getElementById('dev-stat-rpm');
            const rpmSubEl = document.getElementById('dev-stat-rpm-sub');
            const countEl = document.getElementById('dev-stat-count');
            const lastUsedEl = document.getElementById('dev-stat-lastused');
            const quotaBadge = document.getElementById('dev-key-quota-badge');
            const createBtn = document.getElementById('dev-btn-open-create');
            if (!container) return;

            app.apiKeys.switchSnippet(app.apiKeys._snippetLang || 'curl');

            const keyInp = document.getElementById('dev-pg-key');
            if (keyInp && !keyInp.value && app.apiKeys._lastCreatedRawKey) {
                keyInp.value = app.apiKeys._lastCreatedRawKey;
            }

            const setCreateState = (enabled, tip = '') => {
                if (!createBtn) return;
                createBtn.disabled = !enabled;
                createBtn.classList.remove('hidden');
                createBtn.classList.add('inline-flex');
                createBtn.classList.toggle('opacity-50', !enabled);
                createBtn.classList.toggle('cursor-not-allowed', !enabled);
                createBtn.title = tip || '';
            };

            if (!silent) {
                setCreateState(false, 'Đang tải...');
                container.innerHTML = `
                    <div class="space-y-2.5">
                        <div class="h-4 w-48 rounded bg-muted animate-pulse"></div>
                        <div class="h-3.5 w-72 max-w-full rounded bg-muted animate-pulse"></div>
                    </div>`;
            }

            try {
                const { data: { session } } = await window.sb.auth.getSession();
                if (!session?.access_token) {
                    if (dailyEl) dailyEl.innerHTML = '0 <span class="text-xs font-sans font-normal text-muted-foreground">/ 1.000</span>';
                    if (barEl) barEl.style.width = '0%';
                    if (countEl) countEl.textContent = '0/1';
                    if (quotaBadge) { quotaBadge.textContent = '0/1'; quotaBadge.classList.remove('hidden'); }
                    if (lastUsedEl) lastUsedEl.textContent = 'Chưa đăng nhập';
                    setCreateState(false, 'Đăng nhập để tạo API Key');
                    container.innerHTML = `
                        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <p class="text-xs sm:text-sm text-muted-foreground">Đăng nhập để tạo và quản lý API Key.</p>
                            <a href="/auth" class="h-9 px-4 bg-black text-white text-xs font-semibold rounded-md inline-flex items-center justify-center shrink-0">Đăng nhập</a>
                        </div>
                    `;
                    return;
                }

                const res = await fetch('/api/keys', {
                    method: 'GET',
                    headers: { 'Authorization': `Bearer ${session.access_token}` }
                });
                const json = await res.json();
                if (!res.ok) throw new Error(json.error || 'Không thể tải API Key.');

                const keys = Array.isArray(json.keys) ? json.keys : [];
                const maxKeys = Number(json.max_keys || 1);
                const activeKey = keys[0] || null;
                const registrationOpen = json.registration_open !== false;
                const closedReason = json.registration_closed_reason || 'Hệ thống hiện tạm ngưng cấp API Key mới. Các khóa đã tạo vẫn hoạt động bình thường.';
                app.apiKeys._canCreateAdvanced = Boolean(json.can_create_advanced);
                app.apiKeys._advancedRequestPending = Boolean(json.advanced_request_pending);

                const isUnlimited = Boolean(activeKey && activeKey.unlimited);
                const used = Number(json.daily_used ?? (activeKey ? activeKey.daily_used : 0) ?? 0);
                const limit = Number(json.rate_limit_day || (activeKey ? activeKey.daily_limit : 1000) || 1000);
                const pct = isUnlimited ? 0 : Math.min(100, Math.round((used / Math.max(1, limit)) * 100));
                const quotaStr = `${keys.length}/${maxKeys}`;

                if (isUnlimited) {
                    if (dailyEl) dailyEl.innerHTML = `${used.toLocaleString('vi-VN')} <span class="text-xs font-sans font-normal text-muted-foreground">/ Không giới hạn</span>`;
                    if (barWrapEl) barWrapEl.classList.add('hidden');
                    if (dailySubEl) dailySubEl.textContent = 'Gói Nâng cao - Không giới hạn';
                    if (rpmEl) rpmEl.innerHTML = 'Không giới hạn';
                    if (rpmSubEl) rpmSubEl.textContent = 'Miễn phí - Đã cấp quyền';
                } else {
                    if (dailyEl) dailyEl.innerHTML = `${used.toLocaleString('vi-VN')} <span class="text-xs font-sans font-normal text-muted-foreground">/ ${limit.toLocaleString('vi-VN')}</span>`;
                    if (barWrapEl) barWrapEl.classList.remove('hidden');
                    if (barEl) barEl.style.width = `${pct}%`;
                    if (dailySubEl) dailySubEl.textContent = 'Đặt lại 00:00 UTC';
                    if (rpmEl) rpmEl.innerHTML = '30 <span class="text-xs font-sans font-normal text-muted-foreground">/ phút</span>';
                    if (rpmSubEl) rpmSubEl.textContent = '1.000 lượt / ngày';
                }
                if (countEl) countEl.textContent = quotaStr;
                if (quotaBadge) { quotaBadge.textContent = quotaStr; quotaBadge.classList.remove('hidden'); }

                if (activeKey) {
                    setCreateState(false, `Đã đạt giới hạn ${quotaStr} khóa`);
                    if (lastUsedEl) {
                        lastUsedEl.textContent = activeKey.last_used_at
                            ? `Dùng cuối: ${new Date(activeKey.last_used_at).toLocaleString('vi-VN')}`
                            : 'Chưa sử dụng';
                    }
                    const createdStr = activeKey.created_at ? new Date(activeKey.created_at).toLocaleDateString('vi-VN') : '-';
                    const lastStr = activeKey.last_used_at ? new Date(activeKey.last_used_at).toLocaleString('vi-VN') : 'Chưa dùng';
                    const tierLabel = isUnlimited ? 'Nâng cao' : 'Công khai';
                    const closedNote = !registrationOpen
                        ? `<p class="text-xs text-muted-foreground mt-3">${app.utils.escapeHtml(closedReason)}</p>`
                        : '';
                    container.innerHTML = `
                        <div class="overflow-x-auto">
                            <table class="history-table w-full text-left text-xs">
                                <thead>
                                    <tr>
                                        <th class="py-3 px-4 border-b border-border whitespace-nowrap">Tên</th>
                                        <th class="py-3 px-4 border-b border-border whitespace-nowrap">Loại</th>
                                        <th class="py-3 px-4 border-b border-border whitespace-nowrap">Khóa</th>
                                        <th class="py-3 px-4 border-b border-border whitespace-nowrap">Ngày tạo</th>
                                        <th class="py-3 px-4 border-b border-border whitespace-nowrap">Dùng cuối</th>
                                        <th class="py-3 px-4 border-b border-border whitespace-nowrap w-px">Thao tác</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    <tr>
                                        <td class="py-3.5 px-4 font-semibold text-foreground whitespace-nowrap">${app.utils.escapeHtml(activeKey.name || 'API Key')}</td>
                                        <td class="py-3.5 px-4 whitespace-nowrap"><span class="px-2 py-0.5 rounded bg-muted border border-border text-[11px] font-semibold text-foreground">${tierLabel}</span></td>
                                        <td class="py-3.5 px-4 font-mono text-muted-foreground whitespace-nowrap">${app.utils.escapeHtml(activeKey.key_prefix)}••••••</td>
                                        <td class="py-3.5 px-4 text-muted-foreground whitespace-nowrap">${createdStr}</td>
                                        <td class="py-3.5 px-4 text-muted-foreground whitespace-nowrap">${lastStr}</td>
                                        <td class="py-3.5 px-4 whitespace-nowrap w-px">
                                            <button type="button" onclick="app.apiKeys.revoke('${app.utils.escapeJsAttr(activeKey.id)}', this)" class="px-3 py-1.5 text-xs font-semibold rounded-md bg-red-600 text-white">Thu hồi</button>
                                        </td>
                                    </tr>
                                </tbody>
                            </table>
                        </div>
                        ${closedNote}
                    `;
                } else if (!registrationOpen) {
                    setCreateState(false, 'Tạm ngưng cấp API Key mới');
                    if (lastUsedEl) lastUsedEl.textContent = 'Tạm đóng cấp mới';
                    container.innerHTML = `<p class="text-xs sm:text-sm text-muted-foreground">${app.utils.escapeHtml(closedReason)}</p>`;
                } else if (!json.email_verified) {
                    setCreateState(false, 'Cần xác minh email trước khi tạo khóa');
                    if (lastUsedEl) lastUsedEl.textContent = 'Chưa xác minh email';
                    container.innerHTML = '<p class="text-xs sm:text-sm text-muted-foreground">Cần xác minh email trước khi tạo API Key.</p>';
                } else {
                    setCreateState(true);
                    if (lastUsedEl) lastUsedEl.textContent = 'Chưa tạo khóa';
                    container.innerHTML = '<p class="text-xs sm:text-sm text-muted-foreground">Chưa có API Key nào được tạo.</p>';
                }
            } catch (err) {
                if (dailyEl) dailyEl.textContent = '-';
                if (barEl) barEl.style.width = '0%';
                if (countEl) countEl.textContent = '-/1';
                if (lastUsedEl) lastUsedEl.textContent = 'Lỗi tải dữ liệu';
                setCreateState(false, 'Không thể tải dữ liệu');
                container.innerHTML = `<p class="text-xs sm:text-sm text-red-500">${app.utils.escapeHtml(err.message || 'Lỗi tải API Key.')}</p>`;
            }
        },

        revoke: (keyId, btn) => {
            app.ui.showAlert('Thu hồi API Key này? Toàn bộ yêu cầu sử dụng khóa này sẽ bị ngắt ngay lập tức cho đến khi bạn tạo và cập nhật khóa mới. Hành động này không thể hoàn tác.', async () => {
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
                    const keyInp = document.getElementById('dev-pg-key');
                    if (keyInp) keyInp.value = '';
                    app.toast.show('success', 'Đã thu hồi', 'API Key đã bị xóa.');
                    await app.apiKeys.loadDashboard();
                } catch (err) {
                    app.ui.showAlert(err.message || 'Không thể thu hồi API Key.');
                    btn.disabled = false;
                    btn.innerHTML = origHtml;
                }
            }, () => {});
        }
    }

});
