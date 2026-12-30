(function(){"use strict";const g="vnba-route-recap-page-root",_t="vnba-route-recap-style",r={isActive:!1,year:2026,slides:[],idx:0,data:null,timerId:null,remainingMs:10200,slideStartedAt:0,paused:!1,holdTimer:null,justLockedPause:!1,touchStartX:0,touchStartY:0,keyHandler:null,countRafs:[],rouletteTimers:[]};function It(){return new Date(Date.now()+7*36e5)}function $t(){const t=It(),n=t.getUTCFullYear();return t.getUTCMonth()+1===1?n-1:n}function ae(){const t=It(),n=t.getUTCMonth()+1,l=t.getUTCDate();return n===12&&l>=15||n===1&&l<=10}function At(t){const n=t||$t();return`VNBA Route '${String(n).slice(-2)}`}function m(t){return new Intl.NumberFormat("vi-VN").format(Number(t)||0)}function w(t){return window.app&&app.utils&&app.utils.escapeHtml?app.utils.escapeHtml(String(t??"")):String(t??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;")}function O(t){return window.app&&app.utils&&app.utils.escapeAttr?app.utils.escapeAttr(String(t??"")):w(t)}function Q(){const t=document.getElementById("route-recap-view");return!!(r.isActive&&t&&t.classList.contains("active"))}function ne(){const t=document.getElementById(_t);t&&t.remove();const n=document.createElement("style");n.id=_t,n.textContent=`
            @keyframes vnbaRecapReveal {
                0%   { opacity: 0; transform: translateY(18px); filter: blur(4px); }
                100% { opacity: 1; transform: none; filter: none; }
            }
            @keyframes vnbaRecapScaleIn {
                0%   { opacity: 0; transform: scale(0.94) translateY(12px); filter: blur(3px); }
                100% { opacity: 1; transform: none; filter: none; }
            }
            @keyframes vnbaRecapKenBurns {
                0%   { transform: scale(1.02) translate3d(0, 0, 0); }
                100% { transform: scale(1.13) translate3d(-1.5%, -1.5%, 0); }
            }
            @keyframes vnbaRecapLineDraw {
                0%   { transform: scaleX(0); opacity: 0.3; }
                100% { transform: scaleX(1); opacity: 1; }
            }
            @keyframes vnbaRecapBarRise {
                0%   { transform: scaleY(0); opacity: 0.2; }
                100% { transform: scaleY(1); opacity: 1; }
            }
            @keyframes vnbaRecapProgress {
                from { width: 0%; }
                to   { width: 100%; }
            }
            #${g} .recap-kenburns {
                animation: vnbaRecapKenBurns 11s ease-out forwards;
                will-change: transform;
            }
            @keyframes vnbaRecapBoom {
                0%   { opacity: 0; transform: scale(0.82) translateY(22px); filter: blur(10px); }
                62%  { opacity: 1; transform: scale(1.035) translateY(-2px); filter: blur(0); }
                100% { opacity: 1; transform: none; filter: none; }
            }
            @keyframes vnbaRecapBgUnblur {
                0%   { filter: blur(18px) brightness(0.42); transform: scale(1.12); }
                100% { filter: none; transform: scale(1.04); }
            }
            @keyframes vnbaRecapTeaseDots {
                0%, 100% { opacity: 0.35; }
                50%      { opacity: 1; }
            }
            @keyframes vnbaRecapSlotLock {
                0%   { transform: scale(0.95); }
                52%  { transform: scale(1.045); }
                100% { transform: none; }
            }
            @keyframes vnbaRecapSlotSheen {
                0%   { transform: translateX(-140%) skewX(-22deg); }
                100% { transform: translateX(260%) skewX(-22deg); }
            }
            #${g} .recap-slot-shell {
                position: relative;
                overflow: hidden;
                display: inline-block;
                max-width: 100%;
                border-radius: 14px;
                padding: 10px 18px;
                background: rgba(9, 9, 11, 0.72);
                border: 1.5px solid rgba(255, 255, 255, 0.22);
                color: #fafafa;
                box-shadow: 0 8px 24px rgba(0, 0, 0, 0.35);
                transition: background-color 0.38s cubic-bezier(0.16, 1, 0.3, 1),
                            border-color 0.38s cubic-bezier(0.16, 1, 0.3, 1),
                            color 0.32s ease,
                            box-shadow 0.38s ease;
            }
            #${g} .recap-slot-shell.is-block {
                display: block;
                width: 100%;
            }
            #${g} .recap-slot-shell.is-locked {
                background: #fafafa;
                border-color: #fafafa;
                color: #09090b;
                box-shadow: 0 16px 40px rgba(0, 0, 0, 0.55);
                animation: vnbaRecapSlotLock 0.46s cubic-bezier(0.16, 1, 0.3, 1) both;
            }
            #${g} .recap-slot-shell.is-locked * {
                color: #09090b !important;
            }
            #${g} .recap-slot-shell.is-locked::after {
                content: '';
                position: absolute;
                top: 0;
                bottom: 0;
                left: 0;
                width: 44%;
                background: linear-gradient(90deg, transparent, rgba(255,255,255,0.65), transparent);
                pointer-events: none;
                animation: vnbaRecapSlotSheen 0.9s cubic-bezier(0.22, 1, 0.36, 1) 0.04s both;
            }
            #${g} .recap-reel-window {
                overflow: hidden;
                position: relative;
                display: block;
                -webkit-mask-image: linear-gradient(180deg, transparent 0%, #000 18%, #000 82%, transparent 100%);
                mask-image: linear-gradient(180deg, transparent 0%, #000 18%, #000 82%, transparent 100%);
            }
            #${g} .recap-reel-track {
                display: flex;
                flex-direction: column;
                will-change: transform;
                transform: translate3d(0, 0, 0);
            }
            #${g} .recap-reel-item {
                display: flex;
                align-items: center;
                flex-shrink: 0;
                width: 100%;
                overflow: hidden;
            }
            #${g} .recap-bg-unblur {
                animation: vnbaRecapBgUnblur 1.1s cubic-bezier(0.16, 1, 0.3, 1) 2.2s both;
            }
            #${g} .recap-tease {
                animation: vnbaRecapReveal 0.6s cubic-bezier(0.16, 1, 0.3, 1) 0.05s both;
            }
            #${g} .recap-boom {
                animation: vnbaRecapBoom 0.95s cubic-bezier(0.16, 1, 0.3, 1) var(--delay, 1.1s) both;
            }
            #${g} .recap-after {
                animation: vnbaRecapReveal 0.72s cubic-bezier(0.16, 1, 0.3, 1) var(--delay, 1.85s) both;
            }
            #${g} .recap-s1 { animation: vnbaRecapReveal 0.45s cubic-bezier(0.16, 1, 0.3, 1) 0s both; }
            #${g} .recap-s2 { animation: vnbaRecapReveal 0.55s cubic-bezier(0.16, 1, 0.3, 1) 0.25s both; }
            #${g} .recap-s3 { animation: vnbaRecapReveal 0.60s cubic-bezier(0.16, 1, 0.3, 1) 0.55s both; }
            #${g} .recap-s4 { animation: vnbaRecapReveal 0.62s cubic-bezier(0.16, 1, 0.3, 1) 0.85s both; }
            #${g} .recap-s5 { animation: vnbaRecapReveal 0.65s cubic-bezier(0.16, 1, 0.3, 1) 1.15s both; }
            #${g} .recap-scale-in { animation: vnbaRecapScaleIn 0.7s cubic-bezier(0.16, 1, 0.3, 1) var(--delay, 0.1s) both; }
            #${g} .recap-line-draw {
                transform-origin: left center;
                animation: vnbaRecapLineDraw 1.25s cubic-bezier(0.22, 1, 0.36, 1) 0.55s both;
            }
            #${g} .recap-chart-bar {
                transform-origin: bottom center;
                animation: vnbaRecapBarRise 0.95s cubic-bezier(0.16, 1, 0.3, 1) var(--bar-delay, 0.4s) both;
            }
            #${g} .recap-hbar {
                transform-origin: left center;
                animation: vnbaRecapLineDraw 1.05s cubic-bezier(0.16, 1, 0.3, 1) var(--bar-delay, 0.35s) both;
            }
            #${g} .recap-bar-fill.is-running {
                animation: vnbaRecapProgress 10200ms linear forwards;
            }
            @keyframes vnbaRecapBgFadeIn {
                0%   { opacity: 0; }
                100% { opacity: 1; }
            }
            @keyframes vnbaRecapActionsIn {
                0%   { opacity: 0; transform: translateY(8px); }
                100% { opacity: 1; transform: none; }
            }
            #${g} .recap-bg-layer {
                position: absolute;
                inset: 0;
                background: #09090b;
                transform: translateZ(0);
                animation: vnbaRecapBgFadeIn 0.32s ease-out both;
            }
            #${g} .recap-bg-old .recap-kenburns {
                animation-play-state: paused !important;
            }
            #${g} .recap-slide-in-fade {
                animation: vnbaRecapBgFadeIn 0.28s ease-out forwards;
            }
            #${g} .recap-actions-in {
                animation: vnbaRecapActionsIn 0.32s cubic-bezier(0.16, 1, 0.3, 1) both;
            }
            #${g} #vnba-recap-stage {
                transition: transform 0.34s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.34s ease;
                transform: scale(1);
                will-change: transform;
            }
            #${g} #vnba-recap-stage.recap-paused {
                transform: scale(0.962);
            }
            #${g} .recap-paused * {
                animation-play-state: paused !important;
            }
            #${g} .recap-glass {
                background: rgba(24, 24, 27, 0.72) !important;
                -webkit-backdrop-filter: blur(16px);
                backdrop-filter: blur(16px);
                border: 1px solid rgba(255, 255, 255, 0.14);
            }
            #${g} .recap-track {
                height: 6px;
                width: 100%;
                border-radius: 9999px;
                background: rgba(255, 255, 255, 0.14) !important;
                overflow: hidden;
            }
            #${g} .recap-bar-peak { background: #fafafa !important; }
            #${g} .recap-bar-active { background: rgba(255, 255, 255, 0.42) !important; }
            #${g} .recap-bar-empty { background: rgba(255, 255, 255, 0.12) !important; }
            #${g} .recap-progress-track { background: rgba(255, 255, 255, 0.24) !important; }
            #${g} .recap-progress-fill { background: #ffffff !important; }
            #${g} .recap-stage-auto {
                height: auto !important;
                min-height: 0 !important;
                max-height: none !important;
            }
            #${g} .recap-stack-2 { display: flex; flex-direction: column; gap: 8px; }
            #${g} .recap-stack-3 { display: flex; flex-direction: column; gap: 12px; }
            #${g} .recap-stack-4 { display: flex; flex-direction: column; gap: 16px; }
            #${g} .recap-plate-badge {
                display: inline-flex;
                align-items: center;
                padding: 8px 18px;
                border-radius: 10px;
                border: 2px solid rgba(250, 250, 250, 0.85);
                background: rgba(9, 9, 11, 0.82);
                -webkit-backdrop-filter: blur(12px);
                backdrop-filter: blur(12px);
                box-shadow: 0 12px 32px rgba(0, 0, 0, 0.55), inset 0 1px 0 rgba(255, 255, 255, 0.2);
            }
            #${g} .recap-grain {
                background-image: radial-gradient(rgba(255,255,255,0.06) 1px, transparent 0);
                background-size: 18px 18px;
            }
            #${g} .recap-ticket-cut {
                position: relative;
                border-top: 1px dashed rgba(255, 255, 255, 0.2);
            }
            #${g} .recap-ticket-cut::before,
            #${g} .recap-ticket-cut::after {
                content: '';
                position: absolute;
                top: -9px;
                width: 18px;
                height: 18px;
                border-radius: 9999px;
                background: #09090b;
                border: 1px solid rgba(255, 255, 255, 0.14);
            }
            #${g} .recap-ticket-cut::before { left: -10px; }
            #${g} .recap-ticket-cut::after  { right: -10px; }
        `,document.head.appendChild(n)}function se(t){const n=String(t||"").trim();if(!n||n==="---"||n.toLowerCase()==="n/a")return null;const l=n.split(",").map(d=>d.trim()).filter(Boolean);return l.length>0?l[l.length-1]:n}function le(t){if(t.totalPhotos===0)return t.commentsWritten>=10?{title:"C\xE2y B\xECnh Lu\u1EADn S\xF4i N\u1ED5i",desc:"Lu\xF4n g\xF3p ti\u1EBFng n\xF3i v\xE0 ti\u1EBFp l\u1EEDa cho c\xE1c t\xE1c gi\u1EA3 tr\xEAn VNBUSARCHIVE."}:t.likesGiven>=20?{title:"Ng\u01B0\u1EDDi \u1EE6ng H\u1ED9 Nhi\u1EC7t Th\xE0nh",desc:"Kh\xF4ng b\u1ECF l\u1EE1 khung h\xECnh \u0111\u1EB9p n\xE0o v\xE0 lu\xF4n c\u1ED5 v\u0169 h\u1EBFt m\xECnh cho c\u1ED9ng \u0111\u1ED3ng."}:{title:"H\xE0nh Kh\xE1ch \u0110\u1ED3ng H\xE0nh",desc:"C\xF9ng d\xF5i theo t\u1EEBng chuy\u1EBFn xe v\xE0 \u1EE7ng h\u1ED9 c\u1ED9ng \u0111\u1ED3ng su\u1ED1t n\u0103m qua."};const n=(t.topOperator?.name||"").toLowerCase(),l=(t.topModel?.name||"").toLowerCase();return t.totalPhotos>=150?{title:"Nh\xE0 L\u01B0u Tr\u1EEF Huy\u1EC1n Tho\u1EA1i",desc:"\u0110\xF3ng g\xF3p kho t\u01B0 li\u1EC7u kh\u1ED5ng l\u1ED3 cho c\u1ED9ng \u0111\u1ED3ng y\xEAu xe bu\xFDt Vi\u1EC7t Nam."}:t.firstSpotCount>=10&&t.uniquePlatesCount>0&&t.firstSpotCount/t.uniquePlatesCount>=.4?{title:"Ng\u01B0\u1EDDi Ti\xEAn Phong",desc:"Chuy\xEAn gia s\u0103n xe m\u1EDBi - lu\xF4n l\xE0 ng\u01B0\u1EDDi \u0111\u1EA7u ti\xEAn \u0111\u01B0a nh\u1EEFng bi\u1EC3n s\u1ED1 m\u1EDBi l\xEAn b\u1EA3n \u0111\u1ED3 VNBA."}:t.uniqueCitiesCount>=15?{title:"L\u1EEF Kh\xE1ch Xuy\xEAn Vi\u1EC7t",desc:`D\u1EA5u ch\xE2n v\xE0 \u1ED1ng k\xEDnh c\u1EE7a b\u1EA1n \u0111\xE3 \u0111i qua ${t.uniqueCitiesCount} \u0111\u1ECBa \u0111i\u1EC3m kh\xE1c nhau trong n\u0103m qua.`}:t.borrowedCount>=5?{title:"Th\u1EE3 S\u0103n T\u0103ng C\u01B0\u1EDDng",desc:"C\xF3 duy\xEAn \u0111\u1EB7c bi\u1EC7t v\u1EDBi nh\u1EEFng chuy\u1EBFn xe m\u01B0\u1EE3n tuy\u1EBFn hi\u1EBFm g\u1EB7p tr\xEAn ph\u1ED1."}:n.includes("vinbus")||n.includes("\u0111i\u1EC7n")||l.includes("ev")||l.includes("vinfast")||l.includes("kimlong")?{title:"Th\u1EE3 S\u0103n Xe \u0110i\u1EC7n",desc:"\u0110\xF3n \u0111\u1EA7u l\xE0n s\xF3ng giao th\xF4ng xanh tr\xEAn m\u1ECDi cung \u0111\u01B0\u1EDDng."}:n.includes("h\xE0 n\u1ED9i")||n.includes("transerco")||n.includes("hanoibus")?{title:"T\xEDn \u0110\u1ED3 Hanoibus",desc:"G\u1EAFn b\xF3 m\u1EADt thi\u1EBFt c\xF9ng nh\u1EEFng chuy\u1EBFn xe mang c\xE1nh chim H\xE0 N\u1ED9i."}:n.includes("futa")||n.includes("ph\u01B0\u01A1ng trang")||n.includes("samco")||n.includes("b\u1EA3o y\u1EBFn")||n.includes("s\xE0i g\xF2n")||n.includes("tp.hcm")||n.includes("hcm")?{title:"T\xEDn \u0110\u1ED3 Xe Bu\xFDt Ph\u01B0\u01A1ng Nam",desc:"S\xF4i n\u1ED5i c\xF9ng nh\u1ECBp s\u1ED1ng v\xE0 nh\u1EEFng tuy\u1EBFn xe bu\xFDt \u0111\u1EB7c tr\u01B0ng c\u1EE7a mi\u1EC1n Nam."}:l.includes("thaco")?{title:"Chi\u1EBFn Th\u1EA7n Thaco",desc:"\u1ED0ng k\xEDnh lu\xF4n \u01B0u \xE1i nh\u1EEFng chi\u1EBFc Thaco l\u0103n b\xE1nh kh\u1EAFp ph\u1ED1 ph\u01B0\u1EDDng."}:t.totalPhotos>=30?{title:"Tay M\xE1y B\u1EC1n B\u1EC9",desc:"Kh\xF4ng ng\u1EA1i n\u1EAFng m\u01B0a, ki\xEAn tr\xEC ghi l\u1EA1i t\u1EEBng kho\u1EA3nh kh\u1EAFc \u0111\u1EB9p tr\xEAn \u0111\u01B0\u1EDDng ph\u1ED1."}:t.totalViews>=5e3?{title:"T\xE1c Gi\u1EA3 Tri\u1EC7u View",desc:"Nh\u1EEFng g\xF3c m\xE1y c\u1EE7a b\u1EA1n lu\xF4n thu h\xFAt s\u1EF1 ch\xFA \xFD l\u1EDBn t\u1EEB c\u1ED9ng \u0111\u1ED3ng."}:t.totalPhotos>=5&&t.weekendPct>=55?{title:"C\xFA S\u0103n Cu\u1ED1i Tu\u1EA7n",desc:"Cu\u1ED1i tu\u1EA7n n\xE0o c\u0169ng x\xE1ch m\xE1y ra \u0111\u01B0\u1EDDng ghi l\u1EA1i nh\u1EEFng chuy\u1EBFn xe \u0111\u1EB9p nh\u1EA5t."}:{title:"Ng\u01B0\u1EDDi Ghi S\u1EED \u0110\u01B0\u1EDDng Ph\u1ED1",desc:"M\u1ED7i b\u1EE9c \u1EA3nh l\xE0 m\u1ED9t d\u1EA5u m\u1ED1c \u0111\xE1ng nh\u1EDB trong kho l\u01B0u tr\u1EEF VNBUSARCHIVE."}}async function ie(t){const n=app.user?.id;if(!n)throw new Error("Vui l\xF2ng \u0111\u0103ng nh\u1EADp \u0111\u1EC3 xem h\xE0nh tr\xECnh c\u1EE7a b\u1EA1n.");const l=`${t}-01-01T00:00:00.000Z`,d=`${t}-12-31T23:59:59.999Z`,{data:u,error:c}=await window.sb.from("photos").select("id, url, views, license_plate, operator, type, route_no, borrowed_route, location, camera_model, taken_at, created_at, is_documentary, vehicles(model)").eq("uploader_id",n).eq("status","approved").gte("created_at",l).lte("created_at",d).order("created_at",{ascending:!1}).limit(2e3);if(c)throw c;const a=Array.isArray(u)?u:[],e=a.map(p=>p.id),x=[...new Set(a.map(p=>(p.license_plate||"").trim()).filter(Boolean))],$={};let s=0,i=0;const o=[],y=[];for(let p=0;p<e.length;p+=250){const k=e.slice(p,p+250);o.push(window.sb.from("photo_likes").select("photo_id").in("photo_id",k)),y.push(window.sb.from("photo_comments").select("id",{count:"exact",head:!0}).in("photo_id",k))}const v=[],T=x.slice(0,400);for(let p=0;p<T.length;p+=80){const k=T.slice(p,p+80);v.push(window.sb.from("photos").select("license_plate, uploader_id, created_at").eq("status","approved").in("license_plate",k).order("created_at",{ascending:!0}).limit(2e3))}const[f,S,H,J,F,h,b,P,I]=await Promise.all([Promise.all(o),Promise.all(y),Promise.all(v),window.sb.from("photo_likes").select("photo_id, photos!inner(uploader_id, profiles!inner(id, username, avatar_url))",{count:"exact"}).eq("user_id",n).gte("created_at",l).lte("created_at",d).limit(1e3),window.sb.from("photo_comments").select("id",{count:"exact",head:!0}).eq("user_id",n).gte("created_at",l).lte("created_at",d),window.sb.from("photos").select("id",{count:"exact",head:!0}).gte("created_at",l).lte("created_at",d),window.sb.from("photos").select("id",{count:"exact",head:!0}).eq("status","approved").gte("created_at",l).lte("created_at",d),window.sb.from("profiles").select("id",{count:"exact",head:!0}).gte("created_at",l).lte("created_at",d),window.sb.from("photos").select("route_no, operator, license_plate, vehicles(model)").eq("status","approved").order("created_at",{ascending:!1}).limit(60)]);f.forEach(p=>{(p.data||[]).forEach(k=>{$[k.photo_id]=($[k.photo_id]||0)+1,s++})}),S.forEach(p=>{i+=Number(p.count)||0});const A={};H.forEach(p=>{(p.data||[]).forEach(k=>{const E=(k.license_plate||"").trim();E&&(!A[E]||k.created_at&&k.created_at<A[E].created_at)&&(A[E]=k)})});const q=[];Object.entries(A).forEach(([p,k])=>{k.uploader_id===n&&q.push(p)});const L={};(J?.data||[]).forEach(p=>{const k=p.photos?.profiles,E=k?.id||p.photos?.uploader_id;!E||E===n||(L[E]||(L[E]={id:E,username:k?.username||"Th\xE0nh vi\xEAn",avatarUrl:k?.avatar_url||"",count:0}),L[E].count++)});const z=Object.values(L).sort((p,k)=>k.count-p.count).slice(0,3);let V=0,N=0,Y=0;const W={},tt={},et={},xt={},at={},ct={},nt={},mt={},bt=Array(12).fill(0),G=Array(7).fill(0),pt={},gt={},K={};let C=null,U=null,M=null;a.forEach(p=>{const k=Number(p.views)||0,E=$[p.id]||0;V+=k;const B=p.url&&/^https?:\/\//i.test(p.url)?p.url:null,Z={...p,views:k,likes:E,validUrl:B};!M&&B&&(M=Z),B&&(U=Z),(!C||k>C.views||k===C.views&&E>C.likes)&&(C=Z);const st=(p.borrowed_route||"").trim();st&&st!=="---"&&st.toLowerCase()!=="n/a"&&N++,p.is_documentary===!0&&Y++;const lt=(p.route_no||"").trim();lt&&lt!=="---"&&lt!=="N/A"&&lt!=="D\u1EEBng ho\u1EA1t \u0111\u1ED9ng"&&(W[lt]=(W[lt]||0)+1,!tt[lt]&&B&&(tt[lt]=B));const ot=(p.operator||"").trim();ot&&ot!=="---"&&ot!=="N/A"&&(et[ot]=(et[ot]||0)+1,!xt[ot]&&B&&(xt[ot]=B));const yt=(p.license_plate||"").trim();yt&&(at[yt]=(at[yt]||0)+1,!ct[yt]&&B&&(ct[yt]=B));const rt=(p.vehicles?.model||"").trim();if(rt&&rt!=="---"&&rt!=="N/A"&&(nt[rt]=(nt[rt]||0)+1,!mt[rt]&&B&&(mt[rt]=B)),p.created_at){const kt=new Date(new Date(p.created_at).getTime()+252e5).getUTCMonth();kt>=0&&kt<12&&bt[kt]++}const te=p.taken_at||p.created_at;if(te){const dt=new Date(new Date(te).getTime()+252e5);if(!isNaN(dt.getTime())){G[dt.getUTCDay()]++;const kt=String(dt.getUTCDate()).padStart(2,"0"),Ee=String(dt.getUTCMonth()+1).padStart(2,"0"),_e=dt.getUTCFullYear(),ee=`${kt}/${Ee}/${_e}`;pt[ee]=(pt[ee]||0)+1}}const wt=(p.camera_model||"").trim();wt&&wt!=="---"&&wt.toLowerCase()!=="n/a"&&(gt[wt]=(gt[wt]||0)+1);const Et=se(p.location);Et&&(K[Et]=(K[Et]||0)+1)});const R=(p,k,E=5)=>Object.entries(p).sort((B,Z)=>Z[1]-B[1]).slice(0,E).map(([B,Z])=>({name:B,count:Z,photoUrl:k&&k[B]||null})),vt=R(W,tt,5),ge=vt[0]||null,Ft=R(et,xt,3),ve=Ft[0]||null,St=R(at,ct,1)[0]||null,ye=St?{...St,display:app.utils?.displayPlate?app.utils.displayPlate(St.name):St.name}:null,Gt=R(nt,mt,3),we=Gt[0]||null,Nt=Math.max(...bt),Xt=Nt>0?bt.indexOf(Nt):-1,ke=Xt>=0?{month:Xt+1,count:Nt}:null,Yt=R(gt,null,4),$e=Yt[0]||null,Kt=R(K,null,3),Te=Kt[0]||null,Se=Object.keys(K).length,Ce=Object.keys(at).length,Me=Object.keys(W).length,Zt=p=>app.utils?.displayPlate?app.utils.displayPlate(p):p,Ct=Array.isArray(I?.data)?I.data:[],Mt=p=>{const k=String(p||"").trim();return k&&k!=="---"&&k.toLowerCase()!=="n/a"&&k!=="D\u1EEBng ho\u1EA1t \u0111\u1ED9ng"?k:null},Pt=(p,k,E)=>{const B=[],Z=new Set;return[...p,...k].forEach(st=>{!st||Z.has(st)||(Z.add(st),B.length<E&&B.push(st))}),B},Pe=Pt(Object.keys(W),Ct.map(p=>Mt(p.route_no)),24),Re=Pt(Object.keys(et),Ct.map(p=>Mt(p.operator)),20),Ae=Pt(Object.keys(at).map(Zt),Ct.map(p=>Mt(p.license_plate)).filter(Boolean).map(Zt),28),Ue=Pt(Object.keys(nt),Ct.map(p=>Mt(p.vehicles?.model)),20),Rt=Object.entries(pt).sort((p,k)=>k[1]-p[1]),Le=Rt.length>0?{dateStr:Rt[0][0],count:Rt[0][1]}:null,Be=Rt.length,Jt=G.reduce((p,k)=>p+k,0),He=G[0]+G[6],Ne=Jt>0?Math.round(He/Jt*100):0,je=["Ch\u1EE7 Nh\u1EADt","Th\u1EE9 2","Th\u1EE9 3","Th\u1EE9 4","Th\u1EE9 5","Th\u1EE9 6","Th\u1EE9 7"],jt=Math.max(...G),Qt=jt>0?G.indexOf(jt):-1,Ve=Qt>=0?{label:je[Qt],count:jt}:null,Vt={year:t,yy:String(t).slice(-2),title:At(t),username:app.username||"Th\xE0nh vi\xEAn",avatarUrl:app.avatarUrl||"",userId:n,totalPhotos:a.length,uniquePlatesCount:Ce,uniqueRoutesCount:Me,uniqueCitiesCount:Se,uniqueDaysCount:Be,community:{totalSubmitted:Number(h?.count)||0,totalApproved:Number(b?.count)||0,newAccounts:Number(P?.count)||0},totalViews:V,totalLikesReceived:s,totalCommentsReceived:i,likesGiven:Number(J?.count)||0,commentsWritten:Number(F?.count)||0,topRoute:ge,topRoutes:vt,routePool:Pe,topOperator:ve,topOperators:Ft,operatorPool:Re,topPlate:ye,platePool:Ae,topModel:we,topModels:Gt,modelPool:Ue,topPhoto:C,firstPhoto:U,lastPhoto:M,firstSpotCount:q.length,firstSpottedSample:q.slice(0,4).map(p=>app.utils?.displayPlate?app.utils.displayPlate(p):p),borrowedCount:N,docCount:Y,monthCounts:bt,busiestMonth:ke,weekdayCounts:G,weekendPct:Ne,peakWeekday:Ve,busiestDay:Le,topCamera:$e,topCameras:Yt,topCity:Te,topCities:Kt,topLikedAuthors:z};return Vt.persona=le(Vt),Vt}function j(t,n="full"){return t?app.utils?.getProxiedUrl?app.utils.getProxiedUrl(t,"recap.jpg",n):t:""}function qt(t,n=!1){const l=Math.max(1,...t.monthCounts);return t.monthCounts.map((d,u)=>{const c=d>0?Math.max(16,Math.round(d/l*100)):8,a=t.busiestMonth&&t.busiestMonth.month===u+1,e=a?"recap-bar-peak":d>0?"recap-bar-active":"recap-bar-empty",x=(.3+u*.045).toFixed(2);return`
                <div class="flex-1 flex flex-col items-center gap-1 h-full justify-end">
                    <div class="w-full flex-1 flex items-end">
                        <div class="w-full rounded-t-sm ${e} recap-chart-bar" style="height: ${c}%; --bar-delay: ${x}s;"></div>
                    </div>
                    <span class="${n?"text-[8px]":"text-[9px]"} font-mono ${a?"text-white font-bold":"text-white/45"}">${u+1}</span>
                </div>
            `}).join("")}function oe(t){const n=[],l=t.topPhoto?.validUrl?j(t.topPhoto.validUrl,"full"):"",d=t.avatarUrl?j(t.avatarUrl.replace(/"/g,""),"avatar"):"https://files.catbox.moe/zzh1q1.png";let u=0;const c=i=>(u++,`Tr\u1EA1m ${String(u).padStart(2,"0")} \xB7 ${i}`),a=i=>{if(!i)return"";const o=new Date(new Date(i).getTime()+7*36e5);return isNaN(o.getTime())?"":`${String(o.getUTCDate()).padStart(2,"0")}/${String(o.getUTCMonth()+1).padStart(2,"0")}/${o.getUTCFullYear()}`},e=i=>app.utils?.displayPlate?app.utils.displayPlate(i):i||"";if(n.push({id:"cover",bgUrl:l,bgMode:"soft",html:`
                <div class="flex flex-col justify-between h-full p-6 pt-12 pb-7 text-left">
                    <div class="recap-s1 flex items-center justify-between">
                        <img src="/media/combination-b.png" alt="VNBUSARCHIVE" style="height: 38px; width: auto; margin: -8px 0;" class="opacity-95">
                        <span class="font-mono text-[10px] tracking-widest uppercase text-white/60">CHUY\u1EBEN CU\u1ED0I N\u0102M</span>
                    </div>

                    <div class="my-auto py-4">
                        <p class="recap-s1 text-[11px] font-bold uppercase tracking-[0.22em] text-white/60 mb-2">H\xE0nh tr\xECnh l\u01B0u tr\u1EEF</p>
                        <div class="recap-s2 flex items-baseline gap-2.5 leading-none">
                            <span class="text-4xl sm:text-5xl font-light tracking-tight text-white/90">ROUTE</span>
                            <span class="text-6xl sm:text-7xl font-black tracking-tighter text-white">'${w(t.yy)}</span>
                        </div>

                        <div class="recap-s3 mt-6 mb-5 flex items-center gap-2.5">
                            <span class="font-mono text-[10px] font-bold text-white/75 shrink-0">01/${t.year}</span>
                            <div class="w-2 h-2 rounded-full bg-white shrink-0"></div>
                            <div class="flex-1 h-[2px] bg-white/25 overflow-hidden rounded-full">
                                <div class="h-full w-full bg-white recap-line-draw"></div>
                            </div>
                            <div class="w-2 h-2 rounded-full border-2 border-white bg-[#09090b] shrink-0"></div>
                            <span class="font-mono text-[10px] font-bold text-white/75 shrink-0">12/${t.year}</span>
                        </div>

                        <p class="recap-s4 text-sm text-white/75 leading-relaxed max-w-[300px]">
                            M\u1ED7i \u0111i\u1EC3m d\u1EEBng l\xE0 m\u1ED9t b\u1EE9c \u1EA3nh. C\xF9ng tua l\u1EA1i to\xE0n b\u1ED9 cung \u0111\u01B0\u1EDDng b\u1EA1n \u0111\xE3 \u0111i qua trong n\u0103m ${t.year}.
                        </p>
                    </div>

                    <div class="recap-s5 space-y-3">
                        <div class="recap-glass rounded-xl p-3.5 flex items-center gap-3">
                            <img src="${O(d)}" alt="" class="w-11 h-11 rounded-full object-cover border border-white/25 shrink-0">
                            <div class="min-w-0 flex-1">
                                <p class="text-[10px] uppercase tracking-wider text-white/55 font-semibold">T\xE1c gi\u1EA3</p>
                                <p class="text-base font-bold text-white truncate">${w(t.username)}</p>
                            </div>
                            <i class="fa-solid fa-arrow-right text-xs text-white/50"></i>
                        </div>
                        <p class="text-center text-[10px] text-white/45 tracking-wide">Ch\u1EA1m \u0111\u1EC3 ti\u1EBFp t\u1EE5c \xB7 Gi\u1EEF m\xE0n h\xECnh \u0111\u1EC3 t\u1EA1m d\u1EEBng</p>
                    </div>
                </div>
            `}),t.totalPhotos>0?n.push({id:"impact",bgUrl:l,bgMode:"dark-blur",html:`
                    <div class="flex flex-col justify-between h-full p-6 pt-14 pb-8 text-left">
                        <div>
                            <p class="recap-s1 text-[11px] font-bold uppercase tracking-[0.2em] text-white/55 mb-2">${c("D\u1EA5u \u1EA5n \u0111\xF3ng g\xF3p")}</p>
                            <p class="recap-tease text-xs text-white/75 mb-3">Trong su\u1ED1t n\u0103m ${t.year}, \u1ED1ng k\xEDnh c\u1EE7a b\u1EA1n \u0111\xE3 l\u01B0u gi\u1EEF...</p>
                            <div class="recap-boom" style="--delay: 1.0s;">
                                <div class="text-7xl font-black text-white tracking-tighter tabular-nums leading-none" data-countup="${t.totalPhotos}">0</div>
                                <p class="text-lg font-semibold text-white/85 mt-2">b\u1EE9c \u1EA3nh \u0111\xE3 \u0111\u01B0\u1EE3c l\u01B0u tr\u1EEF</p>
                                <p class="text-xs text-white/55 mt-1">Ghi l\u1EA1i ${m(t.uniquePlatesCount)} chi\u1EBFc xe kh\xE1c nhau trong ${m(t.uniqueDaysCount)} ng\xE0y b\u1EA5m m\xE1y.</p>
                            </div>
                        </div>

                        <div class="recap-stack-2">
                            <div class="recap-after recap-glass rounded-xl px-4 py-3.5 flex items-center justify-between" style="--delay: 1.75s;">
                                <div class="flex items-center gap-3">
                                    <span class="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center text-white/80"><i class="fa-regular fa-eye text-xs"></i></span>
                                    <span class="text-xs font-medium text-white/75">T\u1ED5ng l\u01B0\u1EE3t xem</span>
                                </div>
                                <span class="text-xl font-extrabold text-white tabular-nums" data-countup="${t.totalViews}">0</span>
                            </div>
                            <div class="recap-after recap-glass rounded-xl px-4 py-3.5 flex items-center justify-between" style="--delay: 2.1s;">
                                <div class="flex items-center gap-3">
                                    <span class="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center text-white/80"><i class="fa-regular fa-thumbs-up text-xs"></i></span>
                                    <span class="text-xs font-medium text-white/75">L\u01B0\u1EE3t th\xEDch nh\u1EADn \u0111\u01B0\u1EE3c</span>
                                </div>
                                <span class="text-xl font-extrabold text-white tabular-nums" data-countup="${t.totalLikesReceived}">0</span>
                            </div>
                            <div class="recap-after recap-glass rounded-xl px-4 py-3.5 flex items-center justify-between" style="--delay: 2.45s;">
                                <div class="flex items-center gap-3">
                                    <span class="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center text-white/80"><i class="fa-regular fa-comment text-xs"></i></span>
                                    <span class="text-xs font-medium text-white/75">B\xECnh lu\u1EADn & t\u01B0\u01A1ng t\xE1c</span>
                                </div>
                                <span class="text-xl font-extrabold text-white tabular-nums" data-countup="${t.totalCommentsReceived+t.likesGiven+t.commentsWritten}">0</span>
                            </div>
                        </div>
                    </div>
                `}):n.push({id:"supporter",bgUrl:"",bgMode:"none",html:`
                    <div class="flex flex-col justify-center h-full p-6 pt-14 pb-8 text-left">
                        <p class="recap-s1 text-[11px] font-bold uppercase tracking-[0.2em] text-white/55 mb-2">${c(`H\xE0nh kh\xE1ch n\u0103m ${t.year}`)}</p>
                        <h3 class="recap-s2 text-3xl font-extrabold text-white tracking-tight leading-tight mb-6">C\u1EA3m \u01A1n b\u1EA1n \u0111\xE3 \u0111\u1ED3ng h\xE0nh c\xF9ng VNBUSARCHIVE</h3>
                        <div class="grid grid-cols-2 gap-3 mb-6">
                            <div class="recap-s3 recap-glass rounded-xl p-4">
                                <p class="text-[11px] text-white/60 mb-1">\u1EA2nh \u0111\xE3 th\xEDch</p>
                                <p class="text-3xl font-black text-white tabular-nums" data-countup="${t.likesGiven}">0</p>
                            </div>
                            <div class="recap-s4 recap-glass rounded-xl p-4">
                                <p class="text-[11px] text-white/60 mb-1">B\xECnh lu\u1EADn \u0111\xE3 g\xF3p</p>
                                <p class="text-3xl font-black text-white tabular-nums" data-countup="${t.commentsWritten}">0</p>
                            </div>
                        </div>
                        <p class="recap-s5 text-xs text-white/65 leading-relaxed">N\u0103m ${t.year+1}, h\xE3y \u0111\u0103ng b\u1EE9c \u1EA3nh xe bu\xFDt \u0111\u1EA7u ti\xEAn c\u1EE7a b\u1EA1n l\xEAn kho l\u01B0u tr\u1EEF.</p>
                    </div>
                `}),t.totalPhotos>=2&&t.firstPhoto&&t.lastPhoto&&t.firstPhoto.id!==t.lastPhoto.id){const i=t.firstPhoto,o=t.lastPhoto;n.push({id:"first-last",bgUrl:j(o.validUrl,"thumb"),bgMode:"dark-blur",html:`
                    <div class="flex flex-col justify-between h-full p-5 pt-12 pb-6 text-left">
                        <div class="recap-s1">
                            <p class="text-[11px] font-bold uppercase tracking-[0.2em] text-white/55 mb-1">${c("Kh\u1EDFi \u0111\u1EA7u & Hi\u1EC7n t\u1EA1i")}</p>
                            <h3 class="text-xl sm:text-2xl font-black text-white tracking-tight">T\u1EEB chuy\u1EBFn \u0111\u1EA7u ti\xEAn \u0111\u1EBFn m\u1EDBi nh\u1EA5t</h3>
                        </div>

                        <div class="recap-stack-3 my-auto py-2">
                            <div class="recap-boom rounded-xl overflow-hidden border border-white/15 bg-zinc-950/90 shadow-xl" style="--delay: 0.85s;">
                                <div class="px-3 py-2 flex items-center justify-between gap-2 border-b border-white/10">
                                    <span class="px-2 py-0.5 rounded bg-white/10 text-[10px] font-bold uppercase tracking-wider text-white">M\u1EDF b\xE1t \xB7 ${w(a(i.created_at))}</span>
                                    <span class="font-mono text-xs font-bold text-white">${w(e(i.license_plate))}</span>
                                </div>
                                <div style="height: 124px; overflow: hidden; background: #18181b;">
                                    <img src="${O(j(i.validUrl,"full"))}" alt="" class="w-full h-full object-cover block">
                                </div>
                                <div class="px-3 py-1.5 flex items-center justify-between gap-2 text-[11px] text-white/65 border-t border-white/10">
                                    <span class="truncate">${w(i.operator||"VNBUSARCHIVE")}</span>
                                    <span class="font-semibold text-white/85 shrink-0">${w(i.route_no&&i.route_no!=="---"?`Tuy\u1EBFn ${i.route_no}`:"")}</span>
                                </div>
                            </div>

                            <div class="recap-after flex items-center justify-center gap-2 text-white/45 text-[10px] font-mono" style="--delay: 1.55s;">
                                <span style="height: 1px; flex: 1; background: rgba(255,255,255,0.16);"></span>
                                <span><i class="fa-solid fa-angles-down mr-1"></i>${m(t.totalPhotos)} khung h\xECnh</span>
                                <span style="height: 1px; flex: 1; background: rgba(255,255,255,0.16);"></span>
                            </div>

                            <div class="recap-boom rounded-xl overflow-hidden border border-white/15 bg-zinc-950/90 shadow-xl" style="--delay: 2.0s;">
                                <div class="px-3 py-2 flex items-center justify-between gap-2 border-b border-white/10">
                                    <span class="px-2 py-0.5 rounded bg-white text-zinc-950 text-[10px] font-extrabold uppercase tracking-wider">G\u1EA7n nh\u1EA5t \xB7 ${w(a(o.created_at))}</span>
                                    <span class="font-mono text-xs font-bold text-white">${w(e(o.license_plate))}</span>
                                </div>
                                <div style="height: 124px; overflow: hidden; background: #18181b;">
                                    <img src="${O(j(o.validUrl,"full"))}" alt="" class="w-full h-full object-cover block">
                                </div>
                                <div class="px-3 py-1.5 flex items-center justify-between gap-2 text-[11px] text-white/65 border-t border-white/10">
                                    <span class="truncate">${w(o.operator||"VNBUSARCHIVE")}</span>
                                    <span class="font-semibold text-white/85 shrink-0">${w(o.route_no&&o.route_no!=="---"?`Tuy\u1EBFn ${o.route_no}`:"")}</span>
                                </div>
                            </div>
                        </div>
                    </div>
                `})}if(t.topRoute){const i=t.topRoute?.photoUrl?j(t.topRoute.photoUrl,"full"):l,o=t.topRoutes.length>0?Math.max(1,t.topRoutes[0].count):1,y=t.topRoutes.map((v,T)=>{const f=Math.max(14,Math.round(v.count/o*100)),S=(2.15+T*.12).toFixed(2);return`
                    <div class="flex flex-col gap-1">
                        <div class="flex items-center justify-between gap-2 text-xs">
                            <span class="font-bold text-white truncate"><span class="font-mono text-white/45 mr-1.5">#${T+1}</span>${w(v.name)}</span>
                            <span class="font-mono text-[11px] font-bold text-white/85 shrink-0">${m(v.count)} \u1EA3nh</span>
                        </div>
                        <div class="recap-track">
                            <div class="h-full rounded-full ${T===0?"recap-bar-peak":"recap-bar-active"} recap-hbar" style="width: ${f}%; --bar-delay: ${S}s;"></div>
                        </div>
                    </div>
                `}).join("");n.push({id:"route",bgUrl:i,bgMode:"hero",suspense:!0,html:`
                    <div class="flex flex-col justify-between h-full p-6 pt-14 pb-8 text-left">
                        <div class="recap-s1">
                            <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md recap-glass text-[10px] font-bold uppercase tracking-[0.18em] text-white/85">
                                <i class="fa-solid fa-route text-[10px]"></i> ${c("Tuy\u1EBFn ru\u1ED9t")}
                            </span>
                        </div>

                        <div class="recap-stack-4">
                            <div>
                                <p class="recap-tease text-xs font-medium text-white/80 mb-2">Tuy\u1EBFn b\u1EA1n b\u1EA5m m\xE1y nhi\u1EC1u nh\u1EA5t n\u0103m nay l\xE0...</p>
                                <div class="recap-s2 recap-slot-shell font-black text-3xl sm:text-4xl tracking-tight" data-roulette="route" data-roulette-final="${O(t.topRoute.name)}">
                                    ${w(t.topRoute.name)}
                                </div>
                                <p class="recap-after text-sm text-white/85 font-semibold mt-2.5" style="--delay: 2.55s;">
                                    Xu\u1EA5t hi\u1EC7n <span class="font-black text-white" data-countup="${t.topRoute.count}">0</span> l\u1EA7n trong n\u0103m ${t.year}
                                </p>
                            </div>

                            ${t.topRoutes.length>1?`
                                <div class="recap-after recap-glass rounded-xl p-4 recap-stack-2" style="--delay: 2.8s;">
                                    <p class="text-[10px] uppercase tracking-wider text-white/55 font-bold mb-0.5">Top ${t.topRoutes.length} tuy\u1EBFn xu\u1EA5t hi\u1EC7n nhi\u1EC1u nh\u1EA5t</p>
                                    ${y}
                                </div>
                            `:""}
                        </div>
                    </div>
                `})}if(t.topOperator){const i=t.topOperator?.photoUrl?j(t.topOperator.photoUrl,"full"):l,o=t.topOperators.length>0?Math.max(1,t.topOperators[0].count):1,y=t.topOperators.map((v,T)=>{const f=Math.max(16,Math.round(v.count/o*100)),S=(2.15+T*.14).toFixed(2);return`
                    <div class="flex flex-col gap-1">
                        <div class="flex items-center justify-between gap-2 text-xs">
                            <span class="font-bold text-white truncate"><span class="font-mono text-white/45 mr-1.5">#${T+1}</span>${w(v.name)}</span>
                            <span class="font-mono text-[11px] font-bold text-white/85 shrink-0">${m(v.count)} \u1EA3nh</span>
                        </div>
                        <div class="recap-track">
                            <div class="h-full rounded-full ${T===0?"recap-bar-peak":"recap-bar-active"} recap-hbar" style="width: ${f}%; --bar-delay: ${S}s;"></div>
                        </div>
                    </div>
                `}).join("");n.push({id:"operator",bgUrl:i,bgMode:"hero",suspense:!0,html:`
                    <div class="flex flex-col justify-between h-full p-6 pt-14 pb-8 text-left">
                        <div class="recap-s1">
                            <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md recap-glass text-[10px] font-bold uppercase tracking-[0.18em] text-white/85">
                                <i class="fa-solid fa-building text-[10px]"></i> ${c("\u0110\u01A1n v\u1ECB v\u1EADn h\xE0nh")}
                            </span>
                        </div>

                        <div class="recap-stack-4">
                            <div>
                                <p class="recap-tease text-xs font-medium text-white/80 mb-2">\u0110\u01A1n v\u1ECB v\u1EADn h\xE0nh g\u1EAFn b\xF3 nh\u1EA5t v\u1EDBi \u1ED1ng k\xEDnh c\u1EE7a b\u1EA1n...</p>
                                <div class="recap-s2 recap-slot-shell is-block">
                                    <h3 class="text-xl sm:text-2xl font-black text-white tracking-tight leading-snug" data-roulette="operator" data-roulette-final="${O(t.topOperator.name)}">${w(t.topOperator.name)}</h3>
                                </div>
                                <p class="recap-after text-sm text-white/85 font-semibold mt-2.5" style="--delay: 2.55s;">
                                    <span class="font-black text-white" data-countup="${t.topOperator.count}">0</span> b\u1EE9c \u1EA3nh \u0111\u01B0\u1EE3c ghi nh\u1EADn trong n\u0103m ${t.year}
                                </p>
                            </div>

                            ${t.topOperators.length>1?`
                                <div class="recap-after recap-glass rounded-xl p-4 recap-stack-2" style="--delay: 2.8s;">
                                    <p class="text-[10px] uppercase tracking-wider text-white/55 font-bold mb-0.5">Top ${t.topOperators.length} \u0111\u01A1n v\u1ECB v\u1EADn h\xE0nh</p>
                                    ${y}
                                </div>
                            `:""}
                        </div>
                    </div>
                `})}if(t.topPlate){const i=t.topPlate?.photoUrl?j(t.topPlate.photoUrl,"full"):l;n.push({id:"vehicle",bgUrl:i,bgMode:"hero",suspense:!0,html:`
                    <div class="flex flex-col justify-between h-full p-6 pt-14 pb-8 text-left">
                        <div class="recap-s1">
                            <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md recap-glass text-[10px] font-bold uppercase tracking-[0.18em] text-white/85">
                                <i class="fa-solid fa-bus text-[10px]"></i> ${c("Chuy\u1EBFn xe c\xF3 duy\xEAn")}
                            </span>
                        </div>

                        <div class="recap-stack-3">
                            <div>
                                <p class="recap-tease text-xs font-medium text-white/80 mb-2.5">Trong h\xE0ng tr\u0103m chuy\u1EBFn xe l\u01B0\u1EDBt qua, c\xF3 m\u1ED9t bi\u1EC3n s\u1ED1 c\u1EE9 g\u1EB7p m\xE3i...</p>
                                <div class="recap-s2 recap-slot-shell">
                                    <span class="font-black text-3xl sm:text-4xl tracking-wider" data-roulette="plate" data-roulette-final="${O(t.topPlate.display)}">${w(t.topPlate.display)}</span>
                                </div>
                            </div>
                            <div class="recap-after recap-glass rounded-xl p-4" style="--delay: 2.6s;">
                                <p class="text-sm text-white/90 font-semibold leading-relaxed">
                                    C\u1EA3 hai \u0111\xE3 t\xECnh c\u1EDD ch\u1EA1m m\u1EB7t nhau <span class="text-xl font-black text-white tabular-nums" data-countup="${t.topPlate.count}">0</span> l\u1EA7n tr\xEAn \u0111\u01B0\u1EDDng ph\u1ED1 su\u1ED1t n\u0103m ${t.year}.
                                </p>
                            </div>
                        </div>
                    </div>
                `})}if(t.topModels.length>0){const i=t.topModel?.photoUrl?j(t.topModel.photoUrl,"full"):l,o=Math.max(1,t.topModels[0].count),y=t.topModels.map((v,T)=>{const f=Math.max(16,Math.round(v.count/o*100)),S=(2.15+T*.14).toFixed(2);return`
                    <div class="flex flex-col gap-1">
                        <div class="flex items-center justify-between gap-2 text-xs">
                            <span class="font-bold text-white truncate"><span class="font-mono text-white/45 mr-1.5">#${T+1}</span>${w(v.name)}</span>
                            <span class="font-mono text-[11px] font-bold text-white/85 shrink-0">${m(v.count)} \u1EA3nh</span>
                        </div>
                        <div class="recap-track">
                            <div class="h-full rounded-full ${T===0?"recap-bar-peak":"recap-bar-active"} recap-hbar" style="width: ${f}%; --bar-delay: ${S}s;"></div>
                        </div>
                    </div>
                `}).join("");n.push({id:"model",bgUrl:i,bgMode:"hero",suspense:!0,html:`
                    <div class="flex flex-col justify-between h-full p-6 pt-14 pb-8 text-left">
                        <div class="recap-s1">
                            <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md recap-glass text-[10px] font-bold uppercase tracking-[0.18em] text-white/85">
                                <i class="fa-solid fa-van-shuttle text-[10px]"></i> ${c("D\xF2ng xe ch\xE2n \xE1i")}
                            </span>
                        </div>

                        <div class="recap-stack-4">
                            <div>
                                <p class="recap-tease text-xs font-medium text-white/80 mb-2">V\xE0 d\xF2ng xe chi\u1EBFm s\xF3ng \u1ED1ng k\xEDnh nhi\u1EC1u nh\u1EA5t l\xE0...</p>
                                <div class="recap-s2 recap-slot-shell is-block">
                                    <h3 class="text-xl sm:text-2xl font-black text-white tracking-tight leading-snug" data-roulette="model" data-roulette-final="${O(t.topModel.name)}">${w(t.topModel.name)}</h3>
                                </div>
                                <p class="recap-after text-sm text-white/85 font-semibold mt-2.5" style="--delay: 2.55s;">
                                    <span class="font-black text-white" data-countup="${t.topModel.count}">0</span> b\u1EE9c \u1EA3nh trong n\u0103m ${t.year}
                                </p>
                            </div>

                            ${t.topModels.length>1?`
                                <div class="recap-after recap-glass rounded-xl p-4 recap-stack-2" style="--delay: 2.8s;">
                                    <p class="text-[10px] uppercase tracking-wider text-white/55 font-bold mb-0.5">Top ${t.topModels.length} d\xF2ng xe y\xEAu th\xEDch</p>
                                    ${y}
                                </div>
                            `:""}
                        </div>
                    </div>
                `})}if(t.totalPhotos>0&&(t.firstSpotCount>0||t.borrowedCount>0||t.uniqueRoutesCount>0)&&n.push({id:"rare-finds",bgUrl:l,bgMode:"dark-blur",html:`
                    <div class="flex flex-col justify-between h-full p-6 pt-14 pb-8 text-left">
                        <div>
                            <p class="recap-s1 text-[11px] font-bold uppercase tracking-[0.2em] text-white/55 mb-2">${c("Khai ph\xE1 & H\xE0ng hi\u1EBFm")}</p>
                            <p class="recap-tease text-xs text-white/75 mb-3">C\xF3 nh\u1EEFng bi\u1EC3n s\u1ED1 m\xE0 b\u1EA1n l\xE0 ng\u01B0\u1EDDi \u0111\u1EA7u ti\xEAn tr\xEAn VNBA b\u1EAFt g\u1EB7p...</p>
                            <div class="recap-boom" style="--delay: 1.05s;">
                                <div class="text-7xl font-black text-white tracking-tighter tabular-nums leading-none" data-countup="${t.firstSpotCount}">0</div>
                                <p class="text-lg font-semibold text-white/85 mt-2">chi\u1EBFc xe do b\u1EA1n khai ph\xE1 \u0111\u1EA7u ti\xEAn</p>
                                <p class="text-xs text-white/55 mt-1">L\xE0 ng\u01B0\u1EDDi \u0111\u1EA7u ti\xEAn tr\xEAn to\xE0n VNBUSARCHIVE ghi l\u1EA1i nh\u1EEFng bi\u1EC3n s\u1ED1 n\xE0y.</p>
                            </div>
                            ${t.firstSpottedSample.length>0?`
                                <div class="recap-after flex flex-wrap gap-1.5 mt-4" style="--delay: 1.75s;">
                                    ${t.firstSpottedSample.map(i=>`<span class="px-2.5 py-1 rounded-md recap-glass font-mono text-[11px] font-bold text-white">${w(i)}</span>`).join("")}
                                    ${t.firstSpotCount>t.firstSpottedSample.length?`<span class="px-2.5 py-1 rounded-md bg-white/10 font-mono text-[11px] text-white/70">+${m(t.firstSpotCount-t.firstSpottedSample.length)} xe n\u1EEFa</span>`:""}
                                </div>
                            `:""}
                        </div>

                        <div class="grid grid-cols-2 gap-3">
                            <div class="recap-after recap-glass rounded-xl p-4" style="--delay: 2.05s;">
                                <div class="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center text-white/80 mb-2.5">
                                    <i class="fa-solid fa-shuffle text-xs"></i>
                                </div>
                                <p class="text-2xl font-black text-white tabular-nums" data-countup="${t.borrowedCount}">0</p>
                                <p class="text-[11px] font-semibold text-white/75 mt-0.5">Xe t\u0103ng c\u01B0\u1EDDng</p>
                                <p class="text-[10px] text-white/45 mt-0.5">Ch\u1EA1y m\u01B0\u1EE3n tuy\u1EBFn</p>
                            </div>
                            <div class="recap-after recap-glass rounded-xl p-4" style="--delay: 2.35s;">
                                <div class="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center text-white/80 mb-2.5">
                                    <i class="fa-solid fa-map-location-dot text-xs"></i>
                                </div>
                                <p class="text-2xl font-black text-white tabular-nums" data-countup="${t.uniqueRoutesCount}">0</p>
                                <p class="text-[11px] font-semibold text-white/75 mt-0.5">Tuy\u1EBFn \u0111\xE3 \u0111i qua</p>
                                <p class="text-[10px] text-white/45 mt-0.5">Trong b\u1ED9 s\u01B0u t\u1EADp</p>
                            </div>
                        </div>
                    </div>
                `}),t.totalPhotos>0){const i=[1,2,3,4,5,6,0],o=["CN","T2","T3","T4","T5","T6","T7"],y=Math.max(1,...t.weekdayCounts),v=i.map((f,S)=>{const H=t.weekdayCounts[f]||0,J=H>0?Math.max(18,Math.round(H/y*100)):8,F=H>0&&H===y,h=F?"recap-bar-peak":H>0?"recap-bar-active":"recap-bar-empty",b=(2.2+S*.08).toFixed(2);return`
                    <div class="flex-1 flex flex-col items-center gap-1 h-full justify-end">
                        <div class="w-full flex-1 flex items-end">
                            <div class="w-full rounded-t-sm ${h} recap-chart-bar" style="height: ${J}%; --bar-delay: ${b}s;"></div>
                        </div>
                        <span class="text-[9px] font-mono ${F?"text-white font-bold":"text-white/45"}">${o[f]}</span>
                    </div>
                `}).join(""),T=t.peakWeekday?`${t.peakWeekday.label} l\xE0 ng\xE0y b\u1EA1n hay c\u1EA7m m\xE1y ra \u0111\u01B0\u1EDDng nh\u1EA5t (${m(t.peakWeekday.count)} \u1EA3nh).`:"";n.push({id:"habits",bgUrl:l,bgMode:"dark-blur",html:`
                    <div class="flex flex-col justify-between h-full p-6 pt-14 pb-8 text-left">
                        <div>
                            <p class="recap-s1 text-[11px] font-bold uppercase tracking-[0.2em] text-white/55 mb-2">${c("\u0110\u1ECBa b\xE0n & Th\xF3i quen")}</p>
                            <p class="recap-tease text-xs text-white/75 mb-2.5">D\u1EA5u ch\xE2n v\xE0 \u1ED1ng k\xEDnh c\u1EE7a b\u1EA1n \u0111\xE3 \u0111i qua...</p>
                            ${t.uniqueCitiesCount>0?`
                                <div class="recap-boom" style="--delay: 1.0s;">
                                    <div class="flex items-baseline gap-2.5 flex-wrap">
                                        <span class="text-6xl font-black text-white tracking-tighter tabular-nums leading-none" data-countup="${t.uniqueCitiesCount}">0</span>
                                        <span class="text-lg font-bold text-white/85">\u0111\u1ECBa \u0111i\u1EC3m kh\xE1c nhau</span>
                                    </div>
                                    <div class="flex flex-wrap gap-1.5 mt-3">
                                        ${t.topCities.map((f,S)=>`<span class="px-2.5 py-1 rounded-md recap-glass text-[11px] font-semibold ${S===0?"text-white":"text-white/75"}"><i class="fa-solid fa-location-dot mr-1 text-white/50"></i>${w(f.name)} <span class="text-white/45 font-mono">(${m(f.count)})</span></span>`).join("")}
                                    </div>
                                </div>
                            `:`
                                <h3 class="recap-boom text-3xl font-black text-white tracking-tight" style="--delay: 1.0s;">Nh\u1ECBp \u0111\u1ED9 b\u1EA5m m\xE1y c\u1EE7a b\u1EA1n</h3>
                            `}
                        </div>

                        <div class="recap-stack-3">
                            ${t.busiestDay?`
                                <div class="recap-after recap-glass rounded-xl px-4 py-3.5 flex items-center justify-between gap-3" style="--delay: 1.75s;">
                                    <div>
                                        <p class="text-[10px] uppercase tracking-wider text-white/55 font-bold">Ng\xE0y n\u0103ng su\u1EA5t nh\u1EA5t</p>
                                        <p class="text-base font-extrabold text-white font-mono mt-0.5">${w(t.busiestDay.dateStr)}</p>
                                    </div>
                                    <div class="text-right">
                                        <span class="text-2xl font-black text-white tabular-nums" data-countup="${t.busiestDay.count}">0</span>
                                        <span class="text-xs text-white/60 block -mt-1">b\u1EE9c \u1EA3nh</span>
                                    </div>
                                </div>
                            `:""}

                            <div class="recap-after recap-glass rounded-xl p-4" style="--delay: 2.1s;">
                                <div class="flex items-center justify-between mb-3">
                                    <span class="text-[10px] font-bold uppercase tracking-wider text-white/60">Ph\xE2n b\u1ED1 theo th\u1EE9 trong tu\u1EA7n</span>
                                </div>
                                <div class="h-20 flex items-end gap-2">${v}</div>
                                ${T?`<p class="text-[11px] text-white/65 mt-3 leading-relaxed">${w(T)}</p>`:""}
                            </div>
                        </div>
                    </div>
                `})}if(t.topPhoto&&t.topPhoto.validUrl){const i=t.topPhoto,o=e(i.license_plate),y=j(i.validUrl,"full"),v=i.taken_at?new Date(i.taken_at).toLocaleDateString("vi-VN"):"";n.push({id:"top-photo",bgUrl:j(i.validUrl,"thumb"),bgMode:"dark-blur",html:`
                    <div class="flex flex-col justify-center h-full p-6 pt-14 pb-8 text-left">
                        <p class="recap-s1 text-[11px] font-bold uppercase tracking-[0.2em] text-white/60 mb-1.5">${c("Khung h\xECnh t\u1ECFa s\xE1ng nh\u1EA5t")}</p>
                        <p class="recap-tease text-xs text-white/75 mb-3">V\xE0 b\u1EE9c \u1EA3nh t\u1ECFa s\xE1ng nh\u1EA5t n\u0103m ${t.year} c\u1EE7a b\u1EA1n ch\xEDnh l\xE0...</p>
                        <div class="recap-boom rounded-xl overflow-hidden border border-white/15 bg-black/50 shadow-2xl mb-4" style="--delay: 1.05s;">
                            <img src="${O(y)}" alt="" class="w-full aspect-[4/3] object-cover block">
                            <div class="px-3.5 py-2.5 bg-zinc-950/90 border-t border-white/10 flex items-center justify-between gap-2 text-[11px]">
                                <span class="font-mono font-bold text-white">${w(o)}</span>
                                <span class="text-white/55 truncate">${w(v||i.camera_model||"")}</span>
                            </div>
                        </div>
                        <div class="recap-after" style="--delay: 1.75s;">
                            <p class="text-sm font-bold text-white truncate">${w(i.operator||"VNBUSARCHIVE")}</p>
                            ${i.location?`<p class="text-xs text-white/60 truncate mt-0.5"><i class="fa-solid fa-location-dot mr-1"></i>${w(i.location)}</p>`:""}
                        </div>
                        <div class="recap-after grid grid-cols-2 gap-2.5 mt-4" style="--delay: 2.05s;">
                            <div class="recap-glass rounded-xl px-3.5 py-2.5">
                                <p class="text-[10px] text-white/55 uppercase font-semibold">L\u01B0\u1EE3t xem</p>
                                <p class="text-xl font-black text-white tabular-nums" data-countup="${i.views}">0</p>
                            </div>
                            <div class="recap-glass rounded-xl px-3.5 py-2.5">
                                <p class="text-[10px] text-white/55 uppercase font-semibold">L\u01B0\u1EE3t th\xEDch</p>
                                <p class="text-xl font-black text-white tabular-nums" data-countup="${i.likes}">0</p>
                            </div>
                        </div>
                    </div>
                `})}if(t.topCameras.length>=2){const i=t.topCameras.reduce((y,v)=>y+v.count,0)||1,o=t.topCameras.map((y,v)=>{const T=Math.max(8,Math.round(y.count/i*100)),f=(.95+v*.42).toFixed(2),S=(1.15+v*.42).toFixed(2);return`
                    <div class="recap-after recap-glass rounded-xl p-3.5 recap-stack-2" style="--delay: ${f}s;">
                        <div class="flex items-center justify-between gap-2">
                            <span class="text-xs font-bold text-white truncate"><i class="fa-solid fa-camera text-white/50 mr-2"></i>${w(y.name)}</span>
                            <span class="font-mono text-xs font-extrabold text-white shrink-0">${T}%</span>
                        </div>
                        <div class="recap-track">
                            <div class="h-full rounded-full ${v===0?"recap-bar-peak":"recap-bar-active"} recap-hbar" style="width: ${T}%; --bar-delay: ${S}s;"></div>
                        </div>
                        <p class="text-[10px] text-white/50">${m(y.count)} b\u1EE9c \u1EA3nh trong n\u0103m ${t.year}</p>
                    </div>
                `}).join("");n.push({id:"cameras",bgUrl:l,bgMode:"dark-blur",html:`
                    <div class="flex flex-col justify-between h-full p-6 pt-14 pb-8 text-left">
                        <div>
                            <p class="recap-s1 text-[11px] font-bold uppercase tracking-[0.2em] text-white/55 mb-2">${c("Kho \u0111\u1ED3 ngh\u1EC1")}</p>
                            <h3 class="recap-tease text-3xl font-black text-white tracking-tight leading-tight">Nh\u1EEFng ng\u01B0\u1EDDi b\u1EA1n \u0111\u1ED3ng h\xE0nh qua t\u1EEBng khung h\xECnh...</h3>
                        </div>
                        <div class="recap-stack-2 my-auto py-3">
                            ${o}
                        </div>
                    </div>
                `})}if(t.topLikedAuthors.length>0){const i=t.topLikedAuthors.map((o,y)=>{const v=o.avatarUrl?j(o.avatarUrl.replace(/"/g,""),"avatar"):"https://files.catbox.moe/zzh1q1.png";return`
                    <div class="recap-after recap-glass rounded-xl p-3.5 flex items-center gap-3" style="--delay: ${(1+y*.45).toFixed(2)}s;">
                        <span class="font-mono text-sm font-black ${y===0?"text-white":"text-white/45"} w-5 text-center shrink-0">#${y+1}</span>
                        <img src="${O(v)}" alt="" class="w-10 h-10 rounded-full object-cover border border-white/20 shrink-0">
                        <div class="min-w-0 flex-1">
                            <p class="text-sm font-bold text-white truncate">${w(o.username)}</p>
                            <p class="text-[11px] text-white/55">B\u1EA1n \u0111\xE3 th\u1EA3 th\xEDch ${m(o.count)} \u1EA3nh</p>
                        </div>
                        <i class="fa-solid fa-heart text-xs ${y===0?"text-white":"text-white/40"} shrink-0"></i>
                    </div>
                `}).join("");n.push({id:"community",bgUrl:l,bgMode:"dark-blur",html:`
                    <div class="flex flex-col justify-between h-full p-6 pt-14 pb-8 text-left">
                        <div>
                            <p class="recap-s1 text-[11px] font-bold uppercase tracking-[0.2em] text-white/55 mb-2">${c("K\u1EBFt n\u1ED1i c\u1ED9ng \u0111\u1ED3ng")}</p>
                            <h3 class="recap-tease text-3xl font-black text-white tracking-tight leading-tight">Nh\u1EEFng t\xE1c gi\u1EA3 b\u1EA1n y\xEAu th\xEDch nh\u1EA5t n\u0103m nay...</h3>
                            <p class="recap-after text-xs text-white/65 mt-2" style="--delay: 0.55s;">B\u1EA1n \u0111\xE3 th\u1EA3 ${m(t.likesGiven)} l\u01B0\u1EE3t th\xEDch v\xE0 vi\u1EBFt ${m(t.commentsWritten)} b\xECnh lu\u1EADn trong n\u0103m ${t.year}.</p>
                        </div>

                        <div class="recap-stack-2 my-auto py-3">
                            ${i}
                        </div>

                        <p class="recap-after text-[11px] text-white/50 text-center" style="--delay: 2.35s;">M\u1ED7i l\u01B0\u1EE3t th\xEDch l\xE0 ngu\u1ED3n \u0111\u1ED9ng l\u1EF1c \u0111\u1EC3 c\xE1c t\xE1c gi\u1EA3 ti\u1EBFp t\u1EE5c l\xEAn \u0111\u01B0\u1EDDng.</p>
                    </div>
                `})}t.totalPhotos>0&&n.push({id:"rhythm",bgUrl:l,bgMode:"dark-blur",html:`
                    <div class="flex flex-col justify-between h-full p-6 pt-14 pb-8 text-left">
                        <div>
                            <p class="recap-s1 text-[11px] font-bold uppercase tracking-[0.2em] text-white/55 mb-2">${c("Nh\u1ECBp \u0111\u1ED9 12 th\xE1ng")}</p>
                            <p class="recap-tease text-xs text-white/75 mb-2.5">C\xF3 m\u1ED9t th\xE1ng b\u1EA1n c\u1EA7m m\xE1y ra \u0111\u01B0\u1EDDng nhi\u1EC7t nh\u1EA5t n\u0103m...</p>
                            ${t.busiestMonth?`
                                <div class="recap-s2 recap-slot-shell">
                                    <span class="text-3xl sm:text-4xl font-black tracking-tight leading-tight" data-roulette="month" data-roulette-final="Th\xE1ng ${t.busiestMonth.month}">Th\xE1ng ${t.busiestMonth.month}</span>
                                </div>
                                <p class="recap-after text-sm text-white/80 mt-2.5" style="--delay: 2.55s;">L\xE0 \u0111\u1EC9nh cao n\u0103m ${t.year} v\u1EDBi <strong class="text-white">${m(t.busiestMonth.count)} b\u1EE9c \u1EA3nh</strong> ch\u1EC9 ri\xEAng trong th\xE1ng n\xE0y.</p>
                            `:`
                                <h3 class="recap-boom text-3xl font-black text-white tracking-tight" style="--delay: 1.1s;">Nh\u1ECBp \u0111\u1ED9 s\u0103n xe n\u0103m ${t.year}</h3>
                            `}
                        </div>

                        <div class="recap-after recap-glass rounded-xl p-4" style="--delay: 2.75s;">
                            <div class="flex items-center justify-between mb-4">
                                <span class="text-[10px] font-bold uppercase tracking-wider text-white/60">Bi\u1EC3u \u0111\u1ED3 ho\u1EA1t \u0111\u1ED9ng n\u0103m ${t.year}</span>
                                ${t.busiestMonth?`<span class="text-[11px] font-bold text-white">Th\xE1ng ${t.busiestMonth.month} - ${m(t.busiestMonth.count)} \u1EA3nh</span>`:""}
                            </div>
                            <div class="h-36 flex items-end gap-1.5">${qt(t,!1)}</div>
                        </div>
                    </div>
                `}),n.push({id:"persona",bgUrl:l,bgMode:"dark-blur",html:`
                <div class="flex flex-col justify-center h-full p-6 pt-14 pb-8 text-left">
                    <p class="recap-s1 text-[11px] font-bold uppercase tracking-[0.22em] text-white/55 mb-3">${c(`Danh hi\u1EC7u ${t.year}`)}</p>
                    <p class="recap-tease text-sm text-white/75 mb-3">Sau m\u1ED9t n\u0103m c\u1EA7m m\xE1y c\xF9ng VNBUSARCHIVE, b\u1EA1n ch\xEDnh l\xE0...</p>
                    <div class="recap-s2 recap-slot-shell is-block">
                        <h3 class="text-3xl sm:text-4xl font-black text-white tracking-tight leading-[1.15]" data-roulette="persona" data-roulette-final="${O(t.persona.title)}">${w(t.persona.title)}</h3>
                    </div>
                    <div class="recap-after mt-5 h-[2px] w-16 bg-white/40 rounded-full" style="--delay: 2.6s;"></div>
                    <p class="recap-after text-sm text-white/75 leading-relaxed mt-5" style="--delay: 2.75s;">${w(t.persona.desc)}</p>
                </div>
            `});const x=t.community||{totalSubmitted:0,totalApproved:0,newAccounts:0},$=x.totalApproved>0&&t.totalPhotos>0?(t.totalPhotos/x.totalApproved*100).toFixed(t.totalPhotos/x.totalApproved>=.01?1:2):null;n.push({id:"vnba-community",bgUrl:l,bgMode:"dark-blur",html:`
                <div class="flex flex-col justify-between h-full p-6 pt-14 pb-8 text-left">
                    <div>
                        <p class="recap-s1 text-[11px] font-bold uppercase tracking-[0.2em] text-white/55 mb-2">${c(`C\u1EA3 c\u1ED9ng \u0111\u1ED3ng VNBA ${t.year}`)}</p>
                        <h3 class="recap-tease text-3xl font-black text-white tracking-tight leading-tight">V\xE0 \u0111\xE2y l\xE0 nh\u1EEFng g\xEC c\u1EA3 c\u1ED9ng \u0111\u1ED3ng VNBA \u0111\xE3 c\xF9ng l\xE0m n\xEAn...</h3>
                    </div>

                    <div class="recap-stack-3 my-auto py-3">
                        <div class="recap-after recap-glass rounded-xl px-4 py-4 flex items-center justify-between gap-3" style="--delay: 0.9s;">
                            <div class="flex items-center gap-3">
                                <span class="w-9 h-9 rounded-lg bg-white/10 flex items-center justify-center text-white/85"><i class="fa-solid fa-cloud-arrow-up text-sm"></i></span>
                                <div>
                                    <p class="text-xs font-bold text-white">T\u1ED5ng \u1EA3nh g\u1EEDi l\xEAn</p>
                                    <p class="text-[10px] text-white/50">To\xE0n h\u1EC7 th\u1ED1ng n\u0103m ${t.year}</p>
                                </div>
                            </div>
                            <span class="text-2xl font-black text-white tabular-nums" data-countup="${x.totalSubmitted}">0</span>
                        </div>

                        <div class="recap-after recap-glass rounded-xl px-4 py-4 flex items-center justify-between gap-3" style="--delay: 1.55s;">
                            <div class="flex items-center gap-3">
                                <span class="w-9 h-9 rounded-lg bg-white/10 flex items-center justify-center text-white/85"><i class="fa-solid fa-circle-check text-sm"></i></span>
                                <div>
                                    <p class="text-xs font-bold text-white">\u1EA2nh \u0111\xE3 \u0111\u01B0\u1EE3c duy\u1EC7t</p>
                                    <p class="text-[10px] text-white/50">L\u01B0u tr\u1EEF v\u0129nh vi\u1EC5n tr\xEAn VNBA</p>
                                </div>
                            </div>
                            <span class="text-2xl font-black text-white tabular-nums" data-countup="${x.totalApproved}">0</span>
                        </div>

                        <div class="recap-after recap-glass rounded-xl px-4 py-4 flex items-center justify-between gap-3" style="--delay: 2.2s;">
                            <div class="flex items-center gap-3">
                                <span class="w-9 h-9 rounded-lg bg-white/10 flex items-center justify-center text-white/85"><i class="fa-solid fa-user-plus text-sm"></i></span>
                                <div>
                                    <p class="text-xs font-bold text-white">T\xE0i kho\u1EA3n t\u1EA1o m\u1EDBi</p>
                                    <p class="text-[10px] text-white/50">Th\xE0nh vi\xEAn m\u1EDBi gia nh\u1EADp</p>
                                </div>
                            </div>
                            <span class="text-2xl font-black text-white tabular-nums" data-countup="${x.newAccounts}">0</span>
                        </div>
                    </div>

                    <p class="recap-after text-xs text-white/75 text-center" style="--delay: 2.85s;">
                        ${$?`Ri\xEAng b\u1EA1n \u0111\xE3 \u0111\xF3ng g\xF3p <strong class="text-white">${$}%</strong> kho \u1EA3nh \u0111\u01B0\u1EE3c duy\u1EC7t n\u0103m ${t.year}!`:`C\u1EA3m \u01A1n b\u1EA1n \u0111\xE3 l\xE0 m\u1ED9t ph\u1EA7n c\u1EE7a VNBUSARCHIVE n\u0103m ${t.year}.`}
                    </p>
                </div>
            `}),n.push({id:"vnba-iykyk",bgUrl:"",bgMode:"none",html:`
                <div class="flex flex-col justify-between h-full p-6 pt-14 pb-8 text-left">
                    <div>
                        <span class="recap-s1 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md recap-glass text-[10px] font-bold uppercase tracking-[0.18em] text-white/75 mb-3">
                            <i class="fa-solid fa-user-secret text-[10px]"></i> H\u1ED3 s\u01A1 m\u1EADt \xB7 VNBA '${w(t.yy)}
                        </span>
                        <h3 class="recap-s2 text-3xl font-black text-white tracking-tight leading-tight">Nh\u1EEFng con s\u1ED1 kh\xF4ng n\u1EB1m trong b\xE1o c\xE1o...</h3>
                    </div>

                    <div class="recap-stack-3 my-auto py-3">
                        <div class="recap-after recap-glass rounded-xl px-4 py-4 flex items-center justify-between gap-3" style="--delay: 0.9s;">
                            <div class="flex items-center gap-3">
                                <span class="w-9 h-9 rounded-lg bg-white/10 flex items-center justify-center text-white/80"><i class="fa-solid fa-gavel text-sm"></i></span>
                                <span class="text-sm font-bold text-white">S\u1ED1 anh T\xE0y \u0111\xE3 ban</span>
                            </div>
                            <span class="text-3xl font-black text-white font-mono tabular-nums" data-countup="1">0</span>
                        </div>

                        <div class="recap-after recap-glass rounded-xl px-4 py-4 flex items-center justify-between gap-3" style="--delay: 1.65s;">
                            <div class="flex items-center gap-3">
                                <span class="w-9 h-9 rounded-lg bg-white/10 flex items-center justify-center text-white/80"><i class="fa-solid fa-ban text-sm"></i></span>
                                <span class="text-sm font-bold text-white">S\u1ED1 em T\xE0y \u0111\xE3 ban</span>
                            </div>
                            <span class="text-3xl font-black text-white font-mono tabular-nums" data-countup="1">0</span>
                        </div>

                        <div class="recap-after recap-glass rounded-xl px-4 py-4 flex items-center justify-between gap-3" style="--delay: 2.4s;">
                            <div class="flex items-center gap-3">
                                <span class="w-9 h-9 rounded-lg bg-white/10 flex items-center justify-center text-white/80"><i class="fa-solid fa-fire text-sm"></i></span>
                                <span class="text-sm font-bold text-white">S\u1ED1 page \u0111\xE3 var</span>
                            </div>
                            <span class="text-3xl font-black text-white font-mono tabular-nums" data-countup="2">0</span>
                        </div>
                    </div>

                    <p class="recap-after text-center font-mono text-xs text-white/60 tracking-wide" style="--delay: 3.15s;">(if you know, you know \u{1F440})</p>
                </div>
            `}),n.push({id:"thank-you",bgUrl:"https://cdn.vnbusarchive.io.vn/file/1797604106932_IMG_20261218_212751.jpg",bgMode:"hero",suspense:!0,html:`
                <div class="flex flex-col justify-between h-full p-6 pt-14 pb-8 text-left">
                    <div class="recap-s1">
                        <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md recap-glass text-[10px] font-bold uppercase tracking-[0.18em] text-white/90">
                            <i class="fa-solid fa-heart text-[10px]"></i> L\u1EDDi c\u1EA3m \u01A1n \xB7 ${t.year}
                        </span>
                    </div>

                    <div class="recap-stack-3">
                        <div class="recap-boom" style="--delay: 0.95s;">
                            <h3 class="text-2xl sm:text-3xl font-black text-white tracking-tight leading-tight drop-shadow-md">
                                C\u1EA3m \u01A1n b\u1EA1n \u0111\xE3 \u0111\u1ED3ng h\xE0nh c\xF9ng VNBUSARCHIVE
                            </h3>
                        </div>

                        <div class="recap-after recap-glass rounded-xl p-4 recap-stack-2" style="--delay: 1.65s;">
                            <i class="fa-solid fa-quote-left text-white/35 text-sm"></i>
                            <p class="text-[13px] sm:text-sm text-white/90 leading-relaxed italic">
                                \u201CCh\u1EC9 m\u1ED9t l\u1EA7n th\u1EA5t b\u1EA1i c\u0169ng c\xF3 th\u1EC3 khi\u1EBFn b\u1EA1n ho\xE0i nghi v\u1EC1 m\u1ECDi gi\u1EA5c m\u01A1 m\xE0 b\u1EA1n t\u1EEBng \u1EA5p \u1EE7 trong tim. M\u1ED9t ng\xF4i sao sa d\u1EABu v\u1EADy c\u0169ng t\u1EEBng t\u1ECFa s\xE1ng r\u1EF1c r\u1EE1, h\xE3y \u0111\u1EE9ng d\u1EADy m\u1ED9t l\u1EA7n n\u1EEFa v\xE0 th\u1EAFp s\xE1ng l\u1EA1i cho nh\u1EEFng gi\u1EA5c m\u01A1 c\u1EE7a b\u1EA1n.\u201D
                            </p>
                            <div class="pt-2 border-t border-white/10 flex items-center justify-between gap-2 text-[11px]">
                                <span class="font-bold text-white">- Hoyuuna</span>
                                <span class="text-white/55 font-mono">Founder VNBUSARCHIVE</span>
                            </div>
                        </div>

                        <p class="recap-after text-center text-[11px] text-white/65 tracking-wide" style="--delay: 2.35s;">
                            H\u1EB9n g\u1EB7p l\u1EA1i b\u1EA1n tr\xEAn nh\u1EEFng cung \u0111\u01B0\u1EDDng n\u0103m ${t.year+1}
                        </p>
                    </div>
                </div>
            `});const s=t.topPhoto?.validUrl?j(t.topPhoto.validUrl,"full"):"";return n.push({id:"summary",isSummary:!0,bgUrl:"",bgMode:"none",html:`
                <div class="p-3.5 pt-9 pb-3.5 text-left">
                    <div class="recap-scale-in bg-[#101013] border border-white/15 rounded-2xl overflow-hidden shadow-2xl">
                        <!-- Top Brand Strip -->
                        <div class="px-4 py-3 flex items-center justify-between gap-2 border-b border-white/10">
                            <img src="/media/combination-b.png" alt="VNBUSARCHIVE" style="height: 34px; width: auto; margin: -8px 0;" class="opacity-95">
                            <span class="text-[11px] font-semibold text-zinc-400 truncate">@${w(t.username)}</span>
                        </div>

                        <!-- Hero Photo Banner with Editorial Title + Full Rank Overlay -->
                        <div class="relative w-full overflow-hidden bg-zinc-900" style="height: 184px;">
                            ${s?`<img src="${O(s)}" alt="" class="w-full h-full object-cover block">`:`<div class="w-full h-full flex items-center justify-center text-zinc-600 text-xs font-medium">VNBUSARCHIVE ${t.year}</div>`}
                            <div class="absolute inset-0" style="background: linear-gradient(180deg, rgba(9,9,11,0.08) 0%, rgba(9,9,11,0.45) 52%, rgba(16,16,19,0.98) 100%);"></div>
                            <div class="absolute inset-x-0 bottom-0 px-4 pb-3 pt-6 flex flex-col gap-1.5">
                                <span class="text-2xl font-black text-white tracking-tight leading-none whitespace-nowrap">${w(t.title)}</span>
                                <div>
                                    <span class="inline-block text-[11px] font-bold text-zinc-100 px-2.5 py-0.5 rounded-md border border-white/20" style="background: rgba(24,24,27,0.78);">${w(t.persona.title)}</span>
                                </div>
                            </div>
                        </div>

                        <!-- 3-Column Headline KPI Strip -->
                        <div class="px-4 pt-3 pb-2.5 grid grid-cols-3 gap-2">
                            <div class="bg-zinc-900/90 border border-white/10 rounded-xl px-2.5 py-2.5 text-center">
                                <p class="text-[9px] font-bold uppercase tracking-wider text-zinc-400">\u1EA2nh duy\u1EC7t</p>
                                <p class="text-base font-black text-white tabular-nums mt-0.5">${m(t.totalPhotos)}</p>
                            </div>
                            <div class="bg-zinc-900/90 border border-white/10 rounded-xl px-2.5 py-2.5 text-center">
                                <p class="text-[9px] font-bold uppercase tracking-wider text-zinc-400">S\u1ED1 xe</p>
                                <p class="text-base font-black text-white tabular-nums mt-0.5">${m(t.uniquePlatesCount)}</p>
                            </div>
                            <div class="bg-zinc-900/90 border border-white/10 rounded-xl px-2.5 py-2.5 text-center">
                                <p class="text-[9px] font-bold uppercase tracking-wider text-zinc-400">L\u01B0\u1EE3t xem</p>
                                <p class="text-base font-black text-white tabular-nums mt-0.5">${m(t.totalViews)}</p>
                            </div>
                        </div>

                        <!-- Signature Favorites (Zero Truncation) -->
                        <div class="px-4 pb-2.5 recap-stack-2">
                            <div class="grid grid-cols-2 gap-2">
                                <div class="bg-zinc-900/90 border border-white/10 rounded-xl px-3 py-2">
                                    <p class="text-[9px] font-bold uppercase tracking-wider text-zinc-400">Tuy\u1EBFn ru\u1ED9t</p>
                                    <p class="text-sm font-extrabold text-white mt-0.5 break-words">${w(t.topRoute?.name||"---")}</p>
                                </div>
                                <div class="bg-zinc-900/90 border border-white/10 rounded-xl px-3 py-2">
                                    <p class="text-[9px] font-bold uppercase tracking-wider text-zinc-400">Xe c\xF3 duy\xEAn</p>
                                    <p class="text-sm font-extrabold text-white mt-0.5 break-words">${w(t.topPlate?.display||"---")}</p>
                                </div>
                            </div>
                            <div class="bg-zinc-900/90 border border-white/10 rounded-xl px-3 py-2">
                                <p class="text-[9px] font-bold uppercase tracking-wider text-zinc-400">D\xF2ng xe ch\xE2n \xE1i</p>
                                <p class="text-sm font-extrabold text-white mt-0.5 leading-snug">${w(t.topModel?.name||"---")}</p>
                            </div>
                        </div>

                        <!-- 12-Month Activity Spark Chart + 3-Box Footer Meta -->
                        <div class="px-4 pb-3 recap-stack-2">
                            <div class="bg-zinc-900/90 border border-white/10 rounded-xl px-3 py-2.5">
                                <div class="flex items-center justify-between gap-2 mb-2">
                                    <span class="text-[9px] font-bold uppercase tracking-wider text-zinc-400">Nh\u1ECBp \u0111\u1ED9 12 th\xE1ng</span>
                                    <span class="text-[10px] font-bold text-white">${t.busiestMonth?`\u0110\u1EC9nh \u0111i\u1EC3m: Th\xE1ng ${t.busiestMonth.month} - ${m(t.busiestMonth.count)} \u1EA3nh`:`${t.year}`}</span>
                                </div>
                                <div class="h-12 flex items-end gap-1">${qt(t,!0)}</div>
                            </div>

                            <div class="grid grid-cols-3 gap-2">
                                <div class="bg-zinc-900/90 border border-white/10 rounded-xl px-2.5 py-2">
                                    <p class="text-[9px] font-bold uppercase tracking-wider text-zinc-400">L\u01B0\u1EE3t th\xEDch</p>
                                    <p class="text-xs font-extrabold text-white tabular-nums mt-0.5 truncate">${m(t.totalLikesReceived)}</p>
                                </div>
                                <div class="bg-zinc-900/90 border border-white/10 rounded-xl px-2.5 py-2">
                                    <p class="text-[9px] font-bold uppercase tracking-wider text-zinc-400">Thi\u1EBFt b\u1ECB</p>
                                    <p class="text-xs font-extrabold text-white mt-0.5 truncate">${w(t.topCamera?.name||"---")}</p>
                                </div>
                                <div class="bg-zinc-900/90 border border-white/10 rounded-xl px-2.5 py-2">
                                    <p class="text-[9px] font-bold uppercase tracking-wider text-zinc-400">\u0110\u1ECBa \u0111i\u1EC3m</p>
                                    <p class="text-xs font-extrabold text-white mt-0.5 truncate">${w(t.topCity?.name||"---")}</p>
                                </div>
                            </div>
                        </div>

                        <!-- Perforated Transit Ticket Tear Strip -->
                        <div class="recap-ticket-cut px-4 py-3 flex items-center justify-between text-[10px] text-zinc-400">
                            <span class="font-semibold">VNBUSARCHIVE Foundation</span>
                            <span class="font-mono font-bold text-zinc-200">vnba.io.vn</span>
                        </div>
                    </div>
                </div>
            `}),n}function Ut(){for(let t=0;t<r.countRafs.length;t++)window.cancelAnimationFrame(r.countRafs[t]);r.countRafs=[]}function re(t){if(Ut(),!t)return;t.querySelectorAll("[data-countup]").forEach((l,d)=>{const u=Number(l.getAttribute("data-countup"))||0,c=220+d*140,a=1350,e=performance.now()+c;l.textContent="0";const x=$=>{if(!Q())return;if($<e){r.countRafs.push(window.requestAnimationFrame(x));return}const s=Math.min(1,($-e)/a),i=1-Math.pow(1-s,3);l.textContent=m(Math.round(u*i)),s<1?r.countRafs.push(window.requestAnimationFrame(x)):l.textContent=m(u)};r.countRafs.push(window.requestAnimationFrame(x))})}function Lt(){for(let t=0;t<r.rouletteTimers.length;t++)clearTimeout(r.rouletteTimers[t]);r.rouletteTimers=[]}function ce(t,n){const l=r.data||{},d=["Th\xE1ng 1","Th\xE1ng 2","Th\xE1ng 3","Th\xE1ng 4","Th\xE1ng 5","Th\xE1ng 6","Th\xE1ng 7","Th\xE1ng 8","Th\xE1ng 9","Th\xE1ng 10","Th\xE1ng 11","Th\xE1ng 12"],u=["Nh\xE0 L\u01B0u Tr\u1EEF Huy\u1EC1n Tho\u1EA1i","Ng\u01B0\u1EDDi Ti\xEAn Phong","L\u1EEF Kh\xE1ch Xuy\xEAn Vi\u1EC7t","Th\u1EE3 S\u0103n T\u0103ng C\u01B0\u1EDDng","Th\u1EE3 S\u0103n Xe \u0110i\u1EC7n","T\xEDn \u0110\u1ED3 Hanoibus","T\xEDn \u0110\u1ED3 Xe Bu\xFDt Ph\u01B0\u01A1ng Nam","Chi\u1EBFn Th\u1EA7n Thaco","Tay M\xE1y B\u1EC1n B\u1EC9","T\xE1c Gi\u1EA3 Tri\u1EC7u View","C\xFA S\u0103n Cu\u1ED1i Tu\u1EA7n","Ng\u01B0\u1EDDi Ghi S\u1EED \u0110\u01B0\u1EDDng Ph\u1ED1","C\xE2y B\xECnh Lu\u1EADn S\xF4i N\u1ED5i","Ng\u01B0\u1EDDi \u1EE6ng H\u1ED9 Nhi\u1EC7t Th\xE0nh","H\xE0nh Kh\xE1ch \u0110\u1ED3ng H\xE0nh"];let c=[];return t==="route"?c=l.routePool||[]:t==="operator"?c=l.operatorPool||[]:t==="plate"?c=l.platePool||[]:t==="model"?c=l.modelPool||[]:t==="month"?c=d:t==="persona"&&(c=u),[...new Set(c)].filter(a=>a&&a!==n)}function pe(t){if(Lt(),!t)return;t.querySelectorAll("[data-roulette]").forEach(l=>{const d=l.getAttribute("data-roulette")||"route",u=l.getAttribute("data-roulette-final")||l.textContent||"",c=l.closest(".recap-slot-shell, .recap-plate-badge")||l,a=ce(d,u);if(!a.length){r.rouletteTimers.push(setTimeout(()=>{Q()&&c.classList.add("is-locked")},400));return}const e=36,x=[];let $=null;for(let o=0;o<e;o++){let y=a[Math.floor(Math.random()*a.length)];a.length>1&&y===$&&(y=a[(a.indexOf(y)+1)%a.length]),$=y,x.push(y)}x.push(u),l.textContent=u;const s=Math.max(36,Math.ceil(l.getBoundingClientRect().height));l.innerHTML=`
                <span class="recap-reel-window" style="height: ${s}px;">
                    <span class="recap-reel-track">
                        ${x.map(o=>`<span class="recap-reel-item" style="height: ${s}px;">${w(o)}</span>`).join("")}
                    </span>
                </span>
            `;const i=l.querySelector(".recap-reel-track");i&&r.rouletteTimers.push(setTimeout(()=>{if(!Q())return;const o=(x.length-1)*s;i.style.transition="transform 2.15s cubic-bezier(0.08, 0.92, 0.14, 1)",i.style.transform=`translate3d(0, -${o}px, 0)`,r.rouletteTimers.push(setTimeout(()=>{Q()&&(l.textContent=u,c.classList.add("is-locked"))},2180))},180))})}function Tt(){r.timerId&&(clearTimeout(r.timerId),r.timerId=null)}function Dt(t){Tt();const n=r.slides[r.idx];!n||n.isSummary||(r.remainingMs=t,r.slideStartedAt=Date.now(),r.timerId=setTimeout(()=>{Q()&&!r.paused&&r.idx<r.slides.length-1&&(r.idx++,ut(1))},t))}function Bt(t){const n=document.getElementById("vnba-recap-stage"),l=document.getElementById("vnba-recap-pause-actions"),d=r.slides[r.idx];if(n&&!(t&&(!d||d.isSummary))&&t!==r.paused)if(r.paused=t,n.classList.toggle("recap-paused",t),l&&l.classList.toggle("hidden",!t||!d||d.isSummary),t){l&&(l.classList.remove("recap-actions-in"),l.offsetWidth,l.classList.add("recap-actions-in"));const u=Date.now()-r.slideStartedAt;r.remainingMs=Math.max(400,r.remainingMs-u),Tt()}else Dt(r.remainingMs)}function de(){Bt(!1)}function ut(t=0){const n=document.getElementById(g);if(!n||!r.slides.length)return;Tt(),Ut(),Lt(),r.paused=!1;const l=n.querySelector("#vnba-recap-stage"),d=r.slides[r.idx],u=n.querySelector("#vnba-recap-bars"),c=n.querySelector("#vnba-recap-bg"),a=n.querySelector("#vnba-recap-body"),e=n.querySelector("#vnba-recap-page-actions"),x=n.querySelector("#vnba-recap-pause-actions");if(x&&x.classList.add("hidden"),l&&(l.classList.remove("recap-paused"),l.classList.toggle("recap-stage-auto",!!(d&&d.isSummary))),u&&(u.innerHTML=r.slides.map(($,s)=>{let i="";return s<r.idx?i='<div class="h-full recap-progress-fill w-full rounded-full"></div>':s===r.idx&&(i=`<div class="h-full recap-progress-fill ${d.isSummary?"w-full":"recap-bar-fill is-running"} rounded-full"></div>`),`<div class="flex-1 h-[3px] recap-progress-track rounded-full overflow-hidden cursor-pointer" onclick="event.stopPropagation(); app.routeRecap.goTo(${s})">${i}</div>`}).join("")),c){const $=document.createElement("div");if($.className="recap-bg-layer",d.bgUrl){let i="w-full h-full object-cover",o="bg-gradient-to-b from-black/75 via-black/45 to-[#09090b]";d.bgMode==="hero"?(i+=d.suspense?" opacity-80 recap-bg-unblur":" opacity-80 recap-kenburns",o="bg-gradient-to-b from-black/55 via-black/25 to-[#09090b]"):d.bgMode==="dark-blur"?(i+=" blur-md opacity-25 scale-110",o="bg-gradient-to-b from-[#09090b]/82 via-[#09090b]/74 to-[#09090b]"):i+=" blur-[2px] opacity-45 recap-kenburns",$.innerHTML=`
                    <img src="${O(d.bgUrl)}" decoding="async" alt="" class="${i}">
                    <div class="absolute inset-0 ${o}"></div>
                    <div class="absolute inset-0 recap-grain opacity-60"></div>
                `}else $.innerHTML='<div class="absolute inset-0 bg-[#09090b]"></div><div class="absolute inset-0 recap-grain opacity-50"></div>';const s=Array.from(c.children);s.forEach(i=>i.classList.add("recap-bg-old")),c.appendChild($),s.length>0&&setTimeout(()=>{s.forEach(i=>{i.parentNode===c&&i.remove()})},360)}a&&(r.bodyAnimTimer&&(clearTimeout(r.bodyAnimTimer),r.bodyAnimTimer=null),a.classList.remove("recap-slide-in-fade"),a.offsetWidth,a.innerHTML=d.html,a.classList.add("recap-slide-in-fade"),r.bodyAnimTimer=setTimeout(()=>{a.classList.remove("recap-slide-in-fade"),r.bodyAnimTimer=null},310),re(a),pe(a)),e&&(d.isSummary?(e.classList.remove("hidden"),e.classList.remove("recap-actions-in"),e.offsetWidth,e.classList.add("recap-actions-in")):e.classList.add("hidden")),Dt(10200)}function ue(t){if(!r.slides.length)return;const n=Math.max(0,Math.min(r.slides.length-1,t));if(n===r.idx)return;const l=n>r.idx?1:-1;r.idx=n,ut(l)}function ft(){r.slides.length&&r.idx<r.slides.length-1&&(r.idx++,ut(1))}function ht(){r.slides.length&&r.idx>0&&(r.idx--,ut(-1))}function fe(){ne();const t=document.getElementById(g);if(!t)return null;t.innerHTML=`
            <div class="w-full flex items-center justify-center gap-3 sm:gap-5">
                <button type="button" id="vnba-recap-prev-btn" class="hidden sm:flex items-center justify-center w-10 h-10 rounded-full bg-card border border-border text-foreground hover:bg-accent transition shrink-0" aria-label="Slide tr\u01B0\u1EDBc">
                    <i class="fa-solid fa-chevron-left text-sm"></i>
                </button>
                <div id="vnba-recap-stage" class="relative w-full max-w-[420px] h-[76vh] min-h-[620px] max-h-[760px] rounded-2xl overflow-hidden bg-[#09090b] border border-border shadow-xl select-none">
                    <div id="vnba-recap-bg" class="absolute inset-0 z-0 pointer-events-none"></div>
                    <div id="vnba-recap-bars" class="absolute top-3 left-3 right-3 z-30 flex items-center gap-1.5"></div>
                    <div id="vnba-recap-body" class="relative z-20 w-full h-full"></div>
                </div>
                <button type="button" id="vnba-recap-next-btn" class="hidden sm:flex items-center justify-center w-10 h-10 rounded-full bg-card border border-border text-foreground hover:bg-accent transition shrink-0" aria-label="Slide ti\u1EBFp">
                    <i class="fa-solid fa-chevron-right text-sm"></i>
                </button>
            </div>

            <div id="vnba-recap-pause-actions" class="hidden w-full max-w-[420px] mt-4 grid grid-cols-2 gap-1">
                <button type="button" id="vnba-recap-resume-btn" onclick="app.routeRecap.resume()" class="py-3 px-3 rounded-md bg-black text-white font-bold text-xs flex items-center justify-center gap-2 transition shadow-sm">
                    <i class="fa-solid fa-play"></i> Ti\u1EBFp t\u1EE5c
                </button>
                <button type="button" id="vnba-recap-pause-download-btn" onclick="app.routeRecap.downloadCurrentSlide()" class="py-3 px-3 rounded-md bg-card border border-border text-foreground hover:bg-accent font-bold text-xs flex items-center justify-center gap-2 transition shadow-sm">
                    <i class="fa-solid fa-download"></i> Chia s\u1EBB tr\u1EA1m n\xE0y
                </button>
            </div>

            <div id="vnba-recap-page-actions" class="hidden w-full max-w-[420px] mt-4 grid grid-cols-2 gap-1">
                <button type="button" id="vnba-recap-download-btn" onclick="app.routeRecap.downloadCard()" class="py-3 px-3 rounded-md bg-black text-white font-bold text-xs flex items-center justify-center gap-2 transition shadow-sm">
                    <i class="fa-solid fa-download"></i> Chia s\u1EBB \u1EA3nh
                </button>
                <button type="button" id="vnba-recap-share-btn" onclick="app.routeRecap.shareProfile()" class="py-3 px-3 rounded-md bg-card border border-border text-foreground hover:bg-accent font-bold text-xs flex items-center justify-center gap-2 transition shadow-sm">
                    <i class="fa-solid fa-share-nodes"></i> Chia s\u1EBB h\u1ED3 s\u01A1
                </button>
            </div>
        `,t.querySelector("#vnba-recap-prev-btn").addEventListener("click",ht),t.querySelector("#vnba-recap-next-btn").addEventListener("click",ft);const n=t.querySelector("#vnba-recap-stage"),l=u=>{if(u.target.closest("button, a"))return;const c=r.slides[r.idx];!c||c.isSummary||r.paused||(r.justLockedPause=!1,clearTimeout(r.holdTimer),r.holdTimer=setTimeout(()=>{r.justLockedPause=!0,Bt(!0)},240))},d=()=>{clearTimeout(r.holdTimer),r.justLockedPause&&setTimeout(()=>{r.justLockedPause=!1},160)};return n.addEventListener("mousedown",l),n.addEventListener("mouseup",d),n.addEventListener("mouseleave",()=>clearTimeout(r.holdTimer)),n.addEventListener("touchstart",u=>{u.touches&&u.touches[0]&&(r.touchStartX=u.touches[0].clientX,r.touchStartY=u.touches[0].clientY),l(u)},{passive:!0}),n.addEventListener("touchmove",u=>{if(!u.touches||!u.touches[0])return;const c=Math.abs(u.touches[0].clientX-r.touchStartX),a=Math.abs(u.touches[0].clientY-r.touchStartY);(c>14||a>14)&&clearTimeout(r.holdTimer)},{passive:!0}),n.addEventListener("touchend",u=>{const c=r.justLockedPause;if(d(),c||!u.changedTouches||!u.changedTouches[0])return;const a=u.changedTouches[0].clientX-r.touchStartX,e=u.changedTouches[0].clientY-r.touchStartY;Math.abs(a)>42&&Math.abs(a)>Math.abs(e)&&(a<0?ft():ht())},{passive:!0}),n.addEventListener("touchcancel",()=>clearTimeout(r.holdTimer),{passive:!0}),n.addEventListener("click",u=>{if(r.justLockedPause||u.target.closest("button, a"))return;if(r.paused){Bt(!1);return}const c=n.getBoundingClientRect();(u.clientX-c.left)/c.width<.32?ht():ft()}),t}function zt(){r.isActive=!1,Tt(),Ut(),Lt(),clearTimeout(r.holdTimer)}async function Wt(t){if(!app.user)return app.utils.navigate("/auth");const n=t||$t();r.year=n,r.isActive=!0,r.idx=0,app.views.switch("route-recap-view",!1);const l=At(n);document.title=`${l} | VNBUSARCHIVE`;const d=document.getElementById("route-recap-crumb");d&&(d.textContent=l),app.loadingBar&&app.loadingBar.finish&&app.loadingBar.finish();const u=fe();if(!u)return;const c=u.querySelector("#vnba-recap-body"),a=u.querySelector("#vnba-recap-bg");a&&(a.innerHTML='<div class="absolute inset-0 bg-[#09090b]"></div><div class="absolute inset-0 recap-grain opacity-50"></div>'),c&&(c.innerHTML=`
                <div class="flex flex-col items-center justify-center h-full text-center px-6">
                    <span class="tracker-dots text-white/85 mb-4" aria-hidden="true"><span></span><span></span><span></span></span>
                    <p class="text-lg font-black tracking-tight text-white">${w(l)}</p>
                    <p class="text-xs text-zinc-400 mt-1.5">\u0110ang gh\xE9p l\u1EA1i h\xE0nh tr\xECnh n\u0103m ${n} c\u1EE7a b\u1EA1n...</p>
                </div>
            `),r.keyHandler||(r.keyHandler=e=>{Q()&&(e.key==="ArrowRight"||e.key===" "?(e.preventDefault(),ft()):e.key==="ArrowLeft"&&(e.preventDefault(),ht()))},document.addEventListener("keydown",r.keyHandler));try{const e=await ie(n);if(!Q())return;r.data=e,r.slides=oe(e);const x=new Set;r.slides.forEach($=>{if($.bgUrl&&!x.has($.bgUrl)){x.add($.bgUrl);const s=new Image;s.decoding="async",s.src=$.bgUrl}}),r.idx=0,ut()}catch(e){if(!Q())return;c&&(c.innerHTML=`
                    <div class="flex flex-col items-center justify-center h-full text-center px-6">
                        <i class="fa-solid fa-triangle-exclamation text-red-400 text-2xl mb-3"></i>
                        <p class="text-sm font-bold text-white mb-1">Kh\xF4ng th\u1EC3 t\u1EA3i d\u1EEF li\u1EC7u</p>
                        <p class="text-xs text-zinc-400">${w(e?.message||"Vui l\xF2ng th\u1EED l\u1EA1i sau.")}</p>
                    </div>
                `)}}function he(t){const n=t?`/profile/route/${t}`:"/profile/route";window.location.pathname!==n?app.utils.navigate(n):Wt(t)}function it(t){return new Promise(n=>{if(!t)return n(null);const l=new Image;l.crossOrigin="anonymous",l.onload=()=>n(l),l.onerror=()=>n(null),l.src=t})}function _(t,n,l,d,u,c){t.beginPath(),t.moveTo(n+c,l),t.arcTo(n+d,l,n+d,l+u,c),t.arcTo(n+d,l+u,n,l+u,c),t.arcTo(n,l+u,n,l,c),t.arcTo(n,l,n+d,l,c),t.closePath()}async function Ot(){const t=r.data;if(!t)return;const n=document.getElementById("vnba-recap-download-btn"),l=n?n.innerHTML:"";n&&(n.disabled=!0,n.innerHTML='<span class="tracker-dots tracker-dots-sm" aria-hidden="true"><span></span><span></span><span></span></span> \u0110ang t\u1EA1o...');try{const c=document.createElement("canvas");c.width=1080,c.height=1920;const a=c.getContext("2d");a.fillStyle="#09090b",a.fillRect(0,0,1080,1920);const[e,x]=await Promise.all([it(t.topPhoto?.validUrl?j(t.topPhoto.validUrl,"full"):""),it("/media/combination-b.png")]);if(e){a.save(),a.globalAlpha=.2;const C=Math.max(1080/e.width,960/e.height),U=e.width*C,M=e.height*C;a.drawImage(e,(1080-U)/2,0,U,M),a.restore();const R=a.createLinearGradient(0,0,0,960);R.addColorStop(0,"rgba(9,9,11,0.3)"),R.addColorStop(1,"#09090b"),a.fillStyle=R,a.fillRect(0,0,1080,980)}const $=64,s=$,i=80,o=1080-$*2,y=1760;a.save(),_(a,s,i,o,y,36),a.fillStyle="#101013",a.fill(),a.clip();const v=s+48,T=o-96;let f=i+38;if(x){const U=x.height/x.width*310;a.drawImage(x,v-10,f+18-U/2,310,U)}a.fillStyle="#a1a1aa",a.font='600 28px "Be Vietnam Pro", system-ui, sans-serif',a.textAlign="right",a.fillText(`@${t.username}`,v+T,f+29),a.textAlign="left",f+=66,a.fillStyle="rgba(255,255,255,0.1)",a.fillRect(s,f,o,2);const S=540;if(a.save(),a.beginPath(),a.rect(s,f,o,S),a.clip(),a.fillStyle="#18181b",a.fillRect(s,f,o,S),e){const C=Math.max(o/e.width,S/e.height),U=e.width*C,M=e.height*C;a.drawImage(e,s+(o-U)/2,f+(S-M)/2,U,M)}const H=a.createLinearGradient(0,f,0,f+S);H.addColorStop(0,"rgba(9,9,11,0.08)"),H.addColorStop(.52,"rgba(9,9,11,0.48)"),H.addColorStop(1,"#101013"),a.fillStyle=H,a.fillRect(s,f,o,S),a.restore(),a.fillStyle="#fafafa",a.font='900 72px "Be Vietnam Pro", system-ui, sans-serif',a.fillText(t.title,v,f+S-86),a.font='700 26px "Be Vietnam Pro", system-ui, sans-serif';const J=t.persona.title,F=Math.min(T,a.measureText(J).width+44);a.fillStyle="rgba(24,24,27,0.82)",_(a,v,f+S-62,F,48,12),a.fill(),a.strokeStyle="rgba(255,255,255,0.22)",a.lineWidth=2,a.stroke(),a.fillStyle="#f4f4f5",a.fillText(J,v+22,f+S-29),f+=S+26;const h=20,b=(T-h*2)/3,P=148;[{label:"\u1EA2NH DUY\u1EC6T",val:m(t.totalPhotos)},{label:"S\u1ED0 XE",val:m(t.uniquePlatesCount)},{label:"L\u01AF\u1EE2T XEM",val:m(t.totalViews)}].forEach((C,U)=>{const M=v+U*(b+h);a.fillStyle="#18181b",_(a,M,f,b,P,22),a.fill(),a.strokeStyle="#27272a",a.lineWidth=2,a.stroke(),a.textAlign="center",a.fillStyle="#a1a1aa",a.font='700 20px "Be Vietnam Pro", system-ui, sans-serif',a.fillText(C.label,M+b/2,f+48),a.fillStyle="#fafafa",a.font='900 44px "Be Vietnam Pro", system-ui, sans-serif',a.fillText(C.val,M+b/2,f+110)}),a.textAlign="left",f+=P+22;const A=20,q=(T-A)/2,L=144;[{label:"TUY\u1EBEN RU\u1ED8T",val:t.topRoute?.name||"---"},{label:"XE C\xD3 DUY\xCAN",val:t.topPlate?.display||"---"}].forEach((C,U)=>{const M=v+U*(q+A);a.fillStyle="#18181b",_(a,M,f,q,L,22),a.fill(),a.strokeStyle="#27272a",a.lineWidth=2,a.stroke(),a.fillStyle="#a1a1aa",a.font='700 20px "Be Vietnam Pro", system-ui, sans-serif',a.fillText(C.label,M+28,f+46),a.fillStyle="#fafafa",a.font='800 38px "Be Vietnam Pro", system-ui, sans-serif',a.fillText(String(C.val),M+28,f+106)}),f+=L+22;const z=142;a.fillStyle="#18181b",_(a,v,f,T,z,22),a.fill(),a.strokeStyle="#27272a",a.lineWidth=2,a.stroke(),a.fillStyle="#a1a1aa",a.font='700 20px "Be Vietnam Pro", system-ui, sans-serif',a.fillText("D\xD2NG XE CH\xC2N \xC1I",v+28,f+46),a.fillStyle="#fafafa",a.font='800 36px "Be Vietnam Pro", system-ui, sans-serif',a.fillText(String(t.topModel?.name||"---"),v+28,f+102),f+=z+22;const V=264;a.fillStyle="#18181b",_(a,v,f,T,V,22),a.fill(),a.strokeStyle="#27272a",a.lineWidth=2,a.stroke(),a.fillStyle="#a1a1aa",a.font='700 20px "Be Vietnam Pro", system-ui, sans-serif',a.fillText("NH\u1ECAP \u0110\u1ED8 12 TH\xC1NG",v+28,f+46),a.fillStyle="#fafafa",a.textAlign="right",a.fillText(t.busiestMonth?`\u0110\u1EC9nh \u0111i\u1EC3m: Th\xE1ng ${t.busiestMonth.month} - ${m(t.busiestMonth.count)} \u1EA3nh`:`${t.year}`,v+T-28,f+46),a.textAlign="left";const N=Math.max(1,...t.monthCounts),Y=v+28,W=T-56,tt=14,et=(W-tt*11)/12,xt=136,at=f+210;t.monthCounts.forEach((C,U)=>{const M=t.busiestMonth&&t.busiestMonth.month===U+1,R=C>0?Math.max(18,Math.round(C/N*xt)):10,vt=Y+U*(et+tt);a.fillStyle=M?"#fafafa":C>0?"rgba(255,255,255,0.42)":"rgba(255,255,255,0.12)",_(a,vt,at-R,et,R,6),a.fill(),a.fillStyle=M?"#fafafa":"#71717a",a.font=(M?"700 ":"500 ")+"18px ui-monospace, Menlo, monospace",a.textAlign="center",a.fillText(String(U+1),vt+et/2,at+28)}),a.textAlign="left",f+=V+22;const ct=20,nt=(T-ct*2)/3,mt=138;[{label:"L\u01AF\u1EE2T TH\xCDCH",val:m(t.totalLikesReceived)},{label:"THI\u1EBET B\u1ECA",val:t.topCamera?.name||"---"},{label:"\u0110\u1ECAA \u0110I\u1EC2M",val:t.topCity?.name||"---"}].forEach((C,U)=>{const M=v+U*(nt+ct);a.fillStyle="#18181b",_(a,M,f,nt,mt,22),a.fill(),a.strokeStyle="#27272a",a.lineWidth=2,a.stroke(),a.fillStyle="#a1a1aa",a.font='700 19px "Be Vietnam Pro", system-ui, sans-serif',a.fillText(C.label,M+24,f+44),a.fillStyle="#fafafa",a.font='800 30px "Be Vietnam Pro", system-ui, sans-serif';let R=String(C.val);for(;R.length>3&&a.measureText(R).width>nt-48;)R=R.slice(0,-1);R!==String(C.val)&&(R=R.slice(0,-1)+"\u2026"),a.fillText(R,M+24,f+98)}),a.restore(),_(a,s,i,o,y,36),a.strokeStyle="#27272a",a.lineWidth=3,a.stroke();const G=i+y-112;a.save(),a.setLineDash([12,10]),a.strokeStyle="#3f3f46",a.lineWidth=3,a.beginPath(),a.moveTo(s+28,G),a.lineTo(s+o-28,G),a.stroke(),a.restore(),a.fillStyle="#09090b",a.beginPath(),a.arc(s,G,24,0,Math.PI*2),a.arc(s+o,G,24,0,Math.PI*2),a.fill();const pt=i+y-44;a.fillStyle="#a1a1aa",a.font='600 24px "Be Vietnam Pro", system-ui, sans-serif',a.fillText("VNBUSARCHIVE Foundation",v,pt),a.textAlign="right",a.fillStyle="#fafafa",a.fillText("vnba.io.vn",v+T,pt);const gt=c.toDataURL("image/png"),K=document.createElement("a");K.href=gt,K.download=`VNBA-Route-${t.yy}-${(t.username||"user").replace(/[^a-z0-9_-]/gi,"")}.png`,document.body.appendChild(K),K.click(),K.remove(),app.toast&&app.toast.show&&app.toast.show("success","\u0110\xE3 t\u1EA3i xu\u1ED1ng","\u1EA2nh \u0111\xE3 \u0111\u01B0\u1EE3c l\u01B0u v\u1EC1 m\xE1y")}catch(d){console.error("VNBA Route PNG export error:",d),app.toast&&app.toast.show&&app.toast.show("error","L\u1ED7i","Kh\xF4ng th\u1EC3 xu\u1EA5t \u1EA3nh Story, vui l\xF2ng th\u1EED l\u1EA1i.")}finally{n&&(n.disabled=!1,n.innerHTML=l)}}function xe(){const t=r.data;!t||!t.userId||(app.utils&&app.utils.shareProfile?app.utils.shareProfile(t.userId,t.username):app.utils&&app.utils.shareLink&&app.utils.shareLink("/user/"+t.userId,"H\u1ED3 s\u01A1 c\u1EE7a "+(t.username||"Th\xE0nh vi\xEAn"),"\u0110\xE3 sao ch\xE9p li\xEAn k\u1EBFt h\u1ED3 s\u01A1!"))}function D(t,n,l,d,u,c,a=6){const e=String(n||"").split(/\s+/);let x="",$=[];for(let s=0;s<e.length;s++){const i=x?`${x} ${e[s]}`:e[s];if(t.measureText(i).width>u&&x){if($.push(x),x=e[s],$.length>=a-1){x=e.slice(s).join(" ");break}}else x=i}return x&&$.push(x),$.forEach((s,i)=>{t.fillText(s,l,d+i*c)}),d+$.length*c}function X(t,n,l,d,u,c=24){t.fillStyle="rgba(24, 24, 27, 0.82)",_(t,n,l,d,u,c),t.fill(),t.strokeStyle="rgba(255, 255, 255, 0.14)",t.lineWidth=2,t.stroke()}function Ht(t,n,l,d,u,c){if(!n)return;const a=Math.max(u/n.width,c/n.height),e=n.width*a,x=n.height*a;t.drawImage(n,l+(u-e)/2,d+(c-x)/2,e,x)}async function me(){const t=r.data,n=r.slides[r.idx];if(!t||!n)return;if(n.isSummary)return Ot();const l=document.getElementById("vnba-recap-pause-download-btn"),d=l?l.innerHTML:"";l&&(l.disabled=!0,l.innerHTML='<span class="tracker-dots tracker-dots-sm" aria-hidden="true"><span></span><span></span><span></span></span> \u0110ang t\u1EA1o...');try{const a=document.createElement("canvas");a.width=1080,a.height=1920;const e=a.getContext("2d");e.fillStyle="#09090b",e.fillRect(0,0,1080,1920);const x={},$=[it(n.bgUrl||"").then(h=>{x.bg=h}),it("/media/combination-b.png").then(h=>{x.logo=h})];if(n.id==="first-last"&&t.firstPhoto?.validUrl&&t.lastPhoto?.validUrl&&($.push(it(j(t.firstPhoto.validUrl,"full")).then(h=>{x.first=h})),$.push(it(j(t.lastPhoto.validUrl,"full")).then(h=>{x.last=h}))),n.id==="top-photo"&&t.topPhoto?.validUrl&&$.push(it(j(t.topPhoto.validUrl,"full")).then(h=>{x.top=h})),await Promise.all($),x.bg){e.save(),e.globalAlpha=n.bgMode==="hero"?.78:n.bgMode==="soft"?.45:.22,Ht(e,x.bg,0,0,1080,1920),e.restore();const h=e.createLinearGradient(0,0,0,1920);n.bgMode==="hero"?(h.addColorStop(0,"rgba(9,9,11,0.62)"),h.addColorStop(.45,"rgba(9,9,11,0.35)"),h.addColorStop(1,"#09090b")):(h.addColorStop(0,"rgba(9,9,11,0.82)"),h.addColorStop(.5,"rgba(9,9,11,0.72)"),h.addColorStop(1,"#09090b")),e.fillStyle=h,e.fillRect(0,0,1080,1920)}const s=76,i=1080-s*2,o='"Be Vietnam Pro", system-ui, sans-serif',y="ui-monospace, Menlo, monospace",v=h=>app.utils?.displayPlate?app.utils.displayPlate(h):h||"",T=h=>{if(!h)return"";const b=new Date(new Date(h).getTime()+7*36e5);return isNaN(b.getTime())?"":`${String(b.getUTCDate()).padStart(2,"0")}/${String(b.getUTCMonth()+1).padStart(2,"0")}/${b.getUTCFullYear()}`};if(x.logo){const b=x.logo.height/x.logo.width*310;e.drawImage(x.logo,s-10,108-b/2,310,b)}e.fillStyle="rgba(255,255,255,0.68)",e.font=`600 28px ${o}`,e.textAlign="right",e.fillText(`@${t.username}`,1080-s,118),e.textAlign="left";const f=(h,b)=>{e.font=`700 24px ${o}`;const P=e.measureText(h.toUpperCase()).width+44;X(e,s,b,P,52,12),e.fillStyle="rgba(255,255,255,0.88)",e.fillText(h.toUpperCase(),s+22,b+34)},S=(h,b,P)=>{const A=82+b.length*92;X(e,s,P,i,A,26),e.fillStyle="rgba(255,255,255,0.55)",e.font=`700 22px ${o}`,e.fillText(h.toUpperCase(),s+36,P+50);const q=Math.max(1,b[0]?.count||1);return b.forEach((L,z)=>{const V=P+96+z*92;e.fillStyle="#fafafa",e.font=`700 28px ${o}`;let N=`#${z+1}  ${L.name}`;for(;N.length>6&&e.measureText(N).width>i-220;)N=N.slice(0,-1);N!==`#${z+1}  ${L.name}`&&(N=N.slice(0,-1)+"\u2026"),e.fillText(N,s+36,V),e.textAlign="right",e.fillStyle="rgba(255,255,255,0.85)",e.font=`700 26px ${y}`,e.fillText(L.rightText||`${m(L.count)} \u1EA3nh`,s+i-36,V),e.textAlign="left";const Y=V+18,W=i-72;e.fillStyle="rgba(255,255,255,0.14)",_(e,s+36,Y,W,14,7),e.fill();const tt=Math.max(.12,L.count/q);e.fillStyle=z===0?"#fafafa":"rgba(255,255,255,0.44)",_(e,s+36,Y,W*tt,14,7),e.fill()}),P+A},H=(h,b)=>{h.forEach((P,I)=>{const A=b+I*144;X(e,s,A,i,122,24),e.fillStyle="rgba(255,255,255,0.75)",e.font=`600 28px ${o}`,e.fillText(P.label,s+38,A+72),e.textAlign="right",e.fillStyle="#fafafa",e.font=`900 44px ${o}`,e.fillText(String(P.val),s+i-38,A+76),e.textAlign="left"})};if(n.id==="cover")e.fillStyle="rgba(255,255,255,0.6)",e.font=`700 28px ${o}`,e.fillText("H\xC0NH TR\xCCNH L\u01AFU TR\u1EEE",s,680),e.fillStyle="#fafafa",e.font=`900 132px ${o}`,e.fillText(`ROUTE '${t.yy}`,s,825),e.fillStyle="rgba(255,255,255,0.28)",e.fillRect(s,890,i,4),e.fillStyle="#fafafa",e.fillRect(s,890,i*.7,4),e.fillStyle="rgba(255,255,255,0.78)",e.font=`500 34px ${o}`,D(e,`M\u1ED7i \u0111i\u1EC3m d\u1EEBng l\xE0 m\u1ED9t b\u1EE9c \u1EA3nh. C\xF9ng tua l\u1EA1i to\xE0n b\u1ED9 cung \u0111\u01B0\u1EDDng b\u1EA1n \u0111\xE3 \u0111i qua trong n\u0103m ${t.year}.`,s,975,i,50,4);else if(n.id==="impact")f("D\u1EA5u \u1EA5n \u0111\xF3ng g\xF3p",220),e.fillStyle="#fafafa",e.font=`900 164px ${o}`,e.fillText(m(t.totalPhotos),s,490),e.fillStyle="rgba(255,255,255,0.9)",e.font=`700 42px ${o}`,e.fillText("b\u1EE9c \u1EA3nh \u0111\xE3 \u0111\u01B0\u1EE3c l\u01B0u tr\u1EEF",s,560),e.fillStyle="rgba(255,255,255,0.6)",e.font=`500 28px ${o}`,e.fillText(`Ghi l\u1EA1i ${m(t.uniquePlatesCount)} chi\u1EBFc xe trong ${m(t.uniqueDaysCount)} ng\xE0y b\u1EA5m m\xE1y.`,s,620),H([{label:"T\u1ED5ng l\u01B0\u1EE3t xem",val:m(t.totalViews)},{label:"L\u01B0\u1EE3t th\xEDch nh\u1EADn \u0111\u01B0\u1EE3c",val:m(t.totalLikesReceived)},{label:"B\xECnh lu\u1EADn & t\u01B0\u01A1ng t\xE1c",val:m(t.totalCommentsReceived+t.likesGiven+t.commentsWritten)}],1120);else if(n.id==="supporter")f(`H\xE0nh kh\xE1ch n\u0103m ${t.year}`,260),e.fillStyle="#fafafa",e.font=`900 66px ${o}`,D(e,"C\u1EA3m \u01A1n b\u1EA1n \u0111\xE3 \u0111\u1ED3ng h\xE0nh c\xF9ng VNBUSARCHIVE",s,440,i,84,3),H([{label:"\u1EA2nh \u0111\xE3 th\xEDch",val:m(t.likesGiven)},{label:"B\xECnh lu\u1EADn \u0111\xE3 g\xF3p",val:m(t.commentsWritten)}],960);else if(n.id==="first-last"&&t.firstPhoto&&t.lastPhoto)f("Kh\u1EDFi \u0111\u1EA7u & Hi\u1EC7n t\u1EA1i",210),e.fillStyle="#fafafa",e.font=`900 54px ${o}`,e.fillText("T\u1EEB chuy\u1EBFn \u0111\u1EA7u ti\xEAn \u0111\u1EBFn m\u1EDBi nh\u1EA5t",s,340),[{tag:`M\u1EDE B\xC1T \xB7 ${T(t.firstPhoto.created_at)}`,p:t.firstPhoto,img:x.first,y:400},{tag:`G\u1EA6N NH\u1EA4T \xB7 ${T(t.lastPhoto.created_at)}`,p:t.lastPhoto,img:x.last,y:1090}].forEach(b=>{X(e,s,b.y,i,610,28),e.fillStyle="#fafafa",e.font=`700 26px ${o}`,e.fillText(b.tag,s+32,b.y+52),e.textAlign="right",e.fillText(v(b.p.license_plate),s+i-32,b.y+52),e.textAlign="left",e.save(),e.beginPath(),e.rect(s+2,b.y+76,i-4,456),e.clip(),Ht(e,b.img,s+2,b.y+76,i-4,456),e.restore(),e.fillStyle="rgba(255,255,255,0.72)",e.font=`600 24px ${o}`,e.fillText(String(b.p.operator||"VNBUSARCHIVE").slice(0,42),s+32,b.y+576)});else if(n.id==="route"&&t.topRoute){f("Tuy\u1EBFn ru\u1ED9t",220),e.fillStyle="rgba(255,255,255,0.78)",e.font=`600 32px ${o}`,e.fillText("Tuy\u1EBFn b\u1EA1n b\u1EA5m m\xE1y nhi\u1EC1u nh\u1EA5t",s,860),e.font=`900 84px ${o}`;const h=Math.min(i,e.measureText(t.topRoute.name).width+76);e.fillStyle="#fafafa",_(e,s,895,h,120,24),e.fill(),e.fillStyle="#09090b",e.fillText(t.topRoute.name,s+38,982),e.fillStyle="rgba(255,255,255,0.88)",e.font=`700 34px ${o}`,e.fillText(`Xu\u1EA5t hi\u1EC7n ${m(t.topRoute.count)} l\u1EA7n trong n\u0103m ${t.year}`,s,1080),t.topRoutes.length>1&&S(`Top ${t.topRoutes.length} tuy\u1EBFn xu\u1EA5t hi\u1EC7n nhi\u1EC1u nh\u1EA5t`,t.topRoutes,1140)}else if(n.id==="operator"&&t.topOperator){f("\u0110\u01A1n v\u1ECB v\u1EADn h\xE0nh",220),e.fillStyle="rgba(255,255,255,0.78)",e.font=`600 32px ${o}`,e.fillText("\u0110\u01A1n v\u1ECB v\u1EADn h\xE0nh g\u1EAFn b\xF3 nh\u1EA5t",s,880),e.fillStyle="#fafafa",e.font=`900 62px ${o}`;const h=D(e,t.topOperator.name,s,965,i,76,3);e.fillStyle="rgba(255,255,255,0.85)",e.font=`700 32px ${o}`,e.fillText(`${m(t.topOperator.count)} b\u1EE9c \u1EA3nh \u0111\u01B0\u1EE3c ghi nh\u1EADn trong n\u0103m ${t.year}`,s,h+18),t.topOperators.length>1&&S(`Top ${t.topOperators.length} \u0111\u01A1n v\u1ECB v\u1EADn h\xE0nh`,t.topOperators,h+84)}else if(n.id==="vehicle"&&t.topPlate){f("Chuy\u1EBFn xe c\xF3 duy\xEAn",220),e.fillStyle="rgba(255,255,255,0.78)",e.font=`600 32px ${o}`,e.fillText("Chi\u1EBFc xe l\u1ECDt v\xE0o \u1ED1ng k\xEDnh nhi\u1EC1u nh\u1EA5t",s,1220),e.font=`900 84px ${o}`;const h=Math.min(i,e.measureText(t.topPlate.display).width+88);e.fillStyle="rgba(9,9,11,0.85)",_(e,s,1255,h,126,22),e.fill(),e.strokeStyle="rgba(250,250,250,0.88)",e.lineWidth=4,e.stroke(),e.fillStyle="#fafafa",e.fillText(t.topPlate.display,s+44,1344),X(e,s,1425,i,146,24),e.fillStyle="rgba(255,255,255,0.9)",e.font=`700 34px ${o}`,D(e,`C\u1EA3 hai \u0111\xE3 t\xECnh c\u1EDD ch\u1EA1m m\u1EB7t nhau ${m(t.topPlate.count)} l\u1EA7n tr\xEAn \u0111\u01B0\u1EDDng ph\u1ED1 su\u1ED1t n\u0103m ${t.year}.`,s+36,1488,i-72,48,2)}else if(n.id==="model"&&t.topModel){f("D\xF2ng xe ch\xE2n \xE1i",220),e.fillStyle="rgba(255,255,255,0.78)",e.font=`600 32px ${o}`,e.fillText("D\xF2ng xe chi\u1EBFm s\xF3ng \u1ED1ng k\xEDnh nhi\u1EC1u nh\u1EA5t",s,900),e.fillStyle="#fafafa",e.font=`900 64px ${o}`;const h=D(e,t.topModel.name,s,985,i,78,3);e.fillStyle="rgba(255,255,255,0.85)",e.font=`700 32px ${o}`,e.fillText(`${m(t.topModel.count)} b\u1EE9c \u1EA3nh trong n\u0103m ${t.year}`,s,h+18),t.topModels.length>1&&S(`Top ${t.topModels.length} d\xF2ng xe y\xEAu th\xEDch`,t.topModels,h+84)}else if(n.id==="rare-finds"){f("Khai ph\xE1 & H\xE0ng hi\u1EBFm",220),e.fillStyle="#fafafa",e.font=`900 164px ${o}`,e.fillText(m(t.firstSpotCount),s,490),e.fillStyle="rgba(255,255,255,0.9)",e.font=`700 40px ${o}`,e.fillText("chi\u1EBFc xe do b\u1EA1n khai ph\xE1 \u0111\u1EA7u ti\xEAn",s,560),e.fillStyle="rgba(255,255,255,0.6)",e.font=`500 28px ${o}`,e.fillText("L\xE0 ng\u01B0\u1EDDi \u0111\u1EA7u ti\xEAn tr\xEAn VNBUSARCHIVE ghi l\u1EA1i c\xE1c bi\u1EC3n s\u1ED1 n\xE0y.",s,620);const h=(i-28)/2;[{label:"Xe t\u0103ng c\u01B0\u1EDDng",sub:"Ch\u1EA1y m\u01B0\u1EE3n tuy\u1EBFn",val:m(t.borrowedCount)},{label:"Tuy\u1EBFn \u0111\xE3 \u0111i qua",sub:"Trong b\u1ED9 s\u01B0u t\u1EADp",val:m(t.uniqueRoutesCount)}].forEach((b,P)=>{const I=s+P*(h+28);X(e,I,1280,h,250,26),e.fillStyle="#fafafa",e.font=`900 64px ${o}`,e.fillText(b.val,I+36,1380),e.fillStyle="rgba(255,255,255,0.85)",e.font=`700 28px ${o}`,e.fillText(b.label,I+36,1440),e.fillStyle="rgba(255,255,255,0.5)",e.font=`500 24px ${o}`,e.fillText(b.sub,I+36,1482)})}else if(n.id==="habits"){f("\u0110\u1ECBa b\xE0n & Th\xF3i quen",220),e.fillStyle="#fafafa",e.font=`900 144px ${o}`,e.fillText(m(t.uniqueCitiesCount),s,465),e.fillStyle="rgba(255,255,255,0.88)",e.font=`700 42px ${o}`,e.fillText("\u0111\u1ECBa \u0111i\u1EC3m kh\xE1c nhau",s,535),t.busiestDay&&(X(e,s,980,i,150,26),e.fillStyle="rgba(255,255,255,0.55)",e.font=`700 22px ${o}`,e.fillText("NG\xC0Y N\u0102NG SU\u1EA4T NH\u1EA4T",s+36,1034),e.fillStyle="#fafafa",e.font=`800 42px ${y}`,e.fillText(t.busiestDay.dateStr,s+36,1094),e.textAlign="right",e.font=`900 54px ${o}`,e.fillText(`${m(t.busiestDay.count)} \u1EA3nh`,s+i-36,1084),e.textAlign="left"),X(e,s,1168,i,380,26),e.fillStyle="rgba(255,255,255,0.6)",e.font=`700 22px ${o}`,e.fillText("PH\xC2N B\u1ED0 THEO TH\u1EE8 TRONG TU\u1EA6N",s+36,1222);const h=[1,2,3,4,5,6,0],b=["CN","T2","T3","T4","T5","T6","T7"],P=Math.max(1,...t.weekdayCounts),I=i-72,A=24,q=(I-A*6)/7;h.forEach((L,z)=>{const V=t.weekdayCounts[L]||0,N=V>0&&V===P,Y=V>0?Math.max(24,Math.round(V/P*190)):14,W=s+36+z*(q+A);e.fillStyle=N?"#fafafa":V>0?"rgba(255,255,255,0.42)":"rgba(255,255,255,0.12)",_(e,W,1465-Y,q,Y,10),e.fill(),e.textAlign="center",e.fillStyle=N?"#fafafa":"#71717a",e.font=`700 24px ${y}`,e.fillText(b[L],W+q/2,1506)}),e.textAlign="left"}else if(n.id==="top-photo"&&t.topPhoto)f("Khung h\xECnh t\u1ECFa s\xE1ng nh\u1EA5t",220),X(e,s,340,i,820,28),e.save(),_(e,s+2,342,i-4,680,26),e.clip(),Ht(e,x.top,s+2,342,i-4,680),e.restore(),e.fillStyle="#fafafa",e.font=`800 34px ${o}`,e.fillText(v(t.topPhoto.license_plate),s+34,1094),e.fillStyle="rgba(255,255,255,0.65)",e.font=`600 26px ${o}`,e.fillText(String(t.topPhoto.operator||"VNBUSARCHIVE").slice(0,44),s+34,1136),H([{label:"L\u01B0\u1EE3t xem",val:m(t.topPhoto.views)},{label:"L\u01B0\u1EE3t th\xEDch",val:m(t.topPhoto.likes)}],1220);else if(n.id==="cameras"&&t.topCameras.length){f("Kho \u0111\u1ED3 ngh\u1EC1",220),e.fillStyle="#fafafa",e.font=`900 58px ${o}`,D(e,"Nh\u1EEFng ng\u01B0\u1EDDi b\u1EA1n \u0111\u1ED3ng h\xE0nh qua t\u1EEBng khung h\xECnh",s,360,i,74,3);const h=t.topCameras.reduce((b,P)=>b+P.count,0)||1;S("T\u1EF7 l\u1EC7 \u1EA3nh theo thi\u1EBFt b\u1ECB",t.topCameras.map(b=>({name:b.name,count:b.count,rightText:`${Math.round(b.count/h*100)}%`})),660)}else if(n.id==="community"&&t.topLikedAuthors.length)f("K\u1EBFt n\u1ED1i c\u1ED9ng \u0111\u1ED3ng",220),e.fillStyle="#fafafa",e.font=`900 58px ${o}`,D(e,"Nh\u1EEFng t\xE1c gi\u1EA3 b\u1EA1n y\xEAu th\xEDch nh\u1EA5t",s,360,i,74,2),H(t.topLikedAuthors.map((h,b)=>({label:`#${b+1}  ${h.username}`,val:`${m(h.count)} th\xEDch`})),700);else if(n.id==="rhythm"){f("Nh\u1ECBp \u0111\u1ED9 12 th\xE1ng",220),e.fillStyle="#fafafa",e.font=`900 66px ${o}`;const h=t.busiestMonth?`Th\xE1ng ${t.busiestMonth.month} l\xE0 \u0111\u1EC9nh cao c\u1EE7a b\u1EA1n`:`Nh\u1ECBp \u0111\u1ED9 s\u0103n xe n\u0103m ${t.year}`;D(e,h,s,380,i,82,2),t.busiestMonth&&(e.fillStyle="rgba(255,255,255,0.75)",e.font=`600 32px ${o}`,e.fillText(`B\u1EA1n \u0111\xE3 l\u01B0u tr\u1EEF ${m(t.busiestMonth.count)} b\u1EE9c \u1EA3nh trong th\xE1ng n\xE0y.`,s,560)),X(e,s,940,i,520,28),e.fillStyle="rgba(255,255,255,0.6)",e.font=`700 24px ${o}`,e.fillText(`BI\u1EC2U \u0110\u1ED2 HO\u1EA0T \u0110\u1ED8NG N\u0102M ${t.year}`,s+36,1e3);const b=Math.max(1,...t.monthCounts),P=i-72,I=16,A=(P-I*11)/12;t.monthCounts.forEach((q,L)=>{const z=t.busiestMonth&&t.busiestMonth.month===L+1,V=q>0?Math.max(22,Math.round(q/b*290)):12,N=s+36+L*(A+I);e.fillStyle=z?"#fafafa":q>0?"rgba(255,255,255,0.42)":"rgba(255,255,255,0.12)",_(e,N,1365-V,A,V,8),e.fill(),e.textAlign="center",e.fillStyle=z?"#fafafa":"#71717a",e.font=`700 22px ${y}`,e.fillText(String(L+1),N+A/2,1410)}),e.textAlign="left"}else if(n.id==="persona"){f(`Danh hi\u1EC7u ${t.year}`,580),e.fillStyle="rgba(255,255,255,0.72)",e.font=`600 32px ${o}`,e.fillText("Sau m\u1ED9t n\u0103m c\u1EA7m m\xE1y c\xF9ng VNBUSARCHIVE, b\u1EA1n ch\xEDnh l\xE0",s,710),e.fillStyle="#fafafa",e.font=`900 84px ${o}`;const h=D(e,t.persona.title,s,825,i,100,3);e.fillStyle="rgba(255,255,255,0.4)",e.fillRect(s,h+20,140,6),e.fillStyle="rgba(255,255,255,0.8)",e.font=`500 34px ${o}`,D(e,t.persona.desc,s,h+86,i,50,4)}else if(n.id==="vnba-community"){const h=t.community||{totalSubmitted:0,totalApproved:0,newAccounts:0};f(`C\u1EA3 c\u1ED9ng \u0111\u1ED3ng VNBA ${t.year}`,220),e.fillStyle="#fafafa",e.font=`900 62px ${o}`,D(e,"M\u1ED9t n\u0103m r\u1EF1c r\u1EE1 c\xF9ng VNBUSARCHIVE",s,370,i,78,2),H([{label:"T\u1ED5ng \u1EA3nh g\u1EEDi l\xEAn",val:m(h.totalSubmitted)},{label:"\u1EA2nh \u0111\xE3 \u0111\u01B0\u1EE3c duy\u1EC7t",val:m(h.totalApproved)},{label:"T\xE0i kho\u1EA3n t\u1EA1o m\u1EDBi",val:m(h.newAccounts)}],760)}else n.id==="vnba-iykyk"?(f(`H\u1ED3 s\u01A1 m\u1EADt \xB7 VNBA '${t.yy}`,220),e.fillStyle="#fafafa",e.font=`900 62px ${o}`,D(e,"Nh\u1EEFng con s\u1ED1 kh\xF4ng n\u1EB1m trong b\xE1o c\xE1o...",s,370,i,78,2),H([{label:"S\u1ED1 anh T\xE0y \u0111\xE3 ban",val:"1"},{label:"S\u1ED1 em T\xE0y \u0111\xE3 ban",val:"1"},{label:"S\u1ED1 page \u0111\xE3 var",val:"2"}],760),e.textAlign="center",e.fillStyle="rgba(255,255,255,0.62)",e.font=`600 30px ${y}`,e.fillText("(if you know, you know \u{1F440})",1080/2,1340),e.textAlign="left"):n.id==="thank-you"&&(f(`L\u1EDDi c\u1EA3m \u01A1n \xB7 ${t.year}`,220),e.fillStyle="#fafafa",e.font=`900 60px ${o}`,D(e,"C\u1EA3m \u01A1n b\u1EA1n \u0111\xE3 \u0111\u1ED3ng h\xE0nh c\xF9ng VNBUSARCHIVE",s,1020,i,76,2),X(e,s,1200,i,430,28),e.fillStyle="rgba(255,255,255,0.92)",e.font=`italic 500 32px ${o}`,D(e,"\u201CCh\u1EC9 m\u1ED9t l\u1EA7n th\u1EA5t b\u1EA1i c\u0169ng c\xF3 th\u1EC3 khi\u1EBFn b\u1EA1n ho\xE0i nghi v\u1EC1 m\u1ECDi gi\u1EA5c m\u01A1 m\xE0 b\u1EA1n t\u1EEBng \u1EA5p \u1EE7 trong tim. M\u1ED9t ng\xF4i sao sa d\u1EABu v\u1EADy c\u0169ng t\u1EEBng t\u1ECFa s\xE1ng r\u1EF1c r\u1EE1, h\xE3y \u0111\u1EE9ng d\u1EADy m\u1ED9t l\u1EA7n n\u1EEFa v\xE0 th\u1EAFp s\xE1ng l\u1EA1i cho nh\u1EEFng gi\u1EA5c m\u01A1 c\u1EE7a b\u1EA1n.\u201D",s+40,1272,i-80,48,6),e.fillStyle="rgba(255,255,255,0.14)",e.fillRect(s+40,1545,i-80,2),e.fillStyle="#fafafa",e.font=`700 26px ${o}`,e.fillText("- Hoyuuna",s+40,1595),e.textAlign="right",e.fillStyle="rgba(255,255,255,0.6)",e.font=`600 24px ${y}`,e.fillText("Founder VNBUSARCHIVE",s+i-40,1595),e.textAlign="left");e.fillStyle="rgba(255,255,255,0.16)",e.fillRect(s,1770,i,2),e.fillStyle="#a1a1aa",e.font=`600 26px ${o}`,e.fillText("VNBUSARCHIVE Foundation",s,1830),e.textAlign="right",e.fillStyle="#fafafa",e.font=`700 26px ${y}`,e.fillText("vnba.io.vn",1080-s,1830),e.textAlign="left";const J=a.toDataURL("image/png"),F=document.createElement("a");F.href=J,F.download=`VNBA-Route-${t.yy}-${n.id}-${(t.username||"user").replace(/[^a-z0-9_-]/gi,"")}.png`,document.body.appendChild(F),F.click(),F.remove(),app.toast&&app.toast.show&&app.toast.show("success","\u0110\xE3 t\u1EA3i xu\u1ED1ng","\u1EA2nh \u0111\xE3 \u0111\u01B0\u1EE3c l\u01B0u v\u1EC1 m\xE1y")}catch(u){console.error("VNBA Route slide export error:",u),app.toast&&app.toast.show&&app.toast.show("error","L\u1ED7i","Kh\xF4ng th\u1EC3 xu\u1EA5t \u1EA3nh tr\u1EA1m n\xE0y, vui l\xF2ng th\u1EED l\u1EA1i.")}finally{l&&(l.disabled=!1,l.innerHTML=d)}}async function be(t,n){const l=document.getElementById("vnba-route-banner-img"),d=document.getElementById("vnba-route-banner-placeholder");if(!l||!d||!t)return;const u=n||$t();l.onload=null,l.onerror=null,l.classList.add("opacity-0"),l.classList.remove("opacity-100"),d.classList.remove("hidden"),d.classList.add("animate-pulse");try{const{data:c}=await window.sb.from("photos").select("url").eq("uploader_id",t).eq("status","approved").gte("created_at",`${u}-01-01T00:00:00.000Z`).lte("created_at",`${u}-12-31T23:59:59.999Z`).order("views",{ascending:!1,nullsFirst:!1}).limit(1),a=c?.[0]?.url;if(a&&/^https?:\/\//i.test(a)){const e=()=>{l.classList.remove("opacity-0"),l.classList.add("opacity-100"),d.classList.remove("animate-pulse"),d.classList.add("hidden")};l.onload=e,l.onerror=()=>{d.classList.remove("animate-pulse")},l.src=j(a,"thumb"),l.complete&&l.naturalWidth>0&&e()}else d.classList.remove("animate-pulse")}catch{d.classList.remove("animate-pulse")}}window.addEventListener("popstate",()=>{window.location.pathname.startsWith("/profile/route")||zt()}),window.app=window.app||{},window.app.routeRecap={open:he,openPage:Wt,cleanup:zt,loadBannerBg:be,goTo:ue,next:ft,prev:ht,resume:de,downloadCard:Ot,downloadCurrentSlide:me,shareProfile:xe,isSeasonActive:ae,getTargetYear:$t,getTitle:At}})();
