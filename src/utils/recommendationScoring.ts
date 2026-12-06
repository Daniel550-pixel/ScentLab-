import { Fragrance } from '../types/fragrance';

/** Converts the ranking engine's heuristic score to a bounded display index. */
export function toIndicativeMatchScore(rawScore: number): number {
  if (!Number.isFinite(rawScore)) return 0;
  return Math.max(0, Math.min(100, Math.round(50 + rawScore * 0.5)));
}

/** Measures the availability of the key fields used by the quiz, not source accuracy. */
export function getRecommendationDataCompleteness(
  base: Fragrance,
  partner: Fragrance
): number {
  const complete = [base, partner].filter(
    (fragrance) =>
      !fragrance.sourceDataMissing &&
      fragrance.notes.length > 0 &&
      fragrance.heaviness !== null
  ).length;
  return complete * 50;
}
