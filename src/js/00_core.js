window.app = window.app || {};
window.addEventListener('unhandledrejection', function(event) {
    if (event.reason && event.reason.message && event.reason.message.includes("Unexpected token '<'")) {
        if (window.app && window.app.toast) {
            window.app.toast.show('error', 'Lỗi kết nối', 'Cloudflare hết hạn, vui lòng bấm vào đây để tải lại trang', 10000, () => {
                window.location.reload(true);
            });
        }
    }
});
window.addEventListener('error', function(event) {
    if (event.message && event.message.includes("Unexpected token '<'")) {
        if (window.app && window.app.toast) {
            window.app.toast.show('error', 'Lỗi kết nối', 'Cloudflare hết hạn, vui lòng bấm vào đây để tải lại trang', 10000, () => {
                window.location.reload(true);
            });
        }
    }
});


























































































app.sidebar = {
    isOpen: typeof window !== 'undefined' ? window.innerWidth >= 1024 : true,
    _userToggledOnDesktop: false,
    toggle: (force = null, isUserAction = true) => {
        const isDesktop = window.innerWidth >= 1024;
        const nextState = typeof force === 'boolean' ? force : !app.sidebar.isOpen;
        app.sidebar.isOpen = nextState;
        if (isDesktop && isUserAction) app.sidebar._userToggledOnDesktop = true;

        const sidebar = document.getElementById('vnb-sidebar');
        const backdrop = document.getElementById('vnb-sidebar-backdrop');
        const pill = document.getElementById('vnb-sidebar-pill');
        const extBtn = document.getElementById('vnb-sidebar-collapse');

        document.body.classList.toggle('vnb-sidebar-open', nextState);
        document.body.classList.toggle('vnb-sidebar-open-desktop', nextState && isDesktop);

        if (sidebar) {
            sidebar.setAttribute('aria-hidden', nextState ? 'false' : 'true');
        }
        if (backdrop) {
            if (nextState && !isDesktop) {
                backdrop.classList.remove('hidden');
            } else {
                backdrop.classList.add('hidden');
            }
        }
        if (nextState && !isDesktop) {
            document.documentElement.classList.add('no-scroll');
            document.body.classList.add('no-scroll');
        } else {
            document.documentElement.classList.remove('no-scroll');
            document.body.classList.remove('no-scroll');
        }
        if (pill) {
            pill.setAttribute('aria-expanded', nextState ? 'true' : 'false');
        }
        if (extBtn) {
            extBtn.setAttribute('aria-expanded', nextState ? 'true' : 'false');
        }
        if (typeof window !== 'undefined' && app.map && app.map.instance && typeof app.map.instance.invalidateSize === 'function') {
            setTimeout(() => { try { app.map.instance.invalidateSize(); } catch (e) {} }, 300);
        }
    },
    nav: (path) => {
        if (window.innerWidth < 1024) app.sidebar.toggle(false, false);
        const target = (path === '/search' && app.lastSearchUrl) ? app.lastSearchUrl : path;
        if (app.utils && app.utils.navigate) app.utils.navigate(target);
    },
    openNewsboard: () => {
        if (window.innerWidth < 1024) app.sidebar.toggle(false, false);
        if (app.newsboard && app.newsboard.open) app.newsboard.open();
    },
    openFloatingSearch: () => {
        if (window.innerWidth < 1024) app.sidebar.toggle(false, false);
        const target = app.lastSearchUrl || '/search';
        if (app.utils && app.utils.navigate) app.utils.navigate(target);
    },
    updateActive: (rawPath = null) => {
        const path = (rawPath || window.location.pathname || '/').split('?')[0];
        const items = document.querySelectorAll('#vnb-sidebar [data-nav-route]');
        items.forEach(el => {
            const target = el.getAttribute('data-nav-route');
            let isMatch = false;
            if (target === '/') {
                isMatch = path === '/' || path === '';
            } else if (target && target !== 'newsboard') {
                isMatch = path === target || path.startsWith(target + '/');
            }
            el.classList.toggle('is-active', isMatch);
        });
    }
};

const initCoreHeader = () => {
    const syncPillScroll = () => {
        const pill = document.getElementById('vnb-sidebar-pill');
        if (pill) {
            pill.classList.toggle('is-scrolled', window.scrollY > 24);
        }
    };

    let wasDesktop = window.innerWidth >= 1024;
    app.sidebar.toggle(wasDesktop, false);
    app.sidebar.updateActive();
    syncPillScroll();

    let scrollTicking = false;
    window.addEventListener('scroll', () => {
        if (!scrollTicking) {
            window.requestAnimationFrame(() => {
                syncPillScroll();
                scrollTicking = false;
            });
            scrollTicking = true;
        }
    }, { passive: true });

    let resizeTicking = false;
    window.addEventListener('resize', () => {
        if (!resizeTicking) {
            window.requestAnimationFrame(() => {
                const isDesktop = window.innerWidth >= 1024;
                if (isDesktop !== wasDesktop) {
                    wasDesktop = isDesktop;
                    if (isDesktop && !app.sidebar._userToggledOnDesktop) {
                        app.sidebar.toggle(true, false);
                    } else if (!isDesktop) {
                        app.sidebar.toggle(false, false);
                    } else {
                        app.sidebar.toggle(app.sidebar.isOpen, false);
                    }
                }
                if (app.toast && app.toast.updatePosition) app.toast.updatePosition();
                resizeTicking = false;
            });
            resizeTicking = true;
        }
    }, { passive: true });

    if (app.toast && app.toast.updatePosition) app.toast.updatePosition();

    // Mobile interactive finger-tracking swipe gestures for sidebar
    let swipeStartX = 0;
    let swipeStartY = 0;
    let swipeStartTime = 0;
    let swipeTracking = false;
    let swipeDragging = false;
    let swipeWasOpen = false;
    let swipeWidth = 320;
    let swipeProgress = 0;

    const isSwipeExcluded = (target) => {
        if (!target || !target.closest) return true;
        if (document.body.classList.contains('auth-view-active') || document.documentElement.classList.contains('app-discontinued-mode')) return true;
        if (document.querySelector('div[id$="-modal"]:not(.hidden)')) return true;
        if (target.closest('input, textarea, select, .vnbus-slider, .leaflet-container, .wm-draggable, #toast-container, #admin-zoom-container, #manager-blur-container, [id^="crop-"]')) return true;
        let el = target;
        while (el && el !== document.body && el !== document.documentElement) {
            if (el.id === 'vnb-sidebar' || el.id === 'vnb-sidebar-backdrop') break;
            if (el.scrollWidth > el.clientWidth + 4) {
                const ox = window.getComputedStyle(el).overflowX;
                if (ox === 'auto' || ox === 'scroll') return true;
            }
            el = el.parentElement;
        }
        return false;
    };

    const clearSwipeInlineStyles = () => {
        const sidebar = document.getElementById('vnb-sidebar');
        const backdrop = document.getElementById('vnb-sidebar-backdrop');
        const pill = document.getElementById('vnb-sidebar-pill');
        const floatActions = document.getElementById('vnb-floating-actions');
        [sidebar, backdrop, pill, floatActions].forEach(el => {
            if (!el) return;
            el.style.transition = '';
            el.style.transform = '';
            el.style.opacity = '';
            el.style.pointerEvents = '';
        });
    };

    document.addEventListener('touchstart', (e) => {
        if (window.innerWidth >= 1024 || e.touches.length !== 1) {
            swipeTracking = false;
            return;
        }
        if (isSwipeExcluded(e.target)) {
            swipeTracking = false;
            return;
        }
        const wasOpen = !!app.sidebar.isOpen;
        if (!wasOpen) {
            if (document.body.classList.contains('exhibition-view-active')) {
                swipeTracking = false;
                return;
            }
            try {
                if (localStorage.getItem('vnbus_sidebar_swipe') === '0') {
                    swipeTracking = false;
                    return;
                }
            } catch (err) {}
        }
        const sidebar = document.getElementById('vnb-sidebar');
        swipeStartX = e.touches[0].clientX;
        swipeStartY = e.touches[0].clientY;
        swipeStartTime = Date.now();
        swipeWasOpen = wasOpen;
        swipeWidth = (sidebar ? sidebar.offsetWidth : (window.innerWidth - 24)) + 28;
        swipeProgress = swipeWasOpen ? 1 : 0;
        swipeDragging = false;
        swipeTracking = true;
    }, { passive: true });

    document.addEventListener('touchmove', (e) => {
        if (!swipeTracking || e.touches.length !== 1) return;
        const dx = e.touches[0].clientX - swipeStartX;
        const dy = e.touches[0].clientY - swipeStartY;

        if (!swipeDragging) {
            if (Math.abs(dy) > 12 && Math.abs(dy) > Math.abs(dx) * 1.1) {
                swipeTracking = false;
                return;
            }
            if (Math.abs(dx) < 10 || Math.abs(dx) <= Math.abs(dy) * 1.1) return;
            if ((!swipeWasOpen && dx < 0) || (swipeWasOpen && dx > 0)) {
                swipeTracking = false;
                return;
            }
            swipeDragging = true;
            const sidebar = document.getElementById('vnb-sidebar');
            const backdrop = document.getElementById('vnb-sidebar-backdrop');
            const pill = document.getElementById('vnb-sidebar-pill');
            const floatActions = document.getElementById('vnb-floating-actions');
            if (backdrop) backdrop.classList.remove('hidden');
            [sidebar, backdrop, pill, floatActions].forEach(el => {
                if (el) el.style.transition = 'none';
            });
            if (sidebar) sidebar.style.pointerEvents = 'auto';
        }

        const p = swipeWasOpen
            ? Math.max(0, Math.min(1, 1 + dx / swipeWidth))
            : Math.max(0, Math.min(1, dx / swipeWidth));
        swipeProgress = p;

        const sidebar = document.getElementById('vnb-sidebar');
        const backdrop = document.getElementById('vnb-sidebar-backdrop');
        const pill = document.getElementById('vnb-sidebar-pill');
        const floatActions = document.getElementById('vnb-floating-actions');

        if (sidebar) {
            sidebar.style.transform = `translateX(${(p - 1) * swipeWidth}px)`;
            sidebar.style.opacity = String(Math.min(1, 0.25 + p * 0.75));
        }
        if (backdrop) backdrop.style.opacity = String(p);
        if (pill) pill.style.opacity = String(1 - p);
        if (floatActions) floatActions.style.opacity = String(1 - p);
    }, { passive: true });

    const finishSwipe = (e) => {
        if (!swipeTracking) return;
        swipeTracking = false;
        if (!swipeDragging) return;
        swipeDragging = false;

        const touch = e.changedTouches && e.changedTouches[0];
        const dx = touch ? (touch.clientX - swipeStartX) : 0;
        const dt = Math.max(1, Date.now() - swipeStartTime);
        const velocity = dx / dt;

        let shouldOpen = swipeProgress >= 0.4;
        if (Math.abs(velocity) > 0.35) {
            shouldOpen = velocity > 0;
        }

        clearSwipeInlineStyles();
        requestAnimationFrame(() => {
            app.sidebar.toggle(shouldOpen);
        });
    };

    document.addEventListener('touchend', finishSwipe, { passive: true });
    document.addEventListener('touchcancel', finishSwipe, { passive: true });

    document.addEventListener('input', (e) => {
        if (e.target && e.target.tagName === 'TEXTAREA' && e.target.classList && e.target.classList.contains('info-input')) {
            if (window.app && window.app.utils && window.app.utils.autoResizeTextarea) {
                window.app.utils.autoResizeTextarea(e.target);
            }
        }
    });

    if (window.app && window.app.ui && window.app.ui.initSliderEditableBadges) {
        window.app.ui.initSliderEditableBadges();
    }
};

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initCoreHeader);
} else {
    initCoreHeader();
}

Object.assign(window.app, {
    db: {
      init: () => {
          return new Promise((resolve, reject) => {
              const request = indexedDB.open('vnbus_draft_db', 1);
              request.onupgradeneeded = (e) => {
                  const db = e.target.result;
                  if (!db.objectStoreNames.contains('draft_photo')) {
                      db.createObjectStore('draft_photo');
                  }
              };
              request.onsuccess = (e) => resolve(e.target.result);
              request.onerror = (e) => reject(e.target.error);
          });
      },
      savePhoto: async (file) => {
          try {
              const db = await app.db.init();
              return new Promise((resolve, reject) => {
                  const tx = db.transaction('draft_photo', 'readwrite');
                  const store = tx.objectStore('draft_photo');
                  const request = store.put({ file: file }, 'current_photo');
                  request.onsuccess = () => resolve();
                  request.onerror = (e) => reject(e.target.error);
              });
          } catch (e) { console.warn("Lỗi lưu ảnh draft", e); }
      },
      getPhoto: async () => {
          try {
              const db = await app.db.init();
              return new Promise((resolve, reject) => {
                  const tx = db.transaction('draft_photo', 'readonly');
                  const store = tx.objectStore('draft_photo');
                  const request = store.get('current_photo');
                  request.onsuccess = (e) => resolve(e.target.result);
                  request.onerror = (e) => reject(e.target.error);
              });
          } catch (e) { console.warn("Lỗi lấy ảnh draft", e); return null; }
      },
      clearPhoto: async () => {
          try {
              const db = await app.db.init();
              return new Promise((resolve, reject) => {
                  const tx = db.transaction('draft_photo', 'readwrite');
                  const store = tx.objectStore('draft_photo');
                  const request = store.delete('current_photo');
                  request.onsuccess = () => resolve();
                  request.onerror = (e) => reject(e.target.error);
              });
          } catch (e) { console.warn("Lỗi xóa ảnh draft", e); }
      }
  },

    toast: {
                currentOfflineToast: null,
                // Neo khay toast ngay dưới header: header cao bao nhiêu (có/không ô tìm kiếm) thì toast cách đúng khoảng đệm ấy.
                // Header đang trượt lên (cuộn xuống) hoặc bị ẩn (trang auth) thì toast neo sát mép trên màn hình.
                updatePosition: () => {
                    const container = document.getElementById('toast-container');
                    if (!container) return;
                    const GAP = 16;
                    container.style.top = `calc(env(safe-area-inset-top, 0px) + ${GAP}px)`;
                },
                show: (type, title, message, duration = 10000, onClickAction = null, opts = {}) => {
                    const container = document.getElementById('toast-container');
                    if (!container) return null;
                    const toast = document.createElement('div');
                    toast.className = 'toast-card toast-enter border shadow-2xl rounded-2xl p-4 flex items-start gap-3 w-11/12 max-w-sm cursor-pointer mx-auto pointer-events-auto';
                    let iconHtml = '';
                    if (opts && opts.icon) {
                        const c = /^#[0-9a-fA-F]{3,8}$/.test(opts.color || '') ? opts.color : '#18181b';
                        iconHtml = `<div class="ct-icon w-8 h-8 rounded-full flex items-center justify-center shrink-0" style="--ct-color:${c};"><i class="fa-solid ${app.utils.escapeAttr(opts.icon)} text-sm"></i></div>`;
                    } else if (type === 'success') {
                        iconHtml = '<div class="w-8 h-8 rounded-full bg-green-50 text-green-600 flex items-center justify-center shrink-0 border border-green-100 shadow-sm"><i class="fa-solid fa-check text-sm"></i></div>';
                    } else if (type === 'error' || type === 'offline') {
                        iconHtml = `<div class="w-8 h-8 rounded-full bg-red-50 text-red-600 flex items-center justify-center shrink-0 border border-red-100 shadow-sm"><i class="fa-solid ${type === 'offline' ? 'fa-wifi-slash' : 'fa-triangle-exclamation'} text-sm"></i></div>`;
                    } else if (type === 'heart') {
                        iconHtml = '<div class="w-8 h-8 rounded-full bg-red-50 text-red-600 flex items-center justify-center shrink-0 border border-red-100 shadow-sm"><i class="fa-solid fa-heart text-sm"></i></div>';
                    } else {
                        iconHtml = '<div class="w-8 h-8 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center shrink-0 border border-blue-100 shadow-sm"><i class="fa-solid fa-bell text-sm"></i></div>';
                    }
                    toast.innerHTML = `
                        ${iconHtml}
                        <div class="flex-1 overflow-hidden pointer-events-none select-none">
                            <h4 class="text-sm font-bold text-foreground leading-tight">${title}</h4>
                            ${message ? `<p class="text-[12px] text-muted-foreground mt-1 leading-relaxed">${message}</p>` : ''}
                        </div>
                    `;
                    // Cập nhật vị trí khay toast ngay trước khi chèn (đỉnh header + khoảng đệm)
                    app.toast.updatePosition();
                    container.prepend(toast);

                    const removeToast = () => {
                        toast.style.animation = 'none';
                        toast.style.transition = 'transform 0.3s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.3s ease-out';
                        void toast.offsetHeight;
                        toast.style.transform = 'translateY(-40px) scale(0.95)';
                        toast.style.opacity = '0';
                        setTimeout(() => toast.remove(), 300);
                    };

                    let timeout;
                    if (duration > 0) timeout = setTimeout(removeToast, duration);
                    let startX = 0, startY = 0, currentX = 0, currentY = 0;
                    let lastX = 0, lastY = 0, lastTime = 0;
                    let velocityX = 0, velocityY = 0;
                    let isDragging = false;
                    let hasMoved = false;
                    const onStart = (e) => {
                        isDragging = true;
                        hasMoved = false; 
                        startX = e.touches ? e.touches[0].clientX : e.clientX;
                        startY = e.touches ? e.touches[0].clientY : e.clientY;
                        currentX = startX; currentY = startY; lastX = startX; lastY = startY;
                        lastTime = Date.now();
                        toast.style.transition = 'transform 0.15s cubic-bezier(0.16, 1, 0.3, 1)'; 
                        toast.style.animation = 'none';
                        toast.style.transform = 'scale(0.95)';
                        if (timeout) clearTimeout(timeout);
                    };
                    const onMove = (e) => {
                        if (!isDragging) return;
                        currentX = e.touches ? e.touches[0].clientX : e.clientX;
                        currentY = e.touches ? e.touches[0].clientY : e.clientY;
                        const diffX = currentX - startX;
                        let diffY = currentY - startY;
                        if (Math.abs(diffX) > 5 || Math.abs(diffY) > 5) {
                            hasMoved = true;
                            toast.style.transition = 'none'; 
                        }
                        if (hasMoved) {
                            if (diffY > 0) diffY = diffY * 0.2; 
                            toast.style.transform = `translate(${diffX}px, ${diffY}px)`;
                            const distance = Math.sqrt(diffX * diffX + diffY * diffY);
                            toast.style.opacity = Math.max(0, 1 - distance / 200);
                            const now = Date.now();
                            const dt = now - lastTime;
                            if (dt > 0) {
                                velocityX = (currentX - lastX) / dt;
                                velocityY = (currentY - lastY) / dt;
                            }
                            lastX = currentX; lastY = currentY; lastTime = now;
                        }
                    };
                    const onEnd = () => {
                        if (!isDragging) return;
                        isDragging = false;
                        toast.style.transition = 'transform 0.3s cubic-bezier(0.25, 1, 0.5, 1), opacity 0.3s ease-out';
                        void toast.offsetHeight;
                        if (!hasMoved) {
                            toast.style.transform = 'scale(1)';
                            toast.style.opacity = '1';
                            if (onClickAction) {
                                onClickAction();
                                removeToast();
                            } else {
                                if (duration > 0) timeout = setTimeout(removeToast, duration);
                            }
                            return;
                        }
                        const diffX = currentX - startX;
                        const diffY = currentY - startY;
                        const isSwipeFastX = Math.abs(velocityX) > 0.5;
                        const isSwipeFastY = velocityY < -0.5; 
                        if (Math.abs(diffX) > 60 || diffY < -40 || isSwipeFastX || isSwipeFastY) {
                            let endX = diffX;
                            let endY = diffY < 0 ? diffY : 0;
                            if (Math.abs(diffX) > 60 || isSwipeFastX) endX = Math.sign(diffX || velocityX) * window.innerWidth;
                            else if (diffY < -40 || isSwipeFastY) endY = -window.innerHeight;
                            toast.style.transform = `translate(${endX}px, ${endY}px)`;
                            toast.style.opacity = '0';
                            setTimeout(() => toast.remove(), 300);
                        } else {
                            toast.style.transform = 'translate(0, 0)';
                            toast.style.opacity = '1';
                            if (duration > 0) timeout = setTimeout(removeToast, duration);
                        }
                    };
                    toast.addEventListener('touchstart', onStart, { passive: true });
                    toast.addEventListener('touchmove', onMove, { passive: true });
                    toast.addEventListener('touchend', onEnd);
                    toast.addEventListener('mousedown', onStart);
                    toast.addEventListener('mouseleave', onEnd);
                    toast.addEventListener('mousemove', onMove);
                    toast.addEventListener('mouseup', onEnd);
                    return removeToast;
                },
                createProgress: (title) => {
                    const container = document.getElementById('toast-container');
                    if (!container) return null;
                    const toastId = 'toast-prog-' + Date.now();
                    const toast = document.createElement('div');
                    toast.className = 'toast-card toast-enter border shadow-2xl rounded-2xl p-4 flex items-center gap-3 w-11/12 max-w-sm mx-auto pointer-events-auto';
                    toast.id = toastId;
                    toast.innerHTML = `
                        <div class="relative w-8 h-8 flex justify-center items-center shrink-0">
                            <svg class="w-full h-full transform -rotate-90 absolute inset-0" viewBox="0 0 120 120">
                                <circle class="stroke-gray-200 dark:stroke-gray-700" cx="60" cy="60" r="54" fill="none" stroke-width="12" />
                                <circle id="${toastId}-circle" class="transition-all duration-300 ease-out stroke-black dark:stroke-white" cx="60" cy="60" r="54" fill="none" stroke-width="12" stroke-dasharray="339.29" stroke-dashoffset="339.29" stroke-linecap="round" />
                            </svg>
                            <div class="absolute inset-0 z-10 flex justify-center items-center pointer-events-none">
                                <div class="w-[14px] h-[14px] overflow-hidden flex justify-center items-center mask-y-fade">
                                    <i class="fa-solid fa-up-long text-[13px] text-foreground upload-arrow-anim text-center"></i>
                                </div>
                            </div>
                        </div>
                        <div class="flex-1 overflow-hidden pointer-events-none select-none">
                            <h4 id="${toastId}-title" class="text-sm font-bold text-foreground leading-tight">${title}</h4>
                            <p id="${toastId}-desc" class="text-[12px] text-muted-foreground mt-0.5 leading-relaxed truncate">Vui lòng đợi trong giây lát...</p>
                        </div>
                    `;
                    app.toast.updatePosition();
                    container.prepend(toast);
                    let startY = 0, currentY = 0, isDragging = false;
                    toast.addEventListener('touchstart', (e) => { 
                        isDragging = true; startY = e.touches[0].clientY; 
                        toast.style.transition = 'none'; 
                    }, {passive: true});
                    toast.addEventListener('touchmove', (e) => {
                        if(!isDragging) return;
                        currentY = e.touches[0].clientY;
                        let diffY = currentY - startY;
                        if (diffY < 0) diffY = diffY * 0.25;
                        else diffY = diffY * 0.1;
                        toast.style.transform = `translateY(${diffY}px)`;
                    }, {passive: true});
                    toast.addEventListener('touchend', () => {
                        isDragging = false;
                        toast.style.transition = 'transform 0.5s cubic-bezier(0.175, 0.885, 0.32, 1.275)';
                        toast.style.transform = 'translateY(0) scale(1)';
                    });
                    return {
                        id: toastId,
                        element: toast,
                        update: (percent, newTitle, newDesc) => {
                            const circle = document.getElementById(`${toastId}-circle`);
                            const titleEl = document.getElementById(`${toastId}-title`);
                            const descEl = document.getElementById(`${toastId}-desc`);
                            if(circle) {
                                const offset = 339.29 * (1 - Math.min(100, Math.max(0, percent)) / 100);
                                circle.style.strokeDashoffset = offset;
                            }
                            if(titleEl && newTitle) titleEl.innerText = newTitle;
                            if(descEl && newDesc) descEl.innerText = newDesc;
                        },
                        remove: () => {
                            toast.style.transition = 'transform 0.3s ease-in, opacity 0.3s ease-out';
                            toast.style.transform = 'translateY(-40px) scale(0.95)';
                            toast.style.opacity = '0';
                            setTimeout(() => toast.remove(), 300);
                        }
                    };
                }
            },

    customToasts: {
                loaded: false,
                show: async () => {
                    if (app.customToasts.loaded) return;
                    app.customToasts.loaded = true;
                    try {
                        const { data, error } = await window.sb.from('custom_toasts')
                            .select('id, title, message, icon, color, link_url, link_label, sort_order, show_mode, duration')
                            .eq('is_active', true)
                            .order('sort_order', { ascending: true })
                            .order('created_at', { ascending: true });
                        if (error || !data || data.length === 0) return;
                        let delay = 0;
                        data.forEach((t) => {
                            const onceKey = 'vnbus_ct_seen_' + t.id;
                            if (t.show_mode === 'once') {
                                try { if (localStorage.getItem(onceKey)) return; } catch (e) {}
                            }
                            const dur = parseInt(t.duration, 10);
                            const durationMs = (isNaN(dur) ? 12 : dur) * 1000;
                            setTimeout(() => {
                                const opts = { icon: t.icon, color: t.color };
                                let onClick = null;
                                if (t.link_url) {
                                    onClick = () => {
                                        if (t.link_url.startsWith('/')) app.utils.navigate(t.link_url);
                                        else window.open(t.link_url, '_blank', 'noopener');
                                    };
                                }
                                app.toast.show('info', app.utils.escapeHtml(t.title), app.utils.escapeHtml(t.message || ''), durationMs, onClick, opts);
                                if (t.show_mode === 'once') { try { localStorage.setItem(onceKey, '1'); } catch (e) {} }
                            }, delay);
                            delay += 400;
                        });
                    } catch (e) {}
                }
            },    loadingBar: {
                interval: null,
                timeout1: null,
                timeout2: null,
                start: () => {
                    const bar = document.getElementById('top-loading-bar');
                    if (!bar) return;
                    clearInterval(app.loadingBar.interval);
                    clearTimeout(app.loadingBar.timeout1);
                    clearTimeout(app.loadingBar.timeout2);
                    bar.style.transition = 'none';
                    bar.style.width = '0%';
                    bar.style.opacity = '1';
                    void bar.offsetWidth; 
                    bar.style.transition = 'width 0.3s ease, opacity 0.2s ease';
                    bar.style.width = '30%'; 
                    let progress = 30;
                    app.loadingBar.interval = setInterval(() => {
                        progress += (100 - progress) * 0.1; 
                        if (progress > 90) progress = 90;
                        bar.style.width = progress + '%';
                    }, 150);
                },
                finish: () => {
                    const bar = document.getElementById('top-loading-bar');
                    if (!bar) return;
                    clearInterval(app.loadingBar.interval);
                    clearTimeout(app.loadingBar.timeout1);
                    clearTimeout(app.loadingBar.timeout2);
                    bar.style.transition = 'width 0.2s ease-out, opacity 0.2s ease';
                    bar.style.width = '100%'; 
                    app.loadingBar.timeout1 = setTimeout(() => {
                        bar.style.opacity = '0'; 
                        app.loadingBar.timeout2 = setTimeout(() => {
                            bar.style.transition = 'none';
                            bar.style.width = '0%'; 
                        }, 250);
                    }, 250);
                }
            },

            // Tự động kích hoạt thanh tải trên cùng hoặc pill làm mới khi trang được reload/refresh trong phiên
            _sessionAutoLoadStarted: (() => {
                try {
                    const isAppLoaded = sessionStorage.getItem('vnbus_app_loaded') === '1';
                    const isRefreshing = sessionStorage.getItem('vnbus_is_refreshing') === '1';
                    if (isAppLoaded || isRefreshing) {
                        setTimeout(() => {
                            if (window.app && app.loadingBar && app.loadingBar.start) {
                                app.loadingBar.start();
                            }
                        }, 10);
                        if (isRefreshing) {
                            const setRefreshingPill = () => {
                                const badge = document.getElementById('app-pull-refresh-badge');
                                const icon = document.getElementById('app-pull-refresh-icon');
                                const text = document.getElementById('app-pull-refresh-text');
                                const inner = document.getElementById('app-pull-refresh-inner');
                                if (badge) badge.classList.remove('opacity-0');
                                if (text) text.innerText = 'Đang làm mới...';
                                if (icon) {
                                    icon.className = 'tracker-dots tracker-dots-sm';
                                    icon.innerHTML = '<span></span><span></span><span></span>';
                                }
                                if (inner) {
                                    inner.classList.add('bg-black', 'text-white');
                                    inner.classList.remove('bg-card', 'text-foreground');
                                }
                            };
                            if (document.readyState === 'loading') {
                                document.addEventListener('DOMContentLoaded', setRefreshingPill);
                            } else {
                                setRefreshingPill();
                            }
                        }
                    }
                } catch (e) {}
                return true;
            })(),
            _initialLoadingDismissed: false,
            _headerLogoTimer: null,
            _headerLogoTransitioned: false,
            _headerLogoComplete: false,
            transitionHeaderLogo: () => {
                app._headerLogoTransitioned = true;
                app._headerLogoComplete = true;
            },
            dismissInitialLoadingScreen: () => {
                try {
                    sessionStorage.setItem('vnbus_app_loaded', '1');
                } catch (e) {}

                const wasRefreshing = (function() {
                    try {
                        return sessionStorage.getItem('vnbus_is_refreshing') === '1';
                    } catch (e) { return false; }
                })();
                try {
                    sessionStorage.removeItem('vnbus_is_refreshing');
                } catch (e) {}

                if (app.loadingBar && app.loadingBar.finish) {
                    app.loadingBar.finish();
                }

                if (wasRefreshing) {
                    const badge = document.getElementById('app-pull-refresh-badge');
                    if (badge) {
                        setTimeout(() => {
                            badge.classList.add('opacity-0');
                            document.documentElement.classList.remove('app-is-refreshing');
                        }, 300);
                    }
                }

                if (app._initialLoadingDismissed) return;
                app._initialLoadingDismissed = true;
                const loadingScreen = document.getElementById('loading-screen');
                const appContainer = document.getElementById('app-container');
                if (appContainer) {
                    appContainer.style.display = 'block';
                    void appContainer.offsetHeight;
                    appContainer.style.opacity = '1';
                }
                if (loadingScreen) {
                    loadingScreen.style.opacity = '0';
                    loadingScreen.style.pointerEvents = 'none';
                    setTimeout(() => {
                        loadingScreen.style.display = 'none';
                    }, 400);
                }
                if (!app._headerLogoTransitioned) {
                    if (app._headerLogoTimer) clearTimeout(app._headerLogoTimer);
                    app._headerLogoTimer = setTimeout(() => {
                        app.transitionHeaderLogo();
                    }, 3000);
                }
            },

    ui: {
                initSliderEditableBadges: () => {
                    if (window._sliderEditableBadgesInit) return;
                    window._sliderEditableBadgesInit = true;

                    const sliderMap = {
                        'crop-rotate-val': { slider: 'crop-rotate-slider', unit: '°' },
                        'val-brightness': { slider: 'adj-brightness', unit: '%' },
                        'val-contrast': { slider: 'adj-contrast', unit: '%' },
                        'val-saturation': { slider: 'adj-saturation', unit: '%' },
                        'val-denoise': { slider: 'adj-denoise', unit: '%' },
                        'wm-rotate-val': { slider: 'wm-rotate-slider', unit: '°' },
                        'wm-scale-val': { slider: 'wm-scale-slider', unit: '%' },
                        'wm-bar-scale-val': { slider: 'wm-bar-scale-slider', unit: '%' },
                        'mgr-wm-scale-val': { slider: 'mgr-wm-scale', unit: '%' },
                        'mgr-wm-dx-val': { slider: 'mgr-wm-dx', unit: ' px' },
                        'mgr-wm-dy-val': { slider: 'mgr-wm-dy', unit: ' px' }
                    };

                    document.addEventListener('click', (e) => {
                        const badge = e.target.closest('[data-slider], #crop-rotate-val, #val-brightness, #val-contrast, #val-saturation, #val-denoise, #wm-rotate-val, #wm-scale-val, #wm-bar-scale-val, #mgr-wm-scale-val, #mgr-wm-dx-val, #mgr-wm-dy-val');
                        if (!badge) return;

                        if (badge.dataset.isEditing === 'true') return;

                        let sliderId = badge.getAttribute('data-slider');
                        let unit = badge.getAttribute('data-unit');
                        if (!sliderId && sliderMap[badge.id]) {
                            sliderId = sliderMap[badge.id].slider;
                            unit = sliderMap[badge.id].unit;
                        }

                        const slider = sliderId ? document.getElementById(sliderId) : null;
                        if (!slider) return;

                        e.preventDefault();
                        e.stopPropagation();

                        if (!unit) {
                            const text = badge.textContent || '';
                            if (text.includes('°')) unit = '°';
                            else if (text.includes('%')) unit = '%';
                            else if (text.includes('px')) unit = ' px';
                            else unit = '';
                        }

                        const min = slider.min !== '' ? parseFloat(slider.min) : -Infinity;
                        const max = slider.max !== '' ? parseFloat(slider.max) : Infinity;
                        const step = (slider.step !== '' && slider.step !== 'any') ? parseFloat(slider.step) : 1;

                        const currentVal = slider.value !== undefined ? slider.value : '';
                        const oldVal = currentVal;

                        badge.dataset.isEditing = 'true';

                        const wrapper = document.createElement('span');
                        wrapper.className = 'inline-flex items-center justify-center p-0 m-0';

                        const input = document.createElement('input');
                        input.type = 'text';
                        input.inputMode = (min < 0 || step < 1) ? 'text' : 'numeric';
                        input.value = currentVal;
                        input.className = 'bg-transparent text-center font-mono font-bold text-[10px] text-foreground outline-none p-0 m-0 border-none';
                        input.style.width = Math.max(22, (String(currentVal).length + 0.5) * 7.5) + 'px';
                        input.style.lineHeight = '1';

                        const unitSpan = document.createElement('span');
                        unitSpan.className = 'font-mono font-bold text-[10px] text-muted-foreground select-none pointer-events-none';
                        unitSpan.style.lineHeight = '1';
                        unitSpan.innerText = unit;

                        wrapper.appendChild(input);
                        if (unit) wrapper.appendChild(unitSpan);

                        badge.innerHTML = '';
                        badge.appendChild(wrapper);

                        badge.classList.add('ring-1', 'ring-ring', 'border-ring', 'bg-card');

                        setTimeout(() => {
                            input.focus();
                            input.select();
                        }, 20);

                        let finished = false;

                        const cleanup = () => {
                            badge.dataset.isEditing = 'false';
                            badge.classList.remove('ring-1', 'ring-ring', 'border-ring', 'bg-card');
                        };

                        const revert = () => {
                            if (finished) return;
                            finished = true;
                            cleanup();
                            badge.innerText = oldVal + unit;
                        };

                        const commit = () => {
                            if (finished) return;
                            finished = true;
                            cleanup();

                            let raw = input.value.trim();
                            if (unit) {
                                const escapedUnit = unit.trim().replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');
                                if (escapedUnit) {
                                    raw = raw.replace(new RegExp('[\\s' + escapedUnit + ']', 'g'), '');
                                }
                            }

                            if (raw === '' || isNaN(Number(raw)) || raw === '-' || raw === '+') {
                                badge.innerText = oldVal + unit;
                                return;
                            }

                            let num = parseFloat(raw);
                            if (isNaN(num)) {
                                badge.innerText = oldVal + unit;
                                return;
                            }

                            if (num < min) num = min;
                            if (num > max) num = max;

                            if (step && step > 0) {
                                const base = min !== -Infinity ? min : 0;
                                num = Math.round((num - base) / step) * step + base;
                                if (step < 1) num = parseFloat(num.toFixed(4));
                            }

                            slider.value = num;

                            if (typeof slider.oninput === 'function') {
                                try { slider.oninput.call(slider); } catch(err) {}
                            }
                            slider.dispatchEvent(new Event('input', { bubbles: true }));
                            if (typeof slider.onchange === 'function') {
                                try { slider.onchange.call(slider); } catch(err) {}
                            }
                            slider.dispatchEvent(new Event('change', { bubbles: true }));

                            badge.innerText = num + unit;
                        };

                        input.addEventListener('input', () => {
                            let v = input.value;
                            if (min >= 0) v = v.replace(/-/g, '');
                            if (step >= 1) v = v.replace(/\./g, '');
                            v = v.replace(/[^0-9\.\-]/g, '');
                            if (v !== input.value) input.value = v;
                            input.style.width = Math.max(22, (input.value.length + 0.5) * 7.5) + 'px';
                        });

                        input.addEventListener('keydown', (ke) => {
                            if (ke.key === 'Enter') {
                                ke.preventDefault();
                                commit();
                            } else if (ke.key === 'Escape') {
                                ke.preventDefault();
                                revert();
                            } else if (ke.key === 'ArrowUp') {
                                ke.preventDefault();
                                let cur = parseFloat(input.value) || 0;
                                cur = Math.min(max, cur + step);
                                if (step < 1) cur = parseFloat(cur.toFixed(4));
                                input.value = cur;
                                input.dispatchEvent(new Event('input'));
                            } else if (ke.key === 'ArrowDown') {
                                ke.preventDefault();
                                let cur = parseFloat(input.value) || 0;
                                cur = Math.max(min, cur - step);
                                if (step < 1) cur = parseFloat(cur.toFixed(4));
                                input.value = cur;
                                input.dispatchEvent(new Event('input'));
                            } else {
                                const allowedControlKeys = [
                                    'Backspace', 'Delete', 'Tab', 'Escape', 'Enter',
                                    'ArrowLeft', 'ArrowRight', 'Home', 'End'
                                ];
                                if (allowedControlKeys.includes(ke.key) || ke.ctrlKey || ke.metaKey) {
                                    return;
                                }
                                if (ke.key === '-' && min < 0) {
                                    if (input.selectionStart === 0 && (!input.value.includes('-') || input.selectionEnd > 0)) {
                                        return;
                                    }
                                }
                                if (ke.key === '.' && step < 1) {
                                    if (!input.value.includes('.')) {
                                        return;
                                    }
                                }
                                if (/^[0-9]$/.test(ke.key)) {
                                    return;
                                }
                                ke.preventDefault();
                            }
                        });

                        input.addEventListener('blur', () => {
                            commit();
                        });
                    });
                },
                alertInterval: null,
                showAlert: (msg, okCallback = null, cancelCallback = null, options = {}) => {
                    const cleanMsg = (msg || '').toLowerCase();
                    const isSuccess = cleanMsg.includes('thành công') || cleanMsg.includes('đã lưu') || cleanMsg.includes('đã cập nhật');
                    if (isSuccess && !okCallback && !cancelCallback && !options.countdown) {
                        app.toast.show('success', 'Thành công', msg);
                        return;
                    }
                    if (app.ui.alertInterval) clearInterval(app.ui.alertInterval);
                    if (app.ui.alertCloseTimeout) clearTimeout(app.ui.alertCloseTimeout);
                    document.getElementById('custom-alert-msg').innerHTML = msg;
                    const modal = document.getElementById('custom-alert-modal');
                    const content = document.getElementById('custom-alert-content');
                    const titleEl = document.getElementById('custom-alert-title');
                    const imgEl = document.getElementById('custom-alert-img');
                    const okBtn = document.getElementById('custom-alert-ok-btn');
                    const cancelBtn = document.getElementById('custom-alert-cancel-btn');
                    const iconBox = document.getElementById('custom-alert-icon');
                    if (titleEl) titleEl.innerText = options.title || "Thông báo";
                    if (iconBox) {
                        iconBox.style.display = options.hideButtons ? 'none' : 'flex';
                        iconBox.innerHTML = options.iconHtml || '<i class="fa-solid fa-bell text-xl text-foreground"></i>';
                    }
                    if (okBtn) {
                        if (okBtn.parentElement) okBtn.parentElement.style.display = '';
                        let defaultText = options.btnOkText || "Đồng ý";
                        okBtn.style.display = options.hideButtons ? 'none' : 'inline-flex';
                        if (options.isDestructive) {
                            okBtn.className = "w-full inline-flex items-center justify-center rounded-md border border-transparent shadow-sm px-4 py-2 bg-red-600 text-base font-medium text-white hover:bg-red-700 focus:outline-none sm:ml-3 sm:w-auto sm:text-sm transition";
                        } else {
                            okBtn.className = "w-full inline-flex items-center justify-center rounded-md border border-transparent shadow-sm px-4 py-2 bg-black text-base font-medium text-white hover:bg-gray-800 focus:outline-none sm:ml-3 sm:w-auto sm:text-sm transition";
                        }
                        if (options.countdown) {
                            okBtn.disabled = true;
                            okBtn.classList.add('opacity-50', 'cursor-not-allowed');
                            let timeLeft = 3;
                            okBtn.innerHTML = `${defaultText} (${timeLeft})`;
                            app.ui.alertInterval = setInterval(() => {
                                timeLeft--;
                                if (timeLeft <= 0) {
                                    clearInterval(app.ui.alertInterval);
                                    okBtn.disabled = false;
                                    okBtn.classList.remove('opacity-50', 'cursor-not-allowed');
                                    okBtn.innerHTML = defaultText;
                                } else {
                                    okBtn.innerHTML = `${defaultText} (${timeLeft})`;
                                }
                            }, 1000);
                        } else {
                            okBtn.disabled = false;
                            okBtn.classList.remove('opacity-50', 'cursor-not-allowed');
                            okBtn.innerHTML = defaultText;
                        }
                    }
                    if (imgEl) {
                        if (options.imgSrc) {
                            imgEl.src = options.imgSrc;
                            imgEl.classList.remove('hidden');
                        } else {
                            imgEl.src = "";
                            imgEl.classList.add('hidden');
                        }
                    }
                    if (cancelCallback || options.btnCancelText) {
                        cancelBtn.classList.remove('hidden');
                        cancelBtn.innerHTML = options.btnCancelText || "Hủy bỏ";
                        cancelBtn.style.display = options.hideButtons ? 'none' : 'inline-flex';
                        if (options.isCancelDestructive) {
                            cancelBtn.className = "mt-3 w-full inline-flex items-center justify-center rounded-md border border-transparent shadow-sm px-4 py-2 bg-red-600 text-base font-medium text-white hover:bg-red-700 focus:outline-none sm:mt-0 sm:ml-3 sm:w-auto sm:text-sm transition";
                        } else if (options.isCancelPrimary) {
                            cancelBtn.className = "mt-3 w-full inline-flex items-center justify-center rounded-md border border-transparent shadow-sm px-4 py-2 bg-black text-base font-medium text-white hover:bg-gray-800 focus:outline-none sm:mt-0 sm:ml-3 sm:w-auto sm:text-sm transition";
                        } else {
                            cancelBtn.className = "mt-3 w-full inline-flex items-center justify-center rounded-md border border-border shadow-sm px-4 py-2 bg-card text-base font-medium text-foreground hover:bg-accent focus:outline-none sm:mt-0 sm:ml-3 sm:w-auto sm:text-sm transition";
                        }
                        app.alertCancelCallback = cancelCallback || (() => { });
                    } else {
                        cancelBtn.classList.add('hidden');
                        cancelBtn.style.display = 'none';
                        app.alertCancelCallback = null;
                    }
                    modal.classList.remove('hidden');
                    content.classList.remove('modal-content-leave');
                    content.classList.add('modal-content-enter');
                    app.alertCallback = okCallback;
                    app.ui.lockScroll();
                },
                closeAlert: (isOk) => {
                    if (app.ui.alertInterval) clearInterval(app.ui.alertInterval);
                    if (app.ui.alertCloseTimeout) clearTimeout(app.ui.alertCloseTimeout);
                    const modal = document.getElementById('custom-alert-modal');
                    const content = document.getElementById('custom-alert-content');
                    content.classList.remove('modal-content-enter');
                    content.classList.add('modal-content-leave');
                    app.ui.alertCloseTimeout = setTimeout(() => {
                        modal.classList.add('hidden');
                        content.classList.remove('modal-content-leave');
                        app.ui.unlockScroll();
                        const cb = isOk ? app.alertCallback : app.alertCancelCallback;
                        app.alertCallback = null;
                        app.alertCancelCallback = null;
                        if (cb) cb();
                    }, 200);
                },
                showVerifiedPopup: (type, link) => {
                    let desc = "";
                    let helpUrl = "";
                    if (type === 'vvcc') {
                        helpUrl = 'https://www.vnbusarchive.io.vn/help/1537750814507008101';
                        desc = `Danh hiệu <b>VNBUSARCHIVE Verified Content Creator</b> được cấp cho các nhà sáng tạo nội dung sở hữu kênh truyền thông đạt chuẩn, có công lan tỏa hình ảnh giao thông công cộng đến với cộng đồng.<br><br><a href="${helpUrl}" target="_blank" class="text-foreground hover:underline font-bold text-[13px] inline-flex items-center">Tìm hiểu thêm về danh hiệu này</a>`;
                        if (link) {
                            app.ui.showAlert(desc, 
                                () => { window.open(link, '_blank'); }, 
                                null, 
                                {
                                    title: "VNBUSARCHIVE Verified",
                                    iconHtml: '<i class="fa-solid fa-circle-check text-3xl text-foreground"></i>',
                                    btnOkText: '<i class="fa-solid fa-arrow-up-right-from-square mr-2 text-[12px] pt-0.5"></i> Xem kênh',
                                    btnCancelText: "Đóng"
                                }
                            );
                        } else {
                            app.ui.showAlert(desc, 
                                null, 
                                null, 
                                {
                                    title: "VNBUSARCHIVE Verified",
                                    iconHtml: '<i class="fa-solid fa-circle-check text-3xl text-foreground"></i>',
                                    btnOkText: "Đóng"
                                }
                            );
                        }
                    } else if (type === 'dev') {
                        helpUrl = 'https://www.vnbusarchive.io.vn/help/1538729901798989934';
                        desc = `Danh hiệu <b>VNBUSARCHIVE Code Contributor</b> được cấp cho các lập trình viên đã có đóng góp Pull Request hợp lệ trên GitHub cho dự án.<br><br><a href="${helpUrl}" target="_blank" class="text-foreground hover:underline font-bold text-[13px] inline-flex items-center">Tìm hiểu thêm về danh hiệu này</a>`;
                        app.ui.showAlert(desc, 
                            null, 
                            null, 
                            {
                                title: "VNBUSARCHIVE Verified",
                                iconHtml: '<i class="fa-solid fa-code text-3xl text-foreground"></i>',
                                btnOkText: "Đóng"
                            }
                        );
                    } else if (type === 'trusted') {
                        helpUrl = 'https://www.vnbusarchive.io.vn/help/1553453963427324017';
                        desc = `Tài khoản đạt từ <b>450 điểm uy tín</b>. Ảnh đăng tải được bỏ qua bước kiểm duyệt chất lượng.<br><br><a href="${helpUrl}" target="_blank" class="text-foreground hover:underline font-bold text-[13px] inline-flex items-center">Tìm hiểu thêm về Điểm uy tín</a>`;
                        app.ui.showAlert(desc,
                            null,
                            null,
                            {
                                title: "Tín nhiệm",
                                iconHtml: '<i class="fa-solid fa-star text-3xl text-foreground"></i>',
                                btnOkText: "Đóng"
                            }
                        );
                    } else if (type === 'newbie') {
                        desc = `Thành viên mới gia nhập VNBUSARCHIVE.`;
                        app.ui.showAlert(desc,
                            null,
                            null,
                            {
                                title: "Mầm non",
                                iconHtml: '<i class="fa-solid fa-seedling text-3xl text-foreground"></i>',
                                btnOkText: "Đóng"
                            }
                        );
                    }
                },
                showReputationMap: (scoreOverride) => {
                    let score = Number(scoreOverride);
                    if (!Number.isFinite(score)) {
                        if (app.upload && Number.isFinite(Number(app.upload.currentReputationScore))) {
                            score = Number(app.upload.currentReputationScore);
                        } else {
                            const valEl = document.getElementById('reputation-score-val');
                            const parsed = valEl ? parseInt(valEl.innerText, 10) : 100;
                            score = Number.isFinite(parsed) ? parsed : 100;
                        }
                    }

                    const milestones = [
                        { id: 'm0', min: -Infinity, max: -51, label: '< -50', perk: '1 ảnh/ngày', sub: '' },
                        { id: 'm1', min: -50, max: 0, label: '-50 - 0', perk: '3 ảnh/ngày', sub: '' },
                        { id: 'm2', min: 1, max: 49, label: '1 - 49', perk: '5 ảnh/ngày', sub: '' },
                        { id: 'm3', min: 50, max: 99, label: '50 - 99', perk: '8 ảnh/ngày', sub: '' },
                        { id: 'm4', min: 100, max: 100, label: '100', perk: '10 ảnh/ngày', sub: 'Mặc định' },
                        { id: 'm5', min: 101, max: 130, label: '101 - 130', perk: '15 ảnh/ngày', sub: '' },
                        { id: 'm6', min: 131, max: 160, label: '131 - 160', perk: '20 ảnh/ngày', sub: '' },
                        { id: 'm7', min: 161, max: 199, label: '161 - 199', perk: '25 ảnh/ngày', sub: '' },
                        { id: 'm8', min: 200, max: 449, label: '200 - 449', perk: '30 ảnh/ngày', sub: '' },
                        { id: 'm9', min: 450, max: 499, label: '450 - 499', perk: 'Tín nhiệm', sub: 'Bỏ qua duyệt chất lượng' },
                        { id: 'm10', min: 500, max: Infinity, label: '500', perk: 'Tối đa', sub: '' }
                    ];

                    let currentIdx = milestones.findIndex(m => score >= m.min && score <= m.max);
                    if (currentIdx === -1) currentIdx = 4;
                    const currentTier = milestones[currentIdx];
                    const nextTier = milestones[currentIdx + 1] || null;
                    const pointsToNext = nextTier ? Math.max(0, nextTier.min - score) : 0;
                    const overallPct = Math.max(0, Math.min(100, Math.round((score / 500) * 100)));
                    const repMult = (app.maintenance && app.maintenance.getReputationMultiplier) ? app.maintenance.getReputationMultiplier() : 1;

                    const barTicks = [
                        { val: 0, posStyle: 'left: 3px; top: 50%; transform: translateY(-50%);' },
                        { val: 100, posStyle: 'left: 20%; top: 50%; transform: translate(-50%, -50%);' },
                        { val: 200, posStyle: 'left: 40%; top: 50%; transform: translate(-50%, -50%);' },
                        { val: 450, posStyle: 'left: 90%; top: 50%; transform: translate(-50%, -50%);' },
                        { val: 500, posStyle: 'right: 3px; top: 50%; transform: translateY(-50%);' }
                    ];
                    const barDotsHtml = barTicks.map(t => {
                        const isFilled = score >= t.val && overallPct >= (t.val / 500) * 100 && (t.val > 0 || overallPct > 0);
                        const dotColor = isFilled ? 'var(--primary-foreground)' : 'var(--primary)';
                        return `<span class="absolute z-10 w-1 h-1 rounded-full pointer-events-none" style="${t.posStyle} background-color: ${dotColor};"></span>`;
                    }).join('');

                    const summaryHtml = `
                        <div class="bg-muted border border-border rounded-xl p-3.5 mb-3 text-left">
                            <div class="flex items-baseline justify-between gap-2">
                                <div class="flex items-baseline gap-1.5">
                                    <span class="text-2xl font-extrabold text-foreground leading-none tabular-nums">${score}</span>
                                    <span class="text-xs font-semibold text-muted-foreground">/ 500 điểm</span>
                                </div>
                                <span class="text-[11px] font-bold px-2.5 py-0.5 rounded-md bg-card border border-border text-foreground shrink-0">${currentTier.perk}</span>
                            </div>
                            <div class="mt-3">
                                <div class="relative w-full h-2.5 rounded-full bg-background border border-border overflow-hidden">
                                    <div class="h-full rounded-full transition-all" style="width: ${overallPct}%; background-color: var(--primary);"></div>
                                    ${barDotsHtml}
                                </div>
                                <div class="relative h-4 text-[9px] font-mono text-muted-foreground mt-1.5 select-none">
                                    <span class="absolute left-0 top-0">0</span>
                                    <span class="absolute top-0 -translate-x-1/2" style="left: 20%;">100</span>
                                    <span class="absolute top-0 -translate-x-1/2" style="left: 40%;">200</span>
                                    <span class="absolute top-0 -translate-x-1/2" style="left: 90%;">450</span>
                                    <span class="absolute right-0 top-0">500</span>
                                </div>
                            </div>
                            ${nextTier
                                ? `<div class="mt-2 pt-2 border-t border-border flex items-center justify-between text-[11px]">
                                        <span class="text-muted-foreground">Mốc tiếp: <strong class="text-foreground">${nextTier.perk}</strong></span>
                                        <span class="font-bold text-foreground tabular-nums">+${pointsToNext} điểm</span>
                                   </div>`
                                : ''
                            }
                            ${repMult > 1
                                ? `<div class="mt-2.5 w-full rounded-lg border px-2.5 py-2 flex items-center gap-2 text-[11px] font-semibold leading-snug" style="background-color: var(--tone-amber-soft); border-color: var(--tone-amber-border); color: var(--tone-amber-text);">
                                        <i class="fa-solid fa-bolt shrink-0 text-xs"></i>
                                        <span>Đang áp dụng <strong>nhân ${repMult} điểm thưởng</strong> khi duyệt ảnh.</span>
                                   </div>`
                                : ''
                            }
                        </div>
                    `;

                    const trackHtml = milestones.map((m, idx) => {
                        const isReached = idx < currentIdx;
                        const isCurrent = idx === currentIdx;
                        const isLast = idx === milestones.length - 1;
                        const lineAboveColor = idx <= currentIdx ? 'var(--primary)' : 'var(--border)';
                        const lineBelowColor = idx < currentIdx ? 'var(--primary)' : 'var(--border)';

                        const dotHtml = isCurrent
                            ? `<span class="relative z-10 w-3.5 h-3.5 rounded-full shrink-0" style="background-color: var(--primary); box-shadow: 0 0 0 4px var(--border);"></span>`
                            : isReached
                                ? `<span class="relative z-10 w-3 h-3 rounded-full shrink-0 flex items-center justify-center" style="background-color: var(--primary); color: var(--primary-foreground);"><i class="fa-solid fa-check" style="font-size: 7px;"></i></span>`
                                : `<span class="relative z-10 w-2.5 h-2.5 rounded-full shrink-0 bg-card" style="border: 2px solid var(--border-control);"></span>`;

                        const rowClass = isCurrent
                            ? 'bg-card border rounded-xl px-3 py-2.5 shadow-sm'
                            : 'px-2.5 py-2 rounded-lg';
                        const rowStyle = isCurrent ? 'border-color: var(--border-control-hover);' : '';

                        const titleClass = (isCurrent || isReached)
                            ? 'text-foreground font-bold'
                            : 'text-muted-foreground font-semibold';

                        const perkIcon = m.icon ? `<i class="fa-solid ${m.icon} text-[10px] mr-1 ${isCurrent || isReached ? 'text-foreground' : 'text-muted-foreground'}"></i>` : '';

                        return `
                            <div ${isCurrent ? 'id="rep-map-current"' : ''} class="flex items-stretch gap-2">
                                <div class="relative w-7 flex flex-col items-center justify-center shrink-0">
                                    ${idx > 0 ? `<span class="absolute top-0 left-1/2 -translate-x-1/2 w-[2px] h-1/2" style="background-color: ${lineAboveColor};"></span>` : ''}
                                    ${!isLast ? `<span class="absolute bottom-0 left-1/2 -translate-x-1/2 w-[2px] h-1/2" style="background-color: ${lineBelowColor};"></span>` : ''}
                                    ${dotHtml}
                                </div>
                                <div class="flex-1 min-w-0 my-0.5 ${rowClass}" style="${rowStyle}">
                                    <div class="flex items-center justify-between gap-2">
                                        <div class="flex items-center gap-1.5 min-w-0">
                                            <span class="text-[13px] ${titleClass} truncate">${perkIcon}${m.perk}</span>
                                            ${isCurrent ? `<span class="text-[10px] font-bold px-1.5 py-0.5 rounded shrink-0" style="background-color: var(--primary); color: var(--primary-foreground);">Hiện tại</span>` : ''}
                                        </div>
                                        <span class="text-[11px] font-mono tabular-nums ${isCurrent ? 'text-foreground font-bold' : 'text-muted-foreground'} shrink-0">${m.label}</span>
                                    </div>
                                    ${m.sub ? `<div class="text-[11px] text-muted-foreground mt-0.5 leading-snug">${m.sub}</div>` : ''}
                                </div>
                            </div>
                        `;
                    }).join('');

                    const html = `
                        ${summaryHtml}
                        <div class="max-h-[250px] overflow-y-auto py-3 px-1 text-left" style="-webkit-mask-image: linear-gradient(to bottom, transparent 0%, black 14px, black calc(100% - 14px), transparent 100%); mask-image: linear-gradient(to bottom, transparent 0%, black 14px, black calc(100% - 14px), transparent 100%);">
                            ${trackHtml}
                        </div>
                        <div class="mt-3 text-center">
                            <a href="https://www.vnbusarchive.io.vn/help/1553453963427324017" target="_blank" rel="noopener noreferrer" class="text-foreground hover:underline font-bold text-xs inline-flex items-center gap-1">
                                Tìm hiểu thêm về chính sách Điểm uy tín
                            </a>
                        </div>
                    `;

                    app.ui.showAlert(html, null, null, {
                        title: 'Điểm uy tín',
                        iconHtml: '<i class="fa-solid fa-route text-2xl text-foreground"></i>',
                        btnOkText: 'Đóng'
                    });

                    setTimeout(() => {
                        const curEl = document.getElementById('rep-map-current');
                        if (curEl) curEl.scrollIntoView({ block: 'center', behavior: 'smooth' });
                    }, 80);
                },
                showQuotaInfo: () => {
                    const q = app.upload?.currentQuota;
                    const limitTxt = (q && q.limit !== null) ? `${q.limit} ảnh/ngày` : 'không giới hạn';
                    app.ui.showAlert(
                        `Hạn mức hiện tại: <b>${limitTxt}</b> (tính theo điểm uy tín).<br><br>Đặt lại vào <b>07:00</b> hàng ngày.`,
                        null, null, { title: "Giới hạn đăng tải", btnOkText: "Đã hiểu" }
                    );
                },
                showPrompt: (msg, defaultValue = '', callback, options = {}) => {
                    const modal = document.getElementById('custom-prompt-modal');
                    const content = document.getElementById('custom-prompt-content');
                    const titleEl = document.getElementById('custom-prompt-title');
                    const msgEl = document.getElementById('custom-prompt-msg');
                    const inputEl = document.getElementById('custom-prompt-input');
                    const okBtn = document.getElementById('custom-prompt-ok-btn');
                    titleEl.innerText = options.title || "Nhập thông tin";
                    msgEl.innerText = msg;
                    inputEl.value = defaultValue;
                    inputEl.placeholder = options.placeholder || '';
                    if (app.ui.promptCloseTimeout) clearTimeout(app.ui.promptCloseTimeout);
                    modal.classList.remove('hidden');
                    content.classList.remove('modal-content-leave');
                    content.classList.add('modal-content-enter');
                    app.promptCallback = callback;
                    app.promptCancelCallback = typeof options.onCancel === 'function' ? options.onCancel : null;
                    app.ui.lockScroll();
                    setTimeout(() => {
                        inputEl.focus();
                        inputEl.select();
                    }, 200);
                    inputEl.onkeydown = (e) => {
                        if (e.key === 'Enter') {
                            if (!options.allowEmpty && !inputEl.value.trim()) {
                                app.ui.showAlert("Vui lòng nhập nội dung, không được để trống!");
                                return;
                            }
                            app.ui.closePrompt(true);
                        }
                    };
                    okBtn.onclick = () => {
                        if (!options.allowEmpty && !inputEl.value.trim()) {
                            app.ui.showAlert("Vui lòng nhập nội dung, không được để trống!");
                            return;
                        }
                        app.ui.closePrompt(true);
                    };
                },
                closePrompt: (isOk) => {
                    if (app.ui.promptCloseTimeout) clearTimeout(app.ui.promptCloseTimeout);
                    const modal = document.getElementById('custom-prompt-modal');
                    const content = document.getElementById('custom-prompt-content');
                    const inputEl = document.getElementById('custom-prompt-input');
                    content.classList.remove('modal-content-enter');
                    content.classList.add('modal-content-leave');
                    app.ui.promptCloseTimeout = setTimeout(() => {
                        modal.classList.add('hidden');
                        content.classList.remove('modal-content-leave');
                        app.ui.unlockScroll();
                        if (isOk && app.promptCallback) {
                            const value = inputEl.value.trim();
                            const cb = app.promptCallback;
                            app.promptCallback = null;
                            app.promptCancelCallback = null;
                            inputEl.value = '';
                            cb(value);
                        } else {
                            const cancelCb = app.promptCancelCallback;
                            app.promptCallback = null;
                            app.promptCancelCallback = null;
                            inputEl.value = '';
                            if (!isOk && cancelCb) cancelCb();
                        }
                    }, 200);
                 },
closeCustomRolePrompt: () => {
                    const modal = document.getElementById('custom-role-modal');
                    const content = document.getElementById('custom-role-content');
                    content.classList.remove('modal-content-enter');
                    content.classList.add('modal-content-leave');
                    setTimeout(() => {
                        modal.classList.add('hidden');
                        content.classList.remove('modal-content-leave');
                        app.ui.unlockScroll();
                    }, 200);
                },
                 filterDenyQuick: (query) => {
                    const q = (query || '').trim().toLowerCase();
                    const section = document.getElementById('deny-section-quick');
                    if (!section) return;

                    const isQuality = app.denyFilterTab === 'quality';
                    const isInfo = app.denyFilterTab === 'info';

                    const qualWrap = document.getElementById('deny-group-quality-wrapper');
                    const qualGroup = document.getElementById('deny-group-quality');
                    const infoWrap = document.getElementById('deny-group-info-wrapper');
                    const infoGroup = document.getElementById('deny-group-info');

                    // Filter Quality Group
                    if (qualWrap && qualGroup) {
                        if (isInfo) {
                            qualWrap.style.display = 'none';
                        } else {
                            let matchCount = 0;
                            qualGroup.querySelectorAll('label').forEach(lbl => {
                                const text = (lbl.textContent || '').toLowerCase();
                                const match = !q || text.includes(q);
                                lbl.style.display = match ? 'flex' : 'none';
                                if (match) matchCount++;
                            });
                            qualWrap.style.display = matchCount > 0 ? '' : 'none';
                        }
                    }

                    // Filter Info Group
                    if (infoWrap && infoGroup) {
                        if (isQuality) {
                            infoWrap.style.display = 'none';
                        } else {
                            const docWrapper = document.getElementById('deny-abuse-doc-wrapper');
                            if (docWrapper) docWrapper.classList.toggle('hidden', !app.denyIsDoc);

                            let matchCount = 0;
                            infoGroup.querySelectorAll('label').forEach(lbl => {
                                if (lbl.closest('#deny-abuse-doc-wrapper') && !app.denyIsDoc) {
                                    lbl.style.display = 'none';
                                    return;
                                }
                                const text = (lbl.textContent || '').toLowerCase();
                                const match = !q || text.includes(q);
                                lbl.style.display = match ? 'flex' : 'none';
                                if (match) matchCount++;
                            });
                            infoWrap.style.display = matchCount > 0 ? '' : 'none';
                        }
                    }
                },
                 toggleDenySection: (section) => {
                    app.activeDenySection = section;
                    const quickSection = document.getElementById('deny-section-quick');
                    const customSection = document.getElementById('deny-section-custom');
                    const btnQuick = document.getElementById('btn-deny-quick');
                    const btnCustom = document.getElementById('btn-deny-custom');
                    if (section === 'quick') {
                        quickSection.classList.remove('hidden');
                        customSection.classList.add('hidden');
                        const searchEl = document.getElementById('deny-quick-search');
                        if (searchEl) {
                            searchEl.value = '';
                            app.ui.filterDenyQuick('');
                        }
                        btnQuick.className = "w-full bg-black text-white p-3 text-center font-bold text-sm rounded-lg shadow-sm transition border border-black";
                        btnCustom.className = "w-full bg-card text-foreground p-3 text-center font-bold text-sm rounded-lg shadow-sm transition border border-border hover:bg-accent hover:text-foreground";
                        document.getElementById('deny-custom-input').value = '';
                    } else if (section === 'custom') {
                        quickSection.classList.add('hidden');
                        customSection.classList.remove('hidden');
                        btnQuick.className = "w-full bg-card text-foreground p-3 text-center font-bold text-sm rounded-lg shadow-sm transition border border-border hover:bg-accent hover:text-foreground";
                        btnCustom.className = "w-full bg-black text-white p-3 text-center font-bold text-sm rounded-lg shadow-sm transition border border-black";
                        document.querySelectorAll('.deny-quick-cb').forEach(cb => cb.checked = false);
                    }
                },
                showDenyPrompt: (titleStr, callback) => {
                    const modal = document.getElementById('deny-prompt-modal');
                    const content = document.getElementById('deny-prompt-content');
                    const titleEl = document.getElementById('deny-prompt-title');
                    const okBtn = document.getElementById('deny-prompt-ok-btn');
                    const customInput = document.getElementById('deny-custom-input');
                    titleEl.innerHTML = `<i class="fa-solid fa-triangle-exclamation mr-2"></i>${titleStr || 'Từ chối ảnh'}`;
                    customInput.value = '';
                    document.querySelectorAll('.deny-quick-cb').forEach(cb => cb.checked = false);
                    app.ui.toggleDenySection('quick');
                    modal.classList.remove('hidden');
                    content.classList.remove('modal-content-leave');
                    content.classList.add('modal-content-enter');
                    app.denyPromptCallback = callback;
                    app.ui.lockScroll();
                    okBtn.onclick = () => {
                        let reasonString = '';
                        if (app.activeDenySection === 'quick') {
                            const selectedChecks = Array.from(document.querySelectorAll('.deny-quick-cb:checked')).map(cb => cb.value);
                            if (selectedChecks.length === 0) {
                                app.ui.showAlert("Vui lòng chọn ít nhất một lý do từ danh sách!");
                                return;
                            }
                            reasonString = selectedChecks.join(' + ');
                        } else if (app.activeDenySection === 'custom') {
                            const customText = customInput.value.trim();
                            if (!customText) {
                                app.ui.showAlert("Vui lòng nhập lý do từ chối cụ thể!");
                                document.getElementById('deny-custom-input').focus();
                                return;
                            }
                            reasonString = customText;
                        }
                        app.ui.closeDenyPrompt(true, reasonString);
                    };
                },
                closeDenyPrompt: (isOk, reasonString = '') => {
                    const modal = document.getElementById('deny-prompt-modal');
                    const content = document.getElementById('deny-prompt-content');
                    content.classList.remove('modal-content-enter');
                    content.classList.add('modal-content-leave');
                    setTimeout(() => {
                        modal.classList.add('hidden');
                        content.classList.remove('modal-content-leave');
                        app.ui.unlockScroll();
                        app.denyFilterTab = null;
                        app.denyIsDoc = false;
                        if (isOk && app.denyPromptCallback) {
                            app.denyPromptCallback(reasonString);
                        }
                        app.denyPromptCallback = null;
                    }, 200);
                },
                uploadProgressValue: 0,
                progressInterval: null,
                setUploadProgress: (targetPercent, durationMs = 1500) => {
                    const circle = document.getElementById('up-progress-circle');
                    const text = document.getElementById('up-progress-text');
                    if (!circle || !text) return;
                    circle.style.transition = `stroke-dashoffset ${durationMs}ms ease-out, stroke 0.5s ease`;
                    const targetOffset = 339.29 * (1 - targetPercent / 100);
                    circle.setAttribute('stroke-dashoffset', targetOffset.toString());
                    if (app.ui.progressInterval) clearInterval(app.ui.progressInterval);
                    const stepCount = durationMs / 30;
                    const stepSize = (targetPercent - app.ui.uploadProgressValue) / stepCount;
                    app.ui.progressInterval = setInterval(() => {
                        app.ui.uploadProgressValue += stepSize;
                        let displayValue = Math.round(app.ui.uploadProgressValue);
                        if ((stepSize > 0 && displayValue >= targetPercent) || (stepSize < 0 && displayValue <= targetPercent)) {
                            app.ui.uploadProgressValue = targetPercent;
                            displayValue = targetPercent;
                            clearInterval(app.ui.progressInterval);
                        }
                        if (text.innerText.includes('%')) {
                            text.innerText = displayValue + '%';
                        }
                    }, 30);
                },
                showUploadProgress: () => {
                    const modal = document.getElementById('upload-progress-modal');
                    const content = document.getElementById('up-progress-content');
                    const circle = document.getElementById('up-progress-circle');
                    const text = document.getElementById('up-progress-text');
                    const title = document.getElementById('up-progress-title');
                    const desc = document.getElementById('up-progress-desc');
                    const errorBox = document.getElementById('up-progress-error');
                    const infoBox = document.getElementById('up-progress-info');
                    const actions = document.getElementById('up-progress-actions');
                    circle.style.transition = 'none';
                    circle.setAttribute('stroke-dashoffset', '339.29');
                    circle.setAttribute('stroke', '#18181b');
                    app.ui.uploadProgressValue = 0;
                    text.innerHTML = '0%';
                    text.className = 'absolute inset-0 flex items-center justify-center text-2xl font-bold text-foreground';
                    title.innerText = 'Đang chuẩn bị...';
                    title.className = 'text-lg font-bold text-foreground mb-1';
                    desc.innerText = 'Bạn có thể chuyển sang trang khác, tải lên vẫn tiếp diễn';
                    errorBox.classList.add('hidden');
                    if (infoBox) infoBox.classList.add('hidden');
                    actions.classList.add('hidden');
                    actions.innerHTML = '';
                    modal.classList.remove('hidden');
                    content.classList.remove('modal-content-leave');
                    content.style.opacity = '1';
                    content.classList.add('modal-content-enter');
                    app.ui.lockScroll();
                    setTimeout(() => {
                        app.ui.setUploadProgress(15, 800);
                    }, 150);
                },
                updateUploadSuccess: () => {
                    const circle = document.getElementById('up-progress-circle');
                    const text = document.getElementById('up-progress-text');
                    const title = document.getElementById('up-progress-title');
                    const desc = document.getElementById('up-progress-desc');
                    const infoBox = document.getElementById('up-progress-info');
                    const queueCountSpan = document.getElementById('up-progress-queue-count');
                    const actions = document.getElementById('up-progress-actions');
                    circle.style.transition = 'stroke-dashoffset 0.8s ease-out, stroke 0.5s ease';
                    circle.setAttribute('stroke-dashoffset', '0');
                    circle.setAttribute('stroke', '#16a34a');
                    if (app.ui.progressInterval) clearInterval(app.ui.progressInterval);
                    const interval = setInterval(() => {
                        app.ui.uploadProgressValue += 2;
                        if (app.ui.uploadProgressValue >= 100) {
                            clearInterval(interval);
                            text.innerHTML = '<i class="fa-solid fa-check"></i>';
                            text.classList.replace('text-foreground', 'text-green-600');
                            text.classList.add('text-4xl', 'modal-content-enter');
                        } else {
                            if (text.innerText.includes('%')) text.innerText = Math.round(app.ui.uploadProgressValue) + '%';
                        }
                    }, 20);
                    title.innerText = 'Ảnh đã upload thành công';
                    title.classList.replace('text-foreground', 'text-green-600');
                    desc.innerText = 'Ảnh sẽ xuất hiện sau khi được admin duyệt!';
                    if (infoBox && queueCountSpan) {
                        infoBox.classList.remove('hidden');
                        queueCountSpan.innerHTML = '<span class="tracker-dots tracker-dots-sm" aria-hidden="true"><span></span><span></span><span></span></span>';
                        window.sb.from('photos').select('id, created_at, uploader_id, profiles(role)').eq('status', 'pending')
                            .then(({ data, error }) => {
                                if (!error && data) {
                                    let ahead = 0;
                                    const isMePrivileged = (app.role === 'admin' || app.role === 'manager');
                                    const myPhotos = data.filter(p => p.uploader_id === app.user.id).sort((a,b) => new Date(b.created_at) - new Date(a.created_at));
                                    if (myPhotos.length === 0) {
                                        queueCountSpan.innerText = Math.max(0, data.length - 1);
                                        return;
                                    }
                                    const myPhoto = myPhotos[0];
                                    const myTime = new Date(myPhoto.created_at).getTime();
                                    data.forEach(p => {
                                        if (p.id === myPhoto.id) return;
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
                                    queueCountSpan.innerText = ahead;
                                } else {
                                    queueCountSpan.innerText = '?';
                                }
                            });
                    }
                    actions.className = "mt-6 flex gap-3 justify-center w-full"; 
                    actions.innerHTML = `
                        <button onclick="app.utils.cleanupState(); window.scrollTo({ top: 0, behavior: 'smooth' });" class="flex-1 bg-card border border-border text-foreground py-2.5 rounded-md font-bold text-xs hover:bg-accent transition shadow-sm">Upload thêm</button>
                        <button onclick="app.utils.navigate('/');" class="flex-1 bg-black text-white py-2.5 rounded-md font-bold text-xs transition shadow-sm">Trang chủ</button>
                    `;
                    actions.classList.remove('hidden');
                },
                updateUploadError: (errMsg) => {
                    const circle = document.getElementById('up-progress-circle');
                    const text = document.getElementById('up-progress-text');
                    const title = document.getElementById('up-progress-title');
                    const desc = document.getElementById('up-progress-desc');
                    const errorBox = document.getElementById('up-progress-error');
                    const actions = document.getElementById('up-progress-actions');
                    circle.style.transition = 'stroke-dashoffset 0.5s ease-out, stroke 0.5s ease';
                    circle.setAttribute('stroke-dashoffset', '339.29');
                    circle.setAttribute('stroke', '#dc2626');
                    let current = parseInt(text.innerText) || 80;
                    const interval = setInterval(() => {
                        current -= 5;
                        if (current <= 0) {
                            clearInterval(interval);
                            text.innerHTML = '<i class="fa-solid fa-exclamation"></i>';
                            text.classList.replace('text-foreground', 'text-red-600');
                            text.classList.add('text-4xl', 'modal-content-enter');
                        } else {
                            if (text.innerText.includes('%')) text.innerText = current + '%';
                        }
                    }, 10);
                    title.innerText = 'Không thể tải ảnh lên';
                    title.classList.replace('text-foreground', 'text-red-600');
                    let cleanMsg = errMsg;
                    if (errMsg.includes('EXCEPTION:')) {
                        cleanMsg = errMsg.split('EXCEPTION:')[1].trim();
                    }
                    if (errMsg.toLowerCase().includes('cloudflare') || errMsg.toLowerCase().includes('turnstile')) {
                        title.innerText = 'Lỗi xác thực bảo mật';
                    } else if (errMsg.toLowerCase().includes('image') || errMsg.toLowerCase().includes('upload')) {
                        title.innerText = 'Lỗi máy chủ hình ảnh';
                    } else {
                        title.innerText = 'Không thể tải ảnh lên';
                    }
                    desc.innerHTML = `<b class="text-red-700">${cleanMsg}</b>`;
                    errorBox.innerHTML = `Mã lỗi: ${cleanMsg}`;
                    errorBox.classList.remove('hidden');
                    
                    const statusTextHtml = `<span id="auto-report-status" class="text-amber-600"><span class="tracker-dots tracker-dots-sm" aria-hidden="true"><span></span><span></span><span></span></span> Đang gửi báo cáo lỗi tự động...</span>`;
                    
                    actions.className = "mt-5 flex flex-col w-full"; 
                    actions.innerHTML = `
                        <div class="text-[10px] text-foreground font-medium text-center mb-3">
                            <span class="inline-flex flex-wrap justify-center items-center gap-1">
                                ${statusTextHtml}
                                <a href="javascript:void(0)" onclick="app.ui.closeUploadProgress(); setTimeout(() => app.utils.navigate('/help/1516405301996421281'), 300)" class="font-bold underline hover:text-foreground transition-colors inline-flex items-center">Tìm hiểu thêm & hướng dẫn khắc phục</a>
                            </span>
                        </div>
                        <div class="flex gap-3 w-full">
                            <button onclick="app.ui.closeUploadProgress(); app.utils.resetTurnstile('#upload .cf-turnstile');" class="flex-1 bg-card border border-border text-foreground py-2.5 rounded-md font-bold text-xs hover:bg-accent transition shadow-sm">Thử lại</button>
                            <button onclick="app.utils.navigate('/');" class="flex-1 bg-black text-white py-2.5 rounded-md font-bold text-xs transition shadow-sm">Trang chủ</button>
                        </div>
                    `;
                },
                closeUploadProgress: () => {
                    const modal = document.getElementById('upload-progress-modal');
                    if (modal) modal.classList.add('hidden');
                    app.ui.unlockScroll();
                },
                lockScroll: () => {
                    document.documentElement.classList.add('no-scroll');
                    document.body.classList.add('no-scroll');
                    
                },
                unlockScroll: () => {
                    document.documentElement.classList.remove('no-scroll');
                    document.body.classList.remove('no-scroll');
                    
                    
                },
                toggleUserMenu: () => {
                    const menu = document.getElementById('user-dropdown');
                    if (menu) menu.classList.remove('opacity-0', '-translate-y-4', 'pointer-events-none');
                },
                closeUserDropdown: () => {}
            },

    maintenance: {
                settings: {},
                timer: null,
                isBypassed: false,
                fetch: async () => {
                    try {
                        const { data, error } = await window.sb.from('system_settings').select('id, is_active, auto_reactivate_at, reason');
                        if (data) {
                            data.forEach(item => { app.maintenance.settings[item.id] = item; });
                        }
                        
                        // Update notices if any
                        const ops = app.maintenance.settings['admin_ops'];
                        const opsNotice1 = document.getElementById('contact-admin-ops-notice');
                        if (ops && ops.is_active && ops.reason) {
                            const times = ops.reason.split('|');
                            const textContact = `Hệ thống tạm ngưng xử lý yêu cầu từ ${times[0] || '22:00'} - ${times[1] || '08:00'} hàng ngày. Các yêu cầu gửi trong khung giờ này sẽ được xử lý vào ngày làm việc tiếp theo.`;
                            if (opsNotice1) { opsNotice1.innerText = textContact; opsNotice1.classList.remove('hidden'); }
                        } else {
                            if (opsNotice1) opsNotice1.classList.add('hidden');
                        }
                        if (app.maintenance.syncReputationMultiplierUI) app.maintenance.syncReputationMultiplierUI();

                    } catch (e) { console.error("Lỗi lấy thông tin bảo trì", e); }
                },
                getReputationMultiplier: () => {
                    const row = app.maintenance.settings['reputation_multiplier'];
                    if (!row || !row.is_active) return 1;
                    const parsed = parseFloat(row.reason);
                    return (Number.isFinite(parsed) && parsed > 1 && parsed <= 10) ? parsed : 1;
                },
                syncReputationMultiplierUI: () => {
                    const pill = document.getElementById('upload-reputation-multiplier');
                    const txt = document.getElementById('upload-reputation-multiplier-text');
                    if (!pill) return;
                    const mult = app.maintenance.getReputationMultiplier();
                    if (mult > 1) {
                        if (txt) txt.innerText = `Gấp ${mult}`;
                        pill.classList.remove('hidden');
                    } else {
                        pill.classList.add('hidden');
                    }
                },
                checkAdminHours: () => {
                    if (app.maintenance.isBypassed) return false;
                    const ops = app.maintenance.settings['admin_ops'];
                    if (!ops || !ops.is_active) return false;
                    const times = (ops.reason || '22:00|08:00').split('|');
                    const startStr = times[0] || '22:00';
                    const endStr = times[1] || '08:00';

                    const now = new Date();
                    const currentMins = now.getHours() * 60 + now.getMinutes();

                    const parseMins = (t) => {
                        const p = t.split(':');
                        return parseInt(p[0]) * 60 + parseInt(p[1]);
                    };
                    const startMins = parseMins(startStr);
                    const endMins = parseMins(endStr);

                    let isBreak = false;
                    if (startMins <= endMins) {
                        isBreak = currentMins >= startMins && currentMins < endMins;
                    } else {
                        isBreak = currentMins >= startMins || currentMins < endMins;
                    }

                    if (isBreak) {
                        return {
                            _scope: 'admin_ops',
                            is_active: false,
                            reason: `Hệ thống tạm ngưng xử lý yêu cầu từ ${startStr} - ${endStr} hàng ngày. Các yêu cầu gửi trong khung giờ này sẽ được xử lý vào ngày làm việc tiếp theo.`,
                            auto_reactivate_at: null
                        };
                    }
                    return false;
                },
                check: (sysId) => {

                    if (app.maintenance.isBypassed) return false; 
                    const isGlobalOff = app.maintenance.settings['global']?.is_active === false;
                    const target = isGlobalOff
                                 ? app.maintenance.settings['global']
                                 : app.maintenance.settings[sysId];
                    if (!target) return false;
                    if (target.is_active === false) {
                        return { ...target, _scope: isGlobalOff ? 'global' : (sysId || 'global') };
                    }
                    return false;
                },
                showScreen: (targetData) => {
                    const screen = document.getElementById('maintenance-screen');
                    const scope = (targetData && (targetData._scope || targetData.id || targetData.system_id)) || 'global';
                    const isGlobal = scope === 'global';

                    // Reset any previous visibility overrides first
                    document.querySelectorAll('header, main, footer, #header-spacer, #vnb-sidebar-pill, #vnb-floating-actions, #vnb-sidebar-collapse').forEach(el => {
                        el.style.display = '';
                    });

                    const brandLogo = document.getElementById('mt-brand-logo');
                    if (isGlobal) {
                        document.querySelectorAll('header, main, footer, #header-spacer, #vnb-sidebar-pill, #vnb-floating-actions, #vnb-sidebar-collapse').forEach(el => {
                            el.style.display = 'none';
                        });
                        screen.classList.remove('vnb-mt-scoped');
                        if (brandLogo) { brandLogo.classList.remove('hidden'); brandLogo.classList.add('flex'); }
                        app.ui.lockScroll();
                    } else {
                        // Non-global maintenance (upload, auth, admin_ops, ...): keep sidebar & top controls visible
                        document.querySelectorAll('main, footer').forEach(el => {
                            el.style.display = 'none';
                        });
                        screen.classList.add('vnb-mt-scoped');
                        if (brandLogo) { brandLogo.classList.add('hidden'); brandLogo.classList.remove('flex'); }
                        if (app.sidebar && typeof app.sidebar.updateActive === 'function') {
                            app.sidebar.updateActive(window.location.pathname);
                        }
                        if (app.ui && typeof app.ui.unlockScroll === 'function') app.ui.unlockScroll();
                    }

                    const MT_TITLES = {
                        global: 'Hệ thống tạm đóng',
                        home: 'Trang chủ đang bảo trì',
                        search: 'Tìm kiếm đang bảo trì',
                        auth: 'Đăng nhập / Đăng ký đang bảo trì',
                        upload: 'Đăng tải ảnh đang bảo trì',
                        map: 'Bản đồ đang bảo trì',
                        hbds_map: 'Bản đồ HBDS đang bảo trì',
                        leaderboard: 'Bảng xếp hạng đang bảo trì',
                        exhibition: 'Triển lãm đang bảo trì',
                        profile: 'Trang hồ sơ đang bảo trì',
                        detail: 'Chi tiết ảnh đang bảo trì',
                        vehicle: 'Chi tiết phương tiện đang bảo trì',
                        reference: 'Trang tra cứu đang bảo trì',
                        help: 'Trung tâm hỗ trợ đang bảo trì',
                        contact: 'Trang liên hệ đang bảo trì',
                        support_us: 'Trang ủng hộ đang bảo trì',
                        developer: 'API công khai đang bảo trì',
                        admin: 'Trang quản trị đang bảo trì',
                        admin_ops: 'Ngoài giờ hoạt động kiểm duyệt'
                    };
                    const titleEl = document.getElementById('mt-title');
                    if (titleEl) titleEl.innerText = MT_TITLES[scope] || 'Tính năng tạm đóng';
                    document.getElementById('mt-reason').innerText = (targetData && targetData.reason) || "Hệ thống đang được bảo trì, vui lòng quay lại sau.";
                    const bypassBtn = document.getElementById('mt-manager-bypass');
                    if (bypassBtn) bypassBtn.classList.toggle('hidden', app.role !== 'manager');
                    if (app.maintenance.timer) clearInterval(app.maintenance.timer);
                    const countdownEl = document.getElementById('mt-countdown');
                    if (targetData && targetData.auto_reactivate_at) {
                        const autoTime = new Date(targetData.auto_reactivate_at).getTime();
                        const updateCountdown = () => {
                            const now = Date.now();
                            const distance = autoTime - now;
                            if (distance < 0) {
                                clearInterval(app.maintenance.timer);
                                countdownEl.innerText = "Cập nhật sau";
                                countdownEl.className = "text-xl font-bold tracking-normal text-muted-foreground";
                                return;
                            }
                            const d = Math.floor(distance / (1000 * 60 * 60 * 24));
                            const h = Math.floor((distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
                            const m = Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60));
                            const s = Math.floor((distance % (1000 * 60)) / 1000);
                            let timeStr = "";
                            if (d > 0) timeStr += `${d}d `;
                            timeStr += `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
                            countdownEl.innerText = timeStr;
                            countdownEl.className = "text-2xl font-bold font-mono tracking-tight text-foreground";
                        };
                        updateCountdown();
                        app.maintenance.timer = setInterval(updateCountdown, 1000);
                    } else {
                        countdownEl.innerText = "Cập nhật sau";
                        countdownEl.className = "text-xl font-bold tracking-normal text-muted-foreground"; 
                    }
                    screen.classList.remove('hidden');
                },
                hideScreen: () => {
                    const screen = document.getElementById('maintenance-screen');
                    if (screen) {
                        screen.classList.add('hidden');
                        screen.classList.remove('vnb-mt-scoped');
                    }
                    document.querySelectorAll('header, main, footer, #header-spacer, #vnb-sidebar-pill, #vnb-floating-actions, #vnb-sidebar-collapse').forEach(el => {
                        el.style.display = '';
                    });
                    document.body.style.backgroundColor = '';
                    if (app.ui && typeof app.ui.unlockScroll === 'function') app.ui.unlockScroll();
                    if (app.maintenance.timer) clearInterval(app.maintenance.timer);
                },
                bypass: () => {
                    app.maintenance.isBypassed = true;
                    app.maintenance.hideScreen();
                    app.handleRoute(); 
                }
            },

    utils: {
                parseBanStatus: (raw) => {
                    const parsed = { banned: false, reason: '', scopes: {} };
                    if (!raw) return parsed;
                    try {
                        const obj = typeof raw === 'string' ? JSON.parse(raw) : raw;
                        if (obj && typeof obj === 'object') {
                            parsed.banned = obj.banned === true || obj.banned === 'true';
                            parsed.reason = typeof obj.reason === 'string' ? obj.reason : '';
                            if (obj.scopes && typeof obj.scopes === 'object') {
                                parsed.scopes = obj.scopes;
                            }
                        }
                    } catch (e) {}
                    return parsed;
                },
                getBanReason: (scope) => {
                    const info = app.utils.parseBanStatus(app.banStatus);
                    if (info.banned) return info.reason || 'Tài khoản của bạn đã bị cấm trên toàn hệ thống.';
                    if (scope && info.scopes && info.scopes[scope]) {
                        const entry = info.scopes[scope];
                        if (entry === true) return 'Vi phạm quy định của hệ thống.';
                        if (typeof entry === 'string') return entry || 'Vi phạm quy định của hệ thống.';
                        if (typeof entry === 'object') return entry.reason || 'Vi phạm quy định của hệ thống.';
                    }
                    return null;
                },
                isValidUsername: (name) => {
                    return /^[\p{L}0-9 ]+$/u.test(name) && name.length >= 3 && name.length <= 20;
                },
                updateCanonical: (customPath = null) => {
                    let link = document.querySelector('link[rel="canonical"]');
                    if (!link) {
                        link = document.createElement('link');
                        link.setAttribute('rel', 'canonical');
                        document.head.appendChild(link);
                    }
                    let path = customPath || window.location.pathname;
                    if (path !== '/' && path.endsWith('/')) {
                        path = path.slice(0, -1);
                    }
                    link.setAttribute('href', `https://www.vnbusarchive.io.vn${path}`);
                },
                stripMarkdown: (md) => {
                    if (!md) return '';
                    const cleaned = String(md)
                        .replace(/^\s*#{1,6}\s*/gm, '')
                        .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
                        .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1');
                    const rawHtml = typeof marked !== 'undefined' ? marked.parse(cleaned) : cleaned;
                    // Strip all HTML tags via DOMPurify BEFORE ever touching DOM to block inline media onerror XSS
                    const plain = typeof DOMPurify !== 'undefined'
                        ? DOMPurify.sanitize(rawHtml, { ALLOWED_TAGS: [], ALLOWED_ATTR: [] })
                        : rawHtml.replace(/<[^>]*>/g, '');
                    return String(plain)
                        .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'")
                        .replace(/(\*\*|__|~~|`+|#{1,6}\s?)/g, '')
                        .replace(/\s+/g, ' ')
                        .trim();
                },
                resetTurnstile: (selector) => {
                },
                isIOS: () => {
                    return /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
                },
                getTargetMimeType: () => {
                    return 'image/webp';
                },
                getTargetExtension: () => {
                    return 'webp';
                },
                getValidToken: async (forceRefresh = false) => {
                    if (!forceRefresh) {
                        const { data } = await window.sb.auth.getSession();
                        const s = data?.session;
                        if (s?.access_token && (!s.expires_at || s.expires_at * 1000 > Date.now() + 60000)) {
                            return s.access_token;
                        }
                    }
                    const { data: refreshed } = await window.sb.auth.refreshSession();
                    return refreshed?.session?.access_token || (await window.sb.auth.getSession()).data.session?.access_token || '';
                },
                authFetch: async (url, options = {}) => {
                    let token = await app.utils.getValidToken(false);
                    const headers = new Headers(options.headers || {});
                    headers.set('Authorization', `Bearer ${token}`);
                    let res = await fetch(url, { ...options, headers });
                    if (res.status === 401) {
                        const freshToken = await app.utils.getValidToken(true);
                        if (freshToken && freshToken !== token) {
                            headers.set('Authorization', `Bearer ${freshToken}`);
                            res = await fetch(url, { ...options, headers });
                        }
                    }
                    return res;
                },
                _loadedAssets: {},
                loadScript: (src) => {
                    if (app.utils._loadedAssets[src]) return app.utils._loadedAssets[src];
                    app.utils._loadedAssets[src] = new Promise((resolve, reject) => {
                        if (document.querySelector(`script[src="${src}"]`)) { resolve(); return; }
                        const s = document.createElement('script');
                        s.src = src;
                        s.async = true;
                        s.onload = () => resolve();
                        s.onerror = () => { delete app.utils._loadedAssets[src]; reject(new Error(`Failed to load ${src}`)); };
                        document.head.appendChild(s);
                    });
                    return app.utils._loadedAssets[src];
                },
                loadStyle: (href) => {
                    if (app.utils._loadedAssets[href]) return app.utils._loadedAssets[href];
                    app.utils._loadedAssets[href] = new Promise((resolve) => {
                        if (document.querySelector(`link[href="${href}"]`)) { resolve(); return; }
                        const l = document.createElement('link');
                        l.rel = 'stylesheet';
                        l.href = href;
                        l.onload = () => resolve();
                        l.onerror = () => resolve();
                        document.head.appendChild(l);
                    });
                    return app.utils._loadedAssets[href];
                },
                ensureLeaflet: async (withDraw = false) => {
                    if (typeof L === 'undefined') {
                        try {
                            await Promise.all([
                                app.utils.loadStyle('https://unpkg.com/leaflet@1.9.4/dist/leaflet.css'),
                                app.utils.loadScript('https://unpkg.com/leaflet@1.9.4/dist/leaflet.js')
                            ]);
                        } catch (_) {
                            await Promise.all([
                                app.utils.loadStyle('https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css'),
                                app.utils.loadScript('https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js')
                            ]);
                        }
                    }
                    if (withDraw && (!L.Control || !L.Control.Draw)) {
                        await Promise.all([
                            app.utils.loadStyle('https://cdnjs.cloudflare.com/ajax/libs/leaflet.draw/1.0.4/leaflet.draw.css'),
                            app.utils.loadScript('https://cdnjs.cloudflare.com/ajax/libs/leaflet.draw/1.0.4/leaflet.draw.js')
                        ]);
                    }
                },
                ensureExifLibs: async () => {
                    const tasks = [];
                    if (!window.exifr) tasks.push(app.utils.loadScript('/vendor/exifr.full.umd.js'));
                    if (!window.EXIF) tasks.push(app.utils.loadScript('/vendor/exif.js'));
                    if (tasks.length) await Promise.all(tasks);
                },
                ensureRawLibs: async () => {
                    const tasks = [];
                    if (!window.dcraw) tasks.push(app.utils.loadScript('/vendor/dcraw.min.js'));
                    if (!window.UTIF) tasks.push(app.utils.loadScript('/vendor/UTIF.js'));
                    if (tasks.length) await Promise.all(tasks);
                },
                ensureHeicLib: async () => {
                    if (!window.heic2any) await app.utils.loadScript('/vendor/heic2any.min.js');
                },
                ensureSortable: async () => {
                    if (typeof Sortable === 'undefined') {
                        await app.utils.loadScript('https://cdnjs.cloudflare.com/ajax/libs/Sortable/1.15.0/Sortable.min.js');
                    }
                },
                decodeHeic: async (file) => {
                    if (!file) return null;
                    const isHeic = /\.(heic|heif)$/i.test(file.name) || file.type === 'image/heic' || file.type === 'image/heif';
                    if (!isHeic) return file;

                    try { await app.utils.ensureHeicLib(); } catch (e) {}
                    let heicBlob = null;
                    if (window.heic2any) {
                        const result = await window.heic2any({ blob: file, toType: 'image/png' });
                        heicBlob = Array.isArray(result) ? result[0] : result;
                    } else {
                        const { default: heic2any } = await import("https://esm.sh/heic2any@0.0.4");
                        const result = await heic2any({ blob: file, toType: 'image/png' });
                        heicBlob = Array.isArray(result) ? result[0] : result;
                    }
                    if (!heicBlob) throw new Error("Không thể chuyển đổi ảnh HEIC/HEIF sang PNG.");
                    return new File([heicBlob], file.name.replace(/\.[^/.]+$/, "") + ".png", { type: "image/png" });
                },
                convertToWebpCpu: async (imageSource, initialQuality = 0.8) => {
                    try {
                        const { encode } = await import("https://esm.sh/@jsquash/webp@1.5.0");
                        let img;
                        if (imageSource instanceof HTMLCanvasElement) {
                            const ctx = imageSource.getContext('2d');
                            const imageData = ctx.getImageData(0, 0, imageSource.width, imageSource.height);
                            let q = Math.round(initialQuality * 100);
                            let webpBuffer = await encode(imageData, { quality: q });
                            return new Blob([webpBuffer], { type: 'image/webp' });
                        } else {
                            img = new Image();
                            const url = imageSource instanceof Blob || imageSource instanceof File ? URL.createObjectURL(imageSource) : imageSource;
                            img.src = url;
                            await new Promise((resolve, reject) => {
                                img.onload = resolve;
                                img.onerror = () => reject(new Error("Lỗi tải ảnh để encode WebP CPU"));
                            });
                            if (imageSource instanceof Blob || imageSource instanceof File) URL.revokeObjectURL(url);
                            let w = img.naturalWidth || img.width;
                            let h = img.naturalHeight || img.height;
                            if (w > 1920 || h > 1920) {
                                const ratio = Math.min(1920 / w, 1920 / h);
                                w = Math.round(w * ratio);
                                h = Math.round(h * ratio);
                            }
                            const canvas = document.createElement('canvas');
                            canvas.width = w;
                            canvas.height = h;
                            const ctx = canvas.getContext('2d');
                            ctx.drawImage(img, 0, 0, w, h);
                            const imageData = ctx.getImageData(0, 0, w, h);
                            let q = Math.round(initialQuality * 100);
                            let webpBuffer = await encode(imageData, { quality: q });
                            return new Blob([webpBuffer], { type: 'image/webp' });
                        }
                    } catch (err) {
                        console.warn("WASM WebP encode bằng CPU lỗi, fallback:", err);
                        return null;
                    }
                },
                compressToSizeLoop: async (imageSource, targetMime = 'image/webp', targetKB = 500) => {
                    const targetBytes = targetKB * 1024;
                    let canvas;
                    let w, h;
                    let ctx;
                    if (typeof HTMLCanvasElement !== 'undefined' && imageSource instanceof HTMLCanvasElement) {
                        canvas = imageSource;
                        w = canvas.width;
                        h = canvas.height;
                        ctx = canvas.getContext('2d');
                    } else {
                        const url = imageSource instanceof Blob || imageSource instanceof File ? URL.createObjectURL(imageSource) : imageSource;
                        const img = new Image();
                        img.src = url;
                        await new Promise((resolve, reject) => {
                            img.onload = resolve;
                            img.onerror = () => reject(new Error("Lỗi tải ảnh để nén vòng lặp"));
                        });
                        if (imageSource instanceof Blob || imageSource instanceof File) URL.revokeObjectURL(url);
                        w = img.naturalWidth || img.width;
                        h = img.naturalHeight || img.height;
                        if (w > 1920 || h > 1920) {
                            const ratio = Math.min(1920 / w, 1920 / h);
                            w = Math.round(w * ratio);
                            h = Math.round(h * ratio);
                        }
                        canvas = document.createElement('canvas');
                        canvas.width = w;
                        canvas.height = h;
                        ctx = canvas.getContext('2d');
                        ctx.imageSmoothingEnabled = true;
                        ctx.imageSmoothingQuality = 'high';
                        ctx.drawImage(img, 0, 0, w, h);
                    }

                    // Helper nhị phân tìm chất lượng WebP tối ưu nhất nhưng <= targetBytes trên canvas (giữ cố định 1080p, không scale)
                    const searchBestWebpNative = async (cv, minQuality = 0.70, maxQuality = 0.95) => {
                        let best = null;
                        let minQ = minQuality;
                        let maxQ = maxQuality;
                        let supported = false;
                        while (maxQ - minQ >= 0.02) {
                            let midQ = (minQ + maxQ) / 2;
                            let q = parseFloat(midQ.toFixed(3));
                            let compressedBlob = await new Promise(resolve => cv.toBlob(resolve, 'image/webp', q));
                            if (compressedBlob && compressedBlob.type === 'image/webp') {
                                supported = true;
                                if (compressedBlob.size <= targetBytes) {
                                    best = compressedBlob;
                                    minQ = midQ;
                                } else {
                                    maxQ = midQ;
                                }
                            } else {
                                break;
                            }
                        }
                        if (!best && supported) {
                            let finalBlob = await new Promise(resolve => cv.toBlob(resolve, 'image/webp', minQuality));
                            if (finalBlob && finalBlob.size <= targetBytes) best = finalBlob;
                        }
                        return { best, supported };
                    };

                    // Thử nén giữ nguyên 100% kích thước 1080p ở chất lượng tối thiểu 70% (0.70 - 0.95)
                    let nativeResult = await searchBestWebpNative(canvas, 0.70, 0.95);
                    if (nativeResult.best) return nativeResult.best;

                    // Fallback WASM WebP (nếu trình duyệt không hỗ trợ WebP Native)
                    if (!nativeResult.supported) {
                        try {
                            const { encode } = await import("https://esm.sh/@jsquash/webp@1.5.0");
                            const cctx = canvas.getContext('2d');
                            const imgData = cctx.getImageData(0, 0, canvas.width, canvas.height);
                            let best = null;
                            let minQ = 70;
                            let maxQ = 95;
                            while (maxQ - minQ >= 2) {
                                let midQ = Math.round((minQ + maxQ) / 2);
                                let buf = await encode(imgData, { quality: midQ, use_sharp_yuv: 1 });
                                let blob = new Blob([buf], { type: 'image/webp' });
                                if (blob.size <= targetBytes) {
                                    best = blob;
                                    minQ = midQ;
                                } else {
                                    maxQ = midQ;
                                }
                            }
                            if (!best) {
                                let buf = await encode(imgData, { quality: 70, use_sharp_yuv: 1 });
                                let blob = new Blob([buf], { type: 'image/webp' });
                                if (blob.size <= targetBytes) best = blob;
                            }
                            if (best) return best;
                        } catch (e) {
                            console.warn("WASM WebP fallback error:", e);
                        }
                    }

                    // Không thể nén xuống dưới targetBytes ở mức chất lượng tối thiểu 70%
                    throw new Error(`BLIND_WM_ERROR:Ảnh quá chi tiết, không thể nén thành WebP xuống dưới ${targetKB}KB (chất lượng tối thiểu 70%). Vui lòng cắt nhỏ hoặc chọn ảnh khác.`);
                },
                canvasToBlobUniversal: async (canvas, targetMime = 'image/webp', quality = 0.95) => {
                    const nativeBlob = await new Promise((resolve) => {
                        canvas.toBlob((blob) => resolve(blob), targetMime, quality);
                    });
                    if (nativeBlob && (nativeBlob.type === targetMime || targetMime !== 'image/webp')) {
                        return nativeBlob;
                    }
                    if (nativeBlob) return nativeBlob;
                    if (targetMime === 'image/webp') {
                        throw new Error("Trình duyệt không hỗ trợ xuất định dạng WebP.");
                    }
                    return new Promise((resolve) => {
                        canvas.toBlob((blob) => resolve(blob), targetMime, quality);
                    });
                },
                computeHistogramData: (img, filterString = 'none') => {
                    const sw = 256;
                    const sh = Math.max(1, Math.round(sw * ((img.naturalHeight || img.height || 150) / (img.naturalWidth || img.width || 256))));
                    const offCanvas = document.createElement('canvas');
                    offCanvas.width = sw;
                    offCanvas.height = sh;
                    const ctx = offCanvas.getContext('2d', { willReadFrequently: true });
                    if (filterString && filterString !== 'none') {
                        ctx.filter = filterString;
                    }
                    ctx.drawImage(img, 0, 0, sw, sh);
                    const data = ctx.getImageData(0, 0, sw, sh).data;
                    
                    const lumaBins = new Uint32Array(256);
                    const rBins = new Uint32Array(256);
                    const gBins = new Uint32Array(256);
                    const bBins = new Uint32Array(256);
                    let totalLuma = 0;
                    let totalR = 0, totalG = 0, totalB = 0;
                    let totalSat = 0;
                    const totalPixels = data.length / 4;
                    let shadowCount = 0;
                    let highlightCount = 0;
                    
                    let centerLumaTotal = 0;
                    let centerPixels = 0;
                    let centerShadowCount = 0;
                    let centerHighlightCount = 0;
                    
                    let topLumaTotal = 0;
                    let topPixels = 0;
                    
                    let neutralRTotal = 0, neutralGTotal = 0, neutralBTotal = 0;
                    let neutralPixels = 0;
                    
                    let rClipCount = 0, gClipCount = 0, bClipCount = 0;
                    
                    const minCenterX = sw * 0.12;
                    const maxCenterX = sw * 0.88;
                    const minCenterY = sh * 0.15;
                    const maxCenterY = sh * 0.85;
                    const maxTopY = sh * 0.25;
                    
                    for (let i = 0; i < data.length; i += 4) {
                        const r = data[i];
                        const g = data[i + 1];
                        const b = data[i + 2];
                        const luma = Math.round(0.299 * r + 0.587 * g + 0.114 * b);
                        
                        rBins[r]++;
                        gBins[g]++;
                        bBins[b]++;
                        lumaBins[luma]++;
                        
                        totalLuma += luma;
                        totalR += r;
                        totalG += g;
                        totalB += b;
                        
                        const maxVal = Math.max(r, g, b);
                        const minVal = Math.min(r, g, b);
                        let sat = 0;
                        if (maxVal > 0) {
                            sat = (maxVal - minVal) / maxVal;
                            totalSat += sat;
                        }
                        
                        if (luma <= 5) shadowCount++;
                        if (luma >= 250) highlightCount++;
                        
                        if (r >= 252) rClipCount++;
                        if (g >= 252) gClipCount++;
                        if (b >= 252) bClipCount++;
                        
                        const pixelIdx = i / 4;
                        const px = pixelIdx % sw;
                        const py = (pixelIdx / sw) | 0;
                        
                        // Center zone (Vehicle body)
                        if (px >= minCenterX && px <= maxCenterX && py >= minCenterY && py <= maxCenterY) {
                            centerPixels++;
                            centerLumaTotal += luma;
                            if (luma <= 8) centerShadowCount++;
                            if (luma >= 248) centerHighlightCount++;
                        }
                        
                        // Top zone (Sky / Background)
                        if (py <= maxTopY) {
                            topPixels++;
                            topLumaTotal += luma;
                        }
                        
                        // Neutral surfaces (Asphalt road, curb, gray decals, concrete, neutral background)
                        if (sat < 0.26 && luma >= 40 && luma <= 220) {
                            neutralPixels++;
                            neutralRTotal += r;
                            neutralGTotal += g;
                            neutralBTotal += b;
                        }
                    }
                    
                    let shadowZoneCount = 0;
                    let deepShadowCount = 0;
                    let midZoneCount = 0;
                    let highlightZoneCount = 0;
                    let count = 0;
                    let p10 = 0, p50 = 128, p90 = 255;
                    const t10 = totalPixels * 0.1;
                    const t50 = totalPixels * 0.5;
                    const t90 = totalPixels * 0.9;
                    
                    for (let i = 0; i < 256; i++) {
                        const bin = lumaBins[i];
                        if (i < 50) deepShadowCount += bin;
                        if (i < 85) shadowZoneCount += bin;
                        else if (i <= 175) midZoneCount += bin;
                        else highlightZoneCount += bin;
                        
                        count += bin;
                        if (p10 === 0 && count >= t10) p10 = i;
                        if (p50 === 128 && count >= t50) p50 = i;
                        if (count >= t90 && p90 === 255) p90 = i;
                    }
                    
                    const avgNeutralR = neutralPixels > 0 ? (neutralRTotal / neutralPixels) : 128;
                    const avgNeutralG = neutralPixels > 0 ? (neutralGTotal / neutralPixels) : 128;
                    const avgNeutralB = neutralPixels > 0 ? (neutralBTotal / neutralPixels) : 128;
                    
                    return {
                        totalPixels,
                        lumaBins,
                        rBins,
                        gBins,
                        bBins,
                        avgLuma: totalPixels > 0 ? (totalLuma / totalPixels) : 128,
                        avgR: totalPixels > 0 ? (totalR / totalPixels) : 128,
                        avgG: totalPixels > 0 ? (totalG / totalPixels) : 128,
                        avgB: totalPixels > 0 ? (totalB / totalPixels) : 128,
                        avgSat: totalPixels > 0 ? ((totalSat / totalPixels) * 100) : 0,
                        shadowPercent: totalPixels > 0 ? ((shadowCount / totalPixels) * 100) : 0,
                        highlightPercent: totalPixels > 0 ? ((highlightCount / totalPixels) * 100) : 0,
                        shadowZonePct: totalPixels > 0 ? ((shadowZoneCount / totalPixels) * 100) : 0,
                        deepShadowPct: totalPixels > 0 ? ((deepShadowCount / totalPixels) * 100) : 0,
                        midZonePct: totalPixels > 0 ? ((midZoneCount / totalPixels) * 100) : 0,
                        highlightZonePct: totalPixels > 0 ? ((highlightZoneCount / totalPixels) * 100) : 0,
                        p50,
                        dynamicSpan: p90 - p10,
                        centerLuma: centerPixels > 0 ? (centerLumaTotal / centerPixels) : (totalLuma / totalPixels),
                        centerShadowPct: centerPixels > 0 ? ((centerShadowCount / centerPixels) * 100) : 0,
                        centerHighlightPct: centerPixels > 0 ? ((centerHighlightCount / centerPixels) * 100) : 0,
                        topLuma: topPixels > 0 ? (topLumaTotal / topPixels) : (totalLuma / totalPixels),
                        neutralPixels,
                        avgNeutralR,
                        avgNeutralG,
                        avgNeutralB,
                        neutralDiffRB: avgNeutralR - avgNeutralB,
                        neutralDiffGB: avgNeutralG - avgNeutralB,
                        neutralDiffRG: avgNeutralR - avgNeutralG,
                        neutralDiffGR: avgNeutralG - avgNeutralR,
                        neutralDiffBR: avgNeutralB - avgNeutralR,
                        channelClipR: totalPixels > 0 ? ((rClipCount / totalPixels) * 100) : 0,
                        channelClipG: totalPixels > 0 ? ((gClipCount / totalPixels) * 100) : 0,
                        channelClipB: totalPixels > 0 ? ((bClipCount / totalPixels) * 100) : 0
                    };
                },
                drawHistogramCanvas: (canvas, data, mode = 'luma') => {
                    if (!canvas || !data) return;
                    const ctx = canvas.getContext('2d');
                    if (!ctx) return;
                    const w = canvas.width;
                    const h = canvas.height;
                    ctx.clearRect(0, 0, w, h);
                    
                    const smoothBins = (bins) => {
                        const res = new Float32Array(256);
                        for (let i = 0; i < 256; i++) {
                            let sum = 0, count = 0;
                            for (let j = Math.max(0, i - 2); j <= Math.min(255, i + 2); j++) {
                                sum += bins[j];
                                count++;
                            }
                            res[i] = sum / count;
                        }
                        return res;
                    };
                    
                    const drawCurve = (bins, fillColor, strokeColor, compositeOp = 'source-over') => {
                        let maxVal = 1;
                        for (let i = 1; i < 255; i++) {
                            if (bins[i] > maxVal) maxVal = bins[i];
                        }
                        
                        ctx.save();
                        ctx.globalCompositeOperation = compositeOp;
                        ctx.beginPath();
                        ctx.moveTo(0, h);
                        
                        for (let i = 0; i < 256; i++) {
                            const x = (i / 255) * w;
                            const normVal = Math.min(1.05, bins[i] / maxVal);
                            const y = h - (normVal * (h - 8));
                            ctx.lineTo(x, y);
                        }
                        
                        ctx.lineTo(w, h);
                        ctx.closePath();
                        
                        if (fillColor) {
                            ctx.fillStyle = fillColor;
                            ctx.fill();
                        }
                        if (strokeColor) {
                            ctx.strokeStyle = strokeColor;
                            ctx.lineWidth = 2;
                            ctx.stroke();
                        }
                        ctx.restore();
                    };
                    
                    const isDark = document.documentElement.classList.contains('theme-dark') || 
                                   document.body.classList.contains('theme-dark');
                    
                    if (mode === 'luma') {
                        const smoothed = smoothBins(data.lumaBins);
                        if (isDark) {
                            const grad = ctx.createLinearGradient(0, 0, 0, h);
                            grad.addColorStop(0, 'rgba(255, 255, 255, 0.7)');
                            grad.addColorStop(0.6, 'rgba(210, 210, 210, 0.35)');
                            grad.addColorStop(1, 'rgba(160, 160, 160, 0.08)');
                            drawCurve(smoothed, grad, '#ffffff');
                        } else {
                            const grad = ctx.createLinearGradient(0, 0, 0, h);
                            grad.addColorStop(0, 'rgba(24, 24, 27, 0.75)');
                            grad.addColorStop(0.6, 'rgba(63, 63, 70, 0.35)');
                            grad.addColorStop(1, 'rgba(161, 161, 170, 0.08)');
                            drawCurve(smoothed, grad, '#18181b');
                        }
                    } else {
                        const rSmooth = smoothBins(data.rBins);
                        const gSmooth = smoothBins(data.gBins);
                        const bSmooth = smoothBins(data.bBins);
                        
                        if (isDark) {
                            drawCurve(rSmooth, 'rgba(239, 68, 68, 0.4)', '#ef4444', 'screen');
                            drawCurve(gSmooth, 'rgba(34, 197, 94, 0.4)', '#22c55e', 'screen');
                            drawCurve(bSmooth, 'rgba(59, 130, 246, 0.4)', '#3b82f6', 'screen');
                        } else {
                            drawCurve(rSmooth, 'rgba(220, 38, 38, 0.35)', '#dc2626', 'multiply');
                            drawCurve(gSmooth, 'rgba(22, 163, 74, 0.35)', '#16a34a', 'multiply');
                            drawCurve(bSmooth, 'rgba(37, 99, 235, 0.35)', '#2563eb', 'multiply');
                        }
                    }
                },
                handleImgLoad: (img) => {
                    img.style.opacity = '1';
                    img.style.pointerEvents = 'auto';
                    const wrapper = img.closest('.img-wrapper');
                    if (wrapper) {
                        const spinner = wrapper.querySelector('.img-spinner');
                        if (spinner) spinner.style.display = 'none';
                    }
                },
                handleImgError: (img) => {
                    img.style.pointerEvents = 'none';
                    const wrapper = img.closest('.img-wrapper');
                    if (wrapper) {
                        const spinner = wrapper.querySelector('.img-spinner');
                        if (spinner) spinner.style.display = 'none';
                        const errorBox = wrapper.querySelector('.img-error');
                        if (errorBox) errorBox.classList.remove('hidden');
                        img.style.display = 'none';
                    }
                },
                navigate: (url) => {
                    if (window.location.pathname + window.location.search === url) {
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                        return;
                    }
                    const prevPath = window.location.pathname;
                    const prevFull = prevPath + window.location.search;
                    let parentInfo = window.history.state?.parentInfo;
                    const rootPages = ['/', '/profile', '/profile/comments', '/search', '/upload', '/admin', '/contact', '/user/', '/help', '/leaderboard', '/tos', '/ar', '/cr', '/intro'];
                    const isDestLeaf = url.startsWith('/vehicle/') || url.startsWith('/photo/') || url.startsWith('/operator/') || url.startsWith('/model/') || url.startsWith('/user/');
                    const isCurrentRoot = rootPages.some(r => prevPath === r || (r !== '/' && prevPath.startsWith(r)));
                    if (isCurrentRoot) {
                        let bName = "Trang chủ";
                        if (prevPath === '/profile/comments') bName = "Quản lý bình luận";
                        else if (prevPath === '/profile') bName = "Hồ sơ của tôi";
                        else if (prevPath.startsWith('/search')) bName = "Kết quả tìm kiếm";
                        else if (prevPath.startsWith('/user/')) bName = "Hồ sơ người dùng";
                        else if (prevPath === '/upload') bName = "Đăng tải";
                        else if (prevPath === '/admin') bName = "Quản trị";
                        else if (prevPath === '/contact') bName = "Liên hệ";
                        else if (prevPath === '/leaderboard') bName = "Bảng xếp hạng đóng góp";
                        else if (prevPath === '/help' || prevPath.startsWith('/help/')) bName = "Trung tâm hỗ trợ";
                        else if (prevPath === '/tos' || prevPath === '/ar' || prevPath === '/cr' || prevPath === '/intro') bName = "Trung tâm hỗ trợ";
                        parentInfo = { name: bName, url: prevFull };
                    }
                    app.previousPath = prevFull;
                    window.history.pushState({ parentInfo: isDestLeaf ? parentInfo : null }, '', url);
                    if (app.transitionHeaderLogo) app.transitionHeaderLogo();
                    app.handleRoute();
                },
cleanupState: () => {
                    if (document.getElementById('upload-form')) {
                        document.getElementById('upload-form').reset();
                        document.querySelectorAll('.upload-req-err').forEach(el => el.classList.add('hidden'));
                        const docAlert = document.getElementById('up-doc-alert');
                        if (docAlert) docAlert.classList.add('hidden');
                        const modNoteLabel = document.getElementById('up-mod-note-label');
                        if (modNoteLabel) modNoteLabel.innerHTML = 'Ghi chú dành cho kiểm duyệt';
                        const plateMsg = document.getElementById('plate-msg');
                        if (plateMsg) {
                            plateMsg.innerHTML = '';
                            plateMsg.className = 'text-xs mt-1';
                        }
                        const upRouteEl = document.getElementById('up-route');
                        if (upRouteEl) {
                            upRouteEl.value = '';
                            delete upRouteEl.dataset.routeName;
                            delete upRouteEl.dataset.routeNo;
                        }
                        if (app.route && app.route.resetSelectorState) {
                            app.route.resetSelectorState();
                        }
                        ['up-plate', 'up-route', 'up-operator', 'up-model', 'up-location'].forEach(id => {
                            const el = document.getElementById(id);
                            if (el) {
                                el.classList.remove('border-red-500', 'focus:ring-red-500');
                                el.classList.add('border-border', 'focus:ring-black');
                            }
                        });
                        app.upload.removeImage();
                        if (app.upload && app.upload.selectProvince) app.upload.selectProvince('');
                        
                        // Tự động reset lại nút Ghim địa điểm về trạng thái gốc
                        if (app.upload && app.upload.checkLocationPinStatus) {
                            app.upload.checkLocationPinStatus('');
                        }

                        document.getElementById('locked-msg')?.classList.add('hidden');
                        app.vehicleLocked = false;
                        document.getElementById('plate-msg').innerText = '';
                        app.utils.resetTurnstile('#upload .cf-turnstile');
                        app.utils.resetTurnstile('#auth .cf-turnstile');
                        if(app.upload.applyPreferenceUI) app.upload.applyPreferenceUI();
                        document.getElementById('type-msg')?.classList.add('hidden');
                        
                        
                    }
                    app.ui.closeUploadProgress();
                    app.ui.closeAlert(false);
                    app.ui.closePrompt(false);
                    if(app.crop && app.crop.close) app.crop.close();
                    if(app.settings && app.settings.close) app.settings.close();
                    const zoomModal = document.getElementById('image-zoom-modal');
                    if (zoomModal && !zoomModal.classList.contains('hidden')) {
                        zoomModal.classList.add('hidden');
                        document.body.style.overflow = '';
                    }
                    app.ui.closeUserDropdown();
                    document.getElementById('search-filter-menu')?.classList.remove('active');
                    app.ui.toggleUserMenu(false);
                    if (app.edit && app.edit.isEditing) app.edit.cancel();
                    if (app.donate && app.donate._pollTimer && window.location.pathname !== '/support-us') {
                        clearInterval(app.donate._pollTimer);
                        app.donate._pollTimer = null;
                    }
                    app.ui.unlockScroll();
                },
                provinceData: [],
                loadProvinceData: async () => {
                    const applyData = (rawData) => {
                        app.utils.provinceData = rawData.sort((a, b) => (a.ten || '').localeCompare(b.ten || '', 'vi'));
                        if (app.upload && app.upload.initProvinceMenu) app.upload.initProvinceMenu();
                        if (app.views && app.views.initInfoProvinceSelect) app.views.initInfoProvinceSelect();
                        if (app.search && app.search.initExactRouteMenu) app.search.initExactRouteMenu();
                        if (app.search && app.search.syncExactUI) app.search.syncExactUI(app.search.currentExactPrefix, app.search.currentExactProvName);
                    };
                    try {
                        const cached = localStorage.getItem('vnba_province_cache_v1');
                        if (cached) {
                            const parsed = JSON.parse(cached);
                            if (parsed && Array.isArray(parsed.data) && (Date.now() - parsed.ts < 86400000)) {
                                applyData(parsed.data);
                                return;
                            }
                        }
                    } catch (e) {}
                    try {
                        const res = await fetch('/licence-no.json');
                        if (res.ok) {
                            const rawData = await res.json();
                            try { localStorage.setItem('vnba_province_cache_v1', JSON.stringify({ ts: Date.now(), data: rawData })); } catch (e) {}
                            applyData(rawData);
                        }
                    } catch (e) { console.warn("Không thể tải licence-no.json", e); }
                },
                getProvinceFromPlate: (plate) => {
                    if (!plate) return 'Không xác định';
                    if (/^[A-Z]{3}\d{4,7}/.test(plate)) return 'Buýt sân bay';
                    if (!app.utils.provinceData.length) return 'Không xác định';
                    if (plate.startsWith('T')) return 'Biển tạm';
                    if (/^[A-Z]{2}/.test(plate.substring(0, 2))) return 'Biển quân đội / Ngoại giao';
                    const prefix = plate.substring(0, 2);
                    const province = app.utils.provinceData.find(p => p.ky_hieu.includes(prefix));
                    return province ? province.ten : 'Không xác định';
                },
                getRelatedPrefixes: (prefix) => {
                    if (!app.utils.provinceData.length) return [prefix];
                    const province = app.utils.provinceData.find(p => p.ky_hieu.includes(prefix));
                    if (province && province.ky_hieu) {
                        return Array.isArray(province.ky_hieu) ? province.ky_hieu : province.ky_hieu.split(',').map(s => s.trim());
                    }
                    return [prefix];
                },
                matchProvinceName: (rawText) => {
                    if (!rawText || !app.utils.provinceData || !app.utils.provinceData.length) return null;
                    const clean = rawText
                        .replace(/^(Tỉnh|Thành phố|TP\.?)\s+/i, '')
                        .replace(/\s+(Province|City)$/i, '')
                        .trim().toLowerCase();
                    const found = app.utils.provinceData.find(p => {
                        const pName = p.ten.toLowerCase()
                            .replace(/^(tp\.?\s*)/i, '')
                            .replace(/^(tỉnh\s*)/i, '').trim();
                        return clean.includes(pName) || pName.includes(clean);
                    });
                    return found ? found.ten : null;
                },
                formatCompact: (num) => {
                    if (!num && num !== 0) return '0';
                    num = parseInt(num);
                    if (num >= 1_000_000_000) return (num / 1_000_000_000).toFixed(1).replace(/\.0$/, '') + 'T';
                    if (num >= 1_000_000)     return (num / 1_000_000).toFixed(1).replace(/\.0$/, '') + 'Tr';
                    if (num >= 1_000)         return (num / 1_000).toFixed(1).replace(/\.0$/, '') + 'N';
                    return num.toString();
                },
                verifyImageLoaded: async (url, maxRetries = 3) => {
                    const delay = (ms) => new Promise(res => setTimeout(res, ms));
                    for (let i = 0; i < maxRetries; i++) {
                        try {
                            await new Promise((resolve, reject) => {
                                const img = new Image();
                                const cacheBuster = url.includes('?') ? '&cb=' : '?cb=';
                                img.src = url + cacheBuster + new Date().getTime();
                        img.onload = async () => {
                                    if (img.naturalWidth > 10) resolve(true);
                                    else reject(new Error("File ảnh bị hỏng hoặc trống."));
                                };
                                img.onerror = () => {
                                    reject(new Error("Lỗi máy chủ lưu trữ (404 / Bị chặn)."));
                                };
                            });
                            return true;
                        } catch (e) {
                            if (i === maxRetries - 1) throw e;
                            await delay(1500);
                        }
                    }
                },
                renderPagination: (containerId, currentPage, totalPages, onPageChange) => {
                    const container = document.getElementById(containerId);
                    if (!container) return;
                    if (totalPages <= 1) { container.innerHTML = ''; return; }
                    const delta = 1;
                    const middle = [];
                    for (let i = Math.max(2, currentPage - delta); i <= Math.min(totalPages - 1, currentPage + delta); i++) {
                        middle.push(i);
                    }
                    const leftDots  = middle.length > 0 && middle[0] > 2;
                    const rightDots = middle.length > 0 && middle[middle.length - 1] < totalPages - 1;
                    const range = [1];
                    if (leftDots)  range.push('..._left');
                    range.push(...middle);
                    if (rightDots) range.push('..._right');
                    if (totalPages > 1) range.push(totalPages);
                    const wrap = document.createElement('div');
                    wrap.className = 'pagination-wrap';
                    const prevBtn = document.createElement('button');
                    prevBtn.className = 'page-btn';
                    prevBtn.innerHTML = '<i class="fa-solid fa-chevron-left text-xs"></i>';
                    prevBtn.disabled = currentPage === 1;
                    prevBtn.addEventListener('click', () => onPageChange(currentPage - 1));
                    wrap.appendChild(prevBtn);
                    range.forEach((p) => {
                        if (typeof p === 'string' && p.startsWith('...')) {
                            const dotsBtn = document.createElement('button');
                            dotsBtn.className = 'page-btn dots';
                            dotsBtn.innerHTML = '•••';
                            dotsBtn.style.cursor = 'pointer';
                            dotsBtn.title = 'Nhảy đến trang bất kỳ';
                            dotsBtn.addEventListener('click', function () {
                                const jumpWrap = document.createElement('span');
                                jumpWrap.className = 'page-jump-wrap';
                                const input = document.createElement('input');
                                input.type = 'number';
                                input.className = 'page-jump-input';
                                input.min = 1;
                                input.max = totalPages;
                                input.placeholder = '#';
                                const goBtn = document.createElement('button');
                                goBtn.className = 'page-jump-btn';
                                goBtn.textContent = '→';
                                const doJump = () => {
                                    const val = parseInt(input.value);
                                    if (val >= 1 && val <= totalPages) onPageChange(val);
                                };
                                goBtn.addEventListener('click', doJump);
                                input.addEventListener('keydown', (e) => { if (e.key === 'Enter') doJump(); });
                                input.addEventListener('blur', () => {
                                    setTimeout(() => {
                                        if (!jumpWrap.contains(document.activeElement)) {
                                            jumpWrap.replaceWith(dotsBtn);
                                        }
                                    }, 150);
                                });
                                jumpWrap.appendChild(input);
                                jumpWrap.appendChild(goBtn);
                                dotsBtn.replaceWith(jumpWrap);
                                input.focus();
                            });
                            wrap.appendChild(dotsBtn);
                        } else {
                            const btn = document.createElement('button');
                            btn.className = 'page-btn' + (p === currentPage ? ' active' : '');
                            btn.textContent = p;
                            if (p !== currentPage) btn.addEventListener('click', () => onPageChange(p));
                            wrap.appendChild(btn);
                        }
                    });
                    const nextBtn = document.createElement('button');
                    nextBtn.className = 'page-btn';
                    nextBtn.innerHTML = '<i class="fa-solid fa-chevron-right text-xs"></i>';
                    nextBtn.disabled = currentPage === totalPages;
                    nextBtn.addEventListener('click', () => onPageChange(currentPage + 1));
                    wrap.appendChild(nextBtn);
                    container.innerHTML = '';
                    container.appendChild(wrap);
                },
                SHORT_DOMAIN: 'https://vnba.io.vn',
                getShortUrl: (pathOrUrl) => {
                    const shortOrigin = app.utils.SHORT_DOMAIN || 'https://vnba.io.vn';
                    const raw = String(pathOrUrl || '').trim();
                    if (!raw) return shortOrigin;
                    if (/^https?:\/\//i.test(raw)) {
                        try {
                            const u = new URL(raw);
                            return `${shortOrigin}${u.pathname}${u.search}${u.hash}`;
                        } catch {
                            return raw;
                        }
                    }
                    const normalizedPath = raw.startsWith('/') ? raw : '/' + raw;
                    return `${shortOrigin}${normalizedPath}`;
                },
                flashCopiedButton: (btnEl, durationMs = 2000) => {
                    const el = (btnEl && btnEl.nodeType === 1)
                        ? btnEl
                        : (typeof window !== 'undefined' && window.event
                            ? (window.event.currentTarget || (window.event.target && window.event.target.closest ? window.event.target.closest('button, a, [onclick]') : null))
                            : null);
                    if (!el || el.nodeType !== 1) return false;
                    if (el.dataset.vnbCopyOrigHtml === undefined) {
                        el.dataset.vnbCopyOrigHtml = el.innerHTML;
                    }
                    if (el._vnbCopyTimer) clearTimeout(el._vnbCopyTimer);
                    const hasText = (el.textContent || '').trim().length > 0;
                    const isIconOnly = !hasText && Boolean(el.querySelector('i, svg'));
                    if (isIconOnly) {
                        el.innerHTML = '<span class="inline-flex items-center gap-1 text-[11px] font-semibold whitespace-nowrap"><i class="fa-solid fa-check"></i><span>Đã sao chép</span></span>';
                    } else {
                        el.innerHTML = '<span class="inline-flex items-center justify-center gap-1.5 whitespace-nowrap"><i class="fa-solid fa-check"></i><span>Đã sao chép</span></span>';
                    }
                    el._vnbCopyTimer = setTimeout(() => {
                        if (el.dataset.vnbCopyOrigHtml !== undefined) {
                            el.innerHTML = el.dataset.vnbCopyOrigHtml;
                            delete el.dataset.vnbCopyOrigHtml;
                        }
                        el._vnbCopyTimer = null;
                    }, durationMs);
                    return true;
                },
                copyText: async (text, btnEl) => {
                    const val = String(text ?? '');
                    if (!val) return false;
                    const targetBtn = (btnEl && btnEl.nodeType === 1)
                        ? btnEl
                        : (typeof window !== 'undefined' && window.event
                            ? (window.event.currentTarget || (window.event.target && window.event.target.closest ? window.event.target.closest('button, a, [onclick]') : null))
                            : null);
                    try {
                        await navigator.clipboard.writeText(val);
                        app.utils.flashCopiedButton(targetBtn, 2000);
                        return true;
                    } catch (_) {
                        app.ui.showAlert('Trình duyệt không hỗ trợ sao chép tự động. Vui lòng sao chép thủ công.');
                        return false;
                    }
                },
                shareLink: (pathOrUrl, title = 'VNBUSARCHIVE', toastMsg = 'Đã sao chép liên kết!', btnEl = null) => {
                    const finalUrl = app.utils.getShortUrl(pathOrUrl);
                    const targetBtn = (btnEl && btnEl.nodeType === 1)
                        ? btnEl
                        : (typeof window !== 'undefined' && window.event
                            ? (window.event.currentTarget || (window.event.target && window.event.target.closest ? window.event.target.closest('button, a, [onclick]') : null))
                            : null);
                    if (navigator.share) {
                        navigator.share({ title, url: finalUrl }).catch(console.error);
                    } else {
                        app.utils.copyText(finalUrl, targetBtn);
                    }
                },
                shareProfile: (userId, userName) => {
                    const id = userId || app.user?.id;
                    const name = userName || app.user?.username || 'Người dùng';
                    if (!id) return;
                    app.utils.shareLink('/user/' + id, 'Hồ sơ của ' + name, 'Đã sao chép liên kết hồ sơ!');
                },
                updateBreadcrumbs: () => {
                    const state = window.history.state;
                    const parent = state?.parentInfo || { name: "Trang chủ", url: "/" };
                    document.querySelectorAll('.crumb-back').forEach(el => {
                        el.innerText = parent.name;
                        el.onclick = () => { app.utils.navigate(parent.url); };
                    });
                },
                checkRouteStatus: (routeVal, opInputId, containerId) => {
                    const isStopped = (routeVal || '').trim() === 'Dừng hoạt động';
                    const opEl = document.getElementById(opInputId);
                    if (!opEl) return;
                    if (isStopped) {
                        if (!opEl.disabled) opEl.dataset.oldValue = opEl.value;
                        opEl.value = 'N/A';
                        opEl.disabled = true;
                        opEl.removeAttribute('required');
                        opEl.classList.add('bg-muted', 'cursor-not-allowed', 'opacity-60');
                    } else {
                        if (opEl.disabled) {
                            if (opEl.value === 'N/A' || opEl.value === '') {
                                if (opEl.dataset.oldValue && opEl.dataset.oldValue !== 'N/A') {
                                    opEl.value = opEl.dataset.oldValue;
                                } else {
                                    opEl.value = '';
                                }
                            }
                            delete opEl.dataset.oldValue;
                        }
                        opEl.disabled = false;
                        opEl.setAttribute('required', 'true');
                        opEl.classList.remove('cursor-not-allowed', 'opacity-60');
                        if (opEl.tagName !== 'INPUT' || !opEl.classList.contains('info-input')) {
                            opEl.classList.remove('bg-muted');
                        }
                    }
                    if (containerId) {
                        const container = document.getElementById(containerId);
                        if (container) {
                            if (isStopped) container.classList.add('hidden');
                            else container.classList.remove('hidden');
                        }
                    } else {
                        const tr = opEl.closest('tr');
                        if (tr) {
                            if (isStopped) tr.classList.add('hidden');
                            else tr.classList.remove('hidden');
                        } else {
                            const wrapper = opEl.closest('div.grid-cols-1') || opEl.closest('div');
                            if (wrapper && wrapper.id !== opInputId) {
                                if (isStopped) wrapper.classList.add('hidden');
                                else wrapper.classList.remove('hidden');
                            }
                        }
                    }
                },
                autoResizeTextarea: (el) => {
                    if (!el || el.tagName !== 'TEXTAREA') return;
                    el.style.height = 'auto';
                    el.style.height = Math.max(38, el.scrollHeight) + 'px';
                },
                formatPlateInput: (el) => {
                    let val = el.value;
                    const cleanedVal = val.replace(/\s+/g, '').toUpperCase();
                    if (val !== cleanedVal) {
                        const start = el.selectionStart;
                        const diff = val.length - cleanedVal.length;
                        el.value = cleanedVal;
                        const newPos = Math.max(0, (start || 0) - diff);
                        el.setSelectionRange(newPos, newPos);
                    }
                },
                formatDateInput: (el) => {
                    let val = el.value.replace(/\D/g, '');
                    if (val.length > 8) val = val.substring(0, 8);
                    let formatted = '';
                    if (val.length > 0) formatted += val.substring(0, 2);
                    if (val.length > 2) formatted += '/' + val.substring(2, 4);
                    if (val.length > 4) formatted += '/' + val.substring(4, 8);
                    const oldLen = el.value.length;
                    const oldStart = el.selectionStart;
                    el.value = formatted;
                    const diff = formatted.length - oldLen;
                    el.setSelectionRange(oldStart + diff, oldStart + diff);
                },
                formatDateToDDMMYYYY: (dateStr) => {
                    if (!dateStr) return '';
                    const parts = dateStr.split('-');
                    if (parts.length === 3) {
                        return `${parts[2]}/${parts[1]}/${parts[0]}`;
                    }
                    return dateStr;
                },
                parseDDMMYYYYToDate: (str) => {
                    if (!str || str.length !== 10) return null;
                    const parts = str.split('/');
                    if (parts.length !== 3) return null;
                    const d = parseInt(parts[0], 10);
                    const m = parseInt(parts[1], 10);
                    const y = parseInt(parts[2], 10);
                    if (isNaN(d) || isNaN(m) || isNaN(y)) return null;
                    if (m < 1 || m > 12) return null;
                    const daysInMonth = new Date(y, m, 0).getDate();
                    if (d < 1 || d > daysInMonth) return null;
                    if (y < 1900 || y > 2100) return null;
                    return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
                },
                formatNoPunctuation: (el) => {
                    return;
                },
                fallbackHeroImage: (imgElement, cacheName, currentIndex) => {
                    const photos = app[cacheName];
                    const wrapper = imgElement.closest('#hero-main') || imgElement.closest('.group');
                    if (!photos || currentIndex >= photos.length - 1) {
                        imgElement.style.display = 'none';
                        if (wrapper) {
                            wrapper.onclick = null;
                            wrapper.classList.remove('cursor-pointer');
                            let errBox = wrapper.querySelector('.fallback-error');
                            if (!errBox) {
                                wrapper.innerHTML += `<div class="fallback-error absolute inset-0 flex flex-col items-center justify-center bg-muted z-10 w-full h-full min-h-[200px]">
                                    <i class="fa-solid fa-image-slash text-muted-foreground text-4xl mb-2"></i>
                                    <span class="text-sm font-bold text-muted-foreground">Ảnh đã bị lỗi hoặc gỡ bỏ</span>
                                </div>`;
                            }
                        }
                        return;
                    }
                    const nextIndex = currentIndex + 1;
                    const nextPhoto = photos[nextIndex];
                    imgElement.src = app.utils.getProxiedUrl(nextPhoto.url, 'fallback.jpg', 'thumb');
                    imgElement.setAttribute('onerror', `app.utils.fallbackHeroImage(this, '${cacheName}', ${nextIndex})`);
                    if (wrapper) {
                        wrapper.onclick = () => app.views.loadDetail(nextPhoto.id);
                        if (cacheName === 'topPhotosCache') {
                             const textPlate = wrapper.querySelector('.hero-main-text') || wrapper.querySelector('.hero-sub-text');
                             const textViews = wrapper.querySelector('.hero-main-views') || wrapper.querySelector('.hero-sub-operator');
                             if (textPlate) {
                                 const safePlate = app.utils.displayPlate(app.utils.cleanText(nextPhoto.license_plate));
                                 textPlate.innerHTML = safePlate;
                             }
                             if (textViews) {
                                 const safeOperator = app.utils.cleanText(nextPhoto.operator || 'Đang cập nhật');
                                 textViews.innerHTML = safeOperator;
                             }
                        }
                    }
                },
                normalizePlateQuery: (str) => {
                    if (!str) return '';
                    let s = str.toUpperCase().replace(/[\s.,_]/g, '');
                    s = s.replace(/\-(\d{3,5})(?!\d)/g, '$1');
                    if (s === '-') return '';
                    return s;
                },
                cleanText: (str) => {
                    if (str === null || str === undefined) return '';
                    const stripped = typeof DOMPurify !== 'undefined'
                        ? DOMPurify.sanitize(String(str), { ALLOWED_TAGS: [], ALLOWED_ATTR: [] })
                        : String(str);
                    return String(stripped)
                        .replace(/"/g, '&quot;')
                        .replace(/'/g, '&#39;')
                        .replace(/</g, '&lt;')
                        .replace(/>/g, '&gt;');
                },
                escapeHtml: (str) => {
                    if (str === null || str === undefined) return '';
                    return String(str)
                        .replace(/&/g, '&amp;')
                        .replace(/</g, '&lt;')
                        .replace(/>/g, '&gt;')
                        .replace(/"/g, '&quot;')
                        .replace(/'/g, '&#39;');
                },
                _routeIconFontPromise: null,
                ensureRouteIconFont: () => {
                    if (app.utils._routeIconFontPromise) return app.utils._routeIconFontPromise;
                    app.utils._routeIconFontPromise = (async () => {
                        try {
                            if (typeof FontFace !== 'undefined') {
                                const font = new FontFace('UTM HelvetIns', "url('/fonts/UTM%20HelvetIns.ttf')", {
                                    weight: '400',
                                    style: 'normal',
                                    display: 'swap'
                                });
                                const loaded = await font.load();
                                document.fonts.add(loaded);
                            }
                            await document.fonts.load('400 1em "UTM HelvetIns"');
                        } catch (e) {}
                    })();
                    return app.utils._routeIconFontPromise;
                },
                // Dựng icon số tuyến (tròn / thang cân). Cỡ chữ tính theo đơn vị viewBox 0-100
                // nên SVG tự scale đúng ở mọi kích thước container, không phụ thuộc px cứng.
                buildRouteIcon: async (name, type, sizeClass) => {
                    if (!type || type === 'default') return null;
                    const label = String(name == null ? '' : name).trim();
                    if (!label) return null;
                    const text = label.length <= 5 ? label : label.substring(0, 5);
                    await app.utils.ensureRouteIconFont();
                    const cv = document.createElement('canvas');
                    const cx = cv.getContext('2d');
                    cx.font = '400 100px "UTM HelvetIns", sans-serif';
                    cx.textAlign = 'center';
                    const mt = cx.measureText(text);
                    const hasLeft = typeof mt.actualBoundingBoxLeft === 'number';
                    const hasRight = typeof mt.actualBoundingBoxRight === 'number';
                    const hasAscent = typeof mt.actualBoundingBoxAscent === 'number';
                    const hasDescent = typeof mt.actualBoundingBoxDescent === 'number';
                    const w100 = (hasLeft && hasRight && (mt.actualBoundingBoxLeft + mt.actualBoundingBoxRight) > 0)
                        ? (mt.actualBoundingBoxLeft + mt.actualBoundingBoxRight)
                        : (mt.width || 1);
                    const ascent = hasAscent ? mt.actualBoundingBoxAscent : 72;
                    const descent = hasDescent ? mt.actualBoundingBoxDescent : 0;
                    const h100 = (ascent + descent) || 72;
                    const xOffset100 = (hasLeft && hasRight) ? (mt.actualBoundingBoxLeft - mt.actualBoundingBoxRight) : 0;
                    const yOffset100 = ascent - descent;
                    const safeText = app.utils.escapeHtml(text);
                    const iconClass = `${sizeClass} flex flex-col items-center justify-center shrink-0 relative`;

                    if (type === 'circle') {
                        // Lòng trong r = 44 (r 48 trừ nửa stroke 4). Chữ nằm gọn trong đường tròn
                        // nội tiếp khi w^2 + h^2 <= (2*44)^2 -> f = 8800 / sqrt(w^2 + h^2).
                        const fSize = 8800 / Math.sqrt(w100 * w100 + h100 * h100);
                        const x = 50 + (xOffset100 * fSize) / 200;
                        const y = 50 + (yOffset100 * fSize) / 200;
                        return {
                            iconClass,
                            iconHtml: `
                            <svg viewBox="0 0 100 100" class="absolute inset-0 w-full h-full overflow-visible drop-shadow-sm" preserveAspectRatio="none">
                                <circle cx="50" cy="50" r="48" fill="var(--bg-body-color, #fdfcf8)" stroke="#dc2626" stroke-width="4"/>
                                <text x="${x.toFixed(2)}" y="${y.toFixed(2)}" text-anchor="middle" font-family="'UTM HelvetIns', sans-serif" font-weight="400" fill="#dc2626" font-size="${fSize.toFixed(2)}">${safeText}</text>
                            </svg>`
                        };
                    }

                    if (type === 'trapezoid') {
                        // Đa giác 15,15 85,15 100,85 0,85 (chừa ~3 đơn vị lề): chiều cao tối đa 64,
                        // bề rộng khả dụng hẹp dần về đỉnh nên ràng buộc w + 0.2143h <= 42.5*2.
                        const fSize = Math.min(6400 / h100, 8300 / (w100 + 0.2143 * h100));
                        const x = 50 + (xOffset100 * fSize) / 200;
                        const y = 50 + (yOffset100 * fSize) / 200;
                        return {
                            iconClass,
                            iconHtml: `
                            <svg viewBox="0 0 100 100" class="absolute inset-0 w-full h-full overflow-visible drop-shadow-sm" preserveAspectRatio="none">
                                <polygon points="15,15 85,15 100,85 0,85" fill="var(--bg-body-color, #fdfcf8)" stroke="#dc2626" stroke-width="4" stroke-linejoin="round"/>
                                <text x="${x.toFixed(2)}" y="${y.toFixed(2)}" text-anchor="middle" font-family="'UTM HelvetIns', sans-serif" font-weight="400" fill="#dc2626" font-size="${fSize.toFixed(2)}">${safeText}</text>
                            </svg>`
                        };
                    }

                    return null;
                },
                checkModelDuplicatePolicy: async (plate, model) => {
                    if (!plate || !model || !String(plate).includes('-')) return false;
                    const parts = String(plate).split('-');
                    if (parts.length < 2 || isNaN(parts[1])) return false;
                    const basePlate = parts[0];
                    try {
                        const { data: relatedVehicles } = await window.sb.from('vehicles').select('license_plate, model').ilike('license_plate', `${basePlate}%`);
                        if (relatedVehicles && relatedVehicles.length > 0) {
                            const currentModelLower = String(model).trim().toLowerCase();
                            const duplicateVehicle = relatedVehicles.find(v => {
                                if (!v.model || v.license_plate === plate) return false;
                                if (v.license_plate !== basePlate) {
                                    const pts = v.license_plate.split('-');
                                    if (pts.length !== 2 || pts[0] !== basePlate || isNaN(pts[1])) return false;
                                }
                                const mLower = v.model.trim().toLowerCase();
                                return mLower === currentModelLower || mLower.includes(currentModelLower) || currentModelLower.includes(mLower);
                            });
                            if (duplicateVehicle) {
                                app.ui.showAlert("Xe định danh phụ không được trùng dòng xe với xe khác cùng biển kiểm soát.", null, null, { title: "Vi phạm chính sách" });
                                return true;
                            }
                        }
                    } catch(e) { console.warn("Lỗi kiểm tra dòng xe gốc:", e); }
                    return false;
                },
                fixUnicode: (str) => {
                    if (!str) return '';
                    return str.normalize('NFC').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F]/g, "");
                },
                normOperator: (str) => {
                    if (!str) return '';
                    return String(str)
                        .normalize('NFKC')
                        .replace(/[（）]/g, m => m === '（' ? '(' : ')')
                        .replace(/[ ­ᅟᅠ﻿]/g, ' ')
                        .replace(/[ ]/g, ' ')
                        .replace(/\s+/g, ' ')
                        .trim();
                },
                displayPlate: (plate) => {
                    if (!plate) return '';
                    return plate.replace(/-\d+$/, '');
                },
                formatPlateVariations: (plate) => {
                    if (!plate) return '';
                    const p = String(plate).trim().replace(/-\d+$/, '');
                    if (!p) return '';
                    const clean = p.replace(/[\s.,_-]/g, '').toUpperCase();
                    const match = clean.match(/^([A-Z0-9]*[A-Z])(\d{4,5})$/);
                    if (!match) return p;
                    const prefix = match[1];
                    const num = match[2];
                    if (num.length === 5) {
                        return [...new Set([
                            `${prefix}${num}`,
                            `${prefix}-${num.slice(0, 3)}.${num.slice(3)}`,
                            `${prefix}-${num}`
                        ])].join(' / ');
                    } else if (num.length === 4) {
                        return [...new Set([
                            `${prefix}${num}`,
                            `${prefix}-${num}`
                        ])].join(' / ');
                    }
                    return p;
                },
                escapeAttr: (str) => {
                    if (str === null || str === undefined) return '';
                    return String(str)
                        .replace(/&/g, '&amp;')
                        .replace(/"/g, '&quot;')
                        .replace(/'/g, '&#39;')
                        .replace(/</g, '&lt;')
                        .replace(/>/g, '&gt;');
                },
                escapeJsAttr: (str) => {
                    if (str === null || str === undefined) return '';
                    return String(str)
                        .replace(/\\/g, '\\\\')
                        .replace(/'/g, "\\'")
                        .replace(/"/g, '&quot;')
                        .replace(/\r/g, '\\r')
                        .replace(/\n/g, '\\n')
                        .replace(/</g, '\\x3c')
                        .replace(/>/g, '\\x3e');
                },
                linkify: (str) => {
                    if (!str) return '';
                    const urlRegex = /(https?:\/\/[^\s<>"']+)/g;
                    return str.replace(urlRegex, function(url) {
                        const safeHref = app.utils.escapeAttr(url.replace(/&amp;/g, '&'));
                        return `<a href="${safeHref}" target="_blank" rel="noopener noreferrer" class="text-foreground font-medium hover:underline break-all">${url}</a>`;
                    });
                },
                resolveSandboxUrls: async (items) => {
                    if (!items) return;
                    const list = Array.isArray(items) ? items : [items];
                    list.forEach(item => {
                        if (item && typeof item === 'object' && item.url && typeof item.url === 'string') {
                            if (item.url.startsWith('sandbox:') || item.url.startsWith('data:') || item.url === 'https://cdn.vnbusarchive.io.vn/file/daonguyenthanhnhan') {
                                item._isSandboxMissing = true;
                            }
                        }
                    });
                },
                getProxiedUrl: (url, filename = 'image.jpg', type = 'full') => {
                    if (!url) return '';
                    if (typeof url === 'string' && (url.startsWith('data:') || url.startsWith('sandbox:') || url === 'https://cdn.vnbusarchive.io.vn/file/daonguyenthanhnhan')) return '';
                    const safeName = filename.replace(/[^a-z0-9A-Z.-]/gi, '_');
                    if (url.includes('ik.imagekit.io')) {
                        let transformations = ['f-webp', 'q-auto'];
                        if (type === 'thumb') {
                            transformations.push('w-400', 'h-300', 'c-at_max');
                        } else if (type === 'avatar') {
                            transformations.push('w-200', 'h-200', 'c-maintain_ratio');
                        }
                        const separator = url.includes('?') ? '&' : '?';
                        return `${url}${separator}tr=${transformations.join(',')}`;
                    }
                    if (url.includes('catbox.moe') || url.includes('postimg.cc') || url.includes('supabase.co') || url.includes('vnbusarchive.io.vn')) {
                        return url;
                    }
                    return url;
                },
                _statsCache: {},
                _statsCacheExpire: {},
                getCachedStats: async (cacheKey, ttlMs, fetchFn) => {
                    const now = Date.now();
                    if (app.utils._statsCache[cacheKey] && app.utils._statsCacheExpire[cacheKey] > now) {
                        return app.utils._statsCache[cacheKey];
                    }
                    const data = await fetchFn();
                    app.utils._statsCache[cacheKey] = data;
                    app.utils._statsCacheExpire[cacheKey] = now + ttlMs;
                    return data;
                },
                getHomeStats: async (prefFilter) => {
                    try {
                        const { data, error } = await window.sb.rpc('get_home_stats', { pref_filter: prefFilter || 'both' });
                        if (error) throw error;
                        if (data && data.length > 0) return data[0];
                    } catch (e) {
                        console.warn('RPC get_home_stats lỗi, fallback về cách cũ:', e);
                    }
                    return null;
                },
                getOperatorStats: async (operatorName) => {
                    try {
                        const { data, error } = await window.sb.rpc('get_operator_stats', { op_name: operatorName });
                        if (error) throw error;
                        if (data && data.length > 0) return data[0];
                    } catch (e) {
                        console.warn('RPC get_operator_stats lỗi, fallback về cách cũ:', e);
                    }
                    return null;
                },
                getModelStats: async (modelName) => {
                    try {
                        const { data, error } = await window.sb.rpc('get_model_stats', { mdl_name: modelName });
                        if (error) throw error;
                        if (data && data.length > 0) return data[0];
                    } catch (e) {
                        console.warn('RPC get_model_stats lỗi, fallback về cách cũ:', e);
                    }
                    return null;
                },
                debounce: (fn, delay = 500) => {
                    let timer = null;
                    return function (...args) {
                        const ctx = this;
                        if (timer) clearTimeout(timer);
                        timer = setTimeout(() => { timer = null; fn.apply(ctx, args); }, delay);
                    };
                },
                updateMetaTags: (title, description, imageUrl) => {
                    document.title = title;
                    const setContent = (selector, content) => {
                        const el = document.querySelector(selector);
                        if (el) el.setAttribute("content", content);
                    };
                    setContent('meta[name="description"]', description);
                    setContent('meta[property="og:title"]', title);
                    setContent('meta[property="og:description"]', description);
                    if (imageUrl) setContent('meta[property="og:image"]', imageUrl);
                    setContent('meta[property="twitter:title"]', title);
                    setContent('meta[name="twitter:title"]', title);
                    setContent('meta[property="twitter:description"]', description);
                    setContent('meta[name="twitter:description"]', description);
                    if (imageUrl) {
                        setContent('meta[property="twitter:image"]', imageUrl);
                        setContent('meta[name="twitter:image"]', imageUrl);
                    }
                },
                promiseWithTimeout: (promise, ms = 3000) => {
                    return new Promise((resolve, reject) => {
                        const timeoutId = setTimeout(() => {
                            reject(new Error("TIMEOUT"));
                        }, ms);
                        promise.then((res) => {
                            clearTimeout(timeoutId);
                            resolve(res);
                        }).catch((err) => {
                            clearTimeout(timeoutId);
                            reject(err);
                        });
                    });
                },
                blurCanvasRegion: (ctx, x, y, w, h, radius, srcW, srcH) => {
                    const dx = Math.max(0, Math.floor(x));
                    const dy = Math.max(0, Math.floor(y));
                    const dw = Math.min(srcW, Math.ceil(x + w)) - dx;
                    const dh = Math.min(srcH, Math.ceil(y + h)) - dy;
                    if (dw <= 0 || dh <= 0) return;
                    const pad = Math.ceil(radius * 2) + 2;
                    const sx = Math.max(0, dx - pad);
                    const sy = Math.max(0, dy - pad);
                    const sw = Math.min(srcW, dx + dw + pad) - sx;
                    const sh = Math.min(srcH, dy + dh + pad) - sy;
                    if (sw <= 0 || sh <= 0) return;
                    const tmp = document.createElement('canvas');
                    tmp.width = sw;
                    tmp.height = sh;
                    const tctx = tmp.getContext('2d');
                    tctx.drawImage(ctx.canvas, sx, sy, sw, sh, 0, 0, sw, sh);
                    if (typeof StackBlur !== 'undefined') {
                        StackBlur.canvasRGBA(tmp, 0, 0, sw, sh, radius);
                    } else {
                        const alt = document.createElement('canvas');
                        alt.width = sw;
                        alt.height = sh;
                        const actx = alt.getContext('2d');
                        actx.filter = 'blur(' + radius + 'px)';
                        actx.drawImage(tmp, 0, 0);
                        tctx.clearRect(0, 0, sw, sh);
                        tctx.drawImage(alt, 0, 0);
                    }
                    ctx.drawImage(tmp, dx - sx, dy - sy, dw, dh, dx, dy, dw, dh);
                },
                applySmartSharpen: (ctx, width, height, amount = 0.20, threshold = 3.5) => {
                    if (!ctx || width <= 2 || height <= 2) return;
                    const imgData = ctx.getImageData(0, 0, width, height);
                    const src = imgData.data;
                    const output = ctx.createImageData(width, height);
                    const dst = output.data;
                    dst.set(src);
                    const a = amount;
                    const w = width;
                    const h = height;
                    for (let y = 1; y < h - 1; y++) {
                        const prevRow = (y - 1) * w;
                        const curRow = y * w;
                        const nextRow = (y + 1) * w;
                        for (let x = 1; x < w - 1; x++) {
                            const idx = (curRow + x) << 2;
                            const up = (prevRow + x) << 2;
                            const down = (nextRow + x) << 2;
                            const left = (curRow + x - 1) << 2;
                            const right = (curRow + x + 1) << 2;

                            for (let c = 0; c < 3; c++) {
                                const centerVal = src[idx + c];
                                const neighborAvg = (src[up + c] + src[down + c] + src[left + c] + src[right + c]) * 0.25;
                                const diff = centerVal - neighborAvg;
                                // Edge-aware coring: chỉ làm nét các đường viền/chi tiết rõ ràng (|diff| > threshold),
                                // không khuếch đại hạt nhiễu cảm biến ở vùng phẳng (bầu trời, mặt sơn xe) để tránh phình dung lượng WebP
                                if (Math.abs(diff) > threshold) {
                                    const sharpened = centerVal + diff * (4 * a);
                                    dst[idx + c] = sharpened < 0 ? 0 : (sharpened > 255 ? 255 : Math.round(sharpened));
                                }
                            }
                        }
                    }
                    ctx.putImageData(output, 0, 0);
                },
                watermark: (file, username, pos = { x: 0.5, y: 0.5, color: 'white' }, filters = 'none', options = { embedBlind: false }) => {
                    return new Promise((resolve, reject) => {
                        const img = new Image();
                        const url = URL.createObjectURL(file);
                        img.onload = async () => {
                            try {
                                const canvas = document.createElement('canvas');
                                const ctx = canvas.getContext('2d');
                                let width = img.width;
                                let height = img.height;
                                const maxDim = 1920;
                                if (width > maxDim || height > maxDim) {
                                    if (width > height) { height = Math.round(height * (maxDim / width)); width = maxDim; }
                                    else { width = Math.round(width * (maxDim / height)); height = maxDim; }
                                }
                                canvas.width = width;
                                canvas.height = height;
                                ctx.imageSmoothingEnabled = true;
                                ctx.imageSmoothingQuality = 'high';
                                ctx.filter = filters;
                                ctx.drawImage(img, 0, 0, width, height);
                                ctx.filter = 'none';

                                const denoiseStrength = (options && typeof options.denoise === 'number') ? options.denoise : (app.upload ? (app.upload.currentDenoise || 0) : 0);
                                if (denoiseStrength > 0 && app.denoise && app.denoise.processCanvas) {
                                    app.denoise.processCanvas(canvas, denoiseStrength);
                                }

                                // Khôi phục độ sắc nét vi mô bị giảm sau khi thu nhỏ kích thước (Downsampling Blur)
                                if (app.utils.applySmartSharpen && !options.skipSharpen) {
                                    const sharpenAmount = (options && typeof options.sharpenAmount === 'number') ? options.sharpenAmount : 0.20;
                                    if (sharpenAmount > 0) {
                                        app.utils.applySmartSharpen(ctx, width, height, sharpenAmount);
                                    }
                                }
                                const imgEl = document.getElementById('preview-img');
                                const blurPanels = document.querySelectorAll('.blur-panel');
                                if (imgEl && blurPanels.length > 0) {
                                    const imgRect = imgEl.getBoundingClientRect();
                                    blurPanels.forEach(panel => {
                                        const panelRect = panel.getBoundingClientRect();
                                        const relX = (panelRect.left - imgRect.left) / imgRect.width;
                                        const relY = (panelRect.top - imgRect.top) / imgRect.height;
                                        const relW = panelRect.width / imgRect.width;
                                        const relH = panelRect.height / imgRect.height;
                                        const blurX = Math.floor(width * relX);
                                        const blurY = Math.floor(height * relY);
                                        const blurW = Math.ceil(width * relW);
                                        const blurH = Math.ceil(height * relH);
                                        if (blurW > 0 && blurH > 0) {
                                            const panelBlurRadius = Math.max(15, Math.floor(width * 0.015));
                                            app.utils.blurCanvasRegion(ctx, blurX, blurY, blurW, blurH, panelBlurRadius, width, height);
                                        }
                                    });
                                }
                                const isRetro = (app.utils && app.utils.isRetroWatermarkEnabled) ? app.utils.isRetroWatermarkEnabled(pos) : false;
                                const barScale = isRetro ? 1.0 : ((pos && typeof pos.barScale === 'number') ? pos.barScale : 1.0);
                                const barHeight = isRetro ? (height * 0.08) : (height * 0.0576 * barScale);
                                const barY = height - barHeight;
                                const fontSize = barHeight * 0.4;
                                const scale = isRetro ? 1.0 : ((pos && typeof pos.scale === 'number') ? pos.scale : 1.0);
                                const wmFontSize = isRetro ? (fontSize * 3) : (height * 0.096 * scale);
                                const rotate = isRetro ? 0 : ((pos && typeof pos.rotate === 'number') ? pos.rotate : 0);
                                const fontFace = '"Montserrat", sans-serif';
                                try {
                                    if (document.fonts && document.fonts.load) {
                                        await Promise.all([
                                            document.fonts.load(`italic 900 ${fontSize}px "Montserrat"`),
                                            document.fonts.load(`italic 700 ${fontSize * 0.8}px "Montserrat"`),
                                            document.fonts.load(`900 ${fontSize}px "Montserrat"`),
                                            document.fonts.load(`400 ${fontSize}px "Montserrat"`),
                                            document.fonts.load(`700 ${fontSize}px "Montserrat"`),
                                            document.fonts.load(`700 ${wmFontSize}px "Montserrat"`)
                                        ]);
                                    }
                                } catch (e) {
                                    console.warn("Font preloading error:", e);
                                }
                                await document.fonts.ready;
                                if (isRetro) {
                                    ctx.fillStyle = "black";
                                    ctx.fillRect(0, height - barHeight, width, barHeight);
                                    ctx.fillStyle = "white";
                                    ctx.font = `900 ${fontSize}px ${fontFace}`;
                                    ctx.textBaseline = 'middle';
                                    ctx.textAlign = 'left';
                                    ctx.fillText("VNBUSARCHIVE", barHeight / 2, height - barHeight / 2);
                                    ctx.font = `400 ${fontSize}px ${fontFace}`;
                                    const rightText = `Bản quyền bởi ${username}`;
                                    const rightWidth = ctx.measureText(rightText).width;
                                    ctx.fillText(rightText, width - rightWidth - (barHeight / 2), height - barHeight / 2);
                                } else {
                                    const safeBarY = Math.floor(barY);
                                    const safeBarHeight = Math.ceil(barHeight);
                                    const tempCanvas = document.createElement('canvas');
                                    tempCanvas.width = width;
                                    tempCanvas.height = safeBarHeight;
                                    const tempCtx = tempCanvas.getContext('2d');
                                    tempCtx.drawImage(ctx.canvas, 0, safeBarY, width, safeBarHeight, 0, 0, width, safeBarHeight);
                                    const blurRadius = Math.max(5, Math.floor(width * 0.005));
                                    StackBlur.canvasRGBA(tempCanvas, 0, 0, width, safeBarHeight, blurRadius);
                                    ctx.drawImage(tempCanvas, 0, safeBarY);
                                    ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
                                    ctx.fillRect(0, safeBarY, width, safeBarHeight);
                                    ctx.fillStyle = "white";
                                    ctx.textBaseline = 'alphabetic';
                                    ctx.textAlign = 'left';
                                    const textY = height - barHeight / 2 + (fontSize * 0.35);
                                    ctx.font = `italic 900 ${fontSize}px ${fontFace}`;
                                    ctx.fillText("VNBUSARCHIVE", barHeight / 2, textY);
                                    const vnbusWidth = ctx.measureText("VNBUSARCHIVE").width;
                                    ctx.font = `italic 700 ${fontSize * 0.8}px ${fontFace}`;
                                    ctx.fillText(".io.vn", (barHeight / 2) + vnbusWidth, textY);
                                    ctx.textAlign = 'right';
                                    ctx.textBaseline = 'alphabetic'; 
                                    ctx.font = `700 ${fontSize}px ${fontFace}`;
                                    const rightText = `Bản quyền bởi ${username}`;
                                    ctx.fillText(rightText, width - (barHeight / 2), textY);
                                }
                                const currentMode = pos.mode || (app.wmState && app.wmState.mode) || (typeof localStorage !== 'undefined' && localStorage.getItem('vnbus_wm_mode')) || 'basic';
                                if (isRetro || currentMode !== 'standard') {
                                    ctx.save();
                                    ctx.globalAlpha = 0.5;
                                    ctx.fillStyle = pos.color === 'black' ? "black" : "white";
                                    ctx.font = `700 ${wmFontSize}px ${fontFace}`;
                                    ctx.textAlign = 'center';
                                    ctx.textBaseline = 'middle';
                                    const text = `© ${username}`;
                                    const textMetrics = ctx.measureText(text);
                                    const textW = textMetrics.width;
                                    const textH = wmFontSize * 1.5;
                                    const rad = Math.abs((rotate || 0) * Math.PI / 180);
                                    const cos = Math.abs(Math.cos(rad));
                                    const sin = Math.abs(Math.sin(rad));
                                    const wHalf = (textW * cos + textH * sin) / 2;
                                    const hHalf = (textW * sin + textH * cos) / 2;
                                    let posX = width * (pos.x !== undefined ? pos.x : 0.5);
                                    let posY = height * (pos.y !== undefined ? pos.y : 0.5);
                                    let minX = wHalf;
                                    let maxX = width - wHalf;
                                    if (minX > maxX) {
                                        minX = width / 2;
                                        maxX = width / 2;
                                    }

                                    let minY = hHalf;
                                    let maxY = height - barHeight - hHalf;
                                    if (minY > maxY) {
                                        minY = (height - barHeight) / 2;
                                        maxY = (height - barHeight) / 2;
                                    }

                                    posX = Math.max(minX, Math.min(posX, maxX));
                                    posY = Math.max(minY, Math.min(posY, maxY));
                                    ctx.translate(posX, posY);
                                    if (rotate) {
                                        ctx.rotate((rotate * Math.PI) / 180);
                                    }
                                    ctx.fillText(text, 0, 0);
                                    ctx.restore();
                                }
                                 const isBlind = !isRetro && options.embedBlind && ((currentMode === 'advanced') || (app.upload && app.upload.isBlindWatermarkEnabled));
                                 if (isBlind) {
                                     try {
                                         const hiddenText = `VNBUSARCHIVE/${username}/`;
                                         await app.utils.embedBlindWatermarkOpenCV(canvas, hiddenText);
                                     } catch (bwErr) {
                                         reject(bwErr);
                                         return;
                                     }
                                 }
                                 try {
                                     if (options.returnCanvas) {
                                         resolve(canvas);
                                         return;
                                     }
                                     // Xuất PNG lossless: bản trung gian này sẽ được decode lại
                                     // và chỉ encode WebP duy nhất 1 lần trong compressToSizeLoop
                                     const blob = await app.utils.canvasToBlobUniversal(canvas, 'image/png');
                                     if (blob) resolve(blob);
                                     else reject(new Error("Canvas failed to blob"));
                                 } catch (errBlob) {
                                     reject(errBlob);
                                 }
                             } catch (e) {
                                 reject(e);
                             } finally {
                                 URL.revokeObjectURL(url);
                             }
                         };
                         img.onerror = (e) => {
                             URL.revokeObjectURL(url);
                             reject(new Error("Không thể tải ảnh."));
                         };
                         img.src = url;
                     });
                 },
                 isRetroWatermarkEventActive: () => {
                     const now = new Date();
                     const vn = new Date(now.getTime() + (now.getTimezoneOffset() + 420) * 60000);
                     const m = vn.getMonth() + 1;
                     const d = vn.getDate();
                     return (m === 12 && d >= 28) || (m === 1 && d <= 30);
                 },
                 isRetroWatermarkAvailable: () => {
                     return !!(app.beta && app.beta.has && app.beta.has('retro_watermark') && app.utils.isRetroWatermarkEventActive());
                 },
                 isRetroWatermarkEnabled: (pos) => {
                     if (!app.utils.isRetroWatermarkAvailable()) return false;
                     if (pos && typeof pos.retro === 'boolean') return pos.retro;
                     try {
                         return typeof localStorage !== 'undefined' && localStorage.getItem('vnbus_wm_retro') === '1';
                     } catch (e) {
                         return false;
                     }
                 },
                 embedBlindWatermarkOpenCV: async (canvas, hiddenText) => {
                     const width = canvas.width;
                     const height = canvas.height;
                     if (!width || !height || width < 64 || height < 64) {
                         throw new Error("BLIND_WM_ERROR:Kích thước ảnh quá nhỏ để gắn Blind Watermark.");
                     }
                     const ctx = canvas.getContext('2d');
                     const imgData = ctx.getImageData(0, 0, width, height);
                     const data = imgData.data;
                     const T = new Float32Array(64);
                     const Tt = new Float32Array(64);
                     const alpha0 = 1.0 / Math.sqrt(2.0);
                     for (let u = 0; u < 8; u++) {
                         const alpha = (u === 0) ? alpha0 : 1.0;
                         for (let x = 0; x < 8; x++) {
                             const val = 0.5 * alpha * Math.cos(((2 * x + 1) * u * Math.PI) / 16.0);
                             T[u * 8 + x] = val;
                             Tt[x * 8 + u] = val;
                         }
                     }
                     const gridW = 90;
                     const gridH = 60;
                     const wmCanvas = document.createElement('canvas');
                     wmCanvas.width = gridW;
                     wmCanvas.height = gridH;
                     const wmCtx = wmCanvas.getContext('2d');
                     wmCtx.fillStyle = '#000000';
                     wmCtx.fillRect(0, 0, gridW, gridH);
                     wmCtx.fillStyle = '#ffffff';
                     wmCtx.textAlign = 'center';
                     wmCtx.textBaseline = 'middle';
                     const parts = hiddenText.split('/').filter(Boolean);
                     const line1 = "VNBUS";
                     let line2 = parts[0] ? parts[0].replace(/VNBUS/i, '') : "ARCHIVE";
                     if (!line2) line2 = "ARCHIVE";
                     const line3 = parts[1] ? `© ${parts[1]}` : "© VNBUS";
                     wmCtx.font = `900 15px "Montserrat", -apple-system, sans-serif`;
                     wmCtx.fillText(line1, gridW / 2, gridH * 0.22);
                     let fontSize2 = 13;
                     wmCtx.font = `900 ${fontSize2}px "Montserrat", -apple-system, sans-serif`;
                     const m2 = wmCtx.measureText(line2);
                     if (m2 && m2.width > gridW * 0.9) {
                         fontSize2 = Math.max(9, Math.floor(fontSize2 * ((gridW * 0.9) / m2.width)));
                     }
                     wmCtx.font = `900 ${fontSize2}px "Montserrat", -apple-system, sans-serif`;
                     wmCtx.fillText(line2, gridW / 2, gridH * 0.50);
                     let fontSize3 = 12;
                     wmCtx.font = `900 ${fontSize3}px "Montserrat", -apple-system, sans-serif`;
                     const m3 = wmCtx.measureText(line3);
                     if (m3 && m3.width > gridW * 0.9) {
                         fontSize3 = Math.max(8, Math.floor(fontSize3 * ((gridW * 0.9) / m3.width)));
                     }
                     wmCtx.font = `900 ${fontSize3}px "Montserrat", -apple-system, sans-serif`;
                     wmCtx.fillText(line3, gridW / 2, gridH * 0.78);
                     const wmImgData = wmCtx.getImageData(0, 0, gridW, gridH).data;
                     const wmGrays = new Float32Array(gridW * gridH);
                     for (let i = 0; i < gridW * gridH; i++) {
                         wmGrays[i] = (wmImgData[i * 4] - 128.0) / 128.0;
                     }
                     const blocksX = Math.floor(width / 8);
                     const blocksY = Math.floor(height / 8);
                     const block = new Float32Array(64);
                     const temp = new Float32Array(64);
                     const dct = new Float32Array(64);
                     for (let by = 0; by < blocksY; by++) {
                         for (let bx = 0; bx < blocksX; bx++) {
                             const gx = bx % gridW;
                             const gy = by % gridH;
                             let targetDiff = 0;
                             if (wmGrays[gy * gridW + gx] <= -0.9) {
                                 targetDiff = -1.5;
                             } else {
                                 targetDiff = -1.5 + (wmGrays[gy * gridW + gx] + 1.0) * 12.0; 
                             }
                             for (let y = 0; y < 8; y++) {
                                 const py = (by * 8 + y) * width;
                                 for (let x = 0; x < 8; x++) {
                                     const idx = (py + (bx * 8 + x)) * 4;
                                     const r = data[idx];
                                     const g = data[idx + 1];
                                     const b = data[idx + 2];
                                     const Y = 0.299 * r + 0.587 * g + 0.114 * b - 128.0;
                                     block[y * 8 + x] = Y;
                                 }
                             }
                             for (let row = 0; row < 8; row++) {
                                 for (let col = 0; col < 8; col++) {
                                     let sum = 0.0;
                                     for (let k = 0; k < 8; k++) {
                                         sum += T[row * 8 + k] * block[k * 8 + col];
                                     }
                                     temp[row * 8 + col] = sum;
                                 }
                             }
                             for (let row = 0; row < 8; row++) {
                                 for (let col = 0; col < 8; col++) {
                                     let sum = 0.0;
                                     for (let k = 0; k < 8; k++) {
                                         sum += temp[row * 8 + k] * Tt[k * 8 + col];
                                     }
                                     dct[row * 8 + col] = sum;
                                 }
                             }
                             const freqPairs = [
                                 [3, 2, 2, 3],
                                 [4, 2, 2, 4],
                                 [4, 3, 3, 4]
                             ];
                             for (let p = 0; p < freqPairs.length; p++) {
                                 const [r1, c1Idx, r2, c2Idx] = freqPairs[p];
                                 let c1 = dct[r1 * 8 + c1Idx];
                                 let c2 = dct[r2 * 8 + c2Idx];
                                 const avg = (c1 + c2) / 2.0;
                                 if (targetDiff > 0) {
                                     if (c1 - c2 < targetDiff) {
                                         dct[r1 * 8 + c1Idx] = avg + (targetDiff + 1.2) / 2.0;
                                         dct[r2 * 8 + c2Idx] = avg - (targetDiff + 1.2) / 2.0;
                                     }
                                 } else {
                                     if (c1 - c2 > targetDiff) {
                                         dct[r1 * 8 + c1Idx] = avg + (targetDiff - 1.2) / 2.0;
                                         dct[r2 * 8 + c2Idx] = avg - (targetDiff - 1.2) / 2.0;
                                     }
                                 }
                             }
                             for (let row = 0; row < 8; row++) {
                                 for (let col = 0; col < 8; col++) {
                                     let sum = 0.0;
                                     for (let k = 0; k < 8; k++) {
                                         sum += Tt[row * 8 + k] * dct[k * 8 + col];
                                     }
                                     temp[row * 8 + col] = sum;
                                 }
                             }
                             for (let row = 0; row < 8; row++) {
                                 for (let col = 0; col < 8; col++) {
                                     let sum = 0.0;
                                     for (let k = 0; k < 8; k++) {
                                         sum += temp[row * 8 + k] * T[k * 8 + col];
                                     }
                                     block[row * 8 + col] = sum;
                                 }
                             }
                             for (let y = 0; y < 8; y++) {
                                 const py = (by * 8 + y) * width;
                                 for (let x = 0; x < 8; x++) {
                                     const idx = (py + (bx * 8 + x)) * 4;
                                     const r = data[idx];
                                     const g = data[idx + 1];
                                     const b = data[idx + 2];
                                     const oldY = 0.299 * r + 0.587 * g + 0.114 * b - 128.0;
                                     const newY = block[y * 8 + x];
                                     const diff = Math.min(3.8, Math.max(-3.8, newY - oldY));
                                     data[idx] = Math.min(255, Math.max(0, Math.round(r + diff)));
                                     data[idx + 1] = Math.min(255, Math.max(0, Math.round(g + diff)));
                                     data[idx + 2] = Math.min(255, Math.max(0, Math.round(b + diff)));
                                 }
                             }
                         }
                     }
                     ctx.putImageData(imgData, 0, 0);
                 },
                handleLike: async () => {
                    if (!app.user) return app.auth.check();
                    if (!app.currentPhoto) return;
                    if (app.currentPhoto.status === 'denied') return;
                    const photoId = app.currentPhoto.id;
                    const likeBtn = document.getElementById('btn-like');
                    const likeCountEl = document.getElementById('stat-likes');
                    let currentCount = parseInt(likeCountEl.innerText) || 0;
                    const isLiked = likeBtn.classList.contains('bg-gray-400');
                    if (isLiked) {
                        likeBtn.classList.replace('bg-gray-400', 'bg-black');
                        likeBtn.innerHTML = '<i class="fa-regular fa-thumbs-up"></i> Thích ảnh này';
                        likeCountEl.innerText = Math.max(0, currentCount - 1);
                        const zBtn = document.getElementById('zoom-btn-like');
                        if(zBtn) {
                            zBtn.className = "flex items-center justify-center gap-1.5 text-foreground bg-transparent hover:bg-black hover:text-white px-3 py-2 md:px-4 md:py-2.5 rounded-lg font-bold text-[11px] md:text-sm transition-colors whitespace-nowrap";
                            zBtn.innerHTML = '<i class="fa-regular fa-thumbs-up text-sm md:text-base"></i> <span class="hidden md:inline">Thích</span>';
                        }
                        const { error } = await window.sb.from('photo_likes').delete().eq('photo_id', photoId).eq('user_id', app.user.id);
                        if (error) {
                            likeBtn.classList.replace('bg-black', 'bg-gray-400');
                            likeBtn.innerHTML = '<i class="fa-solid fa-check"></i> Đã thích';
                            likeCountEl.innerText = currentCount;
                            if(zBtn) {
                                zBtn.className = "flex items-center justify-center gap-1.5 bg-black text-white px-3 py-2 md:px-4 md:py-2.5 rounded-lg font-bold text-[11px] md:text-sm transition-colors whitespace-nowrap";
                                zBtn.innerHTML = '<i class="fa-solid fa-check text-sm md:text-base"></i> <span class="hidden md:inline">Đã thích</span>';
                            }
                            app.ui.showAlert("Lỗi khi bỏ thích: " + error.message);
                        }
                    } else {
                        likeBtn.classList.replace('bg-black', 'bg-gray-400');
                        likeBtn.innerHTML = '<i class="fa-solid fa-check"></i> Đã thích';
                        likeCountEl.innerText = currentCount + 1;
                        const zBtn = document.getElementById('zoom-btn-like');
                        if(zBtn) {
                            zBtn.className = "flex items-center justify-center gap-1.5 bg-black text-white px-3 py-2 md:px-4 md:py-2.5 rounded-lg font-bold text-[11px] md:text-sm transition-colors whitespace-nowrap";
                            zBtn.innerHTML = '<i class="fa-solid fa-check text-sm md:text-base"></i> <span class="hidden md:inline">Đã thích</span>';
                        }
                        const { error } = await window.sb.from('photo_likes').insert({ photo_id: photoId, user_id: app.user.id });
                        if (error) {
                            if (error.code !== '23505') {
                                likeBtn.classList.replace('bg-gray-400', 'bg-black');
                                likeBtn.innerHTML = '<i class="fa-regular fa-thumbs-up"></i> Thích ảnh này';
                                likeCountEl.innerText = currentCount;
                                if(zBtn) {
                                    zBtn.className = "flex items-center justify-center gap-1.5 text-foreground bg-transparent hover:bg-black hover:text-white px-3 py-2 md:px-4 md:py-2.5 rounded-lg font-bold text-[11px] md:text-sm transition-colors whitespace-nowrap";
                                    zBtn.innerHTML = '<i class="fa-regular fa-thumbs-up text-sm md:text-base"></i> <span class="hidden md:inline">Thích</span>';
                                }
                                app.ui.showAlert("Lỗi khi thích: " + error.message);
                            }
                        }
                    }
                },
                reverseGeocode: async (lat, lng) => {
                    try {
                        // Dùng Photon (Komoot) - cùng nguồn search với bản đồ, thay Nominatim để tránh bị block IP
                        const res = await fetch(`https://photon.komoot.io/reverse?lat=${lat}&lon=${lng}`);
                        const data = await res.json();
                        const p = data && data.features && data.features[0] && data.features[0].properties;
                        if (!p) return "Vị trí không xác định";
                        const road = p.street || (p.type === 'street' ? p.name : '');
                        const suburb = p.district || p.suburb || p.quarter || p.locality || '';
                        const city = p.city || p.town || p.village || p.county || p.state || '';
                        const rawProv = p.state || p.city || p.county || '';
                        const matchedProv = app.utils.matchProvinceName(rawProv);
                        if (matchedProv && app.upload && app.upload.selectProvince) {
                            app.upload.selectProvince(matchedProv);
                        }
                        return [...new Set([road, suburb, city].filter(Boolean))].join(', ');
                    } catch (e) { return "Vị trí không xác định"; }
                },
                geocodeAddress: async (locationText) => {
                    if (!locationText || locationText.length < 3) return;
                    try {
                        const res = await fetch(`https://photon.komoot.io/api/?q=${encodeURIComponent(locationText + ' vietnam')}&limit=1`);
                        const data = await res.json();
                        const hit = data && data.features && data.features[0];
                        if (hit && hit.geometry && hit.geometry.coordinates) {
                            const lon = parseFloat(hit.geometry.coordinates[0]);
                            const lat = parseFloat(hit.geometry.coordinates[1]);
                            const coords = [lat, lon];
                            app.uploadMap.setView(coords, 15);
                            if (app.uploadMarker) app.uploadMap.removeLayer(app.uploadMarker);
                            app.uploadMarker = L.marker(coords, {
                                icon: L.icon({
                                    iconUrl: '/media/vnba.png',
                                    iconSize: [64, 36],
                                    iconAnchor: [32, 18],
                                    popupAnchor: [0, -18]
                                })
                            }).addTo(app.uploadMap);
                        }
                    } catch (e) { }
                },
                showDetailMap: async (locationText) => {
                    const mapEl = document.getElementById('detail-map');
                    mapEl.style.display = 'block';
                    mapEl.style.pointerEvents = 'none';
                    await app.utils.ensureLeaflet(false);
                    if (!app.detailMap) {
                        app.detailMap = L.map('detail-map').setView([10.762622, 106.660172], 13);
                        L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}.png', {
                            attribution: '&copy; <a href="https://carto.com/">CARTO</a> &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                        }).addTo(app.detailMap);
                    }
                    try {
                        const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(locationText + ', Việt Nam')}&limit=1`);
                        const data = await res.json();
                        if (data && data.length > 0) {
                            const { lat, lon } = data[0];
                            const coords = [parseFloat(lat), parseFloat(lon)];
                            app.detailMap.setView(coords, 15);
                            if (app.detailMarker) app.detailMap.removeLayer(app.detailMarker);
                            app.detailMarker = L.marker(coords, {
                                icon: L.icon({
                                    iconUrl: '/media/vnba.png',
                                    iconSize: [64, 36],
                                    iconAnchor: [32, 18],
                                    popupAnchor: [0, -18]
                                })
                            }).addTo(app.detailMap);
                            setTimeout(() => app.detailMap.invalidateSize(), 200);
                        } else {
                            mapEl.style.display = 'none';
                        }
                    } catch (e) { mapEl.style.display = 'none'; }
                },
                
                // THUẬT TOÁN SẮP XẾP ĐỘ PHÙ HỢP
                sortMatchesByRelevance: (items, query, extractTextFn = null) => {
                    if (!query) return items;
                    const q = query.toLowerCase().trim();
                    const safeRegex = new RegExp(`(?:^|\\s|-|_)${q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?:\\s|-|_|$)`, 'i');
                    return items.sort((a, b) => {
                        const textA = (extractTextFn ? extractTextFn(a) : a).toLowerCase();
                        const textB = (extractTextFn ? extractTextFn(b) : b).toLowerCase();
                        if (textA === q && textB !== q) return -1;
                        if (textB === q && textA !== q) return 1;
                        const startsA = textA.startsWith(q);
                        const startsB = textB.startsWith(q);
                        if (startsA && !startsB) return -1;
                        if (startsB && !startsA) return 1;
                        const wordA = safeRegex.test(textA);
                        const wordB = safeRegex.test(textB);
                        if (wordA && !wordB) return -1;
                        if (wordB && !wordA) return 1;
                        if (textA.length !== textB.length) return textA.length - textB.length;
                        return textA.localeCompare(textB, 'vi');
                    });
                },
                
                triggerRouteSuggestion: async (inputId, suggestionId, query) => {
                    // Đã loại bỏ hoàn toàn gợi ý tuyến cũ, hệ thống hiện dùng Popup Selector (app.route.openSelector)
                    const box = document.getElementById(suggestionId);
                    if (box) {
                        box.classList.remove('active');
                        box.innerHTML = '';
                        box.style.display = 'none';
                    }
                    return;
                },
                triggerSuggestion: async (inputId, suggestionId, query, field = 'model') => {
                    const box = document.getElementById(suggestionId);
                    const inputEl = document.getElementById(inputId);
                    if (inputEl && inputEl.readOnly) {
                        if (box) box.style.display = 'none';
                        return;
                    }
                    if (inputId === 'up-model' && app.upload && app.upload.checkModelPreview) {
                        app.upload.checkModelPreview(query);
                    }
                    if (app.suggestionTimeouts[inputId]) clearTimeout(app.suggestionTimeouts[inputId]);
                    let currentType = '';
                    if (inputId.startsWith('up-')) currentType = document.getElementById('up-type')?.value || '';
                    else if (inputId.startsWith('info-')) currentType = document.getElementById('info-type')?.value || '';
                    else if (inputId.startsWith('adm-p-')) currentType = document.getElementById(`adm-p-type-${inputId.split('-').pop()}`)?.value || '';
                    else if (inputId.startsWith('req-') && !inputId.startsWith('req-v-')) currentType = document.getElementById(`req-type-${inputId.split('-').pop()}`)?.value || '';
                    else if (app.currentVehicle) currentType = app.currentVehicle.type || '';
                    let routeVal = '';
                    let plateVal = '';
                    if (field === 'model') {
                        let routeInputId = inputId.replace('model', 'route');
                        let plateInputId = inputId.replace('model', 'plate');
                        if (inputId.includes('req-v-model')) {
                            routeInputId = inputId.replace('req-v-model', 'req-route');
                            plateInputId = inputId.replace('req-v-model', 'req-plate');
                        }
                        const routeEl = document.getElementById(routeInputId);
                        if (routeEl) routeVal = routeEl.value.trim();
                        const plateEl = document.getElementById(plateInputId);
                        if (plateEl) plateVal = plateEl.value.trim();
                    }
                    const specialRoutes = ['Dừng hoạt động', 'Ngoài giờ hoạt động', 'Chưa hoạt động', 'Xe hợp đồng / Đưa đón', 'Hợp đồng / Đưa đón', 'Hợp đồng'];
                    const isSpecialRoute = specialRoutes.includes(routeVal);
                    if (query.length < 1 && !(field === 'model' && routeVal.length > 0 && !isSpecialRoute)) {
                        box.classList.remove('active');
                        return;
                    }
                    if (app.suggestionControllers && app.suggestionControllers[inputId]) {
                        app.suggestionControllers[inputId].abort();
                    }
                    const controller = new AbortController();
                    if (!app.suggestionControllers) app.suggestionControllers = {};
                    app.suggestionControllers[inputId] = controller;
                    const table = field === 'operator' ? 'photos' : 'vehicles';
                    const selectField = field === 'operator' ? 'operator' : field;
                    const searchWords = query.trim().split(/\s+/).filter(w => w.length > 0);
                    try {
                        let data, error;
                        if (query.length < 1 && field === 'model' && routeVal.length > 0 && !isSpecialRoute) {
                            let sbQuery = window.sb.from('photos')
                                .select('vehicles!inner(model)')
                                .eq('route_no', routeVal)
                                .eq('status', 'approved'); 
                            if (currentType) {
                                sbQuery = sbQuery.eq('type', currentType);
                            }
                            if (plateVal && plateVal.length >= 2) {
                                const prefix = plateVal.substring(0, 2);
                                if (!isNaN(prefix)) {
                                    const relatedPrefixes = app.utils.getRelatedPrefixes(prefix);
                                    if (relatedPrefixes && relatedPrefixes.length > 0) {
                                        const prefixOrCond = relatedPrefixes.map(p => `license_plate.ilike.${p}%`).join(',');
                                        sbQuery = sbQuery.or(prefixOrCond);
                                    }
                                }
                            }
                            sbQuery = app.preference.applyFilter(sbQuery); 
                            const res = await sbQuery.limit(100).abortSignal(controller.signal);
                            error = res.error;
                            if (res.data) {
                                data = res.data
                                    .map(item => ({ [selectField]: item.vehicles?.model }))
                                    .filter(item => item[selectField]);
                            }
                        } else {
                            let selectStr = selectField;
                            if (table === 'vehicles') {
                                selectStr = `${selectField}, photos!inner(status${(app.preference.current !== 'both' || currentType) ? ', type' : ''})`;
                            }
                            let sbQuery = window.sb.from(table).select(selectStr);
                            if (table === 'photos') {
                                sbQuery = sbQuery.eq('status', 'approved');
                            } else if (table === 'vehicles') {
                                sbQuery = sbQuery.eq('photos.status', 'approved');
                            }
                            if (currentType) {
                                if (table === 'photos') {
                                    sbQuery = sbQuery.eq('type', currentType);
                                } else if (table === 'vehicles') {
                                    sbQuery = sbQuery.eq('photos.type', currentType);
                                }
                            }
                            searchWords.forEach(word => {
                                sbQuery = sbQuery.ilike(selectField, `%${word}%`);
                            });
                            sbQuery = app.preference.applyFilter(sbQuery, table);
                            const res = await sbQuery.limit(15).abortSignal(controller.signal);
                            data = res.data;
                            error = res.error;
                        }
                        if (error) { if (error.code === 20 || error.name === 'AbortError') return; throw error; }
                        if (data && data.length > 0) {
                            const uniqueVals = [...new Set(data.map(item => item[selectField]).filter(Boolean))];
                            
                            // GỌI HÀM SẮP XẾP
                            if (query.length > 0) app.utils.sortMatchesByRelevance(uniqueVals, query);

                            if (uniqueVals.length > 0) {
                                box.innerHTML = uniqueVals.map(v => {
                                    const safeHTML = app.utils.cleanText(v);
                                    const safeJS = v.replace(/'/g, "\\'").replace(/"/g, '&quot;');
                                    let displayHTML = safeHTML;
                                    if (searchWords.length > 0) {
                                        const escapedWords = searchWords.map(w => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
                                        const regex = new RegExp(`(${escapedWords})`, 'gi');
                                        displayHTML = safeHTML.replace(regex, '<strong class="font-semibold">$1</strong>');
                                    }
                                    const labelHtml = (query.length < 1 && field === 'model' && routeVal.length > 0)
                                        ? `<span class="text-[9px] text-blue-600 bg-blue-50 px-1.5 py-0.5 rounded ml-2 font-bold whitespace-nowrap border border-blue-100">Dùng ở Tuyến ${app.utils.cleanText(routeVal)}</span>`
                                        : '';
                                     return `<div class="suggestion-item flex justify-between items-start gap-2" onmousedown="event.preventDefault(); const inp = document.getElementById('${inputId}'); inp.value = '${safeJS}'; document.getElementById('${suggestionId}').classList.remove('active'); inp.dispatchEvent(new Event('input')); inp.dispatchEvent(new Event('change'));">
                                                <span class="break-words whitespace-normal leading-snug">${displayHTML}</span>
                                                ${labelHtml}
                                            </div>`;
                                }).join('');
                                box.classList.add('active');
                            } else { box.classList.remove('active'); }
                        } else { box.classList.remove('active'); }
                    } catch (e) {
                        if (e.name !== 'AbortError' && e.message !== 'The user aborted a request.') console.log("Suggestion error:", e.message);
                    }
                },
                loadAnnouncements: () => {
                    app.newsboard.init();
                },
                _topUploadersPromise: null,
                _topUploadersFetchedAt: 0,
                fetchTopUploaders: async (force = false) => {
                    const now = Date.now();
                    if (!force && app.topUploaders && Object.keys(app.topUploaders).length > 0 && (now - app.utils._topUploadersFetchedAt < 300000)) {
                        return;
                    }
                    if (!force) {
                        try {
                            const cached = JSON.parse(sessionStorage.getItem('vnba_top3_cache') || 'null');
                            if (cached && cached.ts && (now - cached.ts < 300000) && cached.top) {
                                app.topUploaders = cached.top;
                                app.topUploadersCounts = cached.counts || {};
                                app.utils._topUploadersFetchedAt = cached.ts;
                                return;
                            }
                        } catch {}
                    }
                    if (app.utils._topUploadersPromise) return app.utils._topUploadersPromise;
                    app.utils._topUploadersPromise = (async () => {
                        try {
                            const { data, error } = await window.sb.rpc('get_top_uploaders');
                            if (error || !Array.isArray(data)) return;
                            const top = {};
                            const counts = {};
                            data.forEach((row, idx) => {
                                if (!row || !row.uploader_id) return;
                                counts[row.uploader_id] = Number(row.photo_count) || 0;
                                if (idx < 3) top[row.uploader_id] = idx + 1;
                            });
                            app.topUploaders = top;
                            app.topUploadersCounts = counts;
                            app.utils._topUploadersFetchedAt = Date.now();
                            try { sessionStorage.setItem('vnba_top3_cache', JSON.stringify({ ts: app.utils._topUploadersFetchedAt, top, counts })); } catch {}
                        } catch (e) {
                            console.warn('Lỗi tải Top:', e?.message || e);
                        } finally {
                            app.utils._topUploadersPromise = null;
                        }
                    })();
                    return app.utils._topUploadersPromise;
                },
                formatProfileDisplay: (profile) => {
                    if (!profile) return { username: 'Ẩn danh', avatar: DEFAULT_AVATAR, isBanned: false, id: '', linkId: '' };
                    let banInfo = null;
                    if (profile.ban_status) {
                        try { banInfo = typeof profile.ban_status === 'string' ? JSON.parse(profile.ban_status) : profile.ban_status; } catch(e){}
                    }
                    const isBanned = banInfo && (banInfo.banned === true || banInfo.banned === 'true');
                    const username = isBanned ? 'Người dùng bị cấm' : (profile.username || 'Ẩn danh');
                    const avatar = isBanned ? DEFAULT_AVATAR : (profile.avatar_url ? app.utils.getProxiedUrl(profile.avatar_url.replace(/"/g, ''), 'avatar.jpg', 'avatar') : DEFAULT_AVATAR);
                    return { username, avatar, isBanned, id: profile.id || '', linkId: profile.id || profile.username || '' };
                },
                getBadgesHTML: (userId, role, subroles = [], enableClick = false, meta = null) => {
                    let html = '';
                    const circleStyle = `padding: 0; width: 15px; height: 15px; border-radius: 50%; justify-content: center; align-items: center;${enableClick ? ' cursor: pointer;' : ''}`;
                    if (subroles && Array.isArray(subroles)) {
                        const vvccRole = subroles.find(s => s === 'vvcc' || s.startsWith('vvcc|'));
                        if (vvccRole) {
                            const link = vvccRole.includes('|') ? vvccRole.split('|')[1] : null;
                            const innerHtml = `<i class="fa-solid fa-check text-[9px]" style="line-height: 15px; display: block;"></i>`;
                            const styleStr = `background-color: black; color: white; ${circleStyle}`;
                            if (enableClick) {
                                html += `<span class="badge-shiny badge-vvcc" style="${styleStr}" onclick="app.ui.showVerifiedPopup('vvcc', '${link ? app.utils.escapeHtml(link) : ''}')" title="Verified Content Creator">${innerHtml}</span>`;
                            } else {
                                html += `<span class="badge-shiny badge-vvcc" style="${styleStr}" title="Verified Content Creator">${innerHtml}</span>`;
                            }
                        }
                        if (subroles.includes('dev')) {
                            const innerHtml = `<i class="fa-solid fa-code text-[9px]" style="line-height: 15px; display: block;"></i>`;
                            const styleStr = `background-color: black; color: white; ${circleStyle}`;
                            if (enableClick) {
                                html += `<span class="badge-shiny badge-dev" style="${styleStr}" onclick="app.ui.showVerifiedPopup('dev', '')" title="VNBUSARCHIVE Code Contributor">${innerHtml}</span>`;
                            } else {
                                html += `<span class="badge-shiny badge-dev" style="${styleStr}" title="VNBUSARCHIVE Code Contributor">${innerHtml}</span>`;
                            }
                        }
                    }

                    if (meta && typeof meta === 'object') {
                        const repScore = Number(meta.reputation_score);
                        if (Number.isFinite(repScore) && repScore >= 450) {
                            const innerHtml = `<i class="fa-solid fa-star text-[8px]" style="line-height: 15px; display: block;"></i>`;
                            const styleStr = `background-color: #0d9488; color: white; ${circleStyle}`;
                            if (enableClick) {
                                html += `<span class="badge-shiny badge-trusted" style="${styleStr}" onclick="app.ui.showVerifiedPopup('trusted', '')" title="Tín nhiệm">${innerHtml}</span>`;
                            } else {
                                html += `<span class="badge-shiny badge-trusted" style="${styleStr}" title="Tín nhiệm">${innerHtml}</span>`;
                            }
                        }
                        if (meta.created_at) {
                            const createdMs = new Date(meta.created_at).getTime();
                            const ageMs = Date.now() - createdMs;
                            if (!Number.isNaN(createdMs) && ageMs >= 0 && ageMs < 30 * 24 * 60 * 60 * 1000) {
                                const innerHtml = `<i class="fa-solid fa-seedling text-[9px]" style="line-height: 15px; display: block;"></i>`;
                                const styleStr = `background-color: #16a34a; color: white; ${circleStyle}`;
                                if (enableClick) {
                                    html += `<span class="badge-shiny badge-newbie" style="${styleStr}" onclick="app.ui.showVerifiedPopup('newbie', '')" title="Mầm non">${innerHtml}</span>`;
                                } else {
                                    html += `<span class="badge-shiny badge-newbie" style="${styleStr}" title="Mầm non">${innerHtml}</span>`;
                                }
                            }
                        }
                    }
                    
                    if (role === 'admin' || role === 'manager') {
                        const badgeClass = role === 'manager' ? 'badge-manager' : 'badge-admin';
                        const badgeText = role === 'manager' ? 'Quản lý' : 'Kiểm duyệt';
                        const badgeTitle = role === 'manager' ? 'Quản lý hệ thống' : 'Kiểm duyệt viên';
                        html += `<span class="badge-shiny ${badgeClass}" title="${badgeTitle}"><i class="fa-solid fa-shield-halved mr-1 text-[10px]"></i> ${badgeText}</span>`;
                    }
                     if (userId && app.topUploaders[userId]) {
                         const rank = app.topUploaders[userId];
                         if (rank === 1) html += `<span class="badge-shiny badge-top1" title="Top 1 Uploader"><i class="fa-solid fa-crown mr-1 text-[10px]"></i> Top 1</span>`;
                         else if (rank === 2) html += `<span class="badge-shiny badge-top2" title="Top 2 Uploader"><i class="fa-solid fa-medal mr-1 text-[10px]"></i> Top 2</span>`;
                         else if (rank === 3) html += `<span class="badge-shiny badge-top3" title="Top 3 Uploader"><i class="fa-solid fa-award mr-1 text-[10px]"></i> Top 3</span>`;
                     }
                     return html;
                 },
                 getLast7AM_UTC7: () => {
                     const now = new Date();
                     const utc = now.getTime() + (now.getTimezoneOffset() * 60000);
                     const vnTime = new Date(utc + (3600000 * 7));
                     let target = new Date(vnTime);
                     target.setHours(7, 0, 0, 0);
                     if (vnTime.getTime() < target.getTime()) {
                         target.setDate(target.getDate() - 1);
                     }
                     const targetUTC = new Date(target.getTime() - (3600000 * 7));
                     return targetUTC.toISOString();
                 }
             },

    isRealtimeConnected: true,

    setRealtimeStatus: (isConnected) => {
      app.isRealtimeConnected = true; return;
      const banner = document.getElementById('admin-realtime-warning');
      const adminContent = document.getElementById('admin-content');
      if (!isConnected) {
          if (banner) banner.classList.remove('hidden');
          if (adminContent) {
              adminContent.style.pointerEvents = 'none';
              adminContent.style.opacity = '0.55';
              adminContent.querySelectorAll('button, input, select, textarea').forEach(el => {
                  el.disabled = true;
              });
          }
      } else {
          if (banner) banner.classList.add('hidden');
          if (adminContent) {
              adminContent.style.pointerEvents = 'auto';
              adminContent.style.opacity = '1';
              if (app.currentViewMode === 'admin' && app.admin && typeof app.admin.loadTab === 'function') {
                  app.admin.loadTab(app.adminTab || 'quality');
              }
          }
      }
  },

    handleRoute: () => {
                app.loadingBar.start(); 
                app.utils.cleanupState();
                if (app.utils && app.utils.updateCanonical) app.utils.updateCanonical();
                const rawPath = window.location.pathname || '/';
                const path = (rawPath.length > 1 && rawPath.endsWith('/')) ? rawPath.replace(/\/+$/, '') : rawPath;
                const searchParams = new URLSearchParams(window.location.search);
                app.currentPathForScroll = rawPath + window.location.search;
                
                const isHbdsHost = window.location.hostname.toLowerCase() === 'hbds-map.vnbusarchive.io.vn';
                if ((isHbdsHost && (path === '/' || path === '/index.html')) || path === '/hbds-map') {
                    document.title = 'HBDS Map | VNBUSARCHIVE';
                    app.views.switch('hbds-map-view', false);
                    app.chunks.ensure('hbds_map').then(() => {
                        if (app.hbdsMap && typeof app.hbdsMap.init === 'function') app.hbdsMap.init();
                    });
                } else if (path === '/exhibition') {
                    if (!app.beta || !app.beta.has('exhibition_view')) {
                        app.utils.navigate('/');
                        return;
                    }
                    document.title = 'Triển lãm | VNBUSARCHIVE';
                    app.chunks.ensure('exhibition').then(() => {
                        app.views.switch('exhibition', false);
                        if (app.exhibition && typeof app.exhibition.load === 'function') app.exhibition.load();
                    });
                } else if (path === '/' || path === '/index.html') {
                    app.views.switch('home', false);
                    app.views.loadHome();
                } else if (path === '/login') {
                    if (searchParams.get('qr')) {
                        const qrClient = searchParams.get('client') || '';
                        app.views.switch('home', false);
                        setTimeout(() => app.qrLogin.initClient(searchParams.get('qr'), qrClient), 500);
                    } else if (app.user) {
                        app.utils.navigate('/');
                    } else {
                        document.title = 'Xác thực | VNBUSARCHIVE';
                        app.views.switch('auth', false);
                    }
                } else if (path === '/auth') {
                    document.title = 'Xác thực | VNBUSARCHIVE';
                    const isRecovery = window.location.hash.includes('type=recovery') || app.auth.mode === 'recovery';
                    if (app.user && !isRecovery) app.utils.navigate('/');
                    else app.views.switch('auth', false);
                } else if (path === '/setting' || path === '/settings') {
                    app.views.loadAccount();
                    setTimeout(() => {
                        app.settings.open();
                        const tab = searchParams.get('tab') || searchParams.get('caigido');
                        if (tab) {
                            app.settings.jumpTo(tab, 'account');
                        }
                    }, 400);
                } else if (path === '/profile/route' || /^\/profile\/route\/\d{4}$/.test(path)) {
                    const yMatch = path.match(/^\/profile\/route\/(\d{4})$/);
                    const targetY = yMatch ? parseInt(yMatch[1], 10) : null;
                    app.chunks.ensure('route_recap').then(() => {
                        if (app.routeRecap && typeof app.routeRecap.openPage === 'function') {
                            app.routeRecap.openPage(targetY);
                        } else {
                            app.views.loadAccount();
                        }
                    }).catch(() => app.views.loadAccount());
                } else if (path === '/profile/comments') {
                    app.comments.openDashboard();
                } else if (path === '/profile') {
                    app.views.loadAccount();
                } else if (path.startsWith('/user/')) {
                    const username = decodeURIComponent(path.split('/')[2]);
                    if (username) {
                        app.views.loadAccount(username);
                    } else app.views.loadHome();
                } else if (path === '/upload') {
                    document.title = 'Đăng tải ảnh | VNBUSARCHIVE';
                    app.views.switch('upload', false);
                } else if (path === '/mobile-upload') {
                    document.title = 'Tải ảnh từ thiết bị | VNBUSARCHIVE';
                    app.views.switch('mobile-upload', false);
                } else if (path === '/map') {
                    document.title = 'Bản đồ | VNBUSARCHIVE';
                    app.views.switch('map', false);
                    app.chunks.ensure('map').then(() => {
                        if (app.map && typeof app.map.init === 'function') app.map.init();
                    });
                } else if (path === '/admin') {
                    document.title = 'Quản trị hệ thống | VNBUSARCHIVE';
                    app.views.switch('admin', false);
                    app.chunks.ensure('admin').then(() => {
                        if (app.admin && typeof app.admin.refreshCounts === 'function') app.admin.refreshCounts();
                        if (app.admin && typeof app.admin.loadTab === 'function') app.admin.loadTab(app.adminTab);
                    });
                } else if (path === '/admin/poster') {
                    if (app.beta && typeof app.beta.has === 'function' && app.beta.has('poster_studio')) {
                        document.title = 'Poster Studio | VNBUSARCHIVE';
                        app.views.switch('poster-studio-view', false);
                        app.chunks.ensure('poster_studio').then(() => {
                            if (app.posterStudio && typeof app.posterStudio.mount === 'function') app.posterStudio.mount();
                        });
                    } else {
                        app.utils.navigate('/admin');
                    }
                } else if (path === '/developer') {
                    if (!app.beta || !app.beta.has('public_api_keys')) {
                        app.utils.navigate('/');
                        return;
                    }
                    document.title = 'API Dashboard | VNBUSARCHIVE';
                    app.views.switch('developer-view', false);
                    if (app.apiKeys && typeof app.apiKeys.loadDashboard === 'function') {
                        app.apiKeys.loadDashboard();
                    }
                } else if (path === '/support-us') {
                    document.title = 'Ủng hộ chúng tôi | VNBUSARCHIVE';
                    app.views.switch('support-us', false);
                    if (app.donate && typeof app.donate.init === 'function') {
                        app.donate.init();
                    }
                } else if (path === '/contact') {
                    app.views.loadContact();
                } else if (path === '/leaderboard') {
                    document.title = 'Bảng xếp hạng đóng góp | VNBUSARCHIVE';
                    app.views.switch('leaderboard', false);
                    app.leaderboard.load();
                } else if (path === '/tos' || path === '/ar' || path === '/cr' || path === '/intro' || path === '/api-docs') {
                    app.help.loadPolicy(path.substring(1));
                } else if (path === '/help' || path === '/help/') {
                    app.help.loadList();
                } else if (path.startsWith('/help/')) {
                    const id = path.split('/')[2];
                    if (id) app.help.loadDetail(id);
                    else app.help.loadList();
                } else if (path.startsWith('/photo/')) {
                    const id = path.split('/')[2];
                    if (id) {
                        app.views.loadDetail(id);
                    }
                } else if (path.startsWith('/vehicle/')) {
                    const plate = decodeURIComponent(path.split('/')[2]);
                    if (plate) {
                        app.views.loadVehiclePage(plate);
                    } else app.views.loadHome();
                } else if (path.startsWith('/operator/')) {
                    const operatorName = decodeURIComponent(path.substring('/operator/'.length));
                    if (operatorName) {
                        app.views.loadOperatorPage(operatorName);
                    } else app.views.loadHome();
                } else if (path.startsWith('/model/')) {
                    const modelName = decodeURIComponent(path.substring('/model/'.length));
                    if (modelName) {
                        app.model.loadModelPage(modelName);
                    } else app.views.loadHome();
                } else if (path.startsWith('/route/')) {
                    const segments = path.split('/');
                    if (segments.length === 4) {
                        const province = decodeURIComponent(segments[2]);
                        const routeNo = decodeURIComponent(segments[3]);
                        app.route.loadRoutePage(province, routeNo);
                    } else if (segments.length === 3) {
                        const routeNo = decodeURIComponent(segments[2]);
                        app.route.loadRoutePage('', routeNo);
                    } else app.views.loadHome();

                } else if (path === '/search') {
                    document.title = 'Tìm kiếm | VNBUSARCHIVE';
                    const q = searchParams.get('q');
                    let filter = searchParams.get('filter') || 'all';
                    if (filter === 'absolute_route') filter = 'route'; 
                    app.search.setFilter(filter, false);
                    if (filter === 'route') {
                        app.search.syncExactUI(searchParams.get('prefix') || '');
                    }
                    const fParams = searchParams.getAll('f');
                    if (fParams && fParams.length > 0) {
                        app.search.advancedFilters = fParams.map(fp => {
                            const parts = decodeURIComponent(fp).split(':');
                            if (parts.length === 3) {
                                const fMap = app.search.FIELD_CONFIGS || {};
                                const fieldCfg = fMap[parts[0]] || { label: parts[0] };
                                const opMap = { 'eq': '= Bằng', 'neq': '≠ Khác', 'ilike': 'Chứa', 'not_ilike': 'Không chứa', 'gt': '> Sau', 'gte': '≥ Từ', 'lt': '< Trước', 'lte': '≤ Đến' };
                                let valDisplay = parts[2];
                                if (parts[0] === 'type') valDisplay = parts[2] === 'bus' ? 'Xe Buýt' : 'Xe Khách';
                                else if (parts[0] === 'taken_at' && /^\d{4}-\d{2}-\d{2}$/.test(parts[2])) {
                                    valDisplay = parts[2].split('-').reverse().join('/');
                                }
                                return {
                                    id: Date.now().toString() + Math.random().toString(36).substring(2, 5),
                                    field: parts[0],
                                    fieldLabel: fieldCfg.label || parts[0],
                                    op: parts[1],
                                    opLabel: opMap[parts[1]] || parts[1],
                                    value: parts[2],
                                    displayVal: valDisplay
                                };
                            }
                            return null;
                        }).filter(Boolean);
                    } else if (filter !== 'advanced') {
                        app.search.advancedFilters = [];
                    }
                    const hasAdvanced = filter === 'advanced' || (fParams && fParams.length > 0) || (app.search.advancedFilters && app.search.advancedFilters.length > 0);
                    if (q !== null || hasAdvanced || searchParams.has('q')) {
                        app.lastSearchUrl = window.location.pathname + window.location.search;
                        const decodedQ = q ? decodeURIComponent(q) : '';
                        const headerInp = document.getElementById('search-input');
                        const pageInp = document.getElementById('page-search-input');
                        if (headerInp) headerInp.value = decodedQ;
                        if (pageInp) pageInp.value = decodedQ;
                        app.views.switch('search', false);
                        app.currentViewMode = 'search';
                        if (typeof app.search.renderAdvancedFilterChips === 'function') {
                            app.search.renderAdvancedFilterChips();
                        }
                        app.handleSearch(false, 'page-search-input');
                    } else {
                        app.views.switch('search', false);
                        const headerInp = document.getElementById('search-input');
                        const pageInp = document.getElementById('page-search-input');
                        if (headerInp) headerInp.value = '';
                        if (pageInp) pageInp.value = '';
                        app.currentViewMode = 'search';
                        app.lastSearchQuery = null;
                        document.title = 'Tìm kiếm | VNBUSARCHIVE';
                        if (app.search && typeof app.search.renderPopularVehicles === 'function') {
                            app.search.renderPopularVehicles();
                        }
                        window.scrollTo(0, 0);
                        setTimeout(() => {
                            const pInp = document.getElementById('page-search-input');
                            if (pInp) pInp.focus({ preventScroll: true });
                        }, 200);
                    }
                } else {
                    if (app.beta && typeof app.beta.has === 'function' && app.beta.has('page_404')) {
                        document.title = '404 · Không tìm thấy trang | VNBUSARCHIVE';
                        app.views.switch('not-found-view', false);
                        const mascotHost = document.getElementById('not-found-mascot');
                        if (mascotHost && app.mascot && typeof app.mascot.emptyStateSvg === 'function') {
                            mascotHost.innerHTML = app.mascot.emptyStateSvg();
                        }
                        window.scrollTo(0, 0);
                    } else {
                        app.views.switch('home', false);
                        app.views.loadHome();
                    }
                }
                app.utils.updateBreadcrumbs();
                setTimeout(() => {
                    app.loadingBar.finish();
                }, 150);
            },

    previousPath: '/',

    rawFile: null,

    wmState: { 
        x: 0.5, 
        y: 0.5, 
        color: 'white', 
        scale: 1.0, 
        rotate: 0,
        barScale: (typeof localStorage !== 'undefined' && localStorage.getItem('vnbus_wm_bar_scale') !== null) ? (parseInt(localStorage.getItem('vnbus_wm_bar_scale'), 10) / 100) : 1.0,
        mode: (typeof localStorage !== 'undefined' && localStorage.getItem('vnbus_wm_mode')) || 'basic' 
    },

    vehicleLocked: false,

    currentPlate: null,

    currentPhoto: null,

    currentVehicle: null,

    adminTab: 'photos',

    loadedCount: 0,

    uploadMap: null,

    uploadMarker: null,

    detailMap: null,

    detailMarker: null,

    currentExif: { camera: 'N/A', params: 'N/A', software: '' },

    searchTimeout: null,

    currentFilter: 'all',

    alertCallback: null,

    alertCancelCallback: null,

    isReinitializing: false,

    draggableInitialized: false,

    suggestionTimeouts: {},

    suggestionControllers: {},

    currentSearchResults: [],

    currentSearchCards: [],

    loadedSearchCardsCount: 0,

    PROFILE_PAGE_SIZE: 12,

    profilePage: 1,

    likedPage: 1,

    currentProfileId: null,

    _isOwnProfile: false,

    reinitializeComponents: async () => {
                if (app.isReinitializing) return;
                app.isReinitializing = true;
                try {
                    if (app.uploadMap) {
                        setTimeout(() => app.uploadMap.invalidateSize(), 100);
                    }
                    if (app.detailMap) {
                        setTimeout(() => app.detailMap.invalidateSize(), 100);
                    }
                    if (document.getElementById('upload').classList.contains('active')) {
                        app.upload.initDraggable();
                    }
                    if (document.getElementById('admin').classList.contains('active')) {
                        app.admin.loadTab(app.adminTab);
                    }
                    if (app.suggestionTimeouts) {
                        Object.keys(app.suggestionTimeouts).forEach(key => clearTimeout(app.suggestionTimeouts[key]));
                    }
                    app.suggestionTimeouts = {};
                    if (app.suggestionControllers) {
                        Object.keys(app.suggestionControllers).forEach(key => {
                            if (app.suggestionControllers[key]) {
                                app.suggestionControllers[key].abort();
                            }
                        });
                    }
                    app.suggestionControllers = {};
                } catch (e) {
                    console.warn('Re-init warning:', e);
                } finally {
                    app.isReinitializing = false;
                }
            },

    searchRedirect: (query, filterType = 'all', prefix = '', advancedFilters = []) => {
                let url = `/search?q=${encodeURIComponent(query)}&filter=${filterType}`;
                if (prefix) url += `&prefix=${encodeURIComponent(prefix)}`;
                if (advancedFilters && advancedFilters.length > 0) {
                    advancedFilters.forEach(f => {
                        url += `&f=${encodeURIComponent(`${f.field}:${f.op}:${f.value}`)}`;
                    });
                }
                app.utils.navigate(url);
            },

    openCustomRolePrompt: (hasCustomRole = false) => {
                    const modal = document.getElementById('custom-role-modal');
                    const content = document.getElementById('custom-role-content');
                    const okBtn = document.getElementById('cr-ok-btn');
                    const deleteBtn = document.getElementById('cr-delete-btn');
                    if (deleteBtn) {
                        deleteBtn.classList.toggle('hidden', !hasCustomRole);
                    }
                    const nameInput = document.getElementById('cr-name-input');
                    const colorInput = document.getElementById('cr-color-input');
                    if (hasCustomRole && app.customRoleDetails) {
                        if (nameInput) nameInput.value = app.customRoleDetails.name || '';
                        if (colorInput) colorInput.value = app.customRoleDetails.color || '#000000';
                    } else {
                        if (nameInput) nameInput.value = '';
                        if (colorInput) colorInput.value = '#000000';
                    }
                    app.ui.lockScroll();
                    if (deleteBtn) {
                        deleteBtn.onclick = () => {
                            app.ui.showAlert("Bạn có chắc chắn muốn xóa Custom Role này không? Hành động này không thể hoàn tác.", async () => {
                                const originalDelText = deleteBtn.innerHTML;
                                deleteBtn.innerHTML = '<span class="tracker-dots tracker-dots-sm" aria-hidden="true"><span></span><span></span><span></span></span>';
                                deleteBtn.disabled = true;
                                okBtn.disabled = true;
                                try {
                                    const { data: { session } } = await window.sb.auth.getSession();
                                    const token = session?.access_token;
                                    const res = await fetch('/api/discord', {
                                        method: 'POST',
                                        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                                        body: JSON.stringify({ action: 'delete', tier: 2000 })
                                    });
                                    const data = await res.json();
                                    if (!res.ok) throw new Error(data.error || 'Lỗi không xác định');
                                    app.ui.closeCustomRolePrompt();
                                    app.toast.show('success', 'Thành công', data.message || "Đã xóa Role thành công!");
                                    app.settings.loadBadges();
                                } catch (err) {
                                    app.ui.showAlert("Lỗi: " + err.message);
                                } finally {
                                    deleteBtn.innerHTML = originalDelText;
                                    deleteBtn.disabled = false;
                                    okBtn.disabled = false;
                                }
                            }, () => {}, { title: "Xác nhận xóa Role", btnCancelText: "Hủy bỏ", btnOkText: "Xóa" });
                        };
                    }
                    okBtn.onclick = async () => {
                        const name = document.getElementById('cr-name-input').value.trim();
                        const color = document.getElementById('cr-color-input').value.trim();
                        if (!name || name.length < 2) return app.ui.showAlert("Tên Role phải từ 2 ký tự trở lên!");
                        if (!color.match(/^#[0-9A-Fa-f]{6}$/)) return app.ui.showAlert("Mã màu Hex không hợp lệ!");
                        const originalText = okBtn.innerHTML;
                        okBtn.innerHTML = '<span class="tracker-dots tracker-dots-sm" aria-hidden="true"><span></span><span></span><span></span></span>';
                        okBtn.disabled = true;
                        if (deleteBtn) deleteBtn.disabled = true;
                        try {
                            const { data: { session } } = await window.sb.auth.getSession();
                            const token = session?.access_token;
                            const res = await fetch('/api/discord', {
                                method: 'POST',
                                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                                body: JSON.stringify({ action: 'claim', tier: 2000, customName: name, customColor: color })
                            });
                            const data = await res.json();
                            if (!res.ok) throw new Error(data.error || 'Lỗi không xác định');
                            app.ui.closeCustomRolePrompt();
                            app.toast.show('success', 'Thành công', data.message || "Tạo/Sửa Role thành công!");
                            app.settings.loadBadges();
                        } catch (err) {
                            app.ui.showAlert("Lỗi: " + err.message);
                        } finally {
                            okBtn.innerHTML = originalText;
                            okBtn.disabled = false;
                            if (deleteBtn) deleteBtn.disabled = false;
                        }
                    };
                    modal.classList.remove('hidden');
                    content.classList.remove('modal-content-leave');
                    content.classList.add('modal-content-enter');
                },

    handleSearch: async (forceRefresh = false, sourceInputId = null) => {
                const headerInput = document.getElementById('search-input');
                const pageInput = document.getElementById('page-search-input');
                const activeId = sourceInputId || document.activeElement?.id;
                let query = '';
                if (activeId === 'search-input' && headerInput) {
                    query = headerInput.value.trim();
                    if (pageInput) pageInput.value = query;
                } else if (activeId === 'page-search-input' && pageInput) {
                    query = pageInput.value.trim();
                    if (headerInput) headerInput.value = query;
                } else if (pageInput) {
                    query = pageInput.value.trim();
                    if (headerInput) headerInput.value = query;
                } else {
                    query = headerInput ? headerInput.value.trim() : '';
                }
                let autoPrefix = null;
                const provMatch = query.match(/^(.*?)\s*\((.+?)\)$/);
                if (provMatch) {
                    const extractedRoute = provMatch[1].trim();
                    const extractedProvName = provMatch[2].trim();
                    if (app.utils.provinceData && app.utils.provinceData.length) {
                        const prov = app.utils.provinceData.find(p => p.ten.toLowerCase() === extractedProvName.toLowerCase());
                        if (prov && prov.ky_hieu) {
                            autoPrefix = Array.isArray(prov.ky_hieu) ? String(prov.ky_hieu[0]).trim() : String(prov.ky_hieu).split(',')[0].trim();
                            query = extractedRoute;
                            if (headerInput) headerInput.value = query;
                            if (pageInput) pageInput.value = query;
                            app.currentFilter = 'route';
                            app.search.syncExactUI(autoPrefix); 
                        }
                    }
                }
                const clearBtn = document.getElementById('btn-clear-search');
                const pageClearBtn = document.getElementById('btn-page-clear-search');
                const filterType = app.currentFilter;
                const hasProvinceFilter = Boolean(app.search?.currentExactPrefix || app.search?.currentExactProvName);
                const hasAdvancedFilters = filterType === 'advanced' && app.search.advancedFilters && app.search.advancedFilters.length > 0;
                if (!query && !hasProvinceFilter && !hasAdvancedFilters) {
                    if (clearBtn) clearBtn.classList.add('hidden');
                    if (pageClearBtn) pageClearBtn.classList.add('hidden');
                    if (window.location.pathname !== '/') app.utils.navigate('/');
                    return app.views.loadHome();
                } else {
                    const hideClearBtn = !query && !hasProvinceFilter && !hasAdvancedFilters;
                    if (clearBtn) clearBtn.classList.toggle('hidden', hideClearBtn);
                    if (pageClearBtn) pageClearBtn.classList.toggle('hidden', hideClearBtn);
                }
                const currentParams = new URLSearchParams(window.location.search);
                let filterFromUrl = currentParams.get('filter') || 'all';
                if (filterFromUrl === 'absolute_route') filterFromUrl = 'route';
                let prefixToUrl = typeof app.search.currentExactPrefix === 'string' ? app.search.currentExactPrefix : (currentParams.get('prefix') || '');
                if (filterType !== 'route') prefixToUrl = ''; 
                const currentUrlPrefix = currentParams.get('prefix') || '';
                const currentFiltersUrlStr = currentParams.getAll('f').join('|');
                const advancedFiltersStr = (app.search.advancedFilters || []).map(f => `${f.field}:${f.op}:${f.value}`).join('|');
                if (!window.location.pathname.includes('/search') || currentParams.get('q') !== query || filterFromUrl !== filterType || currentUrlPrefix !== prefixToUrl || currentFiltersUrlStr !== advancedFiltersStr) {
                    let url = `/search?q=${encodeURIComponent(query)}&filter=${filterType}`;
                    if (prefixToUrl) url += `&prefix=${encodeURIComponent(prefixToUrl)}`;
                    if (app.search.advancedFilters && app.search.advancedFilters.length > 0) {
                        app.search.advancedFilters.forEach(f => {
                            url += `&f=${encodeURIComponent(`${f.field}:${f.op}:${f.value}`)}`;
                        });
                    }
                    app.utils.navigate(url);
                    return;
                }
                if (app.lastSearchQuery === query && app.lastSearchFilter === filterType && app.lastSearchPrefix === prefixToUrl && app.lastAdvancedFiltersStr === advancedFiltersStr && !forceRefresh) {
                    app.views.switch('search', false);
                    const cachedCardsEl = document.getElementById('search-profile-cards');
                    if (cachedCardsEl && Array.isArray(app.currentSearchCards) && app.currentSearchCards.length > 0) {
                        cachedCardsEl.classList.remove('hidden');
                        const loadMoreCardsEl = document.getElementById('load-more-cards-container');
                        if (loadMoreCardsEl) {
                            loadMoreCardsEl.classList.toggle('hidden', (app.loadedSearchCardsCount || 0) >= app.currentSearchCards.length);
                        }
                    }
                    app.loadingBar.finish();
                    return;
                }
                app.lastSearchQuery = query;
                app.lastSearchFilter = filterType;
                app.lastSearchPrefix = prefixToUrl;
                app.lastAdvancedFiltersStr = advancedFiltersStr;
                const currentSearchToken = Date.now();
                app.searchToken = currentSearchToken;
                if (filterType !== 'advanced') {
                    let recents = JSON.parse(localStorage.getItem('vnbus_recent_searches') || '[]');
                    recents = recents.filter(r => r.query !== query);
                    recents.unshift({ query, filter: filterType, prefix: prefixToUrl });
                    if (recents.length > 5) recents.pop();
                    localStorage.setItem('vnbus_recent_searches', JSON.stringify(recents));
                }
                app.views.switch('search', false);
                app.currentViewMode = 'search';
                document.title = 'Tìm kiếm | VNBUSARCHIVE';
                const profileCardsContainer = document.getElementById('search-profile-cards');
                profileCardsContainer.innerHTML = '';
                profileCardsContainer.classList.add('hidden');
                document.getElementById('load-more-cards-container')?.classList.add('hidden');
                app.currentSearchCards =[];
                app.loadedSearchCardsCount = 0;
                const grid = document.getElementById('search-photo-grid');
                grid.innerHTML = '<div class="col-span-full text-center py-10 text-muted-foreground"><span class="tracker-dots tracker-dots-sm" aria-hidden="true"><span></span><span></span><span></span></span> Đang tìm kiếm...</div>';
                document.getElementById('search-load-more-container')?.classList.add('hidden');
                try {
                    const isIdSearch = query.match(/\/photo\/(\d+)/i) || (filterType === 'all' ? query.match(/^#(\d+)$/) : null);
                    if (isIdSearch) {
                        app.loadingBar.finish();
                        app.utils.navigate(`/photo/${isIdSearch[1]}`);
                        return;
                    }
                    let uploaderCards = [], operatorCards = [], modelCards = [], plateCards = [], routeCards = [];
                    let normalizedQuery = query.toLowerCase().replace(/vin bus/g, 'vinbus').replace(/thanh buoi/g, 'thành bưởi').replace(/phuong trang/g, 'phương trang');
                    const searchWords = normalizedQuery.trim().split(/\s+/).filter(w => w.length > 0);
                    const cardPromises = [];
                    if (filterType === 'uploader' || filterType === 'all') {
                        cardPromises.push((async () => {
                            try {
                                let uQuery = window.sb.from('profiles').select('id, username, avatar_url, role, subroles, ban_status, reputation_score, created_at').filter('ban_status->>banned', 'neq', 'true');
                                searchWords.forEach(w => { uQuery = uQuery.ilike('username', `%${w}%`); });
                                const { data: usersData } = await uQuery.limit(5);
                                if (usersData && usersData.length > 0) {
                                    for (const user of usersData) {
                                        const uDisplay = app.utils.formatProfileDisplay(user);
                                        if (uDisplay.isBanned) continue; 
                                        const { count } = await window.sb.from('photos').select('*', { count: 'exact', head: true }).eq('uploader_id', user.id).eq('status', 'approved');
                                        const avatarSrc = uDisplay.avatar;
                                        const userBadges = app.utils.getBadgesHTML(user.id, user.role, user.subroles, false, user);
                                        uploaderCards.push(`
                                            <div class="bg-card border border-border rounded-md p-4 flex items-center gap-4 cursor-pointer hover:shadow-md transition" onclick="app.views.loadUserProfile('${uDisplay.linkId}')">
                                                <img src="${avatarSrc}" onerror="this.onerror=null;this.src='${DEFAULT_AVATAR}';" class="w-12 h-12 rounded-full object-cover bg-muted shrink-0">
                                                <div class="overflow-hidden">
                                                    <div class="font-bold text-foreground text-sm flex items-center truncate">${uDisplay.username} ${userBadges}</div>
                                                    <div class="text-xs text-muted-foreground">${count || 0} ảnh đã đăng</div>
                                                </div>
                                            </div>
                                        `);
                                    }
                                }
                            } catch (e) { console.error("Lỗi tìm Uploader:", e); }
                        })());
                    }
                    if (filterType === 'operator' || filterType === 'all') {
                        cardPromises.push((async () => {
                            try {
                                let opInfoQuery = window.sb.from('operator_info').select('operator_name, logo_url, description');
                                let opPhotoQuery = window.sb.from('photos').select('operator').eq('status', 'approved');
                                searchWords.forEach(w => { 
                                    opInfoQuery = opInfoQuery.ilike('operator_name', `%${w}%`); 
                                    opPhotoQuery = opPhotoQuery.ilike('operator', `%${w}%`); 
                                });
                                const [infoRes, photoRes] = await Promise.all([
                                    opInfoQuery.limit(10),
                                    opPhotoQuery.limit(50)
                                ]);
                                let uniqueOpsMap = new Map();
                                const opInfoMap = {};
                                if (photoRes.data) {
                                    photoRes.data.forEach(p => {
                                        if (p.operator) {
                                            const key = p.operator.toLowerCase();
                                            if (!uniqueOpsMap.has(key)) {
                                                uniqueOpsMap.set(key, p.operator);
                                            }
                                        }
                                    });
                                }
                                const { data: allOpsForSearch } = await window.sb.from('operator_info').select('parent_operator');
                                const parentMapForSearch = new Map();
                                if (allOpsForSearch) {
                                    allOpsForSearch.forEach(op => {
                                        if (op.parent_operator) {
                                            op.parent_operator.split(';').forEach(p => {
                                                const orig = p.trim();
                                                if (orig) parentMapForSearch.set(app.utils.normOperator(orig).toLowerCase(), orig);
                                            });
                                        }
                                    });
                                }
                                parentMapForSearch.forEach((origName, normKey) => {
                                    const matches = searchWords.every(w => origName.toLowerCase().includes(w));
                                    if (matches) {
                                        const key = origName.toLowerCase();
                                        if (!uniqueOpsMap.has(key)) {
                                            uniqueOpsMap.set(key, origName);
                                        }
                                    }
                                });
                                const finalOps = Array.from(uniqueOpsMap.values()).slice(0, 15);
                                const missingInfos = finalOps.filter(op => !opInfoMap[op.toLowerCase()]);
                                if (missingInfos.length > 0) {
                                    const { data: extraInfos } = await window.sb.from('operator_info').select('operator_name, logo_url, description').in('operator_name', missingInfos);
                                    if (extraInfos) {
                                        extraInfos.forEach(info => { opInfoMap[info.operator_name.toLowerCase()] = info; });
                                    }
                                }
                                for (const op of finalOps) {
                                    const info = opInfoMap[op.toLowerCase()] || {};
                                    const logo = info.logo_url ? app.utils.escapeAttr(info.logo_url.includes('wsrv.nl') ? info.logo_url : 'https://wsrv.nl/?url=' + encodeURIComponent(info.logo_url)) : '';
                                    const iconHtml = logo 
                                        ? `<img src="${logo}" class="w-12 h-12 object-contain shrink-0 rounded-lg border border-border" onerror="this.outerHTML='<div class=&quot;w-12 h-12 rounded-full bg-muted text-foreground flex items-center justify-center font-bold text-xl shrink-0 border border-border&quot;><i class=&quot;fa-solid fa-building&quot;></i></div>';">` 
                                        : `<div class="w-12 h-12 rounded-full bg-muted text-foreground flex items-center justify-center font-bold text-xl shrink-0 border border-border"><i class="fa-solid fa-building"></i></div>`;
                                    operatorCards.push(`
                                        <div class="bg-card border border-border rounded-md p-4 flex items-center gap-4 cursor-pointer hover:shadow-md transition" onclick="app.views.loadOperatorPage('${app.utils.escapeAttr(op)}')">
                                            ${iconHtml}
                                            <div class="overflow-hidden min-w-0 flex-1 flex flex-col justify-center">
                                                <div class="font-bold text-foreground text-sm truncate leading-tight">${app.utils.cleanText(op)}</div>
                                                <div class="text-[10px] text-muted-foreground mt-1 font-bold">Đơn vị vận hành</div>
                                            </div>
                                        </div>
                                    `);
                                }
                            } catch (e) { console.error("Lỗi tìm Đơn vị:", e); }
                        })());
                    }
                    if (filterType === 'model' || filterType === 'all') {
                        cardPromises.push((async () => {
                            try {
                                let mdlInfoQuery = window.sb.from('model_info').select('model_name, logo_url, description');
                                let mdlVehicleQuery = window.sb.from('vehicles').select('model, photos!inner(status)').eq('photos.status', 'approved');
                                searchWords.forEach(w => { 
                                    mdlInfoQuery = mdlInfoQuery.ilike('model_name', `%${w}%`); 
                                    mdlVehicleQuery = mdlVehicleQuery.ilike('model', `%${w}%`); 
                                });
                                const [infoRes, vehicleRes] = await Promise.all([
                                    mdlInfoQuery.limit(10),
                                    mdlVehicleQuery.limit(50)
                                ]);
                                let uniqueModelsMap = new Map();
                                const mdlInfoMap = {};
                                if (infoRes.data) {
                                    infoRes.data.forEach(info => {
                                        if (info.model_name) {
                                            const key = info.model_name.toLowerCase();
                                            mdlInfoMap[key] = info;
                                        }
                                    });
                                }
                                if (vehicleRes.data) {
                                    vehicleRes.data.forEach(v => {
                                        if (v.model) {
                                            const key = v.model.toLowerCase();
                                            if (!uniqueModelsMap.has(key)) {
                                                const matchedName = mdlInfoMap[key] ? mdlInfoMap[key].model_name : v.model;
                                                uniqueModelsMap.set(key, matchedName);
                                            }
                                        }
                                    });
                                }
                                const finalModels = Array.from(uniqueModelsMap.values()).slice(0, 15);
                                const missingInfos = finalModels.filter(m => !mdlInfoMap[m.toLowerCase()]);
                                if (missingInfos.length > 0) {
                                    const { data: extraInfos } = await window.sb.from('model_info').select('model_name, logo_url, description').in('model_name', missingInfos);
                                    if (extraInfos) {
                                        extraInfos.forEach(info => { mdlInfoMap[info.model_name.toLowerCase()] = info; });
                                    }
                                }
                                for (const m of finalModels) {
                                    const info = mdlInfoMap[m.toLowerCase()] || {};
                                    let logo = info.logo_url ? app.utils.escapeAttr(info.logo_url.includes('wsrv.nl') ? info.logo_url : 'https://wsrv.nl/?url=' + encodeURIComponent(info.logo_url)) : '';
                                    if (!logo) {
                                        const brandName = m.split(' ')[0];
                                        const { data: brandLogoData } = await window.sb.from('model_info')
                                            .select('logo_url')
                                            .ilike('model_name', `${brandName}%`)
                                            .not('logo_url', 'is', null)
                                            .limit(1)
                                            .maybeSingle();
                                        if (brandLogoData && brandLogoData.logo_url) {
                                            logo = app.utils.escapeAttr(brandLogoData.logo_url.includes('wsrv.nl') ? brandLogoData.logo_url : 'https://wsrv.nl/?url=' + encodeURIComponent(brandLogoData.logo_url));
                                        }
                                    }
                                    const iconHtml = logo 
                                        ? `<img src="${logo}" class="w-12 h-12 object-contain shrink-0 rounded-lg border border-border" onerror="this.outerHTML='<div class=&quot;w-12 h-12 rounded-full bg-muted text-foreground flex items-center justify-center font-bold text-xl shrink-0 border border-border&quot;><i class=&quot;fa-solid fa-layer-group&quot;></i></div>';">` 
                                        : `<div class="w-12 h-12 rounded-full bg-muted text-foreground flex items-center justify-center font-bold text-xl shrink-0 border border-border"><i class="fa-solid fa-layer-group"></i></div>`;
                                    modelCards.push(`
                                        <div class="bg-card border border-border rounded-md p-4 flex items-center gap-4 cursor-pointer hover:shadow-md transition" onclick="app.model.loadModelPage('${app.utils.escapeAttr(m)}')">
                                            ${iconHtml}
                                            <div class="overflow-hidden min-w-0 flex-1 flex flex-col justify-center">
                                                <div class="font-bold text-foreground text-sm truncate leading-tight">${app.utils.cleanText(m)}</div>
                                                <div class="text-[10px] text-muted-foreground mt-1 font-bold">Dòng xe</div>
                                            </div>
                                        </div>
                                    `);
                                }
                            } catch (e) { console.error("Lỗi tìm Dòng xe:", e); }
                        })());
                    }
                                                                                                                        if (filterType === 'route' || filterType === 'all') {
                        cardPromises.push((async () => {
                            try {
                                let rQuery = window.sb.from('photos').select('route_no, type, license_plate, borrowed_route').eq('status', 'approved');
                                searchWords.forEach(w => { rQuery = rQuery.ilike('route_no', `%${w}%`); });
                                const { data: rData } = await rQuery.limit(50);
                                if (rData) {
                                    let uniqueRoutesMap = new Map();
                                    const specialRoutes = ['Dừng hoạt động', 'Ngoài giờ hoạt động', 'Chưa hoạt động', 'Hợp đồng', 'Xe hợp đồng / Đưa đón'];
                                    rData.forEach(p => {
                                        if (p.type === 'coach') return;
                                        if (p.route_no && p.route_no !== 'Khác' && p.route_no !== 'Không rõ' && !specialRoutes.includes(p.route_no)) {
                                            let prov = '';
                                            if (p.type !== 'coach') {
                                                if (p.borrowed_route) {
                                                    const parts = p.borrowed_route.split(' - ');
                                                    if (parts.length > 1) prov = parts.slice(1).join(' - ').trim();
                                                }
                                                if (!prov && p.license_plate) {
                                                    prov = app.utils.getProvinceFromPlate ? app.utils.getProvinceFromPlate(p.license_plate) : '';
                                                    if (prov === 'Không xác định' || prov === 'Biển tạm' || prov.includes('quân đội') || prov === 'Buýt sân bay') prov = '';
                                                }
                                            }
                                            const routeNameDB = prov ? `${p.route_no} - ${prov}` : p.route_no;
                                            const key = routeNameDB.toLowerCase();
                                            if (!uniqueRoutesMap.has(key)) {
                                                uniqueRoutesMap.set(key, { r: p.route_no, p: prov, dbName: routeNameDB });
                                            }
                                        }
                                    });
                                    let allRoutes = Array.from(uniqueRoutesMap.values());
                                    const activeProvFilter = app.search?.currentExactProvName;
                                    if (activeProvFilter) {
                                        allRoutes = allRoutes.filter(r => r.p && r.p.toLowerCase().includes(activeProvFilter.toLowerCase()));
                                    } else {
                                        // if no province filter, only show routes that have a province (block coach/invalid)
                                        allRoutes = allRoutes.filter(r => r.p && r.p.trim() !== '');
                                    }
                                    const finalRoutes = allRoutes.slice(0, 15);
                                    let shortPaths = {};
                                    if (finalRoutes.length > 0) {
                                        const dbNames = finalRoutes.map(i => i.dbName);
                                        const { data: rtInfo } = await window.sb.from('route_info').select('route_name, short_path, metadata').in('route_name', dbNames);
                                        if (rtInfo) rtInfo.forEach(rt => { shortPaths[rt.route_name.toLowerCase()] = { short: rt.short_path, meta: rt.metadata }; });
                                    }
                                    for (const info of finalRoutes) {
                                        let displayR = app.utils.cleanText(info.r) + (info.p ? ` (${info.p})` : '');
                                        let rtData = shortPaths[info.dbName.toLowerCase()] || {};
                                        let sp = rtData.short;
                                        let metadata = rtData.meta;
                                        if (sp) displayR += ` (${app.utils.cleanText(sp)})`;
                                        
                                        let iconHtml = '<i class="fa-solid fa-route"></i>';
                                        let iconClass = "w-12 h-12 rounded-full bg-muted border border-border text-foreground flex items-center justify-center font-bold text-xl shrink-0";
                                        
                                        const builtIcon = await app.utils.buildRouteIcon(info.r, metadata && metadata.icon_type, 'w-12 h-12');
                                        if (builtIcon) { iconClass = builtIcon.iconClass; iconHtml = builtIcon.iconHtml; }
                                        
                                        const routeUrl = info.p ? `/route/${encodeURIComponent(info.p)}/${encodeURIComponent(info.r)}` : `/route/${encodeURIComponent(info.r)}`;
                                        routeCards.push(`
                                            <div class="bg-card border border-border rounded-md p-4 flex items-center gap-4 cursor-pointer hover:shadow-md transition" onclick="app.utils.navigate('${routeUrl.replace(/'/g, "\\'")}')">
                                                <div class="${iconClass}">${iconHtml}</div>
                                                <div class="overflow-hidden min-w-0 flex-1">
                                                    <div class="font-bold text-foreground text-sm">${displayR}</div>
                                                    <div class="text-[10px] text-muted-foreground mt-0.5 font-bold">Tuyến xe</div>
                                                </div>
                                            </div>
                                        `);
                                    }
                                }
                            } catch (e) { console.error("Lỗi tìm Tuyến:", e); }
                        })());
                    }
                    if (filterType === 'plate' || filterType === 'model' || filterType === 'all') {
                        cardPromises.push((async () => {
                            try {
                                let selectStr = app.preference.current !== 'both' ? 'license_plate, model, merged_into, photos(type, status)' : 'license_plate, model, merged_into, photos(status)';
                                let vQuery = window.sb.from('vehicles').select(selectStr).limit(15);
                                if (filterType === 'plate') {
                                    searchWords.forEach(w => { vQuery = vQuery.ilike('license_plate', `%${app.utils.normalizePlateQuery(w)}%`); });
                                } else if (filterType === 'model') {
                                    searchWords.forEach(w => { vQuery = vQuery.ilike('model', `%${w}%`); });
                                } else {
                                    searchWords.forEach(w => {
                                        const safeW = w.replace(/"/g, '');
                                        const safeWPlate = app.utils.normalizePlateQuery(safeW);
                                        if (safeWPlate) vQuery = vQuery.or(`license_plate.ilike."%${safeWPlate}%",model.ilike."%${safeW}%",note.ilike."%${safeW}%"`);
                                        else vQuery = vQuery.or(`model.ilike."%${safeW}%",note.ilike."%${safeW}%"`);
                                    });
                                }
                                const { data: vData } = await vQuery;
                                if (vData && vData.length > 0) {
                                    const prefType = app.preference.current;
                                    const candidates = vData.filter(v => {
                                        const photos = v.photos || [];
                                        const hasApproved = photos.some(p => p.status === 'approved' && (prefType === 'both' || p.type === prefType));
                                        return hasApproved;
                                    });
                                    const noPhotoPlates = vData.filter(v => !(v.photos || []).some(p => p.status === 'approved')).map(v => v.license_plate);
                                    let histSet = new Set();
                                    if (noPhotoPlates.length > 0) {
                                        const { data: hRows } = await window.sb.from('vehicle_history').select('license_plate').in('license_plate', noPhotoPlates);
                                        if (hRows) hRows.forEach(r => histSet.add(r.license_plate));
                                    }
                                    const validRaw = vData.filter(v => candidates.includes(v) || histSet.has(v.license_plate));
                                    const mergedTargets = [...new Set(validRaw.map(v => (v.merged_into && v.merged_into !== v.license_plate) ? v.merged_into : null).filter(Boolean))];
                                    const targetMap = {};
                                    if (mergedTargets.length > 0) {
                                        const { data: tData } = await window.sb.from('vehicles').select('license_plate, model').in('license_plate', mergedTargets);
                                        if (tData) tData.forEach(t => { targetMap[t.license_plate] = t; });
                                    }
                                    const seenPlates = new Set();
                                    validRaw.forEach(v => {
                                        const resolvedPlate = (v.merged_into && v.merged_into !== v.license_plate) ? v.merged_into : v.license_plate;
                                        if (seenPlates.has(resolvedPlate)) return;
                                        seenPlates.add(resolvedPlate);
                                        const resolvedVeh = targetMap[resolvedPlate] || v;
                                        const iconClass = (app.preference.current === 'coach') ? 'fa-van-shuttle' : 'fa-bus';
                                        plateCards.push(`
                                            <div class="bg-card border border-border rounded-md p-4 flex items-center gap-4 cursor-pointer hover:shadow-md transition" onclick="app.views.loadVehiclePage('${app.utils.cleanText(resolvedPlate)}')">
                                                <div class="w-12 h-12 rounded-full bg-muted border border-border text-foreground flex items-center justify-center font-bold text-xl shrink-0"><i class="fa-solid ${iconClass}"></i></div>
                                                <div class="overflow-hidden">
                                                    <div class="font-bold text-foreground text-sm truncate">${app.utils.displayPlate(app.utils.cleanText(resolvedPlate))}</div>
                                                    <div class="text-xs text-muted-foreground truncate" title="${app.utils.cleanText(resolvedVeh.model || '')}">${app.utils.cleanText(resolvedVeh.model || 'Chưa rõ Model')}</div>
                                                </div>
                                            </div>
                                        `);
                                    });
                                }
                            } catch (e) { }
                        })());
                    }
                    await Promise.all(cardPromises);
                    if (app.searchToken !== currentSearchToken) return;
                    app.currentSearchCards = [...routeCards, ...operatorCards, ...modelCards, ...plateCards, ...uploaderCards];
                    app.views.loadMoreSearchCards(true);
                    let needsModelJoin = filterType === 'model' || (filterType === 'advanced' && (app.search.advancedFilters || []).some(f => f.field === 'model'));
                    let profileSelect = 'profiles!inner(id, username, role, subroles, ban_status)';
                    let photoQuery = window.sb.from('photos').select(`id, url, license_plate, operator, type, route_no, taken_at, created_at, uploader_id, note, exif_params, borrowed_route, camera_model, location, status, denial_reason, is_documentary, views, ${profileSelect}, vehicles${needsModelJoin ? '!inner' : ''}(model)`, { count: 'exact' }).eq('status', 'approved').filter('profiles.ban_status->>banned', 'neq', 'true');
                    photoQuery = app.preference.applyFilter(photoQuery);
                    if (filterType === 'route') {
                        const prefix = prefixToUrl;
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
                                photoQuery = photoQuery.eq('route_no', query).or(`borrowed_route.eq."${query} - ${provName}",and(borrowed_route.is.null,${plateFilter})`);
                            } else {
                                photoQuery = photoQuery.eq('route_no', query).or(`and(borrowed_route.is.null,${plateFilter})`);
                            }
                        } else {
                            searchWords.forEach(w => { photoQuery = photoQuery.ilike('route_no', `%${w}%`); });
                        }
                    } else if (filterType === 'plate') {
                        searchWords.forEach(w => { photoQuery = photoQuery.ilike('license_plate', `%${app.utils.normalizePlateQuery(w)}%`); });
                    } else if (filterType === 'operator') {
                        searchWords.forEach(w => { photoQuery = photoQuery.ilike('operator', `%${w}%`); });
                    } else if (filterType === 'camera') {
                        searchWords.forEach(w => { photoQuery = photoQuery.ilike('camera_model', `%${w}%`); });
                    } else if (filterType === 'location') {
                        searchWords.forEach(w => { photoQuery = photoQuery.ilike('location', `%${w}%`); });
                    } else if (filterType === 'uploader') {
                        searchWords.forEach(w => { photoQuery = photoQuery.ilike('profiles.username', `%${w}%`); });
                    } else if (filterType === 'model') {
                        searchWords.forEach(w => { photoQuery = photoQuery.ilike('vehicles.model', `%${w}%`); });
                    } else {
                        let mQ = window.sb.from('vehicles').select('license_plate, photos!inner(status, profiles!inner(ban_status))').eq('photos.status', 'approved').filter('photos.profiles.ban_status->>banned', 'neq', 'true');
                        let uQ = window.sb.from('profiles').select('id, ban_status').filter('ban_status->>banned', 'neq', 'true');
                        searchWords.forEach(w => {
                            const safeW = w.replace(/"/g, '');
                            mQ = mQ.or(`model.ilike."%${safeW}%",note.ilike."%${safeW}%"`);
                            uQ = uQ.ilike('username', `%${w}%`);
                        });
                        const [mRes, uRes] = await Promise.all([mQ.limit(150), uQ.limit(10)]);
                        if (app.searchToken !== currentSearchToken) return;
                        const plates = mRes.data ? mRes.data.map(v => v.license_plate) : [];
                        const validUploaders = (uRes.data || []).filter(u => !app.utils.formatProfileDisplay(u).isBanned);
                        const uploaderIds = validUploaders.map(u => u.id);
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
                            if (plates.length > 0) orConditions.push(`license_plate.in.(${plates.join(',')})`);
                            if (uploaderIds.length > 0) orConditions.push(`uploader_id.in.(${uploaderIds.join(',')})`);
                            photoQuery = photoQuery.or(orConditions.join(','));
                        });
                    }
                    if (filterType === 'advanced' && app.search.advancedFilters && app.search.advancedFilters.length > 0) {
                        photoQuery = app.search.applyAdvancedFiltersToQuery(photoQuery);
                    }
                    app.searchPageSize = 24;
                    app.searchCurrentPage = 1;
                    const { data: results, error, count } = await photoQuery
                        .order('taken_at', { ascending: false, nullsFirst: false })
                        .order('created_at', { ascending: false })
                        .range(0, app.searchPageSize - 1);
                    if (app.currentViewMode !== 'search' || app.searchToken !== currentSearchToken) return;
                    if (error) throw error;
                    if (!results || results.length === 0) {
                        grid.innerHTML = (app.mascot && app.mascot.emptyStateHtml)
                            ? app.mascot.emptyStateHtml('Không tìm thấy kết quả phù hợp.', 'Thử từ khóa hoặc biển số khác.')
                            : '<div class="col-span-full text-center py-10 text-muted-foreground">Không tìm thấy kết quả phù hợp.</div>';
                        document.getElementById('search-load-more-container')?.classList.add('hidden');
                        app.searchTotalPages = 0;
                        return;
                    }
                    app.currentSearchResults = results;
                    app.searchTotalCount = count || results.length;
                    app.searchTotalPages = Math.ceil(app.searchTotalCount / app.searchPageSize);
                    app.loadedCount = results.length;
                    app.searchCurrentPage = 1;
                    grid.innerHTML = results.map(p => app.views.renderPhotoCard(p)).join('');
                    if (app.searchTotalPages > 1) {
                        document.getElementById('search-load-more-container')?.classList.remove('hidden');
                        app.utils.renderPagination('search-load-more-container', 1, app.searchTotalPages, (newPage) => {
                            app.views.fetchSearchPage(newPage);
                        });
                    } else {
                        document.getElementById('search-load-more-container')?.classList.add('hidden');
                    }
                } catch (err) {
                    console.error(err);
                    grid.innerHTML = `<div class="col-span-full text-center py-10 text-red-500">Lỗi hệ thống: ${err.message}</div>`;
                }
                app.loadingBar.finish();
            },

    setUser: async (user) => {
                app.user = user;
                const dropdown = document.getElementById('vnb-account-links');
                if (user) {
                    let metaName = user.user_metadata?.username ||
                                   user.user_metadata?.full_name ||
                                   user.user_metadata?.name ||
                                   user.user_metadata?.custom_claims?.global_name ||
                                   (user.email ? user.email.split('@')[0] : 'User');
                    let finalName = metaName.substring(0, 20);
                    let finalAvatar = user.user_metadata?.avatar_url || user.user_metadata?.picture || null;
                    let currentAvatar = finalAvatar;
                    try {
                        const { data: profile, error: profileErr } = await window.sb.from('profiles').select('username, avatar_url, role, subroles, preferences, ban_status').eq('id', user.id).maybeSingle();
                        if (profileErr) {
                            console.warn('[Auth] Không thể tải profile từ máy chủ, bỏ qua bước khởi tạo để tránh ghi đè dữ liệu:', profileErr);
                            if (!app.username || app.username === 'Guest') app.username = finalName;
                            if (!app.role) app.role = 'user';
                            throw profileErr;
                        }
                        if (profile) currentAvatar = profile.avatar_url || finalAvatar;
                        app.banStatus = profile ? app.utils.parseBanStatus(profile.ban_status) : { banned: false, reason: '', scopes: {} };
                        if (profile && profile.ban_status) {
                            let banInfo = null;
                            try { banInfo = typeof profile.ban_status === 'string' ? JSON.parse(profile.ban_status) : profile.ban_status; } catch(e){}
                            if (banInfo && (banInfo.banned === true || banInfo.banned === 'true')) {
                                try { await window.sb.auth.signOut(); } catch(err){}
                                for (let i = 0; i < localStorage.length; i++) {
                                    const key = localStorage.key(i);
                                    if (key && key.startsWith('sb-') && key.endsWith('-auth-token')) {
                                        localStorage.removeItem(key);
                                    }
                                }
                                sessionStorage.removeItem('VNBA_SESS_AUTH');
                                const accName = profile.username || user.email || 'của bạn';
                                const reasonText = banInfo.reason || 'Vi phạm quy định của VNBUSARCHIVE';
                                const uuidStr = user.id ? ` (<code>${user.id}</code>)` : '';
                                const banReason = `Tài khoản <b>${accName}</b>${uuidStr} đã bị cấm với lí do: <b>${reasonText}</b>`;
                                document.body.innerHTML = `
                                    <div style="background-color: #f4f4f5; color: #09090b; width: 100vw; min-height: 100vh; display: flex; flex-direction: column; justify-content: center; align-items: center; font-family: 'Be Vietnam Pro', system-ui, -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; text-align: center; padding: 24px; box-sizing: border-box; user-select: none;">
                                        <div style="margin-bottom: 32px; display: flex; align-items: center; justify-content: center; gap: 8px;">
                                            <img src="/media/vnba.png" alt="VNBUSARCHIVE Logo" style="height: 1.35rem; width: auto; object-fit: contain;">
                                            <span style="font-family: 'Montserrat', sans-serif; font-weight: 800; font-style: italic; font-size: 1.35rem; letter-spacing: 0.05em; color: #000000;">VNBUSARCHIVE</span>
                                        </div>
                                        <div style="max-width: 520px; width: 100%; border: 1px solid #e4e4e7; background: #ffffff; border-radius: 16px; padding: 36px 28px; box-shadow: 0 10px 30px rgba(0, 0, 0, 0.05); margin-bottom: 24px;">
                                            <div style="width: 64px; height: 64px; border-radius: 50%; background: #f4f4f5; border: 1px solid #e4e4e7; display: flex; align-items: center; justify-content: center; margin: 0 auto 24px auto;">
                                                <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#18181b" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><line x1="9" y1="9" x2="15" y2="15"/><line x1="15" y1="9" x2="9" y2="15"/></svg>
                                            </div>
                                            <h2 style="font-size: 1.15rem; font-weight: 600; letter-spacing: -0.01em; margin: 0 0 16px 0; color: #09090b;">
                                                Truy cập đã bị hạn chế
                                            </h2>
                                            <div style="background: #fafafa; border: 1px solid #e4e4e7; border-radius: 10px; padding: 14px 18px; margin-bottom: 24px; text-align: left;">
                                                <div style="font-size: 0.75rem; font-weight: 600; color: #71717a; margin-bottom: 6px;">
                                                    Lý do hạn chế truy cập / Ban Log
                                                </div>
                                                <div style="font-size: 0.92rem; font-weight: 500; color: #27272a; line-height: 1.6; word-break: break-word;">
                                                    ${banReason}
                                                </div>
                                            </div>
                                            <p style="font-size: 0.85rem; line-height: 1.65; margin: 0; color: #52525b;">
                                                Vui lòng tải lại trang hoặc liên hệ: <a href="mailto:lienhe@vnbusarchive.io.vn" style="color: #09090b; font-weight: 600; text-decoration: underline; text-underline-offset: 4px;">lienhe@vnbusarchive.io.vn</a> nếu bạn nghĩ đây là một sai lầm. Xin cảm ơn.
                                            </p>
                                        </div>
                                        <p style="font-size: 0.75rem; color: #71717a; font-weight: 500; margin: 0;">VNBUSARCHIVE Foundation</p>
                                    </div>
                                `;
                                return;
                            }
                        }
                        let localPref = localStorage.getItem('vnbus_preference') || 'both';

                        let localWmMode = localStorage.getItem('vnbus_wm_mode') || 'basic';
                        if (!profile) {
                            // CRITICAL: ignoreDuplicates: true (ON CONFLICT DO NOTHING) guarantees an existing profile row is NEVER overwritten!
                            await window.sb.from('profiles').upsert({
                                id: user.id,
                                username: finalName,
                                avatar_url: finalAvatar,
                                preferences: { type: localPref, wmMode: localWmMode, pinnedLocations: [] }
                            }, { onConflict: 'id', ignoreDuplicates: true });
                            app.username = finalName;
                            app.role = 'user';
                            app.subroles = [];
                            app.preference.current = localPref;
                            if (app.beta && app.beta.syncFromProfile) app.beta.syncFromProfile(null);
                        } else if (!profile.username) {
                            // Row exists but username is missing: ONLY update username, never touch avatar_url or preferences
                            await window.sb.from('profiles').update({ username: finalName }).eq('id', user.id);
                            app.username = finalName;
                            app.role = profile.role || 'user';
                            app.subroles = profile.subroles || [];
                            app.preference.current = (profile.preferences && profile.preferences.type) || localPref;
                            if (app.beta && app.beta.syncFromProfile) app.beta.syncFromProfile(profile);
                        } else {
                            app.username = profile.username;
                            app.role = profile.role || 'user';
                            app.subroles = profile.subroles || [];
                            if (app.beta && app.beta.syncFromProfile) app.beta.syncFromProfile(profile);
                            if (app.role === 'manager') {
                                sessionStorage.setItem('VNBA_SESS_AUTH', 'active');
                            } else {
                                sessionStorage.removeItem('VNBA_SESS_AUTH');
                            }
                            let dbPrefs = profile.preferences;
                            if (dbPrefs && Object.keys(dbPrefs).length > 0) {
                                app.preference.current = dbPrefs.type || 'both';
                                app.preference.pinnedLocations = dbPrefs.pinnedLocations || [];
                                localStorage.setItem('vnbus_preference', app.preference.current);
                                if (dbPrefs.wmMode) {
                                    localStorage.setItem('vnbus_wm_mode', dbPrefs.wmMode);
                                    if (app.wmState) app.wmState.mode = dbPrefs.wmMode;
                                    if (app.upload) {
                                        app.upload.isBlindWatermarkEnabled = (dbPrefs.wmMode === 'advanced');
                                        if (app.upload.setWmMode) app.upload.setWmMode(dbPrefs.wmMode, false);
                                    }
                                }
                                if (dbPrefs.wmBarScale !== undefined && app.wmState) {
                                    const bs = typeof dbPrefs.wmBarScale === 'number' && dbPrefs.wmBarScale <= 2.0 ? dbPrefs.wmBarScale : (parseInt(dbPrefs.wmBarScale, 10) / 100);
                                    app.wmState.barScale = bs;
                                    try { localStorage.setItem('vnbus_wm_bar_scale', Math.round(bs * 100).toString()); } catch(e){}
                                }
                            } else {
                                window.sb.from('profiles').update({
                                    preferences: { 
                                        type: localPref, 
                                        wmMode: localWmMode, 
                                        pinnedLocations: [],
                                        wmBarScale: (app.wmState && app.wmState.barScale !== undefined) ? app.wmState.barScale : 1.0
                                    }
                                }).eq('id', user.id).then(()=>{});
                                app.preference.current = localPref;
                                app.preference.pinnedLocations = [];
                            }
                        }
                        if(app.upload && app.upload.renderPinnedLocations) app.upload.renderPinnedLocations();
                        if(app.upload && app.upload.checkLocationPinStatus) {
                            const currentLocInput = document.getElementById('up-location');
                            if(currentLocInput) app.upload.checkLocationPinStatus(currentLocInput.value);
                        }
                    } catch (e) {
                        if (!app.username || app.username === 'Guest') app.username = finalName;
                        if (!app.role) app.role = 'user';
                        if (app.avatarUrl) currentAvatar = app.avatarUrl;
                    }
                    document.getElementById('nav-username').innerText = app.username;
                    app.avatarUrl = currentAvatar;
                    if (currentAvatar) {
                        const hImg = document.getElementById('nav-user-avatar');
                        if (hImg) {
                            hImg.src = app.utils.getProxiedUrl(currentAvatar.replace(/"/g, ''), 'avatar.jpg', 'avatar');
                            hImg.onerror = () => { hImg.src = DEFAULT_AVATAR; };
                            hImg.classList.remove('hidden');
                        }
                        const hIcon = document.getElementById('nav-user-icon-wrapper');
                        if (hIcon) hIcon.classList.add('hidden');
                    } else {
                        const hImg = document.getElementById('nav-user-avatar');
                        if (hImg) hImg.classList.add('hidden');
                        const hIcon = document.getElementById('nav-user-icon-wrapper');
                        if (hIcon) hIcon.classList.remove('hidden');
                    }
dropdown.innerHTML = `
                         <a href="/profile" data-nav-route="/profile" onclick="if(window.innerWidth<1024) app.sidebar.toggle(false, false);" class="vnb-nav-btn"><i class="fa-solid fa-address-card"></i><span>Hồ sơ của tôi</span><span id="vnb-sidebar-comments-badge" class="vnb-news-badge hidden"></span></a>
                         <button type="button" onclick="if(window.innerWidth<1024) app.sidebar.toggle(false, false); app.settings.open()" class="vnb-nav-btn"><i class="fa-solid fa-gear"></i><span>Cài đặt</span></button>
                         <a href="/developer" data-nav-route="/developer" data-beta="public_api_keys" onclick="if(window.innerWidth<1024) app.sidebar.toggle(false, false);" class="vnb-nav-btn"><i class="fa-solid fa-code"></i><span>API</span></a>
                         <a href="/help" data-nav-route="/help" onclick="if(window.innerWidth<1024) app.sidebar.toggle(false, false);" class="vnb-nav-btn"><i class="fa-solid fa-book-open"></i><span>Trung tâm hỗ trợ</span></a>
                         <a href="/contact" data-nav-route="/contact" onclick="if(window.innerWidth<1024) app.sidebar.toggle(false, false);" class="vnb-nav-btn"><i class="fa-solid fa-headset"></i><span>Liên hệ hỗ trợ</span></a>
                         <button type="button" onclick="if(window.innerWidth<1024) app.sidebar.toggle(false, false); app.auth.logout()" class="vnb-nav-btn vnb-logout-btn"><i class="fa-solid fa-right-from-bracket"></i><span>Đăng xuất</span></button>
                     `;
                    if (app.beta && typeof app.beta.syncDOM === 'function') app.beta.syncDOM(dropdown);
                    if (app.sidebar && app.sidebar.updateActive) app.sidebar.updateActive();
                    const floatBtn = document.getElementById('vnb-floating-upload');
                    if (floatBtn) {
                        floatBtn.setAttribute('href', '/upload');
                        floatBtn.setAttribute('title', 'Đăng ảnh');
                        floatBtn.setAttribute('aria-label', 'Đăng ảnh');
                        floatBtn.innerHTML = '<i class="fa-solid fa-upload text-base"></i>';
                    }
                    app.auth.close();
                    if (app.role === 'admin' || app.role === 'manager') {
                        document.getElementById('nav-admin').classList.remove('hidden');
                        document.getElementById('btn-profile-admin')?.classList.remove('hidden');
                        app.admin.checkNotification();
                        if (app.role === 'manager') {
                            document.getElementById('adm-tab-manager').classList.remove('hidden');
                            const posterBtn = document.getElementById('adm-tab-poster');
                            if (posterBtn) posterBtn.classList.remove('hidden');
                            if (window.location.pathname === '/admin/poster' && app.beta && app.beta.has('poster_studio') && app.posterStudio) {
                                app.views.switch('poster-studio-view', false);
                                app.posterStudio.mount();
                            }
                        }
                        if (typeof app.initRealtimeChannel === 'function') app.initRealtimeChannel();
                    } else {
                        document.getElementById('nav-admin').classList.add('hidden');
                        document.getElementById('btn-profile-admin')?.classList.add('hidden');
                        if (typeof app.initRealtimeChannel === 'function') app.initRealtimeChannel();
                    }
                    if (app.comments && typeof app.comments.checkUnread === 'function') {
                        app.comments.checkUnread();
                    }
                } else {
                    document.getElementById('nav-username').innerText = 'Tài khoản';
                    const hImg = document.getElementById('nav-user-avatar');
                    if (hImg) hImg.classList.add('hidden');
                    const hIcon = document.getElementById('nav-user-icon-wrapper');
                    if (hIcon) hIcon.classList.remove('hidden');
                    document.getElementById('nav-admin').classList.add('hidden');
                    app.username = 'Guest';
                    app.avatarUrl = null;
                    app.role = 'user';
                    app.subroles = [];
                    if (app.beta && app.beta.reset) app.beta.reset();
                    if (app.comments && typeof app.comments.updateUnreadBadge === 'function') {
                        app.comments.updateUnreadBadge(0);
                    }
dropdown.innerHTML = `
                         <a href="/auth" data-nav-route="/auth" onclick="if(window.innerWidth<1024) app.sidebar.toggle(false, false);" class="vnb-nav-btn"><i class="fa-solid fa-arrow-right-to-bracket"></i><span>Đăng nhập</span></a>
                         <a href="/auth" onclick="if(window.innerWidth<1024) app.sidebar.toggle(false, false);" class="vnb-nav-btn"><i class="fa-solid fa-user-plus"></i><span>Tạo tài khoản</span></a>
                         <button type="button" onclick="if(window.innerWidth<1024) app.sidebar.toggle(false, false); app.settings.open()" class="vnb-nav-btn"><i class="fa-solid fa-gear"></i><span>Cài đặt</span></button>
                         <a href="/developer" data-nav-route="/developer" data-beta="public_api_keys" onclick="if(window.innerWidth<1024) app.sidebar.toggle(false, false);" class="vnb-nav-btn"><i class="fa-solid fa-code"></i><span>API</span></a>
                         <a href="/help" data-nav-route="/help" onclick="if(window.innerWidth<1024) app.sidebar.toggle(false, false);" class="vnb-nav-btn"><i class="fa-solid fa-book-open"></i><span>Trung tâm hỗ trợ</span></a>
                         <a href="/contact" data-nav-route="/contact" onclick="if(window.innerWidth<1024) app.sidebar.toggle(false, false);" class="vnb-nav-btn"><i class="fa-solid fa-headset"></i><span>Liên hệ hỗ trợ</span></a>
                     `;
                    if (app.beta && typeof app.beta.syncDOM === 'function') app.beta.syncDOM(dropdown);
                    if (app.sidebar && app.sidebar.updateActive) app.sidebar.updateActive();
                    const floatBtnGuest = document.getElementById('vnb-floating-upload');
                    if (floatBtnGuest) {
                        floatBtnGuest.setAttribute('href', '/auth');
                        floatBtnGuest.setAttribute('title', 'Đăng nhập');
                        floatBtnGuest.setAttribute('aria-label', 'Đăng nhập');
                        floatBtnGuest.innerHTML = '<i class="fa-solid fa-user text-base"></i>';
                    }
                }
                if (app.auth && app.auth.updateUUIDBox) app.auth.updateUUIDBox();
                
            }
});
// UPTIME TIMER
app.utils.updateUptime = function() {
    const uptimeEl = document.getElementById('uptime-timer');
    if (!uptimeEl) return;
    const start = new Date('2026-01-06T21:39:00+07:00');
    const now = new Date();
    
    let years = now.getFullYear() - start.getFullYear();
    let months = now.getMonth() - start.getMonth();
    let days = now.getDate() - start.getDate();
    let hours = now.getHours() - start.getHours();
    let minutes = now.getMinutes() - start.getMinutes();

    if (minutes < 0) {
        minutes += 60;
        hours--;
    }
    if (hours < 0) {
        hours += 24;
        days--;
    }
    if (days < 0) {
        const prevMonth = new Date(now.getFullYear(), now.getMonth(), 0);
        days += prevMonth.getDate();
        months--;
    }
    if (months < 0) {
        months += 12;
        years--;
    }
    
    let parts = [];
    if (years > 0) parts.push(`${years} năm`);
    if (months > 0) parts.push(`${months} tháng`);
    if (days > 0) parts.push(`${days} ngày`);
    if (parts.length === 0) parts.push('dưới 1 ngày');
    
    uptimeEl.innerText = parts.join(', ') + '.';
};
setInterval(app.utils.updateUptime, 60000);
setTimeout(app.utils.updateUptime, 500);
if (window.app && window.app.ui && window.app.ui.initSliderEditableBadges) {
    window.app.ui.initSliderEditableBadges();
}

// ==========================================
// BETA PROGRAM & UNIVERSAL FEATURE GATING
// ==========================================
window.app.beta = {
    buildVersion: (typeof window !== 'undefined' && window.__VNBA_BUILD_HASH__ && window.__VNBA_BUILD_HASH__ !== 'BUILD_HASH_PLACEHOLDER')
        ? window.__VNBA_BUILD_HASH__
        : 'dev',

    // Đăng ký trạng thái các tính năng / giao diện thử nghiệm tại đây:
    //   'beta'   : Chỉ người dùng beta (đang ở bản thử nghiệm) mới thấy & dùng được.
    //   'stable' : Chính thức - TẤT CẢ người dùng đều thấy & dùng được (chỉ cần đổi 'beta' -> 'stable').
    //   'off'    : Tắt khẩn cấp cho toàn bộ người dùng.
    features: {
        mascot_world: 'stable',
        page_404: 'stable',
        poster_studio: 'stable',
        retro_watermark: 'stable',
        quick_report_popup: 'stable',
        failover_overload_screen: 'stable',
        sidebar_swipe_setting: 'stable',
        exhibition_view: 'stable',
        public_api_keys: 'stable'
    },

    _isMember: false,
    _pausedBuild: null,

    init: function () {
        try {
            this._isMember = localStorage.getItem('vnb_beta_member') === '1';
            const savedPaused = localStorage.getItem('vnb_beta_paused_build') || null;
            if (savedPaused && savedPaused !== this.buildVersion) {
                localStorage.removeItem('vnb_beta_paused_build');
                this._pausedBuild = null;
            } else {
                this._pausedBuild = savedPaused;
            }
        } catch (e) {
            this._isMember = false;
            this._pausedBuild = null;
        }
        this.syncDOM();
    },

    isMember: function () {
        return !!this._isMember;
    },

    isPaused: function () {
        return !!(this._isMember && this._pausedBuild && this._pausedBuild === this.buildVersion);
    },

    isActive: function () {
        return !!(this._isMember && !this.isPaused());
    },

    has: function (featureKey) {
        if (!featureKey) return this.isActive();
        const mode = this.features[featureKey];
        if (mode === 'stable') return true;
        if (mode === 'off') return false;
        return this.isActive();
    },

    syncFromProfile: function (profile) {
        const subroles = Array.isArray(profile?.subroles) ? profile.subroles : [];
        const isMember = subroles.includes('beta');
        const dbPaused = (profile && profile.preferences && typeof profile.preferences.beta_paused_build === 'string')
            ? profile.preferences.beta_paused_build
            : null;

        this._isMember = isMember;

        if (!isMember) {
            this._pausedBuild = null;
            try {
                localStorage.removeItem('vnb_beta_member');
                localStorage.removeItem('vnb_beta_paused_build');
            } catch (e) {}
            this.syncDOM();
            return;
        }

        // Nếu có bản cập nhật mới -> tự động hủy trạng thái tạm quay về bản ổn định
        if (dbPaused && dbPaused !== this.buildVersion) {
            this._pausedBuild = null;
            try {
                localStorage.setItem('vnb_beta_member', '1');
                localStorage.removeItem('vnb_beta_paused_build');
            } catch (e) {}
            // Dọn cờ cũ trên server chạy ngầm
            this._clearStalePauseOnServer();
        } else {
            this._pausedBuild = dbPaused;
            try {
                localStorage.setItem('vnb_beta_member', '1');
                if (dbPaused) localStorage.setItem('vnb_beta_paused_build', dbPaused);
                else localStorage.removeItem('vnb_beta_paused_build');
            } catch (e) {}
        }

        this.syncDOM();
    },

    _clearStalePauseOnServer: async function () {
        try {
            const { data: { session } } = await window.sb.auth.getSession();
            if (!session?.access_token) return;
            await fetch('/api/beta', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${session.access_token}`
                },
                body: JSON.stringify({ action: 'set_channel', pausedBuild: null })
            });
        } catch (e) {}
    },

    reset: function () {
        this._isMember = false;
        this._pausedBuild = null;
        try {
            localStorage.removeItem('vnb_beta_member');
            localStorage.removeItem('vnb_beta_paused_build');
        } catch (e) {}
        this.syncDOM();
    },

    syncDOM: function (root) {
        const docEl = document.documentElement;
        const active = this.isActive();

        if (docEl) {
            docEl.classList.toggle('vnb-beta', active);
            if (active) docEl.dataset.betaActive = 'true';
            else delete docEl.dataset.betaActive;

            const featureKeys = Object.keys(this.features);
            for (let i = 0; i < featureKeys.length; i++) {
                const k = featureKeys[i];
                docEl.classList.toggle('vnb-feat-' + k, this.has(k));
            }
            try { window.dispatchEvent(new Event('vnb-beta-updated')); } catch (e) {}
        }

        const scope = root || document;
        if (scope && scope.querySelectorAll) {
            const betaEls = scope.querySelectorAll('[data-beta]');
            for (let i = 0; i < betaEls.length; i++) {
                const el = betaEls[i];
                const key = (el.getAttribute('data-beta') || '').trim();
                if (this.has(key)) {
                    el.setAttribute('data-beta-visible', 'true');
                    el.removeAttribute('data-beta-hidden');
                } else {
                    el.removeAttribute('data-beta-visible');
                    el.setAttribute('data-beta-hidden', 'true');
                }
            }

            const fallbackEls = scope.querySelectorAll('[data-beta-fallback]');
            for (let i = 0; i < fallbackEls.length; i++) {
                const el = fallbackEls[i];
                const key = (el.getAttribute('data-beta-fallback') || '').trim();
                if (this.has(key)) {
                    el.setAttribute('data-beta-hidden', 'true');
                } else {
                    el.setAttribute('data-beta-hidden', 'false');
                }
            }
        }

        try {
            this.applyPhotoDetailRedesign();
            window.dispatchEvent(new CustomEvent('vnb:beta-changed', {
                detail: {
                    isMember: this.isMember(),
                    isActive: active,
                    isPaused: this.isPaused(),
                    buildVersion: this.buildVersion
                }
            }));
        } catch (e) {}
    },

    applyPhotoDetailRedesign: function () {
        const detail = document.getElementById('detail');
        if (!detail || detail.dataset.vnbDetailArranged === '1') return;
        const grid = detail.querySelector('.detail-layout-grid');
        const leftCol = detail.querySelector('.detail-left-col');
        const rightCol = detail.querySelector('.detail-right-col');
        const titleWrap = document.getElementById('detail-title-wrap');
        const heroCard = detail.querySelector('.detail-hero-card');
        const infoCard = detail.querySelector('.detail-info-card');
        const metaCard = detail.querySelector('.detail-meta-card');
        const exifCard = detail.querySelector('.detail-exif-card');
        const commentSec = document.getElementById('comment-section');
        if (!grid || !leftCol || !rightCol || !heroCard || !infoCard || !metaCard) return;

        // 1. YouTube-style: place Title + Photo Note directly under the Photo (left column), followed by Creator & Actions strip
        if (titleWrap) {
            heroCard.insertAdjacentElement('afterend', titleWrap);
            titleWrap.insertAdjacentElement('afterend', metaCard);
        } else {
            heroCard.insertAdjacentElement('afterend', metaCard);
        }
        // 2. Place Vehicle Info at the very top of the sticky right inspector column (above EXIF)
        if (exifCard) rightCol.insertBefore(infoCard, exifCard);
        else rightCol.appendChild(infoCard);
        // 3. Place Comments inside the left column flow below History
        if (commentSec) leftCol.appendChild(commentSec);
        // 4. Move Report button into the main horizontal action bar (Frosted-Glass Pressed-Corner)
        const reportBtn = document.getElementById('btn-report-photo');
        const actionsGroup = metaCard.querySelector('.detail-actions-group');
        if (reportBtn && actionsGroup) {
            reportBtn.className = 'w-full bg-card border border-border text-foreground py-2.5 text-sm font-bold rounded-md hover:bg-accent transition shadow-sm';
            actionsGroup.appendChild(reportBtn);
        }

        detail.dataset.vnbDetailArranged = '1';
        this.syncPhotoDetailNote();
    },

    syncPhotoDetailNote: function (rawNote, forceReset = false) {
        const noteHero = document.getElementById('detail-note-hero');
        const noteRow = document.getElementById('tr-info-note');
        const isEditing = !!(app.edit && app.edit.isEditing);

        if (isEditing) {
            if (noteRow) noteRow.classList.remove('hidden');
            if (noteHero) noteHero.classList.add('hidden');
            return;
        }

        if (noteRow) noteRow.classList.add('hidden');
        if (!noteHero) return;

        if (forceReset) {
            noteHero.innerHTML = '';
            noteHero.classList.add('hidden');
            return;
        }

        let val = rawNote;
        if (val === undefined) {
            const noteInput = document.getElementById('info-note');
            val = noteInput ? noteInput.value : '';
        }
        const trimmed = String(val || '').trim();
        if (!trimmed || trimmed === '---' || trimmed.toLowerCase() === 'n/a') {
            noteHero.innerHTML = '';
            noteHero.classList.add('hidden');
        } else {
            noteHero.innerHTML = app.utils && app.utils.linkify
                ? app.utils.linkify(app.utils.escapeAttr(trimmed))
                : app.utils.escapeHtml(trimmed);
            noteHero.classList.remove('hidden');
        }
    },

    renderProfileAlert: function (isOwnProfile, profile) {
        const container = document.getElementById('profile-beta-alert-container');
        if (!container) return;

        if (!isOwnProfile || !profile) {
            container.innerHTML = '';
            container.classList.add('hidden');
            return;
        }

        this.syncFromProfile(profile);

        if (!this.isMember()) {
            container.innerHTML = '';
            container.classList.add('hidden');
            return;
        }

        const paused = this.isPaused();
        const bodyHtml = paused
            ? `Bạn đang tạm thời sử dụng phiên bản ổn định mới nhất của VNBUSARCHIVE. Bản cập nhật thử nghiệm tiếp theo vẫn sẽ được áp dụng tự động, hoặc bạn có thể quay lại bản thử nghiệm bất cứ lúc nào.<br>Nếu gặp sự cố trước đó, vui lòng báo cáo tại <a href="https://github.com/hoyuuna/VNBUSARCHIVE/issues" target="_blank" rel="noopener noreferrer" class="font-bold underline">đây</a>.`
            : `Bạn đang tham gia chương trình thử nghiệm của VNBUSARCHIVE. Bạn sẽ được trải nghiệm sớm các tính năng mới nhất nhưng cũng có thể gặp lỗi trong quá trình sử dụng. Nếu phát hiện sự cố, vui lòng báo cáo tại <a href="https://github.com/hoyuuna/VNBUSARCHIVE/issues" target="_blank" rel="noopener noreferrer" class="font-bold underline">đây</a>.<br>Nếu lỗi ảnh hưởng đến việc sử dụng, bạn có thể bấm nút bên dưới để tạm thời quay về phiên bản ổn định mới nhất (bản cập nhật tiếp theo vẫn sẽ được áp dụng tự động).`;

        const toggleBtnHtml = paused
            ? `<button type="button" id="btn-beta-toggle-channel" onclick="app.beta.toggleChannel(this)" class="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 bg-card border border-border text-foreground text-xs font-bold rounded-md transition"><i class="fa-solid fa-flask"></i> Quay lại bản thử nghiệm</button>`
            : `<button type="button" id="btn-beta-toggle-channel" onclick="app.beta.toggleChannel(this)" class="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 bg-card border border-border text-foreground text-xs font-bold rounded-md transition"><i class="fa-solid fa-rotate-left"></i> Quay lại bản ổn định</button>`;

        container.innerHTML = `
            <div class="p-4 bg-amber-50 border border-amber-200 rounded-xl text-amber-900 flex items-start gap-3 shadow-sm">
                <i class="fa-solid fa-flask text-amber-600 mt-0.5 text-base shrink-0"></i>
                <div class="flex-1 min-w-0">
                    <h4 class="font-bold text-sm text-amber-900 tracking-wide">Bạn là người dùng thử nghiệm</h4>
                    <p class="text-xs text-amber-900 mt-1 leading-relaxed">${bodyHtml}</p>
                    <div class="flex flex-wrap items-center gap-1 mt-3">
                        ${toggleBtnHtml}
                        <button type="button" id="btn-beta-leave" onclick="app.beta.leaveProgram(this)" class="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 bg-card border border-border text-foreground text-xs font-bold rounded-md transition">
                            <i class="fa-solid fa-arrow-right-from-bracket"></i> Rời chương trình
                        </button>
                    </div>
                </div>
            </div>
        `;
        container.classList.remove('hidden');
    },

    toggleChannel: async function (btnEl) {
        if (!this.isMember()) return;
        const willResumeBeta = this.isPaused();
        const nextPausedBuild = willResumeBeta ? null : this.buildVersion;
        const origHtml = btnEl ? btnEl.innerHTML : '';

        if (btnEl) {
            btnEl.disabled = true;
            btnEl.innerHTML = '<span class="tracker-dots tracker-dots-sm" aria-hidden="true"><span></span><span></span><span></span></span> Đang chuyển...';
        }

        try {
            const { data: { session } } = await window.sb.auth.getSession();
            if (!session?.access_token) throw new Error('Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại.');

            const res = await fetch('/api/beta', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${session.access_token}`
                },
                body: JSON.stringify({ action: 'set_channel', pausedBuild: nextPausedBuild })
            });
            const data = await res.json();
            if (!res.ok || !data.success) {
                throw new Error(data.error || 'Không thể thay đổi phiên bản.');
            }

            this._pausedBuild = nextPausedBuild;
            try {
                if (nextPausedBuild) localStorage.setItem('vnb_beta_paused_build', nextPausedBuild);
                else localStorage.removeItem('vnb_beta_paused_build');
            } catch (e) {}

            this.syncDOM();
            if (app.toast && app.toast.show) {
                app.toast.show(
                    'success',
                    'Đã chuyển phiên bản',
                    willResumeBeta ? 'Đang tải lại bản thử nghiệm...' : 'Đang tải lại bản ổn định mới nhất...'
                );
            }
            setTimeout(() => window.location.reload(), 350);
        } catch (err) {
            if (btnEl) {
                btnEl.disabled = false;
                btnEl.innerHTML = origHtml;
            }
            app.ui.showAlert('Lỗi: ' + (err.message || 'Không thể thực hiện yêu cầu.'));
        }
    },

    leaveProgram: function (btnEl) {
        if (!this.isMember()) return;
        app.ui.showAlert(
            `<div class="text-left space-y-2">
                <p class="text-sm text-foreground">Bạn có chắc chắn muốn <b>rời chương trình thử nghiệm</b> không?</p>
                <p class="text-xs text-muted-foreground leading-relaxed">Tài khoản của bạn sẽ trở về phiên bản ổn định chính thức và không thể tự tham gia lại trên giao diện (nếu muốn quay lại sau này, bạn sẽ cần liên hệ đăng ký thủ công).</p>
            </div>`,
            async () => {
                const origHtml = btnEl ? btnEl.innerHTML : '';
                if (btnEl) {
                    btnEl.disabled = true;
                    btnEl.innerHTML = '<span class="tracker-dots tracker-dots-sm" aria-hidden="true"><span></span><span></span><span></span></span> Đang xử lý...';
                }
                try {
                    const { data: { session } } = await window.sb.auth.getSession();
                    if (!session?.access_token) throw new Error('Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại.');

                    const res = await fetch('/api/beta', {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json',
                            'Authorization': `Bearer ${session.access_token}`
                        },
                        body: JSON.stringify({ action: 'leave' })
                    });
                    const data = await res.json();
                    if (!res.ok || !data.success) {
                        throw new Error(data.error || 'Không thể rời chương trình thử nghiệm.');
                    }

                    if (Array.isArray(app.subroles)) {
                        app.subroles = app.subroles.filter(r => r !== 'beta');
                    }
                    this.reset();
                    app.ui.showAlert(
                        'Bạn đã rời chương trình thử nghiệm thành công. Trang sẽ được tải lại ở phiên bản ổn định.',
                        () => { window.location.reload(); },
                        null,
                        { title: 'Đã rời chương trình', btnOkText: 'Tải lại trang' }
                    );
                } catch (err) {
                    if (btnEl) {
                        btnEl.disabled = false;
                        btnEl.innerHTML = origHtml;
                    }
                    app.ui.showAlert('Lỗi: ' + (err.message || 'Không thể thực hiện yêu cầu.'));
                }
            },
            () => {},
            {
                title: 'Rời chương trình thử nghiệm',
                iconHtml: '<i class="fa-solid fa-flask text-xl text-foreground"></i>',
                btnOkText: 'Rời chương trình',
                btnCancelText: 'Hủy bỏ'
            }
        );
    }
};
window.app.beta.init();

// ==========================================
// 100% DYNAMIC 2D PRESSED-CORNER PHYSICS ENGINE (OPEN, ZERO HARDCODED IDS, ZERO INLINE OVERRIDES)
// Computes real 2D bounding-box adjacency and sets open CSS custom properties (--pc-tl/tr/br/bl)
// ==========================================
(function initDynamicPressedCorners() {
    const CANDIDATE_SELECTOR = 'button, a, [role="button"], .page-btn, .pref-option, .donate-preset-btn, .route-selector-item, .route-stop-card';
    const EXCLUDE_SELECTOR = '.rounded-full, .underline, .dots, .filter-menu *, .dropdown-menu *, .suggestion-box *, footer *, .leaflet-control-container *, .leaflet-popup *, [data-pc-ignore], [data-pc-ignore] *';
    const LAYER_SELECTOR = '[role="dialog"], [id$="-modal"], aside, nav';

    // Tight physical touch threshold: catches 0px..6px pressed groups (gap-1 = 4px, gap-1.5 = 6px) without false-triggering on separated 8px+/12px+ elements
    const GAP_MAX = 6;
    const CORNER_TOL = 8;
    let _rafId = 0;
    let _timerId = 0;

    function getVisualLayer(el) {
        const named = el.closest(LAYER_SELECTOR);
        if (named) return named;
        // Isolate any position:fixed / position:sticky floating cluster into its own layer generically
        let cur = el;
        while (cur && cur !== document.body && cur !== document.documentElement) {
            const pos = window.getComputedStyle(cur).position;
            if (pos === 'fixed' || pos === 'sticky') return cur;
            cur = cur.parentElement;
        }
        return document.body;
    }

    function isLayoutGroup(el) {
        if (!el || el === document.body || el === document.documentElement) return false;
        const tag = el.tagName;
        if (tag === 'MAIN' || tag === 'SECTION' || tag === 'FORM' || tag === 'ARTICLE') return false;
        const d = window.getComputedStyle(el).display;
        return d === 'flex' || d === 'inline-flex' || d === 'grid' || d === 'inline-grid';
    }

    // Two controls belong to the same pressed-corner group only if they are direct siblings
    // OR at most 1 wrapper level apart inside a shared flex/grid control group.
    function areSameControlGroup(a, b) {
        const pa = a.parentElement;
        const pb = b.parentElement;
        if (!pa || !pb) return false;
        if (pa === pb) return true;
        const gpa = pa.parentElement;
        const gpb = pb.parentElement;
        if (gpa && gpa === pb && isLayoutGroup(pb)) return true;
        if (gpb && gpb === pa && isLayoutGroup(pa)) return true;
        if (gpa && gpa === gpb && isLayoutGroup(gpa)) return true;
        return false;
    }

    function isBoxControl(el, rect) {
        if (el.matches(EXCLUDE_SELECTOR)) return false;
        // Exclude media/photo/banner cards and oversized link/role-button cards - only real button-like controls press corners
        if (el.tagName === 'A' && (rect.height > 88 || el.querySelector('img, picture, video, canvas, table'))) return false;
        if (el.getAttribute('role') === 'button' && rect.height > 88 && !el.matches('.pref-option, .donate-preset-btn, .route-selector-item, .route-stop-card')) return false;
        const cs = window.getComputedStyle(el);
        if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) === 0) return false;
        // Skip circular / full-pill buttons even when styled inline without .rounded-full
        if (!el.hasAttribute('data-pc')) {
            const tlRad = parseFloat(cs.borderTopLeftRadius) || 0;
            if (tlRad >= Math.min(rect.width, rect.height) / 2 - 1) return false;
        }
        const hasBg = cs.backgroundColor && cs.backgroundColor !== 'rgba(0, 0, 0, 0)' && cs.backgroundColor !== 'transparent';
        const hasBorder = parseFloat(cs.borderTopWidth) > 0 && cs.borderTopStyle !== 'none';
        return hasBg || hasBorder;
    }

    function clearCorners(el) {
        if (el._pcMask === 0 && !el.hasAttribute('data-pc')) return;
        el._pcMask = 0;
        el.removeAttribute('data-pc');
        el.style.removeProperty('--pc-tl');
        el.style.removeProperty('--pc-tr');
        el.style.removeProperty('--pc-br');
        el.style.removeProperty('--pc-bl');
    }

    function syncPressedCorners() {
        _rafId = 0;
        const nodes = document.querySelectorAll(CANDIDATE_SELECTOR);
        if (!nodes.length) return;

        // 1. Batch-read geometry grouped by open visual layer
        const groups = new Map();
        for (let i = 0; i < nodes.length; i++) {
            const el = nodes[i];
            const r = el.getBoundingClientRect();
            if (r.width < 20 || r.height < 20 || !isBoxControl(el, r)) {
                clearCorners(el);
                continue;
            }
            const layer = getVisualLayer(el);
            let list = groups.get(layer);
            if (!list) {
                list = [];
                groups.set(layer, list);
            }
            list.push({ el, l: r.left, r: r.right, t: r.top, b: r.bottom, tl: 0, tr: 0, br: 0, bl: 0 });
        }

        // 2. Compute true 2D per-corner physical contact inside each layer & control group
        // A corner is ONLY pressed if an adjacent sibling in the same group actually covers that corner's edge.
        for (const list of groups.values()) {
            const n = list.length;
            for (let i = 0; i < n; i++) {
                const a = list[i];
                for (let j = i + 1; j < n; j++) {
                    const b = list[j];
                    if (a.el.contains(b.el) || b.el.contains(a.el)) continue;
                    if (!areSameControlGroup(a.el, b.el)) continue;

                    // Horizontal adjacency (left <-> right)
                    const vOverlap = Math.min(a.b, b.b) - Math.max(a.t, b.t);
                    if (vOverlap > 12) {
                        const dxAB = b.l - a.r;
                        if (dxAB >= -2 && dxAB <= GAP_MAX) {
                            if (b.t <= a.t + CORNER_TOL && b.b >= a.t + 6) a.tr = 1;
                            if (b.b >= a.b - CORNER_TOL && b.t <= a.b - 6) a.br = 1;
                            if (a.t <= b.t + CORNER_TOL && a.b >= b.t + 6) b.tl = 1;
                            if (a.b >= b.b - CORNER_TOL && a.t <= b.b - 6) b.bl = 1;
                        } else {
                            const dxBA = a.l - b.r;
                            if (dxBA >= -2 && dxBA <= GAP_MAX) {
                                if (a.t <= b.t + CORNER_TOL && a.b >= b.t + 6) b.tr = 1;
                                if (a.b >= b.b - CORNER_TOL && a.t <= b.b - 6) b.br = 1;
                                if (b.t <= a.t + CORNER_TOL && b.b >= a.t + 6) a.tl = 1;
                                if (b.b >= a.b - CORNER_TOL && b.t <= a.b - 6) a.bl = 1;
                            }
                        }
                    }

                    // Vertical adjacency (top <-> bottom)
                    const hOverlap = Math.min(a.r, b.r) - Math.max(a.l, b.l);
                    if (hOverlap > 12) {
                        const dyAB = b.t - a.b;
                        if (dyAB >= -2 && dyAB <= GAP_MAX) {
                            if (b.l <= a.l + CORNER_TOL && b.r >= a.l + 6) a.bl = 1;
                            if (b.r >= a.r - CORNER_TOL && b.l <= a.r - 6) a.br = 1;
                            if (a.l <= b.l + CORNER_TOL && a.r >= b.l + 6) b.tl = 1;
                            if (a.r >= b.r - CORNER_TOL && a.l <= b.r - 6) b.tr = 1;
                        } else {
                            const dyBA = a.t - b.b;
                            if (dyBA >= -2 && dyBA <= GAP_MAX) {
                                if (a.l <= b.l + CORNER_TOL && a.r >= b.l + 6) b.bl = 1;
                                if (a.r >= b.r - CORNER_TOL && a.l <= b.r - 6) b.br = 1;
                                if (b.l <= a.l + CORNER_TOL && b.r >= a.l + 6) a.tl = 1;
                                if (b.r >= a.r - CORNER_TOL && b.l <= a.r - 6) a.tr = 1;
                            }
                        }
                    }
                }
            }

            // 3. Publish open CSS custom properties (--pc-*) only when corner mask changed
            for (let i = 0; i < n; i++) {
                const it = list[i];
                const mask = (it.tl << 3) | (it.tr << 2) | (it.br << 1) | it.bl;
                if (it.el._pcMask === mask) continue;
                it.el._pcMask = mask;
                if (mask === 0) {
                    clearCorners(it.el);
                } else {
                    it.el.setAttribute('data-pc', '');
                    it.el.style.setProperty('--pc-tl', it.tl ? 'var(--radius-xs)' : 'var(--glass-radius)');
                    it.el.style.setProperty('--pc-tr', it.tr ? 'var(--radius-xs)' : 'var(--glass-radius)');
                    it.el.style.setProperty('--pc-br', it.br ? 'var(--radius-xs)' : 'var(--glass-radius)');
                    it.el.style.setProperty('--pc-bl', it.bl ? 'var(--radius-xs)' : 'var(--glass-radius)');
                }
            }
        }
    }

    function scheduleSync(delayMs = 0) {
        if (delayMs > 0) {
            if (_timerId) clearTimeout(_timerId);
            _timerId = setTimeout(() => {
                _timerId = 0;
                if (!_rafId) _rafId = requestAnimationFrame(syncPressedCorners);
            }, delayMs);
            return;
        }
        if (!_rafId) _rafId = requestAnimationFrame(syncPressedCorners);
    }

    if (window.app && window.app.ui) {
        window.app.ui.syncPressedCorners = () => scheduleSync(0);
    }

    window.addEventListener('resize', () => scheduleSync(50), { passive: true });
    window.addEventListener('load', () => scheduleSync(60));
    document.addEventListener('transitionend', () => scheduleSync(60), { passive: true });

    const startObserver = () => {
        if (!document.body) return;
        const obs = new MutationObserver((mutations) => {
            for (let i = 0; i < mutations.length; i++) {
                const m = mutations[i];
                if (m.type === 'attributes' && m.attributeName === 'data-pc') continue;
                scheduleSync(45);
                return;
            }
        });
        obs.observe(document.body, {
            childList: true,
            subtree: true,
            attributes: true,
            attributeFilter: ['class', 'hidden']
        });
        scheduleSync(60);
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', startObserver);
    } else {
        startObserver();
    }
})();

// ==========================================
// LAZY CHUNK LOADER (Code-Splitting)
// ==========================================
(function () {
    const _loaded = new Set();
    const _inflight = new Map();

    function ensure(name) {
        if (_loaded.has(name)) return Promise.resolve(true);
        if (_inflight.has(name)) return _inflight.get(name);

        const manifest = window.__VNBA_CHUNKS__ || {};
        const src = manifest[name];
        if (!src) {
            _loaded.add(name);
            return Promise.resolve(true);
        }

        const p = new Promise((resolve, reject) => {
            const s = document.createElement('script');
            s.src = src;
            s.async = true;
            s.onload = () => {
                _loaded.add(name);
                _inflight.delete(name);
                resolve(true);
            };
            s.onerror = () => {
                _inflight.delete(name);
                reject(new Error(`Failed to load chunk: ${name}`));
            };
            document.head.appendChild(s);
        });
        _inflight.set(name, p);
        return p;
    }

    function makeStub(chunkName, propName, asyncMethods, noopIfUnloaded = []) {
        if (window.app[propName]) return;
        const stub = { __isLazyStub: true };
        asyncMethods.forEach((m) => {
            stub[m] = function (...args) {
                return ensure(chunkName).then(() => {
                    const target = window.app[propName];
                    if (target && !target.__isLazyStub && typeof target[m] === 'function') {
                        return target[m](...args);
                    }
                });
            };
        });
        noopIfUnloaded.forEach((m) => {
            stub[m] = function (...args) {
                if (!_loaded.has(chunkName)) return;
                const target = window.app[propName];
                if (target && !target.__isLazyStub && typeof target[m] === 'function') {
                    return target[m](...args);
                }
            };
        });
        window.app[propName] = stub;
    }

    window.app.chunks = {
        ensure,
        isLoaded: (name) => _loaded.has(name)
    };

    // Transparent lazy stubs for cross-module calls before a chunk is downloaded
    makeStub('admin', 'admin', ['openZoom', 'closeZoom', 'logAction', 'checkNotification', 'refreshCounts', 'loadTab']);
    makeStub('admin', 'achievement', ['open', 'close', 'switchTab', 'load']);
    makeStub('map', 'map', ['init', 'startLocation', 'getPointInZones'], ['stopLocation']);
    makeStub('exhibition', 'exhibition', ['load', 'enterDarkMode'], ['leaveDarkMode']);
    makeStub('route_recap', 'routeRecap', ['openPage', 'loadBannerBg']);
    makeStub('poster_studio', 'posterStudio', ['mount']);
    makeStub('hbds_map', 'hbdsMap', ['init']);
})();

// ==========================================
// CLIENT ERROR TRACKER -> DISCORD (/api/client-error)
// ==========================================
(function () {
    const MAX_PER_SESSION = 5;
    const _sentFingerprints = new Set();
    let _sentCount = 0;

    const NOISE_RE = /ResizeObserver loop|chrome-extension:\/\/|moz-extension:\/\/|safari-extension:\/\/|webkit-masked-url|Blocked a frame with origin .* from accessing a cross-origin frame|Error invoking postMessage: Java object is gone|_AutofillCallbackHandler|iabjs:\/\/|zaloJSV2/i;

    function report(type, message, stack) {
        try {
            if (_sentCount >= MAX_PER_SESSION) return;
            if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
            const msg = String(message || '').trim().slice(0, 500);
            const stk = String(stack || '').trim().slice(0, 1500);
            if (!msg) return;
            if (msg === 'Script error.' && !stk) return;
            if (NOISE_RE.test(msg) || NOISE_RE.test(stk)) return;

            const path = (window.location && window.location.pathname) ? window.location.pathname : '/';
            const fp = `${type}|${path}|${msg.slice(0, 120)}`;
            if (_sentFingerprints.has(fp)) return;
            _sentFingerprints.add(fp);
            _sentCount += 1;

            const payload = JSON.stringify({
                type,
                message: msg,
                stack: stk,
                url: window.location ? (window.location.pathname + window.location.search).slice(0, 300) : '/',
                build: window.__VNBA_BUILD_HASH__ || 'unknown',
                userId: (window.app && window.app.user && window.app.user.id) ? window.app.user.id : 'guest'
            });

            if (navigator.sendBeacon) {
                const blob = new Blob([payload], { type: 'application/json' });
                if (navigator.sendBeacon('/api/client-error', blob)) return;
            }
            fetch('/api/client-error', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: payload,
                keepalive: true
            }).catch(() => {});
        } catch (_) {}
    }

    window.addEventListener('error', (event) => {
        if (!event) return;
        const err = event.error;
        const msg = event.message || (err && err.message) || 'Uncaught error';
        const stack = (err && err.stack) || (event.filename ? `${event.filename}:${event.lineno}:${event.colno}` : '');
        report('window.onerror', msg, stack);
    });

    window.addEventListener('unhandledrejection', (event) => {
        if (!event) return;
        const reason = event.reason;
        let msg = 'Unhandled promise rejection';
        let stack = '';
        if (reason instanceof Error) {
            msg = `${reason.name}: ${reason.message}`;
            stack = reason.stack || '';
        } else if (typeof reason === 'string') {
            msg = reason;
        } else if (reason && typeof reason === 'object') {
            msg = reason.message || JSON.stringify(reason).slice(0, 300);
            stack = reason.stack || '';
        }
        report('unhandledrejection', msg, stack);
    });

    window.app.errorTracker = { report };
})();
