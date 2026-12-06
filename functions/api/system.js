import { createClient } from '@supabase/supabase-js';
import {
    validateOriginAndReferer,
    getBearerToken,
    getClientIp,
    jsonRes,
    INTERNAL_SB_OPTS
} from '../../src/api-security.js';

const MAX_KNOWN_IPS = 20;

function handleConfig(request, env) {
    if (!validateOriginAndReferer(request)) {
        return jsonRes({ error: 'Forbidden - Domain không hợp lệ.' }, 403);
    }

    return new Response(JSON.stringify({
        FIREBASE_URL: env.FIREBASE_URL,
        SUPABASE_URL: env.SUPABASE_URL,
        SUPABASE_KEY: env.SUPABASE_KEY
    }), {
        status: 200,
        headers: {
            'Content-Type': 'application/json; charset=utf-8',
            'Cache-Control': 'private, max-age=3600',
            'Vary': 'Origin, Referer'
        }
    });
}

async function handleLogIp(request, env) {
    try {
        const clientIp = getClientIp(request);
        const token = getBearerToken(request);
        if (clientIp && token && env.SUPABASE_URL && env.SUPABASE_SERVICE_ROLE_KEY) {
            const supabaseAdmin = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, INTERNAL_SB_OPTS);
            const { data: userData, error: userError } = await supabaseAdmin.auth.getUser(token);
            if (!userError && userData?.user?.id) {
                const userId = userData.user.id;
                const { data: profile } = await supabaseAdmin
                    .from('profiles')
                    .select('known_ips')
                    .eq('id', userId)
                    .maybeSingle();

                if (profile) {
                    const currentIps = Array.isArray(profile.known_ips) ? profile.known_ips : [];
                    if (!currentIps.includes(clientIp)) {
                        // Cap to most recent MAX_KNOWN_IPS to stop unbounded array growth
                        const nextIps = [...currentIps, clientIp].slice(-MAX_KNOWN_IPS);
                        await supabaseAdmin.from('profiles').update({ known_ips: nextIps }).eq('id', userId);
                    }
                }
            }
        }
    } catch {}

    return jsonRes({ status: 'ok' }, 200);
}

export async function onRequest(context) {
    const { request, env } = context;
    if (request.method === 'OPTIONS') {
        const origin = request.headers.get('origin') || '';
        const allowed = validateOriginAndReferer(request) ? origin : 'https://www.vnbusarchive.io.vn';
        return new Response(null, {
            status: 204,
            headers: {
                'Access-Control-Allow-Origin': allowed || 'https://www.vnbusarchive.io.vn',
                'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
                'Access-Control-Allow-Headers': 'Content-Type, Authorization',
                'Vary': 'Origin'
            }
        });
    }

    if (request.method === 'GET') {
        return handleConfig(request, env);
    }

    if (request.method === 'POST') {
        if (!validateOriginAndReferer(request)) {
            return jsonRes({ error: 'Forbidden' }, 403);
        }
        const body = await request.json().catch(() => ({}));
        if (body.action === 'core') return jsonRes({ status: 'ok' }, 200);
        if (body.action === 'log_ip') return handleLogIp(request, env);
        if (body.action === 'qr-login') return jsonRes({ error: 'QR login DB session deprecated.' }, 410);
        return jsonRes({ error: 'Invalid action' }, 400);
    }

    return jsonRes({ error: 'Method not allowed' }, 405);
}
