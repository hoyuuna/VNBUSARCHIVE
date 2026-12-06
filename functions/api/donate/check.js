import { createClient } from '@supabase/supabase-js';
import {
    validateOriginAndReferer,
    getBearerToken,
    parsePositiveSafeInt,
    verifyGuestOrderToken,
    jsonRes,
    INTERNAL_SB_OPTS
} from '../../../src/api-security.js';

export async function onRequestGet(context) {
    const { request, env } = context;

    if (!validateOriginAndReferer(request)) {
        return jsonRes({ success: false, error: 'Forbidden' }, 403);
    }

    try {
        if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) {
            return jsonRes({ success: false, error: 'Lỗi cấu hình máy chủ.' }, 500);
        }

        const url = new URL(request.url);
        const orderCode = parsePositiveSafeInt(url.searchParams.get('orderCode'));
        if (!orderCode) {
            return jsonRes({ success: false, error: 'orderCode không hợp lệ.' }, 400);
        }

        const sbAdmin = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, INTERNAL_SB_OPTS);

        const { data: donation, error: dbErr } = await sbAdmin
            .from('donations')
            .select('id, order_code, user_id, donor_name, amount, status, is_anonymous, payos_payment_link_id, created_at')
            .eq('order_code', orderCode)
            .maybeSingle();

        if (dbErr) {
            console.error('Error fetching donation:', dbErr.message);
            return jsonRes({ success: false, error: 'Lỗi kiểm tra trạng thái.' }, 500);
        }

        if (!donation) {
            return jsonRes({ success: false, error: 'Không tìm thấy thông tin ủng hộ.' }, 404);
        }

        // Verify caller is order owner (logged-in user_id match) OR holds valid HMAC guest orderToken
        const token = getBearerToken(request);
        const orderToken = url.searchParams.get('ot') || request.headers.get('x-order-token') || '';
        let isOwner = false;
        if (donation.user_id && token) {
            const { data: { user } } = await sbAdmin.auth.getUser(token);
            if (user && user.id === donation.user_id) isOwner = true;
        }
        if (!isOwner && orderToken) {
            isOwner = await verifyGuestOrderToken(orderCode, orderToken, env);
        }

        if (!isOwner) {
            return jsonRes({ success: false, error: 'Bạn không có quyền xem đơn ủng hộ này.' }, 403);
        }

        let meta = {};
        if (donation.payos_payment_link_id) {
            try {
                if (donation.payos_payment_link_id.startsWith('{')) {
                    meta = JSON.parse(donation.payos_payment_link_id);
                } else {
                    meta = { paymentLinkId: donation.payos_payment_link_id };
                }
            } catch {}
        }

        let payosData = null;

        if (donation.status === 'PENDING' && env.PAYOS_CLIENT_ID && env.PAYOS_API_KEY) {
            try {
                const payosRes = await fetch(`https://api-merchant.payos.vn/v2/payment-requests/${orderCode}`, {
                    method: 'GET',
                    headers: {
                        'x-client-id': env.PAYOS_CLIENT_ID,
                        'x-api-key': env.PAYOS_API_KEY
                    }
                });
                if (payosRes.ok) {
                    const payosJson = await payosRes.json().catch(() => null);
                    if (payosJson && (payosJson.code === '00' || payosJson.code === 0) && payosJson.data) {
                        payosData = payosJson.data;
                        if (payosData.status === 'PAID') {
                            const paidAmt = Number(payosData.amountPaid ?? payosData.amount);
                            if (Number.isFinite(paidAmt) && paidAmt >= Number(donation.amount)) {
                                await sbAdmin
                                    .from('donations')
                                    .update({ status: 'PAID', updated_at: new Date().toISOString() })
                                    .eq('order_code', orderCode)
                                    .eq('status', 'PENDING');
                                donation.status = 'PAID';
                            }
                        } else if (payosData.status === 'CANCELLED' || payosData.status === 'EXPIRED') {
                            // Never destructively delete on transient missing qrCode; only mark when payOS explicitly says CANCELLED/EXPIRED
                            await sbAdmin
                                .from('donations')
                                .delete()
                                .eq('order_code', orderCode)
                                .eq('status', 'PENDING');
                            return jsonRes({
                                success: false,
                                status: payosData.status,
                                error: 'Đơn ủng hộ đã hết hạn hoặc bị hủy.'
                            }, 200);
                        }
                    }
                }
            } catch (pErr) {
                console.error('Error fetching payOS status:', pErr.message);
            }
        }

        const qrCode = meta.qrCode || payosData?.qrCode || null;
        const isAnon = Boolean(donation.is_anonymous);

        return jsonRes({
            success: true,
            orderCode: donation.order_code,
            status: donation.status,
            amount: donation.amount,
            is_anonymous: isAnon,
            donor_name: isAnon ? 'Nhà hảo tâm ẩn danh' : (donation.donor_name || 'Nhà hảo tâm'),
            is_logged_in: Boolean(donation.user_id),
            qrCode,
            accountNumber: meta.accountNumber || payosData?.accountNumber || null,
            accountName: meta.accountName || payosData?.accountName || null,
            description: meta.description || payosData?.description || `VNBA ${donation.order_code}`,
            checkoutUrl: meta.checkoutUrl || payosData?.checkoutUrl || null
        }, 200);
    } catch (err) {
        console.error('Error in donate/check:', err);
        return jsonRes({ success: false, error: 'Lỗi kiểm tra trạng thái.' }, 500);
    }
}
