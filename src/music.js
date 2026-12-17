// The music: a slow generated piece for felt piano and warm low strings, with long silences.
// A few short motifs come back changed (moved within the scale, turned upside down, slowed, cut short, put over other chords)
// over a slowly wandering chord plan. Every piano note is checked against every chord that is still sounding under it.
// Nothing here starts faster than 35 ms. It listens to three things: rest (thinner, lower), rim (wider, more air), swell (fuller).
export const mulberry = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 };
const mtof = m => 440 * Math.pow(2, (m - 69) / 12), PCS = [0, 2, 4, 5, 7, 9, 11], BAD = [1, 6, 11], md = (a, n) => (a % n + n) % n, NM = 'C C# D Eb E F F# G Ab A Bb B'.split(' ');
// chords in a major key: root scale degree, stacked scale steps, suffix. No maj7 and no dominant 7 (no tritone or major seventh inside a chord).
const CH = [[0, [0, 2, 4], ''], [0, [0, 2, 4, 8], 'add9'], [0, [0, 1, 4], 'sus2'], [1, [0, 2, 4, 6], 'm7'], [1, [0, 2, 4], 'm'], [2, [0, 2, 4, 6], 'm7'], [3, [0, 2, 4], ''], [3, [0, 2, 4, 8], 'add9'], [3, [0, 1, 4], 'sus2'], [4, [0, 3, 4], 'sus4'], [4, [0, 2, 4], ''], [4, [0, 2, 4, 8], 'add9'], [5, [0, 2, 4, 6], 'm7'], [5, [0, 2, 4], 'm']];
const NEXT = { 0: { 3: 3, 5: 3, 1: 2, 4: 2, 2: .5 }, 1: { 4: 3, 3: 1.5, 0: 1, 5: 1 }, 2: { 5: 3, 3: 2 }, 3: { 0: 3, 1: 2, 4: 2, 5: 1.5 }, 4: { 0: 3, 5: 2.5, 3: 1.5 }, 5: { 3: 3, 1: 2.5, 4: 1.5, 2: 1 } };
// motifs: [scale steps from the first note, length in beats]
const MOT = [[[0, 2], [1, 1], [2, 3]], [[0, 1], [-1, 1], [-3, 2], [-2, 4]], [[0, 2], [4, 2], [3, 1], [1, 4]], [[0, 1], [2, 1], [4, 1], [5, 2], [4, 4]], [[0, 3], [-2, 1], [-1, 2], [1, 4]], [[0, 2], [2, 1], [1, 1], [-1, 2], [0, 4]]];
const KEYS = [2, 7, 9], TAIL = 2.1, LOOK = 1.6, HOR = 26;
export class Music {
  constructor(x, out, rev, seed, log) {
    this.x = x; this.r = mulberry(seed >>> 0); this.log = log; const g = v => { const n = x.createGain(); n.gain.value = v; return n };
    this.bus = g(1); this.bus.connect(out); this.send = g(.5); this.bus.connect(this.send).connect(rev);
    this.sb = g(.9); this.slp = x.createBiquadFilter(); this.slp.type = 'lowpass'; this.slp.frequency.value = 900; this.slp.Q.value = .4; this.sb.connect(this.slp).connect(this.bus);
    this.pb = g(1); this.pb.connect(this.bus);
    this.lfo = x.createOscillator(); this.lfo.frequency.value = 4.3; this.vib = g(3); this.lfo.connect(this.vib); this.lfo.start();
    this.key = 2; this.root = 0; this.chords = []; this.ev = []; this.planT = x.currentTime + 2.5; this.prevV = [55, 59, 64]; this.lastMel = 67; this.st = { rest: 0, rim: 0, swell: 0 }; this.sw = 0; this.stm = {}; this.pn = []; this.ph = 0; this.lastT = x.currentTime; this.sparkT = 0; this.nStat = 0;
  }
  rn(a = 0, b = 1) { return a + (b - a) * this.r() }
  pick(o) { let s = 0; for (const k in o) s += o[k]; let v = this.r() * s; for (const k in o) if ((v -= o[k]) <= 0) return +k; return +Object.keys(o)[0] }
  midi(d, k = this.key) { return 60 + k + 12 * Math.floor(d / 7) + PCS[md(d, 7)] }
  mk(cs, ce, root, ci) { const [, offs, suf] = CH[ci], k = this.key, pcs = offs.map(o => md(k + PCS[md(root + o, 7)], 12)); return { cs, ce, root, pcs, key: k, name: NM[pcs[0]] + suf, bass: 36 + md(pcs[0] - 36, 12), done: 0 } }
  // every chord still sounding (strings included, until their release has fallen 20 dB) over [t0, t1)
  under(t0, t1) { return this.chords.filter(c => c.cs < t1 && c.ce + TAIL > t0) }
  fits(pc, t0, t1) { for (const c of this.under(t0, t1)) for (const q of c.pcs) if (BAD.includes(md(pc - q, 12))) return false; return true }
  // the next chord start after time t (piano is damped there, like a pedal change)
  damp(t) { let n = 1e9; for (const c of this.chords) if (c.cs > t + .01 && c.cs < n) n = c.cs; return n }
  plan() {
    const R = () => this.r(), t0 = this.planT, rest = this.st.rest; this.ph++;
    if (this.ph > 1 && this.gapNext && R() < .4) { const ks = KEYS.filter(k => k !== this.key); this.key = this.key !== 2 && R() < .6 ? 2 : ks[R() * ks.length | 0] }
    const n = 2 + (R() * 5 | 0), beat = this.rn(.95, 1.4), theme = R() * MOT.length | 0, cs = []; let t = t0;
    let root = this.gapNext || this.ph === 1 ? [0, 5, 3, 0][R() * 4 | 0] : this.pick(NEXT[this.root]);
    for (let i = 0; i < n; i++) { if (i) root = i === n - 1 ? (R() < .55 ? 0 : this.pick(NEXT[root])) : this.pick(NEXT[root]); const opts = CH.map((c, j) => c[0] === root ? j : -1).filter(j => j >= 0); const d = this.rn(7.5, 15.5) * (i === n - 1 ? 1.3 : 1); const c = this.mk(t, t + d, root, opts[R() * opts.length | 0]); c.first = !i; cs.push(c); this.chords.push(c); t += d }
    this.root = root; const gap = R() < (.55 + .3 * rest) ? this.rn(8, 24) : 0; this.gapNext = gap > 0; this.planT = t + gap;
    for (const c of cs) this.melody(c, beat, theme);
    this.ev.sort((a, b) => a.t - b.t);
  }
  // one chord's worth of melody: 0-2 motif statements, an echo sometimes, and hidden arpeggios that only sound in a swell
  melody(c, b, theme) {
    const R = () => this.r(), dmp = this.damp(c.cs), end = Math.min(c.ce, dmp) - 1.2;
    if (R() < .3) { const tb = c.cs + this.rn(.2, 1.5) * b, m = 48 + md(c.pcs[0] - 48, 12); if (this.fits(md(m, 12), tb, dmp)) this.ev.push({ t: tb, m, v: .3, voice: 'pnoB', opt: 1, c }) }
    const ns = R() < .22 ? 0 : R() < .62 ? 1 : 2; let t = c.cs + b * [1, 1.5, 2, 3, 4][R() * 5 | 0];
    for (let s = 0; s < ns && t < end - 2 * b; s++) {
      let mo = MOT[R() < .6 ? theme : R() * MOT.length | 0].map(a => a.slice()); const id = ++this.nStat;
      if (R() < .4) mo = mo.map(([i, d]) => [-i, d]); // inversion
      if (R() < .12) { const ab = mo.map(a => a[0]).reverse(), ds = mo.map(a => a[1]).reverse(); mo = ab.map((a, i) => [a - ab[0], ds[i]]) } // retrograde
      if (R() < .35) { const f = R() < .5 ? 1.5 : 2; mo = mo.map(([i, d]) => [i, d * f]) } // augmentation
      if (R() < .3 && mo.length > 3) mo = R() < .6 ? mo.slice(0, 2 + (R() * 2 | 0)) : mo.slice(-3).map(([i, d], j, a) => [i - a[0][0], d]); // fragment
      if (R() < .2 && mo.length > 2) { const j = 1 + (R() * (mo.length - 2) | 0); mo[j][0] += R() < .5 ? 1 : -1 } // a small change inside
      const [lo, hi] = [62, 79]; let best = null; for (let d = -10; d < 30; d++) { const m = this.midi(d, c.key); if (m < lo || m > hi || !c.pcs.includes(md(m, 12))) continue; const sc = Math.abs(m - this.lastMel) + R() * 4; if (!best || sc < best[0]) best = [sc, d] }
      if (!best) continue; const d0 = best[1], vb = this.rn(.38, .55); let tt = t, prev = null;
      mo.forEach(([iv, du], j) => {
        if (tt > end) return; const t1 = Math.min(dmp, tt + 9); let deg = null;
        for (const dd of [0, 1, -1, 2, -2]) { const m = this.midi(d0 + iv + dd, c.key); if (this.fits(md(m, 12), tt, t1) && (!prev || !BAD.includes(md(m - prev, 12)) || dd)) { deg = d0 + iv + dd; break } }
        if (deg === null) { tt += du * b; return } const m = this.midi(deg, c.key), last = j === mo.length - 1;
        this.ev.push({ t: tt + this.rn(-.06, .06) * b, m, v: vb * (1 - .12 * j / mo.length) * (last ? .9 : 1) + this.rn(-.04, .04), voice: 'pno', s: id, c, head: j < 3 }); prev = m; this.lastMel = m; tt += du * b
      });
      if (R() < .35 && tt + 2 * b < end) { // echo: the last notes again, an octave lower and softer
        const tail = this.ev.filter(e => e.s === id).slice(-2); let te = tt + b * this.rn(.5, 1.5); for (const e of tail) { if (te > end) break; const m = e.m - 12; if (this.fits(md(m, 12), te, dmp)) this.ev.push({ t: te, m, v: e.v * .7, voice: 'pno', s: id + .5, c, opt: 1 }); te += b * this.rn(1, 2) }
      }
      t = tt + b * this.rn(1.5, 4.5);
    }
    // swell arpeggio (only heard while a transformation swells the music)
    const tones = []; for (let m = 57; m <= 86; m++) if (c.pcs.includes(md(m, 12))) tones.push(m); let i = R() * 3 | 0, dir = 1;
    for (let ta = c.cs + b * .75; ta < end; ta += b * (R() < .7 ? .5 : 1)) { i += dir; if (i >= tones.length - 1 || i <= 0) dir = -dir; i = Math.max(0, Math.min(tones.length - 1, i)); if (this.fits(md(tones[i], 12), ta, dmp)) this.ev.push({ t: ta, m: tones[i], v: .2, voice: 'arp', sw: 1, c }) }
  }
  // strings for a chord, voiced for the state at the moment it begins
  strings(c, t0) {
    const { rest, rim, swell } = this.st, R = () => this.r(), N = rest > .5 ? 2 : swell > .35 ? 4 : 3, lo = rest > .5 ? 48 : 50, hi = rest > .5 ? 62 : rim > .4 ? 74 : 69, t1 = c.ce;
    const cand = []; for (let m = lo; m <= hi; m++) if (c.pcs.includes(md(m, 12))) cand.push(m); const V = [], used = new Set();
    for (let i = 0; i < N; i++) { const tg = this.prevV[i] ?? lo + (i + .5) * (hi - lo) / N + (rim > .4 ? i * 3 : 0); let bm = null; for (const m of cand) { if (used.has(md(m, 12)) && used.size < c.pcs.length) continue; if (V.some(v => Math.abs(v - m) < 3)) continue; if (bm === null || Math.abs(m - tg) < Math.abs(bm - tg)) bm = m } if (bm !== null) { V.push(bm); used.add(md(bm, 12)) } }
    V.sort((a, b) => a - b); this.prevV = V.slice(); const spr = .35 + .35 * rim, k = (1 - .2 * rest) * (c.first ? .8 : 1);
    this.str(c.bass, t0, t1, this.rn(3, 5), .060 * k, 0, 'bass', c);
    V.forEach((m, i) => this.str(m, t0 + R() * .8, t1, this.rn(3, 6), .028 * k * (m > 64 ? .8 : 1), (V.length > 1 ? i / (V.length - 1) * 2 - 1 : 0) * spr, 'str', c));
    if (swell > .35 || c.want) this.swl(c, t0);
    if (rim > .4) { const top = V[V.length - 1] || 64; let m = top + 12; while (m < 76) m += 12; this.str(m, t0 + 1.5, t1, 5.5, .009, .5, 'air', c) }
  }
  swl(c, t0) { if (c.sw) return; c.sw = 1; const b = c.bass + 12, f = b + 7; this.str(b, t0, c.ce, 2.6, .03, -.3, 'swl', c); if (c.pcs.includes(md(f, 12))) this.str(f, t0 + .4, c.ce, 3, .022, .3, 'swl', c); const hi = [74, 75, 76, 77, 78, 79, 80, 81].find(m => c.pcs.includes(md(m, 12)) && md(m, 12) !== c.pcs[0]); if (hi) this.str(hi, t0 + .9, c.ce, 3.5, .012, .45, 'swl', c) }
  str(m, t0, t1, atk, g, pan, voice, c) {
    const x = this.x, f = mtof(m), e = x.createGain(), lp = x.createBiquadFilter(), P = x.createStereoPanner(); atk = Math.min(atk, (t1 - t0) * .7); lp.type = 'lowpass'; lp.frequency.value = Math.min(f * (voice === 'bass' ? 3 : 2.3) + 220, 1700); lp.Q.value = .5; P.pan.value = pan;
    const os = voice === 'air' ? [['sine', 0, .7], ['sine', 7, .5]] : voice === 'bass' ? [['sine', 0, 1], ['triangle', 3, .35]] : [['sawtooth', -6, .45], ['sawtooth', 5, .45], ['sine', 0, .5]];
    e.gain.setValueAtTime(0, t0); e.gain.linearRampToValueAtTime(g * .3, t0 + atk * .45); e.gain.linearRampToValueAtTime(g, t0 + atk); e.gain.linearRampToValueAtTime(g * .85, t1); e.gain.setTargetAtTime(0, t1, .9);
    for (const [ty, dt, a] of os) { const o = x.createOscillator(), og = x.createGain(); o.type = ty; o.frequency.value = f; o.detune.value = dt + this.rn(-1.5, 1.5); this.vib.connect(o.detune); og.gain.value = a; o.connect(og).connect(lp); o.start(t0); o.stop(t1 + 6) }
    lp.connect(e).connect(P).connect(this.sb); this.log && this.log.push({ t: +t0.toFixed(3), midi: m, voice, chord: c.name, off: +(t1 + TAIL).toFixed(3), atk: +atk.toFixed(3) });
  }
  // a felt piano: a few slightly stretched partials, a soft hammer (35-80 ms), a darkening felt filter, a long decay
  pno(m, t0, v, voice, c, dmp) {
    const x = this.x, f = mtof(m), atk = .036 + .035 * (1 - v) + this.rn(0, .01), T = 2.6 + 3.2 * Math.max(0, Math.min(1, (84 - m) / 36)), e = x.createGain(), lp = x.createBiquadFilter(), P = x.createStereoPanner();
    lp.type = 'lowpass'; const fc = 700 + 2600 * v; lp.frequency.setValueAtTime(fc, t0); lp.frequency.setTargetAtTime(fc * .45, t0 + atk, 1.4); lp.Q.value = .3; P.pan.value = Math.max(-.6, Math.min(.6, (m - 66) / 28));
    e.gain.value = 1; const end = Math.min(t0 + atk + T * 3.2, dmp + .4), os = [];
    for (let k = 1; k <= 6; k++) { const fk = f * k * Math.sqrt(1 + .0004 * k * k); if (fk > 7000) break; const a = v * .055 * Math.pow(k, -1.7) * (k === 1 ? 1 : k === 2 ? .9 : .7), tau = T / (1 + .45 * (k - 1)); for (const [dt, w] of k === 1 ? [[0, 1], [1.8, .45]] : [[0, 1]]) { const o = x.createOscillator(), og = x.createGain(); o.frequency.value = fk; o.detune.value = dt; og.gain.setValueAtTime(0, t0); og.gain.linearRampToValueAtTime(a * w, t0 + atk); og.gain.setTargetAtTime(0, t0 + atk, tau); o.connect(og).connect(lp); o.start(t0); o.stop(end); os.push(og) } }
    if (dmp < t0 + atk + T * 3) e.gain.setTargetAtTime(0, Math.max(t0 + atk, dmp - .6), .12);
    for (const q of this.pn) if (q.t0 < t0 && q.end > t0 && BAD.includes(md(q.m - m, 12)) && q.log0 > t0) { q.e.gain.setTargetAtTime(0, Math.max(q.t0 + q.atk, t0 - .3), .07); q.log0 = t0; if (q.log) q.log.off = +t0.toFixed(3) } // lift the finger off a note that would rub
    lp.connect(e).connect(P).connect(this.pb); const n = { e, t0, atk, end, m }; this.pn.push(n); this.pn = this.pn.filter(q => q.end > x.currentTime);
    const off = Math.min(t0 + atk + 2.3 * T, dmp); this.log && this.log.push({ t: +t0.toFixed(3), midi: m, voice, chord: c ? c.name : '-', off: +off.toFixed(3), atk: +atk.toFixed(3), vel: +v.toFixed(3) }); n.log = this.log && this.log[this.log.length - 1]; n.log0 = off;
  }
  now(t) { return this.chords.find(c => c.cs <= t && c.ce > t) }
  // a chord tone near m that fits everything sounding from t until the next chord
  snap(m, t) { const c = this.now(t + .1), pcs = c ? c.pcs : [this.key, md(this.key + 4, 12), md(this.key + 7, 12)], dm = this.damp(t); let best = null; for (let d = -6; d <= 6; d++) { const q = m + d, pc = md(q, 12); if (pcs.includes(pc) && this.fits(pc, t, dm) && (best === null || Math.abs(d) < Math.abs(best - m))) best = q } return [best, c, dm] }
  bell(m, g, at, voice = 'bell') { const t = Math.max(at ?? this.x.currentTime, this.x.currentTime) + .02; const [q, c, dm] = this.snap(m, t); if (q === null) return; this.pno(q, t, Math.max(.16, Math.min(.42, g * 16)), voice, c, dm) }
  spark(m, g) { const t = this.x.currentTime; if (t - this.sparkT < 1) return; this.sparkT = t; this.bell(m, g, t, 'spark') }
  // the soft rolled chord at the end of a transformation, or when the sky turns
  chord() { const t = this.x.currentTime + .05, c = this.now(t + .2), pcs = c ? c.pcs : [this.key, md(this.key + 4, 12), md(this.key + 7, 12)], dm = this.damp(t), ms = []; for (let m = 50; m <= 81 && ms.length < 5; m++) if (pcs.includes(md(m, 12)) && (!ms.length || m - ms[ms.length - 1] > 3) && this.fits(md(m, 12), t, dm)) ms.push(m); ms.forEach((m, i) => { if (t + i * .22 < dm - 1) this.pno(m, t + i * .22, .34 - i * .03, 'chord', c, dm) }) }
  // a transformation begins (v > 0) or ends (v = 0): fuller strings now, more notes; if the music is resting in a silence, end it
  lift(v) {
    const t = this.x.currentTime; this.sw = v; if (v <= .3) return; const c = this.now(t + .3);
    if (c) { if (c.done) this.swl(c, t + .1); else c.want = 1; return }
    // in a silence: drop what was planned after now and start a chord in a moment
    const t0 = t + .6; this.chords = this.chords.filter(q => q.cs < t0); this.ev = this.ev.filter(e => e.t < t0 && e.c.cs < t0); this.planT = t0; this.gapNext = 1;
    for (const n of this.pn) if (n.end > t0) { n.e.gain.cancelScheduledValues(t0 - .6); n.e.gain.setValueAtTime(n.e.gain.value, t0 - .6); n.e.gain.setTargetAtTime(0, t0 - .6, .12); if (n.log && n.log.off > t0) n.log.off = +t0.toFixed(3) }
  }
  update(st) {
    const x = this.x, t = x.currentTime, dt = Math.max(0, Math.min(1, t - this.lastT)); this.lastT = t; const S = this.st, k = Math.min(1, dt / 2.2), f = this.force || {};
    S.rest += ((f.rest ?? st.rest ?? 0) - S.rest) * k; S.rim += ((f.rim ?? st.rim ?? 0) - S.rim) * k; S.swell += ((f.swell ?? Math.max(this.sw, st.swell || 0)) - S.swell) * Math.min(1, dt / 1.2);
    while (this.planT < t + HOR) this.plan();
    for (const c of this.chords) if (!c.done && c.cs < t + LOOK) { c.done = 1; this.strings(c, Math.max(c.cs, t + .05)) }
    while (this.ev.length && this.ev[0].t < t + LOOK) {
      const e = this.ev.shift(); if (e.t < t) continue; const { rest, rim, swell } = S;
      if (e.sw && swell < .35) continue; if (e.opt && rest > .5 && this.r() < .8) continue; if (e.voice === 'pno' && rest > .5 && !e.head) continue;
      if (e.voice === 'pno' && !(e.s in this.stm)) { this.stm[e.s] = rest > .5 && this.r() < .45 ? null : rest > .5 && e.m > 66 ? -12 : rim > .5 && e.m < 70 && this.r() < .5 ? 12 : 0 } const sh = e.voice === 'pno' ? this.stm[e.s] : 0; if (sh === null) continue;
      this.pno(e.m + sh, e.t, Math.max(.12, e.v * (1 - .3 * rest) * (1 + .15 * swell) + (e.sw ? .15 * swell : 0)), e.voice, e.c, this.damp(e.t));
    }
    this.chords = this.chords.filter(c => c.ce + 30 > t); const p = (a, v, k = .8) => a.setTargetAtTime(v, t, k);
    p(this.sb.gain, .9 * (1 - .35 * S.rest) * (1 + .6 * S.swell)); p(this.slp.frequency, 820 + 450 * S.rim + 1000 * S.swell - 260 * S.rest); p(this.send.gain, .45 + .35 * S.rim + .15 * S.swell); p(this.pb.gain, (1 - .2 * S.rest) * (1 + .1 * S.swell));
  }
  info() { const t = this.x.currentTime, c = this.now(t); return { t: +t.toFixed(2), key: NM[this.key], chord: c ? c.name : 'silence', rest: +this.st.rest.toFixed(2), rim: +this.st.rim.toFixed(2), swell: +this.st.swell.toFixed(2), pending: this.ev.length, chords: this.chords.length } }
}
