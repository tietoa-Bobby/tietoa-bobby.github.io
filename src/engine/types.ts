import type { ComponentType } from 'react';

/*
 * The contract between the engine, the page and the projects.
 * Only the lead changes this file.
 */

export type Point = readonly [x: number, y: number];
export type RGB = readonly [r: number, g: number, b: number];

export interface Box {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

/** A measured element, in viewport pixels. */
export interface AnchorRect extends Box {
  /** Corner radius in pixels, so a line can follow rounded corners. */
  readonly radius: number;
}

/** Measured once per frame, then read by every point. */
export interface Frame {
  readonly width: number;
  readonly height: number;
  /** Captions sit below the stage: under 820px wide, unless a phone is held sideways. */
  readonly compact: boolean;
  /** The clear area beside the captions (above them when compact). */
  readonly stage: Box;
  /** How many points make up the line. */
  readonly points: number;
  /** The `data-anchor` element with this name in the scene's own chapter. */
  rect(anchor: string): AnchorRect | null;
}

export interface Scene {
  /** Unique within its chapter. Two projects may use the same id. */
  readonly id: string;
  readonly background: RGB;
  /** Line colour while this scene leads. Defaults to cobalt on light, pale blue on dark. */
  readonly accent?: RGB;
  /** 1 = line, 0 = loose dots. */
  readonly joined: 0 | 1;
  /** Pure: the same inputs always give the same point. `u` runs 0 to 1 along the line. */
  shape(u: number, i: number, frame: Frame): Point;
}

/** Scene ids here are the project's own, so timings survive reordering. */
export interface PaintContext {
  readonly ctx: CanvasRenderingContext2D;
  readonly frame: Frame;
  /** 0 to 1, eased: how present a scene is. */
  weight(sceneId: string): number;
  /** 0 to 1, linear and clamped: how far scrolling has got from one settled scene to another. */
  progress(fromId: string, toId: string): number;
  /** Pixels scrolled since a scene settled. Negative before it. */
  scrolled(sceneId: string): number;
  readonly colours: { readonly background: string; readonly text: string; readonly accent: string };
  /** Font family lists for `ctx.font`. */
  readonly fonts: { readonly display: string; readonly body: string };
}

/* Projects */

export interface StepProps {
  /** Call after changing state that `paint` reads. */
  redraw(): void;
}

export interface Step {
  readonly scene: Scene;
  readonly Caption: ComponentType<StepProps>;
  /** A recording or panel beside the caption. The scene settles when this is centred. */
  readonly Media?: ComponentType;
  /** Height in screens. Defaults to 1.35, or 1.25 for a caption-only step when compact. */
  readonly length?: number;
}

export interface Showcase {
  /** The section id and link target. */
  readonly slug: string;
  readonly title: string;
  readonly steps: readonly Step[];
  /** Draws words, players and other extras over the line. */
  paint?(p: PaintContext): void;
}

/* Engine */

/**
 * One section of the page. Its markup is:
 *   data-chapter="<chapter id>"  on the section
 *   data-scene="<scene id>"      on the element whose centre settles each scene
 *   data-caption                 also on that element, when it is a caption that rests
 *                                low and fades out at the top on compact screens
 *   data-anchor="<name>"         on anything a shape measures with frame.rect
 */
export interface Chapter {
  readonly id: string;
  readonly scenes: readonly Scene[];
  paint?(p: PaintContext): void;
}

export interface EngineOptions {
  readonly canvas: HTMLCanvasElement;
  readonly chapters: readonly Chapter[];
  readonly fonts: PaintContext['fonts'];
  /** Called only when the leading chapter changes, for the menu. */
  onChapter?(chapterId: string): void;
}

export interface Engine {
  /** Draw one more frame, for changes that scrolling didn't cause. */
  redraw(): void;
  destroy(): void;
}
