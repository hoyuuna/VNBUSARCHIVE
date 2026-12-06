import { createClient } from '@supabase/supabase-js';
import {
    validateOriginAndReferer,
    getBearerToken,
    isBannedProfile,
    parsePositiveSafeInt,
    hasValidImageMagic,
    extractCdnFileName,
    jsonRes,
    INTERNAL_SB_OPTS
} from '../../../src/api-security.js';

export async function onRequest(context) {
    const { request, env } = context;
    if (request.method !== 'POST') return jsonRes({ success: false, error: 'Method Not Allowed' }, 405);
    if (!validateOriginAndReferer(request)) return jsonRes({ success: false, error: 'Forbidden' }, 403);

    try {
        const token = getBearerToken(request);
        if (!token) return jsonRes({ success: false, error: 'Chưa xác thực. Thiếu Token đăng nhập.' }, 401);

        if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY || !env.CF_IMGBED_TOKEN) {
            return jsonRes({ success: false, error: 'Lỗi cấu hình máy chủ.' }, 500);
        }

        const sbAdmin = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, INTERNAL_SB_OPTS);
        const { data: { user }, error: authErr } = await sbAdmin.auth.getUser(token);
        if (authErr || !user) return jsonRes({ success: false, error: 'Phiên đăng nhập không hợp lệ.' }, 401);

        const { data: profile } = await sbAdmin
            .from('profiles')
            .select('role, ban_status')
            .eq('id', user.id)
            .maybeSingle();

        if (!profile || isBannedProfile(profile) || !['admin', 'manager'].includes(profile.role)) {
            return jsonRes({ success: false, error: 'Forbidden: Yêu cầu quyền Admin hoặc Manager.' }, 403);
        }

        const formData = await request.formData();
        const photoId = parsePositiveSafeInt(formData.get('photoId'));
        const file = formData.get('file');

        if (!photoId || !file || typeof file === 'string' || file.size <= 0) {
            return jsonRes({ success: false, error: 'Dữ liệu không hợp lệ.' }, 400);
        }

        const MAX_SIZE = 20 * 1024 * 1024;
        if (file.size > MAX_SIZE) {
            return jsonRes({ success: false, error: 'File quá lớn (tối đa 20MB).' }, 400);
        }
        if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
            return jsonRes({ success: false, error: 'Chỉ hỗ trợ JPG, PNG, WEBP.' }, 400);
        }

        const headBytes = new Uint8Array(await file.slice(0, 32).arrayBuffer());
        if (!hasValidImageMagic(headBytes)) {
            return jsonRes({ success: false, error: 'Nội dung file không phải định dạng ảnh hợp lệ.' }, 400);
        }

        let ext = 'jpg';
        if (file.type === 'image/png') ext = 'png';
        if (file.type === 'image/webp') ext = 'webp';

        const { data: photoData, error: photoErr } = await sbAdmin
            .from('photos')
            .select('url, license_plate, uploader_id, status')
            .eq('id', photoId)
            .maybeSingle();

        if (photoErr || !photoData) {
            return jsonRes({ success: false, error: 'Không tìm thấy ảnh cũ.' }, 404);
        }

        if (profile.role !== 'manager' && photoData.uploader_id === user.id) {
            return jsonRes({ success: false, error: 'Bạn không thể tự thay thế ảnh của chính mình.' }, 403);
        }

        const oldUrl = photoData.url;
        const randomValues = crypto.getRandomValues(new Uint8Array(6));
        const safeHash = Array.from(randomValues).map(b => b.toString(16).padStart(2, '0')).join('');
        const fileName = `edited_${Date.now()}_${safeHash}.${ext}`;

        const newFormData = new FormData();
        newFormData.append('file', file, fileName);

        const cdnRes = await fetch('https://cdn.vnbusarchive.io.vn/upload', {
            method: 'POST',
            headers: { 'Authorization': `Bearer ${env.CF_IMGBED_TOKEN}` },
            body: newFormData
        });
        if (!cdnRes.ok) {
            console.error('[CDN UPLOAD ERROR]: HTTP', cdnRes.status);
            return jsonRes({ success: false, error: 'Không thể tải ảnh mới lên máy chủ lưu trữ.' }, 502);
        }
        const uploadResult = await cdnRes.json().catch(() => null);
        if (!uploadResult || !uploadResult[0] || !uploadResult[0].src) {
            console.error('[CDN UPLOAD ERROR]: invalid payload');
            return jsonRes({ success: false, error: 'Phản hồi từ máy chủ lưu trữ không hợp lệ.' }, 502);
        }

        const rawSrc = String(uploadResult[0].src);
        const finalUrl = rawSrc.startsWith('/') ? `https://cdn.vnbusarchive.io.vn${rawSrc}` : rawSrc;

        const { error: updateErr } = await sbAdmin.from('photos').update({ url: finalUrl }).eq('id', photoId);
        if (updateErr) {
            // Roll back newly uploaded CDN file to avoid orphans
            const newName = extractCdnFileName(finalUrl);
            if (newName) {
                await fetch(`https://cdn.vnbusarchive.io.vn/api/manage/delete/${encodeURIComponent(newName)}`, {
                    method: 'DELETE',
                    headers: { 'Authorization': `Bearer ${env.CF_IMGBED_TOKEN}` }
                }).catch(() => {});
            }
            console.error('[Replace Image DB Error]:', updateErr);
            return jsonRes({ success: false, error: 'Không thể cập nhật ảnh trong cơ sở dữ liệu.' }, 500);
        }

        const oldFileName = extractCdnFileName(oldUrl);
        if (oldFileName && oldUrl !== finalUrl) {
            await fetch(`https://cdn.vnbusarchive.io.vn/api/manage/delete/${encodeURIComponent(oldFileName)}`, {
                method: 'DELETE',
                headers: { 'Authorization': `Bearer ${env.CF_IMGBED_TOKEN}` }
            }).catch(() => {});
        }

        await sbAdmin.from('admin_audit_logs').insert({
            admin_id: user.id,
            action_type: 'edit_photo_image',
            target_id: String(photoId),
            details: JSON.stringify({ plate: photoData.license_plate, newUrl: finalUrl })
        });

        return jsonRes({ success: true, url: finalUrl }, 200);
    } catch (error) {
        console.error('[Replace Image Fatal Error]:', error);
        return jsonRes({ success: false, error: 'Đã xảy ra lỗi hệ thống máy chủ.' }, 500);
    }
}
