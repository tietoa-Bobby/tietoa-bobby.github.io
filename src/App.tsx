import { useState } from "react";
import InkCanvas from "./components/ink/InkCanvas";
import Scrim from "./components/Scrim";
import Hero from "./components/Hero";
import Projects from "./components/projects/Projects";
import Footer from "./components/Footer";

/**
 * App - the single-page portfolio.
 *
 * Layer stack (back → front):
 *   1. <InkCanvas />  fixed, -z-10   - the living suminagashi background
 *   2. <Scrim />      fixed, -z-[5]  - soft legibility wash over the ink
 *   3. content        normal flow    - hero, projects, footer scroll over both
 *
 * The ink runs in AUTO-PLAY: it animates on its own, pauses when the tab is
 * hidden, and renders a single still frame under prefers-reduced-motion -
 * all handled inside <InkCanvas />.
 */
export default function App() {
  // Fade the ink in once its first frame is painted (no flash of black).
  const [inkReady, setInkReady] = useState(false);

  return (
    <>
      {/*
        ▶ INK MOUNT POINT
        Runs the suminagashi WebGL2 fluid engine (src/components/ink/
        inkSuminagashi.ts) in auto-play. To swap engines, pass another
        `renderer` factory; see src/components/ink/inkRenderer.ts for the
        (small) contract.
      */}
      <InkCanvas
        autoPlay
        fpsCap={30}
        onReady={() => setInkReady(true)}
        className={`transition-opacity duration-[1200ms] ${
          inkReady ? "opacity-100" : "opacity-0"
        }`}
      />
      <Scrim />

      {/* Foreground content */}
      <div className="relative z-0">
        <Hero />
        <main>
          <Projects />
        </main>
        <Footer />
      </div>
    </>
  );
}
