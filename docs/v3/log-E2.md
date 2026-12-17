# Track E2: the Wisdom button and the quote text

## Round 1 (builder)

Button
- The grey pill is gone. `#wisdom` is still a real `<button>` (accessible name “Wisdom” from its label; the moon and stars are `aria-hidden`). It holds a small moon (14 px, pale, softly lit from the upper left) inside a 46 px halo and a ring of nine tiny stars of different sizes, with “WISDOM” beneath in Cormorant Garamond 500, 14 px, spaced capitals. The whole button is about 100 × 72 px, so the hit area is well over 44 px on desktop and phone.
- Breathing: halo, moon and ring share one 6 s ease-in-out cycle (halo scale 0.86→1.06 and opacity 0.5→1, stars 0.45→0.95, moon 0.82→1). Chosen at the slow end of the 5–7 s range: calmer. A CSS variable `--ph` sets the phase, which lets `E2.breathe(p)` freeze it.
- Focus: a thin rose outline (the page's existing accent) with a faint rose glow, only on `:focus-visible`. A mouse click blurs the button as before; a keyboard press keeps focus on it. Space anywhere still presses Wisdom; both now go through `app.press()`.
- Reduced motion: no breathing; the halo and stars sit still at a mid glow. The global reduced-motion rule shortens animations to 0.01 s, which would have made the infinite breathing flicker, so the button's animations are switched off outright there.

The light
- `app.press()` sends a soft mote (a 48 px glow and seven fading trail points, DOM elements in `#mote`) from the centre of the moon to just above the horse's withers (its screen position is recomputed each frame, so it follows the horse and the camera). Flight 1.15 s along a gentle sideways arc, eased in and out. On arrival it rests there with a slow pulse; the bow already in `wisdom()` happens as it lands, and the transformation starts as soon as the light has arrived and the bow is done (`wisdom()` awaits the arrival, then the light blooms out over 1 s). With the horse standing the transformation begins ~1.25 s after the press. If the horse is lying down it first gets up; the light waits on it (up to 14 s).
- I chose DOM over the 3D scene: no cost to the renderer, no shader changes, and the light can start exactly at the button. The button itself fades out as the transformation begins, so it reads as the light leaving it.
- The arch still starts a transformation with no light (it is not the button). Reduced motion: no flight; the light fades in on the horse in 0.6 s.

Quote text
- Font: Cormorant Garamond 500 for the words (28–42 px desktop, 25 px on phones), Cormorant Garamond italic for the attribution. Chosen over EB Garamond for its finer, more lyrical shapes at display sizes; the weight is 500 rather than 400 so the thin strokes hold up over the sky.
- All fonts are now self-hosted (section G needs it anyway): `site/fonts/` holds woff2 files for Cormorant Garamond (500, 400 italic), Alegreya (400, 500, 400 italic) and Alegreya Sans (400, 500), latin and latin-ext subsets with `unicode-range` (latin-ext covers ō, ū, ŭ, ā, ł, ń in the quotes), from the Fontsource packages, with the three OFL licences beside them. The Google Fonts link and preconnect are removed from `site/index.html` and `test/app.html`; both have the same `@font-face` rules (paths differ). README credits updated.
- Gathering (`src/wisdom.js`, `Gather`): each word is drawn once into an offscreen canvas in the real font, and its ink is sampled into a few points (at most 5 per letter). Each point starts as a faint star 16–56 px away, with a small drift shared by the word, then drifts in on a slightly curved path over ~2 s and fades as the word itself comes up (opacity and a 3 px blur clearing). Words follow each other left to right, 0.17 s apart (less for long quotes, so the longest, 29 words, is fully gathered in about 6 s); the attribution fades in last. The points are drawn with one glow sprite on a 2D canvas laid over the text, only while gathering, then the canvas is cleared and nothing runs per frame. It is seeded by the text, so the same moment always looks the same.
- Dimming: `#qdim`, a radial gradient (closest-side, 0.68 → 0.54 → 0.24 → 0 of the night colour) 340 px wider and 300 px taller than the text block, fading in over 2.4 s with the first stars. No edges. On the phone the moon can sit right behind the words; the dimming and the text shadow keep them readable there.
- The quote stays: no more timer. It goes on a pointer press anywhere but the sound button, a movement key, leading the horse (`app.lead`), moving the mouse more than ~50 px while leading, or pressing Wisdom. Free grazing does not touch it. After a transformation that began while leading, the lead is taken up again before the quote appears, so it does not clear it at once.
- Reduced motion: the whole quote fades in over 2.2 s, no points, no blur.

Checks
- `npm run build` OK. `test/cap.py` on `test/app.html`: no console output except the three.js `UniformsUtils` line that was there before.
- Press flow in dev: light `fly` at the press, `hold` at 1.17 s, transformation at 1.29 s; quote showing after the film; still showing after 8 s of grazing; gone after `W`; gone after a click on the field; not gone after pressing the sound button.
- `test/real_input.py 960 540 mouse`: passes, no errors; the quote showed after the film begun while leading, and was gone once the mouse led the horse away.
- Reduced motion (Playwright `reduced_motion='reduce'`): no button animation, quote fades in whole, light 0.6 s fade, Tab reaches `#wisdom` second (after the hidden “Call the horse” button).
- `node test/check_quotes.mjs` OK; `src/quotes.js` is unchanged.
- Speed: nothing is added to the frame while no quote is gathering and no light is flying (both steps return at once), and the 3D scene is untouched, so start/firwood/rim are unaffected.

## Round 2 (builder)

Fixes from the grader and tester, in order.

Button
- Accessible name: `aria-label="Wisdom"` on `#wisdom`, the visible label is `aria-hidden`, so CSS capitals no longer turn the name into “WISDOM”.
- The moon is 22 px (was 14) in a 68 px halo with a wider, softer falloff; the ring is nine real stars of 1.7–2.6 px at full brightness, 60 px across, turning once in 160 s (slow enough to feel, never to watch). Breathing is now clear: halo scale 0.76 → 1.04 and opacity 0.58 → 1 over 5.5 s, stars 0.55 → 1, moon 0.8 → 1.
- A faint pool of dark (a 190 × 150 px radial gradient, 0.42 at the centre, no edge) sits behind the button, so it floats over the grass instead of reading as a speck in it.
- Label 13 px Cormorant 500 (its capitals read like ~12 px in other faces), near-white, stronger dark text-shadow.
- Hover: the halo swells to 1.24×, the moon’s glow widens, the label brightens to white with a faint glow (0.9 s ease).
- Focus: a thin 1 px rose oval that hugs moon and label (outline with a 44/40 px radius) plus the label turning rose; replaces the boxy rectangle.
- The hint gets 18 px of air above the button (gap was 12 px).

The light
- The head is now the button’s moon itself (a 72 px glow with a ~20 px pearl core), growing to ~1.25× as it nears the horse. Sixteen grains of star dust trail it along the arc (0.05 s apart, small fixed offsets, twinkle, fading with distance), so the arc is drawn on the sky and the eye has something to follow from the first frame. Flight 1.25 s (was 1.15), the arc a little more open.
- Arrival: the coat takes the light. The rim light already in the horse shader (`uHover`, the same fresnel rim used for mouse hover, on coat and mane) pulses up to 1.6 over ~0.3 s and fades over ~1.5 s, while the head sinks into the coat (shrinks and fades in 0.8 s) instead of swelling. No shader change, so no frame cost.
- The transformation now begins 0.3 s after the light arrives (a breath while the coat takes it), about 1.55 s after the press; the `hold` phase is therefore always observable.
- The old bloom (head scaled to 2.6×, cool white) is gone. In its place a warm (255,236,212), dim (0.3 at the centre) glow 260 px across with a multi-stop falloff to nothing, rising with the arrival and gone within ~1.8 s. It is screen-space, so it can never become an ellipse on the grass.

Quote text
- Verse is set as real lines: each ` / ` segment is its own balanced block (`#qt .ln`), no slashes on screen. The data in `src/quotes.js` is untouched; the screen-reader line just drops the slashes.
- Measure capped at 700 px (about 50 characters at desktop size); the longest prose quote now sets in three balanced lines.
- Dimming: the main vignette is a little stronger (0.74 centre). New: `#qmoon`, a second local radial dimming that follows the moon on screen (projected from `S.moonDir`, sized from `uMoonR` and the camera’s field of view, 9× the moon radius, 0.7 centre) and fades in only while a quote is showing and the moon sits behind or near the text block. Together they take the moon to roughly a fifth of its brightness behind the words, while the rest of the sky keeps its depth. Cheaper and calmer than a backdrop blur (which would cost every frame in SwiftShader).
- Phones: the vignette footprint is smaller (80 px wider and 170 px taller than the text instead of 340/300), so the sky keeps more depth; quotes over 22 words are set at 22.5 px (25 px otherwise), so the longest fits in five lines; the attribution is 19.5 px and brighter (#e2e8f0); hyphenated names never break at the hyphen.
- Reduced motion: `#quote.calm.on{transition:opacity 1s ease}` (the old rule only changed the duration of `transition:none`, so the words popped in). Words fade in over 1.2 s, the dimming inside them over 1 s, together.

Choices
- I kept the light in the DOM (not the 3D scene) and used the existing rim uniform for the coat: the calmest way to make light and horse join without touching shaders or frame time.
- The ring turns at 160 s per turn rather than faster: at 1x it should feel alive, never like a spinner.

Checks (round 2)
- `npm run build` OK; `node test/check_quotes.mjs` OK; `src/quotes.js` unchanged. `test/cap.py` on `site/index.html` (390×844) and `test/app.html`: no console output beyond the old three.js `UniformsUtils` line.
- `test/wisdom_input.py a11y size light reduced`: all pass (AX name now “Wisdom”; 93×86 px hit box at 960×540 and 390×844; light starts 9 px from the button centre, arrives 0 px from the withers point at 1.30 s, transformation at 1.60 s) except “reduced: the fade is gradual (≥3 in-between frames)”: the page under SwiftShader only gets a frame every ~0.6 s, so a 1.2 s fade (the 0.8–1.2 s the grader asked for) yields 1–2 sampled frames (logged 0.69, 0.97, 1). The transition itself is `opacity 1.2s ease` and runs on the compositor; at real frame rates it has ~70 in-between frames. I kept the grader’s duration rather than lengthening it for the sampler.
- Speed: start 566 ms/frame (DOM-only changes; the 3D scene and shaders are untouched).
