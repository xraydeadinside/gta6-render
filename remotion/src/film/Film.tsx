import React, { useMemo } from "react";
import { AbsoluteFill, Audio, Img, OffthreadVideo, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { C0, camAt, clamp, clamp01, E, lerp, seeded, tw } from "./ease";
import type { FilmEdl, FShot, Sticker } from "./types";
import { DeviceLayer, worldFx } from "./Devices";
import { useFilmFonts } from "./fonts";

// ---------- seams between two shots (from the motion lab: transitions 1 & 7, objects 1 & 2) ----------
export const LENS_PRE = 1.58; // the next shot is already visible inside the magnifier this long before the cut
export const PALM_PRE = 0.46; // ...and under the passing palm trunk
const preOf = (s?: string) => (s === "lens" ? LENS_PRE : s === "palm" ? PALM_PRE : 0);

// magnifier state at u = t - cut (u in [-LENS_PRE, 0])
function lensAt(u: number) {
  const T = (x: number) => x - 2.18; // lab clock -> u
  const x = tw(u, 2420, [[T(0.62), 0.8, "power3.out", 1130], [T(1.62), 0.56, "power3.in", 960]]);
  const y = tw(u, 610, [[T(0.62), 0.8, "power3.out", 540], [T(1.62), 0.56, "power3.in", 540]]);
  const ang = tw(u, 41, [[T(0.62), 0.8, "power3.out", 34]]);
  const r = tw(u, 265, [[T(1.62), 0.56, "power3.in", 1330]]);
  const m = tw(u, 1.32, [[T(1.62), 0.56, "power3.in", 1]]);
  const fx = tw(u, 1, [[T(1.68), 0.5, "power2.in", 0]]);
  return { x, y, ang, r, m, fx };
}
// palm trunk x at u = t - cut
const trunkX = (u: number) => tw(u, 2000, [[-0.56, 0.55, "power1.inOut", -1100]]);

const Lens: React.FC<{ u: number; id: string }> = ({ u, id }) => {
  const { x, y, r, ang, fx } = lensAt(u);
  const rw = r * 0.085, a = ang;
  const r0 = r + rw * 0.45, fl = r * 0.2, gl = r * 1.05, fw = r * 0.15, gw = r * 0.21;
  const gx = x - r * 0.38, gy = y - r * 0.46;
  const arc = (rad: number, a0: number, a1: number) => `M${x + rad * Math.cos(a0)} ${y + rad * Math.sin(a0)} A${rad} ${rad} 0 0 1 ${x + rad * Math.cos(a1)} ${y + rad * Math.sin(a1)}`;
  return (
    <svg width={1920} height={1080} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
      <defs>
        <filter id={`${id}sh`} x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation={Math.round(r * 0.05)} /></filter>
        <filter id={`${id}gl`}><feGaussianBlur stdDeviation={1.5} /></filter>
        <radialGradient id={`${id}in`} cx={x} cy={y} r={r} gradientUnits="userSpaceOnUse"><stop offset="0.5" stopColor="#000" stopOpacity={0} /><stop offset="1" stopColor="#000" stopOpacity={0.42 * fx} /></radialGradient>
        <radialGradient id={`${id}hl`} cx={gx} cy={gy} r={r * 0.75} gradientUnits="userSpaceOnUse"><stop offset="0" stopColor="#fff" stopOpacity={0.2 * fx} /><stop offset="1" stopColor="#fff" stopOpacity={0} /></radialGradient>
        <linearGradient id={`${id}rim`} x1={x - r} y1={y - r} x2={x + r} y2={y + r} gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#F4F4F2" /><stop offset="0.32" stopColor="#ABABAE" /><stop offset="0.52" stopColor="#5C5C60" /><stop offset="0.72" stopColor="#CACACD" /><stop offset="1" stopColor="#38383B" />
        </linearGradient>
        <linearGradient id={`${id}neck`} x1="0" y1={-fw / 2} x2="0" y2={fw / 2} gradientUnits="userSpaceOnUse"><stop offset="0" stopColor="#E8E8E6" /><stop offset="0.45" stopColor="#8E8E92" /><stop offset="1" stopColor="#3A3A3D" /></linearGradient>
        <linearGradient id={`${id}grip`} x1="0" y1={-gw / 2} x2="0" y2={gw / 2} gradientUnits="userSpaceOnUse"><stop offset="0" stopColor="#4A4A4F" /><stop offset="0.3" stopColor="#2A2A2E" /><stop offset="1" stopColor="#0C0C0E" /></linearGradient>
      </defs>
      {/* shadow of rim + handle on the shot below */}
      <g opacity={0.42 * fx} filter={`url(#${id}sh)`} transform={`translate(${r * 0.15} ${r * 0.2})`}>
        <circle cx={x} cy={y} r={r} fill="none" stroke="#000" strokeWidth={rw} />
        <rect x={r} y={-r * 0.1} width={r * 1.25} height={r * 0.2} fill="#000" transform={`translate(${x} ${y}) rotate(${a})`} />
      </g>
      {/* glass: vignette, soft highlight, a glint arc */}
      <circle cx={x} cy={y} r={r} fill={`url(#${id}in)`} />
      <circle cx={x} cy={y} r={r} fill={`url(#${id}hl)`} />
      <path d={arc(r * 0.86, Math.PI * 1.08, Math.PI * 1.36)} fill="none" stroke="#fff" strokeOpacity={0.5 * fx} strokeWidth={r * 0.028} strokeLinecap="round" filter={`url(#${id}gl)`} />
      {/* handle */}
      <g transform={`translate(${x} ${y}) rotate(${a})`}>
        <rect x={r0} y={-fw / 2} width={fl} height={fw} fill={`url(#${id}neck)`} />
        <rect x={r0 + fl} y={-gw / 2} width={gl} height={gw} rx={gw / 2} fill={`url(#${id}grip)`} />
        <rect x={r0 + fl + gw * 0.3} y={-gw * 0.32} width={gl - gw * 0.8} height={gw * 0.08} fill="rgba(255,255,255,.16)" />
      </g>
      {/* rim */}
      <circle cx={x} cy={y} r={r} fill="none" stroke={`url(#${id}rim)`} strokeWidth={rw} />
      <circle cx={x} cy={y} r={r - rw / 2} fill="none" stroke="rgba(0,0,0,.55)" strokeWidth={Math.max(1.5, rw * 0.07)} />
      <circle cx={x} cy={y} r={r + rw / 2} fill="none" stroke="rgba(0,0,0,.55)" strokeWidth={Math.max(1.5, rw * 0.07)} />
    </svg>
  );
};

// a palm trunk right at the lens, against the light (procedural, built once per tab)
let trunkUrl: string | null = null;
function trunkTex() {
  if (trunkUrl) return trunkUrl;
  const W = 900, H = 1300, cv = document.createElement("canvas"); cv.width = W; cv.height = H;
  const c = cv.getContext("2d")!, rnd = seeded(7);
  const edge = (right: boolean) => { const pts: [number, number][] = []; for (let y = -20; y <= H + 20; y += 26) pts.push([right ? W - 70 - rnd() * 55 : 70 + rnd() * 55, y]); return pts; };
  const Lp = edge(false), Rp = edge(true).reverse();
  c.beginPath(); Lp.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); Rp.forEach(([x, y]) => c.lineTo(x, y)); c.closePath();
  let g = c.createLinearGradient(0, 0, W, 0);
  g.addColorStop(0.05, "#0A0806"); g.addColorStop(0.3, "#2A221B"); g.addColorStop(0.45, "#3A2F25"); g.addColorStop(0.7, "#1A1510"); g.addColorStop(0.95, "#070605");
  c.fillStyle = g; c.fill(); c.save(); c.clip();
  for (let row = 0, y = -30; y < H + 40; row++, y += 30 + rnd() * 10) {
    for (let x = (row % 2) * 60 - 60; x < W + 60; x += 110 + rnd() * 30) {
      const w = 90 + rnd() * 50, d = 10 + rnd() * 8;
      c.beginPath(); c.moveTo(x - w / 2, y); c.quadraticCurveTo(x, y + d * 2, x + w / 2, y);
      c.lineWidth = 5 + rnd() * 5; c.strokeStyle = `rgba(0,0,0,${0.45 + rnd() * 0.3})`; c.stroke();
      c.beginPath(); c.moveTo(x - w / 2, y - 5); c.quadraticCurveTo(x, y + d * 2 - 5, x + w / 2, y - 5);
      c.lineWidth = 2; c.strokeStyle = `rgba(190,160,120,${0.06 + rnd() * 0.08})`; c.stroke();
    }
  }
  for (let i = 0; i < 12000; i++) { c.fillStyle = `rgba(${rnd() < 0.6 ? "0,0,0" : "200,175,140"},${rnd() * 0.1})`; c.fillRect(rnd() * W, rnd() * H, 1 + rnd() * 2, 4 + rnd() * 14); }
  g = c.createLinearGradient(0, 0, W, 0);
  g.addColorStop(0.07, "rgba(0,0,0,0)"); g.addColorStop(0.11, "rgba(220,215,205,.16)"); g.addColorStop(0.17, "rgba(0,0,0,0)");
  c.fillStyle = g; c.fillRect(0, 0, W, H); c.restore();
  trunkUrl = cv.toDataURL("image/png");
  return trunkUrl;
}

// ---------- one footage shot ----------
const ShotView: React.FC<{ s: FShot; i: number; next?: FShot }> = ({ s, i, next }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pre = preOf(s.seamIn);
  const u = frame / fps - pre; // seconds from this shot's cut-in (negative while pre-rolled)
  const end = s.dur; // the cut to the next shot, in u
  const out = next?.seamIn;

  let x = 0, scale = 1, blur = 0, hblur = 0, clip: string | undefined, z = 0;
  // entry
  if (s.seamIn === "whip") { const k = tw(u, 1, [[0, 0.4, "power4.out", 0]]); x += 230 * k; hblur = Math.max(hblur, 14 * k); }
  if (s.seamIn === "rack") { const k = tw(u, 1, [[0, 0.36, "power2.out", 0]]); scale *= 1 + 0.06 * k; blur = Math.max(blur, 13 * k); }
  if (s.seamIn === "lens" && u < 0) {
    const L = lensAt(u);
    clip = `circle(${L.r.toFixed(1)}px at ${L.x.toFixed(1)}px ${L.y.toFixed(1)}px)`;
    z = 2;
  }
  let originX = 960, originY = 540, lensScale = 1;
  if (s.seamIn === "lens" && u < 0) { const L = lensAt(u); originX = L.x; originY = L.y; lensScale = L.m; }
  if (s.seamIn === "palm") { x += tw(u, 90, [[-0.41, 1.1, "power2.out", 0]]); if (u < 0) z = -1; }
  // exit (the next shot decides how we leave)
  const v = u - end;
  if (out === "whip") { const k = tw(v, 0, [[-0.32, 0.32, "power4.in", 1]]); x -= 230 * k; hblur = Math.max(hblur, 14 * k); }
  if (out === "rack") { const k = tw(v, 0, [[-0.28, 0.28, "power2.in", 1]]); scale *= 1 + 0.06 * k; blur = Math.max(blur, 13 * k); }
  if (out === "palm") {
    x += tw(v, 0, [[-1.21, 1.15, "power1.in", -110]]);
    const seam = clamp(trunkX(v) + 450, 0, 1920);
    if (seam < 1920) clip = `inset(0 ${1920 - seam}px 0 0)`;
    z = 1;
  }
  // a sideways move must never open a black edge: grow just enough to cover it (the motion blur hides the zoom)
  const cover = 1 + Math.abs(x) / 960;
  const crop = s.crop ?? 1;
  const [p0, p1] = s.push ?? [1, 1];
  const push = lerp(p0, p1, clamp01(u / Math.max(0.1, s.dur)));
  const look = `brightness(${s.bright ?? 1.04}) saturate(${s.sat ?? 1.12}) contrast(${s.contrast ?? 1.04})`;
  const fid = `hb${i}`;
  const filters = [hblur > 0.2 ? `url(#${fid})` : "", blur > 0.2 ? `blur(${blur.toFixed(2)}px)` : ""].join(" ").trim();
  return (
    <AbsoluteFill style={{ zIndex: z, clipPath: clip, overflow: "hidden" }}>
      <svg width="0" height="0" style={{ position: "absolute" }}>
        <filter id={fid} x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation={`${hblur.toFixed(2)} 0`} edgeMode="duplicate" /></filter>
      </svg>
      <AbsoluteFill style={{ transform: `translateX(${x.toFixed(2)}px) scale(${(scale * lensScale * cover).toFixed(4)})`, transformOrigin: `${originX}px ${originY}px`, filter: filters || undefined }}>
        <OffthreadVideo
          src={staticFile(s.file)}
          muted
          startFrom={Math.max(0, Math.round((s.from - pre * (s.rate ?? 1)) * fps))}
          playbackRate={s.rate ?? 1}
          style={{ width: "100%", height: "100%", objectFit: "cover", transform: `scale(${(crop * push).toFixed(4)})`, transformOrigin: `${(s.ox ?? 0.5) * 100}% ${(s.oy ?? 0.5) * 100}%`, filter: look }}
        />
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// overlays that belong to a seam and sit above all footage (the lens rim, the trunk)
const SeamOverlays: React.FC<{ shots: FShot[]; t: number }> = ({ shots, t }) => {
  const els: React.ReactNode[] = [];
  shots.forEach((s, i) => {
    const u = t - s.start;
    if (s.seamIn === "lens" && u >= -LENS_PRE && u < 0) els.push(<Lens key={`l${i}`} u={u} id={`ln${i}`} />);
    if (s.seamIn === "palm" && u >= -0.6 && u < 0.05) {
      const px = trunkX(u);
      els.push(
        <div key={`p${i}`} style={{ position: "absolute", left: 0, top: -110, width: 900, height: 1300, backgroundImage: `url(${trunkTex()})`, backgroundSize: "100% 100%", transform: `translateX(${px.toFixed(1)}px) rotate(4deg)`, filter: "url(#palmblur)" }} />
      );
    }
  });
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <svg width="0" height="0" style={{ position: "absolute" }}>
        <filter id="palmblur" x="-30%" y="-5%" width="160%" height="110%"><feGaussianBlur stdDeviation="38 12" /></filter>
      </svg>
      {els}
    </AbsoluteFill>
  );
};

// ---------- meme stickers: the channel mascot, a still picture that moves only as a whole ----------
const STK_Y = 1100;
function stickerAt(st: Sticker, u: number) {
  if (u < 0 || u > st.D) return null;
  const ein = st.ein ?? 0.2, eout = st.eout ?? 0.16;
  const kin = 1 - E["expo.out"](clamp01(u / ein)), kout = E["power3.in"](clamp01((u - (st.D - eout)) / eout)), k = Math.max(kin, kout);
  const [fx, fy, fr = 0, fs = 1] = st.from, [dx, dy, dr] = st.drift || [0, -20, 1.5], w = u / st.D;
  return { x: st.x + fx * k + dx * w, y: STK_Y + fy * k + dy * w, r: (st.r || 0) + fr * k + dr * w, s: 1 + (fs - 1) * k };
}
const StickerView: React.FC<{ st: Sticker; t: number }> = ({ st, t }) => {
  const u = t - st.at;
  const p = stickerAt(st, u);
  if (!p) return null;
  const q = stickerAt(st, u - 1 / 120) || p; // 180° shutter at 60 fps
  const travel = Math.hypot(p.x - q.x, p.y - q.y) + Math.abs(p.r - q.r) * 9 + Math.abs(p.s - q.s) * 600;
  const n = clamp(Math.ceil(travel / 5), 1, 12);
  const h = st.h ?? 560;
  const copies = [];
  for (let k = 0; k < n; k++) {
    const a = n > 1 ? k / (n - 1) : 1;
    const x = lerp(q.x, p.x, a), y = lerp(q.y, p.y, a) + 52, r = lerp(q.r, p.r, a), s = lerp(q.s, p.s, a);
    copies.push(
      <Img key={k} src={staticFile(`chars/${st.name}.png`)} style={{ position: "absolute", left: x, top: y, height: h, transform: `translate(-50%, -100%) rotate(${r.toFixed(2)}deg) scale(${s.toFixed(4)})`, transformOrigin: "50% 100%", opacity: 1 / n, mixBlendMode: n > 1 ? "plus-lighter" : "normal" }} />
    );
  }
  return <AbsoluteFill style={{ isolation: "isolate", filter: "drop-shadow(0 7px 18px rgba(0,0,0,.24))" }}>{copies}</AbsoluteFill>;
};

// ---------- the film ----------
export const Film: React.FC<{ edl: FilmEdl; audioOnly?: boolean }> = ({ edl, audioOnly }) => {
  useFilmFonts();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const f = (s: number) => Math.round(s * fps);

  // camera over the footage (punch-ins, the tilt, the B&W hit)
  const c = edl.cams.length ? camAt(edl.cams, t) : C0, p = edl.cams.length ? camAt(edl.cams, Math.max(0, t - 1 / fps)) : C0;
  let { s, fx, fy } = c; const r = c.r;
  if (s >= 1 && Math.abs(r) < 0.01) { fx = clamp(fx, 960 / s, 1920 - 960 / s); fy = clamp(fy, 540 / s, 1080 - 540 / s); }
  let zs = Math.abs(Math.log(c.s / p.s)) * 60; if (zs > 30) zs = 0;
  const ps = Math.hypot(c.fx - p.fx, c.fy - p.fy) * c.s * 60, rs = Math.abs(c.r - p.r) * 60;
  const mb = Math.min(12, zs * 0.8 + (ps > 20000 ? 0 : ps / 500) + rs / 50) / Math.max(c.s, 0.5);
  let fl = 0, br = 1, ct = 1, gs = 0;
  for (const [ti, k] of edl.flashes) { const d = t - ti; if (d >= 0 && d < 1.2) { fl += k * 0.92 * Math.exp(-d / 0.045); br += k * 1.25 * Math.exp(-d / 0.1); ct -= k * 0.18 * Math.exp(-d / 0.1); } }
  for (const [t0, t1] of edl.bw) { if (t >= t0 && t < t1) gs = 1; else if (t >= t1 && t < t1 + 0.06) gs = Math.max(gs, 1 - (t - t1) / 0.06); }
  if (gs) { ct *= 1 + 0.2 * gs; br *= 1 + 0.04 * gs; }
  const camFilter = br !== 1 || ct !== 1 || gs || mb > 0.3 ? `brightness(${br.toFixed(3)}) contrast(${ct.toFixed(3)}) grayscale(${gs.toFixed(3)})${mb > 0.3 ? ` blur(${mb.toFixed(2)}px)` : ""}` : undefined;
  const W = worldFx(edl.devices, t);

  // music: ducked under the narrator, louder in pauses, 1.5 s fades at the edges
  const musicVolume = (base: number, offset: number, dur: number) => (fr: number) => {
    const local = fr / fps, tt = local + offset;
    let dist = 99;
    for (const d of edl.duck) { if (tt >= d.start && tt <= d.end) { dist = 0; break; } dist = Math.min(dist, Math.abs(tt - d.start), Math.abs(tt - d.end)); }
    const lift = interpolate(dist, [0.15, 0.6], [1, 2.2], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
    const edge = Math.min(1, local / 1.5, (dur - local) / 1.5);
    return Math.max(0, Math.min(1, base * lift * Math.max(0, edge)));
  };

  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      {audioOnly ? null : (
        <>
          <AbsoluteFill style={{ filter: camFilter }}>
            <AbsoluteFill style={{ transformOrigin: "0 0", transform: `translate(960px,540px) rotate(${r.toFixed(3)}deg) scale(${s.toFixed(4)}) translate(${-fx}px,${-fy}px)` }}>
              <AbsoluteFill style={{ transformOrigin: W.origin, transform: W.transform, filter: W.filter }}>
                {edl.shots.map((sh, i) => {
                  const pre = preOf(sh.seamIn);
                  return (
                    <Sequence key={`s${i}`} from={f(sh.start - pre)} durationInFrames={Math.max(1, f(sh.dur + pre))} premountFor={45}>
                      <ShotView s={sh} i={i} next={edl.shots[i + 1]} />
                    </Sequence>
                  );
                })}
                <SeamOverlays shots={edl.shots} t={t} />
              </AbsoluteFill>
            </AbsoluteFill>
          </AbsoluteFill>
          {fl > 0.002 ? <AbsoluteFill style={{ backgroundColor: "#fff", opacity: Math.min(0.95, fl) }} /> : null}
          <DeviceLayer edl={edl} t={t} />
          {edl.stickers.map((st, i) => (t >= st.at - 0.1 && t <= st.at + st.D + 0.1 ? <StickerView key={`k${i}`} st={st} t={t} /> : null))}
        </>
      )}
      {edl.voice ? <Audio src={staticFile(edl.voice)} /> : null}
      {edl.music.map((m, i) => (
        <Sequence key={`m${i}`} from={f(m.start)} durationInFrames={Math.max(1, f(m.dur))}>
          <Audio src={staticFile(m.file)} startFrom={f(m.from ?? 0)} volume={musicVolume(m.volume, m.start, m.dur)} />
        </Sequence>
      ))}
      {edl.sfx.map((x, i) => (
        <Sequence key={`x${i}`} from={f(x.start)}>
          <Audio src={staticFile(x.file)} volume={x.volume} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
