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
const relief = (a, d, sc = 1) => { const u = a / (Math.PI * 2); const q1 = 2 * NP(u * 34, d / 46 + 3, 34, 21) - 1, q2 = 2 * NP(u * 71 + .5, d / 23, 71, 25) - 1, rg = 1 - q1 * q1, rg2 = 1 - q2 * q2; return sc * (11 * (rg * rg - .35) + 4.5 * (rg2 * rg2 - .35) + 4 * (NP(u * 120, d / 11, 120, 22) - .5)) }; // buttresses and gullies, lumps
const sst = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x) };
let sd = 4242; const rl = () => ((sd = (sd * 16807) % 2147483647) / 2147483647); // its own numbers, so nothing else moves

// ---- the shape under the meadow. a: angle (atan2(x, z)), d: metres below the ground's last ring. Returns [x, y, z].
const top = a => { const sx = Math.sin(a), cz = Math.cos(a), R = rimR(sx, cz) + EDGE; return [R, height(sx * R, cz * R)] };
const DEP = a => 105 + 75 * N2(Math.sin(a) * 2.2 + 9, Math.cos(a) * 2.2, 3);
export function side(a, d) {
  const sx = Math.sin(a), cz = Math.cos(a), [R0, y0] = top(a), D = DEP(a), v = Math.min(d / D, 1), cove = Math.exp(-(1 - Math.cos(a - COVE.a)) * 2 / (COVE.w * COVE.w) * .5);
  let k = Math.pow(1 - Math.pow(v, 1.3), 1.15);
  k += .010 * Math.sin(Math.min(d / 4, 1) * Math.PI) * (1 - cove); // the sod rolls over before the rock begins
  const lob = N2(sx * 1.7 + d * .006, cz * 1.7 - d * .004, 11) * .55 + N2(sx * 4.2 - d * .012, cz * 4.2 + d * .010, 12) * .30 + N2(sx * 9 + d * .02, cz * 9, 13) * .15;
  k *= 1 + (.09 + .9 * Math.pow(v, 1.5)) * (lob - .5) * 2; // great buttresses, turning slowly with depth, hanging spires below
  const f = ((d / 6.4 + 2.2 * N2(sx * 2.5 + 4, cz * 2.5 + d * .01, 5)) % 1 + 1) % 1, bedA = .022 * sst(.35, .7, N2(sx * 3 + d * .02, cz * 3, 6)); k += bedA * sst(0, .08, f) * (1 - f) * (1 - .7 * v) * Math.min(1, d / 3); // harder beds stand out as ledges, here and there
  k += .018 * (N2(sx * 30, cz * 30 + d * .03, 9) - .5) * Math.min(1, d / 2); // flutes down the face
  const rel = relief(a, d) * sst(0, 22, d) * (1 - .5 * cove), r = Math.max(R0 * k + rel * Math.min(1, k * 4), 1.5); return [sx * r, y0 - d, cz * r, lob * .6 + sst(-6, 9, rel) * .4];
}

// one material for all rock: layered, mossy on what faces up, dark beneath, lit from below by the cloud
const ROCK = (isle) => new T.ShaderMaterial({ uniforms: { ...pick(...AIRU), uAir: { value: isle ? .0036 : .0062 } }, defines: isle ? { ISLE: 1 } : {},
  vertexShader: `attribute vec2 dg;attribute float cv;varying vec3 wp,vN;varying vec2 vG;varying float vC;void main(){vC=cv;vec4 w=modelMatrix*vec4(position,1.);wp=w.xyz;vN=normalize(mat3(modelMatrix)*normal);vG=dg;gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader: `varying vec3 wp,vN;varying vec2 vG;varying float vC;uniform float uAir,uSnow;${NOISE}${WORLD}${AIR}void main(){
    #ifdef ISLE
    float kk=uDis.z*2.6-length(wp.xz-uDis.xy)+(fbm(vec2(atan(wp.x,wp.z)*40.,wp.y*.06))-.5)*170.;if(uDis.z>.01&&kk>0.)discard;float k=-9.;
    #else
    float k=gone(wp.xz);if(k>0.)discard;
    #endif
    float D=distance(wp,cameraPosition),d=vG.x,gr=vG.y;vec3 n=normalize(vN);
    // crags: folded noise, finer close up, gone to plain shading far away
    vec3 q=wp*vec3(.09,.20,.09);float f1=vn3(q),f2=vn3(q*2.9+7.),f3=vn3(q*7.3+19.);float nf=1.-smoothstep(60.,260.,D);
    vec3 bump=vec3(f1-.5,(f2-.5)*.6,f3-.5)*(.9*f1+.5)*nf*(1.-gr);n=normalize(n+bump*.45);float an=atan(wp.x,wp.z);float streak=vn(vec2(an*90.,wp.y*.03))*.6+vn(vec2(an*260.,wp.y*.08))*.4;
    float yy=wp.y+vn(wp.xz*.018)*9.+wp.x*.04;float bed=vn(vec2(yy*.30,an0()*.5))*.5+vn(vec2(yy*1.3,an0()*3.))*.2+f1*.3;
    vec3 rock=mix(vec3(.030,.032,.038),vec3(.056,.056,.060),bed)*(.62+.55*f2)*(.75+.5*smoothstep(.2,.8,vn(vec2(an0()*4.,yy*.05))));rock=mix(rock,vec3(.050,.040,.036)*(.6+.6*f1),smoothstep(.55,.8,vn(vec2(wp.y*.30,7.)))*.6);
    float up=n.y,moss=smoothstep(.05,.55,up+(f1-.5)*.5)*(1.-smoothstep(10.,70.,d))+smoothstep(.6,.9,vn(wp.xz*.4+wp.y*.3))*.35*(1.-smoothstep(4.,30.,d));
    rock*=.8+.4*streak;rock*=.40+1.0*smoothstep(.15,.75,vC);vec3 c=mix(rock,vec3(.012,.020,.019)*(.7+.6*f3),clamp(moss,0.,1.)*.7);
    vec3 turf=mix(vec3(.005,.010,.013),vec3(.014,.024,.026),f2);c=mix(c,turf,gr);
    float ml=dot(n,uMoonDir),lit=max(ml,0.)*.9+pow(max(ml*.5+.5,0.),3.)*.25;vec3 sky=vec3(.30,.38,.52);
    c=c*(.22+.30*max(n.y,0.))+c*vec3(.70,.82,1.)*lit*2.3*uMoonI+uFog*.30*max(-n.y,0.)*(.4+.6*smoothstep(SEA_+70.,SEA_,wp.y))*vec3(.6,.7,.9);
    c=mix(c,vec3(.20,.25,.32)*(.3+.7*max(n.y,0.)),uSnow*.7*smoothstep(.3,.7,n.y));
    float cl=smoothstep(SEA_+46.,SEA_-2.,wp.y);vec3 cc=mix(uFog*.95,uFog*1.25,vn(wp.xz*.04+uT*.01))+vec3(.20,.26,.36)*.25*uMoonI;c=mix(c,cc,cl*.92);
    c=air(c,wp,uAir);c+=ember(k);gl_FragColor=vec4(c,1.);}`.replace(/an0\(\)/g, 'atan(wp.x,wp.z)*2.').replace(/SEA_/g, '(' + SEA.toFixed(1) + ')') });

// a little island or a loose stone: a dome of turf (or moss) on a narrowing root of rock
function isleGeo(R, seed, o = {}) {
  const NA = o.na || 72, NT = o.nt || 6, NJ = o.nj || 30, Dp = R * (o.deep || 1.9), turf = o.turf ?? 1, v = [], dg = [], ix = [];
  const rad = (a, d) => { const sx = Math.sin(a), cz = Math.cos(a), u = Math.min(d / Dp, 1); let k = Math.pow(1 - Math.pow(u, 1.25), 1.1); k *= 1 + (.10 + .85 * Math.pow(u, 1.4)) * (N2(sx * 1.9 + d / R * .3 + seed, cz * 1.9, seed) * .7 + N2(sx * 4.5, cz * 4.5 + d / R * .5, seed + 9) * .3 - .5) * 2; const f = ((d / (R * .32) + N2(sx * 2 + seed, cz * 2, seed + 3)) % 1 + 1) % 1; k += .05 * sst(0, .1, f) * (1 - f) * (1 - u); k += .05 * (N2(sx * 9 + seed, cz * 9 + d * .05, seed + 7) - .5); return Math.max(R * k + relief(a + seed, d * 60 / R, R / 60) * Math.min(1, k * 3), R * .02) };
  const rim0 = a => .9 + .2 * N2(Math.sin(a) * 1.7 + seed, Math.cos(a) * 1.7, seed + 1);
  for (let i = 0; i <= NT + NJ; i++) for (let j = 0; j < NA; j++) {
    const a = j / NA * TAU, sx = Math.sin(a), cz = Math.cos(a), e = rim0(a); let x, y, z, d, g;
    if (i <= NT) { const t = i / NT, r = R * e * t; x = sx * r; z = cz * r; y = R * .10 * (1 - t * t) + (N2(x * .3 + seed, z * .3, seed + 2) - .5) * R * .06 - (t > .85 ? (t - .85) * R * .25 : 0); d = -1; g = turf } else { d = Dp * Math.pow((i - NT) / NJ, 1.15); const r = rad(a, d) * e; x = sx * r; z = cz * r; y = -R * .04 - d; g = turf * (1 - sst(0, R * .06, d)) }
    v.push(x, y, z); dg.push(Math.max(d, 0), g); if (i < NT + NJ) { const k = i * NA + j, l = i * NA + (j + 1) % NA; ix.push(k, l, k + NA, l, l + NA, k + NA) }
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setAttribute('dg', new T.Float32BufferAttribute(dg, 2)); g.setAttribute('cv', new T.Float32BufferAttribute(new Float32Array(v.length / 3).fill(.55), 1)); g.setIndex(ix); g.computeVertexNormals(); if (g.attributes.normal.getY(0) < 0) { ix.reverse(); g.setIndex(ix); g.computeVertexNormals() } return g;
}

// the small islands. a: direction from the middle, r: distance, y: height of the turf, R: size. The one marked dark waits for section F.
const DK = LOOKOUTS.find(l => l.name === 'dark'), DKR = 240;
export const ISLES = [
  { a: -125, r: 255, y: 5, R: 15, trees: 4 }, { a: -136, r: 640, y: 58, R: 28, trees: 6 }, { a: 146, r: 330, y: -15, R: 11, trees: 2 }, { a: 103, r: 620, y: 40, R: 30, trees: 7 },
  { a: -54, r: 430, y: 16, R: 20, trees: 5 }, { a: 9, r: 300, y: -24, R: 9, trees: 1 }, { a: -98, r: 232, y: -30, R: 6, trees: 0 },
  { x: DK.x + Math.sin(DK.a - .17) * DKR, z: DK.z + Math.cos(DK.a - .17) * DKR, y: -8, R: 13, trees: 2, dark: 1 }, // a little to the left of straight out, so the horse at the lookout does not hide it
].map((s, i) => { if (s.x === undefined) { const a = s.a * Math.PI / 180; s.x = Math.sin(a) * s.r; s.z = Math.cos(a) * s.r } s.seed = 3 + i * 7; return s });
{ const s = ISLES.find(s => s.dark), dx = DK.x - s.x, dz = DK.z - s.z, l = Math.hypot(dx, dz); DK.isle = s; s.horse = { x: s.x + dx / l * s.R * .45, y: s.y + s.R * .07, z: s.z + dz / l * s.R * .45, yaw: Math.atan2(dx, dz) } } // where the dark horse would stand, facing the lookout

export function island(S) {
  const scene = S.scene, parts = [], rocks = [];
  // ---- the underside, joined ring for ring to the ground's last ring
  { const NJ = 150, A2 = AN * 2, v = [], dg = [], ix = [], cv = []; for (let i = 0; i <= NJ; i++) for (let j = 0; j < A2; j++) { const a = j / A2 * TAU, D = DEP(a), d = i === 0 ? 0 : D * Math.pow(i / NJ, 1.18); const P = side(a, d); v.push(P[0], P[1], P[2]); dg.push(d, 1 - sst(.4, 2.2, d)); cv.push(P[3]); if (i < NJ) { const k = i * A2 + j, l = i * A2 + (j + 1) % A2; ix.push(k, l, k + A2, l, l + A2, k + A2) } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setAttribute('dg', new T.Float32BufferAttribute(dg, 2)); g.setAttribute('cv', new T.Float32BufferAttribute(cv, 1)); g.setIndex(ix); g.computeVertexNormals(); { const n = g.attributes.normal, k = 20 * A2; if (n.getX(k) * v[k * 3] + n.getZ(k) * v[k * 3 + 2] < 0) { ix.reverse(); g.setIndex(ix); g.computeVertexNormals() } }
    const mat = ROCK(0), SN = 16, per = A2 * 6; for (let k = 0; k < SN; k++) { /* in sectors, so only what could be seen is drawn */ const sg = new T.BufferGeometry(); for (const n of ['position', 'normal', 'dg', 'cv']) sg.setAttribute(n, g.attributes[n]); const lo = Math.floor(k * A2 / SN), hi = Math.floor((k + 1) * A2 / SN), sub = []; for (let i = 0; i < NJ; i++) for (let t = lo * 6; t < hi * 6; t++) sub.push(ix[i * per + t]); sg.setIndex(sub); const bb = new T.Box3(), pv = new T.Vector3(); for (const q of sub) bb.expandByPoint(pv.fromArray(v, q * 3)); sg.boundingSphere = bb.getBoundingSphere(new T.Sphere()); const m = new T.Mesh(sg, mat); scene.add(m); parts.push(m) } }
  // ---- roots and moss hanging from the sod and the first ledges
  { const N = 640, o = new Float32Array(N * 4), r = new Float32Array(N * 4); let ca = 0, cd = 0, cm = 0, cn = 0; for (let i = 0; i < N; i++) { if (cn-- <= 0) { ca = rl() * TAU; cm = rl() < .4 ? 1 : 0; cd = cm ? .6 + Math.pow(rl(), 2) * 16 : .5 + Math.pow(rl(), 2.5) * 5; cn = 3 + rl() * 9 | 0 } const a = ca + (rl() - .5) * 2.4 / 150, moss = cm > .5, d = Math.max(.4, cd + (rl() - .5) * 1.2), p = side(a, d), q = side(a, d + 1.5), out = Math.hypot(p[0], p[2]) > Math.hypot(q[0], q[2]) ? .15 : Math.hypot(q[0], q[2]) - Math.hypot(p[0], p[2]) + .3, L = moss ? .8 + rl() * 3.2 : 1 + rl() * rl() * 8; const s = 1 + out / Math.hypot(p[0], p[2]); o.set([p[0] * s, p[1] + .2, p[2] * s, L], i * 4); r.set([moss ? 1 : 0, rl(), rl() * 6.28, a], i * 4) }
    const S8 = 8, pv = []; for (let k = 0; k <= S8; k++) pv.push(-1, k / S8, 0, 1, k / S8, 0); const ix = []; for (let k = 0; k < S8; k++) { const b = k * 2; ix.push(b, b + 1, b + 2, b + 1, b + 3, b + 2) }
    const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pv, 3)); g.setIndex(ix); g.setAttribute('o', new T.InstancedBufferAttribute(o, 4)); g.setAttribute('r', new T.InstancedBufferAttribute(r, 4)); g.instanceCount = N;
    const m = new T.ShaderMaterial({ side: T.DoubleSide, uniforms: pick(...AIRU), vertexShader: `attribute vec4 o,r;varying vec3 vC;varying float vK;${NOISE}${WORLD}${AIR}void main(){float t=position.y,L=o.w;vec3 b=o.xyz;
      vec2 out2=vec2(sin(r.w),cos(r.w));float sw=sin(uT*.5+r.z)*.25+sin(uT*1.3+r.z*2.)*.08;vec3 p=b+vec3(out2.x*(t*.5+sw*t*t),-t*L,out2.y*(t*.5+sw*t*t));p.xz+=vec2(-out2.y,out2.x)*sin(t*3.+r.z)*.35*t*(1.-r.x*.5);
      float D=distance(p,cameraPosition);float w=r.x>.5?(.22+.25*r.y)*(1.-t*.55):(.05+.05*r.y)*(1.-t*.8);w=max(w,D*.0006);vec3 s=normalize(cross(vec3(0.,1.,0.),p-cameraPosition));p+=s*position.x*w;
      vec3 c=r.x>.5?mix(vec3(.010,.022,.018),vec3(.022,.040,.030),r.y):mix(vec3(.012,.011,.012),vec3(.030,.026,.024),r.y);c*=.5+1.4*max(dot(vec3(out2.x,0.,out2.y),uMoonDir),0.)*uMoonI;c*=1.-.35*t;c=mix(c,vec3(.014,.016,.020),smoothstep(25.,110.,D)*.8);
      vK=gone(p.xz);vC=air(c,p,.0062);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`, fragmentShader: `varying vec3 vC;varying float vK;void main(){if(vK>0.)discard;gl_FragColor=vec4(vC,1.);}` });
    const me = new T.Mesh(g, m); me.frustumCulled = false; scene.add(me); parts.push(me) }
  // ---- loose stones, drifting
  { const mat = ROCK(0); for (let i = 0; i < 10; i++) { const R = 1.6 + rl() * rl() * 6, a = (i + rl() * .7) / 10 * TAU + .4, d = 10 + rl() * 50, p = side(a, d), rr = Math.hypot(p[0], p[2]) + 10 + R * 2 + rl() * 34; const me = new T.Mesh(isleGeo(R, 50 + i * 13, { na: 40, nt: 3, nj: 14, deep: 1.5 + rl(), turf: .55 }), mat); me.position.set(Math.sin(a) * rr, p[1], Math.cos(a) * rr); me.rotation.y = rl() * TAU; me.userData = { y: p[1], ph: rl() * TAU, sp: .05 + rl() * .06, spin: (rl() - .5) * .02, r0: me.rotation.y }; scene.add(me); parts.push(me); rocks.push(me) } }
  // ---- small islands out in the haze, a few firs on each
  { const mat = ROCK(1), M = new T.Matrix4(), Q = new T.Quaternion(), Sv = new T.Vector3(), E = new T.Euler(); for (const s of ISLES) { const me = new T.Mesh(isleGeo(s.R, s.seed, { na: 96, nt: 7, nj: 40 }), mat); me.position.set(s.x, s.y, s.z); me.rotation.y = s.seed; scene.add(me); me.updateMatrixWorld(true); me.matrixAutoUpdate = false; me.userData.isle = 1; parts.push(me); s.mesh = me;
    if (s.trees && S.forest.geo) { const im = new T.InstancedMesh(S.forest.geo, S.forest.mat, s.trees); for (let k = 0; k < s.trees; k++) { let a = rl() * TAU, r = s.R * (.15 + .55 * rl()); if (s.horse) a = Math.atan2(s.x - s.horse.x, s.z - s.horse.z) + (rl() - .5) * 1.6; const x = s.x + Math.sin(a) * r, z = s.z + Math.cos(a) * r, h = s.R * (.35 + .25 * rl()) + 3; im.setMatrixAt(k, M.compose(new T.Vector3(x, s.y + s.R * .08 * (1 - r * r / (s.R * s.R)) - .4, z), Q.setFromEuler(E.set(0, rl() * 6, 0)), Sv.set(h * .74, h, h * .74))) } im.boundingSphere = new T.Sphere(new T.Vector3(s.x, s.y + 8, s.z), s.R + 20); im.userData.isle = 1; scene.add(im); parts.push(im) } } }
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
  // ---- the waterfall: off the lip of the cove, kept clear of the rock, thinning into the cloud
  const fall = { x: 0, z: 0 }; { const [x0, z0] = at(1, 0), y0 = brookL(1), ox = B.dx, oz = B.dz, rB = Math.hypot(x0, z0), aB = Math.atan2(x0, z0), N = 110, v = [], uv = [], ix = [], DR = -SEA + y0 + 22, v0 = 4.2; fall.x = x0; fall.z = z0;
    let last = 0; for (let i = 0; i <= N; i++) { const dw = DR * Math.pow(i / N, 1.7), t = Math.sqrt(dw / 4.9); let x = v0 * t; const y = y0 - dw; if (y < -5) { const dd = top(aB)[1] - y; for (const da of [-.012, 0, .012]) { const p = side(aB + da, Math.max(dd, 0)); x = Math.max(x, Math.hypot(p[0], p[2]) - rB + 2.6) } } x = Math.max(x, last); last = x; const w = 1.15 + .045 * dw + .4 * Math.sin(dw * .07);
      for (const s of [-1, 0, 1]) { const c = s * w, bow = .35 * (1 - s * s) * Math.min(1, dw / 6); v.push(x0 + ox * (x + bow) + oz * c, y, z0 + oz * (x + bow) - ox * c); uv.push(s, dw) } if (i < N) { const k = i * 3; ix.push(k, k + 3, k + 1, k + 1, k + 3, k + 4, k + 1, k + 4, k + 2, k + 2, k + 4, k + 5) } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix);
    const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: pick(...AIRU), vertexShader: `varying vec3 wp;varying vec2 vU;void main(){wp=position;vU=uv;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,
      fragmentShader: `varying vec3 wp;varying vec2 vU;${NOISE}${WORLD}${AIR}void main(){if(gone(wp.xz)>0.)discard;float d=vU.y,s=vU.x,tau=sqrt(d/4.9+.02);
        float st=vn(vec2(s*6.+3.,tau*7.-uT*2.6))*.55+vn(vec2(s*17.,tau*15.-uT*5.2))*.30+vn(vec2(s*41.,tau*30.-uT*9.))*.15;float body=smoothstep(.32,.78,st);
        float edge=1.-smoothstep(mix(.45,.15,smoothstep(0.,40.,d)),1.,abs(s));float thin=mix(1.,.35,smoothstep(4.,55.,d));float mist=smoothstep(18.,70.,d);
        float a=edge*mix(.30+.70*body,.55*vn(vec2(s*3.,tau*3.-uT*.8))+.2,mist)*thin*(1.-smoothstep(60.,92.,d))*smoothstep(0.,.6,d+.3);
        float ml=.55+.45*max(dot(normalize(vec3(wp.x,0.,wp.z)),uMoonDir),0.);vec3 c=mix(vec3(.42,.52,.66),vec3(.80,.88,1.),body*(1.-mist))*ml*uMoonI*.62;c=mix(c,mix(uFog,uFogW,.3)*1.3+vec3(.12,.15,.2),mist*.7);
        c=air(c,wp,.0050);gl_FragColor=vec4(c,a*.9);}` });
    const me = new T.Mesh(g, m); me.renderOrder = 2; me.frustumCulled = false; scene.add(me); parts.push(me);
    // spray where it goes into the cloud
    const NP = 46, p = new Float32Array(NP * 3), q = new Float32Array(NP * 2); const xe = last; for (let i = 0; i < NP; i++) { const dw = DR * (.45 + .55 * rl()); p.set([x0 + ox * (xe + (rl() - .3) * 8) + oz * (rl() - .5) * 14, y0 - dw, z0 + oz * (xe + (rl() - .3) * 8) - ox * (rl() - .5) * 14], i * 3); q.set([rl() * 99, .5 + rl()], i * 2) }
    const pg = new T.BufferGeometry(); pg.setAttribute('position', new T.BufferAttribute(p, 3)); pg.setAttribute('q', new T.BufferAttribute(q, 2));
    const pm = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...pick(...AIRU, 'uPx') }, vertexShader: `attribute vec2 q;uniform float uPx;varying float vA;varying vec3 vC;${NOISE}${WORLD}${AIR}void main(){float ph=fract(uT*.025*q.y+q.x);vec3 p=position+vec3(sin(q.x*3.+uT*.1)*2.,ph*9.,cos(q.x*2.+uT*.08)*2.);vec4 mv=viewMatrix*vec4(p,1.);vA=sin(ph*3.1416)*.16*step(gone(p.xz),0.);vC=air(mix(uFog,uFogW,.25)*1.35+vec3(.16,.2,.26)*uMoonI,p,.004);gl_Position=projectionMatrix*mv;gl_PointSize=uPx*900.*(.7+.6*q.y)/max(-mv.z,1.);}`,
      fragmentShader: `varying float vA;varying vec3 vC;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vC,vA*exp(-d*d*3.)*smoothstep(1.,.7,d));}` });
    const pts = new T.Points(pg, pm); pts.frustumCulled = false; pts.renderOrder = 2; scene.add(pts); parts.push(pts) }
  const below = parts.filter(p => !p.userData.isle); // hidden from the pond's mirror like the ground it hangs from (it sits at or below the rim)
  return { parts, below, rocks, fall, set visible(v) { parts.forEach(p => p.visible = v) },
    update(t) { for (const r of rocks) { const u = r.userData; r.position.y = u.y + Math.sin(t * u.sp + u.ph) * 1.1; r.rotation.y = u.r0 + t * u.spin } } };
}
