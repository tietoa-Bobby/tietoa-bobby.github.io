import { clamp } from '../../engine/math';
import { polyline } from '../../engine/shapes';
import type { Box, PaintContext } from '../../engine/types';

// The map, paths and elimination times are all invented.
const walls = [
  [
    [0, 0.1],
    [0.3, 0.1],
    [0.3, 0],
    [0.72, 0],
    [0.72, 0.14],
    [1, 0.14],
    [1, 0.58],
    [0.9, 0.58],
    [0.9, 1],
    [0.52, 1],
    [0.52, 0.88],
    [0.12, 0.88],
    [0.12, 0.62],
    [0, 0.62],
    [0, 0.1],
  ],
  [
    [0.2, 0.27],
    [0.42, 0.27],
    [0.42, 0.48],
    [0.2, 0.48],
    [0.2, 0.27],
  ],
  [
    [0.56, 0.3],
    [0.8, 0.3],
    [0.8, 0.45],
    [0.56, 0.45],
    [0.56, 0.3],
  ],
  [
    [0.3, 0.65],
    [0.62, 0.65],
    [0.62, 0.75],
    [0.3, 0.75],
    [0.3, 0.65],
  ],
] as const;
const aspect = 1.15;
export const wall = polyline(walls, aspect);

export function mapBox(stage: Box): Box {
  const h = Math.min(stage.h, stage.w / aspect);
  const w = h * aspect;
  return { x: stage.x + (stage.w - w) / 2, y: stage.y + (stage.h - h) / 2, w, h };
}

const team = [
  [
    [0.08, 0.2],
    [0.12, 0.36],
    [0.3, 0.55],
    [0.47, 0.58],
  ],
  [
    [0.14, 0.16],
    [0.36, 0.16],
    [0.47, 0.3],
    [0.5, 0.55],
  ],
  [
    [0.06, 0.4],
    [0.1, 0.55],
    [0.24, 0.57],
    [0.4, 0.6],
  ],
  [
    [0.18, 0.2],
    [0.45, 0.12],
    [0.65, 0.2],
    [0.7, 0.25],
  ],
  [
    [0.08, 0.5],
    [0.2, 0.8],
    [0.4, 0.81],
    [0.56, 0.82],
  ],
] as const;
const foe = [
  [
    [0.94, 0.3],
    [0.88, 0.4],
    [0.86, 0.52],
    [0.68, 0.55],
  ],
  [
    [0.84, 0.9],
    [0.75, 0.8],
    [0.7, 0.66],
    [0.66, 0.58],
  ],
  [
    [0.7, 0.92],
    [0.66, 0.84],
    [0.6, 0.82],
    [0.58, 0.82],
  ],
  [
    [0.94, 0.5],
    [0.86, 0.5],
    [0.75, 0.55],
    [0.72, 0.6],
  ],
  [
    [0.9, 0.2],
    [0.8, 0.2],
    [0.72, 0.18],
    [0.72, 0.18],
  ],
] as const;
export const out = [2, 0.62, 2, 0.4, 2, 0.3, 0.72, 0.55, 0.86, 0.47];
export const paths = [...team, ...foe];

export function roundTime(progress: PaintContext['progress']) {
  return clamp((progress('map', 'round') + progress('round', 'dashboard') - 0.12) / 0.95);
}

export function score(t: number) {
  const seconds = Math.floor(t * 78);
  const alive = (times: number[]) => times.filter((time) => t < time).length;
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}   Us ${alive(out.slice(0, 5))}, them ${alive(out.slice(5))}`;
}
