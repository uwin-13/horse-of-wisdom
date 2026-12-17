# v3 log

Decisions made without asking, rounds and scores per item, and the secrets. Newest at the bottom of each section.

## Setup
- Work branch `v3`. Pushed copy for safekeeping: `claude/cool-maxwell-wpyz5h` (the only branch this cloud session may push to). Nothing pushed to `main`, nothing deployed.
- No graphics card in the build machine (no /dev/dri). Everything is rendered with SwiftShader on the CPU. Speed comparisons are SwiftShader render times per frame, a relative proxy only, not real GPU numbers.
- Baseline (before any change): `docs/v3/baseline/*.jpg`, made by `test/baseline.sh`. SwiftShader 960x540: start 595 ms/frame, fir wood 718 ms, rim (north-west) 513 ms.

## Decisions
- Quote fact-checking needs the original texts, and the default network blocked them. A personal cloud environment "horse-of-wisdom" was created that allows 20 named public-domain and scholarly text sites (Gutenberg, Wikisource, archive.org, Stanford Encyclopedia, Van Gogh letters, Perseus, ctext.org and others). Fact-checkers download the source with curl and search the text itself; quote websites are never accepted as proof.

## Rounds and scores
- **E, quotes (research and fact-check):** 6 taste rounds (limit 6). Final, from a fresh blind grader: whole set 7/10 (below the bar), added lines alone 8/10, the 44 original lines alone 5/10. The originals are kept as the owner asked and reworded only where the source differed. 151 quotes from 103 people; 136 verified in downloaded source text, 7 on a scholarly snippet, 4 paraphrases ("after"), and 4 original lines not traced (Weil "attention", Gongsun Long, Mbiti, Kierkegaard "backwards") because their print sources are not reachable from here. Not fake, so kept, and marked in docs/quote-sources.md. Remaining weak added lines named by the last grader: Tagore lamp, Dōgen one side, Browne flame, Kabir moon, Tanizaki shadows, Beethoven pipe, Whitman silence, Katha Upanishad sun. They were not cut, because that would take the total under 150.

## Secrets (do not put these on the page)
