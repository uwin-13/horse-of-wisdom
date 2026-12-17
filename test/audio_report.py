# Pictures and per-section numbers for the offline sound render (needs numpy + matplotlib).
# usage: python3 test/audio_report.py AUDIODIR OUTDIR
# AUDIODIR from test/render_audio.py (mix.wav, mix_music.wav, mix.json), optionally music_only.wav/.json:
# the same scenario and seed rendered with only:'music' (music through the output chain incl. reverb, stereo) for width and loudness.
# Writes OUTDIR/spectrogram_music.png, spectrogram_mix.png, pianoroll.png, loudness.png, sections.txt (+ prints it).
import sys, os, json, struct
import numpy as np
import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
A, O = sys.argv[1], sys.argv[2]; os.makedirs(O, exist_ok=True)
def wav(p):
    b = open(p, 'rb').read(); i = 12; fmt = ch = sr = None; data = None
    while i < len(b) - 8:
        cid, n = b[i:i + 4], struct.unpack('<I', b[i + 4:i + 8])[0]
        if cid == b'fmt ': fmt, ch, sr = struct.unpack('<HHI', b[i + 8:i + 16])
        if cid == b'data': data = b[i + 8:i + 8 + n]
        i += 8 + n + (n & 1)
    x = np.frombuffer(data, '<f4' if fmt == 3 else '<i2').astype(np.float64)
    if fmt != 3: x /= 32768.0
    return x.reshape(-1, ch).T, sr
db = lambda v: 20 * np.log10(np.maximum(v, 1e-12))
def kweight(f, fs):  # BS.1770 K-weighting |H|^2 (same as analyze_audio.py)
    def resp(b, a):
        z = np.exp(-2j * np.pi * f / fs); return np.abs((b[0] + b[1] * z + b[2] * z * z) / (1 + a[1] * z + a[2] * z * z)) ** 2
    G, Q, fc = 3.99984385397, .7071752369554193, 1681.9744509555319; K = np.tan(np.pi * fc / fs); Vh = 10 ** (G / 20); Vb = Vh ** .499666774155; a0 = 1 + K / Q + K * K
    s1 = resp([(Vh + Vb * K / Q + K * K) / a0, 2 * (K * K - Vh) / a0, (Vh - Vb * K / Q + K * K) / a0], [1, 2 * (K * K - 1) / a0, (1 - K / Q + K * K) / a0])
    fc, Q = 38.13547087613982, .5003270373253953; K = np.tan(np.pi * fc / fs); a0 = 1 + K / Q + K * K
    return s1 * resp([1, -2, 1], [1, 2 * (K * K - 1) / a0, (1 - K / Q + K * K) / a0])
def kpow(x, sr, win, hop):  # K-weighted mean-square per block (summed over channels), block starts
    n = int(win * sr); h = int(hop * sr); W = kweight(np.fft.rfftfreq(n, 1 / sr), sr); w = np.full(n // 2 + 1, 2.0); w[0] = 1; w[-1] = 1
    st = np.arange(0, x.shape[1] - n, h); z = np.zeros(len(st))
    for k, s in enumerate(st):
        for c in x: X = np.fft.rfft(c[s:s + n]); z[k] += np.sum(np.abs(X) ** 2 * W * w) / n / n
    return z, st / sr
def integrated(z):  # BS.1770 gating on 400 ms block powers
    L = -.691 + 10 * np.log10(np.maximum(z, 1e-20)); z1 = z[L > -70]
    if not len(z1): return -99.0
    g = -.691 + 10 * np.log10(np.mean(z1)) - 10; z2 = z[(L > -70) & (L > g)]; return float(-.691 + 10 * np.log10(np.mean(z2)))
x, sr = wav(os.path.join(A, 'mix.wav')); m = wav(os.path.join(A, 'mix_music.wav'))[0][0]; meta = json.load(open(os.path.join(A, 'mix.json'))); log = meta['log']; T = x.shape[1] / sr
mo = None; mop = os.path.join(A, 'music_only.wav')
if os.path.exists(mop):
    mo = wav(mop)[0]; ml = json.load(open(os.path.join(A, 'music_only.json')))['log']
    same = len(ml) == len(log) and all(a['t'] == b['t'] and a['midi'] == b['midi'] for a, b in zip(ml, log))
SC = meta['scenario']; SEC = [(a, (SC[i + 1][0] if i + 1 < len(SC) else T), n) for i, (a, n) in enumerate(SC)]
MEL = ['pno', 'pnoB', 'arp', 'spark', 'bell', 'chord']; CHD = ['bass', 'str', 'air', 'swl']
out = []; P = out.append
P(f'render: {T:.1f} s at {sr} Hz, {len(log)} logged notes, seed {meta.get("seed")}')
if mo is not None: P(f'music-only render (same seed and scenario, only:music, stereo with reverb): note log identical to the mix render: {same}')
# loudness of the music alone
z, _ = kpow(m[None], sr, .4, .1); P(f'music bus (dry, mono) integrated loudness: {integrated(z):.1f} LUFS (approx, K-weighted, gated)')
if mo is not None:
    z, _ = kpow(mo, sr, .4, .1); P(f'music alone through output chain incl. reverb (stereo): {integrated(z):.1f} LUFS')
z, _ = kpow(x, sr, .4, .1); P(f'full mix: {integrated(z):.1f} LUFS')
# short-term (3 s) loudness
st_mix, ts = kpow(x, sr, 3, .5); st_mus, _ = kpow(m[None], sr, 3, .5); LS = lambda z: -.691 + 10 * np.log10(np.maximum(z, 1e-20))
st_mo = LS(kpow(mo, sr, 3, .5)[0]) if mo is not None else None
# per-section table
P('\nper section (scenario phase):')
hdr = f'{"section":<22}{"mel notes/min":>14}{"pno/min":>8}{"all notes/min":>14}{"dry music dBFS":>15}{"music ST LUFS med":>18}{"width S/M dB":>13}{"mix ST LUFS med":>16}{"mix peak dBFS":>14}'
P(hdr)
for a, b, n in SEC:
    sel = [e for e in log if a <= e['t'] < b]; mins = (b - a) / 60
    mel = sum(1 for e in sel if e['voice'] in MEL) / mins; pno = sum(1 for e in sel if e['voice'] == 'pno') / mins; al = len(sel) / mins
    dr = db(np.sqrt(np.mean(m[int(a * sr):int(b * sr)] ** 2))); k = (ts + 1.5 >= a) & (ts + 1.5 < b)
    mst = np.median(st_mo[k]) if st_mo is not None else np.median(LS(st_mus[k]))
    if mo is not None:
        s = mo[:, int(a * sr):int(b * sr)]; M_, S_ = (s[0] + s[1]) / 2, (s[0] - s[1]) / 2; wd = 10 * np.log10(np.mean(S_ ** 2) / np.mean(M_ ** 2))
    else: wd = float('nan')
    pk = db(np.abs(x[:, int(a * sr):int(b * sr)]).max())
    P(f'{f"{n} {a:.0f}-{b:.0f}s":<22}{mel:>14.1f}{pno:>8.1f}{al:>14.1f}{dr:>15.1f}{mst:>18.1f}{wd:>13.1f}{np.median(LS(st_mix[k])):>16.1f}{pk:>14.1f}')
P('  mel = pno, pnoB, arp, spark, bell, chord voices; width = side/mid energy of the music-only stereo render (reverb is decorrelated stereo, the dry voices are near the centre): higher = wider and wetter')
P('  music ST LUFS med = median 3 s short-term loudness of the music alone (music-only render), mix ST LUFS med = the same for the full mix')
# silences in the music (dry bus, 0.5 s frames under -60 dBFS)
fr = int(.5 * sr); E = np.array([np.sqrt(np.mean(m[i:i + fr] ** 2)) for i in range(0, len(m) - fr, fr)]); sil = E < 10 ** (-3); runs = []; s0 = None
for i, q in enumerate(list(sil) + [False]):
    if q and s0 is None: s0 = i
    if not q and s0 is not None: runs.append((s0 * .5, i * .5)); s0 = None
P('\nsilences in the music (dry bus under -60 dBFS for 3 s or more): ' + (', '.join(f'{a:.1f}-{b:.1f}s ({b - a:.1f}s)' for a, b in runs if b - a >= 3) or 'none'))
# attacks per voice (logged)
P('\nlogged attack (s) min by voice: ' + ', '.join(f'{v} {min(e["atk"] for e in log if e["voice"] == v) * 1000:.0f} ms' for v in sorted(set(e['voice'] for e in log))))
# clashes, independently: melodic note vs chord/bass note sounding at once, interval class m2/M7/tritone; also with chord notes allowed to ring 1 s longer
def clashes(tail):
    r = []
    for e in log:
        if e['voice'] not in MEL: continue
        h = [c for c in log if c['voice'] in CHD and c['t'] < e['off'] and e['t'] < c['off'] + tail and (e['midi'] - c['midi']) % 12 in (1, 6, 11)]
        if h: r.append((round(e['t'], 2), e['midi'], e['voice'], e['chord'], [(c['midi'], c['voice'], c['chord']) for c in h[:2]]))
    return r
c0, c1 = clashes(0), clashes(1.0); P(f'\nclashes melody vs sounding chord/bass (m2, M7, tritone): {len(c0)}; if chord notes ring 1 s past their logged end: {len(c1)} {c1[:4]}')
# melody vs melody: notes starting while another melodic note still rings, bad interval
mm = []; ms = sorted([e for e in log if e['voice'] in MEL], key=lambda e: e['t'])
for i, e in enumerate(ms):
    for f in ms[i + 1:]:
        if f['t'] >= e['off']: continue
        if (f['midi'] - e['midi']) % 12 in (1, 6, 11): mm.append((round(e['t'], 2), e['midi'], e['voice'], round(f['t'], 2), f['midi'], f['voice']))
P(f'melodic note vs another melodic note still ringing (all pairs, not only the next 11): {len(mm)} {mm[:4]}')
# phrases and motif returns: piano melody notes grouped by gaps > 1.6 s; compare interval shapes
pn = sorted([e for e in log if e['voice'] == 'pno'], key=lambda e: e['t']); ph = []
for e in pn:
    if ph and e['t'] - ph[-1][-1]['t'] < 1.6: ph[-1].append(e)
    else: ph.append([e])
P(f'\npiano phrases (pno notes, gap > 1.6 s splits): {len(ph)}')
NM = 'C C# D D# E F F# G G# A A# B'.split()  # the keys are D, G and A
for p in ph:
    iv = [b['midi'] - a['midi'] for a, b in zip(p, p[1:])]; sec = next((n for a, b, n in SEC if a <= p[0]['t'] < b), 'after end')
    P(f'  {p[0]["t"]:6.1f}s {sec:<9} {" ".join(NM[e["midi"] % 12] + str(e["midi"] // 12 - 1) for e in p):<40} steps {iv}  over {p[0]["chord"]}')
# chord plan
ch = []
for e in sorted([e for e in log if e['voice'] == 'bass'], key=lambda e: e['t']): ch.append((e['t'], e['off'], e['chord'], e['midi']))
P('\nchord plan (bass notes): ' + ' | '.join(f'{a:.0f}s {c}' for a, b, c, _ in ch))
info = meta.get('info', [])
if info: P('keys seen in snd.info(): ' + ', '.join(sorted(set(i['key'] for i in info))))
txt = '\n'.join(out); open(os.path.join(O, 'sections.txt'), 'w').write(txt + '\n'); print(txt)
# ---------- pictures (dark surface) ----------
plt.rcParams.update({'figure.facecolor': '#191919', 'axes.facecolor': '#191919', 'savefig.facecolor': '#191919', 'text.color': '#efefef', 'axes.labelcolor': '#efefef', 'xtick.color': '#9c9c9c', 'ytick.color': '#9c9c9c', 'axes.edgecolor': '#555555', 'font.size': 10})
COL = {'walk': '#338ced', 'rest': '#00a888', 'rim': '#9887ef', 'rimstand': '#9887ef', 'lift': '#e76624', 'down': '#e76624', 'stand': '#9c9c9c'}
def sections(ax, top=True):
    for a, b, n in SEC:
        ax.axvline(a, color='#efefef', lw=.8, alpha=.6)
        if top: ax.text((a + b) / 2, 1.01, n, transform=ax.get_xaxis_transform(), ha='center', va='bottom', fontsize=9, color='#efefef')
def spectro(sig, name, title):
    n = 4096; h = 2048; win = np.hanning(n); st = range(0, len(sig) - n, h); S = np.array([np.abs(np.fft.rfft(sig[s:s + n] * win)) for s in st]).T; f = np.fft.rfftfreq(n, 1 / sr)
    k = (f >= 30) & (f <= 8000); Z = db(S[k] / n * 2); vmax = np.percentile(Z, 99.8)
    fig, ax = plt.subplots(figsize=(20, 6), dpi=100); im = ax.pcolormesh(np.arange(S.shape[1]) * h / sr, f[k], Z, shading='auto', cmap='magma', vmin=vmax - 80, vmax=vmax, rasterized=True)
    ax.set_yscale('log'); ax.set_ylim(30, 8000); ax.set_yticks([50, 100, 200, 500, 1000, 2000, 5000]); ax.set_yticklabels(['50', '100', '200', '500', '1k', '2k', '5k'])
    sections(ax); ax.set_xlabel('time (s)'); ax.set_ylabel('frequency (Hz)'); ax.set_xlim(0, T); ax.set_xticks(np.arange(0, T, 30))
    fig.colorbar(im, ax=ax, pad=.01, label='dB'); fig.suptitle(title, y=.995); fig.tight_layout(); fig.savefig(os.path.join(O, name)); plt.close(fig)
spectro(m, 'spectrogram_music.png', 'Music bus alone (dry, mono), 10.5 min offline render, seed 1. Sections from the scripted scenario.')
spectro(x.mean(0), 'spectrogram_mix.png', 'Full mix (wind, leaves, grass, hooves, water, crickets, owl + music, after compressor and limiter), same render')
# piano roll
VC = [('pno', 'piano melody', '#338ced'), ('pnoB', 'piano low root', '#e76624'), ('arp', 'swell arpeggio', '#00a888'), ('spark', 'star steps', '#d28e05'), ('bell|chord', 'bell / rolled chord', '#e24d8b'), ('str', 'strings', '#0aac23'), ('bass', 'bass', '#9887ef'), ('air|swl', 'rim air / swell strings', '#eb6263')]
fig, (ax, bx) = plt.subplots(2, 1, figsize=(22, 9), dpi=100, gridspec_kw={'height_ratios': [8, 1]}, sharex=True)
for key, lab, c in VC:
    vs = key.split('|'); ev = [e for e in log if e['voice'] in vs]
    if not ev: continue
    lw = 3.2 if vs[0] in CHD or vs[0] == 'air' else 4.2
    for e in ev: ax.plot([e['t'], max(e['off'], e['t'] + .35)], [e['midi'], e['midi']], color=c, lw=lw, solid_capstyle='round', alpha=.55 if vs[0] in CHD or vs[0] == 'air' else .95)
    ax.plot([], [], color=c, lw=5, label=f'{lab} ({len(ev)})')
sections(ax); ax.set_ylabel('MIDI note'); ax.set_xlim(0, T); lo = min(e['midi'] for e in log) - 2; hi = max(e['midi'] for e in log) + 2; ax.set_ylim(lo, hi)
for o in range(0, 128, 12):
    if lo < o < hi: ax.axhline(o, color='#383838', lw=.6, zorder=0); ax.text(1, o + .3, f'C{o // 12 - 1}', color='#9c9c9c', fontsize=8)
ax.legend(loc='upper left', bbox_to_anchor=(1.005, 1), frameon=False, fontsize=9)
for i, (a, b, c, mid) in enumerate(ch):
    bx.add_patch(plt.Rectangle((a, 0), max(b - a, .5), 1, color=['#2a3a55', '#3a2a55'][i % 2], lw=0)); bx.text(a + .5, .5 - .25 * (i % 2 * 2 - 1) * .6, c, fontsize=8, va='center', color='#efefef')
bx.set_ylim(0, 1); bx.set_yticks([]); bx.set_ylabel('chord'); sections(bx, False); bx.set_xlabel('time (s)'); bx.set_xticks(np.arange(0, T, 30))
fig.suptitle('Note log of the whole 10.5 min piece (bar = from start until the note has faded ~20 dB or was damped); chord names under it', y=.995); fig.tight_layout(); fig.savefig(os.path.join(O, 'pianoroll.png')); plt.close(fig)
# loudness over time
fig, ax = plt.subplots(figsize=(20, 6), dpi=100); tc = ts + 1.5
ax.plot(tc, LS(st_mix), color='#338ced', lw=2, label='full mix, short-term 3 s (LUFS)')
if st_mo is not None: ax.plot(tc, st_mo, color='#e76624', lw=2, label='music alone incl. reverb, short-term 3 s')
ax.plot(tc, LS(st_mus), color='#00a888', lw=1.5, alpha=.8, label='music bus dry, short-term 3 s')
fr = int(sr); pk = np.array([np.abs(x[:, i:i + fr]).max() for i in range(0, x.shape[1] - fr, fr)]); pt = np.arange(len(pk)) + .5
ax.plot(pt, db(pk), color='#9c9c9c', lw=.8, alpha=.8, label='full mix sample peak per 1 s (dBFS)')
top = []
for i in np.argsort(pk)[::-1]:
    if all(abs(i - j) >= 20 for j in top): top.append(i)
    if len(top) == 5: break
for i in top: ax.plot(pt[i], db(pk[i]), 'v', color='#d28e05', ms=9); ax.annotate(f'{db(pk[i]):.1f} dBFS @ {pt[i]:.0f}s', (pt[i], db(pk[i])), xytext=(0, 8), textcoords='offset points', ha='center', fontsize=8, color='#efefef')
ax.plot([], [], 'v', color='#d28e05', ms=9, label='5 highest 1 s peaks (20 s apart)')
ax.axhline(-1, color='#eb6263', lw=1, ls='--'); ax.text(T, -1, ' -1 dBTP limit', color='#eb6263', va='center', fontsize=8)
ax.axhspan(-30, -22, color='#e76624', alpha=.08); ax.text(2, -22.5, 'target band for the music alone, -30 to -22 LUFS', fontsize=8, color='#e76624', va='top')
sections(ax); ax.set_xlim(0, T); ax.set_ylim(-60, 0); ax.set_xlabel('time (s)'); ax.set_ylabel('LUFS / dBFS'); ax.set_xticks(np.arange(0, T, 30)); ax.legend(loc='lower right', frameon=False, fontsize=8, ncol=2)
fig.suptitle('Loudness over time, 10.5 min offline render', y=.995); fig.tight_layout(); fig.savefig(os.path.join(O, 'loudness.png')); plt.close(fig)
