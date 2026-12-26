import test from 'node:test';
import assert from 'node:assert/strict';
import { EMPTY_LAYOUT_HISTORY, recordLayout, redoLayout, undoLayout } from './freePlacementHistory';
import { createEmptyEditorRoom } from './freePlacementEditor';

test('undo and redo restore room edits, and a new edit clears redo', () => {
  const initial = createEmptyEditorRoom('room', 6, 6, 1);
  const edited = { ...initial, surfaces: { wall: 1, floor: 2 }, updatedAt: 2 };
  const history = recordLayout(EMPTY_LAYOUT_HISTORY, initial);
  const undone = undoLayout(history, edited)!;
  assert.equal(undone.layout, initial);
  assert.equal(redoLayout(undone.history, undone.layout)?.layout, edited);
  assert.equal(recordLayout(undone.history, initial).future.length, 0);
  assert.equal(undoLayout(history, { ...edited, roomId: 'other' }), null);
});

test('history is bounded', () => {
  let history = EMPTY_LAYOUT_HISTORY;
  for (let i = 0; i < 60; i++) history = recordLayout(history, createEmptyEditorRoom('room', 6, 6, i));
  assert.equal(history.past.length, 40);
});
