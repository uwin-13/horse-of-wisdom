# v3 log

Decisions made without asking, rounds and scores per item, and the secrets. Newest at the bottom of each section.

## Setup
- Work branch `v3`. Pushed copies: `claude/cool-maxwell-wpyz5h` (session 1), `claude/jolly-pascal-z5ipd8` (sessions 2 and 3; the only branch those sessions may push to). Nothing pushed to `main`, nothing deployed.
- No graphics card in the build machine (no /dev/dri). Everything is rendered with SwiftShader on the CPU. Speed comparisons are SwiftShader render times per frame, a relative proxy only, not real GPU numbers.
- Baseline (before any change): `docs/v3/baseline/*.jpg`, made by `test/baseline.sh`. SwiftShader 960x540: start 595 ms/frame, fir wood 718 ms, rim (north-west) 513 ms.

## Decisions
- Quote fact-checking needs the original texts, and the default network blocked them. A personal cloud environment "horse-of-wisdom" was created that allows 20 named public-domain and scholarly text sites (Gutenberg, Wikisource, archive.org, Stanford Encyclopedia, Van Gogh letters, Perseus, ctext.org and others). Fact-checkers download the source with curl and search the text itself; quote websites are never accepted as proof.

## Rounds and scores
- **E, quotes (research and fact-check):** 6 taste rounds (limit 6). Final, from a fresh blind grader: whole set 7/10 (below the bar), added lines alone 8/10, the 44 original lines alone 5/10. The originals are kept as the owner asked and reworded only where the source differed. 151 quotes from 103 people; 136 verified in downloaded source text, 7 on a scholarly snippet, 4 paraphrases ("after"), and 4 original lines not traced (Weil "attention", Gongsun Long, Mbiti, Kierkegaard "backwards") because their print sources are not reachable from here. Not fake, so kept, and marked in docs/quote-sources.md. Remaining weak added lines named by the last grader: Tagore lamp, Dōgen one side, Browne flame, Kabir moon, Tanizaki shadows, Beethoven pipe, Whitman silence, Katha Upanishad sun. They were not cut, because that would take the total under 150.

- **Owner's fixes, session 2 (this round):**
  - *Star gallop tilt.* The horse kept the slope of the ground it left (H.pitch about −4°) while flying, and the gallop camera rolled ±3°. The pitch now eases to level whenever the horse is off the ground (`H.free` or lift), the roll is gone, and the orbit camera sits at the horse's own height and closer to profile, so the gallop reads level. Checked with frame sheets at 5, 8, 11 and 14 s.
  - *Sound.* New `src/music.js`: a generative piece in four movements that take turns every 3 to 5.5 minutes (felt piano over low strings; harp and cello; singing bowls with a soft choir; starlight glass tones). Five short motifs return as the themes of each movement, changed each time (inverted, backwards, slower, only the beginning, repeated a step away, with a grace note). Chords walk through each mode with no diminished chords; the sky mood (the gate) picks the key (D major, A mixolydian, F lydian, E aeolian); after 23:00 and before 05:00 the quieter movements are favoured. Every note is fitted to the chord sounding when it starts, and chords are planned 30 s ahead so a phrase always knows its harmony. It thins while the horse rests, opens at the rim and swells in a transformation. Under it, a slow breathing swell of dark noise, the cloud sea far below, replaces some of the wind; wind, leaves and grass are at 0.56 of their old gains (the brief's 0.7, and a little more so the music is heard). The old pad, its random bells and the D-major bells are gone; the remaining bells (gate, call, star hooves, transformations) are fitted to the current chord.
  - Offline check (`test/sound.js`, 600 s at 22.05 kHz through the real graph): peak −5.8 dBFS, no clipped samples, −22.2 dBFS RMS overall, three movements heard in the ten minutes, music alone about −28 dBFS RMS against −22 for the night sounds before the rebalance; 0 notes off the chord, 0 repeated 8-note runs.
  - *Wisdom button.* Now the word itself, written in a few hundred small stars over a faint glow of the letters (`src/button.js`); it breathes, brightens on hover or focus, and on press the stars stream up to the horse before the transformation begins, then gather again. Still a real `<button>` with `aria-label="Wisdom"`, 190×64 px, Space and Enter work. Reduced motion: no drift, no stream.
  - *Islands.* Eight small floating islands at 205 to 420 m, each a grassy dome with a few dark firs and layered rock narrowing to a ragged point, with two or three stones drifting slowly below (`islands()` in `src/secrets.js`). This is a first part of brief A only; the island itself is not yet reshaped and the mountain ring is still there.

- **A, floating island (session 3):**
  - *Underside* (`src/island.js`): one rock mesh from the grass edge down 128 m, in thirteen ledges that step in and narrow to a ragged point, with moss on the ledges, dark soil and 520 hanging roots under the lip, and seven stones drifting below. The ground mesh now stops at rim + 3.2 m, where the rock begins, so there is no seam.
  - *Cloud sea* lowered from y −13 to −138, with cloud texture out to the horizon, so the whole underside shows from outside. The near mountain ring is gone. The far range remains, sunk 110 m into the clouds and hazier (0.40 → 0.68).
  - *Stream and waterfall:* a stream leaves the pond at z −44 and winds north to the rim at about −171° (`streamX` in `glsl.js`). The ground is carved for it, there is no grass in it, its bed is wet and it flows. It falls as a thin sheet that widens, breaks up and turns to mist over 120 m. The west wall was shortened (31 → 19 m) so the stream passes. Hooves splash in it, and the water sound rises near the stream and the fall.
  - *Rim trees:* the 240 firs on the south and west remain, plus 30 clumps of 3 to 11 on the open north. The clumps keep ±10° clear at the three lookouts and at the waterfall, and 9 m clear of the arch path. The lip drops at the lookouts (`lookK`). Lookouts now use fixed directions (`LOOKS`), so they match the land.
  - *Opening glide* (`app.glide` in `main.js`): about 9 s from 360 m out over the clouds, looking up at the island, then up past the rim and down to the horse. Any click or key cuts to the horse in 1.4 s. Return visits (`localStorage`) glide for 4.5 s; reduced motion has no glide.
  - Rounds: 5 visual rounds. The first underside read as a plate with sawtooth fins, and the cloud sea hid its point. Fixed by smoothing the ledges, shortening the rock and lowering the sea.
- **C, lying down (session 3):** CC0 clips found in Mesh2Motion (the source of this rig): `sleep` (on the chest, legs tucked, head low) and `lay-to-idle` (getting up, front legs first). Both were baked into the rig with `clips.mjs`; the existing clips are byte-identical. There is no lying-down clip, and running `lay-to-idle` backwards sits the hindquarters first, like a dog, then rolls flat onto the side, which reads as dead. So lying down is authored:
  - sniff the grass (neck and head lowered, 0–0.7 s);
  - fold the front legs to kneel (cannon folded back under the forearm, one leg a little after the other);
  - lower the hindquarters (that part of the clip, run back);
  - settle into `sleep`.
  - It takes 5.2 s. A ground-contact solve each frame tips the body so the lowest front and hind points touch, and sets it down, so no leg goes through the ground. While the horse kneels, its hind legs are kept upright.
  - Lying, it breathes (the `sleep` loop), flicks an ear, sometimes looks round (40% of rests, every 4–11 s), and its head, held up at first, droops over about 28 s.
  - Getting up runs `lay-to-idle` from the chest-down point, front legs first: 2.2 s, measured 2.7 s from key press to standing. Grass is pressed flat in an ellipse under the body (`uLie`).
  - Timer (`src/rest.js`): 30 s with no movement input. Camera drags, zoom and looking round do not count. Grazing stops wandering after 20 s of quiet. It doesn't lie down in water or within reach of the rim. A movement key, a tap or click, a touch-drag or the mouse light moving the horse, or Wisdom, gets it up, and then it does what was asked.
  - Frame sheets (12 frames each, from the real timeline): `docs/v3/lie-down-side.jpg`, `lie-down-front.jpg`, `get-up-side.jpg`, `get-up-front.jpg`.
  - Rounds: 4. Clip-phase mixing looked like a landing from a jump; the clip's start pose was on its side; the head stayed too low; getting up took 3.2 s.
- **G:** `site/share.jpg` (1200×630, the opening shot of the island under the moon). Font licence files (`site/fonts/OFL-*.txt`) added.
- **Quote text:** a held touch or keys moving the horse now clears the quote, as a click or mouse movement already did.
- Checks, session 3:
  - `npm run build` clean.
  - `test/real_input.py` passes on the shipped page with mouse (1280×720), touch (390×844) and reduced motion, with no console errors. It needs Python Playwright; this run used the bundled Chromium via `CHROME=`.
  - `test/keys.js`: 12/12 pass.
  - `test/lie.js`:
    - lies down at 30.0 s and takes 5.25 s to go down;
    - stays down when the camera turns;
    - W gets it up in 2.7 s, then it walks;
    - Wisdom gets it up, then the vision runs.
  - `test/reset.js`: clean for all 13 transformations from standing, led, lying and the far meadow, and near the new edge, after the leap and after the butterfly. The one exception was aurora started from lying, sampled 0.4% before its fade-out ended; it reads 0 two seconds later.
  - `marathon(20)`: 18 transformations, 1490 m walked, 0 samples inside obstacles, lowest camera 0.59 m, empty log.
  - `check_quotes.mjs`: OK.
- Speed, session 3 (SwiftShader, 960×540, `main` and this branch run back to back on the same machine; `main` → now):

  | View | main | now |
  |---|---|---|
  | start | 595 ms | 602 ms (+1%) |
  | fir wood | 671 ms | 709 ms (+6%) |
  | rim | 594 ms | 606 ms (+2%) |


## Secrets (do not put these on the page)

Each one has a switch that exists only in test mode (`window.__DEV`): `app.secret.butterfly()`, `app.secret.fly()`, `app.secret.leap()`, `app.secret.dark(true)`; `app.secret.lookouts` lists the three lookouts.

**Lookouts.** Three places on the open north rim where you can see over the edge: the arch (straight north, through the arch), the moon (about −158°, toward the moon at load), and the dark horse's (140°, toward the nearest island). Each is ±7.5° of rim (about 19 m wide).

**1. The butterfly (after Zhuangzi).** When the horse has been left to itself and is quiet for 6 s, a pale butterfly comes (first after 40 to 110 s, then every 100 to 240 s), flutters in from one side and settles on the withers, opening and closing its wings; it stays about half a minute and leaves if the horse is led, trots or a transformation starts. Click or tap it (32 px, 46 px on touch) and you are the butterfly: the camera follows just behind it, the mouse position steers (left/right turns, up/down climbs) or A/D turn and W/S climb and sink, Shift flies faster. The horse grazes and wanders on its own meanwhile. It stays between 0.3 and 24 m above the ground, and far out over the edge it drifts home. Fly back onto the horse's back, or press Esc, and you are yourself again; the first return in a visit shows Zhuangzi's butterfly line (`butterfly` in `src/quotes.js`). The interface hides while you fly; Wisdom and leading are off.

**2. The leap off the edge.** Gallop (Shift, or the pointer up in the stars) straight at a lookout (heading within about 28° of straight out) and keep going: the horse runs over the lip in a long light arc, never falling faster than 3.2 m/s; the island burns away into starlight as in the star gallop and it drifts down slowly through cloud and nebula for about ten seconds, legs still moving slowly; then the meadow re-forms below and it comes down from 64 m, through the low clouds, slowing all the way, and walks out of the landing a few metres from where the game starts. No impact, no sound of a fall: hooves are muted until it touches the grass, the music swells and settles. Walking or trotting at a lookout stops at the edge as before, and a gallop anywhere else on the rim turns along it or stops. Galloping out through the arch is the leap, not a transformation. Tested: trot at two lookouts and gallop off a lookout stop 4 m inside the rim; gallop through the arch leaps; afterwards every shared uniform, lift, flags and tasks are back.

**3. The dark horse.** On the island at 140° stands a black horse, perfectly still, facing the dark lookout (a silhouette of the horse's own bind pose with a faint moonlit rim). It is there in one visit in five (`Math.random() < .2`, decided at load), and only after 150 to 300 s. It fades in out of the haze only when the camera is within about 20 to 34 m of its lookout, so it is seen from there and nowhere else. Once it has been seen, if you look away (or leave) for 40 s it is gone for the rest of the visit with even odds. The island is 65 m out over the cloud sea; nothing can reach it and nothing mentions it.

- Speed (SwiftShader proxy, 960×540, same machine, before → after): start 685 → 692 ms, fir wood 761 → 743 ms, rim north-east 655 → 570 ms, start facing south 757 → 845 ms. Run-to-run noise here is about ±10%; the islands are the only new thing drawn when no secret is active.
- Checks: `npm run build` clean; shipped `site/index.html` loads with no console errors; `test/reset.js` clean for all 13 transformations from the start and from near the north rim, and clean after a leap; `marathon(20)` clean (one leap happened on its own); `test/real_input.py` not run (Python Playwright is not installed in this session; `test/cap.mjs` is a Node twin of `cap.py` used instead).
