# Test hooks for track E2 (Wisdom button and quote text)

Available only in dev mode (`test/app.html`, which sets `window.__DEV`). All of it runs on game time: the gather and the light advance only when frames run (`frame(dt)`, `run(sec)`, `go(sec)` from `test/app.js`). The hooks below set a moment directly, so a capture needs no frames, only `S.render()` if the 3D view should be fresh.

Wait about 2.5 s after load before using them (fonts and the stage), e.g. `new Promise(r=>setTimeout(r,2500)).then(async()=>{await go(.5); ...})`.

## window.E2

| Call | What it does |
|---|---|
| `E2.show(q, by)` | Shows a quote now, fully gathered (no particles). `q` is a quote id from `src/quotes.js` (formatted as the page does: curly quotes, “after …” for paraphrases), `'longest'`, `'shortest'`, or any raw text (then `by` is the attribution line). Returns `true`. |
| `E2.gather(t, q, by)` | Samples the gather at `t` seconds. With `q` given (same forms as `show`), starts that quote first; without `q`, reuses the quote on screen (or the longest one if none is showing). Returns the time the gather ends (attribution fully in ~1.8 s after it). Call again with other `t` for a frame sequence, e.g. `E2.gather(.8,'longest')`, then `E2.gather(1.6)`, `E2.gather(2.4)` … |
| `E2.breathe(p)` | Freezes the button's breathing at phase `p` (0 = dimmest, 0.5 = brightest glow, ring of stars most visible). It sets the breathing animations' own clock (`currentTime = p × 5.5 s`, paused), so the phase is exact (round 2's version could land on the wrong phase). `E2.breathe(null)` lets it breathe again. The slow turn of the ring (120 s) is not frozen. |
| `E2.light(t)` | Starts (once) and samples the light that travels from the button's moon to the horse, at `t` seconds. It flies for `D` = 1.25 s (0.6 s with reduced motion), then rests on the horse. Returns `{x, y, D}` (screen position of the head on the path). Does not start a transformation. For `t` > `D` the coat takes the glow (rim-light pulse, see `bloom`) and a warm edgeless glow (`#mote b`) spreads; call `S.render()` to see the coat. |
| `E2.bloom(f)` | The last phase of the light, `f` seconds after the transformation begins (0 to 1.9): the head sinks into the coat and fades (gone by 0.8 s), the warm glow and the coat's rim light rise and fade (rim peaks ~0.2 s after arrival, gone ~1.8 s after it). Returns the rim strength now (`H.u.uHover`, 0 to 1.6; 0.9 max in reduced motion). Call `S.render()` before a screenshot. |
| `E2.press()` | A real press of Wisdom (same as clicking the button or Space): the light flies, the horse bows, the transformation starts as the light arrives. Run frames afterwards (`run(…)`). |
| `E2.showing()` | `true` while a quote is on screen. |
| `E2.moon()` | How far the moon is veiled (0 to 1, the sky uniform `U.uMoonQ`): 1 when the moon sits behind or near the quote block. At 1 the moon's disc is at ~45% and its halo at ~40% of normal, in the sky shader itself (no DOM element, no dark ring; `#qmoon` is gone). Follows the moon each frame while a quote is on; `E2.show`/`E2.gather` set it at once (call `S.render()` before a screenshot). |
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

Button close up: `E2.breathe(.5)` then a screenshot; the button is `#wisdom` (bottom centre, about 92 × 84 px). Its accessible name is `Wisdom` from `aria-label` (the visible label is spaced capitals by CSS and `aria-hidden`). Keyboard: `Tab` reaches it (after the hidden “Call the horse” button), Enter or Space presses it; when focused it shows a thin rose rounded outline enclosing moon and label, and the label turns rose. Hover (mouse): the halo swells to 1.24× and the label brightens. Breathing: 5.5 s, halo scale 0.62 → 1.1 and opacity 0.28 → 1; the ring of twelve stars turns once in 120 s (round 3).

Quote layout: verse (quotes with ` / ` in `src/quotes.js`) is set as real lines (`#qt .ln`, one block per line, no slashes shown; the screen-reader text in `#sr` drops the slashes). Quotes of more than 22 words get `#quote.long` (a slightly smaller size on phones). The measure is at most 700 px.

Light sequence: `E2.hide(1);E2.light(.15)` → `E2.light(.45)` → `E2.light(.8)` → `E2.light(1.1)` → `E2.light(1.5);S.render()` → `E2.bloom(.3);S.render()` → `E2.bloom(.8);S.render()` → `E2.bloom(1.4);S.render()`.

Real press, timing: `E2.press()` then run frames one by one and watch `app.mote.ph`: `fly` from the press, `hold` at 1.25 s, `fade` (the transformation starts) 0.3 s after arrival, about 1.55 s after the press when the horse is standing; later if it first has to get up. The head of the light is `#mote i:first-of-type` (its style transform is `translate3d(x,y,0) scale(s)`), the 16 other `#mote i` are the trail of star dust, `#mote b` is the warm glow.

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
