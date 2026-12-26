import React, { useEffect, useMemo, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import {
  computeRoomShellGeometry,
  computeSpriteRenderRect,
  type CalibrationTable,
  type SpriteRenderRect,
} from '../game/freePlacementCalibration';
import {
  DEFAULT_WALL_HEIGHT_TILES,
  createResponsiveViewport,
  getInstanceBounds,
  projectWorldToScreen,
  sortPlacedInstancesForRender,
  type FreeIsoViewportConfig,
} from '../game/freePlacementEngine';
import type {
  ActivePlacementPreview,
  HitTestableRenderEntry,
} from '../game/freePlacementEditor';
import type {
  KenneyAssetDef,
  KenneyDirection,
  PlacedFurnitureInstance,
  RoomLayoutState,
} from '../game/freePlacementTypes';
import { getKenneyAssetById } from '../game/kenneyCatalog';
import { ROOM_FINISHES, validFinishIndex } from '../game/freeRoomFinishes';
import { cameraViewport, createViewedRoom, DEFAULT_ROOM_CAMERA, type RoomCamera } from '../game/roomCamera';
import { useRoomCameraGestures } from './useRoomCameraGestures';
import { furnitureToneFilter } from '../game/furnitureTones';
import {
  getCachedKenneyAssetUrl,
  loadKenneyAssetUrl,
  resolveAvailableKenneyDirection,
} from './kenneyAssetUrls';

export interface MissingAssetEvent {
  instanceId: string;
  assetId: string;
  requestedDirection: KenneyDirection;
  reason: 'unknown_asset' | 'missing_direction' | 'url_not_found' | 'image_load_error';
}

export interface RenderedItemReport {
  instanceId: string;
  assetId: string;
  layer: KenneyAssetDef['layer'];
  requestedDirection: KenneyDirection;
  resolvedDirection: KenneyDirection | null;
  usedFallbackDirection: boolean;
  urlLoaded: boolean;
  rect: SpriteRenderRect | null;
}

export interface FreeRoomCanvasProps {
  layout: RoomLayoutState;
  camera?: RoomCamera;
  onCameraChange?: Dispatch<SetStateAction<RoomCamera>>;
  /** Fixed pixel width override; defaults to responsive container width. */
  width?: number;
  /** Fixed pixel height override; defaults to responsive container height. */
  height?: number;
  wallHeightTiles?: number;
  paddingRatio?: number;
  /** Optional rendering-only anchor/offset/uniform-scale overrides. */
  calibration?: CalibrationTable;
  /** When true, draws tile grid, footprint polygons, and anchor crosshairs. */
  showDebugGuides?: boolean;
  /** Selected instance ID drawn with a high-contrast selection outline. */
  selectedInstanceId?: string | null;
  /** Optional live placement or move preview (never mutates layout). */
  preview?: ActivePlacementPreview | null;
  /** Locks touch scrolling and shows grabbing cursor while actively dragging. */
  isDragging?: boolean;
  isPlacing?: boolean;
  /** Optional callback fired when an asset fails to resolve or load. */
  onMissingAsset?: (event: MissingAssetEvent) => void;
  /** Optional callback reporting resolved render metrics after layout/asset updates. */
  onRenderReport?: (report: RenderedItemReport[]) => void;
  /** Emits the active isometric viewport config so parent editors share exact inverse projection. */
  onViewportChange?: (viewport: FreeIsoViewportConfig | null) => void;
  /** Optional simple click handler used by read-only previews. */
  onSelectInstance?: (instanceId: string) => void;
  /** Pointer hooks for full interactive drag-and-drop editors. */
  onCanvasPointerDown?: (
    ev: React.PointerEvent<HTMLDivElement>,
    info: {
      viewport: FreeIsoViewportConfig;
      containerRect: DOMRect;
      hitEntries: HitTestableRenderEntry[];
    }
  ) => void;
  onCanvasPointerMove?: (
    ev: React.PointerEvent<HTMLDivElement>,
    info: {
      viewport: FreeIsoViewportConfig;
      containerRect: DOMRect;
    }
  ) => void;
  onCanvasPointerUp?: (
    ev: React.PointerEvent<HTMLDivElement>,
    info: {
      viewport: FreeIsoViewportConfig;
      containerRect: DOMRect;
    }
  ) => void;
  onCanvasPointerCancel?: () => void;
  className?: string;
}

function pointsToSvgAttr(points: ReadonlyArray<{ x: number; y: number }>): string {
  return points.map((p) => `${p.x.toFixed(2)},${p.y.toFixed(2)}`).join(' ');
}

function instanceKey(instance: PlacedFurnitureInstance, resolvedDir: KenneyDirection): string {
  return `${instance.assetId}:${resolvedDir}`;
}

export const FreeRoomCanvas: React.FC<FreeRoomCanvasProps> = ({
  layout,
  camera,
  onCameraChange,
  width,
  height,
  wallHeightTiles = DEFAULT_WALL_HEIGHT_TILES,
  paddingRatio = 0.1,
  calibration,
  showDebugGuides = false,
  selectedInstanceId = null,
  preview = null,
  isDragging = false,
  isPlacing = false,
  onMissingAsset,
  onRenderReport,
  onViewportChange,
  onSelectInstance,
  onCanvasPointerDown,
  onCanvasPointerMove,
  onCanvasPointerUp,
  onCanvasPointerCancel,
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const pendingTouch = useRef<{ id: number; x: number; y: number } | null>(null);
  const gestures = useRoomCameraGestures(containerRef, camera, onCameraChange, () => {
    pendingTouch.current = null;
    onCanvasPointerCancel?.();
  }, isDragging || isPlacing);
  const rotation = camera?.rotation ?? 0;
  const viewedLayout = useMemo(() => createViewedRoom(layout, rotation), [layout, rotation]);
  const originalById = useMemo(() => new Map(layout.items.map((item) => [item.instanceId, item])), [layout.items]);
  const [measuredSize, setMeasuredSize] = useState<{ w: number; h: number }>({
    w: width ?? 960,
    h: height ?? 640,
  });
  const [loadedUrls, setLoadedUrls] = useState<Record<string, string>>({});
  const [failedKeys, setFailedKeys] = useState<Record<string, true>>({});

  // Track container dimensions responsively when explicit width/height are omitted.
  useEffect(() => {
    if (width !== undefined && height !== undefined) {
      return;
    }
    const el = containerRef.current;
    if (!el) return;

    const update = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setMeasuredSize({
          w: width ?? Math.floor(rect.width),
          h: height ?? Math.floor(rect.height),
        });
      }
    };

    update();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, [width, height]);

  const canvasW = Math.max(120, width ?? measuredSize.w);
  const canvasH = Math.max(120, height ?? measuredSize.h);

  const viewport = useMemo(() => {
    if (viewedLayout.gridCols <= 0 || viewedLayout.gridRows <= 0) return null;
    const base = createResponsiveViewport(viewedLayout, canvasW, canvasH, {
      paddingRatio,
      wallHeightTiles,
    });
    return cameraViewport(base, canvasW, canvasH, camera ?? DEFAULT_ROOM_CAMERA);
  }, [viewedLayout, canvasW, canvasH, paddingRatio, wallHeightTiles, camera]);

  useEffect(() => {
    onViewportChange?.(viewport);
  }, [viewport, onViewportChange]);

  const orderedInstances = useMemo(() => sortPlacedInstancesForRender(viewedLayout), [viewedLayout]);

  const itemsById = useMemo(() => {
    const map = new Map<string, PlacedFurnitureInstance>();
    for (const item of viewedLayout.items) {
      map.set(item.instanceId, item);
    }
    return map;
  }, [viewedLayout.items]);

  const previewInstances = useMemo<PlacedFurnitureInstance[]>(() => {
    if (!preview) return [];
    return createViewedRoom({ ...layout, items: [preview.candidate, ...preview.children] }, rotation).items;
  }, [preview, layout, rotation]);

  // Lazily resolve only the PNG directions actually used by the current layout + preview.
  useEffect(() => {
    let cancelled = false;
    const missingRef = onMissingAsset;

    const tasks: Array<Promise<void>> = [];
    const seen = new Set<string>();
    const toLoad = previewInstances.length > 0
      ? [...orderedInstances, ...previewInstances]
      : orderedInstances;

    for (const inst of toLoad) {
      const asset = getKenneyAssetById(inst.assetId);
      if (!asset) {
        if (orderedInstances.includes(inst)) {
          missingRef?.({
            instanceId: inst.instanceId,
            assetId: inst.assetId,
            requestedDirection: inst.direction,
            reason: 'unknown_asset',
          });
        }
        continue;
      }

      const resolvedDir = resolveAvailableKenneyDirection(inst.assetId, inst.direction);
      if (!resolvedDir) {
        if (orderedInstances.includes(inst)) {
          missingRef?.({
            instanceId: inst.instanceId,
            assetId: inst.assetId,
            requestedDirection: inst.direction,
            reason: 'missing_direction',
          });
        }
        continue;
      }

      const key = instanceKey(inst, resolvedDir);
      if (seen.has(key)) continue;
      seen.add(key);

      const cached = getCachedKenneyAssetUrl(inst.assetId, resolvedDir);
      if (cached) {
        continue;
      }

      tasks.push(
        loadKenneyAssetUrl(inst.assetId, resolvedDir).then((url) => {
          if (cancelled) return;
          if (!url) {
            setFailedKeys((prev) => (prev[key] ? prev : { ...prev, [key]: true }));
            missingRef?.({
              instanceId: inst.instanceId,
              assetId: inst.assetId,
              requestedDirection: inst.direction,
              reason: 'url_not_found',
            });
            return;
          }
          setLoadedUrls((prev) => (prev[key] === url ? prev : { ...prev, [key]: url }));
        })
      );
    }

    if (tasks.length > 0) {
      void Promise.all(tasks);
    }

    return () => {
      cancelled = true;
    };
  }, [orderedInstances, previewInstances, onMissingAsset]);

  const shell = useMemo(() => {
    if (!viewport) return null;
    return computeRoomShellGeometry(layout, viewport, wallHeightTiles);
  }, [layout, viewport, wallHeightTiles]);

  const renderEntries = useMemo(() => {
    if (!viewport) return [];
    return orderedInstances.map((inst) => {
      const asset = getKenneyAssetById(inst.assetId);
      if (!asset) {
        return {
          inst,
          asset: undefined,
          resolvedDir: null,
          usedFallback: false,
          url: null,
          rect: null,
          key: inst.instanceId,
        };
      }
      const resolvedDir = resolveAvailableKenneyDirection(inst.assetId, inst.direction) ?? null;
      const usedFallback = resolvedDir !== null && resolvedDir !== inst.direction;
      const key = resolvedDir ? instanceKey(inst, resolvedDir) : inst.instanceId;
      const url =
        resolvedDir && !failedKeys[key]
          ? (loadedUrls[key] ?? getCachedKenneyAssetUrl(inst.assetId, resolvedDir))
          : null;

      const parentInstance = inst.parentInstanceId ? itemsById.get(inst.parentInstanceId) : undefined;
      const parentAsset = parentInstance ? getKenneyAssetById(parentInstance.assetId) : undefined;
      const parentResolvedDirection =
        parentInstance && parentAsset
          ? resolveAvailableKenneyDirection(parentInstance.assetId, parentInstance.direction)
          : undefined;

      const rect = resolvedDir
        ? computeSpriteRenderRect(inst, asset, resolvedDir, viewport, {
            calibration,
            wallHeightTiles,
            parentInstance,
            parentAsset,
            parentResolvedDirection,
          })
        : null;

      return { inst, asset, resolvedDir, usedFallback, url, rect, key };
    });
  }, [orderedInstances, viewport, failedKeys, loadedUrls, itemsById, calibration, wallHeightTiles]);

  const hitEntries = useMemo<HitTestableRenderEntry[]>(() => {
    const out: HitTestableRenderEntry[] = [];
    for (const entry of renderEntries) {
      if (entry.asset && entry.rect) {
        out.push({ instance: originalById.get(entry.inst.instanceId) ?? entry.inst, asset: entry.asset, rect: entry.rect });
      }
    }
    return out;
  }, [renderEntries, originalById]);

  const movingIds = useMemo(() => {
    const set = new Set<string>();
    if (preview && preview.mode === 'move') {
      set.add(preview.candidate.instanceId);
      for (const c of preview.children) set.add(c.instanceId);
    }
    return set;
  }, [preview]);

  const previewRenderEntries = useMemo(() => {
    if (!viewport || !preview) return [];
    const previewParentMap = new Map<string, PlacedFurnitureInstance>();
    for (const item of previewInstances) previewParentMap.set(item.instanceId, item);

    return previewInstances.map((inst) => {
      const asset = getKenneyAssetById(inst.assetId);
      if (!asset) return null;
      const resolvedDir = resolveAvailableKenneyDirection(inst.assetId, inst.direction) ?? null;
      if (!resolvedDir) return null;
      const key = instanceKey(inst, resolvedDir);
      const url = !failedKeys[key]
        ? (loadedUrls[key] ?? getCachedKenneyAssetUrl(inst.assetId, resolvedDir))
        : null;

      const parentInstance = inst.parentInstanceId
        ? (previewParentMap.get(inst.parentInstanceId) ?? itemsById.get(inst.parentInstanceId))
        : undefined;
      const parentAsset = parentInstance ? getKenneyAssetById(parentInstance.assetId) : undefined;
      const parentResolvedDirection =
        parentInstance && parentAsset
          ? resolveAvailableKenneyDirection(parentInstance.assetId, parentInstance.direction)
          : undefined;

      const rect = computeSpriteRenderRect(inst, asset, resolvedDir, viewport, {
        calibration,
        wallHeightTiles,
        parentInstance,
        parentAsset,
        parentResolvedDirection,
      });
      if (!rect) return null;
      return { inst, asset, resolvedDir, url, rect };
    }).filter((x): x is NonNullable<typeof x> => x !== null);
  }, [viewport, preview, previewInstances, failedKeys, loadedUrls, itemsById, calibration, wallHeightTiles]);

  const selectedEntry = useMemo(
    () =>
      selectedInstanceId
        ? renderEntries.find((e) => e.inst.instanceId === selectedInstanceId && e.asset && e.rect)
        : undefined,
    [selectedInstanceId, renderEntries]
  );

  // Emit read-only report when layout, calibration, or asset resolution updates.
  useEffect(() => {
    if (!onRenderReport) return;
    const report: RenderedItemReport[] = renderEntries.map((e) => ({
      instanceId: e.inst.instanceId,
      assetId: e.inst.assetId,
      layer: e.asset?.layer ?? 'floor',
      requestedDirection: e.inst.direction,
      resolvedDirection: e.resolvedDir,
      usedFallbackDirection: e.usedFallback,
      urlLoaded: Boolean(e.url),
      rect: e.rect,
    }));
    onRenderReport(report);
  }, [renderEntries, onRenderReport]);

  if (!viewport || !shell) {
    return (
      <div
        ref={containerRef}
        className={`flex items-center justify-center rounded-xl border border-stone-300 bg-stone-100 text-sm text-stone-600 ${className}`}
        style={{ width: width ?? '100%', height: height ?? '100%' }}
      >
        Invalid room dimensions
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      data-testid="free-room-canvas"
      data-room-id={layout.roomId}
      data-selected-id={selectedInstanceId ?? ''}
      data-preview-valid={preview ? (preview.valid ? 'true' : 'false') : ''}
      {...gestures}
      className={`relative overflow-hidden select-none bg-[radial-gradient(ellipse_92%_82%_at_50%_46%,#faf4ea_0%,#efe6d8_66%,#e3d5c1_100%)] ${
        camera?.panMode ? 'cursor-grab touch-none' : isDragging ? 'cursor-grabbing touch-none' : onCanvasPointerDown ? 'cursor-pointer touch-none' : ''
      } ${className}`}
      style={{
        width: width ?? '100%',
        height: height ?? '100%',
      }}
      onPointerDown={
        onCanvasPointerDown
          ? (ev) => {
              const el = containerRef.current;
              if (!el) return;
              if (isPlacing && ev.pointerType === 'touch') {
                pendingTouch.current = { id: ev.pointerId, x: ev.clientX, y: ev.clientY };
                return;
              }
              onCanvasPointerDown(ev, {
                viewport,
                containerRect: el.getBoundingClientRect(),
                hitEntries,
              });
            }
          : undefined
      }
      onPointerMove={
        onCanvasPointerMove
          ? (ev) => {
              const el = containerRef.current;
              if (!el) return;
              onCanvasPointerMove(ev, {
                viewport,
                containerRect: el.getBoundingClientRect(),
              });
            }
          : undefined
      }
      onPointerUp={(ev) => {
        const el = containerRef.current;
        if (!el) return;
        const containerRect = el.getBoundingClientRect();
        const touch = pendingTouch.current;
        if (touch?.id === ev.pointerId) {
          pendingTouch.current = null;
          if (isPlacing && Math.hypot(ev.clientX - touch.x, ev.clientY - touch.y) <= 12) {
            onCanvasPointerDown?.(ev, { viewport, containerRect, hitEntries });
          }
        }
        onCanvasPointerUp?.(ev, { viewport, containerRect });
      }}
      onPointerCancel={() => { pendingTouch.current = null; onCanvasPointerCancel?.(); }}
    >
      {/* Isometric room shell: two back walls + floor diamond + subtle grid */}
      <svg
        width={canvasW}
        height={canvasH}
        viewBox={`0 0 ${canvasW} ${canvasH}`}
        className="pointer-events-none absolute inset-0 block drop-shadow-[0_10px_20px_rgba(67,39,18,0.12)]"
        aria-hidden="true"
      >
        {/* Back-left wall (x = 0) */}
        <polygon
          points={pointsToSvgAttr(shell.backLeftWallPolygon)}
          fill={ROOM_FINISHES.wall[validFinishIndex(layout.surfaces?.wall, 'wall')].left}
          stroke="#c9bead"
          strokeWidth={1.5}
          strokeLinejoin="round"
        />
        {/* Back-right wall (z = 0) */}
        <polygon
          points={pointsToSvgAttr(shell.backRightWallPolygon)}
          fill={ROOM_FINISHES.wall[validFinishIndex(layout.surfaces?.wall, 'wall')].right}
          stroke="#c9bead"
          strokeWidth={1.5}
          strokeLinejoin="round"
        />
        {/* Floor diamond */}
        <polygon
          points={pointsToSvgAttr(shell.floorPolygon)}
          fill={ROOM_FINISHES.floor[validFinishIndex(layout.surfaces?.floor, 'floor')].color}
          stroke="#b7a489"
          strokeWidth={1.5}
          strokeLinejoin="round"
        />

        {/* Subtle wall vertical divisions */}
        {shell.backLeftWallGridLines.map((ln, idx) => (
          <line
            key={`bl-${idx}`}
            x1={ln.x1}
            y1={ln.y1}
            x2={ln.x2}
            y2={ln.y2}
            stroke="#cfc3b0"
            strokeWidth={0.75}
            opacity={0.45}
          />
        ))}
        {shell.backRightWallGridLines.map((ln, idx) => (
          <line
            key={`br-${idx}`}
            x1={ln.x1}
            y1={ln.y1}
            x2={ln.x2}
            y2={ln.y2}
            stroke="#c5b8a4"
            strokeWidth={0.75}
            opacity={0.45}
          />
        ))}

        {/* Floor tile grid (always subtle; accentuated in debug mode) */}
        {shell.floorGridLines.map((ln, idx) => (
          <line
            key={`fg-${idx}`}
            x1={ln.x1}
            y1={ln.y1}
            x2={ln.x2}
            y2={ln.y2}
            stroke={showDebugGuides ? '#78716c' : '#c0ae95'}
            strokeWidth={showDebugGuides ? 1 : 0.75}
            opacity={showDebugGuides ? 0.5 : 0.55}
          />
        ))}

        {/* World origin marker in debug mode */}
        {showDebugGuides && (() => {
          const origin = projectWorldToScreen({ x: 0, z: 0, y: 0 }, viewport);
          return (
            <g>
              <circle cx={origin.x} cy={origin.y} r={4} fill="#dc2626" />
              <text
                x={origin.x + 6}
                y={origin.y - 6}
                fontSize={10}
                fill="#7f1d1d"
                fontFamily="monospace"
              >
                (0,0,0)
              </text>
            </g>
          );
        })()}
      </svg>

      {/* Furniture sprite layer strictly following sortPlacedInstancesForRender() DOM order */}
      <div className="pointer-events-none absolute inset-0" data-testid="free-room-sprites">
        {renderEntries.map((entry) => {
          if (!entry.asset || !entry.rect || !entry.url) return null;
          const { inst, asset, rect, url, resolvedDir, key } = entry;
          const isBeingMoved = movingIds.has(inst.instanceId);
          return (
            <img
              key={inst.instanceId}
              src={url}
              alt={`${asset.name.en} (${inst.direction})`}
              draggable={false}
              data-instance-id={inst.instanceId}
              data-asset-id={inst.assetId}
              data-layer={asset.layer}
              data-direction={inst.direction}
              data-resolved-direction={resolvedDir ?? ''}
              className={`absolute block max-w-none transition-opacity duration-100 ${
                onSelectInstance && !onCanvasPointerDown ? 'pointer-events-auto cursor-pointer' : ''
              }`}
              style={{
                left: rect.left,
                top: rect.top,
                width: rect.width,
                height: rect.height,
                imageRendering: 'auto',
                opacity: isBeingMoved ? 0.28 : 1,
                filter: furnitureToneFilter(inst.tone),
              }}
              onClick={
                onSelectInstance && !onCanvasPointerDown
                  ? () => onSelectInstance(inst.instanceId)
                  : undefined
              }
              onError={() => {
                setFailedKeys((prev) => (prev[key] ? prev : { ...prev, [key]: true }));
                onMissingAsset?.({
                  instanceId: inst.instanceId,
                  assetId: inst.assetId,
                  requestedDirection: inst.direction,
                  reason: 'image_load_error',
                });
              }}
            />
          );
        })}
      </div>

      {/* Interactive selection highlight (footprint diamond for floor/rug/tabletop/ceiling, sprite box for wall) */}
      {selectedEntry && selectedEntry.asset && selectedEntry.rect && !preview && (
        <svg
          width={canvasW}
          height={canvasH}
          viewBox={`0 0 ${canvasW} ${canvasH}`}
          className="pointer-events-none absolute inset-0 block"
          aria-hidden="true"
        >
          {selectedEntry.asset.layer === 'wall' ? (
            <rect
              x={selectedEntry.rect.left - 3}
              y={selectedEntry.rect.top - 3}
              width={selectedEntry.rect.width + 6}
              height={selectedEntry.rect.height + 6}
              rx={4}
              fill="#3d7a55"
              fillOpacity={0.12}
              stroke="#285238"
              strokeWidth={2.2}
            />
          ) : (
            (() => {
              const b = getInstanceBounds(selectedEntry.inst, selectedEntry.asset);
              const elev = selectedEntry.rect.worldAnchor.y;
              const poly = [
                projectWorldToScreen({ x: b.minX, z: b.minZ, y: elev }, viewport),
                projectWorldToScreen({ x: b.maxX, z: b.minZ, y: elev }, viewport),
                projectWorldToScreen({ x: b.maxX, z: b.maxZ, y: elev }, viewport),
                projectWorldToScreen({ x: b.minX, z: b.maxZ, y: elev }, viewport),
              ];
              return (
                <g>
                  <polygon
                    points={pointsToSvgAttr(poly)}
                    fill="#3d7a55"
                    fillOpacity={0.16}
                    stroke="#fffdf8"
                    strokeWidth={4}
                    strokeLinejoin="round"
                  />
                  <polygon
                    points={pointsToSvgAttr(poly)}
                    fill="none"
                    stroke="#285238"
                    strokeWidth={2.2}
                    strokeLinejoin="round"
                  />
                </g>
              );
            })()
          )}
        </svg>
      )}

      {/* Live drag / placement preview overlay (valid = sage, invalid = terracotta) */}
      {preview && previewRenderEntries.length > 0 && (
        <div className="pointer-events-none absolute inset-0" data-testid="free-room-preview">
          <svg
            width={canvasW}
            height={canvasH}
            viewBox={`0 0 ${canvasW} ${canvasH}`}
            className="absolute inset-0 block"
            aria-hidden="true"
          >
            {previewRenderEntries.map((pe) => {
              const stroke = preview.valid ? '#245235' : '#b83b2a';
              const fill = preview.valid ? '#4a9868' : '#d65b48';
              if (pe.asset.layer === 'wall') {
                return (
                  <rect
                    key={`pgeo-${pe.inst.instanceId}`}
                    x={pe.rect.left - 3}
                    y={pe.rect.top - 3}
                    width={pe.rect.width + 6}
                    height={pe.rect.height + 6}
                    rx={4}
                    fill={fill}
                    fillOpacity={0.22}
                    stroke={stroke}
                    strokeWidth={2.2}
                    strokeDasharray={preview.valid ? undefined : '5 3'}
                  />
                );
              }
              const b = getInstanceBounds(pe.inst, pe.asset);
              const elev = pe.rect.worldAnchor.y;
              const poly = [
                projectWorldToScreen({ x: b.minX, z: b.minZ, y: elev }, viewport),
                projectWorldToScreen({ x: b.maxX, z: b.minZ, y: elev }, viewport),
                projectWorldToScreen({ x: b.maxX, z: b.maxZ, y: elev }, viewport),
                projectWorldToScreen({ x: b.minX, z: b.maxZ, y: elev }, viewport),
              ];
              return (
                <g key={`pgeo-${pe.inst.instanceId}`}>
                  <polygon
                    points={pointsToSvgAttr(poly)}
                    fill={fill}
                    fillOpacity={0.28}
                    stroke="#fffdf8"
                    strokeWidth={3.5}
                    strokeLinejoin="round"
                  />
                  <polygon
                    points={pointsToSvgAttr(poly)}
                    fill="none"
                    stroke={stroke}
                    strokeWidth={2.2}
                    strokeLinejoin="round"
                    strokeDasharray={preview.valid ? undefined : '6 3'}
                  />
                </g>
              );
            })}
          </svg>
          {previewRenderEntries.map((pe) =>
            pe.url ? (
              <img
                key={`pspr-${pe.inst.instanceId}`}
                src={pe.url}
                alt=""
                draggable={false}
                className="absolute block max-w-none"
                style={{
                  left: pe.rect.left,
                  top: pe.rect.top,
                  width: pe.rect.width,
                  height: pe.rect.height,
                  opacity: preview.valid ? 0.86 : 0.62,
                  filter: preview.valid
                    ? 'drop-shadow(0 6px 10px rgba(36, 82, 53, 0.25))'
                    : 'sepia(0.45) saturate(1.4) hue-rotate(-26deg)',
                }}
              />
            ) : null
          )}
        </div>
      )}

      {/* Optional calibration overlay: logical footprints, wall rects, and anchor crosshairs */}
      {showDebugGuides && (
        <svg
          width={canvasW}
          height={canvasH}
          viewBox={`0 0 ${canvasW} ${canvasH}`}
          className="pointer-events-none absolute inset-0 block"
          aria-hidden="true"
        >
          {renderEntries.map((entry) => {
            if (!entry.asset || !entry.rect) return null;
            const { inst, asset, rect } = entry;

            let poly: ReadonlyArray<{ x: number; y: number }> | null;
            let stroke = '#0284c7';

            if (asset.layer === 'rug') {
              stroke = '#a16207';
            } else if (asset.layer === 'wall') {
              stroke = '#7c3aed';
            } else if (asset.layer === 'tabletop') {
              stroke = '#059669';
            } else if (asset.layer === 'ceiling') {
              stroke = '#db2777';
            }

            if (asset.layer === 'wall') {
              // Wall sprites use accurate screen-space sprite bounds directly (avoiding oversized
              // logical wall-slot rectangles) without distorting the rendered sprite itself.
              poly = null;
            } else {
              const b = getInstanceBounds(inst, asset);
              const elev = rect.worldAnchor.y;
              poly = [
                projectWorldToScreen({ x: b.minX, z: b.minZ, y: elev }, viewport),
                projectWorldToScreen({ x: b.maxX, z: b.minZ, y: elev }, viewport),
                projectWorldToScreen({ x: b.maxX, z: b.maxZ, y: elev }, viewport),
                projectWorldToScreen({ x: b.minX, z: b.maxZ, y: elev }, viewport),
              ];
            }

            return (
              <g key={`dbg-${inst.instanceId}`}>
                {poly && (
                  <polygon
                    points={pointsToSvgAttr(poly)}
                    fill={stroke}
                    fillOpacity={0.08}
                    stroke={stroke}
                    strokeWidth={1.2}
                    strokeDasharray={asset.layer === 'tabletop' ? '3 2' : undefined}
                  />
                )}
                {/* Sprite bounding box outline (primary crisp box for wall items) */}
                <rect
                  x={rect.left}
                  y={rect.top}
                  width={rect.width}
                  height={rect.height}
                  fill={asset.layer === 'wall' ? stroke : 'none'}
                  fillOpacity={asset.layer === 'wall' ? 0.06 : 0}
                  stroke={stroke}
                  strokeWidth={asset.layer === 'wall' ? 1.2 : 0.7}
                  strokeOpacity={asset.layer === 'wall' ? 0.85 : 0.4}
                  strokeDasharray={asset.layer === 'wall' ? undefined : '2 2'}
                />
                {/* World contact anchor crosshair */}
                <line
                  x1={rect.anchorScreenX - 5}
                  y1={rect.anchorScreenY}
                  x2={rect.anchorScreenX + 5}
                  y2={rect.anchorScreenY}
                  stroke="#dc2626"
                  strokeWidth={1.3}
                />
                <line
                  x1={rect.anchorScreenX}
                  y1={rect.anchorScreenY - 5}
                  x2={rect.anchorScreenX}
                  y2={rect.anchorScreenY + 5}
                  stroke="#dc2626"
                  strokeWidth={1.3}
                />
              </g>
            );
          })}
        </svg>
      )}
    </div>
  );
};
