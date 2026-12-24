import type { Word } from './words';

/** What is chosen before a visitor picks anything. */
export const FIRST_CHOICE: Word = 'pulse';

/**
 * The chosen word as `paint` sees it. React state in `TryWords` is the source: it copies the
 * word here each time it mounts or changes, so mounting twice can't leave the two different.
 */
export const choice: { word: Word } = { word: FIRST_CHOICE };
