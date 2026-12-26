/**
 * Pure TypeScript domain types for Tile & Style's Free-Placement Home Design system.
 * Intentionally free of React, browser/DOM APIs, and Vite imports so game logic
 * remains strictly testable in Node.
 */

/** Cardinal isometric sprite orientations provided by the Kenney Isometric pack. */
export type KenneyDirection = 'NE' | 'NW' | 'SE' | 'SW';

/** Ordered list of all four canonical directions for clockwise rotation helpers. */
export const KENNEY_DIRECTIONS: readonly KenneyDirection[] = ['NE', 'SE', 'SW', 'NW'] as const;

/** Functional room-design role separating placeable furniture from props & excluded shells. */
export type AssetRole =
  | 'furniture'
  | 'decoration'
  | 'tabletop'
  | 'wall_ceiling'
  | 'appliance'
  | 'structural';

/** High-level inventory & catalog grouping categories. */
export type AssetCategory =
  | 'sofas_lounge'
  | 'chairs_stools'
  | 'tables_desks'
  | 'beds_bedroom'
  | 'cabinets_storage'
  | 'bookcases_shelves'
  | 'rugs'
  | 'floor_lighting'
  | 'wall_ceiling_lighting'
  | 'plants_decor'
  | 'kitchen'
  | 'bathroom'
  | 'laundry'
  | 'tabletop_accessories';

/** Spatial plane / sorting band where an instance may be placed. */
export type PlacementLayer = 'floor' | 'rug' | 'wall' | 'tabletop' | 'ceiling';

/** Provenance flag marking whether spatial geometry has been visually calibrated. */
export type CalibrationStatus = 'provisional' | 'calibrated';

/**
 * Logical footprint in tile units (relative to the default `SE` orientation).
 * Never derived blindly from raster pixel dimensions; marked `provisional` until
 * verified inside the 34.81° free-placement room canvas.
 */
export interface FurnitureFootprint {
  /** Logical width in tile units along the primary SE axis. */
  widthTiles: number;
  /** Logical depth in tile units along the perpendicular SE axis. */
  depthTiles: number;
  /** Estimated vertical height in tile units (for wall/tabletop clearance). */
  heightTiles: number;
  /** True when dimensions are estimated and awaiting visual calibration. */
  provisional: boolean;
}

/**
 * Per-direction image metadata and ground-anchor calibration.
 * Preserves the exact original PNG pixel dimensions so sprites are never distorted.
 */
export interface DirectionalRenderMetadata {
  /** Exact filename inside `src/assets/images/kenney-furniture/Isometric/`. */
  filename: string;
  /** True when this direction intentionally reuses an identical canonical PNG file. */
  canonicalAliasOf?: string;
  /** Original PNG pixel width read from IHDR header. */
  widthPx: number;
  /** Original PNG pixel height read from IHDR header. */
  heightPx: number;
  /**
   * Normalized horizontal ground-contact anchor inside the cropped PNG (0=left, 1=right).
   * Provisional `0.5` until per-sprite floor-diamond vertex alignment is calibrated.
   */
  anchorXRatio: number;
  /**
   * Normalized vertical ground-contact anchor inside the cropped PNG (0=top, 1=bottom).
   * Kenney PNGs are tightly cropped with 0 px bottom padding, so floor baseline sits at 1.0.
   */
  anchorYRatio: number;
  /** Whether anchor ratios still require visual calibration in the 34.81° canvas. */
  provisional: boolean;
}

/** Complete typed catalog entry for one Kenney Isometric asset family. */
export interface KenneyAssetDef {
  /** Stable unique asset identifier matching the Kenney base family name. */
  id: string;
  /** Localized display names for UI inventory cards and tooltips. */
  name: { tr: string; en: string };
  /** Inventory browsing category. */
  category: AssetCategory;
  /** Design role (never `'structural'` in the player-facing catalog). */
  role: Exclude<AssetRole, 'structural'>;
  /** Target placement surface/layer. */
  layer: PlacementLayer;
  /** Room archetypes where this asset naturally belongs. */
  roomTags: readonly string[];
  /** Explicit list of verified directional variants available in the library. */
  availableDirections: readonly KenneyDirection[];
  /** Any cardinal directions known to be missing from the uploaded asset pack. */
  missingDirections: readonly KenneyDirection[];
  /** Exact source dimensions, filenames, and anchor calibration per direction. */
  renderMeta: Partial<Record<KenneyDirection, DirectionalRenderMetadata>>;
  /** Estimated logical footprint in tile units (relative to default `SE` facing). */
  footprint: FurnitureFootprint;
  /** True if smaller `tabletop` props may rest on top of this object. */
  supportsTabletop: boolean;
  /** True if players can place this item directly on floor/rug/wall/ceiling without a parent. */
  canPlaceIndependently: boolean;
  /** Overall spatial calibration state for this catalog entry. */
  calibrationStatus: CalibrationStatus;
}

/** Single placed instance inside a room's free-placement layout (supports multi-instance). */
export type FurnitureTone = 'natural' | 'warm' | 'cool' | 'sage';
export interface PlacedFurnitureInstance {
  /** Unique per-instance key (allows placing multiple identical chairs/lamps/plants). */
  instanceId: string;
  /** Foreign key referencing `KenneyAssetDef.id`. */
  assetId: string;
  /** Active facing direction (must be in the asset's `availableDirections`). */
  direction: KenneyDirection;
  /** Optional visual tint for supported furniture. */
  tone?: FurnitureTone;
  /** Logical X coordinate in tile units (continuous or snapped). */
  x: number;
  /** Logical Z coordinate in tile units (continuous or snapped). */
  z: number;
  /** Optional vertical elevation offset in tile units (wall/ceiling/tabletop). */
  elevation?: number;
  /** Parent `instanceId` when placed on a `supportsTabletop` surface. */
  parentInstanceId?: string;
  /** Timestamp (ms) when the instance was added. */
  addedAt: number;
}

/** Independent per-room free-placement state (future persistence contract). */
export interface RoomLayoutState {
  roomId: string;
  gridCols: number;
  gridRows: number;
  items: PlacedFurnitureInstance[];
  /** Optional finish indices. Older layouts use the default finishes. */
  surfaces?: { wall: number; floor: number };
  updatedAt: number;
}
