/**
 * Production host: serves the built game (`dist/`) and the co-op relay on ONE port.
 *
 *   npm run build && npm run host            # PORT=8080 by default; DIST=<dir> to serve another folder
 *
 * Players on the same network open the printed LAN URL; the host clicks "Host co-op", guests enter the room code.
 */
import { createReadStream, existsSync, readFileSync, statSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { networkInterfaces } from 'node:os';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { RELAY_VERSION } from '../src/net/relay-protocol.ts';
import { attachRelay } from './relay.ts';

const MIME: Record<string, string> = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.webmanifest': 'application/manifest+json',
  '.png': 'image/png', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.wasm': 'application/wasm', '.map': 'application/json',
  '.txt': 'text/plain; charset=utf-8', '.woff2': 'font/woff2',
};

/** Text-like assets worth compressing (atlas .bin pages are already compressed; the 0.6 MB manifest.json is not). */
const COMPRESS = new Set(['.html', '.js', '.mjs', '.css', '.json', '.webmanifest', '.svg', '.map', '.txt', '.wasm']);
/** Hashed build output never changes under the same name. */
const HASHED = /[-.][A-Za-z0-9_-]{8,}\.(js|css|bin|wasm|map)$/;

export function startHost(opts: { port?: number; dist?: string; host?: string; origins?: string[] } = {}): Promise<{ port: number; close(): Promise<void> }> {
  const root = resolve(opts.dist ?? process.env.DIST ?? 'dist');
  const port = opts.port ?? (Number(process.env.PORT) || 8080);
  // RELAY_ONLY=1: a relay with no game beside it (the game is served from somewhere else, see docs/HOSTING.md §3)
  if (!existsSync(join(root, 'index.html')) && process.env.RELAY_ONLY !== '1') console.warn(`[host] ${root}${sep}index.html not found - run "npm run build" first.`);

  // gzip once per file version (path + mtime), kept in memory: the whole game is a few MB
  const gz = new Map<string, { mtime: number; body: Buffer }>();
  const gzipped = (file: string): Buffer => {
    const m = statSync(file).mtimeMs;
    const hit = gz.get(file);
    if (hit && hit.mtime === m) return hit.body;
    const body = gzipSync(readFileSync(file), { level: 9 });
    gz.set(file, { mtime: m, body });
    return body;
  };

  const serve = (req: IncomingMessage, res: ServerResponse): void => {
    let path = '/';
    try { path = decodeURIComponent(new URL(req.url ?? '/', 'http://x').pathname); } catch { res.writeHead(400).end('Bad request'); return; }
    if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405).end(); return; }
    // Liveness, and what a game build with several relays times to find the nearest one (any page may ask).
    if (path === '/health') {
      const body = JSON.stringify({ ok: true, service: 'lantern-and-loam-relay', protocol: RELAY_VERSION, rooms: relay.rooms().length });
      res.writeHead(200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'no-store', 'Content-Length': Buffer.byteLength(body) });
      res.end(req.method === 'HEAD' ? undefined : body);
      return;
    }
    let file = normalize(join(root, path));
    if (file !== root && !file.startsWith(root + sep)) { res.writeHead(403).end(); return; }
    if (!existsSync(file) || statSync(file).isDirectory()) {
      const index = join(file, 'index.html');
      file = existsSync(index) ? index : join(root, 'index.html'); // SPA fallback
    }
    if (!existsSync(file)) { res.writeHead(404).end('Not found'); return; }
    const ext = extname(file).toLowerCase();
    const headers: Record<string, string | number> = {
      'Content-Type': MIME[ext] ?? 'application/octet-stream',
      'Cache-Control': ext === '.html' ? 'no-cache' : HASHED.test(file) ? 'public, max-age=31536000, immutable' : 'public, max-age=3600',
      'X-Content-Type-Options': 'nosniff',
      Vary: 'Accept-Encoding',
    };
    const accepts = /\bgzip\b/.test(String(req.headers['accept-encoding'] ?? ''));
    if (accepts && COMPRESS.has(ext)) {
      let body: Buffer;
      try { body = gzipped(file); } catch { res.writeHead(500).end(); return; }
      res.writeHead(200, { ...headers, 'Content-Encoding': 'gzip', 'Content-Length': body.length });
      res.end(req.method === 'HEAD' ? undefined : body);
      return;
    }
    res.writeHead(200, headers);
    if (req.method === 'HEAD') { res.end(); return; }
    createReadStream(file).pipe(res);
  };

  const server = createServer(serve);
  // RELAY_ORIGINS=https://farm.example,https://other  (optional: refuse co-op sockets from other sites)
  const origins = opts.origins ?? (process.env.RELAY_ORIGINS ? process.env.RELAY_ORIGINS.split(',').map((x) => x.trim()).filter(Boolean) : undefined);
  // RELAY_IP_HEADER=fly-client-ip  (behind a reverse proxy: the header that carries the player's address)
  const ipHeader = process.env.RELAY_IP_HEADER?.trim();
  const relay = attachRelay(server, '/relay', {
    log: (m) => console.log(`[relay] ${m}`),
    ...(origins?.length ? { allowedOrigins: origins } : {}),
    ...(ipHeader ? { clientIpHeader: ipHeader } : {}),
  });
  return new Promise((ok, fail) => {
    server.once('error', fail);
    server.listen(port, opts.host ?? '0.0.0.0', () => {
      const addr = server.address();
      const p = typeof addr === 'object' && addr ? addr.port : port;
      ok({ port: p, close: async () => { await relay.close(); await new Promise<void>((r) => server.close(() => r())); } });
    });
  });
}

export function lanUrls(port: number): string[] {
  const out: string[] = [];
  for (const list of Object.values(networkInterfaces())) {
    for (const a of list ?? []) if (a.family === 'IPv4' && !a.internal) out.push(`http://${a.address}:${port}/`);
  }
  return out;
}

const isMain = (() => {
  try { return resolve(process.argv[1] ?? '') === resolve(fileURLToPath(import.meta.url)); } catch { return false; }
})();

if (isMain) {
  startHost().then(({ port }) => {
    console.log(`Lantern & Loam host running.`);
    console.log(`  This computer:  http://localhost:${port}/`);
    for (const u of lanUrls(port)) console.log(`  On your LAN:    ${u}`);
    console.log(`  Co-op relay:    ws://<address>:${port}/relay`);
  }).catch((e: Error) => { console.error(`[host] failed to start: ${e.message}`); process.exit(1); });
}
