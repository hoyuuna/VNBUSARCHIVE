import { sanitizeDiscordMentions } from './api-security.js';

const COLOR_ERROR = 0xef4444; // red-500
const COLOR_WARN = 0xf59e0b;  // amber-500

function clip(val, max = 900) {
    const s = sanitizeDiscordMentions(String(val ?? '').trim());
    if (!s) return 'N/A';
    return s.length > max ? `${s.slice(0, max - 3)}...` : s;
}

/**
 * Send a structured error embed to Discord.
 * Supports either:
 *   1. env.DISCORD_ERROR_WEBHOOK_URL (dedicated Discord webhook URL)
 *   2. (env.DISCORD_ERROR_CHANNEL_ID || env.BUG_CHANNEL) + env.DISCORD_BOT_TOKEN (reuses existing upload bug channel)
 * Never throws so error reporting can never break the primary request.
 */
export async function sendDiscordError(env, payload = {}) {
    if (!env) return { sent: false, reason: 'no_env' };

    const webhookUrl = (env.DISCORD_ERROR_WEBHOOK_URL || '').trim();
    const channelId = (env.DISCORD_ERROR_CHANNEL_ID || env.BUG_CHANNEL || '').trim();
    const botToken = (env.DISCORD_BOT_TOKEN || '').trim();

    if (!webhookUrl && (!channelId || !botToken)) {
        return { sent: false, reason: 'unconfigured' };
    }

    const source = payload.source === 'Backend' ? 'Backend' : 'Frontend';
    const level = payload.level === 'warn' ? 'warn' : 'error';
    const title = clip(`[${source}] ${payload.type || 'Runtime Error'}`, 240);
    const message = clip(payload.message || 'Unknown error', 500);
    const url = clip(payload.url || 'N/A', 250);
    const build = clip(payload.build || 'unknown', 40);
    const user = clip(payload.user || 'guest', 80);
    const cfRay = clip(payload.cfRay || 'N/A', 60);
    const ua = clip(payload.ua || 'N/A', 180);
    const stack = payload.stack ? clip(payload.stack, 900) : '';

    const fields = [
        { name: 'URL / Route', value: `\`${url}\``, inline: false },
        { name: 'Message', value: `\`\`\`\n${message}\n\`\`\``, inline: false },
        { name: 'Build', value: `\`${build}\``, inline: true },
        { name: 'User', value: `\`${user}\``, inline: true },
        { name: 'CF-Ray', value: `\`${cfRay}\``, inline: true }
    ];

    if (stack) {
        fields.push({ name: 'Stack Trace', value: `\`\`\`\n${stack}\n\`\`\``, inline: false });
    }
    if (ua && ua !== 'N/A') {
        fields.push({ name: 'User-Agent', value: `\`${ua}\``, inline: false });
    }

    const body = JSON.stringify({
        allowed_mentions: { parse: [] },
        embeds: [{
            title,
            color: level === 'warn' ? COLOR_WARN : COLOR_ERROR,
            fields,
            footer: { text: 'VNBUSARCHIVE Error Monitor' },
            timestamp: new Date().toISOString()
        }]
    });

    try {
        if (webhookUrl && webhookUrl.startsWith('https://discord.com/api/webhooks/')) {
            const res = await fetch(webhookUrl, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body
            });
            return { sent: res.ok, status: res.status };
        }

        if (channelId && botToken) {
            const res = await fetch(`https://discord.com/api/v10/channels/${encodeURIComponent(channelId)}/messages`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bot ${botToken}`
                },
                body
            });
            return { sent: res.ok, status: res.status };
        }
    } catch (e) {
        console.error('[error-tracker] Failed to send Discord alert:', e?.message || e);
    }
    return { sent: false, reason: 'fetch_failed' };
}

/**
 * Helper for Cloudflare Pages Functions to report unexpected 5xx exceptions to Discord.
 */
export async function reportServerError(env, request, error, meta = {}) {
    try {
        const reqUrl = request ? new URL(request.url) : null;
        const route = meta.route || (reqUrl ? `${request.method} ${reqUrl.pathname}` : 'unknown');
        const cfRay = request?.headers?.get('cf-ray') || 'N/A';
        const ua = request?.headers?.get('user-agent') || 'N/A';
        let msg = 'Unknown server error';
        if (error instanceof Error) {
            msg = `${error.name}: ${error.message}`;
        } else if (error && typeof error === 'object') {
            const parts = [error.code, error.message, error.details, error.hint].filter(Boolean);
            msg = parts.length ? parts.join(' | ') : JSON.stringify(error);
        } else if (error) {
            msg = String(error);
        }
        const stack = error instanceof Error && error.stack ? error.stack : '';

        return await sendDiscordError(env, {
            source: 'Backend',
            type: meta.type || 'Server 5xx Exception',
            level: 'error',
            url: route,
            message: msg,
            stack,
            build: meta.build || 'functions',
            user: meta.userId || 'server',
            cfRay,
            ua
        });
    } catch {
        return { sent: false };
    }
}
