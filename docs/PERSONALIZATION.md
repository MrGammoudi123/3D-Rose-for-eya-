# Personalisation guide

Words, dates and colours live in **`src/content/loveLetter.ts`**. After editing run `npm run build`.

## Read this before giving it to her

`quotes` holds only the conversation lines you supplied. **Everything else is narration**: either the lines from
your brief, or new editorial lines written for this build. Please check these new ones and change anything you
would not say:

| Where | New line |
|---|---|
| Secrets of roses 3–7 | `chapters[2…6].secretMessage` (roses 1 and 2 use your text) |
| Opening button | "Emess el 7arf" |
| Shop notebook | "Cher cahier, / nhar men nharat bech / n7ellou el beb m3a b3adhna…" (`shop.notebook`) |
| Plain days without a memory | "Nhar zeyed m3ak.", "Dhaw sghir, ama mte3na.", "Warda jdida fel jnina." |
| Small hints and buttons | `ui`, `butterfly.playHint`, `moon.hint`, `mirror.inspect`, … |

Also check: quote dates and the "Eya" attribution in `quotes` were taken from your brief. Quotes whose speaker
or date you did not give have neither. `streams` uses the message counts as visual weight only; the four small
words with `n: 200–260` are a visual choice, not data.

## Where to change things

| What | Where |
|---|---|
| Names | `sender`, `recipient` (also `mirror.crystal`, `streams`, `shop.calculator`, `finale`) |
| Relationship date / hour / zone | `startDate`, `startTime` (`null` = 00:00, hour unknown), `timeZone` |
| Messages per rose | `chapters[n].narration` |
| Secrets | `chapters[n].secretMessage` (`""` removes it) |
| Rose colours / shape | `chapters[n].palette`, `seed`, `bloomStage` |
| Butterfly colours and wing words | `butterfly.colors`, `butterfly.wingWords` |
| Dated memories on day-lights | add `date: "YYYY-MM-DD"` to an entry in `quotes` |
| Memory bubbles, dew words, petal words | `bubbles`, `dewWords`, `petalWords` |
| Moon words and constellation | `moon.hidden`, `moon.constellation` (letters available: I h e b E y a ♡; add strokes in `worlds/lake.ts` for others) |
| Shop sign, notebook, receipt | `shop.*` |
| Mirror fragments | `mirror.fragments` (six), `mirror.crystal` (letters E, Y, A; add shapes in `worlds/mirror.ts`) |
| Declaration, ribbon | `finale.*` |
| Secret letter and delay | `secretLetter.*` — keep the first letters of the three lines spelling **E Y A** |
| Unwritten rose | `unwritten.*` |

**Chapter order.** The words of a chapter move with its entry, but each set piece (butterfly birth, heart, lake,
shop, mirror, lights) is a block in `src/story/script.ts`, in that order. To reorder, reorder both.

**Audio.** The score and effects are synthesised in `src/audio/score.ts`. There are no voice recordings and no
microphone use. The mute choice is remembered on the device.
