#!/usr/bin/env bash
# text.sh MODE OUT: films the starlight text (MODE quote or title) at fixed times, on a plain page with the site's CSS.
cd "$(dirname "$0")/.."; mkdir -p out; M=${1:-quote}; O=${2:-out/text}
npx esbuild test/text-entry.js --bundle --format=iife --outfile=out/text.js --log-level=warning
python3 - "$M" <<'PY'
import re,sys
s=open('site/index.html').read(); css=re.search(r'<style>(.*?)</style>',s,re.S).group(1)
mode=sys.argv[1]; st='title' if mode=='title' else 'on'
open('out/text.html','w').write(f'''<!DOCTYPE html><html><head><meta charset="utf-8"><link rel="stylesheet" href="../site/fonts/fonts.css"><style>{css}</style></head>
<body data-s="{st}" style="background:radial-gradient(ellipse at 50% 40%,#28345a,#0a1020 60%,#04080f)"><h1>Horse of Wisdom</h1><section id="quote"><p id="qt"></p><p id="qa"></p></section>
<div id="foot"><p id="hint" class="on">W A S D to walk  ·  drag to look around</p><button id="wisdom" type="button">Wisdom</button></div><script src="text.js"></script></body></html>''')
PY
node -e "
const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(); const g = await b.newPage({ viewport: { width: 960, height: 540 } }); g.on('pageerror', e => console.log('ERR', e));
await g.goto('file://' + process.cwd() + '/out/text.html'); await g.evaluate(() => document.fonts.ready);
await g.evaluate(m => m === 'title' ? title() : (btn(), go('The cosmos is within us. We are made of star-stuff. We are a way for the universe to know itself.', 'Carl Sagan, Cosmos')), '$M');
const T = [0.4, 1.0, 1.6, 2.4, 3.5, 6]; let last = 0; for (const t of T) { await g.waitForTimeout((t - last) * 1000); last = t; await g.screenshot({ path: '$O' + '-' + T.indexOf(t) + '.png' }) } await b.close() })();
"
python3 test/sheet.py $O-SHEET.png 3 $O-0.png $O-1.png $O-2.png $O-3.png $O-4.png $O-5.png
