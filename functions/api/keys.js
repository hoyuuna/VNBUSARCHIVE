import { createClient } from '@supabase/supabase-js';
import {
    validateOriginAndReferer,
    getBearerToken,
    getBanScope,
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
    return `vnba_${hex}`;
}

function todayUtcDate() {
    return new Date().toISOString().slice(0, 10);
}

// Tự động xóa vĩnh viễn các khóa đã thu hồi từ những ngày trước (< 00:00 UTC hôm nay)
// Giữ nguyên khóa thu hồi trong ngày hôm nay để tính chuẩn hạn mức 1.000/ngày và 5 lần tạo/ngày.
async function purgeExpiredRevokedKeys(sbAdmin, today) {
    try {
        await sbAdmin
            .from('api_keys')
            .delete()
            .eq('is_active', false)
            .lt('usage_date', today)
            .lt('created_at', `${today}T00:00:00.000Z`);
    } catch {}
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
            .select('role, subroles, ban_status, username')
            .eq('id', user.id)
            .maybeSingle();

        const apiBan = getBanScope(profile, 'api');
        if (apiBan) {
            return jsonRes({
                error: apiBan.scope === 'global'
                    ? 'Tài khoản của bạn đang bị cấm.'
                    : `Tài khoản của bạn bị cấm sử dụng API. Lý do: ${apiBan.reason}`
            }, 403);
        }

        const { data: mtRows } = await sbAdmin
            .from('system_settings')
            .select('id, is_active, reason')
            .in('id', ['global', 'developer', 'api_registration']);

        // Respect maintenance mode (global or developer) for non-managers
        if (profile?.role !== 'manager') {
            const globalRow = (mtRows || []).find(s => s.id === 'global' && s.is_active === false);
            const devRow = (mtRows || []).find(s => s.id === 'developer' && s.is_active === false);
            if (globalRow) {
                return jsonRes({ error: globalRow.reason || 'Hệ thống đang bảo trì.' }, 503);
            }
            if (devRow) {
                return jsonRes({ error: devRow.reason || 'Hệ thống API công khai hiện đang bảo trì.' }, 503);
            }
        }

        const regClosedRow = (mtRows || []).find(s => s.id === 'api_registration' && s.is_active === false);
        const registrationOpen = !regClosedRow;
        const registrationClosedReason = regClosedRow
            ? (regClosedRow.reason || 'Hệ thống hiện tạm ngưng cấp API Key mới. Các khóa đã tạo vẫn hoạt động bình thường.')
            : null;

        const userSubroles = Array.isArray(profile?.subroles) ? profile.subroles : [];
        const canCreateAdvanced = userSubroles.includes('api_advanced');

        // GET: fetch current active API key metadata + advanced tier eligibility
        if (request.method === 'GET') {
            const [{ data: rows, error }, { data: pendingReqs }] = await Promise.all([
                sbAdmin
                    .from('api_keys')
                    .select('id, name, key_prefix, is_active, daily_limit, daily_used, usage_date, last_used_at, created_at')
                    .eq('user_id', user.id)
                    .eq('is_active', true)
                    .order('created_at', { ascending: false })
                    .limit(MAX_ACTIVE_KEYS),
                sbAdmin
                    .from('edit_requests')
                    .select('id, new_data')
                    .eq('license_plate', 'SUPPORT_TICKET')
                    .eq('requester_id', user.id)
                    .eq('status', 'pending')
                    .limit(20)
            ]);

            if (error) {
                console.error('[api/keys GET error]:', error.message);
                return jsonRes({ error: 'Không thể tải danh sách API Key.' }, 500);
            }

            const hasPendingAdvancedReq = (pendingReqs || []).some(
                r => r && r.new_data && r.new_data.topic === 'api_advanced'
            );

            const today = todayUtcDate();
            const { totalUsed } = await getUserTodayStats(sbAdmin, user.id, today);
            const items = (rows || []).map((r) => {
                const isUnlimited = Number(r.daily_limit) === 0 && canCreateAdvanced;
                return {
                    ...r,
                    tier: isUnlimited ? 'advanced' : 'public',
                    unlimited: isUnlimited,
                    daily_used: totalUsed
                };
            });

            const activeKey = items[0] || null;
            const activeUnlimited = Boolean(activeKey && activeKey.unlimited);

            return jsonRes({
                email_verified: Boolean(user.email_confirmed_at),
                can_create_advanced: canCreateAdvanced,
                advanced_request_pending: hasPendingAdvancedReq,
                registration_open: registrationOpen,
                registration_closed_reason: registrationClosedReason,
                max_keys: MAX_ACTIVE_KEYS,
                rate_limit_hour: activeUnlimited ? 0 : 60,
                rate_limit_day: activeUnlimited ? 0 : DEFAULT_DAILY_LIMIT,
                daily_used: totalUsed,
                keys: items
            }, 200);
        }

        // POST: request advanced API permission OR create a new API key (public / advanced)
        if (request.method === 'POST') {
            if (!registrationOpen) {
                return jsonRes({ error: registrationClosedReason }, 503);
            }
            if (!user.email_confirmed_at) {
                return jsonRes({ error: 'Vui lòng xác minh địa chỉ email trước khi thực hiện.' }, 403);
            }

            const body = await request.json().catch(() => ({}));

            // Branch A: Submit permission request for Advanced (unlimited) API access
            if (body?.action === 'request_advanced') {
                if (canCreateAdvanced) {
                    return jsonRes({ error: 'Tài khoản của bạn đã có quyền tạo API Nâng cao.' }, 409);
                }

                const projectName = (typeof body?.project_name === 'string' ? body.project_name.trim() : '')
                    .replace(/[\u0000-\u001F<>]/g, '').slice(0, 100);
                const purpose = (typeof body?.purpose === 'string' ? body.purpose.trim() : '')
                    .replace(/[\u0000-\u001F]/g, '').slice(0, 1500);

                if (!projectName || projectName.length < 2) {
                    return jsonRes({ error: 'Vui lòng nhập tên dự án hoặc ứng dụng.' }, 400);
                }
                if (!purpose || purpose.length < 15) {
                    return jsonRes({ error: 'Vui lòng mô tả rõ mục đích sử dụng (tối thiểu 15 ký tự).' }, 400);
                }

                const { data: existingPending } = await sbAdmin
                    .from('edit_requests')
                    .select('id, new_data')
                    .eq('license_plate', 'SUPPORT_TICKET')
                    .eq('requester_id', user.id)
                    .eq('status', 'pending')
                    .limit(20);

                if ((existingPending || []).some(r => r?.new_data?.topic === 'api_advanced')) {
                    return jsonRes({ error: 'Bạn đã có một yêu cầu cấp quyền API Nâng cao đang chờ xét duyệt.' }, 409);
                }

                const ticketId = `API-${Date.now().toString(36).toUpperCase().slice(-6)}`;
                const description = `Dự án: ${projectName}\nMục đích sử dụng:\n${purpose}`;
                const senderName = profile?.username || user.email || user.id;

                const { error: reqErr } = await sbAdmin.from('edit_requests').insert({
                    license_plate: 'SUPPORT_TICKET',
                    requester_id: user.id,
                    status: 'pending',
                    new_data: {
                        request_type: 'support_ticket',
                        ticket_id: ticketId,
                        topic: 'api_advanced',
                        support_type: 'Xin cấp quyền API Nâng cao',
                        description,
                        project_name: projectName,
                        contact_method: 'account_email',
                        contact_info: user.email || null,
                        sender_name: senderName,
                        sender_email: user.email || null
                    }
                });

                if (reqErr) {
                    console.error('[api/keys request_advanced error]:', reqErr.message);
                    return jsonRes({ error: 'Không thể gửi yêu cầu lúc này.' }, 500);
                }

                // Optional non-blocking Discord notification to report channel
                if (env.DISCORD_BOT_TOKEN && env.DISCORD_REPORT_CHANNEL_ID && context.waitUntil) {
                    context.waitUntil(
                        fetch(`https://discord.com/api/v10/channels/${env.DISCORD_REPORT_CHANNEL_ID}/messages`, {
                            method: 'POST',
                            headers: {
                                'Authorization': `Bot ${env.DISCORD_BOT_TOKEN}`,
                                'Content-Type': 'application/json'
                            },
                            body: JSON.stringify({
                                embeds: [{
                                    title: `🔑 Yêu cầu cấp quyền API Nâng cao (${ticketId})`,
                                    color: 0x18181b,
                                    fields: [
                                        { name: 'Người gửi', value: `${senderName} (${user.email || user.id})`, inline: false },
                                        { name: 'Dự án', value: projectName, inline: false },
                                        { name: 'Mục đích sử dụng', value: purpose.slice(0, 1000), inline: false }
                                    ],
                                    footer: { text: 'Vào Quản lý -> Subroles -> tích "API Nâng cao (api_advanced)" để duyệt.' },
                                    timestamp: new Date().toISOString()
                                }]
                            })
                        }).catch(() => {})
                    );
                }

                return jsonRes({ success: true, ticket_id: ticketId, pending: true }, 201);
            }

            // Branch B: Create API Key (public or advanced)
            const requestedTier = body?.tier === 'advanced' ? 'advanced' : 'public';
            if (requestedTier === 'advanced' && !canCreateAdvanced) {
                return jsonRes({ error: 'Tài khoản chưa được cấp quyền tạo API Nâng cao.' }, 403);
            }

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
                return jsonRes({ error: 'Mỗi tài khoản chỉ được tạo tối đa 1 API Key. Vui lòng thu hồi khóa cũ trước khi tạo mới.' }, 409);
            }

            const today = todayUtcDate();
            if (context.waitUntil) context.waitUntil(purgeExpiredRevokedKeys(sbAdmin, today));
            const { createdToday } = await getUserTodayStats(sbAdmin, user.id, today);
            if (createdToday >= MAX_DAILY_CREATES) {
                return jsonRes({ error: `Bạn đã tạo tối đa ${MAX_DAILY_CREATES} khóa trong ngày hôm nay. Vui lòng thử lại vào ngày mai.` }, 429);
            }

            const rawKey = generateApiKey();
            const keyHash = await sha256Hex(rawKey);
            const keyPrefix = rawKey.slice(0, 12);
            const keyDailyLimit = requestedTier === 'advanced' ? 0 : DEFAULT_DAILY_LIMIT;

            const { data: created, error: insErr } = await sbAdmin
                .from('api_keys')
                .insert({
                    user_id: user.id,
                    name: cleanName,
                    key_prefix: keyPrefix,
                    key_hash: keyHash,
                    is_active: true,
                    daily_limit: keyDailyLimit,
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
                tier: requestedTier,
                item: {
                    ...created,
                    tier: requestedTier,
                    unlimited: requestedTier === 'advanced'
                }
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

            if (context.waitUntil) context.waitUntil(purgeExpiredRevokedKeys(sbAdmin, todayUtcDate()));
            return jsonRes({ success: true }, 200);
        }
    } catch (err) {
        console.error('[api/keys FATAL]:', err);
        if (context.waitUntil) context.waitUntil(reportServerError(env, request, err, { route: `${request.method} /api/keys` }));
        return jsonRes({ error: 'Lỗi hệ thống máy chủ.' }, 500);
    }
}
