/**
 * Coordinated full-game reset helper synchronizing legacy Match-3/estate progression
 * (`tile_and_style_progress_v1`) and Free Design layouts (`tile_and_style_free_layouts_v1`).
 *
 * Pure TS — uses existing storage APIs (`resetFreeLayoutsData`, `tryClearProgress`) and
 * injectable storage adapters so every failure mode and rollback path is testable in Node.
 */

import {
  FREE_LAYOUTS_STORAGE_KEY,
  getDefaultBrowserStorage,
  resetFreeLayoutsData,
  type FreePlacementStorageError,
  type KeyValueStorageAdapter,
} from './freePlacementStorage';
import { tryClearProgress } from './storage';
import { FURNITURE_PREFERENCES_KEY } from './furniturePreferences';
import { ROOM_TEMPLATES_KEY } from './roomTemplates';
import type { Language, PersistedProgress } from './types';

export interface FullGameResetOptions {
  preserveLanguage?: Language;
  /** Optional custom storage adapter; defaults to guarded browser `localStorage`. */
  storage?: KeyValueStorageAdapter | null;
  /** Forwarded to `resetFreeLayoutsData()`; defaults to `false`. */
  allowDeleteUnsupportedVersion?: boolean;
}

export type FullGameResetResult =
  | {
      ok: true;
      freshProgress: PersistedProgress;
      freeLayoutsRemoved: boolean;
    }
  | {
      ok: false;
      stage: 'free_layouts' | 'main_progress';
      errorCode: string;
      errorMessage: string;
      freeError?: FreePlacementStorageError;
      rolledBackFreeLayouts?: boolean;
    };

export function executeFullGameReset(options?: FullGameResetOptions): FullGameResetResult {
  const storage =
    options && 'storage' in options ? (options.storage ?? null) : getDefaultBrowserStorage();

  let rawFreeBeforeReset: string | null = null;
  const extraData = new Map<string, string>();
  const removedExtras: string[] = [];
  const restore = (key: string, value: string | null) => {
    if (!storage || value === null) return false;
    try { storage.setItem(key, value); return true; } catch { return false; }
  };
  if (storage) {
    try {
      rawFreeBeforeReset = storage.getItem(FREE_LAYOUTS_STORAGE_KEY);
    } catch {
      // Let `resetFreeLayoutsData` classify and report read failure consistently.
    }
    try {
      for (const key of [ROOM_TEMPLATES_KEY, FURNITURE_PREFERENCES_KEY]) {
        const value = storage.getItem(key);
        if (value !== null) extraData.set(key, value);
      }
    } catch {
      return { ok: false, stage: 'free_layouts', errorCode: 'ROOM_DATA_READ_FAILED', errorMessage: 'Could not read room design data.' };
    }
  }

  const freeResult = resetFreeLayoutsData({
    storage,
    allowDeleteUnsupportedVersion: options?.allowDeleteUnsupportedVersion,
  });

  if (!freeResult.ok) {
    return {
      ok: false,
      stage: 'free_layouts',
      errorCode: freeResult.error?.code ?? 'FREE_LAYOUTS_RESET_FAILED',
      errorMessage:
        freeResult.error?.message ?? 'Could not reset Free Design layouts in storage.',
      freeError: freeResult.error,
    };
  }

  if (storage) {
    try {
      for (const key of extraData.keys()) {
        storage.removeItem(key);
        removedExtras.push(key);
      }
    } catch {
      for (const key of removedExtras) restore(key, extraData.get(key) ?? null);
      if (freeResult.removed) restore(FREE_LAYOUTS_STORAGE_KEY, rawFreeBeforeReset);
      return { ok: false, stage: 'free_layouts', errorCode: 'ROOM_DATA_RESET_FAILED', errorMessage: 'Could not reset room design preferences and templates.' };
    }
  }

  const mainResult = tryClearProgress(options?.preserveLanguage, storage);
  if (!mainResult.ok) {
    for (const key of removedExtras) restore(key, extraData.get(key) ?? null);
    let rolledBackFreeLayouts = false;
    if (freeResult.removed && rawFreeBeforeReset !== null && storage) {
      try {
        storage.setItem(FREE_LAYOUTS_STORAGE_KEY, rawFreeBeforeReset);
        rolledBackFreeLayouts = true;
      } catch {
        rolledBackFreeLayouts = false;
      }
    }
    return {
      ok: false,
      stage: 'main_progress',
      errorCode: 'MAIN_PROGRESS_RESET_FAILED',
      errorMessage: mainResult.error,
      rolledBackFreeLayouts,
    };
  }

  return {
    ok: true,
    freshProgress: mainResult.progress,
    freeLayoutsRemoved: freeResult.removed,
  };
}
