# Track A test hooks (floating island)

Everything here exists only in dev mode (`window.__DEV`, i.e. `test/app.html` loaded through `test/cap.py`). All functions are on `window`. After any hook that moves the camera, call `go(.05)` (or `go(.1)`) before the screenshot so the frame is rendered.

## Opening glide

| Hook | What it does |
|---|---|
| `glideAt(t)` | Puts the camera where the first-visit glide is at `t` seconds (0 to `GLIDE.full` = 9.4) and freezes it there. Returns the glide length. Keyframes (round 3): 0 low over the cloud south-east of the island, 2.4 nearer, under the island's edge, 4.3 in along the dark lookout's spur, 5.4 just over the spur's tip, 6.4 to 7.4 low over the meadow, 8.5 beside the horse, 9.4 on the horse's camera. Use `glideAt(9.39)` for the last frame. |
| `glideAt(t, true)` | Same for the short return-visit glide (0 to `GLIDE.short` = 3.6). |
| `glidePlay()` / `glidePlay(true)` | Plays the real opening (first visit / return visit) from the start, driven by `run()`/`frame()`. Any `pointerdown` or `keydown` on the window skips it (camera eases to the horse in 1.8 s). Returns `{g, end}`; `end(true)` also skips. |
| `glideEnd()` | Puts the camera back on the horse at once. |

Frame sequence example (one picture every 0.8 s):

```
python3 test/cap.py test/app.html 960 540 "new Promise(r=>setTimeout(r,3500)).then(()=>{clean();return go(.3)})" - \
  "glideAt(0);go(.05)" out/g00.png "glideAt(.8);go(.05)" out/g01.png ...
```

On the shipped page (`site/index.html`): the first visit gets the 9.4 s glide (title fades at 5.6 s), later visits the 3.6 s one (localStorage key `darios-horse-seen`; clear it to see the long one again). With `prefers-reduced-motion: reduce` there is no glide: the title shows for 1.5 s and the camera is already on the horse. The page becomes interactive (`body[data-s=on]`) when the glide ends or is skipped.

## Sky mood

`mood(m)` sets `U.uMood` to `m` (0 blue hour, 1 emerald, 2 violet and gold, 3 midnight; fractions blend) and repaints the lights with `app.paint()`. Example: `mood(2);go(.1)`.

## Lookouts and places

| Hook / value | Meaning |
|---|---|
| `LOOKOUTS` | `[{name, a, yaw, x, z, edge}]` for `arch`, `moon`, `dark`. `x,z` is where to stand (a few metres inside the edge), `yaw` the outward direction (`H.yaw` convention: forward is `(sin yaw, cos yaw)`), `edge` the rim radius there. Also exported from `src/glsl.js`. `LOOKOUTS[2].isle` is the dark horse's island. |
| `lookout('arch' | 'moon' | 'dark', back, side)` | Stands the horse at that lookout facing out. Round 3: at moon and dark the camera stands `back` m behind (default 6.5) and `side` m to the side (default moon -5.5, dark +5.5) and looks out past the horse, so the spur's brow and the drop show. `side = 0` (and always at the arch, back 10) gives the plain camera straight behind the horse. |
| `waterfallView()` | Stands the horse on the western shoulder of the cove with the camera looking across the cove at the waterfall. |
| `ISLES` | The 8 small floating islands `{x, y, z, R, trees, deep, lob, belly, skew}`; `ISLES[0]` (`fall: 1`) has a small waterfall; the one with `dark: 1` also has `horse: {x, y, z, yaw}` = where the dark horse would stand, facing its lookout (for section F). Exported from `src/island.js`. |
| `COVE`, `BROOK` | The cove (`a` angle, `x,z` back of the cove where the brook falls) and the brook line (`ax,az` start at the pond, `dx,dz` direction, `L` length). |

Rim views (8 directions) as in `test/baseline.sh`: `at(Math.sin(a)*128,Math.cos(a)*128,a,.6)` then `run(1.5)` and `go(.1)`.

A free camera for views from outside the island: `S.shot(()=>({p:new TH.Vector3(x,y,z),l:new TH.Vector3(lx,ly,lz),f:46,sway:0}),0);go(.1)`. Good outside views: `(-230,45,-200)` looking at `(-10,-30,-40)`, and from below `(-170,-50,-280)` looking at `(0,-60,0)`.

## Things to check

- The horse cannot walk off: the rim stop in `src/lead.js` uses `rimR`, which now includes the cove. Walk it at every lookout and around the cove.
- The brook is shallow: the horse wades through it (splashes, `L.wet`).
- `height2(x,z)` is still the single shape of the land, including the lookouts' lowered lip, the brook's bed and the cove.

## Round 2 additions

| Thing | Where / how |
|---|---|
| Cloud layers | `S.mist` is now a Group; `S.mist.layers2` = `[sea, banks, wisps1, wisps2]`. Hide one with `S.mist.layers2[1].visible=false;go(.05)`. Sea top `SEA = -165`, heaps 46 m deep below it; banks at -99; wisps at -139 and -121. |
| Far range | `S.hills` = two soft silhouette cylinders (1650 m, 1900 m). `U.uSink.value = 1` lowers them, as the moon film does. |
| Lookout drop | `height2(LOOKOUTS[1].x, LOOKOUTS[1].z)` vs `height2` at the edge: the land falls about 7 m over the last 11 m at arch/moon/dark (not at the spit). The horse's hard stop is still 3.6 m inside the edge. |
| Settle after a film | `src/settle.js`: after each transformation the director waits up to 4 s for the film's own fades, then resets a zero-strength `U.uTint` to (1,1,1,0), `S.skyV` to 0.0065 and `S.drift.uRise` to 0. `app.state` stays `'vision'` during that wait. |
| resetTest | Load it with `new Promise(r=>{const s=document.createElement('script');s.src='reset.js';s.onload=()=>r(1);document.head.appendChild(s)})`, without calling `clean()` first (it removes `#hint`, which resetTest touches). Then e.g. `resetTest(Object.keys(FILMS),[[-1.2,-5,0],[LOOKOUTS[1].x,LOOKOUTS[1].z,LOOKOUTS[1].yaw],[LOOKOUTS[2].x,LOOKOUTS[2].z,LOOKOUTS[2].yaw]])`. Round 2 run: 39 of 39 clean. |
| Rim trees | `S.forest.spots` are the obstacles (firs taller than 1.5 m). The total count is `S.forest.mesh.children.reduce((a,m)=>a+m.count,0)` (263). |
| Good outside views | `cam(x,y,z,lx,ly,lz,f)` as in `S.shot(...)` above: `(-230,45,-200)` to `(-10,-30,-40)` (whole island, waterfall); `(-170,-50,-280)` to `(0,-60,0)` (underside from below the rim); `(-60,-40,-200)` to `(-20,-50,-120)` f 50 (close: beds, roots, spray); `(-120,20,-80)` to `(-200,0,-160)` f 50 (the small island with its waterfall). |

## Round 3 additions

| Thing | Where / how |
|---|---|
| Spurs at the lookouts | The moon and dark lookouts stand on short spurs (9 m out, about 10 m wide at the tip). `LOOKOUTS[i].edge` is the rim radius at the spur's tip; `x,z` is 4.8 m inside it. The spur is part of `rimR` and `height2`, so the rim stop covers it. Walk the horse along the spur and off its flanks: it must stop. My check: never closer than 3.4 m radially / 2.7 m true distance to the edge. |
| Lookout views | `lookout('moon');go(.1)`, `lookout('dark');go(.1)`, `lookout('arch');go(.1)`. Straight behind: `lookout('moon',6.6,0);go(.1)`. |
| Glide frames | `glideAt(t);go(.05)` for t = 0 .. 9.39. Check 4.2 to 5.6 s (the spur crossing) for clipping. |
| Sky mood at a lookout | `mood(2);lookout('moon');go(.1)` (moods 0..3). |
| Small islands | `ISLES` (8): `fall` (near, with a waterfall, -112 deg), `arch` (a stone arch on it), `lone` (one great tree), the spire (no trees, `deep: 6.5`), `dark` (the dark horse's island, `horse` = where it would stand). |
| Under-rim parts hidden from inside | `S.isle.under` (underside, keels, roots, wisps) are not drawn when the camera is more than 14 m inside the rim and 0 to 12 m above the ground (the lip hides them). Any outside camera shows them. |
| Rim trees | 276 firs (`S.forest.mesh.children.reduce((a,m)=>a+m.count,0)`). |
| Good outside views (round 3) | `cam(-230,45,-200,-10,-30,-40)` whole island; `cam(-170,-50,-280,0,-60,0)` underside, waterfall; `cam(260,-20,120,0,-50,0)` underside from the east; `cam(-60,-150,-160,0,-60,0,55)` from just above the cloud looking up at the keels; `cam(-85.7*1.3,-25,-142.6*1.3,-85.7,-8,-142.6,50)` the moon spur and its buttress from outside; `cam(-120,20,-80,-200,0,-160,50)` the spit and waterfall. Views from below the cloud sea (y < -165) look through the cloud's underside and are not meant to be seen. |

`cam` is not a page function: define it after load as `window.cam=(x,y,z,lx,ly,lz,f)=>{S.shot(()=>({p:new TH.Vector3(x,y,z),l:new TH.Vector3(lx,ly,lz),f:f||46,sway:0}),0);return go(.1)}`.

## Round 4 changes (read these first)

| Thing | Where / how |
|---|---|
| Glide path | `glideAt(t);go(.05)`. New keyframes: 0 low over the cloud (south-east), 2.4 nearer, under the island's edge, 4.3 level with the lip 58 m out from the dark lookout's spur (a little to its side), 5.4 13 m out and 11 m up, above the lip, 6.4 sinking over the meadow (8.5 m up), 7.4 at 5 m, 8.5 beside the horse at 3.6 m, 9.4 on the horse's camera. Check 4.0 to 6.0 s: the camera must never be under the turf or inside the lip. |
| Moon lookout | `lookout('moon');go(.1)` now frames the moon (upper right) with the horse below it over the cloud sea. `lookout('moon',6.6,0)` is still the plain straight-behind view (no moon turn). |
| Small islands moved | `ISLES` heights and two angles changed: near island with its waterfall `ISLES[0]` at -100 deg, y 30 (about (-246, 30, -43)); `ISLES[1]` at -126 deg, y 90; arch isle y 16; `ISLES[4]` y 38; spire y 62; dark isle y 16 (`ISLES[7].horse` follows). The old view `cam(-120,20,-80,-200,0,-160,50)` no longer points at the near island: use `cam(-150,40,-10,-246,20,-43,50)`. |
| Dark isle material | The dark horse's island uses its own rock material (define `DIM`): darker and hazier than the other islands. `ISLES.find(s=>s.dark).mesh.material.defines.DIM === 1`. |
| Cloud banks | `S.mist.layers2[1]` (banks) now fade with march distance and at grazing angles. To check there are no streaks at the cloud horizon: `cam(-170,-50,-280,0,-60,0)` and look at the left half around y 250 to 300 (960x540). |
| Meadow boulders | Their own material with a moonlit rim (`RIM` define 1.6 in `solid()` in `src/props.js`). Check `glideAt(8.5);go(.05)` or the rim views: no black blobs. |
| Rim trees | Denser clumps; count with `S.forest.mesh.children.reduce((a,m)=>a+m.count,0)`. The three lookouts and the cove stay open. |
| Waterfall mist plume | Visible from `cam(-170,-50,-280,0,-60,0)` and from `waterfallView()`: the ribbon widens and ends in a mist veil down to about 140 m below the lip. |
