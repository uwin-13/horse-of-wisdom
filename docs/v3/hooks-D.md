# Track D (sound and music): test hooks

For the tester. Everything below works in the dev harness `test/app.html` (window.__DEV) and in `test/render_audio.html`.

## Offline render and numbers (the main test)
```
python3 test/render_audio.py [OUTDIR=out/audio] [MINUTES=10.5] [SEED=1]   # about 3.5 min of wall time for 10.5 min of audio
python3 test/analyze_audio.py [OUTDIR=out/audio]                           # prints JSON
```
- `render_audio.py` bundles `src/audio.js` to `out/audio-bundle.js`, opens `test/render_audio.html` in Chrome and renders the whole `Sound` class in an `OfflineAudioContext` (44.1 kHz), calling `snd.update()` every 0.1 s of audio time with a scripted scenario:
  walk 0-150 s (hooves every 0.55 s, `move: 1`), rest 150-300 s (`rest: 1`, `move: 0`), walk 300-330, rim 330-452 (`rim` ramps to 1), transformation `lift(1,4)` at 452 (star steps 460-490, field 0 at 465-495), `lift(0,4)` at 507, `chord()` at 512 and 590, walk 515-570 (pond water 520-560), stand to the end. Lead bells `bell(81)`, `bell(86)` at 5 s.
- `ONLY_MIX=1 python3 test/render_audio.py ...` renders just the 10.5 min mix (about 3.5 min); without it, the two 60 s wind-only and two 120 s `others_*` renders run first (another ~1.5 min).
- Outputs: `mix.wav` (32-bit float stereo after the compressor and limiter, so values over 1.0 would show), `mix_music.wav` (dry music bus, mono float), `mix_stems.wav` (ch 0 dry strings after their filter, ch 1 dry piano), `mix.json` (`log` = note events, `gains` = wind/leaves/grass node gains every 0.1 s, `red` = compressor/limiter gain reduction every 0.1 s, `info` = music state every 5 s, `scenario`), and `air_1.0.wav` / `air_0.7.wav` (60 s of wind, leaves and grass alone with the old and new factor, same seed).
- `others_1.0.wav/.json` and `others_0.7.wav/.json`: 120 s of the full chain (music, hooves every 0.55 s, water, crickets, owl, a stronger rim wind) with the wind factor 1.0 and 0.7; the json `red` holds `[t, compressor reduction dB, limiter reduction dB]` every 0.1 s. Every sound shares that gain, so the analyzer's `hooves_water_crickets_owl.output_gain_ratio_mean` is how much louder or softer hooves/water/crickets/owl come out after the cut (1.00 = unchanged).
- `render({..., only: 'air', part: 'wind' | 'leaves' | 'grass'})` renders one of the three alone.
- Change the scenario in `SCEN` and `tick()` inside `test/render_audio.html`. From a page: `render({sec, seed, sr, only, air, name, stem})` returns `{ok, renderMs, notes}` and downloads the files.
- The analyzer reports: RMS dBFS, K-weighted LUFS (block-wise frequency-domain approximation of BS.1770 with gating), sample and 4x true peak, clipped samples, music RMS and notes per minute per scenario phase (shows rest thinner, rim/transformation fuller), silences in the music, attack (logged minimum and measured 10-90% rise at each onset's fundamental; calibrated: a click reads 16 ms, 25 ms attack reads 25 ms), repetition (20 s windows that do not overlap: chroma, chroma onsets, and note-event overlap from the log, with where), clashes (melodic notes forming m2/M7/tritone against chord/bass notes sounding at the same time, from the log), and the wind+leaves+grass ratio after/before (expect 0.70, -3.1 dB).

- Round 2 additions to the analyzer output: `piano_melody_per_min_by_phase` (plain piano melody only), `clashes_melody_vs_chord_wet` (chord/bass notes held 1.5 s past their -20 dB point for the reverb, melody 1 s past its end; a chord note counts from 15% of its attack), `motifs` (statements by motif and form from the composer's tags, piano phrases = piano notes less than 3.5 s apart, notes per phrase, share of phrases with 3+ notes).
- `python3 test/audio_report.py [DIR]` (from round 1) draws spectrograms, piano roll, loudness; pitch names now use sharps (the keys are D, G, A).

## Note log format (`snd.log`, `mix.json` → `log`)
`{t, midi, voice, chord, off, atk, vel?, motif?}`. `t` start (s, audio time), `off` when the note has fallen about 20 dB or was damped, `atk` attack seconds. `motif` is on the first note of each motif statement, e.g. `"M0 inv aug1.5 on Bm7"`: motif M0-M3 (M0 the call = main motif, M1 the meadow, M2 the sky, M3 the answer), then the forms applied (`prime`, `inv`, `retro`, `aug1.5`/`aug2`, `head`, `varied`, `fragment sequence+N` at the rim, `whole harmonised` in a transformation, `closing` after `chord()`), then the chord it starts on. The statement's other notes follow it in the log (same voice `pno`).
Voices: melodic `pno` (motif notes and echoes), `pnoB` (low piano chord root), `arp` (swell-only arpeggio), `spark` (star-gallop steps), `bell` (old `snd.bell` calls, now soft piano chord tones), `chord` (`snd.chord()` roll). Chord/bass: `bass`, `str`, `air` (rim only), `swl` (transformation swell layer).

## In the page (dev harness)
- `snd.start(ctx?, {seed, log, dest, only, air})`. Only the first call counts. `seed` makes everything repeatable (noise buffers and the composition); `log: true` fills `snd.log`. `only: 'air'` (wind, leaves, grass alone) or `'music'` (no wind, leaves, grass, water, crickets) are for measurement only. `air` overrides the 0.7 factor (use 1.0 for "before").
- `snd.info()` → `{t, key, chord, rest, rim, swell, theme, nextPhrase, pending, chords}` (`theme` = the motif this verse favours, `nextPhrase` = audio time the next statement may start) (current chord name or `silence`, smoothed states 0..1).
- `snd.music.force = {rest: 1}` / `{rim: 1}` / `{swell: 1}` overrides the state from the game (delete the field or set `snd.music.force = {}` to give control back). States are smoothed over ~2 s (swell ~1 s).
- `snd.update(here, oak, breeze, {tree, water, rim, field, rest, move})`: main.js passes `rest: 1` while `L.gait` is `rest` (or a gait containing `lie`, for track C's lying down), `move: 1` while `L.gait` is walk/trot/run (0 = standing: sparser music). `rim` is `L.rim`. `field: 0` (and `lift`) now fade wind, leaves, grass, water and crickets linearly over 5 s (`snd.amb` is the fade, 0..1).
- `snd.lift(v, d)`: transformation swell (v 0..1 over d s of audio time). Fills strings now; if the music is in a silence, a chord starts within a second. `snd.chord()`: soft rolled chord. `snd.bell(m, g)`: soft piano note moved to the nearest tone of the sounding chord.
- `snd.air` = 0.7 (wind, leaves, grass factor). Hooves, water, crickets, owl unchanged.

## How to reach the states in the live page
- Resting: let the horse stand still (not led) ~11 s: `L.gait` becomes `rest`. Or `snd.music.force = {rest: 1}`.
- Rim: lead the horse to the edge (`L.rim` > 0), or force.
- Transformation: the Wisdom button / Space, or `app.wisdom('name')` with a name from `FILMS` (as test/reset.js does); the transformations call `snd.lift()` and end with `snd.chord()`.

## Round 2: what to listen and look for
- Resting (150-300 s in the scenario, or `snd.music.force = {rest: 1}`): bass + one low string, a 3-note slowed motif head every ~30 s (log tags `aug1.5 head`/`aug2 head`). Expect ~4-6 piano notes/min vs 12-16 walking.
- Rim arrival (330 s, or `snd.music.force = {rim: 1}`): within ~2 s the air layer (`air` voice, two high sines) joins, any silence ends, and a high `fragment sequence+N` statement starts within ~2.5 s. No silence for 50 s after arrival.
- Transformation (`snd.lift(1, 4)` ... `snd.lift(0, 4)`, then `snd.chord()`): statements tagged `whole harmonised`, `arp` notes every 5-6.5 s, `spark` at most every 5 s; no silence until 25 s after `lift(0)`. `chord()` rolls an open chord and is followed 3.5 s later by a statement tagged `closing` (the main motif M0).
- First note after 7 s without notes: `atk` 0.16-0.24 in the log.
- `snd.cp`, `snd.lim`: the output compressor and limiter (their `.reduction` is what `red` logs).

## Round 3 changes (for the tester)
- Wind, leaves, grass: the round-2 knee is gone. Every target is v2's formula times `snd.air` (0.7), gusts included. `snd.tg` holds the last targets `{w, o, q, A, w1, w2, w3, lv, lv2, gr}` (w = gust drive, o = leaves drive, q = field/transformation fade), so `tg.w1 === (.15 + .5 * tg.w) * tg.q * .7` etc. can be checked in the page. `snd.air = 1` (or `start(ctx, {air: 1})`) gives v2 exactly.
- `render_audio.py` air renders are now 90 s: calm 0-30 s, gusty 30-60 s (w up to about 1.3), rim 60-90 s; the json has `targets` rows `[t, w, o, q, A, w1, w2, w3, lv, lv2, gr]`. The analyzer's `wind_leaves_grass` reports output ratio and node-gain ratio for `all`, `calm`, `gusty`, `rim`, and `targets_vs_v2_formula_ratio` (the targets divided by v2's own formulas: expect [0.7, 0.7]).
- Env switches for `render_audio.py`: `ONLY_MIX=1` (10.5 min mix), `ONLY_AIR=1` (the two air renders), `SOFT=1` (adds `air_0.7_soft`: the owner proposal, a -5 dB high shelf above 3.5 kHz on wind/leaves/grass; OFF in the page, `start(ctx, {soft: -5})` turns it on), `BALANCE=1` (300 s music alone and wind/leaves/grass alone through the output chain: `balance_music_vs_air`), `MUSIC_ALONE=1` (the whole scenario with music only, `music_alone.wav`; no hooves).
- New analyzer output: `phrases` (single-note phrases, repeated-note steps), `music_silences_over_8s_at` ([start, length]), `shortterm_3s` per phase (dry music bus and mix; also written to `shortterm.json`), `balance_music_vs_air`.
- `snd.info()` adds `open` (rim openness, rises within ~2 s of arrival) and `move`.
- Log tags: `first` marks the first (plain) statement of each motif (M0 at about 6 s, then M1, M2, M3 within the first minute). Rest statements are `M0 aug1.5 whole` (70%) or the verse theme. `closing` is followed by a silence (the chords stop at the next change, 12-20 s). The chord roll from `chord()` is 4 notes.
- Chords: no plain major triads (major chords are add9/sus2/sus4). Bass D2-C#3 (MIDI 38-49). Chord lengths 5.5-7 s (18%), 8-13 s, or 17-26 s (16%, `long`: the melody leaves the first half of a long chord alone, except just after reaching the rim or in a transformation).
- Rim: `open` rises within ~2 s when smoothed rim passes 0.2 (reverb send .45 -> .65, brighter strings, wider piano pan, air layer on the sounding chord at once); the next statement comes within 2 s, high register (69-84), as a `fragment sequence+N` (65%) or `whole`.
- Transformation: `swell` is smoothed with a 4 s time constant (10-90% in about 9 s). Strings +45%, piano -40% (more notes, softer each). `arp` only while `lift(v>0.3)` is active. After `lift(0)` no new statement for 6 s; for 60 s after it the walking gaps are longer (x1.6 falling to x1).
- Shortest attack anywhere in the music: 55 ms parameter (felt piano), chord roll 80 ms.
- Music level: `LEV` (music bus gain) 1.55 -> 2.2 (+3 dB). Check with `BALANCE=1`: `balance_music_vs_air.walk.music_lufs` should be at or above `wind_leaves_grass_lufs` (seed 1: -20.3 vs -21.9); at rest about 5 LU under walking (-25.1).
- Standing still: when `move` falls below 0.5 (not resting, not within 10 s of reaching the rim, not in a transformation) the next statement waits 6-10 s; standing gaps are x3 the walking gaps; the silence after a `closing` is x1.4 when standing. Expect `stand 570-630s` melody notes/min below `walk 0-150s`.
- Statements never overlap: `close()`, `lift()`, rim arrival and waking from rest all wait for the statement under way (at rim arrival a walking statement is first cut after the notes already begun, i.e. within 1.6 s, so the high rim statement still comes ~2 s after smoothed rim passes 0.2) (`snd.music.busy()` = audio time its last pending note plus 1.5 beats; 0 when none).
- `snd.music.hush(t0)`: the melody stops from audio time t0 (pending notes dropped; notes scheduled up to 1.6 s ahead that have not begun are silenced and removed from `snd.log`; notes that have begun ring on). `chord()` calls it (the roll replaces a statement under way) and so does `lift(0)` (the end of a transformation is a release: the harmonised statement under way stops, then no new statement for 6 s).
- A second and later `closing` (from the 2nd `chord()`) is tagged `closing inv aug1.25`: M0 upside down, slower, register 59-71.
- The bare ground in `real_input.py` screenshots is the harness: it sets `window.__OPT={q:.05}` and `s.grass.thin(.05)` (5% grass) on purpose, unchanged since the first commit; it is not a regression of the page.


## Round 4 changes (for the tester)
- Reference renders: seed 1 `out/r4i` (mix, music_alone, air, others, bal), seed 2 `out/r4h2` (mix). `python3 test/analyze_audio.py out/r4i`.
- New render: `MUSIC_ALONE=1 python3 test/render_audio.py OUTDIR` writes `music_alone.wav/.json` (music with its reverb through the output chain, no wind, field sounds or hooves). Render it into the same OUTDIR as the mix; the analyzer then reports `music_alone_with_reverb` (integrated LUFS; per phase 3 s short-term max/median, seconds above -22, LUFS). Expect walk about -25, rest about -31, lift about -20.
- The default `render_audio.py` (no env) now also renders `air_0.7_rim30` (x0.7 with v2's rim drive). `air_1.0` is v2 to the letter (`rimDrive: .3`). `wind_leaves_grass` adds `targets_vs_v2_formula_with_v2_rim_drive_ratio` (0.7 away from the rim, lower at the rim), `v2_drive_w_range`, `rim_eased_drive_wg_range`, and `plain_0.7_with_v2_rim_drive` (output ratio of plain x0.7 vs v2, and the page vs plain x0.7: 0 dB calm/gusty, about -0.8 dB at the rim). `targets_vs_v2_formula_ratio` uses the eased drive and should be [0.7, 0.7].
- `snd.tg` adds `wg`: the drive the gains use (`w - rim * (.30 - snd.rimDrive)`), so in the page `tg.w1 === (.15 + .5 * tg.wg) * tg.q * .7`. `snd.rimDrive` = .20 (`start(ctx, {rimDrive: .3})` for v2).
- Field fade: `snd.ambDb` (dB, -60..0) moves 60 dB per 7 s toward 20 log10((1 - .85 vis) * field); `snd.amb` = 10^(ambDb/20) (0 at -60).
- `snd.info().open` now falls back to 0 within about 10 s of leaving the rim (smoothed rim < 0.1). Air tones (voice `air`) stop: no new ones, and those sounding fade (log `off` is clipped to leaving + 6 s). Check: no `air` note starts after the rim is left, and `open` < 0.1 about 15 s after.
- Swell: `snd.info().swell` rises with a 9 s time constant. While it is under 0.7 during a lift, statements are tagged `head rising`; above it, `whole harmonised`. `arp` notes appear only above 0.7.
- New log tags: rest forms `aug1.5 whole`, `inv aug1.5`, `head aug2`, `low echo aug1.5` (never the same twice running); `afterword head aug1.5` (the statement after a `closing`); `head rising` (start of a transformation).
- Piano notes that are passing tones (pc not in the chord) carry an early release; their log `off` is the next note's onset minus 0.06 s.
- Chords never contain C natural (no C or Am chords in G). Melody pitch classes follow the chords, so there is no C natural there either.
- The music bus gain is automated now: `LEV (1.38) * (1 + .3 swell) * (1 + .2 open)`. The music reverb send goes through a 220 Hz high-pass (`snd.music.shp`).
