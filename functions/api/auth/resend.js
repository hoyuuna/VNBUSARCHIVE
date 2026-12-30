import { createClient } from '@supabase/supabase-js';
import {
    validateOriginAndReferer,
    jsonRes,
    INTERNAL_SB_OPTS
} from '../../../src/api-security.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function generateHexToken(bytesLen = 24) {
    const arr = crypto.getRandomValues(new Uint8Array(bytesLen));
    return Array.from(arr).map(b => b.toString(16).padStart(2, '0')).join('');
}

export async function onRequest(context) {
    const { request, env } = context;
    if (request.method !== 'POST') return jsonRes({ success: false, error: 'Method Not Allowed' }, 405);
    if (!validateOriginAndReferer(request)) return jsonRes({ success: false, error: 'Forbidden' }, 403);

    try {
        if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY || !env.RESEND_API_KEY) {
            return jsonRes({ success: false, error: 'Lỗi cấu hình máy chủ.' }, 500);
        }

        const body = await request.json().catch(() => ({}));
        const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
        if (!email || email.length > 254 || !EMAIL_RE.test(email)) {
            return jsonRes({ success: false, error: 'Địa chỉ email không hợp lệ.' }, 400);
        }

        const sbAdmin = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, INTERNAL_SB_OPTS);
        const token = generateHexToken(24);
        const { data: updated, error: rpcErr } = await sbAdmin.rpc('rpc_resend_confirmation', {
            p_email: email,
            p_token: token
        });

        if (rpcErr) {
            if (String(rpcErr.message || '').includes('RATE_LIMITED')) {
                return jsonRes({ success: false, error: 'Vui lòng chờ 60 giây trước khi gửi lại email xác minh.' }, 429);
            }
            throw rpcErr;
        }

        if (updated === true) {
            const url = new URL(request.url);
            const isLocal = url.hostname === 'localhost' || url.hostname === '127.0.0.1';
            const base = isLocal ? url.origin : 'https://www.vnbusarchive.io.vn';
            const verifyUrl = `${base}/verify?token=${token}&type=signup&redirect_to=${encodeURIComponent(`${base}/auth`)}`;

            const emailRes = await fetch('https://api.resend.com/emails', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${env.RESEND_API_KEY}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    from: env.RESEND_FROM_EMAIL || 'VNBUSARCHIVE <noreply@vnbusarchive.io.vn>',
                    to: [email],
                    subject: 'Xác minh địa chỉ Email - VNBUSARCHIVE',
                    html: `<div style="font-family:system-ui,sans-serif;max-width:440px;margin:0 auto;padding:24px;border:1px solid #e4e4e7;border-radius:12px;"><h2 style="margin:0 0 8px;font-size:18px;color:#09090b;">Xác minh địa chỉ Email</h2><p style="margin:0 0 20px;font-size:14px;color:#71717a;line-height:1.5;">Nhấn nút bên dưới để xác minh tài khoản VNBUSARCHIVE của bạn (liên kết có hiệu lực trong 24 giờ):</p><a href="${verifyUrl}" style="display:inline-block;padding:11px 20px;background:#18181b;color:#fafafa;text-decoration:none;border-radius:10px;font-size:14px;font-weight:700;">Xác minh email</a><p style="margin:20px 0 0;font-size:12px;color:#71717a;">Nếu bạn không yêu cầu thao tác này, vui lòng bỏ qua email.</p></div>`
                })
            });

            if (!emailRes.ok) {
                return jsonRes({ success: false, error: 'Không thể gửi email xác minh.' }, 502);
            }
        }

        return jsonRes({ success: true }, 200);
    } catch (e) {
        console.error('[api/auth/resend ERROR]:', e);
        return jsonRes({ success: false, error: 'Lỗi máy chủ, vui lòng thử lại.' }, 500);
    }
}
