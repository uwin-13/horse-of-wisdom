// The island itself, below the grass: a lip of turf and roots, then layered rock narrowing far down to a ragged point,
// a few stones drifting under it, and the stream that leaves the pond and falls over the edge as a thin waterfall into mist.
import { NOISE, WORLD, AIR, height, rimR, streamX, POND } from './glsl.js';
import { U, pick, rnd } from './shared.js';
import { EDGE } from './world.js';
import { isleGeo } from './secrets.js';
const T = THREE, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const AIRU = ['uT', 'uG0', 'uG1', 'uDis', 'uFog', 'uFogW', 'uMoonDir', 'uMoonI', 'uTint', 'uWisp', 'uSnow'];
// value noise for building shapes on the CPU
const h3 = (x, y, z) => { const v = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return v - Math.floor(v) }, sm = t => t * t * (3 - 2 * t);
const vn = (x, y, z) => { const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), fx = sm(x - X), fy = sm(y - Y), fz = sm(z - Z), l = (a, b, t) => a + (b - a) * t; return l(l(l(h3(X, Y, Z), h3(X + 1, Y, Z), fx), l(h3(X, Y + 1, Z), h3(X + 1, Y + 1, Z), fx), fy), l(l(h3(X, Y, Z + 1), h3(X + 1, Y, Z + 1), fx), l(h3(X, Y + 1, Z + 1), h3(X + 1, Y + 1, Z + 1), fx), fy), fz) };
const fb = (x, y, z) => vn(x, y, z) * .5 + vn(x * 2.03, y * 2.03, z * 2.03) * .3 + vn(x * 4.1, y * 4.1, z * 4.1) * .2;
export const DEPTH = 165; // from the grass to the lowest point of the rock
export const STREAM = { z0: -44, z1: null }; // z1: where the stream reaches the edge

export function underside(scene) {
  const AN = 300, NT = 64, pos = [], idx = [], sh = [];
  for (let j = 0; j <= NT; j++) { const t = j / NT; for (let i = 0; i < AN; i++) { const a = i / AN * 6.283185, sx = Math.sin(a), cz = Math.cos(a), r0 = rimR(sx, cz) + EDGE, y0 = height(sx * r0, cz * r0);
      // turf and roots overhang a little, then the rock steps in, ledge after ledge, narrowing to a point
      const n1 = fb(sx * 3 + 11, t * 6, cz * 3), n2 = fb(sx * 9, t * 22 + 5, cz * 9), lob = 1 + .18 * (fb(sx * 1.4 + 3, 0, cz * 1.4) - .5) * 2;
      let r, y; if (t < .035) { const u = t / .035; r = r0 + Math.sin(u * Math.PI) * .5 - u * 2.2; y = y0 - u * 4.2 } else { const u = (t - .035) / .965, s = u * 13 + n1 * .35 + (fb(sx * .8, 3, cz * .8) - .5) * .9, st = s - Math.floor(s), step = sm(Math.min(1, st / .22)), shelf = .5 + .5 * Math.sin(a * 5 + Math.floor(s) * 2.1); r = (r0 - 2.2) * (1 - Math.pow(u, 1.45)) * (1 - (.05 + .05 * shelf) * step * (1 - u * .5)) * (1 + .26 * (n1 - .5) * (.3 + u)) * (1 + .07 * (n2 - .5)) * (u > .2 ? lob : 1 + (lob - 1) * u / .2); y = y0 - 4.2 - u * (DEPTH - 4) * (1 + .2 * (fb(sx * 2, 9, cz * 2) - .5)) + (n2 - .5) * 3 * u }
      pos.push(sx * r, y, cz * r); sh.push(t) } }
  pos.push(0, -DEPTH - 6, 0); sh.push(1);
  for (let j = 0; j < NT; j++) for (let i = 0; i < AN; i++) { const a = j * AN + i, b = j * AN + (i + 1) % AN, c = a + AN, d = b + AN; idx.push(a, b, c, b, d, c) } const C = (NT + 1) * AN; for (let i = 0; i < AN; i++) idx.push(NT * AN + i, NT * AN + (i + 1) % AN, C);
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('t', new T.Float32BufferAttribute(sh, 1)); g.setIndex(idx); g.computeVertexNormals();
  const m = new T.ShaderMaterial({ side: T.DoubleSide, uniforms: pick(...AIRU), vertexShader: `attribute float t;varying vec3 wp,vN;varying float vt;void main(){vt=t;vN=normal;wp=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec3 wp,vN;varying float vt;${NOISE}${WORLD}${AIR}void main(){if(gone(wp.xz)>0.)discard;vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;float an=atan(wp.x,wp.z);
      float st=fbm(vec2(an*26.,wp.y*.45)),band=fbm(vec2(an*3.,wp.y*.33+st*.8)),fine=vn(vec2(an*160.,wp.y*3.));
      float layer=smoothstep(.35,.65,vn(vec2(an*2.,wp.y*.35+st*1.6)));vec3 rock=mix(vec3(.018,.020,.028),vec3(.058,.056,.062),band)*(.55+.7*st)*(.8+.35*fine)*(.7+.45*layer);
      float moss=smoothstep(.15,.6,n.y)*smoothstep(-110.,-6.,wp.y)*smoothstep(.35,.6,fbm(vec2(an*40.,wp.y*.8)));rock=mix(rock,vec3(.016,.036,.030)*(.7+.6*st),moss*.85);
      float soil=1.-smoothstep(.02,.05,vt);rock=mix(rock,vec3(.010,.009,.008)*(.5+.6*fine)*(.6+.6*vn(vec2(an*400.,wp.y*.4))),soil);
      float l=max(dot(n,normalize(uMoonDir)),0.),w=dot(n,normalize(uMoonDir))*.5+.5;vec3 c=rock*(.35+.9*w)+vec3(.30,.38,.52)*l*(.10+.12*band)*uMoonI;
      c*=mix(1.,.28,smoothstep(-8.,-150.,wp.y));c+=uFogW*max(dot(n,vec3(.55,0.,-.84)),0.)*.04;gl_FragColor=vec4(air(c,wp,.0021),1.);}` });
  const o = new T.Mesh(g, m); o.frustumCulled = false; scene.add(o);
  // roots and moss beards hanging from the lip
  const rv = [], ri = [], rt = []; const tube = (x, y, z, len, w, ph) => { const N = 6, base = rv.length / 3, dx = (rnd() - .5) * .6, dz = (rnd() - .5) * .6; for (let k = 0; k <= N; k++) { const u = k / N, px = x + dx * u * len * .25 + Math.sin(u * 3 + ph) * .25 * u, py = y - u * len, pz = z + dz * u * len * .25 + Math.cos(u * 2.4 + ph) * .25 * u, ww = w * (1 - u * .85); for (let s = 0; s < 3; s++) { const a = s / 3 * 6.283; rv.push(px + Math.cos(a) * ww, py, pz + Math.sin(a) * ww); rt.push(u, ph) } } for (let k = 0; k < N; k++) for (let s = 0; s < 3; s++) { const a = base + k * 3 + s, b = base + k * 3 + (s + 1) % 3; ri.push(a, b, a + 3, b, b + 3, a + 3) } };
  for (let k = 0; k < 520; k++) { const a = rnd() * 6.283, sx = Math.sin(a), cz = Math.cos(a), r = rimR(sx, cz) + EDGE - .4 - rnd() * 1.6, y = height(sx * r, cz * r) - 1 - rnd() * 2.6; tube(sx * r, y, cz * r, 1.2 + Math.pow(rnd(), 2) * 8, .04 + rnd() * .09, rnd() * 6) }
  const rg = new T.BufferGeometry(); rg.setAttribute('position', new T.Float32BufferAttribute(rv, 3)); const ra = []; for (let k = 0; k < rt.length; k += 2) ra.push(rt[k], rt[k + 1]); rg.setAttribute('q', new T.Float32BufferAttribute(ra, 2)); rg.setIndex(ri);
  const roots = new T.Mesh(rg, new T.ShaderMaterial({ uniforms: pick(...AIRU), vertexShader: `uniform float uT;attribute vec2 q;varying vec3 wp;varying float u;void main(){u=q.x;vec3 p=position;p.xz+=vec2(sin(uT*.7+q.y),cos(uT*.6+q.y*1.3))*.12*q.x*q.x;wp=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`, fragmentShader: `varying vec3 wp;varying float u;${NOISE}${WORLD}${AIR}void main(){if(gone(wp.xz)>0.)discard;vec3 c=mix(vec3(.020,.017,.016),vec3(.020,.040,.034),u)*(.8+.5*vn(wp.xz*9.));gl_FragColor=vec4(air(c,wp,.0040),1.);}` }));
  roots.frustumCulled = false; scene.add(roots);
  // loose stones drifting under the island
  const stoneM = new T.ShaderMaterial({ uniforms: pick(...AIRU), vertexShader: m.vertexShader.replace('attribute float t;', 'float t=.5;'), fragmentShader: m.fragmentShader }); const drift = [];
  for (let k = 0; k < 7; k++) { const a = k / 7 * 6.283 + rnd(), R = 60 + rnd() * 70, s = new T.Mesh(isleGeo(3 + rnd() * 6, 6 + rnd() * 14, k * 7 + 3), stoneM); s.position.set(Math.sin(a) * R, -55 - rnd() * 70, Math.cos(a) * R); s.rotation.y = rnd() * 6; s.userData = { y: s.position.y, ph: rnd() * 6 }; scene.add(s); drift.push(s) }
  return { mesh: o, roots, drift, all: [o, roots, ...drift], update(t) { for (const s of drift) { s.position.y = s.userData.y + Math.sin(t * .09 + s.userData.ph) * 1.2; s.rotation.y += .0004 } } };
}

// ---- the stream and the waterfall
export function stream(scene) {
  const W = .85, pts = []; let z = STREAM.z0; for (; z > -200; z -= .7) { const x = streamX(z), r = Math.hypot(x, z); if (r > rimR(x / r, z / r) + EDGE - .6) break; pts.push([x, z]) } STREAM.z1 = z;
  const v = [], uv = [], ix = []; let L = 0; pts.forEach(([x, z], k) => { const [x2, z2] = pts[Math.min(k + 1, pts.length - 1)], [x0, z0] = pts[Math.max(k - 1, 0)], tx = x2 - x0, tz = z2 - z0, tl = Math.hypot(tx, tz) || 1, nx = tz / tl, nz = -tx / tl; if (k) L += Math.hypot(x - pts[k - 1][0], z - pts[k - 1][1]); const y = Math.max(height(x, z) + .24, POND + .02); for (const s of [-1, 1]) { const ww = W * (1 + .25 * Math.sin(k * .3)); v.push(x + nx * ww * s, y, z + nz * ww * s); uv.push(s * .5 + .5, L) } if (k) { const b = (k - 1) * 2; ix.push(b, b + 2, b + 1, b + 1, b + 2, b + 3) } });
  const sg = new T.BufferGeometry(); sg.setAttribute('position', new T.Float32BufferAttribute(v, 3)); sg.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); sg.setIndex(ix);
  const u = pick(...AIRU), water = new T.Mesh(sg, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: u, vertexShader: `varying vec3 wp;varying vec2 q;void main(){q=uv;wp=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec3 wp;varying vec2 q;${NOISE}${WORLD}${AIR}void main(){if(gone(wp.xz)>0.)discard;float e=abs(q.x-.5)*2.,f=vn(vec2(q.x*5.,q.y*1.4-uT*1.9))*.6+vn(vec2(q.x*11.,q.y*3.-uT*3.1))*.4;vec3 view=normalize(cameraPosition-wp);float F=.25+.75*pow(1.-max(view.y,0.),3.);
      vec3 sky=mix(uFog,uFogW,warmSide(-view.xz)*.6)*.9;vec3 c=mix(vec3(.003,.007,.011),sky*.6,F);vec3 h=normalize(view+normalize(uMoonDir));c+=vec3(.55,.68,.85)*pow(max(h.y,0.),60.)*smoothstep(.55,.85,f)*1.6*uMoonI+vec3(.30,.40,.55)*smoothstep(.7,.95,f)*.10;
      gl_FragColor=vec4(air(c,wp,.0050),smoothstep(1.,.55,e)*.92);}` })); water.renderOrder = 1; water.frustumCulled = false; scene.add(water);
  // the fall: from the lip, out a little, then straight down, widening and turning to mist
  const [ex, ez] = pts[pts.length - 1], er = Math.hypot(ex, ez), ox = ex / er, oz = ez / er, sx = oz, sz = -ox, ey = Math.max(height(ex, ez) + .24, POND), FH = 120, fv = [], fu = [], fi = [], NS = 60;
  for (let k = 0; k <= NS; k++) { const s = k / NS, out = 1.4 + 2.2 * Math.sqrt(s) + s * 6, y = ey - (s < .04 ? s / .04 * .6 : .6 + (s - .04) * FH), w = W * (1 + s * 5.5); for (const g of [-1, 1]) { fv.push(ex + ox * out + sx * w * g, y, ez + oz * out + sz * w * g); fu.push(g * .5 + .5, s) } if (k) { const b = (k - 1) * 2; fi.push(b, b + 1, b + 2, b + 1, b + 3, b + 2) } }
  const fg = new T.BufferGeometry(); fg.setAttribute('position', new T.Float32BufferAttribute(fv, 3)); fg.setAttribute('uv', new T.Float32BufferAttribute(fu, 2)); fg.setIndex(fi);
  const fall = new T.Mesh(fg, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: u, vertexShader: `varying vec3 wp;varying vec2 q;void main(){q=uv;wp=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec3 wp;varying vec2 q;${NOISE}${WORLD}${AIR}void main(){if(gone(wp.xz)>0.)discard;float e=abs(q.x-.5)*2.,s=q.y;float st=vn(vec2(q.x*(14.-8.*s),s*30.-uT*2.6))*.6+vn(vec2(q.x*31.,s*70.-uT*4.))*.4;
      float a=smoothstep(.38,.75,st+.25*(1.-s))*smoothstep(1.,.35+.3*s,e)*(1.-smoothstep(.35,1.,s))*(.75+.25*(1.-s));float mist=smoothstep(.15,.9,s)*smoothstep(1.,.1,e)*vn(vec2(q.x*4.,s*8.-uT*.4))*.45*(1.-smoothstep(.75,1.,s));
      vec3 c=mix(vec3(.36,.42,.52),vec3(.62,.68,.78),st)*(.40+.35*uMoonI);gl_FragColor=vec4(air(c,wp,.0024),max(a*.75,mist*.6));}` })); fall.renderOrder = 2; fall.frustumCulled = false; scene.add(fall);
  // spray where it leaves the lip, and a cloud of mist below
  const mg = new T.InstancedBufferGeometry(); mg.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0], 3)); mg.setIndex([0, 1, 2, 1, 3, 2]); const N = 22, mo = new Float32Array(N * 4); for (let k = 0; k < N; k++) { const s = k < 4 ? .01 + k * .01 : .3 + .7 * rnd(), out = 2 + s * 9 + (rnd() - .5) * 4, side = (rnd() - .5) * (3 + s * 14); mo.set([ex + ox * out + sx * side, ey - s * FH * .95, ez + oz * out + sz * side, k < 4 ? 1.5 + rnd() : 6 + s * 16], k * 4) } mg.setAttribute('o', new T.InstancedBufferAttribute(mo, 4)); mg.instanceCount = N;
  const mist = new T.Mesh(mg, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: u, vertexShader: `uniform float uT;attribute vec4 o;varying vec2 q;varying vec3 wp;varying float vs;void main(){vec3 c=o.xyz+vec3(sin(uT*.07+o.x)*2.,sin(uT*.05+o.z)*1.5,0.);vec4 m=viewMatrix*vec4(c,1.);m.xy+=position.xy*o.w;q=position.xy;vs=o.w;wp=c;gl_Position=projectionMatrix*m;}`,
    fragmentShader: `varying vec2 q;varying vec3 wp;varying float vs;${NOISE}${WORLD}${AIR}void main(){float d=length(q);if(d>1.)discard;float n=fbm(q*1.5+vs+uT*.02);float a=smoothstep(1.,.2,d)*smoothstep(.3,.8,n+.3*(1.-d))*.13;gl_FragColor=vec4(air(vec3(.34,.40,.50)*(.5+.4*uMoonI),wp,.0030),a);}` })); mist.renderOrder = 2; mist.frustumCulled = false; scene.add(mist);
  return { water, fall, mist, all: [water, fall, mist], end: V(ex, ey, ez), out: V(ox, 0, oz) };
}
// distance from (x, z) to the stream, for wet hooves and the sound of water
export function streamD(x, z) { if (z > STREAM.z0 + 1 || STREAM.z1 === null || z < STREAM.z1) return 99; return Math.abs(x - streamX(z)) }
