import { renderer } from './draw';
import { layout, pageWidth } from './layout';
import { mix, smooth } from './math';
import { timeline } from './timeline';
import type { Engine, EngineOptions } from './types';

function remap(y: number, before: number[], after: number[]) {
  const { index, raw } = timeline(before, y, false);
  return mix(after[index]!, after[index + 1]!, raw);
}

export function createEngine(options: EngineOptions): Engine {
  const { canvas } = options;
  const context = canvas.getContext('2d');
  if (!context || !options.chapters.length) return { redraw() {}, destroy() {} };

  const ctx = context;
  const original = [canvas.getAttribute('width'), canvas.getAttribute('height')];
  const page = layout(options.chapters);
  const render = renderer(ctx, options, page.stops);
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const born = performance.now();
  let skipIntro = motion.matches;
  let dirty = true;
  let destroyed = false;
  let pending: number | undefined;
  let previous: number | undefined;
  let positions: number[] = [];
  let pageHeight = 0;
  let ratio = 0;
  let focused: HTMLElement | undefined;
  let current = scrollY,
    target = scrollY;
  const resized = () => pageWidth() !== page.viewport.width || innerHeight !== page.viewport.height;

  function redraw() {
    if (!destroyed && !document.hidden && pending === undefined)
      pending = requestAnimationFrame(draw);
  }

  function draw(now: number) {
    pending = undefined;
    if (destroyed || document.hidden) return;
    page.reset();
    const density = Math.min(2, devicePixelRatio || 1);
    if (dirty || resized() || density !== ratio) {
      // A phone's address bar changes the viewport but not the page, so leave the scroll alone.
      const { scrollHeight } = document.documentElement;
      const preserve = resized() && scrollHeight !== pageHeight && positions.length > 1;
      pageHeight = scrollHeight;
      const next = page.measure();
      // Keep the picture where it was, even if content above it changed height.
      current = positions.length ? remap(current, positions, next) : scrollY;
      if (preserve) {
        const top = remap(target, positions, next);
        if (Math.abs(top - scrollY) > 0.4) {
          window.scrollTo({ top, behavior: 'instant' });
        }
      }
      positions = next;
      dirty = false;
      ratio = density;
      canvas.width = page.viewport.width * ratio;
      canvas.height = innerHeight * ratio;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    }
    target = scrollY;
    const elapsed = previous === undefined ? 1000 / 60 : now - previous;
    current = motion.matches ? target : mix(current, target, 1 - 0.8 ** (elapsed * 0.06));
    if (Math.abs(current - target) < 0.4) current = target;
    const intro = skipIntro ? 1 : smooth((now - born) / 1800);
    const drawing = render.draw(positions, current, motion.matches, intro);
    page.fade();
    previous = current === target ? undefined : now;
    if (current !== target || drawing) redraw();
  }

  function invalidate() {
    dirty = true;
    redraw();
  }
  function scroll() {
    if (!resized()) target = scrollY;
    redraw();
  }
  function cancel() {
    if (pending !== undefined) cancelAnimationFrame(pending);
    pending = undefined;
  }
  function visibility() {
    if (document.hidden) cancel();
    else {
      current = resized() ? target : scrollY;
      previous = undefined;
      invalidate();
    }
  }
  function preference() {
    if (motion.matches) skipIntro = true;
    redraw();
  }

  /** Tabbing into a stacked caption settles its scene, so the drawing isn't behind the text. */
  function focus({ target: next }: FocusEvent) {
    redraw();
    // Returning to the window focuses the same element again. Leave the page where it was.
    if (!(next instanceof HTMLElement) || next === focused) return;
    const from = focused ? page.captionStop(focused) : -1;
    focused = next;
    const stop = page.captionStop(next);
    if (stop < 0 || stop === from || !next.matches(':focus-visible')) return;
    window.scrollTo({ top: positions[stop] });
  }

  const events = new AbortController();
  const { signal } = events;
  window.addEventListener('scroll', scroll, { passive: true, signal });
  window.addEventListener('resize', invalidate, { signal });
  window.addEventListener('load', invalidate, { signal });
  document.addEventListener('visibilitychange', visibility, { signal });
  document.addEventListener('focusin', focus, { signal });
  document.addEventListener('focusout', redraw, { signal });
  motion.addEventListener('change', preference, { signal });
  const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(invalidate);
  if (observer) page.observe(observer);
  document.fonts?.ready.then(invalidate);
  redraw();

  return {
    redraw,
    destroy() {
      if (destroyed) return;
      destroyed = true;
      events.abort();
      observer?.disconnect();
      cancel();
      render.restore();
      page.restore();
      for (const [i, key] of ['width', 'height'].entries()) {
        const value = original[i];
        if (value == null) canvas.removeAttribute(key);
        else canvas.setAttribute(key, value);
      }
    },
  };
}
