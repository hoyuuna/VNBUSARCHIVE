// ==========================================
// HBDS LIVE RADAR (HanoiBus Driving Simulator × VNBUSARCHIVE)
// Runs natively inside VNBUSARCHIVE SPA (hbds-map.vnbusarchive.io.vn & /hbds-map)
// ==========================================
(function () {
    if (!window.app) window.app = {};

    const FIREBASE_DB_URL_B64 = "aHR0cHM6Ly9oYmRzLWJ1cy10cmFja2VyLWRlZmF1bHQtcnRkYi5maXJlYmFzZWlvLmNvbQ==";
    const ROBLOX_GAME_URL = "https://www.roblox.com/games/73275173656816/HanoiBus-Driving-Simulator";
    const BUS_SPRITE_URL = "https://raw.githubusercontent.com/notsoseagatey/notsoseagatey.github.io/main/Assets/o%20algo%20bus.png";
    const EV_BUS_SPRITE_URL = "https://raw.githubusercontent.com/notsoseagatey/notsoseagatey.github.io/main/Assets/Screenshot%202026-12-23%20at%2018.21.08.png";
    const SHUTTLE_SPRITE_URL = "https://raw.githubusercontent.com/notsoseagatey/notsoseagatey.github.io/main/Assets/space%20shuttle.png";
    const BUS_SPRITE_SIZE = 86;

    const ORIGIN_LAT = 21.02877;
    const ORIGIN_LNG = 105.85240;
    const DEFAULT_ZOOM = 16;
    const FOCUS_ZOOM_DELTA = 1;
    const HEADING_OFFSET_DEG = 0;
    const STALE_AFTER_SEC = 30;
    const STOPS_JSON_URL = "/data/hbds-stops.json";
    const STOP_ZOOM_THRESHOLD = 16;
    const AVG_SPEED_METERS_PER_MIN = 500;

    const CALIBRATION_POINTS = [
        { x: 0, z: 0, lat: 21.0301547, lng: 105.8423799 },
        { x: -483.751, z: -3499.543, lat: 21.016975, lng: 105.844333 },
        { x: -2386.401, z: -572.294, lat: 21.027861, lng: 105.852306 },
        { x: -1709.762, z: 3049.383, lat: 21.041384, lng: 105.849491 },
        { x: 2981.867, z: 531.504, lat: 21.032, lng: 105.8294167 },
        { x: 8566.69, z: -460.895, lat: 21.028280, lng: 105.805348 },
        { x: 21790.805, z: -21408.08, lat: 20.950126, lng: 105.748420 }
    ];

    function decodeBase64Url(b64) {
        const normalized = String(b64 || "").replace(/-/g, "+").replace(/_/g, "/");
        const binary = atob(normalized);
        const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
        return new TextDecoder().decode(bytes).trim();
    }

    function esc(str) {
        return app.utils && app.utils.escapeHtml
            ? app.utils.escapeHtml(String(str ?? ""))
            : String(str ?? "").replace(/[&<>"']/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]));
    }

    function solve3x3(A, b) {
        const m = A.map((row, i) => [...row, b[i]]);
        for (let col = 0; col < 3; col++) {
            let pivot = col;
            for (let row = col + 1; row < 3; row++) {
                if (Math.abs(m[row][col]) > Math.abs(m[pivot][col])) pivot = row;
            }
            [m[col], m[pivot]] = [m[pivot], m[col]];
            const div = m[col][col] || 1e-12;
            for (let j = col; j < 4; j++) m[col][j] /= div;
            for (let row = 0; row < 3; row++) {
                if (row === col) continue;
                const factor = m[row][col];
                for (let j = col; j < 4; j++) m[row][j] -= factor * m[col][j];
            }
        }
        return [m[0][3], m[1][3], m[2][3]];
    }

    function fitAffineTransform(points) {
        const ata = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
        const atLat = [0, 0, 0];
        const atLng = [0, 0, 0];
        for (const p of points) {
            const v = [p.x, p.z, 1];
            for (let r = 0; r < 3; r++) {
                for (let c = 0; c < 3; c++) ata[r][c] += v[r] * v[c];
                atLat[r] += v[r] * p.lat;
                atLng[r] += v[r] * p.lng;
            }
        }
        const [aLat, bLat, cLat] = solve3x3(ata, atLat);
        const [aLng, bLng, cLng] = solve3x3(ata, atLng);
        return { aLat, bLat, cLat, aLng, bLng, cLng };
    }

    const affine = fitAffineTransform(CALIBRATION_POINTS);

    function robloxToLatLng(x = 0, z = 0) {
        const nx = Number(x) || 0;
        const nz = Number(z) || 0;
        return {
            lat: affine.aLat * nx + affine.bLat * nz + affine.cLat,
            lng: affine.aLng * nx + affine.bLng * nz + affine.cLng
        };
    }

    function isSpaceShuttle(info) {
        return info?.isSpaceShuttle === true || info?.vehicleClass === "space_shuttle";
    }

    function isElectricBus(info) {
        return info?.isEV === true || info?.powertrain === "electric";
    }

    function getVehicleKind(info) {
        if (isSpaceShuttle(info)) return "shuttle";
        if (isElectricBus(info)) return "ev";
        return "bus";
    }

    function getBusSpriteUrl(info) {
        if (isSpaceShuttle(info)) return SHUTTLE_SPRITE_URL;
        return isElectricBus(info) ? EV_BUS_SPRITE_URL : BUS_SPRITE_URL;
    }

    function formatHeading(deg) {
        const d = ((Number(deg) || 0) % 360 + 360) % 360;
        const dirs = ["B", "ĐB", "Đ", "ĐN", "N", "TN", "T", "TB"];
        return `${dirs[Math.round(d / 45) % 8]} · ${Math.round(d)}°`;
    }

    function normalizeRouteKey(raw) {
        return String(raw || "")
            .trim()
            .toUpperCase()
            .replace(/^TUY[EẾ]N\s+/i, "")
            .replace(/\s+/g, "");
    }

    function routesMatch(a, b) {
        const na = normalizeRouteKey(a);
        const nb = normalizeRouteKey(b);
        if (!na || !nb) return false;
        if (na === nb) return true;
        // Match zero-padded numeric routes: "1" <-> "01", "2A" <-> "02A"
        return na.replace(/^0+(?=\d)/, "") === nb.replace(/^0+(?=\d)/, "");
    }

    function haversineMeters(lat1, lng1, lat2, lng2) {
        const R = 6371000;
        const dLat = (lat2 - lat1) * Math.PI / 180;
        const dLng = (lng2 - lng1) * Math.PI / 180;
        const a = Math.sin(dLat / 2) ** 2
            + Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLng / 2) ** 2;
        return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    }

    function isEvRouteNumber(routeNum) {
        const k = normalizeRouteKey(routeNum);
        return /^E\d+/i.test(k) || /^VIN/i.test(k);
    }

    window.app.hbdsMap = {
        instance: null,
        _fbApp: null,
        _dbRef: null,
        _eventsBound: false,
        selectedUUID: null,
        followSelected: true,
        lastSelectedPos: null,
        activeFilter: "all",
        activeRouteFilter: null,
        routeLayer: null,
        routeCache: new Map(),
        _routeReqSeq: 0,
        isPanelCollapsed: false,
        latestBusData: new Map(),
        markers: new Map(),
        busTrails: new Map(),
        activeTrailLine: null,
        stopsData: [],
        stopsLoaded: false,
        stopsLayer: null,
        stopIcon: null,
        renderedStops: {},
        selectedStop: null,

        async init() {
            if (!this._eventsBound) {
                this._bindEvents();
                this._eventsBound = true;
            }

            const gameLink = document.getElementById("hbds-game-link");
            if (gameLink) gameLink.href = ROBLOX_GAME_URL;

            this.isPanelCollapsed = window.innerWidth <= 900;
            this._syncPanelState();
            this._renderList();

            try {
                await app.utils.ensureLeaflet(false);
                if (!this.instance) {
                    this._initMap();
                } else {
                    setTimeout(() => this.instance && this.instance.invalidateSize(), 150);
                }
                this._loadStopsData();
            } catch (err) {
                console.error("[HBDS] Leaflet load failed:", err);
            }

            try {
                if (typeof window.firebase === "undefined") {
                    await app.utils.loadScript("https://www.gstatic.com/firebasejs/10.12.0/firebase-app-compat.js");
                }
                if (typeof window.firebase.database === "undefined") {
                    await app.utils.loadScript("https://www.gstatic.com/firebasejs/10.12.0/firebase-database-compat.js");
                }
                this._connectFirebase();
            } catch (err) {
                console.error("[HBDS] Firebase load failed:", err);
                const statusText = document.getElementById("hbds-status-text");
                if (statusText) statusText.textContent = "Không thể tải thư viện kết nối trực tuyến";
            }
        },

        _initMap() {
            const container = document.getElementById("hbds-leaflet-map");
            if (!container) return;

            this.instance = L.map(container, {
                center: [ORIGIN_LAT, ORIGIN_LNG],
                zoom: DEFAULT_ZOOM,
                zoomControl: false
            });

            // Locked strictly to Google Maps Satellite (lyrs=y)
            L.tileLayer("https://mt1.google.com/vt/lyrs=y&x={x}&y={y}&z={z}", {
                attribution: "&copy; Google Maps",
                maxZoom: 20
            }).addTo(this.instance);

            const resizeObserver = new ResizeObserver(() => {
                if (this.instance) this.instance.invalidateSize();
            });
            resizeObserver.observe(container);

            // Auto-measure disclaimer bar height so mobile/desktop panels & controls ALWAYS stay clear of it
            const disclaimerEl = document.getElementById("hbds-disclaimer-bar");
            const viewEl = document.getElementById("hbds-map-view");
            if (disclaimerEl && viewEl) {
                const syncSafeBottom = () => {
                    const h = Math.ceil(disclaimerEl.getBoundingClientRect().height) + 14;
                    viewEl.style.setProperty("--hbds-safe-bottom", `${h}px`);
                };
                new ResizeObserver(syncSafeBottom).observe(disclaimerEl);
                syncSafeBottom();
            }

            // Dedicated low-zIndex pane so stop icons NEVER overlap buses, trails, or any UI panels
            const stopsPane = this.instance.createPane("hbdsStopsPane");
            stopsPane.style.zIndex = 350;

            this.stopsLayer = L.layerGroup().addTo(this.instance);
            this.stopIcon = L.divIcon({
                className: "hbds-stop-marker",
                html: `<div class="hbds-stop-pin" title="Trạm dừng xe buýt"><i class="fa-solid fa-bus-simple"></i></div>`,
                iconSize: [22, 22],
                iconAnchor: [11, 11]
            });
            this.instance.on("moveend", () => this._updateVisibleStops());
            this.instance.on("zoomend", () => this._updateVisibleStops());

            this.instance.on("click", (e) => {
                let nearestStop = null;
                let minDist = Infinity;
                if (this.stopsData.length && this.instance.getZoom() >= STOP_ZOOM_THRESHOLD) {
                    for (let i = 0; i < this.stopsData.length; i++) {
                        const s = this.stopsData[i];
                        if (!s || s.lat === 0 || s.lng === 0) continue;
                        const dist = this.instance.distance(e.latlng, [s.lat, s.lng]);
                        if (dist < 40 && dist < minDist) {
                            nearestStop = s;
                            minDist = dist;
                        }
                    }
                }
                if (nearestStop) {
                    this.showStopCard(nearestStop);
                } else {
                    this.hideTelemetry();
                    this.hideStopCard();
                }
            });
            this.instance.on("dragstart", () => {
                if (this.selectedUUID && this.followSelected) {
                    this.followSelected = false;
                    this._syncFollowUI();
                }
            });

            setTimeout(() => this.instance && this.instance.invalidateSize(), 150);
        },

        async _loadStopsData() {
            if (this.stopsLoaded) {
                this._updateVisibleStops();
                return;
            }
            this.stopsLoaded = true;
            try {
                const res = await fetch(STOPS_JSON_URL);
                if (res.ok) {
                    const data = await res.json();
                    if (Array.isArray(data)) {
                        this.stopsData = data;
                        this._updateVisibleStops();
                    }
                }
            } catch (err) {
                this.stopsLoaded = false;
                console.error("[HBDS] Failed to load stops:", err);
            }
        },

        _updateVisibleStops() {
            if (!this.instance || !this.stopsLayer || !this.stopsData.length) return;
            if (this.instance.getZoom() < STOP_ZOOM_THRESHOLD) {
                this.stopsLayer.clearLayers();
                this.renderedStops = {};
                return;
            }
            const bounds = this.instance.getBounds().pad(0.1);
            const newRendered = {};
            for (let i = 0; i < this.stopsData.length; i++) {
                const stop = this.stopsData[i];
                if (!stop || stop.lat === 0 || stop.lng === 0) continue;
                const latlng = L.latLng(stop.lat, stop.lng);
                if (bounds.contains(latlng)) {
                    if (this.renderedStops[i]) {
                        newRendered[i] = this.renderedStops[i];
                        delete this.renderedStops[i];
                    } else {
                        const marker = L.marker([stop.lat, stop.lng], { icon: this.stopIcon, pane: "hbdsStopsPane" });
                        marker.on("click", (e) => {
                            L.DomEvent.stopPropagation(e);
                            this.showStopCard(stop);
                        });
                        this.stopsLayer.addLayer(marker);
                        newRendered[i] = marker;
                    }
                }
            }
            for (const key in this.renderedStops) {
                this.stopsLayer.removeLayer(this.renderedStops[key]);
            }
            this.renderedStops = newRendered;
        },

        showStopCard(stop) {
            if (!stop) return;
            this.hideTelemetry();
            this.selectedStop = stop;
            if (window.innerWidth <= 900) {
                this.isPanelCollapsed = true;
                this._syncPanelState();
            }
            const card = document.getElementById("hbds-stop-card");
            const nameEl = document.getElementById("hbds-stop-name");
            const routesEl = document.getElementById("hbds-stop-routes");
            if (nameEl) nameEl.textContent = stop.name || "Trạm dừng xe buýt";
            this._renderStopRoutes(stop, routesEl);
            if (card) card.classList.add("is-open");
        },

        _renderStopRoutes(stop, routesEl) {
            if (!routesEl || !stop) return;
            const routes = Array.isArray(stop.routes) ? stop.routes : [];
            if (!routes.length) {
                routesEl.innerHTML = `<div class="py-4 text-center text-xs text-muted-foreground">Trạm này chưa có dữ liệu tuyến.</div>`;
                return;
            }
            routesEl.innerHTML = routes.map((route) => {
                const busesOnRoute = [];
                for (const [uuid, b] of this.latestBusData.entries()) {
                    if (String(b.routeNum || "") === String(route)) {
                        const pos = robloxToLatLng(b.x, b.z);
                        const distMeters = this.instance ? this.instance.distance([stop.lat, stop.lng], [pos.lat, pos.lng]) : 0;
                        const timeMin = Math.max(1, Math.ceil(distMeters / AVG_SPEED_METERS_PER_MIN));
                        busesOnRoute.push({ uuid, b, distMeters, timeMin });
                    }
                }
                const uniqueByPlate = {};
                busesOnRoute.forEach((item) => {
                    const plate = item.b.plate || item.uuid;
                    if (!uniqueByPlate[plate] || item.distMeters < uniqueByPlate[plate].distMeters) {
                        uniqueByPlate[plate] = item;
                    }
                });
                const sorted = Object.values(uniqueByPlate).sort((a, b) => a.timeMin - b.timeMin);

                const busRows = sorted.length > 0
                    ? sorted.map((item) => {
                        const distText = item.distMeters < 1000 ? `${Math.round(item.distMeters)} m` : `${(item.distMeters / 1000).toFixed(1)} km`;
                        return `
                            <button type="button" data-stop-bus-uuid="${esc(item.uuid)}" class="w-full text-left px-2.5 py-2 rounded-md bg-card border border-border hover:bg-accent transition flex items-center justify-between gap-2">
                                <span class="font-mono text-xs font-bold text-foreground truncate">${esc(item.b.plate || "Unknown")}</span>
                                <div class="text-right shrink-0">
                                    <div class="text-xs font-extrabold text-foreground">${item.timeMin} phút</div>
                                    <div class="text-[10px] text-muted-foreground">Cách ${distText}</div>
                                </div>
                            </button>
                        `;
                    }).join("")
                    : `<div class="px-2.5 py-2 rounded-md bg-muted/50 border border-border text-[11px] text-muted-foreground">Hiện không có xe nào sắp tới.</div>`;

                return `
                    <div>
                        <div class="mb-1 flex items-center justify-between gap-2">
                            <button type="button" data-route-filter="${esc(route)}" title="Bấm để lọc & xem lộ trình tuyến ${esc(route)}" class="hbds-route-badge-click inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-muted border border-border text-[11px] font-bold uppercase tracking-wider text-foreground hover:bg-accent transition">
                                <i class="fa-solid fa-route text-[10px] text-muted-foreground"></i>
                                <span>Tuyến ${esc(route)}</span>
                            </button>
                            <span class="text-[10px] text-muted-foreground">Xem lộ trình</span>
                        </div>
                        <div class="flex flex-col gap-1">${busRows}</div>
                    </div>
                `;
            }).join("");
        },

        hideStopCard() {
            this.selectedStop = null;
            const card = document.getElementById("hbds-stop-card");
            if (card) card.classList.remove("is-open");
        },

        _bindEvents() {
            const collapseBtn = document.getElementById("hbds-collapse-btn");
            const reopenBtn = document.getElementById("hbds-reopen-btn");
            const searchInput = document.getElementById("hbds-search-input");
            const searchClear = document.getElementById("hbds-search-clear");
            const filtersWrap = document.getElementById("hbds-filters");
            const listEl = document.getElementById("hbds-radar-list");
            const recenterBtn = document.getElementById("hbds-recenter-btn");
            const zoomInBtn = document.getElementById("hbds-zoom-in-btn");
            const zoomOutBtn = document.getElementById("hbds-zoom-out-btn");
            const telFollowBtn = document.getElementById("hbds-tel-follow-btn");
            const telFocusBtn = document.getElementById("hbds-tel-focus-btn");
            const telCloseBtn = document.getElementById("hbds-tel-close-btn");
            const stopCloseBtn = document.getElementById("hbds-stop-close-btn");
            const stopRoutesEl = document.getElementById("hbds-stop-routes");

            stopCloseBtn?.addEventListener("click", (e) => {
                e.stopPropagation();
                this.hideStopCard();
            });
            stopRoutesEl?.addEventListener("click", (e) => {
                const routeBtn = e.target.closest("button[data-route-filter]");
                if (routeBtn) {
                    e.stopPropagation();
                    this.hideStopCard();
                    this.filterByRoute(routeBtn.dataset.routeFilter);
                    return;
                }
                const btn = e.target.closest("button[data-stop-bus-uuid]");
                if (btn) {
                    this.hideStopCard();
                    this.focusOnBus(btn.dataset.stopBusUuid);
                }
            });

            const routeFilterClear = document.getElementById("hbds-route-filter-clear");
            routeFilterClear?.addEventListener("click", (e) => {
                e.stopPropagation();
                this.clearRouteFilter();
            });

            const telRouteBtn = document.getElementById("hbds-tel-route-num");
            telRouteBtn?.addEventListener("click", (e) => {
                e.stopPropagation();
                if (!this.selectedUUID) return;
                const bus = this.latestBusData.get(this.selectedUUID);
                if (bus && bus.routeNum) {
                    this.filterByRoute(String(bus.routeNum));
                }
            });

            collapseBtn?.addEventListener("click", () => {
                this.isPanelCollapsed = true;
                this._syncPanelState();
            });
            reopenBtn?.addEventListener("click", () => {
                this.isPanelCollapsed = false;
                if (window.innerWidth <= 900) this.hideTelemetry();
                this._syncPanelState();
            });

            searchInput?.addEventListener("input", () => {
                searchClear?.classList.toggle("hidden", !searchInput.value);
                this._syncMarkerVisibility();
                this._renderList();
            });
            searchClear?.addEventListener("click", () => {
                if (searchInput) searchInput.value = "";
                searchClear.classList.add("hidden");
                this._syncMarkerVisibility();
                this._renderList();
            });

            filtersWrap?.addEventListener("click", (e) => {
                const btn = e.target.closest("button[data-filter]");
                if (!btn) return;
                this.activeFilter = btn.dataset.filter;
                filtersWrap.querySelectorAll("button[data-filter]").forEach((b) => {
                    const act = b === btn;
                    b.className = act
                        ? "px-2 py-1.5 rounded-md bg-black text-white text-[11px] font-bold transition truncate"
                        : "px-2 py-1.5 rounded-md bg-card border border-border text-muted-foreground hover:text-foreground hover:bg-accent text-[11px] font-bold transition truncate";
                });
                this._syncMarkerVisibility();
                this._renderList();
            });

            listEl?.addEventListener("click", (e) => {
                const routeBadge = e.target.closest("[data-route-filter]");
                if (routeBadge) {
                    e.stopPropagation();
                    const r = routeBadge.dataset.routeFilter;
                    if (r && r !== "N/A") this.filterByRoute(r);
                    return;
                }
                const btn = e.target.closest("button[data-uuid]");
                if (btn) this.focusOnBus(btn.dataset.uuid);
            });

            recenterBtn?.addEventListener("click", () => {
                this.followSelected = false;
                this._syncFollowUI();
                this.instance?.flyTo([ORIGIN_LAT, ORIGIN_LNG], DEFAULT_ZOOM, { duration: 0.45 });
            });
            zoomInBtn?.addEventListener("click", () => this.instance?.zoomIn());
            zoomOutBtn?.addEventListener("click", () => this.instance?.zoomOut());

            telFollowBtn?.addEventListener("click", (e) => {
                e.stopPropagation();
                this.followSelected = !this.followSelected;
                this._syncFollowUI();
                if (this.followSelected && this.selectedUUID && this.latestBusData.has(this.selectedUUID)) {
                    const b = this.latestBusData.get(this.selectedUUID);
                    const p = robloxToLatLng(b.x, b.z);
                    this.instance?.panTo([p.lat, p.lng], { animate: true, duration: 0.45 });
                }
            });
            telFocusBtn?.addEventListener("click", (e) => {
                e.stopPropagation();
                if (this.selectedUUID) this.focusOnBus(this.selectedUUID);
            });
            telCloseBtn?.addEventListener("click", (e) => {
                e.stopPropagation();
                this.hideTelemetry();
            });
        },

        _syncPanelState() {
            const panel = document.getElementById("hbds-radar-panel");
            const reopen = document.getElementById("hbds-reopen-btn");
            const tel = document.getElementById("hbds-telemetry-card");
            const stopCard = document.getElementById("hbds-stop-card");
            const disclaimer = document.getElementById("hbds-disclaimer-bar");
            if (panel) panel.classList.toggle("is-collapsed", this.isPanelCollapsed);
            if (reopen) reopen.classList.toggle("is-visible", this.isPanelCollapsed);
            if (tel) tel.classList.toggle("panel-collapsed", this.isPanelCollapsed);
            if (stopCard) stopCard.classList.toggle("panel-collapsed", this.isPanelCollapsed);
            if (disclaimer) disclaimer.classList.toggle("panel-collapsed", this.isPanelCollapsed);
        },

        _syncFollowUI() {
            const btn = document.getElementById("hbds-tel-follow-btn");
            const txt = document.getElementById("hbds-tel-follow-text");
            if (!btn || !txt) return;
            if (this.followSelected) {
                btn.className = "py-2 px-3 rounded-md bg-black text-white text-xs font-bold flex items-center justify-center gap-1.5 transition";
                txt.textContent = "Đang bám theo";
            } else {
                btn.className = "py-2 px-3 rounded-md bg-card border border-border text-foreground hover:bg-accent text-xs font-bold flex items-center justify-center gap-1.5 transition";
                txt.textContent = "Bám theo xe";
            }
        },

        _matchesFilter(info) {
            const typeOk = this.activeFilter === "all" || getVehicleKind(info) === this.activeFilter;
            if (!typeOk) return false;
            if (this.activeRouteFilter) {
                return routesMatch(info?.routeNum, this.activeRouteFilter);
            }
            return true;
        },

        _getStopsForRoute(routeNum) {
            if (!this.stopsData.length || !routeNum) return [];
            const matched = [];
            for (let i = 0; i < this.stopsData.length; i++) {
                const s = this.stopsData[i];
                if (!s || !s.lat || !s.lng || !Array.isArray(s.routes)) continue;
                if (s.routes.some((r) => routesMatch(r, routeNum))) {
                    matched.push(s);
                }
            }
            return matched;
        },

        // Collapse opposite-direction stops (~120m across street) into clean corridor spine waypoints
        _clusterCorridorStops(stops, radiusM = 135) {
            const clusters = [];
            for (let i = 0; i < stops.length; i++) {
                const s = stops[i];
                let found = null;
                for (let c = 0; c < clusters.length; c++) {
                    const cl = clusters[c];
                    if (haversineMeters(s.lat, s.lng, cl.lat, cl.lng) <= radiusM) {
                        found = cl;
                        break;
                    }
                }
                if (found) {
                    found.count++;
                    found.lat += (s.lat - found.lat) / found.count;
                    found.lng += (s.lng - found.lng) / found.count;
                } else {
                    clusters.push({ lat: s.lat, lng: s.lng, count: 1 });
                }
            }
            return clusters;
        },

        // 100% Automatic Corridor Ordering: 2-pass endpoint detection + Nearest-Neighbor + 2-opt uncrossing
        _orderCorridorStops(points) {
            const n = points.length;
            if (n <= 2) return points.slice();

            // Precompute pairwise distance matrix (n is typically 15..55 -> super fast!)
            const dist = Array.from({ length: n }, () => new Float64Array(n));
            for (let i = 0; i < n; i++) {
                for (let j = i + 1; j < n; j++) {
                    const d = haversineMeters(points[i].lat, points[i].lng, points[j].lat, points[j].lng);
                    dist[i][j] = d;
                    dist[j][i] = d;
                }
            }

            // 2-pass farthest-point search to find true terminus A
            let endA = 0, maxD = -1;
            for (let i = 1; i < n; i++) {
                if (dist[0][i] > maxD) { maxD = dist[0][i]; endA = i; }
            }

            // Greedy nearest-neighbor chain starting from terminus A
            const visited = new Uint8Array(n);
            const order = [endA];
            visited[endA] = 1;
            let cur = endA;
            for (let step = 1; step < n; step++) {
                let best = -1, bestD = Infinity;
                for (let j = 0; j < n; j++) {
                    if (!visited[j] && dist[cur][j] < bestD) {
                        bestD = dist[cur][j];
                        best = j;
                    }
                }
                if (best === -1) break;
                visited[best] = 1;
                order.push(best);
                cur = best;
            }

            // Fast 2-opt uncrossing pass to eliminate any zigzags/backtracking
            let improved = true;
            let guard = 0;
            while (improved && guard < 40) {
                improved = false;
                guard++;
                for (let i = 0; i < order.length - 2; i++) {
                    for (let j = i + 2; j < order.length - 1; j++) {
                        const a = order[i], b = order[i + 1], c = order[j], d = order[j + 1];
                        if (dist[a][c] + dist[b][d] + 5 < dist[a][b] + dist[c][d]) {
                            let l = i + 1, r = j;
                            while (l < r) {
                                const tmp = order[l];
                                order[l] = order[r];
                                order[r] = tmp;
                                l++; r--;
                            }
                            improved = true;
                        }
                    }
                }
            }

            return order.map((idx) => points[idx]);
        },

        // Auto-build real-road polyline via OSRM (same engine as main web page_reference.js, chunked safely)
        async _buildAutoRouteLatLngs(routeNum, stops) {
            const cacheKey = normalizeRouteKey(routeNum);
            if (this.routeCache.has(cacheKey)) return this.routeCache.get(cacheKey);
            try {
                const ssRaw = sessionStorage.getItem(`hbds_route_v1_${cacheKey}`);
                if (ssRaw) {
                    const parsed = JSON.parse(ssRaw);
                    if (Array.isArray(parsed) && parsed.length >= 2) {
                        this.routeCache.set(cacheKey, parsed);
                        return parsed;
                    }
                }
            } catch (_) {}

            const spine = this._orderCorridorStops(this._clusterCorridorStops(stops, 135));
            if (spine.length < 2) return spine.map((p) => [p.lat, p.lng]);

            // Downsample slightly if > 48 spine points so we stay within 2 fast OSRM calls
            let waypoints = spine;
            if (spine.length > 48) {
                const step = (spine.length - 1) / 47;
                waypoints = [];
                for (let k = 0; k < 48; k++) waypoints.push(spine[Math.round(k * step)]);
            }

            const CHUNK = 24;
            const mergedLatLngs = [];
            let osrmOk = false;

            for (let start = 0; start < waypoints.length - 1; start += (CHUNK - 1)) {
                const slice = waypoints.slice(start, start + CHUNK);
                if (slice.length < 2) break;
                const coordsStr = slice.map((s) => `${s.lng.toFixed(6)},${s.lat.toFixed(6)}`).join(";");
                const osrmUrl = `https://router.project-osrm.org/route/v1/driving/${coordsStr}?overview=full&geometries=geojson`;
                try {
                    const resp = await fetch(osrmUrl);
                    if (resp.ok) {
                        const data = await resp.json();
                        const coords = data?.code === "Ok" && data.routes?.[0]?.geometry?.coordinates;
                        if (Array.isArray(coords) && coords.length >= 2) {
                            osrmOk = true;
                            for (let ci = 0; ci < coords.length; ci++) {
                                const pt = [coords[ci][1], coords[ci][0]];
                                if (mergedLatLngs.length > 0 && ci === 0) {
                                    const prev = mergedLatLngs[mergedLatLngs.length - 1];
                                    if (Math.abs(prev[0] - pt[0]) < 1e-6 && Math.abs(prev[1] - pt[1]) < 1e-6) continue;
                                }
                                mergedLatLngs.push(pt);
                            }
                            continue;
                        }
                    }
                } catch (_) {}
                // Graceful fallback for this chunk if OSRM fails
                slice.forEach((s, si) => {
                    if (mergedLatLngs.length > 0 && si === 0) return;
                    mergedLatLngs.push([s.lat, s.lng]);
                });
            }

            const finalPts = mergedLatLngs.length >= 2 ? mergedLatLngs : waypoints.map((p) => [p.lat, p.lng]);
            if (osrmOk) {
                this.routeCache.set(cacheKey, finalPts);
                try { sessionStorage.setItem(`hbds_route_v1_${cacheKey}`, JSON.stringify(finalPts)); } catch (_) {}
            }
            return finalPts;
        },

        _clearRouteLayer() {
            if (this.routeLayer && this.instance) {
                this.instance.removeLayer(this.routeLayer);
            }
            this.routeLayer = null;
        },

        _syncRouteFilterBar(metaHtml) {
            const bar = document.getElementById("hbds-route-filter-bar");
            const badge = document.getElementById("hbds-route-filter-badge");
            const nameEl = document.getElementById("hbds-route-filter-name");
            const metaEl = document.getElementById("hbds-route-filter-meta");
            if (!bar) return;

            if (!this.activeRouteFilter) {
                bar.classList.add("hidden");
                return;
            }
            bar.classList.remove("hidden");
            const rLabel = String(this.activeRouteFilter);
            const isEv = isEvRouteNumber(rLabel);
            if (badge) {
                badge.textContent = rLabel;
                badge.style.background = isEv ? "var(--tone-green,#16a34a)" : "";
                badge.style.color = isEv ? "#ffffff" : "";
            }
            if (nameEl) nameEl.textContent = rLabel;
            if (metaEl && typeof metaHtml === "string") metaEl.innerHTML = metaHtml;
        },

        _syncReopenCount() {
            const reopenCount = document.getElementById("hbds-reopen-count");
            if (!reopenCount) return;
            if (this.activeRouteFilter) {
                const filtered = Array.from(this.latestBusData.values()).filter((b) => this._matchesFilter(b)).length;
                reopenCount.textContent = `Tuyến ${this.activeRouteFilter} · ${filtered} xe`;
            } else {
                reopenCount.textContent = `${this.latestBusData.size} xe`;
            }
        },

        clearRouteFilter() {
            this._routeReqSeq++;
            this.activeRouteFilter = null;
            this._clearRouteLayer();
            this._syncRouteFilterBar();
            this._syncMarkerVisibility();
            this._renderList();
            this._syncReopenCount();
        },

        async filterByRoute(routeNum) {
            const cleanRoute = String(routeNum || "").trim();
            if (!cleanRoute) return;

            // Toggle off if clicking the already-active route number
            if (this.activeRouteFilter && routesMatch(this.activeRouteFilter, cleanRoute)) {
                this.clearRouteFilter();
                return;
            }

            const reqId = ++this._routeReqSeq;
            this.activeRouteFilter = cleanRoute;
            this.followSelected = false;
            this._syncFollowUI();

            // If selected bus is not on this route, close telemetry card
            if (this.selectedUUID) {
                const selBus = this.latestBusData.get(this.selectedUUID);
                if (!selBus || !routesMatch(selBus.routeNum, cleanRoute)) {
                    this.hideTelemetry();
                }
            }

            this._syncMarkerVisibility();
            this._renderList();
            this._syncReopenCount();
            this._clearRouteLayer();

            this._syncRouteFilterBar(
                `<span class="inline-flex items-center gap-1.5"><span class="tracker-dots tracker-dots-xs text-muted-foreground" aria-hidden="true"><span></span><span></span><span></span></span><span>Đang tự động dựng lộ trình...</span></span>`
            );

            // Ensure stops DB is loaded before reconstructing route
            if (!this.stopsData.length) {
                await this._loadStopsData();
            }
            if (reqId !== this._routeReqSeq) return;

            const routeStops = this._getStopsForRoute(cleanRoute);
            const activeBusCount = Array.from(this.latestBusData.values()).filter((b) => this._matchesFilter(b)).length;

            if (routeStops.length < 2) {
                this._syncRouteFilterBar(`${activeBusCount} xe đang chạy · Chưa đủ dữ liệu trạm để vẽ lộ trình`);
                return;
            }

            const latlngs = await this._buildAutoRouteLatLngs(cleanRoute, routeStops);
            if (reqId !== this._routeReqSeq || !this.instance) return;

            const isEv = isEvRouteNumber(cleanRoute);
            const routeColor = isEv ? "#22c55e" : "#38bdf8";
            const layers = [];

            if (latlngs.length >= 2) {
                // Dark casing + crisp solid route line (distinct from white live bus GPS trail)
                layers.push(L.polyline(latlngs, {
                    color: "#09090b",
                    weight: 8,
                    opacity: 0.85,
                    lineCap: "round",
                    lineJoin: "round",
                    pane: "hbdsStopsPane"
                }));
                layers.push(L.polyline(latlngs, {
                    color: routeColor,
                    weight: 4,
                    opacity: 0.96,
                    lineCap: "round",
                    lineJoin: "round",
                    pane: "hbdsStopsPane"
                }));
            }

            // Plot all stops belonging to this route (clickable, low-zIndex pane)
            const dotIcon = L.divIcon({
                className: "hbds-stop-marker",
                html: `<div class="hbds-route-stop-dot ${isEv ? "is-ev" : ""}"></div>`,
                iconSize: [12, 12],
                iconAnchor: [6, 6]
            });
            for (let i = 0; i < routeStops.length; i++) {
                const stop = routeStops[i];
                const m = L.marker([stop.lat, stop.lng], { icon: dotIcon, pane: "hbdsStopsPane" });
                m.on("click", (e) => {
                    L.DomEvent.stopPropagation(e);
                    this.showStopCard(stop);
                });
                layers.push(m);
            }

            this.routeLayer = L.layerGroup(layers).addTo(this.instance);
            this._syncRouteFilterBar(`${activeBusCount} xe đang chạy · ${routeStops.length} điểm dừng`);

            // Fit map cleanly to show the entire route + active buses
            try {
                const bounds = L.latLngBounds(latlngs);
                for (const [uuid, info] of this.latestBusData.entries()) {
                    if (this._matchesFilter(info)) {
                        const bp = robloxToLatLng(info.x, info.z);
                        bounds.extend([bp.lat, bp.lng]);
                    }
                }
                if (bounds.isValid()) {
                    const padLeft = (!this.isPanelCollapsed && window.innerWidth > 900) ? 380 : 32;
                    this.instance.fitBounds(bounds, {
                        paddingTopLeft: [padLeft, 48],
                        paddingBottomRight: [48, 96],
                        maxZoom: 16,
                        animate: true,
                        duration: 0.55
                    });
                }
            } catch (_) {}

            if (window.innerWidth <= 900) {
                this.isPanelCollapsed = true;
                this._syncPanelState();
            }
        },

        _syncMarkerVisibility() {
            if (!this.instance) return;
            for (const [uuid, marker] of this.markers.entries()) {
                const info = this.latestBusData.get(uuid);
                const visible = info && this._matchesFilter(info);
                if (visible && !this.instance.hasLayer(marker)) marker.addTo(this.instance);
                else if (!visible && this.instance.hasLayer(marker)) this.instance.removeLayer(marker);
            }
        },

        _updateTrail() {
            if (this.activeTrailLine && this.instance) {
                this.instance.removeLayer(this.activeTrailLine);
                this.activeTrailLine = null;
            }
            if (!this.selectedUUID || !this.instance) return;
            const pts = this.busTrails.get(this.selectedUUID);
            if (!pts || pts.length < 2) return;
            // Solid white route line with crisp black casing
            const outerLine = L.polyline(pts, {
                color: "#09090b",
                weight: 7,
                opacity: 0.92,
                lineCap: "round",
                lineJoin: "round"
            });
            const innerLine = L.polyline(pts, {
                color: "#ffffff",
                weight: 3.5,
                opacity: 1,
                lineCap: "round",
                lineJoin: "round"
            });
            this.activeTrailLine = L.layerGroup([outerLine, innerLine]).addTo(this.instance);
        },

        _renderList() {
            const listEl = document.getElementById("hbds-radar-list");
            if (!listEl) return;
            const nowSec = Math.floor(Date.now() / 1000);
            const items = Array.from(this.latestBusData.entries())
                .map(([uuid, info]) => ({ uuid, info }))
                .filter(({ info }) => this._matchesFilter(info))
                .sort((a, b) => String(a.info.routeNum || "ZZZ").localeCompare(String(b.info.routeNum || "ZZZ"), undefined, { numeric: true }));

            if (items.length === 0) {
                listEl.innerHTML = `
                    <div class="my-auto py-10 px-4 text-center">
                        <div class="w-10 h-10 rounded-lg bg-muted border border-border flex items-center justify-center mx-auto mb-2.5 text-muted-foreground">
                            <i class="fa-solid fa-bus text-sm"></i>
                        </div>
                        <div class="text-xs font-bold text-foreground mb-1">${this.latestBusData.size === 0 ? "Chưa có xe buýt nào hoạt động" : "Không tìm thấy xe phù hợp"}</div>
                        <div class="text-[11px] text-muted-foreground leading-relaxed">${this.latestBusData.size === 0 ? "Khi có người chơi lái xe trong HBDS, vị trí xe sẽ tự động xuất hiện trực tiếp tại đây." : "Thử đổi từ khóa hoặc bộ lọc loại xe."}</div>
                    </div>
                `;
                return;
            }

            listEl.innerHTML = items.map(({ uuid, info }) => {
                const kind = getVehicleKind(info);
                const rNum = esc(info.routeNum || "N/A");
                const rName = esc(info.route || "Out of Service");
                const plate = esc(info.plate || "Unknown Plate");
                const age = info.updatedAt ? Math.max(0, nowSec - Number(info.updatedAt)) : 0;
                const isSel = uuid === this.selectedUUID;
                const isRouteFiltered = this.activeRouteFilter && routesMatch(info.routeNum, this.activeRouteFilter);
                const badgeStyle = kind === "ev"
                    ? "background:var(--tone-green,#16a34a);color:#ffffff;border-color:transparent;"
                    : (kind === "shuttle"
                        ? "background:var(--tone-purple,#7c3aed);color:#ffffff;border-color:transparent;"
                        : (isRouteFiltered ? "background:var(--primary);color:var(--primary-foreground);border-color:transparent;" : ""));

                return `
                    <button type="button" data-uuid="${esc(uuid)}" class="w-full text-left p-2.5 rounded-md border transition flex items-center gap-2.5 ${isSel ? "bg-accent border-ring" : "bg-card border-border hover:bg-accent"}">
                        <span data-route-filter="${rNum}" title="Bấm để lọc & xem lộ trình tuyến ${rNum}" style="${badgeStyle}" class="hbds-route-badge-click min-w-[44px] h-9 px-2 rounded-md bg-muted border border-border font-mono text-xs font-extrabold text-foreground flex items-center justify-center shrink-0">${rNum}</span>
                        <div class="min-w-0 flex-1">
                            <div class="text-xs font-bold text-foreground truncate">${rName}</div>
                            <div class="flex items-center gap-2 text-[11px] text-muted-foreground mt-0.5">
                                <span class="font-mono truncate">${plate}</span>
                                <span>·</span>
                                <span class="font-mono shrink-0">${formatHeading(info.heading)}</span>
                            </div>
                        </div>
                        <span class="font-mono text-[10px] text-muted-foreground shrink-0">${age <= 1 ? "live" : age + "s"}</span>
                    </button>
                `;
            }).join("");
        },

        showTelemetry(uuid) {
            const bus = this.latestBusData.get(uuid);
            if (!bus) return this.hideTelemetry();
            this.hideStopCard();
            this.selectedUUID = uuid;

            const card = document.getElementById("hbds-telemetry-card");
            const rNumEl = document.getElementById("hbds-tel-route-num");
            const rNameEl = document.getElementById("hbds-tel-route-name");
            const badgeEl = document.getElementById("hbds-tel-type-badge");
            const plateEl = document.getElementById("hbds-tel-plate");
            const headEl = document.getElementById("hbds-tel-heading");
            const sigEl = document.getElementById("hbds-tel-signal");

            const kind = getVehicleKind(bus);
            const nowSec = Math.floor(Date.now() / 1000);
            const age = bus.updatedAt ? Math.max(0, nowSec - Number(bus.updatedAt)) : 0;

            if (rNumEl) {
                rNumEl.textContent = bus.routeNum ?? "N/A";
                if (kind === "ev") { rNumEl.style.background = "var(--tone-green,#16a34a)"; rNumEl.style.color = "#fff"; }
                else if (kind === "shuttle") { rNumEl.style.background = "var(--tone-purple,#7c3aed)"; rNumEl.style.color = "#fff"; }
                else { rNumEl.style.background = ""; rNumEl.style.color = ""; }
            }
            if (badgeEl) {
                if (kind === "shuttle") {
                    badgeEl.textContent = "Shuttle";
                    badgeEl.style.cssText = "background:var(--tone-purple-soft);color:var(--tone-purple-text);border:1px solid var(--tone-purple-border);";
                    badgeEl.classList.remove("hidden");
                } else {
                    badgeEl.classList.add("hidden");
                }
            }
            if (rNameEl) rNameEl.textContent = bus.route ?? "Out of Service";
            if (plateEl) plateEl.textContent = bus.plate ?? "Unknown Plate";
            if (headEl) headEl.textContent = formatHeading(bus.heading);
            if (sigEl) sigEl.textContent = age <= 2 ? "Trực tiếp" : `${age}s trước`;

            if (card) card.classList.add("is-open");
            this._syncFollowUI();
            this._updateTrail();
            this._renderList();
        },

        hideTelemetry() {
            this.selectedUUID = null;
            this.lastSelectedPos = null;
            const card = document.getElementById("hbds-telemetry-card");
            if (card) card.classList.remove("is-open");
            this._updateTrail();
            this._renderList();
        },

        focusOnBus(uuid) {
            const bus = this.latestBusData.get(uuid);
            if (!bus) return this.hideTelemetry();
            const pos = robloxToLatLng(bus.x, bus.z);
            const targetZoom = DEFAULT_ZOOM + FOCUS_ZOOM_DELTA;
            this.lastSelectedPos = pos;
            this.followSelected = true;
            this.instance?.flyTo([pos.lat, pos.lng], Math.max(this.instance.getZoom(), targetZoom), { duration: 0.5 });
            if (window.innerWidth <= 900) {
                this.isPanelCollapsed = true;
                this._syncPanelState();
            }
            this.showTelemetry(uuid);
        },

        _createBusIcon(info) {
            const angle = (Number(info?.heading) || 0) + HEADING_OFFSET_DEG;
            const half = BUS_SPRITE_SIZE / 2;
            const spriteUrl = getBusSpriteUrl(info);
            const kind = getVehicleKind(info);
            const rNum = esc(info?.routeNum || "");
            const tagCls = kind === "ev" ? "is-ev" : (kind === "shuttle" ? "is-shuttle" : "");
            const tagHtml = rNum ? `<span class="hbds-route-tag ${tagCls}">${rNum}</span>` : "";

            return L.divIcon({
                className: "hbds-bus-marker",
                html: `<div class="hbds-bus-wrap" style="width:${BUS_SPRITE_SIZE}px;height:${BUS_SPRITE_SIZE}px;"><div class="hbds-bus-rotator" style="width:${BUS_SPRITE_SIZE}px;height:${BUS_SPRITE_SIZE}px;transform:rotate(${angle}deg);"><img src="${spriteUrl}" alt="Bus" /></div>${tagHtml}</div>`,
                iconSize: [BUS_SPRITE_SIZE, BUS_SPRITE_SIZE],
                iconAnchor: [half, half]
            });
        },

        _removeMarker(uuid) {
            const marker = this.markers.get(uuid);
            if (marker && this.instance) {
                this.instance.removeLayer(marker);
                this.markers.delete(uuid);
            }
            this.latestBusData.delete(uuid);
            this.busTrails.delete(uuid);
            if (this.selectedUUID === uuid) this.hideTelemetry();
        },

        _connectFirebase() {
            if (this._dbRef) return;
            const dbUrl = decodeBase64Url(FIREBASE_DB_URL_B64);
            const dot1 = document.getElementById("hbds-radar-dot");
            const dot2 = document.getElementById("hbds-reopen-dot");
            const statusText = document.getElementById("hbds-status-text");

            if (!/^https:\/\/[a-z0-9-]+\.firebaseio\.com$/i.test(dbUrl) || typeof window.firebase === "undefined") {
                dot1?.classList.add("is-error");
                dot2?.classList.add("is-error");
                if (statusText) statusText.textContent = "Lỗi cấu hình máy chủ dữ liệu";
                return;
            }

            try {
                const existing = window.firebase.apps.find((a) => a.name === "hbds-radar");
                this._fbApp = existing || window.firebase.initializeApp({ databaseURL: dbUrl }, "hbds-radar");
                const db = this._fbApp.database();
                this._dbRef = db.ref("buses");

                this._dbRef.on("value", (snapshot) => {
                    dot1?.classList.remove("is-error");
                    dot2?.classList.remove("is-error");
                    const raw = snapshot.val();
                    const buses = raw && typeof raw === "object" ? raw : {};
                    const nowSec = Math.floor(Date.now() / 1000);
                    const visibleUUIDs = new Set();

                    for (const [uuid, info] of Object.entries(buses)) {
                        if (!info || typeof info !== "object") continue;
                        const ageSec = info.updatedAt ? nowSec - Number(info.updatedAt) : 0;
                        if (ageSec > STALE_AFTER_SEC) continue;

                        visibleUUIDs.add(uuid);
                        this.latestBusData.set(uuid, info);
                        const pos = robloxToLatLng(info.x, info.z);

                        let trail = this.busTrails.get(uuid);
                        if (!trail) {
                            trail = [[pos.lat, pos.lng]];
                            this.busTrails.set(uuid, trail);
                        } else {
                            const prev = trail[trail.length - 1];
                            if (Math.abs(prev[0] - pos.lat) > 0.00004 || Math.abs(prev[1] - pos.lng) > 0.00004) {
                                trail.push([pos.lat, pos.lng]);
                                if (trail.length > 40) trail.shift();
                            }
                        }

                        if (this.markers.has(uuid)) {
                            const marker = this.markers.get(uuid);
                            marker.setLatLng([pos.lat, pos.lng]);
                            marker.setIcon(this._createBusIcon(info));
                        } else if (this.instance) {
                            const marker = L.marker([pos.lat, pos.lng], { icon: this._createBusIcon(info) })
                                .on("click", (e) => {
                                    L.DomEvent.stopPropagation(e);
                                    this.focusOnBus(uuid);
                                });
                            if (this._matchesFilter(info)) marker.addTo(this.instance);
                            this.markers.set(uuid, marker);
                        }

                        if (this.selectedUUID === uuid) {
                            this.showTelemetry(uuid);
                            const moved = !this.lastSelectedPos
                                || Math.abs(pos.lat - this.lastSelectedPos.lat) > 1e-7
                                || Math.abs(pos.lng - this.lastSelectedPos.lng) > 1e-7;
                            if (moved && this.followSelected) {
                                this.lastSelectedPos = pos;
                                this.instance?.panTo([pos.lat, pos.lng], { animate: true, duration: 0.45, noMoveStart: true });
                            }
                        }
                    }

                    for (const uuid of Array.from(this.markers.keys())) {
                        if (!visibleUUIDs.has(uuid)) this._removeMarker(uuid);
                    }

                    const total = visibleUUIDs.size;
                    const countBadge = document.getElementById("hbds-count-badge");
                    if (countBadge) countBadge.textContent = String(total);
                    this._syncReopenCount();
                    if (statusText) {
                        statusText.textContent = total > 0
                            ? `Đang theo dõi ${total} xe trực tuyến`
                            : "Trực tuyến · Chưa có xe hoạt động";
                    }

                    this._syncMarkerVisibility();
                    this._renderList();
                    if (this.activeRouteFilter && this.stopsData.length) {
                        const filteredCount = Array.from(this.latestBusData.values()).filter((b) => this._matchesFilter(b)).length;
                        const stopCount = this._getStopsForRoute(this.activeRouteFilter).length;
                        if (stopCount >= 2 && this.routeLayer) {
                            this._syncRouteFilterBar(`${filteredCount} xe đang chạy · ${stopCount} điểm dừng`);
                        }
                    }
                    if (this.selectedStop) {
                        this._renderStopRoutes(this.selectedStop, document.getElementById("hbds-stop-routes"));
                    }
                }, () => {
                    dot1?.classList.add("is-error");
                    dot2?.classList.add("is-error");
                    if (statusText) statusText.textContent = "Mất kết nối máy chủ tín hiệu";
                });
            } catch (_) {
                dot1?.classList.add("is-error");
                dot2?.classList.add("is-error");
                if (statusText) statusText.textContent = "Không thể khởi tạo kết nối trực tuyến";
            }
        }
    };
})();
