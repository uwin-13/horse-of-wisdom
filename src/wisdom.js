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
    const L = txt.split(' / '); L.forEach(ln => { const d = L.length > 1 ? document.createElement('span') : q; if (d !== q) { d.className = 'ln'; q.append(d) } /* verse is set as real lines (each balanced on its own), never with slashes */ for (const w of ln.split(' ')) { const s = document.createElement('span'); s.className = 'w'; s.textContent = w; d.append(s, ' '); this.W.push({ el: s }) } });
    b.classList.toggle('long', this.W.length > 22);
    a.textContent = ''; by.split(' ').forEach((w, i) => { if (i) a.append(' '); if (w.includes('-')) { const n = document.createElement('span'); n.style.whiteSpace = 'nowrap'; n.textContent = w; a.append(n) } else a.append(w) }); /* never break a name at its hyphen */ b.style.transition = ''; b.classList.remove('on', 'calm'); void b.offsetWidth; b.classList.add('on'); this.t = 0; this.P = []; this.done = false;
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

// ---- the light: the button's moon itself lifts out, arcs to the horse with a trail of star dust, growing a little as it nears;
// the coat takes the glow (a rim-light pulse, through onRim), a warm edgeless glow spreads and fades, and the transformation begins
export class Mote {
  constructor(calm, onRim) {
    this.calm = calm; this.onRim = onRim || (() => { }); this.ph = ''; this.D = calm ? .6 : 1.25; this.el = $('#mote');
    if (this.el) { this.g = [...this.el.querySelectorAll('i')]; this.b = this.el.querySelector('b') } else this.g = [];
    const R = seeded(911); this.j = this.g.map(() => [(R() - .5) * 2, (R() - .5) * 2, R() * 6.283]) // each grain of dust has its own small offset and twinkle
  }
  fly(from, to) { this.p0 = from; this.to = to; this.t = 0; this.f = 0; this.ph = 'fly'; this.p1 = to(); this.el && this.el.classList.add('on'); this.arrived = new Promise(r => this.ok = r); this.render(); return this.arrived }
  release() { if (this.ph === 'fly' || this.ph === 'hold') { this.ph = 'fade'; this.f = 0 } }
  step(dt) { if (!this.ph) return; this.t += dt; if (this.ph === 'fade') this.f += dt; this.render() }
  pos(t) { const e = .5 - .5 * Math.cos(Math.PI * Math.min(1, Math.max(0, t / this.D))), a = this.p0, b = this.p1, sg = b.x > a.x ? -1 : 1, cx = (a.x + b.x) / 2 + sg * (b.y - a.y) * .42, cy = (a.y + b.y) / 2 - sg * (b.x - a.x) * .3 - 30; /* a slow, open sideways arc */ return { x: (1 - e) * (1 - e) * a.x + 2 * (1 - e) * e * cx + e * e * b.x, y: (1 - e) * (1 - e) * a.y + 2 * (1 - e) * e * cy + e * e * b.y } }
  render() {
    if (!this.el || !this.ph) return; this.p1 = this.to(); const t = this.t, g = this.g, set = (el, x, y, s, o) => { el.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0) scale(' + s.toFixed(3) + ')'; el.style.opacity = o.toFixed(3) };
    if (this.ph === 'fly' && t >= this.D) { this.ph = 'hold'; this.ok() }
    if (this.ph === 'hold' && t > this.D + 14) this.release();
    const h = t - this.D, fd = this.ph === 'fade' ? this.f : 0, P = this.p1;
    // the coat takes the light: a rim-light pulse over the back and mane, and a warm glow with no edge that spreads a little and fades
    const take = ss(-.1, .3, h) * (1 - ss(.55, 1.8, h)); this.onRim(take * (this.calm ? .9 : 1.6));
    if (this.b) set(this.b, P.x, P.y + 6, .75 + .5 * ss(0, 1.8, h), take * (this.calm ? .6 : .85));
    if (this.calm) { const o = this.ph === 'fade' ? 1 - ss(0, .9, fd) : ss(0, this.D, t); set(g[0], P.x, P.y, 1, o * .9); for (let i = 1; i < g.length; i++) set(g[i], 0, 0, 1, 0); if (this.ph === 'fade' && fd > 1.9) this.stop(); return }
    const fly = this.ph === 'fly', p = this.pos(t), grow = .8 + .45 * ss(.35, 1, t / this.D), pulse = fly ? 1 : 1 + .06 * Math.sin(h * 3.2), fo = 1 - ss(0, .8, fd);
    set(g[0], p.x, p.y, grow * pulse * (1 - .35 * ss(0, .8, fd)) /* it sinks into the coat */, fo * (.55 + .45 * ss(0, .3, t)));
    const n = g.length;
    for (let i = 1; i < n; i++) {
      const u = t - i * .05, q = this.pos(u), [jx, jy, tw] = this.j[i], k = i / n, sp = 3 + 9 * k, o = Math.pow(1 - k, 1.1) * .95 * ss(0, .15, u) * (.65 + .35 * Math.sin(tw + t * 7)) * (1 - ss(0, .5, h));
      set(g[i], q.x + jx * sp, q.y + jy * sp + 10 * k * k, (1.15 - .6 * k) * grow, o * fo)
    }
    if (this.ph === 'fade' && fd > 1.9) this.stop()
  }
  stop() { this.ph = ''; this.onRim(0); if (this.el) { this.el.classList.remove('on'); this.g.forEach(e => e.style.opacity = 0); if (this.b) this.b.style.opacity = 0 } }
}

// ---- the moon behind the words: a second, local dimming that follows the moon while it sits behind the quote
export function moonShade(S, U, TH, on, dt, k = 1) {
  const el = $('#qmoon'); if (!el) return; const st = moonShade, v = st.v || (st.v = new TH.Vector3()), c = S.cam; let want = 0;
  if (on) {
    v.copy(S.moonDir).multiplyScalar(500).add(c.position).project(c);
    if (v.z < 1 && Math.abs(v.x) < 1.3 && Math.abs(v.y) < 1.3) {
      const x = (v.x + 1) / 2 * S.w, y = (1 - v.y) / 2 * S.h, r = Math.tan(U.uMoonR.value) / Math.tan(c.fov * Math.PI / 360) * S.h / 2, b = $('#quote').getBoundingClientRect(), m = r * 3;
      want = x > b.left - m && x < b.right + m && y > b.top - m && y < b.bottom + m ? 1 : 0;
      const d = Math.max(90, r * 9); el.style.width = el.style.height = d.toFixed(0) + 'px'; el.style.margin = (-d / 2).toFixed(0) + 'px 0 0 ' + (-d / 2).toFixed(0) + 'px'; el.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0)'
    }
  }
  st.o = dt < 0 ? want : (st.o || 0) + (want - (st.o || 0)) * Math.min(1, dt * .9); if (!on && st.o < .01) st.o = 0; el.style.opacity = (st.o * k).toFixed(3)
}
