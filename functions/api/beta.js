import { createClient } from '@supabase/supabase-js';
import {
    validateOriginAndReferer,
    getBearerToken,
    isBannedProfile,
    jsonRes,
    INTERNAL_SB_OPTS
} from '../../src/api-security.js';

export async function onRequest(context) {
    const { request, env } = context;

    if (request.method === 'OPTIONS') {
        const origin = request.headers.get('origin') || '';
        const allowed = validateOriginAndReferer(request) ? origin : 'https://www.vnbusarchive.io.vn';
        return new Response(null, {
            status: 204,
            headers: {
                'Access-Control-Allow-Origin': allowed || 'https://www.vnbusarchive.io.vn',
                'Access-Control-Allow-Methods': 'POST, OPTIONS',
                'Access-Control-Allow-Headers': 'Content-Type, Authorization',
                'Vary': 'Origin'
            }
        });
    }

    if (request.method !== 'POST') {
        return jsonRes({ success: false, error: 'Method Not Allowed' }, 405);
    }

    if (!validateOriginAndReferer(request)) {
        return jsonRes({ success: false, error: 'Forbidden' }, 403);
    }

    try {
        const token = getBearerToken(request);
        if (!token) {
            return jsonRes({ success: false, error: 'Chưa xác thực.' }, 401);
        }

        if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) {
            return jsonRes({ success: false, error: 'Lỗi cấu hình hệ thống.' }, 500);
        }

        const body = await request.json().catch(() => null);
        if (!body || typeof body !== 'object') {
            return jsonRes({ success: false, error: 'Dữ liệu không hợp lệ.' }, 400);
        }

        const supabaseAdmin = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, INTERNAL_SB_OPTS);
        const { data: { user }, error: authError } = await supabaseAdmin.auth.getUser(token);
        if (authError || !user) {
            return jsonRes({ success: false, error: 'Xác thực thất bại, token không hợp lệ.' }, 401);
        }

        const { data: profile, error: profileErr } = await supabaseAdmin
            .from('profiles')
            .select('subroles, preferences, ban_status')
            .eq('id', user.id)
            .maybeSingle();

        if (profileErr || !profile) {
            return jsonRes({ success: false, error: 'Không tìm thấy hồ sơ người dùng.' }, 404);
        }

        if (isBannedProfile(profile)) {
            return jsonRes({ success: false, error: 'Tài khoản đã bị hạn chế truy cập.' }, 403);
        }

        const currentSubroles = Array.isArray(profile.subroles) ? profile.subroles : [];
        const isBetaMember = currentSubroles.includes('beta');

        if (!isBetaMember) {
            return jsonRes({ success: false, error: 'Tài khoản của bạn không thuộc chương trình thử nghiệm.' }, 403);
        }

        const currentPrefs = (profile.preferences && typeof profile.preferences === 'object')
            ? { ...profile.preferences }
            : {};

        if (body.action === 'leave') {
            // Only remove 'beta' from subroles; never add or touch any other subrole.
            const nextSubroles = currentSubroles.filter(r => r !== 'beta');
            delete currentPrefs.beta_paused_build;

            const { error: updateErr } = await supabaseAdmin
                .from('profiles')
                .update({ subroles: nextSubroles, preferences: currentPrefs })
                .eq('id', user.id);

            if (updateErr) throw updateErr;

            return jsonRes({ success: true, message: 'Bạn đã rời chương trình thử nghiệm.' }, 200);
        }

        if (body.action === 'set_channel') {
            const rawPaused = body.pausedBuild;
            let nextPausedBuild = null;

            if (rawPaused !== null && rawPaused !== undefined && rawPaused !== '') {
                const clean = String(rawPaused).trim();
                if (!/^[0-9a-zA-Z_-]{4,32}$/.test(clean)) {
                    return jsonRes({ success: false, error: 'Mã phiên bản không hợp lệ.' }, 400);
                }
                nextPausedBuild = clean;
            }

            if (nextPausedBuild) {
                currentPrefs.beta_paused_build = nextPausedBuild;
            } else {
                delete currentPrefs.beta_paused_build;
            }

            const { error: updateErr } = await supabaseAdmin
                .from('profiles')
                .update({ preferences: currentPrefs })
                .eq('id', user.id);

            if (updateErr) throw updateErr;

            return jsonRes({ success: true, pausedBuild: nextPausedBuild }, 200);
        }

        return jsonRes({ success: false, error: 'Hành động không hợp lệ.' }, 400);
    } catch (error) {
        console.error('[Beta API Error]:', error);
        return jsonRes({ success: false, error: 'Đã xảy ra lỗi hệ thống, vui lòng thử lại sau.' }, 500);
    }
}
