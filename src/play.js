// The secrets, as the director plays them. Nothing here is ever announced on the page.
import { V, U, height, rimR, POND, clamp, lerp, ss, rnd } from './stage.js';
import { wrap } from './lead.js';
const $ = s => document.querySelector(s);
export const play = {
  // ---------------------------------------------------------------- the butterfly (after Zhuangzi)
  // where it settles: on the withers, just behind the mane
  perch(out) { const H = this.H, b = H.bones[H.B.spine_4].matrixWorld.elements, u = H.group.matrixWorld.elements, ul = Math.hypot(u[4], u[5], u[6]) || 1; return (out || V()).set(b[12] + u[4] / ul * .30 - Math.sin(H.yaw) * .10, b[13] + u[5] / ul * .30, b[14] + u[6] / ul * .30 - Math.cos(H.yaw) * .10) },
  bfInit() { this.bf = { s: 'away', next: 40 + rnd() * 70, calm: 0, t: 0, q: false, f: V(0, 0, 1), cy: 0, mt: 0 }; this.bfo = window.__bfly },
  bfSpawn(now) { const B = this.bfo, b = this.bf, H = this.H, a = H.yaw + (rnd() < .5 ? 1.6 : -1.6), from = V(H.p.x + Math.sin(a) * 7, H.p.y + 2.4 + rnd(), H.p.z + Math.cos(a) * 7); b.s = 'coming'; b.t = 0; b.from = from; b.d = now ? 4 : 6.5; B.place(from, 0) },
  bfUpdate(dt) {
    const b = this.bf, B = this.bfo, H = this.H, S = this.S; if (!B) return; b.t += dt; let open = .5 + .5 * Math.sin(S.t * 13), a = 1;
    const quiet = this.state === 'on' && this.mode === 'free' && !this.film && H.sp < .6; b.calm = quiet ? b.calm + dt : 0;
    if (b.s === 'away') { a = 0; if (b.calm > 6 && S.t > b.next) this.bfSpawn() }
    else if (b.s === 'coming' || b.s === 'returning') { const to = this.perch(), u = Math.min(1, b.t / b.d), k = ss(0, 1, u), p = b.from.clone().lerp(to, k); p.y += Math.sin(u * Math.PI) * .9 + Math.sin(b.t * 5) * .06 * (1 - u); p.x += Math.sin(u * Math.PI * 3) * .5 * (1 - u); const dx = p.x - B.p.x, dz = p.z - B.p.z; if (Math.hypot(dx, dz) > .004) B.yaw = Math.atan2(dx, dz); B.place(p, B.yaw, 0); if (u >= 1) { b.s = 'perched'; b.t = 0; if (b.back && !b.q) { b.q = true; S.wait(1.2).then(() => this.state === 'on' && this.quote(null, 'butterfly')) } b.back = false } }
    else if (b.s === 'perched') { const p = this.perch(); B.place(p, H.yaw + .5, 0); open = .55 + .45 * Math.sin(S.t * .8); if (b.t > 34 || H.sp > 1.6 || this.mode === 'lead' || this.film || this.state !== 'on') { b.s = 'leaving'; b.t = 0; b.from = p; b.dir = H.yaw + Math.PI + (rnd() - .5) } }
    else if (b.s === 'leaving') { const u = b.t / 7; B.place(b.from.clone().add(V(Math.sin(b.dir) * u * 12, u * 5 + Math.sin(b.t * 4) * .1, Math.cos(b.dir) * u * 12)), b.dir, 0); a = 1 - ss(.5, 1, u); if (u >= 1) { b.s = 'away'; b.next = S.t + 100 + rnd() * 140 } }
    else if (b.s === 'player') { a = 1; this.bfFly(dt); open = .5 + .5 * Math.sin(S.t * (this.L.keys.run ? 17 : 12)) }
    B.update(dt, S.t, open, b.s === 'away' ? 0 : a);
  },
  // is the pointer on the butterfly?
  bfHit(x, y, touch) { const b = this.bf; if (!b || !['coming', 'perched'].includes(b.s) || this.state !== 'on') return false; const v = this.bfo.p.clone().project(this.S.cam); return v.z < 1 && Math.hypot((v.x + 1) / 2 * this.S.w - x, (1 - v.y) / 2 * this.S.h - y) < (touch ? 46 : 32) },
  // become the butterfly
  fly() { const b = this.bf, B = this.bfo, S = this.S, L = this.L; if (b.s === 'player') return; if (this.mode === 'lead') this.rest(); b.s = 'player'; b.t = 0; b.far = false; this.bfly = true; document.body.dataset.f = 'fly'; this.say(''); this.hush(); L.keys = {}; b.f.set(Math.sin(B.yaw), 0, Math.cos(B.yaw)); b.cy = 0; b.mt = 0; b.p0 = B.p.clone(); B.p.y += .25;
    const cam = this.bfCam || (this.bfCam = { p: V(), l: V(), f: 52, sway: .25 }); S.shot(() => { const g = Math.max(height(B.p.x, B.p.z), POND) + .3; cam.p.set(B.p.x - b.f.x * 1.5, Math.max(B.p.y + .42, g), B.p.z - b.f.z * 1.5); cam.l.set(B.p.x + b.f.x * 2, B.p.y + .12, B.p.z + b.f.z * 2); return cam }, 1.8); this.snd.bell(86, .010) },
  bfFly(dt) { const b = this.bf, B = this.bfo, L = this.L, S = this.S, k = L.keys, mouse = performance.now() - b.mt < 2500 && !(k.left || k.right || k.up || k.down);
    let turn = ((k.left ? 1 : 0) - (k.right ? 1 : 0)) * 1.7, climb = ((k.up ? 1 : 0) - (k.down ? 1 : 0)) * 1.5; if (mouse) { const dz = v => Math.abs(v) < .08 ? 0 : v - Math.sign(v) * .08; turn = -dz(S.ptr.x) * 2.0; climb = -dz(S.ptr.y) * 2.4 }
    const r = Math.hypot(B.p.x, B.p.z), R = rimR(B.p.x, B.p.z) + 30; if (r > R) { const e = wrap(Math.atan2(-B.p.x, -B.p.z) - B.yaw); turn += clamp(e, -1, 1) * 1.4 * Math.min(1, (r - R) / 10) } // far out over the edge it drifts home
    b.tr = (b.tr || 0) + (turn - (b.tr || 0)) * Math.min(1, dt * 3); b.cl = (b.cl || 0) + (climb - (b.cl || 0)) * Math.min(1, dt * 2.5); B.yaw += b.tr * dt; const sp = k.run ? 4.2 : 2.3;
    const g = Math.max(height(B.p.x, B.p.z), POND); B.p.x += Math.sin(B.yaw) * sp * dt; B.p.z += Math.cos(B.yaw) * sp * dt; B.p.y = clamp(B.p.y + b.cl * dt + Math.sin(S.t * 6.5) * .05 * dt * 6, g + .3, g + 24); B.pitch = -b.cl * .18;
    b.f.lerp(V(Math.sin(B.yaw), 0, Math.cos(B.yaw)), Math.min(1, dt * 2.2)).normalize();
    // back on the horse
    const dp = B.p.distanceTo(this.perch()); if (dp > 2) b.far = true; if (dp < .6 && b.far) this.unfly(true) },
  unfly(landed) { const b = this.bf; if (!b || b.s !== 'player') return; this.bfly = false; delete document.body.dataset.f; this.L.keys = {}; this.S.shot(this.home, 2.6); b.back = true; if (landed) { b.s = 'returning'; b.t = 0; b.from = this.bfo.p.clone(); b.d = .5 } else { b.s = 'returning'; b.t = 0; b.from = this.bfo.p.clone(); b.d = clamp(this.bfo.p.distanceTo(this.perch()) / 2.2, 2, 9) } },

  // ---------------------------------------------------------------- the leap off the edge
  async leap() {
    const { S, H, L, snd } = this; if (this.state !== 'on') return; this.state = 'leap'; document.body.dataset.s = 'vision'; this.say(''); this.hush(); const was = this.mode, tok = this.tok = {}; L.on = false; L.fly = true; L.mv = null; L.keys = {}; this.film = 'leap'; $('#c').style.cursor = ''; this.lastArch = S.t + 60;
    const y0 = H.p.y, yaw = H.yaw, fx = Math.sin(yaw), fz = Math.cos(yaw), sp0 = Math.max(H.sp, 7); let t = 0, fall = 0, vy = 1.9; const C = this.clouds, cu = C.u; H.play('run', .3, .95);
    // over the lip: a long, light arc out over the clouds
    this.tick = dt => { t += dt; if (L.fly !== 'still') { const sp = sp0 * Math.exp(-t * .22); H.p.x += fx * sp * dt; H.p.z += fz * sp * dt; H.p.y = y0; vy = Math.max(vy - 2.5 * dt, -3.2); H.lift += vy * dt; H.sp = sp } /* it never falls faster than a slow drift */ if (C.m.visible) { cu.uD.value += fall * dt; cu.uC.value.set(H.p.x, H.p.y + H.lift, H.p.z) } };
    snd.lift(.8, 6); await S.wait(.7); this.mute = true; H.air.set(-fx * 5, 1.5, -fz * 5); this.ring(.5); await S.wait(.9);
    // the island burns away to starlight, and the fall becomes a slow drift through cloud and stars
    S.tween(3.6, k => { U.uSpace.value = k; U.uNeb.value = k }); const diss = this.dissolve(3.2, true); C.m.visible = true; S.tween(3, k => { cu.uA.value = k; fall = 11 * k; H.air.set(-fx * 5 * (1 - k), 1.5 + 5 * k, -fz * 5 * (1 - k)) }); await S.wait(1.2); H.play('run', 1.6, .42); await diss;
    L.fly = 'still'; const hy = H.lift, c = V(), orbit = { p: V(), l: V(), f: 46, sway: .4 }, a0 = yaw + 2.2, t1 = S.t; S.shot(() => { const u = S.t - t1, a = a0 + u * .07, y = H.p.y + H.lift; c.set(H.p.x, y + 1.25, H.p.z); orbit.p.set(c.x + Math.sin(a) * 6.8, c.y + 1.4 + .4 * Math.sin(u * .3), c.z + Math.cos(a) * 6.8); orbit.l.copy(c).y -= .2; return orbit }, 4);
    await S.tween(9, k => { H.lift = hy - k * 4 + .25 * Math.sin(k * 6); H.yaw = yaw + k * .5 });
    // the meadow below, near where it all began
    const lx = -1.6 + rnd() * 3.2, lz = -6 + rnd() * 3, A = 64, ly = yaw + .5; S.tween(2.2, k => { cu.uA.value = 1 - .4 * k });
    H.p.set(lx, height(lx, lz), lz); H.lift = A; H.yaw = ly; L.place(); H.settleHair(S.t, S.wind, 20); U.uDis.value.x = lx; U.uDis.value.y = lz; const back = this.dissolve(6.5, false); S.tween(6, k => { U.uSpace.value = 1 - k; U.uNeb.value = 1 - k });
    const dn = { p: V(), l: V(), f: 50, sway: .3 }, gx = Math.sin(ly), gz = Math.cos(ly); S.shot(() => { const y = H.p.y + H.lift; dn.p.set(H.p.x - gx * 7.5 + gz * 2.5, y + 4.4, H.p.z - gz * 7.5 - gx * 2.5); const g = Math.max(height(dn.p.x, dn.p.z), POND) + .8; dn.p.y = Math.max(dn.p.y, g); dn.l.set(H.p.x + gx * 3, y - 2.2 * Math.min(1, H.lift / 12) + .9, H.p.z + gz * 3); return dn }, .01);
    let landed = false; await S.tween(15, k => { const u = 1 - Math.pow(1 - k, 2.4); H.lift = A * (1 - u); fall = 11 * (1 - u) * (1 - u); cu.uA.value = .6 * (1 - ss(.2, .6, k)); H.air.set(0, 6.5 * (1 - u), 0); if (!landed && H.lift < 9) { landed = true; H.play('trot', 1.4, .5) } }, x => x);
    // touching down, softly
    H.lift = 0; C.m.visible = false; cu.uA.value = 0; H.air.set(0, 0, 0); this.mute = false; H.play('walk', .8, .55); this.ring(.4); snd.breath(.45); S.shot(this.home, 3.5); await back; snd.lift(0, 6); await S.wait(1.4); H.play('idle', .9); await S.wait(1);
    L.fly = false; this.tick = null; this.film = null; H.sp = 0; L.gait = '?'; L.setGait('idle', .8); this.state = 'on'; document.body.dataset.s = 'on'; this.lastArch = S.t; if (was === 'lead') { this.mode = 'free'; this.lead(true) } else { const tk = this.tok = {}; S.wait(2.5).then(() => this.tok === tk && this.graze(tk)) }
  },
};
