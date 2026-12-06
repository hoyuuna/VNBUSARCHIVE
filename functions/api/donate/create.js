import { createClient } from '@supabase/supabase-js';
import {
    validateOriginAndReferer,
    getBearerToken,
    hmacSha256Hex,
    signGuestOrderToken,
    isBannedProfile,
    jsonRes,
    INTERNAL_SB_OPTS
} from '../../../src/api-security.js';

function generateOrderCode() {
    // 13-digit cryptographically random integer safe for JS Number & payOS (max 9007199254740991)
    const buf = new Uint32Array(2);
    crypto.getRandomValues(buf);
    const rand = (buf[0] % 900000) + 100000; // 6 digits
    const ts = String(Date.now()).slice(-7);  // 7 digits
    return Number(`${ts}${rand}`);
}

export async function onRequestPost(context) {
    const { request, env } = context;

    if (!validateOriginAndReferer(request)) {
        return jsonRes({ success: false, error: 'Forbidden' }, 403);
    }

    try {
        if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) {
            return jsonRes({ success: false, error: 'Lỗi cấu hình máy chủ.' }, 500);
        }
        if (!env.PAYOS_CLIENT_ID || !env.PAYOS_API_KEY || !env.PAYOS_CHECKSUM_KEY) {
            return jsonRes({ success: false, error: 'Cổng thanh toán tạm thời chưa khả dụng.' }, 503);
        }

        const body = await request.json().catch(() => null);
        if (!body || typeof body !== 'object') {
            return jsonRes({ success: false, error: 'Dữ liệu không hợp lệ.' }, 400);
        }

        const rawAmt = String(body.amount ?? '').trim();
        if (!/^\d{1,9}$/.test(rawAmt)) {
            return jsonRes({ success: false, error: 'Số tiền ủng hộ không hợp lệ.' }, 400);
        }
        const amt = Number(rawAmt);
        if (amt < 2000) {
            return jsonRes({ success: false, error: 'Số tiền ủng hộ tối thiểu là 2.000 VNĐ.' }, 400);
        }
        if (amt > 100000000) {
            return jsonRes({ success: false, error: 'Số tiền ủng hộ tối đa là 100.000.000 VNĐ.' }, 400);
        }

        const cleanMessage = typeof body.message === 'string' ? body.message.trim().slice(0, 300) : '';

        const sbAdmin = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, INTERNAL_SB_OPTS);

        let userId = null;
        let donorName = 'Nhà hảo tâm ẩn danh';
        let isAnonymous = true;

        const token = getBearerToken(request);
        if (token) {
            const { data: { user } } = await sbAdmin.auth.getUser(token);
            if (user) {
                const { data: profile } = await sbAdmin
                    .from('profiles')
                    .select('username, ban_status')
                    .eq('id', user.id)
                    .maybeSingle();
                if (isBannedProfile(profile)) {
                    return jsonRes({ success: false, error: 'Tài khoản của bạn đã bị cấm.' }, 403);
                }
                userId = user.id;
                donorName = profile?.username || 'Thành viên VNBUSARCHIVE';
                isAnonymous = false;
            }
        }

        const orderCode = generateOrderCode();
        const orderToken = await signGuestOrderToken(orderCode, env);

        const reqUrl = new URL(request.url);
        const isLocal = reqUrl.hostname === 'localhost' || reqUrl.hostname === '127.0.0.1';
        const origin = isLocal ? reqUrl.origin : 'https://www.vnbusarchive.io.vn';
        const description = `VNBA ${orderCode}`.slice(0, 25);
        const returnUrl = `${origin}/support-us?orderCode=${orderCode}${!userId && orderToken ? `&ot=${encodeURIComponent(orderToken)}` : ''}`;
        const cancelUrl = `${origin}/support-us?orderCode=${orderCode}&status=cancelled${!userId && orderToken ? `&ot=${encodeURIComponent(orderToken)}` : ''}`;

        const rawSignatureString = `amount=${amt}&cancelUrl=${cancelUrl}&description=${description}&orderCode=${orderCode}&returnUrl=${returnUrl}`;
        const signature = await hmacSha256Hex(env.PAYOS_CHECKSUM_KEY, rawSignatureString);

        const { error: dbErr } = await sbAdmin.from('donations').insert({
            order_code: orderCode,
            user_id: userId,
            donor_name: donorName,
            amount: amt,
            message: cleanMessage,
            status: 'PENDING',
            is_anonymous: isAnonymous
        });

        if (dbErr) {
            console.error('DB Insert Donation Error:', dbErr.message);
            return jsonRes({ success: false, error: 'Không thể tạo đơn ủng hộ trên cơ sở dữ liệu.' }, 500);
        }

        const payosRes = await fetch('https://api-merchant.payos.vn/v2/payment-requests', {
            method: 'POST',
            headers: {
                'x-client-id': env.PAYOS_CLIENT_ID,
                'x-api-key': env.PAYOS_API_KEY,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ orderCode, amount: amt, description, returnUrl, cancelUrl, signature })
        });

        const payosJson = payosRes.ok ? await payosRes.json().catch(() => null) : null;
        if (!payosRes.ok || !payosJson || (payosJson.code !== '00' && payosJson.code !== 0)) {
            // Roll back orphaned pending order
            await sbAdmin.from('donations').delete().eq('order_code', orderCode).eq('status', 'PENDING');
            return jsonRes({ success: false, error: 'Lỗi khởi tạo cổng thanh toán payOS.' }, 400);
        }

        const payosMeta = JSON.stringify({
            paymentLinkId: payosJson.data?.paymentLinkId || null,
            qrCode: payosJson.data?.qrCode || null,
            accountNumber: payosJson.data?.accountNumber || null,
            accountName: payosJson.data?.accountName || null,
            bin: payosJson.data?.bin || null,
            checkoutUrl: payosJson.data?.checkoutUrl || null,
            description
        });

        const { error: metaErr } = await sbAdmin.from('donations')
            .update({ payos_payment_link_id: payosMeta })
            .eq('order_code', orderCode);
        if (metaErr) console.warn('Failed storing payosMeta:', metaErr.message);

        return jsonRes({
            success: true,
            orderCode,
            orderToken,
            amount: amt,
            description,
            accountName: payosJson.data?.accountName,
            accountNumber: payosJson.data?.accountNumber,
            bin: payosJson.data?.bin,
            checkoutUrl: payosJson.data?.checkoutUrl,
            qrCode: payosJson.data?.qrCode
        }, 200);
    } catch (err) {
        console.error('Error in donate/create:', err);
        return jsonRes({ success: false, error: 'Lỗi máy chủ nội bộ khi tạo thanh toán.' }, 500);
    }
}
