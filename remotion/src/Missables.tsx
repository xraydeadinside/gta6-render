import React from "react";
import { AbsoluteFill, Freeze, Img, interpolate, OffthreadVideo, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";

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
  const inS = spring({ frame, fps, config: { damping: 13, stiffness: 170 } });
  const out = interpolate(frame, [len - 9, len], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return { frame, fps, len, inS, out };
};

// ── Persistent HUD: chapter deadline + items found (bottom-right). Also hides source watermarks there.
export const Tracker: React.FC<{ chapter: string; deadline: string; found: number; total: number; dur: number; color?: string }> = ({ chapter, deadline, found, total, dur, color = PINK }) => {
  const { frame, fps, inS, out } = useIO(dur);
  const pulse = 0.55 + 0.45 * Math.abs(Math.sin(frame / fps * 2.2));
  const p = found / total;
  return (
    <div style={{ position: "absolute", right: -4, bottom: -4, width: 452, opacity: out, transform: `translateX(${interpolate(inS, [0, 1], [480, 0])}px)` }}>
      <div style={{ background: "linear-gradient(135deg, rgba(12,8,22,0.92), rgba(30,10,40,0.92))", border: `3px solid ${color}`, borderRadius: 16, padding: "12px 18px 14px", boxShadow: `0 0 26px ${color}66` }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <Img src={staticFile("emoji/hourglass_not_done.png")} style={{ width: 44, height: 44, transform: `rotate(${Math.floor(frame / (fps * 2)) % 2 ? 180 : 0}deg)`, opacity: pulse + 0.2 }} />
          <div style={{ flex: 1 }}>
            <div style={{ ...font, fontSize: 22, color: "#ffffffcc", letterSpacing: 3 }}>{chapter} · deadline</div>
            <div style={{ ...font, fontSize: 34, color, lineHeight: 1.05 }}>{deadline}</div>
          </div>
        </div>
        <div style={{ marginTop: 10, height: 14, background: "#ffffff22", borderRadius: 8, overflow: "hidden" }}>
          <div style={{ width: `${p * 100}%`, height: "100%", background: `linear-gradient(90deg, ${YELLOW}, ${GREEN})` }} />
        </div>
        <div style={{ ...font, fontSize: 22, color: "#fff", marginTop: 6, letterSpacing: 2 }}>secured {found} / {total}</div>
      </div>
    </div>
  );
};

// ── Phone mock-ups: incoming call, text, BuckMe bank, save slots.
type PhoneProps = { kind: "call" | "text" | "bank" | "save"; title?: string; sub?: string; text?: string; checking?: number; savings?: number; wipe?: boolean; dur: number; side?: "left" | "right" };
export const Phone: React.FC<PhoneProps> = ({ kind, title = "", sub = "", text = "", checking = 0, savings = 0, wipe, dur, side = "right" }) => {
  const { frame, fps, inS, out } = useIO(dur);
  const t = frame / fps;
  const pos = side === "right" ? { right: 120 } : { left: 120 };
  const ring = kind === "call" ? Math.sin(frame / 1.6) * interpolate(t % 1.2, [0, 0.5, 0.6], [5, 5, 0], { extrapolateRight: "clamp" }) : 0;
  const screen: React.ReactNode = (() => {
    if (kind === "call") {
      const initials = title.split(" ").map((w) => w[0]).join("").slice(0, 2);
      return (
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", height: "100%", paddingTop: 70 }}>
          <div style={{ ...font, fontSize: 24, color: "#ffffffaa", letterSpacing: 4 }}>{sub || "incoming call"}</div>
          <div style={{ width: 150, height: 150, borderRadius: 75, marginTop: 40, background: `linear-gradient(135deg, ${PINK}, #7B2CFF)`, display: "flex", alignItems: "center", justifyContent: "center", boxShadow: `0 0 0 ${10 + 8 * Math.abs(Math.sin(t * 4))}px ${PINK}33` }}>
            <div style={{ ...font, fontSize: 70, color: "#fff" }}>{initials}</div>
          </div>
          <div style={{ ...font, fontSize: 52, color: "#fff", marginTop: 26, textAlign: "center", lineHeight: 1 }}>{title}</div>
          {text ? <div style={{ ...font, fontSize: 26, color: YELLOW, marginTop: 14, textAlign: "center", padding: "0 20px" }}>{text}</div> : null}
          <div style={{ flex: 1 }} />
          <div style={{ display: "flex", gap: 110, marginBottom: 70 }}>
            <div style={{ width: 84, height: 84, borderRadius: 42, background: RED, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 40, color: "#fff" }}>✕</div>
            <div style={{ width: 84, height: 84, borderRadius: 42, background: "#21C55D", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 40, color: "#fff", transform: `scale(${1 + 0.12 * Math.abs(Math.sin(t * 5))})` }}>✆</div>
          </div>
        </div>
      );
    }
    if (kind === "text") {
      const show = interpolate(frame, [10, 22], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
      return (
        <div style={{ padding: "60px 26px" }}>
          <div style={{ ...font, fontSize: 40, color: "#fff", textAlign: "center" }}>{title}</div>
          <div style={{ ...font, fontSize: 20, color: "#ffffff88", textAlign: "center", letterSpacing: 3 }}>{sub || "new message"}</div>
          <div style={{ marginTop: 50, background: "#2B2B36", color: "#fff", fontFamily: "Arial", fontSize: 30, lineHeight: 1.3, padding: "18px 22px", borderRadius: "22px 22px 22px 4px", opacity: show, transform: `translateY(${(1 - show) * 30}px)` }}>{text}</div>
        </div>
      );
    }
    if (kind === "bank") {
      const k = wipe ? interpolate(t, [0.9, 1.6], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) : interpolate(t, [0.2, 1.0], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
      const ch = Math.round(checking * k);
      const flash = wipe && t > 1.6 ? 1 : 0;
      return (
        <div style={{ padding: "54px 30px" }}>
          <div style={{ ...font, fontSize: 46, color: "#B98CFF", textAlign: "center" }}>BuckMe</div>
          <div style={{ marginTop: 40, background: flash ? "#3a0f14" : "#1E1A2E", border: `3px solid ${flash ? RED : "#3a3350"}`, borderRadius: 20, padding: "18px 22px" }}>
            <div style={{ ...font, fontSize: 24, color: "#ffffff99", letterSpacing: 3 }}>checking</div>
            <div style={{ ...font, fontSize: 64, color: flash ? RED : "#fff" }}>${ch.toLocaleString("en-US")}</div>
          </div>
          <div style={{ marginTop: 22, background: "#13261C", border: `3px solid ${GREEN}`, borderRadius: 20, padding: "18px 22px" }}>
            <div style={{ ...font, fontSize: 24, color: "#ffffff99", letterSpacing: 3 }}>family savings 🔒</div>
            <div style={{ ...font, fontSize: 64, color: GREEN }}>${savings.toLocaleString("en-US")}</div>
          </div>
          {title ? <div style={{ ...font, fontSize: 30, color: flash ? RED : YELLOW, textAlign: "center", marginTop: 30 }}>{title}</div> : null}
        </div>
      );
    }
    // save slots
    const sel = Math.min(14, Math.floor(interpolate(t, [0.3, 1.6], [0, 6], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })));
    return (
      <div style={{ padding: "48px 22px" }}>
        <div style={{ ...font, fontSize: 40, color: "#fff", textAlign: "center", marginBottom: 18 }}>save game</div>
        <div style={{ ...font, fontSize: 24, padding: "8px 14px", borderRadius: 10, background: "#3a1414", color: RED, marginBottom: 8 }}>⟳ autosave · overwritten</div>
        {Array.from({ length: 9 }).map((_, i) => (
          <div key={i} style={{ ...font, fontSize: 24, padding: "8px 14px", borderRadius: 10, marginBottom: 6, color: i === sel ? "#111" : "#fff", background: i === sel ? YELLOW : "#ffffff14" }}>
            slot {i + 1} {i < sel ? "· used" : i === sel ? "· new save ✓" : "· empty"}
          </div>
        ))}
      </div>
    );
  })();
  return (
    <div style={{ position: "absolute", top: 70, ...pos, opacity: out, transform: `translateY(${interpolate(inS, [0, 1], [900, 0])}px) rotate(${(side === "right" ? -4 : 4) + ring}deg)` }}>
      <div style={{ width: 410, height: 790, borderRadius: 54, background: "#0d0d12", border: "10px solid #2b2b33", boxShadow: "0 30px 80px rgba(0,0,0,0.7), inset 0 0 0 2px #444", overflow: "hidden", position: "relative" }}>
        <div style={{ position: "absolute", top: 14, left: 155, width: 100, height: 26, borderRadius: 14, background: "#000" }} />
        <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, #1a1030 0%, #0b0b14 60%)" }}>{screen}</div>
      </div>
    </div>
  );
};

// ── Checklist panel (left) with ticks landing one by one.
export const Checklist: React.FC<{ title: string; items: string[]; ticks: number[]; dur: number }> = ({ title, items, ticks, dur }) => {
  const { frame, fps, inS, out } = useIO(dur);
  const t = frame / fps;
  return (
    <div style={{ position: "absolute", left: 70, top: 110, width: 660, opacity: out, transform: `translateX(${interpolate(inS, [0, 1], [-760, 0])}px) rotate(-1.5deg)` }}>
      <div style={{ background: "#F6F1E4", borderRadius: 10, padding: "26px 32px 30px", boxShadow: "0 24px 60px rgba(0,0,0,0.6)", backgroundImage: "repeating-linear-gradient(#F6F1E4 0 52px, #cfd8ea 52px 54px)" }}>
        <div style={{ ...font, fontSize: 48, color: "#1a1a1a", borderBottom: `5px solid ${RED}`, marginBottom: 10 }}>{title}</div>
        {items.map((it, i) => {
          const on = t >= (ticks[i] ?? 99);
          const k = spring({ frame: frame - Math.round((ticks[i] ?? 99) * fps), fps, config: { damping: 9, stiffness: 260 } });
          return (
            <div key={i} style={{ display: "flex", alignItems: "center", gap: 16, height: 54 }}>
              <div style={{ width: 36, height: 36, border: "4px solid #1a1a1a", borderRadius: 6, position: "relative" }}>
                {on ? <div style={{ position: "absolute", left: -4, top: -22, fontSize: 52, color: "#0E9F4A", fontWeight: 900, transform: `scale(${k})` }}>✓</div> : null}
              </div>
              <div style={{ ...font, fontSize: 32, color: on ? "#1a1a1a" : "#1a1a1a99", textDecoration: on ? "line-through" : "none", textDecorationColor: "#0E9F4A", textDecorationThickness: 4 }}>{it}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

// ── Chapter deadline card: hazard tape + "point of no return".
export const Deadline: React.FC<{ chapter: string; mission: string; extra?: string; dur: number }> = ({ chapter, mission, extra, dur }) => {
  const { frame, inS, out } = useIO(dur);
  const tape = (y: number, rot: number, dir: number) => (
    <div style={{ position: "absolute", left: -200, top: y, width: 2400, height: 86, background: `repeating-linear-gradient(45deg, ${YELLOW} 0 50px, #111 50px 100px)`, transform: `rotate(${rot}deg) translateX(${dir * ((frame * 6) % 200)}px)`, boxShadow: "0 10px 30px rgba(0,0,0,0.6)", display: "flex", alignItems: "center" }}>
      <div style={{ ...font, fontSize: 46, color: "#fff", background: "#111", padding: "0 30px", marginLeft: 700, letterSpacing: 6 }}>point of no return · point of no return · point of no return</div>
    </div>
  );
  return (
    <AbsoluteFill style={{ backdropFilter: "blur(16px) brightness(0.4)", opacity: out, overflow: "hidden" }}>
      {tape(120, -4, 1)}
      {tape(870, 3, -1)}
      <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
        <div style={{ ...font, ...stroke, fontSize: 200, color: "#fff", lineHeight: 1, transform: `scale(${interpolate(inS, [0, 1], [1.8, 1])})` }}>{chapter}</div>
        <div style={{ ...font, fontSize: 44, color: "#fff", letterSpacing: 8, marginTop: 10 }}>deadline mission</div>
        <div style={{ ...font, fontSize: 96, color: RED, background: "rgba(0,0,0,0.6)", border: `6px solid ${RED}`, padding: "0 36px", borderRadius: 14, marginTop: 8, transform: `rotate(-2deg) scale(${inS})`, boxShadow: `0 0 50px ${RED}88` }}>{mission}</div>
        {extra ? <div style={{ ...font, fontSize: 46, color: YELLOW, marginTop: 22 }}>{extra}</div> : null}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// ── Evidence polaroid: a frozen frame of a clip pinned on screen with a "MISSABLE" stamp.
export const Polaroid: React.FC<{ file: string; from: number; caption: string; dur: number; side?: "left" | "right"; stamp?: string }> = ({ file, from, caption, dur, side = "left", stamp = "missable" }) => {
  const { frame, fps, inS, out } = useIO(dur);
  const st = spring({ frame: frame - 12, fps, config: { damping: 8, stiffness: 300 } });
  const pos = side === "left" ? { left: 90 } : { right: 90 };
  return (
    <div style={{ position: "absolute", top: 150, ...pos, opacity: out, transform: `translateY(${interpolate(inS, [0, 1], [-700, 0])}px) rotate(${side === "left" ? -6 : 6}deg)` }}>
      <div style={{ background: "#fbfbf7", padding: "22px 22px 90px", boxShadow: "0 30px 70px rgba(0,0,0,0.7)", position: "relative" }}>
        <div style={{ position: "absolute", top: -26, left: "46%", width: 46, height: 46, borderRadius: 23, background: `radial-gradient(circle at 35% 35%, #ff8a8a, ${RED})`, boxShadow: "0 6px 10px rgba(0,0,0,0.5)" }} />
        <div style={{ width: 620, height: 349, overflow: "hidden", background: "#000" }}>
          <Freeze frame={0}>
            <OffthreadVideo src={staticFile(file)} muted startFrom={Math.round(from * fps)} style={{ width: "100%", height: "100%", objectFit: "cover", filter: "saturate(1.2) contrast(1.05)" }} />
          </Freeze>
        </div>
        <div style={{ position: "absolute", bottom: 18, left: 0, right: 0, textAlign: "center", fontFamily: "'Segoe Print', 'Comic Sans MS', cursive", fontSize: 44, color: "#222" }}>{caption}</div>
        <div style={{ position: "absolute", right: -40, top: 230, ...font, fontSize: 64, color: RED, border: `7px solid ${RED}`, borderRadius: 12, padding: "0 20px", transform: `rotate(-14deg) scale(${interpolate(st, [0, 1], [2.6, 1])})`, opacity: frame > 12 ? 0.92 : 0, background: "rgba(255,255,255,0.15)" }}>{stamp}</div>
      </div>
    </div>
  );
};

// ── Criminal profile meter sliding to IRREDEEMABLE and locking.
export const Meter: React.FC<{ dur: number }> = ({ dur }) => {
  const { frame, fps, inS, out } = useIO(dur);
  const t = frame / fps;
  const steps = ["professional", "hardened", "violent", "psycho", "irredeemable"];
  const cols = [GREEN, YELLOW, "#FF9A3C", RED, "#B00020"];
  const p = interpolate(t, [0.4, 2.2], [0, 4], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const lock = t > 2.3;
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", opacity: out }}>
      <div style={{ transform: `scale(${inS})`, background: "rgba(10,8,18,0.9)", border: `5px solid ${lock ? RED : "#ffffff44"}`, borderRadius: 24, padding: "30px 40px", boxShadow: lock ? `0 0 60px ${RED}aa` : "none" }}>
        <div style={{ ...font, fontSize: 40, color: "#fff", letterSpacing: 6, marginBottom: 20 }}>criminal profile</div>
        <div style={{ display: "flex", gap: 10 }}>
          {steps.map((s, i) => (
            <div key={s} style={{ width: 250, padding: "14px 0", textAlign: "center", borderRadius: 12, ...font, fontSize: 32, color: i <= p + 0.01 ? "#111" : "#ffffff77", background: i <= p + 0.01 ? cols[i] : "#ffffff12" }}>{s}</div>
          ))}
        </div>
        <div style={{ ...font, fontSize: 56, color: RED, textAlign: "center", marginTop: 22, opacity: lock ? 1 : 0, transform: `scale(${lock ? 1 : 2})` }}>🔒 permanent</div>
      </div>
    </AbsoluteFill>
  );
};

export const MCOLORS = { PINK, CYAN, YELLOW, GREEN, RED };
