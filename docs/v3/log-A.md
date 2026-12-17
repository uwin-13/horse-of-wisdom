# Track A: floating island (log)

## Round 1

What was built (section A of the brief):

- **Underside** (`src/island.js`, `side(a, d)`): the land's last ground ring (`rimR + EDGE`, `EDGE = 3` in `src/world.js`) is the first ring of a rock mass that narrows into a point 105 to 180 m below, with great buttresses and gullies (smooth ridged noise, periodic round the island so there is no seam), lobes that grow into hanging spires toward the bottom, harder beds standing out as ledges here and there, and vertical flutes. 600 x 150 vertices in 16 culled sectors, smooth normals, plus per-pixel crags, so there are no flat sides or visible triangles. Shading: layered, streaked rock, moss on what faces up near the top, dark beneath, a faint cool light from the cloud sea below, dissolving into the cloud near its foot.
- **Roots and moss** hang from the sod in clumps (640 instanced strips, swaying slowly); far away they fade into the rock so they never read as a fence.
- **Loose rocks**: 10 small mossy stones drift slowly (bob and turn) beside the underside.
- **Cloud sea** moved down from -13 m to `SEA = -165` (`src/world.js`), no hole in the middle, brighter moonlit billows, less haze so you see cloud over the edge.
- **Near mountain ring removed.** The far ring stays as one range sunk 95 m lower and much hazier (haze 0.76): a faint line, mostly haze.
- **Eight small islands** (`ISLES` in `src/island.js`) at 230 to 640 m, at heights from -36 to +58 m, sizes 6 to 30 m, with a few firs each. One (`dark: 1`) is the dark horse's island, 240 m out from the dark lookout, a little to the left of straight out so the horse at the lookout doesn't hide it; `ISLES[..].horse` is where the dark horse would stand, facing the lookout.
- **The brook and the waterfall.** The pond now has an outflow: a brook carved into `height()` (one shape of the land for GPU and feet), from the pond's north-west shore (-31, -44) along a gentle meander to a spit of land at -165 degrees, under the moon, where it pours off the tip as a thin waterfall that widens, thins and turns to mist about 60 to 90 m down, with a few slow spray clouds. The brook bed and banks are a fine strip of their own (the coarse ground rings give way there), so the channel has no jagged triangles; the water is dark with moving ripples and moon glints. The horse wades through it (`L.wet`).
- **Why a spit and not a cove:** I first cut a cove for the waterfall. On a convex island, and even from the shoulders of a cove, the edge in front of you hides everything below the lip, so the fall could never be seen from walkable ground (checked numerically along the whole rim). A short spit (`COVE`, `depth: -26` in `src/glsl.js`) sticks out instead: from the rim beside it (between the spit and the arch) you see the water arc off the tip and fall into the cloud, with the moon above. `waterfallView()` shows that spot. The spit is walkable and open (no trees, lip lowered); the rim stop works on its steep flanks too (`rimIn()` in `src/glsl.js` turns the radial margin into a true distance from the edge).
- **Rim trees**: firs now stand all round the rim in natural clumps (40 clumps of 3 to 13 trees plus a loose line along the edge, about 290 trees instead of 240 only in the south and west), thick toward the edge. They keep clear of the three lookouts, the spit, the brook and the path. The old wood's draws from the shared random numbers are replayed so that everything placed after it (props, stones, reeds) stays exactly where it was.
- **Three lookouts** (`LOOKOUTS` in `src/glsl.js`): `arch` (the arch, north), `moon` (-149 degrees, facing the moon at -158), `dark` (52 degrees, south-east, facing the dark horse's island). At each the lip falls away and the land leans gently down to the edge over the last 25 m (`lookK()` in `height()`), so from behind the horse you look over the edge at the cloud sea.
- **Opening glide** (`src/glide.js`): 9.4 s on the first visit, from out over the cloud sea north-west of the island (the waterfall and underside in view), down past the edge near the moon lookout, across the meadow past the pond, curling round to settle exactly on the horse's own camera. The title fades at 5.6 s. Return visits (localStorage) get a 3.6 s glide from just above and behind the horse. Reduced motion: no glide, 1.5 s title as before. Any click or key skips it: from far out by a soft 0.4 s dip through dark and back (a 200 m rush in 1.8 s felt anything but calm), from close by with a short glide. The page is interactive when the glide ends or is skipped.
- **Hooks** for the tester: see `docs/v3/hooks-A.md` (`glideAt`, `glidePlay`, `mood`, `lookout`, `waterfallView`, `LOOKOUTS`, `ISLES`).

Choices, and why:

- The cloud sea far below (-165) rather than at -74: with the cloud higher, the island's foot was in it and it looked like it rose out of the cloud, not floated above it.
- Brook water is mostly dark with sharp moon glints: a brighter reflection made it read as a pale path across the meadow.
- The past-the-rim strip of ground is shaded dark, as turf rolling over into rock: lit, it formed a pale band round the whole island from the air.
- Islands are hazier than the meadow (air 0.0036) so they sit at different depths; the one in the start view floats high above the horizon to the left of the moon.

Checks:

- `npm run build` clean; no console errors in dev (`test/cap.py`) or on the shipped page (first visit, return visit, skipped, reduced motion).
- `test/reset.js` for wings, mirror and gallop from the start and from the moon lookout: clean, except wings at the moon lookout, which falls back to another transformation and leaves `uTint` 1,1,1,0 -> 0.34,0.78,0.64,0 (alpha 0, so invisible). The same happens on the baseline build at the same spot, so it is not new.
- Speed (SwiftShader, 960x540; the machine is shared with other tracks, so numbers move by 10% or more from run to run; compared against the baseline build run straight after, same load), min of 5 batches, ms/frame start / fir wood / rim:
  - base 545/596/519 vs mine 584/570/515; base 556/636/540 vs mine 631/616/544 (start over the 10% line in that run).
  - Then the underside, roots, stones, brook and waterfall were hidden from the pond's mirror pass, like the ground they hang from (the mirror never showed them). After that: base 627/710/535 vs mine 609/617/514; base 711/699/614 vs mine 663/683/612. All three views are now level with or under the base.
  - Official baseline in the brief: 595/718/513.

## Round 2

Fixes for the grader's and tester's notes, in the order they were raised.

- **Cloud sea** (`src/clouds.js`, new; `mistSea` and `SEA` moved there, `src/world.js` re-exports them). The flat marbled plane is gone. The sea is now ray-marched heaped cloud: each pixel's ray enters the layer's top (`SEA`) and steps down through 46 m of heaps (12 steps, 3 bisection steps, a fixed per-pixel dither against banding) until it meets a heap, so near heaps hide far ones and round tops stand against the haze. The moon lights the sides that face it, the folds between heaps are dark, there is a glow toward the moon, and it all fades into the horizon's haze. Above it a broken layer of loose banks (`SEA + 66`, 150 to 950 m out) gives the drop its depth when you look over the edge. Two thin sheets of wisps sit round the island's foot (`SEA + 26`, `SEA + 44`), and the rock passes through them. The rock fades into cloud at its foot with a ragged line.
- **Pink fog slab removed.** It was the old range's inner skirt, which hung down to -235 m through the cloud. The range itself is gone.
- **Far range** (`range()` in `src/clouds.js`, still `S.hills`): two soft silhouettes on open cylinders 1650 and 1900 m out. Each ridge line is smooth noise round the horizon, lower under the moon, with a soft top edge 10 to 30 m deep and a foot that fades into the cloud. The colour is the horizon haze, a touch darker, with a faint moonlit side, so there are no facets and no crisp peaks. `uSink` (moon film) still lowers it. The camera's far plane went from 1600 to 2600 m (`src/stage.js`) so the range and the sea's far edge are drawn.
- **Underside** (`side()`, `bed()` in `src/island.js`): the rock is now laid down in beds 6 to 16 m thick (`BEDS`). Each bed starts with a shelf that faces up (moss holds there), stands as a face, and is undercut at its foot, so the next bed begins further in. The beds tilt and wander, and each is broken into jointed blocks that stand out by different amounts, with a few deep clefts. Great buttresses still turn with depth and break into a crown of spires at the foot. The mesh has 210 rings (was 150). Shading: grain in 3D noise (no more stretched stripes round the island), cracks, a different tone per bed, iron-stained patches, darkness under each undercut, moss on shelves, and a cool rim light plus a glow from the cloud below, so the shadow side is never flat black.
- **Roots and moss**: 1300 strands (was 640), in curtains 2 to 7 m wide, hanging from the sod and from the undercuts of the first three beds. Roots are 1.5 to 14 m long, lighter and wider, and moss tufts are greener.
- **Loose rocks**: 11 rounded boulders, noise-displaced with flatter mossy tops, 1.2 to 8 m across. Each has 6 to 30 roots of its own trailing below, and they still drift and turn.
- **Waterfall**: a bright foam lip at the spit, streaked water that widens (to about 12 m at 80 m down), thins and breaks into ropes. 160 spray drops fall in the lower half, and 70 soft mist puffs grow, drift down and dissolve 70 to 105 m down, well above the cloud sea. The fall's foot is no longer a flat semi-transparent band.
- **Inverted silhouette in waterfall/1**: it was the old range's double-sided mesh seen from the spit. It went with the range.
- **Small islands** (`isleGeo()`): the same beds and blocks at their own scale. Each has its own depth, belly (round or pointed), break-up at the foot and lean, so no two share a shape. Firs stand in a clump with one taller tree. The tops are moonlit turf, there is a stronger rim light, and haze fades them with distance. The nearest island (`ISLES[0]`, `fall: 1`) has its own thread of waterfall.
- **The dark horse's island**: brought in to 185 m and up to y = 3, R 10, so from its lookout it sits right of the horse just above the cloud. It is a rocky, beaded little island with one tall fir behind where the dark horse would stand. `ISLES[..].horse` is still exported.
- **Lookouts**: at the three lookouts (not the spit) the land now falls away: 1.5 m over the last 11 m, then 5.5 m more from 4 m inside the edge to 2.5 m past it (`height()` in `src/glsl.js`, so the feet and shaders agree). Grass is shorter there. From behind the horse you see the cloud sea and the banks below the grass line. The horse still cannot pass 3.6 m inside the edge (`rimIn` in `src/lead.js`, unchanged). The `lookout()` hook now pitches the camera down slightly (0.13) at the moon and dark lookouts.
- **Rim trees** (`forest()` in `src/world.js`): a walk round the rim puts a clump every 8 to 24 m, with gaps of open turf where a slow noise says so. Each clump has 3 to 10 trees: two tall ones (9 to 15 m), mixed younger ones, saplings at the skirts, and 1 to 3 knee-high firs as undergrowth. That makes 263 firs in all (was 290 in rings and a line). Saplings and undergrowth (under 1.5 m) are not obstacles for the horse.
- **Opening glide** (`src/glide.js`): new path and timing. The camera goes out over the cloud toward the waterfall (0 to 2.6 s), along the spit with the roots, spray and foam close by (2.6 to 3.9 s), up over the lip just beside the moon lookout with the firs going by (3.9 to 5.1 s), low over the meadow past the pond (5.1 to 7.6 s), and round to the horse (9.4 s). The time-to-path mapping is a monotone cubic through the keyframes, so speed is smooth and it already moves in the first second. Return visit and skip behaviour are unchanged.
- **Tester's resetTest diffs** (`src/settle.js`, new; two lines in `src/main.js`): when a transformation ends, the director now waits (at most 4 s) for the fades that the film started to finish. It then puts back a zero-strength tint to (1,1,1,0), the sky speed to exactly 0.0065 and the drifting seeds' rise to 0. All 13 films at the start, the moon lookout and the dark lookout now print `clean` (39 of 39). `wings` at a lookout still falls back to another film, as on the baseline, but leaves nothing behind.

Choices, and why:

- I ray-marched the sea rather than stacking sheets. It is one pass, and only where the sea is on screen (not in the start view), and only a marched heightfield gives round tops that hide what lies behind them.
- The far range is a painted silhouette and not a mesh. Asked for "mostly haze, no facets", a soft-edged band at 1.7 to 1.9 km is all the eye can read there, and it costs almost nothing.
- I left the spit's lip as it was (no extra drop), so the brook and the waterfall's lip stay where they were.
- **Skipping the glide with a key**: `test/glide_skip.py 640 360 key` showed the page became interactive 21 s after the skip, on the round 1 build too. The Space that skipped the glide also went on to ask for Wisdom, so a transformation played. The skip listener now swallows the key it uses (capture phase, `stopImmediatePropagation`). Mouse, key: interactive 0.1 s after the skip.

Speed (SwiftShader 960x540, best of 4 batches of 4 frames, base = c7db888 build run alternately with mine under the same load, 3 pairs), ms/frame start / fir wood / rim7:
- base 575/663/594, mine 637/588/550; base 660/652/570, mine 574/585/505; base 640/616/541, mine 587/567/507.
- Mine is level with or faster than the base in every view on average (start 599 vs 625, fir wood 580 vs 644, rim 521 vs 568). The rim firs were cut to 263 (a fir costs the same vertices whatever its size), the roots to 1300 strands of 6 segments.

Not yet done / next round:
- In the glide's lip crossing (about 4 to 5 s), the firs going by are only glimpsed. From close up, the sod lip at the spit reads as a thick dark roll.
- The small island's waterfall is a hairline from far away.

## Round 3

Fixes for the grader's notes, in the order they were raised. (The work was done in two sittings; the first one's changes were still uncommitted and are part of this round.)

- **Dark band over the horizon.** It was not the far range (hiding the range left it in place): it was the sky between the cloud sea's far edge and the pink airglow, which the old near mountains used to hide, plus cirrus foreshortened into a strip. The sky now carries a pale line of haze just over the horizon (`src/sky.js`, only computed below 16 degrees), the cirrus thins away near the horizon, and the far range is fainter (darkness 0.16/0.13 of the haze, opacity 0.30/0.34) and lower, so the "darker rounded hill" in its middle is gone.
- **Cloud sea speckle.** The finest heap noise fades out with distance (no sparkle on far tops), the per-pixel dither is smaller (0.22), one more bisection step, gentler lit/dark contrast. The island casts a soft moonlit shadow on the sea and the banks below it (`shadow` in `heaps()`).
- **Wisps round the underside**: 34 slow, soft, moonlit cloud puffs drift between the rock and the sea, so the two belong together.
- **Island top from outside**: the meadow is a little brighter and less hazed when the camera is out over the cloud (`oc` in the ground shader), so the meadow, pond and trees read. The strip of ground past the rim (where the turf rolls over) was a pale band from outside ("a layer of cake"): it is now dark turf with less haze, and it drops less steeply (`h -= q*.6+q*q*.12` past the rim in `height()`, was `q*1.1+q*q*.2`), so the sod band is about half as thick. The moonlit steep rock just inside the rim is half as bright.
- **Pale line between the sod and the rock**: the rock's first ring stood 0.9% outside the ground's last ring (a thin shelf that caught the light). The profile is now normalised so the two rings meet exactly.
- **Underside shape** (`side()` in `src/island.js`): no longer a symmetric cone. The mass has two profiles (a broad body that ends at a different depth all round, and a long keel it narrows to), it leans (its deepest point, `KEEL`, sits under the south-west, 150 m down), it is undercut below the sod in places so the lip overhangs, seven chunks are broken out of it (`CHUNKS`), and three lesser keels hang from it. The beds are 3 to 22 m thick, tilted (they dip to the north-east), and in many places show no step. Buttresses and relief are 3D noise in space (no more fins converging on one point). The keel ends in a rounded foot, not a needle (`k2` profile). Lobes near the bottom are half as strong (they made star-shaped "artichoke" sections from below), and blocks on the small islands stand out less (they made saw-tooth silhouettes).
- **Rock close up**: a finer layer of 3D grain and bump within 45 m, no stretched noise, moss in soft gradients that follows the shelves and is grey-green, not paint green. Rim light is kept off the top 4 to 16 m (it drew a bright line along the lip).
- **Roots and moss**: roots are thicker (0.10 to 0.30 m at the sod), taper to a point and drape; moss tufts are narrower, ragged and taper.
- **Loose rocks**: broken shards of the same rock (a sphere cut by 9 random planes, flat broken top, drawn-out foot), not pills. Twelve more drift far out in the haze all round, so most headings have something floating in them.
- **Waterfall**: worn stones at the lip either side of the outflow and one in it, so the brook spills over rock and not out of a slot. The ribbon sways, is narrower (about 6 m at 80 m down, was 12), breaks into ropes and fades out by 30 to 78 m; mist puffs are ragged, rotating, drift outward and thin with height (opacity 0.10, was 0.20); 200 spray drops; 46 foam drops make a spray halo at the lip.
- **Small islands** (`ISLES`): different silhouettes and roles: the near one with its waterfall (moved to -112 degrees, out of the outside view where it read as a green slab), one far and high beside the moon, one with a little stone arch, a far broad wooded one, a rocky spire (no trees, 6.5 deep), one with a single great tree (framed by the arch on the rim), and the dark horse's island. Far islands fade by haze (aerial perspective), not by alpha.
- **Arch**: the veil in the arch is now very faint (sparkles 3.5 times fewer and dimmer, disc at a fifth of its brightness).
- **Lookouts that drop away** (new): the moon and dark lookouts now stand on short **spurs** of land, 9 m long and about 10 m wide at the tip (`spurR()` in `height`'s land, `SPUR` in `src/glsl.js`). The lip of the spur falls about 4 m over its last 5 m; under it the rock runs down as a buttress (`side()` adds the spur, fading over 28 m). The main rim beside the spur keeps its lip (the drop is now only on the spur, `LKS`), so there is no brown bowl round it. The ground's rings are closer together at the spurs (`ringA()` in `src/world.js`, used by the ground and the underside), so the narrow tip has no facets. The arch lookout is unchanged (the arch frames that view).
- **`lookout()` hook**: at moon and dark the camera now stands beside the line behind the horse (default 6.5 m back, 5.5 m to the side) and looks out past it, so the spur's brow and flank and the drop show beside the horse. `lookout(name, back, 0)` gives the old straight-behind view.
- **Rim trees**: clumps of 3 to 13 firs every 7 to 21 m along the rim with gaps of open turf where a slow noise says so, two tall ones per clump, younger ones round them, saplings at the skirts and 0 to 2 knee-high firs as undergrowth: 276 in all (round 2: 263). The layout seed was chosen from three by looking at the eight rim views: with it each rim view has a clump nearby but is not walled in, and most have a lure (an island, the arch, the moon over firs).
- **Opening glide**: new path. In from the south-east low over the cloud with the moon ahead all the way (the sky and its colours turn slowly, no jump), under the island's edge, past the dark horse's island, in along the dark lookout's spur and over its tip with at least 2.5 m clearance (the path is built from `height()`), then low over the meadow (about 3.2 to 3.7 m up, looking ahead, not down) and round to the horse. Keyframes 0, 2.4, 4.3, 5.4, 6.4, 7.4, 8.5, 9.4 s.

Choices, and why:

- **Spurs rather than a steeper lip.** On a convex island the lip always hides what is below it, from wherever you stand inside. Only a part that sticks out lets you see the edge fall away from walkable ground. A short spur at each of the two outward lookouts does that, and the horse standing on its tip with cloud on three sides is the calmest picture of "the edge of the world".
- **Horizon haze line rather than a lighter range.** The band was the sky itself; a soft haze line where the cloud meets the sky is what one sees over a real sea of cloud.
- I kept the arch lookout as it was: the arch is the frame.

Checks:

- `npm run build` clean; no console errors in dev or on the shipped page.
- `test/real_input.py 960 540` with `mouse`, `touch` and `mouse reduced`: all pass, errors [].
- Rim stop at the spurs, the spit and the arch (21 directions x 3 headings x walk/run, led 80 m outward for 9 s): the horse never came closer than 3.4 m (radially) or 2.7 m (true distance) to the edge.
- Speed (SwiftShader 960x540; base = c7db888 build run alternately with mine; the machine is shared with other tracks and single runs move by 15% or more):
  - fir wood and rim: base 671/589, 691/702, 773/611 vs mine 608/545, 642/444, 653/536: both under the base.
  - start (best of 8 batches of 3 frames, 3 pairs): base 528, 575, 854 vs mine 597, 604, 761: mean 652 vs 654, two of the three pairs 5 to 13% over. Far islands' rock skips its fine bump (3 noise lookups) beyond 240 m.

## Round 4

Fixes for the grader's round 3 notes, most visible first.

- **Glide clipping through the lip (4.3 to 5.1 s)**: the path now rises clear of the spur. At 4.3 s the camera is 58 m out and level with the lip (5 m up), at 5.4 s it is 13 m out and 11 m up, then it sinks gently (8.5 m at 20 m inside, 5 m over the meadow, 3.6 m beside the horse). It comes at the dark lookout's spur 0.1 to 0.2 rad from the side, so the spur reads as a headland and not as a V notch, and it stays inside the treeless opening. The look target dips under the lip and then levels out. No frame shows the turf from below or from inside any more (checked at 2.4, 3.4, 3.6, 4.0, 4.3, 4.5, 4.8, 5.0, 5.3, 5.6, 6.0, 6.2, 7.0 s).
- **Buttress pinch under the spurs**: the buttress under each spur now broadens as it goes down (its angular width grows by 1 + d/14 while its reach shrinks), so there is no V-shaped crease beside it. The sod roll-over at the top of the rock is less than half as thick (0.005 of the radius, was 0.012), so the lip no longer sits on a pale bolster.
- **Underside washed flat by fog**: the rock now has a darker, cooler shadow side (ambient 0.19 + 0.22 up, tinted blue) and a brighter moonlit side (2.8 x moon, was 2.4), and seen from out over the cloud its haze is halved (the same `oc` idea the meadow uses). It reads as solid moonlit stone with shadowed folds, not a translucent cut-out.
- **Streaks at the cloud horizon**: they were the loose cloud banks (hiding `S.mist.layers2[1]` removed them), whose short march alternately hits and misses at grazing angles. The banks now fade out with the ray's march distance and at grazing angles, and both the sea and the banks melt into the horizon haze where the march runs out. The streaks in the view from below the rim (`cam(-170,-50,-280,0,-60,0)`) are gone.
- **The lip as one brown band**: the strip where the turf rolls over the rim now changes along the rim: grass hanging over (lit like the turf) in places, raw dark earth in others, grey rock in others, in stretches of about 10 to 30 m.
- **Small islands**: all now float clearly above the meadow's horizon (near one y 30, was 5; arch isle 16, was -12; the one at -58 deg 38, was 18; spire 62, was 6; dark isle 16, was 3). The big far island moved from beside the moon (-138 deg, y 62) to -126 deg, y 90, so it no longer sits cut off at the left of the start view. The near island moved from -112 to -100 deg for the same reason. Every island's underside has four bites broken out of it at its own angles and depths, beds vary more in thickness (no more layer-cake stripes) and the jointed blocks stand out more. The spire is shorter and more broken (deep 5.5, lob 1.5, skew .3), not an ice-cream cone. The far loose shards are fewer (9, was 12) and further out (560 to 1080 m), so fewer little cones crowd the sky.
- **The dark horse's island**: its own material (`DIM`): 0.62 as bright and 1.35 x the haze of the others, so it is quiet and distant.
- **Moon lookout framing**: `lookout('moon')` now turns the camera halfway between the horse and the moon's bearing, level, so the moon sits in the upper right over the cloud sea with the horse below it.
- **Black boulders on the meadow**: the meadow boulders have their own material with a moonlit rim and a little sky fill (`RIM` define in `solid()`, `src/props.js`); the gate wall, arch and stones are unchanged.
- **Waterfall**: the ribbon widens more as it falls (about 12 m at 80 m down, was 7), and the mist now gathers into a plume: 96 puffs (was 56) from 22 m to 140 m down, larger lower down, up to 0.17 opacity at the foot and fading only at 125 to 165 m, so the fall turns into a veil that sinks into the cloud sea.
- **Rim trees**: fewer gaps between clumps and slightly bigger clumps (3 to 15 firs, tall ones 9 to 17 m; 380 firs in all, was 276), so the open lookouts stand out as the deliberate gaps.

Choices, and why:

- I approached the spur from the side rather than raising the whole glide: head-on, any spur with a lowered tip looks like a notch; from three-quarters it looks like a headland.
- I did not add broadleaf trees to the rim: each tree has a fixed vertex cost and the rim view was already the closest to the 10% limit. Firs only, in denser clumps.
- I left the plain rim views (rim1, rim3) without a visible drop: on a convex island the lip always hides the drop from 20 m inside; the three lookouts are where the drop shows. Lowering the whole lip would make the edge feel unsafe and change every rim view.

Not yet done / next round:

- The main keel and the lesser keels seen from straight below still have regular ridges.
- The roots are still single strands (not branching clusters); the moss curtains are unchanged.

Speed (SwiftShader 960x540, best of 3 batches of 3 frames; base = c7db888 build, r3 = round 3 build, run alternately under the same load), ms/frame start / fir wood / rim7:
  - pair 1: base 569/608/492, r3 561/598/488, mine 582/629/503 (+2%, +3%, +2% over base).
  - pair 2: base 563/598/517, r3 578/605/483, mine 556/590/487 (all under base).
  - Within 10% of the base in every view. (A single `test/baseline.sh` run during other tracks' load gave 617/655/568.)

Checks:

- `npm run build` clean; no console errors in dev (`test/cap.py`) or on the shipped page.
- `test/real_input.py 640 360 mouse`: passes, errors [] (the machine was loaded by other tracks, so the run was slow but complete).
- `height()`, `rimR()` and `src/lead.js` are unchanged this round, so the rim stop is as in round 3.

## Round 5

Fixes for the grader's round 4 notes.

- **Rock that reads as stone, not marble or plastic**: the marble veins were the isolines of a 3D noise; the cracks now come from a noise stretched 13 times in height, so they run up and down as joints. Thin layers of stone (a noise 20 times finer in height than across) show in every bed, also from 300 to 700 m. The bump on the normals is about half as strong (it lit like wet plastic) and the broad light/dark swirl of the albedo is flatter.
- **Fan-pleated keels**: two causes. (1) The jointed blocks and the clefts were laid out by angle (50 to 90 per turn), so they narrowed into slivers where the mass narrows; they are now laid out in space (`BLK()`: cells 7 to 14 m across, a bed or half a bed high, with sharp joints), so the keel breaks into blocks of the same size as the walls above. The small islands' and lesser keels' blocks are laid out the same way. (2) The 600 columns of the underside converge into slim facets at the keel, which lit as pleats: below 35 m (fully by 95 m) the main underside is lit with the broad keel's own normal (define `MAIN`), and the grain gives the relief. The ridged gullies fade out where the mass is narrower than 80 m.
- **Strata in rings**: the beds' depth now wanders by up to 9 m in space (26 m patches), and where a bed shows a step is decided by a noise in space, so ledges break off and start again instead of running round as terraces.
- **Moss**: green-grey moss on every shelf that faces up, down to about 100 m (it was almost black and only near the top).
- **Roots**: 2200 strands (was 1300) in denser curtains (6 to 28 per cluster, 2 to 9 m wide), 1.2 to 16 m long, of very different thickness; each is shaded as a round strand (light down its middle), not as a flat plank. None hang in front of the waterfall.
- **The lip band**: how far the sod hangs down over the rock now changes along the rim (1.2 to 7 m, noise at two scales), and the ground's lip strip shows hanging turf more often and bare earth less (earth past 0.5 to 0.6 of its noise, rock past 0.66 to 0.76).
- **The meadow from outside**: seen from out over the cloud, the ground is shaded by the moon on its slopes (0.55 to 1.65), so the hills show.
- **Cloud sea**: moonlit tops are brighter (0.95 x lit squared, was 0.62, plus a silver top that fades by 900 m), the folds between heaps darker and deeper (ambient occlusion exponent 1.15, was 0.8). The island's shadow on the cloud is darker (0.55, was 0.42) and wider.
- **Waterfall**: the sheet parts into strands as it falls (a slow noise across it, full from 22 m down); white water at the lip (70 foam drops, bigger) and at three places where it strikes the rock (9, 21, 38 m down, 60 drops).
- **Small islands**: the near one with the waterfall is shallower and more broken; the one at -58 degrees is now wide and shallow with a small pool on top and a smaller twin beside it (lower, two firs); the one with the great tree is tall and slim. The far loose shards are fewer (5, was 9), larger (6 to 11 m), rounder (flattened to 0.7) and nearer (520 to 900 m), so none reads as a black chip.
- **Rim trees**: about one clump in five grows round an old giant (1.55 x), some are young (0.72 x); girth varies from 0.64 to 0.90 of the height; firs within 6.5 m of the edge lean out over it by 0.10 to 0.24 rad. The layout (positions) is unchanged: the variety comes from a hash of each tree's position, not from the shared random numbers.
- **Opening glide**: the camera now crosses the lip high (15 m up at 58 m out, 19 m up at 13 m out, 12.5 m 20 m inside), looking down onto the lip and the meadow, and from 5.4 s it looks at the horse, so the white horse far off on the meadow draws the eye in. The final frames (8.55, 9.0, 9.39 s) settle on the horse's own camera with no jump.

Choices, and why:

- I lit the narrow keel with a broad normal rather than rebuilding the underside's mesh: the same look, no new geometry, no speed cost.
- I did not lift the moonlight on the whole meadow: the start view and the four moods were judged calm and beautiful as they are; a global lift would change them all. The outside view gets its own relief shading instead.
- The glide passes over the lip rather than beside it: from above, the turf, the drop and the cloud read at once; a close pass beside the lip always showed its cut.

Speed (SwiftShader 960x540, `test/baseline.sh`, run alternately with the round 4 build under the same load), ms/frame start / fir wood / rim7: pair 1 round 4 614/629/534, mine 615/627/503; pair 2 round 4 721/930/576 (a load spike from other tracks), mine 626/625/526. Not slower than round 4, and within 10% of the baseline (595/718/513) in the quieter runs.

`test/real_input.py 640 360 mouse`: passes, errors [].

Checks: `npm run build` clean; no console errors (`test/cap.py`); `height()`, `rimR()` and `src/lead.js` unchanged, so the rim stop is as in round 3.

## Round 6

Fixes for the grader's round 5 notes, the underside and the outside views first (they dominate the outside pictures and the middle of the glide).

- **A clear gap of air under the island**: the cloud sea is 60 m lower (`SEA` -225, was -165, in `src/clouds.js`; the banks and wisps move with it). The lesser keels and the new crags are cut short so their tips stay at least about 50 m above the cloud tops. The waterfall's mist now ends well above the cloud.
- **Level strata instead of marble swirls**: the beds hardly tilt any more (tilt .025/-.018, was .10/-.07) and wander only 2 m (was 7 to 9 m), so ledges run level. The rock's colour is now laid in level layers: beds 5.3 m thick of buff or slate (a hash per bed, so thickness and tone vary), thin 1.6 m layers inside them, and dark partings between some of them that come and go along each face (noise) and fade out where they would be finer than a pixel (`fwidth`). The broad 3D light/dark swirl is much flatter. Ledges show on more of the faces and stand out further (amplitude .10 to .40 of the bed, was .06 to .32). The rim (Fresnel) light on the main underside is less than half as strong, so it no longer looks glossy.
- **Keels broken into crags**: each lesser keel and the main keel has a cluster of up to four smaller crags hanging from it, each of its own length, lean and shape (`isleGeo` with high `lob`), so no keel reads as one smooth cone.
- **Loose rocks**: the planar cuts are blended with a soft maximum (p-norm 7) and the shape is pushed about by noise at three scales, so there are no flat facets or hard edges; their tops are less truncated, the foot less drawn out. The worn stones at the brook's lip use the same shape.
- **Roots**: thicker (0.09 to 0.43 m at the top, tapering), in fewer, wider, less regular clusters; each wanders and tangles (two frequencies), and about half end in a soft tuft of moss (wider, green).
- **Waterfall**: the sheet is wider at the lip (2.7 m) and widens faster; a faint moonlit glint runs down the water. The 200 bright spray dots are now soft, slowly drifting veils of spray that grow as they fall (no glitter), the lip foam is softer, and the mist plume starts at 10 m (was 22 m), is denser lower down and glows faintly in the moonlight. Fourteen worn, mossy rocks are set into the cove's wall either side of and just below the lip, so the water spills through a notch in rock, not off a smooth wall.
- **Far range**: three ridges (1450, 1700, 1950 m) instead of two, the far ones more violet and fainter, with ridged peaks and a soft moonlit crest on the side toward the moon. It shows clearly from outside and from the lookouts and gives the horizon back some of the baseline's grandeur, but stays haze.
- **Small islands**: the far high one has a broken crag standing on it, the broad wooded one a ring of old standing stones (one fallen short), the great tree on the lone isle leans. The pool on the twin's island is now dark water with the sky and the moon in it (small ripples, shadowed edge) instead of a pale disc.
- **Rim firs**: a moonlit rim on the upper boughs (stronger when you look toward the moon), so a wall of firs is no longer flat black. Layout unchanged.
- **The meadow from outside**: a fine grain of grass tone (three noise scales) when seen from out over the cloud, instead of broad flat blotches.

Choices, and why:

- I lowered the cloud rather than raising the island: raising it would move every view of the meadow and the horse; lowering the sea only adds air under the rock, and the lookouts look further down, which is calmer.
- I did not move the far shards, the glide path or the rim-tree layout this round: they were judged calm, and the last round should not risk the start view or the lookouts.
- Not done: the horse is still not visible from the glide's 6th frame; the rim band from outside is still fairly even; the further-back lookout shots are as before.

Speed (SwiftShader 960x540, best of 3 batches of 3 frames, run alternately with the round 5 build under the same load), start / fir wood / rim7: round 5 599/609/505 and 633/616/502; mine 603/606/508 and 596/618/522. Same as round 5 and within 10% of the baseline (595/718/513). (A single `test/baseline.sh` run during heavy load from other tracks gave 677/623/621; the alternated runs are the fair comparison.)

Checks: `npm run build` clean; no console errors (`test/cap.py`); `height()`, `rimR()` and `src/lead.js` unchanged, so the rim stop is as in round 3.
- `test/real_input.py 640 360 mouse`: passes, errors [].
