# Personalization guide

Everything Eya reads lives in **one file**: `src/content/loveLetter.ts`.

```sh
npm install          # once
npm run dev          # live preview while you write
npm run build        # produces dist/index.html — the whole gift in one file
```

While `npm run dev` is running you can jump straight to a scene: `http://localhost:5173/?scene=3`
(1 = the date, 2–6 = the other roses, 7 = bouquet, 8 = unwritten rose, 9 = finale).
This shortcut does not exist in the built gift, and there are no editing tools in it.

## Before you give it to her — please read this

Only three facts were treated as true: **Iheb**, **Eya**, and **1 June 2026**. Everything else is a
**draft written in your voice**. Read every line aloud and change anything you would not say.
In particular, these lines were added beyond your brief:

| Where | Draft line |
|---|---|
| Secret, rose 2 | "Koll 7aja sghira fik, 3andha blasa kbira 3andi." |
| Secret, rose 5 | "Ma n7ebekch bech tjawbi b 7atta chay. N7ebek bark ta9rah, w ta3ref." |
| Hint under the bud | "Mes il warda" |
| Lights surprise | "Kol dhaw sghir houni… nhar men 7keyetna. / Ghodwa, bech tal9ay wa7ed zeyed." |
| Chapter titles | "Nhar elli bdina", "El 7ajet el sghar", "Tabsimtek", "Wa9telli netwa7chek", "Enti 3andi", "Elli mazel" |
| Words in falling petals | enti, dima, ghalya, n7ebek, m3ak, Eya |

## What to change

| You want to change | Edit |
|---|---|
| Messages | `chapters[n].messages` (one array item = one quiet step) |
| Hidden messages | `chapters[n].secretMessage` — `""` removes the secret and its golden pulse |
| Real memories / her small habits | `chapters[n].personalMemories: ["…", "…"]` — shown after that chapter's messages; empty arrays are invisible |
| Chapter titles | `chapters[n].title` |
| Names | `sender`, `recipient`, `signature`, `finale.names` (the opening shape is built from `recipient`) |
| Start date | `startDate` (`YYYY-MM-DD`). Also update the dates written in `chapters[0].messages` and `finale.date` |
| Start hour | `startTime: "21:30"`. **`null` means the counter starts at 00:00 Tunis time. That is only a reference point, not a confirmed hour.** |
| Flower colours | `chapters[n].palette` → `deep` (shadow), `mid` (body), `light`, `edge` (rim) |
| Flower shape / opening | `seed` (any integer gives a different rose), `bloomStage` 0 (bud) → 1 (open) |
| Finale | `finale.*`, `counterHeading`, `daysOfLight` |
| Ribbon / falling petal words | `ribbonWords`, `petalWords` |

The petals are written with each chapter's own words, so new text automatically changes the flowers.
Very long messages wrap, but keep a chapter under about **180 characters** (or 3–4 short lines)
so it stays comfortable on a small phone, then check it in a narrow window.

## Your voice, or your own music

```ts
import voice from "../assets/voice.m4a";   // your real recording, placed in src/assets/
// …
optionalVoiceRecording: voice,             // plays when your signature appears (if sound is on)
optionalMusic: null,                       // or an imported track you have the right to use
```

The file is embedded into `dist/index.html`. Nothing is ever synthesised to imitate your voice.
Note: the exported film uses the built-in score only.

## Re-making the film after edits

```sh
npm run build
FFMPEG=/path/to/ffmpeg node scripts/export-film.mjs eya-garden-vertical.mp4 --res=720
# or resumable:  sh scripts/render-segments.sh ./film-work
```

You can also just open `dist/index.html?film` and screen-record it on your phone.

## Privacy and hosting

`dist/index.html` is a single static file. It makes no network requests, has no analytics and asks for
no permissions.

* **Simplest and most private:** send the file itself (or the ZIP) and open it in a browser.
  Some messaging apps preview HTML files without running JavaScript; if so, open it in Chrome or Safari.
* **A link:** Netlify, Vercel, Cloudflare Pages or GitHub Pages all work: upload `dist/`.
  **Anyone with the URL can read every message, including the secrets, from the page source.**
  The page asks search engines not to index it (`noindex`), which is a request, not protection.
* **A private link:** use real server-side access control (Cloudflare Access with her e-mail address,
  Netlify/Vercel password or SSO protection where your plan includes it). A password checked in
  JavaScript would *not* protect the text, so none is included.
* A public GitHub repository would publish the messages too. Keep the repository private.
