/* =========================================================================
   INK RENDERER - the contract between <InkCanvas /> and the fluid engine
   -------------------------------------------------------------------------
   <InkCanvas /> owns the DOM canvas and the *lifecycle* (sizing, the rAF
   loop, fps capping, pausing on tab-hide, and the reduced-motion still
   frame). It knows nothing about HOW the ink is drawn.

   The actual drawing lives behind this small interface. To drop in the real
   suminagashi WebGL engine, write a factory that satisfies `InkRendererFactory`
   and pass it to <InkCanvas renderer={yourFactory} />. Nothing else changes.

   A reference factory (`createPlaceholderRenderer`) ships in
   ./inkPlaceholder.ts so the page is alive out of the box.
   ========================================================================= */

/** A sized drawing surface handed to the renderer. */
export interface InkRenderTarget {
  /** The canvas element to draw into. */
  readonly canvas: HTMLCanvasElement;
  /** Backing-store width in device pixels (canvas.width). */
  readonly width: number;
  /** Backing-store height in device pixels (canvas.height). */
  readonly height: number;
  /** Device pixel ratio used for the backing store. */
  readonly dpr: number;
}

/** Options passed to the renderer factory when it is created. */
export interface InkRendererOptions {
  /**
   * Auto-play: the engine animates on its own with procedural drops and
   * swirls, no pointer interaction required. <InkCanvas /> passes this through
   * from its own `autoPlay` prop.
   */
  readonly autoPlay: boolean;
}

/**
 * A live renderer instance. <InkCanvas /> drives it:
 *   - `resize` whenever the backing store changes size,
 *   - `frame(dt)` once per animation frame (dt in seconds, already clamped),
 *   - `renderStatic` once when motion is disabled (reduced-motion / paused),
 *   - `dispose` on unmount to release GPU/CPU resources.
 */
export interface InkRenderer {
  /** Called after the canvas backing store is (re)sized. */
  resize(target: InkRenderTarget): void;
  /** Advance the simulation by `dt` seconds and draw one frame. */
  frame(dt: number, target: InkRenderTarget): void;
  /** Draw a single, calm, representative still frame (no animation). */
  renderStatic(target: InkRenderTarget): void;
  /** Release all resources (cancel work, delete GL objects, etc.). */
  dispose(): void;
}

/** Factory that creates a renderer for a given target + options. */
export type InkRendererFactory = (
  target: InkRenderTarget,
  options: InkRendererOptions
) => InkRenderer;
