import { createClient } from '@supabase/supabase-js';
import {
    validateOriginAndReferer,
    getBearerToken,
    isBannedProfile,
    hmacSha256Hex,
    constantTimeEqual,
    jsonRes,
    INTERNAL_SB_OPTS
} from '../../../src/api-security.js';

const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

function base32Encode(bytes) {
    let bits = 0;
    let value = 0;
    let output = '';
    for (let i = 0; i < bytes.length; i++) {
        value = (value << 8) | bytes[i];
        bits += 8;
        while (bits >= 5) {
            output += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
            bits -= 5;
        }
    }
    if (bits > 0) {
        output += BASE32_ALPHABET[(value << (5 - bits)) & 31];
    }
    return output;
}

function base32Decode(str) {
    const clean = String(str || '').toUpperCase().replace(/[^A-Z2-7]/g, '');
    let bits = 0;
    let value = 0;
    const out = [];
    for (let i = 0; i < clean.length; i++) {
        const idx = BASE32_ALPHABET.indexOf(clean[i]);
        if (idx === -1) continue;
        value = (value << 5) | idx;
        bits += 5;
        if (bits >= 8) {
            out.push((value >>> (bits - 8)) & 255);
            bits -= 8;
        }
    }
    return new Uint8Array(out);
}

async function generateTotp(secretBase32, counter) {
    const keyBytes = base32Decode(secretBase32);
    const buf = new ArrayBuffer(8);
    const view = new DataView(buf);
    view.setUint32(0, Math.floor(counter / 0x100000000), false);
    view.setUint32(4, counter >>> 0, false);

    const cryptoKey = await crypto.subtle.importKey(
        'raw',
        keyBytes,
        { name: 'HMAC', hash: 'SHA-1' },
        false,
        ['sign']
    );
    const hmac = new Uint8Array(await crypto.subtle.sign('HMAC', cryptoKey, buf));
    const offset = hmac[hmac.length - 1] & 0x0f;
    const binCode =
        ((hmac[offset] & 0x7f) << 24) |
        ((hmac[offset + 1] & 0xff) << 16) |
        ((hmac[offset + 2] & 0xff) << 8) |
        (hmac[offset + 3] & 0xff);
    return String(binCode % 1000000).padStart(6, '0');
}

async function verifyTotp(secretBase32, rawCode) {
    const code = String(rawCode || '').replace(/\s+/g, '');
    if (!/^\d{6}$/.test(code)) return false;
    const step = Math.floor(Date.now() / 1000 / 30);
    for (let delta = -1; delta <= 1; delta++) {
        const expected = await generateTotp(secretBase32, step + delta);
        if (constantTimeEqual(expected, code)) return true;
    }
    return false;
}

async function sha256Hex(str) {
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(str));
    return Array.from(new Uint8Array(digest)).map(b => b.toString(16).padStart(2, '0')).join('');
}

function generateBackupCodes(count = 6) {
    const codes = [];
    for (let i = 0; i < count; i++) {
        const b = crypto.getRandomValues(new Uint8Array(4));
        const hex = Array.from(b).map(x => x.toString(16).padStart(2, '0')).join('').toUpperCase();
        codes.push(`${hex.slice(0, 4)}-${hex.slice(4, 8)}`);
    }
    return codes;
}

async function sign2faSessionToken(userId, env) {
    const exp = Math.floor(Date.now() / 1000) + 7 * 24 * 3600;
    const payload = `${userId}:${exp}`;
    const sig = await hmacSha256Hex(env.SUPABASE_SERVICE_ROLE_KEY, `vnba-2fa:${payload}`);
    return `${payload}:${sig}`;
}

async function verify2faSessionToken(token, userId, env) {
    if (!token || typeof token !== 'string') return false;
    const parts = token.split(':');
    if (parts.length !== 3) return false;
    const [uid, expStr, sig] = parts;
    if (uid !== userId) return false;
    const exp = Number(expStr);
    if (!Number.isFinite(exp) || exp < Math.floor(Date.now() / 1000)) return false;
    const expected = await hmacSha256Hex(env.SUPABASE_SERVICE_ROLE_KEY, `vnba-2fa:${uid}:${expStr}`);
    return constantTimeEqual(expected, sig);
}

export async function onRequest(context) {
    const { request, env } = context;
    if (request.method !== 'POST' && request.method !== 'GET') {
        return jsonRes({ success: false, error: 'Method Not Allowed' }, 405);
    }
    if (!validateOriginAndReferer(request)) {
        return jsonRes({ success: false, error: 'Forbidden' }, 403);
    }

    try {
        const token = getBearerToken(request);
        if (!token) return jsonRes({ success: false, error: 'Chưa xác thực.' }, 401);
        if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) {
            return jsonRes({ success: false, error: 'Lỗi cấu hình máy chủ.' }, 500);
        }

        const sbAdmin = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, INTERNAL_SB_OPTS);
        const { data: { user }, error: authErr } = await sbAdmin.auth.getUser(token);
        if (authErr || !user) return jsonRes({ success: false, error: 'Phiên đăng nhập không hợp lệ.' }, 401);

        const { data: profile } = await sbAdmin
            .from('profiles')
            .select('username, role, ban_status')
            .eq('id', user.id)
            .maybeSingle();

        if (isBannedProfile(profile)) {
            return jsonRes({ success: false, error: 'Tài khoản đã bị cấm.' }, 403);
        }

        const isStaff = Boolean(profile && (profile.role === 'admin' || profile.role === 'manager'));
        const body = request.method === 'POST' ? (await request.json().catch(() => ({}))) : {};
        const action = request.method === 'GET' ? 'status' : String(body.action || 'status');

        const { data: row } = await sbAdmin
            .from('user_2fa')
            .select('user_id, secret, enabled, backup_codes, verified_at')
            .eq('user_id', user.id)
            .maybeSingle();

        if (action === 'status') {
            const clientVerifyToken = request.headers.get('X-2FA-Token') || body.verify_token || '';
            const sessionVerified = !row?.enabled || await verify2faSessionToken(clientVerifyToken, user.id, env);
            const backupRemaining = Array.isArray(row?.backup_codes) ? row.backup_codes.length : 0;
            return jsonRes({
                success: true,
                enabled: Boolean(row && row.enabled),
                required_for_role: isStaff,
                verified_session: sessionVerified,
                backup_remaining: backupRemaining,
                verified_at: row?.verified_at || null
            }, 200);
        }

        if (action === 'setup') {
            if (row && row.enabled) {
                return jsonRes({ success: false, error: 'Xác thực 2 bước đã được bật.' }, 400);
            }
            const secretBytes = crypto.getRandomValues(new Uint8Array(20));
            const secret = base32Encode(secretBytes);
            const { error: upErr } = await sbAdmin
                .from('user_2fa')
                .upsert({ user_id: user.id, secret, enabled: false, backup_codes: [] }, { onConflict: 'user_id' });
            if (upErr) throw upErr;

            const accountLabel = encodeURIComponent(profile?.username || user.email || user.id);
            const otpauthUri = `otpauth://totp/VNBUSARCHIVE:${accountLabel}?secret=${secret}&issuer=VNBUSARCHIVE&algorithm=SHA1&digits=6&period=30`;
            return jsonRes({ success: true, secret, otpauth_uri: otpauthUri }, 200);
        }

        if (action === 'enable') {
            if (!row || !row.secret) {
                return jsonRes({ success: false, error: 'Chưa khởi tạo mã 2FA. Vui lòng thử lại.' }, 400);
            }
            if (row.enabled) {
                return jsonRes({ success: false, error: 'Xác thực 2 bước đã được bật.' }, 400);
            }
            const ok = await verifyTotp(row.secret, body.code);
            if (!ok) {
                return jsonRes({ success: false, error: 'Mã xác thực 6 số không đúng hoặc đã hết hạn.' }, 400);
            }
            const plainCodes = generateBackupCodes(6);
            const hashedCodes = await Promise.all(plainCodes.map(c => sha256Hex(c)));
            const { error: updErr } = await sbAdmin
                .from('user_2fa')
                .update({ enabled: true, backup_codes: hashedCodes, verified_at: new Date().toISOString() })
                .eq('user_id', user.id);
            if (updErr) throw updErr;

            const verifyToken = await sign2faSessionToken(user.id, env);
            return jsonRes({ success: true, backup_codes: plainCodes, verify_token: verifyToken }, 200);
        }

        if (action === 'verify') {
            if (!row || !row.enabled || !row.secret) {
                const verifyToken = await sign2faSessionToken(user.id, env);
                return jsonRes({ success: true, verify_token: verifyToken }, 200);
            }
            const rawCode = String(body.code || '').trim().toUpperCase();
            let valid = await verifyTotp(row.secret, rawCode);
            let usedBackup = false;

            if (!valid && Array.isArray(row.backup_codes) && row.backup_codes.length > 0) {
                const hashed = await sha256Hex(rawCode);
                const idx = row.backup_codes.findIndex(h => typeof h === 'string' && constantTimeEqual(h, hashed));
                if (idx !== -1) {
                    valid = true;
                    usedBackup = true;
                    const remaining = row.backup_codes.filter((_, i) => i !== idx);
                    await sbAdmin.from('user_2fa').update({ backup_codes: remaining }).eq('user_id', user.id);
                }
            }

            if (!valid) {
                return jsonRes({ success: false, error: 'Mã xác thực không đúng hoặc đã hết hạn.' }, 400);
            }
            const verifyToken = await sign2faSessionToken(user.id, env);
            return jsonRes({ success: true, verify_token: verifyToken, used_backup: usedBackup }, 200);
        }

        if (action === 'rotate_backup') {
            if (!row || !row.enabled || !row.secret) {
                return jsonRes({ success: false, error: 'Xác thực 2 bước chưa được bật.' }, 400);
            }
            const ok = await verifyTotp(row.secret, body.code);
            if (!ok) {
                return jsonRes({ success: false, error: 'Mã OTP 6 số không đúng.' }, 400);
            }
            const plainCodes = generateBackupCodes(6);
            const hashedCodes = await Promise.all(plainCodes.map(c => sha256Hex(c)));
            const { error: updErr } = await sbAdmin
                .from('user_2fa')
                .update({ backup_codes: hashedCodes })
                .eq('user_id', user.id);
            if (updErr) throw updErr;
            return jsonRes({ success: true, backup_codes: plainCodes }, 200);
        }

        if (action === 'disable') {
            if (!row || !row.enabled) {
                return jsonRes({ success: true }, 200);
            }
            const rawCode = String(body.code || '').trim().toUpperCase();
            let valid = await verifyTotp(row.secret, rawCode);
            if (!valid && Array.isArray(row.backup_codes) && row.backup_codes.length > 0) {
                const hashed = await sha256Hex(rawCode);
                valid = row.backup_codes.some(h => typeof h === 'string' && constantTimeEqual(h, hashed));
            }
            if (!valid) {
                return jsonRes({ success: false, error: 'Mã xác thực không đúng.' }, 400);
            }
            await sbAdmin.from('user_2fa').delete().eq('user_id', user.id);
            return jsonRes({ success: true }, 200);
        }

        return jsonRes({ success: false, error: 'Invalid action' }, 400);
    } catch (e) {
        console.error('[2FA API ERROR]:', e);
        return jsonRes({ success: false, error: 'Lỗi máy chủ, vui lòng thử lại.' }, 500);
    }
}
