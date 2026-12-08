// Devices for "Never Help Animals in GTA 6" (pro-motion-video doctrine):
// - Choice: game-style options + an oversized cursor whose CLICK ignites the cut to the consequence
// - Verdict: rubber stamp that ARRIVES (Z backward, 1.35 -> 1) + running score with a slot-machine digit roll
// - Chapter: encounter title with a waterfall word entry, dead still after landing, exits LEFT (the current)
// Eases follow the doctrine: arrivals power4/expo.out, exits power4.in, no default springs, no idle wobble.
import React from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame, useVideoConfig } from "remotion";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const OUT5 = Easing.out(Easing.poly(5)); // power4.out
const IN5 = Easing.in(Easing.poly(5)); // power4.in
const EXPO = Easing.out(Easing.exp); // expo.out
const INOUT3 = Easing.inOut(Easing.cubic); // power2.inOut (camera / cursor travel)

const INK = "#0B0B0B";
const YELLOW = "#FFD23F";
const font: React.CSSProperties = { fontFamily: "Anton", textTransform: "uppercase", paintOrder: "stroke fill" };
const stroke = (px: number): React.CSSProperties => ({ WebkitTextStroke: `${px}px ${INK}`, textShadow: "0 8px 22px rgba(0,0,0,0.55)" });

// waterfall entry: words rise in from below with binary opacity, shrinking intervals (x0.84), expo.out
const useWaterfall = (n: number, startF: number, weights: number[]) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  let t = startF;
  return Array.from({ length: n }).map((_, i) => {
    const s = t;
    t += Math.max(1, Math.round(5 * Math.pow(0.84, i)));
    const w = weights[i] ?? 1;
    const dur = Math.round((w >= 1 ? 0.18 : 0.13) * fps);
    const dy = w >= 1 ? 70 : 42;
    const p = interpolate(frame, [s, s + dur], [1, 0], { ...clamp, easing: EXPO });
    return { visible: frame >= s, y: dy * p };
  });
};

// exit along the current: last `sec` seconds, power4.in, 230 px left, blur to 8 px, layer fades out by the cut
const useCurrentExit = (dur: number, sec = 0.3) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const len = Math.round(dur * fps), outF = Math.round(sec * fps);
  const p = interpolate(frame, [len - outF, len], [0, 1], { ...clamp, easing: IN5 });
  return { x: -230 * p, blur: 8 * p, opacity: interpolate(frame, [len - outF, len - 1], [1, 0], { ...clamp, easing: Easing.in(Easing.cubic) }) };
};

const Cursor: React.FC<{ squash: number }> = ({ squash }) => (
  <svg width={120} height={150} viewBox="0 0 40 50" style={{ transform: `scale(${squash})`, transformOrigin: "10% 8%", filter: "drop-shadow(0 10px 14px rgba(0,0,0,0.55))" }}>
    <path d="M3 2 L3 40 L13 31 L20 47 L27 44 L20 28 L34 28 Z" fill="#FFFFFF" stroke={INK} strokeWidth={3} strokeLinejoin="round" />
  </svg>
);

// keycap glyph drawn as an outlined square (not a console icon)
const Key: React.FC<{ on: boolean }> = ({ on }) => (
  <div style={{ width: 62, height: 62, borderRadius: 12, border: `6px solid ${INK}`, background: on ? YELLOW : "#FFFFFF", boxShadow: "0 6px 0 rgba(0,0,0,0.45)", flex: "none" }} />
);

export const Choice: React.FC<{ options: string[]; pick: number; clickAt: number; dur: number }> = ({ options, pick, clickAt }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const clickF = Math.round(clickAt * fps);
  const words = useWaterfall(options.length, 0, options.map(() => 1));
  const clicked = frame >= clickF;
  // option centres (px) — two options side by side, centred, lower third (y 760)
  const cx = options.length === 2 ? [600, 1320] : [960];
  const target = { x: cx[pick] + 40, y: 790 };
  // cursor travels in along the current (from the right edge) and lands 2 frames before the click
  const travelF = Math.round(0.55 * fps);
  const p = interpolate(frame, [clickF - travelF - 2, clickF - 2], [0, 1], { ...clamp, easing: INOUT3 });
  const cur = { x: interpolate(p, [0, 1], [1980, target.x]), y: interpolate(p, [0, 1], [980, target.y]) };
  const squash = frame >= clickF && frame < clickF + 3 ? 0.92 : 1;
  return (
    <AbsoluteFill>
      {options.map((o, i) => {
        const on = clicked && i === pick;
        const dim = clicked && i !== pick;
        return (
          <div key={i} style={{ position: "absolute", left: cx[i], top: 730, transform: `translate(-50%, ${words[i].y}px)`, opacity: words[i].visible ? (dim ? 0.35 : 1) : 0, display: "flex", alignItems: "center", gap: 22 }}>
            <Key on={on} />
            <div style={{ ...font, ...stroke(10), fontSize: 92, lineHeight: 1, color: on ? YELLOW : "#FFFFFF", whiteSpace: "nowrap" }}>{o}</div>
          </div>
        );
      })}
      <div style={{ position: "absolute", left: cur.x, top: cur.y, opacity: p > 0 ? 1 : 0 }}>
        <Cursor squash={squash} />
      </div>
    </AbsoluteFill>
  );
};

// one digit that rolls from a to b like a slot machine (0.1 s per step)
const Roll: React.FC<{ a: number; b: number; at: number }> = ({ a, b, at }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const steps = Math.max(0, b - a);
  const stepF = Math.round(0.1 * fps);
  const k = Math.min(steps, Math.max(0, Math.floor((frame - at) / stepF) + (frame >= at ? 1 : 0)));
  const local = frame >= at && k < steps ? ((frame - at) % stepF) / stepF : 0;
  const v = a + k;
  return (
    <span style={{ display: "inline-block", overflow: "hidden", height: "1.05em", verticalAlign: "bottom" }}>
      <span style={{ display: "block", transform: `translateY(${-local * 100}%)` }}>
        <span style={{ display: "block", color: b !== a && frame >= at ? YELLOW : "#FFFFFF" }}>{v}</span>
        <span style={{ display: "block" }}>{v + 1}</span>
      </span>
    </span>
  );
};

export const Verdict: React.FC<{ text: string; color: string; good: number; bad: number; prevGood: number; prevBad: number; dur: number; final?: boolean }> = ({ text, color, good, bad, prevGood, prevBad, dur, final }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const inF = Math.round(0.16 * fps);
  const p = interpolate(frame, [0, inF], [0, 1], { ...clamp, easing: OUT5 });
  const scale = interpolate(p, [0, 1], [1.35, 1]); // arrival: shrinking scale = Z backward
  const exit = useCurrentExit(dur, 0.28);
  const scoreAt = Math.round(0.3 * fps);
  const scoreIn = interpolate(frame, [scoreAt - 6, scoreAt + 4], [40, 0], { ...clamp, easing: EXPO });
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", opacity: exit.opacity, translate: `${exit.x}px 0px`, filter: exit.blur > 0.05 ? `blur(${exit.blur}px)` : undefined }}>
      <div style={{ transform: `rotate(-6deg) scale(${scale})`, opacity: frame >= 0 ? 1 : 0, marginTop: -60 }}>
        <div style={{ ...font, ...stroke(14), fontSize: final ? 210 : 178, lineHeight: 1, color, letterSpacing: 2, padding: "6px 34px", border: `12px solid ${color}`, borderRadius: 18, boxShadow: `0 0 0 8px ${INK}, inset 0 0 0 6px ${INK}` }}>{text}</div>
      </div>
      <div style={{ ...font, ...stroke(8), fontSize: 64, color: "#FFFFFF", marginTop: 46, opacity: frame >= scoreAt - 6 ? 1 : 0, transform: `translateY(${scoreIn}px)`, display: "flex", gap: 40 }}>
        <span>good deeds <Roll a={prevGood} b={good} at={scoreAt + 4} /></span>
        <span style={{ color: "#FF3B3B" }}>·</span>
        <span>regrets <Roll a={prevBad} b={bad} at={scoreAt + 10} /></span>
      </div>
    </AbsoluteFill>
  );
};

export const Chapter: React.FC<{ num: number; total: number; title: string; dur: number }> = ({ num, total, title, dur }) => {
  const words = title.split(" ");
  const all = useWaterfall(words.length + 1, 0, [0.6, ...words.map(() => 1)]);
  const exit = useCurrentExit(dur, 0.33);
  return (
    <AbsoluteFill style={{ opacity: exit.opacity, translate: `${exit.x}px 0px`, filter: exit.blur > 0.05 ? `blur(${exit.blur}px)` : undefined }}>
      <div style={{ position: "absolute", left: 96, bottom: 250 }}>
        <div style={{ ...font, ...stroke(8), fontSize: 64, color: YELLOW, opacity: all[0].visible ? 1 : 0, transform: `translateY(${all[0].y}px)` }}>
          #{num} <span style={{ color: "#FFFFFF" }}>/ {total}</span>
        </div>
        <div style={{ display: "flex", gap: 26, flexWrap: "wrap", maxWidth: 1500 }}>
          {words.map((w, i) => (
            <div key={i} style={{ ...font, ...stroke(12), fontSize: 132, lineHeight: 1.02, color: "#FFFFFF", opacity: all[i + 1].visible ? 1 : 0, transform: `translateY(${all[i + 1].y}px)` }}>{w}</div>
          ))}
        </div>
      </div>
    </AbsoluteFill>
  );
};
