import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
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
  const g0 = Math.floor(idx / GROUP) * GROUP;
  const group = words.slice(g0, g0 + GROUP);
  const groupEnd = group[group.length - 1].end;
  if (t > groupEnd + 0.35) return null;

  return (
    <AbsoluteFill style={{ justifyContent: "flex-end", alignItems: "center", paddingBottom: 118 }}>
      <div style={{ display: "flex", gap: 34, flexWrap: "wrap", justifyContent: "center", maxWidth: 1500 }}>
        {group.map((w, i) => {
          const shown = t >= w.start;
          const active = t >= w.start && t < w.end;
          const pop = spring({ frame: frame - Math.round(w.start * fps), fps, config: { damping: 12, stiffness: 220 } });
          const scale = shown ? interpolate(pop, [0, 1], [0.6, active ? 1.08 : 1]) : 0.6;
          return (
            <span
              key={g0 + i}
              style={{
                fontFamily: "Anton",
                fontSize: 74,
                letterSpacing: 1,
                textTransform: "uppercase",
                color: w.color ?? "#FFFFFF",
                opacity: shown ? 1 : 0,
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
