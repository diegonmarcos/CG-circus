// network_first with an offline copy (Cloud Me's Lnktree page model): the live page comes from the network and
// refreshes the cache; the cached copy answers only when the network fails, and the page then says so.
export function install({ build, files, prerendered, version }) {
	const sw = self;
	const prefix = 'zv:' + sw.registration.scope + ':';
	const cacheName = prefix + version;
	const urls = [...new Set([...build, ...files, ...prerendered])];
	sw.addEventListener('install', (e) => {
		e.waitUntil(caches.open(cacheName).then((c) => c.addAll(urls)).then(() => sw.skipWaiting()));
	});
	sw.addEventListener('activate', (e) => {
		e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith(prefix) && k !== cacheName).map((k) => caches.delete(k)))).then(() => sw.clients.claim()));
	});
	sw.addEventListener('fetch', (e) => {
		const req = e.request;
		if (req.method !== 'GET' || req.headers.has('range') || new URL(req.url).origin !== sw.location.origin) return;
		e.respondWith((async () => {
			const cache = await caches.open(cacheName);
			try {
				const res = await fetch(req, { cache: 'no-cache' });
				if (res.status >= 500) throw new Error('status ' + res.status);
				if (res.ok) await cache.put(req, res.clone());
				return res;
			} catch (err) {
				const hit = await cache.match(req, { ignoreSearch: req.mode === 'navigate' });
				if (!hit) throw err;
				if (req.mode !== 'navigate') return hit;
				const note = '<div style="position:fixed;top:0;left:0;right:0;z-index:99;background:#000c;color:#fff;font:11px system-ui;text-align:center;padding:3px">Offline copy</div>';
				return new Response((await hit.text()).replace('</body>', note + '</body>'), { headers: { 'content-type': 'text/html; charset=utf-8' } });
			}
		})());
	});
}
