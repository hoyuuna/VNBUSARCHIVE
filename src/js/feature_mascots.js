/**
 * ============================================================================
 * [FEATURE: VNBA PIXEL MASCOTS — FOOTER STRIP, EMPTY STATES & CELEBRATIONS]
 * ============================================================================
 * Linh vật pixel cặp đôi Spotter & bạn đồng hành (trung tính tối giản),
 * đồng bộ 100% Light/Dark Mode và tự động khoác đồ lễ hội nếu đang có sự kiện.
 * Gated behind Beta flag: app.beta.has('mascot_world')
 * ============================================================================
 */
(function () {
    'use strict';

    const FOOTER_CANVAS_ID = 'vnb-mascot-footer-canvas';
    const STYLE_ID = 'vnb-mascot-anim-style';
    const CELL = 2;

    function ensureMascotStyles() {
        if (document.getElementById(STYLE_ID)) return;
        const style = document.createElement('style');
        style.id = STYLE_ID;
        style.textContent = `
            @keyframes vnbMascotBob {
                0%, 100% { transform: translateY(0); }
                50%      { transform: translateY(-1px); }
            }
            @keyframes vnbMascotHop {
                0%, 60%, 100% { transform: translateY(0); }
                75%           { transform: translateY(-2.5px); }
                88%           { transform: translateY(0); }
            }
            @keyframes vnbMascotDot {
                0%, 100% { opacity: 0.2; transform: translateY(0); }
                40%      { opacity: 1; transform: translateY(-1.5px); }
            }
            @keyframes vnbMascotFlash {
                0%, 58%, 74%, 100% { opacity: 0; transform: scale(0.6); }
                64%                { opacity: 1; transform: scale(1.15); }
            }
            @keyframes vnbMascotHeart {
                0%   { opacity: 0; transform: translateY(2px); }
                25%  { opacity: 1; transform: translateY(0); }
                80%  { opacity: 0.9; transform: translateY(-2.5px); }
                100% { opacity: 0; transform: translateY(-4px); }
            }
            @keyframes vnbMascotTwinkle {
                0%, 100% { opacity: 0.25; }
                50%      { opacity: 1; }
            }
            .vnb-m-bob-a { animation: vnbMascotBob 1.4s steps(2, end) infinite; }
            .vnb-m-bob-b { animation: vnbMascotBob 1.4s steps(2, end) 0.35s infinite; }
            .vnb-m-hop   { animation: vnbMascotHop 1.8s ease-in-out infinite; }
            .vnb-m-dot-1 { animation: vnbMascotDot 1.5s ease-in-out 0s infinite; }
            .vnb-m-dot-2 { animation: vnbMascotDot 1.5s ease-in-out 0.25s infinite; }
            .vnb-m-dot-3 { animation: vnbMascotDot 1.5s ease-in-out 0.5s infinite; }
            .vnb-m-flash { transform-box: fill-box; transform-origin: center; animation: vnbMascotFlash 1.8s ease-out infinite; }
            .vnb-m-heart { animation: vnbMascotHeart 2.1s ease-out infinite; }
            .vnb-m-twk-1 { animation: vnbMascotTwinkle 1.4s steps(2, end) 0s infinite; }
            .vnb-m-twk-2 { animation: vnbMascotTwinkle 1.4s steps(2, end) 0.7s infinite; }
        `;
        document.head.appendChild(style);
    }

    function isEnabled() {
        return Boolean(window.app && window.app.beta && typeof window.app.beta.has === 'function' && window.app.beta.has('mascot_world'));
    }

    function isDark() {
        return document.documentElement.classList.contains('theme-dark');
    }

    function getPal(dark) {
        return dark
            ? {
                ink: '#fafafa',
                mid: '#a1a1aa',
                dim: '#52525b',
                win: '#09090b',
                scarf: '#ef4444',
                heart: '#f43f5e',
                light: '#fde047',
                flash: '#ffffff',
                signBg: '#27272a',
                signRim: '#71717a',
                road: '#27272a'
            }
            : {
                ink: '#18181b',
                mid: '#71717a',
                dim: '#a1a1aa',
                win: '#ffffff',
                scarf: '#dc2626',
                heart: '#e11d48',
                light: '#f59e0b',
                flash: '#facc15',
                signBg: '#f4f4f5',
                signRim: '#71717a',
                road: '#e4e4e7'
            };
    }

    /**
     * Crisp inline SVG of the 2 pixel mascots standing at a bus stop looking around
     * (used in Empty States — uses CSS currentColor + semantic tokens so Light/Dark flips automatically!)
     */
    function emptyStateSvg() {
        ensureMascotStyles();
        return `
            <svg viewBox="0 0 64 24" width="128" height="48" shape-rendering="crispEdges" aria-hidden="true" class="mx-auto mb-3 block select-none opacity-95 overflow-visible">
                <!-- Subtle ground line -->
                <rect x="4" y="22" width="56" height="1" fill="var(--border)"/>
                <!-- Hanoi Blue Side-Mounted "LỘ TRÌNH" Bus Stop Sign (right) -->
                <rect x="46" y="4" width="2" height="18" fill="#71717a"/>
                <rect x="46" y="4" width="1" height="18" fill="#a1a1aa"/>
                <!-- 2 Mounting Brackets -->
                <rect x="48" y="6" width="1" height="2" fill="#52525b"/>
                <rect x="48" y="12" width="1" height="2" fill="#52525b"/>
                <!-- Cobalt-Blue Rectangular Board -->
                <rect x="49" y="4" width="10" height="11" fill="#1e3a8a"/>
                <rect x="50" y="5" width="8" height="9" fill="#1d4ed8"/>
                <!-- "LỘ TRÌNH" White Header Bar -->
                <rect x="52" y="6" width="4" height="1" fill="#ffffff"/>
                <!-- 3 Route Rows (white circle dot + white route line) -->
                <rect x="51" y="8" width="1" height="1" fill="#ffffff"/>
                <rect x="53" y="8" width="4" height="1" fill="#dbeafe"/>
                <rect x="51" y="10" width="1" height="1" fill="#ffffff"/>
                <rect x="53" y="10" width="4" height="1" fill="#dbeafe"/>
                <rect x="51" y="12" width="1" height="1" fill="#ffffff"/>
                <rect x="53" y="12" width="3" height="1" fill="#dbeafe"/>
                <!-- NPC 1: Spotter (left, facing right, wearing chest camera) -->
                <g class="vnb-m-bob-a">
                    <rect x="17" y="10" width="3" height="1" fill="#ef4444"/>
                    <rect x="17" y="11" width="3" height="2" fill="var(--foreground)"/>
                    <rect x="19" y="11" width="1" height="1" fill="var(--background)"/>
                    <rect x="16" y="13" width="4" height="1" fill="#ef4444"/>
                    <rect x="17" y="14" width="3" height="5" fill="var(--muted-foreground)"/>
                    <rect x="18" y="15" width="2" height="2" fill="var(--foreground)"/>
                    <rect x="19" y="15" width="1" height="1" fill="var(--background)"/>
                    <rect x="17" y="19" width="1" height="3" fill="var(--muted-foreground)"/>
                    <rect x="19" y="19" width="1" height="3" fill="var(--muted-foreground)"/>
                </g>
                <!-- Tiny holding-hands pixel bridge -->
                <rect x="21" y="16" width="3" height="1" fill="var(--foreground)" class="vnb-m-bob-a"/>
                <!-- NPC 2: Partner (right, facing right toward empty stop) -->
                <g class="vnb-m-bob-b">
                    <rect x="25" y="10" width="3" height="1" fill="var(--muted-foreground)"/>
                    <rect x="25" y="11" width="3" height="2" fill="var(--foreground)"/>
                    <rect x="27" y="11" width="1" height="1" fill="var(--background)"/>
                    <rect x="24" y="13" width="4" height="1" fill="#ef4444"/>
                    <rect x="25" y="14" width="3" height="5" fill="var(--muted-foreground)"/>
                    <rect x="25" y="19" width="1" height="3" fill="var(--muted-foreground)"/>
                    <rect x="27" y="19" width="1" height="3" fill="var(--muted-foreground)"/>
                </g>
                <!-- Floating animated waiting dots -->
                <rect x="33" y="8" width="1" height="1" fill="var(--muted-foreground)" class="vnb-m-dot-1"/>
                <rect x="36" y="7" width="1" height="1" fill="var(--muted-foreground)" class="vnb-m-dot-2"/>
                <rect x="39" y="8" width="1" height="1" fill="var(--muted-foreground)" class="vnb-m-dot-3"/>
            </svg>
        `;
    }

    /**
     * Crisp inline SVG of the 2 pixel mascots celebrating (camera flash + waving + heart/star)
     * Used in Milestone Banner & Upload Success Toast.
     */
    function celebrateSvg(size = 'md') {
        ensureMascotStyles();
        const w = size === 'sm' ? 64 : 88;
        const h = size === 'sm' ? 28 : 38;
        return `
            <svg viewBox="0 0 44 20" width="${w}" height="${h}" shape-rendering="crispEdges" aria-hidden="true" class="shrink-0 block select-none overflow-visible">
                <!-- Sparkle star left -->
                <g class="vnb-m-twk-1">
                    <rect x="6" y="3" width="1" height="3" fill="#facc15"/>
                    <rect x="5" y="4" width="3" height="1" fill="#facc15"/>
                </g>
                <!-- NPC 1: Spotter snapping photo -->
                <g class="vnb-m-bob-a">
                    <rect x="13" y="7" width="3" height="1" fill="#ef4444"/>
                    <rect x="13" y="8" width="3" height="2" fill="var(--foreground)"/>
                    <rect x="15" y="8" width="1" height="1" fill="var(--background)"/>
                    <rect x="12" y="10" width="4" height="1" fill="#ef4444"/>
                    <rect x="13" y="11" width="3" height="4" fill="var(--muted-foreground)"/>
                    <rect x="16" y="11" width="2" height="2" fill="var(--foreground)"/>
                    <rect x="13" y="15" width="1" height="3" fill="var(--muted-foreground)"/>
                    <rect x="15" y="15" width="1" height="3" fill="var(--muted-foreground)"/>
                </g>
                <!-- Animated camera flash sparkle -->
                <g class="vnb-m-flash">
                    <rect x="19" y="10" width="1" height="1" fill="#fde047"/>
                    <rect x="18" y="11" width="3" height="1" fill="#facc15"/>
                    <rect x="19" y="12" width="1" height="1" fill="#fde047"/>
                </g>
                <!-- Floating tiny heart between them -->
                <g class="vnb-m-heart">
                    <rect x="21" y="4" width="1" height="1" fill="#f43f5e"/>
                    <rect x="23" y="4" width="1" height="1" fill="#f43f5e"/>
                    <rect x="21" y="5" width="3" height="1" fill="#f43f5e"/>
                    <rect x="22" y="6" width="1" height="1" fill="#f43f5e"/>
                </g>
                <!-- NPC 2: Partner hopping & waving -->
                <g class="vnb-m-hop">
                    <rect x="27" y="6" width="3" height="1" fill="var(--muted-foreground)"/>
                    <rect x="27" y="7" width="3" height="2" fill="var(--foreground)"/>
                    <rect x="27" y="7" width="1" height="1" fill="var(--background)"/>
                    <rect x="27" y="9" width="4" height="1" fill="#ef4444"/>
                    <rect x="27" y="10" width="3" height="4" fill="var(--muted-foreground)"/>
                    <rect x="26" y="8" width="1" height="2" fill="var(--foreground)"/>
                    <rect x="27" y="14" width="1" height="3" fill="var(--muted-foreground)"/>
                    <rect x="29" y="14" width="1" height="3" fill="var(--muted-foreground)"/>
                </g>
                <!-- Sparkle star right -->
                <g class="vnb-m-twk-2">
                    <rect x="36" y="4" width="1" height="3" fill="#facc15"/>
                    <rect x="35" y="5" width="3" height="1" fill="#facc15"/>
                </g>
            </svg>
        `;
    }

    function emptyStateHtml(title, sub = '') {
        if (!isEnabled()) {
            return `<div class="col-span-full text-center py-10 text-muted-foreground">${title}</div>`;
        }
        return `
            <div class="col-span-full flex flex-col items-center justify-center text-center py-10 px-4">
                ${emptyStateSvg()}
                <p class="text-sm font-semibold text-foreground">${title}</p>
                ${sub ? `<p class="text-xs text-muted-foreground mt-1">${sub}</p>` : ''}
            </div>
        `;
    }

    // =========================================================================
    // FOOTER PIXEL STRIP — Live lightweight Canvas (pauses when off-screen!)
    // =========================================================================
    const footerState = {
        rafId: 0,
        visible: false,
        lastTime: 0,
        observer: null,
        width: 0,
        height: 28,
        spotter: { x: 48, dir: 1, speed: 15, state: 'walk', timer: 3, hop: 0, cd: 2 },
        partner: { x: 34, dir: 1, speed: 16, state: 'walk', timer: 3, hop: 0, cd: 2 },
        bus: null,
        busCd: 2.5,
        lastLivery: null,
        flashes: [],
        hearts: []
    };

    function drawPx(ctx, x, y, col, w = 1, h = 1) {
        ctx.fillStyle = col;
        ctx.fillRect(Math.round(x), Math.round(y), w * CELL, h * CELL);
    }

    function drawMiniBus(ctx, bus, pal, t, dark) {
        const dir = bus.dir >= 0 ? 1 : -1;
        const bounce = bus.state === 'drive' ? (Math.floor(t * 14) % 2) : 0;
        const ox = Math.round(bus.x - 12);
        const by = Math.max(2, Math.round(footerState.height - 14 - bounce));

        const isEv = bus.livery === 'ev';
        const isCentral = bus.livery === 'central';
        const roofCol = isEv ? '#84cc16' : (isCentral ? '#eab308' : '#0ea5e9');
        const upperCol = isEv ? '#a3e635' : (isCentral ? '#f4f4f5' : '#0ea5e9');
        const lowerCol = isEv ? '#0f766e' : (isCentral ? '#eab308' : '#1d4ed8');
        const glassBg = dark ? '#09090b' : '#18181b';

        drawPx(ctx, ox + CELL, by, roofCol, 10, 1);
        drawPx(ctx, ox, by + CELL, glassBg, 12, 2);
        const rearCol = dir > 0 ? 0 : 11;
        drawPx(ctx, ox + rearCol * CELL, by + CELL, roofCol, 1, 2);
        drawPx(ctx, ox, by + 3 * CELL, upperCol, 12, 1);
        drawPx(ctx, ox, by + 4 * CELL, lowerCol, 12, 1);

        if (isCentral) {
            const blueStripe = '#0ea5e9';
            if (dir > 0) {
                drawPx(ctx, ox + 7 * CELL, by + 4 * CELL, blueStripe, 4, 1);
                drawPx(ctx, ox + 4 * CELL, by + 3 * CELL, blueStripe, 4, 1);
                drawPx(ctx, ox + 1 * CELL, by + 3 * CELL, blueStripe, 3, 1);
            } else {
                drawPx(ctx, ox + 1 * CELL, by + 4 * CELL, blueStripe, 4, 1);
                drawPx(ctx, ox + 4 * CELL, by + 3 * CELL, blueStripe, 4, 1);
                drawPx(ctx, ox + 8 * CELL, by + 3 * CELL, blueStripe, 3, 1);
            }
        } else {
            ctx.fillStyle = '#fafafa';
            ctx.fillRect(ox, by + 4 * CELL, 12 * CELL, 1);
        }

        const headCol = dir > 0 ? 11 : 0;
        drawPx(ctx, ox + headCol * CELL, by + 4 * CELL, pal.light, 1, 1);
        drawPx(ctx, ox + rearCol * CELL, by + 4 * CELL, pal.scarf, 1, 1);
        drawPx(ctx, ox + 2 * CELL, by + 5 * CELL, '#18181b', 2, 1);
        drawPx(ctx, ox + 8 * CELL, by + 5 * CELL, '#18181b', 2, 1);
    }

    function drawMiniNpc(ctx, npc, isSpotter, pal, t) {
        const dir = npc.dir >= 0 ? 1 : -1;
        const hop = npc.hop > 0 ? Math.round(Math.sin(npc.hop * Math.PI) * 3) : 0;
        const ox = Math.round(npc.x - 5);
        const topY = Math.max(2, footerState.height - 14 - hop);
        const stepFrame = npc.state === 'walk' ? (Math.floor(t * 7 + (isSpotter ? 0 : 2)) % 2) : 0;

        // Hat / Hair
        drawPx(ctx, ox + CELL, topY, isSpotter ? pal.scarf : pal.mid, 3, 1);
        // Head + eye
        drawPx(ctx, ox + CELL, topY + CELL, pal.ink, 3, 1);
        drawPx(ctx, ox + (dir > 0 ? 3 : 1) * CELL, topY + CELL, pal.win, 1, 1);
        // Matching couple scarf
        drawPx(ctx, ox + CELL, topY + 2 * CELL, pal.scarf, 3, 1);
        drawPx(ctx, ox + (dir > 0 ? 0 : 4) * CELL, topY + 2 * CELL, pal.scarf, 1, 1);
        // Torso
        drawPx(ctx, ox + CELL, topY + 3 * CELL, pal.mid, 3, 2);
        // Spotter chest camera
        if (isSpotter && npc.state !== 'snap') {
            ctx.fillStyle = '#18181b';
            ctx.fillRect(ox + 2 * CELL, topY + 3 * CELL + 1, 3, 2);
            ctx.fillStyle = '#e4e4e7';
            ctx.fillRect(ox + 2 * CELL + 1, topY + 3 * CELL + 1, 1, 1);
        }
        // Action arm
        const frontCol = dir > 0 ? 4 : 0;
        if (npc.state === 'snap') {
            drawPx(ctx, ox + frontCol * CELL, topY + 2 * CELL, pal.dim, 1, 2);
        } else if (npc.state === 'wave') {
            const up = Math.floor(t * 10) % 2 === 0;
            drawPx(ctx, ox + frontCol * CELL, topY + (up ? 1 : 2) * CELL, pal.ink, 1, 1);
        }
        // Legs
        if (stepFrame === 0) {
            drawPx(ctx, ox + CELL, topY + 5 * CELL, pal.dim, 1, 1);
            drawPx(ctx, ox + 3 * CELL, topY + 5 * CELL, pal.dim, 1, 1);
        } else {
            drawPx(ctx, ox + 2 * CELL, topY + 5 * CELL, pal.dim, 1, 1);
            drawPx(ctx, ox + (dir > 0 ? 4 : 0) * CELL, topY + 5 * CELL, pal.dim, 1, 1);
        }
    }

    function drawBusStopSign(ctx, x, pal) {
        const baseY = footerState.height - 2;
        const px = Math.round(x - 6);
        // Thick metallic grey pole on the left
        ctx.fillStyle = '#71717a';
        ctx.fillRect(px, baseY - 19, 3, 19);
        ctx.fillStyle = '#a1a1aa';
        ctx.fillRect(px, baseY - 19, 1, 19);
        // 2 side mounting brackets
        ctx.fillStyle = '#52525b';
        ctx.fillRect(px + 3, baseY - 17, 2, 2);
        ctx.fillRect(px + 3, baseY - 10, 2, 2);
        // Iconic Hanoi cobalt-blue rectangular "LỘ TRÌNH" board
        ctx.fillStyle = '#1e3a8a';
        ctx.fillRect(px + 5, baseY - 19, 12, 13);
        ctx.fillStyle = '#1d4ed8';
        ctx.fillRect(px + 6, baseY - 18, 10, 11);
        // White "LỘ TRÌNH" header + 3 route rows (white circle dot + itinerary line)
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(px + 8, baseY - 17, 6, 1);
        [baseY - 15, baseY - 12, baseY - 9].forEach((ry, idx) => {
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(px + 7, ry, 1, 1);
            ctx.fillStyle = '#dbeafe';
            ctx.fillRect(px + 9, ry, idx === 2 ? 5 : 6, 1);
        });
    }

    function stepFooter(now) {
        const canvas = document.getElementById(FOOTER_CANVAS_ID);
        if (!canvas || !footerState.visible || !isEnabled()) {
            footerState.rafId = 0;
            return;
        }
        const rect = canvas.getBoundingClientRect();
        const w = Math.max(120, Math.round(rect.width));
        const h = footerState.height;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        if (footerState.width !== w || canvas.width !== Math.round(w * dpr)) {
            footerState.width = w;
            canvas.width = Math.round(w * dpr);
            canvas.height = Math.round(h * dpr);
        }

        const dt = footerState.lastTime ? Math.min(0.05, (now - footerState.lastTime) / 1000) : 0.016;
        footerState.lastTime = now;
        const t = now / 1000;
        const dark = isDark();
        const pal = getPal(dark);

        const ctx = canvas.getContext('2d');
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, w, h);

        // Bus stop sign near right edge
        const stopX = w - 26;
        drawBusStopSign(ctx, stopX, pal);

        // Update & draw bus
        if (!footerState.bus) {
            footerState.busCd -= dt;
            if (footerState.busCd <= 0) {
                const dir = Math.random() < 0.5 ? 1 : -1;
                const liveries = ['hanoibus', 'central', 'ev'];
                const pool = footerState.lastLivery ? liveries.filter(l => l !== footerState.lastLivery) : liveries;
                const livery = pool[Math.floor(Math.random() * pool.length)];
                footerState.lastLivery = livery;
                footerState.bus = {
                    x: dir > 0 ? -16 : w + 16,
                    dir,
                    livery,
                    speed: 38 + Math.random() * 10,
                    state: 'drive',
                    stopTimer: 0,
                    hasStopped: false
                };
            }
        } else {
            const b = footerState.bus;
            if (b.state === 'stop') {
                b.stopTimer -= dt;
                if (b.stopTimer <= 0) b.state = 'drive';
            } else {
                b.x += b.dir * b.speed * dt;
                if (!b.hasStopped && Math.abs(b.x - (stopX - 18)) < 6) {
                    b.hasStopped = true;
                    b.state = 'stop';
                    b.stopTimer = 1.6;
                }
            }
            if (b.x < -28 || b.x > w + 28) {
                footerState.bus = null;
                footerState.busCd = 7 + Math.random() * 7;
            } else {
                drawMiniBus(ctx, b, pal, t, dark);
            }
        }

        // Update Spotter & Partner (couple strolling together!)
        const sp = footerState.spotter;
        const pa = footerState.partner;
        const minX = 16;
        const maxX = Math.max(minX + 20, stopX - 24);
        sp.x = Math.max(minX, Math.min(maxX, sp.x));
        pa.x = Math.max(minX, Math.min(maxX, pa.x));

        [sp, pa].forEach(n => {
            if (n.cd > 0) n.cd -= dt;
            if (n.hop > 0) n.hop = Math.max(0, n.hop - dt * 2.8);
            n.timer -= dt;
        });

        // Spotter spots the bus!
        if (footerState.bus && sp.cd <= 0 && sp.state !== 'snap') {
            const dxBus = footerState.bus.x - sp.x;
            if (Math.abs(dxBus) < 70 && Math.abs(dxBus) > 16) {
                sp.dir = dxBus >= 0 ? 1 : -1;
                sp.state = 'snap';
                sp.timer = 1.1;
                sp.cd = 6;
                footerState.flashes.push({ x: sp.x + sp.dir * 8, y: h - 10, life: 0, maxLife: 0.28 });
            }
        }

        // Spotter movement
        if (sp.state === 'walk') {
            sp.x += sp.dir * sp.speed * dt;
            if (sp.x <= minX) { sp.x = minX; sp.dir = 1; sp.state = 'idle'; sp.timer = 1.2; }
            else if (sp.x >= maxX) { sp.x = maxX; sp.dir = -1; sp.state = 'idle'; sp.timer = 1.2; }
            else if (sp.timer <= 0) { sp.state = 'idle'; sp.timer = 1.5 + Math.random() * 2; }
        } else if (sp.timer <= 0) {
            sp.state = 'walk';
            if (Math.random() < 0.35) sp.dir = -sp.dir;
            sp.timer = 2.5 + Math.random() * 3;
        }

        // Partner stays close & shares hearts!
        const dxToSp = sp.x - pa.x;
        const absDist = Math.abs(dxToSp);
        if (absDist > 15 && pa.state !== 'cuddle') {
            pa.dir = dxToSp >= 0 ? 1 : -1;
            pa.state = 'walk';
            pa.x += pa.dir * pa.speed * dt;
        } else if (absDist <= 14 && pa.cd <= 0 && sp.state !== 'snap') {
            pa.dir = dxToSp >= 0 ? 1 : -1;
            sp.dir = -pa.dir;
            pa.state = 'cuddle';
            sp.state = 'cuddle';
            pa.timer = 2.0;
            sp.timer = 2.0;
            pa.cd = 7 + Math.random() * 4;
            sp.cd = 7 + Math.random() * 4;
            pa.hop = 1;
            sp.hop = 1;
            footerState.hearts.push({
                x: (sp.x + pa.x) * 0.5,
                y: h - 16,
                vx: (Math.random() - 0.5) * 5,
                vy: -8 - Math.random() * 4,
                life: 0,
                maxLife: 1.5
            });
        } else if (pa.timer <= 0) {
            pa.state = 'idle';
            pa.timer = 1.2;
        }

        drawMiniNpc(ctx, sp, true, pal, t);
        drawMiniNpc(ctx, pa, false, pal, t);

        // Holding-hands bridge when close
        if (Math.abs(sp.x - pa.x) <= 15) {
            ctx.fillStyle = pal.ink;
            ctx.fillRect(Math.round((sp.x + pa.x) * 0.5 - 1), h - 7, 2, 1);
        }

        // Flashes
        for (let i = footerState.flashes.length - 1; i >= 0; i--) {
            const fl = footerState.flashes[i];
            fl.life += dt;
            if (fl.life >= fl.maxLife) { footerState.flashes.splice(i, 1); continue; }
            ctx.globalAlpha = Math.max(0, 1 - fl.life / fl.maxLife);
            drawPx(ctx, fl.x, fl.y, pal.flash, 1, 1);
            drawPx(ctx, fl.x - CELL, fl.y, pal.light, 1, 1);
            drawPx(ctx, fl.x + CELL, fl.y, pal.light, 1, 1);
            drawPx(ctx, fl.x, fl.y - CELL, pal.light, 1, 1);
            drawPx(ctx, fl.x, fl.y + CELL, pal.light, 1, 1);
            ctx.globalAlpha = 1;
        }

        // Hearts
        for (let i = footerState.hearts.length - 1; i >= 0; i--) {
            const hr = footerState.hearts[i];
            hr.life += dt;
            hr.x += hr.vx * dt;
            hr.y += hr.vy * dt;
            if (hr.life >= hr.maxLife || hr.y < -4) { footerState.hearts.splice(i, 1); continue; }
            ctx.globalAlpha = Math.max(0, 1 - hr.life / hr.maxLife);
            const hx = Math.round(hr.x - 2);
            const hy = Math.max(0, Math.round(hr.y));
            ctx.fillStyle = pal.heart;
            ctx.fillRect(hx, hy, 2, 1);
            ctx.fillRect(hx + 3, hy, 2, 1);
            ctx.fillRect(hx, hy + 1, 5, 1);
            ctx.fillRect(hx + 1, hy + 2, 3, 1);
            ctx.fillRect(hx + 2, hy + 3, 1, 1);
            ctx.globalAlpha = 1;
        }

        footerState.rafId = window.requestAnimationFrame(stepFooter);
    }

    function initFooterStrip() {
        const canvas = document.getElementById(FOOTER_CANVAS_ID);
        if (!canvas || footerState.observer) return;
        if ('IntersectionObserver' in window) {
            footerState.observer = new IntersectionObserver((entries) => {
                const entry = entries[0];
                footerState.visible = Boolean(entry && entry.isIntersecting);
                if (footerState.visible && isEnabled() && !footerState.rafId) {
                    footerState.lastTime = 0;
                    footerState.rafId = window.requestAnimationFrame(stepFooter);
                }
            }, { threshold: 0.05 });
            footerState.observer.observe(canvas);
        } else {
            footerState.visible = true;
            if (isEnabled() && !footerState.rafId) {
                footerState.rafId = window.requestAnimationFrame(stepFooter);
            }
        }
    }

    function ensureFooterRunning() {
        initFooterStrip();
        const canvas = document.getElementById(FOOTER_CANVAS_ID);
        if (!canvas || !isEnabled()) return;
        const rect = canvas.getBoundingClientRect();
        if (rect.width > 0 && rect.top < window.innerHeight + 120 && rect.bottom > -120) {
            footerState.visible = true;
        }
        if (footerState.visible && !footerState.rafId) {
            footerState.lastTime = 0;
            footerState.rafId = window.requestAnimationFrame(stepFooter);
        }
    }

    if (document.readyState === 'loading') {
        window.addEventListener('DOMContentLoaded', ensureFooterRunning);
    } else {
        ensureFooterRunning();
    }
    window.addEventListener('vnb-beta-updated', ensureFooterRunning);

    window.app = window.app || {};
    window.app.mascot = {
        isEnabled,
        emptyStateSvg,
        emptyStateHtml,
        celebrateSvg,
        initFooterStrip
    };
})();
