import { createClient } from '@supabase/supabase-js';
import {
    validateOriginAndReferer,
    getBearerToken,
    isBannedProfile,
    parsePositiveSafeInt,
    extractCdnFileName,
    jsonRes,
    INTERNAL_SB_OPTS
} from '../../src/api-security.js';

export async function onRequest(context) {
    const { request, env } = context;
    if (request.method !== 'POST') return jsonRes({ success: false, error: 'Method Not Allowed' }, 405);
    if (!validateOriginAndReferer(request)) return jsonRes({ success: false, error: 'Forbidden' }, 403);

    try {
        const token = getBearerToken(request);
        if (!token) return jsonRes({ success: false, error: 'Chưa xác thực.' }, 401);

        if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) {
            return jsonRes({ success: false, error: 'Lỗi cấu hình máy chủ.' }, 500);
        }

        const supabaseAdmin = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, INTERNAL_SB_OPTS);
        const { data: { user }, error: authError } = await supabaseAdmin.auth.getUser(token);
        if (authError || !user) {
            return jsonRes({ success: false, error: 'Token không hợp lệ.' }, 401);
        }

        const body = await request.json().catch(() => null);
        if (!body || (!body.imageUrl && !body.photoId)) {
            return jsonRes({ success: false, error: 'Thiếu URL hoặc ID ảnh.' }, 400);
        }

        const rawImageUrl = typeof body.imageUrl === 'string' ? body.imageUrl.trim() : '';
        const hasPhotoId = body.photoId !== undefined && body.photoId !== null && body.photoId !== '';
        const photoId = hasPhotoId ? parsePositiveSafeInt(body.photoId) : null;
        if (hasPhotoId && !photoId) {
            return jsonRes({ success: false, error: 'ID ảnh không hợp lệ.' }, 400);
        }

        const { data: profile } = await supabaseAdmin
            .from('profiles')
            .select('role, ban_status, avatar_url')
            .eq('id', user.id)
            .maybeSingle();

        if (isBannedProfile(profile)) {
            return jsonRes({ success: false, error: 'Tài khoản của bạn đã bị cấm.' }, 403);
        }

        const isManager = profile && profile.role === 'manager';

        // Always resolve the canonical target URL strictly from authorized DB records (prevents mismatched photoId+imageUrl IDOR)
        let targetUrl = null;
        let authorizedPhotoId = null;

        if (photoId) {
            const { data: photoRow } = await supabaseAdmin
                .from('photos')
                .select('id, url, uploader_id, status')
                .eq('id', photoId)
                .maybeSingle();

            if (!photoRow) {
                return jsonRes({ success: false, error: 'Không tìm thấy ảnh.' }, 404);
            }

            if (!isManager) {
                // Fail closed: preserved photos of deleted users (uploader_id === null) and other users' photos are denied
                if (!photoRow.uploader_id || photoRow.uploader_id !== user.id) {
                    return jsonRes({ success: false, error: 'Bạn không có quyền xóa ảnh này.' }, 403);
                }
                const st = String(photoRow.status || '');
                if (!st.startsWith('pending') && st !== 'denied') {
                    return jsonRes({ success: false, error: 'Chỉ có thể xóa ảnh đang chờ duyệt hoặc đã bị từ chối.' }, 403);
                }
            }

            targetUrl = photoRow.url || '';
            authorizedPhotoId = photoRow.id;
        } else if (rawImageUrl) {
            const { data: photoRow } = await supabaseAdmin
                .from('photos')
                .select('id, url, uploader_id, status')
                .eq('url', rawImageUrl)
                .maybeSingle();

            if (photoRow) {
                if (!isManager) {
                    if (!photoRow.uploader_id || photoRow.uploader_id !== user.id) {
                        return jsonRes({ success: false, error: 'Bạn không có quyền xóa ảnh này.' }, 403);
                    }
                    const st = String(photoRow.status || '');
                    if (!st.startsWith('pending') && st !== 'denied') {
                        return jsonRes({ success: false, error: 'Chỉ có thể xóa ảnh đang chờ duyệt hoặc đã bị từ chối.' }, 403);
                    }
                }
                targetUrl = photoRow.url;
            } else if (profile?.avatar_url && profile.avatar_url === rawImageUrl) {
                targetUrl = profile.avatar_url;
            } else if (isManager) {
                targetUrl = rawImageUrl;
            } else {
                return jsonRes({ success: false, error: 'File không hợp lệ hoặc bạn không có quyền xóa file này.' }, 403);
            }
        }

        if (targetUrl && !targetUrl.startsWith('sandbox:') && !targetUrl.startsWith('data:')) {
            const fileName = extractCdnFileName(targetUrl);
            if (fileName && env.CF_IMGBED_TOKEN) {
                try {
                    const deleteUrl = `https://cdn.vnbusarchive.io.vn/api/manage/delete/${encodeURIComponent(fileName)}`;
                    const deleteResponse = await fetch(deleteUrl, {
                        method: 'DELETE',
                        headers: { 'Authorization': `Bearer ${env.CF_IMGBED_TOKEN}` }
                    });
                    if (!deleteResponse.ok) {
                        console.warn(`[WARN] CF ImgBed delete returned ${deleteResponse.status}`);
                    }
                } catch (cdnErr) {
                    console.warn('[WARN] CF ImgBed delete network error:', cdnErr.message);
                }
            }
        }

        // PostgrestBuilder is PromiseLike (no .catch method) -> use try/catch instead of .catch()
        if (authorizedPhotoId) {
            try {
                const { error: delErr } = await supabaseAdmin.from('photos').delete().eq('id', authorizedPhotoId);
                if (delErr) console.warn('[WARN] Failed deleting photo DB row:', delErr.message);
            } catch (e) {
                console.warn('[WARN] Exception deleting photo DB row:', e.message);
            }
        }

        return jsonRes({ success: true }, 200);
    } catch (error) {
        console.error('[Delete Image Error]:', error);
        return jsonRes({ success: false, error: 'Lỗi hệ thống máy chủ.' }, 500);
    }
}
