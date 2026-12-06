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
        cols: new Map(), // colIndex -> { height, maxH, seep, surfaceY, boxLeft, boxRight, seepSeed }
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
            'width:100vw',
            `height:${HEADER_H}px`,
            'pointer-events:none',
            'z-index:2055',
            'image-rendering:pixelated'
        ].join(';');
        document.body.appendChild(c);
        state.canvas = c;
        state.ctx = c.getContext('2d');
        resizeCanvas();
        return c;
    }

    function resizeCanvas() {
        if (!state.canvas || !state.ctx) return;
        const w = window.innerWidth || document.documentElement.clientWidth || 1024;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        state.width = w;
        state.dpr = dpr;
        state.canvas.width = Math.round(w * dpr);
        state.canvas.height = Math.round(HEADER_H * dpr);
        state.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        state.ctx.imageSmoothingEnabled = false;
    }

    // Exact Y coordinate on the top surface of a container, following its top-left & top-right rounded corners
    function getSurfaceY(box, x) {
        if (box.rTL > 0 && x < box.rawLeft + box.rTL) {
            const dx = (box.rawLeft + box.rTL) - x;
            const drop = box.rTL - Math.sqrt(Math.max(0, box.rTL * box.rTL - dx * dx));
            return box.top + drop;
        }
        if (box.rTR > 0 && x > box.rawRight - box.rTR) {
            const dx = x - (box.rawRight - box.rTR);
            const drop = box.rTR - Math.sqrt(Math.max(0, box.rTR * box.rTR - dx * dx));
            return box.top + drop;
        }
        return box.top;
    }

    // Smooth pseudo-random height cap (2..5 cells = 4..10px) so drifts vary gently
    function getColumnMaxH(col, x, box) {
        const s = state.seed;
        const n =
            0.50 * Math.sin(col * 0.21 + s) +
            0.30 * Math.sin(col * 0.47 + s * 1.7) +
            0.20 * Math.sin(col * 0.89 + s * 2.3);
        // Normalize -1..1 -> 0..1, map to 2.2..4.8 cells (4px..10px)
        const base = 2.2 + ((n + 1) * 0.5) * 2.6;
        // Gently taper thickness along the steeper part of the rounded corner (never piling thick on the vertical side)
        let cornerTaper = 1;
        if (box.rTL > 0 && x < box.rawLeft + box.rTL) {
            const frac = ((box.rawLeft + box.rTL) - x) / box.rTL; // 0 (flat) -> 1 (vertical edge)
            cornerTaper = Math.max(0.28, 1 - frac * frac * 0.72);
        } else if (box.rTR > 0 && x > box.rawRight - box.rTR) {
            const frac = (x - (box.rawRight - box.rTR)) / box.rTR;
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

    function getActiveBoxes() {
        if (document.body.classList.contains('auth-view-active')) return [];
        const boxes = [];
        for (let i = 0; i < TARGET_IDS.length; i++) {
            const el = document.getElementById(TARGET_IDS[i]);
            if (!el || !isElementVisible(el)) continue;
            const rect = el.getBoundingClientRect();
            if (rect.width < 10 || rect.height < 10 || rect.top < -5 || rect.top > HEADER_H - 12) continue;
            const cs = window.getComputedStyle(el);
            const maxR = Math.min(rect.width * 0.5, rect.height * 0.5);
            const rTL = Math.min(maxR, parseFloat(cs.borderTopLeftRadius) || 0);
            const rTR = Math.min(maxR, parseFloat(cs.borderTopRightRadius) || 0);
            // Inset 1.5px from vertical side walls so snow hugs the rounded arc without sticking to the vertical edge
            boxes.push({
                id: TARGET_IDS[i],
                rawLeft: rect.left,
                rawRight: rect.right,
                left: rect.left + 1.5,
                right: rect.right - 1.5,
                top: rect.top,
                bottom: rect.bottom,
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

    function shedColumn(col, entry) {
        const x = col * CELL;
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
        state.cols.forEach((entry, col) => {
            if (entry.height > 0 || entry.seep > 0) shedColumn(col, entry);
        });
        state.cols.clear();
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

    function depositAt(col, box, depth = 0) {
        const x = col * CELL + CELL * 0.5;
        let entry = state.cols.get(col);
        const maxH = getColumnMaxH(col, x, box);
        const surfY = getSurfaceY(box, x);
        if (!entry) {
            entry = {
                height: 0,
                maxH,
                seep: 0,
                surfaceY: surfY,
                seepSeed: Math.random() * 100
            };
            state.cols.set(col, entry);
        } else {
            entry.maxH = maxH;
            entry.surfaceY = surfY;
        }

        if (entry.height < entry.maxH) {
            entry.height = Math.min(entry.maxH, entry.height + 1);
            // Gentle sandpile relaxation: slide excess 1 cell to lower supported neighbor
            if (depth < 4) {
                const leftBox = findBoxForX([box], (col - 1) * CELL);
                const rightBox = findBoxForX([box], (col + 1) * CELL);
                const leftH = state.cols.get(col - 1)?.height || 0;
                const rightH = state.cols.get(col + 1)?.height || 0;
                if (leftBox && entry.height - leftH >= 2) {
                    entry.height -= 1;
                    depositAt(col - 1, box, depth + 1);
                } else if (rightBox && entry.height - rightH >= 2) {
                    entry.height -= 1;
                    depositAt(col + 1, box, depth + 1);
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
        if (!ctx) return;

        const w = state.width;
        ctx.clearRect(0, 0, w, HEADER_H);

        const boxes = state.enabled ? getActiveBoxes() : [];
        const t = now * 0.001;
        state.windPhase += dt * 0.35;
        const globalWind = Math.sin(state.windPhase) * 6;

        // 1. Validate support under every accumulated snow column (REAL PHYSICS!)
        const toDelete = [];
        state.cols.forEach((entry, col) => {
            const x = col * CELL + CELL * 0.5;
            const box = findBoxForX(boxes, x);
            const surfY = box ? getSurfaceY(box, x) : -999;
            if (!box || Math.abs(surfY - entry.surfaceY) > 6) {
                // Support vanished (e.g., logo scrolled away or sidebar opened) -> shed into falling pixels!
                shedColumn(col, entry);
                toDelete.push(col);
            } else {
                entry.surfaceY = surfY;
                entry.maxH = getColumnMaxH(col, x, box);
                if (entry.height > entry.maxH) {
                    const excess = entry.height - entry.maxH;
                    entry.height = entry.maxH;
                    for (let k = 0; k < excess; k++) {
                        state.shedFlakes.push({
                            x: col * CELL,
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
        for (let i = 0; i < toDelete.length; i++) state.cols.delete(toDelete[i]);

        // 2. Spawn sparse falling flakes
        if (state.enabled && boxes.length > 0) {
            const maxFlakes = Math.max(10, Math.min(26, Math.floor(w / 62)));
            state.spawnAcc += dt;
            const spawnInterval = 0.21; // sparse & calm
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
                    const col = Math.floor(cx / CELL);
                    const surfY = getSurfaceY(box, cx);
                    const curH = (state.cols.get(col)?.height || 0) * CELL;
                    const landY = surfY - curH;
                    if (f.y + f.size >= landY && f.y <= surfY + 4) {
                        depositAt(col, box);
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
        state.cols.forEach((entry, col) => {
            const x = col * CELL;
            const hCells = Math.floor(entry.height);
            const topY = Math.round(entry.surfaceY);

            // Stacked pixel snow above top border
            for (let k = 0; k < hCells; k++) {
                const py = topY - (k + 1) * CELL;
                // Subtle vertical shading: slightly softer/grayer near base, crisper on top crust
                const isTop = k === hCells - 1;
                const a = isTop ? (dark ? 0.88 : 0.78) : (dark ? 0.72 : 0.62);
                ctx.fillStyle = `rgba(${isTop ? snowRGB : deepRGB},${a})`;
                ctx.fillRect(x, py, CELL, CELL);
            }

            // "Ngấm" (seep/frost creeping 1..6px inside the container's top glass border)
            if (entry.seep > 0.12) {
                const seepDepth = Math.min(3, Math.ceil(entry.seep * 3)); // 1..3 cells (2..6px)
                for (let d = 0; d < seepDepth; d++) {
                    // Sparse organic dither pattern so it looks like frosted soak rather than a solid bar
                    const hash = Math.sin(col * 12.9898 + d * 78.233 + entry.seepSeed) * 43758.5453;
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

        // Stop RAF cleanly once disabled and all shed/falling particles have faded out
        if (state.draining && state.flakes.length === 0 && state.shedFlakes.length === 0 && state.cols.size === 0) {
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

    function toggleSnow() {
        state.enabled = !state.enabled;
        try {
            if (state.enabled) localStorage.removeItem(STORAGE_KEY);
            else localStorage.setItem(STORAGE_KEY, '1');
        } catch (e) {}

        updateToggleButtonUI();

        if (state.enabled) {
            state.draining = false;
            startLoop();
        } else {
            // Shed piled snow realistically before pausing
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

        window.addEventListener('resize', () => {
            resizeCanvas();
            shedAllSnow();
        }, { passive: true });

        if (state.enabled) {
            startLoop();
        }
    }

    // Expose tiny helper on window.app for easy debugging/toggling
    if (window.app) {
        window.app.xmasSnow = { toggle: toggleSnow, isEnabled: () => state.enabled };
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
