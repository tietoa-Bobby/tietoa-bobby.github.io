import { rnd } from '../../engine/math';
import { frameAround, scatter } from '../../engine/shapes';
import type { RGB, Scene } from '../../engine/types';
import { mapBox, wall } from './round';

const background: RGB = [18, 21, 27];
export const rows = 14;

export const data: Scene = {
  id: 'data',
  background,
  joined: 0,
  shape(_, i, { stage, points }) {
    const row = i % rows;
    const column = Math.floor(i / rows) / (points / rows);
    return [
      stage.x + stage.w * column * (0.55 + 0.45 * rnd(row, 5)),
      stage.y + (stage.h * (row + 0.75)) / rows,
    ];
  },
};

export const map: Scene = {
  id: 'map',
  background,
  joined: 0,
  shape: (u, _, { stage }) => wall(mapBox(stage), u),
};

export const round: Scene = { ...map, id: 'round' };

export const dashboard: Scene = {
  id: 'dashboard',
  background,
  joined: 1,
  shape(u, _, frame) {
    return frameAround(frame.rect('dashboard') ?? { ...frame.stage, radius: 14 }, u);
  },
};

export const pattern: Scene = {
  id: 'pattern',
  background,
  joined: 0,
  shape: (_, i, { stage }) => scatter(stage, i, [8, 9], 'box'),
};
