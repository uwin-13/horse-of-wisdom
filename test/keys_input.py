# Keys and mouse with REAL input on the shipped page (site/index.html, no dev mode, its own animation loop and clock).
# (1) W/S/A/D, the walk -> trot ramp, Shift gallops; (2) handover keys <-> mouse: nudge, sweep, click, drag while holding W;
# (3) the 30 s timer: left alone and after leading, how still it stands before lying, drag/wheel do not wake it, W does.
# Observation only: an init script notes the page's lead/rest/director objects as they are created (nothing is changed).
# usage: python3 test/keys_input.py [W H] [part ...]   parts: keys hand timer (default all)
import os,sys,time,json,math
from playwright.sync_api import sync_playwright
a=[x for x in sys.argv[1:]];W,H=(int(a[0]),int(a[1])) if len(a)>1 and a[0].isdigit() else (960,540);parts=[x for x in a if not x.isdigit()] or ['keys','hand','timer']
ok=[];bad=[]
def check(name,cond,info=''):
    (ok if cond else bad).append(name);print(('PASS ' if cond else 'FAIL ')+name,'|',info,flush=True)
SPY="""window.__OPT={q:.05};window.__extra=s=>{window.__s=s;s.grass.thin(.05)};
for(const[k,n]of[['rest','__L'],['recline','__A']])Object.defineProperty(Object.prototype,k,{configurable:true,get(){return undefined},set(v){Object.defineProperty(this,k,{value:v,writable:true,configurable:true,enumerable:true});window[n]=this}});
window.__log=[];(function lg(){requestAnimationFrame(lg);const S=window.__s,L=window.__L;if(!S||!L||!L.rest)return;const H=S.horse;window.__log.push([S.t,H.p.x,H.p.z,L.rest.state,H.sp||0])})();"""
ST="""(()=>{const S=__s,H=S.horse,L=__L,R=L.rest,A=__A,c=S.cam.position;const fx=H.p.x-c.x,fz=H.p.z-c.z,fl=Math.hypot(fx,fz);return {t:S.t,x:H.p.x,z:H.p.z,yaw:H.yaw,cyaw:L.yaw,fx:fx/fl,fz:fz/fl,sp:H.sp||0,gait:L.gait,clip:H.clip.c,ctl:L.ctl,mode:A.mode,st:A.state,rest:R.state,quiet:R.quiet,lie:R.lie,hint:document.querySelector('#hint').className.includes('on')?document.querySelector('#hint').textContent:''}})()"""
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=user-gesture-required'])
    def opn():
        g=b.new_page(viewport={'width':W,'height':H});errs=[];g.on('pageerror',lambda e:errs.append(str(e)[:400]));g.on('console',lambda m:errs.append(m.text[:300]) if m.type=='error' and 'ERR_' not in m.text else None)
        g.add_init_script(SPY);g.goto('file://'+os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/site/index.html',wait_until='domcontentloaded')
        t0=time.time()
        while time.time()-t0<300:
            try:
                if g.evaluate("document.body.dataset.s=='on'&&!!window.__L&&!!__L.rest"): break
            except Exception: pass
            time.sleep(.5)
        return g,errs
    def runpart(name,fn):
        g,errs=opn();st=lambda:g.evaluate(ST)
        def wait(d):
            t0=st()['t']
            while st()['t']<t0+d: time.sleep(.05)
            return st()
        def until(f,lim):
            t0=st()['t']
            while True:
                s=st()
                if f(s) or s['t']>t0+lim: return s
                time.sleep(.05)
        f0=time.time();print(f'--- {name} (boot {g.evaluate("__s.t"):.1f}s sim)',flush=True);fn(g,st,wait,until)
        s=st();print(f'    {name}: sim {s["t"]:.1f}s, wall {time.time()-f0:.0f}s, errors {errs}',flush=True);check(name+': no page errors',not errs,errs);g.close()
    def keys(g,st,wait,until):
        s=st();print('    first hint:',repr(s['hint']));check('first hint mentions WASD','WASD' in s['hint'],s['hint'])
        # W, no click: leading starts at once and the horse goes away from the camera
        s0=st();g.keyboard.down('w');seen={};
        while True:
            s=st();seen.setdefault(s['gait'],round(s['t']-s0['t'],2))
            if s['t']-s0['t']>3.0: break
            time.sleep(.05)
        g.keyboard.up('w');dx,dz=s['x']-s0['x'],s['z']-s0['z'];away=dx*s0['fx']+dz*s0['fz']
        check('W (no click) starts leading, keys in charge',s['mode']=='lead' and s['ctl']=='keys',(s['mode'],s['ctl']))
        check('W: horse moves away from the camera',away>1.5,f'{away:.2f} m along the camera direction, {math.hypot(dx,dz):.2f} m total in 3 s')
        check('hold W: walk first, then trot',seen.get('walk',9)<seen.get('trot',0),f'gait first seen at (s after keydown): {seen}')
        wait(2.5)
        # S comes toward the camera
        s0=st();g.keyboard.down('s');wait(3.0);s=st();g.keyboard.up('s');t=(s['x']-s0['x'])*s0['fx']+(s['z']-s0['z'])*s0['fz']
        check('S: horse comes toward the camera',t<-1.5,f'{t:.2f} m along the camera direction')
        wait(2.5)
        # A and D turn the heading (W held 2.5 s first so it has lined up: it may still face the camera from S)
        for k,sg in (('a',1),('d',-1)):
            g.keyboard.down('w');wait(2.5);y0=st()['yaw'];g.keyboard.down(k);wait(1.5);g.keyboard.up(k);y1=st()['yaw'];g.keyboard.up('w');dy=math.atan2(math.sin(y1-y0),math.cos(y1-y0))
            check(f'{k.upper()} turns the heading '+('left' if sg>0 else 'right'),dy*sg>.5,f'heading change {dy:+.2f} rad over 1.5 s');wait(2)
        # Shift gallops
        g.keyboard.down('w');g.keyboard.down('Shift');s=until(lambda s:s['gait']=='run',4);g.keyboard.up('Shift');g.keyboard.up('w')
        check('Shift+W gallops',s['gait']=='run',f"gait {s['gait']}, speed {s['sp']:.1f} m/s")
        s=wait(3);print('    after release:',s['gait'],round(s['sp'],2))
    def hand(g,st,wait,until):
        g.keyboard.down('w');wait(1);g.keyboard.up('w');wait(2.5)
        g.mouse.move(W*.5,H*.5);wait(.3);g.mouse.move(W*.5+12,H*.5+8,steps=4);s=wait(.6)
        check('nudge of ~14 px after the keys: keys keep it',s['ctl']=='keys',s['ctl'])
        g.mouse.move(W*.5+18,H*.5,steps=3);s=wait(.6);check('another nudge (<20 px): keys keep it',s['ctl']=='keys',s['ctl'])
        # a clear sweep of the mouse takes over
        g.mouse.move(W*.2,H*.6,steps=6);g.mouse.move(W*.8,H*.6,steps=6);s=wait(.4);check('clear mouse move (sweep across): mouse takes over',s['ctl']=='mouse',s['ctl'])
        g.keyboard.down('d');wait(.3);g.keyboard.up('d');s=wait(2.5);check('a key takes it back',s['ctl']=='keys',s['ctl'])
        g.mouse.click(W*.62,H*.8);s=wait(.4);check('a click on the field: mouse takes over',s['ctl']=='mouse',s['ctl'])
        g.keyboard.down('w');wait(.4);g.keyboard.up('w');s=wait(2.5);check('W takes it back again',s['ctl']=='keys',s['ctl'])
        # drag while holding W: camera turns, horse keeps obeying the keys
        g.keyboard.down('w');s0=wait(1.2);g.mouse.move(W*.5,H*.4);g.mouse.down();g.mouse.move(W*.5+220,H*.42,steps=10);g.mouse.up();s1=wait(.5);s2=wait(1.5)
        dc=math.atan2(math.sin(s1['cyaw']-s0['cyaw']),math.cos(s1['cyaw']-s0['cyaw']))
        check('drag while holding W turns the camera',abs(dc)>.3,f'camera yaw change {dc:+.2f} rad')
        check('while dragging, the keys stay in charge and the horse keeps going',s2['ctl']=='keys' and s2['sp']>.8,f"ctl {s2['ctl']}, speed {s2['sp']:.2f}, gait {s2['gait']}")
        dy=math.atan2(math.sin(s2['yaw']-s0['yaw']),math.cos(s2['yaw']-s0['yaw']));check('heading not pulled by the drag (no A/D held)',abs(dy)<.35,f'horse heading change {dy:+.2f} rad');g.keyboard.up('w')
        g.keyboard.down('a');s=wait(.8);g.keyboard.up('a');check('A still turns after the drag',abs(math.atan2(math.sin(s['yaw']-s2['yaw']),math.cos(s['yaw']-s2['yaw'])))>.2,s['yaw']-s2['yaw']);wait(2)
    def lie_wait(g,st,until,label,lim=60):
        g.evaluate('__log.length=0');t0=st()['t'];s=until(lambda s:s['rest']!='up',lim);
        log=g.evaluate('__log');tl=[r for r in log if r[3]!='up'];tdown=tl[0][0] if tl else None
        last=[r for r in log if tdown and tdown-3<=r[0]<tdown]
        wand=max([math.hypot(r[1]-last[-1][1],r[2]-last[-1][2]) for r in last]) if last else -1
        return s,tdown,wand,log
    def timer(g,st,wait,until):
        # (a) left alone from the start: no input at all
        s0=st();g.evaluate('__log.length=0');s=until(lambda s:s['rest']!='up',60);log=g.evaluate('__log');tl=[r for r in log if r[3]!='up']
        td=tl[0][0] if tl else None;last=[r for r in log if td and td-3<=r[0]<td];w=max([math.hypot(r[1]-tl[0][1],r[2]-tl[0][2]) for r in last]) if last else -1
        check('alone: lies down at about 30 s',td and 28<=td-s0['t']<=33,f'lie-down started {td-s0["t"]:.2f} s after the player got control (sim {td:.2f} s; the opening glide ends at sim {s0["t"]:.2f} s and the quiet counter starts there), mode {s["mode"]}')
        check('alone: not wandering in the last 3 s (<1.5 m)',0<=w<1.5,f'farthest from the lying spot during the last 3 s: {w:.2f} m')
        s=until(lambda s:s['rest']=='lying',8);print('    lying at sim',round(s['t'],2),'lie',round(s['lie'],2))
        lie_checks(g,st,wait,until,'alone')
        # (b) led: lead it with W, let go of the keys, then nothing
        g.keyboard.down('w');wait(1.5);g.keyboard.up('w');g.evaluate('__log.length=0');tr=st()['t']
        s=until(lambda s:s['rest']!='up',60);log=g.evaluate('__log');tl=[r for r in log if r[3]!='up'];td=tl[0][0] if tl else None
        stop=next((r[0] for r in log if r[4]<.05),None);last=[r for r in log if td and td-3<=r[0]<td];w=max([math.hypot(r[1]-tl[0][1],r[2]-tl[0][2]) for r in last]) if last else -1
        check('led: lies down at about 30 s after the last input',td and 29<=td-tr<=35,f'{td-tr:.2f} s after W was released, {td-stop:.2f} s after it stood still; mode {s["mode"]}')
        check('led: not wandering in the last 3 s (<1.5 m)',0<=w<1.5,f'{w:.2f} m')
        s=until(lambda s:s['rest']=='lying',8);lie_checks(g,st,wait,until,'led')
    def lie_checks(g,st,wait,until,lab):
        s=st();g.mouse.move(W*.5,H*.4);g.mouse.down();g.mouse.move(W*.5-180,H*.45,steps=8);g.mouse.up();s1=wait(1.5)
        check(f'{lab}: camera drag does not wake it',s1['rest']=='lying',f"state {s1['rest']}, camera yaw {s['cyaw']:.2f}->{s1['cyaw']:.2f}")
        g.mouse.wheel(0,250);s1=wait(1);check(f'{lab}: wheel does not wake it',s1['rest']=='lying',s1['rest'])
        g.mouse.move(W*.3,H*.3,steps=5);s1=wait(1);check(f'{lab}: mouse moves do not wake it',s1['rest']=='lying',s1['rest'])
        p0=st();g.keyboard.down('w');s=until(lambda s:s['rest']!='lying',.5);t0=s['t'];s=until(lambda s:s['rest']=='up',4);tu=s['t']-p0['t']
        check(f'{lab}: W wakes it and it stands within 3 s',s['rest']=='up' and tu<=3,f'standing {tu:.2f} s after keydown')
        s=wait(1.5);g.keyboard.up('w');d=math.hypot(s['x']-p0['x'],s['z']-p0['z'])
        check(f'{lab}: then it walks',s['sp']>.5 and d>.5,f"speed {s['sp']:.2f}, gait {s['gait']}, {d:.2f} m from where it lay");wait(2.5)
    for n,f in (('keys',keys),('hand',hand),('timer',timer)):
        if n in parts: runpart(n,f)
    print(len(ok),'passed',len(bad),'failed',bad);b.close()
