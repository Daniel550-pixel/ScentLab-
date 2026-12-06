/**
 * Structural request validation shared by the Express API and its unit tests.
 * The HTTP body parser separately enforces the total 128 KB request limit.
 */
export function validatePayload(value: unknown, depth = 0): boolean {
  if (depth > 8) return false;
  if (value === null || typeof value === 'boolean') return true;
  if (typeof value === 'number') return Number.isFinite(value);
  if (typeof value === 'string') return value.length <= 20_000;
  if (Array.isArray(value)) {
    return value.length <= 100 && value.every((item) => validatePayload(item, depth + 1));
  }
  if (typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>);
    return entries.length <= 100 &&
      entries.every(([key, item]) => key.length <= 100 && validatePayload(item, depth + 1));
  }
  return false;
}
