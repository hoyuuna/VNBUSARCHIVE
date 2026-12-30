const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const errors = [];
const warnings = [];

function fail(msg) {
    errors.push(msg);
    console.error(`[FAIL] ${msg}`);
}

function warn(msg) {
    warnings.push(msg);
    console.warn(`[WARN] ${msg}`);
}

function ok(msg) {
    console.log(`[OK]   ${msg}`);
}

function walkJs(dir, out = []) {
    if (!fs.existsSync(dir)) return out;
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, ent.name);
        if (ent.isDirectory()) {
            if (ent.name === 'node_modules' || ent.name === '.git') continue;
            walkJs(full, out);
        } else if (ent.name.endsWith('.js')) {
            out.push(full);
        }
    }
    return out;
}

// 1. Validate JSON configs
for (const rel of ['csp.json', 'package.json', 'public/_routes.json']) {
    const full = path.join(ROOT, rel);
    if (!fs.existsSync(full)) {
        fail(`Missing required JSON file: ${rel}`);
        continue;
    }
    try {
        JSON.parse(fs.readFileSync(full, 'utf8'));
        ok(`JSON valid: ${rel}`);
    } catch (e) {
        fail(`Invalid JSON in ${rel}: ${e.message}`);
    }
}

// 2. Verify generated public/index.html, placeholders, manifests, and referenced assets
const indexPath = path.join(ROOT, 'public', 'index.html');
if (!fs.existsSync(indexPath)) {
    fail('Missing public/index.html (run node build-core.js first)');
} else {
    const html = fs.readFileSync(indexPath, 'utf8');
    const placeholders = [
        'BUILD_VERSION_PLACEHOLDER',
        'BUILD_HASH_PLACEHOLDER',
        'CHUNKS_MANIFEST_PLACEHOLDER',
        'THEME_CSS_MANIFEST_PLACEHOLDER',
        'TAILWIND_CSS_PATH_PLACEHOLDER'
    ];
    for (const p of placeholders) {
        if (html.includes(p)) fail(`Unreplaced placeholder in public/index.html: ${p}`);
    }

    const assertAssetExists = (webPath, label) => {
        const clean = String(webPath || '').split('?')[0].replace(/^\/+/, '');
        const diskPath = path.join(ROOT, 'public', clean);
        if (!clean || !fs.existsSync(diskPath) || fs.statSync(diskPath).size === 0) {
            fail(`Missing or empty ${label} asset on disk: ${webPath}`);
        }
    };

    const chunksMatch = html.match(/window\.__VNBA_CHUNKS__\s*=\s*(\{[^;]+\});/);
    if (!chunksMatch) {
        fail('Could not find window.__VNBA_CHUNKS__ manifest in public/index.html');
    } else {
        try {
            const manifest = JSON.parse(chunksMatch[1]);
            for (const [k, v] of Object.entries(manifest)) {
                assertAssetExists(v, `chunk:${k}`);
            }
            ok(`Verified ${Object.keys(manifest).length} lazy chunk assets in public/chunks/`);
        } catch (e) {
            fail(`Invalid __VNBA_CHUNKS__ JSON: ${e.message}`);
        }
    }

    const themeMatch = html.match(/window\.__VNBA_THEME_CSS__\s*=\s*(\{[^;]+\});/);
    if (!themeMatch) {
        fail('Could not find window.__VNBA_THEME_CSS__ manifest in public/index.html');
    } else {
        try {
            const manifest = JSON.parse(themeMatch[1]);
            for (const [k, v] of Object.entries(manifest)) {
                assertAssetExists(v, `theme:${k}`);
            }
            ok(`Verified theme CSS assets (${Object.keys(manifest).join(', ')})`);
        } catch (e) {
            fail(`Invalid __VNBA_THEME_CSS__ JSON: ${e.message}`);
        }
    }

    const appScriptMatch = html.match(/<script\s+defer\s+src="(\/app\.[0-9a-f]{12}\.js)"/);
    if (!appScriptMatch) fail('Missing hashed /app.<hash>.js script tag in public/index.html');
    else assertAssetExists(appScriptMatch[1], 'core bundle');

    const twLinkMatch = html.match(/<link\s+href="(\/tailwind(?:\.[0-9a-f]{12})?\.css(?:\?[^"]*)?)"/);
    if (!twLinkMatch) fail('Missing tailwind CSS link in public/index.html');
    else assertAssetExists(twLinkMatch[1], 'tailwind CSS');
}

// 3. Verify public/_headers security & cache directives
const headersPath = path.join(ROOT, 'public', '_headers');
if (!fs.existsSync(headersPath)) {
    fail('Missing public/_headers');
} else {
    const headers = fs.readFileSync(headersPath, 'utf8');
    const requiredSnippets = [
        'Content-Security-Policy:',
        'Strict-Transport-Security:',
        'X-Frame-Options: DENY',
        'X-Content-Type-Options: nosniff',
        'Referrer-Policy:',
        'Permissions-Policy:',
        '/chunks/*.js',
        '/tailwind.*.css',
        '/css/light.*.css',
        '/css/dark.*.css'
    ];
    for (const s of requiredSnippets) {
        if (!headers.includes(s)) fail(`Missing required directive in public/_headers: ${s}`);
    }
    ok('public/_headers security and cache directives verified');
}

// 4. Full JS syntax check across build script, frontend source, generated bundles, chunks, and backend
const jsTargets = [
    path.join(ROOT, 'build-core.js'),
    ...walkJs(path.join(ROOT, 'src')),
    ...walkJs(path.join(ROOT, 'functions')),
    path.join(ROOT, 'public', 'app.js'),
    ...walkJs(path.join(ROOT, 'public', 'chunks'))
].filter(f => fs.existsSync(f));

let syntaxFailed = 0;
for (const file of jsTargets) {
    try {
        execFileSync(process.execPath, ['--check', file], { stdio: 'pipe' });
    } catch (e) {
        syntaxFailed++;
        const rel = path.relative(ROOT, file);
        fail(`JS syntax error in ${rel}: ${(e.stderr || e.message || '').toString().trim().split('\n')[0]}`);
    }
}
if (syntaxFailed === 0) ok(`JS syntax check passed for all ${jsTargets.length} files`);

// 5. API Origin/Referer protection audit
const PUBLIC_API_ALLOWLIST = new Set([
    'functions/api/embed.js',
    'functions/api/sitemap.js',
    'functions/api/resend-webhook.js',
    'functions/api/donate/webhook.js',
    'functions/api/donate/supporters.js',
    'functions/api/rest/[[path]].js',
    'functions/api/v1/[[path]].js'
]);
const apiFiles = walkJs(path.join(ROOT, 'functions', 'api'));
for (const file of apiFiles) {
    const rel = path.relative(ROOT, file).replace(/\\/g, '/');
    if (PUBLIC_API_ALLOWLIST.has(rel)) continue;
    const src = fs.readFileSync(file, 'utf8');
    if (!src.includes('validateOriginAndReferer')) {
        fail(`API endpoint missing validateOriginAndReferer guard: ${rel}`);
    }
}
ok(`Origin/Referer guard audit passed across ${apiFiles.length} API endpoints`);

// 6. Secret leak scan in source & public assets
const SECRET_PATTERNS = [
    { name: 'Discord Webhook URL', re: /https:\/\/discord\.com\/api\/webhooks\/\d+\/[A-Za-z0-9_-]{20,}/ },
    { name: 'GitHub PAT', re: /\bgh[pousr]_[A-Za-z0-9]{30,}\b/ },
    { name: 'Resend API Key', re: /\bre_[A-Za-z0-9]{24,}\b/ },
    { name: 'Stripe Live Key', re: /\bsk_live_[A-Za-z0-9]{20,}\b/ },
    { name: 'Private Key Block', re: /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/ }
];
const scanFiles = [
    path.join(ROOT, '_core.html'),
    ...walkJs(path.join(ROOT, 'src')),
    ...walkJs(path.join(ROOT, 'functions'))
].filter(f => fs.existsSync(f));

let secretHits = 0;
for (const file of scanFiles) {
    const rel = path.relative(ROOT, file).replace(/\\/g, '/');
    const text = fs.readFileSync(file, 'utf8');
    for (const pat of SECRET_PATTERNS) {
        if (pat.re.test(text)) {
            secretHits++;
            fail(`Potential secret leak (${pat.name}) in ${rel}`);
        }
    }
}
if (secretHits === 0) ok(`Secret leak scan clean across ${scanFiles.length} source files`);

// Summary
console.log(`\nVerification finished: ${errors.length} error(s), ${warnings.length} warning(s).`);
if (errors.length > 0) process.exit(1);
