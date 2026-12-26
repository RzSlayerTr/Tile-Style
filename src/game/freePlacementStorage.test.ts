import assert from 'node:assert/strict';
import test from 'node:test';
import { addFurnitureInstance } from './freePlacementEngine';
import {
  FREE_LAYOUTS_SCHEMA_VERSION,
  FREE_LAYOUTS_STORAGE_KEY,
  createMemoryStorageAdapter,
  deleteFreeRoomLayout,
  hasSavedFreeLayouts,
  loadAllFreeLayouts,
  loadFreeRoomLayout,
  resetFreeLayoutsData,
  saveFreeRoomLayout,
  type KeyValueStorageAdapter,
} from './freePlacementStorage';
import type { PlacedFurnitureInstance, RoomLayoutState } from './freePlacementTypes';

const LEGACY_PROGRESS_KEY = 'tile_and_style_progress_v1';

test('room finishes survive a save and reload without changing older layouts', () => {
  const storage = createMemoryStorageAdapter();
  const room = { ...makeValidRoom('free_h1_living'), surfaces: { wall: 5, floor: 6 } };
  assert.equal(saveFreeRoomLayout(room, { storage }).ok, true);
  const loaded = loadFreeRoomLayout(room.roomId, { storage });
  assert.equal(loaded.ok, true);
  assert.deepEqual(loaded.layout?.surfaces, room.surfaces);

  const legacy = makeValidRoom('free_h1_kitchen');
  assert.equal(saveFreeRoomLayout(legacy, { storage }).ok, true);
  assert.equal(loadFreeRoomLayout(legacy.roomId, { storage }).layout?.surfaces, undefined);
});

function makeValidRoom(
  roomId: string,
  items: PlacedFurnitureInstance[] = [],
  gridCols = 6,
  gridRows = 6,
  updatedAt = 1000
): RoomLayoutState {
  let layout: RoomLayoutState = { roomId, gridCols, gridRows, items: [], updatedAt };
  for (const item of items) {
    const res = addFurnitureInstance(layout, item);
    assert.ok(res.ok, `Test fixture failed to place ${item.instanceId}: ${JSON.stringify(res.errors)}`);
    layout = res.layout;
  }
  return { ...layout, updatedAt };
}

function makeItem(
  partial: Partial<PlacedFurnitureInstance> &
    Pick<PlacedFurnitureInstance, 'instanceId' | 'assetId' | 'x' | 'z'>
): PlacedFurnitureInstance {
  return {
    direction: 'SE',
    addedAt: 1000,
    ...partial,
  };
}

// ---------------------------------------------------------------------------
// 1. Empty storage initialization
// ---------------------------------------------------------------------------
test('1. Empty storage initializes cleanly without writing anything', () => {
  const storage = createMemoryStorageAdapter();

  const existsRes = hasSavedFreeLayouts({ storage });
  assert.equal(existsRes.ok, true);
  assert.equal(existsRes.exists, false);

  const allRes = loadAllFreeLayouts({ storage });
  assert.equal(allRes.ok, true);
  assert.equal(allRes.exists, false);
  assert.deepEqual(allRes.rooms, []);
  assert.equal(allRes.envelope?.schemaVersion, FREE_LAYOUTS_SCHEMA_VERSION);
  assert.equal(storage.getItem(FREE_LAYOUTS_STORAGE_KEY), null);

  const oneRes = loadFreeRoomLayout('living_1', { storage });
  assert.equal(oneRes.ok, true);
  assert.equal(oneRes.found, false);
  assert.equal(oneRes.layout, null);

  // Unavailable storage returns structured STORAGE_UNAVAILABLE instead of throwing
  const unavailable = loadAllFreeLayouts({ storage: null });
  assert.equal(unavailable.ok, false);
  assert.equal(unavailable.error?.code, 'STORAGE_UNAVAILABLE');
});

// ---------------------------------------------------------------------------
// 2. Saving a valid room layout (and stripping non-canonical extra metadata)
// ---------------------------------------------------------------------------
test('2. Saves a valid room layout under dedicated key without storing catalog metadata', () => {
  const storage = createMemoryStorageAdapter();
  const room = makeValidRoom('studio_living', [
    makeItem({ instanceId: 'sofa_1', assetId: 'loungeSofa', x: 3, z: 2 }),
    makeItem({ instanceId: 'desk_1', assetId: 'desk', x: 2, z: 4.5 }),
    makeItem({
      instanceId: 'lap_1',
      assetId: 'laptop',
      x: 2,
      z: 4.5,
      elevation: 0.9,
      parentInstanceId: 'desk_1',
    }),
  ]);

  // Attach accidental catalog/UI fields to ensure persistence strips them
  const roomWithExtra = {
    ...room,
    extraUiFlag: true,
    items: room.items.map((it) => ({ ...it, displayName: 'Should Not Persist', widthPx: 999 })),
  } as unknown as RoomLayoutState;

  const saved = saveFreeRoomLayout(roomWithExtra, { storage, now: () => 5000 });
  assert.equal(saved.ok, true);
  assert.equal(saved.isUpdate, false);
  assert.equal(saved.envelope?.schemaVersion, 1);
  assert.equal(saved.envelope?.updatedAt, 5000);

  const raw = storage.getItem(FREE_LAYOUTS_STORAGE_KEY);
  assert.ok(raw);
  assert.equal(raw.includes('Should Not Persist'), false);
  assert.equal(raw.includes('widthPx'), false);
  assert.equal(raw.includes('extraUiFlag'), false);

  // Verify returned layout is isolated from caller mutation
  saved.layout!.items[0].x = 99;
  const reloaded = loadFreeRoomLayout('studio_living', { storage });
  assert.equal(reloaded.ok, true);
  assert.equal(reloaded.layout?.items[0].x, 3);
});

// ---------------------------------------------------------------------------
// 3. Loading all saved layouts
// ---------------------------------------------------------------------------
test('3. Loads all saved room layouts with complete instances intact', () => {
  const storage = createMemoryStorageAdapter();
  const r1 = makeValidRoom('room_a', [makeItem({ instanceId: 'c1', assetId: 'chair', x: 1, z: 1 })]);
  const r2 = makeValidRoom('room_b', [
    makeItem({ instanceId: 'rug_1', assetId: 'rugRectangle', x: 3, z: 3 }),
    makeItem({ instanceId: 'bed_1', assetId: 'bedSingle', x: 3, z: 3 }),
  ]);

  assert.ok(saveFreeRoomLayout(r1, { storage, now: () => 100 }).ok);
  assert.ok(saveFreeRoomLayout(r2, { storage, now: () => 200 }).ok);

  assert.equal(hasSavedFreeLayouts({ storage }).exists, true);

  const all = loadAllFreeLayouts({ storage });
  assert.equal(all.ok, true);
  assert.equal(all.exists, true);
  assert.equal(all.rooms.length, 2);
  assert.deepEqual(
    all.rooms.map((r) => r.roomId),
    ['room_a', 'room_b']
  );
  assert.equal(all.rooms[1].items.length, 2);
  assert.equal(all.envelope?.updatedAt, 200);
});

// ---------------------------------------------------------------------------
// 4. Loading one specific room
// ---------------------------------------------------------------------------
test('4. Loads one specific room layout and distinguishes missing rooms from errors', () => {
  const storage = createMemoryStorageAdapter();
  const r1 = makeValidRoom('kitchen', [
    makeItem({ instanceId: 'fridge_1', assetId: 'kitchenFridge', x: 1, z: 1 }),
  ]);
  assert.ok(saveFreeRoomLayout(r1, { storage }).ok);

  const found = loadFreeRoomLayout('kitchen', { storage });
  assert.equal(found.ok, true);
  assert.equal(found.found, true);
  assert.equal(found.layout?.roomId, 'kitchen');
  assert.equal(found.layout?.items[0].assetId, 'kitchenFridge');

  const missing = loadFreeRoomLayout('attic', { storage });
  assert.equal(missing.ok, true);
  assert.equal(missing.found, false);
  assert.equal(missing.layout, null);

  const badId = loadFreeRoomLayout('   ', { storage });
  assert.equal(badId.ok, false);
  assert.equal(badId.error?.code, 'INVALID_ROOM_ID');
});

// ---------------------------------------------------------------------------
// 5. Updating an existing room
// ---------------------------------------------------------------------------
test('5. Updates an existing room in place without duplicating room entries', () => {
  const storage = createMemoryStorageAdapter();
  const initial = makeValidRoom('bedroom', [
    makeItem({ instanceId: 'bed_1', assetId: 'bedDouble', x: 3, z: 3 }),
  ], 6, 6, 1000);
  const other = makeValidRoom('bathroom', [
    makeItem({ instanceId: 'sink_1', assetId: 'bathroomSink', x: 1, z: 1 }),
  ], 5, 5, 1100);

  assert.ok(saveFreeRoomLayout(initial, { storage, now: () => 1000 }).ok);
  assert.ok(saveFreeRoomLayout(other, { storage, now: () => 1100 }).ok);

  const updated = makeValidRoom('bedroom', [
    makeItem({ instanceId: 'bed_1', assetId: 'bedDouble', direction: 'SW', x: 2.5, z: 3 }),
    makeItem({ instanceId: 'lamp_1', assetId: 'lampRoundFloor', x: 5, z: 1 }),
  ], 6, 6, 2000);

  const res = saveFreeRoomLayout(updated, { storage, now: () => 2000 });
  assert.equal(res.ok, true);
  assert.equal(res.isUpdate, true);
  assert.equal(res.envelope?.rooms.length, 2);

  const loadedBed = loadFreeRoomLayout('bedroom', { storage });
  assert.equal(loadedBed.layout?.items.length, 2);
  assert.equal(loadedBed.layout?.items[0].direction, 'SW');

  const loadedBath = loadFreeRoomLayout('bathroom', { storage });
  assert.equal(loadedBath.layout?.items[0].instanceId, 'sink_1');
});

// ---------------------------------------------------------------------------
// 6. Deleting one room without affecting others
// ---------------------------------------------------------------------------
test('6. Deletes one room layout without modifying other rooms', () => {
  const storage = createMemoryStorageAdapter();
  assert.ok(
    saveFreeRoomLayout(
      makeValidRoom('r1', [makeItem({ instanceId: 'c1', assetId: 'chair', x: 1, z: 1 })]),
      { storage }
    ).ok
  );
  assert.ok(
    saveFreeRoomLayout(
      makeValidRoom('r2', [makeItem({ instanceId: 'c2', assetId: 'chair', x: 2, z: 2 })]),
      { storage }
    ).ok
  );

  const delMissing = deleteFreeRoomLayout('nonexistent', { storage });
  assert.equal(delMissing.ok, false);
  assert.equal(delMissing.deleted, false);
  assert.equal(delMissing.error?.code, 'ROOM_NOT_FOUND');

  const del = deleteFreeRoomLayout('r1', { storage, now: () => 3000 });
  assert.equal(del.ok, true);
  assert.equal(del.deleted, true);
  assert.equal(del.removedLayout?.roomId, 'r1');

  const all = loadAllFreeLayouts({ storage });
  assert.equal(all.ok, true);
  assert.deepEqual(
    all.rooms.map((r) => r.roomId),
    ['r2']
  );
});

// ---------------------------------------------------------------------------
// 7. Resetting only free-placement data
// ---------------------------------------------------------------------------
test('7. Resets only free-placement data and leaves unrelated storage keys untouched', () => {
  const legacyRaw = JSON.stringify({ version: 8, coins: 9999, highestLevelUnlocked: 42 });
  const storage = createMemoryStorageAdapter({ [LEGACY_PROGRESS_KEY]: legacyRaw });

  assert.ok(saveFreeRoomLayout(makeValidRoom('r1'), { storage }).ok);
  assert.equal(hasSavedFreeLayouts({ storage }).exists, true);

  const reset = resetFreeLayoutsData({ storage });
  assert.equal(reset.ok, true);
  assert.equal(reset.removed, true);
  assert.equal(storage.getItem(FREE_LAYOUTS_STORAGE_KEY), null);
  assert.equal(storage.getItem(LEGACY_PROGRESS_KEY), legacyRaw);

  // Resetting again when absent is a clean no-op
  const resetAgain = resetFreeLayoutsData({ storage });
  assert.equal(resetAgain.ok, true);
  assert.equal(resetAgain.removed, false);
});

// ---------------------------------------------------------------------------
// 8. Malformed JSON handling
// ---------------------------------------------------------------------------
test('8. Preserves malformed JSON and refuses to silently reset or overwrite it', () => {
  const corrupt = '{not valid json!!!';
  const storage = createMemoryStorageAdapter({ [FREE_LAYOUTS_STORAGE_KEY]: corrupt });

  const all = loadAllFreeLayouts({ storage });
  assert.equal(all.ok, false);
  assert.equal(all.exists, true);
  assert.equal(all.error?.code, 'MALFORMED_JSON');
  assert.equal(storage.getItem(FREE_LAYOUTS_STORAGE_KEY), corrupt);

  const saveAttempt = saveFreeRoomLayout(makeValidRoom('r1'), { storage });
  assert.equal(saveAttempt.ok, false);
  assert.equal(saveAttempt.error?.code, 'MALFORMED_JSON');
  assert.equal(storage.getItem(FREE_LAYOUTS_STORAGE_KEY), corrupt);
});

// ---------------------------------------------------------------------------
// 9. Invalid layout rejection (unknown asset, bad direction, non-finite coords, collision)
// ---------------------------------------------------------------------------
test('9. Rejects invalid incoming and stored layouts with structured errors', () => {
  const storage = createMemoryStorageAdapter();
  const validRoom = makeValidRoom('valid_room', [
    makeItem({ instanceId: 'c1', assetId: 'chair', x: 2, z: 2 }),
  ]);
  assert.ok(saveFreeRoomLayout(validRoom, { storage }).ok);
  const snapshotBefore = storage.getItem(FREE_LAYOUTS_STORAGE_KEY);

  const badAssets: RoomLayoutState[] = [
    // Unknown asset ID
    {
      roomId: 'bad_asset',
      gridCols: 6,
      gridRows: 6,
      updatedAt: 1,
      items: [makeItem({ instanceId: 'x1', assetId: 'doesNotExist', x: 1, z: 1 })],
    },
    // Invalid missing direction on incomplete bathroom family
    {
      roomId: 'bad_dir',
      gridCols: 6,
      gridRows: 6,
      updatedAt: 1,
      items: [
        makeItem({ instanceId: 'b1', assetId: 'bathroomCabinet', direction: 'SW', x: 0, z: 2, elevation: 1 }),
      ],
    },
    // Non-finite coordinate
    {
      roomId: 'bad_coord',
      gridCols: 6,
      gridRows: 6,
      updatedAt: 1,
      items: [makeItem({ instanceId: 'n1', assetId: 'chair', x: Number.NaN, z: 1 })],
    },
    // Overlapping furniture collision
    {
      roomId: 'bad_col',
      gridCols: 6,
      gridRows: 6,
      updatedAt: 1,
      items: [
        makeItem({ instanceId: 's1', assetId: 'loungeSofa', x: 3, z: 3 }),
        makeItem({ instanceId: 's2', assetId: 'loungeSofa', x: 3.1, z: 3 }),
      ],
    },
  ];

  for (const bad of badAssets) {
    const res = saveFreeRoomLayout(bad, { storage });
    assert.equal(res.ok, false, `Expected rejection for ${bad.roomId}`);
    assert.equal(res.error?.code, 'INVALID_LAYOUT');
    assert.ok((res.error?.layoutErrors?.length ?? 0) > 0);
  }

  // Existing valid stored data remained 100% unchanged
  assert.equal(storage.getItem(FREE_LAYOUTS_STORAGE_KEY), snapshotBefore);

  // Stored payload with invalid direction / layer value is also rejected on load
  const corruptPayload = JSON.stringify({
    schemaVersion: 1,
    updatedAt: 10,
    rooms: [
      {
        roomId: 'corrupt_room',
        gridCols: 6,
        gridRows: 6,
        updatedAt: 10,
        items: [{ instanceId: 'i1', assetId: 'chair', direction: 'UP', x: 1, z: 1, addedAt: 10 }],
      },
    ],
  });
  const corruptStore = createMemoryStorageAdapter({ [FREE_LAYOUTS_STORAGE_KEY]: corruptPayload });
  const corruptLoad = loadAllFreeLayouts({ storage: corruptStore });
  assert.equal(corruptLoad.ok, false);
  assert.equal(corruptLoad.error?.code, 'INVALID_LAYOUT');
  assert.equal(corruptStore.getItem(FREE_LAYOUTS_STORAGE_KEY), corruptPayload);
});

// ---------------------------------------------------------------------------
// 10. Duplicate room ID rejection
// ---------------------------------------------------------------------------
test('10. Rejects stored payloads containing duplicate roomId entries', () => {
  const dupPayload = JSON.stringify({
    schemaVersion: 1,
    updatedAt: 100,
    rooms: [
      makeValidRoom('same_room'),
      makeValidRoom('same_room', [makeItem({ instanceId: 'c1', assetId: 'chair', x: 1, z: 1 })]),
    ],
  });
  const storage = createMemoryStorageAdapter({ [FREE_LAYOUTS_STORAGE_KEY]: dupPayload });

  const loadRes = loadAllFreeLayouts({ storage });
  assert.equal(loadRes.ok, false);
  assert.equal(loadRes.error?.code, 'DUPLICATE_ROOM_ID');
  assert.equal(loadRes.error?.roomId, 'same_room');
  assert.equal(storage.getItem(FREE_LAYOUTS_STORAGE_KEY), dupPayload);
});

// ---------------------------------------------------------------------------
// 11. Unsupported older schema handling
// ---------------------------------------------------------------------------
test('11. Rejects unsupported older schema versions without silently deleting or migrating', () => {
  const olderRaw = JSON.stringify({ schemaVersion: 0, updatedAt: 50, rooms: [] });
  const storage = createMemoryStorageAdapter({ [FREE_LAYOUTS_STORAGE_KEY]: olderRaw });

  const loadRes = loadAllFreeLayouts({ storage });
  assert.equal(loadRes.ok, false);
  assert.equal(loadRes.error?.code, 'UNSUPPORTED_OLDER_VERSION');
  assert.equal(loadRes.error?.foundVersion, 0);
  assert.equal(loadRes.error?.supportedVersion, FREE_LAYOUTS_SCHEMA_VERSION);
  assert.equal(storage.getItem(FREE_LAYOUTS_STORAGE_KEY), olderRaw);

  const saveRes = saveFreeRoomLayout(makeValidRoom('r1'), { storage });
  assert.equal(saveRes.ok, false);
  assert.equal(saveRes.error?.code, 'UNSUPPORTED_OLDER_VERSION');
  assert.equal(storage.getItem(FREE_LAYOUTS_STORAGE_KEY), olderRaw);
});

// ---------------------------------------------------------------------------
// 12. Unsupported newer (future) schema protection
// ---------------------------------------------------------------------------
test('12. Preserves future schema payloads and refuses load overwrite, delete, and default reset', () => {
  const futureRaw = JSON.stringify({
    schemaVersion: 99,
    updatedAt: 999999,
    rooms: [{ roomId: 'future_room', futureField: 'keep_me' }],
  });
  const storage = createMemoryStorageAdapter({ [FREE_LAYOUTS_STORAGE_KEY]: futureRaw });

  const loadRes = loadAllFreeLayouts({ storage });
  assert.equal(loadRes.ok, false);
  assert.equal(loadRes.error?.code, 'UNSUPPORTED_FUTURE_VERSION');
  assert.equal(loadRes.error?.foundVersion, 99);
  assert.equal(storage.getItem(FREE_LAYOUTS_STORAGE_KEY), futureRaw);

  const saveRes = saveFreeRoomLayout(makeValidRoom('r1'), { storage });
  assert.equal(saveRes.ok, false);
  assert.equal(saveRes.error?.code, 'UNSUPPORTED_FUTURE_VERSION');
  assert.equal(storage.getItem(FREE_LAYOUTS_STORAGE_KEY), futureRaw);

  const delRes = deleteFreeRoomLayout('future_room', { storage });
  assert.equal(delRes.ok, false);
  assert.equal(delRes.error?.code, 'UNSUPPORTED_FUTURE_VERSION');
  assert.equal(storage.getItem(FREE_LAYOUTS_STORAGE_KEY), futureRaw);

  const resetBlocked = resetFreeLayoutsData({ storage });
  assert.equal(resetBlocked.ok, false);
  assert.equal(resetBlocked.error?.code, 'UNSUPPORTED_FUTURE_VERSION');
  assert.equal(storage.getItem(FREE_LAYOUTS_STORAGE_KEY), futureRaw);

  // Explicit opt-in override can clear if user intentionally forces reset
  const resetForced = resetFreeLayoutsData({ storage, allowDeleteUnsupportedVersion: true });
  assert.equal(resetForced.ok, true);
  assert.equal(resetForced.removed, true);
  assert.equal(storage.getItem(FREE_LAYOUTS_STORAGE_KEY), null);
});

// ---------------------------------------------------------------------------
// 13. Storage write failures
// ---------------------------------------------------------------------------
test('13. Reports generic storage write failures cleanly', () => {
  const failingStorage: KeyValueStorageAdapter = {
    getItem: () => null,
    setItem: () => {
      throw new Error('Disk I/O failure');
    },
    removeItem: () => undefined,
  };

  const res = saveFreeRoomLayout(makeValidRoom('r1'), { storage: failingStorage });
  assert.equal(res.ok, false);
  assert.equal(res.error?.code, 'STORAGE_WRITE_FAILED');
  assert.match(res.error?.message ?? '', /Disk I\/O failure/);
});

// ---------------------------------------------------------------------------
// 14. Storage quota errors
// ---------------------------------------------------------------------------
test('14. Classifies browser QuotaExceededError exceptions specifically', () => {
  const quotaStorage: KeyValueStorageAdapter = {
    getItem: () => null,
    setItem: () => {
      const err = new Error('Setting the value exceeded the quota.');
      err.name = 'QuotaExceededError';
      throw err;
    },
    removeItem: () => undefined,
  };

  const res = saveFreeRoomLayout(makeValidRoom('r1'), { storage: quotaStorage });
  assert.equal(res.ok, false);
  assert.equal(res.error?.code, 'STORAGE_QUOTA_EXCEEDED');
});

// ---------------------------------------------------------------------------
// 15. Preservation of existing valid data after failed writes
// ---------------------------------------------------------------------------
test('15. Existing valid saved data remains intact after invalid or failing writes', () => {
  const backing = createMemoryStorageAdapter();
  const initialRoom = makeValidRoom('keep_me', [
    makeItem({ instanceId: 'c1', assetId: 'chair', x: 2, z: 2 }),
  ]);
  assert.ok(saveFreeRoomLayout(initialRoom, { storage: backing, now: () => 100 }).ok);
  const originalSnapshot = backing.getItem(FREE_LAYOUTS_STORAGE_KEY);

  // Wrapper that fails writes
  const flakeyStorage: KeyValueStorageAdapter = {
    getItem: (k) => backing.getItem(k),
    setItem: () => {
      const err = new Error('Quota reached');
      err.name = 'QuotaExceededError';
      throw err;
    },
    removeItem: (k) => backing.removeItem(k),
  };

  const failQuota = saveFreeRoomLayout(makeValidRoom('new_room'), { storage: flakeyStorage });
  assert.equal(failQuota.ok, false);
  assert.equal(failQuota.error?.code, 'STORAGE_QUOTA_EXCEEDED');
  assert.equal(backing.getItem(FREE_LAYOUTS_STORAGE_KEY), originalSnapshot);

  // Invalid update to existing room also leaves original untouched
  const invalidUpdate: RoomLayoutState = {
    roomId: 'keep_me',
    gridCols: 6,
    gridRows: 6,
    updatedAt: 999,
    items: [makeItem({ instanceId: 'oob', assetId: 'table', x: 99, z: 99 })],
  };
  const failInvalid = saveFreeRoomLayout(invalidUpdate, { storage: backing });
  assert.equal(failInvalid.ok, false);
  assert.equal(failInvalid.error?.code, 'INVALID_LAYOUT');
  assert.equal(backing.getItem(FREE_LAYOUTS_STORAGE_KEY), originalSnapshot);

  // Reload confirms original room is completely preserved
  const reloaded = loadFreeRoomLayout('keep_me', { storage: backing });
  assert.equal(reloaded.ok, true);
  assert.equal(reloaded.layout?.items[0].instanceId, 'c1');
});

// ---------------------------------------------------------------------------
// 16. Independence from the legacy save system
// ---------------------------------------------------------------------------
test('16. Operates completely independently from legacy tile_and_style_progress_v1 save', () => {
  const legacySnapshot = JSON.stringify({
    version: 8,
    coins: 12345,
    stars: 87,
    highestLevelUnlocked: 30,
    placedFurniture: { h1_liv_sofa: 'sofa_velvet' },
  });
  const storage = createMemoryStorageAdapter({ [LEGACY_PROGRESS_KEY]: legacySnapshot });

  // Perform full CRUD lifecycle on free-placement storage
  assert.ok(saveFreeRoomLayout(makeValidRoom('fp_living'), { storage, now: () => 1 }).ok);
  assert.ok(
    saveFreeRoomLayout(
      makeValidRoom('fp_living', [makeItem({ instanceId: 's1', assetId: 'loungeSofa', x: 3, z: 3 })]),
      { storage, now: () => 2 }
    ).ok
  );
  assert.ok(saveFreeRoomLayout(makeValidRoom('fp_kitchen'), { storage, now: () => 3 }).ok);
  assert.ok(deleteFreeRoomLayout('fp_kitchen', { storage, now: () => 4 }).ok);
  assert.ok(resetFreeLayoutsData({ storage }).ok);

  // Legacy key must remain byte-for-byte identical
  assert.equal(storage.getItem(LEGACY_PROGRESS_KEY), legacySnapshot);
  assert.notEqual(FREE_LAYOUTS_STORAGE_KEY, LEGACY_PROGRESS_KEY);
});
