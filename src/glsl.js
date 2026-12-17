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
  // the stream that leaves the pond, runs north and falls over the edge (x as a function of z, from z = -44 to the rim)
  streamX: ['float z', `return -22.+3.2*sin((z+46.)*.065)-.01*(z+46.);`],
  // the three lookouts on the rim (the arch, the moon, the far island): 1 at their middle, 0 away from them
  lookK: ['float x,float z', `float an=atan(x,z),k=0.;float d=an-3.1128;d-=6.2832*floor((d+3.1416)/6.2832);k=max(k,exp(-d*d/.0075));d=an+2.7664;d-=6.2832*floor((d+3.1416)/6.2832);k=max(k,exp(-d*d/.0075));d=an-2.4435;d-=6.2832*floor((d+3.1416)/6.2832);k=max(k,exp(-d*d/.0075));return k;`],
  pathX: ['float z', `return 5.*sin(z*.04)+2.2*sin(z*.093+1.)-1.851;`],
  rimR: ['float x,float z', `float r=sqrt(x*x+z*z)+1e-4,a=x/r,b=z/r;return 150.+7.*(4.*a*a*a-3.*a)+12.*a*b+4.*(4.*b*b*b-3.*b);`],
  pondE: ['float x,float z', `float a=(x+20.)*.94+(z+35.)*.34,b=(z+35.)*.94-(x+20.)*.34;return sqrt(a*a/256.+b*b/121.)+.045*sin(x*.52+1.)*sin(z*.43);`],
  height: ['float x,float z', `float r=sqrt(x*x+z*z),t=r-rimR(x,z);
    float h=1.25*sin(x*.031+1.3)*cos(z*.027+.4)+.62*sin(x*.067+z*.045+.7)+.24*sin(x*.13+1.3)*cos(z*.11)+.09*sin(x*.31+z*.2);
    float k=(x-52.)*(x-52.)+(z+78.)*(z+78.);h+=6.2*exp(-k/430.);
    float e=pondE(x,z);h=mix(h,POND+.20,1.-smoothstep(1.05,1.95,e));h-=1.05*(1.-smoothstep(.45,1.06,e));
    float d=x-pathX(z);h-=.055*exp(-d*d/.5)*(1.-smoothstep(4.,12.,z));
    float u=t+13.,q=max(t,0.),lip=1.1*exp(-u*u/80.);h+=lip*(1.-.85*lookK(x,z));h-=q*1.1+q*q*.2;
    float sd=x-streamX(z),sm=smoothstep(-42.,-50.,z);h-=(.62+lip)*exp(-sd*sd/2.6)*sm;return h;`],
};
export const POND = -1.35; // water level
const glslFn = Object.entries(LAND).map(([n, [a, b]]) => `float ${n}(${a}){${b.replace(/POND/g, POND.toFixed(3))}}`).join('\n');
const env = `const sin=Math.sin,cos=Math.cos,exp=Math.exp,sqrt=Math.sqrt,max=Math.max,min=Math.min,abs=Math.abs,mix=(a,b,t)=>a+(b-a)*t,smoothstep=(a,b,x)=>{x=min(1,max(0,(x-a)/(b-a)));return x*x*(3-2*x)};`;
const js = new Function(env + 'const atan=Math.atan2,floor=Math.floor;' + Object.entries(LAND).map(([n, [a, b]]) => `function ${n}(${a.replace(/float /g, '')}){${b.replace(/float /g, 'let ').replace(/POND/g, '(' + POND + ')')}}`).join('\n') + 'return{height,pathX,rimR,pondE,streamX,lookK}')();
export const { height, pathX, rimR, pondE, streamX, lookK } = js;
export const LOOKS = { arch: 3.1128, moon: -2.7664, dark: 2.4435 }; // lookout directions, as atan2(x, z)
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
vec3 ember(float g){float e=smoothstep(-2.2-uDis.z*.05,0.,g);return vec3(.42,.62,.95)*pow(e,6.)*(1.1/(1.+uDis.z*.05))*step(.01,uDis.z);}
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
