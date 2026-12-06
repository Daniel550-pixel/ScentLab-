import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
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
    assert.equal(toIndicativeMatchScore(-200), 0);
    assert.equal(toIndicativeMatchScore(0), 50);
    assert.equal(toIndicativeMatchScore(200), 100);
  });

  it('reports completeness independently from the match score', () => {
    assert.equal(getRecommendationDataCompleteness(fragrance(), fragrance()), 100);
    assert.equal(getRecommendationDataCompleteness(fragrance(), fragrance({ notes: [] })), 50);
    assert.equal(getRecommendationDataCompleteness(
      fragrance({ sourceDataMissing: true }),
      fragrance({ heaviness: null })
    ), 0);
  });
});
