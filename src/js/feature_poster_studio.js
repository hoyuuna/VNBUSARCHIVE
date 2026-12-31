// ==========================================
// VNBA POSTER STUDIO (Manager-only · Beta)
// Route '26 Dark / Zinc Light Boarding Pass Poster & Mascot Pose Editor
// ==========================================
(function () {
    if (!window.app) window.app = {};

    const FORMATS = {
        '1:1':  { w: 1080, h: 1080, label: '1:1 Vuông' },
        '4:5':  { w: 1080, h: 1350, label: '4:5 Dọc' },
        '9:16': { w: 1080, h: 1920, label: '9:16 Story' },
        '16:9': { w: 1920, h: 1080, label: '16:9 Ngang' }
    };

    const POSES = [
        { id: 'idle',   label: 'Đứng' },
        { id: 'hold',   label: 'Nắm tay' },
        { id: 'wave',   label: 'Vẫy tay' },
        { id: 'cheer',  label: 'Ăn mừng' },
        { id: 'photo',  label: 'Chụp ảnh' },
        { id: 'search', label: 'Tìm kiếm' },
        { id: 'jump',   label: 'Nhảy vui' },
        { id: 'sit',    label: 'Ngồi nghỉ' }
    ];

    const HATS = [
        { id: 'none',     label: 'Không' },
        { id: 'beanie_r', label: 'Mũ len đỏ' },
        { id: 'beanie_g', label: 'Mũ len xám' },
        { id: 'party',    label: 'Mũ sinh nhật' },
        { id: 'nonla',    label: 'Nón lá' },
        { id: 'cap',      label: 'Lưỡi trai' },
        { id: 'witch',    label: 'Phù thủy' }
    ];

    const SCARVES = [
        { id: 'none',  label: 'Không', color: null },
        { id: 'red',   label: 'Đỏ',    color: '#ef4444' },
        { id: 'amber', label: 'Vàng',  color: '#f59e0b' },
        { id: 'blue',  label: 'Xanh',  color: '#3b82f6' },
        { id: 'green', label: 'Lá',    color: '#22c55e' },
        { id: 'pink',  label: 'Hồng',  color: '#ec4899' },
        { id: 'white', label: 'Trắng', color: '#f4f4f5' }
    ];

    const ITEMS = [
        { id: 'none',    label: 'Không' },
        { id: 'camera',  label: 'Máy ảnh' },
        { id: 'flag',    label: 'Cờ VN' },
        { id: 'lantern', label: 'Đèn lồng' },
        { id: 'flower',  label: 'Hoa hồng' },
        { id: 'lixi',    label: 'Bao lì xì' },
        { id: 'sign',    label: 'Biển báo' }
    ];

    const EMOTES = [
        { id: 'none',    label: 'Không' },
        { id: 'heart',   label: 'Tim đỏ' },
        { id: 'pink_h',  label: 'Tim hồng' },
        { id: 'star',    label: 'Ngôi sao' },
        { id: 'sparkle', label: 'Lấp lánh' },
        { id: 'ask',     label: 'Dấu ?' },
        { id: 'alert',   label: 'Dấu !' },
        { id: 'music',   label: 'Nốt nhạc' }
    ];

    const COATS = [
        { id: '#a1a1aa', label: 'Bạc' },
        { id: '#d4d4d8', label: 'Sáng' },
        { id: '#52525b', label: 'Xám đậm' },
        { id: '#ef4444', label: 'Đỏ' },
        { id: '#3b82f6', label: 'Xanh' },
        { id: '#16a34a', label: 'Xanh lá' },
        { id: '#eab308', label: 'Vàng' },
        { id: '#ec4899', label: 'Hồng' }
    ];

    const WEATHER = [
        { id: 'none',     label: 'Trống' },
        { id: 'snow',     label: 'Tuyết rơi' },
        { id: 'stars',    label: 'Sao đêm' },
        { id: 'firework', label: 'Pháo hoa' },
        { id: 'petals',   label: 'Hoa rơi' },
        { id: 'rain',     label: 'Mưa nhẹ' }
    ];

    const BUS_OPTIONS = [
        { id: 'none',     label: 'Ẩn xe' },
        { id: 'hanoibus', label: 'Miền Bắc' },
        { id: 'central',  label: 'Miền Trung' },
        { id: 'ev',       label: 'Miền Nam (EV)' }
    ];

    const PROPS = [
        { id: 'tree',     label: 'Cây thông' },
        { id: 'snowman',  label: 'Người tuyết' },
        { id: 'tet_tree', label: 'Cây mai/đào' },
        { id: 'cake',     label: 'Bánh sinh nhật' },
        { id: 'bus_stop', label: 'Trạm xe buýt' },
        { id: 'lamp',     label: 'Đèn đường' }
    ];

    function defaultState() {
        return {
            format: '1:1',
            theme: 'dark',
            boardingPass: true,
            showLogo: true,
            headerRight: '',
            title: 'Chúc Giáng sinh an lành',
            badge: '',
            body: 'VNBUSARCHIVE xin gửi lời cảm ơn chân thành đến cộng đồng đã luôn đồng hành. Chúc các bạn một mùa Giáng sinh an lành, ấm áp và tràn đầy niềm vui.',
            footerLeft: 'VNBUSARCHIVE Foundation',
            footerRight: 'vnba.io.vn',
            weather: 'snow',
            groundSnow: true,
            centerEmote: 'heart',
            bus: {
                livery: 'hanoibus',
                x: 65,
                dir: 'left',
                headlight: true,
                scale: 1
            },
            props: {
                tree:     { on: true,  x: 15 },
                snowman:  { on: true,  x: 87 },
                tet_tree: { on: false, x: 15 },
                cake:     { on: false, x: 50 },
                bus_stop: { on: false, x: 16 },
                lamp:     { on: false, x: 86 }
            },
            npc1: {
                on: true,
                name: 'Spotter',
                x: 34,
                yOffset: 0,
                dir: 'right',
                scale: 1,
                pose: 'hold',
                hat: 'beanie_r',
                scarf: 'red',
                item: 'camera',
                coat: '#a1a1aa',
                emote: 'none'
            },
            npc2: {
                on: true,
                name: 'Partner',
                x: 43,
                yOffset: 0,
                dir: 'left',
                scale: 1,
                pose: 'hold',
                hat: 'beanie_g',
                scarf: 'red',
                item: 'none',
                coat: '#d4d4d8',
                emote: 'none'
            }
        };
    }

    const PRESETS = {
        christmas: () => defaultState(),
        announcement: () => {
            const s = defaultState();
            s.title = 'Thông báo từ VNBUSARCHIVE';
            s.body = 'Hệ thống vừa cập nhật tính năng mới giúp việc tra cứu và lưu trữ dữ liệu xe buýt nhanh chóng, chính xác hơn.';
            s.weather = 'stars';
            s.groundSnow = false;
            s.centerEmote = 'sparkle';
            s.props.tree.on = false;
            s.props.snowman.on = false;
            s.props.bus_stop.on = true;
            s.props.lamp.on = true;
            s.npc1.pose = 'wave';
            s.npc1.hat = 'cap';
            s.npc1.scarf = 'none';
            s.npc1.item = 'camera';
            s.npc2.pose = 'cheer';
            s.npc2.hat = 'none';
            s.npc2.scarf = 'blue';
            s.npc2.item = 'sign';
            s.bus.livery = 'ev';
            return s;
        },
        tet: () => {
            const s = defaultState();
            s.title = 'Chúc mừng năm mới';
            s.body = 'VNBUSARCHIVE kính chúc các bạn và gia đình một năm mới an khang, thịnh vượng và thật nhiều chuyến đi bình an.';
            s.weather = 'firework';
            s.groundSnow = false;
            s.centerEmote = 'heart';
            s.props.tree.on = false;
            s.props.snowman.on = false;
            s.props.tet_tree.on = true;
            s.npc1.pose = 'cheer';
            s.npc1.hat = 'nonla';
            s.npc1.scarf = 'amber';
            s.npc1.coat = '#ef4444';
            s.npc1.item = 'lixi';
            s.npc2.pose = 'wave';
            s.npc2.hat = 'none';
            s.npc2.scarf = 'amber';
            s.npc2.coat = '#eab308';
            s.npc2.item = 'flower';
            s.bus.livery = 'central';
            return s;
        },
        birthday: () => {
            const s = defaultState();
            s.title = 'Mừng sinh nhật VNBUSARCHIVE';
            s.body = 'Cảm ơn tất cả các thành viên đã cùng nhau xây dựng kho tư liệu giao thông công cộng Việt Nam suốt thời gian qua.';
            s.weather = 'firework';
            s.groundSnow = false;
            s.centerEmote = 'star';
            s.props.tree.on = false;
            s.props.snowman.on = false;
            s.props.cake.on = true;
            s.props.cake.x = 40;
            s.npc1.x = 28;
            s.npc1.pose = 'jump';
            s.npc1.hat = 'party';
            s.npc1.scarf = 'blue';
            s.npc1.item = 'camera';
            s.npc2.x = 52;
            s.npc2.pose = 'cheer';
            s.npc2.hat = 'party';
            s.npc2.scarf = 'pink';
            s.npc2.item = 'none';
            s.bus.x = 76;
            s.bus.livery = 'hanoibus';
            return s;
        },
        maintenance: () => {
            const s = defaultState();
            s.title = 'Thông báo bảo trì hệ thống';
            s.body = 'VNBUSARCHIVE đang tiến hành nâng cấp máy chủ để cải thiện tốc độ tải ảnh. Hệ thống sẽ hoạt động trở lại trong ít phút.';
            s.weather = 'none';
            s.groundSnow = false;
            s.centerEmote = 'none';
            s.props.tree.on = false;
            s.props.snowman.on = false;
            s.props.bus_stop.on = true;
            s.props.bus_stop.x = 18;
            s.npc1.x = 36;
            s.npc1.pose = 'search';
            s.npc1.hat = 'cap';
            s.npc1.scarf = 'none';
            s.npc1.item = 'camera';
            s.npc1.emote = 'ask';
            s.npc2.x = 50;
            s.npc2.pose = 'sit';
            s.npc2.hat = 'beanie_g';
            s.npc2.scarf = 'none';
            s.npc2.item = 'sign';
            s.npc2.emote = 'alert';
            s.bus.x = 76;
            s.bus.livery = 'hanoibus';
            s.bus.headlight = false;
            return s;
        }
    };

    const studio = {
        state: defaultState(),
        activeTab: 'content', // 'content' | 'npc1' | 'npc2' | 'scene'
        _logos: { dark: null, light: null },
        _mounted: false,

        _loadLogo(theme) {
            if (this._logos[theme]) return Promise.resolve(this._logos[theme]);
            return new Promise((resolve) => {
                const img = new Image();
                img.crossOrigin = 'anonymous';
                img.onload = () => { this._logos[theme] = img; resolve(img); };
                img.onerror = () => resolve(null);
                img.src = theme === 'dark' ? '/media/combination-b.png' : '/media/combination-w.png';
            });
        },

        async mount() {
            const root = document.getElementById('poster-studio-root');
            if (!root) return;

            if (app.role !== 'manager') {
                root.innerHTML = `
                    <div class="max-w-md mx-auto my-16 p-6 bg-card border border-border rounded-xl text-center">
                        <i class="fa-solid fa-lock text-2xl text-muted-foreground mb-3"></i>
                        <h2 class="text-base font-bold text-foreground mb-1">Khu vực chỉ dành cho Quản lý</h2>
                        <p class="text-xs text-muted-foreground mb-4">Bạn không có quyền truy cập VNBA Poster Studio.</p>
                        <button type="button" onclick="app.utils.navigate('/')" class="px-4 py-2 rounded-md bg-black text-white text-xs font-bold">Về trang chủ</button>
                    </div>
                `;
                return;
            }

            if (!this._mounted) {
                this._renderShell(root);
                this._mounted = true;
            }
            this._renderControls();
            await Promise.all([this._loadLogo('dark'), this._loadLogo('light')]);
            if (document.fonts && document.fonts.ready) {
                try { await document.fonts.ready; } catch (_) {}
            }
            this.render();
        },

        _renderShell(root) {
            root.innerHTML = `
                <div class="flex flex-col lg:flex-row gap-5 items-start">
                    <!-- Left: Sticky Live Canvas Preview & Export Bar -->
                    <div class="w-full lg:w-[460px] xl:w-[520px] shrink-0 lg:sticky lg:top-6 flex flex-col gap-3">
                        <div class="bg-card border border-border rounded-xl p-3 shadow-sm">
                            <div class="flex items-center justify-between gap-2 mb-2.5">
                                <div class="flex items-center gap-2 min-w-0">
                                    <i class="fa-solid fa-wand-magic-sparkles text-muted-foreground text-sm"></i>
                                    <span class="text-sm font-extrabold text-foreground truncate">VNBA Poster Studio</span>
                                </div>
                                <span id="ps-dim-badge" class="font-mono text-[11px] font-bold text-muted-foreground bg-muted px-2 py-0.5 rounded">1080×1080</span>
                            </div>
                            <div class="w-full rounded-lg overflow-hidden border border-border bg-muted flex items-center justify-center">
                                <canvas id="ps-canvas" width="1080" height="1080" class="block w-full h-auto max-h-[68vh] object-contain" style="image-rendering:pixelated;"></canvas>
                            </div>
                            <div class="grid grid-cols-2 gap-1 mt-3">
                                <button type="button" onclick="app.posterStudio.downloadPoster()" class="py-2.5 px-3 rounded-md bg-black text-white text-xs font-bold flex items-center justify-center gap-1.5">
                                    <i class="fa-solid fa-download"></i> Tải Poster PNG
                                </button>
                                <button type="button" id="ps-copy-btn" onclick="app.posterStudio.copyPoster(this)" class="py-2.5 px-3 rounded-md bg-card border border-border text-foreground hover:bg-accent text-xs font-bold flex items-center justify-center gap-1.5">
                                    <i class="fa-regular fa-copy"></i> Sao chép ảnh
                                </button>
                            </div>
                        </div>

                        <div class="bg-card border border-border rounded-xl p-3 shadow-sm">
                            <div class="text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-2">Xuất riêng Sprite PNG trong suốt (đúng pose đang chỉnh)</div>
                            <div class="flex flex-wrap gap-1">
                                <button type="button" onclick="app.posterStudio.exportSprite('npc1')" class="px-2.5 py-1.5 rounded-md bg-card border border-border text-foreground hover:bg-accent text-[11px] font-bold">Linh vật 1</button>
                                <button type="button" onclick="app.posterStudio.exportSprite('npc2')" class="px-2.5 py-1.5 rounded-md bg-card border border-border text-foreground hover:bg-accent text-[11px] font-bold">Linh vật 2</button>
                                <button type="button" onclick="app.posterStudio.exportSprite('couple')" class="px-2.5 py-1.5 rounded-md bg-card border border-border text-foreground hover:bg-accent text-[11px] font-bold">Cả 2 linh vật</button>
                                <button type="button" onclick="app.posterStudio.exportSprite('bus')" class="px-2.5 py-1.5 rounded-md bg-card border border-border text-foreground hover:bg-accent text-[11px] font-bold">Xe buýt</button>
                            </div>
                        </div>
                    </div>

                    <!-- Right: Full Customization Studio Controls -->
                    <div class="flex-1 min-w-0 w-full flex flex-col gap-3">
                        <!-- Quick Templates -->
                        <div class="bg-card border border-border rounded-xl p-3.5 shadow-sm">
                            <div class="text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-2">Mẫu nhanh (Preset)</div>
                            <div class="flex flex-wrap gap-1">
                                <button type="button" onclick="app.posterStudio.applyPreset('christmas')" class="px-3 py-1.5 rounded-md bg-card border border-border text-foreground hover:bg-accent text-xs font-bold">Giáng sinh</button>
                                <button type="button" onclick="app.posterStudio.applyPreset('announcement')" class="px-3 py-1.5 rounded-md bg-card border border-border text-foreground hover:bg-accent text-xs font-bold">Thông báo</button>
                                <button type="button" onclick="app.posterStudio.applyPreset('tet')" class="px-3 py-1.5 rounded-md bg-card border border-border text-foreground hover:bg-accent text-xs font-bold">Tết Nguyên Đán</button>
                                <button type="button" onclick="app.posterStudio.applyPreset('birthday')" class="px-3 py-1.5 rounded-md bg-card border border-border text-foreground hover:bg-accent text-xs font-bold">Sinh nhật VNBA</button>
                                <button type="button" onclick="app.posterStudio.applyPreset('maintenance')" class="px-3 py-1.5 rounded-md bg-card border border-border text-foreground hover:bg-accent text-xs font-bold">Bảo trì</button>
                            </div>
                        </div>

                        <!-- Editor Section Tabs -->
                        <div class="flex flex-wrap gap-1" id="ps-tabs">
                            <button type="button" data-pstab="content" onclick="app.posterStudio.setTab('content')" class="px-3.5 py-2 rounded-md text-xs font-bold">Khung & Chữ</button>
                            <button type="button" data-pstab="npc1" onclick="app.posterStudio.setTab('npc1')" class="px-3.5 py-2 rounded-md text-xs font-bold">Linh vật 1 (Spotter)</button>
                            <button type="button" data-pstab="npc2" onclick="app.posterStudio.setTab('npc2')" class="px-3.5 py-2 rounded-md text-xs font-bold">Linh vật 2 (Partner)</button>
                            <button type="button" data-pstab="scene" onclick="app.posterStudio.setTab('scene')" class="px-3.5 py-2 rounded-md text-xs font-bold">Xe buýt & Bối cảnh</button>
                        </div>

                        <!-- Dynamic Tab Body -->
                        <div id="ps-controls" class="bg-card border border-border rounded-xl p-4 shadow-sm flex flex-col gap-4"></div>
                    </div>
                </div>
            `;
        },

        setTab(tab) {
            this.activeTab = tab;
            this._renderControls();
        },

        applyPreset(key) {
            if (!PRESETS[key]) return;
            this.state = PRESETS[key]();
            this._renderControls();
            this.render();
        },

        setField(path, val) {
            const parts = path.split('.');
            let obj = this.state;
            for (let i = 0; i < parts.length - 1; i++) obj = obj[parts[i]];
            obj[parts[parts.length - 1]] = val;
            this.render();
        },

        setChoice(path, val) {
            this.setField(path, val);
            this._renderControls();
        },

        _chipBtn(label, active, onclickStr) {
            const cls = active
                ? 'px-2.5 py-1.5 rounded-md bg-black text-white text-xs font-bold'
                : 'px-2.5 py-1.5 rounded-md bg-card border border-border text-foreground hover:bg-accent text-xs font-semibold';
            return `<button type="button" onclick="${onclickStr}" class="${cls}">${label}</button>`;
        },

        _renderNpcControls(key) {
            const npc = this.state[key];
            const esc = (v) => (app.utils && app.utils.escapeHtml ? app.utils.escapeHtml(String(v)) : String(v));
            return `
                <div class="flex items-center justify-between gap-2 pb-3 border-b border-border">
                    <div>
                        <div class="text-sm font-bold text-foreground">${esc(npc.name)}</div>
                        <div class="text-xs text-muted-foreground">Tùy chỉnh vị trí, tư thế, phụ kiện và biểu cảm</div>
                    </div>
                    <div class="flex gap-1">
                        ${this._chipBtn('Hiện', npc.on, `app.posterStudio.setChoice('${key}.on', true)`)}
                        ${this._chipBtn('Ẩn', !npc.on, `app.posterStudio.setChoice('${key}.on', false)`)}
                    </div>
                </div>

                <div class="${npc.on ? '' : 'opacity-40 pointer-events-none'} flex flex-col gap-4">
                    <div>
                        <label class="block text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-1.5">Tư thế (Pose)</label>
                        <div class="flex flex-wrap gap-1">
                            ${POSES.map(p => this._chipBtn(p.label, npc.pose === p.id, `app.posterStudio.setChoice('${key}.pose', '${p.id}')`)).join('')}
                        </div>
                    </div>

                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                            <div class="flex justify-between text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-1">
                                <span>Vị trí ngang (X)</span><span class="font-mono text-foreground" id="ps-val-${key}-x">${npc.x}%</span>
                            </div>
                            <input type="range" min="8" max="92" value="${npc.x}" class="vnbus-slider w-full"
                                oninput="document.getElementById('ps-val-${key}-x').textContent=this.value+'%'; app.posterStudio.setField('${key}.x', Number(this.value))">
                        </div>
                        <div>
                            <div class="flex justify-between text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-1">
                                <span>Độ cao nhảy (Y)</span><span class="font-mono text-foreground" id="ps-val-${key}-y">${npc.yOffset}</span>
                            </div>
                            <input type="range" min="0" max="60" value="${npc.yOffset}" class="vnbus-slider w-full"
                                oninput="document.getElementById('ps-val-${key}-y').textContent=this.value; app.posterStudio.setField('${key}.yOffset', Number(this.value))">
                        </div>
                    </div>

                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                            <label class="block text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-1.5">Hướng mặt</label>
                            <div class="flex gap-1">
                                ${this._chipBtn('Nhìn trái', npc.dir === 'left', `app.posterStudio.setChoice('${key}.dir', 'left')`)}
                                ${this._chipBtn('Nhìn phải', npc.dir === 'right', `app.posterStudio.setChoice('${key}.dir', 'right')`)}
                            </div>
                        </div>
                        <div>
                            <div class="flex justify-between text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-1">
                                <span>Kích thước</span><span class="font-mono text-foreground" id="ps-val-${key}-s">${Math.round(npc.scale * 100)}%</span>
                            </div>
                            <input type="range" min="70" max="150" value="${Math.round(npc.scale * 100)}" class="vnbus-slider w-full"
                                oninput="document.getElementById('ps-val-${key}-s').textContent=this.value+'%'; app.posterStudio.setField('${key}.scale', Number(this.value)/100)">
                        </div>
                    </div>

                    <div>
                        <label class="block text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-1.5">Mũ / Tóc</label>
                        <div class="flex flex-wrap gap-1">
                            ${HATS.map(h => this._chipBtn(h.label, npc.hat === h.id, `app.posterStudio.setChoice('${key}.hat', '${h.id}')`)).join('')}
                        </div>
                    </div>

                    <div>
                        <label class="block text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-1.5">Khăn quàng cổ</label>
                        <div class="flex flex-wrap gap-1">
                            ${SCARVES.map(sc => this._chipBtn(sc.label, npc.scarf === sc.id, `app.posterStudio.setChoice('${key}.scarf', '${sc.id}')`)).join('')}
                        </div>
                    </div>

                    <div>
                        <label class="block text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-1.5">Đồ cầm tay / Đeo ngực</label>
                        <div class="flex flex-wrap gap-1">
                            ${ITEMS.map(it => this._chipBtn(it.label, npc.item === it.id, `app.posterStudio.setChoice('${key}.item', '${it.id}')`)).join('')}
                        </div>
                    </div>

                    <div>
                        <label class="block text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-1.5">Màu áo khoác</label>
                        <div class="flex flex-wrap gap-1">
                            ${COATS.map(c => this._chipBtn(`<span class="inline-block w-2.5 h-2.5 rounded-full mr-1 align-middle border border-border" style="background:${c.id}"></span>${c.label}`, npc.coat === c.id, `app.posterStudio.setChoice('${key}.coat', '${c.id}')`)).join('')}
                        </div>
                    </div>

                    <div>
                        <label class="block text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-1.5">Biểu cảm trên đầu</label>
                        <div class="flex flex-wrap gap-1">
                            ${EMOTES.map(e => this._chipBtn(e.label, npc.emote === e.id, `app.posterStudio.setChoice('${key}.emote', '${e.id}')`)).join('')}
                        </div>
                    </div>
                </div>
            `;
        },

        _renderControls() {
            const tabs = document.querySelectorAll('#ps-tabs button');
            tabs.forEach(btn => {
                const isAct = btn.dataset.pstab === this.activeTab;
                btn.className = isAct
                    ? 'px-3.5 py-2 rounded-md bg-black text-white text-xs font-bold shadow-sm'
                    : 'px-3.5 py-2 rounded-md bg-card border border-border text-foreground hover:bg-accent text-xs font-bold';
            });

            const host = document.getElementById('ps-controls');
            if (!host) return;
            const s = this.state;
            const esc = (v) => (app.utils && app.utils.escapeHtml ? app.utils.escapeHtml(String(v || '')) : String(v || ''));

            if (this.activeTab === 'content') {
                host.innerHTML = `
                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                            <label class="block text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-1.5">Tỉ lệ khung hình</label>
                            <div class="flex flex-wrap gap-1">
                                ${Object.entries(FORMATS).map(([k, f]) => this._chipBtn(f.label, s.format === k, `app.posterStudio.setChoice('format', '${k}')`)).join('')}
                            </div>
                        </div>
                        <div>
                            <label class="block text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-1.5">Giao diện Poster</label>
                            <div class="flex flex-wrap gap-1">
                                ${this._chipBtn("Route '26 Dark", s.theme === 'dark', `app.posterStudio.setChoice('theme', 'dark')`)}
                                ${this._chipBtn('Zinc Light', s.theme === 'light', `app.posterStudio.setChoice('theme', 'light')`)}
                            </div>
                        </div>
                    </div>

                    <div class="flex flex-wrap gap-3 pt-1">
                        <label class="inline-flex items-center gap-2 text-xs font-semibold text-foreground cursor-pointer">
                            <input type="checkbox" ${s.boardingPass ? 'checked' : ''} onchange="app.posterStudio.setField('boardingPass', this.checked)">
                            Viền thẻ Boarding Pass & vết xé vé
                        </label>
                        <label class="inline-flex items-center gap-2 text-xs font-semibold text-foreground cursor-pointer">
                            <input type="checkbox" ${s.showLogo ? 'checked' : ''} onchange="app.posterStudio.setField('showLogo', this.checked)">
                            Hiện logo VNBUSARCHIVE
                        </label>
                    </div>

                    <div>
                        <label class="block text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-1">Tiêu đề chính</label>
                        <input type="text" value="${esc(s.title)}" oninput="app.posterStudio.setField('title', this.value)"
                            placeholder="Ví dụ: Chúc Giáng sinh an lành"
                            class="w-full px-3 py-2 rounded-md bg-card border border-border text-sm text-foreground">
                    </div>

                    <div>
                        <label class="block text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-1">Nội dung lời chúc / thông báo (để trống để ẩn khung)</label>
                        <textarea rows="3" oninput="app.posterStudio.setField('body', this.value)"
                            placeholder="Nhập nội dung thông báo..."
                            class="w-full px-3 py-2 rounded-md bg-card border border-border text-sm text-foreground resize-y">${esc(s.body)}</textarea>
                    </div>

                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                            <label class="block text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-1">Góc phải Header (tùy chọn)</label>
                            <input type="text" value="${esc(s.headerRight)}" oninput="app.posterStudio.setField('headerRight', this.value)"
                                placeholder="Để trống nếu không cần"
                                class="w-full px-3 py-2 rounded-md bg-card border border-border text-xs text-foreground">
                        </div>
                        <div>
                            <label class="block text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-1">Nhãn phụ dưới tiêu đề (tùy chọn)</label>
                            <input type="text" value="${esc(s.badge)}" oninput="app.posterStudio.setField('badge', this.value)"
                                placeholder="Để trống nếu không cần"
                                class="w-full px-3 py-2 rounded-md bg-card border border-border text-xs text-foreground">
                        </div>
                    </div>

                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                            <label class="block text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-1">Chân trang trái</label>
                            <input type="text" value="${esc(s.footerLeft)}" oninput="app.posterStudio.setField('footerLeft', this.value)"
                                class="w-full px-3 py-2 rounded-md bg-card border border-border text-xs text-foreground">
                        </div>
                        <div>
                            <label class="block text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-1">Chân trang phải</label>
                            <input type="text" value="${esc(s.footerRight)}" oninput="app.posterStudio.setField('footerRight', this.value)"
                                class="w-full px-3 py-2 rounded-md bg-card border border-border text-xs font-mono text-foreground">
                        </div>
                    </div>
                `;
            } else if (this.activeTab === 'npc1') {
                host.innerHTML = this._renderNpcControls('npc1');
            } else if (this.activeTab === 'npc2') {
                host.innerHTML = this._renderNpcControls('npc2');
            } else if (this.activeTab === 'scene') {
                host.innerHTML = `
                    <div>
                        <label class="block text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-1.5">Xe buýt trên poster</label>
                        <div class="flex flex-wrap gap-1 mb-2.5">
                            ${BUS_OPTIONS.map(b => this._chipBtn(b.label, s.bus.livery === b.id, `app.posterStudio.setChoice('bus.livery', '${b.id}')`)).join('')}
                        </div>
                        <div class="${s.bus.livery === 'none' ? 'opacity-40 pointer-events-none' : ''} grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                                <div class="flex justify-between text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-1">
                                    <span>Vị trí xe (X)</span><span class="font-mono text-foreground" id="ps-val-bus-x">${s.bus.x}%</span>
                                </div>
                                <input type="range" min="12" max="88" value="${s.bus.x}" class="vnbus-slider w-full"
                                    oninput="document.getElementById('ps-val-bus-x').textContent=this.value+'%'; app.posterStudio.setField('bus.x', Number(this.value))">
                            </div>
                            <div class="flex items-end gap-2">
                                ${this._chipBtn('Chạy trái', s.bus.dir === 'left', `app.posterStudio.setChoice('bus.dir', 'left')`)}
                                ${this._chipBtn('Chạy phải', s.bus.dir === 'right', `app.posterStudio.setChoice('bus.dir', 'right')`)}
                                ${this._chipBtn('Đèn pha', s.bus.headlight, `app.posterStudio.setChoice('bus.headlight', ${!s.bus.headlight})`)}
                            </div>
                        </div>
                    </div>

                    <div class="pt-3 border-t border-border">
                        <label class="block text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-1.5">Biểu cảm chung giữa 2 linh vật</label>
                        <div class="flex flex-wrap gap-1">
                            ${EMOTES.map(e => this._chipBtn(e.label, s.centerEmote === e.id, `app.posterStudio.setChoice('centerEmote', '${e.id}')`)).join('')}
                        </div>
                    </div>

                    <div class="pt-3 border-t border-border">
                        <label class="block text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-1.5">Bầu trời & Thời tiết</label>
                        <div class="flex flex-wrap gap-1 mb-2">
                            ${WEATHER.map(w => this._chipBtn(w.label, s.weather === w.id, `app.posterStudio.setChoice('weather', '${w.id}')`)).join('')}
                        </div>
                        <label class="inline-flex items-center gap-2 text-xs font-semibold text-foreground cursor-pointer">
                            <input type="checkbox" ${s.groundSnow ? 'checked' : ''} onchange="app.posterStudio.setField('groundSnow', this.checked)">
                            Phủ tuyết trên mặt đường
                        </label>
                    </div>

                    <div class="pt-3 border-t border-border">
                        <label class="block text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-2">Đạo cụ bối cảnh (Bật/tắt & Kéo vị trí X)</label>
                        <div class="flex flex-col gap-2.5">
                            ${PROPS.map(pr => {
                                const st = s.props[pr.id];
                                return `
                                    <div class="flex items-center gap-3">
                                        <button type="button" onclick="app.posterStudio.setChoice('props.${pr.id}.on', ${!st.on})"
                                            class="w-32 shrink-0 py-1.5 px-2.5 rounded-md text-xs font-bold ${st.on ? 'bg-black text-white' : 'bg-card border border-border text-muted-foreground hover:bg-accent'}">
                                            ${pr.label}
                                        </button>
                                        <input type="range" min="6" max="94" value="${st.x}" ${st.on ? '' : 'disabled'}
                                            class="vnbus-slider flex-1 ${st.on ? '' : 'opacity-30'}"
                                            oninput="app.posterStudio.setField('props.${pr.id}.x', Number(this.value))">
                                    </div>
                                `;
                            }).join('')}
                        </div>
                    </div>
                `;
            }
        },

        // ==========================================
        // PIXEL ART DRAWING ENGINE
        // ==========================================
        _roundRect(ctx, x, y, w, h, r) {
            ctx.beginPath();
            ctx.moveTo(x + r, y);
            ctx.arcTo(x + w, y, x + w, y + h, r);
            ctx.arcTo(x + w, y + h, x, y + h, r);
            ctx.arcTo(x, y + h, x, y, r);
            ctx.arcTo(x, y, x + w, y, r);
            ctx.closePath();
        },

        _px(ctx, ox, oy, u, gx, gy, gw, gh, color) {
            ctx.fillStyle = color;
            ctx.fillRect(Math.round(ox + gx * u), Math.round(oy + gy * u), Math.round(gw * u), Math.round(gh * u));
        },

        _drawEmote(ctx, cx, bottomY, u, emoteId, isDark) {
            if (!emoteId || emoteId === 'none') return;
            const ox = cx - 2.5 * u;
            const oy = bottomY - 4.5 * u;
            if (emoteId === 'heart' || emoteId === 'pink_h') {
                const col = emoteId === 'heart' ? '#f43f5e' : '#f472b6';
                this._px(ctx, ox, oy, u, 1, 0, 1, 1, col);
                this._px(ctx, ox, oy, u, 3, 0, 1, 1, col);
                this._px(ctx, ox, oy, u, 0, 1, 5, 1, col);
                this._px(ctx, ox, oy, u, 1, 2, 3, 1, col);
                this._px(ctx, ox, oy, u, 2, 3, 1, 1, col);
            } else if (emoteId === 'star') {
                this._px(ctx, ox, oy, u, 2, 0, 1, 4, '#facc15');
                this._px(ctx, ox, oy, u, 0.5, 1.5, 4, 1, '#facc15');
                this._px(ctx, ox, oy, u, 1.2, 0.8, 2.6, 2.4, '#fde047');
            } else if (emoteId === 'sparkle') {
                this._px(ctx, ox, oy, u, 2, 0, 1, 4, '#fafafa');
                this._px(ctx, ox, oy, u, 0, 1.5, 5, 1, '#fafafa');
                this._px(ctx, ox, oy, u, 1.5, 1, 2, 2, '#facc15');
            } else if (emoteId === 'ask') {
                const col = isDark ? '#fafafa' : '#18181b';
                this._px(ctx, ox, oy, u, 1, 0, 3, 0.8, col);
                this._px(ctx, ox, oy, u, 3.2, 0.8, 0.8, 1.1, col);
                this._px(ctx, ox, oy, u, 2, 1.6, 1.6, 0.8, col);
                this._px(ctx, ox, oy, u, 2, 2.2, 0.8, 0.8, col);
                this._px(ctx, ox, oy, u, 2, 3.5, 0.8, 0.8, col);
            } else if (emoteId === 'alert') {
                this._px(ctx, ox, oy, u, 2, 0, 1, 2.6, '#f59e0b');
                this._px(ctx, ox, oy, u, 2, 3.3, 1, 0.9, '#f59e0b');
            } else if (emoteId === 'music') {
                const col = '#38bdf8';
                this._px(ctx, ox, oy, u, 1.5, 0.5, 2.8, 0.7, col);
                this._px(ctx, ox, oy, u, 1.5, 1.2, 0.7, 2.4, col);
                this._px(ctx, ox, oy, u, 3.6, 1.2, 0.7, 2, col);
                this._px(ctx, ox, oy, u, 0.8, 3, 1.4, 1, col);
                this._px(ctx, ox, oy, u, 2.9, 2.6, 1.4, 1, col);
            }
        },

        // Draw single customizable Mascot NPC (centered horizontally at cx, standing on groundY)
        // Grid size: width ~7u (x: -3.5..+3.5), height ~8u (y: 0..8)
        _drawNpc(ctx, cx, groundY, u, cfg, isDark) {
            if (!cfg.on) return;
            const f = cfg.dir === 'right' ? 1 : -1;
            const jumpLift = (cfg.pose === 'jump' ? 1.4 * u : 0) + (cfg.yOffset || 0);
            const sitDrop = cfg.pose === 'sit' ? 1.2 * u : 0;
            const ox = cx - 1.5 * u;
            const oy = groundY - 7 * u - jumpLift + sitDrop;

            const headCol = isDark ? '#f4f4f5' : '#18181b';
            const eyeCol = isDark ? '#09090b' : '#ffffff';
            const legCol = isDark ? '#52525b' : '#27272a';
            const handCol = isDark ? '#f4f4f5' : '#18181b';
            const scarfObj = SCARVES.find(s => s.id === cfg.scarf);
            const scarfCol = scarfObj ? scarfObj.color : null;

            // Legs
            if (cfg.pose === 'sit') {
                this._px(ctx, ox, oy, u, f > 0 ? 1.5 : -0.8, 5, 2.3, 0.9, legCol);
            } else if (cfg.pose === 'jump') {
                this._px(ctx, ox, oy, u, -0.3, 4.7, 1, 1.8, legCol);
                this._px(ctx, ox, oy, u, 2.3, 4.7, 1, 1.8, legCol);
            } else {
                this._px(ctx, ox, oy, u, 0, 5, 1, 2, legCol);
                this._px(ctx, ox, oy, u, 2, 5, 1, 2, legCol);
            }

            // Coat / Torso (gx: 0..3, gy: 3..5)
            this._px(ctx, ox, oy, u, 0, 3, 3, 2, cfg.coat || '#a1a1aa');

            // Arms by pose
            if (cfg.pose === 'wave') {
                const armX = f > 0 ? 3 : -1;
                this._px(ctx, ox, oy, u, armX, 2.2, 0.9, 1.6, cfg.coat);
                this._px(ctx, ox, oy, u, armX, 1.5, 0.9, 0.8, handCol);
            } else if (cfg.pose === 'cheer' || cfg.pose === 'jump') {
                this._px(ctx, ox, oy, u, -1, 2, 0.9, 1.7, cfg.coat);
                this._px(ctx, ox, oy, u, 3.1, 2, 0.9, 1.7, cfg.coat);
                this._px(ctx, ox, oy, u, -1, 1.3, 0.9, 0.8, handCol);
                this._px(ctx, ox, oy, u, 3.1, 1.3, 0.9, 0.8, handCol);
            } else if (cfg.pose === 'photo') {
                const camX = f > 0 ? 2.6 : -1.4;
                this._px(ctx, ox, oy, u, f > 0 ? 2.8 : -0.6, 2.8, 0.8, 0.9, cfg.coat);
                this._px(ctx, ox, oy, u, camX, 2.2, 1.8, 1.2, '#18181b');
                this._px(ctx, ox, oy, u, camX + (f > 0 ? 1.1 : 0.2), 2.5, 0.6, 0.6, '#38bdf8');
                // Subtle camera flash sparkle
                this._px(ctx, ox, oy, u, camX + (f > 0 ? 2.1 : -0.8), 2.3, 0.6, 0.6, '#fde047');
            } else if (cfg.pose === 'search') {
                const gx = f > 0 ? 3 : -1.5;
                this._px(ctx, ox, oy, u, f > 0 ? 2.8 : -0.8, 3.3, 1, 0.7, cfg.coat);
                this._px(ctx, ox, oy, u, gx + (f > 0 ? 0.5 : -0.3), 2.3, 1.3, 1.3, '#38bdf8');
                this._px(ctx, ox, oy, u, gx + (f > 0 ? 0.8 : 0), 2.6, 0.7, 0.7, '#e0f2fe');
            } else if (cfg.pose === 'hold') {
                const sx = f > 0 ? 3 : -0.8;
                this._px(ctx, ox, oy, u, sx, 3.7, 0.8, 0.8, cfg.coat);
                this._px(ctx, ox, oy, u, f > 0 ? 3.7 : -1.5, 3.9, 0.8, 0.75, handCol);
            }

            // Scarf (gy: 2..3)
            if (scarfCol) {
                this._px(ctx, ox, oy, u, f > 0 ? -1 : 0, 2, 4, 1, scarfCol);
            }

            // Head (gx: 0..3, gy: 1..2)
            this._px(ctx, ox, oy, u, 0, 1, 3, 1.1, headCol);
            // Eye facing dir
            this._px(ctx, ox, oy, u, f > 0 ? 2 : 0, 1, 1, 1, eyeCol);

            // Hat / Hair (gy: 0..1)
            if (cfg.hat === 'beanie_r') {
                this._px(ctx, ox, oy, u, 0, 0, 3, 1, '#ef4444');
            } else if (cfg.hat === 'beanie_g') {
                this._px(ctx, ox, oy, u, 0, 0, 3, 1, '#71717a');
            } else if (cfg.hat === 'party') {
                this._px(ctx, ox, oy, u, 0.4, 0, 2.2, 1, '#3b82f6');
                this._px(ctx, ox, oy, u, 0.9, -0.9, 1.2, 0.9, '#ec4899');
                this._px(ctx, ox, oy, u, 1.2, -1.5, 0.6, 0.6, '#facc15');
            } else if (cfg.hat === 'nonla') {
                this._px(ctx, ox, oy, u, -0.8, 0.2, 4.6, 0.8, '#eab308');
                this._px(ctx, ox, oy, u, 0.2, -0.5, 2.6, 0.7, '#facc15');
                this._px(ctx, ox, oy, u, 1.1, -1.1, 0.8, 0.6, '#fde047');
            } else if (cfg.hat === 'cap') {
                this._px(ctx, ox, oy, u, 0, 0, 3, 1, '#27272a');
                this._px(ctx, ox, oy, u, f > 0 ? 2.4 : -1, 0.4, 1.6, 0.6, '#3f3f46');
            } else if (cfg.hat === 'witch') {
                this._px(ctx, ox, oy, u, -0.7, 0.3, 4.4, 0.7, '#581c87');
                this._px(ctx, ox, oy, u, 0.3, -0.7, 2.4, 1, '#6b21a8');
                this._px(ctx, ox, oy, u, 0.9, -1.5, 1.2, 0.8, '#7e22ce');
            }

            // Held / Chest Item
            if (cfg.item === 'camera' && cfg.pose !== 'photo') {
                this._px(ctx, ox, oy, u, 0.7, 3.5, 1.7, 1.1, '#18181b');
                this._px(ctx, ox, oy, u, 1.3, 3.8, 0.5, 0.5, '#fafafa');
            } else if (cfg.item === 'flag') {
                const fx = f > 0 ? 3.2 : -1.2;
                this._px(ctx, ox, oy, u, fx, 0.4, 0.35, 3.8, '#d4d4d8');
                this._px(ctx, ox, oy, u, f > 0 ? fx + 0.35 : fx - 2.2, 0.4, 2.2, 1.5, '#dc2626');
                this._px(ctx, ox, oy, u, f > 0 ? fx + 1.15 : fx - 1.4, 0.85, 0.6, 0.6, '#facc15');
            } else if (cfg.item === 'lantern') {
                const lx = f > 0 ? 3.3 : -1.3;
                this._px(ctx, ox, oy, u, lx, 2.4, 0.3, 1.4, '#d4d4d8');
                this._px(ctx, ox, oy, u, lx - 0.5, 3.4, 1.3, 1.3, '#f59e0b');
                this._px(ctx, ox, oy, u, lx - 0.2, 3.7, 0.7, 0.7, '#fef08a');
            } else if (cfg.item === 'flower') {
                const fx = f > 0 ? 3.2 : -1.1;
                this._px(ctx, ox, oy, u, fx, 2.8, 0.35, 1.4, '#16a34a');
                this._px(ctx, ox, oy, u, fx - 0.3, 2, 1, 0.9, '#f43f5e');
            } else if (cfg.item === 'lixi') {
                const lx = f > 0 ? 3.1 : -1.1;
                this._px(ctx, ox, oy, u, lx, 3, 1, 1.4, '#dc2626');
                this._px(ctx, ox, oy, u, lx + 0.3, 3.4, 0.4, 0.4, '#facc15');
            } else if (cfg.item === 'sign') {
                const sx = f > 0 ? 3.1 : -1.7;
                this._px(ctx, ox, oy, u, sx + 0.6, 2.4, 0.35, 2.4, '#a1a1aa');
                this._px(ctx, ox, oy, u, sx - 0.2, 1.2, 2, 1.3, '#fafafa');
                this._px(ctx, ox, oy, u, sx + 0.1, 1.6, 1.4, 0.5, '#18181b');
            }

            // Individual Emote above head
            if (cfg.emote && cfg.emote !== 'none') {
                this._drawEmote(ctx, cx, oy - 1.2 * u, u * 0.85, cfg.emote, isDark);
            }
        },

        _drawBus(ctx, cx, groundY, u, busCfg, isDark) {
            if (!busCfg || busCfg.livery === 'none') return;
            const livery = busCfg.livery;
            const isEv = livery === 'ev';
            const isCentral = livery === 'central';
            const roofCol = isEv ? '#84cc16' : (isCentral ? '#eab308' : '#0ea5e9');
            const upperCol = isEv ? '#a3e635' : (isCentral ? '#f4f4f5' : '#0ea5e9');
            const lowerCol = isEv ? '#0f766e' : (isCentral ? '#eab308' : '#1d4ed8');
            const ox = cx - 7 * u;
            const oy = groundY - 7 * u;

            ctx.save();
            if (busCfg.dir === 'right') {
                ctx.translate(cx * 2, 0);
                ctx.scale(-1, 1);
            }

            // Headlight beam cone (front is left in base coordinates)
            if (busCfg.headlight) {
                const beamGrad = ctx.createLinearGradient(ox, oy + 4.8 * u, ox - 6 * u, oy + 4.8 * u);
                beamGrad.addColorStop(0, isDark ? 'rgba(251, 191, 36, 0.24)' : 'rgba(245, 158, 11, 0.16)');
                beamGrad.addColorStop(1, 'rgba(251, 191, 36, 0)');
                ctx.fillStyle = beamGrad;
                ctx.beginPath();
                ctx.moveTo(ox, oy + 4.2 * u);
                ctx.lineTo(ox - 6 * u, oy + 3 * u);
                ctx.lineTo(ox - 6 * u, oy + 6.4 * u);
                ctx.lineTo(ox, oy + 5.3 * u);
                ctx.closePath();
                ctx.fill();
            }

            this._px(ctx, ox, oy, u, 1, 0, 12, 1, roofCol);
            if (!isEv) this._px(ctx, ox, oy, u, 4, 0, 4, 1, isCentral ? '#d4d4d8' : '#38bdf8');
            this._px(ctx, ox, oy, u, 0, 1, 14, 2, '#09090b');
            this._px(ctx, ox, oy, u, 13, 1, 1, 2, roofCol);
            for (let m = 2; m <= 11; m += 2) this._px(ctx, ox, oy, u, m, 1, 1, 1, '#52525b');
            if (isEv) this._px(ctx, ox, oy, u, 1, 1, 1, 1, '#4ade80');
            this._px(ctx, ox, oy, u, 0, 3, 14, 1, upperCol);
            this._px(ctx, ox, oy, u, 0, 4, 14, 1.5, lowerCol);

            if (isCentral) {
                this._px(ctx, ox, oy, u, 1, 4, 5, 1.2, '#0ea5e9');
                this._px(ctx, ox, oy, u, 5, 3, 5, 1.2, '#0ea5e9');
                this._px(ctx, ox, oy, u, 9, 3, 4, 1, '#0ea5e9');
            } else {
                this._px(ctx, ox, oy, u, 0, 4, 14, 0.45, '#ffffff');
                if (!isEv) {
                    this._px(ctx, ox, oy, u, 10, 3, 3, 1, '#ffffff');
                    this._px(ctx, ox, oy, u, 13, 3, 1, 1, '#e0f2fe');
                }
            }
            this._px(ctx, ox, oy, u, 0, 4.3, 1, 1, '#fbbf24');
            this._px(ctx, ox, oy, u, 13, 4.3, 1, 1, '#ef4444');
            this._px(ctx, ox, oy, u, 2, 5.2, 2.2, 1.8, isDark ? '#27272a' : '#18181b');
            this._px(ctx, ox, oy, u, 9.8, 5.2, 2.2, 1.8, isDark ? '#27272a' : '#18181b');
            this._px(ctx, ox, oy, u, 2.6, 5.7, 1, 0.8, '#d4d4d8');
            this._px(ctx, ox, oy, u, 10.4, 5.7, 1, 0.8, '#d4d4d8');

            ctx.restore();
        },

        _drawProp(ctx, id, cx, groundY, u, isDark) {
            if (id === 'tree') {
                const ox = cx - 4.5 * u, oy = groundY - 12 * u;
                this._px(ctx, ox, oy, u, 4, 0, 1, 1, '#facc15');
                this._px(ctx, ox, oy, u, 3, 1, 3, 2, '#22c55e');
                this._px(ctx, ox, oy, u, 2, 3, 5, 2, '#16a34a');
                this._px(ctx, ox, oy, u, 1, 5, 7, 2, '#22c55e');
                this._px(ctx, ox, oy, u, 0, 7, 9, 2, '#15803d');
                this._px(ctx, ox, oy, u, 3, 1, 1, 1, '#fafafa');
                this._px(ctx, ox, oy, u, 6, 3, 1, 1, '#fafafa');
                this._px(ctx, ox, oy, u, 1, 5, 1, 1, '#fafafa');
                this._px(ctx, ox, oy, u, 8, 7, 1, 1, '#fafafa');
                this._px(ctx, ox, oy, u, 4, 2, 1, 1, '#f43f5e');
                this._px(ctx, ox, oy, u, 3, 4, 1, 1, '#fde047');
                this._px(ctx, ox, oy, u, 5, 5, 1, 1, '#38bdf8');
                this._px(ctx, ox, oy, u, 2, 7, 1, 1, '#f43f5e');
                this._px(ctx, ox, oy, u, 6, 8, 1, 1, '#fde047');
                this._px(ctx, ox, oy, u, 3.5, 9, 2, 3, '#92400e');
            } else if (id === 'snowman') {
                const ox = cx - 4 * u, oy = groundY - 10 * u;
                this._px(ctx, ox, oy, u, 2.5, 0, 3, 1.6, isDark ? '#3f3f46' : '#18181b');
                this._px(ctx, ox, oy, u, 2.5, 1.1, 3, 0.4, '#ef4444');
                this._px(ctx, ox, oy, u, 1.5, 1.5, 5, 0.8, isDark ? '#52525b' : '#18181b');
                this._px(ctx, ox, oy, u, 2, 2.3, 4, 2.4, '#d4d4d8');
                this._px(ctx, ox, oy, u, 2.4, 2.3, 3.2, 2.4, '#fafafa');
                this._px(ctx, ox, oy, u, 2.8, 3, 0.6, 0.6, '#09090b');
                this._px(ctx, ox, oy, u, 4.6, 3, 0.6, 0.6, '#09090b');
                this._px(ctx, ox, oy, u, 3.6, 3.6, 1.4, 0.6, '#f97316');
                this._px(ctx, ox, oy, u, 2, 4.7, 4, 0.8, '#ef4444');
                this._px(ctx, ox, oy, u, 5, 5.5, 0.9, 1.2, '#ef4444');
                this._px(ctx, ox, oy, u, 1, 5.5, 6, 4.2, '#d4d4d8');
                this._px(ctx, ox, oy, u, 1.5, 5.5, 5, 4.2, '#fafafa');
                this._px(ctx, ox, oy, u, 3.7, 6.6, 0.6, 0.6, '#18181b');
                this._px(ctx, ox, oy, u, 3.7, 8, 0.6, 0.6, '#18181b');
                this._px(ctx, ox, oy, u, 0, 6.2, 1.2, 0.5, '#a16207');
                this._px(ctx, ox, oy, u, 6.8, 6.2, 1.2, 0.5, '#a16207');
            } else if (id === 'tet_tree') {
                const ox = cx - 4 * u, oy = groundY - 11 * u;
                // Pot
                this._px(ctx, ox, oy, u, 2.5, 8.5, 3, 2.5, '#dc2626');
                this._px(ctx, ox, oy, u, 2.2, 8.2, 3.6, 0.6, '#facc15');
                // Trunk & branches
                this._px(ctx, ox, oy, u, 3.5, 3, 1, 5.5, '#78350f');
                this._px(ctx, ox, oy, u, 1.5, 4, 5, 0.8, '#78350f');
                this._px(ctx, ox, oy, u, 2, 2, 4, 0.8, '#78350f');
                // Blossoms (gold & pink)
                [[1,3,'#facc15'],[2.5,1,'#f472b6'],[4.5,1.2,'#facc15'],[6,3.2,'#f472b6'],[3.5,0.2,'#facc15'],[1.8,5,'#fde047'],[5.5,4.8,'#f472b6']].forEach(([bx,by,bc]) => {
                    this._px(ctx, ox, oy, u, bx, by, 1.3, 1.3, bc);
                });
            } else if (id === 'cake') {
                const ox = cx - 3.5 * u, oy = groundY - 6 * u;
                this._px(ctx, ox, oy, u, 0.5, 3.5, 6, 2.5, '#f4f4f5');
                this._px(ctx, ox, oy, u, 0.5, 3.5, 6, 0.8, '#f43f5e');
                this._px(ctx, ox, oy, u, 1.5, 1.6, 4, 2, '#fde68a');
                this._px(ctx, ox, oy, u, 1.5, 1.6, 4, 0.6, '#ec4899');
                // Candles
                this._px(ctx, ox, oy, u, 2.4, 0.4, 0.5, 1.2, '#38bdf8');
                this._px(ctx, ox, oy, u, 4.1, 0.4, 0.5, 1.2, '#38bdf8');
                this._px(ctx, ox, oy, u, 2.4, -0.3, 0.5, 0.6, '#facc15');
                this._px(ctx, ox, oy, u, 4.1, -0.3, 0.5, 0.6, '#facc15');
            } else if (id === 'bus_stop') {
                const ox = cx - 3 * u, oy = groundY - 11 * u;
                // Thick grey pole on left + highlight
                this._px(ctx, ox, oy, u, 0.4, 0.4, 1.1, 10.6, '#71717a');
                this._px(ctx, ox, oy, u, 0.4, 0.4, 0.35, 10.6, '#a1a1aa');
                // 2 side mounting brackets
                this._px(ctx, ox, oy, u, 1.5, 1.4, 0.6, 0.8, '#52525b');
                this._px(ctx, ox, oy, u, 1.5, 4.6, 0.6, 0.8, '#52525b');
                // Iconic Hanoi cobalt-blue rectangular "LỘ TRÌNH" board
                this._px(ctx, ox, oy, u, 2.0, 0.4, 4.8, 5.8, '#1e3a8a');
                this._px(ctx, ox, oy, u, 2.3, 0.7, 4.2, 5.2, '#1d4ed8');
                // White "LỘ TRÌNH" header + 3 route rows
                this._px(ctx, ox, oy, u, 3.2, 1.2, 2.4, 0.45, '#ffffff');
                [2.2, 3.4, 4.6].forEach((ry, idx) => {
                    this._px(ctx, ox, oy, u, 2.7, ry, 0.55, 0.55, '#ffffff');
                    this._px(ctx, ox, oy, u, 3.5, ry + 0.08, idx === 2 ? 2.1 : 2.6, 0.38, '#dbeafe');
                });
            } else if (id === 'lamp') {
                const ox = cx - 2 * u, oy = groundY - 12 * u;
                this._px(ctx, ox, oy, u, 1.6, 1.5, 0.7, 10.5, '#52525b');
                this._px(ctx, ox, oy, u, 0.4, 1, 3.2, 0.7, '#71717a');
                this._px(ctx, ox, oy, u, 0.6, 1.7, 1.2, 1, '#fde047');
                const glow = ctx.createRadialGradient(ox + 1.2 * u, oy + 2.2 * u, 4, ox + 1.2 * u, oy + 2.2 * u, 5 * u);
                glow.addColorStop(0, 'rgba(253, 224, 71, 0.22)');
                glow.addColorStop(1, 'rgba(253, 224, 71, 0)');
                ctx.fillStyle = glow;
                ctx.fillRect(ox - 4 * u, oy - 2 * u, 10 * u, 10 * u);
            }
        },

        _drawWeather(ctx, x, y, w, h, kind, isDark) {
            if (!kind || kind === 'none') return;
            const pts = [
                [0.08,0.10,6],[0.16,0.22,4],[0.25,0.09,6],[0.34,0.18,4],[0.43,0.11,8],
                [0.52,0.24,4],[0.61,0.08,6],[0.71,0.19,4],[0.81,0.10,6],[0.91,0.22,4],
                [0.12,0.36,4],[0.30,0.32,6],[0.49,0.38,4],[0.67,0.31,6],[0.87,0.37,4],
                [0.22,0.48,4],[0.57,0.46,4],[0.78,0.50,6]
            ];
            if (kind === 'snow') {
                pts.forEach(([rx, ry, sz], i) => {
                    ctx.fillStyle = isDark ? `rgba(250,250,250,${0.25 + (i % 4) * 0.1})` : `rgba(161,161,170,${0.3 + (i % 4) * 0.1})`;
                    ctx.fillRect(x + w * rx, y + h * ry, sz, sz);
                });
            } else if (kind === 'stars') {
                pts.forEach(([rx, ry, sz], i) => {
                    ctx.fillStyle = i % 3 === 0 ? '#fde047' : (isDark ? 'rgba(250,250,250,0.45)' : 'rgba(113,113,122,0.35)');
                    ctx.fillRect(x + w * rx, y + h * ry, sz * 0.75, sz * 0.75);
                });
            } else if (kind === 'firework') {
                const bursts = [[0.22, 0.24, '#f43f5e'], [0.54, 0.18, '#facc15'], [0.80, 0.26, '#38bdf8']];
                bursts.forEach(([bx, by, col]) => {
                    const cx = x + w * bx, cy = y + h * by;
                    for (let a = 0; a < 8; a++) {
                        const rad = (a * Math.PI) / 4;
                        ctx.fillStyle = col;
                        ctx.fillRect(cx + Math.cos(rad) * 26, cy + Math.sin(rad) * 26, 6, 6);
                        ctx.fillRect(cx + Math.cos(rad) * 44, cy + Math.sin(rad) * 44, 4, 4);
                    }
                    ctx.fillStyle = '#fafafa';
                    ctx.fillRect(cx - 3, cy - 3, 6, 6);
                });
            } else if (kind === 'petals') {
                pts.forEach(([rx, ry, sz], i) => {
                    ctx.fillStyle = i % 2 === 0 ? '#f472b6' : '#facc15';
                    ctx.fillRect(x + w * rx, y + h * ry, sz + 2, sz * 0.6);
                });
            } else if (kind === 'rain') {
                ctx.fillStyle = isDark ? 'rgba(148,163,184,0.35)' : 'rgba(113,113,122,0.3)';
                pts.forEach(([rx, ry]) => {
                    ctx.fillRect(x + w * rx, y + h * ry, 3, 18);
                });
            }
        },

        render() {
            const canvas = document.getElementById('ps-canvas');
            if (!canvas) return;
            const s = this.state;
            const fmt = FORMATS[s.format] || FORMATS['1:1'];
            if (canvas.width !== fmt.w || canvas.height !== fmt.h) {
                canvas.width = fmt.w;
                canvas.height = fmt.h;
            }
            const dimBadge = document.getElementById('ps-dim-badge');
            if (dimBadge) dimBadge.textContent = `${fmt.w}×${fmt.h}`;

            const ctx = canvas.getContext('2d');
            const W = fmt.w, H = fmt.h;
            const isDark = s.theme === 'dark';
            ctx.imageSmoothingEnabled = false;

            const outerBg = isDark ? '#09090b' : '#f4f4f5';
            const cardBg  = isDark ? '#101013' : '#ffffff';
            const panelBg = isDark ? '#18181b' : '#fafafa';
            const borderC = isDark ? '#27272a' : '#e4e4e7';
            const fgMain  = isDark ? '#fafafa' : '#09090b';
            const fgBody  = isDark ? '#e4e4e7' : '#3f3f46';
            const fgMuted = isDark ? '#a1a1aa' : '#71717a';

            // 1. Outer Background
            ctx.fillStyle = outerBg;
            ctx.fillRect(0, 0, W, H);
            ctx.fillStyle = isDark ? 'rgba(255,255,255,0.03)' : 'rgba(9,9,11,0.03)';
            for (let gx = 24; gx < W; gx += 36) {
                for (let gy = 24; gy < H; gy += 36) ctx.fillRect(gx, gy, 2, 2);
            }

            // 2. Card Frame
            const pad = s.boardingPass ? 48 : 0;
            const cardX = pad, cardY = pad, cardW = W - pad * 2, cardH = H - pad * 2;
            const padX = cardX + (W >= 1600 ? 64 : 44);
            const innerW = cardW - (W >= 1600 ? 128 : 88);
            const cardR = s.boardingPass ? 36 : 0;

            ctx.save();
            if (cardR > 0) this._roundRect(ctx, cardX, cardY, cardW, cardH, cardR);
            else { ctx.beginPath(); ctx.rect(cardX, cardY, cardW, cardH); }
            ctx.fillStyle = cardBg;
            ctx.fill();
            ctx.clip();

            // 3. Top Header Strip
            const hasHeader = s.showLogo || (s.headerRight && s.headerRight.trim());
            const headerH = hasHeader ? 92 : 0;
            if (hasHeader) {
                const headerMidY = cardY + headerH / 2;
                if (s.showLogo) {
                    const logo = this._logos[s.theme];
                    if (logo) {
                        const lw = 280;
                        const lh = (logo.height / logo.width) * lw;
                        ctx.imageSmoothingEnabled = true;
                        ctx.drawImage(logo, padX - 8, headerMidY - lh / 2, lw, lh);
                        ctx.imageSmoothingEnabled = false;
                    } else {
                        ctx.fillStyle = fgMain;
                        ctx.font = '900 28px "Be Vietnam Pro", sans-serif';
                        ctx.fillText('VNBUSARCHIVE', padX, headerMidY + 10);
                    }
                }
                if (s.headerRight && s.headerRight.trim()) {
                    ctx.textAlign = 'right';
                    ctx.fillStyle = fgMuted;
                    ctx.font = '700 22px "JetBrains Mono", ui-monospace, monospace';
                    ctx.fillText(s.headerRight.trim(), cardX + cardW - (padX - cardX), headerMidY + 8);
                    ctx.textAlign = 'left';
                }
                ctx.fillStyle = isDark ? 'rgba(255,255,255,0.08)' : '#e4e4e7';
                ctx.fillRect(cardX, cardY + headerH, cardW, 2);
            }

            // 4. Compute vertical regions dynamically for any aspect ratio (1:1, 4:5, 9:16, 16:9)
            const footerH = 96;
            const tearY = cardY + cardH - footerH;
            const hasBody = !!(s.body && s.body.trim());
            const bodyFontSize = W >= 1600 ? 28 : 24;
            const bodyLineH = W >= 1600 ? 46 : 42;
            let bodyLines = [];
            if (hasBody) {
                ctx.font = `500 ${bodyFontSize}px "Be Vietnam Pro", sans-serif`;
                const maxTW = innerW - 72;
                const paragraphs = s.body.trim().split('\n');
                paragraphs.forEach(para => {
                    const words = para.split(/\s+/);
                    let cur = '';
                    words.forEach(w => {
                        const t = cur ? `${cur} ${w}` : w;
                        if (ctx.measureText(t).width > maxTW && cur) { bodyLines.push(cur); cur = w; }
                        else cur = t;
                    });
                    if (cur) bodyLines.push(cur);
                });
            }
            const msgH = hasBody ? Math.max(136, bodyLines.length * bodyLineH + 66) : 0;
            const msgY = hasBody ? tearY - 36 - msgH : tearY;

            const heroY = cardY + headerH + (hasHeader ? 2 : 0);
            const heroEndY = hasBody ? msgY - 22 : tearY - 20;
            const heroH = Math.max(280, heroEndY - heroY);

            // Hero Sky Gradient
            const heroGrad = ctx.createLinearGradient(0, heroY, 0, heroY + heroH);
            if (isDark) {
                heroGrad.addColorStop(0, '#09090b');
                heroGrad.addColorStop(0.6, '#131318');
                heroGrad.addColorStop(1, '#101013');
            } else {
                heroGrad.addColorStop(0, '#f4f4f5');
                heroGrad.addColorStop(0.65, '#fafafa');
                heroGrad.addColorStop(1, '#ffffff');
            }
            ctx.fillStyle = heroGrad;
            ctx.fillRect(cardX, heroY, cardW, heroH);

            // Weather Layer
            this._drawWeather(ctx, cardX, heroY, cardW, heroH, s.weather, isDark);

            // Ground Y inside Hero (reserves bottom space for headline + optional badge)
            const hasTitle = !!(s.title && s.title.trim());
            const hasBadge = !!(s.badge && s.badge.trim());
            const overlayReserve = (hasTitle ? 110 : 24) + (hasBadge ? 56 : 0);
            const groundY = heroY + heroH - overlayReserve - 38;

            // Ground Line
            ctx.fillStyle = borderC;
            ctx.fillRect(cardX, groundY, cardW, 4);
            if (s.groundSnow) {
                ctx.fillStyle = isDark ? 'rgba(250,250,250,0.14)' : 'rgba(255,255,255,0.95)';
                ctx.fillRect(cardX, groundY - 4, cardW, 4);
                ctx.fillStyle = isDark ? 'rgba(250,250,250,0.82)' : '#ffffff';
                ctx.fillRect(cardX + cardW * 0.05, groundY - 6, cardW * 0.14, 6);
                ctx.fillRect(cardX + cardW * 0.77, groundY - 6, cardW * 0.18, 6);
            }

            // Unit scale adapts cleanly to canvas width
            const baseUnit = Math.round(Math.min(cardW / 62, heroH / 28));
            const uProp = Math.max(10, Math.min(18, baseUnit));
            const uNpcBase = Math.max(10, Math.min(18, Math.round(baseUnit * 0.92)));
            const uBus = Math.max(12, Math.min(22, Math.round(baseUnit * 1.15)));

            // Draw Active Props (behind characters)
            PROPS.forEach(pr => {
                const st = s.props[pr.id];
                if (st && st.on) {
                    this._drawProp(ctx, pr.id, cardX + cardW * (st.x / 100), groundY, uProp, isDark);
                }
            });

            // Draw Bus
            this._drawBus(ctx, cardX + cardW * (s.bus.x / 100), groundY, uBus * (s.bus.scale || 1), s.bus, isDark);

            // Draw NPC 1 & NPC 2
            const n1X = cardX + cardW * (s.npc1.x / 100);
            const n2X = cardX + cardW * (s.npc2.x / 100);
            this._drawNpc(ctx, n1X, groundY, uNpcBase * (s.npc1.scale || 1), s.npc1, isDark);
            this._drawNpc(ctx, n2X, groundY, uNpcBase * (s.npc2.scale || 1), s.npc2, isDark);

            // Center Emote between the two mascots (if both visible)
            if (s.centerEmote && s.centerEmote !== 'none' && (s.npc1.on || s.npc2.on)) {
                const midX = (s.npc1.on && s.npc2.on) ? (n1X + n2X) / 2 : (s.npc1.on ? n1X : n2X);
                const topY = groundY - 8.5 * uNpcBase;
                if (s.centerEmote === 'heart' && isDark) {
                    const g = ctx.createRadialGradient(midX, topY - 20, 6, midX, topY - 20, 120);
                    g.addColorStop(0, 'rgba(244, 63, 94, 0.16)');
                    g.addColorStop(1, 'rgba(244, 63, 94, 0)');
                    ctx.fillStyle = g;
                    ctx.fillRect(cardX, heroY, cardW, heroH);
                }
                this._drawEmote(ctx, midX, topY, uNpcBase, s.centerEmote, isDark);
            }

            // Smooth bottom vignette fade below groundY
            const fadeGrad = ctx.createLinearGradient(0, groundY + 4, 0, heroY + heroH);
            fadeGrad.addColorStop(0, isDark ? 'rgba(16,16,19,0.2)' : 'rgba(255,255,255,0.2)');
            fadeGrad.addColorStop(0.5, isDark ? 'rgba(16,16,19,0.92)' : 'rgba(255,255,255,0.94)');
            fadeGrad.addColorStop(1, cardBg);
            ctx.fillStyle = fadeGrad;
            ctx.fillRect(cardX, groundY + 4, cardW, heroY + heroH - (groundY + 4));

            // 5. Hero Headline + Optional Badge
            if (hasTitle) {
                const titleY = hasBadge ? heroY + heroH - 76 : heroY + heroH - 28;
                ctx.fillStyle = fgMain;
                let tSize = W >= 1600 ? 74 : 64;
                ctx.font = `900 ${tSize}px "Be Vietnam Pro", sans-serif`;
                while (tSize > 34 && ctx.measureText(s.title.trim()).width > innerW) {
                    tSize -= 2;
                    ctx.font = `900 ${tSize}px "Be Vietnam Pro", sans-serif`;
                }
                ctx.fillText(s.title.trim(), padX, titleY);
            }
            if (hasBadge) {
                const bText = s.badge.trim();
                ctx.font = '700 20px "JetBrains Mono", ui-monospace, monospace';
                const bW = ctx.measureText(bText).width + 38;
                const bY = heroY + heroH - 52;
                this._roundRect(ctx, padX, bY, bW, 42, 12);
                ctx.fillStyle = panelBg;
                ctx.fill();
                ctx.strokeStyle = isDark ? '#3f3f46' : '#d4d4d8';
                ctx.lineWidth = 2;
                ctx.stroke();
                ctx.fillStyle = fgBody;
                ctx.fillText(bText, padX + 19, bY + 28);
            }

            // 6. Greeting / Message Panel
            if (hasBody) {
                this._roundRect(ctx, padX, msgY, innerW, msgH, 22);
                ctx.fillStyle = panelBg;
                ctx.fill();
                ctx.strokeStyle = borderC;
                ctx.lineWidth = 2;
                ctx.stroke();

                ctx.fillStyle = fgBody;
                ctx.font = `500 ${bodyFontSize}px "Be Vietnam Pro", sans-serif`;
                const totalH = bodyLines.length * bodyLineH;
                const startY = msgY + (msgH - totalH) / 2 + bodyFontSize + 4;
                bodyLines.forEach((ln, i) => ctx.fillText(ln, padX + 36, startY + i * bodyLineH));
            }

            // 7. Perforated Tear Line & Footer Strip
            if (s.boardingPass) {
                ctx.save();
                ctx.strokeStyle = isDark ? '#3f3f46' : '#d4d4d8';
                ctx.lineWidth = 3;
                ctx.setLineDash([12, 10]);
                ctx.beginPath();
                ctx.moveTo(cardX + 30, tearY);
                ctx.lineTo(cardX + cardW - 30, tearY);
                ctx.stroke();
                ctx.restore();
            } else {
                ctx.fillStyle = borderC;
                ctx.fillRect(padX, tearY, innerW, 2);
            }

            const footY = cardY + cardH - 38;
            ctx.fillStyle = fgMuted;
            ctx.font = '600 23px "Be Vietnam Pro", sans-serif';
            ctx.fillText(s.footerLeft || '', padX, footY);

            ctx.textAlign = 'right';
            ctx.fillStyle = fgMain;
            ctx.font = '700 23px "JetBrains Mono", ui-monospace, monospace';
            ctx.fillText(s.footerRight || '', cardX + cardW - (padX - cardX), footY);
            ctx.textAlign = 'left';

            ctx.restore(); // End card clip

            // Outer Card Border + Semicircular Ticket Side Notches
            if (s.boardingPass) {
                this._roundRect(ctx, cardX, cardY, cardW, cardH, cardR);
                ctx.strokeStyle = borderC;
                ctx.lineWidth = 3;
                ctx.stroke();

                [cardX, cardX + cardW].forEach(nx => {
                    ctx.beginPath();
                    ctx.arc(nx, tearY, 20, 0, Math.PI * 2);
                    ctx.fillStyle = outerBg;
                    ctx.fill();
                });
            }
        },

        downloadPoster() {
            const canvas = document.getElementById('ps-canvas');
            if (!canvas) return;
            canvas.toBlob((blob) => {
                if (!blob) return;
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `VNBUSARCHIVE-Poster-${this.state.format.replace(':', 'x')}-${Date.now()}.png`;
                document.body.appendChild(a);
                a.click();
                a.remove();
                setTimeout(() => URL.revokeObjectURL(url), 1000);
                if (app.ui && app.ui.showToast) app.ui.showToast('Đã tải ảnh poster về máy.', 'success');
            }, 'image/png');
        },

        async copyPoster(btnEl) {
            const canvas = document.getElementById('ps-canvas');
            if (!canvas) return;
            const targetBtn = (btnEl && btnEl.nodeType === 1) ? btnEl : document.getElementById('ps-copy-btn');
            try {
                const blob = await new Promise(res => canvas.toBlob(res, 'image/png'));
                if (!blob) throw new Error('no_blob');
                await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
                if (app.utils && app.utils.flashCopiedButton) app.utils.flashCopiedButton(targetBtn, 2000);
            } catch (_) {
                if (app.ui && app.ui.showToast) app.ui.showToast('Trình duyệt không hỗ trợ sao chép ảnh trực tiếp, hãy dùng nút Tải Poster PNG.', 'error');
            }
        },

        exportSprite(kind) {
            const u = 24;
            const isDark = this.state.theme === 'dark';
            const c = document.createElement('canvas');
            let w = 10 * u, h = 14 * u;
            if (kind === 'couple') { w = 18 * u; h = 15 * u; }
            else if (kind === 'bus') { w = 20 * u; h = 10 * u; }
            c.width = w;
            c.height = h;
            const ctx = c.getContext('2d');
            ctx.imageSmoothingEnabled = false;

            if (kind === 'npc1') {
                this._drawNpc(ctx, w / 2, h - 2 * u, u, { ...this.state.npc1, on: true }, isDark);
            } else if (kind === 'npc2') {
                this._drawNpc(ctx, w / 2, h - 2 * u, u, { ...this.state.npc2, on: true }, isDark);
            } else if (kind === 'couple') {
                this._drawNpc(ctx, w / 2 - 3 * u, h - 2 * u, u, { ...this.state.npc1, on: true }, isDark);
                this._drawNpc(ctx, w / 2 + 3 * u, h - 2 * u, u, { ...this.state.npc2, on: true }, isDark);
                if (this.state.centerEmote && this.state.centerEmote !== 'none') {
                    this._drawEmote(ctx, w / 2, h - 10.5 * u, u, this.state.centerEmote, isDark);
                }
            } else if (kind === 'bus') {
                this._drawBus(ctx, w / 2, h - 1.5 * u, u, { ...this.state.bus, livery: this.state.bus.livery === 'none' ? 'hanoibus' : this.state.bus.livery }, isDark);
            }

            c.toBlob((blob) => {
                if (!blob) return;
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `VNBA-Sprite-${kind}.png`;
                document.body.appendChild(a);
                a.click();
                a.remove();
                setTimeout(() => URL.revokeObjectURL(url), 1000);
                if (app.ui && app.ui.showToast) app.ui.showToast('Đã xuất sprite PNG trong suốt.', 'success');
            }, 'image/png');
        }
    };

    window.app.posterStudio = studio;
})();
