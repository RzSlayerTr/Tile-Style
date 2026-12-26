import assert from 'node:assert/strict';
import test from 'node:test';
import { createEmptyEditorRoom, resolvePointerCandidate } from './freePlacementEditor';
import { addFurnitureInstance, createResponsiveViewport, getWallPlacementBounds, projectWorldToScreen, validateRoomLayout } from './freePlacementEngine';
import { getKenneyAssetById } from './kenneyCatalog';
import {
  cameraViewport, createViewedRoom, DEFAULT_ROOM_CAMERA, roomToView, rotateCamera,
  screenToRoomFloor, viewDirection, viewToRoom, visibleWallSides, zoomCamera, type QuarterTurns,
} from './roomCamera';
import { proposeRoomArrangement, recommendFurniture } from './roomDesignPlanning';

test('quarter turns preserve rectangular room coordinates and projected pointer positions', () => {
  const room = createEmptyEditorRoom('free_h2_lounge', 5, 4);
  for (const rotation of [0, 1, 2, 3] as QuarterTurns[]) {
    const point = { x: 1.35, z: 2.7 };
    const viewed = roomToView(point, room, rotation);
    const restored = viewToRoom(viewed, room, rotation);
    assert.ok(Math.abs(restored.x - point.x) < 1e-9 && Math.abs(restored.z - point.z) < 1e-9);
    const view = createViewedRoom(room, rotation);
    assert.equal(view.gridCols, rotation % 2 ? 4 : 5);
    const camera = { ...DEFAULT_ROOM_CAMERA, rotation, zoom: 1.7, panX: 32, panY: -12 };
    const vp = cameraViewport(createResponsiveViewport(view, 700, 500), 700, 500, camera);
    const screen = projectWorldToScreen({ ...viewed, y: 0 }, vp);
    const result = screenToRoomFloor(screen, vp, room, rotation);
    assert.ok(Math.abs(result.x - point.x) < 1e-9 && Math.abs(result.z - point.z) < 1e-9);
  }
  assert.equal(rotateCamera(DEFAULT_ROOM_CAMERA, -1).rotation, 3);
  assert.equal(viewDirection('SE', 1), 'SW');
});

test('all four walls accept furniture and each camera view cuts away only the front walls', () => {
  let room = createEmptyEditorRoom('free_h1_living', 5, 4);
  const tv = getKenneyAssetById('tileWallTV')!;
  for (const [x, z, side] of [[0, 2, 'back_left'], [2.5, 0, 'back_right'],
    [5, 2, 'front_left'], [2.5, 4, 'front_right']] as const) {
    const candidate = resolvePointerCandidate({ layout: room, asset: tv, worldX: x, worldZ: z, mode: 'new' });
    assert.equal(getWallPlacementBounds(candidate, tv, undefined, room)?.wallSide, side);
    const result = addFurnitureInstance(room, candidate);
    assert.ok(result.ok, JSON.stringify(result.errors));
    room = result.layout;
  }
  assert.ok(validateRoomLayout(room).valid);
  for (const rotation of [0, 1, 2, 3] as QuarterTurns[]) {
    const viewed = createViewedRoom(room, rotation);
    assert.equal(viewed.items.length, 2);
    assert.equal(visibleWallSides(rotation).length, 2);
    for (const item of viewed.items) {
      assert.ok(item.x === 0 || item.z === 0);
    }
  }
  const hidden = resolvePointerCandidate({
    layout: room, asset: tv, worldX: 5, worldZ: 2, mode: 'new', allowedWallSides: visibleWallSides(0),
  });
  assert.equal(addFurnitureInstance(room, hidden).ok, false);
});

test('zoom preserves the pointer anchor and obeys limits', () => {
  const base = createResponsiveViewport({ gridCols: 6, gridRows: 6 }, 600, 500);
  const anchor = { x: 320, y: 240 };
  const initial = cameraViewport(base, 600, 500, DEFAULT_ROOM_CAMERA);
  const zoomed = cameraViewport(base, 600, 500, zoomCamera(DEFAULT_ROOM_CAMERA, 1.5, 600, 500, anchor));
  const point = screenToRoomFloor(anchor, initial, { gridCols: 6, gridRows: 6 }, 0);
  const after = projectWorldToScreen({ ...point, y: 0 }, zoomed);
  assert.ok(Math.abs(after.x - anchor.x) < 1e-9 && Math.abs(after.y - anchor.y) < 1e-9);
  assert.equal(zoomCamera(DEFAULT_ROOM_CAMERA, 100, 600, 500).zoom, 3);
  assert.equal(zoomCamera(DEFAULT_ROOM_CAMERA, .01, 600, 500).zoom, .75);
});

test('recommendations follow the room and arrangement preserves furniture and attachments', () => {
  const empty = createEmptyEditorRoom('free_h2_studio', 6, 6);
  const kitchen = recommendFurniture({ ...empty, roomId: 'free_h1_kitchen' });
  const office = recommendFurniture(empty);
  assert.ok(kitchen.includes('kitchenFridge'));
  assert.ok(office.includes('kayDesk'));
  const desk = getKenneyAssetById('kayDesk')!;
  const lamp = getKenneyAssetById('kayTableLamp')!;
  const parent = resolvePointerCandidate({ layout: empty, asset: desk, worldX: 4.5, worldZ: 4.5, mode: 'new' });
  const placed = addFurnitureInstance(empty, parent);
  assert.ok(placed.ok);
  const child = resolvePointerCandidate({ layout: placed.layout, asset: lamp, worldX: 4.5, worldZ: 4.5, mode: 'new' });
  const withLamp = addFurnitureInstance(placed.layout, child);
  assert.ok(withLamp.ok);
  const proposal = proposeRoomArrangement(withLamp.layout, 123);
  assert.ok(proposal.moved > 0);
  assert.deepEqual(proposal.layout.items.map((i) => i.instanceId).sort(), withLamp.layout.items.map((i) => i.instanceId).sort());
  assert.ok(validateRoomLayout(proposal.layout).valid);
  const movedParent = proposal.layout.items.find((i) => i.instanceId === parent.instanceId)!;
  const movedChild = proposal.layout.items.find((i) => i.instanceId === child.instanceId)!;
  assert.equal(movedChild.parentInstanceId, parent.instanceId);
  assert.ok(Math.abs((movedChild.x - movedParent.x) - (child.x - parent.x)) < 1e-9);
});
