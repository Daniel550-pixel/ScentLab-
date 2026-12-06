import { describe, expect, it } from 'bun:test';
import {
  createScentLabBackup,
  restoreScentLabBackup,
  validateScentLabBackup,
  type StorageLike,
} from '../src/utils/backup';

class MemoryStorage implements StorageLike {
  private values = new Map<string, string>();
  failWrites = false;
  get length() { return this.values.size; }
  key(index: number) { return [...this.values.keys()][index] ?? null; }
  getItem(key: string) { return this.values.get(key) ?? null; }
  setItem(key: string, value: string) {
    if (this.failWrites) throw new Error('quota exceeded');
    this.values.set(key, value);
  }
  removeItem(key: string) { this.values.delete(key); }
  entries() { return Object.fromEntries(this.values); }
}

const validBackup = {
  format: 'SCENTLAB_BACKUP',
  version: 1,
  createdAt: '2026-12-06T12:00:00.000Z',
  storage: {
    scentlab_custom_bottles_v2: '[]',
    scentlab_scent_journal_v1: '{}',
  },
};

describe('SCENTLAB backup', () => {
  it('exports all SCENTLAB keys and excludes unrelated browser data', () => {
    const storage = new MemoryStorage();
    storage.setItem('scentlab_scent_journal_v1', '{}');
    storage.setItem('other_application_setting', 'true');
    const backup = createScentLabBackup(storage, validBackup.createdAt);
    expect(Object.keys(backup.storage)).toEqual(['scentlab_scent_journal_v1']);
  });

  it('rejects unsupported versions and malformed JSON before restore', () => {
    expect(() => validateScentLabBackup({ ...validBackup, version: 99 })).toThrow();
    expect(() => validateScentLabBackup({
      ...validBackup,
      storage: { scentlab_custom_bottles_v2: '{broken' },
    })).toThrow();
  });

  it('restores a validated snapshot and removes stale SCENTLAB keys', () => {
    const storage = new MemoryStorage();
    storage.setItem('scentlab_old_key', '1');
    storage.setItem('unrelated_setting', 'keep');
    const count = restoreScentLabBackup(storage, validBackup);
    expect(count).toBe(2);
    expect(storage.getItem('scentlab_old_key')).toBeNull();
    expect(storage.getItem('scentlab_scent_journal_v1')).toBe('{}');
    expect(storage.getItem('unrelated_setting')).toBe('keep');
  });

  it('preserves the previous snapshot when storage rejects writes', () => {
    const storage = new MemoryStorage();
    storage.setItem('scentlab_existing', '{"safe":true}');
    storage.setItem('unrelated_setting', 'keep');
    const before = storage.entries();
    storage.failWrites = true;
    expect(() => restoreScentLabBackup(storage, validBackup)).toThrow();
    storage.failWrites = false;
    expect(storage.entries()).toEqual(before);
  });
});
