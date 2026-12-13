// Local dev server: serves public/ exactly as Netlify will. No dependencies.
//
//   npm run dev            -> http://localhost:14000 (this computer only)
//   npm run dev:lan        -> also on your home network, to play on a phone or tablet: it prints
//                             the addresses to open (same Wi-Fi). The tuner and ?eat work there too.
//   PORT=15000 npm run dev
//
// Dev pages that must never be deployed live outside public/ and are served here only:
//   /tools/sprite-viewer/  -> tools/sprite-viewer/  (every sprite sheet, with size sliders)

import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { networkInterfaces } from 'node:os';

const ROOT = resolve(fileURLToPath(new URL('../public', import.meta.url)));
// URL prefix -> folder, for dev-only pages
const DEV_PAGES = {
    '/tools/sprite-viewer/': resolve(fileURLToPath(new URL('./sprite-viewer', import.meta.url))),
};
const PORT = Number(process.env.PORT) || 14000;
const IS_LAN = process.argv.includes('--lan'); // npm run dev:lan
const HOST = IS_LAN ? '0.0.0.0' : '127.0.0.1';
// home-network addresses: the same ranges the game treats as dev (sketch.js IS_DEV)
const PRIVATE_IPV4 = /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/;
const TYPES = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.mjs': 'text/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.json': 'application/json',
    '.webmanifest': 'application/manifest+json',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.svg': 'image/svg+xml',
    '.ico': 'image/x-icon',
};

createServer(async (req, res) => {
    try {
        let path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
        if (path.endsWith('/')) path += 'index.html';
        const prefix = Object.keys(DEV_PAGES).find((p) => path.startsWith(p));
        const base = prefix ? DEV_PAGES[prefix] : ROOT;
        const file = normalize(join(base, prefix ? path.slice(prefix.length) : path));
        if (!file.startsWith(base)) throw new Error('outside the served folder');
        if (!(await stat(file)).isFile()) throw new Error('not a file');
        res.writeHead(200, {
            'Content-Type': TYPES[extname(file).toLowerCase()] || 'application/octet-stream',
            'Cache-Control': 'no-store',
        });
        res.end(await readFile(file));
    } catch {
        res.writeHead(404, { 'Content-Type': 'text/plain' });
        res.end('Not found');
    }
})
    .on('error', (err) => {
        console.error(
            err.code === 'EADDRINUSE'
                ? `Port ${PORT} is already in use (another dev server?). Try: PORT=${PORT + 1} npm run dev${IS_LAN ? ':lan' : ''}`
                : err.message,
        );
        process.exit(1);
    })
    .listen(PORT, HOST, () => {
        console.log(`Shark Aquarium: http://localhost:${PORT}`);
        if (!IS_LAN) {
            console.log('To play on a phone or tablet on your Wi-Fi: npm run dev:lan');
            return;
        }
        const addresses = Object.values(networkInterfaces())
            .flat()
            .filter((a) => a && a.family === 'IPv4' && !a.internal && PRIVATE_IPV4.test(a.address))
            .map((a) => a.address);
        if (!addresses.length) {
            console.log('No home-network address found: is this computer on Wi-Fi or a cable?');
            return;
        }
        console.log('\nOn a phone or tablet on the same Wi-Fi, open:');
        addresses.forEach((ip) => {
            console.log(`  game:           http://${ip}:${PORT}/`);
            console.log(`  sprite viewer:  http://${ip}:${PORT}/tools/sprite-viewer/`);
            console.log(`  as an iPhone:   http://${ip}:${PORT}/?device=iphone  (any DEVICES key)`);
        });
        console.log('\nNothing loads? Allow Node.js through Windows Firewall on Private networks, and make sure');
        console.log("the Wi-Fi is set to Private (Settings > Network > Wi-Fi > this network's properties).");
    });
