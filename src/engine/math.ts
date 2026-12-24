export const clamp = (t: number, low = 0, high = 1) => Math.min(high, Math.max(low, t));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;

export function smooth(value: number) {
  const t = clamp(value);
  return t * t * (3 - 2 * t);
}

export function rnd(i: number, seed: number) {
  const v = Math.sin(i * 127.1 + seed * 311.7) * 43758.5453;
  return v - Math.floor(v);
}
