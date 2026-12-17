# v3 log

Decisions made without asking, rounds and scores per item, and the secrets. Newest at the bottom of each section.

## Setup
- Work branch `v3`. Pushed copy for safekeeping: `claude/cool-maxwell-wpyz5h` (the only branch this cloud session may push to). Nothing pushed to `main`, nothing deployed.
- No graphics card in the build machine (no /dev/dri). Everything is rendered with SwiftShader on the CPU. Speed comparisons are SwiftShader render times per frame, a relative proxy only, not real GPU numbers.
- Baseline (before any change): `docs/v3/baseline/*.jpg`, made by `test/baseline.sh`. SwiftShader 960x540: start 595 ms/frame, fir wood 718 ms, rim (north-west) 513 ms.

## Decisions
- Quote fact-checking needs the original texts, and the default network blocked them. A personal cloud environment "horse-of-wisdom" was created that allows 20 named public-domain and scholarly text sites (Gutenberg, Wikisource, archive.org, Stanford Encyclopedia, Van Gogh letters, Perseus, ctext.org and others). Fact-checkers download the source with curl and search the text itself; quote websites are never accepted as proof.

## Rounds and scores

## Secrets (do not put these on the page)
