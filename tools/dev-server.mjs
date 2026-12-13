// Local dev server: serves public/ exactly as Netlify will. No dependencies.
//
//   npm run dev            -> http://localhost:14000
//   PORT=15000 npm run dev
//
// It also listens on the LAN (for testing on a phone or iPad at http://<this PC's IP>:14000);
// the dev tuner turns on for localhost and LAN addresses only.
//
// Dev pages that must never be deployed live outside public/ and are served here only:
//   /tools/sprite-viewer/  -> tools/sprite-viewer/  (every sprite sheet, with size sliders)

import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(fileURLToPath(new URL('../public', import.meta.url)));
// URL prefix -> folder, for dev-only pages
const DEV_PAGES = {
    '/tools/sprite-viewer/': resolve(fileURLToPath(new URL('./sprite-viewer', import.meta.url))),
};
const PORT = Number(process.env.PORT) || 14000;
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
}).listen(PORT, () => console.log(`Shark Aquarium: http://localhost:${PORT}`));
