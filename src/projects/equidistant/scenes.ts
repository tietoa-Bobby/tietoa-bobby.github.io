import { arc, frameAround, scatter } from '../../engine/shapes';
import type { Box, Point, RGB, Scene } from '../../engine/types';

const PAPER: RGB = [236, 230, 214];

/** The height of the line's two ends. */
export const baseline = (stage: Box) => stage.y + stage.h * 0.86;

/** How far above the baseline a score of 100 sits. */
export const reach = (stage: Box) => stage.h * 0.74;

/** The box the arc fills: the width of the stage, up from the baseline. */
export const arcBox = (stage: Box): Box => {
  const h = reach(stage) * 0.8;
  return { x: stage.x, y: baseline(stage) - h, w: stage.w, h };
};

const arched = (id: string): Scene => ({
  id,
  background: PAPER,
  joined: 1,
  shape: (u, _i, { stage }) => arc(arcBox(stage), u),
});

/** A flat line between the two words. */
export const intro: Scene = {
  id: 'intro',
  background: PAPER,
  joined: 1,
  shape: (u, _i, { stage }): Point => [stage.x + stage.w * u, baseline(stage)],
};

/** The first guesses land around the arc. */
export const firstGuesses = arched('first-guesses');

/** Then rhythm lands above it. */
export const rhythm = arched('rhythm');

/** The line bursts into dots between the words. */
export const cloud: Scene = {
  id: 'cloud',
  background: PAPER,
  joined: 0,
  shape: (_u, i, { stage }) => scatter(stage, i, [1, 2], 'ellipse'),
};

/** The arc again, with a word the visitor picks. */
export const tryWords = arched('try-words');

/** A frame around the recording. */
export const game: Scene = {
  id: 'game',
  background: PAPER,
  joined: 1,
  shape: (u, _i, { stage, rect }) => frameAround(rect('phone') ?? { ...stage, radius: 34 }, u),
};
