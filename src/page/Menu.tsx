import { site } from '../content/site';
import type { Showcase } from '../engine/types';

const [firstName, ...otherNames] = site.name.split(' ');

interface MenuProps {
  projects: readonly Showcase[];
  /** The id of the chapter being read. */
  current: string;
}

export function Menu({ projects, current }: MenuProps) {
  const named = projects.map(({ slug, title }) => ({ id: slug, label: title, covers: [slug] }));
  const first = projects[0];
  const work =
    first && projects.length > 2 ? [{ id: first.slug, label: 'Work', covers: projects.map(({ slug }) => slug) }] : named;
  const items = [
    { id: 'about', label: 'About', covers: ['about'] },
    ...work,
    { id: 'contact', label: 'Contact', covers: ['contact'] },
  ];

  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 top-0 z-[5] flex items-center gap-[clamp(14px,3vw,34px)] bg-page px-[max(5vw,20px)] py-[8px] text-[15px] font-medium leading-[44px]"
    >
      <a href="#hero" className="mr-auto whitespace-nowrap no-underline">
        {firstName}
        <span className="hidden [@media(min-width:561px)]:inline"> {otherNames.join(' ')}</span>
      </a>
      {items.map(({ id, label, covers }) => (
        <a
          key={id}
          href={`#${id}`}
          aria-current={covers.includes(current) || undefined}
          className="whitespace-nowrap no-underline decoration-accent decoration-2 aria-[current]:underline"
        >
          {label}
        </a>
      ))}
    </nav>
  );
}
