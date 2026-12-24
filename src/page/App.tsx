import { useCallback, useEffect, useRef, useState } from 'react';
import { createEngine } from '../engine';
import type { Chapter, Engine } from '../engine/types';
import { showcases } from '../projects';
import { About } from './About';
import { Contact } from './Contact';
import { Hero } from './Hero';
import { Menu } from './Menu';
import { about, contact, hero } from './scenes';
import { Showcase } from './Showcase';

const chapters: readonly Chapter[] = [
  { id: 'hero', scenes: [hero] },
  { id: 'about', scenes: [about] },
  ...showcases.map(({ slug, steps, paint }) => ({ id: slug, scenes: steps.map((step) => step.scene), paint })),
  { id: 'contact', scenes: [contact] },
];

/** The same families as the Tailwind theme. */
const fonts = {
  display: '"Newsreader Variable", Georgia, serif',
  body: '"Figtree Variable", system-ui, sans-serif',
};

export function App() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const engine = useRef<Engine | null>(null);
  const [current, setCurrent] = useState('hero');
  const redraw = useCallback(() => engine.current?.redraw(), []);

  useEffect(() => {
    if (!canvas.current) return;
    const running = createEngine({ canvas: canvas.current, chapters, fonts, onChapter: setCurrent });
    engine.current = running;
    return () => {
      engine.current = null;
      running.destroy();
    };
  }, []);

  return (
    <>
      <canvas ref={canvas} aria-hidden="true" className="pointer-events-none fixed inset-0 z-[1] h-full w-full" />
      <Menu projects={showcases} current={current} />
      <main className="relative z-[2]">
        <Hero />
        <About />
        {showcases.map((showcase, i) => (
          <Showcase key={showcase.slug} showcase={showcase} next={showcases[i + 1]} redraw={redraw} />
        ))}
        <Contact />
      </main>
    </>
  );
}
