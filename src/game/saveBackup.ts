import { createDefaultProgress, migrateProgress, PROGRESS_STORAGE_KEY } from './storage';
import { FREE_LAYOUTS_STORAGE_KEY, parseAndValidateFreeLayouts, type KeyValueStorageAdapter } from './freePlacementStorage';
import { ROOM_TEMPLATES_KEY, parseSavedRoomTemplates } from './roomTemplates';
import { FURNITURE_PREFERENCES_KEY, parseFurniturePreferences } from './furniturePreferences';
import type { PersistedProgress } from './types';

const EXTRA_KEYS = [FREE_LAYOUTS_STORAGE_KEY, ROOM_TEMPLATES_KEY, FURNITURE_PREFERENCES_KEY] as const;
export const MAX_BACKUP_BYTES = 5 * 1024 * 1024;
interface Backup { format: 'tile-style-backup'; version: 1; progress: PersistedProgress; extras: Record<string, string | null> }

export function createSaveBackup(progress: PersistedProgress, storage: KeyValueStorageAdapter): string {
  return JSON.stringify({ format: 'tile-style-backup', version: 1, progress,
    extras: Object.fromEntries(EXTRA_KEYS.map((key) => [key, storage.getItem(key)])) } satisfies Backup, null, 2);
}

export function parseSaveBackup(raw: string): Backup | null {
  if (new TextEncoder().encode(raw).length > MAX_BACKUP_BYTES) return null;
  try {
    const value = JSON.parse(raw) as Partial<Backup> | null;
    if (!value || value.format !== 'tile-style-backup' || value.version !== 1 || !value.progress ||
        typeof value.progress.version !== 'number' || value.progress.version > createDefaultProgress().version ||
        !value.progress.normal || !value.progress.timeAttack || !value.extras || typeof value.extras !== 'object') return null;
    const extras: Record<string, string | null> = {};
    for (const key of EXTRA_KEYS) {
      const entry = value.extras[key];
      if (entry !== null && typeof entry !== 'string') return null;
      if (entry !== null) {
        if (key === FREE_LAYOUTS_STORAGE_KEY && !parseAndValidateFreeLayouts(entry).ok) return null;
        if (key === ROOM_TEMPLATES_KEY) {
          const parsed: unknown = JSON.parse(entry);
          if (!Array.isArray(parsed) || parseSavedRoomTemplates(entry).length !== parsed.length) return null;
        }
        if (key === FURNITURE_PREFERENCES_KEY) {
          const parsed: unknown = JSON.parse(entry);
          if (!parsed || typeof parsed !== 'object') return null;
          parseFurniturePreferences(entry);
        }
      }
      extras[key] = entry;
    }
    return { format: 'tile-style-backup', version: 1, progress: migrateProgress(value.progress), extras };
  } catch { return null; }
}

/** Restore the complete bundle, rolling back previous values if a write fails. */
export function restoreSaveBackup(backup: Backup, storage: KeyValueStorageAdapter): boolean {
  const keys = [PROGRESS_STORAGE_KEY, ...EXTRA_KEYS];
  const previous = new Map<string, string | null>();
  try {
    for (const key of keys) previous.set(key, storage.getItem(key));
    for (const key of keys) {
      const value = key === PROGRESS_STORAGE_KEY ? JSON.stringify(backup.progress) : backup.extras[key];
      if (value === null) storage.removeItem(key); else storage.setItem(key, value);
    }
    return true;
  } catch {
    for (const [key, value] of previous) {
      try { if (value === null) storage.removeItem(key); else storage.setItem(key, value); } catch { /* Storage may be unavailable. */ }
    }
    return false;
  }
}
