import React from "react";
import { AbsoluteFill, Freeze, Img, OffthreadVideo, staticFile, useVideoConfig } from "remotion";
import { back, clamp01, seeded, tw } from "./ease";
import { FLUENT } from "./fonts";
import type { ChatMsg, Device, FilmEdl, Print } from "./types";
import { Caps, Counter, Rules, TitleCard } from "./Getaway";

// Approved lab pieces only: live chat, 3D comment, iOS notifications (reactions lab), channel card + mini pill (subscribe lab),
// evidence board (objects lab). Each is a pure function of its local time u = t - start.

const ROBOTO = "Roboto, Arial, sans-serif";
const ms = (name: string, size: number, fill = false, color?: string): React.ReactNode => (
  <span style={{ fontFamily: '"Material Symbols Outlined"', fontSize: size, lineHeight: 1, display: "inline-block", whiteSpace: "nowrap", color, fontVariationSettings: `"FILL" ${fill ? 1 : 0}, "wght" 400, "GRAD" 0, "opsz" 24` }}>{name}</span>
);
const fi = (n: string, s: number) => <Img src={FLUENT(n)} style={{ width: s, height: s, display: "inline-block", verticalAlign: "middle" }} />;

// ---------- what a device does to the footage under it ----------
export function worldFx(devices: Device[], t: number) {
  let scale = 1, origin = "960px 540px", blur = 0, bright = 1;
  for (const d of devices) {
    const u = t - d.start, D = d.dur;
    if (u < -0.1 || u > D + 0.8) continue;
    if (d.type === "chat") { scale = tw(u, 1, [[0.08, 0.7, "power2.inOut", 1.1], [D - 0.55, 0.6, "power2.inOut", 1]]); origin = "1920px 540px"; }
    if (d.type === "comment" || d.type === "subcard") {
      const k = tw(u, 0, [[0.15, 0.55, "power2.inOut", 1], [D - (d.type === "subcard" ? 0.6 : 0.5), 0.45, "power2.inOut", 0]]);
      blur = Math.max(blur, 7 * k); bright = Math.min(bright, 1 - 0.22 * k);
    }
  }
  return {
    origin,
    transform: scale !== 1 ? `scale(${scale.toFixed(4)})` : undefined,
    filter: blur > 0.05 || bright < 0.999 ? `blur(${blur.toFixed(2)}px) brightness(${bright.toFixed(3)})` : undefined,
  };
}

// ---------- 2 · live chat ----------
const COL = ["#E91E63", "#3F51B5", "#009688", "#FF9800", "#795548", "#673AB7", "#2196F3", "#8BC34A"];
const Chat: React.FC<{ u: number; D: number; messages: ChatMsg[]; watching?: string }> = ({ u, D, messages, watching }) => {
  const LIST_H = 805, ROW = 52;
  let at = 0.42, gap = 0.3;
  const times = messages.map(() => { const x = at; at += gap; gap = Math.max(0.085, gap * 0.86); return x; });
  const innerY = tw(u, LIST_H, times.map((x, i) => [x, 0.18, "power2.out", LIST_H - (i + 1) * ROW] as [number, number, string, number]));
  const px = tw(u, 150, [[0.1, 0.42, "power4.out", 0], [D - 0.5, 0.28, "power4.in", 150]]);
  const po = tw(u, 0, [[0.1, 0.42, "power4.out", 1], [D - 0.5, 0.28, "power4.in", 0]]);
  const pb = tw(u, 10, [[0.1, 0.42, "power4.out", 0], [D - 0.5, 0.28, "power4.in", 10]]);
  return (
    <div style={{ position: "absolute", left: 1392, top: 96, width: 480, height: 880, borderRadius: 18, background: "rgba(15,15,15,.8)", backdropFilter: "blur(18px) saturate(1.3)", boxShadow: "0 30px 60px rgba(0,0,0,.45), 0 0 0 1px rgba(255,255,255,.06) inset", color: "#F1F1F1", overflow: "hidden", fontFamily: ROBOTO, transform: `translateX(${px.toFixed(1)}px)`, opacity: po, filter: pb > 0.1 ? `blur(${pb.toFixed(2)}px)` : undefined }}>
      <div style={{ height: 74, display: "flex", alignItems: "center", gap: 14, padding: "0 24px", borderBottom: "1px solid rgba(255,255,255,.1)", fontSize: 22, fontWeight: 500 }}>
        Top chat <span style={{ background: "#FF0033", color: "#fff", fontSize: 15, fontWeight: 700, padding: "3px 8px", borderRadius: 6 }}>LIVE</span>
        <span style={{ marginLeft: "auto", color: "#AAA", fontSize: 17, fontWeight: 400 }}>{watching ?? "12.4K watching"}</span>
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 75, bottom: 0, overflow: "hidden" }}>
        <div style={{ position: "absolute", left: 0, right: 0, top: 0, transform: `translateY(${innerY.toFixed(1)}px)` }}>
          {messages.map((m, i) => {
            const on = u >= times[i];
            const x = tw(u, 26, [[times[i], 0.2, "power3.out", 0]]);
            return (
              <div key={i} style={{ position: "absolute", left: 22, right: 18, top: i * ROW, height: 52, display: "flex", alignItems: "center", gap: 12, fontSize: 21, whiteSpace: "nowrap", opacity: on ? 1 : 0, transform: `translateX(${x.toFixed(1)}px)` }}>
                <div style={{ width: 32, height: 32, borderRadius: "50%", flex: "none", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 15, fontWeight: 700, color: "#fff", background: COL[i % COL.length] }}>{m[0][0].toUpperCase()}</div>
                <span style={{ color: m[1] === "mod" ? "#5E84F1" : m[1] === "mem" ? "#2BA640" : "#AAA", fontWeight: 500 }}>{m[0]}</span>
                <span>{m[2]}</span>
                {m.slice(3).map((e, k) => <React.Fragment key={k}>{fi(e as string, 38)}</React.Fragment>)}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

// ---------- 3 · comment in 3D ----------
const Comment: React.FC<{ u: number; D: number; d: Extract<Device, { type: "comment" }> }> = ({ u, D, d }) => {
  const k = tw(u, 0, [[0.15, 0.65, "power4.out", 1]]);
  const o = u < 0.15 ? 0 : tw(u, 0, [[0.15, 0.12, "none", 1], [D - 0.55, 0.32, "power4.in", 0]]);
  const ex = tw(u, 0, [[D - 0.55, 0.32, "power4.in", 1]]);
  const ry = -40 * (1 - k) + 24 * ex, rx = 9 * (1 - k), x = 280 * (1 - k) - 280 * ex, z = -220 * (1 - k);
  const roll = tw(u, 0, [[1.1, 0.3, "power3.out", -26]]);
  const hk = clamp01((u - 1.4) / 0.38), hs = u < 1.4 ? 0.4 : 0.4 + 0.6 * back(1.8)(hk), ho = u < 1.4 ? 0 : Math.min(1, hk * 3);
  return (
    <div style={{ position: "absolute", left: 1010, top: 300, width: 800, boxSizing: "border-box", padding: "30px 34px 26px", borderRadius: 26, background: "#fff", color: "#0F0F0F", display: "flex", gap: 22, fontFamily: ROBOTO,
      transformOrigin: "100% 50%", transform: `perspective(1600px) translate3d(${x.toFixed(1)}px,0,${z.toFixed(1)}px) rotateY(${ry.toFixed(2)}deg) rotateX(${rx.toFixed(2)}deg)`, opacity: o, boxShadow: `0 34px 60px rgba(0,0,0,${(0.42 * k).toFixed(3)})`, filter: ex > 0.01 ? `blur(${(6 * ex).toFixed(2)}px)` : undefined }}>
      <div style={{ width: 64, height: 64, borderRadius: "50%", background: d.color, color: "#fff", fontWeight: 700, fontSize: 28, display: "flex", alignItems: "center", justifyContent: "center", flex: "none" }}>{d.letter}</div>
      <div>
        <div style={{ fontSize: 21, fontWeight: 500 }}>{d.handle}<span style={{ color: "#606060", fontWeight: 400, marginLeft: 6 }}>{d.ago}</span></div>
        <p style={{ margin: "8px 0 16px", fontSize: 30, lineHeight: "40px" }}>{d.text} {d.emoji ? fi(d.emoji, 50) : null}</p>
        <div style={{ display: "flex", alignItems: "center", gap: 12, fontSize: 20, color: "#606060" }}>
          {ms("thumb_up", 30, false, "#0F0F0F")}
          <span style={{ display: "inline-block", height: 26, overflow: "hidden", verticalAlign: "middle" }}>
            <span style={{ display: "block", transform: `translateY(${roll.toFixed(1)}px)` }}><i style={{ display: "block", fontStyle: "normal", lineHeight: "26px" }}>{d.likes[0]}</i><i style={{ display: "block", fontStyle: "normal", lineHeight: "26px" }}>{d.likes[1]}</i></span>
          </span>
          <span style={{ marginLeft: 14 }}>{ms("thumb_down", 30, false, "#0F0F0F")}</span>
          <b style={{ color: "#0F0F0F", fontWeight: 500, marginLeft: 18 }}>Reply</b>
          <span style={{ position: "relative", width: 34, height: 34, marginLeft: 10, transform: `scale(${hs.toFixed(3)})`, opacity: ho }}>
            <span style={{ width: 34, height: 34, borderRadius: "50%", background: "radial-gradient(circle at 35% 30%, #FFD36A, #FF7A2F 55%, #C2410C)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 13, fontWeight: 700, color: "#1A0F05" }}>G6</span>
            <span style={{ position: "absolute", right: -9, bottom: -7 }}>{ms("favorite", 22, true, "#FF0033")}</span>
          </span>
        </div>
      </div>
    </div>
  );
};

// ---------- 5 · iOS notifications ----------
const Notifs: React.FC<{ u: number; D: number; d: Extract<Device, { type: "notif" }> }> = ({ u, D, d }) => (
  <>
    {d.items.map((n, i) => {
      if (u < n.at) return null;
      const nxt = d.items[i + 1];
      let y = tw(u, -200, [[n.at, 0.6, back(1.25), 0]]);
      let sc = tw(u, 0.97, [[n.at, 0.6, back(1.25), 1]]);
      let br = 1;
      if (nxt && u >= nxt.at + 0.02) { const k = tw(u, 0, [[nxt.at + 0.02, 0.45, "power3.out", 1]]); y += 46 * k; sc -= 0.08 * k; br -= 0.1 * k; }
      const exAt = D - 0.55 + (d.items.length - 1 - i) * 0.05;
      const ey = tw(u, 0, [[exAt, 0.32, "power3.in", 1]]);
      y = y + (-230 - y) * ey;
      return (
        <div key={i} style={{ position: "absolute", left: 560, top: 34, width: 800, boxSizing: "border-box", padding: "22px 26px", borderRadius: 34, background: "rgba(246,246,248,.82)", backdropFilter: "blur(30px) saturate(1.8)", boxShadow: "0 24px 50px rgba(0,0,0,.28)", fontFamily: "Inter, sans-serif", color: "#111", display: "flex", gap: 20, alignItems: "center", transformOrigin: "50% 0", transform: `translateY(${y.toFixed(1)}px) scale(${sc.toFixed(4)})`, filter: br < 0.999 ? `brightness(${br.toFixed(3)})` : undefined, zIndex: i }}>
          <div style={{ width: 70, height: 70, borderRadius: 17, background: `linear-gradient(${n.color[0]}, ${n.color[1]})`, display: "flex", alignItems: "center", justifyContent: "center", flex: "none" }}>{ms(n.icon, 44, true, "#fff")}</div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 24, fontWeight: 600 }}>{n.title}<span style={{ color: "#6E6E73", fontWeight: 400, fontSize: 21 }}>{n.ago ?? "now"}</span></div>
            <div style={{ fontSize: 25, lineHeight: "33px", marginTop: 2, display: "flex", alignItems: "center", gap: 8 }}>{n.body}{n.emoji ? fi(n.emoji, 40) : null}</div>
          </div>
        </div>
      );
    })}
  </>
);

// ---------- subscribe pieces: cursor, button, snackbar ----------
const CUR_TIP = { x: (5.5 / 24) * 84, y: (2.8 / 24) * 84 };
const Cursor: React.FC<{ x: number; y: number; s: number }> = ({ x, y, s }) => (
  <svg viewBox="0 0 24 24" width={84} height={84} style={{ position: "absolute", left: 0, top: 0, zIndex: 50, transformOrigin: "23% 12%", transform: `translate(${(x - CUR_TIP.x).toFixed(1)}px, ${(y - CUR_TIP.y).toFixed(1)}px) scale(${s.toFixed(3)})`, filter: "drop-shadow(0 6px 8px rgba(0,0,0,.45))" }}>
    <path d="M5.5 2.8 L5.5 20.2 L9.6 16.4 L12.3 22.2 L15.3 20.8 L12.6 15.1 L18.4 15.1 Z" fill="#fff" stroke="#111" strokeWidth={1.35} strokeLinejoin="round" />
  </svg>
);
const tapScale = (u: number, at: number) => tw(u, 1, [[at, 0.1, "power2.in", 0.84], [at + 0.1, 0.22, "power2.out", 1]]);
const THEME = { dark: { bg: "#F1F1F1", fg: "#0F0F0F", hov: "#D9D9D9", onBg: "#272727", onFg: "#F1F1F1" }, light: { bg: "#0F0F0F", fg: "#FFFFFF", hov: "#272727", onBg: "#F2F2F2", onFg: "#0F0F0F" } };
const mix = (a: string, b: string, k: number) => {
  const p = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const A = p(a), B = p(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * k)).join(",")})`;
};
const SubButton: React.FC<{ u: number; theme: "dark" | "light"; h: number; fs: number; hoverAt: number; clickAt: number; wa: number; wb: number }> = ({ u, theme, h, fs, hoverAt, clickAt, wa, wb }) => {
  const T = THEME[theme];
  const hov = clamp01((u - hoverAt) / 0.12), k = tw(u, 0, [[clickAt + 0.08, 0.42, "power3.out", 1]]);
  const bg = k > 0 ? mix(u >= hoverAt ? T.hov : T.bg, T.onBg, k) : mix(T.bg, T.hov, hov);
  const fg = mix(T.fg, T.onFg, k);
  const sc = u < clickAt ? 1 : u < clickAt + 0.1 ? 1 - 0.06 * ((u - clickAt) / 0.1) : 0.94 + 0.06 * back(2.2)(clamp01((u - clickAt - 0.1) / 0.34));
  const ay = tw(u, 0, [[clickAt + 0.08, 0.3, "power3.out", -100]]), ao = 1 - tw(u, 0, [[clickAt + 0.08, 0.3, "power3.out", 1]]);
  const by = tw(u, 100, [[clickAt + 0.08, 0.36, "power3.out", 0]]), bo = tw(u, 0, [[clickAt + 0.08, 0.36, "power3.out", 1]]);
  const bu = u - (clickAt + 0.28), rot = bu > 0 && bu < 0.9 ? [0, -26, 20, -13, 8, -3, 0][Math.min(6, Math.floor((bu / 0.9) * 6))] * (1 - ((bu / 0.9) * 6) % 1) + [0, -26, 20, -13, 8, -3, 0][Math.min(6, Math.floor((bu / 0.9) * 6) + 1)] * (((bu / 0.9) * 6) % 1) : 0;
  const lay: React.CSSProperties = { position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", gap: 8, whiteSpace: "nowrap" };
  return (
    <div style={{ position: "relative", overflow: "hidden", borderRadius: 999, fontWeight: 500, flex: "none", height: h, fontSize: fs, width: wa + (wb - wa) * k, background: bg, color: fg, transform: `scale(${sc.toFixed(4)})` }}>
      <div style={{ ...lay, transform: `translateY(${ay}%)`, opacity: ao }}>Subscribe</div>
      <div style={{ ...lay, transform: `translateY(${by}%)`, opacity: bo }}>
        <span style={{ display: "inline-block", transformOrigin: "50% 12%", transform: `rotate(${rot.toFixed(2)}deg)` }}>{ms("notifications", Math.round(fs * 1.3))}</span>
        <span>Subscribed</span>{ms("expand_more", Math.round(fs * 1.3))}
      </div>
    </div>
  );
};
const Avatar: React.FC<{ src: string; size: number }> = ({ src, size }) => (
  <Img src={staticFile(src)} style={{ width: size, height: size, borderRadius: "50%", objectFit: "cover", flex: "none" }} />
);

// 1 · channel card in 3D (cursor clicks Subscribe)
const SubCard: React.FC<{ u: number; ch: FilmEdl["channel"] }> = ({ u, ch }) => {
  const k = tw(u, 0, [[0.15, 0.68, "power4.out", 1]]);
  const ex = tw(u, 0, [[3.55, 0.32, "power4.in", 1]]);
  const o = u < 0.15 ? 0 : Math.min(1, (u - 0.15) / 0.12) * (1 - ex);
  const ry = -40 * (1 - k) + 24 * ex, rx = 9 * (1 - k), x = 300 * (1 - k) - 300 * ex, z = -220 * (1 - k);
  // button sits at left 560 + 38 + 148, top 290 + 36 + 120 + 26 (approx), cursor flies to it
  const bx = 560 + 38 + 148 + 159 * 0.62, by = 290 + 36 + 128 + 26 + 29;
  const cx = tw(u, 1500, [[0.85, 0.8, "power3.out", bx], [2.25, 0.7, "power2.out", bx + 150], [3.5, 0.5, "power2.in", 2080]]);
  const cy = tw(u, 1260, [[0.85, 0.8, "power3.out", by + 8], [2.25, 0.7, "power2.out", by + 118], [3.5, 0.5, "power2.in", 900]]);
  const roll = tw(u, 0, [[1.95, 0.3, "power3.out", -50]]);
  const sy = tw(u, 120, [[2.0, 0.42, "power3.out", 0], [3.4, 0.3, "power2.in", 120]]), so = tw(u, 0, [[2.0, 0.42, "power3.out", 1], [3.4, 0.3, "power2.in", 0]]);
  return (
    <>
      <div style={{ position: "absolute", left: 560, top: 290, width: 800, boxSizing: "border-box", padding: "36px 38px 34px", borderRadius: 30, background: "#fff", color: "#0F0F0F", fontFamily: ROBOTO,
        transformOrigin: "100% 50%", transform: `perspective(1600px) translate3d(${x.toFixed(1)}px,0,${z.toFixed(1)}px) rotateY(${ry.toFixed(2)}deg) rotateX(${rx.toFixed(2)}deg)`, opacity: o, boxShadow: `0 34px 60px rgba(0,0,0,${(0.42 * k).toFixed(3)})`, filter: ex > 0.01 ? `blur(${(6 * ex).toFixed(2)}px)` : undefined }}>
        <div style={{ display: "flex", gap: 28, alignItems: "center" }}>
          <Avatar src={ch.avatar} size={120} />
          <div>
            <div style={{ fontSize: 38, fontWeight: 700, display: "flex", alignItems: "center", gap: 8 }}>{ch.name}</div>
            <div style={{ fontSize: 22, color: "#606060", marginTop: 4, display: "flex", gap: 6 }}>
              {ch.handle} ·{" "}
              <span style={{ display: "inline-block", height: "1.3em", overflow: "hidden", verticalAlign: "top" }}>
                <span style={{ display: "block", transform: `translateY(${roll}%)` }}><i style={{ display: "block", fontStyle: "normal", height: "1.3em", lineHeight: "1.3em" }}>{ch.subs[0]}</i><i style={{ display: "block", fontStyle: "normal", height: "1.3em", lineHeight: "1.3em" }}>{ch.subs[1]}</i></span>
              </span>
              {ch.videos ? <> · {ch.videos}</> : null}
            </div>
            {ch.about ? <div style={{ fontSize: 22, marginTop: 10, lineHeight: "30px" }}>{ch.about}</div> : null}
          </div>
        </div>
        <div style={{ display: "flex", gap: 14, margin: "26px 0 0 148px" }}>
          <SubButton u={u} theme="light" h={58} fs={23} hoverAt={1.58} clickAt={1.72} wa={159} wb={250} />
          <div style={{ height: 56, padding: "0 26px", borderRadius: 28, background: "#F2F2F2", display: "flex", alignItems: "center", fontSize: 22, fontWeight: 500 }}>Join</div>
        </div>
      </div>
      <div style={{ position: "absolute", left: 60, top: 960, height: 64, padding: "0 28px", borderRadius: 12, display: "flex", alignItems: "center", fontSize: 22, fontFamily: ROBOTO, background: "#0F0F0F", color: "#fff", boxShadow: "0 16px 30px rgba(0,0,0,.35)", transform: `translateY(${sy}px)`, opacity: so }}>Subscription added</div>
      {u > 0.8 && u < 4.05 ? <Cursor x={cx} y={cy} s={tapScale(u, 1.72)} /> : null}
    </>
  );
};

// 2 · mini pill + bell menu
const SubPill: React.FC<{ u: number; ch: FilmEdl["channel"] }> = ({ u, ch }) => {
  const py = tw(u, 180, [[0.15, 0.55, "power4.out", 0], [4.75, 0.32, "power3.in", 180]]), po = tw(u, 0, [[0.15, 0.55, "power4.out", 1], [4.75, 0.32, "power3.in", 0]]);
  // pill: left 60, top 860, height 104; avatar 68 + name block ~230 + button
  const btnX = 60 + 18 + 68 + 18 + 236 + 10, btnY = 860 + 52;
  const cx = tw(u, 1400, [[0.6, 0.75, "power3.out", btnX + 155 * 0.6], [2.0, 0.42, "power3.inOut", btnX + 40], [2.85, 0.45, "power3.inOut", btnX + 190], [3.6, 0.6, "power2.out", btnX + 360], [4.7, 0.5, "power2.in", 2080]]);
  const cy = tw(u, 1260, [[0.6, 0.75, "power3.out", btnY + 6], [2.0, 0.42, "power3.inOut", btnY + 4], [2.85, 0.45, "power3.inOut", btnY - 258], [3.6, 0.6, "power2.out", btnY - 200], [4.7, 0.5, "power2.in", 980]]);
  const tapS = Math.min(tapScale(u, 1.38), tapScale(u, 2.48), tapScale(u, 3.38));
  const mOn = u >= 2.52 && u < 3.66, mk = tw(u, 0, [[2.52, 0.2, "power3.out", 1], [3.5, 0.16, "power2.in", 0]]);
  const hv = clamp01((u - 3.2) / 0.1), chk = u < 3.42;
  const item = (icon: string, label: string, i: number, extra?: React.ReactNode) => (
    <div style={{ height: 64, display: "flex", alignItems: "center", gap: 22, padding: "0 26px", fontSize: 24, position: "relative" }}>
      {i === 0 ? <div style={{ position: "absolute", inset: 0, background: "rgba(255,255,255,.12)", opacity: hv }} /> : null}
      {ms(icon, 30)}{label}{extra}
    </div>
  );
  return (
    <>
      <div style={{ position: "absolute", left: 60, top: 860, height: 104, padding: "0 22px 0 18px", borderRadius: 52, background: "rgba(18,18,18,.86)", backdropFilter: "blur(18px)", display: "flex", alignItems: "center", gap: 18, color: "#F1F1F1", boxShadow: "0 24px 50px rgba(0,0,0,.45)", fontFamily: ROBOTO, transform: `translateY(${py}px)`, opacity: po }}>
        <Avatar src={ch.avatar} size={68} />
        <div style={{ width: 236 }}><div style={{ fontSize: 26, fontWeight: 500, whiteSpace: "nowrap" }}>{ch.name}</div><div style={{ fontSize: 18, color: "#AAA", marginTop: 2 }}>{ch.subs[0]}</div></div>
        <div style={{ marginLeft: 10 }}><SubButton u={u} theme="dark" h={54} fs={22} hoverAt={1.25} clickAt={1.38} wa={155} wb={240} /></div>
      </div>
      {mOn ? (
        <div style={{ position: "absolute", left: btnX - 10, top: 860 - 290, width: 380, padding: "12px 0", borderRadius: 18, background: "#282828", color: "#F1F1F1", boxShadow: "0 24px 50px rgba(0,0,0,.5)", transformOrigin: "20% 100%", transform: `scale(${(0.92 + 0.08 * mk).toFixed(4)})`, opacity: mk, fontFamily: ROBOTO, zIndex: 30 }}>
          {item("notifications_active", "All", 0)}
          {item("notifications", "Personalized", 1, chk ? <span style={{ marginLeft: "auto" }}>{ms("check", 26, false, "#3EA6FF")}</span> : null)}
          {item("notifications_off", "None", 2)}
          <div style={{ height: 1, background: "rgba(255,255,255,.14)", margin: "8px 0" }} />
          {item("person_remove", "Unsubscribe", 3)}
        </div>
      ) : null}
      {u > 0.55 && u < 5.25 ? <Cursor x={cx} y={cy} s={tapS} /> : null}
    </>
  );
};

// ---------- 3 · evidence board ----------
let wallUrl: string | null = null;
function wallTex() {
  if (wallUrl) return wallUrl;
  const N = 256, cv = document.createElement("canvas"); cv.width = cv.height = N;
  const c = cv.getContext("2d")!, d = c.createImageData(N, N), rnd = seeded(3);
  for (let i = 0; i < N * N; i++) { const v = 128 + (rnd() - 0.5) * 60; d.data.set([v, v, v, 10], i * 4); }
  c.putImageData(d, 0, 0);
  wallUrl = cv.toDataURL();
  return wallUrl;
}
const pinOf = (p: Print) => { const a = (p.r * Math.PI) / 180; return { px: p.x + 206 * Math.sin(a), py: p.y - 206 * Math.cos(a) }; };
const PrintView: React.FC<{ p: Print; fps: number }> = ({ p, fps }) => (
  <div style={{ position: "absolute", left: p.x - 342, top: p.y - 202, padding: "22px 22px 30px", background: "#FBFAF6", boxShadow: "0 22px 40px rgba(0,0,0,.22), 0 3px 6px rgba(0,0,0,.18)", transformOrigin: "342px 202px", transform: `rotate(${p.r}deg)` }}>
    <div style={{ width: 640, height: 360, overflow: "hidden", position: "relative", background: "#111" }}>
      <Freeze frame={0}>
        <OffthreadVideo src={staticFile(p.file)} muted startFrom={Math.round(p.from * fps)} style={{ width: "100%", height: "100%", objectFit: "cover", transform: `scale(${p.crop ?? 1})`, transformOrigin: `${(p.ox ?? 0.5) * 100}% ${(p.oy ?? 0.5) * 100}%`, filter: p.look }} />
      </Freeze>
    </div>
  </div>
);
const Board: React.FC<{ u: number; D: number; d: Extract<Device, { type: "board" }> }> = ({ u, D, d }) => {
  const { fps } = useVideoConfig();
  const P = d.prints, a = P[0], e = P[d.endPrint];
  const cxS: [number, number, string, number][] = [], cyS: [number, number, string, number][] = [], sS: [number, number, string, number][] = [[0.04, 0.7, "power3.inOut", 0.84]], rS: [number, number, string, number][] = [[0.04, 0.7, "power3.inOut", -1]];
  for (const v of d.visits) { const p = P[v.i]; cxS.push([v.at, 0.9, "power3.inOut", p.x]); cyS.push([v.at, 0.9, "power3.inOut", p.y + 74]); sS.push([v.at, 0.9, "power3.inOut", v.s ?? 1.45]); rS.push([v.at, 0.9, "power3.inOut", p.r * 0.5]); }
  cxS.push([D - 1.62, 0.9, "power3.inOut", e.x]); cyS.push([D - 1.62, 0.9, "power3.inOut", e.y]); sS.push([D - 1.62, 0.9, "power3.inOut", 0.9]);
  sS.push([D - 0.72, 0.72, "power3.inOut", 3]); rS.push([D - 0.72, 0.72, "power3.inOut", e.r]);
  const cx = tw(u, a.x, cxS), cy = tw(u, a.y, cyS), s = tw(u, 3, sS), rot = tw(u, a.r, rS);
  const flash = u < 0.32 ? 0.8 * (1 - E2(u / 0.32)) : 0;
  const links: [number, number][] = [];
  for (let i = 1; i < P.length; i++) links.push([i - 1, i]);
  if (P.length > 3) links.push([0, P.length - 1]);
  const path = ([i, j]: [number, number]) => { const p = pinOf(P[i]), q = pinOf(P[j]), len = Math.hypot(q.px - p.px, q.py - p.py); return `M${p.px} ${p.py} Q${(p.px + q.px) / 2} ${(p.py + q.py) / 2 + len * 0.05} ${q.px} ${q.py}`; };
  return (
    <AbsoluteFill style={{ overflow: "hidden", background: "#000" }}>
      <div style={{ position: "absolute", left: 0, top: 0, width: 5000, height: 2600, transformOrigin: "0 0", transform: `translate(960px,540px) rotate(${(-rot).toFixed(3)}deg) scale(${s.toFixed(4)}) translate(${-cx}px,${-cy}px)`,
        }}>
        <div style={{ position: "absolute", left: -3000, top: -3000, width: 11000, height: 8600, background: `url(${wallTex()}), #DEDBD3` }} />
        <div style={{ position: "absolute", left: 0, top: 0, width: 5000, height: 2600, background: "radial-gradient(ellipse 55% 65% at 42% 38%, rgba(255,255,255,.65), rgba(255,255,255,0) 72%)" }} />
        <svg width={5000} height={2600} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
          <defs><filter id="ths" x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur stdDeviation="3" /></filter></defs>
          <g transform="translate(7 11)" filter="url(#ths)" fill="none" stroke="rgba(0,0,0,.2)" strokeWidth={5}>{links.map((l, i) => <path key={i} d={path(l)} />)}</g>
          <g fill="none" stroke="#B3201C" strokeWidth={4.5} strokeLinecap="round">{links.map((l, i) => <path key={i} d={path(l)} />)}</g>
        </svg>
        {P.map((p, i) => <PrintView key={i} p={p} fps={fps} />)}
        {P.map((p, i) => p.card ? (
          <div key={`c${i}`} style={{ position: "absolute", left: p.x - 170, top: p.y + 236, width: 340, padding: "16px 18px", background: "#F4EFE2", boxShadow: "0 10px 18px rgba(0,0,0,.18)", fontFamily: '"Special Elite", "Courier New", monospace', fontSize: 34, lineHeight: "40px", color: "#1E1B16", textAlign: "center", transformOrigin: "50% 0", transform: `rotate(${(-p.r * 0.6).toFixed(2)}deg)` }}>{p.card}</div>
        ) : null)}
        {P.map((p, i) => { const q = pinOf(p); return <div key={`p${i}`} style={{ position: "absolute", left: q.px - 14, top: q.py - 14, width: 28, height: 28, borderRadius: "50%", background: "radial-gradient(circle at 34% 30%, #FFB3AA 0, #E53935 30%, #9B1111 76%, #5E0909 100%)", boxShadow: "4px 7px 6px rgba(0,0,0,.3)" }} />; })}
        {P.map((p, i) => p.card ? <div key={`cp${i}`} style={{ position: "absolute", left: p.x - 9, top: p.y + 232, width: 18, height: 18, borderRadius: "50%", background: "radial-gradient(circle at 34% 30%, #FFE7A8 0, #E0A21B 40%, #7A5208 100%)", boxShadow: "3px 5px 5px rgba(0,0,0,.3)" }} /> : null)}
      </div>
      {flash > 0.002 ? <AbsoluteFill style={{ background: "#fff", opacity: flash }} /> : null}
    </AbsoluteFill>
  );
};
const E2 = (x: number) => 1 - Math.pow(1 - clamp01(x), 3);

// ---------- layer ----------
export const DeviceLayer: React.FC<{ edl: FilmEdl; t: number }> = ({ edl, t }) => (
  <>
    {edl.devices.map((d, i) => {
      const u = t - d.start;
      if (u < 0 || u > d.dur) return null;
      switch (d.type) {
        case "chat": return <Chat key={i} u={u} D={d.dur} messages={d.messages} watching={d.watching} />;
        case "comment": return <Comment key={i} u={u} D={d.dur} d={d} />;
        case "notif": return <Notifs key={i} u={u} D={d.dur} d={d} />;
        case "subcard": return <SubCard key={i} u={u} ch={edl.channel} />;
        case "subpill": return <SubPill key={i} u={u} ch={edl.channel} />;
        case "board": return <Board key={i} u={u} D={d.dur} d={d} />;
        case "counter": return <Counter key={i} u={u} D={d.dur} d={d} />;
        case "rules": return <Rules key={i} u={u} D={d.dur} d={d} />;
        case "title": return <TitleCard key={i} u={u} d={d} />;
        case "caps": return <Caps key={i} u={u} D={d.dur} d={d} />;
      }
      return null;
    })}
  </>
);
