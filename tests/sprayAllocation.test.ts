import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { buildAllocationFromCounts, countAllocatedSprays } from '../src/utils/sprayAllocation';

describe('spray role allocation', () => {
  it('preserves zero sprays instead of inventing a minimum spray', () => {
    assert.deepEqual(countAllocatedSprays(buildAllocationFromCounts(0, 0)), {
      baseSprays: 0,
      topSprays: 0,
    });
  });

  it('allocates every requested top-lift spray across supported zones', () => {
    for (let count = 0; count <= 6; count += 1) {
      assert.equal(countAllocatedSprays(buildAllocationFromCounts(2, count)).topSprays, count);
    }
  });

  it('clamps fractional, negative and excessive input to the supported integer range', () => {
    assert.deepEqual(countAllocatedSprays(buildAllocationFromCounts(-2, 20)), {
      baseSprays: 0,
      topSprays: 6,
    });
    assert.deepEqual(countAllocatedSprays(buildAllocationFromCounts(9.8, 2.9)), {
      baseSprays: 4,
      topSprays: 2,
    });
  });
});
