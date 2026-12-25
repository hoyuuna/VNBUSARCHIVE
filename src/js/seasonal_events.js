/**
 * ============================================================================
 * [SEASONAL FEATURE: VIETNAMESE HOLIDAYS HEADER PIXEL WORLD]
 * ============================================================================
 * Tự động kích hoạt theo lịch Việt Nam (UTC+7):
 *   - 'xmas'      : Giáng sinh (01/12 – 25/12) + Easter egg cặp đôi (24/12 – 25/12)
 *   - 'birthday'  : Sinh nhật VNBUSARCHIVE (06/01)
 *   - 'tet'       : Tết Nguyên Đán (23 tháng Chạp – Mùng 7 Tết Âm lịch)
 *   - 'valentine' : Valentine (14/02 — tự nhường nếu trùng Tết Nguyên Đán)
 *   - 'womensday' : Quốc tế Phụ nữ (08/03) & Phụ nữ Việt Nam (20/10)
 *   - 'midautumn' : Tết Trung Thu (10/8 – 15/8 Âm lịch)
 *   - 'national'  : Đại lễ 30/4–1/5 (28/4 – 2/5) & Quốc khánh 2/9 (30/8 – 3/9)
 *   - 'halloween' : Halloween (30/10 – 31/10)
 *
 * Xem trước bất kỳ lúc nào qua Console:
 *   app.seasonal.preview('tet' | 'midautumn' | 'national' | 'xmas' | 'xmas_love' | 'halloween' | 'valentine' | 'birthday' | 'womensday' | null)
 * ============================================================================
 */
(function () {
    'use strict';

    // Exact Gregorian dates for Mùng 1 Tết & Rằm Trung Thu (2025-2032)
    const TET_DAY1 = {
        2025: [1, 29], 2026: [2, 17], 2027: [2, 6], 2028: [1, 26],
        2029: [2, 13], 2030: [2, 3], 2031: [1, 23], 2032: [2, 11]
    };
    const MIDAUTUMN_DAY = {
        2025: [10, 6], 2026: [9, 25], 2027: [9, 15], 2028: [10, 3],
        2029: [9, 22], 2030: [9, 12], 2031: [10, 1], 2032: [9, 19]
    };

    let _previewSeason = null; // null | 'xmas' | 'xmas_love' | 'tet' | 'midautumn' | 'national'
    let _forceLovePreview = false;
    let _initialized = false;

    function getVnDate() {
        return new Date(Date.now() + 7 * 3600000);
    }

    function getLunarMonthDay(dateObj) {
        // Built-in browser Lunar calendar (UTC+7 Asia/Ho_Chi_Minh) — works for ANY year forever!
        try {
            const parts = new Intl.DateTimeFormat('en-u-ca-chinese', {
                timeZone: 'Asia/Ho_Chi_Minh',
                month: 'numeric',
                day: 'numeric'
            }).formatToParts(dateObj);
            const mPart = parts.find(p => p.type === 'month')?.value || '';
            const dPart = parts.find(p => p.type === 'day')?.value || '';
            const isLeap = /bis|leap/i.test(mPart);
            const mNum = parseInt(mPart.replace(/[^\d]/g, ''), 10);
            const dNum = parseInt(dPart.replace(/[^\d]/g, ''), 10);
            if (Number.isFinite(mNum) && Number.isFinite(dNum)) {
                return { month: mNum, day: dNum, isLeap };
            }
        } catch (e) {}
        return null;
    }

    function detectAutoSeason() {
        const nowDate = new Date();
        const vn = getVnDate();
        const y = vn.getUTCFullYear();
        const m = vn.getUTCMonth() + 1; // 1..12
        const d = vn.getUTCDate();
        const todayUtc = Date.UTC(y, m - 1, d);

        // 1. December (Christmas: 01/12 -> hết 25/12)
        if (m === 12 && d <= 25) return 'xmas';

        // 2. Sinh nhật VNBUSARCHIVE (06/01)
        if (m === 1 && d === 6) return 'birthday';

        // 3. Tết Nguyên Đán (23 tháng Chạp -> Mùng 7 Tết Âm lịch — prioritized over Valentine if overlapping!)
        const tetRef = TET_DAY1[y];
        if (tetRef) {
            const tetUtc = Date.UTC(y, tetRef[0] - 1, tetRef[1]);
            const diffDays = Math.round((todayUtc - tetUtc) / 86400000);
            if (diffDays >= -7 && diffDays <= 6) return 'tet';
        } else {
            const lunar = getLunarMonthDay(nowDate);
            if (lunar && !lunar.isLeap && ((lunar.month === 12 && lunar.day >= 23) || (lunar.month === 1 && lunar.day <= 7))) {
                return 'tet';
            }
        }

        // 4. Valentine (14/02)
        if (m === 2 && d === 14) return 'valentine';

        // 5. Quốc tế Phụ nữ (08/03) & Phụ nữ Việt Nam (20/10)
        if ((m === 3 && d === 8) || (m === 10 && d === 20)) return 'womensday';

        // 6. Tết Trung Thu (10/8 -> 15/8 Âm lịch)
        const maRef = MIDAUTUMN_DAY[y];
        if (maRef) {
            const maUtc = Date.UTC(y, maRef[0] - 1, maRef[1]);
            const diffDays = Math.round((todayUtc - maUtc) / 86400000);
            if (diffDays >= -5 && diffDays <= 0) return 'midautumn';
        } else {
            const lunar = getLunarMonthDay(nowDate);
            if (lunar && !lunar.isLeap && lunar.month === 8 && lunar.day >= 10 && lunar.day <= 15) {
                return 'midautumn';
            }
        }

        // 7. Đại lễ 30/4 - 1/5 (28/4 -> 2/5) & Quốc khánh 2/9 (30/8 -> 3/9)
        if ((m === 4 && d >= 28) || (m === 5 && d <= 2)) return 'national';
        if ((m === 8 && d >= 30) || (m === 9 && d <= 3)) return 'national';

        // 8. Halloween (30/10 -> 31/10)
        if (m === 10 && (d === 30 || d === 31)) return 'halloween';

        return null;
    }

    function getActiveSeason() {
        if (_previewSeason) return _previewSeason === 'xmas_love' ? 'xmas' : _previewSeason;
        return detectAutoSeason();
    }

    function isChristmasLoveDays() {
        if (_previewSeason === 'xmas_love' || _forceLovePreview) return true;
        if (_previewSeason && _previewSeason !== 'xmas') return false;
        const vn = getVnDate();
        const day = vn.getUTCDate();
        return vn.getUTCMonth() === 11 && day >= 24 && day <= 25;
    }

    const STORAGE_KEY = 'vnb_xmas_snow_off';
    const CANVAS_ID = 'vnb-xmas-snow-canvas';
    const TOGGLE_BTN_ID = 'vnb-xmas-snow-toggle';
    const CELL = 2; // 2x2 CSS px pixel grid
    const HEADER_H = 116; // Only cover top floating header strip
    const TARGET_IDS = [
        'vnb-sidebar',
        'vnb-sidebar-pill',
        'vnb-floating-search',
        'vnb-floating-upload',
        'vnb-sidebar-collapse'
    ];

    const state = {
        enabled: true,
        draining: false, // True when user turns off: shed existing snow then stop loop
        rafId: null,
        lastTime: 0,
        spawnAcc: 0,
        width: 0,
        dpr: 1,
        canvas: null,
        ctx: null,
        seed: Math.random() * 1000,
        flakes: [],      // Gently falling sparse snowflakes
        shedFlakes: [],  // Physics particles shed when a container shrinks/hides
        piles: new Map(), // boxId -> Map(localCol -> { height, maxH, seep, surfaceY, lastX, seepSeed })
        windPhase: Math.random() * Math.PI * 2,
        // Beta Pixel World (NPCs, mini bus, snowballs, flashes)
        world: {
            npcs: [],
            bus: null,
            busCooldown: 3.5,
            snowballs: [],
            flashes: [],
            hearts: [],
            fireworks: [],
            fireworkCd: 2.5,
            special: null,
            specialCd: 2.0,
            snowmen: new Map(), // boxId -> { localX }
            boxKeys: ''
        }
    };

    try {
        state.enabled = localStorage.getItem(STORAGE_KEY) !== '1';
    } catch (e) {
        state.enabled = true;
    }

    function isDarkMode() {
        return document.documentElement.classList.contains('theme-dark');
    }

    function ensureCanvas() {
        if (state.canvas && document.body.contains(state.canvas)) return state.canvas;
        const c = document.createElement('canvas');
        c.id = CANVAS_ID;
        c.setAttribute('aria-hidden', 'true');
        c.style.cssText = [
            'position:fixed',
            'top:0',
            'left:0',
            'right:0',
            'width:100%',
            `height:${HEADER_H}px`,
            'pointer-events:none',
            'z-index:2055',
            'image-rendering:pixelated'
        ].join(';');
        document.body.appendChild(c);
        state.canvas = c;
        state.ctx = c.getContext('2d');
        resizeCanvas(true);
        return c;
    }

    function resizeCanvas(force) {
        if (!state.canvas || !state.ctx) return;
        const rect = state.canvas.getBoundingClientRect();
        const w = Math.max(1, Math.round(rect.width || window.innerWidth || document.documentElement.clientWidth || 1024));
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const expectedW = Math.round(w * dpr);
        const expectedH = Math.round(HEADER_H * dpr);
        if (!force && w === state.width && dpr === state.dpr && state.canvas.width === expectedW && state.canvas.height === expectedH) return;
        state.width = w;
        state.dpr = dpr;
        state.canvas.width = expectedW;
        state.canvas.height = expectedH;
        state.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        state.ctx.imageSmoothingEnabled = false;
    }

    // Exact Y coordinate on the top surface of a container, following its top-left & top-right rounded corners
    function getSurfaceY(box, localX) {
        if (box.rTL > 0 && localX < box.rTL) {
            const dx = box.rTL - localX;
            const drop = box.rTL - Math.sqrt(Math.max(0, box.rTL * box.rTL - dx * dx));
            return box.top + drop;
        }
        if (box.rTR > 0 && localX > box.width - box.rTR) {
            const dx = localX - (box.width - box.rTR);
            const drop = box.rTR - Math.sqrt(Math.max(0, box.rTR * box.rTR - dx * dx));
            return box.top + drop;
        }
        return box.top;
    }

    // Smooth pseudo-random height cap (2..5 cells = 4..10px) so drifts vary gently
    function getColumnMaxH(boxIdx, localCol, localX, box) {
        const s = state.seed + boxIdx * 37.3;
        const n =
            0.50 * Math.sin(localCol * 0.21 + s) +
            0.30 * Math.sin(localCol * 0.47 + s * 1.7) +
            0.20 * Math.sin(localCol * 0.89 + s * 2.3);
        const base = 2.2 + ((n + 1) * 0.5) * 2.6;
        // Gently taper thickness along the steeper part of the rounded corner (never piling thick on the vertical side)
        let cornerTaper = 1;
        if (box.rTL > 0 && localX < box.rTL) {
            const frac = (box.rTL - localX) / box.rTL;
            cornerTaper = Math.max(0.28, 1 - frac * frac * 0.72);
        } else if (box.rTR > 0 && localX > box.width - box.rTR) {
            const frac = (localX - (box.width - box.rTR)) / box.rTR;
            cornerTaper = Math.max(0.28, 1 - frac * frac * 0.72);
        }
        return Math.max(1, Math.round(base * cornerTaper));
    }

    function isElementVisible(el) {
        let cur = el;
        while (cur && cur !== document.body) {
            const cs = window.getComputedStyle(cur);
            if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) < 0.2 || cs.pointerEvents === 'none') {
                return false;
            }
            cur = cur.parentElement;
        }
        return true;
    }

    function getActiveBoxes(canvasRect) {
        if (document.body.classList.contains('auth-view-active')) return [];
        const offX = canvasRect ? canvasRect.left : 0;
        const offY = canvasRect ? canvasRect.top : 0;
        const boxes = [];
        for (let i = 0; i < TARGET_IDS.length; i++) {
            const id = TARGET_IDS[i];
            // Only accumulate snow on #vnb-sidebar on desktop (>= 1024px) where it floats alongside content
            if (id === 'vnb-sidebar' && (window.innerWidth < 1024 || !document.body.classList.contains('vnb-sidebar-open'))) continue;
            const el = document.getElementById(id);
            if (!el || !isElementVisible(el)) continue;
            const rect = el.getBoundingClientRect();
            const relTop = rect.top - offY;
            const relLeft = rect.left - offX;
            const relRight = rect.right - offX;
            const relBottom = rect.bottom - offY;
            if (rect.width < 10 || rect.height < 10 || relRight < 10 || relTop < -5 || relTop > HEADER_H - 12) continue;
            const cs = window.getComputedStyle(el);
            const maxR = Math.min(rect.width * 0.5, rect.height * 0.5);
            const rTL = Math.min(maxR, parseFloat(cs.borderTopLeftRadius) || 0);
            const rTR = Math.min(maxR, parseFloat(cs.borderTopRightRadius) || 0);
            boxes.push({
                id: TARGET_IDS[i],
                idx: i,
                rawLeft: relLeft,
                rawRight: relRight,
                width: rect.width,
                left: relLeft + 1.5,
                right: relRight - 1.5,
                top: relTop,
                bottom: relBottom,
                rTL,
                rTR
            });
        }
        return boxes;
    }

    function findBoxForX(boxes, x) {
        for (let i = 0; i < boxes.length; i++) {
            if (x >= boxes[i].left && x <= boxes[i].right) return boxes[i];
        }
        return null;
    }

    function getOrCreatePile(boxId) {
        let pile = state.piles.get(boxId);
        if (!pile) {
            pile = new Map();
            state.piles.set(boxId, pile);
        }
        return pile;
    }

    function shedEntry(entry) {
        const x = entry.lastX;
        const count = Math.ceil(entry.height);
        for (let k = 0; k < count; k++) {
            state.shedFlakes.push({
                x: x + (Math.random() - 0.5) * 1.5,
                y: entry.surfaceY - (k + 1) * CELL,
                vx: (Math.random() - 0.5) * 26,
                vy: 10 + Math.random() * 28,
                size: CELL,
                alpha: 0.85,
                life: 0,
                maxLife: 0.65 + Math.random() * 0.45
            });
        }
        if (entry.seep > 0.25) {
            state.shedFlakes.push({
                x,
                y: entry.surfaceY + 2 + Math.random() * 4,
                vx: (Math.random() - 0.5) * 14,
                vy: 8 + Math.random() * 18,
                size: CELL,
                alpha: 0.35,
                life: 0,
                maxLife: 0.4 + Math.random() * 0.25
            });
        }
    }

    function shedAllSnow() {
        state.piles.forEach((pile) => {
            pile.forEach((entry) => {
                if (entry.height > 0 || entry.seep > 0) shedEntry(entry);
            });
        });
        state.piles.clear();
    }

    function spawnFlake(boxes) {
        const w = state.width || window.innerWidth || 1024;
        // 55% bias toward spawning near active floating containers so accumulation feels alive while keeping overall snow sparse
        let x;
        if (boxes.length > 0 && Math.random() < 0.55) {
            const b = boxes[Math.floor(Math.random() * boxes.length)];
            const pad = 28;
            x = Math.max(0, Math.min(w - CELL, b.left - pad + Math.random() * (b.right - b.left + pad * 2)));
        } else {
            x = Math.random() * w;
        }
        const isBig = Math.random() < 0.22;
        state.flakes.push({
            x,
            y: -CELL - Math.random() * 4,
            vy: 15 + Math.random() * 15, // slow & floaty
            swayAmp: 10 + Math.random() * 16,
            swayFreq: 1.1 + Math.random() * 1.4,
            phase: Math.random() * Math.PI * 2,
            size: isBig ? CELL + 1 : CELL,
            alpha: 0.55 + Math.random() * 0.35
        });
    }

    function depositAt(box, localCol, depth = 0) {
        const localX = localCol * CELL + CELL * 0.5;
        if (localX < 1.5 || localX > box.width - 1.5) return;
        const pile = getOrCreatePile(box.id);
        let entry = pile.get(localCol);
        const maxH = getColumnMaxH(box.idx, localCol, localX, box);
        const surfY = getSurfaceY(box, localX);
        const worldX = box.rawLeft + localCol * CELL;
        if (!entry) {
            entry = {
                height: 0,
                maxH,
                seep: 0,
                surfaceY: surfY,
                lastX: worldX,
                seepSeed: Math.random() * 100
            };
            pile.set(localCol, entry);
        } else {
            entry.maxH = maxH;
            entry.surfaceY = surfY;
            entry.lastX = worldX;
        }

        if (entry.height < entry.maxH) {
            entry.height = Math.min(entry.maxH, entry.height + 1);
            // Gentle sandpile relaxation: slide excess 1 cell to lower supported neighbor
            if (depth < 4) {
                const canLeft = (localCol - 1) * CELL + CELL * 0.5 >= 1.5;
                const canRight = (localCol + 1) * CELL + CELL * 0.5 <= box.width - 1.5;
                const leftH = pile.get(localCol - 1)?.height || 0;
                const rightH = pile.get(localCol + 1)?.height || 0;
                if (canLeft && entry.height - leftH >= 2) {
                    entry.height -= 1;
                    depositAt(box, localCol - 1, depth + 1);
                } else if (canRight && entry.height - rightH >= 2) {
                    entry.height -= 1;
                    depositAt(box, localCol + 1, depth + 1);
                }
            }
        } else {
            // Already at local cap -> soak ("ngấm") slightly deeper into container top edge
            entry.seep = Math.min(1, entry.seep + 0.14);
        }
    }

    function step(now) {
        if (!state.enabled && !state.draining) {
            state.rafId = null;
            return;
        }
        state.rafId = window.requestAnimationFrame(step);

        if (document.hidden) {
            state.lastTime = now;
            return;
        }

        const dt = Math.min(0.05, state.lastTime ? (now - state.lastTime) / 1000 : 0.016);
        state.lastTime = now;

        const ctx = state.ctx;
        if (!ctx || !state.canvas) return;

        // Re-sync DPR/size and re-apply transform every frame so GPU context reset/tab-sleep can NEVER shrink snow to 1/dpr!
        resizeCanvas(false);
        const w = state.width;
        const dpr = state.dpr;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.imageSmoothingEnabled = false;
        ctx.clearRect(0, 0, w, HEADER_H);

        const canvasRect = state.canvas.getBoundingClientRect();
        const boxes = state.enabled ? getActiveBoxes(canvasRect) : [];
        const boxById = new Map();
        for (let i = 0; i < boxes.length; i++) boxById.set(boxes[i].id, boxes[i]);

        const t = now * 0.001;
        state.windPhase += dt * 0.35;
        const globalWind = Math.sin(state.windPhase) * 6;

        // 1. Sync per-container snow piles (survives resize/scrollbar shifts; sheds ONLY when container hides or shrinks!)
        const emptyPiles = [];
        state.piles.forEach((pile, boxId) => {
            const box = boxById.get(boxId);
            if (!box) {
                // Container disappeared (e.g. sidebar opened, or /upload hid upload btn) -> shed all its snow
                pile.forEach((entry) => {
                    if (entry.height > 0 || entry.seep > 0) shedEntry(entry);
                });
                emptyPiles.push(boxId);
                return;
            }
            const toDelete = [];
            pile.forEach((entry, localCol) => {
                const localX = localCol * CELL + CELL * 0.5;
                if (localX < 1.5 || localX > box.width - 1.5) {
                    // Container shrank (e.g. #vnb-pill-brand collapsed on scroll) -> shed overhanging snow!
                    shedEntry(entry);
                    toDelete.push(localCol);
                } else {
                    entry.lastX = box.rawLeft + localCol * CELL;
                    entry.surfaceY = getSurfaceY(box, localX);
                    entry.maxH = getColumnMaxH(box.idx, localCol, localX, box);
                    if (entry.height > entry.maxH) {
                        const excess = entry.height - entry.maxH;
                        entry.height = entry.maxH;
                        for (let k = 0; k < excess; k++) {
                            state.shedFlakes.push({
                                x: entry.lastX,
                                y: entry.surfaceY - entry.height * CELL,
                                vx: (Math.random() - 0.5) * 18,
                                vy: 12 + Math.random() * 20,
                                size: CELL,
                                alpha: 0.75,
                                life: 0,
                                maxLife: 0.55
                            });
                        }
                    }
                    // Gradual natural soak into container glass as snow sits on it
                    if (entry.height >= 1 && entry.seep < entry.height / Math.max(2, entry.maxH)) {
                        entry.seep = Math.min(1, entry.seep + dt * 0.035);
                    }
                }
            });
            for (let i = 0; i < toDelete.length; i++) pile.delete(toDelete[i]);
            if (pile.size === 0) emptyPiles.push(boxId);
        });
        for (let i = 0; i < emptyPiles.length; i++) state.piles.delete(emptyPiles[i]);

        // 2. Spawn sparse falling particles (snow for xmas, petals for tet, fireflies for midautumn, confetti for national)
        const activeSeason = getActiveSeason();
        if (state.enabled && activeSeason && boxes.length > 0) {
            const maxFlakes = Math.max(10, Math.min(26, Math.floor(w / 62)));
            state.spawnAcc += dt;
            const spawnInterval = activeSeason === 'xmas' ? 0.21 : 0.28;
            if (state.spawnAcc >= spawnInterval && state.flakes.length < maxFlakes) {
                state.spawnAcc = 0;
                spawnFlake(boxes);
            }
        }

        // Theme-aware particle palette per season
        const dark = isDarkMode();
        const snowRGB = dark ? '212,212,216' : '148,163,184';
        const deepRGB = dark ? '161,161,170' : '100,116,139';
        const getFlakeColor = (f, a) => {
            if (activeSeason === 'tet') {
                return (f.phase > Math.PI) ? `rgba(250,204,21,${a.toFixed(3)})` : `rgba(244,114,182,${a.toFixed(3)})`;
            }
            if (activeSeason === 'midautumn') {
                const glow = 0.55 + 0.45 * Math.sin(t * 5 + f.phase);
                return `rgba(250,204,21,${(a * glow).toFixed(3)})`;
            }
            if (activeSeason === 'national') {
                return (f.phase > Math.PI) ? `rgba(239,68,68,${a.toFixed(3)})` : `rgba(250,204,21,${a.toFixed(3)})`;
            }
            if (activeSeason === 'halloween') {
                return (f.phase > Math.PI) ? `rgba(249,115,22,${a.toFixed(3)})` : `rgba(168,85,247,${a.toFixed(3)})`;
            }
            if (activeSeason === 'valentine') {
                return (f.phase > Math.PI) ? `rgba(244,63,94,${a.toFixed(3)})` : `rgba(251,113,133,${a.toFixed(3)})`;
            }
            if (activeSeason === 'womensday') {
                return (f.phase > Math.PI) ? `rgba(244,114,182,${a.toFixed(3)})` : `rgba(253,164,175,${a.toFixed(3)})`;
            }
            if (activeSeason === 'birthday') {
                const idx = Math.floor((f.phase / (Math.PI * 2)) * 4) % 4;
                const bCols = ['250,204,21', '59,130,246', '244,63,94', '34,197,94'];
                return `rgba(${bCols[idx]},${a.toFixed(3)})`;
            }
            return `rgba(${snowRGB},${a.toFixed(3)})`;
        };

        // 3. Update & draw falling seasonal particles
        for (let i = state.flakes.length - 1; i >= 0; i--) {
            const f = state.flakes[i];
            const driftVx = globalWind + Math.sin(t * f.swayFreq + f.phase) * f.swayAmp;
            f.x += driftVx * dt;
            f.y += (activeSeason === 'midautumn' ? (f.vy * 0.45) : f.vy) * dt;

            // Only accumulate snow piles during Christmas ('xmas')!
            let landed = false;
            if (state.enabled && activeSeason === 'xmas') {
                const cx = f.x + f.size * 0.5;
                const box = findBoxForX(boxes, cx);
                if (box) {
                    const localX = cx - box.rawLeft;
                    const localCol = Math.floor(localX / CELL);
                    const surfY = getSurfaceY(box, localX);
                    const curH = (state.piles.get(box.id)?.get(localCol)?.height || 0) * CELL;
                    const landY = surfY - curH;
                    if (f.y + f.size >= landY && f.y <= surfY + 4) {
                        depositAt(box, localCol);
                        landed = true;
                    }
                }
            }

            if (landed) {
                state.flakes.splice(i, 1);
                continue;
            }

            // Fade out once past the header zone (y: 56 -> 104)
            let fade = 1;
            if (f.y > 56) {
                fade = Math.max(0, 1 - (f.y - 56) / 46);
            }
            if (!state.enabled) {
                f.alpha -= dt * 1.4;
            }
            const a = Math.max(0, f.alpha * fade);
            if (a <= 0.02 || f.y > HEADER_H || f.x < -10 || f.x > w + 10) {
                state.flakes.splice(i, 1);
                continue;
            }

            ctx.fillStyle = getFlakeColor(f, a);
            ctx.fillRect(Math.round(f.x), Math.round(f.y), f.size, f.size);
        }

        // 4. Update & draw shed physics particles (gravity + fade out)
        for (let i = state.shedFlakes.length - 1; i >= 0; i--) {
            const p = state.shedFlakes[i];
            p.life += dt;
            p.vy += 185 * dt; // Gravity
            p.x += (p.vx + globalWind * 0.5) * dt;
            p.y += p.vy * dt;
            const progress = p.life / p.maxLife;
            const a = Math.max(0, p.alpha * (1 - progress));
            if (progress >= 1 || a <= 0.02 || p.y > HEADER_H) {
                state.shedFlakes.splice(i, 1);
                continue;
            }
            ctx.fillStyle = p.color ? p.color : `rgba(${snowRGB},${a.toFixed(3)})`;
            if (p.color) ctx.globalAlpha = a;
            ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
            if (p.color) ctx.globalAlpha = 1;
        }

        // 5. Draw accumulated snow drifts + soaked-in ("ngấm") pixels (Christmas only)
        if (activeSeason === 'xmas') {
            state.piles.forEach((pile) => {
                pile.forEach((entry, localCol) => {
                    const x = Math.round(entry.lastX);
                    const hCells = Math.floor(entry.height);
                    const topY = Math.round(entry.surfaceY);

                    for (let k = 0; k < hCells; k++) {
                        const py = topY - (k + 1) * CELL;
                        const isTop = k === hCells - 1;
                        const a = isTop ? (dark ? 0.88 : 0.78) : (dark ? 0.72 : 0.62);
                        ctx.fillStyle = `rgba(${isTop ? snowRGB : deepRGB},${a})`;
                        ctx.fillRect(x, py, CELL, CELL);
                    }

                    // "Ngấm" (seep/frost creeping 1..6px inside the container's top glass border)
                    if (entry.seep > 0.12) {
                        const seepDepth = Math.min(3, Math.ceil(entry.seep * 3));
                        for (let d = 0; d < seepDepth; d++) {
                            const hash = Math.sin(localCol * 12.9898 + d * 78.233 + entry.seepSeed) * 43758.5453;
                            const frac = hash - Math.floor(hash);
                            const threshold = d === 0 ? 0.68 : (d === 1 ? 0.42 : 0.24);
                            if (frac < threshold * entry.seep) {
                                const sa = (dark ? 0.22 : 0.20) * (1 - d * 0.28) * entry.seep;
                                ctx.fillStyle = `rgba(${deepRGB},${sa.toFixed(3)})`;
                                ctx.fillRect(x, topY + d * CELL, CELL, CELL);
                            }
                        }
                    }
                });
            });
        }

        // 6. Living Seasonal Pixel World (NPCs, mini bus, decorations & interactions)
        const npcsActive = Boolean(state.enabled && activeSeason && boxes.length > 0);
        if (npcsActive) {
            updateAndDrawPixelWorld(ctx, dt, t, boxes, boxById, dark, snowRGB, activeSeason);
        } else if (state.world.npcs.length > 0 || state.world.bus || state.world.snowballs.length > 0) {
            state.world.npcs = [];
            state.world.bus = null;
            state.world.snowballs = [];
            state.world.flashes = [];
            state.world.hearts = [];
            state.world.fireworks = [];
            state.world.snowmen.clear();
            state.world.boxKeys = '';
        }

        // Stop RAF cleanly once disabled and all shed/falling particles have faded out
        if (state.draining && state.flakes.length === 0 && state.shedFlakes.length === 0 && state.piles.size === 0) {
            state.draining = false;
            ctx.clearRect(0, 0, w, HEADER_H);
            window.cancelAnimationFrame(state.rafId);
            state.rafId = null;
        }
    }

    // =========================================================================
    // BETA: MONOCHROME ZINC PIXEL WORLD (NPCs + MINI BUS + INTERACTIONS)
    // =========================================================================
    function getPixelPalette(dark) {
        if (dark) {
            return {
                ink: '#fafafa',      // Crisp white head / outline
                mid: '#a1a1aa',      // Zinc-400 coat
                dim: '#52525b',      // Zinc-600 legs / camera
                win: '#18181b',      // Bus windows
                scarf: '#ef4444',    // Red scarf accent
                bus: '#3b82f6',      // Subtle bus-blue stripe
                light: '#fbbf24',    // Warm amber headlight
                flash: '#ffffff',    // Camera flash
                snow: '#e4e4e7',     // Snowball / snowman body
                heart: '#f43f5e'     // Tiny heart emote
            };
        }
        return {
            ink: '#18181b',          // Zinc-900 head / outline
            mid: '#52525b',          // Zinc-600 coat
            dim: '#27272a',          // Zinc-800 legs / camera
            win: '#f4f4f5',          // Bus windows
            scarf: '#dc2626',        // Red scarf accent
            bus: '#2563eb',          // Subtle bus-blue stripe
            light: '#f59e0b',        // Warm amber headlight
            flash: '#f59e0b',        // Camera flash (visible on white!)
            snow: '#94a3b8',         // Snowball / snowman body
            heart: '#e11d48'         // Tiny heart emote
        };
    }

    function drawPx(ctx, x, y, color, wCells = 1, hCells = 1) {
        ctx.fillStyle = color;
        ctx.fillRect(Math.round(x), Math.round(y), wCells * CELL, hCells * CELL);
    }

    function drawPixelNpc(ctx, x, feetY, npc, pal, t, season) {
        // 5x6 grid = 10x12 CSS px (fits cleanly inside 12-16px top margin!)
        const dir = npc.dir >= 0 ? 1 : -1;
        const hop = npc.hop > 0 ? Math.round(Math.sin(npc.hop * Math.PI) * 3) : 0;
        const topY = Math.max(0, Math.round(feetY - 6 * CELL - hop));
        const ox = Math.round(x - 2.5 * CELL);
        const stepFrame = npc.state === 'walk' ? (Math.floor(t * 7 + npc.seed) % 2) : 0;

        // Seasonal outfit colors
        let hatCol = npc.role === 'spotter' ? pal.scarf : pal.mid;
        let torsoCol = pal.mid;
        if (season === 'tet') {
            hatCol = npc.role === 'spotter' ? '#dc2626' : '#f59e0b';
            torsoCol = npc.role === 'spotter' ? '#dc2626' : '#eab308';
        } else if (season === 'national') {
            hatCol = '#dc2626';
            torsoCol = '#dc2626';
        } else if (season === 'halloween') {
            hatCol = '#7e22ce';
            torsoCol = npc.role === 'spotter' ? '#3f3f46' : '#581c87';
        } else if (season === 'valentine') {
            hatCol = npc.role === 'spotter' ? '#f43f5e' : '#fb7185';
            torsoCol = pal.mid;
        } else if (season === 'birthday') {
            hatCol = npc.role === 'spotter' ? '#3b82f6' : '#ec4899';
            torsoCol = pal.mid;
        } else if (season === 'womensday') {
            hatCol = npc.role === 'spotter' ? '#ec4899' : '#f472b6';
            torsoCol = pal.mid;
        }

        // Row 0: Hat / Hair (pointy witch/party hat for halloween & birthday!)
        if (season === 'halloween' || season === 'birthday') {
            ctx.fillStyle = hatCol;
            ctx.fillRect(ox + 2 * CELL, topY, 2, 1);
            ctx.fillRect(ox + CELL, topY + 1, 6, 1);
            if (season === 'birthday') {
                ctx.fillStyle = '#facc15';
                ctx.fillRect(ox + 2 * CELL, topY, 2, 1); // Gold pom-pom tip!
            }
        } else {
            drawPx(ctx, ox + CELL, topY, hatCol, 3, 1);
        }
        // Row 1: Head (3px wide)
        drawPx(ctx, ox + CELL, topY + CELL, pal.ink, 3, 1);
        // Eye dot facing direction
        drawPx(ctx, ox + (dir > 0 ? 3 : 1) * CELL, topY + CELL, pal.win, 1, 1);
        // Row 2: Scarf / Collar (Matching couple scarf in all canon couple chapters!)
        const isCoupleCanon = (season !== 'xmas') || isChristmasLoveDays();
        const hasCouplesScarf = (season === 'xmas' && (npc.hasScarf || isCoupleCanon)) || season === 'valentine';
        const collarCol = season === 'valentine'
            ? '#f43f5e'
            : ((season === 'xmas' && hasCouplesScarf) ? pal.scarf : (season === 'tet' ? '#facc15' : (season === 'halloween' ? '#f97316' : (season === 'womensday' ? '#f472b6' : torsoCol))));
        drawPx(ctx, ox + CELL, topY + 2 * CELL, collarCol, 3, 1);
        if (hasCouplesScarf) {
            const tailCol = dir > 0 ? 0 : 4;
            drawPx(ctx, ox + tailCol * CELL, topY + 2 * CELL, collarCol, 1, 1);
        }
        // Row 3-4: Coat / Áo dài / Flag Shirt
        drawPx(ctx, ox + CELL, topY + 3 * CELL, torsoCol, 3, 2);
        if (season === 'national') {
            // Tiny yellow star on red shirt
            ctx.fillStyle = '#facc15';
            ctx.fillRect(ox + 2 * CELL, topY + 3 * CELL + 1, 2, 2);
        } else if (npc.role === 'spotter' && npc.state !== 'snap') {
            // Signature identity: Spotter always wears a tiny pixel camera on their chest!
            ctx.fillStyle = '#18181b';
            ctx.fillRect(ox + 2 * CELL, topY + 3 * CELL + 1, 3, 2);
            ctx.fillStyle = '#e4e4e7';
            ctx.fillRect(ox + 2 * CELL + 1, topY + 3 * CELL + 1, 1, 1);
        }

        // Held props / Arms per season & state
        const frontCol = dir > 0 ? 4 : 0;
        if (npc.state === 'snap') {
            drawPx(ctx, ox + frontCol * CELL, topY + 2 * CELL, pal.dim, 1, 2);
        } else if (npc.state === 'wave') {
            const waveUp = Math.floor(t * 10) % 2 === 0;
            drawPx(ctx, ox + frontCol * CELL, topY + (waveUp ? 1 : 2) * CELL, pal.ink, 1, 1);
        } else if (npc.state === 'throw') {
            drawPx(ctx, ox + frontCol * CELL, topY + 2 * CELL, pal.snow, 1, 1);
        } else if (season === 'midautumn') {
            // Carrying glowing red lantern!
            const swing = Math.floor(t * 5 + npc.seed) % 2;
            const lx = ox + frontCol * CELL;
            ctx.fillStyle = '#92400e';
            ctx.fillRect(lx, topY + 2 * CELL, 2, 1);
            ctx.fillStyle = '#ef4444';
            ctx.fillRect(lx + (swing ? 0 : (dir > 0 ? 1 : -1)), topY + 3 * CELL, 2, 2);
            ctx.fillStyle = '#fef08a';
            ctx.fillRect(lx + (swing ? 0 : (dir > 0 ? 1 : -1)), topY + 3 * CELL + 1, 1, 1);
        } else if (season === 'national') {
            // Holding tiny Vietnam flag!
            const fx = ox + frontCol * CELL;
            ctx.fillStyle = pal.mid;
            ctx.fillRect(fx, topY + CELL, 1, 4);
            ctx.fillStyle = '#dc2626';
            ctx.fillRect(fx + (dir > 0 ? 1 : -3), topY + CELL, 3, 2);
            ctx.fillStyle = '#facc15';
            ctx.fillRect(fx + (dir > 0 ? 2 : -2), topY + CELL + 1, 1, 1);
        } else if (season === 'tet' && npc.state === 'cuddle') {
            // Exchanging red lì xì envelope!
            ctx.fillStyle = '#dc2626';
            ctx.fillRect(ox + frontCol * CELL, topY + 3 * CELL, 2, 2);
            ctx.fillStyle = '#facc15';
            ctx.fillRect(ox + frontCol * CELL, topY + 3 * CELL + 1, 2, 1);
        } else if ((season === 'womensday' || season === 'valentine') && npc.role === 'spotter') {
            // Spotter carrying tiny rose/flower bouquet for their partner!
            const fx = ox + frontCol * CELL;
            ctx.fillStyle = '#16a34a';
            ctx.fillRect(fx, topY + 3 * CELL, 2, 2);
            ctx.fillStyle = season === 'valentine' ? '#e11d48' : '#f43f5e';
            ctx.fillRect(fx, topY + 2 * CELL, 2, 2);
        }

        // Row 5: Animated legs
        if (stepFrame === 0) {
            drawPx(ctx, ox + CELL, topY + 5 * CELL, pal.dim, 1, 1);
            drawPx(ctx, ox + 3 * CELL, topY + 5 * CELL, pal.dim, 1, 1);
        } else {
            drawPx(ctx, ox + 2 * CELL, topY + 5 * CELL, pal.dim, 1, 1);
            drawPx(ctx, ox + (dir > 0 ? 4 : 0) * CELL, topY + 5 * CELL, pal.dim, 1, 1);
        }

        // Emote indicator beside head (drawn to the side so it never clips off top of viewport)
        if (npc.emote && npc.emoteTimer > 0) {
            const ex = ox + (dir > 0 ? 5 : -2) * CELL;
            const ey = Math.max(1, topY);
            if (npc.emote === 'heart') {
                drawPx(ctx, ex, ey, pal.heart, 1, 1);
                drawPx(ctx, ex + 2 * CELL, ey, pal.heart, 1, 1);
                drawPx(ctx, ex, ey + CELL, pal.heart, 3, 1);
                drawPx(ctx, ex + CELL, ey + 2 * CELL, pal.heart, 1, 1);
            } else if (npc.emote === 'cam') {
                drawPx(ctx, ex, ey + CELL, pal.light, 2, 1);
                drawPx(ctx, ex + CELL, ey, pal.flash, 1, 1);
            } else if (npc.emote === 'lixi') {
                ctx.fillStyle = '#dc2626';
                ctx.fillRect(ex, ey, 4, 5);
                ctx.fillStyle = '#facc15';
                ctx.fillRect(ex + 1, ey + 2, 2, 1);
            } else if (npc.emote === 'star') {
                ctx.fillStyle = '#facc15';
                ctx.fillRect(ex + 1, ey, 2, 4);
                ctx.fillRect(ex, ey + 1, 4, 2);
            } else if (npc.emote === 'flower') {
                ctx.fillStyle = '#f43f5e';
                ctx.fillRect(ex, ey, 4, 3);
                ctx.fillStyle = '#facc15';
                ctx.fillRect(ex + 1, ey + 1, 2, 1);
                ctx.fillStyle = '#16a34a';
                ctx.fillRect(ex + 1, ey + 3, 2, 2);
            } else if (npc.emote === 'boo') {
                ctx.fillStyle = '#f97316';
                ctx.fillRect(ex, ey, 4, 4);
                ctx.fillStyle = '#18181b';
                ctx.fillRect(ex + 1, ey + 1, 1, 1);
                ctx.fillRect(ex + 2, ey + 2, 1, 1);
            }
        }
    }

    function drawPixelSnowman(ctx, x, feetY, pal, dark) {
        // 10x12 CSS px crisp snowman with top hat, round head, coal eyes, orange carrot nose, red scarf & plump belly!
        const topY = Math.max(0, Math.round(feetY - 12));
        const ox = Math.round(x - 5);
        const bodyFill = dark ? '#fafafa' : '#ffffff';
        const bodyEdge = dark ? '#a1a1aa' : '#94a3b8';
        const hatCol = dark ? '#27272a' : '#18181b';
        const coalCol = '#18181b';
        const carrotCol = '#f97316';
        const stickCol = '#92400e';

        // Top hat (crown + wider brim)
        ctx.fillStyle = hatCol;
        ctx.fillRect(ox + 3, topY, 4, 2);      // Hat crown
        ctx.fillRect(ox + 2, topY + 2, 6, 1);  // Hat brim

        // Round snow head (6x3 with subtle edge contrast)
        ctx.fillStyle = bodyEdge;
        ctx.fillRect(ox + 2, topY + 3, 6, 3);
        ctx.fillStyle = bodyFill;
        ctx.fillRect(ox + 3, topY + 3, 4, 3);
        ctx.fillRect(ox + 2, topY + 4, 6, 1);

        // Two coal eyes + orange carrot nose!
        ctx.fillStyle = coalCol;
        ctx.fillRect(ox + 3, topY + 4, 1, 1);
        ctx.fillRect(ox + 6, topY + 4, 1, 1);
        ctx.fillStyle = carrotCol;
        ctx.fillRect(ox + 4, topY + 5, 2, 1);

        // Red scarf + hanging end
        ctx.fillStyle = pal.scarf;
        ctx.fillRect(ox + 2, topY + 6, 6, 1);
        ctx.fillRect(ox + 6, topY + 7, 1, 2);

        // Tiny stick arms poking out on both sides
        ctx.fillStyle = stickCol;
        ctx.fillRect(ox, topY + 7, 2, 1);
        ctx.fillRect(ox + 8, topY + 7, 2, 1);

        // Plump round snow belly (8x5 rounded)
        ctx.fillStyle = bodyEdge;
        ctx.fillRect(ox + 1, topY + 7, 8, 5);
        ctx.fillStyle = bodyFill;
        ctx.fillRect(ox + 2, topY + 7, 6, 5);
        ctx.fillRect(ox + 1, topY + 8, 8, 3);

        // Re-draw scarf tail over belly + two coal buttons
        ctx.fillStyle = pal.scarf;
        ctx.fillRect(ox + 6, topY + 7, 1, 2);
        ctx.fillStyle = coalCol;
        ctx.fillRect(ox + 4, topY + 8, 1, 1);
        ctx.fillRect(ox + 4, topY + 10, 1, 1);
    }

    function drawPixelTree(ctx, x, feetY, pal, t) {
        // 5x6 grid = 10x12 CSS px (evergreen + twinkling star + tiny ornaments)
        const topY = Math.max(0, Math.round(feetY - 6 * CELL));
        const ox = Math.round(x - 2.5 * CELL);
        const twinkle = Math.floor(t * 3.2) % 2 === 0;
        const greenDark = '#15803d';
        const greenLight = '#22c55e';
        const trunk = '#92400e';

        // Row 0: Twinkling star on top
        drawPx(ctx, ox + 2 * CELL, topY, twinkle ? '#fef08a' : '#f59e0b', 1, 1);
        // Row 1: Tip
        drawPx(ctx, ox + 2 * CELL, topY + CELL, greenLight, 1, 1);
        // Row 2: Upper branches (3px)
        drawPx(ctx, ox + CELL, topY + 2 * CELL, greenDark, 3, 1);
        drawPx(ctx, ox + (twinkle ? 1 : 3) * CELL, topY + 2 * CELL, pal.scarf, 1, 1);
        // Row 3: Mid branches (3px)
        drawPx(ctx, ox + CELL, topY + 3 * CELL, greenLight, 3, 1);
        drawPx(ctx, ox + 2 * CELL, topY + 3 * CELL, twinkle ? pal.light : greenDark, 1, 1);
        // Row 4: Base branches (5px)
        drawPx(ctx, ox, topY + 4 * CELL, greenDark, 5, 1);
        drawPx(ctx, ox + (twinkle ? 3 : 1) * CELL, topY + 4 * CELL, twinkle ? pal.light : pal.scarf, 1, 1);
        drawPx(ctx, ox + (twinkle ? 0 : 4) * CELL, topY + 4 * CELL, pal.snow, 1, 1);
        // Row 5: Trunk
        drawPx(ctx, ox + 2 * CELL, topY + 5 * CELL, trunk, 1, 1);
    }

    function drawPixelBlossomTree(ctx, x, feetY, isMai, t) {
        // 10x12 CSS px Hoa Đào (pink) or Hoa Mai (gold) in festive red pot!
        const topY = Math.max(0, Math.round(feetY - 12));
        const ox = Math.round(x - 5);
        const shimmer = Math.floor(t * 2.5) % 2 === 0;
        const mainCol = isMai ? '#facc15' : '#f472b6';
        const hiCol = isMai ? '#fef08a' : '#fbcfe8';
        const darkCol = isMai ? '#eab308' : '#ec4899';
        const trunkCol = '#78350f';

        // Blossom canopy
        ctx.fillStyle = mainCol;
        ctx.fillRect(ox + 2, topY, 6, 2);
        ctx.fillRect(ox, topY + 2, 10, 4);
        ctx.fillRect(ox + 1, topY + 6, 8, 1);
        // Shimmering petals
        ctx.fillStyle = shimmer ? hiCol : darkCol;
        ctx.fillRect(ox + 3, topY + 1, 2, 1);
        ctx.fillRect(ox + 1, topY + 3, 2, 1);
        ctx.fillRect(ox + 7, topY + 4, 2, 1);
        ctx.fillStyle = shimmer ? darkCol : hiCol;
        ctx.fillRect(ox + 5, topY + 2, 2, 1);
        ctx.fillRect(ox + 3, topY + 5, 2, 1);
        // Trunk & branches
        ctx.fillStyle = trunkCol;
        ctx.fillRect(ox + 4, topY + 6, 2, 3);
        ctx.fillRect(ox + 2, topY + 5, 2, 1);
        ctx.fillRect(ox + 6, topY + 5, 2, 1);
        // Red festive ceramic pot with gold rim
        ctx.fillStyle = '#dc2626';
        ctx.fillRect(ox + 2, topY + 9, 6, 3);
        ctx.fillStyle = '#facc15';
        ctx.fillRect(ox + 2, topY + 9, 6, 1);
    }

    function drawPixelStarLantern(ctx, x, feetY, t) {
        // 10x12 CSS px glowing Đèn Ông Sao (Mid-Autumn)
        const topY = Math.max(0, Math.round(feetY - 12));
        const ox = Math.round(x - 5);
        const pulse = Math.floor(t * 3) % 2 === 0;
        // Bamboo stick
        ctx.fillStyle = '#92400e';
        ctx.fillRect(ox + 4, topY + 8, 2, 4);
        // Red circular frame
        ctx.fillStyle = '#dc2626';
        ctx.fillRect(ox + 2, topY, 6, 8);
        ctx.fillRect(ox + 1, topY + 1, 8, 6);
        // Bright glowing yellow star inside
        ctx.fillStyle = pulse ? '#fef08a' : '#facc15';
        ctx.fillRect(ox + 4, topY + 1, 2, 6);
        ctx.fillRect(ox + 2, topY + 3, 6, 2);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(ox + 4, topY + 3, 2, 2);
    }

    function drawPixelMoonRabbit(ctx, x, feetY, dark) {
        // 10x12 CSS px golden full moon + tiny white jade rabbit!
        const topY = Math.max(0, Math.round(feetY - 12));
        const ox = Math.round(x - 5);
        // Soft full moon behind
        ctx.fillStyle = '#fde047';
        ctx.fillRect(ox + 2, topY, 6, 6);
        ctx.fillRect(ox + 1, topY + 1, 8, 4);
        // Tiny white rabbit sitting in front
        const rbCol = dark ? '#fafafa' : '#ffffff';
        const rbEdge = dark ? '#a1a1aa' : '#94a3b8';
        ctx.fillStyle = rbEdge;
        ctx.fillRect(ox + 2, topY + 7, 6, 5);
        ctx.fillStyle = rbCol;
        ctx.fillRect(ox + 3, topY + 4, 1, 3); // Left ear
        ctx.fillRect(ox + 5, topY + 4, 1, 3); // Right ear
        ctx.fillRect(ox + 3, topY + 7, 4, 5); // Body
        ctx.fillRect(ox + 2, topY + 8, 6, 3);
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(ox + 3, topY + 8, 1, 1); // Cute ruby eye
    }

    function drawPixelVietnamFlag(ctx, x, feetY, t, dark) {
        // 12x12 CSS px waving Vietnamese National Flag on pole!
        const topY = Math.max(0, Math.round(feetY - 12));
        const ox = Math.round(x - 5);
        const wave = Math.floor(t * 5) % 2;
        // Flagpole
        ctx.fillStyle = dark ? '#e4e4e7' : '#52525b';
        ctx.fillRect(ox + 1, topY, 1, 12);
        ctx.fillStyle = '#facc15';
        ctx.fillRect(ox + 1, topY, 1, 1); // Gold finial
        // Red waving flag cloth (9x6)
        ctx.fillStyle = '#dc2626';
        ctx.fillRect(ox + 2, topY + 1, 5, 6);
        ctx.fillRect(ox + 7, topY + 1 + wave, 4, 6);
        // Crisp yellow star in center
        ctx.fillStyle = '#facc15';
        ctx.fillRect(ox + 6, topY + 2, 1, 4);
        ctx.fillRect(ox + 5, topY + 3, 3, 2);
    }

    function drawPixelPumpkin(ctx, x, feetY, t) {
        // 10x12 CSS px glowing Jack-o'-lantern pumpkin (Halloween)
        const topY = Math.max(0, Math.round(feetY - 10));
        const ox = Math.round(x - 5);
        const flicker = Math.floor(t * 6) % 2 === 0;
        // Green stem
        ctx.fillStyle = '#16a34a';
        ctx.fillRect(ox + 4, topY, 2, 2);
        // Round orange pumpkin
        ctx.fillStyle = '#ea580c';
        ctx.fillRect(ox + 1, topY + 2, 8, 8);
        ctx.fillRect(ox, topY + 3, 10, 6);
        ctx.fillStyle = '#f97316';
        ctx.fillRect(ox + 2, topY + 2, 6, 8);
        // Glowing carved eyes & smile
        ctx.fillStyle = flicker ? '#fef08a' : '#facc15';
        ctx.fillRect(ox + 2, topY + 4, 2, 2);
        ctx.fillRect(ox + 6, topY + 4, 2, 2);
        ctx.fillRect(ox + 2, topY + 7, 6, 1);
        ctx.fillRect(ox + 3, topY + 8, 4, 1);
    }

    function drawPixelGhost(ctx, x, feetY, t, dark) {
        // 8x10 CSS px cute bobbing pixel ghost (Halloween)
        const bob = Math.round(Math.sin(t * 4) * 1.5);
        const topY = Math.max(0, Math.round(feetY - 11 + bob));
        const ox = Math.round(x - 4);
        ctx.fillStyle = dark ? '#e4e4e7' : '#cbd5e1';
        ctx.fillRect(ox + 1, topY, 6, 9);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(ox + 2, topY, 4, 9);
        ctx.fillRect(ox + 1, topY + 1, 6, 7);
        // Wavy bottom tail
        ctx.fillRect(ox + 1, topY + 8, 2, 2);
        ctx.fillRect(ox + 5, topY + 8, 2, 2);
        // Cute dark eyes
        ctx.fillStyle = '#18181b';
        ctx.fillRect(ox + 2, topY + 3, 1, 2);
        ctx.fillRect(ox + 5, topY + 3, 1, 2);
    }

    function drawPixelRose(ctx, x, feetY, isPink) {
        // 8x12 CSS px blooming rose/tulip in tiny pot (Valentine & Women's Day)
        const topY = Math.max(0, Math.round(feetY - 12));
        const ox = Math.round(x - 4);
        // Flower bloom
        ctx.fillStyle = isPink ? '#ec4899' : '#e11d48';
        ctx.fillRect(ox + 1, topY, 6, 4);
        ctx.fillRect(ox + 2, topY + 4, 4, 1);
        ctx.fillStyle = isPink ? '#fbcfe8' : '#fda4af';
        ctx.fillRect(ox + 2, topY + 1, 2, 2);
        // Green stem + leaves
        ctx.fillStyle = '#16a34a';
        ctx.fillRect(ox + 3, topY + 5, 2, 4);
        ctx.fillRect(ox + 1, topY + 6, 2, 1);
        ctx.fillRect(ox + 5, topY + 7, 2, 1);
        // Crisp zinc pot
        ctx.fillStyle = '#a1a1aa';
        ctx.fillRect(ox + 2, topY + 9, 4, 3);
    }

    function drawPixelCake(ctx, x, feetY, t) {
        // 10x12 CSS px VNBUSARCHIVE Birthday Cake with flickering candle!
        const topY = Math.max(0, Math.round(feetY - 12));
        const ox = Math.round(x - 5);
        const flicker = Math.floor(t * 8) % 2 === 0;
        // Flame
        ctx.fillStyle = flicker ? '#fef08a' : '#f97316';
        ctx.fillRect(ox + 4, topY, 2, 2);
        // Candle
        ctx.fillStyle = '#3b82f6';
        ctx.fillRect(ox + 4, topY + 2, 2, 3);
        // White frosting top
        ctx.fillStyle = '#fafafa';
        ctx.fillRect(ox + 1, topY + 5, 8, 2);
        ctx.fillStyle = '#f43f5e';
        ctx.fillRect(ox + 2, topY + 5, 1, 1);
        ctx.fillRect(ox + 7, topY + 5, 1, 1);
        // Cake sponge layers
        ctx.fillStyle = '#fbbf24';
        ctx.fillRect(ox + 1, topY + 7, 8, 5);
        ctx.fillStyle = '#f472b6';
        ctx.fillRect(ox + 1, topY + 9, 8, 1);
    }

    function drawPixelBalloons(ctx, x, feetY, t, dark) {
        // 10x12 CSS px floating birthday balloons
        const bob = Math.round(Math.sin(t * 3.5) * 1);
        const topY = Math.max(0, Math.round(feetY - 12 + bob));
        const ox = Math.round(x - 5);
        // Strings
        ctx.fillStyle = dark ? '#a1a1aa' : '#52525b';
        ctx.fillRect(ox + 2, topY + 5, 1, 7);
        ctx.fillRect(ox + 7, topY + 6, 1, 6);
        // Left balloon (blue)
        ctx.fillStyle = '#3b82f6';
        ctx.fillRect(ox, topY, 5, 5);
        ctx.fillStyle = '#93c5fd';
        ctx.fillRect(ox + 1, topY + 1, 1, 1);
        // Right balloon (rose)
        ctx.fillStyle = '#f43f5e';
        ctx.fillRect(ox + 5, topY + 1, 5, 5);
        ctx.fillStyle = '#fda4af';
        ctx.fillRect(ox + 6, topY + 2, 1, 1);
    }

    function drawPixelBus(ctx, bus, pal, t, dark) {
        // 12x6 grid = 24x12 CSS px — 3 iconic Vietnamese regional liveries (Bắc - Trung - Nam):
        //   'hanoibus' : Miền Bắc — Hanoibus Transerco (sky-blue + white dove stripe + deep cobalt-blue skirt)
        //   'central'  : Miền Trung — Golden-yellow roof & lower skirt + crisp white body + diagonal sky-blue swoop
        //   'ev'       : Miền Nam — HCMC Electric Bus (lime-green + white beltline + deep emerald-teal skirt)
        const dir = bus.dir >= 0 ? 1 : -1;
        const topY = Math.max(0, Math.round(bus.y - 6 * CELL));
        const ox = Math.round(bus.x - 6 * CELL);
        const bounce = bus.state === 'drive' ? (Math.floor(t * 14) % 2 === 0 ? 0 : 1) : 0;
        const by = Math.max(0, topY - bounce);

        const isEv = bus.livery === 'ev';
        const isCentral = bus.livery === 'central';
        const roofCol = isEv ? '#84cc16' : (isCentral ? '#eab308' : '#0ea5e9');
        const upperCol = isEv ? '#a3e635' : (isCentral ? '#f4f4f5' : '#0ea5e9');
        const lowerCol = isEv ? '#0f766e' : (isCentral ? '#eab308' : '#1d4ed8');
        const glassBg = dark ? '#09090b' : '#18181b';
        const glassGlint = dark ? '#3f3f46' : '#52525b';
        const wheelRim = '#a1a1aa';

        // Row 0: Roof (10px centered) + AC unit bump for Hanoibus & Central
        drawPx(ctx, ox + CELL, by, roofCol, 10, 1);
        if (!isEv) {
            drawPx(ctx, ox + (dir > 0 ? 5 : 3) * CELL, by, isCentral ? '#d4d4d8' : '#38bdf8', 3, 1);
        }

        // Row 1-2: Panoramic dark window band
        drawPx(ctx, ox, by + CELL, glassBg, 12, 2);
        // Rear pillar in roof color
        const rearCol = dir > 0 ? 0 : 11;
        drawPx(ctx, ox + rearCol * CELL, by + CELL, roofCol, 1, 2);
        // Subtle window mullions / reflection pixels so glass reads crisply in Dark Mode
        for (let m = 2; m <= 9; m += 2) {
            drawPx(ctx, ox + m * CELL, by + CELL, glassGlint, 1, 1);
        }
        // Tiny green LED destination sign on EV bus windshield
        if (isEv) {
            const signCol = dir > 0 ? 9 : 2;
            drawPx(ctx, ox + signCol * CELL, by + CELL, '#4ade80', 1, 1);
        }

        // Row 3: Upper skirt
        drawPx(ctx, ox, by + 3 * CELL, upperCol, 12, 1);

        // Row 4: Lower skirt
        drawPx(ctx, ox, by + 4 * CELL, lowerCol, 12, 1);

        if (isCentral) {
            // Iconic diagonal sky-blue swoop from front-bottom rising up toward rear-mid!
            const blueStripe = '#0ea5e9';
            if (dir > 0) {
                // Moving right: front is col 11, rear is col 0
                drawPx(ctx, ox + 7 * CELL, by + 4 * CELL, blueStripe, 4, 1);
                drawPx(ctx, ox + 4 * CELL, by + 3 * CELL, blueStripe, 4, 1);
                drawPx(ctx, ox + 1 * CELL, by + 3 * CELL, blueStripe, 3, 1);
                // Yellow wedge climbing under the diagonal at rear
                drawPx(ctx, ox + 0 * CELL, by + 4 * CELL, '#eab308', 7, 1);
            } else {
                // Moving left: front is col 0, rear is col 11
                drawPx(ctx, ox + 1 * CELL, by + 4 * CELL, blueStripe, 4, 1);
                drawPx(ctx, ox + 4 * CELL, by + 3 * CELL, blueStripe, 4, 1);
                drawPx(ctx, ox + 8 * CELL, by + 3 * CELL, blueStripe, 3, 1);
                drawPx(ctx, ox + 5 * CELL, by + 4 * CELL, '#eab308', 7, 1);
            }
        } else {
            // Crisp 1px white horizontal beltline for EV & Hanoibus
            ctx.fillStyle = '#fafafa';
            ctx.fillRect(Math.round(ox), Math.round(by + 4 * CELL), 12 * CELL, 1);
            // Iconic Hanoibus white dove wing swoop at rear!
            if (!isEv) {
                const doveRear = dir > 0 ? 1 : 9;
                drawPx(ctx, ox + doveRear * CELL, by + 3 * CELL, '#fafafa', 2, 1);
                drawPx(ctx, ox + (dir > 0 ? 0 : 11) * CELL, by + 3 * CELL, '#e0f2fe', 1, 1);
            }
        }

        // Glowing warm amber headlight + subtle beam in front
        const headCol = dir > 0 ? 11 : 0;
        drawPx(ctx, ox + headCol * CELL, by + 4 * CELL, pal.light, 1, 1);
        ctx.fillStyle = pal.light;
        ctx.globalAlpha = 0.28;
        ctx.fillRect(Math.round(ox + (dir > 0 ? 12 : -2) * CELL), Math.round(by + 3.5 * CELL), 2 * CELL, 2 * CELL);
        ctx.globalAlpha = 1;

        // Red tail light at rear
        drawPx(ctx, ox + rearCol * CELL, by + 4 * CELL, pal.scarf, 1, 1);

        // Row 5: Two wheels with subtle alloy hub pixel
        drawPx(ctx, ox + 2 * CELL, by + 5 * CELL, '#18181b', 2, 1);
        drawPx(ctx, ox + 8 * CELL, by + 5 * CELL, '#18181b', 2, 1);
        ctx.fillStyle = wheelRim;
        ctx.fillRect(Math.round(ox + 2 * CELL + 1), Math.round(by + 5 * CELL), 2, 1);
        ctx.fillRect(Math.round(ox + 8 * CELL + 1), Math.round(by + 5 * CELL), 2, 1);
    }

    function syncPixelWorldEntities(boxes) {
        const w = state.world;
        const key = boxes.map(b => `${b.id}:${Math.round(b.width / 24)}`).join('|');
        if (w.boxKeys === key && w.npcs.length > 0) return;
        w.boxKeys = key;

        // Keep NPCs whose boxes still exist & are wide enough, spawn new ones on widest available boxes
        const validBoxes = boxes.filter(b => b.width >= 72);
        const validIds = new Set(validBoxes.map(b => b.id));
        w.npcs = w.npcs.filter(n => validIds.has(n.boxId));
        w.snowmen.forEach((_, bid) => { if (!validIds.has(bid)) w.snowmen.delete(bid); });

        if (validBoxes.length === 0) return;
        const sorted = validBoxes.slice().sort((a, b) => b.width - a.width);
        const mainBox = sorted[0];

        // Place a tiny snowman near the right edge of the widest surface (>= 160px)
        if (mainBox.width >= 160 && !w.snowmen.has(mainBox.id)) {
            w.snowmen.set(mainBox.id, { localX: mainBox.width - 22 });
        }

        const countOnMain = w.npcs.filter(n => n.boxId === mainBox.id).length;
        const isLoveSeason = isChristmasLoveDays();
        const desiredOnMain = mainBox.width >= 150 ? 2 : 1;
        for (let i = countOnMain; i < desiredOnMain; i++) {
            const isSpotter = (i === 0);
            const startX = mainBox.width * (i === 0 ? 0.25 : 0.68);
            w.npcs.push({
                id: Math.random().toString(36).slice(2, 7),
                boxId: mainBox.id,
                localX: Math.max(16, Math.min(mainBox.width - 16, startX)),
                dir: i === 0 ? 1 : -1,
                speed: 14 + Math.random() * 8,
                role: isSpotter ? 'spotter' : 'friend',
                hasScarf: isSpotter || isLoveSeason || Math.random() < 0.5,
                state: 'walk',
                timer: 2 + Math.random() * 3,
                interactCd: 3 + Math.random() * 3,
                emote: null,
                emoteTimer: 0,
                hop: 0,
                seed: Math.random() * 10
            });
        }
    }

    function updateAndDrawPixelWorld(ctx, dt, t, boxes, boxById, dark, snowRGB, season) {
        syncPixelWorldEntities(boxes);
        const w = state.world;
        const pal = getPixelPalette(dark);

        // 1. Update & draw seasonal left/right props on wide surfaces
        w.snowmen.forEach((sm, boxId) => {
            const box = boxById.get(boxId);
            if (!box || box.width < 150) return;
            const rx = Math.max(18, Math.min(box.width - 18, sm.localX));
            const rsy = getSurfaceY(box, rx);
            const hasLeft = box.width >= 180;
            const lx = 18;
            const lsy = hasLeft ? getSurfaceY(box, lx) : rsy;

            if (season === 'tet') {
                drawPixelBlossomTree(ctx, box.rawLeft + rx, rsy, true, t);  // Right: Hoa Mai
                if (hasLeft) drawPixelBlossomTree(ctx, box.rawLeft + lx, lsy, false, t); // Left: Hoa Đào
            } else if (season === 'midautumn') {
                drawPixelMoonRabbit(ctx, box.rawLeft + rx, rsy, dark);     // Right: Full moon + Jade rabbit
                if (hasLeft) drawPixelStarLantern(ctx, box.rawLeft + lx, lsy, t); // Left: Đèn ông sao
            } else if (season === 'national') {
                drawPixelVietnamFlag(ctx, box.rawLeft + rx, rsy, t, dark); // Right: Vietnam flag
                if (hasLeft) drawPixelVietnamFlag(ctx, box.rawLeft + lx, lsy, t + 0.3, dark); // Left: Vietnam flag
            } else if (season === 'halloween') {
                drawPixelGhost(ctx, box.rawLeft + rx, rsy, t, dark);       // Right: Floating ghost
                if (hasLeft) drawPixelPumpkin(ctx, box.rawLeft + lx, lsy, t); // Left: Glowing pumpkin
            } else if (season === 'valentine') {
                drawPixelRose(ctx, box.rawLeft + rx, rsy, false);          // Right: Red rose
                if (hasLeft) drawPixelRose(ctx, box.rawLeft + lx, lsy, true); // Left: Pink rose
            } else if (season === 'womensday') {
                drawPixelRose(ctx, box.rawLeft + rx, rsy, true);           // Right: Pink tulip/rose
                if (hasLeft) drawPixelRose(ctx, box.rawLeft + lx, lsy, false); // Left: Red rose
            } else if (season === 'birthday') {
                drawPixelBalloons(ctx, box.rawLeft + rx, rsy, t, dark);    // Right: Party balloons
                if (hasLeft) drawPixelCake(ctx, box.rawLeft + lx, lsy, t); // Left: Birthday cake!
            } else {
                drawPixelSnowman(ctx, box.rawLeft + rx, rsy, pal, dark);
                if (hasLeft) drawPixelTree(ctx, box.rawLeft + lx, lsy, pal, t);
            }
        });

        // 1b. Tết & VNBA Birthday mini pixel fireworks / party poppers!
        if ((season === 'tet' || season === 'birthday') && boxes.length > 0) {
            w.fireworkCd -= dt;
            if (w.fireworkCd <= 0) {
                w.fireworkCd = 3.2 + Math.random() * 3.5;
                const fwBox = boxes[Math.floor(Math.random() * boxes.length)];
                if (fwBox && fwBox.width >= 90) {
                    const fx = fwBox.rawLeft + 24 + Math.random() * (fwBox.width - 48);
                    const fy = Math.max(5, getSurfaceY(fwBox, 24) - 8);
                    const colors = season === 'birthday'
                        ? ['#facc15', '#3b82f6', '#f43f5e', '#22c55e']
                        : ['#facc15', '#ef4444', '#f472b6', '#fb923c'];
                    const fwCol = colors[Math.floor(Math.random() * colors.length)];
                    for (let k = 0; k < 8; k++) {
                        const ang = (k / 8) * Math.PI * 2 + Math.random() * 0.25;
                        const spd = 16 + Math.random() * 14;
                        state.shedFlakes.push({
                            x: fx,
                            y: fy,
                            vx: Math.cos(ang) * spd,
                            vy: Math.sin(ang) * spd - 12,
                            size: CELL,
                            alpha: 0.95,
                            color: fwCol,
                            life: 0,
                            maxLife: 0.55
                        });
                    }
                }
            }
        }

        // 2. Mini Pixel Bus spawning & movement on widest visible box (>= 140px)
        const busBox = boxes.filter(b => b.width >= 140).sort((a, b) => b.width - a.width)[0] || null;
        if (!w.bus && busBox) {
            w.busCooldown -= dt;
            if (w.busCooldown <= 0) {
                const dir = Math.random() < 0.5 ? 1 : -1;
                const liveries = ['hanoibus', 'central', 'ev'];
                const pool = w.lastLivery ? liveries.filter(l => l !== w.lastLivery) : liveries;
                const nextLivery = pool[Math.floor(Math.random() * pool.length)];
                w.lastLivery = nextLivery;
                w.bus = {
                    boxId: busBox.id,
                    localX: dir > 0 ? 14 : (busBox.width - 14),
                    dir,
                    livery: nextLivery,
                    speed: 34 + Math.random() * 10,
                    state: 'drive',
                    stopTimer: 0,
                    hasStopped: false,
                    x: 0,
                    y: 0
                };
            }
        }
        if (w.bus) {
            const box = boxById.get(w.bus.boxId);
            if (!box || box.width < 120) {
                w.bus = null;
                w.busCooldown = 6;
            } else {
                const b = w.bus;
                if (b.state === 'stop') {
                    b.stopTimer -= dt;
                    if (b.stopTimer <= 0) b.state = 'drive';
                } else {
                    b.localX += b.dir * b.speed * dt;
                    // Pause briefly near the middle once per trip (like a bus stop!)
                    if (!b.hasStopped && Math.abs(b.localX - box.width * 0.5) < 6) {
                        b.hasStopped = true;
                        b.state = 'stop';
                        b.stopTimer = 1.4;
                    }
                    // Tiny snow/exhaust puff behind the bus
                    if (Math.random() < dt * 7) {
                        state.shedFlakes.push({
                            x: box.rawLeft + b.localX - b.dir * 12,
                            y: getSurfaceY(box, b.localX) - 3,
                            vx: -b.dir * (8 + Math.random() * 10),
                            vy: -6 - Math.random() * 8,
                            size: CELL,
                            alpha: 0.45,
                            life: 0,
                            maxLife: 0.45
                        });
                    }
                }
                b.x = box.rawLeft + b.localX;
                b.y = getSurfaceY(box, Math.max(8, Math.min(box.width - 8, b.localX)));

                if (b.localX < 8 || b.localX > box.width - 8) {
                    w.bus = null;
                    w.busCooldown = 9 + Math.random() * 9;
                } else {
                    drawPixelBus(ctx, b, pal, t, dark);
                }
            }
        }

        // 2.5. SIGNATURE SPECIAL HOLIDAY SET-PIECE ANIMATION
        // 30/4: Xe tăng 390 húc cổng Dinh Độc Lập | Tết: Múa Lân | Giáng sinh: Xe tuần lộc Ông già Noel
        // Trung thu: Trăng rằm & đèn trời | Sinh nhật: Bánh kem & pháo giấy | Halloween: Bóng ma & dơi bay
        // Valentine & 8/3-20/10: Mưa tim & cánh hoa
        updateAndDrawSpecialEvent(ctx, w, boxes, boxById, pal, t, dt, dark, season);

        // 3. Update & draw NPCs + Unified Year-Round Couple Lore!
        //    - Dec 1-23 ('xmas' before Dec 24): Pre-couple chapter (shy waves & playful snowballs)
        //    - Dec 24-31 ('xmas_love') & ALL other events (Birthday, Tết, Valentine, 8/3-20/10, National, Mid-Autumn, Halloween):
        //      Official Couple Canon — walk together, hold hands, and share season-specific micro-stories!
        const isCoupleCanon = (season !== 'xmas') || isChristmasLoveDays();
        for (let i = 0; i < w.npcs.length; i++) {
            const npc = w.npcs[i];
            const box = boxById.get(npc.boxId);
            if (!box) continue;
            if (isCoupleCanon) npc.hasScarf = true; // Matching couple scarves!
            const minX = (w.snowmen.has(box.id) && box.width >= 180) ? 34 : 14;
            const maxX = Math.max(minX + 4, box.width - (w.snowmen.has(box.id) ? 34 : 14));
            npc.localX = Math.max(minX, Math.min(maxX, npc.localX));

            if (npc.interactCd > 0) npc.interactCd -= dt;
            if (npc.emoteTimer > 0) {
                npc.emoteTimer -= dt;
                if (npc.emoteTimer <= 0) npc.emote = null;
            }
            if (npc.hop > 0) {
                npc.hop = Math.max(0, npc.hop - dt * 2.8);
            }

            // Spotter spots the Mini Bus!
            if (npc.role === 'spotter' && w.bus && w.bus.boxId === npc.boxId && npc.interactCd <= 0 && npc.state !== 'snap') {
                const distBus = w.bus.localX - npc.localX;
                if (Math.abs(distBus) < 62 && Math.abs(distBus) > 16) {
                    npc.dir = distBus >= 0 ? 1 : -1;
                    npc.state = 'snap';
                    npc.timer = 1.1;
                    npc.interactCd = 7;
                    npc.emote = 'cam';
                    npc.emoteTimer = 1.2;
                    // Camera flash sparkle!
                    w.flashes.push({
                        x: box.rawLeft + npc.localX + npc.dir * 8,
                        y: Math.max(3, getSurfaceY(box, npc.localX) - 7),
                        life: 0,
                        maxLife: 0.28
                    });
                }
            }

            // Unified Canon Couple Behavior (Dec 24-31 & all other seasonal chapters):
            // Partner stays close to Spotter, holds hands, and shares season-specific micro-stories!
            if (isCoupleCanon && i === 1 && w.npcs[0] && w.npcs[0].boxId === npc.boxId) {
                const partner = w.npcs[0]; // Spotter
                const dxToPartner = partner.localX - npc.localX;
                const absDist = Math.abs(dxToPartner);
                if (absDist > 16 && npc.state !== 'cuddle' && npc.state !== 'wave') {
                    // Gently catch up to Spotter so they always stroll together
                    npc.dir = dxToPartner >= 0 ? 1 : -1;
                    npc.state = 'walk';
                    npc.speed = Math.max(18, partner.speed + 2);
                } else if (absDist <= 15 && npc.interactCd <= 0 && partner.state !== 'snap') {
                    npc.dir = dxToPartner >= 0 ? 1 : -1;
                    partner.dir = -npc.dir;
                    npc.interactCd = 6.2 + Math.random() * 3.8;
                    partner.interactCd = 6.2 + Math.random() * 3.8;

                    const midLx = (npc.localX + partner.localX) * 0.5;
                    const midX = box.rawLeft + midLx;
                    const midY = Math.max(3, getSurfaceY(box, midLx) - 10);

                    const spawnHeart = (offsetX = 0) => {
                        w.hearts.push({
                            x: midX + offsetX,
                            y: midY,
                            vx: (Math.random() - 0.5) * 6,
                            vy: -9 - Math.random() * 5,
                            life: 0,
                            maxLife: 1.55
                        });
                    };

                    if (season === 'birthday') {
                        // Chapter: VNBA Birthday (06/01) — Spotter snaps a commemorative photo of their partner!
                        partner.state = 'snap';
                        partner.timer = 1.6;
                        partner.emote = 'cam';
                        partner.emoteTimer = 1.4;
                        npc.state = 'wave';
                        npc.timer = 1.8;
                        npc.emote = 'star';
                        npc.emoteTimer = 1.6;
                        npc.hop = 1;
                        w.flashes.push({
                            x: box.rawLeft + partner.localX + partner.dir * 6,
                            y: Math.max(3, getSurfaceY(box, partner.localX) - 7),
                            life: 0,
                            maxLife: 0.3
                        });
                        spawnHeart();
                    } else if (season === 'tet') {
                        // Chapter: Tết — Exchanging red lì xì envelopes together!
                        npc.state = 'cuddle';
                        partner.state = 'cuddle';
                        npc.timer = 2.2;
                        partner.timer = 2.2;
                        partner.emote = 'lixi';
                        partner.emoteTimer = 1.8;
                        npc.hop = 1;
                        partner.hop = 1;
                        spawnHeart();
                    } else if (season === 'valentine') {
                        // Chapter: Valentine (14/02) — Giving a rose + double hearts!
                        npc.state = 'cuddle';
                        partner.state = 'cuddle';
                        npc.timer = 2.5;
                        partner.timer = 2.5;
                        partner.emote = 'flower';
                        partner.emoteTimer = 1.8;
                        npc.hop = 1;
                        partner.hop = 1;
                        spawnHeart(-3);
                        spawnHeart(3);
                    } else if (season === 'womensday') {
                        // Chapter: 08/03 & 20/10 — Spotter hands over a flower bouquet, partner hops happily!
                        npc.state = 'wave';
                        partner.state = 'cuddle';
                        npc.timer = 2.2;
                        partner.timer = 2.2;
                        partner.emote = 'flower';
                        partner.emoteTimer = 1.9;
                        npc.hop = 1;
                        spawnHeart();
                    } else if (season === 'national') {
                        // Chapter: 30/4–1/5 & 2/9 — Proudly waving Vietnam flags together!
                        npc.state = 'wave';
                        partner.state = 'wave';
                        npc.timer = 2.0;
                        partner.timer = 2.0;
                        partner.emote = 'star';
                        partner.emoteTimer = 1.6;
                        npc.hop = 1;
                        partner.hop = 1;
                    } else if (season === 'midautumn') {
                        // Chapter: Trung Thu — Carrying star lanterns together under the full moon!
                        npc.state = 'cuddle';
                        partner.state = 'cuddle';
                        npc.timer = 2.2;
                        partner.timer = 2.2;
                        npc.emote = 'star';
                        npc.emoteTimer = 1.6;
                        npc.hop = 0.7;
                        partner.hop = 0.7;
                        spawnHeart();
                    } else if (season === 'halloween') {
                        // Chapter: Halloween (30-31/10) — Playful "Boo!" spook then laughing with a heart!
                        partner.state = 'wave';
                        partner.timer = 1.8;
                        partner.emote = 'boo';
                        partner.emoteTimer = 1.4;
                        npc.state = 'cuddle';
                        npc.timer = 2.0;
                        npc.hop = 1;
                        spawnHeart();
                    } else {
                        // Chapter: Christmas Love (Dec 24-31) — Cozy couple cuddle & floating heart under the snow!
                        npc.state = 'cuddle';
                        partner.state = 'cuddle';
                        npc.timer = 2.4;
                        partner.timer = 2.4;
                        npc.hop = 1;
                        partner.hop = 1;
                        spawnHeart();
                    }
                }
            }

            // Pre-couple interactions (Dec 1-23 only: shy wave or playful snowball fight!)
            if (!isCoupleCanon && npc.interactCd <= 0 && (npc.state === 'walk' || npc.state === 'idle')) {
                for (let j = i + 1; j < w.npcs.length; j++) {
                    const other = w.npcs[j];
                    if (other.boxId !== npc.boxId || other.interactCd > 0) continue;
                    const dx = other.localX - npc.localX;
                    const absDx = Math.abs(dx);
                    if (absDx >= 18 && absDx <= 46) {
                        npc.dir = dx >= 0 ? 1 : -1;
                        other.dir = -npc.dir;
                        if (absDx >= 26 && Math.random() < 0.55) {
                            // Playful snowball throw before Dec 24!
                            npc.state = 'throw';
                            npc.timer = 0.7;
                            npc.interactCd = 7 + Math.random() * 4;
                            other.state = 'idle';
                            other.timer = 1.0;
                            other.interactCd = 6 + Math.random() * 4;
                            const startX = box.rawLeft + npc.localX + npc.dir * 5;
                            const startY = Math.max(4, getSurfaceY(box, npc.localX) - 7);
                            const targetX = box.rawLeft + other.localX;
                            const flightT = 0.52;
                            w.snowballs.push({
                                x: startX,
                                y: startY,
                                vx: (targetX - startX) / flightT,
                                vy: -52,
                                targetNpcId: other.id,
                                life: 0,
                                maxLife: flightT + 0.15
                            });
                        } else {
                            // Shy pre-couple wave at the bus stop
                            npc.state = 'wave';
                            other.state = 'wave';
                            npc.timer = 1.6;
                            other.timer = 1.6;
                            npc.interactCd = 7 + Math.random() * 4;
                            other.interactCd = 7 + Math.random() * 4;
                            npc.emote = 'heart';
                            npc.emoteTimer = 1.2;
                            npc.hop = 0.8;
                            other.hop = 0.8;
                        }
                        break;
                    }
                }
            }

            npc.timer -= dt;
            if (npc.state === 'walk') {
                npc.localX += npc.dir * npc.speed * dt;
                if (npc.localX <= minX) {
                    npc.localX = minX;
                    npc.dir = 1;
                    npc.state = 'idle';
                    npc.timer = 0.8 + Math.random() * 1.6;
                } else if (npc.localX >= maxX) {
                    npc.localX = maxX;
                    npc.dir = -1;
                    npc.state = 'idle';
                    npc.timer = 0.8 + Math.random() * 1.6;
                } else if (npc.timer <= 0) {
                    npc.state = 'idle';
                    npc.timer = 1.0 + Math.random() * 2.2;
                }
            } else if (npc.timer <= 0) {
                npc.state = 'walk';
                if (!isCoupleCanon && Math.random() < 0.35) npc.dir = -npc.dir;
                npc.timer = 2.0 + Math.random() * 3.5;
            }

            const feetY = getSurfaceY(box, npc.localX);
            drawPixelNpc(ctx, box.rawLeft + npc.localX, feetY, npc, pal, t, season);
        }

        // Canon Couple Detail: draw tiny holding-hands pixel bridge whenever close together!
        if (isCoupleCanon && w.npcs.length >= 2 && w.npcs[0].boxId === w.npcs[1].boxId) {
            const a = w.npcs[0];
            const b = w.npcs[1];
            const box = boxById.get(a.boxId);
            if (box && Math.abs(a.localX - b.localX) <= 15) {
                const midLx = (a.localX + b.localX) * 0.5;
                const handY = Math.max(4, Math.round(getSurfaceY(box, midLx) - 5));
                ctx.fillStyle = pal.ink;
                ctx.fillRect(Math.round(box.rawLeft + midLx - 1), handY, 2, 1);
            }
        }

        // 3b. Draw floating pixel hearts (Christmas Love Easter Egg)
        for (let i = w.hearts.length - 1; i >= 0; i--) {
            const h = w.hearts[i];
            h.life += dt;
            h.x += h.vx * dt;
            h.y += h.vy * dt;
            const prog = h.life / h.maxLife;
            if (prog >= 1 || h.y < -4) {
                w.hearts.splice(i, 1);
                continue;
            }
            ctx.globalAlpha = Math.max(0, 1 - prog);
            const hx = Math.round(h.x - 2);
            const hy = Math.max(0, Math.round(h.y));
            ctx.fillStyle = pal.heart;
            ctx.fillRect(hx, hy, 2, 1);
            ctx.fillRect(hx + 3, hy, 2, 1);
            ctx.fillRect(hx, hy + 1, 5, 1);
            ctx.fillRect(hx + 1, hy + 2, 3, 1);
            ctx.fillRect(hx + 2, hy + 3, 1, 1);
            ctx.globalAlpha = 1;
        }

        // 4. Update & draw flying snowballs
        for (let i = w.snowballs.length - 1; i >= 0; i--) {
            const sb = w.snowballs[i];
            sb.life += dt;
            sb.vy += 200 * dt;
            sb.x += sb.vx * dt;
            sb.y += sb.vy * dt;
            drawPx(ctx, sb.x, sb.y, pal.snow, 1, 1);

            if (sb.life >= sb.maxLife || sb.y > HEADER_H) {
                // Burst into tiny snow particles + target NPC hops!
                const targetNpc = w.npcs.find(n => n.id === sb.targetNpcId);
                if (targetNpc) targetNpc.hop = 1;
                for (let k = 0; k < 4; k++) {
                    state.shedFlakes.push({
                        x: sb.x,
                        y: sb.y,
                        vx: (Math.random() - 0.5) * 32,
                        vy: -15 - Math.random() * 24,
                        size: CELL,
                        alpha: 0.85,
                        life: 0,
                        maxLife: 0.4
                    });
                }
                w.snowballs.splice(i, 1);
            }
        }

        // 5. Draw camera flashes (crisp pixel cross sparkle!)
        for (let i = w.flashes.length - 1; i >= 0; i--) {
            const fl = w.flashes[i];
            fl.life += dt;
            const prog = fl.life / fl.maxLife;
            if (prog >= 1) {
                w.flashes.splice(i, 1);
                continue;
            }
            ctx.globalAlpha = Math.max(0, 1 - prog);
            drawPx(ctx, fl.x, fl.y, pal.flash, 1, 1);
            drawPx(ctx, fl.x - CELL, fl.y, pal.light, 1, 1);
            drawPx(ctx, fl.x + CELL, fl.y, pal.light, 1, 1);
            drawPx(ctx, fl.x, fl.y - CELL, pal.light, 1, 1);
            drawPx(ctx, fl.x, fl.y + CELL, pal.light, 1, 1);
            ctx.globalAlpha = 1;
        }
    }

    function startLoop() {
        ensureCanvas();
        if (!state.rafId) {
            state.lastTime = 0;
            state.rafId = window.requestAnimationFrame(step);
        }
    }

    function updateToggleButtonUI(btn) {
        if (!btn) btn = document.getElementById(TOGGLE_BTN_ID);
        if (!btn) return;
        const season = getActiveSeason();
        if (!season) {
            btn.classList.add('hidden');
            return;
        }
        btn.classList.remove('hidden');
        if (state.enabled) {
            btn.innerHTML = '<i class="fa-regular fa-face-frown"></i><span>Tôi không muốn vui vẻ</span>';
            btn.setAttribute('title', 'Tắt hiệu ứng lễ hội trên thanh điều hướng');
        } else {
            btn.innerHTML = '<i class="fa-regular fa-face-smile"></i><span>Nvm tôi lại muốn vui vẻ</span>';
            btn.setAttribute('title', 'Bật lại hiệu ứng lễ hội');
        }
    }

    const TREE_A_SVG =
        '<span class="vnb-xmas-tree-a" aria-label="A" style="display:inline-flex;align-items:baseline;font-style:normal;">' +
        '<svg viewBox="0 0 16 18" fill="currentColor" aria-hidden="true" ' +
        'style="display:inline-block;width:0.78em;height:0.82em;vertical-align:-0.02em;transform:skewX(-10deg);margin:0 0.03em 0 0.01em;overflow:visible;">' +
        '<path d="M8 0.4L12.1 6.1H9.9L13.8 10.6H11.1L15.4 15.3H9.5V17.6H6.5V15.3H0.6L4.9 10.6H2.2L6.1 6.1H3.9Z"/>' +
        '</svg></span>';

    function applyBrandTreeLogo(showTree) {
        const els = document.querySelectorAll('#vnb-pill-brand .vnb-brand-text, #vnb-sidebar .vnb-brand-text');
        els.forEach((el) => {
            if (!el.dataset.vnbOrigHtml) {
                el.dataset.vnbOrigHtml = el.innerHTML;
            }
            if (showTree) {
                el.innerHTML = el.dataset.vnbOrigHtml.replace('VNBUSARCHIVE', `VNBUS${TREE_A_SVG}RCHIVE`);
            } else {
                el.innerHTML = el.dataset.vnbOrigHtml;
            }
        });
    }

    function toggleSnow() {
        state.enabled = !state.enabled;
        try {
            if (state.enabled) localStorage.removeItem(STORAGE_KEY);
            else localStorage.setItem(STORAGE_KEY, '1');
        } catch (e) {}

        updateToggleButtonUI();
        applyBrandTreeLogo(state.enabled && getActiveSeason() === 'xmas');

        if (state.enabled) {
            state.draining = false;
            startLoop();
        } else {
            shedAllSnow();
            state.draining = true;
            startLoop();
        }
    }

    function injectToggleButton() {
        const container = document.getElementById('vnb-account-links');
        if (!container) return;
        let btn = document.getElementById(TOGGLE_BTN_ID);
        if (btn && container.contains(btn)) {
            updateToggleButtonUI(btn);
            return;
        }
        const contactLink = container.querySelector('a[href="/contact"]');
        if (!contactLink) return;

        btn = document.createElement('button');
        btn.type = 'button';
        btn.id = TOGGLE_BTN_ID;
        btn.className = 'vnb-nav-btn';
        btn.addEventListener('click', toggleSnow);
        updateToggleButtonUI(btn);

        contactLink.insertAdjacentElement('afterend', btn);
    }

    function updateAndDrawSpecialEvent(ctx, w, boxes, boxById, pal, t, dt, dark, season) {
        const mainBox = boxes.filter(b => b.width >= 140).sort((a, b) => b.width - a.width)[0] || null;
        if (!mainBox) return;

        // Ambient Moon for Mid-Autumn (always gently glowing on upper right)
        if (season === 'midautumn') {
            const mx = Math.round(mainBox.rawLeft + mainBox.width - 22);
            const my = 8;
            ctx.fillStyle = 'rgba(250, 204, 21, 0.22)';
            ctx.fillRect(mx - 6, my - 6, 14, 14);
            ctx.fillStyle = '#fde047';
            ctx.fillRect(mx - 4, my - 4, 10, 10);
            ctx.fillStyle = '#fef9c3';
            ctx.fillRect(mx - 2, my - 2, 5, 5);
        }

        // Spawn next special set-piece when idle
        if (!w.special) {
            w.specialCd -= dt;
            if (w.specialCd <= 0) {
                if (season === 'national') {
                    w.special = {
                        kind: 'tank_gate',
                        boxId: mainBox.id,
                        localX: 8,
                        gateX: Math.max(84, mainBox.width - 44),
                        gateDown: false,
                        gateAngle: 0,
                        speed: 26,
                        age: 0
                    };
                } else if (season === 'tet') {
                    const dir = Math.random() < 0.5 ? 1 : -1;
                    w.special = {
                        kind: 'lion_dance',
                        boxId: mainBox.id,
                        localX: dir > 0 ? 12 : mainBox.width - 12,
                        dir,
                        speed: 28,
                        age: 0
                    };
                } else if (season === 'xmas') {
                    w.special = {
                        kind: 'santa_sleigh',
                        boxId: mainBox.id,
                        localX: -18,
                        speed: 38,
                        age: 0
                    };
                } else if (season === 'midautumn') {
                    w.special = {
                        kind: 'sky_lanterns',
                        boxId: mainBox.id,
                        age: 0,
                        maxAge: 7.5,
                        lanterns: [0.22, 0.45, 0.68, 0.84].map((r, i) => ({
                            x: mainBox.rawLeft + mainBox.width * r,
                            y: HEADER_H - 4 + i * 5,
                            vy: 7 + (i % 2) * 2.5,
                            phase: i * 1.7
                        }))
                    };
                } else if (season === 'birthday') {
                    w.special = {
                        kind: 'birthday_cake',
                        boxId: mainBox.id,
                        localX: mainBox.width * 0.5,
                        age: 0,
                        maxAge: 7.5,
                        blown: false
                    };
                } else if (season === 'halloween') {
                    const dir = Math.random() < 0.5 ? 1 : -1;
                    w.special = {
                        kind: 'ghost_bats',
                        boxId: mainBox.id,
                        localX: dir > 0 ? 10 : mainBox.width - 10,
                        dir,
                        speed: 28,
                        scared: false,
                        age: 0
                    };
                } else if (season === 'valentine' || season === 'womensday') {
                    w.special = {
                        kind: 'petal_fountain',
                        boxId: mainBox.id,
                        localX: mainBox.width * 0.5,
                        age: 0,
                        maxAge: 5.5,
                        isRose: season === 'valentine'
                    };
                }
            }
            return;
        }

        const sp = w.special;
        const box = boxById.get(sp.boxId);
        if (!box) {
            w.special = null;
            w.specialCd = 4;
            return;
        }
        sp.age += dt;

        // 1. 30/4 & 2/9: XE TĂNG 390 HÚC ĐỔ CỔNG DINH ĐỘC LẬP!
        if (sp.kind === 'tank_gate') {
            sp.localX += sp.speed * dt;
            const gx = Math.round(box.rawLeft + sp.gateX);
            const gy = Math.round(getSurfaceY(box, Math.min(box.width - 8, sp.gateX)));

            // Check crash moment!
            if (!sp.gateDown && sp.localX >= sp.gateX - 18) {
                sp.gateDown = true;
                // Debris & celebratory sparks
                for (let k = 0; k < 12; k++) {
                    state.shedFlakes.push({
                        x: gx,
                        y: gy - 6,
                        vx: 14 + Math.random() * 34,
                        vy: -14 - Math.random() * 24,
                        size: CELL,
                        alpha: 0.95,
                        life: 0,
                        maxLife: 0.65
                    });
                }
                // Make NPCs jump & cheer!
                w.npcs.forEach(n => {
                    if (n.boxId === box.id) {
                        n.hop = 1.1;
                        n.state = 'wave';
                        n.timer = 2.0;
                        n.emote = 'heart';
                        n.emoteTimer = 1.8;
                    }
                });
                // Spotter flash!
                w.flashes.push({ x: gx - 24, y: gy - 10, life: 0, maxLife: 0.3 });
            }
            if (sp.gateDown && sp.gateAngle < 1) {
                sp.gateAngle = Math.min(1, sp.gateAngle + dt * 5.2);
            }

            // Draw Independence Palace Gate (Cổng Dinh Độc Lập)
            // Left & right cream stone pillars
            ctx.fillStyle = '#e7e5e4';
            ctx.fillRect(gx - 2, gy - 16, 4, 16);
            ctx.fillRect(gx + 14, gy - 16, 4, 16);
            ctx.fillStyle = '#a8a29e';
            ctx.fillRect(gx - 3, gy - 17, 6, 2);
            ctx.fillRect(gx + 13, gy - 17, 6, 2);
            // Iron gate bars (standing vs knocked flat!)
            ctx.fillStyle = dark ? '#71717a' : '#27272a';
            if (!sp.gateDown) {
                ctx.fillRect(gx + 2, gy - 13, 12, 2);
                ctx.fillRect(gx + 2, gy - 4, 12, 2);
                for (let bar = 3; bar <= 12; bar += 3) {
                    ctx.fillRect(gx + bar, gy - 13, 1, 11);
                }
            } else {
                // Knocked down flat to the right!
                const shift = Math.round(sp.gateAngle * 10);
                ctx.fillRect(gx + 4 + shift, gy - 3, 13, 2);
                ctx.fillStyle = '#a1a1aa';
                ctx.fillRect(gx + 6 + shift, gy - 2, 9, 1);
            }

            // Draw Tank 390 (Olive green T-54B + waving Liberation flag!)
            const tx = Math.round(box.rawLeft + sp.localX);
            const ty = Math.round(getSurfaceY(box, Math.max(8, Math.min(box.width - 8, sp.localX))));
            // Tracks & moving roadwheels
            ctx.fillStyle = '#18181b';
            ctx.fillRect(tx - 11, ty - 4, 22, 4);
            const wheelShift = Math.floor(t * 10) % 2;
            ctx.fillStyle = '#52525b';
            for (let wx = -9 + wheelShift; wx <= 8; wx += 4) {
                ctx.fillRect(tx + wx, ty - 3, 2, 2);
            }
            // Hull
            ctx.fillStyle = '#3f6212';
            ctx.fillRect(tx - 12, ty - 8, 24, 4);
            ctx.fillStyle = '#4d7c0f';
            ctx.fillRect(tx - 10, ty - 9, 20, 2);
            // Turret + long barrel facing right
            ctx.fillStyle = '#365314';
            ctx.fillRect(tx - 5, ty - 12, 11, 4);
            ctx.fillStyle = '#4d7c0f';
            ctx.fillRect(tx + 6, ty - 11, 11, 2);
            // Tiny white "390" hull mark
            ctx.fillStyle = '#fafafa';
            ctx.fillRect(tx - 3, ty - 7, 5, 1);
            // Waving Liberation Flag (half red, half blue, yellow star!)
            const wave = Math.sin(t * 14) > 0 ? 1 : 0;
            ctx.fillStyle = '#d4d4d8';
            ctx.fillRect(tx - 3, ty - 20, 1, 8);
            ctx.fillStyle = '#dc2626';
            ctx.fillRect(tx - 2, ty - 20 + wave, 7, 2);
            ctx.fillStyle = '#2563eb';
            ctx.fillRect(tx - 2, ty - 18 + wave, 7, 2);
            ctx.fillStyle = '#facc15';
            ctx.fillRect(tx + 1, ty - 19 + wave, 2, 2);

            if (sp.localX > box.width + 20) {
                w.special = null;
                w.specialCd = 11 + Math.random() * 6;
            }
        }
        // 2. TẾT NGUYÊN ĐÁN: ĐỘI MÚA LÂN (Đầu lân sừng vàng, lông trắng, há miệng + thân lụa nối liền 2 vũ công)
        else if (sp.kind === 'lion_dance') {
            sp.localX += sp.dir * sp.speed * dt;
            const lx = Math.round(box.rawLeft + sp.localX);
            const ly = Math.round(getSurfaceY(box, Math.max(8, Math.min(box.width - 8, sp.localX))));
            const bounce = Math.sin(t * 9);
            const hop = Math.round(Math.abs(bounce) * 3.5);
            const rearHop = Math.round(Math.abs(Math.sin(t * 9 - 0.9)) * 2.5);
            const mouthOpen = Math.sin(t * 14) > 0.2 ? 1 : 0;
            const d = sp.dir;

            // Rear dancer legs (animated stepping)
            const rearX = lx - d * 13;
            const stepR = Math.sin(t * 11) > 0 ? 1 : -1;
            ctx.fillStyle = '#facc15'; // Gold martial pants
            ctx.fillRect(rearX - 2 + stepR, ly - 4, 2, 4);
            ctx.fillRect(rearX + 1 - stepR, ly - 4, 2, 4);

            // Flowing red & gold embroidered silk body connecting head to rear dancer
            const bodyLeft = d > 0 ? rearX - 4 : lx + 2;
            const bodyY = ly - 10 - Math.round((hop + rearHop) * 0.45);
            ctx.fillStyle = '#b91c1c';
            ctx.fillRect(bodyLeft, bodyY, 15, 6);
            ctx.fillStyle = '#dc2626';
            ctx.fillRect(bodyLeft + 1, bodyY, 13, 4);
            // Gold scale/stripe embroidery on silk cape
            ctx.fillStyle = '#facc15';
            ctx.fillRect(bodyLeft + 3, bodyY + 1, 2, 2);
            ctx.fillRect(bodyLeft + 7, bodyY + 1, 2, 2);
            ctx.fillRect(bodyLeft + 11, bodyY + 1, 2, 2);
            // Fluffy white fur hem along bottom of body
            ctx.fillStyle = '#fafafa';
            ctx.fillRect(bodyLeft, bodyY + 5, 15, 1);
            // Little wagging lion tail at the back
            ctx.fillStyle = '#fafafa';
            ctx.fillRect(rearX - d * 6, bodyY + 1 + (stepR > 0 ? 0 : 1), 3, 2);
            ctx.fillStyle = '#facc15';
            ctx.fillRect(rearX - d * 7, bodyY + (stepR > 0 ? 0 : 1), 2, 2);

            // Front dancer legs
            const stepF = -stepR;
            ctx.fillStyle = '#facc15';
            ctx.fillRect(lx - 2 + stepF, ly - 4, 2, 4);
            ctx.fillRect(lx + 1 - stepF, ly - 4, 2, 4);

            // Iconic Vietnamese Lion Head (Đầu Lân)
            const hy = ly - 15 - hop;
            // Golden horn (sừng lân) on top
            ctx.fillStyle = '#facc15';
            ctx.fillRect(lx + (d > 0 ? 1 : -2), hy - 2, 2, 2);
            // White fluffy mane & crown ruff
            ctx.fillStyle = '#fafafa';
            ctx.fillRect(lx - 5, hy, 10, 9);
            // Crimson face
            ctx.fillStyle = '#dc2626';
            ctx.fillRect(lx - 4, hy + 1, 8, 7);
            // Gold forehead ornament
            ctx.fillStyle = '#facc15';
            ctx.fillRect(lx + (d > 0 ? 1 : -3), hy + 1, 2, 2);
            // Big expressive blinking eye
            const eyeX = lx + (d > 0 ? 1 : -3);
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(eyeX, hy + 3, 3, 2);
            ctx.fillStyle = '#09090b';
            ctx.fillRect(eyeX + (d > 0 ? 1 : 0), hy + 3, 2, 2);
            // Flapping ear on back of head
            ctx.fillStyle = '#facc15';
            ctx.fillRect(lx - d * 5, hy + 1 + mouthOpen, 2, 3);
            // White fur beard + animated clapping mouth (no duck beak!)
            ctx.fillStyle = '#fafafa';
            ctx.fillRect(lx - 4, hy + 7 + mouthOpen, 8, 2);
            if (mouthOpen) {
                ctx.fillStyle = '#7f1d1d';
                ctx.fillRect(lx + (d > 0 ? 1 : -4), hy + 6, 3, 2);
            }

            // Festive firecracker sparks behind tail
            if (Math.random() < dt * 10) {
                state.shedFlakes.push({
                    x: rearX - d * 7,
                    y: ly - 7,
                    vx: -d * (14 + Math.random() * 14),
                    vy: -6 - Math.random() * 10,
                    size: CELL,
                    alpha: 0.9,
                    life: 0,
                    maxLife: 0.45
                });
            }

            if (sp.localX < -20 || sp.localX > box.width + 20) {
                w.special = null;
                w.specialCd = 10 + Math.random() * 6;
            }
        }
        // 3. GIÁNG SINH: XE TUẦN LỘC ÔNG GIÀ NOEL BAY QUA BẦU TRỜI (vệt bụi sao ngang mượt mà!)
        else if (sp.kind === 'santa_sleigh') {
            sp.localX += sp.speed * dt;
            const sx = Math.round(box.rawLeft + sp.localX);
            const sy = Math.round(9 + Math.sin(t * 3.5) * 1.5);

            // Crisp horizontal magic stardust trail directly behind the sleigh runners
            const trailColors = ['#fde047', '#ffffff', '#facc15', '#e4e4e7'];
            for (let ti = 1; ti <= 11; ti++) {
                const tx = sx - 7 - ti * 4;
                if (tx < box.rawLeft - 4) break;
                const alpha = Math.max(0.08, 1 - ti / 12);
                const jitterY = ((ti * 7 + Math.floor(t * 10)) % 3) - 1;
                ctx.fillStyle = trailColors[ti % trailColors.length];
                ctx.globalAlpha = alpha * 0.85;
                ctx.fillRect(tx, sy - 1 + jitterY, ti < 4 ? 3 : 2, 1);
                if (ti % 3 === 0) {
                    ctx.fillRect(tx + 1, sy - 3 + (jitterY > 0 ? 1 : 0), 1, 1);
                }
            }
            ctx.globalAlpha = 1;

            // Reindeer (front right)
            ctx.fillStyle = '#92400e';
            ctx.fillRect(sx + 10, sy - 3, 7, 4);
            ctx.fillRect(sx + 15, sy - 6, 3, 4);
            ctx.fillStyle = '#ef4444'; // Rudolph red nose!
            ctx.fillRect(sx + 18, sy - 5, 2, 2);
            ctx.fillStyle = '#d97706'; // Antlers
            ctx.fillRect(sx + 15, sy - 8, 1, 2);
            ctx.fillRect(sx + 17, sy - 8, 1, 2);
            // Harness line
            ctx.fillStyle = '#facc15';
            ctx.fillRect(sx + 5, sy - 2, 5, 1);
            // Santa's Red Sleigh
            ctx.fillStyle = '#dc2626';
            ctx.fillRect(sx - 6, sy - 4, 11, 4);
            ctx.fillStyle = '#facc15';
            ctx.fillRect(sx - 7, sy, 13, 1); // Gold runner
            // Santa hat & beard
            ctx.fillStyle = '#ef4444';
            ctx.fillRect(sx - 2, sy - 8, 4, 4);
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(sx + 1, sy - 7, 2, 2);

            if (sp.localX > box.width + 54) {
                w.special = null;
                w.specialCd = 14 + Math.random() * 8;
            }
        }
        // 4. TRUNG THU: ĐÈN TRỜI BAY LÊN DƯỚI TRĂNG RẰM
        else if (sp.kind === 'sky_lanterns') {
            sp.lanterns.forEach(lt => {
                lt.y -= lt.vy * dt;
                const lx = Math.round(lt.x + Math.sin(t * 2.5 + lt.phase) * 4);
                const ly = Math.round(lt.y);
                if (ly > -8 && ly < HEADER_H + 4) {
                    ctx.fillStyle = 'rgba(251, 146, 60, 0.25)';
                    ctx.fillRect(lx - 4, ly - 5, 8, 9);
                    ctx.fillStyle = '#f97316';
                    ctx.fillRect(lx - 2, ly - 4, 4, 5);
                    ctx.fillStyle = '#fef08a';
                    ctx.fillRect(lx - 1, ly - 2, 2, 3);
                }
            });
            if (sp.age >= sp.maxAge) {
                w.special = null;
                w.specialCd = 9 + Math.random() * 5;
            }
        }
        // 5. SINH NHẬT VNBUSARCHIVE (06/01): BÁNH KEM & PHÁO GIẤY!
        else if (sp.kind === 'birthday_cake') {
            const cx = Math.round(box.rawLeft + sp.localX);
            const cy = Math.round(getSurfaceY(box, sp.localX));

            // 2-tier cake
            ctx.fillStyle = '#f4f4f5';
            ctx.fillRect(cx - 7, cy - 6, 14, 6);
            ctx.fillStyle = '#f43f5e';
            ctx.fillRect(cx - 7, cy - 6, 14, 2);
            ctx.fillStyle = '#fde68a';
            ctx.fillRect(cx - 5, cy - 10, 10, 4);
            ctx.fillStyle = '#ec4899';
            ctx.fillRect(cx - 5, cy - 10, 10, 1);
            // Candles
            ctx.fillStyle = '#38bdf8';
            ctx.fillRect(cx - 3, cy - 13, 2, 3);
            ctx.fillRect(cx + 1, cy - 13, 2, 3);
            if (!sp.blown) {
                const fl = Math.sin(t * 20) > 0 ? '#facc15' : '#fb923c';
                ctx.fillStyle = fl;
                ctx.fillRect(cx - 3, cy - 15, 2, 2);
                ctx.fillRect(cx + 1, cy - 15, 2, 2);
            }

            if (!sp.blown && sp.age >= 2.8) {
                sp.blown = true;
                for (let k = 0; k < 16; k++) {
                    state.shedFlakes.push({
                        x: cx,
                        y: cy - 12,
                        vx: (Math.random() - 0.5) * 60,
                        vy: -18 - Math.random() * 28,
                        size: CELL,
                        alpha: 1,
                        life: 0,
                        maxLife: 0.9
                    });
                }
                w.npcs.forEach(n => {
                    if (n.boxId === box.id) {
                        n.hop = 1.2;
                        n.emote = 'heart';
                        n.emoteTimer = 2.0;
                    }
                });
            }

            if (sp.age >= sp.maxAge) {
                w.special = null;
                w.specialCd = 10 + Math.random() * 5;
            }
        }
        // 6. HALLOWEEN: BÓNG MA PIXEL & DƠI BAY TRÊU NPC!
        else if (sp.kind === 'ghost_bats') {
            sp.localX += sp.dir * sp.speed * dt;
            const gx = Math.round(box.rawLeft + sp.localX);
            const gy = Math.round(13 + Math.sin(t * 6) * 3);

            // Translucent cute pixel ghost
            ctx.fillStyle = 'rgba(250, 250, 250, 0.85)';
            ctx.fillRect(gx - 4, gy - 6, 8, 8);
            ctx.fillRect(gx - 3, gy - 8, 6, 2);
            // Wavy hem
            const hem = Math.floor(t * 8) % 2;
            ctx.fillRect(gx - 4 + hem, gy + 2, 2, 2);
            ctx.fillRect(gx - 1, gy + 2, 2, 2);
            ctx.fillRect(gx + 2 - hem, gy + 2, 2, 2);
            // Spooky eyes
            ctx.fillStyle = '#09090b';
            ctx.fillRect(gx - 2, gy - 4, 2, 2);
            ctx.fillRect(gx + 1, gy - 4, 2, 2);

            // Tiny flapping bat trailing behind
            const bx = gx - sp.dir * 13;
            const by = gy - 4;
            const wing = Math.sin(t * 18) > 0 ? -2 : 1;
            ctx.fillStyle = dark ? '#a1a1aa' : '#18181b';
            ctx.fillRect(bx - 1, by, 2, 2);
            ctx.fillRect(bx - 4, by + wing, 3, 1);
            ctx.fillRect(bx + 1, by + wing, 3, 1);

            if (!sp.scared && Math.abs(sp.localX - box.width * 0.5) < 16) {
                sp.scared = true;
                w.npcs.forEach(n => {
                    if (n.boxId === box.id) {
                        n.hop = 1.0;
                        n.emote = 'heart';
                        n.emoteTimer = 1.2;
                    }
                });
                w.flashes.push({ x: gx, y: gy, life: 0, maxLife: 0.28 });
            }

            if (sp.localX < -18 || sp.localX > box.width + 18) {
                w.special = null;
                w.specialCd = 10 + Math.random() * 6;
            }
        }
        // 7. VALENTINE & 8/3-20/10: MƯA TRÁI TIM & CÁNH HOA!
        else if (sp.kind === 'petal_fountain') {
            if (Math.random() < dt * 8) {
                const cx = box.rawLeft + box.width * (0.25 + Math.random() * 0.5);
                w.hearts.push({
                    x: cx,
                    y: HEADER_H - 6,
                    vy: -14 - Math.random() * 10,
                    life: 0,
                    maxLife: 1.5
                });
            }
            if (sp.age >= sp.maxAge) {
                w.special = null;
                w.specialCd = 9 + Math.random() * 5;
            }
        }
    }

    function resetVisualParticles() {
        state.flakes = [];
        state.shedFlakes = [];
        state.piles.clear();
        state.world.snowballs = [];
        state.world.flashes = [];
        state.world.hearts = [];
        state.world.fireworks = [];
        state.world.special = null;
        state.world.specialCd = 1.5;
        state.world.npcs.forEach(n => { n.interactCd = 0; n.emote = null; n.emoteTimer = 0; });
    }

    function setPreviewSeason(mode) {
        const allowed = new Set(['xmas', 'xmas_love', 'tet', 'midautumn', 'national', 'halloween', 'valentine', 'birthday', 'womensday']);
        if (!mode || mode === 'auto' || mode === 'off') {
            _previewSeason = null;
            _forceLovePreview = false;
        } else if (allowed.has(String(mode).toLowerCase())) {
            _previewSeason = String(mode).toLowerCase();
            _forceLovePreview = (_previewSeason === 'xmas_love');
            state.enabled = true;
        } else {
            return 'Chế độ không hợp lệ. Dùng: "xmas", "xmas_love", "tet", "midautumn", "national", "halloween", "valentine", "birthday", "womensday", hoặc null';
        }

        resetVisualParticles();
        const active = getActiveSeason();
        if (active) {
            if (!_initialized) init(true);
            state.draining = false;
            injectToggleButton();
            updateToggleButtonUI();
            applyBrandTreeLogo(state.enabled && active === 'xmas');
            if (state.enabled) startLoop();
            return `Đang xem trước sự kiện: ${mode} (${active})`;
        } else {
            applyBrandTreeLogo(false);
            updateToggleButtonUI();
            if (state.rafId) {
                window.cancelAnimationFrame(state.rafId);
                state.rafId = null;
            }
            if (state.ctx && state.canvas) state.ctx.clearRect(0, 0, state.width, HEADER_H);
            return 'Đã tắt xem trước (hiện ngoài mùa lễ hội)';
        }
    }

    function init(forceInit = false) {
        const active = getActiveSeason();
        if (!active && !forceInit) return;
        if (_initialized) return;
        _initialized = true;

        injectToggleButton();
        applyBrandTreeLogo(state.enabled && active === 'xmas');

        // Re-inject automatically whenever #vnb-account-links is re-rendered on login/logout
        const accountLinks = document.getElementById('vnb-account-links');
        if (accountLinks && typeof MutationObserver !== 'undefined') {
            const obs = new MutationObserver(() => {
                if (getActiveSeason() && !document.getElementById(TOGGLE_BTN_ID)) {
                    injectToggleButton();
                }
            });
            obs.observe(accountLinks, { childList: true });
        }

        // Only resize canvas when viewport width/DPR actually changes — NEVER wipe snow on mobile address-bar/keyboard resize!
        window.addEventListener('resize', () => {
            resizeCanvas(false);
        }, { passive: true });
        document.addEventListener('visibilitychange', () => {
            if (!document.hidden) resizeCanvas(false);
        });

        if (state.enabled && active) {
            startLoop();
        }
    }

    if (window.app) {
        window.app.seasonal = {
            preview: setPreviewSeason,
            getActive: getActiveSeason,
            toggle: toggleSnow,
            isEnabled: () => state.enabled
        };
        window.app.xmasSnow = {
            toggle: toggleSnow,
            isEnabled: () => state.enabled,
            isSeasonActive: () => Boolean(getActiveSeason()),
            previewLove: (on = true) => setPreviewSeason(on ? 'xmas_love' : null)
        };
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => init(false));
    } else {
        init(false);
    }
})();
