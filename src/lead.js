// Leading the horse, and the camera that keeps it company.
import { V, height, rimR, pondE, POND, clamp, lerp, ss, rnd, T } from './stage.js';
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
export class Lead {
  constructor(S) { this.S = S; this.H = S.horse; this.on = false; this.mv = null; this.tok = {}; this.yaw = Math.PI; this.pitch = .02; this.dist = 6.6; this.want = 6.6; this.F = V(); this.rate = 0; this.hold = 0; this.ptr = null; this.keys = {}; this.run = false; this.gait = 'idle'; this.still = 0; this.P = V(); this.L = V(); this.shot = { p: this.P, l: this.L, f: 46, sway: .7 }; this.ray = new T.Raycaster(); this.tp = V(); this.avoid = 0; this.auto = true; }
  place() { const H = this.H; this.F.set(H.p.x, Math.max(H.p.y, POND), H.p.z) }
  // ---- walking to a point on its own (grazing, coming when called, being put back after a transformation)
  go(x, z, o = {}) { const v = o.v || 1.25, g = v > 6 ? 'run' : v > 2.2 ? 'trot' : 'walk'; return new Promise(r => { this.mv && this.mv.r(false); this.mv = { x, z, v, g, r, near: o.near || .4, turn: o.turn || 1.4, t: 0 }; this.H.play(g, o.fade || .55, .8); this.gait = g }) }
  halt(f = .8) { this.mv && this.mv.r(false); this.mv = null; this.setGait('idle', f) }
  setGait(g, f) { if (this.gait === g && this.H.clip.c === (g === 'rest' ? 'eating' : g)) return; this.gait = g; this.H.play(g === 'rest' ? 'eating' : g, f ?? (g === 'run' ? .5 : g === 'idle' ? .8 : .6), .8) }
  // the pointer, as a place on the ground. Above the skyline it means "that way, far".
  target() {
    const S = this.S, p = this.ptr; if (!p) return null; this.ray.setFromCamera({ x: p.x / S.w * 2 - 1, y: 1 - p.y / S.h * 2 }, S.cam); const o = this.ray.ray.origin, d = this.ray.ray.direction; let t = .5, hit = false; for (let i = 0; i < 60; i++) { const y = o.y + d.y * t, g = Math.max(height(o.x + d.x * t, o.z + d.z * t), POND); if (y < g) { hit = true; break } t += Math.max(.12, (y - g) * .55) + t * .012; if (t > 90) break }
    if (!hit) t = 90; const hl = Math.hypot(d.x, d.z) || 1; this.tp.set(o.x + (hit ? d.x * t : d.x / hl * 70), 0, o.z + (hit ? d.z * t : d.z / hl * 70)); this.tp.y = hit ? o.y + d.y * t : 3; this.sky = hit ? 0 : d.y; return this.tp
  }
  // gentle: near you it walks, toward the skyline it trots, up in the stars it gallops
  steer(dt) {
    const H = this.H, S = this.S; let hx = 0, hz = 0, v = 0; const k = this.keys, f = (k.up ? 1 : 0) - (k.down ? 1 : 0), s = (k.right ? 1 : 0) - (k.left ? 1 : 0);
    // keys: W walks away from the camera and S toward it, A and D turn the heading. A tap walks a few steps, holding on trots, Shift gallops
    const any = f || s, held = this.rest && this.rest.busy; if (any && !this.kAny) this.kh = H.yaw; if (f && f !== this.kf) { this.kh = f > 0 ? this.yaw : this.yaw + Math.PI; this.kt = 0 } if (!f && this.kf && this.kt < .45) this.kgo = 1.1; this.kf = f; this.kAny = any; if (f && !held) this.kt += dt; if (!held && this.kgo > 0) this.kgo -= dt;
    if (any || this.kgo > 0) { if (s) this.kh -= s * dt * (f ? 1.05 : 1.25) * (k.run ? .75 : 1); hx = Math.sin(this.kh); hz = Math.cos(this.kh); v = !f && !(this.kgo > 0) ? 1.0 : k.run ? 8 : this.kt > 1.2 ? 3.3 : 1.35; this.kd = true; this.moved = false } else if (this.kd && !this.moved) v = 0; else {
      const t = this.target(); if (t) { const dx = t.x - H.p.x, dz = t.z - H.p.z, d = Math.hypot(dx, dz); hx = dx / d; hz = dz / d; const was = this.gait; const far = this.sky > 0; if (far && this.sky > (was === 'run' ? .20 : .26)) v = 8; else if (d > (was === 'trot' || was === 'run' ? 11 : 14)) v = 3.4; else if (d > (was === 'idle' ? 2.5 : 1.5)) v = 1.35; else v = 0; this.close = d } }
    if (this.resting > 0) v = 0; this.hx = hx; this.hz = hz; this.vt = v
  }
  // keep clear of trunks, stones and the rim
  dodge(yaw, look) { const H = this.H, sx = Math.sin(yaw), cz = Math.cos(yaw); let b = 0, bd = look; for (const h of this.S.hits) { if (h.off) continue; const dx = h.x - H.p.x, dz = h.z - H.p.z; if (Math.abs(dx) > look + 2 || Math.abs(dz) > look + 2) continue; const al = dx * sx + dz * cz, si = dx * cz - dz * sx, w = h.r + .95; if (al > 0 && al < bd && Math.abs(si) < w) { bd = al; b = (si > 0 ? -1 : 1) * (1 - Math.abs(si) / w * .5) * (1 - al / look * .6) } } return b }
  // who is leading: the keys, or the mouse (last deliberate input wins; main.js decides when the mouse takes over)
  get ctl() { return this.kd && !this.moved ? 'keys' : 'mouse' }
  move(dt) {
    const H = this.H; H.sp = H.sp || 0;
    // lying down (rest.js): it stays put; asking it to move makes it get up first, and then it goes
    if (this.rest && this.rest.busy) { if (this.on) { this.steer(dt); if (this.vt > 0) this.rest.wake() } if (this.mv) this.rest.wake(); H.sp = 0; this.tr = 0; this.vt = 0; H.p.y = height(H.p.x, H.p.z); return } let want = H.yaw, tv = 0, turn = 1.5; const m = this.mv;
    if (m) { const dx = m.x - H.p.x, dz = m.z - H.p.z, d = Math.hypot(dx, dz); want = Math.atan2(dx, dz); const e = wrap(want - H.yaw); tv = m.v * Math.max(.3, Math.cos(e)) * clamp(d / (m.v * .55), .35, 1); turn = m.turn; m.t += dt; if (d < m.near || (d < m.near * 3 && Math.abs(e) > 1.4) || m.t > 40) { this.mv = null; this.setGait('idle'); m.r(true) } }
    else if (this.on) { this.steer(dt);
      // at the rim, pointing outward walks it along the edge; only pointing straight out makes it stand and look
      const r0 = Math.hypot(H.p.x, H.p.z) || 1, ox = H.p.x / r0, oz = H.p.z / r0, o = this.hx * ox + this.hz * oz; if (this.vt && o > 0 && r0 > rimR(H.p.x, H.p.z) - 5.6) { const s = this.hx * oz - this.hz * ox; if (Math.abs(s) < .26) this.vt = 0; else { const g = Math.sign(s), m = .10; this.hx = oz * g - ox * m; this.hz = -ox * g - oz * m; this.vt = Math.min(this.vt, 3.4) } }
      if (this.vt) { want = Math.atan2(this.hx, this.hz); const e = Math.abs(wrap(want - H.yaw)); tv = this.vt * Math.max(this.vt > 3 ? .42 : .35, Math.cos(e * .8)); const g = this.vt > 6 ? 'run' : this.vt > 2 ? 'trot' : 'walk'; const gg = g === 'run' && H.sp < 2.6 ? 'trot' : g; this.setGait(gg, this.ctl === 'keys' && this.gait === 'idle' ? .3 : undefined) } else if (this.gait !== 'idle') this.setGait('idle') }
    const kk = this.on && this.ctl === 'keys'; /* a key moves it off at once: it steps out within a few tenths of a second */ if (tv > .05) { const a = this.dodge(want, 2.8 + H.sp * 1.1); this.avoid += (a - this.avoid) * Math.min(1, dt * 5); want += this.avoid * 1.05 } else this.avoid *= Math.exp(-dt * 4);
    let e = wrap(want - H.yaw); const acc = tv > H.sp ? (tv > 5 ? 1.1 : kk && H.sp < 1.4 ? 3.4 : 1.6) : 2.2; H.sp += (tv - H.sp) * Math.min(1, dt * acc); if (tv > .05) { const k = clamp(e * 2.1, -turn, turn) * Math.min(1, H.sp / .7 + (kk ? .6 : .25)); this.tr = (this.tr || 0) + (k - (this.tr || 0)) * Math.min(1, dt * 4) } else this.tr = (this.tr || 0) * Math.exp(-dt * 5); H.yaw += (this.tr || 0) * dt;
    H.bank = (H.bank || 0) + (clamp(-(this.tr || 0) * H.sp * .022, -.11, .11) - (H.bank || 0)) * Math.min(1, dt * 3);
    const L = H.clip, nat = { walk: 1.72, trot: 3.5, run: 8.4 }[L.c]; if (nat && !this.drive) L.rate = clamp(H.sp / nat, .5, 1.3);
    let nx = H.p.x + Math.sin(H.yaw) * H.sp * dt, nz = H.p.z + Math.cos(H.yaw) * H.sp * dt;
    for (const h of this.S.hits) { if (h.off) continue; const dx = nx - h.x, dz = nz - h.z; if (Math.abs(dx) > 3 || Math.abs(dz) > 3) continue; const d = Math.hypot(dx, dz), w = h.r + .42; if (d < w && d > 1e-3) { nx = h.x + dx / d * w; nz = h.z + dz / d * w; H.sp *= 1 - dt * 2 } }
    const r = Math.hypot(nx, nz), R = rimR(nx, nz) - 3.6; this.rim = clamp((r - R + 9) / 9, 0, 1); if (r > R) { nx *= R / r; nz *= R / r; const out = Math.sin(H.yaw) * nx / R + Math.cos(H.yaw) * nz / R; if (out > .2) H.sp *= Math.exp(-dt * 5 * out); if (out > .5 && H.sp < .9 && this.gait !== 'idle' && this.on) { this.setGait('idle'); H.sp = 0 } }
    H.p.x = nx; H.p.z = nz; const wet = pondE(nx, nz) < 1.02; H.p.y = height(nx, nz); this.wet = wet; if (wet && H.sp > 2.6) H.sp += (2.4 - H.sp) * dt * 2;
    const c = L.c; if (c === 'trot' || c === 'walk' || c === 'run') { const q = .5, f = height(nx + Math.sin(H.yaw) * q, nz + Math.cos(H.yaw) * q) - height(nx - Math.sin(H.yaw) * q, nz - Math.cos(H.yaw) * q); H.pitch = (H.pitch || 0) + (-Math.atan2(f, 2 * q) * .7 - (H.pitch || 0)) * Math.min(1, dt * 3) } else H.pitch = (H.pitch || 0) * Math.exp(-dt * 1.5)
  }
  // ---- camera
  turn(dx, dy) { this.yaw -= dx; this.pitch = clamp(this.pitch + dy, -.30, .85); this.hold = 3.5 }
  zoom(k) { this.want = clamp(this.want * k, 2.6, 17) }
  camera(dt) {
    const H = this.H, S = this.S, sp = H.sp || 0, kc = this.kc = (this.kc || 0) + ((this.on && this.ctl === 'keys' && sp > .25 ? 1 : 0) - (this.kc || 0)) * Math.min(1, dt * 1.2), k = 1 - Math.exp(-dt * (3.2 + 2.3 * kc)); /* led by the keys: the camera keeps closer and steadier behind it */ this.F.x += (H.p.x - this.F.x) * k; this.F.z += (H.p.z - this.F.z) * k; this.F.y += (Math.max(H.p.y, POND - .5) + H.lift - (this.low || 0) - this.F.y) * (1 - Math.exp(-dt * 2.2)); this.hold -= dt;
    let r = 0; if (this.on && this.auto && this.hold < 0 && sp > .25 && !this.keys.down) { const e = wrap(H.yaw - this.yaw); r = Math.sin(e) * (Math.abs(e) > 2.6 ? .25 : 1) * Math.min(1, sp / 1.6) * (.95 + 1.0 * this.kc) } /* keys: the camera swings round with a turn sooner, so the horse stays near the middle */ else if (!this.on && this.auto && this.hold < -6) r = .018; this.rate += (r - this.rate) * Math.min(1, dt * (1.6 + 2.2 * this.kc)); this.yaw += this.rate * dt;
    this.dist += (this.want * (1 - .22 * kc) + (sp > 5 ? 1.6 : sp > 2.4 ? .6 : 0) * (1 - .5 * kc) - this.dist) * (1 - Math.exp(-dt * 1.6));
    const d = this.dist, sx = Math.sin(this.yaw), cz = Math.cos(this.yaw), el = this.pitch; const so = S.cam.aspect < 1 ? .06 : this.on ? .30 - .24 * kc : .12; this.side = (this.side ?? so) + (so - (this.side ?? so)) * Math.min(1, dt * .7); const ox = -cz * this.side * d, oz = sx * this.side * d; /* stand a little to one side, so you walk beside it and not behind it */ const x = this.F.x - sx * d * Math.cos(el) + ox, z = this.F.z - cz * d * Math.cos(el) + oz; let y = this.F.y + 1.42 + Math.sin(el) * d + d * .018; const g = Math.max(height(x, z), POND - .1) + .62 + (d > 5 ? .15 : 0); let block = 0; for (const h of S.hits) { if (h.off || h.r < .9) continue; const dx = h.x - x, dz = h.z - z; if (dx * dx + dz * dz > (d + 3) * (d + 3)) continue; const al = dx * sx + dz * cz, si = dx * cz - dz * sx - this.side * d * Math.max(0, al / d) * -1; if (al > -1.2 && al < d - .6) { const w = h.r + .35 - Math.abs(si); if (w > 0) { block = Math.max(block, Math.min(1.5, h.r * .9) * Math.min(1, w * 2)); if (this.hold < 0 && this.auto) this.yaw += (si > 0 ? 1 : -1) * dt * .55 * Math.min(1, w * 1.5) } } } /* nothing large may stand between you and the horse */ this.lift = (this.lift ?? 0); const need = Math.max(0, g - y, block); this.lift += (need - this.lift) * (1 - Math.exp(-dt * (need > this.lift ? 7 : 1.6))); y += this.lift; if (y < g - .25) y = g - .25;
    this.P.set(x, y, z); const up = 1.30 + d * .105 - Math.max(0, el) * d * .22 - Math.min(0, el) * d * 1.1; this.L.set(this.F.x + sx * 2 + ox, this.F.y + up, this.F.z + cz * 2 + oz); this.shot.f = 47 + clamp(sp - 4, 0, 5) * 1.0; return this.shot
  }
}
export { wrap };
