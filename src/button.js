// The Wisdom button, written in starlight: the word is a few hundred small stars that twinkle and drift a little.
// Pressed, the stars stream up to the horse and the word gathers again afterwards. The button itself stays a real,
// labelled button; the canvas inside it is only a picture of the word.
import { SERIF } from './quotefx.js';
const R = Math.random, FONT = '400 35px ' + SERIF;
export function starButton(btn, opt) {
  const calm = opt.calm, W = 190, H = 64, dpr = Math.min(2, window.devicePixelRatio || 1), c = document.createElement('canvas'); c.width = W * dpr; c.height = H * dpr; c.style.width = W + 'px'; c.style.height = H + 'px'; c.setAttribute('aria-hidden', 'true');
  btn.setAttribute('aria-label', btn.textContent.trim() || 'Wisdom'); btn.textContent = ''; btn.append(c); const g = c.getContext('2d');
  const fx = document.createElement('canvas'); fx.id = 'fx'; fx.setAttribute('aria-hidden', 'true'); document.body.append(fx); const f = fx.getContext('2d');
  let stars = [], hover = 0, hv = 0, flying = null, gather = calm ? 1 : 0, t0 = performance.now(); /* the first time it shows, the word gathers out of its stars */
  // sample the word into points
  const build = () => { const o = document.createElement('canvas'); o.width = W; o.height = H; const q = o.getContext('2d'); q.fillStyle = '#fff'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.font = FONT; q.fillText('Wisdom', W / 2, H / 2 + 2); const d = q.getImageData(0, 0, W, H).data, pts = [];
    for (let y = 0; y < H; y += 1.25) for (let x = 0; x < W; x += 1.25) { const a = d[((y | 0) * W + (x | 0)) * 4 + 3]; if (a > 120 && R() < .62) pts.push([x + (R() - .5) * .9, y + (R() - .5) * .9]) }
    stars = pts.map(([x, y]) => ({ x, y, ph: R() * 6.28, sp: .6 + R() * 1.8, s: .38 + Math.pow(R(), 5) * 1.3, wx: R() * 6.28, hue: R() < .12 ? 1 : 0, sx: x + (R() - .5) * 60, sy: y + (R() - .5) * 30 }));
    // a few loose stars around the word, like a small field it was written in
    for (let i = 0; i < 26; i++) { const x = 8 + R() * (W - 16), y = 4 + R() * (H - 8); stars.push({ x, y, ph: R() * 6.28, sp: .3 + R(), s: .3 + R() * .5, wx: R() * 6.28, loose: 1, sx: x, sy: y }) } };
  build(); if (document.fonts && document.fonts.load) document.fonts.load(FONT, 'Wisdom').then(build, () => { });
  btn.addEventListener('pointerenter', () => hover = 1); btn.addEventListener('pointerleave', () => hover = 0); btn.addEventListener('focus', () => hover = 1); btn.addEventListener('blur', () => hover = 0);
  const draw = now => { requestAnimationFrame(draw); const t = (now - t0) / 1000, on = document.body.dataset.s === 'on' || flying; if (!on && !flying) return; hv += (hover - hv) * .08; gather = Math.min(1, gather + (flying ? 0 : .0075)); const gk = gather * gather * (3 - 2 * gather);
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H); g.globalCompositeOperation = 'lighter';
    // a faint breath of light behind the word
    const br = .5 + .5 * Math.sin(t * .9), rg = g.createRadialGradient(0, 0, 1, 0, 0, W * .48); g.save(); g.translate(W / 2, H / 2); g.scale(1, H / W * .95); rg.addColorStop(0, `rgba(150,180,255,${(.07 + .05 * br + .08 * hv) * gk})`); rg.addColorStop(1, 'rgba(150,180,255,0)'); g.fillStyle = rg; g.fillRect(-W / 2, -W / 2, W, W); g.restore();
    // the letters' own faint light, so the word reads even where the stars are thin
    g.globalCompositeOperation = 'source-over'; g.save(); g.font = FONT; g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = 'rgba(140,175,255,.6)'; g.shadowBlur = 10; g.fillStyle = `rgba(226,236,255,${(.62 + .06 * br + .2 * hv) * gk * gk})`; g.fillText('Wisdom', W / 2, H / 2 + 2); g.restore(); g.globalCompositeOperation = 'lighter';
    for (const s of stars) { if (s.gone) continue; const tw = calm ? .85 : .62 + .38 * Math.sin(t * s.sp + s.ph), dx = calm ? 0 : Math.sin(t * .5 + s.wx) * .35, dy = calm ? 0 : Math.cos(t * .43 + s.wx) * .35, x = s.sx + (s.x + dx - s.sx) * gk, y = s.sy + (s.y + dy - s.sy) * gk, a = (s.loose ? .35 : 1) * tw * (.75 + .35 * hv) * (s.loose ? 1 : gk), r = s.s * (1 + .25 * hv);
      g.fillStyle = s.hue ? `rgba(255,226,190,${a})` : `rgba(214,228,255,${a})`; g.beginPath(); g.arc(x, y, r, 0, 6.283); g.fill(); if (r > .9) { g.fillStyle = `rgba(190,210,255,${a * .18})`; g.beginPath(); g.arc(x, y, r * 3.2, 0, 6.283); g.fill() } }
    g.globalCompositeOperation = 'source-over';
    if (flying) { const k = (now - flying.t) / 1700; fx.width !== innerWidth && (fx.width = innerWidth, fx.height = innerHeight); f.clearRect(0, 0, fx.width, fx.height); if (k >= 1) { flying = null; return } f.globalCompositeOperation = 'lighter';
      for (const p of flying.p) { const u = Math.min(1, Math.max(0, (k - p.d) / (1 - p.d * .6))); if (u <= 0) continue; const e = u * u * (3 - 2 * u), x = p.x + (flying.tx - p.x) * e + Math.sin(u * 3.14) * p.bx, y = p.y + (flying.ty - p.y) * e - Math.sin(u * 3.14) * p.by, a = Math.sin(u * 3.14) * .9; f.fillStyle = `rgba(220,232,255,${a})`; f.beginPath(); f.arc(x, y, p.s * (1 - u * .5), 0, 6.283); f.fill(); f.fillStyle = `rgba(170,200,255,${a * .15})`; f.beginPath(); f.arc(x, y, p.s * 4, 0, 6.283); f.fill() } f.globalCompositeOperation = 'source-over' } };
  requestAnimationFrame(draw);
  return {
    // the light leaves the button for the horse: (tx, ty) is where the horse stands on the screen
    send(tx, ty) { const b = c.getBoundingClientRect(); gather = 0; const P = []; for (const s of stars) { if (s.loose) continue; P.push({ x: b.left + s.x, y: b.top + s.y, s: s.s * 1.2, d: R() * .35, bx: (R() - .5) * 90, by: 30 + R() * 80 }); s.sx = s.x + (R() - .5) * 70; s.sy = s.y + (R() - .5) * 36 } if (calm) { gather = 1; return } flying = { t: performance.now(), p: P, tx, ty } }
  };
}
