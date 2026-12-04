// Settings of the estimated memory (V3, Paulin's document), all in one place. Change a number here, nothing else.
// It is an estimate that adjusts itself to how the revisions felt, not exact science.
import type { ReviewFeel } from '../../lib/schemas';

export const MEMORY_PARAMS = {
  /** R(t) = base^(t / S): 90 % of the chapter is left when t = S. */
  base: 0.9,
  /** Stability S, in days, after the first study of a chapter (or the day of its fiche). */
  initialStability: 3,
  /** Each later revision multiplies S by the factor of how it felt. */
  factors: { dur: 1.3, moyen: 2.2, facile: 3 } satisfies Record<ReviewFeel, number>,
  /** A revision without a feeling (a day checked before V3) counts as « moyen ». */
  defaultFeel: 'moyen' as ReviewFeel,
  /** Next advised revision: when the estimated memory falls to 80 %. */
  reviewAt: 0.8,
  /** Under 60 %, the bar turns orange (a real state: « bientôt oublié »). */
  weakBelow: 0.6,
} as const;

export type MemoryParams = typeof MEMORY_PARAMS;
