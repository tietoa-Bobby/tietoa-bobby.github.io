import { useEffect, useState } from 'react';
import type { StepProps } from '../../engine/types';
import { choice, FIRST_CHOICE } from './choice';
import { guesses, words } from './words';

/** Buttons that place a word above the arc. */
export function TryWords({ redraw }: StepProps) {
  const [word, setWord] = useState(FIRST_CHOICE);

  useEffect(() => {
    choice.word = word;
    redraw();
  }, [word, redraw]);

  return (
    <>
      <h3>Try a few</h3>
      <div className="mt-[20px] flex flex-wrap gap-[8px]">
        {words.map((option) => (
          <button
            key={option}
            type="button"
            aria-pressed={option === word}
            onClick={() => setWord(option)}
            className="min-h-[44px] rounded-[22px] border-[1.5px] border-ink px-[16px] text-[16px] font-medium leading-[normal] aria-pressed:bg-ink aria-pressed:text-page"
          >
            {option}
          </button>
        ))}
      </div>
      <p aria-live="polite">{`${word[0]!.toUpperCase()}${word.slice(1)} scores ${guesses[word].score} out of 100.`}</p>
      <p className="text-[14px]">
        Scores come from the game's sample puzzle. Some left-to-right positions are approximate.
      </p>
    </>
  );
}
