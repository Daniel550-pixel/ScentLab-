import { describe, expect, it } from 'bun:test';
import { buildAllocationFromCounts, countAllocatedSprays } from '../src/utils/sprayAllocation';

describe('spray role allocation', () => {
  it('preserves zero sprays instead of inventing a minimum spray', () => {
    expect(countAllocatedSprays(buildAllocationFromCounts(0, 0))).toEqual({
      baseSprays: 0,
      topSprays: 0,
    });
  });

  it('allocates every requested top-lift spray across supported zones', () => {
    for (let count = 0; count <= 6; count += 1) {
      expect(countAllocatedSprays(buildAllocationFromCounts(2, count)).topSprays).toBe(count);
    }
  });

  it('clamps fractional, negative and excessive input to the supported integer range', () => {
    expect(countAllocatedSprays(buildAllocationFromCounts(-2, 20))).toEqual({
      baseSprays: 0,
      topSprays: 6,
    });
    expect(countAllocatedSprays(buildAllocationFromCounts(9.8, 2.9))).toEqual({
      baseSprays: 4,
      topSprays: 2,
    });
  });
});
