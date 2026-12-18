import type { CamKey } from "./ease";

// Edit list for the "film" package (built from the motion lab). Times are seconds on the video timeline.
export type Seam = "cut" | "whip" | "rack" | "lens" | "palm";
export type FShot = {
  file: string; // clips/NAME.mp4 inside public/
  start: number;
  dur: number;
  from: number; // seconds into the clip
  rate?: number;
  crop?: number; // scale around (ox, oy) to clear HUD / overlays / pillarbox
  ox?: number;
  oy?: number;
  bright?: number;
  sat?: number;
  contrast?: number;
  seamIn?: Seam; // how this shot enters from the previous one
  push?: [number, number]; // slow scale drift over the shot (only where the shot asks for it)
};

export type ChatMsg = [string, "" | "mod" | "mem", string, ...string[]]; // name, role, text, emoji names (Fluent 3D)
export type Notif = { at: number; app: string; icon: string; color: [string, string]; title: string; body: string; emoji?: string; ago?: string };
export type Print = { file: string; from: number; x: number; y: number; r: number; card?: string; crop?: number; ox?: number; oy?: number; look?: string };

export type Device =
  | { type: "chat"; start: number; dur: number; messages: ChatMsg[]; watching?: string }
  | { type: "comment"; start: number; dur: number; handle: string; ago: string; text: string; emoji?: string; likes: [string, string]; letter: string; color: string }
  | { type: "notif"; start: number; dur: number; items: Notif[] }
  | { type: "subcard"; start: number; dur: number }
  | { type: "subpill"; start: number; dur: number }
  | { type: "board"; start: number; dur: number; prints: Print[]; visits: { at: number; i: number; s?: number }[]; endPrint: number }
  // getaway lab: sticky-note counter, rules board, black title card, hook captions (times inside are local to the device start)
  | { type: "counter"; start: number; dur: number; tick?: number; kill?: number; enter?: boolean; exit?: boolean }
  | { type: "rules"; start: number; dur: number; rules: [string, string][]; pinAt?: number[]; focus?: { at: number; i: number }[]; marks?: { at: number; i: number }[] }
  | { type: "title"; start: number; dur: number; lines: string[][]; size?: number }
  | { type: "caps"; start: number; dur: number; groups: { at: number; words: string[]; end?: number }[] };

export type Sticker = { name: string; at: number; D: number; x: number; r?: number; from: [number, number, number?, number?]; drift?: [number, number, number]; ein?: number; eout?: number; h?: number };

export type FilmEdl = {
  kind: "film";
  fps: number;
  duration: number;
  voice: string;
  music: { file: string; start: number; dur: number; volume: number; from?: number }[];
  duck: { start: number; end: number }[];
  sfx: { file: string; start: number; volume: number }[];
  shots: FShot[];
  cams: CamKey[];
  flashes: [number, number][];
  bw: [number, number][];
  stickers: Sticker[];
  devices: Device[];
  channel: { name: string; handle: string; subs: [string, string]; videos: string; about: string; avatar: string };
};
