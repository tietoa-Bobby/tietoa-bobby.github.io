import { mix } from '../math';
import type { Box, Point } from '../types';

export function polyline(paths: ReadonlyArray<readonly Point[]>, aspect: number) {
  const segments: { a: Point; b: Point; start: number; length: number }[] = [];
  let total = 0;
  for (const path of paths) {
    for (let i = 1; i < path.length; i++) {
      const a = path[i - 1]!,
        b = path[i]!;
      const length = Math.hypot((b[0] - a[0]) * aspect, b[1] - a[1]);
      if (length) segments.push({ a, b, start: total, length });
      total += length;
    }
  }
  return ({ x, y, w, h }: Box, u: number): Point => {
    const distance = u * total * 0.9999;
    for (const { a, b, start, length } of segments) {
      if (distance >= start + length) continue;
      const f = (distance - start) / length;
      return [x + mix(a[0], b[0], f) * w, y + mix(a[1], b[1], f) * h];
    }
    return [x, y];
  };
}
