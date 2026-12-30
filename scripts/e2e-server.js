const http = require('http');
const fs = require('fs');
const path = require('path');

const PUBLIC_DIR = path.resolve(__dirname, '..', 'public');
const PORT = Number(process.env.PORT || 4173);
const HOST = '127.0.0.1';

const MIME = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'application/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.webp': 'image/webp',
    '.svg': 'image/svg+xml',
    '.ico': 'image/x-icon',
    '.woff2': 'font/woff2',
    '.woff': 'font/woff',
    '.ttf': 'font/ttf',
    '.txt': 'text/plain; charset=utf-8',
    '.xml': 'application/xml; charset=utf-8'
};

const server = http.createServer((req, res) => {
    const reqUrl = new URL(req.url || '/', `http://${HOST}:${PORT}`);
    let pathname = decodeURIComponent(reqUrl.pathname);

    // Lightweight local stub for /api/* calls during frontend E2E smoke tests
    if (pathname.startsWith('/api/')) {
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
        const payload = pathname === '/api/discord' ? [] : { ok: true, localStub: true };
        res.end(JSON.stringify(payload));
        return;
    }

    if (pathname === '/') pathname = '/index.html';

    // Prevent path traversal outside public/
    const candidate = path.resolve(PUBLIC_DIR, pathname.replace(/^\/+/, ''));
    const safeCandidate = candidate.startsWith(PUBLIC_DIR) ? candidate : null;

    let filePath = safeCandidate && fs.existsSync(safeCandidate) && fs.statSync(safeCandidate).isFile()
        ? safeCandidate
        : null;

    // SPA fallback for extensionless routes (/search, /leaderboard, /help, /map, /auth, etc.)
    if (!filePath && !path.extname(pathname)) {
        filePath = path.join(PUBLIC_DIR, 'index.html');
    }

    if (!filePath || !fs.existsSync(filePath)) {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Not Found');
        return;
    }

    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
    fs.createReadStream(filePath).pipe(res);
});

server.listen(PORT, HOST, () => {
    console.log(`[e2e-server] Serving public/ at http://${HOST}:${PORT}`);
});
