import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { validatePayload } from '../server/security';

describe('API payload validation', () => {
  it('accepts JSON primitives and bounded nested data', () => {
    assert.equal(validatePayload(null), true);
    assert.equal(validatePayload({ base: { house: 'Afnan', notes: ['oud', 'amber'] } }), true);
  });

  it('rejects excessive nesting, arrays, object entries, keys and strings', () => {
    let nested: unknown = 'deep';
    for (let i = 0; i < 10; i += 1) nested = [nested];
    assert.equal(validatePayload(nested), false);
    assert.equal(validatePayload(Array.from({ length: 101 }, () => 'x')), false);
    assert.equal(validatePayload(Object.fromEntries(Array.from({ length: 101 }, (_, i) => [String(i), i]))), false);
    assert.equal(validatePayload({ ['x'.repeat(101)]: true }), false);
    assert.equal(validatePayload('x'.repeat(20_001)), false);
  });

  it('rejects non-finite numeric values and executable/non-JSON values', () => {
    assert.equal(validatePayload(Number.NaN), false);
    assert.equal(validatePayload(Number.POSITIVE_INFINITY), false);
    assert.equal(validatePayload(() => 'not JSON'), false);
    assert.equal(validatePayload(Symbol('invalid')), false);
  });
});
