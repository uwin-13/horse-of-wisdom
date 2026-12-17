// The island floats. Under the meadow: layered rock narrowing into the cloud sea, roots and moss hanging from the sod,
// loose stones drifting below, the brook and its thin waterfall from the cove, and small islands out in the haze.
import { NOISE, WORLD, AIR, height, rimR, lookK, brook, brookL, BROOK, COVE, LOOKOUTS, POND } from './glsl.js';
import { U, pick } from './shared.js';
import { EDGE, AN, SEA } from './world.js';
const T = THREE, TAU = Math.PI * 2, AIRU = ['uT', 'uG0', 'uG1', 'uDis', 'uFog', 'uFogW', 'uMoonDir', 'uMoonI', 'uTint', 'uWisp', 'uSnow'];
const hsh = (i, j, s) => { let h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ Math.imul(s, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296 };
const N2 = (x, y, s = 0) => { const i = Math.floor(x), j = Math.floor(y); let f = x - i, g = y - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); const a = hsh(i, j, s), b = hsh(i + 1, j, s), c = hsh(i, j + 1, s), d = hsh(i + 1, j + 1, s); return a + (b - a) * f + (c - a) * g + (a - b - c + d) * f * g };
// periodic in x (period P), for noise that runs around the island without a seam
const NP = (x, y, P, s) => { const i = Math.floor(x), j = Math.floor(y); let f = x - i, g = y - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); const i0 = ((i % P) + P) % P, i1 = (i0 + 1) % P, a = hsh(i0, j, s), b = hsh(i1, j, s), c = hsh(i0, j + 1, s), d = hsh(i1, j + 1, s); return a + (b - a) * f + (c - a) * g + (a - b - c + d) * f * g };
const relief = (a, d, sc = 1) => { const u = a / (Math.PI * 2); const q1 = 2 * NP(u * 34, d / 46 + 3, 34, 21) - 1, q2 = 2 * NP(u * 71 + .5, d / 23, 71, 25) - 1, rg = 1 - q1 * q1, rg2 = 1 - q2 * q2; return sc * (11 * (rg * rg - .35) + 4.5 * (rg2 * rg2 - .35) + 1.6 * (NP(u * 120, d / 11, 120, 22) - .5)) }; // buttresses and gullies, lumps
const sst = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x) };
let sd = 4242; const rl = () => ((sd = (sd * 16807) % 2147483647) / 2147483647); // its own numbers, so nothing else moves

// ---- the shape under the meadow. a: angle (atan2(x, z)), d: metres below the ground's last ring. Returns [x, y, z].
const top = a => { const sx = Math.sin(a), cz = Math.cos(a), R = rimR(sx, cz) + EDGE; return [R, height(sx * R, cz * R)] };
const DEP = a => 105 + 75 * N2(Math.sin(a) * 2.2 + 9, Math.cos(a) * 2.2, 3);
// the rock is laid down in beds, 6 to 16 m thick: each starts with a shelf (facing up, where moss holds), stands as a face,
// and is undercut at its foot, so the next bed begins further in. Beds tilt and wander, stand out more in some places than others.
const BEDS = (() => { const b = [0]; for (let k = 0; b[k] < 260; k++) b.push(b[k] + 6 + 10 * hsh(k, 3, 77)); return b })();
export function bed(a, d) {
  const sx = Math.sin(a), cz = Math.cos(a), dd = d + 3.2 * (N2(sx * 1.6 + 2, cz * 1.6, 41) - .5) * 2 + 1.4 * (N2(sx * 5, cz * 5, 42) - .5);
  let k = 0; while (k < BEDS.length - 2 && BEDS[k + 1] <= dd) k++; const f = Math.min(1, Math.max(0, (dd - BEDS[k]) / (BEDS[k + 1] - BEDS[k]))); return [k, f, BEDS[k + 1] - BEDS[k]];
}
export function side(a, d) {
  const sx = Math.sin(a), cz = Math.cos(a), [R0, y0] = top(a), D = DEP(a), v = Math.min(d / D, 1), cove = Math.exp(-(1 - Math.cos(a - COVE.a)) * 2 / (COVE.w * COVE.w) * .5);
  let k = Math.pow(1 - Math.pow(v, 1.25), 1.2);
  k += .012 * Math.sin(Math.min(d / 3, 1) * Math.PI) * (1 - cove); // the sod rolls over before the rock begins
  const lob = N2(sx * 1.7 + d * .006, cz * 1.7 - d * .004, 11) * .55 + N2(sx * 4.2 - d * .012, cz * 4.2 + d * .010, 12) * .30 + N2(sx * 9 + d * .02, cz * 9, 13) * .15;
  k *= 1 + (.06 + 1.0 * Math.pow(v, 1.6)) * (lob - .5) * 2; // great buttresses, turning slowly with depth, a broken crown of spires at the foot
  const [bk, f, th] = bed(a, d), u = a / TAU, A = th * (.10 + .30 * NP(u * 18 + bk * 3.7, bk * .9, 18, 43)) * (.35 + .65 * NP(u * 47 + bk * 1.3, bk, 47, 44)) * Math.min(1, d / 5) * (1 - .6 * v);
  const ledge = A * (sst(0, .14, f) - sst(.78, 1, f)) + A * .25 * sst(.3, .6, f) * (NP(u * 90, bk * 2.1, 90, 45) - .5); // shelf, face, undercut
  const bx = u * (70 + 40 * hsh(bk, 1, 48)) + bk * .37, bi = Math.floor(bx), bw = sst(.80, 1, bx - bi), blk = (hsh(bi, bk, 49) + (hsh(bi + 1, bk, 49) - hsh(bi, bk, 49)) * bw - .5) * th * .32 * Math.min(1, d / 4) * (1 - .5 * v); // jointed blocks, each standing out its own way
  const crack = Math.pow(1 - Math.abs(2 * NP(u * 64 + bk * 5.3, d / 30, 64, 46) - 1), 6) * Math.min(1, d / 4) * 2.2; // a few deep clefts between blocks
  const rel = relief(a, d) * sst(0, 22, d) * (1 - .5 * cove), r = Math.max(R0 * k + rel * Math.min(1, k * 4) + (ledge + blk - crack) * Math.min(1, k * 5), 1.2);
  return [sx * r, y0 - d, cz * r, lob * .6 + sst(-6, 9, rel) * .4, bk, f];
}

// one material for all rock: beds of grey stone with darker partings, moss on shelves and on what faces up near the top,
// lit by the moon with a cool rim on the far side and a faint glow from the cloud below, so no side goes flat black
const ROCK = (isle) => new T.ShaderMaterial({ uniforms: { ...pick(...AIRU), uAir: { value: isle ? .0036 : .0062 } }, defines: isle ? { ISLE: 1 } : {},
  vertexShader: `attribute vec2 dg,sf;attribute float cv;varying vec3 wp,vN;varying vec2 vG,vS;varying float vC;void main(){vC=cv;vS=sf;vec4 w=modelMatrix*vec4(position,1.);wp=w.xyz;vN=normalize(mat3(modelMatrix)*normal);vG=dg;gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader: `varying vec3 wp,vN;varying vec2 vG,vS;varying float vC;uniform float uAir,uSnow;${NOISE}${WORLD}${AIR}void main(){
    #ifdef ISLE
    float kk=uDis.z*2.6-length(wp.xz-uDis.xy)+(fbm(vec2(atan(wp.x,wp.z)*40.,wp.y*.06))-.5)*170.;if(uDis.z>.01&&kk>0.)discard;float k=-9.;
    #else
    float k=gone(wp.xz);if(k>0.)discard;
    #endif
    float D=distance(wp,cameraPosition),d=vG.x,gr=vG.y,f=vS.y;vec3 n0=normalize(vN),V=normalize(cameraPosition-wp);
    // grain in three dimensions (no stretching round the island), cracks, finer close up
    float nf=1.-smoothstep(40.,240.,D);vec3 q=wp*.16;float f1=vn3(q),f2=vn3(q*2.7+7.),f3=nf>.01?vn3(q*7.9+19.):.5;
    float cr=1.-(1.-smoothstep(.0,.045,abs(vn3(wp*vec3(.11,.05,.11)+3.)-.5)))*nf;
    vec3 bump=(vec3(vn3(q*1.9+31.),vn3(q*1.9+47.),vn3(q*1.9+59.))-.5)*(.5+f3)*nf*(1.-gr);vec3 n=normalize(n0+bump*.9);
    float bedc=fract(vS.x*.618+.3);vec3 rock=mix(vec3(.040,.041,.046),vec3(.085,.080,.076),bedc)*(.55+.70*f1*f1+.35*f2+.30*(f3-.5));rock*=.85+.3*vn(vec2(vS.x*3.1,wp.y*.9+f1*3.));
    rock=mix(rock,vec3(.060,.050,.044),smoothstep(.55,.85,vn3(wp*.02+9.))*.5); // warmer, iron-stained patches
    rock*=mix(1.,.45,smoothstep(.80,1.,f))*mix(.55,1.,cr)*(.55+.6*smoothstep(.15,.75,vC)); // dark under each undercut, in the clefts and gullies
    float up=n0.y,moss=smoothstep(.15,.55,up+(f2-.5)*.4)*(1.-smoothstep(15.,95.,d))+smoothstep(.62,.85,vn3(wp*.35))*.45*(1.-smoothstep(3.,28.,d))+smoothstep(.0,.3,up)*smoothstep(.25,0.,f)*.5*(1.-smoothstep(30.,110.,d));
    vec3 c=mix(rock,vec3(.020,.036,.026)*(.7+.7*f3),clamp(moss,0.,1.)*.85);
    vec3 turf=mix(vec3(.012,.016,.016),vec3(.020,.032,.026),f2);
    #ifdef ISLE
    turf=mix(vec3(.012,.022,.020),vec3(.030,.048,.036),f2);
    #endif
    c=mix(c,turf,gr);
    float ml=dot(n,uMoonDir),lit=max(ml,0.)*.95+pow(max(ml*.5+.5,0.),3.)*.22;float rimL=pow(1.-max(dot(n,V),0.),3.)*(.35+.65*max(dot(-V,uMoonDir)*.5+.5,0.));
    float bel=smoothstep(SEA_+80.,SEA_,wp.y)*max(-n.y*.6+.4,0.);
    c=c*(.30+.25*max(n.y,0.)+.10*f1)+c*vec3(.72,.84,1.)*lit*2.4*uMoonI+vec3(.030,.040,.060)*rimL*uMoonI*RIMK+uFog*.45*bel*vec3(.7,.8,1.)+vec3(.006,.008,.012);
    c=mix(c,vec3(.20,.25,.32)*(.3+.7*max(n.y,0.)),uSnow*.7*smoothstep(.3,.7,n.y));
    float cl=smoothstep(SEA_+30.,SEA_-30.,wp.y+(vn(wp.xz*.05+uT*.02)-.5)*18.);vec3 cc=mix(uFog*.95,uFog*1.25,vn(wp.xz*.04+uT*.01))+vec3(.20,.26,.36)*.25*uMoonI;c=mix(c,cc,cl*.92);
    c=air(c,wp,uAir);c+=ember(k);gl_FragColor=vec4(c,1.);}`.replace(/SEA_/g, '(' + SEA.toFixed(1) + ')').replace(/RIMK/g, isle ? '2.2' : '1.') });

// a little island: a dome of turf on beds of rock that step inward to a ragged foot. o: deep (depth / R), lob (how far the foot
// breaks into spires), skew (the foot leans), na/nt/nj (resolution)
function isleGeo(R, seed, o = {}) {
  const NA = o.na || 96, NT = o.nt || 7, NJ = o.nj || 48, Dp = R * (o.deep || 1.9), LB = o.lob ?? 1, SK = o.skew || 0, BE = o.belly || 1.2, v = [], dg = [], ix = [], sf = [], cv = [];
  const bedsR = []; { let y = 0, k = 0; while (y < Dp + R) { bedsR.push(y); y += R * (.10 + .16 * hsh(k++, seed, 71)) } bedsR.push(1e9) }
  const rad = (a, d) => { const sx = Math.sin(a), cz = Math.cos(a), u = Math.min(d / Dp, 1), au = a / TAU; let k = Math.pow(1 - Math.pow(u, BE), 1.15);
    k *= 1 + (.08 + .95 * LB * Math.pow(u, 1.4)) * (N2(sx * 1.9 + d / R * .3 + seed, cz * 1.9, seed) * .7 + N2(sx * 4.5, cz * 4.5 + d / R * .5, seed + 9) * .3 - .5) * 2;
    const dd = d + R * .08 * (N2(sx * 1.5 + seed, cz * 1.5, seed + 4) - .5) * 2; let b = 0; while (bedsR[b + 1] <= dd) b++; const f = (dd - bedsR[b]) / (bedsR[b + 1] - bedsR[b]), th = bedsR[b + 1] - bedsR[b];
    const A = th * (.12 + .28 * NP(au * 12 + b * 2.3, b, 12, seed + 5)) * (1 - .5 * u), bx = au * 26 + b * .37, bi = Math.floor(bx), bw = sst(.8, 1, bx - bi), blk = (hsh(bi, b + seed, 49) + (hsh(bi + 1, b + seed, 49) - hsh(bi, b + seed, 49)) * bw - .5) * th * .35;
    const r = R * k + (A * (sst(0, .15, f) - sst(.78, 1, f)) + blk * Math.min(1, d / (R * .1))) * Math.min(1, k * 4); return [Math.max(r, R * .02), b, f] };
  const rim0 = a => .88 + .24 * N2(Math.sin(a) * 1.7 + seed, Math.cos(a) * 1.7, seed + 1);
  for (let i = 0; i <= NT + NJ; i++) for (let j = 0; j < NA; j++) {
    const a = j / NA * TAU, sx = Math.sin(a), cz = Math.cos(a), e = rim0(a); let x, y, z, d, g, b = 0, f = 0;
    if (i <= NT) { const t = i / NT, r = R * e * t; x = sx * r; z = cz * r; y = R * .10 * (1 - t * t) + (N2(x * .3 + seed, z * .3, seed + 2) - .5) * R * .07 - (t > .85 ? (t - .85) * R * .25 : 0); d = -1; g = 1 }
    else { d = Dp * Math.pow((i - NT) / NJ, 1.1); const q = rad(a, d); x = sx * q[0] * e + SK * d * .35; z = cz * q[0] * e; y = -R * .04 - d; g = 1 - sst(0, R * .05, d); b = q[1]; f = q[2] }
    v.push(x, y, z); dg.push(Math.max(d, 0), g); sf.push(b + seed, f); cv.push(.45 + .3 * N2(sx * 3 + seed, d * .1, seed + 8)); if (i < NT + NJ) { const k = i * NA + j, l = i * NA + (j + 1) % NA; ix.push(k, l, k + NA, l, l + NA, k + NA) }
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setAttribute('dg', new T.Float32BufferAttribute(dg, 2)); g.setAttribute('sf', new T.Float32BufferAttribute(sf, 2)); g.setAttribute('cv', new T.Float32BufferAttribute(cv, 1)); g.setIndex(ix); g.computeVertexNormals(); if (g.attributes.normal.getY(0) < 0) { ix.reverse(); g.setIndex(ix); g.computeVertexNormals() } return g;
}
// a loose boulder: a lumpy, rounded stone, flatter on top where moss and a little turf hold
function boulderGeo(R, seed) {
  const g = new T.SphereGeometry(1, 44, 30), P = g.attributes.position, n = P.count, dg = [], sf = [], cv = [], N3 = (x, y, z, s) => (N2(x, y, s) + N2(y + 3.1, z, s + 1) + N2(z + 7.7, x, s + 2)) / 3;
  for (let i = 0; i < n; i++) { let x = P.getX(i), y = P.getY(i), z = P.getZ(i), l = .55 + 1.0 * N3(x * 1.1 + seed, y * 1.1, z * 1.1, seed) + .32 * N3(x * 3.1, y * 3.1 + seed, z * 3.1, seed + 5) + .10 * N3(x * 8, y * 8, z * 8 + seed, seed + 9); l += .25 * Math.pow(Math.abs(2 * N3(x * 2.2, y * 2.2, z * 2.2 + seed, seed + 3) - 1), 3); let yy = y * l * (y > 0 ? .55 : 1.2); if (yy > .28) yy = .28 + (yy - .28) * .3; const r = R * l; P.setXYZ(i, x * r, yy * R, z * r); dg.push(Math.max(0, -yy * R) + .5, sst(.35, .7, y) * .8); sf.push(seed + Math.floor((1 - y) * 2.2), .5); cv.push(.5) }
  g.setAttribute('dg', new T.Float32BufferAttribute(dg, 2)); g.setAttribute('sf', new T.Float32BufferAttribute(sf, 2)); g.setAttribute('cv', new T.Float32BufferAttribute(cv, 1)); g.computeVertexNormals(); return g;
}

// the small islands. a: direction from the middle, r: distance, y: height of the turf, R: size. The one marked dark waits for section F.
const DK = LOOKOUTS.find(l => l.name === 'dark'), DKR = 185;
export const ISLES = [
  { a: -125, r: 255, y: 5, R: 16, trees: 5, deep: 2.3, lob: 1.1, fall: 1, belly: 2.2 }, { a: -136, r: 640, y: 58, R: 30, trees: 7, deep: 1.5, lob: .7, belly: 1.6 }, { a: 146, r: 330, y: -15, R: 11, trees: 3, deep: 3.0, lob: 1.4, skew: .25 }, { a: 103, r: 620, y: 40, R: 34, trees: 9, deep: .9, lob: 1.3, belly: 3 },
  { a: -54, r: 430, y: 16, R: 21, trees: 5, deep: 2.0, lob: 1.6, skew: -.2, belly: 2.6 }, { a: 9, r: 300, y: -24, R: 9, trees: 2, deep: 2.6, lob: 1.2 }, { a: -98, r: 232, y: -30, R: 6, trees: 0, deep: 1.6, lob: 1.8 },
  { x: DK.x + Math.sin(DK.a - .17) * DKR, z: DK.z + Math.cos(DK.a - .17) * DKR, y: 3, R: 10, trees: 1, deep: 1.7, lob: 1.5, belly: 2.4, dark: 1 }, // a little to the left of straight out, so the horse at the lookout does not hide it
].map((s, i) => { if (s.x === undefined) { const a = s.a * Math.PI / 180; s.x = Math.sin(a) * s.r; s.z = Math.cos(a) * s.r } s.seed = 3 + i * 7; return s });
{ const s = ISLES.find(s => s.dark), dx = DK.x - s.x, dz = DK.z - s.z, l = Math.hypot(dx, dz); DK.isle = s; s.horse = { x: s.x + dx / l * s.R * .40, y: s.y + s.R * .08, z: s.z + dz / l * s.R * .40, yaw: Math.atan2(dx, dz) } } // where the dark horse would stand, facing the lookout

export function island(S) {
  const scene = S.scene, parts = [], rocks = [];
  // ---- the underside, joined ring for ring to the ground's last ring
  { const NJ = 210, A2 = AN * 2, v = [], dg = [], ix = [], cv = [], sf = []; for (let i = 0; i <= NJ; i++) for (let j = 0; j < A2; j++) { const a = j / A2 * TAU, D = DEP(a), d = i === 0 ? 0 : D * Math.pow(i / NJ, 1.12); const P = side(a, d); v.push(P[0], P[1], P[2]); dg.push(d, 1 - sst(.4, 2.2, d)); cv.push(P[3]); sf.push(P[4], P[5]); if (i < NJ) { const k = i * A2 + j, l = i * A2 + (j + 1) % A2; ix.push(k, l, k + A2, l, l + A2, k + A2) } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setAttribute('dg', new T.Float32BufferAttribute(dg, 2)); g.setAttribute('cv', new T.Float32BufferAttribute(cv, 1)); g.setAttribute('sf', new T.Float32BufferAttribute(sf, 2)); g.setIndex(ix); g.computeVertexNormals(); { const n = g.attributes.normal, k = 20 * A2; if (n.getX(k) * v[k * 3] + n.getZ(k) * v[k * 3 + 2] < 0) { ix.reverse(); g.setIndex(ix); g.computeVertexNormals() } }
    const mat = ROCK(0), SN = 16, per = A2 * 6; for (let k = 0; k < SN; k++) { /* in sectors, so only what could be seen is drawn */ const sg = new T.BufferGeometry(); for (const n of ['position', 'normal', 'dg', 'cv', 'sf']) sg.setAttribute(n, g.attributes[n]); const lo = Math.floor(k * A2 / SN), hi = Math.floor((k + 1) * A2 / SN), sub = []; for (let i = 0; i < NJ; i++) for (let t = lo * 6; t < hi * 6; t++) sub.push(ix[i * per + t]); sg.setIndex(sub); const bb = new T.Box3(), pv = new T.Vector3(); for (const q of sub) bb.expandByPoint(pv.fromArray(v, q * 3)); sg.boundingSphere = bb.getBoundingSphere(new T.Sphere()); const m = new T.Mesh(sg, mat); scene.add(m); parts.push(m) } }
  // ---- roots and moss hanging from the sod and the first ledges
  let rootM, rootG;
  { const N = 1300, o = new Float32Array(N * 4), r = new Float32Array(N * 4); let ca = 0, cd = 0, cm = 0, cn = 0, cw = 0; for (let i = 0; i < N; i++) { if (cn-- <= 0) { ca = rl() * TAU; cm = rl() < .35 ? 1 : 0; const kb = rl(); cd = kb < .5 ? .5 + rl() * 1.2 : BEDS[1 + (kb < .8 ? 0 : kb < .93 ? 1 : 2)] - .4; cn = 4 + rl() * 16 | 0; cw = 2 + rl() * 5 } const a = ca + (rl() - .5) * cw / 150, moss = cm > .5, d = Math.max(.4, cd + (rl() - .5) * 1.0), p = side(a, d), q = side(a, d + 1.5), out = Math.hypot(p[0], p[2]) > Math.hypot(q[0], q[2]) ? .15 : Math.hypot(q[0], q[2]) - Math.hypot(p[0], p[2]) + .3, L = moss ? .6 + rl() * 2.6 : 1.5 + Math.pow(rl(), 1.6) * 13; const s = 1 + out / Math.hypot(p[0], p[2]); o.set([p[0] * s, p[1] + .2, p[2] * s, L], i * 4); r.set([moss ? 1 : 0, rl(), rl() * 6.28, a], i * 4) }
    const S8 = 6, pv = []; for (let k = 0; k <= S8; k++) pv.push(-1, k / S8, 0, 1, k / S8, 0); const ix = []; for (let k = 0; k < S8; k++) { const b = k * 2; ix.push(b, b + 1, b + 2, b + 1, b + 3, b + 2) }
    rootG = (o, r, N) => { const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pv, 3)); g.setIndex(ix); g.setAttribute('o', new T.InstancedBufferAttribute(o, 4)); g.setAttribute('r', new T.InstancedBufferAttribute(r, 4)); g.instanceCount = N; return g }; const g = rootG(o, r, N);
    const m = new T.ShaderMaterial({ side: T.DoubleSide, uniforms: pick(...AIRU), vertexShader: `attribute vec4 o,r;varying vec3 vC;varying float vK;${NOISE}${WORLD}${AIR}void main(){float t=position.y,L=o.w;vec3 b=(modelMatrix*vec4(o.xyz,1.)).xyz;
      vec2 out2=vec2(sin(r.w),cos(r.w));float sw=sin(uT*.5+r.z)*.25+sin(uT*1.3+r.z*2.)*.08;vec3 p=b+vec3(out2.x*(t*.5+sw*t*t),-t*L,out2.y*(t*.5+sw*t*t));p.xz+=vec2(-out2.y,out2.x)*sin(t*3.+r.z)*.35*t*(1.-r.x*.5);
      float D=distance(p,cameraPosition);float w=r.x>.5?(.26+.30*r.y)*(1.-t*.55):(.06+.08*r.y)*(1.-t*.85);w=max(w,D*.0006);vec3 s=normalize(cross(vec3(0.,1.,0.),p-cameraPosition));p+=s*position.x*w;
      vec3 c=r.x>.5?mix(vec3(.016,.034,.024),vec3(.034,.062,.040),r.y):mix(vec3(.030,.026,.024),vec3(.068,.058,.050),r.y);c*=.5+1.4*max(dot(vec3(out2.x,0.,out2.y),uMoonDir),0.)*uMoonI;c*=1.-.35*t;c=mix(c,vec3(.014,.016,.020),smoothstep(25.,110.,D)*.8);
      vK=gone(p.xz);vC=air(c,p,.0062);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`, fragmentShader: `varying vec3 vC;varying float vK;void main(){if(vK>0.)discard;gl_FragColor=vec4(vC,1.);}` });
    rootM = m; const me = new T.Mesh(g, m); me.frustumCulled = false; scene.add(me); parts.push(me) }
  // ---- loose boulders, drifting, sizes from a cart to a house, a few roots trailing from each
  { const mat = ROCK(0); for (let i = 0; i < 11; i++) { const R = 1.2 + Math.pow(rl(), 1.8) * 7, a = (i + rl() * .7) / 11 * TAU + .4, d = 12 + rl() * 55, p = side(a, d), rr = Math.hypot(p[0], p[2]) + 12 + R * 2 + rl() * 36; const me = new T.Mesh(boulderGeo(R, 50 + i * 13), mat); me.position.set(Math.sin(a) * rr, p[1], Math.cos(a) * rr); me.rotation.y = rl() * TAU; me.userData = { y: p[1], ph: rl() * TAU, sp: .05 + rl() * .06, spin: (rl() - .5) * .02, r0: me.rotation.y }; scene.add(me); parts.push(me); rocks.push(me);
    const nr = 6 + (R * 3 | 0), o = new Float32Array(nr * 4), r = new Float32Array(nr * 4); for (let k = 0; k < nr; k++) { const t = rl() * TAU, q = R * (.25 + .5 * rl()); o.set([Math.sin(t) * q, -R * (.45 + .3 * rl()), Math.cos(t) * q, .6 + rl() * R * .8], k * 4); r.set([0, rl(), rl() * 6.28, t], k * 4) } const rm = new T.Mesh(rootG(o, r, nr), rootM); rm.frustumCulled = false; me.add(rm) } }
  // ---- small islands out in the haze, a few firs on each
  { const mat = ROCK(1), M = new T.Matrix4(), Q = new T.Quaternion(), Sv = new T.Vector3(), E = new T.Euler(); for (const s of ISLES) { const me = new T.Mesh(isleGeo(s.R, s.seed, { na: 112, nt: 7, nj: 54, deep: s.deep, lob: s.lob, skew: s.skew, belly: s.belly }), mat); me.position.set(s.x, s.y, s.z); me.rotation.y = s.seed; scene.add(me); me.updateMatrixWorld(true); me.matrixAutoUpdate = false; me.userData.isle = 1; parts.push(me); s.mesh = me;
    if (s.trees && S.forest.geo) { const im = new T.InstancedMesh(S.forest.geo, S.forest.mat, s.trees); const ca = rl() * TAU; for (let k = 0; k < s.trees; k++) { let a = ca + (rl() - .5) * 2.2, r = s.R * (.12 + .6 * rl()), h = s.R * (.25 + .35 * rl()) + 2 + (k === 0 ? s.R * .25 : 0); if (s.horse) { a = Math.atan2(s.x - s.horse.x, s.z - s.horse.z) + .5; r = s.R * .32; h = 13 } const x = s.x + Math.sin(a) * r, z = s.z + Math.cos(a) * r; im.setMatrixAt(k, M.compose(new T.Vector3(x, s.y + s.R * .08 * (1 - r * r / (s.R * s.R)) - .4, z), Q.setFromEuler(E.set(0, rl() * 6, 0)), Sv.set(h * .74, h, h * .74))) } im.boundingSphere = new T.Sphere(new T.Vector3(s.x, s.y + 8, s.z), s.R + 20); im.userData.isle = 1; scene.add(im); parts.push(im) } } }
  // ---- the brook: a ribbon of water from the pond to the cove, a little above its bed
  const B = BROOK, at = (u, c) => [B.ax + B.dx * B.L * u + B.dz * (B.mea(u) + c), B.az + B.dz * B.L * u - B.dx * (B.mea(u) + c)];
  { const NU = 300, v = [], uv = [], ix = []; for (let i = 0; i <= NU; i++) { const u = -.03 + 1.03 * i / NU, w = B.w(Math.max(u, 0)) + .35; for (const c of [-w, 0, w]) { const [x, z] = at(u, c); v.push(x, brookL(Math.max(0, Math.min(u, 1))), z); uv.push(c / w, u * B.L) } if (i < NU) { const k = i * 3; ix.push(k, k + 3, k + 1, k + 1, k + 3, k + 4, k + 1, k + 4, k + 2, k + 2, k + 4, k + 5) } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix);
    const W = S.water; const m = new T.ShaderMaterial({ transparent: true, side: T.DoubleSide, uniforms: { ...pick(...AIRU) },
      vertexShader: `varying vec3 wp;varying vec2 vU;void main(){wp=position;vU=uv;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,
      fragmentShader: `varying vec3 wp;varying vec2 vU;${NOISE}${WORLD}${AIR}void main(){if(gone(wp.xz)>0.)discard;float dep=wp.y-height(wp.xz);if(dep<0.)discard;
        float sp=1.2+vU.y*.03,fl=uT*sp;vec2 q=vec2(vU.x*2.2,vU.y*.8-fl);float w1=vn(q*1.3),w2=vn(q*3.1+9.),D=distance(cameraPosition,wp);
        vec2 n=(vec2(vn(q*1.3+vec2(.07,0.))-w1,vn(q*1.3+vec2(0.,.07))-w1)*.9+vec2(vn(q*3.1+9.+vec2(.07,0.))-w2,vn(q*3.1+9.+vec2(0.,.07))-w2)*.5)*4.;n*=1./(1.+D*.05);
        vec3 V=normalize(cameraPosition-wp);float F=.04+.56*pow(1.-max(V.y,0.),4.);
        vec3 rf=mix(uFog,uFogW,warmSide(-V.xz)*.7)*(.30+.25*w1);
        vec3 R=reflect(-V,normalize(vec3(n.x*1.4,1.,n.y*1.4)));float gl=max(dot(R,uMoonDir),0.);rf+=vec3(.75,.85,1.)*(pow(gl,400.)*2.5+pow(gl,30.)*.05)*uMoonI*smoothstep(.45,.8,w2);
        vec3 c=mix(vec3(.004,.011,.016),rf,F);float foam=smoothstep(.70,.98,vU.y/${B.L.toFixed(2)})*smoothstep(.55,.85,vn(vec2(vU.x*6.,vU.y*1.6-uT*3.)))*.10;c+=vec3(.5,.6,.72)*foam*uMoonI;
        c=air(c,wp,.0050);gl_FragColor=vec4(c,smoothstep(0.,.05,dep)*smoothstep(1.,.86,abs(vU.x)));}` });
    const me = new T.Mesh(g, m); me.renderOrder = 1; me.frustumCulled = false; scene.add(me); parts.push(me) }
  // ---- the waterfall: a bright lip of foam at the spit, a sheet with streaks that widens, thins and breaks into spray,
  // and slow puffs of mist that grow and dissolve long before the cloud sea
  const fall = { x: 0, z: 0 }; let fallM; { const [x0, z0] = at(1, 0), y0 = brookL(1), ox = B.dx, oz = B.dz, rB = Math.hypot(x0, z0), aB = Math.atan2(x0, z0), N = 120, v = [], uv = [], ix = [], DR = 120, v0 = 4.2; fall.x = x0; fall.z = z0;
    const W = d => 1.05 + .05 * d + .0011 * d * d, path = []; let last = 0; for (let i = 0; i <= N; i++) { const dw = DR * Math.pow(i / N, 1.6), t = Math.sqrt(dw / 4.9); let x = v0 * t; const y = y0 - dw; if (y < -5) { const dd = top(aB)[1] - y; for (const da of [-.012, 0, .012]) { const p = side(aB + da, Math.max(dd, 0)); x = Math.max(x, Math.hypot(p[0], p[2]) - rB + 2.6 + W(dw) * .15) } } x = Math.max(x, last); last = x; path.push([x, y, dw]); const w = W(dw) * (1 + .12 * Math.sin(dw * .07));
      for (let c = 0; c <= 4; c++) { const s = c / 2 - 1, cc = s * w, bow = .35 * (1 - s * s) * Math.min(1, dw / 6); v.push(x0 + ox * (x + bow) + oz * cc, y, z0 + oz * (x + bow) - ox * cc); uv.push(s, dw) } if (i < N) for (let c = 0; c < 4; c++) { const k = i * 5 + c; ix.push(k, k + 5, k + 1, k + 1, k + 5, k + 6) } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix);
    const m = fallM = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: pick(...AIRU), vertexShader: `varying vec3 wp;varying vec2 vU;void main(){wp=(modelMatrix*vec4(position,1.)).xyz;vU=uv;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,
      fragmentShader: `varying vec3 wp;varying vec2 vU;${NOISE}${WORLD}${AIR}void main(){if(gone(wp.xz)>0.)discard;float d=vU.y,s=vU.x,tau=sqrt(d/4.9+.02);
        float st=vn(vec2(s*5.+3.,tau*6.-uT*2.4))*.50+vn(vec2(s*13.,tau*13.-uT*4.8))*.30+vn(vec2(s*33.,tau*27.-uT*8.5))*.20;float streak=smoothstep(.25,.85,vn(vec2(s*22.+7.,tau*2.2-uT*1.1)));
        float lo=smoothstep(10.,60.,d);float body=smoothstep(.30+.20*lo,.80,st);
        float edge=1.-smoothstep(mix(.55,.05,lo),1.,abs(s));float thin=mix(1.,.30,lo);
        float brk=mix(1.,smoothstep(.45,.75,vn(vec2(s*7.,tau*9.-uT*3.))*.7+st*.3),lo); // the sheet breaks into ropes and spray
        float a=edge*(.40+.60*body)*thin*brk*(1.-smoothstep(55.,100.,d))*smoothstep(0.,.5,d+.3);a=max(a,edge*smoothstep(1.6,0.,d)*.85*(.6+.4*st));
        float ml=.6+.4*max(dot(normalize(vec3(wp.x,0.,wp.z)),uMoonDir),0.);vec3 c=mix(vec3(.30,.38,.50),vec3(.78,.86,.98),body*(.6+.4*streak)*(1.-lo*.6))*ml*uMoonI*.66;
        c+=vec3(.85,.92,1.)*uMoonI*smoothstep(2.2,0.,d)*.45*(.5+.5*st); // the foam lip
        c=mix(c,mix(uFog,uFogW,.3)*1.3+vec3(.12,.15,.2),lo*.55);c=air(c,wp,.0050);gl_FragColor=vec4(c,a*.92);}` });
    const me = new T.Mesh(g, m); me.renderOrder = 2; me.frustumCulled = false; scene.add(me); parts.push(me);
    // mist: big soft puffs drifting out and down, growing as they go; spray: small bright drops in the lower half; foam at the lip
    const P = (dw0, dw1) => { const t = Math.min(1, Math.max(0, dw0 / DR)), k = Math.min(path.length - 1, Math.round(Math.pow(t, 1 / 1.6) * N)); return path[k] };
    const NM = 70, NSP = 160, NF = 14, NP = NM + NSP + NF, p = new Float32Array(NP * 3), q = new Float32Array(NP * 4); let n = 0;
    const put = (dw, side, out, kind, size) => { const [x, y] = P(dw); p.set([x0 + ox * (x + out) + oz * side, y, z0 + oz * (x + out) - ox * side], n * 3); q.set([rl() * 99, size, kind, dw], n * 4); n++ };
    for (let i = 0; i < NM; i++) { const dw = 22 + Math.pow(rl(), .8) * 80, w = W(dw); put(dw, (rl() - .5) * w * 2.2, (rl() - .2) * w * .7, 0, (.6 + .8 * rl()) * (6 + dw * .16)) }
    for (let i = 0; i < NSP; i++) { const dw = 10 + rl() * 70, w = W(dw); put(dw, (rl() - .5) * w * 2.4, (rl() - .3) * w * .5, 1, .08 + .12 * rl()) }
    for (let i = 0; i < NF; i++) put(rl() * 1.5, (rl() - .5) * 2.4, rl() * .6 - .1, 2, .7 + rl() * .9);
    const pg = new T.BufferGeometry(); pg.setAttribute('position', new T.BufferAttribute(p, 3)); pg.setAttribute('q', new T.BufferAttribute(q, 4));
    const pm = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...pick(...AIRU, 'uPx') }, vertexShader: `attribute vec4 q;uniform float uPx;varying float vA,vK;varying vec3 vC;${NOISE}${WORLD}${AIR}void main(){vK=q.z;vec3 p=position;float ph,a;
        if(q.z<.5){ph=fract(uT*.020*(.7+.5*fract(q.x))+q.x);p+=vec3(sin(q.x*3.+uT*.1)*3.,-ph*12.,cos(q.x*2.+uT*.08)*3.);a=sin(ph*3.1416)*.20*(1.-smoothstep(70.,105.,q.w+ph*12.));}
        else if(q.z<1.5){ph=fract(uT*.55*(.7+.6*fract(q.x*7.))+q.x);p+=vec3(sin(q.x*5.)*ph*2.,-ph*14.,cos(q.x*3.)*ph*2.);a=(1.-ph)*.30*(1.-smoothstep(55.,85.,q.w));}
        else{ph=fract(uT*.8+q.x);p+=vec3(sin(q.x*9.)*.4,-ph*1.2,cos(q.x*7.)*.4);a=(1.-ph)*.7;}
        vec4 mv=viewMatrix*vec4(p,1.);vA=a*step(gone(p.xz),0.);vec3 mc=q.z<.5?mix(uFog,uFogW,.25)*1.35+vec3(.16,.2,.26)*uMoonI:vec3(.70,.80,.95)*uMoonI*.75;vC=air(mc,p,.0045);gl_Position=projectionMatrix*mv;gl_PointSize=min(uPx*900.*q.y*(q.z<.5?1.+ph*.8:1.)/max(-mv.z,1.),512.);}`,
      fragmentShader: `varying float vA,vK;varying vec3 vC;void main(){float d=length(gl_PointCoord-.5)*2.;float s=vK<.5?exp(-d*d*2.6)*smoothstep(1.,.6,d):smoothstep(1.,.2,d);gl_FragColor=vec4(vC,vA*s);}` });
    const pts = new T.Points(pg, pm); pts.frustumCulled = false; pts.renderOrder = 2; scene.add(pts); parts.push(pts) }
  // a thread of water off the nearest small island, the same water seen from far away
  { const s = ISLES.find(s => s.fall); if (s) { const N = 60, v = [], uv = [], ix = [], a = Math.atan2(-s.x, -s.z), r0 = s.R * .86, x0 = s.x + Math.sin(a + .4) * r0, z0 = s.z + Math.cos(a + .4) * r0; for (let i = 0; i <= N; i++) { const dw = 95 * Math.pow(i / N, 1.5), w = .5 + .03 * dw + .0006 * dw * dw, out = Math.sqrt(dw / 4.9) * 2.2 + dw * .05; for (let c = 0; c <= 4; c++) { const t = c / 2 - 1; v.push(x0 + Math.sin(a + .4) * out + Math.cos(a + .4) * t * w, s.y - .4 - dw, z0 + Math.cos(a + .4) * out - Math.sin(a + .4) * t * w); uv.push(t, dw) } if (i < N) for (let c = 0; c < 4; c++) { const k = i * 5 + c; ix.push(k, k + 5, k + 1, k + 1, k + 5, k + 6) } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix); const me = new T.Mesh(g, fallM); me.renderOrder = 2; me.frustumCulled = false; me.userData.isle = 1; scene.add(me); parts.push(me) } }
  const below = parts.filter(p => !p.userData.isle); // hidden from the pond's mirror like the ground it hangs from (it sits at or below the rim)
  return { parts, below, rocks, fall, set visible(v) { parts.forEach(p => p.visible = v) },
    update(t) { for (const r of rocks) { const u = r.userData; r.position.y = u.y + Math.sin(t * u.sp + u.ph) * 1.1; r.rotation.y = u.r0 + t * u.spin } } };
}
