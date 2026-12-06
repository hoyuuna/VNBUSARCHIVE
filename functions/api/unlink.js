import { createClient } from '@supabase/supabase-js';
import {
    validateOriginAndReferer,
    getBearerToken,
    isBannedProfile,
    SNOWFLAKE_RE,
    jsonRes,
    INTERNAL_SB_OPTS
} from '../../src/api-security.js';

// Only remove bot-managed milestone roles on unlink (NEVER strip admin/mod/booster roles)
const MANAGED_MILESTONE_ROLES = new Set([
    '1519296926477058203', // 1
    '1506239795175620728', // 50
    '1505158627747561482', // 100
    '1505158752372920320', // 200
    '1505158986725462078', // 500
    '1505159111686488164'  // 1000
]);

export async function onRequest(context) {
    const { request, env } = context;
    if (request.method !== 'POST') return jsonRes({ error: 'Method Not Allowed' }, 405);
    if (!validateOriginAndReferer(request)) return jsonRes({ error: 'Forbidden' }, 403);

    try {
        const token = getBearerToken(request);
        if (!token) return jsonRes({ error: 'Unauthorized' }, 401);

        const supabaseUrl = env.SUPABASE_URL || 'https://api.vnbusarchive.io.vn';
        const supabaseServiceKey = env.SUPABASE_SERVICE_ROLE_KEY;
        if (!supabaseUrl || !supabaseServiceKey) {
            return jsonRes({ error: 'Lỗi cấu hình máy chủ.' }, 500);
        }

        const supabase = createClient(supabaseUrl, supabaseServiceKey, INTERNAL_SB_OPTS);
        const { data: { user }, error: authError } = await supabase.auth.getUser(token);
        if (authError || !user) return jsonRes({ error: 'Invalid token' }, 401);

        const { data: profile } = await supabase
            .from('profiles')
            .select('ban_status, discord_custom_role_id, subroles')
            .eq('id', user.id)
            .maybeSingle();

        if (isBannedProfile(profile)) {
            return jsonRes({ error: 'Tài khoản của bạn đã bị cấm.' }, 403);
        }

        const body = await request.json().catch(() => null);
        if (!body || !['discord', 'github', 'google'].includes(body.provider)) {
            return jsonRes({ error: 'Provider không hợp lệ.' }, 400);
        }

        const identity = user.identities?.find(id => id.provider === body.provider);
        if (!identity) {
            return jsonRes({ error: 'Identity not found' }, 400);
        }

        if (body.provider === 'discord') {
            const discordUserId = String(identity.identity_data?.provider_id || identity.id || '');
            const guildId = env.DISCORD_GUILD_ID;
            const botToken = env.DISCORD_BOT_TOKEN;

            if (guildId && botToken && SNOWFLAKE_RE.test(discordUserId)) {
                const envRoles = [env.DISCORD_ROLE_50, env.DISCORD_ROLE_200, env.DISCORD_ROLE_500, env.DISCORD_ROLE_1000, env.DISCORD_ROLE_2000].filter(Boolean);
                const allowedToStrip = new Set([...MANAGED_MILESTONE_ROLES, ...envRoles]);

                try {
                    const memberRes = await fetch(`https://discord.com/api/v10/guilds/${guildId}/members/${discordUserId}`, {
                        headers: { 'Authorization': `Bot ${botToken}` }
                    });
                    if (memberRes.ok) {
                        const memberData = await memberRes.json();
                        const rolesToRemove = (Array.isArray(memberData.roles) ? memberData.roles : [])
                            .filter(r => allowedToStrip.has(String(r)) && SNOWFLAKE_RE.test(String(r)));
                        await Promise.allSettled(rolesToRemove.map(roleId =>
                            fetch(`https://discord.com/api/v10/guilds/${guildId}/members/${discordUserId}/roles/${roleId}`, {
                                method: 'DELETE',
                                headers: { 'Authorization': `Bot ${botToken}` }
                            })
                        ));
                    }
                } catch (e) {}

                const customRoleId = profile?.discord_custom_role_id ? String(profile.discord_custom_role_id) : '';
                if (customRoleId && SNOWFLAKE_RE.test(customRoleId) && !allowedToStrip.has(customRoleId)) {
                    try {
                        await fetch(`https://discord.com/api/v10/guilds/${guildId}/roles/${customRoleId}`, {
                            method: 'DELETE',
                            headers: { 'Authorization': `Bot ${botToken}` }
                        });
                    } catch (e) {}
                    await supabase.from('profiles').update({ discord_custom_role_id: null }).eq('id', user.id);
                }
            }
        }

        if (body.provider === 'github' && Array.isArray(profile?.subroles) && profile.subroles.includes('dev')) {
            const newSubroles = profile.subroles.filter(r => r !== 'dev');
            await supabase.from('profiles').update({ subroles: newSubroles }).eq('id', user.id);
        }

        return jsonRes({ success: true }, 200);
    } catch (err) {
        console.error('[API /api/unlink Error]:', err);
        return jsonRes({ error: 'Đã xảy ra lỗi hệ thống máy chủ.' }, 500);
    }
}
