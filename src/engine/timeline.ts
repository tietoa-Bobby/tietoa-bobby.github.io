import { clamp, smooth } from './math';

export function timeline(stops: readonly number[], y: number, reduced: boolean) {
  let index = 0;
  while (index < stops.length - 2 && y >= stops[index + 1]!) index++;
  const start = stops[index] ?? 0;
  const end = stops[index + 1] ?? start;
  const fraction = end > start ? clamp((y - start) / (end - start)) : 0;
  const raw = reduced ? Math.round(fraction) : fraction;
  return {
    index,
    raw,
    weight: smooth((raw - 0.22) / 0.56),
    blend: smooth((raw - 0.35) / 0.3),
  };
}
