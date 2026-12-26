# A Garden Written for You · V2 — A Garden That Remembers

A 3D love letter from Iheb to Eya, since 1 June 2026. Built on the V1 repository.

> *"ena warda w enty farachaa"* — Eya is the rose. Iheb is the butterfly.

## Open it

* **Gift / offline:** open `dist/index.html` (one self-contained file, no server, no internet).
* **Develop:**

```sh
npm install
npm run dev                      # live preview  (?scene=1…9 jumps to a chapter, dev only)
npm run build                    # dist/index.html
node --test tests/time.test.mjs  # calendar and timezone tests
node tests/e2e.mjs chromium      # or webkit — needs: npx playwright install --with-deps chromium webkit
node scripts/screenshots.mjs     # stills into deliverables/screenshots
node scripts/record.mjs          # highlight film (needs ffmpeg or `npm i --no-save ffmpeg-static`)
node scripts/package.mjs         # source ZIP + standalone HTML into deliverables/
```

URL switches: `?q=low|medium|high` quality, `?reduced` less motion, `?film` hands-free without UI,
`?fallback` the 2D version.

## The journey

first letter → seed → **7 roses** (the day we began · the butterfly is born · Hubyy & 7obiii · the same moon ·
Maktabetna · the mirror · more every day, with one light per day and a live counter) → the **unwritten rose** →
the bouquet and declaration → a **secret letter** ~10 s later → free exploration.

*Spoiler — do not tell her about the letter.*

Three ways to live it: at her own pace (buttons and touch), `khalliha temchi` (plays by itself), and
free exploration afterwards (`❀ El jnina`: revisit anything, real Tunis-time sky, photo mode,
collected memories, her own written flower).

## Publishing and privacy

No backend, analytics, external request or permission. Progress and her written flowers stay in
`localStorage` on her device and are **not** sent to Iheb. **Anyone who receives the file or a hosted link can
read every message in its source**, so prefer sending the file directly. To host it, upload `dist/` to any static
host *behind server-side access control*. A public repository also publishes these words. Nothing has been
deployed or pushed by this work.

## Documents

[Changelog](docs/CHANGELOG.md) · [Technical report](docs/TECHNICAL_REPORT.md) ·
[Test report](docs/TEST_REPORT.md) · [Personalisation](docs/PERSONALIZATION.md) ·
[Licences](docs/THIRD_PARTY_LICENSES.md)
