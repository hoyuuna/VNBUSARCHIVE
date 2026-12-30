const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');

let auditRaw = '';
try {
    auditRaw = execSync('npm audit --omit=dev --json', { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
} catch (err) {
    // npm audit exits non-zero when vulnerabilities exist, but still outputs valid JSON on stdout
    auditRaw = err && err.stdout ? String(err.stdout) : '';
}

let data = {};
try {
    data = JSON.parse(auditRaw || '{}');
} catch (e) {
    console.error('Failed to parse npm audit JSON output:', e.message);
    process.exit(1);
}

const v = (data.metadata && data.metadata.vulnerabilities) || {};
const critical = v.critical || 0;
const high = v.high || 0;
const moderate = v.moderate || 0;
const low = v.low || 0;

// CSP Hardening Tracker
const csp = JSON.parse(fs.readFileSync(path.join(ROOT, 'csp.json'), 'utf8'));
const scriptSrc = csp['script-src'] || [];
const cspNotes = [];
if (scriptSrc.includes("'unsafe-inline'")) cspNotes.push("- `script-src` still includes `'unsafe-inline'`");
if (scriptSrc.includes("'unsafe-eval'")) cspNotes.push("- `script-src` still includes `'unsafe-eval'`");
if (scriptSrc.includes('data:')) cspNotes.push('- `script-src` still includes `data:`');

const summary = [
    '## Weekly Security Audit Summary',
    '',
    '### Production Dependencies (`npm audit --omit=dev`)',
    '| Severity | Count |',
    '| --- | ---: |',
    `| Critical | ${critical} |`,
    `| High | ${high} |`,
    `| Moderate | ${moderate} |`,
    `| Low | ${low} |`,
    '',
    '### CSP Hardening Tracker',
    cspNotes.length ? cspNotes.join('\n') : '- Strict CSP achieved (no unsafe-inline / unsafe-eval / data: in script-src).',
    ''
].join('\n');

console.log(summary);
if (process.env.GITHUB_STEP_SUMMARY) {
    fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary + '\n');
}

if (critical > 0 || high > 0) {
    console.error(`High (${high}) or Critical (${critical}) production vulnerabilities detected!`);
    process.exit(1);
}
