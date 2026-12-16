// The Herd: every horse that ever was. Translucent horses of starlight gallop past ours and away.
// One instanced body (depth pass + colour pass), one instanced set of hair ribbons, one cloud of dust.
import { NOISE } from './glsl.js';
import { U } from './shared.js';
const T = THREE, SC = 1.12, TAU = Math.PI * 2, STRIDE = 3.64; // metres covered by one run cycle
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x) };
const rng = s => () => (s = (s * 16807) % 2147483647) / 2147483647;

// A light copy of the horse by quadric edge collapse, in sorted passes. Legs and head keep more of their detail.
function lod(geo, target) {
  const P = geo.attributes.position, N = geo.attributes.normal, J = geo.attributes.skinIndex, W = geo.attributes.skinWeight, I = geo.index ? geo.index.array : null, n = P.count, weld = new Map(), id = new Int32Array(n), rep = [];
  for (let i = 0; i < n; i++) { const k = Math.round(P.getX(i) * 4e3) + ',' + Math.round(P.getY(i) * 4e3) + ',' + Math.round(P.getZ(i) * 4e3); let g = weld.get(k); if (g === undefined) { g = rep.length; weld.set(k, g); rep.push(i) } id[i] = g }
  const m = rep.length, p = new Float64Array(m * 3), nr = new Float64Array(m * 3), Q = new Float64Array(m * 10), imp = new Float32Array(m);
  rep.forEach((r, i) => { p.set([P.getX(r), P.getY(r), P.getZ(r)], i * 3); nr.set([N.getX(r), N.getY(r), N.getZ(r)], i * 3); const y = P.getY(r), z = P.getZ(r); imp[i] = y < .55 ? 7 : y < .95 ? 3 : z > 1.02 ? 5 : 1 });
  let F = []; for (let i = 0, c = I ? I.length : n; i < c; i += 3) { const a = id[I ? I[i] : i], b = id[I ? I[i + 1] : i + 1], d = id[I ? I[i + 2] : i + 2]; if (a !== b && b !== d && a !== d) F.push(a, b, d) }
  const cross = (a, b, d, o) => { const ux = p[b * 3] - p[a * 3], uy = p[b * 3 + 1] - p[a * 3 + 1], uz = p[b * 3 + 2] - p[a * 3 + 2], vx = p[d * 3] - p[a * 3], vy = p[d * 3 + 1] - p[a * 3 + 1], vz = p[d * 3 + 2] - p[a * 3 + 2]; o[0] = uy * vz - uz * vy; o[1] = uz * vx - ux * vz; o[2] = ux * vy - uy * vx; return o }, c = [0, 0, 0], e = [0, 0, 0];
  for (let i = 0; i < F.length; i += 3) { cross(F[i], F[i + 1], F[i + 2], c); const l = Math.hypot(c[0], c[1], c[2]) || 1e-12, x = c[0] / l, y = c[1] / l, z = c[2] / l, a = F[i] * 3, w = -(x * p[a] + y * p[a + 1] + z * p[a + 2]), q = [x * x, x * y, x * z, x * w, y * y, y * z, y * w, z * z, z * w, w * w]; for (let k = 0; k < 3; k++) for (let j = 0; j < 10; j++) Q[F[i + k] * 10 + j] += q[j] * l }
  const err = (a, b, x, y, z) => { let s = 0; for (let k = 0; k < 2; k++) { const v = (k ? b : a) * 10; s += Q[v] * x * x + 2 * Q[v + 1] * x * y + 2 * Q[v + 2] * x * z + 2 * Q[v + 3] * x + Q[v + 4] * y * y + 2 * Q[v + 5] * y * z + 2 * Q[v + 6] * y + Q[v + 7] * z * z + 2 * Q[v + 8] * z + Q[v + 9] } return s };
  for (let pass = 0; pass < 40 && F.length / 3 > target; pass++) {
    const nf = F.length / 3, st = new Int32Array(m + 1), E = []; for (const v of F) st[v + 1]++; for (let i = 0; i < m; i++) st[i + 1] += st[i]; const at = st.slice(), vf = new Int32Array(F.length); for (let i = 0; i < F.length; i++) vf[at[F[i]]++] = i / 3 | 0;
    for (let i = 0; i < F.length; i += 3) for (let k = 0; k < 3; k++) { const a = F[i + k], b = F[i + (k + 1) % 3]; if (a > b) continue; const x = (p[a * 3] + p[b * 3]) / 2, y = (p[a * 3 + 1] + p[b * 3 + 1]) / 2, z = (p[a * 3 + 2] + p[b * 3 + 2]) / 2, l = (p[a * 3] - p[b * 3]) ** 2 + (p[a * 3 + 1] - p[b * 3 + 1]) ** 2 + (p[a * 3 + 2] - p[b * 3 + 2]) ** 2; E.push({ a, b, x, y, z, c: (err(a, b, x, y, z) + l * l * 2e-2) * Math.max(imp[a], imp[b]) }) }
    E.sort((u, v) => u.c - v.c); const hold = new Uint8Array(m), to = new Int32Array(m).map((_, i) => i); let left = Math.min(Math.ceil((nf - target) / 2), Math.ceil(nf * .12));
    for (const q of E) {
      if (left <= 0) break; const { a, b } = q; if (hold[a] || hold[b]) continue; let ok = true;
      for (let w = 0; w < 2 && ok; w++) { const v = w ? b : a, o = v * 3, sx = p[o], sy = p[o + 1], sz = p[o + 2]; for (let j = st[v]; j < st[v + 1] && ok; j++) { const f = vf[j] * 3, A = F[f], B = F[f + 1], D = F[f + 2]; if ((A === a || B === a || D === a) && (A === b || B === b || D === b)) continue; cross(A, B, D, c); p[o] = q.x; p[o + 1] = q.y; p[o + 2] = q.z; cross(A, B, D, e); p[o] = sx; p[o + 1] = sy; p[o + 2] = sz; if (c[0] * e[0] + c[1] * e[1] + c[2] * e[2] < .35 * Math.hypot(c[0], c[1], c[2]) * Math.hypot(e[0], e[1], e[2])) ok = false } }
      if (!ok) continue; for (let w = 0; w < 2; w++) { const v = w ? b : a; for (let j = st[v]; j < st[v + 1]; j++) { const f = vf[j] * 3; hold[F[f]] = hold[F[f + 1]] = hold[F[f + 2]] = 1 } }
      p[a * 3] = q.x; p[a * 3 + 1] = q.y; p[a * 3 + 2] = q.z; for (let j = 0; j < 3; j++) nr[a * 3 + j] += nr[b * 3 + j]; for (let j = 0; j < 10; j++) Q[a * 10 + j] += Q[b * 10 + j]; to[b] = a; left--;
    }
    const G = []; for (let i = 0; i < F.length; i += 3) { const a = to[F[i]], b = to[F[i + 1]], d = to[F[i + 2]]; if (a !== b && b !== d && a !== d) G.push(a, b, d) } if (G.length === F.length) break; F = G;
  }
  const map = new Map(), ix = F.map(v => { let g = map.get(v); if (g === undefined) { g = map.size; map.set(v, g) } return g }), k = map.size, op = new Float32Array(k * 3), on = new Float32Array(k * 3), sj = new Float32Array(k * 4), sw = new Float32Array(k * 4);
  for (const [v, g] of map) { const l = Math.hypot(nr[v * 3], nr[v * 3 + 1], nr[v * 3 + 2]) || 1, r = rep[v]; for (let j = 0; j < 3; j++) { op[g * 3 + j] = p[v * 3 + j]; on[g * 3 + j] = nr[v * 3 + j] / l } let s = 0; for (let j = 0; j < 4; j++) s += W.getComponent(r, j); for (let j = 0; j < 4; j++) { sj[g * 4 + j] = J.getComponent(r, j); sw[g * 4 + j] = W.getComponent(r, j) / (s || 1) } }
  return { p: op, n: on, sj, sw, ix, m: k };
}

// The run clip as a texture of 3x4 skin matrices: x = bone * 3 + row, y = variant * frames + frame.
const VAR = [[.10, -.04], [.30, -.16], [-.12, .16], [.02, .10]]; // how each kind carries its neck and head
function bake(H, clip) {
  const c = H.clips[clip], F = c.n - 1, nb = H.bones.length, w = nb * 3, D = new Float32Array(w * F * VAR.length * 4), M = H.bones.map(() => new T.Matrix4()), q = new T.Quaternion(), one = new T.Vector3(1, 1, 1), L = new T.Matrix4(), S = new T.Matrix4(), p = new T.Vector3(), rx = new T.Quaternion(), X = new T.Vector3(1, 0, 0), wq = H.bones.map(() => new T.Quaternion()), inv = new T.Quaternion();
  const hoof = ['front_leg_leaf_l', 'front_leg_leaf_r', 'back_leg_leaf_l', 'back_leg_leaf_r'].map(k => H.B[k]), feet = new Float32Array(F * 4 * 3), tail = new Float32Array(F * 3), a5 = H.B.spine_5, a6 = H.B.spine_6, hd = H.B.head, hp = H.B.hips;
  VAR.forEach(([neck, head], v) => {
    for (let f = 0; f < F; f++) for (let i = 0; i < nb; i++) {
      const o = (f * nb + i) * 4; q.set(c.Q[o], c.Q[o + 1], c.Q[o + 2], c.Q[o + 3]).normalize(); const pa = H.par[i];
      const an = i === a5 ? neck * .6 : i === a6 ? neck * .4 : i === hd ? head : 0; if (an) { const g = wq[pa]; rx.setFromAxisAngle(X, an); inv.copy(g).invert(); q.premultiply(inv.multiply(rx).multiply(g)) }
      if (i === hp) p.fromArray(c.pos, f * 3); else p.copy(H.bones[i].position); L.compose(p, q, one); if (pa >= 0) { M[i].multiplyMatrices(M[pa], L); wq[i].multiplyQuaternions(wq[pa], q) } else { M[i].copy(L); wq[i].copy(q) }
      const e = S.multiplyMatrices(M[i], H.ibm[i]).elements, k = ((v * F + f) * w + i * 3) * 4; for (let r = 0; r < 3; r++) { D[k + r * 4] = e[r]; D[k + r * 4 + 1] = e[4 + r]; D[k + r * 4 + 2] = e[8 + r]; D[k + r * 4 + 3] = e[12 + r] }
      if (v === 0) { const h = hoof.indexOf(i), m = M[i].elements; if (h >= 0) feet.set([m[12], m[13], m[14]], (f * 4 + h) * 3); if (i === H.B.tail_3) tail.set([m[12], m[13], m[14]], f * 3) }
    }
  });
  const t = new T.DataTexture(D, w, F * VAR.length, T.RGBAFormat, T.FloatType); t.minFilter = t.magFilter = T.NearestFilter; t.needsUpdate = true; return { t, F, feet, tail };
}

const INST = `attribute vec4 iP,iQ,iR;uniform sampler2D uBT;uniform float uF,uSC;
 mat4 fr(int x,int y){return transpose(mat4(texelFetch(uBT,ivec2(x,y),0),texelFetch(uBT,ivec2(x+1,y),0),texelFetch(uBT,ivec2(x+2,y),0),vec4(0.,0.,0.,1.)));}
 mat4 skin(vec4 j,vec4 w,float ph,float v){float f=fract(ph)*uF;int a=int(f),n=int(uF),b=(a+1)%n,o=int(v+.5)*n;float k=fract(f);mat4 m=mat4(0.);for(int i=0;i<4;i++){if(w[i]<.004)continue;int x=int(j[i]+.5)*3;m+=(fr(x,o+a)*(1.-k)+fr(x,o+b)*k)*w[i];}return m;}
 mat3 turn(){float a=iP.w,b=iQ.w,c=iR.w,sa=sin(a),ca=cos(a),sb=sin(b),cb=cos(b),sc=sin(c),cc=cos(c);return mat3(ca,0.,-sa,0.,1.,0.,sa,0.,ca)*mat3(1.,0.,0.,0.,cb,sb,0.,-sb,cb)*mat3(cc,sc,0.,-sc,cc,0.,0.,0.,1.);}
 vec3 place(vec3 p){return turn()*(p*uSC*iQ.y)+iP.xyz;}
 float near(){return smoothstep(1.6,4.4,distance(cameraPosition,iP.xyz+vec3(0.,1.2,0.)));}`;
// what is left of the body while it gathers out of dust or thins away
const ERODE = `float erode(vec3 p,float f){return f*1.35-(vn3(p*4.2)*.62+vn3(p*13.)*.38+(.5-p.z*.28)*.14);}`;

export class Herd {
  constructor(scene, horse, quality = 1) {
    const t0 = performance.now(), q = this.q = clamp(quality, .3, 1), N = this.max = 16, B = bake(horse, 'run'), G = lod(horse.mesh.geometry, 4250 * Math.sqrt(q) | 0); this.B = B; this.rnd = rng(4711);
    const dyn = (n) => { const a = new T.InstancedBufferAttribute(new Float32Array(N * n), n); a.setUsage(T.DynamicDrawUsage); return a }; this.iP = dyn(4); this.iQ = dyn(4); this.iR = dyn(4);
    this.u = { uA: { value: 0 }, uT: { value: 0 }, uBT: { value: B.t }, uF: { value: B.F }, uSC: { value: SC }, uMoonDir: U.uMoonDir, uPx: U.uPx, uCarry: { value: new T.Vector3() } }; this.uA = this.u.uA;
    const inst = g => { g.setAttribute('iP', this.iP); g.setAttribute('iQ', this.iQ); g.setAttribute('iR', this.iR); g.instanceCount = 0; return g };
    // --- bodies
    const g = inst(new T.InstancedBufferGeometry()); g.setAttribute('position', new T.BufferAttribute(G.p, 3)); g.setAttribute('normal', new T.BufferAttribute(G.n, 3)); g.setAttribute('sj', new T.BufferAttribute(G.sj, 4)); g.setAttribute('sw', new T.BufferAttribute(G.sw, 4)); g.setIndex(G.ix); this.gBody = g;
    const vs = `${INST}attribute vec4 sj,sw;varying vec3 vN,vW,vR;varying vec4 vI;void main(){mat4 m=skin(sj,sw,iQ.x,iR.y);vec3 p=(m*vec4(position,1.)).xyz;vN=turn()*(mat3(m)*normal);vW=place(p);vR=position;vI=vec4(iQ.z,iR.x,iR.z,near());gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}`;
    this.depth = new T.Mesh(g, new T.ShaderMaterial({ uniforms: this.u, colorWrite: false, side: T.DoubleSide, vertexShader: vs, fragmentShader: `varying vec3 vN,vW,vR;varying vec4 vI;uniform float uA;${NOISE}${ERODE}void main(){float f=vI.x*uA;float s=min(f*2.5,vI.w*1.6);if(erode(vR+vI.y*9.,f)<0.||vI.w<.02||s<1.&&h21(gl_FragCoord.xy)>s)discard;gl_FragColor=vec4(0.);}` }));
    this.body = new T.Mesh(g, new T.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, vertexShader: vs, fragmentShader: `varying vec3 vN,vW,vR;varying vec4 vI;uniform float uA,uT;uniform vec3 uMoonDir;${NOISE}${ERODE}
      void main(){float f=vI.x*uA,e=erode(vR+vI.y*9.,f);if(e<0.||vI.w<.02)discard;vec3 n=normalize(vN),V=cameraPosition-vW;float D=length(V);V/=D;float nv=clamp(abs(dot(n,V)),0.,1.),ml=dot(n,uMoonDir);
        vec3 tint=mix(vec3(.46,.68,1.),vec3(1.,.84,.64),smoothstep(.62,1.,vI.z));tint=mix(tint,vec3(.80,.88,1.),smoothstep(.45,.2,vI.z)*.7);
        float rim=pow(1.-nv,2.6),edge=pow(1.-nv,7.);float hi=smoothstep(.1,1.9,vR.y);
        float nb=fbm3(vR*2.3+vI.y*20.+vec3(0.,0.,uT*.05));vec3 c=vec3(.006,.013,.036)+vec3(.030,.060,.120)*smoothstep(.36,.72,nb)+vec3(.085,.045,.075)*pow(smoothstep(.50,.82,fbm3(vR*3.1-vI.y*13.)),2.);
        c+=tint*(.016+.050*smoothstep(0.,1.,ml)*smoothstep(0.,1.,ml)+.030*max(n.y,0.));
        c+=tint*rim*(.42+.50*smoothstep(-.4,.7,ml))+vec3(.9,.95,1.)*edge*.60;
        // stars held inside, fixed to the body
        for(int L=0;L<2;L++){float z=L==0?13.:27.;vec3 q=vR*z+vI.y*31.,i=floor(q);float h=h31(i+float(L)*7.);vec3 o=vec3(h31(i+1.3),h31(i+4.7),h31(i+8.1))*.6+.2;float d=length(q-i-o)/z,w=max(L==0?.0062:.0036,D*.00085);c+=mix(vec3(.75,.88,1.),vec3(1.,.9,.72),step(.8,h31(i+2.9)))*step(L==0?.40:.55,h)*exp(-d*d/(w*w))*(L==0?.10+3.6*pow(h31(i+6.1),6.):.62)*(.65+.35*sin(uT*3.+h*90.));}
        {float ed=length(vec3(abs(vR.x)-.075,vR.y-1.757,vR.z-1.355));c*=1.-.6*smoothstep(.075,.03,ed);c+=vec3(.9,.96,1.)*(exp(-ed*ed*2600.)*1.5);}
        c+=tint*smoothstep(.22,0.,vR.y)*.5; // light gathers at the hooves
        c+=vec3(.55,.78,1.)*pow(smoothstep(.22,0.,e),3.)*.9;
        float a=mix(.70,.95,rim)*smoothstep(0.,.5,f);c*=smoothstep(0.,.45,f);gl_FragColor=vec4(c,a)*vI.w;}` }));
    // --- manes and tails, ribbons that lag the stride they hang from
    this.hairG = inst(this.hair(G, horse)); this.hairM = new T.Mesh(this.hairG, new T.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending,
      vertexShader: `${INST}attribute vec4 sj,sw,h;attribute vec3 d;uniform float uT,uPx;varying vec4 vH,vI;
      vec3 at(float t){float ta=h.w;if(ta>2.5){float g=t*h.y;vec3 q=(skin(sj,sw,iQ.x-g+3.,iR.y)*vec4(position,1.)).xyz;q.z-=g*4.23;q+=d*t*.5+vec3(0.,.12*t,0.);return place(q);}float lag=t*h.y*(ta>1.5?.30:.22);vec3 r=(skin(sj,sw,iQ.x-lag+3.,iR.y)*vec4(position,1.)).xyz;float L=h.y,s=h.z*6.283;vec3 p=r+d*L*(1.-exp(-t*3.6))*(ta>1.5?.20:.30);
        float w=t*t*(3.-2.*t);float g=(iQ.x-t*.55)*6.283;
        if(ta>1.5){p+=vec3(0.,.16*sin(t*2.6)-.30*t*t,-.92*t)*L;p+=vec3(sin(g*.5+s+t*3.)*.16,sin(g+s*.35+t*2.)*.11,0.)*w*L;}
        else{p+=vec3(0.,.02*t-.20*t*t,-.86*t)*L;p+=vec3(sin(g+s+t*4.)*.10,sin(g+s*.6+t*5.)*.13,0.)*w*L;}
        return place(p);}
      void main(){float t=h.x;vec3 a=at(t),b=at(min(t+.05,1.)),c=at(max(t-.05,0.));vec3 tn=normalize(b-c+1e-5),V=cameraPosition-a;float D=length(V);vec3 s=normalize(cross(tn,V/D)+1e-5);
        float w=(h.w>2.5?.034+.13*t:(h.w>1.5?.050:.032)*mix(.45,1.,smoothstep(0.,.35,t))*(1.-.55*t*t))*iQ.y;w=max(w,D*.0016);float sd=float(gl_VertexID%2)*2.-1.;vH=vec4(t,sd,h.z,h.w);vI=vec4(iQ.z*near(),iR.x,iR.z,D);gl_Position=projectionMatrix*viewMatrix*vec4(a+s*sd*w,1.);}`,
      fragmentShader: `varying vec4 vH,vI;uniform float uA,uT;${NOISE}void main(){float t=clamp(vH.x,0.,1.),u=clamp(vH.y,-1.,1.),f=vI.x*uA;vec3 tint=mix(vec3(.46,.68,1.),vec3(1.,.84,.64),smoothstep(.62,1.,vI.z));tint=mix(tint,vec3(.80,.88,1.),smoothstep(.45,.2,vI.z)*.7);
        float fine=exp(-vI.w*.10);float st=vn(vec2(u*4.5+vH.z*71.,t*2.2+vH.z*9.)),s2=vn(vec2(u*11.+vH.z*131.,t*3.+5.));float k=mix(.42,pow(st,2.4)*1.5+pow(s2,3.)*.9,fine);
        if(vH.w>2.5){float s=vn(vec2(t*9.+uT*.6,vH.z*50.+u*3.)),g=vn(vec2(t*120.,vH.z*90.+u*9.));float b=exp(-u*u*4.)*pow(1.-t,1.8)*smoothstep(0.,.06,t)*(s*s*.36+pow(g,6.)*1.5)*smoothstep(.1,.8,f)*smoothstep(1.,.8,abs(u));gl_FragColor=vec4(tint*b,1.);return;}float a=k*(1.-u*u)*smoothstep(0.,.10,t)*pow(1.-t,.85)*smoothstep(.05,.7,f);vec3 c=mix(tint,vec3(.92,.96,1.),.35*st);c*=a*(.55+.45*pow(.5+.5*sin(t*5.-uT*4.+vH.z*20.),3.));gl_FragColor=vec4(c*.66,1.);}` }));
    // --- stardust off the hooves
    const ND = this.nd = 5200 * q | 0; this.dA = new Float32Array(ND * 4); this.dB = new Float32Array(ND * 4); for (let i = 0; i < ND; i++) this.dA[i * 4 + 3] = -99; const dg = new T.BufferGeometry(); this.atA = new T.BufferAttribute(this.dA, 4); this.atB = new T.BufferAttribute(this.dB, 4); this.atA.setUsage(T.DynamicDrawUsage); this.atB.setUsage(T.DynamicDrawUsage); dg.setAttribute('position', new T.BufferAttribute(new Float32Array(ND * 3), 3)); dg.setAttribute('a', this.atA); dg.setAttribute('b', this.atB); this.di = 0;
    this.dust = new T.Points(dg, new T.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, blending: T.AdditiveBlending, vertexShader: `attribute vec4 a,b;uniform float uT,uA,uPx;uniform vec3 uCarry;varying vec4 vC;void main(){float s=fract(b.w),big=step(.84,s),life=mix(1.2,3.6,pow(fract(s*7.3),1.5))+big*.6,g=(uT-a.w)/life;if(g<0.||g>1.){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=0.;return;}float t=uT-a.w;
        vec3 p=a.xyz+b.xyz*(1.-exp(-t*2.2))/2.2+vec3(sin(t*1.7+s*60.)*.10,.10*t-.02*t*t,cos(t*1.3+s*40.)*.10)*min(t,1.6)+uCarry*t;vec4 mv=viewMatrix*vec4(p,1.);float D=-mv.z;float k=smoothstep(0.,.06,g)*pow(1.-g,1.4)*smoothstep(.5,2.,D);
        vC=vec4(mix(vec3(.55,.76,1.),vec3(1.,.86,.62),step(.80,fract(s*13.7))*(1.-big))*k*uA*floor(b.w)/100.*mix((2.4+5.*step(.90,fract(s*19.)))*(.55+.45*sin(t*(5.+6.*fract(s*3.))+s*50.)),.020,big),big);gl_Position=projectionMatrix*mv;gl_PointSize=uPx*clamp(mix(30.+34.*pow(fract(s*31.),3.),1500.,big)/max(D,.5),1.9,mix(26.,420.,big));}`,
      fragmentShader: `varying vec4 vC;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vC.rgb*mix(exp(-d*d*5.)*.55+exp(-d*d*30.)*1.5,exp(-d*d*3.2),vC.a)*smoothstep(1.,.65,d),1.);}` }));
    [this.depth, this.body, this.hairM, this.dust].forEach((o, i) => { o.frustumCulled = false; o.visible = false; o.renderOrder = 3 + i * .1; scene.add(o) });
    this.h = Array.from({ length: N }, () => ({ s: 0, lane: 0, side: 1, v: 1, ph: 0, sc: 1, seed: 0, live: false, acc: 0, yaw: 0, bank: 0, x: 0, y: 0, z: 0, pitch: 0, fade: 0, k: 0 }));
    this.on = this.open = false; this.o = { origin: null, heading: 0, count: 14, speed: 7, spacing: 2.6, back: 22, ahead: 46, lift: .12, inner: 1.75, outer: 7, carry: 0, loop: true, camera: null, height: () => 0 }; this._o = new T.Vector3(); this.speed = 7.5; this.carry = 0;
    this.ms = performance.now() - t0 | 0; this.tris = { body: G.ix.length / 3, hair: this.hairG.index.count / 3 }; this.tris.total = N * (this.tris.body * 2 + this.tris.hair);
  }
  get visible() { return this.on }
  hair(G, H) {
    const P = G.p, m = G.m, R = rng(99), S = []; const near = (x, y, z) => { let b = 0, bd = 9; for (let i = 0; i < m; i++) { const d = (P[i * 3] - x) ** 2 + (P[i * 3 + 1] - y) ** 2 + (P[i * 3 + 2] - z) ** 2; if (d < bd) { bd = d; b = i } } return b };
    const crest = z => { let b = 0, by = -9; for (let i = 0; i < m; i++) if (Math.abs(P[i * 3]) < .07 && Math.abs(P[i * 3 + 2] - z) < .05 && P[i * 3 + 1] > by) { by = P[i * 3 + 1]; b = i } return [b, by] };
    const q = Math.sqrt(this.q), NM = 40 * q | 0, NT = 26 * q | 0; for (let i = 0; i < NM; i++) { const u = i / (NM - 1), z = lerp(1.22, .42, u), [v, y] = crest(z); S.push({ r: [(R() - .5) * .03, y - .015, z], v, d: [(R() - .5) * 1.1, 1., .1], L: (.46 + .22 * Math.sin(u * 3.1)) * (.8 + .4 * R()), k: 0, n: 7 }) }
    for (let i = 0; i < 5; i++) S.push({ r: [(i - 2) * .02, 1.955, 1.27], v: near(0, 1.96, 1.28), d: [(i - 2) * .35, .45, .35], L: .28 + .08 * R(), k: 1, n: 6 });
    const tb = [H.B.tail_1, H.B.tail_2]; const tp = tb.map(b => new T.Vector3().setFromMatrixPosition(new T.Matrix4().copy(H.ibm[b]).invert())); for (let i = 0; i < NT; i++) { const u = i / NT, a = R() * TAU, r = .035; S.push({ r: [Math.cos(a) * r, lerp(tp[0].y, tp[1].y, u * .8) + Math.sin(a) * r, lerp(tp[0].z, tp[1].z, u * .8)], b: [tb[0], tb[1], u * .8], d: [Math.cos(a) * .8, Math.sin(a) * .6 + .35, -.3], L: 1.05 + .35 * R(), k: 2, n: 10 }) }
    for (const b of ['front_leg_foot_l', 'front_leg_foot_r', 'back_leg_foot_l', 'back_leg_foot_r']) { const v = new T.Vector3().setFromMatrixPosition(new T.Matrix4().copy(H.ibm[H.B[b]]).invert()); S.push({ r: [v.x, .05, v.z], b: [H.B[b], H.B[b], 0], d: [(R() - .5) * .3, 0, 0], L: .95, k: 3, n: 20 }) }
    const pos = [], sj = [], sw = [], h = [], d = [], ix = []; let o = 0; for (const s of S) { const J = s.b ? [s.b[0], s.b[1], 0, 0] : [...G.sj.slice(s.v * 4, s.v * 4 + 4)], W = s.b ? [1 - s.b[2], s.b[2], 0, 0] : [...G.sw.slice(s.v * 4, s.v * 4 + 4)], e = R(); for (let i = 0; i <= s.n; i++) for (let k = 0; k < 2; k++) { pos.push(...s.r); sj.push(...J); sw.push(...W); d.push(...s.d); h.push(i / s.n, s.L, e, s.k); if (i < s.n && !k) { const a = o + i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2) } } o += (s.n + 1) * 2 }
    const g = new T.InstancedBufferGeometry(), A = (n, a, c) => g.setAttribute(n, new T.Float32BufferAttribute(a, c)); A('position', pos, 3); A('sj', sj, 4); A('sw', sw, 4); A('h', h, 4); A('d', d, 3); g.setIndex(ix); return g;
  }
  // opts: origin (Vector3, read live; default the horse), heading, count, speed, spacing, height(x,z), back, ahead, inner, outer, lift, carry, loop, camera
  start(opts = {}) {
    const o = Object.assign(this.o, { origin: null, camera: null }, opts), n = o.count = clamp(Math.round(o.count * (this.q < .75 ? .72 : 1)), 1, this.max), R = this.rnd; this.speed = o.speed; this.carry = o.carry; let s = -o.back;
    for (let i = 0; i < this.max; i++) { const h = this.h[i]; h.live = i < n; h.side = i % 2 ? 1 : -1; const u = ((i >> 1) * .618 + R() * .12) % 1; h.lane = lerp(o.inner * .72, o.outer, Math.pow(u, 1.15)); h.s = s; s -= o.spacing * (.55 + .9 * R()); h.v = .93 + .14 * R(); h.ph = R(); h.sc = .88 + .20 * R(); h.seed = R(); h.k = R(); h.acc = 0; h.fade = 0; h.bank = 0; this.iR.setXYZW(i, h.seed, i * 7 % VAR.length, h.k, 0) }
    this.len = Math.max(o.back + o.ahead, -s - o.back + 4); this.gBody.instanceCount = this.hairG.instanceCount = n; this.on = this.open = true; this.seen = false; this.lead = false;
  }
  stop(now) { this.open = false; if (now) this.hide() } // no new horses; the ones on the field run on and thin out
  reset() { this.uA.value = 0; this.hide(); for (const h of this.h) h.live = false; this.gBody.instanceCount = this.hairG.instanceCount = 0 } // straight back to nothing
  hide() { this.on = this.open = false; this.depth.visible = this.body.visible = this.hairM.visible = this.dust.visible = false; this.dA.fill(-99) }
  emit(t, x, y, z, vx, vy, vz, w, r) { const i = this.di; this.di = (i + 1) % this.nd; const A = this.dA, B = this.dB, k = i * 4; A[k] = x; A[k + 1] = y; A[k + 2] = z; A[k + 3] = t; B[k] = vx; B[k + 1] = vy; B[k + 2] = vz; B[k + 3] = Math.floor(w * 100) + Math.min(.999, r) }
  update(dt, t, horse) {
    if (!this.on) return; const o = this.o, O = o.origin || horse.p, sh = Math.sin(o.heading), ch = Math.cos(o.heading), n = o.count, F = this.B.F, ft = this.B.feet, tl = this.B.tail, R = this.rnd, v = this.speed, gv = Math.max(v + this.carry, 1), C = o.camera ? o.camera.position : null; this.u.uT.value = t; this.u.uCarry.value.set(-sh * this.carry, 0, -ch * this.carry);
    let cs = 0, cl = 0; if (C) { cs = (C.x - O.x) * sh + (C.z - O.z) * ch; cl = (C.x - O.x) * ch - (C.z - O.z) * sh } let live = 0, best = 0;
    for (let i = 0; i < n; i++) {
      const h = this.h[i]; if (!h.live) { this.iQ.setXYZW(i, 0, 1, 0, 0); continue } h.s += v * h.v * dt; if (h.s > o.ahead) { if (this.open && o.loop) { h.s -= this.len; h.k = R(); this.iR.array[i * 4 + 2] = h.k } else { h.live = false; this.iQ.setXYZW(i, 0, 1, 0, 0); continue } } if (!this.open && h.s < -o.back) { h.live = false; this.iQ.setXYZW(i, 0, 1, 0, 0); continue } live++;
      // the lane bows out around our horse, and around whoever is watching
      let l = h.side * h.lane + .40 * Math.sin(h.s * .11 + h.seed * 30); const b = o.inner * Math.exp(-((h.s / 5.5) ** 2)); l = h.side * Math.sqrt(Math.max(l * h.side, 0) ** 2 * (1 - .0) + b * b); if (C) { const e = (h.s - cs) / 3.2, w = 2.7 * Math.exp(-e * e), dl = l - cl, sg = dl < 0 ? -1 : 1; if (Math.abs(dl) < w) l = cl + sg * Math.sqrt(dl * dl * .4 + w * w * .6) }
      const x = O.x + sh * h.s + ch * l, z = O.z + ch * h.s - sh * l; let yaw = o.heading; if (h.fade > 0 && dt > 0) { const dl = (l - h.l) / Math.max(v * h.v * dt, 1e-4); yaw += clamp(Math.atan(dl), -.45, .45) } const dy = yaw - h.yaw; h.l = l; if (h.fade > 0) { h.bank += (clamp(-dy / Math.max(dt, .001) * .10, -.16, .16) - h.bank) * Math.min(1, dt * 4); h.yaw += dy * Math.min(1, dt * 7) } else h.yaw = o.heading;
      h.x = x; h.z = z; const sy = Math.sin(h.yaw), cy = Math.cos(h.yaw), y0 = o.height(x, z), gf = o.height(x + sy * .6, z + cy * .6), gb = o.height(x - sy * .6, z - cy * .6); h.y = Math.max(y0, (gf + gb) / 2) + o.lift; h.pitch += (-Math.atan2(gf - gb, 1.2) * .8 - h.pitch) * Math.min(1, dt * 6); h.ph = (h.ph + dt * gv * h.v / (STRIDE * SC * h.sc) * .86) % 1;
      h.fade = Math.max(.0001, ss(-o.back, -o.back + 10, h.s) * ss(o.ahead, o.ahead - 22, h.s)); best = Math.max(best, h.fade); this.iP.setXYZW(i, x, h.y, z, h.yaw); this.iQ.setXYZW(i, h.ph, h.sc, h.fade, h.pitch); this.iR.array[i * 4 + 3] = h.bank;
      // dust: a burst while a hoof is down, a thin thread from the tail
      if (h.fade > .12 && this.uA.value > .05) { h.acc += dt * 150 * this.q; while (h.acc > 1) { h.acc--; const f = h.ph * F | 0, r = R(), sc = SC * h.sc; let px, py, pz, up = .5; if (r < .16) { px = tl[f * 3]; py = tl[f * 3 + 1]; pz = tl[f * 3 + 2] - .5; up = .15 } else { const k = (f * 4 + (R() * 4 | 0)) * 3; px = ft[k]; py = ft[k + 1]; pz = ft[k + 2]; if (py > .30) { const j = f * 12; let m = j; for (let e = j; e < j + 12; e += 3) if (ft[e + 1] < ft[m + 1]) m = e; px = ft[m]; py = ft[m + 1]; pz = ft[m + 2] } } px = px * sc + (R() - .5) * .12; pz = pz * sc + (R() - .5) * .12; const b = v * h.v * (.10 + .22 * R());
        this.emit(t - R() * dt, x + cy * px + sy * pz, h.y + py * sc + .02, z - sy * px + cy * pz, sy * b + (R() - .5) * .7, up * (.2 + R() * 1.6), cy * b + (R() - .5) * .7, h.fade, R()) } }
    }
    this.iP.needsUpdate = this.iQ.needsUpdate = this.iR.needsUpdate = this.atA.needsUpdate = this.atB.needsUpdate = true; const vis = this.uA.value > .002 && (best > .002 || this.seen); if (best > .002) this.seen = true; this.depth.visible = this.body.visible = this.hairM.visible = this.dust.visible = vis;
    if (!live) { this.tail = (this.tail || 0) + dt; if (this.tail > 3) { this.tail = 0; this.hide() } } else this.tail = 0;
  }
}
