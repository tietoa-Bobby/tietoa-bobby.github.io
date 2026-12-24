/** The two words in the game's sample puzzle, at either end of the line. */
export const ENDS = { left: 'Clock', right: 'Heart' } as const;

interface Guess {
  /** Out of 100. Sets how high the word sits. */
  readonly score: number;
  /** 0 is Clock, 1 is Heart. Some of these are approximate. */
  readonly lean: number;
}

/** Guesses from the sample puzzle, in the order their buttons appear. */
export const guesses = {
  pulse: { score: 100, lean: 0.55 },
  rhythm: { score: 97, lean: 0.48 },
  watch: { score: 96, lean: 0.44 },
  pace: { score: 92, lean: 0.47 },
  tone: { score: 92, lean: 0.54 },
  beat: { score: 78, lean: 0.53 },
  love: { score: 41, lean: 0.85 },
  hart: { score: 39, lean: 0.79 },
} as const satisfies Record<string, Guess>;

export type Word = keyof typeof guesses;

export const words = Object.keys(guesses) as Word[];

interface CloudWord {
  readonly text: string;
  /** Position as a share of the stage. */
  readonly x: number;
  readonly y: number;
  /** Close to both words, so larger and green. */
  readonly near: boolean;
}

export const cloud: readonly CloudWord[] = [
  { text: 'pulse', x: 0.5, y: 0.42, near: true },
  { text: 'rhythm', x: 0.37, y: 0.54, near: true },
  { text: 'watch', x: 0.28, y: 0.36, near: true },
  { text: 'pace', x: 0.63, y: 0.6, near: true },
  { text: 'tone', x: 0.7, y: 0.37, near: true },
  { text: 'pencil', x: 0.14, y: 0.68, near: false },
  { text: 'ocean', x: 0.84, y: 0.74, near: false },
  { text: 'ladder', x: 0.3, y: 0.86, near: false },
  { text: 'window', x: 0.78, y: 0.14, near: false },
];
