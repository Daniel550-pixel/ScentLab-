import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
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
    assert.deepEqual(Object.keys(backup.storage), ['scentlab_scent_journal_v1']);
  });

  it('rejects unsupported versions and malformed JSON before restore', () => {
    assert.throws(() => validateScentLabBackup({ ...validBackup, version: 99 }));
    assert.throws(() => validateScentLabBackup({
      ...validBackup,
      storage: { scentlab_custom_bottles_v2: '{broken' },
    }));
  });

  it('restores a validated snapshot and removes stale SCENTLAB keys', () => {
    const storage = new MemoryStorage();
    storage.setItem('scentlab_old_key', '1');
    storage.setItem('unrelated_setting', 'keep');
    const count = restoreScentLabBackup(storage, validBackup);
    assert.equal(count, 2);
    assert.equal(storage.getItem('scentlab_old_key'), null);
    assert.equal(storage.getItem('scentlab_scent_journal_v1'), '{}');
    assert.equal(storage.getItem('unrelated_setting'), 'keep');
  });

  it('preserves the previous snapshot when storage rejects writes', () => {
    const storage = new MemoryStorage();
    storage.setItem('scentlab_existing', '{"safe":true}');
    storage.setItem('unrelated_setting', 'keep');
    const before = storage.entries();
    storage.failWrites = true;
    assert.throws(() => restoreScentLabBackup(storage, validBackup));
    storage.failWrites = false;
    assert.deepEqual(storage.entries(), before);
  });
});
