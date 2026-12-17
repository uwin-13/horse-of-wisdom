// The horse lies down. After about half a minute with nothing asked of it, it sniffs the ground, kneels on its
// front legs, lets the quarters down and settles on its chest with the legs tucked; it breathes, flicks an ear,
// looks round now and then and slowly lets the head droop. Any movement asked of it, or Wisdom, and it gets up,
// front legs first. The lying and rising poses are the CC0 Mesh2Motion horse clips "sleep" and "lay_to_idle";
// the lying down itself is authored here on the same bones, from the standing and lying poses with a little inverse kinematics.
import { V, height, clamp, lerp, ss, rnd, T } from './stage.js';
const AFTER = 30, DOWN = 5.4, RISE_AT = .25, RISE_RATE = 1.12, SNIFF = 1.9;
const e3 = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x) }, win = (a, b, t) => e3((t - a) / (b - a));

// ---- poses: one quaternion per bone and the hips position, sampled from a clip
function sample(H, c, ph) { const C = H.clips[c], n = H.bones.length, f = clamp(ph, 0, 1) * (C.n - 1), a = Math.min(C.n - 2, Math.floor(f)), k = f - a, q = [];
  for (let i = 0; i < n; i++) { const o = (a * n + i) * 4, A = new T.Quaternion(C.Q[o], C.Q[o + 1], C.Q[o + 2], C.Q[o + 3]).normalize(), B = new T.Quaternion(C.Q[o + n * 4], C.Q[o + n * 4 + 1], C.Q[o + n * 4 + 2], C.Q[o + n * 4 + 3]).normalize(); q.push(A.slerp(B, k)) }
  return { q, p: V(lerp(C.pos[a * 3], C.pos[a * 3 + 3], k), lerp(C.pos[a * 3 + 1], C.pos[a * 3 + 4], k), lerp(C.pos[a * 3 + 2], C.pos[a * 3 + 5], k)) } }

// ---- the authored lying down, baked once at load into an ordinary clip (30 frames a second)
function bake(H) {
  const B = H.B, bs = H.bones, n = bs.length, g = H.group, SC = g.scale.x, hips = B.hips, X = V(1, 0, 0);
  const keep = { p: g.position.clone(), r: g.rotation.clone(), q: bs.map(b => b.quaternion.clone()), h: bs[hips].position.clone() };
  g.position.set(0, 0, 0); g.rotation.set(0, 0, 0);
  const upd = () => g.updateMatrixWorld(true), mp = (i, v = V()) => v.setFromMatrixPosition(bs[i].matrixWorld).divideScalar(SC);
  const set = P => { for (let i = 0; i < n; i++) bs[i].quaternion.copy(P.q[i]); bs[hips].position.copy(P.p); upd() }, read = () => ({ q: bs.map(b => b.quaternion.clone()), p: bs[hips].position.clone() });
  const kind = bs.map(b => /^(spine_4|spine_5|spine_6|head|ear|nose|mouth|front_scapula|ribcage_front)/.test(b.name) ? 'neck' : /^front_leg|^front_humerus|^front_scapula/.test(b.name) ? (b.name.endsWith('_l') ? 'fl' : 'fr') : /^back_leg/.test(b.name) ? (b.name.endsWith('_l') ? 'bl' : 'br') : /^tail/.test(b.name) ? 'tail' : 'trunk');
  const mix = (P, Q, w) => ({ q: P.q.map((x, i) => x.clone().slerp(Q.q[i], typeof w === 'function' ? w(kind[i], i) : w)), p: P.p.clone().lerp(Q.p, typeof w === 'function' ? w('trunk', hips) : w) });
  const part = (P, Q, kinds) => ({ q: P.q.map((x, i) => kinds.includes(kind[i]) ? Q.q[i].clone() : x.clone()), p: P.p.clone() });
  // hips: move in model space (the root bone turns the rig's z-up into y-up)
  const rootInv = new T.Matrix4(); bs[0].updateMatrix(); rootInv.copy(bs[0].matrix).invert(); const root = bs[0].matrix.clone();
  const hipsBy = (dx, dy, dz) => { const v = bs[hips].position.clone().applyMatrix4(root); v.x += dx; v.y += dy; v.z += dz; bs[hips].position.copy(v.applyMatrix4(rootInv)); upd() };
  // two bones bend so the end joint reaches t; the bend keeps the plane and sense it had
  const ik2 = (a, b, e, t, pole) => { const A = mp(a), Bp = mp(b), E = mp(e), l1 = A.distanceTo(Bp), l2 = Bp.distanceTo(E), d = clamp(A.distanceTo(t), Math.abs(l1 - l2) + 1e-3, l1 + l2 - 1e-3);
    const u = A.clone().sub(Bp).normalize(), v = E.clone().sub(Bp).normalize(), cur = Math.acos(clamp(u.dot(v), -1, 1)), want = Math.acos(clamp((l1 * l1 + l2 * l2 - d * d) / (2 * l1 * l2), -1, 1)); const ax = V().crossVectors(u, v); if (ax.lengthSq() < 1e-10) ax.set(1, 0, 0); H.rotM(b, ax.normalize(), want - cur); upd(); aim(a, e, t);
    if (pole) { const A2 = mp(a), d = t.clone().sub(A2).normalize(), m = mp(b).sub(A2), q = pole.clone().sub(A2); m.addScaledVector(d, -m.dot(d)); q.addScaledVector(d, -q.dot(d)); if (m.lengthSq() > 1e-8 && q.lengthSq() > 1e-8) { m.normalize(); q.normalize(); const an = Math.atan2(V().crossVectors(m, q).dot(d), m.dot(q)); H.rotM(a, d, an); upd() } } };
  const aim = (a, e, t) => { const A = mp(a), E = mp(e).sub(A), D = t.clone().sub(A); if (E.lengthSq() < 1e-10 || D.lengthSq() < 1e-10) return; E.normalize(); D.normalize(); const ax = V().crossVectors(E, D), s = ax.length(); if (s < 1e-7) return; H.rotM(a, ax.divideScalar(s), Math.atan2(s, E.dot(D))); upd() };
  // turn bone a about its joint so that joint e comes up to height y, keeping its distance and heading
  const raise = (a, e, y) => { const A = mp(a), E = mp(e); if (E.y >= y) return; const l = A.distanceTo(E), dy = clamp(y - A.y, -l, l), h = Math.sqrt(Math.max(0, l * l - dy * dy)), hx = E.x - A.x, hz = E.z - A.z, hl = Math.hypot(hx, hz) || 1; aim(a, e, V(A.x + hx / hl * h, A.y + dy, A.z + hz / hl * h)) };
  const blendBones = (P, ids, w) => { if (w >= 1) return; for (const i of ids) bs[i].quaternion.copy(P.q[i].clone().slerp(bs[i].quaternion, w)); upd() };
  const leg = s => ({ sc: B['front_scapula_' + s], hu: B['front_humerus_' + s], up: B['front_leg_upper_' + s], lo: B['front_leg_lower_' + s], an: B['front_leg_ankle_' + s], fo: B['front_leg_foot_' + s], lf: B['front_leg_leaf_' + s] });
  const hind = s => ({ pe: B['back_leg_pelvis_' + s], up: B['back_leg_upper_' + s], lo: B['back_leg_lower_' + s], an: B['back_leg_ankle_' + s], fo: B['back_leg_foot_' + s], to: B['back_leg_toe_' + s], lf: B['back_leg_leaf_' + s] });
  // the skinned body's lowest point above the model's ground (every 2nd vertex), and the bone that carries it
  const sv = V(), skinLow = () => { const pos = H.pos, w = H.wt, j = H.sj, nv = pos.length / 3, M = bs.map((b, i) => new T.Matrix4().multiplyMatrices(b.matrixWorld, H.ibm[i])); let lo = 9, who = 0; for (let i = 0; i < nv; i += 2) { let y = 0, bw = 0, bj = 0; for (let k = 0; k < 4; k++) { const ww = w[i * 4 + k]; if (!ww) continue; sv.set(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]).applyMatrix4(M[j[i * 4 + k]]); y += sv.y * ww; if (ww > bw) { bw = ww; bj = j[i * 4 + k] } } y /= SC; if (y < lo) { lo = y; who = bj } } return [lo, bs[who].name] };
  H.skinLow = skinLow;
  const F = { l: leg('l'), r: leg('r') }, R = { l: hind('l'), r: hind('r') };
  // the poses it passes through
  const I = sample(H, 'idle', 0), Sl = sample(H, 'sleep', 0), G = sample(H, 'getup', RISE_AT);
  // the head carried at a given height: the neck bends at its root, its middle and the poll
  const bend = a => { const a4 = a * .32; H.rotM(B.spine_4, X, a4); for (const k of ['front_scapula_l', 'front_scapula_r', 'ribcage_front']) H.rotM(B[k], X, -a4); H.rotM(B.spine_5, X, a * .30); H.rotM(B.spine_6, X, a * .22); H.rotM(B.head, X, a * .16); upd() }; // the neck's root is spine_4, which also carries the shoulders: they are held still
  const headTo = (P, y) => { // the least bend (up or down) that brings the mouth to height y, or as near as the neck allows
    let best = 0, bd = 9; for (let a = -1.2; a <= 2.4; a += .05) { set(P); bend(a); const m = mp(B.mouth_tip).y, d = Math.abs(m - y) + Math.abs(a) * .02; if (d < bd) { bd = d; best = a } } set(P); bend(best); return read() };
  const lowNeck = headTo(I, .92); // head down as far as the neck alone takes it; the nose reaches the grass as the knees bend
  set(I); const plant = { l: mp(R.l.lf), r: mp(R.r.lf) }, hockOff = { l: mp(R.l.an).sub(plant.l), r: mp(R.r.an).sub(plant.r) };
  // kneeling: front legs folded at the knee, knees on the grass under the shoulders, cannons back along the ground, hind feet where they stood
  const kneelFrom = part(part(lowNeck, Sl, ['fl', 'fr']), mix(lowNeck, I, .4), ['neck']);
  const kneel = () => { set(kneelFrom); hipsBy(0, -.13, .02); H.rotM(hips, X, .30); upd();
    for (const s of ['l', 'r']) { const f = F[s], sh = mp(f.hu), kn = V(s === 'l' ? .16 : -.16, .085, sh.z + .03); ik2(f.hu, f.up, f.lo, kn, sh.clone().add(V(0, -.2, -.6))); const fe = V(kn.x, .07, kn.z - .27); aim(f.lo, f.an, fe); aim(f.an, f.lf, V(fe.x, .13, fe.z - .17)) }
    for (const s of ['l', 'r']) { const h = R[s]; ik2(h.up, h.lo, h.an, plant[s].clone().add(hockOff[s]), mp(h.up).add(V(0, -.3, .7))); aim(h.an, h.lf, plant[s]) } return read() };
  const K2 = headTo(kneel(), .16);
  // lying: the clip, with the head carried (it droops later while it rests; the tail is kept off the ground at run time)
  const SlH = headTo(Sl, .50);
  // ---- the timeline
  const fps = 30, N = Math.round(DOWN * fps) + 1, Q = new Int16Array(N * n * 4), pos = [];
  for (let f = 0; f < N; f++) { const t = f / (N - 1) * DOWN;
    // 0-1.9 s: lower the head and sniff the grass
    let P = mix(I, lowNeck, (k) => k === 'neck' ? win(0, 1.3, t) : 0);
    // 1.9-3.3 s: fold the front legs, left a beat before right, and go down onto the knees
    const wk = (k) => k === 'fl' ? win(1.9, 3.0, t) : k === 'fr' ? win(2.1, 3.2, t) : k === 'neck' ? win(2.0, 3.3, t) : k === 'bl' || k === 'br' ? win(2.0, 3.3, t) : win(2.0, 3.3, t);
    P = mix(P, K2, wk);
    // 3.3-4.6 s: the quarters come down and it settles onto its chest, leaning a little onto the near side
    const wl = (k) => k === 'neck' ? win(3.3, 4.7, t) : k === 'bl' || k === 'br' ? win(3.2, 4.5, t) : k === 'tail' ? win(3.0, 4.4, t) : k === 'fl' || k === 'fr' ? win(3.5, 4.8, t) : win(3.3, 4.7, t);
    P = mix(P, Sl, wl);
    // 4.4-5.4 s: lift the head and look about
    P = mix(P, SlH, (k) => k === 'neck' ? win(4.3, 5.4, t) : 0);
    set(P);
    // sniffing: small dips of the nose
    if (t > 1.0 && t < 2.6) { const s = Math.sin((t - 1.0) * 9) * ss(1.0, 1.4, t) * ss(2.6, 2.2, t); H.rotM(B.head, X, s * .06); H.rotM(B.spine_6, X, s * .03); upd() }
    if (mp(B.mouth_tip).y < .06) set(headTo(read(), .06));
    // hind feet stay where they stood until the quarters drop
    const hw = 1 - win(3.2, 3.9, t); if (hw > 0 && t > 1.9) for (const s of ['l', 'r']) { const h = R[s], ids = [h.up, h.lo, h.an], P0 = read(); ik2(h.up, h.lo, h.an, plant[s].clone().add(hockOff[s]), mp(h.up).add(V(0, -.3, .7))); aim(h.an, h.lf, plant[s]); blendBones(P0, ids, hw) }
    // the knees and fetlocks never go through the ground
    for (const s of ['l', 'r']) { const f = F[s];
      const kn = mp(f.lo); if (kn.y < .08) { ik2(f.hu, f.up, f.lo, V(kn.x, .08, kn.z), mp(f.hu).add(V(0, -.2, -.6))) } raise(f.lo, f.an, .07) }
    // folded legs keep their hooves on top of the grass, not in it
    for (const s of ['l', 'r']) { if (t > 2.2) raise(F[s].an, F[s].lf, .08); const hm = t > 3.4 ? .08 : t > 2.8 ? .012 : -1; raise(R[s].an, R[s].lf, hm) }
    lift(); const p = bs[hips].position; pos.push(+p.x.toFixed(4), +p.y.toFixed(4), +p.z.toFixed(4)); for (let i = 0; i < n; i++) { const q = bs[i].quaternion, o = (f * n + i) * 4; Q[o] = q.x * 32767; Q[o + 1] = q.y * 32767; Q[o + 2] = q.z * 32767; Q[o + 3] = q.w * 32767 } }
  // nothing below the grass: if any joint dips under, the whole body comes up by that much
  function lift() { let lo = 0; for (let i = 0; i < n; i++) { if (kind[i] === 'tail' || kind[i] === 'neck') continue; const y = mp(i).y; if (y < lo) lo = y } const sk = skinLow(); if (lo < -.004) hipsBy(0, -lo - .004, 0); if (sk[0] < -.03) hipsBy(0, -sk[0] - .03, 0) }
  H.clips.liedown = { d: DOWN, n: N, pos, Q };
  // getting up: from the lying pose into the clip's own rise (front legs out first, then the push from behind), joined without going through the ground
  { const gd = H.clips.getup.d, RT = (1 - RISE_AT) * gd / RISE_RATE, M = Math.round(RT * fps) + 1, Qr = new Int16Array(M * n * 4), pr = [];
    for (let f = 0; f < M; f++) { const t = f / (M - 1) * RT, Gt = sample(H, 'getup', RISE_AT + t * RISE_RATE / gd); set(mix(mix(SlH, Gt, win(0, .55, t)), I, k => k === 'neck' ? .5 * win(.2, .6, t) : 0)); // the clip throws the head up hard as it rises: half of that is calmer
      for (const s of ['l', 'r']) { const f2 = F[s], kn = mp(f2.lo); if (kn.y < .08) ik2(f2.hu, f2.up, f2.lo, V(kn.x, .08, kn.z), mp(f2.hu).add(V(0, -.2, -.6))); raise(f2.lo, f2.an, .05); raise(f2.an, f2.lf, 0); raise(R[s].an, R[s].lf, 0) }
      lift(); const p = bs[hips].position; pr.push(+p.x.toFixed(4), +p.y.toFixed(4), +p.z.toFixed(4)); for (let i = 0; i < n; i++) { const q = bs[i].quaternion, o = (f * n + i) * 4; Qr[o] = q.x * 32767; Qr[o + 1] = q.y * 32767; Qr[o + 2] = q.z * 32767; Qr[o + 3] = q.w * 32767 } }
    H.clips.rise = { d: RT, n: M, pos: pr, Q: Qr } }
  set(SlH); const lp = bs[hips].position; const Ql = new Int16Array(2 * n * 4); for (let f = 0; f < 2; f++) for (let i = 0; i < n; i++) { const q = bs[i].quaternion, o = (f * n + i) * 4; Ql[o] = q.x * 32767; Ql[o + 1] = q.y * 32767; Ql[o + 2] = q.z * 32767; Ql[o + 3] = q.w * 32767 }
  H.clips.lying = { d: 4, n: 2, pos: [lp.x, lp.y, lp.z, lp.x, lp.y, lp.z], Q: Ql };
  bs.forEach((b, i) => b.quaternion.copy(keep.q[i])); bs[hips].position.copy(keep.h); g.position.copy(keep.p); g.rotation.copy(keep.r); upd();
}

export class Rest {
  constructor(S, H, L, app) {
    this.S = S; this.H = H; this.L = L; this.app = app; this.state = 'up'; this.quiet = 0; this.after = AFTER; this.t = 0; this.k = 0; this.lie = 0; this.droop = 0; this.waiters = []; this.ear = { t: 3, s: 1, k: 0 }; this.glance = 14; this.sniffT = 0;
    const t0 = performance.now(); bake(H); this.bakeMs = performance.now() - t0; L.rest = this; H.post = (dt, t) => this.post(dt, t);
    const play = this.play = H.play.bind(H); H.play = (c, f, r, ph) => { if (this.busy) { this.want = [c, f, r, ph]; return } play(c, f, r, ph) };
    // anything the player does counts; looking around keeps the horse awake but does not wake it
    const poke = () => { this.quiet = 0 }; let lx = -1, ly = -1;
    for (const ev of ['pointerdown', 'keydown', 'wheel', 'touchstart']) addEventListener(ev, poke, { capture: true, passive: true });
    addEventListener('pointermove', e => { if (Math.abs(e.clientX - lx) + Math.abs(e.clientY - ly) > 2) poke(); lx = e.clientX; ly = e.clientY }, { capture: true, passive: true });
    if (window.__DEV) window.BC = this.hooks();
  }
  get busy() { return this.state !== 'up' }
  // the graze stays put when the half minute is nearly up
  soon() { return this.quiet > this.after - 12 }
  update(dt) {
    const app = this.app, L = this.L, H = this.H, on = app.state === 'on' && !app.film;
    if (!on || app.mode === 'lead' && L.vt > 0 || Object.values(L.keys).some(Boolean)) this.quiet = 0; else this.quiet += dt;
    if (this.state === 'up' && on && this.quiet > this.after && H.sp < .3 && !L.mv && !H.gest.length && !(L.kgo > 0)) this.down();
    if (this.state === 'down') { this.t += dt; if (this.t >= DOWN) { this.state = 'lying'; this.t = 0; this.play('lying', .25) } }
    else if (this.state === 'lying') this.t += dt;
    else if (this.state === 'rise') { this.t += dt; const c = H.clip; if (this.early ? this.t > .8 : this.rev ? c.ph < .002 : c.c === 'rise' && c.ph > .995 || this.t > 3) this.stood() }
    // how far down it is: grass, camera and hair follow this
    const lie = this.state === 'down' ? ss(1.9, 4.6, this.t) : this.state === 'lying' ? 1 : this.state === 'rise' ? (this.early ? 0 : this.rev ? ss(1.9, 4.6, H.clip.ph * DOWN) : 1 - ss(.35, 1.5, this.t)) : 0; this.lie = lie; H.lie = lie; L.low = lie * .5;
    // the body follows the slope of the ground while it lies on it
    if (lie > 0) { const p = H.p, sx = Math.sin(H.yaw), cz = Math.cos(H.yaw), q = .7, fw = height(p.x + sx * q, p.z + cz * q) - height(p.x - sx * q, p.z - cz * q), sd = height(p.x + cz * q * .7, p.z - sx * q * .7) - height(p.x - cz * q * .7, p.z + sx * q * .7); H.pitch = lerp(H.pitch || 0, -Math.atan2(fw, 2 * q), lie); H.bank = lerp(H.bank || 0, Math.atan2(sd, 1.4 * q), lie) }
    // where the ground is, for the hair
    const p = H.p, gq = .5; H.gp = [p.y, (height(p.x + gq, p.z) - height(p.x - gq, p.z)) / (2 * gq), (height(p.x, p.z + gq) - height(p.x, p.z - gq)) / (2 * gq)];
  }
  down(instant) {
    const app = this.app, L = this.L, H = this.H; if (this.state !== 'up') return; if (L.mv) { L.mv.r(false); L.mv = null } H.sp = 0;
    if (app.mode !== 'lead') app.tok = {}; H.look = null; const w0 = H.lookW; this.S.tween(1.2, k => { if (this.busy) H.lookW = w0 * (1 - k) });
    this.state = instant ? 'lying' : 'down'; this.t = 0; this.droop = 0; this.want = null; this.glance = 12 + rnd() * 8;
    if (instant) { H.layers = [{ c: 'lying', ph: 0, w: 1, rate: 1 }]; H.lookW = 0 } else H.layers.push({ c: 'liedown', ph: 0, w: 0, rate: 1, fade: .6, once: true });
    if (H.layers.length > 4) H.layers.shift();
  }
  // asked to move, or Wisdom: get up, front legs first
  wake() {
    const H = this.H, was = this.state, top = H.clip; if (was === 'up' || was === 'rise') return; this.early = was === 'down' && this.t < SNIFF; this.rev = was === 'down' && !this.early && this.t < 3.4 && top.c === 'liedown'; this.state = 'rise'; this.t = 0; H.off.lids = 0;
    // still on its feet behind: it simply stands back up the way it went down. Otherwise the rise, front legs first
    if (this.early) this.play('idle', .7); else if (this.rev) top.rate = -1.7; else H.layers.push({ c: 'rise', ph: 0, w: 0, rate: 1, fade: was === 'lying' ? .12 : .4, once: true }); if (H.layers.length > 4) H.layers.shift();
  }
  stood() { const app = this.app, H = this.H; this.state = 'up'; this.quiet = 0; this.t = 0; H.off.lids = 0; const w = this.want || ['idle', .6]; this.want = null; this.play(...w); this.waiters.splice(0).forEach(r => r());
    if (app.mode === 'free' && app.state === 'on') { const tok = app.tok = {}; this.S.wait(1.5).then(() => app.tok === tok && app.graze(tok)) } }
  up() { if (this.state === 'up') return Promise.resolve(); this.wake(); return new Promise(r => this.waiters.push(r)) }
  // put it on its feet at once (tests, teleports)
  stand() { if (this.state === 'up') return; this.state = 'up'; this.t = 0; this.lie = this.H.lie = 0; this.L.low = 0; this.H.off.lids = 0; const w = this.want || ['idle', .01]; this.want = null; this.H.layers = [{ c: 'idle', ph: 0, w: 1, rate: 1 }]; this.play(...w); this.waiters.splice(0).forEach(r => r()) }
  // ---- while it lies: breath, ears, a look round now and then, the head slowly lower
  post(dt, t) {
    const H = this.H, B = H.B, X = this._X || (this._X = V(1, 0, 0)), Y = this._Y || (this._Y = V(0, 1, 0)), k = this.state === 'lying' ? 1 : this.state === 'down' ? ss(4.4, 5.4, this.t) : this.state === 'rise' && !this.early && !this.rev ? 1 - ss(0, .35, this.t) : 0; this.k = k;
    if (k <= 0) return;
    // slow breathing: the barrel rises and falls about every five seconds
    const br = Math.sin(t * 1.25) * .5 + .5; H.rotM(B.ribcage_middle, X, -(br - .5) * .05 * k); H.rotM(B.spine_3, X, -(br - .5) * .012 * k);
    // the head droops over a minute or so, with the eyes half closing; a look round lifts it again
    if (this.state === 'lying') this.droop = Math.min(1, this.droop + dt / 70); const gl = this.gw || 0, d = this.droop * (1 - gl * .8) * k;
    H.rotM(B.spine_5, X, d * .16); H.rotM(B.spine_6, X, d * .14); H.rotM(B.head, X, d * .22 + Math.sin(t * .37) * .02 * k); H.off.lids = this.state === 'lying' ? d * .62 : 0;
    // ear flicks
    const E = this.ear; E.t -= dt; if (E.t < 0 && E.k <= 0) { E.k = 1; E.s = rnd() < .5 ? 1 : -1; E.b = rnd() < .3 } if (E.k > 0) { E.k -= dt / .45; const f = Math.sin((1 - Math.max(E.k, 0)) * Math.PI) * k; for (const s of E.b ? [1, -1] : [E.s]) H.rotM(B[s > 0 ? 'ear_1_l' : 'ear_1_r'], Y, f * .55 * s); if (E.k <= 0) E.t = 2.5 + rnd() * 6 }
    // now and then a look round
    if (this.state === 'lying') { this.glance -= dt; if (this.glance < 0 && !this.gt) { this.gt = 4 + rnd() * 2; const a = H.yaw + (rnd() < .5 ? 1 : -1) * (.6 + rnd() * .7); this.gl = V(H.p.x + Math.sin(a) * 12, H.p.y + 1 + rnd() * 2, H.p.z + Math.cos(a) * 12) } }
    if (this.gt > 0) { this.gt -= dt; const a = ss(0, 1, 4 - Math.abs(this.gt - 2) * 2); this.gw = a; if (this.app.mode !== 'lead') { H.look = this.gl; H.lookW = a * .75 } if (this.gt <= 0) { this.gt = 0; this.gw = 0; this.glance = 14 + rnd() * 14; if (this.app.mode !== 'lead') H.lookW = 0 } }
    // the tail lies on the grass, not through it
    H.group.updateMatrixWorld(true); const tb = H.bones[B.tail_3], gy = H.p.y + .04; const ty = tb.matrixWorld.elements[13]; if (ty < gy) { H.rotM(B.tail_1, X, clamp((ty - gy) * 1.6, -.6, 0)) }
  }
  // ---- test hooks (dev mode only, see docs/v3/hooks-BC.md)
  hooks() {
    const H = this.H, L = this.L, S = this.S, v = V();
    return {
      lie: instant => { this.quiet = 0; this.stand(); this.down(!!instant); return this.state }, getUp: () => this.up(), stand: () => this.stand(), wake: () => this.wake(),
      idle: sec => { this.quiet = sec; return this.quiet }, after: sec => { if (sec !== undefined) this.after = sec; return this.after },
      state: () => ({ state: this.state, t: +this.t.toFixed(2), quiet: +this.quiet.toFixed(1), after: this.after, lie: +this.lie.toFixed(2), droop: +this.droop.toFixed(2), clip: H.clip.c, ph: +H.clip.ph.toFixed(3), layers: H.layers.map(l => l.c).join('>'), gait: L.gait, mode: this.app.mode, sp: +(H.sp || 0).toFixed(2), x: +H.p.x.toFixed(2), z: +H.p.z.toFixed(2), yaw: +H.yaw.toFixed(2) }),
      input: () => L.ctl, keys: () => ({ ...L.keys, kh: L.kh, kt: L.kt, kgo: L.kgo, vt: L.vt }),
      times: { down: DOWN, rise: Rest.RISE }, scrub: (which, t) => this.scrub(which, t),
      // a fixed camera beside ('side') or in front of ('front') the horse, or back to the usual camera (no argument)
      cam: (view, d = 6, h = 1.0) => { if (!view) { S.shot(this.app.home, 0); return } const sx = Math.sin(H.yaw), cz = Math.cos(H.yaw); const p0 = H.p.clone(), dir = view === 'front' ? [sx, cz] : view === 'back' ? [-sx, -cz] : view === 'left' ? [cz, -sx] : [-cz, sx]; S.shot(() => ({ p: V(p0.x + dir[0] * d, p0.y + h, p0.z + dir[1] * d), l: V(p0.x - (view === 'front' ? 0 : sx * .15), p0.y + .8, p0.z), f: 40, sway: 0 }), 0) },
      // lowest point of the skinned body above the ground (metres; negative = through the ground), and how many vertices are under
      ground: () => { H.group.updateMatrixWorld(true); const pos = H.pos, w = H.wt, j = H.sj, sm = H.sm, n = pos.length / 3; let lo = 9, under = 0; for (let i = 0; i < n; i++) { let x = 0, y = 0, z = 0; for (let k = 0; k < 4; k++) { const ww = w[i * 4 + k]; if (!ww) continue; v.set(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]).applyMatrix4(sm[j[i * 4 + k]]); x += v.x * ww; y += v.y * ww; z += v.z * ww } const g = y - height(x, z); if (g < lo) lo = g; if (g < -.01) under++ } return { lowest: +lo.toFixed(3), under } },
    };
  }
  // ---- for tests and frame captures: the pose at time t of the lying down ('down') or getting up ('up')
  scrub(which, t) { const H = this.H; if (which === 'down') { this.state = 'down'; this.t = t; H.layers = [{ c: 'liedown', ph: clamp(t / DOWN, 0, .9999), w: 1, rate: 0, once: true }] } else { this.state = 'rise'; this.early = false; this.t = t; H.layers = [{ c: 'rise', ph: clamp(t / H.clips.rise.d, 0, .9999), w: 1, rate: 0, once: true }] } }
  static get DOWN() { return DOWN } static get RISE() { return (1 - RISE_AT) * 2.6667 / RISE_RATE } // about 1.8 s
}
