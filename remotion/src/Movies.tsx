// New devices for "Every Movie Rockstar Hid in GTA 6":
// - Clapper: section card styled as a film clapperboard ("EASTER EGG #N")
// - Match: split screen — the GTA shot keeps playing, the original movie scene slides in on a film strip
// - Keyed: chroma-keyed meme video (transparent webm) dropped on top of the game
// - FilmPanel: full cutaway to a movie clip, framed like a projected film reel over a blurred copy of itself
import React from "react";
import { AbsoluteFill, interpolate, OffthreadVideo, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";

const font = { fontFamily: "Anton", textTransform: "uppercase" as const };
const YELLOW = "#FFD23F";
const RED = "#FF3B3B";

const useIO = (dur: number) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const len = Math.round(dur * fps);
  const inS = spring({ frame, fps, config: { damping: 14, stiffness: 160 } });
  const out = interpolate(frame, [len - 8, len], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return { frame, fps, len, inS, out };
};

const Stripes: React.FC<{ h: number }> = ({ h }) => (
  <div style={{ height: h, display: "flex", overflow: "hidden" }}>
    {Array.from({ length: 14 }).map((_, i) => (
      <div key={i} style={{ flex: 1, background: i % 2 ? "#111" : "#f4f4f4", transform: "skewX(-28deg)", marginRight: -1 }} />
    ))}
  </div>
);

// simple section title: no plate, no darkening — just big outlined text popping over the footage
const SimpleCard: React.FC<{ num: number; title: string; dur: number; kicker: string; total: number }> = ({ num, title, dur, kicker, total }) => {
  const { frame, fps, out } = useIO(dur);
  const pop = spring({ frame, fps, config: { damping: 11, stiffness: 200 } });
  const pop2 = spring({ frame: frame - 4, fps, config: { damping: 12, stiffness: 180 } });
  const stroke = { WebkitTextStroke: "10px #0b0b0b", paintOrder: "stroke fill" as const, textShadow: "0 8px 18px rgba(0,0,0,0.55)" };
  return (
    <AbsoluteFill style={{ opacity: out, justifyContent: "center", alignItems: "center", flexDirection: "column", paddingBottom: 120 }}>
      <div style={{ ...font, ...stroke, color: YELLOW, fontSize: 150, lineHeight: 1, transform: `scale(${interpolate(pop, [0, 1], [0.5, 1])})` }}>{kicker} {num}<span style={{ fontSize: 80, color: "#fff" }}> / {total}</span></div>
      <div style={{ ...font, ...stroke, color: "#fff", fontSize: 96, lineHeight: 1.05, marginTop: 10, transform: `translateY(${interpolate(pop2, [0, 1], [40, 0])}px)`, opacity: Math.min(1, Math.max(0, pop2)) }}>{title}</div>
    </AbsoluteFill>
  );
};

export const Clapper: React.FC<{ num: number; title: string; movie: string; dur: number; kicker?: string; total?: number; tag?: string; simple?: boolean }> = ({ num, title, movie, dur, kicker = "easter egg", total = 8, tag = "scene", simple = false }) => {
  if (simple) return <SimpleCard num={num} title={title} dur={dur} kicker={kicker} total={total} />;
  const { frame, fps, out } = useIO(dur);
  const slam = spring({ frame, fps, config: { damping: 9, stiffness: 220 } });
  const armRot = interpolate(frame, [0, 7, 10], [-28, -28, 0], { extrapolateRight: "clamp" });
  const grain = (frame * 37) % 100;
  return (
    <AbsoluteFill style={{ background: "rgba(5,5,8,0.82)", opacity: out, justifyContent: "center", alignItems: "center" }}>
      <div style={{ position: "absolute", inset: 0, opacity: 0.08, backgroundImage: "radial-gradient(#fff 1px, transparent 1px)", backgroundSize: "3px 3px", backgroundPosition: `${grain}px ${grain / 2}px` }} />
      <div style={{ width: 980, transform: `scale(${interpolate(slam, [0, 1], [1.25, 1])}) rotate(${interpolate(slam, [0, 1], [-4, -1.5])}deg)` }}>
        <div style={{ transformOrigin: "0% 100%", transform: `rotate(${armRot}deg)`, border: "6px solid #f4f4f4", borderBottom: "none", borderRadius: "10px 10px 0 0" }}>
          <Stripes h={70} />
        </div>
        <div style={{ background: "#141414", border: "6px solid #f4f4f4", padding: "18px 34px 26px" }}>
          <Stripes h={34} />
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginTop: 18 }}>
            <div style={{ ...font, color: "#f4f4f4", fontSize: 40, letterSpacing: 6 }}>{kicker}</div>
            <div style={{ ...font, color: YELLOW, fontSize: 64 }}>#{num} / {total}</div>
          </div>
          <div style={{ ...font, color: "#fff", fontSize: 118, lineHeight: 1.0, marginTop: 6, textShadow: "0 6px 0 #000" }}>{title}</div>
          <div style={{ display: "flex", gap: 18, marginTop: 14, alignItems: "center" }}>
            <div style={{ ...font, background: RED, color: "#fff", fontSize: 30, padding: "4px 14px", letterSpacing: 3 }}>{tag}</div>
            <div style={{ ...font, color: "#cfcfcf", fontSize: 36, letterSpacing: 2 }}>{movie}</div>
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

const Sprockets: React.FC<{ vertical?: boolean }> = ({ vertical }) => (
  <div style={{ display: "flex", flexDirection: vertical ? "column" : "row", justifyContent: "space-around", alignItems: "center", background: "#0b0b0b", ...(vertical ? { width: 34, height: "100%" } : { height: 30, width: "100%" }) }}>
    {Array.from({ length: vertical ? 9 : 16 }).map((_, i) => (
      <div key={i} style={{ width: vertical ? 16 : 22, height: vertical ? 22 : 14, borderRadius: 3, background: "#e9e2d0" }} />
    ))}
  </div>
);

export const Match: React.FC<{ file: string; from: number; dur: number; label: string; crop?: number; ox?: number; oy?: number; side?: "left" | "right" }> = ({ file, from, dur, label, crop = 1, ox = 0.5, oy = 0.5, side = "right" }) => {
  const { frame, fps, inS, out } = useIO(dur);
  const x = interpolate(inS, [0, 1], [side === "right" ? 900 : -900, 0]);
  const W = 860, H = 484;
  return (
    <AbsoluteFill style={{ opacity: out }}>
      {/* darken the game side a touch so the panel pops */}
      <div style={{ position: "absolute", inset: 0, background: side === "right" ? "linear-gradient(90deg, rgba(0,0,0,0) 40%, rgba(0,0,0,0.55) 100%)" : "linear-gradient(270deg, rgba(0,0,0,0) 40%, rgba(0,0,0,0.55) 100%)" }} />
      <div style={{ position: "absolute", top: 70, [side === "right" ? "left" : "right"]: 60, ...font, fontSize: 46, color: "#fff", background: "#000a", padding: "4px 18px", border: `3px solid ${YELLOW}`, transform: `rotate(-2deg) scale(${inS})` }}>gta 6</div>
      <div style={{ position: "absolute", top: 210, [side]: 50, transform: `translateX(${x}px) rotate(${side === "right" ? 2 : -2}deg)`, boxShadow: "0 30px 80px rgba(0,0,0,0.7)" }}>
        <div style={{ display: "flex", flexDirection: "column", width: W + 68 }}>
          <Sprockets />
          <div style={{ display: "flex" }}>
            <Sprockets vertical />
            <div style={{ width: W, height: H, overflow: "hidden", background: "#000" }}>
              <OffthreadVideo src={staticFile(file)} muted startFrom={Math.round(from * fps)}
                style={{ width: "100%", height: "100%", objectFit: "cover", transform: `scale(${crop})`, transformOrigin: `${ox * 100}% ${oy * 100}%`, filter: "contrast(1.05) saturate(1.1)" }} />
            </div>
            <Sprockets vertical />
          </div>
          <Sprockets />
        </div>
        <div style={{ position: "absolute", bottom: -34, left: 40, ...font, fontSize: 40, color: "#111", background: YELLOW, padding: "4px 16px", transform: "rotate(-3deg)" }}>{label}</div>
      </div>
      {/* projector flicker */}
      <div style={{ position: "absolute", inset: 0, background: "#fff", opacity: frame < 4 ? 0.25 - frame * 0.06 : 0 }} />
    </AbsoluteFill>
  );
};

export const Keyed: React.FC<{ file: string; dur: number; x: number; y: number; w: number; from?: number }> = ({ file, dur, x, y, w, from = 0 }) => {
  const { fps, inS, out } = useIO(dur);
  return (
    <AbsoluteFill style={{ opacity: out }}>
      <div style={{ position: "absolute", left: x, top: y, width: w, transform: `scale(${interpolate(inS, [0, 1], [0.6, 1])})`, transformOrigin: "50% 100%" }}>
        <OffthreadVideo src={staticFile(file)} muted transparent startFrom={Math.round(from * fps)} style={{ width: "100%" }} />
      </div>
    </AbsoluteFill>
  );
};

// full cutaway: the movie clip framed like a projected reel over a blurred copy of itself
export const FilmPanel: React.FC<{ file: string; from: number; dur: number; label?: string; crop?: number; ox?: number; oy?: number; vert?: boolean }> = ({ file, from, dur, label, crop = 1, ox = 0.5, oy = 0.5, vert = false }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const len = Math.round(dur * fps);
  const inS = spring({ frame, fps, config: { damping: 15, stiffness: 150 } });
  const startFrom = Math.round(from * fps);
  const vid = (style: React.CSSProperties) => (
    <OffthreadVideo src={staticFile(file)} muted startFrom={startFrom} style={{ width: "100%", height: "100%", objectFit: "cover", transform: `scale(${crop})`, transformOrigin: `${ox * 100}% ${oy * 100}%`, ...style }} />
  );
  const flick = 0.92 + 0.08 * Math.sin(frame * 1.7) * Math.sin(frame * 0.6);
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <AbsoluteFill style={{ filter: "blur(28px) brightness(0.45) saturate(1.2)", transform: "scale(1.15)" }}>{vid({})}</AbsoluteFill>
      <div style={{ position: "absolute", left: vert ? 723 : 210, top: 120, width: vert ? 474 : 1500, height: 844, transform: `scale(${interpolate(inS, [0, 1], [0.9, 1])})`, boxShadow: "0 0 0 10px #f2ead8, 0 40px 120px rgba(0,0,0,0.8)", overflow: "hidden", filter: `brightness(${flick})` }}>
        {vid({})}
        <div style={{ position: "absolute", inset: 0, boxShadow: "inset 0 0 140px rgba(0,0,0,0.65)" }} />
      </div>
      {label ? <div style={{ position: "absolute", left: vert ? 700 : 250, top: 70, ...font, fontSize: 44, color: "#111", background: "#f2ead8", padding: "2px 18px", transform: "rotate(-2deg)" }}>{label}</div> : null}
      {/* static burst on the cut in and out */}
      <AbsoluteFill style={{ opacity: frame < 5 || frame > len - 5 ? 0.55 : 0, backgroundImage: "repeating-linear-gradient(0deg, #fff 0 2px, #000 2px 4px)", mixBlendMode: "screen" }} />
    </AbsoluteFill>
  );
};
