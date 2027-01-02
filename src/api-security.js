// Shared security & validation helpers bundled into Cloudflare Pages Functions (outside functions/ so never exposed as an HTTP route)

const ALLOWED_PROD_HOSTS = new Set(['vnbusarchive.io.vn', 'www.vnbusarchive.io.vn', 'vnba.io.vn', 'www.vnba.io.vn']);
const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1']);

export const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const SNOWFLAKE_RE = /^\d{17,20}$/;
export const EMAIL_RE = /^[^\s@<>"'\\]+@[a-z0-9.-]+\.[a-z]{2,}$/i;

export function jsonRes(payload, status = 200, extraHeaders = {}) {
    return new Response(JSON.stringify(payload), {
        status,
        headers: {
            'Content-Type': 'application/json; charset=utf-8',
            'Cache-Control': 'no-store',
            ...extraHeaders
        }
    });
}

export function validateOriginAndReferer(request) {
    const reqUrl = new URL(request.url);
    const reqHost = reqUrl.hostname.toLowerCase();
    const isLocalDev = LOCAL_HOSTS.has(reqHost);

    const origin = request.headers.get('origin') || '';
    const referer = request.headers.get('referer') || '';

    const isAllowed = (raw) => {
        if (!raw) return false;
        try {
            const u = new URL(raw);
            const h = u.hostname.toLowerCase();
            if (isLocalDev && LOCAL_HOSTS.has(h) && (u.protocol === 'http:' || u.protocol === 'https:')) {
                return true;
            }
            return u.protocol === 'https:' && ALLOWED_PROD_HOSTS.has(h);
        } catch {
            return false;
        }
    };

    // If Origin is present, it MUST be valid (prevents forged Referer overriding bad Origin)
    if (origin) return isAllowed(origin);
    if (referer) return isAllowed(referer);
    return isLocalDev;
}

export function getClientIp(request) {
    // Only trust Cloudflare's edge-set CF-Connecting-IP in production
    const cfIp = (request.headers.get('CF-Connecting-IP') || '').trim();
    if (cfIp && isValidIp(cfIp)) return cfIp;
    return '';
}

export function isValidIp(ip) {
    if (typeof ip !== 'string' || ip.length < 3 || ip.length > 45) return false;
    // IPv4
    const v4 = ip.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
    if (v4) return v4.slice(1).every(o => Number(o) <= 255);
    // IPv6 (strict hex/colon, no whitespace or query chars)
    return /^[0-9a-f:]+$/i.test(ip) && ip.includes(':');
}

export function parseBanStatus(profile) {
    if (!profile || !profile.ban_status) return { banned: false, reason: '', scopes: {} };
    let b = profile.ban_status;
    if (typeof b === 'string') {
        try { b = JSON.parse(b); } catch { return { banned: false, reason: '', scopes: {} }; }
    }
    if (!b || typeof b !== 'object') return { banned: false, reason: '', scopes: {} };
    const scopes = (b.scopes && typeof b.scopes === 'object' && !Array.isArray(b.scopes)) ? b.scopes : {};
    return {
        banned: Boolean(b.banned === true || b.banned === 'true'),
        reason: typeof b.reason === 'string' ? b.reason : '',
        scopes
    };
}

export function isBannedProfile(profile) {
    return parseBanStatus(profile).banned;
}

export function getBanScope(profile, scope) {
    const st = parseBanStatus(profile);
    if (st.banned) return { scope: 'global', reason: st.reason || 'Tài khoản của bạn đã bị cấm.' };
    if (scope && st.scopes && st.scopes[scope]) {
        const entry = st.scopes[scope];
        const reason = (typeof entry === 'object' && entry !== null) ? (entry.reason || '') : (typeof entry === 'string' ? entry : '');
        return { scope, reason: reason || 'Tài khoản của bạn bị hạn chế tính năng này.' };
    }
    return null;
}

export function isBannedForScope(profile, scope) {
    return Boolean(getBanScope(profile, scope));
}

export function parsePositiveSafeInt(raw) {
    const s = String(raw ?? '').trim();
    if (!/^\d{1,15}$/.test(s)) return null;
    const n = Number(s);
    return Number.isSafeInteger(n) && n > 0 ? n : null;
}

export function escapeHtmlAttr(value) {
    return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

export function sanitizeDiscordMentions(str) {
    return String(str ?? '')
        .replace(/@(everyone|here)/gi, '@\u200b$1')
        .replace(/<@[!&]?\d+>/g, '[mention]')
        .replace(/```/g, "'''");
}

export function isSafeCdnUrl(rawUrl) {
    if (typeof rawUrl !== 'string') return false;
    try {
        const u = new URL(rawUrl);
        return u.protocol === 'https:' && u.hostname.toLowerCase() === 'cdn.vnbusarchive.io.vn' && u.pathname.length > 1;
    } catch {
        return false;
    }
}

export function extractCdnFileName(rawUrl) {
    if (!isSafeCdnUrl(rawUrl)) return null;
    const u = new URL(rawUrl);
    const seg = u.pathname.split('/').filter(Boolean).pop() || '';
    if (!seg || seg === '.' || seg === '..' || seg.includes('..')) return null;
    return seg;
}

export function hasValidImageMagic(bytes) {
    if (!bytes || bytes.length < 12) return false;
    // Reject obvious XML/HTML/SVG text headers even if disguised
    const headAscii = String.fromCharCode(...bytes.slice(0, Math.min(32, bytes.length))).trimStart().toLowerCase();
    if (headAscii.startsWith('<') || headAscii.startsWith('<?') || headAscii.startsWith('#!')) return false;

    // JPEG: FF D8 FF
    if (bytes[0] === 0xFF && bytes[1] === 0xD8 && bytes[2] === 0xFF) return true;
    // PNG: 89 50 4E 47 0D 0A 1A 0A
    if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4E && bytes[3] === 0x47 &&
        bytes[4] === 0x0D && bytes[5] === 0x0A && bytes[6] === 0x1A && bytes[7] === 0x0A) return true;
    // GIF87a / GIF89a
    if (bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x38 &&
        (bytes[4] === 0x37 || bytes[4] === 0x39) && bytes[5] === 0x61) return true;
    // WebP: RIFF....WEBP
    if (bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 &&
        bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50) return true;
    // ISO BMFF (HEIC/HEIF/AVIF/CR3): ....ftyp
    if (bytes[4] === 0x66 && bytes[5] === 0x74 && bytes[6] === 0x79 && bytes[7] === 0x70) {
        const brand = String.fromCharCode(bytes[8], bytes[9], bytes[10], bytes[11]).toLowerCase();
        if (['heic', 'heix', 'hevc', 'hevx', 'mif1', 'msf1', 'avif', 'crx ', 'heim', 'heis'].includes(brand)) return true;
    }
    // TIFF / DNG / CR2 / NEF / ARW (little-endian II*\0 or big-endian MM\0*)
    if ((bytes[0] === 0x49 && bytes[1] === 0x49 && bytes[2] === 0x2A && bytes[3] === 0x00) ||
        (bytes[0] === 0x4D && bytes[1] === 0x4D && bytes[2] === 0x00 && bytes[3] === 0x2A)) return true;
    // Olympus ORF (IIRO / IIRS) & Panasonic RW2 (IIU\0)
    if (bytes[0] === 0x49 && bytes[1] === 0x49 &&
        ((bytes[2] === 0x52 && (bytes[3] === 0x4F || bytes[3] === 0x53)) || (bytes[2] === 0x55 && bytes[3] === 0x00))) return true;
    // Fujifilm RAF
    if (bytes.length >= 15 && String.fromCharCode(...bytes.slice(0, 15)) === 'FUJIFILMCCD-RAW') return true;
    return false;
}

export async function hmacSha256Hex(keyStr, dataStr) {
    const encoder = new TextEncoder();
    const cryptoKey = await crypto.subtle.importKey(
        'raw',
        encoder.encode(keyStr),
        { name: 'HMAC', hash: 'SHA-256' },
        false,
        ['sign']
    );
    const sig = await crypto.subtle.sign('HMAC', cryptoKey, encoder.encode(dataStr));
    return Array.from(new Uint8Array(sig)).map(b => b.toString(16).padStart(2, '0')).join('');
}

export function constantTimeEqual(a, b) {
    if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
    let diff = 0;
    for (let i = 0; i < a.length; i++) {
        diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
    }
    return diff === 0;
}

export async function verifyTurnstileToken(token, env, remoteIp = '') {
    const secretKey = env.CAPTCHA_SECRET || env.TURNSTILE_SECRET_KEY;
    if (!secretKey) return { ok: false, misconfigured: true };
    if (!token || typeof token !== 'string') return { ok: false, misconfigured: false };
    const formData = new URLSearchParams();
    formData.append('secret', secretKey);
    formData.append('response', token);
    if (remoteIp) formData.append('remoteip', remoteIp);
    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: formData.toString()
    });
    if (!res.ok) return { ok: false, misconfigured: false };
    const json = await res.json().catch(() => null);
    return { ok: Boolean(json && json.success), misconfigured: false, codes: json?.['error-codes'] };
}

export async function signGuestOrderToken(orderCode, env) {
    const secret = env.PAYOS_CHECKSUM_KEY || env.SUPABASE_SERVICE_ROLE_KEY;
    if (!secret) return null;
    return hmacSha256Hex(secret, `vnba-order:${orderCode}`);
}

export async function verifyGuestOrderToken(orderCode, token, env) {
    if (!token || typeof token !== 'string') return false;
    const expected = await signGuestOrderToken(orderCode, env);
    if (!expected) return false;
    return constantTimeEqual(expected, token.trim().toLowerCase());
}

export function getBearerToken(request) {
    const h = request.headers.get('authorization') || '';
    if (!/^Bearer\s+/i.test(h)) return null;
    const t = h.replace(/^Bearer\s+/i, '').trim();
    if (!t || t === 'undefined' || t === 'null') return null;
    return t;
}

async function resilientInternalFetch(url, options) {
    const delays = [600, 1400];
    let resp = await fetch(url, options);
    for (let i = 0; i < delays.length; i++) {
        if (resp.status !== 429 && resp.status !== 502 && resp.status !== 503 && resp.status !== 504) {
            return resp;
        }
        const retryAfter = parseInt(resp.headers.get('retry-after') || '', 10);
        const waitMs = Number.isFinite(retryAfter) && retryAfter > 0 && retryAfter <= 5
            ? retryAfter * 1000
            : delays[i];
        await new Promise(r => setTimeout(r, waitMs));
        resp = await fetch(url, options);
    }
    return resp;
}

export const INTERNAL_SB_OPTS = {
    global: {
        fetch: resilientInternalFetch,
        headers: {
            Origin: 'https://www.vnbusarchive.io.vn',
            Referer: 'https://www.vnbusarchive.io.vn/'
        }
    },
    auth: { autoRefreshToken: false, persistSession: false }
};
