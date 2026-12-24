import { clamp, smooth } from '../math';
import type { Point } from '../types';

function spline(a: number, b: number, c: number, d: number, f: number) {
  return (
    0.5 *
    (2 * b +
      (c - a) * f +
      (2 * a - 5 * b + 4 * c - d) * f * f +
      (3 * b - a - 3 * c + d) * f * f * f)
  );
}

export function curve(through: readonly Point[], u: number): Point {
  const n = through.length - 1;
  if (n < 1) return through[0] ?? [0, 0];
  const spread = 0.085 * smooth(Math.min(u, 1 - u) / 0.22);
  let x = 0,
    y = 0;
  for (let k = -6; k <= 6; k++) {
    const s = clamp(u + (spread * k) / 6) * n;
    const i = Math.min(n - 1, Math.floor(s));
    const b = through[i]!,
      c = through[i + 1]!;
    const a = through[i - 1] ?? b,
      d = through[i + 2] ?? c;
    x += spline(a[0], b[0], c[0], d[0], s - i) / 13;
    y += spline(a[1], b[1], c[1], d[1], s - i) / 13;
  }
  return [x, y];
}
