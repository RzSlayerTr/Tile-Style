import test from 'node:test';
import assert from 'node:assert/strict';
import { canLeaveFreeDesignDirectly, isBottomNavVisible, isHomeTabHighlighted } from './freePlacementNavigation';

test('Free Design is the only home view and keeps navigation visible', () => {
  assert.equal(isHomeTabHighlighted('free_design'), true);
  assert.equal(isHomeTabHighlighted('puzzle'), false);
  assert.equal(isBottomNavVisible('free_design'), true);
  assert.equal(isBottomNavVisible('puzzle'), true);
});

test('Leaving the editor guards unsaved work and active placement', () => {
  for (const guard of [
    { hasUnsavedChanges: true, isPlacingOrDragging: false },
    { hasUnsavedChanges: false, isPlacingOrDragging: true },
  ]) {
    assert.equal(canLeaveFreeDesignDirectly('playing', 'free_design', guard), false);
    assert.equal(canLeaveFreeDesignDirectly('playing', 'puzzle', guard), true);
  }
  assert.equal(canLeaveFreeDesignDirectly('playing', 'free_design', {
    hasUnsavedChanges: false, isPlacingOrDragging: false,
  }), true);
});
