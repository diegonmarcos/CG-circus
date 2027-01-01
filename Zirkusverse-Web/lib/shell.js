// What every page does once it is in a browser: offline copy, pull-down hard refresh, embed detection.
export function boot(base) {
	const embedded = window.self !== window.top || new URLSearchParams(location.search).has('embed');
	document.body.classList.toggle('embedded', embedded);
	if ('serviceWorker' in navigator) navigator.serviceWorker.register(base + '/service-worker.js', { type: 'module' }).catch(() => {});
	let y0 = null;
	addEventListener('touchstart', (e) => (y0 = scrollY <= 0 ? e.touches[0].clientY : null), { passive: true });
	addEventListener('touchend', async (e) => {
		const pulled = y0 !== null && scrollY <= 0 && e.changedTouches[0].clientY - y0 > 130;
		y0 = null;
		// offline the copy is all there is: it is only dropped when a fresh one can be fetched
		if (!pulled || !navigator.onLine) return;
		toast('Refreshing…');
		const regs = 'serviceWorker' in navigator ? await navigator.serviceWorker.getRegistrations() : [];
		const mine = regs.find((r) => location.href.startsWith(r.scope));
		if (mine) {
			for (const k of await caches.keys()) if (k.startsWith('zv:' + mine.scope + ':')) await caches.delete(k);
			await mine.unregister();
		}
		location.reload();
	}, { passive: true });
}

export function toast(text) {
	const t = document.createElement('div');
	t.textContent = text;
	t.style.cssText = 'position:fixed;left:50%;bottom:140px;transform:translateX(-50%);z-index:60;background:#222e;color:#fff;font:12px system-ui;padding:8px 14px;border-radius:18px;white-space:nowrap';
	document.body.appendChild(t);
	setTimeout(() => t.remove(), 1800);
}

export const store = {
	get(key, fallback) {
		try { return JSON.parse(localStorage.getItem('zv:' + key)) ?? fallback; } catch { return fallback; }
	},
	set(key, value) {
		try { localStorage.setItem('zv:' + key, JSON.stringify(value)); } catch { /* private mode: nothing is remembered */ }
	}
};
