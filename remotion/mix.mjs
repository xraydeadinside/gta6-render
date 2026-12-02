// Fast audio mix (replaces the slow Remotion audio-only render). Same rules as Main.tsx:
// voice at 1.0, music ducked under speech (lift 1 -> 2.2 in pauses, 1.5 s edge fades), sfx at their volume.
// Usage: node mix.mjs out/mix.wav   (run in money/remotion, assets in public/)
import fs from "node:fs";
import { execFileSync } from "node:child_process";

const SR = 48000, CH = 2;
const edl = JSON.parse(fs.readFileSync("public/edl.json", "utf8"));
const N = Math.ceil(edl.duration * SR);
const out = new Float32Array(N * CH);

const decode = (file, from = 0, dur = 0) => {
  const args = ["-hide_banner", "-loglevel", "error", "-ss", String(from), "-i", `public/${file}`];
  if (dur) args.push("-t", String(dur));
  args.push("-ac", "2", "-ar", String(SR), "-f", "f32le", "-");
  const buf = execFileSync("ffmpeg", args, { maxBuffer: 1 << 30 });
  return new Float32Array(buf.buffer, buf.byteOffset, buf.byteLength / 4);
};
const add = (pcm, at, gain) => {
  const o = Math.round(at * SR) * CH;
  const len = Math.min(pcm.length, out.length - o);
  for (let i = 0; i < len; i++) out[o + i] += pcm[i] * gain(i >> 1);
};
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

// edl.voiceFrom: start offset inside the narration track (used when rendering a Short cut from a long video)
if (edl.voice) add(decode(edl.voice, edl.voiceFrom || 0, edl.voiceFrom ? edl.duration : 0), 0, () => 1);

for (const m of edl.music) {
  const pcm = decode(m.file, m.from ?? 0, m.dur);
  const cache = new Map();
  const vol = (frame) => {
    if (cache.has(frame)) return cache.get(frame);
    const local = frame / edl.fps, t = local + m.start;
    let dist = 99;
    for (const d of edl.duck) {
      if (t >= d.start && t <= d.end) { dist = 0; break; }
      dist = Math.min(dist, Math.abs(t - d.start), Math.abs(t - d.end));
    }
    const lift = 1 + clamp((dist - 0.15) / 0.45, 0, 1) * 1.2;
    const edge = Math.max(0, Math.min(1, local / 1.5, (m.dur - local) / 1.5));
    const v = clamp(m.volume * lift * edge, 0, 1);
    cache.set(frame, v);
    return v;
  };
  add(pcm, m.start, (s) => vol(Math.floor(s / SR * edl.fps)));
}

for (const s of edl.sfx) add(decode(s.file), s.start, () => s.volume ?? 1);

// soft safety limiter
for (let i = 0; i < out.length; i++) { const x = out[i]; if (Math.abs(x) > 0.98) out[i] = Math.tanh(x); }

const dst = process.argv[2] || "out/mix.wav";
const data = Buffer.from(out.buffer);
const h = Buffer.alloc(44);
h.write("RIFF", 0); h.writeUInt32LE(36 + data.length, 4); h.write("WAVE", 8);
h.write("fmt ", 12); h.writeUInt32LE(16, 16); h.writeUInt16LE(3, 20); h.writeUInt16LE(CH, 22);
h.writeUInt32LE(SR, 24); h.writeUInt32LE(SR * CH * 4, 28); h.writeUInt16LE(CH * 4, 32); h.writeUInt16LE(32, 34);
h.write("data", 36); h.writeUInt32LE(data.length, 40);
fs.mkdirSync(dst.replace(/[^/]+$/, "") || ".", { recursive: true });
const fd = fs.openSync(dst, "w"); fs.writeSync(fd, h); fs.writeSync(fd, data); fs.closeSync(fd);
console.log(`mix ${edl.duration}s -> ${dst}`);
