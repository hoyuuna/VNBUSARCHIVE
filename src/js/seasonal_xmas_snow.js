/**
 * ============================================================================
 * [SEASONAL FEATURE: CHRISTMAS HEADER PIXEL SNOW]
 * ============================================================================
 * Cách gỡ bỏ sau khi hết mùa Giáng sinh (chỉ 3 bước):
 *   1. Xóa file này: `src/js/seasonal_xmas_snow.js`
 *   2. Xóa dòng `'seasonal_xmas_snow.js'` trong mảng `jsFiles` ở `build-core.js`
 *   3. Chạy `node build-core.js`
 *
 * File hoàn toàn độc lập, tự gắn canvas & nút bật/tắt dưới "Liên hệ hỗ trợ"
 * trong sidebar (#vnb-account-links), không sửa _core.html hay 00_core.js.
 * ============================================================================
 */
(function () {
    'use strict';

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
        windPhase: Math.random() * Math.PI * 2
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

        // 2. Spawn sparse falling flakes
        if (state.enabled && boxes.length > 0) {
            const maxFlakes = Math.max(10, Math.min(26, Math.floor(w / 62)));
            state.spawnAcc += dt;
            const spawnInterval = 0.21;
            if (state.spawnAcc >= spawnInterval && state.flakes.length < maxFlakes) {
                state.spawnAcc = 0;
                spawnFlake(boxes);
            }
        }

        // Theme-aware monochrome slightly-grayish snow palette
        const dark = isDarkMode();
        const snowRGB = dark ? '212,212,216' : '148,163,184';
        const deepRGB = dark ? '161,161,170' : '100,116,139';

        // 3. Update & draw falling snowflakes
        for (let i = state.flakes.length - 1; i >= 0; i--) {
            const f = state.flakes[i];
            const driftVx = globalWind + Math.sin(t * f.swayFreq + f.phase) * f.swayAmp;
            f.x += driftVx * dt;
            f.y += f.vy * dt;

            // Check landing on any floating header container (following rounded corner arc!)
            let landed = false;
            if (state.enabled) {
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

            ctx.fillStyle = `rgba(${snowRGB},${a.toFixed(3)})`;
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
            ctx.fillStyle = `rgba(${snowRGB},${a.toFixed(3)})`;
            ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
        }

        // 5. Draw accumulated snow drifts + soaked-in ("ngấm") pixels on container top edge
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

        // Stop RAF cleanly once disabled and all shed/falling particles have faded out
        if (state.draining && state.flakes.length === 0 && state.shedFlakes.length === 0 && state.piles.size === 0) {
            state.draining = false;
            ctx.clearRect(0, 0, w, HEADER_H);
            window.cancelAnimationFrame(state.rafId);
            state.rafId = null;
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
        if (state.enabled) {
            btn.innerHTML = '<i class="fa-regular fa-face-frown"></i><span>Tôi không muốn vui vẻ</span>';
            btn.setAttribute('title', 'Tắt hiệu ứng tuyết rơi trên thanh điều hướng');
        } else {
            btn.innerHTML = '<i class="fa-regular fa-face-smile"></i><span>Nvm tôi lại muốn vui vẻ</span>';
            btn.setAttribute('title', 'Bật lại hiệu ứng tuyết rơi Giáng sinh');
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
        applyBrandTreeLogo(state.enabled);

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

    function init() {
        injectToggleButton();
        applyBrandTreeLogo(state.enabled);

        // Re-inject automatically whenever #vnb-account-links is re-rendered on login/logout
        const accountLinks = document.getElementById('vnb-account-links');
        if (accountLinks && typeof MutationObserver !== 'undefined') {
            const obs = new MutationObserver(() => {
                if (!document.getElementById(TOGGLE_BTN_ID)) {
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

        if (state.enabled) {
            startLoop();
        }
    }

    if (window.app) {
        window.app.xmasSnow = { toggle: toggleSnow, isEnabled: () => state.enabled };
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
