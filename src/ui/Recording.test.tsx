// @vitest-environment jsdom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { Recording } from './Recording';

let root: Root;
let reduced: boolean;
let onScreen: (visible: boolean) => void;
let onMotionChange: () => void;

const video = () => document.querySelector('video')!;
const button = () => document.querySelector('button')!;

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('matchMedia', () => ({
    get matches() {
      return reduced;
    },
    addEventListener: (_: string, listener: () => void) => (onMotionChange = listener),
    removeEventListener() {},
  }));
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(callback: (entries: { isIntersecting: boolean }[]) => void) {
        onScreen = (isIntersecting) => act(() => callback([{ isIntersecting }]));
      }
      observe() {}
      disconnect() {}
    },
  );

  // jsdom has no media playback.
  let paused = true;
  const change = (el: HTMLMediaElement, next: boolean) => {
    if (paused === next) return;
    paused = next;
    el.dispatchEvent(new Event(next ? 'pause' : 'play'));
  };
  vi.spyOn(HTMLMediaElement.prototype, 'paused', 'get').mockImplementation(() => paused);
  vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(function (this: HTMLMediaElement) {
    change(this, true);
  });
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(async function (this: HTMLMediaElement) {
    change(this, false);
  });

  reduced = false;
  const host = document.body.appendChild(document.createElement('div'));
  root = createRoot(host);
  act(() => root.render(<Recording mp4="/a.mp4" poster="/a.png" label="A game" />));
});

afterEach(() => {
  act(() => root.unmount());
  document.body.replaceChildren();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it('plays muted, and only while on screen', () => {
  expect(video().paused).toBe(true);
  onScreen(true);
  expect(video().muted).toBe(true);
  expect(video().paused).toBe(false);
  expect(button().getAttribute('aria-label')).toBe('Pause recording: A game');
  onScreen(false);
  expect(video().paused).toBe(true);
  onScreen(true);
  expect(video().paused).toBe(false);
});

it('stays paused after scrolling away and back, until played again', () => {
  onScreen(true);
  act(() => button().click());
  onScreen(false);
  onScreen(true);
  expect(video().paused).toBe(true);
  act(() => button().click());
  onScreen(false);
  onScreen(true);
  expect(video().paused).toBe(false);
});

it('waits for the button with reduced motion on', () => {
  reduced = true;
  onScreen(true);
  expect(video().paused).toBe(true);
  act(() => button().click());
  expect(video().paused).toBe(false);
});

it('pauses if reduced motion is switched on', () => {
  onScreen(true);
  reduced = true;
  act(() => onMotionChange());
  expect(video().paused).toBe(true);
});

it('leaves only the poster when no source can load', () => {
  onScreen(true);
  act(() => void document.querySelector('source')!.dispatchEvent(new Event('error')));
  expect(button()).toBeNull();
  expect(video().poster).toContain('/a.png');
});

it('tries the MP4 before giving up on a WebM', () => {
  act(() => root.render(<Recording key="both" webm="/a.webm" mp4="/a.mp4" poster="/a.png" label="A game" />));
  const [webm, mp4] = document.querySelectorAll('source');
  act(() => void webm!.dispatchEvent(new Event('error')));
  expect(button()).not.toBeNull();
  act(() => void mp4!.dispatchEvent(new Event('error')));
  expect(button()).toBeNull();
});
