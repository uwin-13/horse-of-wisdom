# Test hooks for track BC (controls on a computer, the horse lies down)

Everything here exists only in dev mode (`window.__DEV=1`, as `test/cap.py` and `test/app.html` set it). In dev mode the page has no animation loop of its own: time moves only with `run(sec)` / `go(sec)` (from `test/app.js`). `at(x,z,yaw,hy)` puts the horse somewhere and now also stands it up at once.

## `window.BC`

| Call | What it does |
|---|---|
| `BC.state()` | `{state, t, quiet, after, lie, droop, clip, ph, layers, gait, mode, sp, x, z, yaw}`. `state` is `up`, `down` (lying down, `t` seconds in), `lying`, or `rise` (getting up). `quiet` = seconds without player input; `after` = when it lies down (30). `lie` 0..1 = how far down (drives grass, camera, hair). `droop` 0..1 = how far the head has sunk while lying. |
| `BC.lie()` / `BC.lie(1)` | Lie down now, with the 5.4 s motion / instantly already lying. |
| `BC.getUp()` | Get up (same as a movement key would). Returns a promise that resolves when standing. |
| `BC.wake()` | Start getting up, no promise. |
| `BC.stand()` | Snap to standing at once (teleports, tests). |
| `BC.idle(sec)` | Set the idle timer (seconds without input). `BC.idle(29)` then `run(1.5)` lies it down. |
| `BC.after(sec)` | Change the 30 s threshold (returns it). `BC.after()` reads it. |
| `BC.scrub('down', t)` | Pose of the lying-down at time `t` (0..`BC.times.down` = 5.4 s). Holds that pose until the next scrub or `BC.stand()`. |
| `BC.scrub('up', t)` | Pose of the getting-up at time `t` (0..`BC.times.rise` ≈ 1.8 s), from lying. |
| `BC.cam(view, dist=6, height=1.0)` | Fixed camera on the horse: `'side'` (its right), `'left'`, `'front'`, `'back'`. `BC.cam()` returns to the normal camera. Call after `at(...)`/scrub; it is fixed in place where the horse is then. |
| `BC.ground()` | `{lowest, under}`: lowest point of the skinned body above the real ground in metres (negative = through it) and how many vertices are more than 1 cm under. A standing horse on gentle slopes already reads about -0.01 to -0.1 (hooves are not fitted to slopes); lying on flat ground reads about -0.03 (the belly pressing the turf). |
| `BC.input()` | Who leads now: `'keys'` or `'mouse'`. |
| `BC.keys()` | Key state: held keys, `kh` (heading the keys ask for), `kt` (seconds W/S held), `kgo` (tap walk left), `vt` (asked speed). |
| `BC.times` | `{down: 5.4, rise: ~1.79}` seconds. |

`H.skinLow()` is also there (lowest skinned point in the horse's own model space, used when the motion is baked).

## Frame sequences of lying down / getting up (side and front)

```
python3 test/cap.py test/app.html 960 540 \
 "new Promise(r=>setTimeout(r,3000)).then(()=>{clean();at(-30,3,0,Math.PI*.5);window.fr=async(w,t,v)=>{BC.scrub(w,t);BC.cam(v,4.6,.8);await run(.25);BC.scrub(w,t);await go(.04)};return 1})" - \
 "fr('down',0,'side')" out/d00.png "fr('down',.45,'side')" out/d01.png ...  "fr('up',0,'front')" out/u00.png ...
```
`(-30,3)` is the flattest open spot near the start (grass, no trees in shot). Add `S.grass.parts.forEach(p=>p.mesh.visible=false)` to see legs without grass. The `run(.25)` settles mane and tail; the scrub is repeated so the pose is exact.

## States to try with real input
- Lie down by the timer: open the page, do nothing for 30 s (graze may move it a little early on, but it stands still in the last ~12 s).
- Wake it: any of W A S D / arrows, a click on the horse, moving the light away while leading, a tap on the field (touch), or Wisdom. Gets up in about 1.8 s (if caught early in lying down, it stands back up the way it went).
- Does not wake: dragging to look around, the wheel/pinch, mouse moves in free mode, Esc.
- Keys: W away from the camera, S toward it, A/D turn the heading. A tap walks ~1 s; holding W/S walks, then trots after 1.2 s; Shift+W gallops. Arrows the same. Pressing any of them starts leading (first hint changes to the keys).
- Handover: after the keys, the mouse takes over only with a click on the field or a sweep of about 60 px within half a second while no key is held. Dragging never takes over.

## Scripts
- `python3 test/keys.py [W H]` — real keyboard and mouse on the dev page: WASD, ramp, handover, drag-look, 30 s timer, wake by key and by Wisdom. Prints PASS/FAIL lines.
- `test/reset.js`: `resetTest(names, spots, 1)` starts each transformation with the horse lying down.
