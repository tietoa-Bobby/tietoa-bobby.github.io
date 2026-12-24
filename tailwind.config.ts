import type { Config } from 'tailwindcss';

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    // The one layout breakpoint, plus phones held sideways. Frame.compact is its
    // opposite, so keep it in step with src/engine/layout.ts.
    screens: { wide: { raw: '(min-width: 820px), (min-width: 600px) and (max-height: 500px)' } },
    extend: {
      // The engine updates these variables as the page scrolls.
      colors: { page: 'var(--bg)', ink: 'var(--fg)', accent: 'var(--ac)' },
      fontFamily: {
        display: ['"Newsreader Variable"', 'Georgia', 'serif'],
        body: ['"Figtree Variable"', 'system-ui', 'sans-serif'],
      },
    },
  },
} satisfies Config;
