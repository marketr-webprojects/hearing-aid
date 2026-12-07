"use client";

import { useEffect, useRef, useState } from "react";
import { useSettings } from "@/components/site/SettingsProvider";

// Site-wide festive layer: snowfall + a holiday ribbon + a garland of twinkling
// lights. December-only decoration — remove <Holiday /> from the site layout to
// retire it. Ported from the "Linaw Dinig — Christmas Edition" mockup.

const SNOW_CHARS = ["❄", "❅", "❆", "•"];
const BULB_COLORS = ["#ff4d4d", "#ffd84d", "#4dd2ff", "#6bff8f", "#ff7ad1"];

type Flake = {
  char: string;
  left: number; // vw
  size: number; // px
  dur: number; // s
  delay: number; // s
  drift: number; // px, horizontal travel
  op: number; // peak opacity (depth cue)
};

function makeFlakes(count = 80): Flake[] {
  return Array.from({ length: count }, () => {
    const depth = Math.random(); // 0 (far/small/slow) .. 1 (near/big/fast)
    return {
      char: SNOW_CHARS[Math.floor(Math.random() * SNOW_CHARS.length)],
      left: Math.random() * 100,
      size: 6 + depth * 16,
      dur: Math.max(4, 20 - depth * 15 + (Math.random() * 3 - 1.5)),
      delay: Math.random() * 14,
      drift: Math.random() * 120 - 60,
      op: +(0.4 + depth * 0.5).toFixed(2),
    };
  });
}

// Drooping "U" swags of string lights across the viewport. Bulbs are placed by
// measuring each rendered path, so this builds the SVG imperatively on the client.
const WIRE = "rgba(18,58,42,.35)";
const GLOW_COLORS = [
  "#ff4d4d",
  "#ffd84d",
  "#4dd2ff",
  "#6bff8f",
  "#ff7ad1",
  "#ffa64d",
];

// Gift boxes scattered behind the translucent sections. Static vw/vh positions
// (no random) so SSR and client markup match; fixed, so they sit still like the
// lights while the sections scroll over them.
const GIFTS = [
  { x: 6, y: 16, s: 48, r: -12, o: 0.6 },
  { x: 23, y: 58, s: 62, r: 8, o: 0.55 },
  { x: 39, y: 30, s: 40, r: -6, o: 0.5 },
  { x: 57, y: 70, s: 66, r: 10, o: 0.6 },
  { x: 73, y: 22, s: 46, r: -14, o: 0.55 },
  { x: 88, y: 54, s: 58, r: 6, o: 0.6 },
  { x: 13, y: 82, s: 52, r: 12, o: 0.5 },
  { x: 47, y: 90, s: 44, r: -8, o: 0.5 },
  { x: 81, y: 84, s: 60, r: 14, o: 0.55 },
  { x: 33, y: 7, s: 42, r: 6, o: 0.5 },
];

function buildLights(svg: SVGSVGElement) {
  const NS = "http://www.w3.org/2000/svg";
  const W = window.innerWidth;
  const H = window.innerHeight;
  svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
  svg.replaceChildren();

  type Pt = { x: number; y: number };
  type Swag = { pts: Pt[]; droop: number; horiz?: boolean };
  const swags: Swag[] = [];

  const dips = 5;
  const top: Pt[] = [];
  for (let i = 0; i <= dips; i++) top.push({ x: (W / dips) * i, y: 16 });
  swags.push({ pts: top, droop: 100 });

  const left: Pt[] = [];
  const right: Pt[] = [];
  for (let i = 0; i <= 4; i++) {
    const y = 120 + i * ((H - 160) / 4);
    left.push({ x: 14, y });
    right.push({ x: W - 14, y });
  }
  // side strings frame the page down the left/right margins (the centered
  // content clears them on normal widths). No mid-page swags: a fixed overlay
  // can't sit behind the opaque sections, so they'd only cross the content.
  swags.push({ pts: left, droop: 55, horiz: true });
  swags.push({ pts: right, droop: -55, horiz: true });

  let ci = 0;
  for (const sw of swags) {
    for (let s = 0; s < sw.pts.length - 1; s++) {
      const a = sw.pts[s];
      const b = sw.pts[s + 1];
      const cx = sw.horiz ? (a.x + b.x) / 2 + sw.droop : (a.x + b.x) / 2;
      const cy = sw.horiz ? (a.y + b.y) / 2 : (a.y + b.y) / 2 + sw.droop;
      const path = document.createElementNS(NS, "path");
      path.setAttribute("fill", "none");
      path.setAttribute("stroke", WIRE);
      path.setAttribute("stroke-width", "2");
      path.setAttribute("d", `M ${a.x} ${a.y} Q ${cx} ${cy} ${b.x} ${b.y}`);
      svg.appendChild(path);

      const len = path.getTotalLength();
      const bulbs = Math.max(4, Math.round(len / 46));
      for (let k = 0; k <= bulbs; k++) {
        const p = path.getPointAtLength((len / bulbs) * k);
        const col = GLOW_COLORS[ci++ % GLOW_COLORS.length];
        const c = document.createElementNS(NS, "circle");
        c.setAttribute("class", "ld-glow");
        c.setAttribute("cx", String(p.x));
        c.setAttribute("cy", String(p.y + 6));
        c.setAttribute("r", "6");
        c.setAttribute("fill", col);
        c.style.filter = `drop-shadow(0 0 8px ${col})`;
        c.style.animationDelay = `${(k + ci) * 0.09}s`;
        svg.appendChild(c);
      }
    }
  }
}

export function Holiday() {
  const { name } = useSettings();
  // Generated on the client only — random/measured values would mismatch SSR hydration.
  const [flakes, setFlakes] = useState<Flake[]>([]);
  const [bulbs, setBulbs] = useState(0);
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    setFlakes(makeFlakes());
    const rebuild = () => {
      // floor+1 keeps the last bulb (left = i*40+14, 10px wide) inside the
      // viewport — ceil pushed it past the right edge and scrolled the page.
      setBulbs(Math.floor((window.innerWidth - 24) / 40) + 1);
      if (svgRef.current) buildLights(svgRef.current);
    };
    rebuild();
    let t: ReturnType<typeof setTimeout>;
    const onResize = () => {
      clearTimeout(t);
      t = setTimeout(rebuild, 250);
    };
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("resize", onResize);
      clearTimeout(t);
    };
  }, []);

  return (
    <>
      {/* background U-arched string lights — fixed layer BEHIND the sections
          (-z-10, above the .holiday page wash). Holiday sections are slightly
          translucent so these glow faintly through instead of being covered. */}
      <svg
        ref={svgRef}
        aria-hidden
        preserveAspectRatio="none"
        className="pointer-events-none fixed inset-0 -z-10 h-full w-full"
        style={{ opacity: 0.6 }}
      />

      {/* gift boxes — same behind layer, scattered so the content area isn't bare */}
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
      >
        {GIFTS.map((g, i) => (
          <span
            key={i}
            className="absolute select-none"
            style={{
              left: `${g.x}vw`,
              top: `${g.y}vh`,
              fontSize: `${g.s}px`,
              opacity: g.o,
              transform: `rotate(${g.r}deg)`,
            }}
          >
            🎁
          </span>
        ))}
      </div>

      {/* snowfall — fixed, behind the sticky header (z-50), never catches clicks */}
      <div
        className="ld-snow pointer-events-none fixed inset-0 z-40 overflow-hidden"
        aria-hidden
      >
        {flakes.map((f, i) => (
          <span
            key={i}
            className="absolute -top-2 leading-none text-white"
            style={{
              left: `${f.left}vw`,
              fontSize: `${f.size}px`,
              opacity: f.op,
              // cool dark outline so white flakes stay legible on pale backgrounds/cards
              textShadow:
                "0 0 1px rgba(30,60,80,.65), 0 1px 4px rgba(30,60,80,.45)",
              animation: `ld-snow-fall ${f.dur}s linear ${f.delay}s infinite`,
              // consumed by the ld-snow-fall keyframes
              ["--drift" as string]: `${f.drift}px`,
              ["--op" as string]: f.op,
            }}
          >
            {f.char}
          </span>
        ))}
      </div>

      {/* holiday ribbon (scrolls away above the sticky header) */}
      <div
        className="relative z-40 px-4 py-2 text-center text-sm font-medium text-white"
        style={{ background: "linear-gradient(90deg, #b3122a, #8a0d20)" }}
      >
        🎄 <b className="font-bold">Season&rsquo;s Greetings from {name}</b> —
        wishing you a Christmas of clear hearing 🎁
      </div>

      {/* garland scallop */}
      <div
        aria-hidden
        className="relative z-40 h-3.5"
        style={{
          background:
            "radial-gradient(circle at 10px 0, #0f5132 7px, transparent 8px)",
          backgroundSize: "40px 16px",
          backgroundRepeat: "repeat-x",
          filter: "drop-shadow(0 2px 2px rgba(0,0,0,.08))",
        }}
      />
      {/* twinkling bulbs hanging off the garland */}
      <div aria-hidden className="relative z-40 h-0">
        {Array.from({ length: bulbs }).map((_, i) => (
          <span
            key={i}
            className="ld-bulb absolute top-0.5 size-2.5 rounded-full"
            style={{
              left: `${i * 40 + 14}px`,
              color: BULB_COLORS[i % BULB_COLORS.length],
              background: BULB_COLORS[i % BULB_COLORS.length],
              animationDelay: `${i * 0.12}s`,
            }}
          />
        ))}
      </div>
    </>
  );
}
