import { rnd } from '../math';
import type { Box, Point } from '../types';

export function scatter(
  { x, y, w, h }: Box,
  i: number,
  seeds: readonly [number, number],
  within: 'box' | 'ellipse',
): Point {
  const a = rnd(i, seeds[0]);
  const b = rnd(i, seeds[1]);
  if (within === 'box') return [x + w * a, y + h * b];
  const angle = a * (Math.PI * 2);
  const r = 0.5 * Math.sqrt(b);
  return [x + w * (0.5 + r * Math.cos(angle)), y + h * (0.5 + r * Math.sin(angle))];
}
