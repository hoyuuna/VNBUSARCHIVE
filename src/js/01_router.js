// Capture URL params BEFORE Supabase SDK clears them (PKCE flow removes token_hash after exchange)
window.INITIAL_SEARCH = window.location.search;
window.INITIAL_HASH = window.location.hash;
Object.assign(window.app, {
    init: async () => {
        const isApp = window.__isAppDiscontinued || (window.AndroidBridge && typeof window.AndroidBridge.isNativeApp === 'function' && window.AndroidBridge.isNativeApp()) || window.location.search.includes('app_preview=1');
        if (isApp) {
            document.documentElement.classList.add('app-discontinued-mode');
            const discScreen = document.getElementById('app-discontinued-screen');
            if (discScreen) discScreen.style.display = 'flex';
            const loadScreen = document.getElementById('loading-screen');
            if (loadScreen) loadScreen.style.display = 'none';
            const appContainer = document.getElementById('app-container');
            if (appContainer) appContainer.style.display = 'none';

            const openBrowserBtn = document.getElementById('btn-open-in-browser');
            if (openBrowserBtn) {
                openBrowserBtn.onclick = (e) => {
                    e.preventDefault();
                    if (window.AndroidBridge && typeof window.AndroidBridge.openExternalBrowser === 'function') {
                        window.AndroidBridge.openExternalBrowser('https://www.vnbusarchive.io.vn/');
                    } else {
                        window.open('https://www.vnbusarchive.io.vn/', '_blank');
                    }
                };
            }
            return;
        }

        window.onpopstate = () => {
            if (app.transitionHeaderLogo) app.transitionHeaderLogo();
            app.handleRoute();
        };
        if (!window._spaClickListenerRegistered) {
            window._spaClickListenerRegistered = true;
            document.body.addEventListener('click', e => {
                const a = e.target.closest('a');
                if (a && a.getAttribute('href') && a.getAttribute('href').startsWith('/') && !a.getAttribute('target')) {
                    e.preventDefault();
                    app.utils.navigate(a.getAttribute('href'));
                }
            });
        }
            app.preference.load();
            app.onboarding.check();
            const _bootMetaPromise = Promise.allSettled([
                app.utils.loadProvinceData(),
                app.maintenance.fetch()
            ]);
            let session = null;
            try {
                const { data } = await window.sb.auth.getSession();
                session = data.session;
                if (session && session.access_token) {
                    fetch('/api/system', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${session.access_token}` },
                        body: JSON.stringify({ action: 'log_ip' })
                    }).catch(()=>{});
                }
                if (session && session.user && !session.user.email_confirmed_at) {
                    if (app.dismissInitialLoadingScreen) app.dismissInitialLoadingScreen();
                    if(document.getElementById('app-container')) document.getElementById('app-container').style.display = 'none';
                    app.auth.showVerificationModal(session.user.email);
                    return;
                }
                setTimeout(() => {
                    if (app.dismissInitialLoadingScreen) app.dismissInitialLoadingScreen();
                }, 4000);
                // Check if there is an error from OAuth linking
                if (window.location.search.includes('error=unlinked_sso')) {
                    setTimeout(() => {
                        app.ui.showAlert("Tài khoản chưa được liên kết. Vui lòng đăng nhập/đăng ký bằng Email và Mật khẩu, hoặc chọn 'Đăng nhập không mật khẩu' nếu bạn đã có tài khoản! (Sau khi đăng nhập bạn có thể liên kết tài khoản ở phần Cài đặt).");
                        window.history.replaceState(null, null, window.location.pathname);
                    }, 500);
                }

                if (window.location.hash.includes('error_description=')) {
                    const params = new URLSearchParams(window.location.hash.substring(1));
                    const errorDesc = params.get('error_description');
                    if (errorDesc && errorDesc.includes('already linked')) {
                        setTimeout(() => {
                            app.ui.showAlert("Tài khoản này đã được liên kết với một người dùng khác. Vui lòng sử dụng tài khoản khác.");
                            window.history.replaceState(null, null, window.location.pathname);
                        }, 500);
                    }
                }

                await app.setUser(session ? session.user : null);
                if (session && session.user && app.twofa) {
                    const _initH = window.INITIAL_HASH || window.location.hash || '';
                    const _initS = window.INITIAL_SEARCH || window.location.search || '';
                    const _isEmailLinkLogin = _initH.includes('type=magiclink') || _initH.includes('type=recovery') || _initS.includes('type=magiclink') || _initS.includes('type=recovery');
                    if (_isEmailLinkLogin && app.twofa.trustEmailLogin) {
                        await app.twofa.trustEmailLogin(session.user.id);
                    } else if (app.twofa.ensureSessionVerified) {
                        const tfaOk = await app.twofa.ensureSessionVerified(session.user.id);
                        if (!tfaOk) return;
                    }
                }
                if (app.customToasts && app.customToasts.show) app.customToasts.show();
                window.sb.auth.onAuthStateChange(async (event, session) => {
                        if (event === 'PASSWORD_RECOVERY') {
    // Support both old hash-based flow and new PKCE query-param flow
    const _initSearch = window.INITIAL_SEARCH || window.location.search;
    const _initHash = window.INITIAL_HASH || window.location.hash;
    const _searchParams = new URLSearchParams(_initSearch);
    const _isRecovery = _searchParams.get('type') === 'recovery'
                     || _initHash.includes('type=recovery')
                     || true; // PASSWORD_RECOVERY event always means recovery intent
    if (_isRecovery) {
        app.auth.mode = 'recovery';
        if (window.location.pathname !== '/auth') {
            app.utils.navigate('/auth');
        } else {
            app.views.switch('auth', false);
        }
        setTimeout(() => {
            window.dispatchEvent(new CustomEvent('set-auth-mode', { detail: 'recovery' }));
        }, 100);
    }
    return;
}
                        else if (event === 'USER_UPDATED') {
                            const hash = window.INITIAL_HASH || window.location.hash;
                            if (hash && hash.includes('type=email_change')) {
                                setTimeout(() => {
                                    app.ui.showAlert("Xác nhận đổi địa chỉ Email thành công!");
                                    window.history.replaceState(null, null, window.location.pathname);
                                }, 500);
                            }
                        }
                        else if (event === 'SIGNED_IN') {
                            if (session && session.user) {
                                await app.setUser(session.user);
                            }
                            const pendingQr = sessionStorage.getItem('pending_qr_login');
                            const pendingClient = sessionStorage.getItem('pending_qr_client') || '';
                            if (pendingQr) {
                                sessionStorage.removeItem('pending_qr_login');
                                sessionStorage.removeItem('pending_qr_client');
                                app.views.switch('home', false);
                                setTimeout(() => app.qrLogin.initClient(pendingQr, pendingClient), 500);
                                return;
                            }
                            const hash = window.INITIAL_HASH || window.location.hash;
                            const searchType = new URLSearchParams(window.INITIAL_SEARCH || window.location.search).get('type');
                            if ((hash && hash.includes('type=signup')) || searchType === 'signup') {
                                setTimeout(() => {
                                    app.ui.showAlert("Xác thực Email thành công! Chào mừng bạn đến với hệ thống.");
                                    window.history.replaceState(null, null, window.location.pathname);
                                }, 500);
                            } else if ((hash && hash.includes('type=magiclink')) || searchType === 'magiclink') {
                                setTimeout(() => {
                                    app.toast.show('success', 'Thành công', 'Đăng nhập thành công!');
                                    window.history.replaceState(null, null, window.location.pathname);
                                }, 500);
                            }
                        }
                        else if (event === 'TOKEN_REFRESHED') {
                            if (session && session.user) {
                                await app.setUser(session.user);
                            }
                        }
                        else if (event === 'SIGNED_OUT') {
                            await app.setUser(null);
                        }
                    });
                } catch (e) {
                    if (app.dismissInitialLoadingScreen) app.dismissInitialLoadingScreen();
                    await app.setUser(null);
                }
                let offlineTimer = null;
                window.addEventListener('offline', () => {
                    offlineTimer = setTimeout(() => {
                        document.body.classList.add('is-offline');
                        if (app.toast.currentOfflineToast) app.toast.currentOfflineToast(); 
                        app.toast.currentOfflineToast = app.toast.show('offline', 'Mất kết nối Internet', 'Bạn đang ngoại tuyến. Dữ liệu sẽ không thể đồng bộ.', 0);
                    }, 3000);
                });
                window.addEventListener('online', () => {
                    if (offlineTimer) clearTimeout(offlineTimer);
                    document.body.classList.remove('is-offline');
                    if (app.toast.currentOfflineToast) {
                        app.toast.currentOfflineToast(); 
                        app.toast.currentOfflineToast = null;
                        app.toast.show('success', 'Đã khôi phục kết nối', 'Mạng Internet đã hoạt động trở lại.', 5000);
                    }
                });
                window.addEventListener('beforeunload', (e) => {
                    if (app.currentViewMode === 'upload') {
                        app.upload.saveDraft();
                    }
                    if (app.upload && app.upload.isQueueProcessing) {
                        e.preventDefault();
                        e.returnValue = ''; 
                    }
                });
                app.scrollPositions = {};
                app.currentPathForScroll = window.location.pathname + window.location.search;
                app._isUserScrolling = false;
                let _scrollTimer = null;
                window.addEventListener('scroll', () => {
                    app.scrollPositions[app.currentPathForScroll] = window.scrollY;
                    app._isUserScrolling = true;
                    if (_scrollTimer) clearTimeout(_scrollTimer);
                    _scrollTimer = setTimeout(() => { app._isUserScrolling = false; }, 400);
                }, { passive: true });
                app.lastSearchQuery = '';
                app.lastSearchFilter = '';
                app.lastLoadedUsername = '';
                app.utils.updateBreadcrumbs();
                await _bootMetaPromise;
                app.search.initExactRouteMenu();
                app.handleRoute();
                if (app.dismissInitialLoadingScreen) app.dismissInitialLoadingScreen();
                const upFileEl = document.getElementById('up-file');
                if (upFileEl) upFileEl.addEventListener('change', app.upload.handleFileSelect);
                const isMobileDevice = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
                const webrtcFileEl = document.getElementById('webrtc-mobile-file');
                const formatHintEl = document.getElementById('upload-format-hint');
                if (!isMobileDevice) {
                    const pcAccept = "image/jpeg,image/png,image/webp,image/heic,image/heif,.heic,.heif,.nef,.cr2,.cr3,.arw,.dng,.orf,.rw2,.pef,.raf,.srw,.raw";
                    if (upFileEl) upFileEl.accept = pcAccept;
                    if (webrtcFileEl) webrtcFileEl.accept = pcAccept;
                    if (formatHintEl) formatHintEl.innerText = "ĐỊNH DẠNG JPG, PNG, HEIC, RAW (TỐI ĐA 30MB)";
                } else {
                    const mobileAccept = "image/jpeg,image/png,image/webp,image/heic,image/heif,.heic,.heif";
                    if (upFileEl) upFileEl.accept = mobileAccept;
                    if (webrtcFileEl) webrtcFileEl.accept = mobileAccept;
                    if (formatHintEl) formatHintEl.innerText = "ĐỊNH DẠNG JPG, PNG, HEIC (RAW CHỈ TRÊN PC)";
                }
                const dropZone = document.getElementById('drop-zone');
                if (dropZone) {
                    let dragCounter = 0;
                    ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
                        window.addEventListener(eventName, e => {
                            e.preventDefault();
                            e.stopPropagation();
                        }, false);
                    });
                    window.addEventListener('dragenter', (e) => {
                        const uploadView = document.getElementById('upload');
                        if (!uploadView || !uploadView.classList.contains('active')) return;
                        const fileInput = document.getElementById('up-file');
                        if (fileInput && fileInput.disabled) return;
                        dragCounter++;
                        if (dragCounter === 1) {
                            dropZone.style.backgroundColor = 'var(--accent)';
                            dropZone.style.borderColor = 'var(--ring)';
                            dropZone.style.color = 'var(--foreground)';
                            dropZone.style.boxShadow = 'var(--ring-shadow)';
                            dropZone.style.transition = 'background-color 0.15s ease, border-color 0.15s ease, box-shadow 0.15s ease';
                            const icon = dropZone.querySelector('i');
                            const iconContainer = dropZone.querySelector('.w-16');
                            if (icon) {
                                icon.style.color = 'var(--foreground)';
                            }
                            if (iconContainer) {
                                iconContainer.style.backgroundColor = 'var(--card)';
                                iconContainer.style.borderColor = 'var(--border-control-hover)';
                                iconContainer.style.boxShadow = 'var(--shadow-sm)';
                            }
                        }
                    });
                    const resetDropZoneUI = () => {
                        dropZone.style.backgroundColor = '';
                        dropZone.style.borderColor = '';
                        dropZone.style.color = '';
                        dropZone.style.boxShadow = '';
                        const icon = dropZone.querySelector('i');
                        const iconContainer = dropZone.querySelector('.w-16');
                        if (icon) {
                            icon.style.color = '';
                        }
                        if (iconContainer) {
                            iconContainer.style.backgroundColor = '';
                            iconContainer.style.borderColor = '';
                            iconContainer.style.boxShadow = '';
                        }
                    };
                    window.addEventListener('dragleave', (e) => {
                        dragCounter--;
                        if (dragCounter <= 0) {
                            dragCounter = 0;
                            resetDropZoneUI();
                        }
                    });
                    window.addEventListener('drop', (e) => {
                        dragCounter = 0;
                        resetDropZoneUI();
                        const uploadView = document.getElementById('upload');
                        if (uploadView && uploadView.classList.contains('active')) {
                            const fileInput = document.getElementById('up-file');
                            if (fileInput && fileInput.disabled) return;
                            const dt = e.dataTransfer;
                            if (dt.files && dt.files.length > 0) {
                                fileInput.files = dt.files;
                                app.upload.handleFileSelect({ target: fileInput });
                            }
                        }
                    });
                }
                app.upload.initDraggable();
                document.getElementById('upload-form').addEventListener('submit', app.upload.submit);
                document.getElementById('inline-edit-form').addEventListener('submit', app.edit.submitInline);
                document.getElementById('up-plate').addEventListener('blur', app.upload.checkDuplicateRealtime);
                document.getElementById('up-date').addEventListener('change', app.upload.checkDuplicateRealtime);
                app.upload.initValidation();
                const fieldMap = {
                    'info-plate': 'plate',
                    'info-operator': 'operator',
                    'info-route': 'route',
                    'info-camera': 'camera',
                    'info-date': 'date'
                };
                Object.keys(fieldMap).forEach(id => {
                    const el = document.getElementById(id);
                    if(!el) return;
                    el.addEventListener('click', function () {
                        if (id === 'info-route' && app.edit && app.edit.isEditing) {
                            this.blur();
                            const curType = document.getElementById('info-type')?.value || app.currentPhoto?.type || app.currentVehicle?.type;
                            app.route.openSelector({
                                targetInputId: 'info-route',
                                vehicleType: curType,
                                selectedRoute: this.dataset.routeName || this.value,
                                onSelect: (r) => {
                                    const rDisplay = (r.route_name && r.route_name !== r.route_no) ? r.route_name : r.route_no;
                                    document.getElementById('info-route').value = r.route_no;
                                    document.getElementById('info-route').dataset.routeName = rDisplay;
                                    document.getElementById('info-route').dataset.routeNo = r.route_no;
                                    app.utils.checkRouteStatus(r.route_no, 'info-operator', 'info-operator-row');
                                }
                            });
                            return;
                        }
                        if (this.readOnly && this.value && this.value !== '---' && this.value !== 'N/A') {
                            if (id === 'info-plate') {
                                app.utils.navigate(`/vehicle/${encodeURIComponent(this.value)}`);
                            }
                            else if (id === 'info-operator') {
                                app.utils.navigate(`/operator/${encodeURIComponent(this.value)}`);
                            }
                            else if (id === 'info-route') {
                                const typeVal = document.getElementById('info-type')?.value;
                                const specialRoutes = ['Dừng hoạt động', 'Ngoài giờ hoạt động', 'Chưa hoạt động', 'Hợp đồng'];
                                // Gộp chung điều kiện Xe khách (coach) và Các tuyến đặc biệt
                                if (typeVal === 'coach' || specialRoutes.includes(this.value.trim())) {
                                    app.searchRedirect(this.value, fieldMap[id]);
                                } else {
                                    let rawVal = (this.value || '').trim();
                                    let cleanRoute = rawVal;
                                    let provName = '';
                                    if (rawVal.includes(' - ')) {
                                        const parts = rawVal.split(' - ');
                                        cleanRoute = parts[0].trim();
                                        provName = parts.slice(1).join(' - ').trim();
                                    }
                                    if (!provName) {
                                        if (el.dataset.borrowed && el.dataset.borrowed.includes(' - ')) {
                                            provName = el.dataset.borrowed.split(' - ')[1].trim();
                                        } else if (el.dataset.routeName && el.dataset.routeName.includes(' - ')) {
                                            provName = el.dataset.routeName.split(' - ')[1].trim();
                                        } else {
                                            const plateValue = document.getElementById('info-plate')?.value;
                                            if (plateValue) provName = app.utils.getProvinceFromPlate(plateValue);
                                        }
                                    }
                                    if (provName && provName !== 'Không xác định' && provName !== 'Biển tạm') {
                                        app.utils.navigate(`/route/${encodeURIComponent(provName)}/${encodeURIComponent(cleanRoute)}`);
                                    } else {
                                        app.utils.navigate(`/route/${encodeURIComponent(cleanRoute)}`);
                                    }
                                }
                            }
                            else if (id === 'info-date') {
                                app.searchRedirect('', 'advanced', '', [{ field: 'taken_at', op: 'eq', value: this.value }]);
                            }
                            else {
                                app.searchRedirect(this.value, fieldMap[id]);
                            }
                        }
                    });
                });
                const elInfoModel = document.getElementById('info-model');
                if (elInfoModel) {
                    elInfoModel.addEventListener('click', function() {
                        if (this.readOnly && this.value && this.value !== '---' && this.value !== 'N/A') {
                            app.utils.navigate(`/model/${encodeURIComponent(this.value)}`);
                        }
                    });
                }
                const clearSearchInput = (inputEl, sugId) => {
                    inputEl.value = '';
                    document.getElementById(sugId).classList.remove('active');
                    app.search.triggerMainSuggestion('', inputEl.id, sugId);
                };
                document.getElementById('search-input')?.addEventListener('keydown', function (e) {
                    if (e.key === 'Enter') { document.getElementById('main-search-suggestions').classList.remove('active'); app.handleSearch(true, 'search-input'); }
                    if (e.key === 'Escape') clearSearchInput(e.target, 'main-search-suggestions');
                });
                document.getElementById('search-input')?.addEventListener('input', function (e) {
                    const val = e.target.value;
                    const pageInp = document.getElementById('page-search-input');
                    if (pageInp && document.activeElement === e.target) pageInp.value = val;
                    app.search.triggerMainSuggestion(val.trim(), 'search-input', 'main-search-suggestions');
                });
                document.getElementById('search-input')?.addEventListener('focus', function (e) {
                    app.search.triggerMainSuggestion(e.target.value.trim(), 'search-input', 'main-search-suggestions');
                });
                const pageSearchInput = document.getElementById('page-search-input');
                if (pageSearchInput) {
                    pageSearchInput.addEventListener('keydown', function (e) {
                        if (e.key === 'Enter') { document.getElementById('page-search-suggestions').classList.remove('active'); app.handleSearch(true, 'page-search-input'); }
                        if (e.key === 'Escape') clearSearchInput(e.target, 'page-search-suggestions');
                    });
                    pageSearchInput.addEventListener('input', function (e) {
                        const val = e.target.value;
                        const headerInp = document.getElementById('search-input');
                        if (headerInp && document.activeElement === e.target) headerInp.value = val;
                        app.search.triggerMainSuggestion(val.trim(), 'page-search-input', 'page-search-suggestions');
                    });
                    pageSearchInput.addEventListener('focus', function (e) {
                        app.search.triggerMainSuggestion(e.target.value.trim(), 'page-search-input', 'page-search-suggestions');
                    });
                }
                document.getElementById('up-location').addEventListener('input', function () {
                    clearTimeout(app.searchTimeout);
                    app.searchTimeout = setTimeout(() => {
                        app.utils.geocodeAddress(this.value);
                    }, 1000);
                });
                document.addEventListener('click', function (e) {
                    document.querySelectorAll('.filter-menu').forEach(menu => {
                        const btn = menu.previousElementSibling;
                        if (!menu.contains(e.target) && btn && !btn.contains(e.target)) {
                            menu.classList.remove('active');
                        }
                    });
                    document.querySelectorAll('.suggestion-box').forEach(box => {
                        if (!box.contains(e.target) && !box.previousElementSibling.contains(e.target)) {
                            box.classList.remove('active');
                        }
                    });
                    const advSugBox = document.getElementById('adv-filter-suggestions');
                    const advInputContainer = document.getElementById('adv-filter-value-container');
                    if (advSugBox && advInputContainer && !advSugBox.contains(e.target) && !advInputContainer.contains(e.target)) {
                        advSugBox.classList.remove('active');
                    }
                    const userMenuDropdown = document.getElementById('user-dropdown');
                    const userMenuContainer = document.getElementById('user-menu-container');
                    if (userMenuDropdown && userMenuContainer && !userMenuDropdown.contains(e.target) && !userMenuContainer.contains(e.target)) {
                        app.ui.toggleUserMenu(false);
                    }
                });

                app.utils.loadAnnouncements();
                app.utils.fetchTopUploaders();
                app.initRealtimeChannel = () => {};
                app.initRealtimeChannel();
                
                window.addEventListener('visibilitychange', () => {
                    if (document.visibilityState === 'visible') {
                        if (!app.isReinitializing) {
                            app.reinitializeComponents();
                        }
                        const state = (app.realtimeChannel?.state || '').toLowerCase();
                        if (state !== 'joined' && state !== 'joining') {
                            console.log('🔄 Tab visible: Reconnecting Realtime...');
                            app.setRealtimeStatus(false);
                            if (typeof app.initRealtimeChannel === 'function') app.initRealtimeChannel();
                        }
                    }
                });
                window.addEventListener('offline', () => app.setRealtimeStatus(false));
                window.addEventListener('online', () => {
                    const state = (app.realtimeChannel?.state || '').toLowerCase();
                    if (app.realtimeChannel && state !== 'joined' && state !== 'joining') {
                        app.setRealtimeStatus(false);
                        if (typeof app.initRealtimeChannel === 'function') app.initRealtimeChannel();
                    } else {
                        app.setRealtimeStatus(true);
                    }
                });
            }
});

