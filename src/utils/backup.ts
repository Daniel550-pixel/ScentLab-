export const SCENTLAB_BACKUP_FORMAT = 'SCENTLAB_BACKUP' as const;
export const SCENTLAB_BACKUP_VERSION = 1 as const;
export const SCENTLAB_STORAGE_PREFIX = 'scentlab_';
export const MAX_BACKUP_BYTES = 5 * 1024 * 1024;

export interface StorageLike {
  readonly length: number;
  key(index: number): string | null;
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface ScentLabBackup {
  format: typeof SCENTLAB_BACKUP_FORMAT;
  version: typeof SCENTLAB_BACKUP_VERSION;
  createdAt: string;
  storage: Record<string, string>;
}

function utf8Size(value: string): number {
  return new TextEncoder().encode(value).length;
}

export function createScentLabBackup(
  storage: StorageLike,
  createdAt = new Date().toISOString()
): ScentLabBackup {
  const values: Record<string, string> = {};
  for (let index = 0; index < storage.length; index += 1) {
    const key = storage.key(index);
    if (!key || !key.startsWith(SCENTLAB_STORAGE_PREFIX)) continue;
    const value = storage.getItem(key);
    if (value !== null) values[key] = value;
  }

  const backup: ScentLabBackup = {
    format: SCENTLAB_BACKUP_FORMAT,
    version: SCENTLAB_BACKUP_VERSION,
    createdAt,
    storage: values,
  };
  if (utf8Size(JSON.stringify(backup)) > MAX_BACKUP_BYTES) {
    throw new Error('Back-up overschrijdt de maximale grootte van 5 MB.');
  }
  return backup;
}

export function validateScentLabBackup(input: unknown): ScentLabBackup {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw new Error('Ongeldig back-upbestand: object verwacht.');
  }

  const candidate = input as Record<string, unknown>;
  if (
    candidate.format !== SCENTLAB_BACKUP_FORMAT ||
    candidate.version !== SCENTLAB_BACKUP_VERSION ||
    typeof candidate.createdAt !== 'string' ||
    !Number.isFinite(Date.parse(candidate.createdAt)) ||
    !candidate.storage ||
    typeof candidate.storage !== 'object' ||
    Array.isArray(candidate.storage)
  ) {
    throw new Error('Niet-ondersteund of ongeldig SCENTLAB-back-upformaat.');
  }

  const entries = Object.entries(candidate.storage as Record<string, unknown>);
  if (entries.length > 100) throw new Error('Back-up bevat te veel opslagvelden.');

  const storage: Record<string, string> = {};
  for (const [key, value] of entries) {
    if (
      !key.startsWith(SCENTLAB_STORAGE_PREFIX) ||
      key.length > 160 ||
      typeof value !== 'string'
    ) {
      throw new Error('Back-up bevat een ongeldig opslagveld.');
    }
    try {
      JSON.parse(value);
    } catch {
      throw new Error(`Ongeldige JSON-data in back-upveld: ${key}`);
    }
    storage[key] = value;
  }

  const validated: ScentLabBackup = {
    format: SCENTLAB_BACKUP_FORMAT,
    version: SCENTLAB_BACKUP_VERSION,
    createdAt: candidate.createdAt,
    storage,
  };
  if (utf8Size(JSON.stringify(validated)) > MAX_BACKUP_BYTES) {
    throw new Error('Back-up overschrijdt de maximale grootte van 5 MB.');
  }
  return validated;
}

/**
 * Validates the complete backup before touching current data. Existing SCENTLAB
 * keys are restored if the browser rejects any write during the import.
 */
export function restoreScentLabBackup(storage: StorageLike, input: unknown): number {
  const backup = validateScentLabBackup(input);
  const previous: Record<string, string> = {};

  for (let index = 0; index < storage.length; index += 1) {
    const key = storage.key(index);
    if (!key || !key.startsWith(SCENTLAB_STORAGE_PREFIX)) continue;
    const value = storage.getItem(key);
    if (value !== null) previous[key] = value;
  }

  try {
    Object.keys(previous).forEach((key) => storage.removeItem(key));
    Object.entries(backup.storage).forEach(([key, value]) => storage.setItem(key, value));
  } catch (error) {
    try {
      for (let index = storage.length - 1; index >= 0; index -= 1) {
        const key = storage.key(index);
        if (key?.startsWith(SCENTLAB_STORAGE_PREFIX)) storage.removeItem(key);
      }
      Object.entries(previous).forEach(([key, value]) => storage.setItem(key, value));
    } catch {
      throw new Error('Import mislukt en automatisch herstel van lokale data kon niet volledig worden uitgevoerd.');
    }
    throw error instanceof Error ? error : new Error('Import mislukt; bestaande data is hersteld.');
  }

  return Object.keys(backup.storage).length;
}
