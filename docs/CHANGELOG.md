# V1 → V2

## Kept
Parametric petals written with real letters · SDF glyph atlas · sentences lifting off petals · camera director ·
procedural score · Africa/Tunis counter · one-light-per-day · single-file offline build · 2D fallback.

## Story
| V1 | V2 |
|---|---|
| 6 roses + 1 unfinished bud | 7 story roses + a separate white, translucent unwritten rose |
| Draft narration | Your script in Tunisian Arabizi, authentic quotes kept apart and dated |
| — | The butterfly, born from "farachaa", present from rose 2 onward |
| — | Two typography streams → heart → petals |
| — | Moonlit lake, stationery shop, magical mirror with crystal EYA, secret letter with the E-Y-A acrostic |
| Optional voice recording | Removed (no voice anywhere) |

## Interaction
Butterfly follows the finger and lands near it · petals dip on landing · wind also moves petal surfaces ·
touchable words, water, shop objects, crystal fragments · memory bubbles · dew drops · memory collection ·
her own letter-flower · photo mode with PNG export · real-time Tunis sky · saved progress and mute choice.

## Graphics
Procedural bump-mapped veins and satin sheen · dew lenses · satin ribbon with hem and lettering · thicker stems ·
planar reflections · caustics · mist and light shafts · crystal with dispersion · ACES filmic grade ·
depth of field on the crystal · PCF soft shadows in the shop.

## Engineering
Hardcoded six-rose indexes replaced by `chapters.length` · set pieces built on demand and disposed on exit ·
end-to-end suite rewritten.

## Removed from V1
`?film` offline audio/film exporter and its scripts (replaced by `scripts/record.mjs`, which captures picture
only) · the golden date particle cloud (the date now sits in the first rose's heart) · word-shell and
"drifting letters" chapter effects that belonged to the old six chapters.
