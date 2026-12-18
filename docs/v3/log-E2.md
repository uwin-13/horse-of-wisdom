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

## Round 3 (builder)

Fixes from the grader and tester, in order.

Button
- The moon is now a small lit sphere (inline SVG): limb darkening from a light source at the upper left, soft irregular maria (blurred, 26%, shaped so they never read as a face), a faint terminator shade toward the lower right, and its own breathing glow (`.mg`). The halo is warm at the centre and cool at the edge, so it echoes the sky moon.
- Wider breath, same calm 5.5 s cycle: halo scale 0.62 → 1.1 and opacity 0.28 → 1, stars 0.3 → 1, moon glow 0.42 → 1. Twelve stars now sit evenly on a true circle (sizes alternate a little) and the ring turns once in 120 s.
- `E2.breathe(p)` now sets the breathing animations' own clock. Round 2's version mixed a negative delay with a paused clock, so captures of “brightest” and “dimmest” could come out at the wrong phase. That is likely why the breathing looked so small in the grader's sheet.
- Label: Cormorant Garamond 600 (newly self-hosted, latin only), 15 px, spaced capitals, on a soft dark backing of its own (`.lbl::before`, radial, no edge) so it holds over grass.
- Focus: a 1 px rose rounded rectangle (an outline following the button's 30 px radius) that encloses moon and label with padding, with a faint rose glow. The label turns a clearly rose `#f4bdaf`. I chose a rounded rectangle over an oval: an oval round a wide label and a round moon has to be very large to clear the letters.
- Hint: on a computer it now sits beside the button, level with its moon, smaller (16.5 px), so it never lies across the horse. On touch screens it stays above the button (there it was already clear of the horse). It was already replaced by the leading instructions on first input.

The press
- No more doubled disc: when the light leaves, the button's moon drops to 16% at once (class `gave`) and the light starts exactly on it.
- The button no longer vanishes during a transformation: it sits at 40% (an ember of halo and stars) and fills again over about 3 s when the scene returns.
- The path: a soft luminous trail drawn on a canvas, a dense run of feathered glows along the arc behind the head (0.95 s long, thinning and fading with age), with 16 grains of star dust falling a little behind and below it over about a second. After arrival the trail flows on into the horse.
- Arrival: the head opens into a wide, faint bloom (scale ×2.1, opacity down to ~40%) and sinks away, so there is no flat disc on the coat. A moon-coloured bloom (340 × 300 px, no edge) spreads over the coat, and the coat's own fresnel rim (`uHover`, round the whole outline of body, neck and mane) rises to 3.0 and fades over ~2 s.
- The transformation's ground burn (`ember()` in `src/glsl.js`, shared by the grass, the island and the far grass) is held at 30% while its radius is under ~3 m, ramping to full strength by ~28 m. It starts under the horse where the light sank in and never clips to white (mirror, press_7). Larger radii look as before.
- Not changed: the camera move in the press frames is the film's own establishing shot (mirror eases to a side view over 3.2 s). Changing each film's camera is outside this section.

Quote
- The moon behind the words is now veiled in the sky shader itself: a new uniform `uMoonQ` (src/shared.js, src/sky.js) takes the disc to ~45% and its halo and cirrus glow to ~40–50% only while the moon sits behind or near the quote. There is no dark ring and no DOM dimming disc (`#qmoon` is removed). Cost: one multiply in the sky shader.
- The gather: each letter now forms from its own star points (about 2 px apart, up to 22 per letter). They start in a loose cloud round that letter rather than a band beside the line, drift in over 1.6 s, brighten and shrink to fine points as they settle on the strokes, and the word comes up under them only once they are in place (0.7 s, blur 1.6 px → 0) while they fade. There is no grey placeholder text. Under additive blending the settled stars draw the letters in light.
- The dimming is wider and fuller toward its edges (400 px wider and 380 px taller than the text; 0.78 → 0.70 → 0.46 → 0.18 → 0). The attribution has its own soft dark (`#qa::before`), so it reads over branches and the bright horizon.
- The attribution is Cormorant Garamond italic 500 (self-hosted, new; the 400 italic files are removed), 20.5–24.5 px (20 px on phones), brighter `#e1e7ef`, with a stronger shadow. It stays on one line if it fits, else breaks only before “trans.”. Names never break.
- Phones: a verse line that would wrap makes the verse a little smaller (0.5 px steps, never below 20.5 px). The longest quote sets at 21.5 px in its four lines with no line wrapped. For the attribution of the longest quote: “Lady Midnight (Zi Ye), Tzŭ-yeh Songs, 2,” / “trans. Waley”. I chose one unbroken line per verse line over the grader's example break (“Out of Nowhere, Nothing / answered yes”): it keeps the poem's own lines.

Tester
- Reduced-motion quote fade: now driven on game time like the gather (inline opacity, smoothstep over 1.2 s, dimming over 1 s). Under SwiftShader the frame clock is capped at 0.05 s per frame, so the fade passes through about 24 in-between values, per frame and per timer. At real frame rates it is the same 1.2 s fade. The tester's check “#quote fades by a real opacity transition of 0.8–1.8 s” tests the old mechanism and no longer applies; see docs/v3/hooks-E2.md.

Checks (round 3)
- `npm run build` OK. `node test/check_quotes.mjs` OK. `src/quotes.js` is unchanged.
- `test/cap.py` on `site/index.html`: no console output beyond the old three.js `UniformsUtils` line.
- `test/wisdom_input.py a11y size light reduced`: 26 checks, all pass on the final build (a11y and reduced re-run after the last CSS change: 15 passed, 0 failed). That includes “reduced: the fade is gradual” (8 frames between 0.05 and 0.95) and its 20 ms timer version. The focus ring is a real `outline` (1 px rose, following the 30 px radius), so the tester's focus check sees it. With reduced motion the button's fade-in is 1.4 s, so no transition is still running when the check looks.
- Speed (test/baseline.sh, SwiftShader): start 522, firwood 537, rim 462 ms per frame (baseline 595/718/513). The only per-frame additions are one uniform multiply in the sky and, during a press only, a 2D canvas trail.

## Round 4 (builder)

Fixes from the grader, in order. The tester reported no failing checks.

Button
- Placement: on screens wider than 600 px Wisdom now rests in the lower right corner (fixed, 22 px from the right, 16 px from the bottom), off the horse, which stands in the middle of the frame in the start view and while grazing. A small moon low on the right answers the sky's moon high on the left, so the hero image keeps one main moon and the horse is alone in the centre. On phones the horse stands higher in the frame and the button was already clear of it, so it stays centred at the bottom, a little larger (orb 92 px, moon 28 px, label 16.5 px) so it reads as something to press.
- The hint is no longer beside the button: on wide screens it is its own quiet centred line at the foot of the screen (17 px, the same soft dark backing); on phones it sits just above the button (10 px gap) instead of floating far above it.
- Breath: still 5.5 s, but a narrower swing so the bottom never reads as "off": halo opacity 0.5 → 1 and scale 0.8 → 1.08 (was 0.28 → 1, 0.62 → 1.1), the ring of stars 0.66 → 1 (was 0.3 → 1), moon glow 0.62 → 1.
- Focus: the rose rounded rectangle is gone. The focus is now a thin rose ring that follows the ring of stars (`.orb::after`, 1 px with a soft rose glow), and the label turns rose. The outline itself is kept but transparent, so the focus still shows in Windows forced-colours mode.
- Orb a little larger on desktop (80 px, moon 24 px).

The press
- While the light is out and during the transformation, only the button's moon stays, dimmed to 30% inside its faint ring of stars (34%). The halo, moon glow, dark pool and label all go out, so nothing is left as a separate blur and the gesture ends cleanly. They come back slowly when the scene returns (label and pool over ~2.6 s).
- The light is now a soft, larger orb (128 px gradient with a small bright core). Its path is a cubic curve: out of the corner it rises up the right of the screen and comes down onto the horse's back from above, so it never crosses a leg or the head. On phones it first swings out to the right. Flight 1.3 s (was 1.25).
- Trail: the hard streak is gone. It is now a very faint wide glow just behind the head, plus 90 fine motes shed along the curve. Each mote drifts outward and a little down, twinkles and fades over 0.9–1.6 s, so a fading curve of star dust follows the orb.
- Arrival: a wash of light spreads over the coat from the withers in about 1 s, brightest along the outline (fresnel) and over the mane. New uniform `uWash` in the horse and hair shaders (radius, strength), one branch that is skipped when it is 0. The lower legs are left out so they keep their dark. The coat's moonlit rim glows after it (peak 1.8, was 3.0). The orb opens out and sinks into the coat as the wash begins. The transformation starts 0.5 s after arrival (was 0.3), so the wash is seen before the mirror (or any film) begins.
- I first tried a stronger wash (the whole horse went white at its peak) and halved it: calmer, and the outline still clearly lights.

Quote
- Gather: only a few stars per letter (5 per character, was up to 22), so they can never draw a dotted half-letter. They drift in from a loose cloud and go out as they arrive, while the whole word comes up under them: blurred (2.2 px) and with a soft warm glow, then sharp. Each word is always a whole word; it never shows in parts.
- Moon behind the words: in the sky shader the moon's maria now fade out (the texture is flattened toward its mean), the disc stays at ~92% and the halo at ~80%. It reads as a soft luminous disc behind thin cloud, never a grey or brown stain.
- Even dimming: the moon's softening is now worked out every frame, as the moon's closeness to the quote block (a smooth falloff, no on/off margin) times the quote's own fade-in. There is no separate easing that could lag behind the camera, so every view of the same scene agrees. `E2.show` and `E2.gather` render the 3D view once, so captures always show the current state.
- Dimming confined: `#qdim` is now a soft elliptical pool just 220 px wider and 150 px taller than the text, centre 0.56 (was +400/+380 px, 0.78). The horse and the lower meadow keep their full moonlight. The words carry a slightly stronger dark glow of their own (four soft text-shadows), and the attribution's own dark is lighter.
- Phones: 26 px margins (`calc(100vw - 52px)`, was 16 px). The longest quote sets at 20 px in four unbroken lines. The attribution breaks once, if it must, at the comma that best balances the two halves: "Lady Midnight (Zi Ye)," / "Tzŭ-yeh Songs, 2, trans. Waley". Nothing is orphaned.
- The grader's "real_touch_quote_390x844_shipped_page shows no quote": I re-ran `test/wisdom_input.py touch` on the shipped page (4 passed: tap Wisdom → film → quote showing, a tap on the field dismisses it). Its screenshot `out/wi_touch_quote.png` is taken 4 s (wall) after the quote starts, and under SwiftShader that is only ~0.4 s of game time (the page's clock is capped at 0.05 s per frame and a 390×844 frame takes ~0.5 s), before the first word has gathered (~1.4 s game). So the quote was there but still a few faint stars. Nothing in the touch path is wrong; a capture must wait on game time. See "Capturing the quote on the shipped page" in docs/v3/hooks-E2.md.

Choices
- Corner over centre on wide screens: the grader asked for the button off the horse's silhouette, and the horse always starts and grazes in the middle of the frame. The lower right is quiet grass in every lookout I checked, and leaves the sky's moon (upper left) unrivalled.
- The light stays in the DOM/canvas, and the wash is a uniform in the existing horse and hair shaders. No new pass, no new geometry.

Checks (round 4)
- `npm run build` OK. `node test/check_quotes.mjs` OK. `src/quotes.js` is unchanged.
- `test/wisdom_input.py a11y`: 8 passed (focus outline reads `solid 1px` transparent, the rose ring is `.orb::after`). `touch`: 4 passed.
- `test/wisdom_input.py size light reduced`: 18 passed, 0 failed (box 114×110 px at 960×540, 123×124 px at 390×844; the light starts 13 px from the button centre, arrives 0 px from the withers point at 1.35 s, transformation at 1.90 s).
- Speed (test/baseline.sh, SwiftShader): start 539, firwood 569, rim 457 ms per frame (baseline 595/718/513).
- Captures in dev mode: CSS transitions do not advance there (no animation-frame loop), so a screenshot right after a state change could still show the old look. That is very likely why the grader saw the faded WISDOM label after a press. The ember state (`gave` / `vision`) now applies at once, with no transition.

## Round 5

Fixes from the round 4 grader and tester, in that order.

Quote readability (the one failing check)
- After the gallop film the moon sat full-bright behind "of the". The moon behind a quote is now veiled as if by a thin cloud: in the sky shader (`uMoonQ`) its edge feathers over half its radius and it falls to about a third of its brightness at the heart and a tenth at the edge, its halo to 60%. It reads as a soft glow (the moon behind cloud), not a grey disc and not a stain. The same code runs in every view, after every film included, because it is worked out per frame from where the moon falls on screen.
- The closeness is measured from the words, not the whole text block, so a moon next to a short line is left brighter.
- The low 10th-percentile numbers after gallop came mostly from the thin, anti-aliased strokes of Cormorant 500 at 28.8 px, not from the moon. The verse is now a little larger on computers (`clamp(30px,3.25vw,44px)`, 31 px at 960 wide) and its fill a touch brighter. Pool behind the words a little darker (0.62 at its heart). The words also became a little more legible from across the room, which the brief asked for anyway ("larger, more elegant serif").
- Results: `quote_contrast.py` all ≥ 4.5 on every measure (lowest: phone moon p95 4.83, rim_islands p95 5.57; was 4.30 and 4.48). `quote_contrast_films.py` all 13 films pass, gallop lowest at 5.43 glyph p10 and 5.41 area p95 (was 1.60 and 4.40).

The gather
- Dark ghost letters: the word's dark shadow now follows its light (shadow alpha × opacity³), so a half-formed word is only ever faint light, never a dark smudge.
- The stars visibly land: up to 8 per character, sampled from the letter's own strokes, drift in from a cloud round their letter, flare softly as they land, and go out as the letter's fill comes up under them (fill 1.2 → 2.05 s after the word starts). In the 2x crops the first words are drawn in points of light before they become type.

The button
- Ring at the low point of the breath stays at 0.84 (was 0.66), and each star has its own soft glow, so the ring reads whole over the grass.
- Hover is now visible but calm: wider halo, the stars brighten, the label turns white and its letters open slightly.
- The moon disc glows: no crisp edge (there was a half-pixel gap between the disc and its glow that drew a grey outline), an inner bloom, lighter limb.
- While the light is out and during the film the button rests at about 40% (ring, label and a softly glowing moon), never a grey dot.

The light
- Path: a low arc heading for the horse, its top at about tree-line height in the start view (no climb up the right edge, no pass above the islands).
- The head is a larger, softer orb with a small moon-like disc (no bright point that could flare), and the trail lingers longer.
- Arrival: the wash over the coat is a little stronger on the body and twice as strong on the mane, and it lasts 1.8 s into the transformation (which still starts 0.5 s after arrival), with the coat's rim after it. So the wash dissolves into the film's first change instead of ending before it.

Grass on the shipped page
- Confirmed: the sparse grass in the real-input captures is the shipped page's speed governor (src/main.js, end of `boot`): if frames average over 23 ms it steps down quality, including grass to 70% then 45%. SwiftShader triggers it; a real GPU at 60 fps never does. Not E2 code; I left it as it is (it protects calm motion on weak machines) and documented it in hooks-E2.md for the tester.

Choices
- Veil the moon rather than move the text away from it: the text block is wide enough at 960 px that it cannot always avoid the moon, and moving words around with the camera would not be calm. A veiled moon is a real night sight.
- Larger verse rather than a heavier weight: Cormorant 600 for the verse would need new font files and looks heavier than the brief's "fine, elegant".

Checks (round 5)
- `npm run build` OK. `node test/check_quotes.mjs` OK; `src/quotes.js` unchanged.
- `test/wisdom_input.py a11y size light touch reduced`: 32 passed, 0 failed.
- `test/quote_contrast.py` and `test/quote_contrast_films.py`: all pass (numbers above).
- Shipped page loads with no page errors (the only console line is three.js's existing "UniformsUtils" notice).
- Speed (test/baseline.sh, SwiftShader): start 507, firwood 532, rim 428 ms per frame (baseline 595/718/513).
