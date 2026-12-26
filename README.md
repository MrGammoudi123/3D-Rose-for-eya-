# A Garden Written for You

A 3D love letter from Iheb to Eya. Every rose is written out of the words of its chapter.
Since 1 June 2026.

```sh
npm install
npm run dev                 # preview
npm run build               # dist/index.html (self-contained)
node --test tests/time.test.mjs
node tests/e2e.mjs chromium # or webkit   (npx playwright install chromium webkit)
node scripts/screenshots.mjs
node scripts/export-film.mjs film.mp4 --res=720
```

* Edit the words: `src/content/loveLetter.ts` → see [docs/PERSONALIZATION.md](docs/PERSONALIZATION.md)
* What was tested, measured and not tested: [docs/TEST_REPORT.md](docs/TEST_REPORT.md)
* Licences: [docs/THIRD_PARTY_LICENSES.md](docs/THIRD_PARTY_LICENSES.md)

## How she experiences it

A single **E** in the dark → her name, made of small letters → the date falls into a golden seed →
a stem grows and the first rose writes itself → five more chapters → the roses gather into a bouquet
tied with a ribbon of their names → a seventh bud that is deliberately unfinished → *Eya, n7ebek.* →
a signature and a live counter.

Touch: tap "Kammel" (or the night sky) to turn the page · drag to look around · pinch/scroll to lean in ·
press and hold a pulsing rose for its secret · touch a falling petal, the ribbon or the bud.

*Spoiler — do not tell her:* after the signature, one small golden light appears for **every day** since
1 June, arranged like the seeds of a flower. Today's pulses. Touch one to see its date. Each time she
comes back there are more.

## Structure

```
src/content/loveLetter.ts   all words, dates, colours
src/core/                   Experience (engine), cameraDirector, time
src/story/script.ts         scenes, beats and the film cut
src/garden/                 petal surface (TS + GLSL), rose, stem/leaves
src/typography/             SDF glyph atlas, word clouds, letters-to-sentence flight
src/shaders/  src/render/   GLSL, bloom/grade pass
src/scene/  src/audio/      atmosphere, ribbon, lights · original procedural score
src/fallback/               2D canvas version for devices without WebGL2
```

Technique in brief: each petal is a parametric surface evaluated identically on CPU and GPU. Letters are
instanced quads with a runtime SDF atlas, laid out in rows by arc length so they read as text in close-up.
When a sentence opens, matching letters start from real petal positions, fly in screen space and land on
the exact boxes of the DOM text, which then takes over for crisp reading.
