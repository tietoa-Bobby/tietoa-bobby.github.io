import { mix } from '../math';
import type { Point } from '../types';

export function underline(from: Point, to: Point, u: number, waves: number): Point {
  return [mix(from[0], to[0], u), mix(from[1], to[1], u) + Math.sin(u * waves) * 3];
}
