import assert from 'node:assert/strict';
import test from 'node:test';
import { createEmptyEditorRoom, resolvePointerCandidate } from './freePlacementEditor';
import { addFurnitureInstance } from './freePlacementEngine';
import { createMemoryStorageAdapter, FREE_LAYOUTS_STORAGE_KEY, loadFreeRoomLayout, saveFreeRoomLayout } from './freePlacementStorage';
import { getKenneyAssetById } from './kenneyCatalog';
import { claimRoomDesignGoal, getRoomDesignGoals } from './roomDesignGoals';
import { createSaveBackup, parseSaveBackup, restoreSaveBackup } from './saveBackup';
import { createDefaultProgress, migrateProgress, PROGRESS_STORAGE_KEY } from './storage';
import { getIntroAdvice } from './introCoaching';
import { getParticleBudget } from './motion';
import { canCustomizeFurniture, furnitureToneFilter, isFurnitureTone } from './furnitureTones';

test('room goals require actual furniture and pay only once per room', () => {
  let room = createEmptyEditorRoom('free_h1_living', 6, 6);
  const progress = createDefaultProgress();
  const cinema = getRoomDesignGoals(room).find((g) => g.id.endsWith(':cinema'))!;
  assert.equal(claimRoomDesignGoal(progress, room, cinema.id), progress);
  for (const [id, x, z] of [['kayCouch', 2, 3], ['tileWallTV', 4, 0]] as const) {
    const asset = getKenneyAssetById(id)!;
    const candidate = resolvePointerCandidate({ layout: room, asset, worldX: x, worldZ: z, mode: 'new' });
    const result = addFurnitureInstance(room, candidate);
    assert.ok(result.ok, JSON.stringify(result.errors));
    room = result.layout;
  }
  assert.ok(getRoomDesignGoals(room).find((g) => g.id === cinema.id)?.complete);
  const claimed = claimRoomDesignGoal(progress, room, cinema.id);
  assert.equal(claimed.blueprintTokens, progress.blueprintTokens + cinema.reward);
  assert.equal(claimRoomDesignGoal(claimed, room, cinema.id), claimed);
  assert.deepEqual(migrateProgress(JSON.parse(JSON.stringify(claimed))).claimedDesignGoalIds, [cinema.id]);
});

test('backup round trips progress and room layouts and rejects malformed data', () => {
  const storage = createMemoryStorageAdapter();
  const room = createEmptyEditorRoom('free_h1_living', 6, 6);
  assert.ok(saveFreeRoomLayout(room, { storage }).ok);
  const progress = { ...createDefaultProgress(), blueprintTokens: 7 };
  const raw = createSaveBackup(progress, storage);
  const backup = parseSaveBackup(raw);
  assert.ok(backup);
  const destination = createMemoryStorageAdapter();
  assert.ok(restoreSaveBackup(backup, destination));
  assert.equal(JSON.parse(destination.getItem(PROGRESS_STORAGE_KEY)!).blueprintTokens, 7);
  assert.equal(destination.getItem(FREE_LAYOUTS_STORAGE_KEY), storage.getItem(FREE_LAYOUTS_STORAGE_KEY));
  assert.equal(parseSaveBackup('{'), null);
  assert.equal(parseSaveBackup(raw.replace('tile-style-backup', 'other')), null);
  const bad = JSON.parse(raw);
  bad.extras[FREE_LAYOUTS_STORAGE_KEY] = '{}';
  assert.equal(parseSaveBackup(JSON.stringify(bad)), null);
});

test('backup restore rolls back earlier writes on failure', () => {
  const source = createMemoryStorageAdapter();
  const backup = parseSaveBackup(createSaveBackup(createDefaultProgress(), source))!;
  const destination = createMemoryStorageAdapter({ [PROGRESS_STORAGE_KEY]: 'previous' });
  const originalSet = destination.setItem.bind(destination);
  let failOnce = true;
  destination.setItem = (key, value) => {
    if (key === FREE_LAYOUTS_STORAGE_KEY && failOnce) { failOnce = false; throw new Error('full'); }
    originalSet(key, value);
  };
  backup.extras[FREE_LAYOUTS_STORAGE_KEY] = 'new';
  assert.equal(restoreSaveBackup(backup, destination), false);
  assert.equal(destination.getItem(PROGRESS_STORAGE_KEY), 'previous');
});

test('intro tips and particle budgets respect boundaries and reduced motion', () => {
  assert.ok(getIntroAdvice(1, 'tr'));
  assert.ok(getIntroAdvice(10, 'en'));
  assert.equal(getIntroAdvice(11, 'tr'), null);
  assert.equal(getIntroAdvice(0, 'tr'), null);
  assert.equal(getParticleBudget(false, true).maxParticles, 0);
  assert.ok(getParticleBudget(true, false).maxParticles < getParticleBudget(false, false).maxParticles);
});

test('furniture tones persist and invalid tones are rejected', () => {
  const storage = createMemoryStorageAdapter();
  const room = createEmptyEditorRoom('free_h1_living', 6, 6);
  const sofa = getKenneyAssetById('kayCouch')!;
  const placed = addFurnitureInstance(room, resolvePointerCandidate({ layout: room, asset: sofa, worldX: 3, worldZ: 3, mode: 'new' }));
  assert.ok(placed.ok);
  const tinted = { ...placed.layout, items: placed.layout.items.map((item) => ({ ...item, tone: 'cool' as const })) };
  assert.ok(canCustomizeFurniture(sofa));
  assert.ok(!canCustomizeFurniture(getKenneyAssetById('tileWallTV')!));
  assert.ok(isFurnitureTone('cool'));
  assert.notEqual(furnitureToneFilter('cool'), furnitureToneFilter('natural'));
  assert.ok(saveFreeRoomLayout(tinted, { storage }).ok);
  const loaded = loadFreeRoomLayout(room.roomId, { storage });
  assert.ok(loaded.ok);
  assert.equal(loaded.layout?.items[0].tone, 'cool');
  const invalid = { ...tinted, items: tinted.items.map((item) => ({ ...item, tone: 'unknown' })) };
  storage.setItem(FREE_LAYOUTS_STORAGE_KEY, JSON.stringify({ schemaVersion: 1, updatedAt: 1, rooms: [invalid] }));
  assert.equal(loadFreeRoomLayout(room.roomId, { storage }).ok, false);
});
