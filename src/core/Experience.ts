/** The engine: scene graph, clock, layout, interaction and UI state. Story lives in story/script.ts */
import * as THREE from "three";
import { loveLetter } from "../content/loveLetter";
import { buildAtlas, FONT_FAMILY, type GlyphAtlas } from "../typography/atlas";
import { Rose, type Uniforms } from "../garden/rose";
import { staticGlyphMesh } from "../garden/stem";
import { shapeGeometry, wordShellGeometry, WordCloud } from "../typography/wordCloud";
import { TextStage } from "../typography/textStage";
import { background, DayLights, DriftingPetals, dust, farLetters, goldenThread, ribbon, Trail } from "../scene/atmosphere";
import { Post } from "../render/post";
import { CameraDirector, type Shot } from "./cameraDirector";
import { Score } from "../audio/score";
import { elapsedSince, storyDayLabel, zonedInstant } from "./time";
import { buildFilm, buildStory, type FilmStep, type Scene } from "../story/script";

export type Tier = "low" | "medium" | "high";

export interface UIState {
  scene: number;
  beat: number;
  chapter: number; // -1 when not in a chapter
  cta: string | null;
  canBack: boolean;
  sound: boolean;
  auto: boolean;
  paused: boolean;
  secret: "none" | "available" | "open";
  free: boolean;
  focused: number; // rose inspected in free mode, -1 = bouquet
  visited: number;
  reduced: boolean;
  atEnd: boolean;
  started: boolean;
}

export interface Options {
  film?: boolean;
  manual?: boolean;
  tier?: Tier;
  reduced?: boolean;
}

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
export const GARDEN = [V(-10.5, 0, -3), V(-6.3, 0.5, -1), V(-2.1, -0.2, 0), V(2.1, 0.35, -0.5), V(6.3, -0.1, -2), V(10.5, 0.4, -4), V(0.05, -1.25, 1.45)];
const BOUQUET = [V(0, 0.35, 0.8), V(0.12, 2.1, -0.55), V(-1.6, 1.15, -0.1), V(1.65, 1.22, -0.2), V(-1.38, -0.66, 0.4), V(1.45, -0.55, 0.32), V(0.05, -1.3, 1.95)];
const BQ_SCALE = [0.95, 0.82, 0.86, 0.86, 0.82, 0.84, 0.72];
export const TIE = V(0, -3.25, 0);
const BUD_STAGE = V(0.1, -0.45, 4.3);

export function detectTier(): Tier {
  const q = new URLSearchParams(location.search).get("q");
  if (q === "low" || q === "medium" || q === "high") return q;
  const touch = matchMedia("(pointer: coarse)").matches;
  const cores = navigator.hardwareConcurrency || 4;
  const mem = (navigator as { deviceMemory?: number }).deviceMemory ?? 4;
  if (mem <= 2 || (cores <= 4 && mem <= 3)) return "low";
  return touch || cores <= 4 ? "medium" : "high";
}

export class Experience {
  renderer: THREE.WebGLRenderer;
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(35, 1, 0.1, 140);
  director = new CameraDirector();
  atlas!: GlyphAtlas;
  text!: TextStage;
  post: Post;
  roses: Rose[] = [];
  shared: Uniforms;
  bg!: ReturnType<typeof background>;
  gold!: ReturnType<typeof dust>;
  bokeh!: ReturnType<typeof dust>;
  petals!: DriftingPetals;
  ribbon!: ReturnType<typeof ribbon>;
  thread!: ReturnType<typeof goldenThread>;
  days!: DayLights;
  trail!: Trail;
  nameCloud!: WordCloud;
  dateCloud!: WordCloud;
  shells: (WordCloud | null)[] = [];
  bigE!: THREE.Mesh;
  private bigEU!: Uniforms;
  seed!: THREE.Sprite;
  seedTarget = 0;
  score: Score | null = null;
  private media: HTMLAudioElement[] = [];

  story: Scene[] = [];
  sceneIndex = 0;
  beatIndex = 0;
  beatTime = 0;
  time = 0;
  bouquet = 0;
  bouquetTarget = 0;
  budForward = 0;
  budForwardTarget = 0;
  focusExtra = 0;
  warmth = 0;
  warmthTarget = 0;
  visited = new Set<number>();
  free = false;
  focused = -1;
  secretFor = -1;
  auto = false;
  paused = false;
  sound = false;
  started = false;
  reduced = false;
  film: FilmStep[] | null = null;
  filmIndex = 0;
  filmClock = 0;
  filmCues: { t: number; kind: "bell" | "settle" | "rustle" }[] = [];
  private petalsShown = true;

  res = new THREE.Vector2(1, 1);
  private listeners = new Set<(s: UIState) => void>();
  private lastState = "";
  private raf = 0;
  private lastFrame = 0;
  private disposed = false;
  private observer: ResizeObserver;
  private tier: Tier;
  private pixelScale = 1;
  private frames: number[] = [];
  private slowFor = 0;
  private lodBase: number;
  private ring: HTMLDivElement;
  private counterText = "";
  private press: { x: number; y: number; t: number; moved: number; rose: number; fired: boolean; id: number } | null = null;
  private pointers = new Map<number, { x: number; y: number }>();
  private pinch = 0;

  static async create(canvas: HTMLCanvasElement, textRoot: HTMLElement, opts: Options = {}) {
    await Promise.all([
      document.fonts.load(`600 42px "${FONT_FAMILY}"`),
      document.fonts.load(`italic 600 42px "${FONT_FAMILY}"`),
      document.fonts.load(`500 20px "${FONT_FAMILY}"`),
      document.fonts.load(`italic 500 20px "${FONT_FAMILY}"`),
      document.fonts.load(`500 30px "Caveat"`),
    ]).catch(() => undefined);
    return new Experience(canvas, textRoot, opts);
  }

  private constructor(
    private canvas: HTMLCanvasElement,
    private textRoot: HTMLElement,
    opts: Options,
  ) {
    this.tier = opts.tier ?? detectTier();
    this.reduced = opts.reduced ?? false;
    THREE.ColorManagement.enabled = false;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance", alpha: false });
    this.renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
    this.renderer.info.autoReset = false;
    const msaa = new URLSearchParams(location.search).get("msaa");
    this.post = new Post(this.renderer, msaa !== null ? Number(msaa) : this.tier === "high" ? 4 : this.tier === "medium" ? 2 : 0, this.tier !== "low");
    this.lodBase = 1;
    this.atlas = buildAtlas();
    this.shared = {
      uTime: { value: 0 },
      uAtlas: { value: this.atlas.texture },
      uRows: { value: this.atlas.rows },
      uPointer: { value: new THREE.Vector2(9, 9) },
      uPointerStr: { value: 0 },
      uWave: { value: new THREE.Vector3(0, 0, 99) },
      uAspect: { value: 1 },
      uFocus: { value: 10 },
      uMotion: { value: this.reduced ? 0.12 : 1 },
      uPix: { value: 500 },
      uDpr: { value: 1 },
    };
    this.director.reduced = this.reduced;
    this.text = new TextStage(textRoot, this.scene, this.atlas, this.shared, this.res);
    this.text.reduced = this.reduced;
    this.ring = document.createElement("div");
    this.ring.className = "hold-ring";
    textRoot.parentElement!.appendChild(this.ring);
    this.build();
    this.story = buildStory(this);
    this.observer = new ResizeObserver(() => this.resize());
    this.observer.observe(canvas.parentElement!);
    this.resize();
    this.bind();
    this.director.pose = { target: GARDEN[0].clone().add(V(-1.6, 6, 0)), az: 0, el: 0.02, dist: 44, sx: 0, sy: 0 };
    if (opts.film) {
      this.film = buildFilm();
      this.auto = true;
      this.started = true;
      this.text.pace = 1.6;
      this.startFilmStep(0);
    } else this.goto(0, 0);
    this.step(0);
    if (!opts.manual) this.raf = requestAnimationFrame(this.loop);
  }

  /* ───────────────────────── construction ───────────────────────── */

  private build() {
    const L = loveLetter;
    const density = this.tier === "high" ? 1 : this.tier === "medium" ? 0.66 : 0.4;
    const allText = L.chapters.map((c) => c.messages.join(" ")).join(" ");
    this.bg = background(this.shared);
    this.scene.add(this.bg.mesh);
    const far = farLetters(this.shared, this.atlas, allText, this.tier === "low" ? 220 : 520);
    this.scene.add(far);
    this.gold = dust(this.shared, this.tier === "low" ? 260 : 700, 11, 0.06, 0.75, V(40, 14, 16), 0);
    this.bokeh = dust(this.shared, this.tier === "low" ? 18 : 44, 23, 0.75, 0.075, V(46, 16, 10), 1);
    this.bokeh.points.position.z = -9;
    this.scene.add(this.gold.points, this.bokeh.points);

    L.chapters.slice(0, 6).forEach((ch) => {
      const text = [...ch.messages, ...ch.personalMemories, ch.secretMessage, ch.title].filter(Boolean).join(" ");
      this.roses.push(new Rose(this.atlas, this.shared, { seed: ch.seed, palette: ch.palette, bloom: ch.bloomStage, text, density }));
    });
    const u = L.unwrittenRose;
    this.roses.push(
      new Rose(this.atlas, this.shared, { seed: u.seed, palette: u.palette, bloom: 0.28, text: u.messages.join(" "), density: density * 1.1, petals: 22, unfinished: 0.2 }),
    );
    this.roses.forEach((r) => this.scene.add(r.head, r.stem.group));

    const name = L.recipient;
    const c = GARDEN[0].clone().add(V(0, 6, 0));
    const spacing = this.tier === "low" ? 7.6 : 6.2;
    this.nameCloud = new WordCloud(this.shared, shapeGeometry(this.atlas, name, L.openingMessages.join(" "), 5.2, c, spacing * 0.62, 3), "#ffd8e8", "#f3b9a0", 0.16 * (spacing / 6.2));
    this.dateCloud = new WordCloud(this.shared, shapeGeometry(this.atlas, L.finale.date, "1juin2026netfakernaa7na", 5.9, c, spacing * 0.7, 4), "#e9bf83", "#fff0d0", 0.14 * (spacing / 6.2));
    this.scene.add(this.nameCloud.mesh, this.dateCloud.mesh);

    // the very first letter
    this.bigEU = { ...this.shared, uGrow: { value: 1 }, uFade: { value: 0 }, uSize: { value: 2.1 }, uColorA: { value: new THREE.Color("#ffd8e8") }, uColorB: { value: new THREE.Color("#ffe9cf") } };
    this.bigE = staticGlyphMesh([{ p: V(0, 0, 0), t: V(1, 0, 0), n: V(0, 0, 1), cell: this.atlas.index(name[0]), size: 1, tone: 0.4, delay: 0 }], this.bigEU);
    this.bigE.position.copy(c).add(V(-1.55, 0, 0.05));
    this.scene.add(this.bigE);

    const cv = document.createElement("canvas");
    cv.width = cv.height = 64;
    const g = cv.getContext("2d")!;
    const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, "rgba(255,244,214,1)");
    grad.addColorStop(0.18, "rgba(233,191,131,0.75)");
    grad.addColorStop(1, "rgba(233,150,120,0)");
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 64);
    this.seed = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 }));
    this.scene.add(this.seed);

    this.petals = new DriftingPetals(this.tier === "low" ? 9 : 16);
    this.scene.add(this.petals.mesh);
    this.ribbon = ribbon(this.shared, this.atlas, L.ribbonWords, TIE);
    this.scene.add(this.ribbon.mesh);
    const thread = [0, 1, 2, 3, 4, 5].flatMap((i) => {
      const p = GARDEN[i].clone().add(V(0, -2.1, 0.5));
      return i < 5 ? [p, p.clone().lerp(GARDEN[i + 1].clone().add(V(0, -2.1, 0.5)), 0.5).add(V(0, -0.8, 0.6))] : [p];
    });
    this.thread = goldenThread(this.shared, this.atlas, thread, allText);
    this.scene.add(this.thread.mesh);

    const start = zonedInstant(L.startDate, L.startTime, L.timeZone);
    const days = start !== null && Date.now() >= start ? elapsedSince(start, Date.now()).days + 1 : 0;
    this.days = new DayLights(this.shared, days, V(0, 0.7, 0));
    this.scene.add(this.days.points);
    this.trail = new Trail(this.shared, this.atlas, "n7ebek");
    this.scene.add(this.trail.points);
    this.layout();
  }

  /** Words of chapter `i` floating around its rose. */
  shell(i: number): WordCloud {
    let s = this.shells[i];
    if (!s) {
      const text = loveLetter.chapters.map((c) => c.messages.join(" ")).join(" ");
      const geo = wordShellGeometry(this.atlas, text, GARDEN[i], 0.3, this.tier === "low" ? 50 : 100, 9);
      s = new WordCloud(this.shared, geo, "#ffd8e8", "#e9bf83", 0.3);
      s.formSpeed = 0.42;
      this.scene.add(s.mesh);
      this.shells[i] = s;
    }
    return s;
  }

  private layout() {
    const up = V(0, 1, 0);
    const q1 = new THREE.Quaternion(),
      spin = new THREE.Quaternion();
    this.roses.forEach((r, i) => {
      const delay = i === 6 ? 0.3 : i * 0.06;
      let k = THREE.MathUtils.clamp(this.bouquet * 1.36 - delay, 0, 1);
      k = k * k * (3 - 2 * k);
      if (i === 6) k = 1;
      const g = GARDEN[i],
        b = BOUQUET[i];
      r.head.position.lerpVectors(g, b, k);
      r.head.position.y += Math.sin(Math.PI * k) * 1.1;
      r.head.position.y += Math.sin(this.time * 0.55 + i * 1.7) * 0.035 * (this.reduced ? 0 : 1);
      r.head.position.x += Math.sin(this.time * 0.37 + i) * 0.02 * (this.reduced ? 0 : 1);
      let scale = THREE.MathUtils.lerp(1, BQ_SCALE[i], k);
      if (i === 6) {
        const f = this.budForward * this.budForward * (3 - 2 * this.budForward);
        r.head.position.lerp(BUD_STAGE, f);
        scale = THREE.MathUtils.lerp(scale, 0.86, f);
      }
      // the unwritten bud keeps a slender, closed teardrop shape
      if (i === 6) r.head.scale.set(scale * 0.86, scale * 1.2, scale * 0.86);
      else r.head.scale.setScalar(scale);
      const nG = V(0, 0.74, 0.67);
      const nB = b.clone().sub(V(0, -2.2, -1.8)).normalize().multiplyScalar(0.55).add(V(0, 0.18, 0.75)).normalize();
      const n = nG.lerp(nB, k).normalize();
      q1.setFromUnitVectors(up, n);
      spin.setFromAxisAngle(up, i * 1.3);
      r.head.quaternion.copy(q1).multiply(spin);

      const s = r.stem;
      // the bud's stem stays gathered with the others
      s.p0.set(0, -0.13 * scale, 0).applyQuaternion(r.head.quaternion).add(r.head.position);
      s.p1.copy(s.p0).addScaledVector(n, -1.15 * scale);
      const sx = i % 2 ? 0.5 : -0.45;
      const g3 = g.clone().add(V(sx, -3.6, -0.5));
      const b3 = TIE.clone().add(V(-b.x * 0.34, -1.3 - (i % 3) * 0.16, -b.z * 0.25 + 0.05));
      s.p3.lerpVectors(g3, b3, k);
      const g2 = g3.clone().add(V(-sx * 0.9, 1.4, 0.1));
      const b2 = TIE.clone().add(V(b.x * 0.14, 0.75, b.z * 0.12));
      s.p2.lerpVectors(g2, b2, k);
    });
  }

  /* ───────────────────────── framing ───────────────────────── */

  get aspect() {
    return this.res.x / this.res.y;
  }
  get portrait() {
    return this.aspect < 0.9;
  }
  /** camera distance that fits a half-width / half-height in view */
  fit(hw: number, hh: number) {
    const t = Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2));
    return Math.max(hh / t, hw / (t * this.aspect));
  }
  hero(i: number, az = 0, el = 0.34, mul = 1, sweep = 0.028): Shot {
    return (t) => ({
      target: this.roses[i].head.position.clone().add(V(0, -0.12, 0)),
      az: az + Math.sin(t * 0.12) * sweep * 5,
      el,
      dist: this.fit(this.portrait ? 1.38 : 1.6, 1.75) * mul,
      sx: this.portrait ? 0 : 0.17,
      sy: this.portrait ? 0.11 : -0.02,
    });
  }
  wide(az = 0, el = 0.1, mul = 1, orbit = 0): Shot {
    return (t) => ({
      target: V(0, this.portrait ? 0.1 : -0.35, 0),
      az: az + Math.sin(t * 0.14) * orbit,
      el,
      dist: (this.portrait ? this.fit(2.95, 4.3) : this.fit(4.2, 3.9)) * mul,
      sx: this.portrait ? 0 : 0.16,
      sy: this.portrait ? 0.0 : 0,
    });
  }

  /* ───────────────────────── story control ───────────────────────── */

  get sceneData() {
    return this.story[this.sceneIndex];
  }
  get beatData() {
    return this.sceneData.beats[this.beatIndex];
  }

  /** Put the world in the state it has *before* a scene, so any scene can be entered directly. */
  private stageFor(scene: number) {
    this.text.clear();
    this.secretFor = -1;
    this.free = false;
    this.focused = -1;
    this.director.resetUser();
    const afterChapters = scene >= 7;
    this.roses.forEach((r, i) => {
      const done = i < 6 ? i + 1 < scene || afterChapters : scene > 8;
      r.assembleTarget = done ? 1 : 0;
      r.growTarget = done ? 1 : 0;
      r.bloomTarget = done ? r.restBloom : 0.04;
      r.fadeTarget = 1;
      r.spreadTarget = r.warmTarget = r.driftTarget = r.dimTarget = 0;
      r.pulse = 0;
      r.settle();
    });
    this.bouquet = this.bouquetTarget = scene >= 8 ? 1 : 0;
    this.budForward = this.budForwardTarget = 0;
    this.ribbon.uniforms.uGrow.value = scene >= 8 ? 1 : 0;
    this.nameCloud.reset();
    this.dateCloud.reset();
    this.shells.forEach((s) => s?.reset());
    this.bigEU.uFade.value = 0;
    this.seedTarget = 0;
    this.focusExtra = 0;
    this.warmthTarget = 0;
    this.days.target = this.days.show = 0;
    this.days.pick(-1);
  }

  goto(scene: number, beat: number, restage = true) {
    scene = THREE.MathUtils.clamp(scene, 0, this.story.length - 1);
    if (restage) this.stageFor(scene);
    this.sceneIndex = scene;
    const s = this.story[scene];
    if (restage) s.enter?.();
    beat = THREE.MathUtils.clamp(beat, 0, s.beats.length - 1);
    // replay earlier beats instantly so going back keeps the same page
    if (restage) for (let i = 0; i < beat; i++) s.beats[i].enter();
    this.beatIndex = beat;
    this.beatTime = 0;
    s.beats[beat].enter();
    if (s.chapter >= 0) this.visited.add(s.chapter);
    this.emit();
  }

  next() {
    if (this.free) return;
    if (this.secretFor >= 0) return this.closeSecret();
    const s = this.sceneData;
    if (this.beatIndex < s.beats.length - 1) {
      this.beatIndex++;
      this.beatTime = 0;
      s.beats[this.beatIndex].enter();
      this.emit();
    } else if (this.sceneIndex < this.story.length - 1) {
      this.text.close();
      this.sceneIndex++;
      this.beatIndex = 0;
      this.beatTime = 0;
      const n = this.sceneData;
      if (n.chapter >= 0) this.visited.add(n.chapter);
      n.enter?.();
      n.beats[0].enter();
      this.emit();
    }
  }

  back() {
    if (this.free) return this.returnToGarden();
    if (this.secretFor >= 0) return this.closeSecret();
    if (this.beatIndex > 0 && this.sceneIndex > 0 && !this.sceneData.beats[this.beatIndex - 1].flow) this.goto(this.sceneIndex, this.beatIndex - 1);
    else this.goto(Math.max(0, this.sceneIndex - 1), 0);
  }

  begin() {
    this.started = true;
    this.enableSound(true);
    this.next();
  }

  replay() {
    this.auto = false;
    this.paused = false;
    this.visited.clear();
    this.goto(0, 0);
  }

  goChapter(i: number) {
    this.started = true;
    this.goto(i + 1, 0);
  }

  toggleAuto() {
    this.auto = !this.auto;
    this.paused = false;
    this.emit();
  }
  togglePause() {
    this.paused = !this.paused;
    this.emit();
  }
  setReduced(r: boolean) {
    this.reduced = this.director.reduced = this.text.reduced = r;
    this.shared.uMotion.value = r ? 0.12 : 1;
    this.emit();
  }

  /* secrets */
  private secretRose(): number {
    const i = this.free ? this.focused : this.sceneData.chapter;
    if (i < 0 || i > 5 || !loveLetter.chapters[i]?.secretMessage) return -1;
    if (!this.free && this.beatIndex === 0) return -1;
    return i;
  }

  openSecret() {
    const i = this.secretRose();
    if (i < 0 || this.secretFor >= 0) return;
    this.secretFor = i;
    const r = this.roses[i];
    r.spreadTarget = 1;
    r.warmTarget = 0.6;
    r.dimTarget = 0.38;
    if (!this.free) this.director.go(this.hero(i, 0, 0.5, 1.28), 3);
    this.text.close();
    const page = this.text.page("bottom", "secret");
    this.text.add(page, loveLetter.chapters[i].secretMessage, "message secret-text", (ch, k, out) => r.sourceFor(ch, (k * 0.37) % 1, out), 0.5, 3.4);
    this.score?.rustle();
    this.score?.bell(81);
    this.emit();
  }

  closeSecret() {
    const i = this.secretFor;
    if (i < 0) return;
    this.secretFor = -1;
    this.roses[i].spreadTarget = 0;
    this.roses[i].warmTarget = 0.15;
    this.roses[i].dimTarget = 0;
    if (!this.free) this.director.go(this.hero(i, 0, 0.38), 2.6);
    this.text.close();
    if (this.free) this.focusRose(i);
    else {
      const b = this.beatIndex;
      for (let k = 0; k <= b; k++) {
        this.beatIndex = k;
        this.sceneData.beats[k].enter();
      }
      this.beatTime = 0;
    }
    this.emit();
  }

  /* free exploration */
  explore() {
    this.roses.forEach((r) => (r.dimTarget = 0));
    this.free = true;
    this.focused = -1;
    this.text.close();
    this.roses.forEach((r) => (r.fadeTarget = 1));
    this.director.resetUser();
    this.director.go(this.wide(0, 0.1, 1, 0.12), 3);
    this.days.target = 1;
    this.showDaysCaption();
    this.emit();
  }

  showDaysCaption() {
    if (!this.days.count) return;
    const p = this.text.page("bottom");
    this.text.add(p, loveLetter.daysOfLight.caption, "message small", null, 1.2, 2.4);
  }

  focusRose(i: number) {
    this.roses.forEach((r) => (r.dimTarget = 0));
    this.focused = i;
    this.text.close();
    this.director.resetUser();
    const r = this.roses[i];
    const n = V(0, 1, 0).applyQuaternion(r.head.quaternion);
    this.roses.forEach((o, k) => (o.fadeTarget = k === i ? 1 : 0.0));
    this.ribbon.uniforms.uFade.value = 0.15;
    this.director.go(this.hero(i, Math.atan2(n.x, n.z), Math.max(0.1, Math.asin(n.y) - 0.12), i === 6 ? 0.75 : 0.95, 0.01), 2.6, 1.5);
    const data = i < 6 ? loveLetter.chapters[i] : null;
    const messages = data ? [...data.messages, ...data.personalMemories] : loveLetter.unwrittenRose.messages;
    if (data) this.text.add(this.text.page("top"), data.title, "title", null, 0.3);
    const page = this.text.page("bottom");
    messages.forEach((m, k) => this.text.add(page, m, "message", (ch, j, out) => r.sourceFor(ch, (j * 0.618) % 1, out), 1 + k * 0.7));
    this.score?.bell(78);
    this.emit();
  }

  returnToGarden() {
    if (this.secretFor >= 0) this.closeSecret();
    if (this.focused < 0) {
      // leave free exploration: back to the signature
      this.goto(this.story.length - 1, this.story[this.story.length - 1].beats.length - 1);
      return;
    }
    this.focused = -1;
    this.text.close();
    this.roses.forEach((r) => (r.fadeTarget = 1));
    this.director.resetUser();
    this.director.go(this.wide(0, 0.1, 1, 0.12), 2.6);
    this.emit();
  }

  whisper(word: string) {
    this.text.add(this.text.page("center"), word, "whisper", null, 0, 0.8);
    setTimeout(() => !this.disposed && this.text.close("center"), 2200);
    this.score?.bell(85, this.score.ctx.currentTime, 0.6);
  }

  showSignature() {
    this.text.add(this.text.page("center"), loveLetter.signature, "script signature-pop", null, 0, 2.2);
    setTimeout(() => !this.disposed && this.text.close("center"), 4200);
    this.score?.bell(81);
  }

  /* ───────────────────────── sound ───────────────────────── */

  enableSound(on: boolean) {
    this.sound = on;
    try {
      if (on && !this.score) {
        const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        this.score = new Score(new Ctx());
        if (loveLetter.optionalMusic) {
          const a = new Audio(loveLetter.optionalMusic);
          a.loop = true;
          this.media.push(a);
        }
      }
      const ctx = this.score?.ctx as AudioContext | undefined;
      if (on) {
        ctx?.resume();
        this.score?.fade(loveLetter.optionalMusic ? 0.25 : 1, 1.5);
        this.media.forEach((m) => m.play().catch(() => undefined));
      } else {
        this.score?.fade(0, 0.5);
        this.media.forEach((m) => m.pause());
      }
    } catch {
      this.sound = false;
    }
    this.emit();
  }

  playVoice() {
    if (!loveLetter.optionalVoiceRecording || !this.sound) return;
    const a = new Audio(loveLetter.optionalVoiceRecording);
    this.media.push(a);
    a.play().catch(() => undefined);
  }

  cue(kind: "bell" | "settle" | "rustle") {
    if (this.film) this.filmCues.push({ t: this.filmClock + 0.1, kind });
    if (!this.score || !this.sound) return;
    if (kind === "bell") this.score.bell(86);
    else if (kind === "settle") this.score.settle();
    else this.score.rustle(undefined, 2.2);
  }

  /* ───────────────────────── film ───────────────────────── */

  private startFilmStep(i: number) {
    const f = this.film![i];
    this.filmIndex = i;
    if (f.scene !== this.sceneIndex || i === 0) {
      this.text.close();
      this.sceneIndex = f.scene;
      this.beatTime = 0;
      this.story[f.scene].enter?.();
    }
    this.beatIndex = f.beat;
    this.beatTime = 0;
    this.story[f.scene].beats[f.beat].enter();
  }

  get filmDuration() {
    return this.film ? this.film.reduce((a, f) => a + f.dur, 0) : 0;
  }

  async renderFilmAudio(): Promise<AudioBuffer> {
    const film = this.film ?? buildFilm();
    const total = film.reduce((a, f) => a + f.dur, 0);
    const curve = (t: number) => {
      let acc = 0;
      for (const f of film) {
        acc += f.dur;
        if (t < acc) return this.story[f.scene].beats[f.beat].music;
      }
      return 0.3;
    };
    return Score.render(total, curve, this.filmCues);
  }

  /* ───────────────────────── frame ───────────────────────── */

  private loop = (now: number) => {
    if (this.disposed) return;
    this.raf = requestAnimationFrame(this.loop);
    const raw = this.lastFrame ? (now - this.lastFrame) / 1000 : 1 / 60;
    this.lastFrame = now;
    if (document.hidden) return;
    this.adapt(raw);
    this.step(Math.min(raw, 0.1));
  };

  private adapt(dt: number) {
    this.frames.push(dt);
    if (this.frames.length > 180) this.frames.shift();
    if (this.film || dt > 0.5) return;
    this.slowFor = dt > 1 / 36 ? this.slowFor + dt : Math.max(0, this.slowFor - dt * 0.5);
    if (this.slowFor > 3) {
      this.slowFor = 0;
      if (this.pixelScale > 0.66) {
        this.pixelScale -= 0.17;
        this.resize();
      } else if (this.lodBase > 0.56) this.lodBase -= 0.2;
      else this.post.bloom = false;
    }
  }

  /** Deterministically advance the engine, drawing only the final frame (tests & film export). */
  advance(seconds: number, fps = 30) {
    const n = Math.max(1, Math.round(seconds * fps));
    for (let i = 0; i < n; i++) this.step(1 / fps, i === n - 1);
    this.emit();
  }

  step(dt: number, render = true) {
    const story = this.paused ? 0 : dt;
    this.time += dt;
    this.shared.uTime.value = this.time;

    // story clock
    if (this.film) {
      this.filmClock += story;
      this.beatTime += story;
      this.beatData.tick?.(this.beatTime);
      if (this.beatTime >= this.film[this.filmIndex].dur && this.filmIndex < this.film.length - 1) this.startFilmStep(this.filmIndex + 1);
    } else if (this.secretFor < 0 && !this.free) {
      this.beatTime += story;
      const b = this.beatData;
      b.tick?.(this.beatTime);
      const last = this.sceneIndex === this.story.length - 1 && this.beatIndex === this.sceneData.beats.length - 1;
      if (!last && !b.gate && (b.flow || this.auto) && this.beatTime >= b.auto) this.next();
      // the last surprise: a light for every day
      if (last && this.beatTime > 9 && this.days.target === 0) {
        this.days.target = 1;
        this.cue("settle");
      }
    }

    this.bouquet = this.bouquetTarget > this.bouquet ? Math.min(this.bouquetTarget, this.bouquet + story * (this.reduced ? 0.6 : 0.13)) : this.bouquetTarget;
    this.budForward += THREE.MathUtils.clamp(this.budForwardTarget - this.budForward, -story * 0.45, story * 0.3);
    this.layout();

    // secret pulse in the heart of the flower
    const secret = this.secretRose();
    this.roses.forEach((r, i) => {
      r.pulse = i === secret && this.secretFor < 0 ? Math.pow(Math.max(0, Math.sin(this.time * 2.1)), 3) : 0;
    });

    const d = this.director.update(dt, story, this.camera, this.time, this.res.x, this.res.y);
    this.shared.uFocus.value = d + this.focusExtra;
    this.shared.uPointerStr.value *= Math.exp(-dt * 2.2);
    (this.shared.uWave.value as THREE.Vector3).z += dt;

    // level of detail: the flower we are reading is written most finely
    const chapter = this.free ? this.focused : this.sceneData.chapter;
    if (chapter >= 0 && !this.free) {
      const together = loveLetter.chapters[chapter]?.id === "still-to-live" && this.beatIndex > 1;
      this.roses.forEach((r, i) => (r.dimTarget = i === chapter ? (this.secretFor === i ? 0.38 : 0) : together ? 0.3 : 0.86));
    }
    this.roses.forEach((r, i) => {
      const base = chapter < 0 || i === chapter ? 1 : 0.34;
      const together = this.tier === "high" ? 0.82 : this.tier === "medium" ? 0.6 : 0.42;
      r.lod = (chapter < 0 && i < 6 && this.bouquet > 0.5 ? together : base) * this.lodBase;
      r.update(story);
      const far = r.head.position.distanceTo(this.camera.position) > d + 14;
      if (far) r.head.visible = r.stem.group.visible = false;
    });

    this.nameCloud.update(story);
    this.dateCloud.update(story);
    this.shells.forEach((s) => s?.update(story));
    this.days.update(story);
    const rib = this.ribbon.uniforms;
    if (this.bouquet > 0.72) rib.uGrow.value = Math.min(1, rib.uGrow.value + story * 0.2);
    else rib.uGrow.value = 0;
    if (this.focused < 0) rib.uFade.value = 1;
    this.ribbon.mesh.visible = rib.uGrow.value > 0;
    const thread = this.thread.uniforms;
    const threadGoal = chapter >= 1 && this.bouquet < 0.05 ? chapter / 5 : 0;
    thread.uGrow.value += THREE.MathUtils.clamp(threadGoal - thread.uGrow.value, -story * 0.5, story * 0.12);
    this.thread.mesh.visible = thread.uGrow.value > 0.001;

    const seedMat = this.seed.material;
    seedMat.opacity += (this.seedTarget - seedMat.opacity) * (1 - Math.exp(-dt * 1.5));
    this.seed.position.copy(this.roses[0].stem.p3);
    this.seed.scale.setScalar(0.9 + Math.sin(this.time * 2.4) * 0.12);

    this.warmth += (this.warmthTarget - this.warmth) * (1 - Math.exp(-story));
    this.bg.uniforms.uWarmth.value = this.warmth;
    this.gold.uniforms.uBoost.value = this.warmth * 0.7;
    this.petals.center.copy(this.director.pose.target);
    this.petals.mesh.visible = this.petalsShown && this.sceneIndex > 0;
    this.petals.update(this.time * (this.reduced ? 0.25 : 1));
    this.gold.points.position.x = this.bouquet > 0.5 ? 0 : this.director.pose.target.x * 0.5;

    this.text.update(dt * (this.paused ? 0 : 1));
    this.updateCounter();
    this.updateHold();
    if (this.sound && this.score && !this.film) {
      this.score.intensity = this.free ? 0.5 : this.beatData.music;
      this.score.tick();
    }
    if (!render) return;
    this.renderer.info.reset();
    this.post.render(this.scene, this.camera, this.time, this.director.dim);
  }

  private updateCounter() {
    const el = this.textRoot.querySelector<HTMLElement>(".counter-value");
    if (!el) return;
    const L = loveLetter;
    const start = zonedInstant(L.startDate, L.startTime, L.timeZone);
    if (start === null) {
      el.parentElement!.style.display = "none";
      return;
    }
    const e = elapsedSince(start, Date.now());
    const p = (n: number) => String(n).padStart(2, "0");
    const unit = (n: string | number, l: string) => `<span><b>${n}</b><i>${l}</i></span>`;
    const html = e.future
      ? `<i>mazel ${e.days} nhar</i>`
      : unit(e.days, "nhar") + unit(p(e.hours), "sa3a") + unit(p(e.minutes), "d9i9a") + unit(p(e.seconds), "theniya");
    if (html !== this.counterText || !el.firstChild) el.innerHTML = this.counterText = html;
  }

  /* ───────────────────────── interaction ───────────────────────── */

  private ndc(x: number, y: number) {
    const r = this.canvas.getBoundingClientRect();
    return new THREE.Vector2(((x - r.left) / r.width) * 2 - 1, 1 - ((y - r.top) / r.height) * 2);
  }

  private pickRose(x: number, y: number): number {
    const ray = new THREE.Raycaster();
    ray.setFromCamera(this.ndc(x, y), this.camera);
    let best = -1,
      dist = Infinity;
    this.roses.forEach((r, i) => {
      if (!r.head.visible || r.assemble < 0.3 || r.fade < 0.5) return;
      const s = new THREE.Sphere(r.head.position, 1.05 * r.head.scale.x);
      if (ray.ray.intersectsSphere(s)) {
        const d = ray.ray.distanceSqToPoint(r.head.position);
        if (d < dist) {
          dist = d;
          best = i;
        }
      }
    });
    return best;
  }

  private screenOf(p: THREE.Vector3) {
    const v = p.clone().project(this.camera);
    const r = this.canvas.getBoundingClientRect();
    return { x: r.left + ((v.x + 1) / 2) * r.width, y: r.top + ((1 - v.y) / 2) * r.height };
  }

  private tap(x: number, y: number) {
    const n = this.ndc(x, y);
    (this.shared.uWave.value as THREE.Vector3).set(n.x, n.y, 0);
    // drifting petals hide small words
    if (this.petals.mesh.visible) {
      const ray = new THREE.Raycaster();
      ray.setFromCamera(n, this.camera);
      const hit = ray.intersectObject(this.petals.mesh)[0];
      if (hit && hit.instanceId !== undefined) return this.whisper(loveLetter.petalWords[hit.instanceId % loveLetter.petalWords.length] ?? "");
    }
    if (this.free && this.focused < 0 && this.days.show > 0.5) {
      let best = -1,
        bd = 16 * 16;
      const limit = this.pickRose(x, y);
      if (limit < 0)
        this.days.positions.forEach((p, i) => {
          const s = this.screenOf(p);
          const d = (s.x - x) ** 2 + (s.y - y) ** 2;
          if (d < bd) {
            bd = d;
            best = i;
          }
        });
      if (best >= 0) {
        this.days.pick(best);
        const page = this.text.page("bottom");
        this.text.add(page, `${loveLetter.daysOfLight.tapLabel} ${best + 1} · ${storyDayLabel(loveLetter.startDate, best + 1)}`, "message", null, 0, 1);
        this.score?.bell(74 + (best % 12));
        return;
      }
    }
    const i = this.pickRose(x, y);
    if (this.bouquet > 0.9) {
      const k = this.screenOf(TIE);
      if (Math.hypot(k.x - x, k.y - y) < 60) return this.showSignature();
    }
    if (i === 6) {
      this.roses[6].warmTarget = this.roses[6].warmTarget > 0.5 ? 0.9 : 1.1;
      this.score?.bell(90);
      return;
    }
    if (i >= 0) {
      if (this.free) return this.focused === i ? undefined : this.focusRose(i);
      const current = this.sceneData.chapter;
      if (current >= 0 && i !== current && this.visited.has(i)) return this.goChapter(i);
    }
    // during the opening, an impatient tap moves the letter along
    if (this.sceneIndex === 0 && this.beatData.flow && this.beatTime > 2.5) return this.next();
    // a tap on the night simply turns the page
    if (!this.free && this.started && this.secretFor < 0 && this.beatTime > this.beatData.ready && !this.beatData.gate && !this.beatData.flow) {
      const last = this.sceneIndex === this.story.length - 1;
      if (!last && i < 0) this.next();
    }
  }

  private updateHold() {
    const p = this.press;
    if (!p || p.fired || p.moved > 14 || p.rose < 0 || p.rose !== this.secretRose() || this.secretFor >= 0) {
      this.ring.style.opacity = "0";
      return;
    }
    const k = Math.min(1, (performance.now() - p.t) / 1100);
    const r = this.ring.parentElement!.getBoundingClientRect();
    this.ring.style.opacity = k > 0.12 ? "1" : "0";
    this.ring.style.transform = `translate(${p.x - r.left - 40}px, ${p.y - r.top - 40}px)`;
    this.ring.style.background = `conic-gradient(#e9bf83 ${k * 360}deg, rgba(233,191,131,.14) 0)`;
    if (k >= 1) {
      p.fired = true;
      this.openSecret();
    }
  }

  private onDown = (e: PointerEvent) => {
    this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (this.pointers.size === 2) {
      const [a, b] = [...this.pointers.values()];
      this.pinch = Math.hypot(a.x - b.x, a.y - b.y);
      this.press = null;
      return;
    }
    this.press = { x: e.clientX, y: e.clientY, t: performance.now(), moved: 0, rose: this.pickRose(e.clientX, e.clientY), fired: false, id: e.pointerId };
    this.canvas.setPointerCapture?.(e.pointerId);
    this.onMove(e);
  };

  private zoom(f: number) {
    this.director.user.zoom = THREE.MathUtils.clamp(this.director.user.zoom * f, 0.34, 1.45);
  }

  private onMove = (e: PointerEvent) => {
    const n = this.ndc(e.clientX, e.clientY);
    (this.shared.uPointer.value as THREE.Vector2).copy(n);
    this.shared.uPointerStr.value = 1;
    const prev = this.pointers.get(e.pointerId);
    if (!prev) return;
    const dx = e.clientX - prev.x,
      dy = e.clientY - prev.y;
    prev.x = e.clientX;
    prev.y = e.clientY;
    if (this.pointers.size === 2) {
      const [a, b] = [...this.pointers.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (this.pinch > 0 && d > 0) this.zoom(this.pinch / d);
      this.pinch = d;
      return;
    }
    if (this.press) this.press.moved += Math.hypot(dx, dy);
    if (Math.hypot(dx, dy) > 2 && this.sceneIndex > 0) this.trail.add(n.x, n.y, this.time);
    // drag to orbit: wide freedom around the bouquet, gentle inside a chapter
    const wide = this.free || this.sceneData.id === "bouquet";
    const u = this.director.user;
    const lim = wide ? (this.focused >= 0 ? 1.4 : 0.9) : 0.55;
    u.az = THREE.MathUtils.clamp(u.az - dx * 0.0055, -lim, lim);
    u.el = THREE.MathUtils.clamp(u.el + dy * 0.0035, -0.35, 0.6);
  };

  private onUp = (e: PointerEvent) => {
    this.pointers.delete(e.pointerId);
    const p = this.press;
    if (p && p.id === e.pointerId) {
      if (!p.fired && p.moved < 10 && performance.now() - p.t < 450 && e.type === "pointerup") this.tap(e.clientX, e.clientY);
      this.press = null;
    }
  };

  private onWheel = (e: WheelEvent) => {
    e.preventDefault();
    this.zoom(Math.exp(e.deltaY * 0.0012));
  };

  private onVisibility = () => {
    const ctx = this.score?.ctx as AudioContext | undefined;
    if (document.hidden) {
      ctx?.suspend();
      this.media.forEach((m) => m.pause());
    } else {
      this.lastFrame = 0;
      if (this.sound) {
        ctx?.resume();
        if (loveLetter.optionalMusic) this.media[0]?.play().catch(() => undefined);
      }
    }
  };

  private bind() {
    const c = this.canvas;
    c.addEventListener("pointerdown", this.onDown);
    c.addEventListener("pointermove", this.onMove);
    c.addEventListener("pointerup", this.onUp);
    c.addEventListener("pointercancel", this.onUp);
    c.addEventListener("wheel", this.onWheel, { passive: false });
    document.addEventListener("visibilitychange", this.onVisibility);
  }

  resize() {
    const host = this.canvas.parentElement!;
    const w = Math.max(1, host.clientWidth),
      h = Math.max(1, host.clientHeight);
    const cap = this.film ? 2 : this.tier === "high" ? 2 : this.tier === "medium" ? 1.6 : 1.25;
    let dpr = Math.min(window.devicePixelRatio || 1, cap) * this.pixelScale;
    // never more than ~4 MP
    dpr = Math.min(dpr, Math.sqrt(4_200_000 / (w * h)));
    this.res.set(w, h);
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(w, h, false);
    const bw = Math.floor(w * dpr),
      bh = Math.floor(h * dpr);
    this.post.setSize(bw, bh);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.shared.uAspect.value = w / h;
    this.shared.uPix.value = bh / (2 * Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2)));
    this.shared.uDpr.value = dpr;
    this.text?.relayout();
  }

  /* ───────────────────────── UI bridge ───────────────────────── */

  subscribe(fn: (s: UIState) => void) {
    this.listeners.add(fn);
    this.lastState = "";
    this.emit();
    return () => void this.listeners.delete(fn);
  }

  state(): UIState {
    const s = this.sceneData,
      b = this.beatData;
    const last = this.sceneIndex === this.story.length - 1 && this.beatIndex === s.beats.length - 1;
    const ready = this.beatTime >= b.ready;
    let cta: string | null = null;
    if (!this.free && this.secretFor < 0 && ready && !last && !b.flow) cta = b.cta ?? "Kammel";
    if (this.auto && !b.gate) cta = null;
    const secret = this.secretFor >= 0 ? "open" : this.secretRose() >= 0 ? "available" : "none";
    return {
      scene: this.sceneIndex,
      beat: this.beatIndex,
      chapter: s.chapter,
      cta,
      canBack: this.sceneIndex > 0 || this.free,
      sound: this.sound,
      auto: this.auto,
      paused: this.paused,
      secret,
      free: this.free,
      focused: this.focused,
      visited: [...this.visited].reduce((a, i) => a | (1 << i), 0),
      reduced: this.reduced,
      atEnd: last && this.beatTime > 4,
      started: this.started,
    };
  }

  private emit() {
    if (!this.story.length) return;
    const s = this.state();
    const key = JSON.stringify(s);
    if (key === this.lastState) return;
    this.lastState = key;
    this.listeners.forEach((l) => l(s));
  }

  /** the UI polls this a few times per second for time-based changes */
  refresh() {
    this.emit();
  }

  metrics() {
    const f = this.frames.slice(-120);
    const avg = f.length ? f.reduce((a, b) => a + b, 0) / f.length : 0;
    return {
      tier: this.tier,
      fps: avg ? 1 / avg : 0,
      drawCalls: this.renderer.info.render.calls,
      triangles: this.renderer.info.render.triangles,
      geometries: this.renderer.info.memory.geometries,
      textures: this.renderer.info.memory.textures,
      programs: this.renderer.info.programs?.length ?? 0,
      activeGlyphs: this.roses.reduce((a, r) => a + r.activeGlyphs, 0),
      totalRoseGlyphs: this.roses.reduce((a, r) => a + r.glyphCount, 0),
      pixelRatio: this.renderer.getPixelRatio(),
    };
  }

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.raf);
    this.observer.disconnect();
    const c = this.canvas;
    c.removeEventListener("pointerdown", this.onDown);
    c.removeEventListener("pointermove", this.onMove);
    c.removeEventListener("pointerup", this.onUp);
    c.removeEventListener("pointercancel", this.onUp);
    c.removeEventListener("wheel", this.onWheel);
    document.removeEventListener("visibilitychange", this.onVisibility);
    this.text.clear();
    this.ring.remove();
    this.roses.forEach((r) => r.dispose());
    this.post.dispose();
    this.media.forEach((m) => m.pause());
    (this.score?.ctx as AudioContext | undefined)?.close();
    this.renderer.dispose();
  }
}
