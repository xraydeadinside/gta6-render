// Motion maths shared by the film devices. Everything is a pure function of time (seconds), so a frame can be rendered alone.
export const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
export const clamp = (x: number, a: number, b: number) => (x < a ? a : x > b ? b : x);
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

type Fn = (x: number) => number;
const pIn = (p: number): Fn => (x) => Math.pow(x, p);
const pOut = (p: number): Fn => (x) => 1 - Math.pow(1 - x, p);
const pInOut = (p: number): Fn => (x) => (x < 0.5 ? Math.pow(2, p - 1) * Math.pow(x, p) : 1 - Math.pow(-2 * x + 2, p) / 2);
export const back = (s = 1.7): Fn => (x) => 1 + (s + 1) * Math.pow(x - 1, 3) + s * Math.pow(x - 1, 2);

// GSAP names -> curves (power1 = quad, power2 = cubic, power3 = quart, power4 = quint)
export const E: Record<string, Fn> = {
  none: (x) => x,
  "power1.in": pIn(2), "power1.out": pOut(2), "power1.inOut": pInOut(2),
  "power2.in": pIn(3), "power2.out": pOut(3), "power2.inOut": pInOut(3),
  "power3.in": pIn(4), "power3.out": pOut(4), "power3.inOut": pInOut(4),
  "power4.in": pIn(5), "power4.out": pOut(5), "power4.inOut": pInOut(5),
  "expo.out": (x) => (x >= 1 ? 1 : 1 - Math.pow(2, -10 * x)),
  "expo.in": (x) => (x <= 0 ? 0 : Math.pow(2, 10 * x - 10)),
  "sine.inOut": (x) => -(Math.cos(Math.PI * x) - 1) / 2,
  "back.out": back(1.7),
};
export type Ease = string | Fn;
const ef = (e: Ease): Fn => (typeof e === "string" ? E[e] || E.none : e);

// A property animated by segments [at, dur, ease, to]; each segment starts from wherever the previous ones left it (like a GSAP timeline).
export type Seg = [number, number, Ease, number];
export function tw(t: number, v0: number, segs: Seg[]): number {
  let v = v0;
  for (const [at, dur, e, to] of segs) {
    if (t < at) break;
    const k = dur > 0 ? ef(e)(clamp01((t - at) / dur)) : 1;
    v = v + (to - v) * k;
  }
  return v;
}

// Deterministic random (mulberry32)
export function seeded(s: number) {
  return () => {
    s |= 0; s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Camera keys: [at, dur, ease, {s, fx, fy, r}] — zoom s around the focus point (fx, fy) in 1920x1080, rotation r in degrees.
export type Cam = { s: number; fx: number; fy: number; r: number };
export type CamKey = [number, number, string | null, Partial<Cam>];
export const C0: Cam = { s: 1, fx: 960, fy: 540, r: 0 };
export function camAt(keys: CamKey[], t: number): Cam {
  const o: Cam = { ...C0 };
  for (const p of ["s", "fx", "fy", "r"] as const) {
    let v = C0[p];
    for (const k of keys) {
      const val = k[3][p];
      if (val == null) continue;
      if (t < k[0]) break;
      const kk = k[1] ? ef(k[2] || "none")(clamp01((t - k[0]) / k[1])) : 1;
      v = lerp(v, val, kk);
    }
    o[p] = v;
  }
  return o;
}
