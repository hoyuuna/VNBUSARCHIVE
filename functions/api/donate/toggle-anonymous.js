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
            .select('id, user_id, is_anonymous')
            .eq('order_code', codeNum)
            .maybeSingle();

        if (dErr || !donation) {
            return jsonRes({ success: false, error: 'Không tìm thấy thông tin ủng hộ.' }, 404);
        }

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
            return jsonRes({ success: false, error: 'Bạn không có quyền chỉnh sửa khoản ủng hộ này.' }, 403);
        }

        const finalAnonymous = Boolean(body.is_anonymous);
        const { error: upErr } = await sbAdmin
            .from('donations')
            .update({ is_anonymous: finalAnonymous, updated_at: new Date().toISOString() })
            .eq('order_code', codeNum);

        if (upErr) {
            console.error('Error updating donation anonymity:', upErr.message);
            return jsonRes({ success: false, error: 'Lỗi cập nhật cơ sở dữ liệu.' }, 500);
        }

        return jsonRes({ success: true, is_anonymous: finalAnonymous }, 200);
    } catch (err) {
        console.error('Error in donate/toggle-anonymous:', err);
        return jsonRes({ success: false, error: 'Lỗi máy chủ.' }, 500);
    }
}
