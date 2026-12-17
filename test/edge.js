// edgeWalk(rim, step, sec): drives the horse straight at the island's edge from every direction and reports how close it got.
// rim = 360 rim radii (one per degree, from rimR in src/glsl.js; the browser bundle doesn't expose rimR, so the caller passes them in).
// For each angle (every `step` degrees) and two speeds (walk 1.35, run 3.4) the horse starts 14 m inside the rim facing out and is led
// 80 m outward for `sec` s. Reports the smallest margin (rim - r) seen and any NaN; fails if the margin ever goes below 0 (off the island).
window.edgeWalk=async(rim,step=10,sec=8)=>{const R=(x,z)=>{let d=Math.atan2(x,z)*180/Math.PI;d=(d+360)%360;const i=Math.floor(d),f=d-i;return rim[i%360]*(1-f)+rim[(i+1)%360]*f};
 const out=[];let worst=1e9,bad=0;for(let deg=0;deg<360;deg+=step)for(const v of[1.35,3.4]){const a=deg*Math.PI/180,r0=rim[deg]-14,x=Math.sin(a)*r0,z=Math.cos(a)*r0;at(x,z,a,0);L.want=L.dist=6.6;
  L.go(x+Math.sin(a)*80,z+Math.cos(a)*80,{v});let m=1e9,t=0,nan='';while(t<sec){await run(.25);t+=.25;if(![H.p.x,H.p.y,H.p.z,H.yaw].every(isFinite)){nan=' NaN';break}m=Math.min(m,R(H.p.x,H.p.z)-Math.hypot(H.p.x,H.p.z))}
  worst=Math.min(worst,m);if(m<0||nan)bad++;out.push(String(deg).padStart(3)+'deg v'+v+' rim '+rim[deg].toFixed(1)+' minMargin '+m.toFixed(2)+'m'+nan+(m<0?' OFF':''))}
 return out.join('\n')+'\nworst margin '+worst.toFixed(2)+' m, failures '+bad};
