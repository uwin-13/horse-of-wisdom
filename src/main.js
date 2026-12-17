import { Stage, V, U, height, pondE, GATE, ARCH, POND, clamp, lerp, ss, rnd, T as TH } from './stage.js';
import * as SKY from './sky.js';
import { Lead, wrap } from './lead.js';
import { visions } from './visions.js';
import { Q, pickQuote } from './quotes.js';
import { Sound } from './audio.js';
import { opening, devHooks } from './glide.js';
import { settle } from './settle.js';
import { Rest } from './rest.js';
import { mouseMay } from './keys.js';
import { Gather, Mote, moonShade } from './wisdom.js';
const $ = s => document.querySelector(s), calm = matchMedia('(prefers-reduced-motion:reduce)').matches, touch = matchMedia('(hover:none)').matches;
const snd = new Sound(); let S, H, L, app;
const qtext = id => { const q = Q[id]; return [q[3] ? q[0] : '“' + q[0] + '”', (q[3] ? 'after ' : '') + q[1] + ', ' + q[2]] };

class Director {
  constructor() { this.S = S; this.H = H; this.L = L; this.snd = snd; this.state = 'intro'; this.mode = 'free'; this.bag = []; this.tok = {}; this.vy = L.yaw; this.home = () => L.camShot(); this.idle = 0; this.lastArch = -99; this.moodTo = 0; this.qg = new Gather(calm); this.mote = new Mote(calm, v => H.u.uHover.value = v) }
  face(yaw, d = 1.2) { const a = H.yaw, e = wrap(yaw - a); if (Math.abs(e) < .05) return Promise.resolve(); H.play('walk', .35, .55); return S.tween(Math.max(d, Math.abs(e) * .9), k => { H.yaw = a + e * k; if (k > .82 && H.clip.c === 'walk') H.play('idle', .7) }) }
  // ---- left to itself, the horse grazes, looks up, and wanders a little
  async graze(tok) {
    const ok = () => this.tok === tok && this.state === 'on' && this.mode === 'free'; H.look = null;
    while (ok()) {
      L.setGait('rest', 1.5); await S.wait(6 + rnd() * 7); if (!ok()) return; L.setGait('idle', 1.4); await S.wait(1.3); if (!ok()) return;
      const c = S.cam.position; H.look = rnd() < .5 ? V(c.x, c.y, c.z) : V(H.p.x + rnd() * 24 - 12, H.p.y + 1.6 + rnd() * 3, H.p.z + rnd() * 24 - 12); await S.tween(.8, k => { if (ok()) H.lookW = k * .85 }); if (rnd() < .4) snd.breath(.3); if (rnd() < .3 && ok()) H.gesture('toss', 1, 1.1); await S.wait(2 + rnd() * 2.6); if (!ok()) return; await S.tween(.7, k => { if (ok()) H.lookW = .85 * (1 - k) }); if (!ok()) return;
      if (rnd() < .7) { const a = H.yaw + (rnd() - .5) * 2.6, d = 2.5 + rnd() * 5; const x = H.p.x + Math.sin(a) * d, z = H.p.z + Math.cos(a) * d; if (!(this.recline && this.recline.soon()) && Math.hypot(x, z) < 130 && pondE(x, z) > 1.1 && !S.hits.some(h => Math.hypot(h.x - x, h.z - z) < h.r + 1.2)) await L.go(x, z, { v: 1.0 + rnd() * .2 }) } if (!ok()) return
    }
  }
  say(t, ms, q) { const p = $('#hint'); clearTimeout(this.ht); if (!t) { p.classList.remove('on'); return } p.textContent = t; p.classList.toggle('quick', !!q); p.classList.add('on'); if (ms) this.ht = setTimeout(() => p.classList.remove('on'), ms) }
  async lead(quiet) { if (this.state !== 'on' || this.mode === 'lead') return; this.hush(); this.mode = 'lead'; this.tok = {}; document.body.dataset.m = 'lead'; H.u.uHover.value = 0; L.halt(.7); H.look = null; L.resting = 1.2; L.hold = -1; H.off.ear = .12; const c = S.cam.position; H.look = V(c.x, c.y, c.z); S.tween(.6, k => { if (this.mode === 'lead') H.lookW = Math.max(H.lookW, k * .8) }); if (!quiet) { H.gesture('nod', 1, .8); snd.breath(.5); snd.bell(81, .02); snd.bell(86, .014) } L.on = true; this.recline && this.recline.wake(); $('#c').style.cursor = 'none'; if (!this.told) { this.told = 1; this.say(touch ? 'Touch the field and it follows. Tap it again to let it rest.' : L.ctl === 'keys' ? 'W walks on, A and D turn, Shift gallops' : 'It follows your light. Click it again to let it rest.', L.ctl === 'keys' ? 4200 : 7500, L.ctl === 'keys') } else this.say('') }
  rest() { if (this.mode !== 'lead') return; this.mode = 'free'; document.body.dataset.m = 'free'; L.on = false; L.halt(1); H.off.ear = 0; $('#c').style.cursor = ''; H.gesture('nod', 1, 1); const tok = this.tok = {}; S.tween(1, (a => k => H.lookW = a * (1 - k))(H.lookW)); S.wait(1.6).then(() => this.tok === tok && this.graze(tok)) }
  // ---- wisdom: the button (or Space) sends its light to the horse; the transformation begins as it arrives
  press() { if (this.state !== 'on') return; const o = $('#wisdom .orb'), r = o && o.getBoundingClientRect(), from = r && r.width ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : { x: S.w / 2, y: S.h - 60 }; this.arrive = this.mote.fly(from, () => this.spot()); this.wisdom() }
  spot() { const v = this.sv || (this.sv = new TH.Vector3()); v.set(H.p.x, H.p.y + 1.62 - .7 * (H.lie || 0), H.p.z).project(S.cam); if (v.z > 1) return { x: S.w / 2, y: S.h * .55 }; return { x: clamp((v.x + 1) / 2 * S.w, 20, S.w - 20), y: clamp((1 - v.y) / 2 * S.h, 20, S.h - 20) } }
  async wisdom(force) {
    if (this.state !== 'on') return; this.state = 'vision'; document.body.dataset.s = 'vision'; this.say(''); this.hush(); if (this.recline) await this.recline.up(); const was = this.mode; this.tok = {}; L.mv && L.mv.r(false); L.mv = null; L.on = false; L.rate = 0; $('#c').style.cursor = ''; L.setGait('idle', .8); for (let i = 0; i < 50 && H.sp > .25; i++) await S.wait(.1); H.off.ear = 0;
    if (!this.bag.length) { const all = Object.keys(FILMS).filter(k => !calm || FILMS[k]); for (let i = all.length - 1; i > 0; i--) { const j = rnd() * (i + 1) | 0;[all[i], all[j]] = [all[j], all[i]] } if (!this.last) { const i = all.findIndex(k => ['eye', 'mirror', 'giant', 'gallop'].includes(k)); if (i >= 0) all.push(all.splice(i, 1)[0]) } else if (all[all.length - 1] === this.last) all.unshift(all.pop()); this.bag = all }
    const v = force || this.force || this.bag.pop(); this.last = v; this.film = v; this.vy = L.yaw; const p0 = H.p.clone(), y0 = H.yaw; this.began = { x: p0.x, z: p0.z, y: y0 }; snd.breath(.3); H.gesture('bow', 1, 1.9); await S.wait(1.2); if (this.arrive) { await this.arrive; await S.wait(.3) /* a breath while the coat takes the light */ } this.arrive = null; this.mote.release();
    const pre = new Set(S.tasks); await this[v](); await settle(S, pre); this.film = null; S.skyV = .0065; L.drive = false; this.star = this.mute = false; H.lookW *= .5; L.gait = '?'; L.setGait('idle', .8); snd.chord(); this.state = 'on'; document.body.dataset.s = 'on'; if (was === 'lead') { this.mode = 'free'; this.lead(true) } else { const tok = this.tok = {}; S.wait(2.5).then(() => this.tok === tok && this.graze(tok)) } this.quote() /* after lead(), which clears a showing quote */
  }
  quote(film) { let st = { seen: [] }; try { const v = JSON.parse(localStorage.getItem('horse.quotes.seen')); if (v && Array.isArray(v.seen)) st = v } catch (e) { } const id = pickQuote(film || this.film || this.last, st); try { localStorage.setItem('horse.quotes.seen', JSON.stringify(st)) } catch (e) { } this.words(...qtext(id)) }
  // the words stay until the player clicks, moves the horse, or presses Wisdom again (no timer)
  words(txt, by, skip) { this.qmv = 0; this.qg.show(txt, by, skip); $('#sr').textContent = txt.replace(/ \/ /g, ' ') + ' ' + by }
  hush() { this.qg.hide() }
  // ---- each frame
  update(dt) {
    const px = H.p.x, pz = H.p.z; this.qg.step(dt); this.mote.step(dt); if (this.qg.on || moonShade.o) moonShade(S, U, TH, this.qg.on, dt); L.move(dt); this.recline && this.recline.update(dt); L.camera(dt); this.tick && this.tick(dt);
    if (L.resting > 0) L.resting -= dt;
    // the light you carry
    const w = S.wisp, lead = this.mode === 'lead' && this.state === 'on'; let show = false; if (lead && !(L.kd && !L.moved)) { const t = L.ptr && (L.tp.x || L.tp.z) ? L.tp : null; if (t) { const c = S.cam.position, dx = t.x - H.p.x, dz = t.z - H.p.z, d = Math.hypot(dx, dz), m = Math.min(d, L.sky > 0 ? 17 : 24); const x = H.p.x + dx / (d || 1) * m, z = H.p.z + dz / (d || 1) * m; w.update(dt, x, Math.max(height(x, z), POND) + .95 + (L.sky > 0 ? L.sky * 15 : 0) + (d < 2.2 ? .5 : 0), z, true); show = true } } if (!show) w.update(dt, 0, 0, 0, false);
    if (lead && H.sp > .5 && !this.way && (this.walked = (this.walked || 0) + dt) > 26) { this.way = 1; if (H.p.z > GATE.z && this.moodTo === 0) this.say('The path runs to a gate, and past the gate to an arch.', 8000) }
    if (lead) { const still = H.sp < .15; L.still = still ? L.still + dt : 0; const wp = w.p; if (show || w.on > .2) { H.look = wp; const want = still ? .72 : .34; H.lookW += (want - H.lookW) * Math.min(1, dt * 1.5) } else H.lookW += (0 - H.lookW) * Math.min(1, dt * 1.5); if (L.still > 11 && L.gait === 'idle') L.setGait('rest', 1.6); if (L.gait === 'rest') { H.lookW *= Math.exp(-dt * 3); if (L.vt > 0) L.setGait('idle', .8) } if (L.still > 5 && rnd() < dt * .05) H.gesture(rnd() < .5 ? 'toss' : 'nod', 1, 1.1) }
    // passing through the gate turns the sky; passing through the round arch begins a transformation
    if (this.state === 'on') { if ((pz - GATE.z) * (H.p.z - GATE.z) < 0 && Math.abs(H.p.x - GATE.x) < 2.2) this.turnSky(); if ((pz - ARCH.z) * (H.p.z - ARCH.z) < 0 && Math.abs(H.p.x - ARCH.x) < 2.4 && S.t - this.lastArch > 30) { this.lastArch = S.t; S.wait(.9).then(() => this.wisdom()) } }
    if (this.moodTo !== this.moodAt || this.moodAt === undefined) this.paint()
  }
  turnSky() { const a = this.moodTo, b = a + 1; this.moodTo = b; snd.chord(); S.wind.blow(.7, 12, -20); this.ring(.6); S.tween(16, k => { U.uMood.value = (a + (b - a) * k) % 4 }).then(() => { this.moodAt = b }) }
  paint() { if (!SKY.moodColors) { this.moodAt = this.moodTo; return } const c = this.mc = SKY.moodColors(U.uMood.value, this.mc), n = this.nw || (this.nw = new TH.Color()), soft = (to, from, k) => { const g = from.r * .3 + from.g * .55 + from.b * .15; n.setRGB(g * .97, g, g * 1.06); to.copy(from).lerp(n, k) }; /* the white horse stays white: its lights take only a breath of the sky's colour */ U.uFog.value.copy(c.fog); U.uFogW.value.copy(c.fogW); const m0 = Math.min(1, Math.min(U.uMood.value, 4 - U.uMood.value)); soft(S.moonL.color, c.moon, .6 * m0); soft(S.fill.color, c.fill, .86 * m0); soft(S.warm.color, c.warm, .62); soft(S.hemi.color, c.hemiSky, .88 * m0); soft(S.hemi.groundColor, c.hemiGround, .8 * m0); if (this.moodAt === undefined) this.moodAt = this.moodTo }
}
Object.assign(Director.prototype, visions);
// dev hooks for section E (docs/v3/hooks-E2.md)
const hooksE2 = () => { const pick = (a, by) => a === 'longest' ? E2.longest() : a === 'shortest' ? E2.shortest() : Q[a] ? qtext(a) : [a, by || ''], all = Object.keys(Q).map(qtext), len = q => q[0].split(' ').length;
  window.E2 = {
    show: (a, by) => { app.words(...pick(a, by), true); moonShade(S, U, TH, true, -1); return app.qg.on },
    gather: (t, a, by) => { if (a !== undefined || !app.qg.on) app.words(...pick(a === undefined ? 'longest' : a, by)); app.qg.at(t); moonShade(S, U, TH, true, -1, +$('#qdim').style.opacity); return +app.qg.end.toFixed(2) },
    breathe: p => { const b = $('#wisdom'); if (p == null) { b.classList.remove('still'); return } b.style.setProperty('--ph', p % 1); b.classList.add('still') },
    light: t => { const m = app.mote; if (!m.ph || m.ph === 'fade' || !m.dev) { const o = $('#wisdom .orb').getBoundingClientRect(); m.fly({ x: o.left + o.width / 2, y: o.top + o.height / 2 }, () => app.spot()); m.dev = 1 } m.ph = t >= m.D ? 'hold' : 'fly'; m.t = t; m.render(); return { x: m.pos(t).x | 0, y: m.pos(t).y | 0, D: m.D } },
    bloom: f => { const m = app.mote; if (!m.ph) E2.light(m.D); m.ph = 'fade'; m.f = f; m.t = m.D + .1 + f; m.render(); if (f > 1.9) m.dev = 0; return +H.u.uHover.value.toFixed(3) },
    press: () => app.press(), hide: now => { if (now) $('#quote').style.transition = 'none'; app.hush(); if (now) moonShade(S, U, TH, false, -1) }, moon: () => +$('#qmoon').style.opacity || 0, showing: () => app.qg.on, gathering: () => app.qg.on && !app.qg.done,
    longest: () => all.reduce((a, b) => len(b) > len(a) ? b : a), shortest: () => all.reduce((a, b) => b[0].length < a[0].length ? b : a), all: () => all
  } };
// name: gentle enough for people who asked for less motion
const FILMS = { gallop: 0, constellation: 1, moon: 0, aurora: 1, eye: 0, mirror: 1, eclipse: 1, giant: 1, year: 0, bloom: 1, shower: 1 };

// ---- start
const ray = new TH.Raycaster(), box = new TH.Box3(new TH.Vector3(-.55, -.1, -1.45), new TH.Vector3(.55, 2.25, 1.7)), im = new TH.Matrix4(), lr = new TH.Ray();
const hit = (x, y) => { ray.setFromCamera({ x: x / S.w * 2 - 1, y: 1 - y / S.h * 2 }, S.cam); lr.copy(ray.ray).applyMatrix4(im.copy(H.group.matrixWorld).invert()); return lr.intersectsBox(box) };

function boot() {
  const c = $('#c'); try { S = new Stage(c, window.__OPT || {}) } catch (e) { console.error(e); document.body.dataset.s = 'fail'; return }
  H = S.horse; L = new Lead(S); L.camShot = () => L.shot; S.still = calm; window.__extra && window.__extra(S); app = new Director(); app.recline = new Rest(S, H, L, app); if (S.herd) FILMS.herd = 0; if (S.wings) FILMS.wings = 0;
  if (S.cam.aspect < .85) { S.moon0.set(-.15, .37, -.92).normalize(); S.moonDir.copy(S.moon0) }
  H.p.set(S.cam.aspect < .85 ? -.3 : -1.2, 0, -5); H.p.y = height(H.p.x, H.p.z); H.yaw = 1.9; H.play('eating', .01, .85); L.gait = 'rest'; L.place(); L.yaw = Math.PI + .10; L.camera(.01); S.shot(app.home, 0); for (let i = 0; i < 50; i++) H.update(1 / 45, i / 45, S.wind); H.settleHair(0, S.wind, 60);
  H.onStep = k => { const d = Math.hypot(H.p.x - S.cam.position.x, H.p.z - S.cam.position.z); if (app.mute) return; const wet = app.wade || (L.wet && !app.film); if (wet) { const b = H.bones[H.B[['front_leg_leaf_l', 'front_leg_leaf_r', 'back_leg_leaf_l', 'back_leg_leaf_r'][k]]].matrixWorld.elements; S.water.drop(b[12], b[14], app.wade ? .55 : .4) } snd.step(clamp(5 / (d + 1.5), .05, 1), H.clip.c !== 'walk', app.star, wet) };
  S.onGate = w => { const d = Math.hypot(H.p.x - GATE.x, H.p.z - GATE.z); if (d < 30) snd.creak && snd.creak(w) };
  const frame = dt => { app.update(dt); S.update(dt); S.herd.update(dt, S.t, H); S.wings.update(dt, S.t); /* after the horse has moved, so they never trail behind it */ const P = S.cam.position; let td = 99; for (const t of S.trees.all) td = Math.min(td, Math.hypot(P.x - t.x, P.z - t.z)); snd.update(S.wind.at(P.x, P.z), S.wind.at(P.x - 3, P.z + 1), S.wind.breeze, { tree: clamp(1.25 - td / 26, .12, 1), water: clamp(1.15 - Math.hypot(P.x + 20, P.z + 35) / 34, 0, 1), rim: L.rim || 0, rest: (app.recline && app.recline.busy) || /rest|lie/.test(L.gait) ? 1 : 0, move: /walk|trot|run/.test(L.gait) ? 1 : 0, field: app.film && U.uDis.value.z > 50 ? 0 : 1 }) };
  Object.assign(window, window.__DEV ? { S, H, L, app, U, frame, snd, TH, V2: V, height2: height, GATE2: GATE, ARCH2: ARCH, FILMS, $: $ } : {});
  // ---- pointer: click the horse to lead it, drag to look around, wheel or pinch to come closer
  const P = new Map(); let down = null, pinch = 0; const on = () => app.state === 'on'; const set = (e, firm, drag) => { S.ptr.x = e.clientX / S.w * 2 - 1; S.ptr.y = e.clientY / S.h * 2 - 1; if (!mouseMay(L, e, firm, drag)) return; if (app.qg.on && app.mode === 'lead' && (app.qmv = (app.qmv || 0) + Math.hypot(e.movementX || 0, e.movementY || 0)) > 50) app.hush(); L.ptr = { x: e.clientX, y: e.clientY }; L.moved = true; L.kd = false };
  const wake = () => { snd.start(); sync() }; addEventListener('pointerdown', e => { if (app.qg.on && !(e.target.closest && e.target.closest('#bar,#wisdom'))) app.hush() }, { capture: true }); /* a click anywhere lets the words go */ addEventListener('pointerdown', wake, { capture: true }); addEventListener('keydown', wake, { capture: true });
  c.addEventListener('pointerdown', e => { P.set(e.pointerId, e); down = { x: e.clientX, y: e.clientY, t: performance.now(), far: 0, horse: on() && hit(e.clientX, e.clientY), lx: e.clientX, ly: e.clientY }; if (P.size === 2) { const [a, b] = [...P.values()]; pinch = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) } try { c.setPointerCapture(e.pointerId) } catch (_) { } if (e.pointerType !== 'mouse' && app.mode === 'lead' && !down.horse) set(e, true) });
  c.addEventListener('pointermove', e => {
    if (P.has(e.pointerId)) { const o = P.get(e.pointerId); P.set(e.pointerId, e); if (P.size === 2) { const [a, b] = [...P.values()], d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); if (pinch) L.zoom(Math.pow(pinch / d, 1.1)); pinch = d; L.turn((e.clientX - o.clientX) / S.w * 1.6, (e.clientY - o.clientY) / S.h * .8); if (down) down.far = 99; return } }
    const mouse = e.pointerType === 'mouse'; if (down && P.size === 1) { const dx = e.clientX - down.lx, dy = e.clientY - down.ly; down.far = Math.max(down.far, Math.hypot(e.clientX - down.x, e.clientY - down.y)); if (down.far > 7 && on() && (mouse || app.mode !== 'lead')) { L.turn(dx / S.h * 2.6, dy / S.h * 1.7); if (app.mode !== 'lead') c.style.cursor = 'grabbing' } down.lx = e.clientX; down.ly = e.clientY; if (!mouse && app.mode === 'lead') set(e, true); if (mouse) set(e, false, true); return }
    if (mouse) { set(e); if (on()) { const h = hit(e.clientX, e.clientY); H.u.uHover.value += ((h ? 1 : 0) - H.u.uHover.value) * .5; c.style.cursor = h ? 'pointer' : app.mode === 'lead' ? 'none' : 'grab' } } });
  const up = e => { P.delete(e.pointerId); if (P.size < 2) pinch = 0; const d = down; if (P.size) return; down = null; c.style.cursor = app.mode === 'lead' && on() ? 'none' : ''; if (!d || !on()) return; const tap = d.far < 9 && performance.now() - d.t < 450; if (tap && d.horse) { app.mode === 'lead' ? app.rest() : app.lead(); if (app.mode === 'lead') L.ptr = null; return } if (tap && e.pointerType === 'mouse' && app.mode === 'lead' && L.ctl === 'keys') set(e, true); if (tap && app.mode !== 'lead' && !app.told) app.nudge(); if (e.pointerType !== 'mouse' && app.mode === 'lead' && L.ptr) { const t = L.target(); if (t) { const x = t.x, z = t.z; L.ptr = null; const dx = x - H.p.x, dz = z - H.p.z, n = Math.hypot(dx, dz), m = Math.min(n, 26); L.go(H.p.x + dx / n * m, H.p.z + dz / n * m, { v: n > 14 ? 3.3 : 1.35, near: .9 }) } } };
  c.addEventListener('pointerup', up); c.addEventListener('pointercancel', e => { P.delete(e.pointerId); down = null }); c.addEventListener('wheel', e => { e.preventDefault(); L.zoom(Math.exp(clamp(e.deltaY, -120, 120) * .0016)) }, { passive: false }); document.addEventListener('pointerleave', () => { if (app.mode === 'lead') L.ptr = null });
  app.nudge = () => { const p = $('#hint'); p.classList.remove('hop'); void p.offsetWidth; p.classList.add('on', 'hop') };
  const K = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ShiftLeft: 'run', ShiftRight: 'run' };
  addEventListener('keydown', e => { const k = K[e.code]; if (k && !e.metaKey && !e.ctrlKey) { if (k !== 'run') { e.preventDefault(); app.hush(); L.moved = false; L.kd = true; L.ptr = null; if (app.mode !== 'lead') { app.lead(true); L.resting = 0 } } L.keys[k] = 1 } else if (e.code === 'Escape') app.rest(); else if (e.code === 'Space' && document.activeElement === document.body) { e.preventDefault(); app.press() } else if (e.key === '+' || e.key === '=') L.zoom(.85); else if (e.key === '-') L.zoom(1.18) }); addEventListener('keyup', e => { const k = K[e.code]; if (k) L.keys[k] = 0 }); addEventListener('blur', () => { L.keys = {} });
  $('#call').onclick = () => app.mode === 'lead' ? app.rest() : app.lead(); $('#wisdom').onclick = e => { app.press(); if (e.detail) e.currentTarget.blur() /* keep keyboard focus where it was */ };
  const sync = () => { const b = $('#sound'), o = snd.on && snd.ready; b.setAttribute('aria-pressed', o); b.querySelector('span').textContent = !snd.ready ? 'Turn on sound' : o ? 'Sound on' : 'Sound off' }; let first = true; $('#sound').onclick = () => { if (first) first = false; else snd.toggle(); sync() }; addEventListener('pointerdown', e => { if (!e.target.closest('#sound')) first = false }, { capture: true }); sync();
  addEventListener('resize', () => S.resize()); document.addEventListener('visibilitychange', () => { if (snd.ready) document.hidden ? snd.x.suspend() : snd.on && snd.x.resume() });
  if (document.fonts) for (const f of ['400 20px Alegreya', '500 15px "Alegreya Sans"', '500 36px "Cormorant Garamond"', 'italic 400 20px "Cormorant Garamond"']) document.fonts.load(f).catch(() => 0); // both faces early, so labels never change typeface on screen
  const open = () => { document.body.dataset.s = 'title'; opening(S, app.home, calm, () => { app.state = 'on'; document.body.dataset.s = 'on'; document.body.dataset.m = 'free'; app.say(touch ? 'Tap the horse' : 'Click the horse, or use WASD'); app.graze(app.tok) }) }; /* the glide in from the cloud sea: glide.js */
  if (window.__DEV) { devHooks(S, app, H, L); hooksE2() }
  if (window.__DEV) { app.state = 'on'; document.body.dataset.s = 'on'; document.body.dataset.m = 'free'; return }
  // the loop, and a quiet step down in detail on slower machines
  let last = 0, n = 0, acc = 0, cnt = 0, level = 0; const loop = now => { requestAnimationFrame(loop); const raw = now - last, dt = Math.min(.05, raw / 1000 || .016); last = now; frame(dt); S.render(); if (++n === 3) open(); if (n > 50 && raw < 400) { acc += raw; if (++cnt === 70) { const a = acc / cnt; acc = cnt = 0; if (a > 23 && level < 7) { level++; if (level === 1) { S.maxD = 1.25; S.resize() } else if (level === 2) { S.water.scale = .33; S.resize(); S.grass.thin(.7) } else if (level === 3) { S.maxD = 1; S.resize() } else if (level === 4) S.grass.thin(.45); else if (level === 5) { H.hairMesh.geometry.instanceCount = H.hairMesh.geometry.instanceCount * .6 | 0; S.trees.all.forEach(t => t.far = 1) } else if (level === 6) { S.noMirror = true; S.water.u.uHas.value = 0 } else { S.maxD = .75; S.resize() } } } } }; requestAnimationFrame(loop);
}
if (document.readyState === 'loading') addEventListener('DOMContentLoaded', () => setTimeout(boot, 30)); else setTimeout(boot, 30);
