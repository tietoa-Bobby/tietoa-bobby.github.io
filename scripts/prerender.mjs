// Writes the page content into dist/index.html, so it is there without JavaScript.
import { readFile, rm, writeFile } from 'node:fs/promises';
import { build } from 'vite';

const MARKER = '<!--app-->';
const page = new URL('../dist/index.html', import.meta.url);
const bundle = new URL('../node_modules/.prerender/', import.meta.url);

// A production build, so images and videos get the same addresses as in the browser's bundle.
await build({
  logLevel: 'warn',
  build: { ssr: 'src/prerender.tsx', outDir: 'node_modules/.prerender', copyPublicDir: false },
});
try {
  const { render } = await import(new URL('prerender.js', bundle).href);
  const html = await readFile(page, 'utf8');
  if (!html.includes(MARKER)) throw new Error(`dist/index.html has no ${MARKER} marker`);
  await writeFile(page, html.replace(MARKER, () => render()));
} finally {
  await rm(bundle, { recursive: true, force: true });
}
