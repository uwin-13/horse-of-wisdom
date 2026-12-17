// Section E: the Wisdom button's light travelling to the horse, and quotes that gather out of points of starlight.
// Both run on game time (stepped from Director.update), so the dev hooks on window.E2 can sample any moment.
const $ = s => document.querySelector(s);
const ss = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x) };
const seeded = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const hash = t => { let h = 7; for (let i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) % 2147483000; return h + 1 };
let spr; const sprite = () => { if (spr) return spr; spr = document.createElement('canvas'); spr.width = spr.height = 32; const x = spr.getContext('2d'), g = x.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, 'rgba(255,255,252,1)'); g.addColorStop(.16, 'rgba(240,246,255,.85)'); g.addColorStop(.42, 'rgba(170,196,245,.22)'); g.addColorStop(1, 'rgba(140,170,235,0)'); x.fillStyle = g; x.fillRect(0, 0, 32, 32); return spr };

// ---- the quote: each word is first a handful of faint stars, scattered a little; they drift together, and the word itself comes up out of them
export class Gather {
  constructor(calm) { this.calm = calm; this.on = false; this.done = true; this.t = 0; this.P = []; this.W = []; this.end = 0 }
  show(txt, by, skip) {
    const b = $('#quote'), q = $('#qt'), a = $('#qa'), cv = $('#qs'); this.on = true; this.txt = txt; q.textContent = ''; this.W = [];
    for (const w of txt.split(' ')) { const s = document.createElement('span'); s.className = 'w'; s.textContent = w; q.append(s, ' '); this.W.push({ el: s }) }
    a.textContent = by; b.style.transition = ''; b.classList.remove('on', 'calm'); void b.offsetWidth; b.classList.add('on'); this.t = 0; this.P = []; this.done = false;
    if (this.calm) { b.classList.add('calm'); this.W.forEach(w => w.el.style.cssText = ''); a.style.cssText = ''; $('#qdim').style.opacity = ''; this.done = true; this.clear(); return } // reduced motion: one plain, slow fade (CSS)
    const n = this.W.length, g = Math.min(.17, 3.4 / n), R = seeded(hash(txt)), br = b.getBoundingClientRect(), M = 90, dpr = Math.min(2, devicePixelRatio || 1);
    cv.style.left = cv.style.top = -M + 'px'; cv.style.width = (br.width + 2 * M) + 'px'; cv.style.height = (br.height + 2 * M) + 'px'; cv.width = Math.ceil((br.width + 2 * M) * dpr); cv.height = Math.ceil((br.height + 2 * M) * dpr); this.dpr = dpr; this.ox = br.left - M; this.oy = br.top - M;
    const cs = getComputedStyle(q), fs = parseFloat(cs.fontSize), font = cs.fontStyle + ' ' + cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily, st = Math.max(3, fs / 9), oc = document.createElement('canvas'), x = oc.getContext('2d', { willReadFrequently: true });
    this.W.forEach((w, i) => {
      const r = w.el.getBoundingClientRect(); w.s = .35 + i * g + R() * .08; w.el.style.opacity = 0; w.el.style.filter = 'blur(3px)';
      const W = Math.ceil(r.width) + 6, Hh = Math.ceil(r.height) + 6; oc.width = W; oc.height = Hh; x.font = font; x.textBaseline = 'alphabetic'; x.fillStyle = '#fff'; const m = x.measureText(w.el.textContent); x.fillText(w.el.textContent, 3, 3 + (m.fontBoundingBoxAscent || fs * .9)); const d = x.getImageData(0, 0, W, Hh).data;
      const pts = []; for (let yy = st / 2; yy < Hh; yy += st) for (let xx = st / 2; xx < W; xx += st) { const jx = xx + (R() - .5) * st * .7, jy = yy + (R() - .5) * st * .7, k = ((jy | 0) * W + (jx | 0)) * 4 + 3; if (d[k] > 110) pts.push([jx, jy]) }
      while (pts.length > Math.max(6, w.el.textContent.length * 5)) pts.splice(R() * pts.length | 0, 1);
      const dx = (R() - .5) * 60, dy = (R() - .5) * 30 - 10;
      for (const [px, py] of pts) { const tx = r.left - this.ox + px - 3, ty = r.top - this.oy + py - 3, an = R() * 6.283, rr = 16 + R() * 40; this.P.push({ tx, ty, x0: tx + dx + Math.cos(an) * rr, y0: ty + dy + Math.sin(an) * rr * .7, bx: (R() - .5) * 26, by: (R() - .5) * 18, s: w.s + R() * .35, z: .7 + R() * .7, tw: R() * 6.283 }) }
    });
    this.end = this.W[n - 1].s + 2.3; a.style.opacity = 0; a.style.filter = 'blur(3px)';
    if (skip) this.at(99); else this.draw()
  }
  step(dt) { if (this.on && !this.done) { this.t += dt; this.draw() } }
  at(t) { if (!this.on) return; this.t = t; this.done = false; this.draw() }
  draw() {
    const t = this.t, a = $('#qa'), cv = $('#qs'), x = cv.getContext('2d');
    for (const w of this.W) { const u = t - w.s, o = ss(1.45, 2.5, u); w.el.style.opacity = o.toFixed(3); w.el.style.filter = o > .995 ? '' : 'blur(' + ((1 - o) * 3).toFixed(2) + 'px)' }
    $('#qdim').style.opacity = ss(0, 2.4, t).toFixed(3); /* the sky dims softly as the first stars gather */
    const ao = ss(this.end, this.end + 1.8, t); a.style.opacity = ao.toFixed(3); a.style.filter = ao > .995 ? '' : 'blur(' + ((1 - ao) * 3).toFixed(2) + 'px)';
    x.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); x.clearRect(0, 0, cv.width, cv.height);
    if (t > this.end + 2) { this.done = true; return }
    x.globalCompositeOperation = 'lighter'; const im = sprite();
    for (const p of this.P) {
      const u = t - p.s; if (u <= 0 || u > 2.7) continue; const k = ss(0, 1.95, u), al = ss(0, .55, u) * (1 - ss(1.55, 2.6, u)) * (.72 + .28 * Math.sin(p.tw + t * 2.6)); if (al < .01) continue;
      const bend = Math.sin(Math.PI * k), px = p.x0 + (p.tx - p.x0) * k + p.bx * bend, py = p.y0 + (p.ty - p.y0) * k + p.by * bend, r = (1.5 - .55 * k) * p.z * 2.6;
      x.globalAlpha = al * .8; x.drawImage(im, px - r, py - r, 2 * r, 2 * r)
    }
    x.globalAlpha = 1
  }
  clear() { const cv = $('#qs'); cv.getContext('2d').clearRect(0, 0, cv.width, cv.height) }
  hide() { if (!this.on) return; this.on = false; this.done = true; $('#quote').classList.remove('on') }
}

// ---- the light: a soft mote leaves the button's moon, arcs to the horse, rests on it a moment, and blooms away as the transformation begins
export class Mote {
  constructor(calm) { this.calm = calm; this.ph = ''; this.D = calm ? .6 : 1.15; this.el = $('#mote'); this.g = this.el ? [...this.el.children] : [] }
  fly(from, to) { this.p0 = from; this.to = to; this.t = 0; this.f = 0; this.ph = 'fly'; const c = this.p1 = to(); this.el && this.el.classList.add('on'); this.arrived = new Promise(r => this.ok = r); this.render(); return this.arrived }
  release() { if (this.ph === 'fly' || this.ph === 'hold') { this.ph = 'fade'; this.f = 0 } }
  step(dt) { if (!this.ph) return; this.t += dt; if (this.ph === 'fade') this.f += dt; this.render() }
  pos(t) { const e = .5 - .5 * Math.cos(Math.PI * Math.min(1, Math.max(0, t / this.D))), a = this.p0, b = this.p1, sg = b.x > a.x ? -1 : 1, cx = (a.x + b.x) / 2 + sg * (b.y - a.y) * .32, cy = (a.y + b.y) / 2 - sg * (b.x - a.x) * .32 - 12; /* a gentle sideways arc */ return { x: (1 - e) * (1 - e) * a.x + 2 * (1 - e) * e * cx + e * e * b.x, y: (1 - e) * (1 - e) * a.y + 2 * (1 - e) * e * cy + e * e * b.y } }
  render() {
    if (!this.el || !this.ph) return; this.p1 = this.to(); const t = this.t, g = this.g, set = (el, x, y, s, o) => { el.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0) scale(' + s.toFixed(3) + ')'; el.style.opacity = o.toFixed(3) };
    if (this.ph === 'fly' && t >= this.D) { this.ph = 'hold'; this.ok() }
    if (this.ph === 'hold' && t > this.D + 14) this.release();
    if (this.calm) { const o = this.ph === 'fade' ? 1 - ss(0, .9, this.f) : ss(0, this.D, t); set(g[0], this.p1.x, this.p1.y, 1, o * .9); for (let i = 1; i < g.length; i++) set(g[i], 0, 0, 1, 0); if (this.ph === 'fade' && this.f > .9) this.stop(); return }
    const fly = this.ph === 'fly', p = this.pos(t), held = t - this.D, pulse = 1 + .1 * Math.sin(held * 3.2), fo = this.ph === 'fade' ? 1 - ss(0, 1, this.f) : 1, bs = this.ph === 'fade' ? 1 + 1.6 * ss(0, 1, this.f) : 1;
    set(g[0], p.x, p.y, (fly ? .85 + .15 * ss(0, .3, t) : pulse) * bs, fo * (fly ? .5 + .5 * ss(0, .25, t) : .95));
    for (let i = 1; i < g.length; i++) { const q = this.pos(t - i * .05), o = (1 - i / g.length) * .55 * ss(0, .2, t - i * .05) * (fly ? 1 : 1 - ss(0, .45, held)); set(g[i], q.x, q.y, 1 - i / (g.length + 2), o * fo) }
    if (this.ph === 'fade' && this.f > 1) this.stop()
  }
  stop() { this.ph = ''; if (this.el) { this.el.classList.remove('on'); this.g.forEach(e => e.style.opacity = 0) } }
}
