import { defineConfig } from 'vite';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const ROOT_DIR = path.dirname(fileURLToPath(import.meta.url));

function collectDistFiles(dir, baseDir = dir, acc = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      collectDistFiles(fullPath, baseDir, acc);
    } else if (
      entry.isFile() &&
      entry.name !== 'sw.js' &&
      entry.name !== 'CNAME' &&
      !entry.name.startsWith('.')
    ) {
      const rel = './' + path.relative(baseDir, fullPath).split(path.sep).join('/');
      acc.push({ rel, fullPath, name: entry.name });
    }
  }
  return acc;
}

function glucoFoxOfflineSwPlugin() {
  return {
    name: 'glucofox-offline-sw',
    closeBundle() {
      const distDir = path.resolve(ROOT_DIR, 'dist');
      if (!fs.existsSync(distDir)) return;

      const allFiles = collectDistFiles(distDir).sort((a, b) => a.rel.localeCompare(b.rel));
      const coreFiles = allFiles.filter(f => !f.name.endsWith('.mp4'));
      const mediaFiles = allFiles.filter(f => f.name.endsWith('.mp4')).map(f => f.rel);

      const hash = crypto.createHash('sha256');
      for (const f of coreFiles) {
        hash.update(f.rel);
        hash.update(fs.readFileSync(f.fullPath));
      }
      const buildHash = hash.digest('hex').slice(0, 10);

      const urlSet = new Set([
        './',
        ...coreFiles.map(f => f.rel),
        './manifest.webmanifest?v=2',
        './apple-touch-icon.png?v=2',
        './icon-192.png?v=2',
        './icon-512.png?v=2',
        './favicon.png?v=2'
      ]);
      const precacheRelUrls = Array.from(urlSet);

      const swSource = `/* GlucoFox Offline Service Worker (${buildHash}) */
const CACHE_NAME = 'glucofox-${buildHash}';
const PRECACHE_REL_URLS = ${JSON.stringify(precacheRelUrls, null, 2)};
const OPTIONAL_MEDIA_REL_URLS = ${JSON.stringify(mediaFiles, null, 2)};

function resolveScopeUrl(rel) {
  return new URL(rel, self.registration.scope).href;
}

self.addEventListener('install', event => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      await Promise.all(
        PRECACHE_REL_URLS.map(async rel => {
          const targetUrl = resolveScopeUrl(rel);
          const res = await fetch(targetUrl, { cache: 'no-cache' });
          if (!res.ok) {
            throw new Error('Failed to precache ' + rel + ' (' + res.status + ')');
          }
          await cache.put(targetUrl, res);
        })
      );
      await self.skipWaiting();
    })()
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter(k => k.startsWith('glucofox-') && k !== CACHE_NAME)
          .map(k => caches.delete(k))
      );
      await self.clients.claim();

      // Warm optional learning-center video in background without blocking activation
      const cache = await caches.open(CACHE_NAME);
      for (const rel of OPTIONAL_MEDIA_REL_URLS) {
        const mediaUrl = resolveScopeUrl(rel);
        cache.match(mediaUrl).then(existing => {
          if (!existing) {
            fetch(mediaUrl)
              .then(res => {
                if (res && res.ok && res.status === 200) {
                  cache.put(mediaUrl, res);
                }
              })
              .catch(() => {});
          }
        });
      }
    })()
  );
});

async function fetchWithTimeout(request, timeoutMs) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(request, { signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function buildRangeResponse(rangeHeader, fullResponse) {
  const buf = await fullResponse.arrayBuffer();
  const total = buf.byteLength;
  const match = /^bytes=(\\d+)-(\\d*)$/i.exec((rangeHeader || '').trim());
  if (!match || total === 0) {
    return fullResponse;
  }
  const start = Math.min(Number(match[1]), total - 1);
  const end = match[2] ? Math.min(Number(match[2]), total - 1) : total - 1;
  if (start > end || start < 0) {
    return new Response(null, {
      status: 416,
      headers: { 'Content-Range': 'bytes */' + total }
    });
  }
  return new Response(buf.slice(start, end + 1), {
    status: 206,
    statusText: 'Partial Content',
    headers: {
      'Content-Type': fullResponse.headers.get('Content-Type') || 'video/mp4',
      'Accept-Ranges': 'bytes',
      'Content-Range': 'bytes ' + start + '-' + end + '/' + total,
      'Content-Length': String(end - start + 1)
    }
  });
}

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  // Never intercept cross-origin requests (Google Identity Services / Google Drive API)
  if (url.origin !== self.location.origin) {
    return;
  }

  // Handle byte-range media requests (iOS Safari HTML5 video) cleanly online & offline
  if (req.headers.has('range') || url.pathname.endsWith('.mp4')) {
    const rangeHeader = req.headers.get('range');
    event.respondWith(
      (async () => {
        const cachedFull = await caches.match(url.href, { ignoreSearch: true });
        if (cachedFull) {
          return rangeHeader ? buildRangeResponse(rangeHeader, cachedFull) : cachedFull;
        }
        return fetch(req);
      })()
    );
    return;
  }

  const scopeRootPath = new URL('./', self.registration.scope).pathname;
  const indexUrl = resolveScopeUrl('./index.html');
  const rootUrl = resolveScopeUrl('./');

  const isNavigation =
    req.mode === 'navigate' ||
    url.pathname === scopeRootPath ||
    url.pathname === scopeRootPath + 'index.html';

  if (isNavigation) {
    event.respondWith(
      (async () => {
        try {
          const fresh = await fetchWithTimeout(req, 2200);
          if (fresh && fresh.ok) {
            const cache = await caches.open(CACHE_NAME);
            cache.put(indexUrl, fresh.clone());
            cache.put(rootUrl, fresh.clone());
            return fresh;
          }
        } catch (_) {
          // Offline or slow connection: fall back immediately to cached app shell
        }
        return (
          (await caches.match(req)) ||
          (await caches.match(indexUrl)) ||
          (await caches.match(rootUrl)) ||
          new Response('Offline', { status: 503, statusText: 'Offline' })
        );
      })()
    );
    return;
  }

  if (url.pathname.includes('/assets/')) {
    event.respondWith(
      (async () => {
        const cached = await caches.match(req);
        if (cached) return cached;
        const fresh = await fetch(req);
        if (fresh && fresh.ok) {
          const cache = await caches.open(CACHE_NAME);
          cache.put(req, fresh.clone());
        }
        return fresh;
      })()
    );
    return;
  }

  event.respondWith(
    (async () => {
      const cached =
        (await caches.match(req)) ||
        (await caches.match(req, { ignoreSearch: true }));
      const fetchPromise = fetch(req)
        .then(async fresh => {
          if (fresh && fresh.ok) {
            const cache = await caches.open(CACHE_NAME);
            await cache.put(req, fresh.clone());
          }
          return fresh;
        })
        .catch(() => null);

      if (cached) {
        return cached;
      }
      const fresh = await fetchPromise;
      return fresh || new Response('Offline', { status: 503 });
    })()
  );
});
`;

      fs.writeFileSync(path.join(distDir, 'sw.js'), swSource, 'utf8');
    }
  };
}

export default defineConfig({
  base: './',
  plugins: [glucoFoxOfflineSwPlugin()],
  build: {
    outDir: 'dist',
    emptyOutDir: true
  }
});
