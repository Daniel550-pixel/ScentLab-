import { describe, expect, it } from 'bun:test';
import { getRecommendationDataCompleteness, toIndicativeMatchScore } from '../src/utils/recommendationScoring';
import type { Fragrance } from '../src/types/fragrance';

const fragrance = (overrides: Partial<Fragrance> = {}): Fragrance => ({
  id: 'test',
  house: 'Test House',
  name: 'Test Scent',
  segment: 'Designer',
  concentration: 'EDP',
  concWeight: 2,
  heaviness: 6,
  temp: 'Gebalanceerd',
  liquidFill: 0.7,
  tint: '#000000',
  notes: ['bergamot', 'cederhout'],
  season: 'Allround',
  owned: false,
  provenance: 'custom',
  sourceDataMissing: false,
  ...overrides,
});

describe('recommendation scoring', () => {
  it('does not force weak matches into an artificial minimum band', () => {
    expect(toIndicativeMatchScore(-200)).toBe(0);
    expect(toIndicativeMatchScore(0)).toBe(50);
    expect(toIndicativeMatchScore(200)).toBe(100);
  });

  it('reports completeness independently from the match score', () => {
    expect(getRecommendationDataCompleteness(fragrance(), fragrance())).toBe(100);
    expect(getRecommendationDataCompleteness(fragrance(), fragrance({ notes: [] }))).toBe(50);
    expect(getRecommendationDataCompleteness(
      fragrance({ sourceDataMissing: true }),
      fragrance({ heaviness: null })
    )).toBe(0);
  });
});
