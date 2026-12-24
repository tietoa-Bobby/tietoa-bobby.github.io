import { expect, it } from 'vitest';
import { arc, curve, frameAround, polyline, scatter, underline } from './shapes';
import { timeline } from './timeline';
import type { Point } from './types';

it('holds beyond the ends and separates linear progress from eased weights', () => {
  const at = (y: number) => timeline([0, 100, 300], y, false);
  expect(at(-50)).toEqual(at(0));
  expect(at(400)).toEqual(at(300));
  expect(at(100)).toMatchObject({ index: 1, raw: 0, weight: 0 });
  expect(at(140)).toMatchObject({ raw: 0.2, weight: 0 });
  expect(at(200).weight).toBeCloseTo(0.5);
  expect(at(300).weight).toBe(1);
  expect(timeline([0, 100], 50, true)).toMatchObject({ raw: 1, weight: 1 });
});

const box = { x: 10, y: 20, w: 100, h: 80, radius: 12 };
function close(actual: Point, x: number, y: number) {
  expect(actual[0]).toBeCloseTo(x);
  expect(actual[1]).toBeCloseTo(y);
}

it('walks the shapes from start to finish', () => {
  const path = [
    [0, 0],
    [1, 0],
    [1, 1],
  ] as const;
  const walk = polyline([path], 1.25);
  for (const u of [0, 1]) {
    close(underline([0, 0], [5, 6], u, 5), 5 * u, 6 * u + Math.sin(u * 5) * 3);
    close(curve(path, u), u, u);
    close(arc(box, u), 10 + 100 * u, 100);
    close(frameAround(box, u), 22, 11);
    close(walk(box, u), 10 + 100 * u, 20 + 80 * 0.999775 * u);
    for (const mode of ['box', 'ellipse'] as const) {
      const p = scatter(box, 419 * u, [1, 2], mode);
      expect(p).toEqual(scatter(box, 419 * u, [1, 2], mode));
      expect(Math.abs(p[0] - 60)).toBeLessThanOrEqual(50);
      expect(Math.abs(p[1] - 60)).toBeLessThanOrEqual(40);
    }
  }
  close(arc(box, 0.5), 60, 20);
  close(frameAround(box, 0.5, 0), 98, 100);
});
