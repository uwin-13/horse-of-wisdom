import { NOISE, WORLD, AIR, GRASS, height, pathX, rimR, pondE, lookK, brook, BROOK, WD, GATE, ARCH, KNOLL, PONDC, POND } from './glsl.js';
import { U, C, rnd, pick } from './shared.js';
const T = THREE;
const AIRU = ['uT', 'uG0', 'uG1', 'uDis', 'uFog', 'uFogW', 'uMoonDir', 'uMoonI', 'uTint', 'uWisp', 'uSnow'], SHU = ['uSM', 'uSMat', 'uSMon'];
export const SHADOW = `uniform sampler2D uSM;uniform mat4 uSMat;uniform float uSMon;
#include <packing>
float moonShade(vec3 wp){if(uSMon<.5)return 1.;vec4 c=uSMat*vec4(wp,1.);vec3 q=c.xyz/c.w;if(any(lessThan(q.xy,vec2(0.)))||any(greaterThan(q.xy,vec2(1.)))||q.z>1.)return 1.;
 float s=0.;for(int i=0;i<4;i++){vec2 o=vec2(i<2?-1.:1.,(i==0||i==2)?-1.:1.)*.0011;s+=step(q.z-.004,unpackRGBAToDepth(texture2D(uSM,q.xy+o)));}
 return mix(1.,s*.25,smoothstep(.5,.42,max(abs(q.x-.5),abs(q.y-.5))));}`;
// 1 where grass grows full height, 0 on bare path, under water, at the foot of stones
const GROW = `float grow(vec2 p){float d=abs(p.x-pathX(p.y));float w=.42+.30*vn(p*.55);float g=mix(smoothstep(w,w+.75,d),1.,smoothstep(3.,9.,p.y));g=max(g,.16*step(.35,vn(p*2.3)));
 float e=pondE(p.x,p.y);g*=smoothstep(.880,.945,e)*smoothstep(-.1,.45,brook(p.x,p.y));float r=length(p);g*=1.-smoothstep(-1.5,2.5,r-rimR(p.x,p.y)+vn(p*.8)*2.);return g;}`;

// The land ends a few metres past the rim (rimR + EDGE), where the rock underneath (island.js) takes over ring for ring.
export const EDGE = 3, AN = 300;
export function ground(scene) {
  // rings around the origin, stretched in each direction to reach just past the rim
  const RN = 190, v = [], ix = [];
  for (let i = 0; i < RN; i++) for (let j = 0; j < AN; j++) { const a = j / AN * 6.283185, sx = Math.sin(a), cz = Math.cos(a), r = Math.pow(i / (RN - 1), .97) * (rimR(sx, cz) + EDGE); const x = sx * r, z = cz * r; v.push(x, height(x, z), z); if (i < RN - 1) { const k = i * AN + j, l = i * AN + (j + 1) % AN; ix.push(k, k + AN, l, l, k + AN, l + AN); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setIndex(ix); g.computeVertexNormals();
  // the brook's bed and banks are finer than the rings can follow: a strip of their own, and the rings give way there
  const bv = [], bi = [], NU = 380, NC = 64, CW = 10.5; for (let i = 0; i <= NU; i++) { const u = -.07 + 1.11 * i / NU, m0 = BROOK.mea(u); for (let j = 0; j <= NC; j++) { const tt = j / NC * 2 - 1, c = m0 + Math.sign(tt) * CW * Math.pow(Math.abs(tt), 1.4); const x = BROOK.ax + BROOK.dx * BROOK.L * u + BROOK.dz * c, z = BROOK.az + BROOK.dz * BROOK.L * u - BROOK.dx * c; bv.push(x, height(x, z), z); if (i < NU && j < NC) { const k = i * (NC + 1) + j; bi.push(k, k + 1, k + NC + 1, k + 1, k + NC + 2, k + NC + 1) } } }
  const bg = new T.BufferGeometry(); bg.setAttribute('position', new T.Float32BufferAttribute(bv, 3)); bg.setIndex(bi); bg.computeVertexNormals(); if (bg.attributes.normal.getY(NC * 3) < 0) bi.reverse(), bg.setIndex(bi), bg.computeVertexNormals();
  const mat = bed => new T.ShaderMaterial({ uniforms: pick(...AIRU, ...SHU, 'uRing'), defines: { BED: bed },
    vertexShader: `varying vec3 wp,vN;void main(){wp=position;vN=normal;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,
    fragmentShader: `varying vec3 wp,vN;uniform vec4 uRing;${NOISE}${WORLD}${AIR}${SHADOW}${GRASS}${GROW}void main(){float k=gone(wp.xz);if(k>0.)discard;vec2 p=wp.xz;float D=distance(cameraPosition,wp);
      float bu=brookU(p.x,p.y),bz=brook(p.x,p.y);bool inBed=bu>-.06&&bu<1.03&&bz<8.;
      #if BED==1
      if(!inBed||length(p)>rimR(p.x,p.y)+${EDGE.toFixed(1)})discard;
      #else
      if(inBed)discard;
      #endif
      vec3 V=normalize(wp-cameraPosition);float back=pow(max(dot(V,uMoonDir),0.),3.);float f=mix(vn(p*9.),.5,smoothstep(10.,45.,D)),f2=mix(vn(p*2.7),vn(p*.9),smoothstep(25.,90.,D));float g=gust(p);float sh=moonShade(wp);
      float fr=smoothstep(8.,55.,D);vec3 turf=grassCol(mix(.30,.80,fr)*(.8+.35*f),p,f2,f,vn(p*.22+9.),back,g*fr,vn(p*.32+vec2(-uT*.55,uT*.18)),sh);
      vec3 n=normalize(vN);float ml=max(dot(n,normalize(vec3(uMoonDir.x,.45,uMoonDir.z))),0.);
      vec3 soil=mix(vec3(.013,.019,.025),vec3(.052,.064,.076),f*.5+f2*.5)*(.45+.9*ml)*mix(.4,1.,sh);soil*=.8+.4*vn(p*31.);
      float gr=grow(p);vec3 c=mix(soil,turf,smoothstep(.1,.75,gr));
      float tR=length(p)-rimR(p.x,p.y);float steep=smoothstep(.80,.55,n.y)*(1.-smoothstep(-5.,-1.5,tR)*.85);float st=fbm(vec2(atan(wp.x,wp.z)*60.,wp.y*1.1));vec3 rock=mix(vec3(.010,.013,.020),vec3(.075,.082,.095),st*st)*(.35+1.2*max(dot(n,uMoonDir),0.));c=mix(c,rock,steep);c=mix(c,vec3(.009,.012,.016)*(.6+.8*f)*(.5+.8*max(dot(n,uMoonDir),0.)),smoothstep(-.5,2.5,tR)*.85); /* past the rim the turf rolls over, dark, into the rock below (island.js) */c=mix(c,vec3(.17,.215,.28)*(.8+.4*f),uSnow*.85*smoothstep(.55,.8,n.y));c+=wisp(wp)*.035;
      float wet=1.-smoothstep(POND_+.02,POND_+.16,wp.y);float e=pondE(p.x,p.y);if(e<1.2){c=mix(c,vec3(.006,.010,.013),wet*.85);}if(bz<1.){float bwet=1.-smoothstep(-.05,.7,bz);float peb=vn(p*5.3)*.6+vn(p*13.)*.4;c=mix(c,vec3(.010,.014,.018)*(.6+.9*peb),bwet*.85);}
      c=air(c,wp,.0062);c+=ember(k);gl_FragColor=vec4(c,1.);}`.replace(/POND_/g, '(' + POND.toFixed(3) + ')') });
  const o = new T.Mesh(g, mat(0)), b = new T.Mesh(bg, mat(1)); o.frustumCulled = false; o.add(b); scene.add(o); return o;
}

// Three carpets of blades that travel with you. Each blade keeps its place in the world; the carpet wraps ahead.
export function grass(scene, q) {
  const L = [{ n: 46000, R: 8.5, S: 5, w: .0066, h: 1, lead: .72 }, { n: 44000, R: 24, S: 4, w: .0150, h: 1.06, lead: .78 }, { n: 46000, R: 74, S: 2, w: .046, h: 1.15, lead: .85 }]; const out = [];
  for (const l of L) {
    const v = [], ix = [], S = l.S; for (let i = 0; i <= S; i++) { const t = i / S; if (i < S) v.push(-1, t, 0, 1, t, 0); else v.push(0, 1, 0); } for (let i = 0; i < S - 1; i++) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } ix.push((S - 1) * 2, (S - 1) * 2 + 1, S * 2);
    const n = l.n * q | 0, g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setIndex(ix);
    const o = new Float32Array(n * 2), r = new Float32Array(n * 4); for (let i = 0; i < n; i++) { o[i * 2] = rnd() * 2 * l.R; o[i * 2 + 1] = rnd() * 2 * l.R; r.set([rnd(), rnd() * 6.283, rnd(), rnd()], i * 4); }
    g.setAttribute('o', new T.InstancedBufferAttribute(o, 2)); g.setAttribute('r', new T.InstancedBufferAttribute(r, 4)); g.instanceCount = n;
    const uC = { value: new T.Vector2() }, far = l.S === 2;
    const m = new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { ...pick(...AIRU, ...SHU, 'uHorse', 'uRing'), uC }, defines: { RR: l.R.toFixed(2), WIDE: (l.w / Math.sqrt(Math.max(q, .4))).toFixed(5), TALL: l.h.toFixed(3), ...(far ? { FAR: 1 } : {}) },
      vertexShader: `attribute vec2 o;attribute vec4 r;uniform vec2 uC;uniform vec4 uHorse,uRing;varying vec3 vC;varying float vK,vTip;${NOISE}${WORLD}${AIR}${SHADOW}${GRASS}${GROW}
      void main(){float t=position.y;vec2 p=uC+mod(o-uC,2.*RR)-RR;vec2 dc=abs(p-uC)/RR;float edge=1.-smoothstep(.78,.98,max(dc.x,dc.y));
        float gr=grow(p);vK=gone(p);if(gr*edge<.03||vK>.6){gl_Position=vec4(2.,2.,2.,1.);vC=vec3(0.);vTip=0.;return;}
        float clump=vn(p*.9+3.),patchy=vn(p*.22+9.),tallp=smoothstep(.52,.80,vn(p*.06+21.));
        float H=(.18+.25*r.x*r.x+.20*clump)*(.70+.6*patchy)*(1.+.55*tallp)*TALL*mix(.35,1.,gr)*edge;
        float cd=distance(cameraPosition,vec3(p.x,height(p)+.3,p.y));H*=smoothstep(.5,1.8,cd);
        float wid=WIDE*(1.-t*.65)*(.7+.6*r.z);vec2 f=vec2(cos(r.y),sin(r.y));float g=gust(p);
        float br=vn(p*.32+vec2(-uT*.55,uT*.18));float fl=sin(uT*(3.2+r.z*2.5)+r.y+dot(p,WD)*1.9);
        vec2 b=f*(.22+.30*r.z)+WD*(.10+.34*br+1.15*g)+vec2(-WD.y,WD.x)*(br-.5)*.25+f.yx*fl*(.035+.20*g);
        #ifndef FAR
        vec2 hd=vec2(sin(uHorse.z),cos(uHorse.z)),q=p-uHorse.xy;float al=clamp(dot(q,hd),-.75,.85);vec2 w=q-hd*al;float wl=length(w);b+=w/(wl+.05)*smoothstep(.62,.1,wl)*.8*uHorse.w;
        #endif
        float rd=distance(p,uRing.xy)-uRing.z;float rg=exp(-rd*rd*1.6)*uRing.w;b+=normalize(p-uRing.xy+1e-4)*rg*1.1;
        float bl=min(dot(b,b),.86);float gy=height(p);vec3 wp=vec3(p.x,gy-.02,p.y);wp.xz+=b*t*t*H;wp.y+=H*t*sqrt(1.-bl*t*t);
        vec2 sd=normalize(vec2(-f.y,f.x)+normalize((cameraPosition-wp).zx*vec2(1.,-1.))*1.2);wp.xz+=sd*position.x*wid;float burn=smoothstep(-2.5,0.,vK)*step(.01,uDis.z);wp.y+=burn*t*.12;
        vec3 V=normalize(wp-cameraPosition);float back=pow(max(dot(V,uMoonDir),0.),3.);
        #ifdef FAR
        float sh=1.;
        #else
        float sh=moonShade(vec3(p.x,gy+H*.5,p.y));
        #endif
        float tc=t;
        #ifdef FAR
        tc=mix(t,.62+.22*t,smoothstep(12.,30.,cd)); // far away a blade is only a lighter or darker touch of the same field
        #endif
        vec3 c=grassCol(tc,p,r.x,r.z,patchy,back,g,br,sh)+wisp(wp)*(.02+.16*t*t)*(.5+.8*r.x);c=air(c,wp,.0062);c+=ember(vK)*(.4+t);c+=vec3(.42,.62,.80)*rg*t*t*.55;vC=c;vTip=t;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,
      fragmentShader: `varying vec3 vC;varying float vK,vTip;void main(){if(vK>0.&&vTip<min(vK*1.6,1.))discard;gl_FragColor=vec4(vC,1.);}` });
    const mesh = new T.Mesh(g, m); mesh.frustumCulled = false; scene.add(mesh); out.push({ mesh, uC: uC.value, R: l.R, lead: l.lead, full: n });
  }
  return { parts: out, set visible(v) { out.forEach(p => p.mesh.visible = v) }, thin(k) { out.forEach(p => p.mesh.geometry.instanceCount = p.full * k | 0) },
    follow(cam, fx, fz) { for (const p of out) p.uC.set(cam.x + fx * p.R * p.lead, cam.z + fz * p.R * p.lead) } };
}

// Two ranges of real mountains around the island, standing in a sea of mist: ridges, gullies and old snow, lit from one side.
const hash2 = (i, j, s) => { let h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ Math.imul(s, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296 };
const noise2 = (x, y, s) => { const i = Math.floor(x), j = Math.floor(y); let f = x - i, g = y - j; f = f * f * f * (f * (f * 6 - 15) + 10); g = g * g * g * (g * (g * 6 - 15) + 10); const a = hash2(i, j, s), b = hash2(i + 1, j, s), c = hash2(i, j + 1, s), d = hash2(i + 1, j + 1, s); return a + (b - a) * f + (c - a) * g + (a - b - c + d) * f * g };
export function hills(scene) {
  const L = [{ R0: 560, R1: 920, H: 150, f: .0080, seed: 23, haze: .76, NA: 640, NR: 40, pk: .62, dy: -95 }]; // one far range, mostly haze (the near ring gave way to floating islands)
  return L.flatMap((l, li) => {
    const { R0, R1, H, f, seed, haze, NA, NR } = l, v = new Float32Array((NA + 1) * (NR + 1) * 3), ix = [];
    const ridge = (x, z) => { let a = .5, w = 1, t = 0, X = x * f, Z = z * f; X += (noise2(X * .9 + 7, Z * .9, seed + 40) - .5) * .9; Z += (noise2(X * .9 - 5, Z * .9 + 3, seed + 41) - .5) * .9; for (let o = 0; o < 7; o++) { let n = 1 - Math.abs(2 * noise2(X, Z, seed + o) - 1); n *= n; n *= w; w = Math.min(1, Math.max(0, n * 1.9)); t += n * a; a *= .56; const q = X * 2.07 + Z * .31; Z = Z * 2.07 - X * .31; X = q } return t };
    for (let i = 0; i <= NA; i++) { const a = (i % NA) / NA * 6.283185, sx = Math.sin(a), cz = -Math.cos(a), mass = noise2(sx * 1.9 + 9, cz * 1.9 + 9, seed + 60) * .65 + noise2(sx * 4.3 + 9, cz * 4.3 + 9, seed + 61) * .35;
      for (let j = 0; j <= NR; j++) { const jj = j / NR, u = jj < .84 ? jj / .84 * l.pk * 1.06 : l.pk * 1.06 + (jj - .84) / .16 * (1 - l.pk * 1.06), r = R0 + (R1 - R0) * u, x = sx * r, z = cz * r; const env = u < l.pk ? Math.pow(u / l.pk, 1.15) : Math.pow(1 - (u - l.pk) / (1 - l.pk), .8); const md = U.uMoonDir.value, mh = Math.hypot(md.x, md.z) || 1, nm = Math.max(0, (sx * md.x + cz * md.z) / mh), e = env * env * (3 - 2 * env) * (1 - .46 * Math.pow(nm, 9)); /* lower under the moon */ const y = -22 + H * e * (.18 + .95 * smooth(.18, .86, mass)) * (.34 + .92 * ridge(x, z)) + (ridge(x * 2.3 + 90, z * 2.3) - .35) * (li ? 13 : 5.5) * Math.min(1, u * 4); v.set([x, j === 0 ? -140 : y, z], (i * (NR + 1) + j) * 3); if (i < NA && j < NR) { const k = i * (NR + 1) + j; ix.push(k, k + 1, k + NR + 1, k + 1, k + NR + 2, k + NR + 1) } } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(v, 3)); g.setIndex(ix); g.computeVertexNormals(); const nn = g.attributes.normal; for (let j = 0; j <= NR; j++) { const b = NA * (NR + 1) + j; const m = V3(nn.getX(j) + nn.getX(b), nn.getY(j) + nn.getY(b), nn.getZ(j) + nn.getZ(b)).normalize(); nn.setXYZ(j, m.x, m.y, m.z); nn.setXYZ(b, m.x, m.y, m.z) } if (nn.getY(NR * 4 + 9) < 0) for (let q = 0; q < nn.count; q++) nn.setXYZ(q, -nn.getX(q), -nn.getY(q), -nn.getZ(q));
    const m = new T.ShaderMaterial({ transparent: true, depthWrite: true, side: T.DoubleSide, uniforms: { ...pick(...AIRU, 'uSink'), uHz: { value: haze } },
      vertexShader: `uniform float uSink;varying vec3 wp,vN;void main(){vec3 q=position;q.y=mix(q.y,-60.+(q.y+60.)*.45,uSink);wp=q;vN=normal;gl_Position=projectionMatrix*viewMatrix*vec4(q+vec3(0.,${(l.dy || 0).toFixed(1)},0.),1.);}`,
      fragmentShader: `varying vec3 wp,vN;uniform float uHz,uSnow;${NOISE}${WORLD}${AIR}void main(){float an=atan(wp.x,wp.z),R=length(wp.xz);float k=uDis.z*2.6-length(wp.xz-uDis.xy)+(fbm(vec2(an*40.,wp.y*.06))-.5)*170.;if(uDis.z>.01&&k>0.)discard;
        float a=1.;if(uDis.z>.01)a=smoothstep(-19.,-9.,wp.y+(vn(vec2(an*60.,4.))-.5)*5.);if(a<.02)discard;
        vec3 n=normalize(vN);float S=1./(1.+uHz*2.2);vec2 st=wp.xz*.16*S;
        // crags: folded noise in space, a little stretched down the slope
        vec3 q1=vec3(wp.x,wp.y*.55,wp.z)*.066*mix(1.,S,.45);q1+=(vec3(vn3(q1*.8+5.),vn3(q1*.8+15.),vn3(q1*.8+25.))-.5)*1.3;vec3 tg=vec3(cos(an),0.,-sin(an));vec3 e1=tg*.16,e2=vec3(0.,.16,0.);
        #define FOLD(p) (abs(vn3(p)-.5)*2.)
        float a0=FOLD(q1),b0=FOLD(q1*2.7+9.),c0=FOLD(q1*7.1+31.);float dx=(FOLD(q1+e1)-a0)*1.5+(FOLD(q1*2.7+9.+e1)-b0)*1.2+(FOLD(q1*7.1+31.+e1)-c0)*.7,dy=(FOLD(q1+e2)-a0)*.9+(FOLD(q1*2.7+9.+e2)-b0)*.7;
        float rib=1.-(a0*.5+b0*.3+c0*.2),led=b0;n=normalize(n+tg*dx*1.12+vec3(0.,1.,0.)*dy*.62);
        vec3 L=normalize(vec3(-.86,.40,-.10)+uMoonDir*.45);float d=dot(n,L),lit=smoothstep(-.05,.85,d);lit*=lit*.4+.6;
        float snow=smoothstep(.34,.60,normalize(vN).y*.62+n.y*.38+(vn(st*2.+20.)-.5)*.30-(rib-.5)*.55)*smoothstep(4.,34.,wp.y*S*1.3+(rib-.5)*22.);
        vec3 c=mix(vec3(.008,.013,.026),vec3(.034,.044,.066),rib);c=c*(.30+2.3*lit)+vec3(.006,.011,.023)*(.5+.5*n.y);
        c=mix(c,vec3(.120,.155,.220)*(.14+1.65*lit),snow*.80);
        vec2 dr=normalize(wp.xz);float ws=warmSide(wp.xz),ms=pow(max(dot(dr,normalize(uMoonDir.xz)),0.),4.);c+=vec3(.10,.035,.045)*ws*lit*.35;
        vec3 hz=mix(uFog,uFogW,ws*.8)+vec3(.05,.07,.10)*ms;float mist=exp(-max(wp.y+9.,0.)*mix(.085,.045,step(.3,uHz)))*(.82+.36*fbm(vec2(an*14.-uT*.004,wp.y*.05)));
        c=mix(c,vec3(.20,.25,.33)*(.25+1.2*lit),uSnow*.7*smoothstep(.2,.7,n.y));c=mix(c,hz*1.02,clamp(uHz+.17*ws+mist*.92,0.,1.));gl_FragColor=vec4(c,a);}` });
    // ten sectors sharing one set of points, so only the part you look at is drawn
    const SN = 10, per = NR * 6, out = []; for (let k = 0; k < SN; k++) { const i0 = Math.floor(k * NA / SN), i1 = Math.floor((k + 1) * NA / SN), sg = new T.BufferGeometry(); sg.setAttribute('position', g.attributes.position); sg.setAttribute('normal', g.attributes.normal); sg.setIndex(ix.slice(i0 * per, i1 * per)); const a = (i0 + i1) / 2 / NA * 6.283185, rm = (R0 + R1) / 2; sg.boundingSphere = new T.Sphere(V3(Math.sin(a) * rm, H * .3, -Math.cos(a) * rm), Math.hypot((R1 - R0) / 2 + 12, R1 * 6.283185 / SN / 2 + 12, H)); const o = new T.Mesh(sg, m); o.renderOrder = -5 - li; scene.add(o); out.push(o) } return out;
  });
}
const smooth = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x) }, V3 = (x, y, z) => new T.Vector3(x, y, z);
// a low sheet of moonlit cloud over the land, seen only from the air (uLow 0..1)
export function lowCloud(scene) {
  const g = new T.CircleGeometry(330, 64); g.rotateX(-Math.PI / 2); const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: pick(...AIRU, 'uLow', 'uHorse'), vertexShader: `varying vec3 wp;void main(){wp=position+vec3(0.,5.2,0.);gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,
    fragmentShader: `varying vec3 wp;uniform float uLow;${NOISE}${WORLD}${AIR}void main(){vec2 q=wp.xz*.021+vec2(-uT*.016,uT*.006);float w=fbm(q*.8+3.);float n=fbm(q+w*1.5),n2=fbm(q+w*1.5+normalize(uMoonDir.xz)*.13);float D=distance(wp,cameraPosition);
      float a=smoothstep(.40,.74,n+.16*uLow+.42*smoothstep(128.,150.,length(wp.xz)))*smoothstep(0.,2.6,wp.y-height(wp.xz))*smoothstep(325.,230.,length(wp.xz))*smoothstep(2.,14.,D)*smoothstep(1.,9.,cameraPosition.y-wp.y);if(a*uLow<.004)discard;
      float ws=warmSide(wp.xz-cameraPosition.xz),lit=clamp((n-n2)*3.6+.42,0.,1.);vec3 c=mix(uFog*.55,uFog*1.35,n)+uFogW*ws*.22+vec3(.34,.42,.56)*lit*.42*uMoonI;c=air(c,wp,.0040);gl_FragColor=vec4(c,a*.93*uLow);}` });
  const o = new T.Mesh(g, m); o.renderOrder = 3; o.frustumCulled = false; o.visible = false; o.onBeforeRender = () => { }; scene.add(o); return o;
}
export const SEA = -165; // the sea of cloud the island floats over
export function mistSea(scene) {
  const g = new T.CircleGeometry(1500, 96); g.rotateX(-Math.PI / 2);
  const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: pick(...AIRU), vertexShader: `varying vec3 wp;void main(){wp=position+vec3(0.,${SEA.toFixed(1)},0.);gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,
    fragmentShader: `varying vec3 wp;${NOISE}${WORLD}${AIR}void main(){float r=length(wp.xz);float k=uDis.z*5.2-length(wp.xz-uDis.xy)+(vn(wp.xz*.03)-.5)*90.;if(uDis.z>.01&&k>0.)discard;
      vec2 q=wp.xz*.0075;float w=fbm(q+vec2(-uT*.007,uT*.003));float n=fbm(q*1.6+w*1.9+vec2(-uT*.016,0.)),n2=fbm(q*1.6+w*1.9+vec2(-uT*.016,0.)+normalize(uMoonDir.xz)*.16);float bil=smoothstep(.25,.72,n);vec2 d=normalize(wp.xz-cameraPosition.xz);float ms=pow(max(dot(d,normalize(uMoonDir.xz)),0.),6.),ws=warmSide(d);
      vec3 c=mix(uFog*.85,uFog*1.55,bil)+uFogW*ws*(.10+.30*bil)+vec3(.30,.36,.46)*(clamp((n-n2)*2.4+.30,0.,1.)*(.30+.5*ms)+ms*.22*bil+.16*bil)*uMoonI;float D=distance(wp,cameraPosition);
      c=mix(c,(mix(uFog,uFogW,ws*.8)+vec3(.05,.07,.10)*ms)*1.02,1.-exp(-D*.0015));float a=(uDis.z>.01?smoothstep(0.,-70.,k):1.)*(.80+.3*smoothstep(.2,.7,n));gl_FragColor=vec4(c,min(a+smoothstep(500.,900.,D),1.));}` });
  const o = new T.Mesh(g, m); o.renderOrder = -4; o.frustumCulled = false; scene.add(o); return o;
}

// ---- trees. One recursion grows an oak; every tree is a turned, scaled copy, far ones with fewer, larger sprays.
export function growTree(seed) {
  const P = [], N = [], I = [], tips = [], up = new T.Vector3(0, 1, 0); let s = seed; const rn = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const seg = (a, b, r0, r1, k, pr) => { const d = b.clone().sub(a).normalize(), sd = pr ? pr[0].clone().addScaledVector(d, -pr[0].dot(d)).normalize() : new T.Vector3().crossVectors(d, Math.abs(d.y) > .9 ? new T.Vector3(1, 0, 0) : up).normalize(), t = new T.Vector3().crossVectors(d, sd), o = P.length / 3;
    for (const [c, r, e1, e2] of [[a, r0, pr ? pr[0] : sd, pr ? pr[1] : t], [b, r1, sd, t]]) for (let i = 0; i < k; i++) { const q = i / k * 6.2832, n = e1.clone().multiplyScalar(Math.cos(q)).addScaledVector(e2, Math.sin(q)); const rr = r * (1 + .12 * Math.sin(q * 3 + c.y * 4)) * (c.y < .5 ? 1 + (.5 - c.y) * .9 : 1); P.push(c.x + n.x * rr, c.y + n.y * rr, c.z + n.z * rr); N.push(n.x, n.y, n.z); }
    for (let i = 0; i < k; i++) { const j = (i + 1) % k; I.push(o + i, o + j, o + k + i, o + j, o + k + j, o + k + i); } return [sd, t] };
  const grow = (p, d, len, r, lv) => { let a = p.clone(), dir = d.clone(), fr = null; const K = lv < 2 ? 5 : 3; for (let i = 0; i < K; i++) { dir.x += (rn() - .5) * .34; dir.y += (rn() - .40) * .26; dir.z += (rn() - .5) * .34; dir.normalize(); const b = a.clone().addScaledVector(dir, len / K), r1 = r * .91; fr = seg(a, b, r, r1, lv < 1 ? 11 : lv < 2 ? 7 : 4, fr); r = r1; a = b; if (lv >= 3) tips.push(a.clone()); if (lv >= 1 && i > 0 && lv < 4) { const q = dir.clone().applyAxisAngle(new T.Vector3(rn() - .5, rn() - .5, rn() - .5).normalize(), .7 + rn() * .6); grow(a, q, len * (.5 + rn() * .2), r * .55, lv + 1); } }
    if (lv < 3) { const k = lv < 1 ? 11 : lv < 2 ? 7 : 4, a1 = a.clone().addScaledVector(dir, r * .55), a2 = a.clone().addScaledVector(dir, r * .85); seg(a1, a2, r * .78, r * .05, k, seg(a, a1, r, r * .78, k, fr)) }
    if (lv < 4) { const n = lv === 0 ? 5 : 2; for (let i = 0; i < n; i++) { const an = i / n * 6.28 + rn(), q = dir.clone().multiplyScalar(.75).add(new T.Vector3(Math.cos(an) * (lv ? .7 : .95), .28, Math.sin(an) * .8)).normalize(); grow(a, q, len * (.62 + rn() * .22), r * .66, lv + 1); } } else tips.push(a); };
  grow(new T.Vector3(0, -.3, 0), new T.Vector3(-.08, 1, .05).normalize(), 3.0, .42, 0); return { P, N, I, tips };
}
export const TREES = [[7.4, -2.6, 1, 0], [-42, -22, 1.15, 2], [-4, -52, .95, 4.1], [27, -24, 1.1, 1.1], [-31, 17, 1.05, 3.1], [19, 36, 1.2, 5.2], [46, 6, .9, .4], [-64, -60, 1.25, 2.6], [74, -40, 1.15, 4.6], [-52, 62, 1.1, 1.7], [33, 72, 1.0, 3.8], [88, 30, 1.2, 5.6], [-92, -8, 1.15, .9], [24, -110, 1.1, 2.2], [-30, -106, 1.0, 5.0], [-6, 88, 1.15, 4.4], [60, -112, .95, 1.3]];
export function trees(scene, q) {
  const kinds = [growTree(7), growTree(4711)], un = { ...pick(...AIRU) };
  const sway = `vec3 sway(vec3 p,vec2 w){float k=max(p.y-1.8,0.);float g=gust(w);float s=sin(uT*.9+p.x*.6+p.z*.4+w.x)*.012+sin(uT*2.3+p.x*1.7)*.005*(1.+5.*g);p.xz+=WD*k*k*.0035*(g*1.8+.4*vn(vec2(uT*.5,p.y*.2)))*3.+vec2(s,s*.6)*k;return p;}`;
  const bark = new T.ShaderMaterial({ uniforms: un, vertexShader: `varying vec3 vN,wp;${NOISE}${WORLD}${sway}void main(){vN=mat3(modelMatrix)*normal;vec3 p=(modelMatrix*vec4(position,1.)).xyz;vec2 b=modelMatrix[3].xz;p-=modelMatrix[3].xyz;p=sway(p,b)+modelMatrix[3].xyz;wp=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader: `varying vec3 vN,wp;${NOISE}${WORLD}${AIR}void main(){float k=gone(wp.xz);if(k>0.)discard;vec3 n=normalize(vN);float b=fbm(vec2(atan(n.x,n.z)*5.,wp.y*1.6)),fi=vn(vec2(atan(n.x,n.z)*17.,wp.y*5.));vec3 c=vec3(.012,.018,.026)*(.4+b+.4*fi);c+=vec3(.30,.39,.50)*pow(max(dot(n,uMoonDir),0.),1.2)*(.06+.30*b*fi)*uMoonI;c+=uFogW*max(dot(n,vec3(.55,0.,-.84)),0.)*.25;c=air(c,wp,.0062);c+=ember(k);gl_FragColor=vec4(c,1.);}` });
  // a spray: seven leaves along a twig
  const lp = [], li = []; for (let i = 0; i < 7; i++) { const t = i / 6, s = i % 2 ? 1 : -1, a = i === 6 ? 0 : s * (.95 - t * .35), L = .46 - .10 * t, bx = .04 * s * (1 - t), by = t * .78, o = lp.length / 3, cx = Math.sin(a), cy = Math.cos(a), px = cy, py = -cx; const at = (l, w, z) => lp.push(bx + cx * l * L + px * w * L, by + cy * l * L + py * w * L, z); at(0, 0, 0); at(.45, -.27, .07); at(.45, .27, .07); at(1, 0, -.05); li.push(o, o + 1, o + 2, o + 1, o + 3, o + 2) }
  const leafM = big => new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { ...un }, defines: { BIG: big.toFixed(2) }, vertexShader: `attribute vec3 o;attribute vec4 r;uniform vec4 uTint;uniform float uSnow;varying vec3 vC;varying float vK;${NOISE}${WORLD}${AIR}${sway}
    mat3 rot(vec3 a,float t){float c=cos(t),s=sin(t);vec3 k=a*(1.-c);return mat3(a.x*k.x+c,a.x*k.y+a.z*s,a.x*k.z-a.y*s,a.y*k.x-a.z*s,a.y*k.y+c,a.y*k.z+a.x*s,a.z*k.x+a.y*s,a.z*k.y-a.x*s,a.z*k.z+c);}
    void main(){vec2 B=modelMatrix[3].xz;vec3 p=sway(mat3(modelMatrix)*o,B);float g=gust(B+o.xz);float fl=sin(uT*(3.+r.z*5.)+r.y)*(.12+.8*g)+sin(uT*1.3+r.y*2.)*.12;
      mat3 R=rot(normalize(vec3(r.x-.5,(r.z-.5)*.6,r.w-.5)+1e-3),r.y)*rot(vec3(0.,1.,0.),fl)*rot(vec3(1.,0.,0.),fl*.6+1.9);
      vec3 q=R*(position*(.30+.16*r.w)*BIG)*(1.-uSnow*step(.24,r.x)*.96); /* winter keeps only a little snow on the twigs */vec3 n=R*vec3(0.,0.,1.);vec3 wp=p+q+modelMatrix[3].xyz;vec3 ctr=normalize(o-vec3(0.,4.6,0.));
      vec3 V=normalize(wp-cameraPosition);float back=pow(max(dot(V,uMoonDir),0.),2.),df=abs(dot(n,uMoonDir)),ao=smoothstep(.8,3.6,length(o-vec3(0.,4.6,0.)));
      vec3 c=mix(vec3(.006,.018,.022),vec3(.024,.046,.034),r.x*ao)+vec3(.30,.42,.44)*df*ao*(.035+.18*back+.10*g+.10*max(dot(ctr,uMoonDir),0.))*uMoonI+uFogW*max(ctr.x*.55-ctr.z*.84,0.)*.10*ao;
      c=mix(c,(c*.5+dot(c,vec3(.3,.6,.1))*1.1)*uTint.rgb*(.75+.6*r.x),uTint.w);c=mix(c,c*.35+vec3(.20,.25,.32)*(.35+.65*ao)*(.4+.8*abs(n.y)),uSnow*.9);vK=gone(wp.xz);if(distance(p+modelMatrix[3].xyz,cameraPosition)<1.7)vK=1.;c=air(c,wp,.0062)+ember(vK);vC=c;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,
    fragmentShader: `varying vec3 vC;varying float vK;void main(){if(vK>0.)discard;gl_FragColor=vec4(vC,1.);}` });
  const mats = [leafM(1), leafM(2.1)]; const NL = [3600 * Math.sqrt(q) | 0, 900];
  const K = kinds.map(k => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(k.P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(k.N, 3)); g.setIndex(k.I); const o = new Float32Array(NL[0] * 3), r = new Float32Array(NL[0] * 4); for (let i = 0; i < NL[0]; i++) { const t = k.tips[(rnd() * k.tips.length) | 0], s = .40; o.set([t.x + (rnd() + rnd() - 1) * s, t.y + (rnd() + rnd() - 1) * s, t.z + (rnd() + rnd() - 1) * s], i * 3); r.set([rnd(), rnd() * 6.28, rnd(), rnd()], i * 4); }
    const A = new T.InstancedBufferAttribute(o, 3), B = new T.InstancedBufferAttribute(r, 4); const lg = NL.map(n => { const l = new T.InstancedBufferGeometry(); l.setAttribute('position', new T.Float32BufferAttribute(lp, 3)); l.setIndex(li); l.setAttribute('o', A); l.setAttribute('r', B); l.instanceCount = n; l.boundingSphere = new T.Sphere(new T.Vector3(0, 4.8, 0), 7.5); return l }); g.boundingSphere = new T.Sphere(new T.Vector3(0, 4.5, 0), 7.5); return { g, lg } });
  const all = TREES.map(([x, z, s, a], i) => { const k = K[i % 2], G = new T.Group(); G.position.set(x, height(x, z) - .1, z); G.rotation.y = a; G.scale.setScalar(s); const t = new T.Mesh(k.g, bark), l = [0, 1].map(j => new T.Mesh(k.lg[j], mats[j])); G.add(t, ...l); scene.add(G); G.updateMatrixWorld(true); G.matrixAutoUpdate = false; return { G, l, x, z, r: .55 * s } });
  return { all, base: { x: 7.4, z: -2.6 }, set visible(v) { all.forEach(t => t.G.visible = v) }, lod(c, low) { for (const t of all) { const d = Math.hypot(c.x - t.x, c.z - t.z), near = d < (low ? 14 : 34); t.l[0].visible = near; t.l[1].visible = !near } } };
}

// dark firs along the south and west rim, so the open north feels open
export function forest(scene, q) {
  // one spray of spruce, painted once: a stem, side twigs, needles
  const CW = 1024, CH = 512, cv = document.createElement('canvas'); cv.width = CW; cv.height = CH; const cx = cv.getContext('2d', { willReadFrequently: true }); let sd = 11; const rn = () => ((sd = (sd * 16807) % 2147483647) / 2147483647); cx.lineCap = 'round';
  const line = (x, y, X, Y, w, b) => { cx.strokeStyle = `rgb(${b},${b},${b})`; cx.lineWidth = w; cx.beginPath(); cx.moveTo(x, y); cx.lineTo(X, Y); cx.stroke() };
  const twig = (x, y, a, L, d) => { const n = Math.max(7, L / 4.2 | 0); let X = x, Y = y, A = a; const pts = [[X, Y]]; for (let k = 0; k < n; k++) { const u = k / n; X += Math.cos(A) * L / n; Y += Math.sin(A) * L / n; A += (rn() - .5) * .13; pts.push([X, Y]); for (let m = 0; m < 3; m++) for (const sg of [-1, 1]) { const an = A + sg * (.95 - .45 * u + (rn() - .5) * .35), l = (19 - 9 * u) * (.7 + .5 * rn()), px = X - Math.cos(A) * rn() * L / n, py = Y - Math.sin(A) * rn() * L / n; line(px, py, px + Math.cos(an) * l, py + Math.sin(an) * l, 1.7 + .5 * rn(), 70 + 150 * (.30 * u + .70 * rn() * rn()) | 0) } } for (let k = 0; k < pts.length - 1; k++) line(...pts[k], ...pts[k + 1], (d ? 2.2 : 5.2) * (1 - k / pts.length) + 1, 74 + 26 * rn() | 0) };
  for (let k = 0; k < 25; k++) { const u = k / 25, x = 20 + u * 930, L = (1 - u * .84) * 240 * (.80 + .34 * rn()) * Math.min(1, .45 + u * 5); for (const sg of [-1, 1]) twig(x + rn() * 16, CH / 2, sg * (1.02 - .34 * u + (rn() - .5) * .22), L, 1) } twig(4, CH / 2, 0, 1000, 0);
  const im0 = cx.getImageData(0, 0, CW, CH), px = new Uint8Array(CW * CH * 4); for (let k = 0; k < CW * CH; k++) { const A = im0.data[k * 4 + 3], b = A > 8 ? im0.data[k * 4] : 96, o = ((CH - 1 - (k / CW | 0)) * CW + k % CW) * 4; px[o] = px[o + 1] = px[o + 2] = b; px[o + 3] = A }
  const tx = new T.DataTexture(px, CW, CH, T.RGBAFormat); tx.generateMipmaps = true; tx.minFilter = T.LinearMipmapLinearFilter; tx.magFilter = T.LinearFilter; tx.anisotropy = 4; tx.needsUpdate = true;
  // a tree: whorls of boughs that lift at the top, hang at the bottom, each a flat spray with a curtain under it
  const v = [], n = [], uv = [], ix = []; const quad = (a, b, c, d, N, us) => { const o = v.length / 3; v.push(...a, ...b, ...c, ...d); for (let k = 0; k < 4; k++) n.push(...N); uv.push(us[0], us[2], us[1], us[2], us[0], us[3], us[1], us[3]); ix.push(o, o + 1, o + 2, o + 1, o + 3, o + 2) };
  { const K = 6, o = v.length / 3; for (let k = 0; k <= K; k++) { const a = k / K * 6.2832; v.push(Math.cos(a) * .013, -.03, Math.sin(a) * .013, Math.cos(a) * .003, .97, Math.sin(a) * .003); n.push(Math.cos(a), 0, Math.sin(a), Math.cos(a), 0, Math.sin(a)); uv.push(-1, 0, -1, 1) } for (let k = 0; k < K; k++) ix.push(o + k * 2, o + k * 2 + 1, o + k * 2 + 2, o + k * 2 + 1, o + k * 2 + 3, o + k * 2 + 2) }
  const LV = 21; for (let l = 0; l < LV; l++) { const t = l / (LV - 1), y = .060 + .895 * Math.pow(t, .94), R = (.262 * Math.pow(1 - t, .78) + .024), m = Math.round(6.4 - 2.6 * t); for (let k = 0; k < m; k++) { const a = (k + rn() * .55) / m * 6.2832 + l * 1.35, r = R * (.80 + .42 * rn()), ca = Math.cos(a), sa = Math.sin(a), lift = .34 * t - .30 * (1 - t) + (rn() - .5) * .12, w = r * .74 + .012, rl = (rn() - .5) * .9, yb = y + (rn() - .5) * .022; let px = 0, pz = 0, py = yb; for (let s = 0; s < 2; s++) { const u1 = (s + 1) / 2, X = ca * r * u1, Z = sa * r * u1, Y = yb + r * (lift * u1 + (s ? .16 : -.02) * u1 * (1 - t)), w0 = w * (s ? .95 : .55), w1 = w * (s ? .42 : .95), sx = -sa, sz = ca, dp = .10 * r; /* three sprays around the stem */ for (let c = 0; c < 3; c++) { const ro = rl + c * 1.0472, co = Math.cos(ro), si = Math.sin(ro), sl = lift, ux = -ca * sl, uz = -sa * sl, ul = Math.hypot(1, sl), ax = sx * co + ux / ul * si, ay = si / ul, az = sz * co + uz / ul * si, sag = Math.abs(si) * .22, o0 = w0 * .5, o1 = w1 * .5, f = c ? .86 : 1; const nx = -sx * si + ux / ul * co, ny = co / ul, nz = -sz * si + uz / ul * co, fl = ny < 0 ? -1 : 1; quad([px + ax * o0 * f, py + ay * o0 * f - sag * o0, pz + az * o0 * f], [X + ax * o1 * f, Y + ay * o1 * f - sag * o1, Z + az * o1 * f], [px - ax * o0 * f, py - ay * o0 * f - sag * o0, pz - az * o0 * f], [X - ax * o1 * f, Y - ay * o1 * f - sag * o1, Z - az * o1 * f], [nx * fl * .5 + ca * .5, Math.max(.2, ny * fl), nz * fl * .5 + sa * .5], [s / 2, u1, 0, 1]) } px = X; py = Y; pz = Z } } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix);
  const m = new T.ShaderMaterial({ side: T.DoubleSide, alphaToCoverage: true, uniforms: { ...pick(...AIRU, 'uHorse'), tS: { value: tx } }, vertexShader: `uniform vec4 uHorse;varying vec3 vN,wp;varying vec2 vU;varying float vY,vE,vR;${NOISE}${WORLD}void main(){vU=uv;vec2 ic=instanceMatrix[3].xz;vR=h21(floor(ic*7.));vE=length(position.xz);vec4 p=instanceMatrix*vec4(position,1.);float H=p.y-instanceMatrix[3].y;float gs=gust(ic);p.xz+=WD*H*H*.0011*(gs*2.+.5*sin(uT*.8+ic.x));p.y+=vE*sin(uT*1.3+position.y*40.+ic.x)*(.05+.35*gs);
      // boughs bend aside from the line between you and the horse
      vec2 cm=cameraPosition.xz,ch=uHorse.xy-cm;float L=length(ch);if(L<40.){vec2 d=ch/max(L,.01),q=vec2(-d.y,d.x);float sd=dot(ic-cm,q)>=0.?1.:-1.,Rt=length(instanceMatrix[1].xyz)*.22,ci=dot(ic-cm,d),cs=abs(dot(ic-cm,q)),ov=clamp((1.5+Rt*1.05-cs)/Rt,0.,1.)*smoothstep(-Rt-2.,-.5,ci)*smoothstep(L+Rt*.4,L-1.5,ci);p.xz=ic+(p.xz-ic)*mix(1.,.46,ov*ov*(3.-2.*ov));float al=dot(p.xz-cm,d),s=dot(p.xz-cm,q)*sd;float w=mix(1.25,.95,smoothstep(0.,L,al))+(uv.x<0.?.45:0.),wk=smoothstep(-2.2,-.2,al)*smoothstep(L+.7,L-.9,al)*smoothstep(cameraPosition.y+7.,cameraPosition.y+3.,p.y);p.xz+=q*sd*max(w-s,0.)*.97*wk;}
      vN=normalize(mat3(instanceMatrix)*normal);vY=position.y;wp=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
    fragmentShader: `varying vec3 vN,wp;varying vec2 vU;varying float vY,vE,vR;uniform sampler2D tS;uniform float uSnow;${NOISE}${WORLD}${AIR}void main(){float k=gone(wp.xz);if(k>0.)discard;float D=distance(wp,cameraPosition);vec4 t=vec4(.35,.35,.35,1.);if(vU.x>=0.){t=texture2D(tS,vU);float a=t.a*(1.+.9*smoothstep(8.,60.,D));a=clamp((a-.40)/max(fwidth(a)*1.3,.02)+.5,0.,1.);if(a<.02)discard;t.a=a;}
      vec3 n=normalize(vN);float inn=smoothstep(.0,.20*(1.05-vY),vE);float f=t.r*t.r;vec3 c=mix(vec3(.0016,.0050,.0070),mix(vec3(.005,.017,.019),vec3(.009,.019,.015),vR),inn)*(.30+1.25*f);
      float ml=pow(clamp(dot(n,normalize(uMoonDir+vec3(0.,.25,0.)))*.6+.4,0.,1.),2.);c+=vec3(.24,.33,.42)*ml*inn*inn*(.015+.17*f)*uMoonI;c+=vec3(.005,.009,.015)*max(n.y,0.)*inn;
      c=mix(c,vec3(.20,.25,.32)*(.3+.7*inn),uSnow*.75*(.35+.65*max(n.y,0.)));c=air(c,wp,.0062);c+=ember(k);gl_FragColor=vec4(c,t.a);}` });
  // The old wood took its places from the shared random numbers; draw the same count so everything placed after it stays where it was.
  { const oldRim = (x, z) => 150 + 7 * (4 * x * x * x - 3 * x) + 12 * x * z + 4 * (4 * z * z * z - 3 * z), O = []; let gd = 0; while (O.length < 240 && gd++ < 9000) { const a = rnd() * 6.283, x = Math.sin(a), z = Math.cos(a), open = Math.max(0, Math.cos(a - Math.PI - .12)); if (rnd() < Math.pow(open, .35) * 1.15) continue; const r = oldRim(x, z) - 4 - Math.pow(rnd(), 1.4) * 30, X = x * r, Z = z * r; if (O.some(p => Math.hypot(p[0] - X, p[1] - Z) < 3.9)) continue; O.push([X, Z]); rnd() } for (let i = 0; i < O.length * 3; i++) rnd() }
  // Firs all along the rim now, in clumps, thick toward the edge; open only at the three lookouts, the cove and the brook.
  let sd2 = 90210; const rl = () => ((sd2 = (sd2 * 16807) % 2147483647) / 2147483647); const P = [], free = (X, Z) => { const r = Math.hypot(X, Z) || 1, R = rimR(X, Z); return r < R - 3.2 && lookK(X / r, Z / r) < .1 && brook(X, Z) > 3.5 && Math.hypot(X - ARCH.x, Z - ARCH.z) > 9 && Math.abs(X - pathX(Z)) > 4 && !P.some(p => Math.hypot(p[0] - X, p[1] - Z) < 3.6) };
  for (let c = 0; c < 40; c++) { const a = (c + rl() * .8) / 40 * 6.283185, sx = Math.sin(a), cz = Math.cos(a), R = rimR(sx, cz), d = 5 + Math.pow(rl(), 1.5) * 18, n = 3 + (rl() * 11 | 0), sp = 4 + rl() * 6; for (let k = 0, tr = 0; k < n && tr < n * 6; tr++) { const ra = R - d + (rl() + rl() - 1) * sp * 1.4, aa = a + (rl() + rl() - 1) * sp * 1.6 / R, X = Math.sin(aa) * ra, Z = Math.cos(aa) * ra; if (!free(X, Z)) continue; P.push([X, Z, 5.5 + rl() * 7.5 + Math.max(0, 6 - d * .2) * rl()]); k++ } }
  for (let k = 0, tr = 0; k < 44 && tr < 900; tr++) { const a = rl() * 6.283185, sx = Math.sin(a), cz = Math.cos(a), r = rimR(sx, cz) - 3.6 - Math.pow(rl(), 1.2) * 9, X = sx * r, Z = cz * r; if (!free(X, Z)) continue; P.push([X, Z, 6 + rl() * 7]); k++ } // the line along the edge itself
  const SN = 12, sec = Array.from({ length: SN }, () => []); P.forEach(p => sec[Math.floor((Math.atan2(p[0], p[1]) / 6.283185 + .5) * SN) % SN].push(p)); const grp = new T.Group(), M = new T.Matrix4(), Q = new T.Quaternion(), S = new T.Vector3(), E = new T.Euler(); for (const G of sec) { if (!G.length) continue; const im = new T.InstancedMesh(g, m, G.length); let cx = 0, cz = 0; G.forEach(([x, z, h], i) => { cx += x / G.length; cz += z / G.length; im.setMatrixAt(i, M.compose(new T.Vector3(x, height(x, z) - .3, z), Q.setFromEuler(E.set((rl() - .5) * .06, rl() * 6, (rl() - .5) * .06)), S.set(h * .74, h, h * .74))) }); let r = 0; G.forEach(([x, z, h]) => r = Math.max(r, Math.hypot(x - cx, z - cz) + h)); im.boundingSphere = new T.Sphere(new T.Vector3(cx, 4, cz), r + 3); grp.add(im) } scene.add(grp); return { mesh: grp, geo: g, mat: m, spots: P.map(p => ({ x: p[0], z: p[1], r: Math.max(.7, p[2] * .13) })) };
}

// loose leaves in a gust, seeds in the air, fireflies in the grass: all of it keeps you company as you walk
export function drift(scene) {
  const NL = 46, L = []; const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([0, -.5, 0, -.3, 0, .08, .3, 0, .08, 0, .6, 0], 3)); g.setIndex([0, 2, 1, 1, 2, 3]);
  const m = new T.MeshBasicMaterial({ color: '#8fa79c', side: T.DoubleSide }); m.color.multiplyScalar(.32);
  const im = new T.InstancedMesh(g, m, NL); im.frustumCulled = false; scene.add(im);
  for (let i = 0; i < NL; i++) L.push({ p: new T.Vector3(0, -50, 0), v: new T.Vector3(), q: new T.Euler(rnd() * 6, rnd() * 6, rnd() * 6), w: new T.Vector3(rnd() * 5 - 2, rnd() * 5 - 2, rnd() * 5 - 2), s: .07 + rnd() * .05, on: false });
  const N = 300, p = new Float32Array(N * 3), a = new Float32Array(N * 4); for (let i = 0; i < N; i++) { const fly = i < 70; p.set([rnd() * 24, fly ? .25 + rnd() * 1.2 : .2 + rnd() * 3.6, rnd() * 24], i * 3); a.set([fly ? 1 : 0, rnd() * 99, rnd(), rnd()], i * 4); }
  const pg = new T.BufferGeometry(); pg.setAttribute('position', new T.BufferAttribute(p, 3)); pg.setAttribute('a', new T.BufferAttribute(a, 4));
  const uW = { value: 0 }, uRise = { value: 0 }, uC = { value: new T.Vector3() };
  const pm = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { ...pick('uT', 'uG0', 'uG1', 'uDis', 'uPx', 'uSpace'), uW, uRise, uC },
    vertexShader: `attribute vec4 a;uniform float uPx,uW,uRise,uSpace;uniform vec3 uC;varying vec3 vC;${NOISE}${WORLD}
    void main(){vec3 p=position;float t=uT;if(a.x>.5){p+=vec3(sin(t*.31+a.y)*1.1+sin(t*.83+a.y*2.)*.35,sin(t*.53+a.y*3.)*.28,cos(t*.27+a.y*1.7)*1.);p.y+=uRise*(2.+a.z*5.);}
      else{p.x+=uW*(.5+.6*a.z);p.y+=sin(t*.4+a.y)*.25;p.z+=sin(t*.23+a.y*2.)*.4-uW*.06*a.w;}
      p.xz=uC.xz+mod(p.xz-uC.xz,24.)-12.;float ed=1.-smoothstep(.75,1.,max(abs(p.x-uC.x),abs(p.z-uC.z))/12.);
      p.y+=max(height(p.xz),-1.25);vec4 mv=viewMatrix*vec4(p,1.);float d=-mv.z;
      float bl=a.x>.5?pow(max(sin(t*(.55+a.z*.5)+a.y),0.),3.):.10+.22*gust(p.xz)+.06*sin(t+a.y);
      vC=(a.x>.5?vec3(1.,.78,.36)*2.2:vec3(.7,.82,1.)*.8)*max(bl,0.)*ed*smoothstep(.4,1.6,d)*step(gone(p.xz),0.);
      gl_Position=projectionMatrix*mv;gl_PointSize=uPx*(a.x>.5?34.:15.*(.5+a.w))/max(d,.5);}`,
    fragmentShader: `varying vec3 vC;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vC*(exp(-d*d*16.)+.16*exp(-d*d*3.5))*smoothstep(1.,.6,d),1.);}` });
  const pts = new T.Points(pg, pm); pts.frustumCulled = false; scene.add(pts);
  const M = new T.Matrix4(), Q = new T.Quaternion(), S = new T.Vector3();
  return { uRise, pts, im, update(dt, wind, gustAt, cam, fx, fz) { uW.value += dt * (.25 + wind * 3.2); uC.value.set(cam.x + fx * 8, cam.y, cam.z + fz * 8);
    for (let i = 0; i < NL; i++) { const l = L[i]; if (!l.on) { const gu = gustAt(cam.x, cam.z); if (rnd() < dt * gu * .8) { const s = rnd() * 12 - 6, f = 3 + rnd() * 9; l.p.set(cam.x + fx * f - WD[0] * 7 - fz * s * .6, 0, cam.z + fz * f - WD[1] * 7 + fx * s * .6); l.p.y = height(l.p.x, l.p.z) + 1.4 + rnd() * 3.4; l.v.set(3, 0, -1); l.on = true; } }
      else { const gu = gustAt(l.p.x, l.p.z); l.v.x += ((.8 + gu * 5) * WD[0] + Math.sin(l.p.y * 3 + i) * .9 - l.v.x) * dt * 1.7; l.v.z += ((.8 + gu * 5) * WD[1] + Math.cos(l.p.y * 2.3 + i) * .7 - l.v.z) * dt * 1.7; l.v.y += ((-.75 + gu * .9 * Math.sin(i + l.p.x)) - l.v.y) * dt * 2.2;
        l.p.addScaledVector(l.v, dt); l.q.x += l.w.x * dt; l.q.y += l.w.y * dt; l.q.z += l.w.z * dt; if (l.p.y < height(l.p.x, l.p.z) + .12 || Math.hypot(l.p.x - cam.x, l.p.z - cam.z) > 22) { l.on = false; l.p.y = -50; } }
      im.setMatrixAt(i, M.compose(l.p, Q.setFromEuler(l.q), S.setScalar(l.s * Math.min(1, Math.max(0, (Math.hypot(l.p.x - cam.x, l.p.y - cam.y, l.p.z - cam.z) - 3.2) / 4))))); } im.instanceMatrix.needsUpdate = true; im.visible = U.uDis.value.z < .5; } };
}

// flowers in drifts, some places only one kind, and lavender below the standing stones
export function flowers(scene, q) {
  const petal = () => { const v = [], ix = [], K = 5; for (let i = 0; i < K; i++) { const a = i / K * 6.283, b = a + .42, c = a - .42, o = v.length / 3; v.push(0, 0, 0, Math.cos(c) * .55, .18, Math.sin(c) * .55, Math.cos(b) * .55, .18, Math.sin(b) * .55, Math.cos(a), .30, Math.sin(a)); ix.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); } return [v, ix] };
  const spike = () => { const v = [], ix = []; for (let l = 0; l < 7; l++) for (let i = 0; i < 3; i++) { const a = i / 3 * 6.283 + l * 1.1, o = v.length / 3, y = -l * 1.15 + 1, r = 1.1 - Math.abs(l - 4) * .13; v.push(0, y, 0, Math.cos(a - .5) * r, y + .5, Math.sin(a - .5) * r, Math.cos(a + .5) * r, y + .5, Math.sin(a + .5) * r); ix.push(o, o + 1, o + 2) } return [v, ix] };
  const make = ([v, ix], n, R, kind) => { const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setIndex(ix); const o = new Float32Array(n * 4); for (let i = 0; i < n; i++)o.set([rnd() * 2 * R, rnd() * 2 * R, rnd(), rnd()], i * 4); g.setAttribute('o', new T.InstancedBufferAttribute(o, 4)); g.instanceCount = n; const uC = { value: new T.Vector2() };
    const m = new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { ...pick(...AIRU, 'uHorse', 'uBloom'), uC }, defines: { RR: R.toFixed(2), KIND: kind },
      vertexShader: `attribute vec4 o;uniform vec4 uHorse;uniform vec2 uC;uniform float uBloom;varying vec3 vC;varying float vK;${NOISE}${WORLD}${AIR}${GROW}void main(){vec2 p=uC+mod(o.xy-uC,2.*RR)-RR;float edge=1.-smoothstep(.75,.97,max(abs(p.x-uC.x),abs(p.y-uC.y))/RR);
        float zone=vn(p*.045+31.),den;
        #if KIND==0
        den=smoothstep(.46,.66,vn(p*.16+5.)*.6+zone*.45);
        #else
        float lk=distance(p,vec2(34.,-52.));den=max(smoothstep(30.,12.,lk+vn(p*.1)*14.),smoothstep(.70,.82,vn(p*.07+77.)))*.95;
        #endif
        den=max(den,uBloom*.9);vK=gone(p);if(o.w>den*edge||grow(p)<.6||vK>0.){gl_Position=vec4(2.,2.,2.,1.);return;}
        float H=(.25+.27*o.z)*(KIND==1?1.35:1.),g=gust(p),br=vn(p*.32+vec2(-uT*.55,uT*.18));vec2 b=WD*(.05+.30*br+.95*g)+vec2(sin(uT*3.+o.w*9.),cos(uT*2.6+o.w*7.))*(.03+.12*g);
        vec2 q=p-uHorse.xy;b+=normalize(q+1e-3)*smoothstep(.9,.2,length(q))*.6*uHorse.w;vec3 wb=vec3(p.x,height(p),p.y);float dc=distance(cameraPosition,wb);
        float s=(KIND==1?.022:.021+.018*o.w)*(1.+dc*.035)*(1.+.85*uBloom);vec3 l=position*s;l.y+=dot(l.xz,b)*-.8;vec3 wp=wb+vec3(b.x*H,H*sqrt(1.-min(dot(b,b),.8)),b.y*H)+l;float rr=length(position.xz);
        #if KIND==0
        vec3 pc=zone<.42?vec3(.60,.68,.80):zone<.56?vec3(.66,.56,.62):vec3(.36,.42,.80);vC=mix(vec3(.50,.42,.20),pc,smoothstep(.1,.45,rr))*(.34+.35*g)*(1.+.7*uBloom);
        #else
        vC=mix(vec3(.16,.12,.40),vec3(.46,.38,.84),smoothstep(-7.,1.,position.y)*.7+.3*rr)*(.30+.35*g)*(1.+.8*uBloom);
        #endif
        vec3 V=normalize(wp-cameraPosition);vC*=.8+1.3*pow(max(dot(V,uMoonDir),0.),3.);vC+=vC*uBloom*(3.2+2.2*sin(uT*1.1+o.w*40.+p.x*.4));
        vC=air(vC,wp,.0062)+ember(vK);gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,
      fragmentShader: `varying vec3 vC;void main(){gl_FragColor=vec4(vC,1.);}` });
    const me = new T.Mesh(g, m); me.frustumCulled = false; scene.add(me); return { me, uC: uC.value, R } };
  const P = [make(petal(), 2600 * q | 0, 17, 0), make(spike(), 3000 * q | 0, 19, 1)];
  return { set visible(v) { P.forEach(p => p.me.visible = v) }, follow(cam, fx, fz) { for (const p of P) p.uC.set(cam.x + fx * p.R * .8, cam.z + fz * p.R * .8) } };
}

// The wind itself: a breeze plus gusts that cross the field as fronts. Audio and mane read the same numbers.
export class Wind {
  constructor() { this.g = [U.uG0.value, U.uG1.value]; this.next = 3.5; this.k = 0; this.breeze = .3; this.ref = 0; } // ref: how far along the wind the viewer stands
  blow(strength = .9, width = 9, from = -26) { const g = this.g[this.k++ % 2]; g.set(this.ref + from, width, strength, rnd() * 50); g.v = 8.5 + strength * 3; }
  at(x, z) { const s = x * WD[0] + z * WD[1]; let o = 0; for (const g of this.g) { if (g.z < .001) continue; const d = g.x - s; o += g.z * Math.min(1, Math.max(0, (d + 2.5) / 4)) * Math.exp(-Math.max(d, 0) / g.y); } return o; }
  update(dt, t) { this.breeze = .28 + .16 * Math.sin(t * .23) + .10 * Math.sin(t * .61 + 2);
    for (const g of this.g) if (g.z > 0) { g.x += (g.v || 10) * dt; if (g.x > this.ref + 80) g.z = 0; }
    if (t > this.next) { this.blow(.45 + rnd() * .65, 5 + rnd() * 8); this.next = t + 9 + rnd() * 12; } }
}

