import { createClient } from '@supabase/supabase-js';
import {
    validateOriginAndReferer,
    getBearerToken,
    isBannedProfile,
    parsePositiveSafeInt,
    jsonRes,
    INTERNAL_SB_OPTS
} from '../../src/api-security.js';

const ALLOWED_STATUSES = new Set(['pending', 'pending_quality', 'pending_info', 'approved', 'denied']);
const PUBLIC_PHOTO_FIELDS = 'id, license_plate, url, uploader_id, status, views, location, note, created_at, camera_model, exif_params, taken_at, route_no, operator, type, audit_date, borrowed_route, is_documentary, profiles(id, username, avatar_url, role, subroles, reputation_score, created_at), vehicles(model)';
const OWNER_PHOTO_FIELDS = `${PUBLIC_PHOTO_FIELDS}, denial_reason, review_progress`;
const STAFF_PHOTO_FIELDS = '*, profiles(id, username, avatar_url, role, subroles, ban_status, reputation_score, created_at), vehicles(model), photo_reviews(action, reason, admin_id)';

export async function onRequest(context) {
    const { request, env } = context;
    if (request.method !== 'GET') return jsonRes({ success: false, error: 'Method Not Allowed' }, 405);
    if (!validateOriginAndReferer(request)) return jsonRes({ success: false, error: 'Forbidden' }, 403);

    try {
        const url = new URL(request.url);
        const rawId = url.searchParams.get('id');
        const status = url.searchParams.get('status');

        const token = getBearerToken(request);
        if (!token) return jsonRes({ success: false, error: 'Chưa xác thực.' }, 401);

        if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) {
            return jsonRes({ success: false, error: 'Lỗi cấu hình máy chủ.' }, 500);
        }

        const supabaseAdmin = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, INTERNAL_SB_OPTS);
        const { data: { user }, error: authErr } = await supabaseAdmin.auth.getUser(token);
        if (authErr || !user) return jsonRes({ success: false, error: 'Token không hợp lệ.' }, 401);

        const { data: profile } = await supabaseAdmin
            .from('profiles')
            .select('role, ban_status')
            .eq('id', user.id)
            .maybeSingle();

        if (isBannedProfile(profile)) {
            return jsonRes({ success: false, error: 'Tài khoản của bạn đã bị cấm.' }, 403);
        }

        const isManagerOrAdmin = Boolean(profile && (profile.role === 'admin' || profile.role === 'manager'));

        if (rawId !== null) {
            const id = parsePositiveSafeInt(rawId);
            if (!id) return jsonRes({ success: false, error: 'ID ảnh không hợp lệ.' }, 400);

            let query = supabaseAdmin
                .from('photos')
                .select(isManagerOrAdmin ? STAFF_PHOTO_FIELDS : `${OWNER_PHOTO_FIELDS}, profiles(id, username, avatar_url, role, subroles, ban_status, reputation_score, created_at)`)
                .eq('id', id);

            if (!isManagerOrAdmin) {
                query = query.or(`status.eq.approved,uploader_id.eq.${user.id}`);
            }

            const { data: photo, error: dbErr } = await query.maybeSingle();
            if (dbErr) throw dbErr;

            if (photo && !isManagerOrAdmin) {
                if (isBannedProfile(photo.profiles)) {
                    return jsonRes({ success: false, error: 'Photo not found' }, 404);
                }
                // Strip internal moderation fields & uploader ban_status from non-staff responses
                if (photo.profiles) delete photo.profiles.ban_status;
                if (photo.uploader_id !== user.id) {
                    delete photo.denial_reason;
                    delete photo.review_progress;
                }
            }

            return jsonRes({ success: true, data: photo }, 200);
        }

        if (status) {
            if (!isManagerOrAdmin) return jsonRes({ success: false, error: 'Forbidden' }, 403);
            if (!ALLOWED_STATUSES.has(status)) return jsonRes({ success: false, error: 'Trạng thái không hợp lệ.' }, 400);

            const { data: photos, error: dbErr } = await supabaseAdmin
                .from('photos')
                .select('*, profiles(username, role, reputation_score), vehicles(model), photo_reviews(action, reason, admin_id)')
                .eq('status', status)
                .order('created_at', { ascending: false })
                .limit(500);

            if (dbErr) throw dbErr;
            return jsonRes({ success: true, data: photos || [] }, 200);
        }

        return jsonRes({ success: false, error: 'Missing parameters' }, 400);
    } catch (e) {
        console.error('[API /api/photo Error]:', e);
        return jsonRes({ success: false, error: 'Đã xảy ra lỗi hệ thống máy chủ.' }, 500);
    }
}
