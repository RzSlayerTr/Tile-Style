/**
 * Isolated, versioned persistence layer for Tile & Style's Free-Placement Home Design system.
 *
 * Strictly independent from the legacy game progression save (`tile_and_style_progress_v1`).
 * Never imports `src/game/storage.ts`, React, or Vite, and guards all browser global access
 * so every operation remains deterministically testable in Node via an injectable adapter.
 */

import {
  validateRoomLayout,
  type PlacementOptions,
  type ValidationIssue,
} from './freePlacementEngine';
import type { PlacedFurnitureInstance, RoomLayoutState } from './freePlacementTypes';
import { validFinishIndex } from './freeRoomFinishes';
import { isFurnitureTone } from './furnitureTones';

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

/** Dedicated storage key for free-placement room layouts (isolated from legacy progress). */
export const FREE_LAYOUTS_STORAGE_KEY = 'tile_and_style_free_layouts_v1';

/** Currently supported schema version for free-placement storage payloads. */
export const FREE_LAYOUTS_SCHEMA_VERSION = 1;

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

/** Minimal persisted envelope for all player-designed free-placement rooms. */
export interface FreeLayoutsEnvelopeV1 {
  schemaVersion: typeof FREE_LAYOUTS_SCHEMA_VERSION;
  updatedAt: number;
  /** Stored as an array so duplicate `roomId` entries remain detectable during validation. */
  rooms: RoomLayoutState[];
}

/** Injectable key-value storage contract mirroring the subset of Web Storage used here. */
export interface KeyValueStorageAdapter {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface FreePlacementStorageOptions {
  /** Custom storage backend; defaults to guarded `globalThis.localStorage`. */
  storage?: KeyValueStorageAdapter | null;
  /** Deterministic clock override for `updatedAt` timestamps. */
  now?: () => number;
  /** Optional spatial validation rules forwarded to `validateRoomLayout()`. */
  placementOptions?: PlacementOptions;
}

export interface ResetFreeLayoutsOptions extends FreePlacementStorageOptions {
  /**
   * Explicitly allow deleting an unreadable or future-version payload.
   * Defaults to `false` so unknown future schema data is preserved by default.
   */
  allowDeleteUnsupportedVersion?: boolean;
}

export type FreePlacementStorageErrorCode =
  | 'STORAGE_UNAVAILABLE'
  | 'STORAGE_READ_FAILED'
  | 'STORAGE_WRITE_FAILED'
  | 'STORAGE_QUOTA_EXCEEDED'
  | 'STORAGE_REMOVE_FAILED'
  | 'MALFORMED_JSON'
  | 'INVALID_ENVELOPE'
  | 'UNSUPPORTED_OLDER_VERSION'
  | 'UNSUPPORTED_FUTURE_VERSION'
  | 'DUPLICATE_ROOM_ID'
  | 'INVALID_ROOM_ID'
  | 'INVALID_LAYOUT'
  | 'ROOM_NOT_FOUND';

export interface FreePlacementStorageError {
  code: FreePlacementStorageErrorCode;
  message: string;
  foundVersion?: number;
  supportedVersion?: number;
  roomId?: string;
  layoutErrors?: ValidationIssue[];
}

export interface HasSavedFreeLayoutsResult {
  ok: boolean;
  exists: boolean;
  error?: FreePlacementStorageError;
}

export interface LoadAllFreeLayoutsResult {
  ok: boolean;
  exists: boolean;
  envelope?: FreeLayoutsEnvelopeV1;
  rooms: RoomLayoutState[];
  error?: FreePlacementStorageError;
}

export interface LoadFreeRoomLayoutResult {
  ok: boolean;
  found: boolean;
  layout: RoomLayoutState | null;
  error?: FreePlacementStorageError;
}

export interface SaveFreeRoomLayoutResult {
  ok: boolean;
  layout?: RoomLayoutState;
  envelope?: FreeLayoutsEnvelopeV1;
  isUpdate: boolean;
  error?: FreePlacementStorageError;
}

export interface DeleteFreeRoomLayoutResult {
  ok: boolean;
  deleted: boolean;
  removedLayout?: RoomLayoutState;
  envelope?: FreeLayoutsEnvelopeV1;
  error?: FreePlacementStorageError;
}

export interface ResetFreeLayoutsResult {
  ok: boolean;
  removed: boolean;
  error?: FreePlacementStorageError;
}

// ---------------------------------------------------------------------------
// Storage Adapters
// ---------------------------------------------------------------------------

/**
 * Safely resolve the browser's `localStorage` without throwing in Node, SSR,
 * or restricted iframe/privacy contexts. Returns `null` when unavailable.
 */
export function getDefaultBrowserStorage(): KeyValueStorageAdapter | null {
  try {
    const candidate = (globalThis as { localStorage?: unknown }).localStorage;
    if (!candidate || typeof candidate !== 'object') return null;
    const store = candidate as Partial<KeyValueStorageAdapter>;
    if (
      typeof store.getItem !== 'function' ||
      typeof store.setItem !== 'function' ||
      typeof store.removeItem !== 'function'
    ) {
      return null;
    }
    return store as KeyValueStorageAdapter;
  } catch {
    return null;
  }
}

/**
 * Pure in-memory adapter intended for deterministic Node tests without browser globals.
 */
export function createMemoryStorageAdapter(
  initial?: Readonly<Record<string, string>>
): KeyValueStorageAdapter {
  const data = new Map<string, string>(initial ? Object.entries(initial) : undefined);
  return {
    getItem(key: string): string | null {
      return data.has(key) ? (data.get(key) ?? null) : null;
    },
    setItem(key: string, value: string): void {
      data.set(key, value);
    },
    removeItem(key: string): void {
      data.delete(key);
    },
  };
}

// ---------------------------------------------------------------------------
// Internal Helpers
// ---------------------------------------------------------------------------

function resolveStorage(options?: FreePlacementStorageOptions): KeyValueStorageAdapter | null {
  if (options && 'storage' in options) {
    return options.storage ?? null;
  }
  return getDefaultBrowserStorage();
}

function getNow(options?: FreePlacementStorageOptions): number {
  const value = options?.now ? options.now() : Date.now();
  return Number.isFinite(value) ? value : 0;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function isQuotaExceededError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const e = err as { name?: unknown; code?: unknown; message?: unknown };
  if (e.name === 'QuotaExceededError' || e.name === 'NS_ERROR_DOM_QUOTA_REACHED') {
    return true;
  }
  if (e.code === 22 || e.code === 1014) {
    return true;
  }
  if (typeof e.message === 'string' && /quota/i.test(e.message)) {
    return true;
  }
  return false;
}

function formatErrorMessage(err: unknown, fallback: string): string {
  if (err instanceof Error && err.message.trim().length > 0) {
    return err.message;
  }
  return fallback;
}

function isValidRoomId(roomId: unknown): roomId is string {
  return typeof roomId === 'string' && roomId.trim().length > 0;
}

/**
 * Copy only canonical `PlacedFurnitureInstance` fields so catalog definitions or
 * transient UI metadata are never persisted into storage.
 */
function cloneCanonicalInstance(item: PlacedFurnitureInstance): PlacedFurnitureInstance {
  const cloned: PlacedFurnitureInstance = {
    instanceId: item.instanceId,
    assetId: item.assetId,
    direction: item.direction,
    x: item.x,
    z: item.z,
    addedAt: item.addedAt,
  };
  if (item.elevation !== undefined) {
    cloned.elevation = item.elevation;
  }
  if (item.parentInstanceId !== undefined) {
    cloned.parentInstanceId = item.parentInstanceId;
  }
  if (isFurnitureTone(item.tone)) cloned.tone = item.tone;
  return cloned;
}

/** Deep-clone only canonical `RoomLayoutState` fields (immutable isolation). */
function cloneCanonicalRoomLayout(layout: RoomLayoutState): RoomLayoutState {
  return {
    roomId: layout.roomId,
    gridCols: layout.gridCols,
    gridRows: layout.gridRows,
    items: layout.items.map(cloneCanonicalInstance),
    ...(layout.surfaces ? { surfaces: {
      wall: validFinishIndex(layout.surfaces.wall, 'wall'),
      floor: validFinishIndex(layout.surfaces.floor, 'floor'),
    } } : {}),
    updatedAt: layout.updatedAt,
  };
}

function createEmptyEnvelope(updatedAt = 0): FreeLayoutsEnvelopeV1 {
  return {
    schemaVersion: FREE_LAYOUTS_SCHEMA_VERSION,
    updatedAt,
    rooms: [],
  };
}

function readRawPayload(
  storage: KeyValueStorageAdapter
): { ok: true; raw: string | null } | { ok: false; error: FreePlacementStorageError } {
  try {
    return { ok: true, raw: storage.getItem(FREE_LAYOUTS_STORAGE_KEY) };
  } catch (err) {
    return {
      ok: false,
      error: {
        code: 'STORAGE_READ_FAILED',
        message: formatErrorMessage(err, 'Failed to read free-placement layouts from storage.'),
      },
    };
  }
}

function writeEnvelope(
  storage: KeyValueStorageAdapter,
  envelope: FreeLayoutsEnvelopeV1
): { ok: true } | { ok: false; error: FreePlacementStorageError } {
  try {
    storage.setItem(FREE_LAYOUTS_STORAGE_KEY, JSON.stringify(envelope));
    return { ok: true };
  } catch (err) {
    if (isQuotaExceededError(err)) {
      return {
        ok: false,
        error: {
          code: 'STORAGE_QUOTA_EXCEEDED',
          message: formatErrorMessage(err, 'Storage quota exceeded while saving free-placement layouts.'),
        },
      };
    }
    return {
      ok: false,
      error: {
        code: 'STORAGE_WRITE_FAILED',
        message: formatErrorMessage(err, 'Failed to write free-placement layouts to storage.'),
      },
    };
  }
}

function validateRoomMetadata(room: RoomLayoutState): FreePlacementStorageError | null {
  if (!isValidRoomId(room.roomId)) {
    return {
      code: 'INVALID_ROOM_ID',
      message: 'Room layout must include a non-empty string roomId.',
    };
  }
  if (typeof room.updatedAt !== 'number' || !Number.isFinite(room.updatedAt)) {
    return {
      code: 'INVALID_LAYOUT',
      roomId: room.roomId,
      message: `Room "${room.roomId}" has a non-finite updatedAt timestamp.`,
    };
  }
  for (const item of room.items) {
    if (!item || typeof item !== 'object') {
      return {
        code: 'INVALID_LAYOUT',
        roomId: room.roomId,
        message: `Room "${room.roomId}" contains a malformed furniture item entry.`,
      };
    }
    if (item.tone !== undefined && !isFurnitureTone(item.tone)) {
      return { code: 'INVALID_LAYOUT', roomId: room.roomId, message: 'Invalid furniture tone.' };
    }
    if (typeof item.addedAt !== 'number' || !Number.isFinite(item.addedAt)) {
      return {
        code: 'INVALID_LAYOUT',
        roomId: room.roomId,
        message: `Item "${String(item.instanceId)}" in room "${room.roomId}" has a non-finite addedAt timestamp.`,
      };
    }
  }
  return null;
}

// ---------------------------------------------------------------------------
// Parsing & Validation
// ---------------------------------------------------------------------------

/**
 * Parse and strictly validate a raw JSON string representing a free-placement save payload.
 * Rejects malformed JSON, unsupported older/newer schema versions, duplicate room IDs,
 * and any spatial/catalog validation failure reported by `validateRoomLayout()`.
 */
export function parseAndValidateFreeLayouts(
  raw: string,
  options?: Pick<FreePlacementStorageOptions, 'placementOptions'>
): { ok: true; envelope: FreeLayoutsEnvelopeV1 } | { ok: false; error: FreePlacementStorageError } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch (err) {
    return {
      ok: false,
      error: {
        code: 'MALFORMED_JSON',
        message: formatErrorMessage(err, 'Stored free-placement data is malformed JSON.'),
      },
    };
  }

  if (!isPlainObject(parsed)) {
    return {
      ok: false,
      error: {
        code: 'INVALID_ENVELOPE',
        message: 'Stored free-placement payload must be a JSON object.',
      },
    };
  }

  const version = parsed.schemaVersion;
  if (typeof version !== 'number' || !Number.isInteger(version)) {
    return {
      ok: false,
      error: {
        code: 'INVALID_ENVELOPE',
        message: 'Stored free-placement payload is missing an integer schemaVersion.',
      },
    };
  }

  if (version < FREE_LAYOUTS_SCHEMA_VERSION) {
    return {
      ok: false,
      error: {
        code: 'UNSUPPORTED_OLDER_VERSION',
        foundVersion: version,
        supportedVersion: FREE_LAYOUTS_SCHEMA_VERSION,
        message: `Stored schema version ${version} is older than supported version ${FREE_LAYOUTS_SCHEMA_VERSION}.`,
      },
    };
  }

  if (version > FREE_LAYOUTS_SCHEMA_VERSION) {
    return {
      ok: false,
      error: {
        code: 'UNSUPPORTED_FUTURE_VERSION',
        foundVersion: version,
        supportedVersion: FREE_LAYOUTS_SCHEMA_VERSION,
        message: `Stored schema version ${version} is newer than supported version ${FREE_LAYOUTS_SCHEMA_VERSION}; refusing to overwrite or downgrade.`,
      },
    };
  }

  if (typeof parsed.updatedAt !== 'number' || !Number.isFinite(parsed.updatedAt)) {
    return {
      ok: false,
      error: {
        code: 'INVALID_ENVELOPE',
        message: 'Stored free-placement payload has a non-finite updatedAt value.',
      },
    };
  }

  if (!Array.isArray(parsed.rooms)) {
    return {
      ok: false,
      error: {
        code: 'INVALID_ENVELOPE',
        message: 'Stored free-placement payload rooms field must be an array.',
      },
    };
  }

  const seenRoomIds = new Set<string>();
  const validatedRooms: RoomLayoutState[] = [];

  for (const entry of parsed.rooms) {
    if (!isPlainObject(entry)) {
      return {
        ok: false,
        error: {
          code: 'INVALID_LAYOUT',
          message: 'Room layout entry must be a JSON object.',
        },
      };
    }

    const roomId = entry.roomId;
    if (!isValidRoomId(roomId)) {
      return {
        ok: false,
        error: {
          code: 'INVALID_ROOM_ID',
          message: 'Room layout entry must have a non-empty string roomId.',
        },
      };
    }

    if (seenRoomIds.has(roomId)) {
      return {
        ok: false,
        error: {
          code: 'DUPLICATE_ROOM_ID',
          roomId,
          message: `Duplicate roomId "${roomId}" found in free-placement storage.`,
        },
      };
    }
    seenRoomIds.add(roomId);

    const layoutCheck = validateRoomLayout(entry, options?.placementOptions);
    if (!layoutCheck.valid) {
      return {
        ok: false,
        error: {
          code: 'INVALID_LAYOUT',
          roomId,
          layoutErrors: layoutCheck.errors,
          message: `Room layout "${roomId}" failed validation (${layoutCheck.errors.length} issue(s)).`,
        },
      };
    }

    const typedEntry = entry as unknown as RoomLayoutState;
    const metaErr = validateRoomMetadata(typedEntry);
    if (metaErr) {
      return { ok: false, error: metaErr };
    }

    validatedRooms.push(cloneCanonicalRoomLayout(typedEntry));
  }

  return {
    ok: true,
    envelope: {
      schemaVersion: FREE_LAYOUTS_SCHEMA_VERSION,
      updatedAt: parsed.updatedAt,
      rooms: validatedRooms,
    },
  };
}

// ---------------------------------------------------------------------------
// Public Persistence Operations
// ---------------------------------------------------------------------------

/** Check whether any raw payload exists under `FREE_LAYOUTS_STORAGE_KEY`. */
export function hasSavedFreeLayouts(
  options?: FreePlacementStorageOptions
): HasSavedFreeLayoutsResult {
  const storage = resolveStorage(options);
  if (!storage) {
    return {
      ok: false,
      exists: false,
      error: {
        code: 'STORAGE_UNAVAILABLE',
        message: 'Browser storage is unavailable.',
      },
    };
  }

  const read = readRawPayload(storage);
  if (!read.ok) {
    return { ok: false, exists: false, error: read.error };
  }
  return { ok: true, exists: read.raw !== null };
}

/**
 * Load and validate all stored free-placement room layouts.
 * Returns an empty collection (`exists: false`) when no key is stored.
 * Never alters or clears invalid, corrupt, or unsupported-version data.
 */
export function loadAllFreeLayouts(
  options?: FreePlacementStorageOptions
): LoadAllFreeLayoutsResult {
  const storage = resolveStorage(options);
  if (!storage) {
    return {
      ok: false,
      exists: false,
      rooms: [],
      error: {
        code: 'STORAGE_UNAVAILABLE',
        message: 'Browser storage is unavailable.',
      },
    };
  }

  const read = readRawPayload(storage);
  if (!read.ok) {
    return { ok: false, exists: false, rooms: [], error: read.error };
  }

  if (read.raw === null) {
    const empty = createEmptyEnvelope(0);
    return {
      ok: true,
      exists: false,
      envelope: empty,
      rooms: [],
    };
  }

  const validated = parseAndValidateFreeLayouts(read.raw, options);
  if (!validated.ok) {
    return {
      ok: false,
      exists: true,
      rooms: [],
      error: validated.error,
    };
  }

  return {
    ok: true,
    exists: true,
    envelope: validated.envelope,
    rooms: validated.envelope.rooms.map(cloneCanonicalRoomLayout),
  };
}

/** Load one specific room layout by `roomId`. Distinguishes missing room from corrupt data. */
export function loadFreeRoomLayout(
  roomId: string,
  options?: FreePlacementStorageOptions
): LoadFreeRoomLayoutResult {
  if (!isValidRoomId(roomId)) {
    return {
      ok: false,
      found: false,
      layout: null,
      error: {
        code: 'INVALID_ROOM_ID',
        message: 'Room ID must be a non-empty string.',
      },
    };
  }

  const all = loadAllFreeLayouts(options);
  if (!all.ok) {
    return {
      ok: false,
      found: false,
      layout: null,
      error: all.error,
    };
  }

  const match = all.rooms.find((r) => r.roomId === roomId);
  if (!match) {
    return { ok: true, found: false, layout: null };
  }

  return {
    ok: true,
    found: true,
    layout: cloneCanonicalRoomLayout(match),
  };
}

/**
 * Validate and save or update a single room layout immutably.
 * - Rejects invalid incoming layouts before reading or writing storage.
 * - Refuses to overwrite corrupt, unreadable, older-unsupported, or future-version data.
 * - Handles quota and write errors cleanly without mutating existing stored data.
 */
export function saveFreeRoomLayout(
  layout: RoomLayoutState,
  options?: FreePlacementStorageOptions
): SaveFreeRoomLayoutResult {
  if (!layout || typeof layout !== 'object') {
    return {
      ok: false,
      isUpdate: false,
      error: {
        code: 'INVALID_LAYOUT',
        message: 'Incoming room layout must be a non-null object.',
      },
    };
  }

  if (!isValidRoomId(layout.roomId)) {
    return {
      ok: false,
      isUpdate: false,
      error: {
        code: 'INVALID_ROOM_ID',
        message: 'Incoming room layout must have a non-empty string roomId.',
      },
    };
  }

  const layoutCheck = validateRoomLayout(layout, options?.placementOptions);
  if (!layoutCheck.valid) {
    return {
      ok: false,
      isUpdate: false,
      error: {
        code: 'INVALID_LAYOUT',
        roomId: layout.roomId,
        layoutErrors: layoutCheck.errors,
        message: `Incoming room layout "${layout.roomId}" failed validation (${layoutCheck.errors.length} issue(s)).`,
      },
    };
  }

  const metaErr = validateRoomMetadata(layout);
  if (metaErr) {
    return { ok: false, isUpdate: false, error: metaErr };
  }

  const storage = resolveStorage(options);
  if (!storage) {
    return {
      ok: false,
      isUpdate: false,
      error: {
        code: 'STORAGE_UNAVAILABLE',
        message: 'Browser storage is unavailable.',
      },
    };
  }

  const existing = loadAllFreeLayouts(options);
  if (!existing.ok) {
    return {
      ok: false,
      isUpdate: false,
      error: existing.error,
    };
  }

  const canonical = cloneCanonicalRoomLayout(layout);
  const existingRooms = existing.envelope?.rooms ?? [];
  const existingIdx = existingRooms.findIndex((r) => r.roomId === canonical.roomId);
  const isUpdate = existingIdx >= 0;

  const nextRooms = isUpdate
    ? existingRooms.map((r, idx) => (idx === existingIdx ? canonical : cloneCanonicalRoomLayout(r)))
    : [...existingRooms.map(cloneCanonicalRoomLayout), canonical];

  const nextEnvelope: FreeLayoutsEnvelopeV1 = {
    schemaVersion: FREE_LAYOUTS_SCHEMA_VERSION,
    updatedAt: getNow(options),
    rooms: nextRooms,
  };

  const write = writeEnvelope(storage, nextEnvelope);
  if (!write.ok) {
    return {
      ok: false,
      isUpdate,
      error: write.error,
    };
  }

  return {
    ok: true,
    layout: cloneCanonicalRoomLayout(canonical),
    envelope: {
      ...nextEnvelope,
      rooms: nextEnvelope.rooms.map(cloneCanonicalRoomLayout),
    },
    isUpdate,
  };
}

/**
 * Delete a single room layout without affecting other saved rooms.
 * Refuses to modify corrupt or unsupported-version payloads.
 */
export function deleteFreeRoomLayout(
  roomId: string,
  options?: FreePlacementStorageOptions
): DeleteFreeRoomLayoutResult {
  if (!isValidRoomId(roomId)) {
    return {
      ok: false,
      deleted: false,
      error: {
        code: 'INVALID_ROOM_ID',
        message: 'Room ID must be a non-empty string.',
      },
    };
  }

  const storage = resolveStorage(options);
  if (!storage) {
    return {
      ok: false,
      deleted: false,
      error: {
        code: 'STORAGE_UNAVAILABLE',
        message: 'Browser storage is unavailable.',
      },
    };
  }

  const existing = loadAllFreeLayouts(options);
  if (!existing.ok) {
    return {
      ok: false,
      deleted: false,
      error: existing.error,
    };
  }

  const existingRooms = existing.envelope?.rooms ?? [];
  const target = existingRooms.find((r) => r.roomId === roomId);
  if (!target) {
    return {
      ok: false,
      deleted: false,
      error: {
        code: 'ROOM_NOT_FOUND',
        roomId,
        message: `No saved free-placement layout found for room "${roomId}".`,
      },
    };
  }

  const nextEnvelope: FreeLayoutsEnvelopeV1 = {
    schemaVersion: FREE_LAYOUTS_SCHEMA_VERSION,
    updatedAt: getNow(options),
    rooms: existingRooms.filter((r) => r.roomId !== roomId).map(cloneCanonicalRoomLayout),
  };

  const write = writeEnvelope(storage, nextEnvelope);
  if (!write.ok) {
    return {
      ok: false,
      deleted: false,
      error: write.error,
    };
  }

  return {
    ok: true,
    deleted: true,
    removedLayout: cloneCanonicalRoomLayout(target),
    envelope: {
      ...nextEnvelope,
      rooms: nextEnvelope.rooms.map(cloneCanonicalRoomLayout),
    },
  };
}

/**
 * Remove ONLY the free-placement storage key (`tile_and_style_free_layouts_v1`).
 * Never touches legacy game progress (`tile_and_style_progress_v1`).
 * By default, refuses to delete an unsupported future schema payload unless explicitly forced.
 */
export function resetFreeLayoutsData(
  options?: ResetFreeLayoutsOptions
): ResetFreeLayoutsResult {
  const storage = resolveStorage(options);
  if (!storage) {
    return {
      ok: false,
      removed: false,
      error: {
        code: 'STORAGE_UNAVAILABLE',
        message: 'Browser storage is unavailable.',
      },
    };
  }

  const read = readRawPayload(storage);
  if (!read.ok) {
    return { ok: false, removed: false, error: read.error };
  }

  if (read.raw === null) {
    return { ok: true, removed: false };
  }

  if (!options?.allowDeleteUnsupportedVersion) {
    const validated = parseAndValidateFreeLayouts(read.raw, options);
    if (!validated.ok && validated.error.code === 'UNSUPPORTED_FUTURE_VERSION') {
      return { ok: false, removed: false, error: validated.error };
    }
  }

  try {
    storage.removeItem(FREE_LAYOUTS_STORAGE_KEY);
    return { ok: true, removed: true };
  } catch (err) {
    return {
      ok: false,
      removed: false,
      error: {
        code: 'STORAGE_REMOVE_FAILED',
        message: formatErrorMessage(err, 'Failed to remove free-placement layouts from storage.'),
      },
    };
  }
}
