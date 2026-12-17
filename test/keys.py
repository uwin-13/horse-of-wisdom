# Keys and mouse with real input on the dev page (test/app.html): WASD, the walk/trot/gallop ramp, the handover
# between keys and mouse, dragging to look while on the keys, and the 30 second timer that lays the horse down.
# usage: python3 test/keys.py [W H]
import os,sys,json
from playwright.sync_api import sync_playwright
W,H=(int(sys.argv[1]),int(sys.argv[2])) if len(sys.argv)>2 else (800,500)
ok=[];bad=[]
def check(name,cond,info=''):
    (ok if cond else bad).append(name);print(('PASS ' if cond else 'FAIL ')+name,info)
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    g=b.new_page(viewport={'width':W,'height':H});errs=[];g.on('pageerror',lambda e:errs.append(str(e)[:300]))
    g.add_init_script('window.__DEV=1');g.goto('file://'+os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/test/app.html')
    g.wait_for_timeout(4000);print('boot',g.evaluate('[typeof BC,typeof at,document.body.dataset.s]'),errs)
    ev=lambda js:g.evaluate(js)
    run=lambda s:ev(f'run({s}).then(()=>BC.state())')
    st=lambda:ev('BC.state()')
    ev('at(-30,3,0,0);app.tok={};BC.after(30)')
    # a tap of W: leads at once, walks a few steps, keys in charge
    g.keyboard.down('w');run(.15);g.keyboard.up('w');s=run(.5)
    check('W tap starts leading',s['mode']=='lead',s);check('W tap walks',s['gait']=='walk' and s['sp']>.2,s);check('keys in charge',ev('BC.input()')=='keys')
    s=run(2);check('tap walk stops by itself',s['sp']<.3,s)
    # hold W: walk, then trot after about 1.2 s
    g.keyboard.down('w');s1=run(.8);s2=run(1.6);check('hold W walks first',s1['gait']=='walk',s1);check('keep holding trots',s2['gait']=='trot',s2)
    g.keyboard.down('Shift');s3=run(2.5);check('Shift gallops',s3['gait']=='run',s3);g.keyboard.up('Shift')
    # W goes away from the camera: heading close to the camera's
    y=ev('Math.abs(Math.atan2(Math.sin(H.yaw-L.yaw),Math.cos(H.yaw-L.yaw)))');check('W walks away from camera',y<.6,y)
    # A turns the heading (not a strafe)
    y0=ev('H.yaw');g.keyboard.down('a');run(1.2);g.keyboard.up('a');y1=ev('H.yaw');check('A turns left (heading grows)',y1-y0>.4,(y0,y1));g.keyboard.up('w');run(1.5)
    # S comes toward the camera
    g.keyboard.down('s');run(3);y=ev('Math.abs(Math.atan2(Math.sin(H.yaw-L.yaw-Math.PI),Math.cos(H.yaw-L.yaw-Math.PI)))');g.keyboard.up('s');check('S walks toward camera',y<.7,y);run(1.5)
    # arrows do the same
    g.keyboard.down('ArrowUp');s=run(.5);g.keyboard.up('ArrowUp');check('arrow up walks',s['sp']>.2,s);run(1.5)
    # a nudge of the mouse does not take over; a clear sweep does
    g.mouse.move(W*.5,H*.5);run(.1);g.mouse.move(W*.5+15,H*.5+8,steps=3);run(.1);check('small nudge: keys keep it',ev('BC.input()')=='keys')
    # dragging while holding a key looks around and leaves the keys in charge
    g.keyboard.down('w');cy=ev('L.yaw');g.mouse.move(W*.5,H*.5);g.mouse.down();g.mouse.move(W*.5+200,H*.5,steps=8);g.mouse.up();run(.3);cy2=ev('L.yaw');g.keyboard.up('w')
    check('drag looks around while on the keys',abs(cy2-cy)>.3,(cy,cy2));check('drag does not take over',ev('BC.input()')=='keys');run(1.5)
    g.mouse.move(W*.2,H*.6,steps=6);run(.1);g.mouse.move(W*.8,H*.6,steps=6);run(.1);check('clear sweep: mouse takes over',ev('BC.input()')=='mouse')
    g.keyboard.down('d');run(.3);g.keyboard.up('d');check('a key takes it back',ev('BC.input()')=='keys');run(1.5)
    g.mouse.click(W*.6,H*.75);run(.2);check('a click on the field: mouse takes over',ev('BC.input()')=='mouse')
    # the timer: 30 s without input and it lies down; it must not be walking off when the timer ends
    ev('app.rest();L.ptr=null');run(2);ev('BC.idle(0)');s=run(26);check('not down before 30 s',s['state']=='up',s);s=run(5);check('lying down after 30 s',s['state'] in('down','lying'),s);check('standing still as it goes down',s['sp']<.05,s)
    s=run(6);check('lying',s['state']=='lying',s)
    # looking around does not wake it
    g.mouse.move(W*.5,H*.4);g.mouse.down();g.mouse.move(W*.5-150,H*.45,steps=6);g.mouse.up();s=run(1);check('drag does not wake it',s['state']=='lying',s)
    g.mouse.wheel(0,200);s=run(.5);check('zoom does not wake it',s['state']=='lying',s)
    # a movement key gets it up, front legs first, in under 3 s, then it goes
    g.keyboard.down('w');s=run(.2);check('W wakes it',s['state']=='rise',s);s=run(2.3);check('up within 3 s',s['state']=='up',s);s=run(1);g.keyboard.up('w');check('then it walks',s['sp']>.3,s)
    # wisdom gets it up first
    ev('BC.lie(1)');run(.5);ev("app.wisdom('moon');0");s=run(.5);check('Wisdom wakes it',s['state']=='rise',s);s=run(2.6);check('Wisdom: up, then the transformation',s['state']=='up' and ev('app.state')=='vision',s)
    print('errors',errs);print(len(ok),'passed',len(bad),'failed',bad);b.close()
