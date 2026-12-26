import type { RoomLayoutState } from './freePlacementTypes';

export interface LayoutHistory {
  past: readonly RoomLayoutState[];
  future: readonly RoomLayoutState[];
}

export const EMPTY_LAYOUT_HISTORY: LayoutHistory = { past: [], future: [] };
const HISTORY_LIMIT = 40;

export function recordLayout(history: LayoutHistory, previous: RoomLayoutState): LayoutHistory {
  return { past: [...history.past, previous].slice(-HISTORY_LIMIT), future: [] };
}

export function undoLayout(history: LayoutHistory, current: RoomLayoutState) {
  const previous = history.past.at(-1);
  if (!previous || previous.roomId !== current.roomId) return null;
  return {
    layout: previous,
    history: { past: history.past.slice(0, -1), future: [...history.future, current] },
  };
}

export function redoLayout(history: LayoutHistory, current: RoomLayoutState) {
  const next = history.future.at(-1);
  if (!next || next.roomId !== current.roomId) return null;
  return {
    layout: next,
    history: { past: [...history.past, current].slice(-HISTORY_LIMIT), future: history.future.slice(0, -1) },
  };
}
