import { clamp } from './math';
import type { AnchorRect, Chapter, Frame, Scene } from './types';

interface Section {
  chapter: Chapter;
  indices: Map<string, number>;
  frame: Frame;
}

export interface Stop {
  section: Section;
  scene: Scene;
  element?: HTMLElement;
}

function elements(root: ParentNode, attribute: string) {
  const result = new Map<string, HTMLElement>();
  if (root instanceof HTMLElement && root.hasAttribute(attribute)) {
    result.set(root.getAttribute(attribute)!, root);
  }
  for (const el of root.querySelectorAll<HTMLElement>('[' + attribute + ']')) {
    result.set(el.getAttribute(attribute)!, el);
  }
  return result;
}

/** The width the page is laid out in, which leaves out any scrollbar. */
export const pageWidth = () => document.documentElement.clientWidth || innerWidth;

export function layout(chapters: readonly Chapter[]) {
  const roots = elements(document, 'data-chapter');
  const stops: Stop[] = [];
  const captions = new Map<HTMLElement, string>();
  const fades = new Map<HTMLElement, { top: number; from: number }>();
  const sizes = new Map<
    HTMLElement,
    { left: number; top: number; width: number; height: number }
  >();
  const radii = new Map<HTMLElement, number>();
  const anchors = new Map<HTMLElement, AnchorRect>();
  function bounds(el: HTMLElement) {
    let box = sizes.get(el);
    if (!box) {
      const { left, top, width, height } = el.getBoundingClientRect();
      // A resize can restore scroll position between measuring and drawing.
      box = { left, top: top + scrollY, width, height };
      sizes.set(el, box);
    }
    return box;
  }
  function rect(el?: HTMLElement): AnchorRect | null {
    if (!el) return null;
    let value = anchors.get(el);
    if (!value) {
      const { left, top, width, height } = bounds(el);
      const radius = radii.get(el) ?? (parseFloat(getComputedStyle(el).borderRadius) || 0);
      radii.set(el, radius);
      value = { x: left, y: top - scrollY, w: width, h: height, radius };
      anchors.set(el, value);
    }
    return value;
  }

  const viewport = {
    width: 0,
    height: 0,
    compact: false,
    points: 420,
    stage: { x: 0, y: 0, w: 0, h: 0 },
  };
  for (const chapter of chapters) {
    const root = roots.get(chapter.id);
    if (!root) continue;
    const scenes = elements(root, 'data-scene');
    const marks = elements(root, 'data-anchor');
    const section: Section = {
      chapter,
      indices: new Map(),
      frame: { ...viewport, rect: (name) => rect(marks.get(name)) },
    };
    for (const scene of chapter.scenes) {
      const element = scenes.get(scene.id);
      if (element?.hasAttribute('data-caption')) captions.set(element, element.style.opacity);
      section.indices.set(scene.id, stops.length);
      stops.push({ section, scene, element });
    }
  }

  function measure() {
    radii.clear();
    const width = pageWidth(),
      height = innerHeight,
      // Sideways phones are too short to stack. Matches `wide` in tailwind.config.ts, which
      // counts the scrollbar.
      compact = innerWidth < 820 && !(innerWidth >= 600 && height <= 500);
    // On short phones the stage moves up and shrinks, so tall captions don't reach it.
    const stage = compact
      ? { x: 28, y: clamp(height - 578, 62, 84), w: width - 56, h: Math.min(height * 0.43, Math.max(200, height - 380)) }
      : { x: width * 0.43, y: height * 0.16, w: width * 0.51, h: height * 0.7 };
    Object.assign(viewport, { width, height, compact, stage });
    if (compact) {
      for (const el of captions.keys()) {
        const box = bounds(el);
        // Tall captions settle higher up, and mustn't start fading before they do.
        const settled = 0.76 - box.height / 2 / height;
        fades.set(el, { top: box.top, from: Math.min(0.54, settled) });
      }
    }
    const end = Math.max(0, document.documentElement.scrollHeight - height);
    return stops.map(({ section, element }, i) => {
      Object.assign(section.frame, viewport);
      if (!i) return 0;
      if (!element) return (end * i) / (stops.length - 1);
      const box = bounds(element);
      const fraction = compact && captions.has(element) ? 0.76 : 0.5;
      const y = box.top + box.height / 2 - height * fraction;
      return i === stops.length - 1 ? Math.min(end, y) : y;
    });
  }

  function fade() {
    const y = scrollY;
    const focused = document.activeElement;
    for (const [el, original] of captions) {
      const { top, from } = fades.get(el) ?? { top: 0, from: 0 };
      const opacity = !viewport.compact
        ? original
        : el.contains(focused) && focused!.matches(':focus-visible')
          ? '1'
          : String(clamp(((top - y) / viewport.height - from) / 0.12 + 1));
      if (el.style.opacity !== opacity) el.style.opacity = opacity;
    }
  }

  return {
    viewport,
    stops,
    measure,
    /** The stop whose caption holds an element, or -1 when captions sit beside the stage. */
    captionStop(el: HTMLElement) {
      if (!viewport.compact) return -1;
      return stops.findIndex(({ element }) => element && captions.has(element) && element.contains(el));
    },
    fade,
    observe(observer: ResizeObserver) {
      observer.observe(document.body);
      for (const root of roots.values()) observer.observe(root);
      for (const { element } of stops) if (element) observer.observe(element);
    },
    reset() {
      sizes.clear();
      anchors.clear();
    },
    restore() {
      for (const [el, original] of captions) el.style.opacity = original;
    },
  };
}
