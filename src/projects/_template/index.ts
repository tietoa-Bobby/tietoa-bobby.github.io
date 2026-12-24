import type { Showcase } from '../../engine/types';
import { Details, Introduction } from './captions';
import { paint } from './paint';
import { dots, loop } from './scenes';

/** A minimal project to copy. It isn't in the project list, so it isn't on the site. */
export const template: Showcase = {
  // The link target, as in /#template. Must be unique.
  slug: 'template',
  // Shown in the menu and in "Skip to" links.
  title: 'Template',
  // Add `Media` to a step for a recording beside its caption, or `length` to make it longer.
  steps: [
    { scene: loop, Caption: Introduction },
    { scene: dots, Caption: Details },
  ],
  // Optional. Leave it out if the line is enough.
  paint,
};
