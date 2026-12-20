#!/usr/bin/env bash
# hills.sh OUT: the mountains from the opening view, the east rim, south-east, south, west, the dark lookout and the air.
cd "$(dirname "$0")/.."; O=${1:-out/h}; mkdir -p out
P="new Promise(r=>setTimeout(r,3500)).then(()=>{clean();window.shot=async(x,z,y,d)=>{at(x,z,y,.6);L.want=L.dist=d??6.6;await run(1.5);await go(.1)};return go(.5)})"
node test/cap.mjs test/app.html 960 540 "$P" $O-0.png "shot(110,0,Math.PI/2,7)" $O-1.png "shot(80,80,Math.PI*.75,7)" $O-2.png "shot(0,110,0,7)" $O-3.png "shot(-110,0,-Math.PI/2,7)" $O-4.png "shot(Math.sin(2.44)*118,Math.cos(2.44)*118,2.44,7)" $O-5.png "shot(0,0,Math.PI*.6,7)" $O-6.png "(S.shot(()=>({p:V2(-260,40,-520),l:V2(0,-30,0),f:50,sway:0}),0),go(.3))" $O-7.png "(S.shot(()=>({p:V2(380,10,-300),l:V2(0,-20,60),f:50,sway:0}),0),go(.3))" $O-8.png 2>&1 | grep -E "ERR"
python3 test/sheet.py $O-SHEET.png 3 $O-{0..8}.png
