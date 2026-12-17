# Test hooks for track BC (controls on a computer, the horse lies down)

Everything here exists only in dev mode (`window.__DEV=1`, as `test/cap.py` and `test/app.html` set it). In dev mode the page has no animation loop of its own: time moves only with `run(sec)` / `go(sec)` (from `test/app.js`). `at(x,z,yaw,hy)` puts the horse somewhere and now also stands it up at once.

## `window.BC`

| Call | What it does |
|---|---|
| `BC.state()` | `{state, t, quiet, after, lie, droop, clip, ph, layers, gait, mode, sp, x, z, yaw}`. `state` is `up`, `down` (lying down, `t` seconds in), `lying`, or `rise` (getting up). `quiet` = seconds without player input; `after` = when it lies down (30). `lie` 0..1 = how far down (drives grass, camera, hair). `droop` 0..1 = how far the head has sunk while lying. |
| `BC.lie()` / `BC.lie(1)` | Lie down now, with the 5.8 s motion / instantly already lying. |
| `BC.getUp()` | Get up (same as a movement key would). Returns a promise that resolves when standing. |
| `BC.wake()` | Start getting up, no promise. |
| `BC.stand()` | Snap to standing at once (teleports, tests). |
| `BC.idle(sec)` | Set the idle timer (seconds without input). `BC.idle(29)` then `run(1.5)` lies it down. |
| `BC.after(sec)` | Change the 30 s threshold (returns it). `BC.after()` reads it. |
| `BC.scrub('down', t)` | Pose of the lying-down at time `t` (0..`BC.times.down` = 5.8 s). The first call for a given `t` plays the 0.6 s before `t` and stops at `t` (so mane and tail arrive moving with the body, not flung); a second call with the same `t` snaps exactly to it. Holds that pose until the next scrub, `BC.lie`, `BC.wake` or `BC.stand()`. |
| `BC.scrub('up', t)` | Same for the getting-up at time `t` (0..`BC.times.rise` = 2.6 s since round 7), from lying. |
| `BC.cam(view, dist=6, height=1.0, aim=0.6)` | Fixed camera on the horse: `'side'` (its right), `'left'`, `'front'`, `'back'`, or a number = degrees round from its nose (0 front, 90 its left, 180 behind, -90 its right, -45 front-right three-quarter...). Aims at `aim` m above the ground at the horse, always the same (it no longer jumps when the horse is half down). `BC.cam()` returns to the normal camera. Call after `at(...)`/scrub; it is fixed in place where the horse is then. |
| `BC.ground()` | `{lowest, under}`: lowest point of the skinned body above the real ground in metres (negative = through it) and how many vertices are more than 1 cm under. A standing horse on gentle slopes already reads about -0.01 to -0.1 (hooves are not fitted to slopes); lying on flat ground reads about -0.02 to -0.03 with under 10 vertices (the belly pressing the turf); the held lying pose, the end of the lying-down and the start of the getting-up are now the same pose. |
| `BC.input()` | Who leads now: `'keys'` or `'mouse'`. |
| `BC.keys()` | Key state: held keys, `kh` (heading the keys ask for), `kt` (seconds W/S held), `kgo` (tap walk left), `vt` (asked speed). |
| `BC.times` | `{down: 4.93, rise: 2.6}` seconds (round 9: down was 5.8). |

`H._bc.sample(clip, phase)` returns a clip pose; `H.skinLow()` is also there (lowest skinned point in the horse's own model space, used when the motion is baked).

## Frame sequences of lying down / getting up (side and front)

```
python3 test/cap.py test/app.html 960 540 \
 "new Promise(r=>setTimeout(r,3000)).then(()=>{clean();at(-30,3,0,Math.PI*.5);window.fr=async(w,t,v)=>{BC.scrub(w,t);BC.cam(v,4.6,.7);await run(.7);BC.scrub(w,t);await go(.04);return JSON.stringify(BC.ground())};return 1})" - \
 "fr('down',0,'side')" out/d00.png "fr('down',.45,'side')" out/d01.png ...  "fr('up',0,'front')" out/u00.png ...
```
`(-30,3)` is the flattest open spot near the start (grass, no trees in shot). Add `S.grass.parts.forEach(p=>p.mesh.visible=false)` to see legs without grass. Use `run(.7)` (not .25) between the two scrubs: the first scrub plays the 0.6 s leading up to `t`. Useful times (round 4): lying down 0.6 neck going down, 1.1 nose at the grass, 1.6 pawing (near fore lifted), 2.0-2.4 each foreleg steps in under its shoulder (the graze stance is wide), 2.9 both knees bending together, head low, 3.5 kneeling on both knees (head still low and forward), 4.1 hind legs under the belly, 4.8 quarters half way down, leaning onto the left hip, 5.4 down, 5.8 settled with the head up. Getting up 0.5 head and neck swung forward and down, 0.6 right foreleg planted ahead of the chest (hoof flat, cannon upright), 0.82 left foreleg planted, 1.12-1.28 sitting on straight forelegs (head up; shorter than round 4), 1.22-1.56 hind hooves planted under the belly with the hocks bent (round 5), 1.62 quarters heave up (body pitched less steeply than round 4) with the neck swung forward and down, 2.4 standing. Round 6: kneeling knees under the front of the chest, head turned a little aside 3.1-4.9 s (front view shows knees and chest). Getting up round 6: forelegs planted 0.6 s (right) / 0.82 s (left) with the hoof about 0.1 m ahead of the shoulder, sitting on near-vertical forelegs 1.12-1.36 s, hind hooves planted under the belly by 1.45-1.52 s, quarters heave 1.72 s with the neck lunging forward and down (1.78 s), standing 2.4 s. Round 5 lying down: the kneel (3.5) now drops the body 0.17 m and the quarters come down evenly 3.5 -> 4.15 -> 4.8 -> 5.4, leaning onto the left hip from 4.15.

Resting life (with the real clock): `BC.lie(1)` then `run()` in steps: the first look round starts 4-7 s after it is down (then every 7-14 s, 4.5-6 s long, head up and turned well to one side); an ear flick every 1.4-4.6 s (0.6 s, ear turns well back); breathing every 5 s (the barrel swells: `ribcage_middle` bone scale 1 +/- 2%, plus a small roll of the ribcage); the head droops over 20 s (`BC.state().droop` goes 0 -> 1 linearly in 20 s, the pose eases in, so by 13-21 s the nose is down by the grass; muzzle kept 4.5 cm above the ground). A look round lifts the head while it lasts. Round 6: the ears also drift slowly round on their own while it lies (frames a few seconds apart show them differently), and a flick lasts 0.9 s.

Hair while getting up: `H.calm` (0..1, set by rest.js: 1 while getting up, fading 2.3-3.2 s; 0.7 late in lying down; 0.5 lying) carries the mane and forelock along with the neck so a head swing does not leave them standing up.

## States to try with real input
- Lie down by the timer: open the page, do nothing for 30 s (graze may move it a little early on, but it stands still in the last ~12 s).
- Wake it: any of W A S D / arrows, a click on the horse, moving the light away while leading, a tap on the field (touch), or Wisdom. Gets up in 2.6 s (round 7; was 2.4) (if caught in the first 2.1 s it just lifts its head; if caught kneeling, before 4.2 s, it stands back up the way it went). If the timer ends while it grazes, the lying down starts at 1.1 s (nose already at the grass).
- Does not wake: dragging to look around, the wheel/pinch, mouse moves in free mode, Esc.
- Keys hint (once, after the first key starts leading): "W walks on, A and D turn, Shift gallops". Round 7: fades in over 0.4 s (class `quick` on `#hint`), stays 4.2 s, then fades out over 1.4 s (was 2.8 s with a 1.4 s fade in, unreadable). The horse steps off within about 0.2 s of the first W (0.16 m/s after 0.1 s, 0.4 m/s after 0.3 s). `test/app.html` now loads the same Google fonts as `site/index.html`.
- Keys: W away from the camera, S toward it, A/D turn the heading (A/D alone: it walks round in a small circle, about 1 m/s). A tap walks ~1 s; holding W/S walks, then trots after 1.2 s; Shift+W gallops. Arrows the same. Pressing any of them starts leading (first hint changes to the keys). While the keys lead and it moves, the camera keeps closer (about 6.3 m at a trot instead of 8.5) and more nearly straight behind.
- Hint (round 6): on a computer it sits above Wisdom on a very soft dark oval (radial gradient). To see it on the dev page (no real clock for CSS transitions): `app.say('Click the horse, or use WASD'); const p=$('#hint'); p.style.transition='none'; p.style.opacity=1`.
- Trot from behind (round 6): croup bounce deeper and tail lifting with it at trot speed; while the keys lead the camera falls back to about 7.5 m at a trot (5.9 m walking): `L.dist`.
- A/D (round 6): turning on the spot is 0.55 rad/s; while A/D is held the camera follows with a 0.25 rad dead zone (`L.yaw` vs `H.yaw` lag about 0.7 rad in a steady circle), so the horse turns in three-quarter view.
- Rim (round 6): led along the rim it no longer wedges between a stone/tree and the edge: obstacles by the rim are passed on the inside, facing out it turns on the spot, and if led but not moving 0.3 m in 1 s it turns in toward the meadow for ~3 s (`L.stq` = {x,z,t,u}, `u` > 0 while it turns in; `L.rimT` > 0 while turning on the spot at the edge).
- Hint (round 5): on a computer too the hint now sits just above the Wisdom button (as on phones), at 18 px instead of 20, no halo, soft text shadow only. Same CSS in `test/app.html`.
- Camera while the keys lead (round 5): it swings round after a turn about twice as fast and stands almost straight behind (side offset 0.06 of the distance instead of 0.12), so A/D circles keep the horse near the middle.
- Grass: lying, an oval about 4.3 m x 2.8 m (shifted 0.12 m to the horse's RIGHT, where the hind legs fold) round the body and tail is laid flat outward (blades at 20% height) and slightly lighter (`uHorse.w` = 1 + lie); flowers in the same oval are pressed aside too; the grass on the line from the camera to the horse, 2.5-5 m from it, is half height while it lies.
- Lying pose (round 6): rolled 0.31 rad (about 18 degrees) onto the LEFT hip, chest following; right foreleg tucked under the chest, LEFT foreleg half out ahead of the chest (asymmetric from the front); under (left) hind hock tucked beneath the body (no pale leg from behind-left); top (right) hind hoof points down onto the grass (hoof wall, not the sole); tail in a curve on the grass; lower-leg relief fades while lying (no stripes; `H.u.uLie.value` = how far down).
- Lying pose (round 5, superseded in part): rolled onto the LEFT hip (roll 0.22); the right hind lies on top beside the body with the stifle forward, the hock folded on the ground beside the quarters and the hoof back near the stifle (not thrown forward under the belly any more); the left hind folded underneath, hoof under the belly near the stifle, hidden. Right foreleg folded with the knee further forward and out, left foreleg tucked under. Best seen from `BC.cam('side')` (its right).
- Head droop while lying is from the neck root and is clamped at runtime so the muzzle stays at least 7 cm above the ground.
- Tail while lying/rising: lies behind in a soft curve on the ground, only slightly curled to its right.
- Handover: after the keys, the mouse takes over only with a click on the field or a sweep of about 60 px within half a second while no key is held. Dragging never takes over.

## Scripts
- `python3 test/keys.py [W H]` — real keyboard and mouse on the dev page: WASD, ramp, handover, drag-look, 30 s timer, wake by key and by Wisdom. Prints PASS/FAIL lines.
- `test/reset.js`: `resetTest(names, spots, 1)` starts each transformation with the horse lying down.

## Round 7 (what changed for testing)
- Lying down, `BC.scrub('down', t)` useful times: 1.1 nose at the grass; 1.42 and 1.76 the RIGHT (near, `BC.cam('side')`) foreleg lifted high to paw, 1.6 / 1.95 scraping back; 2.0-2.6 the quarters step round (turn on the forehand, `fh` in the trunk channel), hind feet stepping out and back in under the belly by 3.15; 3.1 weight back; 3.4 knees bending; 3.8-3.95 kneeling (head swung low to its left, so `BC.cam('front')` shows the knees and chest); 4.4 hocks bent over the planted hind hooves, quarters coming down; 4.9 half down, leaning onto the left hip (roll 0.25); 5.4 down; 5.5-5.8 small settle (chest dips ~2 cm, roll overshoots then eases back).
- Lying pose: roll 0.36 rad onto the left hip, front slightly up (pitch -0.05) so the quarters sit lower; upper (right) hind: hock on the grass under the hip joint, cannon lying forward along the grass beside the belly, hoof turned in under the flank; under (left) hind folded beneath the quarters with its hock under the tail root (no bulge lifting the left flank). Best checks: `BC.cam('side',3.5,.6,.35)`, `BC.cam('back',3.5,.9,.35)`, `BC.cam(-135,3.5,.8,.35)`.
- Head droop: now lowers forward from the neck root with the head hanging ahead of the knees (muzzle about 0.3 m ahead of the knee, held 8 cm above the ground; was curling down to the knee). `BC.lie(1)`, `run(18)` shows it (look rounds lift it at about 4-10 s and again later; `L.rest.gw` > 0 while one runs).
- Getting up, `BC.scrub('up', t)`: 0.4 head and neck forward and down; 0.55 right foreleg put out and planted; 0.85 it has straightened under the propped front; 0.6-1.0 the left foreleg is planted only then; 1.05-1.5 the chest rises over both (0.45 s); 1.4-1.7 sitting on straight forelegs with the hind legs folded under it, hocks on the grass (visible from the side); 1.9 hocks up; 2.05 quarters heave, neck forward and down; 2.6 standing.
- Mane on a quick head lift while standing (e.g. first W from grazing): `L.rest.hcalm` (0..0.9) rises when the muzzle moves faster than 0.7 m/s relative to the body and decays over ~0.7 s; it feeds `H.calm`, so the mane is carried with the neck instead of standing up. Press W while it grazes and check `H.calm` > 0.5 for the first ~0.3 s.
- `test/keys.py`: the "up within 3 s" check now waits 2.9 s after the key (rise is 2.6 s).

## Round 8 (what changed for testing)
- **Grass in captures:** do not thin the grass (`S.grass.thin`) for frames that judge the scenery. With full grass, the start view of `test/app.html` matches `docs/v3/baseline/start.jpg` and the shipped page shows the same grass. Nothing in BC changes the grass round a standing horse.
- `H.glie` (0..1) controls only the grass and flowers. While lying down it is `max(H.lie, 0.85 * ease(0.6..3.3 s))`, so the bed is trampled while the horse paws and steps round, and the kneel at 3.4-4.4 s shows above the grass. Otherwise it equals `H.lie`. `U.uHorse.value.w` = 1 + `H.glie`.
- Pressed grass: blades keep 32-62% of their height and lie over outward in swirls, with a feathered, noisy oval edge. The grass lowered between the camera and the lying horse now runs from the camera to just short of the horse, with a soft edge (no straight strip).
- Lie-down: the quarters step round 0.20 rad (round 7: 0.10) at 2.0-2.8 s. The neck stays long and low until 5.45 s and comes up to rest only in the last 0.35 s.
- Resting droop: `BC.lie(1)`, then `L.rest.droop = 1` (or `run(20)`) and `L.rest.glance = 99` (no look round). The muzzle is held at least 20 cm above the ground and the ears fall slack to the sides.
- Getting up: the head is turned about 0.3 rad aside during the lunge at 0.4-0.75 s (front view). There is no head dip after standing: the neck rises in one stretch from 2.0 to 2.3 s and is level at 2.6 s.
- Recipe for the closeups: `clean();at(-30,3,0,Math.PI*.5);BC.lie(1);await run(3);BC.cam(-45,3,1,.35)` (3 m front-right three-quarter); `BC.cam(-135,3,1,.35)` (rear right); `BC.cam(-45,3,.25,.3)` (ground level). Call `await go(.05)` after each.

## Round 9 (what changed for testing)
- Lying down is 4.93 s now (`BC.times.down`). Older times in this file for the lie-down are on the old 5.8 s clock: new = old x 0.72 up to old 3.1 s, then new = old - 0.87. Useful new times: 0.79 nose at the grass, 1.0-1.4 pawing, 1.55-2.1 forelegs step in together, 2.2-2.6 kneeling, 3.0-4.5 quarters down leaning onto the left hip, 4.5-4.93 settle.
- Lying pose: pelvis rolled 0.62 rad onto the left hip, both hind legs out to its right, both forelegs folded. Best checks: `BC.cam('back',3.2,1.1,.35)`, `BC.cam(-135,3,1,.35)`, `BC.cam('side',3.5,.35,.3)` with the grass hidden.
- Lower legs are lighter while it lies (`H.u.uLie.value`), dark again once standing.
- Droop: `L.rest.droop=1` then `run(1)`: muzzle about 10 cm above the ground.
- Getting up: rock forward at 1.7-1.86 s, neck thrown down 1.88 s, heave 1.9-2.4 s. When it ends, the horse has moved about 0.18 m forward (`H.p`; resetTest from lying reports "moved 0.18", expected). If no key/film asked for something, a small head shake follows (`H.gest` non-empty for ~1.2 s).
- Grass: pressed blades and those between the camera and the lying horse are laid over and lighter, not cut to stubble.

## Round 10 (what changed for testing)
- Lie-down times (`BC.scrub('down', t)`, total still 4.93 s): ~1.0 paw strike (near fore lifted high), 1.55-2.2 forelegs step in and the hind feet come under the belly, 2.55-2.83 drop onto both knees, 2.83-3.28 kneeling and held (head up and forward), 3.28-4.08 quarters coming down, 4.40-4.55 last quick drop onto the left hip, 4.55-4.93 settle.
- `BC.cam(...)` now snaps the horse's exposure, so the first frame after a camera cut has the same light as later ones (before, it eased over 1.5 s and the first frame looked grey). If you move the camera any other way, run about 1.5 s before judging the horse's colour.
- `BC.lie(1)` now advances two tiny frames itself (1/60 s each), so the mane and tail are settled on the first capture.
- Lying, `BC.ground().lowest` reads about -0.04 to -0.06 m (the belly may press 5 cm into the turf by design, was 2 cm); legs are kept on top of the ground as before.
- Getting up: 0.4-0.6 s the near foreleg reaches well out ahead of the chest; 1.4-1.9 s hind legs bunched under the belly (hocks over the hooves), heave 1.9-2.4 s.
