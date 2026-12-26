import {
  getWallPlacementBounds, screenToWorldFloor, type FreeIsoViewportConfig, type ScreenPoint2D, type WallSide,
} from './freePlacementEngine';
import { KENNEY_DIRECTIONS, type KenneyDirection, type PlacedFurnitureInstance, type RoomLayoutState } from './freePlacementTypes';
import { getKenneyAssetById } from './kenneyCatalog';

export type QuarterTurns = 0 | 1 | 2 | 3;
export interface RoomCamera {
  rotation: QuarterTurns;
  zoom: number;
  panX: number;
  panY: number;
  panMode: boolean;
}
export const DEFAULT_ROOM_CAMERA: RoomCamera = { rotation: 0, zoom: 1, panX: 0, panY: 0, panMode: false };
type Dimensions = Pick<RoomLayoutState, 'gridCols' | 'gridRows'>;
type Point = { x: number; z: number };

export function rotateCamera(camera: RoomCamera, step: number): RoomCamera {
  return { ...camera, rotation: ((camera.rotation + step % 4 + 4) % 4) as QuarterTurns, panX: 0, panY: 0 };
}

export function roomToView(point: Point, room: Dimensions, rotation: QuarterTurns): Point {
  switch (rotation) {
    case 0: return { x: point.x, z: point.z };
    case 1: return { x: room.gridRows - point.z, z: point.x };
    case 2: return { x: room.gridCols - point.x, z: room.gridRows - point.z };
    case 3: return { x: point.z, z: room.gridCols - point.x };
  }
}

export function viewToRoom(point: Point, room: Dimensions, rotation: QuarterTurns): Point {
  switch (rotation) {
    case 0: return { x: point.x, z: point.z };
    case 1: return { x: point.z, z: room.gridRows - point.x };
    case 2: return { x: room.gridCols - point.x, z: room.gridRows - point.z };
    case 3: return { x: room.gridCols - point.z, z: point.x };
  }
}

export function visibleWallSides(rotation: QuarterTurns): readonly WallSide[] {
  return ([
    ['back_left', 'back_right'], ['back_left', 'front_right'],
    ['front_left', 'front_right'], ['front_left', 'back_right'],
  ] as const)[rotation];
}

export function viewDirection(direction: KenneyDirection, rotation: QuarterTurns): KenneyDirection {
  const index = KENNEY_DIRECTIONS.indexOf(direction);
  return KENNEY_DIRECTIONS[(index + rotation) % 4];
}

/** View-only copies keep saved coordinates, IDs and parent links unchanged. Front walls are cut away. */
export function createViewedRoom(layout: RoomLayoutState, rotation: QuarterTurns): RoomLayoutState {
  const visible = visibleWallSides(rotation);
  const items: PlacedFurnitureInstance[] = [];
  for (const item of layout.items) {
    const asset = getKenneyAssetById(item.assetId);
    if (asset?.layer === 'wall') {
      const wall = getWallPlacementBounds(item, asset, undefined, layout);
      if (wall && !visible.includes(wall.wallSide)) continue;
    }
    items.push({ ...item, ...roomToView(item, layout, rotation), direction: viewDirection(item.direction, rotation) });
  }
  return { ...layout, gridCols: rotation % 2 ? layout.gridRows : layout.gridCols,
    gridRows: rotation % 2 ? layout.gridCols : layout.gridRows, items };
}

export function screenToRoomFloor(
  screen: ScreenPoint2D, viewport: FreeIsoViewportConfig, room: Dimensions, rotation: QuarterTurns
): Point {
  return viewToRoom(screenToWorldFloor(screen, viewport), room, rotation);
}

export function cameraViewport(base: FreeIsoViewportConfig, width: number, height: number, camera: RoomCamera): FreeIsoViewportConfig {
  return { ...base, scale: base.scale * camera.zoom,
    originX: width / 2 + (base.originX - width / 2) * camera.zoom + camera.panX,
    originY: height / 2 + (base.originY - height / 2) * camera.zoom + camera.panY };
}

export function moveCamera(camera: RoomCamera, dx: number, dy: number, width: number, height: number): RoomCamera {
  const clamp = (value: number, bound: number) => Math.max(-bound, Math.min(bound, value));
  return { ...camera, panX: clamp(camera.panX + dx, width * .45), panY: clamp(camera.panY + dy, height * .45) };
}

/** Zoom around the pointer or the canvas center, keeping the chosen point stationary. */
export function zoomCamera(camera: RoomCamera, factor: number, width: number, height: number, anchor?: ScreenPoint2D): RoomCamera {
  const zoom = Math.max(.75, Math.min(3, camera.zoom * factor));
  const ratio = zoom / camera.zoom;
  const ax = (anchor?.x ?? width / 2) - width / 2;
  const ay = (anchor?.y ?? height / 2) - height / 2;
  const next = { ...camera, zoom, panX: 0, panY: 0 };
  return moveCamera(next, ax - (ax - camera.panX) * ratio, ay - (ay - camera.panY) * ratio, width, height);
}
