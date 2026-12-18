// Section E: the Wisdom button's light travelling to the horse, and quotes that gather out of points of starlight.
// Both run on game time (stepped from Director.update), so the dev hooks on window.E2 can sample any moment.
const $ = s => document.querySelector(s);
const ss = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x) };
const seeded = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const hash = t => { let h = 7; for (let i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) % 2147483000; return h + 1 };
let spr; const sprite = () => { if (spr) return spr; spr = document.createElement('canvas'); spr.width = spr.height = 32; const x = spr.getContext('2d'), g = x.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, 'rgba(255,255,252,1)'); g.addColorStop(.16, 'rgba(240,246,255,.85)'); g.addColorStop(.42, 'rgba(170,196,245,.22)'); g.addColorStop(1, 'rgba(140,170,235,0)'); x.fillStyle = g; x.fillRect(0, 0, 32, 32); return spr };

// ---- the quote: every letter is first its own little cloud of faint stars; they drift together, brighten as they settle on the strokes,
// and the letter comes up under them as they fade (round 3: the text itself shows only once its stars are in place, so there is no grey half-text)
export class Gather {
  constructor(calm) { this.calm = calm; this.on = false; this.done = true; this.t = 0; this.P = []; this.W = []; this.end = 0 }
  show(txt, by, skip) {
    const b = $('#quote'), q = $('#qt'), a = $('#qa'), cv = $('#qs'); this.on = true; this.txt = txt; q.textContent = ''; this.W = []; q.style.fontSize = '';
    const L = txt.split(' / '); L.forEach(ln => { const d = L.length > 1 ? document.createElement('span') : q; if (d !== q) { d.className = 'ln'; q.append(d) } /* verse is set as real lines (each balanced on its own), never with slashes */ for (const w of ln.split(' ')) { const s = document.createElement('span'); s.className = 'w'; s.textContent = w; d.append(s, ' '); this.W.push({ el: s }) } });
    b.classList.toggle('long', this.W.length > 22);
    // the attribution keeps its parts whole: one line if it fits, else broken only between parts (before "trans." when there is one), never inside a name
    a.textContent = ''; const parts = by.split(/, (?=trans\.)/); parts.forEach((pt, i) => { if (i) a.append(', '); const n = document.createElement('span'); if (pt.length <= 40) n.style.whiteSpace = 'nowrap'; else pt.split(' ').forEach((w, k) => { if (k) n.append(' '); if (w.includes('-')) { const m = document.createElement('span'); m.style.whiteSpace = 'nowrap'; m.textContent = w; n.append(m) } else n.append(w) }); if (pt.length <= 40) n.textContent = pt; a.append(n) });
    b.style.transition = ''; b.style.opacity = ''; b.classList.remove('on', 'calm'); void b.offsetWidth; b.classList.add('on'); this.fit(q); this.t = 0; this.P = []; this.done = false;
    if (this.calm) { b.classList.add('calm'); this.W.forEach(w => w.el.style.cssText = ''); a.style.cssText = ''; this.clear(); this.draw(); if (skip) this.at(99); return } // reduced motion: one plain fade (game time, so it is gradual at any frame rate)
    const n = this.W.length, g = Math.min(.17, 3.4 / n), R = seeded(hash(txt)), br = b.getBoundingClientRect(), M = 90, dpr = Math.min(2, devicePixelRatio || 1);
    cv.style.left = cv.style.top = -M + 'px'; cv.style.width = (br.width + 2 * M) + 'px'; cv.style.height = (br.height + 2 * M) + 'px'; cv.width = Math.ceil((br.width + 2 * M) * dpr); cv.height = Math.ceil((br.height + 2 * M) * dpr); this.dpr = dpr; this.ox = br.left - M; this.oy = br.top - M;
    const cs = getComputedStyle(q), fs = parseFloat(cs.fontSize), font = cs.fontStyle + ' ' + cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily, st = Math.max(2, fs / 13), oc = document.createElement('canvas'), x = oc.getContext('2d', { willReadFrequently: true });
    this.W.forEach((w, i) => {
      const r = w.el.getBoundingClientRect(); w.s = .35 + i * g + R() * .08; w.el.style.opacity = 0; w.el.style.filter = 'blur(1.6px)';
      const W = Math.ceil(r.width) + 6, Hh = Math.ceil(r.height) + 6; oc.width = W; oc.height = Hh; x.font = font; x.textBaseline = 'alphabetic'; x.fillStyle = '#fff'; const m = x.measureText(w.el.textContent); x.fillText(w.el.textContent, 3, 3 + (m.fontBoundingBoxAscent || fs * .9)); const d = x.getImageData(0, 0, W, Hh).data;
      const pts = []; for (let yy = st / 2; yy < Hh; yy += st) for (let xx = st / 2; xx < W; xx += st) { const jx = xx + (R() - .5) * st * .6, jy = yy + (R() - .5) * st * .6, k = ((jy | 0) * W + (jx | 0)) * 4 + 3; if (d[k] > 120) pts.push([jx, jy]) }
      while (pts.length > Math.max(8, w.el.textContent.length * 22)) pts.splice(R() * pts.length | 0, 1);
      const cx = W / 2;
      for (const [px, py] of pts) { // each star starts in a loose cloud round its own letter (not a band), and comes in on a gentle curve
        const tx = r.left - this.ox + px - 3, ty = r.top - this.oy + py - 3, an = R() * 6.283, rr = 10 + Math.pow(R(), .7) * 46, lx = (px - cx) * .35;
        this.P.push({ tx, ty, x0: tx + lx + Math.cos(an) * rr, y0: ty + Math.sin(an) * rr * .9 - 4, bx: (R() - .5) * 16, by: (R() - .5) * 12, s: w.s + R() * .3, z: .7 + R() * .5, tw: R() * 6.283 })
      }
    });
    this.end = this.W[n - 1].s + 2.35; a.style.opacity = 0; a.style.filter = 'blur(1.6px)';
    if (skip) this.at(99); else this.draw()
  }
  // phones: a verse line that would wrap is set a little smaller (down to 20 px) so each line of the poem stays one line where it can
  fit(q) { const ln = [...q.querySelectorAll('.ln')]; if (!ln.length || innerWidth > 600) return; let f = parseFloat(getComputedStyle(q).fontSize); const wraps = () => ln.some(l => l.getBoundingClientRect().height > (parseFloat(getComputedStyle(q).lineHeight) || f * 1.25) * 1.5); while (f > 20.4 && wraps()) { f -= .5; q.style.fontSize = f + 'px' } }
  step(dt) { if (this.on && !this.done) { this.t += dt; this.draw() } }
  at(t) { if (!this.on) return; this.t = t; this.done = false; this.draw() }
  draw() {
    const t = this.t, a = $('#qa'), cv = $('#qs'), b = $('#quote');
    if (this.calm) { const o = ss(0, 1.2, t); b.style.opacity = o.toFixed(3); $('#qdim').style.opacity = ss(0, 1, t).toFixed(3); if (t > 1.2) this.done = true; return }
    const x = cv.getContext('2d');
    for (const w of this.W) { const u = t - w.s, o = ss(1.55, 2.25, u); w.el.style.opacity = o.toFixed(3); w.el.style.filter = o > .995 ? '' : 'blur(' + ((1 - o) * 1.6).toFixed(2) + 'px)' }
    $('#qdim').style.opacity = ss(0, 2.4, t).toFixed(3); /* the sky dims softly as the first stars gather */
    const ao = ss(this.end - .3, this.end + 1.5, t); a.style.opacity = ao.toFixed(3); a.style.filter = ao > .995 ? '' : 'blur(' + ((1 - ao) * 1.6).toFixed(2) + 'px)';
    x.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); x.clearRect(0, 0, cv.width, cv.height);
    if (t > this.end + 2) { this.done = true; return }
    x.globalCompositeOperation = 'lighter'; const im = sprite();
    for (const p of this.P) {
      const u = t - p.s; if (u <= 0 || u > 2.75) continue; const k = ss(0, 1.6, u), al = (.3 + .7 * ss(.5, 1.6, u)) * ss(0, .4, u) * (1 - ss(1.95, 2.7, u)) * (.8 + .2 * Math.sin(p.tw + t * 2.6)); if (al < .01) continue;
      const bend = Math.sin(Math.PI * k), px = p.x0 + (p.tx - p.x0) * k + p.bx * bend, py = p.y0 + (p.ty - p.y0) * k + p.by * bend, r = (2.7 - 1.05 * k) * p.z * 2.1; // they shrink to fine points as they settle on the strokes
      x.globalAlpha = Math.min(1, al * .85); x.drawImage(im, px - r, py - r, 2 * r, 2 * r)
    }
    x.globalAlpha = 1
  }
  clear() { const cv = $('#qs'); cv.getContext('2d').clearRect(0, 0, cv.width, cv.height) }
  hide() { if (!this.on) return; this.on = false; this.done = true; const b = $('#quote'); b.style.opacity = ''; b.classList.remove('on') }
}

// ---- the light: the button's moon lifts out (the button keeps only an ember, and fills again slowly after the transformation), arcs to the horse
// drawing a soft luminous path with star dust falling from it; on arrival it opens into a soft bloom over the coat, the coat's moonlit rim rises,
// and the transformation begins
export class Mote {
  constructor(calm, onRim) {
    this.calm = calm; this.onRim = onRim || (() => { }); this.ph = ''; this.D = calm ? .6 : 1.25; this.el = $('#mote');
    if (this.el) { this.g = [...this.el.querySelectorAll('i')]; this.b = this.el.querySelector('b') } else this.g = [];
    const R = seeded(911); this.j = this.g.map(() => [(R() - .5) * 2, (R() - .5) * 2, R() * 6.283]) // each grain of dust has its own small offset and twinkle
  }
  fly(from, to) { this.p0 = from; this.to = to; this.t = 0; this.f = 0; this.ph = 'fly'; this.p1 = to(); this.el && this.el.classList.add('on'); const w = $('#wisdom'); w && w.classList.add('gave'); this.arrived = new Promise(r => this.ok = r); this.render(); return this.arrived }
  release() { if (this.ph === 'fly' || this.ph === 'hold') { this.ph = 'fade'; this.f = 0 } }
  step(dt) { if (!this.ph) return; this.t += dt; if (this.ph === 'fade') this.f += dt; this.render() }
  pos(t) { const e = .5 - .5 * Math.cos(Math.PI * Math.min(1, Math.max(0, t / this.D))), a = this.p0, b = this.p1, sg = b.x > a.x ? -1 : 1, cx = (a.x + b.x) / 2 + sg * (b.y - a.y) * .42, cy = (a.y + b.y) / 2 - sg * (b.x - a.x) * .3 - 30; /* a slow, open sideways arc */ return { x: (1 - e) * (1 - e) * a.x + 2 * (1 - e) * e * cx + e * e * b.x, y: (1 - e) * (1 - e) * a.y + 2 * (1 - e) * e * cy + e * e * b.y } }
  // the path of light: a dense run of soft glows along the arc behind the head, thinning and fading with age; after arrival it flows on into the horse
  trail(t, grow, fo) {
    let c = this.cv; if (!c) { if (!this.el) return; c = this.cv = document.createElement('canvas'); this.el.prepend(c) }
    const dpr = Math.min(1.5, devicePixelRatio || 1), W = innerWidth, Hh = innerHeight; if (c.width !== Math.ceil(W * dpr) || c.height !== Math.ceil(Hh * dpr)) { c.width = Math.ceil(W * dpr); c.height = Math.ceil(Hh * dpr) }
    const x = c.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, W, Hh); const LEN = .95, u1 = Math.min(t, this.D), u0 = t - LEN; if (u1 <= u0 || fo < .01) { this.drawn = 0; return } this.drawn = 1;
    x.globalCompositeOperation = 'lighter'; const im = sprite(), N = 40;
    for (let i = 0; i <= N; i++) { const u = u0 + (u1 - u0) * i / N; if (u < 0) continue; const k = (t - u) / LEN, p = this.pos(u), r = (15 - 9 * k) * grow, al = Math.pow(1 - k, 1.5) * .4 * fo * ss(0, .12, u); if (al < .005) continue; x.globalAlpha = al; x.drawImage(im, p.x - r, p.y - r, 2 * r, 2 * r) }
    x.globalAlpha = 1
  }
  render() {
    if (!this.el || !this.ph) return; this.p1 = this.to(); const t = this.t, g = this.g, set = (el, x, y, s, o) => { el.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0) scale(' + s.toFixed(3) + ')'; el.style.opacity = o.toFixed(3) };
    if (this.ph === 'fly' && t >= this.D) { this.ph = 'hold'; this.ok() }
    if (this.ph === 'hold' && t > this.D + 14) this.release();
    const h = t - this.D, fd = this.ph === 'fade' ? this.f : 0, P = this.p1;
    // the coat takes the light: its moonlit rim (fresnel, round the whole outline) rises clearly and fades; a soft moon-coloured bloom spreads over the coat
    const take = ss(-.15, .35, h) * (1 - ss(.7, 2.1, h)); this.onRim(take * (this.calm ? 1.4 : 3));
    if (this.b) set(this.b, P.x, P.y + 10, .7 + .55 * ss(-.1, 1.6, h), take * (this.calm ? .55 : .8));
    if (this.calm) { const o = this.ph === 'fade' ? 1 - ss(0, .9, fd) : ss(0, this.D, t); set(g[0], P.x, P.y, 1.2, o * .6); for (let i = 1; i < g.length; i++) set(g[i], 0, 0, 1, 0); if (this.ph === 'fade' && fd > 2.2) this.stop(); return }
    const fly = this.ph === 'fly', p = this.pos(t), grow = .8 + .4 * ss(.35, 1, t / this.D), hb = ss(0, .7, h), fo = 1 - ss(0, 1, fd);
    // on arrival the head does not sit on the coat as a disc: it opens into a wide, faint bloom and sinks away
    set(g[0], p.x, p.y, grow * (1 + 1.1 * hb), fo * (.62 + .38 * ss(0, .25, t)) * (1 - .62 * hb));
    this.trail(t, grow, 1 - ss(0, .5, fd));
    const n = g.length;
    for (let i = 1; i < n; i++) { // star dust: falls a little behind and below the path, twinkling, over about a second
      const u = t - .12 - i * .06, q = this.pos(u), [jx, jy, tw] = this.j[i], k = i / n, sp = 5 + 14 * k, o = Math.pow(1 - k, .9) * .85 * ss(0, .15, u) * (.6 + .4 * Math.sin(tw + t * 6)) * (1 - ss(-.2, .7, h));
      set(g[i], q.x + jx * sp, q.y + jy * sp + 16 * k * k, (1 - .5 * k) * grow, o * fo)
    }
    if (this.ph === 'fade' && fd > 2.2) this.stop()
  }
  stop() { this.ph = ''; this.onRim(0); const w = $('#wisdom'); w && w.classList.remove('gave'); if (this.cv) this.cv.getContext('2d').clearRect(0, 0, this.cv.width, this.cv.height); if (this.el) { this.el.classList.remove('on'); this.g.forEach(e => e.style.opacity = 0); if (this.b) this.b.style.opacity = 0 } }
}

// ---- the moon behind the words: veiled in the sky itself (U.uMoonQ in the sky shader: disc to ~45%, halo to ~40%, no dark ring), only while it sits behind or near the quote
export function moonShade(S, U, TH, on, dt, k = 1) {
  const st = moonShade, v = st.v || (st.v = new TH.Vector3()), c = S.cam; let want = 0;
  if (on) {
    v.copy(S.moonDir).multiplyScalar(500).add(c.position).project(c);
    if (v.z < 1 && Math.abs(v.x) < 1.3 && Math.abs(v.y) < 1.3) {
      const x = (v.x + 1) / 2 * S.w, y = (1 - v.y) / 2 * S.h, r = Math.tan(U.uMoonR.value) / Math.tan(c.fov * Math.PI / 360) * S.h / 2, b = $('#quote').getBoundingClientRect(), m = Math.max(60, r * 4);
      want = x > b.left - m && x < b.right + m && y > b.top - m && y < b.bottom + m ? 1 : 0
    }
  }
  st.o = dt < 0 ? want : (st.o || 0) + (want - (st.o || 0)) * Math.min(1, dt * .9); if (!on && st.o < .01) st.o = 0; U.uMoonQ.value = st.o * k
}
