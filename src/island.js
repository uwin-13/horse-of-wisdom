// The island floats. Under the meadow: layered rock narrowing into the cloud sea, roots and moss hanging from the sod,
// loose stones drifting below, the brook and its thin waterfall from the cove, and small islands out in the haze.
import { NOISE, WORLD, AIR, height, rimR, spurR, lookK, brook, brookL, BROOK, COVE, LOOKOUTS, POND, SPUR } from './glsl.js';
import { U, pick } from './shared.js';
import { EDGE, AN, SEA, ringA } from './world.js';
const T = THREE, TAU = Math.PI * 2, AIRU = ['uT', 'uG0', 'uG1', 'uDis', 'uFog', 'uFogW', 'uMoonDir', 'uMoonI', 'uTint', 'uWisp', 'uSnow'];
const hsh = (i, j, s) => { let h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ Math.imul(s, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296 };
const N2 = (x, y, s = 0) => { const i = Math.floor(x), j = Math.floor(y); let f = x - i, g = y - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); const a = hsh(i, j, s), b = hsh(i + 1, j, s), c = hsh(i, j + 1, s), d = hsh(i + 1, j + 1, s); return a + (b - a) * f + (c - a) * g + (a - b - c + d) * f * g };
// periodic in x (period P), for noise that runs around the island without a seam
const NP = (x, y, P, s) => { const i = Math.floor(x), j = Math.floor(y); let f = x - i, g = y - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); const i0 = ((i % P) + P) % P, i1 = (i0 + 1) % P, a = hsh(i0, j, s), b = hsh(i1, j, s), c = hsh(i0, j + 1, s), d = hsh(i1, j + 1, s); return a + (b - a) * f + (c - a) * g + (a - b - c + d) * f * g };
const N3 = (x, y, z, s) => (N2(x, y, s) + N2(y + 3.1, z, s + 1) + N2(z + 7.7, x, s + 2)) / 3; // cheap 3D value noise
const relief = (x, d, z) => { const q1 = 2 * N3(x / 38, d / 46 + 3, z / 38, 21) - 1, q2 = 2 * N3(x / 17 + 5, d / 23, z / 17, 25) - 1, rg = 1 - Math.min(1, Math.abs(q1) * 2.2), rg2 = 1 - Math.min(1, Math.abs(q2) * 2.2); return 13 * (rg * rg - .3) + 5 * (rg2 * rg2 - .3) + 2 * (N3(x / 8, d / 11, z / 8, 22) - .5) }; // buttresses and gullies, lumps: in space, so they keep their size and do not converge
const sst = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x) };
let sd = 4242; const rl = () => ((sd = (sd * 16807) % 2147483647) / 2147483647); // its own numbers, so nothing else moves

// ---- the shape under the meadow. a: angle (atan2(x, z)), d: metres below the ground's last ring. Returns [x, y, z].
const top = a => { const sx = Math.sin(a), cz = Math.cos(a), R = rimR(sx, cz) + EDGE; return [R, height(sx * R, cz * R)] };
const DEP = a => 60 + 75 * N2(Math.sin(a) * 1.3 + 9, Math.cos(a) * 1.3, 3);
export const KEEL = { x: 34, z: -22, d: 150 }; // the mass leans: its deepest point is off the middle, under the south-west of the meadow
// the rock is laid down in beds 3 to 22 m thick, tilted (they dip to the north-east) and wandering, so they never read as rings.
// Each starts with a shelf (facing up, where moss holds), stands as a face, and is undercut at its foot; in many places a bed
// shows no step at all.
const BEDS = (() => { const b = [0]; for (let k = 0; b[k] < 320; k++) { const h = hsh(k, 3, 77); b.push(b[k] + 3 + 19 * h * h) } return b })();
const TILT = [.10, -.07];
export function bed(a, d) {
  const sx = Math.sin(a), cz = Math.cos(a), dd = d + 150 * (sx * TILT[0] + cz * TILT[1]) + 7 * (N2(sx * 1.6 + 2, cz * 1.6, 41) - .5) * 2 + 2.4 * (N2(sx * 5, cz * 5, 42) - .5) + 18;
  let k = 0; while (k < BEDS.length - 2 && BEDS[k + 1] <= dd) k++; const f = Math.min(1, Math.max(0, (dd - BEDS[k]) / (BEDS[k + 1] - BEDS[k]))); return [k, f, BEDS[k + 1] - BEDS[k]];
}
// chunks broken out of the mass: angle, depth, half-width (rad), half-height (m), how deep (fraction of the radius)
const CHUNKS = [[.7, 38, .16, 16, .10], [2.2, 70, .22, 22, .14], [3.6, 24, .12, 12, .07], [4.4, 95, .25, 30, .18], [5.5, 55, .14, 20, .11], [1.4, 120, .3, 26, .2], [-2.6, 30, .09, 9, .06]];
export function side(a, d) {
  const sx = Math.sin(a), cz = Math.cos(a), sp = spurR(sx, cz), [Rt, y0] = top(a), R0 = Rt - sp, D = DEP(a), cove = Math.exp(-(1 - Math.cos(a - COVE.a)) * 2 / (COVE.w * COVE.w) * .5), Dk = KEEL.d;
  // two profiles: the broad mass, which ends at D (different all round), and a long leaning keel that all of it narrows to
  const v = Math.min(d / D, 1), w = Math.min(d / Dk, 1);
  const k1 = Math.pow(1 - Math.pow(v, 1.35), 1.25), k2 = .30 * Math.pow(1 - w * w, .7); let k = Math.pow((k1 * k1 * k1 + k2 * k2 * k2) / 1.027, 1 / 3); /* exactly 1 at the top ring: no shelf between the ground and the rock */ // a soft join, no crease
  k += .005 * Math.sin(Math.min(d / 3, 1) * Math.PI) * (1 - cove); // the sod rolls over before the rock begins
  k -= .035 * Math.sin(Math.min(d / 26, 1) * Math.PI) * sst(.45, .75, N2(sx * 2.3 + 5, cz * 2.3, 14)) * (1 - cove) * (1 - sp / 9); // undercut below the sod in places, so the lip overhangs
  const rr0 = R0 * k, px = sx * rr0, pz = cz * rr0, lob = N3(px / 90 + d * .004, d / 80, pz / 90, 11) * .6 + N3(px / 40, d / 40, pz / 40, 12) * .4;
  k *= 1 + (.07 + .18 * Math.pow(w, 1.2)) * (lob - .5) * 2 * sst(0, 10, d); // buttresses, turning slowly with depth (none at the very top: the rock meets the ground's last ring exactly, no gap)
  for (const [ca, cd, cw, ch, cq] of CHUNKS) { const da = (1 - Math.cos(a - ca)) * 2 / (cw * cw), dz = (d - cd) / ch; k *= 1 - cq * Math.exp(-da - dz * dz) * (1 - cove) }
  const [bk, f, th] = bed(a, d), u = a / TAU, sc = sst(8, 45, R0 * k), A = th * (.06 + .26 * NP(u * 9 + bk * 3.7, bk * .9, 9, 43)) * sst(.35, .7, NP(u * 23 + bk * 1.3, bk, 23, 44)) * Math.min(1, d / 5) * sc;
  const ledge = A * (sst(0, .18, f) - sst(.70, 1, f)) + A * .3 * sst(.3, .6, f) * (NP(u * 60, bk * 2.1, 60, 45) - .5); // shelf, face, undercut
  const bx = u * (50 + 40 * hsh(bk, 1, 48)) + bk * .37, bi = Math.floor(bx), bw = sst(.75, 1, bx - bi), blk = (hsh(bi, bk, 49) + (hsh(bi + 1, bk, 49) - hsh(bi, bk, 49)) * bw - .5) * Math.min(th, 12) * .30 * Math.min(1, d / 4) * sc; // jointed blocks, each standing out its own way
  const crack = Math.pow(1 - Math.abs(2 * NP(u * 64 + bk * 5.3, d / 30, 64, 46) - 1), 6) * Math.min(1, d / 4) * 2.2 * sc; // a few deep clefts between blocks
  let rel = relief(px, d, pz) * sst(0, 22, d) * (1 - .5 * cove) * sst(8, 50, rr0), r = Math.max(R0 * k + rel + (ledge + blk - crack) * Math.min(1, k * 5), 1.2);
  { let sb = 0; for (const L of LOOKOUTS) if (L.name !== 'arch') { const w = SPUR.w * (1 + d / 14), q = (1 - Math.cos(a - L.a)) / (1 - Math.cos(w)); sb += SPUR.d * Math.exp(-q * q) / (1 + d / 14) } r += sp * Math.exp(-d / 6) + sb * (1 - Math.exp(-d / 6)) * Math.exp(-d / 40) * (1 + .2 * Math.sin(d * .3)) } // round 4: the buttress broadens as it goes down (no pinch beside it) // under a lookout's spur the rock runs down as a buttress
  const lean = Math.pow(sst(0, Dk, d), .8); // the mass leans toward the keel as it goes down
  return [sx * r + KEEL.x * lean, y0 - d, cz * r + KEEL.z * lean, lob * .6 + sst(-6, 9, rel) * .4, bk, f];
}
// how far the mass reaches at a point under it (radius from the leaning centre), for placing the hanging keels
export const reachAt = (a, d) => { const p = side(a, d), l = Math.pow(sst(0, KEEL.d, d), .8); return Math.hypot(p[0] - KEEL.x * l, p[2] - KEEL.z * l) };

// one material for all rock: beds of grey stone with darker partings, moss on shelves and on what faces up near the top,
// lit by the moon with a cool rim on the far side and a faint glow from the cloud below, so no side goes flat black
const ROCK = (isle, dim) => new T.ShaderMaterial({ uniforms: { ...pick(...AIRU), uAir: { value: isle ? .0036 : .0062 } }, defines: isle ? (dim ? { ISLE: 1, DIM: 1 } : { ISLE: 1 }) : {},
  vertexShader: `attribute vec2 dg,sf;attribute float cv;varying vec3 wp,vN;varying vec2 vG,vS;varying float vC;void main(){vC=cv;vS=sf;vec4 w=modelMatrix*vec4(position,1.);wp=w.xyz;vN=normalize(mat3(modelMatrix)*normal);vG=dg;gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader: `varying vec3 wp,vN;varying vec2 vG,vS;varying float vC;uniform float uAir,uSnow;${NOISE}${WORLD}${AIR}void main(){
    #ifdef ISLE
    float kk=uDis.z*2.6-length(wp.xz-uDis.xy)+(fbm(vec2(atan(wp.x,wp.z)*40.,wp.y*.06))-.5)*170.;if(uDis.z>.01&&kk>0.)discard;float k=-9.;
    #else
    float k=gone(wp.xz);if(k>0.)discard;
    #endif
    float D=distance(wp,cameraPosition),d=vG.x,gr=vG.y,f=vS.y;vec3 n0=normalize(vN),V=normalize(cameraPosition-wp);
    // grain in three dimensions (no stretching round the island), cracks, finer close up
    float nf=1.-smoothstep(40.,240.,D),nf2=1.-smoothstep(8.,45.,D);vec3 q=wp*.16;float f1=vn3(q),f2=vn3(q*2.7+7.),f3=nf>.01?vn3(q*7.9+19.):.5,f4=nf2>.01?vn3(q*23.+5.):.5;
    float cr=1.-(1.-smoothstep(.0,.045,abs(vn3(wp*vec3(.11,.05,.11)+3.)-.5)))*nf;
    vec3 bump=vec3(0.);if(nf>.01)bump=(vec3(vn3(q*1.9+31.),vn3(q*1.9+47.),vn3(q*1.9+59.))-.5)*(.5+f3)*nf*(1.-gr);if(nf2>.01)bump+=(vec3(vn3(q*9.+13.),vn3(q*9.+29.),vn3(q*9.+41.))-.5)*nf2*.8*(1.-gr);vec3 n=normalize(n0+bump*.9);
    float bedc=fract(vS.x*.618+.3);vec3 rock=mix(vec3(.040,.041,.046),vec3(.085,.080,.076),bedc)*(.55+.70*f1*f1+.35*f2+.30*(f3-.5));rock*=(.85+.3*vn3(wp*vec3(.30,.55,.30)+vS.x*7.))*(1.+(f4-.5)*.5*nf2);
    rock=mix(rock,vec3(.060,.050,.044),smoothstep(.55,.85,vn3(wp*.02+9.))*.5); // warmer, iron-stained patches
    rock*=mix(1.,.45,smoothstep(.80,1.,f))*mix(.55,1.,cr)*(.55+.6*smoothstep(.15,.75,vC)); // dark under each undercut, in the clefts and gullies
    float up=n0.y,moss=smoothstep(.15,.55,up+(f2-.5)*.4)*(1.-smoothstep(15.,95.,d))+smoothstep(.62,.85,vn3(wp*.35))*.45*(1.-smoothstep(3.,28.,d))+smoothstep(.0,.3,up)*smoothstep(.25,0.,f)*.5*(1.-smoothstep(30.,110.,d));
    moss=smoothstep(.0,1.,moss*(.75+.5*f1)-(f3-.5)*.35);vec3 c=mix(rock,mix(vec3(.026,.032,.024),vec3(.040,.054,.032),f2*f2)*(.75+.5*f3),clamp(moss,0.,1.)*.8);
    vec3 turf=mix(vec3(.012,.016,.016),vec3(.020,.032,.026),f2);
    #ifdef ISLE
    turf=mix(vec3(.010,.017,.016),vec3(.022,.034,.027),f2*f1*1.6);
    #endif
    c=mix(c,turf,gr);
    float ml=dot(n,uMoonDir),lit=max(ml,0.)*.95+pow(max(ml*.5+.5,0.),3.)*.22;float rimL=pow(1.-max(dot(n,V),0.),3.)*(.35+.65*max(dot(-V,uMoonDir)*.5+.5,0.))*smoothstep(4.,16.,d);
    float bel=smoothstep(SEA_+80.,SEA_,wp.y)*max(-n.y*.6+.4,0.);
    #ifndef ISLE
    lit*=1.-.75*gr; // the sod rolling over the lip stays as dark as the ground's last strip above it
    #endif

    c=c*vec3(.84,.92,1.08)*(.19+.22*max(n.y,0.)+.08*f1)+c*vec3(.78,.88,1.)*lit*2.8*uMoonI+vec3(.030,.040,.060)*rimL*uMoonI*RIMK+uFog*.45*bel*vec3(.7,.8,1.)+vec3(.006,.008,.012);
    c=mix(c,vec3(.20,.25,.32)*(.3+.7*max(n.y,0.)),uSnow*.7*smoothstep(.3,.7,n.y));
    float cl=smoothstep(SEA_+30.,SEA_-30.,wp.y+(vn(wp.xz*.05+uT*.02)-.5)*18.);vec3 cc=mix(uFog*.95,uFog*1.25,vn(wp.xz*.04+uT*.01))+vec3(.20,.26,.36)*.25*uMoonI;c=mix(c,cc,cl*.92);
    float oc=smoothstep(170.,300.,length(cameraPosition.xz));
    #ifdef DIM
    c*=.62;c=air(c,wp,uAir*1.35); // the dark horse's island: quiet, further into the haze
    #else
    c=air(c,wp,uAir*mix(1.,.5,oc)); // round 4: seen from out over the cloud the air is clearer, so the rock keeps its moonlit and shadowed sides
    #endif
    c+=ember(k);gl_FragColor=vec4(c,1.);}`.replace(/SEA_/g, '(' + SEA.toFixed(1) + ')').replace(/RIMK/g, isle ? '2.2' : '1.') });

// a little island: a dome of turf on beds of rock that step inward to a ragged foot. o: deep (depth / R), lob (how far the foot
// breaks into spires), skew (the foot leans), na/nt/nj (resolution)
function isleGeo(R, seed, o = {}) {
  const NA = o.na || 96, NT = o.nt || 7, NJ = o.nj || 48, Dp = R * (o.deep || 1.9), LB = o.lob ?? 1, SK = o.skew || 0, BE = o.belly || 1.2, v = [], dg = [], ix = [], sf = [], cv = [];
  const bedsR = []; { let y = 0, k = 0; while (y < Dp + R) { bedsR.push(y); { const h = hsh(k++, seed, 71); y += R * (.04 + .55 * h * h * h) } } bedsR.push(1e9) }
  const NOT = [0, 1, 2, 3].map(n => [hsh(n, seed, 81) * TAU, (.15 + .7 * hsh(n, seed, 82)) * Dp, .25 + .35 * hsh(n, seed, 83), Dp * (.08 + .12 * hsh(n, seed, 84))]); // round 4: bites broken out of each island's underside, its own silhouette
  const rad = (a, d) => { const sx = Math.sin(a), cz = Math.cos(a), u = Math.min(d / Dp, 1), au = a / TAU; let k = Math.pow(1 - Math.pow(u, BE), 1.15);
    k *= 1 + (.08 + .45 * LB * Math.pow(u, 1.4)) * (N2(sx * 1.9 + d / R * .3 + seed, cz * 1.9, seed) * .7 + N2(sx * 4.5, cz * 4.5 + d / R * .5, seed + 9) * .3 - .5) * 2;
    for (const [na, nd, nq, nh] of NOT) { const da = (1 - Math.cos(a - na)) * 6, dz = (d - nd) / nh; k *= 1 - nq * Math.exp(-da - dz * dz) }
    const dd = d + R * .08 * (N2(sx * 1.5 + seed, cz * 1.5, seed + 4) - .5) * 2 + R * k * (.28 * sx * Math.sin(seed) + .2 * cz * Math.cos(seed * 1.7)); /* tilted beds */ let b = 0; while (bedsR[b + 1] <= dd) b++; const f = (dd - bedsR[b]) / (bedsR[b + 1] - bedsR[b]), th = bedsR[b + 1] - bedsR[b];
    const A = th * (.12 + .28 * NP(au * 12 + b * 2.3, b, 12, seed + 5)) * (1 - .5 * u), bx = au * 26 + b * .37, bi = Math.floor(bx), bw = sst(.8, 1, bx - bi), blk = (hsh(bi, b + seed, 49) + (hsh(bi + 1, b + seed, 49) - hsh(bi, b + seed, 49)) * bw - .5) * th * .34 * Math.min(1, k * 3);
    const r = R * k + (A * (sst(0, .15, f) - sst(.78, 1, f)) + blk * Math.min(1, d / (R * .1))) * Math.min(1, k * 4); return [Math.max(r, R * .02), b, f] };
  const rim0 = a => .88 + .24 * N2(Math.sin(a) * 1.7 + seed, Math.cos(a) * 1.7, seed + 1);
  for (let i = 0; i <= NT + NJ; i++) for (let j = 0; j < NA; j++) {
    const a = j / NA * TAU, sx = Math.sin(a), cz = Math.cos(a), e = rim0(a); let x, y, z, d, g, b = 0, f = 0;
    if (i <= NT) { const t = i / NT, r = R * e * t; x = sx * r; z = cz * r; y = R * .10 * (1 - t * t) + (N2(x * .3 + seed, z * .3, seed + 2) - .5) * R * .07 - (t > .85 ? (t - .85) * R * .25 : 0); d = -1; g = 1 }
    else { d = Dp * Math.pow((i - NT) / NJ, 1.1); const q = rad(a, d); x = sx * q[0] * e + SK * d * .35; z = cz * q[0] * e; y = -R * .04 - d; g = 1 - sst(0, R * .05, d); b = q[1]; f = q[2] }
    v.push(x, y, z); dg.push(Math.max(d, 0) + (o.dOff || 0), o.dOff ? 0 : g); sf.push(b + seed, f); cv.push(.45 + .3 * N2(sx * 3 + seed, d * .1, seed + 8)); if (i < NT + NJ) { const k = i * NA + j, l = i * NA + (j + 1) % NA; ix.push(k, l, k + NA, l, l + NA, k + NA) }
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setAttribute('dg', new T.Float32BufferAttribute(dg, 2)); g.setAttribute('sf', new T.Float32BufferAttribute(sf, 2)); g.setAttribute('cv', new T.Float32BufferAttribute(cv, 1)); g.setIndex(ix); g.computeVertexNormals(); if (g.attributes.normal.getY(0) < 0) { ix.reverse(); g.setIndex(ix); g.computeVertexNormals() } return g;
}
// a loose rock: a broken shard of the same stone, cut by a few planes, its broken top flatter (moss and a little turf hold there),
// its foot drawn out into a point
function boulderGeo(R, seed) {
  const g = new T.SphereGeometry(1, 40, 28), P = g.attributes.position, n = P.count, dg = [], sf = [], cv = [], N3 = (x, y, z, s) => (N2(x, y, s) + N2(y + 3.1, z, s + 1) + N2(z + 7.7, x, s + 2)) / 3;
  const pl = [[0, 1, 0, .32 + .1 * hsh(seed, 1, 5)]]; for (let i = 0; i < 9; i++) { const u = hsh(seed, i, 6) * TAU, c = hsh(seed, i, 7) * 1.5 - .9, sn = Math.sqrt(1 - c * c); pl.push([Math.cos(u) * sn, c, Math.sin(u) * sn, .62 + .38 * hsh(seed, i, 8)]) }
  const ex = .7 + .5 * hsh(seed, 2, 9);
  for (let i = 0; i < n; i++) { let x = P.getX(i), y = P.getY(i), z = P.getZ(i); let l = 9; for (const [a, b, c, d] of pl) { const q = a * x + b * y + c * z; if (q > 1e-3) l = Math.min(l, d / q) } l = Math.min(l, 1.6); l *= 1 + .05 * (N3(x * 4 + seed, y * 4, z * 4, seed) - .5);
    const yy = y * l * (y < 0 ? 1.5 + .6 * hsh(seed, 3, 9) : 1); P.setXYZ(i, x * l * R * ex, yy * R, z * l * R); dg.push(Math.max(0, -yy * R) + .5, sst(.92, .99, y) * .9); sf.push(seed + Math.floor((1 - y) * 2.2), .5); cv.push(.5) }
  g.setAttribute('dg', new T.Float32BufferAttribute(dg, 2)); g.setAttribute('sf', new T.Float32BufferAttribute(sf, 2)); g.setAttribute('cv', new T.Float32BufferAttribute(cv, 1)); g.computeVertexNormals(); return g;
}

// the small islands. a: direction from the middle, r: distance, y: height of the turf, R: size. The one marked dark waits for section F.
const DK = LOOKOUTS.find(l => l.name === 'dark'), DKR = 185;
export const ISLES = [
  { a: -100, r: 250, y: 30, R: 16, trees: 5, deep: 2.3, lob: 1.1, fall: 1, belly: 2.2 }, // near, with its own thread of waterfall
  { a: -126, r: 680, y: 90, R: 30, trees: 7, deep: 1.5, lob: .7, belly: 1.6 }, // far and high, beside the moon
  { a: 146, r: 340, y: 16, R: 13, trees: 2, deep: 2.4, lob: 1.2, skew: .25, arch: 1 }, // a little stone arch on it
  { a: 100, r: 640, y: 40, R: 36, trees: 11, deep: .9, lob: 1.3, belly: 3 }, // far, broad and wooded
  { a: -58, r: 450, y: 38, R: 20, trees: 4, deep: 2.0, lob: 1.6, skew: -.2, belly: 2.6 },
  { a: 12, r: 330, y: 62, R: 7, trees: 0, deep: 5.5, lob: 1.5, belly: .8, skew: .3 }, // a rocky spire
  { a: 177, r: 470, y: 34, R: 11, trees: 1, deep: 2.6, lob: 1.0, belly: 1.8, lone: 1 }, // one great tree, framed by the arch on the rim
  { x: DK.x + Math.sin(DK.a - .17) * DKR, z: DK.z + Math.cos(DK.a - .17) * DKR, y: 16, R: 10, trees: 1, deep: 1.7, lob: 1.5, belly: 2.4, dark: 1 }, // a little to the left of straight out, so the horse at the lookout does not hide it
].map((s, i) => { if (s.x === undefined) { const a = s.a * Math.PI / 180; s.x = Math.sin(a) * s.r; s.z = Math.cos(a) * s.r } s.seed = 3 + i * 7; return s });
{ const s = ISLES.find(s => s.dark), dx = DK.x - s.x, dz = DK.z - s.z, l = Math.hypot(dx, dz); DK.isle = s; s.horse = { x: s.x + dx / l * s.R * .40, y: s.y + s.R * .08, z: s.z + dz / l * s.R * .40, yaw: Math.atan2(dx, dz) } } // where the dark horse would stand, facing the lookout

export function island(S) {
  const scene = S.scene, parts = [], rocks = [];
  // ---- the underside, joined ring for ring to the ground's last ring
  { const NJ = 210, A2 = AN * 2, v = [], dg = [], ix = [], cv = [], sf = []; for (let i = 0; i <= NJ; i++) for (let j = 0; j < A2; j++) { const a = ringA(j, A2), d = i === 0 ? 0 : KEEL.d * Math.pow(i / NJ, 1.35); const P = side(a, d); v.push(P[0], P[1], P[2]); dg.push(d, 1 - sst(.4, 2.2, d)); cv.push(P[3]); sf.push(P[4], P[5]); if (i < NJ) { const k = i * A2 + j, l = i * A2 + (j + 1) % A2; ix.push(k, l, k + A2, l, l + A2, k + A2) } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setAttribute('dg', new T.Float32BufferAttribute(dg, 2)); g.setAttribute('cv', new T.Float32BufferAttribute(cv, 1)); g.setAttribute('sf', new T.Float32BufferAttribute(sf, 2)); g.setIndex(ix); g.computeVertexNormals(); { const n = g.attributes.normal, k = 20 * A2; if (n.getX(k) * v[k * 3] + n.getZ(k) * v[k * 3 + 2] < 0) { ix.reverse(); g.setIndex(ix); g.computeVertexNormals() } }
    const mat = ROCK(0), SN = 16, per = A2 * 6; for (let k = 0; k < SN; k++) { /* in sectors, so only what could be seen is drawn */ const sg = new T.BufferGeometry(); for (const n of ['position', 'normal', 'dg', 'cv', 'sf']) sg.setAttribute(n, g.attributes[n]); const lo = Math.floor(k * A2 / SN), hi = Math.floor((k + 1) * A2 / SN), sub = []; for (let i = 0; i < NJ; i++) for (let t = lo * 6; t < hi * 6; t++) sub.push(ix[i * per + t]); sg.setIndex(sub); const bb = new T.Box3(), pv = new T.Vector3(); for (const q of sub) bb.expandByPoint(pv.fromArray(v, q * 3)); sg.boundingSphere = bb.getBoundingSphere(new T.Sphere()); const m = new T.Mesh(sg, mat); m.userData.under = 1; scene.add(m); parts.push(m) } }
  // ---- two lesser keels hanging from the mass, off to either side of the main one, their tops buried in it
  { const mat = ROCK(0); for (const [a, R, dp, sd, rho] of [[2.5, 30, 3.6, 91, 78], [-.9, 24, 4.3, 97, 88], [4.4, 18, 3.4, 103, 95]]) { let d = 10; while (d < 150) { let ok = true; for (let t = -.5; t <= .5 && ok; t += .125) ok = reachAt(a + t, d) > rho + R * 1.2 + 4; if (!ok) break; d += 2 } d = Math.max(10, d - 8);
    const l = Math.pow(sst(0, KEEL.d, d), .8), x = Math.sin(a) * rho + KEEL.x * l, z = Math.cos(a) * rho + KEEL.z * l, y = top(a)[1] - d;
    const me = new T.Mesh(isleGeo(R, sd, { na: 96, nt: 3, nj: 60, deep: dp, lob: 1.3, skew: .15, belly: 1.5, dOff: d }), mat); me.position.set(x, y, z); me.rotation.y = a; me.userData.under = 1; scene.add(me); parts.push(me) } }
  // ---- roots and moss hanging from the sod and the first ledges
  let rootM, rootG;
  { const N = 1300, o = new Float32Array(N * 4), r = new Float32Array(N * 4); let ca = 0, cd = 0, cm = 0, cn = 0, cw = 0; for (let i = 0; i < N; i++) { if (cn-- <= 0) { ca = rl() * TAU; cm = rl() < .35 ? 1 : 0; const kb = rl(); cd = kb < .5 ? .5 + rl() * 1.2 : BEDS[1 + (kb < .8 ? 0 : kb < .93 ? 1 : 2)] - .4; cn = 4 + rl() * 16 | 0; cw = 2 + rl() * 5 } const a = ca + (rl() - .5) * cw / 150, moss = cm > .5, d = Math.max(.4, cd + (rl() - .5) * 1.0), p = side(a, d), q = side(a, d + 1.5), out = Math.hypot(p[0], p[2]) > Math.hypot(q[0], q[2]) ? .15 : Math.hypot(q[0], q[2]) - Math.hypot(p[0], p[2]) + .3, L = moss ? .6 + rl() * 2.6 : 1.5 + Math.pow(rl(), 1.6) * 13; const s = 1 + out / Math.hypot(p[0], p[2]); o.set([p[0] * s, p[1] + .2, p[2] * s, L], i * 4); r.set([moss ? 1 : 0, rl(), rl() * 6.28, a], i * 4) }
    const S8 = 6, pv = []; for (let k = 0; k <= S8; k++) pv.push(-1, k / S8, 0, 1, k / S8, 0); const ix = []; for (let k = 0; k < S8; k++) { const b = k * 2; ix.push(b, b + 1, b + 2, b + 1, b + 3, b + 2) }
    rootG = (o, r, N) => { const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pv, 3)); g.setIndex(ix); g.setAttribute('o', new T.InstancedBufferAttribute(o, 4)); g.setAttribute('r', new T.InstancedBufferAttribute(r, 4)); g.instanceCount = N; return g }; const g = rootG(o, r, N);
    const m = new T.ShaderMaterial({ side: T.DoubleSide, uniforms: pick(...AIRU), vertexShader: `attribute vec4 o,r;varying vec3 vC;varying float vK;${NOISE}${WORLD}${AIR}void main(){float t=position.y,L=o.w;vec3 b=(modelMatrix*vec4(o.xyz,1.)).xyz;
      vec2 out2=vec2(sin(r.w),cos(r.w));float sw=sin(uT*.5+r.z)*.25+sin(uT*1.3+r.z*2.)*.08;vec3 p=b+vec3(out2.x*(t*.5+sw*t*t),-t*L,out2.y*(t*.5+sw*t*t));p.xz+=vec2(-out2.y,out2.x)*sin(t*3.+r.z)*.35*t*(1.-r.x*.5);
      float D=distance(p,cameraPosition);float w=r.x>.5?(.22+.26*r.y)*(1.-t*.80)*(.75+.5*sin(t*9.+r.z*3.)*sin(t*9.+r.z*3.)):(.10+.20*r.y)*min(1.5,.6+L*.07)*pow(1.-t*.94,1.4);w=max(w,D*.0006);vec3 s=normalize(cross(vec3(0.,1.,0.),p-cameraPosition));p+=s*position.x*w;
      vec3 c=r.x>.5?mix(vec3(.020,.027,.021),vec3(.036,.048,.035),r.y):mix(vec3(.030,.026,.024),vec3(.068,.058,.050),r.y);c*=.5+1.4*max(dot(vec3(out2.x,0.,out2.y),uMoonDir),0.)*uMoonI;c*=1.-.35*t;c=mix(c,vec3(.014,.016,.020),smoothstep(25.,110.,D)*.8);
      vK=gone(p.xz);vC=air(c,p,.0062);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`, fragmentShader: `varying vec3 vC;varying float vK;void main(){if(vK>0.)discard;gl_FragColor=vec4(vC,1.);}` });
    rootM = m; const me = new T.Mesh(g, m); me.frustumCulled = false; me.userData.under = 1; scene.add(me); parts.push(me) }
  // ---- loose boulders, drifting, sizes from a cart to a house, a few roots trailing from each
  { const mat = ROCK(0); for (let i = 0; i < 11; i++) { const R = 1.2 + Math.pow(rl(), 1.8) * 7, a = (i + rl() * .7) / 11 * TAU + .4, d = 12 + rl() * 55, p = side(a, d), rr = Math.hypot(p[0], p[2]) + 12 + R * 2 + rl() * 36; const me = new T.Mesh(boulderGeo(R, 50 + i * 13), mat); me.position.set(Math.sin(a) * rr, p[1], Math.cos(a) * rr); me.rotation.y = rl() * TAU; me.userData = { y: p[1], ph: rl() * TAU, sp: .05 + rl() * .06, spin: (rl() - .5) * .02, r0: me.rotation.y }; scene.add(me); parts.push(me); rocks.push(me);
    const nr = 6 + (R * 3 | 0), o = new Float32Array(nr * 4), r = new Float32Array(nr * 4); for (let k = 0; k < nr; k++) { const t = rl() * TAU, q = R * (.45 + .3 * rl()); o.set([Math.sin(t) * q, R * (.05 + .2 * rl()), Math.cos(t) * q, .6 + rl() * R * .8], k * 4); r.set([0, rl(), rl() * 6.28, t], k * 4) } const rm = new T.Mesh(rootG(o, r, nr), rootM); rm.frustumCulled = false; me.add(rm) } }
  // ---- small islands out in the haze, a few firs on each
  { const mat = ROCK(1), matD = ROCK(1, 1), M = new T.Matrix4(), Q = new T.Quaternion(), Sv = new T.Vector3(), E = new T.Euler(); for (const s of ISLES) { const me = new T.Mesh(isleGeo(s.R, s.seed, { na: 112, nt: 7, nj: 54, deep: s.deep, lob: s.lob, skew: s.skew, belly: s.belly }), s.dark ? matD : mat); me.position.set(s.x, s.y, s.z); me.rotation.y = s.seed; scene.add(me); me.updateMatrixWorld(true); me.matrixAutoUpdate = false; me.userData.isle = 1; parts.push(me); s.mesh = me;
    if (s.trees && S.forest.geo) { const im = new T.InstancedMesh(S.forest.geo, S.forest.mat, s.trees); const ca = rl() * TAU; for (let k = 0; k < s.trees; k++) { let a = ca + (rl() - .5) * 2.2, r = s.R * (.12 + .6 * rl()), h = s.R * (.25 + .35 * rl()) + 2 + (k === 0 ? s.R * .25 : 0); if (s.horse) { a = Math.atan2(s.x - s.horse.x, s.z - s.horse.z) + .5; r = s.R * .32; h = 13 } if (s.lone) { r = s.R * .1; h = s.R * 1.5 + 6 } const x = s.x + Math.sin(a) * r, z = s.z + Math.cos(a) * r; im.setMatrixAt(k, M.compose(new T.Vector3(x, s.y + s.R * .08 * (1 - r * r / (s.R * s.R)) - .4, z), Q.setFromEuler(E.set(0, rl() * 6, 0)), Sv.set(h * .74, h, h * .74))) } im.boundingSphere = new T.Sphere(new T.Vector3(s.x, s.y + 8, s.z), s.R + 20); im.userData.isle = 1; scene.add(im); parts.push(im) }
    if (s.arch) { const g = new T.TorusGeometry(s.R * .34, s.R * .075, 7, 22, Math.PI), P = g.attributes.position, n = P.count, dg = [], sf = [], cv = []; for (let k = 0; k < n; k++) { P.setX(k, P.getX(k) * (1 + .12 * (N2(k * .7, 1, 5) - .5))); dg.push(4, 0); sf.push(s.seed + 2, .5); cv.push(.6) } g.setAttribute('dg', new T.Float32BufferAttribute(dg, 2)); g.setAttribute('sf', new T.Float32BufferAttribute(sf, 2)); g.setAttribute('cv', new T.Float32BufferAttribute(cv, 1)); g.computeVertexNormals();
      const am = new T.Mesh(g, mat); am.position.set(s.x - s.R * .15, s.y + s.R * .02, s.z); am.rotation.y = Math.atan2(s.x, s.z) + Math.PI / 2 + .5; am.userData.isle = 1; scene.add(am); parts.push(am) } } }
  // ---- far loose rocks, shards drifting out in the haze all round, so every heading has something floating in it
  { const mat = ROCK(1); for (let i = 0; i < 9; i++) { const a = (i + .5 * hsh(i, 1, 61)) / 9 * TAU, r = 560 + 520 * hsh(i, 2, 61), R = 2.5 + 5 * hsh(i, 3, 61), y = -50 + 110 * hsh(i, 4, 61), me = new T.Mesh(boulderGeo(R, 700 + i * 11), mat); me.position.set(Math.sin(a) * r, y, Math.cos(a) * r); me.rotation.y = hsh(i, 5, 61) * TAU; me.userData = { y, ph: i, sp: .03, spin: .004 * (hsh(i, 6, 61) - .5), r0: me.rotation.y, isle: 1 }; scene.add(me); parts.push(me); rocks.push(me) } }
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
  // ---- worn stones at the lip, either side of the outflow and one in it, so the brook spills over rock and not out of a slot
  { const mat = ROCK(0), w1 = B.w(1); for (const [u, c, R, sk] of [[1.0, -(w1 + .7), .9, 0], [1.0, w1 + .8, .8, 1], [.985, -(w1 + 1.6), .6, 2], [.99, w1 + 1.9, .5, 3], [1.012, -.2, .45, 4], [.975, w1 + .2, .35, 5], [1.02, w1 + 1.3, 1.0, 6], [1.02, -(w1 + 1.4), 1.0, 7]]) {
    const [x, z] = at(u, c), me = new T.Mesh(boulderGeo(R, 300 + sk * 17), mat); me.position.set(x, Math.min(height(x, z), brookL(1) + .2) - R * .35, z); me.rotation.set((hsh(sk, 1, 3) - .5) * .5, hsh(sk, 2, 3) * TAU, (hsh(sk, 3, 3) - .5) * .5); me.scale.set(1.3, .8, 1.1); scene.add(me); parts.push(me) } }
  // ---- the waterfall: a bright lip of foam at the spit, a sheet with streaks that widens, thins and breaks into spray,
  // and slow puffs of mist that grow and dissolve long before the cloud sea
  const fall = { x: 0, z: 0 }; let fallM; { const [x0, z0] = at(1, 0), y0 = brookL(1), ox = B.dx, oz = B.dz, rB = Math.hypot(x0, z0), aB = Math.atan2(x0, z0), N = 120, v = [], uv = [], ix = [], DR = 120, v0 = 4.2; fall.x = x0; fall.z = z0;
    const W = d => 1.0 + .05 * d + .0010 * d * d, path = []; /* round 4: widens more as it falls */ let last = 0; for (let i = 0; i <= N; i++) { const dw = DR * Math.pow(i / N, 1.6), t = Math.sqrt(dw / 4.9); let x = v0 * t; const y = y0 - dw; if (y < -5) { const dd = top(aB)[1] - y; for (const da of [-.012, 0, .012]) { const p = side(aB + da, Math.max(dd, 0)); x = Math.max(x, Math.hypot(p[0], p[2]) - rB + 2.6 + W(dw) * .15) } } x = Math.max(x, last); last = x; path.push([x, y, dw]); const w = W(dw) * (1 + .12 * Math.sin(dw * .07));
      for (let c = 0; c <= 4; c++) { const s = c / 2 - 1, cc = s * w, bow = .35 * (1 - s * s) * Math.min(1, dw / 6); v.push(x0 + ox * (x + bow) + oz * cc, y, z0 + oz * (x + bow) - ox * cc); uv.push(s, dw) } if (i < N) for (let c = 0; c < 4; c++) { const k = i * 5 + c; ix.push(k, k + 5, k + 1, k + 1, k + 5, k + 6) } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix);
    const m = fallM = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: pick(...AIRU), vertexShader: `uniform float uT;varying vec3 wp;varying vec2 vU;void main(){wp=(modelMatrix*vec4(position,1.)).xyz;vU=uv;float d=uv.y;wp.xz+=vec2(${oz.toFixed(4)},${(-ox).toFixed(4)})*(sin(uT*.45+d*.035)*.022+sin(uT*1.2+d*.09+1.)*.007)*d+vec2(${ox.toFixed(4)},${oz.toFixed(4)})*sin(uT*.3+d*.02)*.01*d;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`, // the ribbon sways a little as it falls
      fragmentShader: `varying vec3 wp;varying vec2 vU;${NOISE}${WORLD}${AIR}void main(){if(gone(wp.xz)>0.)discard;float d=vU.y,s=vU.x,tau=sqrt(d/4.9+.02);
        float st=vn(vec2(s*5.+3.,tau*6.-uT*2.4))*.50+vn(vec2(s*13.,tau*13.-uT*4.8))*.30+vn(vec2(s*33.,tau*27.-uT*8.5))*.20;float streak=smoothstep(.25,.85,vn(vec2(s*22.+7.,tau*2.2-uT*1.1)));
        float lo=smoothstep(10.,60.,d);float body=smoothstep(.30+.20*lo,.80,st);
        float edge=1.-smoothstep(mix(.55,.05,lo),1.,abs(s));float thin=mix(1.,.30,lo);
        float brk=mix(1.,smoothstep(.45,.75,vn(vec2(s*7.,tau*9.-uT*3.))*.7+st*.3),lo); // the sheet breaks into ropes and spray
        float a=edge*(.40+.60*body)*thin*brk*(1.-smoothstep(30.,78.,d))*smoothstep(0.,.5,d+.3);a=max(a,edge*smoothstep(1.6,0.,d)*.85*(.6+.4*st));
        float ml=.6+.4*max(dot(normalize(vec3(wp.x,0.,wp.z)),uMoonDir),0.);vec3 c=mix(vec3(.30,.38,.50),vec3(.78,.86,.98),body*(.6+.4*streak)*(1.-lo*.6))*ml*uMoonI*.66;
        c+=vec3(.85,.92,1.)*uMoonI*smoothstep(2.2,0.,d)*.45*(.5+.5*st); // the foam lip
        c=mix(c,mix(uFog,uFogW,.3)*1.3+vec3(.12,.15,.2),lo*.55);c=air(c,wp,.0050);gl_FragColor=vec4(c,a*.92);}` });
    const me = new T.Mesh(g, m); me.renderOrder = 2; me.frustumCulled = false; scene.add(me); parts.push(me);
    // mist: big soft puffs drifting out and down, growing as they go; spray: small bright drops in the lower half; foam at the lip
    const P = (dw0, dw1) => { const t = Math.min(1, Math.max(0, dw0 / DR)), k = Math.min(path.length - 1, Math.round(Math.pow(t, 1 / 1.6) * N)); return path[k] };
    const NM = 96, NSP = 200, NF = 46, NP = NM + NSP + NF, p = new Float32Array(NP * 3), q = new Float32Array(NP * 4); let n = 0;
    const put = (dw, side, out, kind, size) => { const [x, y1] = P(dw), y = dw > DR ? y0 - dw : y1; p.set([x0 + ox * (x + out) + oz * side, y, z0 + oz * (x + out) - ox * side], n * 3); q.set([rl() * 99, size, kind, dw], n * 4); n++ };
    for (let i = 0; i < NM; i++) { const dw = 22 + Math.pow(rl(), .6) * 118, w = W(Math.min(dw, DR)); put(dw, (rl() - .5) * w * 2.2, (rl() - .2) * w * .7, 0, (.6 + .8 * rl()) * (4 + dw * .19)) } // round 4: the mist gathers into a plume at the foot that sinks into the cloud sea
    for (let i = 0; i < NSP; i++) { const dw = 10 + rl() * 70, w = W(dw); put(dw, (rl() - .5) * w * 2.4, (rl() - .3) * w * .5, 1, .08 + .12 * rl()) }
    for (let i = 0; i < NF; i++) put(rl() * 3, (rl() - .5) * 3.4, rl() * 1.4 - .3, 2, .35 + rl() * .7);
    const pg = new T.BufferGeometry(); pg.setAttribute('position', new T.BufferAttribute(p, 3)); pg.setAttribute('q', new T.BufferAttribute(q, 4));
    const pm = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...pick(...AIRU, 'uPx') }, vertexShader: `attribute vec4 q;uniform float uPx;varying float vA,vK;varying vec3 vC;varying vec2 vR;${NOISE}${WORLD}${AIR}void main(){vK=q.z;vec3 p=position;float ph,a;vR=vec2(1.,0.);
        if(q.z<.5){ph=fract(uT*.020*(.7+.5*fract(q.x))+q.x);vec2 dr=vec2(sin(q.x*7.),cos(q.x*7.));p+=vec3(dr.x*ph*(5.+q.w*.08)+sin(uT*.1+q.x)*2.,-ph*12.,dr.y*ph*(5.+q.w*.08)+cos(uT*.08+q.x)*2.);a=sin(ph*3.1416)*mix(.10,.17,smoothstep(50.,110.,q.w))*(1.-smoothstep(125.,165.,q.w+ph*12.))*mix(.6,1.,smoothstep(20.,60.,q.w));float an=q.x*3.+uT*.05;vR=vec2(cos(an),sin(an));}
        else if(q.z<1.5){ph=fract(uT*.55*(.7+.6*fract(q.x*7.))+q.x);p+=vec3(sin(q.x*5.)*ph*2.,-ph*14.,cos(q.x*3.)*ph*2.);a=(1.-ph)*.30*(1.-smoothstep(55.,85.,q.w));}
        else{ph=fract(uT*.6+q.x);p+=vec3(sin(q.x*9.)*(.3+ph*.9),-ph*2.2+ph*(1.-ph)*1.2,cos(q.x*7.)*(.3+ph*.9));a=sin(ph*3.1416)*.30;}
        vec4 mv=viewMatrix*vec4(p,1.);vA=a*step(gone(p.xz),0.);vec3 mc=q.z<.5?mix(uFog,uFogW,.25)*1.35+vec3(.16,.2,.26)*uMoonI:vec3(.70,.80,.95)*uMoonI*.75;vC=air(mc,p,.0045);gl_Position=projectionMatrix*mv;gl_PointSize=min(uPx*900.*q.y*(q.z<.5?1.+ph*.8:1.)/max(-mv.z,1.),512.);}`,
      fragmentShader: `varying float vA,vK;varying vec3 vC;varying vec2 vR;${NOISE}void main(){vec2 c=gl_PointCoord-.5;float d=length(c)*2.;float s;if(vK<.5){c=vec2(c.x*vR.x-c.y*vR.y,c.x*vR.y+c.y*vR.x);float n=vn(c*4.+vR*7.)*.6+vn(c*9.-vR*3.)*.4;s=exp(-d*d*2.6)*smoothstep(.2,.75,n+.4-d*.4);}else s=vK<1.5?smoothstep(1.,.2,d):exp(-d*d*3.5);gl_FragColor=vec4(vC,vA*s);}` });
    const pts = new T.Points(pg, pm); pts.frustumCulled = false; pts.renderOrder = 2; scene.add(pts); parts.push(pts) }
  // a thread of water off the nearest small island, the same water seen from far away
  { const s = ISLES.find(s => s.fall); if (s) { const N = 60, v = [], uv = [], ix = [], a = Math.atan2(-s.x, -s.z), r0 = s.R * .86, x0 = s.x + Math.sin(a + .4) * r0, z0 = s.z + Math.cos(a + .4) * r0; for (let i = 0; i <= N; i++) { const dw = 95 * Math.pow(i / N, 1.5), w = .5 + .03 * dw + .0006 * dw * dw, out = Math.sqrt(dw / 4.9) * 2.2 + dw * .05; for (let c = 0; c <= 4; c++) { const t = c / 2 - 1; v.push(x0 + Math.sin(a + .4) * out + Math.cos(a + .4) * t * w, s.y - .4 - dw, z0 + Math.cos(a + .4) * out - Math.sin(a + .4) * t * w); uv.push(t, dw) } if (i < N) for (let c = 0; c < 4; c++) { const k = i * 5 + c; ix.push(k, k + 5, k + 1, k + 1, k + 5, k + 6) } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix); const me = new T.Mesh(g, fallM); me.renderOrder = 2; me.frustumCulled = false; me.userData.isle = 1; scene.add(me); parts.push(me) } }
  // ---- wisps of cloud drifting slowly round the underside, between the rock and the sea, so the two belong together
  { const N = 34, p = new Float32Array(N * 3), q = new Float32Array(N * 4); for (let i = 0; i < N; i++) { const a = rl() * TAU, y = -55 - Math.pow(rl(), .7) * 95, r = 95 + rl() * 110 - (y + 55) * .35; p.set([Math.sin(a) * r + KEEL.x * .5, y, Math.cos(a) * r + KEEL.z * .5], i * 3); q.set([rl() * 99, 30 + rl() * 45, .06 + rl() * .1, a], i * 4) }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('q', new T.BufferAttribute(q, 4));
    const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...pick(...AIRU, 'uPx') }, vertexShader: `attribute vec4 q;uniform float uPx;varying float vA;varying vec3 vC;varying vec2 vR;${NOISE}${WORLD}${AIR}void main(){vec3 p=position;float an=uT*.004*(1.+fract(q.x))+q.x;vec2 dr=vec2(cos(q.w),-sin(q.w))*sin(uT*.01+q.x)*14.;p.xz+=dr;p.y+=sin(uT*.03+q.x)*3.;
        vec4 mv=viewMatrix*vec4(p,1.);float D=-mv.z;vA=q.z*smoothstep(15.,60.,D)*step(gone(p.xz),0.);vR=vec2(cos(an),sin(an));
        float ms=max(dot(normalize(p-cameraPosition),uMoonDir),0.);vC=air(mix(uFog,uFogW,.2)*1.25+vec3(.20,.24,.32)*uMoonI*(.6+.8*pow(ms,4.)),p,.0012);gl_Position=projectionMatrix*mv;gl_PointSize=min(uPx*900.*q.y/max(D,1.),720.);}`,
      fragmentShader: `varying float vA;varying vec3 vC;varying vec2 vR;${NOISE}void main(){vec2 c=gl_PointCoord-.5;c=vec2(c.x*vR.x-c.y*vR.y,c.x*vR.y+c.y*vR.x);c.y*=2.2;float d=length(c)*2.;float n=vn(c*5.+vR*9.)*.6+vn(c*11.-vR*5.)*.4;float s=exp(-d*d*3.)*smoothstep(.25,.7,n+.35-d*.3);gl_FragColor=vec4(vC,vA*s);}` });
    const me = new T.Points(g, m); me.frustumCulled = false; me.renderOrder = -1; me.userData.under = 1; scene.add(me); parts.push(me) }
  const below = parts.filter(p => !p.userData.isle); // hidden from the pond's mirror like the ground it hangs from (it sits at or below the rim)
  // what hangs under the rim cannot be seen from well inside it (the lip hides it), so it is not drawn from there
  const under = parts.filter(p => p.userData.under);
  return { parts, below, rocks, fall, under, set visible(v) { parts.forEach(p => p.visible = v) },
    update(t) { const c = S.cam.position, r = Math.hypot(c.x, c.z) || 1, hy = c.y - height(c.x, c.z), hid = r < rimR(c.x / r, c.z / r) - 14 && hy > -.5 && hy < 12, show = S.on !== false && !hid; if (under[0].visible !== show) under.forEach(p => p.visible = show); for (const r of rocks) { const u = r.userData; r.position.y = u.y + Math.sin(t * u.sp + u.ph) * 1.1; r.rotation.y = u.r0 + t * u.spin } } };
}
