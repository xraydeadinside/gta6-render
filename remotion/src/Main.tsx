import React from "react";
import {
  AbsoluteFill,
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
  return (
    <AbsoluteFill style={{ overflow: "hidden", backgroundColor: "black" }}>
      <OffthreadVideo
        src={staticFile(shot.file)}
        muted
        startFrom={Math.round((shot.from ?? 0) * fps)}
        playbackRate={shot.rate ?? 1}
        style={{ width: "100%", height: "100%", objectFit: "cover", transform: `scale(${scale})`, transformOrigin: origin, filter }}
      />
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
