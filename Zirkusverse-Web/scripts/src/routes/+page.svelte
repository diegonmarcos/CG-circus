<script>
	import { onMount } from 'svelte';
	import { base } from '$app/paths';
	import { boot, store, toast } from '$shared/shell.js';
	import Nav from '$shared/Nav.svelte';
	import '$shared/base.css';
	import data from './data.json';

	const tabs = ['Library', 'Writing', 'Series', 'Collections'];
	const status = { draft: ['d', 'DRAFT'], final: ['f', 'FINAL'], writing: ['w', 'IN WRITING'] };
	const SAMPLE = 'FADE IN:\n\nThis is placeholder text. The script itself has not been published yet.\n\nFADE OUT.';
	let tab = $state('Library');
	let kind = $state('');
	let searching = $state(false);
	let query = $state('');
	let local = $state({ drafts: [], text: {}, page: {} });
	let sheet = $state(null);
	const all = $derived([...data.scripts, ...local.drafts]);
	const shown = $derived(all.filter((s) => (!kind || s.kind === kind) && s.title.toLowerCase().includes(query.toLowerCase())));
	const current = $derived(all.find((s) => s.id === data.current));
	const page = (s) => local.page[s.id] ?? s.page ?? 1;
	const screenplays = $derived(shown.filter((s) => s.shelf && (!kind || s.kind === kind)));
	const series = $derived([...new Set(shown.map((s) => s.series).filter(Boolean))].map((name) => ({ name, items: shown.filter((s) => s.series === name).sort((a, b) => a.episode - b.episode) })));
	const list = $derived(tab === 'Writing' ? shown.filter((s) => s.status !== 'final') : tab === 'Collections' || kind || query ? shown : shown.filter((s) => s.edited !== undefined).sort((a, b) => a.edited - b.edited));
	const text = (s) => local.text[s.id] ?? s.body ?? (s.placeholder ? SAMPLE : '');
	const kindName = (id) => data.kinds.find((k) => k[0] === id)?.[2].replace(/s$/, '');

	const save = () => store.set('scripts', local);
	const read = (s) => (sheet = { s, edit: false });
	const edit = (s) => (sheet = { s, edit: true });
	const pdf = (s) => (s.pdf ? location.assign(s.pdf) : toast('Placeholder: no PDF yet'));
	function add() {
		const id = 'draft-' + Date.now();
		local.drafts.push({ id, title: 'Untitled ' + (local.drafts.length + 1), author: 'On this device', kind: kind || 'screenplay', status: 'writing', version: 'Draft 1', pages: 1, edited: 0, art: '160deg,#57534e,#292524' });
		save();
		edit(local.drafts.at(-1));
	}
	function turn(s, by) {
		local.page[s.id] = Math.min(s.pages, Math.max(1, page(s) + by));
		save();
	}

	onMount(() => {
		boot(base);
		local = store.get('scripts', local);
	});
</script>

<svelte:head><title>Zirkusverse · Scripts</title></svelte:head>

<div class="top">
	<h1>Scripts</h1>
	<button aria-label="Search" onclick={() => (searching = !searching)}>🔎</button>
	<button aria-label="New draft" onclick={add}>＋</button>
</div>
{#if searching}<input class="q" placeholder="Search scripts" bind:value={query} />{/if}
<div class="tabs">{#each tabs as t}<button class:on={tab === t} onclick={() => (tab = t)}>{t}</button>{/each}</div>

{#if tab === 'Library' && !query && !kind && current}
	<div class="cur">
		<div class="bk" style="--bg:linear-gradient({current.art})"><div class="tt">{current.spine || current.title}</div><div class="au">{current.author}</div></div>
		<div class="in">
			<small>CONTINUE READING{current.placeholder ? ' · SAMPLE' : ''}</small>
			<h2>{current.title}</h2>
			<p>{kindName(current.kind)} · {current.pages} pages · {current.version}</p>
			<div class="pr"><div style="width:{(page(current) / current.pages) * 100}%"></div></div>
			<p class="sans">Page {page(current)} of {current.pages} · {current.pages - page(current)} min left</p>
			<div class="bt"><button class="b1" onclick={() => read(current)}>Read</button><button class="b2" onclick={() => edit(current)}>✎ Edit</button><button class="b2" onclick={() => pdf(current)}>⇩ PDF</button></div>
		</div>
	</div>
{/if}

{#if tab === 'Library' && screenplays.length}
	<div class="sec"><b>Screenplays</b><button onclick={() => (kind = 'screenplay')}>See all</button></div>
	<div class="shelf">
		{#each screenplays as s (s.id)}
			<button class="it" onclick={() => read(s)}><span class="bk" style="--bg:linear-gradient({s.art})"><span class="tt">{s.spine || s.title}</span><span class="au">{s.author}</span></span><span class="m">{s.title}</span><span class="s">{s.version} · {s.pages} p</span></button>
		{/each}
	</div>
	<div class="wood"></div>
{/if}

{#if tab === 'Library' || tab === 'Series'}
	{#each series as g (g.name)}
		<div class="sec"><b>Series · {g.name}</b><i>{g.items.length + 1} episodes</i></div>
		<div class="shelf">
			{#each g.items as s (s.id)}
				<button class="it" onclick={() => read(s)}><span class="bk small" style="--bg:linear-gradient({s.art})"><span class="tt">{s.title}</span></span><span class="s gap">{s.version}</span></button>
			{/each}
			<div class="it"><div class="bk small idea"><div class="tt">Ep {g.items.length + 1} ＋ Idea</div></div><div class="s gap">Not started</div></div>
		</div>
		<div class="wood"></div>
	{/each}
{/if}

{#if tab === 'Library' || tab === 'Collections'}
	<div class="sec"><b>Browse by kind</b>{#if kind}<button onclick={() => (kind = '')}>Show all</button>{/if}</div>
	<div class="genre">
		{#each data.kinds as [id, icon, label]}<button class:on={kind === id} onclick={() => (kind = kind === id ? '' : id)}><b>{icon}</b>{label}</button>{/each}
	</div>
{/if}

{#if tab !== 'Series'}
	<div class="sec"><b>{tab === 'Writing' ? 'In progress' : tab === 'Collections' || kind || query ? 'Scripts' : 'Recently edited'}</b></div>
	{#each list as s (s.id)}
		<div class="r">
			<button class="open" onclick={() => read(s)}>
				<span class="bk tiny" style="--bg:linear-gradient({s.art})"></span>
				<span class="in"><b>{s.title}</b><span class="p">{s.edited === 1 ? 'Edited today · ' : ''}{s.pages} p</span></span>
				<span class="st {status[s.status][0]}">{status[s.status][1]}</span>
			</button>
			{#if s.link}<a class="lk" href={s.link.href} rel="external">{s.link.label}</a>{/if}
		</div>
	{:else}
		<p class="note">No scripts here yet.</p>
	{/each}
{/if}

{#if data.scripts.some((s) => s.placeholder)}<p class="note">Placeholder entries: titles and text are samples until the scripts are published. Edits stay on this device.</p>{/if}

{#if sheet}
	<div class="sheet paper">
		<header><button onclick={() => (sheet = null)}>‹ Back</button><span>{sheet.s.title}</span><button onclick={() => (sheet.edit = !sheet.edit)}>{sheet.edit ? 'Read' : '✎ Edit'}</button></header>
		{#if sheet.edit}
			<textarea value={text(sheet.s)} oninput={(e) => { local.text[sheet.s.id] = e.currentTarget.value; save(); }}></textarea>
		{:else}
			<pre>{text(sheet.s)}</pre>
			<footer><button onclick={() => turn(sheet.s, -1)}>‹ Page</button><span>Page {page(sheet.s)} of {sheet.s.pages}</span><button onclick={() => turn(sheet.s, 1)}>Page ›</button></footer>
		{/if}
	</div>
{/if}

<Nav on="scripts" />

<style>
	:global(body) { background: #f6f1e7; color: #1d1a16; font: 13px Georgia, 'Times New Roman', serif; padding-bottom: 96px; --nv-bg: #fffaf1f2; --nv-line: #e0d6c4; --nv-ink: #8a7f6e; --nv-on: #c2410c; }
	:global(body.embedded) { padding-bottom: 16px; }
	.top { display: flex; align-items: center; padding: 16px 16px 4px; gap: 14px; }
	.top h1 { flex: 1; font-size: 28px; font-weight: 700; }
	.top button { font-size: 18px; }
	.q { display: block; width: calc(100% - 32px); margin: 4px 16px; background: #fffaf1; border: 1px solid #eadfcb; border-radius: 8px; padding: 9px 12px; font: inherit; }
	.tabs { display: flex; gap: 16px; padding: 8px 16px 0; border-bottom: 1px solid #e0d6c4; }
	.tabs button { padding: 8px 0; font: 600 13px system-ui; color: #8a7f6e; }
	.tabs button.on { color: #1d1a16; border-bottom: 2px solid #c2410c; }
	.cur { margin: 16px; background: #fffaf1; border: 1px solid #eadfcb; border-radius: 14px; padding: 14px; display: flex; gap: 14px; box-shadow: 0 6px 18px #6b4f2a1a; }
	.bk { display: block; width: var(--w, 96px); height: var(--h, 144px); border-radius: 3px 6px 6px 3px; background: var(--bg); position: relative; flex: 0 0 auto; box-shadow: 3px 6px 14px #0003, inset 4px 0 0 #0002, inset 6px 0 0 #fff2; }
	.bk.small { --w: 80px; --h: 120px; }
	.bk.tiny { --w: 38px; --h: 56px; }
	.bk.idea { background: repeating-linear-gradient(135deg, #d6c8ae 0 8px, #e7dcc8 8px 16px); }
	.bk.idea .tt { color: #6b6255; text-shadow: none; }
	.tt { position: absolute; left: 10px; right: 8px; top: 12px; color: #fff; font-weight: 700; font-size: 13px; line-height: 1.1; text-shadow: 0 1px 3px #0006; }
	.au { position: absolute; left: 10px; right: 8px; bottom: 10px; color: #fffc; font: 600 8.5px system-ui; letter-spacing: 0.12em; text-transform: uppercase; }
	.cur .in { flex: 1; min-width: 0; }
	.cur small { font: 700 10px system-ui; letter-spacing: 0.14em; color: #c2410c; }
	.cur h2 { font-size: 20px; margin: 4px 0; }
	.cur p { color: #6b6255; font-size: 12px; }
	.cur .sans { font: 11px system-ui; }
	.pr { height: 5px; background: #eadfcb; border-radius: 3px; margin: 12px 0 6px; overflow: hidden; }
	.pr div { height: 100%; background: #c2410c; }
	.bt { display: flex; gap: 8px; margin-top: 10px; flex-wrap: wrap; }
	.b1 { background: #1d1a16; color: #fff; border-radius: 20px; padding: 7px 14px; font: 700 12px system-ui; }
	.b2 { border: 1px solid #1d1a16; border-radius: 20px; padding: 7px 12px; font: 600 12px system-ui; }
	.sec { display: flex; justify-content: space-between; align-items: baseline; margin: 20px 16px 4px; }
	.sec b { font-size: 19px; }
	.sec i, .sec button { font: 600 12px system-ui; color: #c2410c; }
	.shelf { display: flex; gap: 16px; padding: 12px 16px 0; align-items: flex-end; overflow-x: auto; scrollbar-width: none; }
	.wood { height: 12px; margin: 0 8px; border-radius: 2px; background: linear-gradient(#b8875a, #8a5a33); box-shadow: 0 6px 10px #6b4f2a40; }
	.it { flex: 0 0 auto; display: block; }
	.m, .s { display: block; }
	.m { font: 600 11px system-ui; margin-top: 8px; width: 96px; }
	.s { font: 500 10.5px system-ui; color: #8a7f6e; }
	.s.gap { margin-top: 6px; }
	.genre { display: flex; gap: 8px; padding: 10px 16px; flex-wrap: wrap; }
	.genre button { background: #fffaf1; border: 1px solid #eadfcb; border-radius: 10px; padding: 10px 12px; font: 600 12px system-ui; flex: 1 0 28%; text-align: center; }
	.genre button.on { border-color: #c2410c; }
	.genre b { display: block; font-size: 18px; margin-bottom: 2px; }
	.r { padding: 10px 16px; border-bottom: 1px solid #eadfcb; }
	.open { width: 100%; display: flex; gap: 12px; align-items: center; }
	.open .in { flex: 1; min-width: 0; }
	.open .in b { font-size: 14px; display: block; }
	.p { display: block; font: 500 11px system-ui; color: #8a7f6e; margin-top: 2px; }
	.lk { display: block; margin: 4px 0 0 50px; font: 600 11px system-ui; color: #c2410c; }
	.st { font: 700 9.5px system-ui; border-radius: 6px; padding: 2px 6px; }
	.st.d { background: #fde7d9; color: #c2410c; }
	.st.f { background: #dcfce7; color: #166534; }
	.st.w { background: #e0e7ff; color: #3730a3; }
	.note { margin: 18px 16px; font: 12px system-ui; color: #8a7f6e; line-height: 1.5; border: 1px dashed #d6c8ae; border-radius: 8px; padding: 8px; }
	.paper { background: #fffaf1; }
	.paper header button { color: #c2410c; }
	pre, textarea { flex: 1; margin: 0 16px; font: 13px/1.6 'Courier New', monospace; white-space: pre-wrap; }
	textarea { border: 1px solid #eadfcb; border-radius: 8px; padding: 10px; background: #fff; margin-bottom: 16px; }
	footer { display: flex; justify-content: space-between; padding: 14px 16px; font: 600 12px system-ui; }
</style>
