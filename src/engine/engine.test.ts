// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createEngine } from './index';
import type { Chapter, Engine, PaintContext, Scene } from './types';

let engine: Engine;
let now: number;
const frames = new Map<number, FrameRequestCallback>();
const motion = Object.assign(new EventTarget(), { matches: false });
const coords: number[][] = [];
const ctx = {
  lineWidth: 0,
  globalAlpha: 1,
  setTransform: vi.fn(),
  clearRect() {
    coords.length = 0;
  },
  save: vi.fn(),
  restore: vi.fn(),
  beginPath() {},
  stroke: vi.fn(),
  fill: vi.fn(),
  arc(x: number, y: number) {
    coords.push([x, y]);
  },
  moveTo(...p: number[]) {
    coords.push(p);
  },
  lineTo(...p: number[]) {
    coords.push(p);
  },
};
const paints = vi.fn((_p: PaintContext) => {});
const lead = vi.fn();
const scene = (id: string, x: number): Scene => ({
  id,
  background: x ? [10, 20, 30] : [255, 255, 255],
  joined: x ? 0 : 1,
  shape(u, _, frame) {
    return [frame.rect('mark')?.x ?? x, u];
  },
});
const chapters: Chapter[] = ['a', 'b'].map((id, i) => ({
  id,
  scenes: [scene('one', i * 2), scene('two', i * 2 + 1)],
  paint: paints,
}));
let canvas: HTMLCanvasElement;
function start(list = chapters) {
  canvas = document.createElement('canvas');
  vi.spyOn(canvas, 'getContext').mockReturnValue(ctx as unknown as CanvasRenderingContext2D);
  engine = createEngine({
    canvas,
    chapters: list,
    fonts: { display: '', body: '' },
    onChapter: lead,
  });
}
function tick(ms = 1000 / 60) {
  expect(frames.size).toBe(1);
  const callback = [...frames.values()][0]!;
  frames.clear();
  callback((now += ms));
}
function scroll(y: number) {
  window.scrollY = y;
  window.dispatchEvent(new Event('scroll'));
}
function settle() {
  for (let i = 0; frames.size && i < 150; i++) tick();
  expect(frames.size).toBe(0);
}
function hidden(value: boolean) {
  Object.defineProperty(document, 'hidden', { configurable: true, value });
  document.dispatchEvent(new Event('visibilitychange'));
}
beforeEach(() => {
  vi.clearAllMocks();
  hidden(false);
  motion.matches = false;
  now = performance.now();
  let next = 0;
  vi.stubGlobal('matchMedia', () => motion);
  vi.stubGlobal('requestAnimationFrame', (fn: FrameRequestCallback) => {
    frames.set(++next, fn);
    return next;
  });
  vi.stubGlobal('cancelAnimationFrame', (id: number) => frames.delete(id));
  vi.stubGlobal('scrollTo', ({ top }: ScrollToOptions) => scroll(top!));
  vi.stubGlobal('innerWidth', 1000);
  vi.stubGlobal('innerHeight', 800);
  window.scrollY = 0;
  Object.defineProperty(document.documentElement, 'scrollHeight', {
    configurable: true,
    get: () => innerHeight * 4,
  });
  document.body.innerHTML = chapters
    .map(
      (c) => `
    <section data-chapter="${c.id}">
      <div data-scene="one" data-caption><button></button></div>
      <div data-scene="two"></div><span data-anchor="mark"></span>
    </section>`,
    )
    .join('');
  document.querySelectorAll('[data-scene]').forEach((el, i) => {
    el.getBoundingClientRect = vi.fn(
      () => new DOMRect(0, (i + 0.5) * innerHeight - scrollY, 10, 0),
    );
  });
  document.querySelectorAll('span').forEach((el, i) => {
    el.getBoundingClientRect = vi.fn(() => new DOMRect(10 + i, 0, 10, 10));
  });
});
afterEach(() => {
  engine.destroy();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it('reads each local anchor once and paints only present chapters', () => {
  scroll(1200);
  start();
  tick(2000);
  expect(paints).toHaveBeenCalledTimes(2);
  for (const [p] of paints.mock.calls) {
    expect(p.frame.rect('mark')?.x).toBe(p === paints.mock.calls[0]![0] ? 10 : 11);
    expect(p.weight('unknown') + p.progress('one', 'unknown') + p.scrolled('missing')).toBe(0);
  }
  for (const el of document.querySelectorAll('span'))
    expect(el.getBoundingClientRect).toHaveBeenCalledOnce();
  expect(ctx.save.mock.calls.length).toBe(ctx.restore.mock.calls.length);
  engine.redraw();
  tick();
  expect(document.querySelector('span')!.getBoundingClientRect).toHaveBeenCalledTimes(2);
  expect(lead).toHaveBeenCalledOnce();
});

it('reverses staggered points and colours exactly after easing', () => {
  start();
  tick(2000);
  const sample = () => {
    scroll(380);
    settle();
    return [[...coords], document.documentElement.style.cssText];
  };
  const down = sample();
  scroll(2400);
  settle();
  expect(lead).toHaveBeenLastCalledWith('b');
  expect(sample()).toEqual(down);
  expect(
    document.querySelector('[data-scene="two"]')!.getBoundingClientRect,
  ).toHaveBeenCalledOnce();
});

it('stops while hidden and catches up after several scenes', () => {
  start();
  tick();
  hidden(true);
  scroll(2400);
  engine.redraw();
  expect(frames.size).toBe(0);
  hidden(false);
  tick(2000);
  expect(lead).toHaveBeenLastCalledWith('b');
  expect(frames.size).toBe(0);
});

it('switches to reduced motion immediately and skips straight to distant scenes', () => {
  start();
  tick();
  scroll(410);
  motion.matches = true;
  motion.dispatchEvent(new Event('change'));
  tick();
  expect(paints.mock.lastCall![0].progress('one', 'two')).toBe(1);
  expect(coords.length).toBe(2 * 420);
  expect(frames.size).toBe(0);
  scroll(2400);
  tick();
  expect(paints.mock.lastCall![0].weight('two')).toBe(1);
  expect(lead).toHaveBeenLastCalledWith('b');
});

it('keeps fractional progress through rotation and address bar changes', () => {
  scroll(2000);
  start();
  tick(2000);
  for (const height of [500, 550]) {
    window.innerWidth = 390;
    window.innerHeight = height;
    window.dispatchEvent(new Event('resize'));
    tick();
    expect(paints.mock.lastCall![0].progress('one', 'two')).toBeCloseTo(0.5);
  }
  const button = document.querySelector('button')!;
  expect(button.parentElement!.style.opacity).toBe('0');
  button.matches = () => false;
  button.focus();
  tick();
  expect(button.parentElement!.style.opacity).toBe('0');
  button.matches = () => true;
  engine.redraw();
  tick();
  expect(button.parentElement!.style.opacity).toBe('1');
});

it('draws at the screen\'s density, in the width the page is laid out in', () => {
  vi.stubGlobal('devicePixelRatio', 1.5);
  vi.spyOn(document.documentElement, 'clientWidth', 'get').mockReturnValue(984);
  start();
  settle();
  expect(paints.mock.lastCall![0].frame.width).toBe(984);
  expect([canvas.width, canvas.height]).toEqual([1476, 1200]);
  expect(ctx.setTransform).toHaveBeenLastCalledWith(1.5, 0, 0, 1.5, 0, 0);
  vi.stubGlobal('devicePixelRatio', 3);
  engine.redraw();
  settle();
  expect(canvas.width).toBe(1968);
});

it('puts the stage beside the captions on wide screens', () => {
  start();
  tick();
  const { x, y, w, h } = paints.mock.lastCall![0].frame.stage;
  expect([x, y, w, h].map(Math.round)).toEqual([430, 128, 510, 560]);
});

it('remeasures once fonts load, and reads corners again after a resize', async () => {
  let loaded!: () => void;
  const ready = new Promise<void>((resolve) => (loaded = resolve));
  Object.defineProperty(document, 'fonts', { configurable: true, value: { ready } });
  start();
  settle();
  loaded();
  await ready;
  expect(frames.size).toBe(1);
  Reflect.deleteProperty(document, 'fonts');
  settle();

  const mark = document.querySelector('span')!;
  const radius = () => paints.mock.calls.at(-1)![0].frame.rect('mark')?.radius;
  expect(radius()).toBe(0);
  mark.style.borderRadius = '12px';
  window.dispatchEvent(new Event('resize'));
  settle();
  expect(radius()).toBe(12);
});

it('draws the line in at the start, then as a line or dots', () => {
  const seen: [string, number, number][] = [];
  ctx.stroke.mockImplementation(() => void seen.push(['line', ctx.lineWidth, ctx.globalAlpha]));
  ctx.fill.mockImplementation(() => void seen.push(['dots', ctx.lineWidth, ctx.globalAlpha]));
  start();
  tick(400);
  expect(coords.length).toBeLessThan(420);
  settle();
  expect(coords.length).toBe(420);
  expect(seen.at(-1)).toEqual(['line', 3.5, 1]);
  scroll(2400);
  settle();
  expect(seen.at(-1)).toEqual(['dots', 3.5, 0.85]);
  ctx.stroke.mockReset();
  ctx.fill.mockReset();
});

it('staggers points and blends the background between scenes', () => {
  document.querySelectorAll('span').forEach((el) => el.remove());
  start();
  scroll(0.5 * 800);
  settle();
  const xs = coords.slice(0, 420).map(([x]) => x!.toFixed(3));
  expect(new Set(xs).size).toBeGreaterThan(20);
  const colourAt = (raw: number) => {
    scroll(raw * 800);
    settle();
    return document.documentElement.style.getPropertyValue('--bg');
  };
  const [paper, dark] = [colourAt(0), colourAt(1)];
  expect(colourAt(0.34)).toBe(paper);
  expect(colourAt(0.66)).toBe(dark);
  expect([paper, dark]).not.toContain(colourAt(0.5));
});

it('fades a stacked caption only once it has settled, whatever its height', () => {
  window.innerWidth = 390;
  const caption = document.querySelectorAll<HTMLElement>('[data-caption]')[1]!;
  for (const height of [200, 500]) {
    caption.getBoundingClientRect = () => new DOMRect(0, 2000 - scrollY, 10, height);
    const settled = 2000 + height / 2 - 0.76 * 800;
    start();
    scroll(settled);
    settle();
    expect(paints.mock.lastCall![0].weight('one')).toBe(1);
    expect(caption.style.opacity).toBe('1');
    scroll(settled + 0.5 * 800);
    settle();
    expect(caption.style.opacity).toBe('0');
    engine.destroy();
  }
});

it('settles the last scene no later than the end of the page', () => {
  Object.defineProperty(document.documentElement, 'scrollHeight', { configurable: true, value: 2900 });
  start();
  scroll(2100);
  settle();
  expect(paints.mock.lastCall![0].weight('two')).toBe(1);
});

it('keeps the picture still when content above changes height', () => {
  start();
  scroll(2000);
  settle();
  const before = paints.mock.lastCall![0].progress('one', 'two');
  document.querySelectorAll('[data-scene]').forEach((el, i) => {
    el.getBoundingClientRect = () => new DOMRect(0, (i + 0.5) * 800 + (i ? 600 : 0) - scrollY, 10, 0);
  });
  Object.defineProperty(document.documentElement, 'scrollHeight', { configurable: true, value: 3800 });
  window.dispatchEvent(new Event('load'));
  scroll(2600);
  tick();
  expect(paints.mock.lastCall![0].progress('one', 'two')).toBeCloseTo(before);
});

it('settles a stacked caption when the keyboard moves into it, and only then', () => {
  window.innerWidth = 390;
  start();
  settle();
  const [first, second] = document.querySelectorAll('button');
  const scrollTo = vi.fn();
  vi.stubGlobal('scrollTo', scrollTo);
  second!.matches = () => false;
  second!.focus();
  expect(scrollTo).not.toHaveBeenCalled();
  first!.focus();
  second!.matches = () => true;
  second!.focus();
  expect(scrollTo).toHaveBeenCalledOnce();
  expect(scrollTo.mock.lastCall![0].top).toBeCloseTo(2.5 * 800 - 0.76 * 800);
  second!.blur();
  second!.focus();
  expect(scrollTo).toHaveBeenCalledOnce();
  window.innerWidth = 1000;
  window.dispatchEvent(new Event('resize'));
  settle();
  first!.matches = () => true;
  first!.focus();
  expect(scrollTo).toHaveBeenCalledOnce();
});

it('never moves the page when only the address bar changes the height', () => {
  scroll(2000);
  start();
  tick(2000);
  const tall = document.documentElement.scrollHeight;
  Object.defineProperty(document.documentElement, 'scrollHeight', {
    configurable: true,
    value: tall,
  });
  document.querySelectorAll('[data-scene]').forEach((el, i) => {
    el.getBoundingClientRect = () => new DOMRect(0, (i + 0.5) * 800 - scrollY, 10, 0);
  });
  const scrollTo = vi.fn();
  vi.stubGlobal('scrollTo', scrollTo);
  window.innerHeight = 860;
  window.dispatchEvent(new Event('resize'));
  scroll(2030);
  settle();
  expect(scrollTo).not.toHaveBeenCalled();
  expect(paints.mock.lastCall![0].weight('two')).toBeGreaterThan(0);
});

it.each([
  [844, 84, 844 * 0.43],
  [667, 84, 667 * 0.43],
  [640, 62, 260],
  [600, 62, 220],
  [360, 62, 360 * 0.43],
])('leaves room for captions on a phone %i pixels tall', (height, y, h) => {
  window.innerWidth = 360;
  window.innerHeight = height;
  start();
  tick();
  const { stage } = paints.mock.lastCall![0].frame;
  expect(stage.y).toBe(y);
  expect(stage.h).toBeCloseTo(h);
});

it.each([
  [1280, 800, false],
  [820, 1180, false],
  [819, 1180, true],
  [667, 375, false],
  [640, 500, false],
  [640, 501, true],
  [568, 320, true],
])('at %i by %i, stacking captions under the stage is %s', (width, height, compact) => {
  window.innerWidth = width;
  window.innerHeight = height;
  start();
  tick();
  expect(paints.mock.lastCall![0].frame.compact).toBe(compact);
});

it('cleans up before remounting with one scene and no anchor', () => {
  start();
  tick();
  engine.destroy();
  expect(document.documentElement.style.getPropertyValue('--bg')).toBe('');
  expect(frames.size).toBe(0);
  document.querySelector('span')!.remove();
  start([{ id: 'a', scenes: [scene('one', 3)] }]);
  scroll(400);
  tick(2000);
  expect(coords[1]![0]).toBe(3);
  expect(frames.size).toBe(0);
});

it('uses the leading accent and snaps the background with reduced motion', () => {
  motion.matches = true;
  start([
    {
      id: 'a',
      scenes: [scene('one', 0), { ...scene('two', 1), accent: [255, 255, 255] }],
      paint: paints,
    },
  ]);
  scroll(390);
  tick();
  expect(paints.mock.lastCall![0].colours).toEqual({
    background: 'rgb(255,255,255)',
    text: '#15161a',
    accent: '#2743e3',
  });
  scroll(410);
  tick();
  expect(paints.mock.lastCall![0].colours).toEqual({
    background: 'rgb(10,20,30)',
    text: '#f3f4f7',
    accent: 'rgb(255,255,255)',
  });
});

it('closes the same scroll gap in equal time at 60 and 120 Hz', () => {
  start();
  tick(2000);
  scroll(800);
  tick();
  const travelled = () => paints.mock.lastCall![0].scrolled('one');
  expect(travelled()).toBeCloseTo(160);
  tick();
  const at60 = travelled();
  engine.destroy();
  scroll(0);
  start();
  tick(2000);
  scroll(800);
  tick();
  tick(1000 / 120);
  tick(1000 / 120);
  expect(travelled()).toBeCloseTo(at60);
});

it('remeasures after content changes and disconnects on destroy', () => {
  let changed!: () => void;
  const disconnect = vi.fn();
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(callback: () => void) {
        changed = callback;
      }
      observe() {}
      disconnect = disconnect;
    },
  );
  scroll(400);
  start();
  tick(2000);
  const el = document.querySelector('[data-scene="two"]')!;
  el.getBoundingClientRect = vi.fn(() => new DOMRect(0, 1000, 10, 0));
  changed();
  changed();
  settle();
  expect(paints.mock.lastCall![0].progress('one', 'two')).toBeCloseTo(0.4);
  expect(el.getBoundingClientRect).toHaveBeenCalledOnce();
  engine.destroy();
  expect(disconnect).toHaveBeenCalledOnce();
  changed();
  scroll(800);
  expect(frames.size).toBe(0);
});

it('allows an empty page', () => {
  start([]);
  settle();
  expect(lead).not.toHaveBeenCalled();
});
