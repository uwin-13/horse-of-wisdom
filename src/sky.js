// The sky: air, Milky Way, drifting nebulae, stars, planets, moon, meteors, and the sights the transformations call up.
// Everything is drawn from viewMatrix and projectionMatrix alone, so it is also right in a mirrored camera.
import { NOISE } from './glsl.js';
import { U, C, rnd, pick } from './shared.js';
const T = THREE, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);

export const POLE = V(.15, .62, -.77).normalize(); // what the stars turn about (stage.js turns uSky about the same line)
const MWN = [.7090, -.7043, .0360], MWC = [-.1909, -.2408, -.9516], v3 = a => `vec3(${a.map(x => x.toFixed(4)).join()})`;

// ---- moods -----------------------------------------------------------------------------------------------------------
// Each row: blue hour with rose afterglow, emerald, violet and gold, deep midnight. Linear light.
const PAL = [
  /* 0 zenith      */ [[.0026, .0052, .0200], [.0012, .0066, .0135], [.0052, .0040, .0210], [.0016, .0029, .0118]],
  /* 1 middle      */ [[.0105, .0265, .0680], [.0034, .0270, .0385], [.0180, .0155, .0560], [.0046, .0105, .0330]],
  /* 2 horizon     */ [[.0320, .0810, .1400], [.0130, .0720, .0790], [.0600, .0470, .1000], [.0140, .0320, .0640]],
  /* 3 glow low    */ [[.4300, .1650, .1050], [.1600, .2750, .1350], [.6200, .3500, .0950], [.0620, .0520, .0760]],
  /* 4 glow high   */ [[.1900, .0850, .1750], [.0300, .1500, .1250], [.2500, .1200, .1100], [.0240, .0280, .0600]],
  /* 5 quiet side  */ [[.0110, .0130, .0520], [.0030, .0250, .0420], [.0165, .0115, .0560], [.0070, .0115, .0420]],
  /* 6 airglow side*/ [[.0080, .0720, .0700], [.0120, .0900, .0520], [.0440, .0360, .0840], [.0060, .0340, .0360]],
  /* 7 galaxy cool */ [[.1150, .1650, .3100], [.0750, .2300, .2400], [.1850, .1450, .3200], [.1300, .1800, .3300]],
  /* 8 galaxy warm */ [[.4600, .3150, .2350], [.3300, .3700, .2050], [.5200, .3300, .1650], [.4600, .3450, .2500]],
  /* 9 nebula a    */ [[.2400, .0600, .1650], [.0200, .2300, .1500], [.2000, .0700, .2400], [.1050, .0700, .2800]],
  /*10 nebula b    */ [[.0220, .1250, .2100], [.0150, .1400, .2300], [.0600, .0900, .2700], [.0200, .1150, .2500]],
  /*11 nebula c    */ [[.2600, .1250, .0600], [.1300, .2000, .0600], [.3000, .1750, .0600], [.1900, .0750, .1300]],
  /*12 cloud       */ [[.0300, .0540, .0980], [.0130, .0560, .0640], [.0560, .0370, .0860], [.0110, .0210, .0420]],
  /*13 moonlight   */ [[.5000, .6000, .7800], [.4200, .6800, .6600], [.6400, .5600, .7400], [.5000, .6100, .8200]],
  /*14 moon face   */ [[1.000, .9550, .8700], [.9300, 1.000, .8800], [1.000, .9000, .7700], [.9700, .9800, 1.000]],
  /*15 cloud, glow */ [[.4600, .1900, .1500], [.1400, .2700, .1700], [.6200, .2700, .1200], [.0500, .0500, .0800]],
];
const GAIN = [[1, 1.05, 1.32], [1.05, 1.1, 1.2], [.95, .95, 1.2], [1.55, 1.5, 1.6]]; // stars, Milky Way, nebula
const GROUND = {
  fog: ['#1c3350', '#123c42', '#2c2a4e', '#101c31'], fogW: ['#5c5068', '#3f6a5c', '#85664f', '#2b304c'],
  moon: ['#b4caf2', '#a9dccd', '#cdbfee', '#a9c2f4'], fill: ['#c3cee4', '#b4d6cf', '#d0c4de', '#b2c0dd'],
  warm: ['#d08a72', '#8fc08a', '#e09a58', '#7c7fae'], hemiSky: ['#8fa2c2', '#7fb0a8', '#a395c0', '#7386ad'], hemiGround: ['#24312f', '#1d332b', '#2d2c33', '#1a2429'],
};
for (const k in GROUND) GROUND[k] = GROUND[k].map(C);
const mix4 = m => { m = ((m % 4) + 4) % 4; const i = Math.floor(m), f = m - i; return [i, (i + 1) % 4, f * f * (3 - 2 * f)] };
// Colours for the ground and the lights that belong to a mood (0..4, 4 is 0 again). Mood 0 gives the colours the stage already uses.
export function moodColors(m, out = {}) { const [a, b, f] = mix4(m); for (const k in GROUND) (out[k] || (out[k] = new T.Color())).copy(GROUND[k][a]).lerp(GROUND[k][b], f); out.fogW.lerp(out.fog, 1.8 * f * (1 - f)); return out }
const WARM = new Set([3, 4, 11, 15]); // afterglow colours sink a little while they turn into each other
let last = NaN;
function setMood(m) { if (m === last) return; last = m; const [a, b, f] = mix4(m), l = (x, y) => x + (y - x) * f; const rich = 1 + 1.5 * f * (1 - f); // halfway between two moods the colours would go grey, so give some back
  PAL.forEach((p, i) => { const c = [0, 1, 2].map(k => l(p[a][k], p[b][k])), g = (c[0] + c[1] + c[2]) / 3 * (WARM.has(i) ? 1 - 2 * f * (1 - f) : 1); U.uPal.value[i].set(...c.map(x => Math.max(x * .4, g + (x - g) * rich))) }); U.uGain.value.set(l(GAIN[a][0], GAIN[b][0]), l(GAIN[a][1], GAIN[b][1]), l(GAIN[a][2], GAIN[b][2]), 1) }

// ---- painted once ----------------------------------------------------------------------------------------------------
// uMW: r light (square root), g warmth, b pink gas, a dust. uNB: r, g soft clouds, b filaments, a dust. uMoonT: the near side of the moon.
const FB = `float sq(float x){return x*x;}float f3(vec3 p){return (.5*vn3(p)+.25*vn3(p*2.03+7.1)+.125*vn3(p*4.1+3.3))*1.143;}
  float f5(vec3 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*vn3(p);p=p*2.07+vec3(7.1,3.7,5.3);a*=.5;}return s*1.032;}
  float rd(vec3 p){float a=.5,s=0.,w=1.;for(int i=0;i<5;i++){float n=1.-abs(2.*vn3(p)-1.);n*=n;s+=a*n*w;w=clamp(n*1.6,0.,1.);p=p*2.05+vec3(4.1,8.3,2.9);a*=.5;}return s;}`;
function paintHeavens(r) {
  const face = (frag, size, type) => { const rt = new T.WebGLCubeRenderTarget(size, { type, minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false }); const s = new T.Scene(), o = new T.Mesh(new T.SphereGeometry(5, 32, 24), new T.ShaderMaterial({ side: T.BackSide, depthTest: false, vertexShader: `varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`, fragmentShader: `varying vec3 vD;${NOISE}${FB}void main(){vec3 r=normalize(vD);${frag}}` })); s.add(o); new T.CubeCamera(.1, 10, rt).update(r, s); o.geometry.dispose(); o.material.dispose(); return rt.texture };
  U.uMW.value = face(`vec3 N=${v3(MWN)},K=${v3(MWC)},J=cross(N,K);
    float b=asin(clamp(dot(r,N),-1.,1.)),l=atan(dot(r,J),dot(r,K));
    if(abs(b)>.80){gl_FragColor=vec4(0.);return;}
    vec3 w=vec3(f3(r*3.1),f3(r*3.1+15.2),f3(r*3.3+31.7))-.5;vec3 w2=vec3(f3(r*9.+4.),f3(r*9.+23.),f3(r*9.+51.))-.5;vec3 q=r+w*.20+w2*.045;
    float bw=b+w.x*.10+w2.x*.03,ll=l*l;
    float bulge=exp(-(ll/.075+bw*bw/.020)),wide=exp(-(ll/.50+bw*bw/.055));
    float arm=.34+.66*exp(-ll/1.3)+.34*exp(-sq(l-1.30)/.09)+.24*exp(-sq(l+1.15)/.09);
    float s=.085+.050*exp(-ll/.4),band=exp(-bw*bw/(2.*s*s));
    float cl=f5(q*5.6+3.),fine=f5(q*19.+9.);
    float patches=pow(clamp((cl-.22)*1.75,0.,1.),1.9)*(.35+1.30*fine*fine*1.7);
    float L=arm*(band*(.10+1.15*patches)+.085*exp(-bw*bw/.085))+wide*(.16+.62*patches)+.55*bulge*(.55+.75*patches);
    // the Great Rift and the feathers of dust that hang off it
    float mid=b+.030*sin(l*2.6+.6)+w.y*.15+w2.y*.055+.010,rift=exp(-mid*mid/.0016)*smoothstep(2.3,.8,abs(l-.45));
    float rg=rd(q*4.2+vec3(2.,9.,4.)),rf=rd(q*12.+21.),df=f5(q*8.+31.);
    float dust=rift*(.30+1.05*df)+smoothstep(.34,.80,rg)*band*(.25+.95*df)+smoothstep(.40,.80,rf)*band*.30;
    dust=1.-exp(-dust*1.55);dust*=smoothstep(.36,.10,abs(b));
    L*=1.-.93*dust;L+=band*.045*arm*dust;
    // dust of unresolved stars
    vec3 g=r*235.,gi=floor(g);float gh=h31(gi+.5);vec3 gp=fract(g)-.5-(vec3(h31(gi+9.1),h31(gi+17.7),h31(gi+33.3))-.5)*.5;
    float gr=smoothstep(.34,.0,length(gp))*step(.52,gh)*(gh-.40)*1.5;L+=gr*(.16+2.3*L)*(band+.16)*(1.-.75*dust)*arm;
    // pink gas: small clouds strung along the plane
    float hg=0.;for(int i=0;i<11;i++){float fi=float(i),a=-1.9+4.1*h21(vec2(fi,2.3)),c=(h21(vec2(fi,7.9))-.5)*.16;float z=.016+.030*h21(vec2(fi,4.4));vec2 d=vec2(l-a,b-c)+w.yz*.035;hg+=exp(-dot(d,d)/(z*z))*(.4+.6*h21(vec2(fi,5.5)));}
    hg*=smoothstep(.30,.72,rf+.25*fine)*(1.-.5*dust);
    float warm=clamp(.80*exp(-(ll/.42+bw*bw/.040))+.55*dust*band*exp(-ll/1.2)+.30*(cl-.5),0.,1.);
    float dz=(h21(gl_FragCoord.xy*.7)-.5)/255.;
    gl_FragColor=vec4(sqrt(max(L,0.)*.5),warm,clamp(hg,0.,1.),dust)+dz;`, 1024, T.UnsignedByteType);
  U.uNB.value = face(`vec3 p=r*1.9;vec3 w=vec3(f3(p+1.3),f3(p+17.1),f3(p+31.9))-.5;vec3 q=p+w*1.25;
    float a=f5(q*1.15+2.),b=f5(q*1.55+40.);float f=rd(q*1.5+w.zxy*1.2+11.);float d=f5(q*2.7+80.);
    gl_FragColor=vec4(a,b,f,d);`, 640, T.HalfFloatType);
  // the moon
  const rt = new T.WebGLRenderTarget(768, 768, { depthBuffer: false, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter }), s = new T.Scene(), mm = new T.ShaderMaterial({ depthTest: false, depthWrite: false, vertexShader: `varying vec2 v;void main(){v=position.xy;gl_Position=vec4(position.xy,0.,1.);}`, fragmentShader: `varying vec2 v;${NOISE}${FB}
    float sea(vec2 p,vec2 c,float r){return smoothstep(r*1.22,r*.62,length(p-c));}
    void main(){vec2 p=v*1.02;float l=length(p);vec3 s=vec3(p,sqrt(max(0.,1.-l*l)));
      vec3 wb=s*4.2;vec2 w=vec2(f3(wb),f3(wb+9.3))-.5;vec2 q=p+w*.15+(vec2(f3(s*13.),f3(s*13.+5.))-.5)*.07;
      float m=sea(q,vec2(-.25,.50),.31)+sea(q,vec2(.27,.45),.19)+sea(q,vec2(.46,.14),.23)+sea(q*vec2(1.5,1.),vec2(1.20,.28),.13)+sea(q*vec2(1.2,1.),vec2(.86,-.10),.16)+sea(q,vec2(.53,-.28),.10)
        +sea(q,vec2(-.62,.24),.33)+sea(q,vec2(-.72,-.06),.22)+sea(q,vec2(-.56,-.42),.12)+sea(q,vec2(-.27,-.34),.20)+sea(q,vec2(-.40,-.14),.17)+sea(q,vec2(.05,.22),.09)+.8*sea(q*vec2(.45,1.),vec2(-.02,.80),.07);
      m=clamp(m,0.,1.)*(.80+.40*f5(s*6.+3.));
      float hi=.74+.46*(f5(s*8.)-.5)+.34*(f5(s*24.)-.5)+.22*(rd(s*13.)-.35);float b=mix(hi,.42+.22*(f5(s*7.+20.)-.5)+.12*(f5(s*30.)-.5),clamp(m,0.,1.));
      for(int i=0;i<110;i++){float fi=float(i);vec2 c=vec2(h21(vec2(fi,3.1)),h21(vec2(fi,9.7)))*2.-1.;float cl=dot(c,c);if(cl>.92)continue;float z=sqrt(1.-cl),R=.007+.042*pow(h21(vec2(fi,5.3)),4.);
        vec2 d=p-c,n=c/sqrt(cl+1e-4);float al=dot(d,n)/max(z,.25);d+=n*(al-dot(d,n));float k=length(d)/R;if(k>2.6)continue;b+=(.075*exp(-sq((k-1.)*2.4))*(.4+vn(d/R*2.+fi))-.07*smoothstep(1.,.3,k))*(.4+.6*h21(vec2(fi,1.7)));}
      vec3 ray=vec3(0.);for(int i=0;i<4;i++){vec2 c=i==0?vec2(-.13,-.67):i==1?vec2(-.33,.17):i==2?vec2(-.60,.13):vec2(-.66,.40);float R=i==0?.034:i==1?.030:.017,g=i==0?1.:i==1?.55:.45;vec2 d=p-c;float k=length(d);vec2 u=d/max(k,1e-3);
        d+=w*.05*k;u=d/max(length(d),1e-3);float st=smoothstep(.35,.95,vn(u*3.1+fi(i))*.65+vn(u*8.+fi(i))*.45)*(.35+1.1*f3(s*11.+5.));b+=g*(.34*st*exp(-k/(R*8.))+.34*exp(-k*k/(R*R*3.)))*smoothstep(R*.6,R*1.3,k)*.85;b-=g*.12*smoothstep(R,R*.5,k);}
      b*=.72+.28*pow(s.z,.5);gl_FragColor=vec4(vec3(clamp(b,0.,1.)),1.);}`.replace('float sea(', 'float fi(int i){return float(i)*7.3;}float sea(') });
  s.add(new T.Mesh(new T.PlaneGeometry(2, 2), mm)); const old = r.getRenderTarget(); r.setRenderTarget(rt); r.render(s, new T.Camera()); r.setRenderTarget(old); mm.dispose(); U.uMoonT.value = rt.texture;
}

// ---- shared shader pieces --------------------------------------------------------------------------------------------
// Thin high cloud, pushed by the same wind as the grass. 7 noise lookups. Stars and planets ask it too, so cloud passes in front of them.
const CLOUD = `uniform vec4 uAirV;float cirrus(vec3 d){if(d.y<.015)return 0.;vec2 p=d.xz/(d.y+.19);p=vec2(dot(p,vec2(.944,-.33)),dot(p,vec2(.33,.944)));p.x-=uT*.011;
  p+=(vec2(vn(p*.62+3.1),vn(p*.62+vec2(9.7,1.3)))-.5)*2.3;vec2 q=p*vec2(.55,1.35);float k=0.,a=.5;for(int i=0;i<5;i++){k+=a*vn(q);q=mat2(1.85,.42,-.42,2.25)*q+3.7;a*=.52;}
  return smoothstep(.72-.30*uAirV.x,1.06-.30*uAirV.x,k)*smoothstep(.015,.17,d.y);}`;
const MOONR = `float sq(float x){return x*x;}float mR(){return mix(uMoonR,max(uMoonR,.09),smoothstep(0.,.62,uEclipse));}`;
const GIANT = `uniform float uGiant;uniform vec4 uGC;`; // x y z where its centre is, w its radius
const GLOW = 'vec2(.5478,-.8366)';

export function sky(scene, renderer) {
  paintHeavens(renderer); setMood(U.uMood.value);
  const m = new T.ShaderMaterial({
    side: T.DoubleSide, depthWrite: false, depthTest: false,
    uniforms: pick('uDis', 'uT', 'uMoonDir', 'uMoonR', 'uMoonI', 'uSky', 'uNeb', 'uAur', 'uSpace', 'uMW', 'uNB', 'uMoonT', 'uPal', 'uGain', 'uTrail', 'uAirV', 'uN1', 'uN2', 'uN3', 'uEclipse', 'uGiant', 'uGC', 'uMoonQ'),
    vertexShader: `varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position=p.xyww;}`,
    fragmentShader: `varying vec3 vD;uniform samplerCube uMW,uNB;uniform sampler2D uMoonT;uniform vec4 uDis;uniform float uT,uMoonR,uMoonI,uNeb,uAur,uSpace,uEclipse,uTrail,uMoonQ;uniform vec3 uMoonDir,uPal[16];uniform vec4 uGain;uniform mat3 uSky,uN1,uN2,uN3;
    ${NOISE}${CLOUD}${MOONR}${GIANT}
    // light of the air itself. Every heading has its own: afterglow, moon side, airglow side, quiet side.
    vec3 airlight(vec3 d,float h){
      float gl=max(dot(d.xz,${GLOW}),0.),qt=max(dot(d.xz,vec2(-.82,.57)),0.),ag=max(dot(d.xz,vec2(.62,.78)),0.),mn=max(dot(d.xz,normalize(uMoonDir.xz)),0.);
      vec3 c=mix(uPal[1],uPal[0],smoothstep(0.,.72,h));
      c=mix(c,uPal[2],exp(-h*7.2)*.92);
      c=mix(c,uPal[5]*(.35+.75*exp(-h*3.)),qt*qt*.80);
      c+=uPal[6]*(exp(-h*8.)*.72+.34*exp(-sq((h-.20-.03*sin(d.x*5.+1.))*9.)))*ag*ag*.62;
      c+=uPal[3]*exp(-h*15.)*pow(gl,2.4)*.47+uPal[4]*exp(-h*4.6)*pow(gl,2.6)*.30;
      c+=uPal[13]*uMoonI*exp(-h*2.6)*pow(mn,6.)*.020;
      return c;}
    // Three layers of one painting slide over each other, bend each other and dissolve into each other.
    vec3 nebula(vec3 r,out float veil,out float wisp){
      vec4 a=textureLod(uNB,uN1*r,0.);vec3 w=(a.xyz-vec3(.5,.5,.3))*.20;vec4 b=textureLod(uNB,uN2*r+w,0.),c=textureLod(uNB,uN3*r-w.yzx,0.);
      float d1=mix(a.r,b.g,uAirV.z),d2=mix(b.r,c.g,uAirV.w),d3=mix(c.r,a.g,uAirV.z);
      float fil=b.b*.6+c.b*.6;wisp=smoothstep(.40,.66,d2*.6+fil*.42);veil=smoothstep(.46,.74,mix(b.a,c.a,uAirV.w));
      // each side of the heavens leans to its own colour
      float wa=smoothstep(-.35,.85,dot(r,vec3(-.62,.55,.56))),wb=smoothstep(-.35,.85,dot(r,vec3(.80,-.25,.54))),wc=smoothstep(-.1,.9,dot(r,vec3(.10,.80,-.59)));
      float e1=smoothstep(.44,.80,d1),e2=smoothstep(.43,.80,d2),e3=smoothstep(.47,.82,d3);
      vec3 s=uPal[9]*e1*(.35+1.5*fil)*(.25+wa)+uPal[10]*e2*(.40+1.2*fil)*(.35+wb)+uPal[11]*e3*e3*(.3+1.7*fil)*(.15+wc);
      s+=(uPal[9]+uPal[10])*.5*smoothstep(.34,.62,fil)*max(e1,e2)*.55;
      return s*(1.-.72*veil);}
    vec3 galaxy(vec3 r,out float dust){vec4 m=textureLod(uMW,r,0.);dust=m.a;float L=m.r*m.r*2.;return L*mix(uPal[7],uPal[8],m.g)*(1.-.35*m.a*m.g)+uPal[9]*m.b*.55;}
    // Curtains, each a wavering wall once round the horizon. A ray meets a wall once, so no marching and no grain.
    vec3 aurora(vec3 d){vec3 c=vec3(0.);float H=length(d.xz)+1e-4,th=atan(d.x,-d.z),ty=d.y/H;vec2 u=d.xz/H;
      for(int i=0;i<5;i++){float f=float(i),t=uT*(.05+.011*f)+f*2.1;
        float a1=th*2.+t*.8+f*1.7,a2=th*3.-t*1.1+f*4.1,a3=th*7.+t*1.7+f*2.6,a4=th*13.-t*2.3+f;
        float lo=vn(u*1.6+vec2(f*3.1,t*.35)),D=(1.+.42*sin(a1)+.28*sin(a2)+.11*sin(a3)+.045*sin(a4))*(.75+.62*f)+.55*lo;
        float dD=(.84*cos(a1)+.84*cos(a2)+.77*cos(a3)+.585*cos(a4))*(.75+.62*f);
        float y=ty*D;                                   // height where the ray meets this wall
        float fold=sqrt(1.+min(dD*dD/(D*D),7.));       // seen edge on, a fold is brighter
        vec2 rq=u*(9.+3.*f)*(.65+.35*D);float ray=vn(rq+vec2(t*1.4,f*7.))*.50+vn(rq*2.6+vec2(-t*2.2,f*3.))*.30+vn(rq*6.9+vec2(t*3.,f))*.20;ray=smoothstep(.12,.95,ray);
        float foot=.40+.13*vn(u*5.+vec2(t,f))+.07*vn(u*19.+vec2(f,-t*1.5))-.07*ray,x=y-foot,tall=.24+.70*ray*ray+.26*lo;
        float body=smoothstep(-.015,.085+.02*f,x)*exp(-max(x,0.)/tall)*(.36+.74*ray);
        float on=smoothstep(.30,.72,vn(u*1.15+vec2(t*.5+f*5.3,f*2.2)));
        float q=clamp(x/(tall*2.4),0.,1.);
        vec3 k=mix(vec3(.10,.82,.46),vec3(.10,.46,.72),smoothstep(.05,.45,q));k=mix(k,vec3(.50,.17,.62),smoothstep(.28,.85,q));
        k+=vec3(.70,.16,.36)*exp(-max(x,0.)*26.)*.55;
        c+=k*body*fold*on*(.34-.035*f);}
      return c*smoothstep(.02,.22,d.y)*.50;}
    ${RINGS}
    vec4 giant(vec3 d,float px){ // colour, and how much sky it hides
      vec3 G=uGC.xyz;float sr=sin(uGC.w),cg=dot(d,G);if(cg<.1)return vec4(0.);
      float sd=sign(dot(cross(G,vec3(0,1,0)),vec3(.5478,0.,-.8366))+.001);vec3 X=normalize(cross(G,vec3(0,1,0))),Y=cross(X,G);
      vec3 L=normalize(X*sd*.86+Y*.34-G*.30),A=normalize(X*-.21*sd+Y*.92-G*.27);
      vec4 o=vec4(0.);float b=cg,disc=b*b-1.+sr*sr,aa=2.4*b*sqrt(max(1.-b*b,0.))*px+1e-5;float tS=1e9;
      float body=smoothstep(-aa,aa,disc);
      if(body>0.){float t=b-sqrt(max(disc,0.));tS=t;vec3 p=d*t-G,n=p/sr;float la=dot(n,A),lo=atan(dot(n,cross(A,vec3(.3,.1,.95))),dot(n,vec3(.95,0.,.1)));
        vec3 sp=n*2.6;float tb=f3l(vec3(sp.x*1.5,la*9.,sp.z*1.5)+vec3(uT*.012,0.,0.));float lt=la+(tb-.5)*.075+(f3l(vec3(sp.x*5.,la*26.,sp.z*5.))-.5)*.022;
        float bd=vn(vec2(lt*8.5,1.7))*.55+vn(vec2(lt*21.,6.3))*.30+vn(vec2(lt*55.,2.9))*.15;
        vec3 k=mix(mix(vec3(.16,.23,.36),uPal[7]*1.15,.5),mix(vec3(.62,.50,.42),uPal[8]*1.2,.35),smoothstep(.26,.74,bd));k=mix(k,vec3(.56,.34,.30),smoothstep(.55,.85,vn(vec2(lt*13.,12.)))*.40);k=mix(k,vec3(.10,.21,.33),smoothstep(.50,1.,abs(la))*.7);vec2 sv=vec2(sin((lo+1.62)*.5)*1.7,(la-.17)*5.0);float so=dot(sv,sv);k=mix(k,vec3(.62,.50,.44)*(.72+.5*vn(vec2(sqrt(so)*34.-atan(sv.y,sv.x)*1.6,3.))),smoothstep(.060,.010,so)*.50);
        float nl=dot(n,L),lit=pow(smoothstep(-.20,1.,nl),1.25);
        // the shadow the rings lay across it
        float q=dot(n,A),dn=dot(L,A);if(q*dn<0.){vec3 hp=n-L*(q/dn);float rr=length(hp);lit*=1.-.72*ringA(rr);}
        float rim=pow(max(1.-max(dot(n,-d),0.),0.),3.);
        o=vec4(k*lit*1.02+vec3(.16,.26,.42)*rim*(.10+.9*lit)*.55,1.)*body;}
      float dn=dot(d,A);if(abs(dn)>1e-4){float t=dot(G,A)/dn;if(t>0.){vec3 p=(d*t-G)/sr;float rr=length(p);if(rr>1.2&&rr<2.45){float al=ringA(rr);
        float pl=dot(p,L);float sh=smoothstep(.90,1.22,length(p-L*pl));if(pl>0.)sh=1.;
        vec3 k=mix(vec3(.30,.33,.40),vec3(.52,.45,.40),vn(vec2(rr*9.,3.)))*(.10+.90*sh)*(.78+.5*vn(vec2(rr*70.,8.)));
        if(t<tS||body<.5)o=mix(o,vec4(k,1.),al*(t<tS?1.:1.-body));}}}
      // three small moons
      for(int i=0;i<3;i++){float f=float(i),a=uT*(.014-.004*f)+f*2.4+.6,R=2.75+.62*f;vec3 u=normalize(cross(A,X)),w=cross(A,u);vec3 c=normalize(G+sr*R*(u*cos(a)+w*sin(a))*vec3(1.));float mr=.0115-.0028*f,k=acos(clamp(dot(d,c),-1.,1.))/mr;
        if(k<1.2&&o.a<.5){vec3 px=normalize(cross(c,vec3(0,1,0))),py=cross(px,c);vec2 q=vec2(dot(d-c,px),dot(d-c,py))/mr;vec3 n=px*q.x+py*q.y-c*sqrt(max(0.,1.-dot(q,q)));float li=smoothstep(-.1,.9,dot(n,L));float cv=smoothstep(1.08,.92,k)*smoothstep(.05,.45,uGiant);o=mix(o,vec4(mix(vec3(.50,.46,.42),vec3(.40,.50,.58),f*.5)*li*(.75+.4*vn(q*3.+f*9.)),1.),cv);}}
      return o;}
    vec3 corona(vec2 m,float ml,float R,float k){ // streamers of a hidden sun, very fine
      vec2 u=m/max(ml,1e-3);float x=max(ml-1.,0.),t=uT*.045;
      // streamers bend away from the poles and wander a little as they go out
      float an=atan(u.y,u.x)-.42,wv=(vn(u*2.3+vec2(x*.5-t,3.))-.5)*.50*min(x,1.6)-sin(2.*an)*.13*min(x,2.2);u=mat2(cos(wv),sin(wv),-sin(wv),cos(wv))*u;an=atan(u.y,u.x)-.42;
      float eq=.5+.5*cos(2.*an);
      float a=vn3(vec3(u*1.7+4.,x*.30-t)),b=vn3(vec3(u*4.6,x*.45-t*1.5+9.)),c=vn3(vec3(u*13.,x*.40-t*2.+4.)),e=vn3(vec3(u*31.,x*.30+2.));
      float big=smoothstep(.36,.72,a*.62+b*.38),fine=smoothstep(.15,.95,.48*b+.32*c+.20*e);
      float len=.20+1.30*eq*big+.28*b;
      float s=exp(-x/len)*(.10+.62*big)*(.30+.95*fine)*.42+exp(-x*7.)*(.50+.25*fine)+.012/(x*x+.4)*(.4+fine);
      vec3 q=mix(vec3(.90,.93,1.),vec3(.46,.62,1.),smoothstep(0.,1.6,x));
      return q*s*k*.86+vec3(1.,.22,.30)*exp(-x*46.)*smoothstep(.58,.84,b*.6+c*.5)*1.1*k;}
    void main(){vec3 d=normalize(vD);float e=d.y,h=max(e,0.),pxa=length(fwidth(d))*.7; // angle of one pixel, taken here, outside every branch
      if(e<-.10&&uSpace<.001&&uDis.z<.01){gl_FragColor=vec4(airlight(vec3(d.x,0.,d.z),0.)*1.2475*exp(e*2.),1.);return;} // below the horizon: the haze over the cloud sea, not a dark wall
      vec3 r=uSky*d;float ec=uEclipse,sp=uDis.z>.01?max(uSpace,smoothstep(.015,-.05,e)):uSpace,dust=0.,veil=0.,wisp=0.;
      vec3 c=airlight(d,h);if(h<.28)c=mix(c,airlight(vec3(d.x,0.,d.z),0.)*1.45,(exp(-h*16.)-.0113)*.557*(1.-uSpace)); // a pale line of haze over the cloud sea (no dark band between the cloud and the glow)
      if(ec>.001){c*=mix(1.,.30,ec);c=mix(c,vec3(dot(c,vec3(.3)))*vec3(.55,.80,1.35),ec*.55);c+=(vec3(.46,.185,.060)*exp(-h*17.)+vec3(.105,.052,.074)*exp(-h*6.))*ec*.60;}
      c*=1.-sp;c*=exp(min(e,0.)*mix(2.,11.,sp));
      float T=mix(smoothstep(-.02,.40,e)*(1.-.25*exp(-h*4.)),1.,sp);
      vec3 gx=galaxy(r,dust)*uGain.y,nb=nebula(r,veil,wisp)*uGain.z;
      vec3 far=gx*(.52+.30*ec)*(1.-.35*veil*(1.-sp))+nb*(.150+.03*ec)*(1.-.45*dust);
      {float ag=max(dot(d.xz,vec2(.62,.78)),0.);far+=(uPal[6]*.55+uPal[10]*.12)*wisp*ag*ag*exp(-h*1.9)*(1.-ec)*(1.-.5*dust);} // airglow gathers in wisps
      if(sp>.001){vec3 s=uPal[0]*.35+gx*(.95-.35*uNeb)*(1.-.40*veil*uNeb)+nb*uNeb*(.42+.60*f3l(r*7.)+.50*f3l(r*23.+3.))*(1.-.45*dust)+(uPal[9]*.10+uPal[10]*.16)*uNeb*.35;s=s/(1.+dot(s,vec3(.5,.6,.3))*1.7);s=mix(s,vec3(dot(s,vec3(.3,.5,.2))),.22)*vec3(.94,1.,1.);far=mix(far,s,sp);}
      vec4 g=vec4(0.);if(uGiant>.001){g=giant(d,pxa);far*=1.-g.a;}
      c+=far*T*(1.-.55*uTrail*(1.-sp));
      if(uGiant>.001)c=(c+g.rgb*(1.-exp(-(h+.015)*5.2)))*(1.-.35*g.a*(1.-sp));
      if(uAur>.001&&e>0.)c+=aurora(d)*uAur;
      // moon
      float md=dot(d,uMoonDir),ang=acos(clamp(md,-1.,1.)),R=mR();
      float ha=.030/(ang*ang*34.+.10)*.20+exp(-ang*5.)*.045;
      c+=uPal[13]*uMoonI*ha*(1.-.6*sp)*(1.-.93*ec)*(1.-g.a)*(1.-.4*uMoonQ); // behind a quote the moon is softened, not blacked out: halo to ~80% (round 4)
      if(uAirV.y>.002&&ang<.62){float x=(ang-.384)/.030;c+=mix(vec3(.60,.42,.36),vec3(.40,.52,.72),smoothstep(-.6,1.2,x))*exp(-x*x*(x<0.?3.2:.42))*uAirV.y*.019*smoothstep(0.,.2,e)*uMoonI*(1.-ec)*(1.-sp);}
      vec3 mx=normalize(cross(uMoonDir,vec3(0,1,0))),my=cross(mx,uMoonDir);vec2 m=vec2(dot(d,mx),dot(d,my))/sin(R);float ml=length(m);
      if(md>0.&&ml<11.&&(ml<1.+2.*pxa/R+.55*uMoonQ||ec>.001)){
        float hid=0.,bead=0.;vec2 bd=vec2(.7071,.7071);
        if(ec>.001){float s=smoothstep(.10,.94,ec);vec2 o=-bd*mix(2.25,.018,s);float dk=length(m-o)/1.018;float aw=pxa/R+.004;hid=smoothstep(1.+aw,1.-aw,dk);
          float tot=smoothstep(.80,1.,ec);if(ml<11.)c+=corona(m,ml,R,tot)*(1.-g.a)*smoothstep(11.,6.,ml);
          bead=smoothstep(.72,.97,ec);}
        float qw=pxa/R*.8+.5*uMoonQ,cv=smoothstep(1.+qw,1.-qw,ml);
        if(cv>0.){float b=textureLod(uMoonT,m*.5/1.02+.5,max(0.,log2(376.*pxa/R))).r;float bg=smoothstep(.04,.10,R)*(1.-smoothstep(0.,.3,ec));b=pow(b,mix(1.45,1.6,bg));b=mix(b,.8,.8*uMoonQ); /* round 4: behind a quote the maria fade out, so the moon stays a soft luminous disc, never a grey stain */
          vec3 k=mix(uPal[14]*.98,vec3(1.,.86,.66)*.74,bg)*b;k=mix(k,vec3(.0035,.0045,.0080)+b*vec3(.002,.0028,.0045),hid);k*=1.-uMoonQ*(.9-.22*exp(-ml*ml*3.)); /* round 5: behind a quote the moon is veiled as if by thin cloud: a soft-edged glow, brightest at its heart, dim enough that no letter over it loses its light */c=mix(c,k,cv*(1.-g.a));}
        if(bead>0.){vec2 q=m-bd*1.0;float k=dot(q,q);float rim=exp(-abs(ml-1.)*70.)*pow(max(dot(m/max(ml,1e-3),bd),0.),26.);
          c+=(vec3(1.,.95,.88)*(exp(-k*260.)*3.2+exp(-k*26.)*.36+.010/(k+.05)*exp(-k*1.6))+vec3(1.,.93,.85)*rim*1.4)*bead*(1.-g.a);}
      }
      // cloud
      if(e>.015&&sp<.99){float k=cirrus(d)*smoothstep(.015,.13,e)*(1.-sp)*(1.-.7*smoothstep(.03,.2,uMoonR-.034))*(1.-.65*ec);float gl=max(dot(d.xz,${GLOW}),0.);
        vec3 cc=uPal[12]*(.75+.35*exp(-h*4.))+uPal[13]*uMoonI*(exp(-ang*3.2)*.30+exp(-ang*11.)*.28)*(1.-.9*ec)*(1.-.5*uMoonQ)+uPal[15]*pow(gl,3.)*exp(-h*4.5)*.62;c=mix(c,cc,k*.58);}
      gl_FragColor=vec4(max(c,0.),1.);}`,
  });
  const o = new T.Mesh(new T.SphereGeometry(1, 48, 32), m); o.frustumCulled = false; o.renderOrder = -10; scene.add(o);
  const q = new T.Matrix4(), ax1 = V(.3, .9, .2).normalize(), ax2 = V(-.8, .2, .5).normalize(), ax3 = V(.2, -.5, .9).normalize();
  let was = NaN; const G = U.uGiantDir.value;
  o.onBeforeRender = () => { // once a frame, before anything that needs it (it is the first thing drawn)
    setMood(U.uMood.value); const t = U.uT.value, g = U.uGiant.value;
    if (g > 0) { const k = g * g * (3 - 2 * g), hi = Math.asin(G.y), lo = -U.uGC.value.w * 1.25, e = lo + (hi - lo) * k, f = Math.cos(e) / Math.max(1e-3, Math.hypot(G.x, G.z)); U.uGC.value.set(G.x * f, Math.sin(e), G.z * f, U.uGC.value.w) }
    if (t === was) return; was = t; const s = Math.sin, p = t + 40;
    U.uN1.value.setFromMatrix4(q.makeRotationAxis(ax1, p * .0021)); U.uN2.value.setFromMatrix4(q.makeRotationAxis(ax2, 1.3 - p * .0026)); U.uN3.value.setFromMatrix4(q.makeRotationAxis(ax3, 4 + p * .0030));
    U.uAirV.value.set(.5 + .22 * s(t * .011 + .4) + .12 * s(t * .027), Math.max(0, s(t * .019 + .5)) ** 2, .5 + .5 * s(t * .043), .5 + .5 * s(t * .031 + 2));
    planetPaths(t);
  };
  return o;
}
const RINGS = `float f3l(vec3 p){return (.5*vn3(p)+.25*vn3(p*2.03+7.1)+.125*vn3(p*4.1+3.3))*1.143;}
  float ringA(float r){if(r<1.2||r>2.45)return 0.;float a=.30+.75*vn(vec2(r*13.,1.3))*(.55+.6*vn(vec2(r*47.,4.4)))+.22*(vn(vec2(r*130.,9.1))-.5);
   a*=smoothstep(1.24,1.50,r)*.75+.25*smoothstep(1.22,1.28,r);a*=1.-.90*smoothstep(1.94,1.965,r)*smoothstep(2.05,2.02,r);a*=1.-.7*smoothstep(2.225,2.235,r)*smoothstep(2.262,2.252,r);return clamp(a*smoothstep(2.40,2.33,r),0.,.95);}`;

// ---- stars -----------------------------------------------------------------------------------------------------------
const VEIL = `uniform vec4 uPl[4],uDis;uniform float uT,uMoonR,uEclipse,uSpace;uniform vec3 uMoonDir;uniform vec4 uGain;${NOISE}${CLOUD}${MOONR}${GIANT}
  float veil(vec3 d){ // what stands between us and a star
    float sp=uDis.z>.01?max(uSpace,smoothstep(.015,-.05,d.y)):uSpace,e=mix(smoothstep(-.005,.26,d.y),1.,sp),R=mR();
    e*=smoothstep(R*1.02,R*1.10+.10*(1.-uSpace)*(1.-uEclipse),acos(clamp(dot(d,uMoonDir),-1.,1.)));
    for(int i=0;i<4;i++)e*=step(uPl[i].w*1.05,distance(d,uPl[i].xyz));
    if(uGiant>.001){float k=distance(d,uGC.xyz)/uGC.w;e*=smoothstep(.985,1.01,k)*mix(.45,1.,smoothstep(2.2,2.5,k));}
    if(uSpace<.99)e*=1.-.80*cirrus(d)*(1.-uSpace);
    return e;}`;
const starTint = `vec3 tint(float t){return t<.16?mix(vec3(1.,.62,.36),vec3(1.,.80,.58),t/.16):t<.5?mix(vec3(1.,.88,.74),vec3(1.,.97,.93),(t-.16)/.34):mix(vec3(.90,.95,1.),vec3(.56,.73,1.),(t-.5)/.5);}`;
export function stars(scene) {
  const N = 21000, p = new Float32Array(N * 3), a = new Float32Array(N * 4), list = [];
  const n = V(...MWN), c = V(...MWC), j = n.clone().cross(c), v = V();
  for (let i = 0; i < N; i++) {
    if (i % 20 < 11) { // the band: thickest toward the heart of the galaxy
      const l = rnd() < .42 ? (rnd() + rnd() + rnd() - 1.5) * .9 : rnd() * 6.2832, b = (rnd() + rnd() + rnd() - 1.5) * .30; v.copy(c).multiplyScalar(Math.cos(l)).addScaledVector(j, Math.sin(l)).multiplyScalar(Math.cos(b)).addScaledVector(n, Math.sin(b));
    } else { const z = rnd() * 2 - 1, w = rnd() * 6.2832, s = Math.sqrt(1 - z * z); v.set(s * Math.cos(w), z, s * Math.sin(w)) }
    const band = i % 20 < 11, f = Math.min(9, (band ? .062 : .085) * Math.pow(rnd() + 1e-6, -1 / 1.32)); // real skies thin out like this
    list.push([f, v.x, v.y, v.z, rnd() * 99, rnd()]);
  }
  list.sort((x, y) => y[0] - x[0]); list.forEach((s, i) => { p.set([s[1], s[2], s[3]], i * 3); a.set([s[0], s[4], s[5], i], i * 4) });
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('a', new T.BufferAttribute(a, 4));
  const un = pick('uDis', 'uT', 'uSky', 'uMoonDir', 'uMoonR', 'uSpace', 'uPx', 'uMW', 'uPl', 'uGain', 'uEclipse', 'uGiant', 'uGC', 'uAirV', 'uTrail');
  const m = new T.ShaderMaterial({
    transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: un,
    vertexShader: `attribute vec4 a;uniform mat3 uSky;uniform float uPx;uniform samplerCube uMW;varying vec4 vC;varying vec3 vS;${VEIL}${starTint}
    void main(){vec3 d=position*uSky;gl_Position=(projectionMatrix*vec4(mat3(viewMatrix)*d,1.)).xyww;gl_Position.z*=.99999;
      float f=a.x*uGain.x*(1.+.25*uSpace+.5*uEclipse);vec4 mw=textureLod(uMW,position,0.);f*=mix(1.,.30,mw.a*step(a.x,.8));
      float low=1.-smoothstep(.1,.7,d.y);float tw=1.+(.10+.22*low)*(1.-uSpace)*(sin(uT*(1.3+fract(a.y)*2.6)+a.y)*.6+sin(uT*(3.1+fract(a.y*7.)*2.)+a.y*3.)*.4);
      float big=sqrt(max(f-.55,0.)),s=1.95+.50*big;float S=s*uPx,sg=max(S,2.);
      float hal=smoothstep(1.6,5.,f);S=mix(sg,max(sg*6.,16.*uPx),step(1.6,f));
      vec3 c=tint(a.z);c=mix(c,vec3(dot(c,vec3(.33))),.25);c=mix(c,c*vec3(1.,.82,.62),low*low*.5*(1.-uSpace));
      vC=vec4(c,min(f,1.35)*tw*veil(d)*min(1.,(s*uPx)*(s*uPx)/(sg*sg)));vS=vec3(S,sg,hal);gl_PointSize=S;
      if(vC.a<.004)gl_Position=vec4(2.,2.,2.,1.);}`,
    fragmentShader: `varying vec4 vC;varying vec3 vS;void main(){vec2 p=(gl_PointCoord-.5)*vS.x;float r=length(p)/vS.y,R=length(p)/(vS.x*.5);float g=exp(-r*r*6.5);
      vec3 c=mix(vC.rgb,vec3(1.),.45*g)*g*1.25;
      if(vS.z>0.){float f=smoothstep(1.,.0,R);c+=vC.rgb*vS.z*(.060*f*f*f+.22*f*f*f*(exp(-abs(p.x)/(vS.y*.11))+exp(-abs(p.y)/(vS.y*.11)))*.5);}
      gl_FragColor=vec4(c*vC.a,1.);}`,
  });
  const o = new T.Points(g, m); o.frustumCulled = false; o.renderOrder = -9; scene.add(o);
  // long exposure: the brighter stars draw arcs about the pole
  const K = 2600, seg = 22, tg = new T.InstancedBufferGeometry(), tp = [], ti = []; for (let i = 0; i <= seg; i++) { tp.push(i / seg, -1, 0, i / seg, 1, 0); if (i < seg) { const k = i * 2; ti.push(k, k + 1, k + 2, k + 1, k + 3, k + 2) } }
  tg.setAttribute('position', new T.Float32BufferAttribute(tp, 3)); tg.setIndex(ti); tg.setAttribute('s', new T.InstancedBufferAttribute(p.slice(0, K * 3), 3)); tg.setAttribute('a', new T.InstancedBufferAttribute(a.slice(0, K * 4), 4)); tg.instanceCount = 0;
  const tm = new T.ShaderMaterial({
    transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: un,
    vertexShader: `attribute vec3 s;attribute vec4 a;uniform mat3 uSky;uniform float uTrail,uPx;varying vec4 vC;varying float vX;${VEIL}${starTint}
    void main(){float x=position.x,w=x*uTrail*(.62+.22*fract(a.y*3.7));vec3 k=${v3(POLE.toArray())};vec3 r=s*cos(w)+cross(k,s)*sin(w)+k*dot(k,s)*(1.-cos(w));
      vec3 d=r*uSky,q=cross(k,d);float ql=length(q);vec3 n=normalize(cross(d,q/max(ql,1e-3)));float f=min(a.x*uGain.x,3.);
      float wd=.00050+.00030*sqrt(f),px=2.2/(projectionMatrix[1][1]*uPx*900.),wk=max(wd,px);d=normalize(d+n*position.y*wk);
      gl_Position=(projectionMatrix*vec4(mat3(viewMatrix)*d,1.)).xyww;gl_Position.z*=.99999;vX=position.y;
      vec3 c=tint(a.z);float m=dot(c,vec3(.33));c=max(mix(vec3(m),c,1.25),0.);float e=veil(d);
      vC=vec4(c,min(f*f*.8+f*.35,1.25)*min(1.,wd/px*1.5)*e*smoothstep(0.,.18,uTrail)*pow(max(1.-x,0.),.75)*smoothstep(0.,.03,x+.004)*.40*mix(1.,.32,smoothstep(.24,.05,abs(dot(s,${v3(MWN)})))));}`,
    fragmentShader: `varying vec4 vC;varying float vX;void main(){float a=1.-vX*vX;gl_FragColor=vec4(vC.rgb*vC.a*a,1.);}`,
  });
  const tr = new T.Mesh(tg, tm); tr.frustumCulled = false; tr.renderOrder = -9; scene.add(tr); tr.onBeforeRender = () => { tg.instanceCount = U.uTrail.value > .001 ? K : 0 };
  planets(scene); return o;
}

// ---- planets ---------------------------------------------------------------------------------------------------------
// Each has its own great circle: where it rises (azimuth, 0 is -Z, + is right), how high it climbs, seconds for one round, where in the round it starts, radius.
// Below the horizon it hurries, so two or three are usually up.
const ORBITS = [
  { az: 112, el: 27, T: 560, at: .42, r: .0088 },  // the ringed one: crosses the front, low, right to left
  { az: -118, el: 58, T: 470, at: .16, r: .0128 }, // the banded one: left, high over, down on the right
  { az: 66, el: 41, T: 690, at: .60, r: .0088 },   // the rose one: round the back
  { az: -60, el: 47, T: 400, at: .84, r: .0076 },  // the blue one: rises left of the moon, goes over the back
];
for (const o of ORBITS) { const a = o.az * Math.PI / 180, e = o.el * Math.PI / 180; o.E = V(Math.sin(a), 0, -Math.cos(a)); o.N = V(0, Math.sin(e), 0).addScaledVector(V(0, 1, 0).cross(o.E), Math.cos(e)) }
function planetPaths(t) { ORBITS.forEach((o, i) => { let u = t / o.T + o.at; u -= Math.floor(u); const f = u < .8 ? u / .8 * Math.PI : Math.PI * (1 + (u - .8) / .2), v = U.uPl.value[i], c = Math.cos(f), s = Math.sin(f); v.set(o.E.x * c + o.N.x * s, o.E.y * c + o.N.y * s, o.E.z * c + o.N.z * s, o.r) }) }
function planets(scene) {
  const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0], 3)); g.setIndex([0, 1, 2, 1, 3, 2]); g.setAttribute('k', new T.InstancedBufferAttribute(new Float32Array([0, 1, 2, 3]), 1)); g.instanceCount = 4;
  const m = new T.ShaderMaterial({
    transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor,
    uniforms: pick('uPlQ', 'uDis', 'uT', 'uMoonDir', 'uMoonR', 'uSpace', 'uPl', 'uGain', 'uEclipse', 'uGiant', 'uGC', 'uAirV', 'uPal'),
    vertexShader: `uniform float uPlQ;attribute float k;varying vec2 v;varying vec3 vL;varying float vK;varying vec2 vE;${VEIL}
    void main(){vec4 P=k<.5?uPl[0]:k<1.5?uPl[1]:k<2.5?uPl[2]:uPl[3];vec3 d=P.xyz;vec3 x=normalize(cross(d,vec3(0,1,0))+vec3(1e-5,0,0)),y=cross(x,d);v=position.xy*3.4;vK=k;
      vec3 S=normalize(vec3(.53,.10,-.82));S=normalize(S-d*(.85+.45*dot(S,d)));vL=vec3(dot(S,x),dot(S,y),-dot(S,d));
      vE.x=smoothstep(-.005,.20,d.y);vE.y=1.-smoothstep(.04,.42,d.y);
      vE.x*=uPlQ;if(uSpace<.99)vE.x*=1.-.75*cirrus(d)*(1.-uSpace);vE.x*=smoothstep(mR()*1.0,mR()*1.5,acos(clamp(dot(d,uMoonDir),-1.,1.)));if(uGiant>.001)vE.x*=smoothstep(1.,1.06,distance(d,uGC.xyz)/uGC.w);
      vec3 q=d+(x*v.x+y*v.y)*tan(P.w);gl_Position=(projectionMatrix*vec4(mat3(viewMatrix)*q,1.)).xyww;gl_Position.z*=.99998;if(vE.x<.003)gl_Position=vec4(2.,2.,2.,1.);}`,
    fragmentShader: `varying vec2 v;varying vec3 vL;varying float vK;varying vec2 vE;uniform float uT;${NOISE}
    float ra(float r,float w){float a=smoothstep(1.22-w*.5,1.32+w*.5,r)*smoothstep(2.28+w*.5,2.20-w*.5,r)*(.62+.38*sin(r*23.)*smoothstep(.16,.05,w));a*=1.-.8*smoothstep(1.86-w*.5,1.90+w*.5,r)*smoothstep(2.0+w*.5,1.96-w*.5,r);return clamp(a*.9,0.,1.);} // w: size of a pixel
    void main(){float l=length(v),aw=fwidth(l)*.9+.01;vec3 c=vec3(0.);float al=0.;vec3 L=normalize(vL);vec3 tint=vec3(1.);
      float z=sqrt(max(0.,1.-min(l*l,1.)));vec3 n=vec3(v,z);float nl=dot(n,L),lit=smoothstep(-.10,.85,nl)*(.80+.20*z);float body=smoothstep(1.+aw*.5,1.-aw*.5,l);
      float tilt=vK<.5?.42:vK<1.5?-.22:.15;vec2 q=vec2(v.x*cos(tilt)+v.y*sin(tilt),-v.x*sin(tilt)+v.y*cos(tilt));vec3 k;
      if(vK<.5){float op=.34;float la=dot(n,normalize(vec3(-sin(tilt),cos(tilt),op)));k=mix(vec3(.80,.64,.44),vec3(.58,.46,.36),smoothstep(.35,.7,vn(vec2(la*7.+3.,2.))));tint=vec3(.85,.72,.52);
        float rr=length(vec2(q.x,q.y/op));float f=q.y<0.?1.:1.-body;float a=ra(rr,min(fwidth(rr),.4))*f;vec3 A=normalize(vec3(-sin(tilt),cos(tilt),op));
        float hp=dot(n,A)/min(dot(L,A),-1e-3);if(dot(L,A)<0.&&dot(n,A)>0.){float s=length(n-L*hp);lit*=1.-.35*ra(s,.05);}
        c=k*lit*body;al=body;vec2 sd=normalize(L.xy+1e-4);float bh=-dot(v,sd),sw=step(0.,bh)*smoothstep(1.02,.9,length(v+sd*bh))*step(0.,q.y)*.75; // the planet's shadow on the far ring
        vec3 rc=mix(vec3(.50,.43,.36),vec3(.70,.62,.50),.5+.5*sin(rr*9.))*(1.-sw)*.80;c=mix(c,rc,a);al=max(al,a);}
      else if(vK<1.5){float y=q.y+.05*(vn(vec2(q.x*3.+uT*.02,q.y*9.))-.5);float b=vn(vec2(y*5.5+4.,1.))*.65+vn(vec2(y*13.,5.))*.35;k=mix(vec3(.46,.30,.22),vec3(.82,.74,.62),smoothstep(.28,.66,b));k=mix(k,vec3(.62,.28,.20),smoothstep(.24,.10,length((q-vec2(.28,-.30))*vec2(1.,1.7)))*.8);tint=vec3(.85,.75,.62);c=k*lit*body;al=body;}
      else if(vK<2.5){float b=fbm(q*2.3+7.);k=mix(vec3(.62,.27,.22),vec3(.82,.50,.40),smoothstep(.3,.65,b));k=mix(k,vec3(.90,.86,.84),smoothstep(.80,.90,q.y+.12*(b-.5)));tint=vec3(.90,.46,.36);c=k*lit*body;al=body;}
      else{float b=vn(vec2(q.y*4.+8.,1.))*.7+.3*vn(vec2(q.x*1.5,q.y*9.));k=mix(vec3(.16,.40,.66),vec3(.46,.72,.84),b);tint=vec3(.36,.62,.95);c=k*lit*body+vec3(.30,.60,.90)*(1.-z)*(1.-z)*lit*body*.5;al=body;}
      // the night side keeps the colour of the sky; only starlight is hidden
      float W=mix(1.,.0,vE.y);c*=mix(vec3(1.,.66,.46),vec3(1.),W);float T=vE.x*(.50+.50*W);
      c=c*.62*T;al*=T*smoothstep(.03,.34,max(c.r,max(c.g,c.b)));
      float gl=exp(-max(l-1.,0.)*1.7)*smoothstep(3.3,1.6,l);c+=tint*gl*.026*T*(1.-body*smoothstep(.0,.35,lit));
      gl_FragColor=vec4(c,al);}`,
  });
  const o = new T.Mesh(g, m); o.frustumCulled = false; o.renderOrder = -8.5; scene.add(o); return o;
}

// ---- meteors ---------------------------------------------------------------------------------------------------------
// fire(a, b, opts): from direction a to direction b. opts: dur seconds, bright 0..3, tail 0.05..1 of the path, width, train seconds a glowing path stays, hue 0 white 1 green 2 amber 3 blue.
// shower 0..1: a gentle meteor shower, all from one radiant.
export function shooting(scene) {
  const N = 160, seg = 28, g = new T.InstancedBufferGeometry(), tp = [], ti = []; for (let i = 0; i <= seg; i++) { tp.push(i / seg, -1, 0, i / seg, 1, 0); if (i < seg) { const k = i * 2; ti.push(k, k + 1, k + 2, k + 1, k + 3, k + 2) } }
  g.setAttribute('position', new T.Float32BufferAttribute(tp, 3)); g.setIndex(ti); g.instanceCount = 0;
  const at = {}; for (const [k, n] of [['A', 4], ['B', 4], ['P', 4]]) { at[k] = new T.InstancedBufferAttribute(new Float32Array(N * n), n); at[k].setUsage(T.DynamicDrawUsage); g.setAttribute(k, at[k]) }
  const age = new Float32Array(N).fill(99), dur = new Float32Array(N).fill(1), tra = new Float32Array(N), un = { uS: { value: 0 }, ...pick('uPx') };
  const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, uniforms: un,
    // A: start, birth time. B: end, duration. P: brightness, tail, width, train + 8 * hue
    vertexShader: `attribute vec4 A,B,P;uniform float uS;varying vec4 v;varying vec3 vH;varying vec2 vB;
    void main(){v=vec4(0.);vH=vec3(0.);vB=vec2(0.);if(B.w<.01||uS-A.w>B.w+mod(P.w,8.)*5.+.1){gl_Position=vec4(2.,2.,2.,1.);return;} // nothing in this slot
      float x=position.x,w=acos(clamp(dot(A.xyz,B.xyz),-1.,1.)),s=max(sin(w),1e-3);float hue=floor(P.w/8.),train=P.w-hue*8.,u=(uS-A.w)/B.w;
      float hd=u*(1.16-.16*u);                         // the head slows a little
      vec3 d=(A.xyz*sin((1.-x)*w)+B.xyz*sin(x*w))/s,n=normalize(cross(A.xyz,B.xyz)+vec3(0.,1e-6,0.));float after=max(u-x,0.)*B.w;
      d=d+n*(sin(x*9.+A.w)*.0026+sin(x*23.)*.0010)*min(after*.35,1.)*step(.1,train); // an old train drifts and bends
      d=normalize(d+n*position.y*.0021*P.z);
      gl_Position=(projectionMatrix*vec4(mat3(viewMatrix)*d,1.)).xyww;gl_Position.z*=.9999;
      v=vec4(x,position.y,hd,P.y);vB=vec2(P.x*smoothstep(-.02,.16,d.y),train>.1?exp(-after/train)*step(x,hd):0.);
      vH=hue<.5?vec3(.86,.93,1.):hue<1.5?vec3(.55,1.,.80):hue<2.5?vec3(1.,.80,.55):vec3(.58,.76,1.);}`,
    fragmentShader: `varying vec4 v;varying vec3 vH;varying vec2 vB;void main(){float x=v.x,u=v.z,bk=(u-x)/v.w;float y=abs(v.y);
      float env=smoothstep(0.,.14,x)*smoothstep(1.,.80,x),sh=smoothstep(-.006/v.w*.6,0.,bk);
      float t=sh*pow(clamp(1.-bk,0.,1.),2.4);float core=exp(-y*y*mix(26.,9.,t));float head=exp(-(bk-.03)*(bk-.03)*676.)*exp(-y*y*6.);
      vec3 c=mix(vec3(1.,.66,.52),vH,clamp(1.-bk*1.5,0.,1.))*t*core*.95+mix(vH,vec3(1.),.65)*head*1.5;
      c*=env;c+=vH*vB.y*exp(-y*y*5.)*.085*smoothstep(.1,.35,x)*smoothstep(.98,.75,x);gl_FragColor=vec4(c*vB.x*smoothstep(1.,.75,y),1.);}` });
  const o = new T.Mesh(g, m); o.frustumCulled = false; o.renderOrder = -8; scene.add(o);
  let next = 5 + rnd() * 5, slot = 0, S = 0, sn = 0, was = 0; const R = V(), f = V(), x = V(), y = V(), up = V(0, 1, 0), fwd = V(0, .25, -1).normalize(), a = V(), b = V();
  const around = (c, r, w, out) => { x.crossVectors(c, up); if (x.lengthSq() < 1e-4) x.set(1, 0, 0); x.normalize(); y.crossVectors(x, c); return out.copy(c).multiplyScalar(Math.cos(r)).addScaledVector(x, Math.sin(r) * Math.cos(w)).addScaledVector(y, Math.sin(r) * Math.sin(w)).normalize() };
  return {
    shower: 0, radiant: null, obj: o, avoid: null, // avoid: {d, r} a direction no meteor may cross
    near(p, q) { const A = this.avoid, v = this._n || (this._n = V()); for (let i = 0; i <= 6; i++) if (v.copy(p).lerp(q, i / 6).normalize().dot(A.d) > Math.cos(A.r)) return true; return false },
    fire(p, q, { dur: d = .95, bright = 1.1, tail = .30, width = 1, train = 0, hue = 0 } = {}) {
      const i = slot = (slot + 1) % N; at.A.setXYZW(i, ...a.copy(p).normalize().toArray(), S); at.B.setXYZW(i, ...b.copy(q).normalize().toArray(), d); at.P.setXYZW(i, bright, tail, width, Math.min(7.9, train) + 8 * hue); for (const k in at) at[k].needsUpdate = true; age[i] = 0; dur[i] = d; tra[i] = train; g.instanceCount = N;
    },
    wild(slow) { // one at random, mostly where the person is looking
      const c = f.copy(fwd); c.y = Math.max(.12, Math.min(.8, c.y)) + .12; c.normalize(); const e = this._e || (this._e = V());
      if (rnd() < .22) c.set(rnd() * 2 - 1, .35 + rnd() * .5, rnd() * 2 - 1).normalize();
      around(c, Math.sqrt(rnd()) * .42, rnd() * 6.283, e); e.y = Math.max(e.y, .24); e.normalize(); const len = slow ? .55 + rnd() * .35 : .14 + rnd() * rnd() * .55, w = rnd() < .5 ? -.25 - rnd() * .85 : Math.PI + .25 + rnd() * .85; const s = V().copy(e); const z = around(s, len, w, V()); if (z.y < .07) { z.y = .07; z.normalize() }
      const q = rnd(), hue = q < .5 ? 0 : q < .72 ? 1 : q < .86 ? 2 : 3;
      slow ? this.fire(s, z, { dur: 3 + rnd() * 1.6, bright: 1.5, tail: .26, width: 1.9, train: 3.2 + rnd() * 1.5, hue: rnd() < .6 ? 1 : 2 }) : this.fire(s, z, { dur: .55 + len * 1.3 + rnd() * .35, bright: .40 + .95 * rnd() * rnd() + (len > .4 ? .25 : 0), tail: .28 + rnd() * .35, width: .70 + rnd() * .5, train: rnd() < .15 ? 1.2 : 0, hue });
    },
    update(dt, t, dir) {
      S += dt; if (S > 900) { const k = 600; S -= k; for (let i = 0; i < N; i++) at.A.array[i * 4 + 3] -= k; at.A.needsUpdate = true } un.uS.value = S; if (dir) fwd.copy(dir);
      let live = false; for (let i = 0; i < N; i++) { age[i] += dt; if (age[i] < dur[i] + tra[i] * 5) live = true } g.instanceCount = live ? N : 0;
      if ((next -= dt) < 0) { this.n = (this.n || 0) + 1; next = 8 + rnd() * 12; this.wild(this.n % 6 === 3) }
      const k = this.shower; if (k > .01) { if (was <= .01) { if (this.radiant) R.copy(this.radiant).normalize(); else { R.copy(fwd); R.y = 0; if (R.lengthSq() < .01) R.set(0, 0, -1); R.normalize().multiplyScalar(.76); R.y = .65; R.normalize() } sn = .3 }
        if ((sn -= dt) < 0) { for (sn += (.02 + rnd() * .085) / k; sn < 0; ) sn += .05; const w = rnd() < .8 ? -rnd() * Math.PI : rnd() * 6.283, r = .08 + rnd() * .80, len = .10 + .34 * r + rnd() * .22, e = around(R, r, w, V()), z = around(R, r + len, w, V()); if (e.y > .08 && !(this.avoid && this.near(e, z))) { if (z.y < .04) { z.y = .04; z.normalize() } const big = rnd() < .10; this.fire(e, z, { dur: 1.25 + len * 2.2 + rnd() * .7 + (big ? .9 : 0), bright: (big ? 2.1 : .55 + .95 * rnd()) * Math.min(1, k * 1.4), tail: .42 + rnd() * .35, width: big ? 1.9 : 1 + rnd() * .5, train: big ? 2 : rnd() < .3 ? .5 : 0, hue: rnd() < .6 ? 0 : rnd() < .5 ? 1 : 3 }) } } } was = k;
    },
  };
}
