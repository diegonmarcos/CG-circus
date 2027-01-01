// The looping cover art of each game: original shapes drawn on a canvas, no game's own art.
export function scene(ctx, w, h, kind, t, c) {
	const g = ctx.createLinearGradient(0, 0, w, h);
	g.addColorStop(0, c[1]);
	g.addColorStop(1, c[2]);
	ctx.fillStyle = g;
	ctx.fillRect(0, 0, w, h);
	const s = w / 118;
	const circle = (x, y, r) => { ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); };
	const box = (x, y, bw, bh, r) => { ctx.beginPath(); ctx.roundRect(x, y, bw, bh, r); };
	if (kind === 'party') {
		for (let i = 0; i < 26; i++) {
			const a = i * 1.7 + t * 0.0006 * (1 + (i % 3)), r = (20 + ((i * 37) % 50)) * s;
			ctx.fillStyle = `hsla(${(i * 40 + t * 0.05) % 360},90%,70%,.85)`;
			circle(w / 2 + Math.cos(a) * r, h / 2 + Math.sin(a) * r * 0.7, (2 + (i % 3)) * s);
		}
		ctx.fillStyle = '#fff'; ctx.shadowColor = '#fff'; ctx.shadowBlur = 20 * s;
		box(w / 2 - 9 * s, h / 2 - 20 * s, 18 * s, 28 * s, 9 * s); ctx.fill();
		ctx.fillRect(w / 2 - 1.5 * s, h / 2 + 8 * s, 3 * s, 16 * s);
		ctx.shadowBlur = 0;
		ctx.font = `900 ${16 * s}px system-ui`;
		['?', '♪', '★', '♫'].forEach((q, i) => ctx.fillText(q, w * (0.15 + 0.22 * i), h * 0.25 + Math.sin(t * 0.003 + i) * 8 * s));
	}
	if (kind === 'pinball') {
		[[0.3, 0.28], [0.7, 0.36], [0.5, 0.55]].forEach(([x, y], i) => {
			const p = 1 + 0.12 * Math.sin(t * 0.008 + i * 2);
			const rg = ctx.createRadialGradient(x * w, y * h, 1, x * w, y * h, 16 * s * p);
			rg.addColorStop(0, '#fff6b0'); rg.addColorStop(0.5, c[0]); rg.addColorStop(1, '#ff6a0000');
			ctx.fillStyle = rg; circle(x * w, y * h, 16 * s * p);
		});
		const k = (t * 0.0009) % 1, bx = w * (0.5 + 0.38 * Math.sin(k * 6.28 * 2)), by = h * (0.5 - 0.38 * Math.cos(k * 6.28 * 3));
		for (let i = 6; i > 0; i--) { ctx.fillStyle = `rgba(255,255,255,${(0.08 * i) / 6})`; circle(bx - i * 3 * s, by + i * 2 * s, 5 * s); }
		ctx.fillStyle = '#fff'; circle(bx, by, 5 * s);
		const f = Math.sin(t * 0.01) * 0.35;
		ctx.strokeStyle = '#ff3b3b'; ctx.lineWidth = 6 * s; ctx.lineCap = 'round';
		ctx.beginPath(); ctx.moveTo(w * 0.2, h * 0.86); ctx.lineTo(w * 0.42, h * (0.82 - f * 0.2)); ctx.moveTo(w * 0.8, h * 0.86); ctx.lineTo(w * 0.58, h * (0.82 + f * 0.2)); ctx.stroke();
	}
	if (kind === 'platform') {
		ctx.fillStyle = c[1]; ctx.fillRect(0, 0, w, h * 0.62);
		ctx.fillStyle = '#fff';
		for (let i = 0; i < 3; i++) { const x = ((((i * 60 - t * 0.02) % 180) + 180) % 180) * s - 20 * s; ctx.beginPath(); ctx.ellipse(x, h * (0.18 + i * 0.08), 16 * s, 6 * s, 0, 0, 7); ctx.fill(); }
		ctx.fillStyle = c[2]; ctx.fillRect(0, h * 0.72, w, h * 0.28);
		for (let i = 0; i < 4; i++) {
			const x = ((((i * 40 - t * 0.06) % 160) + 160) % 160) * s - 20 * s;
			ctx.fillStyle = '#f6a623'; ctx.fillRect(x, h * 0.3, 16 * s, 16 * s);
			ctx.strokeStyle = '#8a5300'; ctx.lineWidth = 2 * s; ctx.strokeRect(x, h * 0.3, 16 * s, 16 * s);
		}
		const px = ((((100 - t * 0.06) % 160) + 160) % 160) * s;
		ctx.fillStyle = '#6b3f1d'; ctx.fillRect(px + 7 * s, h * 0.6, 6 * s, h * 0.12);
		ctx.fillStyle = '#22a83a'; circle(px + 10 * s, h * 0.58, 11 * s);
		const j = Math.abs(Math.sin(t * 0.004)) * 30 * s;
		ctx.fillStyle = c[0]; box(w * 0.3, h * 0.58 - j, 16 * s, 20 * s, 4 * s); ctx.fill();
		ctx.fillStyle = '#ffd1a0'; circle(w * 0.3 + 8 * s, h * 0.55 - j, 7 * s);
	}
	if (kind === 'maze') {
		ctx.strokeStyle = c[1]; ctx.lineWidth = 3 * s; ctx.shadowColor = c[1]; ctx.shadowBlur = 10 * s;
		[[8, 10, 102, 26], [8, 82, 102, 26], [8, 48, 26, 22], [84, 48, 26, 22]].forEach((r) => { box(r[0] * s, r[1] * s, r[2] * s, r[3] * s, 6 * s); ctx.stroke(); });
		ctx.shadowBlur = 0;
		const x = ((t * 0.05) % 150) * s - 20 * s;
		for (let i = 0; i < 8; i++) { const dx = (10 + i * 14) * s; if (dx > x + 6 * s) { ctx.fillStyle = '#ffe'; circle(dx, h / 2, 2.2 * s); } }
		// the runner: a glowing orb with two eyes; the chaser: a spinning spiked ball
		ctx.fillStyle = c[0]; circle(x, h / 2, (10 + Math.sin(t * 0.012)) * s);
		ctx.fillStyle = '#000'; circle(x + 3 * s, h / 2 - 3 * s, 2 * s); circle(x + 7 * s, h / 2 - s, 1.5 * s);
		const gx = x + 40 * s, gy = h / 2 + Math.sin(t * 0.006) * 4 * s;
		ctx.fillStyle = '#ff4d9d'; ctx.beginPath();
		for (let k = 0; k < 16; k++) { const a = t * 0.003 + (k * Math.PI) / 8, r = (k % 2 ? 7 : 12) * s; ctx.lineTo(gx + Math.cos(a) * r, gy + Math.sin(a) * r); }
		ctx.fill();
	}
	if (kind === 'flyer') {
		for (let i = 0; i < 3; i++) {
			const x = ((((i * 70 - t * 0.05) % 210) + 210) % 210) * s - 30 * s, gap = h * (0.35 + 0.15 * Math.sin(i * 2.3));
			ctx.fillStyle = c[2]; ctx.fillRect(x, 0, 22 * s, gap - 22 * s); ctx.fillRect(x, gap + 26 * s, 22 * s, h);
			ctx.fillStyle = '#1d7a33'; ctx.fillRect(x - 3 * s, gap - 28 * s, 28 * s, 6 * s); ctx.fillRect(x - 3 * s, gap + 26 * s, 28 * s, 6 * s);
		}
		const y = h * 0.45 + Math.sin(t * 0.008) * 12 * s, a = Math.sin(t * 0.02) * 0.5;
		ctx.save(); ctx.translate(w * 0.32, y); ctx.rotate(Math.sin(t * 0.008) * -0.3);
		ctx.fillStyle = '#ffca28'; ctx.beginPath(); ctx.ellipse(0, 0, 12 * s, 9 * s, 0, 0, 7); ctx.fill();
		ctx.fillStyle = '#fff3c4'; ctx.beginPath(); ctx.ellipse(-3 * s, 2 * s, 7 * s, 4 * s * Math.abs(Math.cos(a * 4)), 0, 0, 7); ctx.fill();
		ctx.fillStyle = '#ff7043'; ctx.beginPath(); ctx.moveTo(10 * s, 0); ctx.lineTo(18 * s, 2 * s); ctx.lineTo(10 * s, 5 * s); ctx.fill();
		ctx.fillStyle = '#000'; circle(5 * s, -3 * s, 2 * s);
		ctx.restore();
	}
}
