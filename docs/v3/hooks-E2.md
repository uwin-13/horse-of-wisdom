# Test hooks for track E2 (Wisdom button and quote text)

Available only in dev mode (`test/app.html`, which sets `window.__DEV`). All of it runs on game time: the gather and the light advance only when frames run (`frame(dt)`, `run(sec)`, `go(sec)` from `test/app.js`). The hooks below set a moment directly, so a capture needs no frames, only `S.render()` if the 3D view should be fresh.

Wait about 2.5 s after load before using them (fonts and the stage), e.g. `new Promise(r=>setTimeout(r,2500)).then(async()=>{await go(.5); ...})`.

## window.E2

| Call | What it does |
|---|---|
| `E2.show(q, by)` | Shows a quote now, fully gathered (no particles), and renders the 3D view once (round 4), so the softened moon is in the next screenshot. `q` is a quote id from `src/quotes.js` (formatted as the page does: curly quotes, “after …” for paraphrases), `'longest'`, `'shortest'`, or any raw text (then `by` is the attribution line). Returns `true`. |
| `E2.gather(t, q, by)` | Samples the gather at `t` seconds and renders the 3D view once (round 4). With `q` given (same forms as `show`), starts that quote first; without `q`, reuses the quote on screen (or the longest one if none is showing). Returns the time the gather ends (attribution fully in ~1.8 s after it). Call again with other `t` for a frame sequence, e.g. `E2.gather(.8,'longest')`, then `E2.gather(1.3)`, `E2.gather(1.7)`, `E2.gather(2.2)`, `E2.gather(2.8)` … |
| `E2.breathe(p)` | Freezes the button's breathing at phase `p` (0 = dimmest, 0.5 = brightest). It sets the breathing animations' own clock (`currentTime = p × 5.5 s`, paused), so the phase is exact. `E2.breathe(null)` lets it breathe again. The slow turn of the ring (120 s) is not frozen. Round 4: at p = 0 the ring of stars is still at 66% and the halo at 50% (scale 0.8). |
| `E2.light(t)` | Starts (once) and samples the light that travels from the button's moon to the horse, at `t` seconds. It flies for `D` = 1.3 s (0.6 s with reduced motion), then rests on the horse. Returns `{x, y, D}` (screen position of the head on the path). Does not start a transformation. For `t` > `D` the light washes over the coat (`H.u.uWash`, see round 4) and the rim rises; call `S.render()` to see the coat. |
| `E2.bloom(f)` | The last phase of the light, `f` seconds after the transformation begins (which is now 0.5 s after arrival; 0 to 1.9): the head has sunk into the coat, the wash and the rim fade. Returns the rim strength now (`H.u.uHover`, 0 to 1.8; 1.0 max in reduced motion). Call `S.render()` before a screenshot. |
| `E2.press()` | A real press of Wisdom (same as clicking the button or Space): the light flies, the horse bows, the transformation starts as the light arrives. Run frames afterwards (`run(…)`). |
| `E2.showing()` | `true` while a quote is on screen. |
| `E2.moon()` | How far the moon is softened (0 to 1, the sky uniform `U.uMoonQ`). Round 4: worked out every frame as (closeness of the moon to the quote block, a smooth falloff) × (the quote's own fade-in, the opacity of `#qdim`), so it is the same in every view and never lags. At 1 the moon's maria fade out (a smooth luminous disc at ~92% brightness), halo ~80%. |
| `E2.gathering()` | `true` while the words are still gathering. |
| `E2.hide(now)` | Lets the quote go (1.6 s fade); `E2.hide(1)` removes it at once (for clean captures). |
| `E2.longest()`, `E2.shortest()`, `E2.all()` | `[text, attribution]` of the longest (29 words, Lady Midnight) and shortest quote, and all of them. |

`app.quote(film)` still picks a quote the normal way (themes, no repeats) and gathers it from t = 0; run frames to watch it. `app.mote` is the light (`.ph` is `'fly'`, `'hold'`, `'fade'` or `''`), `app.qg` the quote.

## Examples

Gather sequence of the longest quote at desktop size:

```
python3 test/cap.py test/app.html 960 540 \
 "new Promise(r=>setTimeout(r,2500)).then(async()=>{await go(.5);E2.gather(.8,'longest');S.render()})" out/g0.png \
 "E2.gather(1.6)" out/g1.png "E2.gather(2.6)" out/g2.png "E2.gather(4)" out/g3.png "E2.gather(9)" out/g4.png
```

Phone, longest and shortest finished: `python3 test/cap.py test/app.html 390 844 "new Promise(r=>setTimeout(r,2500)).then(async()=>{await go(.5);E2.show('longest');S.render()})" out/p1.png "E2.show('shortest')" out/p2.png`

Over a bright or busy background: place the camera first (`at(x,z,yaw)`, `go(.5)`), or turn the sky (`app.turnSky(); run(17)`), then `E2.show('longest')`.

Button close up: `E2.breathe(.5)` then a screenshot; the button is `#wisdom` (lower right corner on screens wider than 600 px, bottom centre on phones; see round 4). Its accessible name is `Wisdom` from `aria-label` (the visible label is spaced capitals by CSS and `aria-hidden`). Keyboard: `Tab` reaches it (after the hidden “Call the horse” button), Enter or Space presses it; when focused a thin rose ring appears round the ring of stars (round 4) and the label turns rose.

Quote layout: verse (quotes with ` / ` in `src/quotes.js`) is set as real lines (`#qt .ln`, one block per line, no slashes shown; the screen-reader text in `#sr` drops the slashes). Quotes of more than 22 words get `#quote.long` (a slightly smaller size on phones). The measure is at most 700 px.

Light sequence: `E2.hide(1);E2.light(.2)` → `E2.light(.5)` → `E2.light(.85)` → `E2.light(1.15)` → `E2.light(1.45);S.render()` → `E2.light(1.75);S.render()` → `E2.bloom(.3);S.render()` → `E2.bloom(1.4);S.render()`.

Real press, timing: `E2.press()` then run frames one by one and watch `app.mote.ph`: `fly` from the press, `hold` at 1.3 s, `fade` (the transformation starts) 0.5 s after arrival, about 1.8 s after the press when the horse is standing; later if it first has to get up. The head of the light is `#mote i:first-of-type` (its style transform is `translate3d(x,y,0) scale(s)`), the 16 other `#mote i` are the trail of star dust, `#mote b` is the warm glow.

Dismissal (the quote has no timer): after `app.quote()`, each of these hides it: a `pointerdown` anywhere except the sound button; a movement key (`KeyW`, arrows …) as a `keydown` on `window`; leading the horse (`app.lead()`); moving the mouse more than about 50 px while leading; pressing Wisdom. Grazing on its own does not (`run(8)` and `E2.showing()` stays `true`).

Reduced motion (`reduced_motion='reduce'` in Playwright): the button does not breathe or turn (static glow), the quote (words and dimming together) fades in as a whole over 1.2 s of game time (inline `opacity` set each frame, dimming 1 s; see round 3 below) with no particles, and the light does not fly: it fades in on the horse; the coat's rim pulse is gentler.

## Round 3 changes a tester needs to know

- Button markup: `#wisdom .orb` holds `.halo` (breathing glow), `.rot > svg.ring` (twelve stars on a circle, turning once in 120 s), `.mg` (the moon's own glow, breathing) and `.moon > svg` (the lit moon). Label `.lbl` is Cormorant Garamond 600, 15 px, on its own soft dark backing (`.lbl::before`). Button box about 114 × 106 px at 960×540.
- Breathing: 5.5 s; halo scale 0.62 → 1.1 and opacity 0.28 → 1; stars 0.3 → 1; moon glow 0.42 → 1. Animation names: `breathe`, `glow`, `twinkle` (and `turn` for the ring's rotation).
- Focus: `#wisdom:focus-visible` draws its ring as a 1 px rose `outline` (offset 0) that follows the button's 30 px border-radius, so it is a rounded rectangle enclosing moon and label with padding, plus a faint rose glow (`box-shadow`). The label turns rose (`#f4bdaf`).
- Press: `#wisdom` gets class `gave` while the light is out (its moon drops to 0.16 opacity at once, so there is no second disc); during the transformation (`body[data-s=vision]`) the whole button sits at 0.4 opacity (an ember), and fills again over ~3 s when the scene is back (`data-s=on`; 1.4 s with reduced motion, so no transition is still running when a reduced-motion check looks). It no longer disappears.
- The light's path is drawn on a full-screen canvas, `#mote canvas` (created on the first press). It is cleared when the light is done. Head `#mote i:first-of-type`, 16 dust grains `#mote i`, bloom `#mote b`, as before. On arrival the head widens and dims (no hard disc on the coat); the coat's rim (`H.u.uHover`) now peaks at 3.0 (1.4 reduced) about 0.35 s after arrival and is gone ~2.1 s after it. `E2.bloom(f)` returns it.
- The transformation's ground burn (`ember()` in `src/glsl.js`) is held to 30% brightness while its radius is under ~3 m and reaches full strength at ~28 m, so the grass under the horse never clips to white (mirror and the other dissolving films).
- Hint: on a computer (`hover:hover`, `pointer:fine`, width ≥ 700 px) `#hint` sits to the right of the button, level with its moon (`position:absolute; left:calc(50% + 70px); bottom:54px`, 16.5 px). On touch screens it stays above the button as before.
- Quote gather: each letter forms from its own star points (about 2 px apart, up to 22 per letter) that start in a loose cloud round that letter, drift in over 1.6 s brightening, then the word comes up under them (opacity 0 → 1 from 1.55 to 2.25 s after its start, blur 1.6 px → 0) while they fade (1.95 → 2.7 s). The attribution comes up from `end − 0.3` to `end + 1.5`.
- Attribution: kept whole on one line if it fits; otherwise it breaks only before “trans.” (each part is a `nowrap` span when 40 characters or shorter). It has its own soft dark backing (`#qa::before`). Cormorant Garamond italic 500 (self-hosted, new), 20.5–24.5 px desktop, 20 px phones.
- Phones (width ≤ 600 px): a verse line that would wrap makes `#qt` a little smaller (inline `font-size`, in 0.5 px steps, never below 20.5 px). The longest quote sets at 21.5 px in four unbroken lines at 390×844.
- Reduced motion, quote: the fade is now driven on game time, like the gather: `#quote` gets an inline `opacity` = smoothstep(0, 1.2 s) of the quote's clock each frame, and `#qdim` over 1 s. There is no CSS transition on `#quote` while it comes in any more (the fade-out on dismissal is still the CSS 1.6 s transition). So under SwiftShader (frame clock capped at 0.05 s per frame) the fade passes through ~24 in-between values per-frame and per-timer; the old check “#quote fades by a real opacity transition of 0.8–1.8 s” no longer applies and should be replaced by “opacity rises over ≥ 3 frames to 1, never drops”. `app.qg.t` is the quote's clock; `E2.gather(t)` samples it in reduced motion too (it sets the fade opacity).
- Fonts: `site/fonts/` now has Cormorant Garamond 500 italic (latin, latin-ext) and 600 normal (latin, only for the label); the 400 italic files are removed (nothing uses them).


## Round 4 changes a tester needs to know

- **Where the button is.** Wider than 600 px: `#wisdom` is `position:fixed` in the lower right corner (`right:22px; bottom:16px`, plus safe areas), off the horse. 600 px and narrower (phones): it stays centred at the bottom inside `#foot`, below the horse, a little larger (orb 92 px, moon 28 px, label 16.5 px; box about 120 × 118 px at 390×844). Its accessible name, Tab order and Enter/Space are unchanged.
- **Hint.** `#hint` is no longer beside the button: on wide screens it is its own centred line at the foot of the screen (`#foot`, 22 px from the bottom, 17 px). On phones it sits just above the button (10 px gap). In dev mode no hint is shown; `app.say('Click the horse, or use WASD')` shows it for a capture.
- **Breathing.** 5.5 s as before, narrower: halo opacity 0.5 → 1 and scale 0.8 → 1.08, ring of stars 0.66 → 1, moon glow 0.62 → 1. The ring is always visible.
- **Focus.** The visible focus is a thin rose ring round the ring of stars: `#wisdom .orb::after` (1 px `rgba(242,190,176,.9)` circle with a soft rose glow), opacity 0 → 1 on `:focus-visible`; the label turns rose. The button's own `outline` is `1px solid transparent` (kept so the focus shows in Windows forced-colours mode); a check that reads `outline-style`/`outline-width` still sees `solid 1px`. For a pixel check, look at the `.orb::after` computed opacity (1 when focused).
- **Press.** While the light is out (`#wisdom.gave`) and during the transformation (`body[data-s=vision]`) only the button's moon stays, dimmed to 0.3 inside a faint ring of stars (0.34); the halo, the moon glow, the dark pool (`#wisdom::before`) and the label go to 0. Nothing is left as a separate glow. All return when the scene is back (label and pool over ~2.6 s).
- **The light.** Flight 1.3 s on a cubic curve: from the corner it rises up the right of the screen and comes down onto the horse's back from above (on phones it swings out to the right first), so it never crosses a leg or the head. The head `#mote i:first-of-type` is a 128 px soft orb. The trail is drawn on `#mote canvas`: a faint wide glow just behind the head plus 90 fine motes shed along the curve (each drifts, twinkles and fades over 0.9–1.6 s). The other 16 `#mote i` are no longer used (always opacity 0).
- **Arrival.** A wash of light spreads over the coat from the withers in about 1 s, brightest along the outline (fresnel) and over the mane: new uniform `H.u.uWash` (`x` = radius in the horse's rest-pose units, 0.1 → 2.8; `y` = strength, up at arrival, gone ~1.7 s after it; lower legs are left out). The coat's rim (`H.u.uHover`) glows after it (peak 1.8 at ~0.55 s after arrival). The transformation begins **0.5 s** after arrival (was 0.3), about 1.8 s after the press when the horse is standing. `app.mote.ph`: `fly` → `hold` (at 1.3 s) → `fade` (transformation starts).
- **Quote gather.** Each letter now has only a few stars (5 per character); they drift in from a loose cloud and go out as they arrive (fading 1.15 → 1.95 s after they start), while the whole word fades in under them (opacity 1.05 → 1.95 s after the word's start, blur 2.2 px → 0, with a soft warm glow in its `text-shadow` that fades by ~2.6 s). There is never a dotted or partial letter. The gather ends about 0.3 s earlier than before (`E2.gather` returns the new end).
- **Dimming.** `#qdim` is a soft elliptical pool only 220 px wider and 150 px taller than the text block, centre 0.56 (was 400/380 px, 0.78), so the horse and the meadow below keep their full light. The words carry a stronger dark glow of their own. Phones: `#quote` is `calc(100vw - 52px)` wide (26 px margins); `#qdim` +70 / +120 px.
- **Moon behind a quote.** See `E2.moon()` above: no grey disc; the moon stays a soft, luminous disc without its maria.
- **Attribution.** If it does not fit on one line it breaks once, at the comma that best balances the two halves (the longest: “Lady Midnight (Zi Ye),” / “Tzŭ-yeh Songs, 2, trans. Waley”). Each half is `nowrap` when 40 characters or shorter.
- **Reduced motion.** Static glow (halo 0.85, ring 0.88, no animations at all on the button). The light fades in on the horse (no flight) and the wash is gentler (45%). Quote fade unchanged (1.2 s on game time).

### Capturing the quote on the shipped page (site/index.html)

The quote runs on game time, and under SwiftShader the shipped page's clock advances at most 0.05 s per frame (~0.5–0.7 s of wall time per frame). The first word is whole about 1.4 s of game time after the quote starts and the attribution about 1.8 s after the last word (the longest quote is complete at ~7.5 s game, i.e. a minute or more of wall time). A fixed `sleep(4)` therefore catches only the first faint stars. Wait on the game instead, e.g. with the director noted by the init script (`window.__A`): `until(lambda: g.evaluate('__A.qg.on && __A.qg.done'))`, or until `__A.qg.t > 3` for a first line. `__A.qg.end` is the time the last word ends gathering.

### Dev-mode captures and CSS transitions

The dev page has no animation-frame loop, so CSS transitions there do not advance between `evaluate` calls. Wait on game state, not on transitions. Round 4: the button's ember state (`#wisdom.gave`, `body[data-s=vision]`) now applies with no transition, so it is right in the first screenshot. For other transitions (the button fading back in after a film, the 1.6 s quote fade-out), either run a few `requestAnimationFrame`s before the screenshot or use `E2.hide(1)`.

## Round 5 changes a tester needs to know

No hook was added or removed. Changed values and behaviour:

- **`E2.bloom(f)`** now runs from 0 to about **2.4** (was 1.9). The wash over the coat lasts on into the first ~1.8 s of the transformation, and the coat's rim (`H.u.uHover`, peak 1.8) is gone about 2.3 s after the film starts. `app.mote` stops (`ph` back to `''`) 2.5 s after the film starts (was 2.2).
- **Wash timing** (`H.u.uWash`, `x` = radius, `y` = strength): strength up at arrival, full until 1.0 s after arrival, gone 2.3 s after arrival (was 0.75 / 1.7). The transformation still starts 0.5 s after arrival, so the wash and the film's first change overlap by more than a second. The wash is a little stronger on the coat and about twice as strong on the mane.
- **The light's path** (`Mote.pos`): a low arc that heads for the horse from the start. On wide screens its highest point is about 0.1 × the screen height (+8% of the horizontal distance) above the straight line from the button to the withers, so roughly at tree-line height in the start view; it settles onto the withers from slightly above. On phones it bows out a little to the right. `E2.light(t)` returns the head's screen position as before.
- **The head of the light** `#mote i:first-of-type` is 168 px (was 128) with a soft moon-like disc in a wide glow, no bright point. The trail glow is 0.85 s long (was 0.55) and the 90 motes linger 1.3–2.4 s (was 0.9–1.6).
- **Button while the light is out / during a film** (`#wisdom.gave`, `body[data-s=vision]`): it rests at about 40%, not a grey dot. Label 0.42, dark pool 0.55, halo 0.22, moon glow 0.45, ring 0.45, moon 0.5 (all applied at once, no transition, also in reduced motion).
- **Breathing**: the ring of stars never goes below 0.84 (was 0.66); the stars carry a soft glow of their own (`filter: drop-shadow` on `.ring`).
- **Hover** (`hover:hover` only): halo scale 1.36 (was 1.2), moon glow 1.4, the stars brighten (stronger drop-shadow), the label goes white with a pale glow and its letter-spacing opens from .24em to .28em; `cursor:pointer`.
- **Moon disc** of the button: no hard edge any more (disc fills its 24 px box, soft `box-shadow` glow, inner bloom gradient `#wmG`, lighter rim colour).
- **Quote text** at desktop sizes is now `clamp(30px, 3.25vw, 44px)` (was 28/3vw/42), fill `#f8f6f0` (was `#f3f1ea`). Phone sizes unchanged (25 px, 22.5 px for `.long`).
- **Gather**: up to 8 stars per character (was 5). Each star drifts in over 1.35 s, flares a little as it lands on its stroke (1.05–1.9 s after its start), and goes out 1.6–2.35 s after its start. The word's fill comes up 1.2 → 2.05 s after the word's start (was 1.05 → 1.95), blur 2 px → 0. The word's dark `text-shadow` is scaled by opacity³, so it never shows before the light of the letter (no dark ghost glyphs). `E2.gather` returns the same end time as before (`last word start + 2.05`); the stars are all gone and `E2.gathering()` turns false at `end + 2.4` (was `end + 2`).
- **Dimming pool** `#qdim`: a little darker (centre 0.62, 0.57 at 40%, 0.4 at 64%, 0.15 at 84%; was 0.56/0.5/0.34/0.13), same size.
- **Moon behind a quote** (`U.uMoonQ`, `E2.moon()`): (1) the closeness is now measured from the words themselves (each `#qt .w` and `#qa span` box), not the whole block: `E2.moon()` = 1 when the moon is within ~0.45 × max(34 px, 2.2 × moon radius) of a word, 0 beyond 1.4 ×. A moon beside a short line keeps more of its light. (2) At 1 the moon is veiled as if by thin cloud: a soft-edged glow (edge feathered over half its radius), about 32% brightness at its heart and 10% at its edge, its halo at 60%. Readability was checked with `test/quote_contrast.py` (all ≥ 5.6 desktop p95, phone 4.83) and `test/quote_contrast_films.py` (all 13 films ≥ 5.4 glyph p10 and ≥ 5.4 area p95; gallop is the lowest).
- **Sparse grass on the shipped page.** This is the shipped page's speed governor, not a test mode: in `src/main.js` (the frame loop at the end of `boot`), when frames average more than 23 ms over 70 frames (frames over 400 ms are not counted), it steps the quality down one level at a time: render scale, water, then grass to 70% and then 45%, hair, mirror. Under SwiftShader at small or medium viewports the frames fall under 400 ms and count, so the grass is thinned within a minute or two. A real browser on a GPU at 60 fps never steps down. The dev page has no frame loop, so its grass is always full. To compare like with like on the shipped page, capture in the first ~50 frames, or note the level.
