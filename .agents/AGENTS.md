# AGENTS — VNBUSARCHIVE Project Rules

**MANDATORY FIRST STEP:** Before responding to the user, answering any questions, or writing any code, read ALL markdown documents located in the `.agents/` directory (`AGENTS.md`, `js_map.md`, `security.md`).

## UI and Color Palette Rules (shadcn/ui Zinc + Frosted-Glass System)
- **Design System:** Mimic **shadcn/ui (Zinc palette)** across the entire web app, combined with a unified **Frosted-Glass & Pressed-Corner Button System**. The old HoyuUI 3D mechanical tactile style (`border-width: 1.5px`, hard `0 3px 0 0` bottom shadows, `translateY(2px)` press) is **RETIRED**.
- **Single Source of Truth CSS Architecture (STRICT INVARIANT):**
  * **Shared Rules (`src/theme-base.css`):** ALL shared component rules (sidebar, frosted-glass buttons, pressed-corners, modals, toast, popovers, tables, inputs, sliders, checkboxes, pagination, tracker) live ONCE in `src/theme-base.css` (imported by `src/input.css`, compiled into `public/tailwind.css` via `node build-core.js`). NEVER duplicate component rules across `light.css` and `dark.css`.
  * **Symmetrical Token Sheets (`public/css/light.css` & `public/css/dark.css`):** Keep `light.css` and `dark.css` strictly as 1:1 symmetrical token sheets (plus minimal Light/Dark-only specifics such as QR code white-bg protection and inline alert tints).
  * **Universal Shared Tokens Only (NO "selfish" per-component tokens):** Never invent component-specific variables (e.g., `--dropzone-*`, `--kbd-*`, `--vnb-*`, `--table-head-bg`). Reuse the 5 shared Design System token groups:
    1. **Core Palette:** `--background`, `--foreground`, `--card`, `--popover`, `--primary`, `--secondary`, `--muted`, `--accent`, `--destructive` (and `*-foreground`).
    2. **Surfaces & Elevation:** `--surface-subtle`, `--surface-hover`, strict 4-tier radius scale (`--radius-lg: 16px`, `--radius-md: 12px`, `--radius-sm: 10px`, `--radius-xs: 4px`, `--radius-full: 9999px`), and exactly 3 elevation levels (`--shadow-sm`, `--shadow-md`, `--shadow-lg`).
       - **Strict 4-Tier Border Radius Law (NO arbitrary radii like 5px, 6px, 8px, 14px):**
         * `--radius-lg` (`16px` / `.rounded-2xl`, `.rounded-3xl`): Large containers — Modals (`#*-content`), Sidebar (`#vnb-sidebar` desktop & mobile), Toast (`.toast-card`), Auth box.
         * `--radius-md` (`12px` / `--radius` / `.rounded-lg`, `.rounded-xl`): Medium surfaces — Cards, Tables (`.info-table`, `.data-table`, `.history-table`, `.admin-card`), Popovers/Dropdowns (`.filter-menu`, `.suggestion-box`, `.dropdown-menu`), Dropzone, Image containers, Inline Alerts, Footer.
         * `--radius-sm` (`10px` / `--glass-radius` / `.rounded-md`): Interactive controls — ALL Buttons, Inputs, Selects, Textareas, `#page-search-box`, Sidebar Pill, Floating Actions, Collapse/Close buttons, Dropdown items, Pagination, Tracker icons.
         * `--radius-xs` (`4px` / `.rounded`): Micro details & pressed corners — inner facing edges of adjacent buttons, Checkboxes, `<kbd>` keycaps, small tags/badges, scrollbar thumb.
         * `--radius-full` (`9999px` / `.rounded-full`): Avatars, circular icon buttons, sliders, status dots.
    3. **Borders & Ring:** `--border` (structural dividers: cards, tables, modals, sidebar), `--input`, `--border-control` (ALL interactive controls: buttons, dropdown items, dropzones, pagination, sidebar nav), `--border-control-hover`, `--ring`, `--ring-shadow`.
    4. **Frosted Glass & Primary:** `--glass-blur`, `--glass-radius`, `--glass-bg`, `--glass-bg-hover`, `--glass-subtle`, `--primary-glass-bg`, `--primary-glass-bg-hover`, `--primary-glass-border`, `--primary-muted`, `--primary-overlay`, `--primary-overlay-border`.
    5. **Semantic Tones:** `--tone-{red,green,blue,amber,purple,pink,teal}` with `-hover`, `-border`, `-soft`, `-text`.
  * **Semantic Tailwind Classes Only:** Always use the semantic classes mapped in `src/input.css` (`@theme inline`): `bg-background`, `bg-card`, `bg-muted`, `bg-secondary`, `text-foreground`, `text-muted-foreground`, `border-border`, `hover:bg-accent`, `hover:text-foreground`, `hover:border-ring`. Do NOT introduce hardcoded light/dark gray classes (`bg-white`, `bg-gray-50/100/200`, `text-black`, `text-gray-200..900`, `text-zinc-200..900`, `dark:text-gray-*`, `dark:text-zinc-*`, `border-gray-100/200/300`) in `_core.html` or `src/js/`.
  * **Sitewide Color Hierarchy Law (Surfaces, Borders, Text, Icons, Semantic):**
    1. **Surfaces (Nền):** Page, Sidebar & Modals use `bg-background` (`#ffffff` Light / `#09090b` Dark); cards, tables & list items use `bg-card`; skeletons, neutral badges & subtle hover fills use `bg-muted` / `bg-accent` (`#f4f4f5` / `#27272a`); frosted glass (`--glass-bg` / `--primary-glass-bg`) applies ONLY to actual button-shaped controls, never transparent/borderless icon or text buttons.
    2. **Borders (Viền):** Structural dividers (cards, tables, modals, sidebar, `divide-y`) use `border-border` (`#e4e4e7` / `#27272a`) — NEVER `border-black` / `dark:border-white` on regular cards or containers; interactive controls (buttons, inputs, selects, pagination) use `--border-control` (`#d4d4d8` / `#3f3f46`) shifting to `--border-control-hover` / `--ring`.
    3. **Text — Tier 1 (`text-foreground` — `#09090b` Light / `#fafafa` Dark):** ALL headings (`h1`–`h4`, page/card/modal/section titles), main body copy & data values (plates, operators, models, comments, bios, stop names, table values), checkbox/toggle sentence labels, and standard button/menu labels.
    4. **Text — Tier 2 (`text-muted-foreground` — `#71717a` Light / `#a1a1aa` Dark):** ALL uppercase form field `<label>`s & `.admin-label`, table left-column `.label` & `th` headers, helper/caption/description text, placeholders, timestamps, coordinates, breadcrumbs (non-current), and empty/loading states.
    5. **Icons (`<i>`, `<svg>`):** Icons inside buttons & navigation items ALWAYS inherit the button's text color (`currentColor`, except trailing `chevron-right` indicators); decorative icons in headings (`h1`–`h4`), inputs, secondary labels, and empty/loading states ALWAYS use `text-muted-foreground`; status/alert/direction/destructive icons use semantic `--tone-*` colors.
    6. **Inverted & Semantic Tones:** Inside active/primary `.bg-black` surfaces use `var(--primary-foreground)` (main) & `var(--primary-muted)` (subtext); over photos / `.vehicle-hero-banner` use `text-white` (main) & `text-white/75` (subtext); reserve `--tone-{red,green,blue,amber,purple,pink,teal}` strictly for alerts, validation errors, approval status, route direction, and destructive/confirm actions.
  * **Loading Indicator Law (4 tiers — NEVER use legacy dotted `fa-spinner`):**
    1. **Boot & Navigation:** `#loading-screen` (initial app load) + `#top-loading-bar` (SPA route transitions).
    2. **Fixed-Layout Data Blocks:** Use `animate-pulse bg-muted` skeletons for stats, tables, comment lists, and history rows to prevent layout shift.
    3. **Media / Image / QR Frames (`.img-spinner`):** Keep the thin ring `fa-circle-notch fa-spin` (`0.75s`) centered inside large media containers.
    4. **Inline Buttons & Status Lines:** Use the 3 waving dots `.tracker-dots` (`.tracker-dots-sm` inline, neutral `currentColor` — NEVER yellow, which is reserved for Pending Approval status badges) for submitting/saving buttons and short loading text lines.
    5. **No Fake Placeholders While Loading:** NEVER display placeholder/fake values (`0`, `...`, `---`, hardcoded defaults like `Xe buýt`, or stale values from a previous view) before real data arrives — always show real fetched data or an explicit loading indicator (skeleton / `.tracker-dots`).
  * **LightningCSS `backdrop-filter` Invariant:** Whenever writing `backdrop-filter` in `src/theme-base.css` or CSS compiled by Tailwind v4, ALWAYS put `-webkit-backdrop-filter` BEFORE unprefixed `backdrop-filter` (otherwise LightningCSS strips the unprefixed property).
  * **No Shadow Border Hijacking:** Never override `border-color` on `.shadow-*` utility classes; borders are governed solely by `--border`, `--border-control`, and `--tone-*-border`.
- **Color Palette & CSS Tokens (`public/css/light.css` & `public/css/dark.css`):**
  * **Light Mode:** `--background: #ffffff`, `--foreground: #09090b`, `--card: #ffffff`, `--muted: #f4f4f5`, `--muted-foreground: #71717a`, `--accent: #f4f4f5`, `--border: #e4e4e7`, `--border-control: #d4d4d8`, `--primary: #18181b`, `--primary-foreground: #fafafa`, `--ring: #a1a1aa` (`--ring-shadow: 0 0 0 3px rgba(24, 24, 27, 0.08)`).
  * **Dark Mode:** `--background: #09090b`, `--foreground: #fafafa`, `--card: #09090b`, `--muted: #27272a`, `--muted-foreground: #a1a1aa`, `--accent: #27272a`, `--border: #27272a`, `--border-control: #3f3f46`, `--primary: #fafafa`, `--primary-foreground: #18181b`, `--ring: #52525b` (`--ring-shadow: 0 0 0 3px rgba(161, 161, 170, 0.12)`).
  * Use monochrome zinc/black/white/gray for standard UI; reserve semantic tones (`--tone-*`) for alerts, status badges, and destructive/confirmation actions.
- **Unified Frosted-Glass & Pressed-Corner Buttons:**
  * **Glassmorphism:** Every standard, primary, sidebar, and semantic colored button uses a single-hue translucent background with `backdrop-filter: blur(12px–14px)` and a matching `1px solid` border:
    - Normal / neutral buttons: Light `rgba(255, 255, 255, 0.76)` + `#d4d4d8` border; Dark `rgba(24, 24, 27, 0.72)` + `#3f3f46` border.
    - Primary / active buttons (`.bg-black`, `.is-active`): Light `rgba(24, 24, 27, 0.86)` + dark border + `#fafafa` text; Dark `rgba(250, 250, 250, 0.86)` + white border + `#18181b` text.
    - Colored buttons (`red`, `green`/`emerald`, `blue`/`indigo`, `amber`/`yellow`): translucent frosted `rgba` fill + matching translucent border + white text.
  * **Pressed-Corner Physics (`10px` outer / `4px` inner):** Standalone box buttons use `border-radius: 10px`. Whenever buttons sit adjacent to each other horizontally or stacked vertically (`gap: 4px`), their facing inner edges automatically compress to `border-radius: 4px` (while outer edges stay `10px`).
  * **Exclusions:** Circular icon buttons/avatars (`.rounded-full`), inline text links (`.underline`, `footer *`), dropdown items, Leaflet map controls, and composite search input buttons (`#page-search-box > button:last-child`).
- **Floating Collapsible Sidebar & Top Controls (`#vnb-sidebar*`):**
  * Use the dedicated `#vnb-sidebar`, `#vnb-sidebar-pill`, `#vnb-sidebar-collapse`, `#vnb-sidebar-backdrop`, `#vnb-floating-actions` (`#vnb-floating-search` + `#vnb-floating-upload`), and `#vnb-account-links` components. Do NOT revive retired `#user-dropdown` or `#header-logo-text` swap animations.
  * **Desktop (`>= 1024px`):** Sidebar open by default (`padding-left: 326px` on `body.vnb-sidebar-open-desktop` to clear `#vnb-sidebar-collapse` and center remaining content), external collapse button (`#vnb-sidebar-collapse`) positioned outside top-right of sidebar, no backdrop blur.
  * **Mobile (`< 1024px`):** Sidebar closed by default; opens as a full-screen floating rounded container (`inset: 12px`, `border-radius: 16px`) over a blurred backdrop (`#vnb-sidebar-backdrop`), locks background scroll (`no-scroll`), and supports 1:1 real-time finger-tracking swipe (left-to-right anywhere except excluded swipeables/modals to open; right-to-left to close).
  * **When Closed:** Top-left `#vnb-sidebar-pill` separates hamburger open button (`.vnb-pill-icon`, `10px` hover radius) from logo link (`#vnb-pill-brand`, links to `/`, no hover bg, animates into hamburger icon when `scrollY > 24`). Top-right `#vnb-floating-actions` shows Search (resumes `app.lastSearchUrl` or `/search`) + Upload/Account (switches to user icon → `/auth` when logged out; hides on `/upload`), with `10px / 4px` pressed corners.
- **Deep-linking in Modals/Settings:** When UI elements or buttons trigger multi-tab modals (such as Settings or Admin panels), always navigate directly to the target tab and submenu (e.g., `app.settings.open('profile', 'account')`) rather than opening the default or blank landing screen.
- **CRITICAL INVARIANT - DARK/LIGHT MODE SYNCHRONIZATION:** You are STRICTLY FORBIDDEN from making one-sided UI updates. ANY new feature, bug fix, or modification that involves the UI (HTML layout, CSS, Tailwind classes, or JS DOM manipulation) **MUST** be implemented and styled for BOTH Light Mode (`public/css/light.css` / `_core.html`) AND Dark Mode (`public/css/dark.css` / `html.theme-dark`).
  * Always verify contrast for inverted `.bg-black` cards/buttons in Dark Mode (inner `.text-white`, icons, and muted subtitles must flip cleanly to dark text `#18181b` / `#52525b`).
  * Always keep critical `#vnb-sidebar*` theme CSS variables inlined in `_core.html` `<style>` to prevent FOUC.
- **UI Asset No-Cache Invariant:** `/tailwind.css`, `/css/light.css`, and `/css/dark.css` MUST be emitted with `Cache-Control: no-store, no-cache, must-revalidate, max-age=0` in `public/_headers` (via `build-core.js`) and `?v=BUILD_VERSION_PLACEHOLDER` in `_core.html`.

## Project Stack & Deployment
- **Hosting/Platform:** Cloudflare Pages (Framework preset: `None`).
- **Frontend:** Pure vanilla HTML, CSS, and JavaScript (no frontend framework).
- **Backend/API:** Cloudflare Pages Functions (`functions/` and `functions/api/`, serverless architecture).
- **Database/Auth:** Supabase (client SDK loaded from CDN).
- **Rule:** All web assets must be standard web-compliant, and any backend logic must leverage Cloudflare's serverless environment.

## Design System & UI Reference
- The design system is **shadcn/ui (Zinc)** with the **Frosted-Glass Pressed-Corner Button System** (`public/css/light.css`, `public/css/dark.css`, and `_core.html`). Reuse its existing components and tokens; do not invent inconsistent component styles.
- **Rule:** BEFORE creating any new UI component, REUSE an existing one. If a new component is genuinely necessary, ask the user for permission first.

## Git Workflow
- **Rule:** Always automatically commit and push git changes (`git add -A; git commit -m "..."; git push`) after successfully completing user requests or modifying code. **All git commit messages MUST always be written in English.**
- **Rule - Link Commits to Issues:** Whenever resolving or fixing an open GitHub issue, you **MUST link the commit to that issue** by referencing the issue number in the commit message (e.g., `fixes #<issue_number>` or `(fixes #<issue_number>)`).
- **Rule:** Ensure all temporary or junk files are deleted before pushing. If they must be kept, they MUST be placed in the `/temp` directory.

## Frontend Build & Payload Invariant
- All core frontend logic resides in `src/js/` (14 files, `00_core.js` through `page_map.js`) and the HTML template `_core.html` at the project root.
- Whenever ANY file inside `src/js/`, `src/input.css`, `src/theme-base.css`, or `_core.html` is modified, you **MUST run `node build-core.js`** immediately.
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

## Tables, Dropdowns & Search Page Rules (UPDATED INVARIANT)
- **No Checkered Grid Background:** Flat monochrome page background (`#ffffff` Light / `#09090b` Dark), `background-image: none`.
- **Tables (`.info-table`, `.data-table`, `.history-table`):**
  * `.info-table` and `.data-table` use uniform `var(--card)` background across all columns (no different column background colors) with `1px solid var(--border)` vertical (`border-right`) and horizontal (`border-bottom`) dividers.
  * Prevent double borders on nested wrappers and remove `border-bottom` on the last row.
- **Dropdowns & Popovers (`.filter-menu`, `.suggestion-box`, `.dropdown-menu`):**
  * Frosted glass (`rgba(255,255,255,0.94)` Light / `rgba(9,9,11,0.92)` Dark, `backdrop-filter: blur(14px)`), `1px solid var(--border)`, `border-radius: 10px`, items `border-radius: 6px` with `color: var(--foreground)` and hover `var(--accent)`.
- **Search Page (`/search`):**
  * Composite search box `#page-search-box` shows focus ring only on the outer container (`:focus-within`), never on the inner `#page-search-input`.
  * Empty `/search` sections (history, trending) use consistent full-width `bg-card` / `border-border` list styling; live suggestion dropdown only appears while typing.
## No More Supabase
- The project no longer uses Supabase. It uses a custom middleware in /temp/api-middleware which proxies to a self-hosted PostgREST and Postgres database.
- DO NOT ask the user to open the Supabase Dashboard.

## Beta-First Feature Rollout Rule (MANDATORY)
- **Rule (Beta-First Invariant):** **ALL new features, UI changes, or behavioral additions MUST be gated behind Beta (`app.beta`) first.** NEVER ship a brand-new feature directly to `stable` / regular users unless the user explicitly instructs you to promote/graduate it to `stable` (or explicitly waives Beta gating for that task).
- **Manual Enrollment Only:** Users CANNOT self-enroll in the Beta program via any UI button. Beta testers are added manually by adding `'beta'` to `profiles.subroles` (via Manager Subroles modal in `src/js/page_admin.js` or directly in PostgreSQL).
- **Profile Alert & Channel Control:** Beta members see a yellow inline alert (`#profile-beta-alert-container`) on their own `/profile` page with two controls powered by `functions/api/beta.js`:
  * **Temporary Stable Fallback (`set_channel`):** Saves `preferences.beta_paused_build = window.__VNBA_BUILD_HASH__`. When the next build/deploy changes `window.__VNBA_BUILD_HASH__` (auto-computed in `build-core.js` from JS + HTML + CSS), Beta automatically re-enables.
  * **Leave Program (`leave`):** Permanently removes `'beta'` from the user's `profiles.subroles` and clears `beta_paused_build`.
- **How to Gate ANY Feature (HTML, CSS, JS) Behind Beta:**
  1. **Register the feature flag** in `window.app.beta.features` (`src/js/00_core.js`):
     ```js
     features: {
         my_new_feature: 'beta', // 'beta' = beta testers only | 'stable' = live for everyone | 'off' = kill-switch
     }
     ```
  2. **HTML / DOM gating** (zero-FOUC via `_core.html` `<head>` script + `src/theme-base.css`):
     - Beta-only element: `<div data-beta="my_new_feature">...</div>` (or `data-beta` for general beta).
     - Old/stable element replaced by beta: `<div data-beta-fallback="my_new_feature">...</div>`.
     - If rendering HTML dynamically after load, call `app.beta.syncDOM(container)` if needed.
  3. **CSS / Styling gating:**
     - Scope CSS rules to `html.vnb-feat-my_new_feature ...` (or `html.vnb-beta ...` for general beta).
  4. **JavaScript / Route / Logic gating:**
     - Guard logic with `if (app.beta.has('my_new_feature')) { ... } else { ... }`.
- **How to Graduate a Feature to Stable (ONLY when the user asks):**
  * Change `my_new_feature: 'beta'` → `'stable'` in `window.app.beta.features` (`src/js/00_core.js`) and run `node build-core.js`. All HTML (`data-beta` / `data-beta-fallback`), CSS (`html.vnb-feat-*`), and JS (`app.beta.has(...)`) automatically switch to live for all users. (Old fallback code/attributes can be cleaned up afterward when requested.)

## Open, Non-Overriding Architecture Law (MANDATORY — NO Hardcoding, NO Overrides)
- **Strict Ban on Hardcoding & Overriding:** NEVER hardcode per-element/per-page special-case lists, magic IDs, or brute-force CSS/JS overrides (such as stacking `!important` hacks, inline `style.setProperty(..., 'important')` patches, or writing a second competing rule to beat an earlier rule's specificity).
- **Single Open Contract (Zero Competing Rules):**
  * Every shared visual or behavioral system (colors, radii, pressed-corner physics `--pc-{tl,tr,br,bl}`, modal surfaces, buttons, layouts) MUST be defined through **one open, generic contract** (CSS custom properties / semantic tokens / generic DOM roles & computed geometry) so **no rule ever fights or overrides another rule**.
  * If a new feature conflicts with an existing rule, **fix the root architecture cleanly** rather than layering an override on top.
  * Dynamic layout behaviors (such as 2D pressed-corner physics across Desktop & Mobile) MUST derive from real runtime geometry/state rather than hardcoded container classes or element IDs.

## Bug Triage & Critical-First Hotfix Rule (MANDATORY)
- **Scope:** Applies whenever receiving **bug reports** (does NOT apply to new feature requests).
- **Mandatory 4-Tier Risk Classification:** Before editing code for reported bugs, classify each bug into one of 4 risk levels:
  1. **Critical:** Security vulnerabilities, data loss/corruption, auth/permission bypass, site-wide crash/white screen, or broken core flows (login, upload, photo approval, database writes).
  2. **High Risk:** Major feature broken for a large group of users, broken page load/API endpoint, or serious regression on primary pages.
  3. **Medium Risk:** Partial feature malfunction, edge-case errors, non-blocking UI/layout bugs affecting usability.
  4. **Low Risk:** Minor cosmetic/visual glitches, typo/copy issues, or rare edge cases with minimal impact.
- **Critical-First Isolated Push Invariant:**
  * **ALWAYS fix `Critical` bugs FIRST.**
  * Once `Critical` fixes are verified, **immediately build, commit, and push them as a dedicated, separate hotfix release** BEFORE starting work on `High Risk`, `Medium Risk`, or `Low Risk` bugs (never bundle Critical hotfixes together with lower-risk fixes in the same commit/push).
  * After the Critical hotfix is pushed, proceed in strict priority order: `High Risk` → `Medium Risk` → `Low Risk`.
- **Extra Caution Standard:**
  * Diagnose the exact root cause and inspect all connected code paths/callers before patching (never apply blind band-aid fixes).
  * Keep bug-fix diffs minimal and surgical to avoid introducing regressions.
  * Always verify Light/Dark mode impact (if UI-related), run `node build-core.js` when frontend files change, and run syntax/sanity checks (`node --check public/app.js`, etc.) before every push.

## Concise, Professional UI Copy Law (MANDATORY — NO "AI HỎI" / Filler Copy)
- **Direct & Concise Only:** ALL visible UI text (headings, descriptions, tooltips, popups, alerts, badges, buttons, placeholders) MUST be short, direct, and professional.
- **Strict Ban on "AI Hỏi" Over-Explanations:** NEVER add unsolicited parenthetical explanations, obvious disclaimers, or rambling sub-notes that nobody asked for (e.g., `(tài khoản được tạo dưới 30 ngày)`, `(Google Authenticator, Authy, 1Password...)`, `(mỗi mã chỉ dùng 1 lần)`, `(Quyền cao nhất)`, `Nhằm bảo vệ hạ tầng máy chủ...`).
- **Strict Ban on Chatty / AI-Slop Tone:** NEVER use informal filler words or patronizing encouragement (`nhé!`, `nha!`, `chúng mình`, `bạn ấy`, `đừng nản`, `mẹo nhỏ`, `xịn sò`, `hãy cùng chào đón...`) in system UI text unless explicitly requested by the user.
- **Professional & Formal Wording:** ALWAYS write UI text, documentation, moderation rules, and user-facing hints in formal, standard, professional language. NEVER carry casual slang or colloquial wording from the user's chat prompt (e.g., `lọt khe`, `xíu xiu`) into product copy or docs; always translate the user's intent into clear, authoritative terminology.
- **Single Dash Rule (`-` ONLY):** ALWAYS use the standard ASCII hyphen `-` for dashes, ranges, and separators across all UI copy, documentation, and written text. NEVER use em-dashes (`—`), en-dashes (`–`), or other typographic dash variants.
