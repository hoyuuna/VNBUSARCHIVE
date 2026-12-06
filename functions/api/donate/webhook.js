import { createClient } from '@supabase/supabase-js';
import {
    hmacSha256Hex,
    constantTimeEqual,
    parsePositiveSafeInt,
    jsonRes,
    INTERNAL_SB_OPTS
} from '../../../src/api-security.js';

function convertObjToQueryStr(object) {
    return Object.keys(object)
        .sort()
        .map(key => `${key}=${object[key] === null || object[key] === undefined ? '' : object[key]}`)
        .join('&');
}

export async function onRequestPost(context) {
    const { request, env } = context;

    try {
        if (!env.PAYOS_CHECKSUM_KEY || !env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) {
            console.error('[payOS Webhook] Missing required server env vars');
            return jsonRes({ success: false, error: 'Server misconfiguration' }, 503);
        }

        const body = await request.json().catch(() => null);
        if (!body || typeof body !== 'object') {
            return jsonRes({ success: false, error: 'Empty body' }, 400);
        }

        const { code, data, signature } = body;

        // Handle payOS webhook setup verification ping (empty data)
        if (!data || typeof data !== 'object' || !data.orderCode) {
            return jsonRes({ success: true, message: 'Webhook ping received' }, 200);
        }

        const orderCode = parsePositiveSafeInt(data.orderCode);
        if (!orderCode) {
            return jsonRes({ success: false, error: 'Invalid orderCode' }, 400);
        }

        let isVerified = false;
        let verifiedAmount = null;
        let verifiedDescription = null;

        // 1. Constant-time HMAC-SHA256 verification (never log computedSignature)
        if (typeof signature === 'string' && /^[0-9a-f]{64}$/i.test(signature.trim())) {
            const dataQueryStr = convertObjToQueryStr(data);
            const computedSignature = await hmacSha256Hex(env.PAYOS_CHECKSUM_KEY, dataQueryStr);
            if (constantTimeEqual(computedSignature, signature.trim().toLowerCase())) {
                isVerified = true;
                verifiedAmount = Number(data.amount);
                verifiedDescription = typeof data.description === 'string' ? data.description.slice(0, 300) : null;
            } else {
                console.warn(`[payOS Webhook] Signature mismatch for order ${orderCode}`);
            }
        }

        // 2. Fallback: verify directly with payOS API, trusting ONLY payOS API response fields (never request body)
        if (!isVerified && env.PAYOS_CLIENT_ID && env.PAYOS_API_KEY) {
            try {
                const verifyRes = await fetch(`https://api-merchant.payos.vn/v2/payment-requests/${orderCode}`, {
                    headers: {
                        'x-client-id': env.PAYOS_CLIENT_ID,
                        'x-api-key': env.PAYOS_API_KEY
                    }
                });
                if (verifyRes.ok) {
                    const verifyJson = await verifyRes.json();
                    if (verifyJson?.data && verifyJson.data.status === 'PAID') {
                        isVerified = true;
                        verifiedAmount = Number(verifyJson.data.amountPaid ?? verifyJson.data.amount);
                        verifiedDescription = 'Ủng hộ dự án';
                    }
                }
            } catch (vErr) {
                console.error('[payOS Webhook] Fallback API verification failed:', vErr.message);
            }
        }

        // Always fail closed when verification fails
        if (!isVerified) {
            return jsonRes({ success: false, error: 'Invalid signature' }, 400);
        }

        if (code === '00' || code === 0) {
            const sbAdmin = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, INTERNAL_SB_OPTS);

            const { data: existing, error: getErr } = await sbAdmin
                .from('donations')
                .select('id, amount, status')
                .eq('order_code', orderCode)
                .maybeSingle();

            if (getErr) {
                console.error(`[payOS Webhook] DB lookup error for ${orderCode}:`, getErr.message);
                return jsonRes({ success: false, error: 'Database error' }, 500);
            }

            if (existing) {
                if (existing.status === 'PAID') {
                    return jsonRes({ success: true, duplicate: true }, 200);
                }
                if (!Number.isFinite(verifiedAmount) || verifiedAmount < Number(existing.amount)) {
                    console.warn(`[payOS Webhook] Amount mismatch for order ${orderCode}: paid=${verifiedAmount}, expected=${existing.amount}`);
                    return jsonRes({ success: false, error: 'Amount mismatch' }, 400);
                }
                const { error: upErr } = await sbAdmin
                    .from('donations')
                    .update({ status: 'PAID', updated_at: new Date().toISOString() })
                    .eq('order_code', orderCode)
                    .eq('status', 'PENDING');

                if (upErr) {
                    console.error(`[payOS Webhook] DB update error for ${orderCode}:`, upErr.message);
                    return jsonRes({ success: false, error: 'Database error' }, 500);
                }
            } else {
                // Auto-insert ONLY using verified amount/description so attacker cannot forge amount
                const safeAmt = (Number.isFinite(verifiedAmount) && verifiedAmount > 0) ? verifiedAmount : 0;
                const { error: insErr } = await sbAdmin.from('donations').insert({
                    order_code: orderCode,
                    amount: safeAmt,
                    donor_name: 'Nhà hảo tâm',
                    status: 'PAID',
                    is_anonymous: true,
                    message: verifiedDescription || 'Ủng hộ dự án',
                    created_at: new Date().toISOString(),
                    updated_at: new Date().toISOString()
                });
                if (insErr && insErr.code !== '23505') {
                    console.error(`[payOS Webhook] DB insert error for ${orderCode}:`, insErr.message);
                    return jsonRes({ success: false, error: 'Database error' }, 500);
                }
            }
        }

        return jsonRes({ success: true }, 200);
    } catch (err) {
        console.error('[payOS Webhook] Handler error:', err);
        return jsonRes({ success: false, error: 'Internal server error' }, 500);
    }
}
