# AGENTS — VNBUSARCHIVE Project Rules

**MANDATORY FIRST STEP:** Before responding to the user, answering any questions, or writing any code, read ALL markdown documents located in the `.agents/` directory (`AGENTS.md`, `js_map.md`, `security.md`).

## UI and Color Palette Rules
- Use only black, white, and gray for standard UI components. Red, yellow, and blue are reserved strictly for notification modals.
- Always reuse existing designs (popups, modals) unless explicitly asked to create a new design.
- **Button Border Radius & Consistency:** All general action buttons must use square-rounded corners (`rounded-md` or `rounded-lg`) rather than pill-shaped (`rounded-full`) to maintain visual consistency across the HoyuUI interface, unless explicitly instructed otherwise for circular icon buttons or avatars.
- **Deep-linking in Modals/Settings:** When UI elements or buttons trigger multi-tab modals (such as Settings or Admin panels), always navigate directly to the target tab and submenu (e.g., `app.settings.open('profile', 'account')`) rather than opening the default or blank landing screen.
- **No Component Separator Lines (`border-t`, `<hr>`):** NEVER use horizontal separator or divider lines (`border-t`, `border-top`, `<hr>`) to divide sections, card bodies, modal content, or action footers/buttons. All components and buttons inside cards or modals must flow cleanly using margin/spacing (`mt-3`, `mt-4`, `mb-4`, etc.) without visual dividing lines.
- **CRITICAL INVARIANT - DARK/LIGHT MODE SYNCHRONIZATION:** You are STRICTLY FORBIDDEN from making one-sided UI updates. ANY new feature, bug fix, or modification that involves the UI (HTML layout, CSS, Tailwind classes, or JS DOM manipulation) **MUST** be implemented and styled for BOTH Light Mode (Tailwind classes in `_core.html` / `src/js/`, or `public/css/light.css`) AND Dark Mode (`public/css/dark.css`).
  * If you add a hover state, active state, or selected state in Light Mode, YOU MUST explicitly define its counterpart in `dark.css`.
  * If you change border colors, background colors, or text colors, YOU MUST verify and update how it looks in `dark.css`.
  * Failure to synchronize both themes is considered a severe violation of the system architecture. Always ask yourself: "How does this look in Dark Mode? Did I add the CSS for it?"

## Project Stack & Deployment
- **Hosting/Platform:** Cloudflare Pages (Framework preset: `None`).
- **Frontend:** Pure vanilla HTML, CSS, and JavaScript (no frontend framework).
- **Backend/API:** Cloudflare Pages Functions (`functions/` and `functions/api/`, serverless architecture).
- **Database/Auth:** Supabase (client SDK loaded from CDN).
- **Rule:** All web assets must be standard web-compliant, and any backend logic must leverage Cloudflare's serverless environment.

## Design System & UI Reference
- The design system is HoyuUI. Reuse its existing components and tokens; do not invent new component styles.
- **Rule:** BEFORE creating any new UI component, REUSE an existing one. If a new component is genuinely necessary, ask the user for permission first.

## Git Workflow
- **Rule:** Always automatically commit and push git changes (`git add -A; git commit -m "..."; git push`) after successfully completing user requests or modifying code. **All git commit messages MUST always be written in English.**
- **Rule - Link Commits to Issues:** Whenever resolving or fixing an open GitHub issue, you **MUST link the commit to that issue** by referencing the issue number in the commit message (e.g., `fixes #<issue_number>` or `(fixes #<issue_number>)`).
- **Rule:** Ensure all temporary or junk files are deleted before pushing. If they must be kept, they MUST be placed in the `/temp` directory.

## Frontend Build & Payload Invariant
- All core frontend logic resides in `src/js/` (14 files, `00_core.js` through `page_map.js`) and the HTML template `_core.html` at the project root.
- Whenever ANY file inside `src/js/` or `_core.html` is modified, you **MUST run `node build-core.js`** immediately.
- `node build-core.js` performs the following (see `build-core.js`):
  * Concatenates `src/js/*.js` in the fixed order defined in the script into `public/app.js` (plain text, not Base64).
  * Writes the rendered page to `public/index.html`, injecting `<script src="/app.js?v=<cacheBuster>">` before `</body>` and replacing the `BUILD_VERSION_PLACEHOLDER` token in theme CSS links.
  * Deletes any stale `functions/api/_core.js` if present (the old Base64 payload mechanism is retired).
  * Generates `public/_headers` from `csp.json` (CSP + `Cache-Control: no-store` for `app.js`, `tailwind.css`, `light.css`, `dark.css`, `index.html`).
  * Compiles Tailwind via `tailwind.exe` (falls back to `npx tailwindcss`) from `src/input.css` into `public/tailwind.css`.
- **Rule:** Do NOT edit `public/app.js` or `public/index.html` directly — they are generated. Never inject static script logic into `public/index.html`. Edit `src/js/` and `_core.html`, then rebuild.
- **Rule:** The JS modules are bundled by concatenation, so they must not use ES `import`/`export`; they attach to the global `window.app` object.

## Photo Approval Guardrails (Sandbox retired)
- **No Client-Side Approval Bypasses:** All actions that approve or re-approve photos (e.g., `reapproveBtn` handler in `src/js/page_feed.js`, `approvePhoto` in `src/js/page_admin.js`) **MUST call the backend API `/api/admin/action`** (`action: 'approve'`). Never directly update `photos.status = 'approved'` from the frontend via `window.sb.from('photos').update(...)`, as this bypasses validation.
- **Sandbox retired:** The old `image_sandbox` / `sandbox:` / `data:` base64 system has been removed. All photos now reside on the real CDN as https URLs stored directly in `photos.url`. Approval (`action: 'approve'`) uses `photo.url` directly; if it is not a valid https URL (e.g. legacy `sandbox:`/`data:`/`SANDBOX_DELETED`), the backend returns a `400` error. Denial (`action: 'deny'`) only flips `status` to `denied` and keeps the CDN image.
- **Legacy data handling:** Remaining legacy `sandbox:`/`data:` URLs are treated as missing/invalid (`_isSandboxMissing`) and render as placeholders; they are never approved.

## Admin Dashboard & Vehicle Status Filtering (`XE MỚI` Badge Invariant)
- **Approved Photo Filtering:** When fetching vehicle data (`vehicles` table) to build reference sets in Admin/Manager views (`approvedPlateSet`, `approvedOpSet`, `approvedRouteSet`, `approvedModelSet` in `src/js/page_admin.js`), you **MUST strictly filter by `photos!inner(status) = 'approved'`**.
- **Why:** Because `functions/api/upload.js` inserts new vehicle records with `pending` status upon initial photo upload. If queries do not filter by approved photo status, `pending` or `denied` license plates will prematurely exist in `approvedPlateSet`, causing the `XE MỚI` (New Car) badge logic (`!approvedPlateSet.has(plateKey)`) to fail.

## Strict UI & Component Rules
- **Rule (Kiểm tra & Tái sử dụng Custom UI đã có):** Trước khi triển khai bất kỳ thành phần giao diện nào (dropdown, modal, picker, selector, button...), BẮT BUỘC phải rà soát và tìm kiếm trong codebase xem web đã có UI riêng / custom component cho mục đó chưa (ví dụ: custom dropdown chọn tỉnh thành `.filter-menu`, bộ chọn tuyến `route.openSelector`, popup thông báo HoyuUI...).
  * Nếu web **ĐÃ CÓ UI riêng**: BẮT BUỘC phải tái sử dụng lại đúng custom UI component đó để giữ sự đồng bộ 100% trên toàn hệ thống. Tuyệt đối KHÔNG được dùng mỗi chỗ một kiểu hoặc tùy tiện dùng thẻ mặc định của trình duyệt (như `<select>` thô sơ) khi web đã có custom component tương ứng.
  * Nếu web **CHƯA CÓ UI riêng**: BẮT BUỘC phải HỎI người dùng trước: muốn dùng thành phần mặc định của web (native HTML) hay thiết kế một UI custom mới. Tuyệt đối không tự ý quyết định.
- **Rule (Không tự ý chế thêm UI/tính năng):** Hệ thống không cấm chế thêm hoặc đề xuất cải tiến UI/tính năng mới, nhưng **TUYỆT ĐỐI KHÔNG ĐƯỢC TỰ Ý CHẾ THÊM KHI CHƯA HỎI**. Nếu muốn bổ sung bất kỳ thành phần, chi tiết hiển thị hay tính năng nào nằm ngoài yêu cầu trực tiếp của user thì **BẮT BUỘC PHẢI HỎI Ý KIẾN USER TRƯỚC**.
- **Rule:** ONLY design a new component or custom style for the web WHEN EXPLICITLY REQUESTED by the user.
- **Rule:** If not explicitly requested, you MUST reuse the existing custom components already available in the web app. If a new component is truly necessary to function, you MUST ask the user for permission before creating it.
- **Rule:** UNDER NO CIRCUMSTANCES are you allowed to design a custom style/component without notifying or asking the user first.
- **Rule:** NEVER use native browser modals like `alert()` or `confirm()`. ALWAYS use the custom UI modal `app.ui.showAlert(msg, okCallback, cancelCallback, options)` for showing alerts and confirmations.

## Tactile Monochrome UI & Border Rules (UPDATED INVARIANT)
- **No Checkered Grid Background (Nền phẳng đơn sắc):** Đã bỏ hoàn toàn nền kẻ ca rô (`background-image: none`).
  * **Dark Mode (`public/css/dark.css`):** Nền trang dùng `#09090b` (đen sâu gần đen thuần), các card/bảng/popup dùng `#000000` (hoặc `#18181b` cho vùng phụ).
  * **Light Mode (`public/css/light.css`):** Nền trang dùng `#f4f4f5` (xám rất nhẹ), các card/bảng/popup dùng `#ffffff` để tách lớp sạch sẽ.
- **Neutral Borders in Both Modes (Khai tử viền gắt `#ffffff` ở Dark Mode & `#18181b` ở Light Mode):**
  * **Dark Mode (`public/css/dark.css`):** Tuyệt đối KHÔNG dùng viền trắng (`#ffffff` / `border-white`). Viền khung/card/bảng/popup/input thường: `#3f3f46` (`zinc-700`); ngăn cách nội bộ dropdown: `#27272a` (`zinc-800`); ô/nút bấm được: `#52525b` (`zinc-600`); `:focus`/hover: `#71717a` (`zinc-500`); active/inverted: `#a1a1aa` (`zinc-400`); hộp cảnh báo màu: viền đồng màu tối (`#7f1d1d`, `#713f12`, `#14532d`, `#1e3a8a`).
  * **Light Mode (`public/css/light.css`):** Đồng bộ bỏ viền đen gắt `#18181b` cho khung/card/bảng/popup/input thường, thay bằng xám trung tính `#d4d4d8` (`zinc-300`); ô/nút bấm được (trạng thái thường): viền `#a1a1aa` (`zinc-400`), bóng đáy `#d4d4d8`; `:focus`: `#71717a` (`zinc-500`); active/inverted (`.bg-black`, `.active`): viền `#18181b`, bóng đáy `#3f3f46`; hộp cảnh báo màu: viền đồng màu pastel (`#fca5a5`, `#fcd34d`, `#86efac`, `#93c5fd`).
- **3D Mechanical Tactile UI (Nổi khối 3D cơ học — Trường hợp áp dụng & loại trừ):**
  * **Trường hợp ÁP DỤNG (`border-width: 1.5px`, đổ bóng đáy cứng `0 3px 0 0`, khi nhấn `:active` lún `translateY(2px)` + bóng còn `0 1px 0 0`):**
    - Mọi nút dạng hộp (`button.border`, `button.bg-black`, `button[class*="bg-"]:not(.bg-transparent)`), thẻ link dạng hộp (`a.border`, `a[class*="bg-"]`).
    - Mọi ô/thẻ bấm được (`div[onclick]`, `div.cursor-pointer`), ô chọn tuyến `.caret-transparent`, `.pref-option`, `.route-selector-item`, `.selected-route-card`, `.donate-preset-btn`, `.supporter-modal-user-box`, `#home-supporters-action-card`, `.page-btn:not(.dots)`, `.custom-cb-box`, các nút tab Settings/Newsboard/Admin/Crop ruler.
    - **Trạng thái đang bật / đã chọn (Active/Selected):** Nổi khối rõ trên đế 3D (Light Mode: nền đen chữ trắng, viền `#18181b`, bóng đáy `#3f3f46`; Dark Mode: nền trắng chữ đen, viền `#a1a1aa`, bóng đáy `#52525b`).
    - **Trạng thái `:disabled`:** Tắt hiệu ứng 3D (`box-shadow: none`, `transform: none`).
  * **Trường hợp LOẠI TRỪ (KHÔNG áp dụng 3D):**
    - Nút/link inline không có nền/viền hộp, `.underline`, `.nav-link`, `#nav-admin`, `footer *`, `#header-search-box button`.
    - Dropdown và gợi ý tìm kiếm (`.filter-menu *`, `.dropdown-menu *`, `#user-dropdown *`, `.suggestion-box *`).
    - Backdrop modal (`[id$="-modal"]`) và control/popup bản đồ Leaflet (`.leaflet-control-container *`, `.leaflet-popup *`).
    - Ô nhập liệu thường (`input`, `textarea`, `select` không phải `.caret-transparent`), bảng dữ liệu (`.info-table`, `.data-table`, `.history-table`), và các khung/card tĩnh không bấm được (dùng viền phẳng `1px solid #18181b` ở Light Mode hoặc `#3f3f46` ở Dark Mode, không đổ bóng).
- **Table Vertical Dividers & Double Border Prevention (Thanh dọc bảng & Chống đè nét):**
  * Bảng `.info-table` và `.data-table` luôn phải có thanh phân cách dọc giữa các cột (`border-right: 1px solid #d4d4d8` ở Light Mode và `1px solid #3f3f46` ở Dark Mode trên `td:not(:last-child), th:not(:last-child)`).
  * Khi áp dụng viền cho các phần tử liền kề, luôn kiểm tra cấu trúc DOM để tránh "đè nét" (2px border do hai phần tử cạnh nhau đều có viền `1px`, xử lý bằng `border-top: none` hoặc `border-bottom: none` ở hàng cuối).
  * Khung/card tĩnh, `header > div`, `footer`, bảng (`.info-table`, `.data-table`, `.history-table`), popup và dropdown dùng viền phẳng `1px solid #d4d4d8` (Light) hoặc `#3f3f46` (Dark) **kèm đổ bóng nổi khối** (soft shadow + đáy cứng `2px–3px`, Dark Mode thêm `inset 0 1px 0 rgba(255,255,255,0.06–0.08)` để tách lớp khỏi nền `#09090b`).
## No More Supabase
- The project no longer uses Supabase. It uses a custom middleware in /temp/api-middleware which proxies to a self-hosted PostgREST and Postgres database.
- DO NOT ask the user to open the Supabase Dashboard.
