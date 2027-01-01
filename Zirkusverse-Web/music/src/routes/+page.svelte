<script>
	import { onMount } from 'svelte';
	import { base } from '$app/paths';
	import { boot, store, toast } from '$shared/shell.js';
	import Nav from '$shared/Nav.svelte';
	import '$shared/base.css';
	import data from './data.json';

	const albums = Object.fromEntries(data.albums.map((a) => [a.id, a]));
	const byId = Object.fromEntries(data.tracks.map((t) => [t.id, t]));
	const featured = albums[data.featured];
	const tabs = ['For You', 'Albums', 'Tracks', 'Playlists', 'Artists'];
	let tab = $state('For You');
	let searching = $state(false);
	let query = $state('');
	let settings = $state(false);
	let queue = $state(data.tracks.map((t) => t.id));
	let current = $state(data.tracks[0].id);
	let playing = $state(false);
	let time = $state(0);
	let length = $state(0);
	let liked = $state([]);
	let audio;
	const track = $derived(byId[current]);
	const match = (x) => (x.title || x.name).toLowerCase().includes(query.toLowerCase());
	const badge = (x) => (x.bitDepth >= data.quality.minBitDepth && x.sampleRate >= data.quality.minSampleRate ? data.quality.badge : '');
	const spec = (x) => (x.bitDepth ? x.bitDepth + '-bit / ' + x.sampleRate / 1000 + ' kHz' : '');
	const clock = (s) => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');

	function play(id, list = data.tracks.map((t) => t.id)) {
		queue = list;
		current = id;
		const t = byId[id];
		if (!t.src) { audio.pause(); playing = false; audio.removeAttribute('src'); toast('Placeholder: no audio file yet'); return; }
		audio.src = t.src;
		audio.play();
	}
	const next = () => play(queue[(queue.indexOf(current) + 1) % queue.length], queue);
	const toggle = () => (!audio.getAttribute('src') ? play(current, queue) : playing ? audio.pause() : audio.play());
	const album = (id) => {
		const ids = data.tracks.filter((t) => t.album === id).map((t) => t.id);
		if (ids.length) play(ids[0], ids);
		else toast('Placeholder: no tracks yet');
	};
	function like(id) {
		liked = liked.includes(id) ? liked.filter((x) => x !== id) : [...liked, id];
		store.set('music-liked', liked);
	}

	onMount(() => {
		boot(base);
		liked = store.get('music-liked', []);
	});
</script>

<svelte:head><title>Zirkusverse · Music</title></svelte:head>

<div class="top">
	<h1>Music</h1>
	<button aria-label="Search" onclick={() => (searching = !searching)}>🔎</button>
	<button aria-label="About quality" onclick={() => (settings = !settings)}>⚙</button>
</div>
{#if settings}<p class="note">{data.quality.badge} marks files of at least {data.quality.minBitDepth}-bit / {data.quality.minSampleRate / 1000} kHz, read from each file.</p>{/if}
{#if searching}<input class="q" placeholder="Search music" bind:value={query} />{/if}
<div class="tabs">{#each tabs as t}<button class:on={tab === t} onclick={() => (tab = t)}>{t}</button>{/each}</div>

{#if tab === 'For You' && !query}
	<div class="hero">
		<div class="tx">
			<small>NEW ALBUM{badge(featured) ? ' · MASTER QUALITY' : ''}{featured.placeholder ? ' · SAMPLE' : ''}</small>
			<h2>{featured.title}</h2>
			<p>{featured.artist} · {featured.tracks} tracks · {featured.year}</p>
		</div>
		<button class="pb" aria-label="Play album" onclick={() => album(featured.id)}>▶</button>
	</div>
{/if}

{#if tab === 'For You' || tab === 'Albums'}
	<div class="sec"><b>{tab === 'Albums' ? 'Albums' : 'Recently Played'}</b>{#if tab === 'For You'}<button onclick={() => (tab = 'Albums')}>View all</button>{/if}</div>
	<div class="sl" class:wrap={tab === 'Albums'}>
		{#each data.albums.filter((a) => (tab === 'Albums' || a.recent) && match(a)) as a (a.id)}
			<button class="al" onclick={() => album(a.id)}>
				<span class="cv" style="--bg:linear-gradient({a.art})">{#if badge(a)}<span class="q2 over">{badge(a)}</span>{/if}</span>
				<b>{a.title}</b><span class="sub">{a.type} · {a.tracks ? a.tracks + ' tracks' : a.artist}</span>
			</button>
		{/each}
	</div>
{/if}

{#if tab === 'For You' || tab === 'Tracks'}
	<div class="sec"><b>Top Tracks</b><button onclick={() => play(data.tracks[0].id)}>Play all ▶</button></div>
	{#each data.tracks.filter(match) as t, i (t.id)}
		<div class="tr" class:pl={current === t.id}>
			<button class="main" onclick={() => play(t.id)}>
				<span class="n">{#if current === t.id}<span class="eq" class:still={!playing && !t.placeholder}><i></i><i></i><i></i></span>{:else}{i + 1}{/if}</span>
				<span class="th" style="--bg:linear-gradient({t.art})"></span>
				<span class="m"><b>{t.title}{#if badge(t)}<span class="q2">{badge(t)}</span>{/if}</b><span class="sub">{albums[t.album].title}{current === t.id ? ' · ' + spec(t) : ''}</span></span>
				<span class="d">{clock(t.seconds)}</span>
			</button>
			<button class="mo" aria-label="Details" onclick={() => toast(spec(t) || 'No metadata')}>⋯</button>
		</div>
	{/each}
{/if}

{#if tab === 'For You' || tab === 'Playlists'}
	<div class="sec"><b>Your Mixes</b><i>Made from your productions</i></div>
	<div class="sl">
		{#each data.mixes.filter(match) as m (m.id)}
			<button class="al" onclick={() => play(m.tracks[0], m.tracks)}><span class="cv" style="--bg:linear-gradient({m.art})"></span><b>{m.title}</b><span class="sub">{m.note}</span></button>
		{/each}
	</div>
{/if}

{#if tab === 'For You' || tab === 'Artists'}
	<div class="sec"><b>Artists</b></div>
	<div class="sl">
		{#each data.artists.filter(match) as a}
			<div class="rd"><div class="cv" style="--bg:radial-gradient({a.art})"></div><b>{a.name}</b></div>
		{/each}
	</div>
{/if}

<p class="note">Placeholder entries: titles, art and quality are samples until the Music Prod exports are published.</p>

<audio bind:this={audio} onplay={() => (playing = true)} onpause={() => (playing = false)} onended={next} ontimeupdate={() => (time = audio.currentTime)} onloadedmetadata={() => (length = audio.duration)}></audio>
<div class="mini">
	<div class="th" style="--bg:linear-gradient({track.art})"></div>
	<div class="m"><b>{track.title}</b><span class="sub">{albums[track.album].artist} {#if badge(track)}<span class="hq">{badge(track)}</span>{/if}</span></div>
	<button class="c" aria-label="Like" onclick={() => like(current)}>{liked.includes(current) ? '♥' : '♡'}</button>
	<button class="c" aria-label={playing ? 'Pause' : 'Play'} onclick={toggle}>{playing ? '⏸' : '▶'}</button>
	<button class="c" aria-label="Next" onclick={next}>⏭</button>
	<div class="prog"><div style="width:{length && playing ? (time / length) * 100 : 0}%"></div></div>
</div>

<Nav on="music" />

<style>
	:global(body) { background: #000; color: #fff; font: 13px 'Helvetica Neue', system-ui, sans-serif; padding-bottom: 170px; --nv-bg: #0b0b0bf2; --nv-line: #1f1f1f; --nv-ink: #8e8e93; --nv-on: #fff; }
	:global(body.embedded) { padding-bottom: 80px; }
	.top { display: flex; align-items: center; padding: 16px 16px 6px; gap: 14px; }
	.top h1 { flex: 1; font-size: 24px; font-weight: 700; letter-spacing: -0.01em; }
	.top button { font-size: 18px; color: #ccc; }
	.q { display: block; width: calc(100% - 32px); margin: 4px 16px; background: #1c1c1e; border: 0; border-radius: 8px; color: #fff; padding: 9px 12px; font: inherit; }
	.tabs { display: flex; gap: 8px; padding: 8px 16px 4px; overflow-x: auto; }
	.tabs button { background: #1c1c1e; border-radius: 18px; padding: 6px 13px; font-size: 12px; color: #ddd; white-space: nowrap; }
	.tabs button.on { background: #fff; color: #000; font-weight: 700; }
	.sec { display: flex; justify-content: space-between; align-items: baseline; margin: 22px 16px 10px; }
	.sec b { font-size: 18px; font-weight: 700; }
	.sec i, .sec button { font-style: normal; color: #8e8e93; font-size: 12px; }
	.hero { margin: 12px 16px 0; height: 190px; border-radius: 6px; overflow: hidden; position: relative; background: linear-gradient(135deg, #0b3d3a, #0f7c74 40%, #1b1b1b); }
	.hero::before { content: ''; position: absolute; right: -40px; top: -30px; width: 230px; height: 230px; border-radius: 50%; background: radial-gradient(#33e0d0, #0000 70%); opacity: 0.6; animation: breath 5s ease-in-out infinite; }
	@keyframes breath { 50% { transform: scale(1.15); opacity: 0.85; } }
	.tx { position: absolute; left: 16px; bottom: 16px; right: 70px; }
	.tx small { color: #8ff2e8; font-size: 10px; letter-spacing: 0.16em; font-weight: 700; }
	.tx h2 { font-size: 26px; font-weight: 700; margin: 4px 0; }
	.tx p { color: #cde; font-size: 12px; }
	.pb { position: absolute; right: 16px; bottom: 16px; width: 46px; height: 46px; border-radius: 50%; background: #fff; color: #000; display: grid; place-items: center; font-size: 18px; }
	.sl { display: flex; gap: 12px; padding: 0 16px; overflow-x: auto; scrollbar-width: none; }
	.sl.wrap { flex-wrap: wrap; }
	.al { flex: 0 0 136px; }
	.al .cv { display: block; }
	.cv { width: 136px; height: 136px; border-radius: 4px; background: var(--bg); position: relative; overflow: hidden; }
	.al b { display: block; margin-top: 7px; font-size: 13px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
	.sub { color: #8e8e93; font-size: 11.5px; }
	.rd { flex: 0 0 118px; text-align: center; }
	.rd .cv { width: 118px; height: 118px; border-radius: 50%; }
	.rd b { display: block; margin-top: 7px; }
	.tr { display: flex; align-items: center; gap: 12px; padding: 7px 16px; }
	.main { flex: 1; min-width: 0; display: flex; align-items: center; gap: 12px; }
	.n { width: 18px; color: #8e8e93; font-size: 13px; text-align: right; }
	.th { width: 44px; height: 44px; flex: none; border-radius: 3px; background: var(--bg); }
	.m { flex: 1; min-width: 0; }
	.m b { font-size: 13.5px; font-weight: 600; display: block; }
	.q2 { font-size: 8.5px; font-weight: 800; color: #f5c542; border: 1px solid #f5c54280; border-radius: 3px; padding: 1px 4px; margin-left: 6px; }
	.q2.over { position: absolute; right: 6px; top: 6px; background: #000b; border: 0; letter-spacing: 0.05em; }
	.tr.pl .m b { color: #33e0d0; }
	.d { color: #8e8e93; font-size: 12px; }
	.mo { color: #8e8e93; font-size: 16px; }
	.eq { display: inline-flex; gap: 2px; align-items: flex-end; height: 12px; }
	.eq i { width: 3px; background: #33e0d0; animation: eq 0.8s infinite ease-in-out; }
	.eq i:nth-child(2) { animation-delay: 0.2s; }
	.eq i:nth-child(3) { animation-delay: 0.4s; }
	.eq.still i { animation-play-state: paused; }
	@keyframes eq { 0%, 100% { height: 3px; } 50% { height: 12px; } }
	.mini { position: fixed; left: 8px; right: 8px; bottom: 66px; max-width: 744px; margin: 0 auto; background: #1c1c1e; border-radius: 8px; display: flex; align-items: center; gap: 10px; padding: 8px; z-index: 4; box-shadow: 0 -6px 20px #000c; }
	:global(body.embedded) .mini { bottom: 8px; }
	.mini .th { width: 42px; height: 42px; }
	.mini b { font-size: 13px; }
	.mini .c { font-size: 20px; margin: 0 6px; }
	.prog { position: absolute; left: 8px; right: 8px; bottom: 2px; height: 2px; background: #3a3a3c; border-radius: 2px; }
	.prog div { height: 100%; background: #fff; }
	.hq { font-size: 9px; font-weight: 800; color: #f5c542; border: 1px solid #f5c542; border-radius: 3px; padding: 1px 4px; }
	.note { margin: 18px 16px; color: #777; font-size: 11px; line-height: 1.5; border: 1px dashed #333; border-radius: 8px; padding: 8px; }
</style>
