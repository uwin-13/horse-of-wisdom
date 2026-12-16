// Still water. The world is drawn a second time from below the surface, then laid on the pond (or, in a vision, on everything).
import { NOISE, WORLD, AIR, POND, PONDC } from './glsl.js';
import { U, pick } from './shared.js';
const T = THREE, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
export class Water {
  constructor(scene) {
    this.rt = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: 0 }); this.cam = new T.PerspectiveCamera(); this.level = POND; this.M = new T.Matrix4(); this.rip = Array.from({ length: 10 }, () => new T.Vector4(0, 0, 99, 0)); this.ri = 0; this.scale = .5;
    this.u = { ...pick('uT', 'uG0', 'uG1', 'uDis', 'uFog', 'uFogW', 'uMoonDir', 'uMoonI', 'uSpace'), uRT: { value: this.rt.texture }, uRM: { value: this.M }, uRip: { value: this.rip }, uFull: { value: 0 }, uA: { value: 1 }, uHas: { value: 0 } };
    const m = new T.ShaderMaterial({ transparent: true, uniforms: this.u, vertexShader: `uniform mat4 uRM;varying vec3 wp;varying vec4 vR;void main(){wp=(modelMatrix*vec4(position,1.)).xyz;vR=uRM*vec4(wp,1.);gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,
      fragmentShader: `varying vec3 wp;varying vec4 vR;uniform sampler2D uRT;uniform vec4 uRip[10];uniform float uFull,uA,uHas,uSpace;${NOISE}${WORLD}${AIR}
      float wave(vec2 p){float t=uT;return vn(p*1.1+vec2(t*.22,-t*.13))*.55+vn(p*2.7+vec2(-t*.35,t*.21))*.22;}
      void main(){vec2 p=wp.xz;float e=uFull>.5?0.:pondE(p.x,p.y);if(e>1.2)discard;float dep=uFull>.5?1.:wp.y-height(p);if(dep<0.)discard;if(uFull<.5?gone(p)>0.:gone(p)<0.)discard;float D=distance(cameraPosition,wp);float g=uFull>.5?0.:gust(p);
        float am=(uFull>.5?.010:.012)+.15*g;float fl=1./(1.+D*.06);vec2 n=vec2(wave(p+vec2(.06,0.))-wave(p-vec2(.06,0.)),wave(p+vec2(0.,.06))-wave(p-vec2(0.,.06)))*am*8.;
        if(g>.02)n+=(vec2(vn(p*9.-uT*3.),vn(p*9.+40.-uT*3.))-.5)*g*.22;float spark=0.;
        for(int i=0;i<10;i++){vec4 r=uRip[i];if(r.z>7.)continue;vec2 d=p-r.xy;float l=length(d)+1e-3,x=l-r.z*.85;float w=exp(-x*x*9.)*exp(-r.z*.62)*r.w*smoothstep(0.,.15,r.z);float s=cos(x*15.)*w;n+=d/l*s*.34;spark+=abs(s);}
        vec2 uv=vR.xy/vR.w;vec3 view=normalize(cameraPosition-wp);float nv=max(view.y,.0);float F=.24+.76*pow(1.-nv,2.6);F=mix(F,1.,uFull*.72);
        vec3 rf=texture2D(uRT,uv+n*vec2(1.,1.6)*mix(.35,1.,fl)).rgb;if(uHas<.5)rf=mix(uFog,uFogW,warmSide(-view.xz)*.7)*.8;
        vec3 deep=mix(vec3(.004,.012,.018),vec3(.008,.020,.026),smoothstep(.5,0.,dep));vec3 c=mix(deep,rf,F);c+=vec3(.5,.62,.75)*g*.05*vn(p*14.-uT*4.)*uMoonI;c+=vec3(.45,.65,1.)*spark*(.10+.22*uFull);
        c=air(c,wp,uFull>.5?.0:.0050);float a=uFull>.5?uA*(1.-smoothstep(120.,330.,D)):smoothstep(0.,.07,dep);gl_FragColor=vec4(c,a);}` });
    const g = new T.PlaneGeometry(42, 34); g.rotateX(-Math.PI / 2); this.pond = new T.Mesh(g, m); this.pond.position.set(PONDC.x, POND, PONDC.z); this.pond.renderOrder = 1; scene.add(this.pond);
    const fg = new T.CircleGeometry(360, 48); fg.rotateX(-Math.PI / 2); this.full = new T.Mesh(fg, m.clone()); this.full.material.uniforms = { ...this.u, uFull: { value: 1 } }; this.full.visible = false; this.full.renderOrder = 1; scene.add(this.full); this._sz = new T.Vector2();
  }
  drop(x, z, a = 1) { this.rip[this.ri++ % 10].set(x, z, 0, a) }
  update(dt) { for (const r of this.rip) r.z += dt }
  size(w, h) { this.rt.setSize(Math.max(64, w * this.scale | 0), Math.max(64, h * this.scale | 0)) }
  // draw(stage): only when water can be seen
  draw(r, scene, cam, hide, force) {
    const full = this.full.visible, y = full ? this.full.position.y : POND; const d = Math.hypot(cam.position.x - PONDC.x, cam.position.z - PONDC.z); let see = full; if (!full && this.pond.visible && d < 120) { const v = V(PONDC.x, POND, PONDC.z), f = new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); see = f.intersectsSphere(new T.Sphere(v, 19)); if (see && d > 34 && (this.nf = (this.nf || 0) + 1) % 2 && this.had) { this.u.uHas.value = 1; return true } /* from afar every other frame is plenty */ } this.had = see; if (cam.position.y < y + .02) see = false; this.u.uHas.value = see ? 1 : 0; if (!see) return false;
    const c = this.cam; c.fov = cam.fov; c.aspect = cam.aspect; c.near = cam.near; c.far = cam.far; const p = cam.position, look = V(0, 0, -1).applyQuaternion(cam.quaternion), up = V(0, 1, 0).applyQuaternion(cam.quaternion); c.position.set(p.x, 2 * y - p.y, p.z); c.up.set(up.x, -up.y, up.z); c.lookAt(p.x + look.x, 2 * y - p.y - look.y, p.z + look.z); c.updateMatrixWorld(); c.projectionMatrix.copy(cam.projectionMatrix);
    this.M.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
    // clip everything below the surface with an oblique near plane
    const pl = new T.Plane(V(0, 1, 0), -(y + .005)).applyMatrix4(c.matrixWorldInverse), cp = new T.Vector4(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant), P = c.projectionMatrix.elements, q = new T.Vector4((Math.sign(cp.x) + P[8]) / P[0], (Math.sign(cp.y) + P[9]) / P[5], -1, (1 + P[10]) / P[14]); cp.multiplyScalar(2 / cp.dot(q)); P[2] = cp.x; P[6] = cp.y; P[10] = cp.z + 1; P[14] = cp.w; c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
    const was = hide.map(o => o.visible); hide.forEach(o => o.visible = false); const w1 = this.pond.visible, w2 = full; this.pond.visible = this.full.visible = false; const au = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false; const t = r.getRenderTarget(); const px = U.uPx.value; U.uPx.value = this.rt.height / 900; r.setRenderTarget(this.rt); r.clear(); r.render(scene, c); U.uPx.value = px; r.setRenderTarget(t); r.shadowMap.autoUpdate = au; hide.forEach((o, i) => o.visible = was[i]); this.pond.visible = w1; this.full.visible = w2; return true;
  }
}
