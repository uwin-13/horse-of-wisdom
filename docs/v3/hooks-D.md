# Track D (sound and music): test hooks

For the tester. Everything below works in the dev harness `test/app.html` (window.__DEV) and in `test/render_audio.html`.

## Offline render and numbers (the main test)
```
python3 test/render_audio.py [OUTDIR=out/audio] [MINUTES=10.5] [SEED=1]   # about 3.5 min of wall time for 10.5 min of audio
python3 test/analyze_audio.py [OUTDIR=out/audio]                           # prints JSON
```
- `render_audio.py` bundles `src/audio.js` to `out/audio-bundle.js`, opens `test/render_audio.html` in Chrome and renders the whole `Sound` class in an `OfflineAudioContext` (44.1 kHz), calling `snd.update()` every 0.1 s of audio time with a scripted scenario:
  walk 0-150 s (hooves every 0.55 s), rest 150-300 s (`rest: 1`), walk 300-330, rim 330-452 (`rim` ramps to 1), transformation `lift(1,4)` at 452 (star steps 460-490, field 0 at 465-495), `lift(0,4)` at 507, `chord()` at 512 and 590, walk 515-570 (pond water 520-560), stand to the end. Lead bells `bell(81)`, `bell(86)` at 5 s.
- Outputs: `mix.wav` (32-bit float stereo after the compressor and limiter, so values over 1.0 would show), `mix_music.wav` (dry music bus, mono float), `mix.json` (`log` = note events, `gains` = wind/leaves/grass node gains every 0.1 s, `info` = music state every 5 s, `scenario`), and `air_1.0.wav` / `air_0.7.wav` (60 s of wind, leaves and grass alone with the old and new factor, same seed).
- Change the scenario in `SCEN` and `tick()` inside `test/render_audio.html`. From a page: `render({sec, seed, sr, only, air, name, stem})` returns `{ok, renderMs, notes}` and downloads the files.
- The analyzer reports: RMS dBFS, K-weighted LUFS (block-wise frequency-domain approximation of BS.1770 with gating), sample and 4x true peak, clipped samples, music RMS and notes per minute per scenario phase (shows rest thinner, rim/transformation fuller), silences in the music, attack (logged minimum and measured 10-90% rise at each onset's fundamental; calibrated: a click reads 16 ms, 25 ms attack reads 25 ms), repetition (20 s windows that do not overlap: chroma, chroma onsets, and note-event overlap from the log, with where), clashes (melodic notes forming m2/M7/tritone against chord/bass notes sounding at the same time, from the log), and the wind+leaves+grass ratio after/before (expect 0.70, -3.1 dB).

## Note log format (`snd.log`, `mix.json` → `log`)
`{t, midi, voice, chord, off, atk, vel?}`. `t` start (s, audio time), `off` when the note has fallen about 20 dB or was damped, `atk` attack seconds.
Voices: melodic `pno` (motif notes and echoes), `pnoB` (low piano chord root), `arp` (swell-only arpeggio), `spark` (star-gallop steps), `bell` (old `snd.bell` calls, now soft piano chord tones), `chord` (`snd.chord()` roll). Chord/bass: `bass`, `str`, `air` (rim only), `swl` (transformation swell layer).

## In the page (dev harness)
- `snd.start(ctx?, {seed, log, dest, only, air})`. Only the first call counts. `seed` makes everything repeatable (noise buffers and the composition); `log: true` fills `snd.log`. `only: 'air'` (wind, leaves, grass alone) or `'music'` (no wind, leaves, grass, water, crickets) are for measurement only. `air` overrides the 0.7 factor (use 1.0 for "before").
- `snd.info()` → `{t, key, chord, rest, rim, swell, pending, chords}` (current chord name or `silence`, smoothed states 0..1).
- `snd.music.force = {rest: 1}` / `{rim: 1}` / `{swell: 1}` overrides the state from the game (delete the field or set `snd.music.force = {}` to give control back). States are smoothed over ~2 s (swell ~1 s).
- `snd.update(here, oak, breeze, {tree, water, rim, field, rest})`: main.js passes `rest: 1` while `L.gait` is `rest` (or a gait containing `lie`, for track C's lying down). `rim` is `L.rim`.
- `snd.lift(v, d)`: transformation swell (v 0..1 over d s of audio time). Fills strings now; if the music is in a silence, a chord starts within a second. `snd.chord()`: soft rolled chord. `snd.bell(m, g)`: soft piano note moved to the nearest tone of the sounding chord.
- `snd.air` = 0.7 (wind, leaves, grass factor). Hooves, water, crickets, owl unchanged.

## How to reach the states in the live page
- Resting: let the horse stand still (not led) ~11 s: `L.gait` becomes `rest`. Or `snd.music.force = {rest: 1}`.
- Rim: lead the horse to the edge (`L.rim` > 0), or force.
- Transformation: the Wisdom button / Space, or `app.wisdom('name')` with a name from `FILMS` (as test/reset.js does); the transformations call `snd.lift()` and end with `snd.chord()`.
