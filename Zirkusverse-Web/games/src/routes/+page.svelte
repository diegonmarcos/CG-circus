<script>
	import { onMount, tick } from 'svelte';
	import { base } from '$app/paths';
	import { boot, store } from '$shared/shell.js';
	import Nav from '$shared/Nav.svelte';
	import '$shared/base.css';
	import data from './data.json';
	import { scene } from './scenes.js';

	const byId = Object.fromEntries(data.games.map((g) => [g.id, g]));
	const engines = Object.fromEntries(data.engines.map((e) => [e.id, e]));
	const groups = Object.fromEntries(data.groups.map((g) => [g.id, g]));
	// '' is All
	const holds = (filter, id) => !filter || id === filter;
	const count = (filter) => data.games.filter((g) => holds(filter, g.engine)).length;
	const engineTag = (id) => engines[id].label + ' · ' + groups[engines[id].group].label;
	let engine = $state('');
	let sel = $state(data.featured);
	let stats = $state({});
	let playing = $state(null);
	let started = 0;
	let hero, bg;
	// one view's games in the same genre rows
	const rows = $derived(data.genres.map((g) => ({
		name: g.name,
		icon: g.icon,
		games: g.games.filter((id) => holds(engine, byId[id].engine)),
		soon: holds(engine, data.defaultEngine) ? g.comingSoon : data.engineComingSoon
	})));
	const shown = $derived(rows.reduce((n, r) => n + r.games.length, 0));
	const dev = $derived(rows.reduce((n, r) => n + r.soon, 0));
	const game = $derived(byId[sel]);
	const st = $derived(stats[sel] || { seconds: 0, plays: 0, last: 0 });
	const got = $derived(data.achievements.map((a) => (a.plays ? st.plays >= a.plays : st.seconds >= a.seconds)));
	const href = (g) => new URL(g.run.url, data.site + '/').href;

	const duration = (s) => (!s ? '—' : s < 3600 ? Math.max(1, Math.round(s / 60)) + ' m' : Math.floor(s / 3600) + ' h ' + String(Math.floor((s % 3600) / 60)).padStart(2, '0') + ' m');
	const day = (t) => {
		if (!t) return 'Never';
		const d = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(t).setHours(0, 0, 0, 0)) / 864e5);
		return d < 1 ? 'Today' : d === 1 ? 'Yesterday' : d + ' days ago';
	};

	function pick(id) {
		engine = id;
		const first = data.games.find((g) => holds(id, g.engine));
		if (first && !holds(id, game.engine)) sel = first.id;
	}
	function play() {
		if (game.run.type !== 'web' || !engines[game.engine].web_export) { location.assign(href(game)); return; }
		playing = game;
		started = Date.now();
		stats[sel] = { seconds: st.seconds, plays: st.plays + 1, last: started };
		store.set('games', stats);
	}
	function stop() {
		stats[playing.id].seconds += Math.round((Date.now() - started) / 1000);
		store.set('games', stats);
		playing = null;
	}
	function tap(id, el) {
		if (sel !== id) { sel = id; return; }
		el.animate([{ transform: 'scale(1.12)' }, { transform: 'scale(1.25)' }, { transform: 'scale(1.12)' }], { duration: 300 });
		play();
	}

	onMount(() => {
		boot(base);
		stats = store.get('games', {});
		const hc = hero.getContext('2d'), bc = bg.getContext('2d');
		let frame;
		const loop = (t) => {
			if (!playing) {
				scene(hc, 768, 500, game.scene, t, game.colors);
				bc.drawImage(hero, 0, 0, 200, 200);
				document.querySelectorAll('.tile canvas').forEach((el, i) => {
					const g = byId[el.dataset.id];
					scene(el.getContext('2d'), 184, 184, g.scene, t + i * 500, g.colors);
				});
			}
			frame = requestAnimationFrame(loop);
		};
		tick().then(() => (frame = requestAnimationFrame(loop)));
		return () => cancelAnimationFrame(frame);
	});
</script>

<svelte:head><title>Zirkusverse · Games</title></svelte:head>

<canvas class="bg" bind:this={bg} width="200" height="200"></canvas><div class="vig"></div>
<main>
	<div class="bar"><div class="av"><div>ZV</div></div><b>Zirkusverse<small>Games · {data.games.length} in your library</small></b></div>

	<div class="hero">
		<canvas bind:this={hero} width="768" height="500"></canvas>
		<div class="g"></div>
		<div class="logo" style="--gl:{game.colors[0]}">{game.title}</div>
		<div class="meta"><span class="eng">{engineTag(game.engine)}</span>{#each game.tags as tag}<span>{tag}</span>{/each}</div>
		<div class="stats">
			<div><b>{duration(st.seconds)}</b>played</div>
			<div><b>{day(st.last)}</b>last played</div>
			{#if game.run.type === 'web' && engines[game.engine].web_export}
				<button class="play" onclick={play}>▶ PLAY</button>
			{:else}
				<div class="only">{engines[game.engine].web_export ? 'Desktop / APK only' : 'Desktop only'}<a class="play" href={href(game)} rel="external">⇩ Download</a></div>
			{/if}
		</div>
	</div>

	<div class="row"><b>Library</b><i>{shown} game{shown === 1 ? '' : 's'} · {dev} in development · {engine && !engines[engine].web_export ? 'Desktop only, download to play' : 'tap to select, tap again to play'}</i></div>
	<div class="one" role="tablist">
		<button class="ec" role="tab" aria-selected={!engine} class:on={!engine} style="--c:#f2efff" onclick={() => pick('')}><small>ENGINE</small>All<i>{count('')}</i></button>
		{#each data.engines as e (e.id)}
			<button class="ec" role="tab" data-engine={e.id} aria-label={e.label} aria-selected={engine === e.id} class:on={engine === e.id} style="--c:{groups[e.group].color}" onclick={() => pick(e.id)}><small>{groups[e.group].label}</small><span>{e.short || e.label}</span><i>{count(e.id)}</i></button>
		{/each}
	</div>
	{#each rows as row (row.name)}
		<div class="gr"><b>{row.icon} {row.name}</b><i>{row.games.length} game{row.games.length === 1 ? '' : 's'} · {row.soon} in development</i><div class="ln"></div></div>
		<div class="rail">
			{#each row.games as id (id)}
				<button class="tile" class:sel={sel === id} data-game={id} aria-pressed={sel === id} onclick={(e) => tap(id, e.currentTarget)}>
					<span class="nm">{byId[id].name}</span><canvas data-id={id} width="184" height="184"></canvas><span class="ring"></span>
					<span class="badge">{engineTag(byId[id].engine)}</span>
					{#if byId[id].new}<span class="new">NEW</span>{/if}
				</button>
			{/each}
			{#each Array(row.soon) as _, k}
				<div class="ph" aria-disabled="true"><div><b>＋</b><span>COMING SOON</span><small>{row.name} #{row.games.length + k + 1}</small></div></div>
			{/each}
		</div>
	{/each}

	<div class="cards">
		<div class="c">
			<h4>Achievements</h4>
			<div class="big">{got.filter(Boolean).length} / {got.length}</div>
			<div class="bars"><div style="width:{(got.filter(Boolean).length / got.length) * 100}%"></div></div>
			<div class="ach">{#each data.achievements as a, i}<span class:got={got[i]} title={a.name}>{got[i] ? a.icon : '🔒'}</span>{/each}</div>
		</div>
		<div class="c">
			<h4>Best score</h4>
			<div class="big">—</div>
			<div class="sub">The game does not report a score yet</div>
			<div class="sub" style="margin-top:6px">{st.plays} play{st.plays === 1 ? '' : 's'} on this device</div>
		</div>
	</div>
</main>

{#if playing}
	<div class="sheet play-sheet">
		<header><button onclick={stop}>‹ Back</button><span>{playing.name}</span></header>
		<iframe src={href(playing)} title={playing.name} allow="autoplay; fullscreen; gamepad"></iframe>
	</div>
{/if}

<Nav on="games" />

<style>
	:global(body) { background: #07080f; color: #f2f4ff; font: 13px Inter, system-ui, sans-serif; padding-bottom: 90px; --nv-bg: #15122bee; --nv-line: #ffffff14; --nv-ink: #c8c0e0; --nv-on: #fff; }
	:global(body.embedded) { padding-bottom: 16px; }
	.bg { position: fixed; inset: 0; width: 100%; height: 100%; filter: blur(40px) saturate(1.4); opacity: 0.55; }
	.vig { position: fixed; inset: 0; background: radial-gradient(120% 80% at 50% 0%, #07080f00 30%, #07080f 75%); }
	main { position: relative; z-index: 1; }
	.bar { display: flex; align-items: center; gap: 10px; padding: 14px 16px 6px; }
	.av { width: 34px; height: 34px; border-radius: 50%; background: conic-gradient(#ff3d7f, #ffb13d, #3dd6ff, #a45bff, #ff3d7f); padding: 2px; }
	.av div { width: 100%; height: 100%; border-radius: 50%; background: #1b1d33; display: grid; place-items: center; font-weight: 800; font-size: 12px; }
	.bar b { font-size: 15px; flex: 1; }
	.bar small { color: #9aa0c0; font-size: 11px; display: block; font-weight: 500; }
	.hero { margin: 8px 14px 0; height: 250px; border-radius: 22px; overflow: hidden; position: relative; box-shadow: 0 18px 40px #000c, inset 0 0 0 1px #ffffff1a; }
	.hero canvas { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
	.hero .g { position: absolute; inset: 0; background: linear-gradient(0deg, #07080ff2 6%, #07080f55 45%, #07080f00 70%); }
	.logo { position: absolute; left: 16px; bottom: 74px; font-size: 34px; font-weight: 900; letter-spacing: 0.01em; text-shadow: 0 4px 18px #000, 0 0 30px var(--gl); line-height: 0.95; }
	.meta { position: absolute; left: 16px; bottom: 50px; display: flex; gap: 6px; }
	.meta span { background: #ffffff1c; backdrop-filter: blur(6px); border-radius: 7px; padding: 3px 8px; font-size: 10.5px; }
	.meta .eng { background: #3dd6ff; color: #04121c; font-weight: 800; }
	.stats { position: absolute; left: 16px; right: 16px; bottom: 14px; display: flex; align-items: center; gap: 14px; color: #c3c8e6; font-size: 11px; }
	.stats b { color: #fff; font-size: 12px; display: block; }
	.play { margin-left: auto; background: linear-gradient(180deg, #6dff9a, #1ec760); color: #04210f; font-weight: 900; font-size: 15px; border-radius: 14px; padding: 11px 22px; box-shadow: 0 8px 22px #1ec76077, inset 0 1px 0 #fff8; }
	.only { margin-left: auto; display: flex; align-items: center; gap: 8px; }
	.one { display: flex; gap: 3px; padding: 0 8px; white-space: nowrap; }
	.ec { flex: 1 1 0; min-width: 0; overflow: hidden; border: 1px solid color-mix(in srgb, var(--c) 45%, #0000); background: color-mix(in srgb, var(--c) 10%, #0000); border-radius: 9px; padding: 3px 1px 4px; font-size: min(9px, 2.3vw); font-weight: 800; text-align: center; letter-spacing: -0.02em; }
	.ec small { display: block; font-size: min(6.5px, 1.7vw); letter-spacing: 0.06em; color: var(--c); font-weight: 800; opacity: 0.9; }
	.ec span { display: block; }
	.ec[data-engine='babylonjs'] span { font-size: 0.84em; line-height: 1.35; }
	.ec i { display: block; font-style: normal; color: #9aa0c0; font-weight: 600; }
	.ec.on { background: #f2efff; color: #15122b; border-color: #f2efff; }
	.ec.on small, .ec.on i { color: #15122b99; }
	.row { display: flex; justify-content: space-between; align-items: baseline; gap: 10px; margin: 16px 16px 8px; }
	.row b { font-size: 15px; }
	.row i, .gr i { font-style: normal; color: #8d93b5; font-size: 11px; }
	.gr { display: flex; align-items: center; gap: 8px; margin: 14px 16px 0; }
	.gr b { font-size: 13px; }
	.gr .ln { flex: 1; height: 1px; background: #ffffff14; }
	.rail { display: flex; gap: 12px; padding: 12px 20px 26px; overflow-x: auto; scrollbar-width: none; }
	.tile { flex: 0 0 92px; height: 92px; border-radius: 18px; position: relative; transition: transform 0.25s cubic-bezier(0.2, 0.9, 0.3, 1.3); box-shadow: 0 10px 20px #000a; }
	.tile canvas { width: 100%; height: 100%; border-radius: 18px; display: block; }
	.ring { position: absolute; inset: -6px; border-radius: 23px; border: 3px solid #fff; opacity: 0; box-shadow: 0 0 0 3px #3dd6ff, 0 0 26px #3dd6ffaa; transition: opacity 0.2s; }
	.tile.sel { transform: scale(1.12) translateY(-3px); z-index: 2; }
	.tile.sel .ring { opacity: 1; animation: ring 1.6s infinite; }
	@keyframes ring { 50% { box-shadow: 0 0 0 3px #3dd6ff, 0 0 38px #3dd6ff; } }
	.nm { position: absolute; left: -10px; right: -10px; bottom: -20px; text-align: center; font-weight: 800; font-size: 11px; opacity: 0; transition: 0.2s; white-space: nowrap; }
	.tile.sel .nm { opacity: 1; }
	.badge { position: absolute; left: 7px; bottom: 7px; background: #000b; border: 1px solid #ffffff40; border-radius: 6px; letter-spacing: .05em; font-size: 8.5px; font-weight: 800; padding: 1px 5px; }
	.new { position: absolute; right: 8px; top: 8px; background: #ff3d7f; border-radius: 6px; font-size: 9px; font-weight: 800; padding: 1px 5px; }
	.ph { flex: 0 0 92px; height: 92px; border-radius: 18px; border: 2px dashed #ffffff30; background: repeating-linear-gradient(135deg, #ffffff08 0 8px, #ffffff03 8px 16px); position: relative; display: grid; place-items: center; text-align: center; overflow: hidden; }
	.ph::after { content: ''; position: absolute; inset: 0; background: linear-gradient(100deg, #0000 30%, #ffffff18 50%, #0000 70%); animation: sh 2.4s infinite; }
	@keyframes sh { from { transform: translateX(-100%); } to { transform: translateX(100%); } }
	.ph b { display: block; font-size: 20px; opacity: 0.7; }
	.ph span { font-size: 9px; font-weight: 800; letter-spacing: 0.08em; color: #b9bfe0; }
	.ph small { display: block; font-size: 9px; color: #7f86a8; margin-top: 2px; }
	.cards { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin: 0 16px; }
	.c { background: #ffffff0d; border: 1px solid #ffffff14; border-radius: 16px; padding: 10px; }
	.c h4 { font-size: 11px; color: #9aa0c0; font-weight: 600; margin-bottom: 6px; letter-spacing: 0.04em; text-transform: uppercase; }
	.bars { height: 7px; border-radius: 5px; background: #ffffff18; overflow: hidden; }
	.bars div { height: 100%; background: linear-gradient(90deg, #3dd6ff, #a45bff); }
	.ach { display: flex; gap: 5px; margin-top: 8px; }
	.ach span { width: 26px; height: 26px; border-radius: 8px; display: grid; place-items: center; font-size: 13px; background: #ffffff14; }
	.ach .got { background: linear-gradient(135deg, #ffd54f, #ff8f00); }
	.big { font-size: 20px; font-weight: 900; }
	.sub { color: #9aa0c0; font-size: 11px; }
	.play-sheet { background: #07080f; }
	.play-sheet iframe { flex: 1; width: 100%; border: 0; }
</style>
