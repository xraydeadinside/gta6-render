import React from "react";
import {
  AbsoluteFill,
  Easing,
  cancelRender,
  continueRender,
  delayRender,
  Audio,
  interpolate,
  OffthreadVideo,
  Sequence,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import type { Edl, Shot } from "./types";
import { Captions } from "./Captions";
import { OverlayLayer } from "./Overlays";
import { FilmPanel } from "./Movies";

const fontFace = `@font-face { font-family: 'Anton'; src: url('${staticFile("Anton-Regular.ttf")}'); }`;
// block rendering until the font is really loaded; fail loudly instead of falling back to a serif font
const fontHandle = delayRender("Anton font");
new FontFace("Anton", `url('${staticFile("Anton-Regular.ttf")}')`).load()
  .then((f) => { document.fonts.add(f); continueRender(fontHandle); })
  .catch((e) => cancelRender(new Error("Anton font failed to load: " + e)));


// Seam maths. curve: partial travel along the current (LEFT) with blur, mirrored power4 in/out;
// zoom: zoom-through (scale grows on both sides of the cut = Z forward); arrive: inverse zoom (scale shrinks on both sides = Z back).
const IN5 = Easing.in(Easing.poly(5)), OUT5 = Easing.out(Easing.poly(5)), IN4 = Easing.in(Easing.poly(4)), EXPO = Easing.out(Easing.exp);
const cl = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const shotSeam = (frame: number, len: number, fps: number, sIn?: string, sOut?: string) => {
  let x = 0, scale = 1, blur = 0, opacity = 1;
  if (sIn === "curve") { const f = Math.round(0.33 * fps); const p = interpolate(frame, [0, f], [1, 0], { ...cl, easing: OUT5 }); x += 110 * p; scale = Math.max(scale, 1 + 0.13 * p); blur = Math.max(blur, 12 * p); }
  if (sIn === "zoom") { const f = Math.round(0.5 * fps); const q = interpolate(frame, [0, f], [0, 1], { ...cl, easing: EXPO }); scale *= 1 + 0.06 * q; blur = Math.max(blur, 18 * (1 - q)); opacity = Math.min(opacity, 0.15 + 0.85 * q); }
  if (sIn === "arrive") { const f = Math.round(0.6 * fps); const q = interpolate(frame, [0, f], [0, 1], { ...cl, easing: EXPO }); scale *= 1.25 - 0.25 * q; blur = Math.max(blur, 14 * (1 - q)); }
  if (sOut === "curve") { const f = Math.round(0.33 * fps); const p = interpolate(frame, [len - f, len], [0, 1], { ...cl, easing: IN5 }); x -= 110 * p; scale = Math.max(scale, 1 + 0.13 * p); blur = Math.max(blur, 12 * p); }
  if (sOut === "zoom") { const f = Math.round(0.2 * fps); const p = interpolate(frame, [len - f, len], [0, 1], { ...cl, easing: IN4 }); scale *= 1 + 0.2 * p; blur = Math.max(blur, 18 * p); opacity = Math.min(opacity, interpolate(frame, [len - f, len], [1, 0.15], cl)); }
  if (sOut === "arrive") { const f = Math.round(0.2 * fps); const p = interpolate(frame, [len - f, len], [0, 1], { ...cl, easing: IN4 }); scale *= 1 - 0.08 * p; blur = Math.max(blur, 14 * p); }
  return { x, scale, blur, opacity };
};

const ShotView: React.FC<{ shot: Shot }> = ({ shot }) => {
  if (shot.panel) return <FilmPanel file={shot.file} from={shot.from ?? 0} dur={shot.dur} label={typeof shot.panel === "string" ? shot.panel : undefined} crop={shot.crop} ox={shot.ox} oy={shot.oy} vert={shot.vert} />;
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const len = Math.max(1, Math.round(shot.dur * fps));
  const [z0, z1] = shot.zoom ?? [1.0, 1.06];
  const crop = shot.crop ?? 1;
  const scale = interpolate(frame, [0, len], [z0, z1], { extrapolateRight: "clamp" }) * crop;
  const filter = shot.gray ? `grayscale(1) brightness(${shot.bright ?? 1.0}) contrast(1.15)` : `brightness(${shot.bright ?? 1.08}) saturate(${shot.sat ?? 1.25}) contrast(${shot.contrast ?? 1.06})`;
  const origin = `${(shot.ox ?? 0.5) * 100}% ${(shot.oy ?? 0.5) * 100}%`;
  // seams (pro-motion-video): the footage itself carries the cut
  const seam = shotSeam(frame, len, fps, shot.seamIn, shot.seamOut);
  return (
    <AbsoluteFill style={{ overflow: "hidden", backgroundColor: "black" }}>
      <AbsoluteFill style={{ opacity: seam.opacity }}>
        <AbsoluteFill style={{ translate: `${seam.x}px 0px`, scale: String(seam.scale), filter: seam.blur > 0.05 ? `blur(${seam.blur}px)` : undefined }}>
          <OffthreadVideo
            src={staticFile(shot.file)}
            muted
            startFrom={Math.round((shot.from ?? 0) * fps)}
            playbackRate={shot.rate ?? 1}
            style={{ width: "100%", height: "100%", objectFit: "cover", transform: `scale(${scale})`, transformOrigin: origin, filter }}
          />
        </AbsoluteFill>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// Camera punch: quick zoom-in + shake on accent moments (memes, impacts, cards).
const Punch: React.FC<{ times: number[]; children: React.ReactNode }> = ({ times, children }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  let k = 0;
  for (const p of times) { const d = t - p; if (d >= 0 && d < 0.45) k = Math.max(k, 1 - d / 0.45); }
  const scale = 1 + 0.09 * k * k;
  const sx = Math.sin(frame * 2.7) * 14 * k, sy = Math.cos(frame * 3.1) * 10 * k;
  return <AbsoluteFill style={{ transform: `translate(${sx}px, ${sy}px) scale(${scale})` }}>{children}</AbsoluteFill>;
};

export const Main: React.FC<{ edl: Edl; audioOnly?: boolean }> = ({ edl, audioOnly }) => {
  const { fps } = useVideoConfig();
  const f = (s: number) => Math.round(s * fps);

  // music volume: ducked while the narrator speaks
  // smooth ducking: louder in pauses, quieter under the voice; 1.5 s fades at track edges
  const musicVolume = (base: number, offset: number, dur: number) => (frame: number) => {
    const local = frame / fps;
    const t = local + offset;
    let dist = 99;
    for (const d of edl.duck) {
      if (t >= d.start && t <= d.end) { dist = 0; break; }
      dist = Math.min(dist, Math.abs(t - d.start), Math.abs(t - d.end));
    }
    const lift = interpolate(dist, [0.15, 0.6], [1, 2.2], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
    const edge = Math.min(1, local / 1.5, (dur - local) / 1.5);
    return Math.max(0, Math.min(1, base * lift * Math.max(0, edge)));
  };

  return (
    <AbsoluteFill style={{ backgroundColor: "black" }}>
      <style>{fontFace}</style>
      {audioOnly ? null : (
        <Punch times={edl.punches ?? []}>
          {edl.shots.map((s, i) => (
            <Sequence key={`s${i}`} from={f(s.start)} durationInFrames={Math.max(1, f(s.dur))} premountFor={30}>
              <ShotView shot={s} />
            </Sequence>
          ))}
        </Punch>
      )}

      {audioOnly ? null : <OverlayLayer overlays={edl.overlays} />}
      {audioOnly ? null : <Captions words={edl.words} />}

      {edl.voice ? <Audio src={staticFile(edl.voice)} /> : null}
      {edl.music.map((m, i) => (
        <Sequence key={`m${i}`} from={f(m.start)} durationInFrames={Math.max(1, f(m.dur))}>
          <Audio src={staticFile(m.file)} startFrom={f(m.from ?? 0)} volume={musicVolume(m.volume, m.start, m.dur)} />
        </Sequence>
      ))}
      {edl.sfx.map((s, i) => (
        <Sequence key={`x${i}`} from={f(s.start)}>
          <Audio src={staticFile(s.file)} volume={s.volume} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
