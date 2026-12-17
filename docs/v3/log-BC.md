# Track BC log: controls on a computer (B), the horse lies down (C)

## Round 1

### C. Lying down: where the motion comes from
- Searched the Mesh2Motion library (github.com/Mesh2Motion/mesh2motion-app, `static/assets/horse/animations/`, licence file `LICENSE-CC0.MD`: "All 3d models, blend files, rigs, animations ... CC0 1.0"). It has two horse clips we did not use yet, on the exact same skeleton: `sleep.glb` (lying on the chest, legs tucked, nose on the ground, 2 s) and `lay-to-idle.glb` (getting up from flat on the side: rolls onto the chest, front legs out, pushes up behind, stands; 2.67 s). No lying-*down* clip exists. Both added to `src-assets/` and to `clips.mjs` (`sleep`, `getup`), `site/horse-data.js` rebuilt with `node clips.mjs && python3 pack.py` (+32 KB).
- Lying down is authored in `src/rest.js` on the existing bones and baked once at load (about 0.1 s) into an ordinary clip, so it plays, blends and scrubs like the others. Timeline, 5.4 s: 0-1.9 head lowers and sniffs the grass (small dips of the nose); 1.9-3.3 front legs fold, left a beat before right, onto the knees (knees under the shoulders, cannons back along the ground, hind hooves held where they stood by two-bone IK); 3.3-4.7 the quarters come down and it settles onto its chest, leaning onto the near side, legs tucked (the CC0 sleep pose); 4.3-5.4 the head comes up to rest height.
- Safety nets in the bake: knees, fetlocks and hooves are never allowed under the ground (IK / raise), and if the skinned body (CPU-skinned, every 2nd vertex) still dips more than 3 cm under, the whole body comes up. Lying on flat ground the lowest point is the belly at about -3 cm (turf pressed), measured with `BC.ground()`.
- Head carriage: the neck alone cannot reach the grass from standing on this rig (spine_5/6 are short), so the "neck bend" also turns spine_4 (the neck root) and counter-turns the shoulders and chest it carries. Standing, the nose goes down to about 0.9 m and sniffs; the nose reaches the grass only as the knees bend, which is what real horses do anyway.
- Getting up: the Mesh2Motion `lay_to_idle` from the moment it is on its chest (phase 0.25) at 1.12x speed, joined from the lying pose with the same ground safety nets, baked as clip `rise`: about 1.8 s, front legs first. The clip throws the head up hard as it rises; half of that toss is taken out (calmer). If woken while still in the first 1.9 s it simply stops sniffing; if woken while kneeling (before 3.4 s) it plays its own lying down backwards at 1.7x.
- While lying: breathing (barrel rises and falls every ~5 s), ear flicks every 2.5-8.5 s (sometimes both), a look round every 14-28 s for 4-6 s, the head droops over about 70 s with the eyes half closing. The body tilts with the slope of the ground. The tail is kept on top of the grass. Mane and tail hair are clamped above the ground (hair.js).
- Grass: the horse already pushes grass aside (uHorse in the grass shader). uHorse.w now carries "how far lying" (w = 1 + lie). Lying, the pushed area grows to the body (1 m wide, longer) and the blades there bend over flat and shorten by half. Choice: blades laid over, not removed, so it never reads as a bare patch.
- Camera: lying, the camera's focus drops 0.5 m so the horse stays in frame (kept modest, so the grass does not hide it).
- Timer: 30 s with no input (key, click, wheel, touch, or mouse moving more than 2 px; holding keys, or leading it with the horse walking, also counts as input). It lies down only when it is standing still (no walk in progress, no gesture). In the last 12 s grazing does not start a new wander, so it is never walking off when the timer ends.
- Wakes on: any movement key, a click on the horse, the light moved away while leading (anything that would make it walk), a tap on the field, Wisdom. Does not wake on: dragging to look, wheel/pinch, mouse movement in free mode, Esc. While down or getting up, every walk/play request is held and carried out once it is standing (so it gets up, then does what was asked).
- Wisdom from lying: `wisdom()` waits for it to stand. `resetTest(all 13, spot, lie=1)` gives the same result as from standing (only the same pre-existing uTint/skyV drifts that the standing run shows).
- Conflict found and avoided: the Director already has `rest()` (let go of the horse); the lying-down controller lives on `app.recline`.

### B. Keys and mouse
- `src/keys.js` decides when the mouse may take over: after keys were used, only a click on the field or a sweep of more than about 60 px within ~0.4 s (exponentially fading sum) while no direction key is held and no tap-walk is running. Dragging never takes over. The keys always take over at once.
- W goes away from the camera, S toward it (the heading is set from the camera when W/S is pressed, and does not follow the camera after that), A/D turn that heading (1.05-1.25 rad/s, slower when galloping); A/D alone turn on the spot at a slow walk. While S is held the camera does not swing round behind the horse, so "toward the camera" stays true.
- Speed: a tap (under 0.45 s) walks about 1.1 s more; holding walks, after 1.2 s trots; Shift gallops (still eased in through the trot by the existing code). Arrows identical. Pressing a movement key starts leading at once (no 1.2 s nod pause, which made short taps do nothing).
- First hint on a computer: "Click the horse, or use WASD". Touch keeps "Tap the horse". If leading was started by a key, the follow-up hint is "W walks on, hold it to trot, Shift to gallop. A and D turn." instead of the light/click one.
- Dev hook `BC.input()` returns 'keys' or 'mouse'. `test/keys.py` drives real keyboard and mouse: 28 checks pass (WASD, ramp, Shift, A turns heading, S toward camera, arrows, nudge vs sweep vs click, drag-look while on keys, 30 s timer, drag/zoom do not wake, W wakes and walks, Wisdom wakes then plays).

### Checks this round
- `npm run build` ok; `test/real_input.py 800 500 mouse` and `400 800 touch` pass with no errors; cap.py smoke test no console errors.
- Speed (SwiftShader, 960x540, other tracks running): old build vs new build alternated at rim7: 531/565 vs 566/533 ms - no measurable difference; noise is about 10%.

## Round 2

### C. Lying down rebuilt from key poses (grader: shapes, peg leg, getting up like a rear)
- The CC0 Mesh2Motion `sleep` and `lay_to_idle` clips are no longer used for the motion (still in horse-data.js, unused). The sleep clip's right foreleg runs straight down into the ground and its neck is rolled, which gave the "peg" and the wig-like mane; the lay_to_idle rise throws the head up and strikes out with the forelegs, which read as a rear. Choice: author everything on the existing bones in `src/rest.js`, so every frame is under control.
- How: each motion is a few key poses on separate channels — trunk (height, forward shift, pitch, roll onto a hip, croup tuck "arch", chest counter-roll), neck (bend, roll, turn, tilt) and, for each leg, where its knee/hock, fetlock and hoof go in the model's own ground space (so a planted hoof stays planted). Channels ease between keys on their own clocks; every frame the legs are solved with two-bone IK onto those targets, and hooves can lift on a small arc when they step. Baked at load as before (about 0.14 s) into clips `liedown` (5.4 s), `rise` (2.4 s) and `lying` (the held pose). The held lying pose, the last frame of the lying-down and the first frame of the getting-up are now exactly the same pose (round 1's held pose was a different one, the one with the peg).
- Lying down, 5.4 s: 0-1.7 head down, nose dips sniffing; 1.7-2.95 each foreleg in turn folds (knee forward, hoof tucked up behind) and goes down onto the knee, both knees side by side under the shoulders, while the head comes UP and forward as a counterweight; 2.8-3.75 the hind legs step in under the belly one after the other and the back rounds (croup tucked); 3.6-4.5 the quarters come down and roll onto the right hip, hind legs folding to the left (the near/left hind on top, hock back, cannon forward along the ground; the right hind folded under); 4.1-5.25 the chest settles as the forelegs fold forward under it; 4.6-5.4 the neck settles into a natural curve, head a little to the left.
- Resting pose: sternal, both forelegs folded under the chest (knees forward, cannons back, hooves under the chest, right mirroring left), quarters rolled 12 degrees onto the right hip, chest rolled back to about 5 degrees, neck upright with its natural arch. Lowest skinned point on flat ground -0.02 to -0.026 m with 5-7 vertices more than 1 cm under (the belly pressing the turf), from every side; no leg pokes into the ground (checked from 8 directions with grass hidden).
- Getting up, 2.4 s (front legs first, calm): 0-0.6 the head goes forward and down, each foreleg in turn reaches forward along the ground and plants; 0.45-1.05 the front pushes up over the planted forelegs, head forward and low; 1.05-1.3 it sits like a dog on straight forelegs; 1.0-1.5 the hind legs come under it; 1.3-2.15 it pushes up behind; 1.9-2.4 the forelegs take a small step back under it and the head comes to its standing carriage. No mane flung up: the head never goes up and back.
- Wake while early (first 1.7 s): head just lifts; while kneeling (before 3.8 s): plays its own lying-down backwards at 1.7x.
- Resting life made visible within 20 s: first look round 4-7 s after it is down, then every 9-18 s, each 4.5-6 s, head lifts and turns well to one side (done on the neck bones, so it also works while led); an ear flick every 1.8-6 s (0.6 s, the ear turns back and sideways, sometimes both); breathing every 5 s; head droops over 70 s, now mostly from the neck root (less bend at the poll — the grader found the poll angle awkward).
- Mane: with the neck no longer rolled it hangs on one side like the standing mane, not as a sheet over the shoulder. No extra hair code needed.
- Grass: lying, an oval round the body (semi-axes about 1.95 m along x 1.15 m across, shifted 0.14 m to its left where the hind legs fold) is laid flat outward and a little lighter in the moonlight, fading out over the edge. The standing push-aside is faded out while it lies. Visible from above and from a low three-quarter view.
- Scrub hook: the first `BC.scrub(w,t)` now plays the 0.6 s leading to t, so mane and tail arrive with the motion (round 1's jump-then-settle is what flung the mane in the getup frames); the same call again snaps exactly.
- `BC.cam(degrees, d, h)` added for three-quarter views; it aims lower while the horse is down.

### B. Controls (grader: hint over the horse, small horse under W, stiff turn)
- Hint on a computer moved into the sky (26% from the top, soft dark oval behind it), clear of the horse and the moon at the opening framing; touch keeps it above the Wisdom button. Same CSS in test/app.html.
- While the keys lead and the horse moves, the camera follows faster (rate 3.2 -> 5.5), 22% closer, the trot/gallop pull-back halved, and it stands less to the side (0.30 -> 0.12 of the distance): about 6.3 m behind at a trot, centred (was 8.5 m and off-centre).
- A/D alone: it now walks round a small circle at about 1 m/s (walk clip at about half rate) instead of creeping at 0.2-0.6 m/s, so the legs step clearly instead of pivoting.

### Checks
- test/keys.py: 28/28 pass. resetTest(all 13, start, lie=1): all get up and come back, moved 0.00, none stuck; only aurora shows a residue (uAur 0.004, urise 0.004, skyV 0.00666), which is the aurora film's own 7 s fade-out outlasting its 5.2 s tail plus the test's 1.5 s settle (pre-existing in visions.js, not changed here).

## Round 3

### C. Lying down (grader: chin-to-chest sniff, puppet quarters, trailing hind legs, camera jump)
- Sniff rebuilt: the horse now stretches its neck down and noses the grass using its own graze pose (the `eating` clip, the same pose it grazes in all through the meadow), blended in over 1.1 s with a step out of each foreleg and the hind feet; then it sniffs (small dips of the nose at grass level), turns its body a touch (0.05 rad) and paws the ground once with the near fore (lift, reach, scrape back). No chin-to-chest curl. Choice: re-using the graze pose instead of a new neck bend, because this rig's neck is too short to reach the grass from a square stance (the graze pose lowers the chest and widens the forelegs to get there) and because the player has already seen this pose as calm and natural.
- If the timer ends while it is grazing, the lying down joins at the point where the nose is already at the grass (no head-up-then-down).
- Timeline is now 5.8 s (inside 4-6): 0-1.1 head down to the grass, 1.1-2.1 sniff and paw, 2.1-3.4 forelegs fold onto the knees (head up to balance, unchanged: the grader liked it), 3.2-4.2 hind legs step under the belly, 4.0-5.0 the quarters roll down onto the right hip as one movement, 4.5-5.6 settles on the chest, 5.0-5.8 the neck settles. Waking in the first 2.1 s just lifts the head; while kneeling (before 4.2 s) it stands back up the way it went down.
- Hind legs while lying: no longer trailing. The upper (left) hind has the stifle forward against the belly, the hock back by the buttock and the cannon lying forward along the ground with the hoof under the flank; the under (right) hind is folded beneath the belly with the hoof forward, out of sight (round 2 had its hock and hoof sticking out behind under the rump, the "pale hoof" in the close-ups).
- Contact: every baked frame now puts the lowest point of the skinned body on the ground (lowered if nothing touched; it was only ever raised before). This is what made the getting-up frames look like a leap: hooves hovered above their shadows.
- Rump shape: not sculpted (the mesh is skinned and shared with the standing horse; no blend shapes). The change of hind-leg fold gives the quarters a clearer thigh and hock outline. Left as a known limit.

### C. Getting up (grader: rearing-dog reach, no head swing, stiff tail, floating)
- Forelegs reach only half as far (hooves 0.14-0.17 m in front of the shoulders instead of 0.26-0.30), so they brace under the shoulder; the trunk is thrown back less (pitch -0.25 instead of -0.29).
- Head and neck: forward and low as the front comes up, drawn back a little while it sits on straight forelegs (1.3 s), then a long forward-and-down swing of the neck at the moment the quarters heave up (1.7 s), then up to standing carriage at 2.4 s. The swing is a new neck "reach" (neck root down, head counter-rotated so the face stays forward, no curl).
- Tail: while lying and rising, each tail joint that would go under the grass is bent up just enough to lie on it, and the tail curls a little to the right, so it falls in a soft curve on the ground and drapes (the hair already collides with the ground). The old rule lifted the whole tail from the root, which made the straight stick.

### C. Grass, flowers, camera
- Pressed oval bigger and flatter (about 4.3 m x 2.8 m, blades down to 20% height), reaching back over the tail.
- Flowers (both kinds) are now pressed aside in the same oval while it lies (before, only a 0.9 m circle pushed them, so a lavender stalk could stand through the tail).
- New: while it lies, the grass along your line of sight to it, between about 2.5 and 5 m from it, is lowered by half, as the bushes already bend aside between camera and horse. This is what lets the lying silhouette read from 6 m at a low camera. From the normal (higher) camera it shows only as a faint lane of shorter grass leading to the horse.
- `BC.cam` now aims at a fixed height (0.6 m, or a 4th argument) instead of switching from 0.8 to 0.45 m when the horse was half down: that switch was the horizon jump between frames 9 and 10.
- The "purple wing-shaped artifact" at the top of the ground-level view is Saturn (the ringed planet in the sky), not a fault.

### B. Hints and type (grader: different typeface, dark band, wordy, nagging)
- Root cause of the typeface: `test/app.html` (the dev page the key sequences were captured on) had no font links, so it fell back to Times; `site/index.html` used Alegreya. The dev page now loads the same fonts (kept in step). Both faces are also requested at start (`document.fonts.load`), so the sound label does not change typeface on screen while fonts arrive. (Hosting the fonts in the folder is brief item G, not done here.)
- The dark radial band behind the computer hint is gone: same soft text-shadow as the Wisdom text, a little stronger.
- Keys hint shortened to "W forward · S back · A/D turn · Shift gallop", shown once, fades after 2.8 s.

### Tester: aurora residue
- The aurora film faded the aurora over 7 s but ended after 5.2 s, so the fade was still running after the film (worse when the horse first had to stand up). The fade is now 5.2 s, ending with the film. resetTest(all 13, start, lie=1): all clean; aurora clean standing, lying and led.

### Checks
- test/keys.py 28/28; test/real_input.py 800 500 mouse passes, no errors; resetTest all 13 from lying: clean, moved 0.00.

## Round 4

### C. Lying down (grader: stumble-like buckle, head up through the kneel, frog hind leg, late quick quarters)
- Found the cause of the "buckle": the graze pose (the `eating` clip) stands with the forelegs splayed wide (hooves about 0.6 m out to each side), and round 3 folded straight from there, so one leg swept in sideways while bending. Now each foreleg first steps in under its shoulder (2.0-2.4 s), then both knees bend together (left 0.06 s ahead), hooves staying on the ground and rolling onto the toe, down onto both knees by 3.5 s. No foreleg is lifted during the fold.
- Head and neck stay low and stretched forward through the kneel and the hind-leg gather (part of the graze pose kept in, plus the neck "reach"); they come up only from 5.0 s once the body is down. New rule in the bake: the muzzle may never go into the grass (if it would, the neck lifts from its root just enough), which is what keeps the low head clear of the ground as the front drops.
- Quarters: the descent is now spread over 1.3 s (4.15-5.4) with a lean onto the hip starting half way, then 0.4 s of settling; total still 5.8 s.
- Choice: the horse now lies on its LEFT hip with the hind legs folded out to its RIGHT (mirrored from round 3). The grader asked for a roll onto the far hip as seen from the side camera (its right) so the side silhouette is less sphinx-like; mirroring also shows the folded upper hind leg in that main side view. Roll 0.25 rad at the quarters, chest rolled back part way.
- Hind fold re-authored: upper (right) hind with the stifle forward, the hock flexed on the ground under the point of the buttock (it was 0.30 m behind the hip, i.e. behind the buttock: the frog leg), cannon forward along the ground, hoof under the belly (with this rig's limb lengths the hoof cannot reach the elbow; it lies about mid-belly). Under (left) hind folded beneath the belly, hoof forward to the right.
- Forelegs while lying: the right (upper side) foreleg folds with its knee further forward and out, so from the front and side the two knees and a hoof read separately; left tucked under. The lying body sits 0.1 m further forward than before so getting up no longer ends ahead of where it lay.
- Head droop while lying: now from the neck root (the neck stays long, no bunching), and clamped every frame so the muzzle stays at least 7 cm above the ground. Grass pressed oval moved to the right side (with the legs); tail curl halved so it drapes behind rather than poking out sideways.

### C. Getting up (grader: seal-slide forelegs, little head swing, frog hind start)
- Forelegs are planted, not slid: the front props up a little, then the right foreleg (0.15-0.6 s) and the left (0.38-0.82 s) are each placed ahead of the chest with the hoof flat and the cannon upright, knee up (forearm forward), as a horse's first move out of lying; then the front pushes up over them onto straight legs (1.15 s). Hooves stay where planted.
- Neck: a strong swing forward and down (0.5 s), up as the forelegs push (1.1 s), forward and down again as the quarters heave (1.7 s), then standing carriage. Slower than first tried: a 0.35 s swing flung the mane.
- Hind legs start from the new forward tuck and take a small two-beat scramble (under the belly, then a little further forward) before pushing up. Still 2.4 s.

### B. Controls (grader: hint contrast, slow first step, tree, busy keys line)
- Computer hint moved down to 31% (below the moon, away from the brightest Milky Way) on a faint soft dark radial halo (not a band: alpha 0.34 at the centre, feathered to nothing). Same CSS in test/app.html.
- First W: the horse steps off at once: keys-led walk starts with a 0.3 s blend, accelerates faster up to walking speed (3.4 instead of 1.6) and turns on the spot sooner. Measured: 0.16 m/s after 0.1 s, 0.4 m/s after 0.3 s (was 0.08 / 0.22, the turn to "away from the camera" made it look like it stood).
- Tree: a straight W run from the start never comes closer than 7.8 m to any trunk (measured); in the grader's frames the tree was a distant one behind the horse, overlapping on screen. Still, trunks are now given more room by everyone walking (look-ahead 2.8 m + speed, clearance radius +0.2 m, hard stop radius 0.42 m instead of 0.30).
- Keys hint shortened to "W walks on, A and D turn, Shift gallops" (no middots).

### Checks
- npm run build ok. test/keys.py 28/28 pass. resetTest(all 13, start, lie=1): all clean, moved 0.00. BC.ground() lying: lowest -0.02 to -0.026 m, 3-7 vertices (belly pressing the turf); getting up while sitting -0.034 (48 vertices, belly and hind on the turf).

## Round 5

### B. Controls (grader: hint floating over the horse, horse drifting to the frame edge on A, trot hard to see)
- Computer hint moved back into the footer, just above Wisdom, as on phones; 18 px instead of 20, no halo (soft text shadow only). Choice: the quieter of the two options the grader offered; it now sits with the rest of the UI and never crosses the sky over the horse. Same CSS in `test/app.html`.
- Follow camera while the keys lead: the yaw catch-up is about twice as strong and reacts faster (rate smoothing 1.6 -> 3.8 /s), and the camera stands nearly straight behind (side offset 0.06 of the distance instead of 0.12), so the horse stays near the middle of the frame through an A/D circle (checked: 5 frames over 6 s of A, horse never past the left third).
- Trot: not changed in speed (3.3 m/s after 1.2 s held, test/keys.py measures 3.06 m/s at the check). Choice: kept, a faster trot would make the start feel rushed; with the camera straight behind the legs now show more evenly. Known limit: from directly behind a trot is still harder to tell from a walk than from the side.

### C. Lying down (grader: dog-sit hind legs, stiff kneel, front view showing no drop until late)
- Hind legs while lying re-authored: hock folded on the ground beside and under the quarters, cannon short and angled in under the body, hoof back near the stifle (round 4 threw the cannon forward along the ground with the hoof mid-belly: the "dog" leg and the long dark tube). The under (left) hind hoof is now under the belly near the stifle, out of sight (no hoof hovering beside the elbow).
- While the quarters sink the hind hooves stay where they were gathered (gather point moved back 0.09 m so it matches the lying hoof position): no forward slide of the cannons.
- Kneel: the body now drops 0.17 m while kneeling (was 0.10) with less nose-down pitch (0.21 instead of 0.27), so the hind legs flex instead of standing straight; the descent then goes evenly 3.5 s -0.17, 4.15 s -0.34, 4.8 s -0.55, 5.4 s -0.77 (front view: the body sinks through frames 07-11 rather than in one drop). Lean onto the left hip starts at 4.15 s (0.07), 0.16 at 4.8 s, settles at 0.22 (slightly less than round 4's 0.25, which made the lying body read as a twisted lump).
- Bug fixed in the bake: when a pastern pointed straight down and had to be lifted above the ground, it took an arbitrary heading (sometimes the toe turned backwards). It now takes the heading of the cannon above it.

### C. Resting life (grader: six frames over 20 s nearly identical)
- Head droop now reaches about 0.83 of full at 20 s (was 70 s for full) and full is larger (neck root 0.26 rad + neck and head 0.34 rad), still clamped 7 cm above the grass. Checked: 6 frames over 24 s show the head clearly lower at 12 s and 24 s, with a look round in between.
- Breathing: the barrel swells (the ribcage_middle bone, a leaf bone, scales 1 +/- 2%), and the ribcage roll is stronger. Ear flicks larger (1.05 rad back) and more often (every 1.4-4.6 s). Look rounds every 7-14 s after the first.

### C. Getting up (grader: mane spike, dog crouch, steep pitch)
- Mane and forelock: new `H.calm` (hair.js). While getting up (and late in lying down) each mane strand is carried along with its root's movement, with a little more damping, and the forelock follows the head more stiffly, so a swing of the neck no longer leaves the mane standing up like a flame. Checked side and front at 0.5-0.7 s: the mane hangs.
- Hind legs: the hooves are planted under the belly with the hocks bent from 1.22 s (left) / 1.28 s (right), before the quarters lift (1.62 s); the hocks rise as the quarters go up. The sitting-on-forelegs phase is shorter (1.12-1.28 s) and the body is pitched less (front-up 0.22 instead of 0.27 while sitting, 0.17 instead of 0.26 as the quarters heave). Still 2.4 s.

### Not done / limits
- The lying torso's shape (hip and stifle under the skin) is still the skinned standing mesh rolled and bent; no blend shapes. Reducing the roll a little helps the front-left view; the left thigh still reads as a smooth round from that side.
- The lower legs are dark by design (the coat shader's stockings on all four legs); the right hind cannon is now shorter in view and mostly under the body instead of lying out as a long tube.

### Checks (round 5)
- npm run build ok; site/index.html loads with no console errors. test/keys.py 28/28 pass. resetTest(all 13, (-30,3), lie=1): all clean, moved 0.00, none stuck. BC.ground() lying: lowest -0.016 to -0.03 m, under 10 vertices.

## Round 6

### C. Lying down (grader: slump-like kneel, lift-like quarters, sphinx forelegs, rod tail, stilt and paw-like hind)
- Kneel: the knees now come down under the front of the chest (target 0.11 m ahead of the shoulder joint instead of 0.04), so the horse kneels under itself instead of slumping forward with the knees under the girth.
- While kneeling and while the quarters come down, the head is turned a little aside (neck yaw up to 0.42 at 4.1 s, then back), so a camera straight in front sees the knees buckle and the chest drop beside the head rather than only a white head.
- Lying trunk: rolled further onto the left hip (0.31 rad, about 18 degrees, was 0.22) and the chest follows more of the roll (counter-roll 0.05 instead of 0.11), so the body visibly leans onto one hip instead of sitting flat and symmetric.
- Forelegs asymmetric: the right foreleg (camera side in `BC.cam('side')`) is tucked under the chest with the knee forward; the left is half out, forearm forward, the cannon reaching forward along the grass and the hoof resting just ahead of it. Choice: the half-out leg is the left one, so from the side the tucked knee reads clearly and from the front the two legs differ.
- Hind legs: the under (left) hock is tucked in beneath the body (0.15 m further in), which removes the pale stilt seen from behind-left. The top (right) hind keeps the hock folded on the ground by the quarters; its fetlock now sits higher (0.13 m) with the pastern and hoof pointing down onto the grass, so the hoof shows its wall, not a flat sole disc (the "paw").
- Lower legs while lying: the drawn relief and fur grain of the lower legs (dark stockings) fade while the horse lies (`uLie` uniform on the horse material, set by rest.js), which removes the parallel stripes on the flat cannons.
- Tail: curls more along the ground (all four tail joints turn a little, about 0.84 rad in total) so it lies in a soft curve instead of a straight rod.

### C. Resting life (grader: small change over 20 s, ears not readable)
- Head droop: eased in over 20 s (was linear over 24 s) and deeper (neck root 0.36 rad, head 0.26 rad); the muzzle may come to 4.5 cm above the ground (was 7 cm). At 13-21 s the nose is down by the grass.
- Ears: besides the flicks (now 0.9 s long) the ears drift slowly round on their own while lying (each up to about 18 degrees, different slow rhythms), so frames seconds apart show the ears in different places.

### C. Getting up (grader: forelegs splayed at 45 degrees, hind legs trailing, no lunge)
- Forelegs: each is planted with the hoof only about 0.1 m ahead of the shoulder point (was 0.2-0.36 m) and the knee on its arc in front of the elbow. While the front sits up (1.12-1.36 s) the body is pitched up more (0.29 rad) and higher, so the forelegs stand nearly vertical under the shoulder (measured: hoof 0.09 m ahead of the shoulder, knee straight above the fetlock).
- Fixed a fold that flipped the elbow up and out on the way out of lying (the knee target came too close to the shoulder): the right foreleg no longer juts sideways from the front.
- Hind legs: the hooves are planted further forward under the belly (by 1.45-1.52 s) and held there while the quarters heave (1.72 s, a little later than before), so the push comes from the ground. The head and neck lunge further forward and down during the heave (reach 1.3 at 1.78 s). Still 2.4 s.

### B. Controls
- Desktop hint: keeps its place above Wisdom but now sits on a very soft dark oval (radial gradient, 0.5 alpha at the centre fading to nothing), so where it crosses the horse's legs or the dark grass it still reads cleanly. Phones unchanged. Same CSS in `test/app.html`.
- Trot from behind: the croup's two beats a stride are 70% deeper and the tail lifts and falls with them (only at trot speed); and while the keys lead the camera now falls back 1.8 m more at a trot (was 1.1 m net), so the horse visibly pulls away (camera distance 5.9 m walking to 7.5 m trotting).
- A/D: turning on the spot (A or D alone) is slower and calmer (0.55 rad/s instead of 0.85), and while A/D is held the camera lets the horse turn about 15 degrees within the frame before it starts to follow (dead zone), so the horse is seen turning in three-quarter view rather than the world spinning round a side-on horse. Releasing A/D lets the camera catch up behind.

### Tester: marathon "not moving at the rim"
- Cause: stones and trees stand close to the rim; when the horse was led along the edge it could walk into the narrow gap between such an obstacle and the rim and be held between the obstacle push and the rim clamp (and, facing out, the rim code also kept stopping it).
- Fixes (src/lead.js): by the rim, going round an obstacle is always done on the inside; facing out at the rim but asked along or back in, it turns on the spot at full rate instead of being stopped; and if it is being led, asked to move and has not covered 0.3 m in a second, it turns in toward the meadow for about 3 s. Targeted test (5 rim spots x 10 pointer positions, 4 s each): longest stand 2 s (was 3.5 s, never moving). marathon(20) x3: empty logs.

### Checks (round 6)
- npm run build ok; site/index.html loads with no console errors; test/real_input.py 800 500 mouse passes, no errors. test/keys.py 28/28. resetTest(all 13 + wings + herd, (-30,3,0), lie=1): all clean, moved 0.00. marathon(20) x 3: log empty. BC.ground() lying -0.02 to -0.03 m.

## Round 7

### C. Resting pose (grader: stick-like hind cannon, upright dome from behind, rubbery quarters, curled head)
- Found by measuring the joints: the lying body was held 6 cm too high by the half-out left foreleg, so the hocks hovered 0.14 m up and the right hock stood 0.5 m out to the side and behind the hip - the "rod with a knob". The trunk now tips front-up a little (pitch -0.05) so the quarters sit lower, and is rolled further onto the left hip (0.36 rad, ~21 degrees; the grader asked for 10-15 more visible, the old 0.31 did not read).
- Upper (right) hind re-posed: hock on the grass right under the hip joint (not behind the buttock, only 0.13 m out), cannon lying forward along the grass beside the belly, hoof turned in under the flank (hoof wall, not an upright "boot"). Seen from the side the leg is a fold at ground level, nothing stands clear of the body.
- Under (left) hind: this rig's femur bone is only 0.21 m, so a hock folded close to the hip forces the "stifle" joint UP (it was 0.17 m above the hip joint and pushed the left flank out - part of the dome and the lumps). The under hock now lies further back under the tail root, which lets that joint drop to the ground. The left flank is smooth from the left and from behind the flap is gone.
- Choice: no skin-weight edits (the rig has no real stifle joint; reshaping weights is risky for every other clip). The lumps are reduced by the poses instead.
- Droop: lowers forward from the neck root (0.85 rad at full) while the head straightens (-0.4 rad), so the head hangs ahead of the knees with the muzzle just above the grass (clamp 8 cm). It no longer curls to the knee. Choice: calmer and more "dozing" than sad.
- Tried and dropped: slimming the barrel by scaling `ribcage_middle` - no visible effect on this mesh.

### C. Lying down (grader: frames 2-6 a pause, plank forearms, stilt hind legs, abrupt drop, front unreadable)
- Real pre-lie routine: after the sniff the near (right) fore paws twice with the knee lifted high (1.2-2.1 s), then the quarters step round on the forehand (trunk turn 0.10 rad about the shoulders, each hind foot stepping out with a lift), then the hind feet step in under the belly and the weight goes back (3.1 s). Still 5.8 s in total.
- Hind legs: gathered under the belly before the knees go; the hocks then bend progressively over the planted hooves (hock 0.40 -> 0.30 -> 0.17 m) while the quarters come down; no straight stilts.
- Roll onto the left hip starts as the quarters lower and goes 0.12 (4.4 s) -> 0.25 (4.9) -> 0.34 (5.4) -> overshoot 0.39 -> 0.36, with the chest following, so the front view shows the lean. Last 0.4 s: the chest dips about 2 cm and comes back (settle).
- Kneeling: head swung further to its left (yaw 0.8) and low, so from the front the knees and chest show beside it. The kneeling hoof now lies on its wall (no bright sole disc facing the side).

### C. Getting up (grader: both forelegs half-extended together, pop to sitting, hidden hind legs, frog knees)
- One foreleg after the other: right fore out and planted by 0.55 s and straight under the propped front by 0.85 s; the left starts only at 0.6 s and is planted at 1.0 s. The chest rises over both from 1.05 to 1.5 s (0.45 s instead of 0.2). Sitting phase: the hind legs folded under it with the hocks on the grass, visible from the side, then the hocks rise (1.9 s) and the quarters heave. Planted forelegs 0.15 m from the midline (were 0.16), so no splay from the front.
- Total 2.6 s (was 2.4), still under 3 s. `test/keys.py` waits 2.9 s for "up within 3 s".

### B. (frozen; breakage fixes only)
- Mane "mohawk" on the first W: the head lifting fast from the grass left the mane standing up. A fast head swing while standing now briefly carries the mane with the neck (`hcalm` -> `H.calm`, same mechanism as getting up). Checked: on the first W the locks lift a little and lie back along the neck.
- Keys hint unreadable (1.4 s fade-in, gone at 2.8 s): it now fades in over 0.4 s and stays 4.2 s, then fades out over 1.4 s (class `quick`, CSS in site/index.html and test/app.html, `say(t, ms, quick)` in main.js, a one-line change). Same text and backing as before.
- Not changed: follow-camera distance while trotting, A/D head turn.

### Checks (round 7)
- npm run build ok; site/index.html loads, no console errors. test/keys.py 28/28. resetTest(all 13 + herd + wings, (-30,3,0), lie=1): all clean, moved 0.00. Skinned body through the ground along the whole lie-down and rise: never below -0.02 m (the belly pressing the turf).

## Round 8

### Start-view grass "regression" (grader: bare dark ground in the hint and keys frames)
- Checked: the start view of the dev page (`test/app.html`, as `test/baseline.sh` takes it) is pixel-for-pixel the same as `docs/v3/baseline/start.jpg`, and the shipped `site/index.html` after 10-30 s with the real clock shows the same lush grass with the desktop hint. Nothing in this track's code changes the standing horse's grass (`uHorse.w` is exactly 1 while it stands). The bare frames must come from a capture harness that thins the grass for speed (for example `S.grass.thin(...)`). Frames meant for judging the scenery must be taken without thinning. Written in hooks-BC.md.
- B (hint placement, A/D camera, Wisdom pill) not changed: those items are frozen.

### C. Pressed grass (grader: dark hard-edged plane, straight boundary, stray triangle)
- The blades under and round the lying body are no longer cut to 20% height over bare dark ground. They keep 32-62% of their height and lie over outward, in slow swirls (each blade's direction turned by noise), so the bed reads as laid grass. They are 34% lighter at the tips where pressed, as moonlit flattened blades are.
- The edge of the oval is feathered: a wider fade (0.7 to 1.42 of the oval instead of 0.84 to 1.22) with noise added to the distance, so there is no clean line.
- The grass lowered along the line from the camera to the lying horse is now feathered too (a wider, noisy edge) and it runs from the eye to just short of the horse. It used to be a straight-sided strip 2.5-5 m from the horse, which gave the hard straight boundary.

### C. Lying down (grader: invisible kneel, static grazing, dog-sit in front 11, rigid hind drop)
- The grass is trampled from the pawing on: the pressed oval (and the line-of-sight lowering) comes in from 0.6 s to 3.3 s of the lie-down at up to 85% (`H.glie`, used only for the grass; the camera and hair still follow `H.lie`). The paw, the step round, the bending knees and the kneel (3.4-4.4 s) now show above the grass in the side view at 4.6 m.
- The step round of the quarters is twice as large (turn on the forehand 0.20 rad instead of 0.10, hind steps lifted 9 cm instead of 7).
- The neck stays long and low through the settle (reach 0.5 down to 0.36 until 5.45 s, no lifting of the head while the quarters are still coming down). The head comes up to rest only in the last 0.35 s. This removes the upright "dog sitting" moment around 5.0-5.3 s in the front view.

### C. Resting (grader: far hind leg sticking out, head buried in the grass, droop)
- The under (left) hind is folded further in beneath the belly: hock 5 cm further in and 9 cm further forward, hoof under the belly. From the front-right three-quarter view nothing sticks out behind.
- Head droop is shallower: neck root 0.42 rad at full (was 0.85), head -0.26, and it stops with the muzzle at least 20 cm above the ground (was 8 cm). That is just above the pressed grass, so it reads as dozing, not grazing. As it droops the ears fall slack out to the sides (0.5 rad at full droop).
- Not done: the hoof and pastern meshes themselves (the "knobs") are unchanged. The laid-over blades now partly cover the hooves on the ground, which softens them at 3 m.

### C. Getting up (grader: head dip after standing, ghostly face from the front, sharp stifle)
- Neck after the heave: the forward lunge peaks at 1.98 s, then the neck comes up in one stretch, slightly above normal carriage at 2.3 s, and settles to standing at 2.6 s. There is no longer a dip below the withers after the stand.
- During the forward lunge (0.4-0.75 s) the head is turned about 0.3 rad to the side, so a camera straight in front sees the face at an angle, not from the top of the skull.
- Sitting on the forelegs: the folded hocks are held 6 cm higher (0.19/0.22 instead of 0.13/0.16) so the stifle and hock fold is less of a sharp hinge with a flat cannon.

### Checks (round 8)
- npm run build ok. site/index.html loads with no console errors and the start view has full grass. test/keys.py: all 28 PASS. resetTest(all 13 films, (-30,3,0), lie=1): all clean, moved 0.00. BC.ground() through the lie-down and rise: lowest -0.02 to -0.04 m (the belly pressing the turf), as before.

## Round 9

### C. Lying down (grader: long grazing, splayed forelegs, high quarters with stick cannons, level crouch, symmetric end)
- The sniff, paw and step round are 0.72 as long (a time map `W` in src/rest.js); the fold itself keeps its 2.7 s. Total 4.93 s (was 5.8). Kneeling by about 2.6 s, quarters coming down 3.0-4.5 s.
- Before folding, the forelegs step in close together under the body (hooves 0.16 m from the midline, was 0.26): no wide splay from the front.
- Front first, then rear: the forehand is on its knees while the quarters are still up; then the quarters come down with a clear lean onto the left hip (roll 0.36 -> 0.58 -> overshoot 0.67 -> 0.62) and the hind legs swing out to the right on the way down (half way between the gathered stance and the lying pose at 4.85-4.9 s, old clock).
- Choice: kept the four-step order of a real horse (sniff, kneel, quarters, settle) and only took time out of the preamble; the calmer option over cutting the paw entirely.

### C. Resting pose (grader: upright symmetric barrel, camel-like hind legs, foreleg stretched out, lumpy behind the shoulder)
- Hip-shot: the pelvis is rolled 0.62 rad onto the left hip and the hips moved 0.08 to the left, while the chest is rolled back by 0.32 of it, spread over spine_2 and spine_3 (one joint gave a crease behind the shoulder). From behind the croup now leans clearly to its left with both hind legs out to its right.
- Upper (right) hind: hock on the grass out beside the buttock, cannon angled forward and out, hoof by the flank. Under (left) hind crosses beneath the belly so its hoof shows just ahead of the right one. (The hooves cannot reach the elbow on this rig: hip to elbow is 1.4 m.)
- Both forelegs folded with the hooves under the chest (the left was half out ahead of the chest); the left knee sits a little further forward so they are not identical.
- Lower legs lighter while lying: the dark stockings are mixed 50% less while `uLie` is up (src/horse.js), so folded cannons read as legs, not dark sticks. They darken again as it rises (lie goes to 0 at 1.3-2.4 s of the rise). Choice: a quiet shading change over a mesh change.
- Droop deeper: neck root 0.62 rad at full, muzzle held 10 cm above the ground (was 20 cm). No lower-lip sag: the rig has no jaw or lip bone.

### C. Pressed grass (grader: dark muddy hole)
- Pressed and line-of-sight blades are no longer cut short over bare soil: the line-of-sight blades are laid over sideways, away from the line to the horse, at half height, and all pressed blades are lit as flat blades (colour taken from higher up the blade and lifted about 38%). The bed shows as pale laid-over blades fanning out from the body.

### C. Getting up (grader: forelegs dark blocks from the front, no forward momentum, head plunge after standing)
- Lighter lower legs (above) make the planted forelegs readable from the front.
- A rock forward onto the forelegs (1.7-1.86 s, body forward 7 cm and front down) with the neck thrown forward and down (1.88 s) before the heave; the neck comes up as the quarters rise (2.1 s) and is at standing carriage by 2.6 s. No plunge after standing.
- The body goes on forward over the planted hooves and the last steps land 0.16 model units (about 0.18 m) further on; when the rise ends the horse is moved there and the idle pose takes over in place (no slide back). If nothing else was asked (no key, no film) it gives a small shake of the head (`shake` gesture) on standing.

### Checks (round 9)
- npm run build ok. site/index.html loads with no console errors. test/keys.py 28/28. resetTest(all 13 films, (-30,3,0), lie=1): all clean; "moved 0.18" is the forward step of getting up (was 0.00). BC.ground() along the lie-down and rise: lowest -0.03 m; lying with full droop 0.00.

## Round 10

B (controls) is frozen: no changes to the hints, keys or camera. The keys-hint readability and the A/D head turn the grader raised were left as they are (B has used its rounds).

### C. Lying down (grader: no clear kneel, hind legs straight with croup high, slide onto the hip, paw not visible, head buried in front view)
- Kneel as a beat: the chest drops quickly onto both knees (new clock 2.55-2.83 s, with a 4 cm dip below the kneel and back), then holds on the knees until 3.28 s before the quarters start down. The kneeling trunk is lower behind with a rounded back (`TK`: y -0.235, pitch 0.14, arch 0.10, was y -0.17, pitch 0.21, no arch), so the hind legs are bent and gathered under the belly while the forelegs fold, not straight with the croup high.
- Hind feet step in under the belly by 2.23 s and stay there through the kneel (held to 3.28 s instead of 2.9 s).
- Head on the knees: the graze pose is only 20% mixed in while kneeling (was 55%), and the neck is carried up and forward for balance (reach 0.2, a -0.12, turned 0.22 aside), so the front view shows a kneeling horse with its head up, not a grazing one.
- Last drop with weight: the quarters come down in two steps: slowly to half way (4.08 s), then a quick drop over 0.15 s (4.40-4.55 s) a little below the lying height, rolling onto the hip, then a settle up into the lying pose by 4.93 s.
- Paw: the near fore lifts 7 cm higher on the strike (knee 0.27 up, hoof 0.35 up), so it shows above the grass in the side view at about 1.0 s.
- Total time unchanged, 4.93 s (`BC.times.down`).

### C. Resting (grader: grey first frame, body sitting high, belly)
- The grey first frame was not the horse: the horse's exposure (`S.bk`, which depends on where the camera stands relative to the moon) eased over about 1.5 s after a camera cut. `BC.cam(...)` now snaps it. `BC.lie(1)` also runs two tiny frames so the mane and tail are already settled on the first capture (they hung over the body for a moment).
- Lying lower: the trunk is 3 cm lower (`TL.y` -0.83, was -0.80) and the skinned belly may now press up to 5 cm into the turf while lying (2 cm before), so the weight rests on the ground. The barrel spreads 6% wider while lying (`ribcage_middle` x scale).
- Not done: the mane and tail locks (src/hair.js) and the hind cannon shape are unchanged. Choice: no risky hair changes in the last round.

### C. Getting up (grader: strap or loop at the shoulder/forearm in the reach, hind cannons trailing back, sideways tip in front view)
- The reaching foreleg goes well out ahead of the chest (hoof 0.22 ahead of the shoulder, was 0.10; knee 0.27 ahead): the elbow opens and the leg reads as a step forward, with no folded loop at the shoulder.
- Hind legs loaded before the heave: hocks above the hooves (0.2 behind, was 0.3) and higher (0.25-0.26, was 0.19-0.22), so the quarters bunch over the legs and then push, instead of the cannons trailing back along the grass.
- Front view: the body tips 0.13 rad at the start (was 0.20) and the head is turned 0.16 aside (was 0.30) and a little less low, so it no longer reads as a stumble.

### Checks (round 10)
- npm run build ok. site/index.html loads with no console errors. test/keys.py 28/28 PASS. resetTest(all 13 films, (-30,3,0), lie=1): all 13 clean ("moved 0.18" is the forward step of getting up, as in round 9). BC.ground() along the lie-down: -0.01 to -0.06 m (the belly pressing the turf while lying); along the getting-up -0.02 to -0.06 m.
