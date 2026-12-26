import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Camera,
  Download,
  Ellipsis,
  Grid,
  LayoutTemplate,
  Lock,
  Move,
  PaintRoller,
  Package,
  RotateCcw,
  Save,
  Sparkles,
  Target,
  Undo2,
  Redo2,
  WandSparkles,
  X,
  XCircle,
} from 'lucide-react';
import {
  KENNEY_CALIBRATION_PRESET,
  KENNEY_CALIBRATION_TIERS,
} from '../game/freePlacementCalibration';
import {
  createCompactDemoScene,
  createShowcaseDemoScene,
} from '../game/freePlacementDemoScene';
import {
  DEFAULT_WALL_HEIGHT_TILES,
  moveFurnitureInstance,
  type FreeIsoViewportConfig,
} from '../game/freePlacementEngine';
import {
  EDITOR_ROOM_PRESETS,
  canPlaceNewAsset,
  commitPlacementPreview,
  computeDragPreview,
  createEmptyEditorRoom,
  getAttachedChildren,
  getOwnershipStats,
  loadEditorRoom,
  persistEditorRoom,
  pickInstanceAtScreenPoint,
  removeSelectedInstance,
  resetEditorRoomToDefault,
  resolvePointerCandidate,
  rotateSelectedInstance,
  type ActivePlacementPreview,
  type EditorRoomPreset,
  type HitTestableRenderEntry,
  type SaveStatus,
} from '../game/freePlacementEditor';
import {
  checkFreeRoomAccess,
  shouldConfirmEditorExit,
  type LockedFreeRoomInfo,
  type UnsupportedFreeRoomInfo,
} from '../game/freePlacementIntegration';
import type { FurnitureTone, RoomLayoutState } from '../game/freePlacementTypes';
import { EMPTY_LAYOUT_HISTORY, recordLayout, redoLayout, undoLayout, type LayoutHistory } from '../game/freePlacementHistory';
import { ROOM_FINISHES, ROOM_THEME_PRESETS, validFinishIndex } from '../game/freeRoomFinishes';
import { renderRoomPhoto } from './roomPhoto';
import { getFurnitureUnlockEntry } from '../game/freePlacementUnlocks';
import {
  loadFurniturePreferences, markFurnitureUsed, saveFurniturePreferences, toggleFurnitureFavorite,
} from '../game/furniturePreferences';
import type { Language } from '../game/types';
import { getKenneyAssetById } from '../game/kenneyCatalog';
import { FreeRoomCanvas, type MissingAssetEvent } from './FreeRoomCanvas';
import { FurnitureInventoryDrawer } from './FurnitureInventoryDrawer';
import { PlacementActionBar } from './PlacementActionBar';
import { RoomTemplatesModal } from './RoomTemplatesModal';
import { RoomCameraControls } from './RoomCameraControls';
import { RoomArrangementModal } from './RoomArrangementModal';
import { RoomDesignGoalsModal } from './RoomDesignGoalsModal';
import { DEFAULT_ROOM_CAMERA, screenToRoomFloor, visibleWallSides } from '../game/roomCamera';

function getDefaultLayoutForRoom(roomId: string): RoomLayoutState {
  if (roomId === 'preview_showcase_6x6') return createShowcaseDemoScene();
  if (roomId === 'preview_compact_5x4') return createCompactDemoScene();
  return createEmptyEditorRoom(roomId, 6, 6, Date.now());
}

interface ActiveDragState {
  mode: 'new' | 'move';
  assetId: string;
  pointerId: number;
  instanceId?: string;
  startClientX: number;
  startClientY: number;
  grabOffsetX: number;
  grabOffsetZ: number;
  hasMovedPastThreshold: boolean;
}

interface FeedbackNotice {
  kind: 'info' | 'success' | 'warning' | 'error';
  message: string;
}

export interface FreeRoomEditorProps {
  /** Optional header switch slot when embedded inside the isolated preview shell. */
  modeSwitchSlot?: React.ReactNode;
  /** Optional custom list of supported rooms (defaults to standalone `EDITOR_ROOM_PRESETS`). */
  rooms?: readonly EditorRoomPreset[];
  /** Optional starting room ID when entering from the main application. */
  initialRoomId?: string;
  /** Newly earned furniture to place when entering from a level reward. */
  initialAssetId?: string;
  claimedDesignGoalIds?: readonly string[];
  onClaimDesignGoal?: (id: string, layout: RoomLayoutState) => void;
  /** Explicit monotonic revision bumped by full-game reset so live editor state resyncs cleanly. */
  resetRevision?: number;
  /** Optional factory producing the default layout for a given room ID. */
  defaultLayoutFactory?: (roomId: string) => RoomLayoutState;
  /** Optional locked supported rooms shown as disabled options with progression requirements. */
  lockedRooms?: readonly LockedFreeRoomInfo[];
  /** Optional unsupported rooms displayed transparently as disabled options in the selector. */
  unsupportedRooms?: readonly UnsupportedFreeRoomInfo[];
  /** Optional legacy placed styles used to enforce house progression room locks at every entry point. */
  placedStyles?: Record<string, number>;
  /** Optional UI language override for integration chrome (defaults to `'en'`). */
  lang?: Language;
  /** Optional progression-derived ownership set (omitted only in standalone preview sandbox). */
  unlockedAssetIds?: ReadonlySet<string>;
  completedLevels?: readonly number[];
  /** Optional exit handler displaying a Back button when embedded inside the main app. */
  onExit?: () => void;
  /** Optional callback fired after switching rooms successfully. */
  onRoomChange?: (roomId: string) => void;
  /** Optional callback notifying parent shell of unsaved or active-placement state. */
  onDirtyStateChange?: (state: {
    hasUnsavedChanges: boolean;
    isPlacingOrDragging: boolean;
    saveStatus: SaveStatus;
  }) => void;
}

type PendingGuardAction =
  | { kind: 'exit' }
  | { kind: 'switch'; nextRoomId: string };

export const FreeRoomEditor: React.FC<FreeRoomEditorProps> = ({
  modeSwitchSlot,
  rooms,
  initialRoomId,
  initialAssetId,
  claimedDesignGoalIds = [],
  onClaimDesignGoal,
  resetRevision = 0,
  defaultLayoutFactory,
  lockedRooms,
  unsupportedRooms,
  placedStyles,
  lang = 'en',
  unlockedAssetIds,
  completedLevels = [],
  onExit,
  onRoomChange,
  onDirtyStateChange,
}) => {
  const roomOptions = rooms && rooms.length > 0 ? rooms : EDITOR_ROOM_PRESETS;
  const isRoomOptionAllowed = useCallback(
    (targetRoomId: string): boolean => {
      if (!roomOptions.some((r) => r.roomId === targetRoomId)) return false;
      if (placedStyles) {
        return checkFreeRoomAccess(targetRoomId, placedStyles, lang).allowed;
      }
      return true;
    },
    [lang, placedStyles, roomOptions]
  );
  const resolvedInitialRoomId =
    initialRoomId &&
    roomOptions.some((r) => r.roomId === initialRoomId) &&
    (!placedStyles || checkFreeRoomAccess(initialRoomId, placedStyles, lang).allowed)
      ? initialRoomId
      : roomOptions[0].roomId;
  const resolveDefaultLayout = useCallback(
    (id: string): RoomLayoutState =>
      defaultLayoutFactory ? defaultLayoutFactory(id) : getDefaultLayoutForRoom(id),
    [defaultLayoutFactory]
  );

  const [roomId, setRoomId] = useState<string>(resolvedInitialRoomId);

  const initialLoad = useMemo(
    () =>
      loadEditorRoom(resolvedInitialRoomId, () =>
        defaultLayoutFactory
          ? defaultLayoutFactory(resolvedInitialRoomId)
          : getDefaultLayoutForRoom(resolvedInitialRoomId)
      ),
    // Initialize once per mount so editing state never resets on parent re-renders.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const [layout, setLayout] = useState<RoomLayoutState>(initialLoad.layout);
  const [canPersist, setCanPersist] = useState<boolean>(initialLoad.canPersist);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>(initialLoad.saveStatus);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState<boolean>(false);
  const [pendingAction, setPendingAction] = useState<PendingGuardAction | null>(null);
  const [storageErrorText, setStorageErrorText] = useState<string | null>(
    initialLoad.error?.message ?? null
  );

  const [selectedInstanceId, setSelectedInstanceId] = useState<string | null>(null);
  const [placingAssetId, setPlacingAssetId] = useState<string | null>(() =>
    initialAssetId && getKenneyAssetById(initialAssetId) &&
      (!unlockedAssetIds || unlockedAssetIds.has(initialAssetId)) ? initialAssetId : null
  );
  const [preview, setPreview] = useState<ActivePlacementPreview | null>(null);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [showGuides, setShowGuides] = useState<boolean>(false);
  const [finishesOpen, setFinishesOpen] = useState(false);
  const [templatesOpen, setTemplatesOpen] = useState(false);
  const [arrangementOpen, setArrangementOpen] = useState(false);
  const [goalsOpen, setGoalsOpen] = useState(false);
  const [finePlacement, setFinePlacement] = useState(false);
  const [mobileToolsOpen, setMobileToolsOpen] = useState(false);
  const [camera, setCamera] = useState(DEFAULT_ROOM_CAMERA);
  const [photo, setPhoto] = useState<{ blob: Blob; url: string } | null>(null);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [mobileInventoryOpen, setMobileInventoryOpen] = useState<boolean>(false);
  const [confirmResetOpen, setConfirmResetOpen] = useState<boolean>(false);
  const [roomAccessPanelOpen, setRoomAccessPanelOpen] = useState<boolean>(false);
  const [missingAssetCount, setMissingAssetCount] = useState<number>(0);
  const [notice, setNotice] = useState<FeedbackNotice | null>(
    initialLoad.error
      ? {
          kind: 'error',
          message: `Saved data could not be loaded (${initialLoad.error.code}). Editing in safe read-only preview mode.`,
        }
      : null
  );

  // Refs mirror active state so global pointer listeners stay stable and never miss frames.
  const layoutRef = useRef<RoomLayoutState>(layout);
  const historyRef = useRef<LayoutHistory>(EMPTY_LAYOUT_HISTORY);
  const [history, setHistory] = useState<LayoutHistory>(EMPTY_LAYOUT_HISTORY);
  const [furniturePreferences, setFurniturePreferences] = useState(loadFurniturePreferences);
  useEffect(() => saveFurniturePreferences(furniturePreferences), [furniturePreferences]);
  const canPersistRef = useRef<boolean>(canPersist);
  const previewRef = useRef<ActivePlacementPreview | null>(preview);
  const unlockedAssetIdsRef = useRef<ReadonlySet<string> | undefined>(unlockedAssetIds);
  const placedStylesRef = useRef<Record<string, number> | undefined>(placedStyles);
  const dragRef = useRef<ActiveDragState | null>(null);
  const canvasHostRef = useRef<HTMLDivElement | null>(null);
  const viewportRef = useRef<FreeIsoViewportConfig | null>(null);
  const noticeTimerRef = useRef<number | null>(null);
  const lastResetRevisionRef = useRef<number>(resetRevision);

  useEffect(() => {
    layoutRef.current = layout;
  }, [layout]);

  useEffect(() => {
    canPersistRef.current = canPersist;
  }, [canPersist]);

  useEffect(() => {
    previewRef.current = preview;
  }, [preview]);

  useEffect(() => {
    unlockedAssetIdsRef.current = unlockedAssetIds;
  }, [unlockedAssetIds]);

  useEffect(() => {
    placedStylesRef.current = placedStyles;
  }, [placedStyles]);

  const effectivePlacingAssetId =
    placingAssetId && (!unlockedAssetIds || unlockedAssetIds.has(placingAssetId))
      ? placingAssetId
      : null;

  const showNotice = useCallback((next: FeedbackNotice, durationMs = 3600) => {
    if (noticeTimerRef.current !== null) {
      window.clearTimeout(noticeTimerRef.current);
      noticeTimerRef.current = null;
    }
    setNotice(next);
    if (durationMs > 0) {
      noticeTimerRef.current = window.setTimeout(() => {
        setNotice((cur) => (cur === next ? null : cur));
        noticeTimerRef.current = null;
      }, durationMs);
    }
  }, []);

  useEffect(
    () => () => {
      if (noticeTimerRef.current !== null) {
        window.clearTimeout(noticeTimerRef.current);
      }
    },
    []
  );

  // Explicit full-game reset synchronization when parent bumps `resetRevision`.
  useEffect(() => {
    if (resetRevision === lastResetRevisionRef.current) return;
    lastResetRevisionRef.current = resetRevision;
    setFurniturePreferences(loadFurniturePreferences());

    if (noticeTimerRef.current !== null) {
      window.clearTimeout(noticeTimerRef.current);
      noticeTimerRef.current = null;
    }

    dragRef.current = null;
    setIsDragging(false);
    setPreview(null);
    setSelectedInstanceId(null);
    setPlacingAssetId(null);
    setPendingAction(null);
    setConfirmResetOpen(false);
    setTemplatesOpen(false);
    setArrangementOpen(false);
    setMobileToolsOpen(false);
    setCamera(DEFAULT_ROOM_CAMERA);
    setRoomAccessPanelOpen(false);
    setMobileInventoryOpen(false);
    setHasUnsavedChanges(false);
    setMissingAssetCount(0);

    const freshLoaded = loadEditorRoom(resolvedInitialRoomId, () =>
      resolveDefaultLayout(resolvedInitialRoomId)
    );
    historyRef.current = EMPTY_LAYOUT_HISTORY;
    setHistory(EMPTY_LAYOUT_HISTORY);
    layoutRef.current = freshLoaded.layout;
    setRoomId(resolvedInitialRoomId);
    setLayout(freshLoaded.layout);
    setCanPersist(freshLoaded.canPersist);
    setSaveStatus(freshLoaded.saveStatus);
    setStorageErrorText(freshLoaded.error?.message ?? null);
    setNotice(
      freshLoaded.error
        ? {
            kind: 'error',
            message: `Saved data could not be loaded (${freshLoaded.error.code}). Editing in safe read-only preview mode.`,
          }
        : null
    );
    onRoomChange?.(resolvedInitialRoomId);
  }, [resetRevision, resolvedInitialRoomId, resolveDefaultLayout, onRoomChange]);

  const isPlacingOrDragging = isDragging || effectivePlacingAssetId !== null || preview !== null;

  useEffect(() => {
    onDirtyStateChange?.({ hasUnsavedChanges, isPlacingOrDragging, saveStatus });
  }, [hasUnsavedChanges, isPlacingOrDragging, saveStatus, onDirtyStateChange]);

  // Warn before closing the browser tab when unpersisted in-memory edits exist.
  useEffect(() => {
    if (!hasUnsavedChanges) return;
    const onBeforeUnload = (ev: BeforeUnloadEvent) => {
      ev.preventDefault();
      ev.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [hasUnsavedChanges]);

  const saveLayoutIfAllowed = useCallback((nextLayout: RoomLayoutState, record = true) => {
    if (record) {
      const existing = new Set(layoutRef.current.items.map((item) => item.instanceId));
      const added = nextLayout.items.filter((item) => !existing.has(item.instanceId));
      if (added.length) setFurniturePreferences((prefs) =>
        added.reduce((next, item) => markFurnitureUsed(next, item.assetId), prefs));
      historyRef.current = recordLayout(historyRef.current, layoutRef.current);
      setHistory(historyRef.current);
    }
    layoutRef.current = nextLayout;
    const res = persistEditorRoom(nextLayout, canPersistRef.current);
    setSaveStatus(res.saveStatus);
    if (!res.ok) {
      setHasUnsavedChanges(true);
      setStorageErrorText(res.message ?? 'Save failed');
      showNotice(
        {
          kind: 'error',
          message: res.message ?? 'Could not save room layout.',
        },
        0
      );
      return false;
    }
    setHasUnsavedChanges(false);
    setStorageErrorText(null);
    return true;
  }, [showNotice]);

  const handleHistory = useCallback((direction: 'undo' | 'redo') => {
    const result = (direction === 'undo' ? undoLayout : redoLayout)(historyRef.current, layoutRef.current);
    if (!result) return;
    historyRef.current = result.history;
    setHistory(result.history);
    setLayout(result.layout);
    setSelectedInstanceId(null);
    setPreview(null);
    saveLayoutIfAllowed(result.layout, false);
  }, [saveLayoutIfAllowed]);

  const handleToneChange = useCallback((tone: FurnitureTone) => {
    const current = layoutRef.current;
    const item = current.items.find((entry) => entry.instanceId === selectedInstanceId);
    if (!item || (item.tone ?? 'natural') === tone) return;
    const next = { ...current, updatedAt: Date.now(), items: current.items.map((entry) =>
      entry.instanceId === item.instanceId ? { ...entry, tone } : entry) };
    setLayout(next);
    saveLayoutIfAllowed(next);
  }, [selectedInstanceId, saveLayoutIfAllowed]);

  const handleFinish = useCallback((kind: 'wall' | 'floor', index: number) => {
    const current = layoutRef.current;
    const surfaces = {
      wall: validFinishIndex(current.surfaces?.wall, 'wall'),
      floor: validFinishIndex(current.surfaces?.floor, 'floor'),
    };
    if (surfaces[kind] === index) return;
    const next = { ...current, surfaces: { ...surfaces, [kind]: index }, updatedAt: Date.now() };
    setLayout(next);
    saveLayoutIfAllowed(next);
  }, [saveLayoutIfAllowed]);

  const applyTheme = useCallback((wall: number, floor: number) => {
    const next = { ...layoutRef.current, surfaces: { wall, floor }, updatedAt: Date.now() };
    setLayout(next);
    saveLayoutIfAllowed(next);
  }, [saveLayoutIfAllowed]);

  useEffect(() => () => { if (photo) URL.revokeObjectURL(photo.url); }, [photo]);

  const handlePhoto = useCallback(async () => {
    if (!canvasHostRef.current || photoBusy) return;
    setPhotoBusy(true);
    try {
      const blob = await renderRoomPhoto(canvasHostRef.current);
      setPhoto({ blob, url: URL.createObjectURL(blob) });
    } catch {
      showNotice({ kind: 'error', message: lang === 'tr' ? 'Fotoğraf oluşturulamadı. Görseller yüklendikten sonra tekrar dene.' : 'Could not create the photo. Try again once images have loaded.' });
    } finally {
      setPhotoBusy(false);
    }
  }, [lang, photoBusy, showNotice]);

  const performRoomSwitch = useCallback(
    (nextRoomId: string) => {
      if (placedStylesRef.current) {
        const access = checkFreeRoomAccess(nextRoomId, placedStylesRef.current, lang);
        if (!access.allowed) {
          setPendingAction(null);
          showNotice(
            {
              kind: 'warning',
              message:
                access.message ??
                (lang === 'tr'
                  ? 'Bu oda henüz açılamıyor.'
                  : 'This room is not currently accessible.'),
            },
            3400
          );
          return;
        }
      } else if (!isRoomOptionAllowed(nextRoomId)) {
        setPendingAction(null);
        showNotice(
          {
            kind: 'warning',
            message:
              lang === 'tr'
                ? 'Bu oda henüz kullanılamıyor.'
                : 'This room is not currently available.',
          },
          3200
        );
        return;
      }

      dragRef.current = null;
      setIsDragging(false);
      setPreview(null);
      setSelectedInstanceId(null);
      setPlacingAssetId(null);
      setConfirmResetOpen(false);
      setTemplatesOpen(false);
      setArrangementOpen(false);
      setMobileToolsOpen(false);
      setCamera(DEFAULT_ROOM_CAMERA);
      setRoomAccessPanelOpen(false);
      setPendingAction(null);
      setHasUnsavedChanges(false);
      setMissingAssetCount(0);

      const loaded = loadEditorRoom(nextRoomId, () => resolveDefaultLayout(nextRoomId));
      historyRef.current = EMPTY_LAYOUT_HISTORY;
      setHistory(EMPTY_LAYOUT_HISTORY);
      layoutRef.current = loaded.layout;
      setRoomId(nextRoomId);
      setLayout(loaded.layout);
      setCanPersist(loaded.canPersist);
      setSaveStatus(loaded.saveStatus);
      setStorageErrorText(loaded.error?.message ?? null);
      onRoomChange?.(nextRoomId);

      if (loaded.error) {
        showNotice(
          {
            kind: 'error',
            message: `Saved data could not be loaded (${loaded.error.code}). Original save preserved.`,
          },
          0
        );
      } else {
        showNotice(
          {
            kind: 'info',
            message:
              loaded.source === 'saved'
                ? lang === 'tr'
                  ? 'Kaydedilmiş oda düzeni yüklendi.'
                  : 'Loaded your saved room layout.'
                : lang === 'tr'
                  ? 'Varsayılan oda düzeni açıldı.'
                  : 'Opened default room layout.',
          },
          2200
        );
      }
    },
    [isRoomOptionAllowed, lang, onRoomChange, resolveDefaultLayout, showNotice]
  );

  const handleRoomSwitch = useCallback(
    (nextRoomId: string) => {
      if (nextRoomId === roomId) return;
      if (placedStylesRef.current) {
        const access = checkFreeRoomAccess(nextRoomId, placedStylesRef.current, lang);
        if (!access.allowed) {
          showNotice(
            {
              kind: 'warning',
              message:
                access.message ??
                (lang === 'tr'
                  ? 'Bu oda henüz açılamıyor.'
                  : 'This room is not currently accessible.'),
            },
            3400
          );
          return;
        }
      } else if (!isRoomOptionAllowed(nextRoomId)) {
        return;
      }
      if (shouldConfirmEditorExit({ hasUnsavedChanges, isPlacingOrDragging })) {
        setPendingAction({ kind: 'switch', nextRoomId });
        return;
      }
      performRoomSwitch(nextRoomId);
    },
    [hasUnsavedChanges, isPlacingOrDragging, isRoomOptionAllowed, lang, performRoomSwitch, roomId, showNotice]
  );

  const handleRequestExit = useCallback(() => {
    if (!onExit) return;
    if (shouldConfirmEditorExit({ hasUnsavedChanges, isPlacingOrDragging })) {
      setPendingAction({ kind: 'exit' });
      return;
    }
    onExit();
  }, [hasUnsavedChanges, isPlacingOrDragging, onExit]);

  const handleConfirmPendingAction = useCallback(() => {
    const action = pendingAction;
    if (!action) return;
    if (action.kind === 'switch' && placedStylesRef.current) {
      const access = checkFreeRoomAccess(action.nextRoomId, placedStylesRef.current, lang);
      if (!access.allowed) {
        setPendingAction(null);
        showNotice(
          {
            kind: 'warning',
            message:
              access.message ??
              (lang === 'tr'
                ? 'Bu oda henüz açılamıyor.'
                : 'This room is not currently accessible.'),
          },
          3400
        );
        return;
      }
    }
    dragRef.current = null;
    setIsDragging(false);
    setPreview(null);
    setPlacingAssetId(null);
    setPendingAction(null);
    setHasUnsavedChanges(false);
    if (action.kind === 'exit') {
      onExit?.();
    } else {
      performRoomSwitch(action.nextRoomId);
    }
  }, [lang, onExit, pendingAction, performRoomSwitch, showNotice]);

  const updatePreviewForClientPoint = useCallback(
    (drag: ActiveDragState, clientX: number, clientY: number): ActivePlacementPreview | null => {
      const host = canvasHostRef.current;
      const vp = viewportRef.current;
      if (!host || !vp) return null;

      const rect = host.getBoundingClientRect();
      const insideCanvas =
        clientX >= rect.left &&
        clientX <= rect.right &&
        clientY >= rect.top &&
        clientY <= rect.bottom;

      if (!insideCanvas && drag.mode === 'new') {
        setPreview(null);
        return null;
      }

      const asset = getKenneyAssetById(drag.assetId);
      if (!asset) return null;

      const world = screenToRoomFloor(
        { x: clientX - rect.left, y: clientY - rect.top },
        vp, layoutRef.current, camera.rotation
      );
      const existing =
        drag.mode === 'move' && drag.instanceId
          ? layoutRef.current.items.find((it) => it.instanceId === drag.instanceId)
          : undefined;

      const candidate = resolvePointerCandidate({
        layout: layoutRef.current,
        asset,
        worldX: world.x + drag.grabOffsetX,
        worldZ: world.z + drag.grabOffsetZ,
        mode: drag.mode,
        existingInstance: existing,
        allowedWallSides: visibleWallSides(camera.rotation),
        snapStep: finePlacement ? 0.1 : 0.25,
        wallHeightTiles: DEFAULT_WALL_HEIGHT_TILES,
        now: Date.now(),
      });

      const nextPreview = computeDragPreview(layoutRef.current, candidate, drag.mode, {
        wallHeightTiles: DEFAULT_WALL_HEIGHT_TILES,
        unlockedAssetIds: unlockedAssetIdsRef.current,
        lang,
      });
      setPreview(nextPreview);
      return nextPreview;
    },
    [lang, finePlacement, camera.rotation]
  );

  const finishDrag = useCallback(
    (cancelled: boolean) => {
      const drag = dragRef.current;
      if (!drag) return;
      const activePreview = previewRef.current;
      dragRef.current = null;
      setIsDragging(false);

      if (cancelled || !activePreview) {
        setPreview(null);
        if (cancelled) {
          showNotice({ kind: 'info', message: 'Placement cancelled.' }, 1800);
        }
        return;
      }

      // A tiny pointer gesture on an existing item is treated as selection, not movement.
      if (drag.mode === 'move' && !drag.hasMovedPastThreshold) {
        setPreview(null);
        if (drag.instanceId) {
          setSelectedInstanceId(drag.instanceId);
          setPlacingAssetId(null);
        }
        return;
      }

      const commit = commitPlacementPreview(layoutRef.current, activePreview, Date.now(), {
        wallHeightTiles: DEFAULT_WALL_HEIGHT_TILES,
        unlockedAssetIds: unlockedAssetIdsRef.current,
        lang,
      });

      setPreview(null);

      if (!commit.ok) {
        showNotice(
          {
            kind: 'warning',
            message:
              drag.mode === 'move'
                ? `${commit.feedbackMessage}. Restored previous position.`
                : commit.feedbackMessage,
          },
          3200
        );
        return;
      }

      setLayout(commit.layout);
      if (commit.committed) {
        setSelectedInstanceId(commit.committed.instanceId);
      }
      if (drag.mode === 'new') {
        setPlacingAssetId(null);
        setMobileInventoryOpen(false);
      }
      const saved = saveLayoutIfAllowed(commit.layout);
      if (saved) {
        showNotice({ kind: 'success', message: commit.feedbackMessage }, 2400);
      }
    },
    [lang, saveLayoutIfAllowed, showNotice]
  );

  // Global pointer tracking during active drags so dragging from the drawer or off-canvas stays rock solid.
  useEffect(() => {
    if (!isDragging) return;

    const onMove = (ev: PointerEvent) => {
      const drag = dragRef.current;
      if (!drag || ev.pointerId !== drag.pointerId) return;
      if (!drag.hasMovedPastThreshold) {
        if (Math.hypot(ev.clientX - drag.startClientX, ev.clientY - drag.startClientY) < 6) {
          return;
        }
        drag.hasMovedPastThreshold = true;
      }
      ev.preventDefault();
      updatePreviewForClientPoint(drag, ev.clientX, ev.clientY);
    };

    const onUp = (ev: PointerEvent) => {
      const drag = dragRef.current;
      if (!drag || ev.pointerId !== drag.pointerId) return;
      if (drag.hasMovedPastThreshold) {
        updatePreviewForClientPoint(drag, ev.clientX, ev.clientY);
      }
      finishDrag(false);
    };

    const onCancel = (ev: PointerEvent) => {
      const drag = dragRef.current;
      if (!drag || ev.pointerId !== drag.pointerId) return;
      finishDrag(true);
    };

    window.addEventListener('pointermove', onMove, { passive: false });
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onCancel);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onCancel);
    };
  }, [isDragging, updatePreviewForClientPoint, finishDrag]);

  const handleStartInventoryDrag = useCallback(
    (assetId: string, clientX: number, clientY: number, pointerId: number) => {
      const eligibility = canPlaceNewAsset(assetId, unlockedAssetIdsRef.current, lang);
      if (!eligibility.allowed) {
        showNotice(
          {
            kind: 'warning',
            message: eligibility.issue?.message ?? 'This furniture item is locked.',
          },
          3200
        );
        return;
      }
      setSelectedInstanceId(null);
      setPlacingAssetId(null);
      setMobileInventoryOpen(false);
      const drag: ActiveDragState = {
        mode: 'new',
        assetId,
        pointerId,
        startClientX: clientX,
        startClientY: clientY,
        grabOffsetX: 0,
        grabOffsetZ: 0,
        hasMovedPastThreshold: true,
      };
      dragRef.current = drag;
      setIsDragging(true);
      updatePreviewForClientPoint(drag, clientX, clientY);
    },
    [lang, showNotice, updatePreviewForClientPoint]
  );

  const handleSelectInventoryItem = useCallback(
    (assetId: string) => {
      const eligibility = canPlaceNewAsset(assetId, unlockedAssetIdsRef.current, lang);
      if (!eligibility.allowed) {
        setPlacingAssetId(null);
        setPreview(null);
        showNotice(
          {
            kind: 'warning',
            message: eligibility.issue?.message ?? 'This furniture item is locked.',
          },
          3200
        );
        return;
      }
      if (placingAssetId === assetId) {
        setPlacingAssetId(null);
        setPreview(null);
        return;
      }
      setSelectedInstanceId(null);
      setCamera((current) => current.panMode ? { ...current, panMode: false } : current);
      setPlacingAssetId(assetId);
      setPreview(null);
      setMobileInventoryOpen(false);
      const asset = getKenneyAssetById(assetId);
      if (asset) {
        showNotice(
          {
            kind: 'info',
            message:
              lang === 'tr'
                ? `${asset.name.tr} yerleştirmek için odada bir noktaya dokun.`
                : `Move over the room and click to place ${asset.name.en}.`,
          },
          2800
        );
      }
    },
    [lang, placingAssetId, showNotice]
  );

  const handleCanvasPointerDown = useCallback(
    (
      ev: React.PointerEvent<HTMLDivElement>,
      info: {
        viewport: FreeIsoViewportConfig;
        containerRect: DOMRect;
        hitEntries: HitTestableRenderEntry[];
      }
    ) => {
      if (ev.button !== 0 && ev.pointerType === 'mouse') return;

      // Tap-to-place mode: clicking canvas commits the preview at the tapped world coordinate.
      if (placingAssetId) {
        const eligibility = canPlaceNewAsset(placingAssetId, unlockedAssetIdsRef.current, lang);
        if (!eligibility.allowed) {
          setPlacingAssetId(null);
          setPreview(null);
          showNotice(
            {
              kind: 'warning',
              message: eligibility.issue?.message ?? 'This furniture item is locked.',
            },
            3200
          );
          return;
        }
        const asset = getKenneyAssetById(placingAssetId);
        if (!asset) return;
        const world = screenToRoomFloor(
          { x: ev.clientX - info.containerRect.left, y: ev.clientY - info.containerRect.top },
          info.viewport, layoutRef.current, camera.rotation
        );
        const candidate = resolvePointerCandidate({
          layout: layoutRef.current,
          asset,
          worldX: world.x,
          worldZ: world.z,
          mode: 'new',
          allowedWallSides: visibleWallSides(camera.rotation),
          snapStep: finePlacement ? 0.1 : 0.25,
          wallHeightTiles: DEFAULT_WALL_HEIGHT_TILES,
          now: Date.now(),
        });
        const nextPreview = computeDragPreview(layoutRef.current, candidate, 'new', {
          wallHeightTiles: DEFAULT_WALL_HEIGHT_TILES,
          unlockedAssetIds: unlockedAssetIdsRef.current,
          lang,
        });
        if (!nextPreview.valid) {
          setPreview(nextPreview);
          showNotice({ kind: 'warning', message: nextPreview.feedbackMessage }, 3000);
          return;
        }
        const commit = commitPlacementPreview(layoutRef.current, nextPreview, Date.now(), {
          wallHeightTiles: DEFAULT_WALL_HEIGHT_TILES,
          unlockedAssetIds: unlockedAssetIdsRef.current,
          lang,
        });
        if (commit.ok) {
          setLayout(commit.layout);
          setPreview(null);
          setPlacingAssetId(null);
          setSelectedInstanceId(commit.committed?.instanceId ?? null);
          const saved = saveLayoutIfAllowed(commit.layout);
          if (saved) {
            showNotice({ kind: 'success', message: commit.feedbackMessage }, 2400);
          }
        } else {
          showNotice({ kind: 'warning', message: commit.feedbackMessage }, 3000);
        }
        return;
      }

      // Hit-test existing sprites (reverse painter order with touch slop on touch input).
      const localPt = {
        x: ev.clientX - info.containerRect.left,
        y: ev.clientY - info.containerRect.top,
      };
      const slopPx = ev.pointerType === 'touch' ? 8 : 0;
      const picked = pickInstanceAtScreenPoint(info.hitEntries, localPt, slopPx);

      if (!picked) {
        setSelectedInstanceId(null);
        setPreview(null);
        return;
      }

      setSelectedInstanceId(picked.instanceId);
      const world = screenToRoomFloor(localPt, info.viewport, layoutRef.current, camera.rotation);
      const drag: ActiveDragState = {
        mode: 'move',
        assetId: picked.assetId,
        pointerId: ev.pointerId,
        instanceId: picked.instanceId,
        startClientX: ev.clientX,
        startClientY: ev.clientY,
        grabOffsetX: picked.x - world.x,
        grabOffsetZ: picked.z - world.z,
        hasMovedPastThreshold: false,
      };
      dragRef.current = drag;
      setIsDragging(true);
    },
    [lang, placingAssetId, saveLayoutIfAllowed, showNotice, finePlacement, camera.rotation]
  );

  const handleCanvasPointerMove = useCallback(
    (
      ev: React.PointerEvent<HTMLDivElement>,
      info: { viewport: FreeIsoViewportConfig; containerRect: DOMRect }
    ) => {
      if (dragRef.current || !placingAssetId) return;
      const asset = getKenneyAssetById(placingAssetId);
      if (!asset) return;
      const world = screenToRoomFloor(
        { x: ev.clientX - info.containerRect.left, y: ev.clientY - info.containerRect.top },
        info.viewport, layoutRef.current, camera.rotation
      );
      const candidate = resolvePointerCandidate({
        layout: layoutRef.current,
        asset,
        worldX: world.x,
        worldZ: world.z,
        mode: 'new',
        allowedWallSides: visibleWallSides(camera.rotation),
      snapStep: finePlacement ? 0.1 : 0.25,
        wallHeightTiles: DEFAULT_WALL_HEIGHT_TILES,
        now: Date.now(),
      });
      setPreview(
        computeDragPreview(layoutRef.current, candidate, 'new', {
          wallHeightTiles: DEFAULT_WALL_HEIGHT_TILES,
          unlockedAssetIds: unlockedAssetIdsRef.current,
          lang,
        })
      );
    },
    [lang, placingAssetId, finePlacement, camera.rotation]
  );

  const handleRotate = useCallback(
    (turn: 'cw' | 'ccw') => {
      if (!selectedInstanceId) return;
      const selected = layoutRef.current.items.find((item) => item.instanceId === selectedInstanceId);
      if (selected && getKenneyAssetById(selected.assetId)?.layer === 'wall') return;
      const res = rotateSelectedInstance(
        layoutRef.current,
        selectedInstanceId,
        turn,
        Date.now(),
        { wallHeightTiles: DEFAULT_WALL_HEIGHT_TILES, lang }
      );
      if (!res.ok) {
        showNotice({ kind: 'warning', message: res.feedbackMessage }, 3000);
        return;
      }
      setLayout(res.layout);
      const saved = saveLayoutIfAllowed(res.layout);
      if (saved) {
        showNotice({ kind: 'success', message: res.feedbackMessage }, 2400);
      }
    },
    [selectedInstanceId, saveLayoutIfAllowed, showNotice, lang]
  );

  const handleRemove = useCallback(() => {
    if (!selectedInstanceId) return;
    const res = removeSelectedInstance(layoutRef.current, selectedInstanceId, Date.now(), undefined, lang);
    if (!res.ok) {
      showNotice({ kind: 'warning', message: res.feedbackMessage }, 2400);
      return;
    }
    setLayout(res.layout);
    setSelectedInstanceId(null);
    setPreview(null);
    const saved = saveLayoutIfAllowed(res.layout);
    if (saved) {
      showNotice({ kind: 'success', message: res.feedbackMessage }, 3200);
    }
  }, [selectedInstanceId, saveLayoutIfAllowed, showNotice, lang]);

  const handleWallHeight = useCallback((delta: number) => {
    const current = layoutRef.current;
    const item = current.items.find((entry) => entry.instanceId === selectedInstanceId);
    if (!item || getKenneyAssetById(item.assetId)?.layer !== 'wall') return;
    const result = moveFurnitureInstance(current, item.instanceId, {
      x: item.x, z: item.z, elevation: Math.round(((item.elevation ?? 0) + delta) * 100) / 100,
      updatedAt: Date.now(),
    });
    if (!result.ok) {
      showNotice({ kind: 'warning', message: lang === 'tr'
        ? 'Bu yükseklikte yer yok. Duvar sınırlarını ve diğer eşyaları kontrol et.'
        : 'No room at this height. Check the wall bounds and nearby items.' });
      return;
    }
    setLayout(result.layout);
    saveLayoutIfAllowed(result.layout);
  }, [selectedInstanceId, lang, saveLayoutIfAllowed, showNotice]);

  const handleConfirmReset = useCallback(() => {
    if (placedStylesRef.current) {
      const access = checkFreeRoomAccess(roomId, placedStylesRef.current, lang);
      if (!access.allowed) {
        setConfirmResetOpen(false);
        showNotice(
          {
            kind: 'warning',
            message:
              access.message ??
              (lang === 'tr'
                ? 'Bu oda henüz açılamıyor.'
                : 'This room is not currently accessible.'),
          },
          3200
        );
        return;
      }
    }
    const defaultLayout = resolveDefaultLayout(roomId);
    const res = resetEditorRoomToDefault(roomId, defaultLayout, canPersistRef.current);
    historyRef.current = recordLayout(historyRef.current, layoutRef.current);
    setHistory(historyRef.current);
    layoutRef.current = res.layout;
    setLayout(res.layout);
    setSaveStatus(res.saveStatus);
    setSelectedInstanceId(null);
    setPlacingAssetId(null);
    setPreview(null);
    setConfirmResetOpen(false);
    setHasUnsavedChanges(res.saveStatus === 'error');
    if (res.error) {
      showNotice({ kind: 'error', message: res.error.message }, 0);
    } else {
      showNotice({ kind: 'info', message: 'Room reset to its default layout.' }, 2600);
    }
  }, [lang, resolveDefaultLayout, roomId, showNotice]);

  // Keyboard shortcuts for desktop ergonomics
  useEffect(() => {
    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.defaultPrevented) return;
      if (templatesOpen || arrangementOpen) {
        if (ev.key === 'Escape') { setTemplatesOpen(false); setArrangementOpen(false); }
        return;
      }
      if (photo && ev.key !== 'Escape') return;
      const target = ev.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'SELECT' || target.tagName === 'TEXTAREA')) {
        return;
      }
      if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'z' && !isDragging && !placingAssetId) {
        ev.preventDefault();
        handleHistory(ev.shiftKey ? 'redo' : 'undo');
        return;
      }
      if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'y' && !isDragging && !placingAssetId) {
        ev.preventDefault();
        handleHistory('redo');
        return;
      }
      if (ev.key === 'Escape') {
        if (mobileToolsOpen) {
          setMobileToolsOpen(false);
        } else if (photo) {
          setPhoto(null);
        } else if (pendingAction) {
          setPendingAction(null);
        } else if (dragRef.current) {
          finishDrag(true);
        } else if (placingAssetId) {
          setPlacingAssetId(null);
          setPreview(null);
        } else if (selectedInstanceId) {
          setSelectedInstanceId(null);
        } else if (confirmResetOpen) {
          setConfirmResetOpen(false);
        } else if (roomAccessPanelOpen) {
          setRoomAccessPanelOpen(false);
        } else if (mobileInventoryOpen) {
          setMobileInventoryOpen(false);
        }
        return;
      }
      if (pendingAction || !selectedInstanceId || isDragging || placingAssetId) return;
      if (ev.key === 'r' || ev.key === 'R') {
        ev.preventDefault();
        handleRotate(ev.shiftKey ? 'ccw' : 'cw');
      } else if (ev.key === 'Delete' || ev.key === 'Backspace') {
        ev.preventDefault();
        handleRemove();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    pendingAction,
    photo,
    templatesOpen,
    arrangementOpen,
    mobileToolsOpen,
    selectedInstanceId,
    isDragging,
    placingAssetId,
    confirmResetOpen,
    roomAccessPanelOpen,
    mobileInventoryOpen,
    finishDrag,
    handleRotate,
    handleRemove,
    handleHistory,
  ]);

  const handleViewportChange = useCallback((vp: FreeIsoViewportConfig | null) => {
    viewportRef.current = vp;
  }, []);

  const handleMissingAsset = useCallback((_ev: MissingAssetEvent) => {
    setMissingAssetCount((c) => c + 1);
  }, []);

  const selectedInstance = useMemo(
    () => (selectedInstanceId ? layout.items.find((it) => it.instanceId === selectedInstanceId) ?? null : null),
    [selectedInstanceId, layout.items]
  );
  const selectedAsset = useMemo(
    () => (selectedInstance ? getKenneyAssetById(selectedInstance.assetId) ?? null : null),
    [selectedInstance]
  );
  const selectedChildCount = useMemo(
    () => (selectedInstance ? getAttachedChildren(layout, selectedInstance.instanceId).length : 0),
    [layout, selectedInstance]
  );
  const placingAsset = useMemo(
    () => (effectivePlacingAssetId ? getKenneyAssetById(effectivePlacingAssetId) ?? null : null),
    [effectivePlacingAssetId]
  );
  const ownershipStats = useMemo(
    () => getOwnershipStats(unlockedAssetIds),
    [unlockedAssetIds]
  );
  const selectedIsGrandfatheredLocked = useMemo(
    () => Boolean(selectedInstance && unlockedAssetIds && !unlockedAssetIds.has(selectedInstance.assetId)),
    [selectedInstance, unlockedAssetIds]
  );
  const selectedUnlockHint = useMemo(() => {
    if (!selectedInstance || !selectedIsGrandfatheredLocked) return undefined;
    return getFurnitureUnlockEntry(selectedInstance.assetId)?.unlockHint[lang];
  }, [lang, selectedInstance, selectedIsGrandfatheredLocked]);

  const saveLabel =
    saveStatus === 'saved'
      ? lang === 'tr'
        ? 'Kaydedildi'
        : 'Saved'
      : saveStatus === 'saving'
        ? lang === 'tr'
          ? 'Kaydediliyor'
          : 'Saving'
        : saveStatus === 'error'
          ? lang === 'tr'
            ? 'Kayıt sorunu'
            : 'Save issue'
          : lang === 'tr'
            ? 'Varsayılan'
            : 'Default';

  const statusTone =
    preview && !preview.valid
      ? 'border-[#b83b2a] bg-[#fdf1ef] text-[#8f2d1f]'
      : preview && preview.valid
        ? 'border-[#2f6e49] bg-[#ebf6ef] text-[#1f5133]'
        : notice?.kind === 'error'
          ? 'border-[#b83b2a] bg-[#fdf1ef] text-[#8f2d1f]'
          : notice?.kind === 'warning'
            ? 'border-[#b87b1f] bg-[#fdf6e8] text-[#70490d]'
            : notice?.kind === 'success'
              ? 'border-[#2f6e49] bg-[#ebf6ef] text-[#1f5133]'
              : 'border-[#c7b090] bg-[#fffdf8] text-[#432712]';

  const liveBannerText = preview ? preview.feedbackMessage : notice?.message ?? null;

  return (
    <div
      data-testid="free-room-editor"
      className={`relative flex h-full w-full flex-col overflow-hidden bg-[#ebe0cf] text-[#432712] ${
        isDragging ? 'touch-none select-none' : ''
      }`}
    >
      {/* Compact Scandinavian workspace toolbar: 2 crisp rows on mobile, 1 unified row on desktop */}
      <header className="relative z-40 flex flex-wrap items-center justify-between gap-x-2 gap-y-1.5 border-b border-[#cbb699] bg-gradient-to-b from-[#fffdf8] to-[#f7ecdc] px-3 py-2 shadow-[0_2px_10px_rgba(67,39,18,0.06)] sm:px-4">
        <div className="flex w-full min-w-0 items-center gap-1.5 sm:w-auto sm:gap-2.5">
          {onExit && (
            <button
              type="button"
              data-testid="free-editor-back-btn"
              onClick={handleRequestExit}
              aria-label={lang === 'tr' ? 'Evim ekranına dön' : 'Back to My Home'}
              className="flex min-h-[38px] shrink-0 items-center gap-1 whitespace-nowrap rounded-xl border border-[#c7b090] bg-[#fffdf8] px-2.5 text-xs font-bold text-[#432712] transition hover:bg-[#f2e6d4] cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">{lang === 'tr' ? 'Evim' : 'My Home'}</span>
            </button>
          )}
          <h1 className="sr-only md:not-sr-only md:shrink-0 md:font-display md:text-base md:font-extrabold md:tracking-tight md:text-[#432712]">
            {lang === 'tr' ? 'Serbest Tasarım' : 'Free Home Design'}
          </h1>
          <label className="sr-only" htmlFor="editor-room-select">
            {lang === 'tr' ? 'Oda seç' : 'Select room'}
          </label>
          <select
            id="editor-room-select"
            data-testid="editor-room-select"
            value={roomId}
            onChange={(e) => handleRoomSwitch(e.target.value)}
            className="min-h-[38px] min-w-0 flex-1 rounded-xl border border-[#bfa786] bg-[#fffdf8] px-2.5 text-xs font-bold text-[#432712] shadow-[inset_0_1px_0_rgba(255,255,255,0.85)] focus:border-[#3d7a55] focus:outline-none focus:ring-2 focus:ring-[#3d7a55]/25 sm:flex-none sm:max-w-[272px]"
          >
            {(lockedRooms && lockedRooms.length > 0) ||
            (unsupportedRooms && unsupportedRooms.length > 0) ? (
              <>
                <optgroup label={lang === 'tr' ? 'Açık Odalar' : 'Available Rooms'}>
                  {roomOptions.map((preset) => (
                    <option key={preset.roomId} value={preset.roomId}>
                      {preset.label}
                    </option>
                  ))}
                </optgroup>
                {lockedRooms && lockedRooms.length > 0 && (
                  <optgroup label={lang === 'tr' ? 'Kilitli Odalar' : 'Locked Rooms'}>
                    {lockedRooms.map((info) => (
                      <option
                        key={info.freeRoomId}
                        value={info.freeRoomId}
                        disabled
                        data-room-state="locked"
                      >
                        {info.label} — {info.reason}
                      </option>
                    ))}
                  </optgroup>
                )}
                {unsupportedRooms && unsupportedRooms.length > 0 && (
                  <optgroup
                    label={
                      lang === 'tr'
                        ? 'Henüz Desteklenmeyenler'
                        : 'Not Yet Supported'
                    }
                  >
                    {unsupportedRooms.map((info) => (
                      <option
                        key={info.legacyRoomId}
                        value={info.legacyRoomId}
                        disabled
                        data-room-state="unsupported"
                      >
                        {info.label} — {lang === 'tr' ? 'yakında' : 'unsupported'}
                      </option>
                    ))}
                  </optgroup>
                )}
              </>
            ) : (
              roomOptions.map((preset) => (
                <option key={preset.roomId} value={preset.roomId}>
                  {preset.label}
                </option>
              ))
            )}
          </select>
          {((lockedRooms && lockedRooms.length > 0) ||
            (unsupportedRooms && unsupportedRooms.length > 0)) && (
            <button
              type="button"
              data-testid="room-access-info-btn"
              aria-expanded={roomAccessPanelOpen}
              aria-label={
                lang === 'tr'
                  ? 'Oda erişim durumunu ve kilitli odaları göster'
                  : 'View room access and locked rooms'
              }
              title={
                lang === 'tr'
                  ? 'Odalar ve kilit durumu'
                  : 'Rooms & lock status'
              }
              onClick={() => setRoomAccessPanelOpen((v) => !v)}
              className={`flex min-h-[38px] shrink-0 items-center gap-1 whitespace-nowrap rounded-xl border px-2.5 text-xs font-bold transition cursor-pointer ${
                roomAccessPanelOpen
                  ? 'border-[#8f5e16] bg-[#fdf1da] text-[#5e3d0a] shadow-xs'
                  : 'border-[#c7b090] bg-[#fffdf8] text-[#5c3d24] hover:bg-[#f2e6d4]'
              }`}
            >
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="tabular-nums">
                {(lockedRooms?.length ?? 0) + (unsupportedRooms?.length ?? 0)}
              </span>
            </button>
          )}
          <span
            className="hidden items-center gap-1 whitespace-nowrap rounded-lg border border-[#dfd1bc] bg-[#fffdf8]/80 px-2.5 py-1.5 text-xs font-semibold text-[#5c3d24] tabular-nums sm:inline-flex"
            aria-label={
              lang === 'tr' ? `Kayıt durumu: ${saveLabel}` : `Save status: ${saveLabel}`
            }
            title={storageErrorText ?? undefined}
          >
            {saveStatus === 'error' ? (
              <AlertCircle className="h-3.5 w-3.5 text-[#b83b2a]" aria-hidden="true" />
            ) : saveStatus === 'saved' ? (
              <CheckCircle2 className="h-3.5 w-3.5 text-[#2f6e49]" aria-hidden="true" />
            ) : (
              <Save className="h-3.5 w-3.5 text-[#7c5f43]" aria-hidden="true" />
            )}
            <span>{saveLabel}</span>
            <span aria-hidden="true" className="text-[#a58c71]">
              ·
            </span>
            <span>
              {lang === 'tr' ? `${layout.items.length} öğe` : `${layout.items.length} placed`}
            </span>
          </span>
        </div>

        <div className="flex w-full flex-wrap items-center justify-between gap-1 sm:w-auto sm:justify-end sm:gap-1.5">
          <div className="flex min-w-0 flex-wrap items-center gap-1 sm:gap-1.5">
            {modeSwitchSlot}

            {(['undo', 'redo'] as const).map((direction) => {
              const Icon = direction === 'undo' ? Undo2 : Redo2;
              const label = direction === 'undo'
                ? lang === 'tr' ? 'Geri al' : 'Undo'
                : lang === 'tr' ? 'Yinele' : 'Redo';
              return (
                <button key={direction} type="button" aria-label={label} title={label}
                  disabled={!(direction === 'undo' ? history.past.length : history.future.length) || isDragging}
                  onClick={() => handleHistory(direction)}
                  className="flex min-h-[34px] min-w-[34px] items-center justify-center rounded-xl border border-[#c7b090] bg-[#fffdf8] text-[#432712] hover:bg-[#f2e6d4] disabled:opacity-40">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </button>
              );
            })}

            <button type="button" onClick={() => setFinishesOpen((open) => !open)}
              aria-expanded={finishesOpen} aria-label={lang === 'tr' ? 'Duvar ve zemin' : 'Walls and floors'}
              className="flex min-h-[34px] items-center gap-1 rounded-xl border border-[#c7b090] bg-[#fffdf8] px-2 text-xs font-bold text-[#432712]">
              <PaintRoller className="h-4 w-4" aria-hidden="true" />
              <span>{lang === 'tr' ? 'Yüzeyler' : 'Finishes'}</span>
            </button>
            <button type="button" onClick={() => setTemplatesOpen(true)}
              disabled={isDragging || Boolean(placingAsset)}
              aria-label={lang === 'tr' ? 'Oda şablonları' : 'Room templates'}
              title={lang === 'tr' ? 'Oda şablonları' : 'Room templates'}
              className="flex min-h-[34px] min-w-[34px] items-center justify-center rounded-xl border border-[#c7b090] bg-[#fffdf8] disabled:opacity-40">
              <LayoutTemplate className="h-4 w-4" aria-hidden="true" />
            </button>
            <button type="button" onClick={() => setArrangementOpen(true)}
              disabled={isDragging || Boolean(placingAssetId)}
              aria-label={lang === 'tr' ? 'Yerleşim önerisi' : 'Arrangement proposal'}
              title={lang === 'tr' ? 'Yerleşim önerisi' : 'Arrangement proposal'}
              className="flex min-h-[34px] min-w-[34px] items-center justify-center rounded-xl border border-[#c7b090] bg-[#fffdf8] disabled:opacity-40">
              <WandSparkles className="h-4 w-4" aria-hidden="true" />
            </button>
            {onClaimDesignGoal && <button type="button" onClick={() => setGoalsOpen(true)}
              disabled={isDragging || Boolean(placingAssetId)} aria-label={lang === 'tr' ? 'Tasarım görevleri' : 'Design goals'}
              title={lang === 'tr' ? 'Tasarım görevleri' : 'Design goals'}
              className="flex min-h-[34px] min-w-[34px] items-center justify-center rounded-xl border border-[#c7b090] bg-[#fffdf8] disabled:opacity-40">
              <Target className="h-4 w-4" aria-hidden="true" />
            </button>}
            <button type="button" onClick={() => setFinePlacement((fine) => !fine)}
              aria-pressed={finePlacement}
              aria-label={lang === 'tr' ? 'Hassas yerleşim' : 'Fine placement'}
              title={lang === 'tr' ? 'Hassas yerleşim' : 'Fine placement'}
              className={`hidden min-h-[34px] items-center gap-1 rounded-xl border border-[#c7b090] px-2 text-xs font-bold sm:flex ${finePlacement ? 'bg-[#3d7a55] text-white' : 'bg-[#fffdf8] text-[#432712]'}`}>
              <Move className="h-4 w-4" aria-hidden="true" /><span className="hidden sm:inline">{lang === 'tr' ? 'Hassas' : 'Fine'}</span>
            </button>
            <button type="button" onClick={() => void handlePhoto()} disabled={photoBusy || isDragging || Boolean(placingAsset)}
              aria-label={lang === 'tr' ? 'Fotoğraf modu' : 'Photo mode'}
              title={lang === 'tr' ? 'Fotoğraf modu' : 'Photo mode'}
              className="flex min-h-[34px] min-w-[34px] items-center justify-center rounded-xl border border-[#c7b090] bg-[#fffdf8] disabled:opacity-40">
              <Camera className="h-4 w-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => setShowGuides((v) => !v)}
              aria-pressed={showGuides}
              aria-label={lang === 'tr' ? 'Kılavuz' : 'Guides'}
              title={lang === 'tr' ? 'Kılavuz' : 'Guides'}
              className={`hidden min-h-[34px] sm:min-h-[38px] shrink-0 items-center gap-1 sm:gap-1.5 whitespace-nowrap rounded-xl border px-2 sm:px-2.5 text-[11px] sm:text-xs font-bold transition cursor-pointer sm:flex ${
                showGuides
                  ? 'border-[#285238] bg-[#3d7a55] text-[#fffdf8]'
                  : 'border-[#c7b090] bg-[#fffdf8] text-[#432712] hover:bg-[#f2e6d4]'
              }`}
            >
              <Grid className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">{lang === 'tr' ? 'Kılavuz' : 'Guides'}</span>
            </button>

            {confirmResetOpen ? (
              <div className="flex items-center gap-1 rounded-xl border border-[#b83b2a] bg-[#fdf1ef] px-2 py-1">
                <span className="whitespace-nowrap text-[11px] font-bold text-[#8f2d1f]">
                  {lang === 'tr' ? 'Oda sıfırlansın mı?' : 'Reset room?'}
                </span>
                <button
                  type="button"
                  onClick={handleConfirmReset}
                  className="min-h-[28px] rounded-lg bg-[#c85b47] px-2 text-[11px] font-bold text-[#fffdf8] hover:bg-[#b54d3b] cursor-pointer"
                >
                  {lang === 'tr' ? 'Sıfırla' : 'Reset'}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmResetOpen(false)}
                  className="min-h-[28px] rounded-lg border border-[#c7b090] bg-[#fffdf8] px-2 text-[11px] font-semibold text-[#432712] cursor-pointer"
                >
                  {lang === 'tr' ? 'İptal' : 'Cancel'}
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmResetOpen(true)}
                aria-label={lang === 'tr' ? 'Oda düzenini sıfırla' : 'Reset room layout'}
                title={lang === 'tr' ? 'Oda düzenini sıfırla' : 'Reset room layout'}
                className="hidden min-h-[34px] sm:min-h-[38px] shrink-0 items-center gap-1 sm:gap-1.5 whitespace-nowrap rounded-xl border border-[#c7b090] bg-[#fffdf8] px-2 sm:px-2.5 text-[11px] sm:text-xs font-bold text-[#432712] transition hover:bg-[#f2e6d4] cursor-pointer sm:flex"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">{lang === 'tr' ? 'Sıfırla' : 'Reset'}</span>
              </button>
            )}
            <button type="button" onClick={() => setMobileToolsOpen((open) => !open)} aria-expanded={mobileToolsOpen}
              aria-label={lang === 'tr' ? 'Diğer araçlar' : 'More tools'}
              className="flex min-h-[34px] min-w-[34px] items-center justify-center rounded-xl border border-[#c7b090] bg-[#fffdf8] sm:hidden">
              <Ellipsis className="h-4 w-4" />
            </button>
          </div>

          {/* Compact mobile save + placed count status chip (fits cleanly on Row 2) */}
          <span
            className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border border-[#dfd1bc] bg-[#fffdf8]/85 px-1.5 py-1 text-[10.5px] font-semibold text-[#5c3d24] tabular-nums sm:hidden"
            aria-label={
              lang === 'tr' ? `Kayıt durumu: ${saveLabel}` : `Save status: ${saveLabel}`
            }
            title={storageErrorText ?? undefined}
          >
            {saveStatus === 'error' ? (
              <AlertCircle className="h-3 w-3 text-[#b83b2a]" aria-hidden="true" />
            ) : saveStatus === 'saved' ? (
              <CheckCircle2 className="h-3 w-3 text-[#2f6e49]" aria-hidden="true" />
            ) : (
              <Save className="h-3 w-3 text-[#7c5f43]" aria-hidden="true" />
            )}
            <span>{saveLabel}</span>
            <span aria-hidden="true" className="text-[#a58c71]">
              ·
            </span>
            <span>{layout.items.length}</span>
          </span>
        </div>
        {mobileToolsOpen && (
          <div className="absolute right-3 top-full z-50 mt-1 w-56 space-y-1 rounded-xl border border-[#c7b090] bg-[#fffdf8] p-2 shadow-lg sm:hidden">
            <button type="button" aria-pressed={finePlacement} onClick={() => { setFinePlacement((fine) => !fine); setMobileToolsOpen(false); }}
              className="block min-h-10 w-full rounded-lg px-3 text-left text-sm font-bold aria-pressed:bg-[#dce9d7]">{lang === 'tr' ? 'Hassas yerleşim' : 'Fine placement'}</button>
            <button type="button" aria-pressed={showGuides} onClick={() => { setShowGuides((guides) => !guides); setMobileToolsOpen(false); }}
              className="block min-h-10 w-full rounded-lg px-3 text-left text-sm font-bold aria-pressed:bg-[#dce9d7]">{lang === 'tr' ? 'Kılavuz' : 'Guides'}</button>
            <button type="button" onClick={() => { setConfirmResetOpen(true); setMobileToolsOpen(false); }}
              className="block min-h-10 w-full rounded-lg px-3 text-left text-sm font-bold text-[#a94232]">{lang === 'tr' ? 'Oda düzenini sıfırla' : 'Reset room layout'}</button>
            <p className="border-t border-[#e0d1bb] px-3 py-2 text-xs text-[#5c3d24]">{lang === 'tr'
              ? 'İki parmakla yakınlaştır veya kaydır. El düğmesiyle tek parmakla kaydırabilirsin.'
              : 'Pinch to zoom or move with two fingers. Use the hand button to pan with one finger.'}</p>
          </div>
        )}
      </header>

      {finishesOpen && (
        <section aria-label={lang === 'tr' ? 'Yüzey seçenekleri' : 'Surface options'}
          className="flex max-h-[30dvh] shrink-0 flex-wrap items-center gap-3 overflow-y-auto border-b border-[#cbb699] bg-[#fffdf8] px-3 py-2">
          {(['wall', 'floor'] as const).map((kind) => (
            <fieldset key={kind} className="flex flex-wrap items-center gap-1.5">
              <legend className="sr-only">{kind === 'wall' ? (lang === 'tr' ? 'Duvar' : 'Wall') : (lang === 'tr' ? 'Zemin' : 'Floor')}</legend>
              <span aria-hidden="true" className="text-xs font-bold">{kind === 'wall' ? (lang === 'tr' ? 'Duvar' : 'Wall') : (lang === 'tr' ? 'Zemin' : 'Floor')}</span>
              {ROOM_FINISHES[kind].slice(0, 4).map((finish, index) => (
                <button key={finish.name.en} type="button" onClick={() => handleFinish(kind, index)}
                  aria-label={finish.name[lang]} aria-pressed={validFinishIndex(layout.surfaces?.[kind], kind) === index}
                  className="h-7 w-7 rounded-full border-2 border-[#bfa786] aria-pressed:ring-2 aria-pressed:ring-[#3d7a55]"
                  style={{ backgroundColor: 'left' in finish ? finish.left : finish.color }} />
              ))}
            </fieldset>
          ))}
          <fieldset className="flex flex-wrap items-center gap-1.5">
            <legend className="text-xs font-bold">{lang === 'tr' ? 'Kampanya temaları' : 'Campaign themes'}</legend>
            {ROOM_THEME_PRESETS.map((theme) => (
              <button key={theme.id} type="button" disabled={!completedLevels.includes(theme.level)}
                onClick={() => applyTheme(theme.wall, theme.floor)}
                className="rounded-lg border border-[#c7b090] px-2 py-1 text-[11px] font-bold disabled:opacity-45">
                {theme.name[lang]} {!completedLevels.includes(theme.level) && `· ${theme.level}`}
              </button>
            ))}
          </fieldset>
        </section>
      )}

      {/* Inline confirmation guard when leaving or switching with unsaved edits or active placement */}
      {pendingAction && (
        <div
          role="alertdialog"
          aria-live="assertive"
          data-testid="free-editor-exit-guard"
          className="flex flex-wrap items-center justify-between gap-2 border-b border-[#b87b1f] bg-[#fdf6e8] px-3 py-2 text-xs text-[#5e3d0a] sm:px-4"
        >
          <span className="flex items-center gap-1.5 font-semibold">
            <AlertCircle className="h-4 w-4 shrink-0 text-[#b87b1f]" aria-hidden="true" />
            <span>
              {lang === 'tr'
                ? hasUnsavedChanges
                  ? 'Kaydedilmemiş yerleşim değişiklikleri kaybolacak.'
                  : 'Devam eden mobilya yerleşimi iptal edilecek.'
                : hasUnsavedChanges
                  ? 'Unsaved placement changes will be lost.'
                  : 'Your active furniture placement will be cancelled.'}
            </span>
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              data-testid="free-editor-guard-keep"
              onClick={() => setPendingAction(null)}
              className="min-h-[34px] rounded-xl border border-[#c7b090] bg-[#fffdf8] px-3 font-bold text-[#432712] hover:bg-[#f2e6d4] cursor-pointer"
            >
              {lang === 'tr' ? 'Düzenlemeye Dön' : 'Keep Editing'}
            </button>
            <button
              type="button"
              data-testid="free-editor-guard-discard"
              onClick={handleConfirmPendingAction}
              className="min-h-[34px] rounded-xl bg-[#c85b47] px-3 font-bold text-[#fffdf8] hover:bg-[#b54d3b] cursor-pointer"
            >
              {lang === 'tr' ? 'Vazgeç ve Çık' : 'Discard & Leave'}
            </button>
          </div>
        </div>
      )}

      {/* Accessible room access explanation panel (quick switch unlocked + locked progress + unsupported reasons) */}
      {roomAccessPanelOpen &&
        ((lockedRooms && lockedRooms.length > 0) ||
          (unsupportedRooms && unsupportedRooms.length > 0)) && (
          <div
            data-testid="room-access-panel"
            className="max-h-[46dvh] overflow-y-auto border-b border-[#cbb699] bg-[#fffdf8] px-3 py-3 text-xs text-[#432712] shadow-md sm:px-4"
          >
            <div className="mb-2.5 flex items-center justify-between gap-2">
              <span className="font-display text-xs font-extrabold text-[#432712]">
                {lang === 'tr' ? 'Odalar ve Erişim Durumu' : 'Rooms & Access Status'}
              </span>
              <button
                type="button"
                aria-label={lang === 'tr' ? 'Paneli kapat' : 'Close panel'}
                onClick={() => setRoomAccessPanelOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#d6c3a8] bg-[#faf4ea] text-[#5c3d24] hover:bg-[#f0e3cf] cursor-pointer"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>

            {roomOptions.length > 0 && (
              <div className="mb-3 space-y-1.5">
                <div className="text-[11px] font-bold uppercase tracking-wide text-[#245235]">
                  {lang === 'tr'
                    ? `Açık Odalar (${roomOptions.length})`
                    : `Available Rooms (${roomOptions.length})`}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {roomOptions.map((preset) => {
                    const isCurrent = preset.roomId === roomId;
                    return (
                      <button
                        key={preset.roomId}
                        type="button"
                        onClick={() => handleRoomSwitch(preset.roomId)}
                        className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                          isCurrent
                            ? 'border-[#285238] bg-[#e9f4ec] text-[#245235] shadow-xs'
                            : 'border-[#d6c3a8] bg-[#faf4ea] text-[#432712] hover:bg-[#f2e6d4]'
                        }`}
                      >
                        {isCurrent && <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
                        <span>{preset.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="grid gap-2.5 sm:grid-cols-2">
              {lockedRooms && lockedRooms.length > 0 && (
                <div className="space-y-1.5" data-testid="room-access-locked-list">
                  <div className="text-[11px] font-bold uppercase tracking-wide text-[#8f5e16]">
                    {lang === 'tr'
                      ? `Kilitli Odalar (${lockedRooms.length})`
                      : `Locked Rooms (${lockedRooms.length})`}
                  </div>
                  {lockedRooms.map((info) => {
                    const pct =
                      info.totalSlots > 0
                        ? Math.round((info.completedSlots / info.totalSlots) * 100)
                        : 0;
                    return (
                      <div
                        key={info.freeRoomId}
                        data-testid={`locked-room-info-${info.freeRoomId}`}
                        className="rounded-xl border border-dashed border-[#c99b4f] bg-[#fdf6e8] px-3 py-2"
                      >
                        <div className="flex items-center justify-between gap-2 font-bold text-[#5e3d0a]">
                          <span className="flex min-w-0 items-center gap-1.5">
                            <Lock className="h-3 w-3 shrink-0" aria-hidden="true" />
                            <span className="truncate">{info.label}</span>
                          </span>
                          <span className="shrink-0 text-[10px] font-extrabold text-[#8f5e16] tabular-nums">
                            {info.completedSlots}/{info.totalSlots}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[11px] text-[#70490d]">{info.reason}</p>
                        {info.totalSlots > 0 && (
                          <div
                            className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#ecd9b8]"
                            aria-hidden="true"
                          >
                            <div
                              className="h-full rounded-full bg-[#c98b2c] transition-all"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
              {unsupportedRooms && unsupportedRooms.length > 0 && (
                <div className="space-y-1.5" data-testid="room-access-unsupported-list">
                  <div className="text-[11px] font-bold uppercase tracking-wide text-[#75614f]">
                    {lang === 'tr'
                      ? `Henüz Desteklenmeyen (${unsupportedRooms.length})`
                      : `Not Yet Supported (${unsupportedRooms.length})`}
                  </div>
                  {unsupportedRooms.map((info) => (
                    <div
                      key={info.legacyRoomId}
                      data-testid={`unsupported-room-info-${info.legacyRoomId}`}
                      className="rounded-xl border border-[#dfd1bc] bg-[#f7f0e4] px-3 py-2"
                    >
                      <div className="truncate font-bold text-[#5c4836]">{info.label}</div>
                      <p className="mt-0.5 text-[11px] text-[#75614f]">{info.reason}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

      {/* Main Editor Body: dominant room canvas + docked inventory drawer (desktop) / split bottom sheet (mobile) */}
      <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden lg:flex-row">
        {/* Room Canvas Stage */}
        <main className="relative flex min-h-0 flex-1 flex-col overflow-hidden bg-[#efe9df]">
          <div
            ref={canvasHostRef}
            className={`relative min-h-0 flex-1 ${isDragging ? 'touch-none' : ''}`}
          >
            {/* Missing asset quiet warning chip when applicable */}
            {missingAssetCount > 0 && (
              <div className="pointer-events-none absolute right-3 top-3 z-20 rounded-lg border border-[#b87b1f] bg-[#fdf6e8] px-2.5 py-1 text-[11px] font-semibold text-[#70490d] shadow-xs tabular-nums">
                {lang === 'tr'
                  ? `${missingAssetCount} eksik görsel`
                  : `${missingAssetCount} missing asset(s)`}
              </div>
            )}

            {/* Subtle validation / status banner overlaid cleanly at top-center of the canvas area */}
            {liveBannerText && (
              <div className="pointer-events-none absolute left-3 right-3 top-14 z-20 flex justify-center">
                <div
                  role="status"
                  aria-live="polite"
                  data-testid="editor-feedback-banner"
                  className={`flex max-w-full items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold shadow-sm ${statusTone}`}
                >
                  {preview && !preview.valid ? (
                    <XCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  ) : preview && preview.valid ? (
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  ) : notice?.kind === 'error' ? (
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  ) : notice?.kind === 'success' ? (
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  ) : null}
                  <span className="truncate">{liveBannerText}</span>
                </div>
              </div>
            )}

            <FreeRoomCanvas
              layout={layout}
              camera={camera}
              onCameraChange={setCamera}
              paddingRatio={0.09}
              calibration={KENNEY_CALIBRATION_PRESET}
              showDebugGuides={showGuides}
              selectedInstanceId={selectedInstanceId}
              preview={preview}
              isDragging={isDragging}
              isPlacing={Boolean(placingAssetId)}
              onMissingAsset={handleMissingAsset}
              onViewportChange={handleViewportChange}
              onCanvasPointerDown={handleCanvasPointerDown}
              onCanvasPointerMove={handleCanvasPointerMove}
              onCanvasPointerCancel={() => finishDrag(true)}
            />
          </div>

          <RoomCameraControls camera={camera} setCamera={setCamera} lang={lang}
            disabled={isDragging || Boolean(placingAssetId)}
            onViewChange={() => { setSelectedInstanceId(null); setPreview(null); }} />

          {/* Quiet desktop interaction guide when canvas is idle */}
          {!selectedInstance &&
            !placingAsset &&
            !preview &&
            !roomAccessPanelOpen && (
              <div className="pointer-events-none absolute bottom-3 left-3 right-3 z-10 hidden justify-center lg:flex">
                <div className="rounded-xl border border-[#cbb699]/80 bg-[#fffdf8]/88 px-3.5 py-1.5 text-[11px] font-semibold text-[#6c4f37] shadow-xs backdrop-blur-xs">
                  {lang === 'tr'
                    ? 'Mobilyayı seçip taşı · Tekerlekle yaklaştır · Görünüm düğmeleriyle odayı döndür'
                    : 'Select furniture to move it · Scroll to zoom · Use the view controls to rotate'}
                </div>
              </div>
            )}

          {/* Contextual Action Bar anchored cleanly at bottom-center of canvas */}
          {(selectedInstance || placingAsset) && (
            <div className="pointer-events-none absolute bottom-3 left-3 right-3 z-20 flex justify-center">
              <div className="pointer-events-auto w-full max-w-xl">
                <PlacementActionBar
                  selectedInstance={selectedInstance}
                  selectedAsset={selectedAsset}
                  selectedCalibrationTier={
                    selectedAsset ? (KENNEY_CALIBRATION_TIERS[selectedAsset.id] ?? 'provisional') : undefined
                  }
                  attachedChildCount={selectedChildCount}
                  isGrandfatheredLocked={selectedIsGrandfatheredLocked}
                  unlockHintText={selectedUnlockHint}
                  lang={lang}
                  placingAsset={placingAsset}
                  showDebugInfo={showGuides}
                  onRotateCCW={() => handleRotate('ccw')}
                  onRotateCW={() => handleRotate('cw')}
                  onDuplicate={() => { if (selectedAsset) handleSelectInventoryItem(selectedAsset.id); }}
                  onAdjustWallHeight={handleWallHeight}
                  onToneChange={handleToneChange}
                  onRemove={handleRemove}
                  onDeselect={() => setSelectedInstanceId(null)}
                  onCancelPlacement={() => {
                    setPlacingAssetId(null);
                    setPreview(null);
                  }}
                />
              </div>
            </div>
          )}

          {/* Mobile bottom thumb-zone catalog launcher when nothing selected & catalog closed */}
          {!selectedInstance && !placingAsset && !mobileInventoryOpen && (
            <div className="pointer-events-none absolute bottom-3 left-3 right-3 z-10 flex justify-center lg:hidden">
              <button
                type="button"
                data-testid="mobile-catalog-open-btn"
                onClick={() => setMobileInventoryOpen(true)}
                className="pointer-events-auto casa-btn-sage flex min-h-[44px] items-center gap-2 rounded-2xl px-5 text-xs font-extrabold text-[#fffdf8] cursor-pointer"
              >
                <Package className="h-4 w-4" aria-hidden="true" />
                <span>
                  {unlockedAssetIds
                    ? lang === 'tr'
                      ? `Mobilya Ekle (${ownershipStats.unlockedCount}/${ownershipStats.totalCount})`
                      : `Add Furniture (${ownershipStats.unlockedCount}/${ownershipStats.totalCount})`
                    : `Add Furniture (${ownershipStats.totalCount})`}
                </span>
              </button>
            </div>
          )}
        </main>

        {/* Desktop docked inventory drawer */}
        <FurnitureInventoryDrawer
          layout={layout}
          activePlacementAssetId={effectivePlacingAssetId}
          showDebugInfo={showGuides}
          unlockedAssetIds={unlockedAssetIds}
          preferences={furniturePreferences}
          onToggleFavorite={(id) => setFurniturePreferences((prefs) => toggleFurnitureFavorite(prefs, id))}
          lang={lang}
          onSelectForPlacement={handleSelectInventoryItem}
          onStartDrag={handleStartInventoryDrag}
          className="hidden w-[348px] shrink-0 border-l lg:flex"
        />

        {/* Mobile split bottom-sheet inventory drawer (canvas shrinks proportionally above so room remains clearly visible) */}
        {mobileInventoryOpen && (
          <div className="z-30 flex h-[47dvh] max-h-[390px] shrink-0 flex-col overflow-hidden rounded-t-[22px] border-t-2 border-[#5c3d24] bg-[#faf4ea] shadow-[0_-10px_28px_rgba(67,39,18,0.18)] lg:hidden anim-drawer-up">
            <FurnitureInventoryDrawer
              layout={layout}
              activePlacementAssetId={effectivePlacingAssetId}
              showDebugInfo={showGuides}
              unlockedAssetIds={unlockedAssetIds}
              preferences={furniturePreferences}
              onToggleFavorite={(id) => setFurniturePreferences((prefs) => toggleFurnitureFavorite(prefs, id))}
              lang={lang}
              onSelectForPlacement={handleSelectInventoryItem}
              onStartDrag={handleStartInventoryDrag}
              onCloseMobile={() => setMobileInventoryOpen(false)}
              className="h-full border-0"
            />
          </div>
        )}
      </div>
      {goalsOpen && onClaimDesignGoal && <RoomDesignGoalsModal layout={layout} lang={lang} claimed={claimedDesignGoalIds}
        canClaim={canPersist && !hasUnsavedChanges && !isPlacingOrDragging} onClose={() => setGoalsOpen(false)} onClaim={onClaimDesignGoal} />}
      {arrangementOpen && <RoomArrangementModal layout={layout} lang={lang} onClose={() => setArrangementOpen(false)}
        onApply={(next) => {
          setLayout(next); setSelectedInstanceId(null); setPreview(null); setArrangementOpen(false);
          if (saveLayoutIfAllowed(next)) showNotice({ kind: 'success', message: lang === 'tr' ? 'Yerleşim güncellendi.' : 'Arrangement updated.' });
        }} />}
      {templatesOpen && <RoomTemplatesModal layout={layout} unlocked={unlockedAssetIds} lang={lang}
        onClose={() => setTemplatesOpen(false)} onApply={(next) => {
          setLayout(next);
          setSelectedInstanceId(null);
          setPlacingAssetId(null);
          setPreview(null);
          setTemplatesOpen(false);
          if (saveLayoutIfAllowed(next)) showNotice({ kind: 'success', message: lang === 'tr' ? 'Oda şablonu uygulandı.' : 'Room template applied.' });
        }} />}
      {photo && (
        <div role="dialog" aria-modal="true" aria-label={lang === 'tr' ? 'Oda fotoğrafı' : 'Room photo'}
          className="absolute inset-0 z-[80] flex flex-col items-center justify-center gap-3 bg-[#30251c]/95 p-4 text-[#fffdf8]">
          <img src={photo.url} alt={lang === 'tr' ? 'Odanın fotoğrafı' : 'Room photo'} className="min-h-0 max-h-[75%] max-w-full rounded-2xl object-contain" />
          <div className="flex flex-wrap justify-center gap-2">
            <a href={photo.url} download="tile-style-room.png" className="flex min-h-[40px] items-center gap-2 rounded-xl bg-[#3d7a55] px-4 text-sm font-bold">
              <Download className="h-4 w-4" />{lang === 'tr' ? 'Fotoğrafı indir' : 'Download photo'}
            </a>
            {typeof navigator.share === 'function' && (
              <button type="button" onClick={() => {
                const file = new File([photo.blob], 'tile-style-room.png', { type: 'image/png' });
                if (navigator.canShare?.({ files: [file] })) void navigator.share({ files: [file] }).catch(() => {});
              }} className="min-h-[40px] rounded-xl border border-[#c7b090] px-4 text-sm font-bold">
                {lang === 'tr' ? 'Paylaş' : 'Share'}
              </button>
            )}
            <button type="button" onClick={() => setPhoto(null)} className="min-h-[40px] rounded-xl border border-[#c7b090] px-4 text-sm font-bold">
              {lang === 'tr' ? 'Kapat' : 'Close'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
