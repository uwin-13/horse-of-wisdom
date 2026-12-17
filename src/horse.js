import { NOISE } from './glsl.js';
import { U, rnd } from './shared.js';
import { Hair, HAIR, LIGHTS } from './hair.js';
const T = THREE, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), SC = 1.12;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x) };
const bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));

export class Horse {
  constructor(scene, quality) {
    const D = window.HORSE_DATA, rig = D.rig; this.scene = scene; this.face = D.face;
    // --- mesh (quantised: int16 positions and normals)
    const b = bytes(D.mesh).buffer, nv = D.nv, nf = D.nf; let o = 0; const rd = (A, n) => { const a = new A(b.slice(o, o + n * A.BYTES_PER_ELEMENT)); o += n * A.BYTES_PER_ELEMENT; return a };
    const qp = rd(Int16Array, nv * 3), idx = rd(Uint16Array, nf * 3), qn = rd(Int16Array, nv * 3), qw = rd(Uint8Array, nv * 4), qj = rd(Uint8Array, nv * 4), qr = rd(Uint8Array, nv * 7);
    const pos = Float32Array.from(qp, x => x / 15000), g = new T.BufferGeometry();
    const wt = new Float32Array(nv * 4), r1 = new Uint8Array(nv * 4), r2 = new Uint8Array(nv * 4); for (let i = 0; i < nv; i++) { let s = 0; for (let k = 0; k < 4; k++) s += qw[i * 4 + k]; for (let k = 0; k < 4; k++) { wt[i * 4 + k] = qw[i * 4 + k] / s; r1[i * 4 + k] = qr[i * 7 + k] } for (let k = 0; k < 3; k++) r2[i * 4 + k] = qr[i * 7 + 4 + k] }
    g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(qn, 3, true)); g.setAttribute('skinWeight', new T.BufferAttribute(wt, 4)); g.setAttribute('skinIndex', new T.BufferAttribute(qj, 4)); g.setAttribute('reg', new T.BufferAttribute(r1, 4, true)); g.setAttribute('reg2', new T.BufferAttribute(r2, 4, true)); g.setIndex(new T.BufferAttribute(idx, 1));
    this.pos = pos; this.nrm = qn; this.wt = wt; this.sj = qj; this.idx = idx; this.rg = r1;
    // --- skeleton
    this.bones = rig.bones.map(q => { const B = new T.Bone(); B.name = q.n; B.position.fromArray(q.t); B.quaternion.fromArray(q.r); return B });
    rig.bones.forEach((q, i) => q.p >= 0 && this.bones[q.p].add(this.bones[i])); this.par = rig.bones.map(q => q.p);
    this.B = Object.fromEntries(this.bones.map((q, i) => [q.name, i])); this.ibm = this.bones.map((_, i) => new T.Matrix4().fromArray(rig.ibm, i * 16)); this.jawQ = this.bones[this.B.mouth].quaternion.clone();
    this.skel = new T.Skeleton(this.bones, this.ibm); this.clips = {}; for (const k in rig.clips) { const c = rig.clips[k]; this.clips[k] = { ...c, Q: new Int16Array(bytes(c.q).buffer) }; }
    // --- look
    const fc = D.face, arr = a => new T.Vector3().fromArray(a);
    this.u = { uStar: { value: 0 }, uGone: { value: 0 }, uHover: { value: 0 }, uT: U.uT, uMoonDir: U.uMoonDir, uEye: { value: 0 }, uRes: { value: new T.Vector2(1, 1) }, uLid: { value: .1 }, uEc: { value: arr(fc.c) }, uEo: { value: arr(fc.o) }, uEu: { value: arr(fc.u) }, uDet: { value: this.detail() }, uRel: { value: this.relief() } };
    this.mesh = new T.SkinnedMesh(g, this.coat()); this.mesh.frustumCulled = false; this.mesh.castShadow = this.mesh.receiveShadow = true;
    this.group = new T.Group(); this.group.scale.setScalar(SC); this.mesh.add(this.bones[0]); this.group.add(this.mesh); this.mesh.bind(this.skel, new T.Matrix4()); scene.add(this.group);
    this.hair(quality); this.eyes(); this.constellation();
    // --- state
    this.FOOT = .013; this.lie = 0; this.p = V(); this.yaw = 0; this.layers = [{ c: 'idle', ph: 0, w: 1, rate: 1 }]; this.look = null; this.lookW = 0; this.off = { neck: 0, neckYaw: 0, head: 0, headYaw: 0, roll: 0, jaw: 0, ear: 0, lids: 0 }; this.lk = { y: 0, p: 0 }; this.poise = 0; this.gest = []; this.blink = 2; this.lift = 0; this.air = V(); this.speed = 0; this.steps = []; this.tail = 0; this.so = V();
    this.update(1 / 60, 0, null); for (let i = 0; i < 150; i++) this.simHair(1 / 60, 0, null); this.writeHair();
  }
  // ---- veins and small folds, drawn once as a slope map over the side of the horse. Left half: head, right half: body
  detail() {
    const W = 1024, H = new Float32Array(W * W * 2), R = [{ z0: .93, y0: 1.37, s: .62 }, { z0: -.95, y0: 0, s: 1.9 }];
    const line = (k, pts, w, h, e = .25) => { w *= h > 0 ? 1.35 : 1; h *= h > 0 ? .42 : .8; const r = R[k], p = pts.map(([y, z]) => [(z - r.z0) / r.s * W, (y - r.y0) / r.s * W]), c = [], N = 14; for (let i = 0; i < p.length - 1; i++) { const a = p[Math.max(0, i - 1)], b = p[i], d = p[i + 1], f = p[Math.min(p.length - 1, i + 2)]; for (let j = 0; j < N; j++) { const t = j / N, m = q => .5 * (2 * b[q] + (d[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * d[q] - f[q]) * t * t + (3 * b[q] - a[q] - 3 * d[q] + f[q]) * t ** 3); c.push([m(0), m(1)]) } } c.push(p[p.length - 1]);
      const wp = w / r.s * W, rr = Math.ceil(wp * 2.6); for (let i = 0; i < c.length - 1; i++) { const a = c[i], b = c[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy + 1e-6; for (let y = Math.max(0, Math.min(a[1], b[1]) - rr | 0); y <= Math.min(W - 1, Math.max(a[1], b[1]) + rr); y++) for (let x = Math.max(0, Math.min(a[0], b[0]) - rr | 0); x <= Math.min(W - 1, Math.max(a[0], b[0]) + rr); x++) { const t = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / L, 0, 1), q = Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t) / wp; if (q > 2.6) continue; const u = (i + t) / (c.length - 1), v = h * Math.exp(-q * q) * ss(0, e, u) * ss(1, 1 - e, u), o = k * W * W + y * W + x; if (Math.abs(v) > Math.abs(H[o])) H[o] = v } } };
    // the facial vein and its branches, the vein under the crest, folds at mouth and nostril
    line(0, [[1.722, 1.372], [1.690, 1.368], [1.655, 1.362], [1.625, 1.346], [1.592, 1.318], [1.560, 1.285], [1.535, 1.262]], .0030, .0017); line(0, [[1.662, 1.364], [1.630, 1.385], [1.598, 1.402], [1.568, 1.428]], .0024, .0012); line(0, [[1.625, 1.346], [1.600, 1.355], [1.570, 1.372], [1.540, 1.395]], .0022, .0011); line(0, [[1.592, 1.318], [1.610, 1.290], [1.640, 1.262], [1.662, 1.225]], .0026, .0010);
    line(0, [[1.690, 1.315], [1.692, 1.280], [1.700, 1.240], [1.715, 1.200]], .0026, .0012); line(0, [[1.780, 1.290], [1.800, 1.262], [1.826, 1.246]], .0022, .0009); line(0, [[1.60, 1.402], [1.584, 1.430], [1.575, 1.452]], .0018, .0008);
    for (let i = 0; i < 5; i++) line(0, [[1.500 - i * .010, 1.366 - i * .006], [1.478 - i * .010, 1.366 - i * .007], [1.452 - i * .008, 1.352 - i * .006]], .0016, -.0008 + i * .0001); for (let i = 0; i < 4; i++) line(0, [[1.545 + i * .006, 1.452 - i * .006], [1.535 + i * .005, 1.437 - i * .008], [1.515 + i * .003, 1.430 - i * .010]], .0014, -.0006);
    for (let i = 0; i < 3; i++) line(0, [[1.716 - i * .006, 1.336 + i * .002], [1.712 - i * .006, 1.350 + i * .002], [1.716 - i * .006, 1.364 + i * .002]], .0012, -.0005);
    line(1, [[1.50, .985], [1.42, .93], [1.30, .85], [1.20, .79]], .011, .0030); line(1, [[1.02, .46], [.965, .34], [.945, .20], [.965, .05], [1.00, -.08], [1.04, -.16]], .0065, .0014); line(1, [[.945, .20], [.985, .12], [1.03, .08]], .0045, .0016); line(1, [[.965, .05], [.94, -.04], [.945, -.14]], .0045, .0016);
    line(1, [[1.10, .70], [.98, .675], [.86, .66], [.74, .645], [.62, .635]], .0055, .0024); line(1, [[.90, .62], [.80, .63], [.70, .62]], .0045, .0014); line(1, [[1.02, -.46], [.90, -.50], [.78, -.57], [.66, -.655], [.56, -.71]], .0055, .0024); line(1, [[.84, -.53], [.76, -.50], [.70, -.53]], .004, .0012);
    line(1, [[1.24, .56], [1.16, .52], [1.06, .53], [.98, .52]], .005, .0014); line(1, [[1.34, -.36], [1.22, -.42], [1.12, -.40], [1.02, -.42]], .006, .0014);
    const d = new Uint8Array(W * 2 * W * 2); for (let k = 0; k < 2; k++) { const px = R[k].s / W; for (let y = 1; y < W - 1; y++) for (let x = 1; x < W - 1; x++) { const o = k * W * W + y * W + x, q = (y * W * 2 + k * W + x) * 2; d[q] = clamp(127.5 + (H[o + 1] - H[o - 1]) / (2 * px) * 100, 0, 255); d[q + 1] = clamp(127.5 + (H[o + W] - H[o - W]) / (2 * px) * 100, 0, 255) } for (let i = 0; i < W; i++) for (const o of [i, (W - 1) * W * 2 + i]) { d[(o + k * W) * 2] = d[(o + k * W) * 2 + 1] = 128 } for (let y = 0; y < W; y++) for (const x of [0, W - 1]) { const q = (y * W * 2 + k * W + x) * 2; d[q] = d[q + 1] = 128 } }
    const t = new T.DataTexture(d, W * 2, W, T.RGFormat, T.UnsignedByteType); t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
  }
  // ---- muscle, bone and tendon, finer than the mesh can hold: heights drawn once at load, kept as slopes plus a crease value.
  // Atlas 1024 x 768: the side (z,y) at the left, the breast and the quarters (|x|,y) stacked at the right
  relief() {
    const W = 1024, HH = 768, d = new Uint8Array(W * HH * 4).fill(128), R = { s: { x: 0, y: 0, w: 768, h: 768, u0: -.95, v0: 0, du: 2.05 / 768, dv: 2.05 / 768 }, f: { x: 768, y: 0, w: 256, h: 384, u0: 0, v0: .55, du: .34 / 256, dv: 1.1 / 384 }, r: { x: 768, y: 384, w: 256, h: 384, u0: 0, v0: .55, du: .34 / 256, dv: 1.1 / 384 } };
    for (const k in R) R[k].H = new Float32Array(R[k].w * R[k].h);
    const best = new Float32Array(768 * 768).fill(9), sq = new Float32Array(768 * 768), su = new Float32Array(768 * 768);
    const walk = (k, P, rad, fn) => { const r = R[k], w = r.w, r2 = rad * rad, C = [], N = 4; for (let i = 0; i < P.length - 1; i++) { const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], e = P[Math.min(P.length - 1, i + 2)]; for (let j = 0; j < N; j++) { const t = j / N; C.push([0, 1].map(m => .5 * (2 * b[m] + (c[m] - a[m]) * t + (2 * a[m] - 5 * b[m] + 4 * c[m] - e[m]) * t * t + (3 * b[m] - a[m] - 3 * c[m] + e[m]) * t ** 3))) } } C.push(P[P.length - 1]);
      let x0 = 1e9, x1 = -1, y0 = 1e9, y1 = -1; const nS = C.length - 1; for (let i = 0; i < nS; i++) { const [au, av] = C[i], [bu, bv] = C[i + 1], eu = bu - au, ev = bv - av, l2 = eu * eu + ev * ev + 1e-12, l = Math.sqrt(l2), X0 = Math.max(0, (Math.min(au, bu) - rad - r.u0) / r.du | 0), X1 = Math.min(w - 1, (Math.max(au, bu) + rad - r.u0) / r.du + 1 | 0), Y0 = Math.max(0, (Math.min(av, bv) - rad - r.v0) / r.dv | 0), Y1 = Math.min(r.h - 1, (Math.max(av, bv) + rad - r.v0) / r.dv + 1 | 0); x0 = Math.min(x0, X0); x1 = Math.max(x1, X1); y0 = Math.min(y0, Y0); y1 = Math.max(y1, Y1);
        for (let y = Y0; y <= Y1; y++) for (let x = X0; x <= X1; x++) { const pu = r.u0 + (x + .5) * r.du - au, pv = r.v0 + (y + .5) * r.dv - av; let t = (pu * eu + pv * ev) / l2; t = t < 0 ? 0 : t > 1 ? 1 : t; const qu = pu - eu * t, qv = pv - ev * t, q = qu * qu + qv * qv, o = y * w + x; if (q < best[o] && q < r2) { best[o] = q; sq[o] = eu * pv - ev * pu > 0 ? 1 : -1; su[o] = (i + t) / nS } } }
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const o = y * w + x; if (best[o] < 9) { r.H[o] += fn(Math.sqrt(best[o]), sq[o], su[o]); best[o] = 9 } } };
    const tap = (u, e) => ss(0, e, u) * ss(1, 1 - e, u);
    const flesh = P => ss(.60, .80, P.reduce((a, b) => a + b[1], 0) / P.length); // muscle turns broadly, tendon and bone turn tight
    const edge = (k, P, h, w, s = .007, side = 1, e = .28) => { const m = flesh(P); s *= 1 + 1.5 * m; w *= 1 + .5 * m; e += .12 * m; walk(k, P, w * 3.2, (q, g, u) => { const x = q * g * side; return h * ss(-s, s, x) * Math.exp(-Math.max(x, 0) / w) * ss(w * 3.2, w * 2, x) * tap(u, Math.min(.5, e)) }) }; // a muscle standing proud along one side of a line
    const line = (k, P, h, w, e = .3) => { const m = flesh(P); w *= 1 + .85 * m; h *= 1 - .12 * m; walk(k, P, w * 2.6, (q, g, u) => h * Math.exp(-q * q / w / w) * tap(u, e)) }, bump = (k, u, v, h, w) => walk(k, [[u - .001, v], [u + .001, v]], w * 2.6, q => h * Math.exp(-q * q / w / w));
    // shoulder: the blade against the neck, its spine, triceps, elbow, and the girth behind
    edge('s', [[.47, 1.53], [.58, 1.43], [.68, 1.31], [.78, 1.19], [.82, 1.12]], .0048, .045, .010, -1); line('s', [[.43, 1.46], [.53, 1.35], [.64, 1.24], [.73, 1.16]], .0017, .012, .25); edge('s', [[.385, 1.45], [.365, 1.34], [.365, 1.22], [.395, 1.10], [.44, 1.01], [.49, .94]], .0082, .085, .012, 1, .24);
    edge('s', [[.40, 1.33], [.48, 1.27], [.57, 1.17], [.64, 1.09], [.69, 1.04]], .0050, .038, .009, -1); edge('s', [[.50, 1.12], [.55, 1.06], [.60, .99], [.635, .94]], .0034, .024, .008, -1); edge('s', [[.70, 1.06], [.63, 1.00], [.55, .965], [.48, .97]], .0040, .030, .008, -1);
    line('s', [[.455, 1.03], [.425, .95], [.415, .87]], -.0050, .010, .25); edge('s', [[.36, 1.21], [.24, 1.29], [.10, 1.35], [-.06, 1.39]], .0020, .05, .012, -1, .35); for (let i = 0; i < 5; i++) line('s', [[.335 - i * .040, 1.13 - i * .030], [.315 - i * .040, 1.085 - i * .030], [.330 - i * .040, 1.045 - i * .030]], .0016, .010, .3);
    // forearm, knee, cannon and its tendons
    edge('s', [[.765, 1.10], [.755, 1.02], [.735, .95]], .0040, .03, .008, -1); line('s', [[.705, 1.00], [.665, .87], [.635, .74], [.620, .62]], -.0042, .0075, .2); line('s', [[.635, .92], [.610, .80], [.597, .68]], -.0034, .0065, .25); line('s', [[.665, .95], [.640, .82], [.620, .70]], .0030, .012, .3); edge('s', [[.565, .58], [.60, .574], [.645, .568]], .0026, .018, .005, -1, .2); edge('s', [[.565, .474], [.60, .468], [.64, .470]], .0026, .018, .005, 1, .2);
    line('s', [[.588, .46], [.582, .38], [.575, .30], [.570, .25]], -.0044, .0050, .15); line('s', [[.568, .45], [.562, .37], [.554, .29], [.550, .25]], -.0040, .0045, .15); line('s', [[.577, .45], [.571, .37], [.564, .29]], .0020, .0050, .2); line('s', [[.553, .45], [.547, .37], [.541, .29]], .0026, .0060, .2);
    // ribs under the skin, the last rib, the hollow of the flank and the cord that crosses it
    for (let i = 0; i < 10; i++) { const z = .285 - i * .052, k = .55 + .45 * Math.sin(Math.PI * (i + 1.2) / 11); line('s', [[z + .012, 1.31], [z - .016, 1.20], [z - .022, 1.08], [z - .006, .97], [z + .020, .89]], .00085 * k, .0115, .42) } edge('s', [[-.215, 1.36], [-.262, 1.25], [-.262, 1.14], [-.215, 1.04], [-.13, .96]], .0042, .050, .012, 1, .3);
    line('s', [[-.300, 1.335], [-.315, 1.27], [-.305, 1.20]], -.0050, .028, .4); line('s', [[-.350, 1.335], [-.315, 1.235], [-.285, 1.13], [-.27, 1.04]], .0030, .014, .3); bump('s', -.375, 1.365, .0050, .026); edge('s', [[.20, .865], [.05, .842], [-.12, .872], [-.26, .930]], .0024, .035, .010, 1, .35);
    // quarters: front of the thigh, stifle, the long split, gaskin, hamstring, hock and hind cannon
    edge('s', [[-.385, 1.35], [-.372, 1.24], [-.352, 1.13], [-.345, 1.04], [-.375, .965]], .0042, .060, .022, -1, .35); edge('s', [[-.375, .985], [-.395, .935], [-.440, .885], [-.475, .850]], .0040, .03, .008, -1, .25); bump('s', -.440, .945, .0055, .024); line('s', [[-.475, .985], [-.480, .925], [-.505, .880]], -.0040, .010, .3);
    edge('s', [[-.47, 1.43], [-.515, 1.31], [-.525, 1.20], [-.505, 1.09], [-.475, 1.00]], .0040, .05, .011, -1, .28); edge('s', [[-.600, 1.40], [-.640, 1.28], [-.652, 1.16], [-.642, 1.03], [-.618, .92], [-.605, .83]], .0046, .050, .009, 1, .2); line('s', [[-.605, 1.38], [-.644, 1.27], [-.655, 1.16], [-.645, 1.03], [-.622, .93]], -.0034, .0085, .2); edge('s', [[-.28, 1.43], [-.40, 1.40], [-.52, 1.36], [-.61, 1.33]], .0020, .05, .014, -1, .35);
    edge('s', [[-.500, .915], [-.555, .82], [-.615, .73], [-.675, .63]], .0040, .03, .008, 1, .22); line('s', [[-.640, .80], [-.672, .72], [-.712, .64], [-.742, .585]], -.0062, .0115, .25); line('s', [[-.680, .77], [-.715, .69], [-.765, .605]], .0036, .0090, .25);
    edge('s', [[-.765, .585], [-.735, .535], [-.735, .475]], .0034, .02, .006, 1, .25); edge('s', [[-.660, .535], [-.690, .495], [-.730, .475]], .0028, .02, .006, -1, .25); line('s', [[-.742, .47], [-.750, .38], [-.757, .29], [-.760, .24]], -.0046, .0050, .15); line('s', [[-.768, .47], [-.774, .38], [-.779, .29], [-.781, .24]], -.0040, .0046, .15); line('s', [[-.756, .46], [-.763, .37], [-.768, .28]], .0020, .0050, .2);
    // neck: the long muscle from jaw to shoulder, the groove of the vein under it, the top line of the neck
    edge('s', [[1.06, 1.74], [.97, 1.62], [.87, 1.47], [.80, 1.34], [.775, 1.23]], .0040, .05, .012, 1, .3); line('s', [[1.03, 1.54], [.95, 1.43], [.885, 1.32], [.85, 1.24]], -.0040, .013, .25); edge('s', [[1.00, 1.82], [.86, 1.72], [.72, 1.59], [.60, 1.50]], .0026, .05, .014, -1, .35); line('s', [[.98, 1.885], [.82, 1.81], [.66, 1.69], [.50, 1.57]], -.0026, .016, .3);
    // the breast from the front: neck muscles meeting at the breastbone, two pectorals running down into the forearms
    edge('f', [[.052, 1.52], [.058, 1.38], [.040, 1.28], [.006, 1.205]], .0050, .032, .009, 1, .2); line('f', [[.098, 1.50], [.112, 1.38], [.112, 1.28], [.085, 1.205]], -.0050, .012, .22); edge('f', [[.150, 1.44], [.168, 1.32], [.192, 1.22], [.222, 1.15]], .0042, .035, .010, -1, .25);
    edge('f', [[.008, 1.212], [.060, 1.212], [.118, 1.180], [.165, 1.115], [.188, 1.04], [.196, .96]], .0085, .050, .009, -1, .12); line('f', [[.004, 1.21], [.004, 1.12], [.005, 1.02], [.006, .93]], -.0078, .0120, .25); edge('f', [[.010, .965], [.050, .935], [.090, .915], [.125, .875]], .0060, .032, .008, 1, .2); line('f', [[.050, 1.15], [.085, 1.06], [.125, .97], [.150, .90]], .0030, .022, .3); line('f', [[.030, 1.06], [.075, 1.00], [.115, .935]], -.0024, .009, .3);
    edge('f', [[.196, 1.175], [.205, 1.08], [.215, .99], [.215, .90]], .0046, .032, .009, 1, .22); edge('f', [[.182, 1.180], [.232, 1.178], [.275, 1.13]], .0048, .03, .009, -1, .2); line('f', [[.130, .90], [.138, .80], [.135, .70], [.137, .62]], -.0034, .0070, .25); line('f', [[.188, .92], [.180, .80], [.168, .69], [.162, .61]], .0040, .014, .25); line('f', [[.226, .90], [.208, .79], [.188, .68]], -.0036, .0070, .25);
    // the quarters from behind: the muscles either side of the tail, the long split, hamstrings down to the hock
    const sp = [[.168, 1.39], [.202, 1.30], [.236, 1.20], [.258, 1.10], [.257, 1.00], [.249, .90], [.240, .83]]; line('r', sp, -.0040, .0085, .2); edge('r', sp, .0034, .045, .009, -1, .2); line('r', [[.060, 1.26], [.096, 1.13], [.126, 1.01], [.146, .92]], -.0024, .0110, .3); line('r', [[.003, 1.24], [.003, 1.12], [.003, 1.00]], -.0060, .0120, .25); bump('r', .120, 1.23, .0045, .045);
    line('r', [[.176, .83], [.181, .73], [.186, .64], [.190, .59]], -.0056, .0085, .2); line('r', [[.228, .83], [.224, .73], [.216, .64], [.211, .59]], -.0056, .0085, .2); line('r', [[.203, .80], [.203, .70], [.201, .60]], .0034, .0085, .2);
    for (const k in R) { const r = R[k], w = r.w, h = r.h, H = r.H, at = (x, y) => H[clamp(y, 0, h - 1) * w + clamp(x, 0, w - 1)], bx = Math.max(1, Math.round(.0075 / r.du)), by = Math.max(1, Math.round(.0075 / r.dv));
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const q = ((r.y + y) * W + r.x + x) * 4, c = at(x, y), l = (at(x - bx, y) + at(x + bx, y) + at(x, y - by) + at(x, y + by)) / 4 - c; d[q] = clamp(127.5 + (at(x + 1, y) - at(x - 1, y)) / (2 * r.du) * 160, 0, 255); d[q + 1] = clamp(127.5 + (at(x, y + 1) - at(x, y - 1)) / (2 * r.dv) * 160, 0, 255); d[q + 2] = clamp(127.5 + l * 52000, 0, 255); d[q + 3] = 255 } r.H = null }
    const t = new T.DataTexture(d, W, HH, T.RGBAFormat, T.UnsignedByteType); t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
  }
  coat() {
    const mat = new T.MeshStandardMaterial({ roughness: .62, metalness: 0 }); mat.onBeforeCompile = s => {
      Object.assign(s.uniforms, this.u, { uHS: this.lu3.uHS });
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
        attribute vec4 reg,reg2;varying vec4 vReg;varying vec3 vRg;varying vec3 vRest,vWp,vRn,vAx,vAy,vAz;uniform float uLid;uniform vec3 uEc,uEo,uEu;
        vec3 lidT(vec3 q,float s){float a=reg2.x*uLid,c=cos(a),n=sin(a);vec3 O=uEo*vec3(s,1.,1.),Y=uEu*vec3(s,1.,1.);float o=dot(q,O),y=dot(q,Y);return q+O*(o*c+y*n-o)+Y*(y*c-o*n-y);}`)
        .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>\nfloat sd=position.x<0.?-1.:1.;vRn=objectNormal;if(reg2.x>0.)objectNormal=lidT(objectNormal,sd);`)
        .replace('#include <skinnormal_vertex>', `#include <skinnormal_vertex>\n{mat3 sm=normalMatrix*mat3(skinMatrix);vAx=normalize(sm[0]);vAy=normalize(sm[1]);vAz=normalize(sm[2]);}`).replace('#include <begin_vertex>', `#include <begin_vertex>\nvReg=reg;vRg=reg2.xyz;vRest=position;if(reg2.x>0.){vec3 ec=uEc*vec3(sd,1.,1.);transformed=ec+lidT(position-ec,sd);}`).replace('#include <project_vertex>', '#include <project_vertex>\nvWp=(modelMatrix*vec4(transformed,1.)).xyz;');
      s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_begin>', T.ShaderChunk.lights_fragment_begin.replace('directionalLightShadow.shadowIntensity', 'directionalLightShadow.shadowIntensity*.62')).replace('#include <common>', `#include <common>\nvarying vec4 vReg;varying vec3 vRg;varying vec3 vRest,vWp,vRn,vAx,vAy,vAz;uniform sampler2D uRel;uniform float uStar,uGone,uHover,uT;uniform vec3 uMoonDir,uHS;uniform vec2 uRes;uniform sampler2D uDet;${NOISE}
        float fur(vec3 q){return vn3(q)+.5*vn3(q*vec3(2.1,2.1,1.7)+7.);}`)
        .replace('#include <color_fragment>', `vec3 p=vRest;float gk=-9.,dh=0.;if(uGone>0.){dh=h31(floor(p*760.)+3.);gk=uGone*1.25-(fbm3(p*5.5)*.58+vn3(p*64.)*.13+vn3(p*210.)*.15+dh*.17+(1.-clamp(p.z*.25+.5,0.,1.))*.12);if(gk>0.)discard;}
        float ax=abs(p.x),ao=vReg.z,cv=(vRg.y-.5)*2.;
        // which way the hair lies: down the face, back along the body, down the legs
        float hd=smoothstep(1.02,1.14,p.z+(p.y-1.75)*.35),lg=smoothstep(1.0,.82,p.y);vec3 ad=normalize(mix(mix(vec3(0.,-.32,-.95),vec3(0.,-1.,0.),lg),vec3(0.,-.84,.54),hd)),bd=normalize(cross(vec3(1.,0.,0.),ad));
        vec3 fq=vec3(p.x*420.,dot(p,bd)*420.,dot(p,ad)*62.);float px=length(fwidth(p)),fv=smoothstep(1.1,.25,px*420.)*abs(hd*2.-1.)*abs(lg*2.-1.)*(1.-vReg.y);float f0=fur(fq),nk=smoothstep(.95,.25,px*1700.)*(1.-vReg.y);vec3 nq=fq*vec3(3.7,3.7,2.3)+vec3(vn3(p*70.),vn3(p*70.+7.),0.)*1.6;float f3=nk>.01?fur(nq):.75;fv*=1.-.72*nk;
        float f2k=smoothstep(1.2,.35,px*95.)*abs(hd*2.-1.)*(1.-vReg.y)*smoothstep(.45,.75,p.y),f1=vn3(fq*vec3(.23,.23,.26)+3.)+.5*vn3(fq*vec3(.47,.47,.5)+11.)-.75;vec3 c=vec3(.83,.825,.81);
        // relief: side, breast and quarters, each where the surface faces it
        vec3 rn=normalize(vRn);float ws=smoothstep(.28,.62,abs(rn.x))*(1.-hd),wf=smoothstep(.30,.62,rn.z)*smoothstep(.46,.60,p.z)*(1.-hd)*smoothstep(1.62,1.50,p.y),wr=smoothstep(.22,.55,-rn.z)*smoothstep(-.38,-.52,p.z);
        vec4 rs=texture2D(uRel,vec2(clamp((p.z+.95)/2.05,.002,.998)*.75,clamp(p.y/2.05,.002,.998))),rf=texture2D(uRel,vec2(.75+clamp(ax/.34,.006,.994)*.25,clamp((p.y-.55)/1.1,.004,.996)*.5)),rr=texture2D(uRel,vec2(.75+clamp(ax/.34,.006,.994)*.25,.5+clamp((p.y-.55)/1.1,.004,.996)*.5));
        rs=(rs-.5)*2.;rf=(rf-.5)*2.;rr=(rr-.5)*2.;float cr=clamp((rs.b*ws+rf.b*wf+rr.b*wr)/max(1.,ws+wf+wr),-1.,1.);
        // dapples: small pale rounds with a soft light heart in a fine grey net, strongest on rump, belly and shoulder
        vec2 wq=vec2(p.z*21.+ax*(20.*smoothstep(-.42,-.62,p.z)-20.*smoothstep(.55,.80,p.z)),p.y*22.)+vec2(vn3(p*9.),vn3(p*9.+5.))*2.0+(ax>.02?sign(p.x)*7.:0.),wi=floor(wq);float wd=9.,wk=0.;for(int i=-1;i<2;i++)for(int j=-1;j<2;j++){vec2 k=wi+vec2(i,j),o=vec2(h21(k),h21(k+3.7))*.66+.17;float e=length((k+o-wq)*vec2(1.,.9+.25*h21(k+2.1)))/(.80+.45*h21(k+9.));if(e<wd){wd=e;wk=h21(k+5.3);}}
        float dm=max(max(smoothstep(.40,.12,length((p.zy-vec2(-.52,1.24))*vec2(1.,1.1))),.85*smoothstep(.46,.10,length((p.zy-vec2(.0,1.00))*vec2(.85,1.5)))),.80*smoothstep(.30,.06,length((p.zy-vec2(.56,1.20))*vec2(1.,.9))))*smoothstep(.62,.80,p.y)*(1.-hd)*(.62+.38*smoothstep(.25,.6,vn3(p*4.+3.)));
        float sp=smoothstep(.46,.25,wd)*smoothstep(.12,.55,wk);c=mix(c,vec3(.58,.595,.635),dm*.36*(1.-sp));c=mix(c,vec3(.97,.965,.95),dm*sp*(.22+.30*smoothstep(.30,.0,wd)));
        float rl=(vRg.z-.5)*2.*hd;c=mix(c,vec3(.30,.305,.325),clamp(-rl,0.,1.)*.46);c=mix(c,vec3(.93,.92,.90),clamp(rl,0.,1.)*.6);
        float leg=smoothstep(.86,.36,p.y);c=mix(c,vec3(.42,.43,.46),smoothstep(.92,.66,p.y)*.35);c=mix(c,vec3(.085,.085,.098),leg*.88);
        float mz=length((p.yz-vec2(1.432,1.462))*vec2(.92,1.))+(vn3(p*38.)-.5)*.018;c=mix(c,vec3(.30,.29,.30),smoothstep(.185,.075,mz)*.62);c=mix(c,vec3(.105,.098,.105),smoothstep(.112,.030,mz)*.86);
        float ed=length(vec3(ax-.108,p.y-1.748,p.z-1.345)*vec3(.6,1.15,.85));c=mix(c,vec3(.34,.335,.35),smoothstep(.062,.022,ed)*.55);
        c=mix(c,vec3(.48,.47,.48),hd*smoothstep(.02,-.5,cv)*.5);
        c=mix(c,vec3(.36,.335,.335),vReg.w*.75);c=mix(c,vec3(.10,.092,.092),vReg.x);
        c*=.90+.10*f0*mix(1.,fv,.7)+.10*(fbm3(p*6.)-.5)+.028*f1*f2k;c*=1.+.34*(f3-.75)*nk;c=mix(c,vec3(.030,.027,.031),vReg.y*.94);
        c*=mix(.30,1.,smoothstep(.05,.92,ao))*(1.+clamp(cv,-.8,.8)*mix(.10,.34,hd))*(1.-.22*max(cr,0.)+.08*max(-cr,0.));diffuseColor.rgb=max(c,0.);`)
        .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        {reflectedLight.directSpecular*=1.-.85*vReg.y*smoothstep(.8,2.2,length(vViewPosition));float q=vReg.z,mo=dot(normal,(viewMatrix*vec4(uMoonDir,0.)).xyz);reflectedLight.directDiffuse*=mix(1.,.44,smoothstep(0.,.6,mo));reflectedLight.directSpecular*=smoothstep(.12,.75,q);reflectedLight.directDiffuse*=mix(.35,1.,smoothstep(.05,.55,q));reflectedLight.indirectDiffuse*=mix(.45,1.,q);}`)
        .replace('#include <roughnessmap_fragment>', `float roughnessFactor=mix(.60,.36,max(vReg.y,smoothstep(.06,.03,length(vRest.yz-vec2(1.432,1.462)))*.6));`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        vec3 n0=normal;{vec3 G=vec3(0.);float side=smoothstep(.25,.6,abs(vRn.x));vec2 hu=(p.zy-vec2(.93,1.37))/.62,bu=(p.zy-vec2(-.95,0.))/1.9;bool ih=hd>.5;vec2 uv=ih?hu:bu;vec2 gx=dFdx(p.zy),gy=dFdy(p.zy);float k=ih?1./.62:1./1.9;vec2 sl=(textureGrad(uDet,vec2((clamp(uv.x,.002,.998)+(ih?0.:1.))*.5,clamp(uv.y,.002,.998)),gx*k*vec2(.5,1.),gy*k*vec2(.5,1.)).rg-.5)*2.55*smoothstep(0.,.12,abs(hd-.5));G+=vec3(0.,sl.y,sl.x)*side*(1.-vReg.x);
        float sx=p.x<0.?-1.:1.;G+=(vec3(0.,rs.g,rs.r)*ws+vec3(rf.r*sx,rf.g,0.)*wf+vec3(rr.r*sx,rr.g,0.)*wr)*(127.5/160.);
        if(fv>.01){const float e=.22;float gu=(fur(fq+vec3(e,0.,0.))-f0)/e*420.,gv=(fur(fq+vec3(0.,e,0.))-f0)/e*420.,gw=(fur(fq+vec3(0.,0.,e))-f0)/e*62.;G+=(vec3(1.,0.,0.)*gu+bd*gv+ad*gw)*.00034*fv;}
        if(nk>.01){const float e=.24;float gu=(fur(nq+vec3(e,0.,0.))-f3)/e*1554.,gv=(fur(nq+vec3(0.,e,0.))-f3)/e*1554.,gw=(fur(nq+vec3(0.,0.,e))-f3)/e*143.;G+=(vec3(1.,0.,0.)*gu+bd*gv+ad*gw)*.000115*nk;}
        if(f2k>.01){const float e=.30;vec3 gq=fq*vec3(.23,.23,.26)+3.,g2=fq*vec3(.47,.47,.5)+11.;float fe=vn3(gq+vec3(0.,e,0.))+.5*vn3(g2+vec3(0.,e*2.,0.))-.75,fx=vn3(gq+vec3(e,0.,0.))+.5*vn3(g2+vec3(e*2.,0.,0.))-.75;G+=(bd*(fe-f1)+vec3(1.,0.,0.)*(fx-f1))/e*97.*.00052*f2k;} // the lie of the coat, for raking light
        vec3 gv=normalize(vAx)*G.x+normalize(vAy)*G.y+normalize(vAz)*G.z;gv-=n0*dot(gv,n0);gv*=1./max(1.,length(gv)/.95);normal=normalize(n0-gv*(1.-.55*uStar));}`)
        .replace('#include <opaque_fragment>', `vec3 Vd=normalize(vViewPosition);float fr=pow(1.-max(dot(normal,Vd),0.),3.2);
        vec3 ml=(viewMatrix*vec4(uMoonDir,0.)).xyz;vec3 nr=normalize(mix(n0,normal,.35));float rim=pow(1.-max(dot(nr,Vd),0.),2.4)*smoothstep(-.35,.6,dot(nr,ml));
        {vec3 wn=inverseTransformDirection(normal,viewMatrix);outgoingLight+=diffuseColor.rgb*uHS*vec3(.125,.148,.140)*smoothstep(.3,-.8,wn.y)*smoothstep(.1,.5,ao)*smoothstep(1.5,.75,vRest.y)*(1.-hd);} // light off the grass
        outgoingLight+=vec3(.50,.64,.88)*rim*.30*(1.-.8*vReg.y)*mix(.4,1.,ao)+vec3(.9,.93,1.)*fr*uHover*.22;
        outgoingLight*=1.+clamp(dot(normal-n0,normalize(vec3(.50,.78,.30))),-.5,.5)*.70;
        {float L=max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b));outgoingLight/=1.+max(L-.32,0.)*1.1;} // keep form in full moonlight
        if(uStar>.001){vec2 sc=gl_FragCoord.xy/uRes.y;vec3 sp=vec3(.006,.010,.030)+vec3(.03,.085,.21)*smoothstep(.40,.8,fbm(sc*4.+vec2(uT*.06,0.)))+vec3(.22,.07,.16)*pow(smoothstep(.45,.85,fbm(sc*6.+9.-uT*.04)),2.);
          for(int L=0;L<3;L++){float z=L==0?30.:L==1?64.:118.;vec2 gq=sc*z+vec2(uT*(.5-.12*float(L)),float(L)*5.),gi=floor(gq);float hs=h21(gi),h2=h21(gi+1.7);vec2 of=vec2(h21(gi+3.1),h21(gi+7.7))*.7+.15;float sd=length(fract(gq)-of);sp+=mix(vec3(.7,.85,1.),vec3(1.,.88,.7),h2)*step(L==0?.80:.60,hs)*exp(-sd*sd*(L==0?700.:L==1?420.:190.))*(L==0?3.2:1.6*h2*h2+.35)*(.65+.35*sin(uT*4.+hs*60.));}
          sp*=mix(.35,1.,ao);sp+=mix(vec3(.35,.62,1.),vec3(1.,.80,.52),smoothstep(.2,.9,vn3(vRest*2.2+uT*.12)))*(fr*1.9+rim*.5+max(cv,0.)*.30);outgoingLight=mix(outgoingLight,sp,uStar);}
        if(uGone>0.)outgoingLight+=vec3(.42,.64,1.)*pow(smoothstep(-.075,0.,gk),3.)*.42+mix(vec3(.75,.88,1.),vec3(1.,.90,.74),fract(dh*91.))*step(.972,dh)*smoothstep(-.42,-.04,gk)*(.55+.45*sin(uT*5.+dh*900.))*1.1;
        #include <opaque_fragment>`); };
    return mat;
  }
  eyes() {
    const f = this.face, RE = f.r, H = this.B.head, hold = b => { const h = new T.Group(); h.matrixAutoUpdate = false; h.matrix.copy(this.ibm[b]); this.bones[b].add(h); return h }, holder = hold(H); this.lids = []; this.fine = [];
    const eu = { uT: U.uT, uMoonDir: U.uMoonDir, uEye: this.u.uEye, uStar: this.u.uStar, uLid: this.u.uLid, uRE: { value: RE }, ...this.lu3 };
    const em = new T.ShaderMaterial({ uniforms: eu, vertexShader: `varying vec3 vN,wp,vL,vC;void main(){vL=normal;vN=normalize(mat3(modelMatrix)*normal);vec4 w=modelMatrix*vec4(position,1.);wp=w.xyz;vC=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz-position;gl_Position=projectionMatrix*viewMatrix*w;}`,
      fragmentShader: `varying vec3 vN,wp,vL,vC;uniform vec3 uMoonDir;uniform float uT,uEye,uStar,uLid,uRE;${LIGHTS}${NOISE}void main(){vec3 n=normalize(vN),v=normalize(cameraPosition-wp),lc=normalize(vC);vec3 r=reflect(-v,n);
        vec2 q=vL.zy*uRE*1000.; // millimetres on the eye: x toward the nose, y up
        vec2 qi=q-lc.zy/max(abs(lc.x),.4)*2.6; // the iris lies behind the cornea
        float e=length(qi/vec2(19.5,16.5)),an=atan(qi.y,qi.x),pu=length((qi-vec2(0.,.4))/vec2(12.6,8.6)+vec2(0.,.05*sin(an*3.)));
        float fb=vn(vec2(an*22.,e*5.))*.6+vn(vec2(an*52.,e*9.+4.))*.4;vec3 ir=mix(vec3(.016,.0065,.003),vec3(.080,.034,.013),smoothstep(.2,.85,fb)*smoothstep(.45,.75,e));ir=mix(ir,vec3(.012,.006,.004),smoothstep(.80,1.02,e));
        float nr=smoothstep(2.4,.7,distance(cameraPosition,wp));vec3 li=vec3(0.);for(int i=0;i<3;i++){float d=max(dot(n,uLD[i]),0.);li+=uLC[i]*(.25+.75*d);}ir*=li*.75+uHS*.35;
        vec3 c=mix(vec3(.0012,.0014,.0022),ir,smoothstep(.86,1.16,pu));c=mix(c,vec3(.040,.034,.038)*(li*.5+uHS*.4),smoothstep(1.04,1.22,e));
        float cr=1.-pow(min(abs(q.x)/24.5,1.),2.);float bu=15.4*sqrt(cr)-uLid*25.,bl=-11.4*cr;float sh=smoothstep(-.5,7.5,bu-q.y),sl=smoothstep(-.6,2.2,q.y-bl);c*=mix(.18,1.,sh)*mix(.35,1.,sl);
        float fr=.035+.965*pow(1.-max(dot(n,v),0.),5.);vec3 sky=mix(vec3(.05,.085,.16),vec3(.012,.025,.07),smoothstep(0.,.8,r.y));sky+=vec3(.16,.09,.13)*exp(-abs(r.y)*9.);vec3 sk=mix(vec3(.006,.011,.013),sky,smoothstep(-.05,.07,r.y));
        float lash=smoothstep(.15,.9,sh)*(.55+.45*smoothstep(.2,.6,vn(vec2(q.x*1.9+q.y*.5,3.))+smoothstep(2.,9.,bu-q.y)*.6));
        c+=sk*(fr*1.6+.10)*lash;vec3 cr_=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),cu_=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);vec3 kd=normalize(v*.66+cu_*.52-cr_*.34);float k1=dot(r,kd),kx=dot(r,normalize(vec3(.35,.45,.82)));
        c+=vec3(1.,.985,.94)*mix(smoothstep(.955,.992,k1)*.42,smoothstep(.984,.9925,k1)*1.3,nr)*mix(.75,1.,lash)*smoothstep(0.,.3,sh)+vec3(.55,.68,.95)*smoothstep(.90,.99,k1)*.030+vec3(.6,.72,1.)*smoothstep(.988,.996,kx)*.10*sh+vec3(.9,.95,1.)*pow(max(dot(r,uMoonDir),0.),260.)*2.2*sh;
        vec2 g=floor(r.xy*30.);c+=vec3(.9,.95,1.)*step(.965,h21(g))*smoothstep(.20,.04,length(fract(r.xy*30.)-vec2(h21(g+3.),h21(g+7.))*.5-.25))*smoothstep(.15,.5,r.y)*.30*lash;
        c+=vec3(.55,.65,.80)*smoothstep(1.2,.1,abs(q.y-bl-.7))*smoothstep(1.,.5,abs(q.x)/24.)*.16*nr; // the wet line on the lower lid
        if(uEye>.001){vec2 qg=vL.zy/.60;vec2 gq2=vec2(qg.x,qg.y*1.5);float rr=length(gq2),a=atan(gq2.y,gq2.x);float ar=pow(.5+.5*sin(a*2.-log(rr+.03)*5.2-uT*.5),2.6);float du=fbm(gq2*9.+4.);vec3 gx=mix(vec3(1.,.78,.50),vec3(.22,.42,.95),smoothstep(.02,.55,rr))*(exp(-rr*11.)*1.5+ar*exp(-rr*3.4)*.75*(.25+1.3*du*du));for(int L=0;L<2;L++){vec2 sq=qg*(L==0?26.:54.),si=floor(sq);float hs=h21(si+float(L)*9.);float sd=length(fract(sq)-vec2(h21(si+2.3),h21(si+5.1))*.6-.2);gx+=vec3(.9,.95,1.)*step(.72,hs)*exp(-sd*sd*110.)*(.35+.9*ar)*exp(-rr*.9)*(hs-.6)*3.;}c=mix(c,gx*smoothstep(1.15,.75,length(qg))*mix(.25,1.,sh)*mix(.4,1.,sl),uEye);}
        c+=vec3(.35,.6,1.)*uStar*.5;gl_FragColor=vec4(c,1.);}` });
    const O = V().fromArray(f.o), Y = V().fromArray(f.u), F = V().fromArray(f.f), C = V().fromArray(f.c);
    for (const s of [1, -1]) {
      const g = new T.Group(), m = v => new T.Vector3(v.x * s, v.y, v.z); g.position.copy(m(C)); g.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(m(O).multiplyScalar(s), m(Y), m(F))); holder.add(g);
      const eg = new T.SphereGeometry(RE, 40, 14, 0, 6.2832, 0, .86); eg.rotateZ(-s * Math.PI / 2); const e = new T.Mesh(eg, em); g.add(e);
      // lashes sit on the upper lid and close with it
      const L = [], up = new T.Group(), lo = new T.Group(); g.add(up, lo); const N = 42, at = (u, w) => { const k = clamp(u, 0, 1) * 23, i = Math.min(22, Math.floor(k)), a = lerp(f.lid[i][0], f.lid[i + 1][0], k - i), b = lerp(f.lid[i][1], f.lid[i + 1][1], k - i); return [a, b, Math.sqrt(Math.max(1e-6, (RE + .0018) ** 2 - a * a - b * b))] };
      let gx = 0; for (let i = 0; i < N; i++) { if (i % 3 === 0) gx = (rnd() - .5) * .5; const u = lerp(.10, .90, (i + .5 + (rnd() - .5) * .9) / N), [a, b, h] = at(u), lf = .0235 * Math.sin(Math.PI * clamp(u * .9 + .07, 0, 1)) ** .6 * (.66 + .46 * rnd()), sp = (a / .024) * .80 - .22 + gx * .35 + (rnd() - .5) * .16, dn = .16 + .22 * rnd(), cu = .50 + .22 * rnd(), pts = []; for (let j = 0; j <= 9; j++) { const t = j / 9; pts.push(V(s * (h + lf * (t * .80 - t * t * .24)), b + lf * (-dn * t + cu * t * t), a + lf * sp * (t * .55 + .62 * t * t))) } L.push({ p: pts, w: .00021, c: .07 }) }
      up.add(this.threads(L)); const L2 = []; for (let i = 0; i < 9; i++) { const a = lerp(-.015, .014, (i + .5 + (rnd() - .5) * .5) / 9), b = -.0112 * (1 - (a / .0245) ** 2), h = Math.sqrt((RE + .0018) ** 2 - a * a - b * b), lf = .007 + .008 * rnd(), pts = []; for (let j = 0; j <= 9; j++) { const t = j / 9; pts.push(V(s * (h + lf * t * .62), b - lf * (.55 * t + .22 * t * t), a + lf * (a / .02) * .45 * t)) } L2.push({ p: pts, w: .00013, c: .22 }) } lo.add(this.threads(L2));
      this.lids.push({ s, up, lo, e });
    }
    this.eyeL = this.lids[0].e; this.eyeR = this.lids[1].e;
    // --- whiskers on lips and chin, soft hair inside the ears
    const P = this.pos, N = this.nrm, n = P.length / 3, wh = [], eL = [], eR = [], cand = [], inn = [[], []]; for (let i = 0; i < n; i++) { const y = P[i * 3 + 1], z = P[i * 3 + 2]; if (z > 1.34 && y < 1.50 && this.rg[i * 4 + 1] < 120) cand.push(i); if (y > 1.9 && this.rg[i * 4 + 3] > 12) inn[P[i * 3] > 0 ? 0 : 1].push(i) }
    const pt = i => V().fromArray(P, i * 3), nr = i => V(N[i * 3], N[i * 3 + 1], N[i * 3 + 2]).normalize();
    for (let k = 0; k < 64 && cand.length; k++) { const i = cand[rnd() * cand.length | 0], a = pt(i), d = nr(i), l = .010 + .030 * rnd() ** 2, pts = []; d.x += (rnd() - .5) * .5; d.z += (rnd() - .5) * .5; d.normalize(); for (let j = 0; j <= 5; j++) { const t = j / 5; pts.push(a.clone().addScaledVector(d, l * t).add(V(0, -l * .35 * t * t, 0))) } wh.push({ p: pts, w: .00013, c: .45 }) }
    holder.add(this.threads(wh));
    [[this.B.ear_1_l, 1, inn[0], eL], [this.B.ear_1_r, -1, inn[1], eR]].forEach(([b, s, I, L]) => { const tip = V(s * .075, 2.05, 1.25); for (let k = 0; k < 90 && I.length; k++) { const i = I[rnd() * I.length | 0], a = pt(i), d = nr(i).multiplyScalar(.55).add(V(0, .75, 0)).add(V(s * .25, 0, .45)).add(V((rnd() - .5) * .5, (rnd() - .5) * .3, (rnd() - .5) * .5)).normalize(), l = (.018 + .034 * rnd()) * ss(2.07, 1.98, a.y), pts = []; if (l < .006) continue; const c = V(s * .060, a.y + l, a.z - .005); for (let j = 0; j <= 5; j++) { const t = j / 5; pts.push(a.clone().addScaledVector(d, l * t).lerp(c, .16 * t * t)) } L.push({ p: pts, w: .00026, c: .40 }) } hold(b).add(this.threads(L)) });
  }
  threads(L) { // a handful of single hairs as camera facing ribbons that ride on a bone
    const K = L.length ? L[0].p.length : 2, v = [], tn = [], a = [], ix = []; L.forEach((h, n) => { const o = v.length / 3; for (let j = 0; j < K; j++) { const p = h.p[j], d = h.p[Math.min(K - 1, j + 1)].clone().sub(h.p[Math.max(0, j - 1)]); for (const s of [-1, 1]) { v.push(p.x, p.y, p.z); tn.push(d.x, d.y, d.z); a.push(s, j / (K - 1), h.w, h.c) } if (j) { const i = o + j * 2; ix.push(i - 2, i - 1, i, i - 1, i + 1, i) } } });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setAttribute('tn', new T.Float32BufferAttribute(tn, 3)); g.setAttribute('a', new T.Float32BufferAttribute(a, 4)); g.setIndex(ix);
    this.tm = this.tm || new T.ShaderMaterial({ side: T.DoubleSide, transparent: true, depthWrite: false, uniforms: { uPix: this.hu.uPix, uStar: this.u.uStar, ...this.lu3 }, vertexShader: `attribute vec3 tn;attribute vec4 a;uniform float uPix;varying vec3 vT,wp;varying vec3 vK;void main(){vec4 w=modelMatrix*vec4(position,1.);vT=normalize(mat3(modelMatrix)*tn);vec3 vd=cameraPosition-w.xyz;float d=length(vd);vec3 s=normalize(cross(vT,vd)+1e-6);float r=a.z*1.12*(1.-.8*a.y*a.y),c=max(r,uPix*d*.6);wp=w.xyz+s*a.x*c;vK=vec3(a.y,a.w,min(1.,r/c*1.3)*smoothstep(.055,.15,d));gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,
      fragmentShader: `varying vec3 vT,wp,vK;uniform float uStar;${LIGHTS}${HAIR}void main(){float al=clamp(vK.z,0.,1.);if(al<.02)discard;vec3 t=normalize(vT),v=normalize(cameraPosition-wp),n=normalize(v-t*dot(v,t)+vec3(0.,.3,0.));vec3 c=hairLit(t,n,v,vec3(1.,.97,.95)*vK.y,0.,.7,.5)*mix(.30,1.,smoothstep(.08,.32,vK.y));gl_FragColor=vec4(mix(c,vec3(.4,.65,1.)*.6,uStar),al);}` });
    const m = new T.Mesh(g, this.tm); m.frustumCulled = false; m.renderOrder = 2; this.fine.push(m); return m;
  }

  // ---- the body as points of light, and the constellation it becomes
  constellation() {
    const N = 5200, P = this.pos, I = this.idx, nt = I.length / 3, cum = new Float32Array(nt), a = V(), b = V(), c = V(); let s = 0; for (let i = 0; i < nt; i++) { a.fromArray(P, I[i * 3] * 3); b.fromArray(P, I[i * 3 + 1] * 3); c.fromArray(P, I[i * 3 + 2] * 3); s += b.sub(a).cross(c.sub(a)).length(); cum[i] = s }
    const p = new Float32Array(N * 3), sw = new Float32Array(N * 4), sj = new Float32Array(N * 4), r = new Float32Array(N * 4);
    for (let i = 0; i < N; i++) { const x = rnd() * s; let lo = 0, hi = nt - 1; while (lo < hi) { const m = (lo + hi) >> 1; cum[m] < x ? lo = m + 1 : hi = m } const A = I[lo * 3], B = I[lo * 3 + 1], C = I[lo * 3 + 2]; let u = rnd(), v = rnd(); if (u + v > 1) { u = 1 - u; v = 1 - v } for (let k = 0; k < 3; k++) p[i * 3 + k] = P[A * 3 + k] * (1 - u - v) + P[B * 3 + k] * u + P[C * 3 + k] * v; for (let k = 0; k < 4; k++) { sw[i * 4 + k] = this.wt[A * 4 + k]; sj[i * 4 + k] = this.sj[A * 4 + k] } r.set([rnd(), rnd(), rnd(), rnd()], i * 4) }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('sw', new T.BufferAttribute(sw, 4)); g.setAttribute('sj', new T.BufferAttribute(sj, 4)); g.setAttribute('r', new T.BufferAttribute(r, 4));
    this.cu = { uBT: { value: null }, uCon: { value: new T.Matrix4() }, uK: { value: 0 }, uA: { value: 0 }, uT: U.uT, uPx: U.uPx };
    const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: this.cu,
      vertexShader: `attribute vec4 sw,sj,r;uniform sampler2D uBT;uniform mat4 uCon;uniform float uK,uA,uT,uPx;varying vec3 vC;
      mat4 bm(float i){int s=textureSize(uBT,0).x,j=int(i+.5)*4;int x=j%s,y=j/s;return mat4(texelFetch(uBT,ivec2(x,y),0),texelFetch(uBT,ivec2(x+1,y),0),texelFetch(uBT,ivec2(x+2,y),0),texelFetch(uBT,ivec2(x+3,y),0));}
      void main(){vec4 q=vec4(position,1.);vec3 A=(bm(sj.x)*q*sw.x+bm(sj.y)*q*sw.y+bm(sj.z)*q*sw.z+bm(sj.w)*q*sw.w).xyz;vec3 B=(uCon*vec4(A,1.)).xyz;
        float d=r.x*.45+(1.-clamp(position.y*.5,0.,1.))*.12,k=smoothstep(d,d+.43,uK);float m=k*(1.-k)*4.;vec3 p=mix(A,B,k*k*(3.-2.*k));float an=r.y*6.28+k*5.+uT*.2;
        p+=vec3(cos(an)*(1.5+r.z*4.),sin(an*.7)*(1.+r.w*2.5)+1.2,sin(an)*(1.5+r.z*3.))*m*.9;A+=(r.yzw-.5)*.05;
        vec4 mv=viewMatrix*vec4(p,1.);float D=-mv.z;float tw=.65+.35*sin(uT*(2.+r.y*5.)+r.x*60.);
        vC=mix(vec3(.55,.76,1.),vec3(1.,.86,.64),r.w*r.w)*tw*uA*mix(.42,.62+.6*step(.86,r.z),k);gl_Position=projectionMatrix*mv;gl_PointSize=uPx*(mix(8.5*(.4+r.z)/max(D*.35,.4),(1.7+3.4*pow(r.z,9.)),k)+m*1.6);}`,
      fragmentShader: `varying vec3 vC;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vC*exp(-d*d*4.5)*smoothstep(1.,.7,d)*1.5,1.);}` });
    this.pts = new T.Points(g, m); this.pts.frustumCulled = false; this.pts.visible = false; this.scene.add(this.pts);
    const J = ['head_leaf', 'nose', 'head', 'ear_leaf_l', 'spine_6', 'spine_5', 'spine_4', 'spine_2', 'hips', 'tail_1', 'tail_2', 'tail_3', 'tail_leaf', 'front_humerus_l', 'front_leg_upper_l', 'front_leg_lower_l', 'front_leg_leaf_l', 'front_leg_lower_r', 'front_leg_leaf_r', 'back_leg_lower_l', 'back_leg_ankle_l', 'back_leg_leaf_l', 'back_leg_ankle_r', 'back_leg_leaf_r', 'ribcage_leaf'];
    const E = [[0, 1], [1, 2], [2, 3], [2, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 9], [9, 10], [10, 11], [11, 12], [6, 13], [13, 14], [14, 15], [15, 16], [14, 17], [17, 18], [8, 19], [19, 20], [20, 21], [19, 22], [22, 23], [13, 24], [24, 19]];
    this.cj = J.map(x => this.bones[this.B[x]]); this.ce = E; const jg = new T.BufferGeometry(); jg.setAttribute('position', new T.BufferAttribute(new Float32Array(J.length * 3), 3)); const lg = new T.BufferGeometry(); lg.setAttribute('position', new T.BufferAttribute(new Float32Array(E.length * 6), 3)); lg.setAttribute('e', new T.Float32BufferAttribute(E.flatMap((_, i) => [i / E.length, 0, i / E.length, 1]), 2));
    this.lu = { uA: { value: 0 }, uPx: U.uPx, uT: U.uT };
    this.cjp = new T.Points(jg, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: this.lu, vertexShader: `uniform float uPx,uA,uT;varying float vA;void main(){float i=float(gl_VertexID);vA=smoothstep(0.,1.,uA*2.-i*.04)*(.75+.25*sin(uT*2.+i*3.));gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);gl_PointSize=uPx*(13.+7.*fract(sin(i*12.9)*437.));}`,
      fragmentShader: `varying float vA;void main(){vec2 q=gl_PointCoord-.5;float d=length(q)*2.;float f=exp(-d*d*38.)*2.4+exp(-d*d*6.)*.26+exp(-abs(q.x)*70.)*exp(-abs(q.y)*9.)*.5+exp(-abs(q.y)*70.)*exp(-abs(q.x)*9.)*.5;gl_FragColor=vec4(vec3(.88,.94,1.)*f*vA*smoothstep(1.,.6,d),1.);}` }));
    this.cjl = new T.LineSegments(lg, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: this.lu, vertexShader: `attribute vec2 e;uniform float uA;varying float vA;void main(){vA=smoothstep(e.x,e.x+.25,uA*1.25);gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`, fragmentShader: `varying float vA;void main(){gl_FragColor=vec4(vec3(.42,.60,.95)*.50*vA,1.);}` }));
    for (const o of [this.cjp, this.cjl]) { o.frustumCulled = false; o.visible = false; this.scene.add(o) }
  }
  // ---- motion
  play(c, fade = .6, rate = 1, ph = null) { const L = this.layers[this.layers.length - 1]; if (L.c === c && ph === null) { L.rate = rate; return } this.layers.push({ c, ph: ph ?? 0, w: 0, rate, fade }); if (this.layers.length > 4) this.layers.shift() }
  get clip() { return this.layers[this.layers.length - 1] }
  gesture(kind, n = 2, dur = 1.1) { return new Promise(r => this.gest.push({ kind, n, dur, t: 0, r })) }
  // a pose from a clip at a phase, for one bone
  samp(c, ph, i, Q) { const n = this.bones.length, f = Math.min(.9999, Math.max(0, ph)) * (c.n - 1), a = Math.min(c.n - 2, Math.floor(f)), k = f - a, o = (a * n + i) * 4, D = this._qd || (this._qd = new T.Quaternion()); Q.set(c.Q[o], c.Q[o + 1], c.Q[o + 2], c.Q[o + 3]).normalize(); D.set(c.Q[o + n * 4], c.Q[o + n * 4 + 1], c.Q[o + n * 4 + 2], c.Q[o + n * 4 + 3]).normalize(); return Q.slerp(D, k) }
  // lying down and getting up. this.lie: 0 standing, 1 lying. Getting up plays Mesh2Motion's lay-to-idle as it is (front legs first).
  // Lying down runs the same clip backwards, but each part keeps its own time: a sniff at the grass, the front legs fold,
  // then the hindquarters come down and it settles on its chest. The body is tipped so the knees and hooves stay on the ground.
  liePose(t) {
    const B = this.B, bs = this.bones, n = bs.length, c = this.clips['lay-to-idle'], u = this.lie, A = this._la || (this._la = new T.Quaternion()), C = this._lb || (this._lb = new T.Quaternion());
    const G = this._lg || (this._lg = bs.map(b => { const m = b.name; return /^front_/.test(m) ? 0 : /^(back_leg|tail)/.test(m) ? 1 : /^(spine_5|spine_6|head|ear|nose|mouth)/.test(m) ? 3 : 2 }));
    const X = this._X || (this._X = new T.Vector3(1, 0, 0)), w = ss(0, .07, u), sl = this.clips.sleep, dr = this.droop || 0, sp = (t / sl.d) % 1;
    // the resting pose: Mesh2Motion's sleep (on the chest, legs folded), the head held up at first and drooping as it dozes
    const rest = (i, Q) => this.samp(sl, sp, i, Q), lift = k => { const a = (1 - dr) * k; this.rotM(B.spine_5, X, -.72 * a); this.rotM(B.spine_6, X, -.48 * a); this.rotM(B.head, X, .22 * a) };
    if (this.lieUp) { // getting up: from rest into the clip's own rise, front legs first
      const r = ss(.84, 1, u), ph = .3 + .7 * ss(0, .86, 1 - u); for (let i = 0; i < n; i++) { this.samp(c, ph, i, A); if (r > 0) A.slerp(rest(i, this._lr || (this._lr = new T.Quaternion())), r); bs[i].quaternion.slerp(A, w) } this.lieHip(c, ph, w); if (r > 0) { this.lieHip(sl, sp, r * w); lift(r) } }
    else { // lying down: a sniff at the grass, the front legs fold to kneel, the hindquarters come down (the clip's own, run back), and it settles on its chest
      const sn = ss(0, .14, u), ak = ss(.16, .46, u), hd = sn * (1 - .7 * ak) * (1 - ss(.6, .9, u)), ph = 1 - .38 * ss(.46, .74, u), wb = ss(.44, .56, u), wr = ss(.7, .97, u);
      this.rotM(B.spine_5, X, hd * .55); this.rotM(B.spine_6, X, hd * .42); this.rotM(B.head, X, hd * .30 + Math.sin(t * 2.3) * .05 * sn * (1 - ak));
      for (const sd of ['_l', '_r']) { const k = ak * (sd === '_l' ? 1 : ss(0, .7, ak)); this.rotM(B['front_leg_upper' + sd], X, -.22 * k); this.rotM(B['front_leg_lower' + sd], X, 2.55 * k); this.rotM(B['front_leg_ankle' + sd], X, .55 * k); this.rotM(B['front_leg_foot' + sd], X, .35 * k) }
      for (let i = 0; i < n; i++) { if (G[i] !== 0 && G[i] !== 3 && wb > 0) bs[i].quaternion.slerp(this.samp(c, ph, i, A), wb) } this.lieHip(c, ph, wb);
      const pc = -(this.lieP || 0) * (1 - ss(.5, .7, u)); for (const sd of ['_l', '_r']) this.rotM(B['back_leg_pelvis' + sd], X, pc);
      if (wr > 0) { for (let i = 0; i < n; i++) bs[i].quaternion.slerp(rest(i, A), wr); this.lieHip(sl, sp, wr); lift(wr) } }
    // keep it on the ground: tip the body until the lowest front and hind points touch, then set it down
    const g = this.group; g.position.set(0, 0, 0); g.rotation.set(0, 0, 0); g.updateMatrixWorld(true);
    const L = this._lc || (this._lc = [['front_leg_lower', 'front_leg_ankle', 'front_leg_foot', 'front_leg_leaf'], ['back_leg_lower', 'back_leg_ankle', 'back_leg_foot', 'back_leg_toe', 'back_leg_leaf']].map(a => a.flatMap(m => [B[m + '_l'], B[m + '_r']]).filter(i => i !== undefined)));
    let fy = 1e9, fz = 0, hy = 1e9, hz = 0; for (const i of L[0]) { const e = bs[i].matrixWorld.elements; if (e[13] < fy) { fy = e[13]; fz = e[14] } } for (const i of L[1]) { const e = bs[i].matrixWorld.elements; if (e[13] < hy) { hy = e[13]; hz = e[14] } }
    const th = fz - hz > .3 ? clamp(Math.atan2(fy - hy, fz - hz), -.45, .45) : 0, cs = Math.cos(th), si = Math.sin(th); let lo = 1e9; for (const i of [...L[0], ...L[1]]) { const e = bs[i].matrixWorld.elements; lo = Math.min(lo, e[13] * cs - e[14] * si) }
    this.lieLo = lo; this.lieP = th * w; this.lieY = (-lo + this.FOOT) * w }
  lieHip(c, ph, k) { const f = Math.min(.9999, Math.max(0, ph)) * (c.n - 1), a = Math.min(c.n - 2, Math.floor(f)), j = f - a, P = c.pos, hp = this._lh || (this._lh = V()); hp.set(lerp(P[a * 3], P[a * 3 + 3], j), lerp(P[a * 3 + 1], P[a * 3 + 4], j), lerp(P[a * 3 + 2], P[a * 3 + 5], j)); this.bones[this.B.hips].position.lerp(hp, k) }
  rotM(i, ax, an) { // rotate bone i about a model-space axis
    if (Math.abs(an) < 1e-5) return; const q = this._q1 || (this._q1 = new T.Quaternion()), p = this._q2 || (this._q2 = new T.Quaternion()), d = this._q3 || (this._q3 = new T.Quaternion()); p.identity(); for (let j = this.par[i]; j >= 0; j = this.par[j]) p.premultiply(this.bones[j].quaternion); d.setFromAxisAngle(ax, an); q.copy(p).invert().multiply(d).multiply(p); this.bones[i].quaternion.premultiply(q) }
  update(dt, t, wind) {
    const B = this.B, bs = this.bones, n = bs.length, A = this._qa || (this._qa = new T.Quaternion()), C = this._qb || (this._qb = new T.Quaternion()), hp = this._hp || (this._hp = V()), hq = this._hq || (this._hq = V());
    // blend clips
    let first = true; const Ls = this.layers; for (let li = 0; li < Ls.length; li++) { const L = Ls[li], c = this.clips[L.c]; if (li === Ls.length - 1 && L.w < 1) L.w = Math.min(1, L.w + dt / (L.fade || .5)); if (L.once) L.ph = Math.min(.9999, L.ph + dt / c.d * L.rate); else L.ph = (L.ph + dt / c.d * L.rate) % 1; const w = first ? 1 : ss(0, 1, L.w); const f = L.ph * (c.n - 1), a = Math.min(c.n - 2, Math.floor(f)), k = f - a;
      for (let i = 0; i < n; i++) { const o = (a * n + i) * 4; A.set(c.Q[o], c.Q[o + 1], c.Q[o + 2], c.Q[o + 3]); C.set(c.Q[o + n * 4], c.Q[o + n * 4 + 1], c.Q[o + n * 4 + 2], c.Q[o + n * 4 + 3]); A.normalize(); C.normalize(); A.slerp(C, k); if (first) bs[i].quaternion.copy(A); else bs[i].quaternion.slerp(A, w) }
      hq.set(lerp(c.pos[a * 3], c.pos[a * 3 + 3], k), lerp(c.pos[a * 3 + 1], c.pos[a * 3 + 4], k), lerp(c.pos[a * 3 + 2], c.pos[a * 3 + 5], k)); if (first) hp.copy(hq); else hp.lerp(hq, w); first = false }
    while (Ls.length > 1 && Ls[Ls.length - 1].w >= 1) Ls.shift(); bs[B.hips].position.copy(hp); if (this.lie > 0) this.liePose(t); else this.lieP = this.lieY = 0;
    // look at
    const O = this.off; let ly = 0, lp = 0; if (this.look) { const dx = this.look.x - this.p.x, dz = this.look.z - this.p.z, dy = this.look.y - (this.p.y + 1.85 * SC); let a = Math.atan2(dx, dz) - this.yaw; a = Math.atan2(Math.sin(a), Math.cos(a)); ly = clamp(a, -1.25, 1.25); lp = clamp(Math.atan2(dy, Math.hypot(dx, dz)), -.5, .5) } const kL = 1 - Math.exp(-dt * 2.6); this.lk.y += (ly * this.lookW - this.lk.y) * kL; this.lk.p += (lp * this.lookW - this.lk.p) * kL;
    // gestures: nod, shake, bow, toss
    let gn = 0, gh = 0, gy = 0, gr = 0, lids = O.lids, jaw = O.jaw; for (const G of [...this.gest]) { G.t += dt; const T0 = G.n * G.dur, u = G.t / T0, env = ss(0, .12, u) * ss(1, .84, u), s = Math.sin(G.t / G.dur * 6.283); if (G.kind === 'nod') { const d = (.5 - .5 * Math.cos(G.t / G.dur * 6.283)) * env; gh += d * .42; gn += d * .24; lids = Math.max(lids, d * .5) } else if (G.kind === 'shake') { gy += s * env * .42; gr += s * env * .10; gn += env * .05; lids = Math.max(lids, env * .35) } else if (G.kind === 'bow') { const d = ss(0, .35, u) * ss(1, .62, u); gn += d * .62; gh += d * .42; lids = Math.max(lids, d * .95) } else if (G.kind === 'toss') { gr += Math.sin(G.t * 17) * env * .30; gy += Math.sin(G.t * 17 + .6) * env * .20; gn -= env * .10 } if (u >= 1) { this.gest.splice(this.gest.indexOf(G), 1); G.r() } }
    const X = this._X || (this._X = new T.Vector3(1, 0, 0)), Y = this._Y || (this._Y = new T.Vector3(0, 1, 0)), Z = this._Z || (this._Z = new T.Vector3(0, 0, 1)), br = Math.sin(t * 1.55); const ps = this.poise;
    const nk = O.neck + gn - ps * .20 + br * .006 - this.lk.p * .35, hd = O.head + gh + ps * .30 - this.lk.p * .5 + Math.sin(t * .7) * .012, yw = this.lk.y + O.neckYaw;
    this.rotM(B.spine_5, X, nk * .6); this.rotM(B.spine_6, X, nk * .4); this.rotM(B.head, X, hd); this.rotM(B.spine_5, Y, yw * .36 + gy * .2); this.rotM(B.spine_6, Y, yw * .30 + gy * .35); this.rotM(B.head, Y, yw * .28 + gy + O.headYaw); this.rotM(B.head, Z, gr + O.roll + yw * -.06);
    // ears listen on their own
    const e1 = Math.sin(t * .83) * .5 + Math.sin(t * 2.1 + 1) * .3, e2 = Math.sin(t * .71 + 2) * .5 + Math.sin(t * 1.9) * .3, fl = wind ? wind.at(this.p.x, this.p.z) : 0; this.rotM(B.ear_1_l, Y, (e1 * .28 - ps * .25) * (1 - this.lookW * .5)); this.rotM(B.ear_1_r, Y, (e2 * .28 + ps * .25) * (1 - this.lookW * .5)); this.rotM(B.ear_1_l, X, -O.ear + fl * -.25 + e2 * .06); this.rotM(B.ear_1_r, X, -O.ear + fl * -.25 + e1 * .06); if (this.flick > .01) { this.flick = Math.max(0, this.flick - dt * 2.2); const f = Math.sin(this.flick * 19) * this.flick * .55; this.rotM(this.flickL ? B.ear_1_l : B.ear_1_r, Y, f) }
    const ck = this.ck = lerp(this.ck || 0, this.clip.c === 'eating' ? 1 : 0, 1 - Math.exp(-dt * 3)), chew = Math.max(0, Math.sin(t * 7.5)) * .10 * ck; bs[B.mouth].quaternion.copy(this.jawQ); this.rotM(B.mouth, X, jaw + chew);
    const sw = Math.sin(t * 1.25) * .10 + Math.sin(t * .47 + 1) * .12 + Math.sin(t * 3.4) * .22 * ss(.55, .95, Math.sin(t * .31 + 2)); this.rotM(B.tail_1, Z, sw * .6); this.rotM(B.tail_2, Z, sw); const mv = Math.hypot(this.p.x - (this._px ?? this.p.x), this.p.z - (this._pz ?? this.p.z)), sp2 = this._sv = mv > .8 ? 0 : lerp(this._sv || 0, clamp(mv / Math.max(dt, 1e-4), 0, 12), 1 - Math.exp(-dt * 4)); this._px = this.p.x; this._pz = this.p.z; const lf = ss(1.0, 7, Math.max(sp2, this.air.length())); this.rotM(B.tail_1, X, this.tail + lerp(-.50, .16, lf)); this.rotM(B.tail_2, X, lerp(.10, .12, lf));
    // place
    this.group.position.set(this.p.x, this.p.y + this.lift + (this.lieY || 0), this.p.z); this.group.rotation.set(0, this.yaw, 0, 'YXZ'); if (this.pitch || this.lieP) this.group.rotation.x = (this.pitch || 0) + (this.lieP || 0); if (this.bank) this.group.rotation.z = this.bank; this.group.updateMatrixWorld(true); this.skel.update();
    if (!this.sm) this.sm = bs.map(() => new T.Matrix4()); for (let i = 0; i < n; i++) this.sm[i].multiplyMatrices(bs[i].matrixWorld, this.ibm[i]);
    // blink
    this.blink -= dt; let bl = 0; if (this.blink < .22) bl = Math.sin(clamp(this.blink / .22, 0, 1) * Math.PI); if (this.blink < 0) this.blink = 2.4 + rnd() * 4.5; lids = Math.max(lids, bl);
    const la = lerp(.30, 1, lids); this.u.uLid.value = la; for (const l of this.lids) { l.up.rotation.z = -l.s * la * this.face.la; l.lo.rotation.z = 0 }
    const gone = this.u.uGone.value > .35; for (const l of this.lids) l.e.visible = !gone; for (const m of this.fine) m.visible = !gone;
    // hair
    let ht = Math.min(dt, .05); if (ht > 0) { const st = Math.max(1, Math.round(ht * 90)), so = this.so, l = this._lp || (this._lp = this.p.clone()), dx = this.p.x - l.x, dy = this.p.y - l.y, dz = this.p.z - l.z, j = dx * dx + dz * dz < .6; for (let i = 0; i < st; i++) { const f = j ? (i + 1) / st - 1 : 0; so.set(dx * f, dy * f, dz * f); this.simHair(ht / st, t, wind) } l.copy(this.p); so.set(0, 0, 0); this.writeHair() }
    // footfalls, for sound
    if (!(this.lie > 0)) for (const [k, f] of [[0, 'front_leg_leaf_l'], [1, 'front_leg_leaf_r'], [2, 'back_leg_leaf_l'], [3, 'back_leg_leaf_r']]) { const y = bs[B[f]].matrixWorld.elements[13] - this.p.y - this.lift; const was = this.steps[k]; if (was && was.up && y < .075) { was.up = false; this.onStep && this.onStep(k) } else if (!was) this.steps[k] = { up: false }; else if (y > .13) was.up = true }
    U.uHorse.value.set(this.p.x, this.p.z, this.yaw, this.lift > .5 ? 0 : 1); U.uLie.value = ss(.35, .9, this.lie || 0);
    if (this.pts.visible) { this.cu.uBT.value = this.skel.boneTexture; const M = this.cu.uCon.value, v = this._v || (this._v = V()), jp = this.cjp.geometry.attributes.position, lp2 = this.cjl.geometry.attributes.position; M.copy(this.conM).multiply(this._gi ? this._gi.copy(this.group.matrixWorld).invert() : (this._gi = this.group.matrixWorld.clone().invert())); this.cj.forEach((b, i) => { v.setFromMatrixPosition(b.matrixWorld).applyMatrix4(M); jp.setXYZ(i, v.x, v.y, v.z) }); this.ce.forEach(([a, b], i) => { lp2.setXYZ(i * 2, jp.getX(a), jp.getY(a), jp.getZ(a)); lp2.setXYZ(i * 2 + 1, jp.getX(b), jp.getY(b), jp.getZ(b)) }); jp.needsUpdate = lp2.needsUpdate = true }
  }
  headPos(v) { return v.setFromMatrixPosition(this.bones[this.B.head].matrixWorld) }
  eyePos(v, left) { const e = (left ? this.eyeL : this.eyeR), m = e.matrixWorld.elements, k = (left ? 1 : -1) * .019 / Math.hypot(m[0], m[1], m[2]); return v.set(m[12] + m[0] * k, m[13] + m[1] * k, m[14] + m[2] * k) } // just inside the cornea, so a camera close to it never cuts into the eye
}
Object.assign(Horse.prototype, Hair);
export { clamp, lerp, ss, SC };
