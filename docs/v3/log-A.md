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
