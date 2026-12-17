# The shipped page's opening glide: is it skippable? usage: glide_skip.py W H mouse|touch|key [return]
# Loads site/index.html (first visit unless 'return'), waits 1.5 s into the glide, then clicks/taps/presses a key
# and reports how long until the page is interactive (body[data-s=on]) and any page/console errors.
import os,time,sys
from playwright.sync_api import sync_playwright
W,H,how=int(sys.argv[1]),int(sys.argv[2]),sys.argv[3];ret='return' in sys.argv;tag=f'{W}x{H}_{how}{"_return" if ret else ""}'
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=user-gesture-required'])
    cx=b.new_context(viewport={'width':W,'height':H},has_touch=how=='touch',is_mobile=how=='touch');g=cx.new_page()
    errs=[];g.on('pageerror',lambda e:errs.append(str(e)[:400]));g.on('console',lambda m:errs.append(m.text[:300]) if m.type=='error' and 'ERR_' not in m.text else None)
    g.add_init_script("window.__OPT={q:.05};window.__extra=s=>{window.__s=s;s.grass.thin(.05)};"+("try{localStorage.setItem('darios-horse-seen','1')}catch(e){}" if ret else "try{localStorage.removeItem('darios-horse-seen')}catch(e){}"))
    g.goto('file://'+os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/site/index.html',wait_until='domcontentloaded')
    st=lambda:g.evaluate("(()=>{const S=window.__s;return {s:document.body.dataset.s,t:S?+S.t.toFixed(2):-1}})()")
    t0=time.time()
    while time.time()-t0<300:
        x=st()
        if x['t']>=1.5 or x['s']=='on': break
        time.sleep(.1)
    print(tag,'| before skip',x)
    if x['s']=='on': print(tag,'| FAIL glide already over before the skip');
    else:
        if how=='key': g.keyboard.press('Space')
        elif how=='touch': g.touchscreen.tap(W*.5,H*.5)
        else: g.mouse.click(W*.5,H*.5)
        ts=x['t']
        while time.time()-t0<300:
            y=st()
            if y['s']=='on': break
            time.sleep(.1)
        print(tag,'| interactive at scene time',y['t'],'=',round(y['t']-ts,2),'s after the skip (full glide is 9.4 s)')
    print(tag,'| errors',errs);b.close()
