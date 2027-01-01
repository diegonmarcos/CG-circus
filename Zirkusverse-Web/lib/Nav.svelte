<script>
	// The four public pages, for a visitor in a browser. Inside the app the app's own bar replaces it.
	let { on } = $props();
	const pages = [['scripts', '📖', 'Scripts'], ['music', '♫', 'Music'], ['videos', '▶', 'Videos'], ['games', '🎮', 'Games']];
</script>

<nav class="nv">
	{#each pages as [id, icon, label]}
		<a href="../{id}/" rel="external" class:on={id === on}><b>{icon}</b>{label}</a>
	{/each}
</nav>

<style>
	.nv { position: fixed; left: 0; right: 0; bottom: 0; display: flex; z-index: 5; padding: 7px 4px 12px; background: var(--nv-bg); border-top: 1px solid var(--nv-line); font-family: system-ui, sans-serif; }
	a { flex: 1; text-align: center; font-size: 9.5px; color: var(--nv-ink); text-decoration: none; }
	b { display: block; font-size: 16px; }
	.on { color: var(--nv-on); font-weight: 700; }
	:global(body.embedded) .nv { display: none; }
</style>
