import { clamp, smooth } from '../../engine/math';
import type { PaintContext } from '../../engine/types';
import { choice } from './choice';
import { placeLabel } from './labels';
import * as scenes from './scenes';
import { cloud, ENDS, guesses, type Word } from './words';

const { intro, firstGuesses, rhythm, tryWords } = scenes;

function dot(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, colour: string) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
}

const dotColour = (score: number) => (score >= 85 ? '#177a56' : score >= 70 ? '#5f8420' : '#b0711a');

/** Clock and Heart, with a dot at each end of the line. */
function paintEnds({ ctx, frame: { stage }, weight, colours, fonts }: PaintContext) {
  const shown = [intro, firstGuesses, rhythm, tryWords].reduce((sum, { id }) => sum + weight(id), 0);
  if (shown <= 0.02) return;
  const size = Math.min(64, Math.max(28, stage.w * 0.09));
  const y = scenes.baseline(stage);
  const right = stage.x + stage.w;
  ctx.globalAlpha = Math.min(1, shown);
  dot(ctx, stage.x, y, 6, colours.text);
  dot(ctx, right, y, 6, colours.text);
  ctx.font = `500 ${size}px ${fonts.display}`;
  ctx.textAlign = 'left';
  ctx.fillText(ENDS.left, stage.x - 6, y + size * 1.15);
  ctx.textAlign = 'right';
  ctx.fillText(ENDS.right, right + 6, y + size * 1.15);
}

/** One guess, dropping from above as `landed` goes from 0 to 1. */
function paintGuess(p: PaintContext, word: Word, landed: number, side: 'above' | 'below' = 'above') {
  if (landed <= 0) return;
  const { ctx, frame, colours, fonts } = p;
  const { stage, compact } = frame;
  const { score, lean } = guesses[word];
  const x = stage.x + stage.w * lean;
  const y = scenes.baseline(stage) - (scenes.reach(stage) * score) / 100;
  const drop = (1 - smooth(landed)) * stage.h * 0.25;
  const text = `${word} ${score}`;

  ctx.globalAlpha = clamp(landed * 2);
  dot(ctx, x, y - drop, compact ? 8 : 11, dotColour(score));

  ctx.font = `500 ${compact ? 18 : 23}px ${fonts.display}`;
  ctx.textAlign = 'center';
  ctx.fillStyle = colours.text;
  const box = ctx.measureText(text);
  const size = {
    width: box.width,
    ascent: box.actualBoundingBoxAscent,
    descent: box.actualBoundingBoxDescent,
  };
  const [labelX, labelY] = placeLabel(scenes.arcBox(stage), [x, y], size, side);
  ctx.fillText(text, labelX, labelY - drop);
}

/** The first guesses land one by one, then rhythm, and all four leave as the cloud forms. */
function paintGuesses(p: PaintContext) {
  const arriving = p.progress(intro.id, firstGuesses.id);
  const rhythmArriving = p.progress(firstGuesses.id, rhythm.id);
  const staying = 1 - smooth((p.progress(rhythm.id, scenes.cloud.id) - 0.2) / 0.25);
  const landed = (progress: number, start: number) => Math.min(clamp((progress - start) / 0.13), staying);

  paintGuess(p, 'love', landed(arriving, 0.58));
  paintGuess(p, 'hart', landed(arriving, 0.7), 'below');
  paintGuess(p, 'beat', landed(arriving, 0.84));
  paintGuess(p, 'rhythm', landed(rhythmArriving, 0.55));
}

function paintCloud({ ctx, frame: { stage, compact }, weight, colours, fonts }: PaintContext) {
  const shown = weight(scenes.cloud.id);
  if (shown <= 0.05) return;
  ctx.textAlign = 'center';
  for (const { text, x: across, y: down, near } of cloud) {
    const size = (compact || stage.w < 420 ? 17 : 23) * (near ? 1.35 : 0.85);
    const x = stage.x + stage.w * across;
    const y = stage.y + stage.h * down;
    ctx.font = `500 ${size}px ${fonts.display}`;
    const { width } = ctx.measureText(text);

    // Clears the dots behind the word, so the text keeps its contrast.
    ctx.globalAlpha = shown;
    ctx.fillStyle = colours.background;
    ctx.fillRect(x - width / 2 - 7, y - size * 0.85, width + 14, size * 1.2);

    // On paper, both settle above 4.5:1.
    ctx.globalAlpha = shown * (near ? 1 : 0.62);
    ctx.fillStyle = near ? '#14704f' : colours.text;
    ctx.fillText(text, x, y);
  }
}

export function paint(p: PaintContext) {
  paintEnds(p);
  paintGuesses(p);
  paintCloud(p);
  paintGuess(p, choice.word, (p.weight(tryWords.id) - 0.4) / 0.6);
}
