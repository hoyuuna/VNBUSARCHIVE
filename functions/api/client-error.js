import {
    validateOriginAndReferer,
    getClientIp,
    jsonRes
} from '../../src/api-security.js';
import { sendDiscordError } from '../../src/error-tracker.js';

const MAX_BODY_BYTES = 16 * 1024;
const IP_WINDOW_MS = 5 * 60 * 1000;
const IP_MAX_REPORTS = 10;
const DEDUP_WINDOW_MS = 10 * 60 * 1000;

const _ipRateMap = new Map();
const _dedupMap = new Map();

const NOISE_PATTERNS = [
    /ResizeObserver loop/i,
    /chrome-extension:\/\//i,
    /moz-extension:\/\//i,
    /safari-extension:\/\//i,
    /webkit-masked-url/i,
    /Non-Error promise rejection captured/i,
    /Loading chunk .* failed/i
];

function checkIpRate(ip) {
    const key = ip || 'unknown';
    const now = Date.now();
    let entry = _ipRateMap.get(key);
    if (!entry || now > entry.resetAt) {
        entry = { count: 0, resetAt: now + IP_WINDOW_MS };
        _ipRateMap.set(key, entry);
    }
    entry.count += 1;
    if (_ipRateMap.size > 1000) {
        for (const [k, v] of _ipRateMap) {
            if (now > v.resetAt) _ipRateMap.delete(k);
        }
    }
    return entry.count <= IP_MAX_REPORTS;
}

function isDuplicateFingerprint(fp) {
    const now = Date.now();
    const exp = _dedupMap.get(fp);
    if (exp && now < exp) return true;
    _dedupMap.set(fp, now + DEDUP_WINDOW_MS);
    if (_dedupMap.size > 1000) {
        for (const [k, v] of _dedupMap) {
            if (now > v) _dedupMap.delete(k);
        }
    }
    return false;
}

export async function onRequestPost(context) {
    const { request, env } = context;

    if (!validateOriginAndReferer(request)) {
        return jsonRes({ ok: false, error: 'Forbidden' }, 403);
    }

    const contentLength = Number(request.headers.get('content-length') || 0);
    if (contentLength > MAX_BODY_BYTES) {
        return jsonRes({ ok: false, error: 'Payload too large' }, 413);
    }

    const ip = getClientIp(request);
    if (!checkIpRate(ip)) {
        return jsonRes({ ok: true, skipped: 'rate_limited' }, 200);
    }

    const rawText = await request.text().catch(() => '');
    if (!rawText || rawText.length > MAX_BODY_BYTES) {
        return jsonRes({ ok: false, error: 'Invalid payload' }, 400);
    }

    let body = null;
    try {
        body = JSON.parse(rawText);
    } catch {
        return jsonRes({ ok: false, error: 'Invalid JSON' }, 400);
    }

    if (!body || typeof body !== 'object') {
        return jsonRes({ ok: false, error: 'Invalid payload' }, 400);
    }

    const message = String(body.message || '').trim().slice(0, 500);
    const stack = String(body.stack || '').trim().slice(0, 1500);
    const url = String(body.url || '').trim().slice(0, 300);
    const type = String(body.type || 'window.onerror').trim().slice(0, 80);
    const build = String(body.build || '').trim().slice(0, 40);
    const userId = String(body.userId || 'guest').trim().slice(0, 80);

    if (!message) {
        return jsonRes({ ok: true, skipped: 'empty' }, 200);
    }

    // Ignore cross-origin generic "Script error." with no stack or extension noise
    if ((message === 'Script error.' && !stack) || NOISE_PATTERNS.some(re => re.test(message) || re.test(stack))) {
        return jsonRes({ ok: true, skipped: 'noise' }, 200);
    }

    const fingerprint = `${type}|${url.split('?')[0]}|${message.slice(0, 120)}`;
    if (isDuplicateFingerprint(fingerprint)) {
        return jsonRes({ ok: true, skipped: 'duplicate' }, 200);
    }

    const cfRay = request.headers.get('cf-ray') || 'N/A';
    const ua = request.headers.get('user-agent') || 'N/A';

    context.waitUntil(
        sendDiscordError(env, {
            source: 'Frontend',
            type,
            level: type === 'unhandledrejection' ? 'warn' : 'error',
            url,
            message,
            stack,
            build,
            user: userId,
            cfRay,
            ua
        })
    );

    return jsonRes({ ok: true }, 200);
}
