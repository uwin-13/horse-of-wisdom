// The sea of cloud the island floats over, the loose banks above it, the wisps round the island's foot,
// and one far range that is mostly haze. Every layer is soft: noise for shape, alpha for edges, the moon for light.
import { NOISE, WORLD, AIR } from './glsl.js';
import { U, pick } from './shared.js';
const T = THREE, AIRU = ['uT', 'uG0', 'uG1', 'uDis', 'uFog', 'uFogW', 'uMoonDir', 'uMoonI', 'uTint', 'uWisp', 'uSnow'];
export const SEA = -165; // the top of the sea of cloud

// one layer of cloud. o: y (height), sc (size of the heaps, 1/m), cov (0 solid .. 1 empty), hs (metres of relief for the light),
// ring [r0, r1] fades it in and out, op (opacity), drift, far (where it turns into horizon haze), seed
const layer = (o) => `varying vec3 wp;${NOISE}${WORLD}${AIR}
  void main(){float k=uDis.z*5.2-length(wp.xz-uDis.xy)+(vn(wp.xz*.03)-.5)*90.;if(uDis.z>.01&&k>0.)discard;
    float r=length(wp.xz),D=distance(wp,cameraPosition);float ring=smoothstep(${o.ring[0].toFixed(1)},${(o.ring[0] + o.ring[2]).toFixed(1)},r)*smoothstep(${o.ring[1].toFixed(1)},${(o.ring[1] - o.ring[3]).toFixed(1)},r);if(ring<.003)discard;
    vec2 q=wp.xz*${o.sc.toFixed(5)}+vec2(-uT*${o.drift.toFixed(5)},uT*${(o.drift * .4).toFixed(5)})+${o.seed.toFixed(1)};
    float b=fbm(q);float near=1.-smoothstep(${(o.far * .35).toFixed(1)},${(o.far * .8).toFixed(1)},D);
    float dt=near>.01?fbm(q*3.1+b*.9+7.3):.5;float h=b*.72+dt*.28;
    // the heaps' slopes from the screen, so the moon lights their tops and the folds between them stay dark
    vec2 dx=dFdx(wp.xz),dy=dFdy(wp.xz);float hx=dFdx(h),hy=dFdy(h);float det=dx.x*dy.y-dx.y*dy.x;vec2 g=abs(det)>1e-6?vec2(dy.y*hx-dx.y*hy,-dy.x*hx+dx.x*hy)/det:vec2(0.);
    g*=${o.hs.toFixed(1)}*smoothstep(${(o.far * .9).toFixed(1)},${(o.far * .2).toFixed(1)},D);g=clamp(g,-1.5,1.5);vec3 n=normalize(vec3(-g.x,1.,-g.y));
    vec3 md=normalize(uMoonDir+vec3(0.,.15,0.));float lam=clamp(dot(n,md)*.6+.4,0.,1.);float cov=${o.cov.toFixed(2)};float body=smoothstep(cov-.04,cov+.22,h);
    vec2 vd=normalize(wp.xz-cameraPosition.xz+1e-4);float ms=pow(max(dot(vd,normalize(uMoonDir.xz)),0.),5.),ws=warmSide(vd);
    float top=smoothstep(cov,.80,h);vec3 shade=uFog*${o.dark.toFixed(2)}*(.55+.45*top);
    vec3 c=shade+vec3(.30,.36,.48)*uMoonI*(lam*lam*(.18+.55*top)+ms*.35*top)+uFogW*ws*.10*top;
    c+=vec3(.42,.48,.58)*uMoonI*pow(max(1.-n.y,0.),.5)*.0*ms; // (kept for the lining once the moon is low)
    vec3 hz=mix(uFog,uFogW,ws*.8)+vec3(.05,.07,.10)*ms;float f=1.-exp(-D*${o.haze.toFixed(5)});f=max(f,smoothstep(${(o.far * .55).toFixed(1)},${o.far.toFixed(1)},D));c=mix(c,hz*1.02,f);
    float a=body*ring*${o.op.toFixed(2)};a=mix(a,ring*${o.op.toFixed(2)}*${(o.fill ?? 0).toFixed(2)},f*f);a*=uDis.z>.01?smoothstep(0.,-70.,k):1.;if(a<.004)discard;gl_FragColor=vec4(c,a);}`;
function sheet(scene, o) {
  const g = new T.RingGeometry(Math.max(o.ring[0], .1), o.ring[1], 96, 8); g.rotateX(-Math.PI / 2);
  const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: pick(...AIRU), vertexShader: `varying vec3 wp;void main(){wp=position+vec3(0.,${o.y.toFixed(1)},0.);gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`, fragmentShader: layer(o) });
  const me = new T.Mesh(g, m); me.frustumCulled = false; me.renderOrder = o.order; scene.add(me); return me;
}

// heaped cloud, marched: the ray enters the layer's top and steps down until it meets a heap, so near heaps hide far ones
// and their round tops stand against the haze. o: mid (the layer's middle; the sea's floor), hc (height of the heaps),
// sc (1/size), cov (0 solid .. 1 empty), n (steps), ring [r0, r1, in, out], op, drift, far, haze, seed, flat (how much of the heap hangs below mid)
const heap = (o) => `varying vec3 wp;${NOISE}${WORLD}${AIR}
  float hn(vec2 p){return vn(p)*.55+vn(p*2.13+3.7)*.28+vn(p*4.7+9.1)*.17;}
  float gL=1.;
  float H(vec2 xz){vec2 q=xz*${o.sc.toFixed(5)}+vec2(-uT*${o.drift.toFixed(5)},uT*${(o.drift * .4).toFixed(5)})+${o.seed.toFixed(1)};float h=vn(q)*.62+vn(q*2.13+3.7)*.38;h=max(h-${o.cov.toFixed(2)},0.)/${(1 - o.cov).toFixed(2)};h=h*h*(3.-2.*h);float b=vn(q*5.3+1.3)*.6+(gL>.01?(vn(q*11.+7.7)-.5)*gL*.4+.2:.2);return h*(.78+.30*b)+.04*b;} // the finest heaps fade out with distance, so far tops do not sparkle
  void main(){float k=uDis.z*5.2-length(wp.xz-uDis.xy)+(vn(wp.xz*.03)-.5)*90.;if(uDis.z>.01&&k>0.)discard;
    float r=length(wp.xz);float ring=smoothstep(${o.ring[0].toFixed(1)},${(o.ring[0] + o.ring[2]).toFixed(1)},r)*smoothstep(${o.ring[1].toFixed(1)},${(o.ring[1] - o.ring[3]).toFixed(1)},r);if(ring<.003)discard;
    vec3 V=normalize(wp-cameraPosition);float D0=distance(wp,cameraPosition);float vy=min(V.y,-.02);
    float HC=${o.hc.toFixed(1)},MID=${o.mid.toFixed(1)},FL=${(o.flat ?? 0).toFixed(2)};float L=min(HC*(1.+FL)/-vy,${(o.reach ?? 700).toFixed(1)});
    gL=1.-smoothstep(220.,700.,D0);vec3 p=wp,pp=wp;float hit=0.,h=0.,hp=0.,dp=-1.;
    float jt=h21(gl_FragCoord.xy)*.22;for(int i=1;i<=${o.n};i++){p=wp+V*(L*(float(i)-jt)/${o.n}.);h=H(p.xz);float d=(MID+HC*h)-p.y;if(d>0.&&p.y>MID-HC*FL*h){vec3 a0=pp,a1=p;for(int j=0;j<4;j++){vec3 m=(a0+a1)*.5;float hm=H(m.xz);if(MID+HC*hm>m.y){a1=m;h=hm;}else a0=m;}p=a1;hit=1.;break;}dp=(MID+HC*h)-p.y;pp=p;hp=h;}
    ${o.floor ? 'if(hit<.5){hit=1.;h=H(p.xz);}' : 'if(hit<.5)discard;'}
    float D=distance(p,cameraPosition);vec3 md=normalize(uMoonDir);vec2 mx=normalize(md.xz);
    float hm=H(p.xz+mx*${(14 / o.sc / 240).toFixed(1)});float lit=clamp(.45+(h-hm)*3.2,0.,1.);float tp=clamp((p.y-MID)/HC,0.,1.);
    float fine=1.-smoothstep(150.,700.,D);float fd=fine>.01?(vn(p.xz*.09+uT*.02)*.6+vn(p.xz*.23-uT*.03)*.4-.5)*fine:0.;
    vec2 vd=normalize(p.xz-cameraPosition.xz+1e-4);float ms=pow(max(dot(vd,mx),0.),5.),ws=warmSide(vd);
    float ao=pow(tp,.8);vec3 c=uFog*${o.dark.toFixed(2)}*(.30+.70*ao)+vec3(.30,.36,.48)*uMoonI*((.06+.62*lit*lit)*(.15+.85*ao)*(1.+fd)+ms*.30*ao)+uFogW*ws*.12*ao;
    c+=vec3(.36,.42,.54)*uMoonI*ms*(1.-tp)*.25*hit;
    ${o.shadow ? `{vec3 sm=normalize(uMoonDir+vec3(0.,.05,0.));float tt=(-45.-p.y)/max(sm.y,.12);vec2 sx=p.xz+sm.xz*tt-vec2(20.,-12.);float sd=length(sx)+(vn(p.xz*.012)-.5)*60.;c*=1.-.42*smoothstep(175.,85.,sd);}` : ''} // the island's soft shadow on the cloud below
    vec3 hz=mix(uFog,uFogW,ws*.8)+vec3(.05,.07,.10)*ms;float f=1.-exp(-D*${o.haze.toFixed(5)});f=max(f,smoothstep(${(o.far * .5).toFixed(1)},${o.far.toFixed(1)},D));f=max(f,smoothstep(.45,.97,distance(p,wp)/${(o.reach ?? 700).toFixed(1)}));f=max(f,smoothstep(-.12,-.03,vy)*.8); /* round 4: where the march runs out (far, grazing) the cloud melts into the haze instead of breaking into streaks */c=mix(c,hz*1.02,f);
    float a=ring*${o.op.toFixed(2)}*${o.floor ? '1.' : 'smoothstep(0.,.18,h)'};a*=uDis.z>.01?smoothstep(0.,-70.,k):1.;${o.floor ? '' : `a*=smoothstep(.92,.45,distance(p,wp)/${(o.reach ?? 700).toFixed(1)})*smoothstep(-.025,-.09,vy);`} /* round 4: loose banks fade out where the march runs thin (far, grazing), so they never break into dashes */if(a<.004)discard;gl_FragColor=vec4(c,a);}`;
function heaps(scene, o) {
  const top = o.mid + o.hc, g = new T.RingGeometry(Math.max(o.ring[0], .1), o.ring[1], 128, 8); g.rotateX(-Math.PI / 2);
  const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: pick(...AIRU), vertexShader: `varying vec3 wp;void main(){wp=position+vec3(0.,${top.toFixed(1)},0.);gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`, fragmentShader: heap(o) });
  const me = new T.Mesh(g, m); me.frustumCulled = false; me.renderOrder = o.order; scene.add(me); return me;
}
export function mistSea(scene) {
  const grp = new T.Group(); scene.add(grp);
  // the sea itself: solid, broad heaps, lit on top, dark in the folds, fading into the horizon's haze
  const sea = heaps(grp, { mid: SEA - 46, hc: 46, sc: .0062, cov: .08, n: 12, ring: [0, 2200, 1, 600], op: 1, floor: 1, drift: .0012, far: 1900, haze: .0008, dark: .62, seed: 3, order: -4, reach: 900, shadow: 1 });
  // a lower, darker floor seen in the gaps of nothing: the sea is solid, so this is only under the banks (none needed)
  // loose banks above it, near the island: they give the drop its depth when you look over the edge
  const banks = heaps(grp, { mid: SEA + 66, hc: 20, flat: .5, sc: .0105, cov: .50, n: 6, ring: [170, 950, 60, 300], op: .95, drift: .0030, far: 1150, haze: .0010, dark: .72, seed: 11, order: -3, reach: 500, shadow: 1 });
  // wisps round the island's foot, the rock passing through them
  const w1 = sheet(grp, { y: SEA + 26, sc: .020, cov: .52, hs: 12, ring: [8, 260, 30, 120], op: .80, fill: 0, drift: .006, far: 700, haze: .0012, dark: .80, seed: 23, order: -2 });
  const w2 = sheet(grp, { y: SEA + 44, sc: .028, cov: .62, hs: 9, ring: [8, 200, 30, 100], op: .65, fill: 0, drift: .008, far: 600, haze: .0012, dark: .85, seed: 31, order: -2 });
  grp.layers2 = [sea, banks, w1, w2]; return grp;
}

// The far range: a soft silhouette standing in the haze beyond the cloud, no facets, its foot lost in the cloud.
export function range(scene) {
  const out = [];
  for (const [R, H0, H1, sh, sd, op] of [[1650, 50, 140, .16, 5, .30], [1900, 110, 300, .13, 9, .34]]) {
    const g = new T.CylinderGeometry(R, R, 1, 192, 1, true); g.translate(0, .5, 0);
    const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.BackSide, uniforms: { ...pick(...AIRU, 'uSink') },
      vertexShader: `uniform float uSink;varying vec3 wp;void main(){vec3 p=position;p.y=${(SEA - 40).toFixed(1)}+p.y*${(H1 + 120).toFixed(1)};wp=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
      fragmentShader: `uniform float uSink;varying vec3 wp;${NOISE}${WORLD}${AIR}void main(){float k=uDis.z*2.6-length(wp.xz-uDis.xy);if(uDis.z>.01&&k>0.)discard;
        vec2 d=normalize(wp.xz);float an=atan(wp.x,wp.z);
        // the line of the ridges: broad masses, softer peaks, a low notch under the moon
        float m1=vn(d*2.1+${sd.toFixed(1)}),m2=vn(d*5.3+${(sd + 3).toFixed(1)}),m3=vn(d*13.+${(sd + 7).toFixed(1)}),m4=vn(d*31.+${(sd + 1).toFixed(1)});
        float mass=smoothstep(.25,.8,m1*.7+m2*.3);float pk=m2*.45+m3*.38+m4*.17;float moon=pow(max(dot(d,normalize(uMoonDir.xz)),0.),6.);
        float top=${SEA.toFixed(1)}+${H0.toFixed(1)}+${(H1 - H0).toFixed(1)}*mass*(.35+.9*pk)*(1.-.6*moon)-uSink*140.;
        float y=wp.y,soft=10.+.08*(top-(${SEA.toFixed(1)}));float a=smoothstep(top+soft,top-soft*.6,y);if(a<.004)discard;
        // light: a faint bright side toward the moon, darker in the folds, all of it washed into the haze; the foot fades into the cloud
        float fold=vn(vec2(an*160.,y*.012))*.5+vn(vec2(an*420.,y*.03))*.5;float side=dot(d,normalize(uMoonDir.xz))*.5+.5;
        vec3 hz=mix(uFog,uFogW,warmSide(d)*.75);vec3 c=hz*(${(1 - sh).toFixed(2)}+.10*fold)+vec3(.05,.06,.08)*smoothstep(top-90.,top,y)*side*uMoonI;
        c=mix(c,hz*1.04,smoothstep(top-40.,${(SEA + 10).toFixed(1)},y)*.85);a*=smoothstep(${(SEA - 10).toFixed(1)},${(SEA + 60).toFixed(1)},y);gl_FragColor=vec4(c,a*${op.toFixed(2)});}` });
    const me = new T.Mesh(g, m); me.frustumCulled = false; me.renderOrder = -6; scene.add(me); out.push(me);
  }
  return out;
}
