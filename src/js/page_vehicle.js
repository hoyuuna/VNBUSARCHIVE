Object.assign(window.app, {
    vehicle: {
                currentHistoryData: [],
                tempHistory:[],
                currentHistoryPrefix: '',
                VEHICLE_PAGE_SIZE: 12,
                currentPage: 1,
                totalPages: 1,
                totalCount: 0,
                fetchVehiclePhotosPage: async (page) => {
                    const grid = document.getElementById('vehicle-photo-grid');
                    app.vehicle.currentPage = page;
                    const size = app.vehicle.VEHICLE_PAGE_SIZE || 12;
                    const fromRow = (page - 1) * size;
                    const toRow = fromRow + size - 1;
                    if (grid) {
                        grid.style.opacity = '0.5';
                        grid.style.pointerEvents = 'none';
                    }
                    try {
                        const photos = (app.vehiclePhotosCache || []).slice(fromRow, toRow + 1);
                        if (photos && photos.length > 0) {
                            if (grid) grid.innerHTML = photos.map(p => app.views.renderPhotoCard(p)).join('');
                        } else {
                            if (grid) grid.innerHTML = '<div class="col-span-full text-center py-10 text-muted-foreground">Không tìm thấy ảnh nào.</div>';
                        }
                    } catch (err) {
                        console.error("Lỗi tải trang ảnh xe:", err);
                    } finally {
                        if (grid) {
                            grid.style.opacity = '1';
                            grid.style.pointerEvents = 'auto';
                        }
                    }
                    app.vehicle.renderVehiclePagination();
                },
                renderVehiclePagination: () => {
                    const btnContainer = document.getElementById('vehicle-load-more-container');
                    if (btnContainer) {
                        btnContainer.innerHTML = '';
                        if (app.vehicle.totalPages > 1) {
                            btnContainer.classList.remove('hidden');
                            app.utils.renderPagination('vehicle-load-more-container', app.vehicle.currentPage, app.vehicle.totalPages, (newPage) => {
                                const grid = document.getElementById('vehicle-photo-grid');
                                if (grid) {
                                    const offset = 80; 
                                    const elementPosition = grid.getBoundingClientRect().top;
                                    const offsetPosition = elementPosition + window.pageYOffset - offset;
                                    window.scrollTo({ top: offsetPosition, behavior: "smooth" });
                                }
                                app.vehicle.fetchVehiclePhotosPage(newPage);
                            });
                        } else {
                            btnContainer.classList.add('hidden');
                        }
                    }
                },
                cleanupVehicle: async (plate) => {
                    if (!plate) return;
                    try {
                        const { data: approvedPhotos, error } = await window.sb.from('photos').select('route_no, operator, taken_at').eq('license_plate', plate).eq('status', 'approved');
                        if (error) return;

                        const { data: history } = await window.sb.from('vehicle_history').select('*').eq('license_plate', plate);
                        if (!history || history.length === 0) return;

                        const normalizeText = (str) => {
                            if (!str) return '';
                            return String(str).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/đ/g, 'd').trim();
                        };
                        const isStopped = (str) => {
                            if (!str) return false;
                            const s = normalizeText(str);
                            const stoppedKeywords = [
                                'dung hoat dong', 'ngung hoat dong', 'thanh ly', 'thu hoi',
                                'tam dung', 'nghi chay', 'khong con hoat dong', 'da thanh ly',
                                'da ban', 'xoa so', 'luu kho', 'nam bai', 'dap chieu'
                            ];
                            return stoppedKeywords.some(kw => s.includes(kw));
                        };
                        const isSpecialRoute = (r) => {
                            if (!r) return false;
                            const s = normalizeText(r);
                            const specialList = [
                                'ngoai gio hoat dong', 'chua hoat dong', 'xe hop dong / dua don',
                                'hop dong / dua don', 'xe hop dong', 'hop dong', 'dua don',
                                'du phong', 'chua ro'
                            ];
                            return specialList.some(item => s === item || s.includes(item));
                        };
                        const isProtectedMilestone = (h) => {
                            if (!h) return false;
                            if (isStopped(h.route) || isStopped(h.operator) || isStopped(h.note)) return true;
                            if (isSpecialRoute(h.route)) return true;
                            return false;
                        };
                        const isSameRoute = (r1, r2) => {
                            const s1 = (r1 || '').trim().toLowerCase();
                            const s2 = (r2 || '').trim().toLowerCase();
                            if (!s1 || !s2) return s1 === s2;
                            if (s1 === s2) return true;
                            const p1 = s1.includes(' - ') ? s1.split(' - ').slice(1).join(' - ').trim() : '';
                            const p2 = s2.includes(' - ') ? s2.split(' - ').slice(1).join(' - ').trim() : '';
                            if (p1 && p2 && p1 !== p2) return false;
                            return s1.split(' - ')[0].trim() === s2.split(' - ')[0].trim();
                        };

                        // Không tự ý xóa mốc lịch sử khi chưa có ảnh tương ứng

                        // Gộp các mốc lịch sử liền kề có cùng số tuyến
                        let { data: freshHistory } = await window.sb.from('vehicle_history')
                            .select('*').eq('license_plate', plate).order('effective_date', { ascending: true });
                        if (freshHistory && freshHistory.length > 1) {
                            for (let i = 1; i < freshHistory.length; i++) {
                                const prev = freshHistory[i - 1];
                                const curr = freshHistory[i];
                                if (isSameRoute(curr.route, prev.route)) {
                                    if (isProtectedMilestone(curr) || isProtectedMilestone(prev)) {
                                        if ((curr.note || '') !== (prev.note || '')) continue;
                                    }
                                    await window.sb.from('vehicle_history').delete().eq('id', curr.id);
                                    freshHistory.splice(i, 1);
                                    i--;
                                }
                            }
                        }
                    } catch (e) {
                        console.error("Lỗi dọn dẹp lịch sử xe:", e);
                    }
                },
                toggleEditHistory: (prefix = '') => {
                    if(!app.user) return app.auth.check();
                    app.vehicle.currentHistoryPrefix = prefix;
                    const ui = document.getElementById(prefix + 'history-edit-ui');
                    const tableContainer = document.getElementById(prefix + 'history-table-container');
                    const btnContainer = document.getElementById(prefix + 'btn-edit-history-container');
                    if(ui.classList.contains('hidden')) {
                        ui.classList.remove('hidden');
                        if (tableContainer) tableContainer.classList.add('hidden');
                        if (btnContainer) btnContainer.classList.add('hidden');
                        app.vehicle.tempHistory = JSON.parse(JSON.stringify(app.vehicle.currentHistoryData));
                        
                        if(document.getElementById(prefix + 'hist-new-date')) document.getElementById(prefix + 'hist-new-date').value = '';
                        if(document.getElementById(prefix + 'hist-new-op')) document.getElementById(prefix + 'hist-new-op').value = '';
                        if(document.getElementById(prefix + 'hist-new-route')) document.getElementById(prefix + 'hist-new-route').value = '';
                        if(document.getElementById(prefix + 'hist-new-plate')) document.getElementById(prefix + 'hist-new-plate').value = '';
                        if(document.getElementById(prefix + 'hist-new-note')) document.getElementById(prefix + 'hist-new-note').value = '';

                        app.vehicle.renderEditList(prefix);
                        const btnSaveHist = document.getElementById(prefix ? 'btn-save-veh-history' : 'btn-save-history');
                        if (btnSaveHist) {
                            btnSaveHist.innerText = "Lưu thông tin";
                        }
                    } else {
                        ui.classList.add('hidden');
                        if (tableContainer) tableContainer.classList.remove('hidden');
                        if (btnContainer) btnContainer.classList.remove('hidden');
                        app.vehicle.tempHistory =[];
                        document.getElementById(prefix + 'sortable-history').innerHTML = '';
                    }
                },
                sortTempHistory: () => {
                    app.vehicle.tempHistory.sort((a, b) => {
                        const dateA = a.effective_date ? new Date(a.effective_date).getTime() : 0;
                        const dateB = b.effective_date ? new Date(b.effective_date).getTime() : 0;
                        return dateA - dateB;
                    });
                },
                autoRemoveStoppedAfterNewer: (items) => {
                    const sorted = [...items].sort((a, b) => {
                        const dateA = a.effective_date ? new Date(a.effective_date).getTime() : 0;
                        const dateB = b.effective_date ? new Date(b.effective_date).getTime() : 0;
                        return dateA - dateB;
                    });
                    const isStopped = (str) => {
                        if (!str) return false;
                        const s = String(str).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/đ/g, 'd').trim();
                        return s.includes('dung hoat dong') || s.includes('ngung hoat dong') || s.includes('thanh ly') || s.includes('thu hoi');
                    };
                    const toRemove = new Set();
                    for (let i = 0; i < sorted.length; i++) {
                        const h = sorted[i];
                        if (isStopped(h.route) || isStopped(h.operator) || isStopped(h.note)) {
                            const stopDate = h.effective_date ? new Date(h.effective_date).getTime() : 0;
                            if (!stopDate) continue;
                            for (let j = i + 1; j < sorted.length; j++) {
                                const later = sorted[j];
                                const laterDate = later.effective_date ? new Date(later.effective_date).getTime() : 0;
                                if (!isStopped(later.route) && laterDate >= stopDate) {
                                    toRemove.add(h);
                                    break;
                                }
                            }
                        }
                    }
                    return items.filter(h => !toRemove.has(h));
                },
                renderEditList: (prefix = app.vehicle.currentHistoryPrefix) => {
                    const container = document.getElementById(prefix + 'sortable-history');
                    container.innerHTML = '';
                    app.vehicle.tempHistory.forEach((h, index) => {
                        const isStopped = (h.route || '').trim() === 'Dừng hoạt động';
                        if (isStopped) h.operator = 'N/A';
                        const div = document.createElement('div');
                        div.className = "flex flex-col gap-2 bg-card p-3 border border-border rounded-md text-xs mb-2";
                        div.innerHTML = `
                            <div class="flex flex-col sm:flex-row gap-2 items-stretch sm:items-center">
                                <div class="flex flex-col sm:flex-1 min-w-0">
                                    <span class="sm:hidden font-bold text-muted-foreground mb-1">Biển số</span>
                                    <input type="text" value="${app.utils.escapeAttr(h.plate || h.license_plate || app.currentPlate || '')}" placeholder="Biển số" oninput="app.utils.formatPlateInput(this)" onchange="app.vehicle.updateHistoryItem(${index}, 'plate', this.value, '${prefix}')" class="hist-input">
                                </div>
                                <div class="flex flex-col sm:flex-1 min-w-0">
                                    <span class="sm:hidden font-bold text-muted-foreground mb-1">Ngày áp dụng</span>
                                    <input type="text" placeholder="DD/MM/YYYY" maxlength="10" oninput="app.utils.formatDateInput(this)" value="${app.utils.escapeAttr(app.utils.formatDateToDDMMYYYY(h.effective_date) || '')}" onchange="app.vehicle.updateHistoryItem(${index}, 'effective_date', this.value, '${prefix}')" class="hist-input text-center font-mono w-28">
                                </div>
                                <div id="${prefix}hist-op-wrapper-${index}" class="flex flex-col sm:flex-1 min-w-0 ${isStopped ? 'hidden' : ''}">
                                      <span class="sm:hidden font-bold text-muted-foreground mb-1">Đơn vị</span>
                                      <div class="relative w-full h-full">
                                          <input id="${prefix}hist-op-input-${index}" type="text" value="${app.utils.escapeAttr(h.operator)}" placeholder="Đơn vị" autocomplete="off" oninput="app.utils.formatNoPunctuation(this); app.utils.triggerSuggestion('${prefix}hist-op-input-${index}', '${prefix}hist-sug-op-${index}', this.value, 'operator')" onchange="app.vehicle.updateHistoryItem(${index}, 'operator', this.value, '${prefix}')" class="hist-input w-full ${isStopped ? 'bg-muted cursor-not-allowed opacity-60' : ''}" ${isStopped ? 'disabled' : ''}>
                                          <div id="${prefix}hist-sug-op-${index}" class="suggestion-box"></div>
                                      </div>
                                  </div>
                                  <div class="flex flex-col sm:flex-1 min-w-0">
                                      <span class="sm:hidden font-bold text-muted-foreground mb-1">Tuyến</span>
                                      <input type="text" id="${prefix}hist-route-${index}" value="${app.utils.escapeAttr((() => { const raw = String(h.route || '').trim(); if (!raw.includes(' - ')) return raw; const suf = raw.split(' - ').slice(1).join(' - ').trim(); const pList = (app.utils && Array.isArray(app.utils.PROVINCE_LIST)) ? app.utils.PROVINCE_LIST : []; return (pList.length === 0 || pList.some(p => p.toLowerCase() === suf.toLowerCase())) ? raw.split(' - ')[0].trim() : raw; })())}" data-route-name="${app.utils.escapeAttr(h.route || '')}" readonly placeholder="Chọn tuyến" onfocus="this.blur()" class="hist-input cursor-pointer bg-card select-none caret-transparent" onclick="this.blur(); app.route.openSelector({ targetInputId: '${prefix}hist-route-${index}', isHistory: true, selectedRoute: this.dataset.routeName || this.value, onSelect: (r) => { const itemPlate = app.vehicle.tempHistory[${index}]?.plate || app.currentPlate || ''; const vehProv = itemPlate ? app.utils.getProvinceFromPlate(itemPlate) : ''; const routeProv = r.route_name && r.route_name.includes(' - ') ? r.route_name.split(' - ').slice(1).join(' - ').trim() : ''; const routeVal = (routeProv && vehProv && routeProv.toLowerCase() !== vehProv.toLowerCase()) ? r.route_name : r.route_no; app.vehicle.updateHistoryItem(${index}, 'route', routeVal, '${prefix}'); const targetEl = document.getElementById('${prefix}hist-route-${index}'); if (targetEl) { targetEl.value = r.route_no; targetEl.dataset.routeName = routeVal; } app.utils.checkRouteStatus(r.route_no, '${prefix}hist-op-input-${index}', '${prefix}hist-op-wrapper-${index}'); } })">
                                  </div>
                            </div>
                            <div class="flex flex-col sm:flex-row gap-2 items-start mt-1">
                                <div class="flex flex-col flex-1 min-w-0 w-full">
                                    <span class="sm:hidden font-bold text-muted-foreground mb-1">Ghi chú</span>
                                    <textarea placeholder="Ghi chú" oninput="this.style.height = 'auto'; this.style.height = (this.scrollHeight + (this.offsetHeight - this.clientHeight)) + 'px'" onchange="app.vehicle.updateHistoryItem(${index}, 'note', this.value, '${prefix}')" class="hist-input resize-y min-h-[50px] p-2 overflow-hidden w-full">${app.utils.escapeHtml(h.note || '')}</textarea>
                                </div>
                                <div class="flex justify-end gap-2 mt-2 sm:mt-0 w-full sm:w-auto h-full">
                                    ${ (h.plate && h.plate !== app.currentPlate) ? 
                                    `<button type="button" onclick="app.vehicle.requestSplit('${app.currentPlate}', '${app.utils.cleanText(h.plate)}')" class="text-foreground hover:text-white hover:bg-black border border-border rounded-md px-3 py-2 font-bold transition min-h-[42px] whitespace-nowrap" title="Tách xe này ra khỏi lịch sử"><i class="fa-solid fa-scissors"></i></button>` : '' }
                                    <button type="button" onclick="app.vehicle.duplicateHistoryItem(${index}, '${prefix}')" class="text-foreground hover:text-white hover:bg-black border border-border rounded-md px-3 py-2 font-bold transition min-h-[42px]" title="Nhân bản"><i class="fa-solid fa-copy"></i></button>
                                    <button type="button" onclick="app.vehicle.removeHistoryItem(${index}, '${prefix}')" class="text-foreground hover:text-white hover:bg-black border border-border rounded-md px-3 py-2 font-bold transition min-h-[42px]" title="Xóa"><i class="fa-solid fa-trash"></i></button>
                                </div>
                            </div>
                        `;
                        container.appendChild(div);
                    });
                    setTimeout(() => {
                        container.querySelectorAll('textarea.resize-y').forEach(ta => {
                            ta.style.height = 'auto';
                            ta.style.height = (ta.scrollHeight + (ta.offsetHeight - ta.clientHeight)) + 'px';
                        });
                    }, 150);
                    if (app.vehicle.tempHistory.length > 0) {
                        const latest = app.vehicle.tempHistory[app.vehicle.tempHistory.length - 1];
                        const opInput = document.getElementById(prefix + 'hist-new-op');
                        const routeInput = document.getElementById(prefix + 'hist-new-route');
                        const plateInput = document.getElementById(prefix + 'hist-new-plate');
                        if (opInput && !opInput.value) opInput.value = latest.operator || '';
                        if (routeInput && !routeInput.value) routeInput.value = latest.route || '';
                        if (plateInput && !plateInput.value) plateInput.value = latest.plate || app.currentPlate || '';
                        if (routeInput) app.utils.checkRouteStatus(routeInput.value, prefix + 'hist-new-op', prefix + 'hist-new-op-wrapper');
                    }
                },
                updateHistoryItem: (index, field, value, prefix) => {
                    if (!Array.isArray(app.vehicle.tempHistory) || !app.vehicle.tempHistory[index]) return;
                    if (field === 'effective_date') {
                        const parsed = app.utils.parseDDMMYYYYToDate(value);
                        if (!parsed && value.trim() !== '') {
                            app.ui.showAlert("Ngày không hợp lệ! Vui lòng nhập đúng định dạng DD/MM/YYYY (ví dụ: 15/08/2023).");
                            return app.vehicle.renderEditList(prefix);
                        }
                        app.vehicle.tempHistory[index][field] = parsed || '';
                    } else {
                        app.vehicle.tempHistory[index][field] = value;
                    }
                },
                duplicateHistoryItem: (index, prefix) => {
                    if (!Array.isArray(app.vehicle.tempHistory) || !app.vehicle.tempHistory[index]) return;
                    const item = app.vehicle.tempHistory[index];
                    app.vehicle.tempHistory.push({ ...item });
                    app.vehicle.renderEditList(prefix);
                },
                addHistoryItem: (prefix = '') => {
                    const rawDate = document.getElementById(prefix + 'hist-new-date').value;
                    const dateVal = app.utils.parseDDMMYYYYToDate(rawDate);
                    const op = document.getElementById(prefix + 'hist-new-op').value;
                    const routeInput = document.getElementById(prefix + 'hist-new-route');
                    let route = (routeInput?.dataset.routeName || routeInput?.value || '').trim();
                    const note = document.getElementById(prefix + 'hist-new-note') ? document.getElementById(prefix + 'hist-new-note').value : '';
                    const plate = (document.getElementById(prefix + 'hist-new-plate') ? document.getElementById(prefix + 'hist-new-plate').value.trim() : '') || app.currentPlate || '';
                    if(!rawDate || !op) return app.ui.showAlert("Vui lòng nhập Ngày áp dụng và Đơn vị vận hành!");
                    if(!dateVal) return app.ui.showAlert("Ngày không hợp lệ! Vui lòng nhập đúng định dạng DD/MM/YYYY.");
                    
                    const invalidHistoryRoutes = ['Ngoài giờ hoạt động', 'Chưa hoạt động'];
                    if (invalidHistoryRoutes.includes(route)) {
                        return app.ui.showAlert(`Tuyến "${route}" không được phép ghi vào lịch sử xe. Chỉ có tuyến "Dừng hoạt động" được phép ghi vào lịch sử.`);
                    }

                    const vehProv = plate ? app.utils.getProvinceFromPlate(plate) : '';
                    const routeProv = route.includes(' - ') ? route.split(' - ').slice(1).join(' - ').trim() : '';
                    if (routeProv && vehProv && routeProv.toLowerCase() === vehProv.toLowerCase()) {
                        route = route.split(' - ')[0].trim();
                    }

                    app.vehicle.tempHistory.push({
                        license_plate: app.currentPlate,
                        plate: plate || app.currentPlate || null,
                        effective_date: dateVal,
                        operator: op,
                        route: route,
                        note: note
                    });
                    document.getElementById(prefix + 'hist-new-date').value = '';
                    if(document.getElementById(prefix + 'hist-new-plate')) document.getElementById(prefix + 'hist-new-plate').value = '';
                    if(document.getElementById(prefix + 'hist-new-note')) document.getElementById(prefix + 'hist-new-note').value = '';
                    if(document.getElementById(prefix + 'hist-new-op')) document.getElementById(prefix + 'hist-new-op').value = '';
                    if(document.getElementById(prefix + 'hist-new-route')) {
                        document.getElementById(prefix + 'hist-new-route').value = '';
                        document.getElementById(prefix + 'hist-new-route').dataset.routeName = '';
                    }
                    app.vehicle.renderEditList(prefix);
                },
                removeHistoryItem: (index, prefix) => {
                    app.vehicle.tempHistory.splice(index, 1);
                    app.vehicle.renderEditList(prefix);
                },
                saveHistory: async () => {
                    const editBanReason = app.utils.getBanReason && app.utils.getBanReason('edit');
                    if (editBanReason) {
                        return app.ui.showAlert(`Tài khoản của bạn đang bị cấm gửi đề xuất chỉnh sửa.<br><br><b>Lý do:</b> ${app.utils.escapeHtml(editBanReason)}`, null, null, { title: "Quyền chỉnh sửa bị hạn chế" });
                    }
                    const prefix = app.vehicle.currentHistoryPrefix || '';
                    const dateInput = document.getElementById(prefix + 'hist-new-date');
                    const opInput = document.getElementById(prefix + 'hist-new-op');
                    
                    if (dateInput && opInput && (dateInput.value.trim() !== '' || (document.getElementById(prefix + 'hist-new-note') && document.getElementById(prefix + 'hist-new-note').value.trim() !== ''))) {
                        const rawDate = dateInput.value.trim();
                        const op = opInput.value.trim();
                        const dateVal = app.utils.parseDDMMYYYYToDate(rawDate);
                        if (!rawDate || !op) return app.ui.showAlert("Vui lòng nhập Ngày áp dụng và Đơn vị vận hành cho mục mới đang nhập dở!");
                        if (!dateVal) return app.ui.showAlert("Ngày đang nhập dở không hợp lệ! Vui lòng nhập đúng định dạng DD/MM/YYYY.");
                        
                        const routeInput = document.getElementById(prefix + 'hist-new-route');
                        let route = (routeInput?.dataset.routeName || routeInput?.value || '').trim();
                        const invalidHistoryRoutes = ['Ngoài giờ hoạt động', 'Chưa hoạt động'];
                        if (invalidHistoryRoutes.includes(route)) {
                            return app.ui.showAlert(`Tuyến "${route}" không được phép ghi vào lịch sử xe. Chỉ có tuyến "Dừng hoạt động" được phép ghi vào lịch sử.`);
                        }

                        const note = document.getElementById(prefix + 'hist-new-note') ? document.getElementById(prefix + 'hist-new-note').value.trim() : '';
                        const plate = (document.getElementById(prefix + 'hist-new-plate') ? document.getElementById(prefix + 'hist-new-plate').value.trim() : '') || app.currentPlate || '';
                        const vehProv = plate ? app.utils.getProvinceFromPlate(plate) : '';
                        const routeProv = route.includes(' - ') ? route.split(' - ').slice(1).join(' - ').trim() : '';
                        if (routeProv && vehProv && routeProv.toLowerCase() === vehProv.toLowerCase()) {
                            route = route.split(' - ')[0].trim();
                        }
                        
                        app.vehicle.tempHistory.push({
                            license_plate: app.currentPlate,
                            plate: plate || app.currentPlate || null,
                            effective_date: dateVal,
                            operator: op,
                            route: route,
                            note: note
                        });
                        
                        dateInput.value = '';
                        opInput.value = '';
                        if(document.getElementById(prefix + 'hist-new-plate')) document.getElementById(prefix + 'hist-new-plate').value = '';
                        if(document.getElementById(prefix + 'hist-new-note')) document.getElementById(prefix + 'hist-new-note').value = '';
                        if(document.getElementById(prefix + 'hist-new-route')) {
                            document.getElementById(prefix + 'hist-new-route').value = '';
                            document.getElementById(prefix + 'hist-new-route').dataset.routeName = '';
                        }
                        
                        app.vehicle.renderEditList(prefix);
                    }

                    const proceedSave = async () => {
                        app.vehicle.sortTempHistory();
                        // Tự động xóa mốc "Dừng hoạt động" nếu có mốc lịch sử khác sau ngày dừng hoạt động
                        app.vehicle.tempHistory = app.vehicle.autoRemoveStoppedAfterNewer(app.vehicle.tempHistory);

                        const invalidHistoryRoutes = ['Ngoài giờ hoạt động', 'Chưa hoạt động'];
                        for (const item of app.vehicle.tempHistory) {
                            if (invalidHistoryRoutes.includes((item.route || '').trim())) {
                                return app.ui.showAlert(`Tuyến "${item.route}" không được phép ghi vào lịch sử xe. Chỉ có tuyến "Dừng hoạt động" được phép ghi vào lịch sử.`);
                            }
                        }

                        for (let i = 1; i < app.vehicle.tempHistory.length; i++) {
                            const prev = app.vehicle.tempHistory[i - 1];
                            const curr = app.vehicle.tempHistory[i];
                            if (prev.operator === curr.operator && prev.route === curr.route && prev.note === curr.note && (prev.plate || '') === (curr.plate || '')) {
                                return app.ui.showAlert(`Lỗi: Có 2 mốc lịch sử cạnh nhau có thông tin (Biển số, Đơn vị, Tuyến, Ghi chú) giống hệt nhau. Hệ thống đã chặn để tránh rác dữ liệu. Vui lòng gộp chung hoặc xóa bớt 1 mục.`);
                            }
                        }
                        const origClean = JSON.stringify((app.vehicle.currentHistoryData || []).map(h => ({op: h.operator, rt: h.route, nt: h.note, dt: h.effective_date, pl: h.plate || ''})));
                        const tempClean = JSON.stringify(app.vehicle.tempHistory.map(h => ({op: h.operator, rt: h.route, nt: h.note, dt: h.effective_date, pl: h.plate || ''})));
                        if (origClean === tempClean) {
                            if (dateInput && opInput && (dateInput.value.trim() !== '' || opInput.value.trim() !== '')) {
                                return app.ui.showAlert("Bạn chưa điền đủ (Ngày và Đơn vị) cho mục mới nên hệ thống không thể tự lưu.\n\nVui lòng điền đủ để lưu, hoặc xóa trắng nếu không muốn thêm.");
                            }
                            return app.ui.showAlert("Không có sự thay đổi nào so với dữ liệu gốc. Yêu cầu bị hủy.");
                        }
                        if (app.role !== 'admin' && app.role !== 'manager') {
                            try { await app.captcha.request(); } catch (err) { if (err.message !== "CAPTCHA_CANCELLED") app.ui.showAlert("Lỗi xác thực Captcha."); return; }
                        }
                        const targetPlate = (app.vehicle.tempHistory.length > 0 && app.vehicle.tempHistory[app.vehicle.tempHistory.length - 1].plate && app.vehicle.tempHistory[app.vehicle.tempHistory.length - 1].plate.trim())
                            ? app.vehicle.tempHistory[app.vehicle.tempHistory.length - 1].plate.trim()
                            : app.currentPlate;
                        const payload = app.vehicle.tempHistory.map((h, i) => {
                            let ed = h.effective_date || null;
                            if (ed && ed.length > 10) ed = ed.substring(0, 10);
                            return {
                                license_plate: targetPlate,
                                plate: (h.plate && h.plate.trim()) ? h.plate.trim() : (h.license_plate || app.currentPlate || targetPlate || null),
                                operator: h.operator,
                                route: h.route,
                                note: h.note,
                                effective_date: ed,
                                display_order: i
                            };
                        });
                        if(app.role === 'admin' || app.role === 'manager') {
                            try {
                                const currentPlate = app.currentPlate;
                                const allOldPlates = [...new Set([currentPlate, ...payload.map(p => p.plate)].filter(p => p && p !== targetPlate))];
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
                                            app.toast.show('info', 'Đã tách xe', `Hồ sơ xe ${v.license_plate} đã được khôi phục thành hồ sơ độc lập.`);
                                        }
                                    }
                                }
                                if (allOldPlates.length > 0) {
                                    const { data: existingOldVehicles } = await window.sb.from('vehicles').select('license_plate, merged_into').in('license_plate', allOldPlates);
                                    if (existingOldVehicles && existingOldVehicles.length > 0) {
                                        for (const v of existingOldVehicles) {
                                            if (v.merged_into !== targetPlate) {
                                                await window.sb.from('vehicles').update({ merged_into: targetPlate }).eq('license_plate', v.license_plate);
                                                app.toast.show('info', 'Đã gộp xe', `Dữ liệu từ xe ${v.license_plate} đã được tự động gộp sang xe ${targetPlate}.`);
                                            }
                                        }
                                    }
                                }
                                await window.sb.from('vehicle_history').delete().in('license_plate', [...new Set([currentPlate, targetPlate])]);
                                if (payload.length > 0) {
                                    const { error: insErr } = await window.sb.from('vehicle_history').insert(payload);
                                    if (insErr) throw insErr;
                                }
                                app.toast.show('success', 'Đã cập nhật', 'Lịch sử hoạt động của xe đã được lưu thành công.');
                                app.vehicle.toggleEditHistory(app.vehicle.currentHistoryPrefix);
                                if (window.location.pathname.startsWith('/vehicle/')) {
                                    app.views.loadVehiclePage(targetPlate, true);
                                } else {
                                    app.views.loadHistory(app.currentPlate);
                                }
                            } catch (err) {
                                app.ui.showAlert("Lỗi khi lưu: " + err.message);
                            }
                        } else {
                            try {
                                const { count, error: checkErr } = await window.sb.from('edit_requests').select('*', { count: 'exact', head: true }).eq('license_plate', app.currentPlate).eq('status', 'pending').contains('new_data', { request_type: 'update_history' });
                                if (count > 0) { return app.ui.showAlert("Có yêu cầu chỉnh sửa lịch sử khác đang chờ duyệt cho xe này. Vui lòng thử lại sau."); }
                                const reqData = {
                                    requester_id: app.user.id,
                                    license_plate: app.currentPlate,
                                    new_data: { request_type: 'update_history', history_items: payload },
                                    status: 'pending'
                                };
                                const { error } = await window.sb.from('edit_requests').insert(reqData);
                                if (error) throw error;
                                app.ui.showAlert("Yêu cầu cập nhật lịch sử đã được gửi và chờ Admin duyệt. Bạn có thể kiểm tra trạng thái trong trang Hồ sơ của tôi.");
                                app.vehicle.toggleEditHistory(app.vehicle.currentHistoryPrefix);
                            } catch (err) {
                                app.ui.showAlert("Lỗi gửi yêu cầu: " + err.message);
                            }
                        }
                    };
                    if (app.vehicle.tempHistory.length === 0) {
                        app.ui.showAlert(
                            "Danh sách lịch sử đang trống. Bạn có muốn xóa hết lịch sử không?",
                            () => { proceedSave(); },
                            () => {},
                            { title: "Xác nhận xóa", btnOkText: "Đồng ý", btnCancelText: "Hủy bỏ" }
                        );
                    } else {
                        proceedSave();
                    }
                },
                syncHistoryOnPhotoEdit: async (plate, takenAtIso, oldData, newData, isPlateChanged = false) => {
                    if (!takenAtIso || !plate) return;
                    if (!isPlateChanged && oldData.operator === newData.operator && oldData.route_no === newData.route_no && oldData.borrowed_route === newData.borrowed_route) return;
                    const targetDate = takenAtIso.split('T')[0];
                    const specialRoutes = ['Ngoài giờ hoạt động', 'Chưa hoạt động'];
                    const isSpecial = specialRoutes.includes(newData.route_no);
                    const isSameRoute = (r1, r2) => {
                        if (!r1 || !r2) return false;
                        const s1 = (r1 || '').trim().toLowerCase();
                        const s2 = (r2 || '').trim().toLowerCase();
                        if (s1 === s2) return true;
                        const p1 = s1.includes(' - ') ? s1.split(' - ').slice(1).join(' - ').trim() : '';
                        const p2 = s2.includes(' - ') ? s2.split(' - ').slice(1).join(' - ').trim() : '';
                        if (p1 && p2 && p1 !== p2) return false;
                        const no1 = s1.split(' - ')[0].trim();
                        const no2 = s2.split(' - ')[0].trim();
                        return no1 === no2;
                    };
                    try {
                        let historyPlate = plate;
                        const { data: vehMeta } = await window.sb.from('vehicles').select('merged_into').eq('license_plate', plate).maybeSingle();
                        if (vehMeta && vehMeta.merged_into && vehMeta.merged_into !== plate) {
                            historyPlate = vehMeta.merged_into;
                        } else {
                            const { data: linkedHist } = await window.sb.from('vehicle_history')
                                .select('license_plate')
                                .eq('plate', plate)
                                .neq('license_plate', plate)
                                .limit(1)
                                .maybeSingle();
                            if (linkedHist && linkedHist.license_plate) historyPlate = linkedHist.license_plate;
                        }

                        const { data: photos } = await window.sb.from('photos').select('id, operator, route_no, borrowed_route')
                            .eq('license_plate', plate)
                            .like('taken_at', `${targetDate}%`)
                            .eq('status', 'approved');
                        const otherNormalPhotos = photos ? photos.filter(p => !specialRoutes.includes(p.route_no)) : [];
                        if (isSpecial) {
                            if (otherNormalPhotos.length > 0) {
                                const fallback = otherNormalPhotos[0];
                                await window.sb.from('vehicle_history').update({
                                    operator: fallback.operator,
                                    route: fallback.borrowed_route || fallback.route_no
                                }).eq('license_plate', historyPlate).eq('effective_date', targetDate);
                            } else {
                                await window.sb.from('vehicle_history').delete()
                                    .eq('license_plate', historyPlate).eq('effective_date', targetDate);
                            }
                        } else {
                            let { data: allHistory } = await window.sb.from('vehicle_history')
                                .select('*')
                                .eq('license_plate', historyPlate)
                                .order('effective_date', { ascending: true });
                            allHistory = allHistory || [];

                            const vehProv = plate ? app.utils.getProvinceFromPlate(plate) : '';
                            const rawBorrow = newData.borrowed_route || (newData.route_name && newData.route_name.includes(' - ') ? newData.route_name : null);
                            const routeProv = rawBorrow && rawBorrow.includes(' - ') ? rawBorrow.split(' - ').slice(1).join(' - ').trim() : '';
                            const route = (rawBorrow && routeProv && vehProv && routeProv.toLowerCase() !== vehProv.toLowerCase()) ? rawBorrow : newData.route_no;
                            const op = newData.operator;

                            const normalizeText = (str) => {
                                if (!str) return '';
                                return String(str).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/đ/g, 'd').trim();
                            };
                            const isStopped = (str) => {
                                if (!str) return false;
                                const s = normalizeText(str);
                                const stoppedKeywords = [
                                    'dung hoat dong', 'ngung hoat dong', 'thanh ly', 'thu hoi',
                                    'tam dung', 'nghi chay', 'khong con hoat dong', 'da thanh ly',
                                    'da ban', 'xoa so', 'luu kho', 'nam bai', 'dap chieu'
                                ];
                                return stoppedKeywords.some(kw => s.includes(kw));
                            };

                            if (!isStopped(route)) {
                                for (let i = allHistory.length - 1; i >= 0; i--) {
                                    const hItem = allHistory[i];
                                    if (isStopped(hItem.route) || isStopped(hItem.operator) || isStopped(hItem.note)) {
                                        const hDate = hItem.effective_date;
                                        if (hDate && targetDate > hDate) {
                                            await window.sb.from('vehicle_history').delete().eq('id', hItem.id);
                                            allHistory.splice(i, 1);
                                        }
                                    }
                                }
                            }

                            // 1. Tìm mốc quá khứ gần nhất (H_cov) so với targetDate
                            let H_cov = null;
                            for (let i = allHistory.length - 1; i >= 0; i--) {
                                const hDate = allHistory[i].effective_date;
                                if (hDate && hDate <= targetDate) {
                                    H_cov = allHistory[i];
                                    break;
                                }
                            }

                            let needInsert = false;

                            if (H_cov) {
                                if (H_cov.effective_date === targetDate) {
                                    if (isSameRoute(H_cov.route, route)) {
                                        if (op && H_cov.operator !== op) {
                                            await window.sb.from('vehicle_history').update({ operator: op }).eq('id', H_cov.id);
                                        }
                                        needInsert = false;
                                    } else {
                                        // Tuyến mới khác tuyến của mốc tại targetDate
                                        const hasNewerMilestones = allHistory.some(h => h.effective_date && h.effective_date > targetDate);
                                        const todayStr = new Date().toISOString().split('T')[0];
                                        // Nếu có các mốc sau targetDate hoặc ảnh được chụp trong quá khứ (< today) và H_cov lưu tuyến cũ:
                                        // Giữ nguyên mốc cũ và tạo mốc mới cho hôm nay để không làm mất lịch sử tuyến cũ!
                                        if (hasNewerMilestones || (targetDate < todayStr && oldData && oldData.route_no && isSameRoute(H_cov.route, oldData.route_no))) {
                                            const { count } = await window.sb.from('vehicle_history').select('*', { count: 'exact', head: true }).eq('license_plate', historyPlate);
                                            const insRow = {
                                                license_plate: historyPlate,
                                                effective_date: todayStr,
                                                operator: op,
                                                route: route,
                                                display_order: count || 0
                                            };
                                            if (historyPlate !== plate) insRow.plate = plate;
                                            await window.sb.from('vehicle_history').insert(insRow);
                                            needInsert = false;
                                        } else {
                                            await window.sb.from('vehicle_history').update({
                                                route: route,
                                                operator: op
                                            }).eq('id', H_cov.id);
                                            needInsert = false;
                                        }
                                    }
                                } else {
                                    // H_cov.effective_date < targetDate
                                    if (isSameRoute(H_cov.route, route)) {
                                        // Cùng số tuyến với mốc cũ hơn -> Gộp vào mốc cũ hơn, không tạo mới
                                        needInsert = false;
                                    } else {
                                        // Khác tuyến mốc bên cạnh trong lịch sử -> Tạo mới
                                        needInsert = true;
                                    }
                                }
                            } else {
                                // targetDate cũ hơn tất cả các mốc đang có
                                if (allHistory.length > 0) {
                                    const H_oldest = allHistory[0];
                                    if (isSameRoute(H_oldest.route, route)) {
                                        // Cùng tuyến với mốc cổ nhất -> Mở rộng mốc cũ hơn về quá khứ
                                        await window.sb.from('vehicle_history').update({
                                            effective_date: targetDate,
                                            operator: op || H_oldest.operator
                                        }).eq('id', H_oldest.id);
                                        needInsert = false;
                                    } else {
                                        // Khác tuyến mốc bên cạnh -> Tạo mới
                                        needInsert = true;
                                    }
                                } else {
                                    // Lịch sử trống -> Tạo mới
                                    needInsert = true;
                                }
                            }

                            if (needInsert) {
                                const { count } = await window.sb.from('vehicle_history').select('*', { count: 'exact', head: true }).eq('license_plate', historyPlate);
                                const insRow = {
                                    license_plate: historyPlate,
                                    effective_date: targetDate,
                                    operator: op,
                                    route: route,
                                    display_order: count || 0
                                };
                                if (historyPlate !== plate) insRow.plate = plate;
                                await window.sb.from('vehicle_history').insert(insRow);
                            }

                            // 2. Chống phân mảnh: Tự động gộp các mốc liền kề có cùng số tuyến
                            let { data: freshHistory } = await window.sb.from('vehicle_history')
                                .select('*')
                                .eq('license_plate', historyPlate)
                                .order('effective_date', { ascending: true });
                            freshHistory = freshHistory || [];
                            for (let i = 1; i < freshHistory.length; i++) {
                                const prev = freshHistory[i - 1];
                                const curr = freshHistory[i];
                                if (isSameRoute(prev.route, curr.route)) {
                                    if ((curr.note || '') !== (prev.note || '')) continue;
                                    await window.sb.from('vehicle_history').delete().eq('id', curr.id);
                                    freshHistory.splice(i, 1);
                                    i--;
                                }
                            }
                        }
                        await app.vehicle.cleanupVehicle(historyPlate);
                    } catch (e) { console.error("Lỗi sync lịch sử:", e); }
                },
                requestSplit: (currentPlate, oldPlate) => {
                    if (!app.user) return app.auth.check();
                    const editBanReason = app.utils.getBanReason && app.utils.getBanReason('edit');
                    if (editBanReason) {
                        return app.ui.showAlert(`Tài khoản của bạn đang bị cấm gửi đề xuất chỉnh sửa.<br><br><b>Lý do:</b> ${app.utils.escapeHtml(editBanReason)}`, null, null, { title: "Quyền chỉnh sửa bị hạn chế" });
                    }
                    app.ui.showPrompt(
                        `Bạn có chắc chắn muốn đề xuất TÁCH biển số [${oldPlate}] ra khỏi xe [${currentPlate}] không? Lịch sử gộp sẽ bị xóa, và 2 xe sẽ được tách riêng biệt. Yêu cầu này sẽ được gửi cho Admin duyệt.`, 
                        "Nhập lý do tách xe (Tùy chọn):", 
                        async (reason) => {
                            try {
                                const { count, error: checkErr } = await window.sb.from('edit_requests').select('*', { count: 'exact', head: true }).eq('license_plate', currentPlate).eq('status', 'pending').contains('new_data', { request_type: 'unmerge_vehicle' });
                                if (count > 0) return app.ui.showAlert("Đã có một yêu cầu tách xe khác đang chờ duyệt cho xe này.");
                                
                                const { error } = await window.sb.from('edit_requests').insert({
                                    requester_id: app.user.id,
                                    license_plate: currentPlate,
                                    new_data: { 
                                        request_type: 'unmerge_vehicle', 
                                        target_plate: oldPlate,
                                        reason: reason || ''
                                    },
                                    status: 'pending'
                                });
                                if (error) throw error;
                                app.ui.showAlert("Yêu cầu Tách xe đã được gửi và đang chờ Admin duyệt.");
                            } catch (err) {
                                app.ui.showAlert("Lỗi: " + err.message);
                            }
                        }
                    );
                },
                toggleVehiclePageEdit: (plate) => {
                    if (!app.user) return app.auth.check();
                    const fields = ['vehicle-edit-model', 'vehicle-edit-note'];
                    const actionsDiv = document.getElementById('vehicle-edit-actions');
                    const triggerContainer = document.getElementById('veh-edit-trigger-container');
                    fields.forEach(id => {
                        const input = document.getElementById(id);
                        input.readOnly = !input.readOnly;
                        if (id === 'vehicle-edit-note') {
                            const displayDiv = document.getElementById('vehicle-note-display');
                            if (!input.readOnly) {
                                if (displayDiv) displayDiv.classList.add('hidden');
                                input.classList.remove('hidden', 'cursor-not-allowed');
                                input.classList.add('bg-card', 'focus:ring-2', 'focus:ring-black', 'block');
                            } else {
                                if (displayDiv) displayDiv.classList.remove('hidden');
                                input.classList.add('hidden', 'cursor-not-allowed');
                                input.classList.remove('bg-card', 'focus:ring-2', 'focus:ring-black', 'block');
                            }
                        } else {
                            if (!input.readOnly) {
                                 input.classList.add('bg-card', 'focus:ring-2', 'focus:ring-black');
                                 input.classList.remove('bg-card', 'cursor-not-allowed');
                            } else {
                                 input.classList.remove('bg-card', 'focus:ring-2', 'focus:ring-black');
                                 input.classList.add('bg-card', 'cursor-not-allowed');
                            }
                        }
                    });
                    if (actionsDiv.classList.contains('hidden')) {
                        actionsDiv.classList.remove('hidden');
                        actionsDiv.classList.add('flex');
                        if (triggerContainer) triggerContainer.classList.add('hidden');
                        if (app.role === 'admin' || app.role === 'manager') document.getElementById('btn-vehicle-save').innerText = "Lưu thông tin";
                    } else {
                        actionsDiv.classList.add('hidden');
                        actionsDiv.classList.remove('flex');
                        if (triggerContainer) triggerContainer.classList.remove('hidden');
                    }
                },
                saveVehiclePageChanges: async (plate) => {
                    const editBanReason = app.utils.getBanReason && app.utils.getBanReason('edit');
                    if (editBanReason) {
                        return app.ui.showAlert(`Tài khoản của bạn đang bị cấm gửi đề xuất chỉnh sửa.<br><br><b>Lý do:</b> ${app.utils.escapeHtml(editBanReason)}`, null, null, { title: "Quyền chỉnh sửa bị hạn chế" });
                    }
                    const btnSave = document.getElementById('btn-vehicle-save');
                    btnSave.disabled = true;
                    btnSave.innerHTML = '<span class="tracker-dots tracker-dots-sm" aria-hidden="true"><span></span><span></span><span></span></span> Đang lưu...';
                    const newData = {
                        model: document.getElementById('vehicle-edit-model').value.trim(),
                        note: document.getElementById('vehicle-edit-note').value.trim()
                    };
                    if (app.currentVehicle && newData.model === (app.currentVehicle.model || '') && newData.note === (app.currentVehicle.note || '')) {
                        btnSave.disabled = false; btnSave.innerHTML = 'Lưu thông tin';
                        return app.ui.showAlert("Không có sự thay đổi nào so với dữ liệu gốc. Yêu cầu bị hủy.");
                    }
                    if (app.role !== 'admin' && app.role !== 'manager') {
                        try { await app.captcha.request(); } catch (err) {
                            if (err.message !== "CAPTCHA_CANCELLED") app.ui.showAlert("Lỗi xác thực Captcha.");
                            btnSave.disabled = false; btnSave.innerHTML = 'Lưu thông tin';
                            return;
                        }
                    }
                    try {
                        if (newData.model && await app.utils.checkModelDuplicatePolicy(plate, newData.model)) {
                            btnSave.disabled = false; btnSave.innerHTML = 'Lưu thông tin';
                            return;
                        }
                        if (app.role === 'admin' || app.role === 'manager') {
                            const { error } = await window.sb.from('vehicles').upsert({ license_plate: plate, ...newData }, { onConflict: 'license_plate' });
                            if (error) throw error;
                            app.toast.show('success', 'Đã lưu thay đổi', 'Thông tin xe đã được cập nhật thành công.');
                            app.views.loadVehiclePage(plate, true);
                        } else {
                            const { count } = await window.sb.from('edit_requests').select('*', { count: 'exact', head: true }).eq('license_plate', plate).eq('status', 'pending').contains('new_data', { request_type: 'update_vehicle_details' });
                            if (count > 0) {
                                btnSave.disabled = false; btnSave.innerHTML = 'Lưu thông tin';
                                return app.ui.showAlert("Có yêu cầu chỉnh sửa hồ sơ khác đang chờ duyệt cho xe này. Vui lòng thử lại sau.");
                            }
                            const { error } = await window.sb.from('edit_requests').insert({
                                requester_id: app.user.id, license_plate: plate, new_data: { ...newData, request_type: 'update_vehicle_details' }, status: 'pending'
                            });
                            if (error) throw error;
                            app.ui.showAlert("Đã gửi yêu cầu chỉnh sửa và đang chờ Admin duyệt. Bạn có thể kiểm tra trạng thái trong trang Hồ sơ của tôi.");
                            app.vehicle.toggleVehiclePageEdit(plate);
                        }
                    } catch (err) { app.ui.showAlert("Lỗi: " + err.message); } finally { btnSave.disabled = false; btnSave.innerHTML = 'Lưu thông tin'; }
                }
            }
});


