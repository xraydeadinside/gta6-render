// Edit decision list produced locally (build_edl.py) and rendered in the cloud.
export type Shot = {
  file: string; // path inside public/, e.g. "clips/atm_01.mp4"
  start: number; // seconds into the video timeline
  dur: number; // seconds on the timeline
  from?: number; // seconds into the clip (clips are pre-trimmed, usually 0)
  rate?: number; // playback rate (0.5 = slow-mo)
  bright?: number; // CSS brightness multiplier (night shots > 1)
  sat?: number; // CSS saturate multiplier
  contrast?: number;
  zoom?: [number, number]; // Ken Burns scale from -> to
  crop?: number; // extra scale to crop away edges/HUD bits
  ox?: number; // crop anchor 0..1 (transform-origin x)
  oy?: number;
  gray?: boolean; // black & white ("gone forever")
  vert?: boolean; // vertical movie/meme clip shown as a 9:16 frame
  panel?: string | boolean; // movie cutaway framed as a projected reel (string = label)
  seamIn?: "curve" | "zoom" | "arrive"; // entry through a seam (pro-motion-video): cut-the-curve LEFT, zoom-through (Z fwd), arrival (Z back)
  seamOut?: "curve" | "zoom" | "arrive";
  vband?: boolean; // vertical upload with a 16:9 game frame in the middle band (cover-crop to the band)
};

export type Word = { text: string; start: number; end: number; color?: string };

export type Overlay =
  | { type: "card"; start: number; dur: number; num: number; title: string; total: number }
  | { type: "tag"; start: number; dur: number; text: string; color: string; x: number; y: number; rot?: number }
  | { type: "stat"; start: number; dur: number; value: string; label?: string; color?: string }
  | { type: "badge"; start: number; dur: number; num: number }
  | { type: "teaser"; start: number; dur: number; text: string }
  | { type: "emoji"; start: number; dur: number; emoji: string; x: number; y: number }
  | { type: "title"; start: number; dur: number; text: string; sub?: string }
  | { type: "subscribe"; start: number; dur: number }
  | { type: "flash"; start: number; dur: number }
  | { type: "meme"; start: number; dur: number; src: string; label?: string; color?: string; side?: "left" | "right"; size?: number }
  | { type: "rain"; start: number; dur: number; src: string; count?: number }
  | { type: "stamp"; start: number; dur: number; text: string; color?: string; rot?: number }
  | { type: "chart"; start: number; dur: number; dir: "up" | "down"; label: string }
  | { type: "tracker"; start: number; dur: number; chapter: string; deadline: string; found: number; total: number; color?: string }
  | { type: "phone"; start: number; dur: number; kind: "call" | "text" | "bank" | "save"; title?: string; sub?: string; text?: string; checking?: number; savings?: number; wipe?: boolean; side?: "left" | "right" }
  | { type: "checklist"; start: number; dur: number; title: string; items: string[]; ticks: number[] }
  | { type: "deadline"; start: number; dur: number; chapter: string; mission: string; extra?: string }
  | { type: "polaroid"; start: number; dur: number; file: string; from: number; caption: string; side?: "left" | "right"; stamp?: string }
  | { type: "meter"; start: number; dur: number }
  | { type: "clapper"; start: number; dur: number; num: number; title: string; movie: string }
  | { type: "match"; start: number; dur: number; file: string; from: number; label: string; crop?: number; ox?: number; oy?: number; side?: "left" | "right" }
  | { type: "keyed"; start: number; dur: number; file: string; x: number; y: number; w: number; from?: number }
  | { type: "choice"; start: number; dur: number; options: string[]; pick: number; clickAt: number }
  | { type: "verdict"; start: number; dur: number; text: string; color: string; good: number; bad: number; prevGood: number; prevBad: number; final?: boolean }
  | { type: "chapter"; start: number; dur: number; num: number; total: number; title: string };

export type Sfx = { file: string; start: number; volume: number };

export type Edl = {
  fps: number;
  duration: number;
  voice: string;
  music: { file: string; start: number; dur: number; volume: number; from?: number }[];
  duck: { start: number; end: number }[]; // voice-active ranges for music ducking
  shots: Shot[];
  words: Word[];
  overlays: Overlay[];
  sfx: Sfx[];
  punches?: number[];
};
