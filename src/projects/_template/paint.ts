import type { PaintContext } from '../../engine/types';
import { dots } from './scenes';

/** Draws over the line on every frame. Fade extras in and out with `weight`. */
export function paint({ ctx, frame: { stage }, weight, colours, fonts }: PaintContext) {
  ctx.globalAlpha = weight(dots.id);
  ctx.fillStyle = colours.text;
  ctx.font = `500 28px ${fonts.display}`;
  ctx.textAlign = 'center';
  ctx.fillText('A label', stage.x + stage.w / 2, stage.y - 12);
}
