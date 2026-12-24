import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { describe, expect, it } from 'vitest';

const src = resolve(import.meta.dirname, '../src');

const files = readdirSync(src, { recursive: true, encoding: 'utf8' })
  .filter((file) => /\.tsx?$/.test(file))
  .map((file) => join(src, file));

/** Paths under src/ that a file imports, with forward slashes on every platform. */
const importsOf = (file: string) =>
  [...readFileSync(file, 'utf8').matchAll(/(?:from|import)\s*\(?\s*['"](\.[^'"]+)['"]/g)].map((match) =>
    relative(src, resolve(dirname(file), match[1]!)).split(sep).join('/'),
  );

const importsFrom = (folder: string) =>
  files
    .filter((file) => relative(src, file).split(sep).join('/').startsWith(folder))
    .flatMap((file) => importsOf(file).map((target) => ({ file: relative(src, file), target })));

describe('layers', () => {
  it('keeps the engine unaware of everything else', () => {
    expect(importsFrom('engine/').filter(({ target }) => !target.startsWith('engine'))).toEqual([]);
  });

  it('keeps shared components unaware of pages and projects', () => {
    expect(importsFrom('ui/').filter(({ target }) => !/^(ui|engine)\//.test(target))).toEqual([]);
  });

  it('keeps each project to its own folder, the engine and shared components', () => {
    const projects = readdirSync(join(src, 'projects'), { withFileTypes: true }).filter((entry) => entry.isDirectory());
    expect(projects.length).toBeGreaterThan(0);
    for (const { name } of projects) {
      const allowed = [`projects/${name}`, 'engine', 'ui'];
      const outside = importsFrom(`projects/${name}/`).filter(
        ({ target }) => !allowed.some((folder) => target === folder || target.startsWith(`${folder}/`)),
      );
      expect(outside).toEqual([]);
    }
  });

  it('lets the page reach projects only through the list', () => {
    expect(
      importsFrom('page/').filter(({ target }) => target.startsWith('projects') && !/^projects(\/index)?$/.test(target)),
    ).toEqual([]);
  });
});
