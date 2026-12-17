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
