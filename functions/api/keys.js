import { createClient } from '@supabase/supabase-js';
import {
    validateOriginAndReferer,
    getBearerToken,
    isBannedProfile,
    UUID_RE,
    jsonRes,
    INTERNAL_SB_OPTS
} from '../../src/api-security.js';
import { reportServerError } from '../../src/error-tracker.js';

const MAX_ACTIVE_KEYS = 1;
const MAX_DAILY_CREATES = 5;
const DEFAULT_DAILY_LIMIT = 1000;

async function getUserTodayStats(sbAdmin, userId, today) {
    const { data: rows } = await sbAdmin
        .from('api_keys')
        .select('daily_used, usage_date, created_at')
        .eq('user_id', userId);
    let totalUsed = 0;
    let createdToday = 0;
    for (const r of (rows || [])) {
        if (String(r.usage_date || '').slice(0, 10) === today) {
            totalUsed += Number(r.daily_used || 0);
        }
        if (String(r.created_at || '').slice(0, 10) === today) {
            createdToday += 1;
        }
    }
    return { totalUsed, createdToday };
}

async function sha256Hex(str) {
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(str));
    return Array.from(new Uint8Array(digest)).map(b => b.toString(16).padStart(2, '0')).join('');
}

function generateApiKey() {
    const bytes = new Uint8Array(24);
    crypto.getRandomValues(bytes);
    const hex = Array.from(bytes).map(b => b.toString(16).padStart(2, '0')).join('');
    return `vnba_live_${hex}`;
}

function todayUtcDate() {
    return new Date().toISOString().slice(0, 10);
}

export async function onRequest(context) {
    const { request, env } = context;

    if (!['GET', 'POST', 'DELETE'].includes(request.method)) {
        return jsonRes({ error: 'Method Not Allowed' }, 405);
    }
    if (!validateOriginAndReferer(request)) {
        return jsonRes({ error: 'Forbidden' }, 403);
    }
    if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) {
        return jsonRes({ error: 'Server misconfiguration' }, 500);
    }

    try {
        const token = getBearerToken(request);
        if (!token) {
            return jsonRes({ error: 'Vui lòng đăng nhập lại.' }, 401);
        }

        const sbAdmin = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, INTERNAL_SB_OPTS);
        const { data: { user }, error: authErr } = await sbAdmin.auth.getUser(token);
        if (authErr || !user) {
            return jsonRes({ error: 'Phiên đăng nhập không hợp lệ.' }, 401);
        }

        const { data: profile } = await sbAdmin
            .from('profiles')
            .select('role, ban_status')
            .eq('id', user.id)
            .maybeSingle();

        if (isBannedProfile(profile)) {
            return jsonRes({ error: 'Tài khoản của bạn đang bị cấm.' }, 403);
        }

        // GET: fetch current active API key metadata
        if (request.method === 'GET') {
            const { data: rows, error } = await sbAdmin
                .from('api_keys')
                .select('id, name, key_prefix, is_active, daily_limit, daily_used, usage_date, last_used_at, created_at')
                .eq('user_id', user.id)
                .eq('is_active', true)
                .order('created_at', { ascending: false })
                .limit(MAX_ACTIVE_KEYS);

            if (error) {
                console.error('[api/keys GET error]:', error.message);
                return jsonRes({ error: 'Không thể tải danh sách API Key.' }, 500);
            }

            const today = todayUtcDate();
            const { totalUsed } = await getUserTodayStats(sbAdmin, user.id, today);
            const items = (rows || []).map((r) => ({
                ...r,
                daily_used: totalUsed
            }));

            return jsonRes({
                email_verified: Boolean(user.email_confirmed_at),
                max_keys: MAX_ACTIVE_KEYS,
                rate_limit_minute: 30,
                rate_limit_day: DEFAULT_DAILY_LIMIT,
                daily_used: totalUsed,
                keys: items
            }, 200);
        }

        // POST: create a new API key (max 1 active key per verified user)
        if (request.method === 'POST') {
            if (!user.email_confirmed_at) {
                return jsonRes({ error: 'Vui lòng xác minh địa chỉ email trước khi tạo API Key.' }, 403);
            }

            const body = await request.json().catch(() => ({}));
            const rawName = typeof body?.name === 'string' ? body.name.trim() : '';
            const cleanName = (rawName || 'API Key').replace(/[\u0000-\u001F<>]/g, '').slice(0, 50) || 'API Key';

            const { data: existing, error: existErr } = await sbAdmin
                .from('api_keys')
                .select('id')
                .eq('user_id', user.id)
                .eq('is_active', true);

            if (existErr) {
                console.error('[api/keys POST check error]:', existErr.message);
                return jsonRes({ error: 'Không thể kiểm tra API Key hiện tại.' }, 500);
            }

            if (existing && existing.length >= MAX_ACTIVE_KEYS) {
                return jsonRes({ error: 'Mỗi tài khoản chỉ được tạo tối đa 1 API Key. Vui lòng thu hồi key cũ trước khi tạo mới.' }, 409);
            }

            const today = todayUtcDate();
            const { createdToday } = await getUserTodayStats(sbAdmin, user.id, today);
            if (createdToday >= MAX_DAILY_CREATES) {
                return jsonRes({ error: `Bạn đã tạo tối đa ${MAX_DAILY_CREATES} khóa trong ngày hôm nay. Vui lòng thử lại vào ngày mai.` }, 429);
            }

            const rawKey = generateApiKey();
            const keyHash = await sha256Hex(rawKey);
            const keyPrefix = rawKey.slice(0, 16);

            const { data: created, error: insErr } = await sbAdmin
                .from('api_keys')
                .insert({
                    user_id: user.id,
                    name: cleanName,
                    key_prefix: keyPrefix,
                    key_hash: keyHash,
                    is_active: true,
                    daily_limit: DEFAULT_DAILY_LIMIT,
                    daily_used: 0,
                    usage_date: today
                })
                .select('id, name, key_prefix, is_active, daily_limit, daily_used, usage_date, last_used_at, created_at')
                .single();

            if (insErr) {
                console.error('[api/keys POST insert error]:', insErr.message);
                return jsonRes({ error: 'Không thể tạo API Key lúc này.' }, 500);
            }

            return jsonRes({
                success: true,
                key: rawKey,
                item: created
            }, 201);
        }

        // DELETE: revoke an existing API key owned by the user
        if (request.method === 'DELETE') {
            const url = new URL(request.url);
            let keyId = url.searchParams.get('id') || '';
            if (!keyId) {
                const body = await request.json().catch(() => null);
                if (body && typeof body.id === 'string') keyId = body.id.trim();
            }
            if (!keyId || !UUID_RE.test(keyId)) {
                return jsonRes({ error: 'Mã API Key không hợp lệ.' }, 400);
            }

            // Soft-revoke only: preserves today's daily_used so revoking & recreating NEVER resets quota
            const { error: delErr } = await sbAdmin
                .from('api_keys')
                .update({ is_active: false })
                .eq('id', keyId)
                .eq('user_id', user.id);

            if (delErr) {
                console.error('[api/keys DELETE error]:', delErr.message);
                return jsonRes({ error: 'Không thể thu hồi API Key.' }, 500);
            }

            return jsonRes({ success: true }, 200);
        }
    } catch (err) {
        console.error('[api/keys FATAL]:', err);
        if (context.waitUntil) context.waitUntil(reportServerError(env, request, err, { route: `${request.method} /api/keys` }));
        return jsonRes({ error: 'Lỗi hệ thống máy chủ.' }, 500);
    }
}
