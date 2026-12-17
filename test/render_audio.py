# Renders the page's whole Sound class offline in Chrome, with a scripted scenario (walk, rest, rim, one transformation).
# usage: python3 test/render_audio.py [OUTDIR=out/audio] [MINUTES=10.5] [SEED=1]
# writes OUTDIR/mix.wav (float stereo, after the limiter), mix_music.wav (dry music bus), mix_stems.wav (dry strings, dry piano), mix.json (note log, gains, states),
# air_1.0.wav / air_0.7.wav (wind, leaves and grass alone, 60 s, before and after the 0.7 cut), and others_1.0 / others_0.7 (.wav + .json: the full chain
# for 120 s with hooves, water, crickets and owl all through; the json holds the compressor and limiter gain reduction every 0.1 s). ONLY_MIX=1 skips those. Then: python3 test/analyze_audio.py OUTDIR
import os, sys, subprocess, time
from playwright.sync_api import sync_playwright
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
out = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else os.path.join(root, 'out/audio')); mins = float(sys.argv[2]) if len(sys.argv) > 2 else 10.5; seed = int(sys.argv[3]) if len(sys.argv) > 3 else 1
os.makedirs(out, exist_ok=True); os.makedirs(os.path.join(root, 'out'), exist_ok=True)
subprocess.run(['npx', 'esbuild', 'src/audio.js', '--bundle', '--format=iife', '--global-name=HA', '--outfile=out/audio-bundle.js'], cwd=root, check=True)
jobs = [dict(sec=60, seed=seed, only='air', air=1.0, name='air_1.0', stem=False), dict(sec=60, seed=seed, only='air', air=.7, name='air_0.7', stem=False),
        dict(sec=120, seed=seed, air=1.0, others=True, name='others_1.0', stem=False), dict(sec=120, seed=seed, air=.7, others=True, name='others_0.7', stem=False), dict(sec=mins * 60, seed=seed, name='mix')]
if os.environ.get('ONLY_MIX'): jobs = jobs[-1:]
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', args=['--autoplay-policy=no-user-gesture-required', '--disable-background-networking'])
    g = b.new_page(accept_downloads=True); errs = []
    g.on('pageerror', lambda e: errs.append(str(e)[:400])); g.on('console', lambda m: errs.append(m.text[:300]) if m.type == 'error' else None)
    g.goto('file://' + root + '/test/render_audio.html')
    for j in jobs:
        t = time.time(); n = 4 if j.get('stem', True) else 2; got = []
        def dl(d): got.append(d)
        g.on('download', dl)
        r = g.evaluate('o => render(o)', j)
        while len(got) < n and time.time() - t < 3600: g.wait_for_timeout(200)
        for d in got: d.save_as(os.path.join(out, d.suggested_filename))
        g.remove_listener('download', dl)
        print(j['name'], r, '%.1fs' % (time.time() - t))
    print('errors', errs); b.close()
