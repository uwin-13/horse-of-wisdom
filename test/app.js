window.run=async(sec,d=1/24)=>{const n=Math.max(1,Math.round(sec/d));for(let i=0;i<n;i++){frame(d);await 0;await 0;await 0;await 0}};
window.go=async(sec)=>{await run(sec);S.render();S.render()};
window.clean=()=>{$('#bar').style.visibility=$('#foot').style.visibility='hidden';S.wind.next=1e9};
window.at=(x,z,y,hy)=>{H.p.set(x,height2(x,z),z);H.yaw=y+(hy??.6);L.yaw=y;L.place();L.on=false;app.mode='free';app.tok={};L.setGait('idle',.01);frame(.01);H.settleHair(S.t,S.wind,30)};
