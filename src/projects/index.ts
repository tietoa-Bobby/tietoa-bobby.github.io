import type { Showcase } from '../engine/types';
import { equidistant } from './equidistant';
import { valstack } from './valstack';

/** The projects on the page, in order. To add one, import it and add it here. */
export const showcases: readonly Showcase[] = [equidistant, valstack];
