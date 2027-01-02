const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { execSync, execFileSync } = require('child_process');

function hashContent(data) {
    return crypto.createHash('sha256').update(data).digest('hex').slice(0, 12);
}

function pruneOldHashed(dir, regex, keep = 3) {
    if (!fs.existsSync(dir)) return;
    const files = fs.readdirSync(dir)
        .filter(f => regex.test(f))
        .map(f => ({ name: f, time: fs.statSync(path.join(dir, f)).mtimeMs }))
        .sort((a, b) => b.time - a.time);
    files.slice(keep).forEach(f => {
        try { fs.unlinkSync(path.join(dir, f.name)); } catch (e) {}
    });
}

function minifyJs(code, label) {
    try {
        const esbuild = require('esbuild');
        const minified = esbuild.transformSync(code, {
            loader: 'js',
            minify: true,
            target: 'es2020',
            legalComments: 'none'
        });
        const origKB = (Buffer.byteLength(code, 'utf8') / 1024).toFixed(1);
        const minKB = (Buffer.byteLength(minified.code, 'utf8') / 1024).toFixed(1);
        console.log(`Minify JS (${label}): ${origKB} KB -> ${minKB} KB`);
        return minified.code;
    } catch (minErr) {
        console.warn(`Cảnh báo: Không thể minify JS (${label}):`, minErr.message);
        return code;
    }
}

try {
    const publicDir = path.join(__dirname, 'public');
    const cssDir = path.join(publicDir, 'css');
    const chunksDir = path.join(publicDir, 'chunks');
    const corePath = path.join(__dirname, '_core.html');
    const jsDir = path.join(__dirname, 'src', 'js');

    // 1. Build Tailwind CSS first so we can generate content-hashed immutable CSS assets
    let tailwindCssPath = '/tailwind.css?v=BUILD_VERSION_PLACEHOLDER';
    try {
        console.log('Đang biên dịch Tailwind CSS...');
        const tailwindExe = path.join(__dirname, 'tailwind.exe');
        const inputCssPath = path.join(__dirname, 'src', 'input.css');
        const outputCssPath = path.join(publicDir, 'tailwind.css');

        if (process.platform === 'win32' && fs.existsSync(tailwindExe)) {
            execFileSync(tailwindExe, ['-i', inputCssPath, '-o', outputCssPath, '--minify'], { stdio: 'inherit' });
            console.log('Biên dịch Tailwind CSS thành công (qua tailwind.exe)!');
        } else {
            execSync(`npx -y @tailwindcss/cli -i "${inputCssPath}" -o "${outputCssPath}" --minify`, { stdio: 'inherit' });
            console.log('Biên dịch Tailwind CSS thành công (qua npx @tailwindcss/cli)!');
        }

        if (fs.existsSync(outputCssPath)) {
            const twContent = fs.readFileSync(outputCssPath);
            const twHash = hashContent(twContent);
            const twHashedName = `tailwind.${twHash}.css`;
            fs.writeFileSync(path.join(publicDir, twHashedName), twContent);
            pruneOldHashed(publicDir, /^tailwind\.[0-9a-f]{12}\.css$/, 3);
            tailwindCssPath = `/${twHashedName}`;
            console.log(`Tạo thành công public/${twHashedName}`);
        }
    } catch (twErr) {
        console.warn('Cảnh báo: Lỗi khi biên dịch Tailwind CSS:', twErr.message);
    }

    // 2. Content-hash Light & Dark theme CSS (immutable caching while keeping unhashed fallback)
    const themeCssManifest = {
        light: '/css/light.css',
        dark: '/css/dark.css'
    };
    ['light', 'dark'].forEach((theme) => {
        const srcPath = path.join(cssDir, `${theme}.css`);
        if (fs.existsSync(srcPath)) {
            const raw = fs.readFileSync(srcPath);
            const h = hashContent(raw);
            const hashedName = `${theme}.${h}.css`;
            fs.writeFileSync(path.join(cssDir, hashedName), raw);
            pruneOldHashed(cssDir, new RegExp(`^${theme}\\.[0-9a-f]{12}\\.css$`), 3);
            themeCssManifest[theme] = `/css/${hashedName}`;
            console.log(`Tạo thành công public/css/${hashedName}`);
        }
    });

    // 3. Bundle Core JS + Lazy Route Chunks
    if (fs.existsSync(corePath)) {
        let content = fs.readFileSync(corePath, 'utf8');

        const CORE_JS_FILES = [
            '00_core.js',
            '01_router.js',
            '02_settings.js',
            '03_auth.js',
            'page_feed.js',
            'page_search.js',
            'page_leaderboard.js',
            'page_help.js',
            'page_reference.js',
            'page_upload.js',
            'page_photo.js',
            'page_vehicle.js',
            'feature_mascots.js',
            'seasonal_events.js' // [SEASONAL] Auto-scheduled Vietnamese holidays pixel header world
        ];

        const LAZY_CHUNKS = {
            admin: ['page_admin.js'],
            map: ['page_map.js'],
            exhibition: ['page_exhibition.js'],
            route_recap: ['feature_route_recap.js'],
            poster_studio: ['feature_poster_studio.js'],
            hbds_map: ['feature_hbds_map.js']
        };

        let combinedCoreJs = '';
        CORE_JS_FILES.forEach(file => {
            const filePath = path.join(jsDir, file);
            if (fs.existsSync(filePath)) {
                combinedCoreJs += `\n/* --- MODULE: ${file} --- */\n`;
                combinedCoreJs += fs.readFileSync(filePath, 'utf8');
            } else {
                console.warn(`File ${file} không tồn tại.`);
            }
        });
        combinedCoreJs = `if(!window.__VNBA_CORE_LOADED__){window.__VNBA_CORE_LOADED__=true;(function(){\n${combinedCoreJs}\n})();}`;
        // Content-hash brand media (/media/vnba.png, /media/icon.png) so CDN & browsers always get updated logos immediately
        const mediaDir = path.join(publicDir, 'media');
        const brandAssetMap = {};
        ['vnba.png', 'icon.png'].forEach((fname) => {
            const srcPath = path.join(mediaDir, fname);
            if (!fs.existsSync(srcPath)) return;
            const ext = path.extname(fname);
            const base = path.basename(fname, ext);
            const mHash = hashContent(fs.readFileSync(srcPath)).slice(0, 8);
            const hashedName = `${base}.${mHash}${ext}`;
            fs.copyFileSync(srcPath, path.join(mediaDir, hashedName));
            pruneOldHashed(mediaDir, new RegExp(`^${base}\\.[0-9a-f]{8}\\${ext}$`), 3);
            brandAssetMap[`/media/${fname}`] = `/media/${hashedName}`;
        });
        const rewriteBrandMedia = (str) => {
            let out = str;
            Object.entries(brandAssetMap).forEach(([orig, hashed]) => {
                // Only rewrite relative app paths ("/media/..." or '/media/...'), leaving absolute og/schema URLs intact
                out = out.replace(new RegExp(`(["'])${orig.replace('.', '\\.')}(["'])`, 'g'), `$1${hashed}$2`);
            });
            return out;
        };

        combinedCoreJs = rewriteBrandMedia(combinedCoreJs);
        combinedCoreJs = minifyJs(combinedCoreJs, 'core');

        // Build lazy chunks
        if (!fs.existsSync(chunksDir)) fs.mkdirSync(chunksDir, { recursive: true });
        const chunksManifest = {};
        const releaseHasher = crypto.createHash('sha256').update(combinedCoreJs).update(content);

        Object.entries(LAZY_CHUNKS).forEach(([key, files]) => {
            let chunkCode = '';
            files.forEach(file => {
                const filePath = path.join(jsDir, file);
                if (fs.existsSync(filePath)) {
                    chunkCode += `\n/* --- CHUNK(${key}): ${file} --- */\n`;
                    chunkCode += fs.readFileSync(filePath, 'utf8');
                } else {
                    console.warn(`Chunk file ${file} không tồn tại.`);
                }
            });
            chunkCode = minifyJs(chunkCode, `chunk:${key}`);
            const chunkHash = hashContent(chunkCode);
            const chunkName = `${key}.${chunkHash}.js`;
            fs.writeFileSync(path.join(chunksDir, chunkName), chunkCode);
            pruneOldHashed(chunksDir, new RegExp(`^${key}\\.[0-9a-f]{12}\\.js$`), 3);
            chunksManifest[key] = `/chunks/${chunkName}`;
            releaseHasher.update(chunkCode);
            console.log(`Tạo thành công public/chunks/${chunkName}`);
        });

        // Core bundle hash -> immutable filename
        const bundleHash = hashContent(combinedCoreJs);
        const bundleName = `app.${bundleHash}.js`;

        [
            path.join(__dirname, 'src', 'theme-base.css'),
            path.join(cssDir, 'light.css'),
            path.join(cssDir, 'dark.css')
        ].forEach(p => {
            if (fs.existsSync(p)) releaseHasher.update(fs.readFileSync(p, 'utf8'));
        });
        const releaseHash = releaseHasher.digest('hex').slice(0, 12);

        fs.writeFileSync(path.join(publicDir, bundleName), combinedCoreJs);
        console.log(`Tạo thành công public/${bundleName}`);

        // Keep public/app.js for backwards compatibility / fallback
        fs.writeFileSync(path.join(publicDir, 'app.js'), combinedCoreJs);
        pruneOldHashed(publicDir, /^app\.[0-9a-f]{12}\.js$/, 3);

        const cacheBust = Date.now();
        const scriptTag = `<script defer src="/${bundleName}" onerror="if(!window.__app_fallback_loaded){window.__app_fallback_loaded=true;var s=document.createElement('script');s.src='/app.js?v=' + Date.now();document.head.appendChild(s);}"></script>`;
        let finalHtml = content.replace('</body>', `${scriptTag}\n</body>`);

        finalHtml = finalHtml.replace(/CHUNKS_MANIFEST_PLACEHOLDER/g, JSON.stringify(chunksManifest));
        finalHtml = finalHtml.replace(/THEME_CSS_MANIFEST_PLACEHOLDER/g, JSON.stringify(themeCssManifest));
        finalHtml = finalHtml.replace(/TAILWIND_CSS_PATH_PLACEHOLDER/g, tailwindCssPath);
        finalHtml = finalHtml.replace(/BUILD_VERSION_PLACEHOLDER/g, String(cacheBust));
        finalHtml = finalHtml.replace(/BUILD_HASH_PLACEHOLDER/g, releaseHash);
        finalHtml = rewriteBrandMedia(finalHtml);

        fs.writeFileSync(path.join(publicDir, 'index.html'), finalHtml);
        console.log('Tạo thành công public/index.html (Dạng trang web tiêu chuẩn)');

        // Clean up retired Base64 _core.js if present
        const oldCorePath = path.join(__dirname, 'functions', 'api', '_core.js');
        if (fs.existsSync(oldCorePath)) {
            try { fs.unlinkSync(oldCorePath); } catch (e) {}
        }
    } else {
        console.warn('_core.html không tồn tại.');
    }

    // 4. Build CSP & Cache headers
    const cspPath = path.join(__dirname, 'csp.json');
    if (fs.existsSync(cspPath)) {
        const cspObj = JSON.parse(fs.readFileSync(cspPath, 'utf8'));
        const cspString = Object.entries(cspObj).map(([key, values]) => {
            return `${key} ${values.join(' ')}`;
        }).join('; ') + ';';

        const noStore = 'no-store, no-cache, must-revalidate, max-age=0';
        const immutable = 'public, max-age=31536000, immutable';
        const headersContent = [
            `/*`,
            `  Content-Security-Policy: ${cspString}`,
            `  Referrer-Policy: strict-origin-when-cross-origin`,
            `  X-Content-Type-Options: nosniff`,
            `  X-Frame-Options: DENY`,
            `  Strict-Transport-Security: max-age=31536000; includeSubDomains`,
            `  Permissions-Policy: camera=(self), microphone=(), geolocation=(self)`,
            ``,
            `/index.html`,
            `  Cache-Control: no-cache, no-store, must-revalidate`,
            ``,
            `/hbds-map`,
            `  Cache-Control: no-cache, no-store, must-revalidate`,
            ``,
            `/`,
            `  Cache-Control: no-cache, no-store, must-revalidate`,
            ``,
            `/app.*.js`,
            `  Cache-Control: ${immutable}`,
            ``,
            `/chunks/*.js`,
            `  Cache-Control: ${immutable}`,
            ``,
            `/tailwind.*.css`,
            `  Cache-Control: ${immutable}`,
            ``,
            `/css/light.*.css`,
            `  Cache-Control: ${immutable}`,
            ``,
            `/css/dark.*.css`,
            `  Cache-Control: ${immutable}`,
            ``,
            `/app.js`,
            `  Cache-Control: ${noStore}`,
            `  Pragma: no-cache`,
            `  Expires: 0`,
            ``,
            `/tailwind.css`,
            `  Cache-Control: ${noStore}`,
            `  Pragma: no-cache`,
            `  Expires: 0`,
            ``,
            `/css/light.css`,
            `  Cache-Control: ${noStore}`,
            `  Pragma: no-cache`,
            `  Expires: 0`,
            ``,
            `/css/dark.css`,
            `  Cache-Control: ${noStore}`,
            `  Pragma: no-cache`,
            `  Expires: 0`,
            ``,
            `/vendor/*`,
            `  Cache-Control: public, max-age=604800, stale-while-revalidate=2592000`,
            ``,
            `/media/*`,
            `  Cache-Control: public, max-age=604800, stale-while-revalidate=2592000`,
            ``,
            `/fonts/*`,
            `  Cache-Control: public, max-age=604800, stale-while-revalidate=2592000`,
            ``
        ].join('\n');

        fs.writeFileSync(path.join(publicDir, '_headers'), headersContent);
        console.log('Đã tạo public/_headers từ csp.json');
    }

    // 5. Build _routes.json for Cloudflare Pages (Only route API and dynamic SSR to Functions)
    const routesConfig = {
        version: 1,
        include: [
            '/',
            '/hbds-map',
            '/hbds-map/*',
            '/map',
            '/search',
            '/leaderboard',
            '/upload',
            '/support-us',
            '/contact',
            '/help',
            '/help/*',
            '/tos',
            '/ar',
            '/cr',
            '/intro',
            '/profile',
            '/profile/*',
            '/auth',
            '/login',
            '/verify',
            '/admin',
            '/admin/*',
            '/developer',
            '/api-docs',
            '/api/*',
            '/photo/*',
            '/vehicle/*',
            '/operator/*',
            '/model/*',
            '/route/*',
            '/user/*',
            '/sitemap.xml'
        ],
        exclude: []
    };
    fs.writeFileSync(path.join(publicDir, '_routes.json'), JSON.stringify(routesConfig, null, 2));
    console.log('Đã tạo public/_routes.json (Chỉ route API và dynamic SSR sang Functions)');
} catch (error) {
    console.error('Lỗi khi build:', error);
    process.exit(1);
}
