// @vitest-environment jsdom
import { act, StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { AnchorRect, Frame, PaintContext } from '../../engine/types';
import { equidistant } from '.';
import { choice } from './choice';
import * as scenes from './scenes';
import { TryWords } from './TryWords';
import { guesses } from './words';

const phone: AnchorRect = { x: 40, y: 100, w: 304, h: 600, radius: 34 };
const frameOf = (width: number, height: number): Frame => {
  const compact = width < 820;
  return {
    width,
    height,
    compact,
    points: 420,
    stage: compact
      ? { x: 28, y: 84, w: width - 56, h: height * 0.43 }
      : { x: width * 0.43, y: height * 0.16, w: width * 0.51, h: height * 0.7 },
    rect: (anchor) => (anchor === 'phone' ? phone : null),
  };
};
const desktop = frameOf(1280, 800);
const mobile = frameOf(390, 844);
const order = equidistant.steps.map(({ scene }) => scene.id);

interface Text {
  text: string;
  x: number;
  y: number;
  alpha: number;
}
interface Dot {
  x: number;
  y: number;
  radius: number;
}

/** Paints with the page `position` scenes into the project, and returns what was drawn. */
function paintAt(position: number, frame = desktop) {
  const texts: Text[] = [];
  const dots: Dot[] = [];
  const ctx = {
    globalAlpha: 1,
    font: '',
    beginPath() {},
    fill() {},
    fillRect() {},
    arc: (x: number, y: number, radius: number) => dots.push({ x, y, radius }),
    measureText(text: string) {
      const size = Number(/([\d.]+)px/.exec(this.font)![1]);
      return {
        width: text.length * size * 0.5,
        actualBoundingBoxAscent: size * 0.72,
        actualBoundingBoxDescent: size * 0.24,
      };
    },
    fillText(text: string, x: number, y: number) {
      texts.push({ text, x, y, alpha: this.globalAlpha });
    },
  };
  const clamp = (t: number) => Math.min(1, Math.max(0, t));
  equidistant.paint!({
    ctx: ctx as unknown as CanvasRenderingContext2D,
    frame,
    weight: (id) => clamp(1 - Math.abs(position - order.indexOf(id))),
    progress: (from, to) =>
      clamp((position - order.indexOf(from)) / (order.indexOf(to) - order.indexOf(from))),
    scrolled: () => 0,
    colours: { background: '#ece6d6', text: '#15161a', accent: '#2743e3' },
    fonts: { display: 'serif', body: 'sans-serif' },
  } satisfies PaintContext);
  return { texts, dots };
}
const guessesAt = (position: number) =>
  paintAt(position)
    .texts.map(({ text }) => text)
    .filter((text) => /\d/.test(text));

afterEach(() => {
  choice.word = 'pulse';
});

describe('shapes', () => {
  it.each([
    ['desktop', desktop],
    ['mobile', mobile],
  ])('start and end where they should on %s', (_, frame) => {
    const { x, y, w, h } = frame.stage;
    const ends = y + h * 0.86;
    for (const scene of [scenes.intro, scenes.firstGuesses, scenes.rhythm, scenes.tryWords]) {
      const [first, last] = [scene.shape(0, 0, frame), scene.shape(1, 419, frame)];
      expect(first[0]).toBeCloseTo(x);
      expect(first[1]).toBeCloseTo(ends);
      expect(last[0]).toBeCloseTo(x + w);
      expect(last[1]).toBeCloseTo(ends);
    }
    expect(scenes.firstGuesses.shape(0.5, 210, frame)[1]).toBeCloseTo(ends - h * 0.74 * 0.8);
  });

  it('closes the frame 9px outside the phone, and copes without one', () => {
    const [first, last] = [scenes.game.shape(0, 0, desktop), scenes.game.shape(1, 419, desktop)];
    expect(first[1]).toBe(phone.y - 9);
    expect(last[0]).toBeCloseTo(first[0]);
    expect(last[1]).toBeCloseTo(first[1]);
    expect(scenes.game.shape(0.3, 126, { ...desktop, rect: () => null }).every(Number.isFinite)).toBe(true);
  });
});

describe('timings', () => {
  it('lands each guess in turn, then clears them for the cloud', () => {
    expect(guessesAt(0.57)).toEqual([]);
    expect(guessesAt(0.6)).toEqual(['love 41']);
    expect(guessesAt(0.72)).toEqual(['love 41', 'hart 39']);
    expect(guessesAt(1)).toEqual(['love 41', 'hart 39', 'beat 78']);
    expect(guessesAt(1.54)).toEqual(['love 41', 'hart 39', 'beat 78']);
    expect(guessesAt(2)).toEqual(['love 41', 'hart 39', 'beat 78', 'rhythm 97']);
    expect(guessesAt(2.46)).toEqual([]);
    expect(guessesAt(4)).toEqual(['pulse 100']);
  });

  it('paints nothing before or after the project', () => {
    expect(paintAt(-1).texts).toEqual([]);
    expect(paintAt(6).texts).toEqual([]);
  });

  it('gives the same picture scrolling up as down', () => {
    const positions = Array.from({ length: 51 }, (_, i) => i / 10);
    const down = positions.map((position) => paintAt(position));
    const up = [...positions].reverse().map((position) => paintAt(position));
    expect(up.reverse()).toEqual(down);
  });
});

describe('guess labels', () => {
  const sizes = [desktop, mobile, frameOf(360, 640), frameOf(820, 1180), frameOf(1920, 1080)];

  function expectClear({ texts, dots }: ReturnType<typeof paintAt>, frame: Frame) {
    const size = frame.compact ? 18 : 23;
    const boxes = texts
      .filter(({ text }) => /\d/.test(text))
      .map(({ text, x, y }) => ({
        text,
        left: x - text.length * size * 0.25,
        right: x + text.length * size * 0.25,
        top: y - size * 0.72,
        bottom: y + size * 0.24,
      }));
    expect(boxes.length).toBeGreaterThan(0);
    for (const box of boxes) {
      const distance = (x: number, y: number) =>
        Math.hypot(Math.max(box.left - x, 0, x - box.right), Math.max(box.top - y, 0, y - box.bottom));
      for (let i = 0; i <= 1000; i++) {
        expect(distance(...scenes.tryWords.shape(i / 1000, 0, frame)), box.text).toBeGreaterThan(3);
      }
      for (const dot of dots) expect(distance(dot.x, dot.y), box.text).toBeGreaterThanOrEqual(dot.radius);
      for (const other of boxes) {
        if (other === box) continue;
        const apart =
          box.right < other.left || other.right < box.left || box.bottom < other.top || other.bottom < box.top;
        expect(apart, `${box.text} and ${other.text}`).toBe(true);
      }
    }
  }

  it.each(sizes)('stay clear of the line, dots and each other at $width x $height', (frame) => {
    expectClear(paintAt(1, frame), frame);
    expectClear(paintAt(2, frame), frame);
    for (const word of Object.keys(guesses) as (keyof typeof guesses)[]) {
      choice.word = word;
      expectClear(paintAt(4, frame), frame);
    }
  });

  it('leaves the dots where the scores put them', () => {
    const { x, y, w, h } = mobile.stage;
    const love = paintAt(1, mobile).dots.find((dot) => dot.radius === 8)!;
    expect(love.x).toBeCloseTo(x + w * 0.85);
    expect(love.y).toBeCloseTo(y + h * 0.86 - h * 0.74 * 0.41);
  });
});

describe('choosing a word', () => {
  it('updates the button, the announcement and the canvas, and starts again when mounted again', () => {
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    const redraw = vi.fn();
    const host = document.createElement('div');
    const mount = () => {
      const root = createRoot(host);
      act(() =>
        root.render(
          <StrictMode>
            <TryWords redraw={redraw} />
          </StrictMode>,
        ),
      );
      return root;
    };
    const pressed = () => [...host.querySelectorAll('[aria-pressed=true]')].map((el) => el.textContent);
    const said = () => host.querySelector('[aria-live=polite]')!.textContent;

    const root = mount();
    expect(pressed()).toEqual(['pulse']);
    expect(said()).toBe('Pulse scores 100 out of 100.');

    redraw.mockClear();
    act(() => [...host.querySelectorAll('button')].find((el) => el.textContent === 'love')!.click());
    expect(pressed()).toEqual(['love']);
    expect(said()).toBe('Love scores 41 out of 100.');
    expect(redraw).toHaveBeenCalledOnce();
    expect(guessesAt(4)).toEqual(['love 41']);

    act(() => root.unmount());
    const again = mount();
    expect(pressed()).toEqual(['pulse']);
    expect(guessesAt(4)).toEqual(['pulse 100']);
    act(() => again.unmount());
    vi.unstubAllGlobals();
  });
});
