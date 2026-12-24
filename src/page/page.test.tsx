// @vitest-environment jsdom
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { site } from '../content/site';
import type { Showcase as Project, Step } from '../engine/types';
import { Contact } from './Contact';
import { Menu } from './Menu';
import { about } from './scenes';
import { Showcase } from './Showcase';

const step = (id: string, extra?: Partial<Step>): Step => ({
  scene: { ...about, id },
  Caption: () => <h3>{id}</h3>,
  ...extra,
});
const project = (slug: string, steps: Step[] = [step('one'), step('two')]): Project => ({
  slug,
  title: slug.toUpperCase(),
  steps,
});
const projects = ['a', 'b', 'c'].map((slug) => project(slug));

const parse = (element: React.ReactElement) => {
  const template = document.createElement('template');
  template.innerHTML = renderToStaticMarkup(element);
  return template.content;
};
const menu = (count: number, current = '') => parse(<Menu projects={projects.slice(0, count)} current={current} />);
const showcase = (item: Project, next?: Project) =>
  parse(<Showcase showcase={item} next={next} redraw={() => {}} />);

describe('Menu', () => {
  it.each([
    [0, ['About', 'Contact']],
    [1, ['About', 'A', 'Contact']],
    [2, ['About', 'A', 'B', 'Contact']],
    [3, ['About', 'Work', 'Contact']],
  ])('lists %i projects', (count, labels) => {
    const items = [...menu(count).querySelectorAll('a')].slice(1);
    expect(items.map((a) => a.textContent)).toEqual(labels);
  });

  it('marks the current project, or Work for any project', () => {
    expect(menu(2, 'b').querySelector('[aria-current]')?.textContent).toBe('B');
    const work = menu(3, 'c').querySelectorAll('[aria-current]');
    expect([...work].map((a) => a.getAttribute('href'))).toEqual(['#a']);
  });
});

describe('Showcase', () => {
  it('has one link target, and a skip link in the first step only', () => {
    const page = showcase(projects[0]!, projects[1]);
    expect(page.querySelectorAll('#a')).toHaveLength(1);
    const skips = page.querySelectorAll('a');
    expect(skips).toHaveLength(1);
    expect(skips[0]!.textContent).toBe('Skip to B');
    expect(skips[0]!.getAttribute('href')).toBe('#b');
    expect(skips[0]!.closest('[data-scene]')?.getAttribute('data-scene')).toBe('one');
  });

  it('skips to contact from the last project', () => {
    const skip = showcase(projects[0]!).querySelector('a')!;
    expect(skip.textContent).toBe('Skip to contact');
    expect(skip.getAttribute('href')).toBe('#contact');
  });

  it('settles on the media when a step has some, and on the caption otherwise', () => {
    const page = showcase(project('a', [step('words'), step('film', { Media: () => <figure />, length: 2.3 })]));
    expect(page.querySelector('[data-chapter="a"]')).not.toBeNull();
    const words = page.querySelector('[data-scene="words"]')!;
    const film = page.querySelector('[data-scene="film"]')!;
    expect(words.hasAttribute('data-caption')).toBe(true);
    expect(words.querySelector('h3')).not.toBeNull();
    expect(film.hasAttribute('data-caption')).toBe(false);
    expect(film.querySelector('figure')).not.toBeNull();
    expect(film.querySelector('h3')).toBeNull();
  });
});

describe('Contact', () => {
  it('shows only the listed links', () => {
    const shown = [...parse(<Contact />).querySelectorAll('a')].map((a) => a.getAttribute('href'));
    expect(shown).toEqual(site.links.map(({ href }) => href));
  });
});
