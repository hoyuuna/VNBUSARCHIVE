import { createClient } from '@supabase/supabase-js';
import {
    getClientIp,
    isBannedForScope,
    parsePositiveSafeInt,
    INTERNAL_SB_OPTS
} from '../../../src/api-security.js';
import { reportServerError } from '../../../src/error-tracker.js';

const KEY_RPH_LIMIT = 60;
const IP_RPM_LIMIT = 60;
const MINUTE_WINDOW_MS = 60 * 1000;
const HOUR_WINDOW_MS = 60 * 60 * 1000;
const MAX_LIMIT = 50;
const DEFAULT_LIMIT = 20;

const _keyHourMap = new Map();
const _ipMinuteMap = new Map();

const CORS_HEADERS = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, OPTIONS',
    'Access-Control-Allow-Headers': 'X-API-Key, Authorization, Content-Type',
    'Access-Control-Max-Age': '86400'
};

function apiJson(payload, status = 200, extraHeaders = {}) {
    return new Response(JSON.stringify(payload), {
        status,
        headers: {
            'Content-Type': 'application/json; charset=utf-8',
            ...CORS_HEADERS,
            ...extraHeaders
        }
    });
}

function checkRateWindow(map, key, limit, windowMs = MINUTE_WINDOW_MS) {
    const now = Date.now();
    let entry = map.get(key);
    if (!entry || now >= entry.resetAt) {
        entry = { count: 0, resetAt: now + windowMs };
        map.set(key, entry);
    }
    entry.count += 1;
    if (map.size > 2000) {
        for (const [k, v] of map) {
            if (now >= v.resetAt) map.delete(k);
        }
    }
    return {
        allowed: entry.count <= limit,
        remaining: Math.max(0, limit - entry.count),
        retryAfterSec: Math.max(1, Math.ceil((entry.resetAt - now) / 1000))
    };
}

async function sha256Hex(str) {
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(str));
    return Array.from(new Uint8Array(digest)).map(b => b.toString(16).padStart(2, '0')).join('');
}

function extractApiKey(request) {
    const headerKey = (request.headers.get('x-api-key') || '').trim();
    if (headerKey) return headerKey;
    const auth = (request.headers.get('authorization') || '').trim();
    if (/^Bearer\s+vnba_/i.test(auth)) {
        return auth.replace(/^Bearer\s+/i, '').trim();
    }
    return '';
}

function todayUtcDate() {
    return new Date().toISOString().slice(0, 10);
}

function parsePagination(searchParams) {
    const rawLimit = parseInt(searchParams.get('limit') || String(DEFAULT_LIMIT), 10);
    const rawPage = parseInt(searchParams.get('page') || '1', 10);
    const limit = Number.isFinite(rawLimit) ? Math.min(MAX_LIMIT, Math.max(1, rawLimit)) : DEFAULT_LIMIT;
    const page = Number.isFinite(rawPage) ? Math.max(1, Math.min(1000, rawPage)) : 1;
    const from = (page - 1) * limit;
    const to = from + limit - 1;
    return { limit, page, from, to };
}

function sanitizePostgrestPattern(raw) {
    return String(raw || '').trim().replace(/[%_,()]/g, ' ').replace(/\s+/g, ' ').slice(0, 100);
}

function formatPhoto(row) {
    const v = row.vehicles || {};
    const p = row.profiles || {};
    return {
        id: row.id,
        image_url: row.url,
        plate: row.license_plate || v.license_plate || null,
        operator: row.operator || null,
        type: row.type || null,
        route_no: row.route_no || null,
        borrowed_route: row.borrowed_route || null,
        model: v.model || null,
        location: row.location || null,
        taken_at: row.taken_at || null,
        camera_model: row.camera_model || null,
        is_documentary: Boolean(row.is_documentary),
        views: row.views || 0,
        photographer: p.username || null,
        created_at: row.created_at,
        page_url: `https://www.vnbusarchive.io.vn/photo/${row.id}`,
        attribution: p.username ? `${p.username} / VNBUSARCHIVE` : 'VNBUSARCHIVE'
    };
}

const PHOTO_SELECT = 'id, url, license_plate, operator, type, route_no, borrowed_route, location, taken_at, camera_model, is_documentary, views, created_at, vehicles(license_plate, model), profiles(username)';
const PHOTO_SELECT_MODEL_INNER = 'id, url, license_plate, operator, type, route_no, borrowed_route, location, taken_at, camera_model, is_documentary, views, created_at, vehicles!inner(license_plate, model), profiles(username)';

export async function onRequest(context) {
    const { request, env, params } = context;

    if (request.method === 'OPTIONS') {
        return new Response(null, { status: 204, headers: CORS_HEADERS });
    }
    if (request.method !== 'GET') {
        return apiJson({ error: 'Method Not Allowed. Public API v1 is read-only (GET only).' }, 405);
    }
    if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) {
        return apiJson({ error: 'Service temporarily unavailable.' }, 503);
    }

    const ip = getClientIp(request) || 'unknown';

    // 1. Authenticate API Key (check format first; apply IP burst limit to invalid/unauthenticated probes)
    const rawKey = extractApiKey(request);
    if (!rawKey || !/^vnba_(?:live_)?[0-9a-f]{48}$/.test(rawKey)) {
        const ipCheck = checkRateWindow(_ipMinuteMap, ip, IP_RPM_LIMIT, MINUTE_WINDOW_MS);
        if (!ipCheck.allowed) {
            return apiJson(
                { error: 'Rate limit exceeded for IP address.' },
                429,
                { 'Retry-After': String(ipCheck.retryAfterSec) }
            );
        }
        return apiJson({ error: 'Missing or invalid API key. Pass X-API-Key header.' }, 401);
    }

    try {
        const keyHash = await sha256Hex(rawKey);
        const sbAdmin = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, INTERNAL_SB_OPTS);

        // Respect maintenance mode (global or developer)
        const { data: mtRows } = await sbAdmin
            .from('system_settings')
            .select('id, is_active, reason')
            .in('id', ['global', 'developer']);
        const globalMt = (mtRows || []).find(s => s.id === 'global' && s.is_active === false);
        const devMt = (mtRows || []).find(s => s.id === 'developer' && s.is_active === false);
        if (globalMt || devMt) {
            const mtReason = (globalMt || devMt).reason || 'Public API v1 is currently under maintenance.';
            return apiJson({ error: mtReason }, 503, { 'Cache-Control': 'no-store' });
        }

        const { data: keyRow, error: keyErr } = await sbAdmin
            .from('api_keys')
            .select('id, user_id, is_active, daily_limit, daily_used, usage_date')
            .eq('key_hash', keyHash)
            .eq('is_active', true)
            .maybeSingle();

        if (keyErr) {
            console.error('[api/v1 key lookup error]:', keyErr.message);
            return apiJson({ error: 'Authentication service error.' }, 503);
        }
        if (!keyRow) {
            const ipCheck = checkRateWindow(_ipMinuteMap, ip, IP_RPM_LIMIT, MINUTE_WINDOW_MS);
            if (!ipCheck.allowed) {
                return apiJson(
                    { error: 'Rate limit exceeded for IP address.' },
                    429,
                    { 'Retry-After': String(ipCheck.retryAfterSec) }
                );
            }
            return apiJson({ error: 'Invalid or revoked API key.' }, 401);
        }

        // Check owner ban status & advanced tier entitlement (fail-closed)
        const { data: owner, error: ownerErr } = await sbAdmin
            .from('profiles')
            .select('role, subroles, ban_status')
            .eq('id', keyRow.user_id)
            .maybeSingle();
        if (ownerErr) {
            console.error('[api/v1 owner lookup error]:', ownerErr.message);
            return apiJson({ error: 'Authentication service error.' }, 503, { 'Cache-Control': 'no-store' });
        }
        if (!owner || isBannedForScope(owner, 'api')) {
            if (context.waitUntil) {
                context.waitUntil(
                    sbAdmin
                        .from('api_keys')
                        .update({ is_active: false })
                        .eq('user_id', keyRow.user_id)
                        .eq('is_active', true)
                        .then(() => {})
                        .catch(() => {})
                );
            }
            return apiJson({ error: 'API access for this account is suspended.' }, 403, { 'Cache-Control': 'no-store' });
        }

        const ownerSubroles = Array.isArray(owner.subroles) ? owner.subroles : [];
        const isUnlimited = Number(keyRow.daily_limit) === 0 && ownerSubroles.includes('api_advanced');
        const today = todayUtcDate();
        const keyOwnUsedToday = String(keyRow.usage_date || '').slice(0, 10) === today ? Number(keyRow.daily_used || 0) : 0;

        let rlHeaders;
        if (isUnlimited) {
            // Advanced API tier: unlimited requests (no per-IP, per-minute, or daily caps)
            if (context.waitUntil) {
                context.waitUntil(
                    sbAdmin
                        .from('api_keys')
                        .update({
                            daily_used: keyOwnUsedToday + 1,
                            usage_date: today,
                            last_used_at: new Date().toISOString()
                        })
                        .eq('id', keyRow.id)
                        .then(() => {})
                        .catch(() => {})
                );
            }
            rlHeaders = {
                'X-API-Tier': 'advanced',
                'X-RateLimit-Limit-Hour': 'unlimited',
                'X-RateLimit-Remaining-Hour': 'unlimited',
                'X-RateLimit-Limit-Day': 'unlimited',
                'X-RateLimit-Remaining-Day': 'unlimited',
                'Cache-Control': 'public, max-age=60, s-maxage=120'
            };
        } else {
            // Public API tier: per-IP burst + per-user hourly (60/hour) + per-user daily (1,000/day) limits
            const ipCheck = checkRateWindow(_ipMinuteMap, ip, IP_RPM_LIMIT, MINUTE_WINDOW_MS);
            if (!ipCheck.allowed) {
                return apiJson(
                    { error: 'Rate limit exceeded for IP address.' },
                    429,
                    { 'Retry-After': String(ipCheck.retryAfterSec) }
                );
            }

            const hourCheck = checkRateWindow(_keyHourMap, keyRow.user_id, KEY_RPH_LIMIT, HOUR_WINDOW_MS);
            if (!hourCheck.allowed) {
                return apiJson(
                    { error: 'Rate limit exceeded (60 requests/hour).' },
                    429,
                    {
                        'Retry-After': String(hourCheck.retryAfterSec),
                        'X-RateLimit-Limit-Hour': String(KEY_RPH_LIMIT),
                        'X-RateLimit-Remaining-Hour': '0'
                    }
                );
            }

            const dailyLimit = Number(keyRow.daily_limit) > 0 ? Number(keyRow.daily_limit) : 1000;
            const { data: userTodayRows } = await sbAdmin
                .from('api_keys')
                .select('id, daily_used, usage_date')
                .eq('user_id', keyRow.user_id)
                .eq('usage_date', today);

            const totalUserUsedToday = (userTodayRows || []).reduce((sum, r) => sum + Number(r.daily_used || 0), 0);
            if (totalUserUsedToday >= dailyLimit) {
                return apiJson(
                    { error: `Daily quota exceeded (${dailyLimit} requests/day). Resets at 00:00 UTC.` },
                    429,
                    {
                        'X-RateLimit-Limit-Day': String(dailyLimit),
                        'X-RateLimit-Remaining-Day': '0'
                    }
                );
            }

            const nextTotalUsed = totalUserUsedToday + 1;
            if (context.waitUntil) {
                context.waitUntil(
                    sbAdmin
                        .from('api_keys')
                        .update({
                            daily_used: keyOwnUsedToday + 1,
                            usage_date: today,
                            last_used_at: new Date().toISOString()
                        })
                        .eq('id', keyRow.id)
                        .then(() => {})
                        .catch(() => {})
                );
            }

            rlHeaders = {
                'X-API-Tier': 'public',
                'X-RateLimit-Limit-Hour': String(KEY_RPH_LIMIT),
                'X-RateLimit-Remaining-Hour': String(hourCheck.remaining),
                'X-RateLimit-Limit-Day': String(dailyLimit),
                'X-RateLimit-Remaining-Day': String(Math.max(0, dailyLimit - nextTotalUsed)),
                'Cache-Control': 'public, max-age=60, s-maxage=120'
            };
        }

        // 5. Route dispatch
        const segments = Array.isArray(params?.path)
            ? params.path.map(s => decodeURIComponent(s))
            : String(params?.path || '').split('/').filter(Boolean).map(s => decodeURIComponent(s));

        const url = new URL(request.url);
        const resource = (segments[0] || '').toLowerCase();

        // GET /api/v1/stats
        if (resource === 'stats' && segments.length === 1) {
            const { data: statsData, error } = await sbAdmin.rpc('get_home_stats');
            if (error) return apiJson({ error: 'Failed to load stats.' }, 500, rlHeaders);
            return apiJson({ data: statsData || {}, source: 'VNBUSARCHIVE' }, 200, rlHeaders);
        }

        // GET /api/v1/photos/:id
        if (resource === 'photos' && segments.length === 2) {
            const photoId = parsePositiveSafeInt(segments[1]);
            if (!photoId) return apiJson({ error: 'Invalid photo ID.' }, 400, rlHeaders);

            const { data: row, error } = await sbAdmin
                .from('photos')
                .select(PHOTO_SELECT)
                .eq('id', photoId)
                .eq('status', 'approved')
                .maybeSingle();

            if (error) return apiJson({ error: 'Database query failed.' }, 500, rlHeaders);
            if (!row) return apiJson({ error: 'Photo not found.' }, 404, rlHeaders);

            return apiJson({ data: formatPhoto(row) }, 200, rlHeaders);
        }

        // GET /api/v1/vehicles/:plate
        if (resource === 'vehicles' && segments.length === 2) {
            const plate = sanitizePostgrestPattern(segments[1]).toUpperCase().replace(/[^A-Z0-9]/g, '');
            if (!plate) return apiJson({ error: 'Invalid license plate.' }, 400, rlHeaders);

            const { limit, page, from, to } = parsePagination(url.searchParams);

            const { data: vehicle } = await sbAdmin
                .from('vehicles')
                .select('license_plate, model, note')
                .ilike('license_plate', plate)
                .maybeSingle();

            const { data: photos, count, error } = await sbAdmin
                .from('photos')
                .select(PHOTO_SELECT, { count: 'exact' })
                .eq('status', 'approved')
                .ilike('license_plate', plate)
                .order('taken_at', { ascending: false, nullsFirst: false })
                .order('created_at', { ascending: false })
                .range(from, to);

            if (error) return apiJson({ error: 'Database query failed.' }, 500, rlHeaders);
            if (!vehicle && (!photos || photos.length === 0)) {
                return apiJson({ error: 'Vehicle not found.' }, 404, rlHeaders);
            }

            const latest = (photos && photos[0]) || {};
            return apiJson({
                data: {
                    vehicle: {
                        plate: (vehicle && vehicle.license_plate) || latest.license_plate || plate,
                        model: (vehicle && vehicle.model) || null,
                        operator: latest.operator || null,
                        type: latest.type || null,
                        route_no: latest.route_no || null
                    },
                    photos: (photos || []).map(formatPhoto)
                },
                pagination: { page, limit, total: count || 0 }
            }, 200, rlHeaders);
        }

        // GET /api/v1/routes/:route or /api/v1/routes/:province/:route
        if (resource === 'routes' && (segments.length === 2 || segments.length === 3)) {
            const hasProvince = segments.length === 3;
            const province = hasProvince ? sanitizePostgrestPattern(segments[1]) : '';
            const routeNo = sanitizePostgrestPattern(hasProvince ? segments[2] : segments[1]);
            if (!routeNo) return apiJson({ error: 'Invalid route parameter.' }, 400, rlHeaders);

            const { limit, page, from, to } = parsePagination(url.searchParams);

            let query = sbAdmin
                .from('photos')
                .select(PHOTO_SELECT, { count: 'exact' })
                .eq('status', 'approved');

            if (province) {
                query = query.or(`route_no.ilike.${routeNo} - %${province}%,and(route_no.ilike.${routeNo},location.ilike.%${province}%)`);
            } else {
                query = query.or(`route_no.ilike.${routeNo},route_no.ilike.${routeNo} - %`);
            }

            const { data: photos, count, error } = await query
                .order('created_at', { ascending: false })
                .range(from, to);

            if (error) return apiJson({ error: 'Database query failed.' }, 500, rlHeaders);

            return apiJson({
                data: {
                    route_no: routeNo,
                    province: province || null,
                    photos: (photos || []).map(formatPhoto)
                },
                pagination: { page, limit, total: count || 0 }
            }, 200, rlHeaders);
        }

        // GET /api/v1/search?q=...&filter=all|plate|operator|route|model|location&limit=20&page=1
        if (resource === 'search' && segments.length === 1) {
            const q = sanitizePostgrestPattern(url.searchParams.get('q') || '');
            if (!q || q.length < 2) {
                return apiJson({ error: 'Query parameter "q" must be at least 2 characters.' }, 400, rlHeaders);
            }

            const filter = String(url.searchParams.get('filter') || 'all').toLowerCase();
            const { limit, page, from, to } = parsePagination(url.searchParams);

            const selectStr = filter === 'model' ? PHOTO_SELECT_MODEL_INNER : PHOTO_SELECT;
            let query = sbAdmin
                .from('photos')
                .select(selectStr, { count: 'exact' })
                .eq('status', 'approved');

            if (filter === 'plate') {
                const cleanPlateQ = q.replace(/[^a-zA-Z0-9]/g, '') || q;
                query = query.ilike('license_plate', `%${cleanPlateQ}%`);
            } else if (filter === 'operator') {
                query = query.ilike('operator', `%${q}%`);
            } else if (filter === 'route') {
                query = query.ilike('route_no', `%${q}%`);
            } else if (filter === 'model') {
                query = query.ilike('vehicles.model', `%${q}%`);
            } else if (filter === 'location') {
                query = query.ilike('location', `%${q}%`);
            } else {
                const cleanPlateQ = q.replace(/[^a-zA-Z0-9]/g, '') || q;
                query = query.or(`license_plate.ilike.%${cleanPlateQ}%,operator.ilike.%${q}%,route_no.ilike.%${q}%,location.ilike.%${q}%`);
            }

            const { data: photos, count, error } = await query
                .order('created_at', { ascending: false })
                .range(from, to);

            if (error) return apiJson({ error: 'Search query failed.' }, 500, rlHeaders);

            return apiJson({
                data: (photos || []).map(formatPhoto),
                pagination: { page, limit, total: count || 0 }
            }, 200, rlHeaders);
        }

        return apiJson({
            error: 'Endpoint not found.',
            endpoints: [
                'GET /api/v1/stats',
                'GET /api/v1/photos/:id',
                'GET /api/v1/vehicles/:plate',
                'GET /api/v1/routes/:route',
                'GET /api/v1/routes/:province/:route',
                'GET /api/v1/search?q=...&filter=all|plate|operator|route|model|location&limit=20&page=1'
            ]
        }, 404, rlHeaders);
    } catch (err) {
        console.error('[api/v1 FATAL]:', err);
        if (context.waitUntil) context.waitUntil(reportServerError(env, request, err, { route: 'GET /api/v1' }));
        return apiJson({ error: 'Internal server error.' }, 500);
    }
}
