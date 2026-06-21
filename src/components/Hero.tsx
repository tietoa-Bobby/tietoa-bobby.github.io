/**
 * Hero - name, tagline, and a quiet scroll cue, set over the living ink.
 * Typography does the work: one characterful display serif for the name,
 * a clean spaced sans for the tagline. Two weights, lots of air.
 */
export default function Hero() {
  return (
    <header className="relative flex min-h-[100svh] flex-col items-center justify-center px-6 text-center">
      <div className="animate-fade-up">
        <h1 className="font-display text-5xl font-medium leading-[1.05] text-washi sm:text-7xl md:text-8xl">
          Bobby Richardson
        </h1>

        <p className="mt-6 text-sm uppercase tracking-widest2 text-washi/65 sm:text-base">
          Developer &amp; Photographer
        </p>
      </div>

      {/* Scroll cue: a link (keyboard-reachable) down to the projects. */}
      <a
        href="#projects"
        className="group absolute bottom-10 flex flex-col items-center gap-2 text-washi/45 transition-colors hover:text-washi/80"
        aria-label="Scroll to projects"
      >
        <span className="text-[10px] uppercase tracking-widest2">Work</span>
        <svg
          width="20"
          height="28"
          viewBox="0 0 20 28"
          fill="none"
          className="animate-scroll-cue"
          aria-hidden="true"
        >
          <path
            d="M10 2v20M3 15l7 7 7-7"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </a>
    </header>
  );
}
