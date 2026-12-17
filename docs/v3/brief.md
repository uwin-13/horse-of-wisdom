# Brief for Horse of Wisdom v3 (as given by the owner)

The web page "Dario's Horse": one white horse in a moonlit meadow, drawn live in three.js. The owner wants to link to it from their website as a finished, beautiful thing. The best part is the majestic horse, the scenery, and how calm it is. Protect that in every decision. Pick the calmer, more beautiful option.

## A. Floating island
* Make it obvious that this is an island floating above a sea of clouds.
* Give it a real underside: layered rock narrowing as it goes down, hanging roots and moss, a few loose rocks drifting below. No flat sides, no visible triangles.
* Let the pond spill over the edge as a thin waterfall that turns to mist.
* Remove the near mountain ring, which looks crude. In its place, put five to eight small floating islands at different distances, plus one faint, distant range that is mostly haze.
* Thicken the trees along most of the rim, in natural clumps. Leave three open lookouts where the lip drops and you can see over the edge: the arch, one facing the moon, and one facing the dark horse's island (section F).
* Open with a slow 8 to 10 second glide from outside the island, down past the edge, to the horse. Any click or key skips it. Skip it for reduced motion, and shorten it for return visits.

## B. Controls on a computer
* WASD and mouse must both work and hand over cleanly. Whichever was used last on purpose is in charge. A small nudge of the mouse must never take over from the keys: require a click or a clear movement after the keys are released.
* W goes away from the camera, S comes toward it, A and D turn. Tap or hold briefly to walk, keep holding to trot, Shift to gallop. Arrows do the same.
* While using the keys, dragging the mouse still looks around.
* Pressing any movement key starts leading the horse. No click needed first.
* First hint on a computer: "Click the horse, or use WASD". Phones keep the tap hint.

## C. The horse lies down
* After about 30 seconds with no input from the player, the horse lies down. This counts whether it was being led or left alone. It may graze during those 30 seconds, but it must not wander off as the timer ends.
* The movement must look like a real horse: sniff the ground, fold the front legs, lower the hindquarters, settle onto the chest with the legs tucked. Allow 4 to 6 seconds. Then slow breathing, ear flicks, an occasional look around, and the head slowly drooping.
* Any movement input or Wisdom makes it get up, front legs first, in under 3 seconds, and then do what was asked. Looking around with the camera doesn't wake it.
* Grass presses flat under the body. The mane, tail and shadow must sit correctly. No legs through the body or the ground.
* First look for a lying-down clip with a CC0 licence that fits this skeleton. If there isn't one, author the poses on the existing bones.

## D. Sound and music
* Cut the wind, leaves and grass rustle by 30%: multiply those gains by 0.7, including gusts. Leave hooves, water, crickets and the owl alone.
* Replace the music (currently six chords repeating every 78 seconds, with random bells that sometimes clash with the chord beneath).
* Write a slow generated piece: soft felt piano or harp, warm low strings, long silences. Use a few short melodic phrases that return in changed forms, so it feels composed and not random. Notes must fit the current chord.
* Let it react. It thins out while the horse rests, opens up at the rim, and swells during a transformation.
* No obvious repeat within 10 minutes, no sharp attacks, no clipping.

## E. Wisdom button and quotes
Button
* Replace the grey pill with a small glowing moon or ring of stars that breathes slowly, with "Wisdom" in fine lettering beneath it.
* On press, its light travels to the horse and the transformation begins.
* It still needs to be readable, at least 44 px, and usable by keyboard and screen reader.

Quote text
* Use a larger, more elegant serif. The words gather out of points of starlight.
* Dim the sky softly behind the words, so they stay readable over trees, the moon or mountains.
* The quote stays until the player clicks, moves the horse, or presses Wisdom again.

The quotes themselves
* Keep all 44, including the ones about horses. Add at least 110 more, for a total of 150 or more.
* From philosophers, poets, novelists and artists, from many centuries and parts of the world. No one person gets more than five in total.
* The bar: would a thoughtful person stop and think about this for a minute? Strange, precise, unsettling or beautiful. Reject motivational lines, greeting-card lines, and anything seen on posters.
* Good places to look: Weil, Kierkegaard, Wittgenstein, Nagarjuna, Dōgen, Arendt, Murdoch, Cioran, Ibn Arabi; Dickinson, Rilke, Blake, Pessoa, Bashō, Tagore; Borges, Woolf, Dostoevsky, Kafka, Melville, Lispector; the letters, notebooks and interviews of Van Gogh, Klee, Leonardo, Agnes Martin, Cézanne and Tarkovsky.
* Each under 30 words. From a poem, a line or two at most. No song lyrics.
* Every quote must be real. A separate fact-checker finds each one in the original work or a scholarly source, not a quote website. Record work, section, translator and source link in `docs/quote-sources.md`. If it can't be traced, drop it. Check the existing 44 the same way, correct wrong wording, replace one only if fake. Paraphrases keep the "after" label.
* Tag quotes by theme and match them to the transformation that just played (eclipse: death or time; still water: the self; herd: memory). Don't repeat one until the rest have been shown, and remember that between visits.

## F. Three secrets (never explained on the page; documented only in docs/v3-log.md; each has a test-mode-only switch)
1. The butterfly (after Zhuangzi). Now and then a pale, faintly glowing butterfly lands on the resting horse. Click it and you become the butterfly: the camera follows it, the mouse or WASD flies it, and the horse wanders on its own. Land on the horse, or press Esc, to return. The first return shows the Zhuangzi butterfly quote.
2. The leap off the edge. Gallop straight at a lookout and keep going, and the horse jumps. A long, quiet fall through cloud, stars all around, then the meadow appears below and it lands softly near where the game starts. Walking or trotting at the edge still stops safely. It must never feel like the horse dies: no panic, no impact.
3. The dark horse. Rarely, a black horse stands on a distant island, perfectly still, facing you. About one visit in five, only after a few minutes. Seen only from its lookout. Look away for a while and it may be gone. Never reachable, never mentioned.

## G. Ready for the owner's website
* Remove the `<claude-share>` element, its styles and the `claude:search` tag.
* `site/` works as a plain static folder at any path, with no requests to Claude.
* Favicon, description, share tags with a beautiful 1200x630 picture from the scene; one clearly marked place for the final web address.
* Photo mode: press P to hide the interface, and again to save a picture.
* Host the fonts in the folder instead of loading them from Google.

## What graders look at
* Moving things need frame sequences, not single pictures. Lying down and getting up: at least 12 frames from the side and from the front.
* Island: every rim direction, the lookouts, the opening glide, all four sky moods, ten random spots.
* Quote text: longest and shortest quotes over the brightest and busiest backgrounds, desktop and phone sizes.
* Sound: at least 10 minutes rendered offline; loudness, clipping, repetition and note clashes checked with numbers.

## Checks that must pass
* `npm run build` works, no browser console errors.
* `test/real_input.py` passes with mouse and touch, and with reduced motion. Tests for WASD, key/mouse handover, the 30 second timer.
* `test/reset.js` clean for all thirteen transformations, started from standing, led and lying down, and from near the new edge. Also after the leap and the butterfly.
* The horse can't fall off, get stuck or walk through anything, apart from the deliberate leap. `marathon` for at least 20 minutes of game time.
* Every quote has an entry in `docs/quote-sources.md`; a script confirms count, length limit and five-per-person limit.
* Speed: start view, rim and fir wood no more than 10% slower than baseline (no GPU here: SwiftShader proxy only).

Pass mark: every grader score 8 or higher and every check passing. Up to 6 rounds per item, 10 for lying down. Never lower the bar.
