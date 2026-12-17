import { createClient } from '@supabase/supabase-js';
import {
    validateOriginAndReferer,
    getBearerToken,
    isBannedProfile,
    parsePositiveSafeInt,
    jsonRes,
    INTERNAL_SB_OPTS
} from '../../src/api-security.js';

export async function onRequestPost(context) {
    const { request, env } = context;

    if (!validateOriginAndReferer(request)) return jsonRes({ success: false, error: 'Forbidden' }, 403);

    try {
        const token = getBearerToken(request);
        if (!token) return jsonRes({ success: false, error: 'Chưa xác thực.' }, 401);

        if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) {
            return jsonRes({ success: false, error: 'Lỗi cấu hình máy chủ.' }, 500);
        }

        const supabaseAdmin = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, INTERNAL_SB_OPTS);
        const { data: { user }, error: authErr } = await supabaseAdmin.auth.getUser(token);
        if (authErr || !user) return jsonRes({ success: false, error: 'Token không hợp lệ.' }, 401);

        const body = await request.json().catch(() => ({}));
        const requestId = parsePositiveSafeInt(body.requestId);
        if (!requestId) return jsonRes({ success: false, error: 'requestId không hợp lệ.' }, 400);

        const { data: profile } = await supabaseAdmin
            .from('profiles')
            .select('role, ban_status')
            .eq('id', user.id)
            .maybeSingle();

        if (isBannedProfile(profile)) {
            return jsonRes({ success: false, error: 'Tài khoản của bạn đã bị cấm.' }, 403);
        }
        const isStaff = Boolean(profile && ['admin', 'manager'].includes(profile.role));

        const { data: reqData, error: reqErr } = await supabaseAdmin
            .from('edit_requests')
            .select('id, requester_id, status, license_plate, new_data')
            .eq('id', requestId)
            .maybeSingle();

        if (reqErr) throw reqErr;
        if (!reqData) return jsonRes({ success: false, error: 'Không tìm thấy yêu cầu.' }, 404);
        if (!isStaff && reqData.requester_id !== user.id) {
            return jsonRes({ success: false, error: 'Bạn không có quyền hủy yêu cầu này.' }, 403);
        }
        if (reqData.status !== 'pending') {
            return jsonRes({ success: false, error: 'Chỉ có thể hủy yêu cầu đang chờ duyệt.' }, 400);
        }
        if (!isStaff && reqData.license_plate === 'SUPPORT_TICKET' && reqData.new_data?.claimed_by_id) {
            return jsonRes({ success: false, error: 'Yêu cầu này đã được Ban Quản trị tiếp nhận và đang xử lý, không thể hủy.' }, 400);
        }

        // Atomic status (+ requester_id for non-staff) predicate prevents TOCTOU deletion of already-processed requests
        let delQuery = supabaseAdmin
            .from('edit_requests')
            .delete()
            .eq('id', requestId)
            .eq('status', 'pending');
        if (!isStaff) delQuery = delQuery.eq('requester_id', user.id);

        const { data: deleted, error: delErr } = await delQuery.select('id');
        if (delErr) throw delErr;
        if (!deleted || deleted.length === 0) {
            return jsonRes({ success: false, error: 'Yêu cầu đã được xử lý trước đó.' }, 409);
        }

        return jsonRes({ success: true, message: 'Đã hủy yêu cầu thành công.' }, 200);
    } catch (err) {
        console.error('[API cancel-request Error]:', err);
        return jsonRes({ success: false, error: 'Lỗi hệ thống máy chủ.' }, 500);
    }
}
