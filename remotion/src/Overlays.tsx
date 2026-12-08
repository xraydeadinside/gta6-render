import React from "react";
import { AbsoluteFill, Img, interpolate, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import type { Overlay } from "./types";
import { Checklist, Deadline, Meter, Phone, Polaroid, Tracker } from "./Missables";
import { Clapper, Match, Keyed } from "./Movies";
import { Choice, Verdict, Chapter } from "./Animals";

const PINK = "#FF3EA5";
const CYAN = "#22E4FF";
const YELLOW = "#FFD23F";
const GREEN = "#3DFF8A";
const RED = "#FF3B3B";

const font = { fontFamily: "Anton", textTransform: "uppercase" as const };
const stroke = { WebkitTextStroke: "5px #0b0b0b", paintOrder: "stroke fill" as const };

const useIO = (dur: number) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const len = Math.round(dur * fps);
  const inS = spring({ frame, fps, config: { damping: 11, stiffness: 180 } });
  const out = interpolate(frame, [len - 8, len], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return { frame, fps, len, inS, out };
};

// Full-screen section card: "#7" + title + "07 / 15" on a darkened blurred backdrop.
const Card: React.FC<{ num: number; title: string; total: number; dur: number }> = ({ num, title, total, dur }) => {
  const { inS, out } = useIO(dur);
  return (
    <AbsoluteFill style={{ backdropFilter: "blur(14px) brightness(0.45)", opacity: out, justifyContent: "center", alignItems: "center" }}>
      <div style={{ ...font, color: "#fff", fontSize: 34, letterSpacing: 6, opacity: 0.85 }}>
        {String(total + 1 - num).padStart(2, "0")} / {total}
      </div>
      <div style={{ ...font, ...stroke, fontSize: 250, lineHeight: 1, color: num <= 3 ? YELLOW : PINK, transform: `scale(${interpolate(inS, [0, 1], [1.6, 1])}) rotate(-4deg)`, textShadow: `0 0 40px ${num <= 3 ? YELLOW : PINK}88` }}>
        #{num}
      </div>
      <div style={{ ...font, ...stroke, fontSize: 92, color: "#fff", marginTop: 6, transform: `translateY(${interpolate(inS, [0, 1], [60, 0])}px)` }}>{title}</div>
    </AbsoluteFill>
  );
};

// Tilted label with bounce (warnings, facts).
const Tag: React.FC<{ text: string; color: string; x: number; y: number; rot?: number; dur: number }> = ({ text, color, x, y, rot = -4, dur }) => {
  const { inS, out } = useIO(dur);
  return (
    <div style={{ position: "absolute", left: x, top: y, opacity: out, transform: `rotate(${rot}deg) scale(${interpolate(inS, [0, 1], [0.3, 1])})`, transformOrigin: "left center" }}>
      <div style={{ ...font, fontSize: 54, color: "#fff", background: "rgba(10,10,10,0.82)", border: `5px solid ${color}`, borderRadius: 14, padding: "8px 26px", boxShadow: `0 0 24px ${color}99` }}>
        <span style={{ color }}>■ </span>{text}
      </div>
    </div>
  );
};

// Money / stat counter box, top centre.
const Stat: React.FC<{ value: string; label?: string; color?: string; dur: number }> = ({ value, label, color = GREEN, dur }) => {
  const { frame, inS, out } = useIO(dur);
  const digits = value.replace(/[^0-9]/g, "");
  const target = digits ? parseInt(digits, 10) : 0;
  const prog = interpolate(frame, [0, 24], [0, 1], { extrapolateRight: "clamp" });
  let shown = value;
  if (target > 0 && /^[^0-9]*[0-9,]+[^0-9]*$/.test(value)) {
    const n = Math.round(target * prog).toLocaleString("en-US");
    shown = value.replace(/[0-9,]+/, n);
  }
  return (
    <AbsoluteFill style={{ alignItems: "center", paddingTop: 90, opacity: out }}>
      <div style={{ transform: `scale(${interpolate(inS, [0, 1], [0.4, 1])})`, background: "rgba(8,8,8,0.85)", border: `6px solid ${color}`, borderRadius: 22, padding: "14px 46px", textAlign: "center", boxShadow: `0 0 40px ${color}88` }}>
        <div style={{ ...font, fontSize: 120, lineHeight: 1.05, color }}>{shown}</div>
        {label ? <div style={{ ...font, fontSize: 38, color: "#fff", letterSpacing: 3 }}>{label}</div> : null}
      </div>
    </AbsoluteFill>
  );
};

// Number badge with a filling progress ring, top-left (T5G style).
const Badge: React.FC<{ num: number; dur: number }> = ({ num, dur }) => {
  const { frame, len, inS } = useIO(dur);
  const r = 46;
  const c = 2 * Math.PI * r;
  const p = Math.min(1, frame / Math.max(1, len));
  const col = num <= 3 ? YELLOW : CYAN;
  return (
    <div style={{ position: "absolute", left: 40, top: 36, transform: `scale(${inS})` }}>
      <svg width={120} height={120}>
        <circle cx={60} cy={60} r={r} stroke="rgba(0,0,0,0.6)" strokeWidth={12} fill="rgba(0,0,0,0.55)" />
        <circle cx={60} cy={60} r={r} stroke={col} strokeWidth={10} fill="none" strokeDasharray={c} strokeDashoffset={c * (1 - p)} strokeLinecap="round" transform="rotate(-90 60 60)" />
        <text x={60} y={78} textAnchor="middle" fontFamily="Anton" fontSize={50} fill="#fff">{num}</text>
      </svg>
    </div>
  );
};

// "LATER IN THIS VIDEO" mystery box (open loop).
const Teaser: React.FC<{ text: string; dur: number }> = ({ text, dur }) => {
  const { frame, inS, out } = useIO(dur);
  const pulse = 1 + 0.04 * Math.sin(frame / 5);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", opacity: out, backdropFilter: "blur(10px) brightness(0.55)" }}>
      <div style={{ ...font, color: "#fff", fontSize: 40, letterSpacing: 8, marginBottom: 16 }}>{text}</div>
      <div style={{ width: 460, height: 260, border: `8px solid ${RED}`, borderRadius: 18, display: "flex", alignItems: "center", justifyContent: "center", transform: `scale(${inS * pulse})`, boxShadow: `0 0 50px ${RED}aa`, background: "rgba(0,0,0,0.35)" }}>
        <div style={{ ...font, ...stroke, fontSize: 200, color: "#fff" }}>?</div>
      </div>
    </AbsoluteFill>
  );
};

const Emoji: React.FC<{ emoji: string; x: number; y: number; dur: number }> = ({ emoji, x, y, dur }) => {
  const { frame, inS, out } = useIO(dur);
  return (
    <div style={{ position: "absolute", left: x, top: y, fontSize: 170, opacity: out, transform: `scale(${inS}) rotate(${Math.sin(frame / 6) * 8}deg)` }}>{emoji}</div>
  );
};

const Title: React.FC<{ text: string; sub?: string; dur: number }> = ({ text, sub, dur }) => {
  const { inS, out } = useIO(dur);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", opacity: out }}>
      <div style={{ ...font, ...stroke, fontSize: 170, color: YELLOW, transform: `scale(${interpolate(inS, [0, 1], [2, 1])}) rotate(-3deg)`, textShadow: `0 0 50px ${YELLOW}99` }}>{text}</div>
      {sub ? <div style={{ ...font, ...stroke, fontSize: 70, color: "#fff" }}>{sub}</div> : null}
    </AbsoluteFill>
  );
};

const Subscribe: React.FC<{ dur: number }> = ({ dur }) => {
  const { frame, fps, inS, out } = useIO(dur);
  const clicked = frame > fps * 1.2;
  return (
    <div style={{ position: "absolute", right: 70, bottom: 250, opacity: out, transform: `scale(${inS})` }}>
      <div style={{ ...font, fontSize: 56, color: "#fff", background: clicked ? "#555" : "#E62117", borderRadius: 16, padding: "14px 40px", boxShadow: "0 8px 30px rgba(0,0,0,0.5)" }}>
        {clicked ? "✓ Subscribed" : "Subscribe"}
      </div>
    </div>
  );
};

const Flash: React.FC<{ dur: number }> = ({ dur }) => {
  const { frame, len } = useIO(dur);
  return <AbsoluteFill style={{ backgroundColor: "white", opacity: interpolate(frame, [0, len], [0.85, 0]) }} />;
};


// Meme reaction: big emoji PNG slams in with overshoot + wiggle, optional meme caption under it.
const Meme: React.FC<{ src: string; label?: string; color?: string; side?: "left" | "right"; size?: number; dur: number }> = ({ src, label, color = YELLOW, side = "right", size = 300, dur }) => {
  const { frame, fps, out } = useIO(dur);
  const pop = spring({ frame, fps, config: { damping: 7, stiffness: 260, mass: 0.7 } });
  const wig = Math.sin(frame / 2.2) * interpolate(frame, [0, 18], [14, 3], { extrapolateRight: "clamp" });
  const pos = side === "right" ? { right: 110 } : { left: 150 };
  return (
    <div style={{ position: "absolute", top: 300, ...pos, width: size + 80, display: "flex", flexDirection: "column", alignItems: "center", opacity: out,
      transform: `scale(${interpolate(pop, [0, 1], [0.1, 1])}) rotate(${(side === "right" ? 8 : -8) + wig}deg)` }}>
      <Img src={staticFile(src)} style={{ width: size, height: size, filter: "drop-shadow(0 10px 18px rgba(0,0,0,0.6))" }} />
      {label ? <div style={{ ...font, ...stroke, fontSize: 76, color, marginTop: -10, textShadow: `0 0 26px ${color}aa` }}>{label}</div> : null}
    </div>
  );
};

// Money rain: PNGs falling and spinning across the frame.
const Rain: React.FC<{ src: string; count?: number; dur: number }> = ({ src, count = 26, dur }) => {
  const { frame, fps, out } = useIO(dur);
  const t = frame / fps;
  return (
    <AbsoluteFill style={{ opacity: out, pointerEvents: "none" }}>
      {Array.from({ length: count }).map((_, i) => {
        const r = (k: number) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
        const x = r(1) * 1820, delay = r(2) * 0.9, speed = 700 + r(3) * 700, size = 90 + r(4) * 90;
        const y = -200 + (t - delay) * speed;
        return t < delay ? null : <Img key={i} src={staticFile(src)} style={{ position: "absolute", left: x, top: y, width: size, height: size, transform: `rotate(${(t * (r(5) * 400 - 200)) % 360}deg)` }} />;
      })}
    </AbsoluteFill>
  );
};

// Stamp: huge word slams onto the screen (BIG W / BRUH / NOPE).
const Stamp: React.FC<{ text: string; color?: string; rot?: number; dur: number }> = ({ text, color = GREEN, rot = -8, dur }) => {
  const { frame, fps, out } = useIO(dur);
  const pop = spring({ frame, fps, config: { damping: 9, stiffness: 300 } });
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", opacity: out }}>
      <div style={{ ...font, fontSize: 210, color, border: `14px solid ${color}`, borderRadius: 26, padding: "0 50px", background: "rgba(0,0,0,0.45)",
        WebkitTextStroke: "6px #0b0b0b", paintOrder: "stroke fill", boxShadow: `0 0 60px ${color}99`,
        transform: `scale(${interpolate(pop, [0, 1], [3.2, 1])}) rotate(${rot}deg)` }}>{text}</div>
    </AbsoluteFill>
  );
};

// Stonks chart: line draws up (green) or down (red) with a label.
const Chart: React.FC<{ dir: "up" | "down"; label: string; dur: number }> = ({ dir, label, dur }) => {
  const { frame, inS, out } = useIO(dur);
  const col = dir === "up" ? GREEN : RED;
  const pts = dir === "up" ? [[0, 230], [80, 190], [140, 210], [220, 130], [290, 150], [380, 40]] : [[0, 40], [80, 90], [150, 70], [230, 160], [300, 140], [380, 240]];
  const d = pts.map((p, i) => (i ? "L" : "M") + p[0] + " " + p[1]).join(" ");
  const p = interpolate(frame, [4, 34], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const [ax, ay] = pts[pts.length - 1];
  return (
    <div style={{ position: "absolute", right: 90, top: 260, opacity: out, transform: `scale(${inS})`, background: "rgba(8,8,8,0.8)", border: `5px solid ${col}`, borderRadius: 20, padding: 22 }}>
      <svg width={420} height={270}>
        {[60, 130, 200].map((y) => <line key={y} x1={0} x2={400} y1={y} y2={y} stroke="#ffffff22" strokeWidth={2} />)}
        <path d={d} fill="none" stroke={col} strokeWidth={12} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - p} />
        <text x={ax - 10} y={ay + (dir === "up" ? 0 : 20)} fontSize={70} opacity={p > 0.95 ? 1 : 0} fill={col} textAnchor="middle">{dir === "up" ? "▲" : "▼"}</text>
      </svg>
      <div style={{ ...font, fontSize: 56, color: col, textAlign: "center" }}>{label}</div>
    </div>
  );
};

const render = (o: Overlay) => {
  switch (o.type) {
    case "card": return <Card {...o} />;
    case "tag": return <Tag {...o} />;
    case "stat": return <Stat {...o} />;
    case "badge": return <Badge {...o} />;
    case "teaser": return <Teaser {...o} />;
    case "emoji": return <Emoji {...o} />;
    case "title": return <Title {...o} />;
    case "subscribe": return <Subscribe {...o} />;
    case "flash": return <Flash {...o} />;
    case "meme": return <Meme {...o} />;
    case "rain": return <Rain {...o} />;
    case "stamp": return <Stamp {...o} />;
    case "chart": return <Chart {...o} />;
    case "tracker": return <Tracker {...o} />;
    case "phone": return <Phone {...o} />;
    case "checklist": return <Checklist {...o} />;
    case "deadline": return <Deadline {...o} />;
    case "polaroid": return <Polaroid {...o} />;
    case "meter": return <Meter {...o} />;
    case "clapper": return <Clapper {...o} />;
    case "match": return <Match {...o} />;
    case "keyed": return <Keyed {...o} />;
    case "choice": return <Choice {...o} />;
    case "verdict": return <Verdict {...o} />;
    case "chapter": return <Chapter {...o} />;
  }
};

export const OverlayLayer: React.FC<{ overlays: Overlay[] }> = ({ overlays }) => {
  const { fps } = useVideoConfig();
  return (
    <>
      {overlays.map((o, i) => (
        <Sequence key={i} from={Math.round(o.start * fps)} durationInFrames={Math.max(1, Math.round(o.dur * fps))}>
          {render(o)}
        </Sequence>
      ))}
    </>
  );
};

export const COLORS = { PINK, CYAN, YELLOW, GREEN, RED };
