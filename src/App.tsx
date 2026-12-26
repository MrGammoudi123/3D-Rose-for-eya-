import { useEffect, useRef, useState } from "react";
import type { Experience, UIState } from "./core/Experience";
import Fallback from "./fallback/Fallback";
import { loveLetter } from "./content/loveLetter";

const params = new URLSearchParams(location.search);
const FILM = params.has("film");
const MANUAL = params.has("manual");

function hasWebGL2() {
  if (params.has("fallback")) return false;
  try {
    return !!document.createElement("canvas").getContext("webgl2");
  } catch {
    return false;
  }
}

declare global {
  interface Window {
    __garden?: Experience;
  }
}

export default function App() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const engine = useRef<Experience | null>(null);
  const [ui, setUi] = useState<UIState | null>(null);
  const [fallback, setFallback] = useState(() => !hasWebGL2());

  useEffect(() => {
    if (fallback) return;
    let dead = false;
    let timer = 0;
    const el = canvas.current!;
    const lost = (e: Event) => {
      e.preventDefault();
      setFallback(true);
    };
    el.addEventListener("webglcontextlost", lost);
    import("./core/Experience")
      .then(({ Experience }) =>
        dead ? null : Experience.create(el, stage.current!, {
          film: FILM,
          manual: MANUAL,
          tier: FILM ? "high" : undefined,
          reduced: params.has("reduced") || (!FILM && matchMedia("(prefers-reduced-motion: reduce)").matches),
        }),
      )
      .then((x) => {
        if (!x) return;
        if (dead) return x.dispose();
        engine.current = window.__garden = x;
        x.subscribe(setUi);
        timer = window.setInterval(() => x.refresh(), 200);
        // development preview: ?scene=3 jumps straight to a chapter while you edit words
        const jump = Number(params.get("scene"));
        if (import.meta.env.DEV && jump > 0) x.goto(jump, 99);
      })
      .catch((err) => {
        console.warn("Garden fell back to 2D:", err);
        setFallback(true);
      });
    return () => {
      dead = true;
      clearInterval(timer);
      el.removeEventListener("webglcontextlost", lost);
      engine.current?.dispose();
      engine.current = null;
    };
  }, [fallback]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const x = engine.current;
      if (!x || (e.target as HTMLElement).tagName === "BUTTON") return;
      if (e.key === "ArrowRight" || e.key === " " || e.key === "Enter") x.state().cta && (x.sceneIndex === 0 ? x.begin() : x.next());
      if (e.key === "ArrowLeft") x.back();
      if (e.key === "Escape") x.secretFor >= 0 ? x.closeSecret() : x.free && x.returnToGarden();
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, []);

  if (fallback) return <Fallback />;
  const x = engine.current;
  const invitation = ui?.scene === 0 && ui.cta === loveLetter.openingInvitation;

  return (
    <main className={`garden ${FILM ? "film" : ""}`}>
      <div className="frame">
        <canvas ref={canvas} aria-label={loveLetter.title} />
        <div className={`scrim ${ui && ui.scene > 0 ? "on" : ""}`} />
        <div ref={stage} className="stage" aria-live="polite" />
      </div>

      {!ui && (
        <div className="loading" aria-label="loading">
          {loveLetter.recipient[0]}
        </div>
      )}

      {ui && x && !FILM && (
        <div className="controls">
          <div className="top">
            {ui.canBack ? (
              <button className="quiet" onClick={() => x.back()}>
                ‹ Erja3
              </button>
            ) : (
              <span />
            )}
            <div className="tools">
              {!ui.free && ui.scene > 0 && !ui.atEnd && (
                <button className="quiet" onClick={() => x.toggleAuto()} aria-pressed={ui.auto}>
                  {ui.auto ? "b ra7tek" : "khalliha temchi"}
                </button>
              )}
              {ui.auto && !ui.free && (
                <button className="quiet" onClick={() => x.togglePause()} aria-label={ui.paused ? "resume" : "pause"}>
                  {ui.paused ? "▷" : "❚❚"}
                </button>
              )}
              <button className="quiet motion" onClick={() => x.setReduced(!ui.reduced)} aria-pressed={ui.reduced} aria-label="reduced motion" title="7araka a9al">
                {ui.reduced ? "〰̸" : "〰"}
              </button>
              <button className="quiet sound" onClick={() => x.enableSound(!ui.sound)} aria-pressed={ui.sound} aria-label="sound">
                <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.4">
                  <path d="M4 9.5h3.5L12 6v12l-4.500-3.500H4z" />
                  {ui.sound ? <path d="M15.500 9c1.500 1.700 1.500 4.300 0 6M18 7c2.600 2.900 2.600 7.100 0 10" /> : <path d="M15.500 9.500l5 5m0-5l-5 5" />}
                </svg>
              </button>
            </div>
          </div>

          <div className="bottom">
            {ui.secret === "available" && !ui.auto && (
              <button className="sirr" onClick={() => x.openSecret()}>
                ✦ Famma sirr <small>(dghott 3al warda)</small>
              </button>
            )}
            {ui.secret === "open" && (
              <button className="cta" onClick={() => x.closeSecret()}>
                Rajja3 el 7rouf
              </button>
            )}
            {invitation ? (
              <button className="cta invite" onClick={() => x.begin()}>
                {ui.cta}
              </button>
            ) : (
              ui.cta &&
              ui.scene > 0 && (
                <button className="cta" onClick={() => x.next()}>
                  {ui.cta}
                </button>
              )
            )}
            {ui.atEnd && !ui.free && (
              <div className="row">
                <button className="cta" onClick={() => x.explore()}>
                  Ektachef el jnina
                </button>
                <button className="quiet" onClick={() => x.replay()}>
                  3awed men louel
                </button>
              </div>
            )}
            {ui.free && (
              <div className="row">
                <button className="cta" onClick={() => x.returnToGarden()}>
                  {ui.focused >= 0 ? "Lel bouquet" : "Erja3"}
                </button>
                <button className="quiet" onClick={() => x.replay()}>
                  3awed men louel
                </button>
              </div>
            )}
            {ui.visited > 0 && !ui.atEnd && (
              <div className="dots" role="navigation">
                {loveLetter.chapters.slice(0, 6).map((c, i) => (
                  <button
                    key={c.id}
                    disabled={!(ui.visited & (1 << i))}
                    className={ui.chapter === i || ui.focused === i ? "here" : ""}
                    onClick={() => (ui.free ? x.focusRose(i) : x.goChapter(i))}
                    aria-label={c.title}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </main>
  );
}
