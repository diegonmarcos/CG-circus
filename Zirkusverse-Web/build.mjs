// Builds the four apps into dist/<app>, one path per page. ZV_BASE is the Pages prefix (/CG-circus).
import { execSync } from 'node:child_process';
import { rmSync, writeFileSync } from 'node:fs';

rmSync('dist', { recursive: true, force: true });
for (const app of ['scripts', 'music', 'videos', 'games']) execSync('npx vite build', { cwd: app, stdio: 'inherit' });
writeFileSync('dist/index.html', '<!doctype html><meta charset="utf-8"><title>Zirkusverse</title><meta http-equiv="refresh" content="0; url=games/"><a href="games/">Games</a>\n');
writeFileSync('dist/.nojekyll', '');
