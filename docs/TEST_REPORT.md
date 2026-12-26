# Test report

## Environments — what was and was not tested

| Environment | Kind | Status |
|---|---|---|
| Chromium 161 headless, Linux, **SwiftShader** (CPU rendering) | software rendering, emulated viewports and touch | full end-to-end suite |
| WebKit (Playwright build), Linux | software/headless, **not** Safari on an iPhone | scene smoke test, reduced motion, fallback |
| Physical Android phone / iPhone / in-app browsers (WhatsApp, Messenger, Instagram) | real devices | **NOT TESTED** |
| Real GPU desktop, Firefox, Safari on macOS | — | **NOT TESTED** |
| Audio by ear | — | **NOT TESTED** (state, mute and offline render verified by code; nobody has listened to it) |

**Please open it on your own phone, with sound, before giving it to her.**

## How to repeat

```sh
npm run build
node --test tests/time.test.mjs
node tests/e2e.mjs chromium
node tests/e2e.mjs webkit
```
Raw results: `docs/results-chromium.json`, `docs/results-webkit.json`.

## Functional checks

@@RESULTS@@

## Visual checks (by inspecting real screenshots)

Sizes inspected: 320×568, 390×844, 844×390, 1366×768 (screenshots in `deliverables/screenshots/`).
The automated clipping/overlap check ran at 320×568 and 390×844.
360×800, 375×812, 412×915, 768×1024 and 1920×1080 were **not individually inspected**.

* Roses read as roses from above, three-quarter and macro views, with a layered spiral centre.
* Macro view shows readable words written along the petals.
* Sentences visibly lift off the flower and settle into crisp type.
* The bouquet has uneven heights and depth; the seventh bud stays closed and unfinished.
* Honest weak spots: at 1× pixel density, petals seen from far away look finely dotted rather than
  lettered; letters on the back of an open petal are not visible; a few dithered pixels can be seen on
  dimmed background flowers; the stems are simpler than the flower heads.

## Performance (measured)

These were measured with **CPU software rendering**, so frame rates say nothing about a phone or a GPU:
about 1.5–3 fps in SwiftShader at 390×844, measured while a video render shared the two CPU cores.
**The 60 / 45–60 / 30 fps targets are therefore unverified.**

What does carry over to real hardware:

@@PERF@@

* Build: single file `dist/index.html`, @@SIZE@@ including fonts. No other requests.
* Replaying the whole story three times does not increase GPU geometries or textures.
* Cost to watch on weak phones: each petal letter evaluates the petal surface in the vertex shader.
  The app lowers pixel ratio, then letter count (letters grow to keep coverage), then drops bloom when
  frames stay slow. `?q=low`, `?q=medium`, `?q=high` force a tier.
* The adaptive steps were exercised by the slow renderer but not tuned on a real device.

## Problems found during testing, and fixed

* The name "Eya" was too faint and sparse; the date touched the screen edges.
* The macro shot was not close enough; then letters waiting to attach crowded the lens.
* The smile rose and the hidden-message view were overexposed.
* A CSS class collision turned the hidden message a muddy gold.
* The unwritten bud was lost among the large roses.
* "Famma sirr" overlapped messages on 320 px and 390 px screens.
* Closing message collided with the date in short landscape.
* Earlier roses competed with the text in landscape.
* Small rim letters aliased into a halftone edge when seen from afar.
* Medium/low tiers drew more letters in the finale than intended.

## Remaining limitations

* The exact starting hour is unknown; the counter uses 00:00 Africa/Tunis (configurable).
* The film was rendered on a 720×1280 canvas and upscaled to 1080×1920 to fit the CPU-only render time.
  On a machine with more time or a GPU use `--res=1080`.
* The film shows one line per middle chapter and no live counter, by design.
* The 2D fallback is deliberately simpler: flat-shaded letter roses, no sound, no secrets ritual.
* Progress (visited chapters) is not saved between visits.
* Anyone who has a publicly hosted link can read the messages from the source (see PERSONALIZATION.md).
