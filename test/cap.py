import os,sys,time
from playwright.sync_api import sync_playwright
# usage: cap.py page w h  js out [js out ...]
page,w,h=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]);rest=sys.argv[4:]
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-background-networking','--autoplay-policy=no-user-gesture-required'])
    g=b.new_page(viewport={'width':w,'height':h});g.on('console',lambda m:None if 'GPU stall' in m.text or 'GL Driver' in m.text else print('LOG',m.text[:1500]));g.on('pageerror',lambda e:print('ERR',str(e)[:1500]))
    g.add_init_script('window.__DEV=1');g.goto('file://'+os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/'+page)
    for i in range(0,len(rest),2):
        t=time.time();r=g.evaluate(rest[i]);
        if r is not None: print(r)
        if rest[i+1]!='-':
            g.screenshot(path=rest[i+1]);
        print('%.1fs'%(time.time()-t))
    b.close()
