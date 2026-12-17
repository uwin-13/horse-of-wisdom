# Numbers for the offline sound render (numpy only). usage: python3 test/analyze_audio.py [DIR=out/audio] [--json]
# Reads DIR/mix.wav (+ mix_music.wav, mix.json) and DIR/air_1.0.wav, air_0.7.wav from test/render_audio.py.
import sys, os, json, struct
import numpy as np
D = next((a for a in sys.argv[1:] if not a.startswith('--')), os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'out/audio'))
MEL = {'pno', 'pnoB', 'bell', 'spark', 'chord', 'arp'}; CHD = {'str', 'bass', 'air', 'swl'}; BAD = {1, 6, 11}
def wav(p):
    b = open(p, 'rb').read(); fmt = ch = sr = bits = None; i = 12; data = None
    while i < len(b) - 8:
        cid, n = b[i:i + 4], struct.unpack('<I', b[i + 4:i + 8])[0]
        if cid == b'fmt ': fmt, ch, sr = struct.unpack('<HHI', b[i + 8:i + 16]); bits = struct.unpack('<H', b[i + 22:i + 24])[0]
        if cid == b'data': data = b[i + 8:i + 8 + n]
        i += 8 + n + (n & 1)
    x = np.frombuffer(data, '<f4' if fmt == 3 else '<i2').astype(np.float64)
    if fmt != 3: x /= 32768.0
    return x.reshape(-1, ch).T, sr
db = lambda v: 20 * np.log10(max(v, 1e-12))
def rms(x): return float(np.sqrt(np.mean(np.square(x))))
def kweight(f, fs):  # |H(f)|^2 of the BS.1770 K-weighting (shelf + high-pass), any sample rate
    def resp(b, a):
        z = np.exp(-2j * np.pi * f / fs); return np.abs((b[0] + b[1] * z + b[2] * z * z) / (1 + a[1] * z + a[2] * z * z)) ** 2
    G, Q, fc = 3.99984385397, .7071752369554193, 1681.9744509555319; K = np.tan(np.pi * fc / fs); Vh = 10 ** (G / 20); Vb = Vh ** .499666774155; a0 = 1 + K / Q + K * K
    s1 = resp([(Vh + Vb * K / Q + K * K) / a0, 2 * (K * K - Vh) / a0, (Vh - Vb * K / Q + K * K) / a0], [1, 2 * (K * K - 1) / a0, (1 - K / Q + K * K) / a0])
    fc, Q = 38.13547087613982, .5003270373253953; K = np.tan(np.pi * fc / fs); a0 = 1 + K / Q + K * K
    return s1 * resp([1, -2, 1], [1, 2 * (K * K - 1) / a0, (1 - K / Q + K * K) / a0])
def lufs(x, sr):  # gated integrated loudness, 400 ms blocks, 75% overlap; K-weighting applied per block in the frequency domain (approximation)
    n = int(.4 * sr); h = n // 4; W = kweight(np.fft.rfftfreq(n, 1 / sr), sr); w = np.full(n // 2 + 1, 2.0); w[0] = 1; w[-1] = 1 if n % 2 == 0 else 2
    z = []
    for s in range(0, x.shape[1] - n, h):
        e = 0
        for c in x: X = np.fft.rfft(c[s:s + n]); e += np.sum(np.abs(X) ** 2 * W * w) / n / n
        z.append(e)
    z = np.array(z); L = -.691 + 10 * np.log10(np.maximum(z, 1e-20)); z1 = z[L > -70]
    if not len(z1): return -99.0, np.array([])
    g = -.691 + 10 * np.log10(np.mean(z1)) - 10; z2 = z[(L > -70) & (L > g)]
    return float(-.691 + 10 * np.log10(np.mean(z2))), L
def true_peak(x):  # 4x oversampled peak around the loudest samples (windowed sinc, 32 taps)
    best = 0.0; k = np.arange(-15, 17)
    for c in x:
        a = np.abs(c); thr = max(a.max() * .7, np.sort(a)[-min(4000, len(a))]); idx = np.nonzero(a >= thr)[0]; idx = idx[(idx > 20) & (idx < len(c) - 20)][:20000]
        best = max(best, a.max())
        for fr in (.25, .5, .75):
            t = fr - k; ker = np.sinc(t) * (.5 + .5 * np.cos(np.pi * t / 17)); v = c[idx[:, None] + k[None, :]] @ ker; best = max(best, float(np.abs(v).max()) if len(v) else 0)
    return best
def attacks(m, sr, notes):  # 10-90% rise of each piano/bell onset in the dry music stem, at the note's own fundamental (20 ms complex demodulation)
    out = []; skipped = 0; W = int(.02 * sr)
    for e in notes:
        t0 = e['t']
        if any(o is not e and o['t'] < t0 and o['off'] > t0 and (o['midi'] - e['midi']) % 12 == 0 for o in notes): skipped += 1; continue  # same pitch class still ringing: the two interfere, not measurable
        f = 440 * 2 ** ((e['midi'] - 69) / 12); a, b = int((t0 - .08) * sr), int((t0 + .35) * sr)
        if a < 0 or b > len(m): continue
        n = np.arange(a, b); z = m[a:b] * np.exp(-2j * np.pi * f * n / sr); cs = np.concatenate([[0], np.cumsum(z)]); env = np.abs(cs[W:] - cs[:-W]) / W
        tt = (np.arange(len(env)) + a + W / 2) / sr - t0; pb = np.mean(env[(tt > -.05) & (tt < -.015)]); k = (tt >= -.015) & (tt < .3); amp = np.maximum(env[k] - pb, 0); ts = tt[k]; pk = amp.max()
        if pk < 2 * pb or pk < 1e-5: skipped += 1; continue  # hidden under other sound at that pitch
        i9 = np.argmax(amp >= .9 * pk); i1 = np.argmax(amp >= .1 * pk); out.append((float(ts[i9] - ts[i1]), t0, e['voice'], e['midi']))
    return out, skipped
def chroma(m, sr, hop=.5):
    n = 8192; fr = np.fft.rfftfreq(n, 1 / sr); ok = (fr > 60) & (fr < 4200); pc = (np.round(12 * np.log2(fr[ok] / 440)) + 9).astype(int) % 12; H = int(hop * sr); win = np.hanning(n); C = []
    for s in range(0, len(m) - n, H):
        X = np.abs(np.fft.rfft(m[s:s + n] * win))[ok] ** 2; C.append(np.bincount(pc, X, 12))
    return np.array(C)
def window_sim(F, per, wlen, step, valid):  # cosine similarity of mean-centred feature sequences, best pair of windows that do not overlap
    W = int(wlen / per); S = max(1, int(step / per)); idx = np.array([i for i in range(0, len(F) - W, S) if valid(i * per, (i + W) * per)])
    if len(idx) < 2: return (0, 0, 0), 0, len(idx)
    V = np.array([F[i:i + W].ravel() - F[i:i + W].mean() for i in idx]); V /= np.linalg.norm(V, axis=1, keepdims=True) + 1e-12
    M = V @ V.T; far = np.abs(idx[:, None] - idx[None, :]) * per >= wlen; M = np.where(far, M, -2); k = np.unravel_index(np.argmax(M), M.shape)
    return (float(M[k]), float(idx[k[0]] * per), float(idx[k[1]] * per)), float(np.median(M[far])), len(idx)
def event_sim(notes, T, wlen=20, step=.5, q=.5, pc=False):  # share of the same (onset time within the window, pitch) events between two windows
    best = (0, 0, 0); ws = []
    for s in np.arange(0, T - wlen, step):
        ev = set((round((e['t'] - s) / q), (e['midi'] % 12 if pc else e['midi'])) for e in notes if s <= e['t'] < s + wlen); ws.append((s, ev))
    for i in range(len(ws)):
        for j in range(i + 1, len(ws)):
            (a, A), (b, B) = ws[i], ws[j]
            if b - a < wlen or len(A) < 8 or len(B) < 8: continue
            sim = len(A & B) / max(len(A), len(B))
            if sim > best[0]: best = (sim, a, b)
    return best
R = {}
x, sr = wav(os.path.join(D, 'mix.wav')); meta = json.load(open(os.path.join(D, 'mix.json'))); T = x.shape[1] / sr; log = meta['log']
R['seconds'] = round(T, 1); R['sample_rate'] = sr
R['rms_dbfs'] = round(db(rms(x)), 2); L, Lb = lufs(x, sr); R['lufs_k_weighted_approx'] = round(L, 2)
R['sample_peak_dbfs'] = round(db(np.abs(x).max()), 2); R['true_peak_dbtp'] = round(db(true_peak(x)), 2); R['clipped_samples'] = int(np.sum(np.abs(x) >= 1.0))
mp = os.path.join(D, 'mix_music.wav')
if os.path.exists(mp):
    m, _ = wav(mp); m = m[0]; R['music_rms_dbfs'] = round(db(rms(m)), 2); R['music_true_peak_dbtp'] = round(db(true_peak(m[None])), 2)
    fr = int(.5 * sr); E = np.array([rms(m[i:i + fr]) for i in range(0, len(m) - fr, fr)]); sil = E < 10 ** (-60 / 20); runs = []; r = 0
    for s in sil: r = r + 1 if s else (runs.append(r) or 0)
    runs.append(r); R['music_silent_share'] = round(float(sil.mean()), 3); R['music_longest_silence_s'] = round(max(runs) * .5, 1); R['music_silences_over_8s'] = int(sum(1 for q in runs if q * .5 >= 8))
    ph = meta['scenario']; R['music_rms_by_phase_dbfs'] = {}; R['notes_per_min_by_phase'] = {}
    for i, (a, n) in enumerate(ph):
        b = ph[i + 1][0] if i + 1 < len(ph) else T; b = min(b, T)
        if b <= a: continue
        R['music_rms_by_phase_dbfs'][f'{n} {a}-{int(b)}s'] = round(db(rms(m[int(a * sr):int(b * sr)])), 1); R['notes_per_min_by_phase'][f'{n} {a}-{int(b)}s'] = round(sum(1 for e in log if e['voice'] in MEL and a <= e['t'] < b) / (b - a) * 60, 1); R.setdefault('piano_melody_per_min_by_phase', {})[f'{n} {a}-{int(b)}s'] = round(sum(1 for e in log if e['voice'] == 'pno' and a <= e['t'] < b) / (b - a) * 60, 1)
    mel = [e for e in log if e['voice'] in MEL]; at, sk = attacks(m, sr, mel); ra = sorted(a[0] for a in at)
    R['attack_param_min_ms'] = round(1000 * min(e['atk'] for e in log), 1) if log else None
    R['attack_measured'] = {'onsets_measured': len(at), 'of': len(mel), 'skipped_unmeasurable': sk, 'method': 'fundamental demodulated with a 20 ms window: a click reads about 16 ms, a 25 ms linear attack about 25 ms, a 50 ms attack about 42 ms', 'rise10_90_min_ms': round(1000 * ra[0], 1) if ra else None, 'rise10_90_p5_ms': round(1000 * ra[len(ra) // 20], 1) if ra else None, 'rise10_90_median_ms': round(1000 * ra[len(ra) // 2], 1) if ra else None, 'fastest': [dict(ms=round(a[0] * 1000, 1), t=round(a[1], 2), voice=a[2], midi=a[3]) for a in sorted(at)[:3]]}
    C = chroma(m, sr); en = np.array([rms(m[int(i * .5 * sr):int(i * .5 * sr) + 8192]) for i in range(len(C))]); valid = lambda a, b: np.mean(en[int(a / .5):int(b / .5)] > 10 ** (-55 / 20)) > .5
    (s, a, b), med, nw = window_sim(C / (C.sum(1, keepdims=True) + 1e-12), .5, 20, .5, valid)
    R['repetition_audio_chroma_20s'] = {'max_similarity': round(s, 3), 'at_s': [a, b], 'median': round(med, 3), 'windows': nw, 'note': '1.0 = identical 20 s of pitch content; cosine of mean-centred 0.5 s chroma sequences, windows that do not overlap. A held chord heard twice also scores high here'}
    Cn = C / (C.sum(1, keepdims=True) + 1e-12); Fx = np.maximum(np.diff(np.sqrt(C), axis=0), 0); Fx = np.vstack([Fx[:1] * 0, Fx]); (s, a, b), med, nw = window_sim(Fx, .5, 20, .5, valid)
    R['repetition_audio_chroma_onsets_20s'] = {'max_similarity': round(s, 3), 'at_s': [a, b], 'median': round(med, 3), 'note': 'the same, on the rise of each pitch class from one half second to the next (new notes only): this is what hears a repeated melody'}
    s, a, b = event_sim(mel, T); s2, a2, b2 = event_sim(mel, T, pc=True); s3, a3, b3 = event_sim(mel + [e for e in log if e['voice'] in CHD], T)
    R['repetition_note_events_20s'] = {'melody_max_share_same_events': round(s, 3), 'at_s': [float(a), float(b)], 'with_chord_notes_max': round(s3, 3), 'with_chords_at_s': [float(a3), float(b3)], 'melody_pitch_class_only_max': round(s2, 3), 'pc_at_s': [float(a2), float(b2)], 'note': 'share of (onset within 0.5 s, pitch) events two non-overlapping 20 s windows have in common (windows with 8+ events)'}
# longest melody passage heard twice: same pitches (or same intervals, i.e. transposed) with the same rhythm (each gap within 20%), not overlapping
mo = sorted([e for e in log if e['voice'] in ('pno', 'pnoB', 'arp', 'spark')], key=lambda e: e['t'])
def longest(key):
    best = (0, 0, 0, 0)
    for i in range(len(mo)):
        for j in range(i + 1, len(mo)):
            n = 0
            while j + n + 1 < len(mo) and i + n + 1 < j and mo[i + n + 1]['t'] < mo[j]['t'] - 0 and key(i + n, i + n + 1) == key(j + n, j + n + 1):
                a, b = mo[i + n + 1]['t'] - mo[i + n]['t'], mo[j + n + 1]['t'] - mo[j + n]['t']
                if abs(a - b) > .2 * max(a, b): break
                n += 1
            if n + 1 > best[0]: best = (n + 1, mo[i]['t'], mo[j]['t'], mo[i + n]['t'] - mo[i]['t'])
    return best
a = longest(lambda p, q: (mo[p]['midi'], mo[q]['midi'])); b = longest(lambda p, q: mo[q]['midi'] - mo[p]['midi'])
R['repetition_melody'] = {'longest_exact_repeat_notes': a[0], 'exact_at_s': [round(a[1], 1), round(a[2], 1)], 'exact_span_s': round(a[3], 1), 'longest_transposed_repeat_notes': b[0], 'transposed_at_s': [round(b[1], 1), round(b[2], 1)], 'note': 'motifs are 3-6 notes and are meant to come back changed; a long exact run would be an obvious repeat'}
# clashes from the note log: melodic notes against chord and bass notes sounding at the same time
mel = [e for e in log if e['voice'] in MEL]; chd = [e for e in log if e['voice'] in CHD]; bad = []; mm = 0
for e in mel:
    hit = [c for c in chd if c['t'] < e['off'] and e['t'] < c['off'] and (e['midi'] - c['midi']) % 12 in BAD]
    if hit: bad.append((e['t'], e['midi'], e['voice'], e['chord'], [(c['midi'], c['voice'], c['chord']) for c in hit[:3]]))
ms = sorted(mel, key=lambda e: e['t'])
for i, e in enumerate(ms):
    for f in ms[i + 1:i + 12]:
        if f['t'] < e['off'] and (f['midi'] - e['midi']) % 12 in BAD: mm += 1
R['notes'] = {'melodic': len(mel), 'chord_and_bass': len(chd), 'by_voice': {v: sum(1 for e in log if e['voice'] == v) for v in sorted(set(e['voice'] for e in log))}, 'chords': len(set((e['t'], e['chord']) for e in chd if e['voice'] == 'bass'))}
R['clashes_melody_vs_chord'] = {'count': len(bad), 'examples': bad[:5]}; R['clashes_melody_vs_melody_ringing'] = mm
# the same with every chord/bass note held on for its reverb (+1.5 s after its logged -20 dB point) and every melodic note for 1 s after its own end: the wet check
# (a chord note counts from when its slow attack has reached about -20 dB of its level: 15% of its attack time)
WET = 1.5; badw = [(e['t'], e['midi'], e['voice'], e['chord'], [(c['midi'], c['voice'], c['chord']) for c in chd if c['t'] + .15 * c['atk'] < e['off'] + 1.0 and e['t'] < c['off'] + WET and (e['midi'] - c['midi']) % 12 in BAD][:3]) for e in mel]
badw = [b for b in badw if b[4]]; R['clashes_melody_vs_chord_wet'] = {'count': len(badw), 'of': len(mel), 'chord_tail_extra_s': WET, 'melody_tail_extra_s': 1.0, 'chord_counts_from': '15% of its attack', 'examples': badw[:6]}
# motifs and phrases: statements as tagged by the composer, and piano phrases as heard (piano notes separated by under 3.5 s)
tags = [e for e in log if e.get('motif')]; pn = sorted([e for e in log if e['voice'] == 'pno'], key=lambda e: e['t']); ph = []; cur = []
for e in pn:
    if cur and e['t'] - cur[-1]['t'] > 3.5: ph.append(cur); cur = []
    cur.append(e)
if cur: ph.append(cur)
from collections import Counter
R['motifs'] = {'statements': len(tags), 'by_motif': dict(Counter(e['motif'].split()[0] for e in tags)), 'forms': dict(Counter(' '.join(w for w in e['motif'].split(' on ')[0].split()[1:] if not w.startswith('sequence')) for e in tags).most_common(12)), 'piano_phrases': len(ph), 'notes_per_phrase_mean': round(float(np.mean([len(p) for p in ph])), 2) if ph else 0, 'share_phrases_3plus_notes': round(float(np.mean([len(p) >= 3 for p in ph])), 2) if ph else 0, 'first_statements': [(round(e['t'], 1), e['motif']) for e in tags[:40]]}
# Round 3: phrases as heard (repeated-note steps, single-note phrases), silences with where they are, short-term loudness (3 s) of the music and the mix
steps = [(p[i]['midi'], p[i + 1]['midi']) for p in ph for i in range(len(p) - 1) if p[i + 1]['t'] - p[i]['t'] > .1]  # (a harmony note 30-60 ms after its melody note is not a step)
R['phrases'] = {'piano_phrases': len(ph), 'single_note_phrases': sum(1 for p in ph if len(p) == 1), 'single_note_at_s': [round(p[0]['t'], 1) for p in ph if len(p) == 1][:20], 'two_note_phrases': sum(1 for p in ph if len(p) == 2), 'steps': len(steps), 'repeated_note_steps': sum(1 for a, b in steps if a == b), 'repeated_note_share': round(sum(1 for a, b in steps if a == b) / max(1, len(steps)), 3), 'note': 'phrase = plain piano melody notes (voice pno) less than 3.5 s apart'}
if os.path.exists(mp):
    sil_runs = []; r0 = None
    for i, s_ in enumerate(list(sil) + [False]):
        if s_ and r0 is None: r0 = i
        if not s_ and r0 is not None:
            if (i - r0) * .5 >= 8: sil_runs.append([r0 * .5, round((i - r0) * .5, 1)])
            r0 = None
    R['music_silences_over_8s_at'] = sil_runs
    def shortterm(x_, sr_):  # 3 s short-term loudness every 0.5 s (K-weighted approximation, no gating)
        n = int(.4 * sr_); h = n // 4; W = kweight(np.fft.rfftfreq(n, 1 / sr_), sr_); w = np.full(n // 2 + 1, 2.0); w[0] = 1; w[-1] = 1; z = []
        for s0 in range(0, x_.shape[1] - n, h): z.append(sum(np.sum(np.abs(np.fft.rfft(c[s0:s0 + n])) ** 2 * W * w) / n / n for c in x_))
        z = np.array(z); k = 30; zs = np.convolve(z, np.ones(k) / k, 'valid'); tt = (np.arange(len(zs)) * h + n / 2) / sr_ + 1.5; idx = np.arange(0, len(zs), 5)
        return tt[idx], -.691 + 10 * np.log10(np.maximum(zs[idx], 1e-20))
    tm, Sm = shortterm(m[None], sr); tx, Sx = shortterm(x, sr); R['shortterm_3s'] = {}
    for i, (a_, n_) in enumerate(ph_ := meta['scenario']):
        b_ = ph_[i + 1][0] if i + 1 < len(ph_) else T; k_ = (tm >= a_) & (tm < b_); k2 = (tm >= a_ + 3) & (tm < b_)
        if not k_.any(): continue
        rise = max([Sm[j] - Sm[j - 6] for j in np.nonzero(k2)[0] if j >= 6 and Sm[j - 6] > -60] or [0])  # largest rise within 3 s (6 steps of 0.5 s)
        R['shortterm_3s'][f'{n_} {a_}-{int(b_)}s'] = {'music_max_lufs': round(float(Sm[k_].max()), 1), 'music_median_lufs': round(float(np.median(Sm[k_])), 1), 'music_max_rise_in_3s_lu': round(float(rise), 1), 'mix_median_lufs': round(float(np.median(Sx[k_])), 1)}
    R['shortterm_3s_note'] = 'music = dry music bus (before reverb and compressor), mix = full output; 3 s windows every 0.5 s'
    json.dump({'t': tm.tolist(), 'music': Sm.tolist(), 'mix': Sx.tolist()}, open(os.path.join(D, 'shortterm.json'), 'w'))
# wind + leaves + grass before (x1.0 = v2 exactly) and after (x0.7), sections: calm 0-30 s, gusty 30-60 s, rim 60-90 s
pa, pb = os.path.join(D, 'air_1.0.wav'), os.path.join(D, 'air_0.7.wav')
if os.path.exists(pa) and os.path.exists(pb):
    a, _ = wav(pa); b, _ = wav(pb); ja = json.load(open(pa[:-4] + '.json')); jb = json.load(open(pb[:-4] + '.json')); ga = np.array(ja['gains']); gb = np.array(jb['gains'])
    out = {'note': 'same seed and wind; 0.7 = -3.10 dB; output measured after the compressor and limiter; "before" = air factor 1.0 with v2\'s rim drive .30, which is v2 to the letter; "after" = the page (x0.7, rim drive eased to .20)'}
    for nm, s0, s1 in (('all', 3, 90), ('calm', 3, 30), ('gusty', 33, 60), ('rim', 63, 90)):
        i0, i1 = int(s0 * sr), int(min(s1, a.shape[1] / sr) * sr); ra, rb = rms(a[:, i0:i1]), rms(b[:, i0:i1]); k = (ga[:, 0] >= s0) & (ga[:, 0] < s1); A_ = ga[k, 1:]; B_ = gb[k, 1:]; nz = A_ > 1e-4
        out[nm] = {'rms_before_dbfs': round(db(ra), 2), 'rms_after_dbfs': round(db(rb), 2), 'output_ratio': round(rb / ra, 4), 'change_db': round(db(rb / ra), 2), 'node_gain_ratio_min': round(float((B_[nz] / A_[nz]).min()), 4), 'node_gain_ratio_max': round(float((B_[nz] / A_[nz]).max()), 4)}
        if 'targets' in jb:
            TG = np.array(jb['targets']); kk = (TG[:, 0] >= s0) & (TG[:, 0] < s1); w_, o_, q_ = TG[kk, 1], TG[kk, 2], TG[kk, 3]
            if TG.shape[1] > 11:  # round 4: the gains follow wg (the rim's extra drive .20 instead of .30); away from the rim wg == w. Report both: against v2's formula with v2's drive, and with the eased drive
                v2w = np.stack([(.15 + .50 * w_) * q_, (.02 + .26 * w_ * w_) * q_, .30 * np.maximum(0, w_ - .45) * q_, (.10 + 1.15 * o_ * o_) * q_, .75 * np.maximum(0, o_ - .35) * q_, (.006 + .085 * w_ * w_) * q_], 1); ok0 = v2w > 1e-6; g0 = TG[kk, 5:11]
                out[nm]['targets_vs_v2_formula_with_v2_rim_drive_ratio'] = [round(float((g0[ok0] / v2w[ok0]).min()), 5), round(float((g0[ok0] / v2w[ok0]).max()), 5)]; out[nm]['v2_drive_w_range'] = [round(float(w_.min()), 2), round(float(w_.max()), 2)]; w_ = TG[kk, 11]; out[nm]['rim_eased_drive_wg_range'] = [round(float(w_.min()), 2), round(float(w_.max()), 2)]
            v2 = np.stack([(.15 + .50 * w_) * q_, (.02 + .26 * w_ * w_) * q_, .30 * np.maximum(0, w_ - .45) * q_, (.10 + 1.15 * o_ * o_) * q_, .75 * np.maximum(0, o_ - .35) * q_, (.006 + .085 * w_ * w_) * q_], 1); got = TG[kk, 5:11]; ok_ = v2 > 1e-6
            out[nm]['targets_vs_v2_formula_ratio'] = [round(float((got[ok_] / v2[ok_]).min()), 5), round(float((got[ok_] / v2[ok_]).max()), 5)]; out[nm]['gust_drive_w_range'] = [round(float(w_.min()), 2), round(float(w_.max()), 2)]; out[nm]['leaves_drive_o_range'] = [round(float(o_.min()), 2), round(float(o_.max()), 2)]
    pr = os.path.join(D, 'air_0.7_rim30.wav')
    if os.path.exists(pr):  # round 4: x0.7 with v2's rim drive, against v2: the plain 0.7 factor everywhere, rim included; and the page against it: what the eased rim drive adds at the rim
        r_, _ = wav(pr); out['plain_0.7_with_v2_rim_drive'] = {nm: {'output_ratio_vs_v2': round(rms(r_[:, int(s0 * sr):int(s1 * sr)]) / rms(a[:, int(s0 * sr):int(s1 * sr)]), 4), 'page_vs_this_db': round(db(rms(b[:, int(s0 * sr):int(s1 * sr)]) / rms(r_[:, int(s0 * sr):int(s1 * sr)])), 2)} for nm, s0, s1 in (('all', 3, 90), ('calm', 3, 30), ('gusty', 33, 60), ('rim', 63, 90))}
    ps = os.path.join(D, 'air_0.7_soft.wav')
    if os.path.exists(ps):
        c_, _ = wav(ps); out['proposal_soft_shelf_-5dB_above_3.5kHz'] = {'rms_dbfs': round(db(rms(c_[:, 3 * sr:])), 2), 'lufs': round(lufs(c_[:, 3 * sr:], sr)[0], 2), 'lufs_without': round(lufs(b[:, 3 * sr:], sr)[0], 2), 'note': 'OFF in the page; for the owner to decide'}
    R['wind_leaves_grass'] = out
# balance: music alone (with hooves and owl) and wind+leaves+grass alone through the same output chain, the opening walk (5-150 s) and rest (150-300 s)
qm, qw = os.path.join(D, 'bal_music.wav'), os.path.join(D, 'bal_air.wav')
if os.path.exists(qm) and os.path.exists(qw):
    xm, _ = wav(qm); xw, _ = wav(qw); R['balance_music_vs_air'] = {}
    for nm, s0, s1 in (('walk', 5, 150), ('rest', 150, 300)):
        i0, i1 = s0 * sr, min(s1 * sr, xm.shape[1]); R['balance_music_vs_air'][nm] = {'music_lufs': round(lufs(xm[:, i0:i1], sr)[0], 1), 'wind_leaves_grass_lufs': round(lufs(xw[:, i0:i1], sr)[0], 1), 'music_rms_dbfs': round(db(rms(xm[:, i0:i1])), 1), 'wind_leaves_grass_rms_dbfs': round(db(rms(xw[:, i0:i1])), 1)}
# hooves, water, crickets and owl through the whole output chain, wind at x1.0 and x0.7: the compressor and limiter apply one gain to everything,
# so their output ratio is that gain ratio (from the logged gain reduction every 0.1 s)
qa, qb = os.path.join(D, 'others_1.0.json'), os.path.join(D, 'others_0.7.json')
if os.path.exists(qa) and os.path.exists(qb):
    A = np.array(json.load(open(qa))['red'])[30:]; B = np.array(json.load(open(qb))['red'])[30:]; n = min(len(A), len(B))
    gA = 10 ** (-(np.abs(A[:n, 1]) + np.abs(A[:n, 2])) / 20); gB = 10 ** (-(np.abs(B[:n, 1]) + np.abs(B[:n, 2])) / 20); r = gB / gA
    xa, _ = wav(qa[:-5] + '.wav'); xb, _ = wav(qb[:-5] + '.wav'); s0 = int(3 * sr)
    R['hooves_water_crickets_owl'] = {'output_gain_ratio_mean': round(float(r.mean()), 4), 'min': round(float(r.min()), 4), 'max': round(float(r.max()), 4), 'compressor_reduction_db_mean_at_1.0': round(float(np.mean(np.abs(A[:n, 1]))), 2), 'at_0.7': round(float(np.mean(np.abs(B[:n, 1]))), 2), 'limiter_reduction_db_mean_at_1.0': round(float(np.mean(np.abs(A[:n, 2]))), 3), 'at_0.7_': round(float(np.mean(np.abs(B[:n, 2]))), 3), 'full_mix_rms_dbfs_1.0_vs_0.7': [round(db(rms(xa[:, s0:])), 2), round(db(rms(xb[:, s0:])), 2)], 'note': '120 s, hooves every 0.55 s, water, crickets, owl, music, stronger wind (rim .2-1). 1.00 = their level is unchanged by the wind cut'}
# round 4: the music as the listener hears it (with its reverb, through the output chain; MUSIC_ALONE=1 render): integrated and 3 s short-term loudness per phase
qx = os.path.join(D, 'music_alone.wav')
if os.path.exists(qx):
    xa_, _ = wav(qx); n = int(.4 * sr); h = n // 4; W = kweight(np.fft.rfftfreq(n, 1 / sr), sr); w = np.full(n // 2 + 1, 2.0); w[0] = 1; w[-1] = 1; z = []
    for s0 in range(0, xa_.shape[1] - n, h): z.append(sum(np.sum(np.abs(np.fft.rfft(c[s0:s0 + n])) ** 2 * W * w) / n / n for c in xa_))
    z = np.array(z); zs = np.convolve(z, np.ones(30) / 30, 'valid'); tt = (np.arange(len(zs)) * h + n / 2) / sr + 1.5; S3 = -.691 + 10 * np.log10(np.maximum(zs, 1e-20)); out = {'integrated_lufs': round(lufs(xa_, sr)[0], 1), 'note': 'music alone incl. reverb, after the compressor and limiter; 3 s short-term (K-weighted approximation); target band -30..-22 LUFS'}
    scen = json.load(open(qx[:-4] + '.json'))['scenario']
    for i, (a_, n_) in enumerate(scen):
        b_ = scen[i + 1][0] if i + 1 < len(scen) else T; k_ = (tt >= a_) & (tt < b_)
        if k_.any(): out[f'{n_} {a_}-{int(b_)}s'] = {'max': round(float(S3[k_].max()), 1), 'median': round(float(np.median(S3[k_][S3[k_] > -70])) if (S3[k_] > -70).any() else -99, 1), 'over_-22_s': round(float((S3[k_] > -22).sum() * h / sr), 1), 'lufs': round(lufs(xa_[:, int(a_ * sr):int(b_ * sr)], sr)[0], 1)}
    R['music_alone_with_reverb'] = out
print(json.dumps(R, indent=1))
