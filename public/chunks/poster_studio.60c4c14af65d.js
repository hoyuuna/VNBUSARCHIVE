(function(){window.app||(window.app={});const j={"1:1":{w:1080,h:1080,label:"1:1 Vu\xF4ng"},"4:5":{w:1080,h:1350,label:"4:5 D\u1ECDc"},"9:16":{w:1080,h:1920,label:"9:16 Story"},"16:9":{w:1920,h:1080,label:"16:9 Ngang"}},se=[{id:"idle",label:"\u0110\u1EE9ng"},{id:"hold",label:"N\u1EAFm tay"},{id:"wave",label:"V\u1EABy tay"},{id:"cheer",label:"\u0102n m\u1EEBng"},{id:"photo",label:"Ch\u1EE5p \u1EA3nh"},{id:"search",label:"T\xECm ki\u1EBFm"},{id:"jump",label:"Nh\u1EA3y vui"},{id:"sit",label:"Ng\u1ED3i ngh\u1EC9"}],ie=[{id:"none",label:"Kh\xF4ng"},{id:"beanie_r",label:"M\u0169 len \u0111\u1ECF"},{id:"beanie_g",label:"M\u0169 len x\xE1m"},{id:"party",label:"M\u0169 sinh nh\u1EADt"},{id:"nonla",label:"N\xF3n l\xE1"},{id:"cap",label:"L\u01B0\u1EE1i trai"},{id:"witch",label:"Ph\xF9 th\u1EE7y"}],Q=[{id:"none",label:"Kh\xF4ng",color:null},{id:"red",label:"\u0110\u1ECF",color:"#ef4444"},{id:"amber",label:"V\xE0ng",color:"#f59e0b"},{id:"blue",label:"Xanh",color:"#3b82f6"},{id:"green",label:"L\xE1",color:"#22c55e"},{id:"pink",label:"H\u1ED3ng",color:"#ec4899"},{id:"white",label:"Tr\u1EAFng",color:"#f4f4f5"}],ae=[{id:"none",label:"Kh\xF4ng"},{id:"camera",label:"M\xE1y \u1EA3nh"},{id:"flag",label:"C\u1EDD VN"},{id:"lantern",label:"\u0110\xE8n l\u1ED3ng"},{id:"flower",label:"Hoa h\u1ED3ng"},{id:"lixi",label:"Bao l\xEC x\xEC"},{id:"sign",label:"Bi\u1EC3n b\xE1o"}],z=[{id:"none",label:"Kh\xF4ng"},{id:"heart",label:"Tim \u0111\u1ECF"},{id:"pink_h",label:"Tim h\u1ED3ng"},{id:"star",label:"Ng\xF4i sao"},{id:"sparkle",label:"L\u1EA5p l\xE1nh"},{id:"ask",label:"D\u1EA5u ?"},{id:"alert",label:"D\u1EA5u !"},{id:"music",label:"N\u1ED1t nh\u1EA1c"}],ne=[{id:"#a1a1aa",label:"B\u1EA1c"},{id:"#d4d4d8",label:"S\xE1ng"},{id:"#52525b",label:"X\xE1m \u0111\u1EADm"},{id:"#ef4444",label:"\u0110\u1ECF"},{id:"#3b82f6",label:"Xanh"},{id:"#16a34a",label:"Xanh l\xE1"},{id:"#eab308",label:"V\xE0ng"},{id:"#ec4899",label:"H\u1ED3ng"}],re=[{id:"none",label:"Tr\u1ED1ng"},{id:"snow",label:"Tuy\u1EBFt r\u01A1i"},{id:"stars",label:"Sao \u0111\xEAm"},{id:"firework",label:"Ph\xE1o hoa"},{id:"petals",label:"Hoa r\u01A1i"},{id:"rain",label:"M\u01B0a nh\u1EB9"}],le=[{id:"none",label:"\u1EA8n xe"},{id:"hanoibus",label:"Mi\u1EC1n B\u1EAFc"},{id:"central",label:"Mi\u1EC1n Trung"},{id:"ev",label:"Mi\u1EC1n Nam (EV)"}],D=[{id:"tree",label:"C\xE2y th\xF4ng"},{id:"snowman",label:"Ng\u01B0\u1EDDi tuy\u1EBFt"},{id:"tet_tree",label:"C\xE2y mai/\u0111\xE0o"},{id:"cake",label:"B\xE1nh sinh nh\u1EADt"},{id:"bus_stop",label:"Tr\u1EA1m xe bu\xFDt"},{id:"lamp",label:"\u0110\xE8n \u0111\u01B0\u1EDDng"}];function E(){return{format:"1:1",theme:"dark",boardingPass:!0,showLogo:!0,headerRight:"",title:"Ch\xFAc Gi\xE1ng sinh an l\xE0nh",badge:"",body:"VNBUSARCHIVE xin g\u1EEDi l\u1EDDi c\u1EA3m \u01A1n ch\xE2n th\xE0nh \u0111\u1EBFn c\u1ED9ng \u0111\u1ED3ng \u0111\xE3 lu\xF4n \u0111\u1ED3ng h\xE0nh. Ch\xFAc c\xE1c b\u1EA1n m\u1ED9t m\xF9a Gi\xE1ng sinh an l\xE0nh, \u1EA5m \xE1p v\xE0 tr\xE0n \u0111\u1EA7y ni\u1EC1m vui.",footerLeft:"VNBUSARCHIVE Foundation",footerRight:"vnba.io.vn",weather:"snow",groundSnow:!0,centerEmote:"heart",bus:{livery:"hanoibus",x:65,dir:"left",headlight:!0,scale:1},props:{tree:{on:!0,x:15},snowman:{on:!0,x:87},tet_tree:{on:!1,x:15},cake:{on:!1,x:50},bus_stop:{on:!1,x:16},lamp:{on:!1,x:86}},npc1:{on:!0,name:"Spotter",x:34,yOffset:0,dir:"right",scale:1,pose:"hold",hat:"beanie_r",scarf:"red",item:"camera",coat:"#a1a1aa",emote:"none"},npc2:{on:!0,name:"Partner",x:43,yOffset:0,dir:"left",scale:1,pose:"hold",hat:"beanie_g",scarf:"red",item:"none",coat:"#d4d4d8",emote:"none"}}}const Z={christmas:()=>E(),announcement:()=>{const e=E();return e.title="Th\xF4ng b\xE1o t\u1EEB VNBUSARCHIVE",e.body="H\u1EC7 th\u1ED1ng v\u1EEBa c\u1EADp nh\u1EADt t\xEDnh n\u0103ng m\u1EDBi gi\xFAp vi\u1EC7c tra c\u1EE9u v\xE0 l\u01B0u tr\u1EEF d\u1EEF li\u1EC7u xe bu\xFDt nhanh ch\xF3ng, ch\xEDnh x\xE1c h\u01A1n.",e.weather="stars",e.groundSnow=!1,e.centerEmote="sparkle",e.props.tree.on=!1,e.props.snowman.on=!1,e.props.bus_stop.on=!0,e.props.lamp.on=!0,e.npc1.pose="wave",e.npc1.hat="cap",e.npc1.scarf="none",e.npc1.item="camera",e.npc2.pose="cheer",e.npc2.hat="none",e.npc2.scarf="blue",e.npc2.item="sign",e.bus.livery="ev",e},tet:()=>{const e=E();return e.title="Ch\xFAc m\u1EEBng n\u0103m m\u1EDBi",e.body="VNBUSARCHIVE k\xEDnh ch\xFAc c\xE1c b\u1EA1n v\xE0 gia \u0111\xECnh m\u1ED9t n\u0103m m\u1EDBi an khang, th\u1ECBnh v\u01B0\u1EE3ng v\xE0 th\u1EADt nhi\u1EC1u chuy\u1EBFn \u0111i b\xECnh an.",e.weather="firework",e.groundSnow=!1,e.centerEmote="heart",e.props.tree.on=!1,e.props.snowman.on=!1,e.props.tet_tree.on=!0,e.npc1.pose="cheer",e.npc1.hat="nonla",e.npc1.scarf="amber",e.npc1.coat="#ef4444",e.npc1.item="lixi",e.npc2.pose="wave",e.npc2.hat="none",e.npc2.scarf="amber",e.npc2.coat="#eab308",e.npc2.item="flower",e.bus.livery="central",e},birthday:()=>{const e=E();return e.title="M\u1EEBng sinh nh\u1EADt VNBUSARCHIVE",e.body="C\u1EA3m \u01A1n t\u1EA5t c\u1EA3 c\xE1c th\xE0nh vi\xEAn \u0111\xE3 c\xF9ng nhau x\xE2y d\u1EF1ng kho t\u01B0 li\u1EC7u giao th\xF4ng c\xF4ng c\u1ED9ng Vi\u1EC7t Nam su\u1ED1t th\u1EDDi gian qua.",e.weather="firework",e.groundSnow=!1,e.centerEmote="star",e.props.tree.on=!1,e.props.snowman.on=!1,e.props.cake.on=!0,e.props.cake.x=40,e.npc1.x=28,e.npc1.pose="jump",e.npc1.hat="party",e.npc1.scarf="blue",e.npc1.item="camera",e.npc2.x=52,e.npc2.pose="cheer",e.npc2.hat="party",e.npc2.scarf="pink",e.npc2.item="none",e.bus.x=76,e.bus.livery="hanoibus",e},maintenance:()=>{const e=E();return e.title="Th\xF4ng b\xE1o b\u1EA3o tr\xEC h\u1EC7 th\u1ED1ng",e.body="VNBUSARCHIVE \u0111ang ti\u1EBFn h\xE0nh n\xE2ng c\u1EA5p m\xE1y ch\u1EE7 \u0111\u1EC3 c\u1EA3i thi\u1EC7n t\u1ED1c \u0111\u1ED9 t\u1EA3i \u1EA3nh. H\u1EC7 th\u1ED1ng s\u1EBD ho\u1EA1t \u0111\u1ED9ng tr\u1EDF l\u1EA1i trong \xEDt ph\xFAt.",e.weather="none",e.groundSnow=!1,e.centerEmote="none",e.props.tree.on=!1,e.props.snowman.on=!1,e.props.bus_stop.on=!0,e.props.bus_stop.x=18,e.npc1.x=36,e.npc1.pose="search",e.npc1.hat="cap",e.npc1.scarf="none",e.npc1.item="camera",e.npc1.emote="ask",e.npc2.x=50,e.npc2.pose="sit",e.npc2.hat="beanie_g",e.npc2.scarf="none",e.npc2.item="sign",e.npc2.emote="alert",e.bus.x=76,e.bus.livery="hanoibus",e.bus.headlight=!1,e}},de={state:E(),activeTab:"content",_logos:{dark:null,light:null},_mounted:!1,_loadLogo(e){return this._logos[e]?Promise.resolve(this._logos[e]):new Promise(a=>{const n=new Image;n.crossOrigin="anonymous",n.onload=()=>{this._logos[e]=n,a(n)},n.onerror=()=>a(null),n.src=e==="dark"?"/media/combination-b.png":"/media/combination-w.png"})},async mount(){const e=document.getElementById("poster-studio-root");if(e){if(app.role!=="manager"){e.innerHTML=`
                    <div class="max-w-md mx-auto my-16 p-6 bg-card border border-border rounded-xl text-center">
                        <i class="fa-solid fa-lock text-2xl text-muted-foreground mb-3"></i>
                        <h2 class="text-base font-bold text-foreground mb-1">Khu v\u1EF1c ch\u1EC9 d\xE0nh cho Qu\u1EA3n l\xFD</h2>
                        <p class="text-xs text-muted-foreground mb-4">B\u1EA1n kh\xF4ng c\xF3 quy\u1EC1n truy c\u1EADp VNBA Poster Studio.</p>
                        <button type="button" onclick="app.utils.navigate('/')" class="px-4 py-2 rounded-md bg-black text-white text-xs font-bold">V\u1EC1 trang ch\u1EE7</button>
                    </div>
                `;return}if(this._mounted||(this._renderShell(e),this._mounted=!0),this._renderControls(),await Promise.all([this._loadLogo("dark"),this._loadLogo("light")]),document.fonts&&document.fonts.ready)try{await document.fonts.ready}catch{}this.render()}},_renderShell(e){e.innerHTML=`
                <div class="flex flex-col lg:flex-row gap-5 items-start">
                    <!-- Left: Sticky Live Canvas Preview & Export Bar -->
                    <div class="w-full lg:w-[460px] xl:w-[520px] shrink-0 lg:sticky lg:top-6 flex flex-col gap-3">
                        <div class="bg-card border border-border rounded-xl p-3 shadow-sm">
                            <div class="flex items-center justify-between gap-2 mb-2.5">
                                <div class="flex items-center gap-2 min-w-0">
                                    <i class="fa-solid fa-wand-magic-sparkles text-muted-foreground text-sm"></i>
                                    <span class="text-sm font-extrabold text-foreground truncate">VNBA Poster Studio</span>
                                </div>
                                <span id="ps-dim-badge" class="font-mono text-[11px] font-bold text-muted-foreground bg-muted px-2 py-0.5 rounded">1080\xD71080</span>
                            </div>
                            <div class="w-full rounded-lg overflow-hidden border border-border bg-muted flex items-center justify-center">
                                <canvas id="ps-canvas" width="1080" height="1080" class="block w-full h-auto max-h-[68vh] object-contain" style="image-rendering:pixelated;"></canvas>
                            </div>
                            <div class="grid grid-cols-2 gap-1 mt-3">
                                <button type="button" onclick="app.posterStudio.downloadPoster()" class="py-2.5 px-3 rounded-md bg-black text-white text-xs font-bold flex items-center justify-center gap-1.5">
                                    <i class="fa-solid fa-download"></i> T\u1EA3i Poster PNG
                                </button>
                                <button type="button" id="ps-copy-btn" onclick="app.posterStudio.copyPoster(this)" class="py-2.5 px-3 rounded-md bg-card border border-border text-foreground hover:bg-accent text-xs font-bold flex items-center justify-center gap-1.5">
                                    <i class="fa-regular fa-copy"></i> Sao ch\xE9p \u1EA3nh
                                </button>
                            </div>
                        </div>

                        <div class="bg-card border border-border rounded-xl p-3 shadow-sm">
                            <div class="text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-2">Xu\u1EA5t ri\xEAng Sprite PNG trong su\u1ED1t (\u0111\xFAng pose \u0111ang ch\u1EC9nh)</div>
                            <div class="flex flex-wrap gap-1">
                                <button type="button" onclick="app.posterStudio.exportSprite('npc1')" class="px-2.5 py-1.5 rounded-md bg-card border border-border text-foreground hover:bg-accent text-[11px] font-bold">Linh v\u1EADt 1</button>
                                <button type="button" onclick="app.posterStudio.exportSprite('npc2')" class="px-2.5 py-1.5 rounded-md bg-card border border-border text-foreground hover:bg-accent text-[11px] font-bold">Linh v\u1EADt 2</button>
                                <button type="button" onclick="app.posterStudio.exportSprite('couple')" class="px-2.5 py-1.5 rounded-md bg-card border border-border text-foreground hover:bg-accent text-[11px] font-bold">C\u1EA3 2 linh v\u1EADt</button>
                                <button type="button" onclick="app.posterStudio.exportSprite('bus')" class="px-2.5 py-1.5 rounded-md bg-card border border-border text-foreground hover:bg-accent text-[11px] font-bold">Xe bu\xFDt</button>
                            </div>
                        </div>
                    </div>

                    <!-- Right: Full Customization Studio Controls -->
                    <div class="flex-1 min-w-0 w-full flex flex-col gap-3">
                        <!-- Quick Templates -->
                        <div class="bg-card border border-border rounded-xl p-3.5 shadow-sm">
                            <div class="text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-2">M\u1EABu nhanh (Preset)</div>
                            <div class="flex flex-wrap gap-1">
                                <button type="button" onclick="app.posterStudio.applyPreset('christmas')" class="px-3 py-1.5 rounded-md bg-card border border-border text-foreground hover:bg-accent text-xs font-bold">Gi\xE1ng sinh</button>
                                <button type="button" onclick="app.posterStudio.applyPreset('announcement')" class="px-3 py-1.5 rounded-md bg-card border border-border text-foreground hover:bg-accent text-xs font-bold">Th\xF4ng b\xE1o</button>
                                <button type="button" onclick="app.posterStudio.applyPreset('tet')" class="px-3 py-1.5 rounded-md bg-card border border-border text-foreground hover:bg-accent text-xs font-bold">T\u1EBFt Nguy\xEAn \u0110\xE1n</button>
                                <button type="button" onclick="app.posterStudio.applyPreset('birthday')" class="px-3 py-1.5 rounded-md bg-card border border-border text-foreground hover:bg-accent text-xs font-bold">Sinh nh\u1EADt VNBA</button>
                                <button type="button" onclick="app.posterStudio.applyPreset('maintenance')" class="px-3 py-1.5 rounded-md bg-card border border-border text-foreground hover:bg-accent text-xs font-bold">B\u1EA3o tr\xEC</button>
                            </div>
                        </div>

                        <!-- Editor Section Tabs -->
                        <div class="flex flex-wrap gap-1" id="ps-tabs">
                            <button type="button" data-pstab="content" onclick="app.posterStudio.setTab('content')" class="px-3.5 py-2 rounded-md text-xs font-bold">Khung & Ch\u1EEF</button>
                            <button type="button" data-pstab="npc1" onclick="app.posterStudio.setTab('npc1')" class="px-3.5 py-2 rounded-md text-xs font-bold">Linh v\u1EADt 1 (Spotter)</button>
                            <button type="button" data-pstab="npc2" onclick="app.posterStudio.setTab('npc2')" class="px-3.5 py-2 rounded-md text-xs font-bold">Linh v\u1EADt 2 (Partner)</button>
                            <button type="button" data-pstab="scene" onclick="app.posterStudio.setTab('scene')" class="px-3.5 py-2 rounded-md text-xs font-bold">Xe bu\xFDt & B\u1ED1i c\u1EA3nh</button>
                        </div>

                        <!-- Dynamic Tab Body -->
                        <div id="ps-controls" class="bg-card border border-border rounded-xl p-4 shadow-sm flex flex-col gap-4"></div>
                    </div>
                </div>
            `},setTab(e){this.activeTab=e,this._renderControls()},applyPreset(e){Z[e]&&(this.state=Z[e](),this._renderControls(),this.render())},setField(e,a){const n=e.split(".");let o=this.state;for(let t=0;t<n.length-1;t++)o=o[n[t]];o[n[n.length-1]]=a,this.render()},setChoice(e,a){this.setField(e,a),this._renderControls()},_chipBtn(e,a,n){return`<button type="button" onclick="${n}" class="${a?"px-2.5 py-1.5 rounded-md bg-black text-white text-xs font-bold":"px-2.5 py-1.5 rounded-md bg-card border border-border text-foreground hover:bg-accent text-xs font-semibold"}">${e}</button>`},_renderNpcControls(e){const a=this.state[e];return`
                <div class="flex items-center justify-between gap-2 pb-3 border-b border-border">
                    <div>
                        <div class="text-sm font-bold text-foreground">${(o=>app.utils&&app.utils.escapeHtml?app.utils.escapeHtml(String(o)):String(o))(a.name)}</div>
                        <div class="text-xs text-muted-foreground">T\xF9y ch\u1EC9nh v\u1ECB tr\xED, t\u01B0 th\u1EBF, ph\u1EE5 ki\u1EC7n v\xE0 bi\u1EC3u c\u1EA3m</div>
                    </div>
                    <div class="flex gap-1">
                        ${this._chipBtn("Hi\u1EC7n",a.on,`app.posterStudio.setChoice('${e}.on', true)`)}
                        ${this._chipBtn("\u1EA8n",!a.on,`app.posterStudio.setChoice('${e}.on', false)`)}
                    </div>
                </div>

                <div class="${a.on?"":"opacity-40 pointer-events-none"} flex flex-col gap-4">
                    <div>
                        <label class="block text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-1.5">T\u01B0 th\u1EBF (Pose)</label>
                        <div class="flex flex-wrap gap-1">
                            ${se.map(o=>this._chipBtn(o.label,a.pose===o.id,`app.posterStudio.setChoice('${e}.pose', '${o.id}')`)).join("")}
                        </div>
                    </div>

                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                            <div class="flex justify-between text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-1">
                                <span>V\u1ECB tr\xED ngang (X)</span><span class="font-mono text-foreground" id="ps-val-${e}-x">${a.x}%</span>
                            </div>
                            <input type="range" min="8" max="92" value="${a.x}" class="vnbus-slider w-full"
                                oninput="document.getElementById('ps-val-${e}-x').textContent=this.value+'%'; app.posterStudio.setField('${e}.x', Number(this.value))">
                        </div>
                        <div>
                            <div class="flex justify-between text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-1">
                                <span>\u0110\u1ED9 cao nh\u1EA3y (Y)</span><span class="font-mono text-foreground" id="ps-val-${e}-y">${a.yOffset}</span>
                            </div>
                            <input type="range" min="0" max="60" value="${a.yOffset}" class="vnbus-slider w-full"
                                oninput="document.getElementById('ps-val-${e}-y').textContent=this.value; app.posterStudio.setField('${e}.yOffset', Number(this.value))">
                        </div>
                    </div>

                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                            <label class="block text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-1.5">H\u01B0\u1EDBng m\u1EB7t</label>
                            <div class="flex gap-1">
                                ${this._chipBtn("Nh\xECn tr\xE1i",a.dir==="left",`app.posterStudio.setChoice('${e}.dir', 'left')`)}
                                ${this._chipBtn("Nh\xECn ph\u1EA3i",a.dir==="right",`app.posterStudio.setChoice('${e}.dir', 'right')`)}
                            </div>
                        </div>
                        <div>
                            <div class="flex justify-between text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-1">
                                <span>K\xEDch th\u01B0\u1EDBc</span><span class="font-mono text-foreground" id="ps-val-${e}-s">${Math.round(a.scale*100)}%</span>
                            </div>
                            <input type="range" min="70" max="150" value="${Math.round(a.scale*100)}" class="vnbus-slider w-full"
                                oninput="document.getElementById('ps-val-${e}-s').textContent=this.value+'%'; app.posterStudio.setField('${e}.scale', Number(this.value)/100)">
                        </div>
                    </div>

                    <div>
                        <label class="block text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-1.5">M\u0169 / T\xF3c</label>
                        <div class="flex flex-wrap gap-1">
                            ${ie.map(o=>this._chipBtn(o.label,a.hat===o.id,`app.posterStudio.setChoice('${e}.hat', '${o.id}')`)).join("")}
                        </div>
                    </div>

                    <div>
                        <label class="block text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-1.5">Kh\u0103n qu\xE0ng c\u1ED5</label>
                        <div class="flex flex-wrap gap-1">
                            ${Q.map(o=>this._chipBtn(o.label,a.scarf===o.id,`app.posterStudio.setChoice('${e}.scarf', '${o.id}')`)).join("")}
                        </div>
                    </div>

                    <div>
                        <label class="block text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-1.5">\u0110\u1ED3 c\u1EA7m tay / \u0110eo ng\u1EF1c</label>
                        <div class="flex flex-wrap gap-1">
                            ${ae.map(o=>this._chipBtn(o.label,a.item===o.id,`app.posterStudio.setChoice('${e}.item', '${o.id}')`)).join("")}
                        </div>
                    </div>

                    <div>
                        <label class="block text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-1.5">M\xE0u \xE1o kho\xE1c</label>
                        <div class="flex flex-wrap gap-1">
                            ${ne.map(o=>this._chipBtn(`<span class="inline-block w-2.5 h-2.5 rounded-full mr-1 align-middle border border-border" style="background:${o.id}"></span>${o.label}`,a.coat===o.id,`app.posterStudio.setChoice('${e}.coat', '${o.id}')`)).join("")}
                        </div>
                    </div>

                    <div>
                        <label class="block text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-1.5">Bi\u1EC3u c\u1EA3m tr\xEAn \u0111\u1EA7u</label>
                        <div class="flex flex-wrap gap-1">
                            ${z.map(o=>this._chipBtn(o.label,a.emote===o.id,`app.posterStudio.setChoice('${e}.emote', '${o.id}')`)).join("")}
                        </div>
                    </div>
                </div>
            `},_renderControls(){document.querySelectorAll("#ps-tabs button").forEach(t=>{const d=t.dataset.pstab===this.activeTab;t.className=d?"px-3.5 py-2 rounded-md bg-black text-white text-xs font-bold shadow-sm":"px-3.5 py-2 rounded-md bg-card border border-border text-foreground hover:bg-accent text-xs font-bold"});const a=document.getElementById("ps-controls");if(!a)return;const n=this.state,o=t=>app.utils&&app.utils.escapeHtml?app.utils.escapeHtml(String(t||"")):String(t||"");this.activeTab==="content"?a.innerHTML=`
                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                            <label class="block text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-1.5">T\u1EC9 l\u1EC7 khung h\xECnh</label>
                            <div class="flex flex-wrap gap-1">
                                ${Object.entries(j).map(([t,d])=>this._chipBtn(d.label,n.format===t,`app.posterStudio.setChoice('format', '${t}')`)).join("")}
                            </div>
                        </div>
                        <div>
                            <label class="block text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-1.5">Giao di\u1EC7n Poster</label>
                            <div class="flex flex-wrap gap-1">
                                ${this._chipBtn("Route '26 Dark",n.theme==="dark","app.posterStudio.setChoice('theme', 'dark')")}
                                ${this._chipBtn("Zinc Light",n.theme==="light","app.posterStudio.setChoice('theme', 'light')")}
                            </div>
                        </div>
                    </div>

                    <div class="flex flex-wrap gap-3 pt-1">
                        <label class="inline-flex items-center gap-2 text-xs font-semibold text-foreground cursor-pointer">
                            <input type="checkbox" ${n.boardingPass?"checked":""} onchange="app.posterStudio.setField('boardingPass', this.checked)">
                            Vi\u1EC1n th\u1EBB Boarding Pass & v\u1EBFt x\xE9 v\xE9
                        </label>
                        <label class="inline-flex items-center gap-2 text-xs font-semibold text-foreground cursor-pointer">
                            <input type="checkbox" ${n.showLogo?"checked":""} onchange="app.posterStudio.setField('showLogo', this.checked)">
                            Hi\u1EC7n logo VNBUSARCHIVE
                        </label>
                    </div>

                    <div>
                        <label class="block text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-1">Ti\xEAu \u0111\u1EC1 ch\xEDnh</label>
                        <input type="text" value="${o(n.title)}" oninput="app.posterStudio.setField('title', this.value)"
                            placeholder="V\xED d\u1EE5: Ch\xFAc Gi\xE1ng sinh an l\xE0nh"
                            class="w-full px-3 py-2 rounded-md bg-card border border-border text-sm text-foreground">
                    </div>

                    <div>
                        <label class="block text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-1">N\u1ED9i dung l\u1EDDi ch\xFAc / th\xF4ng b\xE1o (\u0111\u1EC3 tr\u1ED1ng \u0111\u1EC3 \u1EA9n khung)</label>
                        <textarea rows="3" oninput="app.posterStudio.setField('body', this.value)"
                            placeholder="Nh\u1EADp n\u1ED9i dung th\xF4ng b\xE1o..."
                            class="w-full px-3 py-2 rounded-md bg-card border border-border text-sm text-foreground resize-y">${o(n.body)}</textarea>
                    </div>

                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                            <label class="block text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-1">G\xF3c ph\u1EA3i Header (t\xF9y ch\u1ECDn)</label>
                            <input type="text" value="${o(n.headerRight)}" oninput="app.posterStudio.setField('headerRight', this.value)"
                                placeholder="\u0110\u1EC3 tr\u1ED1ng n\u1EBFu kh\xF4ng c\u1EA7n"
                                class="w-full px-3 py-2 rounded-md bg-card border border-border text-xs text-foreground">
                        </div>
                        <div>
                            <label class="block text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-1">Nh\xE3n ph\u1EE5 d\u01B0\u1EDBi ti\xEAu \u0111\u1EC1 (t\xF9y ch\u1ECDn)</label>
                            <input type="text" value="${o(n.badge)}" oninput="app.posterStudio.setField('badge', this.value)"
                                placeholder="\u0110\u1EC3 tr\u1ED1ng n\u1EBFu kh\xF4ng c\u1EA7n"
                                class="w-full px-3 py-2 rounded-md bg-card border border-border text-xs text-foreground">
                        </div>
                    </div>

                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                            <label class="block text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-1">Ch\xE2n trang tr\xE1i</label>
                            <input type="text" value="${o(n.footerLeft)}" oninput="app.posterStudio.setField('footerLeft', this.value)"
                                class="w-full px-3 py-2 rounded-md bg-card border border-border text-xs text-foreground">
                        </div>
                        <div>
                            <label class="block text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-1">Ch\xE2n trang ph\u1EA3i</label>
                            <input type="text" value="${o(n.footerRight)}" oninput="app.posterStudio.setField('footerRight', this.value)"
                                class="w-full px-3 py-2 rounded-md bg-card border border-border text-xs font-mono text-foreground">
                        </div>
                    </div>
                `:this.activeTab==="npc1"?a.innerHTML=this._renderNpcControls("npc1"):this.activeTab==="npc2"?a.innerHTML=this._renderNpcControls("npc2"):this.activeTab==="scene"&&(a.innerHTML=`
                    <div>
                        <label class="block text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-1.5">Xe bu\xFDt tr\xEAn poster</label>
                        <div class="flex flex-wrap gap-1 mb-2.5">
                            ${le.map(t=>this._chipBtn(t.label,n.bus.livery===t.id,`app.posterStudio.setChoice('bus.livery', '${t.id}')`)).join("")}
                        </div>
                        <div class="${n.bus.livery==="none"?"opacity-40 pointer-events-none":""} grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                                <div class="flex justify-between text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-1">
                                    <span>V\u1ECB tr\xED xe (X)</span><span class="font-mono text-foreground" id="ps-val-bus-x">${n.bus.x}%</span>
                                </div>
                                <input type="range" min="12" max="88" value="${n.bus.x}" class="vnbus-slider w-full"
                                    oninput="document.getElementById('ps-val-bus-x').textContent=this.value+'%'; app.posterStudio.setField('bus.x', Number(this.value))">
                            </div>
                            <div class="flex items-end gap-2">
                                ${this._chipBtn("Ch\u1EA1y tr\xE1i",n.bus.dir==="left","app.posterStudio.setChoice('bus.dir', 'left')")}
                                ${this._chipBtn("Ch\u1EA1y ph\u1EA3i",n.bus.dir==="right","app.posterStudio.setChoice('bus.dir', 'right')")}
                                ${this._chipBtn("\u0110\xE8n pha",n.bus.headlight,`app.posterStudio.setChoice('bus.headlight', ${!n.bus.headlight})`)}
                            </div>
                        </div>
                    </div>

                    <div class="pt-3 border-t border-border">
                        <label class="block text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-1.5">Bi\u1EC3u c\u1EA3m chung gi\u1EEFa 2 linh v\u1EADt</label>
                        <div class="flex flex-wrap gap-1">
                            ${z.map(t=>this._chipBtn(t.label,n.centerEmote===t.id,`app.posterStudio.setChoice('centerEmote', '${t.id}')`)).join("")}
                        </div>
                    </div>

                    <div class="pt-3 border-t border-border">
                        <label class="block text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-1.5">B\u1EA7u tr\u1EDDi & Th\u1EDDi ti\u1EBFt</label>
                        <div class="flex flex-wrap gap-1 mb-2">
                            ${re.map(t=>this._chipBtn(t.label,n.weather===t.id,`app.posterStudio.setChoice('weather', '${t.id}')`)).join("")}
                        </div>
                        <label class="inline-flex items-center gap-2 text-xs font-semibold text-foreground cursor-pointer">
                            <input type="checkbox" ${n.groundSnow?"checked":""} onchange="app.posterStudio.setField('groundSnow', this.checked)">
                            Ph\u1EE7 tuy\u1EBFt tr\xEAn m\u1EB7t \u0111\u01B0\u1EDDng
                        </label>
                    </div>

                    <div class="pt-3 border-t border-border">
                        <label class="block text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-2">\u0110\u1EA1o c\u1EE5 b\u1ED1i c\u1EA3nh (B\u1EADt/t\u1EAFt & K\xE9o v\u1ECB tr\xED X)</label>
                        <div class="flex flex-col gap-2.5">
                            ${D.map(t=>{const d=n.props[t.id];return`
                                    <div class="flex items-center gap-3">
                                        <button type="button" onclick="app.posterStudio.setChoice('props.${t.id}.on', ${!d.on})"
                                            class="w-32 shrink-0 py-1.5 px-2.5 rounded-md text-xs font-bold ${d.on?"bg-black text-white":"bg-card border border-border text-muted-foreground hover:bg-accent"}">
                                            ${t.label}
                                        </button>
                                        <input type="range" min="6" max="94" value="${d.x}" ${d.on?"":"disabled"}
                                            class="vnbus-slider flex-1 ${d.on?"":"opacity-30"}"
                                            oninput="app.posterStudio.setField('props.${t.id}.x', Number(this.value))">
                                    </div>
                                `}).join("")}
                        </div>
                    </div>
                `)},_roundRect(e,a,n,o,t,d){e.beginPath(),e.moveTo(a+d,n),e.arcTo(a+o,n,a+o,n+t,d),e.arcTo(a+o,n+t,a,n+t,d),e.arcTo(a,n+t,a,n,d),e.arcTo(a,n,a+o,n,d),e.closePath()},_px(e,a,n,o,t,d,s,i,p){e.fillStyle=p,e.fillRect(Math.round(a+t*o),Math.round(n+d*o),Math.round(s*o),Math.round(i*o))},_drawEmote(e,a,n,o,t,d){if(!t||t==="none")return;const s=a-2.5*o,i=n-4.5*o;if(t==="heart"||t==="pink_h"){const p=t==="heart"?"#f43f5e":"#f472b6";this._px(e,s,i,o,1,0,1,1,p),this._px(e,s,i,o,3,0,1,1,p),this._px(e,s,i,o,0,1,5,1,p),this._px(e,s,i,o,1,2,3,1,p),this._px(e,s,i,o,2,3,1,1,p)}else if(t==="star")this._px(e,s,i,o,2,0,1,4,"#facc15"),this._px(e,s,i,o,.5,1.5,4,1,"#facc15"),this._px(e,s,i,o,1.2,.8,2.6,2.4,"#fde047");else if(t==="sparkle")this._px(e,s,i,o,2,0,1,4,"#fafafa"),this._px(e,s,i,o,0,1.5,5,1,"#fafafa"),this._px(e,s,i,o,1.5,1,2,2,"#facc15");else if(t==="ask"){const p=d?"#fafafa":"#18181b";this._px(e,s,i,o,1,0,3,.8,p),this._px(e,s,i,o,3.2,.8,.8,1.1,p),this._px(e,s,i,o,2,1.6,1.6,.8,p),this._px(e,s,i,o,2,2.2,.8,.8,p),this._px(e,s,i,o,2,3.5,.8,.8,p)}else if(t==="alert")this._px(e,s,i,o,2,0,1,2.6,"#f59e0b"),this._px(e,s,i,o,2,3.3,1,.9,"#f59e0b");else if(t==="music"){const p="#38bdf8";this._px(e,s,i,o,1.5,.5,2.8,.7,p),this._px(e,s,i,o,1.5,1.2,.7,2.4,p),this._px(e,s,i,o,3.6,1.2,.7,2,p),this._px(e,s,i,o,.8,3,1.4,1,p),this._px(e,s,i,o,2.9,2.6,1.4,1,p)}},_drawNpc(e,a,n,o,t,d){if(!t.on)return;const s=t.dir==="right"?1:-1,i=(t.pose==="jump"?1.4*o:0)+(t.yOffset||0),p=t.pose==="sit"?1.2*o:0,r=a-1.5*o,l=n-7*o-i+p,v=d?"#f4f4f5":"#18181b",b=d?"#09090b":"#ffffff",h=d?"#52525b":"#27272a",x=d?"#f4f4f5":"#18181b",_=Q.find(c=>c.id===t.scarf),f=_?_.color:null;if(t.pose==="sit"?this._px(e,r,l,o,s>0?1.5:-.8,5,2.3,.9,h):t.pose==="jump"?(this._px(e,r,l,o,-.3,4.7,1,1.8,h),this._px(e,r,l,o,2.3,4.7,1,1.8,h)):(this._px(e,r,l,o,0,5,1,2,h),this._px(e,r,l,o,2,5,1,2,h)),this._px(e,r,l,o,0,3,3,2,t.coat||"#a1a1aa"),t.pose==="wave"){const c=s>0?3:-1;this._px(e,r,l,o,c,2.2,.9,1.6,t.coat),this._px(e,r,l,o,c,1.5,.9,.8,x)}else if(t.pose==="cheer"||t.pose==="jump")this._px(e,r,l,o,-1,2,.9,1.7,t.coat),this._px(e,r,l,o,3.1,2,.9,1.7,t.coat),this._px(e,r,l,o,-1,1.3,.9,.8,x),this._px(e,r,l,o,3.1,1.3,.9,.8,x);else if(t.pose==="photo"){const c=s>0?2.6:-1.4;this._px(e,r,l,o,s>0?2.8:-.6,2.8,.8,.9,t.coat),this._px(e,r,l,o,c,2.2,1.8,1.2,"#18181b"),this._px(e,r,l,o,c+(s>0?1.1:.2),2.5,.6,.6,"#38bdf8"),this._px(e,r,l,o,c+(s>0?2.1:-.8),2.3,.6,.6,"#fde047")}else if(t.pose==="search"){const c=s>0?3:-1.5;this._px(e,r,l,o,s>0?2.8:-.8,3.3,1,.7,t.coat),this._px(e,r,l,o,c+(s>0?.5:-.3),2.3,1.3,1.3,"#38bdf8"),this._px(e,r,l,o,c+(s>0?.8:0),2.6,.7,.7,"#e0f2fe")}else if(t.pose==="hold"){const c=s>0?3:-.8;this._px(e,r,l,o,c,3.7,.8,.8,t.coat),this._px(e,r,l,o,s>0?3.7:-1.5,3.9,.8,.75,x)}if(f&&this._px(e,r,l,o,s>0?-1:0,2,4,1,f),this._px(e,r,l,o,0,1,3,1.1,v),this._px(e,r,l,o,s>0?2:0,1,1,1,b),t.hat==="beanie_r"?this._px(e,r,l,o,0,0,3,1,"#ef4444"):t.hat==="beanie_g"?this._px(e,r,l,o,0,0,3,1,"#71717a"):t.hat==="party"?(this._px(e,r,l,o,.4,0,2.2,1,"#3b82f6"),this._px(e,r,l,o,.9,-.9,1.2,.9,"#ec4899"),this._px(e,r,l,o,1.2,-1.5,.6,.6,"#facc15")):t.hat==="nonla"?(this._px(e,r,l,o,-.8,.2,4.6,.8,"#eab308"),this._px(e,r,l,o,.2,-.5,2.6,.7,"#facc15"),this._px(e,r,l,o,1.1,-1.1,.8,.6,"#fde047")):t.hat==="cap"?(this._px(e,r,l,o,0,0,3,1,"#27272a"),this._px(e,r,l,o,s>0?2.4:-1,.4,1.6,.6,"#3f3f46")):t.hat==="witch"&&(this._px(e,r,l,o,-.7,.3,4.4,.7,"#581c87"),this._px(e,r,l,o,.3,-.7,2.4,1,"#6b21a8"),this._px(e,r,l,o,.9,-1.5,1.2,.8,"#7e22ce")),t.item==="camera"&&t.pose!=="photo")this._px(e,r,l,o,.7,3.5,1.7,1.1,"#18181b"),this._px(e,r,l,o,1.3,3.8,.5,.5,"#fafafa");else if(t.item==="flag"){const c=s>0?3.2:-1.2;this._px(e,r,l,o,c,.4,.35,3.8,"#d4d4d8"),this._px(e,r,l,o,s>0?c+.35:c-2.2,.4,2.2,1.5,"#dc2626"),this._px(e,r,l,o,s>0?c+1.15:c-1.4,.85,.6,.6,"#facc15")}else if(t.item==="lantern"){const c=s>0?3.3:-1.3;this._px(e,r,l,o,c,2.4,.3,1.4,"#d4d4d8"),this._px(e,r,l,o,c-.5,3.4,1.3,1.3,"#f59e0b"),this._px(e,r,l,o,c-.2,3.7,.7,.7,"#fef08a")}else if(t.item==="flower"){const c=s>0?3.2:-1.1;this._px(e,r,l,o,c,2.8,.35,1.4,"#16a34a"),this._px(e,r,l,o,c-.3,2,1,.9,"#f43f5e")}else if(t.item==="lixi"){const c=s>0?3.1:-1.1;this._px(e,r,l,o,c,3,1,1.4,"#dc2626"),this._px(e,r,l,o,c+.3,3.4,.4,.4,"#facc15")}else if(t.item==="sign"){const c=s>0?3.1:-1.7;this._px(e,r,l,o,c+.6,2.4,.35,2.4,"#a1a1aa"),this._px(e,r,l,o,c-.2,1.2,2,1.3,"#fafafa"),this._px(e,r,l,o,c+.1,1.6,1.4,.5,"#18181b")}t.emote&&t.emote!=="none"&&this._drawEmote(e,a,l-1.2*o,o*.85,t.emote,d)},_drawBus(e,a,n,o,t,d){if(!t||t.livery==="none")return;const s=t.livery,i=s==="ev",p=s==="central",r=i?"#84cc16":p?"#eab308":"#0ea5e9",l=i?"#a3e635":p?"#f4f4f5":"#0ea5e9",v=i?"#0f766e":p?"#eab308":"#1d4ed8",b=a-7*o,h=n-7*o;if(e.save(),t.dir==="right"&&(e.translate(a*2,0),e.scale(-1,1)),t.headlight){const x=e.createLinearGradient(b,h+4.8*o,b-6*o,h+4.8*o);x.addColorStop(0,d?"rgba(251, 191, 36, 0.24)":"rgba(245, 158, 11, 0.16)"),x.addColorStop(1,"rgba(251, 191, 36, 0)"),e.fillStyle=x,e.beginPath(),e.moveTo(b,h+4.2*o),e.lineTo(b-6*o,h+3*o),e.lineTo(b-6*o,h+6.4*o),e.lineTo(b,h+5.3*o),e.closePath(),e.fill()}this._px(e,b,h,o,1,0,12,1,r),i||this._px(e,b,h,o,4,0,4,1,p?"#d4d4d8":"#38bdf8"),this._px(e,b,h,o,0,1,14,2,"#09090b"),this._px(e,b,h,o,13,1,1,2,r);for(let x=2;x<=11;x+=2)this._px(e,b,h,o,x,1,1,1,"#52525b");i&&this._px(e,b,h,o,1,1,1,1,"#4ade80"),this._px(e,b,h,o,0,3,14,1,l),this._px(e,b,h,o,0,4,14,1.5,v),p?(this._px(e,b,h,o,1,4,5,1.2,"#0ea5e9"),this._px(e,b,h,o,5,3,5,1.2,"#0ea5e9"),this._px(e,b,h,o,9,3,4,1,"#0ea5e9")):(this._px(e,b,h,o,0,4,14,.45,"#ffffff"),i||(this._px(e,b,h,o,10,3,3,1,"#ffffff"),this._px(e,b,h,o,13,3,1,1,"#e0f2fe"))),this._px(e,b,h,o,0,4.3,1,1,"#fbbf24"),this._px(e,b,h,o,13,4.3,1,1,"#ef4444"),this._px(e,b,h,o,2,5.2,2.2,1.8,d?"#27272a":"#18181b"),this._px(e,b,h,o,9.8,5.2,2.2,1.8,d?"#27272a":"#18181b"),this._px(e,b,h,o,2.6,5.7,1,.8,"#d4d4d8"),this._px(e,b,h,o,10.4,5.7,1,.8,"#d4d4d8"),e.restore()},_drawProp(e,a,n,o,t,d){if(a==="tree"){const s=n-4.5*t,i=o-12*t;this._px(e,s,i,t,4,0,1,1,"#facc15"),this._px(e,s,i,t,3,1,3,2,"#22c55e"),this._px(e,s,i,t,2,3,5,2,"#16a34a"),this._px(e,s,i,t,1,5,7,2,"#22c55e"),this._px(e,s,i,t,0,7,9,2,"#15803d"),this._px(e,s,i,t,3,1,1,1,"#fafafa"),this._px(e,s,i,t,6,3,1,1,"#fafafa"),this._px(e,s,i,t,1,5,1,1,"#fafafa"),this._px(e,s,i,t,8,7,1,1,"#fafafa"),this._px(e,s,i,t,4,2,1,1,"#f43f5e"),this._px(e,s,i,t,3,4,1,1,"#fde047"),this._px(e,s,i,t,5,5,1,1,"#38bdf8"),this._px(e,s,i,t,2,7,1,1,"#f43f5e"),this._px(e,s,i,t,6,8,1,1,"#fde047"),this._px(e,s,i,t,3.5,9,2,3,"#92400e")}else if(a==="snowman"){const s=n-4*t,i=o-10*t;this._px(e,s,i,t,2.5,0,3,1.6,d?"#3f3f46":"#18181b"),this._px(e,s,i,t,2.5,1.1,3,.4,"#ef4444"),this._px(e,s,i,t,1.5,1.5,5,.8,d?"#52525b":"#18181b"),this._px(e,s,i,t,2,2.3,4,2.4,"#d4d4d8"),this._px(e,s,i,t,2.4,2.3,3.2,2.4,"#fafafa"),this._px(e,s,i,t,2.8,3,.6,.6,"#09090b"),this._px(e,s,i,t,4.6,3,.6,.6,"#09090b"),this._px(e,s,i,t,3.6,3.6,1.4,.6,"#f97316"),this._px(e,s,i,t,2,4.7,4,.8,"#ef4444"),this._px(e,s,i,t,5,5.5,.9,1.2,"#ef4444"),this._px(e,s,i,t,1,5.5,6,4.2,"#d4d4d8"),this._px(e,s,i,t,1.5,5.5,5,4.2,"#fafafa"),this._px(e,s,i,t,3.7,6.6,.6,.6,"#18181b"),this._px(e,s,i,t,3.7,8,.6,.6,"#18181b"),this._px(e,s,i,t,0,6.2,1.2,.5,"#a16207"),this._px(e,s,i,t,6.8,6.2,1.2,.5,"#a16207")}else if(a==="tet_tree"){const s=n-4*t,i=o-11*t;this._px(e,s,i,t,2.5,8.5,3,2.5,"#dc2626"),this._px(e,s,i,t,2.2,8.2,3.6,.6,"#facc15"),this._px(e,s,i,t,3.5,3,1,5.5,"#78350f"),this._px(e,s,i,t,1.5,4,5,.8,"#78350f"),this._px(e,s,i,t,2,2,4,.8,"#78350f"),[[1,3,"#facc15"],[2.5,1,"#f472b6"],[4.5,1.2,"#facc15"],[6,3.2,"#f472b6"],[3.5,.2,"#facc15"],[1.8,5,"#fde047"],[5.5,4.8,"#f472b6"]].forEach(([p,r,l])=>{this._px(e,s,i,t,p,r,1.3,1.3,l)})}else if(a==="cake"){const s=n-3.5*t,i=o-6*t;this._px(e,s,i,t,.5,3.5,6,2.5,"#f4f4f5"),this._px(e,s,i,t,.5,3.5,6,.8,"#f43f5e"),this._px(e,s,i,t,1.5,1.6,4,2,"#fde68a"),this._px(e,s,i,t,1.5,1.6,4,.6,"#ec4899"),this._px(e,s,i,t,2.4,.4,.5,1.2,"#38bdf8"),this._px(e,s,i,t,4.1,.4,.5,1.2,"#38bdf8"),this._px(e,s,i,t,2.4,-.3,.5,.6,"#facc15"),this._px(e,s,i,t,4.1,-.3,.5,.6,"#facc15")}else if(a==="bus_stop"){const s=n-3*t,i=o-11*t;this._px(e,s,i,t,.4,.4,1.1,10.6,"#71717a"),this._px(e,s,i,t,.4,.4,.35,10.6,"#a1a1aa"),this._px(e,s,i,t,1.5,1.4,.6,.8,"#52525b"),this._px(e,s,i,t,1.5,4.6,.6,.8,"#52525b"),this._px(e,s,i,t,2,.4,4.8,5.8,"#1e3a8a"),this._px(e,s,i,t,2.3,.7,4.2,5.2,"#1d4ed8"),this._px(e,s,i,t,3.2,1.2,2.4,.45,"#ffffff"),[2.2,3.4,4.6].forEach((p,r)=>{this._px(e,s,i,t,2.7,p,.55,.55,"#ffffff"),this._px(e,s,i,t,3.5,p+.08,r===2?2.1:2.6,.38,"#dbeafe")})}else if(a==="lamp"){const s=n-2*t,i=o-12*t;this._px(e,s,i,t,1.6,1.5,.7,10.5,"#52525b"),this._px(e,s,i,t,.4,1,3.2,.7,"#71717a"),this._px(e,s,i,t,.6,1.7,1.2,1,"#fde047");const p=e.createRadialGradient(s+1.2*t,i+2.2*t,4,s+1.2*t,i+2.2*t,5*t);p.addColorStop(0,"rgba(253, 224, 71, 0.22)"),p.addColorStop(1,"rgba(253, 224, 71, 0)"),e.fillStyle=p,e.fillRect(s-4*t,i-2*t,10*t,10*t)}},_drawWeather(e,a,n,o,t,d,s){if(!d||d==="none")return;const i=[[.08,.1,6],[.16,.22,4],[.25,.09,6],[.34,.18,4],[.43,.11,8],[.52,.24,4],[.61,.08,6],[.71,.19,4],[.81,.1,6],[.91,.22,4],[.12,.36,4],[.3,.32,6],[.49,.38,4],[.67,.31,6],[.87,.37,4],[.22,.48,4],[.57,.46,4],[.78,.5,6]];d==="snow"?i.forEach(([p,r,l],v)=>{e.fillStyle=s?`rgba(250,250,250,${.25+v%4*.1})`:`rgba(161,161,170,${.3+v%4*.1})`,e.fillRect(a+o*p,n+t*r,l,l)}):d==="stars"?i.forEach(([p,r,l],v)=>{e.fillStyle=v%3===0?"#fde047":s?"rgba(250,250,250,0.45)":"rgba(113,113,122,0.35)",e.fillRect(a+o*p,n+t*r,l*.75,l*.75)}):d==="firework"?[[.22,.24,"#f43f5e"],[.54,.18,"#facc15"],[.8,.26,"#38bdf8"]].forEach(([r,l,v])=>{const b=a+o*r,h=n+t*l;for(let x=0;x<8;x++){const _=x*Math.PI/4;e.fillStyle=v,e.fillRect(b+Math.cos(_)*26,h+Math.sin(_)*26,6,6),e.fillRect(b+Math.cos(_)*44,h+Math.sin(_)*44,4,4)}e.fillStyle="#fafafa",e.fillRect(b-3,h-3,6,6)}):d==="petals"?i.forEach(([p,r,l],v)=>{e.fillStyle=v%2===0?"#f472b6":"#facc15",e.fillRect(a+o*p,n+t*r,l+2,l*.6)}):d==="rain"&&(e.fillStyle=s?"rgba(148,163,184,0.35)":"rgba(113,113,122,0.3)",i.forEach(([p,r])=>{e.fillRect(a+o*p,n+t*r,3,18)}))},render(){const e=document.getElementById("ps-canvas");if(!e)return;const a=this.state,n=j[a.format]||j["1:1"];(e.width!==n.w||e.height!==n.h)&&(e.width=n.w,e.height=n.h);const o=document.getElementById("ps-dim-badge");o&&(o.textContent=`${n.w}\xD7${n.h}`);const t=e.getContext("2d"),d=n.w,s=n.h,i=a.theme==="dark";t.imageSmoothingEnabled=!1;const p=i?"#09090b":"#f4f4f5",r=i?"#101013":"#ffffff",l=i?"#18181b":"#fafafa",v=i?"#27272a":"#e4e4e7",b=i?"#fafafa":"#09090b",h=i?"#e4e4e7":"#3f3f46",x=i?"#a1a1aa":"#71717a";t.fillStyle=p,t.fillRect(0,0,d,s),t.fillStyle=i?"rgba(255,255,255,0.03)":"rgba(9,9,11,0.03)";for(let u=24;u<d;u+=36)for(let g=24;g<s;g+=36)t.fillRect(u,g,2,2);const _=a.boardingPass?48:0,f=_,c=_,m=d-_*2,P=s-_*2,S=f+(d>=1600?64:44),L=m-(d>=1600?128:88),A=a.boardingPass?36:0;t.save(),A>0?this._roundRect(t,f,c,m,P,A):(t.beginPath(),t.rect(f,c,m,P)),t.fillStyle=r,t.fill(),t.clip();const F=a.showLogo||a.headerRight&&a.headerRight.trim(),O=F?92:0;if(F){const u=c+O/2;if(a.showLogo){const g=this._logos[a.theme];if(g){const R=g.height/g.width*280;t.imageSmoothingEnabled=!0,t.drawImage(g,S-8,u-R/2,280,R),t.imageSmoothingEnabled=!1}else t.fillStyle=b,t.font='900 28px "Be Vietnam Pro", sans-serif',t.fillText("VNBUSARCHIVE",S,u+10)}a.headerRight&&a.headerRight.trim()&&(t.textAlign="right",t.fillStyle=x,t.font='700 22px "JetBrains Mono", ui-monospace, monospace',t.fillText(a.headerRight.trim(),f+m-(S-f),u+8),t.textAlign="left"),t.fillStyle=i?"rgba(255,255,255,0.08)":"#e4e4e7",t.fillRect(f,c+O,m,2)}const B=c+P-96,N=!!(a.body&&a.body.trim()),U=d>=1600?28:24,G=d>=1600?46:42;let M=[];if(N){t.font=`500 ${U}px "Be Vietnam Pro", sans-serif`;const u=L-72;a.body.trim().split(`
`).forEach($=>{const R=$.split(/\s+/);let C="";R.forEach(J=>{const oe=C?`${C} ${J}`:J;t.measureText(oe).width>u&&C?(M.push(C),C=J):C=oe}),C&&M.push(C)})}const I=N?Math.max(136,M.length*G+66):0,X=N?B-36-I:B,y=c+O+(F?2:0),pe=N?X-22:B-20,k=Math.max(280,pe-y),T=t.createLinearGradient(0,y,0,y+k);i?(T.addColorStop(0,"#09090b"),T.addColorStop(.6,"#131318"),T.addColorStop(1,"#101013")):(T.addColorStop(0,"#f4f4f5"),T.addColorStop(.65,"#fafafa"),T.addColorStop(1,"#ffffff")),t.fillStyle=T,t.fillRect(f,y,m,k),this._drawWeather(t,f,y,m,k,a.weather,i);const ee=!!(a.title&&a.title.trim()),W=!!(a.badge&&a.badge.trim()),ce=(ee?110:24)+(W?56:0),w=y+k-ce-38;t.fillStyle=v,t.fillRect(f,w,m,4),a.groundSnow&&(t.fillStyle=i?"rgba(250,250,250,0.14)":"rgba(255,255,255,0.95)",t.fillRect(f,w-4,m,4),t.fillStyle=i?"rgba(250,250,250,0.82)":"#ffffff",t.fillRect(f+m*.05,w-6,m*.14,6),t.fillRect(f+m*.77,w-6,m*.18,6));const K=Math.round(Math.min(m/62,k/28)),he=Math.max(10,Math.min(18,K)),H=Math.max(10,Math.min(18,Math.round(K*.92))),be=Math.max(12,Math.min(22,Math.round(K*1.15)));D.forEach(u=>{const g=a.props[u.id];g&&g.on&&this._drawProp(t,u.id,f+m*(g.x/100),w,he,i)}),this._drawBus(t,f+m*(a.bus.x/100),w,be*(a.bus.scale||1),a.bus,i);const Y=f+m*(a.npc1.x/100),q=f+m*(a.npc2.x/100);if(this._drawNpc(t,Y,w,H*(a.npc1.scale||1),a.npc1,i),this._drawNpc(t,q,w,H*(a.npc2.scale||1),a.npc2,i),a.centerEmote&&a.centerEmote!=="none"&&(a.npc1.on||a.npc2.on)){const u=a.npc1.on&&a.npc2.on?(Y+q)/2:a.npc1.on?Y:q,g=w-8.5*H;if(a.centerEmote==="heart"&&i){const $=t.createRadialGradient(u,g-20,6,u,g-20,120);$.addColorStop(0,"rgba(244, 63, 94, 0.16)"),$.addColorStop(1,"rgba(244, 63, 94, 0)"),t.fillStyle=$,t.fillRect(f,y,m,k)}this._drawEmote(t,u,g,H,a.centerEmote,i)}const V=t.createLinearGradient(0,w+4,0,y+k);if(V.addColorStop(0,i?"rgba(16,16,19,0.2)":"rgba(255,255,255,0.2)"),V.addColorStop(.5,i?"rgba(16,16,19,0.92)":"rgba(255,255,255,0.94)"),V.addColorStop(1,r),t.fillStyle=V,t.fillRect(f,w+4,m,y+k-(w+4)),ee){const u=W?y+k-76:y+k-28;t.fillStyle=b;let g=d>=1600?74:64;for(t.font=`900 ${g}px "Be Vietnam Pro", sans-serif`;g>34&&t.measureText(a.title.trim()).width>L;)g-=2,t.font=`900 ${g}px "Be Vietnam Pro", sans-serif`;t.fillText(a.title.trim(),S,u)}if(W){const u=a.badge.trim();t.font='700 20px "JetBrains Mono", ui-monospace, monospace';const g=t.measureText(u).width+38,$=y+k-52;this._roundRect(t,S,$,g,42,12),t.fillStyle=l,t.fill(),t.strokeStyle=i?"#3f3f46":"#d4d4d8",t.lineWidth=2,t.stroke(),t.fillStyle=h,t.fillText(u,S+19,$+28)}if(N){this._roundRect(t,S,X,L,I,22),t.fillStyle=l,t.fill(),t.strokeStyle=v,t.lineWidth=2,t.stroke(),t.fillStyle=h,t.font=`500 ${U}px "Be Vietnam Pro", sans-serif`;const u=M.length*G,g=X+(I-u)/2+U+4;M.forEach(($,R)=>t.fillText($,S+36,g+R*G))}a.boardingPass?(t.save(),t.strokeStyle=i?"#3f3f46":"#d4d4d8",t.lineWidth=3,t.setLineDash([12,10]),t.beginPath(),t.moveTo(f+30,B),t.lineTo(f+m-30,B),t.stroke(),t.restore()):(t.fillStyle=v,t.fillRect(S,B,L,2));const te=c+P-38;t.fillStyle=x,t.font='600 23px "Be Vietnam Pro", sans-serif',t.fillText(a.footerLeft||"",S,te),t.textAlign="right",t.fillStyle=b,t.font='700 23px "JetBrains Mono", ui-monospace, monospace',t.fillText(a.footerRight||"",f+m-(S-f),te),t.textAlign="left",t.restore(),a.boardingPass&&(this._roundRect(t,f,c,m,P,A),t.strokeStyle=v,t.lineWidth=3,t.stroke(),[f,f+m].forEach(u=>{t.beginPath(),t.arc(u,B,20,0,Math.PI*2),t.fillStyle=p,t.fill()}))},downloadPoster(){const e=document.getElementById("ps-canvas");e&&e.toBlob(a=>{if(!a)return;const n=URL.createObjectURL(a),o=document.createElement("a");o.href=n,o.download=`VNBUSARCHIVE-Poster-${this.state.format.replace(":","x")}-${Date.now()}.png`,document.body.appendChild(o),o.click(),o.remove(),setTimeout(()=>URL.revokeObjectURL(n),1e3),app.ui&&app.ui.showToast&&app.ui.showToast("\u0110\xE3 t\u1EA3i \u1EA3nh poster v\u1EC1 m\xE1y.","success")},"image/png")},async copyPoster(e){const a=document.getElementById("ps-canvas");if(!a)return;const n=e&&e.nodeType===1?e:document.getElementById("ps-copy-btn");try{const o=await new Promise(t=>a.toBlob(t,"image/png"));if(!o)throw new Error("no_blob");await navigator.clipboard.write([new ClipboardItem({"image/png":o})]),app.utils&&app.utils.flashCopiedButton&&app.utils.flashCopiedButton(n,2e3)}catch{app.ui&&app.ui.showToast&&app.ui.showToast("Tr\xECnh duy\u1EC7t kh\xF4ng h\u1ED7 tr\u1EE3 sao ch\xE9p \u1EA3nh tr\u1EF1c ti\u1EBFp, h\xE3y d\xF9ng n\xFAt T\u1EA3i Poster PNG.","error")}},exportSprite(e){const n=this.state.theme==="dark",o=document.createElement("canvas");let t=240,d=336;e==="couple"?(t=432,d=360):e==="bus"&&(t=480,d=240),o.width=t,o.height=d;const s=o.getContext("2d");s.imageSmoothingEnabled=!1,e==="npc1"?this._drawNpc(s,t/2,d-48,24,{...this.state.npc1,on:!0},n):e==="npc2"?this._drawNpc(s,t/2,d-48,24,{...this.state.npc2,on:!0},n):e==="couple"?(this._drawNpc(s,t/2-72,d-48,24,{...this.state.npc1,on:!0},n),this._drawNpc(s,t/2+72,d-48,24,{...this.state.npc2,on:!0},n),this.state.centerEmote&&this.state.centerEmote!=="none"&&this._drawEmote(s,t/2,d-10.5*24,24,this.state.centerEmote,n)):e==="bus"&&this._drawBus(s,t/2,d-1.5*24,24,{...this.state.bus,livery:this.state.bus.livery==="none"?"hanoibus":this.state.bus.livery},n),o.toBlob(i=>{if(!i)return;const p=URL.createObjectURL(i),r=document.createElement("a");r.href=p,r.download=`VNBA-Sprite-${e}.png`,document.body.appendChild(r),r.click(),r.remove(),setTimeout(()=>URL.revokeObjectURL(p),1e3),app.ui&&app.ui.showToast&&app.ui.showToast("\u0110\xE3 xu\u1EA5t sprite PNG trong su\u1ED1t.","success")},"image/png")}};window.app.posterStudio=de})();
