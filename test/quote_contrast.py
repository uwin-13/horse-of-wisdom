# Readability of the finished quote over different backgrounds (dev page test/app.html, E2 hooks).
# For each background: screenshot A = final quote; screenshot B = the same frame with the glyph fill made transparent
# (the dimming and the dark text-shadow stay, so B is exactly the background the letters sit on).
# Text pixels = where A is clearly brighter than B (glyph cores: top half of that difference).
# Reported: per-pixel contrast (Y_A+.05)/(Y_B+.05) over glyph cores (median, 10th pct) and the text luminance against the
# quote area's background (median and 95th pct = brightest spots, e.g. the moon) with the letters' halo excluded.
# wide_moon_edge: start spot with the camera pulled back to 13 m, so the moon lands at the edge of the text block instead of its centre.
# mood1..3: the other three sky moods (app.turnSky, as passing the gate does), seen toward the moon; films give the meadow and its sky back before the quote shows.
# usage: python3 test/quote_contrast.py OUTDIR [quote]   (quote: 'longest' default, 'shortest', or an id)
import os,sys,json,numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright
O=sys.argv[1] if len(sys.argv)>1 else 'out/contrast';Q=sys.argv[2] if len(sys.argv)>2 else 'longest';os.makedirs(O,exist_ok=True)
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def Y(a):
    c=a[...,:3].astype(float)/255;c=np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4);return c@np.array([.2126,.7152,.0722])
def dil(m,r):
    o=m.copy()
    for dy in range(-r,r+1):
        for dx in range(-r,r+1): o|=np.roll(np.roll(m,dy,0),dx,1)
    return o
HIDE="(()=>{let s=document.querySelector('#qc_hide');if(!s){s=document.createElement('style');s.id='qc_hide';s.textContent='#qt,#qt *,#qa,#qa *{color:transparent!important;-webkit-text-fill-color:transparent!important}';document.head.appendChild(s)}})()"
SHOW="document.querySelector('#qc_hide')&&document.querySelector('#qc_hide').remove()"
BOX="(()=>{const r=[...document.querySelectorAll('#qt,#qa')].map(e=>e.getBoundingClientRect()).filter(r=>r.width);return [Math.min(...r.map(r=>r.left)),Math.min(...r.map(r=>r.top)),Math.max(...r.map(r=>r.right)),Math.max(...r.map(r=>r.bottom))]})()"
PRE="window.shot=async(x,z,y,d)=>{at(x,z,y,.6);L.want=L.dist=d??6.6;await run(1.5);await go(.1)};window.moonAt=()=>{const p=S.cam.position.clone().add(S.moonDir.clone().multiplyScalar(500)).project(S.cam);return [(p.x+1)/2*S.w,(1-p.y)/2*S.h]};"
# centre the moon horizontally in the quote block by turning the camera (secant steps on L.yaw)
CENTRE="(async()=>{let y0=L.yaw,x0=moonAt()[0]-S.w/2;let y1=y0+.05;L.yaw=y1;await run(.2);let x1=moonAt()[0]-S.w/2;for(let i=0;i<5&&Math.abs(x1)>4;i++){const y2=y1-x1*(y1-y0)/(x1-x0);y0=y1;x0=x1;y1=y2;L.yaw=y2;await run(.2);x1=moonAt()[0]-S.w/2}await go(.05);return moonAt()})()"
def scenes(W):
    s=[('moon','(async()=>{await go(.3);return '+CENTRE+'})()'),
       ('wide_moon_edge','(async()=>{at(-1.2,-5,Math.PI+.1);H.yaw=1.9;L.want=L.dist=13;await run(2);await go(.1);return moonAt()})()'),  # start spot, camera pulled back: the moon sits at the left edge of the verse
       ('firwood','shot(-70,95,-2.4)'),  # shot() puts the camera distance back to 6.6
       ('rim_islands','shot(Math.sin(3.927)*128,Math.cos(3.927)*128,3.927,7)'),
       ('rim_dark','shot(Math.sin(1.571)*128,Math.cos(1.571)*128,1.571,7)')]
    for k in range(1,4): s.append((f'mood{k}',f'(async()=>{{app.turnSky();await run(17,.25);at(-1.2,-5,Math.PI+.1);await run(1);await go(.1);return {CENTRE}}})()'))
    return s
res=[]
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    for W,H in ((960,540),(390,844)):
        g=b.new_page(viewport={'width':W,'height':H});errs=[];g.on('pageerror',lambda e:errs.append(str(e)[:300]))
        g.add_init_script('window.__DEV=1');g.goto('file://'+ROOT+'/test/app.html');g.wait_for_timeout(3500);g.evaluate(PRE+'clean()')
        sc=scenes(W) if W==960 else [('moon_phone','(async()=>{await go(.3);return moonAt()})()')]
        for name,js in sc:
            g.evaluate('E2.hide(1)');mo=g.evaluate(js);g.evaluate(f'E2.show({json.dumps(Q)})');g.evaluate('S.render()');g.wait_for_timeout(300)
            box=[int(round(v)) for v in g.evaluate(BOX)];fa=f'{O}/{name}_{W}x{H}.png';fb=f'{O}/{name}_{W}x{H}_noglyph.png'
            g.screenshot(path=fa);g.evaluate(HIDE);g.wait_for_timeout(150);g.screenshot(path=fb);g.evaluate(SHOW)
            A=np.asarray(Image.open(fa).convert('RGB'));B=np.asarray(Image.open(fb).convert('RGB'));YA,YB=Y(A),Y(B)
            x0,y0,x1,y1=max(0,box[0]-12),max(0,box[1]-12),min(W,box[2]+12),min(H,box[3]+12)
            reg=np.zeros(YA.shape,bool);reg[y0:y1,x0:x1]=True;d=YA-YB;m=reg&(d>.04)
            core=m&(d>=np.percentile(d[m],50)) if m.sum() else m
            r=(YA[core]+.05)/(YB[core]+.05);Lt=float(np.median(YA[core]))
            bg=YB[reg&~dil(m,4)];bm,b95,bmax=float(np.median(bg)),float(np.percentile(bg,95)),float(bg.max())
            row=dict(scene=name,size=f'{W}x{H}',moon_px=[round(v) for v in mo] if isinstance(mo,list) else mo,qmoon=g.evaluate('E2.moon()'),text_px=int(core.sum()),
                     text_Y=round(Lt,3),bg_Y_median=round(bm,4),bg_Y_p95=round(b95,4),bg_Y_max=round(bmax,3),
                     ratio_pixel_median=round(float(np.median(r)),2),ratio_pixel_p10=round(float(np.percentile(r,10)),2),
                     ratio_vs_bg_median=round((Lt+.05)/(bm+.05),2),ratio_vs_bg_p95=round((Lt+.05)/(b95+.05),2),sky_Y_top40pct=round(float(YB[:int(H*.4)].mean()),4))
            res.append(row);print(json.dumps(row),flush=True)
        if errs: print('PAGE ERRORS',errs)
        g.close()
    b.close()
json.dump(res,open(f'{O}/contrast.json','w'),indent=1)
bad=[r for r in res if r['ratio_pixel_p10']<4.5 or r['ratio_vs_bg_p95']<4.5]
print('\nscene            size     glyph/under(med,p10)  text vs area bg (median, p95)')
for r in res: print(f"{r['scene']:16} {r['size']:8} {r['ratio_pixel_median']:6.2f} {r['ratio_pixel_p10']:6.2f}      {r['ratio_vs_bg_median']:6.2f} {r['ratio_vs_bg_p95']:6.2f}")
print('all >= 4.5:1' if not bad else f'below 4.5:1 in {[r["scene"] for r in bad]}')
