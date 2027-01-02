import { createClient } from '@supabase/supabase-js';
import { reportServerError } from '../../src/error-tracker.js';
import {
    validateOriginAndReferer,
    getBearerToken,
    getClientIp,
    isBannedProfile,
    getBanScope,
    hasValidImageMagic,
    extractCdnFileName,
    verifyTurnstileToken,
    jsonRes,
    INTERNAL_SB_OPTS
} from '../../src/api-security.js';

const sanitizeString = (str, maxLen = 500) => {
    if (typeof str !== 'string') return '';
    return str
        .normalize('NFC')
        .replace(/\u0000/g, '')
        .trim()
        .slice(0, maxLen);
};

const ALLOWED_EXT = new Set(['jpg', 'jpeg', 'png', 'webp', 'gif', 'heic', 'heif', 'raw', 'cr2', 'cr3', 'nef', 'arw', 'dng', 'orf', 'raf', 'rw2']);
const ALLOWED_MIME = new Set([
    'image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/heic', 'image/heif',
    'image/tiff', 'image/x-adobe-dng', 'image/x-canon-cr2', 'image/x-canon-cr3',
    'image/x-nikon-nef', 'image/x-sony-arw', 'image/x-raw', 'image/x-olympus-orf',
    'image/x-fuji-raf', 'image/x-panasonic-rw2'
]);
const RAW_EXT = new Set(['raw', 'cr2', 'cr3', 'nef', 'arw', 'dng', 'orf', 'raf', 'rw2', 'heic', 'heif']);
const MAX_SIZE = 20 * 1024 * 1024;

async function deleteCdnFile(fileUrl, token) {
    const fname = extractCdnFileName(fileUrl);
    if (!fname || !token) return;
    await fetch(`https://cdn.vnbusarchive.io.vn/api/manage/delete/${encodeURIComponent(fname)}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
    }).catch(() => {});
}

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
        if (!user.email_confirmed_at) {
            return jsonRes({ success: false, error: 'Tài khoản chưa xác minh email. Vui lòng xác minh email trước khi tải ảnh lên.' }, 403);
        }
        const userId = user.id;

        const { data: profile } = await sbAdmin
            .from('profiles')
            .select('role, ban_status, reputation_score, avatar_url')
            .eq('id', userId)
            .maybeSingle();

        if (isBannedProfile(profile)) {
            return jsonRes({ success: false, error: 'Tài khoản của bạn đã bị cấm. Không thể tải ảnh lên.' }, 403);
        }
        const isStaff = Boolean(profile && (profile.role === 'admin' || profile.role === 'manager'));

        const formData = await request.formData();
        const isAvatar = formData.get('isAvatar') === 'true';
        const captchaToken = formData.get('captchaToken');

        if (!isAvatar) {
            const uploadBan = getBanScope(profile, 'upload');
            if (uploadBan) {
                const reasonSuffix = uploadBan.reason ? ` Lý do: ${uploadBan.reason}` : '';
                return jsonRes({ success: false, error: `Tài khoản của bạn đang bị cấm đăng ảnh.${reasonSuffix}` }, 403);
            }
        }

        // Verify Turnstile CAPTCHA if secret configured & token provided (mandatory for avatars)
        const hasCaptchaSecret = Boolean(env.CAPTCHA_SECRET || env.TURNSTILE_SECRET_KEY);
        if (hasCaptchaSecret && (captchaToken || isAvatar)) {
            const cap = await verifyTurnstileToken(String(captchaToken || ''), env, getClientIp(request));
            if (!cap.ok) {
                return jsonRes({ success: false, error: 'Xác minh Captcha không hợp lệ hoặc đã hết hạn.' }, 400);
            }
        }

        const rawExt = String(formData.get('fileExtension') || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '');
        const fileExtension = ALLOWED_EXT.has(rawExt) ? rawExt : 'jpg';
        const file = formData.get('file');

        if (!file || typeof file === 'string' || file.size <= 0) {
            return jsonRes({ success: false, error: 'Ảnh tải lên bị rỗng. Vui lòng thử lại.' }, 400);
        }
        if (file.size > MAX_SIZE) {
            return jsonRes({ success: false, error: 'File quá lớn (tối đa 20MB).' }, 400);
        }

        // Browsers often send empty or application/octet-stream MIME for camera RAW/HEIC files,
        // so only accept that combination when extension is RAW/HEIC AND binary magic bytes pass!
        const mimeOk = ALLOWED_MIME.has(file.type) ||
            ((file.type === '' || file.type === 'application/octet-stream') && RAW_EXT.has(fileExtension));
        if (!mimeOk) {
            return jsonRes({ success: false, error: 'Loại file không hợp lệ (chỉ chấp nhận ảnh và file RAW).' }, 400);
        }

        const headBytes = new Uint8Array(await file.slice(0, 32).arrayBuffer());
        if (!hasValidImageMagic(headBytes)) {
            return jsonRes({ success: false, error: 'Nội dung file không phải định dạng ảnh hợp lệ (SVG/HTML/file thực thi bị chặn).' }, 400);
        }

        const rawPlate = sanitizeString(formData.get('meta_plate'), 30);
        const cleanPlate = rawPlate.replace(/[^A-Z0-9-]/gi, '').toUpperCase();
        const metadata = {
            plate: cleanPlate,
            operator: sanitizeString(formData.get('meta_operator'), 150),
            type: ['bus', 'coach'].includes(String(formData.get('meta_type'))) ? String(formData.get('meta_type')) : 'bus',
            route: sanitizeString(formData.get('meta_route'), 150),
            model: sanitizeString(formData.get('meta_model'), 150),
            location: sanitizeString(formData.get('meta_location'), 200),
            note: sanitizeString(formData.get('meta_note'), 2000),
            mod_note: sanitizeString(formData.get('meta_mod_note'), 500),
            is_documentary: formData.get('meta_is_documentary') === 'true',
            taken_at: sanitizeString(formData.get('meta_taken_at'), 64) || null,
            camera_model: sanitizeString(formData.get('meta_camera_model'), 120),
            exif_params: sanitizeString(formData.get('meta_exif_params'), 200),
            suspected_exif_fraud: formData.get('meta_suspected_exif_fraud') === 'true'
        };

        if (!isAvatar) {
            if (!cleanPlate) {
                return jsonRes({ success: false, error: 'Thiếu biển kiểm soát hợp lệ.' }, 400);
            }
            if (metadata.taken_at && Number.isNaN(new Date(metadata.taken_at).getTime())) {
                return jsonRes({ success: false, error: 'Ngày chụp ảnh không hợp lệ.' }, 400);
            }

            // Pre-check maintenance + daily quota BEFORE uploading 20MB to CDN (prevents orphan CDN spam)
            if (!isStaff) {
                const { data: settings } = await sbAdmin
                    .from('system_settings')
                    .select('id, is_active')
                    .in('id', ['global', 'upload']);
                const globalOff = (settings || []).some(s => s.id === 'global' && s.is_active === false);
                const uploadOff = (settings || []).some(s => s.id === 'upload' && s.is_active === false);
                if (globalOff) return jsonRes({ success: false, error: 'Hệ thống đang bảo trì tổng toàn diện.' }, 503);
                if (uploadOff) return jsonRes({ success: false, error: 'Chức năng đăng ảnh hiện đang tạm đóng để bảo trì.' }, 503);

                const [quotaRes, last7Res] = await Promise.all([
                    sbAdmin.rpc('get_quota_by_reputation', { score: profile?.reputation_score ?? 100 }),
                    sbAdmin.rpc('get_last_7am_vn')
                ]);
                const dailyLimit = Number(quotaRes.data);
                const last7am = last7Res.data;
                if (Number.isFinite(dailyLimit) && last7am) {
                    const { count: todayCount } = await sbAdmin
                        .from('photos')
                        .select('id', { count: 'exact', head: true })
                        .eq('uploader_id', userId)
                        .gte('created_at', last7am);
                    if ((todayCount || 0) >= dailyLimit) {
                        return jsonRes({
                            success: false,
                            error: `Bạn đã dùng hết ${dailyLimit} lượt upload của hôm nay. Vui lòng quay lại sau 7h sáng mai.`
                        }, 429);
                    }
                }
            }

            const now = new Date();
            const year = now.getUTCFullYear();
            const month = now.getUTCMonth();
            const startOfMonth = new Date(Date.UTC(year, month, 1, 0, 0, 0)).toISOString();
            const startOfNextMonth = new Date(Date.UTC(year, month + 1, 1, 0, 0, 0)).toISOString();

            const { data: monthPhotos, error: monthErr } = await sbAdmin
                .from('photos')
                .select('id, taken_at, location')
                .eq('uploader_id', userId)
                .eq('license_plate', cleanPlate)
                .neq('status', 'denied')
                .gte('created_at', startOfMonth)
                .lt('created_at', startOfNextMonth);

            if (!isStaff && !monthErr && monthPhotos && monthPhotos.length >= 3) {
                return jsonRes({
                    success: false,
                    error: `Bạn đã đạt giới hạn tối đa 3 ảnh/tháng cho xe ${cleanPlate} trong tháng ${month + 1}/${year}.`
                }, 400);
            }

            const isInterior = metadata.location === 'Chụp trong xe';
            if (isInterior && !metadata.is_documentary) {
                const [totalRes, interiorRes] = await Promise.all([
                    sbAdmin.from('photos').select('id', { count: 'exact', head: true }).eq('license_plate', cleanPlate).eq('status', 'approved'),
                    sbAdmin.from('photos').select('id', { count: 'exact', head: true }).eq('license_plate', cleanPlate).eq('status', 'approved').eq('location', 'Chụp trong xe')
                ]);
                const totalApproved = totalRes.count || 0;
                const approvedInterior = interiorRes.count || 0;
                const maxAllowed = Math.floor(totalApproved / 10);
                if (totalApproved < 10 || approvedInterior >= maxAllowed) {
                    return jsonRes({
                        success: false,
                        error: `Không thể đăng ảnh nội thất: Xe này hiện có ${totalApproved} ảnh đã duyệt (${approvedInterior} ảnh nội thất).`
                    }, 400);
                }
            }

            if (metadata.taken_at && monthPhotos && monthPhotos.length > 0) {
                const targetDay = metadata.taken_at.split('T')[0];
                const isDuplicateDate = monthPhotos.some(p => {
                    if (!p.taken_at) return false;
                    return p.taken_at.split('T')[0] === targetDay && ((p.location || '').trim() === 'Chụp trong xe') === isInterior;
                });
                if (isDuplicateDate) {
                    return jsonRes({ success: false, error: 'Bạn không thể đăng 2 ảnh của cùng 1 xe được chụp cùng ngày.' }, 400);
                }
            }
        }

        const randomValues = crypto.getRandomValues(new Uint8Array(6));
        const safeHash = Array.from(randomValues).map(b => b.toString(16).padStart(2, '0')).join('');
        const fileName = `img_${Date.now()}_${safeHash}.${fileExtension}`;

        const newFormData = new FormData();
        newFormData.append('file', file, fileName);

        const cdnRes = await fetch('https://cdn.vnbusarchive.io.vn/upload', {
            method: 'POST',
            headers: { 'Authorization': `Bearer ${env.CF_IMGBED_TOKEN}` },
            body: newFormData
        });
        if (!cdnRes.ok) {
            console.error('[CDN UPLOAD ERROR]: HTTP', cdnRes.status);
            return jsonRes({ success: false, error: 'Không thể tải ảnh lên máy chủ lưu trữ.' }, 502);
        }
        const uploadResult = await cdnRes.json().catch(() => null);
        if (!uploadResult || !uploadResult[0] || !uploadResult[0].src) {
            console.error('[CDN UPLOAD ERROR]: invalid response');
            return jsonRes({ success: false, error: 'Phản hồi từ máy chủ lưu trữ không hợp lệ.' }, 502);
        }
        const rawSrc = String(uploadResult[0].src);
        const finalOptimizedUrl = rawSrc.startsWith('/') ? `https://cdn.vnbusarchive.io.vn${rawSrc}` : rawSrc;

        if (isAvatar) {
            // Only trust DB-stored profiles.avatar_url (never user-writable user_metadata.avatar_url)
            const oldAvatarUrl = profile?.avatar_url || null;
            const { error: profileErr } = await sbAdmin.from('profiles').update({ avatar_url: finalOptimizedUrl }).eq('id', userId);
            if (profileErr) {
                await deleteCdnFile(finalOptimizedUrl, env.CF_IMGBED_TOKEN);
                throw profileErr;
            }
            if (oldAvatarUrl && oldAvatarUrl !== finalOptimizedUrl) {
                await deleteCdnFile(oldAvatarUrl, env.CF_IMGBED_TOKEN);
            }
            return jsonRes({ success: true, url: finalOptimizedUrl }, 200);
        }

        const { error: vErr } = await sbAdmin
            .from('vehicles')
            .insert({ license_plate: cleanPlate, model: metadata.model });
        if (vErr && vErr.code !== '23505') {
            await deleteCdnFile(finalOptimizedUrl, env.CF_IMGBED_TOKEN);
            throw vErr;
        }

        // Skip quality review for old documentary photos (> 2 years) OR trusted uploaders (>= 450 reputation score)
        const TWO_YEARS_MS = 2 * 365 * 24 * 60 * 60 * 1000;
        const takenTimeMs = metadata.taken_at ? new Date(metadata.taken_at).getTime() : NaN;
        const isOldDocumentary = Boolean(metadata.is_documentary && !Number.isNaN(takenTimeMs) && (Date.now() - takenTimeMs) > TWO_YEARS_MS);
        const isTrustedReputation = Number(profile?.reputation_score ?? 100) >= 450;
        const canSkipQuality = isOldDocumentary || isTrustedReputation;

        const { error: dbError } = await sbAdmin
            .from('photos')
            .insert({
                url: finalOptimizedUrl,
                uploader_id: userId,
                license_plate: cleanPlate,
                location: metadata.location,
                note: metadata.note,
                status: canSkipQuality ? 'pending_info' : 'pending_quality',
                mod_note: metadata.mod_note || null,
                is_documentary: metadata.is_documentary,
                camera_model: metadata.camera_model,
                exif_params: metadata.exif_params,
                taken_at: metadata.taken_at,
                operator: metadata.operator,
                route_no: (metadata.type !== 'coach' && metadata.route && metadata.route.includes(' - ')) ? metadata.route.split(' - ')[0].trim() : metadata.route,
                borrowed_route: (metadata.type !== 'coach' && metadata.route && metadata.route.includes(' - ')) ? metadata.route : null,
                type: metadata.type,
                suspected_exif_fraud: metadata.suspected_exif_fraud
            });

        if (dbError) {
            await deleteCdnFile(finalOptimizedUrl, env.CF_IMGBED_TOKEN);
            console.error('[UPLOAD BACKEND ERROR - photos insert]:', dbError.message);
            // Surface user-friendly quota/maintenance trigger errors without leaking SQL internals
            const isBusinessErr = typeof dbError.message === 'string' &&
                (dbError.message.includes('bảo trì') || dbError.message.includes('lượt upload') || dbError.message.includes('nội thất') || dbError.message.includes('bị cấm'));
            return jsonRes({
                success: false,
                error: isBusinessErr ? dbError.message : 'Không thể lưu thông tin ảnh vào cơ sở dữ liệu.'
            }, isBusinessErr ? 400 : 500);
        }

        return jsonRes({ success: true, url: finalOptimizedUrl }, 200);
    } catch (error) {
        console.error('[UPLOAD BACKEND FATAL ERROR]:', error);
        if (context.waitUntil) context.waitUntil(reportServerError(env, request, error, { route: 'POST /api/upload' }));
        return jsonRes({ success: false, error: 'Đã xảy ra lỗi hệ thống máy chủ, vui lòng thử lại sau.' }, 500);
    }
}
