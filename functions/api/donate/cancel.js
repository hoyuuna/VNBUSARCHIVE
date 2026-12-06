import { createClient } from '@supabase/supabase-js';
import {
    validateOriginAndReferer,
    getBearerToken,
    parsePositiveSafeInt,
    verifyGuestOrderToken,
    jsonRes,
    INTERNAL_SB_OPTS
} from '../../../src/api-security.js';

export async function onRequestPost(context) {
    const { request, env } = context;

    if (!validateOriginAndReferer(request)) {
        return jsonRes({ success: false, error: 'Forbidden' }, 403);
    }

    try {
        if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) {
            return jsonRes({ success: false, error: 'Lỗi cấu hình máy chủ.' }, 500);
        }

        const body = await request.json().catch(() => ({}));
        const codeNum = parsePositiveSafeInt(body.orderCode);
        if (!codeNum) {
            return jsonRes({ success: false, error: 'orderCode không hợp lệ.' }, 400);
        }

        const sbAdmin = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, INTERNAL_SB_OPTS);

        const { data: donation, error: dErr } = await sbAdmin
            .from('donations')
            .select('id, user_id, amount, status')
            .eq('order_code', codeNum)
            .maybeSingle();

        if (dErr) return jsonRes({ success: false, error: 'Lỗi máy chủ.' }, 500);
        if (!donation) return jsonRes({ success: false, error: 'Không tìm thấy đơn ủng hộ.' }, 404);

        // Verify ownership (authenticated owner OR signed guest orderToken)
        const token = getBearerToken(request);
        let authorized = false;
        if (donation.user_id) {
            if (token) {
                const { data: { user } } = await sbAdmin.auth.getUser(token);
                if (user && user.id === donation.user_id) authorized = true;
            }
        } else {
            const orderToken = body.orderToken || request.headers.get('x-order-token') || '';
            authorized = await verifyGuestOrderToken(codeNum, orderToken, env);
        }

        if (!authorized) {
            return jsonRes({ success: false, error: 'Bạn không có quyền hủy đơn ủng hộ này.' }, 403);
        }

        if (donation.status === 'PAID') {
            return jsonRes({ success: true, paid: true }, 200);
        }

        // 1. Safety check with payOS: abort cancel if payOS cannot confirm status (prevents losing paid attribution)
        if (env.PAYOS_CLIENT_ID && env.PAYOS_API_KEY) {
            const payosRes = await fetch(`https://api-merchant.payos.vn/v2/payment-requests/${codeNum}`, {
                headers: {
                    'x-client-id': env.PAYOS_CLIENT_ID,
                    'x-api-key': env.PAYOS_API_KEY
                }
            });
            if (payosRes.ok) {
                const payosJson = await payosRes.json().catch(() => null);
                const pd = payosJson?.data;
                if (pd && pd.status === 'PAID') {
                    const paidAmt = Number(pd.amountPaid ?? pd.amount);
                    if (Number.isFinite(paidAmt) && paidAmt >= Number(donation.amount)) {
                        await sbAdmin
                            .from('donations')
                            .update({ status: 'PAID', updated_at: new Date().toISOString() })
                            .eq('order_code', codeNum)
                            .eq('status', 'PENDING');
                        return jsonRes({ success: true, paid: true }, 200);
                    }
                }
            } else if (payosRes.status !== 404) {
                return jsonRes({ success: false, error: 'Không thể xác minh trạng thái đơn với payOS, vui lòng thử lại.' }, 502);
            }

            // 2. Cancel link on payOS and require success (or already cancelled/404)
            const cancelRes = await fetch(`https://api-merchant.payos.vn/v2/payment-requests/${codeNum}/cancel`, {
                method: 'POST',
                headers: {
                    'x-client-id': env.PAYOS_CLIENT_ID,
                    'x-api-key': env.PAYOS_API_KEY,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ cancellationReason: 'Người dùng đổi ý' })
            });
            if (!cancelRes.ok && cancelRes.status !== 404) {
                return jsonRes({ success: false, error: 'Không thể hủy đơn trên payOS, vui lòng thử lại.' }, 502);
            }
        }

        await sbAdmin
            .from('donations')
            .delete()
            .eq('order_code', codeNum)
            .eq('status', 'PENDING');

        return jsonRes({ success: true }, 200);
    } catch (err) {
        console.error('Error in donate/cancel:', err);
        return jsonRes({ success: false, error: 'Lỗi máy chủ.' }, 500);
    }
}
