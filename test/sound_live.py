# Live sound check with real input: opens a page, clicks it with the real mouse (as a person would, to start sound), lets it play,
# and reports the AudioContext state, how far its clock ran, the output level measured by an analyser tapped onto the speakers, and every console error / page error.
# usage: python3 test/sound_live.py [site/index.html|test/app.html] [SECONDS=20] [W=960] [H=540]
# Exit code 1 if there is any console error, the context is not 'running', or the output stayed silent.
import os, sys, time, json
from playwright.sync_api import sync_playwright
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
page = sys.argv[1] if len(sys.argv) > 1 else 'site/index.html'; sec = float(sys.argv[2]) if len(sys.argv) > 2 else 20; W = int(sys.argv[3]) if len(sys.argv) > 3 else 960; H = int(sys.argv[4]) if len(sys.argv) > 4 else 540
HOOK = """(() => { const C = window.AudioContext || window.webkitAudioContext; if (!C) return; window.__ctxs = [];
  const P = function (...a) { const x = new C(...a); window.__ctxs.push(x); const an = x.createAnalyser(); an.fftSize = 2048; x.__an = an; return x }; P.prototype = C.prototype; window.AudioContext = P; window.webkitAudioContext = P;
  const con = AudioNode.prototype.connect; AudioNode.prototype.connect = function (d, ...r) { if (d && d === this.context.destination && this.context.__an && this !== this.context.__an) con.call(this, this.context.__an); return con.call(this, d, ...r) };
  window.__lvl = () => { const o = []; for (const x of window.__ctxs) { const a = new Float32Array(x.__an.fftSize); x.__an.getFloatTimeDomainData(a); let s = 0, p = 0; for (const v of a) { s += v * v; p = Math.max(p, Math.abs(v)) } o.push({ state: x.state, t: +x.currentTime.toFixed(2), rms_db: +(10 * Math.log10(s / a.length + 1e-20)).toFixed(1), peak: +p.toFixed(4) }) } return o } })()"""
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=user-gesture-required'])
    g = b.new_context(viewport={'width': W, 'height': H}).new_page(); errs = []; warns = []
    g.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)[:400]))
    g.on('console', lambda m: errs.append(m.text[:300]) if m.type == 'error' else (warns.append(m.text[:200]) if m.type == 'warning' and 'GPU stall' not in m.text and 'GL Driver' not in m.text else None))
    g.add_init_script(HOOK); g.goto('file://' + os.path.join(root, page), wait_until='domcontentloaded'); t0 = time.time()
    while time.time() - t0 < 400 and g.evaluate("document.body.dataset.s") != 'on': time.sleep(.5)
    print(page, '| page on after %.0fs' % (time.time() - t0), '| contexts before click:', g.evaluate('window.__lvl ? __lvl() : null'))
    g.mouse.click(W * .5, H * .62); time.sleep(.5); g.mouse.click(W * .5, H * .62)  # real clicks (pointerdown starts the sound)
    lv = []; t1 = time.time()
    while time.time() - t1 < sec: time.sleep(sec / 8); lv.append(g.evaluate('__lvl()'))
    snd = g.evaluate("(document.querySelector('#snd')||{}).textContent || ''")
    print(page, '| sound button text:', repr(snd))
    for r in lv: print(page, '| level', json.dumps(r))
    last = lv[-1][0] if lv and lv[-1] else None; ran = bool(last) and last['state'] == 'running' and last['t'] > sec * .5; loud = any(c['rms_db'] > -70 for r in lv for c in r)
    print(page, '| context running:', ran, '| output not silent:', loud, '| warnings:', warns[:10]); print(page, '| errors', errs)
    b.close(); sys.exit(0 if ran and loud and not errs else 1)
