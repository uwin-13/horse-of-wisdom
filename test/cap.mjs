// cap.mjs: node twin of cap.py. usage: node test/cap.mjs page w h js out [js out ...]  (out '-' = no picture)
import { createRequire } from 'module'; import path from 'path'; import { fileURLToPath } from 'url';
const require = createRequire(import.meta.url); const { chromium } = require('playwright');
const [page, w, h, ...rest] = process.argv.slice(2); const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const g = await b.newPage({ viewport: { width: +w, height: +h } });
g.on('console', m => { const t = m.text(); if (!/GPU stall|GL Driver|UniformsUtils/.test(t)) console.log('LOG', t.slice(0, 1500)) }); g.on('pageerror', e => console.log('ERR', String(e).slice(0, 1500)));
if (!process.env.NODEV) await g.addInitScript('window.__DEV=1'); await g.goto('file://' + root + '/' + page);
for (let i = 0; i < rest.length; i += 2) { const t = Date.now(); const r = await g.evaluate(rest[i]); if (r != null) console.log(r); if (rest[i + 1] !== '-') await g.screenshot({ path: rest[i + 1] }); console.log(((Date.now() - t) / 1000).toFixed(1) + 's') }
await b.close();
