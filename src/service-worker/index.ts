/**
 * Offline support. The app shell and static files are cached when the worker
 * installs; pages and data are fetched from the network first and fall back to
 * the last copy saved here, so the mayordomo's phone keeps working on the ditch.
 */
import { immutable, assets } from '$app/manifest';
import { version } from '$app/env';
import { self as sw } from '$app/service-worker';
const SHELL = `shell-${version}`;
const PAGES = 'pages-v1';
const PRECACHE = [...immutable.map((f) => f.path), ...assets.map((f) => f.path)].map((p) =>
	p.startsWith('/') ? p : `/${p}`
);

sw.addEventListener('install', (event) => {
	event.waitUntil(
		(async () => {
			const cache = await caches.open(SHELL);
			await cache.addAll(PRECACHE);
			await sw.skipWaiting();
		})()
	);
});

sw.addEventListener('activate', (event) => {
	event.waitUntil(
		(async () => {
			for (const key of await caches.keys()) {
				if (key !== SHELL && key !== PAGES) await caches.delete(key);
			}
			await sw.clients.claim();
		})()
	);
});

function isCacheablePage(url: URL, request: Request): boolean {
	if (request.method !== 'GET') return false;
	if (url.origin !== sw.location.origin) return false;
	if (url.pathname.startsWith('/api/') && url.pathname !== '/api/sync') return false;
	if (/\.(pdf|csv)$/.test(url.pathname)) return false;
	if (url.pathname === '/login' || url.pathname === '/setup') return false;
	return true;
}

sw.addEventListener('fetch', (event) => {
	const { request } = event;
	if (request.method !== 'GET') return;
	const url = new URL(request.url);
	if (url.origin !== sw.location.origin) return;

	if (PRECACHE.includes(url.pathname)) {
		event.respondWith(
			(async () => (await (await caches.open(SHELL)).match(url.pathname)) ?? fetch(request))()
		);
		return;
	}

	if (!isCacheablePage(url, request)) return;

	event.respondWith(
		(async () => {
			const cache = await caches.open(PAGES);
			try {
				const response = await fetch(request);
				// Keep good, same-origin answers (not redirects to the sign-in page).
				if (response.ok && response.type === 'basic' && !response.redirected) {
					await cache.put(request, response.clone());
				}
				return response;
			} catch (err) {
				const cached = await cache.match(request, { ignoreVary: true });
				if (cached) return cached;
				if (request.mode === 'navigate') {
					const field = await cache.match('/field', { ignoreVary: true });
					if (field) return field;
				}
				throw err;
			}
		})()
	);
});

interface WarmMessage {
	type: 'warm';
	urls: string[];
}

function isWarm(data: unknown): data is WarmMessage {
	if (!data || typeof data !== 'object') return false;
	const d = data as Record<string, unknown>;
	return d.type === 'warm' && Array.isArray(d.urls) && d.urls.every((u) => typeof u === 'string');
}

sw.addEventListener('message', (event) => {
	const data: unknown = event.data;
	if (data === 'skip-waiting') void sw.skipWaiting();
	if (isWarm(data)) {
		event.waitUntil(
			(async () => {
				const cache = await caches.open(PAGES);
				await Promise.all(
					data.urls.map(async (u) => {
						try {
							const res = await fetch(u, { credentials: 'same-origin' });
							if (res.ok && !res.redirected) await cache.put(u, res);
						} catch {
							/* offline: keep what we have */
						}
					})
				);
			})()
		);
	}
});
