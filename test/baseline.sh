# baseline.sh OUTDIR: fixed views used to compare every change (start, gate, pond, arch, stones, fir wood, rim x8) + render timings.
cd "$(dirname "$0")/.."; O=${1:-out/base}; mkdir -p $O
P="new Promise(r=>setTimeout(r,3500)).then(()=>{clean();window.shot=async(x,z,y,d)=>{at(x,z,y,.6);L.want=L.dist=d??6.6;await run(1.5);await go(.1)};window.bench=()=>{const gl=S.r.getContext(),px=new Uint8Array(4);S.render();gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);const t=performance.now();for(let i=0;i<8;i++){S.render();gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px)}return ((performance.now()-t)/8).toFixed(1)+'ms/frame'};return go(.5)})"
A=("$P" $O/start.png "bench()" -)
A+=("shot(GATE2.x,-64,Math.PI)" $O/gate.png "shot(-6,-30,-1.75)" $O/pond.png "shot(ARCH2.x,-118,Math.PI)" $O/arch.png "shot(40,-64,2.5)" $O/stones.png)
A+=("shot(-70,95,-2.4)" $O/firwood.png "bench()" -)
for i in 0 1 2 3 4 5 6 7; do a=$(python3 -c "import math;print(round($i*math.pi/4,4))"); A+=("shot(Math.sin($a)*128,Math.cos($a)*128,$a,7)" $O/rim$i.png); done
A+=("bench()" -)
python3 test/cap.py test/app.html ${W:-960} ${HH:-540} "${A[@]}" 2>&1 | grep -vE "^LOG U|^[0-9.]+s$"
python3 test/sheet.py $O/SHEET.png 4 $O/start.png $O/gate.png $O/pond.png $O/arch.png $O/stones.png $O/firwood.png $O/rim{0,1,2,3,4,5,6,7}.png
