import { createClient } from '@supabase/supabase-js';
import { getBearerToken, INTERNAL_SB_OPTS } from '../../../src/api-security.js';

let memoryCache = { data: null, timestamp: 0 };
const CACHE_TTL_MS = 60 * 1000;

export async function onRequestGet(context) {
    const { request, env } = context;

    const url = new URL(request.url);
    // Only allow authenticated callers (e.g., right after toggling anonymity/donating) to bypass cache
    const wantsRefresh = url.searchParams.get('force') === '1';
    const hasAuth = Boolean(getBearerToken(request));
    const forceRefresh = wantsRefresh && hasAuth;

    if (!forceRefresh && memoryCache.data && (Date.now() - memoryCache.timestamp < CACHE_TTL_MS)) {
        return new Response(memoryCache.data, {
            status: 200,
            headers: {
                'Content-Type': 'application/json; charset=utf-8',
                'Cache-Control': 'public, max-age=60, s-maxage=60, stale-while-revalidate=120',
                'x-cache': 'HIT-MEMORY'
            }
        });
    }

    try {
        if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) {
            return new Response(JSON.stringify({ success: false, data: [] }), {
                status: 500,
                headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }
            });
        }

        const sbAdmin = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, INTERNAL_SB_OPTS);

        const { data: supporters, error: dbErr } = await sbAdmin
            .from('donations')
            .select('id, user_id, donor_name, amount, message, is_anonymous, created_at')
            .eq('status', 'PAID')
            .order('created_at', { ascending: false })
            .limit(50);

        if (dbErr) {
            console.error('Error fetching supporters:', dbErr.message);
            return new Response(JSON.stringify({ success: false, data: [] }), {
                status: 500,
                headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }
            });
        }

        const userIds = [...new Set((supporters || []).filter(s => !s.is_anonymous && s.user_id).map(s => s.user_id))];
        const profileMap = {};
        const photoCountMap = {};

        if (userIds.length > 0) {
            // 2 batched queries in parallel instead of up to 50 sequential/parallel HEAD requests!
            const [profilesRes, countsRes] = await Promise.all([
                sbAdmin.from('profiles').select('id, username, avatar_url').in('id', userIds),
                sbAdmin.rpc('rpc_count_approved_photos_by_users', { p_user_ids: userIds })
            ]);
            (profilesRes.data || []).forEach(p => { profileMap[p.id] = p; });
            (countsRes.data || []).forEach(r => { photoCountMap[r.uploader_id] = Number(r.photo_count) || 0; });
        }

        const cleanList = (supporters || []).map(item => {
            const isAnon = Boolean(item.is_anonymous);
            const prof = (!isAnon && item.user_id) ? profileMap[item.user_id] : null;
            const username = prof?.username || (!isAnon ? item.donor_name : null);
            return {
                id: item.id,
                donor_name: isAnon ? 'Nhà hảo tâm ẩn danh' : (username || 'Nhà hảo tâm'),
                username: isAnon ? null : username,
                avatar_url: isAnon ? null : (prof?.avatar_url || null),
                photo_count: (!isAnon && item.user_id) ? (photoCountMap[item.user_id] ?? 0) : null,
                amount: item.amount,
                message: item.message || '',
                is_anonymous: isAnon,
                created_at: item.created_at
            };
        });

        const jsonString = JSON.stringify({ success: true, data: cleanList });
        memoryCache = { data: jsonString, timestamp: Date.now() };

        return new Response(jsonString, {
            status: 200,
            headers: {
                'Content-Type': 'application/json; charset=utf-8',
                'Cache-Control': forceRefresh ? 'no-store' : 'public, max-age=60, s-maxage=60, stale-while-revalidate=120',
                'x-cache': 'MISS'
            }
        });
    } catch (err) {
        console.error('Error in donate/supporters:', err);
        return new Response(JSON.stringify({ success: false, data: [] }), {
            status: 500,
            headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }
        });
    }
}
