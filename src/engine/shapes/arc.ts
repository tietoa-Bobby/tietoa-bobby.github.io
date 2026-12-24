import type { Box, Point } from '../types';

export function arc({ x, y, w, h }: Box, u: number): Point {
  return [x + w * (0.5 - 0.5 * Math.cos(Math.PI * u)), y + h - Math.sin(Math.PI * u) * h];
}
