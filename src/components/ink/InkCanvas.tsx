import { useEffect, useRef } from "react";
import { usePageVisibility } from "../../hooks/usePageVisibility";
import { usePrefersReducedMotion } from "../../hooks/usePrefersReducedMotion";
import { createSuminagashiRenderer } from "./inkSuminagashi";
import type {
  InkRendererFactory,
  InkRenderTarget,
} from "./inkRenderer";

/* =========================================================================
   <InkCanvas /> - the living suminagashi background (mount point)
   -------------------------------------------------------------------------
   This component owns ONLY the canvas element and its lifecycle:
     • full-viewport, fixed, behind all content (z-index handled by the parent)
     • device-pixel-ratio aware sizing + ResizeObserver
     • a single requestAnimationFrame loop with a sensible FPS cap
     • pauses when the tab is hidden (Page Visibility API)
     • renders ONE static frame when prefers-reduced-motion is set
     • passes `autoPlay` straight through to the renderer

   It does NOT contain the fluid simulation. Drawing is delegated to an
   `InkRendererFactory` (see ./inkRenderer.ts for the contract). By default
   it uses `createSuminagashiRenderer` - the WebGL2 fluid engine in
   ./inkSuminagashi.ts. To swap in a different engine, just pass another
   factory via the `renderer` prop; nothing else changes.
   ========================================================================= */

export interface InkCanvasProps {
  /**
   * Animate continuously on its own (procedural drops & swirls) with no user
   * interaction. Passed straight to the renderer. Default: true.
   */
  autoPlay?: boolean;
  /**
   * The drawing engine. Defaults to the suminagashi WebGL2 fluid renderer.
   * Swap this for any factory that satisfies InkRendererFactory.
   */
  renderer?: InkRendererFactory;
  /**
   * Upper bound on animation framerate. A living background does not need
   * 120fps; capping spares the GPU/battery. Default: 30.
   */
  fpsCap?: number;
  /**
   * Force-pause from the outside (in addition to the automatic tab-hide and
   * reduced-motion handling). Default: false.
   */
  paused?: boolean;
  /** Extra classes for the fixed wrapper (e.g. opacity). */
  className?: string;
  /** Fired once after the first frame is drawn (e.g. to fade the layer in). */
  onReady?: () => void;
}

export default function InkCanvas({
  autoPlay = true,
  renderer = createSuminagashiRenderer,
  fpsCap = 30,
  paused = false,
  className = "",
  onReady,
}: InkCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const reducedMotion = usePrefersReducedMotion();
  const visible = usePageVisibility();

  // Keep the latest "should we animate?" decision in a ref so the rAF loop
  // (set up once) always sees current values without re-subscribing.
  const animate = !paused && visible && !reducedMotion;
  const animateRef = useRef(animate);
  animateRef.current = animate;

  // Stable refs for props the loop reads, to avoid re-creating the loop.
  const onReadyRef = useRef(onReady);
  onReadyRef.current = onReady;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let disposed = false;
    let rafId = 0;
    let lastTime = performance.now();
    let acc = 0; // fps-cap accumulator
    let didNotify = false;
    let lastReducedStaticDrawn = false;

    // Build the live render target snapshot.
    const makeTarget = (): InkRenderTarget => ({
      canvas,
      width: canvas.width,
      height: canvas.height,
      dpr: Math.min(window.devicePixelRatio || 1, 2),
    });

    // Size the backing store to the viewport at a capped DPR (no layout shift -
    // CSS keeps it pinned to 100vw/100vh; only the bitmap resolution changes).
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.round(window.innerWidth * dpr);
      const h = Math.round(window.innerHeight * dpr);
      if (canvas.width === w && canvas.height === h) return false;
      canvas.width = w;
      canvas.height = h;
      return true;
    };

    resize();

    // Create the renderer (placeholder or the user's real engine).
    let instance;
    try {
      instance = renderer(makeTarget(), { autoPlay });
    } catch (err) {
      // If the engine can't initialise (e.g. no WebGL2), leave the dark
      // ground in place rather than crashing the page.
      console.warn("[InkCanvas] renderer failed to initialise:", err);
      return;
    }
    instance.resize(makeTarget());

    const onResize = () => {
      if (resize()) {
        instance!.resize(makeTarget());
        // Redraw immediately so a resize while paused isn't left blank.
        if (!animateRef.current) instance!.renderStatic(makeTarget());
      }
    };
    window.addEventListener("resize", onResize);

    const notifyReady = () => {
      if (!didNotify) {
        didNotify = true;
        onReadyRef.current?.();
      }
    };

    const minFrameMs = 1000 / Math.max(1, fpsCap);

    const loop = (now: number) => {
      if (disposed) return;
      rafId = requestAnimationFrame(loop);

      if (!animateRef.current) {
        // Paused / hidden / reduced-motion: draw exactly one still frame, once.
        if (!lastReducedStaticDrawn) {
          instance!.renderStatic(makeTarget());
          lastReducedStaticDrawn = true;
          notifyReady();
        }
        lastTime = now;
        return;
      }

      lastReducedStaticDrawn = false;
      const elapsed = now - lastTime;
      lastTime = now;
      acc += elapsed;
      if (acc < minFrameMs) return; // hold for the fps cap

      // Clamp dt so a long pause (background tab returning) can't explode the sim.
      const dt = Math.min(acc, 1000 / 15) / 1000;
      acc = 0;
      instance!.frame(dt, makeTarget());
      notifyReady();
    };

    rafId = requestAnimationFrame(loop);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", onResize);
      instance?.dispose();
    };
    // Re-create the loop only if the engine identity or core mode changes.
    // animate/paused/visible/reducedMotion are read live via refs.
  }, [renderer, autoPlay, fpsCap]);

  return (
    <div
      className={`pointer-events-none fixed inset-0 -z-10 ${className}`}
      aria-hidden="true"
    >
      <canvas ref={canvasRef} className="h-full w-full" />
    </div>
  );
}
