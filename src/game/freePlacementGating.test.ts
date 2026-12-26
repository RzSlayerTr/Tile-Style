import assert from 'node:assert/strict';
import test from 'node:test';
import {
  createCompactDemoScene,
  createShowcaseDemoScene,
} from './freePlacementDemoScene';
import {
  addOwnedFurnitureInstance,
  canPlaceNewAsset,
  commitPlacementPreview,
  computeDragPreview,
  createEmptyEditorRoom,
  getInventoryEntries,
  getOwnershipStats,
  loadEditorRoom,
  persistEditorRoom,
  pickInstanceAtScreenPoint,
  removeSelectedInstance,
  resolvePointerCandidate,
  rotateSelectedInstance,
} from './freePlacementEditor';
import { validateRoomLayout } from './freePlacementEngine';
import {
  createDefaultLayoutForMappedRoom,
  createStarterCompactLayout,
  createStarterLivingLayout,
} from './freePlacementIntegration';
import {
  FREE_LAYOUTS_STORAGE_KEY,
  createMemoryStorageAdapter,
} from './freePlacementStorage';
import type { PlacedFurnitureInstance, RoomLayoutState } from './freePlacementTypes';
import {
  deriveUnlockedKenneyAssets,
  getFurnitureUnlockEntry,
  getProxyUnlockEntries,
  getStarterKitAssetIds,
} from './freePlacementUnlocks';
import { FURNITURE_ASSET_CATALOG, KENNEY_CATALOG, getKenneyAssetById } from './kenneyCatalog';
import { createDefaultProgress } from './storage';
import type { PersistedProgress } from './types';

function makeFreshProgress(): PersistedProgress {
  return createDefaultProgress();
}

function makeRoomWithGrandfatheredBed(): RoomLayoutState {
  const base = createEmptyEditorRoom('free_h1_living', 6, 6, 100);
  const bed: PlacedFurnitureInstance = {
    instanceId: 'grandfathered_bed_1',
    assetId: 'bedSingle',
    direction: 'SE',
    x: 2.0,
    z: 2.0,
    addedAt: 100,
  };
  return { ...base, items: [bed] };
}

// 1. Fresh profile can place all 12 starter assets.
test('fresh profile can place every single one of the 12 starter kit assets', () => {
  const progress = makeFreshProgress();
  const { unlockedIds } = deriveUnlockedKenneyAssets(progress);
  const starterIds = getStarterKitAssetIds();

  assert.equal(starterIds.length, 12);
  assert.equal(unlockedIds.size, 12);

  for (const id of starterIds) {
    const eligibility = canPlaceNewAsset(id, unlockedIds, 'en');
    assert.equal(eligibility.allowed, true, `Expected starter asset ${id} to be placeable`);

    const room = createEmptyEditorRoom('test_starter', 6, 6, 100);
    const asset = getKenneyAssetById(id)!;
    assert.ok(asset, `Missing asset ${id}`);

    // Tabletop items require a supporting parent, so place a desk first for them.
    let targetRoom = room;
    let worldX = 3;
    let worldZ = 3;
    if (asset.layer === 'tabletop') {
      const desk = getKenneyAssetById('desk')!;
      const deskRes = addOwnedFurnitureInstance(
        room,
        resolvePointerCandidate({
          layout: room,
          asset: desk,
          worldX: 2,
          worldZ: 2,
          mode: 'new',
          now: 101,
        }),
        unlockedIds
      );
      assert.equal(deskRes.ok, true);
      targetRoom = deskRes.layout;
      worldX = 2;
      worldZ = 2;
    }

    const candidate = resolvePointerCandidate({
      layout: targetRoom,
      asset,
      worldX,
      worldZ,
      mode: 'new',
      now: 102,
    });
    const res = addOwnedFurnitureInstance(targetRoom, candidate, unlockedIds);
    assert.equal(res.ok, true, `Failed to place starter asset ${id}: ${res.feedbackMessage}`);
    assert.ok(res.committed);
  }
});

// 2. Fresh profile cannot place any of the other 108 assets.
test('fresh profile is blocked from placing all 108 non-starter assets', () => {
  const progress = makeFreshProgress();
  const { unlockedIds } = deriveUnlockedKenneyAssets(progress);
  const starterSet = new Set(getStarterKitAssetIds());

  const lockedAssets = KENNEY_CATALOG.filter((asset) => !starterSet.has(asset.id));
  assert.equal(lockedAssets.length, 108);

  const room = createEmptyEditorRoom('test_locked', 6, 6, 100);
  for (const asset of lockedAssets) {
    const checkEn = canPlaceNewAsset(asset.id, unlockedIds, 'en');
    assert.equal(checkEn.allowed, false, `Expected ${asset.id} to be blocked`);
    assert.equal(checkEn.issue?.reason, 'ASSET_LOCKED');
    assert.ok(checkEn.issue?.hint?.en && checkEn.issue.hint.en.length > 0);
    assert.ok(checkEn.issue?.hint?.tr && checkEn.issue.hint.tr.length > 0);

    const candidate = resolvePointerCandidate({
      layout: room,
      asset,
      worldX: 3,
      worldZ: 3,
      mode: 'new',
      now: 200,
    });
    const res = addOwnedFurnitureInstance(room, candidate, unlockedIds);
    assert.equal(res.ok, false, `Expected addOwnedFurnitureInstance to block ${asset.id}`);
    assert.equal(res.blockedByOwnership, true);
    assert.equal(res.layout.items.length, 0);
  }
});

// 3 & 4. Direct controller, drag preview, and forged preview confirmation reject locked assets.
test('locked asset is blocked through controller, drag preview, and forged preview confirmation', () => {
  const { unlockedIds } = deriveUnlockedKenneyAssets(makeFreshProgress());
  const room = createEmptyEditorRoom('test_bypass', 6, 6, 100);
  const lockedAsset = getKenneyAssetById('bedSingle')!;
  const candidate = resolvePointerCandidate({
    layout: room,
    asset: lockedAsset,
    worldX: 3,
    worldZ: 3,
    mode: 'new',
    now: 300,
  });

  // Direct add-instance call fails
  const direct = addOwnedFurnitureInstance(room, candidate, unlockedIds, { lang: 'en' });
  assert.equal(direct.ok, false);
  assert.equal(direct.blockedByOwnership, true);
  assert.equal(direct.layout, room);

  // Drag preview marks invalid & blockedByOwnership
  const preview = computeDragPreview(room, candidate, 'new', {
    unlockedAssetIds: unlockedIds,
    lang: 'tr',
  });
  assert.equal(preview.valid, false);
  assert.equal(preview.blockedByOwnership, true);
  assert.ok(preview.feedbackMessage.includes('kilitli'));

  // Forged preview claiming valid: true is STILL rejected by commitPlacementPreview
  const forged = { ...preview, valid: true, blockedByOwnership: false, ownershipErrors: [] };
  const commit = commitPlacementPreview(room, forged, 350, {
    unlockedAssetIds: unlockedIds,
    lang: 'en',
  });
  assert.equal(commit.ok, false);
  assert.equal(commit.blockedByOwnership, true);
  assert.equal(commit.layout.items.length, 0);
});

// 5, 6, 7, 8. Grandfathered locked instance can be selected, moved, rotated, and removed without unlocking.
test('grandfathered locked instance stays selectable, movable, rotatable, and removable without unlocking', () => {
  const progress = makeFreshProgress();
  const { unlockedIds } = deriveUnlockedKenneyAssets(progress);
  const initialRoom = makeRoomWithGrandfatheredBed();
  const bedAsset = getKenneyAssetById('bedSingle')!;

  assert.equal(unlockedIds.has('bedSingle'), false);

  // 5. Selectable via hit testing
  const picked = pickInstanceAtScreenPoint(
    [
      {
        instance: initialRoom.items[0],
        asset: bedAsset,
        rect: {
          left: 100,
          top: 100,
          width: 80,
          height: 80,
          nativeWidthPx: 80,
          nativeHeightPx: 80,
          effectiveScale: 1,
          anchorScreenX: 140,
          anchorScreenY: 160,
          worldAnchor: { x: 2, y: 0, z: 2 },
          calibration: {
            anchorXRatio: 0.5,
            anchorYRatio: 0.75,
            scaleMultiplier: 1,
            offsetPxX: 0,
            offsetPxY: 0,
            hasOverride: false,
            isProvisional: false,
          },
        },
      },
    ],
    { x: 140, y: 140 }
  );
  assert.equal(picked?.instanceId, 'grandfathered_bed_1');

  // Cannot place a SECOND copy while locked
  const dupCand = resolvePointerCandidate({
    layout: initialRoom,
    asset: bedAsset,
    worldX: 4.5,
    worldZ: 4.5,
    mode: 'new',
    now: 200,
  });
  const dupRes = addOwnedFurnitureInstance(initialRoom, dupCand, unlockedIds);
  assert.equal(dupRes.ok, false);
  assert.equal(dupRes.blockedByOwnership, true);

  // 6a. Can move the existing grandfathered instance
  const moveCand = resolvePointerCandidate({
    layout: initialRoom,
    asset: bedAsset,
    worldX: 3.0,
    worldZ: 3.0,
    mode: 'move',
    existingInstance: initialRoom.items[0],
    now: 210,
  });
  const movePreview = computeDragPreview(initialRoom, moveCand, 'move', {
    unlockedAssetIds: unlockedIds,
  });
  assert.equal(movePreview.valid, true, movePreview.feedbackMessage);
  const moveCommit = commitPlacementPreview(initialRoom, movePreview, 210, {
    unlockedAssetIds: unlockedIds,
  });
  assert.equal(moveCommit.ok, true);
  assert.equal(moveCommit.layout.items[0].x, 3.0);
  assert.equal(moveCommit.layout.items[0].z, 3.0);

  // 6b. Can rotate the existing grandfathered instance
  const rotRes = rotateSelectedInstance(moveCommit.layout, 'grandfathered_bed_1', 'cw', 220);
  assert.equal(rotRes.ok, true, rotRes.feedbackMessage);
  assert.notEqual(rotRes.nextDirection, 'SE');

  // 7. Can remove the existing grandfathered instance
  const remRes = removeSelectedInstance(rotRes.layout, 'grandfathered_bed_1', 230);
  assert.equal(remRes.ok, true);
  assert.equal(remRes.layout.items.length, 0);

  // 8. Removing a grandfathered instance NEVER unlocks it
  const afterProgressUnlock = deriveUnlockedKenneyAssets(progress);
  assert.equal(afterProgressUnlock.unlockedIds.has('bedSingle'), false);
  assert.equal(afterProgressUnlock.unlockedIds.size, 12);
});

// 9. Unlocking an asset via progression enables new placements immediately without restart.
test('unlocking an asset in progression immediately enables new placements', () => {
  const lockedProgress = makeFreshProgress();
  const lockedSet = deriveUnlockedKenneyAssets(lockedProgress).unlockedIds;
  assert.equal(lockedSet.has('bedSingle'), false);

  const unlockedProgress: PersistedProgress = {
    ...lockedProgress,
    discoveredFurnitureIds: [...lockedProgress.discoveredFurnitureIds, 'h1_bed_bed'],
  };
  const unlockedSet = deriveUnlockedKenneyAssets(unlockedProgress).unlockedIds;
  assert.equal(unlockedSet.has('bedSingle'), true);
  assert.equal(unlockedSet.size, 13);

  const room = createEmptyEditorRoom('test_unlock_now', 6, 6, 100);
  const bedAsset = getKenneyAssetById('bedSingle')!;
  const cand = resolvePointerCandidate({
    layout: room,
    asset: bedAsset,
    worldX: 3,
    worldZ: 3,
    mode: 'new',
    now: 400,
  });

  assert.equal(addOwnedFurnitureInstance(room, cand, lockedSet).ok, false);
  const placed = addOwnedFurnitureInstance(room, cand, unlockedSet);
  assert.equal(placed.ok, true, placed.feedbackMessage);
  assert.equal(placed.layout.items.length, 1);
});

// 10. Inventory filters (all / unlocked / locked / placed) combine with category, layer, and search.
test('inventory ownership filters return exact sets and combine with category, layer, and search', () => {
  const { unlockedIds } = deriveUnlockedKenneyAssets(makeFreshProgress());
  const room = makeRoomWithGrandfatheredBed();

  const stats = getOwnershipStats(unlockedIds);
  assert.deepEqual(stats, { unlockedCount: 12, totalCount: FURNITURE_ASSET_CATALOG.length });

  const all = getInventoryEntries(room, { ownership: 'all' }, unlockedIds);
  const unlocked = getInventoryEntries(room, { ownership: 'unlocked' }, unlockedIds);
  const locked = getInventoryEntries(room, { ownership: 'locked' }, unlockedIds);
  const placed = getInventoryEntries(room, { ownership: 'placed' }, unlockedIds);

  assert.equal(all.length, FURNITURE_ASSET_CATALOG.length);
  assert.equal(unlocked.length, 12);
  assert.equal(locked.length, FURNITURE_ASSET_CATALOG.length - 12);
  assert.equal(placed.length, 1);
  assert.equal(placed[0].asset.id, 'bedSingle');
  assert.equal(placed[0].unlocked, false);
  assert.equal(placed[0].placedCount, 1);

  // Combine ownership + layer + search
  const lockedFloorBeds = getInventoryEntries(
    room,
    { ownership: 'locked', category: 'beds_bedroom', layer: 'floor', search: 'bed' },
    unlockedIds
  );
  assert.ok(lockedFloorBeds.length >= 1);
  assert.ok(lockedFloorBeds.every((e) => !e.unlocked && e.asset.category === 'beds_bedroom'));

  // Search matches localized unlock hints as well
  const byHint = getInventoryEntries(room, { search: 'Bonus Vault' }, unlockedIds);
  assert.ok(byHint.length >= 10);
});

// 11. Existing saved layouts containing now-locked assets are preserved intact.
test('existing saved layouts with now-locked furniture load unchanged without overwriting', () => {
  const adapter = createMemoryStorageAdapter();
  const savedLayout = makeRoomWithGrandfatheredBed();
  const persistRes = persistEditorRoom(savedLayout, true, { storage: adapter });
  assert.equal(persistRes.ok, true);

  let defaultCalled = false;
  const loaded = loadEditorRoom(
    'free_h1_living',
    () => {
      defaultCalled = true;
      return createStarterLivingLayout('free_h1_living', 6, 6, 999);
    },
    { storage: adapter }
  );

  assert.equal(loaded.source, 'saved');
  assert.equal(defaultCalled, false);
  assert.equal(loaded.layout.items.length, 1);
  assert.equal(loaded.layout.items[0].assetId, 'bedSingle');
  assert.equal(loaded.layout.items[0].instanceId, 'grandfathered_bed_1');
});

// 12. New main-app default layouts contain ONLY starter-owned furniture.
test('new main-app default layouts contain exclusively starter-kit assets and pass spatial validation', () => {
  const starterSet = new Set(getStarterKitAssetIds());
  const roomIds = ['free_h1_living', 'free_h2_lounge', 'free_h2_studio'];

  for (const roomId of roomIds) {
    const layout = createDefaultLayoutForMappedRoom(roomId, 500);
    assert.ok(layout, `Expected default layout for ${roomId}`);
    const validation = validateRoomLayout(layout);
    assert.equal(validation.valid, true, JSON.stringify(validation.errors));

    for (const item of layout.items) {
      assert.equal(
        starterSet.has(item.assetId),
        true,
        `Default layout ${roomId} contains non-starter asset ${item.assetId}`
      );
    }
  }

  // Also check explicit starter layout builders directly
  assert.ok(createStarterLivingLayout().items.length >= 8);
  assert.ok(createStarterCompactLayout().items.length >= 4);
});

// 13. Standalone preview demo scenes remain completely unchanged.
test('standalone preview demo scenes retain their original calibration showcase furniture', () => {
  const showcase = createShowcaseDemoScene();
  const compact = createCompactDemoScene();

  const showcaseIds = new Set(showcase.items.map((i) => i.assetId));
  for (const id of [
    'bathroomMirror',
    'bathroomCabinet',
    'bedSingle',
    'bookcaseClosed',
    'laptop',
    'ceilingFan',
  ]) {
    assert.equal(showcaseIds.has(id), true, `Showcase demo missing ${id}`);
  }

  const compactIds = new Set(compact.items.map((i) => i.assetId));
  assert.equal(compactIds.has('bathroomMirror'), true);
  assert.equal(compactIds.has('ceilingFan'), true);
});

// 14. No duplicate ownership entries, proxy metadata preserved, and storage format untouched.
test('no duplicate ownership, proxy metadata preserved, and isolated storage key untouched', () => {
  const { unlockedIds } = deriveUnlockedKenneyAssets(makeFreshProgress());
  const arr = [...unlockedIds];
  assert.equal(new Set(arr).size, arr.length);

  // Proxy metadata preserved with actual Kenney asset name
  const proxies = getProxyUnlockEntries();
  assert.ok(proxies.length > 0);
  const room = createEmptyEditorRoom('test_proxy', 6, 6, 100);
  for (const proxy of proxies) {
    const entry = getInventoryEntries(room, { search: proxy.assetId }, unlockedIds).find(
      (e) => e.asset.id === proxy.assetId
    );
    assert.ok(entry, `Missing proxy inventory entry for ${proxy.assetId}`);
    assert.equal(entry.proxyNote, proxy.proxyNote);
    assert.deepEqual(entry.unlockHint, proxy.unlockHint);
    const catalogAsset = getKenneyAssetById(proxy.assetId)!;
    assert.equal(entry.asset.name.en, catalogAsset.name.en);
    assert.equal(getFurnitureUnlockEntry(proxy.assetId)?.proxyNote, proxy.proxyNote);
  }

  // Storage key format stays versioned and free of ownership fields
  const adapter = createMemoryStorageAdapter();
  const res = persistEditorRoom(createStarterLivingLayout('free_h1_living', 6, 6, 777), true, {
    storage: adapter,
  });
  assert.equal(res.ok, true);
  const raw = adapter.getItem(FREE_LAYOUTS_STORAGE_KEY);
  assert.ok(raw);
  const parsed = JSON.parse(raw) as Record<string, unknown>;
  assert.equal(parsed.schemaVersion, 1);
  assert.equal('unlockedAssetIds' in parsed, false);
  assert.equal('ownership' in parsed, false);
});
