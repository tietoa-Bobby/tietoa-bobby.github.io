import type { Box, Point } from '../../engine/types';

/** Space between a label and the middle of the line. */
const GAP = 6;

interface TextSize {
  readonly width: number;
  readonly ascent: number;
  readonly descent: number;
}

/**
 * Where to write a guess: centred on its dot, just above or below it, then moved the short
 * distance that takes it clear of the arc. Returns the middle of the text's baseline.
 */
export function placeLabel(line: Box, [x, y]: Point, text: TextSize, side: 'above' | 'below'): Point {
  const top = line.y + line.h;
  const centre = line.x + line.w / 2;
  const half = text.width / 2;
  // On a short stage, sit closer so a label can't reach the dot above it.
  const at = y + (side === 'above' ? -Math.min(18, line.h * 0.085) : 30);

  // The arc is the top half of an ellipse. This is how far across it a point is, 1 being on it.
  const across = Math.abs(x - centre) / (line.w / 2);
  const up = (top - (at - text.ascent / 2)) / line.h;

  if (across ** 2 + up ** 2 >= 1) {
    // Outside the arc: raise it above the highest part of the line that passes under it.
    const nearest = Math.max(0, Math.abs(x - centre) - half) / (line.w / 2);
    const under = top - line.h * Math.sqrt(Math.max(0, 1 - nearest ** 2));
    return [x, Math.min(at, under - GAP - text.descent)];
  }

  // Inside: slide it towards the middle until its top corner has room.
  const height = Math.min(1, (top - (at - text.ascent)) / (line.h - GAP));
  const room = Math.max(0, (line.w / 2 - GAP) * Math.sqrt(1 - height ** 2) - half);
  return [Math.min(centre + room, Math.max(centre - room, x)), at];
}
