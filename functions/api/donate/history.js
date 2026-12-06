import { createClient } from '@supabase/supabase-js';
import {
    validateOriginAndReferer,
    getBearerToken,
    jsonRes,
    INTERNAL_SB_OPTS
} from '../../../src/api-security.js';

export async function onRequestGet(context) {
    const { request, env } = context;
    if (!validateOriginAndReferer(request)) {
        return jsonRes({ success: false, error: 'Forbidden' }, 403);
    }

    try {
        const token = getBearerToken(request);
        if (!token) return jsonRes({ success: false, error: 'Chưa đăng nhập.' }, 401);

        if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) {
            return jsonRes({ success: false, error: 'Lỗi cấu hình máy chủ.' }, 500);
        }

        const sbAdmin = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, INTERNAL_SB_OPTS);
        const { data: { user }, error: authErr } = await sbAdmin.auth.getUser(token);
        if (authErr || !user) {
            return jsonRes({ success: false, error: 'Token không hợp lệ.' }, 401);
        }

        const { data: history, error: dbErr } = await sbAdmin
            .from('donations')
            .select('id, order_code, amount, message, status, is_anonymous, payos_payment_link_id, created_at')
            .eq('user_id', user.id)
            .in('status', ['PAID', 'PENDING'])
            .order('created_at', { ascending: false })
            .limit(100);

        if (dbErr) {
            console.error('Error fetching donation history:', dbErr.message);
            return jsonRes({ success: false, error: 'Không thể lấy lịch sử ủng hộ.' }, 500);
        }

        const rows = history || [];
        const pendingToVerify = rows.filter(r => r.status === 'PENDING').slice(0, 5);
        const verifyMap = new Map();

        if (pendingToVerify.length > 0 && env.PAYOS_CLIENT_ID && env.PAYOS_API_KEY) {
            await Promise.allSettled(pendingToVerify.map(async (item) => {
                const res = await fetch(`https://api-merchant.payos.vn/v2/payment-requests/${item.order_code}`, {
                    headers: {
                        'x-client-id': env.PAYOS_CLIENT_ID,
                        'x-api-key': env.PAYOS_API_KEY
                    }
                });
                if (res.ok) {
                    const pJson = await res.json().catch(() => null);
                    verifyMap.set(item.id, { status: res.status, data: pJson?.data || null });
                } else {
                    verifyMap.set(item.id, { status: res.status, data: null });
                }
            }));
        }

        const validList = [];
        const toDeleteIds = [];
        const toMarkPaidIds = [];

        for (const item of rows) {
            if (item.status === 'PAID') {
                validList.push(item);
                continue;
            }
            const vr = verifyMap.get(item.id);
            const pd = vr?.data || null;
            let isDead = vr?.status === 404;

            if (pd && pd.status === 'PAID') {
                const paidAmt = Number(pd.amountPaid ?? pd.amount);
                if (Number.isFinite(paidAmt) && paidAmt >= Number(item.amount)) {
                    item.status = 'PAID';
                    toMarkPaidIds.push(item.id);
                    validList.push(item);
                    continue;
                }
            } else if (pd && (pd.status === 'CANCELLED' || pd.status === 'EXPIRED')) {
                isDead = true;
            }

            let meta = {};
            if (item.payos_payment_link_id && item.payos_payment_link_id.startsWith('{')) {
                try { meta = JSON.parse(item.payos_payment_link_id); } catch {}
            }

            // Avoid deleting brand-new pending rows (< 60s old) racing with create.js
            const ageMs = Date.now() - new Date(item.created_at).getTime();
            if (isDead || (ageMs > 60000 && !meta.qrCode && !pd?.qrCode)) {
                toDeleteIds.push(item.id);
                continue;
            }
            validList.push(item);
        }

        // Perform scoped writes strictly for this user with context.waitUntil (never global cross-tenant DELETE)
        const cleanupTask = (async () => {
            try {
                if (toMarkPaidIds.length > 0) {
                    await sbAdmin.from('donations')
                        .update({ status: 'PAID', updated_at: new Date().toISOString() })
                        .eq('user_id', user.id)
                        .eq('status', 'PENDING')
                        .in('id', toMarkPaidIds);
                }
                if (toDeleteIds.length > 0) {
                    await sbAdmin.from('donations')
                        .delete()
                        .eq('user_id', user.id)
                        .eq('status', 'PENDING')
                        .in('id', toDeleteIds);
                }
            } catch (e) {
                console.warn('History cleanup error:', e.message);
            }
        })();

        if (typeof context.waitUntil === 'function') {
            context.waitUntil(cleanupTask);
        } else {
            await cleanupTask;
        }

        return jsonRes({ success: true, data: validList }, 200);
    } catch (err) {
        console.error('Error in donate/history:', err);
        return jsonRes({ success: false, error: 'Lỗi máy chủ.' }, 500);
    }
}
