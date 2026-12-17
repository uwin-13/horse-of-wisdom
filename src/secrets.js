// Things the page never mentions. Islands far out over the cloud sea (one of them sometimes has a visitor), a pale
// butterfly that comes to the resting horse, and the clouds you fall through if you gallop off the edge.
import { NOISE, WORLD, AIR, rimR } from './glsl.js';
import { U, pick } from './shared.js';
const T = THREE, R = Math.random, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), D2R = Math.PI / 180;
const AIRU = ['uT', 'uG0', 'uG1', 'uDis', 'uFog', 'uFogW', 'uMoonDir', 'uMoonI', 'uTint', 'uWisp', 'uSnow'];

// ---- the three lookouts: open places on the rim where the lip drops and you can see over the edge.
// a = direction from the middle of the island, as atan2(x, z). The arch, the moon, and the dark horse's island.
export function lookouts(arch, moonDir) { const L = [{ k: 'arch', a: Math.atan2(arch.x, arch.z) }, { k: 'moon', a: Math.atan2(moonDir.x, moonDir.z) }, { k: 'dark', a: 140 * D2R }]; for (const l of L) { const r = rimR(Math.sin(l.a) * 100, Math.cos(l.a) * 100); l.r = r; l.x = Math.sin(l.a) * (r - 6); l.z = Math.cos(l.a) * (r - 6) } return L }
export function lookoutAt(L, x, z, w = 7.5 * D2R) { const a = Math.atan2(x, z); for (const l of L) { const d = Math.atan2(Math.sin(a - l.a), Math.cos(a - l.a)); if (Math.abs(d) < w) return l } return null }

// ---- far islands over the cloud sea
function isleGeo(top, depth, seed) {
  // value noise, so the rock has lumps and ledges rather than facets
  const h = (x, y, z) => { const v = Math.sin(x * 127.1 + y * 311.7 + z * 74.7 + seed * 13.3) * 43758.5453; return v - Math.floor(v) }, sm = t => t * t * (3 - 2 * t);
  const vn = (x, y, z) => { const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), fx = sm(x - X), fy = sm(y - Y), fz = sm(z - Z), l = (a, b, t) => a + (b - a) * t; return l(l(l(h(X, Y, Z), h(X + 1, Y, Z), fx), l(h(X, Y + 1, Z), h(X + 1, Y + 1, Z), fx), fy), l(l(h(X, Y, Z + 1), h(X + 1, Y, Z + 1), fx), l(h(X, Y + 1, Z + 1), h(X + 1, Y + 1, Z + 1), fx), fy), fz) };
  const fb = (x, y, z) => vn(x, y, z) * .55 + vn(x * 2.1, y * 2.1, z * 2.1) * .3 + vn(x * 4.3, y * 4.3, z * 4.3) * .15;
  const NA = 48, NT = 26, pos = [], idx = [];
  for (let j = 0; j <= NT; j++) { const t = j / NT; for (let i = 0; i < NA; i++) { const a = i / NA * 6.2832, ca = Math.cos(a), sa = Math.sin(a);
      // the outline: a soft grassy dome, a rounded lip, then layered rock narrowing to a ragged point
      const tt = t < .12 ? 0 : (t - .12) / .88, lobe = 1 + .22 * (fb(ca * 1.3 + 5, 0, sa * 1.3) - .5) * 2 + .12 * Math.sin(a * 2 + seed), ledge = .10 * (fb(ca * 3, tt * 9, sa * 3) - .5);
      let r = t < .12 ? Math.sqrt(t / .12) * (1 - .03 * Math.pow(t / .12, 4)) : (.08 + .92 * Math.pow(1 - tt, 2.1)) * (1 - tt * .9) * (1 + ledge) * (1 + .55 * (fb(ca * 2.2, tt * 5, sa * 2.2) - .5) * (.3 + tt)); r *= top * lobe;
      const y = t < .12 ? top * .12 * (1 - t / .12) * (1 - t / .12) * .9 - t * .3 : -tt * depth * (1 + .25 * (fb(ca, 7, sa) - .5)) - top * .036;
      pos.push(ca * r, y, sa * r) } }
  pos.push(0, top * .12 * .9, 0); // centre of the top
  for (let j = 0; j < NT; j++) for (let i = 0; i < NA; i++) { const a = j * NA + i, b = j * NA + (i + 1) % NA, c = a + NA, d = b + NA; idx.push(a, c, b, b, c, d) }
  const C = (NT + 1) * NA; for (let i = 0; i < NA; i++) idx.push(C, i, (i + 1) % NA);
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g
}
export function islands(scene) {
  const mat = new T.ShaderMaterial({ uniforms: pick(...AIRU), vertexShader: `varying vec3 vN,wp,lp;void main(){vN=mat3(modelMatrix)*normal;lp=position;vec4 w=modelMatrix*vec4(position,1.);wp=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader: `varying vec3 vN,wp,lp;${NOISE}${WORLD}${AIR}void main(){if(gone(wp.xz)>0.)discard;vec3 n=normalize(vN);float top=smoothstep(.45,.8,n.y)*smoothstep(-1.5,-.2,lp.y),st=fbm(vec2(atan(n.x,n.z)*4.,lp.y*.9)),band=fbm(vec2(atan(n.x,n.z)*1.5,lp.y*1.7)),g=fbm(wp.xz*.4);
      vec3 rock=vec3(.030,.032,.040)*(.55+.8*st)*(.75+.35*band),grass=mix(vec3(.016,.042,.046),vec3(.040,.070,.050),g);vec3 c=mix(rock,grass,top);float l=max(dot(n,normalize(uMoonDir)),0.),wrap=max(dot(n,normalize(uMoonDir))*.5+.5,0.);
      c+=vec3(.34,.42,.56)*(l*(.16+.30*top)+wrap*.03)*uMoonI*(.7+.5*st);c*=1.-.6*smoothstep(-4.,-40.,lp.y);float rim=pow(1.-abs(dot(n,normalize(cameraPosition-wp))),3.);c+=vec3(.20,.26,.38)*rim*.05;c+=uFogW*max(dot(n,vec3(.55,0.,-.84)),0.)*.05;gl_FragColor=vec4(air(c,wp,.0034),1.);}` });
  // [direction (deg, as atan2(x,z)), distance from the middle, top radius, depth, height of the top]
  const LIST = [[140, 205, 9, 26, .8], [112, 290, 14, 40, 7], [252, 268, 8, 24, -4], [165, 360, 18, 50, 12], [62, 236, 7, 20, -3], [300, 296, 12, 34, 4], [20, 318, 16, 44, 9], [222, 420, 24, 66, 20]];
  const group = new T.Group(), list = [];
  LIST.forEach(([deg, d, top, depth, y], i) => { const a = deg * D2R, m = new T.Mesh(isleGeo(top, depth, i * 1.37 + 2), mat); m.position.set(Math.sin(a) * d, y, Math.cos(a) * d); m.rotation.y = i * 1.1; group.add(m); list.push({ x: m.position.x, y, z: m.position.z, top, m });
    // a few stones drifting below, each slowly turning
    for (let k = 0; k < 2 + (i % 3); k++) { const s = new T.Mesh(isleGeo(top * (.08 + .07 * R()), top * (.25 + .2 * R()), i * 3 + k), mat), ang = R() * 6.28, rr = top * (.5 + .6 * R()); s.position.set(m.position.x + Math.cos(ang) * rr, y - depth * (.55 + .4 * R()), m.position.z + Math.sin(ang) * rr); s.userData.b = s.position.y; s.userData.ph = R() * 6.28; group.add(s); list.push({ drift: s }) } });
  // small dark firs on the tops, so they read as islands at a glance
  const fir = new T.ConeGeometry(1, 1, 6, 1); fir.translate(0, .5, 0); const fm = new T.ShaderMaterial({ uniforms: pick(...AIRU), vertexShader: `varying vec3 wp;void main(){vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);wp=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`, fragmentShader: `varying vec3 wp;${NOISE}${WORLD}${AIR}void main(){if(gone(wp.xz)>0.)discard;gl_FragColor=vec4(air(vec3(.006,.012,.016),wp,.0034),1.);}` });
  const tops = list.filter(o => o.m), nT = 60, im = new T.InstancedMesh(fir, fm, nT), M = new T.Matrix4(); let n = 0;
  tops.forEach((o, i) => { const k = i === 0 ? 2 : 3 + (i * 5) % 6; for (let j = 0; j < k && n < nT; j++) { const a = R() * 6.28, d = o.top * (i === 0 ? .55 + .2 * R() : .15 + .6 * R()), h = o.top * (.35 + .4 * R()) * (i === 0 ? .6 : 1); M.compose(V(o.x + Math.cos(a) * d, o.y + o.top * .08, o.z + Math.sin(a) * d), new T.Quaternion(), V(h * .22, h, h * .22)); im.setMatrixAt(n++, M) } }); im.count = n; group.add(im);
  scene.add(group);
  return { group, list, dark: list[0], update(t) { for (const o of list) if (o.drift) { o.drift.position.y = o.drift.userData.b + Math.sin(t * .11 + o.drift.userData.ph) * .8; o.drift.rotation.y = t * .01 + o.drift.userData.ph } } };
}

// ---- the dark horse: perfectly still, facing the lookout, seen from there and from nowhere else
export class DarkHorse {
  constructor(scene, horse, isle, look, o = {}) {
    this.u = { ...pick(...AIRU), uA: { value: 0 } };
    const m = new T.Mesh(horse.mesh.geometry, new T.ShaderMaterial({ transparent: true, uniforms: this.u, vertexShader: `varying vec3 vN,wp;void main(){vN=mat3(modelMatrix)*normal;vec4 w=modelMatrix*vec4(position,1.);wp=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
      fragmentShader: `varying vec3 vN,wp;uniform float uA;${NOISE}${WORLD}${AIR}void main(){vec3 n=normalize(vN),v=normalize(cameraPosition-wp);float rim=pow(1.-max(dot(n,v),0.),4.),l=max(dot(n,normalize(uMoonDir)),0.);vec3 c=vec3(.004,.005,.008)+vec3(.20,.26,.36)*(rim*.10+l*.012)*uMoonI;c=air(c,wp,.0030);gl_FragColor=vec4(c,uA);}` }));
    this.g = new T.Group(); this.g.scale.copy(horse.group.scale); this.g.add(m); this.g.position.set(isle.x, isle.y + .5, isle.z); this.g.rotation.y = Math.atan2(look.x - isle.x, look.z - isle.z); this.g.visible = false; scene.add(this.g); this.look = look;
    // one visit in five, and not before a few minutes have passed
    this.here = o.force ?? R() < .2; this.from = o.force ? 0 : 150 + R() * 150; this.gone = false; this.seen = 0; this.away = 0; this.a = 0;
  }
  update(dt, t, cam) {
    const P = cam.position, d = Math.hypot(P.x - this.look.x, P.z - this.look.z), e = cam.matrixWorld.elements, fx = -e[8], fz = -e[10], tx = this.g.position.x - P.x, tz = this.g.position.z - P.z, toward = (fx * tx + fz * tz) / (Math.hypot(fx, fz) * Math.hypot(tx, tz) + 1e-6);
    const want = this.here && !this.gone && t > this.from ? 1 - Math.min(1, Math.max(0, (d - 20) / 14)) : 0; // fades in out of the haze as you come to the lookout
    this.a += (want - this.a) * Math.min(1, dt * .8); if (this.a < .003 && !want) this.a = 0; this.u.uA.value = this.a * this.a * (3 - 2 * this.a); this.g.visible = this.a > 0;
    if (this.a > .5 && toward > .5) { this.seen += dt; this.away = 0 } else if (this.seen > 2) { this.away += dt; if (this.away > 40) { this.away = -1e9; if (R() < .5) this.gone = true } } // look away a while, and it may be gone
  }
}

// ---- a pale butterfly, faintly glowing
export class Butterfly {
  constructor(scene) {
    this.u = { uT: U.uT, uA: { value: 0 }, uF: { value: 0 } };
    const wing = new T.PlaneGeometry(1, 1, 1, 1); wing.translate(.5, 0, 0); wing.rotateX(-Math.PI / 2); // hinged at the body, spreading along +x, lying flat
    const mat = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: this.u,
      vertexShader: `varying vec2 q;void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 q;uniform float uA;void main(){vec2 p=vec2(q.x,q.y*2.-1.);float fw=length((p-vec2(.52,.34))/vec2(.50,.40)),hw=length((p-vec2(.40,-.33))/vec2(.38,.36)),s=min(fw,hw);if(s>1.)discard;
        float edge=smoothstep(.65,1.,s),vein=.5+.5*cos(atan(p.y,p.x)*14.),body=exp(-q.x*9.);vec3 c=mix(vec3(.72,.82,1.),vec3(1.,.95,.85),q.x*.4)*(.35+.45*edge+.12*vein*(1.-edge))+vec3(.5,.6,.9)*body*.4;gl_FragColor=vec4(c*uA*(1.-smoothstep(.92,1.,s))*.9,1.);}` });
    this.g = new T.Group(); this.L = new T.Mesh(wing, mat); this.R = new T.Mesh(wing, mat); this.R.scale.x = -1; const b = new T.Mesh(new T.CylinderGeometry(.012, .008, .16, 5), new T.MeshBasicMaterial({ color: '#cfd9ee', transparent: true, opacity: 0 })); b.rotation.x = Math.PI / 2; this.body = b;
    // the wings lie in the xz plane, the body along z
    for (const w of [this.L, this.R]) { w.scale.z = .19; w.scale.x *= .16 } this.g.add(this.L, this.R, b);
    const glow = new T.Mesh(new T.PlaneGeometry(1, 1), new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: this.u, vertexShader: `varying vec2 q;void main(){q=uv*2.-1.;vec4 m=modelViewMatrix*vec4(0.,0.,0.,1.);m.xy+=position.xy*.32;gl_Position=projectionMatrix*m;}`, fragmentShader: `varying vec2 q;uniform float uA,uT;void main(){float d=dot(q,q);gl_FragColor=vec4(vec3(.45,.55,.85)*exp(-d*4.)*.20*uA*(.85+.15*sin(uT*1.7)),1.);}` }));
    this.g.add(glow); this.g.visible = false; this.g.renderOrder = 8; scene.add(this.g);
    this.p = V(); this.v = V(); this.yaw = 0; this.pitch = 0; this.flap = 0; this.state = 'away'; this.a = 0;
  }
  place(p, yaw, pitch = 0) { this.p.copy(p); this.yaw = yaw; this.pitch = pitch }
  // open: 0 closed upright, 1 flat open
  update(dt, t, open, a) { this.a += (a - this.a) * Math.min(1, dt * 2); this.u.uA.value = this.a; this.body.material.opacity = this.a * .8; this.g.visible = this.a > .01;
    const w = (1 - open) * 1.35 + .05; this.L.rotation.z = w; this.R.rotation.z = -w; this.g.position.copy(this.p); this.g.rotation.set(this.pitch, this.yaw, 0, 'YXZ') }
}

// ---- clouds rushing up past you as you fall
export class FallClouds {
  constructor(scene) {
    const N = 64, g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0], 3)); g.setIndex([0, 1, 2, 1, 3, 2]); const o = new Float32Array(N * 4); for (let i = 0; i < N; i++) { const a = R() * 6.28, r = 7 + Math.pow(R(), .7) * 70; o.set([Math.cos(a) * r, R() * 160, Math.sin(a) * r, R()], i * 4) } g.setAttribute('o', new T.InstancedBufferAttribute(o, 4)); g.instanceCount = N;
    this.u = { uD: { value: 0 }, uA: { value: 0 }, uC: { value: V() }, uT: U.uT, uMoonDir: U.uMoonDir, uFog: U.uFog };
    this.m = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: this.u, vertexShader: `attribute vec4 o;uniform float uD;uniform vec3 uC;varying vec2 q;varying float vA,vS;void main(){float y=mod(o.y+uD,160.)-80.;vec3 c=uC+vec3(o.x,y,o.z);float s=10.+22.*o.w;vec4 m=viewMatrix*vec4(c,1.);m.xy+=position.xy*s;q=position.xy;vS=o.w;float D=-m.z;vA=smoothstep(80.,55.,abs(y))*smoothstep(7.,26.,D)*smoothstep(300.,120.,D);gl_Position=projectionMatrix*m;}`,
      fragmentShader: `varying vec2 q;varying float vA,vS;uniform float uA;uniform vec3 uMoonDir,uFog;${NOISE}void main(){float d=length(q);if(d>1.)discard;float n=fbm(q*1.6+vS*40.),k=smoothstep(1.,.25,d)*smoothstep(.25,.75,n+.35*(1.-d));vec3 c=mix(uFog*.7,vec3(.42,.50,.64),smoothstep(.3,.8,n+q.y*.3*uMoonDir.y));gl_FragColor=vec4(c,k*vA*uA*.34);}` }));
    this.m.frustumCulled = false; this.m.renderOrder = 7; this.m.visible = false; scene.add(this.m);
  }
}
