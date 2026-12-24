import { mix, rnd, smooth } from './math';
import type { Stop } from './layout';
import type { RGB } from './types';

const css = (rgb: RGB) => 'rgb(' + rgb.map(Math.round).join(',') + ')';

export function colours(a: RGB, b: RGB, blend: number, accent?: RGB) {
  const r = mix(a[0], b[0], blend),
    g = mix(a[1], b[1], blend),
    blue = mix(a[2], b[2], blend);
  const dark = (r * 0.3 + g * 0.59 + blue * 0.11) / 255 < 0.5;
  return {
    background: css([r, g, blue]),
    text: dark ? '#f3f4f7' : '#15161a',
    accent: accent ? css(accent) : dark ? '#8fa3ff' : '#2743e3',
  };
}

export function morph(
  points: Float64Array,
  count: number,
  a: Stop,
  b: Stop,
  weight: number,
  joined: number,
) {
  const stagger = joined < 0.99 && a.scene.joined !== b.scene.joined;
  const last = a.section.frame.points - 1;
  const first = weight === 1 ? b : a;
  for (let i = 0; i < count; i++) {
    const u = i / last;
    const p = first.scene.shape(u, i, first.section.frame);
    if (weight === 0 || weight === 1) {
      points[2 * i] = p[0];
      points[2 * i + 1] = p[1];
    } else {
      const q = b.scene.shape(u, i, b.section.frame);
      const t = stagger ? smooth(weight * 1.5 - rnd(i, 3) * 0.5) : weight;
      points[2 * i] = mix(p[0], q[0], t);
      points[2 * i + 1] = mix(p[1], q[1], t);
    }
  }
}
