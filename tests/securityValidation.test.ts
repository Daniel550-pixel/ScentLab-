import { describe, expect, it } from 'bun:test';
import { validatePayload } from '../server/security';

describe('API payload validation', () => {
  it('accepts JSON primitives and bounded nested data', () => {
    expect(validatePayload(null)).toBe(true);
    expect(validatePayload({ base: { house: 'Afnan', notes: ['oud', 'amber'] } })).toBe(true);
  });

  it('rejects excessive nesting, arrays, object entries, keys and strings', () => {
    let nested: unknown = 'deep';
    for (let i = 0; i < 10; i += 1) nested = [nested];
    expect(validatePayload(nested)).toBe(false);
    expect(validatePayload(Array.from({ length: 101 }, () => 'x'))).toBe(false);
    expect(validatePayload(Object.fromEntries(Array.from({ length: 101 }, (_, i) => [String(i), i])))).toBe(false);
    expect(validatePayload({ ['x'.repeat(101)]: true })).toBe(false);
    expect(validatePayload('x'.repeat(20_001))).toBe(false);
  });

  it('rejects non-finite numeric values and executable/non-JSON values', () => {
    expect(validatePayload(Number.NaN)).toBe(false);
    expect(validatePayload(Number.POSITIVE_INFINITY)).toBe(false);
    expect(validatePayload(() => 'not JSON')).toBe(false);
    expect(validatePayload(Symbol('invalid'))).toBe(false);
  });
});
