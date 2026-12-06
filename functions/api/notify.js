import { createClient } from '@supabase/supabase-js';
import {
    validateOriginAndReferer,
    getBearerToken,
    getClientIp,
    sanitizeDiscordMentions,
    jsonRes,
    INTERNAL_SB_OPTS
} from '../../src/api-security.js';

// shortcut: per-isolate rate limit for bug reports; pair with Cloudflare WAF rule for global enforcement
const _bugRate = new Map();
function allowBugReport(ip) {
    const key = ip || 'anon';
    const now = Date.now();
    const e = _bugRate.get(key);
    if (!e || now > e.resetAt) {
        _bugRate.set(key, { count: 1, resetAt: now + 300000 });
        return true;
    }
    e.count += 1;
    return e.count <= 5;
}

async function handleSendEmail(request, env, body) {
    const token = getBearerToken(request);
    if (!token) return jsonRes({ error: 'Unauthorized' }, 401);

    const middlewareBase = (env.SUPABASE_URL || 'https://api.vnbusarchive.io.vn').replace(/\/+$/, '');
    const primaryUrl = `${middlewareBase}/api/manager/send-email`;

    try {
        const resp = await fetch(primaryUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`,
                'Origin': 'https://www.vnbusarchive.io.vn'
            },
            body: JSON.stringify(body)
        });
        const resJson = await resp.json().catch(() => ({}));
        if (resp.ok) return jsonRes(resJson.success ? resJson : { success: true }, 200);
        if ([400, 401, 403, 404, 429].includes(resp.status)) {
            return jsonRes({ error: resJson.error || 'Yêu cầu bị từ chối.' }, resp.status);
        }
        return jsonRes({ error: 'Không thể gửi email, vui lòng thử lại sau.' }, 502);
    } catch (e) {
        console.error('[Notify Email Error]:', e.message);
        return jsonRes({ error: 'Không thể kết nối đến máy chủ email.' }, 502);
    }
}

async function handleBugReport(request, env, body) {
    const { DISCORD_BOT_TOKEN, BUG_CHANNEL } = env;
    if (!DISCORD_BOT_TOKEN || !BUG_CHANNEL) {
        return jsonRes({ error: 'Server configuration error' }, 500);
    }

    // Require authenticated user (upload errors only happen for logged-in users) + per-IP rate limit
    const token = getBearerToken(request);
    if (!token || !env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) {
        return jsonRes({ error: 'Unauthorized' }, 401);
    }
    if (!allowBugReport(getClientIp(request))) {
        return jsonRes({ error: 'Bạn đã gửi quá nhiều báo cáo lỗi. Vui lòng thử lại sau.' }, 429);
    }

    const sbAdmin = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, INTERNAL_SB_OPTS);
    const { data: { user }, error: authErr } = await sbAdmin.auth.getUser(token);
    if (authErr || !user) return jsonRes({ error: 'Unauthorized' }, 401);

    const { data: profile } = await sbAdmin.from('profiles').select('username').eq('id', user.id).maybeSingle();
    const verifiedName = sanitizeDiscordMentions(profile?.username || 'Member').slice(0, 60);

    const errMsg = sanitizeDiscordMentions(body.errorMessage || 'Không có thông báo lỗi cụ thể').slice(0, 900);
    const uaStr = sanitizeDiscordMentions(request.headers.get('user-agent') || body.userAgent || 'Unknown').slice(0, 250);

    const embed = {
        title: '🚨 Báo cáo lỗi Upload tự động',
        color: 0xff0000,
        fields: [
            { name: '📝 Chi tiết lỗi', value: '```\n' + errMsg + '\n```', inline: false },
            { name: '👤 Người dùng', value: `**${verifiedName}**\n\`${user.id}\``, inline: true },
            { name: '🌐 Trình duyệt / Thiết bị', value: '`' + uaStr + '`', inline: false }
        ],
        timestamp: new Date().toISOString()
    };

    if (body.fileInfo && typeof body.fileInfo === 'object') {
        const fi = body.fileInfo;
        const origKB = Number.isFinite(Number(fi.originalSize)) ? `${Number(fi.originalSize)} KB` : 'N/A';
        const compKB = Number.isFinite(Number(fi.compressedSize)) ? `${Number(fi.compressedSize)} KB` : 'Chưa kịp nén';
        embed.fields.splice(1, 0, {
            name: '📁 Thông tin File',
            value: `**Tên file:** ${sanitizeDiscordMentions(fi.name || 'N/A').slice(0, 120)}\n**Loại:** ${sanitizeDiscordMentions(fi.type || 'N/A').slice(0, 80)}\n**Cỡ gốc:** ${origKB}\n**Cỡ sau nén:** ${compKB}`,
            inline: true
        });
    }

    if (Array.isArray(body.consoleLogs) && body.consoleLogs.length > 0) {
        const logsStr = body.consoleLogs.slice(-5).map(x => String(x ?? '')).join('\n').slice(0, 800);
        embed.fields.push({
            name: '🔴 Console Errors (Cảnh báo đỏ)',
            value: '```js\n' + sanitizeDiscordMentions(logsStr) + '\n```',
            inline: false
        });
    }

    const discordRes = await fetch(`https://discord.com/api/v10/channels/${BUG_CHANNEL}/messages`, {
        method: 'POST',
        headers: {
            'Authorization': `Bot ${DISCORD_BOT_TOKEN}`,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({ embeds: [embed], allowed_mentions: { parse: [] } })
    });

    if (!discordRes.ok) {
        console.error('[Notify Bug Discord Error]: HTTP', discordRes.status);
        return jsonRes({ error: 'Không thể gửi báo cáo lỗi lúc này.' }, 502);
    }

    return jsonRes({ success: true, message: 'Bug reported successfully' }, 200);
}

export async function onRequest(context) {
    const { request, env } = context;
    if (!validateOriginAndReferer(request)) return jsonRes({ error: 'Forbidden' }, 403);
    if (request.method !== 'POST') return jsonRes({ error: 'Method not allowed' }, 405);

    try {
        const body = await request.json().catch(() => ({}));
        if (body.action === 'email') return await handleSendEmail(request, env, body);
        if (body.action === 'bug') return await handleBugReport(request, env, body);
        return jsonRes({ error: 'Invalid or missing action in payload' }, 400);
    } catch (error) {
        console.error('Lỗi API Notify:', error);
        return jsonRes({ error: 'Đã xảy ra lỗi hệ thống, vui lòng thử lại sau.' }, 500);
    }
}
