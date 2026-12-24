import type { Showcase } from '../../engine/types';
import {
  Dashboard,
  DashboardCaption,
  Introduction,
  MapCaption,
  PatternCaption,
  RoundCaption,
} from './captions';
import { paint } from './paint';
import { dashboard, data, map, pattern, round } from './scenes';

export const valstack: Showcase = {
  slug: 'valstack',
  title: 'Val Stack',
  steps: [
    { scene: data, Caption: Introduction },
    { scene: map, Caption: MapCaption },
    { scene: round, Caption: RoundCaption, length: 2.3 },
    { scene: dashboard, Caption: DashboardCaption, Media: Dashboard },
    { scene: pattern, Caption: PatternCaption },
  ],
  paint,
};
