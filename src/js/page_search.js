
Object.assign(window.app, {
    search: {
                advancedFilters: [],
                FIELD_CONFIGS: {
                    'license_plate': { label: 'Biển kiểm soát', type: 'text', ops: [{v:'ilike', l:'Chứa'}, {v:'eq', l:'Bằng'}, {v:'neq', l:'Khác'}, {v:'not_ilike', l:'Không chứa'}] },
                    'route_no':     { label: 'Mã số tuyến',   type: 'text', ops: [{v:'ilike', l:'Chứa'}, {v:'eq', l:'Bằng'}, {v:'neq', l:'Khác'}, {v:'not_ilike', l:'Không chứa'}] },
                    'operator':     { label: 'Đơn vị vận hành', type: 'text', ops: [{v:'ilike', l:'Chứa'}, {v:'eq', l:'Bằng'}, {v:'neq', l:'Khác'}, {v:'not_ilike', l:'Không chứa'}] },
                    'model':        { label: 'Dòng xe',        type: 'text', ops: [{v:'ilike', l:'Chứa'}, {v:'eq', l:'Bằng'}, {v:'neq', l:'Khác'}, {v:'not_ilike', l:'Không chứa'}] },
                    'location':     { label: 'Vị trí chụp',    type: 'text', ops: [{v:'ilike', l:'Chứa'}, {v:'not_ilike', l:'Không chứa'}, {v:'eq', l:'Bằng'}] },
                    'type':         { label: 'Loại xe',        type: 'select_type', ops: [{v:'eq', l:'Bằng'}, {v:'neq', l:'Khác'}] },
                    'camera_model': { label: 'Thiết bị chụp',  type: 'text', ops: [{v:'ilike', l:'Chứa'}, {v:'eq', l:'Bằng'}, {v:'neq', l:'Khác'}] },
                    'taken_at':     { label: 'Ngày chụp',      type: 'date', ops: [{v:'eq', l:'Bằng'}, {v:'gt', l:'Sau ngày'}, {v:'gte', l:'Từ ngày'}, {v:'lt', l:'Trước ngày'}, {v:'lte', l:'Đến ngày'}, {v:'neq', l:'Khác'}] },
                    'uploader':     { label: 'Người đăng',     type: 'text', ops: [{v:'ilike', l:'Chứa'}, {v:'eq', l:'Bằng'}, {v:'neq', l:'Khác'}] }
                },
                openAdvancedFilterModal: () => {
                    if (app.search.advancedFilters.length >= 15) {
                        if (app.toast) app.toast.show('error', 'Giới hạn', 'Tối đa 15 bộ lọc!');
                        else alert('Tối đa 15 bộ lọc!');
                        return;
                    }
                    const modal = document.getElementById('advanced-filter-modal');
                    const content = document.getElementById('advanced-filter-content');
                    if (!modal || !content) return;
                    if (!app.search.editingFilterId) {
                        const btn = document.getElementById('btn-adv-filter-apply');
                        if(btn) btn.innerText = 'Thêm vào bộ lọc';
                    }
                    document.getElementById('adv-field-select').value = '';
                    document.getElementById('adv-field-label').innerText = '-- Chọn trường --';
                    document.getElementById('adv-operator-select').value = '';
                    document.getElementById('adv-operator-label').innerText = '-- Chọn điều kiện --';
                    document.getElementById('adv-operator-btn').disabled = true;
                    const valContainer = document.getElementById('adv-filter-value-container');
                    valContainer.innerHTML = '<input type="text" id="adv-filter-value" placeholder="Nhập giá trị..." autocomplete="off" value="" class="w-full bg-card border border-border hover:border-black rounded-xl p-3.5 text-sm font-bold text-foreground transition-all shadow-sm focus:ring-2 focus:ring-black outline-none disabled:bg-gray-100 disabled:shadow-none disabled:cursor-not-allowed disabled:hover:border-ring disabled:font-medium disabled:text-gray-400" disabled>';
                    const valInp = document.getElementById('adv-filter-value');
                    if (valInp) valInp.value = '';
                    document.querySelectorAll('#advanced-filter-modal .filter-item').forEach(item => {
                        item.classList.remove('selected');
                        const icon = item.querySelector('.check-icon');
                        if (icon) icon.classList.add('opacity-0');
                    });
                    modal.classList.remove('hidden');
                    content.classList.remove('modal-content-leave');
                    content.classList.add('modal-content-enter');
                    app.ui?.lockScroll?.();
                    setTimeout(() => {
                        content.classList.remove('modal-content-enter');
                    }, 300);
                },
                openAdvancedFilter: () => {
                    app.search.openAdvancedFilterModal();
                },
                closeAdvancedFilterModal: () => {
                    const modal = document.getElementById('advanced-filter-modal');
                    const content = document.getElementById('advanced-filter-content');
                    if (!modal || !content) return;
                    content.classList.remove('modal-content-enter');
                    content.classList.add('modal-content-leave');
                    setTimeout(() => {
                        modal.classList.add('hidden');
                        content.classList.remove('modal-content-leave');
                        app.ui?.unlockScroll?.();
                        app.search.editingFilterId = null;
                        const btn = document.getElementById('btn-adv-filter-apply');
                        if(btn) btn.innerText = 'Thêm vào bộ lọc';
                    }, 200);
                },
                selectAdvField: (val, label, el) => {
                    document.getElementById('adv-field-select').value = val;
                    document.getElementById('adv-field-label').innerText = label;
                    document.getElementById('adv-field-menu').classList.remove('active');
                    document.querySelectorAll('#adv-field-menu .filter-item').forEach(item => {
                        item.classList.remove('selected');
                        const icon = item.querySelector('.check-icon');
                        if (icon) icon.classList.add('opacity-0');
                    });
                    if (el) {
                        el.classList.add('selected');
                        const icon = el.querySelector('.check-icon');
                        if (icon) icon.classList.remove('opacity-0');
                    }
                    app.search.onAdvancedFieldChange();
                },
                selectAdvOp: (val, label, el) => {
                    document.getElementById('adv-operator-select').value = val;
                    document.getElementById('adv-operator-label').innerText = label;
                    document.getElementById('adv-operator-menu').classList.remove('active');
                    document.querySelectorAll('#adv-operator-menu .filter-item').forEach(item => {
                        item.classList.remove('selected');
                        const icon = item.querySelector('.check-icon');
                        if (icon) icon.classList.add('opacity-0');
                    });
                    if (el) {
                        el.classList.add('selected');
                        const icon = el.querySelector('.check-icon');
                        if (icon) icon.classList.remove('opacity-0');
                    }
                },
                selectAdvVal: (val, label, el) => {
                    document.getElementById('adv-filter-value').value = val;
                    document.getElementById('adv-val-label').innerText = label;
                    document.getElementById('adv-val-menu').classList.remove('active');
                    document.querySelectorAll('#adv-val-menu .filter-item').forEach(item => {
                        item.classList.remove('selected');
                        const icon = item.querySelector('.check-icon');
                        if (icon) icon.classList.add('opacity-0');
                    });
                    if (el) {
                        el.classList.add('selected');
                        const icon = el.querySelector('.check-icon');
                        if (icon) icon.classList.remove('opacity-0');
                    }
                },
                onAdvancedFieldChange: () => {
                    const fieldKey = document.getElementById('adv-field-select').value;
                    const config = app.search.FIELD_CONFIGS[fieldKey];
                    if (!config) return;
                    const opMenu = document.getElementById('adv-operator-menu');
                    opMenu.innerHTML = config.ops.map(o => `<div class="filter-item" onclick="app.search.selectAdvOp('${o.v}', '${o.l}', this)"><span class="font-bold">${o.l}</span><i class="fa-solid fa-check opacity-0 check-icon ml-auto"></i></div>`).join('');
                    document.getElementById('adv-operator-select').value = config.ops[0].v;
                    document.getElementById('adv-operator-label').innerText = config.ops[0].l;
                    const firstOp = opMenu.querySelector('.filter-item');
                    if (firstOp) {
                        firstOp.classList.add('selected');
                        const icon = firstOp.querySelector('.check-icon');
                        if (icon) icon.classList.remove('opacity-0');
                    }
                    document.getElementById('adv-operator-btn').disabled = false;
                    const valContainer = document.getElementById('adv-filter-value-container');
                    if (config.type === 'date') {
                        valContainer.innerHTML = '<input type="date" id="adv-filter-value" class="w-full px-3.5 py-2.5 text-sm font-medium bg-white/90 border border-border hover:border-black rounded-xl outline-none focus:ring-2 focus:ring-black transition-all shadow-sm text-foreground">';
                    } else if (config.type === 'select_type') {
                        valContainer.innerHTML = `
                            <input type="hidden" id="adv-filter-value" value="">
                            <button type="button" id="adv-val-btn" onclick="document.getElementById('adv-val-menu').classList.toggle('active')" class="w-full flex items-center justify-between bg-card border border-border hover:border-black hover:bg-accent rounded-xl p-3.5 text-sm font-bold text-foreground transition-all shadow-sm focus:ring-2 focus:ring-black outline-none">
                                <span id="adv-val-label" class="truncate pr-4">-- Chọn loại xe --</span>
                                <i class="fa-solid fa-chevron-down text-muted-foreground shrink-0"></i>
                            </button>
                            <div id="adv-val-menu" class="filter-menu left-0 right-0 origin-top mt-2 !max-h-[250px] !z-[999]" style="width: 100% !important;">
                                <div class="filter-item" onclick="app.search.selectAdvVal('bus', 'Xe Buýt', this)"><span class="font-bold">Xe Buýt</span><i class="fa-solid fa-check opacity-0 check-icon ml-auto"></i></div>
                                <div class="filter-item" onclick="app.search.selectAdvVal('coach', 'Xe Khách', this)"><span class="font-bold">Xe Khách</span><i class="fa-solid fa-check opacity-0 check-icon ml-auto"></i></div>
                            </div>
                        `;
                    } else {
                        valContainer.innerHTML = '<input type="text" id="adv-filter-value" placeholder="Nhập giá trị..." autocomplete="off" oninput="app.search.triggerAdvSuggestion(this.value)" onkeydown="if(event.key===\'Escape\') { const box = document.getElementById(\'adv-filter-suggestions\'); if(box) box.classList.remove(\'active\'); } if(event.key===\'Enter\') { const box = document.getElementById(\'adv-filter-suggestions\'); if(box) box.classList.remove(\'active\'); app.search.applyAdvancedFilter(); }" class="w-full bg-card border border-border hover:border-black rounded-xl p-3.5 text-sm font-bold text-foreground transition-all shadow-sm focus:ring-2 focus:ring-black outline-none">';
                    }
                },
                applyAdvancedFilter: () => {
                    const fieldKey = document.getElementById('adv-field-select').value;
                    const opKey = document.getElementById('adv-operator-select').value;
                    const valInput = document.getElementById('adv-filter-value');
                    const val = valInput ? valInput.value.trim() : '';
                    if (!fieldKey || !opKey || !val) {
                        if (app.toast) app.toast.show('error', 'Lỗi', 'Vui lòng điền đủ Trường, Điều kiện và Giá trị!');
                        else alert('Vui lòng điền đủ Trường, Điều kiện và Giá trị!');
                        return;
                    }
                    const fieldConfig = app.search.FIELD_CONFIGS[fieldKey] || { label: fieldKey, ops: [] };
                    const opConfig = (fieldConfig.ops || []).find(o => o.v === opKey);
                    let displayVal = val;
                    if (fieldKey === 'type') displayVal = (val === 'bus' ? 'Xe Buýt' : 'Xe Khách');
                    const filterObj = {
                        id: Date.now().toString() + Math.random().toString(36).substring(2, 5),
                        field: fieldKey,
                        fieldLabel: fieldConfig.label,
                        op: opKey,
                        opLabel: opConfig ? opConfig.l.split(' ')[0] : opKey,
                        value: val,
                        displayVal: displayVal
                    };
                    app.search.advancedFilters = app.search.advancedFilters || [];
                    if (app.search.editingFilterId) {
                        filterObj.id = app.search.editingFilterId;
                        app.search.advancedFilters = app.search.advancedFilters.filter(x => x.id !== app.search.editingFilterId);
                        app.search.editingFilterId = null;
                        const btn = document.getElementById('btn-adv-filter-apply');
                        if(btn) btn.innerText = 'Thêm vào bộ lọc';
                    }
                    app.search.advancedFilters.push(filterObj);
                    app.currentFilter = 'advanced';
                    app.search.renderAdvancedFilterChips();
                    app.search.closeAdvancedFilterModal();
                    app.views.switch('search', false);
                    app.handleSearch(true, 'page-search-input');
                },
                renderAdvancedFilterChips: () => {
                    const headerBox = document.getElementById('header-advanced-modules');
                    const pageBox = document.getElementById('page-advanced-modules');
                    const isAdvanced = app.currentFilter === 'advanced';
                    [headerBox, pageBox].forEach(box => {
                        if (!box) return;
                        if (!isAdvanced) {
                            box.classList.add('hidden');
                            box.innerHTML = '';
                            return;
                        }
                        box.classList.remove('hidden');
                        let html = (app.search.advancedFilters || []).map(f => `
                            <div class="inline-flex items-center gap-1.5 py-1 px-2.5 text-xs font-semibold text-foreground bg-card border border-border hover:border-gray-500 rounded-md shadow-sm shrink-0 cursor-pointer transition-colors" onclick="event.stopPropagation(); app.search.editAdvancedFilter('${f.id}')">
                                <span class="text-muted-foreground font-normal">${f.fieldLabel}:</span>
                                <span class="font-bold text-foreground">${f.opLabel} "${f.displayVal}"</span>
                                <button type="button" onclick="event.stopPropagation(); app.search.removeAdvancedFilter('${f.id}')" class="ml-1 text-muted-foreground hover:text-red-600 transition">
                                    <i class="fa-solid fa-xmark"></i>
                                </button>
                            </div>
                        `).join('');
                        html += `
                            <button type="button" onclick="event.stopPropagation(); app.search.openAdvancedFilterModal()" class="shrink-0 text-xs font-bold text-foreground bg-card border border-border hover:border-gray-400 hover:text-foreground rounded-md py-1 px-2.5 shadow-sm transition">
                                + Thêm
                            </button>
                        `;
                        box.innerHTML = html;
                    });
                },
                removeAdvancedFilter: (id) => {
                    app.search.advancedFilters = app.search.advancedFilters.filter(f => f.id !== id);
                    if (app.search.advancedFilters.length === 0) {
                        app.search.setFilter('all', false); 
                    }
                    app.search.renderAdvancedFilterChips();
                    app.handleSearch(true, 'page-search-input');
                },
                editAdvancedFilter: (id) => {
                    const f = app.search.advancedFilters.find(x => x.id === id);
                    if (!f) return;
                    app.search.openAdvancedFilterModal();
                    app.search.editingFilterId = id;
                    const btn = document.getElementById('btn-adv-filter-apply');
                    if(btn) btn.innerText = 'Cập nhật';
                    const fieldItems = document.querySelectorAll('#adv-field-menu .filter-item');
                    let fieldEl = null;
                    fieldItems.forEach(item => {
                        if (item.getAttribute('onclick').includes(`'${f.field}'`)) fieldEl = item;
                    });
                    app.search.selectAdvField(f.field, f.fieldLabel, fieldEl);
                    setTimeout(() => {
                        const opItems = document.querySelectorAll('#adv-operator-menu .filter-item');
                        let opEl = null;
                        opItems.forEach(item => {
                            if (item.getAttribute('onclick').includes(`'${f.op}'`)) opEl = item;
                        });
                        app.search.selectAdvOp(f.op, f.opLabel, opEl);
                        const valInput = document.getElementById('adv-filter-value');
                        if (valInput) valInput.value = f.value;
                        const valLabel = document.getElementById('adv-val-label');
                        if (valLabel && f.displayVal) valLabel.innerText = f.displayVal;
                    }, 10);
                },
                clearAdvancedFilters: () => {
                    app.search.advancedFilters = [];
                    app.search.setFilter('all', false); 
                    app.search.renderAdvancedFilterChips();
                    app.handleSearch(true, 'page-search-input');
                },
                applyAdvancedFiltersToQuery: (q) => {
                    if (!app.search.advancedFilters || app.search.advancedFilters.length === 0) return q;
                    const grouped = {};
                    app.search.advancedFilters.forEach(f => {
                        if (!grouped[f.field]) grouped[f.field] = [];
                        grouped[f.field].push(f);
                    });
                    Object.keys(grouped).forEach(rawFld => {
                        const filters = grouped[rawFld];
                        let fld = rawFld;
                        let foreignTbl = null;
                        if (fld === 'uploader') {
                            fld = 'username';
                            foreignTbl = 'profiles';
                        } else if (fld === 'model') {
                            fld = 'model';
                            foreignTbl = 'vehicles';
                        }
                        const eqLikeFilters = filters.filter(f => f.op === 'eq' || f.op === 'ilike');
                        const otherFilters = filters.filter(f => f.op !== 'eq' && f.op !== 'ilike');
                        if (eqLikeFilters.length > 1) {
                            const orConds = eqLikeFilters.map(f => {
                                const safeVal = (f.value || '').replace(/"/g, '').replace(/,/g, '\\,');
                                if (f.op === 'eq') return `${fld}.eq."${safeVal}"`;
                                if (f.op === 'ilike') return `${fld}.ilike."%${safeVal}%"`;
                            });
                            if (foreignTbl) {
                                q = q.or(orConds.join(','), { referencedTable: foreignTbl });
                            } else {
                                q = q.or(orConds.join(','));
                            }
                        } else {
                            eqLikeFilters.forEach(f => otherFilters.push(f));
                        }
                        otherFilters.forEach(f => {
                            let dbFld = fld;
                            if (foreignTbl) dbFld = `${foreignTbl}.${fld}`;
                            if (f.op === 'eq') {
                                if (fld === 'taken_at' && /^\d{4}-\d{2}-\d{2}$/.test(f.value)) {
                                    q = q.gte(dbFld, `${f.value}T00:00:00+00:00`).lte(dbFld, `${f.value}T23:59:59.999+00:00`);
                                } else {
                                    q = q.eq(dbFld, f.value);
                                }
                            }
                            else if (f.op === 'neq') q = q.neq(dbFld, f.value);
                            else if (f.op === 'ilike') q = q.ilike(dbFld, `%${f.value}%`);
                            else if (f.op === 'not_ilike') q = q.not('ilike', dbFld, `%${f.value}%`);
                            else if (f.op === 'gt') q = q.gt(dbFld, f.value);
                            else if (f.op === 'gte') q = q.gte(dbFld, f.value);
                            else if (f.op === 'lt') q = q.lt(dbFld, f.value);
                            else if (f.op === 'lte') q = q.lte(dbFld, f.value);
                        });
                    });
                    return q;
                },
                currentExactPrefix: '', 
                initExactRouteMenu: () => {
                    const renderHtml = `<div class="px-3 py-2 text-[10px] font-bold text-muted-foreground uppercase tracking-wider border-b border-border mb-1 bg-card">Tìm theo khu vực</div>`
                        + `<div class="filter-item ${!app.search.currentExactPrefix ? 'selected' : ''}" onclick="app.search.setExactRoute('')"><span>Toàn quốc</span> <i class="fa-solid fa-check ${!app.search.currentExactPrefix ? '' : 'opacity-0'} check-icon"></i></div>` 
                        + app.utils.provinceData.map(p => {
                            const prefix = Array.isArray(p.ky_hieu) ? p.ky_hieu[0] : p.ky_hieu.split(',')[0];
                            const isSelected = app.search.currentExactPrefix === prefix;
                            return `<div class="filter-item ${isSelected ? 'selected' : ''}" onclick="app.search.setExactRoute('${prefix}', '${p.ten}')">
                                <span>${p.ten}</span> <i class="fa-solid fa-check ${isSelected ? '' : 'opacity-0'} check-icon"></i>
                            </div>`;
                        }).join('');
                    const pgMenu = document.getElementById('exact-route-page-menu');
                    if (pgMenu) pgMenu.innerHTML = renderHtml;
                },
                setExactRoute: (prefix, name = 'Toàn quốc') => {
                    app.search.currentExactPrefix = prefix;
                    app.search.currentExactProvName = prefix ? name : null;
                    document.getElementById('exact-route-page-menu')?.classList.remove('active');
                    app.search.syncExactUI(prefix, prefix ? name : null);
                    if (window.location.pathname.includes('/search')) {
                        app.handleSearch(true);
                    }
                },
                syncExactUI: (prefix, explicitName = null) => {
                    app.search.currentExactPrefix = prefix || '';
                    let provName = 'Toàn quốc'; 
                    if (explicitName && explicitName !== 'Toàn quốc') {
                        provName = explicitName;
                        app.search.currentExactProvName = explicitName;
                    } else if (prefix && app.utils.provinceData) {
                        const prov = app.utils.provinceData.find(p => {
                            const k = Array.isArray(p.ky_hieu) ? p.ky_hieu : p.ky_hieu.split(',');
                            return k.map(s => s.trim()).includes(prefix);
                        });
                        if (prov) {
                            provName = prov.ten;
                            app.search.currentExactProvName = prov.ten;
                        }
                    } else {
                        app.search.currentExactProvName = null;
                    }
                    const pgLabel = document.getElementById('exact-route-page-label');
                    if (pgLabel) {
                        pgLabel.innerText = provName;
                        const btn = pgLabel.parentElement;
                        if (prefix) {
                            btn.className = "py-1.5 px-3 md:py-2 md:px-3.5 text-[11px] md:text-xs font-bold text-white bg-black border border-black rounded-md transition-all duration-200 flex items-center justify-center max-w-[140px] shadow-md cursor-pointer hover:bg-gray-800";
                        } else {
                            btn.className = "py-1.5 px-3 md:py-2 md:px-3.5 text-[11px] md:text-xs font-semibold text-foreground bg-card border border-border hover:border-gray-400 hover:text-foreground hover:bg-accent rounded-md transition-all duration-200 flex items-center justify-center max-w-[140px] shadow-sm cursor-pointer";
                        }
                    }
                    app.search.initExactRouteMenu();
                },
                toggleFilter: (menuId = 'search-filter-menu') => {
                    document.getElementById(menuId).classList.toggle('active');
                },
                setFilter: (filter, triggerSearch = true) => {
                    app.currentFilter = filter;
                    document.querySelectorAll('.filter-menu .filter-item').forEach(item => {
                        const itemFilter = item.getAttribute('data-filter');
                        const checkIcon = item.querySelector('.check-icon');
                        if (itemFilter === filter) {
                            item.classList.add('selected');
                            if (checkIcon) checkIcon.classList.remove('opacity-0');
                        } else {
                            item.classList.remove('selected');
                            if (checkIcon) checkIcon.classList.add('opacity-0');
                        }
                    });
                    document.querySelectorAll('.filter-menu').forEach(m => m.classList.remove('active'));
                    app.search.renderAdvancedFilterChips();
                    const pageExact = document.getElementById('exact-route-page-box');
                    const ctrlKHeader = document.getElementById('header-ctrl-k');
                    const ctrlKPage = document.getElementById('page-search-ctrl-k');
                    if (filter === 'route') {
                        if (pageExact) pageExact.classList.remove('hidden');
                        if (ctrlKHeader) ctrlKHeader.classList.add('!hidden');
                        if (ctrlKPage) ctrlKPage.classList.add('!hidden');
                        if (app.utils.provinceData && app.utils.provinceData.length > 0) app.search.initExactRouteMenu();
                        const hInp = document.getElementById('search-input');
                        const pInp = document.getElementById('page-search-input');
                        if(hInp) hInp.placeholder = 'Tìm kiếm...';
                        if(pInp) pInp.placeholder = 'Tìm kiếm...';
                    } else {
                        if (pageExact) pageExact.classList.add('hidden');
                        if (filter !== 'advanced') {
                            if (ctrlKHeader) ctrlKHeader.classList.remove('!hidden');
                            if (ctrlKPage) ctrlKPage.classList.remove('!hidden');
                            app.search.currentExactPrefix = ''; 
                            app.search.syncExactUI('');
                            const hInp = document.getElementById('search-input');
                            const pInp = document.getElementById('page-search-input');
                            if(hInp) hInp.placeholder = 'Tìm kiếm...';
                            if(pInp) pInp.placeholder = 'Tìm kiếm...';
                        }
                    }
                    if (filter === 'advanced') {
                        if (ctrlKHeader) ctrlKHeader.classList.add('!hidden');
                        if (ctrlKPage) ctrlKPage.classList.add('!hidden');
                        const hInp = document.getElementById('search-input');
                        const pInp = document.getElementById('page-search-input');
                        if(hInp) { hInp.placeholder = ''; hInp.value = ''; }
                        if(pInp) { pInp.placeholder = ''; pInp.value = ''; }
                    }
                    if (filter === 'advanced' && triggerSearch && (!app.search.advancedFilters || app.search.advancedFilters.length === 0)) {
                        app.search.openAdvancedFilterModal();
                        return;
                    }
                    if (triggerSearch) {
                        app.handleSearch(true);
                    }
                },
                triggerAdvSuggestion: async (query) => {
                    const box = document.getElementById('adv-filter-suggestions');
                    const fieldKey = document.getElementById('adv-field-select').value;
                    if (!app.suggestionTimeouts) app.suggestionTimeouts = {};
                    if (app.suggestionTimeouts['adv']) clearTimeout(app.suggestionTimeouts['adv']);
                    if (!fieldKey || query.length < 1) {
                        if (box) box.classList.remove('active');
                        return;
                    }
                    const supportedFields = ['license_plate', 'route_no', 'operator', 'model', 'location', 'camera_model', 'uploader'];
                    if (!supportedFields.includes(fieldKey)) {
                        if (box) box.classList.remove('active');
                        return;
                    }
                    app.suggestionTimeouts['adv'] = setTimeout(async () => {
                        if (app.suggestionControllers && app.suggestionControllers['adv']) app.suggestionControllers['adv'].abort();
                        const controller = new AbortController();
                        if (!app.suggestionControllers) app.suggestionControllers = {};
                        app.suggestionControllers['adv'] = controller;
                        try {
                            let table = 'photos';
                            let col = fieldKey;
                            let selectStr = col;
                            if (fieldKey === 'license_plate') {
                                table = 'vehicles';
                                selectStr = 'license_plate, note, photos(status)';
                            } else if (fieldKey === 'uploader') {
                                table = 'profiles';
                                col = 'username';
                                selectStr = 'username';
                            }
                            let sbQuery = window.sb.from(table).select(selectStr);
                            if (table === 'photos') {
                                sbQuery = sbQuery.eq('status', 'approved').not(col, 'is', null).neq(col, '').neq(col, '---');
                            }
                            let normalizedQuery = query.toLowerCase().trim();
                            if (fieldKey === 'license_plate') normalizedQuery = app.utils.normalizePlateQuery(normalizedQuery);
                            sbQuery = sbQuery.ilike(col, `%${normalizedQuery}%`);
                            const { data } = await sbQuery.limit(30).abortSignal(controller.signal);
                            if (data && data.length > 0) {
                                const uniqueVals = new Set();
                                if (table === 'vehicles') {
                                    const noPhotoPlates = data.filter(v => !(v.photos || []).some(p => p.status === 'approved')).map(v => v.license_plate);
                                    let histSet = new Set();
                                    if (noPhotoPlates.length > 0) {
                                        const { data: hRows } = await window.sb.from('vehicle_history').select('license_plate').in('license_plate', noPhotoPlates);
                                        if (hRows) hRows.forEach(r => histSet.add(r.license_plate));
                                    }
                                    data.forEach(item => {
                                        const hasApproved = (item.photos || []).some(p => p.status === 'approved');
                                        if (!hasApproved && !histSet.has(item.license_plate)) return;
                                        if (item.license_plate) uniqueVals.add(String(item.license_plate));
                                    });
                                } else {
                                    data.forEach(item => {
                                        if (item[col]) uniqueVals.add(String(item[col]));
                                    });
                                }
                                const valList = Array.from(uniqueVals).slice(0, 10);
                                if (valList.length > 0) {
                                    const html = valList.map(v => {
                                        let safeRawJS = v.replace(/'/g, "\\'").replace(/"/g, '\\"');
                                        let clickAction = `document.getElementById('adv-filter-value').value = '${safeRawJS}'; document.getElementById('adv-filter-suggestions').classList.remove('active');`;
                                        return `<div class="filter-item flex items-center p-2.5 rounded-lg cursor-pointer hover:bg-black/5 text-sm transition-colors text-foreground" onmousedown="event.preventDefault(); ${clickAction}">
                                            <span class="font-bold">${v}</span>
                                        </div>`;
                                    }).join('');
                                    if (box) {
                                        box.innerHTML = `<div class="p-1.5 flex flex-col gap-1 custom-scrollbar max-h-60 overflow-y-auto bg-white/70 backdrop-blur-xl border border-white/60 rounded-xl shadow-lg">${html}</div>`;
                                        box.classList.add('active');
                                    }
                                } else {
                                    if (box) box.classList.remove('active');
                                }
                            } else {
                                if (box) box.classList.remove('active');
                            }
                        } catch (err) {
                            if (err.name !== 'AbortError') {
                                console.error('Adv suggestion error:', err);
                            }
                        }
                    }, 250);
                },
                triggerMainSuggestion: async (query, inputId = 'search-input', sugId = 'main-search-suggestions') => {
                    const box = document.getElementById(sugId);
                    if (!app.suggestionRequestIds) app.suggestionRequestIds = {};
                    const curReqId = (app.suggestionRequestIds[inputId] || 0) + 1;
                    app.suggestionRequestIds[inputId] = curReqId;
                    if (app.suggestionControllers && app.suggestionControllers[inputId]) {
                        app.suggestionControllers[inputId].abort();
                        app.suggestionControllers[inputId] = null;
                    }
                    if (app.suggestionTimeouts[inputId]) clearTimeout(app.suggestionTimeouts[inputId]);
                    if (query.length < 1) {
                        if (box) {
                            box.innerHTML = '';
                            box.classList.remove('active');
                        }
                        return;
                    }
                    app.suggestionTimeouts[inputId] = setTimeout(async () => {
                        if (app.suggestionControllers && app.suggestionControllers[inputId]) app.suggestionControllers[inputId].abort();
                        const controller = new AbortController();
                        if (!app.suggestionControllers) app.suggestionControllers = {};
                        app.suggestionControllers[inputId] = controller;
                        const thisReqId = curReqId;
                        try {
                            const filter = app.currentFilter;
                            let results = [];
                            let normalizedQuery = query.toLowerCase()
                                .replace(/vin bus/g, 'vinbus')
                                .replace(/thanh buoi/g, 'thành bưởi')
                                .replace(/phuong trang/g, 'phương trang');
                            const searchWords = normalizedQuery.trim().split(/\s+/).filter(w => w.length > 0);
                            const fetchSugs = async (table, col, label) => {
                                let selectStr = col;
                                if (table === 'vehicles') {
                                    if (col === 'license_plate') {
                                        selectStr = `${col}, note, photos(status, profiles(ban_status)${app.preference.current !== 'both' ? ', type' : ''})`;
                                    } else {
                                        selectStr = `${col}, photos!inner(status, profiles!inner(ban_status)${app.preference.current !== 'both' ? ', type' : ''})`;
                                    }
                                }
                                if (table === 'photos') {
                                    if (col === 'route_no') selectStr = 'route_no, borrowed_route, license_plate, profiles!inner(ban_status)';
                                    else selectStr = `${col}, profiles!inner(ban_status)`;
                                }
                                let sbQuery = window.sb.from(table).select(selectStr);
                                if (table === 'photos') {
                                    sbQuery = sbQuery.eq('status', 'approved').filter('profiles.ban_status->>banned', 'neq', 'true').not(col, 'is', null).neq(col, '').neq(col, '---');
                                } else if (table === 'vehicles' && col !== 'license_plate') {
                                    sbQuery = sbQuery.eq('photos.status', 'approved').filter('photos.profiles.ban_status->>banned', 'neq', 'true');
                                }
                                searchWords.forEach(word => {
                                    if (col === 'license_plate') sbQuery = sbQuery.ilike(col, `%${app.utils.normalizePlateQuery(word)}%`);
                                    else sbQuery = sbQuery.ilike(col, `%${word}%`);
                                });
                                if (table !== 'vehicles' || col !== 'license_plate') {
                                    sbQuery = app.preference.applyFilter(sbQuery, table);
                                }
                                let data = [];
                                if (table === 'photos' && col === 'operator') {
                                    let infoQuery = window.sb.from('operator_info').select('operator_name');
                                    searchWords.forEach(word => { infoQuery = infoQuery.ilike('operator_name', `%${word}%`); });
                                    const [infoRes, photoRes] = await Promise.all([
                                        infoQuery.limit(30).abortSignal(controller.signal),
                                        sbQuery.limit(30).abortSignal(controller.signal)
                                    ]);
                                    if (photoRes.data) data = data.concat(photoRes.data);
                                    const { data: allOpsForSug } = await window.sb.from('operator_info').select('parent_operator');
                                    const parentMapForSug = new Map();
                                    if (allOpsForSug) {
                                        allOpsForSug.forEach(op => {
                                            if (op.parent_operator) {
                                                op.parent_operator.split(';').forEach(p => {
                                                    const orig = p.trim();
                                                    if (orig) parentMapForSug.set(app.utils.normOperator(orig).toLowerCase(), orig);
                                                });
                                            }
                                        });
                                    }
                                    parentMapForSug.forEach((origName, normKey) => {
                                        const matches = searchWords.every(w => origName.toLowerCase().includes(w));
                                        if (matches) {
                                            data.push({ operator: origName });
                                        }
                                    });
                                } else {
                                    const res = await sbQuery.limit(30).abortSignal(controller.signal);
                                    data = res.data;
                                }
                                if (data) {
                                    if (col === 'route_no') {
                                        const routeProvSet = new Set();
                                        const routeResults = [];
                                        data.forEach(item => {
                                            const r = item.route_no;
                                            if (!r) return;
                                            let prov = item.borrowed_route ? item.borrowed_route.split(' - ')[1] : '';
                                            if (prov === 'Không xác định') prov = '';
                                            if (!prov && item.license_plate) {
                                                const extractedProv = app.utils.getProvinceFromPlate(item.license_plate);
                                                if (extractedProv && extractedProv !== 'Không xác định' && extractedProv !== 'Biển tạm') prov = extractedProv;
                                            }
                                            const key = r + '|' + prov;
                                            if (!routeProvSet.has(key)) {
                                                routeProvSet.add(key);
                                                let prefix = '';
                                                try {
                                                    if (prov && app.utils.provinceData) {
                                                        const provData = app.utils.provinceData.find(p => p.ten === prov);
                                                        if (provData && provData.ky_hieu) prefix = Array.isArray(provData.ky_hieu) ? String(provData.ky_hieu[0]).trim() : String(provData.ky_hieu).split(',')[0].trim();
                                                    }
                                                } catch (e) { }
                                                routeResults.push({ text: prov ? `${r} (BKS ${prov})` : r, label: label, prefix: prefix, rawRoute: r });
                                            }
                                        });
                                        return routeResults;
                                    }
                                    let vals = data.map(item => (item[col] || '').toString().trim()).filter(Boolean);
                                    if (col === 'operator') {
                                        const seen = new Map();
                                        vals.forEach(v => {
                                            const key = app.utils.normOperator(v).toLowerCase();
                                            if (!seen.has(key)) seen.set(key, app.utils.normOperator(v));
                                        });
                                        vals = [...seen.values()];
                                    } else {
                                        vals = [...new Set(vals)];
                                    }
                                    if (col === 'license_plate') {
                                        const prefType = app.preference.current;
                                        const noPhotoPlates = data.filter(v => !(v.photos || []).some(p => p.status === 'approved')).map(v => v.license_plate);
                                        let histSet = new Set();
                                        if (noPhotoPlates.length > 0) {
                                            const { data: hRows } = await window.sb.from('vehicle_history').select('license_plate').in('license_plate', noPhotoPlates);
                                            if (hRows) hRows.forEach(r => histSet.add(r.license_plate));
                                        }
                                        const resolvedList = [];
                                        data.forEach(v => {
                                            const hasApproved = (v.photos || []).some(p => p.status === 'approved' && !p.profiles?.ban_status?.banned && (prefType === 'both' || p.type === prefType));
                                            if (!hasApproved && !histSet.has(v.license_plate)) return;
                                            if (v.license_plate) resolvedList.push(v.license_plate.trim());
                                        });
                                        const basePlates = resolvedList.filter(p => !/-\d+$/.test(p));
                                        const uniqueBases = [...new Set(basePlates.map(p => p.replace(/-\d+$/, '')))];
                                        return uniqueBases.map(val => ({ text: val, label }));
                                    }
                                    return vals.map(val => ({ text: val, label }));
                                }
                                return [];
                            };
                            if (filter === 'all') {
                                const [plates, routes, ops, models] = await Promise.all([
                                    fetchSugs('vehicles', 'license_plate', 'BKS'),
                                    fetchSugs('photos', 'route_no', 'Tuyến'),
                                    fetchSugs('photos', 'operator', 'Đơn vị vận hành'),
                                    fetchSugs('vehicles', 'model', 'Dòng xe')
                                ]);
                                let out = [];
                                let pools = [ { data: plates, limit: 4 }, { data: routes, limit: 2 }, { data: ops, limit: 2 }, { data: models, limit: 2 } ];
                                pools.forEach(p => { p.added = p.data.slice(0, p.limit); out.push(...p.added); p.remain = p.data.slice(p.limit); });
                                let slotsLeft = 10 - out.length;
                                if (slotsLeft > 0) {
                                    for (let p of pools) {
                                        if (slotsLeft <= 0) break;
                                        if (p.remain.length > 0) {
                                            let toAdd = p.remain.slice(0, slotsLeft);
                                            out.push(...toAdd);
                                            slotsLeft -= toAdd.length;
                                        }
                                    }
                                }
                                results = out;
                            } else if (filter === 'plate') results = await fetchSugs('vehicles', 'license_plate', 'BKS');
                            else if (filter === 'route') results = await fetchSugs('photos', 'route_no', 'Tuyến');
                            else if (filter === 'operator') results = await fetchSugs('photos', 'operator', 'Đơn vị vận hành');
                            else if (filter === 'model') results = await fetchSugs('vehicles', 'model', 'Dòng xe');
                            else if (filter === 'location') results = await fetchSugs('photos', 'location', 'Vị trí');
                            else if (filter === 'camera') results = await fetchSugs('photos', 'camera_model', 'Thiết bị');
                            else if (filter === 'uploader') {
                                let sbQuery = window.sb.from('profiles').select('username, ban_status').filter('ban_status->>banned', 'neq', 'true');
                                searchWords.forEach(word => { sbQuery = sbQuery.ilike('username', `%${word}%`); });
                                const { data } = await sbQuery.limit(5).abortSignal(controller.signal);
                                if (data) results = [...new Set(data.filter(item => !app.utils.formatProfileDisplay(item).isBanned).map(item => item.username).filter(Boolean))].map(val => ({ text: val, label: 'Người đăng' }));
                            }
                            if (app.suggestionRequestIds?.[inputId] !== thisReqId) return;
                            const currentVal = document.getElementById(inputId)?.value.trim() || '';
                            if (currentVal !== query.trim()) return;
                            if (results.length > 0) {
                                // GỌI HÀM SẮP XẾP ĐỐI TƯỢNG {text, label}
                                results = app.utils.sortMatchesByRelevance(results, query, item => item.text);

                                const labelToFilter = { 'BKS': 'plate', 'Tuyến': 'route', 'Đơn vị vận hành': 'operator', 'Dòng xe': 'model', 'Vị trí': 'location', 'Thiết bị': 'camera', 'Người đăng': 'uploader' };
                                box.innerHTML = results.slice(0, 10).map(item => {
                                    const safeText = app.utils.cleanText(item.text);
                                    const safeJS = item.text.replace(/'/g, "\\'").replace(/"/g, '&quot;');
                                    let displayHTML = safeText;
                                    if (searchWords.length > 0) {
                                        const escapedWords = searchWords.map(w => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
                                        const regex = new RegExp(`(${escapedWords})`, 'gi');
                                        displayHTML = safeText.replace(regex, '<strong class="font-extrabold">$1</strong>');
                                    }
                                    const labelHTML = (filter === 'all' || item.label.includes('(')) ? `<div class=\"text-[10px] text-muted-foreground font-normal mt-0.5\">${item.label}</div>` : '';
                                    let filterKey = filter;
                                    if (item.label && item.label.startsWith('Tuyến')) filterKey = 'route';
                                    else if (labelToFilter[item.label]) filterKey = labelToFilter[item.label];
                                    const safeRawJS = (item.rawRoute || item.text).replace(/'/g, "\\'").replace(/"/g, '&quot;');
                                    let setPrefixAction = `app.search.syncExactUI('');`;
                                    if (filterKey === 'route' && item.prefix) {
                                        setPrefixAction = `app.search.syncExactUI('${item.prefix}');`;
                                    }
                                    let clickAction = `document.getElementById('${inputId}').value = '${safeRawJS}'; document.getElementById('${sugId}').classList.remove('active'); app.search.setFilter('${filterKey}', false); ${setPrefixAction} app.handleSearch(true, '${inputId}');`;
                                    return `<div class="suggestion-item border-b border-border last:border-0" onmousedown="event.preventDefault(); ${clickAction}">
                                        <div class="text-[13px] text-foreground font-medium leading-snug break-words whitespace-normal">${displayHTML}</div>
                                        ${labelHTML}
                                    </div>`;
                                }).join('');
                                box.classList.add('active');
                            } else {
                                box.classList.remove('active');
                            }
                        } catch (e) {
                            if (e.name !== 'AbortError') console.log("Main search suggestion error:", e);
                        }
                    }, 300);
                },
                renderPopularVehicles: async () => {
                    const grid = document.getElementById('search-photo-grid');
                    if (!grid) return;
                    const profileCards = document.getElementById('search-profile-cards');
                    if (profileCards) { profileCards.innerHTML = ''; profileCards.classList.add('hidden'); }
                    document.getElementById('load-more-cards-container')?.classList.add('hidden');
                    document.getElementById('search-load-more-container')?.classList.add('hidden');
                    document.getElementById('search-count-container')?.classList.add('hidden');

                    grid.innerHTML = `
                        <div class="col-span-full py-12 flex flex-col items-center justify-center text-muted-foreground gap-2">
                            <i class="fa-solid fa-circle-notch fa-spin text-2xl"></i>
                            <span class="text-xs font-medium">Đang tải thông tin...</span>
                        </div>
                    `;

                    const prefFilter = app.preference ? app.preference.current : 'both';
                    const cacheKey = `vnbus_trending_24h_${prefFilter}`;
                    let items = (Array.isArray(app.topPhotosCache) && app.topPhotosCache.length > 0 && app.topPhotosCachePref === prefFilter)
                        ? app.topPhotosCache
                        : null;

                    if (!items) {
                        try {
                            const cachedRaw = sessionStorage.getItem(cacheKey);
                            if (cachedRaw) {
                                const cached = JSON.parse(cachedRaw);
                                if (cached && Array.isArray(cached.data) && cached.data.length > 0 && (Date.now() - cached.ts) < 300000) {
                                    items = cached.data;
                                    app.topPhotosCache = items;
                                    app.topPhotosCachePref = prefFilter;
                                }
                            }
                        } catch (e) {}
                    }

                    if (!items) {
                        try {
                            const { data: trendingData, error: trendingErr } = await window.sb.rpc('get_trending_photos_24h', {
                                filter_type: prefFilter,
                                limit_num: 5
                            });
                            if (!trendingErr && trendingData && trendingData.length > 0) items = trendingData;
                        } catch (e) {}

                        if (!items) {
                            let topQuery = window.sb
                                .from('photos')
                                .select('id, url, license_plate, operator, route_no, views, profiles!inner(id, username, role, subroles, ban_status)')
                                .eq('status', 'approved')
                                .filter('profiles.ban_status->>banned', 'neq', 'true')
                                .order('views', { ascending: false, nullsFirst: false })
                                .limit(5);
                            if (app.preference && app.preference.applyFilter) topQuery = app.preference.applyFilter(topQuery);
                            const { data: fallbackPhotos } = await topQuery;
                            items = fallbackPhotos || [];
                        }
                        if (items && items.length > 0) {
                            app.topPhotosCache = items;
                            app.topPhotosCachePref = prefFilter;
                            try { sessionStorage.setItem(cacheKey, JSON.stringify({ ts: Date.now(), data: items })); } catch (e) {}
                        }
                    }

                    if (!items || items.length === 0) {
                        grid.innerHTML = '<div class="col-span-full text-center py-10 text-muted-foreground"><i class="fa-solid fa-magnifying-glass mr-1"></i> Nhập từ khóa để tìm kiếm...</div>';
                        return;
                    }

                    const renderTile = (p, idx, isMain) => {
                        const rawPlate = app.utils.cleanText(p.license_plate || '');
                        const safeDisplayPlate = app.utils.displayPlate(rawPlate);
                        const safeAttrPlate = rawPlate.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/"/g, '&quot;');
                        let opName = app.utils.cleanText(p.operator || 'Đang cập nhật');
                        if (p.route_no && p.route_no.trim() === 'Dừng hoạt động') opName = 'Dừng hoạt động';
                        const imgUrl = app.utils.getProxiedUrl(p.url, isMain ? 'main.jpg' : 'sub.jpg', isMain ? 'full' : 'thumb');

                        if (isMain) {
                            return `
                                <div onclick="app.views.loadVehiclePage('${safeAttrPlate}')" class="img-wrapper w-full md:w-3/5 relative group cursor-pointer bg-muted rounded-md overflow-hidden border border-border hover:-translate-y-1 hover:shadow-lg transition-all duration-300" style="min-height: 404px;">
                                    <div class="img-spinner absolute inset-0 flex items-center justify-center text-muted-foreground z-0">
                                        <i class="fa-solid fa-circle-notch fa-spin text-3xl"></i>
                                    </div>
                                    <img fetchpriority="high" decoding="async" src="${imgUrl}"
                                         onload="app.utils.handleImgLoad(this)"
                                         onerror="app.utils.fallbackHeroImage(this, 'topPhotosCache', 0)"
                                         class="absolute inset-0 w-full h-full object-cover object-center block transition-all duration-700 opacity-0 z-10">
                                    <div class="absolute bottom-0 left-0 w-full bg-gradient-to-t from-black/85 via-black/50 to-transparent p-4 pt-14 pointer-events-none z-20 flex flex-col gap-1" style="z-index: 20;">
                                        <p class="text-white font-bold text-xl tracking-tight hero-main-text pointer-events-auto leading-tight truncate" style="text-shadow: 0 2px 4px rgba(0,0,0,0.95);">${safeDisplayPlate}</p>
                                        <p class="text-white text-xs hero-main-views pointer-events-auto truncate leading-tight font-medium" style="text-shadow: 0 1px 3px rgba(0,0,0,0.95);">${opName}</p>
                                    </div>
                                </div>
                            `;
                        }
                        return `
                            <div onclick="app.views.loadVehiclePage('${safeAttrPlate}')" class="img-wrapper relative group cursor-pointer h-[196px] bg-muted rounded-md overflow-hidden border border-border hover:-translate-y-1 hover:shadow-lg transition-all duration-300">
                                <div class="img-spinner absolute inset-0 flex items-center justify-center text-muted-foreground z-0">
                                    <i class="fa-solid fa-circle-notch fa-spin text-2xl"></i>
                                </div>
                                <img decoding="async" src="${imgUrl}"
                                     onload="app.utils.handleImgLoad(this)"
                                     onerror="app.utils.fallbackHeroImage(this, 'topPhotosCache', ${idx})"
                                     class="absolute inset-0 w-full h-full object-cover transition-all duration-500 opacity-0 z-10">
                                <div class="absolute bottom-0 left-0 w-full bg-gradient-to-t from-black/85 via-black/40 to-transparent p-2.5 pt-8 pointer-events-none z-20 flex flex-col gap-0.5" style="z-index: 20;">
                                    <p class="text-white font-bold text-xs tracking-tight truncate leading-none hero-sub-text" style="text-shadow: 0 1px 3px rgba(0,0,0,0.95);">${safeDisplayPlate}</p>
                                    <p class="text-gray-200 text-[10px] truncate leading-none hero-sub-views" style="text-shadow: 0 1px 2px rgba(0,0,0,0.95);">${opName}</p>
                                </div>
                            </div>
                        `;
                    };

                    const buildHistorySection = () => {
                        let recents = [];
                        try { recents = JSON.parse(localStorage.getItem('vnbus_recent_searches') || '[]'); } catch (e) {}
                        if (!Array.isArray(recents) || recents.length === 0) return '';
                        const rows = recents.map((r, idx) => {
                            const safeText = app.utils.escapeHtml(r.query || '');
                            const safeRawJS = String(r.query || '').replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/"/g, '&quot;');
                            const safeFilter = String(r.filter || 'all').replace(/[^a-z_]/gi, '');
                            const safePrefix = String(r.prefix || '').replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/"/g, '&quot;');
                            const setPrefixAction = safePrefix ? `app.search.syncExactUI('${safePrefix}');` : `app.search.syncExactUI('');`;
                            const clickAction = `const pInp=document.getElementById('page-search-input'); if(pInp) pInp.value='${safeRawJS}'; app.search.setFilter('${safeFilter}', false); ${setPrefixAction} app.handleSearch(true, 'page-search-input');`;
                            return `
                                <div onclick="${clickAction}" class="group flex items-center justify-between gap-3 px-4 py-3 rounded-lg border border-border bg-card text-sm font-medium text-foreground hover:bg-accent transition-colors cursor-pointer">
                                    <div class="flex items-center gap-3 min-w-0">
                                        <i class="fa-solid fa-clock-rotate-left text-sm text-muted-foreground shrink-0"></i>
                                        <span class="truncate">${safeText}</span>
                                    </div>
                                    <button type="button" onclick="event.stopPropagation(); app.search.removeRecentSearch(${idx})" aria-label="Xóa" class="w-7 h-7 rounded-md flex items-center justify-center text-muted-foreground hover:text-red-500 transition-colors shrink-0">
                                        <i class="fa-solid fa-xmark text-xs"></i>
                                    </button>
                                </div>
                            `;
                        }).join('');

                        return `
                            <div id="search-history-section" class="col-span-full mb-6">
                                <div class="flex items-center justify-between gap-2 mb-3">
                                    <h3 class="font-bold text-sm uppercase text-foreground tracking-wide flex items-center gap-1.5"><i class="fa-solid fa-clock-rotate-left text-muted-foreground"></i> Lịch sử tìm kiếm</h3>
                                    <button type="button" onclick="app.search.clearRecentSearches()" class="text-xs font-medium text-muted-foreground hover:text-red-500 transition-colors inline-flex items-center gap-1 px-2 py-1 rounded-md border border-transparent">
                                        <i class="fa-solid fa-trash text-[11px]"></i> Xóa tất cả
                                    </button>
                                </div>
                                <div class="flex flex-col gap-2">
                                    ${rows}
                                </div>
                            </div>
                        `;
                    };

                    const list = items.slice(0, 5);
                    const mainHtml = renderTile(list[0], 0, true);
                    const subHtml = list.slice(1).map((p, i) => renderTile(p, i + 1, false)).join('');
                    const historyHtml = buildHistorySection();

                    grid.innerHTML = `
                        ${historyHtml}
                        <div class="col-span-full mb-8 bg-card border border-border rounded-xl p-4 shadow-sm">
                            <h3 class="font-bold text-sm uppercase text-foreground tracking-wide mb-3 flex items-center gap-1.5"><i class="fa-solid fa-fire text-muted-foreground"></i> Phổ biến gần đây</h3>
                            <div class="flex flex-col md:flex-row gap-3">
                                ${mainHtml}
                                <div class="w-full md:w-2/5 grid grid-cols-2 gap-3">
                                    ${subHtml}
                                </div>
                            </div>
                        </div>
                    `;
                },
                removeRecentSearch: (idx) => {
                    try {
                        let recents = JSON.parse(localStorage.getItem('vnbus_recent_searches') || '[]');
                        if (Array.isArray(recents)) {
                            recents.splice(idx, 1);
                            localStorage.setItem('vnbus_recent_searches', JSON.stringify(recents));
                        }
                    } catch (e) {}
                    app.search.renderPopularVehicles();
                },
                clearRecentSearches: () => {
                    localStorage.removeItem('vnbus_recent_searches');
                    app.search.renderPopularVehicles();
                },
                clearInputAndReset: () => {
                    app.searchToken = Date.now();
                    const pInp = document.getElementById('page-search-input');
                    if (pInp) pInp.value = '';
                    document.getElementById('page-search-suggestions')?.classList.remove('active');
                    document.getElementById('btn-page-clear-search')?.classList.add('hidden');
                    app.search.advancedFilters = [];
                    app.search.setFilter('all', false);
                    if (typeof app.search.syncExactUI === 'function') app.search.syncExactUI('');
                    if (typeof app.search.renderAdvancedFilterChips === 'function') {
                        app.search.renderAdvancedFilterChips();
                    }
                    app.lastSearchQuery = null;
                    app.lastSearchFilter = null;
                    app.lastSearchPrefix = null;
                    app.lastAdvancedFiltersStr = null;
                    app.lastSearchUrl = null;
                    app.currentViewMode = 'search';
                    document.title = 'Tìm kiếm | VNBUSARCHIVE';
                    if (window.location.pathname !== '/search' || window.location.search) {
                        window.history.pushState({}, '', '/search');
                    }
                    app.search.renderPopularVehicles();
                    window.scrollTo(0, 0);
                    if (pInp) pInp.focus({ preventScroll: true });
                }
            }
});
