import { curve, scatter } from '../../engine/shapes';
import type { Point, RGB, Scene } from '../../engine/types';

const background: RGB = [228, 234, 230];

/** The loop's path, as shares of the stage. */
const path: readonly Point[] = [
  [0, 0.7],
  [0.45, 0.75],
  [0.7, 0.35],
  [0.45, 0.15],
  [0.35, 0.5],
  [1, 0.6],
];

/** A line. `u` runs from 0 to 1 along it. */
export const loop: Scene = {
  id: 'loop',
  background,
  joined: 1,
  shape(u, _, { stage }) {
    const [x, y] = curve(path, u);
    return [stage.x + stage.w * x, stage.y + stage.h * y];
  },
};

/** Loose dots. `i` is the number of the dot. */
export const dots: Scene = {
  id: 'dots',
  background,
  joined: 0,
  shape: (_, i, { stage }) => scatter(stage, i, [1, 2], 'ellipse'),
};
