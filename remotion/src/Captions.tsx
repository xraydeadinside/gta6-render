import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import type { Word } from "./types";

// Word-by-word captions, Vexies style: bold caps, white with dark outline,
// keyword in colour; a short group of words is shown, the current word pops.
const GROUP = 4;

export const Captions: React.FC<{ words: Word[] }> = ({ words }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const idx = words.findIndex((w) => t >= w.start && t < w.end + 0.35);
  if (idx < 0) return null;
  // groups of up to GROUP words that never span a pause — words from the previous line never reappear with the next one
  let g0 = 0;
  for (let i = 1, n = 1; i <= idx; i++) {
    if (n >= GROUP || words[i].start - words[i - 1].end > 0.6) { g0 = i; n = 1; } else n++;
  }
  let g1 = g0 + 1;
  while (g1 < words.length && g1 - g0 < GROUP && words[g1].start - words[g1 - 1].end <= 0.6) g1++;
  const group = words.slice(g0, g1);
  const groupEnd = group[group.length - 1].end;
  if (t > groupEnd + 0.35) return null;

  return (
    <AbsoluteFill style={{ justifyContent: "flex-end", alignItems: "center", paddingBottom: 118 }}>
      <div style={{ display: "flex", gap: 34, flexWrap: "wrap", justifyContent: "center", maxWidth: 1500 }}>
        {group.map((w, i) => {
          const shown = t >= w.start;
          const active = t >= w.start && t < w.end;
          // word entry: blur 6->0 and opacity 0->1 over 4 frames, no scale pop (pro-motion-video)
          const k = interpolate(frame - Math.round(w.start * fps), [0, 4], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
          const scale = active ? 1.04 : 1;
          return (
            <span
              key={g0 + i}
              style={{
                fontFamily: "Anton",
                fontSize: 74,
                letterSpacing: 1,
                textTransform: "uppercase",
                color: w.color ?? "#FFFFFF",
                opacity: shown ? k : 0,
                filter: shown && k < 1 ? `blur(${6 * (1 - k)}px)` : undefined,
                transform: `scale(${scale})`,
                display: "inline-block",
                WebkitTextStroke: "6px #0b0b0b",
                paintOrder: "stroke fill",
                textShadow: "0 6px 14px rgba(0,0,0,0.65)",
              }}
            >
              {w.text}
            </span>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
