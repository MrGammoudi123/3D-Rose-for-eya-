/** For devices without WebGL2: the same letter, with roses of letters painted on a 2D canvas. */
import { useEffect, useRef, useState } from "react";
import { loveLetter as L } from "../content/loveLetter";
import { petalPoint, rosePetals } from "../garden/petal";
import { elapsedSince, zonedInstant } from "../core/time";

function paintRose(cv: HTMLCanvasElement, seed: number, colors: { deep: string; mid: string; light: string; edge: string }, bloom: number, text: string) {
  const size = 720;
  cv.width = cv.height = size;
  const g = cv.getContext("2d")!;
  const petals = rosePetals(seed, 26);
  const chars = Array.from(text.replace(/\s+/g, " "));
  let c = 0;
  const tilt = 0.82;
  const project = (p: number[]) => {
    const y = p[1] * Math.cos(tilt) - p[2] * Math.sin(tilt);
    const z = p[1] * Math.sin(tilt) + p[2] * Math.cos(tilt);
    return { x: size / 2 + p[0] * 270, y: size / 2 - (y - 0.1) * 270, z };
  };
  // painter's algorithm: far petals first
  const order = petals
    .map((p) => ({ p, z: project(petalPoint(0, 0.6, p, bloom)).z }))
    .sort((a, b) => a.z - b.z);
  for (const { p } of order) {
    const outline = [];
    for (let i = 0; i <= 10; i++) outline.push(project(petalPoint(-1, i / 10, p, bloom)));
    for (let i = 0; i <= 16; i++) outline.push(project(petalPoint(-1 + i / 8, 1, p, bloom)));
    for (let i = 10; i >= 0; i--) outline.push(project(petalPoint(1, i / 10, p, bloom)));
    g.beginPath();
    outline.forEach((q, i) => (i ? g.lineTo(q.x, q.y) : g.moveTo(q.x, q.y)));
    g.fillStyle = colors.deep;
    g.globalAlpha = 0.9;
    g.fill();
    g.strokeStyle = colors.edge;
    g.globalAlpha = 0.45;
    g.lineWidth = 1.3;
    g.stroke();
    g.font = '600 15px "Cormorant Garamond", Georgia, serif';
    g.textAlign = "center";
    for (let v = 0.3; v <= 0.95; v += 0.11)
      for (let u = -0.9; u <= 0.9; u += 0.17) {
        const q = project(petalPoint(u, v, p, bloom));
        g.fillStyle = v > 0.7 ? colors.light : colors.mid;
        g.globalAlpha = 0.35 + 0.65 * v;
        g.fillText(chars[c++ % chars.length], q.x, q.y);
      }
    g.globalAlpha = 1;
  }
}

export default function Fallback() {
  const ref = useRef<HTMLCanvasElement>(null);
  const [page, setPage] = useState(0);
  const [, tick] = useState(0);
  const pages = [
    { title: L.recipient, lines: L.openingMessages.slice(1), rose: L.chapters[0] },
    ...L.chapters.map((c) => ({ title: c.title, lines: [...c.messages, ...c.personalMemories, c.secretMessage].filter(Boolean), rose: c })),
    { title: "", lines: L.unwrittenRose.messages, rose: { ...L.unwrittenRose, bloomStage: 0.2 } },
    { title: L.finale.declaration, lines: [L.finale.names, L.finale.date, L.finale.closingMessage, L.finale.signatureLine], rose: L.chapters[4] },
  ];
  const p = pages[page];
  const last = page === pages.length - 1;

  useEffect(() => {
    document.fonts.load('600 15px "Cormorant Garamond"').finally(() => {
      if (ref.current) paintRose(ref.current, p.rose.seed, p.rose.palette, p.rose.bloomStage, p.lines.join(" "));
    });
  }, [page]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const id = setInterval(() => tick((n) => n + 1), 1000);
    return () => clearInterval(id);
  }, []);

  const start = zonedInstant(L.startDate, L.startTime, L.timeZone);
  const e = start !== null ? elapsedSince(start, Date.now()) : null;

  return (
    <main className="fallback">
      <canvas ref={ref} key={page} aria-hidden="true" />
      <section key={`t${page}`}>
        <h1>{p.title}</h1>
        {p.lines.map((l) => (
          <p key={l}>{l}</p>
        ))}
        {last && e && !e.future && (
          <p className="fallback-count">
            {L.counterHeading} {e.days} nhar · {e.hours} sa3a · {e.minutes} d9i9a · {e.seconds} theniya
          </p>
        )}
      </section>
      <nav>
        {page > 0 && (
          <button className="quiet" onClick={() => setPage(page - 1)}>
            Erja3
          </button>
        )}
        <button className="cta" onClick={() => setPage(last ? 0 : page + 1)}>
          {last ? "3awed men louel" : page === 0 ? L.openingInvitation : "Kammel"}
        </button>
      </nav>
    </main>
  );
}
