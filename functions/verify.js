/**
 * /verify
 * Standard VNBUSARCHIVE verification page.
 * Renders a proper branded UI and calls POST /api/auth/verify on user click,
 * showing explicit success/error feedback before redirecting into the app.
 */
const ALLOWED_TYPES = new Set(['magiclink', 'recovery', 'signup', 'email_change', 'invite']);

function esc(str) {
    return String(str || '')
        .replace(/&/g, '&amp;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
}

export async function onRequest(context) {
    const { request } = context;
    if (request.method !== 'GET') {
        return new Response('Method Not Allowed', { status: 405 });
    }

    const url = new URL(request.url);
    const token = (url.searchParams.get('token') || '').trim();
    const type = (url.searchParams.get('type') || '').trim();
    const redirectTo = (url.searchParams.get('redirect_to') || `${url.origin}/auth`).trim();
    const isValidParams = Boolean(token && type && ALLOWED_TYPES.has(type));

    const copyMap = {
        signup: {
            heading: 'Xác minh địa chỉ Email',
            desc: 'Nhấn nút bên dưới để hoàn tất xác minh tài khoản VNBUSARCHIVE.',
            btn: 'Xác nhận email',
            successTitle: 'Xác minh email thành công',
            successDesc: 'Tài khoản của bạn đã được kích hoạt. Đang chuyển hướng vào VNBUSARCHIVE...'
        },
        email_change: {
            heading: 'Xác nhận đổi Email',
            desc: 'Nhấn nút bên dưới để hoàn tất thay đổi địa chỉ email.',
            btn: 'Xác nhận đổi email',
            successTitle: 'Đổi email thành công',
            successDesc: 'Địa chỉ email mới đã được cập nhật. Đang chuyển hướng...'
        },
        magiclink: {
            heading: 'Đăng nhập không mật khẩu',
            desc: 'Nhấn nút bên dưới để đăng nhập vào tài khoản VNBUSARCHIVE.',
            btn: 'Đăng nhập ngay',
            successTitle: 'Đăng nhập thành công',
            successDesc: 'Đang chuyển hướng vào VNBUSARCHIVE...'
        },
        recovery: {
            heading: 'Khôi phục mật khẩu',
            desc: 'Nhấn nút bên dưới để đặt lại mật khẩu tài khoản.',
            btn: 'Tiếp tục',
            successTitle: 'Xác thực thành công',
            successDesc: 'Đang chuyển đến trang đặt lại mật khẩu...'
        },
        invite: {
            heading: 'Kích hoạt tài khoản',
            desc: 'Nhấn nút bên dưới để chấp nhận lời mời và kích hoạt tài khoản.',
            btn: 'Kích hoạt',
            successTitle: 'Kích hoạt thành công',
            successDesc: 'Đang chuyển hướng vào VNBUSARCHIVE...'
        }
    };
    const copy = copyMap[type] || copyMap.signup;

    const payloadJson = JSON.stringify({
        token,
        type,
        redirect_to: redirectTo,
        isValid: isValidParams,
        successTitle: copy.successTitle,
        successDesc: copy.successDesc
    }).replace(/</g, '\\u003c');

    const html = `<!DOCTYPE html>
<html lang="vi">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta name="robots" content="noindex, nofollow">
<title>${esc(copy.heading)} | VNBUSARCHIVE</title>
<link rel="icon" href="/media/icon.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@400;500;600;700&family=Montserrat:ital,wght@1,900&display=swap" rel="stylesheet">
<script>
  try {
    var t = localStorage.getItem('vnb_theme');
    if (t === 'dark' || (!t && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
      document.documentElement.classList.add('theme-dark');
    }
  } catch (e) {}
</script>
<style>
  :root {
    --bg: #ffffff; --fg: #09090b; --muted: #71717a; --card: #ffffff; --surface: #f4f4f5;
    --border: #e4e4e7; --border-ctl: #d4d4d8; --primary: #18181b; --primary-fg: #fafafa;
    --green-soft: rgba(22, 163, 74, 0.1); --green-border: rgba(22, 163, 74, 0.28); --green-text: #15803d;
    --red-soft: rgba(220, 38, 38, 0.08); --red-border: rgba(220, 38, 38, 0.28); --red-text: #b91c1c;
  }
  html.theme-dark {
    --bg: #09090b; --fg: #fafafa; --muted: #a1a1aa; --card: #09090b; --surface: #27272a;
    --border: #27272a; --border-ctl: #3f3f46; --primary: #fafafa; --primary-fg: #18181b;
    --green-soft: rgba(34, 197, 94, 0.14); --green-border: rgba(34, 197, 94, 0.35); --green-text: #4ade80;
    --red-soft: rgba(239, 68, 68, 0.14); --red-border: rgba(239, 68, 68, 0.35); --red-text: #f87171;
  }
  * { box-sizing: border-box; }
  body {
    margin: 0; min-height: 100vh; display: flex; flex-direction: column; align-items: center; justify-content: center;
    padding: 20px; background: var(--bg); color: var(--fg);
    font-family: "Be Vietnam Pro", system-ui, -apple-system, sans-serif;
  }
  .card {
    width: 100%; max-width: 400px; background: var(--card); border: 1px solid var(--border);
    border-radius: 16px; padding: 28px 24px; text-align: center;
    box-shadow: 0 8px 30px rgba(0, 0, 0, 0.06);
  }
  .brand {
    display: inline-flex; align-items: center; gap: 8px; text-decoration: none; color: var(--fg);
    margin-bottom: 22px;
  }
  .brand img { width: 24px; height: 24px; border-radius: 6px; }
  .brand span { font-family: "Montserrat", sans-serif; font-weight: 900; font-style: italic; font-size: 14px; letter-spacing: 0.03em; }
  .icon-box {
    width: 52px; height: 52px; border-radius: 9999px; margin: 0 auto 16px;
    display: flex; align-items: center; justify-content: center;
    background: var(--surface); border: 1px solid var(--border); color: var(--fg);
  }
  .icon-box.is-success { background: var(--green-soft); border-color: var(--green-border); color: var(--green-text); }
  .icon-box.is-error { background: var(--red-soft); border-color: var(--red-border); color: var(--red-text); }
  h1 { margin: 0 0 8px; font-size: 19px; font-weight: 700; line-height: 1.3; }
  p { margin: 0 0 22px; font-size: 13px; line-height: 1.6; color: var(--muted); }
  .btn {
    display: inline-flex; align-items: center; justify-content: center; gap: 8px;
    width: 100%; padding: 11px 16px; border-radius: 10px; font-family: inherit;
    font-size: 13px; font-weight: 700; cursor: pointer; text-decoration: none;
    transition: opacity 0.15s ease, background-color 0.15s ease;
  }
  .btn-primary { background: var(--primary); color: var(--primary-fg); border: 1px solid var(--primary); }
  .btn-primary:hover:not(:disabled) { opacity: 0.9; }
  .btn-primary:disabled { opacity: 0.6; cursor: not-allowed; }
  .btn-secondary { background: var(--card); color: var(--fg); border: 1px solid var(--border-ctl); margin-top: 8px; }
  .btn-secondary:hover { background: var(--surface); }
  .hidden { display: none !important; }
  .dots { display: inline-flex; gap: 4px; align-items: center; }
  .dots span { width: 5px; height: 5px; border-radius: 9999px; background: currentColor; animation: wave 1s infinite ease-in-out; }
  .dots span:nth-child(2) { animation-delay: 0.15s; }
  .dots span:nth-child(3) { animation-delay: 0.3s; }
  @keyframes wave { 0%, 80%, 100% { opacity: 0.3; transform: translateY(0); } 40% { opacity: 1; transform: translateY(-2px); } }
</style>
</head>
<body>
  <div class="card">
    <a href="/" class="brand">
      <img src="/media/icon.png" alt="VNBUSARCHIVE">
      <span>VNBUSARCHIVE</span>
    </a>

    <div id="state-icon" class="icon-box">
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>
    </div>

    <h1 id="state-title">${isValidParams ? esc(copy.heading) : 'Liên kết không hợp lệ'}</h1>
    <p id="state-desc">${isValidParams ? esc(copy.desc) : 'Thiếu mã xác minh hoặc liên kết đã bị hỏng.'}</p>

    <div id="state-actions">
      ${isValidParams
        ? `<button id="btn-verify" type="button" class="btn btn-primary">${esc(copy.btn)}</button>`
        : `<a href="/auth" class="btn btn-primary">Quay lại đăng nhập</a>`}
      <a href="/" class="btn btn-secondary">Về trang chủ</a>
    </div>
  </div>

  <script>
    (function () {
      var cfg = ${payloadJson};
      if (!cfg.isValid) return;

      var btn = document.getElementById('btn-verify');
      var iconEl = document.getElementById('state-icon');
      var titleEl = document.getElementById('state-title');
      var descEl = document.getElementById('state-desc');
      var actionsEl = document.getElementById('state-actions');

      function showSuccess(redirectUrl) {
        iconEl.className = 'icon-box is-success';
        iconEl.innerHTML = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>';
        titleEl.textContent = cfg.successTitle;
        descEl.textContent = cfg.successDesc;
        actionsEl.innerHTML = '<a href="' + redirectUrl.replace(/"/g, '&quot;') + '" class="btn btn-primary">Tiếp tục vào VNBUSARCHIVE</a>';
        setTimeout(function () { window.location.replace(redirectUrl); }, 1500);
      }

      function showError(msg) {
        iconEl.className = 'icon-box is-error';
        iconEl.innerHTML = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>';
        titleEl.textContent = 'Xác minh thất bại';
        descEl.textContent = msg || 'Token không hợp lệ hoặc đã hết hạn.';
        actionsEl.innerHTML = '<a href="/auth" class="btn btn-primary">Quay lại đăng nhập</a><a href="/" class="btn btn-secondary">Về trang chủ</a>';
      }

      btn.addEventListener('click', async function () {
        btn.disabled = true;
        btn.innerHTML = '<span class="dots"><span></span><span></span><span></span></span> Đang xác minh...';
        try {
          var res = await fetch('/api/auth/verify', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              token: cfg.token,
              type: cfg.type,
              redirect_to: cfg.redirect_to
            })
          });
          var data = await res.json().catch(function () { return { success: false, error: 'Phản hồi không hợp lệ.' }; });
          if (res.ok && data.success && data.redirectUrl) {
            showSuccess(data.redirectUrl);
          } else {
            showError(data.error || 'Token không hợp lệ hoặc đã hết hạn.');
          }
        } catch (e) {
          showError('Không thể kết nối máy chủ. Vui lòng thử lại.');
        }
      });
    })();
  </script>
</body>
</html>`;

    return new Response(html, {
        status: 200,
        headers: {
            'Content-Type': 'text/html; charset=utf-8',
            'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
            'X-Robots-Tag': 'noindex, nofollow'
        }
    });
}
