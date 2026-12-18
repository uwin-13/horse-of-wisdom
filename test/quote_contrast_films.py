# Readability of the quote as it really appears after each transformation (dev page test/app.html, E2 hooks).
# For every film: app.wisdom(name) from the start spot, run until the meadow is back and the film's own quote shows, finish its gather
# (E2.gather(end+3), same quote), then measure as test/quote_contrast.py does: screenshot A = final quote, B = same frame with the glyph
# fill transparent (dimming and dark text-shadow stay). Reports glyph/under contrast (median, p10), text vs quote-area background
# (median, p95) and the sky brightness (mean Y of the top 40%), so the brightest post-transformation sky can be picked out.
# usage: python3 test/quote_contrast_films.py OUTDIR [film ...]
import os,sys,json,numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright
O=sys.argv[1] if len(sys.argv)>1 else 'out/contrast_films';os.makedirs(O,exist_ok=True);names=sys.argv[2:]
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
FILM="(async n=>{E2.hide(1);at(-1.2,-5,Math.PI+.1,.9);await run(1);app.state='on';app.wisdom(n);let t=0;while(app.state==='vision'&&t<90){await run(.25);t+=.25}let k=0;while(!E2.showing()&&k<40){await run(.25);k++}if(!E2.showing())return null;E2.gather(app.qg.end+3);await go(.05);E2.gather(app.qg.end+3);return {t,q:document.querySelector('#qt').textContent.slice(0,60),moon:E2.moon()}})"
res=[];W,H=960,540
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    g=b.new_page(viewport={'width':W,'height':H});errs=[];g.on('pageerror',lambda e:errs.append(str(e)[:300]))
    g.add_init_script('window.__DEV=1');g.goto('file://'+ROOT+'/test/app.html');g.wait_for_timeout(3500)  # no clean(): it removes #hint, which the director needs when a film ends
    names=names or g.evaluate('Object.keys(FILMS)')
    for n in names:
        info=g.evaluate(FILM+f'({json.dumps(n)})')
        if not info: print(n,'no quote shown');res.append(dict(film=n,error='no quote'));continue
        g.wait_for_timeout(300);box=[int(round(v)) for v in g.evaluate(BOX)];fa=f'{O}/after_{n}.png';fb=f'{O}/after_{n}_noglyph.png'
        g.screenshot(path=fa);g.evaluate(HIDE);g.wait_for_timeout(150);g.screenshot(path=fb);g.evaluate(SHOW)
        A=np.asarray(Image.open(fa).convert('RGB'));B=np.asarray(Image.open(fb).convert('RGB'));YA,YB=Y(A),Y(B)
        x0,y0,x1,y1=max(0,box[0]-12),max(0,box[1]-12),min(W,box[2]+12),min(H,box[3]+12)
        reg=np.zeros(YA.shape,bool);reg[y0:y1,x0:x1]=True;d=YA-YB;m=reg&(d>.04)
        core=m&(d>=np.percentile(d[m],50)) if m.sum() else m
        r=(YA[core]+.05)/(YB[core]+.05);Lt=float(np.median(YA[core]));bg=YB[reg&~dil(m,4)];bm,b95=float(np.median(bg)),float(np.percentile(bg,95))
        row=dict(film=n,quote=info['q'],qmoon=info['moon'],film_s=info['t'],text_Y=round(Lt,3),bg_Y_median=round(bm,4),bg_Y_p95=round(b95,4),
                 ratio_pixel_median=round(float(np.median(r)),2),ratio_pixel_p10=round(float(np.percentile(r,10)),2),
                 ratio_vs_bg_median=round((Lt+.05)/(bm+.05),2),ratio_vs_bg_p95=round((Lt+.05)/(b95+.05),2),sky_Y_top40pct=round(float(YB[:int(H*.4)].mean()),4))
        res.append(row);print(json.dumps(row,ensure_ascii=False),flush=True)
    if errs: print('PAGE ERRORS',errs)
    b.close()
json.dump(res,open(f'{O}/contrast_films.json','w'),indent=1,ensure_ascii=False)
ok=[r for r in res if 'error' not in r];bad=[r for r in ok if r['ratio_pixel_p10']<4.5 or r['ratio_vs_bg_p95']<4.5]
print('\nfilm           sky Y   glyph/under(med,p10)  text vs area bg (median, p95)')
for r in sorted(ok,key=lambda r:-r['sky_Y_top40pct']): print(f"{r['film']:14} {r['sky_Y_top40pct']:.4f}  {r['ratio_pixel_median']:6.2f} {r['ratio_pixel_p10']:6.2f}      {r['ratio_vs_bg_median']:6.2f} {r['ratio_vs_bg_p95']:6.2f}")
print('NO QUOTES MEASURED' if not ok or len(ok)<len(res) else 'all >= 4.5:1' if not bad else f'below 4.5:1 in {[r["film"] for r in bad]}')
