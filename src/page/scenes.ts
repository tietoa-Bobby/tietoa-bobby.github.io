import { curve, underline } from '../engine/shapes';
import type { AnchorRect, Frame, Point, RGB, Scene } from '../engine/types';

const OFF_WHITE: RGB = [245, 245, 242];
const COBALT: RGB = [39, 67, 227];
const WHITE: RGB = [255, 255, 255];

/** Roughly where a heading sits, for a frame in which it can't be measured. */
const headingAt = ({ width, height }: Frame, top: number): AnchorRect => ({
  x: width * 0.05,
  y: height * top,
  w: width * 0.6,
  h: height * 0.15,
  radius: 0,
});

/** The share of the line that underlines the name before it runs off. */
const UNDERLINE = 0.34;

/** An underline beneath the name that runs off into a loop. */
export const hero: Scene = {
  id: 'hero',
  background: OFF_WHITE,
  joined: 1,
  shape(u, _i, frame) {
    const { width: w, height: h } = frame;
    const name = frame.rect('name') ?? headingAt(frame, 0.17);
    const y = name.y + name.h * 1.05;
    const end: Point = [name.x + name.w, y];
    if (u < UNDERLINE) return underline([name.x, y], end, u / UNDERLINE, 14 * UNDERLINE);

    // The name starts 17% down, so this is how far the page has moved.
    const moved = name.y - h * 0.17;
    const loop: Point[] = frame.compact
      ? [
          end,
          [w * 0.97, h * 0.6 + moved],
          [w * 0.6, h * 0.74 + moved],
          [w * 0.25, h * 0.82 + moved],
          [w * 0.3, h * 0.93 + moved],
          [w * 0.52, h * 0.86 + moved],
          [w * 0.4, h * 0.76 + moved],
          [w * 0.1, h * 0.9 + moved],
          [-40, h * 1.02 + moved],
        ]
      : [
          end,
          [w * 0.965, y + h * 0.12],
          [w * 0.86, y + h * 0.3],
          [w * 0.66, y + h * 0.36],
          [w * 0.57, y + h * 0.2],
          [w * 0.69, y + h * 0.1],
          [w * 0.79, y + h * 0.26],
          [w * 0.68, y + h * 0.46],
          [w * 0.4, y + h * 0.43],
          [w * 0.18, y + h * 0.5],
          [-60, y + h * 0.44],
        ];
    return curve(loop, (u - UNDERLINE) / (1 - UNDERLINE));
  },
};

/** A loose loop beside the text, or a simple edge line on compact screens. */
export const about: Scene = {
  id: 'about',
  background: OFF_WHITE,
  joined: 1,
  shape(u, _i, { width: w, height: h, compact }) {
    if (compact) return [20 + Math.sin(u * 9) * 5, -20 + (h + 40) * u];
    return curve(
      [
        [w * 0.2, h * -0.05],
        [w * 0.12, h * 0.2],
        [w * 0.3, h * 0.34],
        [w * 0.35, h * 0.55],
        [w * 0.2, h * 0.66],
        [w * 0.1, h * 0.5],
        [w * 0.24, h * 0.36],
        [w * 0.34, h * 0.7],
        [w * 0.2, h * 1.05],
      ],
      u,
    );
  },
};

/** An underline beneath "Get in touch" that runs off the right of the page. */
export const contact: Scene = {
  id: 'contact',
  background: COBALT,
  accent: WHITE,
  joined: 1,
  shape(u, _i, frame) {
    const heading = frame.rect('heading') ?? headingAt(frame, 0.4);
    const y = heading.y + heading.h * 1.06;
    return underline([heading.x, y], [heading.x + heading.w + frame.width, y], u, 5);
  },
};
