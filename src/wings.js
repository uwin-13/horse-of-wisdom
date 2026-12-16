// The Wings: feathered wings of moonlight that unfold from the withers.
// Wing space: a = outward, n = up from the wing surface, b = back. Every feather is one instance of one curved strip;
// its place on the arm, its fan angle open and folded, and its size live in a small data texture shared by both wings.
import { NOISE } from './glsl.js';
import { U } from './shared.js';
const T = THREE, TAU = Math.PI * 2, SPAWN = 520;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x) };
const rng = s => () => (s = (s * 16807) % 2147483647) / 2147483647, D2 = Math.PI / 180;
const LH = .50, LU = .72, LM = .44, EL = .42; // humerus, forearm, hand, and where the elbow falls along the arm

// t: 0 shoulder, EL elbow, 1 wrist, 2 fingertip. Angles in degrees from straight out, positive toward the tail.
function plumage(q) {
  const R = rng(31), F = [], add = (o) => F.push(o), n = k => Math.max(3, Math.round(k * lerp(.62, 1, (q - .5) * 2)));
  const jit = a => (R() - .5) * a;
  // the fan angle and length of the flight feather that grows at t; coverts follow the same fan
  const fan = t => t >= 1 ? lerp(69, 9, Math.pow((t - 1), 1.12)) : lerp(98, 70, Math.pow(clamp(t, 0, 1), 1.3)), foldA = t => t >= 1 ? lerp(101, 97, t - 1) : lerp(73, 100, Math.pow(clamp(t, 0, 1), .8));
  const span = t => t >= 1 ? lerp(1.0, 1.52, Math.pow(Math.sin(Math.min((t - 1) * 1.22, 1) * Math.PI / 2), 1.2)) * (t > 1.82 ? lerp(1, .90, (t - 1.82) / .18) : 1) : lerp(.70, .99, Math.pow(clamp(t, 0, 1), 1.4));
  // under coverts, seen from below
  const row = (N, t0, t1, r, c, l, w, lay, kind, o = {}) => { for (let i = 0; i < N; i++) { const t = lerp(t0, t1, (i + .5 + jit(.5)) / N), s = span(t); add({ k: kind, t, bo: fan(t) + jit(9) + (o.tw || 0), bf: foldA(t) + jit(8), L: s * l * (1 + jit(.22)), W: w * (1 + jit(.25)), cv: .06 + jit(.10), dr: o.dr ?? .06, r: r + jit(.08), c: c * s + jit(.02), lay: lay + jit(.004), pt: 0, gold: o.gold ? o.gold(t) : 0, br: o.br ?? 1, as: .5 }) } };
  row(n(20), .05, 1.75, .35, .02, .26, .060, -.030, 2); row(n(24), .02, 1.92, .9, .05, .46, .062, -.016, 2);
  // flight feathers, laid the way a bird's are: the outermost primary lowest, each inner one over its neighbour, tertials on top
  const NS = n(20), NP = n(12);
  for (let i = NP - 1; i >= 0; i--) { const f = (i + .5) / NP, t = 1 + f, s = span(t); add({ k: 1, t, bo: fan(t) + jit(1.6), bf: foldA(t) + jit(1), L: s * (1 + jit(.035)), W: lerp(.100, .064, ss(0, .5, f)), cv: lerp(.10, .20, f) + jit(.02), dr: lerp(.12, -.06, f), r: 1, c: 0, lay: -f * .012, pt: lerp(.05, 1, ss(.1, .8, f)), gold: 0, br: lerp(.80, 1.22, Math.pow(f, 1.6)), as: lerp(.42, .25, f) }) }
  for (let i = NS - 1; i >= 0; i--) { const t = lerp(.06, .985, (i + .5) / NS), s = span(t); add({ k: 0, t, bo: fan(t) + jit(2.5), bf: foldA(t) + jit(1.5), L: s * (1 + jit(.06)), W: .084, cv: .10 + jit(.02), dr: .16, r: 1, c: .0, lay: .002 + (NS - i) * .0006, pt: 0, gold: ss(.35, 0, t) * .7, br: .78, as: .42 }) }
  // upper coverts, row over row toward the leading edge
  const G = k => t => ss(.75, -.05, t) * k;
  row(n(42), .02, 1.96, .95, .02, .54, .050, .022, 2, { gold: G(.6), br: .86 }); row(n(44), -.02, 1.96, .72, .015, .38, .043, .034, 2, { gold: G(.75), br: .95 });
  row(n(46), -.06, 1.94, .46, .01, .27, .036, .044, 3, { gold: G(.9), br: 1.08 }); row(n(48), -.08, 1.97, .22, .0, .20, .031, .050, 3, { gold: G(1), br: 1.22 }); row(n(50), -.08, 1.98, .02, -.02, .15, .027, .050, 3, { gold: G(1), br: 1.42, tw: -8 });
  for (let i = 0; i < 4; i++) add({ k: 1, t: 1.06 + i * .045, bo: 22 - i * 6, bf: 88, L: .34 - i * .035, W: .030, cv: .10, dr: .02, r: 0, c: -.02 - i * .012, lay: .056 + i * .004, pt: .6, gold: 0, br: 1.25, as: .35 }); // the thumb
  // scapulars: the mantle that carries the wing into the withers
  for (let j = 0; j < 4; j++) for (let i = 0, N = n(9); i < N; i++) { const u = (i + .5) / N; add({ k: 2, t: lerp(-.20, .36, u) + jit(.03), bo: lerp(112, 88, u) + jit(8), bf: lerp(70, 76, u) + jit(6), L: lerp(.58, .28, j / 3) * (1 + jit(.2)), W: .048 - j * .005, cv: .04, dr: .10, r: lerp(.9, .1, j / 3), c: -.02, lay: .058 + j * .007, pt: 0, gold: 1 - u * .5, br: 1.05, as: .5 }) }
  return F;
}

export class Wings {
  constructor(scene, horse, quality = 1) {
    const q = this.q = clamp(quality, .5, 1), F = this.F = plumage(q), N = this.n = F.length, D = new Float32Array(N * 16), R = this.rnd = rng(77);
    F.forEach((f, i) => { f.sd = R(); D.set([f.k, f.t, f.bo * D2, f.bf * D2, f.L, f.W, f.cv, f.dr, f.r, f.c, f.lay, f.sd, f.pt, f.gold, f.br, f.as], i * 16) }); this.fl = F.filter(f => f.k < 2 && f.t > .5 && f.L > .5);
    const tx = new T.DataTexture(D, 4, N, T.RGBAFormat, T.FloatType); tx.minFilter = tx.magFilter = T.NearestFilter; tx.needsUpdate = true;
    const A = [-1, -.5, 0, .5, 1], S = q < .75 ? 6 : 8, v = [], ix = []; for (let j = 0; j <= S; j++) for (const u of A) v.push(u, Math.pow(j / S, .9), 0); for (let j = 0; j < S; j++) for (let i = 0; i < 4; i++) { const a = j * 5 + i; ix.push(a, a + 1, a + 5, a + 1, a + 6, a + 5) }
    const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setIndex(ix); g.instanceCount = N; this.tris = N * ix.length / 3 * 2;
    // state you can drive
    this.uA = { value: 0 }; this.uP = { value: 0 }; this.uGlow = { value: 1 }; this.phase = 0; this.rate = .62; this.flap = 0; this.raise = 0; this.roll = 0;
    const sh = { uT: U.uT, uP: this.uP, uGlow: this.uGlow, uMoonDir: U.uMoonDir, uD: { value: tx }, uN: { value: N } };
    const mk = s => ({ s, J: [0, 1, 2, 3].map(() => new T.Vector3()), P: new Float32Array(4), u: { ...sh, uS: { value: s }, uM: { value: new T.Matrix4() }, uJ: { value: null }, uPs: { value: null }, uFan: { value: 0 }, uFlex: { value: 0 }, uRev: { value: 0 } } }); this.w = [mk(1), mk(-1)];
    for (const w of this.w) { w.u.uJ.value = w.J; w.u.uPs.value = w.P; w.mesh = new T.Mesh(g, new T.ShaderMaterial({ uniforms: w.u, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, vertexShader: VS, fragmentShader: FS })); w.mesh.frustumCulled = false; w.mesh.visible = false; w.mesh.renderOrder = 6; scene.add(w.mesh) }
    this.at = new T.Vector3(.17, 1.47, .43); this.bone = horse.B.spine_4; this._m = new T.Matrix4(); this._v = new T.Vector3(); this._c = new T.Vector3(); this._n = new T.Vector3(); this.H = horse;
    // sparks that come away from the feather tips
    const M = this.nd = SPAWN * q | 0; this.dA = new Float32Array(M * 4).fill(-99); this.dB = new Float32Array(M * 4); const dg = new T.BufferGeometry(); dg.setAttribute('position', new T.BufferAttribute(new Float32Array(M * 3), 3)); this.atA = new T.BufferAttribute(this.dA, 4); this.atB = new T.BufferAttribute(this.dB, 4); this.atA.setUsage(T.DynamicDrawUsage); this.atB.setUsage(T.DynamicDrawUsage); dg.setAttribute('a', this.atA); dg.setAttribute('b', this.atB); this.di = 0; this.acc = 0; this.shed = 1;
    this.du = { uT: U.uT, uPx: U.uPx, uP: this.uP }; this.dust = new T.Points(dg, new T.ShaderMaterial({ uniforms: this.du, transparent: true, depthWrite: false, blending: T.AdditiveBlending, vertexShader: `attribute vec4 a,b;uniform float uT,uPx;varying vec3 vC;void main(){float s=b.w,t=uT-a.w,g=t/mix(1.4,3.6,s);if(g<0.||g>1.){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=0.;return;}vec3 p=a.xyz+b.xyz*(1.-exp(-t*1.6))/1.6+vec3(sin(t*1.3+s*50.),-.35*t,cos(t*1.1+s*80.))*.14*t;vec4 mv=viewMatrix*vec4(p,1.);float D=-mv.z;vC=mix(vec3(.62,.80,1.),vec3(1.,.88,.66),step(.82,fract(s*11.3)))*smoothstep(0.,.08,g)*pow(1.-g,1.5)*(1.2+3.*step(.88,fract(s*23.)))*(.6+.4*sin(t*7.+s*70.));gl_Position=projectionMatrix*mv;gl_PointSize=uPx*clamp((26.+30.*fract(s*31.))/max(D,.5),1.9,24.);}`, fragmentShader: `varying vec3 vC;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vC*(exp(-d*d*5.)*.5+exp(-d*d*30.)*1.4)*smoothstep(1.,.7,d),1.);}` })); this.dust.frustumCulled = false; this.dust.visible = false; this.dust.renderOrder = 7; scene.add(this.dust);
  }
  get visible() { return this.w[0].mesh.visible }
  // joints and surface angles for one wing
  pose(w) {
    const A = this.uA.value, k = 1 - A, up = ss(0, .62, A), arm = ss(.04, .80, A), hand = ss(.10, .74, A), fan = ss(.26, 1, A), ph = this.phase, f = this.flap * fan, lag = (a) => Math.sin(ph - a), ris = Math.max(0, Math.cos(ph - .35)); // ris: how hard the wing is rising
    const fx = f * ris * .30, r = this.raise * fan, b = this.roll * w.s * fan;
    const h = lerp(66, 24, arm) + fx * 34, u = lerp(-68, -22, arm) - fx * 52, m = lerp(80, 5, hand) + fx * 62;
    const p0 = lerp(-1.10, .30 + r * .62 + b * .5, up) + f * .60 * lag(0), p1 = lerp(-1.32, .16 + r * .74 + b, up) + f * (.60 * lag(0) + .24 * lag(.6)), p2 = lerp(-1.55, .05 + r * .86 + b * 1.2, up) + f * (.60 * lag(0) + .24 * lag(.6) + .34 * lag(1.2));
    const J = w.J, set = (o, i, L, a, p) => o.set(i.x + Math.cos(a * D2) * Math.cos(p) * L, i.y + Math.cos(a * D2) * Math.sin(p) * L, i.z + Math.sin(a * D2) * L); J[0].set(0, 0, 0); set(J[1], J[0], LH, h, p0); set(J[2], J[1], LU, u, p1); set(J[3], J[2], LM, m, p2);
    w.P[0] = p0; w.P[1] = (p0 + p1) / 2; w.P[2] = (p1 + p2) / 2; w.P[3] = p2; w.u.uFan.value = fan * (1 - fx * .42); w.u.uFlex.value = -f * .34 * Math.cos(ph - 1.0) + fan * .10 * (1 - f * .4);
  }
  reset() { this.uA.value = this.uP.value = 0; this.uGlow.value = 1; this.phase = this.flap = this.raise = this.roll = 0; this.rate = .62; this.shed = 1; this.acc = 0; this.last = -99; this.dA.fill(-99); this.atA.needsUpdate = true; for (const w of this.w) w.mesh.visible = false; this.dust.visible = false } // gone, at once
  // a point on flight feather f, in world space (the same sum the shader does)
  tip(w, f, v, o) {
    const t = f.t, J = w.J, i = t < EL ? 0 : t < 1 ? 1 : 2, k = t < EL ? t / EL : t < 1 ? (t - EL) / (1 - EL) : t - 1, a = J[i], b = J[i + 1], ps = lerp(w.P[i], w.P[i + 1], k), fn = w.u.uFan.value, be = lerp(f.bf, f.bo, fn) * D2, L = f.L * lerp(.80, 1, fn), c = Math.cos(be), s = Math.sin(be), pl = f.cv * L * v * v, al = f.c + L * v, up = L * v * v * (w.u.uFlex.value * t * .5 - f.dr), aa = c * al - s * pl;
    o.set(lerp(a.x, b.x, k) + aa * Math.cos(ps) - up * Math.sin(ps), lerp(a.y, b.y, k) + aa * Math.sin(ps) + up * Math.cos(ps), lerp(a.z, b.z, k) + s * al + c * pl); o.x *= w.s; o.z *= -1; return o.applyMatrix4(w.u.uM.value);
  }
  update(dt, t, cam) {
    const on = this.uP.value > .002; this.phase = (this.phase + dt * this.rate * TAU) % (TAU * 64); const H = this.H, C = cam || this.camera; let alive = false;
    for (const w of this.w) { w.mesh.visible = on; if (!on) continue; this.pose(w); w.u.uM.value.copy(H.sm[this.bone]).multiply(this._m.makeTranslation(this.at.x * w.s, this.at.y, this.at.z)); if (C) { const c = this._c.copy(w.J[2]); c.x *= w.s; c.z *= -1; c.applyMatrix4(w.u.uM.value); const p = w.P[2], n = this._n.set(-Math.sin(p) * w.s, Math.cos(p), 0).transformDirection(w.u.uM.value), d = this._v.copy(C.position).sub(c), l = d.length(), s = n.dot(d) / l; if (s > .04) w.u.uRev.value = 0; else if (s < -.04) w.u.uRev.value = 1; w.d = l } }
    if (on && C) { const f = this.w[0].d > this.w[1].d; this.w[0].mesh.renderOrder = f ? 6 : 6.1; this.w[1].mesh.renderOrder = f ? 6.1 : 6 }
    if (on && H.sm && this.shed > 0) { this.acc += dt * this.nd * .34 * this.shed * this.uP.value * (.25 + .75 * this.uA.value); const R = this.rnd, v = this._v; while (this.acc > 1) { this.acc--; const w = this.w[R() < .5 ? 0 : 1], f = this.fl[R() * this.fl.length | 0]; this.tip(w, f, .55 + .45 * Math.sqrt(R()), v); const i = this.di * 4; this.di = (this.di + 1) % this.nd; this.dA[i] = v.x; this.dA[i + 1] = v.y; this.dA[i + 2] = v.z; this.dA[i + 3] = t - R() * dt; this.dB[i] = (R() - .5) * .5; this.dB[i + 1] = -.1 - R() * .3; this.dB[i + 2] = (R() - .5) * .5; this.dB[i + 3] = R(); this.last = t } this.atA.needsUpdate = this.atB.needsUpdate = true }
    this.dust.visible = on || t - (this.last ?? -99) < 3.6;
  }
}

// ---- a flight, start to finish. It leaves from where the horse stands and comes back to the same spot and heading.
// api: height(x,z) required. Optional: side (1 turns left, -1 right), size (1 is about 300 m of path), top (metres),
// speed (m/s aloft), after() called as the landing run ends (hand the camera back there), cue(name) for sound.
export async function flight(app, S, H, W, api) {
  const hgt = api.height, side = api.side || 1, size = api.size || 1, big = Math.max(1, size * .9), top = api.top ?? 30, vAir = api.speed || 13.5, cue = api.cue || (() => { }), V3 = () => new T.Vector3();
  const OUT = 27 * big, IN = 29 * big, TURN = 96 * size, HALF = OUT + IN + TURN, LEN = HALF * 2, N = 720, ds = LEN / N, X = new Float32Array(N + 1), Z = new Float32Array(N + 1), TH = new Float32Array(N + 1), p0 = H.p.clone(), yaw0 = H.yaw;
  // two straights and two eased half turns close on themselves whatever the sizes are
  const I = x => x * x * x * (1 - x * .5), E = u => { u = clamp(u, 0, 1); const a = .28, k = 1 / (1 - a); return k * (u < a ? a * I(u / a) : u <= 1 - a ? a / 2 + u - a : (1 - a) - a * I((1 - u) / a)) }, turn = s => Math.PI * (E((s - OUT) / TURN) + E((s - OUT - HALF) / TURN));
  for (let i = 0, x = 0, z = 0; i <= N; i++) { TH[i] = yaw0 + side * turn(i * ds); X[i] = x; Z[i] = z; const m = yaw0 + side * turn((i + .5) * ds); x += Math.sin(m) * ds; z += Math.cos(m) * ds } const ex = X[N], ez = Z[N]; for (let i = 0; i <= N; i++) { X[i] -= ex * i / N; Z[i] -= ez * i / N }
  const at = (A, s) => { const f = clamp(s / ds, 0, N - 1e-3), i = f | 0; return lerp(A[i], A[i + 1], f - i) };
  const UP = 25 * big, DOWN = LEN - 23 * big, PK = UP + (DOWN - UP) * .46, alt = s => top * ss(UP, PK, s) * ss(DOWN, PK + (DOWN - UP) * .06, s), yAt = s => { const x = p0.x + at(X, s), z = p0.z + at(Z, s), h = hgt(x, z), a = alt(s); return Math.max(lerp(p0.y, h, ss(12, 2, a)) + a, h + Math.min(a, 5)) };
  let s = 0, v = 0, t = 0, g = '', done = false, folding = false, air = 0, bank = 0, pitch = 0, first = true, h = 0; const cam = { p: V3(), l: V3(), f: 46, r: 0, sway: .25 }, cp = V3(), cl = V3(), q = V3();
  // where the camera rides: path fraction, angle from the nose (0 front, 180 behind), distance, height over the horse, lens
  const K = [[0, 38, 6.0, .25, 42], [.07, 62, 6.4, -.25, 46], [.16, 98, 7.6, -.5, 52], [.30, 128, 9.0, 1.6, 52], [.46, 74, 9.6, 2.6, 50], [.60, 46, 9.2, 1.4, 48], [.74, 112, 9.6, 2.4, 50], [.88, 138, 8.2, 1.1, 48], [1, 70, 6.4, .35, 44]], kf = [0, 0, 0, 0];
  const key = u => { let i = 0; while (i < K.length - 2 && u > K[i + 1][0]) i++; const a = K[Math.max(0, i - 1)], b = K[i], c = K[i + 1], d = K[Math.min(K.length - 1, i + 2)], w = clamp((u - b[0]) / (c[0] - b[0]), 0, 1); for (let j = 1; j < 5; j++) kf[j - 1] = .5 * (2 * b[j] + (c[j] - a[j]) * w + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * w * w + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * w * w * w) };
  const gait = (c, f, r) => { if (g !== c) { g = c; H.play(c, f, r) } else H.clip.rate = r };
  H.sp = 0; H.free = true; H.look = null; W.reset(); cue('rise'); const lw = H.lookW || 0, po = H.poise || 0;
  S.tween(1.8, k => { W.uP.value = k; H.lookW = lw * (1 - k); H.poise = po * (1 - k) }); S.wait(1.5).then(() => { cue('unfold'); S.tween(2.7, k => W.uA.value = k, x => x) });
  const e = x => Math.min(1, h * x);
  app.tick = dt => {
    t += dt; const left = LEN - s, va = air > .5 ? lerp(vAir * .86, vAir, ss(0, 60, s - UP)) : 9.4, vt = Math.min(va, Math.sqrt(5.8 * Math.max(left, 0)) + .25); v += clamp(vt - v, -6 * dt, (t < 1 ? 1.2 : 3.4) * dt); s = Math.min(LEN, s + v * dt);
    const yaw = at(TH, s), y = yAt(s), dy = (yAt(Math.min(LEN, s + .7)) - yAt(Math.max(0, s - .7))) / 1.4, kap = (at(TH, Math.min(LEN, s + 1)) - at(TH, Math.max(0, s - 1))) / 2, a = alt(s); h = dt; air += ((a > .12 ? 1 : 0) - air) * e(3);
    bank += (-Math.atan(v * v * kap / 9.8) * lerp(.22, .86, ss(0, 5, a)) - bank) * e(2.2); pitch += (-Math.atan(dy) * .64 + (s > HALF ? -.16 * ss(5, .5, a) * air : 0) - pitch) * e(3.4);
    H.p.x = p0.x + at(X, s); H.p.z = p0.z + at(Z, s); H.p.y = hgt(H.p.x, H.p.z); H.yaw = Math.atan2(Math.sin(yaw), Math.cos(yaw)); H.bank = bank; H.pitch = pitch; H.lift = Math.max(0, y - H.p.y + W.flap * Math.cos(W.phase) * .20 * ss(.5, 3, a)); H.sp = 0;
    if (a > .25) gait('run', .9, .34); else if (v > 5.6) gait('run', .45, clamp(v / 8.6, .6, 1.1)); else if (v > 2.3) gait('trot', .5, clamp(v / 3.5, .7, 1.35)); else if (v > .3) gait('walk', .5, clamp(v / 1.72, .4, 1.2));
    H.air.set(-Math.sin(H.yaw) * v * .72, .25 - dy * 1.5, -Math.cos(H.yaw) * v * .72); H.tail = .10 * air;
    // beat hard to climb, hold the glide along the top, beat twice to land
    const climb = ss(UP - 9, UP + 4, s) * ss(PK * 1.02, PK * .80, s), land = ss(16, 5, a) * ss(HALF, HALF + 20, s) * ss(DOWN + 5, DOWN - 4, s);
    W.flap += (Math.max(climb, land * .8, .13 * air) - W.flap) * e(1.8); W.rate += ((climb > .2 ? .74 : land > .2 ? .80 : .34) - W.rate) * e(1.6); W.raise += (.42 * ss(2, 10, s) * ss(UP + 6, UP - 2, s) + .30 * land - W.raise) * e(2); W.roll += (clamp(bank * -.22, -.16, .16) - W.roll) * e(2);
    if (!folding && s > DOWN + 3) { folding = true; cue('land'); const a0 = W.uA.value; S.tween(2.5, k => { W.uA.value = a0 * (1 - k) }).then(() => S.tween(2.2, k => { W.uP.value = 1 - k })).then(() => W.reset()); api.after && S.wait(1.2).then(() => api.after()) }
    // the camera flies too, with its own weight, so the horse moves a little in the frame
    key(s / LEN); const an = yaw + side * kf[0] * D2, R = kf[1], cx = H.p.x, cy = H.p.y + H.lift + 1.45, cz = H.p.z, sx = Math.sin(yaw), sz = Math.cos(yaw); q.set(cx + Math.sin(an) * R, cy + kf[2], cz + Math.cos(an) * R); q.y = Math.max(q.y, hgt(q.x, q.z) + .75); if (first) { cp.copy(q); cl.set(cx, cy, cz); first = false }
    cp.x += sx * v * dt * .82; cp.z += sz * v * dt * .82; cp.lerp(q, 1 - Math.exp(-dt * 5)); cl.x += sx * v * dt * .9; cl.z += sz * v * dt * .9; q.set(cx + sx * .5, cy + .25 * air, cz + sz * .5); cl.lerp(q, 1 - Math.exp(-dt * 7)); cp.y = Math.max(cp.y, hgt(cp.x, cp.z) + .7); cam.p.copy(cp); cam.l.copy(cl); cam.f = kf[3] + (S.cam.aspect < 1 ? 8 : 0); cam.r = bank * .16 * air;
    if (left < .03) done = true;
  };
  app.tick(0); S.shot(() => cam, 2.6); await S.until(() => done); H.play('idle', .7); app.tick = null; H.p.copy(p0); H.yaw = yaw0; H.lift = 0; H.air.set(0, 0, 0); H.free = false; H.tail = 0; await S.until(() => W.uP.value < .003);
}

const VS = `uniform sampler2D uD;uniform float uN,uS,uFan,uFlex,uRev;uniform vec3 uJ[4];uniform float uPs[4];uniform mat4 uM;varying vec2 vU;varying vec3 vN,vW;varying vec4 vA,vB,vC;
void main(){int id=uRev>.5?int(uN)-1-gl_InstanceID:gl_InstanceID;vec4 d0=texelFetch(uD,ivec2(0,id),0),d1=texelFetch(uD,ivec2(1,id),0),d2=texelFetch(uD,ivec2(2,id),0),d3=texelFetch(uD,ivec2(3,id),0);
 float t=d0.y,u=position.x,v=position.y,E=${EL};int i=t<E?0:t<1.?1:2;float k=t<E?t/E:t<1.?(t-E)/(1.-E):t-1.;vec3 bone=mix(uJ[i],uJ[i+1],k);float ps=mix(uPs[i],uPs[i+1],clamp(k,0.,1.));
 vec3 A=vec3(cos(ps),sin(ps),0.),N=vec3(-sin(ps),cos(ps),0.),B=vec3(0.,0.,1.);
 // the front edge of the arm runs straight from shoulder to wrist; rows of coverts fill the skin between
 vec3 lead=mix(uJ[0],uJ[2],t)-B*.055*sin(clamp(t,0.,1.)*3.14);vec3 ro=t<1.?mix(lead,bone,d2.x):bone-B*(1.-d2.x)*.05;
 float be=mix(d0.w,d0.z,uFan),L=d1.x*mix(.80,1.,uFan),W=d1.y*mix(.86,1.,uFan);vec3 D=cos(be)*A+sin(be)*B,Q=-sin(be)*A+cos(be)*B;
 float fx=uFlex*max(t,0.)*.5-d1.w;vec3 p=ro+N*d2.z+D*(d2.y+L*v)+Q*d1.z*L*v*v+N*L*v*v*fx;vec3 tn=normalize(D+Q*2.*d1.z*v+N*2.*v*fx);vec3 sd=normalize(Q-tn*dot(Q,tn)),nn=cross(tn,sd);if(dot(nn,N)<0.)nn=-nn;
 float x=(u<0.?u*d3.w*2.:u*(2.-d3.w*2.))*W;p+=sd*x+nn*(x*.16-abs(u)*u*u*0.-u*u*W*.16);nn=normalize(nn-sd*(.16-.32*u));
 vec3 m=vec3(p.x*uS,p.y,-p.z),mn=vec3(nn.x*uS,nn.y,-nn.z);vW=(uM*vec4(m,1.)).xyz;vN=mat3(uM)*mn;vU=vec2(u,v);vA=vec4(d0.x,t,d2.w,x);vB=d3;vC=vec4(L,W,d2.z,0.);vec4 mv=viewMatrix*vec4(vW,1.);gl_Position=projectionMatrix*mv;
 // folded, the wing lies on a body that moves: lend it a few centimetres of depth so the flank never shows through
 mv.xyz*=1.-mix(.13,.015,uFan)/max(length(mv.xyz),.5);vec4 q=projectionMatrix*mv;gl_Position.z=q.z/q.w*gl_Position.w;}`;

const FS = `varying vec2 vU;varying vec3 vN,vW;varying vec4 vA,vB,vC;uniform float uT,uP,uGlow;uniform vec3 uMoonDir;${NOISE}
void main(){float u=vU.x,v=clamp(vU.y,0.,1.),k=vA.x,sd=vA.z,L=vC.x,x=vA.w,al=v*L,au=abs(u);vec3 V=cameraPosition-vW;float D=length(V);V/=D;
 // outline: round for coverts and secondaries, drawn out and notched for the primaries
 float tipv=mix(.80,.58,vB.x);if(k>1.5)tipv=.42;float pr=smoothstep(0.,k>1.5?.22:.10,v+.02)*pow(max(1.-pow(max(v-tipv,0.)/(1.-tipv),mix(2.2,1.7,vB.x)),0.),k>1.5?.8:.55);pr*=1.-.34*vB.x*smoothstep(.36,.62,v)*(u<0.?1.3:.8);
 float barb=al-abs(x)*1.25;float sp=vn(vec2(barb*34.+sd*70.,sd*40.+(u<0.?3.:9.)));float nt=pow(smoothstep(.62,.95,sp),1.5);pr*=1.-.30*nt*smoothstep(.2,.9,v);float fr=vn(vec2(barb*(k>1.5?150.:110.),sd*33.+(u<0.?1.:5.)));pr-=(k>1.5?.20:.07)*fr*smoothstep(.15,.7,v);
 float e=pr-au,aa=fwidth(au)*1.2+.02;float a=smoothstep(0.,aa+(k>1.5?.30:.07),e);if(a<.004)discard;
 float fw=fwidth(barb),fine=clamp(1.-fw*210.,0.,1.),mid=clamp(1.-fw*70.,0.,1.);float b1=vn(vec2(barb*420.,sd*90.+x*20.))*fine+.5*(1.-fine),b2=vn(vec2(barb*130.+sd*9.,x*14.))*mid+.5*(1.-mid);
 float rw=(k<1.5?.0052:.0030)*(1.-.75*v);rw=max(rw,fwidth(x)*.7);float ra=exp(-x*x/(rw*rw))*smoothstep(1.,.85,v)*min(1.,(k<1.5?.0052:.0030)*1.6/rw);
 vec3 n=normalize(vN);float nl=dot(n,uMoonDir),lit=.5+.5*nl,back=pow(max(dot(-V,uMoonDir),0.),3.);if(dot(n,V)<0.)lit=mix(lit,1.-lit,.35);
 float shade=mix(.12,1.,smoothstep(.10,1.,v));if(k>1.5)shade=mix(.10,1.,smoothstep(.28,1.,v));
 float edge=k>1.5?smoothstep(.55,.1,e)*.45:exp(-max(e,0.)*9.);
 vec3 lo=vec3(.046,.072,.145),hi=vec3(.62,.71,.88);vec3 c=mix(lo,hi,shade*(.30+.54*lit*lit)*(.70+.36*b1+.30*b2-.1));c+=vec3(.75,.87,1.)*edge*shade*(.12+.26*lit);c+=vec3(.86,.94,1.)*ra*(.14+.34*lit)*(k<1.5?1.:.38*shade);c+=vec3(.55,.72,1.)*back*(.35*shade+.2*edge);
 c=mix(c,c*vec3(1.42,1.06,.66)+vec3(.030,.014,.0),vB.y*.62);c*=vB.z;
 // light runs out toward the tips and comes apart there
 float out1=smoothstep(.9,2.,vA.y),tp=smoothstep(.60,1.,v)*(k<1.5?1.:.0);float dz=vn(vec2(barb*55.+sd*31.,x*60.-uT*.35));a*=1.-tp*(.35+.40*out1)*smoothstep(.25,.75,dz+tp*.35);{vec2 g=vec2(al,x)*46.,gi=floor(g);float h=h21(gi+sd*57.);vec2 o=g-gi-vec2(h21(gi+3.1),h21(gi+7.7))*.5-.25;c+=vec3(.75,.88,1.)*tp*step(.80,h)*exp(-dot(o,o)*60.)*(.5+.5*sin(uT*3.+h*80.))*1.8*mid;}
 // arriving and leaving: from the shoulder out, through sparks
 float f=uP*1.55-(clamp(vA.y*.5,0.,1.)*.34+v*.16+dz*.30+vn(vec2(sd*60.,al*9.))*.20);if(f<0.)discard;c+=vec3(.6,.82,1.)*pow(smoothstep(.22,0.,f),2.)*1.1;a*=smoothstep(0.,.20,f);
 float op=mix(.92,.62,smoothstep(.2,1.,v)*(k<1.5?1.:.25));a*=op;gl_FragColor=vec4(c*uGlow*a,a);}`;
