// real.mjs: the shipped page (site/index.html), real input only. usage: node test/real.mjs mouse|touch [reduced]
// Mouse: W walks, a mouse drag turns the view and does not move the horse, Wisdom runs the star gallop first and a quote follows.
// Touch: a drag from any point leads the horse. Reports PASS or FAIL per check, and any page errors.
import { createRequire } from 'module'; const require = createRequire(import.meta.url); const { chromium } = require('playwright');
const touch = process.argv[2] === 'touch', red = process.argv.includes('reduced'), W = touch ? 390 : 800, Hh = touch ? 844 : 450;
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const cx = await b.newContext({ viewport: { width: W, height: Hh }, hasTouch: touch, isMobile: touch, reducedMotion: red ? 'reduce' : 'no-preference' }), g = await cx.newPage();
const errs = []; g.on('pageerror', e => errs.push(String(e).slice(0, 300))); g.on('console', m => { if (m.type() === 'error') errs.push(m.text().slice(0, 300)) });
await g.addInitScript('window.__OPT={q:.05};window.__extra=s=>{window.__s=s;s.grass.thin(.05)};window.__films=[];');
await g.goto('file://' + process.cwd() + '/site/index.html');
const st = () => g.evaluate(() => { const S = window.__s; if (!S) return { s: document.body.dataset.s }; const H = S.horse, d = S.cam.getWorldDirection(new S.cam.position.constructor()); return { s: document.body.dataset.s, x: H.p.x, z: H.p.z, t: S.t, clip: H.clip.c, yaw: Math.atan2(d.x, d.z), quote: document.querySelector('#quote').classList.contains('on'), hint: document.querySelector('#hint').textContent } });
const until = async (f, sec = 300) => { const t0 = Date.now(); let x; while (Date.now() - t0 < sec * 1000) { x = await st(); if (f(x)) return x; await g.waitForTimeout(300) } return x };
const simWait = async d => { const a = (await st()).t; return until(x => x.t > a + d) };
const out = [], ok = (n, c, v = '') => out.push((c ? 'PASS ' : 'FAIL ') + n + (v ? '  ' + v : ''));
await until(x => x.s === 'title' || x.s === 'on', 120); if (touch) await g.touchscreen.tap(W / 2, Hh * .3); else await g.mouse.click(W / 2, Hh * .3);
let x = await until(x => x.s === 'on', 120); ok('page opens', x.s === 'on'); ok('opening hint', /W A S D|Drag anywhere/.test(x.hint), x.hint);
const dist = (a, c) => Math.hypot(a.x - c.x, a.z - c.z);
if (!touch) {
  let a = await st(); await g.keyboard.down('w'); let c = await simWait(3); await g.keyboard.up('w'); ok('W walks', dist(a, c) > 1.5, dist(a, c).toFixed(1) + ' m');
  await simWait(2); a = await st(); await g.mouse.move(W * .4, Hh * .5); await g.mouse.down(); for (let i = 1; i <= 8; i++) await g.mouse.move(W * .4 + i * 25, Hh * .5); await g.mouse.up(); c = await simWait(1); ok('mouse drag turns the view', Math.abs(Math.atan2(Math.sin(c.yaw - a.yaw), Math.cos(c.yaw - a.yaw))) > .2, (c.yaw - a.yaw).toFixed(2)); ok('mouse drag does not move the horse', dist(a, c) < .4, dist(a, c).toFixed(2));
} else {
  const cd = await cx.newCDPSession(g), T = (type, X, Y) => cd.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: X, y: Y }] });
  const a = await st(); await T('touchStart', W / 2, Hh * .7); for (let i = 1; i <= 6; i++) await T('touchMove', W / 2, Hh * .7 - i * 22); const c = await simWait(3); await T('touchEnd'); ok('touch drag leads the horse', dist(a, c) > 1.5, dist(a, c).toFixed(1) + ' m ' + c.clip);
}
await (touch ? g.tap('#wisdom') : g.click('#wisdom')); x = await until(x => x.s === 'vision', 60); const film = await g.evaluate(() => window.app ? app.film : null); x = await until(x => x.s === 'on', 900); ok('Wisdom runs and ends', x.s === 'on'); ok('a quote follows', x.quote);
const font = await g.evaluate(() => getComputedStyle(document.querySelector('#qt')).fontFamily); ok('quote is in the Times serif', /Times New Roman/.test(font), font);
ok('no page errors', !errs.filter(e => !/GPU stall|GL Driver/.test(e)).length, errs.join(' | '));
await g.screenshot({ path: `out/real_${process.argv[2]}.png` }); console.log(out.join('\n')); await b.close();
