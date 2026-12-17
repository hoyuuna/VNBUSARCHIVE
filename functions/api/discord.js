import { createClient } from '@supabase/supabase-js';
import { Resend } from 'resend';
import {
    validateOriginAndReferer,
    getBearerToken,
    getClientIp,
    isBannedProfile,
    escapeHtmlAttr,
    sanitizeDiscordMentions,
    verifyTurnstileToken,
    SNOWFLAKE_RE,
    EMAIL_RE,
    jsonRes,
    INTERNAL_SB_OPTS
} from '../../src/api-security.js';

const generateTicketId = () => {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    const bytes = new Uint8Array(6);
    crypto.getRandomValues(bytes);
    let result = '';
    for (let i = 0; i < 6; i++) result += chars.charAt(bytes[i] % chars.length);
    return result;
};

const escapeHtml = escapeHtmlAttr;
const sanitizeMentions = sanitizeDiscordMentions;

// Per-isolate caches & rate limits for ip-api.com and contact emails
const _ipGeoCache = new Map();
const _contactRate = new Map();
function allowContact(ip, maxReq = 3, windowMs = 600000) {
    const key = ip || 'unknown';
    const now = Date.now();
    const e = _contactRate.get(key);
    if (!e || now > e.resetAt) {
        _contactRate.set(key, { count: 1, resetAt: now + windowMs });
        return true;
    }
    e.count += 1;
    return e.count <= maxReq;
}

const buildContactEmailHtml = ({ name, ticketId, supportType, message, showViewRequestBtn = true }) => {
    const safeName = escapeHtml(name);
    const safeTicketId = escapeHtml(ticketId);
    const safeSupportType = escapeHtml(supportType);
    const safeMessage = escapeHtml(message);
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
    <title>Thông tin hỗ trợ của bạn đã được gửi - VNBUSARCHIVE</title>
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
        }
    </style>
</head>
<body style="margin:0; padding:0; background-color:#09090b; color:#fafafa; font-family:'Be Vietnam Pro', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif;">
    <div style="display:none; max-height:0; overflow:hidden; mso-hide:all; font-size:1px; line-height:1px; color:#09090b;">
        VNBUSARCHIVE đã tiếp nhận yêu cầu hỗ trợ #${safeTicketId} của bạn.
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
                                                Yêu cầu hỗ trợ đã được tiếp nhận
                                            </h1>
                                            <p style="margin:0 0 16px 0; font-size:14px; line-height:1.7; color:#d4d4d8;">
                                                Xin chào <strong style="color:#fafafa; font-weight:600;">${safeName}</strong>, cảm ơn bạn đã liên hệ với VNBUSARCHIVE. Dưới đây là bản tóm tắt thông tin bạn đã gửi:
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
                                                        <td style="padding:12px 14px; width:34%; font-size:12px; color:#a1a1aa; vertical-align:top;">Nội dung</td>
                                                        <td style="padding:12px 14px; font-size:13px; line-height:1.65; color:#e4e4e7; white-space:pre-wrap; word-break:break-word;">${safeMessage}</td>
                                                    </tr>
                                                </table>
                                            </div>

                                            <div style="margin-bottom:16px; background-color:#23180a; border:1px solid #713f12; border-radius:12px; padding:14px 16px;">
                                                <p style="margin:0 0 6px 0; font-size:12px; line-height:1.6; color:#fef08a;">
                                                    <strong>Lưu ý:</strong> Đây là email tự động xác nhận yêu cầu hỗ trợ từ VNBUSARCHIVE. Nếu bạn không phải người gửi yêu cầu này, vui lòng phản hồi qua địa chỉ email bên dưới kèm theo <strong>Mã yêu cầu (ID)</strong> để xác nhận hủy.
                                                </p>
                                                <p style="margin:0; font-size:12px; line-height:1.6; color:#fef08a;">
                                                    Vui lòng <strong>KHÔNG</strong> tạo trùng lặp nhiều yêu cầu. Nếu cần bổ sung thông tin hoặc chỉnh sửa, hãy gửi email tới địa chỉ bên dưới kèm theo <strong>Mã yêu cầu (ID)</strong>.
                                                </p>
                                            </div>

                                            <p style="margin:0${showViewRequestBtn ? ' 0 20px 0' : ''}; font-size:12px; line-height:1.65; color:#a1a1aa;">
                                                Các yêu cầu đơn giản có thể sẽ không nhận được email phản hồi riêng, nhưng đội ngũ vẫn tiến hành tiếp nhận và xử lý đầy đủ như thông thường.
                                            </p>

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

async function handleNewsOrHelp(request, env) {
    const url = new URL(request.url);
    const token = env.DISCORD_BOT_TOKEN;
    const type = url.searchParams.get('type') === 'help' ? 'help' : 'news';
    const channelId = type === 'help' ? env.DISCORD_HELP_CHANNEL_ID : env.DISCORD_CHANNEL_ID;
    const id = url.searchParams.get('id');

    const requiredEnv = type === 'help'
        ? ['DISCORD_BOT_TOKEN', 'DISCORD_HELP_CHANNEL_ID']
        : ['DISCORD_BOT_TOKEN', 'DISCORD_CHANNEL_ID'];
    const missingEnv = requiredEnv.filter((name) => !env[name]);

    if (!token || !channelId) {
        return jsonRes({ error: 'Server configuration error' }, 500);
    }
    if (id && !SNOWFLAKE_RE.test(id)) {
        return jsonRes({ error: 'Invalid message ID' }, 400);
    }

    try {
        let fetchUrl = `https://discord.com/api/v10/channels/${channelId}/messages`;
        if (id) {
            fetchUrl += `/${encodeURIComponent(id)}`;
        } else {
            fetchUrl += `?limit=${type === 'help' ? 12 : 10}`;
        }

        const response = await fetch(fetchUrl, {
            headers: { Authorization: `Bot ${token}` }
        });

        if (!response.ok) {
            throw new Error(`Discord API error: ${response.status}`);
        }

        const rawData = await response.json();
        const messages = Array.isArray(rawData) ? rawData : [rawData];

        const formattedData = messages.map((msg) => {
            let text = msg.content || '';

            text = text.replace(/<a?:(\w+):\d+>/g, ':$1:');
            text = text.replace(/<@!?\d+>/g, '@user');
            text = text.replace(/<#[^>]+>/g, '#kênh');
            text = text.replace(/<@&\d+>/g, '@role');

            const lines = text.split('\n').map((line) => line.trim()).filter((line) => line.length > 0);

            let title = type === 'help' ? 'Hướng dẫn' : 'Thông báo hệ thống';
            if (lines.length > 0) {
                title = lines[0].replace(/[*_#]/g, '').trim();
                if (title.length > 70) title = `${title.substring(0, 70)}...`;
            }

            let fullContent = text;
            if (msg.attachments && msg.attachments.length > 0) {
                msg.attachments.forEach((att) => {
                    if (att.content_type && att.content_type.startsWith('image/')) {
                        fullContent += `\n\n![${att.filename}](${att.url})`;
                    }
                });
            }

            const dateObj = new Date(msg.timestamp);
            const dateStr = dateObj.toLocaleDateString('vi-VN', {
                day: '2-digit',
                month: '2-digit',
                year: 'numeric'
            });

            const firstLine = lines[0] || '';
            let summaryRaw = firstLine ? text.replace(firstLine, '').replace(/\n/g, ' ').trim() : text.replace(/\n/g, ' ').trim();

            let summary = summaryRaw.substring(0, 150);
            if (summaryRaw.length > 150) summary += '...';

            const author = msg.author || {};
            const authorName = author.global_name || author.username || 'Ban Quản Trị';
            const avatarExtension = author.avatar?.startsWith('a_') ? 'gif' : 'png';
            const authorAvatar = author.id && author.avatar
                ? `https://cdn.discordapp.com/avatars/${author.id}/${author.avatar}.${avatarExtension}?size=128`
                : 'https://files.catbox.moe/zzh1q1.png';

            return {
                id: msg.id,
                title,
                summary: summary || 'Nhấn để xem chi tiết...',
                date: dateStr,
                content: fullContent,
                authorName,
                authorAvatar
            };
        });

        return new Response(JSON.stringify(id ? formattedData[0] : formattedData), {
            status: 200,
            headers: {
                'Content-Type': 'application/json; charset=utf-8',
                'Cache-Control': 'public, max-age=180, s-maxage=300, stale-while-revalidate=600'
            }
        });
    } catch (error) {
        console.error('API Error:', error);
        return new Response(JSON.stringify({ error: "Đã xảy ra lỗi hệ thống, vui lòng thử lại sau" }), { status: 500, headers: { 'Content-Type': 'application/json' }});
    }
}

async function handleRoleClaim(request, env) {
    const ROLE_MAP = {
        1: '1519296926477058203',
        50: '1506239795175620728',
        100: '1505158627747561482',
        200: '1505158752372920320',
        500: '1505158986725462078',
        1000: '1505159111686488164'
    };
    const CUSTOM_ROLE_ANCHOR = '1457222204344238110';

    const token = getBearerToken(request);
    if (!token) return jsonRes({ error: 'Unauthorized' }, 401);

    const supabaseUrl = env.SUPABASE_URL;
    const supabaseServiceKey = env.SUPABASE_SERVICE_ROLE_KEY;
    if (!supabaseUrl || !supabaseServiceKey) return jsonRes({ error: 'Lỗi cấu hình máy chủ.' }, 500);
    const supabase = createClient(supabaseUrl, supabaseServiceKey, INTERNAL_SB_OPTS);

    try {
        const { data: { user }, error: authError } = await supabase.auth.getUser(token);
        if (authError || !user) return jsonRes({ error: 'Invalid token' }, 401);

        const { data: callerProfile } = await supabase
            .from('profiles')
            .select('ban_status, discord_custom_role_id')
            .eq('id', user.id)
            .maybeSingle();
        if (isBannedProfile(callerProfile)) return jsonRes({ error: 'Tài khoản của bạn đã bị cấm.' }, 403);

        const discordIdentity = user.identities?.find(id => id.provider === 'discord');
        if (!discordIdentity) {
            return jsonRes({ linked: false, inServer: false, claimedRoles: [] }, 200);
        }

        const discordUserId = String(discordIdentity.identity_data?.provider_id || discordIdentity.id || '');
        if (!SNOWFLAKE_RE.test(discordUserId)) {
            return jsonRes({ linked: false, inServer: false, claimedRoles: [] }, 200);
        }

        const guildId = env.DISCORD_GUILD_ID;
        const botToken = env.DISCORD_BOT_TOKEN;

        const discordRes = await fetch(`https://discord.com/api/v10/guilds/${guildId}/members/${discordUserId}`, {
            headers: { 'Authorization': `Bot ${botToken}` }
        });

        if (discordRes.status === 404) {
            return new Response(JSON.stringify({ linked: true, inServer: false, claimedRoles: [] }), { status: 200, headers: { 'Content-Type': 'application/json' }});
        }
        if (!discordRes.ok) throw new Error('Lỗi khi gọi Discord API');

        const memberData = await discordRes.json();
        const currentRoles = memberData.roles || [];

        const body = await request.json();
        const { action, tier, customName, customColor } = body;

        if (action === 'status') {
            const { data: profile } = await supabase.from('profiles').select('discord_custom_role_id').eq('id', user.id).single();
            let customRoleDetails = null;

            if (profile?.discord_custom_role_id) {
                try {
                    const rolesRes = await fetch(`https://discord.com/api/v10/guilds/${guildId}/roles`, {
                        headers: { 'Authorization': `Bot ${botToken}` }
                    });
                    if (rolesRes.ok) {
                        const roles = await rolesRes.json();
                        const role = roles.find(r => r.id === profile.discord_custom_role_id);
                        if (role) {
                            customRoleDetails = {
                                name: role.name,
                                color: '#' + role.color.toString(16).padStart(6, '0')
                            };
                        }
                    }
                } catch (e) {
                    console.error('Lỗi khi lấy thông tin custom role:', e);
                }
            }

            return new Response(JSON.stringify({
                linked: true,
                inServer: true,
                claimedRoles: currentRoles,
                customRoleId: profile?.discord_custom_role_id || null,
                customRoleDetails
            }), { status: 200, headers: { 'Content-Type': 'application/json' }});
        }

        const { count, error: countError } = await supabase
            .from('photos')
            .select('*', { count: 'exact', head: true })
            .eq('uploader_id', user.id)
            .eq('status', 'approved');

        if (countError) throw countError;

        if (tier === 2000 && action === 'claim') {
            if (typeof customName !== 'string' || customName.trim().length < 2 || customName.trim().length > 100) {
                return jsonRes({ error: 'Tên Role phải từ 2-100 ký tự.' }, 400);
            }
            if (typeof customColor !== 'string' || !/^#[0-9A-F]{6}$/i.test(customColor)) {
                return jsonRes({ error: 'Mã màu Hex không hợp lệ.' }, 400);
            }
            if ((count || 0) < 2000) {
                return jsonRes({ error: 'Bạn cần 2000 ảnh để tạo Custom Role.' }, 400);
            }

            const colorInt = parseInt(customColor.replace('#', ''), 16);
            const existingRoleId = callerProfile?.discord_custom_role_id ? String(callerProfile.discord_custom_role_id) : '';
            if (existingRoleId && SNOWFLAKE_RE.test(existingRoleId)) {
                const updateRes = await fetch(`https://discord.com/api/v10/guilds/${guildId}/roles/${existingRoleId}`, {
                    method: 'PATCH',
                    headers: { 'Authorization': `Bot ${botToken}`, 'Content-Type': 'application/json' },
                    body: JSON.stringify({ name: customName.trim(), color: colorInt })
                });
                if (!updateRes.ok) throw new Error('Không thể cập nhật Custom Role Discord.');
                return jsonRes({ success: true, message: 'Đã cập nhật Custom Role thành công!' }, 200);
            } else {
                const createRes = await fetch(`https://discord.com/api/v10/guilds/${guildId}/roles`, {
                    method: 'POST',
                    headers: { 'Authorization': `Bot ${botToken}`, 'Content-Type': 'application/json' },
                    body: JSON.stringify({ name: customName, color: colorInt, hoist: true })
                });
                if (!createRes.ok) throw new Error('Không thể tạo Role Discord.');
                const newRole = await createRes.json();

                const rolesRes = await fetch(`https://discord.com/api/v10/guilds/${guildId}/roles`, {
                    headers: { 'Authorization': `Bot ${botToken}` }
                });
                const roles = await rolesRes.json();
                const anchorRole = roles.find(r => r.id === CUSTOM_ROLE_ANCHOR);

                if (anchorRole) {
                    await fetch(`https://discord.com/api/v10/guilds/${guildId}/roles`, {
                        method: 'PATCH',
                        headers: { 'Authorization': `Bot ${botToken}`, 'Content-Type': 'application/json' },
                        body: JSON.stringify([{ id: newRole.id, position: Math.max(1, anchorRole.position - 1) }])
                    });
                }

                await fetch(`https://discord.com/api/v10/guilds/${guildId}/members/${discordUserId}/roles/${newRole.id}`, {
                    method: 'PUT',
                    headers: { 'Authorization': `Bot ${botToken}` }
                });

                await supabase.from('profiles').update({ discord_custom_role_id: newRole.id }).eq('id', user.id);

                return new Response(JSON.stringify({ success: true, message: 'Đã tạo và cấp Custom Role thành công!' }), { status: 200, headers: { 'Content-Type': 'application/json' }});
            }
        }

        if (tier === 2000 && action === 'delete') {
            const existingRoleId = callerProfile?.discord_custom_role_id ? String(callerProfile.discord_custom_role_id) : '';
            const protectedIds = new Set([...Object.values(ROLE_MAP), CUSTOM_ROLE_ANCHOR]);
            if (existingRoleId && SNOWFLAKE_RE.test(existingRoleId) && !protectedIds.has(existingRoleId)) {
                if ((count || 0) < 2000) {
                    return jsonRes({ error: 'Bạn không đủ điều kiện thao tác Custom Role.' }, 403);
                }
                const deleteRes = await fetch(`https://discord.com/api/v10/guilds/${guildId}/roles/${existingRoleId}`, {
                    method: 'DELETE',
                    headers: { 'Authorization': `Bot ${botToken}` }
                });
                if (!deleteRes.ok) console.error('Lỗi xóa role Discord:', deleteRes.status);
                await supabase.from('profiles').update({ discord_custom_role_id: null }).eq('id', user.id);
                return jsonRes({ success: true, message: 'Đã xóa Custom Role thành công!' }, 200);
            }
            return jsonRes({ error: 'Bạn không có Custom Role để xóa.' }, 400);
        }

        const tierNum = Number(tier);
        if (action === 'claim' && Number.isInteger(tierNum) && Object.prototype.hasOwnProperty.call(ROLE_MAP, tierNum)) {
            const roleId = ROLE_MAP[tierNum];
            if (currentRoles.includes(roleId)) {
                return jsonRes({ error: 'Bạn đã nhận phần thưởng này rồi!' }, 400);
            }
            if ((count || 0) < tierNum) {
                return jsonRes({ error: `Bạn cần ${tierNum} ảnh đã duyệt. Hiện tại bạn có ${count || 0} ảnh.` }, 400);
            }

            const addRoleRes = await fetch(`https://discord.com/api/v10/guilds/${guildId}/members/${discordUserId}/roles/${roleId}`, {
                method: 'PUT',
                headers: { 'Authorization': `Bot ${botToken}` }
            });

            if (!addRoleRes.ok) throw new Error('Bot không thể thêm Role (Hãy kiểm tra phân quyền Role Hierarchy trong Server).');

            return new Response(JSON.stringify({ success: true, message: `Đã cấp Role ${tier}+ ảnh thành công!` }), { status: 200, headers: { 'Content-Type': 'application/json' }});
        }

        return new Response(JSON.stringify({ error: 'Hành động không hợp lệ' }), { status: 400, headers: { 'Content-Type': 'application/json' }});

    } catch (err) {
        console.error("Discord Role API Error:", err);
        return new Response(JSON.stringify({ error: "Đã xảy ra lỗi hệ thống, vui lòng thử lại sau" }), { status: 500, headers: { 'Content-Type': 'application/json' }});
    }
}

async function checkGuestNetworkViaIpApi(request) {
    const clientIp = getClientIp(request);
    if (!clientIp || clientIp === '127.0.0.1' || clientIp === '::1') {
        return { ok: true, skippedLocal: true, geo: null };
    }

    const cached = _ipGeoCache.get(clientIp);
    if (cached && Date.now() < cached.expiresAt) return cached.result;

    const fields = 'status,message,country,countryCode,regionName,city,isp,org,as,mobile,proxy,hosting,query';
    const rateLimitMsg = 'Đã hết lượt báo cáo ẩn danh hoặc tạm thời không thể xác minh địa chỉ IP. Vui lòng tạo tài khoản / đăng nhập để tiếp tục hoặc thử lại sau.';
    let ipApiRes;
    try {
        // shortcut: ip-api.com free tier is HTTP-only; cached 10 min per IP to prevent quota DoS (45 req/min)
        ipApiRes = await fetch(`http://ip-api.com/json/${encodeURIComponent(clientIp)}?fields=${fields}`);
    } catch {
        return { ok: false, reason: rateLimitMsg };
    }
    if (ipApiRes.status === 429 || !ipApiRes.ok) return { ok: false, reason: rateLimitMsg };
    const geo = await ipApiRes.json().catch(() => null);
    if (!geo || geo.status !== 'success') return { ok: false, reason: rateLimitMsg };

    const reasons = [];
    if (geo.mobile) reasons.push('đang dùng mạng di động (3G/4G/5G)');
    if (geo.proxy) reasons.push('đang dùng Proxy / VPN / Tor');
    if (geo.hosting) reasons.push('đang dùng mạng máy chủ / Hosting');

    const result = reasons.length > 0
        ? {
            ok: false,
            isMobile: Boolean(geo.mobile),
            isProxy: Boolean(geo.proxy),
            isHosting: Boolean(geo.hosting),
            reason: `Không đủ điều kiện mạng. Hệ thống phát hiện bạn ${reasons.join(' / ')}. Yêu cầu sử dụng mạng Wi-Fi / Internet cố định tại nhà hoặc đăng nhập tài khoản để gửi báo cáo.`,
            geo
        }
        : { ok: true, geo };

    if (_ipGeoCache.size > 1000) _ipGeoCache.clear();
    _ipGeoCache.set(clientIp, { result, expiresAt: Date.now() + 600000 });
    return result;
}

async function getAuthenticatedUser(request, env) {
    const token = getBearerToken(request);
    if (!token || !env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) return null;
    try {
        const supabase = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, INTERNAL_SB_OPTS);
        const { data: { user }, error } = await supabase.auth.getUser(token);
        if (error || !user) return null;
        const { data: prof } = await supabase.from('profiles').select('username').eq('id', user.id).maybeSingle();
        return { ...user, verifiedUsername: prof?.username || 'Thành viên' };
    } catch {
        return null;
    }
}

async function handleContactNetworkCheck(request, env) {
    const authUser = await getAuthenticatedUser(request, env);
    if (authUser) {
        return new Response(JSON.stringify({ eligible: true, isGuest: false }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' }
        });
    }
    const netCheck = await checkGuestNetworkViaIpApi(request);
    return new Response(JSON.stringify({
        eligible: netCheck.ok,
        isGuest: true,
        reason: netCheck.reason || null
    }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
    });
}

async function handleContactSubmit(request, env, body) {
    const clientIp = getClientIp(request);
    if (!allowContact(clientIp, 3, 600000)) {
        return jsonRes({ error: 'Bạn đã gửi quá nhiều yêu cầu liên hệ. Vui lòng thử lại sau 10 phút.' }, 429);
    }

    const topic = typeof body.topic === 'string' ? body.topic : 'other';
    const description = typeof body.description === 'string' ? body.description.trim().slice(0, 2000) : '';
    const contactMethod = typeof body.contactMethod === 'string' ? body.contactMethod.slice(0, 40) : '';
    const contactInfo = typeof body.contactInfo === 'string' ? body.contactInfo.trim().slice(0, 200) : '';
    const captcha = body.captcha;
    const photoId = body.photoId ? String(body.photoId).trim().slice(0, 300) : '';
    const externalLink = typeof body.externalLink === 'string' ? body.externalLink.trim().slice(0, 500) : '';
    const originalWork = typeof body.originalWork === 'string' ? body.originalWork.trim().slice(0, 500) : '';
    const legalName = typeof body.legalName === 'string' ? body.legalName.trim().slice(0, 120) : '';
    const copyrightType = body.copyrightType === 'external' ? 'external' : 'internal';

    const authUser = await getAuthenticatedUser(request, env);
    // Use server-verified identity (prevents user/admin impersonation in tickets)
    const userId = authUser ? authUser.id : null;
    const userName = authUser ? authUser.verifiedUsername : 'Khách (Chưa đăng nhập)';

    let guestGeo = null;
    if (!authUser) {
        const netCheck = await checkGuestNetworkViaIpApi(request);
        if (!netCheck.ok) {
            return jsonRes({ error: netCheck.reason, networkBlocked: true }, 403);
        }
        guestGeo = netCheck.geo || null;
    }

    // 1. Validate CAPTCHA with remoteip
    if (!captcha) return jsonRes({ error: 'Thiếu mã Captcha.' }, 400);
    const cap = await verifyTurnstileToken(captcha, env, clientIp);
    if (cap.misconfigured) return jsonRes({ error: 'Lỗi cấu hình máy chủ.' }, 500);
    if (!cap.ok) return jsonRes({ error: 'Captcha không hợp lệ hoặc đã hết hạn.' }, 400);

    // 2. Chuyển đổi ID Kênh và Màu sắc theo chủ đề
    const reportChannelId = env.DISCORD_REPORT_CHANNEL_ID;
    if (!reportChannelId) return new Response(JSON.stringify({ error: 'Thiếu config kênh Report' }), { status: 500 });

    const TOPIC_CONFIG = {
        'privacy': { title: 'Khiếu nại quyền riêng tư', color: 0xff0000 },
        'bug': { title: 'Báo cáo lỗi hệ thống', color: 0xff4444 }, 
        'scam': { title: 'Báo cáo lừa đảo / Hành vi xấu', color: 0xff4444 }, 
        'copyright': { title: 'Báo cáo vi phạm bản quyền ảnh', color: 0xffaa00 }, 
        'report_violation': { title: 'Báo cáo ảnh / bình luận / hồ sơ vi phạm', color: 0xff4444 },
        'policy_violation': { title: 'Báo cáo sử dụng ảnh sai mục đích', color: 0xffaa00 },
        'bad_photo': { title: 'Tôi thấy có ảnh chưa đạt chuẩn', color: 0xff8800 },
        'appeal': { title: 'Thắc mắc kiểm duyệt / Kháng cáo ảnh từ chối', color: 0x00ccff }, 
        'account': { title: 'Hỗ trợ / Kháng cáo về tài khoản', color: 0x00ccff },
        'general': { title: 'Hỗ trợ chung', color: 0x999999 }, 
        'contribution': { title: 'Đóng góp chung', color: 0x999999 },
        'other': { title: 'Vấn đề khác', color: 0x999999 }
    };
    
    const config = Object.prototype.hasOwnProperty.call(TOPIC_CONFIG, topic) ? TOPIC_CONFIG[topic] : TOPIC_CONFIG['other'];

    // 3. Xây dựng nội dung RAW chuẩn thứ tự người dùng nhập trên form (Có in đậm tiêu đề và xuống dòng dễ nhìn)
    const isAccountEmail = Boolean(authUser && contactMethod === 'account_email' && authUser.email);
    const ticketId = generateTicketId();
    const requesterStr = isAccountEmail
        ? `${userName}/${userId}`
        : (authUser ? 'Ẩn danh (Email tùy chỉnh)' : `${userName}`);
    let rawText = `**ID Yêu Cầu:** #${ticketId}\n**Người yêu cầu:**\n${requesterStr}\n\n`;
    rawText += `**1. Chủ đề cần hỗ trợ \\***\n${config.title}\n\n`;

    if (topic === 'copyright') {
        const typeStr = (copyrightType === 'external') ? 'Ảnh trên nền tảng của tôi bị đăng trái luật lên nền tảng bên ngoài' : 'Ảnh của tôi bị đăng trái luật lên nền tảng';
        rawText += `**Hình thức vi phạm \\***\n${typeStr}\n\n`;
    }

    if (topic === 'privacy') {
        const privacyActionStr = (body.privacyAction === 'takedown') ? 'Đặt ảnh về riêng tư và xóa hoàn toàn khỏi hệ thống (ảnh sẽ được đặt về riêng tư ngay lập tức sau khi yêu cầu được tiếp nhận và sẽ chờ khiếu nại 7 ngày trước khi bị xóa hoàn toàn)' : 'Che mờ các khuôn mặt xuất hiện trong ảnh';
        rawText += `**Phương pháp xử lý \\***\n${privacyActionStr}\n\n`;
    }

    if (body.policyContent) {
        rawText += `**Link nội dung vi phạm \\***\n${body.policyContent}\n\n`;
    }

    if (photoId) {
        if (String(photoId).startsWith('user:')) {
            const uName = String(photoId).replace('user:', '');
            rawText += `**Hồ sơ User vi phạm \\***\nhttps://www.vnbusarchive.io.vn/user/${encodeURIComponent(uName)}\n\n`;
        } else {
            const titleStr = (topic === 'copyright' || topic === 'report_violation') ? 'Nội dung vi phạm \\*' : (topic === 'policy_violation' ? 'Tác phẩm trên VNBUSARCHIVE \\*' : 'Nội dung liên quan \\*');
            const photoLinks = String(photoId).split(',').map(id => id.trim()).filter(Boolean).map(id => `https://www.vnbusarchive.io.vn/photo/${encodeURIComponent(id)}`).join('\n');
            rawText += `**${titleStr}**\n${photoLinks}\n\n`;
        }
    } else if (externalLink) {
        try {
            const parsedUrl = new URL(externalLink);
            if (parsedUrl.protocol !== 'http:' && parsedUrl.protocol !== 'https:') throw new Error();
        } catch(e) {
            return new Response(JSON.stringify({ error: 'Đường dẫn liên kết ngoài không hợp lệ (Phải bắt đầu bằng http:// hoặc https://).' }), { status: 400, headers: { 'Content-Type': 'application/json' }});
        }
        let linkTitle = 'Nội dung liên quan \\*';
        if (topic === 'report_violation' || topic === 'copyright') linkTitle = 'Nội dung vi phạm \\*';
        rawText += `**${linkTitle}**\n${externalLink}\n\n`;
    }

    if (legalName) {
        rawText += `**Họ và tên hợp pháp \\***\n${legalName}\n\n`;
    }
    if (originalWork) {
        rawText += `**Minh chứng / Tác phẩm gốc của bạn \\***\n${originalWork}\n\n`;
    }

    if (topic !== 'privacy') {
        let descLabel = 'Mô tả chi tiết vấn đề \\*';
        if (topic === 'copyright' || topic === 'report_violation' || topic === 'policy_violation') descLabel = 'Mô tả chi tiết vi phạm \\*';
        else if (topic === 'appeal') descLabel = 'Lý do bạn cho rằng ảnh hợp lệ \\*';

        rawText += `**${descLabel}**\n${description}\n\n`;
    }

    const METHOD_NAMES = {
        'account_email': 'Email tài khoản',
        'custom_email': 'Email tùy chỉnh',
        'email': 'Email',
        'discord': 'Discord',
        'facebook': 'Facebook'
    };
    const methodName = Object.prototype.hasOwnProperty.call(METHOD_NAMES, contactMethod)
        ? METHOD_NAMES[contactMethod]
        : (contactMethod ? String(contactMethod).toUpperCase() : 'Khác');

    rawText += `**2. Phương thức nhận phản hồi \\***\n${methodName}\n${contactInfo}`;

    if (!authUser && guestGeo) {
        const locParts = [guestGeo.city, guestGeo.regionName, guestGeo.country].filter(Boolean).join(', ');
        rawText += `\n\n**3. Thông tin mạng (Guest - ip-api)**\n` +
            `IP: \`${guestGeo.query || 'N/A'}\`\n` +
            `Vị trí: ${locParts || 'N/A'} (${guestGeo.countryCode || 'N/A'})\n` +
            `ISP / Org: ${guestGeo.isp || 'N/A'} / ${guestGeo.org || 'N/A'}\n` +
            `AS: ${guestGeo.as || 'N/A'}\n` +
            `Mobile: ${guestGeo.mobile ? 'Có' : 'Không'} | Proxy: ${guestGeo.proxy ? 'Có' : 'Không'} | Hosting: ${guestGeo.hosting ? 'Có' : 'Không'}`;
    }

    const embed = {
        title: `🚨 [Ticket #${ticketId}] ${config.title}`,
        color: config.color,
        description: sanitizeMentions(rawText).slice(0, 4000),
        timestamp: new Date().toISOString()
    };

    const emailTarget = isAccountEmail ? authUser.email : contactInfo;
    if (!emailTarget || !EMAIL_RE.test(emailTarget)) {
        return jsonRes({
            error: 'Địa chỉ email nhận phản hồi không hợp lệ. Yêu cầu đã tự động bị hủy — vui lòng kiểm tra lại email và thử lại.',
            emailFailed: true
        }, 400);
    }

    // 4. Send to Discord FIRST so rejected/failed tickets never silently relay external emails
    const discordRes = await fetch(`https://discord.com/api/v10/channels/${reportChannelId}/messages`, {
        method: 'POST',
        headers: {
            'Authorization': `Bot ${env.DISCORD_BOT_TOKEN}`,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({ embeds: [embed], allowed_mentions: { parse: [] } })
    });

    if (!discordRes || !discordRes.ok) {
        console.error('Lỗi gửi Discord:', discordRes?.status);
        return jsonRes({ error: 'Không thể kết nối máy chủ hỗ trợ.' }, 502);
    }

    let discordMsgId = null;
    try {
        const discordPayload = await discordRes.json();
        discordMsgId = discordPayload?.id || null;
    } catch { /* ignore */ }

    const rollbackDiscordMessage = async () => {
        if (!discordMsgId) return;
        try {
            await fetch(`https://discord.com/api/v10/channels/${reportChannelId}/messages/${encodeURIComponent(discordMsgId)}`, {
                method: 'DELETE',
                headers: { 'Authorization': `Bot ${env.DISCORD_BOT_TOKEN}` }
            });
        } catch (delErr) {
            console.error('Không thể thu hồi tin nhắn Discord sau khi Resend lỗi:', delErr?.message || delErr);
        }
    };

    // 5. Send confirmation email via Resend. If Resend fails/rejects, automatically cancel the ticket
    // (rollback Discord message and skip DB insert).
    if (!env.RESEND_API_KEY) {
        await rollbackDiscordMessage();
        return jsonRes({
            error: 'Hệ thống gửi email xác nhận đang tạm gián đoạn. Yêu cầu đã tự động bị hủy — vui lòng thử lại sau.',
            emailFailed: true
        }, 503);
    }

    let sentEmailId = null;
    try {
        const resend = new Resend(env.RESEND_API_KEY);
        let userMsg = description || '';
        if (topic === 'copyright') {
            const typeStr = (copyrightType === 'external') ? 'Ảnh trên nền tảng của tôi bị đăng trái luật lên nền tảng bên ngoài' : 'Ảnh của tôi bị đăng trái luật lên nền tảng';
            userMsg = `Hình thức vi phạm: ${typeStr}\n\n${userMsg}`;
        }
        if (photoId) {
            if (photoId.startsWith('user:')) {
                userMsg = `Hồ sơ User liên quan: https://www.vnbusarchive.io.vn/user/${encodeURIComponent(photoId.slice(5))}\n\n${userMsg}`;
            } else {
                const titleStr = (topic === 'copyright' || topic === 'report_violation') ? 'Nội dung vi phạm' : 'Ảnh liên quan';
                const photoLinks = String(photoId).split(',').map(id => id.trim()).filter(Boolean).map(id => `https://www.vnbusarchive.io.vn/photo/${encodeURIComponent(id)}`).join('\n');
                userMsg = `${titleStr}:\n${photoLinks}\n\n${userMsg}`;
            }
        } else if (externalLink) {
            const titleStr = (topic === 'copyright' || topic === 'report_violation') ? 'Nội dung vi phạm' : 'Link liên quan';
            userMsg = `${titleStr}: ${externalLink}\n\n${userMsg}`;
        }
        if (legalName) userMsg += `\n\nHọ và tên hợp pháp: ${legalName}`;
        if (originalWork) userMsg += `\n\nMinh chứng / Tác phẩm gốc: ${originalWork}`;

        const emailHtml = buildContactEmailHtml({
            name: isAccountEmail ? authUser.verifiedUsername : 'bạn',
            ticketId: `#${ticketId}`,
            supportType: config.title,
            message: userMsg.slice(0, 3000),
            showViewRequestBtn: isAccountEmail
        });

        const emailRes = await resend.emails.send({
            from: 'VNBUSARCHIVE <noreply@vnbusarchive.io.vn>',
            to: [emailTarget],
            subject: `[Ticket #${ticketId}] Thông tin hỗ trợ của bạn đã được gửi - VNBUSARCHIVE`,
            html: emailHtml
        });

        if (!emailRes || emailRes.error || !emailRes.data?.id) {
            console.error('Lỗi gửi email Resend (tự động hủy yêu cầu):', emailRes?.error || 'No email ID returned');
            await rollbackDiscordMessage();
            return jsonRes({
                error: 'Không thể gửi email xác nhận đến địa chỉ bạn cung cấp. Yêu cầu đã tự động bị hủy — vui lòng kiểm tra lại địa chỉ email và thử lại.',
                emailFailed: true
            }, 422);
        }
        sentEmailId = emailRes.data.id;
    } catch (emailErr) {
        console.error('Lỗi khởi tạo/gửi Resend email (tự động hủy yêu cầu):', emailErr?.message || emailErr);
        await rollbackDiscordMessage();
        return jsonRes({
            error: 'Không thể gửi email xác nhận đến địa chỉ bạn cung cấp. Yêu cầu đã tự động bị hủy — vui lòng kiểm tra lại địa chỉ email và thử lại.',
            emailFailed: true
        }, 422);
    }

    // 6. Persist support/report ticket into edit_requests only after both Discord & Resend succeed.
    // Privacy rule: if user did NOT choose account_email, requester_id is stored as null so it is NEVER
    // linked to or visible in their /profile ("Yêu cầu của bạn"), while still available to Managers & webhook rollback.
    if (env.SUPABASE_URL && env.SUPABASE_SERVICE_ROLE_KEY) {
        try {
            const sbTicketAdmin = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, INTERNAL_SB_OPTS);
            await sbTicketAdmin.from('edit_requests').insert({
                license_plate: 'SUPPORT_TICKET',
                requester_id: isAccountEmail ? authUser.id : null,
                status: 'pending',
                new_data: {
                    request_type: 'support_ticket',
                    ticket_id: String(ticketId),
                    topic: String(topic || 'other'),
                    support_type: config.title,
                    description: String(description || '').slice(0, 3000),
                    photo_id: photoId ? String(photoId).slice(0, 300) : null,
                    external_link: externalLink ? String(externalLink).slice(0, 500) : null,
                    copyright_type: copyrightType ? String(copyrightType).slice(0, 40) : null,
                    legal_name: legalName ? String(legalName).slice(0, 120) : null,
                    original_work: originalWork ? String(originalWork).slice(0, 500) : null,
                    privacy_action: body.privacyAction ? String(body.privacyAction).slice(0, 60) : null,
                    policy_content: body.policyContent ? String(body.policyContent).slice(0, 500) : null,
                    contact_method: contactMethod ? String(contactMethod).slice(0, 40) : null,
                    contact_info: contactInfo ? String(contactInfo).slice(0, 200) : null,
                    sender_name: isAccountEmail ? authUser.verifiedUsername : (authUser ? 'Ẩn danh (Email tùy chỉnh)' : 'Khách (Guest)'),
                    sender_email: emailTarget,
                    resend_email_id: sentEmailId,
                    discord_message_id: discordMsgId,
                    discord_channel_id: reportChannelId
                }
            });
        } catch (dbTicketErr) {
            console.error('Lỗi lưu support ticket vào DB:', dbTicketErr?.message || dbTicketErr);
        }
    }

    return jsonRes({ success: true, ticketId: `#${ticketId}` }, 200);
}

export async function onRequest(context) {
    const { request, env } = context;

    if (request.method === 'GET') {
        return handleNewsOrHelp(request, env);
    }
    if (request.method === 'POST') {
        if (!validateOriginAndReferer(request)) return jsonRes({ error: 'Forbidden' }, 403);
        try {
            const clonedReq = request.clone();
            const body = await clonedReq.json();
            if (!body || typeof body !== 'object') return jsonRes({ error: 'Yêu cầu không hợp lệ' }, 400);

            if (body.action === 'contact_submit') {
                return handleContactSubmit(request, env, body);
            }
            if (body.action === 'contact_network_check') {
                return handleContactNetworkCheck(request, env);
            }
            if (body.action === 'claim' || body.action === 'status' || body.action === 'delete') {
                return handleRoleClaim(request, env);
            }
            return jsonRes({ error: 'Action không hợp lệ' }, 400);
        } catch {
            return jsonRes({ error: 'Yêu cầu không hợp lệ' }, 400);
        }
    }

    return jsonRes({ error: 'Method Not Allowed' }, 405);
}
