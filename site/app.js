(() => {
  // src/shared.js
  var T = THREE;
  var C = (h) => new T.Color(h);
  var rnd = /* @__PURE__ */ (() => {
    let s = 7;
    return () => (s = s * 16807 % 2147483647) / 2147483647;
  })();
  var U = {
    // uniforms shared by everything outdoors
    uT: { value: 0 },
    uG0: { value: new T.Vector4(0, 8, 0, 1) },
    uG1: { value: new T.Vector4(0, 8, 0, 5) },
    uDis: { value: new T.Vector4(0, 0, 0, 1) },
    uFog: { value: C("#1c3350") },
    uFogW: { value: C("#6d5670") },
    uMoonDir: { value: new T.Vector3(-0.355, 0.262, -0.9).normalize() },
    uMoonI: { value: 1 },
    uMoonR: { value: 0.034 },
    uSky: { value: new T.Matrix3() },
    uNeb: { value: 0 },
    uAur: { value: 0 },
    uSpace: { value: 0 },
    uHorse: { value: new T.Vector4(0, 0, 0, 1) },
    uLie: { value: 0 },
    uRing: { value: new T.Vector4(0, 0, 0, 0) },
    uSink: { value: 0 },
    uPlQ: { value: 1 },
    uLow: { value: 0 },
    uBloom: { value: 0 },
    uTint: { value: new T.Vector4(1, 1, 1, 0) },
    uSnow: { value: 0 },
    uWisp: { value: new T.Vector4(0, -99, 0, 0) },
    uEclipse: { value: 0 },
    uGiant: { value: 0 },
    uGiantDir: { value: new T.Vector3(0, 0.2, -1).normalize() },
    uTrail: { value: 0 },
    uMood: { value: 0 },
    uSM: { value: null },
    uSMat: { value: new T.Matrix4() },
    uSMon: { value: 0 },
    uPx: { value: 1 },
    uMW: { value: null },
    uNB: { value: null }
  };
  var NEW = {
    uMood: { value: 0 },
    // 0 blue hour, 1 emerald, 2 violet and gold, 3 midnight, wraps at 4
    uEclipse: { value: 0 },
    uTrail: { value: 0 },
    // 0..1
    uGiant: { value: 0 },
    uGiantDir: { value: new T.Vector3(0.43, 0.2, -0.88).normalize() },
    // where its centre ends up
    uMoonT: { value: null },
    // painted moon
    uPal: { value: Array.from({ length: 16 }, () => new T.Vector3()) },
    uGain: { value: new T.Vector4(1, 1, 1, 1) },
    // filled from uMood
    uAirV: { value: new T.Vector4(0.5, 0, 0, 0) },
    // cloud cover, moon ring, nebula dissolve a, nebula dissolve b
    uN1: { value: new T.Matrix3() },
    uN2: { value: new T.Matrix3() },
    uN3: { value: new T.Matrix3() },
    // nebula layers
    uPl: { value: Array.from({ length: 4 }, () => new T.Vector4(0, -1, 0, 0.01)) },
    // planets: direction, radius
    uGC: { value: new T.Vector4(0, -1, 0, 0.38) }
    // the giant: where its centre is now, radius
  };
  for (const k in NEW) if (!U[k]) U[k] = NEW[k];
  var pick = (...k) => Object.fromEntries(k.map((n) => [n, U[n]]));

  // src/glsl.js
  var NOISE = `
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float vn3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
            mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
float fbm3(vec3 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*vn3(p);p=p*2.03+7.1;a*=.5;}return s;}
`;
  var WD = [0.944, -0.33];
  var LAND = {
    // the stream that leaves the pond, runs north and falls over the edge (x as a function of z, from z = -44 to the rim)
    streamX: ["float z", `return -22.+3.2*sin((z+46.)*.065)-.01*(z+46.);`],
    // the three lookouts on the rim (the arch, the moon, the far island): 1 at their middle, 0 away from them
    lookK: ["float x,float z", `float an=atan(x,z),k=0.;float d=an-3.1128;d-=6.2832*floor((d+3.1416)/6.2832);k=max(k,exp(-d*d/.0075));d=an+2.7664;d-=6.2832*floor((d+3.1416)/6.2832);k=max(k,exp(-d*d/.0075));d=an-2.4435;d-=6.2832*floor((d+3.1416)/6.2832);k=max(k,exp(-d*d/.0075));return k;`],
    pathX: ["float z", `return 5.*sin(z*.04)+2.2*sin(z*.093+1.)-1.851;`],
    rimR: ["float x,float z", `float r=sqrt(x*x+z*z)+1e-4,a=x/r,b=z/r;return 150.+7.*(4.*a*a*a-3.*a)+12.*a*b+4.*(4.*b*b*b-3.*b);`],
    pondE: ["float x,float z", `float a=(x+20.)*.94+(z+35.)*.34,b=(z+35.)*.94-(x+20.)*.34;return sqrt(a*a/256.+b*b/121.)+.045*sin(x*.52+1.)*sin(z*.43);`],
    height: ["float x,float z", `float r=sqrt(x*x+z*z),t=r-rimR(x,z);
    float h=1.25*sin(x*.031+1.3)*cos(z*.027+.4)+.62*sin(x*.067+z*.045+.7)+.24*sin(x*.13+1.3)*cos(z*.11)+.09*sin(x*.31+z*.2);
    float k=(x-52.)*(x-52.)+(z+78.)*(z+78.);h+=6.2*exp(-k/430.);
    float e=pondE(x,z);h=mix(h,POND+.20,1.-smoothstep(1.05,1.95,e));h-=1.05*(1.-smoothstep(.45,1.06,e));
    float d=x-pathX(z);h-=.055*exp(-d*d/.5)*(1.-smoothstep(4.,12.,z));
    float u=t+13.,q=max(t,0.),lip=1.1*exp(-u*u/80.);h+=lip*(1.-.85*lookK(x,z));h-=q*1.1+q*q*.2;
    float sd=x-streamX(z),sm=smoothstep(-42.,-50.,z);h-=(.62+lip)*exp(-sd*sd/2.6)*sm;return h;`]
  };
  var POND = -1.35;
  var glslFn = Object.entries(LAND).map(([n, [a, b]]) => `float ${n}(${a}){${b.replace(/POND/g, POND.toFixed(3))}}`).join("\n");
  var env = `const sin=Math.sin,cos=Math.cos,exp=Math.exp,sqrt=Math.sqrt,max=Math.max,min=Math.min,abs=Math.abs,mix=(a,b,t)=>a+(b-a)*t,smoothstep=(a,b,x)=>{x=min(1,max(0,(x-a)/(b-a)));return x*x*(3-2*x)};`;
  var js = new Function(env + "const atan=Math.atan2,floor=Math.floor;" + Object.entries(LAND).map(([n, [a, b]]) => `function ${n}(${a.replace(/float /g, "")}){${b.replace(/float /g, "let ").replace(/POND/g, "(" + POND + ")")}}`).join("\n") + "return{height,pathX,rimR,pondE,streamX,lookK}")();
  var { height, pathX, rimR, pondE, streamX, lookK } = js;
  var LOOKS = { arch: 3.1128, moon: -2.7664, dark: 2.4435 };
  var GATE = { x: pathX(-74), z: -74 };
  var ARCH = { x: pathX(-135), z: -135 };
  var KNOLL = { x: 52, z: -78 };
  var PONDC = { x: -20, z: -35 };
  var WORLD = `
uniform float uT;uniform vec4 uG0,uG1;uniform vec4 uDis;
const vec2 WD=vec2(.944,-.33);
${glslFn}
float height(vec2 p){return height(p.x,p.y);}
float gust1(vec2 p,vec4 g){if(g.z<.001)return 0.;float s=dot(p,WD),l=dot(p,vec2(-WD.y,WD.x));
 float x=g.x-s+(vn(vec2(l*.16+g.w,uT*.22))-.5)*9.;
 return g.z*smoothstep(-2.5,1.5,x)*exp(-max(x,0.)/g.y)*(.55+.9*vn(vec2(l*.3+g.w,s*.3-uT*2.1)));}
float gust(vec2 p){return gust1(p,uG0)+gust1(p,uG1);}
// uDis = centre xz, radius, softness. >0 gone, the edge burns into starlight
float gone(vec2 p){if(uDis.z<.01)return -99.;float d=distance(p,uDis.xy)+(vn(p*.55)-.5)*(2.+uDis.z*.12)+(vn(p*3.1)-.5)*.8;return uDis.z-d;}
vec3 ember(float g){float e=smoothstep(-2.2-uDis.z*.05,0.,g);return vec3(.42,.62,.95)*pow(e,6.)*(1.1/(1.+uDis.z*.05))*step(.01,uDis.z);}
`;
  var AIR = `
uniform vec3 uFog,uFogW,uMoonDir;uniform float uMoonI;
float warmSide(vec2 d){return pow(max(dot(normalize(d+1e-5),normalize(vec2(.55,-.84))),0.),3.);}
vec3 air(vec3 c,vec3 wp,float k){vec3 v=wp-cameraPosition;float d=length(v);float f=1.-exp(-d*k);return mix(c,mix(uFog,uFogW,warmSide(v.xz)*.75),f);}
`;
  var GRASS = `
uniform vec4 uTint,uWisp;uniform float uSnow; // season colour, the light you carry, snow on the tips
vec3 wisp(vec3 p){vec3 d=p-uWisp.xyz;float q=dot(d,d);return vec3(1.,.74,.40)*uWisp.w*(.55/(1.+q*1.6)+.10/(1.+q*.16))*step(q,200.);}
vec3 grassCol(float t,vec2 p,float rx,float rz,float patchy,float back,float g,float br,float sh){
 float warm=smoothstep(.35,.75,vn(p*.035+4.)),lush=smoothstep(.3,.8,patchy);
 vec3 lo=vec3(.0015,.006,.009),hi=mix(vec3(.009,.035,.040),mix(vec3(.030,.066,.040),vec3(.070,.064,.036),warm*.75),lush*(.35+.65*rz));hi*=.65+.7*rx;
 vec3 c=mix(lo,hi,pow(t,1.35));c+=vec3(.36,.52,.60)*t*t*(.012+.30*back*(.35+.65*rz)+.60*g*(.25+.75*rx)+.05*br*br)*sh*uMoonI;
 c+=uFogW*t*t*.10;c=mix(c,(c*.6+dot(c,vec3(.3,.6,.1))*.9)*uTint.rgb,uTint.w);c=mix(c,vec3(.30,.37,.47)*(.35+.65*t)*(.8+.4*rx)+c*.5,uSnow*smoothstep(.15,.6,t)*(.55+.45*rz));return c*mix(.42,1.,sh);}
`;

  // src/sky.js
  var T2 = THREE;
  var V = (x = 0, y = 0, z = 0) => new T2.Vector3(x, y, z);
  var POLE = V(0.15, 0.62, -0.77).normalize();
  var MWN = [0.709, -0.7043, 0.036];
  var MWC = [-0.1909, -0.2408, -0.9516];
  var v3 = (a) => `vec3(${a.map((x) => x.toFixed(4)).join()})`;
  var PAL = [
    /* 0 zenith      */
    [[26e-4, 52e-4, 0.02], [12e-4, 66e-4, 0.0135], [52e-4, 4e-3, 0.021], [16e-4, 29e-4, 0.0118]],
    /* 1 middle      */
    [[0.0105, 0.0265, 0.068], [34e-4, 0.027, 0.0385], [0.018, 0.0155, 0.056], [46e-4, 0.0105, 0.033]],
    /* 2 horizon     */
    [[0.032, 0.081, 0.14], [0.013, 0.072, 0.079], [0.06, 0.047, 0.1], [0.014, 0.032, 0.064]],
    /* 3 glow low    */
    [[0.43, 0.165, 0.105], [0.16, 0.275, 0.135], [0.62, 0.35, 0.095], [0.062, 0.052, 0.076]],
    /* 4 glow high   */
    [[0.19, 0.085, 0.175], [0.03, 0.15, 0.125], [0.25, 0.12, 0.11], [0.024, 0.028, 0.06]],
    /* 5 quiet side  */
    [[0.011, 0.013, 0.052], [3e-3, 0.025, 0.042], [0.0165, 0.0115, 0.056], [7e-3, 0.0115, 0.042]],
    /* 6 airglow side*/
    [[8e-3, 0.072, 0.07], [0.012, 0.09, 0.052], [0.044, 0.036, 0.084], [6e-3, 0.034, 0.036]],
    /* 7 galaxy cool */
    [[0.115, 0.165, 0.31], [0.075, 0.23, 0.24], [0.185, 0.145, 0.32], [0.13, 0.18, 0.33]],
    /* 8 galaxy warm */
    [[0.46, 0.315, 0.235], [0.33, 0.37, 0.205], [0.52, 0.33, 0.165], [0.46, 0.345, 0.25]],
    /* 9 nebula a    */
    [[0.24, 0.06, 0.165], [0.02, 0.23, 0.15], [0.2, 0.07, 0.24], [0.105, 0.07, 0.28]],
    /*10 nebula b    */
    [[0.022, 0.125, 0.21], [0.015, 0.14, 0.23], [0.06, 0.09, 0.27], [0.02, 0.115, 0.25]],
    /*11 nebula c    */
    [[0.26, 0.125, 0.06], [0.13, 0.2, 0.06], [0.3, 0.175, 0.06], [0.19, 0.075, 0.13]],
    /*12 cloud       */
    [[0.03, 0.054, 0.098], [0.013, 0.056, 0.064], [0.056, 0.037, 0.086], [0.011, 0.021, 0.042]],
    /*13 moonlight   */
    [[0.5, 0.6, 0.78], [0.42, 0.68, 0.66], [0.64, 0.56, 0.74], [0.5, 0.61, 0.82]],
    /*14 moon face   */
    [[1, 0.955, 0.87], [0.93, 1, 0.88], [1, 0.9, 0.77], [0.97, 0.98, 1]],
    /*15 cloud, glow */
    [[0.46, 0.19, 0.15], [0.14, 0.27, 0.17], [0.62, 0.27, 0.12], [0.05, 0.05, 0.08]]
  ];
  var GAIN = [[1, 1.05, 1.32], [1.05, 1.1, 1.2], [0.95, 0.95, 1.2], [1.55, 1.5, 1.6]];
  var GROUND = {
    fog: ["#1c3350", "#123c42", "#2c2a4e", "#101c31"],
    fogW: ["#5c5068", "#3f6a5c", "#85664f", "#2b304c"],
    moon: ["#b4caf2", "#a9dccd", "#cdbfee", "#a9c2f4"],
    fill: ["#c3cee4", "#b4d6cf", "#d0c4de", "#b2c0dd"],
    warm: ["#d08a72", "#8fc08a", "#e09a58", "#7c7fae"],
    hemiSky: ["#8fa2c2", "#7fb0a8", "#a395c0", "#7386ad"],
    hemiGround: ["#24312f", "#1d332b", "#2d2c33", "#1a2429"]
  };
  for (const k in GROUND) GROUND[k] = GROUND[k].map(C);
  var mix4 = (m) => {
    m = (m % 4 + 4) % 4;
    const i = Math.floor(m), f = m - i;
    return [i, (i + 1) % 4, f * f * (3 - 2 * f)];
  };
  function moodColors(m, out = {}) {
    const [a, b, f] = mix4(m);
    for (const k in GROUND) (out[k] || (out[k] = new T2.Color())).copy(GROUND[k][a]).lerp(GROUND[k][b], f);
    out.fogW.lerp(out.fog, 1.8 * f * (1 - f));
    return out;
  }
  var WARM = /* @__PURE__ */ new Set([3, 4, 11, 15]);
  var last = NaN;
  function setMood(m) {
    if (m === last) return;
    last = m;
    const [a, b, f] = mix4(m), l = (x, y) => x + (y - x) * f;
    const rich = 1 + 1.5 * f * (1 - f);
    PAL.forEach((p, i) => {
      const c = [0, 1, 2].map((k) => l(p[a][k], p[b][k])), g = (c[0] + c[1] + c[2]) / 3 * (WARM.has(i) ? 1 - 2 * f * (1 - f) : 1);
      U.uPal.value[i].set(...c.map((x) => Math.max(x * 0.4, g + (x - g) * rich)));
    });
    U.uGain.value.set(l(GAIN[a][0], GAIN[b][0]), l(GAIN[a][1], GAIN[b][1]), l(GAIN[a][2], GAIN[b][2]), 1);
  }
  var FB = `float sq(float x){return x*x;}float f3(vec3 p){return (.5*vn3(p)+.25*vn3(p*2.03+7.1)+.125*vn3(p*4.1+3.3))*1.143;}
  float f5(vec3 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*vn3(p);p=p*2.07+vec3(7.1,3.7,5.3);a*=.5;}return s*1.032;}
  float rd(vec3 p){float a=.5,s=0.,w=1.;for(int i=0;i<5;i++){float n=1.-abs(2.*vn3(p)-1.);n*=n;s+=a*n*w;w=clamp(n*1.6,0.,1.);p=p*2.05+vec3(4.1,8.3,2.9);a*=.5;}return s;}`;
  function paintHeavens(r) {
    const face = (frag, size, type) => {
      const rt2 = new T2.WebGLCubeRenderTarget(size, { type, minFilter: T2.LinearFilter, magFilter: T2.LinearFilter, depthBuffer: false });
      const s2 = new T2.Scene(), o = new T2.Mesh(new T2.SphereGeometry(5, 32, 24), new T2.ShaderMaterial({ side: T2.BackSide, depthTest: false, vertexShader: `varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`, fragmentShader: `varying vec3 vD;${NOISE}${FB}void main(){vec3 r=normalize(vD);${frag}}` }));
      s2.add(o);
      new T2.CubeCamera(0.1, 10, rt2).update(r, s2);
      o.geometry.dispose();
      o.material.dispose();
      return rt2.texture;
    };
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
    gl_FragColor=vec4(sqrt(max(L,0.)*.5),warm,clamp(hg,0.,1.),dust)+dz;`, 1024, T2.UnsignedByteType);
    U.uNB.value = face(`vec3 p=r*1.9;vec3 w=vec3(f3(p+1.3),f3(p+17.1),f3(p+31.9))-.5;vec3 q=p+w*1.25;
    float a=f5(q*1.15+2.),b=f5(q*1.55+40.);float f=rd(q*1.5+w.zxy*1.2+11.);float d=f5(q*2.7+80.);
    gl_FragColor=vec4(a,b,f,d);`, 640, T2.HalfFloatType);
    const rt = new T2.WebGLRenderTarget(768, 768, { depthBuffer: false, generateMipmaps: true, minFilter: T2.LinearMipmapLinearFilter }), s = new T2.Scene(), mm = new T2.ShaderMaterial({ depthTest: false, depthWrite: false, vertexShader: `varying vec2 v;void main(){v=position.xy;gl_Position=vec4(position.xy,0.,1.);}`, fragmentShader: `varying vec2 v;${NOISE}${FB}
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
      b*=.72+.28*pow(s.z,.5);gl_FragColor=vec4(vec3(clamp(b,0.,1.)),1.);}`.replace("float sea(", "float fi(int i){return float(i)*7.3;}float sea(") });
    s.add(new T2.Mesh(new T2.PlaneGeometry(2, 2), mm));
    const old = r.getRenderTarget();
    r.setRenderTarget(rt);
    r.render(s, new T2.Camera());
    r.setRenderTarget(old);
    mm.dispose();
    U.uMoonT.value = rt.texture;
  }
  var CLOUD = `uniform vec4 uAirV;float cirrus(vec3 d){if(d.y<.015)return 0.;vec2 p=d.xz/(d.y+.19);p=vec2(dot(p,vec2(.944,-.33)),dot(p,vec2(.33,.944)));p.x-=uT*.011;
  p+=(vec2(vn(p*.62+3.1),vn(p*.62+vec2(9.7,1.3)))-.5)*2.3;vec2 q=p*vec2(.55,1.35);float k=0.,a=.5;for(int i=0;i<5;i++){k+=a*vn(q);q=mat2(1.85,.42,-.42,2.25)*q+3.7;a*=.52;}
  return smoothstep(.72-.30*uAirV.x,1.06-.30*uAirV.x,k)*smoothstep(.015,.17,d.y);}`;
  var MOONR = `float sq(float x){return x*x;}float mR(){return mix(uMoonR,max(uMoonR,.09),smoothstep(0.,.62,uEclipse));}`;
  var GIANT = `uniform float uGiant;uniform vec4 uGC;`;
  var GLOW = "vec2(.5478,-.8366)";
  function sky(scene, renderer) {
    paintHeavens(renderer);
    setMood(U.uMood.value);
    const m = new T2.ShaderMaterial({
      side: T2.DoubleSide,
      depthWrite: false,
      depthTest: false,
      uniforms: pick("uDis", "uT", "uMoonDir", "uMoonR", "uMoonI", "uSky", "uNeb", "uAur", "uSpace", "uMW", "uNB", "uMoonT", "uPal", "uGain", "uTrail", "uAirV", "uN1", "uN2", "uN3", "uEclipse", "uGiant", "uGC"),
      vertexShader: `varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position=p.xyww;}`,
      fragmentShader: `varying vec3 vD;uniform samplerCube uMW,uNB;uniform sampler2D uMoonT;uniform vec4 uDis;uniform float uT,uMoonR,uMoonI,uNeb,uAur,uSpace,uEclipse,uTrail;uniform vec3 uMoonDir,uPal[16];uniform vec4 uGain;uniform mat3 uSky,uN1,uN2,uN3;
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
      if(e<-.10&&uSpace<.001&&uDis.z<.01){gl_FragColor=vec4(airlight(vec3(d.x,0.,d.z),0.)*exp(e*11.),1.);return;}
      vec3 r=uSky*d;float ec=uEclipse,sp=uDis.z>.01?max(uSpace,smoothstep(.015,-.05,e)):uSpace,dust=0.,veil=0.,wisp=0.;
      vec3 c=airlight(d,h);
      if(ec>.001){c*=mix(1.,.30,ec);c=mix(c,vec3(dot(c,vec3(.3)))*vec3(.55,.80,1.35),ec*.55);c+=(vec3(.46,.185,.060)*exp(-h*17.)+vec3(.105,.052,.074)*exp(-h*6.))*ec*.60;}
      c*=1.-sp;c*=exp(min(e,0.)*11.);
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
      c+=uPal[13]*uMoonI*ha*(1.-.6*sp)*(1.-.93*ec)*(1.-g.a);
      if(uAirV.y>.002&&ang<.62){float x=(ang-.384)/.030;c+=mix(vec3(.60,.42,.36),vec3(.40,.52,.72),smoothstep(-.6,1.2,x))*exp(-x*x*(x<0.?3.2:.42))*uAirV.y*.019*smoothstep(0.,.2,e)*uMoonI*(1.-ec)*(1.-sp);}
      vec3 mx=normalize(cross(uMoonDir,vec3(0,1,0))),my=cross(mx,uMoonDir);vec2 m=vec2(dot(d,mx),dot(d,my))/sin(R);float ml=length(m);
      if(md>0.&&ml<11.&&(ml<1.+2.*pxa/R||ec>.001)){
        float hid=0.,bead=0.;vec2 bd=vec2(.7071,.7071);
        if(ec>.001){float s=smoothstep(.10,.94,ec);vec2 o=-bd*mix(2.25,.018,s);float dk=length(m-o)/1.018;float aw=pxa/R+.004;hid=smoothstep(1.+aw,1.-aw,dk);
          float tot=smoothstep(.80,1.,ec);if(ml<11.)c+=corona(m,ml,R,tot)*(1.-g.a)*smoothstep(11.,6.,ml);
          bead=smoothstep(.72,.97,ec);}
        float cv=smoothstep(1.+pxa/R*.8,1.-pxa/R*.8,ml);
        if(cv>0.){float b=textureLod(uMoonT,m*.5/1.02+.5,max(0.,log2(376.*pxa/R))).r;float bg=smoothstep(.04,.10,R)*(1.-smoothstep(0.,.3,ec));b=pow(b,mix(1.45,1.6,bg));
          vec3 k=mix(uPal[14]*.98,vec3(1.,.86,.66)*.74,bg)*b;k=mix(k,vec3(.0035,.0045,.0080)+b*vec3(.002,.0028,.0045),hid);c=mix(c,k,cv*(1.-g.a));}
        if(bead>0.){vec2 q=m-bd*1.0;float k=dot(q,q);float rim=exp(-abs(ml-1.)*70.)*pow(max(dot(m/max(ml,1e-3),bd),0.),26.);
          c+=(vec3(1.,.95,.88)*(exp(-k*260.)*3.2+exp(-k*26.)*.36+.010/(k+.05)*exp(-k*1.6))+vec3(1.,.93,.85)*rim*1.4)*bead*(1.-g.a);}
      }
      // cloud
      if(e>.015&&sp<.99){float k=cirrus(d)*(1.-sp)*(1.-.7*smoothstep(.03,.2,uMoonR-.034))*(1.-.65*ec);float gl=max(dot(d.xz,${GLOW}),0.);
        vec3 cc=uPal[12]*(.75+.35*exp(-h*4.))+uPal[13]*uMoonI*(exp(-ang*3.2)*.30+exp(-ang*11.)*.28)*(1.-.9*ec)+uPal[15]*pow(gl,3.)*exp(-h*4.5)*.62;c=mix(c,cc,k*.58);}
      gl_FragColor=vec4(max(c,0.),1.);}`
    });
    const o = new T2.Mesh(new T2.SphereGeometry(1, 48, 32), m);
    o.frustumCulled = false;
    o.renderOrder = -10;
    scene.add(o);
    const q = new T2.Matrix4(), ax1 = V(0.3, 0.9, 0.2).normalize(), ax2 = V(-0.8, 0.2, 0.5).normalize(), ax3 = V(0.2, -0.5, 0.9).normalize();
    let was = NaN;
    const G = U.uGiantDir.value;
    o.onBeforeRender = () => {
      setMood(U.uMood.value);
      const t = U.uT.value, g = U.uGiant.value;
      if (g > 0) {
        const k = g * g * (3 - 2 * g), hi = Math.asin(G.y), lo = -U.uGC.value.w * 1.25, e = lo + (hi - lo) * k, f = Math.cos(e) / Math.max(1e-3, Math.hypot(G.x, G.z));
        U.uGC.value.set(G.x * f, Math.sin(e), G.z * f, U.uGC.value.w);
      }
      if (t === was) return;
      was = t;
      const s = Math.sin, p = t + 40;
      U.uN1.value.setFromMatrix4(q.makeRotationAxis(ax1, p * 21e-4));
      U.uN2.value.setFromMatrix4(q.makeRotationAxis(ax2, 1.3 - p * 26e-4));
      U.uN3.value.setFromMatrix4(q.makeRotationAxis(ax3, 4 + p * 3e-3));
      U.uAirV.value.set(0.5 + 0.22 * s(t * 0.011 + 0.4) + 0.12 * s(t * 0.027), Math.max(0, s(t * 0.019 + 0.5)) ** 2, 0.5 + 0.5 * s(t * 0.043), 0.5 + 0.5 * s(t * 0.031 + 2));
      planetPaths(t);
    };
    return o;
  }
  var RINGS = `float f3l(vec3 p){return (.5*vn3(p)+.25*vn3(p*2.03+7.1)+.125*vn3(p*4.1+3.3))*1.143;}
  float ringA(float r){if(r<1.2||r>2.45)return 0.;float a=.30+.75*vn(vec2(r*13.,1.3))*(.55+.6*vn(vec2(r*47.,4.4)))+.22*(vn(vec2(r*130.,9.1))-.5);
   a*=smoothstep(1.24,1.50,r)*.75+.25*smoothstep(1.22,1.28,r);a*=1.-.90*smoothstep(1.94,1.965,r)*smoothstep(2.05,2.02,r);a*=1.-.7*smoothstep(2.225,2.235,r)*smoothstep(2.262,2.252,r);return clamp(a*smoothstep(2.40,2.33,r),0.,.95);}`;
  var VEIL = `uniform vec4 uPl[4],uDis;uniform float uT,uMoonR,uEclipse,uSpace;uniform vec3 uMoonDir;uniform vec4 uGain;${NOISE}${CLOUD}${MOONR}${GIANT}
  float veil(vec3 d){ // what stands between us and a star
    float sp=uDis.z>.01?max(uSpace,smoothstep(.015,-.05,d.y)):uSpace,e=mix(smoothstep(-.005,.26,d.y),1.,sp),R=mR();
    e*=smoothstep(R*1.02,R*1.10+.10*(1.-uSpace)*(1.-uEclipse),acos(clamp(dot(d,uMoonDir),-1.,1.)));
    for(int i=0;i<4;i++)e*=step(uPl[i].w*1.05,distance(d,uPl[i].xyz));
    if(uGiant>.001){float k=distance(d,uGC.xyz)/uGC.w;e*=smoothstep(.985,1.01,k)*mix(.45,1.,smoothstep(2.2,2.5,k));}
    if(uSpace<.99)e*=1.-.80*cirrus(d)*(1.-uSpace);
    return e;}`;
  var starTint = `vec3 tint(float t){return t<.16?mix(vec3(1.,.62,.36),vec3(1.,.80,.58),t/.16):t<.5?mix(vec3(1.,.88,.74),vec3(1.,.97,.93),(t-.16)/.34):mix(vec3(.90,.95,1.),vec3(.56,.73,1.),(t-.5)/.5);}`;
  function stars(scene) {
    const N = 21e3, p = new Float32Array(N * 3), a = new Float32Array(N * 4), list = [];
    const n = V(...MWN), c = V(...MWC), j = n.clone().cross(c), v = V();
    for (let i = 0; i < N; i++) {
      if (i % 20 < 11) {
        const l = rnd() < 0.42 ? (rnd() + rnd() + rnd() - 1.5) * 0.9 : rnd() * 6.2832, b = (rnd() + rnd() + rnd() - 1.5) * 0.3;
        v.copy(c).multiplyScalar(Math.cos(l)).addScaledVector(j, Math.sin(l)).multiplyScalar(Math.cos(b)).addScaledVector(n, Math.sin(b));
      } else {
        const z = rnd() * 2 - 1, w = rnd() * 6.2832, s = Math.sqrt(1 - z * z);
        v.set(s * Math.cos(w), z, s * Math.sin(w));
      }
      const band = i % 20 < 11, f = Math.min(9, (band ? 0.062 : 0.085) * Math.pow(rnd() + 1e-6, -1 / 1.32));
      list.push([f, v.x, v.y, v.z, rnd() * 99, rnd()]);
    }
    list.sort((x, y) => y[0] - x[0]);
    list.forEach((s, i) => {
      p.set([s[1], s[2], s[3]], i * 3);
      a.set([s[0], s[4], s[5], i], i * 4);
    });
    const g = new T2.BufferGeometry();
    g.setAttribute("position", new T2.BufferAttribute(p, 3));
    g.setAttribute("a", new T2.BufferAttribute(a, 4));
    const un = pick("uDis", "uT", "uSky", "uMoonDir", "uMoonR", "uSpace", "uPx", "uMW", "uPl", "uGain", "uEclipse", "uGiant", "uGC", "uAirV", "uTrail");
    const m = new T2.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T2.AdditiveBlending,
      uniforms: un,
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
      gl_FragColor=vec4(c*vC.a,1.);}`
    });
    const o = new T2.Points(g, m);
    o.frustumCulled = false;
    o.renderOrder = -9;
    scene.add(o);
    const K = 2600, seg = 22, tg = new T2.InstancedBufferGeometry(), tp = [], ti = [];
    for (let i = 0; i <= seg; i++) {
      tp.push(i / seg, -1, 0, i / seg, 1, 0);
      if (i < seg) {
        const k = i * 2;
        ti.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
      }
    }
    tg.setAttribute("position", new T2.Float32BufferAttribute(tp, 3));
    tg.setIndex(ti);
    tg.setAttribute("s", new T2.InstancedBufferAttribute(p.slice(0, K * 3), 3));
    tg.setAttribute("a", new T2.InstancedBufferAttribute(a.slice(0, K * 4), 4));
    tg.instanceCount = 0;
    const tm = new T2.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T2.DoubleSide,
      blending: T2.AdditiveBlending,
      uniforms: un,
      vertexShader: `attribute vec3 s;attribute vec4 a;uniform mat3 uSky;uniform float uTrail,uPx;varying vec4 vC;varying float vX;${VEIL}${starTint}
    void main(){float x=position.x,w=x*uTrail*(.62+.22*fract(a.y*3.7));vec3 k=${v3(POLE.toArray())};vec3 r=s*cos(w)+cross(k,s)*sin(w)+k*dot(k,s)*(1.-cos(w));
      vec3 d=r*uSky,q=cross(k,d);float ql=length(q);vec3 n=normalize(cross(d,q/max(ql,1e-3)));float f=min(a.x*uGain.x,3.);
      float wd=.00050+.00030*sqrt(f),px=2.2/(projectionMatrix[1][1]*uPx*900.),wk=max(wd,px);d=normalize(d+n*position.y*wk);
      gl_Position=(projectionMatrix*vec4(mat3(viewMatrix)*d,1.)).xyww;gl_Position.z*=.99999;vX=position.y;
      vec3 c=tint(a.z);float m=dot(c,vec3(.33));c=max(mix(vec3(m),c,1.25),0.);float e=veil(d);
      vC=vec4(c,min(f*f*.8+f*.35,1.25)*min(1.,wd/px*1.5)*e*smoothstep(0.,.18,uTrail)*pow(max(1.-x,0.),.75)*smoothstep(0.,.03,x+.004)*.40*mix(1.,.32,smoothstep(.24,.05,abs(dot(s,${v3(MWN)})))));}`,
      fragmentShader: `varying vec4 vC;varying float vX;void main(){float a=1.-vX*vX;gl_FragColor=vec4(vC.rgb*vC.a*a,1.);}`
    });
    const tr = new T2.Mesh(tg, tm);
    tr.frustumCulled = false;
    tr.renderOrder = -9;
    scene.add(tr);
    tr.onBeforeRender = () => {
      tg.instanceCount = U.uTrail.value > 1e-3 ? K : 0;
    };
    planets(scene);
    return o;
  }
  var ORBITS = [
    { az: 112, el: 27, T: 560, at: 0.42, r: 88e-4 },
    // the ringed one: crosses the front, low, right to left
    { az: -118, el: 58, T: 470, at: 0.16, r: 0.0128 },
    // the banded one: left, high over, down on the right
    { az: 66, el: 41, T: 690, at: 0.6, r: 88e-4 },
    // the rose one: round the back
    { az: -60, el: 47, T: 400, at: 0.84, r: 76e-4 }
    // the blue one: rises left of the moon, goes over the back
  ];
  for (const o of ORBITS) {
    const a = o.az * Math.PI / 180, e = o.el * Math.PI / 180;
    o.E = V(Math.sin(a), 0, -Math.cos(a));
    o.N = V(0, Math.sin(e), 0).addScaledVector(V(0, 1, 0).cross(o.E), Math.cos(e));
  }
  function planetPaths(t) {
    ORBITS.forEach((o, i) => {
      let u = t / o.T + o.at;
      u -= Math.floor(u);
      const f = u < 0.8 ? u / 0.8 * Math.PI : Math.PI * (1 + (u - 0.8) / 0.2), v = U.uPl.value[i], c = Math.cos(f), s = Math.sin(f);
      v.set(o.E.x * c + o.N.x * s, o.E.y * c + o.N.y * s, o.E.z * c + o.N.z * s, o.r);
    });
  }
  function planets(scene) {
    const g = new T2.InstancedBufferGeometry();
    g.setAttribute("position", new T2.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0], 3));
    g.setIndex([0, 1, 2, 1, 3, 2]);
    g.setAttribute("k", new T2.InstancedBufferAttribute(new Float32Array([0, 1, 2, 3]), 1));
    g.instanceCount = 4;
    const m = new T2.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T2.DoubleSide,
      blending: T2.CustomBlending,
      blendSrc: T2.OneFactor,
      blendDst: T2.OneMinusSrcAlphaFactor,
      uniforms: pick("uPlQ", "uDis", "uT", "uMoonDir", "uMoonR", "uSpace", "uPl", "uGain", "uEclipse", "uGiant", "uGC", "uAirV", "uPal"),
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
      gl_FragColor=vec4(c,al);}`
    });
    const o = new T2.Mesh(g, m);
    o.frustumCulled = false;
    o.renderOrder = -8.5;
    scene.add(o);
    return o;
  }
  function shooting(scene) {
    const N = 160, seg = 28, g = new T2.InstancedBufferGeometry(), tp = [], ti = [];
    for (let i = 0; i <= seg; i++) {
      tp.push(i / seg, -1, 0, i / seg, 1, 0);
      if (i < seg) {
        const k = i * 2;
        ti.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
      }
    }
    g.setAttribute("position", new T2.Float32BufferAttribute(tp, 3));
    g.setIndex(ti);
    g.instanceCount = 0;
    const at = {};
    for (const [k, n] of [["A", 4], ["B", 4], ["P", 4]]) {
      at[k] = new T2.InstancedBufferAttribute(new Float32Array(N * n), n);
      at[k].setUsage(T2.DynamicDrawUsage);
      g.setAttribute(k, at[k]);
    }
    const age = new Float32Array(N).fill(99), dur = new Float32Array(N).fill(1), tra = new Float32Array(N), un = { uS: { value: 0 }, ...pick("uPx") };
    const m = new T2.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T2.AdditiveBlending,
      side: T2.DoubleSide,
      uniforms: un,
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
      c*=env;c+=vH*vB.y*exp(-y*y*5.)*.085*smoothstep(.1,.35,x)*smoothstep(.98,.75,x);gl_FragColor=vec4(c*vB.x*smoothstep(1.,.75,y),1.);}`
    });
    const o = new T2.Mesh(g, m);
    o.frustumCulled = false;
    o.renderOrder = -8;
    scene.add(o);
    let next = 5 + rnd() * 5, slot = 0, S2 = 0, sn = 0, was = 0;
    const R6 = V(), f = V(), x = V(), y = V(), up = V(0, 1, 0), fwd = V(0, 0.25, -1).normalize(), a = V(), b = V();
    const around = (c, r, w, out) => {
      x.crossVectors(c, up);
      if (x.lengthSq() < 1e-4) x.set(1, 0, 0);
      x.normalize();
      y.crossVectors(x, c);
      return out.copy(c).multiplyScalar(Math.cos(r)).addScaledVector(x, Math.sin(r) * Math.cos(w)).addScaledVector(y, Math.sin(r) * Math.sin(w)).normalize();
    };
    return {
      shower: 0,
      radiant: null,
      obj: o,
      avoid: null,
      // avoid: {d, r} a direction no meteor may cross
      near(p, q) {
        const A = this.avoid, v = this._n || (this._n = V());
        for (let i = 0; i <= 6; i++) if (v.copy(p).lerp(q, i / 6).normalize().dot(A.d) > Math.cos(A.r)) return true;
        return false;
      },
      fire(p, q, { dur: d = 0.95, bright = 1.1, tail = 0.3, width = 1, train = 0, hue = 0 } = {}) {
        const i = slot = (slot + 1) % N;
        at.A.setXYZW(i, ...a.copy(p).normalize().toArray(), S2);
        at.B.setXYZW(i, ...b.copy(q).normalize().toArray(), d);
        at.P.setXYZW(i, bright, tail, width, Math.min(7.9, train) + 8 * hue);
        for (const k in at) at[k].needsUpdate = true;
        age[i] = 0;
        dur[i] = d;
        tra[i] = train;
        g.instanceCount = N;
      },
      wild(slow) {
        const c = f.copy(fwd);
        c.y = Math.max(0.12, Math.min(0.8, c.y)) + 0.12;
        c.normalize();
        const e = this._e || (this._e = V());
        if (rnd() < 0.22) c.set(rnd() * 2 - 1, 0.35 + rnd() * 0.5, rnd() * 2 - 1).normalize();
        around(c, Math.sqrt(rnd()) * 0.42, rnd() * 6.283, e);
        e.y = Math.max(e.y, 0.24);
        e.normalize();
        const len = slow ? 0.55 + rnd() * 0.35 : 0.14 + rnd() * rnd() * 0.55, w = rnd() < 0.5 ? -0.25 - rnd() * 0.85 : Math.PI + 0.25 + rnd() * 0.85;
        const s = V().copy(e);
        const z = around(s, len, w, V());
        if (z.y < 0.07) {
          z.y = 0.07;
          z.normalize();
        }
        const q = rnd(), hue = q < 0.5 ? 0 : q < 0.72 ? 1 : q < 0.86 ? 2 : 3;
        slow ? this.fire(s, z, { dur: 3 + rnd() * 1.6, bright: 1.5, tail: 0.26, width: 1.9, train: 3.2 + rnd() * 1.5, hue: rnd() < 0.6 ? 1 : 2 }) : this.fire(s, z, { dur: 0.55 + len * 1.3 + rnd() * 0.35, bright: 0.4 + 0.95 * rnd() * rnd() + (len > 0.4 ? 0.25 : 0), tail: 0.28 + rnd() * 0.35, width: 0.7 + rnd() * 0.5, train: rnd() < 0.15 ? 1.2 : 0, hue });
      },
      update(dt, t, dir) {
        S2 += dt;
        if (S2 > 900) {
          const k2 = 600;
          S2 -= k2;
          for (let i = 0; i < N; i++) at.A.array[i * 4 + 3] -= k2;
          at.A.needsUpdate = true;
        }
        un.uS.value = S2;
        if (dir) fwd.copy(dir);
        let live = false;
        for (let i = 0; i < N; i++) {
          age[i] += dt;
          if (age[i] < dur[i] + tra[i] * 5) live = true;
        }
        g.instanceCount = live ? N : 0;
        if ((next -= dt) < 0) {
          this.n = (this.n || 0) + 1;
          next = 8 + rnd() * 12;
          this.wild(this.n % 6 === 3);
        }
        const k = this.shower;
        if (k > 0.01) {
          if (was <= 0.01) {
            if (this.radiant) R6.copy(this.radiant).normalize();
            else {
              R6.copy(fwd);
              R6.y = 0;
              if (R6.lengthSq() < 0.01) R6.set(0, 0, -1);
              R6.normalize().multiplyScalar(0.76);
              R6.y = 0.65;
              R6.normalize();
            }
            sn = 0.3;
          }
          if ((sn -= dt) < 0) {
            for (sn += (0.02 + rnd() * 0.085) / k; sn < 0; ) sn += 0.05;
            const w = rnd() < 0.8 ? -rnd() * Math.PI : rnd() * 6.283, r = 0.08 + rnd() * 0.8, len = 0.1 + 0.34 * r + rnd() * 0.22, e = around(R6, r, w, V()), z = around(R6, r + len, w, V());
            if (e.y > 0.08 && !(this.avoid && this.near(e, z))) {
              if (z.y < 0.04) {
                z.y = 0.04;
                z.normalize();
              }
              const big = rnd() < 0.1;
              this.fire(e, z, { dur: 1.25 + len * 2.2 + rnd() * 0.7 + (big ? 0.9 : 0), bright: (big ? 2.1 : 0.55 + 0.95 * rnd()) * Math.min(1, k * 1.4), tail: 0.42 + rnd() * 0.35, width: big ? 1.9 : 1 + rnd() * 0.5, train: big ? 2 : rnd() < 0.3 ? 0.5 : 0, hue: rnd() < 0.6 ? 0 : rnd() < 0.5 ? 1 : 3 });
            }
          }
        }
        was = k;
      }
    };
  }

  // src/world.js
  var T3 = THREE;
  var AIRU = ["uT", "uG0", "uG1", "uDis", "uFog", "uFogW", "uMoonDir", "uMoonI", "uTint", "uWisp", "uSnow"];
  var SHU = ["uSM", "uSMat", "uSMon"];
  var SHADOW = `uniform sampler2D uSM;uniform mat4 uSMat;uniform float uSMon;
#include <packing>
float moonShade(vec3 wp){if(uSMon<.5)return 1.;vec4 c=uSMat*vec4(wp,1.);vec3 q=c.xyz/c.w;if(any(lessThan(q.xy,vec2(0.)))||any(greaterThan(q.xy,vec2(1.)))||q.z>1.)return 1.;
 float s=0.;for(int i=0;i<4;i++){vec2 o=vec2(i<2?-1.:1.,(i==0||i==2)?-1.:1.)*.0011;s+=step(q.z-.004,unpackRGBAToDepth(texture2D(uSM,q.xy+o)));}
 return mix(1.,s*.25,smoothstep(.5,.42,max(abs(q.x-.5),abs(q.y-.5))));}`;
  var GROW = `float grow(vec2 p){float d=abs(p.x-pathX(p.y));float w=.42+.30*vn(p*.55);float g=mix(smoothstep(w,w+.75,d),1.,smoothstep(3.,9.,p.y));g=max(g,.16*step(.35,vn(p*2.3)));
 float e=pondE(p.x,p.y);g*=smoothstep(.880,.945,e);float sd=abs(p.x-streamX(p.y));g*=mix(1.,smoothstep(1.05,2.3,sd+(vn(p*1.3)-.5)*.7),smoothstep(-41.,-45.,p.y));float r=length(p);g*=1.-smoothstep(-3.,1.5,r-rimR(p.x,p.y)+vn(p*.8)*2.5);return g;}`;
  var EDGE = 3.2;
  function ground(scene) {
    const RN = 190, AN = 300, v = [], ix = [];
    const R6 = (i) => i < 170 ? i * 0.98 : 166.6 + Math.pow(i - 170, 1.35) * 0.62;
    for (let i = 0; i < RN; i++) for (let j = 0; j < AN; j++) {
      const a = j / AN * 6.283185, r = Math.min(R6(i), rimR(Math.sin(a), Math.cos(a)) + EDGE);
      const x = Math.sin(a) * r, z = Math.cos(a) * r;
      v.push(x, height(x, z), z);
      if (i < RN - 1) {
        const k = i * AN + j, l = i * AN + (j + 1) % AN;
        ix.push(k, k + AN, l, l, k + AN, l + AN);
      }
    }
    const g = new T3.BufferGeometry();
    g.setAttribute("position", new T3.Float32BufferAttribute(v, 3));
    g.setIndex(ix);
    g.computeVertexNormals();
    const m = new T3.ShaderMaterial({
      uniforms: pick(...AIRU, ...SHU, "uRing"),
      vertexShader: `varying vec3 wp,vN;void main(){wp=position;vN=normal;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,
      fragmentShader: `varying vec3 wp,vN;uniform vec4 uRing;${NOISE}${WORLD}${AIR}${SHADOW}${GRASS}${GROW}void main(){float k=gone(wp.xz);if(k>0.)discard;vec2 p=wp.xz;float D=distance(cameraPosition,wp);
      vec3 V=normalize(wp-cameraPosition);float back=pow(max(dot(V,uMoonDir),0.),3.);float f=mix(vn(p*9.),.5,smoothstep(10.,45.,D)),f2=mix(vn(p*2.7),vn(p*.9),smoothstep(25.,90.,D));float g=gust(p);float sh=moonShade(wp);
      float fr=smoothstep(8.,55.,D);vec3 turf=grassCol(mix(.30,.80,fr)*(.8+.35*f),p,f2,f,vn(p*.22+9.),back,g*fr,vn(p*.32+vec2(-uT*.55,uT*.18)),sh);
      vec3 n=normalize(vN);float ml=max(dot(n,normalize(vec3(uMoonDir.x,.45,uMoonDir.z))),0.);
      vec3 soil=mix(vec3(.013,.019,.025),vec3(.052,.064,.076),f*.5+f2*.5)*(.45+.9*ml)*mix(.4,1.,sh);soil*=.8+.4*vn(p*31.);
      float gr=grow(p);vec3 c=mix(soil,turf,smoothstep(.1,.75,gr));
      float steep=smoothstep(.80,.55,n.y);float st=fbm(vec2(atan(wp.x,wp.z)*60.,wp.y*1.1));vec3 rock=mix(vec3(.010,.013,.020),vec3(.075,.082,.095),st*st)*(.35+1.2*max(dot(n,uMoonDir),0.));c=mix(c,rock,steep);c=mix(c,vec3(.17,.215,.28)*(.8+.4*f),uSnow*.85*smoothstep(.55,.8,n.y));c+=wisp(wp)*.035;
      float wet=1.-smoothstep(POND_+.02,POND_+.16,wp.y);float e=pondE(p.x,p.y);if(e<1.2){c=mix(c,vec3(.006,.010,.013),wet*.85);}float sd2=abs(p.x-streamX(p.y));c=mix(c,vec3(.010,.013,.016)*(.6+.8*vn(p*6.)),(1.-smoothstep(.8,1.5,sd2))*smoothstep(-41.,-45.,p.y)*.8);
      c=air(c,wp,.0062);c+=ember(k);gl_FragColor=vec4(c,1.);}`.replace(/POND_/g, "(" + POND.toFixed(3) + ")")
    });
    const o = new T3.Mesh(g, m);
    o.frustumCulled = false;
    scene.add(o);
    return o;
  }
  function grass(scene, q) {
    const L2 = [{ n: 46e3, R: 8.5, S: 5, w: 66e-4, h: 1, lead: 0.72 }, { n: 44e3, R: 24, S: 4, w: 0.015, h: 1.06, lead: 0.78 }, { n: 46e3, R: 74, S: 2, w: 0.046, h: 1.15, lead: 0.85 }];
    const out = [];
    for (const l of L2) {
      const v = [], ix = [], S2 = l.S;
      for (let i = 0; i <= S2; i++) {
        const t = i / S2;
        if (i < S2) v.push(-1, t, 0, 1, t, 0);
        else v.push(0, 1, 0);
      }
      for (let i = 0; i < S2 - 1; i++) {
        const a = i * 2;
        ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
      ix.push((S2 - 1) * 2, (S2 - 1) * 2 + 1, S2 * 2);
      const n = l.n * q | 0, g = new T3.InstancedBufferGeometry();
      g.setAttribute("position", new T3.Float32BufferAttribute(v, 3));
      g.setIndex(ix);
      const o = new Float32Array(n * 2), r = new Float32Array(n * 4);
      for (let i = 0; i < n; i++) {
        o[i * 2] = rnd() * 2 * l.R;
        o[i * 2 + 1] = rnd() * 2 * l.R;
        r.set([rnd(), rnd() * 6.283, rnd(), rnd()], i * 4);
      }
      g.setAttribute("o", new T3.InstancedBufferAttribute(o, 2));
      g.setAttribute("r", new T3.InstancedBufferAttribute(r, 4));
      g.instanceCount = n;
      const uC = { value: new T3.Vector2() }, far = l.S === 2;
      const m = new T3.ShaderMaterial({
        side: T3.DoubleSide,
        uniforms: { ...pick(...AIRU, ...SHU, "uHorse", "uRing", "uLie"), uC },
        defines: { RR: l.R.toFixed(2), WIDE: (l.w / Math.sqrt(Math.max(q, 0.4))).toFixed(5), TALL: l.h.toFixed(3), ...far ? { FAR: 1 } : {} },
        vertexShader: `attribute vec2 o;attribute vec4 r;uniform vec2 uC;uniform vec4 uHorse,uRing;uniform float uLie;varying vec3 vC;varying float vK,vTip;${NOISE}${WORLD}${AIR}${SHADOW}${GRASS}${GROW}
      void main(){float t=position.y;vec2 p=uC+mod(o-uC,2.*RR)-RR;vec2 dc=abs(p-uC)/RR;float edge=1.-smoothstep(.78,.98,max(dc.x,dc.y));
        float gr=grow(p);vK=gone(p);if(gr*edge<.03||vK>.6){gl_Position=vec4(2.,2.,2.,1.);vC=vec3(0.);vTip=0.;return;}
        float clump=vn(p*.9+3.),patchy=vn(p*.22+9.),tallp=smoothstep(.52,.80,vn(p*.06+21.));
        float H=(.18+.25*r.x*r.x+.20*clump)*(.70+.6*patchy)*(1.+.55*tallp)*TALL*mix(.35,1.,gr)*edge;
        float cd=distance(cameraPosition,vec3(p.x,height(p)+.3,p.y));H*=smoothstep(.5,1.8,cd);
        float wid=WIDE*(1.-t*.65)*(.7+.6*r.z);vec2 f=vec2(cos(r.y),sin(r.y));float g=gust(p);
        float br=vn(p*.32+vec2(-uT*.55,uT*.18));float fl=sin(uT*(3.2+r.z*2.5)+r.y+dot(p,WD)*1.9);
        vec2 b=f*(.22+.30*r.z)+WD*(.10+.34*br+1.15*g)+vec2(-WD.y,WD.x)*(br-.5)*.25+f.yx*fl*(.035+.20*g);
        #ifndef FAR
        vec2 hd=vec2(sin(uHorse.z),cos(uHorse.z)),q=p-uHorse.xy;float al=clamp(dot(q,hd),-.75-.55*uLie,.85+.75*uLie);vec2 w=q-hd*al;float wl=length(w);b+=w/(wl+.05)*smoothstep(.62+.55*uLie,.1,wl)*(.8+1.6*uLie)*uHorse.w;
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
        fragmentShader: `varying vec3 vC;varying float vK,vTip;void main(){if(vK>0.&&vTip<min(vK*1.6,1.))discard;gl_FragColor=vec4(vC,1.);}`
      });
      const mesh = new T3.Mesh(g, m);
      mesh.frustumCulled = false;
      scene.add(mesh);
      out.push({ mesh, uC: uC.value, R: l.R, lead: l.lead, full: n });
    }
    return {
      parts: out,
      set visible(v) {
        out.forEach((p) => p.mesh.visible = v);
      },
      thin(k) {
        out.forEach((p) => p.mesh.geometry.instanceCount = p.full * k | 0);
      },
      follow(cam, fx, fz) {
        for (const p of out) p.uC.set(cam.x + fx * p.R * p.lead, cam.z + fz * p.R * p.lead);
      }
    };
  }
  var hash2 = (i, j, s) => {
    let h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ Math.imul(s, 1274126177);
    h = Math.imul(h ^ h >>> 13, 1274126177);
    return ((h ^ h >>> 16) >>> 0) / 4294967296;
  };
  var noise2 = (x, y, s) => {
    const i = Math.floor(x), j = Math.floor(y);
    let f = x - i, g = y - j;
    f = f * f * f * (f * (f * 6 - 15) + 10);
    g = g * g * g * (g * (g * 6 - 15) + 10);
    const a = hash2(i, j, s), b = hash2(i + 1, j, s), c = hash2(i, j + 1, s), d = hash2(i + 1, j + 1, s);
    return a + (b - a) * f + (c - a) * g + (a - b - c + d) * f * g;
  };
  function hills(scene) {
    const L2 = [{ R0: 520, R1: 900, H: 300, f: 52e-4, seed: 23, haze: 0.52, NA: 860, NR: 48, pk: 0.62 }];
    return L2.flatMap((l, li) => {
      const { R0, R1, H: H2, f, seed, haze, NA, NR } = l, v = new Float32Array((NA + 1) * (NR + 1) * 3), ix = [];
      const ridge = (x, z) => {
        let a = 0.5, w = 1, t = 0, X = x * f, Z = z * f;
        X += (noise2(X * 0.9 + 7, Z * 0.9, seed + 40) - 0.5) * 0.9;
        Z += (noise2(X * 0.9 - 5, Z * 0.9 + 3, seed + 41) - 0.5) * 0.9;
        for (let o = 0; o < 7; o++) {
          let n = 1 - Math.abs(2 * noise2(X, Z, seed + o) - 1);
          n *= n;
          n *= w;
          w = Math.min(1, Math.max(0, n * 1.9));
          t += n * a;
          a *= 0.56;
          const q = X * 2.07 + Z * 0.31;
          Z = Z * 2.07 - X * 0.31;
          X = q;
        }
        return t;
      };
      for (let i = 0; i <= NA; i++) {
        const a = i % NA / NA * 6.283185, sd = (a > Math.PI ? a - 6.283185 : a) * 57.2958, dd = (sd - 90 + 540) % 360 - 180, M = sd >= 0 ? smooth(0, 28, sd) : smooth(60, 105, -sd), TL = 0.45 + 0.55 * Math.exp(-(dd / 80) * (dd / 80)), sx = Math.sin(a), cz = -Math.cos(a), mass = noise2(sx * 1.9 + 9, cz * 1.9 + 9, seed + 60) * 0.65 + noise2(sx * 4.3 + 9, cz * 4.3 + 9, seed + 61) * 0.35;
        for (let j = 0; j <= NR; j++) {
          const jj = j / NR, u = jj < 0.84 ? jj / 0.84 * l.pk * 1.06 : l.pk * 1.06 + (jj - 0.84) / 0.16 * (1 - l.pk * 1.06), r = R0 + (R1 - R0) * u, x = sx * r, z = cz * r;
          const env2 = u < l.pk ? Math.pow(u / l.pk, 1.15) : Math.pow(1 - (u - l.pk) / (1 - l.pk), 0.8);
          const md = U.uMoonDir.value, mh = Math.hypot(md.x, md.z) || 1, nm = Math.max(0, (sx * md.x + cz * md.z) / mh), e = env2 * env2 * (3 - 2 * env2) * (1 - 0.46 * Math.pow(nm, 9));
          const y = -44 + M * (22 + H2 * TL * e * (0.68 + 0.5 * smooth(0.18, 0.86, mass)) * (0.42 + 0.85 * ridge(x, z)) + (ridge(x * 2.3 + 90, z * 2.3) - 0.35) * (li ? 13 : 5.5) * Math.min(1, u * 4));
          v.set([x, j === 0 ? -60 : y, z], (i * (NR + 1) + j) * 3);
          if (i < NA && j < NR) {
            const k = i * (NR + 1) + j;
            ix.push(k, k + 1, k + NR + 1, k + 1, k + NR + 2, k + NR + 1);
          }
        }
      }
      const g = new T3.BufferGeometry();
      g.setAttribute("position", new T3.BufferAttribute(v, 3));
      g.setIndex(ix);
      g.computeVertexNormals();
      const nn = g.attributes.normal;
      for (let j = 0; j <= NR; j++) {
        const b = NA * (NR + 1) + j;
        const m2 = V3(nn.getX(j) + nn.getX(b), nn.getY(j) + nn.getY(b), nn.getZ(j) + nn.getZ(b)).normalize();
        nn.setXYZ(j, m2.x, m2.y, m2.z);
        nn.setXYZ(b, m2.x, m2.y, m2.z);
      }
      if (nn.getY(NR * 4 + 9) < 0) for (let q = 0; q < nn.count; q++) nn.setXYZ(q, -nn.getX(q), -nn.getY(q), -nn.getZ(q));
      const m = new T3.ShaderMaterial({
        transparent: true,
        depthWrite: true,
        side: T3.DoubleSide,
        uniforms: { ...pick(...AIRU, "uSink"), uHz: { value: haze } },
        vertexShader: `uniform float uSink;varying vec3 wp,vN;void main(){vec3 q=position;q.y=mix(q.y,-60.+(q.y+60.)*.45,uSink);wp=q;vN=normal;gl_Position=projectionMatrix*viewMatrix*vec4(q-vec3(0.,110.,0.),1.);}`,
        fragmentShader: `varying vec3 wp,vN;uniform float uHz,uSnow;${NOISE}${WORLD}${AIR}void main(){float an=atan(wp.x,wp.z),R=length(wp.xz);float k=uDis.z*2.6-length(wp.xz-uDis.xy)+(fbm(vec2(an*40.,wp.y*.06))-.5)*170.;if(uDis.z>.01&&k>0.)discard;
        float a=1.;if(uDis.z>.01)a=smoothstep(-19.,-9.,wp.y+(vn(vec2(an*60.,4.))-.5)*5.);if(a<.02)discard;
        vec3 n=normalize(vN);float S=1./(1.+uHz*2.2);vec2 st=wp.xz*.16*S;
        // crags: folded noise in space, a little stretched down the slope
        vec3 q1=vec3(wp.x,wp.y*.55,wp.z)*.066*mix(1.,S,.45);q1+=(vec3(vn3(q1*.8+5.),vn3(q1*.8+15.),vn3(q1*.8+25.))-.5)*1.3;vec3 tg=vec3(cos(an),0.,-sin(an));vec3 e1=tg*.16,e2=vec3(0.,.16,0.);
        #define FOLD(p) (abs(vn3(p)-.5)*2.)
        float a0=FOLD(q1),b0=FOLD(q1*2.7+9.),c0=FOLD(q1*7.1+31.);float dx=(FOLD(q1+e1)-a0)*1.5+(FOLD(q1*2.7+9.+e1)-b0)*1.2+(FOLD(q1*7.1+31.+e1)-c0)*.7,dy=(FOLD(q1+e2)-a0)*.9+(FOLD(q1*2.7+9.+e2)-b0)*.7;
        float rib=1.-(a0*.5+b0*.3+c0*.2),led=b0;n=normalize(n+tg*dx*1.12+vec3(0.,1.,0.)*dy*.62);
        vec3 L=normalize(vec3(-.86,.40,-.10)+uMoonDir*.45);float d=dot(n,L),lit=smoothstep(-.05,.85,d);lit*=lit*.4+.6;
        float snow=smoothstep(.26,.52,normalize(vN).y*.62+n.y*.38+(vn(st*2.+20.)-.5)*.30-(rib-.5)*.55)*smoothstep(4.,34.,wp.y*S*1.3+(rib-.5)*22.);
        vec3 c=mix(vec3(.008,.013,.026),vec3(.034,.044,.066),rib);c=c*(.30+2.3*lit)+vec3(.006,.011,.023)*(.5+.5*n.y);
        c=mix(c,vec3(.120,.155,.220)*(.14+1.65*lit),snow*.80);
        vec2 dr=normalize(wp.xz);float ws=warmSide(wp.xz),ms=pow(max(dot(dr,normalize(uMoonDir.xz)),0.),4.);c+=vec3(.10,.035,.045)*ws*lit*.35;
        vec3 hz=mix(uFog,uFogW,ws*.8)+vec3(.05,.07,.10)*ms;float mist=exp(-max(wp.y+9.,0.)*mix(.085,.045,step(.3,uHz)))*(.82+.36*fbm(vec2(an*14.-uT*.004,wp.y*.05)));
        c=mix(c,vec3(.20,.25,.33)*(.25+1.2*lit),uSnow*.7*smoothstep(.2,.7,n.y));c=mix(c,hz*1.02,clamp(uHz+.22*smoothstep(430.,820.,R)+.17*ws+mist*.92,0.,1.));gl_FragColor=vec4(c,a);}`
      });
      const SN = 10, per = NR * 6, out = [];
      for (let k = 0; k < SN; k++) {
        const i0 = Math.floor(k * NA / SN), i1 = Math.floor((k + 1) * NA / SN), sg = new T3.BufferGeometry();
        sg.setAttribute("position", g.attributes.position);
        sg.setAttribute("normal", g.attributes.normal);
        sg.setIndex(ix.slice(i0 * per, i1 * per));
        const a = (i0 + i1) / 2 / NA * 6.283185, rm = (R0 + R1) / 2;
        sg.boundingSphere = new T3.Sphere(V3(Math.sin(a) * rm, H2 * 0.3, -Math.cos(a) * rm), Math.hypot((R1 - R0) / 2 + 12, R1 * 6.283185 / SN / 2 + 12, H2));
        const o = new T3.Mesh(sg, m);
        o.renderOrder = -5 - li;
        scene.add(o);
        out.push(o);
      }
      return out;
    });
  }
  var smooth = (a, b, x) => {
    x = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return x * x * (3 - 2 * x);
  };
  var V3 = (x, y, z) => new T3.Vector3(x, y, z);
  function lowCloud(scene) {
    const g = new T3.CircleGeometry(330, 64);
    g.rotateX(-Math.PI / 2);
    const m = new T3.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T3.DoubleSide,
      uniforms: pick(...AIRU, "uLow", "uHorse"),
      vertexShader: `varying vec3 wp;void main(){wp=position+vec3(0.,5.2,0.);gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,
      fragmentShader: `varying vec3 wp;uniform float uLow;${NOISE}${WORLD}${AIR}void main(){vec2 q=wp.xz*.021+vec2(-uT*.016,uT*.006);float w=fbm(q*.8+3.);float n=fbm(q+w*1.5),n2=fbm(q+w*1.5+normalize(uMoonDir.xz)*.13);float D=distance(wp,cameraPosition);
      float a=smoothstep(.40,.74,n+.16*uLow+.42*smoothstep(128.,150.,length(wp.xz)))*smoothstep(0.,2.6,wp.y-height(wp.xz))*smoothstep(325.,230.,length(wp.xz))*smoothstep(2.,14.,D)*smoothstep(1.,9.,cameraPosition.y-wp.y);if(a*uLow<.004)discard;
      float ws=warmSide(wp.xz-cameraPosition.xz),lit=clamp((n-n2)*3.6+.42,0.,1.);vec3 c=mix(uFog*.55,uFog*1.35,n)+uFogW*ws*.22+vec3(.34,.42,.56)*lit*.42*uMoonI;c=air(c,wp,.0040);gl_FragColor=vec4(c,a*.93*uLow);}`
    });
    const o = new T3.Mesh(g, m);
    o.renderOrder = 3;
    o.frustumCulled = false;
    o.visible = false;
    o.onBeforeRender = () => {
    };
    scene.add(o);
    return o;
  }
  function mistSea(scene) {
    const g = new T3.CircleGeometry(4e3, 96, 0);
    g.rotateX(-Math.PI / 2);
    const m = new T3.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: pick(...AIRU),
      vertexShader: `varying vec3 wp;void main(){wp=position+vec3(0.,-138.,0.);gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,
      fragmentShader: `varying vec3 wp;${NOISE}${WORLD}${AIR}void main(){float r=length(wp.xz);float k=uDis.z*5.2-length(wp.xz-uDis.xy)+(vn(wp.xz*.03)-.5)*90.;if(uDis.z>.01&&k>0.)discard;
      vec2 q=wp.xz*.011;float w=fbm(q+vec2(-uT*.010,uT*.004));float n=fbm(q*1.6+w*1.9+vec2(-uT*.016,0.)),n2=fbm(q*1.6+w*1.9+vec2(-uT*.016,0.)+normalize(uMoonDir.xz)*.16);float bil=smoothstep(.25,.72,n);vec2 d=normalize(wp.xz-cameraPosition.xz);float ms=pow(max(dot(d,normalize(uMoonDir.xz)),0.),6.),ws=warmSide(d);
      vec3 c=mix(uFog*.30,uFog*1.25,bil)+uFogW*ws*(.06+.34*bil)+vec3(.30,.38,.50)*(clamp((n-n2)*3.2+.22,0.,1.)*(.18+.5*ms)+ms*.22*bil)*uMoonI;float D=distance(wp,cameraPosition);
      c=mix(c,(mix(uFog,uFogW,ws*.8)+vec3(.05,.07,.10)*ms)*1.02,max(1.-exp(-D*.0012),smoothstep(700.,2600.,r)));float a=(uDis.z>.01?smoothstep(0.,-70.,k):1.)*(.62+.6*smoothstep(.2,.7,n));gl_FragColor=vec4(c,min(a+smoothstep(170.,320.,r),1.));}`
    });
    const o = new T3.Mesh(g, m);
    o.renderOrder = -4;
    o.frustumCulled = false;
    scene.add(o);
    return o;
  }
  function growTree(seed) {
    const P = [], N = [], I = [], tips = [], up = new T3.Vector3(0, 1, 0);
    let s = seed;
    const rn = () => (s = s * 16807 % 2147483647) / 2147483647;
    const seg = (a, b, r0, r1, k, pr) => {
      const d = b.clone().sub(a).normalize(), sd = pr ? pr[0].clone().addScaledVector(d, -pr[0].dot(d)).normalize() : new T3.Vector3().crossVectors(d, Math.abs(d.y) > 0.9 ? new T3.Vector3(1, 0, 0) : up).normalize(), t = new T3.Vector3().crossVectors(d, sd), o = P.length / 3;
      for (const [c, r, e1, e2] of [[a, r0, pr ? pr[0] : sd, pr ? pr[1] : t], [b, r1, sd, t]]) for (let i = 0; i < k; i++) {
        const q = i / k * 6.2832, n = e1.clone().multiplyScalar(Math.cos(q)).addScaledVector(e2, Math.sin(q));
        const rr = r * (1 + 0.12 * Math.sin(q * 3 + c.y * 4)) * (c.y < 0.5 ? 1 + (0.5 - c.y) * 0.9 : 1);
        P.push(c.x + n.x * rr, c.y + n.y * rr, c.z + n.z * rr);
        N.push(n.x, n.y, n.z);
      }
      for (let i = 0; i < k; i++) {
        const j = (i + 1) % k;
        I.push(o + i, o + j, o + k + i, o + j, o + k + j, o + k + i);
      }
      return [sd, t];
    };
    const grow = (p, d, len, r, lv) => {
      let a = p.clone(), dir = d.clone(), fr = null;
      const K = lv < 2 ? 5 : 3;
      for (let i = 0; i < K; i++) {
        dir.x += (rn() - 0.5) * 0.34;
        dir.y += (rn() - 0.4) * 0.26;
        dir.z += (rn() - 0.5) * 0.34;
        dir.normalize();
        const b = a.clone().addScaledVector(dir, len / K), r1 = r * 0.91;
        fr = seg(a, b, r, r1, lv < 1 ? 11 : lv < 2 ? 7 : 4, fr);
        r = r1;
        a = b;
        if (lv >= 3) tips.push(a.clone());
        if (lv >= 1 && i > 0 && lv < 4) {
          const q = dir.clone().applyAxisAngle(new T3.Vector3(rn() - 0.5, rn() - 0.5, rn() - 0.5).normalize(), 0.7 + rn() * 0.6);
          grow(a, q, len * (0.5 + rn() * 0.2), r * 0.55, lv + 1);
        }
      }
      if (lv < 3) {
        const k = lv < 1 ? 11 : lv < 2 ? 7 : 4, a1 = a.clone().addScaledVector(dir, r * 0.55), a2 = a.clone().addScaledVector(dir, r * 0.85);
        seg(a1, a2, r * 0.78, r * 0.05, k, seg(a, a1, r, r * 0.78, k, fr));
      }
      if (lv < 4) {
        const n = lv === 0 ? 5 : 2;
        for (let i = 0; i < n; i++) {
          const an = i / n * 6.28 + rn(), q = dir.clone().multiplyScalar(0.75).add(new T3.Vector3(Math.cos(an) * (lv ? 0.7 : 0.95), 0.28, Math.sin(an) * 0.8)).normalize();
          grow(a, q, len * (0.62 + rn() * 0.22), r * 0.66, lv + 1);
        }
      } else tips.push(a);
    };
    grow(new T3.Vector3(0, -0.3, 0), new T3.Vector3(-0.08, 1, 0.05).normalize(), 3, 0.42, 0);
    return { P, N, I, tips };
  }
  var TREES = [[7.4, -2.6, 1, 0], [-42, -22, 1.15, 2], [-4, -52, 0.95, 4.1], [27, -24, 1.1, 1.1], [-31, 17, 1.05, 3.1], [19, 36, 1.2, 5.2], [46, 6, 0.9, 0.4], [-64, -60, 1.25, 2.6], [74, -40, 1.15, 4.6], [-52, 62, 1.1, 1.7], [33, 72, 1, 3.8], [88, 30, 1.2, 5.6], [-92, -8, 1.15, 0.9], [24, -110, 1.1, 2.2], [-30, -106, 1, 5], [-6, 88, 1.15, 4.4], [60, -112, 0.95, 1.3]];
  function trees(scene, q) {
    const kinds = [growTree(7), growTree(4711)], un = { ...pick(...AIRU) };
    const sway = `vec3 sway(vec3 p,vec2 w){float k=max(p.y-1.8,0.);float g=gust(w);float s=sin(uT*.9+p.x*.6+p.z*.4+w.x)*.012+sin(uT*2.3+p.x*1.7)*.005*(1.+5.*g);p.xz+=WD*k*k*.0035*(g*1.8+.4*vn(vec2(uT*.5,p.y*.2)))*3.+vec2(s,s*.6)*k;return p;}`;
    const bark = new T3.ShaderMaterial({
      uniforms: un,
      vertexShader: `varying vec3 vN,wp;${NOISE}${WORLD}${sway}void main(){vN=mat3(modelMatrix)*normal;vec3 p=(modelMatrix*vec4(position,1.)).xyz;vec2 b=modelMatrix[3].xz;p-=modelMatrix[3].xyz;p=sway(p,b)+modelMatrix[3].xyz;wp=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
      fragmentShader: `varying vec3 vN,wp;${NOISE}${WORLD}${AIR}void main(){float k=gone(wp.xz);if(k>0.)discard;vec3 n=normalize(vN);float b=fbm(vec2(atan(n.x,n.z)*5.,wp.y*1.6)),fi=vn(vec2(atan(n.x,n.z)*17.,wp.y*5.));vec3 c=vec3(.012,.018,.026)*(.4+b+.4*fi);c+=vec3(.30,.39,.50)*pow(max(dot(n,uMoonDir),0.),1.2)*(.06+.30*b*fi)*uMoonI;c+=uFogW*max(dot(n,vec3(.55,0.,-.84)),0.)*.25;c=air(c,wp,.0062);c+=ember(k);gl_FragColor=vec4(c,1.);}`
    });
    const lp = [], li = [];
    for (let i = 0; i < 7; i++) {
      const t = i / 6, s = i % 2 ? 1 : -1, a = i === 6 ? 0 : s * (0.95 - t * 0.35), L2 = 0.46 - 0.1 * t, bx = 0.04 * s * (1 - t), by = t * 0.78, o = lp.length / 3, cx = Math.sin(a), cy = Math.cos(a), px = cy, py = -cx;
      const at = (l, w, z) => lp.push(bx + cx * l * L2 + px * w * L2, by + cy * l * L2 + py * w * L2, z);
      at(0, 0, 0);
      at(0.45, -0.27, 0.07);
      at(0.45, 0.27, 0.07);
      at(1, 0, -0.05);
      li.push(o, o + 1, o + 2, o + 1, o + 3, o + 2);
    }
    const leafM = (big) => new T3.ShaderMaterial({
      side: T3.DoubleSide,
      uniforms: { ...un },
      defines: { BIG: big.toFixed(2) },
      vertexShader: `attribute vec3 o;attribute vec4 r;uniform vec4 uTint;uniform float uSnow;varying vec3 vC;varying float vK;${NOISE}${WORLD}${AIR}${sway}
    mat3 rot(vec3 a,float t){float c=cos(t),s=sin(t);vec3 k=a*(1.-c);return mat3(a.x*k.x+c,a.x*k.y+a.z*s,a.x*k.z-a.y*s,a.y*k.x-a.z*s,a.y*k.y+c,a.y*k.z+a.x*s,a.z*k.x+a.y*s,a.z*k.y-a.x*s,a.z*k.z+c);}
    void main(){vec2 B=modelMatrix[3].xz;vec3 p=sway(mat3(modelMatrix)*o,B);float g=gust(B+o.xz);float fl=sin(uT*(3.+r.z*5.)+r.y)*(.12+.8*g)+sin(uT*1.3+r.y*2.)*.12;
      mat3 R=rot(normalize(vec3(r.x-.5,(r.z-.5)*.6,r.w-.5)+1e-3),r.y)*rot(vec3(0.,1.,0.),fl)*rot(vec3(1.,0.,0.),fl*.6+1.9);
      vec3 q=R*(position*(.30+.16*r.w)*BIG)*(1.-uSnow*step(.24,r.x)*.96); /* winter keeps only a little snow on the twigs */vec3 n=R*vec3(0.,0.,1.);vec3 wp=p+q+modelMatrix[3].xyz;vec3 ctr=normalize(o-vec3(0.,4.6,0.));
      vec3 V=normalize(wp-cameraPosition);float back=pow(max(dot(V,uMoonDir),0.),2.),df=abs(dot(n,uMoonDir)),ao=smoothstep(.8,3.6,length(o-vec3(0.,4.6,0.)));
      vec3 c=mix(vec3(.006,.018,.022),vec3(.024,.046,.034),r.x*ao)+vec3(.30,.42,.44)*df*ao*(.035+.18*back+.10*g+.10*max(dot(ctr,uMoonDir),0.))*uMoonI+uFogW*max(ctr.x*.55-ctr.z*.84,0.)*.10*ao;
      c=mix(c,(c*.5+dot(c,vec3(.3,.6,.1))*1.1)*uTint.rgb*(.75+.6*r.x),uTint.w);c=mix(c,c*.35+vec3(.20,.25,.32)*(.35+.65*ao)*(.4+.8*abs(n.y)),uSnow*.9);vK=gone(wp.xz);if(distance(p+modelMatrix[3].xyz,cameraPosition)<1.7)vK=1.;c=air(c,wp,.0062)+ember(vK);vC=c;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,
      fragmentShader: `varying vec3 vC;varying float vK;void main(){if(vK>0.)discard;gl_FragColor=vec4(vC,1.);}`
    });
    const mats = [leafM(1), leafM(2.1)];
    const NL = [3600 * Math.sqrt(q) | 0, 900];
    const K = kinds.map((k) => {
      const g = new T3.BufferGeometry();
      g.setAttribute("position", new T3.Float32BufferAttribute(k.P, 3));
      g.setAttribute("normal", new T3.Float32BufferAttribute(k.N, 3));
      g.setIndex(k.I);
      const o = new Float32Array(NL[0] * 3), r = new Float32Array(NL[0] * 4);
      for (let i = 0; i < NL[0]; i++) {
        const t = k.tips[rnd() * k.tips.length | 0], s = 0.4;
        o.set([t.x + (rnd() + rnd() - 1) * s, t.y + (rnd() + rnd() - 1) * s, t.z + (rnd() + rnd() - 1) * s], i * 3);
        r.set([rnd(), rnd() * 6.28, rnd(), rnd()], i * 4);
      }
      const A = new T3.InstancedBufferAttribute(o, 3), B = new T3.InstancedBufferAttribute(r, 4);
      const lg = NL.map((n) => {
        const l = new T3.InstancedBufferGeometry();
        l.setAttribute("position", new T3.Float32BufferAttribute(lp, 3));
        l.setIndex(li);
        l.setAttribute("o", A);
        l.setAttribute("r", B);
        l.instanceCount = n;
        l.boundingSphere = new T3.Sphere(new T3.Vector3(0, 4.8, 0), 7.5);
        return l;
      });
      g.boundingSphere = new T3.Sphere(new T3.Vector3(0, 4.5, 0), 7.5);
      return { g, lg };
    });
    const all = TREES.map(([x, z, s, a], i) => {
      const k = K[i % 2], G = new T3.Group();
      G.position.set(x, height(x, z) - 0.1, z);
      G.rotation.y = a;
      G.scale.setScalar(s);
      const t = new T3.Mesh(k.g, bark), l = [0, 1].map((j) => new T3.Mesh(k.lg[j], mats[j]));
      G.add(t, ...l);
      scene.add(G);
      G.updateMatrixWorld(true);
      G.matrixAutoUpdate = false;
      return { G, l, x, z, r: 0.55 * s };
    });
    return { all, base: { x: 7.4, z: -2.6 }, set visible(v) {
      all.forEach((t) => t.G.visible = v);
    }, lod(c, low) {
      for (const t of all) {
        const d = Math.hypot(c.x - t.x, c.z - t.z), near = d < (low ? 14 : 34);
        t.l[0].visible = near;
        t.l[1].visible = !near;
      }
    } };
  }
  function forest(scene, q) {
    const CW = 1024, CH = 512, cv = document.createElement("canvas");
    cv.width = CW;
    cv.height = CH;
    const cx = cv.getContext("2d", { willReadFrequently: true });
    let sd = 11;
    const rn = () => (sd = sd * 16807 % 2147483647) / 2147483647;
    cx.lineCap = "round";
    const line = (x, y, X, Y, w, b) => {
      cx.strokeStyle = `rgb(${b},${b},${b})`;
      cx.lineWidth = w;
      cx.beginPath();
      cx.moveTo(x, y);
      cx.lineTo(X, Y);
      cx.stroke();
    };
    const twig = (x, y, a, L2, d) => {
      const n2 = Math.max(7, L2 / 4.2 | 0);
      let X = x, Y = y, A = a;
      const pts = [[X, Y]];
      for (let k = 0; k < n2; k++) {
        const u = k / n2;
        X += Math.cos(A) * L2 / n2;
        Y += Math.sin(A) * L2 / n2;
        A += (rn() - 0.5) * 0.13;
        pts.push([X, Y]);
        for (let m2 = 0; m2 < 3; m2++) for (const sg of [-1, 1]) {
          const an = A + sg * (0.95 - 0.45 * u + (rn() - 0.5) * 0.35), l = (19 - 9 * u) * (0.7 + 0.5 * rn()), px2 = X - Math.cos(A) * rn() * L2 / n2, py = Y - Math.sin(A) * rn() * L2 / n2;
          line(px2, py, px2 + Math.cos(an) * l, py + Math.sin(an) * l, 1.7 + 0.5 * rn(), 70 + 150 * (0.3 * u + 0.7 * rn() * rn()) | 0);
        }
      }
      for (let k = 0; k < pts.length - 1; k++) line(...pts[k], ...pts[k + 1], (d ? 2.2 : 5.2) * (1 - k / pts.length) + 1, 74 + 26 * rn() | 0);
    };
    for (let k = 0; k < 25; k++) {
      const u = k / 25, x = 20 + u * 930, L2 = (1 - u * 0.84) * 240 * (0.8 + 0.34 * rn()) * Math.min(1, 0.45 + u * 5);
      for (const sg of [-1, 1]) twig(x + rn() * 16, CH / 2, sg * (1.02 - 0.34 * u + (rn() - 0.5) * 0.22), L2, 1);
    }
    twig(4, CH / 2, 0, 1e3, 0);
    const im0 = cx.getImageData(0, 0, CW, CH), px = new Uint8Array(CW * CH * 4);
    for (let k = 0; k < CW * CH; k++) {
      const A = im0.data[k * 4 + 3], b = A > 8 ? im0.data[k * 4] : 96, o = ((CH - 1 - (k / CW | 0)) * CW + k % CW) * 4;
      px[o] = px[o + 1] = px[o + 2] = b;
      px[o + 3] = A;
    }
    const tx = new T3.DataTexture(px, CW, CH, T3.RGBAFormat);
    tx.generateMipmaps = true;
    tx.minFilter = T3.LinearMipmapLinearFilter;
    tx.magFilter = T3.LinearFilter;
    tx.anisotropy = 4;
    tx.needsUpdate = true;
    const v = [], n = [], uv = [], ix = [];
    const quad = (a, b, c, d, N, us) => {
      const o = v.length / 3;
      v.push(...a, ...b, ...c, ...d);
      for (let k = 0; k < 4; k++) n.push(...N);
      uv.push(us[0], us[2], us[1], us[2], us[0], us[3], us[1], us[3]);
      ix.push(o, o + 1, o + 2, o + 1, o + 3, o + 2);
    };
    {
      const K = 6, o = v.length / 3;
      for (let k = 0; k <= K; k++) {
        const a = k / K * 6.2832;
        v.push(Math.cos(a) * 0.013, -0.03, Math.sin(a) * 0.013, Math.cos(a) * 3e-3, 0.97, Math.sin(a) * 3e-3);
        n.push(Math.cos(a), 0, Math.sin(a), Math.cos(a), 0, Math.sin(a));
        uv.push(-1, 0, -1, 1);
      }
      for (let k = 0; k < K; k++) ix.push(o + k * 2, o + k * 2 + 1, o + k * 2 + 2, o + k * 2 + 1, o + k * 2 + 3, o + k * 2 + 2);
    }
    const LV = 21;
    for (let l = 0; l < LV; l++) {
      const t = l / (LV - 1), y = 0.06 + 0.895 * Math.pow(t, 0.94), R6 = 0.262 * Math.pow(1 - t, 0.78) + 0.024, m2 = Math.round(6.4 - 2.6 * t);
      for (let k = 0; k < m2; k++) {
        const a = (k + rn() * 0.55) / m2 * 6.2832 + l * 1.35, r = R6 * (0.8 + 0.42 * rn()), ca = Math.cos(a), sa = Math.sin(a), lift = 0.34 * t - 0.3 * (1 - t) + (rn() - 0.5) * 0.12, w = r * 0.74 + 0.012, rl = (rn() - 0.5) * 0.9, yb = y + (rn() - 0.5) * 0.022;
        let px2 = 0, pz = 0, py = yb;
        for (let s = 0; s < 2; s++) {
          const u1 = (s + 1) / 2, X = ca * r * u1, Z = sa * r * u1, Y = yb + r * (lift * u1 + (s ? 0.16 : -0.02) * u1 * (1 - t)), w0 = w * (s ? 0.95 : 0.55), w1 = w * (s ? 0.42 : 0.95), sx = -sa, sz = ca, dp = 0.1 * r;
          for (let c = 0; c < 3; c++) {
            const ro = rl + c * 1.0472, co = Math.cos(ro), si = Math.sin(ro), sl = lift, ux = -ca * sl, uz = -sa * sl, ul = Math.hypot(1, sl), ax = sx * co + ux / ul * si, ay = si / ul, az = sz * co + uz / ul * si, sag = Math.abs(si) * 0.22, o0 = w0 * 0.5, o1 = w1 * 0.5, f = c ? 0.86 : 1;
            const nx = -sx * si + ux / ul * co, ny = co / ul, nz = -sz * si + uz / ul * co, fl = ny < 0 ? -1 : 1;
            quad([px2 + ax * o0 * f, py + ay * o0 * f - sag * o0, pz + az * o0 * f], [X + ax * o1 * f, Y + ay * o1 * f - sag * o1, Z + az * o1 * f], [px2 - ax * o0 * f, py - ay * o0 * f - sag * o0, pz - az * o0 * f], [X - ax * o1 * f, Y - ay * o1 * f - sag * o1, Z - az * o1 * f], [nx * fl * 0.5 + ca * 0.5, Math.max(0.2, ny * fl), nz * fl * 0.5 + sa * 0.5], [s / 2, u1, 0, 1]);
          }
          px2 = X;
          py = Y;
          pz = Z;
        }
      }
    }
    const g = new T3.BufferGeometry();
    g.setAttribute("position", new T3.Float32BufferAttribute(v, 3));
    g.setAttribute("normal", new T3.Float32BufferAttribute(n, 3));
    g.setAttribute("uv", new T3.Float32BufferAttribute(uv, 2));
    g.setIndex(ix);
    const m = new T3.ShaderMaterial({
      side: T3.DoubleSide,
      alphaToCoverage: true,
      uniforms: { ...pick(...AIRU, "uHorse"), tS: { value: tx } },
      vertexShader: `uniform vec4 uHorse;varying vec3 vN,wp;varying vec2 vU;varying float vY,vE,vR;${NOISE}${WORLD}void main(){vU=uv;vec2 ic=instanceMatrix[3].xz;vR=h21(floor(ic*7.));vE=length(position.xz);vec4 p=instanceMatrix*vec4(position,1.);float H=p.y-instanceMatrix[3].y;float gs=gust(ic);p.xz+=WD*H*H*.0011*(gs*2.+.5*sin(uT*.8+ic.x));p.y+=vE*sin(uT*1.3+position.y*40.+ic.x)*(.05+.35*gs);
      // boughs bend aside from the line between you and the horse
      vec2 cm=cameraPosition.xz,ch=uHorse.xy-cm;float L=length(ch);if(L<40.){vec2 d=ch/max(L,.01),q=vec2(-d.y,d.x);float sd=dot(ic-cm,q)>=0.?1.:-1.,Rt=length(instanceMatrix[1].xyz)*.22,ci=dot(ic-cm,d),cs=abs(dot(ic-cm,q)),ov=clamp((1.5+Rt*1.05-cs)/Rt,0.,1.)*smoothstep(-Rt-2.,-.5,ci)*smoothstep(L+Rt*.4,L-1.5,ci);p.xz=ic+(p.xz-ic)*mix(1.,.46,ov*ov*(3.-2.*ov));float al=dot(p.xz-cm,d),s=dot(p.xz-cm,q)*sd;float w=mix(1.25,.95,smoothstep(0.,L,al))+(uv.x<0.?.45:0.),wk=smoothstep(-2.2,-.2,al)*smoothstep(L+.7,L-.9,al)*smoothstep(cameraPosition.y+7.,cameraPosition.y+3.,p.y);p.xz+=q*sd*max(w-s,0.)*.97*wk;}
      vN=normalize(mat3(instanceMatrix)*normal);vY=position.y;wp=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
      fragmentShader: `varying vec3 vN,wp;varying vec2 vU;varying float vY,vE,vR;uniform sampler2D tS;uniform float uSnow;${NOISE}${WORLD}${AIR}void main(){float k=gone(wp.xz);if(k>0.)discard;float D=distance(wp,cameraPosition);vec4 t=vec4(.35,.35,.35,1.);if(vU.x>=0.){t=texture2D(tS,vU);float a=t.a*(1.+.9*smoothstep(8.,60.,D));a=clamp((a-.40)/max(fwidth(a)*1.3,.02)+.5,0.,1.);if(a<.02)discard;t.a=a;}
      vec3 n=normalize(vN);float inn=smoothstep(.0,.20*(1.05-vY),vE);float f=t.r*t.r;vec3 c=mix(vec3(.0016,.0050,.0070),mix(vec3(.005,.017,.019),vec3(.009,.019,.015),vR),inn)*(.30+1.25*f);
      float ml=pow(clamp(dot(n,normalize(uMoonDir+vec3(0.,.25,0.)))*.6+.4,0.,1.),2.);c+=vec3(.24,.33,.42)*ml*inn*inn*(.015+.17*f)*uMoonI;c+=vec3(.005,.009,.015)*max(n.y,0.)*inn;
      c=mix(c,vec3(.20,.25,.32)*(.3+.7*inn),uSnow*.75*(.35+.65*max(n.y,0.)));c=air(c,wp,.0062);c+=ember(k);gl_FragColor=vec4(c,t.a);}`
    });
    const P = [];
    let guard = 0;
    while (P.length < 240 && guard++ < 9e3) {
      const a = rnd() * 6.283, x = Math.sin(a), z = Math.cos(a);
      const open = Math.max(0, Math.cos(a - Math.PI - 0.12));
      if (rnd() < Math.pow(open, 0.35) * 1.15) continue;
      const r = rimR(x, z) - 4 - Math.pow(rnd(), 1.4) * 30;
      const X = x * r, Z = z * r;
      if (P.some((p) => Math.hypot(p[0] - X, p[1] - Z) < 3.9)) continue;
      P.push([X, Z, 5.5 + rnd() * 7.5]);
    }
    {
      const keep = [LOOKS.arch, LOOKS.moon, LOOKS.dark, Math.atan2(streamX(-149), -149)], near = (a) => keep.some((k) => {
        const d = Math.atan2(Math.sin(a - k), Math.cos(a - k));
        return Math.abs(d) < 0.17;
      });
      let made = 0, tries = 0;
      while (made < 30 && tries++ < 600) {
        const a = rnd() * 6.283, open = Math.max(0, Math.cos(a - Math.PI - 0.12));
        if (open < 0.25 || near(a)) continue;
        const x = Math.sin(a), z = Math.cos(a), R6 = rimR(x, z), cr = R6 - 5 - rnd() * 14, cx0 = x * cr, cz0 = z * cr;
        if (Math.abs(cx0 - pathX(cz0)) < 9) continue;
        made++;
        const n2 = 3 + (rnd() * 9 | 0), spread = 3 + n2 * 0.6;
        for (let k = 0; k < n2; k++) {
          const b = rnd() * 6.283, d = Math.sqrt(rnd()) * spread, X = cx0 + Math.sin(b) * d, Z = cz0 + Math.cos(b) * d, rr = Math.hypot(X, Z), aa = Math.atan2(X, Z);
          if (rr > rimR(X / rr, Z / rr) - 3.5 || near(aa) || Math.abs(X - pathX(Z)) < 6 || Math.abs(X - streamX(Z)) < 4 && Z < -40) continue;
          if (P.some((p) => Math.hypot(p[0] - X, p[1] - Z) < 3.3)) continue;
          P.push([X, Z, 5 + rnd() * 8 * (1 - d / spread * 0.5)]);
        }
      }
    }
    const SN = 12, sec = Array.from({ length: SN }, () => []);
    P.forEach((p) => sec[Math.floor((Math.atan2(p[0], p[1]) / 6.283185 + 0.5) * SN) % SN].push(p));
    const grp = new T3.Group(), M = new T3.Matrix4(), Q2 = new T3.Quaternion(), S2 = new T3.Vector3(), E = new T3.Euler();
    for (const G of sec) {
      if (!G.length) continue;
      const im2 = new T3.InstancedMesh(g, m, G.length);
      let cx2 = 0, cz = 0;
      G.forEach(([x, z, h], i) => {
        cx2 += x / G.length;
        cz += z / G.length;
        im2.setMatrixAt(i, M.compose(new T3.Vector3(x, height(x, z) - 0.3, z), Q2.setFromEuler(E.set((rnd() - 0.5) * 0.06, rnd() * 6, (rnd() - 0.5) * 0.06)), S2.set(h * 0.74, h, h * 0.74)));
      });
      let r = 0;
      G.forEach(([x, z, h]) => r = Math.max(r, Math.hypot(x - cx2, z - cz) + h));
      im2.boundingSphere = new T3.Sphere(new T3.Vector3(cx2, 4, cz), r + 3);
      grp.add(im2);
    }
    scene.add(grp);
    return { mesh: grp, spots: P.map((p) => ({ x: p[0], z: p[1], r: Math.max(0.7, p[2] * 0.13) })) };
  }
  function drift(scene) {
    const NL = 46, L2 = [];
    const g = new T3.BufferGeometry();
    g.setAttribute("position", new T3.Float32BufferAttribute([0, -0.5, 0, -0.3, 0, 0.08, 0.3, 0, 0.08, 0, 0.6, 0], 3));
    g.setIndex([0, 2, 1, 1, 2, 3]);
    const m = new T3.MeshBasicMaterial({ color: "#8fa79c", side: T3.DoubleSide });
    m.color.multiplyScalar(0.32);
    const im2 = new T3.InstancedMesh(g, m, NL);
    im2.frustumCulled = false;
    scene.add(im2);
    for (let i = 0; i < NL; i++) L2.push({ p: new T3.Vector3(0, -50, 0), v: new T3.Vector3(), q: new T3.Euler(rnd() * 6, rnd() * 6, rnd() * 6), w: new T3.Vector3(rnd() * 5 - 2, rnd() * 5 - 2, rnd() * 5 - 2), s: 0.07 + rnd() * 0.05, on: false });
    const N = 300, p = new Float32Array(N * 3), a = new Float32Array(N * 4);
    for (let i = 0; i < N; i++) {
      const fly = i < 70;
      p.set([rnd() * 24, fly ? 0.25 + rnd() * 1.2 : 0.2 + rnd() * 3.6, rnd() * 24], i * 3);
      a.set([fly ? 1 : 0, rnd() * 99, rnd(), rnd()], i * 4);
    }
    const pg = new T3.BufferGeometry();
    pg.setAttribute("position", new T3.BufferAttribute(p, 3));
    pg.setAttribute("a", new T3.BufferAttribute(a, 4));
    const uW = { value: 0 }, uRise = { value: 0 }, uC = { value: new T3.Vector3() };
    const pm = new T3.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T3.AdditiveBlending,
      uniforms: { ...pick("uT", "uG0", "uG1", "uDis", "uPx", "uSpace"), uW, uRise, uC },
      vertexShader: `attribute vec4 a;uniform float uPx,uW,uRise,uSpace;uniform vec3 uC;varying vec3 vC;${NOISE}${WORLD}
    void main(){vec3 p=position;float t=uT;if(a.x>.5){p+=vec3(sin(t*.31+a.y)*1.1+sin(t*.83+a.y*2.)*.35,sin(t*.53+a.y*3.)*.28,cos(t*.27+a.y*1.7)*1.);p.y+=uRise*(2.+a.z*5.);}
      else{p.x+=uW*(.5+.6*a.z);p.y+=sin(t*.4+a.y)*.25;p.z+=sin(t*.23+a.y*2.)*.4-uW*.06*a.w;}
      p.xz=uC.xz+mod(p.xz-uC.xz,24.)-12.;float ed=1.-smoothstep(.75,1.,max(abs(p.x-uC.x),abs(p.z-uC.z))/12.);
      p.y+=max(height(p.xz),-1.25);vec4 mv=viewMatrix*vec4(p,1.);float d=-mv.z;
      float bl=a.x>.5?pow(max(sin(t*(.55+a.z*.5)+a.y),0.),3.):.10+.22*gust(p.xz)+.06*sin(t+a.y);
      vC=(a.x>.5?vec3(1.,.78,.36)*2.2:vec3(.7,.82,1.)*.8)*max(bl,0.)*ed*smoothstep(.4,1.6,d)*step(gone(p.xz),0.);
      gl_Position=projectionMatrix*mv;gl_PointSize=uPx*(a.x>.5?34.:15.*(.5+a.w))/max(d,.5);}`,
      fragmentShader: `varying vec3 vC;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vC*(exp(-d*d*16.)+.16*exp(-d*d*3.5))*smoothstep(1.,.6,d),1.);}`
    });
    const pts = new T3.Points(pg, pm);
    pts.frustumCulled = false;
    scene.add(pts);
    const M = new T3.Matrix4(), Q2 = new T3.Quaternion(), S2 = new T3.Vector3();
    return { uRise, pts, im: im2, update(dt, wind, gustAt, cam, fx, fz) {
      uW.value += dt * (0.25 + wind * 3.2);
      uC.value.set(cam.x + fx * 8, cam.y, cam.z + fz * 8);
      for (let i = 0; i < NL; i++) {
        const l = L2[i];
        if (!l.on) {
          const gu = gustAt(cam.x, cam.z);
          if (rnd() < dt * gu * 0.8) {
            const s = rnd() * 12 - 6, f = 3 + rnd() * 9;
            l.p.set(cam.x + fx * f - WD[0] * 7 - fz * s * 0.6, 0, cam.z + fz * f - WD[1] * 7 + fx * s * 0.6);
            l.p.y = height(l.p.x, l.p.z) + 1.4 + rnd() * 3.4;
            l.v.set(3, 0, -1);
            l.on = true;
          }
        } else {
          const gu = gustAt(l.p.x, l.p.z);
          l.v.x += ((0.8 + gu * 5) * WD[0] + Math.sin(l.p.y * 3 + i) * 0.9 - l.v.x) * dt * 1.7;
          l.v.z += ((0.8 + gu * 5) * WD[1] + Math.cos(l.p.y * 2.3 + i) * 0.7 - l.v.z) * dt * 1.7;
          l.v.y += (-0.75 + gu * 0.9 * Math.sin(i + l.p.x) - l.v.y) * dt * 2.2;
          l.p.addScaledVector(l.v, dt);
          l.q.x += l.w.x * dt;
          l.q.y += l.w.y * dt;
          l.q.z += l.w.z * dt;
          if (l.p.y < height(l.p.x, l.p.z) + 0.12 || Math.hypot(l.p.x - cam.x, l.p.z - cam.z) > 22) {
            l.on = false;
            l.p.y = -50;
          }
        }
        im2.setMatrixAt(i, M.compose(l.p, Q2.setFromEuler(l.q), S2.setScalar(l.s * Math.min(1, Math.max(0, (Math.hypot(l.p.x - cam.x, l.p.y - cam.y, l.p.z - cam.z) - 3.2) / 4)))));
      }
      im2.instanceMatrix.needsUpdate = true;
      im2.visible = U.uDis.value.z < 0.5;
    } };
  }
  function flowers(scene, q) {
    const petal = () => {
      const v = [], ix = [], K = 5;
      for (let i = 0; i < K; i++) {
        const a = i / K * 6.283, b = a + 0.42, c = a - 0.42, o = v.length / 3;
        v.push(0, 0, 0, Math.cos(c) * 0.55, 0.18, Math.sin(c) * 0.55, Math.cos(b) * 0.55, 0.18, Math.sin(b) * 0.55, Math.cos(a), 0.3, Math.sin(a));
        ix.push(o, o + 1, o + 2, o + 1, o + 3, o + 2);
      }
      return [v, ix];
    };
    const spike = () => {
      const v = [], ix = [];
      for (let l = 0; l < 7; l++) for (let i = 0; i < 3; i++) {
        const a = i / 3 * 6.283 + l * 1.1, o = v.length / 3, y = -l * 1.15 + 1, r = 1.1 - Math.abs(l - 4) * 0.13;
        v.push(0, y, 0, Math.cos(a - 0.5) * r, y + 0.5, Math.sin(a - 0.5) * r, Math.cos(a + 0.5) * r, y + 0.5, Math.sin(a + 0.5) * r);
        ix.push(o, o + 1, o + 2);
      }
      return [v, ix];
    };
    const make = ([v, ix], n, R6, kind) => {
      const g = new T3.InstancedBufferGeometry();
      g.setAttribute("position", new T3.Float32BufferAttribute(v, 3));
      g.setIndex(ix);
      const o = new Float32Array(n * 4);
      for (let i = 0; i < n; i++) o.set([rnd() * 2 * R6, rnd() * 2 * R6, rnd(), rnd()], i * 4);
      g.setAttribute("o", new T3.InstancedBufferAttribute(o, 4));
      g.instanceCount = n;
      const uC = { value: new T3.Vector2() };
      const m = new T3.ShaderMaterial({
        side: T3.DoubleSide,
        uniforms: { ...pick(...AIRU, "uHorse", "uBloom"), uC },
        defines: { RR: R6.toFixed(2), KIND: kind },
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
        fragmentShader: `varying vec3 vC;void main(){gl_FragColor=vec4(vC,1.);}`
      });
      const me = new T3.Mesh(g, m);
      me.frustumCulled = false;
      scene.add(me);
      return { me, uC: uC.value, R: R6 };
    };
    const P = [make(petal(), 2600 * q | 0, 17, 0), make(spike(), 3e3 * q | 0, 19, 1)];
    return { set visible(v) {
      P.forEach((p) => p.me.visible = v);
    }, follow(cam, fx, fz) {
      for (const p of P) p.uC.set(cam.x + fx * p.R * 0.8, cam.z + fz * p.R * 0.8);
    } };
  }
  var Wind = class {
    constructor() {
      this.g = [U.uG0.value, U.uG1.value];
      this.next = 3.5;
      this.k = 0;
      this.breeze = 0.3;
      this.ref = 0;
    }
    // ref: how far along the wind the viewer stands
    blow(strength = 0.9, width = 9, from = -26) {
      const g = this.g[this.k++ % 2];
      g.set(this.ref + from, width, strength, rnd() * 50);
      g.v = 8.5 + strength * 3;
    }
    at(x, z) {
      const s = x * WD[0] + z * WD[1];
      let o = 0;
      for (const g of this.g) {
        if (g.z < 1e-3) continue;
        const d = g.x - s;
        o += g.z * Math.min(1, Math.max(0, (d + 2.5) / 4)) * Math.exp(-Math.max(d, 0) / g.y);
      }
      return o;
    }
    update(dt, t) {
      this.breeze = 0.28 + 0.16 * Math.sin(t * 0.23) + 0.1 * Math.sin(t * 0.61 + 2);
      for (const g of this.g) if (g.z > 0) {
        g.x += (g.v || 10) * dt;
        if (g.x > this.ref + 80) g.z = 0;
      }
      if (t > this.next) {
        this.blow(0.45 + rnd() * 0.65, 5 + rnd() * 8);
        this.next = t + 9 + rnd() * 12;
      }
    }
  };

  // src/props.js
  var T4 = THREE;
  var AIRU2 = ["uT", "uG0", "uG1", "uDis", "uFog", "uFogW", "uMoonDir", "uMoonI", "uSM", "uSMat", "uSMon", "uTint", "uWisp", "uSnow"];
  var solid = (kind, extra = {}) => new T4.ShaderMaterial({
    uniforms: { ...pick(...AIRU2), uGlow: { value: 0 }, ...extra },
    defines: { KIND: kind },
    vertexShader: `varying vec3 vN,wp,vL;varying float vS;void main(){mat4 M=modelMatrix;vS=1.;
    #ifdef USE_INSTANCING
    M=modelMatrix*instanceMatrix;vS=fract(dot(instanceMatrix[3].xyz,vec3(1.7,2.3,3.1)));
    #endif
    vN=normalize(mat3(M)*(normal/vec3(dot(M[0],M[0]),dot(M[1],M[1]),dot(M[2],M[2]))));vL=position;wp=(M*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,
    fragmentShader: `varying vec3 vN,wp,vL;varying float vS;uniform float uGlow;${NOISE}${WORLD}${AIR}${GRASS}${SHADOW}void main(){float k=gone(wp.xz);if(k>0.)discard;vec3 n=normalize(vN);
    #if KIND==0
    vec3 q=wp*1.;float a=fbm3(q*2.3),b=vn3(q*9.),d=vn3(q*27.);vec3 g3=vec3(vn3(q*11.+vec3(.1,0.,0.))-vn3(q*11.-vec3(.1,0.,0.)),vn3(q*11.+vec3(0.,.1,0.))-vn3(q*11.-vec3(0.,.1,0.)),vn3(q*11.+vec3(0.,0.,.1))-vn3(q*11.-vec3(0.,0.,.1)));vec3 g4=vec3(vn3(q*39.+vec3(.2,0.,0.))-vn3(q*39.-vec3(.2,0.,0.)),vn3(q*39.+vec3(0.,.2,0.))-vn3(q*39.-vec3(0.,.2,0.)),vn3(q*39.+vec3(0.,0.,.2))-vn3(q*39.-vec3(0.,0.,.2)));float fine=smoothstep(26.,5.,distance(cameraPosition,wp));n=normalize(n-g3*.62-g4*.55*fine);
    vec3 base=mix(vec3(.055,.060,.068),vec3(.15,.155,.16),a)*(.65+.35*b+.25*d)*(.8+.4*vS);float li=smoothstep(.56,.70,vn3(q*3.3+7.))*smoothstep(-.2,.6,n.y+.3);base=mix(base,vec3(.095,.115,.085)*(.7+.6*d),li*.8);base=mix(base,vec3(.020,.040,.026)*(.6+b),smoothstep(.35,.9,n.y)*smoothstep(.45,.62,vn3(q*1.9+3.))*.8);
    #else
    vec3 q=vL;float gr=vn(vec2(q.x*2.2+q.y*31.+vS*9.,q.y*3.+q.z*37.)),g2=vn(vec2(q.x*7.,q.y*90.+q.z*70.));vec3 base=mix(vec3(.060,.056,.054),vec3(.17,.165,.16),gr*.65+g2*.35);base*=.75+.4*vn3(q*3.);
    #endif
    float sh=moonShade(wp);float gy=wp.y-height(wp.xz);float ao=smoothstep(-.1,.75,gy)*.6+.4;float m=max(dot(n,uMoonDir),0.);
    vec3 sky=uFog*1.5+vec3(.02,.03,.045);vec3 c=base*(sky*(.75+.45*n.y)*ao*2.7+vec3(.42,.54,.74)*smoothstep(.2,.95,n.y)*.42*ao+vec3(.72,.92,1.18)*m*.92*mix(.35,1.,sh)*uMoonI+uFogW*max(dot(n,normalize(vec3(.55,.1,-.84))),0.)*1.3);
    vec3 V=normalize(cameraPosition-wp);float fr=pow(1.-max(dot(n,V),0.),4.);c+=vec3(.30,.40,.55)*fr*smoothstep(-.2,.6,dot(n,uMoonDir))*.16*uMoonI;
    #if KIND==0
    if(uGlow>.001){vec3 an=abs(n);vec2 u=(an.z>an.x?wp.xy:wp.zy)*1.0;for(int L=0;L<2;L++){float z=L==0?3.1:7.3;vec2 gu=u*z+float(L)*7.,gi=floor(gu);float hs=h21(gi),h2=h21(gi+5.3);float sd=length((fract(gu)-.5-(vec2(h21(gi+3.),h21(gi+8.))-.5)*.5)/z);c+=vec3(.55,.74,1.10)*(.5+.5*h2)*step(L==0?.80:.86,hs)*(exp(-sd*sd*(L==0?5200.:15000.))*1.1+exp(-sd*sd*520.)*.05)*uGlow*(.75+.35*sin(uT*1.2+hs*40.))*smoothstep(.15,.8,gy);}float ve=abs(fbm(u*1.3+3.)-.5);c+=vec3(.16,.34,.70)*exp(-ve*ve*16000.)*uGlow*.055*smoothstep(.15,.8,gy);}
    #endif
    c=mix(c,vec3(.24,.30,.38),uSnow*smoothstep(.35,.8,n.y)*.9);c+=base*wisp(wp)*1.1;c=air(c,wp,.0062);c+=ember(k);gl_FragColor=vec4(c,1.);}`
  });
  function rock(seg, box3, rough, seed) {
    const g = new T4.SphereGeometry(1, seg, Math.round(seg * 0.72)), p = g.attributes.position, h = (x, y, z) => {
      const s = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719 + seed * 5.1) * 43758.5453;
      return s - Math.floor(s);
    };
    const n3 = (x, y, z) => {
      const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), f = x - i, g2 = y - j, e = z - k, s = (t) => t * t * (3 - 2 * t), L2 = (a, b, t) => a + (b - a) * t;
      const u = s(f), v = s(g2), w = s(e);
      return L2(L2(L2(h(i, j, k), h(i + 1, j, k), u), L2(h(i, j + 1, k), h(i + 1, j + 1, k), u), v), L2(L2(h(i, j, k + 1), h(i + 1, j, k + 1), u), L2(h(i, j + 1, k + 1), h(i + 1, j + 1, k + 1), u), v), w);
    };
    for (let i = 0; i < p.count; i++) {
      let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const r = 1 + (n3(x * 1.4 + 9, y * 1.4, z * 1.4) - 0.5) * rough * 1.6 + (n3(x * 3.6, y * 3.6 + 5, z * 3.6) - 0.5) * rough * 0.7;
      const e = (v) => Math.sign(v) * Math.pow(Math.abs(v), box3);
      const l = Math.max(Math.abs(e(x)), Math.abs(e(y)), Math.abs(e(z)), 1e-4), L2 = Math.hypot(e(x), e(y), e(z));
      const k = r / (L2 * 0.35 + l * 0.65);
      p.setXYZ(i, e(x) * k, e(y) * k, e(z) * k);
    }
    const idx = g.index.array, key = /* @__PURE__ */ new Map(), map = [];
    for (let i = 0; i < p.count; i++) {
      const s = [p.getX(i), p.getY(i), p.getZ(i)].map((v) => Math.round(v * 400)).join();
      if (!key.has(s)) key.set(s, i);
      map.push(key.get(s));
    }
    for (let i = 0; i < idx.length; i++) idx[i] = map[idx[i]];
    g.computeVertexNormals();
    return g;
  }
  var M4 = (x, y, z, rx, ry, rz, sx, sy, sz) => new T4.Matrix4().compose(new T4.Vector3(x, y, z), new T4.Quaternion().setFromEuler(new T4.Euler(rx, ry, rz)), new T4.Vector3(sx, sy, sz));
  var inst = (g, m, L2) => {
    const o = new T4.InstancedMesh(g, m, L2.length);
    L2.forEach((x, i) => o.setMatrixAt(i, x));
    o.computeBoundingSphere();
    return o;
  };
  var box = (L2) => {
    const P = [], N = [], I = [];
    for (const [x, y, z, sx, sy, sz, rz = 0] of L2) {
      const g2 = new T4.BoxGeometry(sx, sy, sz, 6, 1, 1), p = g2.attributes.position, n = g2.attributes.normal, o = P.length / 3, c = Math.cos(rz), s = Math.sin(rz), j = rnd() * 9;
      for (let i = 0; i < p.count; i++) {
        let a = p.getX(i), b = p.getY(i) + Math.sin(p.getX(i) * 2.1 + j) * 0.01, e = p.getZ(i) + Math.sin(p.getX(i) * 1.7 + j * 2) * 8e-3;
        P.push(x + a * c - b * s, y + a * s + b * c, z + e);
        N.push(n.getX(i) * c - n.getY(i) * s, n.getX(i) * s + n.getY(i) * c, n.getZ(i));
      }
      for (const i of g2.index.array) I.push(o + i);
    }
    const g = new T4.BufferGeometry();
    g.setAttribute("position", new T4.Float32BufferAttribute(P, 3));
    g.setAttribute("normal", new T4.Float32BufferAttribute(N, 3));
    g.setIndex(I);
    return g;
  };
  function props(scene, q) {
    const all = [], add = (o) => {
      scene.add(o);
      all.push(o);
      return o;
    }, stone = solid(0), wood = solid(1), runes = solid(0), archM = solid(0), hits = [];
    const R6 = [rock(14, 0.42, 0.2, 1), rock(14, 0.36, 0.24, 2), rock(14, 0.5, 0.3, 3)], mono = rock(34, 0.66, 0.2, 11), mono2 = rock(34, 0.74, 0.24, 23), vous = rock(16, 0.3, 0.12, 31);
    const gx = GATE.x, gz = GATE.z, W = [[], [], []], wallZ = (s) => gz + 1.6 * Math.sin(s * 0.1) + s * s * 35e-4;
    const half = 1.95;
    for (const side of [-1, 1]) {
      const len = side < 0 ? 19 : 24;
      for (let s = half + 0.75; s < len; s += 0.4) {
        const pr = Math.min(1, (len - s) / 8) * (0.94 + 0.1 * Math.sin(s * 0.9 + side));
        const n2 = Math.max(1, Math.round(6 * pr));
        if (s > len - 6 && rnd() < 0.25) continue;
        const x = gx + side * s, z = wallZ(s), by = height(x, z), dx = 0.4, dz = wallZ(s + 0.2) - wallZ(s - 0.2), ya = -Math.atan2(dz, dx * side * 1);
        for (let k = 0; k < n2; k++) W[rnd() * 3 | 0].push(M4(x + (k % 2 ? 0.2 : 0) + (rnd() - 0.5) * 0.05, by + 0.03 + k * 0.158 + (rnd() - 0.5) * 0.02, z + (rnd() - 0.5) * 0.05, (rnd() - 0.5) * 0.08, ya + (rnd() - 0.5) * 0.12, (rnd() - 0.5) * 0.07, 0.225 + rnd() * 0.055, 0.098 + rnd() * 0.022, 0.27 - k * 0.012 + rnd() * 0.04));
        if (n2 >= 4) for (let c = 0; c < 3; c++) {
          const hh = 0.085 + rnd() * rnd() * 0.1;
          W[rnd() * 3 | 0].push(M4(x + c * 0.134 + (rnd() - 0.5) * 0.03, by + 0.02 + n2 * 0.158 + hh * 0.55, z + (rnd() - 0.5) * 0.04, (rnd() - 0.5) * 0.14, ya + (rnd() - 0.5) * 0.2, side * 0.34 + (rnd() - 0.5) * 0.22, 0.066 + rnd() * 0.03, hh, 0.22 + rnd() * 0.05));
        }
      }
      for (let i = 0; i < 9; i++) {
        const s = len - 3 + rnd() * 6, x = gx + side * s, z = wallZ(Math.min(s, len)) + (rnd() - 0.5) * 3;
        W[rnd() * 3 | 0].push(M4(x, height(x, z) + 0.03, z, rnd(), rnd() * 6, rnd(), 0.2 + rnd() * 0.12, 0.12 + rnd() * 0.08, 0.2));
      }
      for (let s = half + 1; s < len - 4; s += 1.1) hits.push({ x: gx + side * s, z: wallZ(s), r: 0.95 });
    }
    W.forEach((L2, i) => add(inst(R6[i], stone, L2)));
    const posts = [];
    for (const s of [-1, 1]) {
      const x = gx + s * (half + 0.3), h = height(x, gz);
      posts.push(M4(x, h + 1, gz, 0, s * 0.12, s * -0.015, 0.34, 1.28, 0.33));
      hits.push({ x, z: gz, r: 0.75 });
    }
    add(inst(mono, stone, posts));
    const leafG = box([[0.95, 0.22, 0, 1.86, 0.085, 0.035], [0.95, 0.46, 0, 1.86, 0.085, 0.035], [0.95, 0.7, 0, 1.86, 0.085, 0.035], [0.95, 0.94, 0, 1.86, 0.085, 0.035], [0.95, 1.2, 0, 1.92, 0.11, 0.05], [0.05, 0.68, 0, 0.12, 1.26, 0.07], [1.84, 0.68, 0, 0.1, 1.2, 0.06], [0.96, 0.7, 0.034, 2.02, 0.085, 0.03, 0.5], [0.95, 0.7, 0.03, 0.08, 1.06, 0.03]]);
    const leaves = [-1, 1].map((s) => {
      const G = new T4.Group();
      G.position.set(gx + s * half, height(gx, gz) + 0.06, gz);
      const m = new T4.Mesh(leafG, wood);
      if (s > 0) m.rotation.y = Math.PI;
      G.add(m);
      add(G);
      m.frustumCulled = false;
      return { G, s };
    });
    const gate = { open: 0, v: 0, hits: [{ x: gx - 1, z: gz, r: 1.15, gate: 1 }, { x: gx + 1, z: gz, r: 1.15, gate: 1 }] };
    hits.push(...gate.hits);
    const lit = new Float32Array([-1, 1].flatMap((s) => {
      const x = gx + s * (half + 0.3);
      return [x, height(x, gz) + 2.46, gz];
    })), lg = new T4.BufferGeometry();
    lg.setAttribute("position", new T4.BufferAttribute(lit, 3));
    const cage = box([[0, 0, 0, 0.15, 0.02, 0.15], [0, 0.24, 0, 0.17, 0.02, 0.17], [0, 0.275, 0, 0.09, 0.05, 0.09], [-0.065, 0.12, -0.065, 0.014, 0.24, 0.014], [0.065, 0.12, -0.065, 0.014, 0.24, 0.014], [-0.065, 0.12, 0.065, 0.014, 0.24, 0.014], [0.065, 0.12, 0.065, 0.014, 0.24, 0.014]]);
    [-1, 1].forEach((s, i) => {
      const m = new T4.Mesh(cage, wood);
      m.position.set(lit[i * 3], lit[i * 3 + 1] - 0.13, lit[i * 3 + 2]);
      add(m);
    });
    const lamp = new T4.Points(lg, new T4.ShaderMaterial({ transparent: true, depthWrite: false, blending: T4.AdditiveBlending, uniforms: pick(...AIRU2, "uPx"), vertexShader: `uniform float uPx;varying float vA;${NOISE}${WORLD}void main(){vec4 v=viewMatrix*vec4(position,1.);float d=-v.z;vA=(.82+.18*vn(vec2(uT*5.,position.x*9.)))*step(gone(position.xz),0.)/(1.+d*.010);gl_Position=projectionMatrix*v;gl_PointSize=uPx*clamp(900./max(d,1.),16.,420.);}`, fragmentShader: `varying float vA;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4((vec3(1.,.82,.52)*exp(-d*d*260.)*5.+vec3(1.,.55,.22)*exp(-d*d*26.)*.36+vec3(1.,.45,.16)*exp(-d*4.2)*.11)*vA*smoothstep(1.,.6,d),1.);}` }));
    lamp.frustumCulled = false;
    add(lamp);
    const ax = ARCH.x, az = ARCH.z, ay = height(ax, az), cy = ay + 1.72, Ri = 2.22, n = 23;
    {
      const P = [], I = [], h = (a, b, c2) => {
        const q3 = Math.sin(a * 12.99 + b * 78.2 + c2 * 37.7) * 43758.5;
        return q3 - Math.floor(q3) - 0.5;
      };
      for (let i = 0; i < n; i++) {
        const a0 = (i - 0.5) / n * 6.28318, a1 = (i + 0.5) / n * 6.28318, key = i === 0, G = 5, ro2 = Ri + (key ? 0.74 : 0.58 + h(i, 1, 1) * 0.07), dz = (key ? 0.42 : 0.36) + h(i, 2, 2) * 0.05, ga = 9e-3, ri = Ri + h(i, 3, 3) * 0.03;
        if (cy + Math.cos((a0 + a1) / 2) * ro2 < ay - 0.9) continue;
        const pt = (u, v2, w) => {
          const e = 0.1, r2 = Math.pow(Math.max(0, Math.abs(u * 2 - 1) - 1 + e) / e, 2) + Math.pow(Math.max(0, Math.abs(v2 * 2 - 1) - 1 + e) / e, 2) + Math.pow(Math.max(0, Math.abs(w * 2 - 1) - 1 + e) / e, 2), c2 = r2 > 1 ? 1 - (Math.sqrt(r2) - 1) * 0.055 : 1;
          u = 0.5 + (u - 0.5) * c2;
          v2 = 0.5 + (v2 - 0.5) * c2;
          w = 0.5 + (w - 0.5) * c2;
          const a = a0 + ga + (a1 - a0 - 2 * ga) * u, r = ri + (ro2 - ri) * v2, z = (w * 2 - 1) * dz, k = 0.035;
          return [ax + Math.sin(a) * r + h(u * 9 | 0, v2 * 9 | 0, i) * k * 0.4, cy + Math.cos(a) * r + h(v2 * 7 | 0, w * 7 | 0, i + 9) * k * 0.4, az + z + Math.sin(u * 5 + i) * Math.cos(v2 * 4 + i * 2) * k];
        };
        const face = (f) => {
          const o = P.length / 3;
          for (let x = 0; x <= G; x++) for (let y = 0; y <= G; y++) P.push(...f(x / G, y / G));
          for (let x = 0; x < G; x++) for (let y = 0; y < G; y++) {
            const k = o + x * (G + 1) + y;
            I.push(k, k + G + 1, k + 1, k + 1, k + G + 1, k + G + 2);
          }
        };
        face((x, y) => pt(x, y, 1));
        face((x, y) => pt(y, x, 0));
        face((x, y) => pt(y, 1, x));
        face((x, y) => pt(x, 0, y));
        face((x, y) => pt(1, x, y));
        face((x, y) => pt(0, y, x));
      }
      const g2 = new T4.BufferGeometry();
      g2.setAttribute("position", new T4.Float32BufferAttribute(P, 3));
      g2.setIndex(I);
      g2.computeVertexNormals();
      const N = g2.attributes.normal, c = new T4.Vector3(), q2 = new T4.Vector3();
      for (let i = 0; i < I.length / 3; i += 300) {
        c.set(0, 0, 0);
        const set = /* @__PURE__ */ new Set();
        for (let k = 0; k < 900 && i * 3 + k < I.length; k++) set.add(I[i * 3 + k]);
        for (const v2 of set) {
          q2.fromArray(P, v2 * 3);
          c.add(q2);
        }
        c.divideScalar(set.size);
        for (const v2 of set) {
          q2.fromArray(P, v2 * 3).sub(c);
          const d = q2.x * N.getX(v2) + q2.y * N.getY(v2) + q2.z * N.getZ(v2);
          if (d < 0) N.setXYZ(v2, -N.getX(v2), -N.getY(v2), -N.getZ(v2));
        }
      }
      archM.side = T4.DoubleSide;
      const m = new T4.Mesh(g2, archM);
      m.frustumCulled = false;
      add(m);
    }
    const B = [[], [], []];
    for (const s of [-1, 1]) for (let k = 0; k < 10; k++) {
      const yk = 0.05 + k * 0.172, ring = Math.sqrt(Math.max(0, (Ri + 0.5) ** 2 - (yk - 1.72) ** 2)), end = 5.4 - k * 0.3 - rnd() * 0.25;
      for (let x = ring + 0.16 + (k % 2 ? 0.1 : 0); x < end; x += 0.42) B[rnd() * 3 | 0].push(M4(ax + s * x, height(ax + s * x, az) + yk, az + (rnd() - 0.5) * 0.05, (rnd() - 0.5) * 0.07, (rnd() - 0.5) * 0.12, (rnd() - 0.5) * 0.06, 0.225 + rnd() * 0.04, 0.104 + rnd() * 0.02, 0.3));
    }
    B.forEach((L2, i) => L2.length && add(inst(R6[i], archM, L2)));
    for (const s of [-1, 1]) for (const d of [2.7, 3.6, 4.4]) hits.push({ x: ax + s * d, z: az, r: 0.75 });
    const veil = new T4.Mesh(new T4.CircleGeometry(Ri + 0.05, 64), new T4.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T4.DoubleSide,
      blending: T4.AdditiveBlending,
      uniforms: { ...pick(...AIRU2), uGlow: archM.uniforms.uGlow },
      vertexShader: `varying vec2 v;varying vec3 wp;void main(){v=position.xy;wp=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,
      fragmentShader: `varying vec2 v;varying vec3 wp;uniform float uGlow;${NOISE}${WORLD}void main(){if(gone(wp.xz)>0.)discard;float r=length(v)/2.2,a=atan(v.y,v.x);vec2 q=v*(1.+.25*sin(uT*.2))+vec2(cos(uT*.07),sin(uT*.05))*2.;float w=fbm(q*1.1+vec2(r*2.-uT*.06,a*.0));float f=smoothstep(.42,.78,fbm(q*1.5+w*1.8));vec2 g=v*15.,i=floor(g);float s=step(.90,h21(i))*exp(-dot(fract(g)-.5,fract(g)-.5)*60.)*(.6+.4*sin(uT*2.+h21(i+3.)*40.));vec3 c=(mix(vec3(.10,.22,.50),vec3(.42,.16,.40),w)*f*.45+vec3(.8,.9,1.)*s*.8)*(.28+1.5*uGlow)+vec3(.35,.6,1.)*pow(r,9.)*(.05+.5*uGlow);gl_FragColor=vec4(c,1.);}`
    }));
    veil.position.set(ax, cy, az);
    veil.renderOrder = 3;
    add(veil);
    const K = [[], []];
    for (let i = 0; i < 9; i++) {
      const a = i / 9 * 6.283 + 0.2, r = 7.4 + (rnd() - 0.5) * 0.5, x = KNOLL.x + Math.sin(a) * r, z = KNOLL.z + Math.cos(a) * r, h = 1.35 + rnd() * 0.65;
      const fallen = i === 6;
      K[i % 2].push(fallen ? M4(x, height(x, z) + 0.4, z, 1.4, a, 0.08, 0.56, 1.5, 0.44) : M4(x, height(x, z) + h * 0.8, z, (rnd() - 0.5) * 0.1, a + (rnd() - 0.5) * 0.3, (rnd() - 0.5) * 0.12, 0.44 + rnd() * 0.16, h, 0.27 + rnd() * 0.08));
      hits.push({ x, z, r: fallen ? 1.3 : 0.95 });
    }
    K.forEach((L2, i) => add(inst(i ? mono2 : mono, runes, L2)));
    add(inst(mono2, runes, [M4(KNOLL.x, height(KNOLL.x, KNOLL.z) + 0.02, KNOLL.z, 0, 0.4, 0, 1.15, 0.22, 0.85)]));
    const D = [[], [], []];
    for (let i = 0; i < 26; i++) {
      const a = rnd() * 6.283, r = 16 + rnd() * 112, x = Math.sin(a) * r, z = Math.cos(a) * r;
      if (pondE(x, z) < 1.25 || Math.abs(x - pathX(z)) < 4 || Math.hypot(x - KNOLL.x, z - KNOLL.z) < 12) continue;
      const s = 0.5 + rnd() * rnd() * 1.6;
      for (let k = 0; k < 1 + (rnd() * 3 | 0); k++) {
        const X = x + (k ? (rnd() - 0.5) * s * 3.4 : 0), Z = z + (k ? (rnd() - 0.5) * s * 3.4 : 0), t = s * (k ? 0.3 + rnd() * 0.4 : 1);
        D[rnd() * 3 | 0].push(M4(X, height(X, Z) + t * 0.18, Z, (rnd() - 0.5) * 0.5, rnd() * 6, (rnd() - 0.5) * 0.5, t * 1.15, t * 0.68, t));
        if (t > 0.4) hits.push({ x: X, z: Z, r: t * 1.1 + 0.35 });
      }
    }
    [[-31, -27.5, 0.8], [-6.5, -42, 0.6], [-27, -46, 0.7], [-12, -23.5, 0.5]].forEach(([x, z, t]) => {
      D[0].push(M4(x, Math.max(height(x, z), POND - 0.1) + 0.1, z, 0.1, x, 0.1, t * 1.2, t * 0.6, t));
      hits.push({ x, z, r: t + 0.4 });
    });
    const big = [rock(22, 0.7, 0.5, 5), rock(22, 0.8, 0.55, 6), rock(22, 0.62, 0.45, 8)];
    D.forEach((L2, i) => L2.length && add(inst(big[i], stone, L2)));
    const RN = 1500 * q | 0, ro = [], rr = [];
    let gd = 0;
    while (ro.length / 2 < RN && gd++ < 6e4) {
      const x = -20 + (rnd() * 2 - 1) * 19, z = -35 + (rnd() * 2 - 1) * 16, e = pondE(x, z);
      if (e < 0.9 || e > 1.045) continue;
      const c = Math.sin(x * 0.55 + 2) * Math.sin(z * 0.61) + 0.5 * Math.sin(x * 1.3 + z);
      if (c < 0.18 + rnd() * 0.35) continue;
      ro.push(x, z);
      rr.push(rnd(), rnd() * 6.28, rnd(), rnd());
    }
    const v = [], ix = [];
    for (let i = 0; i <= 6; i++) {
      const t = i / 6;
      v.push(-1, t, 0, 1, t, 0);
      if (i < 6) {
        const a = i * 2;
        ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
    }
    const g = new T4.InstancedBufferGeometry();
    g.setAttribute("position", new T4.Float32BufferAttribute(v, 3));
    g.setIndex(ix);
    g.setAttribute("o", new T4.InstancedBufferAttribute(new Float32Array(ro), 2));
    g.setAttribute("r", new T4.InstancedBufferAttribute(new Float32Array(rr), 4));
    g.instanceCount = ro.length / 2;
    const reeds = new T4.Mesh(g, new T4.ShaderMaterial({ side: T4.DoubleSide, uniforms: pick(...AIRU2), vertexShader: `attribute vec2 o;attribute vec4 r;varying vec3 vC;varying float vK;${NOISE}${WORLD}${AIR}${GRASS}void main(){float t=position.y;float tail=step(.80,r.w);float H=.75+.85*r.x+.25*tail;vec2 f=vec2(cos(r.y),sin(r.y));float g=gust(o);vec2 b=f*(.10+.22*r.z)*(1.-tail*.6)+WD*(.05+.16*vn(o*.3+vec2(-uT*.5,0.))+.6*g)+f.yx*sin(uT*(1.6+r.z)+r.y)*.03;float by=max(height(o),${(POND - 0.45).toFixed(2)});vec3 wp=vec3(o.x+b.x*t*t*H,by+H*t*sqrt(1.-min(dot(b,b),.8)*t*t),o.y+b.y*t*t*H);
    float w=.011*(1.-.85*t*t);if(tail>.5)w=t>.80&&t<.97?.021:.0045;vec2 sd=normalize((cameraPosition-wp).zx*vec2(1.,-1.));wp.xz+=sd*position.x*w;vec3 V=normalize(wp-cameraPosition);float back=pow(max(dot(V,uMoonDir),0.),3.);vec3 c=grassCol(t*.95,o,r.x,r.z,.7,back,g,.4,1.);if(tail>.5&&t>.80&&t<.97)c=vec3(.030,.020,.016)+vec3(.2,.26,.32)*back*.3;vK=gone(o);vC=air(c,wp,.0062)+ember(vK);gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`, fragmentShader: `varying vec3 vC;varying float vK;void main(){if(vK>0.)discard;gl_FragColor=vec4(vC,1.);}` }));
    reeds.frustumCulled = false;
    add(reeds);
    const pad = new T4.CircleGeometry(1, 22, 0.22, 5.85);
    pad.rotateX(-Math.PI / 2);
    const PL = [], FL = [];
    for (const [x, z, k] of [[-12, -30, 9], [-27, -40, 10], [-15, -43, 6], [-30, -32, 5]]) for (let i = 0; i < k; i++) {
      const X = x + (rnd() + rnd() - 1) * 2.4, Z = z + (rnd() + rnd() - 1) * 2;
      if (pondE(X, Z) > 0.9) continue;
      const s = 0.16 + rnd() * 0.17;
      PL.push(M4(X, POND + 0.012 + rnd() * 6e-3, Z, 0, rnd() * 6, 0, s, s, s));
      if (rnd() < 0.28) FL.push([X + s * 0.8, Z, 0.8 + rnd() * 0.4]);
    }
    const padM = new T4.ShaderMaterial({ side: T4.DoubleSide, uniforms: pick(...AIRU2), vertexShader: `varying vec3 wp;varying vec2 v;${NOISE}${WORLD}void main(){vec4 p=instanceMatrix*vec4(position,1.);p.y+=sin(uT*.8+p.x*2.)*.004;wp=p.xyz;v=position.xz;gl_Position=projectionMatrix*viewMatrix*p;}`, fragmentShader: `varying vec3 wp;varying vec2 v;${NOISE}${WORLD}${AIR}void main(){if(gone(wp.xz)>0.)discard;float r=length(v),a=atan(v.y,v.x);vec3 V=normalize(wp-cameraPosition);vec3 R=reflect(V,vec3(0.,1.,0.));float sp=pow(max(dot(normalize(R),uMoonDir),0.),40.);vec3 c=mix(vec3(.012,.034,.032),vec3(.030,.060,.045),vn(wp.xz*9.))*(.8+.2*abs(sin(a*7.)));c+=vec3(.4,.52,.62)*(sp*.5+.035)*(.6+.4*r);c=air(c,wp,.0062);gl_FragColor=vec4(c,1.);}` });
    add(inst(pad, padM, PL));
    const lot = [], lix = [];
    for (let ring = 0; ring < 3; ring++) for (let i = 0; i < 8; i++) {
      const a = i / 8 * 6.283 + ring * 0.39, el = 0.25 + ring * 0.5, L2 = 1 - ring * 0.16, o = lot.length / 3, d = (t, w, up) => {
        const r = Math.cos(el) * t * L2, y = Math.sin(el) * t * L2 + up;
        lot.push(Math.cos(a) * r - Math.sin(a) * w, y, Math.sin(a) * r + Math.cos(a) * w);
      };
      d(0, 0, 0);
      d(0.55, -0.22, 0.02);
      d(0.55, 0.22, 0.02);
      d(1, 0, 0.1);
      lix.push(o, o + 1, o + 2, o + 1, o + 3, o + 2);
    }
    const lotG = new T4.BufferGeometry();
    lotG.setAttribute("position", new T4.Float32BufferAttribute(lot, 3));
    lotG.setIndex(lix);
    if (FL.length) add(inst(lotG, new T4.ShaderMaterial({ side: T4.DoubleSide, uniforms: pick(...AIRU2), vertexShader: `varying vec3 wp,v;void main(){v=position;vec4 p=instanceMatrix*vec4(position,1.);wp=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`, fragmentShader: `varying vec3 wp,v;${NOISE}${WORLD}${AIR}void main(){if(gone(wp.xz)>0.)discard;float r=length(v);vec3 c=mix(vec3(.75,.55,.30),mix(vec3(.62,.50,.62),vec3(.80,.84,.95),smoothstep(.2,.9,r)),smoothstep(.0,.25,r))*(.30+.35*r);c=air(c,wp,.0062);gl_FragColor=vec4(c,1.);}` }), FL.map(([x, z, s]) => M4(x, POND + 0.03, z, 0, x, 0, 0.15 * s, 0.15 * s, 0.15 * s))));
    return {
      all,
      hits,
      gate,
      set visible(b) {
        all.forEach((o) => o.visible = b);
      },
      update(dt, H2, snd2) {
        const d = Math.hypot(H2.x - gx, H2.z - gz), want = d < 8.5 ? 1 : d > 13 ? 0 : gate.want || 0;
        if (want !== gate.want) {
          gate.want = want;
          if (gate.ready) snd2 && snd2(want);
        }
        gate.ready = 1;
        gate.v += ((want - gate.open) * 1.5 - gate.v * 2.1) * dt;
        gate.open += gate.v * dt;
        const side = gate.side || (gate.side = H2.z > gz ? -1 : 1);
        if (gate.open < 0.03) gate.side = H2.z > gz ? -1 : 1;
        leaves.forEach((l) => l.G.rotation.y = -l.s * side * gate.open * 1.75);
        gate.hits.forEach((h) => h.off = gate.open > 0.55);
        const ease = (u, v2) => u.value += (v2 - u.value) * Math.min(1, dt * 0.9), near = (x, z, a, b) => Math.max(0, Math.min(1, (b - Math.hypot(H2.x - x, H2.z - z)) / (b - a)));
        ease(runes.uniforms.uGlow, near(KNOLL.x, KNOLL.z, 5, 14));
        ease(archM.uniforms.uGlow, near(ax, az, 3, 15));
      }
    };
  }

  // src/water.js
  var T5 = THREE;
  var V2 = (x = 0, y = 0, z = 0) => new T5.Vector3(x, y, z);
  var Water = class {
    constructor(scene) {
      this.rt = new T5.WebGLRenderTarget(4, 4, { type: T5.HalfFloatType, samples: 0 });
      this.cam = new T5.PerspectiveCamera();
      this.level = POND;
      this.M = new T5.Matrix4();
      this.rip = Array.from({ length: 10 }, () => new T5.Vector4(0, 0, 99, 0));
      this.ri = 0;
      this.scale = 0.5;
      this.u = { ...pick("uT", "uG0", "uG1", "uDis", "uFog", "uFogW", "uMoonDir", "uMoonI", "uSpace"), uRT: { value: this.rt.texture }, uRM: { value: this.M }, uRip: { value: this.rip }, uFull: { value: 0 }, uA: { value: 1 }, uHas: { value: 0 } };
      const m = new T5.ShaderMaterial({
        transparent: true,
        uniforms: this.u,
        vertexShader: `uniform mat4 uRM;varying vec3 wp;varying vec4 vR;void main(){wp=(modelMatrix*vec4(position,1.)).xyz;vR=uRM*vec4(wp,1.);gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,
        fragmentShader: `varying vec3 wp;varying vec4 vR;uniform sampler2D uRT;uniform vec4 uRip[10];uniform float uFull,uA,uHas,uSpace;${NOISE}${WORLD}${AIR}
      float wave(vec2 p){float t=uT;return vn(p*1.1+vec2(t*.22,-t*.13))*.55+vn(p*2.7+vec2(-t*.35,t*.21))*.22;}
      void main(){vec2 p=wp.xz;float e=uFull>.5?0.:pondE(p.x,p.y);if(e>1.2)discard;float dep=uFull>.5?1.:wp.y-height(p);if(dep<0.)discard;if(uFull<.5?gone(p)>0.:gone(p)<0.)discard;float D=distance(cameraPosition,wp);float g=uFull>.5?0.:gust(p);
        float am=(uFull>.5?.010:.012)+.15*g;float fl=1./(1.+D*.06);vec2 n=vec2(wave(p+vec2(.06,0.))-wave(p-vec2(.06,0.)),wave(p+vec2(0.,.06))-wave(p-vec2(0.,.06)))*am*8.;
        if(g>.02)n+=(vec2(vn(p*9.-uT*3.),vn(p*9.+40.-uT*3.))-.5)*g*.22;float spark=0.;
        for(int i=0;i<10;i++){vec4 r=uRip[i];if(r.z>7.)continue;vec2 d=p-r.xy;float l=length(d)+1e-3,x=l-r.z*.85;float w=exp(-x*x*9.)*exp(-r.z*.62)*r.w*smoothstep(0.,.15,r.z);float s=cos(x*15.)*w;n+=d/l*s*.34;spark+=abs(s);}
        vec2 uv=vR.xy/vR.w;vec3 view=normalize(cameraPosition-wp);float nv=max(view.y,.0);float F=.24+.76*pow(1.-nv,2.6);F=mix(F,1.,uFull*.72);
        vec3 rf=texture2D(uRT,uv+n*vec2(1.,1.6)*mix(.35,1.,fl)).rgb;if(uHas<.5)rf=mix(uFog,uFogW,warmSide(-view.xz)*.7)*.8;
        vec3 deep=mix(vec3(.004,.012,.018),vec3(.008,.020,.026),smoothstep(.5,0.,dep));vec3 c=mix(deep,rf,F);c+=vec3(.5,.62,.75)*g*.05*vn(p*14.-uT*4.)*uMoonI;c+=vec3(.45,.65,1.)*spark*(.10+.22*uFull);
        c=air(c,wp,uFull>.5?.0:.0050);float a=uFull>.5?uA*(1.-smoothstep(120.,330.,D)):smoothstep(0.,.07,dep);gl_FragColor=vec4(c,a);}`
      });
      const g = new T5.PlaneGeometry(42, 34);
      g.rotateX(-Math.PI / 2);
      this.pond = new T5.Mesh(g, m);
      this.pond.position.set(PONDC.x, POND, PONDC.z);
      this.pond.renderOrder = 1;
      scene.add(this.pond);
      const fg = new T5.CircleGeometry(360, 48);
      fg.rotateX(-Math.PI / 2);
      this.full = new T5.Mesh(fg, m.clone());
      this.full.material.uniforms = { ...this.u, uFull: { value: 1 } };
      this.full.visible = false;
      this.full.renderOrder = 1;
      scene.add(this.full);
      this._sz = new T5.Vector2();
    }
    drop(x, z, a = 1) {
      this.rip[this.ri++ % 10].set(x, z, 0, a);
    }
    update(dt) {
      for (const r of this.rip) r.z += dt;
    }
    size(w, h) {
      this.rt.setSize(Math.max(64, w * this.scale | 0), Math.max(64, h * this.scale | 0));
    }
    // draw(stage): only when water can be seen
    draw(r, scene, cam, hide, force) {
      const full = this.full.visible, y = full ? this.full.position.y : POND;
      const d = Math.hypot(cam.position.x - PONDC.x, cam.position.z - PONDC.z);
      let see = full;
      if (!full && this.pond.visible && d < 120) {
        const v = V2(PONDC.x, POND, PONDC.z), f = new T5.Frustum().setFromProjectionMatrix(new T5.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
        see = f.intersectsSphere(new T5.Sphere(v, 19));
        if (see && d > 34 && (this.nf = (this.nf || 0) + 1) % 2 && this.had) {
          this.u.uHas.value = 1;
          return true;
        }
      }
      this.had = see;
      if (cam.position.y < y + 0.02) see = false;
      this.u.uHas.value = see ? 1 : 0;
      if (!see) return false;
      const c = this.cam;
      c.fov = cam.fov;
      c.aspect = cam.aspect;
      c.near = cam.near;
      c.far = cam.far;
      const p = cam.position, look = V2(0, 0, -1).applyQuaternion(cam.quaternion), up = V2(0, 1, 0).applyQuaternion(cam.quaternion);
      c.position.set(p.x, 2 * y - p.y, p.z);
      c.up.set(up.x, -up.y, up.z);
      c.lookAt(p.x + look.x, 2 * y - p.y - look.y, p.z + look.z);
      c.updateMatrixWorld();
      c.projectionMatrix.copy(cam.projectionMatrix);
      this.M.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
      const pl = new T5.Plane(V2(0, 1, 0), -(y + 5e-3)).applyMatrix4(c.matrixWorldInverse), cp = new T5.Vector4(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant), P = c.projectionMatrix.elements, q = new T5.Vector4((Math.sign(cp.x) + P[8]) / P[0], (Math.sign(cp.y) + P[9]) / P[5], -1, (1 + P[10]) / P[14]);
      cp.multiplyScalar(2 / cp.dot(q));
      P[2] = cp.x;
      P[6] = cp.y;
      P[10] = cp.z + 1;
      P[14] = cp.w;
      c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
      const was = hide.map((o) => o.visible);
      hide.forEach((o) => o.visible = false);
      const w1 = this.pond.visible, w2 = full;
      this.pond.visible = this.full.visible = false;
      const au = r.shadowMap.autoUpdate;
      r.shadowMap.autoUpdate = false;
      const t = r.getRenderTarget();
      const px = U.uPx.value;
      U.uPx.value = this.rt.height / 900;
      r.setRenderTarget(this.rt);
      r.clear();
      r.render(scene, c);
      U.uPx.value = px;
      r.setRenderTarget(t);
      r.shadowMap.autoUpdate = au;
      hide.forEach((o, i) => o.visible = was[i]);
      this.pond.visible = w1;
      this.full.visible = w2;
      return true;
    }
  };

  // src/extras.js
  var T6 = THREE;
  var Season = class {
    constructor(scene, q) {
      const n = 2400 * q | 0, g = new T6.InstancedBufferGeometry();
      g.setAttribute("position", new T6.Float32BufferAttribute([-1, -1, 0.22, 1, -1, 0.22, -1, 1, 0.22, 1, 1, 0.22], 3));
      g.setIndex([0, 2, 1, 1, 2, 3]);
      const o = new Float32Array(n * 4), r = new Float32Array(n * 4);
      for (let i = 0; i < n; i++) {
        o.set([rnd() * 30, rnd() * 11, rnd() * 30, rnd()], i * 4);
        r.set([rnd(), rnd() * 6.28, rnd(), rnd()], i * 4);
      }
      g.setAttribute("o", new T6.InstancedBufferAttribute(o, 4));
      g.setAttribute("r", new T6.InstancedBufferAttribute(r, 4));
      g.instanceCount = n;
      this.u = { ...pick("uT", "uMoonDir"), uW: { value: new T6.Vector4() }, uD: { value: 0 } };
      this.m = new T6.Mesh(g, new T6.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: T6.DoubleSide,
        uniforms: this.u,
        vertexShader: `attribute vec4 o,r;uniform float uT,uD;uniform vec4 uW;uniform vec3 uMoonDir;varying vec4 vC;varying vec2 v;varying float vSn;
      mat3 rot(vec3 a,float t){float c=cos(t),s=sin(t);vec3 k=a*(1.-c);return mat3(a.x*k.x+c,a.x*k.y+a.z*s,a.x*k.z-a.y*s,a.y*k.x-a.z*s,a.y*k.y+c,a.y*k.z+a.x*s,a.z*k.x+a.y*s,a.z*k.y-a.x*s,a.z*k.z+c);}
      void main(){v=position.xy;float s=o.w,sn=step(s,uW.w),lf=step(s,uW.z)*(1.-sn),pe=step(s,uW.x)*(1.-sn)*(1.-lf),on=max(sn,max(lf,pe));vSn=sn;vec3 C=cameraPosition;float fall=mix(.55,.75,lf)+.35*r.x;vec3 p=o.xyz;p.y-=uD*fall;p.x+=uD*(.75+.5*r.z)+sin(uT*(.7+r.x)+r.y)*.6;p.z+=-uD*.25+cos(uT*(.6+r.z)+r.y*2.)*.5;
        vec3 q=vec3(C.x-15.+mod(p.x-C.x+15.,30.),C.y-3.+mod(p.y-C.y+3.,11.),C.z-15.+mod(p.z-C.z+15.,30.));vec3 l=position*mix(mix(.038,.055,lf),.019+.015*r.x,sn);if(sn<.5)l=rot(normalize(r.xzw-.5+1e-3),uT*(1.+2.*r.x)+r.y)*l;else{vec3 f=normalize(C-q),s1=normalize(cross(vec3(0.,1.,0.),f));l=s1*l.x*1.6+cross(f,s1)*l.y;}
        q+=l;float d=distance(q,C);vec3 c=pe>.5?mix(vec3(.62,.40,.50),vec3(.70,.62,.68),r.w):lf>.5?mix(vec3(.50,.17,.03),vec3(.60,.38,.06),r.w):vec3(.55,.64,.78);float back=pow(max(dot(normalize(q-C),uMoonDir),0.),3.);vC=vec4(c*(.45+1.2*back),on*smoothstep(1.8,3.8,d)*(1.-smoothstep(11.,15.,d)));gl_Position=on>.5?projectionMatrix*viewMatrix*vec4(q,1.):vec4(2.,2.,2.,1.);}`,
        fragmentShader: `varying vec4 vC;varying vec2 v;varying float vSn;void main(){float y=v.y*.5+.5,w=1.35*pow(max(y,0.),.75)*(1.-y)*1.35,lf=smoothstep(w,w-.16,abs(v.x))*step(.02,y)*(.80+.35*smoothstep(.0,.10,abs(v.x))),sn=smoothstep(1.,.05,length(v));float a=vC.a*mix(lf,sn,vSn);if(a<.01)discard;gl_FragColor=vec4(vC.rgb,a);}`
      }));
      this.m.frustumCulled = false;
      this.m.visible = false;
      this.m.renderOrder = 4;
      scene.add(this.m);
    }
    start() {
      this.m.visible = true;
      this.u.uD.value = 0;
    }
    stop() {
      this.m.visible = false;
    }
    set(k) {
      const s = (a, b) => {
        const t = Math.min(1, Math.max(0, (k - a) / (b - a)));
        return t * t * (3 - 2 * t);
      };
      this.u.uW.value.set(s(0.04, 0.12) * (1 - s(0.24, 0.34)) * 0.8, 0, s(0.46, 0.56) * (1 - s(0.68, 0.76)) * 0.75, s(0.68, 0.78) * (1 - s(0.9, 0.985)));
    }
    update(dt) {
      if (this.m.visible) this.u.uD.value += dt;
    }
  };
  var Rise = class {
    constructor(scene, q) {
      const N = this.N = 15e3 * q | 0, a = new Float32Array(N * 3), b = new Float32Array(N * 3), r = new Float32Array(N * 4);
      for (let i = 0; i < N; i++) {
        const core = i < N * 0.2, R6 = core ? Math.pow(rnd(), 1.6) * 1.5 : 0.6 + Math.pow(rnd(), 0.8) * 7.2, arm = i % 2 * Math.PI, A = arm + Math.log(R6 + 0.35) * 2.7 + (rnd() + rnd() + rnd() - 1.5) * (core ? 3 : 0.42 + 0.4 / (R6 + 0.3));
        b.set([Math.cos(A) * R6, (rnd() + rnd() - 1) * (core ? 0.5 : 0.14), Math.sin(A) * R6], i * 3);
        r.set([rnd(), rnd(), rnd(), core ? 1 : 0], i * 4);
      }
      const g = new T6.BufferGeometry();
      g.setAttribute("position", this.A = new T6.BufferAttribute(a, 3));
      g.setAttribute("b", new T6.BufferAttribute(b, 3));
      g.setAttribute("r", new T6.BufferAttribute(r, 4));
      this.u = { uT: U.uT, uPx: U.uPx, uK: { value: 0 }, uA: { value: 0 }, uM: { value: new T6.Matrix4() } };
      this.m = new T6.Points(g, new T6.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: T6.AdditiveBlending,
        uniforms: this.u,
        vertexShader: `attribute vec3 b;attribute vec4 r;uniform float uT,uPx,uK,uA;uniform mat4 uM;varying vec3 vC;void main(){float R=length(b.xz),an=uT*.30/(R*.45+.8);vec3 g=vec3(b.x*cos(an)-b.z*sin(an),b.y,b.x*sin(an)+b.z*cos(an));vec3 B=(uM*vec4(g,1.)).xyz,A=position+vec3(sin(uT*.5+r.x*40.)*.35,sin(uT*.7+r.y*30.)*.16,cos(uT*.45+r.z*50.)*.35);
      float d=r.x*.46,k=smoothstep(d,d+.54,uK);float m=k*(1.-k)*4.;vec3 p=mix(A,B,k);float s=r.y*6.28+k*6.;p+=vec3(cos(s),.5,sin(s))*m*(.8+1.6*r.z);vec4 mv=viewMatrix*vec4(p,1.);float D=-mv.z;float bl=mix(.30+.70*pow(max(sin(uT*(.8+r.y)+r.x*50.),0.),2.),.75,k);
      vec3 far=r.w>.5?vec3(1.,.80,.52):mix(vec3(.50,.68,1.),vec3(.95,.72,.80),step(.82,r.z));vC=mix(vec3(1.,.76,.34),far,smoothstep(.3,1.,k))*bl*uA*mix(1.3,.95+1.6*pow(r.z,8.),k)*smoothstep(.3,1.2,D);gl_Position=projectionMatrix*mv;gl_PointSize=uPx*mix(clamp(36./max(D,.6),1.6,26.),2.5+4.6*pow(r.z,9.),k);if(r.y>.976){float hz=smoothstep(.80,1.,k);gl_PointSize=mix(gl_PointSize,uPx*(r.w>.5?210.:150.),hz);vC*=mix(1.,r.w>.5?.011:.0095,smoothstep(0.,.25,hz));}}`,
        fragmentShader: `varying vec3 vC;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vC*(exp(-d*d*9.)+.10*exp(-d*d*2.5))*smoothstep(1.,.7,d)*1.5,1.);}`
      }));
      this.m.frustumCulled = false;
      this.m.visible = false;
      this.m.renderOrder = 4;
      scene.add(this.m);
    }
    start(p, yaw) {
      const a = this.A.array;
      for (let i = 0; i < this.N; i++) {
        const R6 = 1 + Math.sqrt(rnd()) * 34, A = rnd() * 6.283, x = p.x + Math.cos(A) * R6, z = p.z + Math.sin(A) * R6;
        a[i * 3] = x;
        a[i * 3 + 1] = Math.max(height(x, z), POND) + 0.15 + rnd() * 0.7;
        a[i * 3 + 2] = z;
      }
      this.A.needsUpdate = true;
      const s = Math.sin(yaw), c = Math.cos(yaw);
      this.u.uM.value.compose(new T6.Vector3(p.x + s * 19, p.y + 15.5, p.z + c * 19), new T6.Quaternion().setFromEuler(new T6.Euler(-0.62, yaw + Math.PI, 0.22, "YXZ")), new T6.Vector3(1.75, 1.75, 1.75));
      this.u.uK.value = 0;
      this.u.uA.value = 1;
      this.m.visible = true;
    }
    stop() {
      this.m.visible = false;
    }
  };
  var Wisp = class {
    // the light that follows your pointer, and that the horse follows
    constructor(scene) {
      const g = new T6.BufferGeometry();
      g.setAttribute("position", new T6.BufferAttribute(new Float32Array(27), 3));
      g.setAttribute("i", new T6.Float32BufferAttribute([0, 1, 2, 3, 4, 5, 6, 7, 8], 1));
      this.g = g;
      this.p = new T6.Vector3();
      this.h = Array.from({ length: 9 }, () => new T6.Vector3());
      this.on = 0;
      this.want = 0;
      this.u = { uA: { value: 0 }, uPx: U.uPx, uT: U.uT };
      this.m = new T6.Points(g, new T6.ShaderMaterial({ transparent: true, depthWrite: false, blending: T6.AdditiveBlending, uniforms: this.u, vertexShader: `attribute float i;uniform float uA,uPx,uT;varying float vA,vI;void main(){vI=i;vec4 m=viewMatrix*vec4(position,1.);float d=max(-m.z,.5);vA=uA*(i<.5?1.:.5*(1.-i/9.))*(.85+.15*sin(uT*3.1+i));gl_Position=projectionMatrix*m;gl_PointSize=uPx*(i<.5?clamp(420./d,46.,210.):clamp(60./d,5.,30.)*(1.-i*.07));}`, fragmentShader: `varying float vA,vI;void main(){float d=length(gl_PointCoord-.5)*2.;vec3 c=vI<.5?vec3(1.,.93,.78)*exp(-d*d*230.)*3.2+vec3(1.,.74,.40)*exp(-d*d*22.)*.30+vec3(1.,.62,.30)*exp(-d*4.)*.10:vec3(1.,.80,.50)*exp(-d*d*7.)*.7;gl_FragColor=vec4(c*vA*smoothstep(1.,.65,d),1.);}` }));
      this.m.frustumCulled = false;
      this.m.renderOrder = 6;
      scene.add(this.m);
      this.l = new T6.PointLight("#ffc58a", 0, 7, 1.8);
      scene.add(this.l);
    }
    update(dt, tx, ty, tz, show) {
      this.on += ((show ? 1 : 0) - this.on) * Math.min(1, dt * 2.4);
      const p = this.p;
      if (show) {
        if (this.on < 0.03) p.set(tx, ty, tz);
        const k = 1 - Math.exp(-dt * 6);
        p.x += (tx - p.x) * k;
        p.y += (ty - p.y) * k;
        p.z += (tz - p.z) * k;
      }
      const t = U.uT.value, a = this.g.attributes.position.array;
      this.ac = (this.ac || 0) + dt;
      if (this.ac > 0.05) {
        this.ac = 0;
        const l = this.h.pop();
        l.copy(p);
        this.h.unshift(l);
      }
      const bx = Math.sin(t * 1.3) * 0.06, by = Math.sin(t * 1.9) * 0.07;
      a[0] = p.x + bx;
      a[1] = p.y + by;
      a[2] = p.z;
      for (let i = 1; i < 9; i++) {
        const h = this.h[i];
        a[i * 3] = h.x + Math.sin(t + i) * 0.05 * i * 0.4;
        a[i * 3 + 1] = h.y - i * 0.02;
        a[i * 3 + 2] = h.z;
      }
      this.g.attributes.position.needsUpdate = true;
      this.u.uA.value = this.on;
      this.m.visible = this.on > 0.01;
      U.uWisp.value.set(a[0], a[1], a[2], this.on);
      this.l.position.set(a[0], a[1], a[2]);
      this.l.intensity = this.on * 2.2;
    }
  };

  // src/secrets.js
  var T7 = THREE;
  var R = Math.random;
  var V4 = (x = 0, y = 0, z = 0) => new T7.Vector3(x, y, z);
  var D2R = Math.PI / 180;
  var AIRU3 = ["uT", "uG0", "uG1", "uDis", "uFog", "uFogW", "uMoonDir", "uMoonI", "uTint", "uWisp", "uSnow"];
  function lookouts(arch, moonDir) {
    const L2 = [{ k: "arch", a: LOOKS.arch }, { k: "moon", a: LOOKS.moon }, { k: "dark", a: LOOKS.dark }];
    for (const l of L2) {
      const r = rimR(Math.sin(l.a) * 100, Math.cos(l.a) * 100);
      l.r = r;
      l.x = Math.sin(l.a) * (r - 6);
      l.z = Math.cos(l.a) * (r - 6);
    }
    return L2;
  }
  function lookoutAt(L2, x, z, w = 7.5 * D2R) {
    const a = Math.atan2(x, z);
    for (const l of L2) {
      const d = Math.atan2(Math.sin(a - l.a), Math.cos(a - l.a));
      if (Math.abs(d) < w) return l;
    }
    return null;
  }
  function isleGeo(top, depth, seed) {
    const h = (x, y, z) => {
      const v = Math.sin(x * 127.1 + y * 311.7 + z * 74.7 + seed * 13.3) * 43758.5453;
      return v - Math.floor(v);
    }, sm2 = (t) => t * t * (3 - 2 * t);
    const vn2 = (x, y, z) => {
      const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), fx = sm2(x - X), fy = sm2(y - Y), fz = sm2(z - Z), l = (a, b, t) => a + (b - a) * t;
      return l(l(l(h(X, Y, Z), h(X + 1, Y, Z), fx), l(h(X, Y + 1, Z), h(X + 1, Y + 1, Z), fx), fy), l(l(h(X, Y, Z + 1), h(X + 1, Y, Z + 1), fx), l(h(X, Y + 1, Z + 1), h(X + 1, Y + 1, Z + 1), fx), fy), fz);
    };
    const fb2 = (x, y, z) => vn2(x, y, z) * 0.55 + vn2(x * 2.1, y * 2.1, z * 2.1) * 0.3 + vn2(x * 4.3, y * 4.3, z * 4.3) * 0.15;
    const NA = 48, NT = 26, pos = [], idx = [];
    for (let j = 0; j <= NT; j++) {
      const t = j / NT;
      for (let i = 0; i < NA; i++) {
        const a = i / NA * 6.2832, ca = Math.cos(a), sa = Math.sin(a);
        const tt = t < 0.12 ? 0 : (t - 0.12) / 0.88, lobe = 1 + 0.22 * (fb2(ca * 1.3 + 5, 0, sa * 1.3) - 0.5) * 2 + 0.12 * Math.sin(a * 2 + seed), ledge = 0.1 * (fb2(ca * 3, tt * 9, sa * 3) - 0.5);
        let r = t < 0.12 ? Math.sqrt(t / 0.12) * (1 - 0.03 * Math.pow(t / 0.12, 4)) : (0.08 + 0.92 * Math.pow(1 - tt, 2.1)) * (1 - tt * 0.9) * (1 + ledge) * (1 + 0.55 * (fb2(ca * 2.2, tt * 5, sa * 2.2) - 0.5) * (0.3 + tt));
        r *= top * lobe;
        const y = t < 0.12 ? top * 0.12 * (1 - t / 0.12) * (1 - t / 0.12) * 0.9 - t * 0.3 : -tt * depth * (1 + 0.25 * (fb2(ca, 7, sa) - 0.5)) - top * 0.036;
        pos.push(ca * r, y, sa * r);
      }
    }
    pos.push(0, top * 0.12 * 0.9, 0);
    for (let j = 0; j < NT; j++) for (let i = 0; i < NA; i++) {
      const a = j * NA + i, b = j * NA + (i + 1) % NA, c = a + NA, d = b + NA;
      idx.push(a, c, b, b, c, d);
    }
    const C2 = (NT + 1) * NA;
    for (let i = 0; i < NA; i++) idx.push(C2, i, (i + 1) % NA);
    const g = new T7.BufferGeometry();
    g.setAttribute("position", new T7.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  }
  function islands(scene) {
    const mat = new T7.ShaderMaterial({
      uniforms: pick(...AIRU3),
      vertexShader: `varying vec3 vN,wp,lp;void main(){vN=mat3(modelMatrix)*normal;lp=position;vec4 w=modelMatrix*vec4(position,1.);wp=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
      fragmentShader: `varying vec3 vN,wp,lp;${NOISE}${WORLD}${AIR}void main(){if(gone(wp.xz)>0.)discard;vec3 n=normalize(vN);float top=smoothstep(.45,.8,n.y)*smoothstep(-1.5,-.2,lp.y),st=fbm(vec2(atan(n.x,n.z)*4.,lp.y*.9)),band=fbm(vec2(atan(n.x,n.z)*1.5,lp.y*1.7)),g=fbm(wp.xz*.4);
      vec3 rock=vec3(.030,.032,.040)*(.55+.8*st)*(.75+.35*band),grass=mix(vec3(.016,.042,.046),vec3(.040,.070,.050),g);vec3 c=mix(rock,grass,top);float l=max(dot(n,normalize(uMoonDir)),0.),wrap=max(dot(n,normalize(uMoonDir))*.5+.5,0.);
      c+=vec3(.34,.42,.56)*(l*(.16+.30*top)+wrap*.03)*uMoonI*(.7+.5*st);c*=1.-.6*smoothstep(-4.,-40.,lp.y);float rim=pow(1.-abs(dot(n,normalize(cameraPosition-wp))),3.);c+=vec3(.20,.26,.38)*rim*.05;c+=uFogW*max(dot(n,vec3(.55,0.,-.84)),0.)*.05;gl_FragColor=vec4(air(c,wp,.0034),1.);}`
    });
    const LIST = [[140, 205, 9, 26, 0.8], [112, 290, 14, 40, 7], [252, 268, 8, 24, -4], [165, 360, 18, 50, 12], [62, 236, 7, 20, -3], [300, 296, 12, 34, 4], [20, 318, 16, 44, 9], [222, 420, 24, 66, 20]];
    const group = new T7.Group(), list = [];
    LIST.forEach(([deg, d, top, depth, y], i) => {
      const a = deg * D2R, m = new T7.Mesh(isleGeo(top, depth, i * 1.37 + 2), mat);
      m.position.set(Math.sin(a) * d, y, Math.cos(a) * d);
      m.rotation.y = i * 1.1;
      group.add(m);
      list.push({ x: m.position.x, y, z: m.position.z, top, m });
      for (let k = 0; k < 2 + i % 3; k++) {
        const s = new T7.Mesh(isleGeo(top * (0.08 + 0.07 * R()), top * (0.25 + 0.2 * R()), i * 3 + k), mat), ang = R() * 6.28, rr = top * (0.5 + 0.6 * R());
        s.position.set(m.position.x + Math.cos(ang) * rr, y - depth * (0.55 + 0.4 * R()), m.position.z + Math.sin(ang) * rr);
        s.userData.b = s.position.y;
        s.userData.ph = R() * 6.28;
        group.add(s);
        list.push({ drift: s });
      }
    });
    const fir = new T7.ConeGeometry(1, 1, 6, 1);
    fir.translate(0, 0.5, 0);
    const fm = new T7.ShaderMaterial({ uniforms: pick(...AIRU3), vertexShader: `varying vec3 wp;void main(){vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);wp=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`, fragmentShader: `varying vec3 wp;${NOISE}${WORLD}${AIR}void main(){if(gone(wp.xz)>0.)discard;gl_FragColor=vec4(air(vec3(.006,.012,.016),wp,.0034),1.);}` });
    const tops = list.filter((o) => o.m), nT = 60, im2 = new T7.InstancedMesh(fir, fm, nT), M = new T7.Matrix4();
    let n = 0;
    tops.forEach((o, i) => {
      const k = i === 0 ? 2 : 3 + i * 5 % 6;
      for (let j = 0; j < k && n < nT; j++) {
        const a = R() * 6.28, d = o.top * (i === 0 ? 0.55 + 0.2 * R() : 0.15 + 0.6 * R()), h = o.top * (0.35 + 0.4 * R()) * (i === 0 ? 0.6 : 1);
        M.compose(V4(o.x + Math.cos(a) * d, o.y + o.top * 0.08, o.z + Math.sin(a) * d), new T7.Quaternion(), V4(h * 0.22, h, h * 0.22));
        im2.setMatrixAt(n++, M);
      }
    });
    im2.count = n;
    group.add(im2);
    scene.add(group);
    return { group, list, dark: list[0], update(t) {
      for (const o of list) if (o.drift) {
        o.drift.position.y = o.drift.userData.b + Math.sin(t * 0.11 + o.drift.userData.ph) * 0.8;
        o.drift.rotation.y = t * 0.01 + o.drift.userData.ph;
      }
    } };
  }
  var DarkHorse = class {
    constructor(scene, horse, isle, look, o = {}) {
      this.u = { ...pick(...AIRU3), uA: { value: 0 } };
      const m = new T7.Mesh(horse.mesh.geometry, new T7.ShaderMaterial({
        transparent: true,
        uniforms: this.u,
        vertexShader: `varying vec3 vN,wp;void main(){vN=mat3(modelMatrix)*normal;vec4 w=modelMatrix*vec4(position,1.);wp=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
        fragmentShader: `varying vec3 vN,wp;uniform float uA;${NOISE}${WORLD}${AIR}void main(){vec3 n=normalize(vN),v=normalize(cameraPosition-wp);float rim=pow(1.-max(dot(n,v),0.),4.),l=max(dot(n,normalize(uMoonDir)),0.);vec3 c=vec3(.004,.005,.008)+vec3(.20,.26,.36)*(rim*.10+l*.012)*uMoonI;c=air(c,wp,.0030);gl_FragColor=vec4(c,uA);}`
      }));
      this.g = new T7.Group();
      this.g.scale.copy(horse.group.scale);
      this.g.add(m);
      this.g.position.set(isle.x, isle.y + 0.5, isle.z);
      this.g.rotation.y = Math.atan2(look.x - isle.x, look.z - isle.z);
      this.g.visible = false;
      scene.add(this.g);
      this.look = look;
      this.here = o.force ?? R() < 0.2;
      this.from = o.force ? 0 : 150 + R() * 150;
      this.gone = false;
      this.seen = 0;
      this.away = 0;
      this.a = 0;
    }
    update(dt, t, cam) {
      const P = cam.position, d = Math.hypot(P.x - this.look.x, P.z - this.look.z), e = cam.matrixWorld.elements, fx = -e[8], fz = -e[10], tx = this.g.position.x - P.x, tz = this.g.position.z - P.z, toward = (fx * tx + fz * tz) / (Math.hypot(fx, fz) * Math.hypot(tx, tz) + 1e-6);
      const want = this.here && !this.gone && t > this.from ? 1 - Math.min(1, Math.max(0, (d - 20) / 14)) : 0;
      this.a += (want - this.a) * Math.min(1, dt * 0.8);
      if (this.a < 3e-3 && !want) this.a = 0;
      this.u.uA.value = this.a * this.a * (3 - 2 * this.a);
      this.g.visible = this.a > 0;
      if (this.a > 0.5 && toward > 0.5) {
        this.seen += dt;
        this.away = 0;
      } else if (this.seen > 2) {
        this.away += dt;
        if (this.away > 40) {
          this.away = -1e9;
          if (R() < 0.5) this.gone = true;
        }
      }
    }
  };
  var Butterfly = class {
    constructor(scene) {
      this.u = { uT: U.uT, uA: { value: 0 }, uF: { value: 0 } };
      const wing = new T7.PlaneGeometry(1, 1, 1, 1);
      wing.translate(0.5, 0, 0);
      wing.rotateX(-Math.PI / 2);
      const mat = new T7.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: T7.DoubleSide,
        blending: T7.AdditiveBlending,
        uniforms: this.u,
        vertexShader: `varying vec2 q;void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
        fragmentShader: `varying vec2 q;uniform float uA;void main(){vec2 p=vec2(q.x,q.y*2.-1.);float fw=length((p-vec2(.52,.34))/vec2(.50,.40)),hw=length((p-vec2(.40,-.33))/vec2(.38,.36)),s=min(fw,hw);if(s>1.)discard;
        float edge=smoothstep(.65,1.,s),vein=.5+.5*cos(atan(p.y,p.x)*14.),body=exp(-q.x*9.);vec3 c=mix(vec3(.72,.82,1.),vec3(1.,.95,.85),q.x*.4)*(.35+.45*edge+.12*vein*(1.-edge))+vec3(.5,.6,.9)*body*.4;gl_FragColor=vec4(c*uA*(1.-smoothstep(.92,1.,s))*.9,1.);}`
      });
      this.g = new T7.Group();
      this.L = new T7.Mesh(wing, mat);
      this.R = new T7.Mesh(wing, mat);
      this.R.scale.x = -1;
      const b = new T7.Mesh(new T7.CylinderGeometry(0.012, 8e-3, 0.16, 5), new T7.MeshBasicMaterial({ color: "#cfd9ee", transparent: true, opacity: 0 }));
      b.rotation.x = Math.PI / 2;
      this.body = b;
      for (const w of [this.L, this.R]) {
        w.scale.z = 0.19;
        w.scale.x *= 0.16;
      }
      this.g.add(this.L, this.R, b);
      const glow = new T7.Mesh(new T7.PlaneGeometry(1, 1), new T7.ShaderMaterial({ transparent: true, depthWrite: false, blending: T7.AdditiveBlending, uniforms: this.u, vertexShader: `varying vec2 q;void main(){q=uv*2.-1.;vec4 m=modelViewMatrix*vec4(0.,0.,0.,1.);m.xy+=position.xy*.32;gl_Position=projectionMatrix*m;}`, fragmentShader: `varying vec2 q;uniform float uA,uT;void main(){float d=dot(q,q);gl_FragColor=vec4(vec3(.45,.55,.85)*exp(-d*4.)*.20*uA*(.85+.15*sin(uT*1.7)),1.);}` }));
      this.g.add(glow);
      this.g.visible = false;
      this.g.renderOrder = 8;
      scene.add(this.g);
      this.p = V4();
      this.v = V4();
      this.yaw = 0;
      this.pitch = 0;
      this.flap = 0;
      this.state = "away";
      this.a = 0;
    }
    place(p, yaw, pitch = 0) {
      this.p.copy(p);
      this.yaw = yaw;
      this.pitch = pitch;
    }
    // open: 0 closed upright, 1 flat open
    update(dt, t, open, a) {
      this.a += (a - this.a) * Math.min(1, dt * 2);
      this.u.uA.value = this.a;
      this.body.material.opacity = this.a * 0.8;
      this.g.visible = this.a > 0.01;
      const w = (1 - open) * 1.35 + 0.05;
      this.L.rotation.z = w;
      this.R.rotation.z = -w;
      this.g.position.copy(this.p);
      this.g.rotation.set(this.pitch, this.yaw, 0, "YXZ");
    }
  };
  var FallClouds = class {
    constructor(scene) {
      const N = 64, g = new T7.InstancedBufferGeometry();
      g.setAttribute("position", new T7.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0], 3));
      g.setIndex([0, 1, 2, 1, 3, 2]);
      const o = new Float32Array(N * 4);
      for (let i = 0; i < N; i++) {
        const a = R() * 6.28, r = 7 + Math.pow(R(), 0.7) * 70;
        o.set([Math.cos(a) * r, R() * 160, Math.sin(a) * r, R()], i * 4);
      }
      g.setAttribute("o", new T7.InstancedBufferAttribute(o, 4));
      g.instanceCount = N;
      this.u = { uD: { value: 0 }, uA: { value: 0 }, uC: { value: V4() }, uT: U.uT, uMoonDir: U.uMoonDir, uFog: U.uFog };
      this.m = new T7.Mesh(g, new T7.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: this.u,
        vertexShader: `attribute vec4 o;uniform float uD;uniform vec3 uC;varying vec2 q;varying float vA,vS;void main(){float y=mod(o.y+uD,160.)-80.;vec3 c=uC+vec3(o.x,y,o.z);float s=10.+22.*o.w;vec4 m=viewMatrix*vec4(c,1.);m.xy+=position.xy*s;q=position.xy;vS=o.w;float D=-m.z;vA=smoothstep(80.,55.,abs(y))*smoothstep(7.,26.,D)*smoothstep(300.,120.,D);gl_Position=projectionMatrix*m;}`,
        fragmentShader: `varying vec2 q;varying float vA,vS;uniform float uA;uniform vec3 uMoonDir,uFog;${NOISE}void main(){float d=length(q);if(d>1.)discard;float n=fbm(q*1.6+vS*40.),k=smoothstep(1.,.25,d)*smoothstep(.25,.75,n+.35*(1.-d));vec3 c=mix(uFog*.7,vec3(.42,.50,.64),smoothstep(.3,.8,n+q.y*.3*uMoonDir.y));gl_FragColor=vec4(c,k*vA*uA*.34);}`
      }));
      this.m.frustumCulled = false;
      this.m.renderOrder = 7;
      this.m.visible = false;
      scene.add(this.m);
    }
  };

  // src/island.js
  var T8 = THREE;
  var V5 = (x = 0, y = 0, z = 0) => new T8.Vector3(x, y, z);
  var AIRU4 = ["uT", "uG0", "uG1", "uDis", "uFog", "uFogW", "uMoonDir", "uMoonI", "uTint", "uWisp", "uSnow"];
  var h3 = (x, y, z) => {
    const v = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
    return v - Math.floor(v);
  };
  var sm = (t) => t * t * (3 - 2 * t);
  var vn = (x, y, z) => {
    const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), fx = sm(x - X), fy = sm(y - Y), fz = sm(z - Z), l = (a, b, t) => a + (b - a) * t;
    return l(l(l(h3(X, Y, Z), h3(X + 1, Y, Z), fx), l(h3(X, Y + 1, Z), h3(X + 1, Y + 1, Z), fx), fy), l(l(h3(X, Y, Z + 1), h3(X + 1, Y, Z + 1), fx), l(h3(X, Y + 1, Z + 1), h3(X + 1, Y + 1, Z + 1), fx), fy), fz);
  };
  var fb = (x, y, z) => vn(x, y, z) * 0.5 + vn(x * 2.03, y * 2.03, z * 2.03) * 0.3 + vn(x * 4.1, y * 4.1, z * 4.1) * 0.2;
  var DEPTH = 128;
  var STREAM = { z0: -44, z1: null };
  function underside(scene) {
    const AN = 300, NT = 64, pos = [], idx = [], sh = [];
    for (let j = 0; j <= NT; j++) {
      const t = j / NT;
      for (let i = 0; i < AN; i++) {
        const a = i / AN * 6.283185, sx = Math.sin(a), cz = Math.cos(a), r0 = rimR(sx, cz) + EDGE, y0 = height(sx * r0, cz * r0);
        const n1 = fb(sx * 3 + 11, t * 6, cz * 3), n2 = fb(sx * 9, t * 22 + 5, cz * 9), lob = 1 + 0.18 * (fb(sx * 1.4 + 3, 0, cz * 1.4) - 0.5) * 2;
        let r, y;
        if (t < 0.035) {
          const u = t / 0.035;
          r = r0 + Math.sin(u * Math.PI) * 0.5 - u * 2.2;
          y = y0 - u * 4.2;
        } else {
          const u = (t - 0.035) / 0.965, s = u * 13 + n1 * 0.35 + (fb(sx * 0.8, 3, cz * 0.8) - 0.5) * 0.9, st = s - Math.floor(s), step = sm(Math.min(1, st / 0.4)), shelf = 0.5 + 0.5 * Math.sin(a * 5 + Math.floor(s) * 2.1);
          r = (r0 - 2.2) * (1 - Math.pow(u, 1.2)) * (1 - (0.025 + 0.03 * shelf) * step * (1 - u * 0.5)) * (1 + 0.26 * (n1 - 0.5) * (0.3 + u)) * (1 + 0.07 * (n2 - 0.5)) * (u > 0.2 ? lob : 1 + (lob - 1) * u / 0.2);
          y = y0 - 4.2 - u * (DEPTH - 4) * (1 + 0.2 * (fb(sx * 2, 9, cz * 2) - 0.5)) + (n2 - 0.5) * 3 * u;
        }
        pos.push(sx * r, y, cz * r);
        sh.push(t);
      }
    }
    pos.push(0, -DEPTH - 6, 0);
    sh.push(1);
    for (let j = 0; j < NT; j++) for (let i = 0; i < AN; i++) {
      const a = j * AN + i, b = j * AN + (i + 1) % AN, c = a + AN, d = b + AN;
      idx.push(a, b, c, b, d, c);
    }
    const C2 = (NT + 1) * AN;
    for (let i = 0; i < AN; i++) idx.push(NT * AN + i, NT * AN + (i + 1) % AN, C2);
    const g = new T8.BufferGeometry();
    g.setAttribute("position", new T8.Float32BufferAttribute(pos, 3));
    g.setAttribute("t", new T8.Float32BufferAttribute(sh, 1));
    g.setIndex(idx);
    g.computeVertexNormals();
    const m = new T8.ShaderMaterial({
      side: T8.DoubleSide,
      uniforms: pick(...AIRU4),
      vertexShader: `attribute float t;varying vec3 wp,vN;varying float vt;void main(){vt=t;vN=normal;wp=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec3 wp,vN;varying float vt;${NOISE}${WORLD}${AIR}void main(){if(gone(wp.xz)>0.)discard;vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;float an=atan(wp.x,wp.z);
      float st=fbm(vec2(an*26.,wp.y*.45)),band=fbm(vec2(an*3.,wp.y*.33+st*.8)),fine=vn(vec2(an*160.,wp.y*3.));
      float layer=smoothstep(.35,.65,vn(vec2(an*2.,wp.y*.35+st*1.6)));vec3 rock=mix(vec3(.018,.020,.028),vec3(.058,.056,.062),band)*(.55+.7*st)*(.8+.35*fine)*(.7+.45*layer);
      float moss=smoothstep(.15,.6,n.y)*smoothstep(-110.,-6.,wp.y)*smoothstep(.35,.6,fbm(vec2(an*40.,wp.y*.8)));rock=mix(rock,vec3(.016,.036,.030)*(.7+.6*st),moss*.85);
      float soil=1.-smoothstep(.02,.05,vt);rock=mix(rock,vec3(.010,.009,.008)*(.5+.6*fine)*(.6+.6*vn(vec2(an*400.,wp.y*.4))),soil);
      float l=max(dot(n,normalize(uMoonDir)),0.),w=dot(n,normalize(uMoonDir))*.5+.5;vec3 c=rock*(.35+.9*w)+vec3(.30,.38,.52)*l*(.10+.12*band)*uMoonI;
      c*=mix(1.,.28,smoothstep(-8.,-150.,wp.y));c+=uFogW*max(dot(n,vec3(.55,0.,-.84)),0.)*.04;gl_FragColor=vec4(air(c,wp,.0021),1.);}`
    });
    const o = new T8.Mesh(g, m);
    o.frustumCulled = false;
    scene.add(o);
    const rv = [], ri = [], rt = [];
    const tube = (x, y, z, len, w, ph) => {
      const N = 6, base = rv.length / 3, dx = (rnd() - 0.5) * 0.6, dz = (rnd() - 0.5) * 0.6;
      for (let k = 0; k <= N; k++) {
        const u = k / N, px = x + dx * u * len * 0.25 + Math.sin(u * 3 + ph) * 0.25 * u, py = y - u * len, pz = z + dz * u * len * 0.25 + Math.cos(u * 2.4 + ph) * 0.25 * u, ww = w * (1 - u * 0.85);
        for (let s = 0; s < 3; s++) {
          const a = s / 3 * 6.283;
          rv.push(px + Math.cos(a) * ww, py, pz + Math.sin(a) * ww);
          rt.push(u, ph);
        }
      }
      for (let k = 0; k < N; k++) for (let s = 0; s < 3; s++) {
        const a = base + k * 3 + s, b = base + k * 3 + (s + 1) % 3;
        ri.push(a, b, a + 3, b, b + 3, a + 3);
      }
    };
    for (let k = 0; k < 520; k++) {
      const a = rnd() * 6.283, sx = Math.sin(a), cz = Math.cos(a), r = rimR(sx, cz) + EDGE - 0.4 - rnd() * 1.6, y = height(sx * r, cz * r) - 1 - rnd() * 2.6;
      tube(sx * r, y, cz * r, 1.2 + Math.pow(rnd(), 2) * 8, 0.04 + rnd() * 0.09, rnd() * 6);
    }
    const rg = new T8.BufferGeometry();
    rg.setAttribute("position", new T8.Float32BufferAttribute(rv, 3));
    const ra = [];
    for (let k = 0; k < rt.length; k += 2) ra.push(rt[k], rt[k + 1]);
    rg.setAttribute("q", new T8.Float32BufferAttribute(ra, 2));
    rg.setIndex(ri);
    const roots = new T8.Mesh(rg, new T8.ShaderMaterial({ uniforms: pick(...AIRU4), vertexShader: `uniform float uT;attribute vec2 q;varying vec3 wp;varying float u;void main(){u=q.x;vec3 p=position;p.xz+=vec2(sin(uT*.7+q.y),cos(uT*.6+q.y*1.3))*.12*q.x*q.x;wp=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`, fragmentShader: `varying vec3 wp;varying float u;${NOISE}${WORLD}${AIR}void main(){if(gone(wp.xz)>0.)discard;vec3 c=mix(vec3(.020,.017,.016),vec3(.020,.040,.034),u)*(.8+.5*vn(wp.xz*9.));gl_FragColor=vec4(air(c,wp,.0040),1.);}` }));
    roots.frustumCulled = false;
    scene.add(roots);
    const stoneM = new T8.ShaderMaterial({ uniforms: pick(...AIRU4), vertexShader: m.vertexShader.replace("attribute float t;", "float t=.5;"), fragmentShader: m.fragmentShader });
    const drift2 = [];
    for (let k = 0; k < 7; k++) {
      const a = k / 7 * 6.283 + rnd(), R6 = 60 + rnd() * 70, s = new T8.Mesh(isleGeo(3 + rnd() * 6, 4 + rnd() * 7, k * 7 + 3), stoneM);
      s.position.set(Math.sin(a) * R6, -55 - rnd() * 70, Math.cos(a) * R6);
      s.rotation.y = rnd() * 6;
      s.userData = { y: s.position.y, ph: rnd() * 6 };
      scene.add(s);
      drift2.push(s);
    }
    return { mesh: o, roots, drift: drift2, all: [o, roots, ...drift2], update(t) {
      for (const s of drift2) {
        s.position.y = s.userData.y + Math.sin(t * 0.09 + s.userData.ph) * 1.2;
        s.rotation.y += 4e-4;
      }
    } };
  }
  function stream(scene) {
    const W = 0.85, pts = [];
    let z = STREAM.z0;
    for (; z > -200; z -= 0.7) {
      const x = streamX(z), r = Math.hypot(x, z);
      if (r > rimR(x / r, z / r) + EDGE - 0.6) break;
      pts.push([x, z]);
    }
    STREAM.z1 = z;
    const v = [], uv = [], ix = [];
    let L2 = 0;
    pts.forEach(([x, z2], k) => {
      const [x2, z22] = pts[Math.min(k + 1, pts.length - 1)], [x0, z0] = pts[Math.max(k - 1, 0)], tx = x2 - x0, tz = z22 - z0, tl = Math.hypot(tx, tz) || 1, nx = tz / tl, nz = -tx / tl;
      if (k) L2 += Math.hypot(x - pts[k - 1][0], z2 - pts[k - 1][1]);
      const y = Math.max(height(x, z2) + 0.24, POND + 0.02);
      for (const s of [-1, 1]) {
        const ww = W * (1 + 0.25 * Math.sin(k * 0.3));
        v.push(x + nx * ww * s, y, z2 + nz * ww * s);
        uv.push(s * 0.5 + 0.5, L2);
      }
      if (k) {
        const b = (k - 1) * 2;
        ix.push(b, b + 2, b + 1, b + 1, b + 2, b + 3);
      }
    });
    const sg = new T8.BufferGeometry();
    sg.setAttribute("position", new T8.Float32BufferAttribute(v, 3));
    sg.setAttribute("uv", new T8.Float32BufferAttribute(uv, 2));
    sg.setIndex(ix);
    const u = pick(...AIRU4), water = new T8.Mesh(sg, new T8.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: u,
      vertexShader: `varying vec3 wp;varying vec2 q;void main(){q=uv;wp=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec3 wp;varying vec2 q;${NOISE}${WORLD}${AIR}void main(){if(gone(wp.xz)>0.)discard;float e=abs(q.x-.5)*2.,f=vn(vec2(q.x*5.,q.y*1.4-uT*1.9))*.6+vn(vec2(q.x*11.,q.y*3.-uT*3.1))*.4;vec3 view=normalize(cameraPosition-wp);float F=.25+.75*pow(1.-max(view.y,0.),3.);
      vec3 sky=mix(uFog,uFogW,warmSide(-view.xz)*.6)*.9;vec3 c=mix(vec3(.003,.007,.011),sky*.6,F);vec3 h=normalize(view+normalize(uMoonDir));c+=vec3(.55,.68,.85)*pow(max(h.y,0.),60.)*smoothstep(.55,.85,f)*1.6*uMoonI+vec3(.30,.40,.55)*smoothstep(.7,.95,f)*.10;
      gl_FragColor=vec4(air(c,wp,.0050),smoothstep(1.,.55,e)*.92);}`
    }));
    water.renderOrder = 1;
    water.frustumCulled = false;
    scene.add(water);
    const [ex, ez] = pts[pts.length - 1], er = Math.hypot(ex, ez), ox = ex / er, oz = ez / er, sx = oz, sz = -ox, ey = Math.max(height(ex, ez) + 0.24, POND), FH = 120, fv = [], fu = [], fi = [], NS = 60;
    for (let k = 0; k <= NS; k++) {
      const s = k / NS, out = 1.4 + 2.2 * Math.sqrt(s) + s * 6, y = ey - (s < 0.04 ? s / 0.04 * 0.6 : 0.6 + (s - 0.04) * FH), w = W * (1 + s * 5.5);
      for (const g of [-1, 1]) {
        fv.push(ex + ox * out + sx * w * g, y, ez + oz * out + sz * w * g);
        fu.push(g * 0.5 + 0.5, s);
      }
      if (k) {
        const b = (k - 1) * 2;
        fi.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
      }
    }
    const fg = new T8.BufferGeometry();
    fg.setAttribute("position", new T8.Float32BufferAttribute(fv, 3));
    fg.setAttribute("uv", new T8.Float32BufferAttribute(fu, 2));
    fg.setIndex(fi);
    const fall = new T8.Mesh(fg, new T8.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T8.DoubleSide,
      uniforms: u,
      vertexShader: `varying vec3 wp;varying vec2 q;void main(){q=uv;wp=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec3 wp;varying vec2 q;${NOISE}${WORLD}${AIR}void main(){if(gone(wp.xz)>0.)discard;float e=abs(q.x-.5)*2.,s=q.y;float st=vn(vec2(q.x*(14.-8.*s),s*30.-uT*2.6))*.6+vn(vec2(q.x*31.,s*70.-uT*4.))*.4;
      float a=smoothstep(.38,.75,st+.25*(1.-s))*smoothstep(1.,.35+.3*s,e)*(1.-smoothstep(.35,1.,s))*(.75+.25*(1.-s));float mist=smoothstep(.15,.9,s)*smoothstep(1.,.1,e)*vn(vec2(q.x*4.,s*8.-uT*.4))*.45*(1.-smoothstep(.75,1.,s));
      vec3 c=mix(vec3(.36,.42,.52),vec3(.62,.68,.78),st)*(.40+.35*uMoonI);gl_FragColor=vec4(air(c,wp,.0024),max(a*.75,mist*.6));}`
    }));
    fall.renderOrder = 2;
    fall.frustumCulled = false;
    scene.add(fall);
    const mg = new T8.InstancedBufferGeometry();
    mg.setAttribute("position", new T8.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0], 3));
    mg.setIndex([0, 1, 2, 1, 3, 2]);
    const N = 22, mo = new Float32Array(N * 4);
    for (let k = 0; k < N; k++) {
      const s = k < 4 ? 0.01 + k * 0.01 : 0.3 + 0.7 * rnd(), out = 2 + s * 9 + (rnd() - 0.5) * 4, side = (rnd() - 0.5) * (3 + s * 14);
      mo.set([ex + ox * out + sx * side, ey - s * FH * 0.95, ez + oz * out + sz * side, k < 4 ? 1.5 + rnd() : 6 + s * 16], k * 4);
    }
    mg.setAttribute("o", new T8.InstancedBufferAttribute(mo, 4));
    mg.instanceCount = N;
    const mist = new T8.Mesh(mg, new T8.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: u,
      vertexShader: `uniform float uT;attribute vec4 o;varying vec2 q;varying vec3 wp;varying float vs;void main(){vec3 c=o.xyz+vec3(sin(uT*.07+o.x)*2.,sin(uT*.05+o.z)*1.5,0.);vec4 m=viewMatrix*vec4(c,1.);m.xy+=position.xy*o.w;q=position.xy;vs=o.w;wp=c;gl_Position=projectionMatrix*m;}`,
      fragmentShader: `varying vec2 q;varying vec3 wp;varying float vs;${NOISE}${WORLD}${AIR}void main(){float d=length(q);if(d>1.)discard;float n=fbm(q*1.5+vs+uT*.02);float a=smoothstep(1.,.2,d)*smoothstep(.3,.8,n+.3*(1.-d))*.13;gl_FragColor=vec4(air(vec3(.34,.40,.50)*(.5+.4*uMoonI),wp,.0030),a);}`
    }));
    mist.renderOrder = 2;
    mist.frustumCulled = false;
    scene.add(mist);
    return { water, fall, mist, all: [water, fall, mist], end: V5(ex, ey, ez), out: V5(ox, 0, oz) };
  }
  function streamD(x, z) {
    if (z > STREAM.z0 + 1 || STREAM.z1 === null || z < STREAM.z1) return 99;
    return Math.abs(x - streamX(z));
  }

  // src/hair.js
  var T9 = THREE;
  var V6 = () => new T9.Vector3();
  var SC = 1.12;
  var NN = 12;
  var TW = NN + 2;
  var clamp = (x, a, b) => x < a ? a : x > b ? b : x;
  var lerp = (a, b, t) => a + (b - a) * t;
  var ss = (a, b, x) => {
    x = clamp((x - a) / (b - a), 0, 1);
    return x * x * (3 - 2 * x);
  };
  var DOCK = 0.4 * SC;
  var TLEN = 1.2 * SC;
  var LIGHTS = `uniform vec3 uLD[3],uLC[3],uHS,uHG;`;
  var HAIR = `
vec3 hairLit(vec3 t,vec3 n,vec3 v,vec3 b,float sh,float ao,float glow){ao=clamp(ao,0.,1.7);vec3 c=b*mix(uHG,uHS,.5+.5*n.y)*ao*.36;
  for(int i=0;i<3;i++){vec3 l=uLD[i];float tl=dot(t,l),nl=dot(n,l),dif=sqrt(max(0.,1.-tl*tl))*clamp(nl*.72+.28,0.,1.);
    vec3 h=normalize(l+v);float a=dot(normalize(t+n*(sh-.10)),h),d=dot(normalize(t+n*(sh*1.4+.16)),h);
    float s1=pow(max(0.,1.-a*a),70.),s2=pow(max(0.,1.-d*d),11.),up=smoothstep(-.25,.45,nl);
    float tt=pow(max(dot(-v,l),0.),5.)*sqrt(max(0.,1.-tl*tl));
    c+=uLC[i]*ao*(b*dif*.31+vec3(.95,.97,1.)*min(s1,1.)*up*.13+b*s2*up*.11+b*tt*glow*.13);}
  return c;}`;
  var Hair = {
    hair(q) {
      const P = this.pos, n = P.length / 3, earB = [this.B.ear_1_l, this.B.ear_1_r], isEar = (i) => {
        for (let k = 0; k < 4; k++) if (this.wt[i * 4 + k] > 0.1 && earB.includes(this.sj[i * 4 + k])) return true;
        return false;
      };
      const I = this.idx, NY = 60, NZ = 64, y0 = 0.75, z0 = 0, st = 0.025, X = this.cx = new Float32Array(NY * NZ), FX = 25, F = this.cf = new Float32Array(NY * FX).fill(-9), fx0 = -0.18, fs = 0.015;
      this.cg = { NY, NZ, y0, z0, st, FX, fx0, fs };
      const ear = new Uint8Array(n);
      for (let i = 0; i < n; i++) ear[i] = isEar(i) ? 1 : 0;
      const splat = (a, b, c, u, w, v, map, nu, u0, su) => {
        const m = 4;
        for (let i = 0; i <= m; i++) for (let j = 0; j <= m - i; j++) {
          const p = i / m, r = j / m, o = 1 - p - r, U_ = P[a * 3 + u] * o + P[b * 3 + u] * p + P[c * 3 + u] * r, W = P[a * 3 + 1] * o + P[b * 3 + 1] * p + P[c * 3 + 1] * r, Q2 = P[a * 3 + v] * o + P[b * 3 + v] * p + P[c * 3 + v] * r;
          const iu = Math.round((U_ - u0) / su), iw = Math.round((W - y0) / st);
          if (iu >= 0 && iu < nu && iw >= 0 && iw < NY) {
            const k = iw * nu + iu;
            if (Q2 > map[k]) map[k] = Q2;
          }
        }
      };
      for (let t = 0; t < I.length; t += 3) {
        const a = I[t], b = I[t + 1], c = I[t + 2];
        if (ear[a] || ear[b] || ear[c] || P[a * 3 + 2] < -0.05) continue;
        splat(a, b, c, 2, 1, 0, X, NZ, z0, st);
        if (P[a * 3 + 1] > 1.35 && P[a * 3 + 2] > 1.05) splat(a, b, c, 0, 1, 2, F, FX, fx0, fs);
      }
      for (let i = 1; i < NY - 1; i++) for (let j = 0; j < FX; j++) if (F[i * FX + j] < -1) F[i * FX + j] = -9;
      const near = (x, y, z) => {
        let b = 0, bd = 9;
        for (let i = 0; i < n; i++) {
          if (ear[i]) continue;
          const d = (P[i * 3] - x) ** 2 + (P[i * 3 + 1] - y) ** 2 + (P[i * 3 + 2] - z) ** 2;
          if (d < bd) {
            bd = d;
            b = i;
          }
        }
        return b;
      };
      const topT = this.ct = new Float32Array(64);
      const top = (z) => {
        let y = -9;
        for (let i = 0; i < n; i++) if (!ear[i] && Math.abs(P[i * 3]) < 0.03 && Math.abs(P[i * 3 + 2] - z) < 0.03 && P[i * 3 + 1] > y) y = P[i * 3 + 1];
        return y;
      };
      const cz = (u) => lerp(1.175, 0.345, u), cy = [];
      for (let i = 0; i < 40; i++) cy.push(top(cz(i / 39)));
      const cs = (u) => {
        const f = clamp(u, 0, 1) * 39, i = Math.floor(f), g2 = (j) => {
          let s = 0;
          for (let k = -2; k <= 2; k++) s += cy[clamp(j + k, 0, 39)];
          return s / 5;
        };
        return lerp(g2(i), g2(Math.min(39, i + 1)), f - i);
      };
      for (let i = 0; i < 64; i++) topT[i] = top(i * 0.02);
      const skin = (x, y, z) => {
        const i = near(x, y, z);
        return { w: [...this.wt.slice(i * 4, i * 4 + 4)], j: [...this.sj.slice(i * 4, i * 4 + 4)] };
      };
      const G = [], groups = [];
      const nv = (x, y, z) => new T9.Vector3(x, y, z);
      for (const side of [-1, 1]) {
        const N = side < 0 ? 24 : 12, a = G.length, u1 = side < 0 ? 1 : 0.86;
        for (let i = 0; i < N; i++) {
          const u = i / (N - 1) * u1, z = cz(u), y = cs(u), sl = cs(Math.min(1, u + 0.03)) - cs(Math.max(0, u - 0.03)), dz = cz(Math.min(1, u + 0.03)) - cz(Math.max(0, u - 0.03)), al = nv(0, sl, dz).normalize();
          const L2 = side < 0 ? lerp(0.46, 0.66, ss(0, 0.4, u)) * lerp(1, 0.4, ss(0.66, 1, u)) : lerp(0.42, 0.55, ss(0, 0.4, u)) * lerp(1, 0.42, ss(0.55, 1, u));
          G.push({ r: nv(side * 3e-3, y - 6e-3, z), sk: skin(0, y, z), d: nv(side * 0.84, 0.36, -0.22).normalize(), al, L: L2 * (0.94 + 0.12 * rnd()), side, kind: 0, u });
        }
        groups.push({ a, n: N, side, kind: 0 });
      }
      for (const side of [-1, 1]) {
        const N = 15, a = G.length;
        for (let i = 0; i < N; i++) {
          const u = lerp(-0.035, 0.985, i / (N - 1)), z = cz(u), y = cs(u), al = nv(0, cs(Math.min(1, u + 0.04)) - cs(Math.max(0, u - 0.04)), cz(u + 0.04) - cz(u - 0.04)).normalize();
          G.push({ r: nv(-side * 0.024, y - 0.01, z), sk: skin(0, y, z), d: nv(side * lerp(0.56, 0.95, ss(0.6, 0.95, u)), lerp(0.62, 0.2, ss(0.6, 0.95, u)), lerp(-0.5, 0.1, ss(0.6, 0.95, u))).normalize(), al, L: 0.23 * lerp(1, 0.34, ss(0.62, 1, u)), side, kind: 0, crest: 1, u });
        }
        groups.push({ a, n: N, side, kind: 0, crest: 1 });
      }
      {
        const a = G.length, N = 8;
        for (let i = 0; i < N; i++) {
          const k = (i / (N - 1) - 0.5) * 2, x = k * 0.034;
          G.push({ r: nv(x, top(1.235) - 4e-3 - 6e-3 * k * k, 1.232 + 0.012 * (1 - k * k)), sk: skin(x, 1.95, 1.25), d: nv(k * 0.5 - 0.05, 0.42, 0.85).normalize(), al: nv(1, 0, 0), L: lerp(0.335, 0.27, k * k) * (0.95 + 0.1 * rnd()), side: 1, kind: 1, u: i / (N - 1), k });
        }
        groups.push({ a, n: N, kind: 1 });
      }
      {
        const a = G.length;
        G.push({ kind: 3, L: TLEN, side: 0, u: 0 });
        const N = 24;
        for (let i = 0; i < N; i++) {
          const hi = i < 13, f = hi ? i / 12 : (i - 12.5) / 11, ph = hi ? (f - 0.5) * 4.3 : (i * 0.618 % 1 - 0.5) * 4.7;
          G.push({ kind: 2, hi, at: hi ? -0.05 + 0.045 * Math.abs(f - 0.5) * 2 + 0.02 * (i % 2) : f * 0.8 * DOCK, an: -Math.PI / 2 + ph, rr: 0.72 + 0.28 * (i * 0.37 % 1), L: 0, side: 0, u: f });
        }
        for (let i = 1; i <= N; i++) {
          const g2 = G[a + i];
          g2.L = (TLEN - g2.at) * lerp(0.99, 0.78, i * 0.37 % 1);
        }
        this.spI = a;
        groups.push({ a: a + 1, n: N, kind: 2 });
      }
      this.G = G;
      const M = G.length;
      this.hp = new Float32Array(M * NN * 3);
      this.ho = new Float32Array(M * NN * 3);
      this.fr = new Float32Array(M * 6);
      this.tex = new T9.DataTexture(new Float32Array(M * TW * 4), TW, M, T9.RGBAFormat, T9.FloatType);
      this.tex.minFilter = this.tex.magFilter = T9.NearestFilter;
      for (const g2 of G) {
        g2.seg = g2.L * (g2.kind < 2 ? SC : 1) / (NN - 1);
        g2.bend = new Float32Array(NN);
        for (let k = 1; k < NN; k++) g2.bend[k] = g2.kind === 3 ? 0.022 * (1 - k / NN) : g2.kind === 1 ? 0.012 * (1 - k / NN) ** 3 : g2.crest ? 0.03 * (1 - k / NN) : 0.01 * Math.max(0, 1 - k / 5);
        if (g2.r) {
          g2.ia = new Float32Array(3);
        }
      }
      const faceZ = (x, y) => {
        const f = clamp((x - fx0) / fs, 0, FX - 1.001), i = f | 0, h = clamp((y - y0) / st, 0, NY - 1.001), j = h | 0, g2 = (a, b) => F[b * FX + a];
        let m = -9;
        for (const b of [j, j + 1]) for (const a of [i, i + 1]) m = Math.max(m, g2(a, b));
        const v = (a, b) => g2(a, b) < -1 ? m : g2(a, b), u = f - i, w = h - j;
        return (v(i, j) * (1 - u) + v(i + 1, j) * u) * (1 - w) + (v(i, j + 1) * (1 - u) + v(i + 1, j + 1) * u) * w;
      };
      for (const g2 of G) if (g2.kind === 1) {
        const n2 = NN - 1, sg = g2.L / n2, A = g2.A = new Float32Array(NN * 3), B = g2.Bk = new Float32Array(NN * 3), k = g2.k;
        let x = g2.r.x, y = g2.r.y, z = g2.r.z, X2 = x, Y = y, Z = z;
        for (let i = 1; i < NN; i++) {
          const u = i / n2, lx = k * (0.1 + 0.44 * ss(0, 0.45, u) * (1 - 0.6 * u)) - 0.05;
          let a = i < 3 ? [0.35, -0.25][i - 1] : -1.15;
          for (let t = 0; t < 14; t++) {
            const ny = y + Math.sin(a) * sg, nx = x + lx * sg, nz = z + Math.cos(a) * sg, lim = ny > 1.95 ? -9 : faceZ(nx, ny) + 0.012 + 0.016 * Math.sin(Math.PI * Math.min(1, u * 1.2));
            if (nz < lim) a += 0.09;
            else break;
          }
          let dx = lx, dy = Math.sin(a), dz = Math.cos(a), l = 1 / Math.hypot(dx, dy, dz);
          A[i * 3] = dx * l;
          A[i * 3 + 1] = dy * l;
          A[i * 3 + 2] = dz * l;
          x += dx * l * sg;
          y += dy * l * sg;
          z += dz * l * sg;
          const past = ss(0.35, 0.75, u), tz = Z - sg * 0.9, ty = top(Math.min(1.24, tz)) + 0.02 + (0.012 + 0.03 * (g2.u * 7.3 % 1)) * Math.sin(Math.PI * Math.min(1, u * 1.1));
          dx = past * (k * 0.55 + 0.12 * Math.sin(k * 9));
          dy = i < 2 ? 0.8 : clamp((ty - Y) / sg, -0.7, 0.7);
          dz = i < 2 ? -0.35 : -1;
          l = 1 / Math.hypot(dx, dy, dz);
          B[i * 3] = dx * l;
          B[i * 3 + 1] = dy * l;
          B[i * 3 + 2] = dz * l;
          X2 += dx * l * sg;
          Y += dy * l * sg;
          Z += dz * l * sg;
        }
      }
      const rows = [], cards = (gr, NL, NC, NS, o) => {
        for (let l = 0; l < (NL * Math.sqrt(q) | 0); l++) {
          let A, Bq, mx;
          const NLq = NL * Math.sqrt(q) | 0;
          const lu = (l + 0.5 + (rnd() - 0.5) * 0.9) / NLq;
          if (gr.kind === 2) {
            A = gr.a + l % gr.n;
            Bq = gr.a + (rnd() * gr.n | 0);
            mx = rnd() * 0.3;
          } else {
            const f2 = clamp(lu, 0, 0.9999) * (gr.n - 1);
            A = gr.a + Math.floor(f2);
            Bq = A + 1;
            mx = f2 - Math.floor(f2);
          }
          const lay = gr.kind === 2 ? rnd() : Math.pow(rnd(), 0.8), ls = rnd(), R6 = o.R * (0.7 + 0.7 * rnd()), len = o.len[0] + (o.len[1] - o.len[0]) * Math.pow(rnd(), gr.kind === 2 ? 1.1 : 0.7), tw = rnd();
          const f = Math.sqrt(q), w1 = q < 1 ? 1.3 : 1, n1 = o.core ? Math.max(2, o.core * f | 0) : 0, n2 = Math.max(3, NC * f | 0), n0 = NS * f | 0;
          for (let i = 0; i < n1 + n2 + n0; i++) {
            const c = i < n1 ? 1 : i < n1 + n2 ? 2 : 0, an = rnd() * 6.283, r = Math.sqrt(rnd()) * (c === 1 ? 0.62 : c ? 1 : 1.15), along = (rnd() - 0.5) * o.root, across = (rnd() - 0.5) * o.part, own = gr.crest ? 0.35 + 0.65 * rnd() : 1;
            rows.push([A, Bq, mx, rnd(), along, across, c === 1 ? lay * 0.86 : lay, (c === 1 ? 42e-4 : c ? o.cw : o.sw) * (c ? w1 : 1) * (0.72 + 0.56 * rnd()), Math.cos(an) * r, Math.sin(an) * r, clamp(own * len * (c === 1 ? 0.8 + 0.1 * rnd() : c ? 0.86 + 0.16 * rnd() : 0.8 + 0.28 * rnd()), 0.2, 1), c, gr.kind, ls, R6, tw]);
          }
        }
      };
      cards(groups[0], 92, 17, 14, { core: 8, R: 0.022, root: 0.052, part: 0.03, len: [0.62, 1], cw: 5e-3, sw: 5e-4 });
      cards(groups[1], 58, 14, 12, { core: 7, R: 0.018, root: 0.052, part: 0.03, len: [0.6, 1], cw: 5e-3, sw: 5e-4 });
      for (const k of [2, 3]) cards(groups[k], 84, 9, 9, { core: 0, R: 0.02, root: 0.12, part: 0.06, len: [0.45, 1], cw: 3e-3, sw: 46e-5 });
      cards(groups[4], 22, 14, 22, { core: 4, R: 0.012, root: 0.016, part: 0.014, len: [0.72, 1], cw: 44e-4, sw: 45e-5 });
      cards(groups[5], 100, 17, 13, { core: 8, R: 0.034, root: 0.046, part: 0.012, len: [0.5, 1], cw: 78e-4, sw: 6e-4 });
      for (let i = rows.length - 1; i > 0; i--) {
        const j = rnd() * (i + 1) | 0;
        [rows[i], rows[j]] = [rows[j], rows[i]];
      }
      const strip = (SEG) => {
        const v = [], ix = [];
        for (let i = 0; i <= SEG; i++) v.push(-1, i / SEG, 0, 1, i / SEG, 0);
        for (let i = 0; i < SEG; i++) {
          const a = i * 2;
          ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
        }
        return [v, ix];
      };
      const inst2 = (R6) => [0, 1, 2, 3].map((k) => {
        const a = new Float32Array(R6.length * 4);
        for (let i = 0; i < R6.length; i++) for (let j = 0; j < 4; j++) a[i * 4 + j] = R6[i][k * 4 + j];
        return new T9.InstancedBufferAttribute(a, 4);
      });
      const geo = (SEG, at, n2) => {
        const g2 = new T9.InstancedBufferGeometry(), [v, ix] = strip(SEG);
        g2.setAttribute("position", new T9.Float32BufferAttribute(v, 3));
        g2.setIndex(ix);
        at.forEach((a, k) => g2.setAttribute("s" + (k + 1), a));
        g2.instanceCount = n2;
        return g2;
      };
      const key = (r) => r[12] === 2 ? Math.hypot(r[8], r[9]) : r[6], out = (a, b) => key(a) - key(b);
      const R1 = rows.filter((r) => r[11] === 1), R22 = rows.filter((r) => r[11] === 2).sort(out), R0 = rows.filter((r) => !r[11]).sort(out), g = geo(9, inst2(R1), R1.length), gt = geo(10, inst2(R22), R22.length), gs = geo(9, inst2(R0), R0.length);
      this.hairTris = R1.length * 18 + R22.length * 20 + R0.length * 18;
      const L3 = () => [V6(), V6(), V6()];
      Object.assign(this.lu3 = {}, { uLD: { value: L3() }, uLC: { value: L3() }, uHS: { value: V6() }, uHG: { value: V6() } });
      this.hu = { uTex: { value: this.tex }, uT: U.uT, uMoonDir: U.uMoonDir, uStar: this.u.uStar, uGone: this.u.uGone, uHover: this.u.uHover, uPix: { value: 1e-3 }, uFlow: { value: 0 }, uKeep: { value: 1 }, ...this.lu3 };
      const body = `attribute vec4 s1,s2,s3,s4;uniform sampler2D uTex;uniform float uPix,uT,uFlow,uKeep;varying vec3 vTan,wp,vNo,vSd;varying vec4 vI,vK;varying float vA;
      vec3 nd(float g,float f){float m=${NN - 1}.;f=clamp(f,0.,1.)*m;float i=min(floor(f),m-1.),t=f-i;int gi=int(g+.5),a=int(i);
        vec3 p0=texelFetch(uTex,ivec2(max(a-1,0),gi),0).xyz,p1=texelFetch(uTex,ivec2(a,gi),0).xyz,p2=texelFetch(uTex,ivec2(a+1,gi),0).xyz,p3=texelFetch(uTex,ivec2(min(a+2,${NN - 1}),gi),0).xyz;
        return .5*((2.*p1)+(-p0+p2)*t+(2.*p0-5.*p1+4.*p2-p3)*t*t+(-p0+3.*p1-3.*p2+p3)*t*t*t);}
      vec3 Ou,Al;vec4 o4;
      vec3 at(float t){float f=t*s3.z;vec3 p=mix(nd(s1.x,f),nd(s1.y,f),s1.z);bool tail=s4.x>1.5;
        // the lock gathers toward its own tip and wanders as one, its hairs stray a little
        float gather=mix(1.,.22,smoothstep(.05,1.,t)),R=s4.z*(tail?mix(.55,1.25,smoothstep(0.,.35,t))*gather*mix(1.,.72,t):mix(.75,1.15,smoothstep(0.,.3,t))*gather);
        float w=smoothstep(0.,.75,t),a1=t*(6.+4.5*s4.w)*s3.z+s4.y*40.,a2=t*(12.+7.*s4.w)+s4.y*70.;float am=tail?.022:s4.x>.5?.007:.019;
        p+=Ou*s2.y*(1.-smoothstep(.1,.7,t));if(s4.x<.5&&o4.w<.5)p+=Al*(fract(s4.w*7.3)-.5)*min(.16,o4.w*.34)*t; // roots scattered over the crest, short hair leaning either way
        p+=Al*(s2.x*(1.-.55*t)+(sin(a1)*am+sin(a2)*am*.35)*w+s3.x*R)+Ou*(s2.z*(tail?.004:.026)*smoothstep(0.,.22,t)*(1.-.35*t)+s3.y*R*.75+cos(a1*.8+1.)*am*.5*w);
        if(tail){float q=t*t*s3.z*s3.z,h=s4.y*6.2832*3.;p+=(Al*cos(h)+Ou*sin(h)*.8)*(.10*q*(.35+.65*s4.w))+Al*sin(t*5.+s4.y*25.)*.030*q;} // each lock finds its own way down
        p+=(Al*sin(t*17.+s1.w*50.)+Ou*cos(t*14.+s1.w*80.))*(.0016+.0040*s1.w*s1.w*t)*t;return p;}
      // a lock's width along its length: a fine root, a full body, then a long run out to a point
      const float TA=.34,TP=1.55;float prof(float t){return 1.-pow(clamp((t-TA)/(1.-TA),0.,1.),TP);}
      void main(){float t=position.y;int ga=int(s1.x+.5);o4=texelFetch(uTex,ivec2(${NN},ga),0);Ou=o4.xyz;float lw=o4.w;vec4 a4=texelFetch(uTex,ivec2(${NN + 1},ga),0);Al=a4.xyz;vec3 Cu=cross(Ou,Al)*a4.w;bool card=s3.w>.5,tl=s4.x>1.5;
        // never thinner than about a pixel: the solid part stops where it would be, the soft part carries on and fades
        float D0=distance(cameraPosition,at(.5)),hm=uPix*D0*.56,w,thin=s4.x<.5?mix(.40,1.,smoothstep(.08,.34,lw))*(lw<.5?1.-.72*uFlow:1.):1.;vA=1.; // the crest tuft melts into the mane at speed and fades out at the withers

#ifdef SOFT

        if(fract(s1.w*7.7)>uKeep){gl_Position=vec4(2.,2.,2.,1.);return;}
        if(card){float r0=tl?0.:(.02+.13*fract(s1.w*31.7))*min(1.,.55/max(lw,.2)),q=thin*s2.w*prof(t)*mix(tl?.35:.16,1.,smoothstep(0.,tl?.14:.30,t));w=max(q,hm*1.3);vA=min(1.,q/w*1.15)*smoothstep(1.,.86,t)*smoothstep(tl?0.:r0*.3,tl?.05:r0+.10,t);}
        else{float q=s2.w*(1.-.72*t*t);w=max(q,hm);vA=min(1.,q/w*1.25)*smoothstep(1.,.80,t)*smoothstep(0.,.06,t);}

#else

        if(thin<.45&&uFlow>.2){gl_Position=vec4(2.,2.,2.,1.);return;}float W=max(s2.w*thin,hm*1.45);float t1=TA+(1.-TA)*pow(clamp(1.-hm/W,0.,1.),1./TP);t=mix(tl?0.:.05+.16*fract(s1.w*17.3),t1,t);w=max(hm*smoothstep(0.,.08,position.y+.02),W*prof(t)*mix(tl?.30:.10,1.,smoothstep(0.,tl?.16:.34,t)));

#endif

        vec3 a=at(t),b=at(t>.96?t-.035:t+.035);vec3 tn=normalize(t>.96?a-b:b-a),vd=normalize(cameraPosition-a),s=normalize(cross(tn,vd)+1e-5);
        vec3 lk=Al*s3.x+Ou*s3.y;Ou=normalize(mix(Ou,texelFetch(uTex,ivec2(${NN},int(s1.y+.5)),0).xyz,s1.z)+1e-4);vec3 sh=normalize(cross(Al,tn)+1e-4);sh*=dot(sh,Ou+(tl?vec3(0.):Cu*.8))<0.?-1.:1.; // the sheet's own normal, so it stays lit where hair arcs over the crest
        vNo=normalize(sh*(tl?.7:.85)+lk*(tl?.45:.6)+(tl?vec3(0.,.15,0.):Cu*.15)+vd*(tl?.6:.3));vSd=s;wp=a+s*position.x*w;vTan=tn;vI=vec4(t,s1.w,position.x,s3.w);vK=vec4(s4.y,s2.z*.65+.35*(.5+.5*s3.y),s4.x,lw);gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`.replace(/\\n/g, "\n");
      const cut = `varying vec3 vTan,wp,vNo,vSd;varying vec4 vI,vK;varying float vA;uniform float uGone;
      float n1(float x,float k){float i=floor(x),f=x-i;f=f*f*(3.-2.*f);return mix(h21(vec2(i,k)),h21(vec2(i+1.,k)),f);}
      // a soft card is a flat bundle of hairs. Near, they part and end at different lengths; far off they melt into an even veil
      float strands(out float tone){float x=clamp(vI.z,-1.,1.),t=clamp(vI.x,0.,1.);tone=.35+.3*vI.y;

#ifndef SOFT
 tone*=.86;return 1.;
#else
 if(vI.w<.5)return vA;float k1=floor(vI.y*977.),c=(x*.5+.5)*7.+sin(t*9.+vI.y*60.)*.5+sin(t*21.+vI.y*90.)*.2,fw=max(fwidth(c),1e-4),far=smoothstep(.55,1.2,fw);
        float a1=n1(c*.34+3.,k1)-.5,a2=n1(c*1.1+40.,k1)-.5;tone+=a1*.5*(1.-smoothstep(.9,2.4,fw))+a2*.35*(1.-smoothstep(.4,1.,fw));
        float id=floor(c),f=c-id,h=h21(vec2(id+3.,k1)),h2=h21(vec2(id*1.7+9.,k1));tone=mix(mix(tone,h,.6),tone,far);
        float end=.74+.34*h,wd=mix(.42,.20,smoothstep(.1,1.,t/end))*(.75+.45*h2),e=max(fw*.7,.10),st=(vK.z>1.5?.078*h2+.034*vI.y:.012/max(vK.w,.3)*h2);
        float nr=smoothstep(wd+e,wd-e,abs(f-.5-.16*(h2-.5)))*smoothstep(st,st+.02,t+.002)*smoothstep(end,end-.10,t),fr=mix(.78,.42,smoothstep(.1,1.,t));
        return mix(nr,fr,far)*(1.-pow(abs(x),3.)*mix(.35,1.,far))*vA;
#endif
 }`.replace(/\\n/g, "\n");
      const frag = `uniform vec3 uMoonDir;uniform float uStar,uHover,uT,uFlow;${LIGHTS}${NOISE}${cut}${HAIR}
      void main(){float tone;float al=strands(tone);float t=vI.x;if(uGone>0.)al*=1.-smoothstep(-.05,0.,uGone*1.75-(vn3(wp*5.5)*.36+vn(vec2(vI.y*90.,t*5.))*.26+vn3(wp*190.)*.43+.1*t));al=clamp(al,0.,1.);if(al<.02)discard; // sliver triangles extrapolate: never blend outside 0..1
        vec3 tn=normalize(vTan),v=normalize(cameraPosition-wp),n=normalize(vNo+normalize(vSd+1e-4)*vI.z*(vI.w>.5?.38:0.)+v*1e-3);n=normalize(n-tn*dot(n,tn)+v*2e-2);
        float lk=mix(vK.z<.5?.62:vK.x,vK.x,smoothstep(.06,.42,t)),deep=vK.y,ks=(tone-.5)*.10+(lk-.5)*.07;bool fl=vK.z>.5&&vK.z<1.5;
        vec3 b=mix(vec3(.50,.49,.475),vec3(.90,.89,.87),clamp(tone*.55+(vK.z>1.5?.25+.2*lk:lk*.45),0.,1.));b*=mix(vec3(.90,.895,.90),vec3(1.),smoothstep(0.,.30,t));if(vK.z>1.5)b*=mix(vec3(.84,.84,.86),vec3(1.),smoothstep(.0,.4,t)*.6+.4*lk);
        float ao=mix(1.,mix(vK.z>1.5?.66:.30,1.,smoothstep(.08,.85,deep)),smoothstep(.04,.34,t*vK.w))*(.70+.34*tone)*mix(.82,1.,lk);
        if(vK.z<.5)ao=mix(ao,1.,vK.w<.5?.65-.25*uFlow:.55*uFlow)*(1.+.62*(1.-.8*uFlow)*(1.-smoothstep(.08,.42,t*vK.w)));else if(vK.z>1.5)ao*=1.+.2*(1.-smoothstep(.1,.4,t));vec3 c=hairLit(tn,n,v,b,ks,ao,.35+.65*deep);{float L=max(c.r,max(c.g,c.b));c/=1.+max(L-.30,0.)*2.1;}c+=vec3(.5,.6,.8)*uHover*.03;
        vec3 sg=mix(vec3(.30,.55,1.),vec3(1.,.84,.6),vI.y*vI.y)*(.30+.9*pow(.5+.5*sin(t*7.-uT*3.+vI.y*30.),4.))*(1.-.4*t);c=mix(c,sg*(.55+.6*tone),uStar);if(uGone>0.)c+=vec3(.4,.6,1.)*uGone*.25;gl_FragColor=vec4(c,al);}`;
      this.hairMesh = new T9.Mesh(g, new T9.ShaderMaterial({ side: T9.DoubleSide, alphaToCoverage: true, uniforms: this.hu, vertexShader: body, fragmentShader: frag }));
      this.hairMesh.frustumCulled = false;
      this.scene.add(this.hairMesh);
      const soft = new T9.ShaderMaterial({ side: T9.DoubleSide, transparent: true, depthWrite: false, defines: { SOFT: 1 }, uniforms: this.hu, vertexShader: body, fragmentShader: frag });
      this.wisps = [gt, gs].map((q2, i) => {
        const m = new T9.Mesh(q2, soft);
        m.frustumCulled = false;
        m.renderOrder = 2 + i * 0.1;
        m.onBeforeRender = () => {
          this.hu.uKeep.value = g.instanceCount / R1.length + 1e-3;
        };
        this.hairMesh.add(m);
        return m;
      });
      this.hairMesh.castShadow = true;
      this.hairMesh.customDepthMaterial = new T9.ShaderMaterial({ side: T9.DoubleSide, uniforms: this.hu, vertexShader: body, fragmentShader: `#include <packing>
${NOISE}${cut}void main(){gl_FragColor=packDepthToRGBA(gl_FragCoord.z);}` });
    },
    skinM(sk, out) {
      const e = out.elements;
      for (let k = 0; k < 16; k++) e[k] = 0;
      for (let i = 0; i < 4; i++) {
        const w = sk.w[i];
        if (!w) continue;
        const m = this.sm[sk.j[i]].elements;
        for (let k = 0; k < 16; k++) e[k] += m[k] * w;
      }
      return out;
    },
    look3() {
      if (!this._lt) {
        const c = this.scene.children;
        this._lt = c.filter((l) => l.isDirectionalLight).slice(0, 3);
        this._hl = c.find((l) => l.isHemisphereLight);
      }
      const u = this.lu3, v = this._lv || (this._lv = V6());
      if (this._lt.length) for (let i = 0; i < 3; i++) {
        const l = this._lt[i];
        if (!l) {
          u.uLC.value[i].set(0, 0, 0);
          continue;
        }
        v.setFromMatrixPosition(l.target.matrixWorld);
        u.uLD.value[i].setFromMatrixPosition(l.matrixWorld).sub(v).normalize();
        u.uLC.value[i].set(l.color.r, l.color.g, l.color.b).multiplyScalar(l.visible ? l.intensity : 0);
      }
      else {
        u.uLD.value[0].set(0.3, 0.4, 0.86);
        u.uLC.value[0].set(0.8, 0.8, 0.8);
      }
      const h = this._hl;
      if (h) {
        u.uHS.value.set(h.color.r, h.color.g, h.color.b).multiplyScalar(h.intensity);
        u.uHG.value.set(h.groundColor.r, h.groundColor.g, h.groundColor.b).multiplyScalar(h.intensity);
      }
    },
    simHair(dt, t, wind) {
      if (!this.sm) return;
      const G = this.G, P = this.hp, O = this.ho, M = this._m || (this._m = new T9.Matrix4()), r = this._r || (this._r = V6()), d = this._d || (this._d = V6()), lat = this._l || (this._l = V6()), up = this._u || (this._u = V6()), al = this._al || (this._al = V6()), fw = this._fw || (this._fw = V6()), FR = this.fr, cg = this.cg, cx = this.cx, cf = this.cf;
      const gu = wind ? wind.at(this.p.x, this.p.z) : 0, br = wind ? wind.breeze : 0.2, W0 = WD[0] * (br * 1 + gu * 4.2) + this.air.x, W2 = WD[1] * (br * 1 + gu * 4.2) + this.air.z, sv = Math.min(8, this._sv || 0), W1 = gu * 0.7 + this.air.y, gv = -10.5 * (1 - this.u.uStar.value * 0.8), f2 = dt * dt, wob = 0.35 * br + gu * 1.1 + sv * 0.16, idt = 0.55 / dt;
      const hx = Math.sin(this.yaw), hz = Math.cos(this.yaw), tb = this._tb || (this._tb = [V6(), V6(), V6(), V6()]);
      for (let i = 0; i < 4; i++) tb[i].setFromMatrixPosition(this.bones[this.B["tail_" + (i + 1)]].matrixWorld).add(this.so);
      const jx = tb[0].x - (this._jx ?? tb[0].x), jy = tb[0].y - (this._jy ?? tb[0].y), jz = tb[0].z - (this._jz ?? tb[0].z);
      this._jx = tb[0].x;
      this._jy = tb[0].y;
      this._jz = tb[0].z;
      const tw = Math.cos(this.yaw - (this._jw ?? this.yaw)) < 0.85;
      this._jw = this.yaw;
      if (tw || jx * jx + jy * jy + jz * jz > 0.6) this._hi = 0;
      const s0 = tb[0].distanceTo(tb[1]), s1 = tb[1].distanceTo(tb[2]), dock = (s, o) => s < s0 ? o.lerpVectors(tb[0], tb[1], s / s0) : o.lerpVectors(tb[1], tb[2], (s - s0) / s1);
      const spo = this.spI * NN * 3, sseg = TLEN / (NN - 1);
      const fl1 = ss(3, 7.2, sv + Math.max(0, -(this.air.x * hx + this.air.z * hz))), F0 = this._fl ?? fl1, Fl = this._fl = this._hi ? F0 + (fl1 - F0) * Math.min(1, dt * (fl1 > F0 ? 2.6 : 1.3)) : fl1;
      this.hu.uFlow.value = Fl;
      for (let g = 0; g < G.length; g++) {
        const q = G[g], o = g * NN * 3, seg = q.seg, K = q.kind;
        let k0 = 1, M0 = null;
        if (K === 3) {
          while (k0 * sseg < DOCK) k0++;
          for (let k = 0; k < k0; k++) {
            dock(k * sseg, r);
            const i = o + k * 3;
            P[i] = O[i] = r.x;
            P[i + 1] = O[i + 1] = r.y;
            P[i + 2] = O[i + 2] = r.z;
          }
          lat.set(hz, 0, -hx);
          al.copy(lat);
          up.set(0, 1, 0);
        } else if (K === 2) {
          dock(q.at, r);
          dock(q.at + 0.02, d).sub(r).normalize();
          lat.set(hz, 0, -hx);
          up.crossVectors(d, lat).normalize();
          const c = Math.cos(q.an), s = Math.sin(q.an), R6 = q.hi ? 0.032 : 0.01;
          up.multiplyScalar(s).addScaledVector(lat, c);
          r.addScaledVector(up, R6);
          al.crossVectors(d, up).normalize();
          d.addScaledVector(up, 0.25).normalize();
          P[o] = O[o] = r.x;
          P[o + 1] = O[o + 1] = r.y;
          P[o + 2] = O[o + 2] = r.z;
        } else {
          this.skinM(q.sk, M);
          r.copy(q.r).applyMatrix4(M).add(this.so);
          if (K === 0) d.set(lerp(q.d.x, q.side * 0.3, Fl * 0.85), lerp(q.d.y, 0.55, Fl * 0.85), lerp(q.d.z, -0.78, Fl * 0.85));
          else d.copy(q.d);
          d.transformDirection(M);
          lat.set(1, 0, 0).transformDirection(M);
          al.copy(q.al).transformDirection(M);
          up.set(0, 1, 0).transformDirection(M);
          fw.set(0, 0, 1).transformDirection(M);
          P[o] = O[o] = r.x;
          P[o + 1] = O[o + 1] = r.y;
          P[o + 2] = O[o + 2] = r.z;
        }
        if (!this._hi) {
          for (let k = K === 3 ? k0 : 1; k < NN; k++) {
            const i = o + k * 3;
            if (K === 3) {
              P[i] = P[i - 3] - hx * 0.02;
              P[i + 1] = P[i - 2] - sseg;
              P[i + 2] = P[i - 1] - hz * 0.02;
            } else if (K < 2) {
              P[i] = r.x + d.x * seg * Math.min(k, 3);
              P[i + 1] = r.y + (2 - Math.abs(k - 2)) * seg * 0.8;
              P[i + 2] = r.z + d.z * seg * Math.min(k, 3);
            }
            O[i] = P[i];
            O[i + 1] = P[i + 1];
            O[i + 2] = P[i + 2];
          }
        }
        if (!this._hi) {
          for (let k = K === 3 ? k0 : 1; k < NN; k++) {
            const i = o + k * 3;
            if (K === 3) {
              P[i] = P[i - 3] - hx * 0.02;
              P[i + 1] = P[i - 2] - sseg;
              P[i + 2] = P[i - 1] - hz * 0.02;
            } else if (K < 2) {
              P[i] = r.x + d.x * seg * Math.min(k, 3);
              P[i + 1] = r.y + (2 - Math.abs(k - 2)) * seg * 0.8;
              P[i + 2] = r.z + d.z * seg * Math.min(k, 3);
            }
            if (K !== 2) {
              O[i] = P[i];
              O[i + 1] = P[i + 1];
              O[i + 2] = P[i + 2];
            }
          }
        }
        const fo = g * 6;
        if (K === 0) {
          FR[fo] = lat.x * q.side;
          FR[fo + 1] = lat.y * q.side;
          FR[fo + 2] = lat.z * q.side;
        } else if (K === 1) {
          FR[fo] = fw.x;
          FR[fo + 1] = fw.y;
          FR[fo + 2] = fw.z;
        } else {
          FR[fo] = up.x;
          FR[fo + 1] = up.y;
          FR[fo + 2] = up.z;
        }
        FR[fo + 3] = al.x;
        FR[fo + 4] = al.y;
        FR[fo + 5] = al.z;
        if (K === 2) {
          const w0 = t * 1.7 + q.an, fl = wob * 0.018;
          for (let k = 1; k < NN; k++) {
            const i = o + k * 3, u = k / (NN - 1), s = (q.at + k * seg) / sseg, a = s < NN - 1.001 ? s | 0 : NN - 2, f = Math.min(s - a, 1.2), h = spo + a * 3, R6 = (0.04 + 0.072 * ss(0, 0.34, u + q.at * 0.7) * (1 - 0.78 * ss(0.36, 1, u))) * q.rr * SC, n1 = Math.sin(w0 - u * 4) * fl * u, n2 = Math.sin(w0 * 1.6 - u * 5) * fl * u, e = this._hi ? 0.16 * (1 - 0.55 * u) : 1;
            O[i] += (up.x * R6 + al.x * n1 + lat.x * n2 - O[i]) * e;
            O[i + 1] += (up.y * R6 * 0.8 + al.y * n1 - O[i + 1]) * e;
            O[i + 2] += (up.z * R6 + al.z * n1 + lat.z * n2 - O[i + 2]) * e;
            P[i] = P[h] + (P[h + 3] - P[h]) * f + O[i];
            P[i + 1] = P[h + 1] + (P[h + 4] - P[h + 1]) * f + O[i + 1];
            P[i + 2] = P[h + 2] + (P[h + 5] - P[h + 2]) * f + O[i + 2];
          }
          continue;
        }
        if (K === 1) {
          const E = M.elements, A = q.A, Bk = q.Bk, w0 = t * 2.3 + q.u * 9, life = 0.02 + 0.05 * Math.min(1.6, wob);
          let x = r.x, y = r.y, z = r.z;
          const lr2 = q.lr || (q.lr = new Float32Array(3)), cxx = this._hi ? (r.x - lr2[0]) * 0.94 : 0, cyy = this._hi ? (r.y - lr2[1]) * 0.8 : 0, czz = this._hi ? (r.z - lr2[2]) * 0.94 : 0;
          lr2[0] = r.x;
          lr2[1] = r.y;
          lr2[2] = r.z;
          for (let k = 1; k < NN; k++) {
            const i = o + k * 3, u = k / (NN - 1), th = 0.1 + 0.45 * (q.u * 3.7 % 1), f = ss(th, th + 0.45, Fl + 0.1 * Math.sin(w0 - u * 3) * Fl * (1 - Fl) * 4), j = k * 3;
            let a0 = Math.atan2(A[j + 1], A[j + 2]), b0 = Math.atan2(Bk[j + 1], Bk[j + 2]);
            if (b0 < 0) b0 += 6.2832;
            const an = a0 + (b0 - a0) * f + Math.sin(w0 - u * 4) * life * u * 2.2 + (1 - f) * ss(0.5, 3.5, sv) * 0.05 * (1 - 0.4 * u), cl = Math.sqrt(1 - A[j] * A[j]) * (1 - f) + Math.sqrt(1 - Bk[j] * Bk[j]) * f, lx = A[j] * (1 - f) + Bk[j] * f + Math.sin(w0 * 0.8 - u * 3.4) * life * u * 1.6, ly = Math.sin(an) * cl, lz = Math.cos(an) * cl;
            x += (E[0] * lx + E[4] * ly + E[8] * lz) / SC * seg;
            y += (E[1] * lx + E[5] * ly + E[9] * lz) / SC * seg;
            z += (E[2] * lx + E[6] * ly + E[10] * lz) / SC * seg;
            if (!this._hi) {
              P[i] = O[i] = x;
              P[i + 1] = O[i + 1] = y;
              P[i + 2] = O[i + 2] = z;
              continue;
            }
            P[i] += cxx;
            P[i + 1] += cyy;
            P[i + 2] += czz;
            O[i] += cxx;
            O[i + 1] += cyy;
            O[i + 2] += czz;
            const vx = (P[i] - O[i]) * 0.9, vy = (P[i + 1] - O[i + 1]) * 0.9, vz = (P[i + 2] - O[i + 2]) * 0.9, c = Math.min(0.5, lerp(420, 120, u) * f2);
            O[i] = P[i];
            O[i + 1] = P[i + 1];
            O[i + 2] = P[i + 2];
            P[i] += vx + (x - P[i]) * c;
            P[i + 1] += vy + (y - P[i + 1]) * c;
            P[i + 2] += vz + (z - P[i + 2]) * c;
          }
          for (let k = 1; k < NN; k++) {
            const i = o + k * 3, j = i - 3;
            let dx = P[i] - P[j], dy = P[i + 1] - P[j + 1], dz = P[i + 2] - P[j + 2];
            const l = seg / (Math.sqrt(dx * dx + dy * dy + dz * dz) + 1e-6);
            P[i] = P[j] + dx * l;
            P[i + 1] = P[j + 1] + dy * l;
            P[i + 2] = P[j + 2] + dz * l;
          }
          continue;
        }
        const dr = K === 3 ? 1.9 : K === 1 ? 1.1 : 1.15, tu = t * 2.1 + q.u * 2.4 + (q.side > 0 ? 2 : 0);
        for (let k = k0; k < NN; k++) {
          const i = o + k * 3, u = k / (NN - 1), dm = K === 3 ? 0.975 : 0.99, vx = (P[i] - O[i]) * dm, vy = (P[i + 1] - O[i + 1]) * dm, vz = (P[i + 2] - O[i + 2]) * dm, D = dr * (K === 3 ? 0.85 + 0.25 * u : 0.35 + u) * f2;
          O[i] = P[i];
          O[i + 1] = P[i + 1];
          O[i + 2] = P[i + 2];
          const nx = (Math.sin(tu - u * 3.5) + 0.6 * Math.sin(tu * 2.3 - u * 6)) * wob, ny = Math.sin(tu * 1.7 - u * 4 + 1) * wob * 0.6, nz = Math.cos(tu * 1.3 - u * 4) * wob * 0.8;
          P[i] += vx + (W0 + nx - vx * idt) * D;
          P[i + 1] += vy + gv * f2 + (W1 + ny + (K < 2 ? sv * 0.42 : 0) - vy * idt) * D;
          P[i + 2] += vz + (W2 + nz - vz * idt) * D;
        }
        const rx = P[o], ry = P[o + 1], rz = P[o + 2], B = q.bend, sc2 = 1 / SC;
        for (let it = 0; it < 3; it++) for (let k = k0; k < NN; k++) {
          const i = o + k * 3, j = i - 3;
          let ex, ey, ez, st;
          if (k === 1) {
            ex = P[j] + d.x * seg;
            ey = P[j + 1] + d.y * seg;
            ez = P[j + 2] + d.z * seg;
            st = 0.34;
          } else {
            const h = j - 3;
            ex = 2 * P[j] - P[h];
            ey = 2 * P[j + 1] - P[h + 1];
            ez = 2 * P[j + 2] - P[h + 2];
            st = B[k] + 2e-3;
            if ((P[i] - P[j]) * (P[j] - P[h]) + (P[i + 1] - P[j + 1]) * (P[j + 1] - P[h + 1]) + (P[i + 2] - P[j + 2]) * (P[j + 2] - P[h + 2]) < 0) st = 0.25;
          }
          P[i] += (ex - P[i]) * st;
          P[i + 1] += (ey - P[i + 1]) * st;
          P[i + 2] += (ez - P[i + 2]) * st;
          let dx = P[i] - P[j], dy = P[i + 1] - P[j + 1], dz = P[i + 2] - P[j + 2];
          const l = seg / (Math.sqrt(dx * dx + dy * dy + dz * dz) + 1e-6);
          dx *= l;
          dy *= l;
          dz *= l;
          if (k > k0) {
            O[j] += (P[j] + dx - P[i]) * 0.9;
            O[j + 1] += (P[j + 1] + dy - P[i + 1]) * 0.9;
            O[j + 2] += (P[j + 2] + dz - P[i + 2]) * 0.9;
          }
          P[i] = P[j] + dx;
          P[i + 1] = P[j + 1] + dy;
          P[i + 2] = P[j + 2] + dz;
          if (K < 2) {
            dx = P[i] - rx;
            dy = P[i + 1] - ry;
            dz = P[i + 2] - rz;
            const X = (dx * lat.x + dy * lat.y + dz * lat.z) * sc2 + q.r.x, Y = (dx * up.x + dy * up.y + dz * up.z) * sc2 + q.r.y, Z = (dx * fw.x + dy * fw.y + dz * fw.z) * sc2 + q.r.z, u = k / (NN - 1);
            const yf = (Y - cg.y0) / cg.st, yi = yf | 0;
            if (yf < 0 || yi >= cg.NY - 1) continue;
            const yt = yf - yi;
            if (K === 0) {
              const zf = (Z - cg.z0) / cg.st, zi = zf | 0;
              if (zf < 0 || zi >= cg.NZ - 1) continue;
              const zt = zf - zi, e = yi * cg.NZ + zi, w = (cx[e] * (1 - zt) + cx[e + 1] * zt) * (1 - yt) + (cx[e + cg.NZ] * (1 - zt) + cx[e + cg.NZ + 1] * zt) * yt;
              const c = X * q.side, need = w + 6e-3 + 0.01 * Math.min(1, u * 4);
              const tz = Math.min(62.9, Math.max(0, Z / 0.02)), ti = tz | 0, rise = Fl > 0.05 ? this.ct[ti] + (this.ct[ti + 1] - this.ct[ti]) * (tz - ti) + 6e-3 + 0.012 * u - Y : 9;
              if (c < need && w > 4e-3 && rise > 0 && rise < (need - c) * 2.2 * Fl) {
                const m = rise * SC;
                P[i] += up.x * m;
                P[i + 1] += up.y * m;
                P[i + 2] += up.z * m;
              } else if (c < need && w > 4e-3) {
                const m = (need - c) * q.side * SC;
                P[i] += lat.x * m;
                P[i + 1] += lat.y * m;
                P[i + 2] += lat.z * m;
              } else if (c > need + 0.05 && w > 4e-3) {
                const m = -(c - need - 0.05) * 0.05 * q.side * SC;
                P[i] += lat.x * m;
                P[i + 1] += lat.y * m;
                P[i + 2] += lat.z * m;
              }
            } else {
              const tx = q.r.x * (1 + 1.1 * ss(0, 0.8, u)) - 6e-3, m0 = (tx - X) * 0.1 * SC;
              P[i] += lat.x * m0;
              P[i + 1] += lat.y * m0;
              P[i + 2] += lat.z * m0;
              const xf = (X - cg.fx0) / cg.fs, xi = xf | 0;
              if (xf < 0 || xi >= cg.FX - 1) continue;
              const xt = xf - xi, e = yi * cg.FX + xi, a0 = cf[e], a1 = cf[e + 1], b0 = cf[e + cg.FX], b1 = cf[e + cg.FX + 1];
              const mx = Math.max(a0, a1, b0, b1);
              if (mx < -1) continue;
              const w = ((a0 < -1 ? mx : a0) * (1 - xt) + (a1 < -1 ? mx : a1) * xt) * (1 - yt) + ((b0 < -1 ? mx : b0) * (1 - xt) + (b1 < -1 ? mx : b1) * xt) * yt, need = w + 6e-3 + 6e-3 * u;
              if (Z < need) {
                const m = (need - Z) * SC;
                P[i] += fw.x * m;
                P[i + 1] += fw.y * m;
                P[i + 2] += fw.z * m;
              }
            }
          } else if (K === 3 && !this.free) {
            const fwd = (P[i] - tb[0].x) * hx + (P[i + 2] - tb[0].z) * hz, lim = -0.05 - 0.07 * ss(0.1, 0.5, tb[0].y - P[i + 1]);
            if (fwd > lim) {
              const e = lim - fwd;
              P[i] += hx * e;
              P[i + 2] += hz * e;
            }
          }
        }
      }
      this._hi = 1;
      for (let g = 1; g < this.spI - 1; g++) {
        const q = G[g];
        if (q.kind === 1 || q.kind !== G[g - 1].kind || q.side !== G[g - 1].side && q.kind === 0 || q.kind !== G[g + 1].kind || q.side !== G[g + 1].side && q.kind === 0) continue;
        const o = g * NN * 3, a = o - NN * 3, b = o + NN * 3;
        for (let i = 3; i < NN * 3; i++) {
          const c = i % 3;
          P[o + i] += (((P[a + i] - P[a + c]) / G[g - 1].L + (P[b + i] - P[b + c]) / G[g + 1].L) * 0.5 * q.L - (P[o + i] - P[o + c])) * 0.1;
        }
      }
    },
    writeHair() {
      const D = this.tex.image.data, P = this.hp, F = this.fr;
      for (let g = 0, m = this.G.length; g < m; g++) {
        let o = g * TW * 4, i = g * NN * 3;
        for (let k = 0; k < NN; k++, o += 4, i += 3) {
          D[o] = P[i];
          D[o + 1] = P[i + 1];
          D[o + 2] = P[i + 2];
        }
        i = g * 6;
        D[o] = F[i];
        D[o + 1] = F[i + 1];
        D[o + 2] = F[i + 2];
        D[o + 3] = this.G[g].L / 0.6;
        D[o + 4] = F[i + 3];
        D[o + 5] = F[i + 4];
        D[o + 6] = F[i + 5];
        D[o + 7] = this.G[g].side < 0 ? -1 : 1;
      }
      this.tex.needsUpdate = true;
      this.look3();
    },
    settleHair(t, wind, n = 50) {
      const e = (this.spI + 1) * NN * 3;
      for (let i = 0; i < e; i++) this.ho[i] = this.hp[i];
      for (let i = 0; i < n; i++) this.simHair(1 / 60, t, wind);
      this.writeHair();
    }
  };

  // src/horse.js
  var T10 = THREE;
  var V7 = (x = 0, y = 0, z = 0) => new T10.Vector3(x, y, z);
  var SC2 = 1.12;
  var clamp2 = (x, a, b) => Math.min(b, Math.max(a, x));
  var lerp2 = (a, b, t) => a + (b - a) * t;
  var ss2 = (a, b, x) => {
    x = clamp2((x - a) / (b - a), 0, 1);
    return x * x * (3 - 2 * x);
  };
  var bytes = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
  var Horse = class {
    constructor(scene, quality) {
      const D = window.HORSE_DATA, rig = D.rig;
      this.scene = scene;
      this.face = D.face;
      const b = bytes(D.mesh).buffer, nv = D.nv, nf = D.nf;
      let o = 0;
      const rd = (A, n) => {
        const a = new A(b.slice(o, o + n * A.BYTES_PER_ELEMENT));
        o += n * A.BYTES_PER_ELEMENT;
        return a;
      };
      const qp = rd(Int16Array, nv * 3), idx = rd(Uint16Array, nf * 3), qn = rd(Int16Array, nv * 3), qw = rd(Uint8Array, nv * 4), qj = rd(Uint8Array, nv * 4), qr = rd(Uint8Array, nv * 7);
      const pos = Float32Array.from(qp, (x) => x / 15e3), g = new T10.BufferGeometry();
      const wt = new Float32Array(nv * 4), r1 = new Uint8Array(nv * 4), r2 = new Uint8Array(nv * 4);
      for (let i = 0; i < nv; i++) {
        let s = 0;
        for (let k = 0; k < 4; k++) s += qw[i * 4 + k];
        for (let k = 0; k < 4; k++) {
          wt[i * 4 + k] = qw[i * 4 + k] / s;
          r1[i * 4 + k] = qr[i * 7 + k];
        }
        for (let k = 0; k < 3; k++) r2[i * 4 + k] = qr[i * 7 + 4 + k];
      }
      g.setAttribute("position", new T10.BufferAttribute(pos, 3));
      g.setAttribute("normal", new T10.BufferAttribute(qn, 3, true));
      g.setAttribute("skinWeight", new T10.BufferAttribute(wt, 4));
      g.setAttribute("skinIndex", new T10.BufferAttribute(qj, 4));
      g.setAttribute("reg", new T10.BufferAttribute(r1, 4, true));
      g.setAttribute("reg2", new T10.BufferAttribute(r2, 4, true));
      g.setIndex(new T10.BufferAttribute(idx, 1));
      this.pos = pos;
      this.nrm = qn;
      this.wt = wt;
      this.sj = qj;
      this.idx = idx;
      this.rg = r1;
      this.bones = rig.bones.map((q) => {
        const B = new T10.Bone();
        B.name = q.n;
        B.position.fromArray(q.t);
        B.quaternion.fromArray(q.r);
        return B;
      });
      rig.bones.forEach((q, i) => q.p >= 0 && this.bones[q.p].add(this.bones[i]));
      this.par = rig.bones.map((q) => q.p);
      this.B = Object.fromEntries(this.bones.map((q, i) => [q.name, i]));
      this.ibm = this.bones.map((_, i) => new T10.Matrix4().fromArray(rig.ibm, i * 16));
      this.jawQ = this.bones[this.B.mouth].quaternion.clone();
      this.skel = new T10.Skeleton(this.bones, this.ibm);
      this.clips = {};
      for (const k in rig.clips) {
        const c = rig.clips[k];
        this.clips[k] = { ...c, Q: new Int16Array(bytes(c.q).buffer) };
      }
      const fc = D.face, arr = (a) => new T10.Vector3().fromArray(a);
      this.u = { uStar: { value: 0 }, uGone: { value: 0 }, uHover: { value: 0 }, uT: U.uT, uMoonDir: U.uMoonDir, uEye: { value: 0 }, uRes: { value: new T10.Vector2(1, 1) }, uLid: { value: 0.1 }, uEc: { value: arr(fc.c) }, uEo: { value: arr(fc.o) }, uEu: { value: arr(fc.u) }, uDet: { value: this.detail() }, uRel: { value: this.relief() } };
      this.mesh = new T10.SkinnedMesh(g, this.coat());
      this.mesh.frustumCulled = false;
      this.mesh.castShadow = this.mesh.receiveShadow = true;
      this.group = new T10.Group();
      this.group.scale.setScalar(SC2);
      this.mesh.add(this.bones[0]);
      this.group.add(this.mesh);
      this.mesh.bind(this.skel, new T10.Matrix4());
      scene.add(this.group);
      this.hair(quality);
      this.eyes();
      this.constellation();
      this.FOOT = 0.013;
      this.lie = 0;
      this.p = V7();
      this.yaw = 0;
      this.layers = [{ c: "idle", ph: 0, w: 1, rate: 1 }];
      this.look = null;
      this.lookW = 0;
      this.off = { neck: 0, neckYaw: 0, head: 0, headYaw: 0, roll: 0, jaw: 0, ear: 0, lids: 0 };
      this.lk = { y: 0, p: 0 };
      this.poise = 0;
      this.gest = [];
      this.blink = 2;
      this.lift = 0;
      this.air = V7();
      this.speed = 0;
      this.steps = [];
      this.tail = 0;
      this.so = V7();
      this.update(1 / 60, 0, null);
      for (let i = 0; i < 150; i++) this.simHair(1 / 60, 0, null);
      this.writeHair();
    }
    // ---- veins and small folds, drawn once as a slope map over the side of the horse. Left half: head, right half: body
    detail() {
      const W = 1024, H2 = new Float32Array(W * W * 2), R6 = [{ z0: 0.93, y0: 1.37, s: 0.62 }, { z0: -0.95, y0: 0, s: 1.9 }];
      const line = (k, pts, w, h, e = 0.25) => {
        w *= h > 0 ? 1.35 : 1;
        h *= h > 0 ? 0.42 : 0.8;
        const r = R6[k], p = pts.map(([y, z]) => [(z - r.z0) / r.s * W, (y - r.y0) / r.s * W]), c = [], N = 14;
        for (let i = 0; i < p.length - 1; i++) {
          const a = p[Math.max(0, i - 1)], b = p[i], d2 = p[i + 1], f = p[Math.min(p.length - 1, i + 2)];
          for (let j = 0; j < N; j++) {
            const t2 = j / N, m = (q) => 0.5 * (2 * b[q] + (d2[q] - a[q]) * t2 + (2 * a[q] - 5 * b[q] + 4 * d2[q] - f[q]) * t2 * t2 + (3 * b[q] - a[q] - 3 * d2[q] + f[q]) * t2 ** 3);
            c.push([m(0), m(1)]);
          }
        }
        c.push(p[p.length - 1]);
        const wp = w / r.s * W, rr = Math.ceil(wp * 2.6);
        for (let i = 0; i < c.length - 1; i++) {
          const a = c[i], b = c[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy + 1e-6;
          for (let y = Math.max(0, Math.min(a[1], b[1]) - rr | 0); y <= Math.min(W - 1, Math.max(a[1], b[1]) + rr); y++) for (let x = Math.max(0, Math.min(a[0], b[0]) - rr | 0); x <= Math.min(W - 1, Math.max(a[0], b[0]) + rr); x++) {
            const t2 = clamp2(((x - a[0]) * dx + (y - a[1]) * dy) / L2, 0, 1), q = Math.hypot(x - a[0] - dx * t2, y - a[1] - dy * t2) / wp;
            if (q > 2.6) continue;
            const u = (i + t2) / (c.length - 1), v = h * Math.exp(-q * q) * ss2(0, e, u) * ss2(1, 1 - e, u), o = k * W * W + y * W + x;
            if (Math.abs(v) > Math.abs(H2[o])) H2[o] = v;
          }
        }
      };
      line(0, [[1.722, 1.372], [1.69, 1.368], [1.655, 1.362], [1.625, 1.346], [1.592, 1.318], [1.56, 1.285], [1.535, 1.262]], 3e-3, 17e-4);
      line(0, [[1.662, 1.364], [1.63, 1.385], [1.598, 1.402], [1.568, 1.428]], 24e-4, 12e-4);
      line(0, [[1.625, 1.346], [1.6, 1.355], [1.57, 1.372], [1.54, 1.395]], 22e-4, 11e-4);
      line(0, [[1.592, 1.318], [1.61, 1.29], [1.64, 1.262], [1.662, 1.225]], 26e-4, 1e-3);
      line(0, [[1.69, 1.315], [1.692, 1.28], [1.7, 1.24], [1.715, 1.2]], 26e-4, 12e-4);
      line(0, [[1.78, 1.29], [1.8, 1.262], [1.826, 1.246]], 22e-4, 9e-4);
      line(0, [[1.6, 1.402], [1.584, 1.43], [1.575, 1.452]], 18e-4, 8e-4);
      for (let i = 0; i < 5; i++) line(0, [[1.5 - i * 0.01, 1.366 - i * 6e-3], [1.478 - i * 0.01, 1.366 - i * 7e-3], [1.452 - i * 8e-3, 1.352 - i * 6e-3]], 16e-4, -8e-4 + i * 1e-4);
      for (let i = 0; i < 4; i++) line(0, [[1.545 + i * 6e-3, 1.452 - i * 6e-3], [1.535 + i * 5e-3, 1.437 - i * 8e-3], [1.515 + i * 3e-3, 1.43 - i * 0.01]], 14e-4, -6e-4);
      for (let i = 0; i < 3; i++) line(0, [[1.716 - i * 6e-3, 1.336 + i * 2e-3], [1.712 - i * 6e-3, 1.35 + i * 2e-3], [1.716 - i * 6e-3, 1.364 + i * 2e-3]], 12e-4, -5e-4);
      line(1, [[1.5, 0.985], [1.42, 0.93], [1.3, 0.85], [1.2, 0.79]], 0.011, 3e-3);
      line(1, [[1.02, 0.46], [0.965, 0.34], [0.945, 0.2], [0.965, 0.05], [1, -0.08], [1.04, -0.16]], 65e-4, 14e-4);
      line(1, [[0.945, 0.2], [0.985, 0.12], [1.03, 0.08]], 45e-4, 16e-4);
      line(1, [[0.965, 0.05], [0.94, -0.04], [0.945, -0.14]], 45e-4, 16e-4);
      line(1, [[1.1, 0.7], [0.98, 0.675], [0.86, 0.66], [0.74, 0.645], [0.62, 0.635]], 55e-4, 24e-4);
      line(1, [[0.9, 0.62], [0.8, 0.63], [0.7, 0.62]], 45e-4, 14e-4);
      line(1, [[1.02, -0.46], [0.9, -0.5], [0.78, -0.57], [0.66, -0.655], [0.56, -0.71]], 55e-4, 24e-4);
      line(1, [[0.84, -0.53], [0.76, -0.5], [0.7, -0.53]], 4e-3, 12e-4);
      line(1, [[1.24, 0.56], [1.16, 0.52], [1.06, 0.53], [0.98, 0.52]], 5e-3, 14e-4);
      line(1, [[1.34, -0.36], [1.22, -0.42], [1.12, -0.4], [1.02, -0.42]], 6e-3, 14e-4);
      const d = new Uint8Array(W * 2 * W * 2);
      for (let k = 0; k < 2; k++) {
        const px = R6[k].s / W;
        for (let y = 1; y < W - 1; y++) for (let x = 1; x < W - 1; x++) {
          const o = k * W * W + y * W + x, q = (y * W * 2 + k * W + x) * 2;
          d[q] = clamp2(127.5 + (H2[o + 1] - H2[o - 1]) / (2 * px) * 100, 0, 255);
          d[q + 1] = clamp2(127.5 + (H2[o + W] - H2[o - W]) / (2 * px) * 100, 0, 255);
        }
        for (let i = 0; i < W; i++) for (const o of [i, (W - 1) * W * 2 + i]) {
          d[(o + k * W) * 2] = d[(o + k * W) * 2 + 1] = 128;
        }
        for (let y = 0; y < W; y++) for (const x of [0, W - 1]) {
          const q = (y * W * 2 + k * W + x) * 2;
          d[q] = d[q + 1] = 128;
        }
      }
      const t = new T10.DataTexture(d, W * 2, W, T10.RGFormat, T10.UnsignedByteType);
      t.minFilter = T10.LinearMipmapLinearFilter;
      t.magFilter = T10.LinearFilter;
      t.generateMipmaps = true;
      t.anisotropy = 4;
      t.needsUpdate = true;
      return t;
    }
    // ---- muscle, bone and tendon, finer than the mesh can hold: heights drawn once at load, kept as slopes plus a crease value.
    // Atlas 1024 x 768: the side (z,y) at the left, the breast and the quarters (|x|,y) stacked at the right
    relief() {
      const W = 1024, HH = 768, d = new Uint8Array(W * HH * 4).fill(128), R6 = { s: { x: 0, y: 0, w: 768, h: 768, u0: -0.95, v0: 0, du: 2.05 / 768, dv: 2.05 / 768 }, f: { x: 768, y: 0, w: 256, h: 384, u0: 0, v0: 0.55, du: 0.34 / 256, dv: 1.1 / 384 }, r: { x: 768, y: 384, w: 256, h: 384, u0: 0, v0: 0.55, du: 0.34 / 256, dv: 1.1 / 384 } };
      for (const k in R6) R6[k].H = new Float32Array(R6[k].w * R6[k].h);
      const best = new Float32Array(768 * 768).fill(9), sq = new Float32Array(768 * 768), su = new Float32Array(768 * 768);
      const walk = (k, P, rad, fn) => {
        const r = R6[k], w = r.w, r2 = rad * rad, C2 = [], N = 4;
        for (let i = 0; i < P.length - 1; i++) {
          const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], e = P[Math.min(P.length - 1, i + 2)];
          for (let j = 0; j < N; j++) {
            const t2 = j / N;
            C2.push([0, 1].map((m) => 0.5 * (2 * b[m] + (c[m] - a[m]) * t2 + (2 * a[m] - 5 * b[m] + 4 * c[m] - e[m]) * t2 * t2 + (3 * b[m] - a[m] - 3 * c[m] + e[m]) * t2 ** 3)));
          }
        }
        C2.push(P[P.length - 1]);
        let x0 = 1e9, x1 = -1, y0 = 1e9, y1 = -1;
        const nS = C2.length - 1;
        for (let i = 0; i < nS; i++) {
          const [au, av] = C2[i], [bu, bv] = C2[i + 1], eu = bu - au, ev = bv - av, l2 = eu * eu + ev * ev + 1e-12, l = Math.sqrt(l2), X0 = Math.max(0, (Math.min(au, bu) - rad - r.u0) / r.du | 0), X1 = Math.min(w - 1, (Math.max(au, bu) + rad - r.u0) / r.du + 1 | 0), Y0 = Math.max(0, (Math.min(av, bv) - rad - r.v0) / r.dv | 0), Y1 = Math.min(r.h - 1, (Math.max(av, bv) + rad - r.v0) / r.dv + 1 | 0);
          x0 = Math.min(x0, X0);
          x1 = Math.max(x1, X1);
          y0 = Math.min(y0, Y0);
          y1 = Math.max(y1, Y1);
          for (let y = Y0; y <= Y1; y++) for (let x = X0; x <= X1; x++) {
            const pu = r.u0 + (x + 0.5) * r.du - au, pv = r.v0 + (y + 0.5) * r.dv - av;
            let t2 = (pu * eu + pv * ev) / l2;
            t2 = t2 < 0 ? 0 : t2 > 1 ? 1 : t2;
            const qu = pu - eu * t2, qv = pv - ev * t2, q = qu * qu + qv * qv, o = y * w + x;
            if (q < best[o] && q < r2) {
              best[o] = q;
              sq[o] = eu * pv - ev * pu > 0 ? 1 : -1;
              su[o] = (i + t2) / nS;
            }
          }
        }
        for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
          const o = y * w + x;
          if (best[o] < 9) {
            r.H[o] += fn(Math.sqrt(best[o]), sq[o], su[o]);
            best[o] = 9;
          }
        }
      };
      const tap = (u, e) => ss2(0, e, u) * ss2(1, 1 - e, u);
      const flesh = (P) => ss2(0.6, 0.8, P.reduce((a, b) => a + b[1], 0) / P.length);
      const edge = (k, P, h, w, s = 7e-3, side = 1, e = 0.28) => {
        const m = flesh(P);
        s *= 1 + 1.5 * m;
        w *= 1 + 0.5 * m;
        e += 0.12 * m;
        walk(k, P, w * 3.2, (q, g, u) => {
          const x = q * g * side;
          return h * ss2(-s, s, x) * Math.exp(-Math.max(x, 0) / w) * ss2(w * 3.2, w * 2, x) * tap(u, Math.min(0.5, e));
        });
      };
      const line = (k, P, h, w, e = 0.3) => {
        const m = flesh(P);
        w *= 1 + 0.85 * m;
        h *= 1 - 0.12 * m;
        walk(k, P, w * 2.6, (q, g, u) => h * Math.exp(-q * q / w / w) * tap(u, e));
      }, bump = (k, u, v, h, w) => walk(k, [[u - 1e-3, v], [u + 1e-3, v]], w * 2.6, (q) => h * Math.exp(-q * q / w / w));
      edge("s", [[0.47, 1.53], [0.58, 1.43], [0.68, 1.31], [0.78, 1.19], [0.82, 1.12]], 48e-4, 0.045, 0.01, -1);
      line("s", [[0.43, 1.46], [0.53, 1.35], [0.64, 1.24], [0.73, 1.16]], 17e-4, 0.012, 0.25);
      edge("s", [[0.385, 1.45], [0.365, 1.34], [0.365, 1.22], [0.395, 1.1], [0.44, 1.01], [0.49, 0.94]], 82e-4, 0.085, 0.012, 1, 0.24);
      edge("s", [[0.4, 1.33], [0.48, 1.27], [0.57, 1.17], [0.64, 1.09], [0.69, 1.04]], 5e-3, 0.038, 9e-3, -1);
      edge("s", [[0.5, 1.12], [0.55, 1.06], [0.6, 0.99], [0.635, 0.94]], 34e-4, 0.024, 8e-3, -1);
      edge("s", [[0.7, 1.06], [0.63, 1], [0.55, 0.965], [0.48, 0.97]], 4e-3, 0.03, 8e-3, -1);
      line("s", [[0.455, 1.03], [0.425, 0.95], [0.415, 0.87]], -5e-3, 0.01, 0.25);
      edge("s", [[0.36, 1.21], [0.24, 1.29], [0.1, 1.35], [-0.06, 1.39]], 2e-3, 0.05, 0.012, -1, 0.35);
      for (let i = 0; i < 5; i++) line("s", [[0.335 - i * 0.04, 1.13 - i * 0.03], [0.315 - i * 0.04, 1.085 - i * 0.03], [0.33 - i * 0.04, 1.045 - i * 0.03]], 16e-4, 0.01, 0.3);
      edge("s", [[0.765, 1.1], [0.755, 1.02], [0.735, 0.95]], 4e-3, 0.03, 8e-3, -1);
      line("s", [[0.705, 1], [0.665, 0.87], [0.635, 0.74], [0.62, 0.62]], -42e-4, 75e-4, 0.2);
      line("s", [[0.635, 0.92], [0.61, 0.8], [0.597, 0.68]], -34e-4, 65e-4, 0.25);
      line("s", [[0.665, 0.95], [0.64, 0.82], [0.62, 0.7]], 3e-3, 0.012, 0.3);
      edge("s", [[0.565, 0.58], [0.6, 0.574], [0.645, 0.568]], 26e-4, 0.018, 5e-3, -1, 0.2);
      edge("s", [[0.565, 0.474], [0.6, 0.468], [0.64, 0.47]], 26e-4, 0.018, 5e-3, 1, 0.2);
      line("s", [[0.588, 0.46], [0.582, 0.38], [0.575, 0.3], [0.57, 0.25]], -44e-4, 5e-3, 0.15);
      line("s", [[0.568, 0.45], [0.562, 0.37], [0.554, 0.29], [0.55, 0.25]], -4e-3, 45e-4, 0.15);
      line("s", [[0.577, 0.45], [0.571, 0.37], [0.564, 0.29]], 2e-3, 5e-3, 0.2);
      line("s", [[0.553, 0.45], [0.547, 0.37], [0.541, 0.29]], 26e-4, 6e-3, 0.2);
      for (let i = 0; i < 10; i++) {
        const z = 0.285 - i * 0.052, k = 0.55 + 0.45 * Math.sin(Math.PI * (i + 1.2) / 11);
        line("s", [[z + 0.012, 1.31], [z - 0.016, 1.2], [z - 0.022, 1.08], [z - 6e-3, 0.97], [z + 0.02, 0.89]], 85e-5 * k, 0.0115, 0.42);
      }
      edge("s", [[-0.215, 1.36], [-0.262, 1.25], [-0.262, 1.14], [-0.215, 1.04], [-0.13, 0.96]], 42e-4, 0.05, 0.012, 1, 0.3);
      line("s", [[-0.3, 1.335], [-0.315, 1.27], [-0.305, 1.2]], -5e-3, 0.028, 0.4);
      line("s", [[-0.35, 1.335], [-0.315, 1.235], [-0.285, 1.13], [-0.27, 1.04]], 3e-3, 0.014, 0.3);
      bump("s", -0.375, 1.365, 5e-3, 0.026);
      edge("s", [[0.2, 0.865], [0.05, 0.842], [-0.12, 0.872], [-0.26, 0.93]], 24e-4, 0.035, 0.01, 1, 0.35);
      edge("s", [[-0.385, 1.35], [-0.372, 1.24], [-0.352, 1.13], [-0.345, 1.04], [-0.375, 0.965]], 42e-4, 0.06, 0.022, -1, 0.35);
      edge("s", [[-0.375, 0.985], [-0.395, 0.935], [-0.44, 0.885], [-0.475, 0.85]], 4e-3, 0.03, 8e-3, -1, 0.25);
      bump("s", -0.44, 0.945, 55e-4, 0.024);
      line("s", [[-0.475, 0.985], [-0.48, 0.925], [-0.505, 0.88]], -4e-3, 0.01, 0.3);
      edge("s", [[-0.47, 1.43], [-0.515, 1.31], [-0.525, 1.2], [-0.505, 1.09], [-0.475, 1]], 4e-3, 0.05, 0.011, -1, 0.28);
      edge("s", [[-0.6, 1.4], [-0.64, 1.28], [-0.652, 1.16], [-0.642, 1.03], [-0.618, 0.92], [-0.605, 0.83]], 46e-4, 0.05, 9e-3, 1, 0.2);
      line("s", [[-0.605, 1.38], [-0.644, 1.27], [-0.655, 1.16], [-0.645, 1.03], [-0.622, 0.93]], -34e-4, 85e-4, 0.2);
      edge("s", [[-0.28, 1.43], [-0.4, 1.4], [-0.52, 1.36], [-0.61, 1.33]], 2e-3, 0.05, 0.014, -1, 0.35);
      edge("s", [[-0.5, 0.915], [-0.555, 0.82], [-0.615, 0.73], [-0.675, 0.63]], 4e-3, 0.03, 8e-3, 1, 0.22);
      line("s", [[-0.64, 0.8], [-0.672, 0.72], [-0.712, 0.64], [-0.742, 0.585]], -62e-4, 0.0115, 0.25);
      line("s", [[-0.68, 0.77], [-0.715, 0.69], [-0.765, 0.605]], 36e-4, 9e-3, 0.25);
      edge("s", [[-0.765, 0.585], [-0.735, 0.535], [-0.735, 0.475]], 34e-4, 0.02, 6e-3, 1, 0.25);
      edge("s", [[-0.66, 0.535], [-0.69, 0.495], [-0.73, 0.475]], 28e-4, 0.02, 6e-3, -1, 0.25);
      line("s", [[-0.742, 0.47], [-0.75, 0.38], [-0.757, 0.29], [-0.76, 0.24]], -46e-4, 5e-3, 0.15);
      line("s", [[-0.768, 0.47], [-0.774, 0.38], [-0.779, 0.29], [-0.781, 0.24]], -4e-3, 46e-4, 0.15);
      line("s", [[-0.756, 0.46], [-0.763, 0.37], [-0.768, 0.28]], 2e-3, 5e-3, 0.2);
      edge("s", [[1.06, 1.74], [0.97, 1.62], [0.87, 1.47], [0.8, 1.34], [0.775, 1.23]], 4e-3, 0.05, 0.012, 1, 0.3);
      line("s", [[1.03, 1.54], [0.95, 1.43], [0.885, 1.32], [0.85, 1.24]], -4e-3, 0.013, 0.25);
      edge("s", [[1, 1.82], [0.86, 1.72], [0.72, 1.59], [0.6, 1.5]], 26e-4, 0.05, 0.014, -1, 0.35);
      line("s", [[0.98, 1.885], [0.82, 1.81], [0.66, 1.69], [0.5, 1.57]], -26e-4, 0.016, 0.3);
      edge("f", [[0.052, 1.52], [0.058, 1.38], [0.04, 1.28], [6e-3, 1.205]], 5e-3, 0.032, 9e-3, 1, 0.2);
      line("f", [[0.098, 1.5], [0.112, 1.38], [0.112, 1.28], [0.085, 1.205]], -5e-3, 0.012, 0.22);
      edge("f", [[0.15, 1.44], [0.168, 1.32], [0.192, 1.22], [0.222, 1.15]], 42e-4, 0.035, 0.01, -1, 0.25);
      edge("f", [[8e-3, 1.212], [0.06, 1.212], [0.118, 1.18], [0.165, 1.115], [0.188, 1.04], [0.196, 0.96]], 85e-4, 0.05, 9e-3, -1, 0.12);
      line("f", [[4e-3, 1.21], [4e-3, 1.12], [5e-3, 1.02], [6e-3, 0.93]], -78e-4, 0.012, 0.25);
      edge("f", [[0.01, 0.965], [0.05, 0.935], [0.09, 0.915], [0.125, 0.875]], 6e-3, 0.032, 8e-3, 1, 0.2);
      line("f", [[0.05, 1.15], [0.085, 1.06], [0.125, 0.97], [0.15, 0.9]], 3e-3, 0.022, 0.3);
      line("f", [[0.03, 1.06], [0.075, 1], [0.115, 0.935]], -24e-4, 9e-3, 0.3);
      edge("f", [[0.196, 1.175], [0.205, 1.08], [0.215, 0.99], [0.215, 0.9]], 46e-4, 0.032, 9e-3, 1, 0.22);
      edge("f", [[0.182, 1.18], [0.232, 1.178], [0.275, 1.13]], 48e-4, 0.03, 9e-3, -1, 0.2);
      line("f", [[0.13, 0.9], [0.138, 0.8], [0.135, 0.7], [0.137, 0.62]], -34e-4, 7e-3, 0.25);
      line("f", [[0.188, 0.92], [0.18, 0.8], [0.168, 0.69], [0.162, 0.61]], 4e-3, 0.014, 0.25);
      line("f", [[0.226, 0.9], [0.208, 0.79], [0.188, 0.68]], -36e-4, 7e-3, 0.25);
      const sp = [[0.168, 1.39], [0.202, 1.3], [0.236, 1.2], [0.258, 1.1], [0.257, 1], [0.249, 0.9], [0.24, 0.83]];
      line("r", sp, -4e-3, 85e-4, 0.2);
      edge("r", sp, 34e-4, 0.045, 9e-3, -1, 0.2);
      line("r", [[0.06, 1.26], [0.096, 1.13], [0.126, 1.01], [0.146, 0.92]], -24e-4, 0.011, 0.3);
      line("r", [[3e-3, 1.24], [3e-3, 1.12], [3e-3, 1]], -6e-3, 0.012, 0.25);
      bump("r", 0.12, 1.23, 45e-4, 0.045);
      line("r", [[0.176, 0.83], [0.181, 0.73], [0.186, 0.64], [0.19, 0.59]], -56e-4, 85e-4, 0.2);
      line("r", [[0.228, 0.83], [0.224, 0.73], [0.216, 0.64], [0.211, 0.59]], -56e-4, 85e-4, 0.2);
      line("r", [[0.203, 0.8], [0.203, 0.7], [0.201, 0.6]], 34e-4, 85e-4, 0.2);
      for (const k in R6) {
        const r = R6[k], w = r.w, h = r.h, H2 = r.H, at = (x, y) => H2[clamp2(y, 0, h - 1) * w + clamp2(x, 0, w - 1)], bx = Math.max(1, Math.round(75e-4 / r.du)), by = Math.max(1, Math.round(75e-4 / r.dv));
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
          const q = ((r.y + y) * W + r.x + x) * 4, c = at(x, y), l = (at(x - bx, y) + at(x + bx, y) + at(x, y - by) + at(x, y + by)) / 4 - c;
          d[q] = clamp2(127.5 + (at(x + 1, y) - at(x - 1, y)) / (2 * r.du) * 160, 0, 255);
          d[q + 1] = clamp2(127.5 + (at(x, y + 1) - at(x, y - 1)) / (2 * r.dv) * 160, 0, 255);
          d[q + 2] = clamp2(127.5 + l * 52e3, 0, 255);
          d[q + 3] = 255;
        }
        r.H = null;
      }
      const t = new T10.DataTexture(d, W, HH, T10.RGBAFormat, T10.UnsignedByteType);
      t.minFilter = T10.LinearMipmapLinearFilter;
      t.magFilter = T10.LinearFilter;
      t.generateMipmaps = true;
      t.anisotropy = 4;
      t.needsUpdate = true;
      return t;
    }
    coat() {
      const mat = new T10.MeshStandardMaterial({ roughness: 0.62, metalness: 0 });
      mat.onBeforeCompile = (s) => {
        Object.assign(s.uniforms, this.u, { uHS: this.lu3.uHS });
        s.vertexShader = s.vertexShader.replace("#include <common>", `#include <common>
        attribute vec4 reg,reg2;varying vec4 vReg;varying vec3 vRg;varying vec3 vRest,vWp,vRn,vAx,vAy,vAz;uniform float uLid;uniform vec3 uEc,uEo,uEu;
        vec3 lidT(vec3 q,float s){float a=reg2.x*uLid,c=cos(a),n=sin(a);vec3 O=uEo*vec3(s,1.,1.),Y=uEu*vec3(s,1.,1.);float o=dot(q,O),y=dot(q,Y);return q+O*(o*c+y*n-o)+Y*(y*c-o*n-y);}`).replace("#include <beginnormal_vertex>", `#include <beginnormal_vertex>
float sd=position.x<0.?-1.:1.;vRn=objectNormal;if(reg2.x>0.)objectNormal=lidT(objectNormal,sd);`).replace("#include <skinnormal_vertex>", `#include <skinnormal_vertex>
{mat3 sm=normalMatrix*mat3(skinMatrix);vAx=normalize(sm[0]);vAy=normalize(sm[1]);vAz=normalize(sm[2]);}`).replace("#include <begin_vertex>", `#include <begin_vertex>
vReg=reg;vRg=reg2.xyz;vRest=position;if(reg2.x>0.){vec3 ec=uEc*vec3(sd,1.,1.);transformed=ec+lidT(position-ec,sd);}`).replace("#include <project_vertex>", "#include <project_vertex>\nvWp=(modelMatrix*vec4(transformed,1.)).xyz;");
        s.fragmentShader = s.fragmentShader.replace("#include <lights_fragment_begin>", T10.ShaderChunk.lights_fragment_begin.replace("directionalLightShadow.shadowIntensity", "directionalLightShadow.shadowIntensity*.62")).replace("#include <common>", `#include <common>
varying vec4 vReg;varying vec3 vRg;varying vec3 vRest,vWp,vRn,vAx,vAy,vAz;uniform sampler2D uRel;uniform float uStar,uGone,uHover,uT;uniform vec3 uMoonDir,uHS;uniform vec2 uRes;uniform sampler2D uDet;${NOISE}
        float fur(vec3 q){return vn3(q)+.5*vn3(q*vec3(2.1,2.1,1.7)+7.);}`).replace("#include <color_fragment>", `vec3 p=vRest;float gk=-9.,dh=0.;if(uGone>0.){dh=h31(floor(p*760.)+3.);gk=uGone*1.25-(fbm3(p*5.5)*.58+vn3(p*64.)*.13+vn3(p*210.)*.15+dh*.17+(1.-clamp(p.z*.25+.5,0.,1.))*.12);if(gk>0.)discard;}
        float ax=abs(p.x),ao=vReg.z,cv=(vRg.y-.5)*2.;
        // which way the hair lies: down the face, back along the body, down the legs
        float hd=smoothstep(1.02,1.14,p.z+(p.y-1.75)*.35),lg=smoothstep(1.0,.82,p.y);vec3 ad=normalize(mix(mix(vec3(0.,-.32,-.95),vec3(0.,-1.,0.),lg),vec3(0.,-.84,.54),hd)),bd=normalize(cross(vec3(1.,0.,0.),ad));
        vec3 fq=vec3(p.x*420.,dot(p,bd)*420.,dot(p,ad)*62.);float px=length(fwidth(p)),fv=smoothstep(1.1,.25,px*420.)*abs(hd*2.-1.)*abs(lg*2.-1.)*(1.-vReg.y);float f0=fur(fq),nk=smoothstep(.95,.25,px*1700.)*(1.-vReg.y);vec3 nq=fq*vec3(3.7,3.7,2.3)+vec3(vn3(p*70.),vn3(p*70.+7.),0.)*1.6;float f3=nk>.01?fur(nq):.75;fv*=1.-.72*nk;
        float f2k=smoothstep(1.2,.35,px*95.)*abs(hd*2.-1.)*(1.-vReg.y)*smoothstep(.45,.75,p.y),f1=vn3(fq*vec3(.23,.23,.26)+3.)+.5*vn3(fq*vec3(.47,.47,.5)+11.)-.75;vec3 c=vec3(.83,.825,.81);
        // relief: side, breast and quarters, each where the surface faces it
        vec3 rn=normalize(vRn);float ws=smoothstep(.28,.62,abs(rn.x))*(1.-hd),wf=smoothstep(.30,.62,rn.z)*smoothstep(.46,.60,p.z)*(1.-hd)*smoothstep(1.62,1.50,p.y),wr=smoothstep(.22,.55,-rn.z)*smoothstep(-.38,-.52,p.z);
        vec4 rs=texture2D(uRel,vec2(clamp((p.z+.95)/2.05,.002,.998)*.75,clamp(p.y/2.05,.002,.998))),rf=texture2D(uRel,vec2(.75+clamp(ax/.34,.006,.994)*.25,clamp((p.y-.55)/1.1,.004,.996)*.5)),rr=texture2D(uRel,vec2(.75+clamp(ax/.34,.006,.994)*.25,.5+clamp((p.y-.55)/1.1,.004,.996)*.5));
        rs=(rs-.5)*2.;rf=(rf-.5)*2.;rr=(rr-.5)*2.;float cr=clamp((rs.b*ws+rf.b*wf+rr.b*wr)/max(1.,ws+wf+wr),-1.,1.);
        // dapples: small pale rounds with a soft light heart in a fine grey net, strongest on rump, belly and shoulder
        vec2 wq=vec2(p.z*21.+ax*(20.*smoothstep(-.42,-.62,p.z)-20.*smoothstep(.55,.80,p.z)),p.y*22.)+vec2(vn3(p*9.),vn3(p*9.+5.))*2.0+(ax>.02?sign(p.x)*7.:0.),wi=floor(wq);float wd=9.,wk=0.;for(int i=-1;i<2;i++)for(int j=-1;j<2;j++){vec2 k=wi+vec2(i,j),o=vec2(h21(k),h21(k+3.7))*.66+.17;float e=length((k+o-wq)*vec2(1.,.9+.25*h21(k+2.1)))/(.80+.45*h21(k+9.));if(e<wd){wd=e;wk=h21(k+5.3);}}
        float dm=max(max(smoothstep(.40,.12,length((p.zy-vec2(-.52,1.24))*vec2(1.,1.1))),.85*smoothstep(.46,.10,length((p.zy-vec2(.0,1.00))*vec2(.85,1.5)))),.80*smoothstep(.30,.06,length((p.zy-vec2(.56,1.20))*vec2(1.,.9))))*smoothstep(.62,.80,p.y)*(1.-hd)*(.62+.38*smoothstep(.25,.6,vn3(p*4.+3.)));
        float sp=smoothstep(.46,.25,wd)*smoothstep(.12,.55,wk);c=mix(c,vec3(.58,.595,.635),dm*.36*(1.-sp));c=mix(c,vec3(.97,.965,.95),dm*sp*(.22+.30*smoothstep(.30,.0,wd)));
        float rl=(vRg.z-.5)*2.*hd;c=mix(c,vec3(.30,.305,.325),clamp(-rl,0.,1.)*.46);c=mix(c,vec3(.93,.92,.90),clamp(rl,0.,1.)*.6);
        float leg=smoothstep(.86,.36,p.y);c=mix(c,vec3(.42,.43,.46),smoothstep(.92,.66,p.y)*.35);c=mix(c,vec3(.085,.085,.098),leg*.88);
        float mz=length((p.yz-vec2(1.432,1.462))*vec2(.92,1.))+(vn3(p*38.)-.5)*.018;c=mix(c,vec3(.30,.29,.30),smoothstep(.185,.075,mz)*.62);c=mix(c,vec3(.105,.098,.105),smoothstep(.112,.030,mz)*.86);
        float ed=length(vec3(ax-.108,p.y-1.748,p.z-1.345)*vec3(.6,1.15,.85));c=mix(c,vec3(.34,.335,.35),smoothstep(.062,.022,ed)*.55);
        c=mix(c,vec3(.48,.47,.48),hd*smoothstep(.02,-.5,cv)*.5);
        c=mix(c,vec3(.36,.335,.335),vReg.w*.75);c=mix(c,vec3(.10,.092,.092),vReg.x);
        c*=.90+.10*f0*mix(1.,fv,.7)+.10*(fbm3(p*6.)-.5)+.028*f1*f2k;c*=1.+.34*(f3-.75)*nk;c=mix(c,vec3(.030,.027,.031),vReg.y*.94);
        c*=mix(.30,1.,smoothstep(.05,.92,ao))*(1.+clamp(cv,-.8,.8)*mix(.10,.34,hd))*(1.-.22*max(cr,0.)+.08*max(-cr,0.));diffuseColor.rgb=max(c,0.);`).replace("#include <lights_fragment_end>", `#include <lights_fragment_end>
        {reflectedLight.directSpecular*=1.-.85*vReg.y*smoothstep(.8,2.2,length(vViewPosition));float q=vReg.z,mo=dot(normal,(viewMatrix*vec4(uMoonDir,0.)).xyz);reflectedLight.directDiffuse*=mix(1.,.44,smoothstep(0.,.6,mo));reflectedLight.directSpecular*=smoothstep(.12,.75,q);reflectedLight.directDiffuse*=mix(.35,1.,smoothstep(.05,.55,q));reflectedLight.indirectDiffuse*=mix(.45,1.,q);}`).replace("#include <roughnessmap_fragment>", `float roughnessFactor=mix(.60,.36,max(vReg.y,smoothstep(.06,.03,length(vRest.yz-vec2(1.432,1.462)))*.6));`).replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
        vec3 n0=normal;{vec3 G=vec3(0.);float side=smoothstep(.25,.6,abs(vRn.x));vec2 hu=(p.zy-vec2(.93,1.37))/.62,bu=(p.zy-vec2(-.95,0.))/1.9;bool ih=hd>.5;vec2 uv=ih?hu:bu;vec2 gx=dFdx(p.zy),gy=dFdy(p.zy);float k=ih?1./.62:1./1.9;vec2 sl=(textureGrad(uDet,vec2((clamp(uv.x,.002,.998)+(ih?0.:1.))*.5,clamp(uv.y,.002,.998)),gx*k*vec2(.5,1.),gy*k*vec2(.5,1.)).rg-.5)*2.55*smoothstep(0.,.12,abs(hd-.5));G+=vec3(0.,sl.y,sl.x)*side*(1.-vReg.x);
        float sx=p.x<0.?-1.:1.;G+=(vec3(0.,rs.g,rs.r)*ws+vec3(rf.r*sx,rf.g,0.)*wf+vec3(rr.r*sx,rr.g,0.)*wr)*(127.5/160.);
        if(fv>.01){const float e=.22;float gu=(fur(fq+vec3(e,0.,0.))-f0)/e*420.,gv=(fur(fq+vec3(0.,e,0.))-f0)/e*420.,gw=(fur(fq+vec3(0.,0.,e))-f0)/e*62.;G+=(vec3(1.,0.,0.)*gu+bd*gv+ad*gw)*.00034*fv;}
        if(nk>.01){const float e=.24;float gu=(fur(nq+vec3(e,0.,0.))-f3)/e*1554.,gv=(fur(nq+vec3(0.,e,0.))-f3)/e*1554.,gw=(fur(nq+vec3(0.,0.,e))-f3)/e*143.;G+=(vec3(1.,0.,0.)*gu+bd*gv+ad*gw)*.000115*nk;}
        if(f2k>.01){const float e=.30;vec3 gq=fq*vec3(.23,.23,.26)+3.,g2=fq*vec3(.47,.47,.5)+11.;float fe=vn3(gq+vec3(0.,e,0.))+.5*vn3(g2+vec3(0.,e*2.,0.))-.75,fx=vn3(gq+vec3(e,0.,0.))+.5*vn3(g2+vec3(e*2.,0.,0.))-.75;G+=(bd*(fe-f1)+vec3(1.,0.,0.)*(fx-f1))/e*97.*.00052*f2k;} // the lie of the coat, for raking light
        vec3 gv=normalize(vAx)*G.x+normalize(vAy)*G.y+normalize(vAz)*G.z;gv-=n0*dot(gv,n0);gv*=1./max(1.,length(gv)/.95);normal=normalize(n0-gv*(1.-.55*uStar));}`).replace("#include <opaque_fragment>", `vec3 Vd=normalize(vViewPosition);float fr=pow(1.-max(dot(normal,Vd),0.),3.2);
        vec3 ml=(viewMatrix*vec4(uMoonDir,0.)).xyz;vec3 nr=normalize(mix(n0,normal,.35));float rim=pow(1.-max(dot(nr,Vd),0.),2.4)*smoothstep(-.35,.6,dot(nr,ml));
        {vec3 wn=inverseTransformDirection(normal,viewMatrix);outgoingLight+=diffuseColor.rgb*uHS*vec3(.125,.148,.140)*smoothstep(.3,-.8,wn.y)*smoothstep(.1,.5,ao)*smoothstep(1.5,.75,vRest.y)*(1.-hd);} // light off the grass
        outgoingLight+=vec3(.50,.64,.88)*rim*.30*(1.-.8*vReg.y)*mix(.4,1.,ao)+vec3(.9,.93,1.)*fr*uHover*.22;
        outgoingLight*=1.+clamp(dot(normal-n0,normalize(vec3(.50,.78,.30))),-.5,.5)*.70;
        {float L=max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b));outgoingLight/=1.+max(L-.32,0.)*1.1;} // keep form in full moonlight
        if(uStar>.001){vec2 sc=gl_FragCoord.xy/uRes.y;vec3 sp=vec3(.006,.010,.030)+vec3(.03,.085,.21)*smoothstep(.40,.8,fbm(sc*4.+vec2(uT*.06,0.)))+vec3(.22,.07,.16)*pow(smoothstep(.45,.85,fbm(sc*6.+9.-uT*.04)),2.);
          for(int L=0;L<3;L++){float z=L==0?30.:L==1?64.:118.;vec2 gq=sc*z+vec2(uT*(.5-.12*float(L)),float(L)*5.),gi=floor(gq);float hs=h21(gi),h2=h21(gi+1.7);vec2 of=vec2(h21(gi+3.1),h21(gi+7.7))*.7+.15;float sd=length(fract(gq)-of);sp+=mix(vec3(.7,.85,1.),vec3(1.,.88,.7),h2)*step(L==0?.80:.60,hs)*exp(-sd*sd*(L==0?700.:L==1?420.:190.))*(L==0?3.2:1.6*h2*h2+.35)*(.65+.35*sin(uT*4.+hs*60.));}
          sp*=mix(.35,1.,ao);sp+=mix(vec3(.35,.62,1.),vec3(1.,.80,.52),smoothstep(.2,.9,vn3(vRest*2.2+uT*.12)))*(fr*1.9+rim*.5+max(cv,0.)*.30);outgoingLight=mix(outgoingLight,sp,uStar);}
        if(uGone>0.)outgoingLight+=vec3(.42,.64,1.)*pow(smoothstep(-.075,0.,gk),3.)*.42+mix(vec3(.75,.88,1.),vec3(1.,.90,.74),fract(dh*91.))*step(.972,dh)*smoothstep(-.42,-.04,gk)*(.55+.45*sin(uT*5.+dh*900.))*1.1;
        #include <opaque_fragment>`);
      };
      return mat;
    }
    eyes() {
      const f = this.face, RE = f.r, H2 = this.B.head, hold = (b) => {
        const h = new T10.Group();
        h.matrixAutoUpdate = false;
        h.matrix.copy(this.ibm[b]);
        this.bones[b].add(h);
        return h;
      }, holder = hold(H2);
      this.lids = [];
      this.fine = [];
      const eu = { uT: U.uT, uMoonDir: U.uMoonDir, uEye: this.u.uEye, uStar: this.u.uStar, uLid: this.u.uLid, uRE: { value: RE }, ...this.lu3 };
      const em = new T10.ShaderMaterial({
        uniforms: eu,
        vertexShader: `varying vec3 vN,wp,vL,vC;void main(){vL=normal;vN=normalize(mat3(modelMatrix)*normal);vec4 w=modelMatrix*vec4(position,1.);wp=w.xyz;vC=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz-position;gl_Position=projectionMatrix*viewMatrix*w;}`,
        fragmentShader: `varying vec3 vN,wp,vL,vC;uniform vec3 uMoonDir;uniform float uT,uEye,uStar,uLid,uRE;${LIGHTS}${NOISE}void main(){vec3 n=normalize(vN),v=normalize(cameraPosition-wp),lc=normalize(vC);vec3 r=reflect(-v,n);
        vec2 q=vL.zy*uRE*1000.; // millimetres on the eye: x toward the nose, y up
        vec2 qi=q-lc.zy/max(abs(lc.x),.4)*2.6; // the iris lies behind the cornea
        float e=length(qi/vec2(19.5,16.5)),an=atan(qi.y,qi.x),pu=length((qi-vec2(0.,.4))/vec2(12.6,8.6)+vec2(0.,.05*sin(an*3.)));
        float fb=vn(vec2(an*22.,e*5.))*.6+vn(vec2(an*52.,e*9.+4.))*.4;vec3 ir=mix(vec3(.016,.0065,.003),vec3(.080,.034,.013),smoothstep(.2,.85,fb)*smoothstep(.45,.75,e));ir=mix(ir,vec3(.012,.006,.004),smoothstep(.80,1.02,e));
        float nr=smoothstep(2.4,.7,distance(cameraPosition,wp));vec3 li=vec3(0.);for(int i=0;i<3;i++){float d=max(dot(n,uLD[i]),0.);li+=uLC[i]*(.25+.75*d);}ir*=li*.75+uHS*.35;
        vec3 c=mix(vec3(.0012,.0014,.0022),ir,smoothstep(.86,1.16,pu));c=mix(c,vec3(.040,.034,.038)*(li*.5+uHS*.4),smoothstep(1.04,1.22,e));
        float cr=1.-pow(min(abs(q.x)/24.5,1.),2.);float bu=15.4*sqrt(cr)-uLid*25.,bl=-11.4*cr;float sh=smoothstep(-.5,7.5,bu-q.y),sl=smoothstep(-.6,2.2,q.y-bl);c*=mix(.18,1.,sh)*mix(.35,1.,sl);
        float fr=.035+.965*pow(1.-max(dot(n,v),0.),5.);vec3 sky=mix(vec3(.05,.085,.16),vec3(.012,.025,.07),smoothstep(0.,.8,r.y));sky+=vec3(.16,.09,.13)*exp(-abs(r.y)*9.);vec3 sk=mix(vec3(.006,.011,.013),sky,smoothstep(-.05,.07,r.y));
        float lash=smoothstep(.15,.9,sh)*(.55+.45*smoothstep(.2,.6,vn(vec2(q.x*1.9+q.y*.5,3.))+smoothstep(2.,9.,bu-q.y)*.6));
        c+=sk*(fr*1.6+.10)*lash;vec3 cr_=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),cu_=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);vec3 kd=normalize(v*.66+cu_*.52-cr_*.34);float k1=dot(r,kd),kx=dot(r,normalize(vec3(.35,.45,.82)));
        c+=vec3(1.,.985,.94)*mix(smoothstep(.955,.992,k1)*.42,smoothstep(.984,.9925,k1)*1.3,nr)*mix(.75,1.,lash)*smoothstep(0.,.3,sh)+vec3(.55,.68,.95)*smoothstep(.90,.99,k1)*.030+vec3(.6,.72,1.)*smoothstep(.988,.996,kx)*.10*sh+vec3(.9,.95,1.)*pow(max(dot(r,uMoonDir),0.),260.)*2.2*sh;
        vec2 g=floor(r.xy*30.);c+=vec3(.9,.95,1.)*step(.965,h21(g))*smoothstep(.20,.04,length(fract(r.xy*30.)-vec2(h21(g+3.),h21(g+7.))*.5-.25))*smoothstep(.15,.5,r.y)*.30*lash;
        c+=vec3(.55,.65,.80)*smoothstep(1.2,.1,abs(q.y-bl-.7))*smoothstep(1.,.5,abs(q.x)/24.)*.16*nr; // the wet line on the lower lid
        if(uEye>.001){vec2 qg=vL.zy/.60;vec2 gq2=vec2(qg.x,qg.y*1.5);float rr=length(gq2),a=atan(gq2.y,gq2.x);float ar=pow(.5+.5*sin(a*2.-log(rr+.03)*5.2-uT*.5),2.6);float du=fbm(gq2*9.+4.);vec3 gx=mix(vec3(1.,.78,.50),vec3(.22,.42,.95),smoothstep(.02,.55,rr))*(exp(-rr*11.)*1.5+ar*exp(-rr*3.4)*.75*(.25+1.3*du*du));for(int L=0;L<2;L++){vec2 sq=qg*(L==0?26.:54.),si=floor(sq);float hs=h21(si+float(L)*9.);float sd=length(fract(sq)-vec2(h21(si+2.3),h21(si+5.1))*.6-.2);gx+=vec3(.9,.95,1.)*step(.72,hs)*exp(-sd*sd*110.)*(.35+.9*ar)*exp(-rr*.9)*(hs-.6)*3.;}c=mix(c,gx*smoothstep(1.15,.75,length(qg))*mix(.25,1.,sh)*mix(.4,1.,sl),uEye);}
        c+=vec3(.35,.6,1.)*uStar*.5;gl_FragColor=vec4(c,1.);}`
      });
      const O = V7().fromArray(f.o), Y = V7().fromArray(f.u), F = V7().fromArray(f.f), C2 = V7().fromArray(f.c);
      for (const s of [1, -1]) {
        const g = new T10.Group(), m = (v) => new T10.Vector3(v.x * s, v.y, v.z);
        g.position.copy(m(C2));
        g.quaternion.setFromRotationMatrix(new T10.Matrix4().makeBasis(m(O).multiplyScalar(s), m(Y), m(F)));
        holder.add(g);
        const eg = new T10.SphereGeometry(RE, 40, 14, 0, 6.2832, 0, 0.86);
        eg.rotateZ(-s * Math.PI / 2);
        const e = new T10.Mesh(eg, em);
        g.add(e);
        const L2 = [], up = new T10.Group(), lo = new T10.Group();
        g.add(up, lo);
        const N2 = 42, at = (u, w) => {
          const k = clamp2(u, 0, 1) * 23, i = Math.min(22, Math.floor(k)), a = lerp2(f.lid[i][0], f.lid[i + 1][0], k - i), b = lerp2(f.lid[i][1], f.lid[i + 1][1], k - i);
          return [a, b, Math.sqrt(Math.max(1e-6, (RE + 18e-4) ** 2 - a * a - b * b))];
        };
        let gx = 0;
        for (let i = 0; i < N2; i++) {
          if (i % 3 === 0) gx = (rnd() - 0.5) * 0.5;
          const u = lerp2(0.1, 0.9, (i + 0.5 + (rnd() - 0.5) * 0.9) / N2), [a, b, h] = at(u), lf = 0.0235 * Math.sin(Math.PI * clamp2(u * 0.9 + 0.07, 0, 1)) ** 0.6 * (0.66 + 0.46 * rnd()), sp = a / 0.024 * 0.8 - 0.22 + gx * 0.35 + (rnd() - 0.5) * 0.16, dn = 0.16 + 0.22 * rnd(), cu = 0.5 + 0.22 * rnd(), pts = [];
          for (let j = 0; j <= 9; j++) {
            const t = j / 9;
            pts.push(V7(s * (h + lf * (t * 0.8 - t * t * 0.24)), b + lf * (-dn * t + cu * t * t), a + lf * sp * (t * 0.55 + 0.62 * t * t)));
          }
          L2.push({ p: pts, w: 21e-5, c: 0.07 });
        }
        up.add(this.threads(L2));
        const L22 = [];
        for (let i = 0; i < 9; i++) {
          const a = lerp2(-0.015, 0.014, (i + 0.5 + (rnd() - 0.5) * 0.5) / 9), b = -0.0112 * (1 - (a / 0.0245) ** 2), h = Math.sqrt((RE + 18e-4) ** 2 - a * a - b * b), lf = 7e-3 + 8e-3 * rnd(), pts = [];
          for (let j = 0; j <= 9; j++) {
            const t = j / 9;
            pts.push(V7(s * (h + lf * t * 0.62), b - lf * (0.55 * t + 0.22 * t * t), a + lf * (a / 0.02) * 0.45 * t));
          }
          L22.push({ p: pts, w: 13e-5, c: 0.22 });
        }
        lo.add(this.threads(L22));
        this.lids.push({ s, up, lo, e });
      }
      this.eyeL = this.lids[0].e;
      this.eyeR = this.lids[1].e;
      const P = this.pos, N = this.nrm, n = P.length / 3, wh = [], eL = [], eR = [], cand = [], inn = [[], []];
      for (let i = 0; i < n; i++) {
        const y = P[i * 3 + 1], z = P[i * 3 + 2];
        if (z > 1.34 && y < 1.5 && this.rg[i * 4 + 1] < 120) cand.push(i);
        if (y > 1.9 && this.rg[i * 4 + 3] > 12) inn[P[i * 3] > 0 ? 0 : 1].push(i);
      }
      const pt = (i) => V7().fromArray(P, i * 3), nr = (i) => V7(N[i * 3], N[i * 3 + 1], N[i * 3 + 2]).normalize();
      for (let k = 0; k < 64 && cand.length; k++) {
        const i = cand[rnd() * cand.length | 0], a = pt(i), d = nr(i), l = 0.01 + 0.03 * rnd() ** 2, pts = [];
        d.x += (rnd() - 0.5) * 0.5;
        d.z += (rnd() - 0.5) * 0.5;
        d.normalize();
        for (let j = 0; j <= 5; j++) {
          const t = j / 5;
          pts.push(a.clone().addScaledVector(d, l * t).add(V7(0, -l * 0.35 * t * t, 0)));
        }
        wh.push({ p: pts, w: 13e-5, c: 0.45 });
      }
      holder.add(this.threads(wh));
      [[this.B.ear_1_l, 1, inn[0], eL], [this.B.ear_1_r, -1, inn[1], eR]].forEach(([b, s, I, L2]) => {
        const tip = V7(s * 0.075, 2.05, 1.25);
        for (let k = 0; k < 90 && I.length; k++) {
          const i = I[rnd() * I.length | 0], a = pt(i), d = nr(i).multiplyScalar(0.55).add(V7(0, 0.75, 0)).add(V7(s * 0.25, 0, 0.45)).add(V7((rnd() - 0.5) * 0.5, (rnd() - 0.5) * 0.3, (rnd() - 0.5) * 0.5)).normalize(), l = (0.018 + 0.034 * rnd()) * ss2(2.07, 1.98, a.y), pts = [];
          if (l < 6e-3) continue;
          const c = V7(s * 0.06, a.y + l, a.z - 5e-3);
          for (let j = 0; j <= 5; j++) {
            const t = j / 5;
            pts.push(a.clone().addScaledVector(d, l * t).lerp(c, 0.16 * t * t));
          }
          L2.push({ p: pts, w: 26e-5, c: 0.4 });
        }
        hold(b).add(this.threads(L2));
      });
    }
    threads(L2) {
      const K = L2.length ? L2[0].p.length : 2, v = [], tn = [], a = [], ix = [];
      L2.forEach((h, n) => {
        const o = v.length / 3;
        for (let j = 0; j < K; j++) {
          const p = h.p[j], d = h.p[Math.min(K - 1, j + 1)].clone().sub(h.p[Math.max(0, j - 1)]);
          for (const s of [-1, 1]) {
            v.push(p.x, p.y, p.z);
            tn.push(d.x, d.y, d.z);
            a.push(s, j / (K - 1), h.w, h.c);
          }
          if (j) {
            const i = o + j * 2;
            ix.push(i - 2, i - 1, i, i - 1, i + 1, i);
          }
        }
      });
      const g = new T10.BufferGeometry();
      g.setAttribute("position", new T10.Float32BufferAttribute(v, 3));
      g.setAttribute("tn", new T10.Float32BufferAttribute(tn, 3));
      g.setAttribute("a", new T10.Float32BufferAttribute(a, 4));
      g.setIndex(ix);
      this.tm = this.tm || new T10.ShaderMaterial({
        side: T10.DoubleSide,
        transparent: true,
        depthWrite: false,
        uniforms: { uPix: this.hu.uPix, uStar: this.u.uStar, ...this.lu3 },
        vertexShader: `attribute vec3 tn;attribute vec4 a;uniform float uPix;varying vec3 vT,wp;varying vec3 vK;void main(){vec4 w=modelMatrix*vec4(position,1.);vT=normalize(mat3(modelMatrix)*tn);vec3 vd=cameraPosition-w.xyz;float d=length(vd);vec3 s=normalize(cross(vT,vd)+1e-6);float r=a.z*1.12*(1.-.8*a.y*a.y),c=max(r,uPix*d*.6);wp=w.xyz+s*a.x*c;vK=vec3(a.y,a.w,min(1.,r/c*1.3)*smoothstep(.055,.15,d));gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,
        fragmentShader: `varying vec3 vT,wp,vK;uniform float uStar;${LIGHTS}${HAIR}void main(){float al=clamp(vK.z,0.,1.);if(al<.02)discard;vec3 t=normalize(vT),v=normalize(cameraPosition-wp),n=normalize(v-t*dot(v,t)+vec3(0.,.3,0.));vec3 c=hairLit(t,n,v,vec3(1.,.97,.95)*vK.y,0.,.7,.5)*mix(.30,1.,smoothstep(.08,.32,vK.y));gl_FragColor=vec4(mix(c,vec3(.4,.65,1.)*.6,uStar),al);}`
      });
      const m = new T10.Mesh(g, this.tm);
      m.frustumCulled = false;
      m.renderOrder = 2;
      this.fine.push(m);
      return m;
    }
    // ---- the body as points of light, and the constellation it becomes
    constellation() {
      const N = 5200, P = this.pos, I = this.idx, nt = I.length / 3, cum = new Float32Array(nt), a = V7(), b = V7(), c = V7();
      let s = 0;
      for (let i = 0; i < nt; i++) {
        a.fromArray(P, I[i * 3] * 3);
        b.fromArray(P, I[i * 3 + 1] * 3);
        c.fromArray(P, I[i * 3 + 2] * 3);
        s += b.sub(a).cross(c.sub(a)).length();
        cum[i] = s;
      }
      const p = new Float32Array(N * 3), sw = new Float32Array(N * 4), sj = new Float32Array(N * 4), r = new Float32Array(N * 4);
      for (let i = 0; i < N; i++) {
        const x = rnd() * s;
        let lo = 0, hi = nt - 1;
        while (lo < hi) {
          const m2 = lo + hi >> 1;
          cum[m2] < x ? lo = m2 + 1 : hi = m2;
        }
        const A = I[lo * 3], B = I[lo * 3 + 1], C2 = I[lo * 3 + 2];
        let u = rnd(), v = rnd();
        if (u + v > 1) {
          u = 1 - u;
          v = 1 - v;
        }
        for (let k = 0; k < 3; k++) p[i * 3 + k] = P[A * 3 + k] * (1 - u - v) + P[B * 3 + k] * u + P[C2 * 3 + k] * v;
        for (let k = 0; k < 4; k++) {
          sw[i * 4 + k] = this.wt[A * 4 + k];
          sj[i * 4 + k] = this.sj[A * 4 + k];
        }
        r.set([rnd(), rnd(), rnd(), rnd()], i * 4);
      }
      const g = new T10.BufferGeometry();
      g.setAttribute("position", new T10.BufferAttribute(p, 3));
      g.setAttribute("sw", new T10.BufferAttribute(sw, 4));
      g.setAttribute("sj", new T10.BufferAttribute(sj, 4));
      g.setAttribute("r", new T10.BufferAttribute(r, 4));
      this.cu = { uBT: { value: null }, uCon: { value: new T10.Matrix4() }, uK: { value: 0 }, uA: { value: 0 }, uT: U.uT, uPx: U.uPx };
      const m = new T10.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: T10.AdditiveBlending,
        uniforms: this.cu,
        vertexShader: `attribute vec4 sw,sj,r;uniform sampler2D uBT;uniform mat4 uCon;uniform float uK,uA,uT,uPx;varying vec3 vC;
      mat4 bm(float i){int s=textureSize(uBT,0).x,j=int(i+.5)*4;int x=j%s,y=j/s;return mat4(texelFetch(uBT,ivec2(x,y),0),texelFetch(uBT,ivec2(x+1,y),0),texelFetch(uBT,ivec2(x+2,y),0),texelFetch(uBT,ivec2(x+3,y),0));}
      void main(){vec4 q=vec4(position,1.);vec3 A=(bm(sj.x)*q*sw.x+bm(sj.y)*q*sw.y+bm(sj.z)*q*sw.z+bm(sj.w)*q*sw.w).xyz;vec3 B=(uCon*vec4(A,1.)).xyz;
        float d=r.x*.45+(1.-clamp(position.y*.5,0.,1.))*.12,k=smoothstep(d,d+.43,uK);float m=k*(1.-k)*4.;vec3 p=mix(A,B,k*k*(3.-2.*k));float an=r.y*6.28+k*5.+uT*.2;
        p+=vec3(cos(an)*(1.5+r.z*4.),sin(an*.7)*(1.+r.w*2.5)+1.2,sin(an)*(1.5+r.z*3.))*m*.9;A+=(r.yzw-.5)*.05;
        vec4 mv=viewMatrix*vec4(p,1.);float D=-mv.z;float tw=.65+.35*sin(uT*(2.+r.y*5.)+r.x*60.);
        vC=mix(vec3(.55,.76,1.),vec3(1.,.86,.64),r.w*r.w)*tw*uA*mix(.42,.62+.6*step(.86,r.z),k);gl_Position=projectionMatrix*mv;gl_PointSize=uPx*(mix(8.5*(.4+r.z)/max(D*.35,.4),(1.7+3.4*pow(r.z,9.)),k)+m*1.6);}`,
        fragmentShader: `varying vec3 vC;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vC*exp(-d*d*4.5)*smoothstep(1.,.7,d)*1.5,1.);}`
      });
      this.pts = new T10.Points(g, m);
      this.pts.frustumCulled = false;
      this.pts.visible = false;
      this.scene.add(this.pts);
      const J = ["head_leaf", "nose", "head", "ear_leaf_l", "spine_6", "spine_5", "spine_4", "spine_2", "hips", "tail_1", "tail_2", "tail_3", "tail_leaf", "front_humerus_l", "front_leg_upper_l", "front_leg_lower_l", "front_leg_leaf_l", "front_leg_lower_r", "front_leg_leaf_r", "back_leg_lower_l", "back_leg_ankle_l", "back_leg_leaf_l", "back_leg_ankle_r", "back_leg_leaf_r", "ribcage_leaf"];
      const E = [[0, 1], [1, 2], [2, 3], [2, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 9], [9, 10], [10, 11], [11, 12], [6, 13], [13, 14], [14, 15], [15, 16], [14, 17], [17, 18], [8, 19], [19, 20], [20, 21], [19, 22], [22, 23], [13, 24], [24, 19]];
      this.cj = J.map((x) => this.bones[this.B[x]]);
      this.ce = E;
      const jg = new T10.BufferGeometry();
      jg.setAttribute("position", new T10.BufferAttribute(new Float32Array(J.length * 3), 3));
      const lg = new T10.BufferGeometry();
      lg.setAttribute("position", new T10.BufferAttribute(new Float32Array(E.length * 6), 3));
      lg.setAttribute("e", new T10.Float32BufferAttribute(E.flatMap((_, i) => [i / E.length, 0, i / E.length, 1]), 2));
      this.lu = { uA: { value: 0 }, uPx: U.uPx, uT: U.uT };
      this.cjp = new T10.Points(jg, new T10.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: T10.AdditiveBlending,
        uniforms: this.lu,
        vertexShader: `uniform float uPx,uA,uT;varying float vA;void main(){float i=float(gl_VertexID);vA=smoothstep(0.,1.,uA*2.-i*.04)*(.75+.25*sin(uT*2.+i*3.));gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);gl_PointSize=uPx*(13.+7.*fract(sin(i*12.9)*437.));}`,
        fragmentShader: `varying float vA;void main(){vec2 q=gl_PointCoord-.5;float d=length(q)*2.;float f=exp(-d*d*38.)*2.4+exp(-d*d*6.)*.26+exp(-abs(q.x)*70.)*exp(-abs(q.y)*9.)*.5+exp(-abs(q.y)*70.)*exp(-abs(q.x)*9.)*.5;gl_FragColor=vec4(vec3(.88,.94,1.)*f*vA*smoothstep(1.,.6,d),1.);}`
      }));
      this.cjl = new T10.LineSegments(lg, new T10.ShaderMaterial({ transparent: true, depthWrite: false, blending: T10.AdditiveBlending, uniforms: this.lu, vertexShader: `attribute vec2 e;uniform float uA;varying float vA;void main(){vA=smoothstep(e.x,e.x+.25,uA*1.25);gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`, fragmentShader: `varying float vA;void main(){gl_FragColor=vec4(vec3(.42,.60,.95)*.50*vA,1.);}` }));
      for (const o of [this.cjp, this.cjl]) {
        o.frustumCulled = false;
        o.visible = false;
        this.scene.add(o);
      }
    }
    // ---- motion
    play(c, fade = 0.6, rate = 1, ph = null) {
      const L2 = this.layers[this.layers.length - 1];
      if (L2.c === c && ph === null) {
        L2.rate = rate;
        return;
      }
      this.layers.push({ c, ph: ph ?? 0, w: 0, rate, fade });
      if (this.layers.length > 4) this.layers.shift();
    }
    get clip() {
      return this.layers[this.layers.length - 1];
    }
    gesture(kind, n = 2, dur = 1.1) {
      return new Promise((r) => this.gest.push({ kind, n, dur, t: 0, r }));
    }
    // a pose from a clip at a phase, for one bone
    samp(c, ph, i, Q2) {
      const n = this.bones.length, f = Math.min(0.9999, Math.max(0, ph)) * (c.n - 1), a = Math.min(c.n - 2, Math.floor(f)), k = f - a, o = (a * n + i) * 4, D = this._qd || (this._qd = new T10.Quaternion());
      Q2.set(c.Q[o], c.Q[o + 1], c.Q[o + 2], c.Q[o + 3]).normalize();
      D.set(c.Q[o + n * 4], c.Q[o + n * 4 + 1], c.Q[o + n * 4 + 2], c.Q[o + n * 4 + 3]).normalize();
      return Q2.slerp(D, k);
    }
    // lying down and getting up. this.lie: 0 standing, 1 lying. Getting up plays Mesh2Motion's lay-to-idle as it is (front legs first).
    // Lying down runs the same clip backwards, but each part keeps its own time: a sniff at the grass, the front legs fold,
    // then the hindquarters come down and it settles on its chest. The body is tipped so the knees and hooves stay on the ground.
    liePose(t) {
      const B = this.B, bs = this.bones, n = bs.length, c = this.clips["lay-to-idle"], u = this.lie, A = this._la || (this._la = new T10.Quaternion()), C2 = this._lb || (this._lb = new T10.Quaternion());
      const G = this._lg || (this._lg = bs.map((b) => {
        const m = b.name;
        return /^front_/.test(m) ? 0 : /^(back_leg|tail)/.test(m) ? 1 : /^(spine_5|spine_6|head|ear|nose|mouth)/.test(m) ? 3 : 2;
      }));
      const X = this._X || (this._X = new T10.Vector3(1, 0, 0)), w = ss2(0, 0.07, u), sl = this.clips.sleep, dr = this.droop || 0, sp = t / sl.d % 1;
      const rest2 = (i, Q2) => this.samp(sl, sp, i, Q2), lift = (k) => {
        const a = (1 - dr) * k;
        this.rotM(B.spine_5, X, -0.72 * a);
        this.rotM(B.spine_6, X, -0.48 * a);
        this.rotM(B.head, X, 0.22 * a);
      };
      if (this.lieUp) {
        const r = ss2(0.84, 1, u), ph = 0.3 + 0.7 * ss2(0, 0.86, 1 - u);
        for (let i = 0; i < n; i++) {
          this.samp(c, ph, i, A);
          if (r > 0) A.slerp(rest2(i, this._lr || (this._lr = new T10.Quaternion())), r);
          bs[i].quaternion.slerp(A, w);
        }
        this.lieHip(c, ph, w);
        if (r > 0) {
          this.lieHip(sl, sp, r * w);
          lift(r);
        }
      } else {
        const sn = ss2(0, 0.14, u), ak = ss2(0.16, 0.46, u), hd = sn * (1 - 0.7 * ak) * (1 - ss2(0.6, 0.9, u)), ph = 1 - 0.38 * ss2(0.46, 0.74, u), wb = ss2(0.44, 0.56, u), wr = ss2(0.7, 0.97, u);
        this.rotM(B.spine_5, X, hd * 0.55);
        this.rotM(B.spine_6, X, hd * 0.42);
        this.rotM(B.head, X, hd * 0.3 + Math.sin(t * 2.3) * 0.05 * sn * (1 - ak));
        for (const sd of ["_l", "_r"]) {
          const k = ak * (sd === "_l" ? 1 : ss2(0, 0.7, ak));
          this.rotM(B["front_leg_upper" + sd], X, -0.22 * k);
          this.rotM(B["front_leg_lower" + sd], X, 2.55 * k);
          this.rotM(B["front_leg_ankle" + sd], X, 0.55 * k);
          this.rotM(B["front_leg_foot" + sd], X, 0.35 * k);
        }
        for (let i = 0; i < n; i++) {
          if (G[i] !== 0 && G[i] !== 3 && wb > 0) bs[i].quaternion.slerp(this.samp(c, ph, i, A), wb);
        }
        this.lieHip(c, ph, wb);
        const pc = -(this.lieP || 0) * (1 - ss2(0.5, 0.7, u));
        for (const sd of ["_l", "_r"]) this.rotM(B["back_leg_pelvis" + sd], X, pc);
        if (wr > 0) {
          for (let i = 0; i < n; i++) bs[i].quaternion.slerp(rest2(i, A), wr);
          this.lieHip(sl, sp, wr);
          lift(wr);
        }
      }
      const g = this.group;
      g.position.set(0, 0, 0);
      g.rotation.set(0, 0, 0);
      g.updateMatrixWorld(true);
      const L2 = this._lc || (this._lc = [["front_leg_lower", "front_leg_ankle", "front_leg_foot", "front_leg_leaf"], ["back_leg_lower", "back_leg_ankle", "back_leg_foot", "back_leg_toe", "back_leg_leaf"]].map((a) => a.flatMap((m) => [B[m + "_l"], B[m + "_r"]]).filter((i) => i !== void 0)));
      let fy = 1e9, fz = 0, hy = 1e9, hz = 0;
      for (const i of L2[0]) {
        const e = bs[i].matrixWorld.elements;
        if (e[13] < fy) {
          fy = e[13];
          fz = e[14];
        }
      }
      for (const i of L2[1]) {
        const e = bs[i].matrixWorld.elements;
        if (e[13] < hy) {
          hy = e[13];
          hz = e[14];
        }
      }
      const th = fz - hz > 0.3 ? clamp2(Math.atan2(fy - hy, fz - hz), -0.45, 0.45) : 0, cs = Math.cos(th), si = Math.sin(th);
      let lo = 1e9;
      for (const i of [...L2[0], ...L2[1]]) {
        const e = bs[i].matrixWorld.elements;
        lo = Math.min(lo, e[13] * cs - e[14] * si);
      }
      this.lieLo = lo;
      this.lieP = th * w;
      this.lieY = (-lo + this.FOOT) * w;
    }
    lieHip(c, ph, k) {
      const f = Math.min(0.9999, Math.max(0, ph)) * (c.n - 1), a = Math.min(c.n - 2, Math.floor(f)), j = f - a, P = c.pos, hp = this._lh || (this._lh = V7());
      hp.set(lerp2(P[a * 3], P[a * 3 + 3], j), lerp2(P[a * 3 + 1], P[a * 3 + 4], j), lerp2(P[a * 3 + 2], P[a * 3 + 5], j));
      this.bones[this.B.hips].position.lerp(hp, k);
    }
    rotM(i, ax, an) {
      if (Math.abs(an) < 1e-5) return;
      const q = this._q1 || (this._q1 = new T10.Quaternion()), p = this._q2 || (this._q2 = new T10.Quaternion()), d = this._q3 || (this._q3 = new T10.Quaternion());
      p.identity();
      for (let j = this.par[i]; j >= 0; j = this.par[j]) p.premultiply(this.bones[j].quaternion);
      d.setFromAxisAngle(ax, an);
      q.copy(p).invert().multiply(d).multiply(p);
      this.bones[i].quaternion.premultiply(q);
    }
    update(dt, t, wind) {
      const B = this.B, bs = this.bones, n = bs.length, A = this._qa || (this._qa = new T10.Quaternion()), C2 = this._qb || (this._qb = new T10.Quaternion()), hp = this._hp || (this._hp = V7()), hq = this._hq || (this._hq = V7());
      let first = true;
      const Ls = this.layers;
      for (let li = 0; li < Ls.length; li++) {
        const L2 = Ls[li], c = this.clips[L2.c];
        if (li === Ls.length - 1 && L2.w < 1) L2.w = Math.min(1, L2.w + dt / (L2.fade || 0.5));
        if (L2.once) L2.ph = Math.min(0.9999, L2.ph + dt / c.d * L2.rate);
        else L2.ph = (L2.ph + dt / c.d * L2.rate) % 1;
        const w = first ? 1 : ss2(0, 1, L2.w);
        const f = L2.ph * (c.n - 1), a = Math.min(c.n - 2, Math.floor(f)), k = f - a;
        for (let i = 0; i < n; i++) {
          const o = (a * n + i) * 4;
          A.set(c.Q[o], c.Q[o + 1], c.Q[o + 2], c.Q[o + 3]);
          C2.set(c.Q[o + n * 4], c.Q[o + n * 4 + 1], c.Q[o + n * 4 + 2], c.Q[o + n * 4 + 3]);
          A.normalize();
          C2.normalize();
          A.slerp(C2, k);
          if (first) bs[i].quaternion.copy(A);
          else bs[i].quaternion.slerp(A, w);
        }
        hq.set(lerp2(c.pos[a * 3], c.pos[a * 3 + 3], k), lerp2(c.pos[a * 3 + 1], c.pos[a * 3 + 4], k), lerp2(c.pos[a * 3 + 2], c.pos[a * 3 + 5], k));
        if (first) hp.copy(hq);
        else hp.lerp(hq, w);
        first = false;
      }
      while (Ls.length > 1 && Ls[Ls.length - 1].w >= 1) Ls.shift();
      bs[B.hips].position.copy(hp);
      if (this.lie > 0) this.liePose(t);
      else this.lieP = this.lieY = 0;
      const O = this.off;
      let ly = 0, lp = 0;
      if (this.look) {
        const dx = this.look.x - this.p.x, dz = this.look.z - this.p.z, dy = this.look.y - (this.p.y + 1.85 * SC2);
        let a = Math.atan2(dx, dz) - this.yaw;
        a = Math.atan2(Math.sin(a), Math.cos(a));
        ly = clamp2(a, -1.25, 1.25);
        lp = clamp2(Math.atan2(dy, Math.hypot(dx, dz)), -0.5, 0.5);
      }
      const kL = 1 - Math.exp(-dt * 2.6);
      this.lk.y += (ly * this.lookW - this.lk.y) * kL;
      this.lk.p += (lp * this.lookW - this.lk.p) * kL;
      let gn = 0, gh = 0, gy = 0, gr = 0, lids = O.lids, jaw = O.jaw;
      for (const G of [...this.gest]) {
        G.t += dt;
        const T0 = G.n * G.dur, u = G.t / T0, env2 = ss2(0, 0.12, u) * ss2(1, 0.84, u), s = Math.sin(G.t / G.dur * 6.283);
        if (G.kind === "nod") {
          const d = (0.5 - 0.5 * Math.cos(G.t / G.dur * 6.283)) * env2;
          gh += d * 0.42;
          gn += d * 0.24;
          lids = Math.max(lids, d * 0.5);
        } else if (G.kind === "shake") {
          gy += s * env2 * 0.42;
          gr += s * env2 * 0.1;
          gn += env2 * 0.05;
          lids = Math.max(lids, env2 * 0.35);
        } else if (G.kind === "bow") {
          const d = ss2(0, 0.35, u) * ss2(1, 0.62, u);
          gn += d * 0.62;
          gh += d * 0.42;
          lids = Math.max(lids, d * 0.95);
        } else if (G.kind === "toss") {
          gr += Math.sin(G.t * 17) * env2 * 0.3;
          gy += Math.sin(G.t * 17 + 0.6) * env2 * 0.2;
          gn -= env2 * 0.1;
        }
        if (u >= 1) {
          this.gest.splice(this.gest.indexOf(G), 1);
          G.r();
        }
      }
      const X = this._X || (this._X = new T10.Vector3(1, 0, 0)), Y = this._Y || (this._Y = new T10.Vector3(0, 1, 0)), Z = this._Z || (this._Z = new T10.Vector3(0, 0, 1)), br = Math.sin(t * 1.55);
      const ps = this.poise;
      const nk = O.neck + gn - ps * 0.2 + br * 6e-3 - this.lk.p * 0.35, hd = O.head + gh + ps * 0.3 - this.lk.p * 0.5 + Math.sin(t * 0.7) * 0.012, yw = this.lk.y + O.neckYaw;
      this.rotM(B.spine_5, X, nk * 0.6);
      this.rotM(B.spine_6, X, nk * 0.4);
      this.rotM(B.head, X, hd);
      this.rotM(B.spine_5, Y, yw * 0.36 + gy * 0.2);
      this.rotM(B.spine_6, Y, yw * 0.3 + gy * 0.35);
      this.rotM(B.head, Y, yw * 0.28 + gy + O.headYaw);
      this.rotM(B.head, Z, gr + O.roll + yw * -0.06);
      const e1 = Math.sin(t * 0.83) * 0.5 + Math.sin(t * 2.1 + 1) * 0.3, e2 = Math.sin(t * 0.71 + 2) * 0.5 + Math.sin(t * 1.9) * 0.3, fl = wind ? wind.at(this.p.x, this.p.z) : 0;
      this.rotM(B.ear_1_l, Y, (e1 * 0.28 - ps * 0.25) * (1 - this.lookW * 0.5));
      this.rotM(B.ear_1_r, Y, (e2 * 0.28 + ps * 0.25) * (1 - this.lookW * 0.5));
      this.rotM(B.ear_1_l, X, -O.ear + fl * -0.25 + e2 * 0.06);
      this.rotM(B.ear_1_r, X, -O.ear + fl * -0.25 + e1 * 0.06);
      if (this.flick > 0.01) {
        this.flick = Math.max(0, this.flick - dt * 2.2);
        const f = Math.sin(this.flick * 19) * this.flick * 0.55;
        this.rotM(this.flickL ? B.ear_1_l : B.ear_1_r, Y, f);
      }
      const ck = this.ck = lerp2(this.ck || 0, this.clip.c === "eating" ? 1 : 0, 1 - Math.exp(-dt * 3)), chew = Math.max(0, Math.sin(t * 7.5)) * 0.1 * ck;
      bs[B.mouth].quaternion.copy(this.jawQ);
      this.rotM(B.mouth, X, jaw + chew);
      const sw = Math.sin(t * 1.25) * 0.1 + Math.sin(t * 0.47 + 1) * 0.12 + Math.sin(t * 3.4) * 0.22 * ss2(0.55, 0.95, Math.sin(t * 0.31 + 2));
      this.rotM(B.tail_1, Z, sw * 0.6);
      this.rotM(B.tail_2, Z, sw);
      const mv = Math.hypot(this.p.x - (this._px ?? this.p.x), this.p.z - (this._pz ?? this.p.z)), sp2 = this._sv = mv > 0.8 ? 0 : lerp2(this._sv || 0, clamp2(mv / Math.max(dt, 1e-4), 0, 12), 1 - Math.exp(-dt * 4));
      this._px = this.p.x;
      this._pz = this.p.z;
      const lf = ss2(1, 7, Math.max(sp2, this.air.length()));
      this.rotM(B.tail_1, X, this.tail + lerp2(-0.5, 0.16, lf));
      this.rotM(B.tail_2, X, lerp2(0.1, 0.12, lf));
      this.group.position.set(this.p.x, this.p.y + this.lift + (this.lieY || 0), this.p.z);
      this.group.rotation.set(0, this.yaw, 0, "YXZ");
      if (this.pitch || this.lieP) this.group.rotation.x = (this.pitch || 0) + (this.lieP || 0);
      if (this.bank) this.group.rotation.z = this.bank;
      this.group.updateMatrixWorld(true);
      this.skel.update();
      if (!this.sm) this.sm = bs.map(() => new T10.Matrix4());
      for (let i = 0; i < n; i++) this.sm[i].multiplyMatrices(bs[i].matrixWorld, this.ibm[i]);
      this.blink -= dt;
      let bl = 0;
      if (this.blink < 0.22) bl = Math.sin(clamp2(this.blink / 0.22, 0, 1) * Math.PI);
      if (this.blink < 0) this.blink = 2.4 + rnd() * 4.5;
      lids = Math.max(lids, bl);
      const la = lerp2(0.3, 1, lids);
      this.u.uLid.value = la;
      for (const l of this.lids) {
        l.up.rotation.z = -l.s * la * this.face.la;
        l.lo.rotation.z = 0;
      }
      const gone = this.u.uGone.value > 0.35;
      for (const l of this.lids) l.e.visible = !gone;
      for (const m of this.fine) m.visible = !gone;
      let ht = Math.min(dt, 0.05);
      if (ht > 0) {
        const st = Math.max(1, Math.round(ht * 90)), so = this.so, l = this._lp || (this._lp = this.p.clone()), dx = this.p.x - l.x, dy = this.p.y - l.y, dz = this.p.z - l.z, j = dx * dx + dz * dz < 0.6;
        for (let i = 0; i < st; i++) {
          const f = j ? (i + 1) / st - 1 : 0;
          so.set(dx * f, dy * f, dz * f);
          this.simHair(ht / st, t, wind);
        }
        l.copy(this.p);
        so.set(0, 0, 0);
        this.writeHair();
      }
      if (!(this.lie > 0)) for (const [k, f] of [[0, "front_leg_leaf_l"], [1, "front_leg_leaf_r"], [2, "back_leg_leaf_l"], [3, "back_leg_leaf_r"]]) {
        const y = bs[B[f]].matrixWorld.elements[13] - this.p.y - this.lift;
        const was = this.steps[k];
        if (was && was.up && y < 0.075) {
          was.up = false;
          this.onStep && this.onStep(k);
        } else if (!was) this.steps[k] = { up: false };
        else if (y > 0.13) was.up = true;
      }
      U.uHorse.value.set(this.p.x, this.p.z, this.yaw, this.lift > 0.5 ? 0 : 1);
      U.uLie.value = ss2(0.35, 0.9, this.lie || 0);
      if (this.pts.visible) {
        this.cu.uBT.value = this.skel.boneTexture;
        const M = this.cu.uCon.value, v = this._v || (this._v = V7()), jp = this.cjp.geometry.attributes.position, lp2 = this.cjl.geometry.attributes.position;
        M.copy(this.conM).multiply(this._gi ? this._gi.copy(this.group.matrixWorld).invert() : this._gi = this.group.matrixWorld.clone().invert());
        this.cj.forEach((b, i) => {
          v.setFromMatrixPosition(b.matrixWorld).applyMatrix4(M);
          jp.setXYZ(i, v.x, v.y, v.z);
        });
        this.ce.forEach(([a, b], i) => {
          lp2.setXYZ(i * 2, jp.getX(a), jp.getY(a), jp.getZ(a));
          lp2.setXYZ(i * 2 + 1, jp.getX(b), jp.getY(b), jp.getZ(b));
        });
        jp.needsUpdate = lp2.needsUpdate = true;
      }
    }
    headPos(v) {
      return v.setFromMatrixPosition(this.bones[this.B.head].matrixWorld);
    }
    eyePos(v, left) {
      const e = left ? this.eyeL : this.eyeR, m = e.matrixWorld.elements, k = (left ? 1 : -1) * 0.019 / Math.hypot(m[0], m[1], m[2]);
      return v.set(m[12] + m[0] * k, m[13] + m[1] * k, m[14] + m[2] * k);
    }
    // just inside the cornea, so a camera close to it never cuts into the eye
  };
  Object.assign(Horse.prototype, Hair);

  // src/post.js
  var T11 = THREE;
  var Post = class {
    constructor(r) {
      this.r = r;
      this.scene = new T11.Scene();
      this.cam = new T11.OrthographicCamera(-1, 1, 1, -1, 0, 1);
      this.q = new T11.Mesh(new T11.PlaneGeometry(2, 2));
      this.q.frustumCulled = false;
      this.scene.add(this.q);
      const vs = `varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`, mk = (u, f) => new T11.ShaderMaterial({ uniforms: u, vertexShader: vs, fragmentShader: f, depthTest: false, depthWrite: false, toneMapped: false });
      const o = { type: T11.HalfFloatType, depthBuffer: false, minFilter: T11.LinearFilter, magFilter: T11.LinearFilter };
      this.main = new T11.WebGLRenderTarget(4, 4, { type: T11.HalfFloatType, samples: 4 });
      this.lv = [4, 8, 16, 32].map((d) => ({ d, a: new T11.WebGLRenderTarget(4, 4, o), b: new T11.WebGLRenderTarget(4, 4, o) }));
      this.br = mk({ t: { value: null }, p: { value: new T11.Vector2() }, k: { value: 1 } }, `varying vec2 v;uniform sampler2D t;uniform vec2 p;uniform float k;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(i<2?-1.:1.,(i==0||i==2)?-1.:1.)*p;c+=min(texture2D(t,v+o).rgb,vec3(6.));}c*=.25;float l=max(c.r,max(c.g,c.b));c*=mix(1.,smoothstep(.18,.9,l),k);gl_FragColor=vec4(c,1.);}`);
      this.bl = mk({ t: { value: null }, d: { value: new T11.Vector2() } }, `varying vec2 v;uniform sampler2D t;uniform vec2 d;void main(){vec3 c=texture2D(t,v).rgb*.227;c+=(texture2D(t,v+d*1.385).rgb+texture2D(t,v-d*1.385).rgb)*.316;c+=(texture2D(t,v+d*3.23).rgb+texture2D(t,v-d*3.23).rgb)*.0703;gl_FragColor=vec4(c,1.);}`);
      this.co = mk({ t: { value: null }, b0: { value: null }, b1: { value: null }, b2: { value: null }, b3: { value: null }, uT: { value: 0 }, uB: { value: 0.75 }, uE: { value: 1.25 }, uF: { value: 0 }, uR: { value: new T11.Vector2() } }, `varying vec2 v;uniform sampler2D t,b0,b1,b2,b3;uniform float uT,uB,uE,uF;uniform vec2 uR;
      vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
      void main(){vec3 c=texture2D(t,v).rgb;vec3 b=texture2D(b0,v).rgb*.5+texture2D(b1,v).rgb*.42+texture2D(b2,v).rgb*.36+texture2D(b3,v).rgb*.30;c+=b*uB*.55;
      vec2 q=v-.5;c*=1.-dot(q,q)*.62;c=aces(c*uE);c=pow(c,vec3(1./2.2));c=mix(c,c*c*(3.-2.*c),.18);c+=(h(v*uR+fract(uT)*61.)+h(v*uR*1.1+fract(uT*1.7)*37.)-1.)*.011;gl_FragColor=vec4(c*(1.-uF),1.);}`);
    }
    size(w, h) {
      this.main.setSize(w, h);
      for (const l of this.lv) {
        l.a.setSize(Math.max(2, w / l.d | 0), Math.max(2, h / l.d | 0));
        l.b.setSize(Math.max(2, w / l.d | 0), Math.max(2, h / l.d | 0));
      }
      this.co.uniforms.uR.value.set(w, h);
    }
    pass(m, to) {
      this.q.material = m;
      this.r.setRenderTarget(to);
      this.r.render(this.scene, this.cam);
    }
    render(scene, cam, t) {
      const r = this.r;
      r.setRenderTarget(this.main);
      r.render(scene, cam);
      const sh = r.shadowMap.autoUpdate;
      r.shadowMap.autoUpdate = false;
      let src = this.main;
      this.lv.forEach((l, i) => {
        this.br.uniforms.t.value = src.texture;
        this.br.uniforms.p.value.set(1 / src.width, 1 / src.height);
        this.br.uniforms.k.value = i ? 0 : 1;
        this.pass(this.br, l.a);
        for (let k = 0; k < (i ? 1 : 1); k++) {
          this.bl.uniforms.t.value = l.a.texture;
          this.bl.uniforms.d.value.set(1 / l.a.width, 0);
          this.pass(this.bl, l.b);
          this.bl.uniforms.t.value = l.b.texture;
          this.bl.uniforms.d.value.set(0, 1 / l.a.height);
          this.pass(this.bl, l.a);
        }
        src = l.a;
      });
      const u = this.co.uniforms;
      u.t.value = this.main.texture;
      this.lv.forEach((l, i) => u["b" + i].value = l.a.texture);
      u.uT.value = t;
      this.pass(this.co, null);
      r.shadowMap.autoUpdate = sh;
    }
  };

  // src/herd.js
  var T12 = THREE;
  var SC3 = 1.12;
  var TAU = Math.PI * 2;
  var STRIDE = 3.64;
  var clamp3 = (x, a, b) => Math.min(b, Math.max(a, x));
  var lerp3 = (a, b, t) => a + (b - a) * t;
  var ss3 = (a, b, x) => {
    x = clamp3((x - a) / (b - a), 0, 1);
    return x * x * (3 - 2 * x);
  };
  var rng = (s) => () => (s = s * 16807 % 2147483647) / 2147483647;
  function lod(geo, target) {
    const P = geo.attributes.position, N = geo.attributes.normal, J = geo.attributes.skinIndex, W = geo.attributes.skinWeight, I = geo.index ? geo.index.array : null, n = P.count, weld = /* @__PURE__ */ new Map(), id = new Int32Array(n), rep = [];
    for (let i = 0; i < n; i++) {
      const k2 = Math.round(P.getX(i) * 4e3) + "," + Math.round(P.getY(i) * 4e3) + "," + Math.round(P.getZ(i) * 4e3);
      let g = weld.get(k2);
      if (g === void 0) {
        g = rep.length;
        weld.set(k2, g);
        rep.push(i);
      }
      id[i] = g;
    }
    const m = rep.length, p = new Float64Array(m * 3), nr = new Float64Array(m * 3), Q2 = new Float64Array(m * 10), imp = new Float32Array(m);
    rep.forEach((r, i) => {
      p.set([P.getX(r), P.getY(r), P.getZ(r)], i * 3);
      nr.set([N.getX(r), N.getY(r), N.getZ(r)], i * 3);
      const y = P.getY(r), z = P.getZ(r);
      imp[i] = y < 0.55 ? 7 : y < 0.95 ? 3 : z > 1.02 ? 5 : 1;
    });
    let F = [];
    for (let i = 0, c2 = I ? I.length : n; i < c2; i += 3) {
      const a = id[I ? I[i] : i], b = id[I ? I[i + 1] : i + 1], d = id[I ? I[i + 2] : i + 2];
      if (a !== b && b !== d && a !== d) F.push(a, b, d);
    }
    const cross = (a, b, d, o) => {
      const ux = p[b * 3] - p[a * 3], uy = p[b * 3 + 1] - p[a * 3 + 1], uz = p[b * 3 + 2] - p[a * 3 + 2], vx = p[d * 3] - p[a * 3], vy = p[d * 3 + 1] - p[a * 3 + 1], vz = p[d * 3 + 2] - p[a * 3 + 2];
      o[0] = uy * vz - uz * vy;
      o[1] = uz * vx - ux * vz;
      o[2] = ux * vy - uy * vx;
      return o;
    }, c = [0, 0, 0], e = [0, 0, 0];
    for (let i = 0; i < F.length; i += 3) {
      cross(F[i], F[i + 1], F[i + 2], c);
      const l = Math.hypot(c[0], c[1], c[2]) || 1e-12, x = c[0] / l, y = c[1] / l, z = c[2] / l, a = F[i] * 3, w = -(x * p[a] + y * p[a + 1] + z * p[a + 2]), q = [x * x, x * y, x * z, x * w, y * y, y * z, y * w, z * z, z * w, w * w];
      for (let k2 = 0; k2 < 3; k2++) for (let j = 0; j < 10; j++) Q2[F[i + k2] * 10 + j] += q[j] * l;
    }
    const err = (a, b, x, y, z) => {
      let s = 0;
      for (let k2 = 0; k2 < 2; k2++) {
        const v = (k2 ? b : a) * 10;
        s += Q2[v] * x * x + 2 * Q2[v + 1] * x * y + 2 * Q2[v + 2] * x * z + 2 * Q2[v + 3] * x + Q2[v + 4] * y * y + 2 * Q2[v + 5] * y * z + 2 * Q2[v + 6] * y + Q2[v + 7] * z * z + 2 * Q2[v + 8] * z + Q2[v + 9];
      }
      return s;
    };
    for (let pass = 0; pass < 40 && F.length / 3 > target; pass++) {
      const nf = F.length / 3, st = new Int32Array(m + 1), E = [];
      for (const v of F) st[v + 1]++;
      for (let i = 0; i < m; i++) st[i + 1] += st[i];
      const at = st.slice(), vf = new Int32Array(F.length);
      for (let i = 0; i < F.length; i++) vf[at[F[i]]++] = i / 3 | 0;
      for (let i = 0; i < F.length; i += 3) for (let k2 = 0; k2 < 3; k2++) {
        const a = F[i + k2], b = F[i + (k2 + 1) % 3];
        if (a > b) continue;
        const x = (p[a * 3] + p[b * 3]) / 2, y = (p[a * 3 + 1] + p[b * 3 + 1]) / 2, z = (p[a * 3 + 2] + p[b * 3 + 2]) / 2, l = (p[a * 3] - p[b * 3]) ** 2 + (p[a * 3 + 1] - p[b * 3 + 1]) ** 2 + (p[a * 3 + 2] - p[b * 3 + 2]) ** 2;
        E.push({ a, b, x, y, z, c: (err(a, b, x, y, z) + l * l * 0.02) * Math.max(imp[a], imp[b]) });
      }
      E.sort((u, v) => u.c - v.c);
      const hold = new Uint8Array(m), to = new Int32Array(m).map((_, i) => i);
      let left = Math.min(Math.ceil((nf - target) / 2), Math.ceil(nf * 0.12));
      for (const q of E) {
        if (left <= 0) break;
        const { a, b } = q;
        if (hold[a] || hold[b]) continue;
        let ok = true;
        for (let w = 0; w < 2 && ok; w++) {
          const v = w ? b : a, o = v * 3, sx = p[o], sy = p[o + 1], sz = p[o + 2];
          for (let j = st[v]; j < st[v + 1] && ok; j++) {
            const f = vf[j] * 3, A = F[f], B = F[f + 1], D = F[f + 2];
            if ((A === a || B === a || D === a) && (A === b || B === b || D === b)) continue;
            cross(A, B, D, c);
            p[o] = q.x;
            p[o + 1] = q.y;
            p[o + 2] = q.z;
            cross(A, B, D, e);
            p[o] = sx;
            p[o + 1] = sy;
            p[o + 2] = sz;
            if (c[0] * e[0] + c[1] * e[1] + c[2] * e[2] < 0.35 * Math.hypot(c[0], c[1], c[2]) * Math.hypot(e[0], e[1], e[2])) ok = false;
          }
        }
        if (!ok) continue;
        for (let w = 0; w < 2; w++) {
          const v = w ? b : a;
          for (let j = st[v]; j < st[v + 1]; j++) {
            const f = vf[j] * 3;
            hold[F[f]] = hold[F[f + 1]] = hold[F[f + 2]] = 1;
          }
        }
        p[a * 3] = q.x;
        p[a * 3 + 1] = q.y;
        p[a * 3 + 2] = q.z;
        for (let j = 0; j < 3; j++) nr[a * 3 + j] += nr[b * 3 + j];
        for (let j = 0; j < 10; j++) Q2[a * 10 + j] += Q2[b * 10 + j];
        to[b] = a;
        left--;
      }
      const G = [];
      for (let i = 0; i < F.length; i += 3) {
        const a = to[F[i]], b = to[F[i + 1]], d = to[F[i + 2]];
        if (a !== b && b !== d && a !== d) G.push(a, b, d);
      }
      if (G.length === F.length) break;
      F = G;
    }
    const map = /* @__PURE__ */ new Map(), ix = F.map((v) => {
      let g = map.get(v);
      if (g === void 0) {
        g = map.size;
        map.set(v, g);
      }
      return g;
    }), k = map.size, op = new Float32Array(k * 3), on = new Float32Array(k * 3), sj = new Float32Array(k * 4), sw = new Float32Array(k * 4);
    for (const [v, g] of map) {
      const l = Math.hypot(nr[v * 3], nr[v * 3 + 1], nr[v * 3 + 2]) || 1, r = rep[v];
      for (let j = 0; j < 3; j++) {
        op[g * 3 + j] = p[v * 3 + j];
        on[g * 3 + j] = nr[v * 3 + j] / l;
      }
      let s = 0;
      for (let j = 0; j < 4; j++) s += W.getComponent(r, j);
      for (let j = 0; j < 4; j++) {
        sj[g * 4 + j] = J.getComponent(r, j);
        sw[g * 4 + j] = W.getComponent(r, j) / (s || 1);
      }
    }
    return { p: op, n: on, sj, sw, ix, m: k };
  }
  var VAR = [[0.1, -0.04], [0.3, -0.16], [-0.12, 0.16], [0.02, 0.1]];
  function bake(H2, clip) {
    const c = H2.clips[clip], F = c.n - 1, nb = H2.bones.length, w = nb * 3, D = new Float32Array(w * F * VAR.length * 4), M = H2.bones.map(() => new T12.Matrix4()), q = new T12.Quaternion(), one = new T12.Vector3(1, 1, 1), L2 = new T12.Matrix4(), S2 = new T12.Matrix4(), p = new T12.Vector3(), rx = new T12.Quaternion(), X = new T12.Vector3(1, 0, 0), wq = H2.bones.map(() => new T12.Quaternion()), inv = new T12.Quaternion();
    const hoof = ["front_leg_leaf_l", "front_leg_leaf_r", "back_leg_leaf_l", "back_leg_leaf_r"].map((k) => H2.B[k]), feet = new Float32Array(F * 4 * 3), tail = new Float32Array(F * 3), a5 = H2.B.spine_5, a6 = H2.B.spine_6, hd = H2.B.head, hp = H2.B.hips;
    VAR.forEach(([neck, head], v) => {
      for (let f = 0; f < F; f++) for (let i = 0; i < nb; i++) {
        const o = (f * nb + i) * 4;
        q.set(c.Q[o], c.Q[o + 1], c.Q[o + 2], c.Q[o + 3]).normalize();
        const pa = H2.par[i];
        const an = i === a5 ? neck * 0.6 : i === a6 ? neck * 0.4 : i === hd ? head : 0;
        if (an) {
          const g = wq[pa];
          rx.setFromAxisAngle(X, an);
          inv.copy(g).invert();
          q.premultiply(inv.multiply(rx).multiply(g));
        }
        if (i === hp) p.fromArray(c.pos, f * 3);
        else p.copy(H2.bones[i].position);
        L2.compose(p, q, one);
        if (pa >= 0) {
          M[i].multiplyMatrices(M[pa], L2);
          wq[i].multiplyQuaternions(wq[pa], q);
        } else {
          M[i].copy(L2);
          wq[i].copy(q);
        }
        const e = S2.multiplyMatrices(M[i], H2.ibm[i]).elements, k = ((v * F + f) * w + i * 3) * 4;
        for (let r = 0; r < 3; r++) {
          D[k + r * 4] = e[r];
          D[k + r * 4 + 1] = e[4 + r];
          D[k + r * 4 + 2] = e[8 + r];
          D[k + r * 4 + 3] = e[12 + r];
        }
        if (v === 0) {
          const h = hoof.indexOf(i), m = M[i].elements;
          if (h >= 0) feet.set([m[12], m[13], m[14]], (f * 4 + h) * 3);
          if (i === H2.B.tail_3) tail.set([m[12], m[13], m[14]], f * 3);
        }
      }
    });
    const t = new T12.DataTexture(D, w, F * VAR.length, T12.RGBAFormat, T12.FloatType);
    t.minFilter = t.magFilter = T12.NearestFilter;
    t.needsUpdate = true;
    return { t, F, feet, tail };
  }
  var INST = `attribute vec4 iP,iQ,iR;uniform sampler2D uBT;uniform float uF,uSC;
 mat4 fr(int x,int y){return transpose(mat4(texelFetch(uBT,ivec2(x,y),0),texelFetch(uBT,ivec2(x+1,y),0),texelFetch(uBT,ivec2(x+2,y),0),vec4(0.,0.,0.,1.)));}
 mat4 skin(vec4 j,vec4 w,float ph,float v){float f=fract(ph)*uF;int a=int(f),n=int(uF),b=(a+1)%n,o=int(v+.5)*n;float k=fract(f);mat4 m=mat4(0.);for(int i=0;i<4;i++){if(w[i]<.004)continue;int x=int(j[i]+.5)*3;m+=(fr(x,o+a)*(1.-k)+fr(x,o+b)*k)*w[i];}return m;}
 mat3 turn(){float a=iP.w,b=iQ.w,c=iR.w,sa=sin(a),ca=cos(a),sb=sin(b),cb=cos(b),sc=sin(c),cc=cos(c);return mat3(ca,0.,-sa,0.,1.,0.,sa,0.,ca)*mat3(1.,0.,0.,0.,cb,sb,0.,-sb,cb)*mat3(cc,sc,0.,-sc,cc,0.,0.,0.,1.);}
 vec3 place(vec3 p){return turn()*(p*uSC*iQ.y)+iP.xyz;}
 float near(){return smoothstep(1.6,4.4,distance(cameraPosition,iP.xyz+vec3(0.,1.2,0.)));}`;
  var ERODE = `float erode(vec3 p,float f){return f*1.35-(vn3(p*4.2)*.62+vn3(p*13.)*.38+(.5-p.z*.28)*.14);}`;
  var Herd = class {
    constructor(scene, horse, quality = 1) {
      const t0 = performance.now(), q = this.q = clamp3(quality, 0.3, 1), N = this.max = 16, B = bake(horse, "run"), G = lod(horse.mesh.geometry, 4250 * Math.sqrt(q) | 0);
      this.B = B;
      this.rnd = rng(4711);
      const dyn = (n) => {
        const a = new T12.InstancedBufferAttribute(new Float32Array(N * n), n);
        a.setUsage(T12.DynamicDrawUsage);
        return a;
      };
      this.iP = dyn(4);
      this.iQ = dyn(4);
      this.iR = dyn(4);
      this.u = { uA: { value: 0 }, uT: { value: 0 }, uBT: { value: B.t }, uF: { value: B.F }, uSC: { value: SC3 }, uMoonDir: U.uMoonDir, uPx: U.uPx, uCarry: { value: new T12.Vector3() } };
      this.uA = this.u.uA;
      const inst2 = (g2) => {
        g2.setAttribute("iP", this.iP);
        g2.setAttribute("iQ", this.iQ);
        g2.setAttribute("iR", this.iR);
        g2.instanceCount = 0;
        return g2;
      };
      const g = inst2(new T12.InstancedBufferGeometry());
      g.setAttribute("position", new T12.BufferAttribute(G.p, 3));
      g.setAttribute("normal", new T12.BufferAttribute(G.n, 3));
      g.setAttribute("sj", new T12.BufferAttribute(G.sj, 4));
      g.setAttribute("sw", new T12.BufferAttribute(G.sw, 4));
      g.setIndex(G.ix);
      this.gBody = g;
      const vs = `${INST}attribute vec4 sj,sw;varying vec3 vN,vW,vR;varying vec4 vI;void main(){mat4 m=skin(sj,sw,iQ.x,iR.y);vec3 p=(m*vec4(position,1.)).xyz;vN=turn()*(mat3(m)*normal);vW=place(p);vR=position;vI=vec4(iQ.z,iR.x,iR.z,near());gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}`;
      this.depth = new T12.Mesh(g, new T12.ShaderMaterial({ uniforms: this.u, colorWrite: false, side: T12.DoubleSide, vertexShader: vs, fragmentShader: `varying vec3 vN,vW,vR;varying vec4 vI;uniform float uA;${NOISE}${ERODE}void main(){float f=vI.x*uA;float s=min(f*2.5,vI.w*1.6);if(erode(vR+vI.y*9.,f)<0.||vI.w<.02||s<1.&&h21(gl_FragCoord.xy)>s)discard;gl_FragColor=vec4(0.);}` }));
      this.body = new T12.Mesh(g, new T12.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, side: T12.DoubleSide, blending: T12.CustomBlending, blendSrc: T12.OneFactor, blendDst: T12.OneMinusSrcAlphaFactor, vertexShader: vs, fragmentShader: `varying vec3 vN,vW,vR;varying vec4 vI;uniform float uA,uT;uniform vec3 uMoonDir;${NOISE}${ERODE}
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
      this.hairG = inst2(this.hair(G, horse));
      this.hairM = new T12.Mesh(this.hairG, new T12.ShaderMaterial({
        uniforms: this.u,
        transparent: true,
        depthWrite: false,
        side: T12.DoubleSide,
        blending: T12.AdditiveBlending,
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
        if(vH.w>2.5){float s=vn(vec2(t*9.+uT*.6,vH.z*50.+u*3.)),g=vn(vec2(t*120.,vH.z*90.+u*9.));float b=exp(-u*u*4.)*pow(1.-t,1.8)*smoothstep(0.,.06,t)*(s*s*.36+pow(g,6.)*1.5)*smoothstep(.1,.8,f)*smoothstep(1.,.8,abs(u));gl_FragColor=vec4(tint*b,1.);return;}float a=k*(1.-u*u)*smoothstep(0.,.10,t)*pow(1.-t,.85)*smoothstep(.05,.7,f);vec3 c=mix(tint,vec3(.92,.96,1.),.35*st);c*=a*(.55+.45*pow(.5+.5*sin(t*5.-uT*4.+vH.z*20.),3.));gl_FragColor=vec4(c*.66,1.);}`
      }));
      const ND = this.nd = 5200 * q | 0;
      this.dA = new Float32Array(ND * 4);
      this.dB = new Float32Array(ND * 4);
      for (let i = 0; i < ND; i++) this.dA[i * 4 + 3] = -99;
      const dg = new T12.BufferGeometry();
      this.atA = new T12.BufferAttribute(this.dA, 4);
      this.atB = new T12.BufferAttribute(this.dB, 4);
      this.atA.setUsage(T12.DynamicDrawUsage);
      this.atB.setUsage(T12.DynamicDrawUsage);
      dg.setAttribute("position", new T12.BufferAttribute(new Float32Array(ND * 3), 3));
      dg.setAttribute("a", this.atA);
      dg.setAttribute("b", this.atB);
      this.di = 0;
      this.dust = new T12.Points(dg, new T12.ShaderMaterial({
        uniforms: this.u,
        transparent: true,
        depthWrite: false,
        blending: T12.AdditiveBlending,
        vertexShader: `attribute vec4 a,b;uniform float uT,uA,uPx;uniform vec3 uCarry;varying vec4 vC;void main(){float s=fract(b.w),big=step(.84,s),life=mix(1.2,3.6,pow(fract(s*7.3),1.5))+big*.6,g=(uT-a.w)/life;if(g<0.||g>1.){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=0.;return;}float t=uT-a.w;
        vec3 p=a.xyz+b.xyz*(1.-exp(-t*2.2))/2.2+vec3(sin(t*1.7+s*60.)*.10,.10*t-.02*t*t,cos(t*1.3+s*40.)*.10)*min(t,1.6)+uCarry*t;vec4 mv=viewMatrix*vec4(p,1.);float D=-mv.z;float k=smoothstep(0.,.06,g)*pow(1.-g,1.4)*smoothstep(.5,2.,D);
        vC=vec4(mix(vec3(.55,.76,1.),vec3(1.,.86,.62),step(.80,fract(s*13.7))*(1.-big))*k*uA*floor(b.w)/100.*mix((2.4+5.*step(.90,fract(s*19.)))*(.55+.45*sin(t*(5.+6.*fract(s*3.))+s*50.)),.020,big),big);gl_Position=projectionMatrix*mv;gl_PointSize=uPx*clamp(mix(30.+34.*pow(fract(s*31.),3.),1500.,big)/max(D,.5),1.9,mix(26.,420.,big));}`,
        fragmentShader: `varying vec4 vC;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vC.rgb*mix(exp(-d*d*5.)*.55+exp(-d*d*30.)*1.5,exp(-d*d*3.2),vC.a)*smoothstep(1.,.65,d),1.);}`
      }));
      [this.depth, this.body, this.hairM, this.dust].forEach((o, i) => {
        o.frustumCulled = false;
        o.visible = false;
        o.renderOrder = 3 + i * 0.1;
        scene.add(o);
      });
      this.h = Array.from({ length: N }, () => ({ s: 0, lane: 0, side: 1, v: 1, ph: 0, sc: 1, seed: 0, live: false, acc: 0, yaw: 0, bank: 0, x: 0, y: 0, z: 0, pitch: 0, fade: 0, k: 0 }));
      this.on = this.open = false;
      this.o = { origin: null, heading: 0, count: 14, speed: 7, spacing: 2.6, back: 22, ahead: 46, lift: 0.12, inner: 1.75, outer: 7, carry: 0, loop: true, camera: null, height: () => 0 };
      this._o = new T12.Vector3();
      this.speed = 7.5;
      this.carry = 0;
      this.ms = performance.now() - t0 | 0;
      this.tris = { body: G.ix.length / 3, hair: this.hairG.index.count / 3 };
      this.tris.total = N * (this.tris.body * 2 + this.tris.hair);
    }
    get visible() {
      return this.on;
    }
    hair(G, H2) {
      const P = G.p, m = G.m, R6 = rng(99), S2 = [];
      const near = (x, y, z) => {
        let b = 0, bd = 9;
        for (let i = 0; i < m; i++) {
          const d2 = (P[i * 3] - x) ** 2 + (P[i * 3 + 1] - y) ** 2 + (P[i * 3 + 2] - z) ** 2;
          if (d2 < bd) {
            bd = d2;
            b = i;
          }
        }
        return b;
      };
      const crest = (z) => {
        let b = 0, by = -9;
        for (let i = 0; i < m; i++) if (Math.abs(P[i * 3]) < 0.07 && Math.abs(P[i * 3 + 2] - z) < 0.05 && P[i * 3 + 1] > by) {
          by = P[i * 3 + 1];
          b = i;
        }
        return [b, by];
      };
      const q = Math.sqrt(this.q), NM = 40 * q | 0, NT = 26 * q | 0;
      for (let i = 0; i < NM; i++) {
        const u = i / (NM - 1), z = lerp3(1.22, 0.42, u), [v, y] = crest(z);
        S2.push({ r: [(R6() - 0.5) * 0.03, y - 0.015, z], v, d: [(R6() - 0.5) * 1.1, 1, 0.1], L: (0.46 + 0.22 * Math.sin(u * 3.1)) * (0.8 + 0.4 * R6()), k: 0, n: 7 });
      }
      for (let i = 0; i < 5; i++) S2.push({ r: [(i - 2) * 0.02, 1.955, 1.27], v: near(0, 1.96, 1.28), d: [(i - 2) * 0.35, 0.45, 0.35], L: 0.28 + 0.08 * R6(), k: 1, n: 6 });
      const tb = [H2.B.tail_1, H2.B.tail_2];
      const tp = tb.map((b) => new T12.Vector3().setFromMatrixPosition(new T12.Matrix4().copy(H2.ibm[b]).invert()));
      for (let i = 0; i < NT; i++) {
        const u = i / NT, a = R6() * TAU, r = 0.035;
        S2.push({ r: [Math.cos(a) * r, lerp3(tp[0].y, tp[1].y, u * 0.8) + Math.sin(a) * r, lerp3(tp[0].z, tp[1].z, u * 0.8)], b: [tb[0], tb[1], u * 0.8], d: [Math.cos(a) * 0.8, Math.sin(a) * 0.6 + 0.35, -0.3], L: 1.05 + 0.35 * R6(), k: 2, n: 10 });
      }
      for (const b of ["front_leg_foot_l", "front_leg_foot_r", "back_leg_foot_l", "back_leg_foot_r"]) {
        const v = new T12.Vector3().setFromMatrixPosition(new T12.Matrix4().copy(H2.ibm[H2.B[b]]).invert());
        S2.push({ r: [v.x, 0.05, v.z], b: [H2.B[b], H2.B[b], 0], d: [(R6() - 0.5) * 0.3, 0, 0], L: 0.95, k: 3, n: 20 });
      }
      const pos = [], sj = [], sw = [], h = [], d = [], ix = [];
      let o = 0;
      for (const s of S2) {
        const J = s.b ? [s.b[0], s.b[1], 0, 0] : [...G.sj.slice(s.v * 4, s.v * 4 + 4)], W = s.b ? [1 - s.b[2], s.b[2], 0, 0] : [...G.sw.slice(s.v * 4, s.v * 4 + 4)], e = R6();
        for (let i = 0; i <= s.n; i++) for (let k = 0; k < 2; k++) {
          pos.push(...s.r);
          sj.push(...J);
          sw.push(...W);
          d.push(...s.d);
          h.push(i / s.n, s.L, e, s.k);
          if (i < s.n && !k) {
            const a = o + i * 2;
            ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
          }
        }
        o += (s.n + 1) * 2;
      }
      const g = new T12.InstancedBufferGeometry(), A = (n, a, c) => g.setAttribute(n, new T12.Float32BufferAttribute(a, c));
      A("position", pos, 3);
      A("sj", sj, 4);
      A("sw", sw, 4);
      A("h", h, 4);
      A("d", d, 3);
      g.setIndex(ix);
      return g;
    }
    // opts: origin (Vector3, read live; default the horse), heading, count, speed, spacing, height(x,z), back, ahead, inner, outer, lift, carry, loop, camera
    start(opts = {}) {
      const o = Object.assign(this.o, { origin: null, camera: null }, opts), n = o.count = clamp3(Math.round(o.count * (this.q < 0.75 ? 0.72 : 1)), 1, this.max), R6 = this.rnd;
      this.speed = o.speed;
      this.carry = o.carry;
      let s = -o.back;
      for (let i = 0; i < this.max; i++) {
        const h = this.h[i];
        h.live = i < n;
        h.side = i % 2 ? 1 : -1;
        const u = ((i >> 1) * 0.618 + R6() * 0.12) % 1;
        h.lane = lerp3(o.inner * 0.72, o.outer, Math.pow(u, 1.15));
        h.s = s;
        s -= o.spacing * (0.55 + 0.9 * R6());
        h.v = 0.93 + 0.14 * R6();
        h.ph = R6();
        h.sc = 0.88 + 0.2 * R6();
        h.seed = R6();
        h.k = R6();
        h.acc = 0;
        h.fade = 0;
        h.bank = 0;
        this.iR.setXYZW(i, h.seed, i * 7 % VAR.length, h.k, 0);
      }
      this.len = Math.max(o.back + o.ahead, -s - o.back + 4);
      this.gBody.instanceCount = this.hairG.instanceCount = n;
      this.on = this.open = true;
      this.seen = false;
      this.lead = false;
    }
    stop(now) {
      this.open = false;
      if (now) this.hide();
    }
    // no new horses; the ones on the field run on and thin out
    reset() {
      this.uA.value = 0;
      this.hide();
      for (const h of this.h) h.live = false;
      this.gBody.instanceCount = this.hairG.instanceCount = 0;
    }
    // straight back to nothing
    hide() {
      this.on = this.open = false;
      this.depth.visible = this.body.visible = this.hairM.visible = this.dust.visible = false;
      this.dA.fill(-99);
    }
    emit(t, x, y, z, vx, vy, vz, w, r) {
      const i = this.di;
      this.di = (i + 1) % this.nd;
      const A = this.dA, B = this.dB, k = i * 4;
      A[k] = x;
      A[k + 1] = y;
      A[k + 2] = z;
      A[k + 3] = t;
      B[k] = vx;
      B[k + 1] = vy;
      B[k + 2] = vz;
      B[k + 3] = Math.floor(w * 100) + Math.min(0.999, r);
    }
    update(dt, t, horse) {
      if (!this.on) return;
      const o = this.o, O = o.origin || horse.p, sh = Math.sin(o.heading), ch = Math.cos(o.heading), n = o.count, F = this.B.F, ft = this.B.feet, tl = this.B.tail, R6 = this.rnd, v = this.speed, gv = Math.max(v + this.carry, 1), C2 = o.camera ? o.camera.position : null;
      this.u.uT.value = t;
      this.u.uCarry.value.set(-sh * this.carry, 0, -ch * this.carry);
      let cs = 0, cl = 0;
      if (C2) {
        cs = (C2.x - O.x) * sh + (C2.z - O.z) * ch;
        cl = (C2.x - O.x) * ch - (C2.z - O.z) * sh;
      }
      let live = 0, best = 0;
      for (let i = 0; i < n; i++) {
        const h = this.h[i];
        if (!h.live) {
          this.iQ.setXYZW(i, 0, 1, 0, 0);
          continue;
        }
        h.s += v * h.v * dt;
        if (h.s > o.ahead) {
          if (this.open && o.loop) {
            h.s -= this.len;
            h.k = R6();
            this.iR.array[i * 4 + 2] = h.k;
          } else {
            h.live = false;
            this.iQ.setXYZW(i, 0, 1, 0, 0);
            continue;
          }
        }
        if (!this.open && h.s < -o.back) {
          h.live = false;
          this.iQ.setXYZW(i, 0, 1, 0, 0);
          continue;
        }
        live++;
        let l = h.side * h.lane + 0.4 * Math.sin(h.s * 0.11 + h.seed * 30);
        const b = o.inner * Math.exp(-((h.s / 5.5) ** 2));
        l = h.side * Math.sqrt(Math.max(l * h.side, 0) ** 2 * (1 - 0) + b * b);
        if (C2) {
          const e = (h.s - cs) / 3.2, w = 2.7 * Math.exp(-e * e), dl = l - cl, sg = dl < 0 ? -1 : 1;
          if (Math.abs(dl) < w) l = cl + sg * Math.sqrt(dl * dl * 0.4 + w * w * 0.6);
        }
        const x = O.x + sh * h.s + ch * l, z = O.z + ch * h.s - sh * l;
        let yaw = o.heading;
        if (h.fade > 0 && dt > 0) {
          const dl = (l - h.l) / Math.max(v * h.v * dt, 1e-4);
          yaw += clamp3(Math.atan(dl), -0.45, 0.45);
        }
        const dy = yaw - h.yaw;
        h.l = l;
        if (h.fade > 0) {
          h.bank += (clamp3(-dy / Math.max(dt, 1e-3) * 0.1, -0.16, 0.16) - h.bank) * Math.min(1, dt * 4);
          h.yaw += dy * Math.min(1, dt * 7);
        } else h.yaw = o.heading;
        h.x = x;
        h.z = z;
        const sy = Math.sin(h.yaw), cy = Math.cos(h.yaw), y0 = o.height(x, z), gf = o.height(x + sy * 0.6, z + cy * 0.6), gb = o.height(x - sy * 0.6, z - cy * 0.6);
        h.y = Math.max(y0, (gf + gb) / 2) + o.lift;
        h.pitch += (-Math.atan2(gf - gb, 1.2) * 0.8 - h.pitch) * Math.min(1, dt * 6);
        h.ph = (h.ph + dt * gv * h.v / (STRIDE * SC3 * h.sc) * 0.86) % 1;
        h.fade = Math.max(1e-4, ss3(-o.back, -o.back + 10, h.s) * ss3(o.ahead, o.ahead - 22, h.s));
        best = Math.max(best, h.fade);
        this.iP.setXYZW(i, x, h.y, z, h.yaw);
        this.iQ.setXYZW(i, h.ph, h.sc, h.fade, h.pitch);
        this.iR.array[i * 4 + 3] = h.bank;
        if (h.fade > 0.12 && this.uA.value > 0.05) {
          h.acc += dt * 150 * this.q;
          while (h.acc > 1) {
            h.acc--;
            const f = h.ph * F | 0, r = R6(), sc = SC3 * h.sc;
            let px, py, pz, up = 0.5;
            if (r < 0.16) {
              px = tl[f * 3];
              py = tl[f * 3 + 1];
              pz = tl[f * 3 + 2] - 0.5;
              up = 0.15;
            } else {
              const k = (f * 4 + (R6() * 4 | 0)) * 3;
              px = ft[k];
              py = ft[k + 1];
              pz = ft[k + 2];
              if (py > 0.3) {
                const j = f * 12;
                let m = j;
                for (let e = j; e < j + 12; e += 3) if (ft[e + 1] < ft[m + 1]) m = e;
                px = ft[m];
                py = ft[m + 1];
                pz = ft[m + 2];
              }
            }
            px = px * sc + (R6() - 0.5) * 0.12;
            pz = pz * sc + (R6() - 0.5) * 0.12;
            const b2 = v * h.v * (0.1 + 0.22 * R6());
            this.emit(t - R6() * dt, x + cy * px + sy * pz, h.y + py * sc + 0.02, z - sy * px + cy * pz, sy * b2 + (R6() - 0.5) * 0.7, up * (0.2 + R6() * 1.6), cy * b2 + (R6() - 0.5) * 0.7, h.fade, R6());
          }
        }
      }
      this.iP.needsUpdate = this.iQ.needsUpdate = this.iR.needsUpdate = this.atA.needsUpdate = this.atB.needsUpdate = true;
      const vis = this.uA.value > 2e-3 && (best > 2e-3 || this.seen);
      if (best > 2e-3) this.seen = true;
      this.depth.visible = this.body.visible = this.hairM.visible = this.dust.visible = vis;
      if (!live) {
        this.tail = (this.tail || 0) + dt;
        if (this.tail > 3) {
          this.tail = 0;
          this.hide();
        }
      } else this.tail = 0;
    }
  };

  // src/wings.js
  var T13 = THREE;
  var TAU2 = Math.PI * 2;
  var SPAWN = 520;
  var clamp4 = (x, a, b) => Math.min(b, Math.max(a, x));
  var lerp4 = (a, b, t) => a + (b - a) * t;
  var ss4 = (a, b, x) => {
    x = clamp4((x - a) / (b - a), 0, 1);
    return x * x * (3 - 2 * x);
  };
  var rng2 = (s) => () => (s = s * 16807 % 2147483647) / 2147483647;
  var D2 = Math.PI / 180;
  var LH = 0.5;
  var LU = 0.72;
  var LM = 0.44;
  var EL = 0.42;
  function plumage(q) {
    const R6 = rng2(31), F = [], add = (o) => F.push(o), n = (k) => Math.max(3, Math.round(k * lerp4(0.62, 1, (q - 0.5) * 2)));
    const jit = (a) => (R6() - 0.5) * a;
    const fan = (t) => t >= 1 ? lerp4(69, 9, Math.pow(t - 1, 1.12)) : lerp4(98, 70, Math.pow(clamp4(t, 0, 1), 1.3)), foldA = (t) => t >= 1 ? lerp4(101, 97, t - 1) : lerp4(73, 100, Math.pow(clamp4(t, 0, 1), 0.8));
    const span = (t) => t >= 1 ? lerp4(1, 1.52, Math.pow(Math.sin(Math.min((t - 1) * 1.22, 1) * Math.PI / 2), 1.2)) * (t > 1.82 ? lerp4(1, 0.9, (t - 1.82) / 0.18) : 1) : lerp4(0.7, 0.99, Math.pow(clamp4(t, 0, 1), 1.4));
    const row = (N, t0, t1, r, c, l, w, lay, kind, o = {}) => {
      for (let i = 0; i < N; i++) {
        const t = lerp4(t0, t1, (i + 0.5 + jit(0.5)) / N), s = span(t);
        add({ k: kind, t, bo: fan(t) + jit(9) + (o.tw || 0), bf: foldA(t) + jit(8), L: s * l * (1 + jit(0.22)), W: w * (1 + jit(0.25)), cv: 0.06 + jit(0.1), dr: o.dr ?? 0.06, r: r + jit(0.08), c: c * s + jit(0.02), lay: lay + jit(4e-3), pt: 0, gold: o.gold ? o.gold(t) : 0, br: o.br ?? 1, as: 0.5 });
      }
    };
    row(n(20), 0.05, 1.75, 0.35, 0.02, 0.26, 0.06, -0.03, 2);
    row(n(24), 0.02, 1.92, 0.9, 0.05, 0.46, 0.062, -0.016, 2);
    const NS = n(20), NP = n(12);
    for (let i = NP - 1; i >= 0; i--) {
      const f = (i + 0.5) / NP, t = 1 + f, s = span(t);
      add({ k: 1, t, bo: fan(t) + jit(1.6), bf: foldA(t) + jit(1), L: s * (1 + jit(0.035)), W: lerp4(0.1, 0.064, ss4(0, 0.5, f)), cv: lerp4(0.1, 0.2, f) + jit(0.02), dr: lerp4(0.12, -0.06, f), r: 1, c: 0, lay: -f * 0.012, pt: lerp4(0.05, 1, ss4(0.1, 0.8, f)), gold: 0, br: lerp4(0.8, 1.22, Math.pow(f, 1.6)), as: lerp4(0.42, 0.25, f) });
    }
    for (let i = NS - 1; i >= 0; i--) {
      const t = lerp4(0.06, 0.985, (i + 0.5) / NS), s = span(t);
      add({ k: 0, t, bo: fan(t) + jit(2.5), bf: foldA(t) + jit(1.5), L: s * (1 + jit(0.06)), W: 0.084, cv: 0.1 + jit(0.02), dr: 0.16, r: 1, c: 0, lay: 2e-3 + (NS - i) * 6e-4, pt: 0, gold: ss4(0.35, 0, t) * 0.7, br: 0.78, as: 0.42 });
    }
    const G = (k) => (t) => ss4(0.75, -0.05, t) * k;
    row(n(42), 0.02, 1.96, 0.95, 0.02, 0.54, 0.05, 0.022, 2, { gold: G(0.6), br: 0.86 });
    row(n(44), -0.02, 1.96, 0.72, 0.015, 0.38, 0.043, 0.034, 2, { gold: G(0.75), br: 0.95 });
    row(n(46), -0.06, 1.94, 0.46, 0.01, 0.27, 0.036, 0.044, 3, { gold: G(0.9), br: 1.08 });
    row(n(48), -0.08, 1.97, 0.22, 0, 0.2, 0.031, 0.05, 3, { gold: G(1), br: 1.22 });
    row(n(50), -0.08, 1.98, 0.02, -0.02, 0.15, 0.027, 0.05, 3, { gold: G(1), br: 1.42, tw: -8 });
    for (let i = 0; i < 4; i++) add({ k: 1, t: 1.06 + i * 0.045, bo: 22 - i * 6, bf: 88, L: 0.34 - i * 0.035, W: 0.03, cv: 0.1, dr: 0.02, r: 0, c: -0.02 - i * 0.012, lay: 0.056 + i * 4e-3, pt: 0.6, gold: 0, br: 1.25, as: 0.35 });
    for (let j = 0; j < 4; j++) for (let i = 0, N = n(9); i < N; i++) {
      const u = (i + 0.5) / N;
      add({ k: 2, t: lerp4(-0.2, 0.36, u) + jit(0.03), bo: lerp4(112, 88, u) + jit(8), bf: lerp4(70, 76, u) + jit(6), L: lerp4(0.58, 0.28, j / 3) * (1 + jit(0.2)), W: 0.048 - j * 5e-3, cv: 0.04, dr: 0.1, r: lerp4(0.9, 0.1, j / 3), c: -0.02, lay: 0.058 + j * 7e-3, pt: 0, gold: 1 - u * 0.5, br: 1.05, as: 0.5 });
    }
    return F;
  }
  var Wings = class {
    constructor(scene, horse, quality = 1) {
      const q = this.q = clamp4(quality, 0.5, 1), F = this.F = plumage(q), N = this.n = F.length, D = new Float32Array(N * 16), R6 = this.rnd = rng2(77);
      F.forEach((f, i) => {
        f.sd = R6();
        D.set([f.k, f.t, f.bo * D2, f.bf * D2, f.L, f.W, f.cv, f.dr, f.r, f.c, f.lay, f.sd, f.pt, f.gold, f.br, f.as], i * 16);
      });
      this.fl = F.filter((f) => f.k < 2 && f.t > 0.5 && f.L > 0.5);
      const tx = new T13.DataTexture(D, 4, N, T13.RGBAFormat, T13.FloatType);
      tx.minFilter = tx.magFilter = T13.NearestFilter;
      tx.needsUpdate = true;
      const A = [-1, -0.5, 0, 0.5, 1], S2 = q < 0.75 ? 6 : 8, v = [], ix = [];
      for (let j = 0; j <= S2; j++) for (const u of A) v.push(u, Math.pow(j / S2, 0.9), 0);
      for (let j = 0; j < S2; j++) for (let i = 0; i < 4; i++) {
        const a = j * 5 + i;
        ix.push(a, a + 1, a + 5, a + 1, a + 6, a + 5);
      }
      const g = new T13.InstancedBufferGeometry();
      g.setAttribute("position", new T13.Float32BufferAttribute(v, 3));
      g.setIndex(ix);
      g.instanceCount = N;
      this.tris = N * ix.length / 3 * 2;
      this.uA = { value: 0 };
      this.uP = { value: 0 };
      this.uGlow = { value: 1 };
      this.phase = 0;
      this.rate = 0.62;
      this.flap = 0;
      this.raise = 0;
      this.roll = 0;
      const sh = { uT: U.uT, uP: this.uP, uGlow: this.uGlow, uMoonDir: U.uMoonDir, uD: { value: tx }, uN: { value: N } };
      const mk = (s) => ({ s, J: [0, 1, 2, 3].map(() => new T13.Vector3()), P: new Float32Array(4), u: { ...sh, uS: { value: s }, uM: { value: new T13.Matrix4() }, uJ: { value: null }, uPs: { value: null }, uFan: { value: 0 }, uFlex: { value: 0 }, uRev: { value: 0 } } });
      this.w = [mk(1), mk(-1)];
      for (const w of this.w) {
        w.u.uJ.value = w.J;
        w.u.uPs.value = w.P;
        w.mesh = new T13.Mesh(g, new T13.ShaderMaterial({ uniforms: w.u, transparent: true, depthWrite: false, side: T13.DoubleSide, blending: T13.CustomBlending, blendSrc: T13.OneFactor, blendDst: T13.OneMinusSrcAlphaFactor, vertexShader: VS, fragmentShader: FS }));
        w.mesh.frustumCulled = false;
        w.mesh.visible = false;
        w.mesh.renderOrder = 6;
        scene.add(w.mesh);
      }
      this.at = new T13.Vector3(0.17, 1.47, 0.43);
      this.bone = horse.B.spine_4;
      this._m = new T13.Matrix4();
      this._v = new T13.Vector3();
      this._c = new T13.Vector3();
      this._n = new T13.Vector3();
      this.H = horse;
      const M = this.nd = SPAWN * q | 0;
      this.dA = new Float32Array(M * 4).fill(-99);
      this.dB = new Float32Array(M * 4);
      const dg = new T13.BufferGeometry();
      dg.setAttribute("position", new T13.BufferAttribute(new Float32Array(M * 3), 3));
      this.atA = new T13.BufferAttribute(this.dA, 4);
      this.atB = new T13.BufferAttribute(this.dB, 4);
      this.atA.setUsage(T13.DynamicDrawUsage);
      this.atB.setUsage(T13.DynamicDrawUsage);
      dg.setAttribute("a", this.atA);
      dg.setAttribute("b", this.atB);
      this.di = 0;
      this.acc = 0;
      this.shed = 1;
      this.du = { uT: U.uT, uPx: U.uPx, uP: this.uP };
      this.dust = new T13.Points(dg, new T13.ShaderMaterial({ uniforms: this.du, transparent: true, depthWrite: false, blending: T13.AdditiveBlending, vertexShader: `attribute vec4 a,b;uniform float uT,uPx;varying vec3 vC;void main(){float s=b.w,t=uT-a.w,g=t/mix(1.4,3.6,s);if(g<0.||g>1.){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=0.;return;}vec3 p=a.xyz+b.xyz*(1.-exp(-t*1.6))/1.6+vec3(sin(t*1.3+s*50.),-.35*t,cos(t*1.1+s*80.))*.14*t;vec4 mv=viewMatrix*vec4(p,1.);float D=-mv.z;vC=mix(vec3(.62,.80,1.),vec3(1.,.88,.66),step(.82,fract(s*11.3)))*smoothstep(0.,.08,g)*pow(1.-g,1.5)*(1.2+3.*step(.88,fract(s*23.)))*(.6+.4*sin(t*7.+s*70.));gl_Position=projectionMatrix*mv;gl_PointSize=uPx*clamp((26.+30.*fract(s*31.))/max(D,.5),1.9,24.);}`, fragmentShader: `varying vec3 vC;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vC*(exp(-d*d*5.)*.5+exp(-d*d*30.)*1.4)*smoothstep(1.,.7,d),1.);}` }));
      this.dust.frustumCulled = false;
      this.dust.visible = false;
      this.dust.renderOrder = 7;
      scene.add(this.dust);
    }
    get visible() {
      return this.w[0].mesh.visible;
    }
    // joints and surface angles for one wing
    pose(w) {
      const A = this.uA.value, k = 1 - A, up = ss4(0, 0.62, A), arm = ss4(0.04, 0.8, A), hand = ss4(0.1, 0.74, A), fan = ss4(0.26, 1, A), ph = this.phase, f = this.flap * fan, lag = (a) => Math.sin(ph - a), ris = Math.max(0, Math.cos(ph - 0.35));
      const fx = f * ris * 0.3, r = this.raise * fan, b = this.roll * w.s * fan;
      const h = lerp4(66, 24, arm) + fx * 34, u = lerp4(-68, -22, arm) - fx * 52, m = lerp4(80, 5, hand) + fx * 62;
      const p0 = lerp4(-1.1, 0.3 + r * 0.62 + b * 0.5, up) + f * 0.6 * lag(0), p1 = lerp4(-1.32, 0.16 + r * 0.74 + b, up) + f * (0.6 * lag(0) + 0.24 * lag(0.6)), p2 = lerp4(-1.55, 0.05 + r * 0.86 + b * 1.2, up) + f * (0.6 * lag(0) + 0.24 * lag(0.6) + 0.34 * lag(1.2));
      const J = w.J, set = (o, i, L2, a, p) => o.set(i.x + Math.cos(a * D2) * Math.cos(p) * L2, i.y + Math.cos(a * D2) * Math.sin(p) * L2, i.z + Math.sin(a * D2) * L2);
      J[0].set(0, 0, 0);
      set(J[1], J[0], LH, h, p0);
      set(J[2], J[1], LU, u, p1);
      set(J[3], J[2], LM, m, p2);
      w.P[0] = p0;
      w.P[1] = (p0 + p1) / 2;
      w.P[2] = (p1 + p2) / 2;
      w.P[3] = p2;
      w.u.uFan.value = fan * (1 - fx * 0.42);
      w.u.uFlex.value = -f * 0.34 * Math.cos(ph - 1) + fan * 0.1 * (1 - f * 0.4);
    }
    reset() {
      this.uA.value = this.uP.value = 0;
      this.uGlow.value = 1;
      this.phase = this.flap = this.raise = this.roll = 0;
      this.rate = 0.62;
      this.shed = 1;
      this.acc = 0;
      this.last = -99;
      this.dA.fill(-99);
      this.atA.needsUpdate = true;
      for (const w of this.w) w.mesh.visible = false;
      this.dust.visible = false;
    }
    // gone, at once
    // a point on flight feather f, in world space (the same sum the shader does)
    tip(w, f, v, o) {
      const t = f.t, J = w.J, i = t < EL ? 0 : t < 1 ? 1 : 2, k = t < EL ? t / EL : t < 1 ? (t - EL) / (1 - EL) : t - 1, a = J[i], b = J[i + 1], ps = lerp4(w.P[i], w.P[i + 1], k), fn = w.u.uFan.value, be = lerp4(f.bf, f.bo, fn) * D2, L2 = f.L * lerp4(0.8, 1, fn), c = Math.cos(be), s = Math.sin(be), pl = f.cv * L2 * v * v, al = f.c + L2 * v, up = L2 * v * v * (w.u.uFlex.value * t * 0.5 - f.dr), aa = c * al - s * pl;
      o.set(lerp4(a.x, b.x, k) + aa * Math.cos(ps) - up * Math.sin(ps), lerp4(a.y, b.y, k) + aa * Math.sin(ps) + up * Math.cos(ps), lerp4(a.z, b.z, k) + s * al + c * pl);
      o.x *= w.s;
      o.z *= -1;
      return o.applyMatrix4(w.u.uM.value);
    }
    update(dt, t, cam) {
      const on = this.uP.value > 2e-3;
      this.phase = (this.phase + dt * this.rate * TAU2) % (TAU2 * 64);
      const H2 = this.H, C2 = cam || this.camera;
      let alive = false;
      for (const w of this.w) {
        w.mesh.visible = on;
        if (!on) continue;
        this.pose(w);
        w.u.uM.value.copy(H2.sm[this.bone]).multiply(this._m.makeTranslation(this.at.x * w.s, this.at.y, this.at.z));
        if (C2) {
          const c = this._c.copy(w.J[2]);
          c.x *= w.s;
          c.z *= -1;
          c.applyMatrix4(w.u.uM.value);
          const p = w.P[2], n = this._n.set(-Math.sin(p) * w.s, Math.cos(p), 0).transformDirection(w.u.uM.value), d = this._v.copy(C2.position).sub(c), l = d.length(), s = n.dot(d) / l;
          if (s > 0.04) w.u.uRev.value = 0;
          else if (s < -0.04) w.u.uRev.value = 1;
          w.d = l;
        }
      }
      if (on && C2) {
        const f = this.w[0].d > this.w[1].d;
        this.w[0].mesh.renderOrder = f ? 6 : 6.1;
        this.w[1].mesh.renderOrder = f ? 6.1 : 6;
      }
      if (on && H2.sm && this.shed > 0) {
        this.acc += dt * this.nd * 0.34 * this.shed * this.uP.value * (0.25 + 0.75 * this.uA.value);
        const R6 = this.rnd, v = this._v;
        while (this.acc > 1) {
          this.acc--;
          const w = this.w[R6() < 0.5 ? 0 : 1], f = this.fl[R6() * this.fl.length | 0];
          this.tip(w, f, 0.55 + 0.45 * Math.sqrt(R6()), v);
          const i = this.di * 4;
          this.di = (this.di + 1) % this.nd;
          this.dA[i] = v.x;
          this.dA[i + 1] = v.y;
          this.dA[i + 2] = v.z;
          this.dA[i + 3] = t - R6() * dt;
          this.dB[i] = (R6() - 0.5) * 0.5;
          this.dB[i + 1] = -0.1 - R6() * 0.3;
          this.dB[i + 2] = (R6() - 0.5) * 0.5;
          this.dB[i + 3] = R6();
          this.last = t;
        }
        this.atA.needsUpdate = this.atB.needsUpdate = true;
      }
      this.dust.visible = on || t - (this.last ?? -99) < 3.6;
    }
  };
  async function flight(app2, S2, H2, W, api) {
    const hgt = api.height, side = api.side || 1, size = api.size || 1, big = Math.max(1, size * 0.9), top = api.top ?? 30, vAir = api.speed || 13.5, cue = api.cue || (() => {
    }), V32 = () => new T13.Vector3();
    const OUT = 27 * big, IN = 29 * big, TURN = 96 * size, HALF = OUT + IN + TURN, LEN = HALF * 2, N = 720, ds = LEN / N, X = new Float32Array(N + 1), Z = new Float32Array(N + 1), TH = new Float32Array(N + 1), p0 = H2.p.clone(), yaw0 = H2.yaw;
    const I = (x) => x * x * x * (1 - x * 0.5), E = (u) => {
      u = clamp4(u, 0, 1);
      const a = 0.28, k = 1 / (1 - a);
      return k * (u < a ? a * I(u / a) : u <= 1 - a ? a / 2 + u - a : 1 - a - a * I((1 - u) / a));
    }, turn = (s2) => Math.PI * (E((s2 - OUT) / TURN) + E((s2 - OUT - HALF) / TURN));
    for (let i = 0, x = 0, z = 0; i <= N; i++) {
      TH[i] = yaw0 + side * turn(i * ds);
      X[i] = x;
      Z[i] = z;
      const m = yaw0 + side * turn((i + 0.5) * ds);
      x += Math.sin(m) * ds;
      z += Math.cos(m) * ds;
    }
    const ex = X[N], ez = Z[N];
    for (let i = 0; i <= N; i++) {
      X[i] -= ex * i / N;
      Z[i] -= ez * i / N;
    }
    const at = (A, s2) => {
      const f = clamp4(s2 / ds, 0, N - 1e-3), i = f | 0;
      return lerp4(A[i], A[i + 1], f - i);
    };
    const UP = 25 * big, DOWN = LEN - 23 * big, PK = UP + (DOWN - UP) * 0.46, alt = (s2) => top * ss4(UP, PK, s2) * ss4(DOWN, PK + (DOWN - UP) * 0.06, s2), yAt = (s2) => {
      const x = p0.x + at(X, s2), z = p0.z + at(Z, s2), h2 = hgt(x, z), a = alt(s2);
      return Math.max(lerp4(p0.y, h2, ss4(12, 2, a)) + a, h2 + Math.min(a, 5));
    };
    let s = 0, v = 0, t = 0, g = "", done = false, folding = false, air = 0, bank = 0, pitch = 0, first = true, h = 0;
    const cam = { p: V32(), l: V32(), f: 46, r: 0, sway: 0.25 }, cp = V32(), cl = V32(), q = V32();
    const K = [[0, 38, 6, 0.25, 42], [0.07, 62, 6.4, -0.25, 46], [0.16, 98, 7.6, -0.5, 52], [0.3, 128, 9, 1.6, 52], [0.46, 74, 9.6, 2.6, 50], [0.6, 46, 9.2, 1.4, 48], [0.74, 112, 9.6, 2.4, 50], [0.88, 138, 8.2, 1.1, 48], [1, 70, 6.4, 0.35, 44]], kf = [0, 0, 0, 0];
    const key = (u) => {
      let i = 0;
      while (i < K.length - 2 && u > K[i + 1][0]) i++;
      const a = K[Math.max(0, i - 1)], b = K[i], c = K[i + 1], d = K[Math.min(K.length - 1, i + 2)], w = clamp4((u - b[0]) / (c[0] - b[0]), 0, 1);
      for (let j = 1; j < 5; j++) kf[j - 1] = 0.5 * (2 * b[j] + (c[j] - a[j]) * w + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * w * w + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * w * w * w);
    };
    const gait = (c, f, r) => {
      if (g !== c) {
        g = c;
        H2.play(c, f, r);
      } else H2.clip.rate = r;
    };
    H2.sp = 0;
    H2.free = true;
    H2.look = null;
    W.reset();
    cue("rise");
    const lw = H2.lookW || 0, po = H2.poise || 0;
    S2.tween(1.8, (k) => {
      W.uP.value = k;
      H2.lookW = lw * (1 - k);
      H2.poise = po * (1 - k);
    });
    S2.wait(1.5).then(() => {
      cue("unfold");
      S2.tween(2.7, (k) => W.uA.value = k, (x) => x);
    });
    const e = (x) => Math.min(1, h * x);
    app2.tick = (dt) => {
      t += dt;
      const left = LEN - s, va = air > 0.5 ? lerp4(vAir * 0.86, vAir, ss4(0, 60, s - UP)) : 9.4, vt = Math.min(va, Math.sqrt(5.8 * Math.max(left, 0)) + 0.25);
      v += clamp4(vt - v, -6 * dt, (t < 1 ? 1.2 : 3.4) * dt);
      s = Math.min(LEN, s + v * dt);
      const yaw = at(TH, s), y = yAt(s), dy = (yAt(Math.min(LEN, s + 0.7)) - yAt(Math.max(0, s - 0.7))) / 1.4, kap = (at(TH, Math.min(LEN, s + 1)) - at(TH, Math.max(0, s - 1))) / 2, a = alt(s);
      h = dt;
      air += ((a > 0.12 ? 1 : 0) - air) * e(3);
      bank += (-Math.atan(v * v * kap / 9.8) * lerp4(0.22, 0.86, ss4(0, 5, a)) - bank) * e(2.2);
      pitch += (-Math.atan(dy) * 0.64 + (s > HALF ? -0.16 * ss4(5, 0.5, a) * air : 0) - pitch) * e(3.4);
      H2.p.x = p0.x + at(X, s);
      H2.p.z = p0.z + at(Z, s);
      H2.p.y = hgt(H2.p.x, H2.p.z);
      H2.yaw = Math.atan2(Math.sin(yaw), Math.cos(yaw));
      H2.bank = bank;
      H2.pitch = pitch;
      H2.lift = Math.max(0, y - H2.p.y + W.flap * Math.cos(W.phase) * 0.2 * ss4(0.5, 3, a));
      H2.sp = 0;
      if (a > 0.25) gait("run", 0.9, 0.34);
      else if (v > 5.6) gait("run", 0.45, clamp4(v / 8.6, 0.6, 1.1));
      else if (v > 2.3) gait("trot", 0.5, clamp4(v / 3.5, 0.7, 1.35));
      else if (v > 0.3) gait("walk", 0.5, clamp4(v / 1.72, 0.4, 1.2));
      H2.air.set(-Math.sin(H2.yaw) * v * 0.72, 0.25 - dy * 1.5, -Math.cos(H2.yaw) * v * 0.72);
      H2.tail = 0.1 * air;
      const climb = ss4(UP - 9, UP + 4, s) * ss4(PK * 1.02, PK * 0.8, s), land = ss4(16, 5, a) * ss4(HALF, HALF + 20, s) * ss4(DOWN + 5, DOWN - 4, s);
      W.flap += (Math.max(climb, land * 0.8, 0.13 * air) - W.flap) * e(1.8);
      W.rate += ((climb > 0.2 ? 0.74 : land > 0.2 ? 0.8 : 0.34) - W.rate) * e(1.6);
      W.raise += (0.42 * ss4(2, 10, s) * ss4(UP + 6, UP - 2, s) + 0.3 * land - W.raise) * e(2);
      W.roll += (clamp4(bank * -0.22, -0.16, 0.16) - W.roll) * e(2);
      if (!folding && s > DOWN + 3) {
        folding = true;
        cue("land");
        const a0 = W.uA.value;
        S2.tween(2.5, (k) => {
          W.uA.value = a0 * (1 - k);
        }).then(() => S2.tween(2.2, (k) => {
          W.uP.value = 1 - k;
        })).then(() => W.reset());
        api.after && S2.wait(1.2).then(() => api.after());
      }
      key(s / LEN);
      const an = yaw + side * kf[0] * D2, R6 = kf[1], cx = H2.p.x, cy = H2.p.y + H2.lift + 1.45, cz = H2.p.z, sx = Math.sin(yaw), sz = Math.cos(yaw);
      q.set(cx + Math.sin(an) * R6, cy + kf[2], cz + Math.cos(an) * R6);
      q.y = Math.max(q.y, hgt(q.x, q.z) + 0.75);
      if (first) {
        cp.copy(q);
        cl.set(cx, cy, cz);
        first = false;
      }
      cp.x += sx * v * dt * 0.82;
      cp.z += sz * v * dt * 0.82;
      cp.lerp(q, 1 - Math.exp(-dt * 5));
      cl.x += sx * v * dt * 0.9;
      cl.z += sz * v * dt * 0.9;
      q.set(cx + sx * 0.5, cy + 0.25 * air, cz + sz * 0.5);
      cl.lerp(q, 1 - Math.exp(-dt * 7));
      cp.y = Math.max(cp.y, hgt(cp.x, cp.z) + 0.7);
      cam.p.copy(cp);
      cam.l.copy(cl);
      cam.f = kf[3] + (S2.cam.aspect < 1 ? 8 : 0);
      cam.r = bank * 0.16 * air;
      if (left < 0.03) done = true;
    };
    app2.tick(0);
    S2.shot(() => cam, 2.6);
    await S2.until(() => done);
    H2.play("idle", 0.7);
    app2.tick = null;
    H2.p.copy(p0);
    H2.yaw = yaw0;
    H2.lift = 0;
    H2.air.set(0, 0, 0);
    H2.free = false;
    H2.tail = 0;
    await S2.until(() => W.uP.value < 3e-3);
  }
  var VS = `uniform sampler2D uD;uniform float uN,uS,uFan,uFlex,uRev;uniform vec3 uJ[4];uniform float uPs[4];uniform mat4 uM;varying vec2 vU;varying vec3 vN,vW;varying vec4 vA,vB,vC;
void main(){int id=uRev>.5?int(uN)-1-gl_InstanceID:gl_InstanceID;vec4 d0=texelFetch(uD,ivec2(0,id),0),d1=texelFetch(uD,ivec2(1,id),0),d2=texelFetch(uD,ivec2(2,id),0),d3=texelFetch(uD,ivec2(3,id),0);
 float t=d0.y,u=position.x,v=position.y,E=${EL};int i=t<E?0:t<1.?1:2;float k=t<E?t/E:t<1.?(t-E)/(1.-E):t-1.;vec3 bone=mix(uJ[i],uJ[i+1],k);float ps=mix(uPs[i],uPs[i+1],clamp(k,0.,1.));
 vec3 A=vec3(cos(ps),sin(ps),0.),N=vec3(-sin(ps),cos(ps),0.),B=vec3(0.,0.,1.);
 // the front edge of the arm runs straight from shoulder to wrist; rows of coverts fill the skin between
 vec3 lead=mix(uJ[0],uJ[2],t)-B*.055*sin(clamp(t,0.,1.)*3.14);vec3 ro=t<1.?mix(lead,bone,d2.x):bone-B*(1.-d2.x)*.05;
 float be=mix(d0.w,d0.z,uFan),L=d1.x*mix(.80,1.,uFan),W=d1.y*mix(.86,1.,uFan);vec3 D=cos(be)*A+sin(be)*B,Q=-sin(be)*A+cos(be)*B;
 float fx=uFlex*max(t,0.)*.5-d1.w;vec3 p=ro+N*d2.z+D*(d2.y+L*v)+Q*d1.z*L*v*v+N*L*v*v*fx;vec3 tn=normalize(D+Q*2.*d1.z*v+N*2.*v*fx);vec3 sd=normalize(Q-tn*dot(Q,tn)),nn=cross(tn,sd);if(dot(nn,N)<0.)nn=-nn;
 float x=(u<0.?u*d3.w*2.:u*(2.-d3.w*2.))*W;p+=sd*x+nn*(x*.16-abs(u)*u*u*0.-u*u*W*.16);nn=normalize(nn-sd*(.16-.32*u));
 vec3 m=vec3(p.x*uS,p.y,-p.z),mn=vec3(nn.x*uS,nn.y,-nn.z);vW=(uM*vec4(m,1.)).xyz;vN=mat3(uM)*mn;vU=vec2(u,v);vA=vec4(d0.x,t,d2.w,x);vB=d3;vC=vec4(L,W,d2.z,0.);vec4 mv=viewMatrix*vec4(vW,1.);gl_Position=projectionMatrix*mv;
 // folded, the wing lies on a body that moves: lend it a few centimetres of depth so the flank never shows through
 mv.xyz*=1.-mix(.13,.015,uFan)/max(length(mv.xyz),.5);vec4 q=projectionMatrix*mv;gl_Position.z=q.z/q.w*gl_Position.w;}`;
  var FS = `varying vec2 vU;varying vec3 vN,vW;varying vec4 vA,vB,vC;uniform float uT,uP,uGlow;uniform vec3 uMoonDir;${NOISE}
void main(){float u=vU.x,v=clamp(vU.y,0.,1.),k=vA.x,sd=vA.z,L=vC.x,x=vA.w,al=v*L,au=abs(u);vec3 V=cameraPosition-vW;float D=length(V);V/=D;
 // outline: round for coverts and secondaries, drawn out and notched for the primaries
 float tipv=mix(.80,.58,vB.x);if(k>1.5)tipv=.42;float pr=smoothstep(0.,k>1.5?.22:.10,v+.02)*pow(max(1.-pow(max(v-tipv,0.)/(1.-tipv),mix(2.2,1.7,vB.x)),0.),k>1.5?.8:.55);pr*=1.-.34*vB.x*smoothstep(.36,.62,v)*(u<0.?1.3:.8);
 float barb=al-abs(x)*1.25;float sp=vn(vec2(barb*34.+sd*70.,sd*40.+(u<0.?3.:9.)));float nt=pow(smoothstep(.62,.95,sp),1.5);pr*=1.-.30*nt*smoothstep(.2,.9,v);float fr=vn(vec2(barb*(k>1.5?150.:110.),sd*33.+(u<0.?1.:5.)));pr-=(k>1.5?.20:.07)*fr*smoothstep(.15,.7,v);
 float e=pr-au,aa=fwidth(au)*1.2+.02;float a=smoothstep(0.,aa+(k>1.5?.30:.07),e);if(a<.004)discard;
 float fw=fwidth(barb),fine=clamp(1.-fw*210.,0.,1.),mid=clamp(1.-fw*70.,0.,1.);float b1=vn(vec2(barb*420.,sd*90.+x*20.))*fine+.5*(1.-fine),b2=vn(vec2(barb*130.+sd*9.,x*14.))*mid+.5*(1.-mid);
 float rw=(k<1.5?.0052:.0030)*(1.-.75*v);rw=max(rw,fwidth(x)*.7);float ra=exp(-x*x/(rw*rw))*smoothstep(1.,.85,v)*min(1.,(k<1.5?.0052:.0030)*1.6/rw);
 vec3 n=normalize(vN);float nl=dot(n,uMoonDir),lit=.5+.5*nl,back=pow(max(dot(-V,uMoonDir),0.),3.);if(dot(n,V)<0.)lit=mix(lit,1.-lit,.35);
 float shade=mix(.12,1.,smoothstep(.10,1.,v));if(k>1.5)shade=mix(.10,1.,smoothstep(.28,1.,v));
 float edge=k>1.5?smoothstep(.55,.1,e)*.45:exp(-max(e,0.)*9.);
 vec3 lo=vec3(.046,.072,.145),hi=vec3(.62,.71,.88);vec3 c=mix(lo,hi,shade*(.30+.54*lit*lit)*(.70+.36*b1+.30*b2-.1));c+=vec3(.75,.87,1.)*edge*shade*(.12+.26*lit);c+=vec3(.86,.94,1.)*ra*(.14+.34*lit)*(k<1.5?1.:.38*shade);c+=vec3(.55,.72,1.)*back*(.35*shade+.2*edge);
 c=mix(c,c*vec3(1.42,1.06,.66)+vec3(.030,.014,.0),vB.y*.62);c*=vB.z;
 // light runs out toward the tips and comes apart there
 float out1=smoothstep(.9,2.,vA.y),tp=smoothstep(.60,1.,v)*(k<1.5?1.:.0);float dz=vn(vec2(barb*55.+sd*31.,x*60.-uT*.35));a*=1.-tp*(.35+.40*out1)*smoothstep(.25,.75,dz+tp*.35);{vec2 g=vec2(al,x)*46.,gi=floor(g);float h=h21(gi+sd*57.);vec2 o=g-gi-vec2(h21(gi+3.1),h21(gi+7.7))*.5-.25;c+=vec3(.75,.88,1.)*tp*step(.80,h)*exp(-dot(o,o)*60.)*(.5+.5*sin(uT*3.+h*80.))*1.8*mid;}
 // arriving and leaving: from the shoulder out, through sparks
 float f=uP*1.55-(clamp(vA.y*.5,0.,1.)*.34+v*.16+dz*.30+vn(vec2(sd*60.,al*9.))*.20);if(f<0.)discard;c+=vec3(.6,.82,1.)*pow(smoothstep(.22,0.,f),2.)*1.1;a*=smoothstep(0.,.20,f);
 float op=mix(.92,.62,smoothstep(.2,1.,v)*(k<1.5?1.:.25));a*=op;gl_FragColor=vec4(c*uGlow*a,a);}`;

  // src/stage.js
  var T14 = THREE;
  var V8 = (x = 0, y = 0, z = 0) => new T14.Vector3(x, y, z);
  var Stage = class {
    constructor(canvas, opt = {}) {
      this.opt = opt;
      const r = this.r = new T14.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance", stencil: false });
      r.outputColorSpace = T14.LinearSRGBColorSpace;
      r.toneMapping = T14.NoToneMapping;
      r.shadowMap.enabled = true;
      r.shadowMap.type = T14.PCFSoftShadowMap;
      this.scene = new T14.Scene();
      this.cam = new T14.PerspectiveCamera(44, 1, 0.05, 1600);
      this.post = new Post(r);
      const small = Math.min(screen.width, screen.height) < 600 || navigator.maxTouchPoints > 1 && innerWidth < 900;
      this.q = opt.q || (small ? 0.5 : 1);
      const s = this.scene, q = this.q;
      this.sky = sky(s, r);
      this.stars = stars(s);
      this.shoot = shooting(s);
      this.hills = hills(s);
      this.mist = mistSea(s);
      this.low = lowCloud(s);
      this.ground = ground(s);
      this.grass = grass(s, q);
      this.flowers = flowers(s, q);
      this.trees = trees(s, q);
      this.oak = this.trees;
      this.forest = forest(s, q);
      this.props = props(s, q);
      this.drift = drift(s);
      this.water = new Water(s);
      this.season = new Season(s, q);
      this.rise = new Rise(s, q);
      this.wisp = new Wisp(s);
      this.wind = new Wind();
      this.isles = islands(s);
      this.under = underside(s);
      this.stream = stream(s);
      this.hits = [...this.trees.all.map((t) => ({ x: t.x, z: t.z, r: t.r + 0.35 })), ...this.forest.spots, ...this.props.hits];
      this.moonL = new T14.DirectionalLight("#b4caf2", 3.1);
      this.moonL.castShadow = true;
      const sh = this.moonL.shadow;
      sh.mapSize.set(1024, 1024);
      Object.assign(sh.camera, { left: -2.6, right: 2.6, top: 2.6, bottom: -2.6, near: 1, far: 24 });
      sh.bias = -12e-4;
      sh.normalBias = 0.02;
      sh.radius = 3;
      s.add(this.moonL, this.moonL.target);
      this.fill = new T14.DirectionalLight("#c3cee4", 0.8);
      this.warm = new T14.DirectionalLight("#d08a72", 0.3);
      this.hemi = new T14.HemisphereLight("#8fa2c2", "#24312f", 1.05);
      s.add(this.fill, this.fill.target, this.warm, this.warm.target, this.hemi);
      this.horse = new Horse(s, this.q < 1 ? 0.5 : 1);
      this.galaxy();
      this.streaks();
      this.herd = new Herd(s, this.horse, q);
      this.wings = new Wings(s, this.horse, q);
      this.wings.camera = this.cam;
      this.t = 0;
      this.skyA = 5.15;
      this.skyV = 65e-4;
      this.tasks = /* @__PURE__ */ new Set();
      this.moonDir = U.uMoonDir.value;
      this.moon0 = this.moonDir.clone();
      this.ptr = { x: 0, y: 0, sx: 0, sy: 0 };
      this.dim = 0;
      this.moonK = 1;
      this.sA = null;
      this.sB = null;
      this.sk = 1;
      this.sd = 1;
      this.resize();
    }
    resize() {
      const w = this.opt.w || innerWidth, h = this.opt.h || innerHeight, d = Math.min(devicePixelRatio || 1, this.maxD || (this.q < 1 ? 1.6 : 1.75));
      this.w = w;
      this.h = h;
      this.dpr = d;
      this.r.setPixelRatio(d);
      this.r.setSize(w, h, false);
      this.post.size(w * d | 0, h * d | 0);
      this.water.size(w * d, h * d);
      this.cam.aspect = w / h;
      U.uPx.value = h * d / 900;
      this.horse.u.uRes.value.set(w * d, h * d);
      this.wide = w / h > 1.12 && w > 820;
    }
    // ---- time
    wait(s) {
      return this.tween(s, () => {
      });
    }
    tween(d, f, e = ss2) {
      return new Promise((r) => this.tasks.add({ t: 0, d, f, e, r }));
    }
    until(c) {
      return new Promise((r) => this.tasks.add({ c, r }));
    }
    stepTasks(dt) {
      for (const k of [...this.tasks]) {
        if (k.c) {
          if (k.c()) {
            this.tasks.delete(k);
            k.r();
          }
          continue;
        }
        k.t += dt;
        const u = Math.min(1, k.t / k.d);
        k.f(k.e === ss2 ? ss2(0, 1, u) : k.e(u));
        if (u >= 1) {
          this.tasks.delete(k);
          k.r();
        }
      }
    }
    // ---- camera: shots are functions returning {p, l, f}; cutting between them is always a glide
    shot(f, d = 2.5) {
      this.sA = this.sB && this.cur ? /* @__PURE__ */ ((c) => () => c)({ p: this.cur.p.clone(), l: this.cur.l.clone(), f: this.cur.f }) : null;
      if (this.sB && this.sk >= 1) this.sA = this.sB;
      this.sB = f;
      this.arc = null;
      this.sk = d ? 0 : 1;
      this.sd = d || 1;
    }
    camera(dt) {
      if (!this.sB) return;
      this.sk = Math.min(1, this.sk + dt / this.sd);
      const b = this.sB(), k = ss2(0, 1, this.sk);
      let p = b.p, l = b.l, f = b.f;
      if (this.sk < 1 && this.sA) {
        const a = this.sA(), o = this.horse.p;
        l = a.l.clone().lerp(b.l, k);
        f = lerp2(a.f, b.f, k);
        p = a.p.clone().lerp(b.p, k);
        const ax = a.p.x - o.x, az = a.p.z - o.z, bx = b.p.x - o.x, bz = b.p.z - o.z, ra = Math.hypot(ax, az), rb = Math.hypot(bx, bz), a0 = Math.atan2(ax, az);
        let d = Math.atan2(bx, bz) - a0;
        if (this.arc === null) d = Math.atan2(Math.sin(d), Math.cos(d));
        else d += 6.283185307 * Math.round((this.arc - d) / 6.283185307);
        this.arc = d;
        const r = lerp2(ra, rb, k), an = a0 + d * k;
        p.x = o.x + Math.sin(an) * r;
        p.z = o.z + Math.cos(an) * r;
        const g = Math.max(height(p.x, p.z), POND) + 0.55;
        if (p.y < g && Math.min(a.p.y - Math.max(height(a.p.x, a.p.z), POND), b.p.y - Math.max(height(b.p.x, b.p.z), POND)) > 0.5) p.y = g;
      }
      this.cur = { p: p.clone(), l: l.clone(), f };
      const P = this.ptr, e = 1 - Math.exp(-dt * 2);
      P.sx += (P.x - P.sx) * e;
      P.sy += (P.y - P.sy) * e;
      const t = this.t, am = this.still ? 0 : b.sway ?? 1;
      const c = this.cam;
      c.position.copy(p);
      c.position.x += (P.sx * 0.16 + Math.sin(t * 0.21) * 0.05) * am;
      c.position.y += (-P.sy * 0.07 + Math.sin(t * 0.33) * 0.025) * am;
      const L2 = l.clone();
      L2.x += (P.sx * 0.1 + Math.sin(t * 0.17 + 1) * 0.04) * am;
      L2.y += Math.sin(t * 0.27 + 2) * 0.03 * am;
      c.lookAt(L2);
      if (b.r) c.rotateZ(b.r * k);
      const A = c.aspect;
      c.fov = A < 1 ? Math.min(78, 2 * Math.atan(Math.tan(f * Math.PI / 360) * lerp2(1, 1 / A, 0.62)) * 180 / Math.PI) : f;
      c.updateProjectionMatrix();
      c.updateMatrixWorld();
      this.horse.hu.uPix.value = 2 * Math.tan(c.fov * Math.PI / 360) / (this.h * this.dpr);
    }
    galaxy() {
      const g3 = this.gal = new T14.Group(), B = 2.55, ph = (r, a) => a - B * Math.log(r + 0.32), gauss = () => rnd() + rnd() + rnd() - 1.5;
      this.gu = { uT: U.uT, uA: { value: 0 }, uPx: U.uPx };
      const disc = new T14.Mesh(new T14.PlaneGeometry(30, 30), new T14.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        depthTest: false,
        side: T14.DoubleSide,
        blending: T14.CustomBlending,
        blendSrc: T14.OneFactor,
        blendDst: T14.OneMinusSrcAlphaFactor,
        uniforms: this.gu,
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
        gl_FragColor=vec4(o*uA,clamp(ds*.75+L*.35,0.,.9)*uA*smoothstep(13.5,9.,r0));}`
      }));
      disc.rotation.x = -Math.PI / 2;
      disc.renderOrder = 5;
      disc.frustumCulled = false;
      g3.add(disc);
      const N = 3e4 * this.q | 0, HZ = 60, p = new Float32Array(N * 3), c = new Float32Array(N * 4);
      for (let i = 0; i < N; i++) {
        if (i < HZ) {
          const r2 = rnd() * rnd() * 1.1, a2 = rnd() * 6.283;
          p.set([Math.cos(a2) * r2, gauss() * 0.35, Math.sin(a2) * r2], i * 3);
          c.set([1, 0.76, 0.48, -0.028], i * 4);
          continue;
        }
        const core = rnd() < 0.2, halo = !core && rnd() < 0.06;
        let r, a;
        if (core) {
          r = Math.pow(rnd(), 1.7) * 2.3;
          a = rnd() * 6.283;
        } else if (halo) {
          r = 2 + rnd() * 12;
          a = rnd() * 6.283;
        } else {
          r = 0.7 + Math.pow(rnd(), 0.72) * 11;
          const which = rnd() < 0.7 ? rnd() < 0.5 ? 0 : Math.PI : rnd() < 0.5 ? 1.27 : 4.41;
          a = which + B * Math.log(r + 0.32) + gauss() * (0.34 + 0.5 / (r + 0.4));
        }
        p.set([Math.cos(a) * r, halo ? gauss() * 2.4 : gauss() * (core ? 0.62 * Math.exp(-r * 0.5) : 0.1 + 0.012 * r), -Math.sin(a) * r], i * 3);
        const h = rnd(), w = core || halo ? [1, 0.8, 0.56] : h < 0.08 ? [1, 0.42, 0.58] : h < 0.38 ? [0.8, 0.88, 1] : [0.48, 0.66, 1];
        c.set([...w, (halo ? 0.3 : 0.36) + Math.pow(rnd(), 7) * 3.4], i * 4);
      }
      const g = new T14.BufferGeometry();
      g.setAttribute("position", new T14.BufferAttribute(p, 3));
      g.setAttribute("c", new T14.BufferAttribute(c, 4));
      const pts = new T14.Points(g, new T14.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: T14.AdditiveBlending, uniforms: this.gu, vertexShader: `attribute vec4 c;uniform float uT,uA,uPx;varying vec4 vC;void main(){float r=length(position.xz),a=-uT*.035;vec3 p=vec3(position.x*cos(a)-position.z*sin(a),position.y,position.x*sin(a)+position.z*cos(a));vec4 m=modelViewMatrix*vec4(p,1.);float hz=step(c.a,0.),tw=.85+.15*sin(uT*(1.+3.*fract(r*71.3))+r*400.);vC=vec4(c.rgb,c.a*uA*tw*smoothstep(.05,1.2,-m.z));gl_Position=projectionMatrix*m;gl_PointSize=uPx*mix(clamp((14.+c.a*20.)/max(-m.z,.4),1.5,60.),min(1900./max(-m.z,.4),300.),hz);}`, fragmentShader: `varying vec4 vC;void main(){float d=length(gl_PointCoord-.5)*2.;float f=vC.a<0.?-vC.a*exp(-d*d*4.):vC.a*(exp(-d*d*9.)+.07*exp(-d*d*2.))*1.25;gl_FragColor=vec4(vC.rgb*f*smoothstep(1.,.7,d),1.);}` }));
      pts.frustumCulled = false;
      pts.renderOrder = 6;
      g3.add(pts);
      g3.visible = false;
      this.scene.add(g3);
    }
    streaks() {
      const N = 900, g = new T14.InstancedBufferGeometry();
      g.setAttribute("position", new T14.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, -1, 1, 0, 1, 1, 0], 3));
      g.setIndex([0, 1, 2, 1, 3, 2]);
      const o = new Float32Array(N * 4);
      for (let i = 0; i < N; i++) {
        const a = rnd() * 6.283, r = 1.5 + Math.pow(rnd(), 0.6) * 17;
        o.set([Math.cos(a) * r, Math.sin(a) * r + 1.2, rnd() * 60, rnd()], i * 4);
      }
      g.setAttribute("o", new T14.InstancedBufferAttribute(o, 4));
      g.instanceCount = N;
      this.su = { uD: { value: 0 }, uA: { value: 0 }, uL: { value: 1 }, uM: { value: new T14.Matrix4() } };
      this.str = new T14.Mesh(g, new T14.ShaderMaterial({ transparent: true, depthWrite: false, side: T14.DoubleSide, blending: T14.AdditiveBlending, uniforms: this.su, vertexShader: `attribute vec4 o;uniform float uD,uA,uL;uniform mat4 uM;varying vec3 vC;varying vec2 v;void main(){float z=30.-mod(o.z+uD*(.6+.8*o.w),60.);vec3 a=(uM*vec4(o.xy,z,1.)).xyz,b=(uM*vec4(o.xy,z+uL*(.5+1.4*o.w),1.)).xyz;vec3 p=mix(a,b,position.y),d=normalize(b-a),s=normalize(cross(d,cameraPosition-p));float D=distance(cameraPosition,p);p+=s*position.x*(.006+.0011*D);v=vec2(position.x,position.y);vC=mix(vec3(.55,.76,1.),vec3(1.,.82,.62),step(.8,o.w))*uA*smoothstep(30.,18.,abs(z))*smoothstep(.4,2.5,D)*(.3+.9*o.w*o.w);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`, fragmentShader: `varying vec3 vC;varying vec2 v;void main(){float a=max(0.,1.-abs(v.x))*pow(clamp(1.-v.y,0.,1.),1.4);gl_FragColor=vec4(vC*a*1.5,1.);}` }));
      this.str.frustumCulled = false;
      this.str.visible = false;
      this.scene.add(this.str);
    }
    // ---- one tick
    update(dt) {
      this.t += dt;
      const t = this.t, H2 = this.horse, c = this.cam;
      {
        const hi = ss2(5, 13, H2.lift);
        U.uLow.value += (hi - U.uLow.value) * Math.min(1, dt * 1.6);
        if (U.uLow.value < 3e-3 && !hi) U.uLow.value = 0;
        this.low.visible = U.uLow.value > 0;
      }
      U.uT.value = t;
      this.stepTasks(dt);
      this.wind.ref = c.position.x * WD[0] + c.position.z * WD[1];
      this.wind.update(dt, t);
      this.skyA += this.skyV * dt;
      const ax = this._ax || (this._ax = V8(0.15, 0.62, -0.77).normalize()), m4 = this._m4 || (this._m4 = new T14.Matrix4());
      U.uSky.value.setFromMatrix4(m4.makeRotationAxis(ax, this.skyA));
      H2.update(dt, t, this.wind);
      this.camera(dt);
      const e = c.matrixWorld.elements, fl = Math.hypot(e[8], e[10]) || 1, fx = -e[8] / fl, fz = -e[10] / fl;
      this.fx = fx;
      this.fz = fz;
      this.shoot.update(dt, t, this._cd || (this._cd = V8()));
      this._cd.set(-e[8], -e[9], -e[10]);
      const P = c.position;
      this.grass.follow(P, fx, fz);
      this.flowers.follow(P, fx, fz);
      this.trees.lod(P, this.q < 1);
      this.drift.update(dt, this.wind.breeze * 0.4 + this.wind.at(P.x, P.z), (x, z) => this.wind.at(x, z), P, fx, fz);
      this.props.update(dt, H2.p, (w) => this.onGate && this.onGate(w));
      this.water.update(dt);
      this.season.update(dt);
      const hc = this._hc || (this._hc = V8());
      hc.set(H2.p.x, H2.p.y + H2.lift + 1.1, H2.p.z);
      this.moonL.target.position.copy(hc);
      const md = this._md || (this._md = V8());
      md.copy(this.moonDir);
      md.y = Math.max(md.y, 0.3);
      md.normalize();
      this.moonL.position.copy(hc).addScaledVector(md, 12);
      const vx = P.x - H2.p.x, vz = P.z - H2.p.z, vl = Math.hypot(vx, vz) || 1;
      this.fill.target.position.copy(hc);
      this.fill.position.set(hc.x + vx / vl * 4.2 + vz / vl * 5.2, hc.y + 4.2, hc.z + vz / vl * 4.2 - vx / vl * 5.2);
      this.warm.target.position.copy(hc);
      this.warm.position.set(hc.x + 5.5, hc.y + 0.8, hc.z - 8.4);
      const mh = Math.hypot(this.moonDir.x, this.moonDir.z) || 1, bk = (-vx / vl * this.moonDir.x / mh + -vz / vl * this.moonDir.z / mh + 1) / 2;
      this.bk = (this.bk ?? bk) + (bk - (this.bk ?? bk)) * Math.min(1, dt * 1.5);
      const q = this.bk * this.bk * (3 - 2 * this.bk), dk = 1 - this.dim * 0.95;
      this.moonL.intensity = lerp2(0.92, 2.9, q) * this.moonK;
      this.fill.intensity = lerp2(0.22, 0.62, q) * dk;
      this.hemi.intensity = lerp2(0.62, 0.95, q) * (1 - this.dim * 0.84);
      this.warm.intensity = 0.15 * (1 - this.dim * 0.98);
      const sh = this.moonL.shadow;
      if (sh.map) {
        U.uSM.value = sh.map.texture;
        U.uSMat.value = sh.matrix;
        U.uSMon.value = H2.u.uGone.value > 0.6 ? 0 : 1;
      }
      H2.mesh.castShadow = H2.hairMesh.castShadow = H2.u.uGone.value < 0.6;
      if (this.str.visible) this.su.uM.value.makeRotationY(H2.yaw).setPosition(H2.p.x, H2.p.y + H2.lift, H2.p.z);
      const on = !(U.uDis.value.z > 240);
      if (on !== this.on) {
        this.on = on;
        for (const o of [this.grass, this.ground, this.flowers, this.trees, this.forest.mesh, this.props, this.drift.pts, this.mist, this.water.pond, this.isles.group, ...this.stream.all, ...this.under.all, ...this.hills]) o.visible = on;
      }
    }
    // keep things from standing between the viewer and the horse: how open is it, looking along yaw from behind at this distance?
    clear(yaw, dist, eye = 1.1) {
      const H2 = this.horse, sx = Math.sin(yaw), cz = Math.cos(yaw), x1 = H2.p.x - sx * dist, z1 = H2.p.z - cz * dist, y1 = Math.max(height(x1, z1), POND) + eye;
      let s = 0;
      for (const h of this.hits) {
        if (h.off) continue;
        const dx = h.x - x1, dz = h.z - z1, al = dx * sx + dz * cz, si = Math.abs(dx * cz - dz * sx);
        if (al > -1.5 && al < dist + 2.2 && si < h.r + (al > dist * 0.6 ? 2.1 : 1.1)) s += 5;
        if (al > dist + 1 && al < dist + 45 && si < h.r + 2.2 + (al - dist) * 0.05) s += 0.28;
      }
      const y0 = H2.p.y + 0.5;
      for (let k = 1; k < 12; k++) {
        const u = k / 12, d = height(x1 + sx * dist * u, z1 + cz * dist * u) - lerp2(y1, y0, u);
        if (d > 0) s += d * 4;
      }
      const r = Math.hypot(x1, z1);
      if (r > rimR(x1, z1) - 4) s += 6;
      return s;
    }
    best(prefer, dist, eye, span = Math.PI) {
      let b = prefer, bs = 1e9;
      for (let k = 0; k < 25; k++) {
        const y = prefer + (k % 2 ? 1 : -1) * Math.ceil(k / 2) / 12 * span, s = this.clear(y, dist, eye) + Math.abs(y - prefer) * 0.35;
        if (s < bs) {
          bs = s;
          b = y;
        }
      }
      return b;
    }
    mirrorHides() {
      const H2 = this.horse, a = this._h0 || (this._h0 = [...this.grass.parts.map((p) => p.mesh), this.ground, this.mist, this.drift.pts, this.drift.im, this.forest.mesh]);
      return !this.water.full.visible && Math.hypot(H2.p.x - PONDC.x, H2.p.z - PONDC.z) > 26 ? this._h1 || (this._h1 = [...a, H2.hairMesh, H2.mesh]) : a;
    }
    render() {
      if (!this.noMirror) this.water.draw(this.r, this.scene, this.cam, this.mirrorHides());
      this.post.render(this.scene, this.cam, this.t);
    }
  };

  // src/lead.js
  var wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  var Lead = class {
    constructor(S2) {
      this.S = S2;
      this.H = S2.horse;
      this.on = false;
      this.mv = null;
      this.tok = {};
      this.yaw = Math.PI;
      this.pitch = 0.02;
      this.dist = 6.6;
      this.want = 6.6;
      this.F = V8();
      this.rate = 0;
      this.hold = 0;
      this.stick = null;
      this.keys = {};
      this.run = false;
      this.gait = "idle";
      this.still = 0;
      this.P = V8();
      this.L = V8();
      this.shot = { p: this.P, l: this.L, f: 46, sway: 0.7 };
      this.avoid = 0;
      this.auto = true;
    }
    place() {
      const H2 = this.H;
      this.F.set(H2.p.x, Math.max(H2.p.y, POND), H2.p.z);
    }
    // ---- walking to a point on its own (grazing, coming when called, being put back after a transformation)
    go(x, z, o = {}) {
      const v = o.v || 1.25, g = v > 6 ? "run" : v > 2.2 ? "trot" : "walk";
      return new Promise((r) => {
        this.mv && this.mv.r(false);
        this.mv = { x, z, v, g, r, near: o.near || 0.4, turn: o.turn || 1.4, t: 0 };
        this.H.play(g, o.fade || 0.55, 0.8);
        this.gait = g;
      });
    }
    halt(f = 0.8) {
      this.mv && this.mv.r(false);
      this.mv = null;
      this.setGait("idle", f);
    }
    setGait(g, f) {
      if (this.gait === g && this.H.clip.c === (g === "rest" ? "eating" : g)) return;
      this.gait = g;
      this.H.play(g === "rest" ? "eating" : g, f ?? (g === "run" ? 0.5 : g === "idle" ? 0.8 : 0.6), 0.8);
    }
    // what you ask for, as a heading and a speed. Both ways are relative to the camera: W, or a finger pushed up, is "away from me".
    // Keys: a short press walks, holding on trots, Shift gallops. Touch: the further the finger goes from where it came down, the faster.
    steer(dt) {
      const k = this.keys, st = this.stick;
      let f = (k.up ? 1 : 0) - (k.down ? 1 : 0), s = (k.right ? 1 : 0) - (k.left ? 1 : 0), v = 0;
      if (f || s) {
        if (!this.kd) this.kt = 0;
        this.kd = true;
        this.kt += dt;
        v = k.run ? 8 : this.kt > 1.1 ? 3.3 : 1.35;
      } else {
        this.kd = false;
        if (st && st.m > 0) {
          const g = this.gait;
          f = st.f;
          s = st.s;
          v = st.m > (g === "run" ? 0.7 : 0.8) ? 8 : st.m > (g === "trot" || g === "run" ? 0.3 : 0.38) ? 3.4 : 1.35;
        }
      }
      if (v) {
        const sx = Math.sin(this.yaw), cz = Math.cos(this.yaw), hx = f * sx - s * cz, hz = f * cz + s * sx, n = Math.hypot(hx, hz) || 1;
        this.hx = hx / n;
        this.hz = hz / n;
      }
      this.back = v > 0 && f < -0.5;
      this.wantV = v;
      if (this.resting > 0) v = 0;
      this.vt = v;
    }
    // keep clear of trunks, stones and the rim
    dodge(yaw, look) {
      const H2 = this.H, sx = Math.sin(yaw), cz = Math.cos(yaw);
      let b = 0, bd = look;
      for (const h of this.S.hits) {
        if (h.off) continue;
        const dx = h.x - H2.p.x, dz = h.z - H2.p.z;
        if (Math.abs(dx) > look + 2 || Math.abs(dz) > look + 2) continue;
        const al = dx * sx + dz * cz, si = dx * cz - dz * sx, w = h.r + 0.75;
        if (al > 0 && al < bd && Math.abs(si) < w) {
          bd = al;
          b = (si > 0 ? -1 : 1) * (1 - Math.abs(si) / w * 0.5) * (1 - al / look * 0.6);
        }
      }
      return b;
    }
    move(dt) {
      const H2 = this.H;
      if (this.fly) return;
      H2.sp = H2.sp || 0;
      let want = H2.yaw, tv = 0, turn = 1.5;
      const m = this.mv;
      this.back = false;
      if (m) {
        const dx = m.x - H2.p.x, dz = m.z - H2.p.z, d = Math.hypot(dx, dz);
        want = Math.atan2(dx, dz);
        const e2 = wrap(want - H2.yaw);
        tv = m.v * Math.max(0.3, Math.cos(e2)) * clamp2(d / (m.v * 0.55), 0.35, 1);
        turn = m.turn;
        m.t += dt;
        if (d < m.near || d < m.near * 3 && Math.abs(e2) > 1.4 || m.t > 40) {
          this.mv = null;
          this.setGait("idle");
          m.r(true);
        }
      } else if (this.on) {
        this.steer(dt);
        const r0 = Math.hypot(H2.p.x, H2.p.z) || 1, ox = H2.p.x / r0, oz = H2.p.z / r0, o = this.hx * ox + this.hz * oz;
        if (this.vt && o > 0 && r0 > rimR(H2.p.x, H2.p.z) - 5.6) {
          const s = this.hx * oz - this.hz * ox;
          if (Math.abs(s) < 0.26) {
            if (!(this.vt > 6 && H2.sp > 5 && this.edge && this.edge(H2.p.x, H2.p.z))) this.vt = 0;
          } else {
            const g = Math.sign(s), m2 = 0.1;
            this.hx = oz * g - ox * m2;
            this.hz = -ox * g - oz * m2;
            this.vt = Math.min(this.vt, 3.4);
          }
        }
        if (this.vt) {
          want = Math.atan2(this.hx, this.hz);
          const e2 = Math.abs(wrap(want - H2.yaw));
          if (e2 > 1.2) turn = 2.3;
          tv = this.vt * Math.max(this.vt > 3 ? 0.42 : 0.35, Math.cos(e2 * 0.8));
          const g = this.vt > 6 ? "run" : this.vt > 2 ? "trot" : "walk";
          const gg = g === "run" && H2.sp < 2.6 ? "trot" : g;
          this.setGait(gg);
        } else if (this.gait !== "idle") this.setGait("idle");
      }
      if (tv > 0.05) {
        const a = this.dodge(want, 2 + H2.sp * 1);
        this.avoid += (a - this.avoid) * Math.min(1, dt * 5);
        want += this.avoid * 1.05;
      } else this.avoid *= Math.exp(-dt * 4);
      let e = wrap(want - H2.yaw);
      const acc = tv > H2.sp ? tv > 5 ? 1.1 : 1.6 : 2.2;
      H2.sp += (tv - H2.sp) * Math.min(1, dt * acc);
      if (tv > 0.05) {
        const k = clamp2(e * 2.1, -turn, turn) * Math.min(1, H2.sp / 0.7 + (Math.abs(e) > 1.2 ? 0.55 : 0.25));
        this.tr = (this.tr || 0) + (k - (this.tr || 0)) * Math.min(1, dt * 4);
      } else this.tr = (this.tr || 0) * Math.exp(-dt * 5);
      H2.yaw += (this.tr || 0) * dt;
      H2.bank = (H2.bank || 0) + (clamp2(-(this.tr || 0) * H2.sp * 0.022, -0.11, 0.11) - (H2.bank || 0)) * Math.min(1, dt * 3);
      const L2 = H2.clip, nat = { walk: 1.72, trot: 3.5, run: 8.4 }[L2.c];
      if (nat && !this.drive) L2.rate = clamp2(H2.sp / nat, 0.5, 1.3);
      let nx = H2.p.x + Math.sin(H2.yaw) * H2.sp * dt, nz = H2.p.z + Math.cos(H2.yaw) * H2.sp * dt;
      for (const h of this.S.hits) {
        if (h.off) continue;
        const dx = nx - h.x, dz = nz - h.z;
        if (Math.abs(dx) > 3 || Math.abs(dz) > 3) continue;
        const d = Math.hypot(dx, dz), w = h.r + 0.3;
        if (d < w && d > 1e-3) {
          nx = h.x + dx / d * w;
          nz = h.z + dz / d * w;
          H2.sp *= 1 - dt * 2;
        }
      }
      const r = Math.hypot(nx, nz), R6 = rimR(nx, nz) - 3.6;
      this.rim = clamp2((r - R6 + 9) / 9, 0, 1);
      if (r > R6) {
        nx *= R6 / r;
        nz *= R6 / r;
        const out = Math.sin(H2.yaw) * nx / R6 + Math.cos(H2.yaw) * nz / R6;
        if (out > 0.2) H2.sp *= Math.exp(-dt * 5 * out);
        if (out > 0.5 && H2.sp < 0.9 && this.gait !== "idle" && this.on) {
          this.setGait("idle");
          H2.sp = 0;
        }
      }
      if (this.on && H2.sp > 5 && this.gait === "run" && this.onLeap && r > R6 - 4) {
        const out = (Math.sin(H2.yaw) * nx + Math.cos(H2.yaw) * nz) / r;
        if (out > 0.88 && this.edge(nx, nz)) {
          H2.p.x = nx;
          H2.p.z = nz;
          this.onLeap();
          return;
        }
      }
      H2.p.x = nx;
      H2.p.z = nz;
      const wet = pondE(nx, nz) < 1.02 || streamD(nx, nz) < 0.9;
      H2.p.y = height(nx, nz);
      this.wet = wet;
      if (wet && H2.sp > 2.6) H2.sp += (2.4 - H2.sp) * dt * 2;
      const c = L2.c;
      if (H2.free || H2.lift > 0.05) H2.pitch = (H2.pitch || 0) * Math.exp(-dt * 4);
      else if (c === "trot" || c === "walk" || c === "run") {
        const q = 0.5, f = height(nx + Math.sin(H2.yaw) * q, nz + Math.cos(H2.yaw) * q) - height(nx - Math.sin(H2.yaw) * q, nz - Math.cos(H2.yaw) * q);
        H2.pitch = (H2.pitch || 0) + (-Math.atan2(f, 2 * q) * 0.7 - (H2.pitch || 0)) * Math.min(1, dt * 3);
      } else H2.pitch = (H2.pitch || 0) * Math.exp(-dt * 1.5);
    }
    // ---- camera
    turn(dx, dy) {
      this.yaw -= dx;
      this.pitch = clamp2(this.pitch + dy, -0.3, 0.85);
      this.hold = 3.5;
    }
    zoom(k) {
      this.want = clamp2(this.want * k, 2.6, 17);
    }
    camera(dt) {
      const H2 = this.H, S2 = this.S, k = 1 - Math.exp(-dt * 3.2);
      const sp = H2.sp || 0;
      this.F.x += (H2.p.x - this.F.x) * k;
      this.F.z += (H2.p.z - this.F.z) * k;
      this.F.y += (Math.max(H2.p.y, POND - 0.5) + H2.lift - this.F.y) * (1 - Math.exp(-dt * 2.2));
      this.hold -= dt;
      let r = 0;
      if (this.on && this.auto && this.hold < 0 && sp > 0.25 && !this.back) {
        const e = wrap(H2.yaw - this.yaw);
        r = Math.sin(e) * (Math.abs(e) > 2.6 ? 0.25 : 1) * Math.min(1, sp / 1.6) * 0.95;
      } else if (!this.on && this.auto && this.hold < -6) r = 0.018;
      this.rate += (r - this.rate) * Math.min(1, dt * 1.6);
      this.yaw += this.rate * dt;
      this.dist += (this.want + (sp > 5 ? 1.6 : sp > 2.4 ? 0.6 : 0) - this.dist) * (1 - Math.exp(-dt * 1.6));
      const d = this.dist, sx = Math.sin(this.yaw), cz = Math.cos(this.yaw), el = this.pitch;
      const so = S2.cam.aspect < 1 ? 0.06 : this.on ? 0.3 : 0.12;
      this.side = (this.side ?? so) + (so - (this.side ?? so)) * Math.min(1, dt * 0.7);
      const ox = -cz * this.side * d, oz = sx * this.side * d;
      const x = this.F.x - sx * d * Math.cos(el) + ox, z = this.F.z - cz * d * Math.cos(el) + oz;
      let y = this.F.y + 1.42 + Math.sin(el) * d + d * 0.018;
      const g = Math.max(height(x, z), POND - 0.1) + 0.62 + (d > 5 ? 0.15 : 0);
      let block = 0;
      for (const h of S2.hits) {
        if (h.off || h.r < 0.9) continue;
        const dx = h.x - x, dz = h.z - z;
        if (dx * dx + dz * dz > (d + 3) * (d + 3)) continue;
        const al = dx * sx + dz * cz, si = dx * cz - dz * sx - this.side * d * Math.max(0, al / d) * -1;
        if (al > -1.2 && al < d - 0.6) {
          const w = h.r + 0.35 - Math.abs(si);
          if (w > 0) {
            block = Math.max(block, Math.min(1.5, h.r * 0.9) * Math.min(1, w * 2));
            if (this.hold < 0 && this.auto) this.yaw += (si > 0 ? 1 : -1) * dt * 0.55 * Math.min(1, w * 1.5);
          }
        }
      }
      this.lift = this.lift ?? 0;
      const need = Math.max(0, g - y, block);
      this.lift += (need - this.lift) * (1 - Math.exp(-dt * (need > this.lift ? 7 : 1.6)));
      y += this.lift;
      if (y < g - 0.25) y = g - 0.25;
      this.P.set(x, y, z);
      const up = 1.3 + d * 0.105 - Math.max(0, el) * d * 0.22 - Math.min(0, el) * d * 1.1;
      this.L.set(this.F.x + sx * 2 + ox, this.F.y + up, this.F.z + cz * 2 + oz);
      this.shot.f = 47 + clamp2(sp - 4, 0, 5) * 1;
      return this.shot;
    }
  };

  // src/visions.js
  var lin = (x) => x;
  var visions = {
    // ---- helpers
    at(f, r = 0, u = 0, yaw = this.vy) {
      const H2 = this.H, s = Math.sin(yaw), c = Math.cos(yaw);
      return V8(H2.p.x + s * f - c * r, H2.p.y + u, H2.p.z + c * f + s * r);
    },
    // in front, to the right, above, seen from the camera
    async dissolve(d, out) {
      const H2 = this.H, S2 = this.S;
      U.uDis.value.x = H2.p.x;
      U.uDis.value.y = H2.p.z;
      U.uDis.value.w = 1;
      await S2.tween(d, out ? (k) => {
        U.uDis.value.z = 0.02 + 250 * Math.pow(k, 2.1);
      } : (k) => {
        U.uDis.value.z = k >= 1 ? 0 : 250 * Math.pow(1 - k, 2.6);
      }, lin);
    },
    async ring(w = 1) {
      const H2 = this.H;
      U.uRing.value.set(H2.p.x, H2.p.z, 0, w);
      await this.S.tween(3.2, (k) => {
        U.uRing.value.z = k * 30;
        U.uRing.value.w = w * (1 - k);
      }, lin);
    },
    to(u, v, d, e) {
      const a = u.value;
      return this.S.tween(d, (k) => {
        u.value = lerp2(a, v, k);
      }, e);
    },
    calm(d = 1.2) {
      const H2 = this.H, a = H2.lookW, b = H2.poise;
      H2.look = null;
      return this.S.tween(d, (k) => {
        H2.lookW = a * (1 - k);
        H2.poise = b * (1 - k);
      });
    },
    lights(k) {
      this.S.dim = k;
    },
    // turn so the head shows in three-quarter view, by the shorter way round
    three(yaw, a = 1.12, d = 2) {
      const e = wrap(this.H.yaw - yaw);
      return this.face(yaw + (e >= 0 ? a : -a), d);
    },
    // the horse looks toward the viewer, or up
    eyes(v, w = 0.8, d = 1.4) {
      const H2 = this.H;
      H2.look = v;
      const a = H2.lookW;
      return this.S.tween(d, (k) => {
        H2.lookW = lerp2(a, w, k);
      });
    },
    async gallop() {
      const { S: S2, H: H2, snd: snd2 } = this;
      snd2.lift(1, 3.5);
      S2.wind.blow(1, 10, -16);
      S2.tween(2.6, (k) => H2.u.uStar.value = k);
      this.ring(1.1);
      const t0 = S2.t, yaw0 = H2.yaw, side = Math.sin(this.vy - yaw0) > 0 ? -1 : 1;
      H2.play("trot", 0.8, 0.75);
      this.calm(1.5);
      this.L.drive = true;
      const a0 = wrap(this.vy + Math.PI - yaw0);
      const orbit = () => {
        const u = S2.t - t0, a = yaw0 + lerp2(a0, side * -1.62, ss2(0, 7, u)) + Math.sin(u * 0.17) * 0.2 * ss2(6, 10, u), R6 = lerp2(6.4, 5, ss2(2, 8, u)) + Math.sin(u * 0.3) * 0.6, y = 1.38 + 0.16 * Math.sin(u * 0.24 - 0.4), f = V8(Math.sin(H2.yaw), 0, Math.cos(H2.yaw));
        const c = V8(H2.p.x, H2.p.y + H2.lift + 1.28, H2.p.z).addScaledVector(f, 0.25);
        return { p: V8(c.x + Math.sin(a) * R6, c.y - 1.28 + y, c.z + Math.cos(a) * R6), l: c, f: S2.wide ? 42 : 48 };
      };
      S2.wait(0.9).then(() => S2.shot(orbit, 4.4));
      S2.tween(3.4, (k) => {
        U.uSpace.value = k;
        U.uNeb.value = k;
      });
      H2.free = true;
      S2.str.visible = true;
      const sk0 = S2.skyV;
      this.tick = (dt) => {
        const v = this.spd || 0;
        S2.su.uD.value += v * dt * 1.6;
        S2.su.uL.value = v * 0.16;
        H2.lift = 0.5 * ss2(2, 5, S2.t - t0) * (1 + 0.5 * Math.sin((S2.t - t0) * 0.8)) * (this.spdK ?? 1);
        S2.skyA += dt * 0.012 * (v / 10);
      };
      S2.tween(3.5, (k) => {
        this.spd = 11 * k;
        S2.su.uA.value = k;
        H2.air.set(-Math.sin(H2.yaw) * 8.5 * k, 0.15 * k, -Math.cos(H2.yaw) * 8.5 * k);
        H2.tail = 0.06 * k;
      });
      const diss = this.dissolve(2.9, true);
      await S2.wait(1.1);
      H2.play("run", 0.7, 0.82);
      this.star = true;
      await diss;
      await S2.wait(7.4);
      snd2.lift(0, 3.5);
      S2.shot(this.home, 3.6);
      S2.tween(3.8, (k) => {
        this.spd = 11 * (1 - k);
        S2.su.uA.value = 1 - k;
        H2.air.multiplyScalar(1 - k * 0.12);
        this.spdK = 1 - k;
      });
      await S2.wait(1.5);
      S2.tween(3, (k) => {
        U.uSpace.value = 1 - k;
        U.uNeb.value = 1 - k;
      });
      S2.tween(3.2, (k) => H2.u.uStar.value = 1 - k);
      const d2 = this.dissolve(2.9, false);
      await S2.wait(0.8);
      H2.play("trot", 0.6, 0.8);
      this.star = false;
      await S2.wait(1.1);
      H2.play("walk", 0.6, 0.6);
      await d2;
      H2.play("idle", 0.7);
      H2.air.set(0, 0, 0);
      H2.free = false;
      S2.str.visible = false;
      this.tick = null;
      H2.lift = 0;
      this.spd = 0;
      this.spdK = 1;
      H2.tail = 0;
      await S2.wait(0.6);
    },
    async constellation() {
      const { S: S2, H: H2, snd: snd2 } = this, mz = Math.atan2(S2.moonDir.x, S2.moonDir.z), dm = wrap(this.vy - mz), y = Math.abs(dm) < 0.52 ? mz + (dm < 0 ? -0.52 : 0.52) : this.vy, el = S2.wide ? 0.44 : 0.5, D = 60, dir = V8(Math.sin(y) * Math.cos(el), Math.sin(el), Math.cos(y) * Math.cos(el)), sc = S2.wide ? 14 : 11, M = new T14.Matrix4(), basis = new T14.Matrix4().lookAt(V8(), dir, V8(0, 1, 0)), o = this.home().p.clone();
      const R6 = new T14.Matrix4().makeRotationY(-1.36);
      M.copy(basis).multiply(R6).multiply(new T14.Matrix4().makeScale(sc, sc, sc)).multiply(new T14.Matrix4().makeTranslation(0, -1.05, -0.15));
      M.setPosition(V8().setFromMatrixPosition(M).addScaledVector(dir, D).add(o));
      H2.conM = M;
      snd2.lift(1, 4);
      this.calm(1);
      H2.pts.visible = H2.cjp.visible = H2.cjl.visible = true;
      S2.tween(3, (k) => U.uPlQ.value = 1 - k);
      S2.tween(1.6, (k) => H2.cu.uA.value = k);
      await S2.wait(0.7);
      S2.tween(2.6, (k) => H2.u.uGone.value = k);
      S2.tween(2.4, (k) => H2.u.uStar.value = k);
      this.ring(0.8);
      await S2.wait(0.9);
      const base = this.home().p.clone();
      S2.shot(() => ({ p: base, l: base.clone().addScaledVector(dir, 10).add(V8(0, S2.wide ? -1.2 : -1.5, 0)), f: S2.wide ? 48 : 52, sway: 0.4 }), 5);
      S2.tween(6.2, (k) => H2.cu.uK.value = k, lin);
      await S2.wait(1.6);
      this.L.drive = true;
      H2.play("trot", 1.2, 0.34);
      H2.poise = 0.8;
      H2.free = true;
      this.mute = true;
      H2.tail = 0.15;
      await S2.wait(2.6);
      S2.tween(3.2, (k) => H2.lu.uA.value = k);
      await S2.wait(8);
      snd2.lift(0, 4);
      S2.tween(4, (k) => U.uPlQ.value = k);
      S2.tween(1.2, (k) => H2.lu.uA.value = 1 - k);
      await S2.wait(0.5);
      S2.shot(this.home, 4.6);
      S2.tween(4.4, (k) => H2.cu.uK.value = 1 - k, lin);
      await S2.wait(1.4);
      H2.play("idle", 0.9);
      H2.free = false;
      H2.tail = 0;
      await S2.wait(1.3);
      this.mute = false;
      S2.tween(1.9, (k) => {
        H2.u.uGone.value = 1 - k;
      });
      S2.tween(2.8, (k) => H2.u.uStar.value = 1 - k);
      await S2.wait(1.7);
      await S2.tween(1, (k) => H2.cu.uA.value = 1 - k);
      H2.cu.uK.value = 0;
      H2.pts.visible = H2.cjp.visible = H2.cjl.visible = false;
      H2.poise = 0;
    },
    async moon() {
      const { S: S2, H: H2, snd: snd2 } = this, dist = 21, yaw = S2.best(this.vy, dist, 0.95, 2.4), m0 = S2.moonDir.clone(), R0 = U.uMoonR.value, R1 = S2.wide ? 0.128 : 0.1;
      snd2.lift(0.6, 4);
      this.calm(1);
      const cp = V8(H2.p.x - Math.sin(yaw) * dist, 0, H2.p.z - Math.cos(yaw) * dist);
      cp.y = Math.max(height(cp.x, cp.z), POND) + 0.95;
      const hy = H2.p.y + 1.5, elv = Math.atan2(hy - cp.y, dist);
      const m1 = V8(Math.sin(yaw), Math.tan(elv + 0.022), Math.cos(yaw)).normalize();
      S2.wind.blow(0.8, 12, -22);
      S2.shot(() => ({ p: cp, l: V8(H2.p.x, H2.p.y + (S2.wide ? 2.35 : 2.2), H2.p.z), f: S2.wide ? 17 : 19, sway: 0.2 }), 6);
      S2.tween(7.2, (k) => {
        S2.moonDir.copy(m0).lerp(m1, k).normalize();
        U.uMoonR.value = lerp2(R0, R1, k);
        U.uMoonI.value = 1 + 0.35 * k;
        U.uSink.value = k;
      });
      S2.wait(2.2).then(() => S2.tween(4.5, (k) => {
        this.lights(k);
        S2.moonK = 1 - 0.4 * k;
        U.uTint.value.set(0.26, 0.3, 0.44, 0.82 * k);
      }));
      await S2.wait(0.8);
      await this.face(yaw + 1.5, 1.4);
      await S2.wait(3.4);
      S2.wind.blow(0.9, 12, -18);
      H2.play("rear", 0.28, 0.6, 0);
      H2.clip.once = true;
      snd2.breath(0.5);
      await S2.wait(4.4);
      H2.play("idle", 0.6);
      this.ring(0.9);
      snd2.step(1, true);
      await S2.wait(1.4);
      this.eyes(V8(cp.x, cp.y + 0.8, cp.z), 0.9);
      await S2.wait(3.2);
      snd2.lift(0, 4);
      S2.tween(6, (k) => {
        S2.moonDir.copy(m1).lerp(m0, k).normalize();
        U.uMoonR.value = lerp2(R1, R0, k);
        U.uMoonI.value = 1.35 - 0.35 * k;
        U.uSink.value = 1 - k;
      });
      S2.tween(4.5, (k) => {
        this.lights(1 - k);
        S2.moonK = 1 - 0.4 * (1 - k);
        U.uTint.value.w = 0.82 * (1 - k);
      });
      this.calm(2);
      S2.shot(this.home, 6);
      await S2.wait(6.1);
    },
    async aurora() {
      const { S: S2, H: H2, snd: snd2 } = this, y = this.vy, t0 = S2.t;
      snd2.lift(1, 4);
      this.calm(1);
      const gy = (h) => ((p) => {
        p.y = Math.max(height(p.x, p.z), POND) + h;
        return p;
      });
      S2.shot(() => ({ p: gy(1)(this.at(-5.4, 1)), l: this.at(0, 0.2, 2.2), f: 48, sway: 0.4 }), 2.8);
      await S2.wait(0.8);
      H2.play("rear", 0.3, 0.72, 0);
      H2.clip.once = true;
      snd2.breath(0.6);
      await S2.wait(3.15);
      this.ring(1.5);
      S2.wind.blow(1, 14, -13);
      snd2.step(1, true);
      H2.play("idle", 0.6);
      this.three(y, 1.2);
      const cf = S2.fill.color.clone(), ch = S2.hemi.color.clone(), gf = new T14.Color("#7fe8bd"), gh = new T14.Color("#6fd3b4"), glow = (k) => {
        S2.fill.color.copy(cf).lerp(gf, 0.2 * k);
        S2.hemi.color.copy(ch).lerp(gh, 0.18 * k);
        U.uTint.value.set(0.34, 0.78, 0.64, 0.3 * k);
      };
      S2.tween(3.4, (k) => {
        U.uAur.value = k;
        S2.drift.uRise.value = k;
        glow(k);
      });
      const v0 = S2.skyV;
      S2.tween(3, (k) => S2.skyV = lerp2(v0, 0.05, k));
      await this.eyes(this.at(14, 3, 10), 0.95, 1.8);
      S2.shot(() => ({ p: gy(1.1)(this.at(-6.6, 0.5)), l: this.at(2, 0, 3.9), f: S2.wide ? 56 : 60, sway: 0.6 }), 5);
      await S2.wait(9.5);
      snd2.lift(0, 4);
      S2.tween(5.2, (k) => glow(1 - k));
      S2.tween(7, (k) => {
        U.uAur.value = 1 - k;
        S2.drift.uRise.value = 1 - k;
        S2.skyV = lerp2(0.05, v0, k);
      });
      S2.shot(this.home, 5);
      await this.calm(1.6);
      await S2.wait(3.6);
    },
    async eye() {
      const { S: S2, H: H2, snd: snd2 } = this, left = Math.sin(this.vy + Math.PI - H2.yaw) > 0, e = V8(), n = V8();
      snd2.lift(1, 5);
      H2.blink = 99;
      const el = left ? H2.eyeL : H2.eyeR;
      H2.look = null;
      const out = () => {
        H2.eyePos(e, left);
        const m = el.matrixWorld.elements;
        n.set(m[0], m[1], m[2]).normalize().multiplyScalar(left ? 1 : -1);
        return e;
      };
      const far = { d: 1 };
      const shot = () => {
        out();
        const d = far.d, p = e.clone().addScaledVector(n, d).add(V8(0, 0.02 * d, 0));
        p.x += Math.sin(H2.yaw) * 0.18 * d;
        p.z += Math.cos(H2.yaw) * 0.18 * d;
        return { p, l: e.clone(), f: 24, sway: 0.05 * d };
      };
      S2.tween(1.5, (k) => H2.lookW *= 1 - k);
      S2.tween(3.5, (k) => H2.u.uEye.value = k);
      S2.shot(shot, 4.2);
      far.d = 0.95;
      await S2.wait(2.4);
      await S2.tween(4.4, (k) => far.d = lerp2(0.95, 0.085, 1 - Math.pow(1 - k, 2.2)), lin);
      const C2 = S2.post.co.uniforms;
      await S2.tween(0.8, (k) => C2.uF.value = k);
      const o = V8(H2.p.x, 60, H2.p.z);
      S2.gal.visible = true;
      S2.gal.position.copy(o);
      S2.gu.uA.value = 1;
      U.uDis.value.set(0, 0, 999, 1);
      H2.group.visible = H2.hairMesh.visible = false;
      U.uSpace.value = 1;
      U.uNeb.value = 0.1;
      const t0 = S2.t;
      const fly = () => {
        const u = S2.t - t0, a = 0.5 + u * 0.075, R6 = 14.5 - 7 * ss2(0, 16, u), y = 8.5 - 4.6 * ss2(0, 14, u);
        return { p: V8(o.x + Math.sin(a) * R6, o.y + y, o.z + Math.cos(a) * R6), l: V8(o.x, o.y - 0.2, o.z), f: S2.wide ? 46 : 54, r: 0.16, sway: 0 };
      };
      S2.shot(fly, 0);
      await S2.tween(1.4, (k) => C2.uF.value = 1 - k);
      await S2.wait(8.6);
      await S2.tween(0.9, (k) => C2.uF.value = k);
      S2.gal.visible = false;
      U.uDis.value.set(0, 0, 0, 1);
      H2.group.visible = H2.hairMesh.visible = true;
      U.uSpace.value = 0;
      U.uNeb.value = 0;
      H2.settleHair(S2.t, S2.wind, 30);
      far.d = 0.085;
      S2.shot(shot, 0);
      snd2.lift(0, 4);
      S2.tween(1.2, (k) => C2.uF.value = 1 - k);
      await S2.tween(2.2, (k) => far.d = lerp2(0.085, 1, k * k));
      H2.blink = 0.2;
      S2.tween(2.4, (k) => H2.u.uEye.value = 1 - k);
      S2.shot(this.home, 4);
      await S2.wait(4);
    },
    // ---- new ones
    async mirror() {
      const { S: S2, H: H2, snd: snd2 } = this, W = S2.water, t0 = S2.t;
      snd2.lift(1, 4);
      this.calm(1.4);
      const lvl = H2.p.y + 0.055;
      W.full.position.set(H2.p.x, lvl, H2.p.z);
      W.u.uA.value = 1;
      W.full.visible = true;
      this.ring(1);
      this.L.drive = true;
      await S2.wait(0.6);
      const d = this.dissolve(4.2, true);
      await S2.wait(0.9);
      S2.tween(4, (k) => {
        U.uSpace.value = 0.72 * k;
        U.uNeb.value = 0.55 * k;
        U.uMoonI.value = 1 - 0.2 * k;
      });
      this.wade = true;
      let v = 0;
      this.tick = (dt) => {
        const s = Math.sin(H2.yaw) * v * dt, c = Math.cos(H2.yaw) * v * dt;
        for (const r of W.rip) {
          r.x -= s;
          r.y -= c;
        }
      };
      const s0 = Math.sin(this.vy - H2.yaw) > 0 ? -1 : 1, a0 = wrap(this.vy + Math.PI - H2.yaw);
      const t1 = S2.t;
      S2.shot(() => {
        const u = S2.t - t1, a = H2.yaw + lerp2(a0, s0 * -1.25, ss2(0, 12, u)), R6 = lerp2(6.8, 8.2, ss2(0, 9, u));
        return { p: V8(H2.p.x + Math.sin(a) * R6, lvl + lerp2(1.5, 0.85, ss2(0, 9, u)), H2.p.z + Math.cos(a) * R6), l: V8(H2.p.x, lvl + 1.02, H2.p.z), f: S2.wide ? 42 : 50, sway: 0.4 };
      }, 3.2);
      await d;
      H2.play("walk", 1.1, 0.62);
      S2.tween(1.6, (k) => v = 1.07 * k);
      await S2.wait(11.5);
      snd2.lift(0, 4);
      S2.tween(1.2, (k) => v = 1.07 * (1 - k));
      H2.play("idle", 1);
      S2.shot(this.home, 4.4);
      S2.tween(3.4, (k) => {
        U.uSpace.value = 0.72 * (1 - k);
        U.uNeb.value = 0.55 * (1 - k);
        U.uMoonI.value = 0.8 + 0.2 * k;
      });
      await S2.wait(1.2);
      this.wade = false;
      await this.dissolve(3.4, false);
      W.full.visible = false;
      this.tick = null;
      await S2.wait(0.4);
    },
    async eclipse() {
      const { S: S2, H: H2, snd: snd2 } = this, dist = 6.9, md = S2.moonDir.clone(), y = Math.atan2(md.x, md.z);
      snd2.lift(0.8, 5);
      this.calm(1);
      const yaw = y + (S2.clear(y, dist) > 3 ? 0.12 : 0), gy = (p) => {
        p.y = Math.max(height(p.x, p.z), POND) + 0.95;
        return p;
      };
      const up = Math.asin(clamp2(md.y, -1, 1));
      S2.shot(() => ({ p: gy(this.at(-dist, 1.3, 0, yaw)), l: this.at(0, 1.1, 1.55 + dist * Math.tan(up) * 0.42, yaw), f: S2.wide ? 46 : 56, sway: 0.3 }), 5.5);
      this.three(yaw, 1.15, 1.8);
      const c0 = S2.moonL.color.clone(), gold = new T14.Color("#d9c6b4");
      S2.tween(7.5, (k) => {
        U.uEclipse.value = k;
        S2.moonL.color.copy(c0).lerp(gold, k);
        this.lights(k * 0.42);
      });
      S2.wind.blow(0.35, 12, -20);
      await S2.wait(4.6);
      this.eyes(this.at(20, 0, 2 + 20 * Math.tan(up), yaw), 0.9, 2.4);
      await S2.wait(3);
      this.ring(0.5);
      await S2.wait(6.5);
      snd2.lift(0, 4);
      S2.tween(5.5, (k) => {
        U.uEclipse.value = 1 - k;
        S2.moonL.color.copy(gold).lerp(c0, k);
        this.lights((1 - k) * 0.42);
      });
      this.calm(2.4);
      S2.shot(this.home, 5.2);
      await S2.wait(5.6);
    },
    async giant() {
      const { S: S2, H: H2, snd: snd2 } = this, yaw = S2.best(this.vy, 8, 1, 1.3);
      snd2.lift(1, 6);
      this.calm(1.2);
      U.uGiantDir.value.set(Math.sin(yaw + 0.1), 0.2, Math.cos(yaw + 0.1)).normalize();
      const gy = (p) => {
        p.y = Math.max(height(p.x, p.z), POND) + 1.05;
        return p;
      };
      S2.shot(() => ({ p: gy(this.at(-8.6, 1.5, 0, yaw)), l: this.at(3, 1.2, 3, yaw), f: S2.wide ? 56 : 62, sway: 0.5 }), 6);
      S2.tween(10, (k) => {
        U.uGiant.value = k;
      });
      const v0 = S2.skyV;
      S2.tween(5, (k) => S2.skyV = lerp2(v0, 0.03, k));
      this.face(yaw + 0.95, 2);
      await S2.wait(4.5);
      this.eyes(this.at(30, 5, 14, yaw), 0.95, 2.6);
      await S2.wait(3.4);
      H2.gesture("nod", 1, 1.6);
      await S2.wait(5.6);
      snd2.lift(0, 5);
      S2.tween(6.5, (k) => {
        U.uGiant.value = 1 - k;
        S2.skyV = lerp2(0.03, v0, k);
      });
      this.calm(2.6);
      S2.shot(this.home, 6);
      await S2.wait(6.2);
    },
    async year() {
      const { S: S2, H: H2, snd: snd2 } = this, A = S2.season, t0 = S2.t, v0 = S2.skyV, y0 = this.vy, sd = S2.clear(y0 + 1.3, 7.4) < S2.clear(y0 - 1.3, 7.4) ? 1 : -1;
      snd2.lift(1, 5);
      this.calm(1.4);
      H2.play("idle", 1);
      S2.tween(4, (k) => {
        U.uTrail.value = k;
        S2.skyV = lerp2(v0, 0.1, k);
      });
      S2.shot(() => {
        const u = S2.t - t0, a = y0 + lerp2(0, sd * 1.15, ss2(0, 8, u)) + sd * 0.35 * ss2(8, 20, u);
        const p = this.at(-7.4, 0, 0, a);
        p.y = Math.max(height(p.x, p.z), POND) + 1.25;
        return { p, l: this.at(1, 0, 2.5, a), f: S2.wide ? 50 : 58, sway: 0.3 };
      }, 5);
      S2.wait(6).then(() => this.eyes(this.at(10, -4, 6), 0.55, 3));
      const key = [[0, [0.42, 0.62, 0.46], 0, 0], [0.2, [0.46, 0.66, 0.42], 0, 1], [0.4, [0.92, 0.74, 0.4], 0, 0.1], [0.57, [0.92, 0.5, 0.27], 0, 0], [0.76, [0.6, 0.7, 0.88], 1, 0], [0.9, [0.48, 0.66, 0.66], 0.4, 0], [1, [0.42, 0.62, 0.46], 0, 0]];
      A.start();
      S2.wind.blow(0.5, 14, -20);
      await S2.tween(18, (k) => {
        let i = 0;
        while (i < key.length - 2 && k > key[i + 1][0]) i++;
        const a = key[i], b = key[i + 1], u = ss2(a[0], b[0], k), f = ss2(0, 0.1, k) * ss2(1, 0.92, k) * 0.8;
        U.uTint.value.set(lerp2(a[1][0], b[1][0], u), lerp2(a[1][1], b[1][1], u), lerp2(a[1][2], b[1][2], u), f);
        U.uSnow.value = lerp2(a[2], b[2], u);
        U.uBloom.value = lerp2(a[3], b[3], u) * 0.7;
        A.set(k);
      }, lin);
      A.stop();
      U.uTint.value.w = U.uSnow.value = U.uBloom.value = 0;
      snd2.lift(0, 4);
      S2.tween(4, (k) => {
        U.uTrail.value = 1 - k;
        S2.skyV = lerp2(0.1, v0, k);
      });
      this.calm(2);
      S2.shot(this.home, 5);
      await S2.wait(5);
    },
    async bloom() {
      const { S: S2, H: H2, snd: snd2 } = this, t0 = S2.t;
      snd2.lift(1, 5);
      this.calm(1.2);
      await H2.gesture("bow", 1, 2);
      this.three(this.vy);
      this.ring(1.4);
      S2.tween(3.4, (k) => U.uBloom.value = k);
      const R6 = S2.rise;
      R6.start(H2.p, this.vy);
      S2.shot(() => {
        const p = this.at(-7.6, 0.6);
        p.y = Math.max(height(p.x, p.z), POND) + 1.3;
        const u = ss2(1, 9, S2.t - t0);
        return { p, l: this.at(2.5, 0, lerp2(1.6, 4.7, u)), f: S2.wide ? lerp2(48, 63, u) : 62, sway: 0.4 };
      }, 5);
      S2.tween(9.5, (k) => R6.u.uK.value = k, lin);
      await S2.wait(4.5);
      this.eyes(this.at(7, 0, 9), 0.9, 3);
      S2.tween(4, (k) => {
        U.uNeb.value = 0.35 * k;
        U.uSpace.value = 0.35 * k;
      });
      await S2.wait(9);
      snd2.lift(0, 5);
      S2.tween(6, (k) => R6.u.uK.value = 1 - k, lin);
      S2.tween(5, (k) => {
        U.uBloom.value = 1 - k;
        U.uNeb.value = 0.35 * (1 - k);
        U.uSpace.value = 0.35 * (1 - k);
      });
      this.calm(2.4);
      S2.shot(this.home, 5.6);
      await S2.wait(5.8);
      await S2.tween(1, (k) => R6.u.uA.value = 1 - k);
      R6.stop();
    },
    async shower() {
      const { S: S2, H: H2, snd: snd2 } = this, yaw = S2.best(H2.yaw + Math.PI, 6.2, 0.8, Math.PI), t0 = S2.t;
      snd2.lift(0.8, 4);
      this.calm(1.2);
      S2.shoot.radiant = V8(Math.sin(yaw) * 0.74, 0.67, Math.cos(yaw) * 0.74);
      S2.tween(3, (k) => S2.shoot.shower = k);
      S2.shot(() => {
        const u = S2.t - t0, a = yaw + 0.22 * ss2(0, 20, u), p = this.at(-5.6, -1.1, 0, a);
        p.y = Math.max(height(p.x, p.z), POND) + 0.62;
        return { p, l: this.at(2, -0.5, 3.5, a), f: S2.wide ? 60 : 68, sway: 0.5 };
      }, 5.2);
      this.face(yaw + Math.PI - 0.55, 1.8);
      await S2.wait(2.8);
      this.eyes(this.at(-4, 9, 9, yaw), 0.8, 2.4);
      const hd = V8();
      this.tick = () => {
        H2.headPos(hd).sub(S2.cam.position).normalize();
        S2.shoot.avoid = { d: hd, r: 0.2 };
      };
      const ball = (az, el, len, w) => {
        const d = (a, e) => V8(Math.sin(yaw + a) * Math.cos(e), Math.sin(e), Math.cos(yaw + a) * Math.cos(e));
        S2.shoot.fire(d(-az, el), d(-az - Math.cos(w) * len, Math.max(0.12, el - Math.sin(w) * len)), { dur: 2.6, bright: 3.2, tail: 0.5, width: 3, train: 1.8, hue: 1 });
        const m0 = S2.moonK, i0 = U.uMoonI.value;
        S2.wait(0.5).then(() => S2.tween(2.2, (k) => {
          const g = Math.sin(Math.PI * Math.pow(k, 0.7));
          S2.moonK = m0 + 0.55 * g;
          U.uMoonI.value = i0 + 0.85 * g;
        }, lin)).then(() => {
          S2.moonK = m0;
          U.uMoonI.value = i0;
        });
        S2.wait(0.4).then(() => snd2.bell && snd2.bell(62, 0.02));
      };
      await S2.wait(1.6);
      ball(-0.12, 0.74, 0.62, 0.42);
      await S2.wait(4.4);
      ball(0.14, 0.7, 0.7, Math.PI - 0.34);
      await S2.wait(4.4);
      ball(-0.06, 0.86, 0.6, 0.16);
      await S2.wait(3.2);
      snd2.lift(0, 4);
      S2.tween(3, (k) => S2.shoot.shower = 1 - k).then(() => {
        S2.shoot.radiant = S2.shoot.avoid = null;
        this.tick = null;
      });
      this.calm(2);
      S2.shot(this.home, 5.4);
      await S2.wait(5.5);
    },
    async herd() {
      const { S: S2, H: H2, snd: snd2 } = this, yaw = S2.best(this.vy, 9, 1.1, 1.4), t0 = S2.t, sd = S2.clear(yaw + 1.15, 8.6) < S2.clear(yaw - 1.15, 8.6) ? 1 : -1;
      snd2.lift(1, 4);
      this.calm(1);
      const gy = (p, h) => {
        p.y = Math.max(height(p.x, p.z), POND) + h;
        return p;
      };
      S2.shot(() => {
        const u = S2.t - t0, a = yaw + sd * 1.05 * ss2(6.5, 14.5, u), d = lerp2(8.4, 10.8, ss2(5, 13, u));
        return { p: gy(this.at(-d, 1.5 * -sd * (1 - ss2(6, 13, u)), 0, a), lerp2(1.35, 1.2, ss2(5, 13, u))), l: this.at(3.4 * (1 - ss2(6, 14, u)), 0.2, 1.5, a), f: S2.wide ? 50 : 60, sway: 0.5 };
      }, 3.6);
      await this.face(yaw + sd * 0.12, 1.5);
      S2.wind.blow(0.9, 14, -16);
      this.hoofs = true;
      S2.herd.start({ heading: yaw, height: (x, z) => Math.max(height(x, z), POND), camera: S2.cam, inner: 2.1, outer: 5, back: 19, ahead: 33, count: 16 });
      S2.tween(2.2, (k) => S2.herd.uA.value = k);
      S2.tween(4, (k) => H2.u.uStar.value = 0.85 * k);
      await S2.wait(3.4);
      this.eyes(this.at(26, 5 * sd, 1.4, yaw), 0.85, 1.6);
      await S2.wait(2.6);
      H2.gesture("toss", 1, 1.3);
      snd2.breath(0.5);
      await S2.wait(6.5);
      H2.play("rear", 0.3, 0.66, 0);
      H2.clip.once = true;
      snd2.breath(0.6);
      await S2.wait(3.6);
      H2.play("idle", 0.7);
      S2.herd.stop();
      this.calm(1.6);
      await S2.wait(1.6);
      S2.tween(3.6, (k) => {
        S2.herd.uA.value = 1 - k;
        H2.u.uStar.value = 0.85 * (1 - k);
      });
      snd2.lift(0, 4);
      this.hoofs = false;
      S2.shot(this.home, 4.6);
      await S2.wait(4.7);
      S2.herd.reset();
    },
    // a straight run with nothing in it: 30 m ahead to leave the ground, 26 m behind to come back to it
    runway(yaw) {
      const { S: S2, H: H2 } = this, sx = Math.sin(yaw), cz = Math.cos(yaw);
      let s = 0;
      for (const h of S2.hits) {
        const dx = h.x - H2.p.x, dz = h.z - H2.p.z, al = dx * sx + dz * cz, si = Math.abs(dx * cz - dz * sx);
        if (al > -30 && al < 42 && si < h.r + 1.3) s += 6;
        else if (al > -34 && al < 75 && si < h.r + 4) s += 1;
      }
      for (let a = -28; a < 32; a += 4) {
        const x = H2.p.x + sx * a, z = H2.p.z + cz * a;
        if (Math.hypot(x, z) > rimR(x, z) - 5) s += 8;
        if (pondE(x, z) < 1.05) s += 5;
      }
      return s;
    },
    async wings() {
      const { S: S2, H: H2, snd: snd2 } = this, y0 = H2.yaw;
      let yaw = this.vy, bs = 1e9;
      for (let k = 0; k < 48; k++) {
        const y = this.vy + k * Math.PI / 24, s = this.runway(y) + 0.3 * Math.abs(wrap(y - this.vy));
        if (s < bs) {
          bs = s;
          yaw = y;
        }
      }
      if (bs > 9) return this.aurora();
      const cx = H2.p.x + Math.sin(yaw) * 10, cz = H2.p.z + Math.cos(yaw) * 10, side = cx * Math.cos(yaw) - cz * Math.sin(yaw) > 0 ? -1 : 1;
      snd2.lift(1, 5);
      this.calm(1);
      await this.face(yaw, 1.4);
      S2.wind.blow(0.8, 10, -14);
      await flight(this, S2, H2, S2.wings, { height: (x, z) => Math.max(height(x, z), Math.hypot(x, z) > rimR(x, z) + 2 ? -9 : POND), side, after: () => {
        const c = S2.cam.position;
        this.L.yaw = Math.atan2(H2.p.x - c.x, H2.p.z - c.z);
        this.L.pitch = 0.02;
        this.L.place();
        snd2.lift(0, 5);
        S2.shot(this.home, 5);
      }, cue: (n) => {
        if (n === "unfold") {
          snd2.breath(0.6);
          snd2.chord();
        }
        if (n === "land") snd2.step(1, true);
      } });
      await S2.wait(0.6);
    }
  };

  // src/quotes.js
  var Q = {
    // ---- the first collection
    sisyphus: ["One must imagine Sisyphus happy.", "Albert Camus", "The Myth of Sisyphus, trans. O’Brien", 0, ["self", "change"]],
    unexamined: ["The unexamined life is not worth living.", "Socrates", "Plato, Apology, 38a, trans. Jowett", 0, ["self", "knowledge"]],
    chaos: ["One must still have chaos in one, to give birth to a dancing star.", "Friedrich Nietzsche", "Thus Spake Zarathustra, Prologue 5, trans. Common", 0, ["self", "sky", "change"]],
    become: ["Become what thou art!", "Friedrich Nietzsche", "Thus Spake Zarathustra, IV, trans. Common", 0, ["self", "change"]],
    morningstar: ["There is more day to dawn. The sun is but a morning star.", "Henry David Thoreau", "Walden, Conclusion", 0, ["light", "sky", "time"]],
    stream: ["Time is but the stream I go a-fishing in.", "Henry David Thoreau", "Walden", 0, ["time", "water"]],
    drummer: ["If a man does not keep pace with his companions, perhaps it is because he hears a different drummer.", "Henry David Thoreau", "Walden, Conclusion", 0, ["self", "solitude"]],
    truth: ["Rather than love, than money, than fame, give me truth.", "Henry David Thoreau", "Walden, Conclusion", 0, ["knowledge", "love"]],
    freeman: ["A free man thinks of death least of all things.", "Baruch Spinoza", "Ethics, IV, Prop. 67, trans. Elwes", 0, ["death", "self"]],
    rare: ["All things excellent are as difficult as they are rare.", "Baruch Spinoza", "Ethics, the last line, trans. Elwes", 0, ["knowledge", "attention"]],
    notevent: ["Death is not an event of life. Death is not lived through.", "Ludwig Wittgenstein", "Tractatus, 6.4311, trans. Ogden", 0, ["death", "time"]],
    departure: ["The hour of departure has arrived, and we go our ways.", "Socrates", "Plato, Apology, 42a, trans. Jowett", 0, ["death", "time", "change"]],
    learning: ["Learning without thought is labour lost; thought without learning is perilous.", "Confucius", "Analects, II.15, trans. Legge", 0, ["knowledge", "attention"]],
    whattime: ["What then is time? If no one asks me, I know.", "Augustine of Hippo", "Confessions, XI.14, trans. Pusey", 0, ["time", "knowledge"]],
    river: ["No one steps into the same river twice.", "Heraclitus", "fragment B91", 1, ["water", "change", "time"]],
    backwards: ["Life can only be understood backwards, but it must be lived forwards.", "Søren Kierkegaard", "his journals, 1843", 1, ["time", "memory", "knowledge"]],
    butterfly: ["I do not know whether I was then a man dreaming I was a butterfly, or whether I am now a butterfly dreaming I am a man.", "Zhuangzi", "Chuang Tzu, ch. 2, trans. Giles", 0, ["dream", "self", "animal"]],
    knowself: ["He who knows other men is discerning; he who knows himself is intelligent.", "Laozi", "Tao Te Ching, 33, trans. Legge", 0, ["self", "knowledge"]],
    step: ["The journey of a thousand li commenced with a single step.", "Laozi", "Tao Te Ching, 64, trans. Legge", 0, ["change", "time"]],
    softest: ["The softest thing in the world dashes against and overcomes the hardest.", "Laozi", "Tao Te Ching, 43, trans. Legge", 0, ["nature", "water", "change"]],
    water: ["The highest excellence is like that of water.", "Laozi", "Tao Te Ching, 8, trans. Legge", 0, ["water", "nature"]],
    muddy: ["Let it be still, and it will gradually become clear.", "Laozi", "on muddy water, Tao Te Ching, 15, trans. Legge", 0, ["silence", "water", "attention"]],
    demandnot: ["Demand not that events should happen as you wish; but wish them to happen as they do happen.", "Epictetus", "Enchiridion, 8, trans. Higginson", 0, ["change", "self"]],
    views: ["Men are disturbed not by things, but by the views which they take of things.", "Epictetus", "Enchiridion, 5, trans. Higginson", 0, ["self", "attention"]],
    wretched: ["Nothing is wretched, but thinking makes it so.", "Boethius", "The Consolation of Philosophy, II, trans. James", 0, ["self", "knowledge"]],
    spaces: ["The eternal silence of these infinite spaces frightens me.", "Blaise Pascal", "Pensées, 206, trans. Trotter", 0, ["silence", "sky", "wonder"]],
    reed: ["Man is but a reed, the most feeble thing in nature; but he is a thinking reed.", "Blaise Pascal", "Pensées, 347, trans. Trotter", 0, ["nature", "self", "knowledge"]],
    heart: ["The heart has its reasons, which reason does not know.", "Blaise Pascal", "Pensées, 277, trans. Trotter", 0, ["love", "knowledge"]],
    chamber: ["All the unhappiness of men arises from one single fact, that they cannot stay quietly in their own chamber.", "Blaise Pascal", "Pensées, 139, trans. Trotter", 0, ["solitude", "silence"]],
    whole: ["For love is the desire of the whole, and the pursuit of the whole is called love.", "Aristophanes", "in Plato, Symposium, trans. Jowett", 0, ["love"]],
    attention: ["Attention is the rarest and purest form of generosity.", "Simone Weil", "letter to Joë Bousquet, 1942", 0, ["attention", "love"]],
    wonder: ["Wonder is the feeling of a philosopher, and philosophy begins in wonder.", "Socrates", "Plato, Theaetetus, 155d, trans. Jowett", 0, ["wonder", "knowledge"]],
    swallow: ["One swallow or one fine day does not make a spring.", "Aristotle", "Nicomachean Ethics, I.7, trans. Peters", 0, ["nature", "animal", "time"]],
    something: ["Why does something exist rather than nothing?", "Gottfried Wilhelm Leibniz", "Principles of Nature and Grace, 7, trans. Latta", 0, ["wonder", "knowledge"]],
    fromnothing: ["Nothing from nothing ever yet was born.", "Lucretius", "On the Nature of Things, I, trans. Leonard", 0, ["nature", "change"]],
    starry: ["The starry heavens above and the moral law within.", "Immanuel Kant", "Critique of Practical Reason, Conclusion, trans. Abbott", 0, ["sky", "wonder", "self"]],
    trust: ["Trust thyself: every heart vibrates to that iron string.", "Ralph Waldo Emerson", "Self-Reliance", 0, ["self"]],
    ubuntu: ["I am because we are; and since we are, therefore I am.", "John Mbiti", "African Religions and Philosophy, ch. 10", 0, ["self", "love"]],
    whitehorse: ["A white horse is not a horse.", "Gongsun Long", "White Horse Dialogue", 0, ["animal", "knowledge"]],
    horsegods: ["If horses had hands, horses would draw their gods in the likeness of horses.", "Xenophanes", "fragment B15", 1, ["animal", "self", "knowledge"]],
    hoofs: ["Horses can with their hoofs tread on the hoarfrost and snow.", "Zhuangzi", "Horses’ Hoofs, trans. Legge", 0, ["animal", "nature"]],
    afterrace: ["As a horse after a race, look not for applause and commendation.", "Marcus Aurelius", "Meditations, V.6", 1, ["animal", "self"]],
    handsome: ["If a horse should be elated, and say, ‘I am handsome,’ it might be endurable.", "Epictetus", "Enchiridion, 6, trans. Higginson", 0, ["animal", "self"]],
    darius: ["Darius, aided by the excellence of his horse, got possession of the kingdom of Persia.", "Herodotus", "Histories, III.88", 1, ["animal", "change"]],
    // ---- added in v3
    r1l0_heraclitus_soul: ["You will not find the boundaries of soul by travelling in any direction, so deep is the measure of it.", "Heraclitus", "fragment 71, trans. Burnet", 0, ["self", "knowledge"]],
    r1l0_marcus_stars: ["Look round at the courses of the stars, as if thou wert going along with them.", "Marcus Aurelius", "Meditations, VII.47, trans. Long", 0, ["sky", "attention"]],
    r1l0_marcus_forget: ["Near is thy forgetfulness of all things; and near the forgetfulness of thee by all.", "Marcus Aurelius", "Meditations, VII.21, trans. Long", 0, ["death", "memory"]],
    r1l0_seneca_dieeveryday: ["We do not suddenly fall on death, but advance towards it by slight degrees; we die every day.", "Seneca", "Letters to Lucilius, 24, trans. Gummere", 0, ["death", "time"]],
    r1l0_montaigne_cat: ["When I play with my cat who knows whether I do not make her more sport than she makes me?", "Michel de Montaigne", "Essays, II.12, trans. Cotton", 0, ["animal", "self"]],
    r1l0_augustine_palaces: ["I come to the fields and spacious palaces of my memory, where are the treasures of innumerable images.", "Augustine of Hippo", "Confessions, X.8, trans. Pusey", 0, ["memory"]],
    r1l0_augustine_riddle: ["I became a great riddle to myself, and I asked my soul, why she was so sad.", "Augustine of Hippo", "Confessions, IV.4, trans. Pusey", 0, ["self"]],
    r1l0_hume_catchmyself: ["I never can catch myself at any time without a perception, and never can observe any thing but the perception.", "David Hume", "A Treatise of Human Nature, I.4.6", 0, ["self", "attention"]],
    r1l0_zhuangzi_mirror: ["The perfect man employs his mind as a mirror. It grasps nothing: it refuses nothing. It receives, but does not keep.", "Zhuangzi", "Chuang Tzu, ch. 7, trans. Giles", 0, ["attention", "self"]],
    r1l0_zhuangzi_delusion: ["How do I know that love of life is not a delusion after all?", "Zhuangzi", "Chuang Tzu, ch. 2, trans. Giles", 0, ["death", "knowledge"]],
    r1l0_kabir_fish: ["I laugh when I hear that the fish in the water is thirsty.", "Kabir", "Songs of Kabir, 43, trans. Tagore", 0, ["water", "animal", "self"]],
    r1l0_dogen_oneside: ["When one side is illuminated, the other side remains in darkness.", "Dōgen", "Shōbōgenzō, Genjōkōan, trans. Tanahashi", 0, ["light", "knowledge"]],
    r1l0_browne_flame: ["Life is a pure flame, and we live by an invisible sun within us.", "Thomas Browne", "Urn-Burial, ch. 5", 0, ["light", "self"]],
    r1l1_whitman_silence: ["In the mystical moist night-air, and from time to time, / Look’d up in perfect silence at the stars.", "Walt Whitman", "When I Heard the Learn’d Astronomer", 0, ["silence", "sky"]],
    r1l1_dickinson_brain: ["The brain is wider than the sky, / For, put them side by side, / The one the other will include / With ease, and you beside.", "Emily Dickinson", "The Brain", 0, ["self", "sky"]],
    r1l1_dickinson_slant: ["There’s a certain slant of light, / On winter afternoons, / That oppresses, like the weight / Of cathedral tunes.", "Emily Dickinson", "There’s a certain slant of light", 0, ["light"]],
    r1l1_blake_eternity: ["Eternity is in love with the productions of time.", "William Blake", "Proverbs of Hell", 0, ["time", "love"]],
    r1l1_keats_sparrow: ["If a Sparrow come before my Window, I take part in its existence and pick about the gravel.", "John Keats", "letter to Benjamin Bailey, 1817", 0, ["animal", "attention"]],
    r1l1_hopkins_mountains: ["O the mind, mind has mountains; cliffs of fall / Frightful, sheer, no-man-fathomed.", "Gerard Manley Hopkins", "No worst, there is none", 0, ["self"]],
    r1l1_tagore_road: ["I am like the road in the night listening to the footfalls of its memories in silence.", "Rabindranath Tagore", "Stray Birds, 182", 0, ["memory", "silence"]],
    r1l1_tagore_lamp: ["The night’s silence, like a deep lamp, is burning with the light of its milky way.", "Rabindranath Tagore", "Stray Birds, 251", 0, ["silence", "sky"]],
    r1l1_kabir_moon: ["The moon shines in my body, but my blind eyes cannot see it: / The moon is within me, and so is the sun.", "Kabir", "Songs of Kabir, 6, trans. Tagore", 0, ["sky", "self"]],
    r1l1_sappho_pleiades: ["The moon has set, and the Pleiades; it is midnight, the time is going by, and I sleep alone.", "Sappho", "fragment 52, trans. Wharton", 0, ["solitude", "time", "sky"]],
    r1l1_dante_love: ["The Love which moves the sun and the other stars.", "Dante Alighieri", "Paradiso, XXXIII, trans. Longfellow", 0, ["love", "sky"]],
    r1l1_leopardi_shipwreck: ["Thus wandering my thought in this immensity / Is drowned; and sweet to me is shipwreck on this sea.", "Giacomo Leopardi", "The Infinite, trans. Townsend", 0, ["self", "wonder"]],
    r1l1_bai_juyi_moonsteps: ["Alone drinking, alone singing my songs / I do not notice that the moon is level with the steps.", "Bai Juyi", "Planting Flowers on the Eastern Embankment, trans. Waley", 0, ["solitude", "time", "attention"]],
    r1l1_yangdi_wave: ["Suddenly a wave carries the moon away / And the tidal water comes with its freight of stars.", "Emperor Yang of Sui", "Flowers and Moonlight on the Spring River, trans. Waley", 0, ["water", "sky"]],
    r1l1_tzuyeh_moonlight: ["All night I could not sleep / Because of the moonlight on my bed. / I kept on hearing a voice calling: / Out of Nowhere, Nothing answered ‘yes.’", "Lady Midnight (Zi Ye)", "Tzŭ-yeh Songs, 2, trans. Waley", 0, ["silence", "sky", "solitude"]],
    r1l1_mandelstam_windowglass: ["My breath, my warmth lay already down / On the window glass of eternity.", "Osip Mandelstam", "Stone, 1909, trans. Smirnov", 0, ["time", "self"]],
    r1l1_akhmatova_whitestone: ["Like a white stone deep in a draw-well lying, / As hard and clear, a memory lies in me.", "Anna Akhmatova", "Like a White Stone, trans. Deutsch and Yarmolinsky", 0, ["memory", "water"]],
    r1l1_rilke_whoeverdies: ["Whoever dies somewhere in the world / Dies without cause in the world / Looks at me.", "Rainer Maria Rilke", "Silent Hour, trans. Lemont", 0, ["death"]],
    r1l1_pessoa_stars: ["Shall that of me that now contains the stars / Be by the very contained stars survived?", "Fernando Pessoa", "35 Sonnets, VII", 0, ["death", "sky", "self"]],
    r1l1_pessoa_heartasleep: ["As to a child, I talked my heart asleep / With empty promise of the coming day.", "Fernando Pessoa", "35 Sonnets, X", 0, ["self"]],
    r1l1_basho_journey: ["On a journey, ill, / and over fields all withered, dreams / go wandering still.", "Matsuo Bashō", "death poem, 1694, trans. Henderson", 0, ["death", "dream"]],
    "r1l2_wisdom-woe": ["There is a wisdom that is woe; but there is a woe that is madness.", "Herman Melville", "Moby-Dick, ch. 96", 0, ["knowledge"]],
    "r1l2_too-conscious": ["I swear, gentlemen, that to be too conscious is an illness—a real thorough-going illness.", "Fyodor Dostoevsky", "Notes from Underground, I.2, trans. Garnett", 0, ["self", "attention"]],
    "r1l2_whole-moment": ["My God, a whole moment of happiness! Is that too little for the whole of a man’s life?", "Fyodor Dostoevsky", "White Nights, trans. Garnett", 0, ["time", "love"]],
    "r1l2_smell-and-taste": ["The smell and taste of things remain poised a long time, like souls.", "Marcel Proust", "Swann’s Way, trans. Scott Moncrieff", 0, ["memory"]],
    "r1l2_fugitive-years": ["Remembrance of a particular form is but regret for a particular moment; and houses, roads, avenues are as fugitive, alas, as the years.", "Marcel Proust", "Swann’s Way, trans. Scott Moncrieff", 0, ["memory", "time"]],
    "r1l2_other-side-of-silence": ["It would be like hearing the grass grow and the squirrel’s heart beat, and we should die of that roar which lies on the other side of silence.", "George Eliot", "Middlemarch, ch. 20", 0, ["silence", "attention"]],
    "r1l2_no-time": ["Did you too learn that secret from the river: that there is no time?", "Hermann Hesse", "Siddhartha, The Ferryman", 0, ["time", "water"]],
    "r1l2_cracked-kettle": ["Human speech is like a cracked tin kettle, on which we hammer out tunes to make bears dance when we long to move the stars.", "Gustave Flaubert", "Madame Bovary, II.12, trans. Marx-Aveling", 0, ["self", "sky"]],
    "r1l2_live-as-we-dream": ["We live, as we dream—alone.", "Joseph Conrad", "Heart of Darkness", 0, ["solitude", "dream"]],
    "r1l2_profound-secret": ["Every human creature is constituted to be that profound secret and mystery to every other.", "Charles Dickens", "A Tale of Two Cities, I.3", 0, ["solitude", "self"]],
    "r1l2_monster-miracle": ["I have never seen greater monster or miracle in the world than myself.", "Michel de Montaigne", "Essays, III.11, trans. Cotton", 0, ["self", "wonder"]],
    "r1l2_cover-of-night": ["Every man had his real, most interesting life under the cover of secrecy and under the cover of night.", "Anton Chekhov", "The Lady with the Dog, trans. Garnett", 0, ["solitude", "self"]],
    "r1l2_far-out-to-sea": ["She had a perpetual sense, as she watched the taxi cabs, of being out, out, far out to sea and alone.", "Virginia Woolf", "Mrs Dalloway", 0, ["solitude", "water"]],
    "r1l2_snow-falling-faintly": ["He heard the snow falling faintly through the universe and faintly falling, like the descent of their last end, upon all the living and the dead.", "James Joyce", "The Dead", 0, ["death", "silence"]],
    "r1l2_patterns-of-shadows": ["We find beauty not in the thing itself but in the patterns of shadows, the light and the darkness, that one thing against another creates.", "Jun'ichirō Tanizaki", "In Praise of Shadows, trans. Harper and Seidensticker", 0, ["light"]],
    r1l3_leonardo_river_time: ["The water you touch in a river is the last of that which has passed, and the first of that which is coming. Thus it is with time present.", "Leonardo da Vinci", "Notebooks, §1174, trans. Richter", 0, ["time", "water"]],
    r1l3_leonardo_midnight: ["Every object we see will appear larger at midnight than at midday, and larger in the morning than at midday.", "Leonardo da Vinci", "Notebooks, §31, trans. Richter", 0, ["attention", "light"]],
    r1l3_poincare_gleam: ["Thought is only a gleam in the midst of a long night. But it is this gleam which is everything.", "Henri Poincaré", "The Value of Science, trans. Halsted", 0, ["light", "knowledge"]],
    r1l3_poincare_space_word: ["Space is only a word that we have believed a thing.", "Henri Poincaré", "Science and Hypothesis, trans. Halsted", 0, ["knowledge"]],
    r1l3_kandinsky_white_nothingness: ["White has the appeal of the nothingness that is before birth, of the world in the ice age.", "Wassily Kandinsky", "Concerning the Spiritual in Art, trans. Sadler", 0, ["silence", "time"]],
    r1l3_beethoven_shepherds_pipe: ["How great was the humiliation when one who stood beside me heard the distant sound of a shepherd’s pipe, and I heard nothing.", "Ludwig van Beethoven", "Heiligenstadt Testament, trans. Krehbiel", 0, ["silence", "solitude"]],
    r1l3_okakura_moon_frosted_grass: ["It is autumn; in the desert night, sharp like a sword gleams the moon upon the frosted grass.", "Kakuzo Okakura", "The Book of Tea", 0, ["sky", "nature"]],
    r1l3_klee_dead_and_unborn: ["I cannot be grasped in the here and now, for I live just as well with the dead as with the unborn.", "Paul Klee", "his epitaph", 0, ["death", "self", "time"]],
    r2l0_wittgenstein_mystical: ["Not how the world is, is the mystical, but that it is.", "Ludwig Wittgenstein", "Tractatus, 6.44, trans. Ogden", 0, ["wonder", "knowledge"]],
    r2l0_seneca_waterclock: ["It is not the last drop that empties the water-clock, but all that which previously has flowed out.", "Seneca", "Letters to Lucilius, 24, trans. Gummere", 0, ["time", "death", "water"]],
    r2l0_heraclitus_sleepers: ["The waking have one common world, but the sleeping turn aside each into a world of his own.", "Heraclitus", "fragment 95, trans. Burnet", 0, ["dream", "solitude"]],
    r2l0_ibnarabi_gazelles: ["My heart has become capable of every form: it is a pasture for gazelles and a convent for Christian monks.", "Ibn Arabi", "Tarjumān al-Ashwāq, XI, trans. Nicholson", 0, ["love", "animal", "self"]],
    r2l0_traherne_sea_veins: ["You never enjoy the world aright, till the Sea itself floweth in your veins, till you are clothed with the heavens, and crowned with the stars.", "Thomas Traherne", "Centuries of Meditations, I.29", 0, ["sky", "water", "wonder"]],
    r2l0_bergson_register: ["Wherever anything lives, there is, open somewhere, a register in which time is being inscribed.", "Henri Bergson", "Creative Evolution, ch. 1, trans. Mitchell", 0, ["time", "nature"]],
    r2l0_eckhart_same_eye: ["The eye wherein I see God is the same eye wherein God sees me; my eye and God’s eye are one eye.", "Meister Eckhart", "Sermon 96, trans. Evans", 0, ["attention", "self", "love"]],
    r2l0_pascal_hope_to_live: ["So we never live, but we hope to live; and, as we are always preparing to be happy, it is inevitable we should never be so.", "Blaise Pascal", "Pensées, 172, trans. Trotter", 0, ["time", "self"]],
    r2l0_plotinus_sunlike: ["Never did eye see the sun unless it had first become sunlike.", "Plotinus", "Enneads, I.6.9, trans. MacKenna", 0, ["light", "sky", "self"]],
    r2l1_keats_posthumous: ["I have an habitual feeling of my real life having passed, and that I am leading a posthumous existence.", "John Keats", "letter to Charles Brown, 1820", 0, ["death", "self", "time"]],
    r2l1_dickinson_thirst: ["Water is taught by thirst; / Land, by the oceans passed.", "Emily Dickinson", "Water is taught by thirst", 0, ["water", "knowledge"]],
    r2l1_neruda_train: ["Is there anything in the world sadder / than a train standing in the rain?", "Pablo Neruda", "The Book of Questions, III, trans. O’Daly", 0, ["solitude", "water", "silence"]],
    r2l1_lorca_cordoba: ["Even though I know the pathways / I never shall arrive at Córdoba.", "Federico García Lorca", "Canción de jinete", 0, ["death", "solitude"]],
    r2l1_celan_songs: ["There are / still songs to sing beyond / humankind.", "Paul Celan", "Threadsuns, trans. Felstiner", 0, ["silence", "wonder"]],
    r2l1_mandelstam_body: ["I’m given a body—what to do with it?", "Osip Mandelstam", "Stone, 1909, trans. Smirnov", 0, ["self", "wonder"]],
    r2l1_machado_beehive: ["Last night, as I was sleeping, / I dreamt—marvelous error!— / that I had a beehive / here inside my heart.", "Antonio Machado", "Last night as I was sleeping, trans. Bly", 0, ["dream", "love"]],
    r2l1_porchia_given: ["I know what I have given you. I do not know what you have received.", "Antonio Porchia", "Voices, trans. Merwin", 0, ["love", "solitude"]],
    r2l1_kafka_cage: ["A cage went in search of a bird.", "Franz Kafka", "Zürau Aphorisms, 16, trans. Muir", 0, ["animal", "self"]],
    r2l1_transtromer_comet: ["‘My life.’ Thinking these words, I see before me a streak of light. On closer inspection it has the form of a comet.", "Tomas Tranströmer", "Memories Look at Me, trans. Fulton", 0, ["self", "light", "time"]],
    r2l2_tolstoy_ivan: ["Ivan Ilych’s life had been most simple and most ordinary and therefore most terrible.", "Leo Tolstoy", "The Death of Ivan Ilych, ch. 2, trans. Maude", 0, ["death", "time"]],
    r2l2_tolstoy_myhorse: ["To say my horse in reference to me, a live horse, seemed to me as strange as to say, my earth, my atmosphere, my water.", "Leo Tolstoy", "Kholstomer, trans. Dole", 0, ["animal", "nature"]],
    r2l2_chekhov_dog: ["The dog walked in the street and was ashamed of its crooked legs.", "Anton Chekhov", "Note-Book, trans. Koteliansky and Woolf", 0, ["animal", "self"]],
    r2l2_hawthorne_echo: ["Echo is the voice of a reflection in a mirror.", "Nathaniel Hawthorne", "American Note-Books", 0, ["silence", "wonder"]],
    r2l2_hearn_dead: ["The dead die never utterly. They sleep in the darkest cells of tired hearts and busy brains.", "Lafcadio Hearn", "Kokoro, A Street Singer", 0, ["death", "memory"]],
    r2l3_leonardo_helen: ["Helen, when she looked in her mirror, seeing the withered wrinkles made in her face by old age, wept and wondered why she had twice been carried away.", "Leonardo da Vinci", "Notebooks, §1163, trans. Richter", 0, ["time", "memory", "change"]],
    r2l3_sarashina_frozen: ["In my dreams the tears of that cold night are still frozen.", "Lady Sarashina", "Sarashina Diary, trans. Omori and Doi", 0, ["dream", "memory", "time"]],
    r2l3_vangogh_train: ["Just as we take the train to go to Tarascon or Rouen, we take death to go to a star.", "Vincent van Gogh", "letter 638 to Theo", 0, ["death", "sky"]],
    r3l1_ecclesiastes_rivers: ["All the rivers run into the sea; yet the sea is not full; unto the place from whence the rivers come, thither they return again.", "Ecclesiastes", "Ecclesiastes 1:7, King James Version", 0, ["water", "time", "change"]],
    r3l1_job_pleiades: ["Canst thou bind the sweet influences of Pleiades, or loose the bands of Orion?", "Book of Job", "Job 38:31, King James Version", 0, ["sky", "wonder", "knowledge"]],
    r3l1_job_horse_thunder: ["Hast thou given the horse strength? hast thou clothed his neck with thunder?", "Book of Job", "Job 39:19, King James Version", 0, ["animal", "wonder"]],
    r3l1_song_heart_waketh: ["I sleep, but my heart waketh.", "Song of Songs", "Song of Solomon 5:2, King James Version", 0, ["dream", "love", "self"]],
    r3l1_rigveda_perhaps_knows_not: ["Whose eye controls this world in highest heaven, he verily knows it, or perhaps he knows not.", "Rig Veda", "X.129, trans. Griffith", 0, ["knowledge", "sky", "wonder"]],
    r3l1_katha_sun_not_shine: ["The sun does not shine there, nor the moon, nor the stars; nor do these lightnings shine there, much less this fire.", "Katha Upanishad", "Katha Upanishad, V.15, trans. Paramananda", 0, ["light", "sky", "silence"]],
    r3l1_hafez_angels_tavern: ["Last night I dreamed that angels stood without / The tavern door, and knocked in vain, and wept.", "Hafez", "Divan, XXXIV, trans. Bell", 0, ["dream", "wonder"]],
    r3l1_maarri_tread_lightly: ["Tread lightly, for the mighty that have been / Might now be breathing in the dust unseen.", "Abu’l-Ala al-Ma’arri", "Luzumiyat, XVIII, trans. Rihani", 0, ["death", "nature"]],
    r3l1_bhartrhari_time_did_not_fly: ["Time did not fly, yet we are gone.", "Bhartrhari", "Verses on Renunciation, 7, trans. Vivekananda", 0, ["time", "death", "self"]],
    r3l2_sei_moonlit_river: ["I love to cross a river in very bright moonlight and see the trampled water fly up in chips of crystal under the oxen’s feet.", "Sei Shōnagon", "The Pillow-Book, trans. Waley", 0, ["water", "light", "animal"]],
    r3l2_kenko_full_bloom: ["Are we only to look at flowers in full bloom, at the moon when clear?", "Yoshida Kenkō", "Tsuredzure Gusa, 137, trans. Sansom", 0, ["attention", "nature", "change"]],
    r3l2_wangwei_moonlight_waves: ["When night was far advanced, I mounted Hua-tzü’s Hill and saw the moonlight tossed up and thrown down by the jostling waves of Wang River.", "Wang Wei", "letter to P’ei Ti, trans. Waley", 0, ["light", "water", "sky"]],
    r3l2_wangwei_distant_bell: ["The sound of villagers grinding their corn at night filled the gaps between the slow chiming of a distant bell.", "Wang Wei", "letter to P’ei Ti, trans. Waley", 0, ["silence", "attention"]],
    r3l2_komachi_dream: ["Thinking about him / I slept, only to have him / Appear before me— / Had I known it was a dream / I should never have wakened.", "Ono no Komachi", "Kokinshū, trans. Keene", 0, ["dream", "love"]],
    r3l3_szymborska_grain: ["We call it a grain of sand, / but it calls itself neither grain nor sand.", "Wisława Szymborska", "View with a Grain of Sand, trans. Barańczak and Cavanagh", 0, ["knowledge", "nature", "silence"]],
    r3l3_szymborska_lakeview: ["The window has a wonderful view of a lake, / but the view doesn’t view itself.", "Wisława Szymborska", "View with a Grain of Sand, trans. Barańczak and Cavanagh", 0, ["attention", "water", "self"]],
    r3l3_sebald_deadreturning: ["And so they are ever returning to us, the dead.", "W. G. Sebald", "The Emigrants, I, trans. Hulse", 0, ["death", "memory"]],
    r3l3_sebald_annihilation: ["On every new thing there lies already the shadow of annihilation.", "W. G. Sebald", "The Rings of Saturn, I, trans. Hulse", 0, ["change", "death", "time"]],
    r3l3_chekhov_eternalsleep: ["The monotonous hollow sound of the sea rising up from below, spoke of the peace, of the eternal sleep awaiting us.", "Anton Chekhov", "The Lady with the Dog, II, trans. Garnett", 0, ["water", "death", "silence"]],
    r3l3_schulz_thinpaper: ["Reality is as thin as paper and betrays with all its cracks its imitative character.", "Bruno Schulz", "The Street of Crocodiles, trans. Wieniewska", 0, ["dream", "knowledge"]],
    r3l3_calvino_pastnotknown: ["Arriving at each new city, the traveler finds again a past of his that he did not know he had.", "Italo Calvino", "Invisible Cities, II, trans. Weaver", 0, ["memory", "self"]],
    r3l3_carson_yearrepeat: ["Perhaps the hardest thing about losing a lover is / to watch the year repeat its days.", "Anne Carson", "The Glass Essay", 0, ["love", "time", "memory"]],
    r3l3_bishop_fishhouses: ["It is like what we imagine knowledge to be: / dark, salt, clear, moving, utterly free", "Elizabeth Bishop", "At the Fishhouses", 0, ["knowledge", "water"]]
  };
  var FILM_THEMES = {
    gallop: ["change", "light", "animal"],
    constellation: ["sky", "wonder", "knowledge"],
    moon: ["light", "solitude", "sky"],
    aurora: ["light", "wonder", "change"],
    eye: ["self", "attention", "animal"],
    mirror: ["self", "water", "silence"],
    eclipse: ["death", "time"],
    giant: ["wonder", "sky", "time"],
    year: ["time", "change", "nature"],
    bloom: ["light", "love", "nature"],
    shower: ["sky", "change", "wonder"],
    herd: ["memory", "animal", "time"],
    wings: ["dream", "wonder", "animal"],
    butterfly: ["dream", "self"]
  };
  var TIER2 = ["sisyphus", "unexamined", "become", "drummer", "rare", "learning", "river", "backwards", "step", "softest", "demandnot", "heart", "wonder", "trust"];
  var CLUSTERS = {
    river: ["river", "stream", "r1l3_leonardo_river_time", "r1l2_no-time", "r3l1_ecclesiastes_rivers"],
    moon: ["r1l1_kabir_moon", "r1l1_sappho_pleiades", "r1l1_bai_juyi_moonsteps", "r1l1_yangdi_wave", "r1l1_tzuyeh_moonlight", "r1l3_okakura_moon_frosted_grass", "r3l1_katha_sun_not_shine", "r3l2_sei_moonlit_river", "r3l2_kenko_full_bloom", "r3l2_wangwei_moonlight_waves"],
    stars: ["chaos", "morningstar", "starry", "r1l0_marcus_stars", "r1l1_whitman_silence", "r1l1_dante_love", "r1l1_yangdi_wave", "r1l1_pessoa_stars", "r1l2_cracked-kettle", "r2l0_traherne_sea_veins", "r2l3_vangogh_train", "r3l1_katha_sun_not_shine"],
    dream: ["butterfly", "r1l1_basho_journey", "r1l2_live-as-we-dream", "r2l0_heraclitus_sleepers", "r2l1_machado_beehive", "r2l3_sarashina_frozen", "r3l1_song_heart_waketh", "r3l1_hafez_angels_tavern", "r3l2_komachi_dream", "r3l3_schulz_thinpaper"],
    death: ["freeman", "notevent", "departure", "r1l0_marcus_forget", "r1l0_seneca_dieeveryday", "r1l0_zhuangzi_delusion", "r1l1_rilke_whoeverdies", "r1l1_pessoa_stars", "r1l1_basho_journey", "r1l2_snow-falling-faintly", "r1l3_klee_dead_and_unborn", "r2l0_seneca_waterclock", "r2l1_keats_posthumous", "r2l1_lorca_cordoba", "r2l2_tolstoy_ivan", "r2l2_hearn_dead", "r2l3_vangogh_train", "r3l1_maarri_tread_lightly", "r3l1_bhartrhari_time_did_not_fly", "r3l3_sebald_deadreturning", "r3l3_sebald_annihilation", "r3l3_chekhov_eternalsleep"],
    thirst: ["r1l0_kabir_fish", "r2l1_dickinson_thirst"]
  };
  var T22 = new Set(TIER2);
  var RESERVE = 5;
  var clustersOf = (id) => Object.keys(CLUSTERS).filter((c) => CLUSTERS[c].includes(id));
  function pickQuote(film, state, rand = Math.random) {
    const ids = Object.keys(Q), want = FILM_THEMES[film] || [];
    if (!Array.isArray(state.seen)) state.seen = [];
    let seen = new Set(state.seen.filter((i) => i in Q));
    if (seen.size >= ids.length) seen = /* @__PURE__ */ new Set();
    const unseen = ids.filter((i) => !seen.has(i));
    const u2 = unseen.filter((i) => T22.has(i)).length, u1 = unseen.length - u2;
    const only2 = u2 > 0 && u1 - RESERVE <= u2 - 1;
    const allow2 = only2 || seen.size >= ids.length / 4;
    let cand = unseen.filter((i) => T22.has(i) ? allow2 : !only2);
    const lastC = state.last in Q ? clustersOf(state.last) : [];
    const free = cand.filter((i) => !clustersOf(i).some((c) => lastC.includes(c)));
    if (free.length) cand = free;
    let best = -1, pool = [];
    for (const id2 of cand) {
      const s = 2 * Q[id2][4].reduce((n, t) => n + want.includes(t), 0) + !T22.has(id2);
      if (s > best) {
        best = s;
        pool = [id2];
      } else if (s === best) pool.push(id2);
    }
    const id = pool[Math.floor(rand() * pool.length) % pool.length];
    seen.add(id);
    state.seen = [...seen];
    state.last = id;
    return id;
  }

  // src/music.js
  var R2 = Math.random;
  var mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
  var pick2 = (a) => a[R2() * a.length | 0];
  var MODES = { ionian: [0, 2, 4, 5, 7, 9, 11], lydian: [0, 2, 4, 6, 7, 9, 11], dorian: [0, 2, 3, 5, 7, 9, 10], aeolian: [0, 2, 3, 5, 7, 8, 10], mixolydian: [0, 2, 4, 5, 7, 9, 10] };
  var KEYS = [{ t: 2, m: "ionian" }, { t: 9, m: "mixolydian" }, { t: 5, m: "lydian" }, { t: 4, m: "aeolian" }];
  var WALK = { ionian: { 0: [3, 5, 1, 4], 1: [4, 3, 5], 3: [0, 5, 1, 4], 4: [0, 5, 3], 5: [3, 1, 0, 2], 2: [5, 3] }, mixolydian: { 0: [6, 3, 4, 1], 6: [3, 0, 4], 3: [0, 6, 1], 4: [0, 3], 1: [6, 4, 0] }, lydian: { 0: [1, 4, 5, 2], 1: [0, 4, 5], 4: [0, 5, 1], 5: [1, 0, 4], 2: [5, 0] }, aeolian: { 0: [5, 3, 6, 2], 5: [2, 6, 0, 3], 2: [5, 6, 0], 6: [0, 2, 5], 3: [0, 6, 5] } };
  var MOTIFS = [
    [[0, 1], [1, 1], [2, 2], [1, 1], [0, 3]],
    // an arch
    [[4, 1.5], [3, 0.5], [2, 1], [0, 3]],
    // falling from the fifth
    [[0, 1], [-1, 1], [0, 1], [2, 1], [4, 4]],
    // a turn, then a leap
    [[2, 2], [1, 1], [2, 1], [-1, 4]],
    // a sigh
    [[0, 1.5], [4, 1.5], [3, 1], [1, 1], [2, 4]]
    // the question
  ];
  var MOVES = ["piano", "harp", "bowls", "stars"];
  var Music = class {
    constructor(snd2) {
      const x = this.x = snd2.x;
      this.s = snd2;
      this.beat = 1.25;
      this.key = 0;
      this.keyTo = 0;
      this.deg = 0;
      this.ch = null;
      this.plan = [];
      this.ct = x.currentTime + 1;
      this.next = {};
      this.state = { rest: 0, rim: 0, vis: 0 };
      this.moved = 0;
      this.memo = [];
      const bus = (g, rev) => {
        const b = snd2.gn(g);
        b.connect(snd2.mus);
        b.connect(snd2.gn(rev)).connect(snd2.rev);
        return b;
      };
      this.bus = { pad: bus(0, 0.9), piano: bus(0, 0.55), harp: bus(0, 0.7), cello: bus(0, 0.6), bowls: bus(0, 1.1), stars: bus(0, 1.2), choir: bus(0, 1.1) };
      this.felt = snd2.bq("lowpass", 1500, 0.5);
      this.felt.connect(this.bus.piano);
      this.hf = snd2.bq("lowpass", 2400, 0.4);
      this.hf.connect(this.bus.harp);
      const h = (/* @__PURE__ */ new Date()).getHours(), late = h >= 23 || h < 5;
      this.weights = late ? { piano: 0.8, harp: 1.1, bowls: 1.5, stars: 0.9 } : { piano: 1.3, harp: 1, bowls: 0.8, stars: 1 };
      this.move = "piano";
      this.moveEnd = this.ct + 200 + R2() * 120;
      this.mix = { piano: 1, harp: 0, bowls: 0, stars: 0 };
      this.themes = [0, 1];
    }
    // ---- harmony
    scale(k = this.key) {
      const K = KEYS[k];
      return MODES[K.m].map((i) => (i + K.t) % 12);
    }
    tone(d, k = this.key) {
      const K = KEYS[k], M = MODES[K.m], o = Math.floor(d / 7);
      return K.t + M[(d % 7 + 7) % 7] + 12 * o;
    }
    // scale degree to pitch class + octaves (from C-1)
    chordAt(t) {
      for (let i = this.plan.length - 1; i >= 0; i--) if (this.plan[i].t <= t) return this.plan[i];
      return this.plan[0];
    }
    newChord(t) {
      if (this.keyTo !== this.key) {
        this.key = this.keyTo;
        this.deg = 0;
      } else {
        const w = WALK[KEYS[this.key].m], opts = w[this.deg] || [0];
        let d2 = pick2(opts);
        if (this.plan.length > 1 && d2 === this.plan[this.plan.length - 2].deg && R2() < 0.7) d2 = pick2(opts);
        this.deg = d2;
      }
      const d = this.deg, k = this.key, rich = R2() < 0.55, pcs = [d, d + 2, d + 4].concat(rich ? [R2() < 0.5 ? d + 6 : d + 8] : []).map((q) => this.tone(q, k) % 12);
      let root = this.tone(d, k) % 12;
      let bass = 36 + ((root - 36) % 12 + 12) % 12;
      if (bass > 45) bass -= 12;
      const len = this.beat * (this.move === "bowls" ? 20 : 14 + 4 * (R2() * 3 | 0));
      const c = { t, len, deg: d, key: k, pcs, bass, sc: this.scale(k) };
      this.plan.push(c);
      if (this.plan.length > 12 && !this.log) this.plan.shift();
      return c;
    }
    // a pitch is welcome if it is in the scale and sits no semitone away from a chord tone it does not belong to
    fits(m, c, strict) {
      const pc = (m % 12 + 12) % 12;
      if (c.pcs.includes(pc)) return true;
      if (strict || !c.sc.includes(pc)) return false;
      return !c.pcs.some((q) => {
        const i = ((pc - q) % 12 + 12) % 12;
        return i === 1 || i === 11;
      });
    }
    snap(m, c, strict) {
      for (const o of [0, 1, -1, 2, -2, 3, -3]) if (this.fits(m + o, c, strict)) return m + o;
      return m;
    }
    // ---- each frame: keep a couple of seconds written ahead
    run(now, ahead = 2) {
      const until = now + ahead;
      while (this.ct < until + 30) {
        if (this.ct >= this.moveEnd) this.turn(this.ct);
        const c = this.newChord(this.ct);
        this.pad(c);
        this.ct += c.len;
      }
      const st = this.state, dens = (1 - 0.6 * st.rest) * (1 + 1.2 * st.vis) * (1 + 0.3 * st.rim);
      for (const v of ["mel", "arp", "bowl", "glint"]) {
        if (this.next[v] === void 0) this.next[v] = now + 2 + R2() * 6;
        while (this.next[v] < until) this.next[v] = this[v](this.next[v], dens);
      }
      const B = this.bus, m = this.mix, open = 1 + 0.35 * st.rim + 0.7 * st.vis, s = this.s, lo = 1 - 0.35 * st.rest;
      for (const k of MOVES) m[k] += ((k === this.move ? 1 : 0) - m[k]) * 4e-3;
      s.set(B.pad.gain, (0.55 + 0.25 * m.bowls + 0.2 * m.stars) * lo * (1 + 0.5 * st.vis), 2);
      s.set(B.piano.gain, 0.9 * m.piano * lo * open, 2);
      s.set(B.harp.gain, 0.8 * m.harp * lo * open, 2);
      s.set(B.cello.gain, 0.7 * (m.harp + 0.4 * m.piano) * lo, 2);
      s.set(B.bowls.gain, 0.8 * (m.bowls + 0.25 * m.stars) * open, 2);
      s.set(B.stars.gain, 0.6 * (m.stars + 0.3 * st.vis + 0.25 * st.rim) * open, 2);
      s.set(B.choir.gain, (0.5 * m.bowls + 0.25 * st.rim + 0.4 * st.vis) * lo, 3);
      s.set(this.felt.frequency, 1300 + 900 * st.rim + 1200 * st.vis, 2);
    }
    turn(t) {
      const opts = MOVES.filter((k) => k !== this.move);
      let tot = 0;
      for (const k of opts) tot += this.weights[k];
      let r = R2() * tot, nm = opts[0];
      for (const k of opts) {
        r -= this.weights[k];
        if (r <= 0) {
          nm = k;
          break;
        }
      }
      this.move = nm;
      this.moveEnd = t + 180 + R2() * 150;
      const a = R2() * MOTIFS.length | 0;
      this.themes = [a, (a + 1 + (R2() * (MOTIFS.length - 1) | 0)) % MOTIFS.length];
      this.moved++;
    }
    // ---- voices
    pad(c) {
      const s = this.s, at = c.t, d = c.len + 6, B = this.bus;
      const top = [];
      let m = c.bass + 12;
      for (const pc of c.pcs) {
        let n = 48 + ((pc - 48) % 12 + 12) % 12;
        if (n < m + 3) n += 12;
        top.push(n);
      }
      top.sort((a, b) => a - b);
      this.string(c.bass, at, d, 0.04, B.pad);
      this.string(c.bass + 12 + (c.pcs.includes((c.bass + 7) % 12) ? 7 : 0), at + 0.8, d, 0.022, B.pad);
      top.slice(0, 3).forEach((n, i) => this.string(n, at + 1.4 + i * 0.9, d - 1, 0.016 - i * 2e-3, B.pad));
      top.slice(0, 3).forEach((n, i) => this.choir(n + (i === 2 ? 0 : 12), at + 2 + i * 1.3, d - 2, 0.01, B.choir));
      if (R2() < 0.8) this.cello(c.bass + 12, at + 0.3, Math.min(d - 2, 9 + R2() * 6), 0.05);
    }
    string(m, at, d, g, to) {
      const x = this.x, f = mtof(m), e = x.createGain(), lp = this.s.bq("lowpass", 520 + m * 5, 0.5);
      e.gain.setValueAtTime(0, at);
      e.gain.linearRampToValueAtTime(g, at + Math.min(5, d * 0.3));
      e.gain.setValueAtTime(g, at + d - 5);
      e.gain.linearRampToValueAtTime(0, at + d);
      lp.connect(e).connect(to);
      for (const dt of [-7, 6]) {
        const o = x.createOscillator();
        o.type = "sawtooth";
        o.frequency.value = f;
        o.detune.value = dt + (R2() - 0.5) * 3;
        o.connect(lp);
        o.start(at);
        o.stop(at + d + 0.1);
      }
    }
    choir(m, at, d, g, to) {
      const x = this.x, o = x.createOscillator(), e = x.createGain(), v = x.createOscillator(), vg = this.s.gn(3);
      o.type = "sawtooth";
      o.frequency.value = mtof(m);
      v.frequency.value = 4.6 + R2() * 0.6;
      v.connect(vg).connect(o.detune);
      const f1 = this.s.bq("bandpass", 330, 4), f2 = this.s.bq("bandpass", 820, 6), g2 = this.s.gn(0.45);
      o.connect(f1).connect(e);
      o.connect(f2).connect(g2).connect(e);
      e.gain.setValueAtTime(0, at);
      e.gain.linearRampToValueAtTime(g, at + d * 0.4);
      e.gain.linearRampToValueAtTime(0, at + d);
      e.connect(to);
      o.start(at);
      v.start(at);
      o.stop(at + d + 0.1);
      v.stop(at + d + 0.1);
    }
    cello(m, at, d, g) {
      this.log && this.log.push([at, m, "cello"]);
      const x = this.x, o = x.createOscillator(), e = x.createGain(), lp = this.s.bq("lowpass", 700, 0.6), v = x.createOscillator(), vg = this.s.gn(0);
      o.type = "sawtooth";
      o.frequency.value = mtof(m);
      v.frequency.value = 5;
      vg.gain.setValueAtTime(0, at);
      vg.gain.linearRampToValueAtTime(5, at + d * 0.6);
      v.connect(vg).connect(o.detune);
      e.gain.setValueAtTime(0, at);
      e.gain.linearRampToValueAtTime(g, at + Math.min(2.5, d * 0.4));
      e.gain.linearRampToValueAtTime(g * 0.7, at + d * 0.7);
      e.gain.linearRampToValueAtTime(0, at + d);
      o.connect(lp).connect(e).connect(this.bus.cello);
      o.start(at);
      v.start(at);
      o.stop(at + d + 0.1);
      v.stop(at + d + 0.1);
    }
    piano(m, at, vel, d) {
      this.log && this.log.push([at, m, "piano"]);
      const x = this.x, f = mtof(m), T15 = Math.max(1.4, 4.2 - (m - 48) * 0.07) * (0.8 + 0.4 * vel), end = at + Math.min(d + 0.8, T15 * 2.2);
      [[1, 1], [2, 0.42], [3, 0.16], [4, 0.07], [5, 0.03]].forEach(([n, a]) => {
        const o = x.createOscillator(), e = x.createGain();
        o.frequency.value = f * n * (1 + 4e-4 * n * n);
        o.detune.value = (R2() - 0.5) * 4;
        const g = 0.055 * vel * a;
        e.gain.setValueAtTime(0, at);
        e.gain.linearRampToValueAtTime(g, at + 0.014);
        e.gain.setTargetAtTime(0, at + 0.014, T15 / Math.pow(n, 0.8));
        e.gain.setTargetAtTime(0, end - 0.5, 0.18);
        o.connect(e).connect(this.felt);
        o.start(at);
        o.stop(end + 0.1);
      });
    }
    harp(m, at, vel) {
      this.log && this.log.push([at, m, "harp"]);
      const x = this.x, f = mtof(m), T15 = Math.max(1.2, 3.4 - (m - 48) * 0.05);
      [[1, 1, "triangle"], [2, 0.28, "sine"], [3, 0.08, "sine"]].forEach(([n, a, ty]) => {
        const o = x.createOscillator(), e = x.createGain();
        o.type = ty;
        o.frequency.value = f * n;
        const g = 0.05 * vel * a;
        e.gain.setValueAtTime(0, at);
        e.gain.linearRampToValueAtTime(g, at + 0.01);
        e.gain.setTargetAtTime(0, at + 0.01, T15 / n);
        o.connect(e).connect(this.hf);
        o.start(at);
        o.stop(at + T15 * 4);
      });
    }
    bowlTone(m, at, vel) {
      this.log && this.log.push([at, m, "bowlTone"]);
      const x = this.x, f = mtof(m);
      [[1, 1, 9], [2.71, 0.45, 6], [5.15, 0.18, 3.5], [8.4, 0.06, 2]].forEach(([n, a, T15]) => {
        for (const b of [-0.35, 0.35]) {
          const o = x.createOscillator(), e = x.createGain();
          o.frequency.value = f * n + b;
          e.gain.setValueAtTime(0, at);
          e.gain.linearRampToValueAtTime(0.022 * vel * a, at + 0.05);
          e.gain.setTargetAtTime(0, at + 0.05, T15);
          o.connect(e).connect(this.bus.bowls);
          o.start(at);
          o.stop(at + T15 * 4.5);
        }
      });
    }
    glass(m, at, vel) {
      this.log && this.log.push([at, m, "glass"]);
      const x = this.x, f = mtof(m);
      [[1, 1, 2.6], [3, 0.12, 1], [4.2, 0.06, 0.6]].forEach(([n, a, T15]) => {
        const o = x.createOscillator(), e = x.createGain();
        o.frequency.value = f * n;
        e.gain.setValueAtTime(0, at);
        e.gain.linearRampToValueAtTime(0.03 * vel * a, at + 0.012);
        e.gain.setTargetAtTime(0, at + 0.012, T15);
        o.connect(e).connect(this.bus.stars);
        o.start(at);
        o.stop(at + T15 * 5);
      });
    }
    // ---- a phrase: one of this movement's two themes, changed a little each time it returns
    phrase() {
      const base = MOTIFS[R2() < 0.75 ? this.themes[R2() < 0.6 ? 0 : 1] : R2() * MOTIFS.length | 0];
      let p = base.map((n) => n.slice());
      const r = R2();
      if (r < 0.18) p = p.map(([s, d]) => [-s, d]);
      else if (r < 0.3) {
        const s = p.map((n) => n[0]).reverse();
        p = p.map((n, i) => [s[i], n[1]]);
      } else if (r < 0.44) p = p.map(([s, d]) => [s, d * 1.5]);
      else if (r < 0.56) p = p.slice(0, 3).concat([[p[2][0], 4]]);
      else if (r < 0.68) {
        const k = R2() < 0.5 ? 1 : -1;
        p = p.concat(p.slice(0, 3).map(([s, d]) => [s + k, d]).concat([[p[2][0] + k, 3]]));
      } else if (r < 0.78) {
        const i = 1 + (R2() * (p.length - 2) | 0);
        p.splice(i, 0, [p[i][0] + 1, 0.5]);
        p[i - 1][1] = Math.max(0.5, p[i - 1][1] - 0.5);
      }
      return p;
    }
    mel(t, dens) {
      const c = this.chordAt(t), mv = this.move, gap = () => t + (6 + R2() * 14) / Math.max(0.3, dens);
      if (mv === "bowls") return t + 8 + R2() * 10;
      if (this.state.rest > 0.7 && R2() < 0.5) return gap();
      const p = this.phrase(), beat = this.beat * (mv === "stars" ? 1.2 : 1), hi = mv === "stars" ? 79 : mv === "harp" ? 50 : 62, sc = c.sc;
      let start = this.snap(hi + (R2() * 7 | 0) - 3 + (this.state.rim > 0.5 && mv === "piano" ? 12 : 0), c, true), deg0 = this.degreeOf(start, c), at = t, vel = 0.55 + 0.3 * R2();
      p.forEach(([s, d], i) => {
        const cc = this.chordAt(at), long = d >= 2 || i === p.length - 1;
        let m = this.pitchOf(deg0 + s, c);
        m = this.snap(m, cc, long);
        const v = vel * (i === 0 ? 1 : 0.85 + 0.15 * R2()) * (long ? 0.9 : 1);
        if (mv === "piano") this.piano(m, at, v, d * beat);
        else if (mv === "harp") this.cello(m, at, d * beat + 0.4, 0.045 * v);
        else if (mv === "stars") this.glass(m, at, v);
        at += d * beat;
      });
      if (mv === "piano" && R2() < 0.45) {
        const b = this.snap(c.bass + 12, c, true);
        this.piano(b, t + 0.02, 0.4, 4);
        this.piano(this.snap(b + 7, c, true), t + beat * 1.5, 0.3, 3);
      }
      return at + (5 + R2() * 12) / Math.max(0.3, dens);
    }
    degreeOf(m, c) {
      let best = 0, bd = 99;
      for (let d = -14; d < 50; d++) {
        const p = this.pitchOf(d, c), e = Math.abs(p - m);
        if (e < bd) {
          bd = e;
          best = d;
        }
      }
      return best;
    }
    pitchOf(d, c) {
      return 12 + this.tone(d, c.key);
    }
    // degree 0 sits in octave 0 (MIDI 12-23), so 35 degrees reach the top of the piano
    arp(t, dens) {
      const c = this.chordAt(t), mv = this.move;
      if (mv !== "harp" && !(mv === "piano" && R2() < 0.2)) return t + 4 + R2() * 4;
      const ns = [];
      for (let m = c.bass + 12; m < 84 && ns.length < 6; m++) if (c.pcs.includes(m % 12) && (!ns.length || m - ns[ns.length - 1] >= 3)) ns.push(m);
      if (R2() < 0.4) ns.push(...ns.slice(-3, -1).reverse());
      const sp = this.beat * (R2() < 0.5 ? 0.5 : 0.75);
      ns.forEach((m, i) => {
        const at = t + i * sp;
        m = this.snap(m, this.chordAt(at), true);
        mv === "harp" ? this.harp(m, at, 0.45 + 0.25 * R2()) : this.piano(m, at, 0.3 + 0.15 * R2(), 3);
      });
      return t + ns.length * sp + (6 + R2() * 10) / Math.max(0.3, dens);
    }
    bowl(t, dens) {
      if (this.mix.bowls + this.mix.stars < 0.15) return t + 5;
      const c = this.chordAt(t), pc = pick2(c.pcs.slice(0, 3));
      let m = 55 + ((pc - 55) % 12 + 12) % 12;
      if (R2() < 0.4) m -= 12;
      this.bowlTone(m, t, 0.6 + 0.4 * R2());
      return t + (9 + R2() * 14) / Math.max(0.4, dens);
    }
    glint(t, dens) {
      if (this.state.vis < 0.2 && this.state.rim < 0.4 && this.move !== "stars") return t + 3;
      const c = this.chordAt(t);
      let m = 84 + ((pick2(c.pcs) - 84) % 12 + 12) % 12;
      this.glass(m, t, 0.3 + 0.3 * R2());
      return t + (2.5 + R2() * 6) / Math.max(0.4, dens);
    }
    // a single welcome note near m, for the bells the rest of the page rings
    fit(m) {
      const c = this.plan.length ? this.chordAt(this.x.currentTime) : null;
      return c ? this.snap(m, c, true) : m;
    }
  };

  // src/audio.js
  var R3 = Math.random;
  var mtof2 = (m) => 440 * Math.pow(2, (m - 69) / 12);
  var Sound = class {
    constructor() {
      this.on = true;
      this.ready = false;
    }
    start(Ctx) {
      if (this.ready) {
        this.x.state === "suspended" && this.x.resume();
        return;
      }
      const X = Ctx || window.AudioContext || window.webkitAudioContext;
      if (!X) return;
      const x = this.x = Ctx instanceof BaseAudioContext ? Ctx : new X({ latencyHint: "playback" });
      this.ready = true;
      const sr = x.sampleRate;
      this.out = x.createGain();
      this.out.gain.value = 0;
      const cp = x.createDynamicsCompressor();
      cp.threshold.value = -16;
      cp.ratio.value = 3;
      cp.attack.value = 0.02;
      cp.release.value = 0.4;
      const hp = x.createBiquadFilter();
      hp.type = "highpass";
      hp.frequency.value = 48;
      const lim = x.createDynamicsCompressor();
      lim.threshold.value = -5;
      lim.knee.value = 2;
      lim.ratio.value = 20;
      lim.attack.value = 2e-3;
      lim.release.value = 0.12;
      this.out.connect(hp).connect(cp).connect(lim).connect(x.destination);
      this.out.gain.linearRampToValueAtTime(this.on ? 0.78 : 0, x.currentTime + 4);
      const ir = x.createBuffer(2, sr * 6.5, sr);
      for (let c = 0; c < 2; c++) {
        const d = ir.getChannelData(c);
        let lp = 0;
        for (let i = 0; i < d.length; i++) {
          const t = i / d.length;
          lp += (R3() * 2 - 1 - lp) * (0.55 * Math.pow(1 - t, 2) + 0.04);
          d[i] = lp * Math.pow(1 - t, 2.6) * Math.min(1, i / (sr * 0.03));
        }
      }
      this.rev = x.createConvolver();
      this.rev.buffer = ir;
      const rg = x.createGain();
      rg.gain.value = 0.9;
      this.rev.connect(rg).connect(this.out);
      const noise = (len, pink) => {
        const b = x.createBuffer(2, sr * len, sr);
        for (let c = 0; c < 2; c++) {
          const d = b.getChannelData(c);
          let a0 = 0, a1 = 0, a2 = 0;
          const X0 = sr * 0.5 | 0, n = d.length, tmp = new Float32Array(n + X0);
          for (let i = 0; i < n + X0; i++) {
            const w = R3() * 2 - 1;
            if (pink) {
              a0 = 0.99765 * a0 + w * 0.099046;
              a1 = 0.963 * a1 + w * 0.2965164;
              a2 = 0.57 * a2 + w * 1.0526913;
              tmp[i] = (a0 + a1 + a2 + w * 0.1848) * 0.16;
            } else tmp[i] = w * 0.5;
          }
          for (let i = 0; i < n; i++) d[i] = i < X0 ? tmp[i] * Math.sqrt(i / X0) + tmp[n + i] * Math.sqrt(1 - i / X0) : tmp[i];
        }
        return b;
      };
      const loop = (b, rate = 1) => {
        const s = x.createBufferSource();
        s.buffer = b;
        s.loop = true;
        s.playbackRate.value = rate;
        s.start(0, R3() * b.duration);
        return s;
      }, bq = (type, f, q = 0.7) => {
        const n = x.createBiquadFilter();
        n.type = type;
        n.frequency.value = f;
        n.Q.value = q;
        return n;
      }, gn = (v) => {
        const g = x.createGain();
        g.gain.value = v;
        return g;
      };
      this.bq = bq;
      this.gn = gn;
      const pk = noise(11, true), wh = noise(7, false);
      this.wh = wh;
      this.w1f = bq("lowpass", 320, 0.4);
      this.w1 = gn(0.2);
      loop(pk).connect(this.w1f).connect(this.w1).connect(this.out);
      this.w2f = bq("bandpass", 520, 0.8);
      this.w2 = gn(0.05);
      loop(pk, 0.83).connect(this.w2f).connect(this.w2).connect(this.out);
      this.w2.connect(gn(0.25)).connect(this.rev);
      this.w3f = bq("bandpass", 880, 9);
      this.w3 = gn(0);
      loop(pk, 1.1).connect(this.w3f).connect(this.w3).connect(this.rev);
      const lv = x.createBuffer(2, sr * 9, sr);
      for (let c = 0; c < 2; c++) {
        const d = lv.getChannelData(c), n = d.length;
        for (let g = 0; g < 5200; g++) {
          const at = R3() * n | 0, L2 = sr * (4e-3 + 0.03 * R3() * R3()) | 0, a = 0.05 + 0.5 * Math.pow(R3(), 3), f = 0.25 + 0.7 * R3();
          let p = 0;
          for (let i = 0; i < L2; i++) {
            const w = R3() * 2 - 1;
            const h = w - p;
            p += (w - p) * f;
            const e = Math.sin(Math.PI * Math.min(1, i / L2 * 1)) * Math.exp(-3 * i / L2);
            d[(at + i) % n] += h * a * e;
          }
        }
      }
      this.lvf = bq("highpass", 1700, 0.5);
      this.lv = gn(0.05);
      this.lvp = x.createStereoPanner ? x.createStereoPanner() : gn(1);
      if (this.lvp.pan) this.lvp.pan.value = 0.35;
      loop(lv).connect(this.lvf).connect(this.lv).connect(this.lvp).connect(this.out);
      this.lv.connect(gn(0.12)).connect(this.rev);
      const l2 = loop(lv, 0.71);
      this.lv2 = gn(0);
      l2.connect(bq("bandpass", 2600, 0.5)).connect(this.lv2).connect(this.lvp);
      this.gr = gn(0.02);
      loop(wh, 0.6).connect(bq("bandpass", 1500, 0.6)).connect(bq("highpass", 700)).connect(this.gr).connect(this.out);
      const wb = x.createBuffer(2, sr * 8, sr);
      for (let c = 0; c < 2; c++) {
        const d = wb.getChannelData(c), n = d.length;
        for (let g = 0; g < 150; g++) {
          const at = R3() * n | 0, L2 = sr * (0.05 + 0.16 * R3()) | 0, f0 = 260 + 620 * R3() * R3(), a = 0.1 + 0.35 * R3() * R3();
          for (let i = 0; i < L2; i++) {
            const k = i / L2;
            d[(at + i) % n] += Math.sin(6.283 * (f0 + f0 * 0.9 * k) * i / sr) * a * Math.sin(Math.PI * k) * Math.exp(-3 * k);
          }
        }
      }
      this.wa = gn(0);
      loop(wb, 0.9).connect(bq("lowpass", 1500)).connect(this.wa).connect(this.out);
      this.wa.connect(gn(0.6)).connect(this.rev);
      const ck = (f, rate, per, np) => {
        const b = x.createBuffer(1, sr * per | 0, sr), d = b.getChannelData(0);
        for (let p = 0; p < np; p++) {
          const s = (p / rate + 0.02) * sr | 0, L2 = sr * 0.62 / rate | 0;
          for (let i = 0; i < L2 && s + i < d.length; i++) d[s + i] = Math.sin(6.28318 * f * i / sr) * Math.pow(Math.sin(Math.PI * i / L2), 2) * (0.75 + 0.25 * p / np);
        }
        return b;
      };
      this.ck = gn(0.01);
      this.ck.connect(this.out);
      this.ck.connect(gn(0.5)).connect(this.rev);
      [[4150, 31, 0.93, 4, -0.6], [4520, 27, 1.31, 3, 0.55], [3780, 34, 1.77, 5, -0.1]].forEach(([f, r, p, n, pan]) => {
        const s = loop(ck(f, r, p, n));
        const P = x.createStereoPanner ? x.createStereoPanner() : gn(1);
        if (P.pan) P.pan.value = pan;
        s.connect(P).connect(this.ck);
      });
      const br = x.createBuffer(2, sr * 12, sr);
      for (let c = 0; c < 2; c++) {
        const d = br.getChannelData(c);
        let b = 0;
        for (let i = 0; i < d.length; i++) {
          b = (b + 0.02 * (R3() * 2 - 1)) / 1.02;
          d[i] = b * 3.2;
        }
        const X0 = sr;
        for (let i = 0; i < X0; i++) {
          const k = i / X0;
          d[i] = d[i] * Math.sqrt(k) + d[d.length - X0 + i] * Math.sqrt(1 - k);
        }
      }
      this.sf = bq("lowpass", 260, 0.5);
      this.surf = gn(0);
      loop(br).connect(this.sf).connect(this.surf).connect(this.out);
      this.surf.connect(gn(0.4)).connect(this.rev);
      this.nextSurf = x.currentTime + 1;
      this.mus = gn(1.6);
      this.mus.connect(this.out);
      this.music = new Music(this);
      this.nextOwl = x.currentTime + 24;
      this.lvl = 0;
      this.vis = 0;
    }
    toggle() {
      this.on = !this.on;
      if (this.ready) {
        if (this.on) this.x.resume();
        this.out.gain.cancelScheduledValues(this.x.currentTime);
        this.out.gain.setTargetAtTime(this.on ? 0.78 : 0, this.x.currentTime, 0.35);
      }
      return this.on;
    }
    set(p, v, k = 0.25) {
      p.setTargetAtTime(v, this.now ?? this.x.currentTime, k);
    }
    tone(f, at, dur, g, to, type = "sine", a = 0.4) {
      const x = this.x, o = x.createOscillator(), e = x.createGain();
      o.type = type;
      o.frequency.value = f;
      o.detune.value = (R3() - 0.5) * 9;
      e.gain.setValueAtTime(0, at);
      e.gain.linearRampToValueAtTime(g, at + dur * a);
      e.gain.linearRampToValueAtTime(0, at + dur);
      o.connect(e).connect(to);
      o.start(at);
      o.stop(at + dur + 0.05);
    }
    bell(m, g = 0.05, at) {
      if (!this.ready) return;
      at = at ?? this.x.currentTime;
      const f = mtof2(this.music ? this.music.fit(m) : m);
      [[1, 1, 4.2], [2.01, 0.42, 2.6], [2.99, 0.2, 1.7], [4.17, 0.09, 0.9]].forEach(([r, a, d]) => {
        const x = this.x, o = x.createOscillator(), e = x.createGain();
        o.frequency.value = f * r;
        e.gain.setValueAtTime(0, at);
        e.gain.linearRampToValueAtTime(g * a, at + 8e-3);
        e.gain.exponentialRampToValueAtTime(1e-5, at + d);
        o.connect(e);
        e.connect(this.rev);
        e.connect(this.sh2 || (this.sh2 = (() => {
          const q = x.createGain();
          q.gain.value = 0.35;
          q.connect(this.out);
          return q;
        })()));
        o.start(at);
        o.stop(at + d + 0.1);
      });
    }
    // called each frame with the wind where you stand and where the oak stands
    update(here, oak, breeze, at = { tree: 1, water: 0, rim: 0, field: 1 }) {
      if (!this.ready) return;
      const x = this.x, t = this.now ?? x.currentTime, w = breeze * 0.8 + here * 1.1 + at.rim * 0.3, o = (breeze * 0.55 + oak * 1.2) * (0.35 + 0.65 * at.tree), v = this.vis, q = (1 - v * 0.85) * at.field;
      this.set(this.wa.gain, at.water * 0.085 * q, 0.8);
      const k7 = 0.56 * (this.music.move === "bowls" ? 0.8 : 1);
      this.set(this.w1.gain, (0.15 + 0.5 * w) * q * k7);
      this.set(this.w1f.frequency, 190 + 620 * w);
      this.set(this.w2.gain, (0.02 + 0.26 * w * w) * q * k7);
      this.set(this.w2f.frequency, 380 + 560 * w);
      this.set(this.w3.gain, 0.3 * Math.max(0, w - 0.45) * q * k7);
      this.set(this.w3f.frequency, 640 + 420 * w, 0.5);
      this.set(this.lv.gain, (0.1 + 1.15 * o * o) * q * k7);
      this.set(this.lv2.gain, 0.75 * Math.max(0, o - 0.35) * q * k7);
      this.set(this.gr.gain, (6e-3 + 0.085 * w * w) * q * k7);
      this.set(this.ck.gain, 0.016 * q * Math.max(0.15, 1 - w * 1.1), 0.8);
      if (t > this.nextSurf) {
        const d = 6 + R3() * 4, pk = (0.05 + 0.16 * at.rim) * (1 - v * 0.7) * (0.7 + 0.3 * R3()) * (this.music.move === "bowls" ? 1.4 : 1);
        this.surf.gain.setTargetAtTime(pk, t, d * 0.35);
        this.surf.gain.setTargetAtTime(pk * 0.25, t + d * 0.55, d * 0.4);
        this.sf.frequency.setTargetAtTime(200 + 160 * R3() + 120 * at.rim, t, d * 0.4);
        this.nextSurf = t + d * (1.1 + 0.4 * R3());
      }
      const M = this.music, st = M.state;
      st.rest += ((at.rest || 0) - st.rest) * 0.01;
      st.rim += (at.rim - st.rim) * 0.02;
      st.vis = v;
      if (at.mood !== void 0) M.keyTo = (Math.round(at.mood) % KEYS.length + KEYS.length) % KEYS.length;
      M.run(t);
      if (t > this.nextOwl) {
        if (v < 0.1) this.owl();
        this.nextOwl = t + 38 + R3() * 50;
      }
    }
    owl() {
      const t = this.x.currentTime + 0.05;
      [[0, 0.22, 1], [0.42, 0.16, 0.8], [0.66, 0.55, 1]].forEach(([d, l, g]) => {
        const o = this.x.createOscillator(), e = this.x.createGain();
        o.frequency.setValueAtTime(330, t + d);
        o.frequency.linearRampToValueAtTime(352, t + d + l * 0.4);
        o.frequency.linearRampToValueAtTime(322, t + d + l);
        e.gain.setValueAtTime(0, t + d);
        e.gain.linearRampToValueAtTime(0.02 * g, t + d + 0.05);
        e.gain.linearRampToValueAtTime(0, t + d + l);
        o.connect(e).connect(this.rev);
        o.start(t + d);
        o.stop(t + d + l + 0.05);
      });
    }
    burst(f, q, g, d, to = this.out, type = "bandpass", at = this.x.currentTime) {
      const s = this.x.createBufferSource();
      s.buffer = this.wh;
      const b = this.bq(type, f, q), e = this.gn(0);
      e.gain.setValueAtTime(g, at);
      e.gain.exponentialRampToValueAtTime(1e-4, at + d);
      s.connect(b).connect(e).connect(to);
      s.start(at, R3() * 5, d + 0.05);
    }
    creak(open) {
      if (!this.ready) return;
      const x = this.x, t = x.currentTime, o = x.createOscillator(), e = this.gn(0), b = this.bq("bandpass", 720, 5), d = open ? 1.7 : 1.3;
      o.type = "sawtooth";
      o.frequency.setValueAtTime(open ? 58 : 74, t);
      o.frequency.linearRampToValueAtTime(open ? 92 : 50, t + d * 0.6);
      o.frequency.linearRampToValueAtTime(open ? 70 : 44, t + d);
      b.frequency.linearRampToValueAtTime(open ? 1150 : 560, t + d);
      e.gain.setValueAtTime(0, t);
      for (let i = 1; i < 9; i++) e.gain.linearRampToValueAtTime((i % 2 ? 0.02 : 6e-3) * (1 - i / 11), t + d * i / 9);
      e.gain.linearRampToValueAtTime(0, t + d);
      o.connect(b).connect(e).connect(this.out);
      e.connect(this.gn(0.5)).connect(this.rev);
      o.start(t);
      o.stop(t + d + 0.1);
    }
    step(near, hard, star, wet) {
      if (!this.ready) return;
      if (wet && !star) {
        const t2 = this.x.currentTime;
        this.burst(900 + R3() * 500, 0.9, 0.1 * near, 0.16);
        this.burst(380, 0.8, 0.16 * near, 0.12, this.out, "lowpass");
        for (let i = 0; i < 3; i++) {
          const f = 420 + R3() * 700, at = t2 + 0.04 + R3() * 0.16, o2 = this.x.createOscillator(), e2 = this.gn(0);
          o2.frequency.setValueAtTime(f, at);
          o2.frequency.exponentialRampToValueAtTime(f * 1.9, at + 0.07);
          e2.gain.setValueAtTime(0.03 * near, at);
          e2.gain.exponentialRampToValueAtTime(1e-4, at + 0.09);
          o2.connect(e2).connect(this.out);
          e2.connect(this.rev);
          o2.start(at);
          o2.stop(at + 0.11);
        }
        return;
      }
      const t = this.x.currentTime;
      if (star) {
        this.bell(74 + (R3() * 12 | 0), 9e-3 + 8e-3 * R3());
        this.burst(90, 0.8, 0.25, 0.16, this.out, "lowpass");
        return;
      }
      const g = near * (hard ? 1 : 0.55);
      const o = this.x.createOscillator(), e = this.gn(0);
      o.frequency.setValueAtTime(95 + R3() * 15, t);
      o.frequency.exponentialRampToValueAtTime(42, t + 0.11);
      e.gain.setValueAtTime(0.34 * g, t);
      e.gain.exponentialRampToValueAtTime(1e-4, t + 0.16);
      o.connect(e).connect(this.out);
      o.start(t);
      o.stop(t + 0.2);
      this.burst(240, 0.7, 0.3 * g, 0.07, this.out, "lowpass");
      this.burst(1900 + R3() * 900, 0.7, 0.035 * g, 0.13);
    }
    breath(g = 1) {
      if (!this.ready) return;
      const x = this.x, t = x.currentTime, s = x.createBufferSource();
      s.buffer = this.wh;
      s.loop = true;
      const f = this.bq("bandpass", 620, 0.7), h = this.bq("lowpass", 2100), e = this.gn(0), am = this.gn(0.7), l = x.createOscillator(), lg = this.gn(0);
      l.type = "triangle";
      l.frequency.setValueAtTime(27, t);
      l.frequency.linearRampToValueAtTime(17, t + 1.1);
      lg.gain.setValueAtTime(0, t);
      lg.gain.linearRampToValueAtTime(0.55, t + 0.25);
      l.connect(lg).connect(am.gain);
      e.gain.setValueAtTime(0, t);
      e.gain.linearRampToValueAtTime(0.16 * g, t + 0.1);
      e.gain.setValueAtTime(0.16 * g, t + 0.4);
      e.gain.exponentialRampToValueAtTime(1e-4, t + 1.15);
      f.frequency.linearRampToValueAtTime(420, t + 1.1);
      s.connect(f).connect(h).connect(am).connect(e).connect(this.out);
      e.connect(this.gn(0.3)).connect(this.rev);
      s.start(t, R3() * 4);
      s.stop(t + 1.3);
      l.start(t);
      l.stop(t + 1.3);
    }
    lift(v, d = 3) {
      if (!this.ready) {
        this.vis = v;
        return;
      }
      const a = this.vis, t0 = performance.now(), f = () => {
        const k = Math.min(1, (performance.now() - t0) / d / 1e3);
        this.vis = a + (v - a) * k;
        if (k < 1) setTimeout(f, 60);
      };
      f();
      const t = this.x.currentTime;
      if (v) {
        const M = this.music, c = M.chordAt(t), b = c.bass;
        [b, b + 12, M.snap(b + 19, c, true), M.snap(b + 24, c, true), M.snap(b + 28, c, true)].forEach((m, i) => this.tone(mtof2(m), t + i * 0.25, 9, [0.09, 0.045, 0.032, 0.026, 0.018][i], this.mus, "sine", 0.55));
        this.swell(d);
      }
    }
    swell(d) {
      const x = this.x, t = x.currentTime, s = x.createBufferSource();
      s.buffer = this.wh;
      s.loop = true;
      const f = this.bq("bandpass", 300, 1.2), e = this.gn(0);
      f.frequency.exponentialRampToValueAtTime(3800, t + d);
      e.gain.setValueAtTime(0, t);
      e.gain.linearRampToValueAtTime(0.075, t + d * 0.85);
      e.gain.linearRampToValueAtTime(0, t + d * 1.35);
      s.connect(f).connect(e).connect(this.rev);
      s.start(t);
      s.stop(t + d * 1.4);
    }
    chord() {
      if (!this.ready) return;
      const t = this.x.currentTime, M = this.music, c = M.chordAt(t);
      let m = 62, out = [];
      for (; out.length < 5 && m < 96; m++) if (c.pcs.includes(m % 12) && (!out.length || m - out[out.length - 1] > 2)) out.push(m);
      out.forEach((n, i) => this.bell(n, 0.02, t + i * 0.13));
    }
  };

  // src/quotefx.js
  var SERIF = '"Times New Roman", Tinos, Times, serif';
  var R4 = Math.random;
  var SPR = null;
  var sprite = () => {
    if (SPR) return SPR;
    const n = 32, c = document.createElement("canvas");
    c.width = c.height = n;
    const g = c.getContext("2d"), r = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2);
    r.addColorStop(0, "rgba(255,255,255,1)");
    r.addColorStop(0.12, "rgba(236,242,255,.95)");
    r.addColorStop(0.3, "rgba(190,210,255,.35)");
    r.addColorStop(1, "rgba(160,190,255,0)");
    g.fillStyle = r;
    g.fillRect(0, 0, n, n);
    return SPR = c;
  };
  function glyphPoints(text, font, w, h, base, step) {
    const s = 2, c = document.createElement("canvas");
    c.width = Math.ceil(w * s) + 4;
    c.height = Math.ceil(h * s) + 4;
    const g = c.getContext("2d");
    g.scale(s, s);
    g.font = font;
    g.fillStyle = "#fff";
    g.textBaseline = "alphabetic";
    g.fillText(text, 0, base);
    const d = g.getImageData(0, 0, c.width, c.height).data, out = [], st = step * s;
    for (let y = 0; y < c.height; y += st) for (let x = 0; x < c.width; x += st) {
      const jx = x + R4() * st * 0.8, jy = y + R4() * st * 0.8, i = ((jy | 0) * c.width + (jx | 0)) * 4 + 3;
      if (d[i] > 140) out.push([jx / s, jy / s]);
    }
    return out;
  }
  function fontOf(el) {
    const cs = getComputedStyle(el), font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`, g = document.createElement("canvas").getContext("2d");
    g.font = font;
    const m = g.measureText(el.textContent), asc = m.fontBoundingBoxAscent ?? parseFloat(cs.fontSize) * 0.89, desc = m.fontBoundingBoxDescent ?? parseFloat(cs.fontSize) * 0.22, lh = parseFloat(cs.lineHeight) || asc + desc;
    return { font, base: (lh - asc - desc) / 2 + asc, size: parseFloat(cs.fontSize) };
  }
  function quoteStars(calm2, o = {}) {
    const c = document.createElement("canvas");
    c.className = "stars";
    if (o.id) c.id = o.id;
    c.setAttribute("aria-hidden", "true");
    document.body.append(c);
    const g = c.getContext("2d"), spr = sprite();
    let P = [], t0 = 0, run = false, end = 0, box3 = null;
    const budget = o.budget || 1500;
    addEventListener("resize", () => {
      if (run && !end) end = performance.now() - 500;
    });
    const frame = (now) => {
      if (!run) return;
      requestAnimationFrame(frame);
      const dpr = Math.min(2, devicePixelRatio || 1);
      if (c.width !== Math.round(innerWidth * dpr) || c.height !== Math.round(innerHeight * dpr)) {
        c.width = Math.round(innerWidth * dpr);
        c.height = Math.round(innerHeight * dpr);
      }
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (box3) g.clearRect(box3[0] - box3[4], box3[1] - box3[4], box3[2] - box3[0] + box3[4] * 2, box3[3] - box3[1] + box3[4] * 2);
      else g.clearRect(0, 0, innerWidth, innerHeight);
      const t = (now - t0) / 1e3, out = end ? Math.max(0, 1 - (now - end) / 900) : 1;
      let live = 0;
      g.globalCompositeOperation = "lighter";
      for (const p of P) {
        const u = (t - p.d) / p.l;
        if (u < 0) {
          live++;
          continue;
        }
        let a, x, y, s = p.s;
        if (u < 1) {
          const e = 1 - Math.pow(1 - u, 3), sw = (1 - e) * 5;
          x = p.x0 + (p.x1 - p.x0) * e + Math.sin(t * p.w + p.ph) * sw;
          y = p.y0 + (p.y1 - p.y0) * e + Math.cos(t * p.w * 0.8 + p.ph) * sw;
          a = Math.min(1, u * 2.5) * p.a;
          s *= 1 + (1 - e) * 0.6;
        } else {
          x = p.x1;
          y = p.y1;
          const v = u - 1;
          if (p.glint) {
            const tw = 0.5 + 0.5 * Math.sin(t * p.w * 1.1 + p.ph);
            a = p.a * (0.5 * Math.exp(-v * 2.2) + 0.16 + 0.5 * tw * tw * tw);
            s *= 1.25 + 0.5 * tw;
          } else {
            a = p.a * Math.max(0, 1 - v / 0.7);
            if (a <= 0) continue;
          }
        }
        a *= out;
        if (a < 0.01) {
          if (!p.glint || end) continue;
        }
        live++;
        const z = s * 7;
        g.globalAlpha = Math.min(1, a);
        g.drawImage(spr, x - z / 2, y - z / 2, z, z);
      }
      g.globalAlpha = 1;
      g.globalCompositeOperation = "source-over";
      if (!live || end && out <= 0) {
        run = false;
        g.clearRect(0, 0, innerWidth, innerHeight);
      }
    };
    return {
      // els: the word elements, already laid out; each carries its own animation delay (when its letters light up)
      gather(els) {
        if (calm2) return;
        g.setTransform(1, 0, 0, 1, 0, 0);
        g.clearRect(0, 0, c.width, c.height);
        P = [];
        end = 0;
        t0 = performance.now();
        box3 = [1e9, 1e9, -1e9, -1e9, 40];
        const W = [];
        for (const el of els) {
          const r = el.getBoundingClientRect();
          if (!r.width) continue;
          const f = fontOf(el), pts = glyphPoints(el.textContent, f.font, r.width + f.size * 0.3, r.height, f.base, Math.max(1.1, f.size / 21));
          W.push({ el, r, pts, d: parseFloat(el.style.animationDelay) || 0, size: f.size });
          box3[0] = Math.min(box3[0], r.left);
          box3[1] = Math.min(box3[1], r.top);
          box3[2] = Math.max(box3[2], r.right);
          box3[3] = Math.max(box3[3], r.bottom);
          box3[4] = Math.max(box3[4], f.size * 4.4 + 20);
        }
        const all = W.reduce((n, w) => n + w.pts.length, 0), keep = Math.min(1, budget / (all || 1));
        for (const w of W) for (const [px, py] of w.pts) {
          if (R4() > keep) continue;
          const x1 = w.r.left + px, y1 = w.r.top + py, a = R4() * 6.283, far = w.size * (1.2 + R4() * 2.4), l = 1 + R4() * 0.7;
          P.push({ x1, y1, x0: x1 + Math.cos(a) * far, y0: y1 + Math.sin(a) * far * 0.55 - w.size * 0.4, d: Math.max(0, w.d - l + 0.25 + (R4() - 0.5) * 0.25), l, s: 0.55 + Math.pow(R4(), 6) * 1.1, a: 0.5 + 0.5 * R4(), w: 0.8 + R4() * 1.6, ph: R4() * 6.283, glint: R4() < (o.glints ?? 0.07) });
        }
        if (!run) {
          run = true;
          requestAnimationFrame(frame);
        }
      },
      // the text is going: the light goes with it
      stop() {
        if (!run) {
          P = [];
          return;
        }
        end = performance.now();
      }
    };
  }

  // src/button.js
  var R5 = Math.random;
  var FONT = "400 35px " + SERIF;
  function starButton(btn, opt) {
    const calm2 = opt.calm, W = 190, H2 = 64, dpr = Math.min(2, window.devicePixelRatio || 1), c = document.createElement("canvas");
    c.width = W * dpr;
    c.height = H2 * dpr;
    c.style.width = W + "px";
    c.style.height = H2 + "px";
    c.setAttribute("aria-hidden", "true");
    btn.setAttribute("aria-label", btn.textContent.trim() || "Wisdom");
    btn.textContent = "";
    btn.append(c);
    const g = c.getContext("2d");
    const fx = document.createElement("canvas");
    fx.id = "fx";
    fx.setAttribute("aria-hidden", "true");
    document.body.append(fx);
    const f = fx.getContext("2d");
    let stars2 = [], hover = 0, hv = 0, flying = null, gather = calm2 ? 1 : 0, t0 = performance.now();
    const build = () => {
      const o = document.createElement("canvas");
      o.width = W;
      o.height = H2;
      const q = o.getContext("2d");
      q.fillStyle = "#fff";
      q.textAlign = "center";
      q.textBaseline = "middle";
      q.font = FONT;
      q.fillText("Wisdom", W / 2, H2 / 2 + 2);
      const d = q.getImageData(0, 0, W, H2).data, pts = [];
      for (let y = 0; y < H2; y += 1.25) for (let x = 0; x < W; x += 1.25) {
        const a = d[((y | 0) * W + (x | 0)) * 4 + 3];
        if (a > 120 && R5() < 0.62) pts.push([x + (R5() - 0.5) * 0.9, y + (R5() - 0.5) * 0.9]);
      }
      stars2 = pts.map(([x, y]) => ({ x, y, ph: R5() * 6.28, sp: 0.6 + R5() * 1.8, s: 0.38 + Math.pow(R5(), 5) * 1.3, wx: R5() * 6.28, hue: R5() < 0.12 ? 1 : 0, sx: x + (R5() - 0.5) * 60, sy: y + (R5() - 0.5) * 30 }));
      for (let i = 0; i < 26; i++) {
        const x = 8 + R5() * (W - 16), y = 4 + R5() * (H2 - 8);
        stars2.push({ x, y, ph: R5() * 6.28, sp: 0.3 + R5(), s: 0.3 + R5() * 0.5, wx: R5() * 6.28, loose: 1, sx: x, sy: y });
      }
    };
    build();
    if (document.fonts && document.fonts.load) document.fonts.load(FONT, "Wisdom").then(build, () => {
    });
    btn.addEventListener("pointerenter", () => hover = 1);
    btn.addEventListener("pointerleave", () => hover = 0);
    btn.addEventListener("focus", () => hover = 1);
    btn.addEventListener("blur", () => hover = 0);
    const draw = (now) => {
      requestAnimationFrame(draw);
      const t = (now - t0) / 1e3, on = document.body.dataset.s === "on" || flying;
      if (!on && !flying) return;
      hv += (hover - hv) * 0.08;
      gather = Math.min(1, gather + (flying ? 0 : 75e-4));
      const gk = gather * gather * (3 - 2 * gather);
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, W, H2);
      g.globalCompositeOperation = "lighter";
      const br = 0.5 + 0.5 * Math.sin(t * 0.9), rg = g.createRadialGradient(0, 0, 1, 0, 0, W * 0.48);
      g.save();
      g.translate(W / 2, H2 / 2);
      g.scale(1, H2 / W * 0.95);
      rg.addColorStop(0, `rgba(150,180,255,${(0.07 + 0.05 * br + 0.08 * hv) * gk})`);
      rg.addColorStop(1, "rgba(150,180,255,0)");
      g.fillStyle = rg;
      g.fillRect(-W / 2, -W / 2, W, W);
      g.restore();
      g.globalCompositeOperation = "source-over";
      g.save();
      g.font = FONT;
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.shadowColor = "rgba(140,175,255,.6)";
      g.shadowBlur = 10;
      g.fillStyle = `rgba(226,236,255,${(0.62 + 0.06 * br + 0.2 * hv) * gk * gk})`;
      g.fillText("Wisdom", W / 2, H2 / 2 + 2);
      g.restore();
      g.globalCompositeOperation = "lighter";
      for (const s of stars2) {
        if (s.gone) continue;
        const tw = calm2 ? 0.85 : 0.62 + 0.38 * Math.sin(t * s.sp + s.ph), dx = calm2 ? 0 : Math.sin(t * 0.5 + s.wx) * 0.35, dy = calm2 ? 0 : Math.cos(t * 0.43 + s.wx) * 0.35, x = s.sx + (s.x + dx - s.sx) * gk, y = s.sy + (s.y + dy - s.sy) * gk, a = (s.loose ? 0.35 : 1) * tw * (0.75 + 0.35 * hv) * (s.loose ? 1 : gk), r = s.s * (1 + 0.25 * hv);
        g.fillStyle = s.hue ? `rgba(255,226,190,${a})` : `rgba(214,228,255,${a})`;
        g.beginPath();
        g.arc(x, y, r, 0, 6.283);
        g.fill();
        if (r > 0.9) {
          g.fillStyle = `rgba(190,210,255,${a * 0.18})`;
          g.beginPath();
          g.arc(x, y, r * 3.2, 0, 6.283);
          g.fill();
        }
      }
      g.globalCompositeOperation = "source-over";
      if (flying) {
        const k = (now - flying.t) / 1700;
        fx.width !== innerWidth && (fx.width = innerWidth, fx.height = innerHeight);
        f.clearRect(0, 0, fx.width, fx.height);
        if (k >= 1) {
          flying = null;
          return;
        }
        f.globalCompositeOperation = "lighter";
        for (const p of flying.p) {
          const u = Math.min(1, Math.max(0, (k - p.d) / (1 - p.d * 0.6)));
          if (u <= 0) continue;
          const e = u * u * (3 - 2 * u), x = p.x + (flying.tx - p.x) * e + Math.sin(u * 3.14) * p.bx, y = p.y + (flying.ty - p.y) * e - Math.sin(u * 3.14) * p.by, a = Math.sin(u * 3.14) * 0.9;
          f.fillStyle = `rgba(220,232,255,${a})`;
          f.beginPath();
          f.arc(x, y, p.s * (1 - u * 0.5), 0, 6.283);
          f.fill();
          f.fillStyle = `rgba(170,200,255,${a * 0.15})`;
          f.beginPath();
          f.arc(x, y, p.s * 4, 0, 6.283);
          f.fill();
        }
        f.globalCompositeOperation = "source-over";
      }
    };
    requestAnimationFrame(draw);
    return {
      // the light leaves the button for the horse: (tx, ty) is where the horse stands on the screen
      send(tx, ty) {
        const b = c.getBoundingClientRect();
        gather = 0;
        const P = [];
        for (const s of stars2) {
          if (s.loose) continue;
          P.push({ x: b.left + s.x, y: b.top + s.y, s: s.s * 1.2, d: R5() * 0.35, bx: (R5() - 0.5) * 90, by: 30 + R5() * 80 });
          s.sx = s.x + (R5() - 0.5) * 70;
          s.sy = s.y + (R5() - 0.5) * 36;
        }
        if (calm2) {
          gather = 1;
          return;
        }
        flying = { t: performance.now(), p: P, tx, ty };
      }
    };
  }

  // src/play.js
  var $ = (s) => document.querySelector(s);
  var play = {
    // ---------------------------------------------------------------- the butterfly (after Zhuangzi)
    // where it settles: on the withers, just behind the mane
    perch(out) {
      const H2 = this.H, b = H2.bones[H2.B.spine_4].matrixWorld.elements, u = H2.group.matrixWorld.elements, ul = Math.hypot(u[4], u[5], u[6]) || 1;
      return (out || V8()).set(b[12] + u[4] / ul * 0.3 - Math.sin(H2.yaw) * 0.1, b[13] + u[5] / ul * 0.3, b[14] + u[6] / ul * 0.3 - Math.cos(H2.yaw) * 0.1);
    },
    bfInit() {
      this.bf = { s: "away", next: 40 + rnd() * 70, calm: 0, t: 0, q: false, f: V8(0, 0, 1), cy: 0, mt: 0 };
      this.bfo = window.__bfly;
    },
    bfSpawn(now) {
      const B = this.bfo, b = this.bf, H2 = this.H, a = H2.yaw + (rnd() < 0.5 ? 1.6 : -1.6), from = V8(H2.p.x + Math.sin(a) * 7, H2.p.y + 2.4 + rnd(), H2.p.z + Math.cos(a) * 7);
      b.s = "coming";
      b.t = 0;
      b.from = from;
      b.d = now ? 4 : 6.5;
      B.place(from, 0);
    },
    bfUpdate(dt) {
      const b = this.bf, B = this.bfo, H2 = this.H, S2 = this.S;
      if (!B) return;
      b.t += dt;
      let open = 0.5 + 0.5 * Math.sin(S2.t * 13), a = 1;
      const quiet = this.state === "on" && this.mode === "free" && !this.film && H2.sp < 0.6;
      b.calm = quiet ? b.calm + dt : 0;
      if (b.s === "away") {
        a = 0;
        if (b.calm > 6 && S2.t > b.next) this.bfSpawn();
      } else if (b.s === "coming" || b.s === "returning") {
        const to = this.perch(), u = Math.min(1, b.t / b.d), k = ss2(0, 1, u), p = b.from.clone().lerp(to, k);
        p.y += Math.sin(u * Math.PI) * 0.9 + Math.sin(b.t * 5) * 0.06 * (1 - u);
        p.x += Math.sin(u * Math.PI * 3) * 0.5 * (1 - u);
        const dx = p.x - B.p.x, dz = p.z - B.p.z;
        if (Math.hypot(dx, dz) > 4e-3) B.yaw = Math.atan2(dx, dz);
        B.place(p, B.yaw, 0);
        if (u >= 1) {
          b.s = "perched";
          b.t = 0;
          if (b.back && !b.q) {
            b.q = true;
            S2.wait(1.2).then(() => this.state === "on" && this.quote(null, "butterfly"));
          }
          b.back = false;
        }
      } else if (b.s === "perched") {
        const p = this.perch();
        B.place(p, H2.yaw + 0.5, 0);
        open = 0.55 + 0.45 * Math.sin(S2.t * 0.8);
        if (b.t > 34 || H2.sp > 1.6 || this.mode === "lead" || this.film || this.state !== "on") {
          b.s = "leaving";
          b.t = 0;
          b.from = p;
          b.dir = H2.yaw + Math.PI + (rnd() - 0.5);
        }
      } else if (b.s === "leaving") {
        const u = b.t / 7;
        B.place(b.from.clone().add(V8(Math.sin(b.dir) * u * 12, u * 5 + Math.sin(b.t * 4) * 0.1, Math.cos(b.dir) * u * 12)), b.dir, 0);
        a = 1 - ss2(0.5, 1, u);
        if (u >= 1) {
          b.s = "away";
          b.next = S2.t + 100 + rnd() * 140;
        }
      } else if (b.s === "player") {
        a = 1;
        this.bfFly(dt);
        open = 0.5 + 0.5 * Math.sin(S2.t * (this.L.keys.run ? 17 : 12));
      }
      B.update(dt, S2.t, open, b.s === "away" ? 0 : a);
    },
    // is the pointer on the butterfly?
    bfHit(x, y, touch2) {
      const b = this.bf;
      if (!b || !["coming", "perched"].includes(b.s) || this.state !== "on") return false;
      const v = this.bfo.p.clone().project(this.S.cam);
      return v.z < 1 && Math.hypot((v.x + 1) / 2 * this.S.w - x, (1 - v.y) / 2 * this.S.h - y) < (touch2 ? 46 : 32);
    },
    // become the butterfly
    fly() {
      const b = this.bf, B = this.bfo, S2 = this.S, L2 = this.L;
      if (b.s === "player") return;
      if (this.mode === "lead") this.rest();
      b.s = "player";
      b.t = 0;
      b.far = false;
      this.bfly = true;
      document.body.dataset.f = "fly";
      this.say("");
      this.hush();
      L2.keys = {};
      b.f.set(Math.sin(B.yaw), 0, Math.cos(B.yaw));
      b.cy = 0;
      b.mt = 0;
      b.p0 = B.p.clone();
      B.p.y += 0.25;
      const cam = this.bfCam || (this.bfCam = { p: V8(), l: V8(), f: 52, sway: 0.25 });
      S2.shot(() => {
        const g = Math.max(height(B.p.x, B.p.z), POND) + 0.3;
        cam.p.set(B.p.x - b.f.x * 1.5, Math.max(B.p.y + 0.42, g), B.p.z - b.f.z * 1.5);
        cam.l.set(B.p.x + b.f.x * 2, B.p.y + 0.12, B.p.z + b.f.z * 2);
        return cam;
      }, 1.8);
      this.snd.bell(86, 0.01);
    },
    bfFly(dt) {
      const b = this.bf, B = this.bfo, L2 = this.L, S2 = this.S, k = L2.keys, mouse = performance.now() - b.mt < 2500 && !(k.left || k.right || k.up || k.down);
      let turn = ((k.left ? 1 : 0) - (k.right ? 1 : 0)) * 1.7, climb = ((k.up ? 1 : 0) - (k.down ? 1 : 0)) * 1.5;
      if (mouse) {
        const dz = (v) => Math.abs(v) < 0.08 ? 0 : v - Math.sign(v) * 0.08;
        turn = -dz(S2.ptr.x) * 2;
        climb = -dz(S2.ptr.y) * 2.4;
      }
      const r = Math.hypot(B.p.x, B.p.z), R6 = rimR(B.p.x, B.p.z) + 30;
      if (r > R6) {
        const e = wrap(Math.atan2(-B.p.x, -B.p.z) - B.yaw);
        turn += clamp2(e, -1, 1) * 1.4 * Math.min(1, (r - R6) / 10);
      }
      b.tr = (b.tr || 0) + (turn - (b.tr || 0)) * Math.min(1, dt * 3);
      b.cl = (b.cl || 0) + (climb - (b.cl || 0)) * Math.min(1, dt * 2.5);
      B.yaw += b.tr * dt;
      const sp = k.run ? 4.2 : 2.3;
      const g = Math.max(height(B.p.x, B.p.z), POND);
      B.p.x += Math.sin(B.yaw) * sp * dt;
      B.p.z += Math.cos(B.yaw) * sp * dt;
      B.p.y = clamp2(B.p.y + b.cl * dt + Math.sin(S2.t * 6.5) * 0.05 * dt * 6, g + 0.3, g + 24);
      B.pitch = -b.cl * 0.18;
      b.f.lerp(V8(Math.sin(B.yaw), 0, Math.cos(B.yaw)), Math.min(1, dt * 2.2)).normalize();
      const dp = B.p.distanceTo(this.perch());
      if (dp > 2) b.far = true;
      if (dp < 0.6 && b.far) this.unfly(true);
    },
    unfly(landed) {
      const b = this.bf;
      if (!b || b.s !== "player") return;
      this.bfly = false;
      delete document.body.dataset.f;
      this.L.keys = {};
      this.S.shot(this.home, 2.6);
      b.back = true;
      if (landed) {
        b.s = "returning";
        b.t = 0;
        b.from = this.bfo.p.clone();
        b.d = 0.5;
      } else {
        b.s = "returning";
        b.t = 0;
        b.from = this.bfo.p.clone();
        b.d = clamp2(this.bfo.p.distanceTo(this.perch()) / 2.2, 2, 9);
      }
    },
    // ---------------------------------------------------------------- the leap off the edge
    async leap() {
      const { S: S2, H: H2, L: L2, snd: snd2 } = this;
      if (this.state !== "on") return;
      this.state = "leap";
      document.body.dataset.s = "vision";
      this.say("");
      this.hush();
      const was = this.mode, tok = this.tok = {};
      L2.on = false;
      L2.fly = true;
      L2.mv = null;
      L2.keys = {};
      this.film = "leap";
      $("#c").style.cursor = "";
      this.lastArch = S2.t + 60;
      const y0 = H2.p.y, yaw = H2.yaw, fx = Math.sin(yaw), fz = Math.cos(yaw), sp0 = Math.max(H2.sp, 7);
      let t = 0, fall = 0, vy = 1.9;
      const C2 = this.clouds, cu = C2.u;
      H2.play("run", 0.3, 0.95);
      this.tick = (dt) => {
        t += dt;
        if (L2.fly !== "still") {
          const sp = sp0 * Math.exp(-t * 0.22);
          H2.p.x += fx * sp * dt;
          H2.p.z += fz * sp * dt;
          H2.p.y = y0;
          vy = Math.max(vy - 2.5 * dt, -3.2);
          H2.lift += vy * dt;
          H2.sp = sp;
        }
        if (C2.m.visible) {
          cu.uD.value += fall * dt;
          cu.uC.value.set(H2.p.x, H2.p.y + H2.lift, H2.p.z);
        }
      };
      snd2.lift(0.8, 6);
      await S2.wait(0.7);
      this.mute = true;
      H2.air.set(-fx * 5, 1.5, -fz * 5);
      this.ring(0.5);
      await S2.wait(0.9);
      S2.tween(3.6, (k) => {
        U.uSpace.value = k;
        U.uNeb.value = k;
      });
      const diss = this.dissolve(3.2, true);
      C2.m.visible = true;
      S2.tween(3, (k) => {
        cu.uA.value = k;
        fall = 11 * k;
        H2.air.set(-fx * 5 * (1 - k), 1.5 + 5 * k, -fz * 5 * (1 - k));
      });
      await S2.wait(1.2);
      H2.play("run", 1.6, 0.42);
      await diss;
      L2.fly = "still";
      const hy = H2.lift, c = V8(), orbit = { p: V8(), l: V8(), f: 46, sway: 0.4 }, a0 = yaw + 2.2, t1 = S2.t;
      S2.shot(() => {
        const u = S2.t - t1, a = a0 + u * 0.07, y = H2.p.y + H2.lift;
        c.set(H2.p.x, y + 1.25, H2.p.z);
        orbit.p.set(c.x + Math.sin(a) * 6.8, c.y + 1.4 + 0.4 * Math.sin(u * 0.3), c.z + Math.cos(a) * 6.8);
        orbit.l.copy(c).y -= 0.2;
        return orbit;
      }, 4);
      await S2.tween(9, (k) => {
        H2.lift = hy - k * 4 + 0.25 * Math.sin(k * 6);
        H2.yaw = yaw + k * 0.5;
      });
      const lx = -1.6 + rnd() * 3.2, lz = -6 + rnd() * 3, A = 64, ly = yaw + 0.5;
      S2.tween(2.2, (k) => {
        cu.uA.value = 1 - 0.4 * k;
      });
      H2.p.set(lx, height(lx, lz), lz);
      H2.lift = A;
      H2.yaw = ly;
      L2.place();
      H2.settleHair(S2.t, S2.wind, 20);
      U.uDis.value.x = lx;
      U.uDis.value.y = lz;
      const back = this.dissolve(6.5, false);
      S2.tween(6, (k) => {
        U.uSpace.value = 1 - k;
        U.uNeb.value = 1 - k;
      });
      const dn = { p: V8(), l: V8(), f: 50, sway: 0.3 }, gx = Math.sin(ly), gz = Math.cos(ly);
      S2.shot(() => {
        const y = H2.p.y + H2.lift;
        dn.p.set(H2.p.x - gx * 7.5 + gz * 2.5, y + 4.4, H2.p.z - gz * 7.5 - gx * 2.5);
        const g = Math.max(height(dn.p.x, dn.p.z), POND) + 0.8;
        dn.p.y = Math.max(dn.p.y, g);
        dn.l.set(H2.p.x + gx * 3, y - 2.2 * Math.min(1, H2.lift / 12) + 0.9, H2.p.z + gz * 3);
        return dn;
      }, 0.01);
      let landed = false;
      await S2.tween(15, (k) => {
        const u = 1 - Math.pow(1 - k, 2.4);
        H2.lift = A * (1 - u);
        fall = 11 * (1 - u) * (1 - u);
        cu.uA.value = 0.6 * (1 - ss2(0.2, 0.6, k));
        H2.air.set(0, 6.5 * (1 - u), 0);
        if (!landed && H2.lift < 9) {
          landed = true;
          H2.play("trot", 1.4, 0.5);
        }
      }, (x) => x);
      H2.lift = 0;
      C2.m.visible = false;
      cu.uA.value = 0;
      H2.air.set(0, 0, 0);
      this.mute = false;
      H2.play("walk", 0.8, 0.55);
      this.ring(0.4);
      snd2.breath(0.45);
      S2.shot(this.home, 3.5);
      await back;
      snd2.lift(0, 6);
      await S2.wait(1.4);
      H2.play("idle", 0.9);
      await S2.wait(1);
      L2.fly = false;
      this.tick = null;
      this.film = null;
      H2.sp = 0;
      L2.gait = "?";
      L2.setGait("idle", 0.8);
      this.state = "on";
      document.body.dataset.s = "on";
      this.lastArch = S2.t;
      if (was === "lead") {
        this.mode = "free";
        this.lead(true);
      } else {
        const tk = this.tok = {};
        S2.wait(2.5).then(() => this.tok === tk && this.graze(tk));
      }
    }
  };

  // src/rest.js
  var rest = {
    restInit() {
      this.quiet = 0;
      this.lying = null;
      this.lt = {};
    },
    // movement input or Wisdom: the quiet starts again, and a lying horse gets up
    poke() {
      this.quiet = 0;
      if (this.lying && this.lying !== "up") this.rise();
    },
    restTick(dt) {
      const { H: H2, L: L2 } = this;
      if (this.state !== "on" || this.film || this.bfly) {
        this.quiet = 0;
        return;
      }
      if (this.qup && performance.now() - this.qup > 1500 && L2.on && (this.held || L2.kd) && L2.wantV > 0.3 && H2.sp > 0.6) this.hush();
      this.quiet += dt;
      const still = H2.sp < 0.08 && !L2.mv && !L2.wet && !(L2.rim > 0.1) && !(L2.on && L2.wantV > 0.05) && !H2.lift;
      if (!this.lying && still && this.quiet > 30) this.lieDown();
      if (!this.lying) return;
      L2.resting = Math.max(L2.resting || 0, 0.15);
      H2.yaw = this.lieYaw;
      if (this.lying !== "up" && L2.on && L2.wantV > 0.3) this.rise();
      if (this.lying === "down" && H2.lie >= 1) this.lying = "lying";
      if (this.lying === "lying") H2.droop = Math.max(0, Math.min(1, (H2.droop || 0) + (H2.lookW > 0.1 ? -dt * 0.9 : dt / 28)));
    },
    lieDown() {
      const { H: H2, L: L2, S: S2 } = this, tok = this.lt = {};
      this.lying = "down";
      this.tok = {};
      if (L2.mv) {
        L2.mv.r(false);
        L2.mv = null;
      }
      L2.setGait("idle", 0.8);
      H2.look = null;
      H2.lookW = 0;
      this.lieYaw = H2.yaw;
      H2.lieUp = false;
      H2.droop = 0;
      this.snd.breath(0.25);
      const u0 = H2.lie;
      S2.tween(5.2 * (1 - u0), (k) => {
        if (this.lt === tok) H2.lie = u0 + (1 - u0) * k;
      }).then(() => {
        if (this.lt === tok) {
          H2.lie = 1;
          this.drowse(tok);
        }
      });
    },
    // dozing: a slow breath, an ear now and then, sometimes a look round, and the head goes down a little further
    async drowse(tok) {
      const { H: H2, S: S2 } = this, ok = () => this.lt === tok;
      while (ok()) {
        await S2.wait(4 + rnd() * 7);
        if (!ok()) return;
        if (rnd() < 0.4) {
          const c = S2.cam.position;
          H2.look = rnd() < 0.35 ? V8(c.x, c.y, c.z) : V8(H2.p.x + rnd() * 24 - 12, H2.p.y + 0.6 + rnd() * 2, H2.p.z + rnd() * 24 - 12);
          await S2.tween(1.5, (k) => {
            if (ok()) H2.lookW = k * 0.6;
          });
          await S2.wait(1.6 + rnd() * 2.4);
          if (!ok()) return;
          await S2.tween(1.8, (k) => {
            if (ok()) H2.lookW = 0.6 * (1 - k);
          });
          if (ok()) H2.look = null;
        } else {
          H2.flick = 1;
          H2.flickL = rnd() < 0.5;
          if (rnd() < 0.3) {
            await S2.wait(0.5);
            if (ok()) {
              H2.flick = 1;
              H2.flickL = !H2.flickL;
            }
          }
        }
      }
    },
    // up again, front legs first, in under three seconds. Resolves when it stands.
    rise() {
      const { H: H2, L: L2, S: S2 } = this;
      if (!this.lying) return Promise.resolve();
      if (this.lying === "up") return this.up;
      const tok = this.lt = {}, was = this.lying, u0 = H2.lie;
      this.lying = "up";
      H2.droop = 0;
      H2.lookW *= 0.5;
      H2.look = null;
      if (was === "lying" || u0 > 0.97) H2.lieUp = true;
      const d = H2.lieUp ? 2.2 * u0 : Math.max(0.5, 2 * u0);
      return this.up = S2.tween(d, (k) => {
        if (this.lt === tok) H2.lie = u0 * (1 - k);
      }).then(() => {
        if (this.lt !== tok) return;
        H2.lie = 0;
        H2.lieUp = false;
        this.lying = null;
        this.quiet = 0;
        L2.resting = 0.1;
        if (this.mode === "free" && this.state === "on") {
          const t2 = this.tok = {};
          S2.wait(1.2).then(() => this.tok === t2 && this.mode === "free" && this.graze(t2));
        }
      });
    }
  };

  // src/main.js
  var $2 = (s) => document.querySelector(s);
  var calm = matchMedia("(prefers-reduced-motion:reduce)").matches;
  var touch = matchMedia("(hover:none)").matches;
  var snd = new Sound();
  var S;
  var H;
  var L;
  var app;
  var titleFx;
  var Director = class {
    constructor() {
      this.S = S;
      this.H = H;
      this.L = L;
      this.snd = snd;
      this.state = "intro";
      this.mode = "free";
      this.bag = [];
      this.tok = {};
      this.vy = L.yaw;
      this.home = () => L.camShot();
      this.idle = 0;
      this.lastArch = -99;
      this.moodTo = 0;
    }
    face(yaw, d = 1.2) {
      const a = H.yaw, e = wrap(yaw - a);
      if (Math.abs(e) < 0.05) return Promise.resolve();
      H.play("walk", 0.35, 0.55);
      return S.tween(Math.max(d, Math.abs(e) * 0.9), (k) => {
        H.yaw = a + e * k;
        if (k > 0.82 && H.clip.c === "walk") H.play("idle", 0.7);
      });
    }
    // ---- left to itself, the horse grazes, looks up, and wanders a little
    async graze(tok) {
      const ok = () => this.tok === tok && this.state === "on" && this.mode === "free";
      H.look = null;
      while (ok()) {
        L.setGait("rest", 1.5);
        await S.wait(6 + rnd() * 7);
        if (!ok()) return;
        L.setGait("idle", 1.4);
        await S.wait(1.3);
        if (!ok()) return;
        const c = S.cam.position;
        H.look = rnd() < 0.5 ? V8(c.x, c.y, c.z) : V8(H.p.x + rnd() * 24 - 12, H.p.y + 1.6 + rnd() * 3, H.p.z + rnd() * 24 - 12);
        await S.tween(0.8, (k) => {
          if (ok()) H.lookW = k * 0.85;
        });
        if (rnd() < 0.4) snd.breath(0.3);
        if (rnd() < 0.3 && ok()) H.gesture("toss", 1, 1.1);
        await S.wait(2 + rnd() * 2.6);
        if (!ok()) return;
        await S.tween(0.7, (k) => {
          if (ok()) H.lookW = 0.85 * (1 - k);
        });
        if (!ok()) return;
        if (rnd() < 0.7 && this.quiet < 20) {
          const a = H.yaw + (rnd() - 0.5) * 2.6, d = 2.5 + rnd() * 5;
          const x = H.p.x + Math.sin(a) * d, z = H.p.z + Math.cos(a) * d;
          if (Math.hypot(x, z) < 130 && pondE(x, z) > 1.1 && !S.hits.some((h) => Math.hypot(h.x - x, h.z - z) < h.r + 1.2)) await L.go(x, z, { v: 1 + rnd() * 0.2 });
        }
        if (!ok()) return;
      }
    }
    say(t, ms) {
      const p = $2("#hint");
      clearTimeout(this.ht);
      if (!t) {
        p.classList.remove("on");
        return;
      }
      p.textContent = t;
      p.classList.add("on");
      if (ms) this.ht = setTimeout(() => p.classList.remove("on"), ms);
    }
    async lead(quiet) {
      if (this.state !== "on" || this.mode === "lead") return;
      this.mode = "lead";
      this.tok = {};
      document.body.dataset.m = "lead";
      H.u.uHover.value = 0;
      L.halt(0.7);
      H.look = null;
      L.resting = 1.2;
      L.hold = -1;
      H.off.ear = 0.12;
      const c = S.cam.position;
      H.look = V8(c.x, c.y, c.z);
      S.tween(0.6, (k) => {
        if (this.mode === "lead") H.lookW = Math.max(H.lookW, k * 0.8);
      });
      if (!quiet) {
        H.gesture("nod", 1, 0.8);
        snd.breath(0.5);
        snd.bell(81, 0.02);
        snd.bell(86, 0.014);
      }
      L.on = true;
      this.idleT = 0;
    }
    rest(quiet) {
      if (this.mode !== "lead") return;
      this.mode = "free";
      document.body.dataset.m = "free";
      L.on = false;
      L.stick = null;
      L.halt(1);
      H.off.ear = 0;
      if (!quiet) H.gesture("nod", 1, 1);
      const tok = this.tok = {};
      S.tween(1, /* @__PURE__ */ ((a) => (k) => H.lookW = a * (1 - k))(H.lookW));
      S.wait(1.6).then(() => this.tok === tok && this.graze(tok));
    }
    // a click or a tap on the horse: it turns its head to you, and nods or flicks an ear
    pet() {
      if (this.state !== "on" || S.t - (this.petT || -9) < 1.6) return;
      this.petT = S.t;
      const c = S.cam.position;
      if (this.lying) {
        H.flick = 1;
        H.flickL = rnd() < 0.5;
        return;
      }
      this.poke();
      H.look = V8(c.x, c.y, c.z);
      S.tween(0.5, (k) => {
        H.lookW = Math.max(H.lookW, k * 0.8);
      });
      H.gesture(rnd() < 0.6 ? "nod" : "toss", 1, 0.9);
      snd.breath(0.45);
      const lv = H.look;
      S.wait(2.4).then(() => {
        if (H.look === lv) {
          const w0 = H.lookW;
          S.tween(1.2, (k) => {
            if (H.look === lv) H.lookW = w0 * (1 - k);
          });
        }
      });
    }
    // ---- wisdom
    async wisdom(force) {
      if (this.state !== "on") return;
      this.quiet = 0;
      this.hintUp = false;
      if (this.lying) {
        if (this.rising) return;
        this.rising = 1;
        await this.rise();
        this.rising = 0;
        if (this.state !== "on") return;
      }
      this.state = "vision";
      document.body.dataset.s = "vision";
      this.say("");
      this.hush();
      const was = this.mode;
      this.tok = {};
      L.mv && L.mv.r(false);
      L.mv = null;
      L.on = false;
      L.rate = 0;
      $2("#c").style.cursor = "";
      L.setGait("idle", 0.8);
      for (let i = 0; i < 50 && H.sp > 0.25; i++) await S.wait(0.1);
      H.off.ear = 0;
      if (!this.bag.length) {
        const all = Object.keys(FILMS).filter((k) => !calm || FILMS[k]);
        for (let i = all.length - 1; i > 0; i--) {
          const j = Math.random() * (i + 1) | 0;
          [all[i], all[j]] = [all[j], all[i]];
        }
        if (!this.last && all.includes("gallop")) all.push(all.splice(all.indexOf("gallop"), 1)[0]);
        else if (all[all.length - 1] === this.last) all.unshift(all.pop());
        this.bag = all;
      }
      const v = force || this.force || this.bag.pop();
      this.last = v;
      this.film = v;
      this.vy = L.yaw;
      const p0 = H.p.clone(), y0 = H.yaw;
      this.began = { x: p0.x, z: p0.z, y: y0 };
      snd.breath(0.3);
      H.gesture("bow", 1, 1.9);
      await S.wait(1.2);
      await this[v]();
      this.film = null;
      S.skyV = 65e-4;
      L.drive = false;
      this.star = this.mute = false;
      H.lookW *= 0.5;
      L.gait = "?";
      L.setGait("idle", 0.8);
      snd.chord();
      this.state = "on";
      document.body.dataset.s = "on";
      this.quote();
      if (was === "lead") {
        this.mode = "free";
        this.lead(true);
      } else {
        const tok = this.tok = {};
        S.wait(2.5).then(() => this.tok === tok && this.graze(tok));
      }
    }
    quote(film, pin) {
      let st = { seen: [] };
      try {
        const v = JSON.parse(localStorage.getItem("horse.quotes.seen"));
        if (v && Array.isArray(v.seen)) st = v;
      } catch (e) {
      }
      const id = pin && Q[pin] ? pin : pickQuote(film || this.film || this.last, st);
      if (pin && !st.seen.includes(pin)) st.seen.push(pin);
      try {
        localStorage.setItem("horse.quotes.seen", JSON.stringify(st));
      } catch (e) {
      }
      const q = Q[id], b = $2("#quote"), t = $2("#qt");
      clearTimeout(this.qo);
      t.textContent = "";
      let d = calm ? 0 : 1;
      const txt = q[3] ? q[0] : "“" + q[0] + "”";
      for (const w of txt.split(" ")) {
        const s = document.createElement("span");
        s.textContent = w;
        s.style.animationDelay = (calm ? 0 : d).toFixed(2) + "s";
        d += calm ? 0 : 0.16;
        t.append(s, " ");
      }
      $2("#qa").textContent = "— " + (q[3] ? "after " : "") + q[1] + ", " + q[2];
      $2("#qa").style.animationDelay = d + 0.5 + "s";
      $2("#sr").textContent = txt + " " + $2("#qa").textContent.slice(2);
      b.classList.remove("on");
      void b.offsetWidth;
      b.classList.add("on");
      this.qfx.gather([...t.children]);
      this.qup = performance.now();
      this.qm = 0;
    }
    hush() {
      clearTimeout(this.qo);
      if (!$2("#quote").classList.contains("on")) return;
      $2("#quote").classList.remove("on");
      this.qfx.stop();
      this.qup = 0;
    }
    // ---- each frame
    update(dt) {
      const px = H.p.x, pz = H.p.z;
      L.move(dt);
      L.camera(dt);
      this.tick && this.tick(dt);
      if (L.resting > 0) L.resting -= dt;
      this.restTick(dt);
      const w = S.wisp, lead = this.mode === "lead" && this.state === "on";
      let show = false;
      if (lead && !L.kd && L.stick && L.stick.m > 0) {
        const m = 2.6 + Math.min(1, L.stick.m) * 9, x = H.p.x + L.hx * m, z = H.p.z + L.hz * m;
        w.update(dt, x, Math.max(height(x, z), POND) + 0.95, z, true);
        show = true;
      }
      if (!show) w.update(dt, 0, 0, 0, false);
      if (lead) {
        this.idleT = L.kd || L.stick && L.stick.m > 0 || H.sp > 0.3 ? 0 : (this.idleT || 0) + dt;
        if (this.idleT > 4) this.rest(true);
      }
      if (this.hintUp && L.wantV > 0.3) {
        this.hintUp = false;
        const t = $2("#hint").textContent;
        setTimeout(() => $2("#hint").textContent === t && this.say(""), 2500);
      }
      if (lead && !this.toldRun) {
        if (L.gait === "run") this.toldRun = 1;
        else if (H.sp > 0.5 && (this.walkT = (this.walkT || 0) + dt) > 9) {
          this.toldRun = 1;
          this.say(touch ? "Drag further to gallop" : "Hold Shift to gallop", 5e3);
        }
      }
      if (lead && H.sp > 0.5 && !this.way && (this.walked = (this.walked || 0) + dt) > 26) {
        this.way = 1;
        if (H.p.z > GATE.z && this.moodTo === 0) this.say("The path runs to a gate, and past the gate to an arch.", 8e3);
      }
      if (lead) {
        const still = H.sp < 0.15;
        L.still = still ? L.still + dt : 0;
        const wp = w.p;
        if (show || w.on > 0.2) {
          H.look = wp;
          const want = still ? 0.72 : 0.34;
          H.lookW += (want - H.lookW) * Math.min(1, dt * 1.5);
        } else H.lookW += (0 - H.lookW) * Math.min(1, dt * 1.5);
        if (L.still > 11 && L.gait === "idle") L.setGait("rest", 1.6);
        if (L.gait === "rest") {
          H.lookW *= Math.exp(-dt * 3);
          if (L.vt > 0) L.setGait("idle", 0.8);
        }
        if (L.still > 5 && rnd() < dt * 0.05) H.gesture(rnd() < 0.5 ? "toss" : "nod", 1, 1.1);
      }
      if (this.state === "on") {
        if ((pz - GATE.z) * (H.p.z - GATE.z) < 0 && Math.abs(H.p.x - GATE.x) < 2.2) this.turnSky();
        if ((pz - ARCH.z) * (H.p.z - ARCH.z) < 0 && Math.abs(H.p.x - ARCH.x) < 2.4 && S.t - this.lastArch > 30 && !(H.sp > 5 && L.gait === "run" && Math.cos(H.yaw) < -0.85)) {
          this.lastArch = S.t;
          S.wait(0.9).then(() => this.wisdom());
        }
      }
      if (this.moodTo !== this.moodAt || this.moodAt === void 0) this.paint();
    }
    turnSky() {
      const a = this.moodTo, b = a + 1;
      this.moodTo = b;
      snd.chord();
      S.wind.blow(0.7, 12, -20);
      this.ring(0.6);
      S.tween(16, (k) => {
        U.uMood.value = (a + (b - a) * k) % 4;
      }).then(() => {
        this.moodAt = b;
      });
    }
    paint() {
      if (!moodColors) {
        this.moodAt = this.moodTo;
        return;
      }
      const c = this.mc = moodColors(U.uMood.value, this.mc), n = this.nw || (this.nw = new T14.Color()), soft = (to, from, k) => {
        const g = from.r * 0.3 + from.g * 0.55 + from.b * 0.15;
        n.setRGB(g * 0.97, g, g * 1.06);
        to.copy(from).lerp(n, k);
      };
      U.uFog.value.copy(c.fog);
      U.uFogW.value.copy(c.fogW);
      const m0 = Math.min(1, Math.min(U.uMood.value, 4 - U.uMood.value));
      soft(S.moonL.color, c.moon, 0.6 * m0);
      soft(S.fill.color, c.fill, 0.86 * m0);
      soft(S.warm.color, c.warm, 0.62);
      soft(S.hemi.color, c.hemiSky, 0.88 * m0);
      soft(S.hemi.groundColor, c.hemiGround, 0.8 * m0);
      if (this.moodAt === void 0) this.moodAt = this.moodTo;
    }
  };
  Object.assign(Director.prototype, visions, play, rest);
  var FILMS = { gallop: 0, constellation: 1, moon: 0, aurora: 1, eye: 0, mirror: 1, eclipse: 1, giant: 1, year: 0, bloom: 1, shower: 1 };
  var ray = new T14.Raycaster();
  var box2 = new T14.Box3(new T14.Vector3(-0.55, -0.1, -1.45), new T14.Vector3(0.55, 2.25, 1.7));
  var im = new T14.Matrix4();
  var lr = new T14.Ray();
  var hit = (x, y) => {
    ray.setFromCamera({ x: x / S.w * 2 - 1, y: 1 - y / S.h * 2 }, S.cam);
    lr.copy(ray.ray).applyMatrix4(im.copy(H.group.matrixWorld).invert());
    return lr.intersectsBox(box2);
  };
  function boot() {
    const c = $2("#c");
    try {
      S = new Stage(c, window.__OPT || {});
    } catch (e) {
      console.error(e);
      document.body.dataset.s = "fail";
      return;
    }
    H = S.horse;
    L = new Lead(S);
    L.camShot = () => L.shot;
    S.still = calm;
    window.__extra && window.__extra(S);
    app = new Director();
    app.qfx = quoteStars(calm);
    {
      const h1 = $2("h1"), words = h1.textContent.trim().split(/\s+/), line = document.createElement("span");
      line.className = "ln";
      h1.textContent = "";
      h1.append(line);
      words.forEach((w, i) => {
        const sp = document.createElement("span");
        sp.textContent = w;
        sp.style.animationDelay = (0.9 + i * 0.4).toFixed(2) + "s";
        line.append(sp, " ");
      });
      titleFx = quoteStars(calm, { budget: 1200, glints: 0.16 });
      if (!window.__DEV) (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => {
        h1.classList.add("go");
        if (["load", "title"].includes(document.body.dataset.s)) titleFx.gather([...line.children]);
      });
    }
    if (S.herd) FILMS.herd = 0;
    if (S.wings) FILMS.wings = 0;
    if (S.cam.aspect < 0.85) {
      S.moon0.set(-0.15, 0.37, -0.92).normalize();
      S.moonDir.copy(S.moon0);
    }
    const LK = lookouts(ARCH, S.moon0);
    L.edge = (x, z) => lookoutAt(LK, x, z);
    L.onLeap = () => app.leap();
    app.clouds = new FallClouds(S.scene);
    window.__bfly = new Butterfly(S.scene);
    app.bfInit();
    app.restInit();
    app.dark = new DarkHorse(S.scene, H, S.isles.dark, LK[2], { force: window.__DEV ? window.__dark : void 0 });
    if (window.__DEV) app.secret = { butterfly: () => app.bfSpawn(true), fly: () => app.fly(), leap: () => app.leap(), dark: (v = true) => {
      app.dark.here = v;
      app.dark.from = 0;
      app.dark.gone = false;
    }, lookouts: LK, rimR };
    H.p.set(S.cam.aspect < 0.85 ? -0.3 : -1.2, 0, -5);
    H.p.y = height(H.p.x, H.p.z);
    H.yaw = 1.9;
    H.play("eating", 0.01, 0.85);
    L.gait = "rest";
    L.place();
    L.yaw = Math.PI + 0.1;
    L.camera(0.01);
    S.shot(app.home, 0);
    for (let i = 0; i < 50; i++) H.update(1 / 45, i / 45, S.wind);
    H.settleHair(0, S.wind, 60);
    H.onStep = (k) => {
      const d = Math.hypot(H.p.x - S.cam.position.x, H.p.z - S.cam.position.z);
      if (app.mute) return;
      const wet = app.wade || L.wet && !app.film;
      if (wet) {
        const b = H.bones[H.B[["front_leg_leaf_l", "front_leg_leaf_r", "back_leg_leaf_l", "back_leg_leaf_r"][k]]].matrixWorld.elements;
        S.water.drop(b[12], b[14], app.wade ? 0.55 : 0.4);
      }
      snd.step(clamp2(5 / (d + 1.5), 0.05, 1), H.clip.c !== "walk", app.star, wet);
    };
    S.onGate = (w) => {
      const d = Math.hypot(H.p.x - GATE.x, H.p.z - GATE.z);
      if (d < 30) snd.creak && snd.creak(w);
    };
    const frame = (dt) => {
      app.update(dt);
      S.update(dt);
      S.herd.update(dt, S.t, H);
      S.wings.update(dt, S.t);
      S.isles.update(S.t);
      S.under.update(S.t);
      app.dark.update(dt, S.t, S.cam);
      app.bfUpdate(dt);
      const P2 = S.cam.position;
      let td = 99;
      for (const t of S.trees.all) td = Math.min(td, Math.hypot(P2.x - t.x, P2.z - t.z));
      snd.update(S.wind.at(P2.x, P2.z), S.wind.at(P2.x - 3, P2.z + 1), S.wind.breeze, { tree: clamp2(1.25 - td / 26, 0.12, 1), water: Math.max(clamp2(1.15 - Math.hypot(P2.x + 20, P2.z + 35) / 34, 0, 1), clamp2(1 - streamD(P2.x, P2.z) / 14, 0, 0.8), clamp2(1 - Math.hypot(P2.x - S.stream.end.x, P2.z - S.stream.end.z) / 30, 0, 1)), rim: L.rim || 0, field: app.film && U.uDis.value.z > 50 ? 0 : 1, rest: app.state === "on" && app.mode === "free" && H.sp < 0.3 ? 1 : 0, mood: app.moodTo });
    };
    Object.assign(window, window.__DEV ? { S, H, L, app, U, frame, snd, TH: T14, V2: V8, height2: height, GATE2: GATE, ARCH2: ARCH, FILMS, $: $2 } : {});
    const P = /* @__PURE__ */ new Map();
    let down = null, pinch = 0;
    const on = () => app.state === "on";
    const set = (e) => {
      S.ptr.x = e.clientX / S.w * 2 - 1;
      S.ptr.y = e.clientY / S.h * 2 - 1;
    };
    const stickEl = $2("#stick"), [ring, dot] = stickEl.children, endStick = () => {
      L.stick = null;
      stickEl.classList.remove("on");
    };
    const lead = (d, e) => {
      const dx = e.clientX - d.x, dy = e.clientY - d.y, n2 = Math.hypot(dx, dy), R6 = Math.min(S.w, S.h) * 0.24, k = Math.min(1, R6 * 1.15 / (n2 || 1));
      L.stick = n2 < 12 ? { m: 0, f: 0, s: 0 } : { m: Math.min(1.2, (n2 - 12) / R6), f: -dy / n2, s: dx / n2 };
      ring.style.transform = `translate(${d.x}px,${d.y}px)`;
      dot.style.transform = `translate(${d.x + dx * k}px,${d.y + dy * k}px)`;
      stickEl.classList.add("on");
    };
    const wake = () => {
      snd.start();
      sync();
    };
    addEventListener("pointerdown", wake, { capture: true });
    addEventListener("keydown", wake, { capture: true });
    c.addEventListener("pointerdown", (e) => {
      const mouse = e.pointerType === "mouse";
      if (!mouse) app.held = true;
      P.set(e.pointerId, e);
      down = { x: e.clientX, y: e.clientY, t: performance.now(), far: 0, horse: on() && hit(e.clientX, e.clientY), lx: e.clientX, ly: e.clientY, mouse };
      if (P.size === 2) {
        const [a, b] = [...P.values()];
        pinch = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
        endStick();
      }
      try {
        c.setPointerCapture(e.pointerId);
      } catch (_) {
      }
      if (app.bfly) {
        set(e);
        down = null;
        return;
      }
      if (app.bfHit(e.clientX, e.clientY, !mouse)) {
        down = null;
        app.fly();
        return;
      }
      if (mouse) c.style.cursor = "grabbing";
    });
    c.addEventListener("pointermove", (e) => {
      if (app.bfly) {
        set(e);
        app.bf.mt = performance.now();
        return;
      }
      if (P.has(e.pointerId)) {
        const o = P.get(e.pointerId);
        P.set(e.pointerId, e);
        if (P.size === 2) {
          const [a, b] = [...P.values()], d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
          if (pinch) L.zoom(Math.pow(pinch / d, 1.1));
          pinch = d;
          L.turn((e.clientX - o.clientX) / S.w * 1.6, (e.clientY - o.clientY) / S.h * 0.8);
          if (down) down.far = 99;
          return;
        }
      }
      if (down && P.size === 1) {
        const dx = e.clientX - down.lx, dy = e.clientY - down.ly;
        down.far = Math.max(down.far, Math.hypot(e.clientX - down.x, e.clientY - down.y));
        down.lx = e.clientX;
        down.ly = e.clientY;
        if (!on()) return;
        if (down.mouse) {
          if (down.far > 4) L.turn(dx / S.h * 2.6, dy / S.h * 1.7);
          set(e);
          return;
        }
        if (down.far > 12 || L.stick) {
          if (!L.stick) {
            app.poke();
            if (app.mode !== "lead") {
              app.lead(true);
              L.resting = 0.2;
            }
          }
          if (app.mode !== "lead") app.lead(true);
          lead(down, e);
        }
        return;
      }
      if (e.pointerType === "mouse") {
        set(e);
        if (on()) {
          const h = hit(e.clientX, e.clientY);
          H.u.uHover.value += ((h ? 1 : 0) - H.u.uHover.value) * 0.5;
          c.style.cursor = h || app.bfHit(e.clientX, e.clientY) ? "pointer" : "grab";
        }
      }
    });
    const up = (e) => {
      P.delete(e.pointerId);
      if (!P.size) app.held = false;
      if (P.size < 2) pinch = 0;
      if (app.bfly) {
        down = null;
        return;
      }
      const d = down;
      down = null;
      endStick();
      if (P.size) return;
      c.style.cursor = on() ? "grab" : "";
      if (!d || !on()) return;
      const tap = d.far < 9 && performance.now() - d.t < 450;
      if (!tap) return;
      if (d.horse) app.pet();
      else if (app.qup && performance.now() - app.qup > 1200) app.hush();
      else if (app.hintUp) app.nudge();
    };
    c.addEventListener("pointerup", up);
    c.addEventListener("pointercancel", (e) => {
      P.delete(e.pointerId);
      down = null;
      endStick();
      if (P.size < 2) pinch = 0;
      if (!P.size) app.held = false;
    });
    c.addEventListener("wheel", (e) => {
      e.preventDefault();
      L.zoom(Math.exp(clamp2(e.deltaY, -120, 120) * 16e-4));
    }, { passive: false });
    const photo = (quit) => {
      const b = document.body;
      if (!b.dataset.p) {
        if (quit) return;
        b.dataset.p = "1";
        return;
      }
      if (!quit) {
        try {
          S.render();
          const a = document.createElement("a");
          a.href = c.toDataURL("image/jpeg", 0.93);
          a.download = "horse-of-wisdom-" + (/* @__PURE__ */ new Date()).toISOString().slice(0, 19).replace(/[:T]/g, "-") + ".jpg";
          document.body.append(a);
          a.click();
          a.remove();
          $2("#sr").textContent = "Picture saved";
        } catch (e) {
          console.warn(e);
        }
      }
      delete b.dataset.p;
    };
    app.nudge = () => {
      const p = $2("#hint");
      if (!p.textContent) return;
      p.classList.remove("hop");
      void p.offsetWidth;
      p.classList.add("on", "hop");
    };
    const K = { ArrowUp: "up", KeyW: "up", ArrowDown: "down", KeyS: "down", ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right", ShiftLeft: "run", ShiftRight: "run" };
    addEventListener("keydown", (e) => {
      const k = K[e.code];
      if (k && !e.metaKey && !e.ctrlKey) {
        if (app.bfly) {
          e.preventDefault();
          L.keys[k] = 1;
          return;
        }
        if (k !== "run" && e.repeat) {
          e.preventDefault();
          if (!app.bfly && app.state === "on" && app.mode !== "lead") app.lead(true);
        } else if (k !== "run") {
          e.preventDefault();
          app.poke();
          if (app.qup && performance.now() - app.qup > 1200) app.hush();
          if (app.mode !== "lead") {
            app.lead(true);
            L.resting = 0.2;
          }
        }
        L.keys[k] = 1;
      } else if (e.code === "KeyP" && !e.metaKey && !e.ctrlKey) photo();
      else if (e.code === "Escape") document.body.dataset.p ? photo(true) : app.bfly ? app.unfly() : app.hush();
      else if (e.code === "Space" && document.activeElement === document.body) {
        e.preventDefault();
        app.ask();
      } else if (e.key === "+" || e.key === "=") L.zoom(0.85);
      else if (e.key === "-") L.zoom(1.18);
    });
    addEventListener("keyup", (e) => {
      const k = K[e.code];
      if (k) L.keys[k] = 0;
    });
    addEventListener("blur", () => {
      L.keys = {};
    });
    const star = starButton($2("#wisdom"), { calm });
    app.ask = () => {
      if (app.state !== "on" || app.bfly) return;
      const v = V8(H.p.x, H.p.y + 1.5, H.p.z).project(S.cam);
      star.send((v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight);
      app.wisdom();
    };
    $2("#wisdom").onclick = (e) => {
      app.ask();
      e.currentTarget.blur();
    };
    const sync = () => {
      const b = $2("#sound"), o = snd.on && snd.ready;
      b.setAttribute("aria-pressed", o);
      b.querySelector("span").textContent = !snd.ready ? "Turn on sound" : o ? "Sound on" : "Sound off";
    };
    let first = true;
    $2("#sound").onclick = () => {
      if (first) first = false;
      else snd.toggle();
      sync();
    };
    addEventListener("pointerdown", (e) => {
      if (!e.target.closest("#sound")) first = false;
    }, { capture: true });
    sync();
    addEventListener("resize", () => S.resize());
    document.addEventListener("visibilitychange", () => {
      if (snd.ready) document.hidden ? snd.x.suspend() : snd.on && snd.x.resume();
    });
    const open = () => {
      document.body.dataset.s = "title";
      let seen = null;
      try {
        seen = localStorage.getItem("horse-seen");
        localStorage.setItem("horse-seen", "1");
      } catch (_) {
      }
      const D = calm ? 0 : seen ? 4.5 : 9;
      let done = false;
      const fin = (cut) => {
        if (done) return;
        done = true;
        removeEventListener("pointerdown", skip, true);
        removeEventListener("keydown", skip, true);
        if (D) S.shot(app.home, cut ? 1.4 : 0);
        app.state = "on";
        document.body.dataset.s = "on";
        document.body.dataset.m = "free";
        titleFx.stop();
        app.say(touch ? "Drag anywhere to lead the horse" : "W A S D to walk · drag to look around", 16e3);
        app.hintUp = true;
        app.graze(app.tok);
      }, skip = () => fin(true);
      if (!D) {
        setTimeout(fin, 1500);
        return;
      }
      addEventListener("pointerdown", skip, true);
      addEventListener("keydown", skip, true);
      app.glide(D, () => fin(false));
    };
    app.glide = (D, end) => {
      const home = app.home, h = home(), bx = h.p.x - h.l.x, bz = h.p.z - h.l.z, bl = Math.hypot(bx, bz) || 1, ux = bx / bl, uz = bz / bl, t0 = S.t, pt = (r, y) => V8(ux * r, y, uz * r);
      const P2 = [pt(D > 5 ? 360 : 250, D > 5 ? -46 : -22), pt(235, 10), pt(115, 44), null], A = V8(0, -28, 0), q = V8(), l = V8();
      let over = false;
      S.shot(() => {
        const k = Math.min(1, (S.t - t0) / D), u = k * k * (3 - 2 * k), b = home();
        P2[3] = b.p;
        const w = 1 - u;
        q.set(0, 0, 0).addScaledVector(P2[0], w * w * w).addScaledVector(P2[1], 3 * w * w * u).addScaledVector(P2[2], 3 * w * u * u).addScaledVector(P2[3], u * u * u);
        const g = Math.max(height(q.x, q.z), POND) + 1.2;
        if (Math.hypot(q.x, q.z) < rimR(q.x, q.z) + 3 && q.y < g) q.y = g;
        l.copy(A).lerp(b.l, ss2(0.28, 0.92, k));
        if (k >= 1 && !over) {
          over = true;
          setTimeout(end, 0);
        }
        return { p: q, l, f: lerp2(42, b.f, ss2(0.5, 1, k)), sway: 0 };
      }, 0);
    };
    if (window.__DEV) {
      app.state = "on";
      document.body.dataset.s = "on";
      document.body.dataset.m = "free";
      return;
    }
    let last2 = 0, n = 0, acc = 0, cnt = 0, level = 0;
    const loop = (now) => {
      requestAnimationFrame(loop);
      const raw = now - last2, dt = Math.min(0.05, raw / 1e3 || 0.016);
      last2 = now;
      frame(dt);
      S.render();
      if (++n === 3) open();
      if (n > 50 && raw < 400) {
        acc += raw;
        if (++cnt === 70) {
          const a = acc / cnt;
          acc = cnt = 0;
          if (a > 23 && level < 7) {
            level++;
            if (level === 1) {
              S.maxD = 1.25;
              S.resize();
            } else if (level === 2) {
              S.water.scale = 0.33;
              S.resize();
              S.grass.thin(0.7);
            } else if (level === 3) {
              S.maxD = 1;
              S.resize();
            } else if (level === 4) S.grass.thin(0.45);
            else if (level === 5) {
              H.hairMesh.geometry.instanceCount = H.hairMesh.geometry.instanceCount * 0.6 | 0;
              S.trees.all.forEach((t) => t.far = 1);
            } else if (level === 6) {
              S.noMirror = true;
              S.water.u.uHas.value = 0;
            } else {
              S.maxD = 0.75;
              S.resize();
            }
          }
        }
      }
    };
    requestAnimationFrame(loop);
  }
  if (document.readyState === "loading") addEventListener("DOMContentLoaded", () => setTimeout(boot, 30));
  else setTimeout(boot, 30);
})();
