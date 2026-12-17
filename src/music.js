// The music: a slow piece composed as it plays. A few short phrases return in changed forms over a walk of open chords.
// Four movements take turns every few minutes (felt piano, harp and cello, singing bowls, starlight), each with its own
// voices; the sky's mood picks the key, the hour of the night leans the choice of movement, and what the horse is doing
// thins it out or opens it up. Every note is fitted to the chord sounding at that moment.
const R = Math.random, mtof = m => 440 * Math.pow(2, (m - 69) / 12), pick = a => a[R() * a.length | 0];
const MODES = { ionian: [0, 2, 4, 5, 7, 9, 11], lydian: [0, 2, 4, 6, 7, 9, 11], dorian: [0, 2, 3, 5, 7, 9, 10], aeolian: [0, 2, 3, 5, 7, 8, 10], mixolydian: [0, 2, 4, 5, 7, 9, 10] };
// one key per sky mood (the gate turns the sky): the moonlit blue, then the warmer moods
export const KEYS = [{ t: 2, m: 'ionian' }, { t: 9, m: 'mixolydian' }, { t: 5, m: 'lydian' }, { t: 4, m: 'aeolian' }];
// chords as scale degrees (0 = I), with where each may go next; no diminished chords, no hard turns
const WALK = { ionian: { 0: [3, 5, 1, 4], 1: [4, 3, 5], 3: [0, 5, 1, 4], 4: [0, 5, 3], 5: [3, 1, 0, 2], 2: [5, 3] }, mixolydian: { 0: [6, 3, 4, 1], 6: [3, 0, 4], 3: [0, 6, 1], 4: [0, 3], 1: [6, 4, 0] }, lydian: { 0: [1, 4, 5, 2], 1: [0, 4, 5], 4: [0, 5, 1], 5: [1, 0, 4], 2: [5, 0] }, aeolian: { 0: [5, 3, 6, 2], 5: [2, 6, 0, 3], 2: [5, 6, 0], 6: [0, 2, 5], 3: [0, 6, 5] } };
// the phrases: [scale steps from the start, length in beats]
const MOTIFS = [
  [[0, 1], [1, 1], [2, 2], [1, 1], [0, 3]],           // an arch
  [[4, 1.5], [3, .5], [2, 1], [0, 3]],                // falling from the fifth
  [[0, 1], [-1, 1], [0, 1], [2, 1], [4, 4]],          // a turn, then a leap
  [[2, 2], [1, 1], [2, 1], [-1, 4]],                  // a sigh
  [[0, 1.5], [4, 1.5], [3, 1], [1, 1], [2, 4]],       // the question
];
export const MOVES = ['piano', 'harp', 'bowls', 'stars'];
export class Music {
  constructor(snd) { const x = this.x = snd.x; this.s = snd; this.beat = 1.25; this.key = 0; this.keyTo = 0; this.deg = 0; this.ch = null; this.plan = []; this.ct = x.currentTime + 1; this.next = {}; this.state = { rest: 0, rim: 0, vis: 0 }; this.moved = 0; this.memo = [];
    const bus = (g, rev) => { const b = snd.gn(g); b.connect(snd.mus); b.connect(snd.gn(rev)).connect(snd.rev); return b };
    this.bus = { pad: bus(0, .9), piano: bus(0, .55), harp: bus(0, .7), cello: bus(0, .6), bowls: bus(0, 1.1), stars: bus(0, 1.2), choir: bus(0, 1.1) };
    this.felt = snd.bq('lowpass', 1500, .5); this.felt.connect(this.bus.piano); this.hf = snd.bq('lowpass', 2400, .4); this.hf.connect(this.bus.harp);
    const h = new Date().getHours(), late = h >= 23 || h < 5; this.weights = late ? { piano: .8, harp: 1.1, bowls: 1.5, stars: .9 } : { piano: 1.3, harp: 1, bowls: .8, stars: 1 };
    this.move = 'piano'; this.moveEnd = this.ct + 200 + R() * 120; this.mix = { piano: 1, harp: 0, bowls: 0, stars: 0 }; this.themes = [0, 1];
  }
  // ---- harmony
  scale(k = this.key) { const K = KEYS[k]; return MODES[K.m].map(i => (i + K.t) % 12) }
  tone(d, k = this.key) { const K = KEYS[k], M = MODES[K.m], o = Math.floor(d / 7); return K.t + M[((d % 7) + 7) % 7] + 12 * o } // scale degree to pitch class + octaves (from C-1)
  chordAt(t) { for (let i = this.plan.length - 1; i >= 0; i--) if (this.plan[i].t <= t) return this.plan[i]; return this.plan[0] }
  newChord(t) {
    if (this.keyTo !== this.key) { this.key = this.keyTo; this.deg = 0 } else { const w = WALK[KEYS[this.key].m], opts = w[this.deg] || [0]; let d = pick(opts); if (this.plan.length > 1 && d === this.plan[this.plan.length - 2].deg && R() < .7) d = pick(opts); this.deg = d }
    const d = this.deg, k = this.key, rich = R() < .55, pcs = [d, d + 2, d + 4].concat(rich ? [R() < .5 ? d + 6 : d + 8] : []).map(q => this.tone(q, k) % 12);
    let root = this.tone(d, k) % 12; let bass = 36 + ((root - 36) % 12 + 12) % 12; if (bass > 45) bass -= 12;
    const len = this.beat * (this.move === 'bowls' ? 20 : 14 + 4 * (R() * 3 | 0));
    const c = { t, len, deg: d, key: k, pcs, bass, sc: this.scale(k) }; this.plan.push(c); if (this.plan.length > 12 && !this.log) this.plan.shift(); return c
  }
  // a pitch is welcome if it is in the scale and sits no semitone away from a chord tone it does not belong to
  fits(m, c, strict) { const pc = ((m % 12) + 12) % 12; if (c.pcs.includes(pc)) return true; if (strict || !c.sc.includes(pc)) return false; return !c.pcs.some(q => { const i = ((pc - q) % 12 + 12) % 12; return i === 1 || i === 11 }) }
  snap(m, c, strict) { for (const o of [0, 1, -1, 2, -2, 3, -3]) if (this.fits(m + o, c, strict)) return m + o; return m }
  // ---- each frame: keep a couple of seconds written ahead
  run(now, ahead = 2) {
    const until = now + ahead;
    while (this.ct < until + 30) { /* chords are planned half a minute ahead, so a phrase always knows what lies under it */ if (this.ct >= this.moveEnd) this.turn(this.ct); const c = this.newChord(this.ct); this.pad(c); this.ct += c.len }
    const st = this.state, dens = (1 - .6 * st.rest) * (1 + 1.2 * st.vis) * (1 + .3 * st.rim);
    for (const v of ['mel', 'arp', 'bowl', 'glint']) { if (this.next[v] === undefined) this.next[v] = now + 2 + R() * 6; while (this.next[v] < until) this.next[v] = this[v](this.next[v], dens) }
    // the mix follows the movement, slowly; resting thins the voices, the rim and a transformation open them
    const B = this.bus, m = this.mix, open = 1 + .35 * st.rim + .7 * st.vis, s = this.s, lo = 1 - .35 * st.rest;
    for (const k of MOVES) m[k] += ((k === this.move ? 1 : 0) - m[k]) * .004;
    s.set(B.pad.gain, (.55 + .25 * m.bowls + .2 * m.stars) * lo * (1 + .5 * st.vis), 2); s.set(B.piano.gain, .9 * m.piano * lo * open, 2); s.set(B.harp.gain, .8 * m.harp * lo * open, 2); s.set(B.cello.gain, .7 * (m.harp + .4 * m.piano) * lo, 2); s.set(B.bowls.gain, .8 * (m.bowls + .25 * m.stars) * open, 2); s.set(B.stars.gain, .6 * (m.stars + .3 * st.vis + .25 * st.rim) * open, 2); s.set(B.choir.gain, (.5 * m.bowls + .25 * st.rim + .4 * st.vis) * lo, 3);
    s.set(this.felt.frequency, 1300 + 900 * st.rim + 1200 * st.vis, 2);
  }
  turn(t) { const opts = MOVES.filter(k => k !== this.move); let tot = 0; for (const k of opts) tot += this.weights[k]; let r = R() * tot, nm = opts[0]; for (const k of opts) { r -= this.weights[k]; if (r <= 0) { nm = k; break } } this.move = nm; this.moveEnd = t + 180 + R() * 150; const a = R() * MOTIFS.length | 0; this.themes = [a, (a + 1 + (R() * (MOTIFS.length - 1) | 0)) % MOTIFS.length]; this.moved++ }
  // ---- voices
  pad(c) { const s = this.s, at = c.t, d = c.len + 6, B = this.bus; // low strings on the bass, open voicing above, a soft choir on the same notes
    const top = []; let m = c.bass + 12; for (const pc of c.pcs) { let n = 48 + ((pc - 48) % 12 + 12) % 12; if (n < m + 3) n += 12; top.push(n) } top.sort((a, b) => a - b);
    this.string(c.bass, at, d, .040, B.pad); this.string(c.bass + 12 + (c.pcs.includes((c.bass + 7) % 12) ? 7 : 0), at + .8, d, .022, B.pad); top.slice(0, 3).forEach((n, i) => this.string(n, at + 1.4 + i * .9, d - 1, .016 - i * .002, B.pad));
    top.slice(0, 3).forEach((n, i) => this.choir(n + (i === 2 ? 0 : 12), at + 2 + i * 1.3, d - 2, .010, B.choir));
    if (R() < .8) this.cello(c.bass + 12, at + .3, Math.min(d - 2, 9 + R() * 6), .05) }
  string(m, at, d, g, to) { const x = this.x, f = mtof(m), e = x.createGain(), lp = this.s.bq('lowpass', 520 + m * 5, .5); e.gain.setValueAtTime(0, at); e.gain.linearRampToValueAtTime(g, at + Math.min(5, d * .3)); e.gain.setValueAtTime(g, at + d - 5); e.gain.linearRampToValueAtTime(0, at + d); lp.connect(e).connect(to);
    for (const dt of [-7, 6]) { const o = x.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = dt + (R() - .5) * 3; o.connect(lp); o.start(at); o.stop(at + d + .1) } }
  choir(m, at, d, g, to) { const x = this.x, o = x.createOscillator(), e = x.createGain(), v = x.createOscillator(), vg = this.s.gn(3); o.type = 'sawtooth'; o.frequency.value = mtof(m); v.frequency.value = 4.6 + R() * .6; v.connect(vg).connect(o.detune); const f1 = this.s.bq('bandpass', 330, 4), f2 = this.s.bq('bandpass', 820, 6), g2 = this.s.gn(.45); o.connect(f1).connect(e); o.connect(f2).connect(g2).connect(e); e.gain.setValueAtTime(0, at); e.gain.linearRampToValueAtTime(g, at + d * .4); e.gain.linearRampToValueAtTime(0, at + d); e.connect(to); o.start(at); v.start(at); o.stop(at + d + .1); v.stop(at + d + .1) }
  cello(m, at, d, g) { this.log && this.log.push([at, m, 'cello']); const x = this.x, o = x.createOscillator(), e = x.createGain(), lp = this.s.bq('lowpass', 700, .6), v = x.createOscillator(), vg = this.s.gn(0); o.type = 'sawtooth'; o.frequency.value = mtof(m); v.frequency.value = 5; vg.gain.setValueAtTime(0, at); vg.gain.linearRampToValueAtTime(5, at + d * .6); v.connect(vg).connect(o.detune); e.gain.setValueAtTime(0, at); e.gain.linearRampToValueAtTime(g, at + Math.min(2.5, d * .4)); e.gain.linearRampToValueAtTime(g * .7, at + d * .7); e.gain.linearRampToValueAtTime(0, at + d); o.connect(lp).connect(e).connect(this.bus.cello); o.start(at); v.start(at); o.stop(at + d + .1); v.stop(at + d + .1) }
  piano(m, at, vel, d) { this.log && this.log.push([at, m, 'piano']); const x = this.x, f = mtof(m), T = Math.max(1.4, 4.2 - (m - 48) * .07) * (.8 + .4 * vel), end = at + Math.min(d + .8, T * 2.2); // felt piano: a few slightly stretched partials, a soft hammer, an early damper
    [[1, 1], [2, .42], [3, .16], [4, .07], [5, .03]].forEach(([n, a]) => { const o = x.createOscillator(), e = x.createGain(); o.frequency.value = f * n * (1 + .0004 * n * n); o.detune.value = (R() - .5) * 4; const g = .055 * vel * a; e.gain.setValueAtTime(0, at); e.gain.linearRampToValueAtTime(g, at + .014); e.gain.setTargetAtTime(0, at + .014, T / Math.pow(n, .8)); e.gain.setTargetAtTime(0, end - .5, .18); o.connect(e).connect(this.felt); o.start(at); o.stop(end + .1) }) }
  harp(m, at, vel) { this.log && this.log.push([at, m, 'harp']); const x = this.x, f = mtof(m), T = Math.max(1.2, 3.4 - (m - 48) * .05); [[1, 1, 'triangle'], [2, .28, 'sine'], [3, .08, 'sine']].forEach(([n, a, ty]) => { const o = x.createOscillator(), e = x.createGain(); o.type = ty; o.frequency.value = f * n; const g = .05 * vel * a; e.gain.setValueAtTime(0, at); e.gain.linearRampToValueAtTime(g, at + .010); e.gain.setTargetAtTime(0, at + .01, T / n); o.connect(e).connect(this.hf); o.start(at); o.stop(at + T * 4) }) }
  bowlTone(m, at, vel) { this.log && this.log.push([at, m, 'bowlTone']); const x = this.x, f = mtof(m); [[1, 1, 9], [2.71, .45, 6], [5.15, .18, 3.5], [8.4, .06, 2]].forEach(([n, a, T]) => { for (const b of [-.35, .35]) { const o = x.createOscillator(), e = x.createGain(); o.frequency.value = f * n + b; e.gain.setValueAtTime(0, at); e.gain.linearRampToValueAtTime(.022 * vel * a, at + .05); e.gain.setTargetAtTime(0, at + .05, T); o.connect(e).connect(this.bus.bowls); o.start(at); o.stop(at + T * 4.5) } }) }
  glass(m, at, vel) { this.log && this.log.push([at, m, 'glass']); const x = this.x, f = mtof(m); [[1, 1, 2.6], [3, .12, 1], [4.2, .06, .6]].forEach(([n, a, T]) => { const o = x.createOscillator(), e = x.createGain(); o.frequency.value = f * n; e.gain.setValueAtTime(0, at); e.gain.linearRampToValueAtTime(.03 * vel * a, at + .012); e.gain.setTargetAtTime(0, at + .012, T); o.connect(e).connect(this.bus.stars); o.start(at); o.stop(at + T * 5) }) }
  // ---- a phrase: one of this movement's two themes, changed a little each time it returns
  phrase() { const base = MOTIFS[R() < .75 ? this.themes[R() < .6 ? 0 : 1] : R() * MOTIFS.length | 0]; let p = base.map(n => n.slice()); const r = R();
    if (r < .18) p = p.map(([s, d]) => [-s, d]);                                      // turned upside down
    else if (r < .30) { const s = p.map(n => n[0]).reverse(); p = p.map((n, i) => [s[i], n[1]]) } // backwards
    else if (r < .44) p = p.map(([s, d]) => [s, d * 1.5]);                             // slower
    else if (r < .56) p = p.slice(0, 3).concat([[p[2][0], 4]]);                        // only its beginning
    else if (r < .68) { const k = R() < .5 ? 1 : -1; p = p.concat(p.slice(0, 3).map(([s, d]) => [s + k, d]).concat([[p[2][0] + k, 3]])) } // said again, a step away
    else if (r < .78) { const i = 1 + (R() * (p.length - 2) | 0); p.splice(i, 0, [p[i][0] + 1, .5]); p[i - 1][1] = Math.max(.5, p[i - 1][1] - .5) } // with a grace
    return p }
  mel(t, dens) { const c = this.chordAt(t), mv = this.move, gap = () => t + (6 + R() * 14) / Math.max(.3, dens); if (mv === 'bowls') return t + 8 + R() * 10; if (this.state.rest > .7 && R() < .5) return gap();
    const p = this.phrase(), beat = this.beat * (mv === 'stars' ? 1.2 : 1), hi = mv === 'stars' ? 79 : mv === 'harp' ? 50 : 62, sc = c.sc; // start on a chord tone near the middle of the voice
    let start = this.snap(hi + (R() * 7 | 0) - 3 + (this.state.rim > .5 && mv === 'piano' ? 12 : 0), c, true), deg0 = this.degreeOf(start, c), at = t, vel = .55 + .3 * R();
    p.forEach(([s, d], i) => { const cc = this.chordAt(at), long = d >= 2 || i === p.length - 1; let m = this.pitchOf(deg0 + s, c); m = this.snap(m, cc, long); const v = vel * (i === 0 ? 1 : .85 + .15 * R()) * (long ? .9 : 1);
      if (mv === 'piano') this.piano(m, at, v, d * beat); else if (mv === 'harp') this.cello(m, at, d * beat + .4, .045 * v); else if (mv === 'stars') this.glass(m, at, v); at += d * beat });
    if (mv === 'piano' && R() < .45) { const b = this.snap(c.bass + 12, c, true); this.piano(b, t + .02, .4, 4); this.piano(this.snap(b + 7, c, true), t + beat * 1.5, .3, 3) } // a left hand, now and then
    return at + (5 + R() * 12) / Math.max(.3, dens) }
  degreeOf(m, c) { let best = 0, bd = 99; for (let d = -14; d < 50; d++) { const p = this.pitchOf(d, c), e = Math.abs(p - m); if (e < bd) { bd = e; best = d } } return best }
  pitchOf(d, c) { return 12 + this.tone(d, c.key) } // degree 0 sits in octave 0 (MIDI 12-23), so 35 degrees reach the top of the piano
  arp(t, dens) { const c = this.chordAt(t), mv = this.move; if (mv !== 'harp' && !(mv === 'piano' && R() < .2)) return t + 4 + R() * 4; // harp: rising broken chords, sometimes falling back
    const ns = []; for (let m = c.bass + 12; m < 84 && ns.length < 6; m++) if (c.pcs.includes(m % 12) && (!ns.length || m - ns[ns.length - 1] >= 3)) ns.push(m); if (R() < .4) ns.push(...ns.slice(-3, -1).reverse()); const sp = this.beat * (R() < .5 ? .5 : .75);
    ns.forEach((m, i) => { const at = t + i * sp; m = this.snap(m, this.chordAt(at), true); mv === 'harp' ? this.harp(m, at, .45 + .25 * R()) : this.piano(m, at, .3 + .15 * R(), 3) }); return t + ns.length * sp + (6 + R() * 10) / Math.max(.3, dens) }
  bowl(t, dens) { if (this.mix.bowls + this.mix.stars < .15) return t + 5; const c = this.chordAt(t), pc = pick(c.pcs.slice(0, 3)); let m = 55 + ((pc - 55) % 12 + 12) % 12; if (R() < .4) m -= 12; this.bowlTone(m, t, .6 + .4 * R()); return t + (9 + R() * 14) / Math.max(.4, dens) }
  glint(t, dens) { if (this.state.vis < .2 && this.state.rim < .4 && this.move !== 'stars') return t + 3; const c = this.chordAt(t); let m = 84 + ((pick(c.pcs) - 84) % 12 + 12) % 12; this.glass(m, t, .3 + .3 * R()); return t + (2.5 + R() * 6) / Math.max(.4, dens) }
  // a single welcome note near m, for the bells the rest of the page rings
  fit(m) { const c = this.plan.length ? this.chordAt(this.x.currentTime) : null; return c ? this.snap(m, c, true) : m }
}
