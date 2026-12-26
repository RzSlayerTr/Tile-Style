/**
 * Pure, deterministic spatial engine for Tile & Style's Free-Placement Home Design system.
 *
 * Intentionally free of React, DOM, browser APIs, localStorage, and Vite so all
 * projection math, rotation logic, collision checks, parent-child operations, and
 * depth sorting remain strictly testable in Node.
 *
 * PROVISIONAL CALIBRATION NOTICE:
 * The Kenney Isometric pack slope (`FREE_ISO_SLOPE = 0.6952`, ~34.81°) was measured
 * directly from `floorFull_SE.png` (208x152 px). All default tile-to-pixel scales,
 * wall heights, elevation scales, and catalog footprints/anchors remain provisional
 * until visually verified inside a rendered room canvas.
 */

import {
  KENNEY_DIRECTIONS,
  type KenneyAssetDef,
  type KenneyDirection,
  type PlacementLayer,
  type PlacedFurnitureInstance,
  type RoomLayoutState,
} from './freePlacementTypes';
import { getKenneyAssetById } from './kenneyCatalog';

// ---------------------------------------------------------------------------
// Constants & Calibration Assumptions
// ---------------------------------------------------------------------------

/** Measured isometric ground-plane slope of the Kenney Isometric library (~34.81°). */
export const FREE_ISO_SLOPE = 0.6952;

/** Equivalent isometric projection angle in degrees derived from `FREE_ISO_SLOPE`. */
export const FREE_ISO_ANGLE_DEG = (Math.atan(FREE_ISO_SLOPE) * 180) / Math.PI;

/**
 * Provisional half-tile width in native Kenney sprite pixels.
 * Based on `floorFull_SE.png` spanning 208 px tip-to-tip horizontally (208 / 2 = 104).
 */
export const DEFAULT_TILE_HALF_WIDTH_PX = 104;

/**
 * Provisional vertical pixels per 1.0 tile of elevation `y` at scale = 1.0.
 * Requires visual calibration once walls/ceilings are rendered in the room scene.
 */
export const DEFAULT_ELEVATION_UNIT_PX = 104;

/** Provisional default room wall height in logical tile units. */
export const DEFAULT_WALL_HEIGHT_TILES = 2.6;

/** Tolerance for wall-plane attachment detection (`x ≈ 0` or `z ≈ 0`). */
export const DEFAULT_WALL_TOLERANCE = 0.05;

/** Floating-point epsilon so touching edges and exact boundaries remain valid. */
export const SPATIAL_EPSILON = 1e-6;

/** Valid placement layer set for runtime schema/malformed-input validation. */
const VALID_LAYERS = new Set<PlacementLayer>(['floor', 'rug', 'wall', 'tabletop', 'ceiling']);

/** Valid cardinal direction set for runtime validation. */
const VALID_DIRECTIONS = new Set<KenneyDirection>(KENNEY_DIRECTIONS);

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface WorldPoint3D {
  x: number;
  z: number;
  y?: number;
}

export interface ScreenPoint2D {
  x: number;
  y: number;
}

export type WallSide = 'back_left' | 'back_right' | 'front_left' | 'front_right';
type RoomDimensions = Pick<RoomLayoutState, 'gridCols' | 'gridRows'>;

export interface FreeIsoViewportConfig {
  /** Screen X pixel coordinate of logical world origin `(0, 0, 0)` (back corner). */
  originX: number;
  /** Screen Y pixel coordinate of logical world origin `(0, 0, 0)` (back corner). */
  originY: number;
  /** Uniform display scale multiplier (must be finite and > 0). */
  scale: number;
  /** Horizontal half-width of one logical tile at `scale = 1`. */
  tileHalfWidthPx: number;
  /** Vertical pixels per 1.0 logical elevation unit at `scale = 1`. */
  elevationUnitPx: number;
}

export interface ResponsiveViewportOptions {
  /** Fraction of viewport reserved as margin on each side (default 0.08). */
  paddingRatio?: number;
  /** Wall elevation included when vertically framing the room (default 2.6). */
  wallHeightTiles?: number;
  /** Base native half-tile width in px (default 104). */
  tileHalfWidthPx?: number;
  /** Base native vertical px per elevation tile (default 104). */
  elevationUnitPx?: number;
}

export interface RotatedFootprint {
  /** Logical span along the room X axis in the active direction. */
  widthX: number;
  /** Logical span along the room Z axis in the active direction. */
  depthZ: number;
  /** Logical height in tile units (invariant under horizontal rotation). */
  heightTiles: number;
  /** True when `NE`/`SW` swaps the catalog `SE`-relative `widthTiles`/`depthTiles`. */
  swapped: boolean;
}

export interface LogicalBounds2D {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  width: number;
  depth: number;
}

export interface WallPlacementBounds {
  wallSide: WallSide;
  minU: number;
  maxU: number;
  minY: number;
  maxY: number;
  span: number;
  thickness: number;
}

export type ExclusionZone =
  | {
      id: string;
      kind: 'floor';
      minX: number;
      maxX: number;
      minZ: number;
      maxZ: number;
      /** Layers blocked by this zone (defaults to `['floor']`). */
      blocksLayers?: readonly PlacementLayer[];
    }
  | {
      id: string;
      kind: 'wall';
      wallSide: WallSide;
      minU: number;
      maxU: number;
      minY: number;
      maxY: number;
    };

export interface PlacementOptions {
  /** Optional structural exclusion zones (doorways, floor hatches, windows). */
  exclusionZones?: readonly ExclusionZone[];
  /** Room wall height ceiling for wall-mounted items (default 2.6). */
  wallHeightTiles?: number;
  /** Tolerance for determining wall contact at `x ≈ 0` or `z ≈ 0` (default 0.05). */
  wallTolerance?: number;
  /** Whether overlapping rugs on the `rug` layer are permitted (default false). */
  allowRugOverlap?: boolean;
  /** Optional asset resolver override (defaults to `getKenneyAssetById`). */
  resolveAsset?: (assetId: string) => KenneyAssetDef | undefined;
}

export type RejectionReason =
  | 'INVALID_ROOM_DIMENSIONS'
  | 'UNKNOWN_ASSET'
  | 'INVALID_DIRECTION'
  | 'INVALID_COORDINATE'
  | 'DUPLICATE_INSTANCE_ID'
  | 'INVALID_LAYER'
  | 'OUT_OF_BOUNDS'
  | 'IN_EXCLUSION_ZONE'
  | 'COLLISION_FLOOR'
  | 'COLLISION_RUG'
  | 'COLLISION_WALL'
  | 'COLLISION_CEILING'
  | 'COLLISION_TABLETOP'
  | 'NOT_ON_WALL'
  | 'WALL_HEIGHT_EXCEEDED'
  | 'MISSING_TABLETOP_PARENT'
  | 'PARENT_NOT_FOUND'
  | 'PARENT_NOT_TABLETOP_SUPPORT'
  | 'PARENT_IS_TABLETOP_CHILD'
  | 'PARENT_SELF_REFERENCE'
  | 'TABLETOP_OUT_OF_PARENT_BOUNDS'
  | 'UNEXPECTED_PARENT_FOR_LAYER'
  | 'CYCLE_IN_PARENT_CHAIN';

export interface ValidationIssue {
  reason: RejectionReason;
  instanceId?: string;
  otherInstanceId?: string;
  zoneId?: string;
  message: string;
}

export interface PlacementValidationResult {
  valid: boolean;
  errors: ValidationIssue[];
}

export interface RoomLayoutValidationResult {
  valid: boolean;
  errors: ValidationIssue[];
  checkedCount: number;
}

export interface LayoutMutationResult {
  ok: boolean;
  layout: RoomLayoutState;
  instance?: PlacedFurnitureInstance;
  errors: ValidationIssue[];
}

export interface RotateInstanceResult extends LayoutMutationResult {
  previousDirection?: KenneyDirection;
  nextDirection?: KenneyDirection;
  skippedDirections: KenneyDirection[];
}

export interface RemoveInstanceResult {
  ok: boolean;
  layout: RoomLayoutState;
  removed?: PlacedFurnitureInstance;
  /** Attached tabletop children removed with the parent so callers can return them to inventory. */
  detachedChildren: PlacedFurnitureInstance[];
}

// ---------------------------------------------------------------------------
// Internal Helpers
// ---------------------------------------------------------------------------

function defaultResolveAsset(assetId: string): KenneyAssetDef | undefined {
  return getKenneyAssetById(assetId);
}

function isFinitePositive(n: unknown): n is number {
  return typeof n === 'number' && Number.isFinite(n) && n > 0;
}

function isFiniteNumber(n: unknown): n is number {
  return typeof n === 'number' && Number.isFinite(n);
}

function rectsOverlap2D(
  aMinX: number,
  aMaxX: number,
  aMinZ: number,
  aMaxZ: number,
  bMinX: number,
  bMaxX: number,
  bMinZ: number,
  bMaxZ: number,
  eps = SPATIAL_EPSILON
): boolean {
  return (
    aMinX < bMaxX - eps &&
    aMaxX > bMinX + eps &&
    aMinZ < bMaxZ - eps &&
    aMaxZ > bMinZ + eps
  );
}

function isRectContained(
  innerMinX: number,
  innerMaxX: number,
  innerMinZ: number,
  innerMaxZ: number,
  outerMinX: number,
  outerMaxX: number,
  outerMinZ: number,
  outerMaxZ: number,
  eps = SPATIAL_EPSILON
): boolean {
  return (
    innerMinX >= outerMinX - eps &&
    innerMaxX <= outerMaxX + eps &&
    innerMinZ >= outerMinZ - eps &&
    innerMaxZ <= outerMaxZ + eps
  );
}

function getResolver(options?: PlacementOptions): (id: string) => KenneyAssetDef | undefined {
  return options?.resolveAsset ?? defaultResolveAsset;
}

// ---------------------------------------------------------------------------
// 1. Isometric Projection & Viewport Helpers
// ---------------------------------------------------------------------------

/** Snap a coordinate to a positive grid increment (returns input unchanged if step <= 0). */
export function snapCoordinate(value: number, step?: number): number {
  if (!isFiniteNumber(value)) return value;
  if (!step || !isFinitePositive(step)) return value;
  return Math.round(value / step) * step;
}

/**
 * Forward projection from logical world coordinates `(x, z, y)` to screen pixels.
 *
 * Equations:
 * - `screenX = originX + (x - z) * tileHalfWidthPx * scale`
 * - `screenY = originY + (x + z) * (tileHalfWidthPx * FREE_ISO_SLOPE) * scale - y * elevationUnitPx * scale`
 */
export function projectWorldToScreen(
  point: WorldPoint3D,
  viewport: FreeIsoViewportConfig
): ScreenPoint2D {
  if (!isFinitePositive(viewport.scale) || !isFinitePositive(viewport.tileHalfWidthPx)) {
    throw new RangeError('Viewport scale and tileHalfWidthPx must be finite positive numbers.');
  }
  const y = point.y ?? 0;
  const tileHalfH = viewport.tileHalfWidthPx * FREE_ISO_SLOPE;
  const screenX =
    viewport.originX + (point.x - point.z) * viewport.tileHalfWidthPx * viewport.scale;
  const screenY =
    viewport.originY +
    (point.x + point.z) * tileHalfH * viewport.scale -
    y * viewport.elevationUnitPx * viewport.scale;
  return { x: screenX, y: screenY };
}

/**
 * Exact inverse projection from screen pixels onto the ground floor plane (`y = 0`).
 * Optionally snaps returned `(x, z)` to `snapStep`.
 */
export function screenToWorldFloor(
  screen: ScreenPoint2D,
  viewport: FreeIsoViewportConfig,
  snapStep?: number
): { x: number; z: number } {
  if (!isFinitePositive(viewport.scale) || !isFinitePositive(viewport.tileHalfWidthPx)) {
    throw new RangeError('Viewport scale and tileHalfWidthPx must be finite positive numbers.');
  }
  const tileHalfH = viewport.tileHalfWidthPx * FREE_ISO_SLOPE;
  const dx = (screen.x - viewport.originX) / (viewport.tileHalfWidthPx * viewport.scale);
  const dz = (screen.y - viewport.originY) / (tileHalfH * viewport.scale);
  const x = (dx + dz) / 2;
  const z = (dz - dx) / 2;
  return {
    x: snapCoordinate(x, snapStep),
    z: snapCoordinate(z, snapStep),
  };
}

/**
 * Convert a wall-plane coordinate `(u, elevation)` into world 3D coordinates.
 * - `back_left` lies on the `x = 0` wall plane running along `z = u`.
 * - `back_right` lies on the `z = 0` wall plane running along `x = u`.
 */
export function wallToWorldPoint(
  wallSide: WallSide,
  u: number,
  elevation: number,
  inwardOffset = 0,
  room?: RoomDimensions
): WorldPoint3D {
  if (wallSide === 'back_left') {
    return { x: inwardOffset, z: u, y: elevation };
  }
  if (wallSide === 'front_left') return { x: (room?.gridCols ?? 0) - inwardOffset, z: u, y: elevation };
  if (wallSide === 'front_right') return { x: u, z: (room?.gridRows ?? 0) - inwardOffset, y: elevation };
  return { x: u, z: inwardOffset, y: elevation };
}

/**
 * Determine which room wall plane (if any) a coordinate touches.
 * At the exact corner `(0, 0)`, prefers `back_left` unless `preferredWall` specifies otherwise.
 */
export function getWallSideForCoordinate(
  x: number,
  z: number,
  wallTolerance = DEFAULT_WALL_TOLERANCE,
  preferredWall: WallSide = 'back_left',
  room?: RoomDimensions
): WallSide | null {
  if (!isFiniteNumber(x) || !isFiniteNumber(z)) return null;
  const allWalls: { side: WallSide; distance: number }[] = [
    { side: 'back_left', distance: Math.abs(x) },
    { side: 'back_right', distance: Math.abs(z) },
    ...(room ? [
      { side: 'front_left' as const, distance: Math.abs(x - room.gridCols) },
      { side: 'front_right' as const, distance: Math.abs(z - room.gridRows) },
    ] : []),
  ];
  const walls = allWalls.filter((wall) => wall.distance <= wallTolerance + SPATIAL_EPSILON);
  walls.sort((a, b) => Math.abs(a.distance - b.distance) > SPATIAL_EPSILON
    ? a.distance - b.distance : Number(b.side === preferredWall) - Number(a.side === preferredWall));
  return walls[0]?.side ?? null;
}

/**
 * Compute a centered, aspect-preserving isometric viewport configuration that fits
 * the entire room volume (floor diamond + back wall height) inside a target pixel rectangle.
 */
export function createResponsiveViewport(
  room: { gridCols: number; gridRows: number },
  viewportWidth: number,
  viewportHeight: number,
  options?: ResponsiveViewportOptions
): FreeIsoViewportConfig {
  if (!isFinitePositive(room.gridCols) || !isFinitePositive(room.gridRows)) {
    throw new RangeError('Room gridCols and gridRows must be finite positive numbers.');
  }
  if (!isFinitePositive(viewportWidth) || !isFinitePositive(viewportHeight)) {
    throw new RangeError('Viewport width and height must be finite positive numbers.');
  }

  const paddingRatio = Math.max(0, Math.min(0.4, options?.paddingRatio ?? 0.08));
  const wallHeightTiles = Math.max(0, options?.wallHeightTiles ?? DEFAULT_WALL_HEIGHT_TILES);
  const tileHalfWidthPx = options?.tileHalfWidthPx ?? DEFAULT_TILE_HALF_WIDTH_PX;
  const elevationUnitPx = options?.elevationUnitPx ?? DEFAULT_ELEVATION_UNIT_PX;

  const unitViewport: FreeIsoViewportConfig = {
    originX: 0,
    originY: 0,
    scale: 1,
    tileHalfWidthPx,
    elevationUnitPx,
  };

  // Sample all 4 floor corners plus the 3 elevated back-wall corners
  const corners: WorldPoint3D[] = [
    { x: 0, z: 0, y: 0 },
    { x: room.gridCols, z: 0, y: 0 },
    { x: 0, z: room.gridRows, y: 0 },
    { x: room.gridCols, z: room.gridRows, y: 0 },
    { x: 0, z: 0, y: wallHeightTiles },
    { x: room.gridCols, z: 0, y: wallHeightTiles },
    { x: 0, z: room.gridRows, y: wallHeightTiles },
  ];

  let minScreenX = Infinity;
  let maxScreenX = -Infinity;
  let minScreenY = Infinity;
  let maxScreenY = -Infinity;

  for (const c of corners) {
    const p = projectWorldToScreen(c, unitViewport);
    if (p.x < minScreenX) minScreenX = p.x;
    if (p.x > maxScreenX) maxScreenX = p.x;
    if (p.y < minScreenY) minScreenY = p.y;
    if (p.y > maxScreenY) maxScreenY = p.y;
  }

  const contentW = Math.max(SPATIAL_EPSILON, maxScreenX - minScreenX);
  const contentH = Math.max(SPATIAL_EPSILON, maxScreenY - minScreenY);

  const usableW = viewportWidth * (1 - paddingRatio * 2);
  const usableH = viewportHeight * (1 - paddingRatio * 2);
  const scale = Math.min(usableW / contentW, usableH / contentH);

  const contentCenterX = (minScreenX + maxScreenX) / 2;
  const contentCenterY = (minScreenY + maxScreenY) / 2;

  return {
    originX: viewportWidth / 2 - contentCenterX * scale,
    originY: viewportHeight / 2 - contentCenterY * scale,
    scale,
    tileHalfWidthPx,
    elevationUnitPx,
  };
}

// ---------------------------------------------------------------------------
// 2. Rotation & Logical Footprint Helpers
// ---------------------------------------------------------------------------

/** Rotate one cardinal step clockwise: `NE → SE → SW → NW → NE`. */
export function rotateDirectionCW(direction: KenneyDirection): KenneyDirection {
  const idx = KENNEY_DIRECTIONS.indexOf(direction);
  return KENNEY_DIRECTIONS[(idx + 1) % KENNEY_DIRECTIONS.length];
}

/** Rotate one cardinal step counter-clockwise: `NE → NW → SW → SE → NE`. */
export function rotateDirectionCCW(direction: KenneyDirection): KenneyDirection {
  const idx = KENNEY_DIRECTIONS.indexOf(direction);
  return KENNEY_DIRECTIONS[(idx + KENNEY_DIRECTIONS.length - 1) % KENNEY_DIRECTIONS.length];
}

/**
 * Find the next direction supported by `asset.availableDirections`, safely skipping
 * any missing directions (e.g., `bathroomCabinet` missing `SW`, `bathroomCabinetDrawer` missing `NE`).
 */
export function getNextAvailableDirection(
  asset: KenneyAssetDef,
  current: KenneyDirection,
  turn: 'cw' | 'ccw'
): { direction: KenneyDirection; skipped: KenneyDirection[] } {
  const available = new Set(asset.availableDirections);
  const step = turn === 'cw' ? rotateDirectionCW : rotateDirectionCCW;
  const skipped: KenneyDirection[] = [];

  if (available.size === 0) {
    return { direction: current, skipped };
  }

  let candidate = step(current);
  for (let i = 0; i < KENNEY_DIRECTIONS.length; i++) {
    if (available.has(candidate)) {
      return { direction: candidate, skipped };
    }
    skipped.push(candidate);
    candidate = step(candidate);
  }

  return { direction: current, skipped };
}

/**
 * Compute logical room-axis footprint spans independent of PNG pixel dimensions.
 * Catalog footprints are defined relative to `SE`; `NE` and `SW` represent 90° turns
 * and swap `widthTiles` / `depthTiles`. Square footprints stay identical numerically.
 */
export function getRotatedFootprint(
  asset: Pick<KenneyAssetDef, 'footprint'>,
  direction: KenneyDirection
): RotatedFootprint {
  const swapped = direction === 'NE' || direction === 'SW';
  return {
    widthX: swapped ? asset.footprint.depthTiles : asset.footprint.widthTiles,
    depthZ: swapped ? asset.footprint.widthTiles : asset.footprint.depthTiles,
    heightTiles: asset.footprint.heightTiles,
    swapped,
  };
}

/**
 * Return the logical horizontal AABB for an instance whose `(x, z)` is its **footprint center**.
 * This anchor convention keeps in-place rotation pivoted cleanly around the object center
 * and remains completely independent of raster PNG anchor ratios (`anchorXRatio/anchorYRatio`).
 */
export function getInstanceBounds(
  instance: Pick<PlacedFurnitureInstance, 'x' | 'z' | 'direction'>,
  asset: Pick<KenneyAssetDef, 'footprint'>
): LogicalBounds2D {
  const fp = getRotatedFootprint(asset, instance.direction);
  const halfW = fp.widthX / 2;
  const halfD = fp.depthZ / 2;
  return {
    minX: instance.x - halfW,
    maxX: instance.x + halfW,
    minZ: instance.z - halfD,
    maxZ: instance.z + halfD,
    width: fp.widthX,
    depth: fp.depthZ,
  };
}

/**
 * Return the 2D wall-plane rectangle `(u, y)` for a `wall`-layer item.
 * `back_left` uses `u = z` (at `x ≈ 0`); `back_right` uses `u = x` (at `z ≈ 0`).
 */
export function getWallPlacementBounds(
  instance: Pick<PlacedFurnitureInstance, 'x' | 'z' | 'elevation' | 'direction'>,
  asset: Pick<KenneyAssetDef, 'footprint'>,
  wallTolerance = DEFAULT_WALL_TOLERANCE,
  room?: RoomDimensions
): WallPlacementBounds | null {
  const preferredWall: WallSide = room
    ? instance.direction === 'NE' && Math.abs(instance.z) <= wallTolerance ? 'back_right'
      : instance.direction === 'NW' && Math.abs(instance.x) <= wallTolerance ? 'back_left'
      : ({ SE: 'back_left', SW: 'back_right', NW: 'front_left', NE: 'front_right' } as const)[instance.direction]
    : instance.direction === 'NE' || instance.direction === 'SW' ? 'back_right' : 'back_left';
  const wallSide = getWallSideForCoordinate(instance.x, instance.z, wallTolerance, preferredWall, room);
  if (!wallSide) return null;

  const span = asset.footprint.widthTiles;
  const thickness = asset.footprint.depthTiles;
  const u = wallSide === 'back_left' || wallSide === 'front_left' ? instance.z : instance.x;
  const elev = instance.elevation ?? 0;

  return {
    wallSide,
    minU: u - span / 2,
    maxU: u + span / 2,
    minY: elev,
    maxY: elev + asset.footprint.heightTiles,
    span,
    thickness,
  };
}

/** Compute the recommended elevation (`y`) for a tabletop child resting on a parent surface. */
export function getParentTabletopElevation(
  parent: Pick<PlacedFurnitureInstance, 'elevation'>,
  parentAsset: Pick<KenneyAssetDef, 'footprint'>
): number {
  return (parent.elevation ?? 0) + parentAsset.footprint.heightTiles;
}

// ---------------------------------------------------------------------------
// 3. Deterministic Instance ID Generation
// ---------------------------------------------------------------------------

/** Generate a deterministic unique instance ID (never uses randomness or wall-clock time). */
export function generateInstanceId(
  assetId: string,
  existingIds: ReadonlySet<string> | readonly string[],
  startIndex = 1
): string {
  const taken = existingIds instanceof Set ? existingIds : new Set(existingIds);
  let idx = Math.max(1, Math.floor(startIndex));
  while (taken.has(`${assetId}_${idx}`)) {
    idx += 1;
  }
  return `${assetId}_${idx}`;
}

// ---------------------------------------------------------------------------
// 4. Collision & Boundary Validation
// ---------------------------------------------------------------------------

function detectParentCycle(
  startId: string,
  byId: ReadonlyMap<string, PlacedFurnitureInstance>
): boolean {
  const visited = new Set<string>();
  let currId: string | undefined = startId;
  while (currId) {
    if (visited.has(currId)) return true;
    visited.add(currId);
    const node = byId.get(currId);
    if (!node) return false;
    currId = node.parentInstanceId;
  }
  return false;
}

/**
 * Validate placing or updating a single `candidate` instance inside `layout`.
 * Checks metadata, finiteness, boundaries, exclusion zones, wall/ceiling rules,
 * tabletop parent validity & surface bounds, and pairwise collisions.
 *
 * When validating an existing instance during move/rotate, pass `ignoreIds` to skip
 * colliding against its own previous state (and any children moving with it).
 */
export function validateInstancePlacement(
  layout: RoomLayoutState,
  candidate: PlacedFurnitureInstance,
  options?: PlacementOptions & { ignoreIds?: ReadonlySet<string> }
): PlacementValidationResult {
  const errors: ValidationIssue[] = [];
  const resolveAsset = getResolver(options);
  const wallHeightTiles = options?.wallHeightTiles ?? DEFAULT_WALL_HEIGHT_TILES;
  const wallTolerance = options?.wallTolerance ?? DEFAULT_WALL_TOLERANCE;
  const allowRugOverlap = options?.allowRugOverlap ?? false;
  const exclusionZones = options?.exclusionZones ?? [];
  const ignoreIds = options?.ignoreIds;

  if (!isFinitePositive(layout.gridCols) || !isFinitePositive(layout.gridRows)) {
    errors.push({
      reason: 'INVALID_ROOM_DIMENSIONS',
      instanceId: candidate?.instanceId,
      message: `Room dimensions must be finite positive numbers (got ${layout.gridCols}x${layout.gridRows}).`,
    });
    return { valid: false, errors };
  }

  if (!candidate || typeof candidate.instanceId !== 'string' || !candidate.instanceId.trim()) {
    errors.push({
      reason: 'INVALID_COORDINATE',
      message: 'Instance must have a non-empty string instanceId.',
    });
    return { valid: false, errors };
  }

  const asset = resolveAsset(candidate.assetId);
  if (!asset) {
    errors.push({
      reason: 'UNKNOWN_ASSET',
      instanceId: candidate.instanceId,
      message: `Unknown Kenney asset id "${candidate.assetId}".`,
    });
    return { valid: false, errors };
  }

  if (!VALID_LAYERS.has(asset.layer)) {
    errors.push({
      reason: 'INVALID_LAYER',
      instanceId: candidate.instanceId,
      message: `Invalid placement layer "${String(asset.layer)}" on asset "${asset.id}".`,
    });
    return { valid: false, errors };
  }

  if (!VALID_DIRECTIONS.has(candidate.direction) || !asset.availableDirections.includes(candidate.direction)) {
    errors.push({
      reason: 'INVALID_DIRECTION',
      instanceId: candidate.instanceId,
      message: `Direction "${String(candidate.direction)}" is not available for asset "${asset.id}".`,
    });
  }

  if (
    !isFiniteNumber(candidate.x) ||
    !isFiniteNumber(candidate.z) ||
    (candidate.elevation !== undefined && !isFiniteNumber(candidate.elevation))
  ) {
    errors.push({
      reason: 'INVALID_COORDINATE',
      instanceId: candidate.instanceId,
      message: `Instance "${candidate.instanceId}" has non-finite coordinates.`,
    });
    return { valid: false, errors };
  }

  const itemsById = new Map<string, PlacedFurnitureInstance>();
  for (const item of layout.items) {
    if (!item || typeof item.instanceId !== 'string') continue;
    if (ignoreIds?.has(item.instanceId)) continue;
    if (item.instanceId === candidate.instanceId) {
      errors.push({
        reason: 'DUPLICATE_INSTANCE_ID',
        instanceId: candidate.instanceId,
        message: `Duplicate instanceId "${candidate.instanceId}" already exists in room.`,
      });
    } else {
      itemsById.set(item.instanceId, item);
    }
  }

  // Also include candidate in a temporary map for cycle checks
  const tempById = new Map(itemsById);
  tempById.set(candidate.instanceId, candidate);

  // Use valid fallback direction only for geometric checks if caller passed invalid direction
  const geoDir = VALID_DIRECTIONS.has(candidate.direction)
    ? candidate.direction
    : (asset.availableDirections[0] ?? 'SE');
  const bounds = getInstanceBounds({ x: candidate.x, z: candidate.z, direction: geoDir }, asset);
  const elev = candidate.elevation ?? 0;

  // Parent linkage validation by layer
  if (asset.layer === 'tabletop') {
    if (!candidate.parentInstanceId) {
      errors.push({
        reason: 'MISSING_TABLETOP_PARENT',
        instanceId: candidate.instanceId,
        message: `Tabletop asset "${asset.id}" requires a parentInstanceId.`,
      });
    } else if (candidate.parentInstanceId === candidate.instanceId) {
      errors.push({
        reason: 'PARENT_SELF_REFERENCE',
        instanceId: candidate.instanceId,
        message: `Instance "${candidate.instanceId}" cannot be its own parent.`,
      });
    } else if (detectParentCycle(candidate.instanceId, tempById)) {
      errors.push({
        reason: 'CYCLE_IN_PARENT_CHAIN',
        instanceId: candidate.instanceId,
        message: `Parent chain for "${candidate.instanceId}" contains a cycle.`,
      });
    } else {
      const parent = itemsById.get(candidate.parentInstanceId);
      if (!parent) {
        errors.push({
          reason: 'PARENT_NOT_FOUND',
          instanceId: candidate.instanceId,
          otherInstanceId: candidate.parentInstanceId,
          message: `Tabletop parent "${candidate.parentInstanceId}" does not exist in room.`,
        });
      } else {
        const parentAsset = resolveAsset(parent.assetId);
        if (!parentAsset || !parentAsset.supportsTabletop) {
          errors.push({
            reason: 'PARENT_NOT_TABLETOP_SUPPORT',
            instanceId: candidate.instanceId,
            otherInstanceId: parent.instanceId,
            message: `Parent "${parent.instanceId}" (${parent.assetId}) does not support tabletop items.`,
          });
        } else if (parentAsset.layer === 'tabletop') {
          errors.push({
            reason: 'PARENT_IS_TABLETOP_CHILD',
            instanceId: candidate.instanceId,
            otherInstanceId: parent.instanceId,
            message: `Tabletop item "${candidate.instanceId}" cannot be stacked on another tabletop item.`,
          });
        } else {
          const parentBounds = getInstanceBounds(parent, parentAsset);
          if (
            !isRectContained(
              bounds.minX,
              bounds.maxX,
              bounds.minZ,
              bounds.maxZ,
              parentBounds.minX,
              parentBounds.maxX,
              parentBounds.minZ,
              parentBounds.maxZ
            )
          ) {
            errors.push({
              reason: 'TABLETOP_OUT_OF_PARENT_BOUNDS',
              instanceId: candidate.instanceId,
              otherInstanceId: parent.instanceId,
              message: `Tabletop item "${candidate.instanceId}" extends beyond parent "${parent.instanceId}" surface bounds.`,
            });
          }

          // Check sibling tabletop collisions on the same parent
          for (const other of itemsById.values()) {
            if (other.parentInstanceId !== candidate.parentInstanceId) continue;
            const otherAsset = resolveAsset(other.assetId);
            if (!otherAsset || otherAsset.layer !== 'tabletop') continue;
            const otherBounds = getInstanceBounds(other, otherAsset);
            if (
              rectsOverlap2D(
                bounds.minX,
                bounds.maxX,
                bounds.minZ,
                bounds.maxZ,
                otherBounds.minX,
                otherBounds.maxX,
                otherBounds.minZ,
                otherBounds.maxZ
              )
            ) {
              errors.push({
                reason: 'COLLISION_TABLETOP',
                instanceId: candidate.instanceId,
                otherInstanceId: other.instanceId,
                message: `Tabletop item "${candidate.instanceId}" overlaps sibling "${other.instanceId}".`,
              });
            }
          }
        }
      }
    }
    return { valid: errors.length === 0, errors };
  }

  // Non-tabletop items must not carry a parentInstanceId
  if (candidate.parentInstanceId !== undefined) {
    errors.push({
      reason: 'UNEXPECTED_PARENT_FOR_LAYER',
      instanceId: candidate.instanceId,
      otherInstanceId: candidate.parentInstanceId,
      message: `Layer "${asset.layer}" item "${candidate.instanceId}" cannot specify parentInstanceId.`,
    });
  }

  // Wall-mounted checks
  if (asset.layer === 'wall') {
    const wallBounds = getWallPlacementBounds(
      { x: candidate.x, z: candidate.z, elevation: elev, direction: geoDir },
      asset,
      wallTolerance,
      layout
    );
    if (!wallBounds) {
      errors.push({
        reason: 'NOT_ON_WALL',
        instanceId: candidate.instanceId,
        message: `Wall item "${candidate.instanceId}" must lie along a room wall.`,
      });
      return { valid: false, errors };
    }

    const wallLength = wallBounds.wallSide === 'back_left' || wallBounds.wallSide === 'front_left'
      ? layout.gridRows : layout.gridCols;
    if (wallBounds.minU < -SPATIAL_EPSILON || wallBounds.maxU > wallLength + SPATIAL_EPSILON) {
      errors.push({
        reason: 'OUT_OF_BOUNDS',
        instanceId: candidate.instanceId,
        message: `Wall item "${candidate.instanceId}" exceeds ${wallBounds.wallSide} wall length [0, ${wallLength}].`,
      });
    }
    if (wallBounds.minY < -SPATIAL_EPSILON || wallBounds.maxY > wallHeightTiles + SPATIAL_EPSILON) {
      errors.push({
        reason: 'WALL_HEIGHT_EXCEEDED',
        instanceId: candidate.instanceId,
        message: `Wall item "${candidate.instanceId}" exceeds wall height [0, ${wallHeightTiles}].`,
      });
    }

    for (const zone of exclusionZones) {
      if (zone.kind !== 'wall' || zone.wallSide !== wallBounds.wallSide) continue;
      if (
        rectsOverlap2D(
          wallBounds.minU,
          wallBounds.maxU,
          wallBounds.minY,
          wallBounds.maxY,
          zone.minU,
          zone.maxU,
          zone.minY,
          zone.maxY
        )
      ) {
        errors.push({
          reason: 'IN_EXCLUSION_ZONE',
          instanceId: candidate.instanceId,
          zoneId: zone.id,
          message: `Wall item "${candidate.instanceId}" intersects wall exclusion zone "${zone.id}".`,
        });
      }
    }

    for (const other of itemsById.values()) {
      const otherAsset = resolveAsset(other.assetId);
      if (!otherAsset || otherAsset.layer !== 'wall') continue;
      const otherWall = getWallPlacementBounds(other, otherAsset, wallTolerance, layout);
      if (!otherWall || otherWall.wallSide !== wallBounds.wallSide) continue;
      if (
        rectsOverlap2D(
          wallBounds.minU,
          wallBounds.maxU,
          wallBounds.minY,
          wallBounds.maxY,
          otherWall.minU,
          otherWall.maxU,
          otherWall.minY,
          otherWall.maxY
        )
      ) {
        errors.push({
          reason: 'COLLISION_WALL',
          instanceId: candidate.instanceId,
          otherInstanceId: other.instanceId,
          message: `Wall item "${candidate.instanceId}" overlaps wall item "${other.instanceId}".`,
        });
      }
    }

    return { valid: errors.length === 0, errors };
  }

  // Floor, rug, and ceiling share horizontal room-bounds checks
  if (
    bounds.minX < -SPATIAL_EPSILON ||
    bounds.maxX > layout.gridCols + SPATIAL_EPSILON ||
    bounds.minZ < -SPATIAL_EPSILON ||
    bounds.maxZ > layout.gridRows + SPATIAL_EPSILON
  ) {
    errors.push({
      reason: 'OUT_OF_BOUNDS',
      instanceId: candidate.instanceId,
      message: `Item "${candidate.instanceId}" extends outside room bounds [0, ${layout.gridCols}] x [0, ${layout.gridRows}].`,
    });
  }

  // Structural exclusion zones (doorways, floor openings, etc.)
  for (const zone of exclusionZones) {
    if (zone.kind !== 'floor') continue;
    const blockedLayers = zone.blocksLayers ?? ['floor'];
    if (!blockedLayers.includes(asset.layer)) continue;
    if (
      rectsOverlap2D(
        bounds.minX,
        bounds.maxX,
        bounds.minZ,
        bounds.maxZ,
        zone.minX,
        zone.maxX,
        zone.minZ,
        zone.maxZ
      )
    ) {
      errors.push({
        reason: 'IN_EXCLUSION_ZONE',
        instanceId: candidate.instanceId,
        zoneId: zone.id,
        message: `Item "${candidate.instanceId}" intersects structural exclusion zone "${zone.id}".`,
      });
    }
  }

  // Same-layer pairwise collisions (floor-on-rug is explicitly allowed!)
  if (asset.layer === 'floor') {
    for (const other of itemsById.values()) {
      const otherAsset = resolveAsset(other.assetId);
      if (!otherAsset || otherAsset.layer !== 'floor') continue;
      const otherBounds = getInstanceBounds(other, otherAsset);
      if (
        rectsOverlap2D(
          bounds.minX,
          bounds.maxX,
          bounds.minZ,
          bounds.maxZ,
          otherBounds.minX,
          otherBounds.maxX,
          otherBounds.minZ,
          otherBounds.maxZ
        )
      ) {
        errors.push({
          reason: 'COLLISION_FLOOR',
          instanceId: candidate.instanceId,
          otherInstanceId: other.instanceId,
          message: `Floor item "${candidate.instanceId}" overlaps "${other.instanceId}".`,
        });
      }
    }
  } else if (asset.layer === 'rug' && !allowRugOverlap) {
    for (const other of itemsById.values()) {
      const otherAsset = resolveAsset(other.assetId);
      if (!otherAsset || otherAsset.layer !== 'rug') continue;
      const otherBounds = getInstanceBounds(other, otherAsset);
      if (
        rectsOverlap2D(
          bounds.minX,
          bounds.maxX,
          bounds.minZ,
          bounds.maxZ,
          otherBounds.minX,
          otherBounds.maxX,
          otherBounds.minZ,
          otherBounds.maxZ
        )
      ) {
        errors.push({
          reason: 'COLLISION_RUG',
          instanceId: candidate.instanceId,
          otherInstanceId: other.instanceId,
          message: `Rug "${candidate.instanceId}" overlaps rug "${other.instanceId}".`,
        });
      }
    }
  } else if (asset.layer === 'ceiling') {
    for (const other of itemsById.values()) {
      const otherAsset = resolveAsset(other.assetId);
      if (!otherAsset || otherAsset.layer !== 'ceiling') continue;
      const otherBounds = getInstanceBounds(other, otherAsset);
      if (
        rectsOverlap2D(
          bounds.minX,
          bounds.maxX,
          bounds.minZ,
          bounds.maxZ,
          otherBounds.minX,
          otherBounds.maxX,
          otherBounds.minZ,
          otherBounds.maxZ
        )
      ) {
        errors.push({
          reason: 'COLLISION_CEILING',
          instanceId: candidate.instanceId,
          otherInstanceId: other.instanceId,
          message: `Ceiling item "${candidate.instanceId}" overlaps "${other.instanceId}".`,
        });
      }
    }
  }

  return { valid: errors.length === 0, errors };
}

/**
 * Validate an entire room layout safely without throwing on malformed input.
 * Detects invalid room dimensions, unknown asset IDs, invalid directions,
 * non-finite coordinates, duplicate IDs, invalid layers, boundary violations,
 * exclusion zone conflicts, broken parent-child links, cycles, and collisions.
 */
export function validateRoomLayout(
  layout: unknown,
  options?: PlacementOptions
): RoomLayoutValidationResult {
  const errors: ValidationIssue[] = [];

  if (!layout || typeof layout !== 'object') {
    return {
      valid: false,
      checkedCount: 0,
      errors: [
        {
          reason: 'INVALID_ROOM_DIMENSIONS',
          message: 'Room layout must be a non-null object.',
        },
      ],
    };
  }

  const candidateLayout = layout as Partial<RoomLayoutState>;
  if (!isFinitePositive(candidateLayout.gridCols) || !isFinitePositive(candidateLayout.gridRows)) {
    errors.push({
      reason: 'INVALID_ROOM_DIMENSIONS',
      message: `Invalid room dimensions (${String(candidateLayout.gridCols)} x ${String(candidateLayout.gridRows)}).`,
    });
  }

  if (!Array.isArray(candidateLayout.items)) {
    errors.push({
      reason: 'INVALID_COORDINATE',
      message: 'Room layout items must be an array.',
    });
    return { valid: false, errors, checkedCount: 0 };
  }

  const safeLayout: RoomLayoutState = {
    roomId: typeof candidateLayout.roomId === 'string' ? candidateLayout.roomId : '',
    gridCols: isFinitePositive(candidateLayout.gridCols) ? candidateLayout.gridCols : 0,
    gridRows: isFinitePositive(candidateLayout.gridRows) ? candidateLayout.gridRows : 0,
    items: candidateLayout.items.filter(
      (item): item is PlacedFurnitureInstance => Boolean(item && typeof item === 'object')
    ),
    updatedAt: isFiniteNumber(candidateLayout.updatedAt) ? candidateLayout.updatedAt : 0,
  };

  if (safeLayout.gridCols === 0 || safeLayout.gridRows === 0) {
    return { valid: false, errors, checkedCount: candidateLayout.items.length };
  }

  const seenIds = new Set<string>();
  const duplicateIds = new Set<string>();

  for (const item of candidateLayout.items) {
    if (!item || typeof item !== 'object' || typeof item.instanceId !== 'string' || !item.instanceId.trim()) {
      errors.push({
        reason: 'INVALID_COORDINATE',
        message: 'Malformed item entry without a valid instanceId.',
      });
      continue;
    }
    if (seenIds.has(item.instanceId)) {
      duplicateIds.add(item.instanceId);
      errors.push({
        reason: 'DUPLICATE_INSTANCE_ID',
        instanceId: item.instanceId,
        message: `Duplicate instanceId "${item.instanceId}" found in layout.`,
      });
    } else {
      seenIds.add(item.instanceId);
    }
  }

  // Deduplicate symmetric pairwise collisions (A vs B and B vs A)
  const reportedPairs = new Set<string>();

  for (let i = 0; i < safeLayout.items.length; i++) {
    const item = safeLayout.items[i];
    if (typeof item.instanceId !== 'string' || !item.instanceId.trim()) continue;
    if (duplicateIds.has(item.instanceId)) continue;

    const rest: RoomLayoutState = {
      ...safeLayout,
      items: safeLayout.items.filter((other) => other !== item),
    };
    const res = validateInstancePlacement(rest, item, options);
    for (const err of res.errors) {
      if (
        err.otherInstanceId &&
        (err.reason === 'COLLISION_FLOOR' ||
          err.reason === 'COLLISION_RUG' ||
          err.reason === 'COLLISION_WALL' ||
          err.reason === 'COLLISION_CEILING' ||
          err.reason === 'COLLISION_TABLETOP')
      ) {
        const pairKey =
          item.instanceId < err.otherInstanceId
            ? `${err.reason}:${item.instanceId}:${err.otherInstanceId}`
            : `${err.reason}:${err.otherInstanceId}:${item.instanceId}`;
        if (reportedPairs.has(pairKey)) continue;
        reportedPairs.add(pairKey);
      }
      errors.push(err);
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    checkedCount: candidateLayout.items.length,
  };
}

// ---------------------------------------------------------------------------
// 5. Pure Multi-Instance & Parent-Child Operations
// ---------------------------------------------------------------------------

/** Add a new furniture instance immutably if validation passes. */
export function addFurnitureInstance(
  layout: RoomLayoutState,
  candidate: PlacedFurnitureInstance,
  options?: PlacementOptions
): LayoutMutationResult {
  const check = validateInstancePlacement(layout, candidate, options);
  if (!check.valid) {
    return { ok: false, layout, errors: check.errors };
  }
  const cloned: PlacedFurnitureInstance = { ...candidate };
  return {
    ok: true,
    layout: {
      ...layout,
      items: [...layout.items, cloned],
      updatedAt: candidate.addedAt,
    },
    instance: cloned,
    errors: [],
  };
}

/**
 * Move an existing furniture instance immutably.
 * When moving a parent that holds `tabletop` children, all direct children translate
 * by the exact same `(dx, dz)` delta and the entire group is validated atomically.
 */
export function moveFurnitureInstance(
  layout: RoomLayoutState,
  instanceId: string,
  target: {
    x: number;
    z: number;
    elevation?: number;
    parentInstanceId?: string;
    updatedAt?: number;
  },
  options?: PlacementOptions
): LayoutMutationResult {
  const resolveAsset = getResolver(options);
  const existing = layout.items.find((it) => it.instanceId === instanceId);
  if (!existing) {
    return {
      ok: false,
      layout,
      errors: [
        {
          reason: 'PARENT_NOT_FOUND',
          instanceId,
          message: `Cannot move missing instance "${instanceId}".`,
        },
      ],
    };
  }

  if (
    !isFiniteNumber(target.x) ||
    !isFiniteNumber(target.z) ||
    (target.elevation !== undefined && !isFiniteNumber(target.elevation))
  ) {
    return {
      ok: false,
      layout,
      errors: [
        {
          reason: 'INVALID_COORDINATE',
          instanceId,
          message: `Move target for "${instanceId}" contains non-finite coordinates.`,
        },
      ],
    };
  }

  const dx = target.x - existing.x;
  const dz = target.z - existing.z;
  const parentAsset = resolveAsset(existing.assetId);

  const movedParent: PlacedFurnitureInstance = {
    ...existing,
    x: target.x,
    z: target.z,
    ...(target.elevation !== undefined ? { elevation: target.elevation } : {}),
    ...(target.parentInstanceId !== undefined ? { parentInstanceId: target.parentInstanceId } : {}),
  };

  const directChildren = layout.items.filter((it) => it.parentInstanceId === instanceId);
  const movedChildren: PlacedFurnitureInstance[] = directChildren.map((child) => {
    const newElev =
      parentAsset && target.elevation !== undefined
        ? getParentTabletopElevation(movedParent, parentAsset)
        : child.elevation;
    return {
      ...child,
      x: child.x + dx,
      z: child.z + dz,
      ...(newElev !== undefined ? { elevation: newElev } : {}),
    };
  });

  const movedById = new Map<string, PlacedFurnitureInstance>();
  movedById.set(movedParent.instanceId, movedParent);
  for (const child of movedChildren) {
    movedById.set(child.instanceId, child);
  }

  const ignoreGroupIds = new Set(movedById.keys());
  const nextItems = layout.items.map((it) => movedById.get(it.instanceId) ?? it);
  const nextLayout: RoomLayoutState = {
    ...layout,
    items: nextItems,
    updatedAt: target.updatedAt ?? layout.updatedAt,
  };

  const errors: ValidationIssue[] = [];

  // Validate moved parent against static environment + non-moving items
  const parentCheck = validateInstancePlacement(layout, movedParent, {
    ...options,
    ignoreIds: ignoreGroupIds,
  });
  errors.push(...parentCheck.errors);

  // Validate each moved child against the new layout (excluding only itself so siblings still collide)
  for (const child of movedChildren) {
    const childCheck = validateInstancePlacement(nextLayout, child, {
      ...options,
      ignoreIds: new Set([child.instanceId]),
    });
    errors.push(...childCheck.errors);
  }

  if (errors.length > 0) {
    return { ok: false, layout, errors };
  }

  return {
    ok: true,
    layout: nextLayout,
    instance: movedParent,
    errors: [],
  };
}

/**
 * Rotate an existing instance clockwise or counter-clockwise using only directions
 * present in `asset.availableDirections` (skipping incomplete family gaps safely).
 * Validates the rotated footprint bounds, collisions, and any attached tabletop children.
 */
export function rotateFurnitureInstance(
  layout: RoomLayoutState,
  instanceId: string,
  turn: 'cw' | 'ccw',
  options?: PlacementOptions & { updatedAt?: number }
): RotateInstanceResult {
  const existing = layout.items.find((it) => it.instanceId === instanceId);
  if (!existing) {
    return {
      ok: false,
      layout,
      skippedDirections: [],
      errors: [
        {
          reason: 'PARENT_NOT_FOUND',
          instanceId,
          message: `Cannot rotate missing instance "${instanceId}".`,
        },
      ],
    };
  }

  const resolveAsset = getResolver(options);
  const asset = resolveAsset(existing.assetId);
  if (!asset) {
    return {
      ok: false,
      layout,
      skippedDirections: [],
      errors: [
        {
          reason: 'UNKNOWN_ASSET',
          instanceId,
          message: `Unknown Kenney asset id "${existing.assetId}".`,
        },
      ],
    };
  }

  const { direction: nextDirection, skipped } = getNextAvailableDirection(
    asset,
    existing.direction,
    turn
  );

  const rotated: PlacedFurnitureInstance = {
    ...existing,
    direction: nextDirection,
  };

  const nextItems = layout.items.map((it) => (it.instanceId === instanceId ? rotated : it));
  const nextLayout: RoomLayoutState = {
    ...layout,
    items: nextItems,
    updatedAt: options?.updatedAt ?? layout.updatedAt,
  };

  const errors: ValidationIssue[] = [];
  const check = validateInstancePlacement(layout, rotated, {
    ...options,
    ignoreIds: new Set([instanceId]),
  });
  errors.push(...check.errors);

  // Ensure every attached tabletop child still fits inside the parent's rotated surface
  const children = layout.items.filter((it) => it.parentInstanceId === instanceId);
  for (const child of children) {
    const childCheck = validateInstancePlacement(nextLayout, child, {
      ...options,
      ignoreIds: new Set([child.instanceId]),
    });
    errors.push(...childCheck.errors);
  }

  if (errors.length > 0) {
    return {
      ok: false,
      layout,
      previousDirection: existing.direction,
      nextDirection,
      skippedDirections: skipped,
      errors,
    };
  }

  return {
    ok: true,
    layout: nextLayout,
    instance: rotated,
    previousDirection: existing.direction,
    nextDirection,
    skippedDirections: skipped,
    errors: [],
  };
}

/**
 * Remove an instance from the room immutably.
 * If the removed item supports tabletop children, those children are removed from the
 * room layout AND returned in `detachedChildren` so callers can recover them cleanly
 * into the player's inventory instead of leaving orphan items or silently discarding them.
 */
export function removeFurnitureInstance(
  layout: RoomLayoutState,
  instanceId: string,
  updatedAt?: number
): RemoveInstanceResult {
  const removed = layout.items.find((it) => it.instanceId === instanceId);
  if (!removed) {
    return {
      ok: false,
      layout,
      detachedChildren: [],
    };
  }

  const detachedChildren = layout.items
    .filter((it) => it.parentInstanceId === instanceId)
    .map((child) => ({ ...child }));

  const dropIds = new Set<string>([instanceId, ...detachedChildren.map((c) => c.instanceId)]);
  const nextItems = layout.items.filter((it) => !dropIds.has(it.instanceId));

  return {
    ok: true,
    layout: {
      ...layout,
      items: nextItems,
      updatedAt: updatedAt ?? layout.updatedAt,
    },
    removed: { ...removed },
    detachedChildren,
  };
}

// ---------------------------------------------------------------------------
// 6. Deterministic Painter's-Order Depth Sorting
// ---------------------------------------------------------------------------

interface SortEntry {
  instance: PlacedFurnitureInstance;
  asset: KenneyAssetDef | undefined;
  bounds: LogicalBounds2D;
  tieKey: number;
  wallSide?: WallSide | null;
  wallU: number;
  elevation: number;
}

function makeFallbackEntry(
  instance: PlacedFurnitureInstance,
  asset: KenneyAssetDef | undefined,
  wallTolerance: number
): SortEntry {
  const bounds: LogicalBounds2D = asset
    ? getInstanceBounds(instance, asset)
    : {
        minX: instance.x,
        maxX: instance.x,
        minZ: instance.z,
        maxZ: instance.z,
        width: 0,
        depth: 0,
      };
  const cx = (bounds.minX + bounds.maxX) / 2;
  const cz = (bounds.minZ + bounds.maxZ) / 2;
  const wallInfo =
    asset?.layer === 'wall' ? getWallPlacementBounds(instance, asset, wallTolerance) : null;
  return {
    instance,
    asset,
    bounds,
    tieKey: cx + cz,
    wallSide: wallInfo?.wallSide ?? null,
    wallU: wallInfo ? (wallInfo.minU + wallInfo.maxU) / 2 : cx + cz,
    elevation: instance.elevation ?? 0,
  };
}

function compareSortEntries(a: SortEntry, b: SortEntry): number {
  if (Math.abs(a.tieKey - b.tieKey) > SPATIAL_EPSILON) {
    return a.tieKey - b.tieKey;
  }
  const aBack = a.bounds.minX + a.bounds.minZ;
  const bBack = b.bounds.minX + b.bounds.minZ;
  if (Math.abs(aBack - bBack) > SPATIAL_EPSILON) {
    return aBack - bBack;
  }
  if (Math.abs(a.bounds.minX - b.bounds.minX) > SPATIAL_EPSILON) {
    return a.bounds.minX - b.bounds.minX;
  }
  if (Math.abs(a.bounds.minZ - b.bounds.minZ) > SPATIAL_EPSILON) {
    return a.bounds.minZ - b.bounds.minZ;
  }
  if (Math.abs(a.elevation - b.elevation) > SPATIAL_EPSILON) {
    return a.elevation - b.elevation;
  }
  const assetCmp = a.instance.assetId.localeCompare(b.instance.assetId);
  if (assetCmp !== 0) return assetCmp;
  return a.instance.instanceId.localeCompare(b.instance.instanceId);
}

/**
 * Determine if footprint `a` is strictly behind footprint `b` in isometric painter's order
 * (camera at `(+∞, +∞)` looking toward `(0, 0)`).
 *
 * Unlike naive center-point `x + z` sorting, this compares full logical AABB extents and
 * screen-X silhouette overlap (`x - z` interval overlap).
 * Returns:
 * - `-1` if `a` must be drawn before (behind) `b`
 * - `1` if `b` must be drawn before (behind) `a`
 * - `0` if mutually independent in screen space
 */
export function compareFootprintDepth(a: LogicalBounds2D, b: LogicalBounds2D): -1 | 0 | 1 {
  const aMinSX = a.minX - a.maxZ;
  const aMaxSX = a.maxX - a.minZ;
  const bMinSX = b.minX - b.maxZ;
  const bMaxSX = b.maxX - b.minZ;

  const screenXOverlaps =
    aMaxSX > bMinSX + SPATIAL_EPSILON && bMaxSX > aMinSX + SPATIAL_EPSILON;

  const aBehindX = a.maxX <= b.minX + SPATIAL_EPSILON;
  const aBehindZ = a.maxZ <= b.minZ + SPATIAL_EPSILON;
  const bBehindX = b.maxX <= a.minX + SPATIAL_EPSILON;
  const bBehindZ = b.maxZ <= a.minZ + SPATIAL_EPSILON;

  if (aBehindX && aBehindZ) return -1;
  if (bBehindX && bBehindZ) return 1;

  if (screenXOverlaps) {
    const aBehind = (aBehindX && !bBehindZ) || (aBehindZ && !bBehindX);
    const bBehind = (bBehindX && !aBehindZ) || (bBehindZ && !aBehindX);
    if (aBehind && !bBehind) return -1;
    if (bBehind && !aBehind) return 1;
  }

  return 0;
}

/**
 * Topological sort using Kahn's algorithm with deterministic fallback tie-breaking.
 * If a malformed overlapping cycle occurs, safely breaks it by emitting the remaining
 * entry with the smallest deterministic tie-breaker key.
 */
function topologicalSortEntries(entries: readonly SortEntry[]): SortEntry[] {
  const n = entries.length;
  if (n <= 1) return [...entries];

  const inDegree = new Array<number>(n).fill(0);
  const adj: number[][] = Array.from({ length: n }, () => []);

  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const rel = compareFootprintDepth(entries[i].bounds, entries[j].bounds);
      if (rel === -1) {
        adj[i].push(j);
        inDegree[j] += 1;
      } else if (rel === 1) {
        adj[j].push(i);
        inDegree[i] += 1;
      }
    }
  }

  const emitted = new Array<boolean>(n).fill(false);
  const result: SortEntry[] = [];

  for (let step = 0; step < n; step++) {
    // Pick smallest ready node (inDegree === 0)
    let bestIdx = -1;
    for (let i = 0; i < n; i++) {
      if (emitted[i] || inDegree[i] !== 0) continue;
      if (bestIdx === -1 || compareSortEntries(entries[i], entries[bestIdx]) < 0) {
        bestIdx = i;
      }
    }

    // Cycle fallback: pick smallest remaining un-emitted node deterministically
    if (bestIdx === -1) {
      for (let i = 0; i < n; i++) {
        if (emitted[i]) continue;
        if (bestIdx === -1 || compareSortEntries(entries[i], entries[bestIdx]) < 0) {
          bestIdx = i;
        }
      }
    }

    emitted[bestIdx] = true;
    result.push(entries[bestIdx]);
    for (const next of adj[bestIdx]) {
      inDegree[next] = Math.max(0, inDegree[next] - 1);
    }
  }

  return result;
}

/**
 * Sort all instances in deterministic painter's draw order (back-to-front).
 *
 * Layer bands:
 * 1. `rug` (under all floor furniture)
 * 2. `wall` (on back walls, sorted by wall side → elevation → position)
 * 3. `floor` (topological footprint AABB DAG sort, avoiding naive center-point bugs),
 *    with each parent's `tabletop` children emitted immediately after their parent
 * 4. `ceiling` (above everything else)
 *
 * Any malformed/orphan items (e.g., missing parent or unknown asset) are preserved
 * deterministically at the end of the `floor` band rather than dropped silently.
 */
export function sortPlacedInstancesForRender(
  layout: RoomLayoutState,
  options?: Pick<PlacementOptions, 'resolveAsset' | 'wallTolerance'>
): PlacedFurnitureInstance[] {
  const resolveAsset = options?.resolveAsset ?? defaultResolveAsset;
  const wallTolerance = options?.wallTolerance ?? DEFAULT_WALL_TOLERANCE;

  const rugs: SortEntry[] = [];
  const walls: SortEntry[] = [];
  const floors: SortEntry[] = [];
  const ceilings: SortEntry[] = [];
  const childrenByParent = new Map<string, SortEntry[]>();
  const floorIds = new Set<string>();

  for (const inst of layout.items) {
    if (!inst || typeof inst !== 'object') continue;
    const asset = resolveAsset(inst.assetId);
    const entry = makeFallbackEntry(inst, asset, wallTolerance);
    const layer = asset?.layer ?? 'floor';

    if (layer === 'rug') {
      rugs.push(entry);
    } else if (layer === 'wall') {
      walls.push(entry);
    } else if (layer === 'ceiling') {
      ceilings.push(entry);
    } else if (layer === 'tabletop' && inst.parentInstanceId) {
      const list = childrenByParent.get(inst.parentInstanceId);
      if (list) list.push(entry);
      else childrenByParent.set(inst.parentInstanceId, [entry]);
    } else {
      floors.push(entry);
      floorIds.add(inst.instanceId);
    }
  }

  rugs.sort(compareSortEntries);
  walls.sort((a, b) => {
    const sideA = a.wallSide === 'back_left' ? 0 : a.wallSide === 'back_right' ? 1 : 2;
    const sideB = b.wallSide === 'back_left' ? 0 : b.wallSide === 'back_right' ? 1 : 2;
    if (sideA !== sideB) return sideA - sideB;
    if (Math.abs(a.elevation - b.elevation) > SPATIAL_EPSILON) return a.elevation - b.elevation;
    if (Math.abs(a.wallU - b.wallU) > SPATIAL_EPSILON) return a.wallU - b.wallU;
    return compareSortEntries(a, b);
  });

  const sortedFloors = topologicalSortEntries(floors);
  const sortedCeilings = topologicalSortEntries(ceilings);

  const ordered: PlacedFurnitureInstance[] = [];

  for (const e of rugs) ordered.push(e.instance);
  for (const e of walls) ordered.push(e.instance);

  for (const e of sortedFloors) {
    ordered.push(e.instance);
    const children = childrenByParent.get(e.instance.instanceId);
    if (children && children.length > 0) {
      for (const child of topologicalSortEntries(children)) {
        ordered.push(child.instance);
      }
    }
  }

  // Preserve any orphan tabletop entries deterministically (never silently discard)
  const orphans: SortEntry[] = [];
  for (const [parentId, list] of childrenByParent.entries()) {
    if (!floorIds.has(parentId)) {
      orphans.push(...list);
    }
  }
  if (orphans.length > 0) {
    for (const o of topologicalSortEntries(orphans)) {
      ordered.push(o.instance);
    }
  }

  for (const e of sortedCeilings) ordered.push(e.instance);

  return ordered;
}
