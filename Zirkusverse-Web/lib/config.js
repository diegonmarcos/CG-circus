// The one SvelteKit config of the four apps (each app's svelte.config.js names itself).
import adapter from '@sveltejs/adapter-static';
import { fileURLToPath } from 'node:url';

export default (app) => {
	const out = fileURLToPath(new URL('../dist/' + app, import.meta.url));
	return {
		kit: {
			adapter: adapter({ pages: out, assets: out, strict: true }),
			paths: { base: (process.env.ZV_BASE || '') + '/' + app },
			serviceWorker: { register: false },
			alias: { $shared: fileURLToPath(new URL('.', import.meta.url)) }
		}
	};
};
