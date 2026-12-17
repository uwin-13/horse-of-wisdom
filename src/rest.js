// The horse lies down. After about half a minute with nothing asked of it, it sniffs the ground, kneels on its
// front legs, lets the quarters down and settles on its chest with the legs tucked; it breathes, flicks an ear,
// looks round now and then and slowly lets the head droop. Any movement asked of it, or Wisdom, and it gets up,
// front legs first. All of it is authored here on the existing bones as key poses solved with a little inverse
// kinematics (no CC0 lying-down clip fits this skeleton); the sniff is the horse's own graze pose.
import { V, height, clamp, lerp, ss, rnd, T } from './stage.js';
const FH = .2; // round 8: the quarters step round further before lying down (was 0.10 rad)
// round 9: the sniff, paw and step round before lying down are 0.72 as long (the fold itself keeps its 2.7 s): W maps the old clock
const W = t => t <= 3.1 ? t * .72 : 2.232 + (t - 3.1);
const FWD = .16; // round 9: getting up carries the horse this far forward (model units)
const AFTER = 30, DOWN = W(5.8), RISE = 2.6, SNIFF = W(2.0), REV = W(4.2), EAT = W(1.1);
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
  // hips: move in model space (the root bone turns the rig's z-up into y-up)
  const rootInv = new T.Matrix4(); bs[0].updateMatrix(); rootInv.copy(bs[0].matrix).invert(); const root = bs[0].matrix.clone();
  const hipsBy = (dx, dy, dz) => { const v = bs[hips].position.clone().applyMatrix4(root); v.x += dx; v.y += dy; v.z += dz; bs[hips].position.copy(v.applyMatrix4(rootInv)); upd() };
  // two bones bend so the end joint reaches t; the bend keeps the plane and sense it had
  const ik2 = (a, b, e, t, pole) => { const A = mp(a), Bp = mp(b), E = mp(e), l1 = A.distanceTo(Bp), l2 = Bp.distanceTo(E), d = clamp(A.distanceTo(t), Math.abs(l1 - l2) + 1e-3, l1 + l2 - 1e-3);
    const u = A.clone().sub(Bp).normalize(), v = E.clone().sub(Bp).normalize(), cur = Math.acos(clamp(u.dot(v), -1, 1)), want = Math.acos(clamp((l1 * l1 + l2 * l2 - d * d) / (2 * l1 * l2), -1, 1)); const ax = V().crossVectors(u, v); if (ax.lengthSq() < 1e-10) ax.set(1, 0, 0); H.rotM(b, ax.normalize(), want - cur); upd(); aim(a, e, t);
    if (pole) { const A2 = mp(a), d = t.clone().sub(A2).normalize(), m = mp(b).sub(A2), q = pole.clone().sub(A2); m.addScaledVector(d, -m.dot(d)); q.addScaledVector(d, -q.dot(d)); if (m.lengthSq() > 1e-8 && q.lengthSq() > 1e-8) { m.normalize(); q.normalize(); const an = Math.atan2(V().crossVectors(m, q).dot(d), m.dot(q)); H.rotM(a, d, an); upd() } } };
  const aim = (a, e, t) => { const A = mp(a), E = mp(e).sub(A), D = t.clone().sub(A); if (E.lengthSq() < 1e-10 || D.lengthSq() < 1e-10) return; E.normalize(); D.normalize(); const ax = V().crossVectors(E, D), s = ax.length(); if (s < 1e-7) return; H.rotM(a, ax.divideScalar(s), Math.atan2(s, E.dot(D))); upd() };
  // turn bone a about its joint so that joint e comes up to height y, keeping its distance and heading
  const raise = (a, e, y, p) => { const A = mp(a), E = mp(e); if (E.y >= y) return; const l = A.distanceTo(E), dy = clamp(y - A.y, -l, l), h = Math.sqrt(Math.max(0, l * l - dy * dy)); let hx = E.x - A.x, hz = E.z - A.z; if (p != null) { const P0 = mp(p), w = Math.max(0, .5 - Math.hypot(hx, hz) / l) * 2; hx += (A.x - P0.x) * w; hz += (A.z - P0.z) * w } const hl = Math.hypot(hx, hz) || 1; aim(a, e, V(A.x + hx / hl * h, A.y + dy, A.z + hz / hl * h)) };
  const leg = s => ({ sc: B['front_scapula_' + s], hu: B['front_humerus_' + s], up: B['front_leg_upper_' + s], lo: B['front_leg_lower_' + s], an: B['front_leg_ankle_' + s], fo: B['front_leg_foot_' + s], lf: B['front_leg_leaf_' + s] });
  const hind = s => ({ pe: B['back_leg_pelvis_' + s], up: B['back_leg_upper_' + s], lo: B['back_leg_lower_' + s], an: B['back_leg_ankle_' + s], fo: B['back_leg_foot_' + s], to: B['back_leg_toe_' + s], lf: B['back_leg_leaf_' + s] });
  // the skinned body's lowest point above the model's ground (every 2nd vertex), and the bone that carries it
  const sv = V(), skinLow = () => { const pos = H.pos, w = H.wt, j = H.sj, nv = pos.length / 3, M = bs.map((b, i) => new T.Matrix4().multiplyMatrices(b.matrixWorld, H.ibm[i])); let lo = 9, who = 0; for (let i = 0; i < nv; i += 2) { let y = 0, bw = 0, bj = 0; for (let k = 0; k < 4; k++) { const ww = w[i * 4 + k]; if (!ww) continue; sv.set(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]).applyMatrix4(M[j[i * 4 + k]]); y += sv.y * ww; if (ww > bw) { bw = ww; bj = j[i * 4 + k] } } y /= SC; if (y < lo) { lo = y; who = bj } } return [lo, bs[who].name] };
  H.skinLow = skinLow;
  // ---- everything is authored as a few key poses: the trunk (height, pitch, roll onto a hip, a rounded back), the neck,
  // and for each leg where its joints go (knee or hock, fetlock, hoof, in the model's own space, so a planted hoof stays put).
  // Between keys every channel eases on its own clock; each frame the legs are solved with two-bone IK onto those targets.
  const I = sample(H, 'idle', 0), E = sample(H, 'eating', .4), Y = V(0, 1, 0), Z = V(0, 0, 1);
  // the grazing pose (head down at the grass) blended in by weight: the sniff is the horse's own graze
  const mixP = (A, Bp, w) => w <= 0 ? A : w >= 1 ? Bp : { q: A.q.map((q, i) => q.clone().slerp(Bp.q[i], w)), p: A.p.clone().lerp(Bp.p, w) };
  const bend = a => { const a4 = a * .32; H.rotM(B.spine_4, X, a4); for (const k of ['front_scapula_l', 'front_scapula_r', 'ribcage_front']) H.rotM(B[k], X, -a4); H.rotM(B.spine_5, X, a * .30); H.rotM(B.spine_6, X, a * .22); H.rotM(B.head, X, a * .16); upd() }; // the neck's root is spine_4, which also carries the shoulders: they are held still
  // the trunk: lowered/moved (y, z), pitched (+ = front down), rolled onto the right hip (+ = belly turns to the left),
  // the croup tucked under with the back level (arch), the chest rolled back part of the way (croll)
  const trunk = P => { set(mixP(I, E, P.eat || 0)); hipsBy(P.x || 0, P.y || 0, P.z || 0); if (P.turn) H.rotM(hips, Y, P.turn);
    // round 7: fh turns the body on the forehand (the shoulders stay, the quarters swing round): a step of circling before lying down
    if (P.fh) { const a0 = mp(F.l.hu).add(mp(F.r.hu)); H.rotM(hips, Y, P.fh); upd(); const a1 = mp(F.l.hu).add(mp(F.r.hu)); hipsBy((a0.x - a1.x) / 2, 0, (a0.z - a1.z) / 2) } H.rotM(hips, X, (P.pitch || 0) - (P.arch || 0)); H.rotM(hips, Z, P.roll || 0); upd(); if (P.arch) { H.rotM(B.spine_1, X, P.arch); upd() } if (P.croll) { H.rotM(B.spine_2, Z, -P.croll * .5); H.rotM(B.spine_3, Z, -P.croll * .5); upd() } }; // round 9: the chest's counter-roll spread over two joints (no crease behind the shoulder)
  const reach = r => { H.rotM(B.spine_4, X, r * .5); for (const k of ['front_scapula_l', 'front_scapula_r', 'ribcage_front']) H.rotM(B[k], X, -r * .5); H.rotM(B.spine_5, X, r * .12); H.rotM(B.head, X, -r * .38); upd() };
  const neck = N => { if (N.nroll) H.rotM(B.spine_4, Z, -N.nroll); upd(); bend(N.a || 0); if (N.r) reach(N.r); if (N.yaw) { H.rotM(B.spine_5, Y, N.yaw * .45); H.rotM(B.spine_6, Y, N.yaw * .35); H.rotM(B.head, Y, N.yaw * .2) } if (N.tilt) H.rotM(B.head, Z, N.tilt); upd() };
  const F = { l: leg('l'), r: leg('r') }, R = { l: hind('l'), r: hind('r') }, SD = ['l', 'r'];
  const fore = (s, t) => { const f = F[s]; ik2(f.hu, f.up, f.lo, t.k, mp(f.hu).add(V(0, -.25, -.6))); aim(f.lo, f.an, t.f); aim(f.an, f.lf, t.h) };
  const back = (s, t) => { const h = R[s]; ik2(h.up, h.lo, h.an, t.k, mp(h.up).add(t.pole || V(0, -.2, .8))); aim(h.an, h.fo, t.f); aim(h.fo, h.lf, t.h) };
  const at = P => { trunk(P); const o = {}; for (const s of SD) { o['s' + s] = mp(F[s].hu); o['h' + s] = mp(R[s].up) } return o };
  // the standing targets (idle), and the neck that takes the nose down to sniff
  const tg = () => { const o = {}; for (const s of SD) { o['f' + s] = { k: mp(F[s].lo), f: mp(F[s].an), h: mp(F[s].lf) }; o['b' + s] = { k: mp(R[s].an), f: mp(R[s].fo), h: mp(R[s].lf) } } return o };
  set(E); const stE = tg(); set(I); const st = tg(); const lo0 = skinLow()[0];
  const L3 = (x, y, z) => V(x, y, z), cp = o => ({ k: o.k.clone(), f: o.f.clone(), h: o.h.clone(), pole: o.pole });
  // kneeling on both knees: rear on its feet, front down, the head up and forward to balance
  const TK = { y: -.235, z: .03, pitch: .14, arch: .10, eat: .2 } /* round 10: quarters lower and back rounded over gathered hind legs while kneeling, head up off the grass */, aK = at(TK);
  const kneelF = s => { const x = s === 'l' ? .17 : -.17, k = L3(x, .085, aK['s' + s].z + .11), f = L3(x, .065, k.z - .27); return { k, f, h: L3(x, .045, f.z - .17) } }; // round 7: hoof wall on the grass, sole up (no bright sole disc facing the side)
  // the hind legs come under the belly, the back rounds
  const TG = { y: -.36, z: .02, pitch: .17, arch: .13, eat: .4, roll: -.12 }, aG = at(TG);
  const gatherB = s => { const x = s === 'l' ? .2 : -.2, h = L3(x, .01, aG['h' + s].z + (s === 'r' ? .21 : .18)); return { h, f: h.clone().add(V(0, .14, -.05)), k: h.clone().add(V(0, .40, -.22)) } };
  // round 7: as the quarters come down the hocks bend more and more over the planted hooves (no stilts)
  const crB = (s, ky, kz) => { const o = gatherB(s); o.k = o.h.clone().add(V(0, ky, kz)); return o };
  // lying on the chest, the quarters resting on the right hip; hind legs folded to the left, the near (left) one on top,
  // the forelegs folded under the chest, knees forward, hooves tucked back beneath
  const TL = { y: -.83, z: .08, pitch: -.05, roll: -.62, croll: -.32, x: .08 }, aL = at(TL), NL = { a: .10, r: .12, nroll: -.06, yaw: -.12, tilt: .03 };
  // round 9: both forelegs folded, hooves under the chest (the near, right one fully, the left with its knee a little further forward)
  const lieF = s => { const sh = aL['s' + s]; if (s === 'r') { const k = L3(-.16, .10, sh.z + .24), f = L3(-.12, .065, k.z - .27); return { k, f, h: L3(-.09, .07, f.z - .15) } }
    const k = L3(.15, .09, sh.z + .32), f = L3(.11, .07, k.z - .25); return { k, f, h: L3(.07, .05, f.z - .15) } };
  // hind legs, folded forward under the belly as a real horse lies: the upper (right) one beside the body with the stifle forward,
  // the hock flexed on the ground under the point of the buttock (never behind it), the cannon tucked forward along the ground and
  // the hoof under the belly towards the girth; the under (left) one folded beneath the belly, hoof forward and to the right, out of sight
  // round 5: the hocks fold under the quarters and the hooves stay back by the stifles (no cannon thrown forward like a dog's)
  // round 7: the upper (right) hind folds with the hock on the ground right under the hip joint (not behind the buttock, not out
  // to the side), the cannon lying forward along the grass beside the belly and the hoof under the flank; the under (left) hind
  // folds flat beneath the quarters with the stifle down and out (no bulge lifting the left flank), hoof under the belly
  // round 9: hip-shot: the pelvis rolled well onto the left hip, both hind legs swept out to the right; the upper (right) one with
  // the hock on the grass out beside the buttock and the cannon angled forward and out, hoof by the flank; the under (left) one
  // crossing beneath the belly so its hoof peeks out ahead of the right one, towards the right elbow
  const lieB = s => { const hp = aL['h' + s], hr = aL.hr; return s === 'r' ? { k: L3(hp.x - .17, .08, hp.z - .12), f: L3(hp.x - .24, .07, hp.z + .28), h: L3(hp.x - .17, .045, hp.z + .41), pole: V(-.5, -.2, .9) }
    : { k: L3(hr.x + .02, .065, hr.z - .2), f: L3(hr.x - .1, .055, hr.z + .32), h: L3(hr.x - .06, .04, hr.z + .48), pole: V(-.6, -.6, .6) } };
  // getting up: the front is propped up first, then each foreleg in turn is planted ahead of the chest with the hoof flat and the
  // cannon upright (forearm forward, like a horse's first step out of lying), then the front pushes up over them onto straight forelegs
  const TP = { y: -.62, z: .06, pitch: -.12, roll: -.12, croll: -.06 }, aP = at(TP);
  const TS = { y: -.56, z: .13, pitch: -.29, roll: -.07, croll: -.03 }, aS2 = at(TS);
  const plantF = s => { const sh = aP['s' + s], x = s === 'l' ? .15 : -.15, h = L3(x, .03, sh.z + (s === 'r' ? .22 : .19)), f = h.clone().add(V(0, .08, -.07)); return { h, f, k: L3(x, .29, sh.z + .27) } }; // round 10: the foreleg reaches well out ahead of the chest (the elbow opens; no folded loop at the shoulder) // round 6: the knee comes forward on its arc round the elbow (too close to the shoulder and the elbow flips up and out) // round 6: hoof just ahead of the chest, under where the shoulder will be
  const sitF = s => { const h = plantF(s).h; return { h, f: h.clone().add(V(0, .16, -.09)), k: h.clone().add(V(0, .45, -.09)) } };
  // folding the forelegs on the way down, both together: the knees bend forward and down, the hooves stay on the ground and roll over onto the toe
  const bendF = s => { const kn = kneelF(s), x = kn.k.x, k = L3(x, .29, kn.k.z + .06), f = L3(x, .11, k.z - .23); return { k, f, h: L3(x, .03, f.z - .13) } };
  const TU = { y: -.45, z: .08, pitch: -.19, roll: -.02, arch: .06 }, aU = at(TU);
  const underB = (s, dz = 0, ky = .40) => { const x = s === 'l' ? .19 : -.19, h = L3(x, .01, aU['h' + s].z + .30 + dz); return { h, f: h.clone().add(V(0, .12, -.06)), k: L3(x, ky, h.z - .2) } }; // round 10: hocks over the hooves (cannons nearer upright, loaded), not trailing behind // hooves planted under the belly, hocks bent and up: ready to push
  // ---- channels: [time, value, step height] (a step lifts the hoof on the way)
  const lerpT = (a, b, u) => { const o = {}; for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) o[k] = lerp(a[k] || 0, b[k] || 0, u); return o };
  const lerpL = (a, b, u, lift) => { const o = { k: a.k.clone().lerp(b.k, u), f: a.f.clone().lerp(b.f, u), h: a.h.clone().lerp(b.h, u), pole: a.pole && b.pole ? a.pole.clone().lerp(b.pole, u) : a.pole || b.pole }; if (lift) { const y = Math.sin(u * Math.PI) * lift; o.h.y += y; o.f.y += y; o.k.y += y * .5 } return o };
  const track = (keys, lf) => t => { if (t <= keys[0][0]) return keys[0][1]; for (let i = 1; i < keys.length; i++) if (t <= keys[i][0]) { const [t0, v0] = keys[i - 1], [t1, v1, st2] = keys[i], u = e3((t - t0) / (t1 - t0)); return lf(v0, v1, u, st2) } return keys[keys.length - 1][1] };
  let SINK = .02; const pose = (C, t) => { const P0 = C.T(t); SINK = .02 + .03 * clamp((-(P0.y || 0) - .62) / .18, 0, 1); trunk(P0); neck(C.N(t)); for (const s of SD) { fore(s, C['f' + s](t)); back(s, C['b' + s](t)) } };
  const add = (o, k, f, h) => ({ k: o.k.clone().add(k), f: o.f.clone().add(f), h: o.h.clone().add(h) });
  // round 7: the near (right) fore paws twice, knee lifted high, the hoof scraping back over the grass
  const pawU = add(stE.fr, V(.18, .27, .21), V(.2, .40, .20), V(.22, .35, .28)) /* round 10: higher paw strike */, pawU2 = add(stE.fr, V(.18, .15, .12), V(.2, .23, .12), V(.22, .19, .17)), pawS = add(stE.fr, V(.15, .04, .03), V(.17, .03, .0), V(.19, .005, -.03));
  // round 7: circling: the stance turned on the forehand (about the shoulders, as the trunk's fh does)
  set(E); const S0 = mp(F.l.hu).add(mp(F.r.hu)).multiplyScalar(.5); const rotY = (o, a) => { const r = {}; for (const k of ['k', 'f', 'h']) { const d = o[k].clone().sub(S0); d.y = 0; d.applyAxisAngle(Y, a); r[k] = V(S0.x + d.x, o[k].y, S0.z + d.z) } return r };
  // lying down, 5.8 s: 0-1.1 the neck stretches down to the grass (its own graze pose, a step out with the forelegs); 1.1-2.0 sniffs
  // and paws once; 2.0-3.4 both forelegs bend together and it goes down onto its knees, the head kept low and forward (balance);
  // 3.3-4.1 the hind legs step in under the belly; 4.0-5.5 the quarters come down slowly, leaning onto the left hip; 4.9-5.7 the
  // forelegs fold under the chest; only once the body is down (5.0-5.8) do the head and neck come up to rest
  // the graze stance has the forelegs splayed wide; before folding, each steps in under the shoulder
  const stN = s => { const o = cp(stE['f' + s]), dx = (s === 'l' ? .16 : -.16) - o.h.x; // round 9: the forelegs come close together under the body before folding (was 0.26 out)
    for (const k of ['k', 'f', 'h']) o[k].x += dx * (k === 'k' ? .8 : 1); return o };
  // round 7: 1.1-2.1 the near fore paws twice; 2.0-3.1 the quarters step round (turn on the forehand) and the hind feet come in
  // under the belly, the weight going back; 3.1-3.8 the knees bend and it kneels, the head swung low to one side so a camera in
  // front sees the knees and chest; 3.9-5.4 the hocks bend over the planted hooves and the quarters come down, rolling onto the
  // left hip all the way; 5.4-5.8 the chest settles with a small bounce and the head comes up
  const trackW = (keys, lf) => track(keys.map(([t, ...r]) => [W(t), ...r]), lf), mixL = (a, b, u) => lerpL(a, b, u);
  // round 9: the quarters come down with a clear lean onto the left hip and the hind legs swing out to the right on the way
  const DownC = {
    T: trackW([[0, {}], [EAT, { eat: 1 }], [1.4, { eat: 1, z: .015 }], [1.95, { eat: 1, z: .01 }], [2.45, { eat: .95, fh: FH }], [2.6, { eat: .95, fh: FH }], [3.1, { eat: .8, y: -.07, z: -.04, pitch: .0, arch: .06 }],
      [3.42, { y: -.12, z: -.01, pitch: .08, arch: .09, eat: .45 }], [3.7, { ...TK, y: TK.y - .04, pitch: TK.pitch + .02 }], [3.88, TK], [4.15, TK], [4.5, TG],
      [4.95, { y: -.55, z: .04, pitch: .14, roll: -.36, croll: -.12, arch: .08, eat: .15, x: .03 }], [5.27, { y: -.69, z: .06, pitch: .06, roll: -.50, croll: -.22, arch: .04, x: .06 }], [5.42, { y: -.87, z: .08, pitch: -.04, roll: -.68, croll: -.34, x: .08 }], [5.8, TL]], lerpT), // round 10: a quick drop onto the knees and a held beat there (3.7-4.15), then a heavier last drop onto the hip (5.27-5.42) and a settle
    N: trackW([[0, {}], [2.7, {}], [3.4, { r: .3, yaw: .3 }], [3.9, { r: .2, a: -.12, yaw: .22 }], [4.15, { r: .22, a: -.1, yaw: .22 }], [4.6, { r: .36, yaw: .3 }], [4.95, { r: .45, a: .03, yaw: .3 }], [5.45, { r: .36, a: .07, yaw: .06 }], [5.8, NL]] /* round 10: on the knees the head comes up and forward to balance (it does not stay in the grass) */, lerpT),
    fl: trackW([[0, st.fl], [.8, stE.fl, .06], [2.65, stE.fl], [2.9, stN('l'), .05], [3.38, bendF('l')], [3.7, kneelF('l')], [4.95, kneelF('l')], [5.7, lieF('l')]], lerpL),
    fr: trackW([[.2, st.fr], [1.0, stE.fr, .06], [1.18, stE.fr], [1.42, pawU], [1.6, pawS], [1.76, pawU2], [1.95, pawS], [2.15, stN('r')], [3.0, stN('r')], [3.4, bendF('r')], [3.72, kneelF('r')], [5.0, kneelF('r')], [5.75, lieF('r')]], lerpL),
    bl: trackW([[.3, st.bl], [.9, stE.bl, .05], [2.15, stE.bl], [2.5, rotY(stE.bl, FH), .09], [2.8, rotY(stE.bl, FH)], [3.12, gatherB('l'), .07], [4.15, gatherB('l')], [4.5, crB('l', .30, -.28)], [4.95, mixL(crB('l', .2, -.3), lieB('l'), .4)], [5.42, lieB('l')]], lerpL),
    br: trackW([[.5, st.br], [1.1, stE.br, .05], [2.0, stE.br], [2.35, rotY(stE.br, FH), .09], [2.65, rotY(stE.br, FH)], [2.98, gatherB('r'), .07], [4.15, gatherB('r')], [4.5, crB('r', .30, -.28)], [4.92, mixL(crB('r', .2, -.3), lieB('r'), .45)], [5.4, lieB('r')]], lerpL) };
  // getting up, 2.6 s, front legs first (round 7: one foreleg after the other): the head and neck swing forward and down; the
  // right foreleg is put out ahead of the chest and planted, then straightens as the front props up over it; only then the left
  // one is planted; the chest rises over both (0.45 s) onto straight forelegs, the hind legs folded under it, hocks on the grass;
  // then the hocks come up and the quarters heave, the neck thrown forward and down; head to standing carriage
  const plantS = s => { const o = plantF(s); return { h: o.h, f: o.h.clone().add(V(0, .12, -.03)), k: o.h.clone().add(V(0, .44, -.05)) } };
  const fw = o => ({ k: o.k.clone().add(V(0, 0, FWD)), f: o.f.clone().add(V(0, 0, FWD)), h: o.h.clone().add(V(0, 0, FWD)) });
  const RT = RISE, UpC = {
    T: track([[0, TL], [.3, { ...TL, pitch: .04, z: .1 }], [.85, { y: -.67, z: .08, pitch: -.09, roll: -.13, croll: -.04 }] /* round 10: less sideways tip */, [1.05, TP], [1.5, TS], [1.7, TS], [1.86, { ...TS, y: TS.y - .02, z: TS.z + .07, pitch: TS.pitch + .07 }], [2.1, { ...TU, z: TU.z + .08 }], [2.4, { y: -.02, z: FWD, pitch: -.03 }], [2.6, { z: FWD }]], lerpT), // round 9: a rock forward onto the forelegs before the heave, and the body goes on forward over the planted hooves (it ends FWD further on; stood() moves the horse there)
    N: track([[0, NL], [.4, { a: .22, r: .8, yaw: .16 }], [.75, { a: .18, r: .66, yaw: .13 }] /* round 10: head less hard aside, less buried */, [1.05, { a: .1, r: .5 }], [1.5, { a: -.12, r: .15 }], [1.7, { a: -.06, r: .2 }], [1.88, { a: .12, r: 1.25 }], [2.1, { a: .02, r: .6 }], [2.35, { a: -.07, r: .25 }], [2.6, {}]] /* round 9: the neck is thrown forward and down with the rock, before the heave, and comes up as the quarters rise */, lerpT) /* round 8: after the heave the neck comes up in one stretch (no dip below the withers once standing) */,
    fr: track([[.12, lieF('r')], [.55, plantF('r'), .03], [.85, plantS('r')], [1.5, sitF('r')], [2.15, sitF('r')], [2.55, fw(st.fr), .05]], lerpL),
    fl: track([[.6, lieF('l')], [1.0, plantF('l'), .02], [1.5, sitF('l')], [2.2, sitF('l')], [2.6, fw(st.fl), .05]], lerpL),
    bl: track([[.85, lieB('l')], [1.4, underB('l', .06, .25), .04], [1.65, underB('l', .09, .26)], [1.9, underB('l', .12, .42)], [2.45, fw(st.bl), .03]], lerpL),
    br: track([[.9, lieB('r')], [1.45, underB('r', .06, .25), .04], [1.7, underB('r', .09, .26)], [1.95, underB('r', .11, .42)], [2.5, fw(st.br), .03]], lerpL) };
  const LieC = { T: () => TL, N: () => NL, fl: () => lieF('l'), fr: () => lieF('r'), bl: () => lieB('l'), br: () => lieB('r') };
  // nothing below the grass: hooves and fetlocks kept on top of it; if the skinned body still dips under, the whole body comes up
  // the muzzle never goes into the grass: if it would, the neck lifts from its root just enough (head low and forward, not buried)
  const noseUp = (min = .09) => { for (let i = 0; i < 8; i++) { const y = Math.min(mp(B.mouth_tip).y, mp(B.head_leaf).y, mp(B.nose).y); if (y >= min) return; bend(-clamp((min - y) * 1.1, .015, .3)) } };
  const safe = () => { noseUp(); for (const s of SD) { raise(F[s].lo, F[s].an, .05); raise(F[s].an, F[s].lf, .03, F[s].lo); raise(R[s].an, R[s].fo, .04, R[s].lo); raise(R[s].fo, R[s].lf, .02, R[s].an) } // a joint pointing straight down takes the heading of the bone above (round 5: a hind toe could turn backwards)
    let lo = 0; for (let i = 0; i < n; i++) { if (/^tail/.test(bs[i].name)) continue; const y = mp(i).y; if (y < lo) lo = y } if (lo < -.004) hipsBy(0, -lo - .004, 0); const sk = skinLow(); if (sk[0] < -SINK) hipsBy(0, -sk[0] - SINK, 0) /* round 10: lying, the barrel may press 5 cm into the turf (weight on the ground) */; else if (sk[0] > lo0 + .003) hipsBy(0, lo0 - sk[0], 0); noseUp() }; // something always bears the weight: no floating
  const fps = 30, store = (C, d, sniff) => { const N = Math.max(2, Math.round(d * fps) + 1), Q = new Int16Array(N * n * 4), pos = [];
    for (let f = 0; f < N; f++) { const t = f / (N - 1) * d; pose(C, t);
      // sniffing: small dips of the nose
      if (sniff && t > EAT && t < W(2.2)) { const s = Math.sin((t - EAT) * 9 / .72) * ss(EAT, W(1.4), t) * ss(W(2.2), W(1.85), t); H.rotM(B.head, X, s * .07); H.rotM(B.spine_6, X, s * .03); upd() }
      safe(); const p = bs[hips].position; pos.push(+p.x.toFixed(4), +p.y.toFixed(4), +p.z.toFixed(4)); for (let i = 0; i < n; i++) { const q = bs[i].quaternion, o = (f * n + i) * 4; Q[o] = q.x * 32767; Q[o + 1] = q.y * 32767; Q[o + 2] = q.z * 32767; Q[o + 3] = q.w * 32767 } }
    return { d, n: N, pos, Q } };
  H.clips.liedown = store(DownC, DOWN, true); H.clips.rise = store(UpC, RT); H.clips.lying = store(LieC, 1 / fps); H.clips.lying.d = 4;
  H._bc = { pose: (w, t) => { pose(w === "down" ? DownC : w === "up" ? UpC : LieC, t); safe() }, I, set, sample: (c, ph) => sample(H, c, ph), mp };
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
    if (this._settle && --this._settle === 0) H.settleHair(this.S.t, this.S.wind, 60); // round 10: put straight down (tests, teleports), the mane and tail are settled at once (they hung grey over the body for 1.5 s)
    if (this.state === 'up' && on && this.quiet > this.after && H.sp < .3 && !L.mv && !H.gest.length && !(L.kgo > 0)) this.down();
    if (this.hold) { const c = H.clip; if (this.stopPh != null && c.ph >= this.stopPh) { c.ph = this.stopPh; c.rate = 0; this.stopPh = null } else if (this.stopPh != null) this.t += dt }
    else if (this.state === 'down') { this.t += dt; if (this.t >= DOWN) { this.state = 'lying'; this.t = 0; this.play('lying', .25) } }
    else if (this.state === 'lying') this.t += dt;
    else if (this.state === 'rise') { this.t += dt; const c = H.clip; if (this.early ? this.t > .8 : this.rev ? c.ph < .002 : c.c === 'rise' && c.ph > .995 || this.t > 3) this.stood() }
    // how far down it is: grass, camera and hair follow this
    const lie = this.state === 'down' ? ss(W(3.0), W(5.4), this.t) : this.state === 'lying' ? 1 : this.state === 'rise' ? (this.early ? 0 : this.rev ? ss(W(3.0), W(5.4), H.clip.ph * DOWN) : 1 - ss(1.3, 2.4, this.t)) : 0; this.lie = lie; H.lie = lie; H.glie = this.state === 'down' ? Math.max(lie, ss(W(.6), W(3.3), this.t) * .85) : lie; /* round 8: the grass is trampled flat from the pawing on, so the kneel shows */ H.u.uLie.value = lie; L.low = lie * .5; H.calm = this.state === 'rise' ? 1 - ss(2.5, 3.3, this.t) : this.state === 'down' ? ss(W(3.8), W(4.6), this.t) * .7 : this.state === 'lying' ? .5 : this.hcalm || 0; // hair carried with the neck (no mane standing up on a head swing)
    // the body follows the slope of the ground while it lies on it
    if (lie > 0) { const p = H.p, sx = Math.sin(H.yaw), cz = Math.cos(H.yaw), q = .7, fw = height(p.x + sx * q, p.z + cz * q) - height(p.x - sx * q, p.z - cz * q), sd = height(p.x + cz * q * .7, p.z - sx * q * .7) - height(p.x - cz * q * .7, p.z + sx * q * .7); H.pitch = lerp(H.pitch || 0, -Math.atan2(fw, 2 * q), lie); H.bank = lerp(H.bank || 0, Math.atan2(sd, 1.4 * q), lie) }
    // where the ground is, for the hair
    const p = H.p, gq = .5; H.gp = [p.y, (height(p.x + gq, p.z) - height(p.x - gq, p.z)) / (2 * gq), (height(p.x, p.z + gq) - height(p.x, p.z - gq)) / (2 * gq)];
  }
  down(instant) {
    const app = this.app, L = this.L, H = this.H; this.hold = false; this._sk = null; if (this.state !== 'up') return; if (L.mv) { L.mv.r(false); L.mv = null } H.sp = 0;
    if (app.mode !== 'lead') app.tok = {}; H.look = null; const w0 = H.lookW; this.S.tween(1.2, k => { if (this.busy) H.lookW = w0 * (1 - k) });
    this.state = instant ? 'lying' : 'down'; this.t = 0; this.droop = 0; this.want = null; this.glance = 4 + rnd() * 3; this.gt = 0;
    if (instant) { H.layers = [{ c: 'lying', ph: 0, w: 1, rate: 1 }]; H.lookW = 0; this._settle = 2 } else { const g = H.clip.c === 'eating'; if (g) this.t = EAT; H.layers.push({ c: 'liedown', ph: g ? EAT / DOWN : 0, w: 0, rate: 1, fade: g ? .9 : .6, once: true }) } // already grazing: it joins where the nose is at the grass
    if (H.layers.length > 4) H.layers.shift();
  }
  // asked to move, or Wisdom: get up, front legs first
  wake() {
    const H = this.H, was = this.state, top = H.clip; this.hold = false; this._sk = null; if (was === 'up' || was === 'rise') return; this.early = was === 'down' && this.t < SNIFF; this.rev = was === 'down' && !this.early && this.t < REV && top.c === 'liedown'; this.state = 'rise'; this.t = 0; H.off.lids = 0;
    // still on its feet behind: it simply stands back up the way it went down. Otherwise the rise, front legs first
    if (this.early) this.play('idle', .7); else if (this.rev) top.rate = -1.7; else H.layers.push({ c: 'rise', ph: 0, w: 0, rate: 1, fade: was === 'lying' ? .12 : .4, once: true }); if (H.layers.length > 4) H.layers.shift();
  }
  stood() { const app = this.app, H = this.H, c = H.clip; if (c.c === 'rise' && c.ph > .99 && !this.early && !this.rev) { const d = FWD * H.group.scale.x; H.p.x += Math.sin(H.yaw) * d; H.p.z += Math.cos(H.yaw) * d; H.p.y = height(H.p.x, H.p.z); H.layers = [{ c: 'idle', ph: 0, w: 1, rate: 1 }]; if (!this.want && !app.film && app.state === 'on') H.gesture('shake', 2, 1.2) } // round 9: the rise ended FWD on: the horse is moved there and the idle pose takes over in place, then (if nothing else was asked) a small shake of the head
    this.state = 'up'; this.quiet = 0; this.t = 0; H.off.lids = 0; const w = this.want || ['idle', .6]; this.want = null; this.play(...w); this.waiters.splice(0).forEach(r => r());
    if (app.mode === 'free' && app.state === 'on') { const tok = app.tok = {}; this.S.wait(1.5).then(() => app.tok === tok && app.graze(tok)) } }
  up() { if (this.state === 'up') return Promise.resolve(); this.wake(); return new Promise(r => this.waiters.push(r)) }
  // put it on its feet at once (tests, teleports)
  stand() { this.H.calm = 0; this.hold = false; this._sk = null; if (this.state === 'up') return; this.state = 'up'; this.t = 0; this.lie = this.H.lie = 0; this.H.u.uLie.value = 0; this.L.low = 0; this.H.off.lids = 0; const w = this.want || ['idle', .01]; this.want = null; this.H.layers = [{ c: 'idle', ph: 0, w: 1, rate: 1 }]; this.play(...w); this.waiters.splice(0).forEach(r => r()) }
  // ---- while it lies: breath, ears, a look round now and then, the head slowly lower
  post(dt, t) {
    const H = this.H, B = H.B, X = this._X || (this._X = V(1, 0, 0)), Y = this._Y || (this._Y = V(0, 1, 0)), k = this.state === 'lying' ? 1 : this.state === 'down' ? ss(W(4.8), W(5.8), this.t) : this.state === 'rise' && !this.early && !this.rev ? 1 - ss(0, .35, this.t) : 0; this.k = k;
    this.tail(); H.bones[B.ribcage_middle].scale.set(1, 1, 1);
    // round 6: the trot reads from behind too: the croup's two beats a stride a little deeper, and the tail lifting and falling with them
    if (this.state === 'up') { const tl = H.layers.find(l => l.c === 'trot'), w = tl ? (tl === H.layers[0] ? 1 : ss(0, 1, tl.w)) * clamp(((H.sp || 0) - 1.6) / 1.2, 0, 1) : 0; if (w > 0) { const hp = H.bones[B.hips].position, b = (hp.z - 1.268) / .043; hp.z += (hp.z - 1.268) * .7 * w; H.rotM(B.tail_1, X, -b * .09 * w); H.rotM(B.tail_2, X, -b * .06 * w) } }
    // round 7: a fast swing of the head while standing (lifting it from the grass to step off on the first W) carries the mane
    // with the neck for a moment, so the locks lift a little and fall back instead of standing up like a crest
    if (this.state === 'up' && dt > 0) { const g = H.group, hp = this._hp || (this._hp = V()), gi = this._hgi || (this._hgi = new T.Matrix4()); g.updateMatrixWorld(true); gi.copy(g.matrixWorld).invert(); hp.setFromMatrixPosition(H.bones[B.mouth_tip].matrixWorld).applyMatrix4(gi); const o = this._hq, v = o ? hp.distanceTo(o) / dt : 0; this._hq = (o || V()).copy(hp); this.hcalm = Math.max((this.hcalm || 0) * Math.exp(-dt / .7), clamp((v - .7) / 1.1, 0, 1) * .9) } else { this._hq = null; this.hcalm = 0 }
    if (k <= 0) return;
    // slow breathing: the barrel rises and falls about every five seconds
    const br = Math.sin(t * 1.25) * .5 + .5, bu = this.lie * .06; H.rotM(B.ribcage_middle, X, -(br - .5) * .09 * k); H.rotM(B.spine_3, X, -(br - .5) * .02 * k); H.bones[B.ribcage_middle].scale.set(1 + bu + (br - .5) * .045 * k, 1 + (br - .5) * .03 * k, 1); // round 10: the belly spreads a little on the ground (bu) // the barrel swells a little with each breath
    // now and then a look round: the head comes up and turns well to one side for a few seconds, then back
    if (this.state === 'lying') { this.glance -= dt; if (this.glance < 0 && !this.gt) { this.gd = 4.5 + rnd() * 1.5; this.gt = this.gd; this.ga = (rnd() < .5 ? 1 : -1) * (.75 + rnd() * .4) } }
    let gw = 0; if (this.gt > 0) { this.gt -= dt; const u = this.gd - this.gt; gw = ss(0, 1.1, u) * ss(0, 1.3, this.gt); if (this.gt <= 0) { this.gt = 0; this.glance = 7 + rnd() * 7 } } this.gw = gw;
    const ga = (this.ga || 0) * gw * k; H.rotM(B.spine_5, Y, ga * .38); H.rotM(B.spine_6, Y, ga * .34); H.rotM(B.head, Y, ga * .28); H.rotM(B.head, V(0, 0, 1), -ga * .08);
    // the head droops over a minute or so, mostly from the neck, with the eyes half closing; a look round lifts it again
    if (this.state === 'lying') this.droop = Math.min(1, this.droop + dt / 20); const d = e3(this.droop) * (1 - gw) * k; // round 6: deeper and slower, the nose near the grass by about 20 s
    // the droop comes from the neck's root (the neck stays long, it does not bunch up), and stops with the muzzle just above the grass
    // round 7: the neck lowers forward from its root and the head hangs ahead of the knees, the muzzle resting just above the grass (no curl to the knee)
    const D7 = [.62, .02, -.04, -.22], dr = d * D7[0]; H.rotM(B.spine_4, X, dr); for (const q of ['front_scapula_l', 'front_scapula_r', 'ribcage_front']) H.rotM(B[q], X, -dr);
    H.rotM(B.spine_5, X, d * D7[1] - gw * .12 * k); H.rotM(B.spine_6, X, d * D7[2]); H.rotM(B.head, X, d * D7[3] + Math.sin(t * .37) * .02 * k); H.off.lids = this.state === 'lying' ? d * .62 : 0;
    if (d > 0) { const g = H.group, m = this._mv || (this._mv = V()), bs = H.bones; g.position.set(H.p.x, H.p.y + H.lift, H.p.z); g.updateMatrixWorld(true); let low = 9; for (const nm of ['mouth_tip', 'head_leaf', 'nose']) { m.setFromMatrixPosition(bs[B[nm]].matrixWorld); low = Math.min(low, m.y - height(m.x, m.z)) } const need = .1 - low; // round 9: dozing, the muzzle comes to within a hand of the grass (was 0.2 m)
    if (need > 0) { const a = Math.min(dr + d * .1, need / .95); H.rotM(B.spine_4, X, -a); for (const q of ['front_scapula_l', 'front_scapula_r', 'ribcage_front']) H.rotM(B[q], X, a) } }
    // ear flicks: one ear (sometimes both) turns back and returns, every few seconds
    const E = this.ear; E.t -= dt; if (E.t < 0 && E.k <= 0) { E.k = 1; E.s = rnd() < .5 ? 1 : -1; E.b = rnd() < .3 } { const sl = this.state === 'lying' ? k : 0; H.rotM(B.ear_1_l, Y, Math.sin(t * .53) * .32 * sl); H.rotM(B.ear_1_r, Y, -Math.sin(t * .41 + 2) * .32 * sl) } { const Z = this._Z || (this._Z = V(0, 0, 1)), ed = -d * .5; H.rotM(B.ear_1_l, Z, ed); H.rotM(B.ear_1_r, Z, -ed) } // round 8: dozing, the ears fall slack to the sides // the ears drift round slowly on their own, listening
    if (E.k > 0) { E.k -= dt / .9; const f = Math.sin((1 - Math.max(E.k, 0)) * Math.PI) * k; for (const s of E.b ? [1, -1] : [E.s]) { H.rotM(B[s > 0 ? 'ear_1_l' : 'ear_1_r'], Y, f * 1.05 * s); H.rotM(B[s > 0 ? 'ear_1_l' : 'ear_1_r'], X, -f * .45) } if (E.k <= 0) E.t = 1.4 + rnd() * 3.2 }
  }
  // the tail falls soft and curved along the ground while it lies and while it rises: it curls a little to the right, and each
  // joint that would go under the grass bends up just enough to lie on it (the hair then drapes on the ground by itself)
  tail() {
    const H = this.H, B = H.B, lie = this.state === 'up' ? 0 : Math.max(this.lie, this.state === 'rise' ? 1 - ss(1.5, 2.6, this.t) : 0); if (lie <= 0) return;
    const Y = this._Y, g = H.group, inv = this._gi || (this._gi = new T.Matrix4()), a = this._ta || (this._ta = V()), c = this._tc || (this._tc = V()), t = this._tt || (this._tt = V()), ax = this._tx || (this._tx = V());
    H.rotM(B.tail_1, Y, .10 * lie); H.rotM(B.tail_2, Y, .2 * lie); H.rotM(B.tail_3, Y, .28 * lie); H.rotM(B.tail_4, Y, .26 * lie); g.updateMatrixWorld(true); inv.copy(g.matrixWorld).invert();
    for (const [i, j] of [['tail_1', 'tail_2'], ['tail_2', 'tail_3'], ['tail_3', 'tail_4'], ['tail_4', 'tail_leaf']]) {
      c.setFromMatrixPosition(H.bones[B[j]].matrixWorld); const gy = height(c.x, c.z) + .05; if (c.y >= gy) continue;
      a.setFromMatrixPosition(H.bones[B[i]].matrixWorld).applyMatrix4(inv); t.set(c.x, gy, c.z).applyMatrix4(inv); c.applyMatrix4(inv); c.sub(a).normalize(); t.sub(a).normalize(); ax.crossVectors(c, t); const s = ax.length(); if (s < 1e-6) continue;
      H.rotM(B[i], ax.divideScalar(s), Math.atan2(s, c.dot(t)) * lie); g.updateMatrixWorld(true) }
  }
  // ---- test hooks (dev mode only, see docs/v3/hooks-BC.md)
  hooks() {
    const H = this.H, L = this.L, S = this.S, v = V();
    return {
      lie: instant => { this.quiet = 0; this.stand(); this.down(!!instant); if (instant && window.frame) { frame(1 / 60); frame(1 / 60) } return this.state } /* round 10: instant: two tiny frames so the mane and tail are already settled on the first capture */, getUp: () => this.up(), stand: () => this.stand(), wake: () => this.wake(),
      idle: sec => { this.quiet = sec; return this.quiet }, after: sec => { if (sec !== undefined) this.after = sec; return this.after },
      state: () => ({ state: this.state, t: +this.t.toFixed(2), quiet: +this.quiet.toFixed(1), after: this.after, lie: +this.lie.toFixed(2), droop: +this.droop.toFixed(2), clip: H.clip.c, ph: +H.clip.ph.toFixed(3), layers: H.layers.map(l => l.c).join('>'), gait: L.gait, mode: this.app.mode, sp: +(H.sp || 0).toFixed(2), x: +H.p.x.toFixed(2), z: +H.p.z.toFixed(2), yaw: +H.yaw.toFixed(2) }),
      input: () => L.ctl, keys: () => ({ ...L.keys, kh: L.kh, kt: L.kt, kgo: L.kgo, vt: L.vt }),
      times: { down: DOWN, rise: Rest.RISE }, scrub: (which, t) => this.scrub(which, t),
      // a fixed camera beside ('side') or in front of ('front') the horse, or back to the usual camera (no argument)
      cam: (view, d = 6, h = 1.0, aim = .6) => { S.bk = null; /* round 10: a camera cut snaps the horse's exposure (it eased over 1.5 s: the grey first frame) */ if (!view) { S.shot(this.app.home, 0); return } const sx = Math.sin(H.yaw), cz = Math.cos(H.yaw); const p0 = H.p.clone(), dir = typeof view === 'number' ? [Math.sin(H.yaw + view * Math.PI / 180), Math.cos(H.yaw + view * Math.PI / 180)] : view === 'front' ? [sx, cz] : view === 'back' ? [-sx, -cz] : view === 'left' ? [cz, -sx] : [-cz, sx]; S.shot(() => ({ p: V(p0.x + dir[0] * d, p0.y + h, p0.z + dir[1] * d), l: V(p0.x - (view === 'front' ? 0 : sx * .15), p0.y + aim, p0.z), f: 40, sway: 0 }), 0) },
      // lowest point of the skinned body above the ground (metres; negative = through the ground), and how many vertices are under
      ground: () => { H.group.updateMatrixWorld(true); const pos = H.pos, w = H.wt, j = H.sj, sm = H.sm, n = pos.length / 3; let lo = 9, under = 0; for (let i = 0; i < n; i++) { let x = 0, y = 0, z = 0; for (let k = 0; k < 4; k++) { const ww = w[i * 4 + k]; if (!ww) continue; v.set(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]).applyMatrix4(sm[j[i * 4 + k]]); x += v.x * ww; y += v.y * ww; z += v.z * ww } const g = y - height(x, z); if (g < lo) lo = g; if (g < -.01) under++ } return { lowest: +lo.toFixed(3), under } },
    };
  }
  // ---- for tests and frame captures: the pose at time t of the lying down ('down') or getting up ('up')
  // the first call for a (which, t) plays the 0.6 s before t and stops there, so mane and tail arrive with the motion; calling it again with the same t snaps exactly
  scrub(which, t) { const H = this.H, c = which === 'down' ? 'liedown' : 'rise', d = H.clips[c].d, k = which + t, ph = clamp(t / d, 0, .9999), again = this._sk === k; this._sk = k;
    this.state = which === 'down' ? 'down' : 'rise'; this.early = this.rev = false; this.want = null; this.t = again ? t : Math.max(0, t - .6); if (!again) H._hi = 0;
    H.layers = [{ c, ph: again ? ph : clamp((t - .6) / d, 0, ph), w: 1, rate: again ? 0 : 1, once: true }]; this.stopPh = again ? null : ph; this.hold = true }
  static get DOWN() { return DOWN } static get RISE() { return RISE }
}
