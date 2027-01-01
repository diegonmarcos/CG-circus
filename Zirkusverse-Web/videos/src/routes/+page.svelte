<script>
	import { onMount } from 'svelte';
	import { base } from '$app/paths';
	import { boot, store, toast } from '$shared/shell.js';
	import Nav from '$shared/Nav.svelte';
	import '$shared/base.css';
	import data from './data.json';

	const all = data.videos;
	const chips = [['videos', 'Videos'], ['series', 'Series'], ['shorts', 'Shorts']];
	let kind = $state('');
	let query = $state('');
	let searching = $state(false);
	let list = $state([]);
	let seen = $state({});
	let open = $state(null);
	let info = $state(null);
	let categories = $state(false);
	let tag = $state('');

	const featured = all.find((v) => v.id === data.featured);
	const shown = $derived(all.filter((v) => (!kind || v.kind === kind) && (!tag || v.tags.includes(tag)) && v.title.toLowerCase().includes(query.toLowerCase())));
	const progress = (v) => seen[v.id] ?? v.progress ?? 0;
	const watching = $derived(shown.filter((v) => progress(v) > 0 && progress(v) < 0.98));
	const series = $derived([...new Set(shown.map((v) => v.series).filter(Boolean))].map((name) => ({ name, items: shown.filter((v) => v.series === name).sort((a, b) => a.episode - b.episode) })));
	const rows = $derived(
		[
			{ id: 'continue', title: 'Continue Watching', note: watching.length, items: watching, style: 'l' },
			{ id: 'top', title: 'Top 10 on your channel', note: 'this month', items: shown.filter((v) => v.top).sort((a, b) => a.top - b.top).slice(0, 10), style: 'top' },
			{ id: 'new', title: 'New Releases', items: shown.filter((v) => v.poster), style: 'p' },
			{ id: 'music', title: 'Music Videos', items: shown.filter((v) => v.music), style: 'l' },
			...series.map((s) => ({ id: 's-' + s.name, title: 'Series · ' + s.name, items: s.items, style: 'l' })),
			{ id: 'list', title: 'My List', items: shown.filter((v) => list.includes(v.id)), style: 'l' }
		].filter((r) => r.items.length)
	);

	function play(v) {
		if (!v.src) { toast('Placeholder: no video file yet'); return; }
		open = v;
	}
	function toggle(v) {
		list = list.includes(v.id) ? list.filter((i) => i !== v.id) : [...list, v.id];
		store.set('videos-list', list);
		toast(list.includes(v.id) ? 'Added to My List' : 'Removed from My List');
	}
	function track(e) {
		const el = e.currentTarget;
		if (!el.duration) return;
		seen[open.id] = el.currentTime / el.duration;
		store.set('videos-seen', seen);
	}
	const resume = (e) => { const el = e.currentTarget; if (progress(open) < 0.98) el.currentTime = progress(open) * el.duration; };
	const left = (v) => (v.series ? 'S1:E' + v.episode + ' · ' : '') + Math.max(1, Math.round(v.minutes * (1 - progress(v)))) + ' min left';
	const fullscreen = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.());

	onMount(() => {
		boot(base);
		list = store.get('videos-list', []);
		seen = store.get('videos-seen', {});
	});
</script>

<svelte:head><title>Zirkusverse · Videos</title></svelte:head>

<div class="bill">
	<div class="art"></div><div class="sh"></div>
	<div class="top">
		<div class="brand">{data.brand}</div>
		<button aria-label="Search" onclick={() => (searching = !searching)}>🔎</button>
		<button aria-label="Full screen" onclick={fullscreen}>⤢</button>
		<button aria-label="My List" onclick={() => toast(list.length + ' in My List')}>👤</button>
	</div>
	<div class="chips">
		{#each chips as [id, label]}<button class:on={kind === id} onclick={() => (kind = kind === id ? '' : id)}>{label}</button>{/each}
		<button class:on={tag} onclick={() => (categories = !categories)}>{tag || 'Categories'} ▾</button>
	</div>
	{#if categories}
		<div class="cats">
			{#each ['', ...new Set(all.flatMap((v) => v.tags))] as t}<button onclick={() => { tag = t; categories = false; }}>{t || 'All'}</button>{/each}
		</div>
	{/if}
	{#if searching}<input class="q" placeholder="Search videos" bind:value={query} />{/if}
	<div class="bt">
		<div class="tag">A ZIRKUS PRODUCTION{featured.placeholder ? ' · SAMPLE' : ''}</div>
		<h1>{featured.title.toUpperCase()}</h1>
		<div class="gen">{#each featured.tags as t}{t}<i>•</i>{/each}{featured.minutes} min</div>
		<div class="acts">
			<button class="b1" onclick={() => play(featured)}>▶ Play</button>
			<button class="b2" onclick={() => toggle(featured)}>{list.includes(featured.id) ? '✓' : '＋'} My List</button>
			<button class="b2" aria-label="Info" onclick={() => (info = featured)}>ⓘ</button>
		</div>
	</div>
</div>

{#each rows as row (row.id)}
	<section class="row">
		<h3>{row.title} {#if row.note}<i>{row.note}</i>{/if}</h3>
		<div class="sl">
			{#each row.items as v, i (v.id)}
				{#if row.style === 'top'}
					<button class="top10" onclick={() => play(v)}><b>{i + 1}</b><span class="p" style="--bg:linear-gradient({v.art})"><span class="t">{v.title.toUpperCase()}</span></span></button>
				{:else if row.style === 'p'}
					<button class="p" style="--bg:linear-gradient({v.art})" onclick={() => play(v)}>{#if v.new}<span class="new">NEW</span>{/if}<span class="t">{v.title}</span></button>
				{:else}
					<button class="card" onclick={() => play(v)}>
						<span class="l" style="--bg:linear-gradient({v.art})">
							{#if row.id === 'continue'}<span class="pl">▶</span>{/if}
							<span class="t">{v.title}</span>
							{#if row.id === 'continue'}<span class="bar"><span style="width:{progress(v) * 100}%"></span></span>{/if}
						</span>
						{#if row.id === 'continue'}<span class="mt">{left(v)}</span>{/if}
					</button>
				{/if}
			{/each}
		</div>
	</section>
{/each}
{#if !rows.length}<p class="note">Nothing matches.</p>{/if}
{#if all.some((v) => v.placeholder)}<p class="note">Placeholder entries: titles and art are samples until the Video Prod exports are published.</p>{/if}

{#if open}
	<div class="sheet player"><header><button onclick={() => (open = null)}>‹ Back</button><span>{open.title}</span></header><!-- svelte-ignore a11y_media_has_caption --><video src={open.src} controls autoplay ontimeupdate={track} onloadedmetadata={resume}></video></div>
{/if}
{#if info}
	<div class="sheet player"><header><button onclick={() => (info = null)}>‹ Back</button><span>{info.title}</span></header><p class="note">{info.tags.join(' · ')} · {info.minutes} min{info.placeholder ? ' · placeholder, no file yet' : ''}</p></div>
{/if}

<Nav on="videos" />

<style>
	:global(body) { background: #0a0a0a; color: #fff; font: 13px system-ui, sans-serif; padding-bottom: 96px; --nv-bg: #121212f2; --nv-line: #222; --nv-ink: #aaa; --nv-on: #fff; }
	:global(body.embedded) { padding-bottom: 16px; }
	.bill { height: 520px; position: relative; overflow: hidden; }
	.art { position: absolute; inset: 0; background: radial-gradient(70% 55% at 65% 35%, #ff7a3d 0%, #b3264a 35%, #2a0c3d 70%, #0a0a0a 100%); animation: kb 14s ease-in-out infinite alternate; }
	.art::before { content: ''; position: absolute; left: 10%; right: 10%; bottom: 28%; height: 40%; background: radial-gradient(50% 100% at 50% 100%, #000 60%, #0000 61%); opacity: 0.75; }
	.art::after { content: ''; position: absolute; inset: 0; background: repeating-linear-gradient(90deg, #fff1 0 1px, #0000 1px 60px); mask: linear-gradient(#000, #0000 60%); }
	@keyframes kb { to { transform: scale(1.12) translate(-3%, 2%); } }
	.sh { position: absolute; inset: 0; background: linear-gradient(0deg, #0a0a0a 4%, #0a0a0a00 55%), linear-gradient(180deg, #000a, #0000 25%); }
	.top { position: absolute; top: 0; left: 0; right: 0; display: flex; align-items: center; gap: 14px; padding: 16px; z-index: 3; }
	.brand { font-weight: 900; font-size: 22px; letter-spacing: 0.04em; color: #e5192f; flex: 1; }
	.top button { font-size: 17px; }
	.chips { position: absolute; top: 58px; left: 16px; display: flex; gap: 8px; z-index: 3; }
	.chips button { border: 1px solid #ffffff70; border-radius: 16px; padding: 5px 12px; font-size: 12px; background: #0004; }
	.chips button.on { background: #fff; color: #000; }
	.cats { position: absolute; top: 92px; left: 16px; right: 16px; z-index: 4; display: flex; flex-wrap: wrap; gap: 6px; background: #181818f5; border-radius: 10px; padding: 10px; }
	.cats button { border: 1px solid #444; border-radius: 14px; padding: 4px 10px; font-size: 12px; }
	.q { position: absolute; top: 96px; left: 16px; right: 16px; z-index: 3; background: #000c; border: 1px solid #ffffff50; border-radius: 6px; color: #fff; padding: 8px 10px; font: inherit; }
	.bt { position: absolute; left: 0; right: 0; bottom: 22px; text-align: center; z-index: 2; }
	.tag { font-size: 10px; letter-spacing: 0.3em; color: #ffb38a; font-weight: 700; }
	h1 { font-size: 38px; font-weight: 900; letter-spacing: 0.02em; margin: 6px 0 8px; text-shadow: 0 4px 20px #000; }
	.gen { font-size: 12px; color: #ddd; }
	.gen i { font-style: normal; color: #e5192f; margin: 0 5px; }
	.acts { display: flex; justify-content: center; gap: 10px; margin-top: 14px; }
	.b1 { background: #fff; color: #000; border-radius: 6px; padding: 9px 26px; font-weight: 800; font-size: 15px; }
	.b2 { background: #6d6d6e99; border-radius: 6px; padding: 9px 18px; font-weight: 700; font-size: 15px; }
	.row { margin: 18px 0 0; }
	.row h3 { font-size: 16px; font-weight: 800; margin: 0 14px 8px; display: flex; justify-content: space-between; }
	.row h3 i { font-style: normal; font-size: 11px; color: #999; font-weight: 500; }
	.sl { display: flex; gap: 7px; padding: 0 14px; overflow-x: auto; scrollbar-width: none; }
	.sl > button { flex-shrink: 0; }
	.card { width: 172px; display: block; }
	.p, .l { display: block; border-radius: 5px; position: relative; overflow: hidden; background: var(--bg); }
	.p { width: 108px; height: 160px; }
	.l { width: 172px; height: 98px; }
	.t { position: absolute; left: 7px; bottom: 7px; right: 7px; font-weight: 900; font-size: 13px; line-height: 1.05; text-shadow: 0 2px 6px #000; }
	.bar { position: absolute; left: 0; right: 0; bottom: 0; height: 3px; background: #555; }
	.bar span { display: block; height: 100%; background: #e5192f; }
	.pl { position: absolute; left: 50%; top: 42%; width: 32px; height: 32px; margin: -16px; border-radius: 50%; border: 2px solid #fff; background: #0007; display: grid; place-items: center; font-size: 12px; }
	.mt { display: block; font-size: 10.5px; color: #aaa; margin-top: 4px; }
	.top10 { width: 150px; height: 160px; position: relative; }
	.top10 b { position: absolute; left: -6px; bottom: -22px; font-size: 130px; font-weight: 900; color: #0a0a0a; -webkit-text-stroke: 3px #777; line-height: 1; }
	.top10 .p { position: absolute; right: 0; top: 0; width: 100px; height: 150px; }
	.new { position: absolute; top: 0; left: 0; background: #e5192f; font-size: 9px; font-weight: 800; padding: 2px 5px; border-radius: 0 0 4px 0; }
	.note { margin: 18px 14px; color: #888; font-size: 11px; line-height: 1.5; border: 1px dashed #333; border-radius: 8px; padding: 8px; }
	.player { background: #0a0a0a; }
	video { width: 100%; margin: auto 0; }
</style>
