import { createClient } from '@supabase/supabase-js';
import { jsonRes, INTERNAL_SB_OPTS } from '../../src/api-security.js';

const SVIX_TOLERANCE_SECONDS = 300; // 5 minutes replay window

function base64ToUint8Array(b64) {
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) {
        bytes[i] = bin.charCodeAt(i);
    }
    return bytes;
}

function uint8ArrayToBase64(bytes) {
    let bin = '';
    for (let i = 0; i < bytes.length; i++) {
        bin += String.fromCharCode(bytes[i]);
    }
    return btoa(bin);
}

function timingSafeEqualStr(a, b) {
    if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
    let diff = 0;
    for (let i = 0; i < a.length; i++) {
        diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
    }
    return diff === 0;
}

async function verifySvixSignature(request, rawBody, secret) {
    const svixId = request.headers.get('svix-id') || '';
    const svixTimestamp = request.headers.get('svix-timestamp') || '';
    const svixSignature = request.headers.get('svix-signature') || '';
    if (!svixId || !svixTimestamp || !svixSignature) return false;

    const tsNum = Number(svixTimestamp);
    if (!Number.isFinite(tsNum)) return false;
    const nowSec = Math.floor(Date.now() / 1000);
    if (Math.abs(nowSec - tsNum) > SVIX_TOLERANCE_SECONDS) return false;

    const rawSecret = secret.startsWith('whsec_') ? secret.slice(6) : secret;
    let keyBytes;
    try {
        keyBytes = base64ToUint8Array(rawSecret);
    } catch {
        return false;
    }

    const key = await crypto.subtle.importKey(
        'raw',
        keyBytes,
        { name: 'HMAC', hash: 'SHA-256' },
        false,
        ['sign']
    );

    const signedContent = `${svixId}.${svixTimestamp}.${rawBody}`;
    const sigBuf = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(signedContent));
    const expectedB64 = uint8ArrayToBase64(new Uint8Array(sigBuf));

    const candidates = svixSignature.trim().split(/\s+/);
    for (const entry of candidates) {
        const commaIdx = entry.indexOf(',');
        if (commaIdx === -1) continue;
        const version = entry.slice(0, commaIdx);
        const sigVal = entry.slice(commaIdx + 1);
        if (version === 'v1' && timingSafeEqualStr(sigVal, expectedB64)) {
            return true;
        }
    }
    return false;
}

export async function onRequest(context) {
    const { request, env } = context;

    if (request.method !== 'POST') {
        return jsonRes({ error: 'Method Not Allowed' }, 405);
    }

    const webhookSecret = env.RESEND_WEBHOOK_SECRET;
    if (!webhookSecret) {
        console.error('[Resend Webhook] Missing RESEND_WEBHOOK_SECRET');
        return jsonRes({ error: 'Webhook not configured' }, 500);
    }

    const rawBody = await request.text();
    const isValid = await verifySvixSignature(request, rawBody, webhookSecret);
    if (!isValid) {
        return jsonRes({ error: 'Invalid webhook signature' }, 401);
    }

    let payload;
    try {
        payload = JSON.parse(rawBody);
    } catch {
        return jsonRes({ error: 'Invalid JSON payload' }, 400);
    }

    const eventType = payload?.type || '';
    if (eventType !== 'email.bounced' && eventType !== 'email.failed') {
        return jsonRes({ ok: true, ignored: true, eventType }, 200);
    }

    const emailData = payload?.data || {};
    const emailId = typeof emailData.email_id === 'string' ? emailData.email_id.trim() : '';
    const subject = typeof emailData.subject === 'string' ? emailData.subject : '';
    const subjectMatch = subject.match(/\[Ticket #([A-Z0-9]{4,12})\]/i);
    const parsedTicketId = subjectMatch ? subjectMatch[1].toUpperCase() : '';

    if (!emailId && !parsedTicketId) {
        return jsonRes({ ok: true, matched: false }, 200);
    }

    if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) {
        return jsonRes({ error: 'Database not configured' }, 500);
    }

    const supabaseAdmin = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, INTERNAL_SB_OPTS);
    const { data: pendingRows, error: fetchErr } = await supabaseAdmin
        .from('edit_requests')
        .select('id, status, new_data')
        .eq('license_plate', 'SUPPORT_TICKET')
        .eq('status', 'pending')
        .order('created_at', { ascending: false })
        .limit(200);

    if (fetchErr || !Array.isArray(pendingRows) || pendingRows.length === 0) {
        return jsonRes({ ok: true, matched: false }, 200);
    }

    const matchedRow = pendingRows.find((row) => {
        const nd = row.new_data && typeof row.new_data === 'object' ? row.new_data : {};
        if (emailId && nd.resend_email_id && String(nd.resend_email_id) === emailId) return true;
        if (parsedTicketId && nd.ticket_id && String(nd.ticket_id).toUpperCase() === parsedTicketId) return true;
        return false;
    });

    if (!matchedRow) {
        return jsonRes({ ok: true, matched: false }, 200);
    }

    const existingData = matchedRow.new_data && typeof matchedRow.new_data === 'object' ? matchedRow.new_data : {};
    const bounceDetail = String(
        emailData?.bounce?.message
        || emailData?.bounce?.subType
        || emailData?.failed?.reason
        || eventType
    ).slice(0, 300);

    const cancelReasonVi = 'Yêu cầu đã tự động bị hủy do không thể gửi email xác nhận đến địa chỉ bạn cung cấp (email không tồn tại hoặc bị máy chủ nhận từ chối).';
    const updatedData = {
        ...existingData,
        admin_note: cancelReasonVi,
        manager_reply: cancelReasonVi,
        auto_cancelled_reason: eventType,
        bounce_detail: bounceDetail,
        resolved_by: 'Hệ thống (Resend)',
        resolved_at: new Date().toISOString()
    };

    const { error: updErr } = await supabaseAdmin
        .from('edit_requests')
        .update({ status: 'denied', new_data: updatedData })
        .eq('id', matchedRow.id);

    if (updErr) {
        console.error('[Resend Webhook] DB update error:', updErr.message);
        return jsonRes({ error: 'Database update failed' }, 500);
    }

    // Update Discord message to clearly mark the ticket as auto-cancelled (so staff isn't confused)
    const discordMsgId = existingData.discord_message_id;
    const discordChannelId = existingData.discord_channel_id || env.DISCORD_REPORT_CHANNEL_ID;
    if (discordMsgId && discordChannelId && env.DISCORD_BOT_TOKEN) {
        try {
            const ticketCode = existingData.ticket_id || parsedTicketId || String(matchedRow.id);
            const supportTitle = existingData.support_type || 'Hỗ trợ';
            const cancelledEmbed = {
                title: `🚫 [ĐÃ TỰ ĐỘNG HỦY] [Ticket #${ticketCode}] ${supportTitle}`,
                color: 0x71717a,
                description: `**Lý do tự động hủy:** Email xác nhận gửi tới \`${existingData.sender_email || 'N/A'}\` bị trả lại / thất bại (${eventType}).\n**Chi tiết:** ${bounceDetail}\n\nYêu cầu này đã được hệ thống tự động đánh dấu hủy trên web.`,
                timestamp: new Date().toISOString()
            };
            await fetch(`https://discord.com/api/v10/channels/${encodeURIComponent(discordChannelId)}/messages/${encodeURIComponent(discordMsgId)}`, {
                method: 'PATCH',
                headers: {
                    'Authorization': `Bot ${env.DISCORD_BOT_TOKEN}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ embeds: [cancelledEmbed], allowed_mentions: { parse: [] } })
            });
        } catch (discordErr) {
            console.error('[Resend Webhook] Failed to update Discord message:', discordErr?.message || discordErr);
        }
    }

    return jsonRes({
        ok: true,
        cancelled: true,
        ticketId: existingData.ticket_id || parsedTicketId || matchedRow.id
    }, 200);
}
