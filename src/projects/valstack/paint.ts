import { rnd } from '../../engine/math';
import { curve } from '../../engine/shapes';
import type { PaintContext } from '../../engine/types';
import { mapBox, out, paths, roundTime, score } from './round';
import { rows } from './scenes';

export function dataRow(row: number, scrolled: number) {
  const q = row + Math.floor(scrolled / 40);
  const time = (rnd(q, 1) * 95).toFixed(1);
  const player = 1 + Math.floor(rnd(q, 2) * 5);
  const x = Math.floor(rnd(q, 3) * 9000);
  const y = Math.floor(rnd(q, 4) * 9000);
  return {
    text: `{ "t": ${time}, "killer": "Player${player}", "x": ${x}, "y": ${y} }`,
    alpha: Math.max(0.48, 0.35 + 0.5 * rnd(q, 6)),
  };
}

export function paint({ ctx, frame, weight, progress, scrolled, colours, fonts }: PaintContext) {
  const { stage, compact } = frame;
  ctx.textAlign = 'left';
  const data = weight('data');
  if (data > 0.03) {
    ctx.fillStyle = colours.text;
    ctx.font = `400 ${compact ? 11 : 15}px ui-monospace,Menlo,monospace`;
    const offset = scrolled('data');
    for (let r = 0; r < rows; r++) {
      const { text, alpha } = dataRow(r, offset);
      ctx.globalAlpha = data * alpha;
      ctx.fillText(text, stage.x, stage.y + (stage.h * (r + 0.45)) / rows);
    }
  }

  const opacity = weight('map') + weight('round');
  if (opacity <= 0.05) return;
  const t = roundTime(progress);
  const map = mapBox(stage);
  const radius = compact ? 6 : 10;
  paths.forEach((path, i) => {
    const end = out[i]!;
    const [u, v] = curve(path, Math.min(t, end));
    const x = map.x + u * map.w;
    const y = map.y + v * map.h;
    const colour = i < 5 ? '#ffffff' : '#ff8a70';
    ctx.beginPath();
    if (t < end) {
      ctx.globalAlpha = opacity;
      ctx.fillStyle = colour;
      ctx.arc(x, y, radius, 0, 2 * Math.PI);
      ctx.fill();
    } else {
      const d = radius * 0.7;
      ctx.globalAlpha = opacity * 0.4;
      ctx.strokeStyle = colour;
      ctx.lineWidth = 2.5;
      ctx.moveTo(x - d, y - d);
      ctx.lineTo(x + d, y + d);
      ctx.moveTo(x + d, y - d);
      ctx.lineTo(x - d, y + d);
      ctx.stroke();
    }
  });
  const size = compact ? 15 : 19;
  ctx.globalAlpha = opacity;
  ctx.fillStyle = colours.text;
  ctx.font = `600 ${size}px ${fonts.body}`;
  ctx.fillText(score(t), map.x, map.y + map.h + size * 1.7);
}
