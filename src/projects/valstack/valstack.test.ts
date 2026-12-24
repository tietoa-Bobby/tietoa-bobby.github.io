import { expect, it } from 'vitest';
import { clamp } from '../../engine/math';
import type { Frame, Point, Scene } from '../../engine/types';
import { dataRow, paint } from './paint';
import { roundTime, score } from './round';
import { dashboard, data, map, pattern, round } from './scenes';

it('plays and rewinds the clock and survivor counts wherever the project sits', () => {
  const samples = [0, 0.12, 0.5, 1, 1.07, 2];
  const expected = [
    '0:00   Us 5, them 5',
    '0:00   Us 5, them 5',
    '0:31   Us 4, them 4',
    '1:12   Us 3, them 0',
    '1:18   Us 3, them 0',
    '1:18   Us 3, them 0',
  ];
  for (const before of [0, 8]) {
    const ids = [...Array(before), 'data', 'map', 'round', 'dashboard', 'pattern', 'next'];
    const read = (offset: number) => {
      const position = before + 1 + offset;
      return score(
        roundTime((from, to) =>
          clamp((position - ids.indexOf(from)) / (ids.indexOf(to) - ids.indexOf(from))),
        ),
      );
    };
    expect(samples.map(read)).toEqual(expected);
    expect([...samples].reverse().map(read)).toEqual([...expected].reverse());
  }
});

it('streams valid rows in both directions through the settling point', () => {
  for (const distance of [-1241, -40, -1, 0, 39, 400]) {
    const row = dataRow(0, distance);
    expect(row).toEqual(dataRow(1, distance - 40));
    expect(row.alpha).toBeGreaterThanOrEqual(0.48);
    expect(JSON.parse(row.text)).toEqual({
      t: expect.any(Number),
      killer: expect.stringMatching(/^Player[1-5]$/),
      x: expect.any(Number),
      y: expect.any(Number),
    });
  }
});

const stage = { x: 0, y: 0, w: 115, h: 100 };
const frame: Frame = {
  width: 171,
  height: 600,
  compact: true,
  stage,
  points: 420,
  rect: () => ({ ...stage, radius: 14 }),
};

it.each<[Scene, Point, Point]>([
  [data, [0, 5.357143], [87.721595, 98.214286]],
  [map, [0, 10], [34.5, 65.07014]],
  [round, [0, 10], [34.5, 65.07014]],
  [dashboard, [14, -9], [14, -9]],
  [pattern, [13.686052, 23.351034], [86.518829, 9.223643]],
])('places both ends of $id', (scene, start, end) => {
  [start, end].forEach(([x, y], u) => {
    const point = scene.shape(u, u * (frame.points - 1), frame);
    expect(point[0]).toBeCloseTo(x, 5);
    expect(point[1]).toBeCloseTo(y, 5);
  });
});

it('shows every row, then every player at full strength until the round is over', () => {
  const painted = (weights: Record<string, number>) => {
    const texts: { text: string; alpha: number }[] = [];
    const players: number[] = [];
    const ctx = {
      globalAlpha: 1,
      beginPath() {},
      moveTo() {},
      lineTo() {},
      stroke() {},
      fill() {},
      arc: () => players.push(ctx.globalAlpha),
      fillText: (text: string) => texts.push({ text, alpha: ctx.globalAlpha }),
    };
    paint({
      ctx: ctx as unknown as CanvasRenderingContext2D,
      frame,
      weight: (id) => weights[id] ?? 0,
      progress: () => 0,
      scrolled: () => 0,
      colours: { background: '#000', text: '#fff', accent: '#00f' },
      fonts: { display: '', body: '' },
    });
    return { texts, players };
  };

  const rows = painted({ data: 1 });
  expect(rows.texts).toHaveLength(14);
  expect(rows.texts.every(({ alpha }) => alpha >= 0.48)).toBe(true);
  expect(rows.players).toEqual([]);

  for (const round of [0, 0.5, 1]) {
    const { texts, players } = painted({ map: 1 - round, round });
    expect(players).toEqual(Array(10).fill(1));
    expect(texts).toEqual([{ text: '0:00   Us 5, them 5', alpha: 1 }]);
  }
  expect(painted({ dashboard: 1 })).toEqual({ texts: [], players: [] });
});
