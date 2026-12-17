// Renderer, lights, camera rig and the clock everything runs on.
import { U, rnd } from './shared.js';
import { sky, stars, shooting } from './sky.js';
import { ground, grass, hills, mistSea, lowCloud, trees, forest, drift, flowers, Wind, TREES } from './world.js';
import { props } from './props.js';
import { Water } from './water.js';
import { Season, Rise, Wisp } from './extras.js';
import { islands } from './secrets.js';
import { underside, stream } from './island.js';
import { height, pathX, rimR, pondE, GATE, ARCH, KNOLL, PONDC, POND, WD, NOISE } from './glsl.js';
import { Horse, clamp, lerp, ss } from './horse.js';
import { Post } from './post.js';
import { Herd } from './herd.js';
import { Wings } from './wings.js';
const T = THREE, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);

export class Stage {
  constructor(canvas, opt = {}) {
    this.opt = opt; const r = this.r = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false }); r.outputColorSpace = T.LinearSRGBColorSpace; r.toneMapping = T.NoToneMapping;
    r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; this.scene = new T.Scene(); this.cam = new T.PerspectiveCamera(44, 1, .05, 1600); this.post = new Post(r);
    const small = Math.min(screen.width, screen.height) < 600 || navigator.maxTouchPoints > 1 && innerWidth < 900; this.q = opt.q || (small ? .5 : 1);
    const s = this.scene, q = this.q; this.sky = sky(s, r); this.stars = stars(s); this.shoot = shooting(s); this.hills = hills(s); this.mist = mistSea(s); this.low = lowCloud(s); this.ground = ground(s); this.grass = grass(s, q); this.flowers = flowers(s, q); this.trees = trees(s, q); this.oak = this.trees; this.forest = forest(s, q); this.props = props(s, q); this.drift = drift(s); this.water = new Water(s); this.season = new Season(s, q); this.rise = new Rise(s, q); this.wisp = new Wisp(s); this.wind = new Wind(); this.isles = islands(s); this.under = underside(s); this.stream = stream(s);
    this.hits = [...this.trees.all.map(t => ({ x: t.x, z: t.z, r: t.r + .35 })), ...this.forest.spots, ...this.props.hits];
    this.moonL = new T.DirectionalLight('#b4caf2', 3.1); this.moonL.castShadow = true; const sh = this.moonL.shadow; sh.mapSize.set(1024, 1024); Object.assign(sh.camera, { left: -2.6, right: 2.6, top: 2.6, bottom: -2.6, near: 1, far: 24 }); sh.bias = -.0012; sh.normalBias = .02; sh.radius = 3; s.add(this.moonL, this.moonL.target);
    this.fill = new T.DirectionalLight('#c3cee4', .80); this.warm = new T.DirectionalLight('#d08a72', .30); this.hemi = new T.HemisphereLight('#8fa2c2', '#24312f', 1.05); s.add(this.fill, this.fill.target, this.warm, this.warm.target, this.hemi);
    this.horse = new Horse(s, this.q < 1 ? .5 : 1); this.galaxy(); this.streaks(); this.herd = new Herd(s, this.horse, q); this.wings = new Wings(s, this.horse, q); this.wings.camera = this.cam;
    this.t = 0; this.skyA = 5.15; this.skyV = .0065; this.tasks = new Set(); this.moonDir = U.uMoonDir.value; this.moon0 = this.moonDir.clone(); this.ptr = { x: 0, y: 0, sx: 0, sy: 0 };
    this.dim = 0; this.moonK = 1; this.sA = null; this.sB = null; this.sk = 1; this.sd = 1; this.resize();
  }
  resize() { const w = this.opt.w || innerWidth, h = this.opt.h || innerHeight, d = Math.min(devicePixelRatio || 1, this.maxD || (this.q < 1 ? 1.6 : 1.75)); this.w = w; this.h = h; this.dpr = d; this.r.setPixelRatio(d); this.r.setSize(w, h, false); this.post.size(w * d | 0, h * d | 0); this.water.size(w * d, h * d); this.cam.aspect = w / h; U.uPx.value = h * d / 900; this.horse.u.uRes.value.set(w * d, h * d); this.wide = w / h > 1.12 && w > 820 }
  // ---- time
  wait(s) { return this.tween(s, () => { }) }
  tween(d, f, e = ss) { return new Promise(r => this.tasks.add({ t: 0, d, f, e, r })) }
  until(c) { return new Promise(r => this.tasks.add({ c, r })) }
  stepTasks(dt) { for (const k of [...this.tasks]) { if (k.c) { if (k.c()) { this.tasks.delete(k); k.r() } continue } k.t += dt; const u = Math.min(1, k.t / k.d); k.f(k.e === ss ? ss(0, 1, u) : k.e(u)); if (u >= 1) { this.tasks.delete(k); k.r() } } }
  // ---- camera: shots are functions returning {p, l, f}; cutting between them is always a glide
  shot(f, d = 2.5) { this.sA = this.sB && this.cur ? (c => () => c)({ p: this.cur.p.clone(), l: this.cur.l.clone(), f: this.cur.f }) : null; if (this.sB && this.sk >= 1) this.sA = this.sB; this.sB = f; this.arc = null; this.sk = d ? 0 : 1; this.sd = d || 1 }
  camera(dt) {
    if (!this.sB) return; this.sk = Math.min(1, this.sk + dt / this.sd); const b = this.sB(), k = ss(0, 1, this.sk); let p = b.p, l = b.l, f = b.f; if (this.sk < 1 && this.sA) { const a = this.sA(), o = this.horse.p; l = a.l.clone().lerp(b.l, k); f = lerp(a.f, b.f, k); p = a.p.clone().lerp(b.p, k);
      // swing around the horse, never through it
      const ax = a.p.x - o.x, az = a.p.z - o.z, bx = b.p.x - o.x, bz = b.p.z - o.z, ra = Math.hypot(ax, az), rb = Math.hypot(bx, bz), a0 = Math.atan2(ax, az); let d = Math.atan2(bx, bz) - a0; if (this.arc === null) d = Math.atan2(Math.sin(d), Math.cos(d)); else d += 6.283185307 * Math.round((this.arc - d) / 6.283185307); this.arc = d; const r = lerp(ra, rb, k), an = a0 + d * k; p.x = o.x + Math.sin(an) * r; p.z = o.z + Math.cos(an) * r; const g = Math.max(height(p.x, p.z), POND) + .55; if (p.y < g && Math.min(a.p.y - Math.max(height(a.p.x, a.p.z), POND), b.p.y - Math.max(height(b.p.x, b.p.z), POND)) > .5) p.y = g }
    this.cur = { p: p.clone(), l: l.clone(), f }; const P = this.ptr, e = 1 - Math.exp(-dt * 2); P.sx += (P.x - P.sx) * e; P.sy += (P.y - P.sy) * e; const t = this.t, am = this.still ? 0 : (b.sway ?? 1);
    const c = this.cam; c.position.copy(p); c.position.x += (P.sx * .16 + Math.sin(t * .21) * .05) * am; c.position.y += (-P.sy * .07 + Math.sin(t * .33) * .025) * am; const L = l.clone(); L.x += (P.sx * .10 + Math.sin(t * .17 + 1) * .04) * am; L.y += Math.sin(t * .27 + 2) * .03 * am; c.lookAt(L); if (b.r) c.rotateZ(b.r * k);
    const A = c.aspect; c.fov = A < 1 ? Math.min(78, 2 * Math.atan(Math.tan(f * Math.PI / 360) * lerp(1, 1 / A, .62)) * 180 / Math.PI) : f; c.updateProjectionMatrix(); c.updateMatrixWorld(); this.horse.hu.uPix.value = 2 * Math.tan(c.fov * Math.PI / 360) / (this.h * this.dpr);
  }
  galaxy() { // the inside of the eye: a disc of cloud, dust and rose nurseries, with the stars laid along the same arms
    const g3 = this.gal = new T.Group(), B = 2.55, ph = (r, a) => a - B * Math.log(r + .32), gauss = () => rnd() + rnd() + rnd() - 1.5;
    this.gu = { uT: U.uT, uA: { value: 0 }, uPx: U.uPx };
    const disc = new T.Mesh(new T.PlaneGeometry(30, 30), new T.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, side: T.DoubleSide, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, uniforms: this.gu,
      vertexShader: `varying vec2 q;void main(){q=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 q;uniform float uT,uA;${NOISE}
        float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*vn(p);p=mat2(1.62,1.18,-1.18,1.62)*p+3.1;a*=.5;}return s;}
        void main(){float t=uT*.035,c=cos(t),s=sin(t);vec2 p=mat2(c,-s,s,c)*q;float r0=length(p);if(r0>14.5)discard;
        vec2 w=p+(vec2(fb(p*.62+3.),fb(p*.62+19.))-.48)*(.35+.16*r0);float r=length(w),a=atan(w.y,w.x),f=a-${B.toFixed(2)}*log(r+.32);
        float m=.5+.5*cos(2.*f),k=.5+.5*cos(4.*f+1.2),n=fb(w*1.15+7.),n2=fb(w*3.1+40.),fl=exp(-r*.235)*smoothstep(13.5,6.5,r0);
        float arm=pow(m,2.4)+.42*pow(k,3.)*smoothstep(1.5,5.,r);
        float L=fl*(.10+1.55*arm*smoothstep(.18,.72,n)*(.45+.95*n2));
        float ds=pow(.5+.5*cos(2.*f+.95),2.6)*smoothstep(.34,.66,fb(w*2.0+80.))*smoothstep(.5,1.6,r)*smoothstep(11.,6.,r);
        ds=max(ds,smoothstep(.56,.78,fb(w*2.6+120.))*.55*smoothstep(.8,2.,r)*smoothstep(9.,5.,r));
        vec3 col=mix(vec3(1.,.74,.46),mix(vec3(.62,.60,.95),vec3(.28,.50,1.),smoothstep(3.,8.5,r)),smoothstep(.6,4.2,r));
        float nur=smoothstep(.60,.82,fb(w*2.3+200.))*pow(m,3.)*smoothstep(1.6,3.2,r)*smoothstep(10.5,6.,r);
        vec3 o=col*L*.88+vec3(1.,.26,.46)*nur*fl*2.3+vec3(.20,.9,.85)*smoothstep(.66,.86,fb(w*2.9+300.))*arm*fl*.55*smoothstep(4.,7.,r);
        float bul=exp(-r0*r0*.9)*1.15+exp(-r0*1.25)*.85;o+=vec3(1.,.66,.36)*bul*.62;o*=1.-.80*ds*(1.-.75*exp(-r0*r0*.5));o+=vec3(.30,.10,.04)*ds*fl*.55;
        gl_FragColor=vec4(o*uA,clamp(ds*.75+L*.35,0.,.9)*uA*smoothstep(13.5,9.,r0));}` }));
    disc.rotation.x = -Math.PI / 2; disc.renderOrder = 5; disc.frustumCulled = false; g3.add(disc);
    const N = 30000 * this.q | 0, HZ = 60, p = new Float32Array(N * 3), c = new Float32Array(N * 4); for (let i = 0; i < N; i++) {
      if (i < HZ) { const r = rnd() * rnd() * 1.1, a = rnd() * 6.283; p.set([Math.cos(a) * r, gauss() * .35, Math.sin(a) * r], i * 3); c.set([1, .76, .48, -.028], i * 4); continue }
      const core = rnd() < .20, halo = !core && rnd() < .06; let r, a; if (core) { r = Math.pow(rnd(), 1.7) * 2.3; a = rnd() * 6.283 } else if (halo) { r = 2 + rnd() * 12; a = rnd() * 6.283 } else { r = .7 + Math.pow(rnd(), .72) * 11; const which = rnd() < .70 ? (rnd() < .5 ? 0 : Math.PI) : (rnd() < .5 ? 1.27 : 4.41); a = which + B * Math.log(r + .32) + gauss() * (.34 + .5 / (r + .4)) }
      p.set([Math.cos(a) * r, halo ? gauss() * 2.4 : gauss() * (core ? .62 * Math.exp(-r * .5) : .10 + .012 * r), -Math.sin(a) * r], i * 3); const h = rnd(), w = core || halo ? [1, .80, .56] : h < .08 ? [1, .42, .58] : h < .38 ? [.80, .88, 1] : [.48, .66, 1]; c.set([...w, (halo ? .3 : .36) + Math.pow(rnd(), 7) * 3.4], i * 4) }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('c', new T.BufferAttribute(c, 4));
    const pts = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: T.AdditiveBlending, uniforms: this.gu, vertexShader: `attribute vec4 c;uniform float uT,uA,uPx;varying vec4 vC;void main(){float r=length(position.xz),a=-uT*.035;vec3 p=vec3(position.x*cos(a)-position.z*sin(a),position.y,position.x*sin(a)+position.z*cos(a));vec4 m=modelViewMatrix*vec4(p,1.);float hz=step(c.a,0.),tw=.85+.15*sin(uT*(1.+3.*fract(r*71.3))+r*400.);vC=vec4(c.rgb,c.a*uA*tw*smoothstep(.05,1.2,-m.z));gl_Position=projectionMatrix*m;gl_PointSize=uPx*mix(clamp((14.+c.a*20.)/max(-m.z,.4),1.5,60.),min(1900./max(-m.z,.4),300.),hz);}`, fragmentShader: `varying vec4 vC;void main(){float d=length(gl_PointCoord-.5)*2.;float f=vC.a<0.?-vC.a*exp(-d*d*4.):vC.a*(exp(-d*d*9.)+.07*exp(-d*d*2.))*1.25;gl_FragColor=vec4(vC.rgb*f*smoothstep(1.,.7,d),1.);}` }));
    pts.frustumCulled = false; pts.renderOrder = 6; g3.add(pts); g3.visible = false; this.scene.add(g3);
  }
  streaks() { // stars rushing past at a gallop
    const N = 900, g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, -1, 1, 0, 1, 1, 0], 3)); g.setIndex([0, 1, 2, 1, 3, 2]); const o = new Float32Array(N * 4); for (let i = 0; i < N; i++) { const a = rnd() * 6.283, r = 1.5 + Math.pow(rnd(), .6) * 17; o.set([Math.cos(a) * r, Math.sin(a) * r + 1.2, rnd() * 60, rnd()], i * 4) } g.setAttribute('o', new T.InstancedBufferAttribute(o, 4)); g.instanceCount = N;
    this.su = { uD: { value: 0 }, uA: { value: 0 }, uL: { value: 1 }, uM: { value: new T.Matrix4() } };
    this.str = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: this.su, vertexShader: `attribute vec4 o;uniform float uD,uA,uL;uniform mat4 uM;varying vec3 vC;varying vec2 v;void main(){float z=30.-mod(o.z+uD*(.6+.8*o.w),60.);vec3 a=(uM*vec4(o.xy,z,1.)).xyz,b=(uM*vec4(o.xy,z+uL*(.5+1.4*o.w),1.)).xyz;vec3 p=mix(a,b,position.y),d=normalize(b-a),s=normalize(cross(d,cameraPosition-p));float D=distance(cameraPosition,p);p+=s*position.x*(.006+.0011*D);v=vec2(position.x,position.y);vC=mix(vec3(.55,.76,1.),vec3(1.,.82,.62),step(.8,o.w))*uA*smoothstep(30.,18.,abs(z))*smoothstep(.4,2.5,D)*(.3+.9*o.w*o.w);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`, fragmentShader: `varying vec3 vC;varying vec2 v;void main(){float a=max(0.,1.-abs(v.x))*pow(clamp(1.-v.y,0.,1.),1.4);gl_FragColor=vec4(vC*a*1.5,1.);}` })); this.str.frustumCulled = false; this.str.visible = false; this.scene.add(this.str);
  }
  // ---- one tick
  update(dt) {
    this.t += dt; const t = this.t, H = this.horse, c = this.cam; { const hi = ss(5, 13, H.lift); U.uLow.value += (hi - U.uLow.value) * Math.min(1, dt * 1.6); if (U.uLow.value < .003 && !hi) U.uLow.value = 0; this.low.visible = U.uLow.value > 0 } U.uT.value = t; this.stepTasks(dt); this.wind.ref = c.position.x * WD[0] + c.position.z * WD[1]; this.wind.update(dt, t); this.skyA += this.skyV * dt; const ax = this._ax || (this._ax = V(.15, .62, -.77).normalize()), m4 = this._m4 || (this._m4 = new T.Matrix4()); U.uSky.value.setFromMatrix4(m4.makeRotationAxis(ax, this.skyA));
    H.update(dt, t, this.wind); this.camera(dt); const e = c.matrixWorld.elements, fl = Math.hypot(e[8], e[10]) || 1, fx = -e[8] / fl, fz = -e[10] / fl; this.fx = fx; this.fz = fz; this.shoot.update(dt, t, this._cd || (this._cd = V())); this._cd.set(-e[8], -e[9], -e[10]);
    const P = c.position; this.grass.follow(P, fx, fz); this.flowers.follow(P, fx, fz); this.trees.lod(P, this.q < 1); this.drift.update(dt, this.wind.breeze * .4 + this.wind.at(P.x, P.z), (x, z) => this.wind.at(x, z), P, fx, fz); this.props.update(dt, H.p, w => this.onGate && this.onGate(w)); this.water.update(dt); this.season.update(dt);
    const hc = this._hc || (this._hc = V()); hc.set(H.p.x, H.p.y + H.lift + 1.1, H.p.z); this.moonL.target.position.copy(hc); const md = this._md || (this._md = V()); md.copy(this.moonDir); md.y = Math.max(md.y, .3); md.normalize(); this.moonL.position.copy(hc).addScaledVector(md, 12);
    // a soft fill rides with the viewer, so the horse keeps its face from every side
    const vx = P.x - H.p.x, vz = P.z - H.p.z, vl = Math.hypot(vx, vz) || 1; this.fill.target.position.copy(hc); this.fill.position.set(hc.x + vx / vl * 4.2 + vz / vl * 5.2, hc.y + 4.2, hc.z + vz / vl * 4.2 - vx / vl * 5.2); this.warm.target.position.copy(hc); this.warm.position.set(hc.x + 5.5, hc.y + .8, hc.z - 8.4);
    // expose for the horse: facing the moon it is rimmed and filled, with the moon behind you it must not burn out
    const mh = Math.hypot(this.moonDir.x, this.moonDir.z) || 1, bk = ((-vx / vl) * this.moonDir.x / mh + (-vz / vl) * this.moonDir.z / mh + 1) / 2; this.bk = (this.bk ?? bk) + (bk - (this.bk ?? bk)) * Math.min(1, dt * 1.5); const q = this.bk * this.bk * (3 - 2 * this.bk), dk = 1 - this.dim * .95; this.moonL.intensity = lerp(.92, 2.9, q) * this.moonK; this.fill.intensity = lerp(.22, .62, q) * dk; this.hemi.intensity = lerp(.62, .95, q) * (1 - this.dim * .84); this.warm.intensity = .15 * (1 - this.dim * .98);
    const sh = this.moonL.shadow; if (sh.map) { U.uSM.value = sh.map.texture; U.uSMat.value = sh.matrix; U.uSMon.value = H.u.uGone.value > .6 ? 0 : 1 }
    H.mesh.castShadow = H.hairMesh.castShadow = H.u.uGone.value < .6; if (this.str.visible) this.su.uM.value.makeRotationY(H.yaw).setPosition(H.p.x, H.p.y + H.lift, H.p.z);
    const on = !(U.uDis.value.z > 240); if (on !== this.on) { this.on = on; for (const o of [this.grass, this.ground, this.flowers, this.trees, this.forest.mesh, this.props, this.drift.pts, this.mist, this.water.pond, this.isles.group, ...this.stream.all, ...this.under.all, ...this.hills]) o.visible = on }
  }
  // keep things from standing between the viewer and the horse: how open is it, looking along yaw from behind at this distance?
  clear(yaw, dist, eye = 1.1) { const H = this.horse, sx = Math.sin(yaw), cz = Math.cos(yaw), x1 = H.p.x - sx * dist, z1 = H.p.z - cz * dist, y1 = Math.max(height(x1, z1), POND) + eye; let s = 0; for (const h of this.hits) { if (h.off) continue; const dx = h.x - x1, dz = h.z - z1, al = dx * sx + dz * cz, si = Math.abs(dx * cz - dz * sx); if (al > -1.5 && al < dist + 2.2 && si < h.r + (al > dist * .6 ? 2.1 : 1.1)) s += 5; if (al > dist + 1 && al < dist + 45 && si < h.r + 2.2 + (al - dist) * .05) s += .28 } const y0 = H.p.y + .5; for (let k = 1; k < 12; k++) { const u = k / 12, d = height(x1 + sx * dist * u, z1 + cz * dist * u) - lerp(y1, y0, u); if (d > 0) s += d * 4 } const r = Math.hypot(x1, z1); if (r > rimR(x1, z1) - 4) s += 6; return s }
  best(prefer, dist, eye, span = Math.PI) { let b = prefer, bs = 1e9; for (let k = 0; k < 25; k++) { const y = prefer + ((k % 2 ? 1 : -1) * Math.ceil(k / 2) / 12) * span, s = this.clear(y, dist, eye) + Math.abs(y - prefer) * .35; if (s < bs) { bs = s; b = y } } return b }
  mirrorHides() { const H = this.horse, a = this._h0 || (this._h0 = [...this.grass.parts.map(p => p.mesh), this.ground, this.mist, this.drift.pts, this.drift.im, this.forest.mesh]); return !this.water.full.visible && Math.hypot(H.p.x - PONDC.x, H.p.z - PONDC.z) > 26 ? (this._h1 || (this._h1 = [...a, H.hairMesh, H.mesh])) : a }
  render() { if (!this.noMirror) this.water.draw(this.r, this.scene, this.cam, this.mirrorHides()); this.post.render(this.scene, this.cam, this.t) }
}
export { V, U, height, pathX, rimR, pondE, GATE, ARCH, KNOLL, PONDC, POND, WD, clamp, lerp, ss, rnd, T };
