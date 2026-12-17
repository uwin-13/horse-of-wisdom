// The words of a quote gather out of points of starlight: each word is first a few drifting stars that close in on it,
// and the word appears as they arrive. Drawn on a canvas under the text; costs nothing when no quote is coming in.
const R = Math.random;
export function quoteStars(calm) {
  const c = document.createElement('canvas'); c.id = 'qfx'; c.setAttribute('aria-hidden', 'true'); document.body.append(c); const g = c.getContext('2d'); let P = [], t0 = 0, run = false;
  const frame = now => { if (!run) return; requestAnimationFrame(frame); const dpr = Math.min(2, devicePixelRatio || 1); if (c.width !== innerWidth * dpr) { c.width = innerWidth * dpr; c.height = innerHeight * dpr } g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, innerWidth, innerHeight); const t = (now - t0) / 1000; let live = 0; g.globalCompositeOperation = 'lighter';
    for (const p of P) { const u = (t - p.d) / p.l; if (u < 0) { live++; continue } if (u > 1.6) continue; live++; const k = Math.min(1, u), e = 1 - Math.pow(1 - k, 3), x = p.x0 + (p.x1 - p.x0) * e + Math.sin(t * p.w + p.ph) * 3 * (1 - e), y = p.y0 + (p.y1 - p.y0) * e + Math.cos(t * p.w + p.ph) * 3 * (1 - e), a = Math.min(1, u * 3) * (u < 1 ? 1 : 1 - (u - 1) / .6) * p.a;
      g.fillStyle = `rgba(214,228,255,${a})`; g.beginPath(); g.arc(x, y, p.s, 0, 6.283); g.fill(); g.fillStyle = `rgba(170,200,255,${a * .16})`; g.beginPath(); g.arc(x, y, p.s * 3.5, 0, 6.283); g.fill() }
    if (!live) { run = false; g.clearRect(0, 0, innerWidth, innerHeight) } };
  return {
    // spans: the word elements, already laid out; each carries its own animation delay
    gather(spans) { if (calm) return; P = []; t0 = performance.now(); for (const s of spans) { const r = s.getBoundingClientRect(), d = parseFloat(s.style.animationDelay) || 0, n = Math.max(4, r.width / 6 | 0); for (let i = 0; i < n; i++) { const a = R() * 6.283, far = 30 + R() * 70; const x1 = r.left + R() * r.width, y1 = r.top + r.height * (.3 + .45 * R()); P.push({ x1, y1, x0: x1 + Math.cos(a) * far, y0: y1 + Math.sin(a) * far * .6, d: Math.max(0, d - .9) + R() * .3, l: .9 + R() * .5, s: .5 + Math.pow(R(), 4) * 1.3, a: .55 + .45 * R(), w: 1 + R() * 2, ph: R() * 6 }) } } if (!run) { run = true; requestAnimationFrame(frame) } },
    stop() { P = []; },
  };
}
