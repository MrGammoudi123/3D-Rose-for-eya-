/** The emotional journey: scenes made of beats. Words come from content/loveLetter.ts */
import * as THREE from "three";
import type { Experience } from "../core/Experience";
import { loveLetter } from "../content/loveLetter";

export interface Beat {
  /** seconds before "Kammel" appears */
  ready: number;
  /** seconds before moving on in guided-film mode */
  auto: number;
  /** transition beat: always advances by itself */
  flow?: boolean;
  /** waits for her, even in auto mode */
  gate?: boolean;
  cta?: string;
  music: number;
  enter: () => void;
  tick?: (t: number) => void;
}

export interface Scene {
  id: string;
  chapter: number;
  beats: Beat[];
  enter?: () => void;
}

export interface FilmStep {
  scene: number;
  beat: number;
  dur: number;
}

const L = loveLetter;
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const readTime = (s: string) => Math.max(4.5, 2.8 + s.length * 0.075);

export function buildStory(x: Experience): Scene[] {
  const { roses } = x;
  const source = (i: number) => (ch: string, k: number, out: THREE.Vector3) => roses[i].sourceFor(ch, (k * 0.618 + 0.13) % 1, out);
  const anyRose = (ch: string, k: number, out: THREE.Vector3) => roses[k % 6].sourceFor(ch, (k * 0.618) % 1, out);

  /* ── chapter 0: the first letter ── */
  const nameCenter = () => V(-10.5, 6, -3);
  const openShot =
    (dist: number, az = 0) =>
    (t: number) => ({
      target: nameCenter(),
      az: az + Math.sin(t * 0.2) * 0.05,
      el: 0.02,
      dist: x.fit(3.3, 2.9) * dist,
      sx: 0,
      sy: 0.08,
    });
  let eFade = 0;
  const opening: Scene = {
    id: "opening",
    chapter: -1,
    beats: [
      {
        ready: 5.5,
        auto: 7,
        flow: true,
        music: 0.22,
        enter: () => {
          eFade = 0;
          x.director.pose = { target: nameCenter(), az: 0, el: 0, dist: x.fit(3.3, 2.9) * 1.9, sx: 0, sy: 0.08 };
          x.director.go(openShot(1), 5.5);
          x.nameCloud.reset();
          x.nameCloud.formSpeed = 0.22;
          x.bg.uniforms.uGlowPower.value = 0.25;
        },
        tick: (t) => {
          eFade = Math.min(1, t / 1.4) * (1 - THREE.MathUtils.smoothstep(t, 3.2, 5.8));
          (x.bigE.material as THREE.ShaderMaterial).uniforms.uFade.value = eFade;
          x.bigE.position.y = nameCenter().y + Math.sin(t * 1.3) * 0.05;
          if (t > 1.8 && x.nameCloud.formTarget === 0) {
            x.nameCloud.formTarget = 1;
            x.cue("settle");
          }
        },
      },
      ...L.openingMessages.slice(1).map((m, i): Beat => ({
        ready: 2,
        auto: readTime(m),
        flow: true,
        music: 0.25,
        enter: () => {
          (x.bigE.material as THREE.ShaderMaterial).uniforms.uFade.value = 0;
          x.nameCloud.formTarget = 1;
          x.bg.uniforms.uGlowPower.value = 0.4;
          const page = x.text.current("bottom") ?? x.text.page("bottom");
          if (i === 0) x.text.add(page, L.openingMessages[0], "sr", null, 0, 0.1);
          x.text.add(page, m, "message", null, 0.1, 2.6);
        },
      })),
      {
        ready: 0.6,
        auto: 3,
        gate: true,
        cta: L.openingInvitation,
        music: 0.25,
        enter: () => {
          x.nameCloud.formTarget = 1;
          if (!x.text.current("bottom")) {
            const page = x.text.page("bottom");
            L.openingMessages.slice(1).forEach((m) => x.text.add(page, m, "message", null, 0, 1));
          }
        },
      },
    ],
  };

  /* ── chapter 1: the day we began ── */
  const first = L.chapters[0];
  const line = (i: number, text: string) => {
    const page = x.text.current("bottom") ?? x.text.page("bottom");
    x.text.add(page, text, "message", source(i), 0.2);
  };
  const title = (i: number, delay = 1) => x.text.add(x.text.page("top"), L.chapters[i].title, "title", null, delay, 1.8);
  const rose0 = roses[0];
  const beginning: Scene = {
    id: "beginning",
    chapter: 0,
    enter: () => {
      x.nameCloud.formTarget = 0;
      x.nameCloud.formSpeed = 0.7;
      (x.bigE.material as THREE.ShaderMaterial).uniforms.uFade.value = 0;
      x.bg.uniforms.uGlowPower.value = 0.75;
    },
    beats: [
      {
        ready: 4,
        auto: 5,
        flow: true,
        music: 0,
        enter: () => {
          x.director.go(openShot(1.04), 2.5);
          x.dateCloud.reset();
          x.dateCloud.formSpeed = 0.34;
          x.dateCloud.formTarget = 1;
          x.cue("bell");
        },
      },
      {
        ready: 6,
        auto: 8.5,
        flow: true,
        music: 0.3,
        enter: () => {
          x.dateCloud.form = x.dateCloud.formTarget = 1;
          (x.dateCloud.uniforms.uSeed.value as THREE.Vector3).copy(rose0.stem.p3);
          x.dateCloud.collapseTarget = 1;
          title(0, 3);
          line(0, first.messages[0]);
          const seed = () => rose0.stem.p3;
          x.director.go(
            () => ({ target: seed().clone().add(V(0, 0.8, 0)), az: 0.25, el: 0.12, dist: x.fit(2, 3), sx: x.portrait ? 0 : 0.15, sy: 0.08 }),
            3.6,
          );
          x.seedTarget = 1;
          x.cue("bell");
        },
        tick: (t) => {
          if (t > 3.4 && rose0.growTarget === 0) {
            rose0.growTarget = 1;
            x.cue("rustle");
            // follow the stem as it grows
            const p = new THREE.Vector3();
            x.director.go(
              () => ({
                target: rose0.stem.point(Math.min(1, Math.max(0, 1 - rose0.grow)), p).clone(),
                az: -0.2 + rose0.grow * 0.35,
                el: 0.15 + rose0.grow * 0.15,
                dist: x.fit(1.25, 1.7),
                sx: x.portrait ? 0 : 0.15,
                sy: 0.06,
              }),
              1.4,
            );
          }
        },
      },
      {
        ready: 5,
        auto: 7,
        music: 0.45,
        enter: () => {
          x.dateCloud.collapseTarget = 1;
          x.seedTarget = 0;
          rose0.growTarget = 1;
          rose0.bloomTarget = 0.24;
          rose0.assembleSpeed = x.film ? 0.2 : 0.16;
          rose0.assembleTarget = 1;
          line(0, first.messages[1] ?? "");
          // macro: watch letters attach to curved petals
          x.director.go(
            (t) => ({
              target: rose0.head.position.clone().add(V(0.22, 0.25, 0.42)),
              az: -0.55 + t * 0.085,
              el: 0.5 - t * 0.012,
              dist: x.fit(0.34, 0.5) * (1 + t * 0.05),
              sx: x.portrait ? 0 : 0.14,
              sy: x.portrait ? 0.08 : 0,
            }),
            3,
          );
          x.cue("settle");
        },
      },
      {
        ready: 4,
        auto: 8,
        cta: "El warda el jeya",
        music: 0.62,
        enter: () => {
          rose0.growTarget = 1;
          rose0.assembleTarget = 1;
          rose0.bloomTarget = first.bloomStage;
          x.seedTarget = 0;
          x.warmthTarget = 0.3;
          if (first.messages[2]) line(0, first.messages[2]);
          first.personalMemories.forEach((m) => line(0, m));
          x.director.go(x.hero(0, 0.12, 0.42), 5.5);
          x.cue("rustle");
        },
      },
    ],
  };

  /* ── chapters 2 – 6 ── */
  const angles = [
    [0, 0.4],
    [-0.28, 0.36],
    [0.22, 0.46],
    [-0.18, 0.24],
    [0.3, 0.4],
    [-0.1, 0.34],
  ];
  const chapters: Scene[] = L.chapters.slice(1, 6).map((data, n): Scene => {
    const i = n + 1;
    const rose = roses[i];
    const [az, el] = angles[i];
    const effect = (step: number) => {
      if (data.id === "little-things") {
        x.cue("settle");
      } else if (data.id === "smile") {
        x.warmthTarget = 1;
        rose.warmTarget = step === 1 ? 0.28 : 0.1;
        if (step === 1) x.cue("bell");
      } else if (data.id === "missing-you") {
        rose.driftTarget = step === 0 ? 0.55 : step === 1 ? 1 : 0;
      } else if (data.id === "meaning" && step === data.messages.length - 1) {
        const shell = x.shell(i);
        shell.formTarget = 1;
        x.director.go(x.hero(i, az * -0.6, el, 1.45), 4);
        x.cue("settle");
      } else if (data.id === "still-to-live" && step >= 1) {
        // the other flowers come back into view behind this one
        x.focusExtra = 9;
        x.director.go(
          x.hero(i, -0.75, 0.2, step === 1 ? 1.35 : 1.7, 0.015),
          5,
        );
      }
    };
    let pulse = 0;
    const lines = [...data.messages, ...data.personalMemories];
    return {
      id: data.id,
      chapter: i,
      enter: () => {
        x.warmthTarget = data.id === "smile" ? 0.7 : data.id === "still-to-live" ? 0.85 : data.id === "missing-you" ? 0 : 0.3;
        x.dateCloud.formTarget = 0;
        x.seedTarget = 0;
        x.focusExtra = 0;
        x.shells.forEach((s) => s && (s.formTarget = 0));
        roses.forEach((r) => (r.driftTarget = r.warmTarget = r.spreadTarget = 0));
      },
      beats: [
        {
          ready: 3,
          auto: 3.6,
          flow: true,
          music: data.id === "missing-you" ? 0.2 : 0.4,
          enter: () => {
            title(i, 1.6);
            rose.growTarget = 1;
            rose.assembleSpeed = x.film ? 0.45 : 0.27;
            rose.assembleTarget = 1;
            rose.bloomTarget = data.bloomStage;
            x.director.go(x.hero(i, az, el, data.id === "missing-you" ? 1.18 : 1), x.film ? 2.6 : 3.8, 2.2);
            x.cue("rustle");
          },
        },
        ...lines.map((text, step): Beat => ({
          ready: step === lines.length - 1 ? 3 : 2.2,
          auto: readTime(text) + (step === lines.length - 1 ? 2.5 : 0),
          cta: step === lines.length - 1 ? (i === 5 ? "Ijme3 el ward" : "El warda el jeya") : undefined,
          music: data.id === "missing-you" ? 0.24 : data.id === "meaning" ? 0.55 + step * 0.1 : data.id === "smile" ? 0.65 : 0.5,
          enter: () => {
            rose.growTarget = rose.assembleTarget = 1;
            rose.bloomTarget = data.bloomStage;
            line(i, text);
            effect(step);
          },
          tick: (t) => {
            if (data.id === "little-things" && t > pulse) {
              // tiny clusters of light visit one petal edge at a time
              const p = rose.sourceFor("a", (t * 0.37) % 1, new THREE.Vector3()).project(x.camera);
              (x.shared.uWave.value as THREE.Vector3).set(p.x, p.y, 0);
              pulse = t + 1.9;
            }
            if (t < 1) pulse = 0.8;
            if (data.id === "meaning" && step === lines.length - 1 && t > (x.film ? 2 : 5.5)) x.shell(i).formTarget = 0;
          },
        })),
      ],
    };
  });

  /* ── the bouquet ── */
  const bouquet: Scene = {
    id: "bouquet",
    chapter: -1,
    enter: () => {
      x.focusExtra = 0;
      x.warmthTarget = 0.75;
      x.bg.uniforms.uGlowPower.value = 0.9;
      x.shells.forEach((s) => s && (s.formTarget = 0));
      roses.forEach((r, i) => {
        r.driftTarget = r.warmTarget = r.spreadTarget = r.dimTarget = 0;
        if (i < 6) {
          r.growTarget = r.assembleTarget = 1;
          r.bloomTarget = r.restBloom;
        }
      });
    },
    beats: [
      {
        ready: 9,
        auto: 11,
        music: 1,
        enter: () => {
          x.bouquetTarget = 1;
          x.director.go(x.wide(-0.45, 0.22, 1.06, 0), 3.2);
          if (L.bouquetMessage) x.text.add(x.text.page("bottom"), L.bouquetMessage, "message", anyRose, 4);
          x.cue("rustle");
        },
        tick: (t) => {
          // slow cinematic orbit once the stems have gathered
          if (t >= 3.3 && t - 3.3 < 0.04) x.director.go((k) => x.wide(-0.45 + Math.min(1, k / 8) * 0.8, 0.14, 0.96)(k), 2.5);
          if (t > 6 && t < 6.04) x.cue("settle");
        },
      },
    ],
  };

  /* ── the unwritten rose ── */
  const bud = roses[6];
  const u = L.unwrittenRose;
  const budShot = (mul: number, az: number) => (t: number) => ({
    target: bud.head.position.clone().add(V(0, -0.08, 0)),
    az: az + Math.sin(t * 0.14) * 0.08,
    el: 0.3,
    dist: x.fit(1.2, 1.6) * mul,
    sx: x.portrait ? 0 : 0.16,
    sy: x.portrait ? 0.1 : 0,
  });
  const unwritten: Scene = {
    id: "unwritten",
    chapter: -1,
    enter: () => {
      x.bouquetTarget = 1;
      x.warmthTarget = 0.35;
      x.budForwardTarget = 1;
      roses.forEach((r, i) => (r.dimTarget = i < 6 ? 0.66 : 0));
    },
    beats: u.messages.map((m, step): Beat => ({
      ready: step === 0 ? 4 : 3,
      auto: step === 0 ? 5 : readTime(m),
      music: 0.2,
      enter: () => {
        bud.growTarget = 1;
        bud.assembleSpeed = 0.3;
        bud.assembleTarget = 1;
        bud.bloomTarget = 0.28;
        if (step === 0) {
          x.director.go(budShot(1.05, 0.15), 4.2);
          x.cue("bell");
        } else if (step === u.messages.length - 1) x.director.go(budShot(1.25, -0.12), 6);
        const page = x.text.current("bottom") ?? x.text.page("bottom");
        x.text.add(page, m, "message", (ch, k, out) => bud.sourceFor(ch, (k * 0.618) % 1, out), step === 0 ? 2 : 0.3, 3);
        if (step === u.messages.length - 1 && u.hint && !x.film) x.text.add(page, u.hint, "hint", null, 4, 1.5);
      },
    })),
  };

  /* ── the final reveal ── */
  const F = L.finale;
  const finaleShot = (mul: number) => x.wide(0, 0.08, mul, 0.1);
  const head = () => {
    let page = x.text.current("top");
    if (!page || !page.el.classList.contains("finale-head")) {
      page = x.text.page("top", "finale-head");
      x.text.add(page, F.declaration, "declaration", anyRose, 1.6, 4.2);
    }
    return page;
  };
  const foot = () => {
    const page = x.text.page("foot");
    x.text.add(page, F.signatureLine, "script", null, 0.4, 3);
    const box = document.createElement("div");
    box.className = "counter";
    if (!x.film) {
      box.innerHTML = `<div class="counter-heading"></div><div class="counter-value"></div>`;
      box.firstElementChild!.textContent = L.counterHeading;
      page.el.appendChild(box);
    }
  };
  const finale: Scene = {
    id: "finale",
    chapter: -1,
    enter: () => {
      x.bouquetTarget = 1;
      x.warmthTarget = 1;
      x.text.close();
      roses.forEach((r) => (r.growTarget = r.assembleTarget = 1));
      roses.forEach((r) => (r.dimTarget = 0));
      x.budForwardTarget = 0;
      bud.bloomTarget = 0.28;
      bud.warmTarget = 0.65;
    },
    beats: [
      {
        ready: 5.5,
        auto: 5.5,
        music: 0.75,
        enter: () => {
          x.director.go(finaleShot(1.04), 5);
          head();
          x.cue("settle");
        },
      },
      {
        ready: 2.5,
        auto: 4,
        music: 0.6,
        enter: () => {
          const page = head();
          x.text.add(page, F.names, "names", null, 0.2, 2);
          x.text.add(page, F.date, "date", null, 1, 2);
          x.cue("bell");
        },
      },
      {
        ready: 4,
        auto: readTime(F.closingMessage) + 1,
        music: 0.45,
        enter: () => {
          head();
          x.text.add(x.text.page("bottom", "closing-msg"), F.closingMessage, "message", null, 0.3, 4);
        },
      },
      {
        ready: 4,
        auto: 999,
        music: 0.35,
        enter: () => {
          head();
          if (x.text.current("top")!.el.querySelectorAll(".line").length < 2) {
            x.text.add(head(), F.names, "names", null, 0.2, 2);
            x.text.add(head(), F.date, "date", null, 0.6, 2);
          }
          x.text.close("bottom");
          x.director.go(finaleShot(1), 4);
          foot();
          x.playVoice();
        },
        tick: (t) => {
          if (x.film && t > 1.5) x.days.target = 1;
        },
      },
    ],
  };

  return [opening, beginning, ...chapters, bouquet, unwritten, finale];
}

/** The 9:16 film: the same scenes, cut to about 85 seconds. */
export function buildFilm(): FilmStep[] {
  const s = (scene: number, beat: number, dur: number) => ({ scene, beat, dur });
  // which line of chapters 2–6 the film shows
  const picks = [0, 1, 0, 2, 0];
  return [
    s(0, 0, 6),
    s(1, 0, 3.6),
    s(1, 1, 6.4),
    s(1, 2, 6),
    s(1, 3, 6),
    ...picks.flatMap((p, n) => {
      const i = n + 2;
      return [s(i, 0, 1.4), s(i, p + 1, p === 2 ? 4.4 : 3.4)];
    }),
    s(7, 0, 10),
    s(8, 0, 4),
    s(8, 1, 3),
    s(8, 2, 4.5),
    s(9, 0, 5),
    s(9, 1, 3),
    s(9, 3, 6.5),
  ];
}
