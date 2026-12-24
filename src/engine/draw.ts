import type { Stop } from './layout';
import { clamp, mix } from './math';
import { colours, morph } from './morph';
import { timeline } from './timeline';
import type { EngineOptions } from './types';

function trace(
  ctx: CanvasRenderingContext2D,
  points: Float64Array,
  count: number,
  joined: number,
  compact: boolean,
  accent: string,
) {
  ctx.lineCap = ctx.lineJoin = 'round';
  if (joined > 0.02) {
    ctx.globalAlpha = joined * joined;
    ctx.strokeStyle = accent;
    ctx.lineWidth = compact ? 2.5 : 3.5;
    ctx.beginPath();
    ctx.moveTo(points[0]!, points[1]!);
    for (let i = 1; i < count; i++) ctx.lineTo(points[2 * i]!, points[2 * i + 1]!);
    ctx.stroke();
  }
  if (joined < 0.98) {
    ctx.globalAlpha = (1 - joined) * 0.85;
    ctx.fillStyle = accent;
    ctx.beginPath();
    for (let i = 0; i < count; i++) {
      const x = points[2 * i]!,
        y = points[2 * i + 1]!;
      ctx.moveTo(x + 2, y);
      ctx.arc(x, y, compact ? 1.5 : 2.1, 0, Math.PI * 2);
    }
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function renderer(ctx: CanvasRenderingContext2D, options: EngineOptions, stops: Stop[]) {
  const points = new Float64Array(2 * (stops[0]?.section.frame.points ?? 0));
  const style = document.documentElement.style;
  const previous = new Map<string, string>();
  let leading: string | undefined;
  function set(key: string, value: string) {
    const current = style.getPropertyValue(key);
    if (current === value) return;
    if (!previous.has(key)) previous.set(key, current);
    style.setProperty(key, value);
  }

  function draw(positions: number[], y: number, reduced: boolean, intro: number) {
    const { index, raw, weight, blend } = timeline(positions, y, reduced);
    const a = stops[index];
    if (!a) return;
    const b = stops[index + 1] ?? a;
    const leader = raw >= 0.5 ? b : a;
    const palette = colours(a.scene.background, b.scene.background, blend, leader.scene.accent);
    const { width, height, compact, points: total } = a.section.frame;
    const count = index ? total : Math.max(2, Math.round(total * Math.max(intro, weight)));
    const joined = mix(a.scene.joined, b.scene.joined, weight);
    morph(points, count, a, b, weight, joined);
    ctx.clearRect(0, 0, width, height);
    trace(ctx, points, count, joined, compact, palette.accent);

    function paint({ section }: Stop) {
      const { chapter, indices, frame } = section;
      if (!chapter.paint) return;
      ctx.save();
      ctx.beginPath();
      try {
        chapter.paint({
          ctx,
          frame,
          fonts: options.fonts,
          colours: palette,
          weight(id) {
            const i = indices.get(id);
            return i === index ? 1 - weight : i === index + 1 ? weight : 0;
          },
          progress(from, to) {
            const start = indices.get(from),
              end = indices.get(to);
            if (start === undefined || end === undefined || start === end) return 0;
            return clamp((index + raw - start) / (end - start));
          },
          scrolled(id) {
            const i = indices.get(id);
            return i === undefined ? 0 : y - positions[i]!;
          },
        });
      } finally {
        ctx.restore();
      }
    }
    if (a.section === b.section || weight < 1) paint(a);
    if (a.section !== b.section && weight > 0) paint(b);
    set('--bg', palette.background);
    set('--fg', palette.text);
    set('--ac', palette.accent);
    if (leading !== leader.section.chapter.id) {
      leading = leader.section.chapter.id;
      options.onChapter?.(leading);
    }
    return count < total;
  }

  return {
    draw,
    restore() {
      for (const [key, value] of previous) style.setProperty(key, value);
    },
  };
}
