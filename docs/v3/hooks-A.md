# Track A test hooks (floating island)

Everything here exists only in dev mode (`window.__DEV`, i.e. `test/app.html` loaded through `test/cap.py`). All functions are on `window`. After any hook that moves the camera, call `go(.05)` (or `go(.1)`) before the screenshot so the frame is rendered.

## Opening glide

| Hook | What it does |
|---|---|
| `glideAt(t)` | Puts the camera where the first-visit glide is at `t` seconds (0 to `GLIDE.full` = 9.4) and freezes it there. Returns the glide length. Keyframes (round 2): 0 out over the cloud, 2.6 by the waterfall, 3.9 along the spit, 5.1 over the lip by the moon lookout, 6.4 and 7.6 over the meadow and pond, 8.6 beside the horse, 9.4 on the horse's camera. |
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
| `lookout('arch' | 'moon' | 'dark', back=6.6)` | Stands the horse at that lookout facing out, camera behind it at `back` metres (arch: 10). The camera pitch is 0.13 (a little down) at moon and dark so the cloud sea shows below the grass line; 0.02 at the arch. |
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
