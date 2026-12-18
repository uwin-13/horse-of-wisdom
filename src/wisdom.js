// Section E: the Wisdom button's light travelling to the horse, and quotes that gather out of points of starlight.
// Both run on game time (stepped from Director.update), so the dev hooks on window.E2 can sample any moment.
const $ = s => document.querySelector(s);
const ss = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x) };
const seeded = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const hash = t => { let h = 7; for (let i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) % 2147483000; return h + 1 };
let spr; const sprite = () => { if (spr) return spr; spr = document.createElement('canvas'); spr.width = spr.height = 32; const x = spr.getContext('2d'), g = x.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, 'rgba(255,255,252,1)'); g.addColorStop(.16, 'rgba(240,246,255,.85)'); g.addColorStop(.42, 'rgba(170,196,245,.22)'); g.addColorStop(1, 'rgba(140,170,235,0)'); x.fillStyle = g; x.fillRect(0, 0, 32, 32); return spr };

// ---- the quote: every letter is first a few faint stars drifting in from a loose cloud; they converge on the letter and, as they arrive,
// the whole word comes up under them in a soft glow (blurred -> sharp) while they go out. Round 4: only a few stars per letter (they can never
// draw a dotted half-letter), and the word's fill is always whole: it fades in as one, never in parts
export class Gather {
  constructor(calm) { this.calm = calm; this.on = false; this.done = true; this.t = 0; this.P = []; this.W = []; this.end = 0 }
  show(txt, by, skip) {
    const b = $('#quote'), q = $('#qt'), a = $('#qa'), cv = $('#qs'); this.on = true; this.txt = txt; q.textContent = ''; this.W = []; q.style.fontSize = '';
    const L = txt.split(' / '); L.forEach(ln => { const d = L.length > 1 ? document.createElement('span') : q; if (d !== q) { d.className = 'ln'; q.append(d) } /* verse is set as real lines (each balanced on its own), never with slashes */ for (const w of ln.split(' ')) { const s = document.createElement('span'); s.className = 'w'; s.textContent = w; d.append(s, ' '); this.W.push({ el: s }) } });
    b.classList.toggle('long', this.W.length > 22);
    // the attribution keeps its parts whole: one line if it fits, else broken only between parts (before "trans." when there is one), never inside a name
    // round 4: the break, when one is needed, falls at the comma that best balances the two halves ("Lady Midnight (Zi Ye)," / "Tzŭ-yeh Songs, 2, trans. Waley"), so nothing is left orphaned
    a.textContent = ''; const sg = by.split(', '); let bi = 0, bd = 1e9; for (let i = 1; i < sg.length; i++) { const d = Math.abs(sg.slice(0, i).join(', ').length - sg.slice(i).join(', ').length); if (d < bd) { bd = d; bi = i } }
    const parts = bi ? [sg.slice(0, bi).join(', ') + ',', sg.slice(bi).join(', ')] : [by]; parts.forEach((pt, i) => { if (i) a.append(' '); const n = document.createElement('span'); if (pt.length <= 40) n.style.whiteSpace = 'nowrap'; else pt.split(' ').forEach((w, k) => { if (k) n.append(' '); if (w.includes('-')) { const m = document.createElement('span'); m.style.whiteSpace = 'nowrap'; m.textContent = w; n.append(m) } else n.append(w) }); if (pt.length <= 40) n.textContent = pt; a.append(n) });
    b.style.transition = ''; b.style.opacity = ''; b.classList.remove('on', 'calm'); void b.offsetWidth; b.classList.add('on'); this.fit(q); this.t = 0; this.P = []; this.done = false;
    if (this.calm) { b.classList.add('calm'); this.W.forEach(w => w.el.style.cssText = ''); a.style.cssText = ''; this.clear(); this.draw(); if (skip) this.at(99); return } // reduced motion: one plain fade (game time, so it is gradual at any frame rate)
    const n = this.W.length, g = Math.min(.17, 3.4 / n), R = seeded(hash(txt)), br = b.getBoundingClientRect(), M = 90, dpr = Math.min(2, devicePixelRatio || 1);
    cv.style.left = cv.style.top = -M + 'px'; cv.style.width = (br.width + 2 * M) + 'px'; cv.style.height = (br.height + 2 * M) + 'px'; cv.width = Math.ceil((br.width + 2 * M) * dpr); cv.height = Math.ceil((br.height + 2 * M) * dpr); this.dpr = dpr; this.ox = br.left - M; this.oy = br.top - M;
    const cs = getComputedStyle(q), fs = parseFloat(cs.fontSize), font = cs.fontStyle + ' ' + cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily, st = Math.max(2, fs / 13), oc = document.createElement('canvas'), x = oc.getContext('2d', { willReadFrequently: true });
    this.W.forEach((w, i) => {
      const r = w.el.getBoundingClientRect(); w.s = .35 + i * g + R() * .08; w.el.style.opacity = 0; w.el.style.filter = 'blur(1.6px)';
      const W = Math.ceil(r.width) + 6, Hh = Math.ceil(r.height) + 6; oc.width = W; oc.height = Hh; x.font = font; x.textBaseline = 'alphabetic'; x.fillStyle = '#fff'; const m = x.measureText(w.el.textContent); x.fillText(w.el.textContent, 3, 3 + (m.fontBoundingBoxAscent || fs * .9)); const d = x.getImageData(0, 0, W, Hh).data;
      const pts = []; for (let yy = st / 2; yy < Hh; yy += st) for (let xx = st / 2; xx < W; xx += st) { const jx = xx + (R() - .5) * st * .6, jy = yy + (R() - .5) * st * .6, k = ((jy | 0) * W + (jx | 0)) * 4 + 3; if (d[k] > 120) pts.push([jx, jy]) }
      while (pts.length > Math.max(6, w.el.textContent.length * 8)) pts.splice(R() * pts.length | 0, 1);
      const cx = W / 2;
      for (const [px, py] of pts) { // each star starts in a loose cloud round its own letter (not a band), and comes in on a gentle curve
        const tx = r.left - this.ox + px - 3, ty = r.top - this.oy + py - 3, an = R() * 6.283, rr = 18 + Math.pow(R(), .7) * 46, lx = (px - cx) * .5;
        this.P.push({ tx, ty, x0: tx + lx + Math.cos(an) * rr, y0: ty + Math.sin(an) * rr * .8, bx: (R() - .5) * 12, by: (R() - .5) * 10, s: w.s + R() * .25, z: .8 + R() * .5, tw: R() * 6.283 })
      }
    });
    this.end = this.W[n - 1].s + 2.05; a.style.opacity = 0; a.style.filter = 'blur(1.6px)';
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
    for (const w of this.W) { // round 5: the word comes up whole as its stars land on its strokes: blurred and glowing first, then sharp. Its dark shadow
      // follows the light (o^3), never leads it, so no dark ghost of a letter shows before the letter does
      const u = t - w.s, o = ss(1.2, 2.05, u), gl = o * (1 - ss(1.7, 2.7, u)), dk = o * o * o; w.el.style.opacity = o.toFixed(3); w.el.style.filter = o > .995 ? '' : 'blur(' + ((1 - o) * 2).toFixed(2) + 'px)';
      w.el.style.textShadow = o > .995 && gl < .01 ? '' : (gl > .01 ? '0 0 ' + (5 + 8 * (1 - o)).toFixed(1) + 'px rgba(255,250,236,' + (gl * .6).toFixed(3) + '),' : '') + '0 0 24px rgba(2,5,12,' + (.95 * dk).toFixed(3) + '),0 0 10px rgba(2,5,12,' + (.8 * dk).toFixed(3) + '),0 0 3px rgba(2,5,12,' + (.75 * dk).toFixed(3) + ')' }
    $('#qdim').style.opacity = ss(0, 2.4, t).toFixed(3); /* the sky dims softly as the first stars gather */
    const ao = ss(this.end - .3, this.end + 1.5, t); a.style.opacity = ao.toFixed(3); a.style.filter = ao > .995 ? '' : 'blur(' + ((1 - ao) * 1.6).toFixed(2) + 'px)';
    x.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); x.clearRect(0, 0, cv.width, cv.height);
    if (t > this.end + 2.4) { this.done = true; this.W.forEach(w => w.el.style.textShadow = ''); return }
    x.globalCompositeOperation = 'lighter'; const im = sprite();
    for (const p of this.P) { // round 5: each star drifts in on a gentle curve, lands on a stroke of its letter, flares softly as it lands, and goes out as the letter takes its light
      const u = t - p.s; if (u <= 0 || u > 2.4) continue; const k = ss(0, 1.35, u), land = ss(1.05, 1.35, u) * (1 - ss(1.35, 1.9, u)), al = ss(0, .35, u) * (.4 + .6 * ss(.5, 1.3, u)) * (1 - ss(1.6, 2.35, u)) * (.85 + .15 * Math.sin(p.tw + t * 2.6)) * (1 + .5 * land); if (al < .01) continue;
      const bend = Math.sin(Math.PI * k), px = p.x0 + (p.tx - p.x0) * k + p.bx * bend, py = p.y0 + (p.ty - p.y0) * k + p.by * bend, r = (2.7 - 1.1 * k + 1.1 * land) * p.z * 2.1;
      x.globalAlpha = Math.min(1, al * .9); x.drawImage(im, px - r, py - r, 2 * r, 2 * r)
    }
    x.globalAlpha = 1
  }
  clear() { const cv = $('#qs'); cv.getContext('2d').clearRect(0, 0, cv.width, cv.height) }
  hide() { if (!this.on) return; this.on = false; this.done = true; const b = $('#quote'); b.style.opacity = ''; b.classList.remove('on') }
}

// ---- the light (round 4): the button's moon lifts out as a soft orb (the button keeps only its dimmed moon), and rises in a slow curve
// that comes down onto the horse's back from above, so it never crosses a leg or the head; behind it a fading trail of many fine motes.
// On arrival the light washes over the coat from the withers, along the outline and the mane (uWash in the horse and hair shaders),
// the coat's moonlit rim glows after it, and then the transformation begins
export class Mote {
  constructor(calm, onRim, onWash) {
    this.calm = calm; this.onRim = onRim || (() => { }); this.onWash = onWash || (() => { }); this.ph = ''; this.D = calm ? .6 : 1.3; this.el = $('#mote');
    if (this.el) { this.g = [...this.el.querySelectorAll('i')]; this.b = this.el.querySelector('b') } else this.g = [];
    const R = seeded(911); this.M = []; for (let i = 0; i < 90; i++) this.M.push({ u: (i + R() * .8) / 90, a: R() * 6.283, d: .35 + R(), z: .5 + R(), tw: R() * 6.283, l: 1.3 + R() * 1.1, f: .3 + R() * .6 }) // round 5: they linger longer (1.3-2.4 s) // fine motes shed along the path
  }
  fly(from, to) { this.p0 = from; this.to = to; this.t = 0; this.f = 0; this.ph = 'fly'; this.p1 = to(); this.el && this.el.classList.add('on'); const w = $('#wisdom'); w && w.classList.add('gave'); this.arrived = new Promise(r => this.ok = r); this.render(); return this.arrived }
  release() { if (this.ph === 'fly' || this.ph === 'hold') { this.ph = 'fade'; this.f = 0 } }
  step(dt) { if (!this.ph) return; this.t += dt; if (this.ph === 'fade') this.f += dt; this.render() }
  // round 5: a low, gentle arc that heads for the horse from the start: it rises a little above the straight line (its top about the height of the tree line,
  // never up over the horizon islands) and settles onto the withers from slightly above. On phones (button below the horse) it bows out a little to the side
  pos(t) {
    const e = ss(0, 1, Math.min(1, Math.max(0, t / this.D))), a = this.p0, b = this.p1, W = innerWidth, Hh = innerHeight, wide = W > 600, sd = a.x >= b.x ? 1 : -1, dx = b.x - a.x, dy = b.y - a.y, lift = wide ? .1 * Hh + .08 * Math.abs(dx) : .06 * Hh;
    const c1x = a.x + dx * (wide ? .3 : .05) + (wide ? 0 : sd * .2 * W), c1y = a.y + dy * (wide ? .55 : .35) - lift, c2x = b.x - dx * (wide ? .3 : .05) + (wide ? 0 : sd * .16 * W), c2y = b.y - lift * (wide ? .85 : 1.1), u = 1 - e;
    return { x: u * u * u * a.x + 3 * u * u * e * c1x + 3 * u * e * e * c2x + e * e * e * b.x, y: u * u * u * a.y + 3 * u * u * e * c1y + 3 * u * e * e * c2y + e * e * e * b.y }
  }
  // the trail: a faint wide glow just behind the head, and many fine motes left along the curve that drift, twinkle and fade over about a second
  trail(t, grow, fo) {
    let c = this.cv; if (!c) { if (!this.el) return; c = this.cv = document.createElement('canvas'); this.el.prepend(c) }
    const dpr = Math.min(1.5, devicePixelRatio || 1), W = innerWidth, Hh = innerHeight; if (c.width !== Math.ceil(W * dpr) || c.height !== Math.ceil(Hh * dpr)) { c.width = Math.ceil(W * dpr); c.height = Math.ceil(Hh * dpr) }
    const x = c.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, W, Hh); if (fo < .01) { this.drawn = 0; return } this.drawn = 1;
    x.globalCompositeOperation = 'lighter'; const im = sprite(), LEN = .85, u1 = Math.min(t, this.D);
    for (let i = 0; i <= 18; i++) { const u = u1 - LEN * i / 18; if (u < 0) break; const k = (t - u) / LEN; if (k > 1) continue; const p = this.pos(u), r = (34 - 14 * k) * grow, al = Math.pow(1 - k, 1.6) * .11 * fo * ss(0, .1, u); if (al < .004) continue; x.globalAlpha = al; x.drawImage(im, p.x - r, p.y - r, 2 * r, 2 * r) }
    const s = Math.max(10, Math.min(W, Hh) * .04);
    for (const m of this.M) {
      const u = m.u * this.D, ag = t - u; if (ag < 0 || ag > m.l) continue; const p = this.pos(u), sp = s * m.d * (.25 + ss(0, m.l, ag) * 1.1), px = p.x + Math.cos(m.a) * sp, py = p.y + Math.sin(m.a) * sp * .8 + 6 * m.f * ag * ag;
      const al = ss(0, .08, ag) * Math.pow(1 - ag / m.l, 1.2) * (.65 + .35 * Math.sin(m.tw + t * 7)) * fo, r = (2.2 + 2.6 * m.z) * (1 - .3 * ag / m.l); if (al < .01) continue; x.globalAlpha = Math.min(1, al); x.drawImage(im, px - r, py - r, 2 * r, 2 * r)
    }
    x.globalAlpha = 1
  }
  render() {
    if (!this.el || !this.ph) return; this.p1 = this.to(); const t = this.t, g = this.g, set = (el, x, y, s, o) => { el.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0) scale(' + s.toFixed(3) + ')'; el.style.opacity = o.toFixed(3) };
    if (this.ph === 'fly' && t >= this.D) { this.ph = 'hold'; this.ok() }
    if (this.ph === 'hold' && t > this.D + 14) this.release();
    const h = t - this.D, fd = this.ph === 'fade' ? this.f : 0, P = this.p1;
    // the wash: from the withers over the whole coat in about a second (radius in metres of the horse's rest pose), then the moonlit rim glows after it
    this.onWash(.1 + 2.7 * ss(-.08, 1.05, h), ss(-.12, .12, h) * (1 - ss(1.0, 2.3, h)) * (this.calm ? .45 : 1)); // round 5: it lasts on into the first second of the transformation (which starts at h = .5), so there is no dead frame between them
    const take = ss(.1, .5, h) * (1 - ss(1.3, 2.8, h)); this.onRim(take * (this.calm ? 1 : 1.8));
    if (this.b) set(this.b, P.x, P.y + 10, .7 + .5 * ss(-.1, 1.6, h), ss(-.15, .3, h) * (1 - ss(.5, 1.8, h)) * (this.calm ? .4 : .6));
    for (let i = 1; i < g.length; i++) set(g[i], 0, 0, 1, 0); // the old DOM dust is replaced by the motes on the canvas
    if (this.calm) { const o = this.ph === 'fade' ? 1 - ss(0, .9, fd) : ss(0, this.D, t) * (1 - ss(.2, 1, h)); set(g[0], P.x, P.y, 1, o * .55); if (this.ph === 'fade' && fd > 2.2) this.stop(); return }
    const p = this.pos(t), grow = .85 + .3 * ss(.3, 1, t / this.D), hb = ss(-.05, .6, h), fo = 1 - ss(0, 1, fd);
    // the head is a soft orb; on arrival it opens out and sinks into the coat as the wash begins
    set(g[0], p.x, p.y, grow * (1 + .9 * hb), fo * (.7 + .3 * ss(0, .25, t)) * (1 - .9 * hb));
    this.trail(t, grow, 1 - ss(0, .6, fd));
    if (this.ph === 'fade' && fd > 2.5) this.stop()
  }
  stop() { this.ph = ''; this.onRim(0); this.onWash(0, 0); const w = $('#wisdom'); w && w.classList.remove('gave'); if (this.cv) this.cv.getContext('2d').clearRect(0, 0, this.cv.width, this.cv.height); if (this.el) { this.el.classList.remove('on'); this.g.forEach(e => e.style.opacity = 0); if (this.b) this.b.style.opacity = 0 } }
}

// ---- the moon behind the words (round 4): softened in the sky itself (U.uMoonQ: maria fade out, disc ~80%, halo ~70%), so it stays a luminous disc.
// Worked out every frame from where the moon is (a smooth falloff with its distance from the quote block), times the quote's own fade-in, so every view
// agrees: no easing of its own that could lag behind the camera
export function moonShade(S, U, TH, on, dt, k) {
  const st = moonShade, v = st.v || (st.v = new TH.Vector3()), c = S.cam; let want = 0;
  if (k != null) st.vis = k; else if (on) { const q = $('#qdim'); st.vis = q && q.style.opacity !== '' ? +q.style.opacity : 1 } else st.vis = dt < 0 ? 0 : Math.max(0, (st.vis || 0) - dt / 1.4);
  if (st.vis > 0) {
    v.copy(S.moonDir).multiplyScalar(500).add(c.position).project(c);
    if (v.z < 1) {
      const x = (v.x + 1) / 2 * S.w, y = (1 - v.y) / 2 * S.h, r = Math.tan(U.uMoonR.value) / Math.tan(c.fov * Math.PI / 360) * S.h / 2, m = Math.max(34, r * 2.2), kk = innerWidth + 'x' + innerHeight + (st.q || ''); if (st.rk !== kk) { st.rk = kk; st.rects = [...document.querySelectorAll('#qt .w, #qa span')].map(e => e.getBoundingClientRect()).filter(r => r.width) } const R = st.rects.length ? st.rects : [$('#quote').getBoundingClientRect()]; let d = 1e9;
      for (const b of R) { const dx = Math.max(b.left - x, 0, x - b.right), dy = Math.max(b.top - y, 0, y - b.bottom); d = Math.min(d, Math.hypot(dx, dy)) } want = 1 - ss(m * .45, m * 1.4, d) // round 5: measured from the words themselves (not the whole block), so a moon beside a short line keeps more of its light
    }
  }
  st.o = U.uMoonQ.value = want * st.vis
}
