import test from 'node:test';
import assert from 'node:assert/strict';
import { HOUSES, ROOMS } from './catalog';
import { createDefaultProgress } from './storage';
import { createFreeHomeLayout, freeHomeRoomId, getFreeHomeRooms, legacyHomeRoomId, resolveFreeHomeRoom } from './freeHomeRooms';
import { validateRoomLayout } from './freePlacementEngine';

test('every campaign room has a stable, distinct free editor ID', () => {
  const ids = ROOMS.map((room) => freeHomeRoomId(room.id));
  assert.equal(new Set(ids).size, ROOMS.length);
  assert.equal(freeHomeRoomId('h1_living'), 'free_h1_living');
  assert.equal(freeHomeRoomId('h2_lounge'), 'free_h2_lounge');
  for (const room of ROOMS) {
    const id = freeHomeRoomId(room.id)!;
    assert.equal(legacyHomeRoomId(id), room.id);
    assert.equal(validateRoomLayout(createFreeHomeLayout(id, {}, 100)).valid, true, id);
  }
  assert.equal(freeHomeRoomId('missing'), undefined);
});

test('rooms unlock with campaign progress and preserve previously unlocked houses', () => {
  const progress = createDefaultProgress();
  const initial = getFreeHomeRooms(progress, 'tr');
  assert.equal(initial.available.length, HOUSES[0].roomIds.length);
  assert.equal(resolveFreeHomeRoom('h1_bedroom', initial.available), 'free_h1_bedroom');
  assert.equal(resolveFreeHomeRoom('h2_lounge', initial.available), 'free_h1_living');
  progress.normal.maxUnlockedLevel = 26;
  assert.equal(getFreeHomeRooms(progress, 'en').available.length, 6);
  progress.normal.maxUnlockedLevel = 200;
  assert.equal(getFreeHomeRooms(progress, 'en').available.length, ROOMS.length);
  assert.equal(getFreeHomeRooms(progress, 'en').locked.length, 0);
});

test('legacy placed slots are converted into valid free furniture where possible', () => {
  const layout = createFreeHomeLayout('free_h1_living', { h1_liv_rug: 0, h1_liv_sofa: 1 }, 100);
  assert.equal(validateRoomLayout(layout).valid, true);
  assert.deepEqual(layout.items.map((item) => item.instanceId).sort(), ['legacy_h1_liv_rug', 'legacy_h1_liv_sofa']);
});
