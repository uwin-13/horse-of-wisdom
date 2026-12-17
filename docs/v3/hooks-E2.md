# Test hooks for track E2 (Wisdom button and quote text)

Available only in dev mode (`test/app.html`, which sets `window.__DEV`). All of it runs on game time: the gather and the light advance only when frames run (`frame(dt)`, `run(sec)`, `go(sec)` from `test/app.js`). The hooks below set a moment directly, so a capture needs no frames, only `S.render()` if the 3D view should be fresh.

Wait about 2.5 s after load before using them (fonts and the stage), e.g. `new Promise(r=>setTimeout(r,2500)).then(async()=>{await go(.5); ...})`.

## window.E2

| Call | What it does |
|---|---|
| `E2.show(q, by)` | Shows a quote now, fully gathered (no particles). `q` is a quote id from `src/quotes.js` (formatted as the page does: curly quotes, “after …” for paraphrases), `'longest'`, `'shortest'`, or any raw text (then `by` is the attribution line). Returns `true`. |
| `E2.gather(t, q, by)` | Samples the gather at `t` seconds. With `q` given (same forms as `show`), starts that quote first; without `q`, reuses the quote on screen (or the longest one if none is showing). Returns the time the gather ends (attribution fully in ~1.8 s after it). Call again with other `t` for a frame sequence, e.g. `E2.gather(.8,'longest')`, then `E2.gather(1.6)`, `E2.gather(2.4)` … |
| `E2.breathe(p)` | Freezes the button's breathing at phase `p` (0 = dimmest, 0.5 = brightest glow, ring of stars most visible). `E2.breathe(null)` lets it breathe again. |
| `E2.light(t)` | Starts (once) and samples the light that travels from the button's moon to the horse, at `t` seconds. It flies for `D` = 1.25 s (0.6 s with reduced motion), then rests on the horse. Returns `{x, y, D}` (screen position of the head on the path). Does not start a transformation. For `t` > `D` the coat takes the glow (rim-light pulse, see `bloom`) and a warm edgeless glow (`#mote b`) spreads; call `S.render()` to see the coat. |
| `E2.bloom(f)` | The last phase of the light, `f` seconds after the transformation begins (0 to 1.9): the head sinks into the coat and fades (gone by 0.8 s), the warm glow and the coat's rim light rise and fade (rim peaks ~0.2 s after arrival, gone ~1.8 s after it). Returns the rim strength now (`H.u.uHover`, 0 to 1.6; 0.9 max in reduced motion). Call `S.render()` before a screenshot. |
| `E2.press()` | A real press of Wisdom (same as clicking the button or Space): the light flies, the horse bows, the transformation starts as the light arrives. Run frames afterwards (`run(…)`). |
| `E2.showing()` | `true` while a quote is on screen. |
| `E2.moon()` | Opacity (0 to 1) of the extra local dimming over the moon (`#qmoon`): 1 when the moon sits behind or near the quote block. Follows the moon each frame while a quote is on; `E2.show`/`E2.gather` set it at once. |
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

Button close up: `E2.breathe(.5)` then a screenshot; the button is `#wisdom` (bottom centre, about 92 × 84 px). Its accessible name is `Wisdom` from `aria-label` (the visible label is spaced capitals by CSS and `aria-hidden`). Keyboard: `Tab` reaches it (after the hidden “Call the horse” button), Enter or Space presses it; when focused it shows a thin rose oval outline hugging moon and label, and the label turns rose. Hover (mouse): the halo swells to 1.24× and the label brightens. Breathing: 5.5 s, halo scale 0.76 → 1.04 and opacity 0.58 → 1; the ring of nine stars turns once in 160 s.

Quote layout: verse (quotes with ` / ` in `src/quotes.js`) is set as real lines (`#qt .ln`, one block per line, no slashes shown; the screen-reader text in `#sr` drops the slashes). Quotes of more than 22 words get `#quote.long` (a slightly smaller size on phones). The measure is at most 700 px.

Light sequence: `E2.hide(1);E2.light(.15)` → `E2.light(.45)` → `E2.light(.8)` → `E2.light(1.1)` → `E2.light(1.5);S.render()` → `E2.bloom(.3);S.render()` → `E2.bloom(.8);S.render()` → `E2.bloom(1.4);S.render()`.

Real press, timing: `E2.press()` then run frames one by one and watch `app.mote.ph`: `fly` from the press, `hold` at 1.25 s, `fade` (the transformation starts) 0.3 s after arrival, about 1.55 s after the press when the horse is standing; later if it first has to get up. The head of the light is `#mote i:first-of-type` (its style transform is `translate3d(x,y,0) scale(s)`), the 16 other `#mote i` are the trail of star dust, `#mote b` is the warm glow.

Dismissal (the quote has no timer): after `app.quote()`, each of these hides it: a `pointerdown` anywhere except the sound button; a movement key (`KeyW`, arrows …) as a `keydown` on `window`; leading the horse (`app.lead()`); moving the mouse more than about 50 px while leading; pressing Wisdom. Grazing on its own does not (`run(8)` and `E2.showing()` stays `true`).

Reduced motion (`reduced_motion='reduce'` in Playwright): the button does not breathe or turn (static glow), the quote (words and dimming together) fades in as a whole over 1.2 s (`#quote.calm.on{transition:opacity 1.2s ease}`, dimming 1 s) with no particles, and the light does not fly: it fades in on the horse; the coat's rim pulse is gentler.
