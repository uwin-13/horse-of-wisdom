# The shipped page, with real input only. usage: real_input.py W H touch|mouse [reduced]  (CHROME=/path/to/chrome to use another browser)
import os,time,sys,json
from playwright.sync_api import sync_playwright
W,H=int(sys.argv[1]),int(sys.argv[2]);touch=sys.argv[3]=='touch';red='reduced' in sys.argv;tag=f'{W}x{H}_{sys.argv[3]}'
with sync_playwright() as p:
    b=p.chromium.launch(**({'executable_path':os.environ['CHROME']} if os.environ.get('CHROME') else {'channel':'chrome'}),args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=user-gesture-required'])
    cx=b.new_context(viewport={'width':W,'height':H},has_touch=touch,is_mobile=touch,reduced_motion='reduce' if red else 'no-preference');g=cx.new_page()
    errs=[];g.on('pageerror',lambda e:errs.append(str(e)[:400]));g.on('console',lambda m:errs.append(m.text[:300]) if m.type=='error' and 'ERR_' not in m.text else None)
    g.add_init_script("window.__OPT={q:.05};window.__extra=s=>{window.__s=s;s.grass.thin(.05)};")
    g.goto('file://'+os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/site/index.html',wait_until='domcontentloaded')
    s=lambda:g.evaluate("(()=>{const S=window.__s;if(!S)return {s:document.body.dataset.s};const H=S.horse,v=H.p.clone();v.y+=1.1;v.project(S.cam);return {s:document.body.dataset.s,m:document.body.dataset.m,x:+H.p.x.toFixed(1),z:+H.p.z.toFixed(1),clip:H.clip.c,t:+S.t.toFixed(1),sx:(v.x+1)/2*S.w,sy:(1-v.y)/2*S.h,hint:document.querySelector('#hint').className.includes('on')?document.querySelector('#hint').textContent:'',q:document.querySelector('#quote').className.includes('on')?document.querySelector('#qt').textContent.slice(0,60):'',cam:[S.cam.position.x,S.cam.position.z].map(a=>+a.toFixed(1)),snd:document.querySelector('#sound span').textContent}})()")
    def until(f,t=240,n=''):
        t0=time.time()
        while time.time()-t0<t:
            x=s()
            if f(x): return x
            time.sleep(.3)
        print('  TIMEOUT',n,x);return x
    def gt(d):
        a=s()['t'];return until(lambda x:x['t']>a+d,300,'time')
    show=lambda n,x:print(tag,'|',n,'|',json.dumps({k:(round(v) if isinstance(v,float) and k in('sx','sy') else v) for k,v in x.items()}))
    x=until(lambda x:x['s']=='on',300,'on');show('open',x);g.screenshot(path=f'out/e_{tag}_0.png')
    click=(lambda X,Y:g.touchscreen.tap(X,Y)) if touch else (lambda X,Y:g.mouse.click(X,Y))
    if touch:
        cd=cx.new_cdp_session(g);T=lambda k,X=0,Y=0:cd.send('Input.dispatchTouchEvent',{'type':k,'touchPoints':[] if k=='touchEnd' else [{'x':X,'y':Y}]})
    for i in range(8):
        x=s();click(x['sx'],x['sy']);time.sleep(.6)
        if s()['m']=='lead': break
    show('leading again',s())
    if not touch: g.mouse.move(W*.72,H*.5)
    (g.tap if touch else g.click)('#wisdom');time.sleep(.5);x=until(lambda x:x['s']=='on',500,'film 2 end');show('second film, begun while leading, over',x)
    if touch: T('touchStart',W*.75,H*.52);T('touchMove',W*.76,H*.51);y=gt(6);T('touchEnd')
    else: g.mouse.move(W*.7,H*.5);y=gt(6)
    show('follows afterwards',y);print(tag,'| walked',round(((y['x']-x['x'])**2+(y['z']-x['z'])**2)**.5,1),'m after the film')
    print(tag,'| errors',errs);b.close()
