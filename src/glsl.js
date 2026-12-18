// Shared GLSL: noise, the shape of the land, the wind field, and the dissolve that takes the field away.
export const NOISE = `
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float vn3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
            mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
float fbm3(vec3 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*vn3(p);p=p*2.03+7.1;a*=.5;}return s;}
`;
export const WD = [0.944, -0.33]; // wind direction
// The land, written once and used by both the GPU and the horse's feet. Plain float maths only.
// Start at the origin. A path runs north (-z) through the gate to the round arch at the rim.
// Pond to the north-west, a knoll with standing stones to the north-east, a cliff all around near r = 150.
const LAND = {
  pathX: ['float z', `return 5.*sin(z*.04)+2.2*sin(z*.093+1.)-1.851;`],
  // the moon and dark lookouts stand on short spurs of land, so from beside the horse you see the lip fall away to either side
  spurR: ['float a,float b', `float s1=(1.-min(a*LK1X+b*LK1Z,1.))*SPK,s2=(1.-min(a*LK2X+b*LK2Z,1.))*SPK;return SPD*(exp(-s1*s1)+exp(-s2*s2));`],
  rimR: ['float x,float z', `float r=sqrt(x*x+z*z)+1e-4,a=x/r,b=z/r;return 150.+7.*(4.*a*a*a-3.*a)+12.*a*b+4.*(4.*b*b*b-3.*b)-COVED*exp(-(1.-min(a*COVEX+b*COVEZ,1.))*COVEK)+spurR(a,b);`],
  // the open places on the rim: 0..1, where the lip falls away and no trees grow (the three lookouts, and the cove of the waterfall)
  lookK: ['float a,float b', `return max(max(exp(-(1.-a*LK0X-b*LK0Z)*LKK),exp(-(1.-a*LK1X-b*LK1Z)*LKK)),max(exp(-(1.-a*LK2X-b*LK2Z)*LKK),.8*exp(-(1.-a*COVEX-b*COVEZ)*COVEK*.5)));`],
  // the brook from the pond to the cove: u runs 0 at the pond to 1 at the edge, brook() is the distance outside its water (<0 in it)
  brookU: ['float x,float z', `return ((x-BAX)*BDX+(z-BAZ)*BDZ)/BL;`],
  brookL: ['float u', `return POND-.03-.35*u-1.5*u*u*u;`],
  brook: ['float x,float z', `float u=((x-BAX)*BDX+(z-BAZ)*BDZ)/BL;if(u<-.06||u>1.12)return 99.;float c=(x-BAX)*BDZ-(z-BAZ)*BDX;if(abs(c)>22.)return 99.;c-=3.4*sin(u*9.+2.)*sin(min(u,1.)*3.1416);return abs(c)-.65-.5*u;`],
  pondE: ['float x,float z', `float a=(x+20.)*.94+(z+35.)*.34,b=(z+35.)*.94-(x+20.)*.34;return sqrt(a*a/256.+b*b/121.)+.045*sin(x*.52+1.)*sin(z*.43);`],
  height: ['float x,float z', `float r=sqrt(x*x+z*z),t=r-rimR(x,z);
    float h=1.25*sin(x*.031+1.3)*cos(z*.027+.4)+.62*sin(x*.067+z*.045+.7)+.24*sin(x*.13+1.3)*cos(z*.11)+.09*sin(x*.31+z*.2);
    float k=(x-52.)*(x-52.)+(z+78.)*(z+78.);h+=6.2*exp(-k/430.);
    float e=pondE(x,z);h=mix(h,POND+.20,1.-smoothstep(1.05,1.95,e));h-=1.05*(1.-smoothstep(.45,1.06,e));
    float d=x-pathX(z);h-=.055*exp(-d*d/.5)*(1.-smoothstep(4.,12.,z));
    float u=t+13.,q=max(t,0.),lk=0.;if(t>-40.)lk=lookK(x/(r+1e-4),z/(r+1e-4));h+=1.1*exp(-u*u/80.)*(1.-lk);h-=lk*.9*smoothstep(-26.,-2.,t);if(t>-12.){float l3=max(max(exp(-(1.-(x*LK0X+z*LK0Z)/(r+1e-4))*LKK),exp(-(1.-(x*LK1X+z*LK1Z)/(r+1e-4))*LKS)),exp(-(1.-(x*LK2X+z*LK2Z)/(r+1e-4))*LKS));h-=l3*(1.5*smoothstep(-11.,-3.5,t)+5.5*smoothstep(-4.,2.5,t));}
    float bw=brook(x,z);if(bw<14.){float bu=brookU(x,z),wl=brookL(min(bu,1.)),w=.65+.5*bu,cut=max(h-wl,0.);float c=bw<0.?wl-.38*(1.-(bw+w)*(bw+w)/(w*w)):mix(wl,h,smoothstep(0.,1.,bw/(1.3+1.4*cut)));h=min(h,c);}
    h-=q*.6+q*q*.12;return h;`],
};
export const POND = -1.35; // water level
// The places on the rim, fixed here so the land, the trees and the later secrets agree. Angles are atan2(x, z): 0 is south, pi is north.
const D2R = Math.PI / 180, dirOf = a => [Math.sin(a), Math.cos(a)];
export const COVE = { a: -165 * D2R, depth: -26, w: .075 }; // depth < 0: a spit of land that the brook runs out along // the bay the waterfall falls from
export const LOOK_A = { arch: Math.atan2(5 * Math.sin(-5.4) + 2.2 * Math.sin(-135 * .093 + 1) - 1.851, -135), moon: -149 * D2R, dark: 52 * D2R }; const LKW = .12; // width of an opening, in radians
const BA = [-31.0, -44.3]; // where the brook leaves the pond
export const SPUR = { d: 9, w: .032 }; // spur length (m) and half-width (rad) at the moon and dark lookouts
const K = { COVED: COVE.depth, COVEK: 2 / (COVE.w * COVE.w), LKK: 2 / (LKW * LKW), LKS: 2 / (.05 * .05), SPD: SPUR.d, SPK: 1 / (1 - Math.cos(SPUR.w)) }; [COVE.a].forEach(a => { [K.COVEX, K.COVEZ] = dirOf(a) }); Object.values(LOOK_A).forEach((a, i) => { [K['LK' + i + 'X'], K['LK' + i + 'Z']] = dirOf(a) });
const fill = b => { let o = b.replace(/POND/g, '(' + POND.toFixed(3) + ')'); for (const [k, v] of Object.entries(K).sort((p, q) => q[0].length - p[0].length)) o = o.replace(new RegExp(k, 'g'), '(' + (+v).toFixed(6) + ')'); return o };
const env = `const sin=Math.sin,cos=Math.cos,exp=Math.exp,sqrt=Math.sqrt,max=Math.max,min=Math.min,abs=Math.abs,mix=(a,b,t)=>a+(b-a)*t,smoothstep=(a,b,x)=>{x=min(1,max(0,(x-a)/(b-a)));return x*x*(3-2*x)};`;
const mk = () => new Function(env + Object.entries(LAND).map(([n, [a, b]]) => `function ${n}(${a.replace(/float /g, '')}){${fill(b).replace(/float /g, 'let ')}}`).join('\n') + 'return{spurR,height,pathX,rimR,pondE,lookK,brook,brookU,brookL}')();
// the brook runs from the pond to the back of the cove; its numbers need rimR, so the land is made twice
let js = mk(); { const [cx, cz] = dirOf(COVE.a), R = js.rimR(cx, cz), B = [cx * R, cz * R], dx = B[0] - BA[0], dz = B[1] - BA[1], L = Math.hypot(dx, dz); Object.assign(K, { BAX: BA[0], BAZ: BA[1], BDX: dx / L, BDZ: dz / L, BL: L }); COVE.x = B[0]; COVE.z = B[1] } js = mk();
export const { spurR, height, pathX, rimR, pondE, lookK, brook, brookU, brookL } = js;
const glslFn = Object.entries(LAND).map(([n, [a, b]]) => `float ${n}(${a}){${fill(b)}}`).join('\n');
// how far in from the edge a point must stay to be m metres from it, also on the steep flanks of the spit (rimR is measured along the radius)
export const rimIn = (x, z, m) => { const a = Math.atan2(x, z), r = Math.hypot(x, z) || 1, d = .004, R = rimR(Math.sin(a), Math.cos(a)), s = (rimR(Math.sin(a + d), Math.cos(a + d)) - rimR(Math.sin(a - d), Math.cos(a - d))) / (2 * d * Math.max(r, 20)); return R - m * Math.sqrt(1 + s * s) };
export const BROOK = { ax: BA[0], az: BA[1], dx: K.BDX, dz: K.BDZ, L: K.BL, mea: u => 3.4 * Math.sin(u * 9 + 2) * Math.sin(Math.min(u, 1) * Math.PI), w: u => .65 + .5 * u };
// where to stand at each opening, and which way to look. dark: the island the dark horse may stand on (section F).
export const LOOKOUTS = Object.entries(LOOK_A).map(([name, a]) => { const [sx, cz] = dirOf(a), R = rimR(sx, cz); const st = R - (name === 'arch' ? 4.4 : 4.8); return { name, a, yaw: a, x: sx * st, z: cz * st, edge: R } });
export const GATE = { x: pathX(-74), z: -74 }, ARCH = { x: pathX(-135), z: -135 }, KNOLL = { x: 52, z: -78 }, PONDC = { x: -20, z: -35 };

export const WORLD = `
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
// (E2 round 3: the first metres of the burn, under the horse where the light sank in, are held to a soft glow so the grass never clips to white)
vec3 ember(float g){float e=smoothstep(-2.2-uDis.z*.05,0.,g);return vec3(.42,.62,.95)*pow(e,6.)*(1.1/(1.+uDis.z*.05))*mix(.3,1.,smoothstep(3.,28.,uDis.z))*step(.01,uDis.z);}
`;
// distance haze. uFogW is the warm side of the horizon.
export const AIR = `
uniform vec3 uFog,uFogW,uMoonDir;uniform float uMoonI;
float warmSide(vec2 d){return pow(max(dot(normalize(d+1e-5),normalize(vec2(.55,-.84))),0.),3.);}
vec3 air(vec3 c,vec3 wp,float k){vec3 v=wp-cameraPosition;float d=length(v);float f=1.-exp(-d*k);return mix(c,mix(uFog,uFogW,warmSide(v.xz)*.75),f);}
`;
// One colour for grass whether it is a blade at your feet or the far side of the field.
export const GRASS = `
uniform vec4 uTint,uWisp;uniform float uSnow; // season colour, the light you carry, snow on the tips
vec3 wisp(vec3 p){vec3 d=p-uWisp.xyz;float q=dot(d,d);return vec3(1.,.74,.40)*uWisp.w*(.55/(1.+q*1.6)+.10/(1.+q*.16))*step(q,200.);}
vec3 grassCol(float t,vec2 p,float rx,float rz,float patchy,float back,float g,float br,float sh){
 float warm=smoothstep(.35,.75,vn(p*.035+4.)),lush=smoothstep(.3,.8,patchy);
 vec3 lo=vec3(.0015,.006,.009),hi=mix(vec3(.009,.035,.040),mix(vec3(.030,.066,.040),vec3(.070,.064,.036),warm*.75),lush*(.35+.65*rz));hi*=.65+.7*rx;
 vec3 c=mix(lo,hi,pow(t,1.35));c+=vec3(.36,.52,.60)*t*t*(.012+.30*back*(.35+.65*rz)+.60*g*(.25+.75*rx)+.05*br*br)*sh*uMoonI;
 c+=uFogW*t*t*.10;c=mix(c,(c*.6+dot(c,vec3(.3,.6,.1))*.9)*uTint.rgb,uTint.w);c=mix(c,vec3(.30,.37,.47)*(.35+.65*t)*(.8+.4*rx)+c*.5,uSnow*smoothstep(.15,.6,t)*(.55+.45*rz));return c*mix(.42,1.,sh);}
`;
