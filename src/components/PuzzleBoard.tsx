import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, ChevronLeft, ChevronRight, Hammer, Lightbulb, Package, Paintbrush, Sparkles } from 'lucide-react';
import { gameAudio } from '../game/audio';
import { BossSignatureDef, applyBossPulse } from '../game/bossMechanics';
import { GEM_META, getFurnitureById } from '../game/catalog';
import { formatStr, getT } from '../game/i18n';
import {
  applyFrostDamage,
  applyGravityAndRefill,
  applyIvyDamage,
  applyPaintbrushAt,
  buildBlockedSet,
  buildHoleSet,
  calculateMatchScore,
  calculateStreakMultiplier,
  canSwapCells,
  cellKey,
  cloneGrid,
  collectDeliveryItems,
  countCollectiblesOnBoard,
  countIvyCells,
  expandSpecialClears,
  findImpactedCrateIds,
  findImpactedStoneIds,
  findMatches,
  findValidMove,
  getDeliveryExitCells,
  getElementForColor,
  getElementalBoosterTitle,
  getSpecialSwapBlast,
  getTimeBonusSeconds,
  isAdjacent,
  parseCellKey,
  resolveElementalFusion,
  shiftConveyorRows,
  shuffleGrid,
  spawnDeliveryCollectible,
  spreadIvy,
} from '../game/matchEngine';
import {
  ActiveSessionMode,
  CellCoord,
  ConveyorDef,
  CrateState,
  ElementType,
  ElementalFusionResult,
  GemColor,
  IntroMechanic,
  Language,
  LevelDef,
  SpecialType,
  StoneState,
  Tile,
} from '../game/types';
import { BlueprintCrateFrame, GemTile, GemTileDefs, StoneBlocker } from './GemTile';
import {
  MOTION_CAPS,
  MOTION_DURATIONS,
  MOTION_EASE,
  MOTION_PALETTE,
  computeClearDelayMs,
  computeDropOffsetPct,
  computeFallDropDuration,
  computeTileStaggerMs,
  getParticleBudget,
} from '../game/motion';

export interface TutorialBoardEvent {
  cratesOpened?: number;
  cratesDamaged?: number;
  stonesCleared?: number;
  stonesDamaged?: number;
  chainsBroken?: number;
  frostDamaged?: number;
  frostCleared?: number;
  ivyDamaged?: number;
  ivyCleared?: number;
  linesCreated?: number;
  bombsCreated?: number;
  rainbowsCreated?: number;
  beamsFired?: number;
  bombsFired?: number;
  specialComboTriggered?: boolean;
  rainbowTriggered?: boolean;
  deliveriesMoved?: number;
  deliveriesCompleted?: number;
  conveyorShifted?: boolean;
  turnSettled?: boolean;
}

export interface WaveStatsDelta {
  matchesMade?: number;
  bombsTriggered?: number;
  rainbowsTriggered?: number;
  specialCombos?: number;
  frostCleared?: number;
  ivyCleared?: number;
  deliveriesCompleted?: number;
  stonesCleared?: number;
  chainsBroken?: number;
  cratesOpened?: number;
  specialsCreated?: number;
  tilesCleared?: number;
  comboDepth?: number;
  colorCounts?: Partial<Record<GemColor, number>>;
}

interface Particle {
  id: number;
  x: number;
  y: number;
  tx: number;
  ty: number;
  color: string;
  size: number;
  sparkle: boolean;
}

interface FloatingText {
  id: number;
  x: number;
  y: number;
  text: string;
  color: string;
  big?: boolean;
}

interface BeamEffect {
  id: number;
  type: 'row' | 'col';
  index: number;
  color: GemColor;
}

interface BombBlastEffect {
  id: number;
  row: number;
  col: number;
  color: GemColor;
}

interface PuzzleBoardProps {
  lang: Language;
  level: LevelDef;
  gameMode: ActiveSessionMode;
  grid: (Tile | null)[][];
  crates: CrateState[];
  stones: StoneState[];
  frostGrid: number[][];
  ivyGrid?: number[][];
  disabled: boolean;
  hammerActive: boolean;
  paintbrushActive: boolean;
  movesLeft: number;
  streak: number;
  shuffleTrigger: number;
  chargedElements?: ElementType[];
  onChargedElementsChange?: (elements: ElementType[]) => void;
  onFusionChestBurst?: () => void;
  onGridChange: (nextGrid: (Tile | null)[][]) => void;
  onCratesChange: (nextCrates: CrateState[]) => void;
  onStonesChange: (nextStones: StoneState[]) => void;
  onFrostChange: (nextFrost: number[][]) => void;
  onIvyChange?: (nextIvy: number[][]) => void;
  onIvySpread?: () => void;
  onWaveStats?: (delta: WaveStatsDelta) => void;
  onMoveUsed: () => void;
  onHammerUsed: () => void;
  onPaintbrushUsed: () => void;
  onTimeBonus?: (seconds: number) => void;
  onScoreAdd: (points: number) => void;
  onStreakChange: (hadMatch: boolean) => void;
  onFurnitureDiscovered: (furnitureId: string, isReplayToken: boolean, originRect: DOMRect) => void;
  onTurnSettled: (finalCrates: CrateState[], finalMoves: number, finalScoreDelta: number) => void;
  onBusyChange?: (busy: boolean) => void;
  bossSignature?: BossSignatureDef | null;
  onTurnCountChange?: (turnsTaken: number) => void;
  onBossPulse?: (kind: 'frost' | 'chain' | 'double_chain' | 'ivy', coord: CellCoord) => void;
  tutorialFocus?: {
    mechanicId: IntroMechanic;
    targetCells: CellCoord[];
    suggestedMove?: [CellCoord, CellCoord];
    dimOthers?: boolean;
  } | null;
  onTutorialEvent?: (event: TutorialBoardEvent) => void;
}

let fxIdCounter = 1;

export function PuzzleBoard({
  lang,
  level,
  gameMode,
  grid,
  crates,
  stones,
  frostGrid,
  ivyGrid,
  disabled,
  hammerActive,
  paintbrushActive,
  movesLeft,
  streak,
  shuffleTrigger,
  chargedElements = [],
  onChargedElementsChange,
  onFusionChestBurst,
  onGridChange,
  onCratesChange,
  onStonesChange,
  onFrostChange,
  onIvyChange,
  onIvySpread,
  onWaveStats,
  onMoveUsed,
  onHammerUsed,
  onPaintbrushUsed,
  onTimeBonus,
  onScoreAdd,
  onStreakChange,
  onFurnitureDiscovered,
  onTurnSettled,
  onBusyChange,
  bossSignature = null,
  onTurnCountChange,
  onBossPulse,
  tutorialFocus = null,
  onTutorialEvent,
}: PuzzleBoardProps) {
  const t = getT(lang);
  const boardRef = useRef<HTMLDivElement | null>(null);
  const [selected, setSelected] = useState<CellCoord | null>(null);
  const [poppingKeys, setPoppingKeys] = useState<Set<string>>(new Set());
  const [invalidKeys, setInvalidKeys] = useState<Set<string>>(new Set());
  const [swapOffset, setSwapOffset] = useState<Record<string, { x: number; y: number }>>({});
  const [shakeBoard, setShakeBoard] = useState(false);
  const [particles, setParticles] = useState<Particle[]>([]);
  const [floatingTexts, setFloatingTexts] = useState<FloatingText[]>([]);
  const [beams, setBeams] = useState<BeamEffect[]>([]);
  const [bombBlasts, setBombBlasts] = useState<BombBlastEffect[]>([]);
  const [hintKeys, setHintKeys] = useState<Set<string>>(new Set());
  const [shufflingNotice, setShufflingNotice] = useState(false);
  const [fusionOverlay, setFusionOverlay] = useState<{
    id: number;
    fusion: ElementalFusionResult;
  } | null>(null);
  const [cascadeNotice, setCascadeNotice] = useState<{ id: number; depth: number } | null>(null);

  const busyRef = useRef(false);
  const runEpochRef = useRef(0);
  const trackedTimersRef = useRef<Set<number>>(new Set());
  const dragStartRef = useRef<{ coord: CellCoord; x: number; y: number; fired: boolean } | null>(
    null
  );
  const idleTimerRef = useRef<number | null>(null);
  const mountedRef = useRef(true);
  const deliveredInBoardRef = useRef(0);
  const turnsUsedRef = useRef(0);
  const bossPulseCountRef = useRef(0);

  const gridRef = useRef(grid);
  const cratesRef = useRef(crates);
  const stonesRef = useRef(stones);
  const frostRef = useRef(frostGrid);
  const ivyRef = useRef<number[][]>(ivyGrid ?? []);
  const movesRef = useRef(movesLeft);
  const streakRef = useRef(streak);
  const chargedRef = useRef<ElementType[]>(chargedElements);
  useEffect(() => {
    chargedRef.current = chargedElements;
  }, [chargedElements]);

  const holeSet = useMemo(() => buildHoleSet(level), [level]);
  const conveyorByRow = useMemo(() => {
    const map = new Map<number, ConveyorDef>();
    for (const c of level.conveyors ?? []) {
      map.set(c.row, c);
    }
    return map;
  }, [level.conveyors]);
  const deliveryExitSet = useMemo(
    () => new Set(getDeliveryExitCells(level, stones).map((c) => cellKey(c.row, c.col))),
    [level, stones]
  );
  const deliverTarget = useMemo(
    () => level.objectives?.find((o) => o.kind === 'deliver')?.target ?? 0,
    [level.objectives]
  );
  const usesMoveLimit = gameMode !== 'time_attack' && gameMode !== 'endless';

  useEffect(() => {
    gridRef.current = grid;
  }, [grid]);
  useEffect(() => {
    cratesRef.current = crates;
  }, [crates]);
  useEffect(() => {
    stonesRef.current = stones;
  }, [stones]);
  useEffect(() => {
    frostRef.current = frostGrid;
  }, [frostGrid]);
  useEffect(() => {
    ivyRef.current = ivyGrid ?? [];
  }, [ivyGrid]);
  useEffect(() => {
    movesRef.current = movesLeft;
  }, [movesLeft]);
  useEffect(() => {
    streakRef.current = streak;
  }, [streak]);

  const scheduleTimeout = useCallback((fn: () => void, ms: number): number => {
    const id = window.setTimeout(() => {
      trackedTimersRef.current.delete(id);
      if (mountedRef.current) fn();
    }, ms);
    trackedTimersRef.current.add(id);
    return id;
  }, []);

  const sleep = useCallback(
    (ms: number) =>
      new Promise<void>((resolve) => {
        scheduleTimeout(resolve, ms);
      }),
    [scheduleTimeout]
  );

  const clearAllTimers = useCallback(() => {
    if (idleTimerRef.current !== null) {
      window.clearTimeout(idleTimerRef.current);
      idleTimerRef.current = null;
    }
    for (const id of trackedTimersRef.current) {
      window.clearTimeout(id);
    }
    trackedTimersRef.current.clear();
  }, []);

  const setBusy = useCallback(
    (next: boolean) => {
      busyRef.current = next;
      onBusyChange?.(next);
    },
    [onBusyChange]
  );

  useEffect(() => {
    const epochRef = runEpochRef;
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      epochRef.current++;
      busyRef.current = false;
      clearAllTimers();
    };
  }, [clearAllTimers]);

  // Trigger manual shuffle booster animation when parent increments shuffleTrigger
  const prevShuffleRef = useRef(shuffleTrigger);
  useEffect(() => {
    if (shuffleTrigger > prevShuffleRef.current) {
      prevShuffleRef.current = shuffleTrigger;
      if (busyRef.current || disabled) return;
      const myEpoch = ++runEpochRef.current;
      setBusy(true);
      void (async () => {
        try {
          setShufflingNotice(true);
          gameAudio.playBooster();
          await sleep(MOTION_DURATIONS.shuffleMs - 20);
          if (!mountedRef.current || myEpoch !== runEpochRef.current) return;
          const blocked = buildBlockedSet(holeSet, stonesRef.current);
          const next = shuffleGrid(gridRef.current, level.numColors, Math.random, blocked);
          onGridChange(next);
          gridRef.current = next;
          setShufflingNotice(false);
        } finally {
          if (myEpoch === runEpochRef.current) {
            setShufflingNotice(false);
            setBusy(false);
          }
        }
      })();
    }
  }, [shuffleTrigger, disabled, holeSet, level.numColors, onGridChange, setBusy, sleep]);

  const scheduleHintTimer = useCallback(() => {
    if (idleTimerRef.current !== null) window.clearTimeout(idleTimerRef.current);
    if (disabled || busyRef.current || hammerActive || paintbrushActive) return;
    idleTimerRef.current = window.setTimeout(() => {
      if (!mountedRef.current || disabled || busyRef.current) return;
      const blocked = buildBlockedSet(holeSet, stonesRef.current);
      const move = findValidMove(gridRef.current, blocked);
      if (move) {
        setHintKeys(
          new Set([cellKey(move[0].row, move[0].col), cellKey(move[1].row, move[1].col)])
        );
      }
    }, MOTION_DURATIONS.hintDelayMs);
  }, [disabled, hammerActive, paintbrushActive, holeSet]);

  const resetHintTimer = useCallback(() => {
    setHintKeys(new Set());
    scheduleHintTimer();
  }, [scheduleHintTimer]);

  useEffect(() => {
    scheduleHintTimer();
    return () => {
      if (idleTimerRef.current !== null) window.clearTimeout(idleTimerRef.current);
    };
  }, [grid, disabled, hammerActive, paintbrushActive, scheduleHintTimer]);

  const spawnParticlesForCells = useCallback(
    (keys: Set<string>, colorOverride?: string) => {
      const boardEl = boardRef.current;
      if (!boardEl) return;
      const budget = getParticleBudget(window.matchMedia?.('(pointer: coarse)').matches ?? false,
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false);
      if (!budget.maxParticles) return;
      const rect = boardEl.getBoundingClientRect();
      const cellW = rect.width / level.cols;
      const cellH = rect.height / level.rows;
      const created: Particle[] = [];

      let count = 0;
      for (const k of keys) {
        if (count >= budget.maxCells) break;
        const { row, col } = parseCellKey(k);
        const tile = gridRef.current[row]?.[col];
        const baseColor = colorOverride ?? (tile ? GEM_META[tile.color].color : MOTION_PALETTE.sparkGold);
        const cx = (col + 0.5) * cellW;
        const cy = (row + 0.5) * cellH;
        const perTile =
          keys.size > 8 ? budget.largePerTile : budget.perTile;
        for (let i = 0; i < perTile; i++) {
          const angle = (Math.PI * 2 * i) / perTile + Math.random() * 0.6;
          const dist = 18 + Math.random() * 30;
          const isSpark = i % 2 === 0;
          created.push({
            id: fxIdCounter++,
            x: cx,
            y: cy,
            tx: Math.cos(angle) * dist,
            ty: Math.sin(angle) * dist,
            color: isSpark ? MOTION_PALETTE.sparkGold : baseColor,
            size: isSpark ? 10 + Math.random() * 4.5 : 5 + Math.random() * 3.5,
            sparkle: isSpark,
          });
        }
        count++;
      }

      setParticles((prev) =>
        [...prev, ...created].slice(-budget.maxParticles)
      );
      const ids = new Set(created.map((p) => p.id));
      scheduleTimeout(() => {
        setParticles((prev) => prev.filter((p) => !ids.has(p.id)));
      }, MOTION_DURATIONS.particleMs);
    },
    [level.cols, level.rows, scheduleTimeout]
  );

  const spawnFloatingText = useCallback(
    (coord: CellCoord, text: string, color = '#4A3624', big = false) => {
      const boardEl = boardRef.current;
      if (!boardEl) return;
      const rect = boardEl.getBoundingClientRect();
      const x = ((coord.col + 0.5) / level.cols) * rect.width;
      const y = ((coord.row + 0.35) / level.rows) * rect.height;
      const id = fxIdCounter++;
      setFloatingTexts((prev) =>
        [...prev, { id, x, y, text, color, big }].slice(-MOTION_CAPS.maxFloatingTexts)
      );
      scheduleTimeout(() => {
        setFloatingTexts((prev) => prev.filter((f) => f.id !== id));
      }, MOTION_DURATIONS.floatScoreMs);
    },
    [level.cols, level.rows, scheduleTimeout]
  );

  const triggerShake = useCallback(() => {
    setShakeBoard(true);
    scheduleTimeout(() => {
      setShakeBoard(false);
    }, MOTION_DURATIONS.boardShakeMs);
  }, [scheduleTimeout]);

  const flashBeams = useCallback(
    (newBeams: Array<{ type: 'row' | 'col'; index: number; color: GemColor }>) => {
      if (newBeams.length === 0) return;
      const mapped = newBeams.map((b) => ({ ...b, id: fxIdCounter++ }));
      const ids = new Set(mapped.map((b) => b.id));
      setBeams((prev) => [...prev, ...mapped]);
      scheduleTimeout(() => {
        setBeams((prev) => prev.filter((b) => !ids.has(b.id)));
      }, MOTION_DURATIONS.beamMs);
    },
    [scheduleTimeout]
  );

  const flashBombs = useCallback(
    (newBombs: Array<{ row: number; col: number; color: GemColor }>) => {
      if (newBombs.length === 0) return;
      const mapped = newBombs.map((b) => ({ ...b, id: fxIdCounter++ }));
      const ids = new Set(mapped.map((b) => b.id));
      setBombBlasts((prev) => [...prev, ...mapped]);
      scheduleTimeout(() => {
        setBombBlasts((prev) => prev.filter((b) => !ids.has(b.id)));
      }, 440);
    },
    [scheduleTimeout]
  );

  const collectColorCounts = useCallback(
    (workingGrid: (Tile | null)[][], clearedKeys: Set<string>): Partial<Record<GemColor, number>> => {
      const counts: Partial<Record<GemColor, number>> = {};
      for (const k of clearedKeys) {
        const { row, col } = parseCellKey(k);
        const tile = workingGrid[row]?.[col];
        if (tile && !tile.isCollectible && (tile.chainHp ?? 0) === 0) {
          counts[tile.color] = (counts[tile.color] ?? 0) + 1;
        }
      }
      return counts;
    },
    []
  );

  const applyHazardDamage = useCallback(
    (
      workingCrates: CrateState[],
      workingStones: StoneState[],
      workingFrost: number[][],
      workingIvy: number[][],
      workingGrid: (Tile | null)[][],
      clearedKeys: Set<string>,
      directHammer = false,
      bonusDamageKeys?: Set<string>
    ): {
      nextCrates: CrateState[];
      nextStones: StoneState[];
      nextFrost: number[][];
      nextIvy: number[][];
      openedCount: number;
      cratesDamagedCount: number;
      stonesClearedCount: number;
      stonesDamagedCount: number;
      chainsBrokenCount: number;
      frostClearedCount: number;
      frostDamagedCount: number;
      ivyClearedCount: number;
      ivyDamagedCount: number;
    } => {
      let chainsBrokenCount = 0;
      for (const k of Array.from(clearedKeys)) {
        const { row, col } = parseCellKey(k);
        const tile = workingGrid[row]?.[col];
        if (tile && (tile.chainHp ?? 0) > 0) {
          const nextChainHp = Math.max(0, (tile.chainHp ?? 0) - 1);
          tile.chainHp = nextChainHp;
          gameAudio.playChainBreak();
          spawnParticlesForCells(new Set([k]), '#E8DFD2');
          chainsBrokenCount++;
          if (nextChainHp === 0) {
            spawnFloatingText({ row, col }, t.unlockedToast, '#7A5838');
          } else {
            spawnFloatingText({ row, col }, t.crackToast, '#7A5838');
          }
          if (!directHammer || nextChainHp > 0) {
            clearedKeys.delete(k);
          }
        }
      }

      const frostRes = applyFrostDamage(workingFrost, clearedKeys, bonusDamageKeys);
      const frostDamagedCount = frostRes.crackedCoords.length + frostRes.clearedCoords.length;
      if (frostDamagedCount > 0) {
        gameAudio.playFrostCrack();
        const frostKeys = new Set(
          [...frostRes.crackedCoords, ...frostRes.clearedCoords].map((c) => cellKey(c.row, c.col))
        );
        spawnParticlesForCells(frostKeys, '#8ED3EE');
      }

      const ivyRes = applyIvyDamage(workingIvy, clearedKeys, bonusDamageKeys);
      const ivyDamagedCount = ivyRes.damagedCoords.length + ivyRes.clearedCoords.length;
      if (ivyDamagedCount > 0) {
        gameAudio.playIvyClear();
        const ivyKeys = new Set(
          [...ivyRes.damagedCoords, ...ivyRes.clearedCoords].map((c) => cellKey(c.row, c.col))
        );
        spawnParticlesForCells(ivyKeys, ivyRes.damagedCoords.length > 0 ? '#D86B82' : '#5D9E4B');
        if (ivyRes.damagedCoords.length > 0) {
          spawnFloatingText(ivyRes.damagedCoords[0], t.thickIvyToast, '#94354B');
        }
      }

      const impactedCrateIds = findImpactedCrateIds(workingCrates, clearedKeys);
      let openedCount = 0;
      let cratesDamagedCount = 0;
      const boardEl = boardRef.current;
      const rect = boardEl?.getBoundingClientRect();

      const nextCrates = workingCrates.map((crate) => {
        if (!impactedCrateIds.includes(crate.id) || crate.opened) return crate;
        cratesDamagedCount++;
        const nextHp = crate.hp - 1;
        if (nextHp <= 0) {
          openedCount++;
          gameAudio.playCrateOpen();
          spawnParticlesForCells(new Set([cellKey(crate.row, crate.col)]), '#E8B84E');
          if (gameMode === 'endless') {
            spawnFloatingText(
              { row: crate.row, col: crate.col },
              `${t.endlessCrateBonusToast} +350`,
              '#8F5718',
              true
            );
            return { ...crate, hp: 0, opened: true };
          }
          if (rect) {
            const cw = rect.width / level.cols;
            const ch = rect.height / level.rows;
            const origin = new DOMRect(
              rect.left + crate.col * cw,
              rect.top + crate.row * ch,
              cw,
              ch
            );
            onFurnitureDiscovered(crate.furnitureId, Boolean(crate.isReplayToken), origin);
          }
          const furn = getFurnitureById(crate.furnitureId);
          spawnFloatingText(
            { row: crate.row, col: crate.col },
            crate.isReplayToken
              ? t.tokenToast
              : furn
                ? `${t.foundToast} ${furn.name[lang]}`
                : t.foundToast,
            '#8F5718',
            true
          );
          return { ...crate, hp: 0, opened: true };
        }
        gameAudio.playCrateCrack();
        spawnParticlesForCells(new Set([cellKey(crate.row, crate.col)]), '#E5B968');
        spawnFloatingText({ row: crate.row, col: crate.col }, t.crackToast, '#9E6019');
        return { ...crate, hp: nextHp };
      });

      const impactedStoneIds = findImpactedStoneIds(workingStones, clearedKeys);
      let stonesClearedCount = 0;
      let stonesDamagedCount = 0;
      const nextStones = workingStones.map((stone) => {
        if (!impactedStoneIds.includes(stone.id) || stone.cleared) return stone;
        stonesDamagedCount++;
        const nextHp = stone.hp - 1;
        gameAudio.playStoneCrack();
        spawnParticlesForCells(new Set([cellKey(stone.row, stone.col)]), '#B5A796');
        if (nextHp <= 0) {
          stonesClearedCount++;
          spawnFloatingText({ row: stone.row, col: stone.col }, t.smashToast, '#6E5B49');
          return { ...stone, hp: 0, cleared: true };
        }
        return { ...stone, hp: nextHp };
      });

      return {
        nextCrates,
        nextStones,
        nextFrost: frostRes.nextFrost,
        nextIvy: ivyRes.nextIvy,
        openedCount,
        cratesDamagedCount,
        stonesClearedCount,
        stonesDamagedCount,
        chainsBrokenCount,
        frostClearedCount: frostRes.clearedCoords.length,
        frostDamagedCount,
        ivyClearedCount: ivyRes.clearedCoords.length,
        ivyDamagedCount,
      };
    },
    [
      gameMode,
      lang,
      level.cols,
      level.rows,
      onFurnitureDiscovered,
      spawnFloatingText,
      spawnParticlesForCells,
      t,
    ]
  );

  const processDeliveriesAndSpawn = useCallback(
    (
      workingGrid: (Tile | null)[][],
      workingStones: StoneState[],
      blocked: Set<string>
    ): {
      grid: (Tile | null)[][];
      deliveredCount: number;
      deliveryBonusPts: number;
    } => {
      if (!level.deliveryCols || level.deliveryCols.length === 0) {
        return { grid: workingGrid, deliveredCount: 0, deliveryBonusPts: 0 };
      }

      let current = workingGrid;
      let totalDelivered = 0;
      let guard = 0;
      while (guard < 4) {
        guard++;
        const colRes = collectDeliveryItems(current, level, workingStones);
        if (colRes.collectedCount === 0) break;
        totalDelivered += colRes.collectedCount;
        deliveredInBoardRef.current += colRes.collectedCount;
        gameAudio.playDeliveryCollect();
        const coordKeys = new Set(colRes.collectedCoords.map((c) => cellKey(c.row, c.col)));
        spawnParticlesForCells(coordKeys, '#F2BE49');
        for (const coord of colRes.collectedCoords) {
          spawnFloatingText(coord, `+1 ${t.objDeliver}`, '#8A5410', true);
        }
        current = applyGravityAndRefill(colRes.grid, level.numColors, Math.random, blocked);
      }

      const remainingToSpawn = Math.max(
        0,
        deliverTarget - deliveredInBoardRef.current - countCollectiblesOnBoard(current)
      );
      if (remainingToSpawn > 0 && countCollectiblesOnBoard(current) < Math.min(2, deliverTarget)) {
        current = spawnDeliveryCollectible(current, blocked);
      }

      const deliveryBonusPts = totalDelivered * 400;
      if (deliveryBonusPts > 0) {
        onScoreAdd(deliveryBonusPts);
      }

      return {
        grid: current,
        deliveredCount: totalDelivered,
        deliveryBonusPts,
      };
    },
    [deliverTarget, level, onScoreAdd, spawnFloatingText, spawnParticlesForCells, t.objDeliver]
  );

  const runCascadeAndSettle = useCallback(
    async (
      myEpoch: number,
      initialGrid: (Tile | null)[][],
      initialCrates: CrateState[],
      initialStones: StoneState[],
      initialFrost: number[][],
      initialIvy: number[][],
      initialAnchors: CellCoord[],
      startingCombo: number,
      remainingMoves: number,
      activeStreakMultiplier: number,
      initialScoreDelta: number,
      hadMatchAlready: boolean,
      initialIvyCleared = 0
    ) => {
      let workingGrid = initialGrid;
      let workingCrates = initialCrates;
      let workingStones = initialStones;
      let workingFrost = initialFrost;
      let workingIvy = initialIvy;
      let clearedIvyThisTurn = initialIvyCleared;
      let comboDepth = startingCombo;
      let preferredAnchors = initialAnchors;
      let totalScoreDelta = initialScoreDelta;
      let matchedThisTurn = hadMatchAlready;
      let conveyorRan = false;
      let cascadeGuard = 0;

      while (cascadeGuard < 14) {
        cascadeGuard++;
        const groups = findMatches(workingGrid, preferredAnchors);
        preferredAnchors = [];

        if (groups.length === 0) {
          const blockedNow = buildBlockedSet(holeSet, workingStones);
          const delCheck = processDeliveriesAndSpawn(workingGrid, workingStones, blockedNow);
          if (delCheck.deliveredCount > 0 || delCheck.grid !== workingGrid) {
            workingGrid = delCheck.grid;
            totalScoreDelta += delCheck.deliveryBonusPts;
            onGridChange(workingGrid);
            gridRef.current = workingGrid;
            if (delCheck.deliveredCount > 0) {
              onWaveStats?.({ deliveriesCompleted: delCheck.deliveredCount });
              onTutorialEvent?.({ deliveriesCompleted: delCheck.deliveredCount, deliveriesMoved: delCheck.deliveredCount });
            }
          }

          // After normal matches settle, shift conveyor rows once and check for bonus cascade!
          if (!conveyorRan && level.conveyors && level.conveyors.length > 0) {
            conveyorRan = true;
            const shifted = shiftConveyorRows(workingGrid, level.conveyors, blockedNow);
            if (shifted.moved) {
              workingGrid = shifted.grid;
              gameAudio.playConveyor();
              onGridChange(workingGrid);
              gridRef.current = workingGrid;
              onTutorialEvent?.({ conveyorShifted: true });
              await sleep(MOTION_DURATIONS.conveyorShiftMs);
              if (!mountedRef.current || myEpoch !== runEpochRef.current) return;
              continue;
            }
          }
          break;
        }

        matchedThisTurn = true;
        comboDepth++;
        if (comboDepth >= 3) {
          const id = fxIdCounter++;
          setCascadeNotice({ id, depth: comboDepth });
          scheduleTimeout(() => setCascadeNotice((current) => current?.id === id ? null : current), 700);
        }
        const seedKeys = new Set<string>();
        const spawns: Array<{ coord: CellCoord; color: GemColor; special: SpecialType }> = [];
        let maxMatchSize = 0;

        for (const g of groups) {
          if (g.cells.length > maxMatchSize) maxMatchSize = g.cells.length;
          for (const c of g.cells) seedKeys.add(cellKey(c.row, c.col));
          if (g.spawnSpecial !== 'none') {
            spawns.push({ coord: g.anchor, color: g.color, special: g.spawnSpecial });
          }
        }

        const expanded = expandSpecialClears(workingGrid, seedKeys);
        const clearedKeys = new Set<string>(expanded.clearedKeys);
        const blockedNow = buildBlockedSet(holeSet, workingStones);
        const matchedColors = groups.map((g) => g.color);

        // Evaluate bonus chain reactions & special room reward chest
        const fusionEval = resolveElementalFusion(
          workingGrid,
          clearedKeys,
          matchedColors,
          chargedRef.current,
          comboDepth,
          blockedNow
        );
        chargedRef.current = fusionEval.nextCharged;
        onChargedElementsChange?.(fusionEval.nextCharged);

        let fusionBonusPts = 0;
        if (fusionEval.fusion) {
          fusionBonusPts = fusionEval.fusion.bonusPoints;
          for (const extraK of fusionEval.fusion.extraClearKeys) {
            if (!workingGrid[parseCellKey(extraK).row]?.[parseCellKey(extraK).col]?.isCollectible) {
              clearedKeys.add(extraK);
            }
          }
          const fid = fxIdCounter++;
          setFusionOverlay({ id: fid, fusion: fusionEval.fusion });
          scheduleTimeout(() => {
            setFusionOverlay((cur) => (cur?.id === fid ? null : cur));
          }, MOTION_DURATIONS.bonusBannerMs);
          if (fusionEval.fusion.isNexusChest) {
            gameAudio.playRainbow();
            onFusionChestBurst?.();
          } else {
            gameAudio.playSpecialBlaster();
          }
        } else if (expanded.bombs.length > 0) {
          gameAudio.playBombBlast();
        } else if (expanded.beams.length > 0) {
          gameAudio.playSpecialBlaster();
        } else {
          gameAudio.playMatch(comboDepth);
        }

        const isBigChain =
          maxMatchSize >= 4 ||
          comboDepth >= 2 ||
          expanded.beams.length > 0 ||
          expanded.bombs.length > 0 ||
          Boolean(fusionEval.fusion);

        // Crisp 48ms impact hit-stop only on big chains/specials before shake + burst
        if (isBigChain) {
          await sleep(MOTION_DURATIONS.hitStopMs);
          if (!mountedRef.current || myEpoch !== runEpochRef.current) return;
          triggerShake();
        }

        if (expanded.beams.length > 0) {
          flashBeams(expanded.beams);
        }
        if (expanded.bombs.length > 0) {
          flashBombs(expanded.bombs);
        }

        const colorCounts = collectColorCounts(workingGrid, clearedKeys);

        setPoppingKeys(new Set(clearedKeys));
        spawnParticlesForCells(
          clearedKeys,
          fusionEval.fusion ? fusionEval.fusion.accentColor : undefined
        );

        const bonusDamageKeys = new Set<string>();
        for (const beam of expanded.beams) {
          if (beam.type === 'row') {
            for (let cc = 0; cc < level.cols; cc++) bonusDamageKeys.add(cellKey(beam.index, cc));
          } else {
            for (let rr = 0; rr < level.rows; rr++) bonusDamageKeys.add(cellKey(rr, beam.index));
          }
        }
        for (const bomb of expanded.bombs) {
          for (let dr = -1; dr <= 1; dr++) {
            for (let dc = -1; dc <= 1; dc++) {
              const nr = bomb.row + dr;
              const nc = bomb.col + dc;
              if (nr >= 0 && nr < level.rows && nc >= 0 && nc < level.cols) {
                bonusDamageKeys.add(cellKey(nr, nc));
              }
            }
          }
        }

        const haz = applyHazardDamage(
          workingCrates,
          workingStones,
          workingFrost,
          workingIvy,
          workingGrid,
          clearedKeys,
          false,
          bonusDamageKeys.size > 0 ? bonusDamageKeys : undefined
        );
        workingCrates = haz.nextCrates;
        workingStones = haz.nextStones;
        workingFrost = haz.nextFrost;
        workingIvy = haz.nextIvy;
        clearedIvyThisTurn += haz.ivyClearedCount;
        onCratesChange(workingCrates);
        onStonesChange(workingStones);
        onFrostChange(workingFrost);
        onIvyChange?.(workingIvy);
        cratesRef.current = workingCrates;
        stonesRef.current = workingStones;
        frostRef.current = workingFrost;
        ivyRef.current = workingIvy;

        const pts =
          calculateMatchScore(
            clearedKeys.size,
            comboDepth,
            haz.openedCount,
            haz.stonesClearedCount,
            activeStreakMultiplier
          ) + fusionBonusPts;
        totalScoreDelta += pts;
        onScoreAdd(pts);

        const firstGroup = groups[0];
        if (gameMode === 'time_attack') {
          const bonusSec = getTimeBonusSeconds(
            clearedKeys.size,
            expanded.beams.length + expanded.bombs.length + (fusionEval.fusion ? 1 : 0),
            comboDepth
          );
          if (bonusSec > 0) {
            onTimeBonus?.(bonusSec);
            spawnFloatingText(
              { row: Math.max(0, firstGroup.anchor.row - 1), col: firstGroup.anchor.col },
              `+${bonusSec}${t.secondsShort}`,
              '#3D7A55',
              true
            );
          }
        }

        const formattedPts = pts.toLocaleString(lang === 'tr' ? 'tr-TR' : 'en-US');
        const tag = fusionEval.fusion
          ? `+${fusionEval.fusion.bonusPoints.toLocaleString(lang === 'tr' ? 'tr-TR' : 'en-US')} ${t.fusionWord}`
          : comboDepth >= 2 || activeStreakMultiplier > 1
            ? `${t.comboWord} x${Math.max(comboDepth, Math.round(activeStreakMultiplier + 1))}! +${formattedPts}`
            : `+${formattedPts}`;
        spawnFloatingText(
          firstGroup.anchor,
          tag,
          fusionEval.fusion
            ? '#B5630A'
            : comboDepth > 1 || activeStreakMultiplier > 1
              ? '#9E5410'
              : '#6E4722',
          maxMatchSize >= 4 || comboDepth >= 2 || Boolean(fusionEval.fusion)
        );

        await sleep(
          computeClearDelayMs({
            comboDepth,
            maxMatchSize,
            hasBonus: Boolean(fusionEval.fusion) || expanded.bombs.length > 0,
          })
        );
        if (!mountedRef.current || myEpoch !== runEpochRef.current) return;

        for (const k of clearedKeys) {
          const { row, col } = parseCellKey(k);
          workingGrid[row][col] = null;
        }

        for (const sp of spawns) {
          workingGrid[sp.coord.row][sp.coord.col] = {
            id: fxIdCounter++ + 10000,
            color: sp.color,
            special: sp.special,
            isNew: false,
            fallDistance: 0,
            chainHp: 0,
          };
          spawnFloatingText(
            sp.coord,
            sp.special === 'bomb'
              ? t.bombLabel
              : getElementalBoosterTitle(sp.color, sp.special, lang),
            sp.special === 'rainbow' ? '#9E6116' : sp.special === 'bomb' ? '#A33F1D' : '#8A4F22',
            true
          );
        }

        setPoppingKeys(new Set());
        const blocked = buildBlockedSet(holeSet, workingStones);
        const rowSumBeforeFall = workingGrid.reduce(
          (acc, rArr, rr) =>
            acc + rArr.reduce((s, cell, cc) => s + (cell?.isCollectible ? rr * 10 + cc * 0 : 0), 0),
          0
        );
        workingGrid = applyGravityAndRefill(workingGrid, level.numColors, Math.random, blocked);
        const rowSumAfterFall = workingGrid.reduce(
          (acc, rArr, rr) => acc + rArr.reduce((s, cell) => s + (cell?.isCollectible ? rr * 10 : 0), 0),
          0
        );
        const delAfterFall = processDeliveriesAndSpawn(workingGrid, workingStones, blocked);
        workingGrid = delAfterFall.grid;
        totalScoreDelta += delAfterFall.deliveryBonusPts;

        const linesCreated = spawns.filter((s) => s.special === 'line_h' || s.special === 'line_v').length;
        const bombsCreated = spawns.filter((s) => s.special === 'bomb').length;
        const rainbowsCreated = spawns.filter((s) => s.special === 'rainbow').length;

        onWaveStats?.({
          matchesMade: groups.length,
          bombsTriggered: expanded.bombs.length,
          rainbowsTriggered: rainbowsCreated,
          frostCleared: haz.frostClearedCount,
          ivyCleared: haz.ivyClearedCount,
          deliveriesCompleted: delAfterFall.deliveredCount,
          stonesCleared: haz.stonesClearedCount,
          chainsBroken: haz.chainsBrokenCount,
          cratesOpened: haz.openedCount,
          specialsCreated: spawns.length,
          tilesCleared: clearedKeys.size,
          comboDepth,
          colorCounts,
        });

        onTutorialEvent?.({
          cratesOpened: haz.openedCount,
          cratesDamaged: haz.cratesDamagedCount,
          stonesCleared: haz.stonesClearedCount,
          stonesDamaged: haz.stonesDamagedCount,
          chainsBroken: haz.chainsBrokenCount,
          frostDamaged: haz.frostDamagedCount,
          frostCleared: haz.frostClearedCount,
          ivyDamaged: haz.ivyDamagedCount,
          ivyCleared: haz.ivyClearedCount,
          linesCreated,
          bombsCreated,
          rainbowsCreated,
          beamsFired: expanded.beams.length,
          bombsFired: expanded.bombs.length,
          deliveriesMoved:
            rowSumAfterFall > rowSumBeforeFall || delAfterFall.deliveredCount > 0 ? 1 : 0,
          deliveriesCompleted: delAfterFall.deliveredCount,
        });

        let maxFall = 1;
        for (const rowArr of workingGrid) {
          for (const tCell of rowArr) {
            if (tCell && tCell.isNew && (tCell.fallDistance ?? 1) > maxFall) {
              maxFall = tCell.fallDistance ?? 1;
            }
          }
        }
        onGridChange(workingGrid);
        gridRef.current = workingGrid;
        await sleep(computeFallDropDuration(maxFall) + 40);
        if (!mountedRef.current || myEpoch !== runEpochRef.current) return;
      }

      const finalBlocked = buildBlockedSet(holeSet, workingStones);

      // Botanical Ivy spreads gently to 1 adjacent playable cell if untouched this turn
      // (Endless Mode spreads only every 2nd untouched turn and obeys a tight 5-cell cap.)
      const allowEndlessIvySpread =
        gameMode === 'endless' &&
        turnsUsedRef.current % 2 === 0 &&
        countIvyCells(workingIvy) < 5;
      if (
        (usesMoveLimit || allowEndlessIvySpread) &&
        matchedThisTurn &&
        clearedIvyThisTurn === 0 &&
        countIvyCells(workingIvy) > 0
      ) {
        const spreadRes = spreadIvy(workingIvy, finalBlocked, workingCrates, workingGrid);
        if (spreadRes.spreadCoord) {
          workingIvy = spreadRes.nextIvy;
          onIvyChange?.(workingIvy);
          ivyRef.current = workingIvy;
          gameAudio.playIvySpread();
          spawnParticlesForCells(
            new Set([cellKey(spreadRes.spreadCoord.row, spreadRes.spreadCoord.col)]),
            '#4F8B41'
          );
          spawnFloatingText(spreadRes.spreadCoord, t.ivySpreadToast, '#2F5E24');
          onIvySpread?.();
        }
      }

      // Boss Signature Pulse: fair, capped twist every N moves on Boss & Mini-Boss levels
      if (
        usesMoveLimit &&
        bossSignature &&
        turnsUsedRef.current > 0 &&
        turnsUsedRef.current % bossSignature.everyNTurns === 0
      ) {
        const pulseRes = applyBossPulse(
          bossSignature,
          bossPulseCountRef.current,
          workingGrid,
          workingFrost,
          workingIvy,
          finalBlocked,
          workingCrates
        );
        bossPulseCountRef.current++;
        if (pulseRes.appliedKind && pulseRes.coord) {
          workingGrid = pulseRes.nextGrid;
          workingFrost = pulseRes.nextFrost;
          workingIvy = pulseRes.nextIvy;
          onGridChange(workingGrid);
          onFrostChange(workingFrost);
          onIvyChange?.(workingIvy);
          gridRef.current = workingGrid;
          frostRef.current = workingFrost;
          ivyRef.current = workingIvy;
          triggerShake();
          if (pulseRes.appliedKind === 'frost') {
            gameAudio.playFrostCrack();
          } else if (pulseRes.appliedKind === 'ivy') {
            gameAudio.playIvySpread();
          } else {
            gameAudio.playStoneCrack();
          }
          spawnParticlesForCells(
            new Set([cellKey(pulseRes.coord.row, pulseRes.coord.col)]),
            bossSignature.accentColor
          );
          spawnFloatingText(
            pulseRes.coord,
            formatStr(t.bossPulseTriggered, { name: bossSignature.title[lang] }),
            bossSignature.accentColor,
            true
          );
          onBossPulse?.(pulseRes.appliedKind, pulseRes.coord);
        }
      }

      if (!findValidMove(workingGrid, finalBlocked)) {
        setShufflingNotice(true);
        await sleep(MOTION_DURATIONS.shuffleMs);
        if (!mountedRef.current || myEpoch !== runEpochRef.current) return;
        const shuffled = shuffleGrid(workingGrid, level.numColors, Math.random, finalBlocked);
        onGridChange(shuffled);
        gridRef.current = shuffled;
        setShufflingNotice(false);
      }

      setBusy(false);
      onStreakChange(matchedThisTurn);
      onTurnSettled(workingCrates, remainingMoves, totalScoreDelta);
      onTutorialEvent?.({ turnSettled: true });
    },
    [
      applyHazardDamage,
      bossSignature,
      collectColorCounts,
      flashBeams,
      flashBombs,
      gameMode,
      holeSet,
      lang,
      level.cols,
      level.conveyors,
      level.numColors,
      level.rows,
      onBossPulse,
      onChargedElementsChange,
      onCratesChange,
      onFrostChange,
      onFusionChestBurst,
      onGridChange,
      onIvyChange,
      onIvySpread,
      onScoreAdd,
      onStonesChange,
      onStreakChange,
      onTimeBonus,
      onTurnSettled,
      onTutorialEvent,
      onWaveStats,
      processDeliveriesAndSpawn,
      scheduleTimeout,
      sleep,
      spawnFloatingText,
      spawnParticlesForCells,
      t.bombLabel,
      t.bossPulseTriggered,
      t.comboWord,
      t.fusionWord,
      t.ivySpreadToast,
      t.secondsShort,
      usesMoveLimit,
      setBusy,
      triggerShake,
    ]
  );

  const triggerHammerAt = useCallback(
    async (coord: CellCoord) => {
      if (busyRef.current || disabled || holeSet.has(cellKey(coord.row, coord.col))) return;
      const key = cellKey(coord.row, coord.col);
      const targetTile = gridRef.current[coord.row]?.[coord.col];
      const hasFrost = (frostRef.current[coord.row]?.[coord.col] ?? 0) > 0;
      if (targetTile?.isCollectible && !hasFrost) return;

      const myEpoch = ++runEpochRef.current;
      setBusy(true);
      onHammerUsed();
      try {
        gameAudio.playHammer();
        triggerShake();

        const workingGrid = cloneGrid(gridRef.current);
        const expanded = expandSpecialClears(workingGrid, new Set<string>([key]));
        if (expanded.beams.length > 0) flashBeams(expanded.beams);
        if (expanded.bombs.length > 0) flashBombs(expanded.bombs);

        const colorCounts = collectColorCounts(workingGrid, expanded.clearedKeys);
        setPoppingKeys(new Set(expanded.clearedKeys));
        spawnParticlesForCells(expanded.clearedKeys, '#E8B84E');

        const haz = applyHazardDamage(
          cratesRef.current,
          stonesRef.current,
          frostRef.current,
          ivyRef.current,
          workingGrid,
          expanded.clearedKeys,
          true
        );
        onCratesChange(haz.nextCrates);
        onStonesChange(haz.nextStones);
        onFrostChange(haz.nextFrost);
        onIvyChange?.(haz.nextIvy);
        cratesRef.current = haz.nextCrates;
        stonesRef.current = haz.nextStones;
        frostRef.current = haz.nextFrost;
        ivyRef.current = haz.nextIvy;

        const pts = calculateMatchScore(
          expanded.clearedKeys.size,
          1,
          haz.openedCount,
          haz.stonesClearedCount,
          1
        );
        onScoreAdd(pts);
        spawnFloatingText(coord, `${t.smashToast} +${pts}`, '#8F5218', true);

        await sleep(200);
        if (!mountedRef.current || myEpoch !== runEpochRef.current) return;

        for (const k of expanded.clearedKeys) {
          const { row, col } = parseCellKey(k);
          if (!workingGrid[row]?.[col]?.isCollectible) {
            workingGrid[row][col] = null;
          }
        }
        setPoppingKeys(new Set());
        const blocked = buildBlockedSet(holeSet, haz.nextStones);
        let fallen = applyGravityAndRefill(workingGrid, level.numColors, Math.random, blocked);
        const del = processDeliveriesAndSpawn(fallen, haz.nextStones, blocked);
        fallen = del.grid;
        onGridChange(fallen);
        gridRef.current = fallen;

        onWaveStats?.({
          bombsTriggered: expanded.bombs.length,
          frostCleared: haz.frostClearedCount,
          ivyCleared: haz.ivyClearedCount,
          deliveriesCompleted: del.deliveredCount,
          stonesCleared: haz.stonesClearedCount,
          chainsBroken: haz.chainsBrokenCount,
          cratesOpened: haz.openedCount,
          tilesCleared: expanded.clearedKeys.size,
          colorCounts,
        });

        onTutorialEvent?.({
          cratesOpened: haz.openedCount,
          cratesDamaged: haz.cratesDamagedCount,
          stonesCleared: haz.stonesClearedCount,
          stonesDamaged: haz.stonesDamagedCount,
          chainsBroken: haz.chainsBrokenCount,
          frostDamaged: haz.frostDamagedCount,
          frostCleared: haz.frostClearedCount,
          ivyDamaged: haz.ivyDamagedCount,
          ivyCleared: haz.ivyClearedCount,
          beamsFired: expanded.beams.length,
          bombsFired: expanded.bombs.length,
          deliveriesMoved: del.deliveredCount > 0 ? 1 : 0,
          deliveriesCompleted: del.deliveredCount,
        });

        await sleep(225);
        if (!mountedRef.current || myEpoch !== runEpochRef.current) return;

        await runCascadeAndSettle(
          myEpoch,
          fallen,
          haz.nextCrates,
          haz.nextStones,
          haz.nextFrost,
          haz.nextIvy,
          [],
          1,
          movesRef.current,
          calculateStreakMultiplier(streakRef.current + 1),
          pts + del.deliveryBonusPts,
          true,
          haz.ivyClearedCount
        );
      } finally {
        if (myEpoch === runEpochRef.current && busyRef.current) {
          setBusy(false);
        }
      }
    },
    [
      applyHazardDamage,
      collectColorCounts,
      disabled,
      flashBeams,
      flashBombs,
      holeSet,
      level.numColors,
      onCratesChange,
      onFrostChange,
      onGridChange,
      onHammerUsed,
      onIvyChange,
      onScoreAdd,
      onStonesChange,
      onTutorialEvent,
      onWaveStats,
      processDeliveriesAndSpawn,
      runCascadeAndSettle,
      sleep,
      spawnFloatingText,
      spawnParticlesForCells,
      t.smashToast,
      setBusy,
      triggerShake,
    ]
  );

  const triggerPaintbrushAt = useCallback(
    async (coord: CellCoord) => {
      if (busyRef.current || disabled || holeSet.has(cellKey(coord.row, coord.col))) return;
      const blocked = buildBlockedSet(holeSet, stonesRef.current);
      const result = applyPaintbrushAt(gridRef.current, coord, blocked);
      if (!result) return;

      const myEpoch = ++runEpochRef.current;
      setBusy(true);
      onPaintbrushUsed();
      try {
        gameAudio.playBooster();
        triggerShake();
        onGridChange(result.grid);
        gridRef.current = result.grid;
        spawnParticlesForCells(result.paintedKeys, GEM_META[result.targetColor].color);
        spawnFloatingText(coord, t.paintToast, '#3D7A55', true);
        await sleep(220);
        if (!mountedRef.current || myEpoch !== runEpochRef.current) return;

        await runCascadeAndSettle(
          myEpoch,
          result.grid,
          cratesRef.current,
          stonesRef.current,
          frostRef.current,
          ivyRef.current,
          [coord],
          0,
          movesRef.current,
          calculateStreakMultiplier(streakRef.current + 1),
          0,
          true,
          0
        );
      } finally {
        if (myEpoch === runEpochRef.current && busyRef.current) {
          setBusy(false);
        }
      }
    },
    [
      disabled,
      holeSet,
      onGridChange,
      onPaintbrushUsed,
      runCascadeAndSettle,
      sleep,
      spawnFloatingText,
      spawnParticlesForCells,
      t.paintToast,
      setBusy,
      triggerShake,
    ]
  );

  const attemptSwap = useCallback(
    async (a: CellCoord, b: CellCoord) => {
      if (
        busyRef.current ||
        disabled ||
        !isAdjacent(a, b) ||
        (usesMoveLimit && movesRef.current <= 0)
      ) {
        return;
      }
      const currentGrid = gridRef.current;
      const blocked = buildBlockedSet(holeSet, stonesRef.current);
      if (!canSwapCells(currentGrid, blocked, a, b)) {
        gameAudio.playInvalid();
        setInvalidKeys(new Set([cellKey(a.row, a.col), cellKey(b.row, b.col)]));
        scheduleTimeout(() => {
          setInvalidKeys(new Set());
        }, MOTION_DURATIONS.invalidSwapMs);
        return;
      }

      const myEpoch = ++runEpochRef.current;
      setBusy(true);
      setSelected(null);
      setHintKeys(new Set());
      gameAudio.playSwap();

      try {
        let remainingMoves = movesRef.current;
        if (usesMoveLimit) {
          remainingMoves = Math.max(0, movesRef.current - 1);
          movesRef.current = remainingMoves;
          turnsUsedRef.current += 1;
          onTurnCountChange?.(turnsUsedRef.current);
          onMoveUsed();
        }

        const dx = (b.col - a.col) * 100;
        const dy = (b.row - a.row) * 100;
        setSwapOffset({
          [cellKey(a.row, a.col)]: { x: dx, y: dy },
          [cellKey(b.row, b.col)]: { x: -dx, y: -dy },
        });
        await sleep(MOTION_DURATIONS.swapMs);
        if (!mountedRef.current || myEpoch !== runEpochRef.current) return;

        const specialBlast = getSpecialSwapBlast(currentGrid, a, b, lang);
        let workingGrid = cloneGrid(currentGrid);
        const tmp = workingGrid[a.row][a.col];
        workingGrid[a.row][a.col] = workingGrid[b.row][b.col];
        workingGrid[b.row][b.col] = tmp;

        const initialMatches = specialBlast ? [] : findMatches(workingGrid, [b, a]);

        if (!specialBlast && initialMatches.length === 0) {
          // Non-matching swap bounces back, resets streak, and STILL settles (checks conveyor/loss)!
          gameAudio.playInvalid();
          setSwapOffset({});
          setInvalidKeys(new Set([cellKey(a.row, a.col), cellKey(b.row, b.col)]));
          await sleep(MOTION_DURATIONS.invalidSwapMs);
          if (!mountedRef.current || myEpoch !== runEpochRef.current) return;
          setInvalidKeys(new Set());

          // Shift conveyors even after wasted swap so board stays dynamic
          if (level.conveyors && level.conveyors.length > 0) {
            const shifted = shiftConveyorRows(currentGrid, level.conveyors, blocked);
            if (shifted.moved) {
              onGridChange(shifted.grid);
              gridRef.current = shifted.grid;
              gameAudio.playConveyor();
              await sleep(220);
              if (!mountedRef.current || myEpoch !== runEpochRef.current) return;
              await runCascadeAndSettle(
                myEpoch,
                shifted.grid,
                cratesRef.current,
                stonesRef.current,
                frostRef.current,
                ivyRef.current,
                [],
                0,
                remainingMoves,
                1,
                0,
                false,
                0
              );
              return;
            }
          }

          setBusy(false);
          onStreakChange(false);
          onTurnSettled(cratesRef.current, remainingMoves, 0);
          return;
        }

        setSwapOffset({});
        onGridChange(workingGrid);
        gridRef.current = workingGrid;

        let workingCrates = cratesRef.current;
        let workingStones = stonesRef.current;
        let workingFrost = frostRef.current;
        let workingIvy = ivyRef.current;
        let initialIvyCleared = 0;
        let startCombo = 0;
        let scoreDelta = 0;
        const nextStreakMult = calculateStreakMultiplier(streakRef.current + 1);

        if (specialBlast) {
          startCombo = 1;
          if (specialBlast.bombs.length > 0) {
            gameAudio.playBombBlast();
            flashBombs(specialBlast.bombs);
          } else {
            gameAudio.playRainbow();
          }
          flashBeams(specialBlast.beams);
          triggerShake();
          const colorCounts = collectColorCounts(workingGrid, specialBlast.clearedKeys);
          setPoppingKeys(new Set(specialBlast.clearedKeys));
          spawnParticlesForCells(specialBlast.clearedKeys);
          spawnFloatingText(b, specialBlast.comboLabel, '#9C4C28', true);
          await sleep(220);
          if (!mountedRef.current || myEpoch !== runEpochRef.current) return;

          const haz = applyHazardDamage(
            workingCrates,
            workingStones,
            workingFrost,
            workingIvy,
            workingGrid,
            specialBlast.clearedKeys,
            false,
            new Set(specialBlast.clearedKeys)
          );
          workingCrates = haz.nextCrates;
          workingStones = haz.nextStones;
          workingFrost = haz.nextFrost;
          workingIvy = haz.nextIvy;
          initialIvyCleared += haz.ivyClearedCount;
          onCratesChange(workingCrates);
          onStonesChange(workingStones);
          onFrostChange(workingFrost);
          onIvyChange?.(workingIvy);
          cratesRef.current = workingCrates;
          stonesRef.current = workingStones;
          frostRef.current = workingFrost;
          ivyRef.current = workingIvy;

          const pts =
            calculateMatchScore(
              specialBlast.clearedKeys.size,
              1,
              haz.openedCount,
              haz.stonesClearedCount,
              nextStreakMult
            ) + 280;
          scoreDelta += pts;
          onScoreAdd(pts);

          for (const k of specialBlast.clearedKeys) {
            const { row, col } = parseCellKey(k);
            if (!workingGrid[row]?.[col]?.isCollectible) {
              workingGrid[row][col] = null;
            }
          }
          setPoppingKeys(new Set());
          const bSet = buildBlockedSet(holeSet, workingStones);
          workingGrid = applyGravityAndRefill(workingGrid, level.numColors, Math.random, bSet);
          const del = processDeliveriesAndSpawn(workingGrid, workingStones, bSet);
          workingGrid = del.grid;
          scoreDelta += del.deliveryBonusPts;
          onGridChange(workingGrid);
          gridRef.current = workingGrid;

          const hadRainbowInSwap =
            currentGrid[a.row]?.[a.col]?.special === 'rainbow' ||
            currentGrid[b.row]?.[b.col]?.special === 'rainbow';
          const bothSpecials =
            (currentGrid[a.row]?.[a.col]?.special ?? 'none') !== 'none' &&
            (currentGrid[b.row]?.[b.col]?.special ?? 'none') !== 'none';

          onWaveStats?.({
            bombsTriggered: specialBlast.bombs.length,
            rainbowsTriggered: hadRainbowInSwap ? 1 : 0,
            specialCombos: 1,
            frostCleared: haz.frostClearedCount,
            ivyCleared: haz.ivyClearedCount,
            deliveriesCompleted: del.deliveredCount,
            stonesCleared: haz.stonesClearedCount,
            chainsBroken: haz.chainsBrokenCount,
            cratesOpened: haz.openedCount,
            tilesCleared: specialBlast.clearedKeys.size,
            colorCounts,
          });

          onTutorialEvent?.({
            cratesOpened: haz.openedCount,
            cratesDamaged: haz.cratesDamagedCount,
            stonesCleared: haz.stonesClearedCount,
            stonesDamaged: haz.stonesDamagedCount,
            chainsBroken: haz.chainsBrokenCount,
            frostDamaged: haz.frostDamagedCount,
            frostCleared: haz.frostClearedCount,
            ivyDamaged: haz.ivyDamagedCount,
            ivyCleared: haz.ivyClearedCount,
            beamsFired: specialBlast.beams.length,
            bombsFired: specialBlast.bombs.length,
            specialComboTriggered: bothSpecials,
            rainbowTriggered: hadRainbowInSwap,
            deliveriesMoved: del.deliveredCount > 0 ? 1 : 0,
            deliveriesCompleted: del.deliveredCount,
          });

          await sleep(225);
          if (!mountedRef.current || myEpoch !== runEpochRef.current) return;
        }

        await runCascadeAndSettle(
          myEpoch,
          workingGrid,
          workingCrates,
          workingStones,
          workingFrost,
          workingIvy,
          [b, a],
          startCombo,
          remainingMoves,
          nextStreakMult,
          scoreDelta,
          specialBlast !== null,
          initialIvyCleared
        );
      } finally {
        if (myEpoch === runEpochRef.current && busyRef.current) {
          setBusy(false);
        }
      }
    },
    [
      applyHazardDamage,
      collectColorCounts,
      disabled,
      flashBeams,
      flashBombs,
      holeSet,
      lang,
      level.conveyors,
      level.numColors,
      onCratesChange,
      onFrostChange,
      onGridChange,
      onIvyChange,
      onMoveUsed,
      onScoreAdd,
      onStonesChange,
      onStreakChange,
      onTurnCountChange,
      onTurnSettled,
      onTutorialEvent,
      onWaveStats,
      processDeliveriesAndSpawn,
      runCascadeAndSettle,
      scheduleTimeout,
      setBusy,
      sleep,
      spawnFloatingText,
      spawnParticlesForCells,
      triggerShake,
      usesMoveLimit,
    ]
  );

  const handleTilePointerDown = (
    row: number,
    col: number,
    e: React.PointerEvent<HTMLButtonElement>
  ) => {
    if (disabled || busyRef.current) return;
    if (hammerActive) {
      void triggerHammerAt({ row, col });
      return;
    }
    if (paintbrushActive) {
      void triggerPaintbrushAt({ row, col });
      return;
    }
    resetHintTimer();
    try {
      e.currentTarget.setPointerCapture?.(e.pointerId);
    } catch {
      // Ignore synthetic events without pointer capture
    }
    dragStartRef.current = {
      coord: { row, col },
      x: e.clientX,
      y: e.clientY,
      fired: false,
    };
  };

  const handleTilePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const start = dragStartRef.current;
    if (!start || start.fired || disabled || busyRef.current || hammerActive || paintbrushActive) {
      return;
    }
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    if (Math.hypot(dx, dy) >= 20) {
      start.fired = true;
      const target: CellCoord =
        Math.abs(dx) > Math.abs(dy)
          ? { row: start.coord.row, col: start.coord.col + (dx > 0 ? 1 : -1) }
          : { row: start.coord.row + (dy > 0 ? 1 : -1), col: start.coord.col };
      if (
        target.row >= 0 &&
        target.row < level.rows &&
        target.col >= 0 &&
        target.col < level.cols
      ) {
        void attemptSwap(start.coord, target);
      }
    }
  };

  const handleTilePointerUp = (row: number, col: number) => {
    const start = dragStartRef.current;
    dragStartRef.current = null;
    if (disabled || busyRef.current || hammerActive || paintbrushActive) return;
    if (start && start.fired) return;

    const clicked: CellCoord = { row, col };
    if (!selected) {
      gameAudio.playSelect();
      setSelected(clicked);
      return;
    }
    if (selected.row === row && selected.col === col) {
      setSelected(null);
      return;
    }
    if (isAdjacent(selected, clicked)) {
      void attemptSwap(selected, clicked);
    } else {
      gameAudio.playSelect();
      setSelected(clicked);
    }
  };

  const crateByCell = useMemo(() => {
    const map = new Map<string, CrateState>();
    for (const c of crates) {
      if (!c.opened) map.set(cellKey(c.row, c.col), c);
    }
    return map;
  }, [crates]);
  const stoneByCell = useMemo(() => {
    const map = new Map<string, StoneState>();
    for (const s of stones) {
      if (!s.cleared) map.set(cellKey(s.row, s.col), s);
    }
    return map;
  }, [stones]);

  const tutorialTargetSet = useMemo(() => {
    const set = new Set<string>();
    if (!tutorialFocus) return set;
    for (const pt of tutorialFocus.targetCells) set.add(cellKey(pt.row, pt.col));
    if (tutorialFocus.suggestedMove) {
      set.add(cellKey(tutorialFocus.suggestedMove[0].row, tutorialFocus.suggestedMove[0].col));
      set.add(cellKey(tutorialFocus.suggestedMove[1].row, tutorialFocus.suggestedMove[1].col));
    }
    return set;
  }, [tutorialFocus]);

  const tutorialSwapSet = useMemo(() => {
    const set = new Set<string>();
    if (!tutorialFocus?.suggestedMove) return set;
    set.add(cellKey(tutorialFocus.suggestedMove[0].row, tutorialFocus.suggestedMove[0].col));
    set.add(cellKey(tutorialFocus.suggestedMove[1].row, tutorialFocus.suggestedMove[1].col));
    return set;
  }, [tutorialFocus]);

  const boardAspect = level.cols / level.rows;

  return (
    <div
      className="relative w-full mx-auto flex flex-col items-center"
      style={{
        maxWidth: `min(calc(100% - 12px), 520px, max(180px, calc((100dvh - 360px - env(safe-area-inset-top) - env(safe-area-inset-bottom)) * ${boardAspect.toFixed(3)})))`,
      }}
    >
      {level.tutorialTip && !hammerActive && !paintbrushActive && !tutorialFocus && (
        <div
          data-testid="tutorial-tip-banner"
          className="mb-1.5 px-3.5 py-1.5 rounded-2xl bg-[#FFFDF8]/95 border-[1.6px] border-[#8D5A36] text-[#4B2B14] text-[10.5px] font-display font-bold shadow-[0_2px_0_rgba(92,61,36,0.22)] text-center leading-snug max-w-[96%]"
        >
          {level.tutorialTip[lang]}
        </div>
      )}
      {hammerActive && (
        <div className="absolute -top-7 left-1/2 -translate-x-1/2 z-40 px-3.5 py-1 rounded-full bg-gradient-to-b from-[#FCE6DF] to-[#F6C8BC] border-[2px] border-[#8C3724] text-[#5E1D11] text-[11px] font-display font-extrabold flex items-center gap-1.5 shadow-[0_2px_0_#6B2415] whitespace-nowrap anim-hammer-pulse pointer-events-none">
          <Hammer className="w-3.5 h-3.5" />
          {t.tapToSmash}
        </div>
      )}
      {!hammerActive && paintbrushActive && (
        <div className="absolute -top-7 left-1/2 -translate-x-1/2 z-40 px-3.5 py-1 rounded-full bg-gradient-to-b from-[#E1F3DF] to-[#C2E3BF] border-[2px] border-[#2E6235] text-[#1D4A22] text-[11px] font-display font-extrabold flex items-center gap-1.5 shadow-[0_2px_0_#1E4424] whitespace-nowrap anim-hammer-pulse pointer-events-none">
          <Paintbrush className="w-3.5 h-3.5" />
          {t.tapToPaint}
        </div>
      )}

      <div
        ref={boardRef}
        data-testid="puzzle-board"
        className={`relative w-full rounded-[24px] p-2.5 touch-none select-none border-[3px] border-[#7D532F] shadow-[0_6px_0_#6B4423,0_16px_30px_rgba(58,36,18,0.22),inset_0_2px_0_rgba(255,248,232,0.78)] ${
          shakeBoard ? 'anim-board-shake' : ''
        } ${hammerActive ? 'ring-4 ring-[#CF6249]/85' : paintbrushActive ? 'ring-4 ring-[#519459]/85' : ''}`}
        style={{
          aspectRatio: `${level.cols} / ${level.rows}`,
          background: 'linear-gradient(160deg, #E7C69A 0%, #CEA06B 50%, #B17E4C 100%)',
        }}
      >
        <GemTileDefs />
        {cascadeNotice && !fusionOverlay && <div role="status" className="pointer-events-none absolute left-1/2 top-2 z-40 -translate-x-1/2 rounded-full border border-[#a87537] bg-[#fff4d7]/95 px-3 py-1 text-xs font-extrabold text-[#78440f] shadow-md">
          {lang === 'tr' ? 'Zincir' : 'Cascade'} ×{cascadeNotice.depth}
        </div>}

        {/* Subtle inner oak chamfer ring */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-[4px] rounded-[19px] border border-[#FFF5E2]/55"
        />

        <div
          className="relative w-full h-full grid gap-[3px] p-[3.5px] rounded-[15px] bg-[#BF9D75] shadow-[inset_0_3px_8px_rgba(68,44,20,0.34)]"
          style={{
            gridTemplateColumns: `repeat(${level.cols}, minmax(0, 1fr))`,
            gridTemplateRows: `repeat(${level.rows}, minmax(0, 1fr))`,
          }}
        >
          {/* Conveyor Row Tracks + Visible Edge Arrow Tabs */}
          {Array.from(conveyorByRow.values()).map((conv) => (
            <div
              key={`conv-track-${conv.row}`}
              data-testid={`conveyor-row-${conv.row}`}
              className="pointer-events-none absolute inset-x-0 z-20 rounded-lg border-[1.8px] border-[#78A8CE]/85 bg-[#CEE3F4]/45"
              style={{
                top: `${(conv.row / level.rows) * 100}%`,
                height: `${(1 / level.rows) * 100}%`,
              }}
            >
              <span className="absolute -left-3.5 top-1/2 -translate-y-1/2 w-3.5 h-6 rounded-l-full bg-[#92BDE0] border-[1.5px] border-r-0 border-[#5884AA] text-[#284E70] shadow flex items-center justify-center">
                {conv.direction === 'left' ? (
                  <ChevronLeft className="w-3 h-3 stroke-[3]" />
                ) : (
                  <ChevronRight className="w-3 h-3 stroke-[3]" />
                )}
              </span>
              <span className="absolute -right-3.5 top-1/2 -translate-y-1/2 w-3.5 h-6 rounded-r-full bg-[#92BDE0] border-[1.5px] border-l-0 border-[#5884AA] text-[#284E70] shadow flex items-center justify-center">
                {conv.direction === 'left' ? (
                  <ChevronLeft className="w-3 h-3 stroke-[3]" />
                ) : (
                  <ChevronRight className="w-3 h-3 stroke-[3]" />
                )}
              </span>
            </div>
          ))}

          {/* Interactive Tutorial Suggested-Swap Directional Cue */}
          {tutorialFocus?.suggestedMove && (() => {
            const [from, to] = tutorialFocus.suggestedMove;
            const leftPct = ((from.col + to.col + 1) / (2 * level.cols)) * 100;
            const topPct = ((from.row + to.row + 1) / (2 * level.rows)) * 100;
            const dx = to.col - from.col;
            const dy = to.row - from.row;
            const angleDeg = dx === 1 ? 0 : dx === -1 ? 180 : dy === 1 ? 90 : -90;
            return (
              <div
                data-testid="tutorial-swap-arrow"
                aria-hidden="true"
                className="pointer-events-none absolute z-45 anim-tutorial-arrow flex items-center justify-center w-6 h-6 rounded-full bg-[#FFD452] border-2 border-[#5A3408] text-[#4A2804] shadow-[0_3px_8px_rgba(40,22,8,0.45)]"
                style={{
                  left: `${leftPct}%`,
                  top: `${topPct}%`,
                  ['--nudge-x' as string]: `${dx * 5}px`,
                  ['--nudge-y' as string]: `${dy * 5}px`,
                }}
              >
                <ChevronRight
                  className="w-4 h-4 stroke-[3.2]"
                  style={{ transform: `rotate(${angleDeg}deg)` }}
                />
              </div>
            );
          })()}

          {grid.map((rowArr, r) =>
            rowArr.map((tile, c) => {
              const key = cellKey(r, c);
              if (holeSet.has(key)) {
                return <div key={`hole-${r}-${c}`} className="rounded-[9px]" aria-hidden="true" />;
              }

              const stone = stoneByCell.get(key);
              const crate = crateByCell.get(key);
              const conv = conveyorByRow.get(r);
              const frostHp = frostGrid[r]?.[c] ?? 0;
              const ivyHp = ivyGrid?.[r]?.[c] ?? 0;
              const hasIvy = ivyHp > 0;
              const isDeliveryExit = deliveryExitSet.has(key);
              const isSelected = selected?.row === r && selected?.col === c;
              const isPopping = poppingKeys.has(key);
              const isInvalid = invalidKeys.has(key);
              const isHinted = hintKeys.has(key);
              const isTutorialTarget = tutorialTargetSet.has(key);
              const isTutorialSwap = tutorialSwapSet.has(key);
              const isDimmedByTutorial = Boolean(tutorialFocus?.dimOthers && !isTutorialTarget);
              const offset = swapOffset[key];
              const isAltBg = (r + c) % 2 === 0;
              const furn = crate ? getFurnitureById(crate.furnitureId) : undefined;

              return (
                <div
                  key={`cell-${r}-${c}`}
                  data-frost={frostHp > 0 ? String(frostHp) : undefined}
                  data-ivy={hasIvy ? String(ivyHp) : undefined}
                  data-tutorial-target={isTutorialTarget ? 'true' : undefined}
                  data-tutorial-swap={isTutorialSwap ? 'true' : undefined}
                  className="relative rounded-[9px] overflow-visible flex items-center justify-center z-10"
                  style={{
                    background:
                      frostHp > 0
                        ? frostHp >= 2
                          ? 'linear-gradient(155deg, #D9F2FB 0%, #9BD5EE 58%, #7AC2E3 100%)'
                          : 'linear-gradient(155deg, #ECF9FE 0%, #BFE7F7 100%)'
                        : conv && !crate
                          ? isAltBg
                            ? 'rgba(202, 224, 243, 0.9)'
                            : 'rgba(181, 210, 234, 0.92)'
                          : isAltBg
                            ? 'linear-gradient(160deg, #FFFBF3 0%, #F3E5D0 100%)'
                            : 'linear-gradient(160deg, #EFE0C8 0%, #E0CAAA 100%)',
                    boxShadow: isPopping
                      ? 'inset 0 0 12px rgba(246,196,69,0.75), 0 0 8px rgba(246,196,69,0.45)'
                      : frostHp > 0
                        ? frostHp >= 2
                          ? 'inset 0 0 0 2px #4A92B8, inset 0 2px 4px rgba(255,255,255,0.92)'
                          : 'inset 0 0 0 1.6px #72B2D1, inset 0 1.5px 2px rgba(255,255,255,0.88)'
                        : hasIvy
                          ? ivyHp >= 2
                            ? 'inset 0 0 0 2.4px #31642B, inset 0 0 10px rgba(176,72,98,0.28)'
                            : 'inset 0 0 0 2px #4F8A42, inset 0 0 8px rgba(85,146,66,0.28)'
                          : conv && !crate
                            ? 'inset 0 0 0 1.4px rgba(84,136,182,0.55)'
                            : 'inset 0 1px 0 rgba(255,255,255,0.92), inset 0 -1.5px 3px rgba(108,76,44,0.14)',
                  }}
                >
                  {/* Ceramic Glaze Frost Corner Shimmer & Layer Counter */}
                  {frostHp > 0 && (
                    <>
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-[2px] rounded-[7px] border border-white/80 z-0"
                        style={{
                          background:
                            'linear-gradient(135deg, rgba(255,255,255,0.55) 0%, rgba(255,255,255,0) 48%, rgba(164,222,244,0.35) 100%)',
                        }}
                      />
                      {frostHp >= 2 && (
                        <span className="pointer-events-none absolute -top-1 -left-1 z-30 w-4 h-4 rounded-full bg-[#3A81AA] border-[1.4px] border-white text-white font-display text-[9px] font-black flex items-center justify-center shadow-xs tabular-nums">
                          2
                        </span>
                      )}
                    </>
                  )}

                  {/* Botanical Spreading Ivy Vine Frame & Corner Leaves (2-HP shows Rose-Briar Buds) */}
                  {hasIvy && (
                    <>
                      <svg
                        aria-hidden="true"
                        viewBox="0 0 40 40"
                        className="pointer-events-none absolute inset-0 w-full h-full z-25 overflow-visible"
                      >
                        <rect
                          x="1.5"
                          y="1.5"
                          width="37"
                          height="37"
                          rx="7.5"
                          fill={ivyHp >= 2 ? 'rgba(54, 108, 46, 0.22)' : 'rgba(79, 138, 66, 0.14)'}
                          stroke={ivyHp >= 2 ? '#2F6227' : '#497F3C'}
                          strokeWidth={ivyHp >= 2 ? '2.8' : '2.2'}
                          strokeDasharray={ivyHp >= 2 ? undefined : '6 3'}
                        />
                        <path
                          d="M1 8 Q5 2 11 4 Q6 9 1 8 Z"
                          fill={ivyHp >= 2 ? '#4D8E3B' : '#5FA04B'}
                          stroke="#2E5B24"
                          strokeWidth="0.9"
                        />
                        <path
                          d="M39 32 Q35 38 29 36 Q34 31 39 32 Z"
                          fill={ivyHp >= 2 ? '#4D8E3B' : '#5FA04B'}
                          stroke="#2E5B24"
                          strokeWidth="0.9"
                        />
                        {ivyHp >= 2 ? (
                          <>
                            <circle cx="34" cy="6" r="3.1" fill="#D96B84" stroke="#7A2B3D" strokeWidth="0.9" />
                            <circle cx="34" cy="6" r="1.1" fill="#FFE6B5" />
                            <circle cx="6" cy="34" r="2.9" fill="#D96B84" stroke="#7A2B3D" strokeWidth="0.9" />
                            <circle cx="6" cy="34" r="1.0" fill="#FFE6B5" />
                          </>
                        ) : (
                          <>
                            <circle cx="34" cy="6" r="2.3" fill="#7AC062" stroke="#2E5B24" strokeWidth="0.8" />
                            <circle cx="6" cy="34" r="2.1" fill="#7AC062" stroke="#2E5B24" strokeWidth="0.8" />
                          </>
                        )}
                      </svg>
                      {ivyHp >= 2 && (
                        <span className="pointer-events-none absolute -top-1 -left-1 z-30 w-4 h-4 rounded-full bg-[#A83E58] border-[1.4px] border-white text-white font-display text-[9px] font-black flex items-center justify-center shadow-xs tabular-nums">
                          2
                        </span>
                      )}
                    </>
                  )}

                  {/* Blueprint Scroll Bottom Exit Chute Marker */}
                  {isDeliveryExit && (
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute -bottom-2 left-1/2 -translate-x-1/2 z-30 px-1.5 py-0.5 rounded-full bg-[#F5C542] border-[1.4px] border-[#7D5012] text-[#4A2B05] shadow-xs flex items-center justify-center anim-scroll-chute"
                    >
                      <ChevronDown className="w-2.5 h-2.5 stroke-[3.2]" />
                    </span>
                  )}

                  {conv && !crate && (
                    <span className="pointer-events-none absolute inset-x-0 bottom-0.5 flex items-center justify-center opacity-65 z-0">
                      {conv.direction === 'left' ? (
                        <ChevronLeft className="w-2.5 h-2.5 text-[#3B6D96]" />
                      ) : (
                        <ChevronRight className="w-2.5 h-2.5 text-[#3B6D96]" />
                      )}
                    </span>
                  )}

                  {crate && (
                    <div
                      data-testid={`crate-${crate.furnitureId}`}
                      className="absolute inset-0 rounded-[9px] pointer-events-none overflow-hidden"
                    >
                      <BlueprintCrateFrame
                        hp={crate.hp}
                        maxHp={crate.maxHp}
                        isReplayToken={crate.isReplayToken}
                      />
                    </div>
                  )}

                  {stone ? (
                    <button
                      type="button"
                      data-testid={`stone-${r}-${c}`}
                      aria-label={`${t.stones} ${stone.hp} ${t.hpShort} r${r + 1} c${c + 1}`}
                      onClick={() => {
                        if (hammerActive) void triggerHammerAt({ row: r, col: c });
                      }}
                      className={`w-full h-full flex items-center justify-center ${
                        hammerActive ? 'cursor-crosshair hover:scale-105' : 'cursor-default'
                      }`}
                    >
                      <StoneBlocker hp={stone.hp} maxHp={stone.maxHp} />
                    </button>
                  ) : (
                    tile && (
                      <button
                        type="button"
                        data-testid={`tile-${r}-${c}`}
                        data-color={tile.color}
                        data-element={getElementForColor(tile.color)}
                        data-special={tile.special}
                        data-collectible={tile.isCollectible ? 'true' : undefined}
                        data-chained={(tile.chainHp ?? 0) > 0 ? 'true' : 'false'}
                        aria-label={`${
                          tile.isCollectible
                            ? t.deliveryLabel
                            : lang === 'tr'
                              ? GEM_META[tile.color].labelTr
                              : GEM_META[tile.color].label
                        } r${r + 1} c${c + 1}`}
                        onPointerDown={(e) => handleTilePointerDown(r, c, e)}
                        onPointerMove={handleTilePointerMove}
                        onPointerUp={() => handleTilePointerUp(r, c)}
                        onPointerCancel={() => {
                          dragStartRef.current = null;
                        }}
                        style={{
                          transform: offset
                            ? `translate3d(${offset.x}%, ${offset.y}%, 0)`
                            : undefined,
                          transition: offset
                            ? `transform ${MOTION_DURATIONS.swapMs}ms ${MOTION_EASE.springSoft}`
                            : 'transform 120ms ease-out',
                          ['--drop-y' as string]: tile.isNew
                            ? `${computeDropOffsetPct(tile.fallDistance ?? 1)}%`
                            : undefined,
                          ['--dur' as string]: tile.isNew
                            ? `${computeFallDropDuration(tile.fallDistance ?? 1)}ms`
                            : isPopping
                              ? `${MOTION_DURATIONS.matchClearMs}ms`
                              : undefined,
                          ['--delay' as string]: tile.isNew
                            ? `${computeTileStaggerMs(r, c, MOTION_DURATIONS.gravityStaggerMs, 80)}ms`
                            : isPopping
                              ? `${computeTileStaggerMs(r, c, MOTION_DURATIONS.clearStaggerMs, 48)}ms`
                              : undefined,
                        }}
                        className={`relative z-10 focus-visible:outline-2 focus-visible:outline-white rounded-[9px] ${
                          hammerActive || paintbrushActive
                            ? 'cursor-crosshair hover:scale-105'
                            : 'cursor-pointer active:scale-[1.06] active:-translate-y-0.5'
                        } ${
                          crate
                            ? 'w-[68%] h-[68%] bg-[#FFFDF8]/45 rounded-[8px] shadow-[0_1px_2px_rgba(92,64,34,0.18)]'
                            : 'w-[94%] h-[94%]'
                        } ${isPopping ? 'anim-tile-pop' : ''} ${
                          isInvalid ? 'anim-invalid-shake' : ''
                        } ${tile.isNew ? 'anim-tile-spawn' : ''}`}
                      >
                        <GemTile
                          color={tile.color}
                          special={tile.special}
                          selected={isSelected}
                          hinted={isHinted}
                          chained={(tile.chainHp ?? 0) > 0}
                          chainHp={tile.chainHp ?? 0}
                          isCollectible={Boolean(tile.isCollectible)}
                        />
                      </button>
                    )
                  )}

                  {crate && (
                    <div className="pointer-events-none absolute -top-1 -right-1 z-20 flex items-center justify-center w-[19px] h-[19px] rounded-full bg-[#FFF4CF] text-[#6B471A] border-[1.5px] border-[#A87A42] shadow-xs">
                      {crate.hp > 1 ? (
                        <span className="text-[10px] font-display font-extrabold leading-none tabular-nums">
                          {crate.hp}
                        </span>
                      ) : furn ? (
                        <Package className="w-2.5 h-2.5 stroke-[2.6]" />
                      ) : (
                        <Sparkles className="w-2.5 h-2.5" />
                      )}
                    </div>
                  )}

                  {isDimmedByTutorial && (
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 rounded-[9px] bg-[#211309]/48 z-25"
                    />
                  )}

                  {isTutorialTarget && (
                    <span
                      aria-hidden="true"
                      className={`pointer-events-none absolute -inset-[2px] rounded-[11px] z-35 anim-tutorial-spotlight ${
                        isTutorialSwap
                          ? 'border-[2.5px] border-[#FFD452]'
                          : 'border-[2px] border-[#FFE89C]/90'
                      }`}
                    />
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* 3x3 Decor Bomb Radial Blast Shockwaves */}
        <div className="pointer-events-none absolute inset-1.5 overflow-hidden rounded-[16px] z-35">
          {bombBlasts.map((blast) => {
            const leftPct = ((blast.col + 0.5) / level.cols) * 100;
            const topPct = ((blast.row + 0.5) / level.rows) * 100;
            const sizePct = (3.1 / Math.max(level.cols, level.rows)) * 100;
            return (
              <div
                key={blast.id}
                style={{
                  left: `${leftPct}%`,
                  top: `${topPct}%`,
                  width: `${sizePct}%`,
                  aspectRatio: '1 / 1',
                  background:
                    'radial-gradient(circle, rgba(255,244,194,0.92) 0%, rgba(235,146,66,0.72) 52%, rgba(208,82,42,0) 76%)',
                  border: '2.5px solid rgba(255,222,130,0.85)',
                }}
                className="absolute rounded-full anim-bomb-blast"
              />
            );
          })}
        </div>

        {/* Blaster Beams Layer */}
        <div className="pointer-events-none absolute inset-1.5 overflow-hidden rounded-[16px] z-30">
          {beams.map((beam) => {
            const colorHex = GEM_META[beam.color].color;
            if (beam.type === 'row') {
              const topPct = ((beam.index + 0.5) / level.rows) * 100;
              return (
                <div
                  key={beam.id}
                  style={{
                    top: `${topPct}%`,
                    background: `linear-gradient(90deg, transparent, ${colorHex}CC, ${MOTION_PALETTE.sparkCream}, ${colorHex}CC, transparent)`,
                    boxShadow: `0 0 12px ${colorHex}77`,
                  }}
                  className="absolute left-0 right-0 h-5 -translate-y-1/2 rounded-full anim-beam-x"
                />
              );
            }
            const leftPct = ((beam.index + 0.5) / level.cols) * 100;
            return (
              <div
                key={beam.id}
                style={{
                  left: `${leftPct}%`,
                  background: `linear-gradient(180deg, transparent, ${colorHex}CC, ${MOTION_PALETTE.sparkCream}, ${colorHex}CC, transparent)`,
                  boxShadow: `0 0 12px ${colorHex}77`,
                }}
                className="absolute top-0 bottom-0 w-5 -translate-x-1/2 rounded-full anim-beam-y"
              />
            );
          })}
        </div>

        {/* Pop Particles & Warm Sparkle Bursts Layer */}
        <div className="pointer-events-none absolute inset-0 overflow-visible z-40">
          {particles.map((p) => (
            <span
              key={p.id}
              style={{
                left: p.x,
                top: p.y,
                width: p.size,
                height: p.size,
                backgroundColor: p.color,
                clipPath: p.sparkle
                  ? 'polygon(50% 0%, 62% 38%, 100% 50%, 62% 62%, 50% 100%, 38% 62%, 0% 50%, 38% 38%)'
                  : undefined,
                boxShadow: p.sparkle ? '0 0 6px rgba(218, 168, 66, 0.58)' : undefined,
                ['--tx' as string]: `${p.tx}px`,
                ['--ty' as string]: `${p.ty}px`,
                ['--dur' as string]: `${MOTION_DURATIONS.particleMs}ms`,
              }}
              className={`absolute anim-particle -translate-x-1/2 -translate-y-1/2 ${
                p.sparkle ? '' : 'rounded-full shadow-xs'
              }`}
            />
          ))}
        </div>

        {/* Floating Score / Bonus Popups */}
        <div className="pointer-events-none absolute inset-0 overflow-visible z-50">
          {floatingTexts.map((f) => (
            <span
              key={f.id}
              style={{
                left: f.x,
                top: f.y,
                color: f.color,
                textShadow: '0 1.5px 0 rgba(255,253,249,0.95), 0 2px 6px rgba(82,54,26,0.28)',
              }}
              className={`absolute font-display font-black whitespace-nowrap anim-float-score tabular-nums ${
                f.big ? 'text-[17px]' : 'text-[14px]'
              }`}
            >
              {f.text}
            </span>
          ))}
        </div>

        {/* Cozy Room Bonus Burst Overlay */}
        {fusionOverlay && (
          <div
            data-testid="elemental-fusion-banner"
            className="pointer-events-none absolute inset-0 z-50 flex flex-col items-center justify-center p-4 anim-fusion-burst"
          >
            {fusionOverlay.fusion.isNexusChest ? (
              <div className="relative flex flex-col items-center justify-center">
                <svg
                  viewBox="0 0 220 180"
                  className="w-[200px] h-[160px] drop-shadow-[0_6px_14px_rgba(120,84,42,0.32)]"
                  aria-hidden="true"
                >
                  <path
                    d="M18 22 Q68 28 96 76"
                    fill="none"
                    stroke="#E46C5C"
                    strokeWidth="10"
                    strokeLinecap="round"
                    opacity="0.85"
                  />
                  <path
                    d="M202 22 Q152 28 124 76"
                    fill="none"
                    stroke="#88BCE2"
                    strokeWidth="10"
                    strokeLinecap="round"
                    opacity="0.85"
                  />
                  <path
                    d="M24 156 Q72 132 96 102"
                    fill="none"
                    stroke="#6AA855"
                    strokeWidth="9"
                    strokeLinecap="round"
                    opacity="0.85"
                  />
                  <path
                    d="M196 156 Q148 132 124 102"
                    fill="none"
                    stroke="#C29FDB"
                    strokeWidth="9"
                    strokeLinecap="round"
                    opacity="0.85"
                  />
                  <circle cx="110" cy="88" r="44" fill="rgba(255, 240, 178, 0.72)" />
                  <rect
                    x="74"
                    y="64"
                    width="72"
                    height="48"
                    rx="10"
                    fill="#E5C294"
                    stroke="#8A6038"
                    strokeWidth="3.8"
                  />
                  <rect
                    x="81"
                    y="71"
                    width="58"
                    height="34"
                    rx="5"
                    fill="#F3DAB4"
                    stroke="#A7794B"
                    strokeWidth="2"
                  />
                  <path
                    d="M110 77 L113.8 84.8 L122.4 86 L116.2 92 L117.7 100.4 L110 96.4 L102.3 100.4 L103.8 92 L97.6 86 L106.2 84.8 Z"
                    fill="#F6C244"
                    stroke="#9F681A"
                    strokeWidth="2"
                    strokeLinejoin="round"
                  />
                </svg>
                <div className="-mt-36 px-3.5 py-1 rounded-full bg-[#FFFDF9]/95 border-[1.8px] border-[#D6B07B] text-[#7D4D1E] font-display text-sm font-black tracking-wide shadow-md text-center">
                  {lang === 'tr' ? fusionOverlay.fusion.titleTr : fusionOverlay.fusion.titleEn}
                </div>
                <div className="mt-20 px-3 py-0.5 rounded-full bg-[#FFF5D6]/95 border border-[#D6B07B] text-[#7D4D1E] font-display text-base font-black shadow-sm tabular-nums">
                  +
                  {fusionOverlay.fusion.bonusPoints.toLocaleString(
                    lang === 'tr' ? 'tr-TR' : 'en-US'
                  )}{' '}
                  {t.fusionWord}
                </div>
              </div>
            ) : (
              <div className="px-4 py-2 rounded-2xl bg-[#FFFDF9]/95 border-[1.8px] border-[#D8B584] shadow-lg text-center">
                <div className="font-display text-sm font-black text-[#8F591E] tracking-wide">
                  {lang === 'tr' ? fusionOverlay.fusion.titleTr : fusionOverlay.fusion.titleEn}
                </div>
                <div className="font-display text-xs font-extrabold text-[#5E4531] tabular-nums">
                  +
                  {fusionOverlay.fusion.bonusPoints.toLocaleString(
                    lang === 'tr' ? 'tr-TR' : 'en-US'
                  )}{' '}
                  {t.fusionWord}
                </div>
              </div>
            )}
          </div>
        )}

        {shufflingNotice && (
          <div className="absolute inset-0 z-50 rounded-[20px] bg-[#F7EFE3]/75 flex items-center justify-center pointer-events-none">
            <div className="px-5 py-2.5 rounded-2xl bg-[#FFFDF9] border-[2px] border-[#D6B07B] text-[#6E4922] font-display font-extrabold text-sm shadow-lg">
              {t.shuffling}
            </div>
          </div>
        )}
      </div>
      {!tutorialFocus && <button type="button" disabled={disabled || hammerActive || paintbrushActive}
        onClick={() => {
          if (busyRef.current) return;
          const move = findValidMove(gridRef.current, buildBlockedSet(holeSet, stonesRef.current));
          if (move) setHintKeys(new Set(move.map((p) => cellKey(p.row, p.col))));
        }} className="mt-2 flex min-h-9 items-center gap-1.5 self-end rounded-xl border border-[#c5a77e] bg-[#fff7e6] px-3 text-xs font-bold text-[#694320] disabled:opacity-40">
        <Lightbulb className="h-4 w-4" />{lang === 'tr' ? 'Hamle ipucu' : 'Move hint'}
      </button>}
    </div>
  );
}
