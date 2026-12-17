// The music: a slow generated piece for felt piano and warm low strings, with long silences.
// Four short motifs (4-5 notes, each with its own rhythm and contour) come back changed: moved onto the chord that is sounding, turned upside down,
// slowed down while the horse rests, cut into rising fragments at the rim, stated whole and harmonised in a transformation, and played whole again as a
// closing statement after it. The chord plan wanders slowly and is planned ahead; the melody is written one statement at a time, just before it is
// heard, so it follows what the horse is doing. Every piano note is checked against every chord still sounding under it (string tails and reverb included).
// Nothing here starts faster than 36 ms; the first note after a silence starts over 160 ms, and softly.
export const mulberry = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 };
const mtof = m => 440 * Math.pow(2, (m - 69) / 12), PCS = [0, 2, 4, 5, 7, 9, 11], BAD = [1, 6, 11], md = (a, n) => (a % n + n) % n, NM = 'C C# D D# E F F# G G# A A# B'.split(' '); // the keys are D, G and A: sharps
// chords in a major key: root scale degree, stacked scale steps, suffix. No maj7 and no dominant 7 (no tritone or major seventh inside a chord).
// Round 3: no plain major triads; the major chords are always open (add9, sus2, sus4), which suits a moonlit field better.
const CH = [[0, [0, 2, 4, 8], 'add9'], [0, [0, 1, 4], 'sus2'], [1, [0, 2, 4, 6], 'm7'], [1, [0, 2, 4], 'm'], [2, [0, 2, 4, 6], 'm7'], [3, [0, 2, 4, 8], 'add9'], [3, [0, 1, 4], 'sus2'], [4, [0, 3, 4], 'sus4'], [4, [0, 2, 4, 8], 'add9'], [5, [0, 2, 4, 6], 'm7'], [5, [0, 2, 4], 'm']];
const NEXT = { 0: { 3: 3, 5: 3, 1: 2, 4: 2, 2: .5 }, 1: { 4: 3, 3: 1.5, 0: 1, 5: 1 }, 2: { 5: 3, 3: 2 }, 3: { 0: 3, 1: 2, 4: 2, 5: 1.5 }, 4: { 0: 3, 5: 2.5, 3: 1.5 }, 5: { 3: 3, 1: 2.5, 4: 1.5, 2: 1 } };
// the motifs: [scale steps from the first note, length in beats]
// M0 the call: long-short rising fourth, a step down, down again, home (the main motif). M1 the meadow: an even walk down that dips and turns back.
// M2 the sky: a rising arpeggio with a little turn at the top. M3 the answer: an arch, a step and a leap up, then down by steps to where it began.
const MOT = [[[0, 1.5], [3, .5], [2, 2], [1, 1], [2, 3]], [[0, 1], [-1, 1], [-2, 2], [-4, 1], [-3, 3]], [[0, 1], [2, 1], [4, 2.5], [3, .5], [4, 3]], [[0, 1], [1, 1], [4, 2], [3, 1], [1, 1], [0, 3]]];
// LEV: the music level (round 3: 1.55 -> 2.2; round 4: 2.2 -> 1.38, -4 dB, so the music sits at or a little under the meadow's own sound while walking)
const LEV = 1.38, KEYS = [2, 7, 9], TAIL = 3.7, LOOK = 1.6, HOR = 26, HOLD = 1.5;
export class Music {
  constructor(x, out, rev, seed, log) {
    this.x = x; this.r = mulberry(seed >>> 0); this.log = log; const g = v => { const n = x.createGain(); n.gain.value = v; return n };
    this.bus = g(LEV); this.bus.connect(out); this.send = g(.5); this.shp = x.createBiquadFilter(); this.shp.type = 'highpass'; this.shp.frequency.value = 220; this.shp.Q.value = .5; this.bus.connect(this.send).connect(this.shp).connect(rev); // round 4: no bass into the long dark reverb (it piled up into a low boom, up to 10 dB over the dry music in a transformation)
    this.sb = g(.756); this.slp = x.createBiquadFilter(); this.slp.type = 'lowpass'; this.slp.frequency.value = 900; this.slp.Q.value = .4; this.sb.connect(this.slp).connect(this.bus);
    this.pb = g(1.8); this.pb.connect(this.bus);
    this.lfo = x.createOscillator(); this.lfo.frequency.value = 4.3; this.vib = g(3); this.lfo.connect(this.vib); this.lfo.start();
    const t = x.currentTime; this.key = 2; this.root = 0; this.chords = []; this.ev = []; this.planT = t + 2.5; this.prevV = [55, 59, 64]; this.lastMel = 69; this.lastNoteT = -99; this.beat = 1.15;
    this.st = { rest: 0, rim: 0, swell: 0 }; this.sw = 0; this.pn = []; this.ph = 0; this.lastT = t; this.sparkT = -99; this.arpT = 0; this.nStat = 0; this.melT = t + 6; this.theme = 0; this.noGapUntil = 0; this.rimUp = 0; this.wantMain = 0; this.fresh = 1; this.sigs = new Set(); this.pairs = new Map(); this.prevName = ''; this.lastPc = null; this.heard = new Set(); this.used = [0, 0, 0, 0]; this.liftEnd = -1e9; this.nClose = 0; this.stilled = 0; this.rimAt = -1e9; this.ro = 0; this.st.move = 1; this.cutAfter = 0; this.lastHeard = [0, 0, 0, 0]; this.restForm = -1; this.afterClose = 0; this.bassSeen = new Map(); this.airN = []; this.prevAir = null; this.longRoots = new Map();
  }
  // when the statement under way has finished (its last pending note and a breath): a new one never starts on top of it
  busy() { let e = 0; for (const q of this.ev) if (q.voice === 'pno' && q.s) e = Math.max(e, q.t); return e ? e + this.beat * 1.5 : 0 }
  rn(a = 0, b = 1) { return a + (b - a) * this.r() }
  pick(o) { let s = 0; for (const k in o) s += o[k]; let v = this.r() * s; for (const k in o) if ((v -= o[k]) <= 0) return +k; return +Object.keys(o)[0] }
  midi(d, k = this.key) { return 60 + k + 12 * Math.floor(d / 7) + PCS[md(d, 7)] }
  mk(cs, ce, root, ci) { const [, offs, suf] = CH[ci], k = this.key, pcs = offs.map(o => md(k + PCS[md(root + o, 7)], 12)); return { cs, ce, root, pcs, key: k, name: NM[pcs[0]] + suf, bass: 38 + md(pcs[0] - 38, 12), done: 0 } }
  // every chord still sounding (strings until their tail and the reverb have fallen well away: 3.7 s after the release) over [t0, t1)
  under(t0, t1) { return this.chords.filter(c => c.cs < t1 && c.ce + (c.tail || TAIL) > t0) }
  fits(pc, t0, t1) { for (const c of this.under(t0, t1)) for (const q of c.pcs) if (BAD.includes(md(pc - q, 12))) return false; return true }
  // the next chord start after time t (piano is damped there, like a pedal change)
  damp(t) { let n = 1e9; for (const c of this.chords) if (c.cs > t + .01 && c.cs < n) n = c.cs; return n }
  // a note at t must fit every chord under it until it is damped; within 4.5 s of the next chord it must fit that one too (its reverb rings on into it)
  ok(pc, t) { const d = this.damp(t); return this.fits(pc, t, d - t < 4.5 ? d + .3 : Math.min(d - .01, t + 9)) }
  now(t) { return this.chords.find(c => c.cs <= t && c.ce > t) }
  // the next root: by the chord graph (w), but a step from the last root to that one that was heard in the last ten minutes is much less likely (pitch classes, so across keys too)
  pickRoot(r, t, w = NEXT[r]) { const pc = d => md(this.key + PCS[d], 12), o = {}; for (const k in w) if (this.opts(+k).length) o[k] = w[k] * (this.pairs.get('R' + this.lastPc + '>' + pc(+k)) > t - 600 ? .04 : 1); if (!Object.keys(o).length) o[0] = 1; return this.pick(o) }
  // round 4: the chords for a root, never with a C natural (in G that leaves out C and Am: the walk stays in the bright D/G/A colours, no unprepared turn to C and A minor)
  opts(root) { return CH.map((c, j) => c[0] === root && !this.mk(0, 0, root, j).pcs.includes(0) ? j : -1).filter(j => j >= 0) }
  markRoot(r, t) { const pc = md(this.key + PCS[r], 12); if (this.lastPc != null) this.pairs.set('R' + this.lastPc + '>' + pc, t); this.lastPc = pc }
  plan() {
    const R = () => this.r(), t0 = this.planT, rest = this.st.rest; this.ph++;
    if (this.ph > 1 && this.gapNext && R() < .4) { const ks = KEYS.filter(k => k !== this.key); this.key = this.key !== 2 && R() < .6 ? 2 : ks[R() * ks.length | 0] }
    const n = 2 + (R() * 5 | 0), fresh = this.gapNext || this.fresh; let t = t0;
    let root = this.pickRoot(this.root, t, fresh ? { 0: 2, 5: 1, 3: 1 } : NEXT[this.root]); this.markRoot(root, t);
    for (let i = 0; i < n; i++) { if (i) { const r0 = root; root = this.pickRoot(r0, t, i === n - 1 && NEXT[r0][0] ? Object.assign({}, NEXT[r0], { 0: NEXT[r0][0] * 3 }) : NEXT[r0]); this.markRoot(root, t) } const opts = this.opts(root), u = R(); let d = (u < .18 ? this.rn(5.5, 7) : u > .84 ? this.rn(17, 26) : this.rn(8, 13)) * (i === n - 1 ? 1.2 : 1) * (1 + .15 * rest); // harmonic rhythm: mostly 8-13 s, some short 6 s, some long 17-26 s chords that the melody leaves alone for their first half
      // the colour of the chord (plain, add9, sus2, 7...): one that has not followed the previous chord in the last ten minutes if there is one, so no two-chord step comes back the same
      // round 4: a chord long enough to fill a 20 s stretch on its own is not given again to the same root within ten minutes (it would sound like the same held moment twice)
      { const rp = md(this.key + PCS[root], 12); if (d > 12 && this.longRoots.get(rp) > t - 600) d = this.rn(7, 11); if (d > 12) this.longRoots.set(rp, t) }
      const pv = this.prevName + '>', fresh2 = opts.filter(j => !(this.pairs.get(pv + this.mk(0, 0, root, j).name) > t - 600)), ci = (fresh2.length ? fresh2 : opts)[R() * (fresh2.length || opts.length) | 0], c = this.mk(t, t + d, root, ci); this.pairs.set(pv + c.name, t); this.prevName = c.name; c.first = !i; c.afterGap = !i && !!fresh; c.long = d > 16; this.chords.push(c); t += d }
    if (fresh || R() < .4) this.theme = R() * 4 | 0; if (fresh) this.beat = this.rn(1, 1.3);
    this.root = root; this.fresh = 0; const calm = this.sw <= .3 && this.st.swell < .2 && t > this.noGapUntil;
    const still = this.st.move < .5 && rest < .5, gap = calm && R() < Math.min(.9, .55 + .3 * rest + (still ? .25 : 0)) ? this.rn(11, 24) * (1 + .2 * rest) : 0; this.gapNext = gap > 0; this.planT = t + gap;
  }
  // end any silence that is sounding or planned from t on: the music carries on from the chord that is sounding, or starts one in a moment
  close(t) {
    const cur = this.now(t + LOOK) || this.now(t); let keep;
    if (cur) { // keep the chords that follow on without a break; drop what comes after the first silence
      keep = this.chords.filter(c => c.cs <= cur.cs); let last = cur, gap = false; for (const c of this.chords.filter(c => c.cs > cur.cs).sort((a, b) => a.cs - b.cs)) { if (c.cs > last.ce + .01) { gap = true; break } keep.push(c); last = c }
      if (!gap && !this.gapNext) return; this.planT = last.ce; this.root = last.root; this.prevName = last.name; this.lastPc = last.pcs[0];
    } else { keep = this.chords.filter(c => c.done || c.cs <= t + LOOK); this.planT = t + .6; this.fresh = 1; const l = keep.slice().sort((a, b) => a.ce - b.ce).pop(); if (l) { this.prevName = l.name; this.lastPc = l.pcs[0] } }
    this.chords = keep; this.ev = this.ev.filter(e => !e.c || keep.includes(e.c)); this.gapNext = 0;
    while (this.planT < t + HOR) this.plan(); this.melT = Math.min(this.melT, Math.max(t + 2, this.busy(), cur ? t : this.planT + 1.5));
  }
  // one motif statement at time t0, shaped by what the horse is doing; returns when the next one may start
  // Round 3: every statement keeps the whole motif (4-6 notes; only the rim cuts it into a rising sequence of its first three notes); each motif is heard first
  // in its plain form (tag 'first'), the main motif M0 at the very start; no note repeats the one before it; a note that must move to fit the chord moves the
  // way the motif goes (contour kept) where it can; no gap inside a statement is longer than 3.2 s, so it is heard as one phrase.
  statement(t0) {
    const R = () => this.r(), { rest, rim, swell } = this.st, c0 = this.now(t0), b = this.beat, id = ++this.nStat; if (!c0) return t0 + 1;
    const rimO = rim > .5 || (this.rimUp && t0 - this.rimAt < 40), still = this.st.move < .5 && rest <= .5, sw = swell > .35 && this.sw > .3, after = Math.max(0, 1 - (t0 - this.liftEnd) / 60);
    const used = [0, 1, 2, 3].map(i => this.used[i] + R() * 2), least = used.indexOf(Math.min(...used)); // the motif heard least so far (so all four keep coming back, not only the main one)
    let mi = this.wantMain ? 0 : rest > .5 ? (R() < .7 ? 0 : this.theme) : R() < .35 ? this.theme : R() < .3 ? 0 : least;
    // round 4: a motif not heard for 150 s comes back now (so M2 does not vanish for minutes); after a closing, an afterword (the head of the main motif, low and slow) instead of a new idea
    if (!this.wantMain && !this.afterClose) { const old = [0, 1, 2, 3].filter(i => this.heard.has(i) && t0 - this.lastHeard[i] > 150).sort((a, b) => this.lastHeard[a] - this.lastHeard[b]); if (old.length) mi = old[0] }
    if (this.afterClose && !this.wantMain) mi = 0;
    if (sw && mi === this.lastMi) mi = [0, 1, 2, 3].filter(i => i !== mi).sort((a, b) => this.used[a] - this.used[b])[0]; // in a transformation the motifs take turns (it gathers them all)
    if (!this.wantMain && !sw && !this.afterClose) { const un = [0, 1, 2, 3].filter(i => !this.heard.has(i)); if (un.length && (this.nStat === 1 || R() < .75)) mi = un[0] }
    const intro = !this.heard.has(mi); this.heard.add(mi); this.lastMi = mi; this.used[mi]++; this.lastHeard[mi] = t0; const cap = rest > .5 ? 3.2 : 2.2; // cap: the longest gap inside a statement (walking 2.2 s, so a statement is heard as one phrase, not as single notes)
    let mo = MOT[mi].map(a => a.slice()), f = intro ? ['first'] : [], reg, gap, vel = this.rn(.38, .5), harm = 0, closing = 0;
    if (this.wantMain) { this.wantMain = 0; closing = 1; this.afterClose = 1; reg = [62, 74]; gap = this.rn(8, 12); f.push('closing'); mo[mo.length - 1][1] *= 1.5; vel *= .92; if (this.nClose++) { mo = mo.map(([i, d]) => [-i, d * 1.25]); reg = [59, 71]; f.push('inv', 'aug1.25') } } // a later closing is the main motif upside down, slower and lower (the same farewell twice would be an obvious repeat)
    else if (this.afterClose) { this.afterClose = 0; reg = [57, 69]; gap = this.rn(6, 9) * (still ? 2 : 1); vel *= .8; mo = mo.slice(0, 3).map(([i, d], j) => [i, d * 1.5 * (j === 2 ? 1.5 : 1)]); f.push('afterword', 'head', 'aug1.5') }
    // a transformation is a crescendo: while the swell is still rising (under .7) the motif's head alone, softly and far apart; then whole and harmonised, closer together
    else if (this.sw > .3 && swell < .7) { reg = [62, 76]; gap = this.rn(5, 7); vel *= .7; mo = mo.slice(0, 3); mo[2][1] = Math.max(mo[2][1], 2); f.push('head', 'rising') }
    else if (sw) { reg = [64, 79]; gap = this.rn(3, 4.5); harm = 1; vel *= .8; if (!intro && R() < .3) { mo = mo.map(([i, d]) => [-i, d]); f.push('inv') } f.push('whole', 'harmonised') }
    else if (rimO) {
      reg = [69, 84]; gap = this.rn(4, 7);
      if (!intro && R() < .65) { const h = mo.slice(0, 3), s = R() < .5 ? 2 : 1; mo = [...h.map(([i, d], j) => [i, j === 2 ? d * .75 : d]), ...h.map(([i, d], j) => [i + s, j === 0 ? d + .5 : d])]; f.push('fragment', 'sequence+' + s) } else f.push('whole');
    }
    else if (rest > .5) { // resting: one slow statement every 20-28 beats, each in another form than the one before (slowed whole, upside down, the head only, or an echo in the low register)
      reg = [57, 71]; gap = this.rn(20, 28); vel *= .95; const rf = this.restForm = this.restForm < 0 ? 0 : (this.restForm + 1 + (R() * 3 | 0)) % 4;
      if (rf === 0) { mo = mo.map(([i, d]) => [i, d * 1.5]); f.push('aug1.5', 'whole') }
      else if (rf === 1) { mo = mo.map(([i, d]) => [-i, d * 1.5]); f.push('inv', 'aug1.5') }
      else if (rf === 2) { mo = mo.slice(0, 3).map(([i, d], j) => [i, d * 2 * (j === 2 ? 1.25 : 1)]); f.push('head', 'aug2') }
      else { reg = [50, 63]; vel *= .85; mo = mo.map(([i, d]) => [i, d * 1.5]); f.push('low', 'echo', 'aug1.5') }
    }
    else {
      reg = [62, 77]; gap = this.rn(5, 9) * (still ? 3 : 1) * (1 + .6 * after); if (still) vel *= .9;
      if (!intro) {
        if (R() < .3) { mo = mo.map(([i, d]) => [-i, d]); f.push('inv') }
        if (R() < .1) { const ab = mo.map(a => a[0]).reverse(), ds = mo.map(a => a[1]).reverse(); mo = ab.map((a, i) => [a - ab[0], ds[i]]); f.push('retro') }
        if (R() < .2) { mo = mo.map(([i, d]) => [i, d * 1.5]); f.push('aug1.5') }
        if (R() < .15) { const j = 1 + (R() * (mo.length - 2) | 0); mo[j][0] += R() < .5 ? 1 : -1; f.push('varied') }
      }
      if (!f.length || (f.length === 1 && intro)) f.push('prime');
    }
    // start on a chord tone near the last melody note (not the same note), so that the whole shape stays inside the register
    const lo = Math.min(...mo.map(a => a[0])), hi = Math.max(...mo.map(a => a[0])), mk = mo.map((a, j) => j < mo.length - 1 ? a.join(':') : a[0]).join(','); let best = null; // mk: the exact shape; the same shape on the same notes is never played twice
    for (let d = -14; d < 30; d++) { const m = this.midi(d); if (!c0.pcs.includes(md(m, 12)) || this.midi(d + lo) < reg[0] - 2 || this.midi(d + hi) > reg[1] + 2) continue; const sc = Math.abs(m - this.lastMel) + 3 * Math.max(0, Math.abs(m - this.lastMel) - 7) + (m === this.lastMel ? 8 : 0) + R() * 5 + (this.sigs.has(m + '|' + mk) ? 30 : 0); if (!best || sc < best[0]) best = [sc, d] }
    if (!best) return t0 + b * 2; this.sigs.add(this.midi(best[1]) + '|' + mk); // (round 4: by the real start note, so the same shape from the same note in another key counts as the same)
    const tag = 'M' + mi + ' ' + f.join(' ') + ' on ' + c0.name, d0 = best[1]; let tt = t0, prev = null, pg = null, n = 0;
    for (let j = 0; j < mo.length; j++) {
      if (j) { const dm = this.damp(tt); if (dm > tt && dm - tt < .9) tt = dm + .08 } // a note just before a chord change waits for it (it would only be damped at once)
      const [iv, du] = mo[j], c = this.now(tt); if (!c) break; const last = j === mo.length - 1, long = last || du >= 2, dir = j ? Math.sign(iv - mo[j - 1][0]) : 0; let dg = null;
      // the motif's own note if it fits; long and last notes land on a chord tone; otherwise the nearest scale step that fits, keeping the motif's direction if it can
      for (const [ct, kd] of long ? [[1, 1], [0, 1], [1, 0], [0, 0]] : [[0, 1], [0, 0]]) { for (const dd of [0, 1, -1, 2, -2, 3, -3]) { const g = d0 + iv + dd, m = this.midi(g), pc = md(m, 12); if (ct && !c.pcs.includes(pc)) continue; if (prev !== null && (m === prev || md(m - prev, 12) === 6)) continue; if (kd && prev !== null && dir && Math.sign(g - pg) !== dir) continue; if (this.ok(pc, tt)) { dg = g; break } } if (dg !== null) break }
      if (dg === null) { tt += Math.min(du * b, cap); continue }
      const m = this.midi(dg), soft = tt - this.lastNoteT > 7, v = vel * (1 - .1 * j / mo.length) * (last ? .9 : 1) * (soft ? .6 : 1) + this.rn(-.03, .03);
      this.ev.push({ t: tt + this.rn(-.05, .05) * b, m, v, voice: 'pno', c, atk: soft ? this.rn(.16, .24) : null, tag: n ? null : tag, s: id });
      if (harm && du >= 2) for (const k of [2, 5]) { const h = this.midi(dg - k), pc = md(h, 12); if (h >= 52 && c.pcs.includes(pc) && this.ok(pc, tt + .03)) { this.ev.push({ t: tt + .06, m: h, v: v * .5, voice: 'pno', c, s: id, h: 1, atk: soft ? .2 : .09 }); break } }
      prev = m; pg = dg; this.lastMel = m; this.lastNoteT = tt; tt += last ? du * b : Math.min(du * b, cap); n++;
    }
    if (rest < .5 && !sw && !still && !closing && R() < .08 && n > 2) { // echo: the last two notes again, an octave lower and softer
      let te = tt + b * this.rn(.5, 1.2); for (const e of this.ev.filter(e => e.s === id).slice(-2)) { const c = this.now(te); if (!c) break; const m = e.m - 12; if (m >= 50 && this.ok(md(m, 12), te)) this.ev.push({ t: te, m, v: e.v * .65, voice: 'pno', c, s: id }); te += b * this.rn(1, 1.8) }
    }
    this.ev.sort((a, b) => a.t - b.t);
    // a passing note (a scale tone that is not in the chord) ends just before the next note begins, so it never rings on against it
    { const mine = this.ev.filter(e => e.s === id && !e.h); for (let j = 0; j + 1 < mine.length; j++) { const e = mine[j]; if (!e.c.pcs.includes(md(e.m, 12))) e.rel = mine[j + 1].t - .06 } }
    if (closing) { const g = this.cut(tt + b, this.rn(12, 20) * (still ? 1.4 : 1)); if (g) return g } // after the closing statement: a silence (the chords stop at the next change)
    return tt + gap * b;
  }
  // a silence from the first chord change after te: later chords (not yet sounding) are dropped and the music comes back after gap seconds. Returns when the melody may resume.
  cut(te, gap) {
    const first = () => this.chords.filter(c => !c.done && c.cs >= te).sort((a, b) => a.cs - b.cs)[0]; let nx = first(), k = 0; while (!nx && k++ < 6) { this.plan(); nx = first() } if (!nx) return 0; const t0 = nx.cs, back = t0 + gap;
    this.chords = this.chords.filter(c => c.cs < t0); this.ev = this.ev.filter(e => e.t < t0 - .5 && (!e.c || this.chords.includes(e.c))); const last = this.chords.slice().sort((a, b) => a.ce - b.ce).pop();
    if (last) { this.root = last.root; this.prevName = last.name; this.lastPc = last.pcs[0] } this.planT = back; this.gapNext = 1; this.noGapUntil = 0; while (this.planT < this.x.currentTime + HOR) this.plan(); return back + 4;
  }
  // strings for a chord, voiced for the state at the moment it begins. Resting: the bass and one low voice only.
  strings(c, t0) {
    const { rest, rim, swell } = this.st, R = () => this.r(); c.tail = TAIL + 2.1 * swell; const N = rest > .5 ? 1 : 3, lo = rest > .5 ? 48 : 50, hi = rest > .5 ? 60 : rim > .4 && swell < .35 ? 76 : rim > .4 ? 72 : 69, t1 = c.ce;
    const cand = []; for (let m = lo; m <= hi; m++) if (c.pcs.includes(md(m, 12))) cand.push(m); const V = [], used = new Set();
    for (let i = 0; i < N; i++) { const tg = rest > .5 ? 54 : rim > .4 ? lo + (i + .8) * (hi - lo) / N : this.prevV[i] ?? lo + (i + .5) * (hi - lo) / N; let bm = null; for (const m of cand) { if (used.has(md(m, 12)) && used.size < c.pcs.length) continue; if (V.some(v => Math.abs(v - m) < 3)) continue; if (bm === null || Math.abs(m - tg) < Math.abs(bm - tg)) bm = m } if (bm !== null) { V.push(bm); used.add(md(bm, 12)) } }
    V.sort((a, b) => a - b); if (rest <= .5) this.prevV = V.slice(); const spr = .3 + .6 * rim, k = (1 - .2 * rest) * (c.first ? .8 : 1);
    c.bpc = c.pcs[0];
    // round 4: in a chord over 9 s the bass moves once, slowly, to the chord's fifth or (not in a sus chord) its third, at its own moment: a held chord is never the same held moment twice
    const bg = .060 * k * (rest > .5 ? .6 : 1); if (t1 - t0 > 9) { const tm = t0 + (t1 - t0) * this.rn(.4, .7), bp = /sus/.test(c.name) || R() < .5 ? c.pcs[2] : c.pcs[1], b2 = 38 + md(bp - 38, 12); this.str(c.bass, t0, tm, this.rn(3, 5), bg, 0, 'bass', c); this.str(b2, tm - .8, t1, this.rn(3, 4), bg, 0, 'bass', c) } else this.str(c.bass, t0, t1, this.rn(3, 5), bg, 0, 'bass', c);
    // in a long chord one voice moves, slowly, to another tone of the same chord part way through (the chord breathes instead of standing still)
    // (one voice in a chord over 6 s, two in one over 10 s, each at its own moment)
    const mvs = new Map(), nmv = t1 - t0 > 10 ? 2 : t1 - t0 > 6 ? 1 : 0, sl = [this.rn(.3, .5), this.rn(.55, .75)];
    for (let q = 0; q < nmv && q < V.length; q++) { let i = R() * V.length | 0; if (mvs.has(i)) i = (i + 1) % V.length; if (mvs.has(i)) continue; const o = cand.filter(m => !V.includes(m) && ![...mvs.values()].some(a => a[1] === m) && Math.abs(m - V[i]) >= 2 && Math.abs(m - V[i]) <= 5 && !V.some((v, j) => j !== i && Math.abs(v - m) < 2)); if (o.length) mvs.set(i, [t0 + (t1 - t0) * sl[q], o[R() * o.length | 0]]) }
    V.forEach((m, i) => { const g = .028 * k * (m > 64 ? .8 : 1) * (rest > .5 ? 1.2 : 1), pan = (V.length > 1 ? i / (V.length - 1) * 2 - 1 : 0) * spr, mv = mvs.get(i); this.str(m, t0 + R() * .8, mv ? mv[0] : t1, this.rn(3, 6) * (1 + .5 * swell), g, pan, 'str', c); if (mv) this.str(mv[1], mv[0] - .8, t1, this.rn(2.5, 3.5), g, pan, 'str', c) });
    if (swell > .35 || c.want) this.swl(c, t0);
    if (this.rimUp && swell < .35) this.airv(c, t0 + 1); // (in a swell the air layer is not struck again at every chord: the strings carry it)
    // a low piano root under the chord now and then (never while resting)
    if (rest <= .5 && R() < (swell > .35 ? .5 : .3)) { const tb = c.cs + this.rn(.4, 1.6) * this.beat, m = 45 + md((c.bpc ?? c.pcs[0]) - 45, 12); if (this.ok(md(m, 12), tb)) { this.ev.push({ t: tb, m, v: .26, voice: 'pnoB', c, atk: c.afterGap ? .22 : .1 }); this.ev.sort((a, b) => a.t - b.t) } }
  }
  // the rim's air: two high, soft sines on chord tones, wide apart
  // round 4: they follow the harmony: at each chord change each voice moves to the nearest tone of the new chord that it was not sounding (by step where it can), so no high pitch stands still while the chords move; C5-C6 only
  airv(c, t0) {
    if (c.air || c.ce - t0 < 3) return; c.air = 1; const cand = []; for (let m = 72; m <= 84; m++) if (c.pcs.includes(md(m, 12))) cand.push(m); const pa = this.prevAir, near = (L, r) => L.reduce((q, m) => Math.abs(m - r) < Math.abs(q - r) ? m : q); let ms = [];
    if (pa && cand.length > 1) for (const p of pa) { const o = cand.filter(m => m !== p && !pa.includes(m) && !ms.some(q => Math.abs(q - m) < 3 || md(q - m, 12) === 0)); if (o.length) ms.push(near(o, p)) }
    else for (const m of cand) if (ms.length < 2 && md(m, 12) !== c.pcs[0] && !ms.some(q => md(q - m, 12) === 0 || Math.abs(q - m) < 4)) ms.push(m);
    if (pa) for (const m of cand) if (ms.length < 2 && !pa.includes(m) && !ms.some(q => Math.abs(q - m) < 4 || md(q - m, 12) === 0)) ms.push(m);
    this.prevAir = ms.slice().sort((a, b) => a - b); ms.forEach((m, i) => { const n = this.str(m, t0 + i * 1.2, c.ce, 4.5, .008, i ? .7 : -.7, 'air', c); if (n) this.airN.push(n) })
  }
  swl(c, t0) { if (c.sw || c.ce - t0 < 3) return; c.sw = 1; const b = c.bass + 12, f = b + 7; this.str(b, t0 + 1.5, c.ce, 4, .022, -.3, 'swl', c); if (c.pcs.includes(md(f, 12))) this.str(f, t0 + 3, c.ce, 4.5, .016, .3, 'swl', c); /* staggered after the strings, so a chord change does not stack every attack at once */ }
  str(m, t0, t1, atk, g, pan, voice, c) {
    if (t1 - t0 < 1.5) return; const x = this.x, f = mtof(m), e = x.createGain(), lp = x.createBiquadFilter(), P = x.createStereoPanner(); atk = Math.min(atk, (t1 - t0) * .7); const t2 = Math.max(t1, t0 + atk + .1); lp.type = 'lowpass'; lp.frequency.value = Math.min(f * (voice === 'bass' ? 3 : 2.3) + 220, 1700); lp.Q.value = .5; P.pan.value = pan;
    const os = voice === 'air' ? [['sine', 0, .7], ['sine', 7, .5]] : voice === 'bass' ? [['sine', 0, 1], ['triangle', 3, .35]] : [['sawtooth', -6, .45], ['sawtooth', 5, .45], ['sine', 0, .5]];
    e.gain.setValueAtTime(0, t0); e.gain.linearRampToValueAtTime(g * .3, t0 + atk * .45); e.gain.linearRampToValueAtTime(g, t0 + atk); e.gain.linearRampToValueAtTime(g * .85, t2); e.gain.setTargetAtTime(0, t2, .9 + .9 * this.st.swell); // in a swell the strings let go more slowly, so the chords overlap instead of dipping and surging
    for (const [ty, dt, a] of os) { const o = x.createOscillator(), og = x.createGain(); o.type = ty; o.frequency.value = f; o.detune.value = dt + this.rn(-1.5, 1.5); this.vib.connect(o.detune); og.gain.value = a; o.connect(og).connect(lp); o.start(t0); o.stop(t2 + 9) }
    lp.connect(e).connect(P).connect(this.sb); const L = { t: +t0.toFixed(3), midi: m, voice, chord: c.name, off: +(t2 + 2.3 * (.9 + .9 * this.st.swell)).toFixed(3), atk: +atk.toFixed(3) }; this.log && this.log.push(L); return { e, L, t0, end: t2 + 9 };
  }
  // a felt piano: a few slightly stretched partials, a soft hammer (36-80 ms, or slower), a darkening felt filter, a long decay. o: { atk, tag }
  pno(m, t0, v, voice, c, dmp, o = {}) {
    const x = this.x, f = mtof(m), atk = Math.max(.055, o.atk ?? (.055 + .03 * (1 - v) + this.rn(0, .01))), T = 2.6 + 3.2 * Math.max(0, Math.min(1, (84 - m) / 36)), e = x.createGain(), lp = x.createBiquadFilter(), P = x.createStereoPanner();
    const glint = voice === 'spark' || voice === 'arp', top = glint ? 3800 : 6000; lp.type = 'lowpass'; const fc = Math.min(glint ? 2400 : 4000, 700 + 2600 * v); lp.frequency.setValueAtTime(fc, t0); lp.frequency.setTargetAtTime(fc * .45, t0 + atk, 1.4); lp.Q.value = .3; P.pan.value = Math.max(-.75, Math.min(.75, (m - 66) / 28 * (1 + .6 * this.ro)));
    e.gain.value = 1; const end = Math.min(t0 + atk + T * 3.2, dmp + .4);
    for (let k = 1; k <= 6; k++) { const fk = f * k * Math.sqrt(1 + .0004 * k * k); if (fk > top) break; const a = v * .055 * Math.pow(k, -1.7) * (k === 1 ? 1 : k === 2 ? .9 : .7), tau = T / (1 + .45 * (k - 1)); for (const [dt, w] of k === 1 ? [[0, 1], [1.8, .45]] : [[0, 1]]) { const o = x.createOscillator(), og = x.createGain(); o.frequency.value = fk; o.detune.value = dt; og.gain.setValueAtTime(0, t0); og.gain.linearRampToValueAtTime(a * w, t0 + atk); og.gain.setTargetAtTime(0, t0 + atk, tau); o.connect(og).connect(lp); o.start(t0); o.stop(end) } }
    if (dmp < t0 + atk + T * 3) e.gain.setTargetAtTime(0, Math.max(t0 + atk, dmp - 1.2), .15);
    if (o.rel) e.gain.setTargetAtTime(0, Math.max(t0 + atk + .05, o.rel - .25), .07); // a passing note lets go before the next note (about -25 dB when it begins) // the pedal lifts 1.2 s before the chord changes, so the reverb has mostly let go of it
    for (const q of this.pn) if (q.t0 < t0 && q.end > t0 && BAD.includes(md(q.m - m, 12)) && q.log0 > t0) { q.e.gain.setTargetAtTime(0, Math.max(q.t0 + q.atk, t0 - .3), .07); q.log0 = t0; if (q.log) q.log.off = +t0.toFixed(3) } // lift the finger off a note that would rub
    lp.connect(e).connect(P).connect(this.pb); const n = { e, t0, atk, end, m, mel: voice === 'pno' }; this.pn.push(n); this.pn = this.pn.filter(q => q.end > x.currentTime);
    const off = Math.min(t0 + atk + 2.3 * T, Math.max(t0 + atk + .3, dmp - .7), o.rel ? Math.max(t0 + atk + .2, o.rel) : 1e9); if (this.log) { const L = { t: +t0.toFixed(3), midi: m, voice, chord: c ? c.name : '-', off: +off.toFixed(3), atk: +atk.toFixed(3), vel: +v.toFixed(3) }; if (o.tag) L.motif = o.tag; this.log.push(L); n.log = L } n.log0 = off;
  }
  // a chord tone near m that fits everything sounding from t until the next chord
  snap(m, t) { const c = this.now(t + .1), pcs = c ? c.pcs : [this.key, md(this.key + 4, 12), md(this.key + 7, 12)]; let best = null; for (let d = -6; d <= 6; d++) { const q = m + d, pc = md(q, 12); if (pcs.includes(pc) && this.ok(pc, t) && (best === null || Math.abs(d) < Math.abs(best - m))) best = q } return [best, c, this.damp(t)] }
  bell(m, g, at, voice = 'bell') { const t = Math.max(at ?? this.x.currentTime, this.x.currentTime) + .02; const [q, c, dm] = this.snap(m, t); if (q === null) return; this.pno(q, t, Math.max(.16, Math.min(.42, g * 16)), voice, c, dm, { atk: t - this.lastNoteT > 7 ? .16 : null }); this.lastNoteT = t }
  // a star-gallop step: at most one soft high note every 5 s, never just after a chord change, dark (no partials above ~3.8 kHz)
  spark(m, g) { const t = this.x.currentTime, c = this.now(t + .1); if (t - this.sparkT < 5 || (c && t - c.cs < HOLD)) return; this.sparkT = t; this.bell(m, g, t, 'spark') }
  // the soft rolled chord at the end of a transformation, or when the sky turns: an open voicing up from a low root, then the main motif once, whole
  chord() {
    const t = this.x.currentTime + .05; if (!this.now(t + .2)) this.close(t); let c = this.now(t + .2) || this.now(t + .8); if (!c) return; if (this.damp(t) - t < 4 && this.now(this.damp(t) + .1)) c = this.now(this.damp(t) + .1); // the chord is about to change: roll the next one as it comes
    const r = 45 + md(c.pcs[0] - 45, 12), ms = [], st = Math.max(t, c.cs + .1);
    for (const iv of [0, 7, 12, 16, 19, 24]) { if (ms.length >= 4) break; let m = null; for (let d = 0; d <= 2 && m === null; d++) for (const q of [r + iv - d, r + iv + d]) if (m === null && c.pcs.includes(md(q, 12)) && (!ms.length || q - ms[ms.length - 1] >= 3) && this.ok(md(q, 12), st)) m = q; if (m !== null && !ms.includes(m)) ms.push(m) }
    const dm = this.damp(st); ms.forEach((m, i) => { const ti = st + i * .26; if (ti < dm - 1.5) this.pno(m, ti, (.30 - i * .025) * (1 - .3 * this.st.swell), 'chord', c, dm - .5, { atk: .08 }) /* (round 4: the roll lets go a little earlier than the melody, so its tail is gone when the next chord begins) */ });
    this.hush(st); // the roll takes the place of a statement under way
    this.lastNoteT = st; this.wantMain = 1; this.melT = st + 3.5; this.noGapUntil = Math.max(this.noGapUntil, t + 8);
  }
  // the melody stops from t0 on: pending notes are dropped, and notes already scheduled that have not begun are silenced (and taken out of the log); notes that have begun ring on
  hush(t0) { const now = this.x.currentTime; this.ev = this.ev.filter(e => e.voice !== 'pno' || e.t < t0); for (const q of this.pn) if (q.mel && q.t0 >= t0 - .01 && q.t0 > now + .02) { q.e.gain.cancelScheduledValues(0); q.e.gain.setValueAtTime(0, now); q.end = 0; if (this.log && q.log) { const i = this.log.indexOf(q.log); if (i >= 0) this.log.splice(i, 1) } } }
  // a transformation begins (v > 0) or ends (v = 0): fuller strings now, more notes, and no silence until well after it ends
  lift(v) {
    const t = this.x.currentTime; this.sw = v; if (v <= .3) { this.noGapUntil = t + 8; if (this.sw0 > .3) { this.liftEnd = t; this.hush(t + .3); this.melT = Math.max(this.melT, t + 6) } this.sw0 = v; return } /* the end of a transformation is a release: a breath before the next phrase */ this.sw0 = v; this.noGapUntil = 1e9; this.close(t); const c = this.now(t + .3);
    if (c) { if (c.done) this.swl(c, t + .1); else c.want = 1 } this.melT = Math.min(this.melT, Math.max(t + 3, this.busy()));
  }
  update(st) {
    const x = this.x, t = x.currentTime, dt = Math.max(0, Math.min(1, t - this.lastT)); this.lastT = t; const S = this.st, k = Math.min(1, dt / 2.2), f = this.force || {}, R = () => this.r();
    S.rest += ((f.rest ?? st.rest ?? 0) - S.rest) * k; S.move += ((f.move ?? st.move ?? 1) - S.move) * Math.min(1, dt / 3); S.rim += ((f.rim ?? st.rim ?? 0) - S.rim) * Math.min(1, dt / 1.5); S.swell += ((f.swell ?? Math.max(this.sw, st.swell || 0)) - S.swell) * Math.min(1, dt / 9); // round 4: slower, a crescendo: the swell rises like a long breath (10-90% in about 20 s) and falls the same way
    // arriving at the rim: the music opens at once (air, wider, a phrase soon) and does not fall silent for a while
    if (S.rim > .2 && !this.rimUp) { this.rimUp = 1; this.rimAt = t; this.noGapUntil = Math.max(this.noGapUntil, t + 30); this.close(t); this.ev = this.ev.filter(e => !(e.voice === 'pno' && e.s && e.t > t + LOOK && this.st.swell < .35)); this.melT = Math.min(this.melT, Math.max(t + 2, this.busy())) } // a walking phrase under way stops after the notes already begun, and the rim's phrase comes 2 s later, high
    else if (S.rim < .1 && this.rimUp) { this.rimUp = 0; this.prevAir = null; for (const n of this.airN) if (n.end > t) { const g = n.e.gain; g.cancelAndHoldAtTime ? g.cancelAndHoldAtTime(t) : g.cancelScheduledValues(t); g.setTargetAtTime(0, t, 2.5); if (n.L.off > t + 6) n.L.off = +(t + 6).toFixed(3) } this.airN = [] } // round 4 (fix): leaving the rim really ends the rim's colour; the air tones fade over ~6 s
    { const g = this.rimUp ? Math.max(.85, S.rim) : S.rim; this.ro += (g - this.ro) * Math.min(1, dt / (g > this.ro ? .8 : 4)) } // the rim's openness: up within 2 s of arrival (reverb, brightness, width), back down within about 10 s of leaving
    // the horse stops (and does not lie down): a breath of 6-10 s before the next statement, so standing is sparser than walking
    if (S.move < .5 && S.rest < .5) { if (!this.stilled) { this.stilled = 1; if (t - this.rimAt > 10 && this.sw <= .3) this.melT = Math.max(this.melT, t + this.rn(6, 10)) } } else if (S.move > .7) this.stilled = 0;
    // waking from rest: the next statement comes soon, at walking pace
    if (S.rest > .5) this.resting = 1; else if (this.resting && S.rest < .3) { this.resting = 0; this.melT = Math.min(this.melT, Math.max(t + this.rn(2, 4), this.busy())) }
    while (this.planT < t + HOR) this.plan();
    for (const c of this.chords) if (!c.done && c.cs < t + LOOK) { c.done = 1; this.strings(c, Math.max(c.cs, t + .05)) }
    const cc = this.now(t + .1); if (cc && cc.done && this.rimUp && S.swell < .35) this.airv(cc, t + .1);
    // the melody, one statement at a time
    let guard = 0; while (this.melT < t + LOOK && guard++ < 4) { const c = this.now(this.melT); if (!c) { const nx = this.chords.filter(q => q.cs > this.melT).sort((a, b) => a.cs - b.cs)[0]; this.melT = nx ? nx.cs + this.rn(2.5, 4.5) : this.melT + 2; continue } if (c.afterGap && this.melT < c.cs + 3) { this.melT = c.cs + this.rn(3, 5); continue } if (c.long && this.sw <= .3 && t - this.rimAt > 25 && this.melT < c.cs + (c.ce - c.cs) * .5) { this.melT = c.cs + (c.ce - c.cs) * .5 + this.rn(0, 2); continue } /* a long chord is held under a silence of the melody first */ this.melT = this.statement(Math.max(this.melT, t + .1)) }
    // in a transformation: a slow arpeggio of chord tones over it (one note every 5-6.5 s), held back just after a chord change and near a star step
    while (S.swell > .7 && this.sw > .3 && this.arpT < t + LOOK) { const ta = Math.max(this.arpT, t + .1), c = this.now(ta); this.arpT = ta + .5; if (!c || ta - c.cs < HOLD || ta - this.sparkT < 2) continue; const ts = []; for (let m = 64; m <= 84; m++) if (c.pcs.includes(md(m, 12)) && this.ok(md(m, 12), ta)) ts.push(m); if (!ts.length) continue; const m = ts[R() * ts.length | 0]; this.ev.push({ t: ta, m, v: .14 + .06 * S.swell, voice: 'arp', c }); this.ev.sort((a, b) => a.t - b.t); this.arpT = ta + this.rn(5, 6.5) }
    while (this.ev.length && this.ev[0].t < t + LOOK) { const e = this.ev.shift(); if (e.t < t) continue; this.pno(e.m, e.t, Math.max(.1, e.v * (1 - .12 * S.rest) * (1 - .1 * S.swell)), e.voice, e.c, this.damp(e.t), { atk: e.atk, tag: e.tag, rel: e.rel }) }
    this.chords = this.chords.filter(c => c.ce + 30 > t); const p = (a, v, k = .8) => a.setTargetAtTime(v, t, k);
    p(this.bus.gain, LEV * (1 + .3 * S.swell) * (1 + .2 * this.ro), 1); /* round 4: the rim opens a little louder too (+1.6 dB), the swell rises about 3-4 dB above that */ p(this.sb.gain, .756 * (1 - .3 * S.rest) * (1 + .3 * S.swell), 1.5); /* in a transformation the strings carry the swell (slow) and the piano steps back, so the level rises like a breath, without piano surges */ p(this.slp.frequency, 820 + 500 * this.ro + 700 * S.swell - 260 * S.rest); p(this.send.gain, .45 + .2 * this.ro + .05 * S.swell, .5); p(this.pb.gain, 1.8 * (1 - .1 * S.rest) * (1 - .3 * S.swell));  // the piano leads, the strings are a bed under it (strings -1.5 dB, piano +5 dB against round 1: same music level)
  }
  info() { const t = this.x.currentTime, c = this.now(t); return { t: +t.toFixed(2), key: NM[this.key], chord: c ? c.name : 'silence', rest: +this.st.rest.toFixed(2), rim: +this.st.rim.toFixed(2), open: +this.ro.toFixed(2), move: +this.st.move.toFixed(2), swell: +this.st.swell.toFixed(2), theme: 'M' + this.theme, nextPhrase: +this.melT.toFixed(1), pending: this.ev.length, chords: this.chords.length } }
}
