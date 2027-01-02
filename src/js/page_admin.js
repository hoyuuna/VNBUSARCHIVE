Object.assign(window.app, {
    admin: {
                adminInterval: null,
                commentsData: { data: [], page: 1 },
                is3x3Enabled: localStorage.getItem('vbs_admin_grid_3x3') === 'true',
                rulerMode: (() => {
                    const saved = localStorage.getItem('vbs_admin_ruler_mode');
                    if (saved !== null) {
                        const val = parseInt(saved, 10);
                        if (!isNaN(val) && val >= 0 && val <= 3) return val;
                    }
                    return localStorage.getItem('vbs_admin_ruler_horiz') === 'true' ? 2 : 0;
                })(),
                get isRulerEnabled() {
                    return this.rulerMode === 2 || this.rulerMode === 3;
                },
                set isRulerEnabled(val) {
                    this.rulerMode = val ? 2 : 0;
                },
                isHideMineEnabled: localStorage.getItem('vbs_admin_hide_mine') === 'true',
                routePathPreviewMap: {},
                previewRoutePath: (reqId, dir = 'forward') => {
                    const item = app.admin.routePathPreviewMap?.[reqId];
                    if (!item || !app.routePath) return;
                    // Sao lưu lại trạng thái trước khi mở preview từ trang admin để khi đóng không ghi đè dữ liệu của tuyến hiện tại
                    const prevRouteData = app.routePath.currentRouteData;
                    const prevRouteName = app.routePath.currentRouteName;
                    const prevProvince = app.routePath.currentProvince;

                    app.routePath.currentRouteName = item.routeName || '';
                    app.routePath.currentRouteData = { metadata: { route_paths: item.paths } };
                    app.routePath.viewDirection = dir;
                    app.routePath._previewOriginBackup = { prevRouteData, prevRouteName, prevProvince };
                    app.routePath.openExpandedView();
                },
                toggle3x3Grid: () => {
                    app.admin.is3x3Enabled = !app.admin.is3x3Enabled;
                    localStorage.setItem('vbs_admin_grid_3x3', app.admin.is3x3Enabled ? 'true' : 'false');
                    app.admin.update3x3UI();
                },
                toggleRuler: () => {
                    app.admin.rulerMode = ((app.admin.rulerMode || 0) + 1) % 4;
                    localStorage.setItem('vbs_admin_ruler_mode', app.admin.rulerMode);
                    localStorage.setItem('vbs_admin_ruler_horiz', (app.admin.rulerMode === 2 || app.admin.rulerMode === 3) ? 'true' : 'false');
                    app.admin.updateRulerUI();
                },
                toggleHideMine: () => {
                    app.admin.isHideMineEnabled = !app.admin.isHideMineEnabled;
                    localStorage.setItem('vbs_admin_hide_mine', app.admin.isHideMineEnabled ? 'true' : 'false');
                    app.admin.updateHideMineUI();
                    app.admin.checkNotification();
                },

                // ================= MANAGER EDIT PHOTO =================
                openEditPhotoModal: async () => {
                    if (!app.currentPhoto) return;
                    document.querySelectorAll('#manager-blur-container .blur-panel').forEach(p => p.remove());
                    app.admin.updateManagerBlurList();
                    const img = document.getElementById('manager-blur-img');
                    img.crossOrigin = "anonymous";
                    img.src = app.utils.getProxiedUrl(app.currentPhoto.url);
                    
                    const modal = document.getElementById('manager-edit-modal');
                    const content = document.getElementById('manager-edit-content');
                    
                    modal.classList.remove('hidden');
                    setTimeout(() => {
                        content.classList.remove('opacity-0', 'scale-95');
                        content.classList.add('opacity-100', 'scale-100');
                    }, 10);
                    
                    setTimeout(() => {
                                content.querySelectorAll('textarea.resize-y').forEach(ta => {
                                    ta.style.height = 'auto';
                                    ta.style.height = (ta.scrollHeight + (ta.offsetHeight - ta.clientHeight)) + 'px';
                                });
                            }, 150);
                    
                    if (app.ui && app.ui.lockScroll) app.ui.lockScroll();
                },
                closeEditPhotoModal: () => {
                    const modal = document.getElementById('manager-edit-modal');
                    const content = document.getElementById('manager-edit-content');
                    
                    content.classList.remove('opacity-100', 'scale-100');
                    content.classList.add('opacity-0', 'scale-95');
                    
                    setTimeout(() => {
                        modal.classList.add('hidden');
                        document.getElementById('manager-blur-img').src = '';
                        document.querySelectorAll('#manager-blur-container .blur-panel').forEach(p => p.remove());
                        app.admin.updateManagerBlurList();
                        if (app.ui && app.ui.unlockScroll) app.ui.unlockScroll();
                    }, 200);
                },
                removeManagerBlurPanel: (id) => {
                    const panel = document.getElementById(id);
                    if (panel) panel.remove();
                    app.admin.updateManagerBlurList();
                },
                buildManagerBlurPanel: (opts) => {
                    const container = document.getElementById('manager-blur-container');
                    if (!container) return null;
                    const { left, top, width, height } = opts || {};
                    const id = 'mgr-blur-' + Date.now() + '-' + Math.floor(Math.random() * 1000);
                    const panel = document.createElement('div');
                    document.querySelectorAll('#manager-blur-container .blur-panel').forEach(p => p.classList.remove('active'));
                    panel.className = 'blur-panel active';
                    panel.id = id;
                    if (left != null) panel.style.left = left + 'px';
                    if (top != null) panel.style.top = top + 'px';
                    if (width != null) panel.style.width = width + 'px';
                    if (height != null) panel.style.height = height + 'px';
                    panel.innerHTML = `
                        <button type="button" class="delete-blur" onclick="app.admin.removeManagerBlurPanel('${id}')" title="Xóa vùng này"><i class="fa-solid fa-xmark"></i></button>
                        <button type="button" class="move-blur" title="Giữ và kéo để di chuyển vùng làm mờ"><i class="fa-solid fa-arrows-up-down-left-right"></i></button>
                        <div class="resize-handle" style="position: absolute; bottom: 0; right: 0; width: 20px; height: 20px; cursor: nwse-resize; z-index: 10;" title="Kéo để đổi kích thước"></div>
                    `;
                    const selectPanel = (e) => {
                        if (!panel.classList.contains('active')) {
                            document.querySelectorAll('#manager-blur-container .blur-panel').forEach(p => p.classList.remove('active'));
                            panel.classList.add('active');
                        }
                    };
                    let isDragging = false;
                    let dragStartX, dragStartY, initialLeft, initialTop;
                    const updateButtonsPosition = () => {
                        const deleteBtn = panel.querySelector('.delete-blur');
                        const moveBtn = panel.querySelector('.move-blur');
                        if (!deleteBtn || !moveBtn || !container) return;
                        if (panel.offsetTop + panel.offsetHeight > container.offsetHeight - 46) moveBtn.classList.add('flip-top'); else moveBtn.classList.remove('flip-top');
                        if (panel.offsetTop < 18) deleteBtn.classList.add('flip-bottom'); else deleteBtn.classList.remove('flip-bottom');
                        if (panel.offsetLeft + panel.offsetWidth > container.offsetWidth - 18) deleteBtn.classList.add('inside-right'); else deleteBtn.classList.remove('inside-right');
                    };
                    const startDrag = (e) => {
                        selectPanel(e);
                        if (e.target.closest('.delete-blur') || e.target.closest('.resize-handle')) return;
                        e.stopPropagation();
                        if (e.type === 'touchstart') e.preventDefault();
                        isDragging = true;
                        dragStartX = e.clientX || (e.touches && e.touches[0].clientX);
                        dragStartY = e.clientY || (e.touches && e.touches[0].clientY);
                        initialLeft = panel.offsetLeft;
                        initialTop = panel.offsetTop;
                    };
                    panel.addEventListener('mousedown', startDrag);
                    panel.addEventListener('touchstart', startDrag, { passive: false });
                    let isResizing = false;
                    let resizeStartX, resizeStartY, initialWidth, initialHeight;
                    const resizeHandle = panel.querySelector('.resize-handle');
                    const startResize = (e) => {
                        selectPanel(e);
                        e.stopPropagation();
                        if (e.type === 'touchstart') e.preventDefault();
                        isResizing = true;
                        resizeStartX = e.clientX || (e.touches && e.touches[0].clientX);
                        resizeStartY = e.clientY || (e.touches && e.touches[0].clientY);
                        initialWidth = panel.offsetWidth;
                        initialHeight = panel.offsetHeight;
                        initialLeft = panel.offsetLeft;
                        initialTop = panel.offsetTop;
                    };
                    resizeHandle.addEventListener('mousedown', startResize);
                    resizeHandle.addEventListener('touchstart', startResize, { passive: false });
                    const onMove = (clientX, clientY) => {
                        if (isDragging) {
                            const dx = clientX - dragStartX;
                            const dy = clientY - dragStartY;
                            let newLeft = initialLeft + dx;
                            let newTop = initialTop + dy;
                            const maxLeft = container.offsetWidth - panel.offsetWidth;
                            const maxTop = container.offsetHeight - panel.offsetHeight;
                            panel.style.left = Math.max(0, Math.min(newLeft, maxLeft)) + 'px';
                            panel.style.top = Math.max(0, Math.min(newTop, maxTop)) + 'px';
                            updateButtonsPosition();
                        } else if (isResizing) {
                            const dx = clientX - resizeStartX;
                            const dy = clientY - resizeStartY;
                            let newWidth = initialWidth + dx;
                            let newHeight = initialHeight + dy;
                            let newLeft = initialLeft;
                            let newTop = initialTop;
                            if (newWidth < 0) { newLeft = initialLeft + newWidth; newWidth = Math.abs(newWidth); }
                            if (newHeight < 0) { newTop = initialTop + newHeight; newHeight = Math.abs(newHeight); }
                            if (newLeft < 0) { newWidth += newLeft; newLeft = 0; }
                            if (newTop < 0) { newHeight += newTop; newTop = 0; }
                            if (newLeft + newWidth > container.offsetWidth) newWidth = container.offsetWidth - newLeft;
                            if (newTop + newHeight > container.offsetHeight) newHeight = container.offsetHeight - newTop;
                            panel.style.left = newLeft + 'px';
                            panel.style.top = newTop + 'px';
                            panel.style.width = newWidth + 'px';
                            panel.style.height = newHeight + 'px';
                            updateButtonsPosition();
                        }
                    };
                    const handleMouseMove = (e) => { if (isDragging || isResizing) { e.preventDefault(); onMove(e.clientX, e.clientY); } };
                    const handleTouchMove = (e) => { if (isDragging || isResizing) { e.preventDefault(); onMove(e.touches[0].clientX, e.touches[0].clientY); } };
                    const endAction = () => { if (isDragging || isResizing) updateButtonsPosition(); isDragging = false; isResizing = false; };
                    document.addEventListener('mousemove', handleMouseMove);
                    document.addEventListener('touchmove', handleTouchMove, { passive: false });
                    document.addEventListener('mouseup', endAction);
                    document.addEventListener('touchend', endAction);
                    document.addEventListener('mousedown', (e) => { if (!panel.contains(e.target) && !e.target.closest('#btn-manager-add-blur')) panel.classList.remove('active'); });
                    document.addEventListener('touchstart', (e) => { if (!panel.contains(e.target) && !e.target.closest('#btn-manager-add-blur')) panel.classList.remove('active'); });
                    container.appendChild(panel);
                    updateButtonsPosition();
                    app.admin.updateManagerBlurList();
                    return id;
                },
                performAddBlurPanel: () => {
                    const container = document.getElementById('manager-blur-container');
                    if (!container) return;
                    const cw = container.clientWidth || 320;
                    const ch = container.clientHeight || 240;
                    const width = Math.min(80, Math.round(cw * 0.25));
                    const height = Math.min(50, Math.round(ch * 0.2));
                    app.admin.buildManagerBlurPanel({
                        left: Math.round(cw * 0.4),
                        top: Math.round(ch * 0.4),
                        width,
                        height
                    });
                },
                removeManagerBlurPanelByIndex: (index) => {
                    const panels = Array.from(document.querySelectorAll('#manager-blur-container .blur-panel'));
                    if (panels[index]) panels[index].remove();
                    app.admin.updateManagerBlurList();
                },
                duplicateManagerBlurPanelByIndex: (index) => {
                    const panels = Array.from(document.querySelectorAll('#manager-blur-container .blur-panel'));
                    if (panels[index]) {
                        const source = panels[index];
                        const left = parseFloat(source.style.left) || 0;
                        const top = parseFloat(source.style.top) || 0;
                        const width = parseFloat(source.style.width) || 50;
                        const height = parseFloat(source.style.height) || 50;
                        const container = document.getElementById('manager-blur-container');
                        const cw = container ? (container.clientWidth || 320) : 320;
                        const ch = container ? (container.clientHeight || 240) : 240;
                        let newLeft = left + 20;
                        let newTop = top + 20;
                        if (newLeft + width > cw) newLeft = left - 20;
                        if (newTop + height > ch) newTop = top - 20;
                        app.admin.buildManagerBlurPanel({
                            left: newLeft,
                            top: newTop,
                            width,
                            height
                        });
                    }
                },
                                updateManagerBlurList: () => {
                    const panels = document.querySelectorAll('#manager-blur-container .blur-panel');
                    const count = panels.length;
                    const btn = document.getElementById('btn-manager-add-blur');
                    if (btn) {
                        btn.innerHTML = `<i class="fa-solid fa-plus"></i> Thêm vùng làm mờ (${count})`;
                    }
                    const list = document.getElementById('manager-blur-list');
                    if (list) {
                        if (count === 0) {
                            list.innerHTML = `<p class="text-[11px] text-muted-foreground font-medium text-center py-1">Chưa có vùng làm mờ nào.</p>`;
                        } else {
                            let html = '';
                            for (let i = 0; i < count; i++) {
                                html += `<div class="flex items-center justify-between gap-2 bg-card border border-border rounded-lg px-3 py-2">
                                    <span class="text-[11px] font-bold text-foreground truncate flex-1"><i class="fa-solid fa-droplet-slash mr-1.5 text-muted-foreground"></i>Vùng ${i + 1}</span>
                                    <div class="flex items-center gap-1.5">
                                        <button type="button" onclick="app.admin.duplicateManagerBlurPanelByIndex(${i})" class="shrink-0 flex items-center justify-center w-7 h-7 rounded-md bg-card border border-border text-foreground hover:bg-black hover:text-white hover:border-ring transition" title="Nhân bản vùng này"><i class="fa-solid fa-copy text-xs"></i></button>
                                        <button type="button" onclick="app.admin.removeManagerBlurPanelByIndex(${i})" class="shrink-0 flex items-center justify-center w-7 h-7 rounded-md bg-card border border-border text-foreground hover:bg-black hover:text-white hover:border-ring transition" title="Xóa vùng này"><i class="fa-solid fa-xmark text-xs"></i></button>
                                    </div>
                                </div>`;
                            }
                            list.innerHTML = html;
                        }
                    }
                },
                saveEditPhotoBlur: async () => {
                    if (!app.currentPhoto) return;
                    const btn = document.getElementById('btn-manager-save-blur');
                    const origHtml = btn.innerHTML;
                    btn.innerHTML = '<span class="tracker-dots tracker-dots-sm" aria-hidden="true"><span></span><span></span><span></span></span> Đang xử lý...';
                    btn.disabled = true;

                    try {
                        const imgEl = document.getElementById('manager-blur-img');
                        const blurPanels = document.querySelectorAll('#manager-blur-container .blur-panel');
                        
                        const canvas = document.createElement('canvas');
                        const ctx = canvas.getContext('2d');
                        const width = imgEl.naturalWidth;
                        const height = imgEl.naturalHeight;
                        canvas.width = width;
                        canvas.height = height;
                        
                        ctx.drawImage(imgEl, 0, 0, width, height);

                        if (blurPanels.length > 0) {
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

                        // Nén WebP trực tiếp từ Canvas để chống suy hao chất lượng (Generation Loss)
                        const blob = await app.utils.compressToSizeLoop(canvas, 'image/webp', 500);

                        const sessionRes = await window.sb.auth.getSession();
                        const token = sessionRes.data.session?.access_token;
                        
                        const formData = new FormData();
                        formData.append('photoId', app.currentPhoto.id);
                        formData.append('file', blob, 'edited.webp');

                        const res = await fetch('/api/admin/replace-image', {
                            method: 'POST',
                            headers: { 'Authorization': `Bearer ${token}` },
                            body: formData
                        });

                        const result = await res.json();
                        if (!result.success) throw new Error(result.error);

                        app.toast.show('success', 'Đã lưu chỉnh sửa', 'Ảnh đã được làm mờ và cập nhật thành công!');
                        
                        app.currentPhoto.url = result.url;
                        
                        app.admin.closeEditPhotoModal();
                        
                        const detailImg = document.getElementById('detail-img');
                        if (detailImg) detailImg.src = app.utils.getProxiedUrl(result.url);

                        app.views.loadHome();
                    } catch (e) {
                        app.ui.showAlert('Lỗi: ' + (e.message || '').replace('BLIND_WM_ERROR:', ''));
                    } finally {
                        btn.innerHTML = origHtml;
                        btn.disabled = false;
                    }
                },
                // ================= HISTOGRAM HELPER METHODS =================
                histogramCache: {},
                histogramMode: {},
                computeHistogramData: (img) => {
                    return app.utils.computeHistogramData(img);
                },
                drawHistogram: (photoId, data, mode = null) => {
                    const canvas = document.getElementById(`adm-hist-canvas-${photoId}`);
                    if (!canvas) return;
                    
                    const loadingEl = document.getElementById(`adm-hist-loading-${photoId}`);
                    if (loadingEl) loadingEl.classList.add('hidden');
                    
                    if (!app.admin.histogramMode) app.admin.histogramMode = {};
                    const activeMode = mode || app.admin.histogramMode[photoId] || 'luma';
                    app.admin.histogramMode[photoId] = activeMode;
                    
                    const btnLuma = document.getElementById(`adm-hist-btn-luma-${photoId}`);
                    const btnRgb = document.getElementById(`adm-hist-btn-rgb-${photoId}`);
                    if (btnLuma && btnRgb) {
                        if (activeMode === 'luma') {
                            btnLuma.className = "text-[10px] font-bold px-2 py-0.5 rounded border border-border bg-black text-white transition whitespace-nowrap";
                            btnRgb.className = "text-[10px] font-bold px-2 py-0.5 rounded border border-border bg-card text-foreground hover:bg-accent transition whitespace-nowrap";
                        } else {
                            btnRgb.className = "text-[10px] font-bold px-2 py-0.5 rounded border border-border bg-black text-white transition whitespace-nowrap";
                            btnLuma.className = "text-[10px] font-bold px-2 py-0.5 rounded border border-border bg-card text-foreground hover:bg-accent transition whitespace-nowrap";
                        }
                    }
                    
                    app.utils.drawHistogramCanvas(canvas, data, activeMode);
                    
                    const avgEl = document.getElementById(`adm-hist-avg-${photoId}`);
                    const shadowEl = document.getElementById(`adm-hist-shadow-${photoId}`);
                    const highEl = document.getElementById(`adm-hist-high-${photoId}`);
                    const diagEl = document.getElementById(`adm-hist-diag-${photoId}`);
                    
                    const avgPct = Math.round((data.avgLuma / 255) * 100);
                    if (avgEl) avgEl.innerText = `${avgPct}%`;
                    if (shadowEl) {
                        shadowEl.innerText = `${data.shadowPercent.toFixed(1)}%`;
                        if (data.shadowPercent > 18) shadowEl.className = "text-xs font-bold text-red-600 font-mono";
                        else shadowEl.className = "text-xs font-bold text-foreground font-mono";
                    }
                    if (highEl) {
                        highEl.innerText = `${data.highlightPercent.toFixed(1)}%`;
                        if (data.highlightPercent > 5) highEl.className = "text-xs font-bold text-red-600 font-mono";
                        else highEl.className = "text-xs font-bold text-foreground font-mono";
                    }
                    if (diagEl) {
                        const lightIssues = [];
                        let isSevere = false;
                        const shadowZonePct = data.shadowZonePct || 0;
                        const deepShadowPct = data.deepShadowPct || 0;
                        const midZonePct = data.midZonePct || 0;
                        const highlightZonePct = data.highlightZonePct || 0;
                        const p50 = data.p50 || 128;
                        const dynamicSpan = data.dynamicSpan || 150;
                        const centerLuma = data.centerLuma !== undefined ? data.centerLuma : data.avgLuma;
                        const centerShadowPct = data.centerShadowPct || 0;
                        const centerHighlightPct = data.centerHighlightPct || 0;
                        const topLuma = data.topLuma !== undefined ? data.topLuma : data.avgLuma;

                        // 1. Cháy sáng thân xe vs Cháy sáng bầu trời
                        if (centerHighlightPct > 4.5 || (centerLuma > 165 && data.highlightPercent > 5.0)) {
                            lightIssues.push("Cháy sáng thân xe");
                            if (centerHighlightPct > 8.0 || centerLuma > 185) isSevere = true;
                        } else if (data.highlightPercent > 3.5) {
                            lightIssues.push("Cháy sáng vùng trời / hậu cảnh");
                        }

                        // 2. Cháy tối thân xe vs Vùng tối tự nhiên của lốp xe/mặt đường
                        if (centerShadowPct > 18.0 || data.shadowPercent > 22.0) {
                            lightIssues.push("Cháy tối thân xe");
                            if (centerShadowPct > 30.0 || data.shadowPercent > 32.0) isSevere = true;
                        }

                        // 3. Ảnh ngược sáng (Backlit)
                        const isBacklit = (centerLuma < 85 || p50 < 82) && (topLuma > 165 || highlightZonePct > 7) && (shadowZonePct > 1.3 * midZonePct);
                        if (isBacklit) {
                            lightIssues.push("Ảnh bị ngược sáng");
                            if (centerLuma < 65 || p50 < 68) isSevere = true;
                        } else if (centerLuma < 75 && shadowZonePct > 50 && highlightZonePct <= 7) {
                            // 4. Thiếu sáng tổng thể
                            lightIssues.push("Ảnh thiếu sáng");
                            if (centerLuma < 58 || p50 < 60) isSevere = true;
                        } else if (avgPct < 28 && data.shadowPercent <= 16.0) {
                            lightIssues.push("Ảnh tối");
                        }

                        // 5. Quá sáng
                        if (centerLuma > 158 && highlightZonePct > 35 && data.highlightPercent <= 3.5) {
                            lightIssues.push("Ảnh quá sáng");
                        }

                        // 6. Chênh sáng gắt / bóng đổ sâu (Chụp trưa nắng gắt)
                        if (highlightZonePct > 20 && shadowZonePct > 32 && midZonePct < 30) {
                            lightIssues.push("Độ tương phản gắt");
                        }

                        // 7. Đục mờ / thiếu tương phản (Thời tiết mù / mưa)
                        if (shadowZonePct < 8 && highlightZonePct < 8 && dynamicSpan < 85) {
                            lightIssues.push("Thiếu tương phản");
                        }

                        if (lightIssues.length === 0) {
                            diagEl.innerHTML = `<span class="inline-flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400"><i class="fa-solid fa-circle-check"></i> Ánh sáng: Đo sáng tốt</span>`;
                        } else if (isSevere) {
                            diagEl.innerHTML = `<span class="inline-flex items-center gap-1.5 text-red-600 dark:text-red-400"><i class="fa-solid fa-circle-exclamation"></i> Ánh sáng: ${app.utils.escapeHtml(lightIssues.join(' • '))}</span>`;
                        } else {
                            diagEl.innerHTML = `<span class="inline-flex items-center gap-1.5 text-amber-600 dark:text-amber-400"><i class="fa-solid fa-triangle-exclamation"></i> Ánh sáng: ${app.utils.escapeHtml(lightIssues.join(' • '))}</span>`;
                        }
                    }
                    const colorDiagEl = document.getElementById(`adm-hist-color-diag-${photoId}`);
                    if (colorDiagEl) {
                        const avgR = data.avgR || 128;
                        const avgG = data.avgG || 128;
                        const avgB = data.avgB || 128;
                        const avgSat = data.avgSat || 0;
                        const neutralPixels = data.neutralPixels || 0;
                        const neutralDiffRB = data.neutralDiffRB !== undefined ? data.neutralDiffRB : (avgR - avgB);
                        const neutralDiffGB = data.neutralDiffGB !== undefined ? data.neutralDiffGB : (avgG - avgB);
                        const neutralDiffRG = data.neutralDiffRG !== undefined ? data.neutralDiffRG : (avgR - avgG);
                        const neutralDiffGR = data.neutralDiffGR !== undefined ? data.neutralDiffGR : (avgG - avgR);
                        const neutralDiffBR = data.neutralDiffBR !== undefined ? data.neutralDiffBR : (avgB - avgR);
                        const channelClipR = data.channelClipR || 0;
                        const channelClipG = data.channelClipG || 0;
                        const channelClipB = data.channelClipB || 0;
                        const colorIssues = [];

                        // 1. Phân tích Cân bằng trắng (White Balance) trên bề mặt trung tính (mặt đường, vỉa hè, kính, trần xe)
                        // Giúp không bị đánh lừa bởi màu sơn đặc trưng của xe (VinBus xanh lá, Phương Trang cam, Hanoibus đỏ-vàng...)
                        if (neutralPixels > 300) {
                            if (neutralDiffRB > 22 && neutralDiffGB > 10) {
                                colorIssues.push("Ám vàng / nóng màu");
                            } else if (neutralDiffBR > 20) {
                                colorIssues.push("Ám xanh / lạnh màu");
                            } else if (neutralDiffRG > 18 && neutralDiffBR > 12) {
                                colorIssues.push("Ám tím / hồng");
                            } else if (neutralDiffGR > 18 && neutralDiffGB > 12) {
                                colorIssues.push("Ám xanh lá");
                            }
                        } else {
                            // Dự phòng khi ảnh không đủ điểm ảnh trung tính (dùng ngưỡng lệch lớn để không báo nhầm màu sơn xe)
                            if ((avgR - avgB) > 36 && (avgG - avgB) > 18) {
                                colorIssues.push("Ám vàng / nóng màu");
                            } else if ((avgB - avgR) > 32) {
                                colorIssues.push("Ám xanh / lạnh màu");
                            } else if ((avgG - avgR) > 32 && (avgG - avgB) > 22) {
                                colorIssues.push("Ám xanh lá");
                            }
                        }

                        // 2. Phân tích Bệt màu & Độ tươi (Saturation & Channel Clipping)
                        if (channelClipR > 4.0 || channelClipG > 4.0 || channelClipB > 4.0) {
                            colorIssues.push("Bệt màu");
                        } else if (avgSat > 52) {
                            colorIssues.push("Quá rực màu");
                        } else if (avgSat < 10) {
                            colorIssues.push("Nhợt nhạt");
                        }

                        if (colorIssues.length === 0) {
                            colorDiagEl.innerHTML = `<span class="inline-flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400"><i class="fa-solid fa-circle-check"></i> Màu sắc: Cân bằng tốt</span>`;
                        } else {
                            colorDiagEl.innerHTML = `<span class="inline-flex items-center gap-1.5 text-amber-600 dark:text-amber-400"><i class="fa-solid fa-triangle-exclamation"></i> Màu sắc: ${app.utils.escapeHtml(colorIssues.join(' • '))}</span>`;
                        }
                    }
                },
                switchHistogramMode: (photoId, mode) => {
                    if (!app.admin.histogramMode) app.admin.histogramMode = {};
                    app.admin.histogramMode[photoId] = mode;
                    if (app.admin.histogramCache && app.admin.histogramCache[photoId]) {
                        app.admin.drawHistogram(photoId, app.admin.histogramCache[photoId], mode);
                    }
                },
                renderHistogram: (photoId, imgUrl) => {
                    if (!imgUrl) {
                        app.admin.showHistogramError(photoId);
                        return;
                    }
                    if (app.admin.histogramCache && app.admin.histogramCache[photoId]) {
                        app.admin.drawHistogram(photoId, app.admin.histogramCache[photoId]);
                        return;
                    }
                    const canvas = document.getElementById(`adm-hist-canvas-${photoId}`);
                    if (!canvas) return;
                    
                    const tempImg = new Image();
                    tempImg.crossOrigin = 'anonymous';
                    tempImg.src = app.utils.getProxiedUrl(imgUrl, 'hist.jpg', 'thumb');
                    
                    let isHandled = false;
                    const handleSuccess = () => {
                        if (isHandled) return;
                        isHandled = true;
                        try {
                            const data = app.admin.computeHistogramData(tempImg);
                            if (!app.admin.histogramCache) app.admin.histogramCache = {};
                            app.admin.histogramCache[photoId] = data;
                            app.admin.drawHistogram(photoId, data);
                        } catch (e) {
                            tryFallback();
                        }
                    };
                    
                    const tryFallback = () => {
                        if (tempImg.src === imgUrl) {
                            app.admin.showHistogramError(photoId);
                            return;
                        }
                        const fallbackImg = new Image();
                        fallbackImg.crossOrigin = 'anonymous';
                        fallbackImg.src = imgUrl;
                        fallbackImg.onload = () => {
                            try {
                                const data = app.admin.computeHistogramData(fallbackImg);
                                if (!app.admin.histogramCache) app.admin.histogramCache = {};
                                app.admin.histogramCache[photoId] = data;
                                app.admin.drawHistogram(photoId, data);
                            } catch (err) {
                                app.admin.showHistogramError(photoId);
                            }
                        };
                        fallbackImg.onerror = () => {
                            app.admin.showHistogramError(photoId);
                        };
                    };
                    
                    tempImg.onload = handleSuccess;
                    tempImg.onerror = tryFallback;
                },
                showHistogramError: (photoId) => {
                    const loadingEl = document.getElementById(`adm-hist-loading-${photoId}`);
                    if (loadingEl) {
                        loadingEl.innerHTML = `<span class="text-[11px] text-muted-foreground"><i class="fa-solid fa-circle-exclamation mr-1 text-red-500"></i>Không thể đo sáng nguồn ảnh</span>`;
                        loadingEl.classList.remove('hidden');
                    }
                    const diagEl = document.getElementById(`adm-hist-diag-${photoId}`);
                    if (diagEl) {
                        diagEl.innerHTML = `<span class="text-[11px] text-muted-foreground">Không thể phân tích dữ liệu điểm ảnh</span>`;
                    }
                    const colorDiagEl = document.getElementById(`adm-hist-color-diag-${photoId}`);
                    if (colorDiagEl) colorDiagEl.innerHTML = '';
                },
                // ======================================================

                // Chuẩn hóa hiển thị tuyến đồng nhất (<Mã tuyến> - <Tỉnh/TP>) trên toàn bộ trang kiểm duyệt
                formatRouteCanonical: (routeVal, plate = '', type = 'bus', borrowedRoute = '') => {
                    const clean = (v) => (app.utils && app.utils.cleanText ? app.utils.cleanText(v || '') : String(v || '')).trim();
                    const rawBorrowed = clean(borrowedRoute);
                    const rawRoute = clean(routeVal);
                    if (type === 'coach') return rawRoute || rawBorrowed;
                    const special = (app.route && Array.isArray(app.route.specialRoutes)) ? app.route.specialRoutes : [];
                    const baseVal = rawBorrowed || rawRoute;
                    if (!baseVal || baseVal === '---' || baseVal === '-' || baseVal.toLowerCase() === 'đang cập nhật' || baseVal.toLowerCase() === 'không rõ') {
                        return baseVal;
                    }
                    const baseNo = baseVal.includes(' - ') ? baseVal.split(' - ')[0].trim() : baseVal;
                    if (special.includes(baseNo) || special.includes(baseVal)) return baseNo;
                    if (rawBorrowed && rawBorrowed.includes(' - ')) return rawBorrowed;
                    if (rawRoute && rawRoute.includes(' - ')) return rawRoute;
                    const prov = (plate && app.utils && app.utils.getProvinceFromPlate) ? app.utils.getProvinceFromPlate(plate) : '';
                    if (prov && prov !== 'Không xác định' && prov !== 'Biển tạm') {
                        return `${baseNo} - ${prov}`;
                    }
                    return baseNo;
                },

                // Tách số hiệu tuyến thuần để hiển thị (không hiện đuôi "- Tỉnh/TP" với bất kỳ trường hợp xe buýt nào)
                stripRouteProvince: (routeVal, type = 'bus') => {
                    const raw = (app.utils && app.utils.cleanText ? app.utils.cleanText(routeVal || '') : String(routeVal || '')).trim();
                    if (!raw || type === 'coach') return raw;
                    if (!raw.includes(' - ')) return raw;
                    const suffix = raw.split(' - ').slice(1).join(' - ').trim();
                    const provList = (app.utils && Array.isArray(app.utils.PROVINCE_LIST)) ? app.utils.PROVINCE_LIST : [];
                    if (provList.length === 0 || provList.some(p => p.toLowerCase() === suffix.toLowerCase())) {
                        return raw.split(' - ')[0].trim();
                    }
                    return raw;
                },

                renderSinglePhotoCardHTML: (p, approvedPlateSet = app.admin?.approvedPlateSet || new Set(), approvedOpSet = app.admin?.approvedOpSet || new Set(), approvedRouteSet = app.admin?.approvedRouteSet || new Set(), approvedModelSet = app.admin?.approvedModelSet || new Set(), isQuality = (app.adminTab === 'quality' || p.status === 'pending_quality')) => {
                    const op = app.utils.cleanText(p.operator || '');
                    const type = p.type || 'bus';
                    const route = app.utils.cleanText(p.route_no || '');
                    const canonicalRoute = app.admin.formatRouteCanonical(route, p.license_plate, type, p.borrowed_route);
                    const displayRoute = app.admin.stripRouteProvince(canonicalRoute, type);
                    const model = app.utils.cleanText(p.vehicles?.model || '');
                    const location = app.utils.cleanText(p.location);
                    const prov = app.utils.cleanText(p.province || '');
                    const note = app.utils.cleanText(p.note);
                    const safeUsername = app.utils.cleanText(p.profiles?.username || 'Ẩn danh');
                    const safePlate = app.utils.cleanText(p.license_plate);
                    const plateKey = (safePlate || '').trim().toUpperCase();
                    const isNewVehicle = Boolean(!plateKey || plateKey === '---' || !approvedPlateSet.has(plateKey));
                    const isInteriorPhoto = (location || '').trim() === 'Chụp trong xe';
                    if (!app.admin.originalData) app.admin.originalData = {};
                    app.admin.originalData['photo_' + p.id] = { plate: safePlate, operator: op, type: type, route: displayRoute, model: model, location: location, isNewVehicle: isNewVehicle, uploaderId: p.uploader_id, takenAt: p.taken_at ? p.taken_at.split('T')[0] : '' };
                    const tagNew = '<span class="bg-black text-white px-1.5 py-0.5 rounded text-[9px] font-bold ml-1">MỚI</span>';
                    const opKey = app.utils.cleanText(op || '').trim().toLowerCase();
                    const rawRouteKey = app.utils.cleanText(route || '').trim().toLowerCase();
                    const baseRouteKey = rawRouteKey.includes(' - ') ? rawRouteKey.split(' - ')[0].trim() : rawRouteKey;
                    const strippedRouteKey = baseRouteKey.replace(/^tuyến\s+/i, '').trim();
                    const numRouteKey = /^\d+$/.test(strippedRouteKey) ? String(parseInt(strippedRouteKey, 10)) : strippedRouteKey;
                    const paddedRouteKey = /^\d+$/.test(strippedRouteKey) ? strippedRouteKey.padStart(2, '0') : strippedRouteKey;
                    const modelKey = app.utils.cleanText(model || '').trim().toLowerCase();
                    const isNewOp = opKey && opKey !== '---' && opKey !== 'đang cập nhật' && opKey !== 'không rõ' && !approvedOpSet.has(opKey);
                    const isNewRoute = route && rawRouteKey !== '---' && rawRouteKey !== 'đang cập nhật' && rawRouteKey !== 'không rõ' && 
                        !approvedRouteSet.has(rawRouteKey) && 
                        !approvedRouteSet.has(strippedRouteKey) && 
                        !approvedRouteSet.has('tuyến ' + strippedRouteKey) && 
                        !approvedRouteSet.has(numRouteKey) && 
                        !approvedRouteSet.has(paddedRouteKey);
                    const isNewModel = modelKey && modelKey !== '---' && modelKey !== 'đang cập nhật' && !approvedModelSet.has(modelKey);
                    const isOwnPhoto = Boolean(app.user && (p.uploader_id === app.user.id || p.user_id === app.user.id));
                    const hideClass = (app.admin.isHideMineEnabled && isOwnPhoto) ? 'hidden' : '';
                    const uploaderScore = p.profiles?.reputation_score !== undefined ? p.profiles.reputation_score : 100;
                    const reviewTabHtml = `<div class="w-full max-w-full bg-black text-white text-[11px] font-bold px-4 pt-2.5 pb-[18px] rounded-t-md border border-b-0 border-black shadow-sm leading-relaxed -mb-3"><i class="fa-solid fa-shield-halved mr-1.5"></i>Điểm uy tín: ${uploaderScore} điểm</div>`;
                    return `
                                <div id="adm-photo-card-${p.id}" class="admin-card relative overflow-visible mt-8 ${hideClass}" data-photo-id="${p.id}" data-is-doc="${p.is_documentary ? 'true' : 'false'}" data-privileged="${(p.profiles?.role === 'admin' || p.profiles?.role === 'manager') ? 'true' : 'false'}" data-is-own="${isOwnPhoto ? 'true' : 'false'}">
                                    ${reviewTabHtml}
                                    <div class="admin-card-header relative z-10 bg-card rounded-t-lg">
                                        <div class="flex items-center gap-2 flex-wrap">
                                            <span class="font-bold text-sm">${safePlate || ('Ảnh #' + p.id)}</span>
                                            ${plateKey && plateKey !== '---' && !approvedPlateSet.has(plateKey) ? '<span class="badge-xe-moi"><i class="fa-solid fa-sparkles"></i> XE MỚI</span>' : ''}
                                            ${isInteriorPhoto ? `<span id="adm-p-badge-interior-${p.id}" class="badge-noi-that"><i class="fa-solid fa-chair"></i> NỘI THẤT</span>` : ''}
                                            ${p.suspected_exif_fraud ? '<span class="bg-red-600 text-white px-1.5 py-0.5 rounded text-[10px] font-bold ml-1 whitespace-nowrap"><i class="fa-solid fa-triangle-exclamation mr-1"></i>Nghi ngờ gian lận</span>' : ''}
                                        </div>
                                        <span class="text-xs text-muted-foreground">${safeUsername}</span>
                                    </div>
                                    <div class="relative w-full bg-secondary border-y border-border overflow-hidden">
                                        <img loading="lazy" src="${app.utils.getProxiedUrl(p.url)}" class="w-full h-auto object-contain">
                                        <div class="admin-photo-grid-overlay grid-3x3-overlay ${app.admin.is3x3Enabled ? '' : 'hidden'}">
                                            <div class="grid-3x3-line-v" style="left: 33.3333%;"></div>
                                            <div class="grid-3x3-line-v" style="left: 66.6666%;"></div>
                                            <div class="grid-3x3-line-h" style="top: 33.3333%;"></div>
                                            <div class="grid-3x3-line-h" style="top: 66.6666%;"></div>
                                        </div>
                                        ${app.admin.getRulerOverlayHTML()}
                                        <button onclick="app.admin.openZoom('${app.utils.getProxiedUrl(p.url)}', false, true)" class="absolute top-2 right-2 bg-black/50 text-white w-8 h-8 rounded hover:bg-black flex items-center justify-center transition z-20" title="Soi ảnh"><i class="fa-solid fa-expand"></i></button>
                                    </div>
                                    <div class="admin-card-body">
                                        ${isQuality ? `
                                            <!-- Bảng đo sáng (Exposure Histogram) -->
                                            <div class="admin-hist-box border border-border rounded-md p-3 bg-card">
                                                <div class="flex items-center justify-between gap-2 mb-2">
                                                    <span class="text-[11px] font-bold text-foreground flex items-center gap-1.5 whitespace-nowrap">
                                                        <i class="fa-solid fa-mountain-sun"></i> Bảng đo sáng
                                                    </span>
                                                    <div class="flex items-center gap-1 shrink-0">
                                                        <button type="button" onclick="app.admin.switchHistogramMode('${p.id}', 'luma')" id="adm-hist-btn-luma-${p.id}" class="text-[10px] font-bold px-2 py-0.5 rounded border border-border bg-black text-white transition whitespace-nowrap">Độ sáng</button>
                                                        <button type="button" onclick="app.admin.switchHistogramMode('${p.id}', 'rgb')" id="adm-hist-btn-rgb-${p.id}" class="text-[10px] font-bold px-2 py-0.5 rounded border border-border bg-card text-foreground hover:bg-accent transition whitespace-nowrap">RGB</button>
                                                    </div>
                                                </div>
                                                <div class="hist-canvas-box relative w-full h-24 bg-card rounded border border-border overflow-hidden flex items-center justify-center">
                                                    <canvas id="adm-hist-canvas-${p.id}" width="512" height="180" class="w-full h-full block"></canvas>
                                                    <div class="absolute inset-0 pointer-events-none flex justify-between px-[25%] opacity-20">
                                                        <div class="hist-grid-line w-px h-full bg-black border-r border-dashed border-border"></div>
                                                        <div class="hist-grid-line w-px h-full bg-black border-r border-dashed border-border"></div>
                                                    </div>
                                                    <div id="adm-hist-loading-${p.id}" class="hist-loading-overlay absolute inset-0 bg-background/80 flex items-center justify-center text-xs text-muted-foreground">
                                                        <span class="tracker-dots tracker-dots-sm mr-1.5" aria-hidden="true"><span></span><span></span><span></span></span> Đang phân tích sáng...
                                                    </div>
                                                </div>
                                                <div class="flex justify-between items-center gap-1 text-[9px] text-muted-foreground font-mono mt-1 px-0.5 whitespace-nowrap">
                                                    <span>Tối (0)</span>
                                                    <span>Trung gian (128)</span>
                                                    <span>Sáng (255)</span>
                                                </div>
                                                <div id="adm-hist-stats-${p.id}" class="mt-2.5 grid grid-cols-3 gap-1.5 text-center">
                                                    <div class="admin-hist-stat-item px-1 py-1.5 bg-card border border-border rounded">
                                                        <div class="text-[10px] text-muted-foreground font-medium whitespace-nowrap">Độ sáng TB</div>
                                                        <div id="adm-hist-avg-${p.id}" class="text-xs font-semibold text-foreground font-mono">--%</div>
                                                    </div>
                                                    <div class="admin-hist-stat-item px-1 py-1.5 bg-card border border-border rounded">
                                                        <div class="text-[10px] text-muted-foreground font-medium whitespace-nowrap">Cháy tối</div>
                                                        <div id="adm-hist-shadow-${p.id}" class="text-xs font-semibold text-foreground font-mono">--%</div>
                                                    </div>
                                                    <div class="admin-hist-stat-item px-1 py-1.5 bg-card border border-border rounded">
                                                        <div class="text-[10px] text-muted-foreground font-medium whitespace-nowrap">Cháy sáng</div>
                                                        <div id="adm-hist-high-${p.id}" class="text-xs font-semibold text-foreground font-mono">--%</div>
                                                    </div>
                                                </div>
                                                <div id="adm-hist-diag-${p.id}" class="mt-2 text-center text-[11px] font-bold text-foreground"></div>
                                                <div id="adm-hist-color-diag-${p.id}" class="mt-1 text-center text-[11px] font-bold text-foreground"></div>
                                            </div>

                                            ${p.mod_note ? `<div class="mt-2 p-2.5 bg-muted border border-border rounded-md"><span class="block text-xs font-bold text-foreground mb-1"><i class="fa-solid fa-shield-halved mr-1"></i>Note dành cho kiểm duyệt (Không công khai):</span><div class="text-xs text-foreground font-mono leading-relaxed whitespace-pre-wrap">${app.utils.escapeHtml(p.mod_note)}</div></div>` : ''}

                                            <div class="mt-2">
                                                <span class="admin-label">Thiết bị chụp</span>
                                                <input type="text" class="admin-input bg-card !text-muted-foreground truncate" value="${app.utils.escapeHtml(p.camera_model || 'Không rõ')}" disabled title="${app.utils.escapeHtml(p.camera_model || 'Không rõ')}">
                                            </div>
                                            ${p.exif_params ? `<div class="mt-2"><span class="admin-label">Thông số EXIF</span><input type="text" class="admin-input bg-card !text-muted-foreground truncate" value="${app.utils.escapeHtml(p.exif_params)}" disabled title="${app.utils.escapeHtml(p.exif_params)}"></div>` : ''}

                                            <img src="data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg'/>" class="hidden" onerror="app.admin.renderHistogram('${app.utils.escapeJsAttr(p.id)}', '${app.utils.escapeJsAttr(p.url)}')">
                                        ` : `
                                            <div class="grid grid-cols-2 gap-2 mb-2">
                                                <div><span class="admin-label">Biển số</span><input type="text" id="adm-p-plate-${p.id}" value="${safePlate}" class="admin-input transition-colors" oninput="app.utils.formatPlateInput(this)" onchange="app.admin.checkPlateAdmin(this, '${p.id}', 'photo')"></div>
                                                <div>
                                                    <span class="admin-label">Đơn vị${isNewOp ? tagNew : ''}</span>
                                                    <div class="relative">
                                                        <input type="text" id="adm-p-op-${p.id}" value="${op}" class="admin-input" autocomplete="off" oninput="app.utils.formatNoPunctuation(this); app.utils.triggerSuggestion('adm-p-op-${p.id}', 'adm-sug-op-${p.id}', this.value, 'operator')">
                                                        <div id="adm-sug-op-${p.id}" class="suggestion-box"></div>
                                                    </div>
                                                </div>
                                                <div><span class="admin-label">Loại xe</span><select id="adm-p-type-${p.id}" class="admin-input"><option value="bus" ${type === 'bus' ? 'selected' : ''}>Xe buýt</option><option value="coach" ${type === 'coach' ? 'selected' : ''}>Xe khách</option></select></div>
                                                <div>
                                                    <span class="admin-label">Tuyến${isNewRoute ? tagNew : ''}</span>
                                                    <div class="relative">
                                                        <input type="text" id="adm-p-route-${p.id}" value="${app.utils.escapeAttr(displayRoute)}" data-route-name="${app.utils.escapeAttr(canonicalRoute)}" class="admin-input cursor-pointer bg-card select-none caret-transparent" readonly onfocus="this.blur()" onclick="this.blur(); app.route.openSelector({ targetInputId: 'adm-p-route-${p.id}', vehicleType: document.getElementById('adm-p-type-${p.id}') ? document.getElementById('adm-p-type-${p.id}').value : '${type}', selectedRoute: this.dataset.routeName || this.value })">
                                                    </div>
                                                </div>
                                            </div>
                                            <div class="grid grid-cols-2 gap-2 mb-2">
                                                <div>
                                                    <span class="admin-label">Dòng xe${isNewModel ? tagNew : ''}</span>
                                                    <div class="relative">
                                                        ${isNewVehicle ? `
                                                            <input type="text" id="adm-p-model-${p.id}" value="${model}" class="admin-input" autocomplete="off" oninput="app.utils.triggerSuggestion('adm-p-model-${p.id}', 'adm-sug-model-${p.id}', this.value, 'model')">
                                                        ` : `
                                                            <input type="text" id="adm-p-model-${p.id}" value="${model}" class="admin-input cursor-pointer" autocomplete="off" readonly onclick="app.admin.showModelDisabledAlert('${app.utils.escapeJsAttr(safePlate)}', '${app.utils.escapeJsAttr(p.id)}')" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();app.admin.showModelDisabledAlert('${app.utils.escapeJsAttr(safePlate)}', '${app.utils.escapeJsAttr(p.id)}');}" title="Bấm để xem hồ sơ xe">
                                                        `}
                                                        <div id="adm-sug-model-${p.id}" class="suggestion-box"></div>
                                                    </div>
                                                </div>
                                                <div>
                                                    <span class="admin-label">Vị trí</span>
                                                    <input type="text" id="adm-p-location-${p.id}" value="${location}" class="admin-input" oninput="app.admin.onLocationInputChange('${p.id}')" onchange="app.admin.checkDuplicateDateAdmin('${p.id}', '${p.uploader_id}', '${p.taken_at ? p.taken_at.split('T')[0] : ''}')">
                                                    <div class="mt-1.5 flex items-center">
                                                        <label class="flex items-center cursor-pointer group select-none w-max">
                                                            <input type="checkbox" id="adm-p-interior-${p.id}" class="custom-cb-input sr-only" ${isInteriorPhoto ? 'checked' : ''} onchange="app.admin.toggleInteriorAdmin('${p.id}', this.checked)">
                                                            <div class="custom-cb-box shrink-0 shadow-sm">
                                                                <i class="fa-solid fa-check"></i>
                                                            </div>
                                                            <span class="text-xs font-semibold text-foreground group-hover:text-foreground dark:group-hover:text-white transition leading-relaxed pt-0.5 ml-1">Chụp trong xe</span>
                                                        </label>
                                                    </div>
                                                </div>
                                            </div>

                                            <div><span class="admin-label">Ghi chú ảnh (Công khai)</span><textarea id="adm-p-note-${p.id}" rows="2" class="admin-input">${note}</textarea></div>
                                            ${p.mod_note ? `<div class="mt-2 p-2.5 bg-muted border border-border rounded-md"><span class="block text-xs font-bold text-foreground mb-1"><i class="fa-solid fa-shield-halved mr-1"></i>Note dành cho kiểm duyệt (Không công khai):</span><div class="text-xs text-foreground font-mono leading-relaxed whitespace-pre-wrap">${app.utils.escapeHtml(p.mod_note)}</div></div>` : ''}
                                            
                                            <div class="grid grid-cols-2 gap-2 mt-2">
                                                <div><span class="admin-label">Ngày chụp gốc</span><input type="text" class="admin-input bg-card !text-muted-foreground" value="${app.utils.escapeHtml(p.taken_at ? String(p.taken_at).split('T')[0] : 'Không rõ')}" disabled></div>
                                                <div><span class="admin-label">Thiết bị chụp</span><input type="text" class="admin-input bg-card !text-muted-foreground truncate" value="${app.utils.escapeHtml(p.camera_model || 'Không rõ')}" disabled title="${app.utils.escapeHtml(p.camera_model || 'Không rõ')}"></div>
                                            </div>
                                            ${p.exif_params ? `<div class="mt-2"><span class="admin-label">Thông số EXIF</span><input type="text" class="admin-input bg-card !text-muted-foreground truncate" value="${app.utils.escapeHtml(p.exif_params)}" disabled title="${app.utils.escapeHtml(p.exif_params)}"></div>` : ''}
                                        `}
                                        ${(() => {
                                        const isOwnPhoto = p.uploader_id === app.user.id;
                                        const canApprove = (!isOwnPhoto || app.role === 'manager') && !p._isReviewedByMe;
                                        const canDeny = (!isOwnPhoto || app.role === 'manager') && !p._isReviewedByMe;
                                        let docAlert = '';
                                        if (p.is_documentary) {
                                            const TWO_YEARS_MS = 2 * 365 * 24 * 60 * 60 * 1000;
                                            const takenTimeMs = p.taken_at ? new Date(p.taken_at).getTime() : NaN;
                                            const uploadTimeMs = p.created_at ? new Date(p.created_at).getTime() : Date.now();
                                            const isHighDocLevel = !Number.isNaN(takenTimeMs) && !Number.isNaN(uploadTimeMs) && (uploadTimeMs - takenTimeMs) > TWO_YEARS_MS;
                                            const docLevelLabel = isHighDocLevel ? 'MỨC CAO' : 'MỨC THƯỜNG';
                                            docAlert = `<div class="mt-2 p-2 bg-red-50 border border-red-200 rounded text-center">
                                                <span class="text-xs font-bold text-red-700">ẢNH TƯ LIỆU ${docLevelLabel}, NẾU KHÔNG PHẢI TỪ CHỐI NGAY</span>
                                            </div>`;
                                        }
                                        let actionButtons = docAlert + '<div class="flex gap-2 mt-2">';
                                        if (p._isReviewedByMe) {
                                            actionButtons += `<div class="flex-1 bg-muted text-muted-foreground py-1.5 text-xs font-bold rounded text-center border border-border cursor-not-allowed">
                                                <i class="fa-solid fa-check mr-1"></i> Bạn đã duyệt
                                            </div>`;
                                        } else {
                                            if (canApprove) {
                                                actionButtons += `<button onclick="app.admin.approvePhoto('${p.id}', '${p.uploader_id}', this)" class="flex-1 bg-transparent border-0 p-0 hover:opacity-80 active:scale-90 transition-colors duration-200 flex justify-center items-center"><img src="/media/umazing.png" alt="DUYỆT" class="h-[52px] w-auto object-contain"></button>`;
                                            } else {
                                                actionButtons += `<div class="flex-1 bg-muted text-muted-foreground text-xs font-bold rounded text-center border border-border cursor-not-allowed flex items-center justify-center min-h-[52px]">
                                                    <i class="fa-solid fa-lock mr-1"></i> Không tự duyệt
                                                </div>`;
                                            }
                                            if (canDeny) {
                                                actionButtons += `<button onclick="app.admin.denyPhoto('${p.id}', '${p.uploader_id}', this)" class="flex-1 bg-transparent border-0 p-0 hover:opacity-80 active:scale-90 transition-colors duration-200 flex justify-center items-center"><img src="/media/not-umazing.png" alt="TỪ CHỐI" class="h-[52px] w-auto object-contain"></button>`;
                                            }
                                        }
                                        actionButtons += '</div>';
                                        if (p.status === 'pending_info' || p.status === 'pending') {
                                            actionButtons += `<div class="flex mt-2">
                                                <button onclick="app.admin.requestQualityRecheck('${p.id}', this)" class="w-full bg-black text-white border border-border py-2.5 text-xs font-bold rounded-md dark:hover:bg-accent active:scale-[0.98] transition-colors">Yêu cầu kiểm tra lại chất lượng</button>
                                            </div>`;
                                        }
                                        return actionButtons;
                                    })()}
                                    </div>
                                </div>`;
                },
                update3x3UI: () => {
                    const btn = document.getElementById('btn-toggle-3x3');
                    const statusText = document.getElementById('status-3x3');
                    if (btn && statusText) {
                        if (app.admin.is3x3Enabled) {
                            btn.className = "flex-shrink-0 inline-flex items-center gap-2 px-4 py-2 bg-black border border-border rounded-md text-xs font-bold text-white transition shadow-none whitespace-nowrap";
                            statusText.innerText = "BẬT";
                        } else {
                            btn.className = "flex-shrink-0 inline-flex items-center gap-2 px-4 py-2 bg-card border border-border rounded-md text-xs font-bold text-foreground hover:bg-accent transition shadow-none whitespace-nowrap";
                            statusText.innerText = "TẮT";
                        }
                    }
                    const showGrid = app.admin.is3x3Enabled || app.admin.rulerMode === 1;
                    document.querySelectorAll('.admin-photo-grid-overlay').forEach(el => {
                        if (showGrid) el.classList.remove('hidden');
                        else el.classList.add('hidden');
                    });
                    const zoomGrid = document.getElementById('admin-zoom-grid-overlay');
                    if (zoomGrid) {
                        if (showGrid) zoomGrid.classList.remove('hidden');
                        else zoomGrid.classList.add('hidden');
                    }
                },
                updateRulerUI: () => {
                    const mode = app.admin.rulerMode || 0;
                    const btn = document.getElementById('btn-toggle-ruler');
                    const statusText = document.getElementById('status-ruler');
                    if (btn && statusText) {
                        if (mode === 0) {
                            btn.className = "flex-shrink-0 inline-flex items-center gap-2 px-4 py-2 bg-card border border-border rounded-md text-xs font-bold text-foreground hover:bg-accent transition shadow-none whitespace-nowrap";
                            statusText.innerText = "TẮT";
                        } else {
                            btn.className = "flex-shrink-0 inline-flex items-center gap-2 px-4 py-2 bg-black border border-border rounded-md text-xs font-bold text-white transition shadow-none whitespace-nowrap";
                            statusText.innerText = mode.toString();
                        }
                    }
                    const subPositions = [4.1667, 12.5, 20.8333, 29.1667, 37.5, 45.8333, 54.1667, 62.5, 70.8333, 79.1667, 87.5, 95.8333];
                    document.querySelectorAll('.admin-photo-ruler-overlay').forEach(el => {
                        if (!el.querySelector('.ruler-line-h')) {
                            el.insertAdjacentHTML('afterbegin', '<div class="ruler-line-h" style="top: 33.3333%;"></div><div class="ruler-line-h" style="top: 66.6666%;"></div>');
                        }
                        if (!el.querySelector('.ruler-line-sub')) {
                            let subHtml = '';
                            subPositions.forEach(pos => {
                                subHtml += `<div class="ruler-line-sub" style="left: ${pos}%;"></div>`;
                            });
                            el.insertAdjacentHTML('beforeend', subHtml);
                        }
                        if (mode === 2) {
                            el.classList.remove('hidden', 'show-sub');
                        } else if (mode === 3) {
                            el.classList.remove('hidden');
                            el.classList.add('show-sub');
                        } else {
                            el.classList.add('hidden');
                            el.classList.remove('show-sub');
                        }
                    });
                    const zoomRuler = document.getElementById('admin-zoom-ruler-overlay');
                    if (zoomRuler) {
                        if (mode === 2) {
                            zoomRuler.classList.remove('hidden', 'show-sub');
                        } else if (mode === 3) {
                            zoomRuler.classList.remove('hidden');
                            zoomRuler.classList.add('show-sub');
                        } else {
                            zoomRuler.classList.add('hidden');
                            zoomRuler.classList.remove('show-sub');
                        }
                    }
                    const showGrid = app.admin.is3x3Enabled || mode === 1;
                    document.querySelectorAll('.admin-photo-grid-overlay').forEach(el => {
                        if (showGrid) el.classList.remove('hidden');
                        else el.classList.add('hidden');
                    });
                    const zoomGrid = document.getElementById('admin-zoom-grid-overlay');
                    if (zoomGrid) {
                        if (showGrid) zoomGrid.classList.remove('hidden');
                        else zoomGrid.classList.add('hidden');
                    }
                },
                updateHideMineUI: () => {
                    const btn = document.getElementById('btn-toggle-hide-mine');
                    const statusText = document.getElementById('status-hide-mine');
                    if (btn && statusText) {
                        if (app.admin.isHideMineEnabled) {
                            btn.className = "flex-shrink-0 inline-flex items-center gap-2 px-4 py-2 bg-black border border-border rounded-md text-xs font-bold text-white transition shadow-none whitespace-nowrap";
                            statusText.innerText = "BẬT";
                        } else {
                            btn.className = "flex-shrink-0 inline-flex items-center gap-2 px-4 py-2 bg-card border border-border rounded-md text-xs font-bold text-foreground hover:bg-accent transition shadow-none whitespace-nowrap";
                            statusText.innerText = "TẮT";
                        }
                    }
                    document.querySelectorAll('.admin-card[data-is-own="true"]').forEach(card => {
                        if (app.admin.isHideMineEnabled) card.classList.add('hidden');
                        else card.classList.remove('hidden');
                    });
                },
                getRulerOverlayHTML: () => {
                    const isVisible = (app.admin.rulerMode === 2 || app.admin.rulerMode === 3);
                    const isHidden = isVisible ? '' : 'hidden';
                    const showSubClass = (app.admin.rulerMode === 3) ? 'show-sub' : '';
                    const levels = [
                        { pos: 8.3333, label: '5' },
                        { pos: 16.6667, label: '4' },
                        { pos: 25.0, label: '3' },
                        { pos: 33.3333, label: '2' },
                        { pos: 41.6667, label: '1' },
                        { pos: 50.0, label: '0', isCenter: true },
                        { pos: 58.3333, label: '1' },
                        { pos: 66.6667, label: '2' },
                        { pos: 75.0, label: '3' },
                        { pos: 83.3333, label: '4' },
                        { pos: 91.6667, label: '5' }
                    ];
                    const subPositions = [4.1667, 12.5, 20.8333, 29.1667, 37.5, 45.8333, 54.1667, 62.5, 70.8333, 79.1667, 87.5, 95.8333];
                    let linesHtml = '<div class="ruler-line-h" style="top: 33.3333%;"></div><div class="ruler-line-h" style="top: 66.6666%;"></div>';
                    levels.forEach(item => {
                        const lineClass = item.isCenter ? 'ruler-line-center' : 'ruler-line-v';
                        const badgeClass = item.isCenter ? 'ruler-badge-center' : 'ruler-badge';
                        linesHtml += `<div class="${lineClass}" style="left: ${item.pos}%;"><span class="${badgeClass} ruler-badge-top">${item.label}</span><span class="${badgeClass} ruler-badge-bottom">${item.label}</span></div>`;
                    });
                    subPositions.forEach(pos => {
                        linesHtml += `<div class="ruler-line-sub" style="left: ${pos}%;"></div>`;
                    });
                    return `<div class="admin-photo-ruler-overlay ruler-horizontal-overlay ${isHidden} ${showSubClass}">${linesHtml}</div>`;
                },
                originalData: {},
                showModelDisabledAlert: (plate, photoId) => {
                    let targetPlate = (plate || '').trim();
                    if (photoId) {
                        const plateInput = document.getElementById(`adm-p-plate-${photoId}`);
                        if (plateInput && plateInput.value.trim()) {
                            targetPlate = plateInput.value.trim().toUpperCase();
                        }
                    }
                    const msg = "Để đảm bảo an toàn dữ liệu bạn sẽ không thể chỉnh tại đây, bấm nút đồng ý bên dưới để chuyển vào trang Hồ sơ xe. Lưu ý đọc hướng dẫn đối với các xe tái sử dụng BKS.";
                    app.ui.showAlert(
                        msg,
                        () => {
                            if (targetPlate && targetPlate !== '---') {
                                app.utils.navigate('/vehicle/' + encodeURIComponent(targetPlate));
                            }
                        },
                        () => {},
                        {
                            title: "Thông báo",
                            btnOkText: "Đồng ý",
                            btnCancelText: "Hủy bỏ"
                        }
                    );
                },
                updateModelFieldState: (photoId, isNew, plate) => {
                    const elModel = document.getElementById(`adm-p-model-${photoId}`);
                    if (!elModel) return;
                    if (isNew) {
                        elModel.readOnly = false;
                        elModel.classList.remove('cursor-pointer');
                        elModel.onclick = null;
                        elModel.onkeydown = null;
                        elModel.oninput = function () {
                            app.utils.triggerSuggestion(this.id, `adm-sug-model-${photoId}`, this.value, 'model');
                        };
                        elModel.removeAttribute('title');
                    } else {
                        elModel.readOnly = true;
                        elModel.classList.add('cursor-pointer');
                        elModel.onclick = () => app.admin.showModelDisabledAlert(plate, photoId);
                        elModel.onkeydown = (e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                app.admin.showModelDisabledAlert(plate, photoId);
                            }
                        };
                        elModel.oninput = null;
                        elModel.title = "Bấm để xem hồ sơ xe";
                    }
                },
                checkPlateAdmin: async (inputEl, id, type) => {
                    const val = inputEl.value.trim().replace(/[^A-Z0-9-]/gi, '').toUpperCase();
                    inputEl.value = val;
                    const origKey = type + '_' + id;
                    const orig = app.admin.originalData[origKey];
                    if (!orig) return;
                    let pre;
                    if (type === 'photo') pre = 'adm-p-';
                    else if (type === 'req-h') pre = 'req-h-';
                    else pre = 'req-';
                    const elOp = document.getElementById(pre + 'op-' + id);
                    const elType = document.getElementById(pre + 'type-' + id);
                    const elRoute = document.getElementById(pre + 'route-' + id);
                    const elModel = document.getElementById(pre + 'model-' + id);
                    if (val === orig.plate) {
                        if (elOp) elOp.value = orig.operator || '';
                        if (elType) elType.value = orig.type || 'bus';
                        if (elRoute) elRoute.value = orig.route || '';
                        if (elModel) elModel.value = orig.model || '';
                        inputEl.classList.add('ring-2', 'ring-green-500');
                        setTimeout(() => inputEl.classList.remove('ring-2', 'ring-green-500'), 500);
                        const warnEl = document.getElementById(inputEl.id + '-warning');
                        if (warnEl) warnEl.remove();
                        if (type === 'photo') {
                            const cardEl = inputEl.closest('.admin-card');
                            if (cardEl) {
                                const cardHeader = cardEl.querySelector('.admin-card-header');
                                if (cardHeader) {
                                    const plateSpan = cardHeader.querySelector('span.font-bold');
                                    if (plateSpan) plateSpan.innerText = val;
                                    const existingBadge = cardHeader.querySelector('.badge-xe-moi');
                                    if (orig.isNewVehicle && val && val !== '---') {
                                        if (!existingBadge && plateSpan) {
                                            plateSpan.insertAdjacentHTML('afterend', ' <span class="badge-xe-moi"><i class="fa-solid fa-sparkles"></i> XE MỚI</span>');
                                        }
                                    } else if (existingBadge) {
                                        existingBadge.remove();
                                    }
                                }
                            }
                            app.admin.updateModelFieldState(id, orig.isNewVehicle, val);
                        }
                        return;
                    }
                    try {
                        const { data: vData } = await window.sb.from('vehicles').select('*').eq('license_plate', val).maybeSingle();
                        if (vData) {
                            if (elModel) elModel.value = vData.model || '';
                            const { data: pDataArray } = await window.sb.from('photos')
                                .select('operator, route_no, type')
                                .eq('license_plate', val)
                                .eq('status', 'approved')
                                .order('taken_at', { ascending: false, nullsFirst: false })
                                .order('created_at', { ascending: false })
                                .limit(10);
                            if (pDataArray && pDataArray.length > 0) {
                                let validPhoto = pDataArray.find(p => p.route_no !== 'Ngoài giờ hoạt động');
                                if (!validPhoto) {
                                    validPhoto = { operator: pDataArray[0].operator, route_no: '', type: pDataArray[0].type };
                                }
                                if (elOp) elOp.value = validPhoto.operator || '';
                                if (elRoute) elRoute.value = validPhoto.route_no || '';
                                if (elType) elType.value = validPhoto.type || 'bus';
                            }
                            inputEl.classList.add('ring-2', 'ring-amber-500');
                            setTimeout(() => inputEl.classList.remove('ring-2', 'ring-amber-500'), 500);
                            let warnEl = document.getElementById(inputEl.id + '-warning');
                            if (!warnEl) {
                                warnEl = document.createElement('div');
                                warnEl.id = inputEl.id + '-warning';
                                warnEl.className = 'text-orange-600 text-[10px] font-bold mt-1 leading-tight';
                                inputEl.parentNode.appendChild(warnEl);
                            }
                            if (type === 'req-h') {
                                warnEl.innerHTML = `<i class="fa-solid fa-triangle-exclamation"></i> Đã có xe ${app.utils.escapeAttr(vData.model || 'này')}. Sẽ tự động gộp (ẩn) nếu duyệt!`;
                            } else {
                                warnEl.innerHTML = `<i class="fa-solid fa-triangle-exclamation"></i> BKS này đã được gán với xe ${app.utils.escapeAttr(vData.model || 'này')}.`;
                            }
                        } else {
                            const warnEl = document.getElementById(inputEl.id + '-warning');
                            if (warnEl) warnEl.remove();
                        }
                        const cardEl = inputEl.closest('.admin-card');
                        if (cardEl && type === 'photo') {
                            const cardHeader = cardEl.querySelector('.admin-card-header');
                            const isApprovedPlate = app.admin?.approvedPlateSet?.has(val) || (await window.sb.from('photos').select('id').eq('license_plate', val).eq('status', 'approved').limit(1)).data?.length > 0;
                            const isNew = !isApprovedPlate && Boolean(val && val !== '---');
                            if (cardHeader) {
                                const plateSpan = cardHeader.querySelector('span.font-bold');
                                if (plateSpan) plateSpan.innerText = val;
                                const existingBadge = cardHeader.querySelector('.badge-xe-moi');
                                if (isNew) {
                                    if (!existingBadge && plateSpan) {
                                        plateSpan.insertAdjacentHTML('afterend', ' <span class="badge-xe-moi"><i class="fa-solid fa-sparkles"></i> XE MỚI</span>');
                                    }
                                } else if (existingBadge) {
                                    existingBadge.remove();
                                }
                            }
                            app.admin.updateModelFieldState(id, isNew, val);
                        }
                    } catch (e) {
                        console.error("Lỗi tự điền BKS Admin:", e);
                    }
                },
                checkDuplicateDateAdmin: async (id, uploaderId, takenAtStr) => {
                    if (!takenAtStr) return;
                    const locInput = document.getElementById(`adm-p-location-${id}`);
                    const plateInput = document.getElementById(`adm-p-plate-${id}`);
                    if (!locInput || !plateInput) return;
                    const isInterior = locInput.value.trim() === 'Chụp trong xe';
                    const cleanPlate = plateInput.value.replace(/[^A-Z0-9-]/gi, '').toUpperCase();
                    try {
                        const { data: existingPhotos, error } = await window.sb
                            .from('photos')
                            .select('id, taken_at, location')
                            .eq('uploader_id', uploaderId)
                            .eq('license_plate', cleanPlate)
                            .neq('status', 'denied')
                            .neq('id', id);
                        let warnEl = document.getElementById(`adm-p-location-${id}-warning`);
                        if (!error && existingPhotos && existingPhotos.length > 0) {
                            const isDuplicateDate = existingPhotos.some(p => {
                                if (!p.taken_at) return false;
                                const pIsInterior = (p.location || '').trim() === 'Chụp trong xe';
                                return p.taken_at.split('T')[0] === takenAtStr && pIsInterior === isInterior;
                            });
                            if (isDuplicateDate) {
                                if (!warnEl) {
                                    warnEl = document.createElement('div');
                                    warnEl.id = `adm-p-location-${id}-warning`;
                                    warnEl.className = 'text-orange-600 text-[10px] font-bold mt-1 leading-tight bg-orange-50 p-1 rounded border border-orange-200';
                                    locInput.parentNode.appendChild(warnEl);
                                }
                                warnEl.innerHTML = `<i class="fa-solid fa-triangle-exclamation"></i> CẢNH BÁO: Người dùng này đã có ảnh (cùng loại nội/ngoại thất) của xe này chụp trong ngày ${takenAtStr.split('-').reverse().join('/')}!`;
                            } else if (warnEl) {
                                warnEl.remove();
                            }
                        } else if (warnEl) {
                            warnEl.remove();
                        }
                    } catch (err) {
                        console.error('Lỗi checkDuplicateDateAdmin:', err);
                    }
                },
                toggleInteriorAdmin: (id, checked) => {
                    const locInput = document.getElementById(`adm-p-location-${id}`);
                    const card = document.getElementById(`adm-photo-card-${id}`);
                    const headerWrap = card?.querySelector('.admin-card-header .flex.items-center');
                    let badge = document.getElementById(`adm-p-badge-interior-${id}`);
                    if (checked) {
                        if (locInput) locInput.value = 'Chụp trong xe';
                        if (!badge && headerWrap) {
                            headerWrap.insertAdjacentHTML('beforeend', `<span id="adm-p-badge-interior-${id}" class="badge-noi-that"><i class="fa-solid fa-chair"></i> NỘI THẤT</span>`);
                        }
                    } else {
                        if (locInput && locInput.value.trim() === 'Chụp trong xe') locInput.value = '';
                        if (badge) badge.remove();
                    }
                    const orig = app.admin.originalData && app.admin.originalData['photo_' + id];
                    if (locInput) {
                        app.admin.checkDuplicateDateAdmin(id, orig?.uploaderId, orig?.takenAt);
                    }
                },
                onLocationInputChange: (id) => {
                    const locInput = document.getElementById(`adm-p-location-${id}`);
                    const cb = document.getElementById(`adm-p-interior-${id}`);
                    const card = document.getElementById(`adm-photo-card-${id}`);
                    const headerWrap = card?.querySelector('.admin-card-header .flex.items-center');
                    let badge = document.getElementById(`adm-p-badge-interior-${id}`);
                    const isInt = locInput && locInput.value.trim() === 'Chụp trong xe';
                    if (cb) cb.checked = isInt;
                    if (isInt) {
                        if (!badge && headerWrap) {
                            headerWrap.insertAdjacentHTML('beforeend', `<span id="adm-p-badge-interior-${id}" class="badge-noi-that"><i class="fa-solid fa-chair"></i> NỘI THẤT</span>`);
                        }
                    } else {
                        if (badge) badge.remove();
                    }
                },
                toggleReqProvMenu: (id, pfx, e) => {
                    if (e) e.stopPropagation();
                    const tag = pfx ? `${pfx}-` : '';
                    const menu = document.getElementById(`menu-req-${tag}route-prov-${id}`);
                    if (menu) {
                        const wasActive = menu.classList.contains('active');
                        document.querySelectorAll('.filter-menu.active').forEach(m => m.classList.remove('active'));
                        if (!wasActive) menu.classList.add('active');
                    }
                },
                selectReqProv: (id, pfx, provName) => {
                    const tag = pfx ? `${pfx}-` : '';
                    const input = document.getElementById(`req-${tag}route-prov-${id}`);
                    const label = document.getElementById(`label-req-${tag}route-prov-${id}`);
                    const menu = document.getElementById(`menu-req-${tag}route-prov-${id}`);
                    if (input) input.value = provName || '';
                    if (label) {
                        label.innerText = provName || '-- Chọn Tỉnh / Thành phố --';
                        if (provName) {
                            label.className = 'truncate text-foreground font-medium';
                        } else {
                            label.className = 'truncate text-muted-foreground';
                        }
                    }
                    if (menu) menu.classList.remove('active');
                    
                    const listEl = document.getElementById(`list-req-${tag}route-prov-${id}`);
                    if (listEl) {
                        const items = listEl.querySelectorAll('.filter-item');
                        items.forEach(item => {
                            const p = item.dataset.prov || '';
                            const isSel = (p.toLowerCase() === (provName || '').toLowerCase());
                            item.classList.toggle('selected', isSel);
                            let check = item.querySelector('.fa-check');
                            if (isSel && !check) {
                                item.insertAdjacentHTML('beforeend', '<i class="fa-solid fa-check text-xs ml-auto"></i>');
                            } else if (!isSel && check) {
                                check.remove();
                            }
                        });
                    }
                },
                filterReqProvSearch: (id, pfx, q) => {
                    const tag = pfx ? `${pfx}-` : '';
                    const query = (q || '').trim().toLowerCase();
                    const listEl = document.getElementById(`list-req-${tag}route-prov-${id}`);
                    if (listEl) {
                        const items = listEl.querySelectorAll('.filter-item');
                        items.forEach(item => {
                            const prov = item.dataset.prov || '';
                            item.style.display = (!query || prov.toLowerCase().includes(query)) ? 'flex' : 'none';
                        });
                    }
                },
                manager: {
                    activeTab: 'denied',
                    denied: { data: [], filtered:[], page: 1, denierMap: {} },
                    logs: { data: [], filtered:[], page: 1 },
                    bans: { data: [], filtered:[], page: 1 }
                },
                saveEmailDraft: () => {
                    try {
                        const draft = {
                            customAddress: document.getElementById('email-custom-address')?.value || '',
                            subject: document.getElementById('email-subject')?.value || '',
                            content: document.getElementById('email-content')?.value || '',
                            isAnonymous: document.getElementById('email-is-anonymous')?.checked || false
                        };
                        localStorage.setItem('vbs_manager_email_draft', JSON.stringify(draft));
                    } catch (e) {}
                },
                restoreEmailDraft: () => {
                    try {
                        const savedStr = localStorage.getItem('vbs_manager_email_draft');
                        if (!savedStr) return;
                        const saved = JSON.parse(savedStr);
                        const cust = document.getElementById('email-custom-address');
                        if (cust && saved.customAddress !== undefined) cust.value = saved.customAddress;
                        const sub = document.getElementById('email-subject');
                        if (sub && saved.subject !== undefined) sub.value = saved.subject;
                        const cnt = document.getElementById('email-content');
                        if (cnt && saved.content !== undefined) cnt.value = saved.content;
                        const anon = document.getElementById('email-is-anonymous');
                        if (anon && saved.isAnonymous !== undefined) anon.checked = saved.isAnonymous;
                    } catch (e) {}
                },
                clearEmailDraft: () => {
                    try { localStorage.removeItem('vbs_manager_email_draft'); } catch (e) {}
                },
                logAction: async (actionType, targetId, details) => {
                    if (!app.user) return;
                    try {
                        await window.sb.from('admin_audit_logs').insert({
                            admin_id: app.user.id,
                            action_type: actionType,
                            target_id: targetId,
                            details: details
                        });
                    } catch (e) { console.error("Lỗi ghi log:", e); }
                },
                updateBadge: (total) => {
                    const badge = document.getElementById('vnb-admin-badge');
                    if (!badge) return;
                    if (total > 0) {
                        badge.textContent = total > 9 ? '9+ chờ' : `${total} chờ`;
                        badge.classList.remove('hidden');
                    } else {
                        badge.textContent = '';
                        badge.classList.add('hidden');
                    }
                },
                checkNotification: async () => {
                    if (app.role !== 'admin' && app.role !== 'manager') return;
                    const iconEl = document.getElementById('nav-admin-icon');
                    if (app.admin.adminInterval) {
                        clearInterval(app.admin.adminInterval);
                        app.admin.adminInterval = null;
                    }
                    if (iconEl) iconEl.className = "fa-solid fa-shield-halved";
                    const total = await app.admin.refreshCounts();
                    app.admin.updateBadge(total);
                },
                refreshCounts: async () => {
                    try {
                        const { data: pendingPhotos, error: pErr } = await window.sb.from('photos').select('id, uploader_id, status').in('status', ['pending_quality', 'pending_info', 'pending']);
                        if (pErr) console.error("Lỗi đếm photos:", pErr);
                        const { data: reqs, error: rErr } = await window.sb.from('edit_requests').select('requester_id, new_data').eq('status', 'pending');
                        if (rErr) console.error("Lỗi đếm edit_requests:", rErr);
                        let qCount = 0;
                        let infoCount = 0;
                        if (pendingPhotos) {
                            pendingPhotos.forEach(p => {
                                if (app.admin.isHideMineEnabled && app.user && app.user.id && p.uploader_id === app.user.id) return;
                                if (p.status === 'pending_quality') qCount++;
                                else if (p.status === 'pending_info' || p.status === 'pending') infoCount++;
                            });
                        }
                        let editCount = 0;
                        let delCount = 0;
                        if (reqs) {
                            reqs.forEach(r => {
                                if (app.admin.isHideMineEnabled && app.user && app.user.id && r.requester_id === app.user.id) {
                                    return;
                                }
                                if (r.new_data?.request_type === 'support_ticket') return;
                                if (r.new_data?.request_type === 'delete_photo') delCount++;
                                else editCount++;
                            });
                        }
                        const countQualityEl = document.getElementById('count-quality');
                        if (countQualityEl) countQualityEl.innerText = qCount;
                        const countInfoEl = document.getElementById('count-info');
                        if (countInfoEl) countInfoEl.innerText = infoCount;
                        const countPhotosEl = document.getElementById('count-photos');
                        if (countPhotosEl) countPhotosEl.innerText = qCount + infoCount;
                        const countReqsEl = document.getElementById('count-requests');
                        if (countReqsEl) countReqsEl.innerText = editCount;
                        const countDelEl = document.getElementById('count-delete');
                        if (countDelEl) countDelEl.innerText = delCount;
                        if (window.app && window.app.views && window.app.views.updateMilestoneBanner && document.getElementById('milestone-banner')) {
                            window.app.views.updateMilestoneBanner();
                        }
                        const total = qCount + infoCount + editCount + delCount;
                        if (app.admin.updateBadge) app.admin.updateBadge(total);
                        return total;
                    } catch (err) { console.error("Lỗi đếm:", err); return 0; }
                },
                openZoom: (url, showToolbar = false, isFromAdminReview = false) => {
                    const modal = document.getElementById('admin-zoom-modal');
                    const img = document.getElementById('admin-zoom-img');
                    const container = document.getElementById('admin-zoom-container') || img;
                    img.crossOrigin = "anonymous";
                    img.src = url;
                    container.classList.remove('zoom-img-active');
                    modal.classList.remove('hidden');
                    app.ui.lockScroll();
                    container.classList.remove('modal-content-leave');
                    container.classList.add('modal-content-enter');
                    const zoomGrid = document.getElementById('admin-zoom-grid-overlay');
                    if (zoomGrid) {
                        if (isFromAdminReview && (app.admin.is3x3Enabled || app.admin.rulerMode === 1)) {
                            zoomGrid.classList.remove('hidden');
                        } else {
                            zoomGrid.classList.add('hidden');
                        }
                    }
                    const zoomRuler = document.getElementById('admin-zoom-ruler-overlay');
                    if (zoomRuler) {
                        if (isFromAdminReview && (app.admin.rulerMode === 2 || app.admin.rulerMode === 3)) {
                            zoomRuler.classList.remove('hidden');
                            if (app.admin.rulerMode === 3) zoomRuler.classList.add('show-sub');
                            else zoomRuler.classList.remove('show-sub');
                        } else {
                            zoomRuler.classList.add('hidden');
                            zoomRuler.classList.remove('show-sub');
                        }
                    }
                    const toolbar = document.getElementById('zoom-toolbar');
                    const hint = document.getElementById('zoom-hint');
                    if(toolbar && hint) {
                        if(showToolbar && app.currentPhoto) {
                            toolbar.classList.remove('opacity-0', 'translate-y-8', 'pointer-events-none');
                            toolbar.classList.add('opacity-100', 'translate-y-0', 'pointer-events-auto');
                            hint.classList.add('opacity-0');
                            const uploaderName = app.utils.cleanText(app.currentPhoto.profiles?.username || 'Ẩn danh');
                            const uploaderAvatar = app.currentPhoto.profiles?.avatar_url ? app.utils.getProxiedUrl(app.currentPhoto.profiles.avatar_url.replace(/"/g, ''), 'avatar.jpg', 'avatar') : 'https://files.catbox.moe/zzh1q1.png';
                            document.getElementById('zoom-uploader-name').innerText = uploaderName;
                            document.getElementById('zoom-uploader-avatar').src = uploaderAvatar;
                            const mainLikeBtn = document.getElementById('btn-like');
                            const zBtn = document.getElementById('zoom-btn-like');
                            const isLiked = mainLikeBtn && mainLikeBtn.classList.contains('bg-gray-400');
                            const isDenied = app.currentPhoto.status === 'denied';
                            if (isLiked || isDenied) {
                                zBtn.className = "flex items-center justify-center gap-1.5 bg-black text-white px-3 py-2 md:px-4 md:py-2.5 rounded-lg font-bold text-[11px] md:text-sm transition-colors whitespace-nowrap";
                                zBtn.innerHTML = isDenied ? '<i class="fa-solid fa-ban text-sm md:text-base"></i> <span class="hidden md:inline">Từ chối</span>' : '<i class="fa-solid fa-check text-sm md:text-base"></i> <span class="hidden md:inline">Đã thích</span>';
                                zBtn.disabled = isDenied;
                            } else {
                                zBtn.className = "flex items-center justify-center gap-1.5 text-foreground bg-transparent hover:bg-black hover:text-white px-3 py-2 md:px-4 md:py-2.5 rounded-lg font-bold text-[11px] md:text-sm transition-colors whitespace-nowrap";
                                zBtn.innerHTML = '<i class="fa-regular fa-thumbs-up text-sm md:text-base"></i> <span class="hidden md:inline">Thích</span>';
                                zBtn.disabled = false;
                            }
                        } else {
                            toolbar.classList.add('opacity-0', 'translate-y-8', 'pointer-events-none');
                            toolbar.classList.remove('opacity-100', 'translate-y-0', 'pointer-events-auto');
                            hint.classList.remove('opacity-0');
                        }
                    }
                },
                closeZoom: () => {
                    const modal = document.getElementById('admin-zoom-modal');
                    const img = document.getElementById('admin-zoom-img');
                    const container = document.getElementById('admin-zoom-container') || img;
                    const toolbar = document.getElementById('zoom-toolbar');
                    container.classList.remove('modal-content-enter');
                    container.classList.add('modal-content-leave');
                    if (toolbar) {
                        toolbar.classList.add('opacity-0', 'translate-y-8', 'pointer-events-none');
                        toolbar.classList.remove('opacity-100', 'translate-y-0', 'pointer-events-auto');
                    }
                    setTimeout(() => {
                        modal.classList.add('hidden');
                        img.src = "";
                        img.classList.remove('modal-content-leave');
                        app.ui.unlockScroll();
                    }, 200);
                },
                fetchAdminNote: async function() {
                    try {
                        const { data, error } = await window.sb.from('admin_notes').select('content').eq('id', 1).single();
                        if (error && error.code !== 'PGRST116') throw error;
                        const note = data ? data.content : '';
                        const noteInput = document.getElementById('adm-board-note');
                        noteInput.value = note;
                        setTimeout(() => {
                            noteInput.style.height = '';
                            noteInput.style.height = Math.min(noteInput.scrollHeight, 220) + 'px';
                        }, 50);
                        document.getElementById('adm-general-note').classList.remove('hidden');
                    } catch (e) {
                        console.error('fetchAdminNote error:', e);
                    }
                },
                saveBoardNote: async function(btn) {
                    const content = document.getElementById('adm-board-note').value.trim();
                    const ogText = btn.innerHTML;
                    btn.innerHTML = '<span class="tracker-dots tracker-dots-sm" aria-hidden="true"><span></span><span></span><span></span></span>';
                    btn.disabled = true;
                    try {
                        const { error } = await window.sb.from('admin_notes').upsert({
                            id: 1,
                            content: content,
                            updated_at: new Date().toISOString(),
                            updated_by: app.user.id
                        }, { onConflict: 'id' });
                        if (error) throw error;
                        app.ui.showAlert('Đã lưu ghi chú chung thành công!');
                    } catch (e) {
                        app.ui.showAlert('Lỗi khi lưu ghi chú: ' + e.message);
                    } finally {
                        btn.innerHTML = ogText;
                        btn.disabled = false;
                    }
                },
                loadTab: async (tab = 'photos', forceReload = true, preserveScroll = false) => {
                    const isManager = app.role === 'manager';
                    const isAdmin = app.role === 'admin';
                    if ((isAdmin || isManager) && app.twofa && app.twofa.fetchStatus) {
                        const st = await app.twofa.fetchStatus();
                        if (st && st.success && !st.enabled) {
                            const content = document.getElementById('admin-content');
                            if (content) {
                                content.innerHTML = `
                                    <div class="col-span-full max-w-md mx-auto my-8 bg-card border border-border rounded-2xl p-6 text-center shadow-sm">
                                        <div class="w-12 h-12 rounded-full bg-muted border border-border flex items-center justify-center mx-auto mb-3 text-foreground">
                                            <i class="fa-solid fa-shield-halved text-xl"></i>
                                        </div>
                                        <h3 class="text-base font-bold text-foreground mb-1.5">Bắt buộc bật xác thực 2 bước (2FA)</h3>
                                        <p class="text-xs text-muted-foreground leading-relaxed mb-4">Tài khoản Kiểm duyệt viên / Quản lý cần bật 2FA trước khi sử dụng trang Quản trị.</p>
                                        <button type="button" onclick="app.settings.open('security', 'account')" class="bg-black text-white px-5 py-2.5 rounded-md text-xs font-bold shadow-sm">
                                            Bật xác thực 2 bước ngay
                                        </button>
                                    </div>
                                `;
                            }
                            return;
                        }
                    }
                    const hasQualityAud = app.subroles && app.subroles.includes('quality_aud');
                    const canSeeQuality = isManager || (isAdmin && hasQualityAud);
                    const canSeeInfo = isManager || (isAdmin && !hasQualityAud);

                    if (tab === 'photos') {
                        if (isManager || (isAdmin && hasQualityAud)) tab = 'quality';
                        else tab = 'info';
                    }
                    if (tab === 'quality' && !canSeeQuality) tab = 'info';
                    if (tab === 'info' && !canSeeInfo) tab = 'quality';

                    if (!app.admin._noteFetched) {
                        app.admin._noteFetched = true;
                        app.admin.fetchAdminNote();
                    }
                    app.adminTab = tab;
                    const btnQuality = document.getElementById('adm-tab-quality');
                    const btnInfo = document.getElementById('adm-tab-info');
                    if (btnQuality) {
                        btnQuality.classList.toggle('hidden', !canSeeQuality);
                    }
                    if (btnInfo) {
                        btnInfo.classList.toggle('hidden', !canSeeInfo);
                    }
                    app.admin.refreshCounts().then(total => app.admin.checkNotification());
                    if (app.admin._activeLoadingTab === tab && app.admin._isTabLoading && !preserveScroll && !forceReload) return;
                    app.admin._activeLoadingTab = tab;
                    app.admin._isTabLoading = true;
                    const currentLoadToken = ++app.admin._loadTokenCounter || (app.admin._loadTokenCounter = 1);
                    app.admin._activeLoadToken = currentLoadToken;
                    const content = document.getElementById('admin-content');
                    if (!content) return;
                    const savedScrollY = typeof window !== 'undefined' ? window.scrollY : 0;
                    const isSameTabWithContent = (app.adminTab === tab) && (content.querySelector('.admin-card') || content.querySelector('.bg-card') || content.children.length > 0);
                    if (tab === 'manager' && document.getElementById('mgr-sec-denied')) {
                        if (app.admin._activeLoadToken === currentLoadToken) {
                            app.admin._isTabLoading = false;
                            app.admin._activeLoadingTab = null;
                        }
                        ['quality', 'info', 'requests', 'delete', 'manager', 'comments'].forEach(t => {
                            const btn = document.getElementById(`adm-tab-${t}`);
                            if(!btn) return;
                            const isHidden = btn.classList.contains('hidden');
                            if(t === tab) {
                                btn.className = "px-3.5 py-2 bg-black text-white font-bold rounded-md text-xs shadow-sm transition whitespace-nowrap" + (isHidden ? " hidden" : "");
                            } else {
                                btn.className = "px-3.5 py-2 bg-card border border-border text-foreground font-bold rounded-md text-xs hover:bg-accent transition whitespace-nowrap" + (isHidden ? " hidden" : "");
                            }
                        });
                        let activeSub = app.admin.manager?.activeTab || 'denied';
                        try { activeSub = sessionStorage.getItem('vbs_mgr_active_tab') || activeSub; } catch(e){}
                        app.admin.switchManagerTab(activeSub);
                        return;
                    }
                    if (!(isSameTabWithContent && (preserveScroll || !forceReload))) {
                        let loadingMsg = 'Đang tải danh sách chờ duyệt...';
                        if (tab === 'requests') loadingMsg = 'Đang tải danh sách yêu cầu chỉnh sửa...';
                        else if (tab === 'delete') loadingMsg = 'Đang tải danh sách yêu cầu xóa...';
                        else if (tab === 'comments') loadingMsg = 'Đang tải danh sách bình luận...';
                        else if (tab === 'manager') loadingMsg = 'Đang tải khu vực quản lý...';
                        content.innerHTML = `<p class="col-span-full flex items-center gap-2 text-sm text-muted-foreground p-4"><span class="tracker-dots tracker-dots-sm" aria-hidden="true"><span></span><span></span><span></span></span><span>${loadingMsg}</span></p>`;
                    }
                    ['quality', 'info', 'requests', 'delete', 'manager', 'comments'].forEach(t => {
                        const btn = document.getElementById(`adm-tab-${t}`);
                        if(!btn) return;
                        const isHidden = btn.classList.contains('hidden');
                        if(t === tab) {
                            btn.className = "px-3.5 py-2 bg-black text-white font-bold rounded-md text-xs shadow-sm transition whitespace-nowrap" + (isHidden ? " hidden" : "");
                        } else {
                            btn.className = "px-3.5 py-2 bg-card border border-border text-foreground font-bold rounded-md text-xs hover:bg-accent transition whitespace-nowrap" + (isHidden ? " hidden" : "");
                        }
                    });
                    const toggleBar = document.getElementById('adm-photo-grid-toggle-bar');
                    if (tab === 'quality' || tab === 'info') {
    if (toggleBar) toggleBar.classList.remove('hidden');
} else {
    if (toggleBar) toggleBar.classList.add('hidden');
}
                    if (app.admin.update3x3UI) app.admin.update3x3UI();
                    if (app.admin.updateRulerUI) app.admin.updateRulerUI();
                    if (app.admin.updateHideMineUI) app.admin.updateHideMineUI();
                    try {
                        if (tab === 'quality' || tab === 'info') {
        app.adminPendingPage = app.adminPendingPage || 1;
        const pageSize = 50;
        const fromRow = (app.adminPendingPage - 1) * pageSize;
        const toRow = fromRow + pageSize - 1;
        let totalPending = 0;
        let rawPhotos = [];
        let reviewedIds = [];
        try {
            if (app.user && app.user.id) {
                const { data: myReviews } = await window.sb.from('photo_reviews').select('photo_id').eq('admin_id', app.user.id);
                if (myReviews) reviewedIds = myReviews.map(r => r.photo_id);
            }
        } catch(e) {}
        try {
            const targetStatus = tab === 'quality' ? 'pending_quality' : 'pending_info';
            const [sbRes, apiRes] = await Promise.all([
                (tab === 'info'
                    ? window.sb.from('photos').select('*, profiles(username, role, reputation_score), vehicles(model), photo_reviews(action, reason, admin_id)', { count: 'exact' }).in('status', ['pending_info', 'pending'])
                    : window.sb.from('photos').select('*, profiles(username, role, reputation_score), vehicles(model), photo_reviews(action, reason, admin_id)', { count: 'exact' }).eq('status', 'pending_quality')
                ).order('id', { ascending: true }).range(fromRow, toRow).then(r => r).catch(() => ({ data: [], count: 0 })),
                (async () => {
                    try {
                        const sessionRes = await window.sb.auth.getSession();
                        const token = sessionRes.data.session?.access_token;
                        if (!token) return { pendingPhotos: [] };
                        const rs = await fetch(`/api/photo?status=${targetStatus}&_t=${new Date().getTime()}`, {
                            headers: { 'Authorization': 'Bearer ' + token },
                            cache: 'no-store'
                        });
                        const json = await rs.json();
                        return { pendingPhotos: json.data || [] };
                    } catch(e) { return { pendingPhotos: [] }; }
                })()
            ]);
            const idMap = new Map();
            (sbRes.data || []).forEach(p => idMap.set(p.id, p));
            if (apiRes && Array.isArray(apiRes.pendingPhotos)) {
                apiRes.pendingPhotos.forEach(p => {
                    const existing = idMap.get(p.id);
                    if (existing) {
                        idMap.set(p.id, { ...existing, ...p });
                    } else {
                        idMap.set(p.id, p);
                    }
                });
            }
            rawPhotos = Array.from(idMap.values());
            totalPending = Math.max(sbRes.count || 0, rawPhotos.length);
        } catch(e) {}
if (app.admin._activeLoadToken !== currentLoadToken || app.adminTab !== tab) return;
                            if (!rawPhotos || rawPhotos.length === 0) { content.innerHTML = '<p class="col-span-full p-4 text-sm text-muted-foreground">Không có ảnh nào chờ duyệt.</p>'; return; }
                            await app.utils.resolveSandboxUrls(rawPhotos);
                            if (app.admin._activeLoadToken !== currentLoadToken || app.adminTab !== tab) return;
                            const addRouteVariants = (set, s) => {
                                if (!s || s === '---' || s === 'Đang cập nhật') return;
                                const clean = app.utils.cleanText(s).trim().toLowerCase();
                                if (!clean) return;
                                set.add(clean);
                                const stripped = clean.replace(/^tuyến\s+/i, '').trim();
                                set.add(stripped);
                                set.add('tuyến ' + stripped);
                                if (/^\d+$/.test(stripped)) {
                                    const num = String(parseInt(stripped, 10));
                                    const pad = stripped.padStart(2, '0');
                                    set.add(num); set.add(pad);
                                    set.add('tuyến ' + num); set.add('tuyến ' + pad);
                                }
                            };
                            const getVariants = (arr) => [...new Set(arr.flatMap(s => {
                                const clean = app.utils.cleanText(s || '').trim();
                                const cleanLower = clean.toLowerCase();
                                const stripped = cleanLower.replace(/^tuyến\s+/i, '').trim();
                                let res = [clean, cleanLower, clean.toUpperCase(), clean.replace(/\b\w/g, c => c.toUpperCase())];
                                if (stripped && stripped !== cleanLower) {
                                    res.push(stripped, stripped.toUpperCase(), 'Tuyến ' + stripped, 'Tuyến ' + stripped.toUpperCase(), 'tuyến ' + stripped);
                                }
                                if (/^\d+$/.test(stripped)) {
                                    const num = String(parseInt(stripped, 10));
                                    const pad = stripped.padStart(2, '0');
                                    res.push(num, pad, 'Tuyến ' + num, 'Tuyến ' + pad, 'tuyến ' + num, 'tuyến ' + pad);
                                }
                                return res;
                            }).filter(Boolean))];
                            let approvedPlateSet = new Set();
                            let approvedOpSet = new Set();
                            let approvedRouteSet = new Set();
                            let approvedModelSet = new Set();
                            const pendingPlates = [...new Set(rawPhotos.map(p => p.license_plate).filter(Boolean))];
                            const pendingOps = [...new Set(rawPhotos.map(p => app.utils.cleanText(p.operator || '')).filter(Boolean))];
                            const pendingRoutes = [...new Set(rawPhotos.map(p => app.utils.cleanText(p.route_no || '')).filter(Boolean))];
                            const pendingModels = [...new Set(rawPhotos.map(p => app.utils.cleanText(p.vehicles?.model || '')).filter(Boolean))];
                            const platesVariants = pendingPlates.length > 0 ? getVariants(pendingPlates) : [];
                            const opsVariants = pendingOps.length > 0 ? getVariants(pendingOps) : [];
                            const routesVariants = pendingRoutes.length > 0 ? getVariants(pendingRoutes) : [];
                            const modelsVariants = pendingModels.length > 0 ? getVariants(pendingModels) : [];
                            await Promise.all([
                                window.sb.from('operator_info').select('operator_name').then(r => {
                                    (r.data || []).forEach(o => { if (o.operator_name) approvedOpSet.add(app.utils.cleanText(o.operator_name).trim().toLowerCase()); });
                                }).catch(() => {}),
                                platesVariants.length > 0 ? window.sb.from('photos').select('license_plate').eq('status', 'approved').in('license_plate', platesVariants).then(r => {
                                    (r.data || []).forEach(p => { if (p.license_plate) approvedPlateSet.add(p.license_plate.trim().toUpperCase()); });
                                }).catch(() => {}) : Promise.resolve(),
                                platesVariants.length > 0 ? window.sb.from('vehicles').select('license_plate, photos!inner(status)').eq('photos.status', 'approved').in('license_plate', platesVariants).then(r => {
                                    (r.data || []).forEach(v => { if (v.photos && v.photos.length > 0 && v.license_plate) approvedPlateSet.add(v.license_plate.trim().toUpperCase()); });
                                }).catch(() => {}) : Promise.resolve(),
                                opsVariants.length > 0 ? window.sb.from('photos').select('operator').eq('status', 'approved').in('operator', opsVariants).then(r => {
                                    (r.data || []).forEach(p => { if (p.operator && p.operator !== '---' && p.operator !== 'Đang cập nhật') approvedOpSet.add(app.utils.cleanText(p.operator).trim().toLowerCase()); });
                                }).catch(() => {}) : Promise.resolve(),
                                opsVariants.length > 0 ? window.sb.from('operator_info').select('operator_name').in('operator_name', opsVariants).then(r => {
                                    (r.data || []).forEach(o => { if (o.operator_name) approvedOpSet.add(app.utils.cleanText(o.operator_name).trim().toLowerCase()); });
                                }).catch(() => {}) : Promise.resolve(),
                                routesVariants.length > 0 ? window.sb.from('photos').select('route_no').eq('status', 'approved').in('route_no', routesVariants).then(r => {
                                    (r.data || []).forEach(p => { if (p.route_no && p.route_no !== '---') addRouteVariants(approvedRouteSet, p.route_no); });
                                }).catch(() => {}) : Promise.resolve(),
                                modelsVariants.length > 0 ? window.sb.from('vehicles').select('model, photos!inner(status)').eq('photos.status', 'approved').in('model', modelsVariants).then(r => {
                                    (r.data || []).forEach(v => { if (v.photos && v.photos.length > 0 && v.model && v.model !== '---') approvedModelSet.add(app.utils.cleanText(v.model).trim().toLowerCase()); });
                                }).catch(() => {}) : Promise.resolve()
                            ]);
                            if (app.admin._activeLoadToken !== currentLoadToken || app.adminTab !== tab) return;
                            app.admin.approvedPlateSet = approvedPlateSet;
                            app.admin.approvedOpSet = approvedOpSet;
                            app.admin.approvedRouteSet = approvedRouteSet;
                            app.admin.approvedModelSet = approvedModelSet;
                            const photos = rawPhotos.sort((a, b) => {
                                if (a._isReviewedByMe && !b._isReviewedByMe) return 1;
                                if (!a._isReviewedByMe && b._isReviewedByMe) return -1;
                                const aStarted = (a.reviewer_count || 0) > 0;
                                const bStarted = (b.reviewer_count || 0) > 0;
                                if (aStarted && !bStarted) return -1;
                                if (!aStarted && bStarted) return 1;
                                const roleA = a.profiles?.role || 'user';
                                const roleB = b.profiles?.role || 'user';
                                const isPrivilegedA = (roleA === 'admin' || roleA === 'manager') ? 1 : 0;
                                const isPrivilegedB = (roleB === 'admin' || roleB === 'manager') ? 1 : 0;
                                if (isPrivilegedA !== isPrivilegedB) {
                                    return isPrivilegedB - isPrivilegedA;
                                }
                                return a.id - b.id;
                            });
                            app.admin.currentPendingPhotos = photos;
                            if (tab === 'quality') app.admin.pendingQuality = photos;
                            if (tab === 'info') app.admin.pendingInfo = photos;
                            if ((!forceReload || preserveScroll) && content.querySelector('.admin-card') && app.adminTab === 'photos') {
                                const currentIds = new Set(photos.map(p => String(p.id)));
                                content.querySelectorAll('.admin-card[data-photo-id]').forEach(card => {
                                    if (!currentIds.has(card.getAttribute('data-photo-id'))) {
                                        card.style.transition = 'all 0.3s ease';
                                        card.style.opacity = '0';
                                        card.style.transform = 'scale(0.9)';
                                        setTimeout(() => card.remove(), 300);
                                    }
                                });
                                photos.forEach(p => {
                                    const existingCard = document.getElementById(`adm-photo-card-${p.id}`);
                                    if (!existingCard) {
                                        const tempDiv = document.createElement('div');
                                        tempDiv.innerHTML = app.admin.renderSinglePhotoCardHTML(p, approvedPlateSet, approvedOpSet, approvedRouteSet, approvedModelSet);
                                        const newEl = tempDiv.firstElementChild;
                                        if (newEl && content) {
                                            content.appendChild(newEl);
                                        }
                                    } else {
                                        if (!existingCard.contains(document.activeElement)) {
                                            const tempDiv = document.createElement('div');
                                            tempDiv.innerHTML = app.admin.renderSinglePhotoCardHTML(p, approvedPlateSet, approvedOpSet, approvedRouteSet, approvedModelSet);
                                            const newEl = tempDiv.firstElementChild;
                                            if (newEl) {
                                                existingCard.replaceWith(newEl);
                                            }
                                        }
                                    }
                                });
                                if (content.querySelectorAll('.admin-card').length === 0 && photos.length === 0) {
                                    content.innerHTML = '<p class="col-span-full p-4 text-sm text-muted-foreground">Không có ảnh nào chờ duyệt.</p>';
                                }
                            } else {
                                content.innerHTML = photos.map(p => app.admin.renderSinglePhotoCardHTML(p, approvedPlateSet, approvedOpSet, approvedRouteSet, approvedModelSet)).join('');
                            }
                            app.adminPendingTotalPages = Math.ceil(totalPending / pageSize);
                            if (app.adminPendingTotalPages > 1) {
                                const pager = document.createElement('div');
                                pager.id = 'adm-pending-pager';
                                pager.className = 'col-span-full mt-6';
                                content.appendChild(pager);
                                app.utils.renderPagination('adm-pending-pager', app.adminPendingPage, app.adminPendingTotalPages, (newPage) => {
                                    app.adminPendingPage = newPage;
                                    app.admin.loadTab('photos', true);
                                });
                            }
                            if (app.admin.update3x3UI) app.admin.update3x3UI();
                            if (app.admin.updateRulerUI) app.admin.updateRulerUI();
                            if (app.admin.updateHideMineUI) app.admin.updateHideMineUI();
                            if (tab === 'quality') {
                                photos.forEach(p => {
                                    setTimeout(() => app.admin.renderHistogram(p.id, p.url), 20);
                                });
                            }
} else if (tab === 'delete') {
                            let html = '';
                            if (app.role === 'manager') {
                                html += `
                                <div class="col-span-full mb-6 p-5 bg-red-50 border border-red-200 rounded-lg shadow-sm">
                                    <h3 class="font-bold text-sm mb-3 text-red-700"><i class="fa-solid fa-triangle-exclamation"></i> Quản lý Xóa ảnh trực tiếp</h3>
                                    <div class="flex flex-col md:flex-row gap-3">
                                        <input type="text" id="adm-direct-delete-id" placeholder="ID ảnh hoặc Link ảnh" class="flex-1 border border-red-200 p-2.5 text-sm rounded-md outline-none focus:ring-2 focus:ring-red-500">
                                        <input type="text" id="adm-direct-delete-reason" placeholder="Lý do xóa" class="flex-1 border border-red-200 p-2.5 text-sm rounded-md outline-none focus:ring-2 focus:ring-red-500">
                                        <button onclick="app.admin.directDeleteInput(this)" class="bg-red-600 text-white px-6 py-2.5 font-bold rounded-md hover:bg-red-700 transition whitespace-nowrap">Xóa Ngay</button>
                                    </div>
                                </div>
                                `;
                            }
                            html += '<div class="col-span-full"><h3 class="font-bold text-sm mb-3">Danh sách user yêu cầu xóa</h3></div>';
                            app.adminDeletePage = app.adminDeletePage || 1;
                            const pageSize = 20;
                            const fromRow = (app.adminDeletePage - 1) * pageSize;
                            const toRow = fromRow + pageSize - 1;
                            let { data: reqs, count, error } = await window.sb.from('edit_requests').select('*', { count: 'exact' }).eq('status', 'pending').eq('new_data->>request_type', 'delete_photo').range(fromRow, toRow);
                            if (error) throw error;
                            if (app.admin._activeLoadToken !== currentLoadToken || app.adminTab !== tab) return;
                            const deleteReqs = reqs || [];
                            if (!deleteReqs || deleteReqs.length === 0) {
                                content.innerHTML = html + '<p class="col-span-full p-4">Không có yêu cầu xóa nào.</p>';
                                return;
                            }
                            const photoIds = deleteReqs.map(r => r.new_data.photo_id);
                            const { data: photos } = await window.sb.from('photos').select('id, url, license_plate').in('id', photoIds);
                            if (photos && photos.length > 0) await app.utils.resolveSandboxUrls(photos);
                            if (app.admin._activeLoadToken !== currentLoadToken || app.adminTab !== tab) return;
                            const photoMap = {}; if (photos) photos.forEach(p => photoMap[p.id] = p);
                            const userIds = [...new Set(deleteReqs.map(r => r.requester_id))];
                            const { data: users } = await window.sb.from('profiles').select('id, username, role').in('id', userIds);
                            if (app.admin._activeLoadToken !== currentLoadToken || app.adminTab !== tab) return;
                            const userMap = {}; const roleMap = {};
                            if (users) users.forEach(u => { userMap[u.id] = u.username; roleMap[u.id] = u.role; });
                            deleteReqs.sort((a, b) => {
                                const roleA = roleMap[a.requester_id] || 'user';
                                const roleB = roleMap[b.requester_id] || 'user';
                                const isPrivA = (roleA === 'admin' || roleA === 'manager') ? 1 : 0;
                                const isPrivB = (roleB === 'admin' || roleB === 'manager') ? 1 : 0;
                                if (isPrivA !== isPrivB) return isPrivB - isPrivA;
                                return a.id - b.id;
                            });
                            html += deleteReqs.map(req => {
                                const photo = photoMap[req.new_data.photo_id];
                                const username = app.utils.cleanText(userMap[req.requester_id] || 'Ẩn danh');
                                const userReason = app.utils.cleanText(req.new_data.reason || 'Không có lý do');
                                return `
                                <div class="admin-card overflow-visible">
                                    <div class="admin-card-header bg-red-50">
                                        <span class="font-bold text-xs text-red-600">YÊU CẦU XÓA</span>
                                        <span class="text-xs text-muted-foreground">${username}</span>
                                    </div>
                                    <div class="relative w-full bg-secondary border-y border-border overflow-hidden">
                                        <img loading="lazy" src="${app.utils.getProxiedUrl(photo?.url)}" class="w-full h-auto object-contain">
                                        <div class="admin-photo-grid-overlay grid-3x3-overlay ${app.admin.is3x3Enabled ? '' : 'hidden'}">
                                            <div class="grid-3x3-line-v" style="left: 33.3333%;"></div>
                                            <div class="grid-3x3-line-v" style="left: 66.6666%;"></div>
                                            <div class="grid-3x3-line-h" style="top: 33.3333%;"></div>
                                            <div class="grid-3x3-line-h" style="top: 66.6666%;"></div>
                                        </div>
                                        ${app.admin.getRulerOverlayHTML()}
                                        <button onclick="app.admin.openZoom('${app.utils.escapeJsAttr(app.utils.getProxiedUrl(photo?.url))}', false, true)" class="absolute top-2 right-2 bg-black/50 text-white w-8 h-8 rounded hover:bg-black flex items-center justify-center transition z-20" title="Soi ảnh"><i class="fa-solid fa-expand"></i></button>
                                    </div>
                                    <div class="admin-card-body text-xs">
                                        <p class="font-bold text-sm mb-1">${app.utils.escapeHtml(photo?.license_plate || 'Đã mất dữ liệu')}</p>
                                        <div class="mb-3 mt-2"><span class="admin-label">Lý do user nhập:</span><p class="bg-card p-2 border rounded text-red-700">"${userReason}"</p></div>
                                        <div class="flex gap-2 mt-3">
                                        ${app.role === 'manager' ? `
                                            <button onclick="app.admin.approveDeleteReq('${req.id}', '${req.new_data?.photo_id || ''}', this)" class="flex-1 bg-red-600 text-white py-1.5 font-bold rounded hover:bg-red-700">DUYỆT XÓA</button>
                                        ` : `
                                            <div class="flex-1 bg-muted text-muted-foreground py-1.5 font-bold rounded text-center border border-border cursor-not-allowed text-[11px] flex items-center justify-center">Chỉ Manager duyệt xóa</div>
                                        `}
                                            <button onclick="app.admin.denyReq('${req.id}', this)" class="flex-1 bg-gray-600 text-white py-1.5 font-bold rounded hover:bg-gray-700">TỪ CHỐI</button>
                                        </div>
                                    </div>
                                </div>`
                            }).join('');
                            content.innerHTML = html;
                            if (count > 0 && Math.ceil(count / pageSize) > 1) {
                                const pager = document.createElement('div');
                                pager.id = 'adm-delete-pager';
                                pager.className = 'mt-6 col-span-full';
                                content.appendChild(pager);
                                app.utils.renderPagination('adm-delete-pager', app.adminDeletePage, Math.ceil(count / pageSize), (newPage) => {
                                    app.adminDeletePage = newPage;
                                    app.admin.loadTab('delete', true);
                                });
                            }
                            if (app.admin.update3x3UI) app.admin.update3x3UI();
                            if (app.admin.updateRulerUI) app.admin.updateRulerUI();
    } else if (tab === 'requests') {
                            app.adminReqPage = app.adminReqPage || 1;
                            const pageSize = 20;
                            const fromRow = (app.adminReqPage - 1) * pageSize;
                            const toRow = fromRow + pageSize - 1;
                            let { data: reqs, count, error } = await window.sb.from('edit_requests').select('*', { count: 'exact' }).eq('status', 'pending').neq('license_plate', 'SUPPORT_TICKET').neq('new_data->>request_type', 'delete_photo').range(fromRow, toRow);
                            if (error) throw error;
                            if (app.admin._activeLoadToken !== currentLoadToken || app.adminTab !== tab) return;
                            if (!reqs || reqs.length === 0) { content.innerHTML = '<p class="col-span-full p-4 text-sm text-muted-foreground">Không có yêu cầu nào.</p>'; return; }
                            const userIds = [...new Set(reqs.map(r => r.requester_id))];
                            const { data: users } = await window.sb.from('profiles').select('id, username, role').in('id', userIds);
                            if (app.admin._activeLoadToken !== currentLoadToken || app.adminTab !== tab) return;
                            const userMap = {}; const roleMap = {};
                            if (users) users.forEach(u => { userMap[u.id] = u.username; roleMap[u.id] = u.role; });
                            reqs.sort((a, b) => {
                                const roleA = roleMap[a.requester_id] || 'user';
                                const roleB = roleMap[b.requester_id] || 'user';
                                const isPrivA = (roleA === 'admin' || roleA === 'manager') ? 1 : 0;
                                const isPrivB = (roleB === 'admin' || roleB === 'manager') ? 1 : 0;
                                if (isPrivA !== isPrivB) return isPrivB - isPrivA;
                                return a.id - b.id;
                            });
                            const plates = reqs.map(r => r.license_plate);
                            const { data: curVehicles } = await window.sb.from('vehicles').select('*').in('license_plate', plates);
                            if (app.admin._activeLoadToken !== currentLoadToken || app.adminTab !== tab) return;
                            const vMap = {}; if (curVehicles) curVehicles.forEach(v => vMap[v.license_plate] = v);
                            const { data: curHistories } = await window.sb.from('vehicle_history').select('*').in('license_plate', plates);
                            if (app.admin._activeLoadToken !== currentLoadToken || app.adminTab !== tab) return;
                            const hMap = {}; 
                            if (curHistories) {
                                curHistories.forEach(h => {
                                    if (!hMap[h.license_plate]) hMap[h.license_plate] = [];
                                    hMap[h.license_plate].push(h);
                                });
                            }
                            const photoIdsReq = reqs.map(r => r.new_data.photo_id).filter(Boolean);
                            const { data: curPhotos } = await window.sb.from('photos').select('id, operator, route_no, type, borrowed_route, location, note').in('id', photoIdsReq);
                            if (app.admin._activeLoadToken !== currentLoadToken || app.adminTab !== tab) return;
                            const pMap = {}; if (curPhotos) curPhotos.forEach(p => pMap[p.id] = p);
                            const opNamesReq = reqs.map(r => r.new_data.operator_name).filter(Boolean);
                            let opMap = {};
                            if (opNamesReq.length > 0) {
                                const { data: curOps } = await window.sb.from('operator_info').select('*').in('operator_name', opNamesReq);
                                if (curOps) curOps.forEach(o => opMap[o.operator_name] = o);
                            }
                            const mdlNamesReq = reqs.map(r => r.new_data.model_name).filter(Boolean);
                            let mdlMap = {};
                            if (mdlNamesReq.length > 0) {
                                const { data: curMdls } = await window.sb.from('model_info').select('*').in('model_name', mdlNamesReq);
                                if (curMdls) curMdls.forEach(m => mdlMap[m.model_name] = m);
                            }
                            if ((!app.utils.provinceData || !app.utils.provinceData.length) && app.utils.loadProvinceData) {
                                await app.utils.loadProvinceData();
                            }
                            const renderCustomProvinceDropdown = (id, pfx, selectedProv = '') => {
                                const tag = pfx ? `${pfx}-` : '';
                                const curVal = (selectedProv || '').trim();
                                const curValLower = curVal.toLowerCase();
                                const pData = app.utils.provinceData || [];
                                let hasCustomMatch = false;
                                let listHtml = `
                                    <div class="filter-item ${!curVal ? 'selected' : ''}" data-prov="" onclick="app.admin.selectReqProv('${id}', '${pfx}', '')">
                                        <span class="text-muted-foreground">-- Không chọn Tỉnh / Thành phố --</span>
                                        ${!curVal ? '<i class="fa-solid fa-check text-xs ml-auto"></i>' : ''}
                                    </div>
                                `;
                                pData.forEach(p => {
                                    const isSel = curValLower && curValLower === (p.ten || '').toLowerCase();
                                    if (isSel) hasCustomMatch = true;
                                    listHtml += `
                                        <div class="filter-item ${isSel ? 'selected' : ''}" data-prov="${app.utils.escapeAttr(p.ten)}" onclick="app.admin.selectReqProv('${id}', '${pfx}', '${app.utils.escapeAttr(p.ten)}')">
                                            <span>${app.utils.escapeHtml(p.ten)}</span>
                                            ${isSel ? '<i class="fa-solid fa-check text-xs ml-auto"></i>' : ''}
                                        </div>
                                    `;
                                });
                                if (curVal && !hasCustomMatch) {
                                    listHtml = `
                                        <div class="filter-item selected" data-prov="${app.utils.escapeAttr(curVal)}" onclick="app.admin.selectReqProv('${id}', '${pfx}', '${app.utils.escapeAttr(curVal)}')">
                                            <span>${app.utils.escapeHtml(curVal)} (Tùy chỉnh)</span>
                                            <i class="fa-solid fa-check text-xs ml-auto"></i>
                                        </div>
                                    ` + listHtml;
                                }

                                return `
                                    <div class="relative z-30">
                                        <input type="hidden" id="req-${tag}route-prov-${id}" value="${app.utils.escapeAttr(curVal)}">
                                        <button type="button" id="btn-req-${tag}route-prov-${id}" onclick="app.admin.toggleReqProvMenu('${id}', '${pfx}', event)" class="admin-input cursor-pointer flex justify-between items-center text-left bg-card">
                                            <span id="label-req-${tag}route-prov-${id}" class="truncate ${curVal ? 'text-foreground font-medium' : 'text-muted-foreground'}">${app.utils.escapeHtml(curVal || '-- Chọn Tỉnh / Thành phố --')}</span>
                                            <i class="fa-solid fa-chevron-down text-muted-foreground text-[10px] shrink-0 ml-1"></i>
                                        </button>
                                        <div id="menu-req-${tag}route-prov-${id}" class="filter-menu w-full mt-1 left-0 origin-top max-h-56 overflow-y-auto">
                                            <div class="p-1.5 border-b border-border mb-1 sticky top-0 bg-card z-10">
                                                <input type="text" placeholder="Tìm kiếm tỉnh thành" class="w-full bg-card border border-black rounded p-1.5 text-xs text-foreground outline-none" oninput="app.admin.filterReqProvSearch('${id}', '${pfx}', this.value)">
                                            </div>
                                            <div id="list-req-${tag}route-prov-${id}" class="space-y-0.5">
                                                ${listHtml}
                                            </div>
                                        </div>
                                    </div>
                                `;
                            };

                            const routeReqs = reqs.filter(r => r.new_data?.request_type === 'update_route_info' || r.new_data?.request_type === 'update_route_path').flatMap(r => [r.new_data.old_route_name, r.new_data.route_name]).filter(Boolean);
                            let routeMap = {};
                            if (routeReqs.length > 0) {
                                const { data: curRoutes } = await window.sb.from('route_info').select('*').in('route_name', routeReqs);
                                if (curRoutes) curRoutes.forEach(rt => routeMap[rt.route_name] = rt);
                            }
                            content.innerHTML = reqs.map(r => {
                                const d = r.new_data;
                                const type = d.request_type || 'Unknown';
                                const username = userMap[r.requester_id] || 'Ẩn danh';
                                const curV = vMap[r.license_plate] || {};
                                const curP = pMap[d.photo_id] || {};
                                const curOp = opMap[d.operator_name] || {};
                                const curMdl = mdlMap[d.model_name] || {};
                                const curRoute = routeMap[d.old_route_name] || routeMap[d.route_name] || {};
                                if (type === 'update_vehicle_info') {
                                    const tagNew = '<span class="text-red-500 font-bold ml-1 text-[9px]">[MỚI]</span>';
                                    const curRouteFull = app.admin.formatRouteCanonical(curP.route_no, curV.license_plate || r.license_plate, curP.type, curP.borrowed_route);
                                    const reqRouteFull = app.admin.formatRouteCanonical(d.route, d.license_plate || curV.license_plate || r.license_plate, d.type || curP.type, d.borrowed_route);
                                    const curRouteDisplay = app.admin.stripRouteProvince(curRouteFull, curP.type || 'bus');
                                    const reqRouteDisplay = app.admin.stripRouteProvince(reqRouteFull, d.type || curP.type || 'bus');
                                    const isRouteChanged = reqRouteFull.trim().toLowerCase() !== curRouteFull.trim().toLowerCase();
                                    if (!app.admin.originalData) app.admin.originalData = {};
                                    app.admin.originalData['req_' + r.id] = { plate: d.license_plate, operator: d.operator, type: d.type, route: reqRouteFull, model: d.model, location: curP.location };
                                    return `
                                    <div class="admin-card overflow-visible">
                                        <div class="admin-card-header"><span class="font-bold text-xs text-blue-600">SỬA THÔNG TIN</span><span class="text-xs text-muted-foreground">${app.utils.cleanText(username)}</span></div>
                                        <div class="admin-card-body text-xs">
                                            <p class="mb-2 text-xs font-bold text-muted-foreground">Thông tin gốc (Hiện tại):</p>
                                            <div class="space-y-1 mb-4 text-xs opacity-75 border p-2 rounded bg-card">
                                                <div><span class="font-bold">BKS:</span> ${app.utils.escapeAttr(curV.license_plate || '-')}</div>
                                                <div><span class="font-bold">Đơn vị:</span> ${app.utils.escapeAttr(curP.operator || '-')}</div>
                                                <div><span class="font-bold">Dòng xe:</span> ${app.utils.escapeAttr(curV.model || '-')}</div>
                                                <div><span class="font-bold">Tuyến:</span> ${app.utils.escapeAttr(curRouteDisplay || '-')}</div>
                                                <div><span class="font-bold">Loại xe:</span> ${curP.type === 'coach' ? 'Xe khách' : (curP.type === 'bus' ? 'Xe buýt' : '-')}</div>
                                                <div><span class="font-bold">Vị trí:</span> ${app.utils.escapeAttr(curP.location || '-')}</div>
                                                <div><span class="font-bold">Ghi chú:</span> ${app.utils.escapeAttr(curP.note || '-')}</div>
                                            </div>
                                            <p class="mb-2 font-bold text-red-500">[MỚI] Yêu cầu cập nhật thành:</p>
                                            <div class="grid grid-cols-2 gap-2 mb-2">
                                                <div><span class="admin-label">BKS ${d.license_plate !== curV.license_plate ? tagNew : ''}</span><input type="text" id="req-plate-${r.id}" value="${app.utils.escapeAttr(d.license_plate)}" class="admin-input font-bold transition-colors" oninput="app.utils.formatPlateInput(this)" onchange="app.admin.checkPlateAdmin(this, '${r.id}', 'req')"></div>
                                                <div>
                                                    <span class="admin-label">Đơn vị ${d.operator !== curP.operator ? tagNew : ''}</span>
                                                    <div class="relative">
                                                        <input type="text" id="req-op-${r.id}" value="${app.utils.escapeAttr(d.operator)}" class="admin-input" oninput="app.utils.formatNoPunctuation(this); app.utils.triggerSuggestion('req-op-${r.id}', 'req-sug-op-${r.id}', this.value, 'operator')">
                                                        <div id="req-sug-op-${r.id}" class="suggestion-box"></div>
                                                    </div>
                                                </div>
                                                <div>
                                                    <span class="admin-label">Dòng xe ${d.model !== curV.model ? tagNew : ''}</span>
                                                    <div class="relative">
                                                        <input type="text" id="req-model-${r.id}" value="${app.utils.escapeAttr(d.model || '')}" class="admin-input" oninput="app.utils.triggerSuggestion('req-model-${r.id}', 'req-sug-model-${r.id}', this.value, 'model')">
                                                        <div id="req-sug-model-${r.id}" class="suggestion-box"></div>
                                                    </div>
                                                </div>
                                                <div>
                                                    <span class="admin-label">Tuyến ${isRouteChanged ? tagNew : ''}</span>
                                                    <div class="relative">
                                                        <input type="text" id="req-route-${r.id}" value="${app.utils.escapeAttr(reqRouteDisplay || '')}" data-route-name="${app.utils.escapeAttr(reqRouteFull || '')}" class="admin-input cursor-pointer bg-card select-none caret-transparent" readonly onfocus="this.blur()" onclick="this.blur(); app.route.openSelector({ targetInputId: 'req-route-${r.id}', vehicleType: document.getElementById('req-type-${r.id}') ? document.getElementById('req-type-${r.id}').value : '${d.type || curP.type || ''}', selectedRoute: this.dataset.routeName || this.value })">
                                                    </div>
                                                </div>
                                            </div>
                                            <div class="grid grid-cols-1 gap-2 mb-2">
                                                <div><span class="admin-label">Loại xe ${d.type !== curP.type ? tagNew : ''}</span><select id="req-type-${r.id}" class="admin-input"><option value="bus" ${d.type === 'bus' ? 'selected' : ''}>Xe buýt</option><option value="coach" ${d.type === 'coach' ? 'selected' : ''}>Xe khách</option></select></div>
                                            </div>
                                            <div class="mb-2"><span class="admin-label">Vị trí (Chỉ cập nhật ảnh này)</span><input type="text" id="req-loc-${r.id}" value="${app.utils.escapeAttr(d.location || '')}" class="admin-input"></div>
                                            <div class="mb-2"><span class="admin-label">Ghi chú (Chỉ cập nhật ảnh này)</span><textarea id="req-note-${r.id}" class="admin-input">${app.utils.cleanText(d.note || '')}</textarea></div>
                                            <div class="flex gap-2 mt-3">
                                                <button onclick="app.admin.approveReq('${r.id}', this, 'info')" class="flex-1 bg-green-600 text-white py-1.5 font-bold rounded hover:bg-green-700">DUYỆT</button>
                                                <button onclick="app.admin.denyReq('${r.id}', this)" class="flex-1 bg-red-600 text-white py-1.5 font-bold rounded hover:bg-red-700">HỦY</button>
                                            </div>
                                        </div>
                                    </div>`;
                                } else if (type === 'update_route_info') {
                                    const curIcon = curRoute.metadata?.icon_type || 'default';
                                    const reqIcon = d.metadata?.icon_type || 'default';
                                    const getIconLabel = (val) => {
                                        if (val === 'circle') return 'Hình tròn';
                                        if (val === 'trapezoid') return 'Hình thang cân';
                                        return 'Mặc định';
                                    };
                                    const curRouteNo = curRoute.route_no || (!curRoute.route_name ? '' : (curRoute.route_name.includes(' - ') ? curRoute.route_name.split(' - ')[0].trim() : curRoute.route_name));
                                    const curProv = curRoute.province || (!curRoute.route_name ? '' : (curRoute.route_name.includes(' - ') ? curRoute.route_name.split(' - ').slice(1).join(' - ').trim() : ''));
                                    const reqRouteNo = d.route_no || curRouteNo || (d.route_name && d.route_name.includes(' - ') ? d.route_name.split(' - ')[0].trim() : (d.route_name || ''));
                                    const reqProv = d.province || curProv || (d.route_name && d.route_name.includes(' - ') ? d.route_name.split(' - ').slice(1).join(' - ').trim() : '');
                                    
                                    return `
                                    <div class="admin-card overflow-visible">
                                        <div class="admin-card-header bg-teal-50"><span class="font-bold text-xs text-teal-600">CẬP NHẬT TUYẾN</span><span class="text-xs text-muted-foreground">${username}</span></div>
                                        <div class="admin-card-body text-xs">
                                            <p class="font-bold text-sm mb-2 text-foreground"><i class="fa-solid fa-route mr-1 text-muted-foreground"></i> ${app.utils.escapeAttr(d.route_name)}</p>
                                            <p class="mb-2 text-xs font-bold text-muted-foreground">Thông tin gốc (Hiện tại):</p>
                                            <div class="space-y-1 mb-4 text-xs opacity-75 border p-2 rounded bg-card">
                                                <div><span class="font-bold">Loại xe:</span> ${curRoute.metadata?.vehicle_type === 'coach' ? 'Xe khách' : 'Xe buýt'}</div>
                                                <div><span class="font-bold">Số hiệu & Tỉnh/TP:</span> ${app.utils.escapeAttr(curRouteNo || '-')} ${curProv ? '(' + app.utils.escapeAttr(curProv) + ')' : ''}</div>
                                                <div><span class="font-bold">Trạng thái:</span> ${curRoute.is_inactive ? '<span class="text-red-500 font-bold">Dừng hoạt động</span>' : 'Đang hoạt động'}</div>
                                                <div><span class="font-bold">Lộ trình (Rút gọn):</span> ${app.utils.escapeAttr(curRoute.short_path || '-')}</div>
                                                <div><span class="font-bold">Mô tả:</span> ${app.utils.escapeAttr(curRoute.description || '-')}</div>
                                                <div><span class="font-bold">Giá vé lượt:</span> ${app.utils.escapeAttr(curRoute.metadata?.ticket_price || '-')}</div>
                                                <div><span class="font-bold">Giãn cách, TG:</span> ${app.utils.escapeAttr(curRoute.metadata?.headway || '-')}</div>
                                                <div><span class="font-bold">Xe lăn:</span> ${curRoute.metadata?.wheelchair_support ? 'Có' : 'Không'}</div>
                                                <div><span class="font-bold">Kiểu Icon:</span> ${getIconLabel(curIcon)}</div>
                                            </div>
                                            <p class="mb-2 font-bold text-red-500">[MỚI] Yêu cầu cập nhật thành:</p>
                                            
                                            <div class="grid grid-cols-2 gap-2 mb-2">
                                                <div>
                                                    <span class="admin-label">Số hiệu tuyến ${reqRouteNo && curRouteNo && reqRouteNo !== curRouteNo ? '<span class="text-red-500 font-bold ml-1 text-[9px]">[MỚI]</span>' : ''}</span>
                                                    <input type="text" id="req-route-no-${r.id}" class="admin-input font-bold" value="${app.utils.escapeAttr(reqRouteNo)}">
                                                </div>
                                                <div>
                                                    <span class="admin-label">Tỉnh / Thành phố ${reqProv && curProv && reqProv.toLowerCase() !== curProv.toLowerCase() ? '<span class="text-red-500 font-bold ml-1 text-[9px]">[MỚI]</span>' : ''}</span>
                                                    ${renderCustomProvinceDropdown(r.id, '', reqProv)}
                                                </div>
                                            </div>
                                            <div class="mb-2">
                                                <span class="admin-label">Loại xe ${d.metadata?.vehicle_type && d.metadata?.vehicle_type !== curRoute.metadata?.vehicle_type ? '<span class="text-red-500 font-bold ml-1 text-[9px]">[MỚI]</span>' : ''}</span>
                                                <select id="req-route-type-${r.id}" class="admin-input">
                                                    <option value="bus" ${(d.metadata?.vehicle_type || curRoute.metadata?.vehicle_type || 'bus') === 'bus' ? 'selected' : ''}>Xe buýt</option>
                                                    <option value="coach" ${(d.metadata?.vehicle_type || curRoute.metadata?.vehicle_type) === 'coach' ? 'selected' : ''}>Xe khách</option>
                                                </select>
                                            </div>
                                            <div class="mb-2 flex items-center justify-between bg-card border border-border rounded p-2">
                                                <span class="text-xs font-bold text-foreground">Dừng hoạt động ${d.is_inactive !== curRoute.is_inactive ? '<span class="text-red-500 font-bold ml-1 text-[9px]">[MỚI]</span>' : ''}</span>
                                                <input type="checkbox" id="req-route-inactive-${r.id}" ${d.is_inactive ? 'checked' : ''} class="w-4 h-4 cursor-pointer">
                                            </div>
                                            <div class="mb-2">
                                                <span class="admin-label">Lộ trình (Rút gọn) ${d.short_path !== curRoute.short_path ? '<span class="text-red-500 font-bold ml-1 text-[9px]">[MỚI]</span>' : ''}</span>
                                                <input type="text" id="req-route-short-${r.id}" class="admin-input" value="${app.utils.escapeAttr(d.short_path || '')}">
                                            </div>
                                            <div class="mb-2">
                                                <span class="admin-label">Mô tả chi tiết ${d.description !== curRoute.description ? '<span class="text-red-500 font-bold ml-1 text-[9px]">[MỚI]</span>' : ''}</span>
                                                <textarea id="req-route-desc-${r.id}" class="admin-input" rows="3">${app.utils.escapeAttr(d.description || '')}</textarea>
                                            </div>
                                            <div class="mb-2">
                                                <span class="admin-label">Giá vé lượt ${d.metadata?.ticket_price !== curRoute.metadata?.ticket_price ? '<span class="text-red-500 font-bold ml-1 text-[9px]">[MỚI]</span>' : ''}</span>
                                                <input type="text" id="req-route-ticket-${r.id}" class="admin-input" value="${app.utils.escapeAttr(d.metadata?.ticket_price || '')}">
                                            </div>
                                            <div class="mb-2">
                                                <span class="admin-label">Giãn cách, TG hoạt động ${d.metadata?.headway !== curRoute.metadata?.headway ? '<span class="text-red-500 font-bold ml-1 text-[9px]">[MỚI]</span>' : ''}</span>
                                                <input type="text" id="req-route-headway-${r.id}" class="admin-input" value="${app.utils.escapeAttr(d.metadata?.headway || '')}">
                                            </div>
                                            <div class="mb-2 flex items-center justify-between bg-card border border-border rounded p-2">
                                                <span class="text-xs font-bold text-foreground">Có hỗ trợ xe lăn ${d.metadata?.wheelchair_support !== curRoute.metadata?.wheelchair_support ? '<span class="text-red-500 font-bold ml-1 text-[9px]">[MỚI]</span>' : ''}</span>
                                                <input type="checkbox" id="req-route-wheelchair-${r.id}" ${d.metadata?.wheelchair_support ? 'checked' : ''} class="w-4 h-4 cursor-pointer">
                                            </div>
                                            <div class="mb-2">
                                                <span class="admin-label">Kiểu Icon hiển thị ${reqIcon !== curIcon ? '<span class="text-red-500 font-bold ml-1 text-[9px]">[MỚI]</span>' : ''}</span>
                                                <select id="req-route-icon-${r.id}" class="admin-input">
                                                    <option value="default" ${reqIcon === 'default' ? 'selected' : ''}>Mặc định</option>
                                                    <option value="circle" ${reqIcon === 'circle' ? 'selected' : ''}>Hình tròn (Max 5 kí tự)</option>
                                                    <option value="trapezoid" ${reqIcon === 'trapezoid' ? 'selected' : ''}>Hình thang cân (Max 5 kí tự)</option>
                                                </select>
                                            </div>
                                            
                                            <div class="flex gap-2 mt-3">
                                                <button onclick="app.admin.approveReq('${r.id}', this, 'route_info')" class="flex-1 bg-green-600 text-white py-1.5 font-bold rounded hover:bg-green-700">DUYỆT</button>
                                                <button onclick="app.admin.denyReq('${r.id}', this)" class="flex-1 bg-red-600 text-white py-1.5 font-bold rounded hover:bg-red-700">TỪ CHỐI</button>
                                            </div>
                                        </div>
                                    </div>`;
                                } else if (type === 'update_route_path') {
                                    const forwardStops = d.route_paths?.forward?.stops || [];
                                    const returnStops = d.route_paths?.return?.stops || [];
                                    const fwdLen = forwardStops.length;
                                    const retLen = returnStops.length;
                                    const fwdTerm = fwdLen > 0 ? `${forwardStops[0]?.name || ''} ➔ ${forwardStops[fwdLen - 1]?.name || ''}` : 'Chưa có điểm dừng';
                                    const retTerm = retLen > 0 ? `${returnStops[0]?.name || ''} ➔ ${returnStops[retLen - 1]?.name || ''}` : 'Chưa có điểm dừng';

                                    if (!app.admin.routePathPreviewMap) app.admin.routePathPreviewMap = {};
                                    app.admin.routePathPreviewMap[r.id] = { routeName: d.route_name, paths: d.route_paths };

                                    return `
                                    <div class="admin-card overflow-visible">
                                        <div class="admin-card-header bg-teal-50"><span class="font-bold text-xs text-teal-600">LỘ TRÌNH & ĐIỂM DỪNG</span><span class="text-xs text-muted-foreground">${username}</span></div>
                                        <div class="admin-card-body text-xs">
                                            <p class="font-bold text-sm mb-2 text-foreground"><i class="fa-solid fa-map-location-dot mr-1 text-teal-600"></i> ${app.utils.escapeAttr(d.route_name)}</p>
                                            
                                            <div class="space-y-2 mb-3">
                                                <div onclick="app.admin.previewRoutePath('${r.id}', 'forward')" class="p-2.5 rounded bg-card border border-border cursor-pointer hover:border-ring dark:hover:border-zinc-400 transition group" title="Bấm để xem bản đồ lộ trình chiều đi">
                                                    <div class="font-bold text-foreground flex items-center justify-between mb-1">
                                                        <span class="flex items-center gap-1.5"><i class="fa-solid fa-arrow-right text-[10px] text-teal-600"></i> Chiều đi:</span>
                                                        <div class="flex items-center gap-2">
                                                            <span class="text-muted-foreground text-[10px] font-bold">${fwdLen} điểm dừng</span>
                                                            <span class="text-[10px] font-semibold text-teal-600 dark:text-teal-400 opacity-80 group-hover:opacity-100 flex items-center gap-1"><i class="fa-solid fa-map"></i> Xem bản đồ</span>
                                                        </div>
                                                    </div>
                                                    <div class="text-[11px] text-foreground truncate">${app.utils.escapeHtml(fwdTerm)}</div>
                                                </div>
                                                <div onclick="app.admin.previewRoutePath('${r.id}', 'return')" class="p-2.5 rounded bg-card border border-border cursor-pointer hover:border-ring dark:hover:border-zinc-400 transition group" title="Bấm để xem bản đồ lộ trình chiều về">
                                                    <div class="font-bold text-foreground flex items-center justify-between mb-1">
                                                        <span class="flex items-center gap-1.5"><i class="fa-solid fa-arrow-left text-[10px] text-teal-600"></i> Chiều về:</span>
                                                        <div class="flex items-center gap-2">
                                                            <span class="text-muted-foreground text-[10px] font-bold">${retLen} điểm dừng</span>
                                                            <span class="text-[10px] font-semibold text-teal-600 dark:text-teal-400 opacity-80 group-hover:opacity-100 flex items-center gap-1"><i class="fa-solid fa-map"></i> Xem bản đồ</span>
                                                        </div>
                                                    </div>
                                                    <div class="text-[11px] text-foreground truncate">${app.utils.escapeHtml(retTerm)}</div>
                                                </div>
                                            </div>

                                            <div class="flex gap-2 mt-3">
                                                <button onclick="app.admin.approveReq('${r.id}', this, 'update_route_path')" class="flex-1 bg-green-600 text-white py-1.5 font-bold rounded hover:bg-green-700">DUYỆT LỘ TRÌNH</button>
                                                <button onclick="app.admin.denyReq('${r.id}', this)" class="flex-1 bg-red-600 text-white py-1.5 font-bold rounded hover:bg-red-700">TỪ CHỐI</button>
                                            </div>
                                        </div>
                                    </div>`;
                                } else if (type === 'create_route_info') {
                                    const cIcon = d.metadata?.icon_type || 'default';
                                    const cType = d.metadata?.vehicle_type || 'bus';
                                    return `
                                    <div class="admin-card overflow-visible">
                                        <div class="admin-card-header bg-teal-50"><span class="font-bold text-xs text-teal-600">TẠO TUYẾN MỚI</span><span class="text-xs text-muted-foreground">${username}</span></div>
                                        <div class="admin-card-body text-xs">
                                            <p class="font-bold text-sm mb-2 text-foreground"><i class="fa-solid fa-route mr-1 text-muted-foreground"></i> ${app.utils.escapeAttr(d.route_name)}</p>
                                            <div class="grid grid-cols-2 gap-2 mb-2">
                                                <div>
                                                    <span class="admin-label">Số hiệu tuyến</span>
                                                    <input type="text" id="req-c-route-no-${r.id}" class="admin-input font-bold" value="${app.utils.escapeAttr(d.route_no || '')}">
                                                </div>
                                                <div>
                                                    <span class="admin-label">Tỉnh / Thành phố</span>
                                                    ${renderCustomProvinceDropdown(r.id, 'c', d.province || '')}
                                                </div>
                                            </div>
                                            <div class="mb-2">
                                                <span class="admin-label">Loại phương tiện</span>
                                                <select id="req-c-route-type-${r.id}" class="admin-input">
                                                    <option value="bus" ${cType === 'bus' ? 'selected' : ''}>Xe buýt</option>
                                                    <option value="coach" ${cType === 'coach' ? 'selected' : ''}>Xe khách</option>
                                                </select>
                                            </div>
                                            <div class="mb-2 flex items-center justify-between bg-card border border-border rounded p-2">
                                                <span class="text-xs font-bold text-foreground">Dừng hoạt động</span>
                                                <input type="checkbox" id="req-c-route-inactive-${r.id}" ${d.is_inactive ? 'checked' : ''} class="w-4 h-4 cursor-pointer">
                                            </div>
                                            <div class="mb-2">
                                                <span class="admin-label">Lộ trình ngắn</span>
                                                <input type="text" id="req-c-route-short-${r.id}" class="admin-input" value="${app.utils.escapeAttr(d.short_path || '')}">
                                            </div>
                                            <div class="mb-2">
                                                <span class="admin-label">Mô tả</span>
                                                <textarea id="req-c-route-desc-${r.id}" class="admin-input" rows="3">${app.utils.escapeAttr(d.description || '')}</textarea>
                                            </div>
                                            <div class="mb-2">
                                                <span class="admin-label">Giá vé lượt</span>
                                                <input type="text" id="req-c-route-ticket-${r.id}" class="admin-input" value="${app.utils.escapeAttr(d.metadata?.ticket_price || '')}">
                                            </div>
                                            <div class="mb-2">
                                                <span class="admin-label">Giãn cách, TG hoạt động</span>
                                                <input type="text" id="req-c-route-headway-${r.id}" class="admin-input" value="${app.utils.escapeAttr(d.metadata?.headway || '')}">
                                            </div>
                                            <div class="mb-2 flex items-center justify-between bg-card border border-border rounded p-2">
                                                <span class="text-xs font-bold text-foreground">Hỗ trợ xe lăn</span>
                                                <input type="checkbox" id="req-c-route-wheelchair-${r.id}" ${d.metadata?.wheelchair_support ? 'checked' : ''} class="w-4 h-4 cursor-pointer">
                                            </div>
                                            <div class="mb-2">
                                                <span class="admin-label">Kiểu Icon hiển thị</span>
                                                <select id="req-c-route-icon-${r.id}" class="admin-input">
                                                    <option value="default" ${cIcon === 'default' ? 'selected' : ''}>Mặc định</option>
                                                    <option value="circle" ${cIcon === 'circle' ? 'selected' : ''}>Hình tròn (Max 5 kí tự)</option>
                                                    <option value="trapezoid" ${cIcon === 'trapezoid' ? 'selected' : ''}>Hình thang cân (Max 5 kí tự)</option>
                                                </select>
                                            </div>
                                            
                                            <div class="flex gap-2 mt-3">
                                                <button onclick="app.admin.approveReq('${r.id}', this, 'create_route_info')" class="flex-1 bg-green-600 text-white py-1.5 font-bold rounded hover:bg-green-700">DUYỆT TẠO</button>
                                                <button onclick="app.admin.denyReq('${r.id}', this)" class="flex-1 bg-red-600 text-white py-1.5 font-bold rounded hover:bg-red-700">TỪ CHỐI</button>
                                            </div>
                                        </div>
                                    </div>`;
                                } else if (type === 'delete_route') {
                                    return `
                                    <div class="admin-card overflow-visible">
                                        <div class="admin-card-header bg-red-50"><span class="font-bold text-xs text-red-600">YÊU CẦU XÓA TUYẾN</span><span class="text-xs text-muted-foreground">${username}</span></div>
                                        <div class="admin-card-body text-xs">
                                            <p class="font-bold text-sm mb-2 text-foreground"><i class="fa-solid fa-triangle-exclamation mr-1 text-red-500"></i> Xóa tuyến: ${app.utils.escapeAttr(d.route_name)}</p>
                                            <div class="p-2.5 bg-card border border-border rounded text-xs leading-relaxed mb-3">
                                                Chuyển toàn bộ ảnh và lịch sử xe sang tuyến: <strong class="text-foreground">${app.utils.escapeAttr(d.dest_route_name || d.dest_route_no || 'Ngoài giờ hoạt động')}</strong>.
                                            </div>
                                            <div class="flex gap-2 mt-3">
                                                <button onclick="app.admin.approveReq('${r.id}', this, 'delete_route')" class="flex-1 bg-red-600 text-white py-1.5 font-bold rounded hover:bg-red-700">DUYỆT XÓA</button>
                                                <button onclick="app.admin.denyReq('${r.id}', this)" class="flex-1 bg-gray-600 text-white py-1.5 font-bold rounded hover:bg-gray-700">TỪ CHỐI</button>
                                            </div>
                                        </div>
                                    </div>`;
                                } else if (type === 'unmerge_vehicle') {
                                    let details = `<div class="p-3 bg-red-50 border border-red-200 rounded text-red-800 text-sm">
                                        <p class="font-bold mb-1"><i class="fa-solid fa-scissors mr-1"></i> Yêu cầu tách xe</p>
                                        <p>Đề xuất tách biển số <strong>${app.utils.escapeAttr(d.target_plate)}</strong> ra khỏi xe <strong>${app.utils.escapeAttr(r.license_plate)}</strong>.</p>
                                        ${d.reason ? `<p class="mt-2 text-xs text-red-600">Lý do: ${app.utils.escapeAttr(d.reason)}</p>` : ''}
                                    </div>`;
                                    
                                    return `
                                    <div class="admin-card">
                                        <div class="flex justify-between items-start mb-3 border-b border-border pb-2">
                                            <div>
                                                <div class="text-xs text-muted-foreground mb-1"><i class="fa-solid fa-user-pen mr-1"></i> ${app.utils.escapeAttr(username)}</div>
                                                <h4 class="font-bold text-foreground text-sm">Tách Lịch sử Xe</h4>
                                            </div>
                                            <span class="text-xs bg-red-100 text-red-800 px-2 py-1 rounded font-bold">TÁCH XE</span>
                                        </div>
                                        <div class="mb-4">${details}</div>
                                        <div class="flex gap-2">
                                            <button onclick="app.admin.approveReq('${r.id}', this, 'unmerge_vehicle')" class="flex-1 bg-green-600 text-white px-3 py-2 text-xs font-bold rounded-md hover:bg-green-700 transition">DUYỆT</button>
                                            <button onclick="app.admin.denyReq('${r.id}', this)" class="bg-card border border-border text-foreground px-3 py-2 text-xs font-bold rounded-md hover:bg-accent transition">TỪ CHỐI</button>
                                        </div>
                                    </div>`;
                                } else if (type === 'update_history') {
                                    if (!app.admin.originalData) app.admin.originalData = {};
                                    const oldHistories = hMap[r.license_plate] || [];
                                    oldHistories.sort((a, b) => (a.display_order || 0) - (b.display_order || 0));
                                    let oldHHtml = `<p class="mb-2 text-xs font-bold text-muted-foreground">Lịch sử hiện tại (${oldHistories.length} mục):</p><div class="space-y-1 mb-4 text-xs opacity-75">`;
                                    if (oldHistories.length === 0) {
                                        oldHHtml += `<div class="text-muted-foreground">Không có dữ liệu lịch sử cũ</div>`;
                                    } else {
                                        oldHistories.forEach(old => {
                                            const oldRouteFull = app.admin.formatRouteCanonical(old.route, old.plate || r.license_plate, curV.type || 'bus');
                                            const oldRouteDisp = app.admin.stripRouteProvince(oldRouteFull, curV.type || 'bus');
                                            oldHHtml += `<div class="border p-1.5 rounded bg-card">Biển: <span class="font-bold">${app.utils.escapeAttr(old.plate||'-')}</span> | Ngày: ${old.effective_date||'-'} | ĐV: ${app.utils.escapeAttr(old.operator||'-')} | Tuyến: ${app.utils.escapeAttr(oldRouteDisp||'-')}</div>`;
                                        });
                                    }
                                    oldHHtml += `</div>`;
                                    let details = oldHHtml + `<p class="mb-2 font-bold text-red-500">[MỚI] Yêu cầu cập nhật thành ${d.history_items.length} mục:</p><div id="req-h-list-${r.id}" class="space-y-2">`;
                                    d.history_items.forEach((h, i) => {
                                        const hRouteFull = app.admin.formatRouteCanonical(h.route, h.plate || r.license_plate, curV.type || 'bus');
                                        const hRouteDisp = app.admin.stripRouteProvince(hRouteFull, curV.type || 'bus');
                                        app.admin.originalData[`req-h_${r.id}_${i}`] = { plate: h.plate || '', operator: h.operator || '', route: hRouteFull, note: h.note || '' };
                                        let oh = oldHistories.find(old => old.plate === h.plate);
                                        if (!oh) oh = oldHistories[i];
                                        oh = oh || {};
                                        const ohRouteFull = app.admin.formatRouteCanonical(oh.route, oh.plate || r.license_plate, curV.type || 'bus');
                                        const tagNew = '<span class="text-red-500 font-bold ml-1 text-[9px]">[MỚI]</span>';
                                        const hasChanged = (oldVal, newVal) => String(oldVal || '').trim() !== String(newVal || '').trim();
                                        const plateTag = hasChanged(oh.plate, h.plate) ? tagNew : '';
                                        const dateTag = hasChanged(oh.effective_date, h.effective_date) ? tagNew : '';
                                        const opTag = hasChanged(oh.operator, h.operator) ? tagNew : '';
                                        const routeTag = hasChanged(ohRouteFull.toLowerCase(), hRouteFull.toLowerCase()) ? tagNew : '';
                                        const noteTag = hasChanged(oh.note, h.note) ? tagNew : '';
                                        details += `
                                        <div class="border border-border p-2 rounded relative">
                                            <div class="grid grid-cols-2 gap-2 mb-2">
                                                <div>
                                                    <span class="admin-label">Biển số cũ ${plateTag}</span>
                                                    <input type="text" id="req-h-plate-${r.id}-${i}" value="${app.utils.escapeAttr(h.plate || '')}" class="admin-input font-bold" oninput="app.utils.formatPlateInput(this)" onchange="app.admin.checkPlateAdmin(this, '${r.id}_${i}', 'req-h')">
                                                </div>
                                                <div class="flex flex-col min-w-[120px] flex-1">
                                                    <label class="text-[10px] text-muted-foreground font-bold mb-1 ml-1">Ngày ${dateTag}</label>
                                                    <input type="text" id="req-h-date-${r.id}-${i}" placeholder="DD/MM/YYYY" maxlength="10" oninput="app.utils.formatDateInput(this)" value="${app.utils.escapeAttr(app.utils.formatDateToDDMMYYYY(h.effective_date) || '')}" class="admin-input font-mono text-center">
                                                </div>
                                            </div>
                                            <div class="grid grid-cols-2 gap-2 mb-2">
                                                <div>
                                                    <span class="admin-label">Đơn vị ${opTag}</span>
                                                    <div class="relative">
                                                        <input type="text" id="req-h-op-${r.id}-${i}" value="${app.utils.escapeAttr(h.operator || '')}" class="admin-input" oninput="app.utils.triggerSuggestion('req-h-op-${r.id}-${i}', 'req-h-sug-op-${r.id}-${i}', this.value, 'operator')">
                                                        <div id="req-h-sug-op-${r.id}-${i}" class="suggestion-box"></div>
                                                    </div>
                                                </div>
                                                <div>
                                                    <span class="admin-label">Tuyến ${routeTag}</span>
                                                    <div class="relative">
                                                        <input type="text" id="req-h-route-${r.id}-${i}" value="${app.utils.escapeAttr(hRouteDisp || '')}" data-route-name="${app.utils.escapeAttr(hRouteFull || '')}" class="admin-input cursor-pointer bg-card select-none caret-transparent" readonly onfocus="this.blur()" onclick="this.blur(); app.route.openSelector({ targetInputId: 'req-h-route-${r.id}-${i}', vehicleType: '${curV.type || ''}', selectedRoute: this.dataset.routeName || this.value })">
                                                    </div>
                                                </div>
                                            </div>
                                            <div>
                                                <span class="admin-label">Ghi chú ${noteTag}</span>
                                                <textarea id="req-h-note-${r.id}-${i}" class="admin-input resize-y min-h-[50px] overflow-hidden p-2" oninput="this.style.height = 'auto'; this.style.height = (this.scrollHeight + (this.offsetHeight - this.clientHeight)) + 'px'">${app.utils.escapeHtml(h.note || '')}</textarea>
                                            </div>
                                        </div>
                                        `;
                                    });
                                    details += `</div>`;
                                    return `
                                    <div class="admin-card overflow-visible">
                                        <div class="admin-card-header"><span class="font-bold text-xs text-amber-600">SỬA LỊCH SỬ XE: ${r.license_plate}</span><span class="text-xs text-muted-foreground">${username}</span></div>
                                        <div class="admin-card-body text-xs">
                                            <div class="mb-3 overflow-visible">${details}</div>
                                            <div class="flex gap-2">
                                                <button onclick="app.admin.approveReq('${r.id}', this, 'history', ${d.history_items.length})" class="flex-1 bg-green-600 text-white py-1.5 font-bold rounded hover:bg-green-700">DUYỆT</button>
                                                <button onclick="app.admin.denyReq('${r.id}', this)" class="flex-1 bg-red-600 text-white py-1.5 font-bold rounded hover:bg-red-700">HỦY</button>
                                            </div>
                                        </div>
                                    </div>`;
                                } else if (type === 'update_vehicle_details') {
                                    const tagNew = '<span class="text-red-500 font-bold ml-1 text-[9px]">[MỚI]</span>';
                                    if (!app.admin.originalData) app.admin.originalData = {};
                                    app.admin.originalData['req_' + r.id] = { plate: d.license_plate, operator: d.operator, type: d.type, route: d.route, model: d.model };
                                    return `
                                    <div class="admin-card overflow-visible">
                                        <div class="admin-card-header"><span class="font-bold text-xs text-purple-600">SỬA HỒ SƠ XE: ${r.license_plate}</span><span class="text-xs text-muted-foreground">${username}</span></div>
                                        <div class="admin-card-body text-xs">
                                            <p class="mb-2 text-xs font-bold text-muted-foreground">Thông tin gốc (Hiện tại):</p>
                                            <div class="space-y-1 mb-4 text-xs opacity-75 border p-2 rounded bg-card">
                                                <div><span class="font-bold">BKS:</span> ${app.utils.escapeAttr(curV.license_plate || '-')}</div>
                                                <div><span class="font-bold">Dòng xe:</span> ${app.utils.escapeAttr(curV.model || '-')}</div>
                                                <div><span class="font-bold">Ghi chú:</span> ${app.utils.escapeAttr(curV.note || '-')}</div>
                                            </div>
                                            <p class="mb-2 font-bold text-red-500">[MỚI] Yêu cầu cập nhật thành:</p>
                                            <div class="mb-2">
                                                <span class="admin-label">Dòng xe ${d.model !== curV.model ? tagNew : ''}</span>
                                                <div class="relative">
                                                    <input type="text" id="req-v-model-${r.id}" value="${app.utils.escapeAttr(d.model || '')}" class="admin-input" oninput="app.utils.triggerSuggestion('req-v-model-${r.id}', 'req-v-sug-model-${r.id}', this.value, 'model')">
                                                    <div id="req-v-sug-model-${r.id}" class="suggestion-box"></div>
                                                </div>
                                            </div>
                                            <div class="mb-2">
                                                <span class="admin-label">Ghi chú về xe ${d.note !== curV.note ? tagNew : ''}</span>
                                                <textarea id="req-v-note-${r.id}" class="admin-input" rows="3">${app.utils.escapeAttr(d.note || '')}</textarea>
                                            </div>
                                            <div class="flex gap-2 mt-3">
                                                <button onclick="app.admin.approveReq('${r.id}', this, 'vehicle_details')" class="flex-1 bg-green-600 text-white py-1.5 font-bold rounded hover:bg-green-700">DUYỆT</button>
                                                <button onclick="app.admin.denyReq('${r.id}', this)" class="flex-1 bg-red-600 text-white py-1.5 font-bold rounded hover:bg-red-700">HỦY</button>
                                            </div>
                                        </div>
                                    </div>`;
                                } else if (type === 'update_operator_info') {
                                    return `
                                    <div class="admin-card overflow-visible">
                                        <div class="admin-card-header bg-orange-50"><span class="font-bold text-xs text-orange-600">CẬP NHẬT NHÀ XE</span><span class="text-xs text-muted-foreground">${username}</span></div>
                                        <div class="admin-card-body text-xs">
                                            <p class="font-bold text-sm mb-2 text-foreground"><i class="fa-solid fa-building mr-1 text-muted-foreground"></i> ${app.utils.escapeAttr(d.operator_name)}</p>
                                            <p class="mb-2 text-xs font-bold text-muted-foreground">Thông tin gốc (Hiện tại):</p>
                                            <div class="space-y-1 mb-4 text-xs opacity-75 border p-2 rounded bg-card">
                                                <div><span class="font-bold">ĐVVH mẹ:</span> ${app.utils.escapeAttr(curOp.parent_operator || '-')}</div>
                                                <div><span class="font-bold">Logo URL:</span> ${curOp.logo_url ? `<a href="${app.utils.escapeAttr(curOp.logo_url)}" target="_blank" class="text-blue-500 underline">[Xem Ảnh]</a>` : '-'}</div>
                                                <div><span class="font-bold">Mô tả:</span> ${app.utils.escapeAttr(curOp.description || '-')}</div>
                                            </div>
                                            <p class="mb-2 font-bold text-red-500">[MỚI] Yêu cầu cập nhật thành:</p>
                                            <div class="mb-2">
                                                <span class="admin-label">ĐVVH mẹ ${d.parent_operator !== curOp.parent_operator ? '<span class="text-red-500 font-bold ml-1 text-[9px]">[MỚI]</span>' : ''}</span>
                                                <input type="text" id="req-op-parent-${r.id}" value="${app.utils.escapeAttr(d.parent_operator || '')}" class="admin-input" placeholder="Tùy chọn">
                                            </div>
                                            <div class="mb-2">
                                                <span class="admin-label">Logo URL ${d.logo_url !== curOp.logo_url ? '<span class="text-red-500 font-bold ml-1 text-[9px]">[MỚI]</span>' : ''}</span>
                                                <input type="text" id="req-op-logo-${r.id}" value="${app.utils.escapeAttr(d.logo_url || '')}" class="admin-input">
                                                ${d.logo_url ? `<img src="${app.utils.escapeAttr(d.logo_url.includes('wsrv.nl') ? d.logo_url : 'https://wsrv.nl/?url=' + encodeURIComponent(d.logo_url))}" class="mt-1 h-8 w-8 object-contain rounded-lg border border-border">` : ''}
                                            </div>
                                            ${(() => {
                                                let isInactiveReq = false;
                                                let rawDescReq = d.description || '';
                                                if (rawDescReq.startsWith('[STOPPED]')) {
                                                    isInactiveReq = true;
                                                    rawDescReq = rawDescReq.replace(/^\[STOPPED\]\s*/, '');
                                                }
                                                return `
                                                <div class="mb-2">
                                                    <span class="admin-label">Mô tả ${d.description !== curOp.description ? '<span class="text-red-500 font-bold ml-1 text-[9px]">[MỚI]</span>' : ''}</span>
                                                    <textarea id="req-op-desc-${r.id}" class="admin-input" rows="4">${app.utils.escapeAttr(rawDescReq)}</textarea>
                                                </div>
                                                <div class="mb-3 mt-1 flex items-center justify-between bg-red-50 p-2 rounded border border-red-200">
                                                    <span class="text-xs font-bold text-red-700">Đánh dấu đơn vị này đã dừng hoạt động</span>
                                                    <label class="relative inline-flex items-center cursor-pointer shrink-0 ml-4 self-center">
                                                        <input type="checkbox" id="req-op-inactive-${r.id}" ${isInactiveReq ? 'checked' : ''} class="sr-only peer">
                                                        <div class="w-11 h-6 bg-gray-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:bg-red-600 after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-border after:border after:rounded-full after:h-5 after:w-5 after:transition-all shadow-inner"></div>
                                                    </label>
                                                </div>
                                                `;
                                            })()}
                                            <div class="flex gap-2 mt-3">
                                                <button onclick="app.admin.approveReq('${r.id}', this, 'operator_info')" class="flex-1 bg-green-600 text-white py-1.5 font-bold rounded hover:bg-green-700">DUYỆT</button>
                                                ${app.role === 'manager' ? `<button onclick="app.admin.denyReq('${r.id}', this)" class="flex-1 bg-red-600 text-white py-1.5 font-bold rounded hover:bg-red-700">TỪ CHỐI</button>` : ''}
                                            </div>
                                        </div>
                                    </div>`;
                                } else if (type === 'update_model_info') {
                                    return `
                                    <div class="admin-card overflow-visible">
                                        <div class="admin-card-header bg-purple-50"><span class="font-bold text-xs text-purple-600">CẬP NHẬT DÒNG XE</span><span class="text-xs text-muted-foreground">${username}</span></div>
                                        <div class="admin-card-body text-xs">
                                            <p class="font-bold text-sm mb-2 text-foreground"><i class="fa-solid fa-layer-group mr-1 text-muted-foreground"></i> ${app.utils.escapeAttr(d.model_name)}</p>
                                            <p class="mb-2 text-xs font-bold text-muted-foreground">Thông tin gốc (Hiện tại):</p>
                                            <div class="space-y-1 mb-4 text-xs opacity-75 border p-2 rounded bg-card">
                                                <div><span class="font-bold">Logo Hãng:</span> ${curMdl.logo_url ? `<a href="${app.utils.escapeAttr(curMdl.logo_url)}" target="_blank" class="text-blue-500 underline">[Xem Ảnh]</a>` : '-'}</div>
                                                <div><span class="font-bold">Mô tả:</span> ${app.utils.escapeAttr(curMdl.description || '-')}</div>
                                            </div>
                                            <p class="mb-2 font-bold text-red-500">[MỚI] Yêu cầu cập nhật thành:</p>
                                            <div class="mb-2">
                                                <span class="admin-label">Logo Hãng (Tự động đồng bộ hãng) ${d.logo_url !== curMdl.logo_url ? '<span class="text-red-500 font-bold ml-1 text-[9px]">[MỚI]</span>' : ''}</span>
                                                <input type="text" id="req-mdl-logo-${r.id}" value="${app.utils.escapeAttr(d.logo_url || '')}" class="admin-input">
                                                ${d.logo_url ? `<img src="${app.utils.escapeAttr(d.logo_url.includes('wsrv.nl') ? d.logo_url : 'https://wsrv.nl/?url=' + encodeURIComponent(d.logo_url))}" class="mt-1 h-8 w-auto max-w-[80px] object-contain rounded-lg border border-border">` : ''}
                                            </div>
                                            <div class="mb-2">
                                                <span class="admin-label">Mô tả chi tiết Model ${d.description !== curMdl.description ? '<span class="text-red-500 font-bold ml-1 text-[9px]">[MỚI]</span>' : ''}</span>
                                                <textarea id="req-mdl-desc-${r.id}" class="admin-input" rows="4">${app.utils.escapeAttr(d.description || '')}</textarea>
                                            </div>
                                            <div class="flex gap-2 mt-3">
                                                <button onclick="app.admin.approveReq('${r.id}', this, 'model_info')" class="flex-1 bg-green-600 text-white py-1.5 font-bold rounded hover:bg-green-700">DUYỆT</button>
                                                <button onclick="app.admin.denyReq('${r.id}', this)" class="flex-1 bg-red-600 text-white py-1.5 font-bold rounded hover:bg-red-700">TỪ CHỐI</button>
                                            </div>
                                        </div>
                                    </div>`;
                                } else {
                                    return `
                                    <div class="admin-card overflow-visible">
                                        <div class="admin-card-header bg-muted"><span class="font-bold text-xs text-foreground">YÊU CẦU: ${app.utils.escapeAttr(type || 'KHÁC')}</span><span class="text-xs text-muted-foreground">${username}</span></div>
                                        <div class="admin-card-body text-xs">
                                            <p class="font-bold text-sm mb-2 text-foreground"><i class="fa-solid fa-file-lines mr-1 text-muted-foreground"></i> ${app.utils.escapeAttr(r.license_plate || r.id)}</p>
                                            <div class="space-y-1 mb-4 text-xs border p-2 rounded bg-card font-mono overflow-auto max-h-40">
                                                <pre class="text-[11px] whitespace-pre-wrap">${app.utils.escapeAttr(JSON.stringify(d, null, 2))}</pre>
                                            </div>
                                            <div class="flex gap-2 mt-3">
                                                <button onclick="app.admin.approveReq('${r.id}', this, '${type}')" class="flex-1 bg-green-600 text-white py-1.5 font-bold rounded hover:bg-green-700">DUYỆT</button>
                                                <button onclick="app.admin.denyReq('${r.id}', this)" class="flex-1 bg-red-600 text-white py-1.5 font-bold rounded hover:bg-red-700">TỪ CHỐI</button>
                                            </div>
                                        </div>
                                    </div>`;
                                }
                            }).join('');
                            if (count > 0 && Math.ceil(count / pageSize) > 1) {
                                const pager = document.createElement('div');
                                pager.id = 'adm-req-pager';
                                pager.className = 'mt-6 col-span-full';
                                content.appendChild(pager);
                                app.utils.renderPagination('adm-req-pager', app.adminReqPage, Math.ceil(count / pageSize), (newPage) => {
                                    app.adminReqPage = newPage;
                                    app.admin.loadTab('requests', true);
                                });
                            }
                            if (app.admin.update3x3UI) app.admin.update3x3UI();
                            if (app.admin.updateRulerUI) app.admin.updateRulerUI();
                        }
                        else if (tab === 'comments') {
                            const { data } = await window.sb.from('photo_comments')
                                .select('*, profiles(username), photos(license_plate)')
                                .order('created_at', {ascending: false}).limit(500);
                            if (app.admin._activeLoadToken !== currentLoadToken || app.adminTab !== tab) return;
                            app.admin.commentsData.data = data || [];
                            app.admin.commentsData.page = 1;
                            content.innerHTML = `
                            <div class="col-span-full">
                                <h3 class="font-bold mb-4 text-sm text-foreground">Quản lý bình luận toàn hệ thống</h3>
                                <div class="overflow-x-auto border border-border rounded-md">
                                    <table class="w-full text-left text-sm">
                                        <thead class="bg-card border-b border-border text-foreground text-[11px]">
                                            <tr>
                                                <th class="p-3">Thời gian</th>
                                                <th class="p-3">Người đăng</th>
                                                <th class="p-3">Xe</th>
                                                <th class="p-3 w-full">Nội dung</th>
                                                <th class="p-3 text-center">Hành động</th>
                                            </tr>
                                        </thead>
                                        <tbody id="adm-comments-content" class="divide-y divide-border">
                                            <tr><td colspan="5" class="p-4 text-center text-muted-foreground"><span class="tracker-dots tracker-dots-sm" aria-hidden="true"><span></span><span></span><span></span></span> Đang tải...</td></tr>
                                        </tbody>
                                    </table>
                                </div>
                                <div id="adm-comments-pager" class="mt-6 w-full flex justify-center"></div>
                            </div>`;
                            app.admin.renderCommentsData();
                        } else if (tab === 'manager') {
                            if (app.role !== 'manager') {
                                content.innerHTML = '<p class="col-span-full p-4 text-red-500 font-bold">Bạn không có quyền truy cập khu vực này.</p>';
                                return;
                            }
                            content.className = "col-span-full";
                            content.innerHTML = `
                                <div class="bg-card border border-border rounded-lg shadow-sm p-4 md:p-6 mb-6">
                                    <div class="flex gap-2 mb-4 overflow-x-auto">
                                        <button onclick="app.admin.switchManagerTab('denied')" id="mgr-tab-denied" class="font-bold text-sm px-4 py-2 bg-black text-white rounded transition whitespace-nowrap">Ảnh bị từ chối</button>
                                         <button onclick="app.admin.switchManagerTab('logs')" id="mgr-tab-logs" class="font-bold text-sm px-4 py-2 bg-card text-foreground border border-border rounded hover:bg-accent transition whitespace-nowrap">Nhật ký hoạt động</button>
                                        <button onclick="app.admin.switchManagerTab('bans')" id="mgr-tab-bans" class="font-bold text-sm px-4 py-2 bg-card text-foreground border border-border rounded hover:bg-accent transition whitespace-nowrap"><i class="fa-solid fa-users mr-1"></i> Quản lý người dùng</button>
                                        <button onclick="app.admin.switchManagerTab('email')" id="mgr-tab-email" class="font-bold text-sm px-4 py-2 bg-card text-foreground border border-border rounded hover:bg-accent transition whitespace-nowrap"><i class="fa-solid fa-envelope mr-1"></i> Gửi Email</button>
                                        <button onclick="app.admin.switchManagerTab('settings')" id="mgr-tab-settings" class="font-bold text-sm px-4 py-2 bg-card text-foreground border border-border rounded hover:bg-accent transition whitespace-nowrap"><i class="fa-solid fa-sliders mr-1"></i> Cài đặt</button>
                                        <button onclick="app.admin.switchManagerTab('blindwm')" id="mgr-tab-blindwm" class="font-bold text-sm px-4 py-2 bg-card text-foreground border border-border rounded hover:bg-accent transition whitespace-nowrap"><i class="fa-solid fa-fingerprint mr-1"></i> Giải mã Dấu chìm</button>
                                        <button onclick="app.admin.switchManagerTab('toasts')" id="mgr-tab-toasts" class="font-bold text-sm px-4 py-2 bg-card text-foreground border border-border rounded hover:bg-accent transition whitespace-nowrap"><i class="fa-solid fa-bullhorn mr-1"></i> Toast tùy biến</button>
                                        <button onclick="app.admin.switchManagerTab('tickets')" id="mgr-tab-tickets" class="font-bold text-sm px-4 py-2 bg-card text-foreground border border-border rounded hover:bg-accent transition whitespace-nowrap inline-flex items-center gap-1.5"><i class="fa-solid fa-headset"></i><span>Hỗ trợ / Báo cáo</span><span id="mgr-tickets-badge" class="vnb-news-badge !ml-0 hidden"></span></button>
                                        <button onclick="app.admin.switchManagerTab('apikeys')" id="mgr-tab-apikeys" class="font-bold text-sm px-4 py-2 bg-card text-foreground border border-border rounded hover:bg-accent transition whitespace-nowrap"><i class="fa-solid fa-key mr-1"></i> Quản lý API</button>
                                    </div>
                                    <!-- TAB: ẢNH BỊ TỪ CHỐI -->
                                    <div id="mgr-sec-denied" class="block">
                                        <div class="flex items-center gap-2 mb-4 bg-card border border-border rounded-md px-3">
                                            <i class="fa-solid fa-magnifying-glass text-muted-foreground"></i>
                                            <input type="text" placeholder="Tìm kiếm BKS, Lý do, Username" class="w-full py-2.5 bg-transparent outline-none text-sm" oninput="app.admin.filterManagerData('denied', this.value)">
                                        </div>
                                        <div id="mgr-denied-content" class="grid grid-cols-1 md:grid-cols-2 gap-4">
                                            <p class="text-muted-foreground col-span-full"><span class="tracker-dots tracker-dots-sm" aria-hidden="true"><span></span><span></span><span></span></span> Đang tải ảnh bị từ chối...</p>
                                        </div>
                                        <div id="mgr-denied-pager" class="mt-6 w-full flex justify-center"></div>
                                    </div>
                                    <!-- TAB: NHẬT KÝ HOẠT ĐỘNG -->
                                    <div id="mgr-sec-logs" class="hidden">
                                        <div class="flex items-center gap-2 mb-4 bg-card border border-border rounded-md px-3">
                                            <i class="fa-solid fa-magnifying-glass text-muted-foreground"></i>
                                            <input type="text" placeholder="Tìm kiếm nhật ký" class="w-full py-2.5 bg-transparent outline-none text-sm" oninput="app.admin.filterManagerData('logs', this.value)">
                                        </div>
                                        <div class="overflow-x-auto border border-border rounded-md">
                                            <table class="w-full text-left text-sm">
                                                <thead class="bg-card border-b border-border text-foreground text-[11px]">
                                                    <tr>
                                                        <th class="p-3">Thời gian</th>
                                                        <th class="p-3">Người thực hiện</th>
                                                        <th class="p-3">Hành động</th>
                                                        <th class="p-3">Chi tiết</th>
                                                    </tr>
                                                </thead>
                                                <tbody id="mgr-logs-content" class="divide-y divide-border">
                                                    <tr><td colspan="4" class="p-4 text-center text-muted-foreground"><span class="tracker-dots tracker-dots-sm" aria-hidden="true"><span></span><span></span><span></span></span> Đang tải nhật ký...</td></tr>
                                                </tbody>
                                            </table>
                                        </div>
                                         <div id="mgr-logs-pager" class="mt-6 w-full flex justify-center"></div>
                                     </div>
                                    <!-- TAB: GỬI EMAIL -->
                                    <div id="mgr-sec-email" class="hidden">
                                        <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
                                            <div class="lg:col-span-1 border border-border rounded-md p-4 flex flex-col h-[500px]">
                                                <h4 class="font-bold text-sm mb-3 text-foreground">Chọn người nhận</h4>
                                                <div class="flex items-center gap-2 mb-3 bg-card border border-border rounded px-2.5 py-1.5">
                                                    <i class="fa-solid fa-magnifying-glass text-muted-foreground text-xs"></i>
                                                    <input type="text" placeholder="Tìm tên, email, role" class="w-full bg-transparent outline-none text-xs" oninput="app.admin.filterEmailUsers(this.value)">
                                                </div>
                                                <div class="flex justify-between items-center mb-2 pb-2 border-b border-border text-xs">
                                                    <label class="flex items-center gap-1.5 font-bold cursor-pointer"><input type="checkbox" id="email-select-all" onchange="app.admin.toggleSelectAllEmail(this.checked)"> Chọn tất cả (<span id="email-total-cnt">0</span>)</label>
                                                    <span class="text-blue-600 font-bold" id="email-selected-cnt">0 đã chọn</span>
                                                </div>
                                                <div id="email-user-list" class="flex-1 overflow-y-auto space-y-1 pr-1">
                                                    <p class="text-xs text-muted-foreground text-center py-4"><span class="tracker-dots tracker-dots-sm" aria-hidden="true"><span></span><span></span><span></span></span> Đang tải danh sách...</p>
                                                </div>
                                            </div>
                                            <form id="mgr-email-form" onsubmit="app.admin.sendMassEmail(event)" class="lg:col-span-2 border border-border rounded-md p-4 flex flex-col justify-between">
                                                <div class="space-y-4">
                                                    <h4 class="font-bold text-sm text-foreground mb-2">Soạn thảo nội dung</h4>
                                                    <div>
                                                        <label class="admin-label">Tiêu đề Email <span class="text-red-500">*</span></label>
                                                        <input type="text" id="email-subject" required placeholder="Nhập tiêu đề thông báo" class="admin-input font-medium" oninput="app.admin.saveEmailDraft()">
                                                    </div>
                                                    <div>
                                                        <label class="admin-label">Nội dung <span class="text-red-500">*</span> (Hỗ trợ xuống dòng)</label>
                                                        <textarea id="email-content" required rows="10" placeholder="Nhập nội dung email gởi đến thành viên" class="admin-input font-mono text-xs leading-relaxed" oninput="app.admin.saveEmailDraft()"></textarea>
                                                    </div>
                                                </div>
                                                <div class="pt-4 border-t border-border flex justify-end gap-3 mt-4">
                                                    <button type="button" onclick="app.admin.clearEmailForm()" class="px-4 py-2 bg-muted hover:bg-accent text-foreground font-bold rounded text-xs transition">Xóa trắng</button>
                                                    <button type="submit" id="email-send-btn" class="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded text-xs shadow transition flex items-center gap-2"><i class="fa-solid fa-paper-plane"></i> Gửi Email Ngay</button>
                                                </div>
                                            </form>
                                        </div>
                                    </div>
                                    <!-- TAB: CÀI ĐẶT HỆ THỐNG (MANAGER) -->
                                    <div id="mgr-sec-settings" class="hidden">
                                        <div class="mb-4 bg-blue-50 border border-blue-200 p-4 rounded-md">
                                            <p class="text-xs text-blue-800 font-medium"><i class="fa-solid fa-circle-info mr-1"></i> <b>Lưu ý:</b> Các công tắc dưới đây ảnh hưởng trực tiếp đến người dùng. "Thời gian dự kiến mở lại" chỉ dùng để hiển thị đếm ngược, hệ thống <b>không</b> tự mở lại khi hết giờ &mdash; bạn phải bật thủ công công tắc để mở lại.</p>
                                        </div>
                                        <div id="mgr-settings-content" class="grid grid-cols-1 gap-6">
                                            <p class="text-muted-foreground"><span class="tracker-dots tracker-dots-sm" aria-hidden="true"><span></span><span></span><span></span></span> Đang tải cấu hình...</p>
                                        </div>
                                    </div>
                                     <!-- TAB: QUẢN LÝ BAN -->
                                     <div id="mgr-sec-bans" class="hidden">
                                         <div class="flex flex-col gap-3 mb-4">
                                             <div class="flex items-center gap-2 bg-card border border-border rounded-md px-3">
                                                 <i class="fa-solid fa-magnifying-glass text-muted-foreground"></i>
                                                 <input type="text" id="mgr-ban-search" placeholder="Tìm kiếm Username, UUID" class="w-full py-2.5 bg-transparent outline-none text-sm" oninput="app.admin.filterManagerData('bans', this.value)">
                                             </div>
                                             <div class="flex flex-wrap gap-2">
                                                 <button id="ban-flt-all" onclick="app.admin.setBanFilter('all')" class="ban-flt-btn font-bold text-xs px-3 py-1.5 bg-black text-white rounded-md transition">Tất cả</button>
                                                 <button id="ban-flt-active" onclick="app.admin.setBanFilter('active')" class="ban-flt-btn font-bold text-xs px-3 py-1.5 bg-card text-foreground border border-border rounded-md hover:bg-accent transition">Hoạt động</button>
                                                 <button id="ban-flt-warning" onclick="app.admin.setBanFilter('warning')" class="ban-flt-btn font-bold text-xs px-3 py-1.5 bg-card text-foreground border border-border rounded-md hover:bg-accent transition">Cần lưu ý</button>
                                                 <button id="ban-flt-banned" onclick="app.admin.setBanFilter('banned')" class="ban-flt-btn font-bold text-xs px-3 py-1.5 bg-card text-foreground border border-border rounded-md hover:bg-accent transition">Bị cấm</button>
                                             </div>
                                         </div>
                                         <div class="overflow-x-auto border border-border rounded-md">
                                             <table class="w-full text-left text-sm">
                                                 <thead class="bg-card border-b border-border text-foreground text-[11px]">
                                                     <tr>
                                                         <th class="p-3">Người dùng</th>
                                                         <th class="p-3 text-center">Số ảnh</th>
                                                         <th class="p-3">Thời gian</th>
                                                         <th class="p-3">Trạng thái</th>
                                                         <th class="p-3 text-right">Hành động</th>
                                                     </tr>
                                                 </thead>
                                                 <tbody id="mgr-bans-content" class="divide-y divide-border">
                                                     <tr><td colspan="4" class="p-4 text-center text-muted-foreground"><span class="tracker-dots tracker-dots-sm" aria-hidden="true"><span></span><span></span><span></span></span> Đang tải...</td></tr>
                                                 </tbody>
                                             </table>
                                         <div id="mgr-bans-pager" class="mt-6 w-full flex justify-center"></div>
                                     </div>
                                     </div>
                                     <!-- TAB: GIẢI MÃ DẤU CHÌM BLIND WATERMARK -->
                                     <div id="mgr-sec-blindwm" class="hidden">
                                         <div class="bg-card border border-border rounded-md p-4 mb-6">
                                             <div class="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                                                 <div>
                                                     <h4 class="font-bold text-sm text-foreground mb-1"><i class="fa-solid fa-fingerprint text-purple-600 mr-2"></i>Công cụ Kiểm định Dấu chìm ẩn (Blind Watermark DCT)</h4>
                                                     <p class="text-xs text-foreground">Trích xuất và xác thực dấu chìm tần số DCT từ ảnh nghi ngờ (hỗ trợ ảnh đã qua nén hoặc chụp lại).</p>
                                                 </div>
                                                 <div class="flex items-center gap-3">
                                                     <label class="flex items-center gap-1.5 text-xs font-bold text-foreground cursor-pointer select-none">
                                                         <input type="checkbox" id="mgr-wm-auto-rst" checked class="w-4 h-4 rounded border-border text-purple-600 focus:ring-purple-600 cursor-pointer">
                                                         Tự động dò RST
                                                     </label>
                                                     <label class="flex items-center gap-1.5 text-xs font-bold text-foreground cursor-pointer select-none">
                                                         <input type="checkbox" id="mgr-wm-smooth" checked onchange="if(document.getElementById('mgr-wm-canvas-src')?.width > 0) app.admin.extractBlindWmDCT()" class="w-4 h-4 rounded border-border text-foreground focus:ring-black cursor-pointer">
                                                         Lọc Smooth
                                                     </label>
                                                     <button type="button" id="mgr-wm-reextract-btn" onclick="app.admin.extractBlindWmDCT()" class="hidden px-3 py-1.5 bg-black text-white rounded-md text-xs font-bold transition"><i class="fa-solid fa-rotate-right mr-1"></i> Giải mã lại</button>
                                                 </div>
                                             </div>
                                         </div>
                                         <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
                                             <div class="lg:col-span-1 space-y-4">
                                                 <div id="mgr-wm-drop-zone" ondragover="event.preventDefault(); this.classList.add('border-purple-500','bg-purple-50');" ondragleave="event.preventDefault(); this.classList.remove('border-purple-500','bg-purple-50');" ondrop="event.preventDefault(); this.classList.remove('border-purple-500','bg-purple-50'); if(event.dataTransfer.files.length > 0) app.admin.processBlindWmFile(event.dataTransfer.files[0]);" class="border-2 border-dashed border-border rounded-md p-6 text-center hover:border-purple-500 transition cursor-pointer bg-card" onclick="document.getElementById('mgr-wm-file-input').click()">
                                                     <i class="fa-solid fa-cloud-arrow-up text-3xl text-muted-foreground mb-2"></i>
                                                     <p class="text-xs font-bold text-foreground mb-1">1. Ảnh cần kiểm định (Mảnh cắt / bị co giãn)</p>
                                                     <p class="text-[11px] text-muted-foreground">Bắt buộc có để giải mã lấy dấu chìm Watermark</p>
                                                     <input type="file" id="mgr-wm-file-input" accept="image/*" class="hidden" onchange="if(this.files.length > 0) app.admin.processBlindWmFile(this.files[0])">
                                                 </div>
                                                 <div id="mgr-wm-ref-drop-zone" ondragover="event.preventDefault(); this.classList.add('border-blue-500','bg-blue-50');" ondragleave="event.preventDefault(); this.classList.remove('border-blue-500','bg-blue-50');" ondrop="event.preventDefault(); this.classList.remove('border-blue-500','bg-blue-50'); if(event.dataTransfer.files.length > 0) app.admin.processBlindWmRefFile(event.dataTransfer.files[0]);" class="border-2 border-dashed border-border rounded-md p-4 text-center hover:border-blue-500 transition cursor-pointer bg-card" onclick="document.getElementById('mgr-wm-ref-input').click()">
                                                     <div class="flex items-center justify-center gap-2.5">
                                                         <i class="fa-solid fa-images text-2xl text-blue-500"></i>
                                                         <div class="text-left">
                                                             <p class="text-xs font-bold text-foreground">2. Ảnh gốc / toàn cảnh chuẩn (Tùy chọn)</p>
                                                             <p id="mgr-wm-ref-status" class="text-[11px] text-muted-foreground">Dùng để hệ thống tự ghép tìm tỷ lệ Scale & vị trí viền</p>
                                                         </div>
                                                     </div>
                                                     <input type="file" id="mgr-wm-ref-input" accept="image/*" class="hidden" onchange="if(this.files.length > 0) app.admin.processBlindWmRefFile(this.files[0])">
                                                 </div>
                                                 <div id="mgr-wm-status-box" class="hidden border border-border rounded-md p-4 bg-card space-y-2.5 text-xs">
                                                     <div class="flex justify-between items-center pb-2 border-b border-border">
                                                         <span class="font-bold text-foreground">Trạng thái:</span>
                                                         <span id="mgr-wm-badge-status" class="px-2.5 py-0.5 rounded-md font-bold bg-emerald-100 text-emerald-800">Khôi phục thành công</span>
                                                     </div>
                                                     <div class="flex justify-between items-center">
                                                         <span class="text-muted-foreground">Kích thước ảnh gốc:</span>
                                                         <span id="mgr-wm-info-dim" class="font-mono font-bold text-foreground">-</span>
                                                     </div>
                                                     <div class="flex justify-between items-center">
                                                         <span class="text-muted-foreground">Số khối DCT 8x8:</span>
                                                         <span id="mgr-wm-info-blocks" class="font-mono font-bold text-foreground">-</span>
                                                     </div>
                                                     <div class="flex justify-between items-center">
                                                         <span class="text-muted-foreground">Thời gian xử lý:</span>
                                                         <span id="mgr-wm-info-time" class="font-mono font-bold text-foreground">-</span>
                                                     </div>
                                                 </div>
                                                 <div id="mgr-wm-rst-box" class="hidden border border-border rounded-md p-4 bg-card space-y-3 text-xs">
                                                      <div class="font-bold text-foreground pb-1.5 flex justify-between items-center">
                                                          <span><i class="fa-solid fa-shield-halved text-purple-600 mr-1.5"></i>Bù trừ tấn công RST (Co giãn & Cắt viền)</span>
                                                          <button type="button" id="mgr-wm-autoscan-btn" onclick="app.admin.autoScanBlindWmRST()" class="px-2 py-1 bg-purple-600 hover:bg-purple-700 text-white font-bold rounded-md transition text-[11px]"><i class="fa-solid fa-bolt mr-1"></i> Dò tự động lệch viền</button>
                                                      </div>
                                                      <div class="space-y-1">
                                                          <div class="flex justify-between text-[11px] text-foreground font-bold">
                                                              <span>Khôi phục tỷ lệ:</span>
                                                              <span id="mgr-wm-scale-val" class="font-mono text-foreground">100%</span>
                                                          </div>
                                                          <div class="flex items-center gap-2">
                                                              <input type="range" id="mgr-wm-scale" min="50" max="200" value="100" class="vnbus-slider w-full" oninput="document.getElementById('mgr-wm-scale-val').innerText = this.value + '%'" onchange="app.admin.applyBlindWmRST()">
                                                              <button type="button" onclick="document.getElementById('mgr-wm-scale').value = 100; document.getElementById('mgr-wm-scale-val').innerText = '100%'; app.admin.applyBlindWmRST();" class="px-1.5 py-0.5 bg-muted hover:bg-accent text-foreground rounded text-[10px] font-bold">100%</button>
                                                          </div>
                                                      </div>
                                                      <div class="space-y-1 pt-1">
                                                          <div class="flex justify-between text-[11px] text-foreground font-bold">
                                                              <span>Bù lệch viền X (Crop dX):</span>
                                                              <span id="mgr-wm-dx-val" class="font-mono text-foreground">0 px</span>
                                                          </div>
                                                          <input type="range" id="mgr-wm-dx" min="0" max="7" value="0" class="vnbus-slider w-full" oninput="document.getElementById('mgr-wm-dx-val').innerText = this.value + ' px'" onchange="app.admin.applyBlindWmRST()">
                                                      </div>
                                                      <div class="space-y-1">
                                                          <div class="flex justify-between text-[11px] text-foreground font-bold">
                                                              <span>Bù lệch viền Y (Crop dY):</span>
                                                              <span id="mgr-wm-dy-val" class="font-mono text-foreground">0 px</span>
                                                          </div>
                                                          <input type="range" id="mgr-wm-dy" min="0" max="7" value="0" class="vnbus-slider w-full" oninput="document.getElementById('mgr-wm-dy-val').innerText = this.value + ' px'" onchange="app.admin.applyBlindWmRST()">
                                                      </div>
                                                  </div>
                                             </div>
                                             <div class="lg:col-span-2 space-y-6">
                                                 <div class="border border-border rounded-md p-4 bg-card">
                                                     <h5 class="font-bold text-xs text-foreground mb-3">1. Ảnh gốc tải lên</h5>
                                                     <div class="bg-card border border-border rounded-md p-2 flex items-center justify-center min-h-[200px] max-h-[350px] overflow-auto">
                                                         <canvas id="mgr-wm-canvas-src" class="max-w-full h-auto object-contain"></canvas>
                                                     </div>
                                                 </div>
                                                 <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                                                     <div class="border border-border rounded-md p-4 bg-card">
                                                         <h5 class="font-bold text-xs text-foreground mb-3">2. Phân bố tín hiệu toàn ảnh</h5>
                                                         <div class="bg-card border border-border rounded-md p-2 flex items-center justify-center min-h-[160px]">
                                                             <canvas id="mgr-wm-canvas-full" class="max-w-full h-auto object-contain"></canvas>
                                                         </div>
                                                     </div>
                                                     <div class="border border-border rounded-md p-4 bg-card">
                                                         <h5 class="font-bold text-xs text-foreground mb-3">3. Dấu chìm khôi phục (90x60)</h5>
                                                         <div class="bg-card border border-border rounded-md p-2 flex items-center justify-center min-h-[160px]">
                                                             <canvas id="mgr-wm-canvas-tile" class="max-w-full h-auto object-contain scale-150"></canvas>
                                                         </div>
                                                     </div>
                                                 </div>
                                             </div>
                                         </div>
                                     </div>
                                 </div>
                                    <!-- TAB: TOAST TUY BIEN (MANAGER) -->
                                    <div id="mgr-sec-toasts" class="hidden">
                                      <div class="bg-card border border-border rounded-md p-4 mb-6">
                                        <h4 class="font-bold text-sm text-foreground mb-1"><i class="fa-solid fa-bullhorn text-muted-foreground mr-2"></i>Toast tùy biến</h4>
                                        <p class="text-xs text-muted-foreground">Tạo thông báo dạng toast hiển thị cho người dùng khi vào trang. Bật/tắt từng cái, chọn icon, màu và liên kết tùy ý. Có thể bật nhiều toast cùng lúc.</p>
                                      </div>
                                      <div id="ct-form-box" class="border border-border rounded-md p-4 bg-card mb-6">
                                        <h5 id="ct-form-title" class="font-bold text-xs text-foreground mb-3">Thêm toast mới</h5>
                                        <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
                                          <div><label class="text-xs font-bold text-foreground block mb-1">Tiêu đề *</label><input type="text" id="ct-new-title" class="admin-input" placeholder="Ví dụ: Bảo trì hệ thống"></div>
                                          <div><label class="text-xs font-bold text-foreground block mb-1">Nội dung</label><input type="text" id="ct-new-message" class="admin-input" placeholder="Mô tả ngắn gọn"></div>
                                          <div><label class="text-xs font-bold text-foreground block mb-1">Icon FontAwesome</label><input type="text" id="ct-new-icon" class="admin-input font-mono" value="fa-bell" placeholder="fa-bell"></div>
                                          <div><label class="text-xs font-bold text-foreground block mb-1">Màu</label><div class="flex items-center gap-2"><input type="color" id="ct-new-color" value="#18181b" oninput="app.admin.syncToastColor(this.value)" class="w-10 h-10 rounded border border-border cursor-pointer bg-card"><input type="text" id="ct-new-color-text" value="#18181b" oninput="app.admin.syncToastColorText(this.value)" class="admin-input font-mono"></div></div>
                                          <div><label class="text-xs font-bold text-foreground block mb-1">Thời điểm hiển thị</label><select id="ct-new-mode" class="admin-input"><option value="always">Mỗi lần vào trang</option><option value="once">Chỉ 1 lần duy nhất</option></select></div>
                                          <div><label class="text-xs font-bold text-foreground block mb-1">Thời gian tự tắt (giây)</label><input type="number" min="0" id="ct-new-duration" class="admin-input" value="12" placeholder="0 = không tự tắt"></div>
                                          <div><label class="text-xs font-bold text-foreground block mb-1">Liên kết (tùy chọn)</label><input type="text" id="ct-new-link" class="admin-input" placeholder="https://... hoặc /duong-dan"></div>
                                          <div><label class="text-xs font-bold text-foreground block mb-1">Nhãn liên kết (tùy chọn)</label><input type="text" id="ct-new-link-label" class="admin-input" placeholder="Xem thêm"></div>
                                        </div>
                                        <div class="mt-4 flex justify-end gap-2"><button type="button" id="ct-cancel-btn" onclick="app.admin.cancelEditCustomToast()" class="hidden px-4 py-2 bg-muted hover:bg-accent text-foreground text-xs font-bold rounded transition">Huỷ</button><button type="button" id="ct-submit-btn" onclick="app.admin.addCustomToast(this)" class="bg-black text-white px-5 py-2 text-xs font-bold rounded shadow-sm"><i class="fa-solid fa-plus mr-1"></i> Thêm toast</button></div>
                                      </div>
                                      <div id="mgr-toasts-list" class="space-y-3"><p class="text-muted-foreground"><span class="tracker-dots tracker-dots-sm mr-2" aria-hidden="true"><span></span><span></span><span></span></span>Đang tải danh sách toast...</p></div>
                                    </div>
                                    <!-- TAB: HỖ TRỢ / BÁO CÁO (MANAGER) -->
                                    <div id="mgr-sec-tickets" class="hidden">
                                        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                                            <div class="flex flex-wrap gap-1" id="mgr-ticket-filters">
                                                <button type="button" id="tkt-flt-pending" onclick="app.admin.setTicketFilter('pending')" class="tkt-flt-btn font-bold text-xs px-3 py-1.5 bg-black text-white rounded-md transition">Chờ xử lý</button>
                                                <button type="button" id="tkt-flt-claimed" onclick="app.admin.setTicketFilter('claimed')" class="tkt-flt-btn font-bold text-xs px-3 py-1.5 bg-card text-foreground border border-border rounded-md hover:bg-accent transition inline-flex items-center gap-1.5"><span>Đã tiếp nhận</span><span id="mgr-tickets-claimed-count" class="text-[10px] opacity-75"></span></button>
                                                <button type="button" id="tkt-flt-approved" onclick="app.admin.setTicketFilter('approved')" class="tkt-flt-btn font-bold text-xs px-3 py-1.5 bg-card text-foreground border border-border rounded-md hover:bg-accent transition">Đã xử lý</button>
                                                <button type="button" id="tkt-flt-denied" onclick="app.admin.setTicketFilter('denied')" class="tkt-flt-btn font-bold text-xs px-3 py-1.5 bg-card text-foreground border border-border rounded-md hover:bg-accent transition">Từ chối</button>
                                                <button type="button" id="tkt-flt-all" onclick="app.admin.setTicketFilter('all')" class="tkt-flt-btn font-bold text-xs px-3 py-1.5 bg-card text-foreground border border-border rounded-md hover:bg-accent transition">Tất cả</button>
                                            </div>
                                            <button type="button" onclick="app.admin.fetchSupportTickets(true, app.admin._supportTicketsState.page || 1)" class="self-start sm:self-auto inline-flex items-center gap-1.5 px-3 py-1.5 bg-card border border-border text-foreground text-xs font-bold rounded-md hover:bg-accent transition">
                                                <i class="fa-solid fa-rotate"></i> Làm mới
                                            </button>
                                        </div>
                                        <div class="flex items-center gap-2 mb-4 bg-card border border-border rounded-md px-3">
                                            <i class="fa-solid fa-magnifying-glass text-muted-foreground"></i>
                                            <input type="text" id="mgr-ticket-search" placeholder="Tìm theo mã Ticket, người gửi, loại hình hoặc nội dung..." class="w-full py-2.5 bg-transparent outline-none text-sm text-foreground" oninput="app.admin.filterSupportTickets(this.value)">
                                        </div>
                                        <div id="mgr-tickets-content" class="space-y-3">
                                            <p class="text-muted-foreground text-sm"><span class="tracker-dots tracker-dots-sm mr-2" aria-hidden="true"><span></span><span></span><span></span></span>Đang tải yêu cầu hỗ trợ...</p>
                                        </div>
                                        <div id="mgr-tickets-pager" class="mt-4 w-full"></div>
                                    </div>
                                    <!-- TAB: QUẢN LÝ API KEY (MANAGER) -->
                                    <div id="mgr-sec-apikeys" class="hidden">
                                        <div class="bg-card border border-border rounded-lg p-3.5 mb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                            <div class="min-w-0">
                                                <div class="text-xs font-bold text-foreground flex items-center gap-1.5">
                                                    <i class="fa-solid fa-power-off text-muted-foreground"></i>
                                                    <span>Nhận đăng ký API Key mới</span>
                                                </div>
                                                <p class="text-[11px] text-muted-foreground mt-0.5">Khi tắt, khóa đã tạo vẫn hoạt động bình thường nhưng không cho tạo thêm khóa mới.</p>
                                            </div>
                                            <label class="relative inline-flex items-center cursor-pointer shrink-0 self-start sm:self-center">
                                                <input type="checkbox" id="mgr-api-reg-toggle" class="sr-only peer" checked onchange="app.admin.toggleApiRegistration(this)">
                                                <div class="w-11 h-6 bg-secondary rounded-full peer peer-checked:after:translate-x-full peer-checked:bg-black after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all"></div>
                                            </label>
                                        </div>
                                        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                                            <div class="flex flex-wrap gap-1" id="mgr-apikey-filters">
                                                <button type="button" id="ak-flt-active" onclick="app.admin.setApiKeysFilter('active')" class="ak-flt-btn font-bold text-xs px-3 py-1.5 bg-black text-white rounded-md transition">Đang hoạt động</button>
                                                <button type="button" id="ak-flt-revoked" onclick="app.admin.setApiKeysFilter('revoked')" class="ak-flt-btn font-bold text-xs px-3 py-1.5 bg-card text-foreground border border-border rounded-md hover:bg-accent transition">Đã thu hồi</button>
                                                <button type="button" id="ak-flt-all" onclick="app.admin.setApiKeysFilter('all')" class="ak-flt-btn font-bold text-xs px-3 py-1.5 bg-card text-foreground border border-border rounded-md hover:bg-accent transition">Tất cả</button>
                                            </div>
                                            <button type="button" onclick="app.admin.fetchManagerApiKeys(true)" class="self-start sm:self-auto inline-flex items-center gap-1.5 px-3 py-1.5 bg-card border border-border text-foreground text-xs font-bold rounded-md hover:bg-accent transition">
                                                <i class="fa-solid fa-rotate"></i> Làm mới
                                            </button>
                                        </div>
                                        <div id="mgr-apikeys-stats" class="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mb-4"></div>
                                        <div class="flex items-center gap-2 mb-4 bg-card border border-border rounded-md px-3">
                                            <i class="fa-solid fa-magnifying-glass text-muted-foreground"></i>
                                            <input type="text" id="mgr-apikey-search" placeholder="Tìm theo username, tên khóa, prefix (vnba_...)..." class="w-full py-2.5 bg-transparent outline-none text-sm text-foreground" oninput="app.admin.filterManagerApiKeys(this.value)">
                                        </div>
                                        <div id="mgr-apikeys-content">
                                            <p class="text-muted-foreground text-sm"><span class="tracker-dots tracker-dots-sm mr-2" aria-hidden="true"><span></span><span></span><span></span></span>Đang tải danh sách API Key...</p>
                                        </div>
                                    </div>
                             `;
app.admin.fetchManagerData('denied');
                             app.admin.fetchManagerData('logs');
                             app.admin.fetchManagerData('bans');
                             app.admin.fetchSupportTickets();
                             app.admin.fetchUsersForEmail();
                             let activeSub = app.admin.manager?.activeTab || 'denied';
                             try { activeSub = sessionStorage.getItem('vbs_mgr_active_tab') || activeSub; } catch(e){}
                             app.admin.switchManagerTab(activeSub);
                        }
                    } catch (err) {
                        content.innerHTML = `<p class="col-span-full p-4 text-red-500 font-bold">Không thể tải dữ liệu: ${err.message}</p>`;
                    } finally {
                        if (app.admin._activeLoadToken === currentLoadToken) {
                            app.admin._isTabLoading = false;
                            app.admin._activeLoadingTab = null;
                        }
                        if (app.isRealtimeConnected === false && typeof app.setRealtimeStatus === 'function') {
                            app.setRealtimeStatus(false);
                        }
                        if (preserveScroll && typeof savedScrollY === 'number' && savedScrollY > 0) {
                            setTimeout(() => {
                                window.scrollTo({ top: savedScrollY, behavior: 'instant' });
                            }, 50);
                        }
                    }
                },
                switchManagerTab: (subTab) => {
                    app.admin.manager.activeTab = subTab;
                    try { sessionStorage.setItem('vbs_mgr_active_tab', subTab); } catch(e){}
                    ['denied', 'logs', 'email', 'settings', 'bans', 'blindwm', 'toasts', 'tickets', 'apikeys'].forEach(t => {
                        const btn = document.getElementById('mgr-tab-' + t);
                        const sec = document.getElementById('mgr-sec-' + t);
                        if (btn && sec) {
                            const extraCls = t === 'tickets' ? ' inline-flex items-center gap-1.5' : '';
                            if (t === subTab) {
                                btn.className = "font-bold text-sm px-4 py-2 bg-black text-white rounded transition whitespace-nowrap" + extraCls;
                                sec.className = "block";
                            } else {
                                btn.className = "font-bold text-sm px-4 py-2 bg-card text-foreground border border-border rounded hover:bg-accent transition whitespace-nowrap" + extraCls;
                                sec.className = "hidden";
                            }
                        }
                    });
                    if (subTab === 'settings') {
                        app.admin.renderManagerSettings();
                    } else if (subTab === 'email') {
                        app.admin.restoreEmailDraft();
                    } else if (subTab === 'toasts') {
                        app.admin.renderCustomToasts();
                    } else if (subTab === 'tickets') {
                        app.admin.fetchSupportTickets();
                    } else if (subTab === 'apikeys') {
                        app.admin.fetchManagerApiKeys();
                    }
                },
                _apiKeysState: { data: [], stats: null, filter: 'active', search: '', _searchTimer: null },
                toggleApiRegistration: async (checkbox) => {
                    const isActive = Boolean(checkbox && checkbox.checked);
                    if (checkbox) checkbox.disabled = true;
                    try {
                        const existingReason = (app.maintenance && app.maintenance.settings && app.maintenance.settings['api_registration'] && app.maintenance.settings['api_registration'].reason) || '';
                        const { error } = await window.sb.from('system_settings').upsert({
                            id: 'api_registration',
                            is_active: isActive,
                            reason: existingReason,
                            updated_by: app.user.id
                        });
                        if (error) throw error;
                        if (app.maintenance && app.maintenance.fetch) await app.maintenance.fetch();
                        app.toast.show('success', 'Đã cập nhật', isActive ? 'Đã mở lại đăng ký API Key mới.' : 'Đã tạm ngưng nhận đăng ký API Key mới.');
                    } catch (e) {
                        if (checkbox) checkbox.checked = !isActive;
                        app.ui.showAlert('Lỗi: ' + (e.message || e));
                    } finally {
                        if (checkbox) checkbox.disabled = false;
                    }
                },
                fetchManagerApiKeys: async (force = false) => {
                    const st = app.admin._apiKeysState;
                    const container = document.getElementById('mgr-apikeys-content');
                    if (!container) return;
                    if (force || !st.data.length) {
                        container.innerHTML = '<p class="text-muted-foreground text-sm py-6 text-center"><span class="tracker-dots tracker-dots-sm mr-2" aria-hidden="true"><span></span><span></span><span></span></span>Đang tải danh sách API Key...</p>';
                    }
                    try {
                        if (app.maintenance && app.maintenance.fetch) await app.maintenance.fetch();
                        const regToggle = document.getElementById('mgr-api-reg-toggle');
                        const regSetting = app.maintenance && app.maintenance.settings && app.maintenance.settings['api_registration'];
                        if (regToggle) regToggle.checked = !(regSetting && regSetting.is_active === false);
                    } catch (_) {}
                    try {
                        const { data: { session } } = await window.sb.auth.getSession();
                        const res = await fetch('/api/manager', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${session?.access_token}` },
                            body: JSON.stringify({
                                action: 'list_api_keys',
                                filter: st.filter,
                                search: st.search
                            })
                        });
                        const data = await res.json();
                        if (!res.ok || !data.success) throw new Error(data.error || 'Không thể tải danh sách API Key.');
                        st.data = Array.isArray(data.keys) ? data.keys : [];
                        st.stats = data.stats || null;
                        app.admin.renderManagerApiKeys();
                    } catch (e) {
                        container.innerHTML = `<p class="text-red-500 text-sm py-4">Lỗi: ${app.utils.escapeHtml(e.message)}</p>`;
                    }
                },
                setApiKeysFilter: (filterKey) => {
                    app.admin._apiKeysState.filter = filterKey;
                    document.querySelectorAll('#mgr-apikey-filters .ak-flt-btn').forEach(btn => {
                        const isAct = btn.id === 'ak-flt-' + filterKey;
                        btn.className = isAct
                            ? 'ak-flt-btn font-bold text-xs px-3 py-1.5 bg-black text-white rounded-md transition'
                            : 'ak-flt-btn font-bold text-xs px-3 py-1.5 bg-card text-foreground border border-border rounded-md hover:bg-accent transition';
                    });
                    app.admin.fetchManagerApiKeys(true);
                },
                filterManagerApiKeys: (q) => {
                    const st = app.admin._apiKeysState;
                    st.search = (q || '').trim();
                    if (st._searchTimer) clearTimeout(st._searchTimer);
                    st._searchTimer = setTimeout(() => app.admin.fetchManagerApiKeys(false), 260);
                },
                renderManagerApiKeys: () => {
                    const st = app.admin._apiKeysState;
                    const container = document.getElementById('mgr-apikeys-content');
                    const statsEl = document.getElementById('mgr-apikeys-stats');
                    if (!container) return;

                    if (statsEl && st.stats) {
                        statsEl.innerHTML = `
                            <div class="bg-card border border-border rounded-lg p-3">
                                <span class="text-[11px] text-muted-foreground block">Đang hoạt động</span>
                                <span class="text-lg font-bold font-mono text-foreground">${st.stats.activeCount}</span>
                            </div>
                            <div class="bg-card border border-border rounded-lg p-3">
                                <span class="text-[11px] text-muted-foreground block">Gói Nâng cao</span>
                                <span class="text-lg font-bold font-mono text-foreground">${st.stats.advancedCount}</span>
                            </div>
                            <div class="bg-card border border-border rounded-lg p-3">
                                <span class="text-[11px] text-muted-foreground block">Đã thu hồi</span>
                                <span class="text-lg font-bold font-mono text-foreground">${st.stats.revokedCount}</span>
                            </div>
                            <div class="bg-card border border-border rounded-lg p-3">
                                <span class="text-[11px] text-muted-foreground block">Lượt gọi hôm nay</span>
                                <span class="text-lg font-bold font-mono text-foreground">${Number(st.stats.totalTodayCalls || 0).toLocaleString('vi-VN')}</span>
                            </div>
                        `;
                    }

                    const list = st.data || [];
                    if (list.length === 0) {
                        container.innerHTML = '<div class="bg-card border border-border rounded-xl p-8 text-center text-sm text-muted-foreground">Không có API Key nào phù hợp.</div>';
                        return;
                    }

                    const rowsHtml = list.map(k => {
                        const safeId = app.utils.escapeJsAttr(k.id);
                        const safeUid = app.utils.escapeJsAttr(k.user_id);
                        const tierText = k.unlimited
                            ? 'Nâng cao'
                            : `Công khai (${Number(k.daily_limit || 1000).toLocaleString('vi-VN')}/ngày)`;
                        const statusBadge = k.is_active
                            ? '<span class="px-2 py-0.5 rounded text-[10px] font-bold" style="background-color: var(--tone-green-soft); border: 1px solid var(--tone-green-border); color: var(--tone-green-text);">Hoạt động</span>'
                            : '<span class="px-2 py-0.5 rounded text-[10px] font-bold" style="background-color: var(--tone-red-soft); border: 1px solid var(--tone-red-border); color: var(--tone-red-text);">Đã thu hồi</span>';
                        const bannedTag = k.owner_banned
                            ? ' <span class="px-1.5 py-0.5 rounded text-[10px] font-bold" style="background-color: var(--tone-red-soft); border: 1px solid var(--tone-red-border); color: var(--tone-red-text);">Bị cấm</span>'
                            : '';
                        const lastUsed = k.last_used_at ? new Date(k.last_used_at).toLocaleString('vi-VN') : 'Chưa dùng';
                        const createdStr = k.created_at ? new Date(k.created_at).toLocaleDateString('vi-VN') : '-';
                        const usageText = k.unlimited
                            ? `${Number(k.daily_used_today || 0).toLocaleString('vi-VN')} / Không giới hạn`
                            : `${Number(k.daily_used_today || 0).toLocaleString('vi-VN')} / ${Number(k.daily_limit || 1000).toLocaleString('vi-VN')}`;

                        const actionBtns = k.is_active
                            ? `<div class="flex items-center gap-1">
                                <button type="button" onclick="app.admin.managerEditApiKey('${safeId}')" class="px-2.5 py-1.5 text-xs font-semibold rounded-md bg-card border border-border text-foreground hover:bg-accent">Chỉnh sửa</button>
                                <button type="button" onclick="app.admin.managerRevokeApiKey('${safeId}')" class="px-2.5 py-1.5 text-xs font-semibold rounded-md bg-red-600 text-white">Thu hồi</button>
                            </div>`
                            : '<span class="text-xs text-muted-foreground">Đã khóa vĩnh viễn</span>';

                        return `
                            <tr>
                                <td class="py-3 px-3.5 whitespace-nowrap">
                                    <button type="button" onclick="app.views.loadUserProfile('${safeUid}')" class="font-semibold text-foreground underline">${app.utils.escapeHtml(k.username)}</button>${bannedTag}
                                </td>
                                <td class="py-3 px-3.5 whitespace-nowrap">
                                    <div class="font-semibold text-foreground">${app.utils.escapeHtml(k.name)}</div>
                                    <div class="text-[11px] font-mono text-muted-foreground">${app.utils.escapeHtml(k.key_prefix)}•••••• · ${createdStr}</div>
                                </td>
                                <td class="py-3 px-3.5 whitespace-nowrap text-foreground font-medium">${tierText}</td>
                                <td class="py-3 px-3.5 whitespace-nowrap">
                                    <div class="font-mono text-foreground">${usageText}</div>
                                    <div class="text-[11px] text-muted-foreground">${lastUsed}</div>
                                </td>
                                <td class="py-3 px-3.5 whitespace-nowrap">${statusBadge}</td>
                                <td class="py-3 px-3.5 whitespace-nowrap w-px">${actionBtns}</td>
                            </tr>
                        `;
                    }).join('');

                    container.innerHTML = `
                        <div class="overflow-x-auto">
                            <table class="history-table w-full text-left text-xs">
                                <thead>
                                    <tr>
                                        <th class="py-3 px-3.5 border-b border-border whitespace-nowrap">Chủ sở hữu</th>
                                        <th class="py-3 px-3.5 border-b border-border whitespace-nowrap">Tên &amp; Khóa</th>
                                        <th class="py-3 px-3.5 border-b border-border whitespace-nowrap">Loại / Hạn mức</th>
                                        <th class="py-3 px-3.5 border-b border-border whitespace-nowrap">Hôm nay / Dùng cuối</th>
                                        <th class="py-3 px-3.5 border-b border-border whitespace-nowrap">Trạng thái</th>
                                        <th class="py-3 px-3.5 border-b border-border whitespace-nowrap w-px">Thao tác</th>
                                    </tr>
                                </thead>
                                <tbody>${rowsHtml}</tbody>
                            </table>
                        </div>
                    `;
                    if (app.ui && typeof app.ui.syncPressedCorners === 'function') app.ui.syncPressedCorners();
                },
                managerRevokeApiKey: (keyId) => {
                    const item = (app.admin._apiKeysState.data || []).find(k => k.id === keyId);
                    const label = item ? `"${item.name}" (${item.username})` : keyId;
                    app.ui.showAlert(`Thu hồi vĩnh viễn API Key ${label}? Toàn bộ yêu cầu dùng khóa này sẽ bị ngắt ngay lập tức và không thể hoàn tác.`, async () => {
                        try {
                            const { data: { session } } = await window.sb.auth.getSession();
                            const res = await fetch('/api/manager', {
                                method: 'POST',
                                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${session?.access_token}` },
                                body: JSON.stringify({ action: 'manage_api_key', keyId, subAction: 'revoke' })
                            });
                            const data = await res.json();
                            if (!res.ok || !data.success) throw new Error(data.error || 'Thu hồi thất bại.');
                            app.toast.show('success', 'Đã thu hồi', 'API Key đã bị khóa vĩnh viễn.');
                            app.admin.fetchManagerApiKeys(true);
                        } catch (e) {
                            app.ui.showAlert('Lỗi: ' + e.message);
                        }
                    }, () => {}, { title: 'Thu hồi API Key', btnOkText: 'Thu hồi', isDestructive: true });
                },
                managerEditApiKey: (keyId) => {
                    const item = (app.admin._apiKeysState.data || []).find(k => k.id === keyId);
                    if (!item) return;
                    const isAdv = item.unlimited;
                    const curLimit = isAdv ? 1000 : (item.daily_limit || 1000);
                    const formHtml = `
                        <div class="text-left space-y-3.5 mt-2">
                            <div class="text-xs text-muted-foreground">
                                Khóa <strong class="text-foreground">${app.utils.escapeHtml(item.name)}</strong> của <strong class="text-foreground">${app.utils.escapeHtml(item.username)}</strong>
                            </div>
                            <div>
                                <label class="block text-xs font-semibold text-muted-foreground mb-1.5">Loại gói</label>
                                <div class="flex flex-col gap-1">
                                    <label class="flex items-center gap-2 p-2.5 rounded-md border border-border bg-card cursor-pointer text-xs font-semibold text-foreground">
                                        <input type="radio" name="mgr-ak-tier" value="public" ${!isAdv ? 'checked' : ''} onchange="document.getElementById('mgr-ak-limit-wrap').classList.remove('hidden')">
                                        <span>Công khai (giới hạn 60/giờ &amp; hạn mức ngày)</span>
                                    </label>
                                    <label class="flex items-center gap-2 p-2.5 rounded-md border border-border bg-card cursor-pointer text-xs font-semibold text-foreground">
                                        <input type="radio" name="mgr-ak-tier" value="advanced" ${isAdv ? 'checked' : ''} onchange="document.getElementById('mgr-ak-limit-wrap').classList.add('hidden')">
                                        <span>Nâng cao (không giới hạn + tự cấp quyền api_advanced)</span>
                                    </label>
                                </div>
                            </div>
                            <div id="mgr-ak-limit-wrap" class="${isAdv ? 'hidden' : ''}">
                                <label for="mgr-ak-limit" class="block text-xs font-semibold text-muted-foreground mb-1">Hạn mức lượt gọi / ngày</label>
                                <input type="number" id="mgr-ak-limit" min="1" max="1000000" value="${curLimit}" class="w-full h-9 px-3 text-sm font-mono border border-border rounded-md bg-background text-foreground">
                            </div>
                            <label class="flex items-center gap-2 cursor-pointer select-none pt-1">
                                <input type="checkbox" id="mgr-ak-reset" class="custom-cb-input sr-only">
                                <div class="custom-cb-box shrink-0 shadow-sm"><i class="fa-solid fa-check"></i></div>
                                <span class="text-xs font-semibold text-foreground">Đặt lại bộ đếm lượt gọi hôm nay về 0</span>
                            </label>
                        </div>
                    `;
                    app.ui.showAlert(formHtml, async () => {
                        const tierEl = document.querySelector('input[name="mgr-ak-tier"]:checked');
                        const tier = tierEl ? tierEl.value : 'public';
                        const limitVal = parseInt(document.getElementById('mgr-ak-limit')?.value || '1000', 10);
                        const resetUsage = Boolean(document.getElementById('mgr-ak-reset')?.checked);
                        try {
                            const { data: { session } } = await window.sb.auth.getSession();
                            const res = await fetch('/api/manager', {
                                method: 'POST',
                                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${session?.access_token}` },
                                body: JSON.stringify({
                                    action: 'manage_api_key',
                                    keyId,
                                    subAction: 'update',
                                    tier,
                                    dailyLimit: tier === 'advanced' ? 0 : limitVal,
                                    resetUsage
                                })
                            });
                            const data = await res.json();
                            if (!res.ok || !data.success) throw new Error(data.error || 'Cập nhật thất bại.');
                            app.toast.show('success', 'Đã cập nhật', 'Cấu hình API Key đã được lưu.');
                            app.admin.fetchManagerApiKeys(true);
                        } catch (e) {
                            app.ui.showAlert('Lỗi: ' + e.message);
                        }
                    }, () => {}, { title: 'Chỉnh sửa API Key', btnOkText: 'Lưu thay đổi' });
                },
                _supportTicketsState: { data: [], filter: 'pending', search: '', page: 1, limit: 20, total: 0, hasMore: false, _searchTimer: null },
                fetchSupportTickets: async (force = false, page = 1) => {
                    const st = app.admin._supportTicketsState;
                    st.page = Math.max(1, parseInt(page, 10) || 1);
                    const container = document.getElementById('mgr-tickets-content');
                    if (container && (force || st.data.length === 0)) {
                        container.innerHTML = '<p class="text-muted-foreground text-sm"><span class="tracker-dots tracker-dots-sm mr-2" aria-hidden="true"><span></span><span></span><span></span></span>Đang tải yêu cầu hỗ trợ...</p>';
                    }
                    try {
                        const { data: { session } } = await window.sb.auth.getSession();
                        if (!session?.access_token) throw new Error('Phiên đăng nhập đã hết hạn.');
                        const res = await fetch('/api/manager', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${session.access_token}` },
                            body: JSON.stringify({
                                action: 'get_support_tickets',
                                page: st.page,
                                limit: st.limit,
                                filter: st.filter,
                                search: st.search
                            })
                        });
                        const data = await res.json();
                        if (!res.ok || !data.success) throw new Error(data.error || 'Không thể tải danh sách.');
                        st.data = Array.isArray(data.tickets) ? data.tickets : [];
                        st.total = typeof data.total === 'number' ? data.total : st.data.length;
                        st.hasMore = Boolean(data.hasMore);

                        const pendingCount = typeof data.pendingCount === 'number'
                            ? data.pendingCount
                            : st.data.filter(t => t.status === 'pending').length;
                        const badge = document.getElementById('mgr-tickets-badge');
                        if (badge) {
                            if (pendingCount > 0) {
                                badge.textContent = pendingCount > 9 ? '9+' : String(pendingCount);
                                badge.classList.remove('hidden');
                            } else {
                                badge.classList.add('hidden');
                            }
                        }
                        const claimedCountEl = document.getElementById('mgr-tickets-claimed-count');
                        if (claimedCountEl) {
                            claimedCountEl.textContent = (typeof data.claimedCount === 'number' && data.claimedCount > 0) ? `(${data.claimedCount})` : '';
                        }
                        app.admin.renderSupportTickets();
                    } catch (err) {
                        if (container) container.innerHTML = `<p class="text-sm text-red-500">Lỗi tải yêu cầu: ${app.utils.escapeHtml(err?.message || 'Không rõ lỗi')}</p>`;
                    }
                },
                setTicketFilter: (statusKey) => {
                    app.admin._supportTicketsState.filter = statusKey;
                    app.admin._supportTicketsState.page = 1;
                    ['pending', 'claimed', 'approved', 'denied', 'all'].forEach(k => {
                        const btn = document.getElementById('tkt-flt-' + k);
                        if (!btn) return;
                        const extra = k === 'claimed' ? ' inline-flex items-center gap-1.5' : '';
                        if (k === statusKey) {
                            btn.className = 'tkt-flt-btn font-bold text-xs px-3 py-1.5 bg-black text-white rounded-md transition' + extra;
                        } else {
                            btn.className = 'tkt-flt-btn font-bold text-xs px-3 py-1.5 bg-card text-foreground border border-border rounded-md hover:bg-accent transition' + extra;
                        }
                    });
                    app.admin.fetchSupportTickets(true, 1);
                },
                filterSupportTickets: (q) => {
                    const st = app.admin._supportTicketsState;
                    st.search = (q || '').trim().toLowerCase();
                    st.page = 1;
                    if (st._searchTimer) clearTimeout(st._searchTimer);
                    st._searchTimer = setTimeout(() => {
                        app.admin.fetchSupportTickets(true, 1);
                    }, 280);
                },
                claimSupportTicket: async (ticketDbId) => {
                    try {
                        const { data: { session } } = await window.sb.auth.getSession();
                        if (!session?.access_token) throw new Error('Phiên đăng nhập đã hết hạn.');
                        const res = await fetch('/api/manager', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${session.access_token}` },
                            body: JSON.stringify({ action: 'claim_support_ticket', ticketDbId })
                        });
                        const data = await res.json();
                        if (!res.ok || !data.success) throw new Error(data.error || 'Không thể tiếp nhận yêu cầu.');
                        if (app.toast && app.toast.show) app.toast.show('success', 'Đã tiếp nhận', data.message || 'Đã tiếp nhận yêu cầu hỗ trợ!');
                        app.admin.fetchSupportTickets(true, app.admin._supportTicketsState.page || 1);
                    } catch (err) {
                        app.ui.showAlert('Lỗi: ' + (err?.message || 'Không thể tiếp nhận yêu cầu.'));
                    }
                },
                unclaimSupportTicket: (ticketDbId, claimerName) => {
                    const msg = claimerName
                        ? `Bạn có chắc chắn muốn hủy tiếp nhận yêu cầu này của ${claimerName}? Yêu cầu sẽ quay lại trạng thái Chờ tiếp nhận.`
                        : 'Bạn có chắc chắn muốn hủy tiếp nhận yêu cầu này? Yêu cầu sẽ quay lại trạng thái Chờ tiếp nhận.';
                    app.ui.showAlert(msg, async () => {
                        try {
                            const { data: { session } } = await window.sb.auth.getSession();
                            if (!session?.access_token) throw new Error('Phiên đăng nhập đã hết hạn.');
                            const res = await fetch('/api/manager', {
                                method: 'POST',
                                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${session.access_token}` },
                                body: JSON.stringify({ action: 'unclaim_support_ticket', ticketDbId })
                            });
                            const data = await res.json();
                            if (!res.ok || !data.success) throw new Error(data.error || 'Không thể hủy tiếp nhận.');
                            if (app.toast && app.toast.show) app.toast.show('success', 'Đã hủy tiếp nhận', data.message || 'Đã hủy tiếp nhận yêu cầu!');
                            app.admin.fetchSupportTickets(true, app.admin._supportTicketsState.page || 1);
                        } catch (err) {
                            app.ui.showAlert('Lỗi: ' + (err?.message || 'Không thể hủy tiếp nhận.'));
                        }
                    }, () => {}, { title: 'Hủy tiếp nhận', btnOkText: 'Xác nhận hủy', btnCancelText: 'Đóng', isDestructive: true });
                },
                renderSupportTickets: () => {
                    const container = document.getElementById('mgr-tickets-content');
                    const pagerEl = document.getElementById('mgr-tickets-pager');
                    if (!container) return;
                    const st = app.admin._supportTicketsState;
                    const list = st.data || [];
                    const myUserId = app.user?.id || null;

                    if (list.length === 0) {
                        container.innerHTML = '<div class="bg-card border border-border rounded-xl p-8 text-center text-sm text-muted-foreground">Không có yêu cầu hỗ trợ / báo cáo nào trong mục này.</div>';
                        if (pagerEl) pagerEl.innerHTML = '';
                        return;
                    }
                    const METHOD_LABELS = {
                        account_email: 'Email tài khoản',
                        custom_email: 'Email tùy chỉnh',
                        email: 'Email',
                        discord: 'Discord',
                        facebook: 'Facebook'
                    };
                    const renderLinkOrText = (val) => {
                        const raw = String(val || '').trim();
                        if (!raw) return '';
                        if (/^https?:\/\//i.test(raw)) {
                            return `<a href="${app.utils.escapeAttr(raw)}" target="_blank" rel="noopener noreferrer" class="font-semibold text-foreground underline break-all">${app.utils.escapeHtml(raw)}</a>`;
                        }
                        return `<span class="text-foreground break-words">${app.utils.escapeHtml(raw)}</span>`;
                    };

                    container.innerHTML = list.map(t => {
                        const nd = t.new_data || {};
                        const ticketId = nd.ticket_id ? `#${nd.ticket_id}` : `#${t.id}`;
                        const topic = nd.topic || 'other';
                        const senderName = t.requester_profile?.username || nd.sender_name || 'Khách (Guest)';
                        const senderHtml = t.requester_id
                            ? `<button type="button" onclick="app.views.loadUserProfile('${app.utils.escapeJsAttr(t.requester_id)}')" class="font-bold text-foreground underline">${app.utils.escapeHtml(senderName)}</button>`
                            : `<span class="font-bold text-foreground">${app.utils.escapeHtml(senderName)}</span>`;

                        const isClaimed = Boolean(t.status === 'pending' && nd.claimed_by_id);
                        const isClaimedByMe = Boolean(isClaimed && myUserId && nd.claimed_by_id === myUserId);
                        const isClaimedByOther = Boolean(isClaimed && (!myUserId || nd.claimed_by_id !== myUserId));
                        const claimerName = nd.claimed_by || 'Quản lý';

                        let statusBadge = '';
                        if (t.status === 'approved') {
                            statusBadge = '<span class="px-2 py-0.5 rounded text-[10px] font-bold" style="background-color: var(--tone-green-soft); border: 1px solid var(--tone-green-border); color: var(--tone-green-text);">Đã xử lý</span>';
                        } else if (t.status === 'denied' || t.status === 'rejected') {
                            statusBadge = '<span class="px-2 py-0.5 rounded text-[10px] font-bold" style="background-color: var(--tone-red-soft); border: 1px solid var(--tone-red-border); color: var(--tone-red-text);">Từ chối</span>';
                        } else if (isClaimed) {
                            statusBadge = '<span class="px-2 py-0.5 rounded text-[10px] font-bold" style="background-color: var(--tone-amber-soft); border: 1px solid var(--tone-amber-border); color: var(--tone-amber-text);">Đang xử lý</span>';
                        } else {
                            statusBadge = '<span class="px-2 py-0.5 rounded text-[10px] font-bold" style="background-color: var(--tone-amber-soft); border: 1px solid var(--tone-amber-border); color: var(--tone-amber-text);">Chờ tiếp nhận</span>';
                        }

                        const rows = [];
                        rows.push({ label: 'Người gửi', valueHtml: senderHtml });
                        if (isClaimed) {
                            const claimedAtStr = nd.claimed_at ? ` · ${new Date(nd.claimed_at).toLocaleString('vi-VN')}` : '';
                            rows.push({
                                label: 'Người tiếp nhận',
                                valueHtml: `<span class="font-bold text-foreground">${app.utils.escapeHtml(claimerName)}</span><span class="text-muted-foreground text-[11px]">${app.utils.escapeHtml(claimedAtStr)}</span>`
                            });
                        }
                        rows.push({ label: 'Chủ đề cần hỗ trợ', valueHtml: `<span class="font-semibold text-foreground">${app.utils.escapeHtml(nd.support_type || 'Hỗ trợ')}</span>` });

                        if (topic === 'copyright') {
                            const cTypeText = nd.copyright_type === 'external'
                                ? 'Ảnh trên nền tảng của tôi bị đăng trái luật lên nền tảng bên ngoài'
                                : 'Ảnh của tôi bị đăng trái luật lên nền tảng';
                            rows.push({ label: 'Hình thức vi phạm', valueHtml: `<span class="text-foreground">${app.utils.escapeHtml(cTypeText)}</span>` });
                        }

                        if (topic === 'privacy' && nd.privacy_action) {
                            const pActionText = nd.privacy_action === 'takedown'
                                ? 'Đặt ảnh về riêng tư và xóa hoàn toàn khỏi hệ thống'
                                : 'Che mờ các khuôn mặt xuất hiện trong ảnh';
                            rows.push({ label: 'Phương pháp xử lý', valueHtml: `<span class="text-foreground">${app.utils.escapeHtml(pActionText)}</span>` });
                        }

                        if (nd.policy_content) {
                            rows.push({ label: 'Link nội dung vi phạm', valueHtml: renderLinkOrText(nd.policy_content) });
                        }

                        if (nd.photo_id) {
                            if (String(nd.photo_id).startsWith('user:')) {
                                const uRef = String(nd.photo_id).slice(5);
                                rows.push({
                                    label: 'Hồ sơ User vi phạm',
                                    valueHtml: `<button type="button" onclick="app.views.loadUserProfile('${app.utils.escapeJsAttr(uRef)}')" class="font-semibold text-foreground underline">Xem hồ sơ (${app.utils.escapeHtml(uRef)})</button>`
                                });
                            } else {
                                const targetLabel = (topic === 'copyright' || topic === 'report_violation')
                                    ? 'Nội dung vi phạm'
                                    : (topic === 'policy_violation' ? 'Tác phẩm trên VNBUSARCHIVE' : 'Nội dung liên quan');
                                const pids = String(nd.photo_id).split(',').map(s => s.trim()).filter(Boolean);
                                const linksHtml = pids.map(pid => `<button type="button" onclick="app.views.loadDetail('${app.utils.escapeJsAttr(pid)}')" class="font-semibold text-foreground underline">Xem ảnh #${app.utils.escapeHtml(pid)}</button>`).join('<span class="text-muted-foreground mx-1.5">·</span>');
                                rows.push({
                                    label: targetLabel,
                                    valueHtml: `<div class="flex flex-wrap items-center gap-y-1">${linksHtml}</div>`
                                });
                            }
                        } else if (nd.external_link) {
                            const linkLabel = (topic === 'copyright' || topic === 'report_violation') ? 'Nội dung vi phạm' : 'Nội dung liên quan';
                            rows.push({ label: linkLabel, valueHtml: renderLinkOrText(nd.external_link) });
                        }

                        if (nd.legal_name) {
                            rows.push({ label: 'Họ và tên hợp pháp', valueHtml: `<span class="text-foreground font-medium">${app.utils.escapeHtml(nd.legal_name)}</span>` });
                        }

                        if (nd.original_work) {
                            rows.push({ label: 'Minh chứng / Tác phẩm gốc', valueHtml: renderLinkOrText(nd.original_work) });
                        }

                        if (nd.description) {
                            let descLabel = 'Mô tả chi tiết';
                            if (topic === 'copyright' || topic === 'report_violation' || topic === 'policy_violation') descLabel = 'Mô tả chi tiết vi phạm';
                            else if (topic === 'appeal') descLabel = 'Lý do ảnh hợp lệ';
                            rows.push({
                                label: descLabel,
                                valueHtml: `<div class="text-foreground whitespace-pre-wrap break-words leading-relaxed">${app.utils.escapeHtml(nd.description)}</div>`
                            });
                        }

                        const contactVal = nd.sender_email || nd.contact_info || '';
                        if (contactVal) {
                            const methodLabel = METHOD_LABELS[nd.contact_method] || nd.contact_method || 'Email';
                            rows.push({
                                label: 'Phương thức phản hồi',
                                valueHtml: `<span class="text-foreground font-medium break-all">${app.utils.escapeHtml(contactVal)}</span> <span class="text-muted-foreground text-[11px]">(${app.utils.escapeHtml(methodLabel)})</span>`
                            });
                        }

                        const replyText = nd.manager_reply || nd.admin_note || '';
                        if (replyText) {
                            rows.push({
                                label: `Phản hồi (${nd.resolved_by || 'Manager'})`,
                                valueHtml: `<div class="text-foreground whitespace-pre-wrap break-words leading-relaxed">${app.utils.escapeHtml(replyText)}</div>`
                            });
                        }

                        const tableRowsHtml = rows.map(r => `
                            <tr>
                                <td class="label" style="width: 32%; min-width: 150px; vertical-align: top;">${app.utils.escapeHtml(r.label)}</td>
                                <td class="value" style="vertical-align: top; font-size: 13px;">${r.valueHtml}</td>
                            </tr>`).join('');

                        const safeIdJs = app.utils.escapeJsAttr(t.id);
                        const emailBtnHtml = nd.sender_email
                            ? `<button type="button" onclick="app.admin.replyTicketViaEmail('${app.utils.escapeJsAttr(nd.sender_email)}', '${app.utils.escapeJsAttr(ticketId)}', '${app.utils.escapeJsAttr(senderName)}')" class="inline-flex items-center gap-1.5 px-3 py-1.5 bg-card border border-border text-foreground text-xs font-bold rounded-md hover:bg-accent transition"><i class="fa-solid fa-envelope"></i> Gửi Email</button>`
                            : '';

                        let actionBtnsHtml = '';
                        if (t.status === 'pending') {
                            const disabledEmailBtnHtml = (titleAttr) => nd.sender_email
                                ? `<button type="button" disabled title="${titleAttr}" class="inline-flex items-center gap-1.5 px-3 py-1.5 bg-card border border-border text-muted-foreground text-xs font-bold rounded-md opacity-50 cursor-not-allowed"><i class="fa-solid fa-envelope"></i> Gửi Email</button>`
                                : '';
                            if (!isClaimed) {
                                const needClaimTitle = app.utils.escapeAttr('Vui lòng tiếp nhận yêu cầu trước khi xử lý');
                                actionBtnsHtml = `
                                    <button type="button" onclick="app.admin.claimSupportTicket('${safeIdJs}')" class="inline-flex items-center gap-1.5 px-3 py-1.5 bg-black text-white text-xs font-bold rounded-md transition"><i class="fa-solid fa-hand"></i> Tiếp nhận</button>
                                    <button type="button" disabled title="${needClaimTitle}" class="inline-flex items-center gap-1.5 px-3 py-1.5 bg-card border border-border text-muted-foreground text-xs font-bold rounded-md opacity-50 cursor-not-allowed"><i class="fa-solid fa-check"></i> Đánh dấu đã xử lý</button>
                                    <button type="button" disabled title="${needClaimTitle}" class="inline-flex items-center gap-1.5 px-3 py-1.5 bg-card border border-border text-muted-foreground text-xs font-bold rounded-md opacity-50 cursor-not-allowed"><i class="fa-solid fa-xmark"></i> Từ chối / Đóng</button>
                                    ${disabledEmailBtnHtml(needClaimTitle)}
                                `;
                            } else if (isClaimedByMe) {
                                actionBtnsHtml = `
                                    <button type="button" onclick="app.admin.resolveSupportTicket('${safeIdJs}', 'approved')" class="inline-flex items-center gap-1.5 px-3 py-1.5 bg-black text-white text-xs font-bold rounded-md transition"><i class="fa-solid fa-check"></i> Đánh dấu đã xử lý</button>
                                    <button type="button" onclick="app.admin.resolveSupportTicket('${safeIdJs}', 'denied')" class="inline-flex items-center gap-1.5 px-3 py-1.5 bg-card border border-red-500 text-red-600 text-xs font-bold rounded-md transition"><i class="fa-solid fa-xmark"></i> Từ chối / Đóng</button>
                                    ${emailBtnHtml}
                                    <button type="button" onclick="app.admin.unclaimSupportTicket('${safeIdJs}', '')" class="inline-flex items-center gap-1.5 px-3 py-1.5 bg-card border border-border text-foreground text-xs font-bold rounded-md hover:bg-accent transition"><i class="fa-solid fa-hand-point-down"></i> Hủy tiếp nhận</button>
                                `;
                            } else if (isClaimedByOther) {
                                const lockTitle = app.utils.escapeAttr(`Đang được tiếp nhận bởi ${claimerName}`);
                                actionBtnsHtml = `
                                    <button type="button" disabled title="${lockTitle}" class="inline-flex items-center gap-1.5 px-3 py-1.5 bg-card border border-border text-muted-foreground text-xs font-bold rounded-md opacity-50 cursor-not-allowed"><i class="fa-solid fa-check"></i> Đánh dấu đã xử lý</button>
                                    <button type="button" disabled title="${lockTitle}" class="inline-flex items-center gap-1.5 px-3 py-1.5 bg-card border border-border text-muted-foreground text-xs font-bold rounded-md opacity-50 cursor-not-allowed"><i class="fa-solid fa-xmark"></i> Từ chối / Đóng</button>
                                    ${disabledEmailBtnHtml(lockTitle)}
                                    <button type="button" onclick="app.admin.unclaimSupportTicket('${safeIdJs}', '${app.utils.escapeJsAttr(claimerName)}')" class="inline-flex items-center gap-1.5 px-3 py-1.5 bg-card border border-red-500 text-red-600 text-xs font-bold rounded-md transition"><i class="fa-solid fa-unlock"></i> Hủy tiếp nhận (${app.utils.escapeHtml(claimerName)})</button>
                                `;
                            }
                        } else {
                            actionBtnsHtml = `
                                ${t.status !== 'approved' ? `<button type="button" onclick="app.admin.resolveSupportTicket('${safeIdJs}', 'approved')" class="inline-flex items-center gap-1.5 px-3 py-1.5 bg-black text-white text-xs font-bold rounded-md transition"><i class="fa-solid fa-check"></i> Đánh dấu đã xử lý</button>` : ''}
                                ${t.status !== 'denied' ? `<button type="button" onclick="app.admin.resolveSupportTicket('${safeIdJs}', 'denied')" class="inline-flex items-center gap-1.5 px-3 py-1.5 bg-card border border-red-500 text-red-600 text-xs font-bold rounded-md transition"><i class="fa-solid fa-xmark"></i> Từ chối / Đóng</button>` : ''}
                                ${t.status !== 'pending' ? `<button type="button" onclick="app.admin.resolveSupportTicket('${safeIdJs}', 'pending')" class="inline-flex items-center gap-1.5 px-3 py-1.5 bg-card border border-border text-foreground text-xs font-bold rounded-md hover:bg-accent transition"><i class="fa-solid fa-rotate-left"></i> Mở lại</button>` : ''}
                                ${emailBtnHtml}
                            `;
                        }

                        return `
                        <div class="bg-card border border-border rounded-xl p-4 shadow-sm space-y-3">
                            <div class="flex flex-wrap items-center justify-between gap-2">
                                <div class="flex flex-wrap items-center gap-2">
                                    <span class="font-mono text-xs font-bold text-foreground">${app.utils.escapeHtml(ticketId)}</span>
                                    ${statusBadge}
                                    <span class="text-xs font-bold text-foreground">${app.utils.escapeHtml(nd.support_type || 'Hỗ trợ')}</span>
                                </div>
                                <span class="text-[11px] text-muted-foreground">${new Date(t.created_at).toLocaleString('vi-VN')}</span>
                            </div>
                            <div class="overflow-x-auto">
                                <table class="data-table w-full text-left">${tableRowsHtml}</table>
                            </div>
                            <div class="flex flex-wrap items-center gap-1 pt-0.5">
                                ${actionBtnsHtml}
                            </div>
                        </div>`;
                    }).join('');

                    if (pagerEl) {
                        const totalPages = Math.ceil((st.total || 0) / (st.limit || 20));
                        if (totalPages <= 1) {
                            pagerEl.innerHTML = st.total > 0 ? `<p class="text-center text-[10px] text-muted-foreground mt-2">Tổng ${st.total} yêu cầu</p>` : '';
                        } else {
                            pagerEl.innerHTML = `<div id="mgr-tickets-pagination-container" class="w-full"></div><p class="text-center text-[10px] text-muted-foreground mt-2">Trang ${st.page}/${totalPages} · Tổng ${st.total} yêu cầu</p>`;
                            app.utils.renderPagination('mgr-tickets-pagination-container', st.page, totalPages, (newPage) => app.admin.fetchSupportTickets(true, newPage));
                        }
                    }
                },
                resolveSupportTicket: (ticketDbId, nextStatus) => {
                    const isApprove = nextStatus === 'approved';
                    const isReopen = nextStatus === 'pending';
                    const promptMsg = isReopen
                        ? 'Nhập ghi chú khi mở lại yêu cầu này (không bắt buộc):'
                        : (isApprove
                            ? 'Nhập phản hồi cho người gửi (sẽ hiển thị trong mục "Yêu cầu của bạn", có thể để trống):'
                            : 'Nhập lý do từ chối / đóng yêu cầu (sẽ hiển thị cho người gửi):');
                    app.ui.showPrompt(promptMsg, '', async (replyText) => {
                        try {
                            const { data: { session } } = await window.sb.auth.getSession();
                            if (!session?.access_token) throw new Error('Phiên đăng nhập đã hết hạn.');
                            const res = await fetch('/api/manager', {
                                method: 'POST',
                                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${session.access_token}` },
                                body: JSON.stringify({
                                    action: 'resolve_support_ticket',
                                    ticketDbId,
                                    nextStatus,
                                    managerReply: replyText || ''
                                })
                            });
                            const data = await res.json();
                            if (!res.ok || !data.success) throw new Error(data.error || 'Không thể cập nhật.');
                            if (app.toast && app.toast.show) app.toast.show('success', 'Thành công', data.message || 'Đã cập nhật yêu cầu.');
                            app.admin.fetchSupportTickets(true);
                        } catch (err) {
                            app.ui.showAlert('Lỗi: ' + (err?.message || 'Không thể xử lý yêu cầu.'));
                        }
                    }, { allowEmpty: isApprove || isReopen, title: isReopen ? 'Mở lại yêu cầu' : (isApprove ? 'Đánh dấu đã xử lý' : 'Từ chối yêu cầu') });
                },
                replyTicketViaEmail: (email, ticketId, senderName) => {
                    app.admin.switchManagerTab('email');
                    setTimeout(() => {
                        const toInput = document.getElementById('email-to-input') || document.getElementById('mgr-email-to');
                        const subInput = document.getElementById('email-subject-input') || document.getElementById('mgr-email-subject');
                        if (toInput) toInput.value = email;
                        if (subInput) subInput.value = `[Ticket ${ticketId}] Phản hồi yêu cầu hỗ trợ - VNBUSARCHIVE`;
                        if (app.toast && app.toast.show) {
                            app.toast.show('info', 'Đã chuyển sang Gửi Email', `Người nhận: ${senderName} (${email})`);
                        }
                    }, 120);
                },
                processBlindWmFile: (file) => {
                    if (!file) return;
                    const url = URL.createObjectURL(file);
                    const img = new Image();
                    img.onload = () => {
                        app.admin._rawBlindImg = img;
                        app.admin._wmTileOffsetX = 0;
                        app.admin._wmTileOffsetY = 0;
                        app.admin._wmFullX = 0;
                        app.admin._wmFullY = 0;
                        const statusBox = document.getElementById('mgr-wm-status-box');
                        const rstBox = document.getElementById('mgr-wm-rst-box');
                        if (statusBox) statusBox.classList.remove('hidden');
                        if (rstBox) rstBox.classList.remove('hidden');
                        const scaleEl = document.getElementById('mgr-wm-scale');
                        const scaleVal = document.getElementById('mgr-wm-scale-val');
                        const dxEl = document.getElementById('mgr-wm-dx');
                        const dxVal = document.getElementById('mgr-wm-dx-val');
                        const dyEl = document.getElementById('mgr-wm-dy');
                        const dyVal = document.getElementById('mgr-wm-dy-val');
                        if (scaleEl) scaleEl.value = 100;
                        if (scaleVal) scaleVal.innerText = '100%';
                        if (dxEl) dxEl.value = 0;
                        if (dxVal) dxVal.innerText = '0 px';
                        if (dyEl) dyEl.value = 0;
                        if (dyVal) dyVal.innerText = '0 px';
                        URL.revokeObjectURL(url);
                        const autoRst = document.getElementById('mgr-wm-auto-rst');
                        if (autoRst && autoRst.checked) {
                            app.admin.autoScanBlindWmRST();
                        } else {
                            app.admin.applyBlindWmRST();
                        }
                    };
                    img.src = url;
                },
                processBlindWmRefFile: (file) => {
                    if (!file) return;
                    const url = URL.createObjectURL(file);
                    const img = new Image();
                    img.onload = () => {
                        app.admin._refBlindImg = img;
                        app.admin._wmTileOffsetX = 0;
                        app.admin._wmTileOffsetY = 0;
                        app.admin._wmFullX = 0;
                        app.admin._wmFullY = 0;
                        const refStatus = document.getElementById('mgr-wm-ref-status');
                        if (refStatus) refStatus.innerHTML = `<span class="text-blue-600 font-bold"><i class="fa-solid fa-check mr-1"></i>Đã nạp ảnh gốc (${img.width}×${img.height}px)</span>`;
                        URL.revokeObjectURL(url);
                        if (app.admin._rawBlindImg) {
                            const autoRst = document.getElementById('mgr-wm-auto-rst');
                            if (autoRst && autoRst.checked) {
                                app.admin.autoScanBlindWmRST();
                            } else {
                                app.admin.applyBlindWmRST();
                            }
                        }
                    };
                    img.src = url;
                },
                ensureBlindWmDCT: () => {
                    if (app.admin._dctT && app.admin._dctTt) return;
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
                    app.admin._dctT = T;
                    app.admin._dctTt = Tt;
                },
                applyBlindWmRST: () => {
                    const img = app.admin._rawBlindImg;
                    const canvasSrc = document.getElementById('mgr-wm-canvas-src');
                    if (!img || !canvasSrc) return;
                    const scale = parseInt(document.getElementById('mgr-wm-scale')?.value || 100) / 100;
                    const dx = parseInt(document.getElementById('mgr-wm-dx')?.value || 0);
                    const dy = parseInt(document.getElementById('mgr-wm-dy')?.value || 0);
                    const targetW = Math.max(64, Math.round(img.width * scale));
                    const targetH = Math.max(64, Math.round(img.height * scale));
                    canvasSrc.width = Math.max(64, targetW - dx);
                    canvasSrc.height = Math.max(64, targetH - dy);
                    const ctx = canvasSrc.getContext('2d');
                    ctx.imageSmoothingEnabled = true;
                    ctx.imageSmoothingQuality = 'high';
                    ctx.clearRect(0, 0, canvasSrc.width, canvasSrc.height);
                    ctx.drawImage(img, -dx, -dy, targetW, targetH);
                    app.admin.extractBlindWmDCT();
                },
                autoFindPyramidMatch: async (refImg, patchImg) => {
                    const statusEl = document.getElementById('mgr-wm-ref-status');
                    if (statusEl) statusEl.innerHTML = `<span class="text-purple-600 font-bold"><span class="tracker-dots tracker-dots-sm mr-1" aria-hidden="true"><span></span><span></span><span></span></span>Đang đối chiếu mảnh cắt với ảnh gốc...</span>`;
                    await new Promise(r => setTimeout(r, 20));
                    const getGray = (img, w, h) => {
                        const canvas = document.createElement('canvas');
                        canvas.width = w;
                        canvas.height = h;
                        const ctx = canvas.getContext('2d', { willReadFrequently: true });
                        ctx.drawImage(img, 0, 0, w, h);
                        const data = ctx.getImageData(0, 0, w, h).data;
                        const gray = new Float32Array(w * h);
                        for (let i = 0; i < w * h; i++) {
                            gray[i] = 0.299 * data[i * 4] + 0.587 * data[i * 4 + 1] + 0.114 * data[i * 4 + 2];
                        }
                        return gray;
                    };
                    const computeNCC = (I, iw, ih, T, tw, th, x, y, muT, sigT) => {
                        if (x + tw > iw || y + th > ih || x < 0 || y < 0) return -1;
                        let sumW = 0;
                        for (let ty = 0; ty < th; ty++) {
                            const py = (y + ty) * iw + x;
                            for (let tx = 0; tx < tw; tx++) {
                                sumW += I[py + tx];
                            }
                        }
                        const muW = sumW / (tw * th);
                        let num = 0, sumSqW = 0;
                        for (let ty = 0; ty < th; ty++) {
                            const py = (y + ty) * iw + x;
                            const rowT = ty * tw;
                            for (let tx = 0; tx < tw; tx++) {
                                const valW = I[py + tx] - muW;
                                const valT = T[rowT + tx] - muT;
                                num += valW * valT;
                                sumSqW += valW * valW;
                            }
                        }
                        const sigW = Math.sqrt(sumSqW);
                        if (sigW < 1e-5 || sigT < 1e-5) return 0;
                        return num / (sigW * sigT);
                    };
                    const coarseMax = 200;
                    const coarseRatio = Math.min(1.0, coarseMax / Math.max(refImg.width, refImg.height));
                    const cw = Math.max(16, Math.round(refImg.width * coarseRatio));
                    const ch = Math.max(16, Math.round(refImg.height * coarseRatio));
                    const coarseRef = getGray(refImg, cw, ch);
                    let bestCandidate = { s: 1.0, x: 0, y: 0, score: -2 };
                    const coarseCandidates = [];
                    for (let s = 0.35; s <= 2.50; s += 0.05) {
                        const pw = Math.round(patchImg.width * coarseRatio * s);
                        const ph = Math.round(patchImg.height * coarseRatio * s);
                        if (pw < 8 || ph < 8 || pw > cw || ph > ch) continue;
                        const coarsePatch = getGray(patchImg, pw, ph);
                        let sumT = 0;
                        for (let i = 0; i < pw * ph; i++) sumT += coarsePatch[i];
                        const muT = sumT / (pw * ph);
                        let sumSqT = 0;
                        for (let i = 0; i < pw * ph; i++) {
                            const val = coarsePatch[i] - muT;
                            sumSqT += val * val;
                        }
                        const sigT = Math.sqrt(sumSqT);
                        if (sigT < 1e-5) continue;
                        const stepX = Math.max(1, Math.floor((cw - pw) / 30));
                        const stepY = Math.max(1, Math.floor((ch - ph) / 30));
                        for (let y = 0; y <= ch - ph; y += stepY) {
                            for (let x = 0; x <= cw - pw; x += stepX) {
                                const score = computeNCC(coarseRef, cw, ch, coarsePatch, pw, ph, x, y, muT, sigT);
                                if (score > bestCandidate.score) {
                                    bestCandidate = { s, x, y, score };
                                }
                                coarseCandidates.push({ s, x, y, score });
                            }
                        }
                    }
                    coarseCandidates.sort((a, b) => b.score - a.score);
                    const topCoarse = coarseCandidates.slice(0, 5);
                    const medMax = 450;
                    const medRatio = Math.min(1.0, medMax / Math.max(refImg.width, refImg.height));
                    const mw = Math.max(32, Math.round(refImg.width * medRatio));
                    const mh = Math.max(32, Math.round(refImg.height * medRatio));
                    const medRef = getGray(refImg, mw, mh);
                    let medBest = { s: bestCandidate.s, x: 0, y: 0, score: -2 };
                    for (const c of topCoarse) {
                        for (let s = Math.max(0.35, c.s - 0.06); s <= Math.min(2.50, c.s + 0.06); s += 0.015) {
                            const pw = Math.round(patchImg.width * medRatio * s);
                            const ph = Math.round(patchImg.height * medRatio * s);
                            if (pw < 8 || ph < 8 || pw > mw || ph > mh) continue;
                            const medPatch = getGray(patchImg, pw, ph);
                            let sumT = 0;
                            for (let i = 0; i < pw * ph; i++) sumT += medPatch[i];
                            const muT = sumT / (pw * ph);
                            let sumSqT = 0;
                            for (let i = 0; i < pw * ph; i++) {
                                const val = medPatch[i] - muT;
                                sumSqT += val * val;
                            }
                            const sigT = Math.sqrt(sumSqT);
                            if (sigT < 1e-5) continue;
                            const approxX = Math.round(c.x * (medRatio / coarseRatio));
                            const approxY = Math.round(c.y * (medRatio / coarseRatio));
                            for (let dy = -6; dy <= 6; dy += 2) {
                                for (let dx = -6; dx <= 6; dx += 2) {
                                    const x = approxX + dx;
                                    const y = approxY + dy;
                                    const score = computeNCC(medRef, mw, mh, medPatch, pw, ph, x, y, muT, sigT);
                                    if (score > medBest.score) {
                                        medBest = { s, x, y, score };
                                    }
                                }
                            }
                        }
                    }
                    const fullX = Math.round(medBest.x / medRatio);
                    const fullY = Math.round(medBest.y / medRatio);
                    const fullScale = medBest.s;
                    const restoredScalePct = Math.round((1.0 / fullScale) * 100);
                    const clampedScale = Math.min(200, Math.max(50, restoredScalePct));
                    const dx = ((fullX % 8) + 8) % 8;
                    const dy = ((fullY % 8) + 8) % 8;
                    const scaleEl = document.getElementById('mgr-wm-scale');
                    const scaleVal = document.getElementById('mgr-wm-scale-val');
                    const dxEl = document.getElementById('mgr-wm-dx');
                    const dxVal = document.getElementById('mgr-wm-dx-val');
                    const dyEl = document.getElementById('mgr-wm-dy');
                    const dyVal = document.getElementById('mgr-wm-dy-val');
                    if (scaleEl) scaleEl.value = clampedScale;
                    if (scaleVal) scaleVal.innerText = clampedScale + '%';
                    if (dxEl) dxEl.value = dx;
                    if (dxVal) dxVal.innerText = dx + ' px';
                    if (dyEl) dyEl.value = dy;
                    if (dyVal) dyVal.innerText = dy + ' px';
                    app.admin._wmTileOffsetX = Math.floor((fullX - dx) / 8) % 90;
                    app.admin._wmTileOffsetY = Math.floor((fullY - dy) / 8) % 60;
                    app.admin._wmFullX = fullX - dx;
                    app.admin._wmFullY = fullY - dy;
                    const btn = document.getElementById('mgr-wm-autoscan-btn');
                    if (btn) btn.innerHTML = `<i class="fa-solid fa-bolt mr-1"></i> Dò tự động lệch viền`;
                    if (statusEl) {
                        const matchPct = Math.min(100, Math.round(Math.max(0, medBest.score) * 100));
                        statusEl.innerHTML = `<span class="text-emerald-700 font-bold"><i class="fa-solid fa-check-double mr-1"></i>Đã ghép mảnh cắt vào ảnh gốc! Tỷ lệ ảnh: ${Math.round(fullScale*100)}% -> Scale khôi phục: ${clampedScale}%, Tọa độ: (${fullX}, ${fullY}) [Khớp: ${matchPct}%]</span>`;
                    }
                    app.admin.applyBlindWmRST();
                },
                autoScanBlindWmRST: async () => {
                    const img = app.admin._rawBlindImg;
                    const canvasSrc = document.getElementById('mgr-wm-canvas-src');
                    if (!img || !canvasSrc) return;
                    const btn = document.getElementById('mgr-wm-autoscan-btn');
                    if (btn) btn.innerHTML = `<span class="tracker-dots tracker-dots-sm mr-1" aria-hidden="true"><span></span><span></span><span></span></span> Đang dò lệch viền...`;
                    await new Promise(r => setTimeout(r, 20));
                    if (app.admin._refBlindImg && img.width > 0) {
                        await app.admin.autoFindPyramidMatch(app.admin._refBlindImg, img);
                        return;
                    }
                    let scale = parseInt(document.getElementById('mgr-wm-scale')?.value || 100) / 100;
                    const targetW = Math.max(64, Math.round(img.width * scale));
                    const targetH = Math.max(64, Math.round(img.height * scale));
                    app.admin.ensureBlindWmDCT();
                    const T = app.admin._dctT;
                    const Tt = app.admin._dctTt;
                    if (!T || !Tt) return;
                    const gridW = 90;
                    const gridH = 60;
                    let bestDX = 0, bestDY = 0, bestScore = -1;
                    for (let dy = 0; dy < 8; dy++) {
                        for (let dx = 0; dx < 8; dx++) {
                            const w = targetW - dx;
                            const h = targetH - dy;
                            const blocksX = Math.floor(w / 8);
                            const blocksY = Math.floor(h / 8);
                            if (blocksX <= 0 || blocksY <= 0) continue;
                            canvasSrc.width = w;
                            canvasSrc.height = h;
                            const ctx = canvasSrc.getContext('2d', { willReadFrequently: true });
                            ctx.drawImage(img, -dx, -dy, targetW, targetH);
                            const data = ctx.getImageData(0, 0, w, h).data;
                            const tileAcc = new Float32Array(gridW * gridH);
                            const tileCount = new Uint32Array(gridW * gridH);
                            const block = new Float32Array(64);
                            const temp = new Float32Array(64);
                            const dct = new Float32Array(64);
                            for (let by = 0; by < blocksY; by++) {
                                for (let bx = 0; bx < blocksX; bx++) {
                                    for (let y = 0; y < 8; y++) {
                                        const py = (by * 8 + y) * w;
                                        for (let x = 0; x < 8; x++) {
                                            const idx = (py + (bx * 8 + x)) * 4;
                                            block[y * 8 + x] = 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2] - 128.0;
                                        }
                                    }
                                    for (let row = 0; row < 8; row++) {
                                        for (let col = 0; col < 8; col++) {
                                            let sum = 0.0;
                                            for (let k = 0; k < 8; k++) sum += T[row * 8 + k] * block[k * 8 + col];
                                            temp[row * 8 + col] = sum;
                                        }
                                    }
                                    for (let row = 0; row < 8; row++) {
                                        for (let col = 0; col < 8; col++) {
                                            let sum = 0.0;
                                            for (let k = 0; k < 8; k++) sum += temp[row * 8 + k] * Tt[k * 8 + col];
                                            dct[row * 8 + col] = sum;
                                        }
                                    }
                                    const diff = (dct[3 * 8 + 2] - dct[2 * 8 + 3]) + (dct[4 * 8 + 2] - dct[2 * 8 + 4]) + (dct[4 * 8 + 3] - dct[3 * 8 + 4]);
                                    const gx = bx % gridW;
                                    const gy = by % gridH;
                                    tileAcc[gy * gridW + gx] += diff;
                                    tileCount[gy * gridW + gx]++;
                                }
                            }
                            let mean = 0, count = 0;
                            for (let i = 0; i < gridW * gridH; i++) {
                                if (tileCount[i] > 0) {
                                    mean += tileAcc[i] / tileCount[i];
                                    count++;
                                }
                            }
                            if (count > 0) mean /= count;
                            let variance = 0;
                            for (let i = 0; i < gridW * gridH; i++) {
                                if (tileCount[i] > 0) {
                                    const val = (tileAcc[i] / tileCount[i]) - mean;
                                    variance += val * val;
                                }
                            }
                            if (count > 0) variance /= count;
                            if (variance > bestScore) {
                                bestScore = variance;
                                bestDX = dx;
                                bestDY = dy;
                            }
                        }
                    }
                    const dxInput = document.getElementById('mgr-wm-dx');
                    const dyInput = document.getElementById('mgr-wm-dy');
                    const dxVal = document.getElementById('mgr-wm-dx-val');
                    const dyVal = document.getElementById('mgr-wm-dy-val');
                    if (dxInput) dxInput.value = bestDX;
                    if (dyInput) dyInput.value = bestDY;
                    if (dxVal) dxVal.innerText = bestDX + ' px';
                    if (dyVal) dyVal.innerText = bestDY + ' px';
                    if (btn) btn.innerHTML = `<i class="fa-solid fa-bolt mr-1"></i> Dò tự động lệch viền`;
                    app.admin.applyBlindWmRST();
                },
                extractBlindWmDCT: () => {
                    const startTime = performance.now();
                    const canvasSrc = document.getElementById('mgr-wm-canvas-src');
                    const canvasFull = document.getElementById('mgr-wm-canvas-full');
                    const canvasTile = document.getElementById('mgr-wm-canvas-tile');
                    if (!canvasSrc || !canvasFull || !canvasTile || canvasSrc.width === 0) return;
                    app.admin.ensureBlindWmDCT();
                    const T = app.admin._dctT;
                    const Tt = app.admin._dctTt;
                    const width = canvasSrc.width;
                    const height = canvasSrc.height;
                    const ctxSrc = canvasSrc.getContext('2d');
                    const imgData = ctxSrc.getImageData(0, 0, width, height);
                    const data = imgData.data;
                    const blocksX = Math.floor(width / 8);
                    const blocksY = Math.floor(height / 8);
                    canvasFull.width = blocksX;
                    canvasFull.height = blocksY;
                    const ctxFull = canvasFull.getContext('2d');
                    const fullImgData = ctxFull.createImageData(blocksX, blocksY);
                    const fullPixels = fullImgData.data;
                    const gridW = 90;
                    const gridH = 60;
                    const tileAcc = new Float32Array(gridW * gridH);
                    const tileCount = new Uint32Array(gridW * gridH);
                    const block = new Float32Array(64);
                    const temp = new Float32Array(64);
                    const dct = new Float32Array(64);
                    const chkSmooth = document.getElementById('mgr-wm-smooth');
                    const isSmooth = chkSmooth ? chkSmooth.checked : true;
                    const blockDiffs = new Float32Array(blocksX * blocksY);
                    const allDiffsList = [];
                    for (let by = 0; by < blocksY; by++) {
                        for (let bx = 0; bx < blocksX; bx++) {
                            for (let y = 0; y < 8; y++) {
                                const py = (by * 8 + y) * width;
                                for (let x = 0; x < 8; x++) {
                                    const idx = (py + (bx * 8 + x)) * 4;
                                    const r = data[idx];
                                    const g = data[idx + 1];
                                    const b = data[idx + 2];
                                    block[y * 8 + x] = 0.299 * r + 0.587 * g + 0.114 * b - 128.0;
                                }
                            }
                            for (let row = 0; row < 8; row++) {
                                for (let col = 0; col < 8; col++) {
                                    let sum = 0.0;
                                    for (let k = 0; k < 8; k++) { sum += T[row * 8 + k] * block[k * 8 + col]; }
                                    temp[row * 8 + col] = sum;
                                }
                            }
                            for (let row = 0; row < 8; row++) {
                                for (let col = 0; col < 8; col++) {
                                    let sum = 0.0;
                                    for (let k = 0; k < 8; k++) { sum += temp[row * 8 + k] * Tt[k * 8 + col]; }
                                    dct[row * 8 + col] = sum;
                                }
                            }
                            const clampPair = (v) => Math.max(-4.5, Math.min(13.5, v));
                            const diff1 = clampPair(dct[3 * 8 + 2] - dct[2 * 8 + 3]);
                            const diff2 = clampPair(dct[4 * 8 + 2] - dct[2 * 8 + 4]);
                            const diff3 = clampPair(dct[4 * 8 + 3] - dct[3 * 8 + 4]);
                            const diff = diff1 + diff2 + diff3;
                            blockDiffs[by * blocksX + bx] = diff;
                            allDiffsList.push(diff);
                            const offX = app.admin._wmTileOffsetX || 0;
                            const offY = app.admin._wmTileOffsetY || 0;
                            const gx = ((bx + offX) % gridW + gridW) % gridW;
                            const gy = ((by + offY) % gridH + gridH) % gridH;
                            const tileIdx = gy * gridW + gx;
                            tileAcc[tileIdx] += diff;
                            tileCount[tileIdx]++;
                        }
                    }
                    allDiffsList.sort((a, b) => a - b);
                    let fp5 = -4.0, fp95 = 38.0;
                    if (allDiffsList.length > 5) {
                        fp5 = allDiffsList[Math.floor(allDiffsList.length * 0.05)];
                        fp95 = allDiffsList[Math.floor(allDiffsList.length * 0.95)];
                        if (fp95 - fp5 < 1.0) {
                            const mid = (fp5 + fp95) / 2.0;
                            fp5 = mid - 5.0;
                            fp95 = mid + 5.0;
                        }
                    }
                    const fpMid = (fp5 + fp95) / 2.0;
                    for (let by = 0; by < blocksY; by++) {
                        for (let bx = 0; bx < blocksX; bx++) {
                            const diff = blockDiffs[by * blocksX + bx];
                            const fullIdx = (by * blocksX + bx) * 4;
                            let val = 0;
                            if (isSmooth) {
                                val = Math.round(((diff - fp5) / (fp95 - fp5)) * 255.0);
                                val = Math.min(255, Math.max(0, val));
                            } else {
                                val = diff > fpMid ? 255 : 0;
                            }
                            fullPixels[fullIdx] = val;
                            fullPixels[fullIdx + 1] = val;
                            fullPixels[fullIdx + 2] = val;
                            fullPixels[fullIdx + 3] = 255;
                        }
                    }
                    ctxFull.putImageData(fullImgData, 0, 0);
                    const validTileDiffs = [];
                    for (let i = 0; i < gridW * gridH; i++) {
                        if (tileCount[i] > 0) {
                            validTileDiffs.push(tileAcc[i] / tileCount[i]);
                        }
                    }
                    validTileDiffs.sort((a, b) => a - b);
                    let tp5 = -3.0, tp95 = 35.0;
                    if (validTileDiffs.length > 5) {
                        tp5 = validTileDiffs[Math.floor(validTileDiffs.length * 0.06)];
                        tp95 = validTileDiffs[Math.floor(validTileDiffs.length * 0.94)];
                        if (tp95 - tp5 < 1.0) {
                            const mid = (tp5 + tp95) / 2.0;
                            tp5 = mid - 5.0;
                            tp95 = mid + 5.0;
                        }
                    }
                    const tpMid = (tp5 + tp95) / 2.0;
                    canvasTile.width = gridW;
                    canvasTile.height = gridH;
                    const ctxTile = canvasTile.getContext('2d');
                    const tileImgData = ctxTile.createImageData(gridW, gridH);
                    const tilePixels = tileImgData.data;
                    for (let i = 0; i < gridW * gridH; i++) {
                        const idx = i * 4;
                        if (tileCount[i] > 0) {
                            const avgDiff = tileAcc[i] / tileCount[i];
                            let color = 0;
                            if (isSmooth) {
                                color = Math.round(((avgDiff - tp5) / (tp95 - tp5)) * 255.0);
                                color = Math.min(255, Math.max(0, color));
                            } else {
                                color = avgDiff > tpMid ? 255 : 0;
                            }
                            tilePixels[idx] = color;
                            tilePixels[idx + 1] = color;
                            tilePixels[idx + 2] = color;
                            tilePixels[idx + 3] = 255;
                        } else {
                            tilePixels[idx] = 12;
                            tilePixels[idx + 1] = 14;
                            tilePixels[idx + 2] = 20;
                            tilePixels[idx + 3] = 255;
                        }
                    }
                    ctxTile.putImageData(tileImgData, 0, 0);
                    const elapsed = (performance.now() - startTime).toFixed(1);
                    const statusBox = document.getElementById('mgr-wm-status-box');
                    const reextractBtn = document.getElementById('mgr-wm-reextract-btn');
                    const infoDim = document.getElementById('mgr-wm-info-dim');
                    const infoBlocks = document.getElementById('mgr-wm-info-blocks');
                    const infoTime = document.getElementById('mgr-wm-info-time');
                    const badgeStatus = document.getElementById('mgr-wm-badge-status');
                    if (statusBox) statusBox.classList.remove('hidden');
                    if (reextractBtn) reextractBtn.classList.remove('hidden');
                    if (infoDim) infoDim.innerText = `${width} × ${height} px`;
                    if (infoBlocks) infoBlocks.innerText = `${blocksX.toLocaleString()} × ${blocksY.toLocaleString()} (${(blocksX * blocksY).toLocaleString()} khối)`;
                    if (infoTime) infoTime.innerText = `${elapsed} ms`;
                    if (badgeStatus) {
                        badgeStatus.className = "px-2.5 py-0.5 rounded-md font-bold bg-emerald-100 text-emerald-800";
                        badgeStatus.innerText = "Khôi phục thành công";
                    }
                },
                _managerSearchTimeout: null,
                fetchManagerData: async (type) => {
                    try {
                        const state = app.admin.manager[type];
                        state.page = state.page || 1;
                        const q = state.searchQuery || '';
                        if (type === 'denied') {
                            const perPage = 50;
                            const fromRow = (state.page - 1) * perPage;
                            const toRow = fromRow + perPage - 1;
                            let photos = [];
                            let total = 0;
                            try {
                                let query = window.sb.from('photos').select('*, profiles(username)', {count: 'exact'}).eq('status', 'denied').order('created_at', {ascending: false});
                                if (q) {
                                    query = query.or(`license_plate.ilike.%${q}%,denial_reason.ilike.%${q}%`);
                                }
                                const { data: pData, count } = await query.range(fromRow, toRow);
                                if (pData && pData.length > 0) photos = pData;
                                total = count || 0;
                            } catch(e){}
                            const { data: logs } = await window.sb.from('admin_audit_logs').select('target_id, profiles(username)').eq('action_type', 'deny_photo');
                            const denierMap = {};
                            if(logs) logs.forEach(l => { denierMap[l.target_id] = l.profiles?.username || 'Admin'; });
                            if (photos && photos.length > 0) await app.utils.resolveSandboxUrls(photos);
                            state.data = photos ||[];
                            state.total = total;
                            state.denierMap = denierMap;
                        }
                        else if (type === 'logs') {
                            const perPage = 50;
                            const fromRow = (state.page - 1) * perPage;
                            const toRow = fromRow + perPage - 1;
                            let query = window.sb.from('admin_audit_logs').select('*, profiles(username)', {count: 'exact'}).order('created_at', {ascending: false});
                            if (q) {
                                query = query.or(`action_type.ilike.%${q}%,target_id.ilike.%${q}%`);
                            }
                            const { data: logs, count } = await query.range(fromRow, toRow);
                            state.data = logs ||[];
                            state.total = count || 0;
                        }
                        else if (type === 'bans') {
                            const perPage = 15;
                            const { data: { session } } = await window.sb.auth.getSession();
                            const payload = { 
                                action: 'get_users', 
                                page: state.page, 
                                limit: perPage,
                                search: q,
                                status: state.currentFilter || 'all'
                            };
                            const response = await fetch('/api/manager', {
                                method: 'POST',
                                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${session.access_token}` },
                                body: JSON.stringify(payload)
                            });
                            const result = await response.json();
                            if (!result.success) throw new Error(result.error);
                            state.data = result.users || [];
                            state.total = result.total || 0;
                        }
                        await app.admin.renderManagerData(type);
                    } catch (e) {
                        console.error("Lỗi fetch data manager:", e);
                        const contentEl = document.getElementById(`mgr-${type}-content`);
                        if (contentEl && (contentEl.innerHTML.includes('Đang tải') || contentEl.innerHTML.trim() === '')) {
                            contentEl.innerHTML = `<p class="text-red-500 col-span-full py-4 text-sm px-4">Không thể tải dữ liệu: ${e.message || 'Lỗi kết nối'}</p>`;
                        }
                    }
                },
                filterManagerData: (type, query, statusArg) => {
                    const q = (query || '').toLowerCase().trim();
                    const state = app.admin.manager[type];
                    state.searchQuery = q;
                    if (type === 'bans') {
                        state.currentFilter = statusArg || state.currentFilter || 'all';
                    }
                    state.page = 1;
                    if (app.admin._managerSearchTimeout) clearTimeout(app.admin._managerSearchTimeout);
                    app.admin._managerSearchTimeout = setTimeout(() => {
                        app.admin.fetchManagerData(type);
                    }, 400);
                },
                setBanFilter: (status) => {
                    document.querySelectorAll('.ban-flt-btn').forEach(btn => {
                        btn.className = "ban-flt-btn font-bold text-xs px-3 py-1.5 bg-card text-foreground border border-border rounded-md hover:bg-accent transition";
                    });
                    const activeBtn = document.getElementById('ban-flt-' + status);
                    if (activeBtn) activeBtn.className = "ban-flt-btn font-bold text-xs px-3 py-1.5 bg-black text-white rounded-md transition";
                    app.admin.manager.bans.currentFilter = status;
                    app.admin.filterManagerData('bans', document.getElementById('mgr-ban-search').value, status);
                },
                renderCommentsData: () => {
                    const state = app.admin.commentsData;
                    const perPage = 15;
                    const totalPages = Math.ceil(state.data.length / perPage) || 1;
                    const slice = state.data.slice((state.page - 1) * perPage, state.page * perPage);
                    const contentEl = document.getElementById('adm-comments-content');
                    if (!contentEl) return;
                    const pagerElId = 'adm-comments-pager';
                    const pagerEl = document.getElementById(pagerElId);
                    if (slice.length === 0) {
                        contentEl.innerHTML = '<tr><td colspan="5" class="p-4 text-center text-muted-foreground text-sm">Không có bình luận nào trong hệ thống.</td></tr>';
                        if (pagerEl) pagerEl.innerHTML = '';
                        return;
                    }
                    contentEl.innerHTML = slice.map(c => `
                        <tr class="hover:bg-accent transition">
                            <td class="p-3 text-[11px] text-muted-foreground">${new Date(c.created_at).toLocaleString('vi-VN')}</td>
                            <td class="p-3 font-bold text-foreground text-[12px]">${app.utils.cleanText(c.profiles?.username || 'Ẩn danh')}</td>
                            <td class="p-3 text-blue-600 font-bold cursor-pointer" onclick="app.views.loadDetail(${c.photo_id})">${app.utils.cleanText(c.photos?.license_plate || 'N/A')}</td>
                            <td class="p-3 text-[12px] text-foreground whitespace-normal min-w-[200px] break-words">${app.utils.cleanText(c.content)}</td>
                            <td class="p-3 text-center">
                                <button onclick="app.comments.delete('${c.id}')" class="text-red-600 hover:opacity-80 transition-opacity p-1"><i class="fa-solid fa-trash-can"></i></button>
                            </td>
                        </tr>
                    `).join('');
                    app.utils.renderPagination(pagerElId, state.page, totalPages, (newPage) => {
                        app.admin.commentsData.page = newPage;
                        app.admin.renderCommentsData();
                    });
                },
                renderManagerData: async (type) => {
                    const state = app.admin.manager[type];
                    const perPage = (type === 'denied' || type === 'logs') ? 50 : 15;
                    const totalPages = Math.ceil((state.total || 0) / perPage) || 1;
                    const slice = state.data || [];
                    const contentEl = document.getElementById(`mgr-${type}-content`);
                    if (!contentEl) return;
                    const pagerElId = `mgr-${type}-pager`;
                    const pagerEl = document.getElementById(pagerElId);
                    if (slice.length === 0) {
                        contentEl.innerHTML = `<p class="text-muted-foreground col-span-full py-4 text-sm px-4">Không tìm thấy dữ liệu.</p>`;
                        if (pagerEl) pagerEl.innerHTML = '';
                        return;
                    }
                    if (type === 'denied') {
                        await app.utils.resolveSandboxUrls(slice);
                        if (!document.body.contains(contentEl)) return;
                        contentEl.innerHTML = slice.map(p => {
                            const proxyUrl = app.utils.getProxiedUrl(p.url, 'thumb.jpg', 'thumb');
                            const uploader = app.utils.cleanText(p.profiles?.username || 'Ẩn danh');
                            const denier = app.utils.cleanText(state.denierMap[p.id] || 'Admin');
                            const time = new Date(p.created_at).toLocaleDateString('vi-VN');
                            const imgHtml = proxyUrl === 'SANDBOX_DELETED'
                                ? `<div class="w-24 h-24 rounded bg-muted shrink-0 border border-border flex flex-col items-center justify-center text-center p-1 text-[10px] text-muted-foreground font-medium"><i class="fa-solid fa-image-slash text-base mb-1"></i>Ảnh tạm đã xóa</div>`
                                : `<img src="${proxyUrl}" class="w-24 h-24 object-cover rounded bg-muted shrink-0 border border-border" onerror="this.onerror=null; this.src='https://files.catbox.moe/zzh1q1.png';">`;
                            return `<div class="flex gap-4 p-3 bg-card border border-border rounded-lg hover:shadow-md cursor-pointer transition items-start" onclick="app.views.loadDetail('${p.id}')">
                                ${imgHtml}
                                <div class="flex flex-col h-24 justify-between overflow-hidden w-full">
                                    <div><h4 class="font-bold text-sm text-foreground truncate">${app.utils.cleanText(p.license_plate)}</h4><p class="text-xs text-red-600 font-medium line-clamp-2 mt-1"><i class="fa-solid fa-triangle-exclamation mr-1"></i> ${app.utils.cleanText(p.denial_reason)}</p></div>
                                    <div class="text-[10px] text-muted-foreground truncate bg-card p-1.5 rounded">Đăng: <b class="text-foreground">${uploader}</b> | Khóa: <b class="text-red-700">${denier}</b> | ${time}</div>
                                </div>
                            </div>`;
                        }).join('');
                    } else if (type === 'bans') {
                        const scopeLabels = {
                            global: 'Toàn hệ thống',
                            upload: 'Đăng ảnh',
                            api: 'API',
                            comment: 'Bình luận',
                            edit: 'Chỉnh sửa'
                        };
                        contentEl.innerHTML = slice.map(u => {
                            const banInfo = app.utils.parseBanStatus(u.ban_status);
                            const scopeKeys = Object.keys(banInfo.scopes || {}).filter(k => Boolean(banInfo.scopes[k]));
                            const hasAnyBan = banInfo.banned || scopeKeys.length > 0;
                            const threeMonthsAgo = new Date();
                            threeMonthsAgo.setMonth(threeMonthsAgo.getMonth() - 3);
                            const lastSignIn = new Date(u.last_sign_in_at);
                            const isWarning = lastSignIn < threeMonthsAgo;
                            let statusBadge = '';
                            if (hasAnyBan) {
                                const badges = [];
                                if (banInfo.banned) {
                                    badges.push(`<span class="bg-red-100 text-red-700 px-2 py-0.5 rounded text-[11px] font-bold inline-block" title="${app.utils.cleanText(banInfo.reason || '')}"><i class="fa-solid fa-ban"></i> Cấm toàn hệ thống</span>`);
                                }
                                scopeKeys.forEach(k => {
                                    const entry = banInfo.scopes[k];
                                    const r = (entry && typeof entry === 'object' ? entry.reason : (typeof entry === 'string' ? entry : '')) || '';
                                    badges.push(`<span class="bg-amber-100 text-amber-800 px-2 py-0.5 rounded text-[11px] font-bold inline-block" title="${app.utils.cleanText(r)}"><i class="fa-solid fa-shield-halved"></i> Cấm ${scopeLabels[k] || k}</span>`);
                                });
                                const firstReason = banInfo.banned
                                    ? (banInfo.reason || '')
                                    : ((banInfo.scopes[scopeKeys[0]] && typeof banInfo.scopes[scopeKeys[0]] === 'object') ? (banInfo.scopes[scopeKeys[0]].reason || '') : '');
                                statusBadge = `<div class="flex flex-wrap gap-1">${badges.join('')}</div>`
                                    + (firstReason ? `<div class="text-[10px] text-red-600 mt-1 max-w-[180px] truncate" title="${app.utils.cleanText(firstReason)}">${app.utils.cleanText(firstReason)}</div>` : '');
                            } else if (isWarning) {
                                statusBadge = `<span class="bg-yellow-100 text-yellow-700 px-2 py-1 rounded text-xs font-bold inline-block" title="Offline quá 3 tháng"><i class="fa-solid fa-triangle-exclamation"></i> Cần lưu ý</span>`;
                            } else {
                                statusBadge = `<span class="bg-green-100 text-green-700 px-2 py-1 rounded text-xs font-bold inline-block"><i class="fa-solid fa-circle-check"></i> Hoạt động</span>`;
                            }
                            const subroleBtn = `<button onclick="app.admin.managerEditSubrole('${u.id}')" class="px-3 py-1.5 bg-black text-white rounded-md text-xs font-bold shadow-sm transition mr-1"><i class="fa-solid fa-tags"></i> Subroles</button>`;
                            const banBtn = !banInfo.banned
                                ? `<button onclick="app.admin.managerBanUser('${u.id}')" class="px-3 py-1.5 bg-red-600 text-white rounded-md text-xs hover:bg-red-700 font-bold shadow-sm transition mr-1">Cấm</button>`
                                : '';
                            const unbanBtn = hasAnyBan
                                ? `<button onclick="app.admin.managerUnbanUser('${u.id}')" class="px-3 py-1.5 bg-card border border-border rounded-md text-xs hover:bg-accent text-foreground font-bold shadow-sm transition mr-1">Gỡ cấm</button>`
                                : '';
                            const delBtn = `<button onclick="app.admin.managerDeleteUser('${u.id}')" class="px-3 py-1.5 bg-secondary text-foreground rounded-md text-xs hover:bg-gray-300 font-bold shadow-sm transition"><i class="fa-solid fa-trash-can"></i> Xóa</button>`;
                            return `<tr class="hover:bg-accent transition border-b border-border">
                                <td class="p-3">
                                    <div class="font-bold text-foreground text-[12px]">${app.utils.cleanText(u.username || 'Unknown')}</div>
                                    <div class="text-[10px] text-muted-foreground font-mono" title="Click để sao chép UUID" style="cursor:pointer;" onclick="app.utils.copyText('${u.id}', this)">${u.id}</div>
                                    ${Array.isArray(u.known_ips) && u.known_ips.length > 0 ? `<div class="text-[10px] text-foreground font-mono mt-0.5 truncate max-w-[180px]" title="IPs: ${u.known_ips.join(', ')}"><i class="fa-solid fa-network-wired text-muted-foreground mr-1"></i>${u.known_ips.join(', ')}</div>` : ''}
                                </td>
                                <td class="p-3 text-center">
                                    <span class="font-bold text-foreground bg-muted px-2 py-1 rounded-md text-xs">${u.photo_count}</span>
                                </td>
                                <td class="p-3">
                                    <div class="text-[11px] text-foreground"><i class="fa-solid fa-calendar-plus text-muted-foreground w-4"></i> ${new Date(u.created_at).toLocaleDateString('vi-VN')}</div>
                                    <div class="text-[11px] text-foreground mt-1" title="Đăng nhập lần cuối lúc ${new Date(u.last_sign_in_at).toLocaleString('vi-VN')}"><i class="fa-solid fa-right-to-bracket text-muted-foreground w-4"></i> ${new Date(u.last_sign_in_at).toLocaleDateString('vi-VN')}</div>
                                </td>
                                <td class="p-3">${statusBadge}</td>
                                <td class="p-3 text-right align-middle whitespace-nowrap">${subroleBtn}${banBtn}${unbanBtn}${delBtn}</td>
                            </tr>`;
                        }).join('');
                    } else {
                        contentEl.innerHTML = slice.map(log => {
                            const time = new Date(log.created_at).toLocaleString('vi-VN');
                            return `<tr class="hover:bg-accent transition"><td class="p-3 text-[11px] text-muted-foreground">${time}</td><td class="p-3 font-bold text-foreground text-[12px]">${app.utils.cleanText(log.profiles?.username || 'Unknown')}</td><td class="p-3">${app.utils.cleanText(log.action_type)}</td><td class="p-3 text-[10px] font-mono">${app.utils.cleanText(log.target_id || '-')}</td><td class="p-3 text-[11px] break-all">${app.utils.cleanText(JSON.stringify(log.details))}</td></tr>`;
                        }).join('');
                    }
                    if (totalPages > 1) {
                        const pEl = document.getElementById(pagerElId);
                        if (pEl) {
                            pEl.className = 'col-span-full mt-4';
                            app.utils.renderPagination(pagerElId, state.page, totalPages, (newPage) => {
                                state.page = newPage;
                                app.admin.fetchManagerData(type);
                            });
                        }
                    } else {
                        const pEl = document.getElementById(pagerElId);
                        if (pEl) pEl.innerHTML = '';
                    }
                },
                toggleBanSection: (section) => {
                    app.admin.activeBanSection = section;
                    const quickSection = document.getElementById('ban-section-quick');
                    const customSection = document.getElementById('ban-section-custom');
                    const btnQuick = document.getElementById('btn-ban-quick');
                    const btnCustom = document.getElementById('btn-ban-custom');
                    if (section === 'quick') {
                        quickSection.classList.remove('hidden');
                        customSection.classList.add('hidden');
                        btnQuick.className = "w-full bg-black text-white p-3 text-center font-bold text-sm rounded-lg shadow-sm transition border border-black";
                        btnCustom.className = "w-full bg-card text-foreground p-3 text-center font-bold text-sm rounded-lg shadow-sm transition border border-border hover:bg-accent hover:text-foreground";
                    } else {
                        quickSection.classList.add('hidden');
                        customSection.classList.remove('hidden');
                        btnCustom.className = "w-full bg-black text-white p-3 text-center font-bold text-sm rounded-lg shadow-sm transition border border-black";
                        btnQuick.className = "w-full bg-card text-foreground p-3 text-center font-bold text-sm rounded-lg shadow-sm transition border border-border hover:bg-accent hover:text-foreground";
                    }
                },
                onBanScopeToggle: (cb) => {
                    if (!cb) return;
                    const allScopeCbs = Array.from(document.querySelectorAll('.ban-scope-cb'));
                    if (cb.value === 'global' && cb.checked) {
                        allScopeCbs.forEach(el => { if (el.value !== 'global') el.checked = false; });
                    } else if (cb.value !== 'global' && cb.checked) {
                        allScopeCbs.forEach(el => { if (el.value === 'global') el.checked = false; });
                    }
                },
                managerBanUser: (userId) => {
                    if (app.role !== 'manager') return app.ui.showAlert("Chỉ Quản lý mới có quyền này.");
                    document.getElementById('ban-target-id').value = userId;
                    app.admin.toggleBanSection('quick');
                    document.querySelectorAll('.ban-quick-cb').forEach(cb => cb.checked = false);
                    document.getElementById('ban-custom-input').value = '';
                    const user = app.admin.manager.bans.data.find(u => u.id === userId);
                    const banInfo = app.utils.parseBanStatus(user && user.ban_status);
                    const existingScopes = Object.keys(banInfo.scopes || {}).filter(k => Boolean(banInfo.scopes[k]));
                    document.querySelectorAll('.ban-scope-cb').forEach(cb => {
                        if (existingScopes.length > 0 && !banInfo.banned) {
                            cb.checked = false;
                        } else {
                            cb.checked = (cb.value === 'global');
                        }
                    });
                    const modal = document.getElementById('ban-prompt-modal');
                    modal.classList.remove('hidden');
                    setTimeout(() => {
                        document.getElementById('ban-prompt-content').classList.remove('opacity-0', 'scale-95');
                    }, 10);
                },
                closeBanModal: () => {
                    const content = document.getElementById('ban-prompt-content');
                    content.classList.add('opacity-0', 'scale-95');
                    setTimeout(() => {
                        document.getElementById('ban-prompt-modal').classList.add('hidden');
                    }, 300);
                },
                submitBanUser: async () => {
                    if (app.role !== 'manager') return app.ui.showAlert("Chỉ Quản lý mới có quyền này.");
                    const userId = document.getElementById('ban-target-id').value;
                    const scopes = Array.from(document.querySelectorAll('.ban-scope-cb:checked')).map(cb => cb.value);
                    if (scopes.length === 0) return app.ui.showAlert("Vui lòng chọn ít nhất 1 phạm vi cấm!");
                    let reason = '';
                    if (app.admin.activeBanSection === 'custom') {
                        reason = document.getElementById('ban-custom-input').value.trim();
                    } else {
                        const selectedChecks = Array.from(document.querySelectorAll('.ban-quick-cb:checked')).map(cb => cb.value);
                        reason = selectedChecks.join(' + ');
                    }
                    if (!reason) return app.ui.showAlert("Vui lòng chọn hoặc nhập lý do cấm!");
                    document.getElementById('btn-submit-ban').innerHTML = '<span class="tracker-dots tracker-dots-sm mr-1" aria-hidden="true"><span></span><span></span><span></span></span> Đang xử lý...';
                    document.getElementById('btn-submit-ban').disabled = true;
                    try {
                        const { data: { session } } = await window.sb.auth.getSession();
                        const response = await fetch('/api/manager', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${session.access_token}` },
                            body: JSON.stringify({ action: 'ban', targetUserId: userId, reason: reason, scopes: scopes })
                        });
                        const data = await response.json();
                        if (data.success) {
                            app.admin.closeBanModal();
                            app.admin.fetchManagerData('bans');
                            if (data.message) app.toast.show('success', 'Thành công', data.message);
                        } else throw new Error(data.error);
                    } catch (e) { 
                        app.ui.showAlert("Lỗi: " + e.message); 
                    } finally {
                        document.getElementById('btn-submit-ban').innerHTML = 'Xác nhận cấm';
                        document.getElementById('btn-submit-ban').disabled = false;
                    }
                },
                managerUnbanUser: async (userId) => {
                    if (app.role !== 'manager') return app.ui.showAlert("Chỉ Quản lý mới có quyền này.");
                    const scopeLabels = {
                        global: 'Toàn hệ thống (Global)',
                        upload: 'Đăng ảnh (Upload)',
                        api: 'Sử dụng API',
                        comment: 'Bình luận',
                        edit: 'Đề xuất chỉnh sửa'
                    };
                    const user = app.admin.manager.bans.data.find(u => u.id === userId);
                    const banInfo = app.utils.parseBanStatus(user && user.ban_status);
                    const activeScopes = [];
                    if (banInfo.banned) activeScopes.push('global');
                    Object.keys(banInfo.scopes || {}).forEach(k => {
                        if (banInfo.scopes[k]) activeScopes.push(k);
                    });
                    const doUnban = async (scopesToRemove) => {
                        try {
                            const { data: { session } } = await window.sb.auth.getSession();
                            const response = await fetch('/api/manager', {
                                method: 'POST',
                                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${session.access_token}` },
                                body: JSON.stringify({ action: 'unban', targetUserId: userId, scopes: scopesToRemove })
                            });
                            const data = await response.json();
                            if (data.success) {
                                app.ui.showAlert(data.message, null, null, { title: "Thành công", hideButtons: false });
                                app.admin.fetchManagerData('bans');
                            } else throw new Error(data.error);
                        } catch (e) { app.ui.showAlert("Lỗi: " + e.message, null, null, { title: "Lỗi" }); }
                    };

                    if (activeScopes.length <= 1) {
                        const targetScope = activeScopes[0] || 'global';
                        const label = scopeLabels[targetScope] || targetScope;
                        app.ui.showAlert(`Bạn có chắc muốn gỡ lệnh cấm <b>${label}</b> cho tài khoản này không?`, () => doUnban([targetScope]), () => {}, {
                            title: "Xác nhận gỡ cấm",
                            btnOkText: "Gỡ cấm",
                            btnCancelText: "Hủy bỏ"
                        });
                        return;
                    }

                    const scopeHtml = `
                        <div class="text-left space-y-2.5 mt-2">
                            <p class="text-xs text-muted-foreground mb-2">Chọn các phạm vi muốn gỡ cấm:</p>
                            ${activeScopes.map(s => `
                                <label class="flex items-center gap-2.5 cursor-pointer select-none">
                                    <input type="checkbox" value="${s}" class="unban-scope-cb custom-cb-input sr-only" checked>
                                    <div class="custom-cb-box shrink-0"><i class="fa-solid fa-check"></i></div>
                                    <span class="text-sm font-medium text-foreground">${scopeLabels[s] || s}</span>
                                </label>
                            `).join('')}
                        </div>
                    `;
                    app.ui.showAlert(scopeHtml, () => {
                        const chosen = Array.from(document.querySelectorAll('.unban-scope-cb:checked')).map(cb => cb.value);
                        if (chosen.length === 0) return app.ui.showAlert("Vui lòng chọn ít nhất 1 phạm vi để gỡ cấm!");
                        return doUnban(chosen);
                    }, () => {}, {
                        title: "Chọn phạm vi gỡ cấm",
                        btnOkText: "Gỡ cấm đã chọn",
                        btnCancelText: "Hủy bỏ"
                    });
                },
                managerDeleteUser: async (userId) => {
                    if (app.role !== 'manager') return app.ui.showAlert("Chỉ Quản lý mới có quyền này.");
                    app.ui.showAlert("LƯU Ý: Hành động này sẽ XÓA VĨNH VIỄN tài khoản người dùng và không thể khôi phục. Bạn có chắc chắn muốn xóa không?", async () => {
                        try {
                            const { data: { session } } = await window.sb.auth.getSession();
                            const response = await fetch('/api/manager', {
                                method: 'POST',
                                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${session.access_token}` },
                                body: JSON.stringify({ action: 'delete_user', targetUserId: userId })
                            });
                            const data = await response.json();
                            if (data.success) {
                                app.ui.showAlert(data.message, null, null, { title: "Đã xóa", hideButtons: false });
                                app.admin.fetchManagerData('bans');
                            } else throw new Error(data.error);
                        } catch (e) { app.ui.showAlert("Lỗi: " + e.message, null, null, { title: "Lỗi" }); }
                    }, () => {}, {
                        title: "Xác nhận xóa tài khoản",
                        btnOkText: "Xóa tài khoản",
                        btnCancelText: "Hủy bỏ",
                        countdown: true
                    });
                },
                managerEditSubrole: async (userId) => {
                    if (app.role !== 'manager') return app.ui.showAlert("Chỉ Quản lý mới có quyền này.");
                    const user = app.admin.manager.bans.data.find(u => u.id === userId);
                    if (!user) return;
                    const subroles = user.subroles || [];
                    const isDev = subroles.includes('dev');
                    const isQualityAud = subroles.includes('quality_aud');
                    const isBeta = subroles.includes('beta');
                    const isApiAdvanced = subroles.includes('api_advanced');
                    const vvccRole = subroles.find(s => s === 'vvcc' || s.startsWith('vvcc|'));
                    const isVvcc = !!vvccRole;
                    const vvccLink = (vvccRole && vvccRole.includes('|')) ? vvccRole.split('|')[1] : '';
                                        const htmlForm = `
                        <div class="text-left space-y-4 mt-2 max-h-[60vh] overflow-y-auto">
                            <label class="flex items-start cursor-pointer group select-none">
                                <input type="checkbox" id="subrole-cb-quality" class="custom-cb-input sr-only" ${isQualityAud ? 'checked' : ''}>
                                <div class="custom-cb-box shrink-0 shadow-sm">
                                    <i class="fa-solid fa-check"></i>
                                </div>
                                <span class="ml-2 mt-0.5 text-sm text-foreground font-bold">Quality Auditor</span>
                            </label>
                            <label class="flex items-start cursor-pointer group select-none mt-4">
                                <input type="checkbox" id="subrole-cb-dev" class="custom-cb-input sr-only" ${isDev ? 'checked' : ''}>
                                <div class="custom-cb-box shrink-0 shadow-sm">
                                    <i class="fa-solid fa-check"></i>
                                </div>
                                <span class="text-xs font-semibold text-foreground group-hover:text-foreground transition leading-relaxed pt-0.5">
                                    <strong class="text-sm text-foreground block leading-none mb-1">Dev (Developer)</strong>
                                    <span class="text-[10px] text-muted-foreground block leading-tight">Danh hiệu dành cho nhà phát triển hệ thống.</span>
                                </span>
                            </label>

                            <label class="flex items-start cursor-pointer group select-none mt-4">
                                <input type="checkbox" id="subrole-cb-beta" class="custom-cb-input sr-only" ${isBeta ? 'checked' : ''}>
                                <div class="custom-cb-box shrink-0 shadow-sm">
                                    <i class="fa-solid fa-check"></i>
                                </div>
                                <span class="text-xs font-semibold text-foreground group-hover:text-foreground transition leading-relaxed pt-0.5">
                                    <strong class="text-sm text-foreground block leading-none mb-1">Beta Tester (beta)</strong>
                                    <span class="text-[10px] text-muted-foreground block leading-tight">Tham gia chương trình thử nghiệm tính năng mới (chỉ cấp thủ công).</span>
                                </span>
                            </label>

                            <label class="flex items-start cursor-pointer group select-none mt-4">
                                <input type="checkbox" id="subrole-cb-api-advanced" class="custom-cb-input sr-only" ${isApiAdvanced ? 'checked' : ''}>
                                <div class="custom-cb-box shrink-0 shadow-sm">
                                    <i class="fa-solid fa-check"></i>
                                </div>
                                <span class="text-xs font-semibold text-foreground group-hover:text-foreground transition leading-relaxed pt-0.5">
                                    <strong class="text-sm text-foreground block leading-none mb-1">API Nâng cao (api_advanced)</strong>
                                    <span class="text-[10px] text-muted-foreground block leading-tight">Cho phép tạo API Key không giới hạn lượt truy vấn.</span>
                                </span>
                            </label>

                            <label class="flex items-start cursor-pointer group select-none mt-4">
                                <input type="checkbox" id="subrole-cb-vvcc" class="custom-cb-input sr-only" ${isVvcc ? 'checked' : ''} onchange="document.getElementById('subrole-vvcc-link-wrapper').classList.toggle('hidden', !this.checked)">
                                <div class="custom-cb-box shrink-0 shadow-sm">
                                    <i class="fa-solid fa-check"></i>
                                </div>
                                <span class="text-xs font-semibold text-foreground group-hover:text-foreground transition leading-relaxed pt-0.5">
                                    <strong class="text-sm text-foreground block leading-none mb-1">VVCC</strong>
                                    <span class="text-[10px] text-muted-foreground block leading-tight">VNBUSARCHIVE Verified Content Creator.</span>
                                </span>
                            </label>
                            <div id="subrole-vvcc-link-wrapper" class="${isVvcc ? '' : 'hidden'} pl-6 mt-1">
                                <input type="text" id="subrole-vvcc-link" placeholder="Nhập Link Kênh (Youtube, Tiktok...)" value="${app.utils.escapeHtml(vvccLink)}" class="w-full bg-card border border-border rounded-lg p-2 text-xs focus:ring-1 focus:ring-black focus:border-ring outline-none transition-colors shadow-inner text-foreground">
                            </div>
                        </div>
                    `;
                    app.ui.showAlert(htmlForm, async () => {
                        const cbDev = document.getElementById('subrole-cb-dev').checked;
                        const cbQuality = document.getElementById('subrole-cb-quality').checked;
                        const cbBeta = document.getElementById('subrole-cb-beta').checked;
                        const cbApiAdvanced = document.getElementById('subrole-cb-api-advanced').checked;
                        const cbVvcc = document.getElementById('subrole-cb-vvcc').checked;
                        const linkInput = document.getElementById('subrole-vvcc-link').value.trim();
                        let newSubroles = [];
                        if (cbDev) newSubroles.push('dev');
                        if (cbQuality) newSubroles.push('quality_aud');
                        if (cbBeta) newSubroles.push('beta');
                        if (cbApiAdvanced) newSubroles.push('api_advanced');
                        if (cbVvcc) {
                            if (linkInput) newSubroles.push(`vvcc|${linkInput}`);
                            else newSubroles.push('vvcc');
                        }
                        try {
                            const { data: { session } } = await window.sb.auth.getSession();
                            const response = await fetch('/api/manager', {
                                method: 'POST',
                                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${session.access_token}` },
                                body: JSON.stringify({ action: 'update_subroles', targetUserId: userId, newSubroles })
                            });
                            const data = await response.json();
                            if (data.success) {
                                app.toast.show('success', 'Thành công', 'Đã cập nhật subroles');
                                app.admin.fetchManagerData('bans');
                            } else {
                                throw new Error(data.error);
                            }
                        } catch (e) {
                            app.ui.showAlert("Lỗi: " + e.message);
                        }
                    }, () => {}, {
                        title: 'Quản Lý Subroles',
                        iconHtml: '<i class="fa-solid fa-tags text-xl text-foreground"></i>',
                        btnOkText: "Lưu Thay Đổi",
                        btnCancelText: "Hủy bỏ"
                    });
                },
                managerSaveSubroles: async () => {
                    const userId = document.getElementById('subrole-target-id')?.value;
                    if (!userId) return;
                    const cbDev = document.getElementById('subrole-cb-dev')?.checked;
                    const cbQuality = document.getElementById('subrole-cb-quality')?.checked;
                    const cbBeta = document.getElementById('subrole-cb-beta')?.checked;
                    const cbVvcc = document.getElementById('subrole-cb-vvcc')?.checked;
                    const linkInput = document.getElementById('subrole-vvcc-link')?.value.trim();
                    let newSubroles = [];
                    if (cbQuality) newSubroles.push('quality_aud');
                    if (cbDev) newSubroles.push('dev');
                    if (cbBeta) newSubroles.push('beta');
                    if (cbVvcc) {
                        if (linkInput) newSubroles.push(`vvcc|${linkInput}`);
                        else newSubroles.push('vvcc');
                    }
                    try {
                        const { data: { session } } = await window.sb.auth.getSession();
                        const response = await fetch('/api/manager', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${session.access_token}` },
                            body: JSON.stringify({ action: 'update_subroles', targetUserId: userId, newSubroles })
                        });
                        const data = await response.json();
                        if (data.success) {
                            document.getElementById('subrole-prompt-modal')?.classList.add('hidden');
                            app.toast.show('success', 'Thành công', 'Đã cập nhật subroles');
                            if (app.admin.fetchManagerData) app.admin.fetchManagerData('bans');
                        } else throw new Error(data.error);
                    } catch(e) { app.ui.showAlert("Lỗi: " + e.message); }
                },
                _emailUsersRaw: [],
                fetchUsersForEmail: async () => {
                    try {
                        const { data: users } = await window.sb.from('profiles').select('id, username, role').order('created_at', { ascending: false });
                        if (users) {
                            app.admin._emailUsersRaw = users;
                            app.admin.renderEmailUserList(users);
                            if (app.admin.manager?.activeTab === 'email') {
                                app.admin.restoreEmailDraft();
                            }
                        }
                    } catch (e) { console.error("Lỗi lấy danh sách user:", e); }
                },
                renderEmailUserList: (users) => {
                    const listEl = document.getElementById('email-user-list');
                    if (!listEl) return;
                    listEl.innerHTML = '';
                    const customId = 'custom';
                    const customDiv = document.createElement('div');
                    customDiv.className = 'flex items-center gap-2 p-2 hover:bg-accent rounded border border-transparent hover:border-ring transition';
                    customDiv.innerHTML = `
                        <input type="checkbox" id="email-u-${customId}" value="${customId}" class="email-user-cb cursor-pointer" onchange="app.admin.updateEmailSelectedCount(); app.admin.toggleEmailCustom();">
                        <label for="email-u-${customId}" class="cursor-pointer flex-1 select-none">
                            <p class="text-xs font-bold text-foreground">Tùy chỉnh (Nhập địa chỉ)</p>
                            <p class="text-[10px] text-muted-foreground">Gửi đến người ngoài hệ thống</p>
                        </label>
                    `;
                    listEl.appendChild(customDiv);
                    const customInputDiv = document.createElement('div');
                    customInputDiv.id = 'email-custom-input-box';
                    customInputDiv.className = 'hidden mb-2 px-2';
                    customInputDiv.innerHTML = `<input type="text" id="email-custom-address" placeholder="Nhập email (ngăn cách bằng dấu phẩy)" class="w-full text-xs p-2 border border-border rounded focus:border-ring outline-none" oninput="app.admin.saveEmailDraft()">`;
                    listEl.appendChild(customInputDiv);
                    users.forEach(u => {
                        const div = document.createElement('div');
                        div.className = 'flex items-center gap-2 p-2 hover:bg-accent rounded border border-transparent hover:border-ring transition';
                        div.innerHTML = `
                            <input type="checkbox" id="email-u-${u.id}" value="${u.id}" class="email-user-cb cursor-pointer" onchange="app.admin.updateEmailSelectedCount()">
                            <label for="email-u-${u.id}" class="cursor-pointer flex-1 select-none flex items-center justify-between">
                                <div>
                                    <p class="text-xs font-bold text-foreground">${app.utils.escapeHtml(u.username)}</p>
                                    <p class="text-[10px] text-muted-foreground">${app.utils.escapeHtml(u.id)}</p>
                                </div>
                                <span class="text-[9px] px-1.5 py-0.5 rounded ${u.role === 'manager' || u.role === 'admin' ? 'bg-red-100 text-red-600' : 'bg-muted text-foreground'} font-bold">${u.role}</span>
                            </label>
                        `;
                        listEl.appendChild(div);
                    });
                    document.getElementById('email-total-cnt').innerText = users.length;
                    app.admin.updateEmailSelectedCount();
                },
                filterEmailUsers: (term) => {
                    if (!app.admin._emailUsersRaw) return;
                    const lower = term.toLowerCase().trim();
                    const filtered = app.admin._emailUsersRaw.filter(u => 
                        (u.username && u.username.toLowerCase().includes(lower)) || 
                        (u.id && u.id.toLowerCase().includes(lower)) || 
                        (u.role && u.role.toLowerCase().includes(lower))
                    );
                    app.admin.renderEmailUserList(filtered);
                },
                toggleSelectAllEmail: (isChecked) => {
                    const cbs = document.querySelectorAll('.email-user-cb');
                    cbs.forEach(cb => {
                        if (cb.value !== 'custom') cb.checked = isChecked;
                    });
                    app.admin.updateEmailSelectedCount();
                },
                updateEmailSelectedCount: () => {
                    const cbs = document.querySelectorAll('.email-user-cb:checked');
                    const cntEl = document.getElementById('email-selected-cnt');
                    if (cntEl) cntEl.innerText = `${cbs.length} đã chọn`;
                },
                toggleEmailCustom: () => {
                    const cb = document.getElementById('email-u-custom');
                    const box = document.getElementById('email-custom-input-box');
                    if (cb && cb.checked) {
                        box.classList.remove('hidden');
                    } else if (box) {
                        box.classList.add('hidden');
                    }
                },
                formatEmailMarkdown: (text) => {
                    if (!text) return '';
                    let processed = text;
                    processed = processed.replace(/(^[ \t]*(?:[-*+]|\d+\.)[ \t]+.*)\n([ \t]*[^-*+\d\s])/gm, '$1\n\n$2');
                    processed = processed.replace(/\n(\s*\n)+/g, (match) => {
                        const count = (match.match(/\n/g) || []).length;
                        if (count <= 2) return '\n\n';
                        const extraBreaks = '<br>'.repeat(count - 2);
                        return `\n\n${extraBreaks}\n\n`;
                    });
                    return marked.parse(processed, { breaks: true, gfm: true });
                },
                previewEmailMd: () => {
                    const content = document.getElementById('email-content').value;
                    const previewBox = document.getElementById('email-md-preview');
                    if (!previewBox) return;
                    if (previewBox.classList.contains('hidden')) {
                        previewBox.classList.remove('hidden');
                        previewBox.innerHTML = DOMPurify.sanitize(app.admin.formatEmailMarkdown(content || '*Chưa có nội dung*'));
                    } else {
                        previewBox.classList.add('hidden');
                    }
                },
                clearEmailForm: () => {
                    const form = document.getElementById('mgr-email-form');
                    if (form) form.reset();
                    const cbs = document.querySelectorAll('.email-user-cb');
                    cbs.forEach(cb => cb.checked = false);
                    const selectAll = document.getElementById('email-select-all');
                    if (selectAll) selectAll.checked = false;
                    app.admin.updateEmailSelectedCount();
                    app.admin.toggleEmailCustom();
                    app.admin.clearEmailDraft();
                    const previewBox = document.getElementById('email-md-preview');
                    if (previewBox) previewBox.classList.add('hidden');
                },
                sendMassEmail: async (e) => {
                    e.preventDefault();
                    if (app.role !== 'manager' && app.role !== 'admin') return app.ui.showAlert("Chỉ Quản trị viên/Quản lý mới có thể sử dụng chức năng này.");
                    const selectedCbs = Array.from(document.querySelectorAll('.email-user-cb:checked')).map(cb => cb.value);
                    if (selectedCbs.length === 0) return app.ui.showAlert("Vui lòng chọn ít nhất 1 người nhận!");
                    const isCustomSelected = selectedCbs.includes('custom');
                    let customEmail = '';
                    if (isCustomSelected) {
                        customEmail = document.getElementById('email-custom-address')?.value.trim();
                        if (!customEmail) return app.ui.showAlert("Vui lòng nhập Email tùy chỉnh!");
                    }
                    const targetUsers = selectedCbs.filter(val => val !== 'custom');
                    const subject = document.getElementById('email-subject')?.value.trim();
                    const content = document.getElementById('email-content')?.value.trim();
                    const isAnonymousCheckbox = document.getElementById('email-is-anonymous');
                    const isAnonymous = isAnonymousCheckbox ? isAnonymousCheckbox.checked : false;
                    if (!subject || !content) return app.ui.showAlert("Vui lòng nhập Tiêu đề và Nội dung!");
                    const btn = document.getElementById('email-send-btn');
                    if (!btn) return;
                    const origHTML = btn.innerHTML;
                    btn.innerHTML = '<span class="tracker-dots tracker-dots-sm" aria-hidden="true"><span></span><span></span><span></span></span> Đang gửi...';
                    btn.disabled = true;
                    try {
                        const { data: { session } } = await window.sb.auth.getSession();
                        let successCount = 0;
                        let errCount = 0;
                        if (isCustomSelected && customEmail) {
                            const customEmails = customEmail.split(',').map(em => em.trim()).filter(Boolean);
                            for (const email of customEmails) {
                                const payload = {
                                    action: 'email',
                                    targetUserId: null,
                                    customEmail: email,
                                    subject: subject,
                                    markdownContent: content,
                                    isAnonymous: isAnonymous
                                };
                                const res = await fetch('/api/notify', {
                                    method: 'POST',
                                    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${session?.access_token}` },
                                    body: JSON.stringify(payload)
                                });
                                if (res.ok) successCount++; else errCount++;
                            }
                        }
                        for (const userId of targetUsers) {
                            const payload = {
                                action: 'email',
                                targetUserId: userId,
                                customEmail: null,
                                subject: subject,
                                markdownContent: content,
                                isAnonymous: isAnonymous
                            };
                            const res = await fetch('/api/notify', {
                                method: 'POST',
                                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${session?.access_token}` },
                                body: JSON.stringify(payload)
                            });
                            if (res.ok) successCount++; else errCount++;
                        }
                        app.ui.showAlert(`Hoàn tất gửi Email. Thành công: ${successCount}, Thất bại: ${errCount}`);
                        app.admin.clearEmailForm();
                        app.admin.logAction('send_email', 'mass_email', { subject: subject, successCount, errCount });
                    } catch (err) {
                        app.ui.showAlert("Lỗi gửi Email: " + err.message);
                    } finally {
                        btn.innerHTML = origHTML;
                        btn.disabled = false;
                    }
                },
                renderManagerSettings: async () => {
                    const container = document.getElementById('mgr-settings-content');
                    container.innerHTML = '<p class="text-muted-foreground"><span class="tracker-dots tracker-dots-sm mr-2" aria-hidden="true"><span></span><span></span><span></span></span>Đang tải dữ liệu...</p>';
                    try {
                        await app.maintenance.fetch();
                    } catch (err) {
                        if (container) container.innerHTML = `<p class="text-red-500 py-4">Không thể tải cấu hình bảo trì: ${err.message}</p>`;
                        return;
                    }
                    const coreConfigs = [
                        { id: 'global', title: 'Cầu chì Tổng (Toàn hệ thống)', icon: 'fa-globe', color: 'red' },
                        { id: 'auth', title: 'Hệ thống Đăng nhập / Đăng ký', icon: 'fa-user-lock', color: 'blue' },
                        { id: 'upload', title: 'Hệ thống Upload Ảnh', icon: 'fa-cloud-arrow-up', color: 'green' },
                        { id: 'admin', title: 'Trang Quản trị (Admin / Poster)', icon: 'fa-shield-halved', color: 'purple' }
                    ];
                    const pageConfigs = [
                        { id: 'home', title: 'Trang chủ (/)', icon: 'fa-house' },
                        { id: 'search', title: 'Tìm kiếm (/search)', icon: 'fa-magnifying-glass' },
                        { id: 'map', title: 'Bản đồ (/map)', icon: 'fa-map-location-dot' },
                        { id: 'hbds_map', title: 'Bản đồ HBDS (/hbds-map)', icon: 'fa-satellite-dish' },
                        { id: 'leaderboard', title: 'Bảng xếp hạng (/leaderboard)', icon: 'fa-trophy' },
                        { id: 'exhibition', title: 'Triển lãm (/exhibition)', icon: 'fa-images' },
                        { id: 'profile', title: 'Hồ sơ & Bình luận (/profile, /user)', icon: 'fa-user' },
                        { id: 'detail', title: 'Chi tiết ảnh (/photo/*)', icon: 'fa-image' },
                        { id: 'vehicle', title: 'Chi tiết xe (/vehicle/*)', icon: 'fa-bus' },
                        { id: 'reference', title: 'Tra cứu Tuyến / Nhà xe / Dòng xe', icon: 'fa-route' },
                        { id: 'help', title: 'Hỗ trợ & Chính sách (/help, /tos...)', icon: 'fa-circle-question' },
                        { id: 'contact', title: 'Liên hệ & Báo cáo (/contact)', icon: 'fa-envelope' },
                        { id: 'support_us', title: 'Ủng hộ dự án (/support-us)', icon: 'fa-heart' },
                        { id: 'developer', title: 'API công khai (/developer & /api/v1)', icon: 'fa-code' },
                        { id: 'api_registration', title: 'Cấp mới API Key (khóa cũ vẫn chạy)', icon: 'fa-key' }
                    ];
                    const renderMtCard = (cfg) => {
                        const data = app.maintenance.settings[cfg.id] || { is_active: true, reason: '', auto_reactivate_at: null };
                        const hasTime = !!data.auto_reactivate_at;
                        let timeVal = '';
                        if (hasTime) {
                            const d = new Date(data.auto_reactivate_at);
                            const tzOffset = d.getTimezoneOffset() * 60000;
                            timeVal = (new Date(d.getTime() - tzOffset)).toISOString().slice(0, 16);
                        }
                        const titleColor = cfg.color ? `text-${cfg.color}-600` : 'text-foreground';
                        const peerColor = cfg.color ? `peer-checked:bg-${cfg.color}-600` : 'peer-checked:bg-black';
                        return `<div class="border border-border rounded-lg p-5 bg-card">
                            <div class="flex justify-between items-center mb-4 gap-2">
                                <h3 class="font-bold ${titleColor} text-sm"><i class="fa-solid ${cfg.icon} mr-2 text-muted-foreground"></i>${cfg.title}</h3>
                                <label class="relative inline-flex items-center cursor-pointer shrink-0">
                                    <input type="checkbox" id="mt-active-${cfg.id}" class="sr-only peer" ${data.is_active ? 'checked' : ''}>
                                    <div class="w-11 h-6 bg-secondary rounded-full peer peer-checked:after:translate-x-full ${peerColor} after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all"></div>
                                </label>
                            </div>
                            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div><label class="text-xs text-muted-foreground font-bold block mb-1">Lý do bảo trì</label><input type="text" id="mt-reason-${cfg.id}" value="${app.utils.escapeAttr(data.reason)}" class="w-full border p-2.5 text-sm rounded"></div>
                                <div>
                                    <label class="text-xs text-muted-foreground font-bold flex justify-between mb-1"><span>Mở lại dự kiến</span> <input type="checkbox" id="mt-has-time-${cfg.id}" ${hasTime ? 'checked' : ''} onchange="document.getElementById('mt-time-${cfg.id}').disabled = !this.checked"></label>
                                    <input type="datetime-local" id="mt-time-${cfg.id}" value="${timeVal}" ${!hasTime ? 'disabled' : ''} class="w-full border p-2.5 text-sm rounded disabled:bg-muted">
                                </div>
                            </div>
                            <div class="mt-4 text-right"><button onclick="app.admin.saveManagerSetting('${cfg.id}', this)" class="bg-black text-white px-5 py-2 text-xs font-bold rounded shadow-sm">Lưu thông tin</button></div>
                        </div>`;
                    };
                    let html = `<div class="space-y-4 mb-6">${coreConfigs.map(renderMtCard).join('')}</div>`;
                    html += `<div class="mb-6">
                        <h4 class="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-3">Bảo trì theo từng trang (giữ nguyên Sidebar)</h4>
                        <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">${pageConfigs.map(renderMtCard).join('')}</div>
                    </div>`;
                    
                      // Thêm block Giờ hoạt động Admin
                      const opsData = app.maintenance.settings['admin_ops'] || { is_active: false, reason: '22:00|08:00' };
                      const opsTimes = opsData.reason ? opsData.reason.split('|') : ['22:00', '08:00'];
                      const startNghi = opsTimes[0] || '22:00';
                      const startHoatDong = opsTimes[1] || '08:00';

                      html += `<div class="border border-border rounded-lg p-5 bg-card mb-4">
                            <div class="flex justify-between items-center mb-4">
                                <h3 class="font-bold text-purple-600 text-sm"><i class="fa-solid fa-clock mr-2"></i>Giờ hoạt động Admin (Kiểm duyệt)</h3>
                                <label class="relative inline-flex items-center cursor-pointer">
                                    <input type="checkbox" id="mt-active-admin_ops" class="sr-only peer" ${opsData.is_active ? 'checked' : ''}>
                                    <div class="w-11 h-6 bg-secondary rounded-full peer peer-checked:after:translate-x-full peer-checked:bg-purple-600 after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all"></div>
                                </label>
                            </div>
                            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div><label class="text-xs text-muted-foreground font-bold block mb-1">Giờ bắt đầu nghỉ (h nghỉ)</label><input type="time" id="mt-break-start" value="${app.utils.escapeAttr(startNghi)}" class="w-full border p-2.5 text-sm rounded"></div>
                                <div><label class="text-xs text-muted-foreground font-bold block mb-1">Giờ bắt đầu hoạt động (h hoạt động)</label><input type="time" id="mt-break-end" value="${app.utils.escapeAttr(startHoatDong)}" class="w-full border p-2.5 text-sm rounded"></div>
                            </div>
                            <p class="text-[11px] text-muted-foreground mt-2">Khi bật, ngoài khung giờ hoạt động, nhân viên vào trang Admin sẽ bị chặn bởi màn hình bảo trì. Manager vẫn có thể vượt qua.</p>
                            <div class="mt-4 text-right"><button onclick="app.admin.saveAdminOpsSetting(this)" class="bg-black text-white px-5 py-2 text-xs font-bold rounded shadow-sm">Lưu cài đặt giờ</button></div>
                        </div>`;

                      // Thêm block Khuyến mãi nhân điểm uy tín
                      const multData = app.maintenance.settings['reputation_multiplier'] || { is_active: false, reason: '2' };
                      const multVal = (multData.reason && !isNaN(parseFloat(multData.reason))) ? multData.reason : '2';

                      html += `<div class="border border-border rounded-lg p-5 bg-card mb-4">
                            <div class="flex justify-between items-center mb-4">
                                <h3 class="font-bold text-amber-600 text-sm"><i class="fa-solid fa-bolt mr-2"></i>Khuyến mãi nhân Điểm uy tín</h3>
                                <label class="relative inline-flex items-center cursor-pointer">
                                    <input type="checkbox" id="mt-active-reputation_multiplier" class="sr-only peer" ${multData.is_active ? 'checked' : ''}>
                                    <div class="w-11 h-6 bg-secondary rounded-full peer peer-checked:after:translate-x-full peer-checked:bg-amber-600 after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all"></div>
                                </label>
                            </div>
                            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <label class="text-xs text-muted-foreground font-bold block mb-1">Cấp nhân điểm thưởng (VD: 2 = Gấp 2 điểm)</label>
                                    <input type="number" id="mt-rep-multiplier" min="1" max="10" step="0.5" value="${app.utils.escapeAttr(multVal)}" class="w-full border p-2.5 text-sm rounded">
                                </div>
                            </div>
                            <p class="text-[11px] text-muted-foreground mt-2">Khi bật (hệ số &gt; 1), điểm thưởng khi duyệt ảnh hợp lệ sẽ được nhân theo cấp nhân này (không nhân điểm phạt) và hiện nhãn "Gấp X điểm" cạnh ô điểm ở trang Đăng ảnh.</p>
                            <div class="mt-4 text-right"><button onclick="app.admin.saveRepMultiplierSetting(this)" class="bg-black text-white px-5 py-2 text-xs font-bold rounded shadow-sm">Lưu khuyến mãi</button></div>
                        </div>`;

                      container.innerHTML = html;

                },
                
                saveRepMultiplierSetting: async (btn) => {
                    const originalHTML = btn.innerHTML;
                    btn.innerHTML = '<span class="tracker-dots tracker-dots-sm" aria-hidden="true"><span></span><span></span><span></span></span>'; btn.disabled = true;
                    const isActive = document.getElementById('mt-active-reputation_multiplier').checked;
                    let mult = parseFloat(document.getElementById('mt-rep-multiplier').value);
                    if (!Number.isFinite(mult) || mult < 1) mult = 1;
                    if (mult > 10) mult = 10;
                    try {
                        const { error } = await window.sb.from('system_settings').upsert({
                            id: 'reputation_multiplier', is_active: isActive, reason: String(mult), updated_by: app.user.id
                        });
                        if (error) throw error;
                        await app.maintenance.fetch();
                        app.ui.showAlert(isActive && mult > 1 ? `Đã bật khuyến mãi Gấp ${mult} điểm uy tín` : 'Đã tắt khuyến mãi nhân điểm uy tín');
                    } catch (e) { app.ui.showAlert("Lỗi: " + e.message); }
                    finally { btn.innerHTML = originalHTML; btn.disabled = false; }
                },
                
                saveAdminOpsSetting: async (btn) => {
                    const originalHTML = btn.innerHTML;
                    btn.innerHTML = '<span class="tracker-dots tracker-dots-sm" aria-hidden="true"><span></span><span></span><span></span></span>'; btn.disabled = true;
                    const isActive = document.getElementById('mt-active-admin_ops').checked;
                    const startNghi = document.getElementById('mt-break-start').value || '22:00';
                    const startHoatDong = document.getElementById('mt-break-end').value || '08:00';
                    const reason = startNghi + '|' + startHoatDong;
                    try {
                        const { error } = await window.sb.from('system_settings').upsert({
                            id: 'admin_ops', is_active: isActive, reason: reason, updated_by: app.user.id
                        });
                        if (error) throw error;
                        await app.maintenance.fetch();
                        app.ui.showAlert('Đã lưu cài đặt Giờ hoạt động Admin');
                    } catch (e) { app.ui.showAlert("Lỗi: " + e.message); }
                    finally { btn.innerHTML = originalHTML; btn.disabled = false; }
                },
                saveManagerSetting: async (sysId, btn) => {
                    const originalHTML = btn.innerHTML;
                    btn.innerHTML = '<span class="tracker-dots tracker-dots-sm" aria-hidden="true"><span></span><span></span><span></span></span>'; btn.disabled = true;
                    const isActive = document.getElementById(`mt-active-${sysId}`).checked;
                    const reason = document.getElementById(`mt-reason-${sysId}`).value.trim();
                    const hasTime = document.getElementById(`mt-has-time-${sysId}`).checked;
                    const timeVal = document.getElementById(`mt-time-${sysId}`).value;
                    let autoReactivate = (isActive || !hasTime || !timeVal) ? null : new Date(timeVal).toISOString();
                    try {
                        const { error } = await window.sb.from('system_settings').upsert({
                            id: sysId, is_active: isActive, reason: reason, auto_reactivate_at: autoReactivate, updated_by: app.user.id
                        });
                        if (error) throw error;
                        await app.maintenance.fetch();
                        app.ui.showAlert(`Đã lưu thông tin cho ${sysId.toUpperCase()}`);
                    } catch (e) { app.ui.showAlert("Lỗi: " + e.message); }
                    finally { btn.innerHTML = originalHTML; btn.disabled = false; }
                },
                renderCustomToasts: async () => {
                    const list = document.getElementById('mgr-toasts-list');
                    if (!list) return;
                    list.innerHTML = `<p class="text-muted-foreground"><span class="tracker-dots tracker-dots-sm mr-2" aria-hidden="true"><span></span><span></span><span></span></span>Đang tải danh sách toast...</p>`;
                    const { data, error } = await window.sb.from('custom_toasts').select('*').order('sort_order', { ascending: true }).order('created_at', { ascending: true });
                    if (error) { list.innerHTML = `<p class="text-red-500">Lỗi tải danh sách: ${app.utils.escapeHtml(error.message)}</p>`; return; }
                    if (!data || data.length === 0) { list.innerHTML = `<p class="text-muted-foreground text-sm text-center py-4">Chưa có toast tùy biến nào.</p>`; return; }
                    list.innerHTML = data.map(t => {
                        const color = /^#[0-9a-fA-F]{3,8}$/.test(t.color || '') ? t.color : '#18181b';
                        const modeLabel = t.show_mode === 'once' ? 'Chỉ 1 lần' : 'Mỗi lần vào';
                        const dur = parseInt(t.duration, 10);
                        const durLabel = (!isNaN(dur) && dur > 0) ? (dur + 's') : 'Không tự tắt';
                        return `
                        <div class="border border-border rounded-lg p-4 bg-card flex flex-col md:flex-row md:items-center gap-4">
                            <div class="ct-icon w-10 h-10 rounded-full flex items-center justify-center shrink-0" style="--ct-color:${color};">
                                <i class="fa-solid ${app.utils.escapeAttr(t.icon || 'fa-bell')}"></i>
                            </div>
                            <div class="flex-1 min-w-0">
                                <div class="font-bold text-sm text-foreground truncate">${app.utils.escapeHtml(t.title)}</div>
                                <div class="text-xs text-muted-foreground truncate">${app.utils.escapeHtml(t.message || '')}</div>
                                <div class="text-[11px] text-muted-foreground mt-0.5">
                                    <span class="font-bold">${modeLabel}</span> · ${durLabel}${t.link_url ? ` · <i class="fa-solid fa-link"></i> ${app.utils.escapeHtml(t.link_url)}` : ''}
                                </div>
                            </div>
                            <div class="flex items-center gap-2 shrink-0">
                                <span class="text-[10px] font-bold ${t.is_active ? 'text-green-600' : 'text-muted-foreground'}">${t.is_active ? 'Đang bật' : 'Đang tắt'}</span>
                                <label class="relative inline-flex items-center cursor-pointer">
                                    <input type="checkbox" class="sr-only peer" ${t.is_active ? 'checked' : ''} onchange="app.admin.toggleCustomToast('${t.id}', this.checked)">
                                    <div class="w-11 h-6 bg-secondary rounded-full peer peer-checked:after:translate-x-full peer-checked:bg-black after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all"></div>
                                </label>
                                <button onclick="app.admin.editCustomToast('${t.id}')" class="w-8 h-8 rounded-md bg-card border border-border text-foreground hover:bg-black hover:text-white transition" title="Sửa"><i class="fa-solid fa-pen text-xs"></i></button>
                                <button onclick="app.admin.previewCustomToast('${t.id}')" class="w-8 h-8 rounded-md bg-card border border-border text-foreground hover:bg-black hover:text-white transition" title="Xem thử"><i class="fa-solid fa-eye text-xs"></i></button>
                                <button onclick="app.admin.deleteCustomToast('${t.id}')" class="w-8 h-8 rounded-md bg-card border border-border text-red-600 hover:bg-red-600 hover:text-white hover:border-red-600 transition" title="Xóa"><i class="fa-solid fa-trash text-xs"></i></button>
                            </div>
                        </div>`;
                    }).join('');
                },                syncToastColor: (val) => {
                    const t = document.getElementById('ct-new-color-text');
                    if (t) t.value = val;
                },
                syncToastColorText: (val) => {
                    const v = (val || '').trim();
                    const p = document.getElementById('ct-new-color');
                    if (p && /^#[0-9a-fA-F]{6}$/.test(v)) p.value = v;
                },
                addCustomToast: async (btn) => {
                    if (app.role !== 'manager' && app.role !== 'admin') return;
                    const title = document.getElementById('ct-new-title').value.trim();
                    if (!title) return app.ui.showAlert('Vui lòng nhập tiêu đề toast!');
                    const colorText = document.getElementById('ct-new-color-text').value.trim();
                    const colorPick = document.getElementById('ct-new-color').value.trim();
                    const color = /^#[0-9a-fA-F]{3,8}$/.test(colorText) ? colorText : colorPick;
                    const rawDur = document.getElementById('ct-new-duration').value.trim();
                    const durNum = rawDur === '' ? 12 : parseInt(rawDur, 10);
                    const payload = {
                        title,
                        message: document.getElementById('ct-new-message').value.trim(),
                        icon: document.getElementById('ct-new-icon').value.trim() || 'fa-bell',
                        color,
                        show_mode: document.getElementById('ct-new-mode').value === 'once' ? 'once' : 'always',
                        duration: (isNaN(durNum) || durNum < 0) ? 0 : durNum,
                        link_url: document.getElementById('ct-new-link').value.trim() || null,
                        link_label: document.getElementById('ct-new-link-label').value.trim() || null
                    };
                    const editingId = app.admin._editingToastId;
                    const orig = btn.innerHTML; btn.disabled = true; btn.innerHTML = '<span class="tracker-dots tracker-dots-sm" aria-hidden="true"><span></span><span></span><span></span></span>';
                    try {
                        if (editingId) {
                            const { error } = await window.sb.from('custom_toasts').update(payload).eq('id', editingId);
                            if (error) throw error;
                            app.admin.cancelEditCustomToast();
                            await app.admin.renderCustomToasts();
                            app.ui.showAlert('Đã cập nhật toast tùy biến!');
                        } else {
                            payload.is_active = true;
                            payload.created_by = app.user ? app.user.id : null;
                            const { error } = await window.sb.from('custom_toasts').insert(payload);
                            if (error) throw error;
                            app.admin.resetCustomToastForm();
                            await app.admin.renderCustomToasts();
                            app.ui.showAlert('Đã thêm toast tùy biến!');
                        }
                    } catch (e) { app.ui.showAlert('Lỗi: ' + e.message); }
                    finally { btn.innerHTML = orig; btn.disabled = false; }
                },
                resetCustomToastForm: () => {
                    ['ct-new-title','ct-new-message','ct-new-link','ct-new-link-label'].forEach(id => { const el = document.getElementById(id); if (el) el.value = ''; });
                    const icon = document.getElementById('ct-new-icon'); if (icon) icon.value = 'fa-bell';
                    const c = document.getElementById('ct-new-color'); if (c) c.value = '#18181b';
                    const ct = document.getElementById('ct-new-color-text'); if (ct) ct.value = '#18181b';
                    const m = document.getElementById('ct-new-mode'); if (m) m.value = 'always';
                    const d = document.getElementById('ct-new-duration'); if (d) d.value = '12';
                },
                editCustomToast: async (id) => {
                    if (app.role !== 'manager' && app.role !== 'admin') return;
                    const { data } = await window.sb.from('custom_toasts').select('*').eq('id', id).maybeSingle();
                    if (!data) return app.ui.showAlert('Không tìm thấy toast để sửa.');
                    app.admin._editingToastId = id;
                    document.getElementById('ct-new-title').value = data.title || '';
                    document.getElementById('ct-new-message').value = data.message || '';
                    document.getElementById('ct-new-icon').value = data.icon || 'fa-bell';
                    const color = /^#[0-9a-fA-F]{3,8}$/.test(data.color || '') ? data.color : '#18181b';
                    document.getElementById('ct-new-color').value = color;
                    document.getElementById('ct-new-color-text').value = color;
                    document.getElementById('ct-new-mode').value = data.show_mode === 'once' ? 'once' : 'always';
                    const dur = parseInt(data.duration, 10);
                    document.getElementById('ct-new-duration').value = isNaN(dur) ? '12' : String(dur);
                    document.getElementById('ct-new-link').value = data.link_url || '';
                    document.getElementById('ct-new-link-label').value = data.link_label || '';
                    const ft = document.getElementById('ct-form-title'); if (ft) ft.textContent = 'Sửa toast';
                    const sb = document.getElementById('ct-submit-btn'); if (sb) sb.innerHTML = '<i class="fa-solid fa-floppy-disk mr-1"></i> Cập nhật toast';
                    const cb = document.getElementById('ct-cancel-btn'); if (cb) cb.classList.remove('hidden');
                    const formBox = document.getElementById('ct-form-box');
                    if (formBox && formBox.scrollIntoView) formBox.scrollIntoView({ behavior: 'smooth', block: 'center' });
                },
                cancelEditCustomToast: () => {
                    app.admin._editingToastId = null;
                    app.admin.resetCustomToastForm();
                    const ft = document.getElementById('ct-form-title'); if (ft) ft.textContent = 'Thêm toast mới';
                    const sb = document.getElementById('ct-submit-btn'); if (sb) sb.innerHTML = '<i class="fa-solid fa-plus mr-1"></i> Thêm toast';
                    const cb = document.getElementById('ct-cancel-btn'); if (cb) cb.classList.add('hidden');
                },                toggleCustomToast: async (id, isActive) => {
                    if (app.role !== 'manager' && app.role !== 'admin') return;
                    const { error } = await window.sb.from('custom_toasts').update({ is_active: isActive }).eq('id', id);
                    if (error) return app.ui.showAlert('Lỗi: ' + error.message);
                    await app.admin.renderCustomToasts();
                },
                deleteCustomToast: async (id) => {
                    if (app.role !== 'manager' && app.role !== 'admin') return;
                    app.ui.showAlert('Bạn có chắc muốn xóa toast này?', async () => {
                        const { error } = await window.sb.from('custom_toasts').delete().eq('id', id);
                        if (error) return app.ui.showAlert('Lỗi: ' + error.message);
                        await app.admin.renderCustomToasts();
                    });
                },
                previewCustomToast: async (id) => {
                    const { data } = await window.sb.from('custom_toasts').select('*').eq('id', id).maybeSingle();
                    if (!data) return;
                    const opts = { icon: data.icon, color: data.color };
                    let onClick = null;
                    if (data.link_url) {
                        onClick = () => { if (data.link_url.startsWith('/')) app.utils.navigate(data.link_url); else window.open(data.link_url, '_blank', 'noopener'); };
                    }
                    const dur = parseInt(data.duration, 10);
                    const durationMs = (isNaN(dur) ? 12 : dur) * 1000;
                    app.toast.show('info', app.utils.escapeHtml(data.title), app.utils.escapeHtml(data.message || ''), durationMs, onClick, opts);
                },                approvePhoto: async (id, uploaderId, btn) => {
                    if (app.isRealtimeConnected === false) {
                        return app.ui.showAlert("Mất kết nối Realtime với máy chủ! Đã tạm khóa chức năng duyệt và can thiệp ảnh để tránh lệch dữ liệu.");
                    }
                    if (app.user.id === uploaderId && app.role !== 'manager') {
                        return app.ui.showAlert("Bạn không thể tự duyệt ảnh của mình!");
                    }
                    if (btn && btn.disabled) return;
                    if (btn) btn.disabled = true;
                    if (document.activeElement) document.activeElement.blur();
                    const cardEl = btn ? btn.closest('.admin-card') : document.getElementById(`adm-photo-card-${id}`);
                    const parentEl = cardEl ? cardEl.parentElement : null;
                    const originalNextSibling = cardEl ? cardEl.nextElementSibling : null;
                    const currentScrollY = window.scrollY;
                    if (cardEl && parentEl) {
                        parentEl.appendChild(cardEl);
                        cardEl.querySelectorAll('input, select, textarea, button').forEach(el => el.disabled = true);
                        cardEl.style.opacity = '0.55';
                        cardEl.style.pointerEvents = 'none';
                    }
                    window.scrollTo({ top: currentScrollY, behavior: 'instant' });
                    btn.innerHTML = '<span class="tracker-dots tracker-dots-sm mr-1.5" aria-hidden="true"><span></span><span></span><span></span></span>Đang tải lên CDN...'; btn.disabled = true; btn.classList.add('btn-loading');
                    try {
                        const plateEl = document.getElementById(`adm-p-plate-${id}`);
                        const plate = plateEl ? plateEl.value.trim() : (app.admin.originalData?.['photo_' + id]?.plate || '');
                        const opEl = document.getElementById(`adm-p-op-${id}`);
                        const op = opEl ? opEl.value.trim() : (app.admin.originalData?.['photo_' + id]?.operator || '');
                        const typeEl = document.getElementById(`adm-p-type-${id}`);
                        const type = typeEl ? typeEl.value : (app.admin.originalData?.['photo_' + id]?.type || 'bus');
                        const routeEl = document.getElementById(`adm-p-route-${id}`);
                        const route = routeEl ? (routeEl.dataset?.routeName || routeEl.value.trim()) : (app.admin.originalData?.['photo_' + id]?.route || '');
                        const modelEl = document.getElementById(`adm-p-model-${id}`);
                        const model = modelEl ? modelEl.value.trim() : (app.admin.originalData?.['photo_' + id]?.model || '');
                        const locationEl = document.getElementById(`adm-p-location-${id}`);
                        const location = locationEl ? locationEl.value.trim() : (app.admin.originalData?.['photo_' + id]?.location || '');
                        const noteEl = document.getElementById(`adm-p-note-${id}`);
                        const note = noteEl ? noteEl.value.trim() : '';
                        const provinceEl = document.getElementById(`adm-p-province-${id}`);
                        const province = provinceEl ? provinceEl.value : '';

                        const isInterior = location === 'Chụp trong xe';
                        const cleanPlate = plate ? plate.replace(/[^A-Z0-9-]/gi, '').toUpperCase() : '';
                        const isDocPhoto = cardEl?.dataset?.isDoc === 'true' || Boolean(app.admin.originalData?.['photo_' + id]?.is_documentary);
                        if (isInterior && cleanPlate && !isDocPhoto) {
                            const { data: vehicleApprovedPhotos } = await window.sb
                                .from('photos')
                                .select('id, location')
                                .eq('license_plate', cleanPlate)
                                .eq('status', 'approved');

                            const otherApproved = (vehicleApprovedPhotos || []).filter(p => p.id !== id);
                            const otherInteriorCount = otherApproved.filter(p => (p.location || '').trim() === 'Chụp trong xe').length;
                            const totalAfterApprove = otherApproved.length + 1;
                            const interiorAfterApprove = otherInteriorCount + 1;
                            const maxAllowed = Math.floor(totalAfterApprove / 10);

                            if (totalAfterApprove < 10 || interiorAfterApprove > maxAllowed) {
                                if (cardEl && parentEl) {
                                    if (originalNextSibling && originalNextSibling !== cardEl && originalNextSibling.parentNode === parentEl) parentEl.insertBefore(cardEl, originalNextSibling);
                                    else parentEl.appendChild(cardEl);
                                    cardEl.querySelectorAll('input, select, textarea, button').forEach(el => el.disabled = false);
                                    cardEl.style.opacity = '1';
                                    cardEl.style.pointerEvents = 'auto';
                                }
                                btn.innerText = "DUYỆT"; btn.disabled = false; btn.classList.remove('btn-loading');
                                return app.ui.showAlert(`Không thể duyệt ảnh nội thất: Xe ${cleanPlate} hiện chỉ có ${otherApproved.length} ảnh đã duyệt (${otherInteriorCount} ảnh nội thất). Ảnh nội thất chỉ được chiếm tối đa 10% tổng số ảnh của xe (cần tối thiểu 10 ảnh đã duyệt cho ảnh nội thất đầu tiên, 20 ảnh cho ảnh thứ 2).`);
                            }
                        }

                        if (plateEl && modelEl && await app.utils.checkModelDuplicatePolicy(plate, model)) {
                            if (cardEl && parentEl) {
                                if (originalNextSibling && originalNextSibling !== cardEl && originalNextSibling.parentNode === parentEl) parentEl.insertBefore(cardEl, originalNextSibling);
                                else parentEl.appendChild(cardEl);
                                cardEl.querySelectorAll('input, select, textarea, button').forEach(el => el.disabled = false);
                                cardEl.style.opacity = '1';
                                cardEl.style.pointerEvents = 'auto';
                            }
                            btn.innerText = "DUYỆT"; btn.disabled = false; btn.classList.remove('btn-loading');
                            return;
                        }
                        let exif_perfect = false;
                        const orig = app.admin.originalData && app.admin.originalData['photo_' + id];
                        if (plateEl && orig && orig.plate === plate && orig.operator === op && orig.type === type && orig.route === route && orig.model === model && orig.location === location) {
                            exif_perfect = true;
                        }

                        const res = await app.utils.authFetch('/api/admin/action', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({
                                action: 'approve', photoId: id,
                                plate, op, type, route, model, location, note, province,
                                exif_perfect
                            })
                        });
                        if (!res.ok) {
                            let errText = 'Lỗi server (' + res.status + ')';
                            try {
                                const rawText = await res.text();
                                if (rawText.includes('1102')) {
                                    errText = 'Hệ thống vượt quá giới hạn xử lý CPU Cloudflare (Lỗi 1102). Vui lòng thử lại sau ít giây!';
                                } else if (res.status === 502 || res.status === 504) {
                                    errText = 'Lỗi kết nối máy chủ CDN/Cloudflare (' + res.status + '). Vui lòng thử lại sau!';
                                } else {
                                    const json = JSON.parse(rawText);
                                    if (json && json.error) errText = json.error + (json.details ? ' (' + json.details + ')' : '');
                                    else errText = rawText.replace(/<[^>]*>?/gm, '').trim().slice(0, 200);
                                }
                            } catch (e) {
                                if (res.status === 502 || res.status === 504) {
                                    errText = 'Lỗi kết nối máy chủ CDN/Cloudflare (' + res.status + '). Vui lòng thử lại sau!';
                                }
                            }
                            throw new Error(errText);
                        }
                        let isFinal = true;
                        try {
                            const resJson = await res.json();
                            if (resJson && typeof resJson.isFinal !== 'undefined') {
                                isFinal = resJson.isFinal;
                            }
                        } catch(e) {}
                        app.admin._localReviewedIds = app.admin._localReviewedIds || new Set();
                        app.admin._localReviewedIds.add(id);
                        if (cardEl) {
                            if (document.activeElement && cardEl.contains(document.activeElement)) {
                                document.activeElement.blur();
                            }
                            if (!isFinal) {
                                app.admin.loadTab(app.adminTab, false, true);
                            } else {
                                cardEl.style.transition = 'all 0.35s ease';
                                cardEl.style.opacity = '0';
                                cardEl.style.transform = 'scale(0.92)';
                                cardEl.style.maxHeight = '0px';
                                cardEl.style.margin = '0px';
                                cardEl.style.padding = '0px';
                                cardEl.style.overflow = 'hidden';
                                setTimeout(() => {
                                    cardEl.remove();
                                    if (parentEl && !parentEl.querySelector('.admin-card')) {
                                        app.admin.loadTab(app.adminTab, false, true);
                                    }
                                }, 350);
                            }
                        } else if (parentEl && !parentEl.querySelector('.admin-card')) {
                            app.admin.loadTab(app.adminTab, false, true);
                        }
                    } catch (err) {
                        app.ui.showAlert("Lỗi: " + err.message);
                        if (cardEl && parentEl) {
                            if (originalNextSibling && originalNextSibling !== cardEl && originalNextSibling.parentNode === parentEl) parentEl.insertBefore(cardEl, originalNextSibling);
                            else parentEl.appendChild(cardEl);
                            cardEl.querySelectorAll('input, select, textarea, button').forEach(el => el.disabled = false);
                            cardEl.style.opacity = '1';
                            cardEl.style.pointerEvents = 'auto';
                        }
                        btn.innerText = "DUYỆT"; btn.disabled = false; btn.classList.remove('btn-loading');
                    }
                },
                requestQualityRecheck: async (id, btn) => {
                    if (app.isRealtimeConnected === false) {
                        return app.ui.showAlert("Mất kết nối Realtime với máy chủ! Đã tạm khóa tính năng này để tránh lệch dữ liệu.");
                    }
                    app.ui.showAlert("Bạn có chắc chắn muốn trả ảnh này về bước Duyệt chất lượng?", async () => {
                        const originalHtml = btn.innerHTML;
                        btn.innerHTML = '<span class="tracker-dots tracker-dots-sm" aria-hidden="true"><span></span><span></span><span></span></span>';
                        btn.disabled = true;
                        try {
                            const res = await app.utils.authFetch('/api/admin/action', {
                                method: 'POST',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({ action: 'recheck_quality', photoId: id })
                            });
                            const data = await res.json();
                            if (!res.ok) throw new Error(data.error || 'Lỗi hệ thống');
                            const cardEl = btn ? btn.closest('.admin-card') : document.getElementById(`adm-photo-card-${id}`);
                            if (cardEl) {
                                cardEl.style.transition = 'all 0.3s ease';
                                cardEl.style.opacity = '0';
                                cardEl.style.transform = 'scale(0.9)';
                                setTimeout(() => cardEl.remove(), 300);
                            } else {
                                btn.innerHTML = originalHtml;
                                btn.disabled = false;
                            }
                            app.toast.show('success', 'Thành công', 'Đã đá trả về bước Duyệt chất lượng');
                        } catch (err) {
                            app.toast.show('error', 'Lỗi', err.message);
                            btn.innerHTML = originalHtml;
                            btn.disabled = false;
                        }
                    }, () => {});
                },
                denyPhoto: async (id, uploaderId, btn) => {
                    if (app.isRealtimeConnected === false) {
                        return app.ui.showAlert("Mất kết nối Realtime với máy chủ! Đã tạm khóa chức năng từ chối/can thiệp ảnh để tránh lệch dữ liệu.");
                    }
                    if (app.role !== 'manager' && app.role !== 'admin') {
                        return app.ui.showAlert("Chỉ Kiểm duyệt/Quản lý mới có quyền từ chối ảnh!");
                    }
                    if (app.user.id === uploaderId && app.role !== 'manager') {
                        return app.ui.showAlert("Bạn không thể tự từ chối ảnh của chính mình!");
                    }
                    const isQuality = app.adminTab === 'quality';
                    const cardEl = document.getElementById(`adm-photo-card-${id}`);
                    const cardIsDoc = cardEl ? cardEl.getAttribute('data-is-doc') === 'true' : false;
                    const p = (app.admin.currentPendingPhotos || []).find(x => String(x.id) === String(id))
                           || (app.admin.pendingQuality || []).find(x => String(x.id) === String(id))
                           || (app.admin.pendingInfo || []).find(x => String(x.id) === String(id));
                    const isDoc = cardIsDoc || (p ? Boolean(p.is_documentary) : false);
                    const isInfo = app.adminTab === 'info';
                    app.denyFilterTab = isQuality ? 'quality' : (isInfo ? 'info' : null);
                    app.denyIsDoc = isDoc;

                    app.ui.showDenyPrompt("Từ chối ảnh", (reason) => {
                        const prefix = app.adminTab === 'quality' ? '{quality} ' : (app.adminTab === 'info' ? '{info} ' : '');
                        reason = prefix + reason;
                        if (!reason.trim()) {
                            app.ui.showAlert("Bắt buộc phải nhập lý do!");
                            return;
                        }
                        if (document.activeElement) document.activeElement.blur();
                        if (btn && btn.disabled) return;
                        if (btn) btn.disabled = true;
                        const cardEl = document.getElementById(`adm-photo-card-${id}`);
                        const parentEl = cardEl?.parentElement;
                        const originalNextSibling = cardEl ? cardEl.nextElementSibling : null;
                        const currentScrollY = window.scrollY;
                        if (cardEl && parentEl) {
                            parentEl.appendChild(cardEl);
                            cardEl.querySelectorAll('input, select, textarea, button').forEach(el => el.disabled = true);
                            cardEl.style.opacity = '0.55';
                            cardEl.style.pointerEvents = 'none';
                        }
                        window.scrollTo({ top: currentScrollY, behavior: 'instant' });
                        btn.innerText = "Đang xử lý..."; btn.disabled = true; btn.classList.add('btn-loading');
                        (async () => {
                            try {
                                const plateEl = document.getElementById(`adm-p-plate-${id}`);
                                const plate = plateEl ? plateEl.value.trim() : (app.admin.originalData?.['photo_' + id]?.plate || '');
                                const location = document.getElementById(`adm-p-location-${id}`)?.value?.trim();
                                const res = await app.utils.authFetch('/api/admin/action', {
                                    method: 'POST',
                                    headers: { 'Content-Type': 'application/json' },
                                    body: JSON.stringify({
                                        action: 'deny', photoId: id, reason, plate
                                    })
                                });
                                if (!res.ok) {
                                    let errText = 'Lỗi server (' + res.status + ')';
                                    try {
                                        const rawText = await res.text();
                                        if (rawText.includes('1102')) {
                                            errText = 'Hệ thống vượt quá giới hạn xử lý CPU Cloudflare (Lỗi 1102). Vui lòng thử lại sau ít giây!';
                                        } else if (res.status === 502 || res.status === 504) {
                                            errText = 'Lỗi kết nối máy chủ CDN/Cloudflare (' + res.status + '). Vui lòng thử lại sau!';
                                        } else {
                                            const json = JSON.parse(rawText);
                                            if (json && json.error) errText = json.error + (json.details ? ' (' + json.details + ')' : '');
                                            else errText = rawText.replace(/<[^>]*>?/gm, '').trim().slice(0, 200);
                                        }
                                    } catch (e) {
                                        if (res.status === 502 || res.status === 504) {
                                            errText = 'Lỗi kết nối máy chủ CDN/Cloudflare (' + res.status + '). Vui lòng thử lại sau!';
                                        }
                                    }
                                    throw new Error(errText);
                                }
                                let isFinal = true;
                                try {
                                    const resJson = await res.json();
                                    if (resJson && typeof resJson.isFinal !== 'undefined') {
                                        isFinal = resJson.isFinal;
                                    }
                                } catch(e) {}
                                app.admin._localReviewedIds = app.admin._localReviewedIds || new Set();
                                app.admin._localReviewedIds.add(id);
                                const cardEl = document.getElementById(`adm-photo-card-${id}`);
                                const parentEl = cardEl?.parentElement;
                                if (cardEl) {
                                    if (document.activeElement && cardEl.contains(document.activeElement)) {
                                        document.activeElement.blur();
                                    }
                                    if (!isFinal) {
                                        app.admin.loadTab(app.adminTab, false, true);
                                    } else {
                                        cardEl.style.transition = 'all 0.35s ease';
                                        cardEl.style.opacity = '0';
                                        cardEl.style.transform = 'scale(0.92)';
                                        cardEl.style.maxHeight = '0px';
                                        cardEl.style.margin = '0px';
                                        cardEl.style.padding = '0px';
                                        cardEl.style.overflow = 'hidden';
                                        setTimeout(() => {
                                            cardEl.remove();
                                            if (parentEl && !parentEl.querySelector('.admin-card')) {
                                                app.admin.loadTab(app.adminTab, false, true);
                                            }
                                        }, 350);
                                    }
                                } else if (parentEl && !parentEl.querySelector('.admin-card')) {
                                    app.admin.loadTab(app.adminTab, false, true);
                                }
                            } catch (err) {
                                app.ui.showAlert("Lỗi: " + err.message);
                                if (cardEl && parentEl) {
                                    if (originalNextSibling && originalNextSibling !== cardEl && originalNextSibling.parentNode === parentEl) parentEl.insertBefore(cardEl, originalNextSibling);
                                    else parentEl.appendChild(cardEl);
                                    cardEl.querySelectorAll('input, select, textarea, button').forEach(el => el.disabled = false);
                                    cardEl.style.opacity = '1';
                                    cardEl.style.pointerEvents = 'auto';
                                }
                            } finally {
                                btn.innerText = "TỪ CHỐI"; btn.disabled = false; btn.classList.remove('btn-loading');
                            }
                        })();
                    });
                },
                approveReq: async (id, btn, reqType = 'info', historyCount = 0) => {
                    if (app.isRealtimeConnected === false) {
                        return app.ui.showAlert("Mất kết nối Realtime với máy chủ! Đã tạm khóa chức năng duyệt và can thiệp để tránh lệch dữ liệu.");
                    }
                    btn.innerText = "Đang xử lý..."; btn.disabled = true; btn.classList.add('btn-loading');
                    try {
                        const { data: req } = await window.sb.from('edit_requests').select('*').eq('id', id).single();
                        if (reqType === 'info') {
                            const plate = document.getElementById(`req-plate-${id}`).value;
                            const op = document.getElementById(`req-op-${id}`).value;
                            const type = document.getElementById(`req-type-${id}`).value;
                            const routeEl = document.getElementById(`req-route-${id}`);
                            const route = routeEl ? (routeEl.dataset?.routeName || routeEl.value.trim()) : '';
                            const model = document.getElementById(`req-model-${id}`).value;
                            const loc = document.getElementById(`req-loc-${id}`).value;
                            const note = document.getElementById(`req-note-${id}`).value;
                            const provinceEl = document.getElementById(`req-province-${id}`);
                            const province = provinceEl ? provinceEl.value : '';
                            const originalData = app.admin.originalData && app.admin.originalData['req_' + id] ? app.admin.originalData['req_' + id] : null;
                            const oldLoc = originalData ? (originalData.location || '') : '';
                            if (await app.utils.checkModelDuplicatePolicy(plate, model)) {
                                btn.innerText = "DUYỆT"; btn.disabled = false; btn.classList.remove('btn-loading');
                                return;
                            }
                            const { error: vError } = await window.sb.from('vehicles').upsert({
                                license_plate: plate, model: model
                            }, { onConflict: 'license_plate' });
                            if (vError) throw vError;
                            if (req.new_data.photo_id) {
                                const { data: oldP } = await window.sb.from('photos').select('license_plate, operator, route_no, taken_at').eq('id', req.new_data.photo_id).single();
                                const isCoach = type === 'coach';
                                const finalRouteNo = (!isCoach && route && route.includes(' - ')) ? route.split(' - ')[0].trim() : route;
                                const routeProv = (!isCoach && route && route.includes(' - ')) ? route.split(' - ').slice(1).join(' - ').trim() : '';
                                const plateProv = (plate && app.utils && app.utils.getProvinceFromPlate) ? app.utils.getProvinceFromPlate(plate) : '';
                                const isDifferentProv = Boolean(routeProv && plateProv && plateProv !== 'Không xác định' && plateProv !== 'Biển tạm' && routeProv.toLowerCase() !== plateProv.toLowerCase());
                                const finalBorrowed = (!isCoach && isDifferentProv) ? route : null;
                                let updateObj = {
                                    license_plate: plate,
                                    note: note,
                                    location: loc,
                                    operator: op,
                                    type: type,
                                    route_no: finalRouteNo,
                                    borrowed_route: finalBorrowed
                                };
                                const { error: pError } = await window.sb.from('photos').update(updateObj).eq('id', req.new_data.photo_id);
                                if (pError) throw pError;
                                if (oldP && oldP.taken_at) {
                                    const isPlateChanged = req.license_plate !== plate || (oldP.license_plate && oldP.license_plate !== plate);
                                    await app.vehicle.syncHistoryOnPhotoEdit(
                                        plate,
                                        oldP.taken_at,
                                        { operator: oldP.operator, route_no: oldP.route_no, borrowed_route: oldP.borrowed_route },
                                        { operator: op, route_no: finalRouteNo, borrowed_route: finalBorrowed },
                                        isPlateChanged
                                    );
                                }
                            }
                            if (req.license_plate !== plate) {
                                await app.vehicle.cleanupVehicle(req.license_plate);
                            }
                            await app.vehicle.cleanupVehicle(plate);
                        }
                        else if (reqType === 'vehicle_details' || req.new_data.request_type === 'update_vehicle_details') {
                            const inputModel = document.getElementById(`req-v-model-${id}`);
                            const inputNote = document.getElementById(`req-v-note-${id}`);
                            const finalModel = inputModel ? inputModel.value : req.new_data.model;
                            const finalNote = inputNote ? inputNote.value : req.new_data.note;
                            if (await app.utils.checkModelDuplicatePolicy(req.license_plate, finalModel)) {
                                btn.innerText = "DUYỆT"; btn.disabled = false; btn.classList.remove('btn-loading');
                                return;
                            }
                            const { error } = await window.sb.from('vehicles')
                                .upsert({ license_plate: req.license_plate, model: finalModel, note: finalNote }, { onConflict: 'license_plate' });
                            if (error) throw error;
                        }
                        else if (reqType === 'operator_info' || req.new_data.request_type === 'update_operator_info') {
                            const logo = document.getElementById(`req-op-logo-${id}`).value.trim();
                            let desc = document.getElementById(`req-op-desc-${id}`).value.trim();
                            const isInactiveEl = document.getElementById(`req-op-inactive-${id}`);
                            if (isInactiveEl && isInactiveEl.checked) {
                                desc = '[STOPPED] ' + desc;
                            }
                            const parentOpEl = document.getElementById(`req-op-parent-${id}`);
                            const parentOp = parentOpEl ? parentOpEl.value.trim() : (req.new_data.parent_operator || '');
                            if (parentOp && parentOp.includes(';') && parentOp.split(';').length !== parentOp.split('; ').length) {
                                btn.innerText = "DUYỆT"; btn.disabled = false; btn.classList.remove('btn-loading');
                                return app.ui.showAlert("Sai cấu trúc: Các ĐVVH phải được ngăn cách bằng dấu chấm phẩy và một khoảng trắng (Ví dụ: 'Công ty A; Công ty B').");
                            }
                            if (!logo && !desc && !parentOp) {
                                const { error } = await window.sb.from('operator_info').delete().eq('operator_name', req.new_data.operator_name);
                                if (error) throw error;
                            } else {
                                const { error } = await window.sb.from('operator_info').upsert({
                                    operator_name: req.new_data.operator_name,
                                    logo_url: logo || null,
                                    description: desc || null,
                                    parent_operator: parentOp || null
                                });
                                if (error) throw error;
                            }
                        }
                        else if (reqType === 'route_info' || req.new_data.request_type === 'update_route_info') {
                            const isInactive = document.getElementById(`req-route-inactive-${id}`).checked;
                            const shortPath = document.getElementById(`req-route-short-${id}`).value.trim();
                            const desc = document.getElementById(`req-route-desc-${id}`).value.trim();
                            const ticketPrice = document.getElementById(`req-route-ticket-${id}`).value.trim();
                            const headway = document.getElementById(`req-route-headway-${id}`).value.trim();
                            const wheelchairSupport = document.getElementById(`req-route-wheelchair-${id}`).checked;
                            const iconType = document.getElementById(`req-route-icon-${id}`).value;
                            const vehicleTypeEl = document.getElementById(`req-route-type-${id}`);
                            const vehicleType = vehicleTypeEl ? vehicleTypeEl.value : (req.new_data.metadata?.vehicle_type || 'bus');
                            
                            let metadata = {};
                            if (vehicleType) metadata.vehicle_type = vehicleType;
                            if (ticketPrice) metadata.ticket_price = ticketPrice;
                            if (headway) metadata.headway = headway;
                            if (wheelchairSupport) metadata.wheelchair_support = wheelchairSupport;
                            
                            const reqVehicleType = req.new_data?.metadata?.vehicle_type || req.new_data?.vehicle_type || 'bus';
                            const isReqCoach = reqVehicleType === 'coach';

                            if (iconType !== 'default' && !isReqCoach) {
                                const expectedRouteNo = req.new_data.route_no || (!isReqCoach && req.new_data.route_name.includes(' - ') ? req.new_data.route_name.split(' - ')[0] : req.new_data.route_name);
                                if (expectedRouteNo.length <= 5) {
                                    metadata.icon_type = iconType;
                                } else {
                                    app.toast.show('warning', 'Lưu ý', 'Tên tuyến dài hơn 5 kí tự không thể sử dụng icon tùy chỉnh. Đã tự động chuyển về mặc định.');
                                }
                            }

                            let metadataObj = Object.keys(metadata).length > 0 ? metadata : null;
                            
                            
                            const routeNoEl = document.getElementById(`req-route-no-${id}`);
                            const provEl = document.getElementById(`req-route-prov-${id}`);

                            const expectedRouteNo = routeNoEl ? routeNoEl.value.trim() : (req.new_data.route_no || (!isReqCoach && req.new_data.route_name.includes(' - ') ? req.new_data.route_name.split(' - ')[0].trim() : req.new_data.route_name));
                            const targetProvince = isReqCoach ? null : (provEl ? provEl.value.trim() : (req.new_data.province || (req.new_data.route_name.includes(' - ') ? req.new_data.route_name.split(' - ')[1].trim() : null)));
                            const targetRouteName = (isReqCoach || !targetProvince) ? expectedRouteNo : `${expectedRouteNo} - ${targetProvince}`;

                            const oldRouteName = req.new_data.old_route_name || req.new_data.route_name;
                            if (!desc && !shortPath && !isInactive && !metadataObj) {
                                const { error: delErr } = await window.sb.from('route_info').delete().eq('route_name', targetRouteName);
                                if (delErr) throw delErr;
                            } else {
                                // Bảo toàn metadata cũ (đặc biệt là route_paths) nếu đã có
                                const targetLookupName = (oldRouteName && oldRouteName !== targetRouteName) ? oldRouteName : targetRouteName;
                                const { data: curRoute } = await window.sb.from('route_info').select('metadata').eq('route_name', targetLookupName).maybeSingle();
                                let existingMeta = curRoute?.metadata || {};
                                if (typeof existingMeta === 'string') {
                                    try { existingMeta = JSON.parse(existingMeta); } catch(e) { existingMeta = {}; }
                                }
                                const mergedMeta = { ...existingMeta, ...(metadataObj || {}) };
                                if (existingMeta.route_paths && !mergedMeta.route_paths) {
                                    mergedMeta.route_paths = existingMeta.route_paths;
                                }
                                const finalMetadataObj = Object.keys(mergedMeta).length > 0 ? mergedMeta : null;

                                const { error: upsertErr } = await window.sb.from('route_info').upsert({
                                    route_name: targetRouteName,
                                    route_no: expectedRouteNo,
                                    province: targetProvince,
                                    short_path: shortPath || null,
                                    description: desc || null,
                                    is_inactive: isInactive,
                                    is_special: false,
                                    metadata: finalMetadataObj
                                }, { onConflict: 'route_name' });
                                if (upsertErr) throw upsertErr;
                            }
                            if (app.route) app.route.cachedRoutes = null;
                            
                            // Nếu đổi tên tuyến hoặc đổi tỉnh thành, di chuyển dữ liệu ảnh & lịch sử từ tuyến cũ sang tuyến mới và xóa tuyến cũ
                            if (oldRouteName && oldRouteName !== targetRouteName) {
                                if (app.route && app.route.migrateRouteData) {
                                    await app.route.migrateRouteData(oldRouteName, targetRouteName, expectedRouteNo, targetProvince);
                                }
                            }
                            
                            // (Bỏ cập nhật ảnh/xe vá tuyến)
                        }
                        else if (reqType === 'update_route_path' || req.new_data?.request_type === 'update_route_path') {
                            const d = req.new_data;
                            const targetRouteName = d.route_name;
                            const newPaths = d.route_paths;

                            // Lấy thông tin route_info hiện tại
                            const { data: curRoute } = await window.sb.from('route_info').select('*').eq('route_name', targetRouteName).maybeSingle();
                            if (curRoute) {
                                let meta = curRoute.metadata || {};
                                if (typeof meta === 'string') {
                                    try { meta = JSON.parse(meta); } catch(e) { meta = {}; }
                                }
                                meta.route_paths = newPaths;
                                const { error: upErr } = await window.sb.from('route_info').update({
                                    metadata: meta
                                }).eq('route_name', targetRouteName);
                                if (upErr) throw upErr;
                            } else {
                                const expectedRouteNo = d.route_no || (targetRouteName.includes(' - ') ? targetRouteName.split(' - ')[0].trim() : targetRouteName);
                                const targetProvince = d.province || (targetRouteName.includes(' - ') ? targetRouteName.split(' - ')[1].trim() : null);
                                const { error: upErr } = await window.sb.from('route_info').insert({
                                    route_name: targetRouteName,
                                    route_no: expectedRouteNo,
                                    province: targetProvince,
                                    metadata: { route_paths: newPaths }
                                });
                                if (upErr) throw upErr;
                            }
                            if (app.route) app.route.cachedRoutes = null;
                        }
                        else if (reqType === 'create_route_info' || req.new_data?.request_type === 'create_route_info') {
                            const d = req.new_data;
                            const routeNoEl = document.getElementById(`req-c-route-no-${id}`);
                            const provEl = document.getElementById(`req-c-route-prov-${id}`);
                            const typeEl = document.getElementById(`req-c-route-type-${id}`);
                            const inactEl = document.getElementById(`req-c-route-inactive-${id}`);
                            const shortEl = document.getElementById(`req-c-route-short-${id}`);
                            const descEl = document.getElementById(`req-c-route-desc-${id}`);
                            const ticketEl = document.getElementById(`req-c-route-ticket-${id}`);
                            const headwayEl = document.getElementById(`req-c-route-headway-${id}`);
                            const wheelchairEl = document.getElementById(`req-c-route-wheelchair-${id}`);
                            const iconEl = document.getElementById(`req-c-route-icon-${id}`);

                            const vehicleType = typeEl ? typeEl.value : (d.metadata?.vehicle_type || 'bus');
                            const isCoach = vehicleType === 'coach';
                            const routeNo = routeNoEl ? routeNoEl.value.trim() : (d.route_no || (!isCoach && d.route_name.includes(' - ') ? d.route_name.split(' - ')[0].trim() : d.route_name));
                            const province = isCoach ? null : (provEl ? provEl.value.trim() : (d.province || (d.route_name.includes(' - ') ? d.route_name.split(' - ')[1].trim() : null)));
                            const isInactive = inactEl ? inactEl.checked : !!d.is_inactive;
                            const shortPath = isCoach ? null : (shortEl ? shortEl.value.trim() : (d.short_path || ''));
                            const desc = isCoach ? null : (descEl ? descEl.value.trim() : (d.description || ''));
                            const ticketPrice = isCoach ? '' : (ticketEl ? ticketEl.value.trim() : (d.metadata?.ticket_price || ''));
                            const headway = isCoach ? '' : (headwayEl ? headwayEl.value.trim() : (d.metadata?.headway || ''));
                            const wheelchairSupport = isCoach ? false : (wheelchairEl ? wheelchairEl.checked : !!d.metadata?.wheelchair_support);
                            const iconType = isCoach ? 'default' : (iconEl ? iconEl.value : (d.metadata?.icon_type || 'default'));

                            const routeName = (isCoach || !province) ? routeNo : `${routeNo} - ${province}`;

                            let metadata = {};
                            if (vehicleType) metadata.vehicle_type = vehicleType;
                            if (ticketPrice) metadata.ticket_price = ticketPrice;
                            if (headway) metadata.headway = headway;
                            if (wheelchairSupport) metadata.wheelchair_support = wheelchairSupport;
                            if (iconType !== 'default') {
                                if (routeNo.length <= 5) metadata.icon_type = iconType;
                            }

                            let metadataObj = Object.keys(metadata).length > 0 ? metadata : null;
                            
                            // Nếu tuyến đã tồn tại trước đó, bảo toàn route_paths nếu có
                            const { data: curExistingRoute } = await window.sb.from('route_info').select('metadata').eq('route_name', routeName).maybeSingle();
                            let existingMeta = curExistingRoute?.metadata || {};
                            if (typeof existingMeta === 'string') {
                                try { existingMeta = JSON.parse(existingMeta); } catch(e) { existingMeta = {}; }
                            }
                            const mergedMeta = { ...existingMeta, ...(metadataObj || {}) };
                            if (existingMeta.route_paths && !mergedMeta.route_paths) {
                                mergedMeta.route_paths = existingMeta.route_paths;
                            }
                            const finalMetadataObj = Object.keys(mergedMeta).length > 0 ? mergedMeta : null;

                            const { error: upsertErr } = await window.sb.from('route_info').upsert({
                                route_name: routeName,
                                route_no: routeNo,
                                province: province || null,
                                short_path: shortPath || null,
                                description: desc || null,
                                is_inactive: isInactive,
                                is_special: false,
                                metadata: finalMetadataObj
                            }, { onConflict: 'route_name' });
                            if (upsertErr) throw upsertErr;

                            // (Bỏ cập nhật ảnh/xe vá tuyến)

                            if (app.route) app.route.cachedRoutes = null;
                        }
                        else if (reqType === 'delete_route' || req.new_data?.request_type === 'delete_route') {
                            const d = req.new_data;
                            const deletingName = d.route_name;
                            const isDelCoach = d.metadata?.vehicle_type === 'coach';
                            const deletingNo = d.route_no || (!isDelCoach && deletingName.includes(' - ') ? deletingName.split(' - ')[0].trim() : deletingName);
                            const deletingProv = isDelCoach ? '' : (d.province || (deletingName.includes(' - ') ? deletingName.split(' - ').slice(1).join(' - ').trim() : ''));
                            const destRouteNo = (d.dest_route_no || 'Ngoài giờ hoạt động').trim();
                            const destRouteName = (d.dest_route_name || destRouteNo).trim();
                            const newBorrowed = destRouteName !== destRouteNo ? destRouteName : null;

                            const provMatch = deletingProv && app.utils.provinceData ? app.utils.provinceData.find(p => p.ten.toLowerCase() === deletingProv.toLowerCase()) : null;
                            const provPrefixes = provMatch ? (Array.isArray(provMatch.ky_hieu) ? provMatch.ky_hieu : String(provMatch.ky_hieu).split(',').map(s => s.trim())) : [];

                            // 1. Chuyển tất cả ảnh thuộc tuyến bị xóa sang tuyến đích (chỉ các ảnh thực sự thuộc tuyến và tỉnh này)
                            const { data: candPhotos } = await window.sb.from('photos')
                                .select('id, license_plate, route_no, borrowed_route')
                                .or(`route_no.eq."${deletingNo}",borrowed_route.eq."${deletingName}"`);

                            const isPhotoMatch = (p) => {
                                if (p.borrowed_route === deletingName) return true;
                                if (p.route_no === deletingNo && (!p.borrowed_route || p.borrowed_route === '')) {
                                    if (provMatch) {
                                        if (provPrefixes.some(pref => (p.license_plate || '').startsWith(pref))) return true;
                                        if (app.utils.getProvinceFromPlate && app.utils.getProvinceFromPlate(p.license_plate) === provMatch.ten) return true;
                                        return false;
                                    }
                                    return p.borrowed_route === deletingName || p.route_no === deletingName;
                                }
                                return false;
                            };

                            const targetPhotoIds = (candPhotos || []).filter(isPhotoMatch).map(p => p.id);
                            for (let i = 0; i < targetPhotoIds.length; i += 100) {
                                const chunk = targetPhotoIds.slice(i, i + 100);
                                await window.sb.from('photos').update({ route_no: destRouteNo, borrowed_route: newBorrowed }).in('id', chunk);
                            }

                            // 2. Chuyển tất cả lịch sử phương tiện (vehicle_history) sang tuyến đích (chỉ xe thuộc tỉnh này)
                            const { data: candHist } = await window.sb.from('vehicle_history')
                                .select('id, license_plate, route')
                                .or(`route.eq."${deletingNo}",route.eq."${deletingName}"`);

                            const isHistMatch = (h) => {
                                if (h.route === deletingName) return true;
                                if (h.route === deletingNo) {
                                    const vehiclePhotos = (candPhotos || []).filter(p => (p.license_plate || '').toUpperCase() === (h.license_plate || '').toUpperCase());
                                    const hasThisBorrowed = vehiclePhotos.some(p => p.borrowed_route === deletingName);
                                    if (hasThisBorrowed) return true;
                                    const hasOtherBorrowed = vehiclePhotos.some(p => p.borrowed_route && p.borrowed_route !== deletingName && p.route_no === deletingNo);
                                    if (hasOtherBorrowed) return false;

                                    if (provMatch) {
                                        if (provPrefixes.some(pref => (h.license_plate || '').startsWith(pref))) return true;
                                        if (app.utils.getProvinceFromPlate && app.utils.getProvinceFromPlate(h.license_plate) === provMatch.ten) return true;
                                        return false;
                                    }
                                    return h.route === deletingName;
                                }
                                return false;
                            };

                            const targetHistIds = (candHist || []).filter(isHistMatch).map(h => h.id);
                            for (let i = 0; i < targetHistIds.length; i += 100) {
                                const chunk = targetHistIds.slice(i, i + 100);
                                await window.sb.from('vehicle_history').update({ route: destRouteNo }).in('id', chunk);
                            }

                            // 3. Xóa hồ sơ tuyến khỏi bảng route_info
                            const { error: delErr } = await window.sb.from('route_info').delete().eq('route_name', deletingName);
                            if (delErr) throw delErr;

                            if (app.route) app.route.cachedRoutes = null;
                        }
                        else if (reqType === 'model_info' || req.new_data.request_type === 'update_model_info') {
                            const logo = document.getElementById(`req-mdl-logo-${id}`).value.trim();
                            const desc = document.getElementById(`req-mdl-desc-${id}`).value.trim();
                            const brandName = req.new_data.model_name.split(' ')[0];
                            if (!logo && !desc) {
                                const { error: delErr } = await window.sb.from('model_info').delete().eq('model_name', req.new_data.model_name);
                                if (delErr) throw delErr;
                            } else {
                                const { error: upsertErr } = await window.sb.from('model_info').upsert({
                                    model_name: req.new_data.model_name,
                                    logo_url: logo || null,
                                    description: desc || null
                                }, { onConflict: 'model_name' });
                                if (upsertErr) throw upsertErr;
                            }
                            if (logo) {
                                await window.sb.from('model_info')
                                    .update({ logo_url: logo })
                                    .ilike('model_name', `${brandName}%`);
                            }
                        }
                        else if (reqType === 'unmerge_vehicle' || req.new_data?.request_type === 'unmerge_vehicle') {
                            const d = req.new_data;
                            const currentPlate = req.license_plate;
                            const targetPlate = d.target_plate;
                            if (targetPlate && currentPlate) {
                                const { data: targetVeh } = await window.sb.from('vehicles').select('model, merged_into').eq('license_plate', targetPlate).maybeSingle();
                                if (!targetVeh) {
                                    const { data: srcVeh } = await window.sb.from('vehicles').select('model').eq('license_plate', currentPlate).maybeSingle();
                                    const { error: upVehErr } = await window.sb.from('vehicles').upsert({
                                        license_plate: targetPlate,
                                        model: srcVeh?.model || null,
                                        note: null,
                                        merged_into: null
                                    }, { onConflict: 'license_plate' });
                                    if (upVehErr) throw upVehErr;
                                } else if (targetVeh.merged_into) {
                                    await window.sb.from('vehicles').update({ merged_into: null }).eq('license_plate', targetPlate);
                                }

                                await window.sb.from('vehicle_history')
                                    .update({ license_plate: targetPlate })
                                    .eq('license_plate', currentPlate)
                                    .eq('plate', targetPlate);
                            }
                        }
                        else if (reqType === 'history' || reqType === 'update_history' || req.new_data?.request_type === 'update_history') {
                            let newItems = [];
                            let hasError = false;
                            if (reqType === 'history') {
                                for (let i = 0; i < historyCount; i++) {
                                    const rDate = document.getElementById(`req-h-date-${id}-${i}`).value;
                                    const parsedDate = app.utils.parseDDMMYYYYToDate(rDate);
                                    if (rDate && !parsedDate) {
                                        hasError = true;
                                    }
                                    let ed = parsedDate || null;
                                    if (ed && ed.length > 10) ed = ed.substring(0, 10);
                                    const rawHRoute = (document.getElementById(`req-h-route-${id}-${i}`)?.dataset?.routeName || document.getElementById(`req-h-route-${id}-${i}`).value || '').trim();
                                    const hPlate = document.getElementById(`req-h-plate-${id}-${i}`).value || req.license_plate || '';
                                    const hProv = (hPlate && app.utils && app.utils.getProvinceFromPlate) ? app.utils.getProvinceFromPlate(hPlate) : '';
                                    let normalizedHRoute = rawHRoute;
                                    if (rawHRoute.includes(' - ')) {
                                        const rProv = rawHRoute.split(' - ').slice(1).join(' - ').trim();
                                        if (hProv && rProv.toLowerCase() === hProv.toLowerCase()) {
                                            normalizedHRoute = rawHRoute.split(' - ')[0].trim();
                                        }
                                    }
                                    newItems.push({
                                        license_plate: req.license_plate,
                                        plate: document.getElementById(`req-h-plate-${id}-${i}`).value || null,
                                        operator: document.getElementById(`req-h-op-${id}-${i}`).value,
                                        route: normalizedHRoute,
                                        note: document.getElementById(`req-h-note-${id}-${i}`).value,
                                        effective_date: ed,
                                        display_order: i
                                    });
                                }
                            } else {
                                if (req.new_data.history_items) {
                                    newItems = req.new_data.history_items.map((item, index) => {
                                        let ed = item.effective_date || null;
                                        if (ed && ed.length > 10) ed = ed.substring(0, 10);
                                        return {
                                            license_plate: req.license_plate,
                                            plate: item.plate || null,
                                            operator: item.operator,
                                            route: item.route,
                                            note: item.note,
                                            effective_date: ed,
                                            display_order: index
                                        };
                                    });
                                }
                            }

                            // Chặn 2 tuyến trạng thái đặc biệt không được ghi vào lịch sử
                            const invalidHistoryRoutes = ['Ngoài giờ hoạt động', 'Chưa hoạt động'];
                            for (const item of newItems) {
                                if (invalidHistoryRoutes.includes((item.route || '').trim())) {
                                    return app.ui.showAlert(`Tuyến "${item.route}" không được phép ghi vào lịch sử xe. Vui lòng chỉnh sửa trước khi duyệt.`);
                                }
                            }

                            const currentPlate = req.license_plate;
                            // Tự động xóa mốc "Dừng hoạt động" nếu có mốc lịch sử khác sau ngày dừng hoạt động
                            newItems = app.vehicle.autoRemoveStoppedAfterNewer(newItems);
                            const targetPlate = (newItems.length > 0 && newItems[newItems.length - 1].plate && newItems[newItems.length - 1].plate.trim())
                                ? newItems[newItems.length - 1].plate.trim()
                                : currentPlate;
                            newItems = newItems.map(item => ({
                                ...item,
                                plate: (item.plate && item.plate.trim()) ? item.plate.trim() : (item.license_plate || currentPlate || targetPlate || null),
                                license_plate: targetPlate
                            }));
                            const allOldPlates = [...new Set([currentPlate, ...newItems.map(p => p.plate)].filter(p => p && p !== targetPlate))];
                            if (hasError) {
                                return app.ui.showAlert("Có lỗi ở mốc thời gian lịch sử! Vui lòng kiểm tra và nhập đúng định dạng DD/MM/YYYY.");
                            }
                            const { data: targetVeh } = await window.sb.from('vehicles').select('license_plate, merged_into').eq('license_plate', targetPlate).maybeSingle();
                            if (!targetVeh) {
                                const { data: srcVeh } = await window.sb.from('vehicles').select('model, note').eq('license_plate', currentPlate).maybeSingle();
                                const { error: upVehErr } = await window.sb.from('vehicles').upsert({
                                    license_plate: targetPlate,
                                    model: srcVeh?.model || null,
                                    note: srcVeh?.note || null,
                                    merged_into: null
                                }, { onConflict: 'license_plate' });
                                if (upVehErr) throw upVehErr;
                            } else if (targetVeh.merged_into) {
                                await window.sb.from('vehicles').update({ merged_into: null }).eq('license_plate', targetPlate);
                            }
                            const { data: unmergeCandidates } = await window.sb.from('vehicles').select('license_plate').in('merged_into', [...new Set([currentPlate, targetPlate])]);
                            if (unmergeCandidates) {
                                for (const v of unmergeCandidates) {
                                    if (v.license_plate !== targetPlate && !allOldPlates.includes(v.license_plate)) {
                                        await window.sb.from('vehicles').update({ merged_into: null }).eq('license_plate', v.license_plate);
                                    }
                                }
                            }
                            if (allOldPlates.length > 0) {
                                const { data: existingOldVehicles } = await window.sb.from('vehicles').select('license_plate, merged_into').in('license_plate', allOldPlates);
                                if (existingOldVehicles && existingOldVehicles.length > 0) {
                                    for (const v of existingOldVehicles) {
                                        if (v.merged_into !== targetPlate) {
                                            await window.sb.from('vehicles').update({ merged_into: targetPlate }).eq('license_plate', v.license_plate);
                                        }
                                    }
                                }
                            }
                            const { error: delErr } = await window.sb.from('vehicle_history').delete().in('license_plate', [...new Set([currentPlate, targetPlate])]);
                            if (delErr) throw delErr;
                            if (newItems.length > 0) {
                                const { error: insErr } = await window.sb.from('vehicle_history').insert(newItems);
                                if (insErr) throw insErr;
                            }
                        }
                        else {
                            // Yêu cầu khác: Tự động hoàn thành phê duyệt
                        }
                        await window.sb.from('edit_requests').update({ status: 'approved' }).eq('id', id);
                        app.admin.logAction('approve_edit_req', id, { req_type: reqType, plate: req.license_plate });
                        if (document.activeElement) document.activeElement.blur();
                        app.admin.loadTab('requests', false, true);
                    } catch (err) { app.ui.showAlert("Lỗi: " + err.message); } finally { btn.innerText = "DUYỆT"; btn.disabled = false; btn.classList.remove('btn-loading'); }
                },
                directDeleteInput: async (btn) => {
                    if (app.isRealtimeConnected === false) {
                        return app.ui.showAlert("Mất kết nối Realtime với máy chủ! Đã tạm khóa chức năng xóa để tránh lệch dữ liệu.");
                    }
                    if (app.role !== 'manager') return app.ui.showAlert("Chỉ Quản lý mới có quyền sử dụng tính năng này!");
                    const input = document.getElementById('adm-direct-delete-id').value.trim();
                    const reason = document.getElementById('adm-direct-delete-reason').value.trim();
                    if (!input || !reason) return app.ui.showAlert("Vui lòng nhập đủ ID (hoặc Link) ảnh và Lý do xóa!");
                    let photoId = input;
                    if (input.includes('/photo/')) {
                        try { photoId = input.split('/photo/')[1].split('?')[0].split('/')[0]; }
                        catch (e) { return app.ui.showAlert("Link không hợp lệ!"); }
                    }
                    const originalText = btn.innerText;
                    btn.innerText = "Đang xóa..."; btn.disabled = true;
                    try {
                        const res = await app.utils.authFetch('/api/admin/action', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({
                                action: 'deny',
                                photoId: photoId,
                                reason: reason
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
                        app.toast.show('success', 'Thành công', 'Đã xóa ảnh thành công (đã chuyển về Sandbox và xóa khỏi CDN)!');
                        document.getElementById('adm-direct-delete-id').value = '';
                        document.getElementById('adm-direct-delete-reason').value = '';
                        if (document.activeElement) document.activeElement.blur();
                        if (app.admin.loadTab) app.admin.loadTab('denied', false, true);
                    } catch (e) { app.ui.showAlert("Lỗi: " + e.message); }
                    finally { btn.innerText = originalText; btn.disabled = false; }
                },
                approveDeleteReq: async (reqId, photoId, btn, ...rest) => {
                    if (rest.length >= 2 && (rest[1] instanceof HTMLElement || typeof rest[1] === 'object')) {
                        btn = rest[1];
                    } else if (typeof photoId === 'object' && photoId instanceof HTMLElement) {
                        btn = photoId;
                        photoId = null;
                    }

                    if (app.isRealtimeConnected === false) {
                        return app.ui.showAlert("Mất kết nối Realtime với máy chủ! Đã tạm khóa chức năng duyệt xóa để tránh lệch dữ liệu.");
                    }
                    if (app.role !== 'manager') {
                        return app.ui.showAlert("Chỉ Quản lý mới có quyền duyệt lệnh xóa ảnh khỏi hệ thống!");
                    }

                    const targetBtn = (btn && btn instanceof HTMLElement) ? btn : (window.event?.currentTarget instanceof HTMLElement ? window.event.currentTarget : null);
                    if (targetBtn) {
                        targetBtn.innerText = "Đang xử lý...";
                        targetBtn.disabled = true;
                        targetBtn.classList.add('btn-loading');
                    }

                    try {
                        if (!photoId || photoId === 'undefined') {
                            const { data: reqData, error: reqErr } = await window.sb.from('edit_requests').select('new_data').eq('id', reqId).single();
                            if (reqErr) throw reqErr;
                            photoId = reqData?.new_data?.photo_id;
                        }
                        if (!photoId) {
                            throw new Error("Không tìm thấy thông tin ID ảnh cần xóa trong yêu cầu.");
                        }

                        const { data: photo } = await window.sb.from('photos').select('license_plate, url').eq('id', photoId).maybeSingle();
                        const plate = photo ? photo.license_plate : 'đã chọn';
                        const imgUrl = photo ? photo.url : null;
                        if (imgUrl || photoId) {
                            const { data: { session } } = await window.sb.auth.getSession();
                            await fetch('/api/delete-image', {
                                method: 'POST',
                                headers: {
                                    'Content-Type': 'application/json',
                                    'Authorization': `Bearer ${session?.access_token}`
                                },
                                body: JSON.stringify({ imageUrl: imgUrl, photoId: photoId })
                            });
                        }
                        const { error: delError } = await window.sb.from('photos').delete().eq('id', photoId);
                        if (delError) throw delError;
                        await app.vehicle.cleanupVehicle(plate);
                        await window.sb.from('edit_requests').update({ status: 'approved' }).eq('id', reqId);
                        app.toast.show('success', 'Thành công', 'Đã duyệt yêu cầu và xóa ảnh vĩnh viễn thành công!');
                        app.admin.logAction('approve_delete_req', photoId, { plate: plate });
                        if (document.activeElement) document.activeElement.blur();
                        if (app.admin.refreshCounts) app.admin.refreshCounts();
                        app.admin.loadTab('delete', false, true);
                    } catch (err) {
                        app.ui.showAlert("Lỗi khi duyệt xóa: " + err.message);
                        if (targetBtn) {
                            targetBtn.innerText = "DUYỆT XÓA";
                            targetBtn.disabled = false;
                            targetBtn.classList.remove('btn-loading');
                        }
                    }
                },
                denyReq: async (reqId, btn) => {
                    if (app.isRealtimeConnected === false) {
                        return app.ui.showAlert("Mất kết nối Realtime với máy chủ! Đã tạm khóa chức năng từ chối yêu cầu để tránh lệch dữ liệu.");
                    }
                    app.ui.showPrompt("Nhập lý do từ chối yêu cầu này (Bắt buộc):", "", async (reason) => {
                        const cleanReason = (reason || '').trim();
                        if (!cleanReason) {
                            app.ui.showAlert("Vui lòng nhập lý do từ chối, không được để trống!");
                            return;
                        }
                        btn.innerText = "Đang xử lý..."; btn.disabled = true; btn.classList.add('btn-loading');
                        try {
                            const { data: req, error: reqErr } = await window.sb.from('edit_requests').select('id, requester_id, license_plate, new_data').eq('id', reqId).single();
                            if (reqErr) throw reqErr;
                            const currentNewData = (req && req.new_data && typeof req.new_data === 'object') ? req.new_data : {};
                            const updatedNewData = {
                                ...currentNewData,
                                admin_note: cleanReason
                            };
                            const { error: updErr } = await window.sb.from('edit_requests').update({
                                status: 'denied',
                                new_data: updatedNewData
                            }).eq('id', reqId);
                            if (updErr) throw updErr;

                            let actionName = req?.new_data?.request_type === 'delete_photo' ? 'xóa ảnh' : 'chỉnh sửa';
                            app.toast.show('success', 'Thành công', `Đã từ chối yêu cầu ${actionName}!`);
                            app.admin.logAction('deny_edit_req', reqId, { req_type: req?.new_data?.request_type, plate: req?.license_plate, reason: cleanReason });
                            if (document.activeElement) document.activeElement.blur();
                            if (req?.new_data?.request_type === 'delete_photo') app.admin.loadTab('delete', false, true);
                            else app.admin.loadTab('requests', false, true);
                        } catch (err) {
                            app.ui.showAlert("Lỗi: " + err.message);
                            btn.innerText = "TỪ CHỐI"; btn.disabled = false; btn.classList.remove('btn-loading');
                        }
                    }, { allowEmpty: false, title: "Từ chối yêu cầu" });
                }
            },

    achievement: {
                open: async () => {
                    const modal = document.getElementById('achievement-modal');
                    const content = document.getElementById('achievement-content');
                    const dotsWhite = '<span class="tracker-dots tracker-dots-sm text-white/75" aria-hidden="true"><span></span><span></span><span></span></span>';

                    const resetBanner = (key) => {
                        const betaEl = document.getElementById(`my-top-${key}-beta`);
                        const imgEl = document.getElementById(`my-top-${key}-img`);
                        const phEl = document.getElementById(`my-top-${key}-placeholder`);
                        if (betaEl) betaEl.innerHTML = dotsWhite;
                        if (imgEl) {
                            imgEl.onload = null;
                            imgEl.onerror = null;
                            imgEl.classList.add('opacity-0');
                            imgEl.classList.remove('opacity-100');
                            imgEl.removeAttribute('src');
                        }
                        if (phEl) {
                            phEl.classList.remove('hidden');
                            phEl.classList.add('animate-pulse');
                        }
                    };

                    const setBanner = (key, labelText, photoUrl) => {
                        const betaEl = document.getElementById(`my-top-${key}-beta`);
                        const imgEl = document.getElementById(`my-top-${key}-img`);
                        const phEl = document.getElementById(`my-top-${key}-placeholder`);
                        if (betaEl) betaEl.innerText = labelText;
                        if (imgEl && phEl) {
                            if (photoUrl && /^https?:\/\//i.test(photoUrl)) {
                                const reveal = () => {
                                    imgEl.classList.remove('opacity-0');
                                    imgEl.classList.add('opacity-100');
                                    phEl.classList.remove('animate-pulse');
                                    phEl.classList.add('hidden');
                                };
                                imgEl.onload = reveal;
                                imgEl.onerror = () => {
                                    imgEl.classList.add('opacity-0');
                                    imgEl.classList.remove('opacity-100');
                                    phEl.classList.remove('animate-pulse');
                                    phEl.classList.remove('hidden');
                                };
                                imgEl.src = app.utils.getProxiedUrl(photoUrl, `top-${key}.jpg`, 'thumb');
                                if (imgEl.complete && imgEl.naturalWidth > 0) reveal();
                            } else {
                                imgEl.classList.add('opacity-0');
                                imgEl.classList.remove('opacity-100');
                                phEl.classList.remove('animate-pulse');
                                phEl.classList.remove('hidden');
                            }
                        }
                    };

                    resetBanner('route');
                    resetBanner('plate');
                    resetBanner('model');

                    modal.classList.remove('hidden');
                    app.ui.lockScroll();
                    setTimeout(() => {
                        content.classList.remove('opacity-0', 'scale-95');
                        content.classList.add('opacity-100', 'scale-100');
                    }, 10);
                    try {
                        const { data: photos, error } = await window.sb.from('photos')
                            .select('url, route_no, license_plate, created_at, vehicles(model)')
                            .eq('uploader_id', app.currentProfileId || app.user.id)
                            .eq('status', 'approved')
                            .order('created_at', { ascending: false });
                        if (error) throw error;
                        const routeFreq = {}; const plateFreq = {}; const modelFreq = {};
                        const routePhoto = {}; const platePhoto = {}; const modelPhoto = {};
                        (photos || []).forEach(p => {
                            const r = p.route_no;
                            const pl = p.license_plate;
                            const m = p.vehicles ? p.vehicles.model : null;
                            const validUrl = (p.url && /^https?:\/\//i.test(p.url)) ? p.url : null;
                            if (r && r !== '---' && r !== 'N/A') {
                                routeFreq[r] = (routeFreq[r] || 0) + 1;
                                if (!routePhoto[r] && validUrl) routePhoto[r] = validUrl;
                            }
                            if (pl) {
                                plateFreq[pl] = (plateFreq[pl] || 0) + 1;
                                if (!platePhoto[pl] && validUrl) platePhoto[pl] = validUrl;
                            }
                            if (m && m !== '---' && m !== 'N/A') {
                                modelFreq[m] = (modelFreq[m] || 0) + 1;
                                if (!modelPhoto[m] && validUrl) modelPhoto[m] = validUrl;
                            }
                        });
                        const getTop = (obj) => {
                            const entries = Object.entries(obj);
                            if (entries.length === 0) return '---';
                            return entries.sort((a, b) => b[1] - a[1])[0][0];
                        };
                        const topRoute = getTop(routeFreq);
                        const topPlateRaw = getTop(plateFreq);
                        const topPlateDisplay = topPlateRaw !== '---' ? app.utils.displayPlate(topPlateRaw) : '---';
                        const topModel = getTop(modelFreq);

                        setBanner('route', topRoute, topRoute !== '---' ? routePhoto[topRoute] : null);
                        setBanner('plate', topPlateDisplay, topPlateRaw !== '---' ? platePhoto[topPlateRaw] : null);
                        setBanner('model', topModel, topModel !== '---' ? modelPhoto[topModel] : null);
                    } catch (e) {
                        console.error("Lỗi tải Thống kê chi tiết:", e);
                        setBanner('route', 'Lỗi dữ liệu', null);
                        setBanner('plate', 'Lỗi dữ liệu', null);
                        setBanner('model', 'Lỗi dữ liệu', null);
                    }
                },
                close: () => {
                    const modal = document.getElementById('achievement-modal');
                    const content = document.getElementById('achievement-content');
                    content.classList.remove('opacity-100', 'scale-100');
                    content.classList.add('opacity-0', 'scale-95');
                    setTimeout(() => {
                        modal.classList.add('hidden');
                        app.ui.unlockScroll();
                    }, 200);
                }
            }
});




