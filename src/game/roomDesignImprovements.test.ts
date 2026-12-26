import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { SUPPLEMENTAL_FURNITURE } from './furniturePack.generated';
import { FURNITURE_PACK_UNLOCKS, newlyUnlockedFurniturePack } from './furniturePackUnlocks';
import { markFurnitureUsed, parseFurniturePreferences, toggleFurnitureFavorite } from './furniturePreferences';
import { createEmptyEditorRoom, describeValidationIssue, getInventoryEntries, resolvePointerCandidate } from './freePlacementEditor';
import { addFurnitureInstance, moveFurnitureInstance, validateRoomLayout } from './freePlacementEngine';
import { deriveUnlockedFurnitureIds } from './freePlacementUnlocks';
import { FURNITURE_ASSET_CATALOG, getKenneyAssetById } from './kenneyCatalog';
import {
  BUILT_IN_ROOM_TEMPLATES, createBuiltInRoomLayout, parseSavedRoomTemplates, prepareSavedRoomLayout,
} from './roomTemplates';
import { createDefaultProgress } from './storage';

test('supplemental furniture has unique unlocks and complete, correctly sized PNGs', () => {
  assert.equal(SUPPLEMENTAL_FURNITURE.length, 17);
  assert.equal(new Set(FURNITURE_ASSET_CATALOG.map((asset) => asset.id)).size, FURNITURE_ASSET_CATALOG.length);
  assert.deepEqual(new Set(FURNITURE_PACK_UNLOCKS.map((entry) => entry.assetId)), new Set(SUPPLEMENTAL_FURNITURE.map((asset) => asset.id)));
  for (const asset of SUPPLEMENTAL_FURNITURE) {
    assert.equal(asset.availableDirections.length, 4);
    for (const meta of Object.values(asset.renderMeta)) {
      assert.ok(meta);
      const png = readFileSync(`src/assets/images/furniture-bits/${meta.filename}`);
      assert.equal(png.toString('ascii', 1, 4), 'PNG');
      assert.equal(png.readUInt32BE(16), meta.widthPx);
      assert.equal(png.readUInt32BE(20), meta.heightPx);
    }
  }
});

test('TV is available from the start and new furniture rewards follow completed levels', () => {
  const initial = createDefaultProgress();
  const next = { ...initial, normal: { ...initial.normal, completedLevels: [...initial.normal.completedLevels, 12] } };
  assert.ok(deriveUnlockedFurnitureIds(initial).has('tileWallTV'));
  assert.ok(!deriveUnlockedFurnitureIds(initial).has('kayArmchair'));
  assert.ok(deriveUnlockedFurnitureIds(next).has('kayArmchair'));
  assert.deepEqual(newlyUnlockedFurniturePack(initial, next).map((entry) => entry.assetId), ['kayArmchair', 'kayCoffeeTable']);
});

test('TV search works in both languages and wall height remains validated', () => {
  const room = createEmptyEditorRoom('test', 6, 6);
  for (const search of ['TV', 'televizyon', 'television']) {
    assert.ok(getInventoryEntries(room, { search }).some((entry) => entry.asset.id === 'tileWallTV'));
  }
  assert.ok(getInventoryEntries(room, { category: 'media' }).some((entry) => entry.asset.id === 'tileWallTV'));
  assert.equal(describeValidationIssue({ reason: 'NOT_ON_WALL', message: '' }, 'tr'), 'Arka duvara yerleştirilmeli');
  const tv = getKenneyAssetById('tileWallTV')!;
  for (const [x, z, direction] of [[0, 3, 'SE'], [3, 0, 'SW']] as const) {
    const candidate = resolvePointerCandidate({ layout: room, asset: tv, worldX: x, worldZ: z, mode: 'new' });
    assert.equal(candidate.direction, direction);
    const placed = addFurnitureInstance(room, candidate);
    assert.ok(placed.ok, JSON.stringify(placed.errors));
    assert.equal(moveFurnitureInstance(placed.layout, candidate.instanceId, { x: candidate.x, z: candidate.z, elevation: 1.4 }).ok, true);
    assert.equal(moveFurnitureInstance(placed.layout, candidate.instanceId, { x: candidate.x, z: candidate.z, elevation: 99 }).ok, false);
  }
});

test('all built-in layouts validate and respect unlocked furniture', () => {
  const room = createEmptyEditorRoom('test', 6, 6);
  const unlocked = deriveUnlockedFurnitureIds(createDefaultProgress());
  for (const template of BUILT_IN_ROOM_TEMPLATES) {
    const layout = createBuiltInRoomLayout(template.id, room, unlocked, 123);
    assert.ok(layout, template.id);
    assert.ok(validateRoomLayout(layout).valid, template.id);
    assert.ok(layout.items.every((item) => unlocked.has(item.assetId)), template.id);
    const saved = { id: template.id, name: template.name.en, layout };
    assert.ok(prepareSavedRoomLayout(saved, { ...room, roomId: 'other' }, unlocked, 456));
    assert.equal(prepareSavedRoomLayout(saved, { ...room, gridCols: 5 }, unlocked), null);
    assert.equal(prepareSavedRoomLayout(saved, room, new Set()), null);
    assert.equal(parseSavedRoomTemplates(JSON.stringify([saved])).length, 1);
  }
  assert.deepEqual(parseSavedRoomTemplates('{broken'), []);
  assert.deepEqual(parseSavedRoomTemplates('[{"id":"bad","name":"Bad","layout":{}}]'), []);
});

test('favorites and recent items are deduplicated and survive malformed stored values', () => {
  let prefs = parseFurniturePreferences('{"favorites":["chair","chair",null],"recent":["tv",42]}');
  assert.deepEqual(prefs, { favorites: ['chair'], recent: ['tv'] });
  prefs = toggleFurnitureFavorite(prefs, 'chair');
  assert.deepEqual(prefs.favorites, []);
  prefs = markFurnitureUsed(markFurnitureUsed(prefs, 'chair'), 'tv');
  assert.deepEqual(prefs.recent, ['tv', 'chair']);
  assert.deepEqual(parseFurniturePreferences('oops'), { favorites: [], recent: [] });
});
