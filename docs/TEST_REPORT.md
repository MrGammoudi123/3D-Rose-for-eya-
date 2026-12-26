# Test report

## Environments
| Environment | What it is | Result |
|---|---|---|
| Chromium (Playwright), Linux | headless, **software rendering (SwiftShader)**, emulated viewports, mouse input | 39 passed, 0 failed |
| WebKit (Playwright), Linux | headless software build, **not Safari** on an iPhone or Mac | 39 passed, 0 failed |
| `node --test tests/time.test.mjs` | calendar / Africa-Tunis logic | 8 passed, 0 failed |
| `tsc --noEmit`, `vite build` | types and production build | pass |

The app is loaded from `file://` and every non-file request is blocked and counted.

**WebKit stability, read this:** the first WebKit run on the final build crashed the page during the automatic playthrough (16 passed, 23 failed, the failures cascading from the crash). A second run of the same build finished with 39 passed, 0 failed. An earlier build (before the shop props were merged) passed 38/38. The cause of the crash was not established (the test machine has under 2 GB of RAM and renders on the CPU). Treat iPhone/Safari behaviour as unverified and try it on a real device.

## Not tested
* **No physical device**: no Galaxy A52, no other Android, no iPhone, no in-app browser (WhatsApp, Messenger, Instagram).
* **No real GPU**, no Firefox, no Safari.
* **Frame rate is unmeasured.** The 60 / 30–60 FPS targets are unverified.
* **Sound has not been heard by anyone.** Only that the audio engine starts, mutes and is not duplicated.
* Real multi-touch (pinch), tilt, and the share sheet. Touch was driven as pointer/mouse events.
* Very long-term use (years of day-lights) beyond the unit tests for dates.

**Please play it once on her kind of phone, with sound, before giving it to her.**

## Results
| Check | Chromium | WebKit | Note |
|---|---|---|---|
| opening starts in the dark with the three lines | pass | pass |  |
| touching the letter plants the seed and grows rose 1 | pass | pass |  |
| tapping the floating letter itself also starts the story and the sound | pass | pass |  |
| closing a secret keeps what she already opened in the shop | pass | pass |  |
| automatic mode plays the whole story to the declaration and the secret letter | pass | pass | 380s of story time, no input |
| secret letter: the three first letters spell EYA | pass | pass |  |
| interactive mode can be completed with the on-screen buttons alone | pass | pass | 27 button presses |
| butterfly is born from letters in rose 2 and stays for every later chapter | pass | pass |  |
| butterfly follows a slow mouse and lands near a resting finger | pass | pass | 15 px from fingertip |
| landing bends the petal | pass | pass |  |
| all seven story roses are reachable and each has a discoverable secret | pass | pass |  |
| press and hold on a rose opens its secret | pass | pass |  |
| typography streams form a heart; words can be touched | pass | pass |  |
| water answers a touch and the constellation completes | pass | pass |  |
| stationery shop: six objects work by touch and by button | pass | pass |  |
| the shop stays within a phone-sized draw budget | pass | pass | 155 draw calls |
| calculator text and receipt are the approved ones | pass | pass |  |
| mirror opens by touch; all six fragments are touchable; crystal EYA appears | pass | pass |  |
| counter and memory lights follow the Africa/Tunis calendar | pass | pass | 209 lights |
| unwritten rose stays closed and the butterfly folds its wings on it | pass | pass |  |
| final bouquet holds all seven roses, the unwritten one and the ribbon | pass | pass |  |
| secret letter appears about 10 s after the declaration | pass | pass |  |
| free exploration: revisit roses and set pieces | pass | pass |  |
| real-time garden and personal letter flower | pass | pass |  |
| progress and mute preference survive a reload | pass | pass |  |
| photo mode exports real PNGs in portrait and landscape | pass | pass | 864x1152 1152x864 |
| sound starts on a gesture and replays never duplicate the engine | pass | pass | AudioContext running (not listened to) |
| repeated replays of the set pieces do not leak GPU resources | pass | pass | geometries 145→145, textures 9→9 |
| layout 1920x1080: text and buttons on screen without overlap | pass | pass |  |
| layout 1366x768: text and buttons on screen without overlap | pass | pass |  |
| layout 360x800: text and buttons on screen without overlap | pass | pass |  |
| layout 390x844: text and buttons on screen without overlap | pass | pass |  |
| layout 412x915: text and buttons on screen without overlap | pass | pass |  |
| layout 768x1024: text and buttons on screen without overlap | pass | pass |  |
| layout 844x390: text and buttons on screen without overlap | pass | pass |  |
| reduced motion: story is navigable | pass | pass |  |
| without WebGL the fallback tells the complete story | pass | pass |  |
| no external requests | pass | pass |  |
| no runtime or shader errors | pass | pass |  |

## Measurements (same machine, software rendering, 390×844, medium tier)
Frame milliseconds are CPU rasterisation and only comparable with each other; they are **not** device frame rates.

| Scene | V1 draw calls / triangles / ms | V2 draw calls / triangles / ms |
|---|---|---|
| single rose | 28 / 41k / 836 | 28 / 44k / 886 |
| bouquet | 90 / 179k / 1287 | 150 / 245k / 1534 |
| heart | — | 56 / 18k / 209 |
| moonlit lake | — | 119 / 84k / 694 |
| stationery shop | — | 275 / 120k / 317 (1,635 calls before props were merged) |
| mirror | — | 105 / 109k / 246 |

JavaScript time per simulation step stayed around 0.1 ms; heap about 35 MB (V1 40 MB). Build: one HTML file, about 1.2 MB.
The V2 bouquet is measurably heavier than V1 (two more roses, dew, satin ribbon); it is the scene to watch on a phone.

## Problems found while testing and visual review, and fixed
Rose 7's secret could not be opened · tapping the floating letter directly did not start sound · closing a secret
rebuilt the shop · scheduled actions leaked across scene jumps · the lake stayed loaded under rose 5 · camera flew
through a rose during the moon transition · shop door hid the counter · buttons covered narration · unwritten rose
looked like a dotted ball · overexposed moon and letter paper · short-landscape overflow · 1,635 draw calls in the shop.

## Known limitations
* The crystal refracts a synthetic environment, not the scene behind it; caustics are on the water only.
* "Normal mapping" is procedural bump on petals and water; there are no normal or roughness textures.
* Ambient occlusion is analytic, not screen-space; soft shadows exist only in the shop.
* From far away, petals still look finely dotted on low-density screens (inherited from V1's rim letters).
* The miniature figures and props are simple geometric shapes.
* Wind moves petals and lettering, not leaf surfaces.
* The demo video is silent, 390×844 at 12 fps, a highlight cut captured frame by frame (not real-time).
* The exact starting hour is unknown; the counter uses 00:00 Africa/Tunis.
* Everything is readable by anyone who has the file or link.
