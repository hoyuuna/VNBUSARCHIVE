/**
 * /api/auth/verify
 * - GET: Redirects cleanly to the /verify UI page (never consumes the token on GET/HEAD).
 * - POST: Consumes the token via /auth/v1/verify (redirect: 'manual') and returns JSON
 *         { success, redirectUrl, error } so the /verify page can show clear success/error UI.
 */
import { validateOriginAndReferer, jsonRes } from '../../../src/api-security.js';

const ALLOWED_REDIRECT_HOSTS = new Set(['vnbusarchive.io.vn', 'www.vnbusarchive.io.vn']);
const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1']);
const ALLOWED_TYPES = new Set(['magiclink', 'recovery', 'signup', 'email_change', 'invite']);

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
    const url = new URL(request.url);
    const isLocalDev = LOCAL_HOSTS.has(url.hostname.toLowerCase());
    const safeBase = isLocalDev ? url.origin : 'https://www.vnbusarchive.io.vn';

    // GET: forward to the normal /verify page without consuming the token
    if (request.method === 'GET') {
        const dest = new URL(`${safeBase}/verify`);
        const token = (url.searchParams.get('token') || '').trim();
        const type = (url.searchParams.get('type') || '').trim();
        const redirectTo = (url.searchParams.get('redirect_to') || '').trim();
        if (token) dest.searchParams.set('token', token);
        if (type) dest.searchParams.set('type', type);
        if (redirectTo) dest.searchParams.set('redirect_to', redirectTo);
        return new Response(null, {
            status: 302,
            headers: {
                'Location': dest.toString(),
                'Cache-Control': 'no-store'
            }
        });
    }

    if (request.method !== 'POST') {
        return jsonRes({ success: false, error: 'Method Not Allowed' }, 405);
    }

    if (!validateOriginAndReferer(request)) {
        return jsonRes({ success: false, error: 'Forbidden' }, 403);
    }

    let body;
    try {
        body = await request.json();
    } catch {
        return jsonRes({ success: false, error: 'Dữ liệu không hợp lệ.' }, 400);
    }

    const token = String(body?.token || '').trim();
    const type = String(body?.type || '').trim();
    const redirectTo = String(body?.redirect_to || `${safeBase}/auth`).trim();

    if (!token || !type || !ALLOWED_TYPES.has(type)) {
        return jsonRes({ success: false, error: 'Liên kết xác minh không hợp lệ.' }, 400);
    }

    const safeRedirectTo = validateRedirect(redirectTo, isLocalDev, safeBase);
    if (!safeRedirectTo) {
        return jsonRes({ success: false, error: 'Đường dẫn chuyển hướng không hợp lệ.' }, 400);
    }

    const supabaseUrl = env.SUPABASE_URL;
    if (!supabaseUrl) {
        return jsonRes({ success: false, error: 'Lỗi cấu hình máy chủ.' }, 500);
    }

    try {
        const verifyUrl = new URL(`${supabaseUrl.replace(/\/+$/, '')}/auth/v1/verify`);
        verifyUrl.searchParams.set('token', token);
        verifyUrl.searchParams.set('type', type);
        verifyUrl.searchParams.set('redirect_to', safeRedirectTo);

        const upstream = await fetch(verifyUrl.toString(), {
            method: 'GET',
            redirect: 'manual',
            headers: {
                'Origin': safeBase,
                'Referer': `${safeBase}/verify`
            }
        });

        const location = upstream.headers.get('location') || '';
        if (upstream.status >= 300 && upstream.status < 400 && location) {
            const checkedLoc = validateRedirect(location, isLocalDev, safeBase);
            if (!checkedLoc) {
                return jsonRes({ success: false, error: 'Đường dẫn chuyển hướng không hợp lệ.' }, 400);
            }
            return jsonRes({ success: true, redirectUrl: checkedLoc }, 200);
        }

        const errText = (await upstream.text().catch(() => '')).trim();
        return jsonRes({
            success: false,
            error: errText || 'Token không hợp lệ hoặc đã hết hạn.'
        }, upstream.status >= 400 && upstream.status < 500 ? upstream.status : 400);
    } catch (e) {
        console.error('[api/auth/verify POST error]:', e);
        return jsonRes({ success: false, error: 'Không thể kết nối máy chủ xác minh.' }, 502);
    }
}
