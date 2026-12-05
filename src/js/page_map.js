window.app = window.app || {};

app.map = {
    instance: null,
    drawnItems: null,
    zones: [],
    isAdmin: false,
    userDrawing: false,
    userDrawHandler: null,
    
    // Draft cho việc thêm mới
    currentDraftShapes: [],
    draftLayerGroup: null,

    async init() {
        await Promise.all([
            app.utils.ensureLeaflet(true),
            typeof SunCalc === 'undefined'
                ? app.utils.loadScript('https://cdnjs.cloudflare.com/ajax/libs/suncalc/1.9.0/suncalc.min.js')
                : Promise.resolve()
        ]);
        if (!this.instance) {
            this.initMap();
        } else {
            setTimeout(() => this.instance.invalidateSize(), 150);
        }
        this.startLocation();
        await this.checkPermission();
        await this.loadZones();
        this.updateTheme();
        
        const observer = new MutationObserver(() => this.updateTheme());
        observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    },

    initMap() {
        const mapContainer = document.getElementById('leaflet-map');
        if (!mapContainer) return;

        this.instance = L.map(mapContainer, {
            center: [16.047079, 108.206230],
            zoom: 6,
            zoomControl: false
        });

        L.control.zoom({ position: 'bottomright' }).addTo(this.instance);

        const isDark = document.documentElement.classList.contains('theme-dark');
        const savedType = localStorage.getItem('vnbus_map_type') || 'roadmap';
        let lyrs = (savedType === 'satellite') ? 'y' : 'm';
        
        this.tileLayer = L.tileLayer(`https://mt1.google.com/vt/lyrs=${lyrs}&x={x}&y={y}&z={z}`, {
            attribution: '&copy; Google Maps',
            maxZoom: 20
        }).addTo(this.instance);
        
        // Use ResizeObserver for bulletproof resizing
        const resizeObserver = new ResizeObserver(() => {
            if (this.instance) {
                this.instance.invalidateSize();
            }
        });
        resizeObserver.observe(mapContainer);

        this.drawnItems = new L.FeatureGroup();
        this.instance.addLayer(this.drawnItems);
        
        this.draftLayerGroup = new L.FeatureGroup();
        this.instance.addLayer(this.draftLayerGroup);

        this.instance.on(L.Draw.Event.CREATED, (event) => {
            const layer = event.layer;
            if (this.userDrawing) {
                // Thêm vào draft
                this.addDraftShape(layer);
                
                // Tắt chế độ vẽ
                this.userDrawing = false;
                if (this.userDrawHandler) {
                    this.userDrawHandler.disable();
                }
            }
        });
        
        const svgDefs = `
        <svg style="width:0;height:0;position:absolute;" aria-hidden="true" focusable="false">
          <defs>
            <pattern id="no-photo-pattern" patternUnits="userSpaceOnUse" width="10" height="10">
              <rect width="10" height="10" fill="rgba(239, 68, 68, 0.2)"/>
              <path d="M-1,1 l2,-2 M0,10 l10,-10 M9,11 l2,-2" stroke="rgba(239, 68, 68, 0.6)" stroke-width="1.5"/>
            </pattern>
            <pattern id="soft-lock-pattern" patternUnits="userSpaceOnUse" width="10" height="10">
              <rect width="10" height="10" fill="rgba(234, 179, 8, 0.2)"/>
              <path d="M-1,1 l2,-2 M0,10 l10,-10 M9,11 l2,-2" stroke="rgba(234, 179, 8, 0.7)" stroke-width="1.5"/>
            </pattern>
          </defs>
        </svg>
        `;
        document.body.insertAdjacentHTML('beforeend', svgDefs);
        
        const style = document.createElement('style');
        style.innerHTML = `
            .leaflet-interactive.no-photo-zone { fill: url(#no-photo-pattern) !important; fill-opacity: 1 !important; }
            .leaflet-interactive.soft-lock-zone { fill: url(#soft-lock-pattern) !important; fill-opacity: 1 !important; }
            .leaflet-popup-content-wrapper { background: #ffffff !important; color: #000000 !important; border-radius: 6px !important; border: 1px solid #18181b !important; box-shadow: none !important; padding: 0 !important; }
            .leaflet-popup-tip-container { display: none !important; }
            
            html.theme-dark .leaflet-popup-content-wrapper { background: #18181b !important; color: #ffffff !important; border-color: #ffffff !important; }
            
            /* Hide close button from Leaflet as it might be ugly, or style it */
            .leaflet-popup-close-button { color: inherit !important; font-weight: bold !important; }
        `;
        document.head.appendChild(style);

        this.setupPanelEvents();
        this.setupSearchEvents();
        this.setupSunEvents();
    },
    
    setupPanelEvents() {
        const menuBtn = document.getElementById('map-menu-btn');
        const menuDropdown = document.getElementById('map-menu-dropdown');
        const toggleTypeBtn = document.getElementById('map-toggle-type-btn');
        const addZoneBtn = document.getElementById('map-add-zone-btn');
        
        const closeBtn = document.getElementById('map-close-panel-btn');
        const panel = document.getElementById('map-zone-panel');
        const addShapeBtn = document.getElementById('map-panel-add-shape');
        const saveBtn = document.getElementById('map-panel-save-btn');
        
        if (menuBtn) {
            menuBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                const isOpen = menuDropdown.classList.contains('opacity-100');
                if (isOpen) {
                    menuDropdown.classList.remove('opacity-100', 'scale-100', 'pointer-events-auto');
                    menuDropdown.classList.add('opacity-0', 'scale-95', 'pointer-events-none');
                } else {
                    menuDropdown.classList.remove('opacity-0', 'scale-95', 'pointer-events-none');
                    menuDropdown.classList.add('opacity-100', 'scale-100', 'pointer-events-auto');
                }
            });
            
            document.addEventListener('click', (e) => {
                if (menuDropdown && !menuDropdown.contains(e.target) && !menuBtn.contains(e.target)) {
                    menuDropdown.classList.remove('opacity-100', 'scale-100', 'pointer-events-auto');
                    menuDropdown.classList.add('opacity-0', 'scale-95', 'pointer-events-none');
                }
            });
        }
        
        if (toggleTypeBtn) {
            toggleTypeBtn.addEventListener('click', () => {
                menuDropdown.classList.remove('opacity-100', 'scale-100', 'pointer-events-auto');
                menuDropdown.classList.add('opacity-0', 'scale-95', 'pointer-events-none');
                
                const savedType = localStorage.getItem('vnbus_map_type') || 'roadmap';
                const newType = (savedType === 'satellite') ? 'roadmap' : 'satellite';
                localStorage.setItem('vnbus_map_type', newType);
                this.updateTheme();
            });
        }
        
        if (addZoneBtn) {
            addZoneBtn.addEventListener('click', () => {
                menuDropdown.classList.remove('opacity-100', 'scale-100', 'pointer-events-auto');
                menuDropdown.classList.add('opacity-0', 'scale-95', 'pointer-events-none');
                
                if (!app.user) {
                    app.ui.showAlert('Vui lòng đăng nhập để bổ sung vùng cấm.', () => {
                        app.utils.navigate('/auth');
                    });
                    return;
                }
                
                if (!this.isAdmin) {
                    app.ui.showAlert('Tính năng vẫn đang phát triển và vẫn còn gặp lỗi trong thời gian này nên liên hệ để ban quản trị hỗ trợ thêm và quay lại sau.', () => {}, null, { isError: true });
                    return;
                }
                
                document.getElementById('map-panel-title').innerText = 'Thêm vùng cấm / lưu ý (Admin)';
                saveBtn.innerText = 'Lưu Trực Tiếp';
                this.setPanelLockType(false);
                
                // Ẩn nút xóa khi đang thêm mới
                const deleteBtn = document.getElementById('map-panel-delete-btn');
                if (deleteBtn) deleteBtn.classList.add('hidden');
                
                menuBtn.classList.add('hidden');
                panel.classList.remove('hidden');
                setTimeout(() => {
                    panel.classList.remove('scale-95', 'opacity-0');
                    panel.classList.add('scale-100', 'opacity-100');
                }, 10);
            });
        }
        
        if (closeBtn) {
            closeBtn.addEventListener('click', () => {
                panel.classList.remove('scale-100', 'opacity-100');
                panel.classList.add('scale-95', 'opacity-0');
                setTimeout(() => {
                    panel.classList.add('hidden');
                    if(menuBtn) menuBtn.classList.remove('hidden');
                }, 300);
                this.clearDrafts();
            });
        }
        
        if (addShapeBtn) {
            addShapeBtn.addEventListener('click', () => {
                const bounds = this.instance.getBounds();
                const center = bounds.getCenter();
                // create a small rectangle in the center (about 20% of map width/height)
                const rectBounds = this.instance.getBounds().pad(-0.25);
                const polyPoints = [
                    [rectBounds.getSouthWest().lat, rectBounds.getSouthWest().lng],
                    [rectBounds.getNorthWest().lat, rectBounds.getNorthWest().lng],
                    [rectBounds.getNorthEast().lat, rectBounds.getNorthEast().lng],
                    [rectBounds.getSouthEast().lat, rectBounds.getSouthEast().lng]
                ];
                
                const isSoft = !!this._currentPanelIsSoftLock;
                const poly = L.polygon(polyPoints, {
                    color: isSoft ? '#eab308' : '#ef4444',
                    weight: 2,
                    className: isSoft ? 'soft-lock-zone' : 'no-photo-zone'
                });
                
                this.addDraftShape(poly);
                
                if (!this.editHandler) {
                    this.editHandler = new L.EditToolbar.Edit(this.instance, {
                        featureGroup: this.draftLayerGroup
                    });
                }
                this.editHandler.enable();
                
                app.ui.toast('Đã thêm vùng chọn. Kéo chấm vuông để thay đổi kích thước, hoặc kéo vùng mờ để di chuyển.', 'info');
            });
        }
        
        if (saveBtn) {
            saveBtn.addEventListener('click', () => this.saveDrafts());
        }

        // Setup Soft Lock / Hard Lock toggle buttons
        const btnHard = document.getElementById('map-zone-type-hard');
        const btnSoft = document.getElementById('map-zone-type-soft');
        if (btnHard && btnSoft) {
            btnHard.addEventListener('click', () => this.setPanelLockType(false));
            btnSoft.addEventListener('click', () => this.setPanelLockType(true));
        }
    },

    isSoftLock(zone) {
        if (!zone) return false;
        if (zone.is_soft_lock === true) return true;
        const desc = zone.description || '';
        return desc.startsWith('[SOFT_LOCK]') || desc.includes('[SOFT_LOCK]');
    },

    cleanZoneDescription(desc) {
        if (!desc) return '';
        return desc.replace(/\[SOFT_LOCK\]\s*/g, '').trim();
    },

    setPanelLockType(isSoft) {
        this._currentPanelIsSoftLock = !!isSoft;
        const btnHard = document.getElementById('map-zone-type-hard');
        const btnSoft = document.getElementById('map-zone-type-soft');
        const descEl = document.getElementById('map-zone-type-desc');
        
        const activeClasses = ['border-black', 'bg-black', 'text-white', 'dark:border-white', 'dark:bg-white', 'dark:text-black'];
        const inactiveClasses = ['border-border', 'bg-card', 'text-foreground', 'hover:border-black', 'dark:border-gray-700', 'dark:bg-[#18181b]', 'dark:text-gray-300', 'dark:hover:border-white'];

        if (btnHard && btnSoft) {
            if (isSoft) {
                btnHard.classList.remove(...activeClasses);
                btnHard.classList.add(...inactiveClasses);
                btnSoft.classList.remove(...inactiveClasses);
                btnSoft.classList.add(...activeClasses);
                if (descEl) descEl.innerText = 'Vùng không khuyến cáo: Hiển thị màu vàng, cảnh báo người dùng nhưng KHÔNG chặn tải ảnh lên.';
            } else {
                btnSoft.classList.remove(...activeClasses);
                btnSoft.classList.add(...inactiveClasses);
                btnHard.classList.remove(...inactiveClasses);
                btnHard.classList.add(...activeClasses);
                if (descEl) descEl.innerText = 'Vùng cấm (Hard lock): Hiển thị màu đỏ, CHẶN hoàn toàn việc tải lên ảnh chụp tại đây.';
            }
        }

        // Cập nhật màu sắc cho các polygon đang vẽ/draft
        if (this.currentDraftShapes && this.currentDraftShapes.length > 0) {
            const color = isSoft ? '#eab308' : '#ef4444';
            const className = isSoft ? 'soft-lock-zone' : 'no-photo-zone';
            this.currentDraftShapes.forEach(shape => {
                if (shape.layer && shape.layer.setStyle) {
                    shape.layer.setStyle({ color: color, className: className });
                }
            });
        }
    },
    
    addDraftShape(layer) {
        const id = 'shape_' + Date.now();
        layer.draftId = id;
        this.draftLayerGroup.addLayer(layer);
        
        this.currentDraftShapes.push({
            id,
            layer
        });
        
        this.renderDraftList();
    },
    
    removeDraftShape(id) {
        const idx = this.currentDraftShapes.findIndex(s => s.id === id);
        if (idx !== -1) {
            const shape = this.currentDraftShapes[idx];
            this.draftLayerGroup.removeLayer(shape.layer);
            this.currentDraftShapes.splice(idx, 1);
            this.renderDraftList();
            
            // If empty, disable edit mode
            if (this.currentDraftShapes.length === 0 && this.editHandler) {
                this.editHandler.disable();
            }
        }
    },
    
    setupSearchEvents() {
        const form = document.getElementById('map-search-form');
        const input = document.getElementById('map-search-input');
        const resultsContainer = document.getElementById('map-search-results');
        const locateBtn = document.getElementById('map-locate-btn');

        if (!form || !input || !resultsContainer || !locateBtn) return;

        const performSearch = async (query) => {
            if (!query) {
                this.animateHide(resultsContainer);
                return;
            }
            
            try {
                resultsContainer.innerHTML = '<div class="p-3 text-sm text-muted-foreground text-center">Đang tìm kiếm...</div>';
                this.animateShow(resultsContainer);
                
                // Sử dụng API của Photon (Komoot) thay vì Nominatim để tránh lỗi block IP
                const response = await fetch(`https://photon.komoot.io/api/?q=${encodeURIComponent(query + ' vietnam')}&limit=5`);
                const data = await response.json();
                
                if (data && data.features && data.features.length > 0) {
                    resultsContainer.innerHTML = '';
                    
                    const searchIcon = L.divIcon({
                        className: 'custom-search-location',
                        html: '<div style="width: 14px; height: 14px; background-color: #ef4444; border: 2.5px solid white; border-radius: 50%; box-shadow: 0 0 4px rgba(0,0,0,0.4);"></div>',
                        iconSize: [14, 14],
                        iconAnchor: [7, 7],
                        popupAnchor: [0, -10]
                    });

                    data.features.forEach(item => {
                        const props = item.properties;
                        const displayName = props.name ? `${props.name}, ${props.city || props.state || ''}`.replace(/,\s*$/, '') : props.label || 'Không rõ tên';
                        
                        const div = document.createElement('div');
                        div.className = 'p-3 hover:bg-accent dark:hover:bg-[#27272a] cursor-pointer border-b border-border dark:border-gray-800 last:border-0 transition-colors flex items-center gap-3';
                        div.innerHTML = `
                            <div class="w-8 h-8 rounded-full bg-muted dark:bg-black border border-border dark:border-gray-700 flex items-center justify-center flex-shrink-0">
                                <i class="fa-solid fa-location-dot text-muted-foreground"></i>
                            </div>
                            <div class="flex-1 min-w-0">
                                <div class="font-bold text-sm text-foreground dark:text-white truncate">${app.utils.escapeHtml(props.name || 'Không rõ tên')}</div>
                                <div class="text-[11px] text-muted-foreground truncate">${app.utils.escapeHtml(displayName)}</div>
                            </div>
                        `;
                        div.onclick = () => {
                            // GeoJSON trả về [lon, lat]
                            const lon = parseFloat(item.geometry.coordinates[0]);
                            const lat = parseFloat(item.geometry.coordinates[1]);
                            this.instance.setView([lat, lon], 16);
                            this.animateHide(resultsContainer);
                            input.value = props.name || displayName;
                            
                            if (this.searchMarker) this.instance.removeLayer(this.searchMarker);
                            
                            const popupContent = `<div class="text-sm font-bold p-1 dark:text-white">${app.utils.escapeHtml(displayName)}</div>`;
                            this.searchMarker = L.marker([lat, lon], { icon: searchIcon }).addTo(this.instance);
                            
                            this.searchMarker.on('click', () => {
                                this.animateShow(document.getElementById('map-location-info'));
                            });
                            
                            this.showLocationInfo(props.name || 'Không có tên', displayName, lat, lon);
                        };
                        resultsContainer.appendChild(div);
                    });
                } else {
                    resultsContainer.innerHTML = '<div class="p-3 text-sm text-muted-foreground text-center">Không tìm thấy kết quả</div>';
                }
            } catch (error) {
                resultsContainer.innerHTML = '<div class="p-3 text-sm text-red-500 text-center">Lỗi tìm kiếm (Thử lại sau ít phút)</div>';
            }
        };

        form.addEventListener('submit', (e) => {
            e.preventDefault();
            performSearch(input.value.trim());
        });

        document.addEventListener('click', (e) => {
            if (!form.contains(e.target) && !resultsContainer.contains(e.target)) {
                this.animateHide(resultsContainer);
            }
        });

        // Vòng tròn xanh viền trắng
        const userIcon = L.divIcon({
            className: 'custom-user-location',
            html: '<div style="width: 14px; height: 14px; background-color: #2563eb; border: 2.5px solid white; border-radius: 50%; box-shadow: 0 0 4px rgba(0,0,0,0.4);"></div>',
            iconSize: [14, 14],
            iconAnchor: [7, 7]
        });

        // Vị trí người dùng sẽ được kích hoạt khi mở trang Bản đồ (startLocation)

        this.instance.on('locationfound', (e) => {
            this.userLocation = e.latlng;
            
            if (this.currentLocationMarker) {
                this.currentLocationMarker.setLatLng(e.latlng);
            } else {
                this.currentLocationMarker = L.marker(e.latlng, { icon: userIcon, zIndexOffset: 1000 }).addTo(this.instance);
                this.currentLocationMarker.on('click', () => {
                    const ll = this.currentLocationMarker.getLatLng();
                    this.showLocationInfo('Vị trí của tôi', `${ll.lat.toFixed(5)}, ${ll.lng.toFixed(5)}`, ll.lat, ll.lng);
                    // Đặt searchMarker về vị trí người dùng để sun direction hoạt động đúng
                    if (!this.searchMarker) {
                        this.searchMarker = L.marker(ll, { opacity: 0 }).addTo(this.instance);
                    } else {
                        this.searchMarker.setLatLng(ll);
                    }
                    this.currentLocationForSun = { lat: ll.lat, lon: ll.lng };
                });
            }
            
            const radius = Math.round(e.accuracy / 2);
            if (this.currentLocationCircle) {
                this.currentLocationCircle.setLatLng(e.latlng);
                this.currentLocationCircle.setRadius(radius);
            } else {
                this.currentLocationCircle = L.circle(e.latlng, radius, {
                    color: '#2563eb',
                    fillColor: '#3b82f6',
                    fillOpacity: 0.15,
                    weight: 0
                }).addTo(this.instance);
            }
            
            // Kiểm tra nếu người dùng đang ở trong vùng cấm
            const inZone = this.isPointInZones(e.latlng.lat, e.latlng.lng);
            if (inZone && inZone.id !== this._lastWarnedZoneId) {
                this._lastWarnedZoneId = inZone.id;
                app.ui.showAlert(
                    `Bạn đang ở trong khu vực <b>${app.utils.escapeHtml(inZone.name)}</b>.<br><br>Vui lòng tuân thủ quy định an ninh và nội quy tại địa điểm chụp. Để tác nghiệp an toàn, bạn nên di chuyển ra các điểm ngắm/vị trí công cộng lân cận ngoài ranh giới.`,
                    () => {}, null,
                    { title: 'Cảnh báo vùng cấm/hạn chế', isError: true, btnOkText: 'Đã hiểu' }
                );
            } else if (!inZone) {
                this._lastWarnedZoneId = null;
            }
            
            // Cập nhật currentLocationForSun nếu sun feature đang bật để sun marker đi theo vị trí người dùng
            if (this.sunEnabled) {
                this.currentLocationForSun = { lat: e.latlng.lat, lon: e.latlng.lng };
                const slider = document.getElementById('map-loc-sun-slider');
                this.updateSunDirection(slider ? slider.value : (new Date().getHours() * 60 + new Date().getMinutes()));
            }

            // Nếu người dùng đang chờ load từ nút locate
            if (this.isLocatingUser) {
                this.isLocatingUser = false;
                locateBtn.innerHTML = '<i class="fa-solid fa-location-crosshairs text-lg"></i>';
                locateBtn.disabled = false;
                this.instance.setView(e.latlng, 16);
            }
        });

        this.instance.on('locationerror', (e) => {
            console.warn("Lỗi vị trí:", e.message);
            if (this.isLocatingUser) {
                this.isLocatingUser = false;
                locateBtn.innerHTML = '<i class="fa-solid fa-location-crosshairs text-lg"></i>';
                locateBtn.disabled = false;
                app.ui.showAlert('Không thể lấy vị trí hiện tại. Hãy kiểm tra quyền truy cập vị trí trên thiết bị.');
            }
        });

        locateBtn.addEventListener('click', () => {
            if (this.userLocation) {
                this.instance.setView(this.userLocation, 16);
                return;
            }
            
            if (!navigator.geolocation) {
                app.ui.showAlert('Trình duyệt không hỗ trợ định vị.');
                return;
            }
            
            this.isLocatingUser = true;
            locateBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin text-lg"></i>';
            locateBtn.disabled = true;
            this.startLocation(true);
        });
    },

    startLocation(centerOnUser = false) {
        if (!this.instance) return;
        this.isWatchingLocation = true;
        try {
            this.instance.locate({
                watch: true,
                setView: centerOnUser,
                enableHighAccuracy: true,
                timeout: 30000,
                maximumAge: 10000
            });
        } catch (e) {
            console.warn("Lỗi khởi chạy định vị:", e);
        }
    },

    stopLocation() {
        if (!this.instance) return;
        this.isWatchingLocation = false;
        try {
            this.instance.stopLocate();
        } catch (e) {
            console.warn("Lỗi dừng định vị:", e);
        }
    },

    clearDrafts() {
        if (this.editHandler) {
            this.editHandler.disable();
        }
        this.draftLayerGroup.clearLayers();
        this.currentDraftShapes = [];
        this.renderDraftList();
        document.getElementById('map-panel-name').value = '';
        document.getElementById('map-panel-desc').value = '';
        this.setPanelLockType(false);
        
        if (this.editingZoneId) {
            this.editingZoneId = null;
            this.loadZones(); // Phục hồi lại zone cũ bị ẩn
        }
    },
    
    renderDraftList() {
        const listEl = document.getElementById('map-panel-shapes-list');
        if (!listEl) return;
        
        listEl.innerHTML = '';
        if (this.currentDraftShapes.length === 0) {
            listEl.innerHTML = '<p class="text-[10px] text-muted-foreground italic">Chưa có vùng nào được thêm.</p>';
            return;
        }
        
        this.currentDraftShapes.forEach((shape, index) => {
            const div = document.createElement('div');
            div.className = 'flex items-center justify-between bg-card dark:bg-[#18181b] border border-black dark:border-white p-2 rounded-md';
            
            const span = document.createElement('span');
            span.className = 'text-xs font-bold dark:text-white';
            span.innerText = 'Vùng ' + (index + 1);
            
            const btn = document.createElement('button');
            btn.className = 'text-red-500 hover:text-red-700';
            btn.innerHTML = '<i class="fa-solid fa-trash text-xs"></i>';
            btn.onclick = () => this.removeDraftShape(shape.id);
            
            div.appendChild(span);
            div.appendChild(btn);
            listEl.appendChild(div);
        });
    },

    // Kiểm tra xem một điểm có nằm trong bất kỳ vùng cấm nào không
    isPointInZones(lat, lng) {
        if (!this.zones || this.zones.length === 0) return null;
        if (typeof lat !== 'number' || typeof lng !== 'number' || isNaN(lat) || isNaN(lng)) return null;
        for (const zone of this.zones) {
            const polygons = this.parseZoneBounds(zone.bounds);
            for (const polyPoints of polygons) {
                if (!Array.isArray(polyPoints) || polyPoints.length < 3) continue;
                let minLat = Infinity, maxLat = -Infinity, minLng = Infinity, maxLng = -Infinity;
                for (let k = 0; k < polyPoints.length; k++) {
                    const plat = polyPoints[k][0], plng = polyPoints[k][1];
                    if (plat < minLat) minLat = plat;
                    if (plat > maxLat) maxLat = plat;
                    if (plng < minLng) minLng = plng;
                    if (plng > maxLng) maxLng = plng;
                }
                if (lat >= minLat && lat <= maxLat && lng >= minLng && lng <= maxLng) {
                    // Kiểm tra chính xác hơn bằng ray casting
                    let inside = false;
                    for (let i = 0, j = polyPoints.length - 1; i < polyPoints.length; j = i++) {
                        const xi = polyPoints[i][0], yi = polyPoints[i][1];
                        const xj = polyPoints[j][0], yj = polyPoints[j][1];
                        const intersect = ((yi > lng) !== (yj > lng)) &&
                            (lat < (xj - xi) * (lng - yi) / (yj - yi) + xi);
                        if (intersect) inside = !inside;
                    }
                    if (inside) return zone;
                }
            }
        }
        return null;
    },

    async getPointInZones(lat, lng) {
        if (typeof lat !== 'number' || typeof lng !== 'number' || isNaN(lat) || isNaN(lng)) return null;
        if (!this.zones || this.zones.length === 0) {
            try {
                if (!this._loadingZonesPromise) {
                    this._loadingZonesPromise = window.sb.from('no_photo_zones').select('*');
                }
                const { data, error } = await this._loadingZonesPromise;
                if (!error && data) {
                    this.zones = data;
                }
            } catch (e) {
                console.error('Lỗi tải danh sách vùng cấm:', e);
            } finally {
                this._loadingZonesPromise = null;
            }
        }
        return this.isPointInZones(lat, lng);
    },

    updateTheme() {
        if (!this.instance || !this.tileLayer) return;
        
        const isDark = document.documentElement.classList.contains('theme-dark');
        const savedType = localStorage.getItem('vnbus_map_type') || 'roadmap';
        let lyrs = (savedType === 'satellite') ? 'y' : 'm';
        
        const mapContainer = document.getElementById('leaflet-map');
        if (mapContainer) {
            if (isDark) {
                mapContainer.classList.add('dark-tiles');
            } else {
                mapContainer.classList.remove('dark-tiles');
            }
        }
        
        this.tileLayer.setUrl(`https://mt1.google.com/vt/lyrs=${lyrs}&x={x}&y={y}&z={z}`);
        
        const toggleText = document.getElementById('map-toggle-type-text');
        if (toggleText) {
            toggleText.innerText = (lyrs === 'y') ? 'Bản đồ thường' : 'Bản đồ vệ tinh';
        }
    },

    async checkPermission() {
        this.isAdmin = false;
        if (app.user) {
            const { data } = await window.sb.from('profiles').select('role').eq('id', app.user.id).single();
            if (data && (data.role === 'admin' || data.role === 'manager')) {
                this.isAdmin = true;
            }
        }
    },

    parseZoneBounds(bounds) {
        let polygons = [];
        if (!Array.isArray(bounds) || bounds.length === 0) return polygons;
        
        if (Array.isArray(bounds[0]) && typeof bounds[0][0] === 'number') {
            if (bounds.length === 2) {
                polygons = [[
                    [bounds[0][0], bounds[0][1]],
                    [bounds[1][0], bounds[0][1]],
                    [bounds[1][0], bounds[1][1]],
                    [bounds[0][0], bounds[1][1]]
                ]];
            } else {
                polygons = [bounds];
            }
        } else if (Array.isArray(bounds[0]) && Array.isArray(bounds[0][0])) {
            polygons = bounds;
        }
        return polygons;
    },
    
    editZone(zone) {
        const panel = document.getElementById('map-zone-panel');
        const menuBtn = document.getElementById('map-menu-btn');
        if (panel.classList.contains('hidden')) {
            if (menuBtn) menuBtn.classList.add('hidden');
            panel.classList.remove('hidden');
            setTimeout(() => {
                panel.classList.remove('scale-95', 'opacity-0');
                panel.classList.add('scale-100', 'opacity-100');
            }, 10);
        }
        
        // Cập nhật tiêu đề sau khi open btn đã set (có độ trễ xíu do bất đồng bộ hoặc không, set luôn ghi đè lại)
        document.getElementById('map-panel-title').innerText = this.isAdmin ? 'Chỉnh sửa vùng cấm' : 'Gửi Yêu Cầu Sửa';
        document.getElementById('map-panel-save-btn').innerText = this.isAdmin ? 'Lưu Thay Đổi' : 'Gửi Yêu Cầu';
        
        // Hiện nút Xóa nếu là admin và đang chỉnh sửa
        const deleteBtn = document.getElementById('map-panel-delete-btn');
        if (deleteBtn) {
            if (this.isAdmin) {
                deleteBtn.classList.remove('hidden');
                deleteBtn.onclick = () => this.deleteZone(zone.id);
            } else {
                deleteBtn.classList.add('hidden');
            }
        }
        
        this.clearDrafts();
        this.editingZoneId = zone.id;
        document.getElementById('map-panel-name').value = zone.name || '';
        document.getElementById('map-panel-desc').value = this.cleanZoneDescription(zone.description || '');
        this.setPanelLockType(this.isSoftLock(zone));
        
        const isSoft = this.isSoftLock(zone);
        const polygons = this.parseZoneBounds(zone.bounds);
        polygons.forEach(polyPoints => {
            const poly = L.polygon(polyPoints, {
                color: isSoft ? '#eab308' : '#ef4444',
                weight: 2,
                className: isSoft ? 'soft-lock-zone' : 'no-photo-zone'
            });
            this.addDraftShape(poly);
        });
        
        if (!this.editHandler) {
            this.editHandler = new L.EditToolbar.Edit(this.instance, {
                featureGroup: this.draftLayerGroup
            });
        }
        this.editHandler.enable();
        
        // Hide from drawnItems temporarily
        this.drawnItems.eachLayer(layer => {
            if (layer.zoneData && layer.zoneData.id === zone.id) {
                this.drawnItems.removeLayer(layer);
            }
        });
    },

    async loadZones() {
        const { data, error } = await window.sb.from('no_photo_zones').select('*');
        if (error) {
            console.error('Lỗi tải vùng cấm:', error);
            return;
        }

        this.drawnItems.clearLayers();
        this.zones = data || [];

        this.zones.forEach(zone => {
            const bounds = zone.bounds;
            if (Array.isArray(bounds) && bounds.length > 0) {
                const polygons = this.parseZoneBounds(bounds);
                const isSoft = this.isSoftLock(zone);
                
                polygons.forEach(polyPoints => {
                    const poly = L.polygon(polyPoints, {
                        color: isSoft ? '#eab308' : '#ef4444',
                        weight: 2,
                        className: isSoft ? 'soft-lock-zone' : 'no-photo-zone'
                    });
                    
                    poly.zoneData = zone;
                    poly.on('click', () => {
                        this.showZoneInfo(zone);
                    });
                    this.drawnItems.addLayer(poly);
                });
            }
        });
    },
    
    showZoneInfo(zone) {
        const isSoft = this.isSoftLock(zone);
        const cleanDesc = this.cleanZoneDescription(zone.description || '');
        const badge = isSoft 
            ? `<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-bold bg-yellow-100 text-yellow-800 border border-yellow-300 dark:bg-yellow-950 dark:text-yellow-300 dark:border-yellow-700 mb-2"><i class="fa-solid fa-triangle-exclamation"></i> Vùng không khuyến cáo</span>`
            : `<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-bold bg-red-100 text-red-800 border border-red-300 dark:bg-red-950 dark:text-red-300 dark:border-red-700 mb-2"><i class="fa-solid fa-ban"></i> Vùng cấm chụp ảnh</span>`;
            
        const noteText = 'Vui lòng tuân thủ quy định an ninh và nội quy tại địa điểm chụp. Để tác nghiệp an toàn, bạn nên di chuyển ra các điểm ngắm/vị trí công cộng lân cận ngoài ranh giới này.';
            
        let msg = `
            <div class="text-left w-full">
                <div>${badge}</div>
                <h3 class="font-bold text-lg text-foreground dark:text-white mb-2">${app.utils.escapeHtml(zone.name)}</h3>
                <p class="text-sm text-foreground dark:text-gray-300 whitespace-pre-wrap">${app.utils.escapeHtml(cleanDesc || 'Không có mô tả.')}</p>
                <p class="text-xs text-muted-foreground dark:text-gray-400 mt-3 leading-relaxed">${noteText}</p>
            </div>
        `;
        
        const titleText = isSoft ? "Vùng không khuyến cáo" : "Vùng cấm chụp ảnh";
        if (this.isAdmin) {
            app.ui.showAlert(msg, () => {
                this.editZone(zone);
            }, () => {}, {
                title: titleText,
                btnOkText: "Chỉnh sửa",
                btnCancelText: "Đóng"
            });
        } else {
            app.ui.showAlert(msg, () => {}, null, {
                title: titleText,
                btnOkText: "Đóng"
            });
        }
    },
    
    async saveDrafts() {
        if (!app.user) return;
        
        const name = document.getElementById('map-panel-name').value.trim();
        let rawDesc = document.getElementById('map-panel-desc').value.trim();
        const isSoft = !!this._currentPanelIsSoftLock;
        
        if (!name) {
            app.ui.showAlert('Vui lòng nhập tên khu vực');
            return;
        }
        
        if (this.currentDraftShapes.length === 0) {
            app.ui.showAlert('Vui lòng thêm ít nhất một vùng chọn trên bản đồ');
            return;
        }

        // Đảm bảo prefix [SOFT_LOCK] nếu là soft lock, hoặc loại bỏ nếu là hard lock
        rawDesc = this.cleanZoneDescription(rawDesc);
        const desc = isSoft ? (rawDesc ? `[SOFT_LOCK] ${rawDesc}` : '[SOFT_LOCK]') : rawDesc;
        
        // Gộp tất cả các vùng chọn thành mảng polygons
        const allPolygons = this.currentDraftShapes.map(s => {
            const raw = s.layer.getLatLngs()[0];
            return raw.map(ll => [ll.lat, ll.lng]);
        });
        
        app.loadingBar.start();
        
        if (this.isAdmin) {
            let error;
            if (this.editingZoneId) {
                const res = await window.sb.from('no_photo_zones').update({
                    name: name,
                    description: desc,
                    bounds: allPolygons
                }).eq('id', this.editingZoneId);
                error = res.error;
            } else {
                const res = await window.sb.from('no_photo_zones').insert({
                    name: name,
                    description: desc,
                    bounds: allPolygons,
                    created_by: app.user.id
                });
                error = res.error;
            }
            
            app.loadingBar.finish();
            
            if (error) {
                console.error(error);
                app.ui.showAlert('Lỗi khi lưu vùng cấm.');
            } else {
                app.toast.show('success', 'Thành công', this.editingZoneId ? 'Đã cập nhật vùng cấm thành công' : 'Đã thêm vùng cấm thành công', 3000);
                this.editingZoneId = null; // Reset before clearing drafts
                this.clearDrafts();
                document.getElementById('map-close-panel-btn').click();
                this.loadZones();
            }
        } else {
            const { error } = await window.sb.from('zone_edit_requests').insert({
                requester_id: app.user.id,
                type: this.editingZoneId ? 'update' : 'add',
                target_zone_id: this.editingZoneId || null,
                new_data: { name, description: desc, bounds: allPolygons }
            });
            
            app.loadingBar.finish();
            
            if (error) {
                console.error(error);
                app.ui.showAlert('Lỗi khi gửi yêu cầu.');
            } else {
                app.ui.showAlert('Đã gửi yêu cầu thêm vùng cấm. Quản trị viên sẽ xem xét và phê duyệt.');
                this.clearDrafts();
                document.getElementById('map-close-panel-btn').click();
            }
        }
    },
    
    async deleteZone(id) {
        app.ui.showAlert('Bạn có chắc chắn muốn xóa toàn bộ các khu vực thuộc vùng cấm này?', async () => {
            app.loadingBar.start();
            const { error } = await window.sb.from('no_photo_zones').delete().eq('id', id);
            app.loadingBar.finish();
            
            if (error) {
                app.ui.showAlert('Lỗi khi xóa vùng cấm.');
            } else {
                app.toast.show('success', 'Thành công', 'Đã xóa vùng cấm', 3000);
                this.loadZones();
            }
        }, () => {}, { isDestructive: true, btnOkText: "Xóa", btnCancelText: "Hủy" });
    },
    
    async showLocationInfo(name, address, lat, lon) {
        this.animateShow(document.getElementById('map-location-info'));
        document.getElementById('map-loc-name').innerText = name;
        document.getElementById('map-loc-address').innerText = address;
        
        // Kiểm tra vùng cấm / khu vực lưu ý
        const zoneWarning = document.getElementById('map-loc-zone-warning');
        const matchedZone = this.isPointInZones(lat, lon);
        if (zoneWarning) {
            if (matchedZone) {
                const isSoft = this.isSoftLock(matchedZone);
                zoneWarning.classList.remove('hidden', 'bg-red-50', 'bg-yellow-50', 'dark:bg-red-950/30', 'dark:bg-yellow-950/30');
                if (isSoft) {
                    const noteContent = this.cleanZoneDescription(matchedZone.description || '');
                    const noteMsg = noteContent ? app.utils.escapeHtml(noteContent) : 'Khu vực không khuyến cáo chụp ảnh do yếu tố an toàn/nội bộ. Bạn vẫn có thể đăng ảnh nhưng vui lòng đảm bảo tuân thủ an toàn.';
                    zoneWarning.classList.add('bg-yellow-50', 'dark:bg-yellow-950/30');
                    zoneWarning.innerHTML = `
                        <p class="text-[11px] text-yellow-800 dark:text-yellow-300 font-bold leading-relaxed">
                            <i class="fa-solid fa-triangle-exclamation mr-1"></i>Khu vực cần lưu ý: ${noteMsg}
                        </p>
                    `;
                } else {
                    zoneWarning.classList.add('bg-red-50', 'dark:bg-red-950/30');
                    zoneWarning.innerHTML = `
                        <p class="text-[11px] text-red-700 dark:text-red-400 font-bold leading-relaxed">
                            <i class="fa-solid fa-ban mr-1"></i>Vùng cấm chụp ảnh (${app.utils.escapeHtml(matchedZone.name)}): Nghiêm cấm chụp và tải lên ảnh trong khu vực này.
                        </p>
                    `;
                }
            } else {
                zoneWarning.classList.add('hidden');
            }
        }
        
        this.sunEnabled = false;
        if (this.sunMarker) {
            this.instance.removeLayer(this.sunMarker);
            this.sunMarker = null;
        }
        document.getElementById('map-loc-sun-controls').classList.add('hidden');
        document.getElementById('map-loc-sun-btn').classList.remove('!bg-card', '!text-foreground');
        
        const weatherContainer = document.getElementById('map-loc-weather-data');
        weatherContainer.innerHTML = '<span class="text-muted-foreground italic">Đang tải dữ liệu thời tiết...</span>';
        
        try {
            const res = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,apparent_temperature,weather_code,cloud_cover,visibility`);
            const wData = await res.json();
            
            if (wData.current) {
                const cur = wData.current;
                const weatherMap = {
                    0: 'Quang đãng', 1: 'Ít mây', 2: 'Có mây', 3: 'Nhiều mây',
                    45: 'Sương mù', 48: 'Sương mù sương',
                    51: 'Mưa phùn nhẹ', 53: 'Mưa phùn', 55: 'Mưa phùn dày',
                    61: 'Mưa rào nhẹ', 63: 'Mưa rào', 65: 'Mưa rào to',
                    71: 'Tuyết nhẹ', 80: 'Mưa rào rải rác', 95: 'Sấm sét',
                    96: 'Sấm sét có mưa đá', 99: 'Sấm sét có mưa đá lớn'
                };
                const condition = weatherMap[cur.weather_code] || 'Không rõ';
                const vis = cur.visibility ? (cur.visibility / 1000).toFixed(1) + 'km' : 'N/A';
                
                weatherContainer.innerHTML = `
                    <div class="w-full border border-black dark:border-white rounded-md p-3">
                        <div class="flex items-baseline gap-2 mb-3">
                            <span class="text-2xl font-bold dark:text-white leading-none">${cur.temperature_2m}°C</span>
                            <span class="text-base font-bold text-foreground dark:text-gray-300 leading-none">${condition}</span>
                        </div>
                        <div class="flex flex-wrap gap-4">
                            <div class="flex flex-col"><span class="text-[10px] text-muted-foreground uppercase">Tầm nhìn</span><span class="font-bold text-sm">${vis}</span></div>
                            <div class="flex flex-col"><span class="text-[10px] text-muted-foreground uppercase">Độ phủ mây</span><span class="font-bold text-sm">${cur.cloud_cover}%</span></div>
                            <div class="flex flex-col"><span class="text-[10px] text-muted-foreground uppercase">Cảm giác</span><span class="font-bold text-sm">${cur.apparent_temperature}°C</span></div>
                        </div>
                    </div>
                `;
            } else {
                weatherContainer.innerHTML = '<span class="text-red-500 italic">Không có dữ liệu</span>';
            }
        } catch (err) {
            weatherContainer.innerHTML = '<span class="text-red-500 italic">Lỗi nạp thời tiết</span>';
        }
        
        this.currentLocationForSun = { lat, lon };
    },
    
    setupSunEvents() {
        const btn = document.getElementById('map-loc-sun-btn');
        const controls = document.getElementById('map-loc-sun-controls');
        const slider = document.getElementById('map-loc-sun-slider');
        const closeBtn = document.getElementById('map-location-info-close');
        
        if (closeBtn) {
            closeBtn.addEventListener('click', () => {
                this.animateHide(document.getElementById('map-location-info'));
            });
        }
        
        if (btn) {
            btn.addEventListener('click', () => {
                this.sunEnabled = !this.sunEnabled;
                if (this.sunEnabled) {
                    controls.classList.remove('hidden');
                    btn.classList.add('!bg-card', '!text-foreground');
                    const now = new Date();
                    const minutes = now.getHours() * 60 + now.getMinutes();
                    slider.value = minutes;
                    this.updateSunDirection(minutes);
                } else {
                    controls.classList.add('hidden');
                    btn.classList.remove('!bg-card', '!text-foreground');
                    if (this.sunMarker) {
                        this.instance.removeLayer(this.sunMarker);
                        this.sunMarker = null;
                    }
                }
            });
        }
        
        if (slider) {
            slider.addEventListener('input', (e) => {
                this.updateSunDirection(e.target.value);
            });
        }
    },
    
    updateSunDirection(minutesStr) {
        if (!this.currentLocationForSun || typeof SunCalc === 'undefined') return;
        const minutes = parseInt(minutesStr);
        const h = Math.floor(minutes / 60);
        const m = minutes % 60;
        
        document.getElementById('map-loc-sun-time-display').innerText = `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;
        
        const date = new Date();
        date.setHours(h, m, 0, 0);
        
        const pos = SunCalc.getPosition(date, this.currentLocationForSun.lat, this.currentLocationForSun.lon);
        
        let svgHtml = '';
        if (pos.altitude > 0) {
            const sunAngleDeg = (pos.azimuth * 180 / Math.PI) + 180;
            let altitudeFraction = pos.altitude / (Math.PI / 2);
            if (altitudeFraction > 1) altitudeFraction = 1;
            
            const maxDist = 110;
            const distFromCenter = maxDist * (1 - altitudeFraction);
            const sunCy = 125 - distFromCenter;
            
            const lineStartY = sunCy + 26;
            const lineEndY = 115;
            
            let arrowSvg = '';
            if (distFromCenter > 50) {
                arrowSvg = `
                    <line x1="125" y1="${lineStartY}" x2="125" y2="${lineEndY}" stroke="#facc15" stroke-width="3" stroke-linecap="round" />
                    <polygon points="125,${lineEndY+6} 118,${lineEndY-6} 132,${lineEndY-6}" fill="#facc15" stroke="#facc15" stroke-width="1" stroke-linejoin="round" />
                `;
            }

            const sunRadius = 8;
            const rayCount = 8;
            let raysSvg = '';
            if (altitudeFraction > 0.05) {
                const currentRayLen = 11 + (altitudeFraction - 0.05) * (7 / 0.95);
                for(let i = 0; i < rayCount; i++) {
                    const angle = (i * 360 / rayCount) * Math.PI / 180;
                    const x1 = 125 + Math.cos(angle) * (sunRadius + 2);
                    const y1_pos = sunCy + Math.sin(angle) * (sunRadius + 2);
                    const x2 = 125 + Math.cos(angle) * currentRayLen;
                    const y2_pos = sunCy + Math.sin(angle) * currentRayLen;
                    raysSvg += `<line x1="${x1}" y1="${y1_pos}" x2="${x2}" y2="${y2_pos}" stroke="#facc15" stroke-width="2" stroke-linecap="round"/>`;
                }
            }

            svgHtml = `
            <div style="width: 250px; height: 250px; transform: rotate(${sunAngleDeg}deg); pointer-events: none;">
                <svg width="250" height="250" viewBox="0 0 250 250">
                    <circle cx="125" cy="125" r="110" stroke="#facc15" stroke-width="2" stroke-dasharray="6 6" fill="none" opacity="0.6"/>
                    ${arrowSvg}
                    ${raysSvg}
                    <circle cx="125" cy="${sunCy}" r="${sunRadius}" fill="#facc15" />
                </svg>
            </div>`;
        } else {
            svgHtml = `
            <div style="width: 250px; height: 250px; pointer-events: none;">
                <svg width="250" height="250" viewBox="0 0 250 250">
                    <circle cx="125" cy="125" r="110" stroke="#64748b" stroke-width="1" stroke-dasharray="2 4" fill="none" opacity="0.4"/>
                </svg>
            </div>`;
        }
        
        const sunIcon = L.divIcon({
            className: 'custom-sun-overlay',
            html: svgHtml,
            iconSize: [250, 250],
            iconAnchor: [125, 125]
        });
        
        if (this.sunMarker) {
            this.sunMarker.setLatLng([this.currentLocationForSun.lat, this.currentLocationForSun.lon]);
            this.sunMarker.setIcon(sunIcon);
        } else {
            this.sunMarker = L.marker([this.currentLocationForSun.lat, this.currentLocationForSun.lon], { 
                icon: sunIcon,
                interactive: false,
                zIndexOffset: -100
            }).addTo(this.instance);
        }
    },
    
    animateShow(el) {
        if (!el) return;
        el.classList.remove('hidden');
        // Kích hoạt reflow để CSS transition chạy mượt
        void el.offsetWidth;
        el.classList.remove('opacity-0', 'scale-95', '-translate-y-2');
    },
    
    animateHide(el) {
        if (!el) return;
        el.classList.add('opacity-0', 'scale-95', '-translate-y-2');
        setTimeout(() => {
            if (el.classList.contains('opacity-0')) el.classList.add('hidden');
        }, 300);
    }
};
