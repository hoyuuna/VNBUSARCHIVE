import { createClient } from '@supabase/supabase-js';
import {
    validateOriginAndReferer,
    getBearerToken,
    isBannedProfile,
    jsonRes,
    INTERNAL_SB_OPTS
} from '../../src/api-security.js';

const GH_USERNAME_RE = /^[a-z0-9](?:[a-z0-9-]{0,37}[a-z0-9])?$/i;

export async function onRequest(context) {
    const { request, env } = context;

    if (request.method !== 'POST') return jsonRes({ error: 'Method Not Allowed' }, 405);
    if (!validateOriginAndReferer(request)) return jsonRes({ error: 'Forbidden' }, 403);

    const token = getBearerToken(request);
    if (!token) return jsonRes({ error: 'Unauthorized' }, 401);

    if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) {
        return jsonRes({ error: 'Lỗi cấu hình máy chủ.' }, 500);
    }

    const supabase = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, INTERNAL_SB_OPTS);

    try {
        const { data: { user }, error: authError } = await supabase.auth.getUser(token);
        if (authError || !user) return jsonRes({ error: 'Invalid token' }, 401);

        const { data: profile } = await supabase
            .from('profiles')
            .select('subroles, ban_status')
            .eq('id', user.id)
            .maybeSingle();

        if (isBannedProfile(profile)) {
            return jsonRes({ error: 'Tài khoản của bạn đã bị cấm.' }, 403);
        }

        const body = await request.json().catch(() => null);
        if (!body || typeof body !== 'object') return jsonRes({ error: 'Invalid JSON body' }, 400);

        const githubIdentity = user.identities?.find(id => id.provider === 'github');
        const rawGhUsername = githubIdentity?.identity_data?.preferred_username || githubIdentity?.identity_data?.user_name || '';
        const githubUsername = GH_USERNAME_RE.test(String(rawGhUsername)) ? String(rawGhUsername) : null;
        const currentSubroles = Array.isArray(profile?.subroles) ? [...profile.subroles] : [];

        if (body.action === 'status') {
            if (!githubIdentity) return jsonRes({ linked: false, githubUsername: null, isDev: false }, 200);
            return jsonRes({ linked: true, githubUsername, isDev: currentSubroles.includes('dev') }, 200);
        }

        if (body.action === 'claim') {
            if (!githubIdentity) return jsonRes({ error: 'Bạn chưa liên kết tài khoản GitHub.' }, 400);
            if (!githubUsername) return jsonRes({ error: 'Không lấy được username GitHub hợp lệ. Vui lòng liên kết lại.' }, 400);
            if (currentSubroles.includes('dev')) return jsonRes({ error: 'Bạn đã có danh hiệu này rồi!' }, 400);

            const q = `repo:hoyuuna/VNBUSARCHIVE is:pr is:merged author:${githubUsername}`;
            const ghHeaders = { 'User-Agent': 'VNBUSARCHIVE-Worker', 'Accept': 'application/vnd.github+json' };
            if (env.GITHUB_TOKEN) ghHeaders['Authorization'] = `Bearer ${env.GITHUB_TOKEN}`;

            const ghRes = await fetch(`https://api.github.com/search/issues?q=${encodeURIComponent(q)}`, { headers: ghHeaders });
            if (!ghRes.ok) {
                return jsonRes({ error: 'Lỗi khi kết nối với GitHub API. Vui lòng thử lại sau.' }, 502);
            }
            const ghData = await ghRes.json();

            if (Number(ghData?.total_count) > 0) {
                currentSubroles.push('dev');
                const { error: upErr } = await supabase.from('profiles').update({ subroles: currentSubroles }).eq('id', user.id);
                if (upErr) throw upErr;
                return jsonRes({ success: true, message: 'Chúc mừng! Bạn đã nhận được danh hiệu Code Contributor!' }, 200);
            }
            return jsonRes({ error: 'Không tìm thấy Pull Request nào đã được merge của bạn trên repository dự án.' }, 400);
        }

        return jsonRes({ error: 'Invalid action' }, 400);
    } catch (err) {
        console.error('[API /api/github Error]:', err);
        return jsonRes({ error: 'Đã xảy ra lỗi hệ thống máy chủ.' }, 500);
    }
}
