import assert from 'node:assert/strict';
import test from 'node:test';
import { createShowcaseDemoScene } from './freePlacementDemoScene';
import {
  DEFAULT_WALL_HEIGHT_TILES,
  type ExclusionZone,
} from './freePlacementEngine';
import type { RoomLayoutState } from './freePlacementTypes';
import {
  commitPlacementPreview,
  computeDragPreview,
  countAssetInstances,
  createEmptyEditorRoom,
  describeValidationIssue,
  getAttachedChildren,
  getInventoryEntries,
  loadEditorRoom,
  persistEditorRoom,
  pickInstanceAtScreenPoint,
  removeSelectedInstance,
  resetEditorRoomToDefault,
  resolvePointerCandidate,
  rotateSelectedInstance,
} from './freePlacementEditor';
import {
  FREE_LAYOUTS_STORAGE_KEY,
  createMemoryStorageAdapter,
  loadFreeRoomLayout,
  type KeyValueStorageAdapter,
} from './freePlacementStorage';
import { FURNITURE_ASSET_CATALOG, getKenneyAssetById } from './kenneyCatalog';

function makeRoom(roomId = 'test_room', cols = 6, rows = 6): RoomLayoutState {
  return createEmptyEditorRoom(roomId, cols, rows, 100);
}

test('inventory covers all catalog families without arbitrary limits or hidden tiers', () => {
  const layout = createShowcaseDemoScene();
  const all = getInventoryEntries(layout);
  assert.equal(all.length, 137);
  assert.equal(all.length, FURNITURE_ASSET_CATALOG.length);

  const tiers = new Set(all.map((e) => e.calibrationTier));
  assert.ok(tiers.has('full'));
  assert.ok(tiers.has('partial'));
  assert.ok(tiers.has('provisional'));

  // Layer breakdown distinguishes floor, tabletop, wall, ceiling, and rugs
  const layers = new Set(all.map((e) => e.asset.layer));
  assert.deepEqual([...layers].sort(), ['ceiling', 'floor', 'rug', 'tabletop', 'wall']);

  // Missing-direction assets are surfaced explicitly, never hidden
  const cab = all.find((e) => e.asset.id === 'bathroomCabinet');
  assert.ok(cab);
  assert.equal(cab.hasMissingDirections, true);

  // Filtering by category, layer, and search works accurately
  const rugs = getInventoryEntries(layout, { layer: 'rug' });
  assert.ok(rugs.length >= 3);
  assert.ok(rugs.every((e) => e.asset.layer === 'rug'));

  const chairs = getInventoryEntries(layout, { category: 'chairs_stools' });
  assert.ok(chairs.length >= 5);
  assert.ok(chairs.every((e) => e.asset.category === 'chairs_stools'));

  const searched = getInventoryEntries(layout, { search: 'coffee' });
  assert.ok(searched.some((e) => e.asset.id === 'tableCoffee'));
});

test('supports placing multiple instances of the same furniture asset with consistent counts', () => {
  let layout = makeRoom();
  const chair = getKenneyAssetById('chair')!;

  const positions = [
    { x: 1, z: 1 },
    { x: 2.5, z: 1 },
    { x: 4, z: 1 },
  ];

  for (let i = 0; i < positions.length; i++) {
    const candidate = resolvePointerCandidate({
      layout,
      asset: chair,
      worldX: positions[i].x,
      worldZ: positions[i].z,
      mode: 'new',
      now: 200 + i,
    });
    const preview = computeDragPreview(layout, candidate, 'new');
    assert.equal(preview.valid, true, preview.feedbackMessage);
    const committed = commitPlacementPreview(layout, preview, 200 + i);
    assert.equal(committed.ok, true);
    layout = committed.layout;
  }

  assert.equal(countAssetInstances(layout, 'chair'), 3);
  const ids = new Set(layout.items.map((it) => it.instanceId));
  assert.equal(ids.size, 3);

  const entry = getInventoryEntries(layout, { search: 'chair' }).find(
    (e) => e.asset.id === 'chair'
  );
  assert.equal(entry?.placedCount, 3);
});

test('validates floor, rug, floor-on-rug, wall, ceiling, and tabletop placements', () => {
  let layout = makeRoom();
  const rug = getKenneyAssetById('rugRectangle')!;
  const desk = getKenneyAssetById('desk')!;
  const laptop = getKenneyAssetById('laptop')!;
  const mirror = getKenneyAssetById('bathroomMirror')!;
  const fan = getKenneyAssetById('ceilingFan')!;

  // Rug placed in center
  const rugCand = resolvePointerCandidate({
    layout,
    asset: rug,
    worldX: 3,
    worldZ: 3,
    mode: 'new',
  });
  let res = commitPlacementPreview(layout, computeDragPreview(layout, rugCand, 'new'), 1);
  assert.equal(res.ok, true);
  layout = res.layout;

  // Desk placed ON the rug (allowed!)
  const deskCand = resolvePointerCandidate({
    layout,
    asset: desk,
    worldX: 3,
    worldZ: 3,
    mode: 'new',
  });
  res = commitPlacementPreview(layout, computeDragPreview(layout, deskCand, 'new'), 2);
  assert.equal(res.ok, true);
  layout = res.layout;
  const deskId = res.committed!.instanceId;

  // Laptop auto-attaches to desk when dropped over desk footprint
  const laptopCand = resolvePointerCandidate({
    layout,
    asset: laptop,
    worldX: 3,
    worldZ: 3,
    mode: 'new',
  });
  assert.equal(laptopCand.parentInstanceId, deskId);
  res = commitPlacementPreview(layout, computeDragPreview(layout, laptopCand, 'new'), 3);
  assert.equal(res.ok, true);
  layout = res.layout;

  // Wall mirror snaps to back_left wall when near x=0
  const mirrorCand = resolvePointerCandidate({
    layout,
    asset: mirror,
    worldX: 0.3,
    worldZ: 2.0,
    mode: 'new',
  });
  assert.equal(mirrorCand.x, 0);
  res = commitPlacementPreview(layout, computeDragPreview(layout, mirrorCand, 'new'), 4);
  assert.equal(res.ok, true);
  layout = res.layout;

  // Ceiling fan places at wall height
  const fanCand = resolvePointerCandidate({
    layout,
    asset: fan,
    worldX: 3,
    worldZ: 3,
    mode: 'new',
    wallHeightTiles: DEFAULT_WALL_HEIGHT_TILES,
  });
  assert.equal(fanCand.elevation, DEFAULT_WALL_HEIGHT_TILES);
  res = commitPlacementPreview(layout, computeDragPreview(layout, fanCand, 'new'), 5);
  assert.equal(res.ok, true);
});

test('rejects invalid placements (collision, bounds, exclusion zone, rug overlap, off-wall, missing parent)', () => {
  const layout = createShowcaseDemoScene();

  // Floor collision with bed_1
  const chair = getKenneyAssetById('chair')!;
  const collideCand = resolvePointerCandidate({
    layout,
    asset: chair,
    worldX: 1.1,
    worldZ: 0.8,
    mode: 'new',
  });
  const collidePreview = computeDragPreview(layout, collideCand, 'new');
  assert.equal(collidePreview.valid, false);
  assert.ok(collidePreview.errors.some((e) => e.reason === 'COLLISION_FLOOR'));
  assert.match(collidePreview.feedbackMessage, /Overlaps/i);
  assert.equal(commitPlacementPreview(layout, collidePreview, 2000).ok, false);

  // Out of bounds
  const oobCand = resolvePointerCandidate({
    layout,
    asset: chair,
    worldX: 6.2,
    worldZ: 3,
    mode: 'new',
  });
  const oobPreview = computeDragPreview(layout, oobCand, 'new');
  assert.equal(oobPreview.valid, false);
  assert.ok(oobPreview.errors.some((e) => e.reason === 'OUT_OF_BOUNDS'));

  // Structural exclusion zone
  const zones: ExclusionZone[] = [
    { id: 'doorway_1', kind: 'floor', minX: 4.5, maxX: 6, minZ: 0, maxZ: 1.5 },
  ];
  const zoneCand = resolvePointerCandidate({
    layout,
    asset: chair,
    worldX: 5.0,
    worldZ: 0.75,
    mode: 'new',
  });
  const zonePreview = computeDragPreview(layout, zoneCand, 'new', { exclusionZones: zones });
  assert.equal(zonePreview.valid, false);
  assert.ok(zonePreview.errors.some((e) => e.reason === 'IN_EXCLUSION_ZONE'));
  assert.equal(
    describeValidationIssue(zonePreview.errors[0]),
    'Blocked by structural doorway or opening'
  );

  // Rug overlap
  const rug = getKenneyAssetById('rugRectangle')!;
  const rugCand = resolvePointerCandidate({
    layout,
    asset: rug,
    worldX: 3.0,
    worldZ: 3.5,
    mode: 'new',
  });
  const rugPreview = computeDragPreview(layout, rugCand, 'new');
  assert.equal(rugPreview.valid, false);
  assert.ok(rugPreview.errors.some((e) => e.reason === 'COLLISION_RUG'));

  // Wall item dropped in middle of room
  const mirror = getKenneyAssetById('bathroomMirror')!;
  const offWallCand = resolvePointerCandidate({
    layout,
    asset: mirror,
    worldX: 3.5,
    worldZ: 3.5,
    mode: 'new',
  });
  const offWallPreview = computeDragPreview(layout, offWallCand, 'new');
  assert.equal(offWallPreview.valid, false);
  assert.ok(offWallPreview.errors.some((e) => e.reason === 'NOT_ON_WALL'));

  // Tabletop prop dropped on open floor (no parent)
  const laptop = getKenneyAssetById('laptop')!;
  const noParentCand = resolvePointerCandidate({
    layout,
    asset: laptop,
    worldX: 5.0,
    worldZ: 2.0,
    mode: 'new',
  });
  const noParentPreview = computeDragPreview(layout, noParentCand, 'new');
  assert.equal(noParentPreview.valid, false);
  assert.ok(noParentPreview.errors.some((e) => e.reason === 'MISSING_TABLETOP_PARENT'));
});

test('pointer cancel leaves room layout untouched with zero duplicate instances', () => {
  const layout = createShowcaseDemoScene();
  const initialCount = layout.items.length;
  const chair = getKenneyAssetById('chair')!;

  // Start drag preview without committing (simulating pointercancel)
  const candidate = resolvePointerCandidate({
    layout,
    asset: chair,
    worldX: 5.0,
    worldZ: 2.5,
    mode: 'new',
  });
  const preview = computeDragPreview(layout, candidate, 'new');
  assert.equal(preview.valid, true);

  // Cancel drops preview — layout remains unchanged with no added chair
  assert.equal(layout.items.length, initialCount);
  assert.equal(countAssetInstances(layout, 'chair'), 1);
});

test('moving furniture preserves instanceId, validates target, and restores on rejection', () => {
  const layout = createShowcaseDemoScene();
  const chairInst = layout.items.find((it) => it.instanceId === 'chair_1')!;
  const chairAsset = getKenneyAssetById('chair')!;

  // Valid move
  const validCand = resolvePointerCandidate({
    layout,
    asset: chairAsset,
    worldX: 4.5,
    worldZ: 2.0,
    mode: 'move',
    existingInstance: chairInst,
  });
  const validPreview = computeDragPreview(layout, validCand, 'move');
  assert.equal(validPreview.valid, true);
  const movedRes = commitPlacementPreview(layout, validPreview, 5000);
  assert.equal(movedRes.ok, true);
  const movedChair = movedRes.layout.items.find((it) => it.instanceId === 'chair_1')!;
  assert.equal(movedChair.instanceId, 'chair_1');
  assert.equal(movedChair.x, 4.5);
  assert.equal(movedChair.z, 2.0);

  // Invalid move into bed_1 rejects and keeps previous position
  const invalidCand = resolvePointerCandidate({
    layout: movedRes.layout,
    asset: chairAsset,
    worldX: 1.1,
    worldZ: 0.8,
    mode: 'move',
    existingInstance: movedChair,
  });
  const invalidPreview = computeDragPreview(movedRes.layout, invalidCand, 'move');
  assert.equal(invalidPreview.valid, false);
  const rejectedRes = commitPlacementPreview(movedRes.layout, invalidPreview, 5001);
  assert.equal(rejectedRes.ok, false);
  const kept = rejectedRes.layout.items.find((it) => it.instanceId === 'chair_1')!;
  assert.equal(kept.x, 4.5);
  assert.equal(kept.z, 2.0);
});

test('parent movement translates attached tabletop children atomically and rejects bad moves', () => {
  const layout = createShowcaseDemoScene();
  const deskInst = layout.items.find((it) => it.instanceId === 'desk_1')!;
  const deskAsset = getKenneyAssetById('desk')!;
  const beforeChildren = getAttachedChildren(layout, 'desk_1');
  assert.equal(beforeChildren.length, 2);

  // Valid move of desk_1 toward free space (x=0.6 -> target ~1.25, keeping clear of sofa_1 at minX=2.0)
  const cand = resolvePointerCandidate({
    layout,
    asset: deskAsset,
    worldX: 1.25,
    worldZ: deskInst.z,
    mode: 'move',
    existingInstance: deskInst,
  });
  const preview = computeDragPreview(layout, cand, 'move');
  assert.equal(preview.valid, true, preview.feedbackMessage);
  assert.equal(preview.children.length, 2);

  const moved = commitPlacementPreview(layout, preview, 3000);
  assert.equal(moved.ok, true);
  const movedDesk = moved.layout.items.find((it) => it.instanceId === 'desk_1')!;
  const actualDx = movedDesk.x - deskInst.x;
  const actualDz = movedDesk.z - deskInst.z;
  assert.ok(Math.abs(actualDx) > 0.5);
  for (const prev of beforeChildren) {
    const next = moved.layout.items.find((it) => it.instanceId === prev.instanceId)!;
    assert.equal(next.parentInstanceId, 'desk_1');
    assert.ok(Math.abs(next.x - (prev.x + actualDx)) < 1e-6);
    assert.ok(Math.abs(next.z - (prev.z + actualDz)) < 1e-6);
  }

  // Invalid move of desk_1 out of room bounds rejects parent & children together
  const badCand = resolvePointerCandidate({
    layout,
    asset: deskAsset,
    worldX: 0.1,
    worldZ: 4.3,
    mode: 'move',
    existingInstance: deskInst,
  });
  const badPreview = computeDragPreview(layout, badCand, 'move');
  assert.equal(badPreview.valid, false);
  const badCommit = commitPlacementPreview(layout, badPreview, 3001);
  assert.equal(badCommit.ok, false);
  assert.equal(
    badCommit.layout.items.find((it) => it.instanceId === 'desk_1')!.x,
    deskInst.x
  );
  assert.equal(
    badCommit.layout.items.find((it) => it.instanceId === 'laptop_1')!.x,
    beforeChildren.find((c) => c.instanceId === 'laptop_1')!.x
  );
});

test('rotation skips missing directions and rejects colliding/out-of-bounds rotations', () => {
  // bathroomCabinet is missing SW: SE -> NW skips SW
  const layout = createShowcaseDemoScene();
  const cabRot = rotateSelectedInstance(layout, 'cab_wall', 'cw', 2000);
  assert.equal(cabRot.ok, true);
  assert.equal(cabRot.previousDirection, 'SE');
  assert.equal(cabRot.nextDirection, 'NW');
  assert.deepEqual(cabRot.skippedDirections, ['SW']);
  assert.match(cabRot.feedbackMessage, /skipped missing SW/i);

  // Desk placed against left wall (x=0.6, widthX=1, depthZ=2 in SE):
  // Rotating CW to SW turns footprint into 2×1 -> minX = 0.6 - 1.0 = -0.4 (OUT_OF_BOUNDS!)
  const deskRot = rotateSelectedInstance(layout, 'desk_1', 'cw', 2001);
  assert.equal(deskRot.ok, false);
  assert.ok(deskRot.errors.some((e) => e.reason === 'OUT_OF_BOUNDS'));
  assert.equal(deskRot.layout.items.find((it) => it.instanceId === 'desk_1')!.direction, 'SE');
});

test('removing a parent recovers all attached tabletop children and keeps other instances', () => {
  const layout = createShowcaseDemoScene();
  const initialTotal = layout.items.length;

  const removed = removeSelectedInstance(layout, 'desk_1', 4000);
  assert.equal(removed.ok, true);
  assert.equal(removed.removed?.instanceId, 'desk_1');
  assert.equal(removed.recoveredCount, 2);
  assert.deepEqual(
    removed.detachedChildren.map((c) => c.instanceId).sort(),
    ['desk_lamp_1', 'laptop_1']
  );
  assert.equal(removed.layout.items.length, initialTotal - 3);
  assert.equal(countAssetInstances(removed.layout, 'desk'), 0);
  assert.equal(countAssetInstances(removed.layout, 'laptop'), 0);
  assert.equal(countAssetInstances(removed.layout, 'lampRoundTable'), 0);
  // Unrelated instances preserved
  assert.equal(countAssetInstances(removed.layout, 'loungeSofa'), 1);
  assert.equal(countAssetInstances(removed.layout, 'chair'), 1);
  assert.match(removed.feedbackMessage, /returned 2 tabletop items to inventory/i);
});

test('persistence saves committed edits, isolates rooms, handles failures, and never saves invalid previews', () => {
  const storage = createMemoryStorageAdapter();
  const opts = { storage, now: () => 9999 };

  // First load returns default without writing to storage
  const loaded = loadEditorRoom('preview_showcase_6x6', createShowcaseDemoScene, opts);
  assert.equal(loaded.source, 'default');
  assert.equal(loaded.canPersist, true);
  assert.equal(storage.getItem(FREE_LAYOUTS_STORAGE_KEY), null);

  // Build an invalid preview and confirm we never persist invalid state
  const chair = getKenneyAssetById('chair')!;
  const badCand = resolvePointerCandidate({
    layout: loaded.layout,
    asset: chair,
    worldX: 1.1,
    worldZ: 0.8,
    mode: 'new',
  });
  const badPreview = computeDragPreview(loaded.layout, badCand, 'new');
  assert.equal(badPreview.valid, false);
  const badCommit = commitPlacementPreview(loaded.layout, badPreview, 10000);
  assert.equal(badCommit.ok, false);
  assert.equal(storage.getItem(FREE_LAYOUTS_STORAGE_KEY), null);

  // Valid edit commits and saves cleanly
  const goodCand = resolvePointerCandidate({
    layout: loaded.layout,
    asset: chair,
    worldX: 5.0,
    worldZ: 2.5,
    mode: 'new',
  });
  const goodCommit = commitPlacementPreview(
    loaded.layout,
    computeDragPreview(loaded.layout, goodCand, 'new'),
    10001
  );
  assert.equal(goodCommit.ok, true);
  const saved = persistEditorRoom(goodCommit.layout, loaded.canPersist, opts);
  assert.equal(saved.ok, true);
  assert.equal(saved.saveStatus, 'saved');

  // Reloading brings back the added chair
  const reloaded = loadEditorRoom('preview_showcase_6x6', createShowcaseDemoScene, opts);
  assert.equal(reloaded.source, 'saved');
  assert.equal(countAssetInstances(reloaded.layout, 'chair'), 2);

  // Separate room remains isolated
  const other = loadEditorRoom('editor_studio_6x6', () => makeRoom('editor_studio_6x6'), opts);
  assert.equal(other.source, 'default');
  assert.equal(other.layout.items.length, 0);

  // Reset removes only the targeted room
  const resetRes = resetEditorRoomToDefault(
    'preview_showcase_6x6',
    createShowcaseDemoScene(),
    true,
    opts
  );
  assert.equal(resetRes.saveStatus, 'unsaved');
  assert.equal(loadFreeRoomLayout('preview_showcase_6x6', opts).found, false);

  // Corrupt JSON load refuses to overwrite existing payload on later saves
  const corruptStorage = createMemoryStorageAdapter({
    [FREE_LAYOUTS_STORAGE_KEY]: '{broken-json',
  });
  const corruptLoad = loadEditorRoom('preview_showcase_6x6', createShowcaseDemoScene, {
    storage: corruptStorage,
  });
  assert.equal(corruptLoad.source, 'fallback_after_error');
  assert.equal(corruptLoad.canPersist, false);
  const blockedSave = persistEditorRoom(corruptLoad.layout, corruptLoad.canPersist, {
    storage: corruptStorage,
  });
  assert.equal(blockedSave.ok, false);
  assert.equal(blockedSave.saveStatus, 'error');
  assert.equal(corruptStorage.getItem(FREE_LAYOUTS_STORAGE_KEY), '{broken-json');

  // Write failure (quota exceeded) reports error without crashing
  const failingStorage: KeyValueStorageAdapter = {
    getItem: () => null,
    setItem: () => {
      const err = new Error('Quota exceeded');
      err.name = 'QuotaExceededError';
      throw err;
    },
    removeItem: () => {},
  };
  const failSave = persistEditorRoom(loaded.layout, true, { storage: failingStorage });
  assert.equal(failSave.ok, false);
  assert.equal(failSave.saveStatus, 'error');
  assert.equal(failSave.error?.code, 'STORAGE_QUOTA_EXCEEDED');
});

test('overlap-safe hit-testing prefers foreground/tabletop sprites over rugs and parents', () => {
  const layout = createShowcaseDemoScene();
  const desk = layout.items.find((it) => it.instanceId === 'desk_1')!;
  const laptop = layout.items.find((it) => it.instanceId === 'laptop_1')!;
  const rug = layout.items.find((it) => it.instanceId === 'rug_main')!;

  const makeRect = (left: number, top: number, width: number, height: number) => ({
    left,
    top,
    width,
    height,
    nativeWidthPx: width,
    nativeHeightPx: height,
    effectiveScale: 1,
    anchorScreenX: left + width / 2,
    anchorScreenY: top + height / 2,
    worldAnchor: { x: 0, z: 0, y: 0 },
    calibration: {
      anchorXRatio: 0.5,
      anchorYRatio: 0.5,
      scaleMultiplier: 1,
      offsetPxX: 0,
      offsetPxY: 0,
      hasOverride: false,
      isProvisional: false,
    },
  });

  const drawOrder = [
    { instance: rug, asset: getKenneyAssetById('rugRectangle')!, rect: makeRect(100, 100, 300, 220) },
    { instance: desk, asset: getKenneyAssetById('desk')!, rect: makeRect(150, 150, 120, 100) },
    { instance: laptop, asset: getKenneyAssetById('laptop')!, rect: makeRect(185, 165, 40, 32) },
  ];

  // Clicking on the laptop picks laptop, NOT desk or rug
  assert.equal(pickInstanceAtScreenPoint(drawOrder, { x: 205, y: 180 })?.instanceId, 'laptop_1');
  // Clicking on open desk surface picks desk, NOT rug
  assert.equal(pickInstanceAtScreenPoint(drawOrder, { x: 165, y: 220 })?.instanceId, 'desk_1');
  // Clicking on open rug picks rug
  assert.equal(pickInstanceAtScreenPoint(drawOrder, { x: 350, y: 290 })?.instanceId, 'rug_main');
  // Clicking empty space returns null
  assert.equal(pickInstanceAtScreenPoint(drawOrder, { x: 20, y: 20 }), null);
});
