/**
 * /api/auth/verify
 * Validates email verification / magic-link parameters and strictly pins redirect_to
 * to official HTTPS production origins before forwarding to /auth/v1/verify.
 */
const ALLOWED_REDIRECT_HOSTS = new Set(['vnbusarchive.io.vn', 'www.vnbusarchive.io.vn']);
const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1']);

export async function onRequest(context) {
    const { request, env } = context;

    if (request.method !== 'GET') {
        return new Response('Method Not Allowed', { status: 405 });
    }

    const url = new URL(request.url);
    const isLocalDev = LOCAL_HOSTS.has(url.hostname.toLowerCase());
    const safeBase = isLocalDev ? url.origin : 'https://www.vnbusarchive.io.vn';

    const token = url.searchParams.get('token');
    const type = url.searchParams.get('type');
    const redirectTo = url.searchParams.get('redirect_to') || `${safeBase}/auth`;

    if (!token || !type) {
        return Response.redirect(`${safeBase}/auth?error=missing_params`, 302);
    }

    const allowedTypes = ['magiclink', 'recovery', 'signup', 'email_change', 'invite'];
    if (!allowedTypes.includes(type)) {
        return Response.redirect(`${safeBase}/auth?error=invalid_type`, 302);
    }

    let safeRedirectTo;
    try {
        const rUrl = new URL(redirectTo);
        const rHost = rUrl.hostname.toLowerCase();
        const isAllowedProd = rUrl.protocol === 'https:' && ALLOWED_REDIRECT_HOSTS.has(rHost);
        const isAllowedLocal = isLocalDev && (rUrl.protocol === 'http:' || rUrl.protocol === 'https:') && LOCAL_HOSTS.has(rHost);
        if (!isAllowedProd && !isAllowedLocal) {
            return Response.redirect(`${safeBase}/auth?error=invalid_redirect`, 302);
        }
        safeRedirectTo = rUrl.toString();
    } catch {
        return Response.redirect(`${safeBase}/auth?error=invalid_redirect`, 302);
    }

    const supabaseUrl = env.SUPABASE_URL;
    if (!supabaseUrl) {
        console.error('[verify] Missing SUPABASE_URL env var');
        return Response.redirect(`${safeBase}/auth?error=server_config`, 302);
    }

    const verifyUrl = new URL(`${supabaseUrl.replace(/\/+$/, '')}/auth/v1/verify`);
    verifyUrl.searchParams.set('token', token);
    verifyUrl.searchParams.set('type', type);
    verifyUrl.searchParams.set('redirect_to', safeRedirectTo);

    return new Response(null, {
        status: 302,
        headers: {
            'Location': verifyUrl.toString(),
            'Cache-Control': 'no-store'
        }
    });
}
