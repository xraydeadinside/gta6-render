import React from "react";
import { AbsoluteFill } from "remotion";
import { back, clamp01, E, lerp, tw } from "./ease";
import type { Seg } from "./ease";
import type { Device } from "./types";

// Devices for "worst getaway driver" (motion lab: getaway.html). Each is a pure function of its local time u = t - start.
// Marker strokes use pathLength=1, so a stroke is drawn by dashoffset 1 → 0.
const draw = (u: number, at: number, d: number) => 1 - E["power1.out"](clamp01((u - at) / d));
const ink = "#1C1C1E", red = "#D62B23";

// ---------- sticky note counter ----------
// Slaps on in the top-left corner; "tick" scribbles out the 0 and writes 1; "kill" scribbles the 1 in red and writes a red 0.
export const Counter: React.FC<{ u: number; D: number; d: Extract<Device, { type: "counter" }> }> = ({ u, D, d }) => {
  const inAt = d.enter === false ? -1 : 0.05;
  const k = inAt < 0 ? 1 : E["power4.out"](clamp01((u - inAt) / 0.42)), kr = inAt < 0 ? 1 : back(1.4)(clamp01((u - inAt) / 0.5));
  const ex = d.exit === false ? 0 : E["power3.in"](clamp01((u - (D - 0.32)) / 0.3));
  const y = -150 * (1 - k) - 170 * ex, x = -30 * (1 - k) - 60 * ex, r = -14 + 11 * kr - 6 * ex;
  const tick = d.tick ?? 1e9, kill = d.kill ?? 1e9;
  const P = (dd: string, color: string, w: number, off: number) => (
    <path d={dd} pathLength={1} fill="none" stroke={color} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={1} strokeDashoffset={off} />
  );
  return (
    <div style={{ position: "absolute", left: 64, top: 54, width: 310, height: 270, transformOrigin: "40% 0%", transform: `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${r.toFixed(2)}deg)`, opacity: u < inAt ? 0 : 1 }}>
      <div style={{ position: "absolute", inset: 0, background: "linear-gradient(172deg, #FFF3A6 0%, #FFE877 55%, #F9DC5C 100%)",
        boxShadow: `0 ${lerp(34, 10, k).toFixed(1)}px ${lerp(40, 16, k).toFixed(1)}px rgba(0,0,0,${lerp(0.12, 0.3, k).toFixed(3)}), 0 2px 3px rgba(0,0,0,.18)` }} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: 46, background: "linear-gradient(#F4DA5E, rgba(244,218,94,0))", opacity: 0.55 }} />
      <div style={{ position: "absolute", right: 0, bottom: 0, width: 120, height: 60, background: "linear-gradient(160deg, rgba(0,0,0,0) 55%, rgba(0,0,0,.10) 100%)" }} />
      <div style={{ position: "absolute", left: 26, top: 26, right: 18, font: '28px/34px "Permanent Marker", cursive', color: ink, letterSpacing: 0.5 }}>SUCCESSFUL<br />GETAWAYS:</div>
      <svg width={310} height={270} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
        {P("M84 132 C58 132 50 168 52 196 C54 228 70 248 90 246 C112 244 122 214 120 186 C118 156 108 132 84 132 Z", ink, 11, 0)}
        {P("M46 150 L128 142 L44 176 L130 168 L46 204 L130 196 L50 232 L126 228", ink, 8, draw(u, tick, 0.24))}
        {P("M166 160 C176 150 184 142 192 132 L194 246", ink, 11, draw(u, tick + 0.26, 0.22))}
        {P("M150 168 C174 182 196 200 222 222 M154 228 C178 206 200 188 224 160", red, 10, draw(u, kill, 0.26))}
        {P("M256 236 C236 236 228 214 230 196 C232 174 244 162 258 164 C274 166 280 186 278 204 C276 224 270 236 256 236 Z", red, 9, draw(u, kill + 0.32, 0.3))}
      </svg>
    </div>
  );
};

// ---------- rules board ----------
// Index cards on the evidence-board wall. Cards pin one by one, the camera pushes into a card, a red marker crosses it out.
const RX = [640, 1500, 2360], RY = [640, 590, 650], RR = [-3, 2, -1.5];
export const Rules: React.FC<{ u: number; D: number; d: Extract<Device, { type: "rules" }> }> = ({ u, D, d }) => {
  const pinAt = d.pinAt ?? [-1, -1, -1];
  const xs: Seg[] = [], ys: Seg[] = [], ss: Seg[] = [];
  for (const f of d.focus ?? []) { xs.push([f.at, 0.55, "power2.inOut", RX[f.i] ?? 1500]); ys.push([f.at, 0.55, "power2.inOut", RY[f.i] ?? 640]); ss.push([f.at, 0.55, "power2.inOut", f.i < 0 ? 0.76 : 1.18]); }
  const cx = tw(u, 1500, xs), cy = tw(u, 640, ys);
  let s = tw(u, 0.76, ss);
  const nud = (at: number) => { const q = u - at; return q < 0 || q > 0.3 ? 0 : Math.sin(clamp01(q / 0.3) * Math.PI) * 0.018; };
  for (const m of d.marks ?? []) s += nud(m.at + 0.05) + nud(m.at + 0.27);
  const ex = E["power3.in"](clamp01((u - (D - 0.38)) / 0.32));
  const flash = u < 0.25 ? 0.7 * (1 - E["power2.out"](u / 0.25)) : 0;
  return (
    <AbsoluteFill style={{ overflow: "hidden", background: "#000" }}>
      <div style={{ position: "absolute", left: 0, top: 0, width: 3000, height: 1700, transformOrigin: "0 0", transform: `translate(960px, ${(540 - 1500 * ex).toFixed(1)}px) scale(${s.toFixed(4)}) translate(${-cx}px, ${-cy}px)` }}>
        <div style={{ position: "absolute", left: -2000, top: -2000, width: 7000, height: 5700, background: "#DEDBD3" }} />
        <div style={{ position: "absolute", left: 0, top: 0, width: 3000, height: 1700, background: "radial-gradient(ellipse 55% 60% at 50% 45%, rgba(255,255,255,.6), rgba(255,255,255,0) 72%)" }} />
        {d.rules.map(([key, text], i) => {
          const q = u - pinAt[i];
          if (q < 0) return null;
          const k = E["power4.out"](clamp01(q / 0.32));
          const X = (d.marks ?? []).filter((m) => m.i === i);
          return (
            <div key={i} style={{ position: "absolute", left: RX[i] - 310, top: RY[i] - 165, width: 620, height: 330, background: "#FCFBF7", transformOrigin: "50% 8%",
              transform: `translateY(${(-40 * (1 - k)).toFixed(1)}px) scale(${(1.08 - 0.08 * k).toFixed(4)}) rotate(${(RR[i] + 5 * (1 - k)).toFixed(2)}deg)`,
              boxShadow: `0 ${lerp(50, 22, k).toFixed(1)}px ${lerp(60, 40, k).toFixed(1)}px rgba(0,0,0,${lerp(0.12, 0.22, k).toFixed(3)}), 0 3px 6px rgba(0,0,0,.18)` }}>
              <div style={{ position: "absolute", left: 0, right: 0, top: 96, bottom: 0, background: "repeating-linear-gradient(#FCFBF7 0 42px, #C9D8EA 42px 44px)" }} />
              <div style={{ position: "absolute", left: 0, right: 0, top: 92, height: 3, background: "#E8A3A3" }} />
              <div style={{ position: "absolute", left: 40, top: 30, font: '34px "Special Elite", monospace', color: "#6B6355", letterSpacing: 2 }}>{key}</div>
              <div style={{ position: "absolute", left: 40, right: 40, top: 128, font: '54px/88px "Special Elite", monospace', color: "#1E1B16", whiteSpace: "pre-line" }}>{text}</div>
              <div style={{ position: "absolute", left: 296, top: 14, width: 30, height: 30, borderRadius: "50%", background: "radial-gradient(circle at 34% 30%, #FFB3AA 0, #E53935 30%, #9B1111 100%)", boxShadow: "4px 8px 8px rgba(0,0,0,.35)" }} />
              {X.length ? (
                <svg width={620} height={330} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
                  {X.map((m, j) => (
                    <React.Fragment key={j}>
                      <path d="M70 76 C220 150 400 226 560 290" pathLength={1} fill="none" stroke={red} strokeWidth={22} strokeLinecap="round" strokeDasharray={1} strokeDashoffset={draw(u, m.at, 0.17)} />
                      <path d="M548 62 C410 150 250 220 84 296" pathLength={1} fill="none" stroke={red} strokeWidth={22} strokeLinecap="round" strokeDasharray={1} strokeDashoffset={draw(u, m.at + 0.22, 0.17)} />
                    </React.Fragment>
                  ))}
                </svg>
              ) : null}
            </div>
          );
        })}
      </div>
      {flash > 0.002 ? <AbsoluteFill style={{ background: "#fff", opacity: flash }} /> : null}
    </AbsoluteFill>
  );
};

// ---------- black title card ----------
// Hard cut to black; words land one by one from below (binary opacity, power4.out), intervals shrink ×0.84; then dead still.
export const TitleCard: React.FC<{ u: number; d: Extract<Device, { type: "title" }> }> = ({ u, d }) => {
  const FS = d.size ?? 120, LH = 138;
  let at = 0.12, gap = 0.17;
  return (
    <AbsoluteFill style={{ background: "#0A0A0A", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", paddingTop: 20 }}>
      {d.lines.map((line, li) => (
        <div key={li} style={{ display: "flex", gap: 38, height: LH, alignItems: "flex-start" }}>
          {line.map((w0, j) => {
            const acc = w0.startsWith("*"), w = w0.replace("*", "");
            const q = u - at, dd = acc ? 0.2 : 0.15, dist = acc ? 80 : 56;
            at += gap; gap *= 0.84;
            const k = E["power4.out"](clamp01(q / dd));
            return (
              <div key={j} style={{ transform: `translateY(${(dist * (1 - k)).toFixed(1)}px)`, opacity: q < 0 ? 0 : 1, fontFamily: "Archivo, sans-serif", fontWeight: 800, fontStretch: "108%",
                fontSize: FS, lineHeight: 1, letterSpacing: -2, color: acc ? "#FFD23F" : "#F4F2EC", whiteSpace: "nowrap" }}>{w}</div>
            );
          })}
        </div>
      ))}
    </AbsoluteFill>
  );
};

// ---------- hook captions ----------
// Groups of 2–3 words; each word comes in from blur 6 → 0 over 0.13 s, 0.067 s apart, no slide; the group is cut when the next one starts.
export const Caps: React.FC<{ u: number; D: number; d: Extract<Device, { type: "caps" }> }> = ({ u, D, d }) => {
  let g = -1;
  d.groups.forEach((gr, i) => { if (u >= gr.at) g = i; });
  if (g < 0 || u >= D) return null;
  const gr = d.groups[g];
  if (gr.end != null && u >= gr.end) return null;
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: 842, display: "flex", justifyContent: "center", gap: 22, fontFamily: "Archivo, sans-serif", fontWeight: 800, fontSize: 70, lineHeight: 1,
      letterSpacing: -1, color: "#fff", textShadow: "0 4px 18px rgba(0,0,0,.55), 0 1px 3px rgba(0,0,0,.6)" }}>
      {gr.words.map((w, j) => {
        const q = u - gr.at - j * 0.067, k = E["power2.out"](clamp01(q / 0.13));
        return <span key={j} style={{ color: w.startsWith("*") ? "#FFD23F" : undefined, opacity: q < 0 ? 0 : k, filter: `blur(${(6 * (1 - k)).toFixed(2)}px)` }}>{w.replace("*", "")}</span>;
      })}
    </div>
  );
};
