# v4 log

The owner's requests, what changed, and the grades from each check round (1 to 10, pass mark 8, as in `quality-bar.md`).

| Request | Change | Grade |
|---|---|---|
| Name | "Dario's Horse" is now "Horse of Wisdom" (title, share tags, heading, photo file name). | done |
| Text made of starlight, Times New Roman style, the same everywhere | One serif for all text: "Times New Roman", then Tinos (same letter widths, OFL). `src/quotefx.js` samples the real letter shapes. Stars fly in and settle on the strokes, the sharp letters light up under them, and a few stars stay and twinkle. Used for the title and the quotes. The Wisdom button uses the same font and forms from its stars when it first shows. | round 1: 7 (stars that stayed did not show on white letters). Round 2: 8 |
| Mountains back; waterfall on one side, mountains on the other | One snowy range rises from the cloud sea from 0° round the east and south to the west. The north (moon, arch, waterfall) stays open. The range sinks into the cloud at both ends. | agent: 7.5. Own review: 6.5 from the ground (too tall, a wall of needles, none in the opening view). After lower peaks and an earlier start: 8 |
| Gallop first, then truly random | The first transformation is always the star gallop. The shuffle used `rnd()`, which is seeded (seed 7), so the order was the same on every visit. It now uses `Math.random`. | done, tested |
| Computer: WASD only, mouse looks | W A S D relative to the camera, Shift gallops, holding trots. A mouse drag only turns the view. A click on the horse greets it. Walking back toward the camera holds the camera still, and big turns swing round faster. | round 1: S made the horse circle. Fixed |
| Phone: lead with the finger, faster when further | A one-finger drag from any point leads. Further means walk, trot, gallop. A faint ring and a star show the drag, and the light in the meadow shows the way. Two fingers turn and pinch. | tested |
| Polish | The horse grazes on its own after 4 s with no input. One-time hint on how to gallop. The opening hint fades. Esc clears a quote. The attribution wraps evenly on phones. A code review found 5 bugs (pinch then lift galloped, held keys died after a flight, ghost stars from a second quote, title stars that could run for ever, a stale hint); all are fixed, two have regression checks. | done |

Checks at the end: `controls.js` 21/21, `real.mjs` mouse 9/9 and touch 7/7 with no page errors, `lie.js` as before, `reset.js` clean for all 13 transformations from two spots, `marathon(5)` with no errors and the gallop first.
