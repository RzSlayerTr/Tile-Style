/**
 * Pure, deterministic interaction controller for Tile & Style's Free Home Design editor.
 *
 * Intentionally free of React, DOM, browser globals, and Vite so all inventory filtering,
 * pointer-to-candidate resolution, drag preview validation, rotation, parent-child recovery,
 * hit-testing, and safe persistence logic remain strictly testable in Node.
 *
 * Reuses:
 * - `freePlacementEngine.ts` (all spatial math, validation, rotation, sorting)
 * - `freePlacementStorage.ts` (isolated versioned persistence)
 * - `kenneyCatalog.ts` (complete 120-family catalog; never duplicated)
 * - `freePlacementCalibration.ts` (calibration tiers)
 */

import {
  KENNEY_CALIBRATION_TIERS,
  type CalibrationTier,
  type SpriteRenderRect,
} from './freePlacementCalibration';
import {
  DEFAULT_WALL_HEIGHT_TILES,
  addFurnitureInstance,
  generateInstanceId,
  getInstanceBounds,
  getNextAvailableDirection,
  getParentTabletopElevation,
  getWallPlacementBounds,
  moveFurnitureInstance,
  removeFurnitureInstance,
  rotateFurnitureInstance,
  snapCoordinate,
  validateInstancePlacement,
  type ExclusionZone,
  type PlacementOptions,
  type ScreenPoint2D,
  type ValidationIssue,
  type WallSide,
} from './freePlacementEngine';
import {
  deleteFreeRoomLayout,
  loadFreeRoomLayout,
  saveFreeRoomLayout,
  type FreePlacementStorageError,
  type FreePlacementStorageOptions,
} from './freePlacementStorage';
import {
  getFurnitureUnlockEntry,
  type FurnitureUnlockSource,
} from './freePlacementUnlocks';
import type {
  AssetCategory,
  KenneyAssetDef,
  KenneyDirection,
  PlacementLayer,
  PlacedFurnitureInstance,
  RoomLayoutState,
} from './freePlacementTypes';
import type { Language } from './types';
import { FURNITURE_ASSET_CATALOG, getKenneyAssetById } from './kenneyCatalog';

// ---------------------------------------------------------------------------
// Constants & Labels
// ---------------------------------------------------------------------------

/** Default floor/rug/wall snapping increment in logical tile units. */
export const DEFAULT_SNAP_STEP = 0.25;

/** Finer snapping increment for tabletop props resting on furniture surfaces. */
export const TABLETOP_SNAP_STEP = 0.1;

/** Default elevation (tiles) for newly placed wall-mounted items. */
export const DEFAULT_NEW_WALL_ELEVATION = 1.2;

/** Maximum distance from either back wall before a dragged wall item stops wall-snapping. */
export const WALL_SNAP_CAPTURE_DISTANCE = 1.6;

/** Canonical display order for catalog categories. */
export const CATEGORY_ORDER: readonly AssetCategory[] = [
  'sofas_lounge',
  'chairs_stools',
  'tables_desks',
  'beds_bedroom',
  'cabinets_storage',
  'bookcases_shelves',
  'rugs',
  'floor_lighting',
  'wall_ceiling_lighting',
  'plants_decor',
  'kitchen',
  'bathroom',
  'laundry',
  'tabletop_accessories',
] as const;

export const CATEGORY_LABELS: Readonly<Record<AssetCategory, string>> = {
  sofas_lounge: 'Sofas & Lounge',
  chairs_stools: 'Chairs & Stools',
  tables_desks: 'Tables & Desks',
  beds_bedroom: 'Beds & Bedroom',
  cabinets_storage: 'Cabinets & Storage',
  bookcases_shelves: 'Bookcases & Shelves',
  rugs: 'Rugs',
  floor_lighting: 'Floor Lighting',
  wall_ceiling_lighting: 'Wall & Ceiling Lights',
  plants_decor: 'Plants & Decor',
  kitchen: 'Kitchen',
  bathroom: 'Bathroom',
  laundry: 'Laundry',
  tabletop_accessories: 'Electronics & Accessories',
};

export const LAYER_ORDER: readonly PlacementLayer[] = [
  'floor',
  'tabletop',
  'wall',
  'ceiling',
  'rug',
] as const;

export const LAYER_LABELS: Readonly<Record<PlacementLayer, string>> = {
  floor: 'Floor',
  rug: 'Rug',
  wall: 'Wall',
  tabletop: 'Tabletop',
  ceiling: 'Ceiling',
};

/** Built-in isolated editor room presets (each persisted independently by roomId). */
export interface EditorRoomPreset {
  roomId: string;
  label: string;
  shortLabel: string;
  gridCols: number;
  gridRows: number;
}

export const EDITOR_ROOM_PRESETS: readonly EditorRoomPreset[] = [
  {
    roomId: 'preview_showcase_6x6',
    label: 'Living Showcase (6×6)',
    shortLabel: 'Showcase 6×6',
    gridCols: 6,
    gridRows: 6,
  },
  {
    roomId: 'preview_compact_5x4',
    label: 'Compact Lounge (5×4)',
    shortLabel: 'Compact 5×4',
    gridCols: 5,
    gridRows: 4,
  },
  {
    roomId: 'editor_studio_6x6',
    label: 'Empty Studio (6×6)',
    shortLabel: 'Empty 6×6',
    gridCols: 6,
    gridRows: 6,
  },
] as const;

export function createEmptyEditorRoom(
  roomId = 'editor_studio_6x6',
  gridCols = 6,
  gridRows = 6,
  updatedAt = 0
): RoomLayoutState {
  return {
    roomId,
    gridCols,
    gridRows,
    items: [],
    updatedAt,
  };
}

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type OwnershipFilter = 'all' | 'unlocked' | 'locked' | 'placed';

export interface InventoryFilterOptions {
  category?: 'all' | 'media' | AssetCategory;
  roomTag?: string;
  layer?: 'all' | PlacementLayer;
  ownership?: OwnershipFilter;
  search?: string;
}

/** Fold Turkish accents and common TV spellings for bilingual search. */
export function normalizeFurnitureSearch(value: string): string {
  return value.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/ı/g, 'i').replace(/televizyon|television/g, 'tv');
}

export function isMediaFurniture(id: string): boolean {
  return /television|\btv|tv$|computerscreen|monitor/i.test(id);
}

export interface InventoryEntrySummary {
  asset: KenneyAssetDef;
  calibrationTier: CalibrationTier;
  placedCount: number;
  defaultDirection: KenneyDirection;
  hasMissingDirections: boolean;
  /** True when the asset is unlocked (or when no ownership gate is active in preview mode). */
  unlocked: boolean;
  /** Localized unlock requirement label from `freePlacementUnlocks.ts`. */
  unlockHint?: { readonly en: string; readonly tr: string };
  /** Exact unlock mechanism from `freePlacementUnlocks.ts`. */
  unlockSource?: FurnitureUnlockSource;
  /** Explicit note when a legacy slot maps to a proxy Kenney asset. */
  proxyNote?: string;
}

export interface OwnershipStats {
  unlockedCount: number;
  totalCount: number;
}

export type EditorBlockReason = 'ASSET_LOCKED' | 'UNKNOWN_ASSET';

export interface EditorBlockedIssue {
  reason: EditorBlockReason;
  assetId: string;
  instanceId?: string;
  message: string;
  hint?: { readonly en: string; readonly tr: string };
}

export interface EditorPlacementOptions extends PlacementOptions {
  /**
   * Optional set of owned/unlocked Kenney asset IDs derived via `deriveUnlockedKenneyAssets(progress)`.
   * When supplied, creating NEW instances (`mode === 'new'`) of locked assets is strictly blocked,
   * while existing grandfathered instances remain selectable, movable, rotatable, and removable.
   */
  unlockedAssetIds?: ReadonlySet<string>;
  /** Optional language for ownership block feedback messages (defaults to `'en'`). */
  lang?: Language;
}

export interface ActivePlacementPreview {
  mode: 'new' | 'move';
  candidate: PlacedFurnitureInstance;
  /** Moving direct tabletop children translated with `candidate` during a parent move. */
  children: PlacedFurnitureInstance[];
  valid: boolean;
  errors: ValidationIssue[];
  blockedByOwnership?: boolean;
  ownershipErrors?: EditorBlockedIssue[];
  feedbackMessage: string;
}

export interface CommitPreviewResult {
  ok: boolean;
  layout: RoomLayoutState;
  committed?: PlacedFurnitureInstance;
  errors: ValidationIssue[];
  blockedByOwnership?: boolean;
  ownershipErrors?: EditorBlockedIssue[];
  feedbackMessage: string;
}

export interface EditorRotateResult {
  ok: boolean;
  layout: RoomLayoutState;
  instance?: PlacedFurnitureInstance;
  previousDirection?: KenneyDirection;
  nextDirection?: KenneyDirection;
  skippedDirections: KenneyDirection[];
  errors: ValidationIssue[];
  feedbackMessage: string;
}

export interface EditorRemoveResult {
  ok: boolean;
  layout: RoomLayoutState;
  removed?: PlacedFurnitureInstance;
  detachedChildren: PlacedFurnitureInstance[];
  recoveredCount: number;
  feedbackMessage: string;
}

export type SaveStatus = 'saved' | 'unsaved' | 'saving' | 'error';

export interface LoadEditorRoomResult {
  layout: RoomLayoutState;
  source: 'saved' | 'default' | 'fallback_after_error';
  saveStatus: SaveStatus;
  /** False when load failed on corrupt/future-version data so saves never clobber it. */
  canPersist: boolean;
  error?: FreePlacementStorageError;
}

export interface PersistEditorRoomResult {
  ok: boolean;
  saveStatus: SaveStatus;
  error?: FreePlacementStorageError;
  message?: string;
}

export interface HitTestableRenderEntry {
  instance: PlacedFurnitureInstance;
  asset: KenneyAssetDef;
  rect: SpriteRenderRect;
}

// ---------------------------------------------------------------------------
// 1. Human-Readable Validation Feedback
// ---------------------------------------------------------------------------

/** Translate a spatial engine `ValidationIssue` into clear player-facing copy. */
export function describeValidationIssue(issue: ValidationIssue, lang: Language = 'en'): string {
  if (lang === 'tr') {
    const labels: Record<ValidationIssue['reason'], string> = {
      OUT_OF_BOUNDS: 'Oda sınırlarının dışında',
      COLLISION_FLOOR: 'Başka bir mobilyayla çakışıyor',
      COLLISION_RUG: 'Başka bir halıyla çakışıyor',
      COLLISION_WALL: 'Başka bir duvar eşyasıyla çakışıyor',
      COLLISION_CEILING: 'Başka bir tavan eşyasıyla çakışıyor',
      COLLISION_TABLETOP: 'Başka bir masaüstü eşyasıyla çakışıyor',
      IN_EXCLUSION_ZONE: 'Kapı veya açıklık nedeniyle yerleştirilemiyor',
      NOT_ON_WALL: 'Arka duvara yerleştirilmeli',
      WALL_HEIGHT_EXCEEDED: 'Duvar yüksekliği sınırını aşıyor',
      MISSING_TABLETOP_PARENT: 'Masa, sehpa veya dolap üzerine yerleştir',
      PARENT_NOT_FOUND: 'Destek yüzeyi bulunamadı',
      PARENT_NOT_TABLETOP_SUPPORT: 'Bu eşya masaüstü eşyalarını taşıyamaz',
      PARENT_IS_TABLETOP_CHILD: 'Masaüstü eşyalarının üzerine yerleştirilemez',
      TABLETOP_OUT_OF_PARENT_BOUNDS: 'Destek yüzeyinin dışına taşıyor',
      INVALID_DIRECTION: 'Bu yönde yerleştirilemiyor',
      UNKNOWN_ASSET: 'Bilinmeyen mobilya',
      INVALID_LAYER: 'Desteklenmeyen yerleşim yüzeyi',
      INVALID_COORDINATE: 'Geçersiz yerleşim konumu',
      DUPLICATE_INSTANCE_ID: 'Yinelenen eşya kimliği',
      INVALID_ROOM_DIMENSIONS: 'Geçersiz oda boyutları',
      UNEXPECTED_PARENT_FOR_LAYER: 'Bu eşya başka bir eşyaya bağlanamaz',
      PARENT_SELF_REFERENCE: 'Geçersiz eşya bağlantısı',
      CYCLE_IN_PARENT_CHAIN: 'Geçersiz eşya bağlantısı',
    };
    return labels[issue.reason];
  }
  switch (issue.reason) {
    case 'OUT_OF_BOUNDS':
      return 'Outside room boundaries';
    case 'COLLISION_FLOOR':
      return 'Overlaps existing furniture';
    case 'COLLISION_RUG':
      return 'Overlaps another rug';
    case 'COLLISION_WALL':
      return 'Overlaps another wall item';
    case 'COLLISION_CEILING':
      return 'Overlaps another ceiling fixture';
    case 'COLLISION_TABLETOP':
      return 'Overlaps another tabletop object';
    case 'IN_EXCLUSION_ZONE':
      return 'Blocked by structural doorway or opening';
    case 'NOT_ON_WALL':
      return 'Must be placed against a back wall';
    case 'WALL_HEIGHT_EXCEEDED':
      return 'Exceeds wall height limit';
    case 'MISSING_TABLETOP_PARENT':
      return 'Place on a table, desk, or cabinet surface';
    case 'PARENT_NOT_FOUND':
      return 'Supporting surface not found';
    case 'PARENT_NOT_TABLETOP_SUPPORT':
      return 'This item cannot hold tabletop objects';
    case 'PARENT_IS_TABLETOP_CHILD':
      return 'Cannot stack on another tabletop object';
    case 'TABLETOP_OUT_OF_PARENT_BOUNDS':
      return 'Extends past the supporting surface edge';
    case 'INVALID_DIRECTION':
      return 'Facing direction unavailable for this asset';
    case 'UNKNOWN_ASSET':
      return 'Unknown furniture asset';
    case 'INVALID_LAYER':
      return 'Unsupported placement layer';
    case 'INVALID_COORDINATE':
      return 'Invalid placement coordinates';
    case 'DUPLICATE_INSTANCE_ID':
      return 'Duplicate instance identifier';
    case 'INVALID_ROOM_DIMENSIONS':
      return 'Invalid room dimensions';
    case 'UNEXPECTED_PARENT_FOR_LAYER':
      return 'Cannot attach this item type to furniture';
    case 'PARENT_SELF_REFERENCE':
    case 'CYCLE_IN_PARENT_CHAIN':
      return 'Invalid parent attachment link';
  }
}

export function summarizeValidationErrors(
  errors: readonly ValidationIssue[],
  fallback?: string,
  lang: Language = 'en'
): string {
  if (errors.length === 0) return fallback ?? (lang === 'tr' ? 'Buraya yerleştirilemiyor' : 'Cannot place here');
  const unique: string[] = [];
  for (const err of errors) {
    const label = describeValidationIssue(err, lang);
    if (!unique.includes(label)) unique.push(label);
  }
  return unique.slice(0, 2).join(' · ');
}

// ---------------------------------------------------------------------------
// 2. Inventory Helpers (Zero Catalog Duplication)
// ---------------------------------------------------------------------------

/** Count how many instances of `assetId` are currently placed in `layout`. */
export function countAssetInstances(layout: RoomLayoutState, assetId: string): number {
  let count = 0;
  for (const item of layout.items) {
    if (item.assetId === assetId) count += 1;
  }
  return count;
}

/** Return direct tabletop children attached to `parentInstanceId`. */
export function getAttachedChildren(
  layout: RoomLayoutState,
  parentInstanceId: string
): PlacedFurnitureInstance[] {
  return layout.items.filter((it) => it.parentInstanceId === parentInstanceId);
}

/** Pick the preferred default direction for an asset (prefers `SE`, else first available). */
export function getDefaultAssetDirection(asset: KenneyAssetDef): KenneyDirection {
  if (asset.availableDirections.includes('SE')) return 'SE';
  return asset.availableDirections[0] ?? 'SE';
}

/**
 * Check whether an asset may be placed as a NEW instance under the current ownership set.
 * When `unlockedAssetIds` is omitted (e.g., standalone preview calibration sandbox), all known
 * assets are treated as unlocked.
 */
export function isAssetUnlocked(
  assetId: string,
  unlockedAssetIds?: ReadonlySet<string>
): boolean {
  if (!unlockedAssetIds) return true;
  return unlockedAssetIds.has(assetId);
}

/** Check ownership eligibility for creating a new furniture instance, with localized unlock hint. */
export function canPlaceNewAsset(
  assetId: string,
  unlockedAssetIds?: ReadonlySet<string>,
  lang: Language = 'en',
  resolveAsset: (id: string) => KenneyAssetDef | undefined = getKenneyAssetById
): { allowed: boolean; issue?: EditorBlockedIssue } {
  const asset = resolveAsset(assetId);
  if (!asset) {
    return {
      allowed: false,
      issue: {
        reason: 'UNKNOWN_ASSET',
        assetId,
        message: lang === 'tr' ? 'Bilinmeyen mobilya öğesi' : 'Unknown furniture asset',
      },
    };
  }
  if (unlockedAssetIds && !unlockedAssetIds.has(assetId)) {
    const entry = getFurnitureUnlockEntry(assetId);
    const hint = entry?.unlockHint;
    const msg = hint
      ? lang === 'tr'
        ? `${asset.name.tr} kilitli — ${hint.tr}`
        : `${asset.name.en} is locked — ${hint.en}`
      : lang === 'tr'
        ? `${asset.name.tr} kilitli`
        : `${asset.name.en} is locked`;
    return {
      allowed: false,
      issue: {
        reason: 'ASSET_LOCKED',
        assetId,
        message: msg,
        hint,
      },
    };
  }
  return { allowed: true };
}

/** Count unlocked vs. total Kenney catalog families cleanly without duplicating catalog IDs. */
export function getOwnershipStats(unlockedAssetIds?: ReadonlySet<string>): OwnershipStats {
  const totalCount = FURNITURE_ASSET_CATALOG.length;
  if (!unlockedAssetIds) {
    return { unlockedCount: totalCount, totalCount };
  }
  let unlockedCount = 0;
  for (const asset of FURNITURE_ASSET_CATALOG) {
    if (unlockedAssetIds.has(asset.id)) unlockedCount += 1;
  }
  return { unlockedCount, totalCount };
}

/**
 * Build a complete inventory view directly from `KENNEY_CATALOG`, enriched with
 * ownership status and unlock hints from `freePlacementUnlocks.ts`.
 * Never hides locked or placed-but-locked assets when filtering by `all`.
 */
export function getInventoryEntries(
  layout: RoomLayoutState,
  filters?: InventoryFilterOptions,
  unlockedAssetIds?: ReadonlySet<string>
): InventoryEntrySummary[] {
  const placedCounts = new Map<string, number>();
  for (const item of layout.items) {
    placedCounts.set(item.assetId, (placedCounts.get(item.assetId) ?? 0) + 1);
  }

  const categoryFilter = filters?.category ?? 'all';
  const layerFilter = filters?.layer ?? 'all';
  const ownershipFilter = filters?.ownership ?? 'all';
  const query = normalizeFurnitureSearch(filters?.search ?? '');

  const entries: InventoryEntrySummary[] = [];
  for (const asset of FURNITURE_ASSET_CATALOG) {
    const placedCount = placedCounts.get(asset.id) ?? 0;
    const unlocked = isAssetUnlocked(asset.id, unlockedAssetIds);
    const unlockEntry = getFurnitureUnlockEntry(asset.id);

    if (categoryFilter === 'media' && !isMediaFurniture(asset.id)) continue;
    if (categoryFilter !== 'all' && categoryFilter !== 'media' && asset.category !== categoryFilter) continue;
    if (filters?.roomTag && !asset.roomTags.includes(filters.roomTag)) continue;
    if (layerFilter !== 'all' && asset.layer !== layerFilter) continue;
    if (ownershipFilter === 'unlocked' && !unlocked) continue;
    if (ownershipFilter === 'locked' && unlocked) continue;
    if (ownershipFilter === 'placed' && placedCount === 0) continue;
    if (
      query &&
      ![asset.name.en, asset.name.tr, asset.id, LAYER_LABELS[asset.layer],
        ...(isMediaFurniture(asset.id) ? ['elektronik electronics medya media'] : []),
        unlockEntry?.unlockHint.en ?? '', unlockEntry?.unlockHint.tr ?? '']
        .some((text) => normalizeFurnitureSearch(text).includes(query))
    ) {
      continue;
    }

    entries.push({
      asset,
      calibrationTier: KENNEY_CALIBRATION_TIERS[asset.id] ?? 'provisional',
      placedCount,
      defaultDirection: getDefaultAssetDirection(asset),
      hasMissingDirections: asset.missingDirections.length > 0,
      unlocked,
      unlockHint: unlockEntry?.unlockHint,
      unlockSource: unlockEntry?.source,
      proxyNote: unlockEntry?.proxyNote,
    });
  }

  return entries;
}

/** Count placed items per category across the current room layout. */
export function getInventoryCategoryCounts(): Readonly<Record<AssetCategory, number>> {
  const counts = Object.fromEntries(CATEGORY_ORDER.map((c) => [c, 0])) as Record<
    AssetCategory,
    number
  >;
  for (const asset of FURNITURE_ASSET_CATALOG) {
    counts[asset.category] = (counts[asset.category] ?? 0) + 1;
  }
  return counts;
}

// ---------------------------------------------------------------------------
// 3. Pointer World Point → Candidate Instance Resolution
// ---------------------------------------------------------------------------

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function chooseSafeDirection(
  asset: KenneyAssetDef,
  preferred: KenneyDirection
): KenneyDirection {
  if (asset.availableDirections.includes(preferred)) return preferred;
  return getNextAvailableDirection(asset, preferred, 'cw').direction;
}

/**
 * Find the best tabletop-supporting parent instance whose logical footprint covers `(x, z)`.
 * Prefers the frontmost parent (`x + z`) when multiple footprints are near each other.
 */
export function findSupportingParentAtPoint(
  layout: RoomLayoutState,
  x: number,
  z: number,
  options?: Pick<PlacementOptions, 'resolveAsset'> & { ignoreIds?: ReadonlySet<string> }
): { parent: PlacedFurnitureInstance; asset: KenneyAssetDef } | null {
  const resolveAsset = options?.resolveAsset ?? getKenneyAssetById;
  let best: { parent: PlacedFurnitureInstance; asset: KenneyAssetDef; depthKey: number } | null =
    null;

  for (const item of layout.items) {
    if (options?.ignoreIds?.has(item.instanceId)) continue;
    const asset = resolveAsset(item.assetId);
    if (!asset || !asset.supportsTabletop || asset.layer === 'tabletop') continue;
    const bounds = getInstanceBounds(item, asset);
    if (x >= bounds.minX && x <= bounds.maxX && z >= bounds.minZ && z <= bounds.maxZ) {
      const depthKey = item.x + item.z;
      if (!best || depthKey > best.depthKey) {
        best = { parent: item, asset, depthKey };
      }
    }
  }

  return best ? { parent: best.parent, asset: best.asset } : null;
}

export interface ResolveCandidateParams {
  layout: RoomLayoutState;
  asset: KenneyAssetDef;
  worldX: number;
  worldZ: number;
  mode: 'new' | 'move';
  instanceId?: string;
  direction?: KenneyDirection;
  existingInstance?: PlacedFurnitureInstance;
  snapStep?: number;
  wallHeightTiles?: number;
  exclusionZones?: readonly ExclusionZone[];
  now?: number;
  resolveAsset?: (assetId: string) => KenneyAssetDef | undefined;
  allowedWallSides?: readonly WallSide[];
}

/**
 * Convert a raw world floor coordinate (from `screenToWorldFloor`) into a snapped
 * candidate `PlacedFurnitureInstance` ready for spatial engine validation.
 */
export function resolvePointerCandidate(params: ResolveCandidateParams): PlacedFurnitureInstance {
  const {
    layout,
    asset,
    worldX,
    worldZ,
    mode,
    existingInstance,
    snapStep = DEFAULT_SNAP_STEP,
    wallHeightTiles = DEFAULT_WALL_HEIGHT_TILES,
    now = 0,
    resolveAsset = getKenneyAssetById,
  } = params;

  const instanceId =
    mode === 'move' && existingInstance
      ? existingInstance.instanceId
      : (params.instanceId ??
        generateInstanceId(
          asset.id,
          layout.items.map((i) => i.instanceId)
        ));

  const addedAt = mode === 'move' && existingInstance ? existingInstance.addedAt : now;
  const requestedDirection =
    params.direction ??
    (mode === 'move' && existingInstance
      ? existingInstance.direction
      : getDefaultAssetDirection(asset));

  // Snap to the nearest of the four room walls.
  if (asset.layer === 'wall') {
    const allWalls: { side: WallSide; distance: number; direction: KenneyDirection }[] = [
      { side: 'back_left', distance: Math.abs(worldX), direction: 'SE' },
      { side: 'back_right', distance: Math.abs(worldZ), direction: 'SW' },
      { side: 'front_left', distance: Math.abs(worldX - layout.gridCols), direction: 'NW' },
      { side: 'front_right', distance: Math.abs(worldZ - layout.gridRows), direction: 'NE' },
    ];
    const walls = allWalls.filter((wall) => !params.allowedWallSides || params.allowedWallSides.includes(wall.side));
    walls.sort((a, b) => a.distance - b.distance);
    const nearest = walls[0];
    const elev = existingInstance?.elevation ?? DEFAULT_NEW_WALL_ELEVATION;

    if (nearest && nearest.distance <= WALL_SNAP_CAPTURE_DISTANCE) {
      const direction = chooseSafeDirection(asset, nearest.direction);
      if (nearest.side === 'back_left' || nearest.side === 'front_left') {
        return {
          instanceId,
          assetId: asset.id,
          direction,
          x: nearest.side === 'back_left' ? 0 : layout.gridCols,
          z: snapCoordinate(clamp(worldZ, -0.5, layout.gridRows + 0.5), snapStep),
          elevation: elev,
          addedAt,
        };
      }
      return {
        instanceId,
        assetId: asset.id,
        direction,
        x: snapCoordinate(clamp(worldX, -0.5, layout.gridCols + 0.5), snapStep),
        z: nearest.side === 'back_right' ? 0 : layout.gridRows,
        elevation: elev,
        addedAt,
      };
    }

    return {
      instanceId,
      assetId: asset.id,
      direction: chooseSafeDirection(asset, requestedDirection),
      x: snapCoordinate(params.allowedWallSides ? clamp(worldX, .25, layout.gridCols - .25) : worldX, snapStep),
      z: snapCoordinate(params.allowedWallSides ? clamp(worldZ, .25, layout.gridRows - .25) : worldZ, snapStep),
      elevation: elev,
      addedAt,
    };
  }

  // Tabletop props attach automatically when positioned over a supporting furniture surface.
  if (asset.layer === 'tabletop') {
    const ignoreIds = mode === 'move' && existingInstance ? new Set([existingInstance.instanceId]) : undefined;
    const support = findSupportingParentAtPoint(layout, worldX, worldZ, { resolveAsset, ignoreIds });

    if (support) {
      const sx = snapCoordinate(worldX, TABLETOP_SNAP_STEP);
      const sz = snapCoordinate(worldZ, TABLETOP_SNAP_STEP);
      return {
        instanceId,
        assetId: asset.id,
        direction: chooseSafeDirection(asset, requestedDirection),
        x: sx,
        z: sz,
        elevation: getParentTabletopElevation(support.parent, support.asset),
        parentInstanceId: support.parent.instanceId,
        addedAt,
      };
    }

    // No valid supporting surface under cursor -> omit parentInstanceId so engine reports MISSING_TABLETOP_PARENT.
    return {
      instanceId,
      assetId: asset.id,
      direction: chooseSafeDirection(asset, requestedDirection),
      x: snapCoordinate(worldX, snapStep),
      z: snapCoordinate(worldZ, snapStep),
      elevation: existingInstance?.elevation,
      addedAt,
    };
  }

  // Ceiling fixtures hover at room wall height (preserving existing elevation when moving).
  if (asset.layer === 'ceiling') {
    return {
      instanceId,
      assetId: asset.id,
      direction: chooseSafeDirection(asset, requestedDirection),
      x: snapCoordinate(worldX, snapStep),
      z: snapCoordinate(worldZ, snapStep),
      elevation: existingInstance?.elevation ?? wallHeightTiles,
      addedAt,
    };
  }

  // Floor & rug items rest cleanly on y = 0.
  return {
    instanceId,
    assetId: asset.id,
    direction: chooseSafeDirection(asset, requestedDirection),
    x: snapCoordinate(worldX, snapStep),
    z: snapCoordinate(worldZ, snapStep),
    addedAt,
  };
}

// ---------------------------------------------------------------------------
// 4. Non-Mutating Preview & Atomic Commit Actions
// ---------------------------------------------------------------------------

/**
 * Validate a proposed new placement or move preview without mutating `layout`.
 * When moving a parent that carries tabletop children, computes translated child
 * previews and validates the entire group atomically using the spatial engine.
 */
export function computeDragPreview(
  layout: RoomLayoutState,
  candidate: PlacedFurnitureInstance,
  mode: 'new' | 'move',
  options?: EditorPlacementOptions
): ActivePlacementPreview {
  const resolveAsset = options?.resolveAsset ?? getKenneyAssetById;
  const asset = resolveAsset(candidate.assetId);
  const lang = options?.lang ?? 'en';

  if (mode === 'new') {
    const eligibility = canPlaceNewAsset(
      candidate.assetId,
      options?.unlockedAssetIds,
      lang,
      resolveAsset
    );
    if (!eligibility.allowed && eligibility.issue) {
      return {
        mode,
        candidate,
        children: [],
        valid: false,
        errors: [],
        blockedByOwnership: eligibility.issue.reason === 'ASSET_LOCKED',
        ownershipErrors: [{ ...eligibility.issue, instanceId: candidate.instanceId }],
        feedbackMessage: eligibility.issue.message,
      };
    }

    const check = validateInstancePlacement(layout, candidate, options);
    const feedbackMessage = check.valid
      ? lang === 'tr' ? `${asset?.name.tr ?? candidate.assetId} yerleştirmeye hazır` : `Ready to place ${asset?.name.en ?? candidate.assetId}`
      : summarizeValidationErrors(check.errors, undefined, lang);
    return {
      mode,
      candidate,
      children: [],
      valid: check.valid,
      errors: check.errors,
      feedbackMessage,
    };
  }

  const existing = layout.items.find((it) => it.instanceId === candidate.instanceId);
  if (!existing) {
    const errors: ValidationIssue[] = [
      {
        reason: 'PARENT_NOT_FOUND',
        instanceId: candidate.instanceId,
        message: `Instance "${candidate.instanceId}" is no longer in the room.`,
      },
    ];
    return {
      mode,
      candidate,
      children: [],
      valid: false,
      errors,
      feedbackMessage: summarizeValidationErrors(errors, undefined, lang),
    };
  }

  const dx = candidate.x - existing.x;
  const dz = candidate.z - existing.z;
  const directChildren = getAttachedChildren(layout, existing.instanceId);
  const movedChildren: PlacedFurnitureInstance[] = directChildren.map((child) => ({
    ...child,
    x: child.x + dx,
    z: child.z + dz,
  }));

  const moveResult = moveFurnitureInstance(
    layout,
    existing.instanceId,
    {
      x: candidate.x,
      z: candidate.z,
      ...(candidate.elevation !== undefined ? { elevation: candidate.elevation } : {}),
      ...(candidate.parentInstanceId !== undefined
        ? { parentInstanceId: candidate.parentInstanceId }
        : {}),
      updatedAt: layout.updatedAt,
    },
    options
  );

  // Moving a wall item onto the opposite back wall also flips its wall-aligned direction.
  // Check with `candidate.direction` when wall orientation changed during drag.
  if (asset?.layer === 'wall' && candidate.direction !== existing.direction) {
    const rotatedMove = validateInstancePlacement(layout, candidate, {
      ...options,
      ignoreIds: new Set([existing.instanceId]),
    });
    const feedbackMessage = rotatedMove.valid
      ? lang === 'tr' ? `${asset.name.tr} taşınıyor` : `Move ${asset.name.en}`
      : summarizeValidationErrors(rotatedMove.errors, undefined, lang);
    return {
      mode,
      candidate,
      children: movedChildren,
      valid: rotatedMove.valid,
      errors: rotatedMove.errors,
      feedbackMessage,
    };
  }

  const feedbackMessage = moveResult.ok
    ? lang === 'tr' ? `${asset?.name.tr ?? candidate.assetId} taşınıyor`
      : `Move ${asset?.name.en ?? candidate.assetId}${movedChildren.length > 0 ? ` (+${movedChildren.length} on top)` : ''}`
    : summarizeValidationErrors(moveResult.errors, undefined, lang);

  return {
    mode,
    candidate,
    children: movedChildren,
    valid: moveResult.ok,
    errors: moveResult.errors,
    feedbackMessage,
  };
}

/**
 * Commit a validated preview into a new immutable `RoomLayoutState`.
 * Rejects invalid previews without mutating `layout`.
 */
export function commitPlacementPreview(
  layout: RoomLayoutState,
  preview: ActivePlacementPreview,
  updatedAt: number,
  options?: EditorPlacementOptions
): CommitPreviewResult {
  const resolveAsset = options?.resolveAsset ?? getKenneyAssetById;
  const asset = resolveAsset(preview.candidate.assetId);
  const lang = options?.lang ?? 'en';

  // Enforce ownership independently of preview.valid so forged previews cannot bypass locks.
  if (preview.mode === 'new') {
    const eligibility = canPlaceNewAsset(
      preview.candidate.assetId,
      options?.unlockedAssetIds,
      lang,
      resolveAsset
    );
    if (!eligibility.allowed && eligibility.issue) {
      return {
        ok: false,
        layout,
        errors: [],
        blockedByOwnership: eligibility.issue.reason === 'ASSET_LOCKED',
        ownershipErrors: [{ ...eligibility.issue, instanceId: preview.candidate.instanceId }],
        feedbackMessage: eligibility.issue.message,
      };
    }
  }

  if (!preview.valid) {
    return {
      ok: false,
      layout,
      errors: preview.errors,
      blockedByOwnership: preview.blockedByOwnership,
      ownershipErrors: preview.ownershipErrors,
      feedbackMessage: preview.feedbackMessage,
    };
  }

  if (preview.mode === 'new') {
    const candidate: PlacedFurnitureInstance = {
      ...preview.candidate,
      addedAt: updatedAt,
    };
    const res = addFurnitureInstance(layout, candidate, options);
    if (!res.ok) {
      return {
        ok: false,
        layout,
        errors: res.errors,
        feedbackMessage: summarizeValidationErrors(res.errors, undefined, lang),
      };
    }
    return {
      ok: true,
      layout: { ...res.layout, updatedAt },
      committed: res.instance,
      errors: [],
        feedbackMessage: lang === 'tr'
          ? `${asset?.name.tr ?? candidate.assetId} yerleştirildi`
          : `Placed ${asset?.name.en ?? candidate.assetId}`,
    };
  }

  const existing = layout.items.find((it) => it.instanceId === preview.candidate.instanceId);
  if (!existing) {
    const err: ValidationIssue = {
      reason: 'PARENT_NOT_FOUND',
      instanceId: preview.candidate.instanceId,
      message: `Cannot move missing instance "${preview.candidate.instanceId}".`,
    };
    return {
      ok: false,
      layout,
      errors: [err],
      feedbackMessage: describeValidationIssue(err, lang),
    };
  }

  // Handle wall-side flip smoothly when dragging a wall item from back_left to back_right.
  if (asset?.layer === 'wall' && preview.candidate.direction !== existing.direction) {
    const check = validateInstancePlacement(layout, preview.candidate, {
      ...options,
      ignoreIds: new Set([existing.instanceId]),
    });
    if (!check.valid) {
      return {
        ok: false,
        layout,
        errors: check.errors,
        feedbackMessage: summarizeValidationErrors(check.errors, undefined, lang),
      };
    }
    const updatedItem: PlacedFurnitureInstance = { ...preview.candidate };
    return {
      ok: true,
      layout: {
        ...layout,
        items: layout.items.map((it) => (it.instanceId === existing.instanceId ? updatedItem : it)),
        updatedAt,
      },
      committed: updatedItem,
      errors: [],
      feedbackMessage: lang === 'tr' ? `${asset.name.tr} taşındı` : `Moved ${asset.name.en}`,
    };
  }

  const res = moveFurnitureInstance(
    layout,
    existing.instanceId,
    {
      x: preview.candidate.x,
      z: preview.candidate.z,
      ...(preview.candidate.elevation !== undefined
        ? { elevation: preview.candidate.elevation }
        : {}),
      ...(preview.candidate.parentInstanceId !== undefined
        ? { parentInstanceId: preview.candidate.parentInstanceId }
        : {}),
      updatedAt,
    },
    options
  );

  if (!res.ok) {
    return {
      ok: false,
      layout,
      errors: res.errors,
      feedbackMessage: summarizeValidationErrors(res.errors, undefined, lang),
    };
  }

  const childCount = getAttachedChildren(res.layout, existing.instanceId).length;
  return {
    ok: true,
    layout: res.layout,
    committed: res.instance,
    errors: [],
    feedbackMessage: lang === 'tr'
      ? `${asset?.name.tr ?? existing.assetId} ${childCount > 0 ? `üzerindeki ${childCount} eşyayla birlikte ` : ''}taşındı`
      : childCount > 0
        ? `Moved ${asset?.name.en ?? existing.assetId} with ${childCount} tabletop ${childCount === 1 ? 'item' : 'items'}`
        : `Moved ${asset?.name.en ?? existing.assetId}`,
  };
}

/**
 * Direct ownership-enforced add-instance entry point for the editor controller.
 * Rejects locked or unknown assets before invoking spatial placement.
 */
export function addOwnedFurnitureInstance(
  layout: RoomLayoutState,
  candidate: PlacedFurnitureInstance,
  unlockedAssetIds: ReadonlySet<string>,
  options?: Omit<EditorPlacementOptions, 'unlockedAssetIds'>
): CommitPreviewResult {
  const preview = computeDragPreview(layout, candidate, 'new', {
    ...options,
    unlockedAssetIds,
  });
  return commitPlacementPreview(layout, preview, candidate.addedAt, {
    ...options,
    unlockedAssetIds,
  });
}

/**
 * Rotate a selected instance through available Kenney directions via `rotateFurnitureInstance`.
 * Reports skipped missing directions and rejects rotations that collide or break child bounds.
 */
export function rotateSelectedInstance(
  layout: RoomLayoutState,
  instanceId: string,
  turn: 'cw' | 'ccw',
  updatedAt: number,
  options?: PlacementOptions & { lang?: Language }
): EditorRotateResult {
  const lang = options?.lang ?? 'en';
  const res = rotateFurnitureInstance(layout, instanceId, turn, { ...options, updatedAt });
  const resolveAsset = options?.resolveAsset ?? getKenneyAssetById;
  const asset = res.instance
    ? resolveAsset(res.instance.assetId)
    : (() => {
        const found = layout.items.find((it) => it.instanceId === instanceId);
        return found ? resolveAsset(found.assetId) : undefined;
      })();

  if (!res.ok) {
    return {
      ok: false,
      layout,
      previousDirection: res.previousDirection,
      nextDirection: res.nextDirection,
      skippedDirections: res.skippedDirections,
      errors: res.errors,
      feedbackMessage: `${lang === 'tr' ? 'Döndürülemiyor' : 'Cannot rotate'}: ${summarizeValidationErrors(res.errors, undefined, lang)}`,
    };
  }

  const skippedNote =
    res.skippedDirections.length > 0
      ? ` (skipped missing ${res.skippedDirections.join(', ')})`
      : '';
  return {
    ok: true,
    layout: res.layout,
    instance: res.instance,
    previousDirection: res.previousDirection,
    nextDirection: res.nextDirection,
    skippedDirections: res.skippedDirections,
    errors: [],
    feedbackMessage: lang === 'tr' ? `${asset?.name.tr ?? instanceId} döndürüldü`
      : `Rotated ${asset?.name.en ?? instanceId} to ${res.nextDirection}${skippedNote}`,
  };
}

/**
 * Remove a selected instance and recover any attached tabletop children back to inventory.
 * Never silently discards children.
 */
export function removeSelectedInstance(
  layout: RoomLayoutState,
  instanceId: string,
  updatedAt: number,
  resolveAsset: (assetId: string) => KenneyAssetDef | undefined = getKenneyAssetById,
  lang: Language = 'en'
): EditorRemoveResult {
  const res = removeFurnitureInstance(layout, instanceId, updatedAt);
  if (!res.ok || !res.removed) {
    return {
      ok: false,
      layout,
      detachedChildren: [],
      recoveredCount: 0,
    feedbackMessage: lang === 'tr' ? 'Seçili eşya artık odada değil' : 'Selected item is no longer in the room',
    };
  }

  const asset = resolveAsset(res.removed.assetId);
  const childCount = res.detachedChildren.length;
  const feedbackMessage = lang === 'tr'
    ? `${asset?.name.tr ?? res.removed.assetId} ${childCount > 0 ? `ve üzerindeki ${childCount} eşya ` : ''}envantere alındı`
    : childCount > 0
      ? `Removed ${asset?.name.en ?? res.removed.assetId} and returned ${childCount} tabletop ${childCount === 1 ? 'item' : 'items'} to inventory`
      : `Returned ${asset?.name.en ?? res.removed.assetId} to inventory`;

  return {
    ok: true,
    layout: res.layout,
    removed: res.removed,
    detachedChildren: res.detachedChildren,
    recoveredCount: childCount,
    feedbackMessage,
  };
}

// ---------------------------------------------------------------------------
// 5. Overlap-Safe Hit Testing (Using Rendered Sprite Bounds & Painter Order)
// ---------------------------------------------------------------------------

const LAYER_HIT_PRIORITY: Readonly<Record<PlacementLayer, number>> = {
  tabletop: 4,
  ceiling: 3,
  floor: 2,
  wall: 2,
  rug: 1,
};

/**
 * Select the topmost furniture sprite containing `screenPoint` (CSS px inside canvas).
 * Traverses rendered sprites in reverse painter order so foreground objects, tabletop props,
 * and wall fixtures win cleanly over rugs and background furniture.
 */
export function pickInstanceAtScreenPoint(
  renderEntriesInDrawOrder: readonly HitTestableRenderEntry[],
  screenPoint: ScreenPoint2D,
  slopPx = 0
): PlacedFurnitureInstance | null {
  let bestNonRug: { entry: HitTestableRenderEntry; area: number; priority: number } | null = null;
  let bestRug: HitTestableRenderEntry | null = null;

  for (let i = renderEntriesInDrawOrder.length - 1; i >= 0; i--) {
    const entry = renderEntriesInDrawOrder[i];
    const { rect, asset } = entry;
    const inside =
      screenPoint.x >= rect.left - slopPx &&
      screenPoint.x <= rect.left + rect.width + slopPx &&
      screenPoint.y >= rect.top - slopPx &&
      screenPoint.y <= rect.top + rect.height + slopPx;

    if (!inside) continue;

    if (asset.layer === 'rug') {
      if (!bestRug) bestRug = entry;
      continue;
    }

    const priority = LAYER_HIT_PRIORITY[asset.layer] ?? 2;
    const area = rect.width * rect.height;

    if (!bestNonRug) {
      bestNonRug = { entry, area, priority };
      continue;
    }

    // Prefer tabletop children sitting directly on top of parents.
    if (
      priority > bestNonRug.priority &&
      entry.instance.parentInstanceId === bestNonRug.entry.instance.instanceId
    ) {
      bestNonRug = { entry, area, priority };
      continue;
    }

    // If a much smaller sprite sits tightly over a larger sprite's bounding box corner,
    // pick the sprite whose anchor is substantially closer to the pointer.
    if (area < bestNonRug.area * 0.45 && priority >= bestNonRug.priority) {
      const distCand = Math.hypot(
        screenPoint.x - rect.anchorScreenX,
        screenPoint.y - rect.anchorScreenY
      );
      const distPrev = Math.hypot(
        screenPoint.x - bestNonRug.entry.rect.anchorScreenX,
        screenPoint.y - bestNonRug.entry.rect.anchorScreenY
      );
      if (distCand < distPrev * 0.85) {
        bestNonRug = { entry, area, priority };
      }
    }
  }

  return bestNonRug?.entry.instance ?? bestRug?.instance ?? null;
}

// ---------------------------------------------------------------------------
// 6. Safe Persistence Wrappers (Never Overwrite Corrupt/Future Data)
// ---------------------------------------------------------------------------

export function loadEditorRoom(
  roomId: string,
  createDefaultLayout: () => RoomLayoutState,
  storageOptions?: FreePlacementStorageOptions
): LoadEditorRoomResult {
  const res = loadFreeRoomLayout(roomId, storageOptions);

  if (res.ok && res.found && res.layout) {
    return {
      layout: res.layout,
      source: 'saved',
      saveStatus: 'saved',
      canPersist: true,
    };
  }

  if (res.ok && !res.found) {
    return {
      layout: createDefaultLayout(),
      source: 'default',
      saveStatus: 'unsaved',
      canPersist: true,
    };
  }

  return {
    layout: createDefaultLayout(),
    source: 'fallback_after_error',
    saveStatus: 'error',
    canPersist: false,
    error: res.error,
  };
}

export function persistEditorRoom(
  layout: RoomLayoutState,
  canPersist: boolean,
  storageOptions?: FreePlacementStorageOptions
): PersistEditorRoomResult {
  if (!canPersist) {
    return {
      ok: false,
      saveStatus: 'error',
      message: 'Existing save data could not be read; refusing to overwrite saved rooms.',
    };
  }

  const res = saveFreeRoomLayout(layout, storageOptions);
  if (!res.ok) {
    return {
      ok: false,
      saveStatus: 'error',
      error: res.error,
      message: res.error?.message ?? 'Failed to save room layout.',
    };
  }

  return {
    ok: true,
    saveStatus: 'saved',
  };
}

export function resetEditorRoomToDefault(
  roomId: string,
  defaultLayout: RoomLayoutState,
  canPersist: boolean,
  storageOptions?: FreePlacementStorageOptions
): { layout: RoomLayoutState; saveStatus: SaveStatus; error?: FreePlacementStorageError } {
  if (!canPersist) {
    return {
      layout: defaultLayout,
      saveStatus: 'error',
    };
  }
  const del = deleteFreeRoomLayout(roomId, storageOptions);
  if (!del.ok && del.error?.code !== 'ROOM_NOT_FOUND') {
    return {
      layout: defaultLayout,
      saveStatus: 'error',
      error: del.error,
    };
  }
  return {
    layout: defaultLayout,
    saveStatus: 'unsaved',
  };
}

/** Re-export wall bounds helper check used in tests / editor tooltips. */
export { getWallPlacementBounds };
