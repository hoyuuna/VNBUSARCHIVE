/**
 * /api/auth/verify
 * Validates email verification / magic-link parameters and strictly pins redirect_to
 * to official HTTPS production origins before forwarding to /auth/v1/verify.
 *
 * Uses a two-step GET confirmation page -> POST submit flow so automated email
 * security scanners / link prefetchers (Gmail, Outlook SafeLinks, Apple Mail)
 * cannot prematurely consume single-use verification tokens on GET/HEAD requests.
 */
const ALLOWED_REDIRECT_HOSTS = new Set(['vnbusarchive.io.vn', 'www.vnbusarchive.io.vn']);
const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1']);
const ALLOWED_TYPES = new Set(['magiclink', 'recovery', 'signup', 'email_change', 'invite']);

function escapeAttr(str) {
    return String(str || '')
        .replace(/&/g, '&amp;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
}

function validateRedirect(redirectTo, isLocalDev, safeBase) {
    try {
        const rUrl = new URL(redirectTo || `${safeBase}/auth`);
        const rHost = rUrl.hostname.toLowerCase();
        const isAllowedProd = rUrl.protocol === 'https:' && ALLOWED_REDIRECT_HOSTS.has(rHost);
        const isAllowedLocal = isLocalDev && (rUrl.protocol === 'http:' || rUrl.protocol === 'https:') && LOCAL_HOSTS.has(rHost);
        if (!isAllowedProd && !isAllowedLocal) return null;
        return rUrl.toString();
    } catch {
        return null;
    }
}

export async function onRequest(context) {
    const { request, env } = context;

    if (request.method !== 'GET' && request.method !== 'POST') {
        return new Response('Method Not Allowed', { status: 405 });
    }

    const url = new URL(request.url);
    const isLocalDev = LOCAL_HOSTS.has(url.hostname.toLowerCase());
    const safeBase = isLocalDev ? url.origin : 'https://www.vnbusarchive.io.vn';

    let token = '';
    let type = '';
    let redirectTo = '';

    if (request.method === 'GET') {
        token = (url.searchParams.get('token') || '').trim();
        type = (url.searchParams.get('type') || '').trim();
        redirectTo = (url.searchParams.get('redirect_to') || `${safeBase}/auth`).trim();
    } else {
        try {
            const form = await request.formData();
            token = String(form.get('token') || '').trim();
            type = String(form.get('type') || '').trim();
            redirectTo = String(form.get('redirect_to') || `${safeBase}/auth`).trim();
        } catch {
            return Response.redirect(`${safeBase}/auth?error=missing_params`, 302);
        }
    }

    if (!token || !type) {
        return Response.redirect(`${safeBase}/auth?error=missing_params`, 302);
    }
    if (!ALLOWED_TYPES.has(type)) {
        return Response.redirect(`${safeBase}/auth?error=invalid_type`, 302);
    }

    const safeRedirectTo = validateRedirect(redirectTo, isLocalDev, safeBase);
    if (!safeRedirectTo) {
        return Response.redirect(`${safeBase}/auth?error=invalid_redirect`, 302);
    }

    const supabaseUrl = env.SUPABASE_URL;
    if (!supabaseUrl) {
        console.error('[verify] Missing SUPABASE_URL env var');
        return Response.redirect(`${safeBase}/auth?error=server_config`, 302);
    }

    // GET: Render confirmation page so email link prefetchers never consume the token
    if (request.method === 'GET') {
        const titles = {
            signup: { heading: 'Xác minh địa chỉ Email', desc: 'Nhấn nút bên dưới để hoàn tất xác minh tài khoản VNBUSARCHIVE.', btn: 'Xác nhận email' },
            email_change: { heading: 'Xác nhận đổi Email', desc: 'Nhấn nút bên dưới để hoàn tất thay đổi địa chỉ email.', btn: 'Xác nhận đổi email' },
            magiclink: { heading: 'Đăng nhập không mật khẩu', desc: 'Nhấn nút bên dưới để đăng nhập vào tài khoản VNBUSARCHIVE.', btn: 'Tiếp tục đăng nhập' },
            recovery: { heading: 'Khôi phục mật khẩu', desc: 'Nhấn nút bên dưới để tiếp tục đặt lại mật khẩu.', btn: 'Tiếp tục' },
            invite: { heading: 'Chấp nhận lời mời', desc: 'Nhấn nút bên dưới để kích hoạt tài khoản.', btn: 'Xác nhận' }
        };
        const copy = titles[type] || titles.signup;

        const html = `<!DOCTYPE html>
<html lang="vi">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta name="robots" content="noindex, nofollow">
<title>${copy.heading} | VNBUSARCHIVE</title>
<style>
  :root { --bg: #ffffff; --fg: #09090b; --muted: #71717a; --card: #ffffff; --border: #e4e4e7; --primary: #18181b; --primary-fg: #fafafa; }
  @media (prefers-color-scheme: dark) {
    :root { --bg: #09090b; --fg: #fafafa; --muted: #a1a1aa; --card: #09090b; --border: #27272a; --primary: #fafafa; --primary-fg: #18181b; }
  }
  * { box-sizing: border-box; }
  body { margin: 0; min-height: 100vh; display: flex; align-items: center; justify-content: center; padding: 16px; background: var(--bg); color: var(--fg); font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; }
  .card { width: 100%; max-width: 380px; background: var(--card); border: 1px solid var(--border); border-radius: 16px; padding: 28px 24px; text-align: center; }
  .brand { font-weight: 900; font-style: italic; font-size: 13px; letter-spacing: 0.04em; color: var(--muted); margin-bottom: 16px; }
  h1 { margin: 0 0 8px; font-size: 20px; font-weight: 700; }
  p { margin: 0 0 24px; font-size: 14px; line-height: 1.5; color: var(--muted); }
  button { width: 100%; padding: 11px 16px; border: 1px solid var(--primary); border-radius: 10px; background: var(--primary); color: var(--primary-fg); font-size: 14px; font-weight: 700; cursor: pointer; }
  button:hover { opacity: 0.9; }
</style>
</head>
<body>
  <div class="card">
    <div class="brand">VNBUSARCHIVE</div>
    <h1>${copy.heading}</h1>
    <p>${copy.desc}</p>
    <form method="POST" action="/api/auth/verify">
      <input type="hidden" name="token" value="${escapeAttr(token)}">
      <input type="hidden" name="type" value="${escapeAttr(type)}">
      <input type="hidden" name="redirect_to" value="${escapeAttr(safeRedirectTo)}">
      <button type="submit">${copy.btn}</button>
    </form>
  </div>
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

    // POST: Forward to /auth/v1/verify to consume token and issue session
    const verifyUrl = new URL(`${supabaseUrl.replace(/\/+$/, '')}/auth/v1/verify`);
    verifyUrl.searchParams.set('token', token);
    verifyUrl.searchParams.set('type', type);
    verifyUrl.searchParams.set('redirect_to', safeRedirectTo);

    return new Response(null, {
        status: 303,
        headers: {
            'Location': verifyUrl.toString(),
            'Cache-Control': 'no-store'
        }
    });
}
