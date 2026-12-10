// At 30 fps and 112.5 BPM each beat is exactly sixteen video frames.
export const FPS = 30;
export const BEAT = 16 / FPS;
export const BEATS = 48;
export const DURATION = BEAT * BEATS;
export const clamp = (n, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, n));
export const mix = (a, b, n) => a + (b - a) * n;
export function smooth(start, end, value) {
  const t = clamp((value - start) / (end - start));
  return t * t * (3 - 2 * t);
}
export const out = (t) => 1 - (1 - clamp(t)) ** 3;
export const interval = (t, a, b) => clamp((t - a) / (b - a));
export const SCENES = [
  { start: 0, name: 'Air in motion' },
  { start: 8, name: 'The wave' },
  { start: 16, name: 'Drift' },
  { start: 24, name: 'Deep Blue' },
  { start: 32, name: 'Three perspectives' },
  { start: 40, name: 'The collection' },
];
