import { createClient } from '@supabase/supabase-js';
import { Resend } from 'resend';
import {
    validateOriginAndReferer,
    getBearerToken,
    isBannedProfile,
    isValidIp,
    UUID_RE,
    SNOWFLAKE_RE,
    EMAIL_RE,
    escapeHtmlAttr as escapeHtml,
    jsonRes,
    INTERNAL_SB_OPTS
} from '../../src/api-security.js';

const buildTicketStatusEmailHtml = ({ name, ticketId, supportType, status, reply, showViewRequestBtn = true }) => {
    const isApproved = status === 'approved';
    const safeName = escapeHtml(name || 'bạn');
    const safeTicketId = escapeHtml(ticketId || '');
    const safeSupportType = escapeHtml(supportType || 'Hỗ trợ');
    const safeReply = escapeHtml(reply || '');
    const heading = isApproved ? 'Yêu cầu của bạn đã được xử lý' : 'Yêu cầu của bạn đã bị từ chối';
    const intro = isApproved
        ? 'Ban Quản trị VNBUSARCHIVE vừa cập nhật trạng thái cho yêu cầu hỗ trợ của bạn:'
        : 'Ban Quản trị VNBUSARCHIVE đã xem xét yêu cầu hỗ trợ của bạn và cập nhật trạng thái như sau:';
    const statusBadgeHtml = isApproved
        ? '<span style="display:inline-block; padding:3px 9px; font-size:11px; font-weight:700; color:#bbf7d0; background-color:#0e2418; border:1px solid #14532d; border-radius:6px;">Đã xử lý</span>'
        : '<span style="display:inline-block; padding:3px 9px; font-size:11px; font-weight:700; color:#fecaca; background-color:#281113; border:1px solid #7f1d1d; border-radius:6px;">Từ chối</span>';

    const replyBoxHtml = safeReply
        ? (isApproved
            ? `<div style="margin-bottom:22px; background-color:#09090b; border:1px solid #27272a; border-radius:10px; padding:14px 16px;">
                <p style="margin:0 0 6px 0; font-size:11px; font-weight:600; color:#a1a1aa;">Phản hồi từ Ban Quản trị</p>
                <p style="margin:0; font-size:13px; line-height:1.65; color:#fafafa; white-space:pre-wrap; word-break:break-word;">${safeReply}</p>
            </div>`
            : `<div style="margin-bottom:22px; background-color:#281113; border:1px solid #7f1d1d; border-radius:12px; padding:14px 16px;">
                <p style="margin:0 0 6px 0; font-size:11px; font-weight:700; color:#fecaca;">Phản hồi từ Ban Quản trị</p>
                <p style="margin:0; font-size:13px; line-height:1.65; color:#fecaca; white-space:pre-wrap; word-break:break-word;">${safeReply}</p>
            </div>`)
        : '';

    const ctaHtml = showViewRequestBtn
        ? `<table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%">
                                                <tr>
                                                    <td align="left">
                                                        <a href="https://www.vnbusarchive.io.vn/profile" target="_blank" class="cta-btn" style="display:inline-block; padding:11px 22px; background-color:#e4e4e7; background-image:linear-gradient(180deg, rgba(250,250,250,0.92) 0%, rgba(212,212,216,0.84) 100%); color:#18181b; font-size:13px; font-weight:600; text-decoration:none; border-radius:10px; border:1px solid rgba(255,255,255,0.88); box-shadow:inset 0 1px 0 rgba(255,255,255,0.55), 0 1px 2px rgba(0,0,0,0.4); letter-spacing:-0.01em;">
                                                            Xem yêu cầu của bạn
                                                        </a>
                                                    </td>
                                                </tr>
                                            </table>`
        : '';

    return `<!DOCTYPE html>
<html lang="vi" xmlns="http://www.w3.org/1999/xhtml">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="color-scheme" content="dark">
    <meta name="supported-color-schemes" content="dark">
    <title>Cập nhật trạng thái yêu cầu ${safeTicketId} - VNBUSARCHIVE</title>
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@400;500;600;700&display=swap" rel="stylesheet">
    <style>
        :root { color-scheme: dark; supported-color-schemes: dark; }
        body, table, td, a { -webkit-text-size-adjust: 100%; -ms-text-size-adjust: 100%; }
        table, td { mso-table-lspace: 0pt; mso-table-rspace: 0pt; }
        img { -ms-interpolation-mode: bicubic; border: 0; height: auto; line-height: 100%; outline: none; text-decoration: none; }
        table { border-collapse: separate; border-spacing: 0; }
        body { height: 100% !important; margin: 0 !important; padding: 0 !important; width: 100% !important; background-color: #09090b !important; color: #fafafa !important; font-family: 'Be Vietnam Pro', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif !important; }
        a[x-apple-data-detectors] { color: inherit !important; text-decoration: none !important; }
        @media only screen and (max-width: 520px) {
            .outer-pad { padding: 20px 12px !important; }
            .card-pad { padding: 22px 20px !important; }
            .cta-btn { display: block !important; width: 100% !important; box-sizing: border-box !important; text-align: center !important; }
        }
    </style>
</head>
<body style="margin:0; padding:0; background-color:#09090b; color:#fafafa; font-family:'Be Vietnam Pro', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif;">
    <div style="display:none; max-height:0; overflow:hidden; mso-hide:all; font-size:1px; line-height:1px; color:#09090b;">
        Cập nhật trạng thái yêu cầu hỗ trợ ${safeTicketId} từ VNBUSARCHIVE.
    </div>
    <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color:#09090b;">
        <tr>
            <td align="center" class="outer-pad" style="padding: 36px 16px 40px 16px;">
                <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="max-width: 540px; margin: 0 auto;">
                    <tr>
                        <td>
                            <div style="background-color:#09090b; border:1px solid #27272a; border-radius:12px; overflow:hidden;">
                                <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color:#09090b;">
                                    <tr>
                                        <td class="card-pad" style="padding: 28px 28px 26px 28px; text-align:left; background-color:#09090b;">
                                            <div style="margin: 0 0 24px 0;">
                                                <a href="https://www.vnbusarchive.io.vn" target="_blank" style="text-decoration:none; display:inline-block;">
                                                    <img src="https://www.vnbusarchive.io.vn/media/combination-b.png" alt="VNBUSARCHIVE" width="168" style="display:block; width:168px; max-width:100%; height:auto; border:0;">
                                                </a>
                                            </div>
                                            <h1 style="margin:0 0 14px 0; font-size:20px; font-weight:700; line-height:1.35; letter-spacing:-0.02em; color:#fafafa;">
                                                ${heading}
                                            </h1>
                                            <p style="margin:0 0 16px 0; font-size:14px; line-height:1.7; color:#d4d4d8;">
                                                Xin chào <strong style="color:#fafafa; font-weight:600;">${safeName}</strong>, ${intro}
                                            </p>
                                            <div style="margin-bottom:16px; background-color:#09090b; border:1px solid #27272a; border-radius:10px; overflow:hidden;">
                                                <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color:#09090b;">
                                                    <tr>
                                                        <td style="padding:12px 14px; width:34%; font-size:12px; color:#a1a1aa; border-bottom:1px solid #27272a;">Mã yêu cầu (ID)</td>
                                                        <td style="padding:12px 14px; font-size:13px; font-weight:700; color:#fafafa; font-family:ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; border-bottom:1px solid #27272a;">${safeTicketId}</td>
                                                    </tr>
                                                    <tr>
                                                        <td style="padding:12px 14px; width:34%; font-size:12px; color:#a1a1aa; border-bottom:1px solid #27272a;">Loại hình</td>
                                                        <td style="padding:12px 14px; font-size:13px; font-weight:600; color:#fafafa; border-bottom:1px solid #27272a;">${safeSupportType}</td>
                                                    </tr>
                                                    <tr>
                                                        <td style="padding:12px 14px; width:34%; font-size:12px; color:#a1a1aa;">Trạng thái</td>
                                                        <td style="padding:12px 14px;">${statusBadgeHtml}</td>
                                                    </tr>
                                                </table>
                                            </div>
                                            ${replyBoxHtml}
                                            ${ctaHtml}
                                        </td>
                                    </tr>
                                    <tr>
                                        <td style="padding: 18px 28px; border-top: 1px solid #27272a; background-color: #09090b; text-align:left;">
                                            <p style="margin:0 0 8px 0; font-size:12px; line-height:1.6; color:#a1a1aa;">
                                                Bạn không thể trả lời trực tiếp email này. Vui lòng liên hệ qua <a href="mailto:lienhe@vnbusarchive.io.vn" style="color:#fafafa; text-decoration:underline; text-underline-offset:3px; font-weight:500;">lienhe@vnbusarchive.io.vn</a> để tiếp tục.
                                            </p>
                                            <p style="margin:0; font-size:11px; line-height:1.5; color:#71717a;">
                                                &copy; VNBUSARCHIVE Foundation &middot;
                                                <a href="https://www.vnbusarchive.io.vn" target="_blank" style="color:#a1a1aa; text-decoration:none;">VNBUSARCHIVE.io.vn</a> &middot;
                                                <a href="https://www.vnbusarchive.io.vn/contact" target="_blank" style="color:#a1a1aa; text-decoration:none;">Hỗ trợ</a>
                                            </p>
                                        </td>
                                    </tr>
                                </table>
                            </div>
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>`;
};

const ALLOWED_ROLES = new Set(['user', 'admin', 'manager']);
const MANAGED_DISCORD_ROLES = [
    '1519296926477058203',
    '1506239795175620728',
    '1505158627747561482',
    '1505158752372920320',
    '1505158986725462078',
    '1505159111686488164'
];

async function cfBanIp(ip, banReason, env) {
    if (!env.CF_ZONE_ID || !env.CF_API_TOKEN || !isValidIp(ip)) return;
    try {
        await fetch(`https://api.cloudflare.com/client/v4/zones/${env.CF_ZONE_ID}/firewall/access_rules/rules`, {
            method: 'POST',
            headers: { 'Authorization': `Bearer ${env.CF_API_TOKEN}`, 'Content-Type': 'application/json' },
            body: JSON.stringify({ mode: 'block', configuration: { target: 'ip', value: ip }, notes: String(banReason || '').slice(0, 100) })
        });
    } catch {}
}

async function cfUnbanIp(ip, env) {
    if (!env.CF_ZONE_ID || !env.CF_API_TOKEN || !isValidIp(ip)) return;
    try {
        const q = new URLSearchParams({ 'configuration.target': 'ip', 'configuration.value': ip });
        const searchRes = await fetch(`https://api.cloudflare.com/client/v4/zones/${env.CF_ZONE_ID}/firewall/access_rules/rules?${q.toString()}`, {
            headers: { 'Authorization': `Bearer ${env.CF_API_TOKEN}` }
        });
        if (!searchRes.ok) return;
        const searchData = await searchRes.json();
        const rules = Array.isArray(searchData?.result) ? searchData.result : [];
        await Promise.allSettled(rules.map(rule =>
            fetch(`https://api.cloudflare.com/client/v4/zones/${env.CF_ZONE_ID}/firewall/access_rules/rules/${encodeURIComponent(rule.id)}`, {
                method: 'DELETE',
                headers: { 'Authorization': `Bearer ${env.CF_API_TOKEN}` }
            })
        ));
    } catch {}
}

export async function onRequest(context) {
    const { request, env } = context;

    if (request.method !== 'POST') return jsonRes({ success: false, error: 'Method Not Allowed' }, 405);
    if (!validateOriginAndReferer(request)) return jsonRes({ success: false, error: 'Forbidden' }, 403);

    try {
        // Strict Authorization: Bearer header only (never accept token in JSON body)
        const token = getBearerToken(request);
        if (!token) return jsonRes({ success: false, error: 'Chưa xác thực.' }, 401);

        if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) {
            return jsonRes({ success: false, error: 'Lỗi cấu hình hệ thống.' }, 500);
        }

        const body = await request.json().catch(() => null);
        if (!body || typeof body !== 'object') {
            return jsonRes({ success: false, error: 'Dữ liệu không hợp lệ.' }, 400);
        }

        const supabaseAdmin = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, INTERNAL_SB_OPTS);
        const { data: { user }, error: authError } = await supabaseAdmin.auth.getUser(token);
        if (authError || !user) return jsonRes({ success: false, error: 'Xác thực thất bại, token không hợp lệ.' }, 401);

        const { data: profile } = await supabaseAdmin
            .from('profiles')
            .select('role, ban_status')
            .eq('id', user.id)
            .maybeSingle();

        if (!profile || isBannedProfile(profile) || (profile.role !== 'manager' && profile.role !== 'admin')) {
            return jsonRes({ success: false, error: 'Truy cập bị từ chối: Bạn không có quyền truy cập.' }, 403);
        }

        const isManager = profile.role === 'manager';
        const { action, targetUserId, newUsername, newRole, newEmail, newPass, reason } = body;

        // 1. Paginated user list via single SQL RPC (eliminates 103-subrequest N+1 bomb!)
        if (action === 'get_users') {
            const pageNum = Math.max(1, parseInt(body.page, 10) || 1);
            const pageSize = Math.min(100, Math.max(1, parseInt(body.limit, 10) || 50));
            const search = typeof body.search === 'string' ? body.search.slice(0, 100) : '';
            const status = body.status === 'banned' ? 'banned' : 'all';

            const { data: rows, error } = await supabaseAdmin.rpc('rpc_admin_list_users', {
                p_search: search,
                p_status: status,
                p_limit: pageSize,
                p_offset: (pageNum - 1) * pageSize,
                p_include_email: isManager // Only managers receive private emails & known_ips
            });
            if (error) {
                console.error('[Manager get_users RPC error]:', error.message);
                return jsonRes({ success: false, error: 'Không thể tải danh sách người dùng.' }, 500);
            }

            const list = Array.isArray(rows) ? rows : [];
            const total = list.length > 0 ? Number(list[0].total_count) : 0;
            const merged = list.map(r => {
                let banInfo = { banned: false, reason: '' };
                if (r.ban_status) {
                    try { banInfo = typeof r.ban_status === 'string' ? JSON.parse(r.ban_status) : r.ban_status; } catch {}
                }
                return {
                    id: r.id,
                    username: r.username || 'Unknown',
                    ban_status: banInfo,
                    role: r.role,
                    subroles: Array.isArray(r.subroles) ? r.subroles : [],
                    known_ips: isManager && Array.isArray(r.known_ips) ? r.known_ips : [],
                    photo_count: Number(r.photo_count) || 0,
                    email: isManager ? (r.email || '') : '',
                    created_at: r.created_at,
                    last_sign_in_at: r.last_sign_in_at
                };
            });

            return jsonRes({ success: true, users: merged, total }, 200);
        }

        // 1a. Manager-only Public API Keys Management (list & per-key actions)
        if (action === 'list_api_keys') {
            if (!isManager) return jsonRes({ success: false, error: 'Chỉ Quản lý (Manager) mới có quyền quản lý API Key.' }, 403);
            const statusFilter = ['all', 'active', 'revoked'].includes(body.filter) ? body.filter : 'active';
            const searchQ = typeof body.search === 'string' ? body.search.trim().toLowerCase().slice(0, 100) : '';

            // Tự động dọn sạch các khóa đã thu hồi từ những ngày trước (< 00:00 UTC hôm nay) mà không ảnh hưởng quota hôm nay
            const todayUtc = new Date().toISOString().slice(0, 10);
            try {
                await supabaseAdmin
                    .from('api_keys')
                    .delete()
                    .eq('is_active', false)
                    .lt('usage_date', todayUtc)
                    .lt('created_at', `${todayUtc}T00:00:00.000Z`);
            } catch {}

            const { data: rows, error: listErr } = await supabaseAdmin
                .from('api_keys')
                .select('id, user_id, name, key_prefix, is_active, daily_limit, daily_used, usage_date, last_used_at, created_at')
                .order('is_active', { ascending: false })
                .order('created_at', { ascending: false })
                .limit(500);

            if (listErr) {
                console.error('[Manager list_api_keys error]:', listErr.message);
                return jsonRes({ success: false, error: 'Không thể tải danh sách API Key.' }, 500);
            }

            const allRows = rows || [];
            const ownerIds = [...new Set(allRows.map(r => r.user_id).filter(Boolean))];
            let profileMap = {};
            if (ownerIds.length > 0) {
                const { data: profs } = await supabaseAdmin
                    .from('profiles')
                    .select('id, username, role, subroles, ban_status')
                    .in('id', ownerIds);
                for (const p of (profs || [])) {
                    profileMap[p.id] = p;
                }
            }

            let activeCount = 0;
            let revokedCount = 0;
            let advancedCount = 0;
            let totalTodayCalls = 0;

            const enriched = allRows.map(r => {
                const p = profileMap[r.user_id] || {};
                const subroles = Array.isArray(p.subroles) ? p.subroles : [];
                let banObj = p.ban_status;
                if (typeof banObj === 'string') {
                    try { banObj = JSON.parse(banObj); } catch { banObj = null; }
                }
                const ownerBanned = Boolean(banObj && (banObj.banned === true || banObj.banned === 'true'));
                const hasAdvancedRole = subroles.includes('api_advanced');
                const isUnlimited = Number(r.daily_limit) === 0 && hasAdvancedRole;
                const usedToday = String(r.usage_date || '').slice(0, 10) === todayUtc ? Number(r.daily_used || 0) : 0;

                if (r.is_active) activeCount += 1;
                else revokedCount += 1;
                if (r.is_active && isUnlimited) advancedCount += 1;
                totalTodayCalls += usedToday;

                return {
                    id: r.id,
                    user_id: r.user_id,
                    username: p.username || 'Không rõ',
                    owner_role: p.role || 'user',
                    owner_banned: ownerBanned,
                    has_advanced_role: hasAdvancedRole,
                    name: r.name || 'API Key',
                    key_prefix: r.key_prefix || '',
                    is_active: Boolean(r.is_active),
                    daily_limit: Number(r.daily_limit ?? 1000),
                    daily_used_today: usedToday,
                    tier: isUnlimited ? 'advanced' : 'public',
                    unlimited: isUnlimited,
                    last_used_at: r.last_used_at || null,
                    created_at: r.created_at || null
                };
            });

            const filtered = enriched.filter(item => {
                if (statusFilter === 'active' && !item.is_active) return false;
                if (statusFilter === 'revoked' && item.is_active) return false;
                if (searchQ) {
                    const hay = `${item.username} ${item.name} ${item.key_prefix} ${item.user_id}`.toLowerCase();
                    if (!hay.includes(searchQ)) return false;
                }
                return true;
            });

            return jsonRes({
                success: true,
                keys: filtered,
                stats: {
                    activeCount,
                    revokedCount,
                    advancedCount,
                    totalTodayCalls
                }
            }, 200);
        }

        if (action === 'manage_api_key') {
            if (!isManager) return jsonRes({ success: false, error: 'Chỉ Quản lý (Manager) mới có quyền quản lý API Key.' }, 403);
            const keyId = typeof body.keyId === 'string' ? body.keyId.trim() : '';
            const subAction = typeof body.subAction === 'string' ? body.subAction.trim() : '';
            if (!keyId || !UUID_RE.test(keyId)) {
                return jsonRes({ success: false, error: 'Mã API Key không hợp lệ.' }, 400);
            }
            if (!['revoke', 'update'].includes(subAction)) {
                return jsonRes({ success: false, error: 'Thao tác không hợp lệ.' }, 400);
            }

            const { data: keyRow, error: fetchErr } = await supabaseAdmin
                .from('api_keys')
                .select('id, user_id, name, key_prefix, is_active, daily_limit, daily_used, usage_date')
                .eq('id', keyId)
                .maybeSingle();
            if (fetchErr || !keyRow) {
                return jsonRes({ success: false, error: 'Không tìm thấy API Key.' }, 404);
            }
            if (!keyRow.is_active) {
                return jsonRes({ success: false, error: 'API Key này đã bị thu hồi vĩnh viễn.' }, 409);
            }

            const { data: ownerProf } = await supabaseAdmin
                .from('profiles')
                .select('id, username, subroles, ban_status')
                .eq('id', keyRow.user_id)
                .maybeSingle();
            const ownerSubroles = Array.isArray(ownerProf?.subroles) ? ownerProf.subroles : [];

            let auditDetails = { key_id: keyId, key_prefix: keyRow.key_prefix, owner_id: keyRow.user_id, subAction };

            if (subAction === 'revoke') {
                const { error: uErr } = await supabaseAdmin
                    .from('api_keys')
                    .update({ is_active: false })
                    .eq('id', keyId);
                if (uErr) throw uErr;
            } else if (subAction === 'update') {
                const tier = body.tier === 'advanced' ? 'advanced' : (body.tier === 'public' ? 'public' : null);
                const resetUsage = Boolean(body.resetUsage);
                let nextLimit = Number(keyRow.daily_limit ?? 1000);

                if (tier === 'advanced') {
                    nextLimit = 0;
                    if (!ownerSubroles.includes('api_advanced')) {
                        await supabaseAdmin
                            .from('profiles')
                            .update({ subroles: [...ownerSubroles, 'api_advanced'] })
                            .eq('id', keyRow.user_id);
                    }
                } else if (tier === 'public') {
                    const parsedLimit = parseInt(body.dailyLimit, 10);
                    nextLimit = Number.isFinite(parsedLimit) && parsedLimit >= 1 && parsedLimit <= 1000000 ? parsedLimit : 1000;
                } else if (body.dailyLimit !== undefined) {
                    const parsedLimit = parseInt(body.dailyLimit, 10);
                    if (!Number.isFinite(parsedLimit) || parsedLimit < 0 || parsedLimit > 1000000) {
                        return jsonRes({ success: false, error: 'Hạn mức ngày không hợp lệ (0 - 1.000.000).' }, 400);
                    }
                    nextLimit = parsedLimit;
                }

                const keyUpdates = { daily_limit: nextLimit };
                if (resetUsage) {
                    keyUpdates.daily_used = 0;
                    keyUpdates.usage_date = new Date().toISOString().slice(0, 10);
                }
                const { error: uErr } = await supabaseAdmin
                    .from('api_keys')
                    .update(keyUpdates)
                    .eq('id', keyId);
                if (uErr) throw uErr;

                auditDetails = { ...auditDetails, tier, daily_limit: nextLimit, resetUsage };
            }

            await supabaseAdmin.from('admin_audit_logs').insert({
                admin_id: user.id,
                action_type: 'manage_api_key',
                target_id: keyId,
                details: JSON.stringify(auditDetails)
            });

            return jsonRes({ success: true }, 200);
        }

        // 1b. Manager-only Support / Report Tickets (stored in edit_requests with license_plate = 'SUPPORT_TICKET')
        if (action === 'get_support_tickets') {
            if (!isManager) return jsonRes({ success: false, error: 'Chỉ Quản lý (Manager) mới có quyền xem yêu cầu hỗ trợ.' }, 403);
            const pageNum = Math.max(1, parseInt(body.page, 10) || 1);
            const pageSize = Math.min(50, Math.max(1, parseInt(body.limit, 10) || 20));
            const statusFilter = ['all', 'pending', 'claimed', 'approved', 'denied'].includes(body.filter) ? body.filter : 'all';
            const searchQ = typeof body.search === 'string' ? body.search.trim().toLowerCase().slice(0, 100) : '';

            let query = supabaseAdmin
                .from('edit_requests')
                .select('id, requester_id, license_plate, new_data, status, created_at')
                .eq('license_plate', 'SUPPORT_TICKET')
                .order('created_at', { ascending: false })
                .limit(500);

            const { data: rows, error } = await query;
            if (error) {
                console.error('[Manager get_support_tickets error]:', error.message);
                return jsonRes({ success: false, error: 'Không thể tải danh sách yêu cầu hỗ trợ.' }, 500);
            }
            const allTickets = Array.isArray(rows) ? rows : [];

            const pendingActionableCount = allTickets.filter(t => {
                if (t.status !== 'pending') return false;
                const claimedId = t.new_data?.claimed_by_id;
                return !claimedId || claimedId === user.id;
            }).length;
            const claimedCount = allTickets.filter(t => t.status === 'pending' && Boolean(t.new_data?.claimed_by_id)).length;

            const filtered = allTickets.filter(t => {
                const nd = t.new_data || {};
                if (statusFilter === 'pending') {
                    if (t.status !== 'pending') return false;
                    if (nd.claimed_by_id && nd.claimed_by_id !== user.id) return false;
                } else if (statusFilter === 'claimed') {
                    if (t.status !== 'pending' || !nd.claimed_by_id) return false;
                } else if (statusFilter === 'approved') {
                    if (t.status !== 'approved') return false;
                } else if (statusFilter === 'denied') {
                    if (t.status !== 'denied' && t.status !== 'rejected') return false;
                }
                if (searchQ) {
                    const hay = [
                        nd.ticket_id,
                        nd.support_type,
                        nd.description,
                        nd.sender_name,
                        nd.claimed_by,
                        nd.contact_info,
                        nd.sender_email,
                        nd.photo_id,
                        nd.external_link
                    ].filter(Boolean).join(' ').toLowerCase();
                    if (!hay.includes(searchQ)) return false;
                }
                return true;
            });

            const total = filtered.length;
            const startIdx = (pageNum - 1) * pageSize;
            const pageRows = filtered.slice(startIdx, startIdx + pageSize);

            const requesterIds = [...new Set(pageRows.map(t => t.requester_id).filter(Boolean))];
            const userMap = {};
            if (requesterIds.length > 0) {
                const { data: profs } = await supabaseAdmin
                    .from('profiles')
                    .select('id, username, avatar_url')
                    .in('id', requesterIds);
                (profs || []).forEach(p => { userMap[p.id] = p; });
            }
            const enriched = pageRows.map(t => ({
                ...t,
                requester_profile: t.requester_id ? (userMap[t.requester_id] || null) : null
            }));
            return jsonRes({
                success: true,
                tickets: enriched,
                total,
                page: pageNum,
                limit: pageSize,
                hasMore: (startIdx + pageSize) < total,
                pendingCount: pendingActionableCount,
                claimedCount
            }, 200);
        }

        if (action === 'claim_support_ticket') {
            if (!isManager) return jsonRes({ success: false, error: 'Chỉ Quản lý (Manager) mới có quyền tiếp nhận yêu cầu hỗ trợ.' }, 403);
            const ticketDbId = body.ticketDbId;
            if (!ticketDbId) return jsonRes({ success: false, error: 'Thiếu mã yêu cầu.' }, 400);

            const { data: existing, error: fetchErr } = await supabaseAdmin
                .from('edit_requests')
                .select('id, license_plate, status, new_data')
                .eq('id', ticketDbId)
                .maybeSingle();
            if (fetchErr || !existing || existing.license_plate !== 'SUPPORT_TICKET') {
                return jsonRes({ success: false, error: 'Không tìm thấy yêu cầu hỗ trợ này.' }, 404);
            }
            if (existing.status !== 'pending') {
                return jsonRes({ success: false, error: 'Chỉ có thể tiếp nhận yêu cầu đang chờ xử lý.' }, 400);
            }
            const existingData = (existing.new_data && typeof existing.new_data === 'object') ? existing.new_data : {};
            if (existingData.claimed_by_id && existingData.claimed_by_id !== user.id) {
                return jsonRes({
                    success: false,
                    error: `Yêu cầu này đã được ${existingData.claimed_by || 'Quản lý khác'} tiếp nhận.`
                }, 409);
            }

            const { data: mgrProf } = await supabaseAdmin.from('profiles').select('username').eq('id', user.id).maybeSingle();
            const claimerName = mgrProf?.username || 'Manager';
            const mergedData = {
                ...existingData,
                claimed_by_id: user.id,
                claimed_by: claimerName,
                claimed_at: new Date().toISOString()
            };

            const { error: updErr } = await supabaseAdmin
                .from('edit_requests')
                .update({ new_data: mergedData })
                .eq('id', ticketDbId)
                .eq('status', 'pending');
            if (updErr) throw updErr;

            await supabaseAdmin.from('admin_audit_logs').insert({
                admin_id: user.id,
                action_type: 'claim_support_ticket',
                target_id: String(ticketDbId),
                details: JSON.stringify({ ticket_id: existingData.ticket_id || '', claimed_by: claimerName })
            });

            return jsonRes({ success: true, message: 'Đã tiếp nhận yêu cầu hỗ trợ!', claimed_by: claimerName }, 200);
        }

        if (action === 'unclaim_support_ticket') {
            if (!isManager) return jsonRes({ success: false, error: 'Chỉ Quản lý (Manager) mới có quyền hủy tiếp nhận.' }, 403);
            const ticketDbId = body.ticketDbId;
            if (!ticketDbId) return jsonRes({ success: false, error: 'Thiếu mã yêu cầu.' }, 400);

            const { data: existing, error: fetchErr } = await supabaseAdmin
                .from('edit_requests')
                .select('id, license_plate, status, new_data')
                .eq('id', ticketDbId)
                .maybeSingle();
            if (fetchErr || !existing || existing.license_plate !== 'SUPPORT_TICKET') {
                return jsonRes({ success: false, error: 'Không tìm thấy yêu cầu hỗ trợ này.' }, 404);
            }
            if (existing.status !== 'pending') {
                return jsonRes({ success: false, error: 'Không thể hủy tiếp nhận yêu cầu đã xử lý.' }, 400);
            }
            const existingData = (existing.new_data && typeof existing.new_data === 'object') ? existing.new_data : {};
            const prevClaimer = existingData.claimed_by || '';
            const mergedData = {
                ...existingData,
                claimed_by_id: null,
                claimed_by: null,
                claimed_at: null
            };

            const { error: updErr } = await supabaseAdmin
                .from('edit_requests')
                .update({ new_data: mergedData })
                .eq('id', ticketDbId)
                .eq('status', 'pending');
            if (updErr) throw updErr;

            await supabaseAdmin.from('admin_audit_logs').insert({
                admin_id: user.id,
                action_type: 'unclaim_support_ticket',
                target_id: String(ticketDbId),
                details: JSON.stringify({ ticket_id: existingData.ticket_id || '', previous_claimer: prevClaimer })
            });

            return jsonRes({ success: true, message: 'Đã hủy tiếp nhận yêu cầu!' }, 200);
        }

        if (action === 'resolve_support_ticket') {
            if (!isManager) return jsonRes({ success: false, error: 'Chỉ Quản lý (Manager) mới có quyền xử lý yêu cầu hỗ trợ.' }, 403);
            const ticketDbId = body.ticketDbId;
            const nextStatus = body.nextStatus;
            const managerReply = typeof body.managerReply === 'string' ? body.managerReply.trim().slice(0, 2000) : '';
            if (!ticketDbId || !['approved', 'denied', 'pending'].includes(nextStatus)) {
                return jsonRes({ success: false, error: 'Dữ liệu xử lý yêu cầu không hợp lệ.' }, 400);
            }
            const { data: existing, error: fetchErr } = await supabaseAdmin
                .from('edit_requests')
                .select('id, requester_id, license_plate, new_data')
                .eq('id', ticketDbId)
                .maybeSingle();
            if (fetchErr || !existing || existing.license_plate !== 'SUPPORT_TICKET') {
                return jsonRes({ success: false, error: 'Không tìm thấy yêu cầu hỗ trợ này.' }, 404);
            }

            const existingNd = (existing.new_data && typeof existing.new_data === 'object') ? existing.new_data : {};
            if (nextStatus !== 'pending') {
                if (!existingNd.claimed_by_id) {
                    return jsonRes({
                        success: false,
                        error: 'Vui lòng tiếp nhận yêu cầu trước khi xử lý.'
                    }, 403);
                }
                if (existingNd.claimed_by_id !== user.id) {
                    return jsonRes({
                        success: false,
                        error: `Yêu cầu này đang được tiếp nhận bởi ${existingNd.claimed_by || 'Quản lý khác'}. Vui lòng hủy tiếp nhận trước khi xử lý.`
                    }, 403);
                }
            }

            const { data: mgrProf } = await supabaseAdmin.from('profiles').select('username').eq('id', user.id).maybeSingle();
            const mergedData = {
                ...existingNd,
                admin_note: managerReply || (existingNd.admin_note || ''),
                manager_reply: managerReply || (existingNd.manager_reply || ''),
                resolved_by: mgrProf?.username || 'Manager',
                resolved_at: nextStatus === 'pending' ? null : new Date().toISOString(),
                ...(nextStatus === 'pending' ? { claimed_by_id: null, claimed_by: null, claimed_at: null } : {})
            };

            const { error: updErr } = await supabaseAdmin
                .from('edit_requests')
                .update({ status: nextStatus, new_data: mergedData })
                .eq('id', ticketDbId);
            if (updErr) throw updErr;

            // Tự động cấp quyền API Nâng cao (api_advanced) ngay khi Manager duyệt (Đã xử lý) yêu cầu topic 'api_advanced'
            if (existingNd.topic === 'api_advanced' && existing.requester_id && nextStatus === 'approved') {
                const { data: reqProf } = await supabaseAdmin
                    .from('profiles')
                    .select('subroles')
                    .eq('id', existing.requester_id)
                    .maybeSingle();
                const curSubroles = Array.isArray(reqProf?.subroles) ? reqProf.subroles : [];
                if (!curSubroles.includes('api_advanced')) {
                    const { error: grantErr } = await supabaseAdmin
                        .from('profiles')
                        .update({ subroles: [...curSubroles, 'api_advanced'] })
                        .eq('id', existing.requester_id);
                    if (grantErr) console.error('[Manager grant api_advanced error]:', grantErr.message);
                }
            }

            await supabaseAdmin.from('admin_audit_logs').insert({
                admin_id: user.id,
                action_type: 'resolve_support_ticket',
                target_id: String(ticketDbId),
                details: JSON.stringify({ ticket_id: mergedData.ticket_id || '', status: nextStatus, reply: managerReply.slice(0, 300) })
            });

            // Automatically send Dark Zinc status-update email if ticket has a valid email and status is approved/denied
            let emailSent = false;
            const targetEmail = mergedData.sender_email;
            if ((nextStatus === 'approved' || nextStatus === 'denied') && env.RESEND_API_KEY && targetEmail && EMAIL_RE.test(targetEmail)) {
                try {
                    const resend = new Resend(env.RESEND_API_KEY);
                    const tidLabel = mergedData.ticket_id ? `#${mergedData.ticket_id}` : `#${ticketDbId}`;
                    const showViewRequestBtn = Boolean(existing.requester_id && mergedData.contact_method === 'account_email');
                    const emailHtml = buildTicketStatusEmailHtml({
                        name: showViewRequestBtn ? (mergedData.sender_name || 'bạn') : 'bạn',
                        ticketId: tidLabel,
                        supportType: mergedData.support_type || 'Hỗ trợ',
                        status: nextStatus,
                        reply: managerReply,
                        showViewRequestBtn
                    });
                    const subjectStr = nextStatus === 'approved'
                        ? `[Ticket ${tidLabel}] Yêu cầu của bạn đã được xử lý - VNBUSARCHIVE`
                        : `[Ticket ${tidLabel}] Cập nhật trạng thái yêu cầu hỗ trợ - VNBUSARCHIVE`;
                    await resend.emails.send({
                        from: env.RESEND_FROM_EMAIL || 'VNBUSARCHIVE <noreply@vnbusarchive.io.vn>',
                        to: [targetEmail],
                        subject: subjectStr,
                        html: emailHtml
                    });
                    emailSent = true;
                } catch (emailErr) {
                    console.error('[Manager Ticket Status Email Error]:', emailErr?.message || emailErr);
                }
            }

            return jsonRes({
                success: true,
                emailSent,
                message: emailSent
                    ? 'Đã cập nhật trạng thái và gửi email thông báo cho người gửi!'
                    : 'Đã cập nhật trạng thái yêu cầu hỗ trợ!'
            }, 200);
        }

        // All remaining actions require a valid targetUserId UUID & separation-of-duties check
        if (!targetUserId || !UUID_RE.test(String(targetUserId))) {
            return jsonRes({ success: false, error: 'targetUserId không hợp lệ.' }, 400);
        }

        const { data: targetProfile } = await supabaseAdmin
            .from('profiles')
            .select('role, known_ips, discord_custom_role_id, ban_status, subroles')
            .eq('id', targetUserId)
            .maybeSingle();

        if (!targetProfile) {
            return jsonRes({ success: false, error: 'Không tìm thấy tài khoản mục tiêu.' }, 404);
        }

        // Separation of duties: fail closed
        if (!isManager && (targetProfile.role === 'manager' || targetProfile.role === 'admin')) {
            return jsonRes({ success: false, error: 'Kiểm duyệt viên (Admin) không thể thao tác lên Quản lý hoặc Kiểm duyệt viên (kể cả tự nâng quyền).' }, 403);
        }
        if (isManager && targetProfile.role === 'manager' && targetUserId !== user.id) {
            return jsonRes({ success: false, error: 'Quản lý (Manager) không thể thao tác lên tài khoản Quản lý khác.' }, 403);
        }

        if (action === 'ban' || action === 'unban') {
            if (targetUserId === user.id) {
                return jsonRes({ success: false, error: 'Không thể tự cấm/gỡ cấm chính mình.' }, 400);
            }
            const ALLOWED_BAN_SCOPES = new Set(['global', 'upload', 'api', 'comment', 'edit']);
            const rawScopes = Array.isArray(body.scopes)
                ? [...new Set(body.scopes.map(s => String(s || '').trim().toLowerCase()).filter(s => ALLOWED_BAN_SCOPES.has(s)))]
                : [];
            const cleanReason = typeof reason === 'string' ? reason.trim().slice(0, 300) : '';

            let prevBan = targetProfile.ban_status;
            if (typeof prevBan === 'string') {
                try { prevBan = JSON.parse(prevBan); } catch { prevBan = null; }
            }
            const prevGlobal = Boolean(prevBan && (prevBan.banned === true || prevBan.banned === 'true'));
            const prevReason = (prevBan && typeof prevBan.reason === 'string') ? prevBan.reason : '';
            const nextScopes = (prevBan && prevBan.scopes && typeof prevBan.scopes === 'object' && !Array.isArray(prevBan.scopes))
                ? { ...prevBan.scopes }
                : {};

            let nextGlobal = prevGlobal;
            let nextReason = prevReason;
            let isGlobalBanNow = false;
            let isApiBanNow = false;
            let isGlobalUnbanNow = false;

            if (action === 'ban') {
                const effectiveScopes = rawScopes.length > 0 ? rawScopes : ['global'];
                const finalReason = cleanReason || 'Không có lý do';
                if (effectiveScopes.includes('global')) {
                    nextGlobal = true;
                    nextReason = finalReason;
                    isGlobalBanNow = true;
                    isApiBanNow = true;
                }
                for (const sc of effectiveScopes) {
                    if (sc === 'global') continue;
                    nextScopes[sc] = { reason: finalReason, at: new Date().toISOString() };
                    if (sc === 'api') isApiBanNow = true;
                }
            } else {
                // unban: if scopes omitted or includes 'all', clear EVERYTHING (global + all scoped bans)
                const unbanAll = rawScopes.length === 0 || (Array.isArray(body.scopes) && body.scopes.includes('all'));
                if (unbanAll) {
                    if (prevGlobal) isGlobalUnbanNow = true;
                    nextGlobal = false;
                    nextReason = '';
                    for (const k of Object.keys(nextScopes)) delete nextScopes[k];
                } else {
                    for (const sc of rawScopes) {
                        if (sc === 'global') {
                            if (prevGlobal) isGlobalUnbanNow = true;
                            nextGlobal = false;
                            nextReason = '';
                        } else {
                            delete nextScopes[sc];
                        }
                    }
                }
            }

            const banStatus = Object.keys(nextScopes).length > 0
                ? { banned: nextGlobal, reason: nextReason, scopes: nextScopes }
                : { banned: nextGlobal, reason: nextReason };

            const updateData = { ban_status: banStatus };
            if (isGlobalBanNow) {
                updateData.subroles = [];
                try {
                    const { data: identities } = await supabaseAdmin.rpc('rpc_get_user_identities', { p_user_id: targetUserId });
                    const discordIdentity = Array.isArray(identities) ? identities.find(i => i.provider === 'discord') : null;
                    const discordUserId = String(discordIdentity?.identity_data?.provider_id || '');
                    const guildId = env.DISCORD_GUILD_ID;
                    const botToken = env.DISCORD_BOT_TOKEN;
                    if (guildId && botToken && SNOWFLAKE_RE.test(discordUserId)) {
                        const customRoleId = targetProfile.discord_custom_role_id ? String(targetProfile.discord_custom_role_id) : '';
                        if (customRoleId && SNOWFLAKE_RE.test(customRoleId)) {
                            await fetch(`https://discord.com/api/v10/guilds/${guildId}/roles/${customRoleId}`, {
                                method: 'DELETE',
                                headers: { 'Authorization': `Bot ${botToken}` }
                            }).catch(() => {});
                            updateData.discord_custom_role_id = null;
                        }
                        const tierRoles = [...new Set([
                            ...MANAGED_DISCORD_ROLES,
                            env.DISCORD_ROLE_50, env.DISCORD_ROLE_200, env.DISCORD_ROLE_500, env.DISCORD_ROLE_1000, env.DISCORD_ROLE_2000
                        ].filter(r => r && SNOWFLAKE_RE.test(String(r))))];
                        await Promise.allSettled(tierRoles.map(roleId =>
                            fetch(`https://discord.com/api/v10/guilds/${guildId}/members/${discordUserId}/roles/${roleId}`, {
                                method: 'DELETE',
                                headers: { 'Authorization': `Bot ${botToken}` }
                            })
                        ));
                    }
                } catch (e) {
                    console.error('Error removing Discord roles on ban:', e.message);
                }
            } else if (isApiBanNow && Array.isArray(targetProfile.subroles) && targetProfile.subroles.includes('api_advanced')) {
                updateData.subroles = targetProfile.subroles.filter(r => r !== 'api_advanced');
            }

            const { error: banError } = await supabaseAdmin.from('profiles').update(updateData).eq('id', targetUserId);
            if (banError) throw banError;

            if (isGlobalBanNow || isApiBanNow) {
                // Immediately revoke all active Public API keys owned by the banned account
                try {
                    await supabaseAdmin
                        .from('api_keys')
                        .update({ is_active: false })
                        .eq('user_id', targetUserId)
                        .eq('is_active', true);
                } catch (e) {
                    console.error('Error revoking API keys on ban:', e?.message || e);
                }
            }

            const validIps = (Array.isArray(targetProfile.known_ips) ? targetProfile.known_ips : []).filter(isValidIp);
            if (validIps.length > 0) {
                if (isGlobalBanNow) {
                    const banReason = `Tài khoản ID ${targetUserId} bị cấm: ${cleanReason}`.slice(0, 200);
                    await supabaseAdmin.from('banned_ips').upsert(
                        validIps.map(ip => ({ ip, reason: banReason })),
                        { onConflict: 'ip' }
                    );
                    await Promise.allSettled(validIps.map(ip => cfBanIp(ip, banReason, env)));
                } else if (isGlobalUnbanNow) {
                    // Only remove IPs tagged to this exact userId (avoids unbanning shared CGNAT IPs of other banned users)
                    await supabaseAdmin.from('banned_ips').delete().like('reason', `Tài khoản ID ${targetUserId} bị cấm:%`);
                    const { data: stillBanned } = await supabaseAdmin.from('banned_ips').select('ip').in('ip', validIps);
                    const stillSet = new Set((stillBanned || []).map(r => r.ip));
                    await Promise.allSettled(validIps.filter(ip => !stillSet.has(ip)).map(ip => cfUnbanIp(ip, env)));
                }
            }

            const appliedScopes = action === 'ban'
                ? (rawScopes.length > 0 ? rawScopes : ['global'])
                : (rawScopes.length > 0 ? rawScopes : ['all']);

            await supabaseAdmin.from('admin_audit_logs').insert({
                admin_id: user.id,
                action_type: action === 'ban' ? 'ban_user' : 'unban_user',
                target_id: targetUserId,
                details: JSON.stringify({ reason: cleanReason, scopes: appliedScopes })
            });

            const scopeLabelMap = {
                global: 'Toàn hệ thống',
                upload: 'Đăng ảnh',
                api: 'API',
                comment: 'Bình luận',
                edit: 'Chỉnh sửa',
                all: 'Tất cả phạm vi'
            };
            const scopeSummary = appliedScopes.map(s => scopeLabelMap[s] || s).join(', ');
            let msg;
            if (action === 'ban') {
                msg = isGlobalBanNow
                    ? 'Đã cấm toàn hệ thống, lưu IP vào CSDL và cập nhật Cloudflare WAF thành công!'
                    : `Đã áp dụng lệnh cấm (${scopeSummary}) thành công!`;
            } else {
                msg = isGlobalUnbanNow
                    ? 'Đã gỡ cấm toàn hệ thống và cập nhật Cloudflare WAF thành công!'
                    : `Đã gỡ cấm (${scopeSummary}) thành công!`;
            }

            return jsonRes({
                success: true,
                message: msg,
                ban_status: banStatus
            }, 200);
        }

        if (action === 'delete_user') {
            if (!isManager) return jsonRes({ success: false, error: 'Chỉ Quản lý (Manager) mới có quyền xóa tài khoản.' }, 403);
            if (targetUserId === user.id) return jsonRes({ success: false, error: 'Không thể tự xóa tài khoản của chính mình.' }, 400);

            await Promise.all([
                supabaseAdmin.from('photos').update({ uploader_id: null }).eq('uploader_id', targetUserId),
                supabaseAdmin.from('photo_comments').update({ user_id: null }).eq('user_id', targetUserId),
                supabaseAdmin.from('edit_requests').update({ requester_id: null }).eq('requester_id', targetUserId)
            ]);

            const { error: deleteErr } = await supabaseAdmin.rpc('rpc_admin_delete_user', { p_id: targetUserId });
            if (deleteErr) throw deleteErr;

            await supabaseAdmin.from('admin_audit_logs').insert({
                admin_id: user.id,
                action_type: 'delete_user',
                target_id: targetUserId,
                details: '{}'
            });

            return jsonRes({ success: true, message: 'Đã xóa tài khoản vĩnh viễn (các ảnh đã tải lên vẫn được giữ lại)!' }, 200);
        }

        if (action === 'update_subroles') {
            if (!isManager) return jsonRes({ success: false, error: 'Chỉ Quản lý (Manager) mới có quyền cập nhật subroles.' }, 403);
            if (!Array.isArray(body.newSubroles) || body.newSubroles.length > 20) {
                return jsonRes({ success: false, error: 'Danh sách subroles không hợp lệ.' }, 400);
            }
            const cleanSubroles = [...new Set(body.newSubroles
                .filter(s => typeof s === 'string')
                .map(s => s.trim().slice(0, 40))
                .filter(Boolean))];

            const { error: profileError } = await supabaseAdmin.from('profiles').update({ subroles: cleanSubroles }).eq('id', targetUserId);
            if (profileError) throw profileError;

            await supabaseAdmin.from('admin_audit_logs').insert({
                admin_id: user.id,
                action_type: 'update_subroles',
                target_id: targetUserId,
                details: JSON.stringify({ subroles: cleanSubroles })
            });

            return jsonRes({ success: true, message: 'Cập nhật subroles thành công!' }, 200);
        }

        if (action === 'update_user' || !action) {
            const updates = {};
            if (newUsername !== undefined) {
                if (typeof newUsername !== 'string' || newUsername.trim().length < 2 || newUsername.trim().length > 40) {
                    return jsonRes({ success: false, error: 'Tên người dùng không hợp lệ (2-40 ký tự).' }, 400);
                }
                updates.username = newUsername.trim();
            }
            if (newRole !== undefined) {
                const normalizedRole = String(newRole).trim().toLowerCase();
                if (!ALLOWED_ROLES.has(normalizedRole)) {
                    return jsonRes({ success: false, error: 'Vai trò không hợp lệ.' }, 400);
                }
                if (!isManager && normalizedRole !== 'user') {
                    return jsonRes({ success: false, error: 'Chỉ Quản lý (Manager) mới có quyền cấp vai trò Kiểm duyệt hoặc Quản lý.' }, 403);
                }
                updates.role = normalizedRole;
            }
            if (Object.keys(updates).length > 0) {
                const { error: profileError } = await supabaseAdmin.from('profiles').update(updates).eq('id', targetUserId);
                if (profileError) throw profileError;
            }

            if (newEmail || newPass) {
                if (!isManager) {
                    return jsonRes({ success: false, error: 'Chỉ Quản lý (Manager) mới có quyền đổi email/mật khẩu tài khoản khác.' }, 403);
                }
                const cleanEmail = newEmail ? String(newEmail).trim().toLowerCase() : null;
                if (cleanEmail && (!EMAIL_RE.test(cleanEmail) || cleanEmail.length > 254)) {
                    return jsonRes({ success: false, error: 'Email mới không hợp lệ.' }, 400);
                }
                const cleanPass = newPass ? String(newPass) : null;
                if (cleanPass && (cleanPass.length < 8 || cleanPass.length > 128)) {
                    return jsonRes({ success: false, error: 'Mật khẩu mới phải từ 8 đến 128 ký tự.' }, 400);
                }
                const { error: authUpErr } = await supabaseAdmin.rpc('rpc_admin_update_user', {
                    p_id: targetUserId,
                    p_email: cleanEmail,
                    p_password: cleanPass
                });
                if (authUpErr) throw authUpErr;
            }

            await supabaseAdmin.from('admin_audit_logs').insert({
                admin_id: user.id,
                action_type: 'update_user',
                target_id: targetUserId,
                details: JSON.stringify({ ...updates, changedEmail: Boolean(newEmail), changedPass: Boolean(newPass) })
            });

            return jsonRes({ success: true, message: 'Cập nhật user thành công!' }, 200);
        }

        return jsonRes({ success: false, error: 'Hành động không hợp lệ.' }, 400);
    } catch (error) {
        console.error('[Manager Error]:', error);
        return jsonRes({ success: false, error: 'Đã xảy ra lỗi hệ thống khi xử lý yêu cầu quản lý.' }, 500);
    }
}
