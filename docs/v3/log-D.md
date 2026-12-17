# Track D: sound and music

## Round 1 (builder)

What was built
- `src/music.js` (new): the generated piece. `src/audio.js`: wind/leaves/grass at 0.7, old pad and random bells removed, music wired in, seed + note log + offline options. `src/main.js`: one field added to the existing `snd.update()` call (`rest`).
- `test/render_audio.html` + `test/render_audio.py`: renders the whole `Sound` class offline in Chrome with a scripted scenario. `test/analyze_audio.py` (numpy only): the numbers. Test hooks in `docs/v3/hooks-D.md`.

Decisions
- Wind, leaves, grass: one factor `snd.air = 0.7` multiplies the initial gains of w1, w2, lv, gr (w3, lv2 start at 0) and every gust-driven target in `update()` (w1, w2, w3, lv, lv2, gr). Their reverb sends hang off those gain nodes, so they drop by the same factor. Hooves, water, crickets, owl untouched. Measured (same seed, same wind, 60 s, after the compressor and limiter): -19.27 → -22.35 dBFS, ratio 0.7013 (-3.08 dB; 0.7 = -3.10 dB); node gains ratio 0.700.
- Harmony: diatonic chords only, no major-7th or dominant-7th chords (nothing inside a chord forms a m2/M7/tritone): I, Iadd9, Isus2, ii, ii7, iii7, IV, IVadd9, IVsus2, Vsus4, V, Vadd9, vi, vi7. A weighted chord-to-chord graph; chords last 7.5-15.5 s (last of a phrase 30% longer); phrases of 2-6 chords; after a phrase, 55% (85% while resting) a silence of 8-24 s. Key moves between D, G and A only at a silence, so the key change is heard as a new verse rather than a modulation; it drifts back to D more often than away.
- Melody: six motifs of 3-5 notes. Each chord gets 0-2 statements; 60% use the phrase's theme motif. Transformations: inversion 40%, retrograde 12%, augmentation 35% (x1.5 or x2), fragment 30% (head or tail), one inner step changed 20%; transposition by starting on a chord tone near the last melody note; re-harmonisation happens by itself because motifs land on different chords. Echo of the last two notes an octave lower 35%. Tempo (beat 0.95-1.4 s) changes per phrase, with small rubato.
- Consonance rule, enforced at planning: a melody note's pitch class must not be 1, 6 or 11 semitones from any pitch class of any chord still sounding over the whole time the note rings (including the previous chord's strings until they have fallen 20 dB, 2.1 s after release). If the motif's note fails, it moves one or two scale steps; if nothing fits it is left out. Piano notes are damped at the next chord change (a pedal change). A new piano note also lifts any ringing piano note that would rub against it. The old bells (`snd.bell` on leading, star-gallop steps) are now soft piano notes moved to the nearest chord tone that fits. Result over 10.5 min: 0 melody-vs-chord clashes, 0 ringing melody-vs-melody clashes.
- Voices: felt piano = 6 slightly stretched partials (B = 0.0004) plus a 1.8-cent second string on the fundamental, 36-80 ms linear attack, partials decaying faster the higher they are, a per-note lowpass that closes as the note decays (felt), pan by pitch. Strings = two detuned saws + a sine through a warm lowpass, 3-6 s attack, shared 4.3 Hz vibrato of 3 cents, 0.9 s release constant; bass = sine + triangle. Shortest attack anywhere in the music is 36 ms (measured minimum 10-90% rise 43.5 ms, which is a ~50 ms attack by the analyzer's calibration).
- Reaction (`rest`, `rim`, `swell`, smoothed over ~2 s): rest → two string voices, lower and darker, strings -35%, statements thinned (45% dropped, only first three notes kept), melody an octave lower if high, optional notes mostly dropped. Measured music level walk -32.2 dB vs rest -36.9 dB, 14 vs 10 notes/min. Rim → string voicing up to 74 instead of 69, wider stereo, a soft high "air" voice, reverb send .45 → .80, string filter brighter, half the statements an octave higher. Transformation (`lift`) → a swell layer (root an octave up, fifth, a high chord tone) on the sounding chord, strings +60% and brighter, a hidden arpeggio of chord tones that is only played while the swell is above .35, star-gallop steps at most one note a second; if the music is in a silence, it starts a chord in 0.6 s. Music during the transformation -27 dB. `lift()` now ramps in audio time (it used `performance.now()` and `setTimeout`), so it works offline too. The swell's noise whoosh was lowered from .075 to .05 (calmer under the new strings).
- `chord()` (end of each transformation, turning the sky) is now a soft rolled chord of up to five chord tones, 0.22 s apart.
- Loudness: music alone is about the same level as the old pad (music-only render, same harness: old -27.8 LUFS, new -27.1 LUFS), so with wind 3 dB lower the music sits a little forward. Full mix over 10.5 min: -20.4 LUFS (approx.), -22.2 dBFS RMS, true peak -5.4 dBTP, 0 clipped samples.
- Repetition (10.5 min, seed 1): longest exactly repeated melody run 2 notes, transposed 3 notes (the motif idea, never a phrase). 20 s windows: melody note events at most 25% shared; chroma of new notes at most 0.52 (median 0.05). The plain chroma measure peaks at 0.98 for two windows that are both a held chord with no melody; it is reported but it is not a repeat. For scale: the old pad, rendered in the same harness, scored 0.78 plain and 0.50 on onsets although it repeated literally every 78 s (its random bells and detune hide it from these measures), so the melody-run and note-event numbers are the meaningful ones.
- The live page seeds the composition randomly per visit; `snd.start(ctx, {seed})` makes it repeatable.
- The music starts in "rest" because the horse begins grazing (`L.gait === 'rest'`); a quiet opening.
- `rest` is sent when `L.gait` matches /rest|lie/, so track C's lying down is covered if its gait name contains "lie". If it uses another flag, add it to that one expression in main.js.

## Round 2 (builder)

Fixes for the round 1 grader and tester notes. Files: `src/music.js` (melody rewritten, harmony and reaction changes), `src/audio.js` (gust knee, measurement hooks), `test/render_audio.html/.py`, `test/analyze_audio.py`, `test/audio_report.py` (sharps). No change to `src/main.js` this round.

Composition
- Four real motifs with their own rhythm and contour (scale steps, beats): M0 "the call" (main motif) long-short rising fourth, step down, step down, home `[0,1.5][3,.5][2,2][1,1][2,3]`; M1 "the meadow" an even walk down that dips and turns back; M2 "the sky" a rising arpeggio with a turn at the top; M3 "the answer" a held note said twice, then a fall.
- The melody is no longer planned per chord (that cut most statements to 1-2 notes because a motif outlasted its chord). It is written one whole statement at a time, 1.6 s before it is heard, across chord changes, using the state at that moment. Each note keeps the motif's shape (degree = start + motif step); only if it does not fit the chord under it does it move one or two scale steps; long and last notes land on chord tones. Silence is between statements, not between notes. Result (seed 1): 32 statements, 4.1 notes per heard phrase, 77% of phrases have 3+ notes (round 1: 1.5 notes per phrase).
- Development is tied to the state: walking = prime, inversion (30%), retrograde (10%), augmentation x1.5 (20%), head only (20%), one inner step changed (15%); resting = augmented x1.5 or x2, usually only the head (3 notes), low register 55-69; rim = fragment in sequence (the first three notes, then again one or two steps higher) or whole, high register 67-83; transformation = whole and harmonised (a third or sixth below on the long notes). After `chord()` (end of every transformation, sky turn) the main motif M0 comes back whole as a closing statement 3.5 s after the roll. Each verse (after a silence, and 40% of phrases) favours one motif (45%), M0 otherwise often (35% of the rest). The log tags each statement (`motif` field), so a listener's "that is the call again, upside down" can be checked.
- No exact restatement: the same shape on the same notes in the same key is not used twice (a start note that would repeat one gets a +30 penalty, so another chord tone is taken). Longest exact melodic repeat in 10.5 min: 3 notes; transposed: 3.
- Chord plan: chords 7-12 s (last of a phrase x1.25, x1.2 at rest). A step from one root to another heard in the last 10 minutes is made 25 times less likely, and a chord colour (plain/add9/sus2/7) that already followed the previous chord in the last 10 minutes is avoided when another exists. In every chord over 6 s one string voice moves slowly to another tone of the same chord part way through (two voices in chords over 10 s), so held chords breathe and never sound the same twice.
- Balance: the piano leads (+5 dB), the strings are a bed (-1.5 dB); the music bus level is unchanged (-32.4 dBFS RMS). This also answers "busy bed of held strings" at rest.
- Silences: 11-24 s gaps after 55% of phrases (85% at rest; x1.2 long at rest), not during a transformation, not for 50 s after arriving at the rim, 25 s after a transformation ends, 20 s after `chord()`. Seed 1: 4 silences of 8 s or more in the music (longest 22.5 s), measured after the reverb tails.
- Repetition (seed 1, 10.5 min): raw 20 s chroma max 0.882 (round 1: 0.979), chroma onsets 0.71, note events 0.27 (0.375 with chords). Seed 2: 0.841, 0.80, 0.375. The fix for the raw chroma measure was the chord-pair memory, the moving inner voice and the piano-led balance; the strings dominated that measure before.

Harmony
- The fit window is longer: a chord counts as sounding until 3.7 s after its release (was 2.1), which covers the string tail and the reverb. A note within 4.5 s of the next chord must fit it too. The piano pedal lifts 1.2 s before every chord change. A motif note that would fall in the last 1.6 s before a change waits for the change (it used to be damped at once). Swell and air layers are not started in the last 3 s of a chord.
- Arpeggio and star-gallop notes are held back 1.5 s after any chord change.
- Wet clash check (new in the analyzer: chord notes held 1.5 s past their -20 dB point, melody 1 s past its end, a chord note counted from 15% of its attack): 0 of 181 melodic notes (seed 2: 0 of 217). Dry: 0, melody against ringing melody: 0.
- Pitch names use sharps (keys are D, G, A) in the log and the plots.

Reaction
- Rest: the bass (at 60%) and one low string voice only; statements augmented, mostly 3 notes, 22-32 beats apart; no low piano roots, no echoes. Seed 1: piano melody 4.0/min resting vs 12.0 walking 0-150 s (-67%; seed 2: 6.0 vs 15.6); music -41.0 vs -33.3 dB. All notes: 4.0 vs 14.4/min. When rest ends, the next statement comes within 2-4 s, so the next walk is not empty.
- Rim: as soon as rim proximity passes 0.2 (smoothed over 1.5 s): any silence sounding or planned is closed (the music carries on from the chord that is sounding), no silence for 50 s, the air layer (two soft high sines on chord tones panned +-0.7) joins the chord that is sounding at once, reverb send .45 -> .90, string spread .3 -> .9, piano pan widened x1.6, a statement within 2.5 s in the high register.
- Transformation: 4 strings + the swell layer, statements whole and harmonised 2.5-4 beats apart, a slow arpeggio (one chord tone every 5-6.5 s) and star-step notes at most every 5 s, both capped at 2.4 kHz lowpass and no partials above 3.8 kHz (the sparkle), strings +40% (was +60%). `lift()` also closes any planned silence, so there is no hole before the rolled chord. Seed 1: lift 452-507 s 46.9 melodic notes/min (seed 2: 52; round 1: 90-105).
- `chord()`: an open rolled voicing up from a low root (root, fifth, octave, tenth, twelfth), 0.26 s apart, 60 ms attack; if the chord is about to change it rolls the next chord as it arrives; if the music is silent it starts a chord. It replaces a statement under way and is followed by the closing statement.

Calm, attacks, loudness
- The first note after 7 s or more without a note starts with a 160-240 ms attack at 60% velocity (piano, harmony and bells); the low piano root after a silence 220 ms (100 ms otherwise). Shortest attack parameter in the music: 53 ms; shortest measured 10-90% rise: 41.0 ms (the analyzer reads a 50 ms attack as about 42 ms).
- Wind, leaves, grass: still exactly x0.7 (node gain ratio 0.700, output ratio 0.7009 = -3.09 dB). New: a soft knee on the gust drive (wind: above 0.5 the rise is capped at 0.5 + 0.3 tanh; leaves: above 0.42, 0.42 + 0.25 tanh), applied to the gains only (filters still follow the full gust), and the same before and after the 0.7 factor, so the ratio is unchanged. It takes 2-4 dB off the strongest rim gusts. The mix sample peaks (-5.4 dBFS) are now the crest of the wind noise itself: wind alone at 0.7 peaks at -8.9 dBFS with -23 dBFS RMS. Pushing the mix peaks to -10 dBFS would mean cutting the wind by more than the brief's 0.7, so I did not (decision: keep the exact factor; the knee is the calm part of the request).
- Hooves, water, crickets, owl measured through the whole chain (120 s, music and a strong rim wind, factor 1.0 vs 0.7): output gain ratio 1.003 (min 1.0001, max 1.0082). The compressor hardly works (0.04 dB mean reduction), so no compensation is needed. The hoof sounds are unchanged (the brief says to leave them; the wet-hoof envelope the grader mentioned is not touched).
- Full mix (seed 1, 10.5 min): -20.5 LUFS (approx.), -22.3 dBFS RMS, true peak -5.4 dBTP, 0 clipped samples. Music alone true peak -14.0 dBTP.
- Known weak spot: the 30 s walk right after the rest (300-330 s) has only 6 notes/min in seed 1 because a silence falls there (seed 2: 20/min). Walking density otherwise 12-20/min.

Test tooling
- `render_audio.html` writes `mix_stems.wav` (dry strings, dry piano), logs compressor/limiter reduction (`red`), has `part` (wind/leaves/grass alone) and `others` (the hooves/water/crickets/owl scenario). `render_audio.py` adds the two 120 s `others_*` renders; `ONLY_MIX=1` skips the short renders. The analyzer adds `piano_melody_per_min_by_phase`, `clashes_melody_vs_chord_wet`, `motifs`, `hooves_water_crickets_owl`.

## Round 3 (builder)

Fixes for the round 2 grader and tester notes. Files: `src/audio.js`, `src/music.js`, `src/main.js` (one field: `move`), `test/render_audio.html/.py`, `test/analyze_audio.py`. Numbers are seed 1, 10.5 min scenario (`out/r3n`; air/others/balance renders in `out/r3i`).

Wind, leaves, grass (brief taken literally)
- The round 2 gust knee is gone. Every target is v2's own formula times 0.7, gusts included (`snd.tg` exposes the targets). Measured against a true v2 render (same code with the factor at 1.0, which is v2 to the letter): node gain ratio 0.6999-0.7001 calm, 0.700 gusty, 0.6999-0.7012 at the rim; targets divided by v2's formulas [0.69996, 0.70001]. Output after the compressor and limiter: calm 0.700 (-3.10 dB), gusty (drive 1.0-1.6) 0.714 (-2.92 dB), rim 0.702 (-3.07 dB).
- Hooves, water, crickets, owl: output gain ratio mean 1.006 (min 1.0001, max 1.10 for one short moment when the louder music and a rim gust meet in the compressor). Unchanged in practice.
- The field sounds no longer cut in about 1 s when a transformation takes them away: `snd.amb` fades them linearly over 5 s out and back (water and crickets too).
- Proposal for the owner, OFF: a -5 dB high shelf above 3.5 kHz on wind, leaves and grass (`start(ctx, {soft: -5})`, rendered as `air_0.7_soft`, -1.25 LU). It is not a gain change, but it would cut the hiss by more than the brief's 30%, so it waits for the owner. The strong gusts at the rim are also left as v2 had them (x0.7); if they are still too strong that is a separate decision for the owner.

Balance (instead of cutting the wind further, the music comes up)
- Music bus `LEV` 1.55 -> 2.2 (+3 dB). Walking (5-150 s, through the same output chain): music -20.3 LUFS vs wind+leaves+grass -21.9: the music now sits above the wind. Rest: music -25.1 (4.8 LU under walking) vs wind -22.0. I did not duck the wind at rest: the brief fixes those gains at exactly 0.7 of v2, and the resting music is meant to be thinner, so it stays a little under the wind there. Calmer choice, written down; the owner can ask for a 2-3 dB duck at rest.
- Full mix -18.5 LUFS (approx.), true peak -2.7 dBTP, 0 clipped samples; music bus true peak -10.5 dBTP. Shortest attack parameter 71 ms, fastest measured 10-90% rise 54 ms.
- Transformation: the swell is smoothed with a 4 s time constant (10-90% in about 9 s), the strings carry it and the piano steps back (-50%), so the short-term curve rises like a breath: lift 452-507 s music max -23.9 LUFS short-term (3 s), largest 3 s rise 7.1 LU, no spikes.

Composition
- Motifs are 4-6 note shapes stated whole: M0 at 6 s, M1 at 23 s, M2 at 37 s, M3 at 54 s (tag `first`). Single-note phrases 1 of 27, repeated-note steps 0 of 114 (round 2: 33%). Longest exact melodic repeat 2 notes, transposed 4.
- Statements never overlap any more (round 2 had two motifs on top of each other at the start of the lift): `busy()` makes rim arrival, `lift()`, `close()` and waking from rest wait for the statement under way.
- Silences of 8 s or more: 174 s (13), 269 s (17.5), 435 s (11), 540 s (14.5); the second `closing` (615.9 s) is followed by a silence to the end. A second closing is M0 inverted, slower and lower (`closing inv aug1.25`), so the farewell is not the same twice.
- Chords: no plain major triads (add9, sus2, sus4 for major), bass D2-C#3 (no C2 rumble), chord lengths mixed 5.5-7 s, 8-13 s and 17-26 s (the melody leaves the first half of a long chord alone).
- Repetition: chroma onsets max 0.79, note events 0.33. The raw 20 s chroma max is 0.936 (216 s vs 526 s): both windows are an Aadd9 held under a silence of the melody (rest, and after the closing). It is a held chord heard twice 5 minutes apart, not a repeated melody; I left it.

Reaction
- Rim: the reverb send, brightness, width and air layer rise within ~2 s of arrival; a walking statement under way is cut after the notes already begun, and the rim statement comes 2 s later in the high register (seed 1: smoothed rim passes 0.2 at ~333 s, high statement D5 E5 A5 at 335.3 s). Rim 330-360 s: 26 melody notes/min, music +2 dB over walking.
- Stand sparser than walk: when the horse stops, the next statement waits 6-10 s, standing gaps are x3 the walking gaps (round 2: x2.2), and the silence after a closing is x1.4. Stand 570-630 s: 10 melody notes/min vs 14.8 walking (round 2: 16 vs 14.8).
- After the transformation: `lift(0)` stops the harmonised statement under way (`hush`), then 6 s with no new statement; down 507-515 s: 0 melody notes (only the rolled chord from `chord()`). Walk 515-570 s: 10.9/min.
- `chord()` now also silences melody notes already scheduled but not yet begun (round 2 left a lone note under the roll).
- Rest: 7.6 melody notes/min, statements M0 augmented and whole (one slow clear statement every 20-28 beats), music 5.7 dB RMS under walking.

Harmony: 0 clashes (dry, wet tails, melody against ringing melody), 180 melodic notes.

Bare grass in `site_real_input_mouse_open.png`: not a regression. `test/real_input.py` sets `window.__OPT={q:.05}` and `s.grass.thin(.05)` (5% grass) on purpose so SwiftShader can play it; the script is unchanged since the first commit. The dev harness and baseline captures use full grass.

## Round 4 (builder)

Fixes for the round 3 grader and tester notes. Files: `src/audio.js`, `src/music.js`, `test/render_audio.html/.py`, `test/analyze_audio.py` (main.js untouched). Numbers are seed 1, 10.5 min scenario (`out/r4i`, `python3 test/analyze_audio.py out/r4i`); seed 2 in `out/r4h2`.

Level and calm
- Music bus `LEV` 2.2 -> 1.38 (-4 dB). New: the reverb send of the music is high-passed at 220 Hz. The long dark reverb was piling the bass up into a low boom (in a transformation the mix at 82 Hz sat 10 dB over the dry music). Calmer and clearer.
- Music as heard (alone, with its reverb, through the output chain; new `MUSIC_ALONE=1` render, analyzer `music_alone_with_reverb`): integrated -23.8 LUFS; walk 0-150 s -25.0 LUFS (3 s short-term median -26.2, max -20.1, 5 s above -22); rest -30.7; rim 330-360 -25.2; rimstand -23.3; lift -19.8 (max -17.4); walk after -24.1; stand -25.6.
- Balance while walking: music -25.0 LUFS vs wind+leaves+grass -21.9: the music now sits 3 dB under the meadow (round 3: 1.6 dB over). Decision: under rather than level, the calmer choice.
- Full mix: -20.2 LUFS integrated (round 3: -18.5), -22.1 dBFS RMS, true peak -4.8 dBTP, 0 clipped samples; music bus true peak -11.0 dBTP. 3 s short-term max -16.2 (364 s, rim wind with music; walking max -17.4). The -21/-22 target is not reached because the meadow itself is about -20 with the hooves: wind/leaves/grass are fixed at 0.7 of v2 by the brief and hooves/water/crickets/owl must stay as they are. I did not lower the master output, since that would change the hooves too.
- Rim wind (decision, calmer option): at the rim the extra wind drive is .20 instead of v2's .30 for the gains (filters still follow v2's drive). Everywhere else the gains are exactly v2 x 0.7. At the rim this is another -0.83 dB of wind (output vs plain x0.7, `wind_leaves_grass.plain_0.7_with_v2_rim_drive.rim.page_vs_this_db`), -3.9 dB vs v2 in total. `start(ctx, {rimDrive: .3})` gives v2's drive. The rim arrival is no longer far above the rest (330-360 s short-term max -16.5 vs walking -17.4; round 3: -13).
- Field fade in a transformation: now in dB, 60 dB in 7 s then silence (`snd.ambDb`), out and back. Round 3 faded linearly in gain over 5 s, which drops off with a visible edge at the quiet end. The grader's ambient note asked for v2's 1 s ramp; the calm note asked for a dB / equal-power fade over 6-8 s. I chose the dB fade (calmer, no edge). The target level is still exactly v2's (1 - .85 v) * field.
- Star-gallop step notes back to v2's level: `.010 + .01 R` (round 3 had .012).
- Attacks: shortest parameter 72 ms; fastest measured 10-90% rise 52.9 ms (median 66 ms).

Composition
- Repetition: the round 3 repeat (Aadd9 to Dsus2 under no melody, twice) came partly from a bug: after `cut()`/`close()` the chord-pair memory (`prevName`) still pointed at a chord that had been dropped, so the pair actually heard was never remembered. Fixed. Also: (1) a chord long enough to fill a 20 s window (over 12 s) is not given to the same root twice within 10 minutes; (2) in every chord over 9 s the bass moves once, slowly, to the fifth (or the third, not in sus chords) at a random point, so a held chord is never the same held moment twice. I tried a bass inversion for repeated chords first and dropped it: Em7 over G sounded like G6 and raised the measure (0.97). Raw 20 s chroma max: seed 1 0.762 (99 s vs 488 s), seed 2 0.893 (54 s vs 250 s). Seed 2 is close to 0.9 because the chroma is weighted to the bass. Chroma onsets 0.71, note events 0.33, longest exact melodic repeat 3 notes, transposed 4. The exact-shape memory now keys on the real start note (it used key + scale degree, so the same notes in D and in G counted as new; that gave a 5-note repeat at 22.7/306 s in an early render).
- Rest: the statements take turns through four forms, never the same twice running: slowed whole, upside down and slowed, the head only (aug2), and an echo in the low register (D3-D#4). Seed 1: M0 aug1.5 whole (168 s), M2 low echo (223 s), M3 head aug2 (269 s).
- Motifs return: a motif not heard for 150 s is taken next (outside a closing). Seed 1 counts M0 11, M1 6, M2 6, M3 5; M2 is at 36, 223, 371, 454, 480, 506 s. In a transformation the motifs take turns (never the same motif twice running).
- Joins: the start note of a statement pays 3 per semitone over a fifth (7 st) away from the last melody note, so there is no 17-semitone seam into the transformation.
- Phrases: walking statements have no inner gap longer than 2.2 s (3.2 s at rest), so the notes hold together as one phrase. Single-note phrases: 2 of 30 (one cut by the end of the transformation).
- After a closing: the next statement is an afterword: the head of the main motif, slowed, low (A3-A4) and softer (tag `afterword head aug1.5`), not a new idea.

Harmony
- No C natural anywhere (`opts()`): in G the IV (C) and ii (Am) chords are left out, so the walk-to-rest no longer turns to C and A minor. The keys stay D, G, A in their bright colours.
- Passing tones (scale tones not in the chord) end just before the next note begins (`rel`, about -25 dB at the next onset), so a G over Asus4 does not ring on against the F# after it.
- Rim air tones follow the harmony: at each chord change each voice moves to the nearest tone of the new chord that it was not sounding (step where it can), range C5-C6 (was up to E6). No high pedal stands still.
- The `chord()` roll lets go 0.5 s earlier than the melody, so its tail is gone when the next chord begins.
- Clashes: 0 dry, 0 wet (167 melodic notes), 0 melody against ringing melody; seed 2: 0 of 185.

Reaction
- Bug fix: leaving the rim never reset the rim state (the reset sat inside a code comment), so the rim colour stayed on to the end. Now, when smoothed rim falls under 0.1, the air tones fade out (time constant 2.5 s), and the openness (reverb send, brightness, width, piano pan) falls with a 4 s time constant, close to nothing within about 10 s. Seed 1: last air tone 452-463 s; openness 0.32 at 520 s, 0.09 at 525 s, 0 at 540 s.
- Rim: the music bus opens 1.6 dB louder (`1 + .2 * open`).
- Transformation crescendo: the swell is smoothed with a 9 s time constant (10-90% in about 20 s). While it is under 0.7 the statements are the motif's head only, soft and 5-7 beats apart (tag `head rising`). Then they are whole and harmonised, 3-4.5 beats apart, and the arpeggio joins only above 0.7. The music bus rises +2.3 dB with the swell (piano -30%, strings +30%). Music alone: lift -19.8 LUFS vs rim arrival -25.2 and rimstand -23.3 (short-term max -17.4 vs -21.8 and -19.4). Full mix lift median -19.7 vs walking -20.6, so the mix rises in the lift even though the field fades out.
- Rest still thinner: 7.2 piano notes/min vs 14.8 walking; music -36.7 vs -30.5 dBFS RMS.

Wind, leaves, grass: everywhere but the rim exactly v2 x 0.7 (targets / v2 formula 0.69996-0.70001; output calm 0.700, gusty 0.714). Hooves/water/crickets/owl output ratio 1.004 (max 1.036).

## Round 5 (builder)

Fixes for the round 4 grader notes. Files: `src/audio.js`, `src/music.js`, `test/render_audio.html/.py`, `test/analyze_audio.py`, `docs/v3/hooks-D.md` (main.js untouched). The scenario is now 11.5 min (60 s walk after the rest, 110 s rim stand; see hooks). Numbers are seed 1 `out/r5k` (mix + music alone; the air and others renders are `out/r5e`, same code for those sounds) and seed 2 `out/r5k2` (mix). `python3 test/analyze_audio.py out/r5k`.

Level and calm
- Decision: the page's output gain `OUT` .78 -> .55 (-3.0 dB), for every sound at once. This is a master volume: the balance between hooves, water, crickets, owl, wind and music is unchanged, and wind/leaves/grass stay exactly 0.7 of v2 relative to everything else. I read "do not change hooves/water/crickets/owl" as their level in the scene, which this keeps; the owner can set `OUT` back to .78 for v2's loudness.
- Full mix: -22.5 LUFS integrated (round 4 -20.2), RMS -24.5 dBFS, true peak -6.9 dBTP, 0 clipped (seed 2: -22.6, -7.9 dBTP). 1 s peaks: walk -8.8, rest -10.3, walk after rest -9.1, rim -8.3, rim stand -8.3, transformation -6.9, walk after -9.3, stand -10.0. The transformation goes over -8 because it is meant to swell.
- Wind: a gentle 80 Hz high-pass (12 dB/oct, Q .6) on the wind's body only (`snd.whp`). Wind/leaves/grass energy at 20-60 Hz: -15.4 dB of the total (without it: -8.6). Full mix 20-60 Hz: -16.4 dB (round 4: -9.6). The wind's LUFS changes by only 0.04 dB, because K-weighting hardly counts that band: the rumble was felt, not measured. The gains are untouched.
- Music low end: strings and bass high-passed at 75 Hz (D2 -5 dB, 50 Hz -9 dB), bass gain .060 -> .050, reverb send high-passed at 220 Hz (round 4). The 50-100 Hz share of the music is about the same as round 4 (-5.0 dB dry, -5.6 with reverb; round 4 -4.9/-5.4): the bass fundamentals D2-C#3 sit in that band and I kept them, as the warm floor of the strings. What is gone is everything under 70 Hz and 3 dB of everything overall.
- Music alone with its reverb (as heard): integrated -25.7 LUFS. 3 s short-term max per phase: walk -23.8, rest -27.5, walk after rest -24.6, rim -23.4, rim stand -23.0, transformation -16.9 (allowed), down -18.1 (the swell falling away), walk after -23.7, stand -24.4. Nothing over -22 outside the transformation and the 8 s right after it (round 4: 18 s in the rim stand, 5 s in the first walk).
- Entries after a silence: the first chord out of a silence is at least 15 s long, not on a root that had a long chord in the last 10 min, and all its voices fade in evenly in dB from -36 dB over 11-13 s (no bass move and no low piano root in it). The piano joins 9.5-11.5 s after the chord begins, and that first statement is .7x (tag `entry`). A bell out of a silence is .6x with a 250 ms attack. Largest 3 s rise of the music with reverb: 9.8-12.4 LU in every phase (round 4: 21-24). It is not under 10 everywhere, because the piano's first soft note still lifts the short-term curve by 2-3 LU on top of the string fade. The 19 LU at 6.6 s is the very start of the page (the lead bells over the first fade-in).
- Attacks: shortest parameter 70 ms; fastest measured 10-90% rise 47.8 ms, median 67.8 ms.
- Bug fix: leaving the rim cancelled the envelopes of `air` tones that had not begun yet. That left their gain at the WebAudio default of 1, a loud high tone (seed 2: music -3.7 dBFS, mix -1.4 dBTP at 566 s). Not-yet-begun air tones are now dropped, and every string envelope starts at gain 0.

Composition
- Longer lines:
  - Walking statements may run on home by step (`home`, 6-8 notes, 40%), and the rhythm changes between statements (`rhythm`: a pair of notes dotted or swapped, 50%).
  - Rim statements are the motif and then its head a step or two higher (`whole sequence+N`, 8-9 notes), or the fragment sequence (6 notes, not for the same motif within 150 s).
  - Rest statements run on home (`aug1.25 whole home`, `inv aug1.25 home`, `low echo aug1.25 home`, 6-8 notes), one every 26-34 beats.
  - Each transformation sings one long line: one motif running on into another, harmonised (`long line harmonised`, 9-12 notes).
- Phrase lengths, seed 1 (mean notes, longest): walk 6.1 (10), rest 6.0 (8), walk after rest 8.5 (10), rim 7.0, rim stand 7.2, transformation 5.2 (9; seed 2: 12). Single-note phrases 0 of 27, two-note 0.
- Range: the walk aims each statement at a register of its own, drifting over C4-G5. Walk 0-150 s: MIDI 59-76, 9 distinct pitches (round 4: mostly A4 B4 D5 E5).
- Distinct motifs: M3 is now short-short-long with a dip under its start (`0 1 4 2 1 -1 0`). If a statement's first three notes or first three steps were already heard from another motif, it starts on another note. Heads shared between motifs: 0 in both seeds (round 4: M3 and M1-inverted were both A4-B4-D5).
- Cadences and ending: plain triads appear only in cadences. Before every planned silence the group arrives: IV, IVadd9, Vsus4 or V (only V forms in G), least recently used first, then I as a plain triad. After `chord()` (the end of a transformation, or the sky turning) the music comes home: G, Gadd9 or Asus4, then D, with the closing statement over them, then a silence. Seed 1 ends Gadd9 -> D; seed 2 ends G -> D. There are 9 cadence chords out of 56. No C#m7 any more (no iii chord in A).
- Determinism: the star-step note and the sound details (detune, attack jitter) now come from a second seeded stream (`r2`), so they no longer move the composition. The mix render and the music-alone render of seed 1 have the identical note log (529 notes, `determinism_mix_vs_music_alone.same_note_log` true). Round 4's difference came from the star-step note, which was drawn from the stream the hooves also use.
- Repetition:
  - Seed 1: raw chroma 20 s max 0.803, chroma onsets 0.806 (172/590 s: two rest-like held moments), note events 0.375, longest exact melodic repeat 4 notes (3.7 s), transposed 4.
  - Seed 2: raw chroma 0.929 (93/607 s: two Bm7 fade-ins out of a silence, 8.5 min apart; every other root had a long chord more recently), onsets 0.725, note events 0.5, exact 3.
  - The raw chroma measure scores a held chord heard twice as a repeat. I tried four ways to keep the fade-in chords apart; the last one (never the same root within 10 min while another is free) is in.

Harmony
- No C natural anywhere in the melody (`melody_c_natural_notes` 0; the scale step C in G is skipped as well).
- Clashes: 0 dry, 0 wet (201 melodic notes), 0 melody against ringing melody. Seed 2: 0 of 204.

Reaction
- Transformation: the music bus rises +7 dB with the swell (`1 + 1.3 swell`; round 4: +2.3). The strings carry it, the piano steps back (-35%), and the swell falls with a 5 s time constant.
  - Music with reverb: -19.9 LUFS in the transformation against -28.1 walking.
  - Mix short-term median: -19.8 in the transformation against -23.2 walking (+3.4 LU; round 4: +0.9), even though the field sounds fade out.
- Rim:
  - The air voices are now a soft high string: sines and two detuned saws under the string filter, C5-C6, moving with the chords.
  - The reverb send rises to .70 (+.25), and the piano opens wider and an octave higher. The bus itself rises only +0.7 dB.
  - Rim 22 piano notes/min, rim stand 21.3 (walk 16). Mix median rim -21.8 and rim stand -20.7 against walk -23.2 (mostly the rim wind).
- Rest: 8.4 piano notes/min against 16 walking. Music RMS -36.2 against -30.5 dBFS, mix median -24.5 against -23.2.
  - Decision: I did not duck the wind at rest, as the grader suggested. The brief fixes wind/leaves/grass at exactly 0.7 of v2, and a duck would break that. The rest is felt in the mix through the hooves stopping and the thinner, lower music.
- Walk after the rest (300-360 s, now 60 s long): 17 notes/min, 8.5 notes per phrase. Walking density comes back.

Wind, leaves, grass (seed 1, `out/r5e`)
- `rimDrive` is back to v2's .30, so the cut is exactly 0.7 everywhere, the rim included. The grader had noted that the round 4 easing gave 0.638 at the rim.
- Output ratio: calm 0.700, gusty 0.704, rim 0.700. Node gain ratios 0.699-0.702. Targets divided by v2's formula: 0.69996-0.70001.
- Hooves/water/crickets/owl output ratio 1.001 (max 1.007).

## Round 6 (builder)

Fixes for the round 5 grader notes. Files: `src/music.js`, `src/audio.js`, `test/render_audio.html/.py`, `test/analyze_audio.py`, new `test/stems_report.py`, `docs/v3/hooks-D.md` (main.js untouched). Numbers: seed 1, 11.5 min scenario, `out/r6c` (mix + music alone; the stems are `out/r6b`, same code for them). `python3 test/analyze_audio.py out/r6c`.

Ambient balance (the numbers the grader asked for)
- New `STEMS=1` render: each source alone, 90 s of gusts, rim swings, walking hooves, water, crickets and one owl call, v2 (x1.0, rim drive .30) against the page, through the same output chain. `stems_before_after` and the level plot `test/stems_report.py out/r6b` -> `out/r6b/stems.png`:

  | source | RMS v2 -> now (dBFS) | change | LUFS change |
  |---|---|---|---|
  | wind | -21.28 -> -24.37 | -3.09 | -3.09 |
  | leaves | -35.62 -> -38.72 | -3.10 | -3.10 |
  | grass | -41.86 -> -44.96 | -3.10 | -3.10 |
  | hooves | -37.07 -> -37.07 | 0.00 | 0.00 |
  | water | -51.86 -> -51.86 | 0.00 | 0.00 |
  | crickets | -68.83 -> -68.83 | 0.00 | 0.00 |
  | owl | -60.31 -> -60.31 | 0.00 | 0.00 |

  (wind -3.09 rather than -3.10: its gust peaks touch the output compressor slightly less after the cut.)
- Decision: a transformation no longer takes the meadow away. The field sounds (wind, leaves, grass, water, crickets) duck by at most 12 dB, at 2.4 dB/s (about 5 s each way), and never reach silence, even when a film sets `field: 0`. v2 and rounds 1-5 faded them to silence, which the grader heard as a scene cut with hard edges. Hooves and the owl are not ducked (as before). Analyzer `field_duck`: deepest -12.0 dB, fastest 2.44 dB/s. This changes v2's transformation behaviour for water and crickets, which the brief says to leave alone. I read that rule as their level in the meadow, which is unchanged (0.00 dB above). The grader asked for this duck explicitly.
- I did not change the wind level. The brief fixes it at 0.7 of v2. It still sits above the music while walking (wind alone about -22 LUFS against the music's -31). If the owner wants the music more forward, the simplest change is `LEV` in music.js (+1 dB = x1.12).

Calm
- Swell: the music bus rises +2.6 dB in a transformation (was +7). The swell gets fuller through four string voices spread wider (MIDI 47-74), not through level. The swell rises with a 12 s time constant and falls with 6 s (was 9/5). Music with reverb, 3 s short-term max per phase: walk -25.8, rest -31.4, rim -27.6, rim stand -28.0, transformation -22.3, down -26.9, walk -24.9, stand -26.1. Nothing reaches -22 (`over_-22_s` 0 everywhere; round 5 transformation -16.9).
- The 528 s spike: star steps (`spark`) are now .7x with a 220 ms attack. They never take the pitch the piano has just played (round 5 doubled A5 at 528 s), and they wait until the strings have faded in. `arp` notes have a 200 ms attack and are softer. Mix 1 s peak in the transformation is -10.6 dBFS (round 5 -6.9). Mix true peak -8.1 dBTP, 0 clipped, integrated -23.5 LUFS.
- Re-entries after a silence:
  - The first chord is 20-23 s long. All its voices (strings, bass, swell layer, rim air) fade in from -45 dB over 16-18 s, evenly in dB, about 2.6 dB/s.
  - The piano joins only when the fade is complete, at .55x. Its first phrase grows from .6x over its first notes.
  - Bells out of a silence are .45x.
  - Analyzer `music_alone_fastest_rise_db_per_s` (3 s short-term, 1 s steps, where the level reaches -50 LUFS): 4.9 dB/s after the first 10 s, at 235 s in the rest. That is the rest's bass at about -48 LUFS, where the window edge dominates. Largest 3 s rise per phase is 4.9-9.7 LU (round 5: 9.8-12.4).
  - The first 10 s still show 31 dB/s: the lead bells out of the opening silence, at -38 LUFS. Any first sound entering a 3 s window does this.
- Low end: a -7 dB low shelf at 150 Hz on strings and bass, after the 75 Hz high-pass. Bass gain .045 (was .050). Voices under C4 are almost undetuned, and the bass triangle is not detuned at all (no slow beating, which was the striping the grader saw). Share of 50-100 Hz in the music with reverb: -8.2 dB (round 5 -5.6).
- No owl in the music-only measurement render (`only: 'music'`). Its hoots had been read as music entries.

Reaction
- Rest:
  - The moment `rest` (raw) goes over 0.5, pending melody is dropped and the string voices above the bass fade (1.6 s time constant, gone in about 5 s). The first rest phrase comes 7-10 s later. There is no full statement first.
  - Chords voiced while resting have no strings: bass and piano only.
  - Rest piano .75x, piano bus -20% at rest. Below C4 a rest phrase moves only by 4ths, 5ths and octaves (no low thirds or seconds).
  - Music with reverb at rest: median -45.2 LUFS, integrated -39.1 (walk -30.9). Rest piano phrases sit at 62-74 in this render.
- Rim: it opens with space, not level.
  - The bus is -0.9 dB at the rim, and the reverb send rises to .80 (+.35).
  - Rim phrases have notes x1.4 longer, are .75x, 9-13 beats apart, and drop the added sequence. Every second phrase is followed by a 6-10 s breath, and every third chord at the rim has no strings (bass and the high air only).
  - Rim stand: 4 phrases in 110 s, range 69-86, 12.5 piano notes/min. Rim -31.3 and rim stand -32.7 LUFS, against walk -30.9.
- Transformation: -26.6 LUFS against walk -30.9 (+4.3 LU), with 26 piano notes/min, the widest string spread and the meadow ducked by 12 dB under it.

Harmony
- A sustained tone that is not in the next chord starts its release 1 s before the change (0.45 s time constant, -19 dB at the change). Common tones carry over.
- When the next chord is replaced after the strings were scheduled (`chord()` -> `home`, or `close()` ending a planned silence), the sounding tones are re-released the same way (`retire`).
- New analyzer check `notes_vs_chord`, every note against the chord sounded under it:
  - 160 melodic notes. 28 are non-chord scale passing tones, and 0 are m2/M7/tritone against any tone of any chord they sound over.
  - 264 sustained notes. 1 is held more than 0.5 s into a chord without it (a bass G under 0.9 s of Bm7, a consonant tone).
  - The older checks: clashes dry 0, wet 0, melody against ringing melody 0, `melody_c_natural_notes` 0.
- One harmonic event that happens once: the first chord group planned while the horse stands at the rim begins with a borrowed flat-seven add9 chord, held 14-17 s and then followed by IV (Cadd9 in D; this render was in G, so Fadd9 at 444 s). The melody avoids its m2/tritone tones as for any chord. `chords.outside_their_key` lists it.
- Ending: cadence chords keep their root in the bass. The scenario ends G -> D with the bass on D2 (`chords.last_bass_note` D2 under D at 661.6 s), with the closing statement over it and then a silence into the ambience.

Composition and repetition (seed 1)
- 23 statements: M0 9, M1 5, M2 5, M3 4. New forms: `aug1.4`, `breath`.
- Silences of 17-27 s at 114, 188, 322 and 601 s.
- Repetition:
  - 20 s chroma max 0.865 (103/178 s, two held chords).
  - Chroma onsets 0.902 (279/310 s: two sparse rest/entry moments with one or two notes, which this measure scores high).
  - Note events: max share 0.375.
  - Longest exact melodic repeat: 3 notes. Longest transposed repeat: 5 notes (20 s and 564 s: the main motif at the start and as the closing statement, which is meant to come back).
- Determinism: the mix and music-alone note logs are identical.

Not done / for the owner
- The wind still leads the mix while walking (see above). The brief fixes it, so I left it.
- The lead bells at the very start rise out of silence (31 dB/s on the 3 s meter at -38 LUFS). This is the page's click cue, and I kept it as is.
