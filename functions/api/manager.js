import { createClient } from '@supabase/supabase-js';
import {
    validateOriginAndReferer,
    getBearerToken,
    isBannedProfile,
    isValidIp,
    UUID_RE,
    SNOWFLAKE_RE,
    EMAIL_RE,
    jsonRes,
    INTERNAL_SB_OPTS
} from '../../src/api-security.js';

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

        // 1b. Manager-only Support / Report Tickets (stored in edit_requests with license_plate = 'SUPPORT_TICKET')
        if (action === 'get_support_tickets') {
            if (!isManager) return jsonRes({ success: false, error: 'Chỉ Quản lý (Manager) mới có quyền xem yêu cầu hỗ trợ.' }, 403);
            const { data: rows, error } = await supabaseAdmin
                .from('edit_requests')
                .select('id, requester_id, license_plate, new_data, status, created_at')
                .eq('license_plate', 'SUPPORT_TICKET')
                .order('created_at', { ascending: false })
                .limit(250);
            if (error) {
                console.error('[Manager get_support_tickets error]:', error.message);
                return jsonRes({ success: false, error: 'Không thể tải danh sách yêu cầu hỗ trợ.' }, 500);
            }
            const tickets = Array.isArray(rows) ? rows : [];
            const requesterIds = [...new Set(tickets.map(t => t.requester_id).filter(Boolean))];
            const userMap = {};
            if (requesterIds.length > 0) {
                const { data: profs } = await supabaseAdmin
                    .from('profiles')
                    .select('id, username, avatar_url')
                    .in('id', requesterIds);
                (profs || []).forEach(p => { userMap[p.id] = p; });
            }
            const enriched = tickets.map(t => ({
                ...t,
                requester_profile: t.requester_id ? (userMap[t.requester_id] || null) : null
            }));
            return jsonRes({ success: true, tickets: enriched }, 200);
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
                .select('id, license_plate, new_data')
                .eq('id', ticketDbId)
                .maybeSingle();
            if (fetchErr || !existing || existing.license_plate !== 'SUPPORT_TICKET') {
                return jsonRes({ success: false, error: 'Không tìm thấy yêu cầu hỗ trợ này.' }, 404);
            }

            const { data: mgrProf } = await supabaseAdmin.from('profiles').select('username').eq('id', user.id).maybeSingle();
            const mergedData = {
                ...(existing.new_data && typeof existing.new_data === 'object' ? existing.new_data : {}),
                admin_note: managerReply || (existing.new_data?.admin_note || ''),
                manager_reply: managerReply || (existing.new_data?.manager_reply || ''),
                resolved_by: mgrProf?.username || 'Manager',
                resolved_at: nextStatus === 'pending' ? null : new Date().toISOString()
            };

            const { error: updErr } = await supabaseAdmin
                .from('edit_requests')
                .update({ status: nextStatus, new_data: mergedData })
                .eq('id', ticketDbId);
            if (updErr) throw updErr;

            await supabaseAdmin.from('admin_audit_logs').insert({
                admin_id: user.id,
                action_type: 'resolve_support_ticket',
                target_id: String(ticketDbId),
                details: JSON.stringify({ ticket_id: mergedData.ticket_id || '', status: nextStatus, reply: managerReply.slice(0, 300) })
            });

            return jsonRes({ success: true, message: 'Đã cập nhật trạng thái yêu cầu hỗ trợ!' }, 200);
        }

        // All remaining actions require a valid targetUserId UUID & separation-of-duties check
        if (!targetUserId || !UUID_RE.test(String(targetUserId))) {
            return jsonRes({ success: false, error: 'targetUserId không hợp lệ.' }, 400);
        }

        const { data: targetProfile } = await supabaseAdmin
            .from('profiles')
            .select('role, known_ips, discord_custom_role_id')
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
            const cleanReason = typeof reason === 'string' ? reason.trim().slice(0, 300) : '';
            const banStatus = action === 'ban'
                ? { banned: true, reason: cleanReason || 'Không có lý do' }
                : { banned: false, reason: '' };

            const updateData = { ban_status: banStatus };
            if (action === 'ban') {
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
            }

            const { error: banError } = await supabaseAdmin.from('profiles').update(updateData).eq('id', targetUserId);
            if (banError) throw banError;

            const validIps = (Array.isArray(targetProfile.known_ips) ? targetProfile.known_ips : []).filter(isValidIp);
            if (validIps.length > 0) {
                if (action === 'ban') {
                    const banReason = `Tài khoản ID ${targetUserId} bị cấm: ${cleanReason}`.slice(0, 200);
                    await supabaseAdmin.from('banned_ips').upsert(
                        validIps.map(ip => ({ ip, reason: banReason })),
                        { onConflict: 'ip' }
                    );
                    await Promise.allSettled(validIps.map(ip => cfBanIp(ip, banReason, env)));
                } else {
                    // Only remove IPs tagged to this exact userId (avoids unbanning shared CGNAT IPs of other banned users)
                    await supabaseAdmin.from('banned_ips').delete().like('reason', `Tài khoản ID ${targetUserId} bị cấm:%`);
                    const { data: stillBanned } = await supabaseAdmin.from('banned_ips').select('ip').in('ip', validIps);
                    const stillSet = new Set((stillBanned || []).map(r => r.ip));
                    await Promise.allSettled(validIps.filter(ip => !stillSet.has(ip)).map(ip => cfUnbanIp(ip, env)));
                }
            }

            await supabaseAdmin.from('admin_audit_logs').insert({
                admin_id: user.id,
                action_type: action === 'ban' ? 'ban_user' : 'unban_user',
                target_id: targetUserId,
                details: JSON.stringify({ reason: cleanReason })
            });

            return jsonRes({
                success: true,
                message: action === 'ban'
                    ? 'Đã cấm tài khoản, lưu IP vào CSDL và cập nhật Cloudflare WAF thành công!'
                    : 'Đã gỡ cấm tài khoản và gỡ Cloudflare WAF thành công!'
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
