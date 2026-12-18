// Text made of starlight. Each word first shows as points of light that drift in and settle on the strokes of its own
// letters. The real letters then light up under them, so the text stays sharp and easy to read. A few points stay on the
// words and twinkle softly until the text goes. One canvas per piece of text; it costs nothing when no text is showing.
export const SERIF = '"Times New Roman", Tinos, Times, serif';
const R = Math.random;
// one soft star, drawn once and stamped many times (much cheaper than arcs)
let SPR = null;
const sprite = () => { if (SPR) return SPR; const n = 32, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'), r = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2);
  r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.12, 'rgba(236,242,255,.95)'); r.addColorStop(.3, 'rgba(190,210,255,.35)'); r.addColorStop(1, 'rgba(160,190,255,0)'); g.fillStyle = r; g.fillRect(0, 0, n, n); return SPR = c };
// points on the strokes of some text, in CSS pixels from the top left of its box. font: a canvas font string.
export function glyphPoints(text, font, w, h, base, step) {
  const s = 2, c = document.createElement('canvas'); c.width = Math.ceil(w * s) + 4; c.height = Math.ceil(h * s) + 4; const g = c.getContext('2d'); g.scale(s, s); g.font = font; g.fillStyle = '#fff'; g.textBaseline = 'alphabetic'; g.fillText(text, 0, base);
  const d = g.getImageData(0, 0, c.width, c.height).data, out = [], st = step * s; for (let y = 0; y < c.height; y += st) for (let x = 0; x < c.width; x += st) { const jx = x + R() * st * .8, jy = y + R() * st * .8, i = ((jy | 0) * c.width + (jx | 0)) * 4 + 3; if (d[i] > 140) out.push([jx / s, jy / s]) } return out;
}
// where the alphabetic baseline sits inside an inline-block element, and the font as canvas reads it
export function fontOf(el) { const cs = getComputedStyle(el), font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`, g = document.createElement('canvas').getContext('2d'); g.font = font; const m = g.measureText(el.textContent), asc = m.fontBoundingBoxAscent ?? parseFloat(cs.fontSize) * .89, desc = m.fontBoundingBoxDescent ?? parseFloat(cs.fontSize) * .22, lh = parseFloat(cs.lineHeight) || (asc + desc); return { font, base: (lh - asc - desc) / 2 + asc, size: parseFloat(cs.fontSize) } }

export function quoteStars(calm, o = {}) {
  const c = document.createElement('canvas'); c.className = 'stars'; if (o.id) c.id = o.id; c.setAttribute('aria-hidden', 'true'); document.body.append(c); const g = c.getContext('2d'), spr = sprite();
  let P = [], t0 = 0, run = false, end = 0, box = null; const budget = o.budget || 1500; addEventListener('resize', () => { if (run && !end) end = performance.now() - 500 }); /* the stars would no longer sit on the letters */
  const frame = now => { if (!run) return; requestAnimationFrame(frame); const dpr = Math.min(2, devicePixelRatio || 1); if (c.width !== Math.round(innerWidth * dpr) || c.height !== Math.round(innerHeight * dpr)) { c.width = Math.round(innerWidth * dpr); c.height = Math.round(innerHeight * dpr) } g.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (box) g.clearRect(box[0] - box[4], box[1] - box[4], box[2] - box[0] + box[4] * 2, box[3] - box[1] + box[4] * 2); else g.clearRect(0, 0, innerWidth, innerHeight);
    const t = (now - t0) / 1000, out = end ? Math.max(0, 1 - (now - end) / 900) : 1; let live = 0; g.globalCompositeOperation = 'lighter';
    for (const p of P) { const u = (t - p.d) / p.l; if (u < 0) { live++; continue } let a, x, y, s = p.s;
      if (u < 1) { const e = 1 - Math.pow(1 - u, 3), sw = (1 - e) * 5; x = p.x0 + (p.x1 - p.x0) * e + Math.sin(t * p.w + p.ph) * sw; y = p.y0 + (p.y1 - p.y0) * e + Math.cos(t * p.w * .8 + p.ph) * sw; a = Math.min(1, u * 2.5) * p.a; s *= 1 + (1 - e) * .6 }
      else { x = p.x1; y = p.y1; const v = u - 1; if (p.glint) { const tw = .5 + .5 * Math.sin(t * p.w * 1.1 + p.ph); a = p.a * (.5 * Math.exp(-v * 2.2) + .16 + .5 * tw * tw * tw); s *= 1.25 + .5 * tw } else { a = p.a * Math.max(0, 1 - v / .7); if (a <= 0) continue } }
      a *= out; if (a < .01) { if (!p.glint || end) continue } live++; const z = s * 7; g.globalAlpha = Math.min(1, a); g.drawImage(spr, x - z / 2, y - z / 2, z, z) }
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; if (!live || (end && out <= 0)) { run = false; g.clearRect(0, 0, innerWidth, innerHeight) } };
  return {
    // els: the word elements, already laid out; each carries its own animation delay (when its letters light up)
    gather(els) { if (calm) return; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); P = []; end = 0; t0 = performance.now(); box = [1e9, 1e9, -1e9, -1e9, 40]; const W = [];
      for (const el of els) { const r = el.getBoundingClientRect(); if (!r.width) continue; const f = fontOf(el), pts = glyphPoints(el.textContent, f.font, r.width + f.size * .3, r.height, f.base, Math.max(1.1, f.size / 21)); W.push({ el, r, pts, d: parseFloat(el.style.animationDelay) || 0, size: f.size }); box[0] = Math.min(box[0], r.left); box[1] = Math.min(box[1], r.top); box[2] = Math.max(box[2], r.right); box[3] = Math.max(box[3], r.bottom); box[4] = Math.max(box[4], f.size * 4.4 + 20) }
      const all = W.reduce((n, w) => n + w.pts.length, 0), keep = Math.min(1, budget / (all || 1));
      for (const w of W) for (const [px, py] of w.pts) { if (R() > keep) continue; const x1 = w.r.left + px, y1 = w.r.top + py, a = R() * 6.283, far = w.size * (1.2 + R() * 2.4), l = 1.0 + R() * .7; P.push({ x1, y1, x0: x1 + Math.cos(a) * far, y0: y1 + Math.sin(a) * far * .55 - w.size * .4, d: Math.max(0, w.d - l + .25 + (R() - .5) * .25), l, s: .55 + Math.pow(R(), 6) * 1.1, a: .5 + .5 * R(), w: .8 + R() * 1.6, ph: R() * 6.283, glint: R() < (o.glints ?? .07) }) }
      if (!run) { run = true; requestAnimationFrame(frame) } },
    // the text is going: the light goes with it
    stop() { if (!run) { P = []; return } end = performance.now() },
  };
}
