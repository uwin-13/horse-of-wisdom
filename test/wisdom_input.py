# The Wisdom button and the quote, with REAL input on the shipped page (site/index.html, no dev mode, its own loop and clock).
# Observation only: an init script notes the director (as keys_input.py does) and logs each frame; nothing in the page is changed.
# (1) role/name 'Wisdom', Tab reaches it with a visible focus style, Enter and Space each start a transformation
# (2) hit box >= 44x44 px at 960x540 and 390x844 (touch)
# (3) a click: the light reaches the horse before the transformation begins (timing)
# (4) after the film the quote shows and stays 60 s (wall AND game time) with no input while the horse grazes; dismissed by a click
#     on the field, by W (horse moves), by Wisdom again (separate runs); touch: tap Wisdom, tap the field
# (5) reduced motion: no breathing, the quote fades in whole (no star points, no blur)
# (5b) 'fade': the same reduced-motion fade with CSS animations slowed 10x (DevTools Animation domain), so SwiftShader's ~0.6 s frames can sample it
# usage: python3 test/wisdom_input.py [part ...]   parts: a11y size light stay key again touch reduced fade (default all)
import os,sys,time,json,math
from playwright.sync_api import sync_playwright
parts=sys.argv[1:] or ['a11y','size','light','stay','key','again','touch','reduced','fade']
ok=[];bad=[]
def check(name,cond,info=''):
    (ok if cond else bad).append(name);print(('PASS ' if cond else 'FAIL ')+name,'|',info,flush=True)
SPY="""window.__OPT={q:.05};window.__extra=s=>{window.__s=s;s.grass.thin(.05)};
for(const[k,n]of[['recline','__A']])Object.defineProperty(Object.prototype,k,{configurable:true,get(){return undefined},set(v){Object.defineProperty(this,k,{value:v,writable:true,configurable:true,enumerable:true});window[n]=this}});
window.__qon=[];addEventListener('DOMContentLoaded',()=>{const q=document.querySelector('#quote');let was=false;new MutationObserver(()=>{const on=q.classList.contains('on');if(on&&!was){__qon.push(performance.now());getComputedStyle(q).opacity;window.__qtr=q.getAnimations().map(a=>[a.transitionProperty,a.effect.getComputedTiming().duration])}was=on}).observe(q,{attributes:true,attributeFilter:['class']})});window.__qo=[];setInterval(()=>{const q=document.querySelector('#quote');if(q&&q.classList.contains('on'))__qo.push([performance.now(),+getComputedStyle(q).opacity]);if(__qo.length>3000)__qo.splice(0,1000)},20);
window.__log=[];(function lg(){requestAnimationFrame(lg);const S=window.__s,A=window.__A;if(!S||!A||!A.mote)return;const H=S.horse,m=A.mote,e=m.g&&m.g[0];let mx=null,my=null,ms=0,mo=0;
 if(e&&e.style.transform){const r=/translate3d\\(([-\\d.]+)px, ?([-\\d.]+)px.*scale\\(([-\\d.]+)\\)/.exec(e.style.transform);if(r){mx=+r[1];my=+r[2];ms=+r[3]}mo=+e.style.opacity||0}
 const v=H.p.clone();v.y+=1.62-.7*(H.lie||0);v.project(S.cam);const q=document.querySelector('#quote');
 window.__log.push({w:performance.now(),t:S.t,s:document.body.dataset.s,ph:m.ph,mx,my,ms,mo,hx:(v.x+1)/2*S.w,hy:(1-v.y)/2*S.h,q:q.classList.contains('on'),qo:+getComputedStyle(q).opacity,x:H.p.x,z:H.p.z,clip:H.clip.c,film:A.film||''});if(window.__log.length>4000)window.__log.splice(0,1000)})();"""
ST="""(()=>{const S=__s,H=S.horse,A=__A,q=document.querySelector('#quote');return {t:S.t,x:H.p.x,z:H.p.z,s:document.body.dataset.s,m:document.body.dataset.m,film:A.film||'',ph:A.mote.ph,q:q.classList.contains('on'),qon:A.qg.on,qt:document.querySelector('#qt').textContent.slice(0,70),clip:H.clip.c,lie:+(H.lie||0).toFixed(2),act:document.activeElement&&document.activeElement.id}})()"""
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=user-gesture-required'])
    def opn(W=960,H=540,touch=False,red=False):
        cx=b.new_context(viewport={'width':W,'height':H},has_touch=touch,is_mobile=touch,reduced_motion='reduce' if red else 'no-preference');g=cx.new_page();errs=[]
        g.on('pageerror',lambda e:errs.append(str(e)[:400]));g.on('console',lambda m:errs.append(m.text[:300]) if m.type=='error' and 'ERR_' not in m.text else None)
        g.add_init_script(SPY);g.goto('file://'+ROOT+'/site/index.html',wait_until='domcontentloaded');t0=time.time()
        while time.time()-t0<400:
            try:
                if g.evaluate("document.body.dataset.s=='on'&&!!window.__A&&!!__A.mote&&getComputedStyle(document.querySelector('#wisdom')).opacity>.85"): break
            except Exception: pass
            time.sleep(.5)
        return cx,g,errs
    def run(name,fn,**kw):
        cx,g,errs=opn(**kw);st=lambda:g.evaluate(ST)
        def until(f,lim,n=''):
            t0=time.time()
            while True:
                s=st()
                if f(s): return s
                if time.time()-t0>lim: print('    TIMEOUT',n,s,flush=True);return s
                time.sleep(.2)
        f0=time.time();print(f'--- {name} (boot {g.evaluate("__s.t"):.1f}s game)',flush=True)
        try: fn(cx,g,st,until)
        except Exception as e: check(name+': ran',False,repr(e)[:300])
        print(f'    {name}: wall {time.time()-f0:.0f}s, errors {errs}',flush=True);check(name+': no console/page errors',not errs,errs);cx.close()
    def film_then_quote(g,st,until):
        s=until(lambda s:s['s']=='vision',10,'vision');s=until(lambda s:s['s']=='on',900,'film end');return until(lambda s:s['q'],30,'quote')
    def a11y(cx,g,st,until):
        cd=cx.new_cdp_session(g);tree=cd.send('Accessibility.getFullAXTree')['nodes'];bt=[n for n in tree if n.get('role',{}).get('value')=='button' and n.get('name',{}).get('value')=='Wisdom']
        check('a11y: AX tree has role button, name "Wisdom"',len(bt)==1,[(n['role']['value'],n['name']['value']) for n in tree if n.get('role',{}).get('value')=='button'])
        check('a11y: get_by_role(button, name=Wisdom) is #wisdom',g.get_by_role('button',name='Wisdom',exact=True).evaluate('e=>e.id')=='wisdom')
        g.evaluate('document.activeElement&&document.activeElement.blur()');n=0
        for i in range(8):
            g.keyboard.press('Tab');n+=1
            if st()['act']=='wisdom': break
        fs=g.evaluate("(()=>{const e=document.querySelector('#wisdom'),c=getComputedStyle(e);return {fv:e.matches(':focus-visible'),outline:c.outlineStyle+' '+c.outlineWidth+' '+c.outlineColor,shadow:c.boxShadow}})()")
        check('a11y: Tab reaches #wisdom',st()['act']=='wisdom',f'{n} Tab presses')
        check('a11y: visible focus style on Tab',fs['fv'] and fs['outline'].split()[0]!='none' and fs['outline'].split()[1]!='0px',fs)
        # round 4 draws the focus as a rose ring on #wisdom .orb::after (the outline is transparent), so also check that ring is shown only on focus
        # and that the focused button really looks different in pixels (screenshot of the button, focused vs blurred)
        ring=lambda:float(g.evaluate("+getComputedStyle(document.querySelector('#wisdom .orb'),'::after').opacity"))
        r_on=ring();g.wait_for_timeout(600);r_on=max(r_on,ring());import io;from PIL import Image,ImageChops
        bb=g.locator('#wisdom').bounding_box();clip={'x':bb['x']-6,'y':bb['y']-6,'width':bb['width']+12,'height':bb['height']+12}
        A=Image.open(io.BytesIO(g.screenshot(clip=clip))).convert('RGB');g.evaluate("document.querySelector('#wisdom').blur()");g.wait_for_timeout(900);r_off=ring()
        B=Image.open(io.BytesIO(g.screenshot(clip=clip))).convert('RGB');d=ImageChops.difference(A,B).convert('L');import numpy as _np;dn=_np.asarray(d);np_=int((dn>40).sum())
        check('a11y: focus ring (.orb::after) shown on Tab focus, hidden when not focused',r_on>.9 and r_off<.05,f'opacity focused {r_on:.2f}, blurred {r_off:.2f}')
        check('a11y: focused button visibly differs from unfocused (pixels changing by >40/255)',np_>=150,f'{np_} px differ')
        g.keyboard.press('Shift+Tab');g.keyboard.press('Tab')
        if st()['act']!='wisdom':
            for i in range(8):
                g.keyboard.press('Tab')
                if st()['act']=='wisdom': break
        g.screenshot(path='out/wi_focus.png');s0=st();g.keyboard.press('Enter');s=until(lambda s:s['s']=='vision',5,'enter')
        check('a11y: Enter on focused Wisdom starts a transformation',s['s']=='vision',{k:s[k] for k in('s','ph','film')})
        s=until(lambda s:s['s']=='on',900,'film1 end');s=until(lambda s:s['q'],30,'quote1')
        a=st()['act'];
        if a!='wisdom':
            for i in range(8):
                g.keyboard.press('Tab')
                if st()['act']=='wisdom': break
        print('    after film 1: focus on',a,'-> now',st()['act'],'| quote:',s['qt'],flush=True)
        g.keyboard.press('Space');s=until(lambda s:s['s']=='vision',5,'space')
        check('a11y: Space on focused Wisdom starts a transformation',s['s']=='vision',{k:s[k] for k in('s','ph','film')})
        check('a11y: Space (Wisdom again) dismisses the showing quote',not s['q'],s['qt'])
    def size(cx,g,st,until):
        bb=g.locator('#wisdom').bounding_box();W=g.viewport_size['width'];print('    #wisdom box',W,'px wide viewport:',bb,flush=True)
        check(f'size: #wisdom >= 44x44 at {W}x{g.viewport_size["height"]}',bb['width']>=44 and bb['height']>=44,f"{bb['width']:.0f}x{bb['height']:.0f} px")
        el=g.evaluate("(()=>{const r=document.querySelector('#wisdom').getBoundingClientRect(),e=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return e&&e.closest('#wisdom')?'#wisdom':e&&(e.id||e.tagName)})()")
        check('size: the centre of the box hits the button',el=='#wisdom',el)
    def light(cx,g,st,until):
        g.mouse.move(200,200);bb=g.locator('#wisdom').bounding_box();g.evaluate('__log.length=0');w0=g.evaluate('performance.now()');t0=st()['t']
        g.mouse.click(bb['x']+bb['width']/2,bb['y']+bb['height']/2);until(lambda s:s['ph']=='fade' or s['ph']=='',30,'fade')
        time.sleep(3);L=[r for r in g.evaluate('__log') if r['w']>=w0]
        fly=[r for r in L if r['ph']=='fly'];arr=next((r for r in L if r['ph']=='hold'),None);fade=next((r for r in L if r['ph']=='fade'),None)
        fr=[r for r in L if r['mx'] is not None and r['ph'] in('fly','hold')]
        print('    light path (game s after click, mote x,y -> horse spot x,y):',flush=True)
        for r in fr[::max(1,len(fr)//10)]+[fr[-1]]: print(f"      t+{r['t']-t0:5.2f}s {r['ph']:4} mote ({r['mx']:.0f},{r['my']:.0f}) scale {r['ms']:.2f} op {r['mo']:.2f}  horse ({r['hx']:.0f},{r['hy']:.0f})  dist {math.hypot(r['mx']-r['hx'],r['my']-r['hy']):.0f}px",flush=True)
        d0=math.hypot(fr[0]['mx']-bb['x']-bb['width']/2,fr[0]['my']-bb['y']-bb['height']/2) if fr else 999
        check('light: starts at the button',d0<40,f'{d0:.0f}px from button centre')
        da=math.hypot(arr['mx']-arr['hx'],arr['my']-arr['hy']) if arr else 999
        check('light: arrives on the horse',da<30,f'{da:.0f}px from the withers point at arrival')
        film=next((r for r in L if r['film']),None)
        if arr and fade:
            print(f"    timing (game time from click): fly {fly[0]['t']-t0 if fly else -1:.2f}s, arrives (hold) {arr['t']-t0:.2f}s, transformation begins (fade, film '{fade['film']}') {fade['t']-t0:.2f}s | wall {(arr['w']-w0)/1000:.1f}s / {(fade['w']-w0)/1000:.1f}s",flush=True)
        check('light: reaches the horse before the transformation begins',arr is not None and fade is not None and arr['t']<=fade['t'],f"arrive {arr and arr['t']-t0:.2f}s <= begin {fade and fade['t']-t0:.2f}s (game)")
        s=until(lambda s:s['s']=='on',900,'film end');check('light: film ends back on the meadow',s['s']=='on')
    def stay(cx,g,st,until):
        g.mouse.move(480,80);bb=g.locator('#wisdom').bounding_box();g.mouse.click(bb['x']+bb['width']/2,bb['y']+bb['height']/2);g.mouse.move(480,80)
        s=film_then_quote(g,st,until);check('stay: quote appears after the film',s['q'],s['qt']);w0=time.time();t0=s['t'];x0,z0=s['x'],s['z'];g.evaluate('__log.length=0')
        while time.time()-w0<60 or st()['t']-t0<60: time.sleep(1)
        s=st();L=g.evaluate('__log');clips=sorted(set(r['clip'] for r in L));moved=max(math.hypot(r['x']-x0,r['z']-z0) for r in L)
        lost=[r for r in L if not r['q']]
        print(f"    no input for {time.time()-w0:.0f}s wall / {s['t']-t0:.1f}s game: clips {clips}, horse wandered up to {moved:.1f} m, now lie={s['lie']}",flush=True)
        check('stay: quote still showing after >=60 s wall and >=60 s game time, no input',s['q'] and not lost,s['qt'])
        check('stay: the horse grazed/moved freely meanwhile (grazing does not dismiss)',moved>0.3 or any('graze' in c or 'eat' in c for c in clips),f'{moved:.1f} m, clips {clips}')
        g.screenshot(path='out/wi_stay.png');g.mouse.click(480*.5,540*.3);time.sleep(2.5);s=st()
        check('stay: a click on the field dismisses it',not s['q'] and not s['qon'],{k:s[k] for k in('q','m')})
    def key(cx,g,st,until):
        g.mouse.move(480,80);g.keyboard.press('Space');s=film_then_quote(g,st,until);check('key: quote after film (started with Space)',s['q'],s['qt']);time.sleep(4)
        s0=st();check('key: still there before W',s0['q']);g.keyboard.down('w');s=until(lambda s:s['t']>s0['t']+3,300,'hold W 3 s game');g.keyboard.up('w')
        mv=math.hypot(s['x']-s0['x'],s['z']-s0['z']);check('key: W dismisses the quote and the horse moves',not s['q'] and mv>0.5,f'moved {mv:.1f} m, quote on={s["q"]}')
    def again(cx,g,st,until):
        g.mouse.move(480,80);bb=g.locator('#wisdom').bounding_box();c=(bb['x']+bb['width']/2,bb['y']+bb['height']/2);g.mouse.click(*c);g.mouse.move(480,80)
        s=film_then_quote(g,st,until);check('again: quote after film',s['q'],s['qt']);time.sleep(4);g.mouse.move(*c);g.mouse.down();s1=st();g.mouse.up();s=until(lambda s:s['s']=='vision',5,'v2')
        check('again: pressing Wisdom again dismisses the quote and starts the next transformation',not s['q'] and s['s']=='vision',{k:s[k] for k in('q','s','ph')})
    def touch(cx,g,st,until):
        bb=g.locator('#wisdom').bounding_box();check('touch: #wisdom >= 44x44 at 390x844',bb['width']>=44 and bb['height']>=44,f"{bb['width']:.0f}x{bb['height']:.0f} px")
        g.tap('#wisdom');s=film_then_quote(g,st,until);check('touch: tap on Wisdom -> film -> quote',s['q'],s['qt']);time.sleep(4)
        g.screenshot(path='out/wi_touch_quote.png');g.touchscreen.tap(195,640);time.sleep(2.5);s=st();check('touch: a tap on the field dismisses it',not s['q'],{k:s[k] for k in('q','m')})
    def reduced(cx,g,st,until):
        an=g.evaluate("(()=>{const b=document.querySelector('#wisdom');return {anims:b.getAnimations({subtree:true}).map(a=>a.animationName||a.constructor.name),halo:getComputedStyle(b.querySelector('.halo')).animationName,ring:getComputedStyle(b.querySelector('.ring')).animationName,moon:getComputedStyle(b.querySelector('.moon')).animationName,haloOp:getComputedStyle(b.querySelector('.halo')).opacity}})()")
        cs="[...document.querySelectorAll('#wisdom .halo,#wisdom .ring,#wisdom .moon')].map(e=>{const c=getComputedStyle(e);return c.opacity+'|'+c.transform+'|'+c.boxShadow}).join(' ; ')"
        a=g.evaluate(cs);time.sleep(3);b2=g.evaluate(cs)  # the 3D grass moves behind the button, so compare the button's own computed look, not pixels
        check('reduced: no breathing animation on the button',not an['anims'] and an['halo']=='none',an);check('reduced: halo/ring/moon look unchanged over 3 s',a==b2,a[:160])
        g.screenshot(path='out/wi_reduced_btn.png');bb=g.locator('#wisdom').bounding_box();g.evaluate('__log.length=0');w0=g.evaluate('performance.now()');g.mouse.click(bb['x']+bb['width']/2,bb['y']+bb['height']/2);g.mouse.move(480,80)
        until(lambda s:s['ph'] in('fade',''),30,'fade');L=[r for r in g.evaluate('__log') if r['mx'] is not None and r['ph'] in('fly','hold')]
        far=max([math.hypot(r['mx']-r['hx'],r['my']-r['hy']) for r in L] or [0]);check('reduced: the light does not fly (fades in on the horse)',far<30,f'max {far:.0f}px from horse over {len(L)} frames')
        s=until(lambda s:s['s']=='on',900,'film end');g.evaluate('__log.length=0');s=until(lambda s:s['q'],30,'quote');time.sleep(4)
        L=g.evaluate('__log');ops=[round(r['qo'],2) for r in L if r['q']];info=g.evaluate("(()=>{const c=document.querySelector('#qs'),x=c.getContext('2d'),d=c.width&&c.height?x.getImageData(0,0,c.width,c.height).data:[];let s=0;for(let i=3;i<d.length;i+=4)s+=d[i];return {calm:document.querySelector('#quote').classList.contains('calm'),canvasInk:s,wordStyles:[...document.querySelectorAll('#qt .w')].filter(w=>w.style.filter||w.style.opacity).length,tr:getComputedStyle(document.querySelector('#quote')).transitionProperty+' '+getComputedStyle(document.querySelector('#quote')).transitionDuration}})()")
        mids=[o for o in ops if .05<o<.95];print('    quote opacity per frame (first 30):',ops[:30],info,flush=True)
        check('reduced: quote fades in whole (calm class, no star points, no per-word blur)',info['calm'] and info['canvasInk']==0 and info['wordStyles']==0,info)
        check('reduced: the fade is gradual (several in-between opacities)',len(mids)>=3,f'{len(mids)} frames between 0.05 and 0.95')
        QO=g.evaluate('__qo');qm=[o for w,o in QO if .05<o<.95];sp=[w for w,o in QO if .02<o<.98];print('    timer-sampled quote opacity (20 ms):',[round(o,2) for w,o in QO[:40]],flush=True)
        check('reduced: the fade is gradual, sampled by a 20 ms timer (extra evidence; the per-frame check above stays)',len(qm)>=3,f'{len(qm)} samples between 0.05 and 0.95, fade spans {(sp[-1]-sp[0])/1000 if sp else 0:.2f}s')
        g.screenshot(path='out/wi_reduced_quote.png')
    def fade(cx,g,st,until):  # reduced motion: CSS animations slowed 10x through the DevTools Animation domain (the game clock is untouched), so a
        # SwiftShader frame every ~0.6 s can still see the 1.2 s fade; the timings below are scaled back by the 0.1 rate
        cd=cx.new_cdp_session(g);bb=g.locator('#wisdom').bounding_box();g.mouse.click(bb['x']+bb['width']/2,bb['y']+bb['height']/2);g.mouse.move(480,80)
        s=until(lambda s:s['s']=='vision',10,'vision');s=until(lambda s:s['s']=='on',900,'film end');cd.send('Animation.enable');cd.send('Animation.setPlaybackRate',{'playbackRate':.1})
        g.evaluate('__log.length=0;__qo.length=0');s=until(lambda s:s['q'],30,'quote');time.sleep(16);L=g.evaluate('__log');cd.send('Animation.setPlaybackRate',{'playbackRate':1})
        ops=[(r['w'],r['qo']) for r in L if r['q']];mid=[(w,o) for w,o in ops if .05<o<.95];print('    slowed 10x, quote opacity per frame:',[round(o,2) for w,o in ops[:40]],flush=True)
        mono=all(b>=a-.01 for (_,a),(_,b) in zip(ops,ops[1:]));on=g.evaluate('__qon');t98=min([w for w,o in ops if o>=.98] or [0]);span=(t98-on[-1])/1000*.1 if ops and on else 0;print(f'    class on at {on[-1] if on else None:.0f} ms, first frame {ops[0][0]-on[-1] if on and ops else 0:.0f} ms later (op {ops[0][1] if ops else 0}), >=0.98 at {t98-on[-1] if on else 0:.0f} ms (wall, slowed)',flush=True)
        check('fade (reduced, CSS slowed 10x): quote opacity passes through several in-between values',len(mid)>=3,f'{len(mid)} frames between 0.05 and 0.95')
        check('fade (reduced): opacity rises steadily (never drops) to 1',mono and ops and ops[-1][1]>.99,f'last {ops[-1][1] if ops else None}')
        tr=g.evaluate('window.__qtr||[]');print(f'    (info) wall span from class change to 0.98, x0.1: {span:.2f}s; transitions on #quote when set on: {tr}',flush=True)
        # round 3 moved the fade from a CSS transition onto game time (inline opacity each frame); the duration bound stays 0.8-1.8 s,
        # measured either as a CSS opacity transition or on the game clock (first frame with the quote on -> first frame at >= 0.98)
        gq=[r for r in L if r['q']];g98=next((r['t'] for r in gq if r['qo']>=.98),None);gs=(g98-gq[0]['t']) if gq and g98 is not None else -1
        print(f'    game-time fade span (quote on -> 0.98): {gs:.2f}s over {sum(1 for r in gq if r["qo"]<.98)} frames',flush=True)
        check('fade (reduced): #quote fades in over 0.8-1.8 s (CSS opacity transition, or on game time)',any(a=='opacity' and 800<=d<=1800 for a,d in tr) or .8<=gs<=1.8,f'transitions {tr}, game span {gs:.2f}s')
        g.screenshot(path='out/wi_fade_end.png')
    T={'a11y':(a11y,{}),'size':(size,{}),'light':(light,{}),'stay':(stay,{}),'key':(key,{}),'again':(again,{}),'touch':(touch,dict(W=390,H=844,touch=True)),'reduced':(reduced,dict(red=True)),'fade':(fade,dict(red=True))}
    for n in parts:
        if n=='size':
            for kw in ({},dict(W=390,H=844,touch=True)): run('size',size,**kw)
        else: run(n,T[n][0],**T[n][1])
    b.close()
print(f'\n{len(ok)} passed, {len(bad)} failed',bad)
sys.exit(1 if bad else 0)
