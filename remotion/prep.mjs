// Cloud pre-pass: exact re-encode (60 fps, ≤1440p, no audio) of the clips needed for a frame range.
// edl.clipFx[file] (optional) adds a per-clip ffmpeg filter, e.g. a gamma lift for night footage.
// A shot may point at a variant "clips/NAME__gNNN.mp4": it is made here from clips/NAME.mp4 with its own clipFx,
// so one dark shot can be lifted without washing out the bright shots that use the same clip.
// Shots and video overlays both count; transparent .webm memes are kept as they are.
// Usage: node prep.mjs <fromFrame> <toFrame>
import fs from "node:fs";
import { execFileSync } from "node:child_process";

const [a, b] = process.argv.slice(2).map(Number);
const edl = JSON.parse(fs.readFileSync("public/edl.json", "utf8"));
const fps = edl.fps;
const need = new Set();
const add = (file, start, dur) => {
  const s0 = Math.round(start * fps) - 40, s1 = Math.round((start + dur) * fps) + 40;
  if (file && file.startsWith("clips/") && s1 >= a && s0 <= b) need.add(file);
};
for (const s of edl.shots) add(s.file, s.start, s.dur);
for (const o of edl.overlays) if (o.file) add(o.file, o.start, o.dur);
console.log(`frames ${a}-${b}: ${need.size} clips`);
const base = (f) => f.replace(/__g\d+\.mp4$/, ".mp4");
// variants first: they must read the untouched original before it is re-encoded in place
const order = [...need].sort((x, y) => Number(base(y) !== y) - Number(base(x) !== x));
for (const f of order) {
  const src = `public/${base(f)}`, out = `public/${f}`;
  if (!fs.existsSync(src)) { console.log(`MISSING ${src}`); continue; }
  if (f.endsWith(".webm")) continue;
  const tmp = out.replace(/\.mp4$/, ".prep.mp4");
  execFileSync("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", "-i", src, "-an",
    "-vf", `fps=60,scale='if(gt(ih,iw),min(iw,2160),-2)':'if(gt(ih,iw),-2,min(ih,1440))':flags=lanczos,${(edl.clipFx && edl.clipFx[f]) ? edl.clipFx[f] + "," : ""}format=yuv420p`,
    "-c:v", "libx264", "-preset", "veryfast", "-crf", "16", "-g", "30", "-movflags", "+faststart", tmp]);
  fs.renameSync(tmp, out);
}
if (!process.env.PREP_KEEP) for (const f of fs.readdirSync("public/clips")) if (!need.has(`clips/${f}`)) fs.unlinkSync(`public/clips/${f}`);
