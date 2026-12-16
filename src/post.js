// Small HDR chain: scene -> quarter-res glow -> film curve, grain (which also hides banding in the dark sky)
const T = THREE;
export class Post {
  constructor(r) {
    this.r = r; this.scene = new T.Scene(); this.cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.q = new T.Mesh(new T.PlaneGeometry(2, 2)); this.q.frustumCulled = false; this.scene.add(this.q);
    const vs = `varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`, mk = (u, f) => new T.ShaderMaterial({ uniforms: u, vertexShader: vs, fragmentShader: f, depthTest: false, depthWrite: false, toneMapped: false });
    const o = { type: T.HalfFloatType, depthBuffer: false, minFilter: T.LinearFilter, magFilter: T.LinearFilter };
    this.main = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: 4 }); this.lv = [4, 8, 16, 32].map(d => ({ d, a: new T.WebGLRenderTarget(4, 4, o), b: new T.WebGLRenderTarget(4, 4, o) }));
    this.br = mk({ t: { value: null }, p: { value: new T.Vector2() }, k: { value: 1 } }, `varying vec2 v;uniform sampler2D t;uniform vec2 p;uniform float k;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(i<2?-1.:1.,(i==0||i==2)?-1.:1.)*p;c+=min(texture2D(t,v+o).rgb,vec3(6.));}c*=.25;float l=max(c.r,max(c.g,c.b));c*=mix(1.,smoothstep(.18,.9,l),k);gl_FragColor=vec4(c,1.);}`);
    this.bl = mk({ t: { value: null }, d: { value: new T.Vector2() } }, `varying vec2 v;uniform sampler2D t;uniform vec2 d;void main(){vec3 c=texture2D(t,v).rgb*.227;c+=(texture2D(t,v+d*1.385).rgb+texture2D(t,v-d*1.385).rgb)*.316;c+=(texture2D(t,v+d*3.23).rgb+texture2D(t,v-d*3.23).rgb)*.0703;gl_FragColor=vec4(c,1.);}`);
    this.co = mk({ t: { value: null }, b0: { value: null }, b1: { value: null }, b2: { value: null }, b3: { value: null }, uT: { value: 0 }, uB: { value: .75 }, uE: { value: 1.25 }, uF: { value: 0 }, uR: { value: new T.Vector2() } }, `varying vec2 v;uniform sampler2D t,b0,b1,b2,b3;uniform float uT,uB,uE,uF;uniform vec2 uR;
      vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
      void main(){vec3 c=texture2D(t,v).rgb;vec3 b=texture2D(b0,v).rgb*.5+texture2D(b1,v).rgb*.42+texture2D(b2,v).rgb*.36+texture2D(b3,v).rgb*.30;c+=b*uB*.55;
      vec2 q=v-.5;c*=1.-dot(q,q)*.62;c=aces(c*uE);c=pow(c,vec3(1./2.2));c=mix(c,c*c*(3.-2.*c),.18);c+=(h(v*uR+fract(uT)*61.)+h(v*uR*1.1+fract(uT*1.7)*37.)-1.)*.011;gl_FragColor=vec4(c*(1.-uF),1.);}`);
  }
  size(w, h) { this.main.setSize(w, h); for (const l of this.lv) { l.a.setSize(Math.max(2, w / l.d | 0), Math.max(2, h / l.d | 0)); l.b.setSize(Math.max(2, w / l.d | 0), Math.max(2, h / l.d | 0)) } this.co.uniforms.uR.value.set(w, h) }
  pass(m, to) { this.q.material = m; this.r.setRenderTarget(to); this.r.render(this.scene, this.cam) }
  render(scene, cam, t) {
    const r = this.r; r.setRenderTarget(this.main); r.render(scene, cam); const sh = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false; let src = this.main;
    this.lv.forEach((l, i) => { this.br.uniforms.t.value = src.texture; this.br.uniforms.p.value.set(1 / src.width, 1 / src.height); this.br.uniforms.k.value = i ? 0 : 1; this.pass(this.br, l.a); for (let k = 0; k < (i ? 1 : 1); k++) { this.bl.uniforms.t.value = l.a.texture; this.bl.uniforms.d.value.set(1 / l.a.width, 0); this.pass(this.bl, l.b); this.bl.uniforms.t.value = l.b.texture; this.bl.uniforms.d.value.set(0, 1 / l.a.height); this.pass(this.bl, l.a) } src = l.a });
    const u = this.co.uniforms; u.t.value = this.main.texture; this.lv.forEach((l, i) => u['b' + i].value = l.a.texture); u.uT.value = t; this.pass(this.co, null); r.shadowMap.autoUpdate = sh;
  }
}
