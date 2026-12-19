// files (shots + video overlays) needed for frames a..b
import fs from "node:fs";
const [a, b] = process.argv.slice(2).map(Number);
const e = JSON.parse(fs.readFileSync("public/edl.json", "utf8"));
const s = new Set();
const add = (file, start, dur) => { const s0 = Math.round(start * e.fps) - 40, s1 = Math.round((start + dur) * e.fps) + 40; if (file && file.startsWith("clips/") && s1 >= a && s0 <= b) s.add(file.replace("clips/", "").replace(/__g\d+\.mp4$/, ".mp4")); };
for (const x of e.shots) add(x.file, x.start, x.dur);
for (const o of e.overlays) if (o.file) add(o.file, o.start, o.dur);
for (const f of s) console.log(f);
