import { shouldConfirmEditorExit, type EditorExitGuardState } from './freePlacementIntegration';
import type { AppScreen, ViewMode } from './types';

export function isHomeTabHighlighted(viewMode: ViewMode): boolean {
  return viewMode === 'free_design';
}

export function isBottomNavVisible(viewMode: ViewMode): boolean {
  return viewMode === 'puzzle' || viewMode === 'free_design';
}

export function canLeaveFreeDesignDirectly(screen: AppScreen, viewMode: ViewMode, guard: EditorExitGuardState): boolean {
  return screen !== 'playing' || viewMode !== 'free_design' || !shouldConfirmEditorExit(guard);
}
