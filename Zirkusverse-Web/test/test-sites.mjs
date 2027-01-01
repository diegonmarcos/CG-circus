// The sites' data against the repo: the five games are on the Games page (a mutant that drops one is red),
// every game declares an engine and how it runs, placeholder entries are marked, and with `built` the four
// paths exist in dist/.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';

const root = fileURLToPath(new URL('..', import.meta.url));
const json = (app) => JSON.parse(readFileSync(root + app + '/src/routes/data.json', 'utf8'));
const routes = root + '../c_Circus/games/src/routes/';
const GAMES = ['console', 'pinball', 'mario', 'pac-man', 'clumsy-bird'];
const ENGINES = { '2d': ['js', 'phaser', 'pixijs'], '3d': ['threejs', 'babylonjs'], cross: ['godot', 'unity'], native: ['cpp', 'rust'], desktop: ['unreal'] };

function checkGames(d) {
	const listed = d.genres.flatMap((g) => g.games);
	assert.deepEqual([...listed].sort(), d.games.map((g) => g.id).sort(), 'every game sits in one genre row');
	assert.deepEqual(Object.fromEntries(d.groups.map((x) => [x.id, d.engines.filter((e) => e.group === x.id).map((e) => e.id)])), ENGINES, 'the engine switcher');
	assert.equal(d.engines.length, Object.values(ENGINES).flat().length, 'an engine outside every group');
	for (const e of d.engines) assert.equal(e.web_export, e.id !== 'unreal', e.id + ': web_export');
	for (const g of d.games) {
		const engine = d.engines.find((e) => e.id === g.engine);
		assert.ok(engine, g.id + ': engine');
		assert.ok(['web', 'download'].includes(g.run?.type) && g.run.url, g.id + ': how it runs');
		assert.ok(engine.web_export || g.run.type === 'download', g.id + ': ' + engine.label + ' is Desktop only, never Play');
	}
	for (const id of GAMES) {
		const g = d.games.find((x) => x.id === id);
		assert.ok(g && listed.includes(id), id + ' is declared');
		assert.equal(g.engine, 'js', id + ' is a JS game');
		assert.ok(existsSync(routes + g.run.url + '/+page.svelte'), id + ': no such route in c_Circus/games');
	}
	assert.deepEqual(Object.fromEntries(d.genres.map((g) => [g.name, g.comingSoon])), { Arcade: 3, Platform: 3, Party: 2, Casual: 2 });
}

assert.ok(readdirSync(routes).length, 'the games routes are checked out');
checkGames(json('games'));
for (const id of GAMES) {
	const d = json('games');
	d.games = d.games.filter((g) => g.id !== id);
	for (const g of d.genres) g.games = g.games.filter((x) => x !== id);
	assert.throws(() => checkGames(d), 'mutant without ' + id + ' stayed green');
}
{
	const d = json('games');
	d.games.push({ id: 'x', engine: 'unreal', run: { type: 'web', url: 'x' } });
	d.genres[0].games.push('x');
	assert.throws(() => checkGames(d), /never Play/, 'mutant: an Unreal game with Play stayed green');
}
const music = json('music');
for (const e of [...json('videos').videos, ...music.tracks, ...music.albums, ...json('scripts').scripts])
	assert.ok(e.src || e.pdf || e.body || e.placeholder === true, e.id + ': an entry with no file must be marked placeholder');
if (process.argv.includes('built'))
	for (const app of ['scripts', 'music', 'videos', 'games'])
		for (const f of ['index.html', 'service-worker.js']) assert.ok(existsSync(root + 'dist/' + app + '/' + f), app + '/' + f + ' was not built');
console.log('sites ok');
