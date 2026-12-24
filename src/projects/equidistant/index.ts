import type { Showcase } from '../../engine/types';
import * as captions from './captions';
import { paint } from './paint';
import { Phone } from './Phone';
import * as scenes from './scenes';
import { TryWords } from './TryWords';

export const equidistant: Showcase = {
  slug: 'equidistant',
  title: 'Equidistant',
  steps: [
    { scene: scenes.intro, Caption: captions.Intro },
    { scene: scenes.firstGuesses, Caption: captions.FirstGuesses },
    { scene: scenes.rhythm, Caption: captions.Rhythm },
    { scene: scenes.cloud, Caption: captions.Cloud },
    { scene: scenes.tryWords, Caption: TryWords },
    { scene: scenes.game, Caption: captions.Game, Media: Phone },
  ],
  paint,
};
