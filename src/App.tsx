import { lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Check,
  Clock,
  Crown,
  Flame,
  Hammer,
  Home,
  Infinity as InfinityIcon,
  Leaf,
  Link2,
  Lock,
  Map as MapIcon,
  Paintbrush,
  Play,
  Plus,
  RefreshCw,
  ScrollText,
  Settings,
  Shield,
  ShoppingBag,
  Shuffle,
  Snowflake,
  Sparkles,
  Star,
  Trophy,
  X,
} from 'lucide-react';
import { gameAudio } from './game/audio';
import {
  GEM_META,
  HOUSES,
  ROOMS,
  LEVELS,
  getFurnitureById,
  getLevelByIndex,
} from './game/catalog';
import {
  BonusLevelDef,
  DailyChallengeDef,
  WEEKLY_GRAND_REWARD_TOKENS,
  WeeklyStageDef,
  getIsoWeekKey,
  getUtcDateKey,
  getWeeklyChallengeStages,
} from './game/challenges';
import { formatStr, getT } from './game/i18n';
import { BOOSTER_CONFIG, isBoosterUnlocked } from './game/economy';
import {
  calculateStars,
  calculateStreakMultiplier,
  canClaimEarlyWin,
  checkEndlessOutcome,
  checkLevelOutcome,
  checkTimeAttackOutcome,
  countIvyCells,
  createEmptyObjectiveProgress,
  createEndlessBoardDef,
  createInitialCrates,
  createInitialFrost,
  createInitialGrid,
  createInitialIvy,
  createInitialStones,
  getObjectiveCurrentValue,
  getTimeAttackDuration,
} from './game/matchEngine';
import { MOTION_DURATIONS } from './game/motion';
import { canClaimLoginToday, claimDailyLoginReward } from './game/loginCalendar';
import { getBossSignature, getMovesUntilNextBossPulse } from './game/bossMechanics';
import {
  TutorialActionGoal,
  getFirstEncounterMechanic,
  getMechanicEntry,
  logTutorialValidationFailure,
  validateTutorialAgainstBoard,
} from './game/mechanics';
import {
  MAX_MODE_STARS,
  StarMilestoneDef,
  countModeEarnedStars,
  countTotalCampaignStars,
  evaluateNewlyUnlockedAchievements,
  getClaimableMilestones,
  getLevelEarnedStars,
} from './game/progression';
import {
  claimMilestoneReward,
  clampAudioVolume,
  getModeProgress,
  loadProgress,
  markTutorialCompleted,
  recordBonusLevelWin,
  recordDailyChallengeWin,
  recordEndlessRunStart,
  recordLifetimeDelta,
  recordModeLevelLaunch,
  recordModeLevelWin,
  recordWeeklyStageWin,
  saveProgress,
  unlockAchievements,
  updateEndlessRecord,
  updateEndlessStats,
} from './game/storage';
import {
  EndlessChallenge,
  EndlessObstacleType,
  advanceEndlessChallenge,
  applyEndlessObstacleWave,
  calculateEndlessBonusPoints,
  countEndlessObstacles,
  generateEndlessChallenge,
  getEarnedEndlessBadges,
  getEndlessPhaseConfig,
  getEndlessPhaseInfo,
} from './game/endlessMode';
import {
  type EditorExitGuardState,
  type FreeRoomMappingEntry,
} from './game/freePlacementIntegration';
import {
  canLeaveFreeDesignDirectly,
  isBottomNavVisible,
  isHomeTabHighlighted,
} from './game/freePlacementNavigation';
import {
  buildFreeDesignUnlockNotification,
  detectProgressionUnlockTransition,
} from './game/freePlacementNotifications';
import { createFreeHomeLayout, getAvailableFreeHomeMappings, getFreeHomeRooms, legacyHomeRoomId, resolveFreeHomeRoom } from './game/freeHomeRooms';
import { FURNITURE_ASSET_CATALOG } from './game/kenneyCatalog';
import type { RoomLayoutState } from './game/freePlacementTypes';
import {
  deriveUnlockedFurnitureIds,
  type NewlyUnlockedFurnitureItem,
} from './game/freePlacementUnlocks';
import { executeFullGameReset } from './game/gameReset';
import {
  ActiveSessionMode,
  AppScreen,
  BoosterInventory,
  ConveyorDef,
  CrateState,
  ElementType,
  GameMode,
  GameOutcome,
  IntroMechanic,
  LevelObjectiveProgress,
  PersistedProgress,
  StoneState,
  Tile,
  ViewMode,
} from './game/types';
import { BottomNavBar } from './components/BottomNavBar';
import type { ChallengeHubTab } from './components/ChallengeHubModal';
import { FurnitureArt } from './components/FurnitureArt';
import {
  EndlessSummaryModal,
  LevelWinModal,
  OutOfMovesModal,
  PreLevelBriefModal,
  SettingsModal,
  ShopModal,
} from './components/Modals';
import { resolveAssetUrl } from './components/assetUrls';
import { LazyBoundary } from './components/LazyBoundary';
import { PuzzleBoard, TutorialBoardEvent, WaveStatsDelta } from './components/PuzzleBoard';
import { TitleScreen } from './components/TitleScreen';
import { VerticalStarMeter } from './components/VerticalStarMeter';
import {
  MechanicTutorialOverlay,
  TutorialCoachPhase,
} from './components/MechanicTutorialOverlay';
import { MechanicGuideModal } from './components/MechanicGuideModal';

const ChallengeHubModal = lazy(() =>
  import('./components/ChallengeHubModal').then((m) => ({ default: m.ChallengeHubModal }))
);
const LevelMapModal = lazy(() =>
  import('./components/LevelMapModal').then((m) => ({ default: m.LevelMapModal }))
);
const LoginCalendarModal = lazy(() =>
  import('./components/LoginCalendarModal').then((m) => ({ default: m.LoginCalendarModal }))
);
const FreeRoomEditor = lazy(() =>
  import('./components/FreeRoomEditor').then((m) => ({ default: m.FreeRoomEditor }))
);

interface FlyingBlueprint {
  id: number;
  furnitureId: string;
  isReplayToken: boolean;
  startX: number;
  startY: number;
  dx: number;
  dy: number;
}

type ChallengeSpec =
  | { kind: 'daily'; daily: DailyChallengeDef }
  | { kind: 'weekly'; stage: WeeklyStageDef }
  | { kind: 'bonus'; bonus: BonusLevelDef };

type ActiveModal =
  | { type: 'none' }
  | { type: 'map' }
  | { type: 'challenges'; initialTab?: ChallengeHubTab }
  | { type: 'loginCalendar' }
  | { type: 'brief'; levelIndex: number; returnTo: 'map' | 'none' }
  | { type: 'win' }
  | { type: 'lost' }
  | { type: 'shop'; returnTo?: 'map' | 'none' }
  | { type: 'endlessSummary' }
  | { type: 'settings'; returnTo?: 'map' | 'none' };

let flyIdCounter = 1;

export default function App() {
  const initialProgress = useMemo(() => loadProgress(), []);
  const shouldAutostart = useMemo(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('autostart') === '1';
  }, []);

  const [progress, setProgress] = useState<PersistedProgress>(initialProgress);
  const lang = progress.language;
  const gameMode = progress.preferredMode;
  const activeModeProgress = useMemo(
    () => getModeProgress(progress, gameMode),
    [progress, gameMode]
  );
  const t = getT(lang);

  const [screen, setScreen] = useState<AppScreen>(shouldAutostart ? 'playing' : 'title');
  const [viewMode, setViewMode] = useState<ViewMode>('puzzle');
  const [freeDesignInitialRoomId, setFreeDesignInitialRoomId] = useState<string>('free_h1_living');
  const [freeDesignInitialAssetId, setFreeDesignInitialAssetId] = useState<string | undefined>();
  const [freeDesignResetRevision, setFreeDesignResetRevision] = useState<number>(0);
  const [activeLevelIdx, setActiveLevelIdx] = useState<number>(() =>
    Math.max(0, getModeProgress(initialProgress, initialProgress.preferredMode).currentLevel - 1)
  );
  const [activeHouseIdx, setActiveHouseIdx] = useState<number>(initialProgress.currentHouseIndex);
  const [activeRoomId, setActiveRoomId] = useState<string>(initialProgress.currentRoomId);

  const baseEndlessBoardDef = useMemo(() => createEndlessBoardDef(), []);
  const [endlessConveyors, setEndlessConveyors] = useState<ConveyorDef[]>([]);
  const [endlessNumColors, setEndlessNumColors] = useState<number>(baseEndlessBoardDef.numColors);
  const endlessBoardDef = useMemo(
    () =>
      endlessConveyors.length === 0 && endlessNumColors === baseEndlessBoardDef.numColors
        ? baseEndlessBoardDef
        : {
            ...baseEndlessBoardDef,
            numColors: endlessNumColors,
            conveyors: endlessConveyors,
          },
    [baseEndlessBoardDef, endlessConveyors, endlessNumColors]
  );
  const currentLevel = getLevelByIndex(activeLevelIdx);
  const [sessionMode, setSessionMode] = useState<ActiveSessionMode>(initialProgress.preferredMode);
  const [activeChallengeSpec, setActiveChallengeSpec] = useState<ChallengeSpec | null>(null);
  const [challengeTokensEarned, setChallengeTokensEarned] = useState<number>(0);

  const isChallengeSession =
    sessionMode === 'daily' || sessionMode === 'weekly' || sessionMode === 'bonus';

  const activeBoardDef = useMemo(() => {
    if (sessionMode === 'endless') return endlessBoardDef;
    if (activeChallengeSpec && isChallengeSession) {
      if (activeChallengeSpec.kind === 'daily') return activeChallengeSpec.daily.level;
      if (activeChallengeSpec.kind === 'weekly') return activeChallengeSpec.stage.level;
      return activeChallengeSpec.bonus.level;
    }
    return currentLevel;
  }, [activeChallengeSpec, currentLevel, endlessBoardDef, isChallengeSession, sessionMode]);

  const currentHouse = HOUSES[Math.max(0, Math.min(activeHouseIdx, HOUSES.length - 1))];
  const [activeTutorialId, setActiveTutorialId] = useState<IntroMechanic | null>(null);
  const [tutorialPhase, setTutorialPhase] = useState<TutorialCoachPhase>('explain');
  const [successDockContext, setSuccessDockContext] = useState<{
    targetCells: { row: number; col: number }[];
    focusTarget: 'board' | 'boss_banner';
  }>({ targetCells: [], focusTarget: 'board' });
  const [showMechanicGuide, setShowMechanicGuide] = useState(false);
  const evaluatedTutorialSessionRef = useRef<string | null>(null);
  const tutorialSuccessTimerRef = useRef<number | null>(null);

  const clearTutorialTimers = useCallback(() => {
    if (tutorialSuccessTimerRef.current !== null) {
      window.clearTimeout(tutorialSuccessTimerRef.current);
      tutorialSuccessTimerRef.current = null;
    }
  }, []);

  const resetTutorialState = useCallback(() => {
    clearTutorialTimers();
    evaluatedTutorialSessionRef.current = null;
    setActiveTutorialId(null);
    setTutorialPhase('explain');
    setSuccessDockContext({ targetCells: [], focusTarget: 'board' });
  }, [clearTutorialTimers]);

  const dismissTutorial = useCallback(() => {
    clearTutorialTimers();
    const idToMark = activeTutorialId;
    setActiveTutorialId(null);
    setTutorialPhase('explain');
    setSuccessDockContext({ targetCells: [], focusTarget: 'board' });
    if (idToMark) {
      setProgress((prev) => markTutorialCompleted(prev, idToMark));
    }
  }, [activeTutorialId, clearTutorialTimers]);
  const [levelSessionId, setLevelSessionId] = useState<number>(1);
  const [boardBusy, setBoardBusy] = useState<boolean>(false);
  const [grid, setGrid] = useState<(Tile | null)[][]>(() => createInitialGrid(activeBoardDef));
  const [crates, setCrates] = useState<CrateState[]>(() =>
    initialProgress.preferredMode === 'endless'
      ? []
      : createInitialCrates(
          currentLevel,
          new Set(initialProgress.discoveredFurnitureIds),
          initialProgress.preferredMode === 'time_attack'
        )
  );
  const [stones, setStones] = useState<StoneState[]>(() =>
    initialProgress.preferredMode === 'endless' ? [] : createInitialStones(currentLevel)
  );
  const [frostGrid, setFrostGrid] = useState<number[][]>(() =>
    initialProgress.preferredMode === 'endless'
      ? createInitialFrost(endlessBoardDef)
      : createInitialFrost(currentLevel)
  );
  const [ivyGrid, setIvyGrid] = useState<number[][]>(() =>
    initialProgress.preferredMode === 'endless'
      ? createInitialIvy(endlessBoardDef)
      : createInitialIvy(currentLevel)
  );
  const [objectiveProgress, setObjectiveProgress] = useState<LevelObjectiveProgress>(() =>
    createEmptyObjectiveProgress()
  );
  const [movesLeft, setMovesLeft] = useState<number>(currentLevel.moves);
  const [turnsTaken, setTurnsTaken] = useState<number>(0);
  const [secondsLeft, setSecondsLeft] = useState<number>(() => getTimeAttackDuration(currentLevel));
  const [levelScore, setLevelScore] = useState<number>(0);
  const [streak, setStreak] = useState<number>(0);
  const [endlessRunBestCombo, setEndlessRunBestCombo] = useState<number>(0);
  const [endlessIsNewRecord, setEndlessIsNewRecord] = useState<boolean>(false);
  const [endlessIsNewPhaseRecord, setEndlessIsNewPhaseRecord] = useState<boolean>(false);
  const [endlessIsNewComboRecord, setEndlessIsNewComboRecord] = useState<boolean>(false);
  const [endlessChallenge, setEndlessChallenge] = useState<EndlessChallenge | null>(() =>
    initialProgress.preferredMode === 'endless'
      ? generateEndlessChallenge({
          phaseConfig: getEndlessPhaseConfig(1),
          obstacles: { frost: 0, crate: 0, chain: 0, stone: 0, ivy: 0, total: 0, distinctTypes: 0 },
        })
      : null
  );
  const [endlessRunObstacles, setEndlessRunObstacles] = useState<number>(0);
  const [endlessRunChallenges, setEndlessRunChallenges] = useState<number>(0);
  const [endlessRunSpecials, setEndlessRunSpecials] = useState<number>(0);
  const [endlessRunSpecialCombos, setEndlessRunSpecialCombos] = useState<number>(0);
  const [endlessRunMoves, setEndlessRunMoves] = useState<number>(0);
  const [chargedElements, setChargedElements] = useState<ElementType[]>([]);
  const [tokensThisLevel, setTokensThisLevel] = useState<number>(0);
  const [discoveredThisLevel, setDiscoveredThisLevel] = useState<string[]>([]);
  const [earnedAssetIds, setEarnedAssetIds] = useState<string[]>([]);
  const [outcome, setOutcome] = useState<GameOutcome>('playing');

  const outcomeRef = useRef<GameOutcome>('playing');
  const levelScoreRef = useRef(0);
  const secondsLeftRef = useRef(secondsLeft);
  const movesLeftRef = useRef(movesLeft);
  const cratesRef = useRef<CrateState[]>(crates);
  const gridRef = useRef<(Tile | null)[][]>(grid);
  const stonesRef = useRef<StoneState[]>(stones);
  const activeBoardDefRef = useRef(activeBoardDef);
  const currentLevelRef = useRef(currentLevel);
  const activeChallengeSpecRef = useRef<ChallengeSpec | null>(activeChallengeSpec);
  const levelSessionIdRef = useRef<number>(levelSessionId);
  const claimedSessionIdRef = useRef<number>(-1);
  const replayTokenEarnedRef = useRef<boolean>(false);
  const fusionTokenEarnedRef = useRef<boolean>(false);
  const progressRef = useRef<PersistedProgress>(progress);
  const gameModeRef = useRef<GameMode>(gameMode);
  const sessionModeRef = useRef<ActiveSessionMode>(sessionMode);
  const frostGridRef = useRef<number[][]>(frostGrid);
  const ivyGridRef = useRef<number[][]>(ivyGrid);
  const objectiveProgressRef = useRef<LevelObjectiveProgress>(objectiveProgress);
  const endlessRunStartBestRef = useRef<number>(initialProgress.endlessBestScore);
  const endlessRunStartPhaseRef = useRef<number>(initialProgress.endlessStats?.highestPhase ?? 1);
  const endlessRunStartComboRef = useRef<number>(initialProgress.endlessBestCombo);
  const endlessRecordCueShownRef = useRef<boolean>(false);
  const endlessComboCueShownRef = useRef<boolean>(false);
  const endlessRunBestComboRef = useRef<number>(0);
  const endlessPhaseRef = useRef<number>(1);
  const endlessMovesSettledRef = useRef<number>(0);
  const endlessLastWaveTurnRef = useRef<number>(0);
  const endlessChallengeRef = useRef<EndlessChallenge | null>(endlessChallenge);
  const endlessConveyorsRef = useRef<ConveyorDef[]>(endlessConveyors);
  const endlessPendingScoreBonusRef = useRef<number>(0);
  const pendingTimersRef = useRef<Set<number>>(new Set());
  useEffect(() => {
    outcomeRef.current = outcome;
  }, [outcome]);
  useEffect(() => {
    secondsLeftRef.current = secondsLeft;
  }, [secondsLeft]);
  useEffect(() => {
    movesLeftRef.current = movesLeft;
  }, [movesLeft]);
  useEffect(() => {
    cratesRef.current = crates;
  }, [crates]);
  useEffect(() => {
    gridRef.current = grid;
  }, [grid]);
  useEffect(() => {
    stonesRef.current = stones;
  }, [stones]);
  useEffect(() => {
    endlessConveyorsRef.current = endlessConveyors;
  }, [endlessConveyors]);
  useEffect(() => {
    endlessChallengeRef.current = endlessChallenge;
  }, [endlessChallenge]);
  useEffect(() => {
    activeBoardDefRef.current = activeBoardDef;
  }, [activeBoardDef]);
  useEffect(() => {
    currentLevelRef.current = currentLevel;
  }, [currentLevel]);
  useEffect(() => {
    activeChallengeSpecRef.current = activeChallengeSpec;
  }, [activeChallengeSpec]);
  useEffect(() => {
    levelSessionIdRef.current = levelSessionId;
  }, [levelSessionId]);
  useEffect(() => {
    progressRef.current = progress;
  }, [progress]);
  useEffect(() => {
    gameModeRef.current = gameMode;
  }, [gameMode]);
  useEffect(() => {
    sessionModeRef.current = sessionMode;
  }, [sessionMode]);
  useEffect(() => {
    frostGridRef.current = frostGrid;
  }, [frostGrid]);
  useEffect(() => {
    ivyGridRef.current = ivyGrid;
  }, [ivyGrid]);

  const scheduleAppTimeout = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      pendingTimersRef.current.delete(id);
      fn();
    }, ms);
    pendingTimersRef.current.add(id);
    return id;
  }, []);

  // Boosters
  const [hammerActive, setHammerActive] = useState(false);
  const [paintbrushActive, setPaintbrushActive] = useState(false);
  const [shuffleTrigger, setShuffleTrigger] = useState(0);
  const [bonusFlash, setBonusFlash] = useState(false);
  const [timeBonusBanner, setTimeBonusBanner] = useState<number | null>(null);

  // Strict single-active modal state machine + My Home presentation controls
  const [activeModal, setActiveModal] = useState<ActiveModal>({ type: 'none' });
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [pendingUnlockNotice, setPendingUnlockNotice] = useState<{
    id: string;
    newlyUnlockedFurniture: NewlyUnlockedFurnitureItem[];
    newlyUnlockedRooms: FreeRoomMappingEntry[];
  } | null>(null);
  const [flyingTokens, setFlyingTokens] = useState<FlyingBlueprint[]>([]);
  const [pendingFreeDesignLeaveOpen, setPendingFreeDesignLeaveOpen] = useState<boolean>(false);

  const freeDesignDirtyRef = useRef<EditorExitGuardState>({
    hasUnsavedChanges: false,
    isPlacingOrDragging: false,
  });
  const pendingFreeDesignLeaveActionRef = useRef<(() => void) | null>(null);
  const homeBtnRef = useRef<HTMLButtonElement | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const unlockNoticeShowTimerRef = useRef<number | null>(null);
  const unlockNoticeDismissTimerRef = useRef<number | null>(null);
  const unlockNoticeCounterRef = useRef<number>(1);
  const prevProgressForUnlockRef = useRef<PersistedProgress | null>(null);
  const notifiedFurnitureIdsRef = useRef<Set<string>>(
    new Set(deriveUnlockedFurnitureIds(initialProgress))
  );
  const notifiedFreeRoomIdsRef = useRef<Set<string>>(
    new Set(
      getAvailableFreeHomeMappings(initialProgress)
        .map((m) => m.freeRoomId)
        .filter((id): id is string => Boolean(id))
    )
  );
  const timeBannerTimerRef = useRef<number | null>(null);
  const lastAudioVolumesRef = useRef<{ music: number; sfx: number }>({
    music: progress.musicVolume > 0 ? progress.musicVolume : 100,
    sfx: progress.sfxVolume > 0 ? progress.sfxVolume : 100,
  });

  useEffect(() => {
    if (progress.musicVolume > 0) {
      lastAudioVolumesRef.current.music = progress.musicVolume;
    }
    gameAudio.setMusicVolume(progress.musicVolume);
  }, [progress.musicVolume]);

  useEffect(() => {
    if (progress.sfxVolume > 0) {
      lastAudioVolumesRef.current.sfx = progress.sfxVolume;
    }
    gameAudio.setSfxVolume(progress.sfxVolume);
  }, [progress.sfxVolume]);

  // Unlock WebAudio & cozy ambient loop on valid user interaction; recover after backgrounding/interruptions
  useEffect(() => {
    const onGestureUnlock = () => {
      if (!gameAudio.isUnlocked()) {
        gameAudio.unlock();
      }
    };
    const onVisibilityChange = () => {
      gameAudio.handleVisibilityChange(document.hidden);
      if (document.hidden) {
        saveProgress(progressRef.current);
      }
    };
    const onPageShow = () => {
      gameAudio.handleVisibilityChange(false);
    };
    const onPageHide = () => {
      gameAudio.handleVisibilityChange(true);
      saveProgress(progressRef.current);
    };
    window.addEventListener('pointerdown', onGestureUnlock, { passive: true });
    window.addEventListener('touchend', onGestureUnlock, { passive: true });
    window.addEventListener('click', onGestureUnlock, { passive: true });
    window.addEventListener('keydown', onGestureUnlock, { passive: true });
    window.addEventListener('pageshow', onPageShow);
    window.addEventListener('pagehide', onPageHide);
    document.addEventListener('visibilitychange', onVisibilityChange);

    const timers = pendingTimersRef.current;
    return () => {
      window.removeEventListener('pointerdown', onGestureUnlock);
      window.removeEventListener('touchend', onGestureUnlock);
      window.removeEventListener('click', onGestureUnlock);
      window.removeEventListener('keydown', onGestureUnlock);
      window.removeEventListener('pageshow', onPageShow);
      window.removeEventListener('pagehide', onPageHide);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
      if (unlockNoticeShowTimerRef.current !== null) {
        window.clearTimeout(unlockNoticeShowTimerRef.current);
      }
      if (unlockNoticeDismissTimerRef.current !== null) {
        window.clearTimeout(unlockNoticeDismissTimerRef.current);
      }
      if (timeBannerTimerRef.current !== null) window.clearTimeout(timeBannerTimerRef.current);
      if (tutorialSuccessTimerRef.current !== null) window.clearTimeout(tutorialSuccessTimerRef.current);
      for (const id of timers) window.clearTimeout(id);
      timers.clear();
      gameAudio.stopMusic();
    };
  }, []);

  useEffect(() => {
    saveProgress(progress);
  }, [progress]);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  useEffect(() => {
    if (screen === 'title' && activeModal.type === 'none') {
      document.body.dataset.state = 'title';
    } else if (
      activeModal.type === 'settings' ||
      activeModal.type === 'map' ||
      activeModal.type === 'challenges' ||
      activeModal.type === 'brief' ||
      activeModal.type === 'shop'
    ) {
      document.body.dataset.state = 'paused';
    } else if (
      activeModal.type === 'win' ||
      activeModal.type === 'lost' ||
      activeModal.type === 'endlessSummary'
    ) {
      document.body.dataset.state = 'gameover';
    } else {
      document.body.dataset.state = 'playing';
    }
    const isSessionActive =
      screen === 'playing' && outcome === 'playing' && (viewMode === 'puzzle' || turnsTaken > 0);
    document.body.dataset.sessionActive = isSessionActive ? '1' : '0';
  }, [screen, activeModal.type, outcome, viewMode, turnsTaken]);

  useEffect(() => {
    if (screen !== 'playing' || viewMode !== 'free_design') {
      freeDesignDirtyRef.current = { hasUnsavedChanges: false, isPlacingOrDragging: false };
    }
  }, [screen, viewMode]);

  const handleFreeDesignDirtyStateChange = useCallback(
    (state: { hasUnsavedChanges: boolean; isPlacingOrDragging: boolean }) => {
      freeDesignDirtyRef.current = {
        hasUnsavedChanges: state.hasUnsavedChanges,
        isPlacingOrDragging: state.isPlacingOrDragging,
      };
    },
    []
  );

  const runWithFreeDesignGuard = useCallback(
    (proceed: () => void) => {
      if (canLeaveFreeDesignDirectly(screen, viewMode, freeDesignDirtyRef.current)) {
        proceed();
        return;
      }
      pendingFreeDesignLeaveActionRef.current = proceed;
      setPendingFreeDesignLeaveOpen(true);
    },
    [screen, viewMode]
  );

  const handleCancelFreeDesignLeave = useCallback(() => {
    pendingFreeDesignLeaveActionRef.current = null;
    setPendingFreeDesignLeaveOpen(false);
  }, []);

  const handleConfirmFreeDesignLeave = useCallback(() => {
    const action = pendingFreeDesignLeaveActionRef.current;
    pendingFreeDesignLeaveActionRef.current = null;
    setPendingFreeDesignLeaveOpen(false);
    freeDesignDirtyRef.current = { hasUnsavedChanges: false, isPlacingOrDragging: false };
    action?.();
  }, []);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, MOTION_DURATIONS.toastMs);
  }, []);

  // Auto-evaluate craftsmanship achievements across all modes & actions
  useEffect(() => {
    const { newlyUnlocked, totalTokens, boostersEarned } =
      evaluateNewlyUnlockedAchievements(progress);
    if (newlyUnlocked.length === 0) return;
    const ids = newlyUnlocked.map((a) => a.id);
    const firstTitle = newlyUnlocked[0].title[lang];
    const boosterKeys = Object.keys(boostersEarned);
    const rewardLabel =
      totalTokens > 0
        ? `+${totalTokens} ${t.tokens}`
        : boosterKeys.length > 0
          ? `+${Object.values(boostersEarned).reduce((s, n) => s + (n ?? 0), 0)} ${
              boosterKeys[0] === 'hammer'
                ? t.hammer
                : boosterKeys[0] === 'paintbrush'
                  ? t.paintbrush
                  : boosterKeys[0] === 'extraMoves'
                    ? t.extraMoves
                    : t.shuffle
            }`
          : '';
    const timers = pendingTimersRef.current;
    const timerId = window.setTimeout(() => {
      timers.delete(timerId);
      setProgress((prev) => unlockAchievements(prev, ids, totalTokens, boostersEarned));
      gameAudio.playMilestoneClaim();
      showToast(rewardLabel ? `★ ${firstTitle} (${rewardLabel})` : `★ ${firstTitle}`);
    }, 80);
    timers.add(timerId);
    return () => {
      window.clearTimeout(timerId);
      timers.delete(timerId);
    };
  }, [progress, lang, showToast, t.extraMoves, t.hammer, t.paintbrush, t.shuffle, t.tokens]);

  const dismissUnlockNotice = useCallback(() => {
    if (unlockNoticeShowTimerRef.current !== null) {
      window.clearTimeout(unlockNoticeShowTimerRef.current);
      unlockNoticeShowTimerRef.current = null;
    }
    if (unlockNoticeDismissTimerRef.current !== null) {
      window.clearTimeout(unlockNoticeDismissTimerRef.current);
      unlockNoticeDismissTimerRef.current = null;
    }
    setPendingUnlockNotice(null);
  }, []);

  // Detect genuine progression unlocks for Free Design furniture and rooms.
  // Skips initial hydration (`prev === null`) and deduplicates against seen IDs.
  useEffect(() => {
    const prev = prevProgressForUnlockRef.current;
    prevProgressForUnlockRef.current = progress;
    if (!prev) return;

    const detected = detectProgressionUnlockTransition(
      prev,
      progress,
      notifiedFurnitureIdsRef.current,
      notifiedFreeRoomIdsRef.current
    );
    const newlyUnlockedRooms = getAvailableFreeHomeMappings(progress).filter(
      (room) => room.freeRoomId && !notifiedFreeRoomIdsRef.current.has(room.freeRoomId)
    );
    const transition = { ...detected, newlyUnlockedRooms,
      hasNewUnlocks: detected.newlyUnlockedFurniture.length > 0 || newlyUnlockedRooms.length > 0 };
    if (!transition.hasNewUnlocks) return;

    if (outcomeRef.current === 'won' && sessionModeRef.current === 'normal') {
      setEarnedAssetIds(transition.newlyUnlockedFurniture.map((item) => item.assetId));
    }

    for (const item of transition.newlyUnlockedFurniture) {
      notifiedFurnitureIdsRef.current.add(item.assetId);
    }
    for (const room of transition.newlyUnlockedRooms) {
      if (room.freeRoomId) notifiedFreeRoomIdsRef.current.add(room.freeRoomId);
    }

    const nextId = `fd-unlock-${unlockNoticeCounterRef.current++}`;
    if (unlockNoticeShowTimerRef.current !== null) {
      window.clearTimeout(unlockNoticeShowTimerRef.current);
    }
    unlockNoticeShowTimerRef.current = window.setTimeout(() => {
      unlockNoticeShowTimerRef.current = null;
      setPendingUnlockNotice((current) => {
        if (!current) {
          return {
            id: nextId,
            newlyUnlockedFurniture: transition.newlyUnlockedFurniture,
            newlyUnlockedRooms: transition.newlyUnlockedRooms,
          };
        }
        const mergedFurnMap = new Map<string, NewlyUnlockedFurnitureItem>();
        for (const f of current.newlyUnlockedFurniture) mergedFurnMap.set(f.assetId, f);
        for (const f of transition.newlyUnlockedFurniture) mergedFurnMap.set(f.assetId, f);
        const mergedRoomMap = new Map<string, FreeRoomMappingEntry>();
        for (const r of current.newlyUnlockedRooms) {
          if (r.freeRoomId) mergedRoomMap.set(r.freeRoomId, r);
        }
        for (const r of transition.newlyUnlockedRooms) {
          if (r.freeRoomId) mergedRoomMap.set(r.freeRoomId, r);
        }
        return {
          id: nextId,
          newlyUnlockedFurniture: Array.from(mergedFurnMap.values()),
          newlyUnlockedRooms: Array.from(mergedRoomMap.values()),
        };
      });

    }, 140);
  }, [progress]);

  // Keep rewards queued while a result, tutorial or other dialog owns the screen.
  useEffect(() => {
    if (!pendingUnlockNotice || screen !== 'playing' || activeModal.type !== 'none' || activeTutorialId) return;
    const timer = window.setTimeout(() => setPendingUnlockNotice(null), 7200);
    unlockNoticeDismissTimerRef.current = timer;
    return () => {
      window.clearTimeout(timer);
      unlockNoticeDismissTimerRef.current = null;
    };
  }, [pendingUnlockNotice, screen, activeModal.type, activeTutorialId]);

  const toggleLanguage = useCallback(() => {
    gameAudio.playUiToggle();
    setProgress((prev) => ({
      ...prev,
      language: prev.language === 'tr' ? 'en' : 'tr',
    }));
  }, []);

  const handleChangeGameMode = useCallback((mode: GameMode) => {
    gameAudio.playUiToggle();
    gameModeRef.current = mode;
    setProgress((prev) => ({
      ...prev,
      preferredMode: mode,
    }));
    if (mode === 'endless') return;
    const targetModeProg = getModeProgress(progressRef.current, mode);
    setActiveLevelIdx(Math.max(0, targetModeProg.currentLevel - 1));
    setActiveModal((prevModal) => {
      if (prevModal.type !== 'brief') return prevModal;
      const maxIdx = Math.max(0, targetModeProg.maxUnlockedLevel - 1);
      if (prevModal.levelIndex > maxIdx) {
        return {
          ...prevModal,
          levelIndex: Math.max(0, Math.min(maxIdx, targetModeProg.currentLevel - 1)),
        };
      }
      return prevModal;
    });
  }, []);

  const launchEndlessRun = useCallback(() => {
    const startBest = progressRef.current.endlessBestScore;
    const startPhase = progressRef.current.endlessStats?.highestPhase ?? 1;
    const startCombo = progressRef.current.endlessBestCombo;
    const emptyObj = createEmptyObjectiveProgress();
    const emptyFrost = createInitialFrost(baseEndlessBoardDef);
    const emptyIvy = createInitialIvy(baseEndlessBoardDef);
    const freshGrid = createInitialGrid(baseEndlessBoardDef);
    const firstChallenge = generateEndlessChallenge({
      phaseConfig: getEndlessPhaseConfig(1),
      obstacles: { frost: 0, crate: 0, chain: 0, stone: 0, ivy: 0, total: 0, distinctTypes: 0 },
    });
    endlessRunStartBestRef.current = startBest;
    endlessRunStartPhaseRef.current = startPhase;
    endlessRunStartComboRef.current = startCombo;
    endlessRecordCueShownRef.current = false;
    endlessComboCueShownRef.current = false;
    endlessRunBestComboRef.current = 0;
    endlessPhaseRef.current = 1;
    endlessMovesSettledRef.current = 0;
    endlessLastWaveTurnRef.current = 0;
    endlessChallengeRef.current = firstChallenge;
    endlessConveyorsRef.current = [];
    endlessPendingScoreBonusRef.current = 0;
    objectiveProgressRef.current = emptyObj;
    frostGridRef.current = emptyFrost;
    ivyGridRef.current = emptyIvy;
    gridRef.current = freshGrid;
    stonesRef.current = [];
    setEndlessConveyors([]);
    setEndlessNumColors(baseEndlessBoardDef.numColors);
    setEndlessRunBestCombo(0);
    setEndlessIsNewRecord(false);
    setEndlessIsNewPhaseRecord(false);
    setEndlessIsNewComboRecord(false);
    setEndlessChallenge(firstChallenge);
    setEndlessRunObstacles(0);
    setEndlessRunChallenges(0);
    setEndlessRunSpecials(0);
    setEndlessRunSpecialCombos(0);
    setEndlessRunMoves(0);
    activeChallengeSpecRef.current = null;
    setActiveChallengeSpec(null);
    setChallengeTokensEarned(0);
    claimedSessionIdRef.current = -1;
    replayTokenEarnedRef.current = false;
    fusionTokenEarnedRef.current = false;
    setLevelSessionId((s) => {
      const next = s + 1;
      levelSessionIdRef.current = next;
      return next;
    });
    setBoardBusy(false);
    setGrid(freshGrid);
    cratesRef.current = [];
    setCrates([]);
    setStones([]);
    setFrostGrid(emptyFrost);
    setIvyGrid(emptyIvy);
    setObjectiveProgress(emptyObj);
    movesLeftRef.current = 0;
    setMovesLeft(0);
    setSecondsLeft(0);
    secondsLeftRef.current = 0;
    levelScoreRef.current = 0;
    setLevelScore(0);
    setStreak(0);
    setChargedElements([]);
    setTokensThisLevel(0);
    setDiscoveredThisLevel([]);
    setEarnedAssetIds([]);
    outcomeRef.current = 'playing';
    setOutcome('playing');
    resetTutorialState();
    setHammerActive(false);
    setPaintbrushActive(false);
    setActiveModal({ type: 'none' });
    setScreen('playing');
    setViewMode('puzzle');
    gameModeRef.current = 'endless';
    sessionModeRef.current = 'endless';
    setSessionMode('endless');
    setProgress((prev) => recordEndlessRunStart({ ...prev, preferredMode: 'endless' }));
  }, [baseEndlessBoardDef, resetTutorialState]);

  const launchLevel = useCallback(
    (idx: number, modeOverride?: GameMode) => {
      const mode = modeOverride ?? gameModeRef.current;
      if (mode === 'endless') {
        launchEndlessRun();
        return;
      }
      const safeIdx = Math.max(0, Math.min(idx, LEVELS.length - 1));
      const lvl = getLevelByIndex(safeIdx);
      const timeDur = getTimeAttackDuration(lvl);
      const initFrost = createInitialFrost(lvl);
      const initIvy = createInitialIvy(lvl);
      const emptyObj = createEmptyObjectiveProgress();
      objectiveProgressRef.current = emptyObj;
      frostGridRef.current = initFrost;
      ivyGridRef.current = initIvy;
      const initCrates = createInitialCrates(
        lvl,
        new Set(progressRef.current.discoveredFurnitureIds),
        mode === 'time_attack'
      );
      activeChallengeSpecRef.current = null;
      currentLevelRef.current = lvl;
      activeBoardDefRef.current = lvl;
      claimedSessionIdRef.current = -1;
      replayTokenEarnedRef.current = false;
      fusionTokenEarnedRef.current = false;
      setActiveChallengeSpec(null);
      setChallengeTokensEarned(0);
      setLevelSessionId((s) => {
        const next = s + 1;
        levelSessionIdRef.current = next;
        return next;
      });
      setBoardBusy(false);
      setActiveLevelIdx(safeIdx);
      setGrid(createInitialGrid(lvl));
      cratesRef.current = initCrates;
      setCrates(initCrates);
      setStones(createInitialStones(lvl));
      setFrostGrid(initFrost);
      setIvyGrid(initIvy);
      setObjectiveProgress(emptyObj);
      movesLeftRef.current = lvl.moves;
      setMovesLeft(lvl.moves);
      setTurnsTaken(0);
      setSecondsLeft(timeDur);
      secondsLeftRef.current = timeDur;
      levelScoreRef.current = 0;
      setLevelScore(0);
      setStreak(0);
      setChargedElements([]);
      setTokensThisLevel(0);
      setDiscoveredThisLevel([]);
      setEarnedAssetIds([]);
      outcomeRef.current = 'playing';
      setOutcome('playing');
      resetTutorialState();
      setHammerActive(false);
      setPaintbrushActive(false);
      setActiveModal({ type: 'none' });
      setScreen('playing');
      setViewMode('puzzle');
      sessionModeRef.current = mode;
      setSessionMode(mode);
      setProgress((prev) => recordModeLevelLaunch(prev, mode, safeIdx + 1));
      if (lvl.isBoss) {
        gameAudio.playBossFanfare();
      }
    },
    [launchEndlessRun, resetTutorialState]
  );

  const launchChallengeLevel = useCallback((spec: ChallengeSpec) => {
    const lvl =
      spec.kind === 'daily'
        ? spec.daily.level
        : spec.kind === 'weekly'
          ? spec.stage.level
          : spec.bonus.level;
    const initFrost = createInitialFrost(lvl);
    const initIvy = createInitialIvy(lvl);
    const emptyObj = createEmptyObjectiveProgress();
    objectiveProgressRef.current = emptyObj;
    frostGridRef.current = initFrost;
    ivyGridRef.current = initIvy;
    sessionModeRef.current = spec.kind;
    setSessionMode(spec.kind);
    activeChallengeSpecRef.current = spec;
    activeBoardDefRef.current = lvl;
    claimedSessionIdRef.current = -1;
    replayTokenEarnedRef.current = false;
    fusionTokenEarnedRef.current = false;
    setActiveChallengeSpec(spec);
    setChallengeTokensEarned(0);
    setLevelSessionId((s) => {
      const next = s + 1;
      levelSessionIdRef.current = next;
      return next;
    });
    setBoardBusy(false);
    setGrid(createInitialGrid(lvl));
    cratesRef.current = [];
    setCrates([]);
    setStones(createInitialStones(lvl));
    setFrostGrid(initFrost);
    setIvyGrid(initIvy);
    setObjectiveProgress(emptyObj);
    movesLeftRef.current = lvl.moves;
    setMovesLeft(lvl.moves);
    setTurnsTaken(0);
    setSecondsLeft(0);
    secondsLeftRef.current = 0;
    levelScoreRef.current = 0;
    setLevelScore(0);
    setStreak(0);
    setChargedElements([]);
    setTokensThisLevel(0);
    setDiscoveredThisLevel([]);
    setEarnedAssetIds([]);
    outcomeRef.current = 'playing';
    setOutcome('playing');
    resetTutorialState();
    setHammerActive(false);
    setPaintbrushActive(false);
    setActiveModal({ type: 'none' });
    setScreen('playing');
    setViewMode('puzzle');
    if (lvl.isBoss) {
      gameAudio.playBossFanfare();
    } else {
      gameAudio.playUiToggle();
    }
  }, [resetTutorialState]);

  const handleClaimMilestone = useCallback(
    (milestone: StarMilestoneDef) => {
      if (progressRef.current.claimedMilestoneIds.includes(milestone.id)) return;
      gameAudio.playMilestoneClaim();
      setProgress((prev) =>
        claimMilestoneReward(
          prev,
          milestone.id,
          milestone.rewardTokens,
          milestone.rewardBooster
        )
      );
      showToast(`★ ${milestone.title[lang]} (+${milestone.rewardTokens} ${t.tokens})`);
    },
    [lang, showToast, t.tokens]
  );

  const todayDateKey = useMemo(() => getUtcDateKey(), []);
  const yesterdayDateKey = useMemo(() => {
    const d = new Date(`${todayDateKey}T00:00:00Z`);
    d.setUTCDate(d.getUTCDate() - 1);
    return d.toISOString().slice(0, 10);
  }, [todayDateKey]);

  const handleClaimLoginReward = useCallback(() => {
    const res = claimDailyLoginReward(progressRef.current, todayDateKey, yesterdayDateKey);
    if (!res.claimed) return;
    gameAudio.playMilestoneClaim();
    setProgress((prev) => {
      const next = claimDailyLoginReward(prev, todayDateKey, yesterdayDateKey);
      return next.claimed ? next.progress : prev;
    });
    const tokenPart = res.reward.tokens > 0 ? `+${res.reward.tokens} ${t.tokens}` : '';
    const boosterPart = res.reward.booster
      ? res.reward.booster === 'extraMoves'
        ? t.extraMoves
        : `+1 ${
            res.reward.booster === 'hammer'
              ? t.hammer
              : res.reward.booster === 'paintbrush'
                ? t.paintbrush
                : t.shuffle
          }`
      : '';
    const rewardSummary = [tokenPart, boosterPart].filter(Boolean).join(' · ');
    showToast(`${formatStr(t.loginClaimedToast, { n: res.dayNumber })} (${rewardSummary})`);
  }, [showToast, t.extraMoves, t.hammer, t.loginClaimedToast, t.paintbrush, t.shuffle, t.tokens, todayDateKey, yesterdayDateKey]);

  const openLevelBrief = useCallback((idx: number, returnTo: 'map' | 'none' = 'none') => {
    gameAudio.playUiToggle();
    if (gameModeRef.current === 'endless') {
      gameModeRef.current = 'normal';
      setProgress((prev) => ({ ...prev, preferredMode: 'normal' }));
    }
    const safeIdx = Math.max(0, Math.min(idx, LEVELS.length - 1));
    setActiveModal({ type: 'brief', levelIndex: safeIdx, returnTo });
  }, []);

  const handleStartFromMenu = useCallback(() => {
    gameAudio.playUiToggle();
    (document.activeElement as HTMLElement | null)?.blur?.();
    if (gameModeRef.current === 'endless') {
      launchEndlessRun();
      return;
    }
    const targetIdx = Math.max(0, activeModeProgress.currentLevel - 1);
    launchLevel(targetIdx);
  }, [activeModeProgress.currentLevel, launchEndlessRun, launchLevel]);

  const finalizeWin = useCallback(
    (
      finalCrates: CrateState[],
      finalMoves: number,
      scoreAtFinish: number,
      finalTimeLeft = secondsLeftRef.current
    ) => {
      if (
        outcomeRef.current !== 'playing' ||
        claimedSessionIdRef.current === levelSessionIdRef.current
      ) {
        return;
      }
      const activeSession = sessionModeRef.current;
      if (activeSession === 'endless') return;
      outcomeRef.current = 'won';
      claimedSessionIdRef.current = levelSessionIdRef.current;

      const boardDef = activeBoardDefRef.current;
      const lvlDef = currentLevelRef.current;
      const spec = activeChallengeSpecRef.current;

      const rawScore = Number.isFinite(scoreAtFinish) ? scoreAtFinish : 0;
      const bonusPoints =
        activeSession === 'time_attack'
          ? Math.max(0, Number.isFinite(finalTimeLeft) ? finalTimeLeft : 0) * 60
          : Math.max(0, Number.isFinite(finalMoves) ? finalMoves : 0) * 120;
      const finalLevelScore = Math.max(0, Math.round(rawScore + bonusPoints));
      const computedStars = calculateStars(finalLevelScore, boardDef.starThresholds);
      const earnedStars = Math.max(
        1,
        Math.min(3, Number.isFinite(computedStars) ? computedStars : 1)
      );
      levelScoreRef.current = finalLevelScore;
      setLevelScore(finalLevelScore);
      setOutcome('won');
      setActiveModal({ type: 'win' });
      gameAudio.playLevelWin();

      // Strictly isolate challenge modes (Daily/Weekly/Bonus) from campaign progress & furniture
      if (activeSession === 'daily' && spec?.kind === 'daily') {
        const d = spec.daily;
        const alreadyToday = progressRef.current.dailyChallenge.completedDates.includes(d.dateKey);
        setChallengeTokensEarned(alreadyToday ? 0 : d.rewardTokens);
        setProgress((prev) => {
          const { progress: nextP } = recordDailyChallengeWin(prev, {
            dateKey: d.dateKey,
            yesterdayKey: d.yesterdayKey,
            score: finalLevelScore,
            rewardTokens: d.rewardTokens,
            rewardBooster: d.rewardBooster,
          });
          return nextP;
        });
        return;
      }

      if (activeSession === 'weekly' && spec?.kind === 'weekly') {
        const st = spec.stage;
        const weekKey = getIsoWeekKey();
        const prevWeekly =
          progressRef.current.weeklyChallenge.weekKey === weekKey
            ? progressRef.current.weeklyChallenge
            : null;
        const prevCompleted = prevWeekly ? prevWeekly.completedStages.includes(st.stageIndex) : false;
        const willCompleteAllFive =
          !prevCompleted &&
          prevWeekly !== null &&
          prevWeekly.completedStages.length === 4 &&
          !prevWeekly.grandRewardClaimed;
        const gained =
          (prevCompleted ? 0 : st.rewardTokens) +
          (willCompleteAllFive ? WEEKLY_GRAND_REWARD_TOKENS : 0);
        setChallengeTokensEarned(gained);
        setProgress((prev) => {
          const { progress: nextP } = recordWeeklyStageWin(prev, {
            weekKey,
            stageIndex: st.stageIndex,
            score: finalLevelScore,
            stageRewardTokens: st.rewardTokens,
            grandRewardTokens: WEEKLY_GRAND_REWARD_TOKENS,
          });
          return nextP;
        });
        return;
      }

      if (activeSession === 'bonus' && spec?.kind === 'bonus') {
        const b = spec.bonus;
        const isFirst = !progressRef.current.bonusLevelsCompleted.includes(b.bonusId);
        setChallengeTokensEarned(isFirst ? b.rewardTokens : 0);
        setProgress((prev) => {
          const { progress: nextP } = recordBonusLevelWin(prev, {
            bonusId: b.bonusId,
            score: finalLevelScore,
            rewardTokens: b.rewardTokens,
            rewardBooster: b.rewardBooster,
          });
          return nextP;
        });
        return;
      }

      // Strictly isolate furniture unlocking to Normal mode only
      const campaignMode: GameMode = activeSession === 'time_attack' ? 'time_attack' : 'normal';
      const newIds =
        campaignMode === 'normal'
          ? finalCrates.filter((c) => !c.isReplayToken).map((c) => c.furnitureId)
          : [];
      if (newIds.length > 0) {
        setDiscoveredThisLevel((prev) => Array.from(new Set([...prev, ...newIds])));
      }
      setChallengeTokensEarned(0);

      setProgress((prev) => {
        const nextP = recordModeLevelWin(prev, campaignMode, {
          levelId: lvlDef.id,
          finalLevelScore,
          bonusPoints,
          earnedStars,
          discoveredFurnitureIds: newIds,
        });
        saveProgress(nextP);
        return nextP;
      });
    },
    []
  );

  // Zamana Karşı (Time Attack) 1s countdown loop
  useEffect(() => {
    if (
      screen !== 'playing' ||
      viewMode !== 'puzzle' ||
      sessionMode !== 'time_attack' ||
      activeModal.type !== 'none' ||
      outcome !== 'playing'
    ) {
      return;
    }
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        const next = Math.max(0, prev - 1);
        secondsLeftRef.current = next;
        return next;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [screen, viewMode, sessionMode, activeModal.type, outcome]);

  // Evaluate Time Attack when clock reaches 0
  useEffect(() => {
    if (
      screen !== 'playing' ||
      viewMode !== 'puzzle' ||
      sessionMode !== 'time_attack' ||
      activeModal.type !== 'none' ||
      outcome !== 'playing'
    ) {
      return;
    }
    if (secondsLeft <= 0) {
      const nextOutcome = checkTimeAttackOutcome(
        0,
        crates,
        activeBoardDef.starThresholds,
        levelScoreRef.current,
        {
          objectives: activeBoardDef.objectives,
          progress: objectiveProgressRef.current,
          ivyRemaining: countIvyCells(ivyGridRef.current),
        }
      );
      if (nextOutcome === 'won') {
        finalizeWin(crates, movesLeft, levelScoreRef.current, 0);
      } else {
        outcomeRef.current = 'lost';
        setOutcome('lost');
        setActiveModal({ type: 'lost' });
        gameAudio.playOutOfMoves();
      }
    }
  }, [
    secondsLeft,
    screen,
    viewMode,
    sessionMode,
    activeModal.type,
    outcome,
    crates,
    activeBoardDef.starThresholds,
    activeBoardDef.objectives,
    movesLeft,
    finalizeWin,
  ]);

  // Safety net: in move-limited modes, resolve win/loss if moves hit 0 while the board is idle
  useEffect(() => {
    if (
      screen !== 'playing' ||
      viewMode !== 'puzzle' ||
      sessionMode === 'time_attack' ||
      sessionMode === 'endless' ||
      activeModal.type !== 'none' ||
      outcome !== 'playing' ||
      boardBusy ||
      movesLeft > 0
    ) {
      return;
    }
    const nextOutcome = checkLevelOutcome(
      0,
      crates,
      activeBoardDef.starThresholds,
      levelScoreRef.current,
      {
        objectives: activeBoardDef.objectives,
        progress: objectiveProgressRef.current,
        ivyRemaining: countIvyCells(ivyGridRef.current),
      }
    );
    if (nextOutcome === 'won') {
      finalizeWin(crates, 0, levelScoreRef.current, 0);
    } else if (nextOutcome === 'lost') {
      outcomeRef.current = 'lost';
      setOutcome('lost');
      setActiveModal({ type: 'lost' });
      gameAudio.playOutOfMoves();
    }
  }, [
    movesLeft,
    boardBusy,
    screen,
    viewMode,
    sessionMode,
    activeModal.type,
    outcome,
    crates,
    activeBoardDef.starThresholds,
    activeBoardDef.objectives,
    finalizeWin,
  ]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        screen === 'title' &&
        activeModal.type === 'none' &&
        (e.key === 'Enter' || e.key === ' ')
      ) {
        e.preventDefault();
        handleStartFromMenu();
        return;
      }
      if (e.key.toLowerCase() === 'm') {
        setProgress((prev) => {
          const anyAudioOn = prev.musicVolume > 0 || prev.sfxVolume > 0;
          if (anyAudioOn) {
            if (prev.musicVolume > 0) lastAudioVolumesRef.current.music = prev.musicVolume;
            if (prev.sfxVolume > 0) lastAudioVolumesRef.current.sfx = prev.sfxVolume;
            return {
              ...prev,
              musicVolume: 0,
              sfxVolume: 0,
              muted: true,
              musicEnabled: false,
            };
          }
          const restoredMusic = lastAudioVolumesRef.current.music || 100;
          const restoredSfx = lastAudioVolumesRef.current.sfx || 100;
          return {
            ...prev,
            musicVolume: restoredMusic,
            sfxVolume: restoredSfx,
            muted: false,
            musicEnabled: restoredMusic > 0,
          };
        });
        return;
      }
      if (e.key === 'Escape') {
        if (pendingFreeDesignLeaveOpen) {
          handleCancelFreeDesignLeave();
        } else if (showMechanicGuide) {
          setShowMechanicGuide(false);
        } else if (activeTutorialId) {
          dismissTutorial();
                } else if (hammerActive) {
          setHammerActive(false);
        } else if (paintbrushActive) {
          setPaintbrushActive(false);
        } else if (activeModal.type === 'brief') {
          setActiveModal(activeModal.returnTo === 'map' ? { type: 'map' } : { type: 'none' });
        } else if (activeModal.type === 'shop' || activeModal.type === 'settings') {
          setActiveModal(activeModal.returnTo === 'map' ? { type: 'map' } : { type: 'none' });
        } else if (
          activeModal.type === 'map' ||
          activeModal.type === 'challenges' ||
          activeModal.type === 'loginCalendar'
        ) {
          setActiveModal({ type: 'none' });
        } else if (
          screen === 'playing' &&
          viewMode !== 'free_design' &&
          activeModal.type === 'none' &&
          outcome === 'playing'
        ) {
          setActiveModal({ type: 'settings' });
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    screen,
    viewMode,
    handleStartFromMenu,
    pendingFreeDesignLeaveOpen,
    handleCancelFreeDesignLeave,
    activeTutorialId,
    dismissTutorial,
    showMechanicGuide,
    hammerActive,
    paintbrushActive,
    activeModal,
    outcome,
  ]);

  const discoveredSet = useMemo(
    () => new Set(progress.discoveredFurnitureIds),
    [progress.discoveredFurnitureIds]
  );

  const unplacedCount = pendingUnlockNotice?.newlyUnlockedFurniture.length ?? 0;

  const totalStarsEarned = useMemo(
    () => countModeEarnedStars(activeModeProgress.stars),
    [activeModeProgress.stars]
  );
  const maxTotalStars = MAX_MODE_STARS;

  const foundInLevelCount = crates.filter((c) => c.opened).length;
  const totalInLevelCount = crates.length;
  const currentStars = calculateStars(levelScore, activeBoardDef.starThresholds);
  const streakMultiplier = calculateStreakMultiplier(streak);
  const currentIvyRemaining = useMemo(() => countIvyCells(ivyGrid), [ivyGrid]);
  const canClaimWin =
    sessionMode !== 'endless' &&
    outcome === 'playing' &&
    canClaimEarlyWin(levelScore, activeBoardDef.starThresholds, {
      objectives: activeBoardDef.objectives,
      progress: objectiveProgress,
      ivyRemaining: currentIvyRemaining,
    }) &&
    (sessionMode === 'time_attack' ? secondsLeft > 0 : movesLeft > 0);

  const getEndlessObstacleLabel = useCallback(
    (type: EndlessObstacleType): string => {
      switch (type) {
        case 'frost':
          return t.endlessObsFrost;
        case 'crate':
          return t.endlessObsCrate;
        case 'chain':
          return t.endlessObsChain;
        case 'stone':
          return t.endlessObsStone;
        case 'ivy':
          return t.endlessObsIvy;
        case 'conveyor':
          return t.endlessObsConveyor;
      }
    },
    [
      t.endlessObsChain,
      t.endlessObsConveyor,
      t.endlessObsCrate,
      t.endlessObsFrost,
      t.endlessObsIvy,
      t.endlessObsStone,
    ]
  );

  const applyEndlessBonusAndRecord = useCallback(
    (bonusPoints: number) => {
      if (bonusPoints <= 0) return;
      const nextRunScore = levelScoreRef.current + bonusPoints;
      levelScoreRef.current = nextRunScore;
      setLevelScore(nextRunScore);
      const beatPrior = nextRunScore > 0 && nextRunScore > progressRef.current.endlessBestScore;
      if (beatPrior) {
        setEndlessIsNewRecord(true);
        if (!endlessRecordCueShownRef.current && endlessRunStartBestRef.current > 0) {
          endlessRecordCueShownRef.current = true;
          showToast(`★ ${t.endlessNewRecord}`);
        }
      }
      setProgress((prev) =>
        updateEndlessRecord(prev, nextRunScore, endlessRunBestComboRef.current)
      );
    },
    [showToast, t.endlessNewRecord]
  );

  const handleCycleEndlessChallenge = useCallback(() => {
    if (sessionModeRef.current !== 'endless') return;
    gameAudio.playUiToggle();
    const phaseCfg = getEndlessPhaseInfo(levelScoreRef.current);
    const obsCounts = countEndlessObstacles({
      grid: gridRef.current,
      crates: cratesRef.current,
      stones: stonesRef.current,
      frostGrid: frostGridRef.current,
      ivyGrid: ivyGridRef.current,
      conveyors: endlessConveyorsRef.current,
    });
    const nextChal = generateEndlessChallenge({
      phaseConfig: phaseCfg,
      obstacles: obsCounts,
      excludeKind: endlessChallengeRef.current?.kind,
    });
    endlessChallengeRef.current = nextChal;
    setEndlessChallenge(nextChal);
  }, []);

  const handleWaveStats = useCallback(
    (delta: WaveStatsDelta) => {
      const prevObj = objectiveProgressRef.current;
      const nextColorCounts = { ...prevObj.colorCounts };
      if (delta.colorCounts) {
        for (const [k, v] of Object.entries(delta.colorCounts)) {
          const ck = k as keyof typeof nextColorCounts;
          nextColorCounts[ck] = (nextColorCounts[ck] ?? 0) + (v ?? 0);
        }
      }
      const nextObj: LevelObjectiveProgress = {
        score: levelScoreRef.current,
        cratesOpened: prevObj.cratesOpened + (delta.cratesOpened ?? 0),
        frostCleared: prevObj.frostCleared + (delta.frostCleared ?? 0),
        ivyCleared: prevObj.ivyCleared + (delta.ivyCleared ?? 0),
        stonesCleared: prevObj.stonesCleared + (delta.stonesCleared ?? 0),
        chainsBroken: prevObj.chainsBroken + (delta.chainsBroken ?? 0),
        delivered: prevObj.delivered + (delta.deliveriesCompleted ?? 0),
        specialsCreated: prevObj.specialsCreated + (delta.specialsCreated ?? 0),
        colorCounts: nextColorCounts,
      };
      objectiveProgressRef.current = nextObj;
      setObjectiveProgress(nextObj);

      const isEndless = sessionModeRef.current === 'endless';
      const obstaclesClearedWave =
        (delta.frostCleared ?? 0) +
        (delta.cratesOpened ?? 0) +
        (delta.chainsBroken ?? 0) +
        (delta.stonesCleared ?? 0) +
        (delta.ivyCleared ?? 0);

      let extraChallengeCompleted = 0;
      if (isEndless) {
        const phaseCfg = getEndlessPhaseInfo(levelScoreRef.current);
        const endlessBonus = calculateEndlessBonusPoints({
          phaseConfig: phaseCfg,
          specialsCreated: delta.specialsCreated,
          specialCombos: delta.specialCombos,
          frostCleared: delta.frostCleared,
          chainsBroken: delta.chainsBroken,
          ivyCleared: delta.ivyCleared,
        });
        const pendingScoreDelta = endlessPendingScoreBonusRef.current;
        endlessPendingScoreBonusRef.current = 0;

        if (endlessBonus > 0) {
          applyEndlessBonusAndRecord(endlessBonus);
        }

        const chalStep = advanceEndlessChallenge(endlessChallengeRef.current, {
          tilesCleared: delta.tilesCleared,
          specialsCreated: delta.specialsCreated,
          maxComboDepth: delta.comboDepth,
          comboSteps: (delta.comboDepth ?? 0) >= 2 ? 1 : 0,
          specialCombos: delta.specialCombos,
          scoreEarned: pendingScoreDelta + endlessBonus,
          frostCleared: delta.frostCleared,
          cratesOpened: delta.cratesOpened,
          chainsBroken: delta.chainsBroken,
          stonesCleared: delta.stonesCleared,
          ivyCleared: delta.ivyCleared,
        });
        if (chalStep.justCompleted && chalStep.rewardBonus > 0) {
          extraChallengeCompleted = 1;
          setEndlessRunChallenges((n) => n + 1);
          applyEndlessBonusAndRecord(chalStep.rewardBonus);
          showToast(
            `★ ${formatStr(t.endlessChallengeDoneToast, {
              pts: chalStep.rewardBonus.toLocaleString(lang === 'tr' ? 'tr-TR' : 'en-US'),
            })}`
          );
          const obsCounts = countEndlessObstacles({
            grid: gridRef.current,
            crates: cratesRef.current,
            stones: stonesRef.current,
            frostGrid: frostGridRef.current,
            ivyGrid: ivyGridRef.current,
            conveyors: endlessConveyorsRef.current,
          });
          const nextChal = generateEndlessChallenge({
            phaseConfig: getEndlessPhaseInfo(levelScoreRef.current),
            obstacles: obsCounts,
            excludeKind: endlessChallengeRef.current?.kind,
          });
          endlessChallengeRef.current = nextChal;
          setEndlessChallenge(nextChal);
        } else if (chalStep.next !== endlessChallengeRef.current) {
          endlessChallengeRef.current = chalStep.next;
          setEndlessChallenge(chalStep.next);
        }

        if (obstaclesClearedWave > 0) {
          setEndlessRunObstacles((n) => n + obstaclesClearedWave);
        }
        if ((delta.specialsCreated ?? 0) > 0) {
          setEndlessRunSpecials((n) => n + (delta.specialsCreated ?? 0));
        }
        if ((delta.specialCombos ?? 0) > 0) {
          setEndlessRunSpecialCombos((n) => n + (delta.specialCombos ?? 0));
        }
      }

      setProgress((prev) => {
        let next = recordLifetimeDelta(prev, {
          matchesMade: delta.matchesMade,
          bombsTriggered: delta.bombsTriggered,
          rainbowsTriggered: delta.rainbowsTriggered,
          specialCombos: delta.specialCombos,
          frostCleared: delta.frostCleared,
          ivyCleared: delta.ivyCleared,
          deliveriesCompleted: delta.deliveriesCompleted,
          stonesCleared: delta.stonesCleared,
          chainsBroken: delta.chainsBroken,
          cratesOpened: delta.cratesOpened,
        });
        if (isEndless) {
          next = updateEndlessStats(next, {
            phase: endlessPhaseRef.current,
            obstaclesClearedDelta: obstaclesClearedWave,
            challengesCompletedDelta: extraChallengeCompleted,
            specialsCreatedDelta: delta.specialsCreated,
            specialCombosDelta: delta.specialCombos,
          });
        }
        return next;
      });
    },
    [applyEndlessBonusAndRecord, lang, showToast, t.endlessChallengeDoneToast]
  );

  const handleFurnitureDiscovered = useCallback(
    (furnitureId: string, isReplayToken: boolean, originRect: DOMRect) => {
      // Strictly ignore furniture unlocking during Endless or Challenge modes
      const activeSession = sessionModeRef.current;
      if (
        activeSession === 'endless' ||
        activeSession === 'daily' ||
        activeSession === 'weekly' ||
        activeSession === 'bonus'
      ) {
        return;
      }
      // Never unlock or mutate Normal-mode furniture during Time Attack
      const effectiveReplayToken = isReplayToken || activeSession === 'time_attack';
      if (effectiveReplayToken) {
        if (!replayTokenEarnedRef.current) {
          replayTokenEarnedRef.current = true;
          setTokensThisLevel((n) => n + 1);
          setProgress((prev) => ({
            ...prev,
            blueprintTokens: prev.blueprintTokens + 1,
          }));
        }
      } else {
        setDiscoveredThisLevel((prev) =>
          prev.includes(furnitureId) ? prev : [...prev, furnitureId]
        );
        setProgress((prev) => {
          if (prev.discoveredFurnitureIds.includes(furnitureId)) return prev;
          return {
            ...prev,
            discoveredFurnitureIds: [...prev.discoveredFurnitureIds, furnitureId],
          };
        });
      }

      const homeRect = homeBtnRef.current?.getBoundingClientRect();
      const startX = originRect.left + originRect.width / 2;
      const startY = originRect.top + originRect.height / 2;
      const endX = homeRect ? homeRect.left + homeRect.width / 2 : startX + 80;
      const endY = homeRect ? homeRect.top + homeRect.height / 2 : window.innerHeight - 40;
      const id = flyIdCounter++;
      setFlyingTokens((prev) => [
        ...prev,
        {
          id,
          furnitureId,
          isReplayToken: effectiveReplayToken,
          startX,
          startY,
          dx: endX - startX,
          dy: endY - startY,
        },
      ]);
      scheduleAppTimeout(() => {
        setFlyingTokens((prev) => prev.filter((tok) => tok.id !== id));
      }, 800);
    },
    [scheduleAppTimeout]
  );

  const handleScoreAdd = useCallback(
    (points: number) => {
      const nextRunScore = levelScoreRef.current + points;
      levelScoreRef.current = nextRunScore;
      setLevelScore(nextRunScore);

      if (sessionModeRef.current === 'endless') {
        endlessPendingScoreBonusRef.current += points;
        const beatPrior =
          nextRunScore > 0 && nextRunScore > progressRef.current.endlessBestScore;
        if (beatPrior) {
          setEndlessIsNewRecord(true);
          if (!endlessRecordCueShownRef.current && endlessRunStartBestRef.current > 0) {
            endlessRecordCueShownRef.current = true;
            showToast(`★ ${t.endlessNewRecord}`);
          }
        }
        setProgress((prev) => updateEndlessRecord(prev, nextRunScore, endlessRunBestComboRef.current));
        return;
      }

      setProgress((prev) => {
        const nextScore = prev.score + points;
        return {
          ...prev,
          score: nextScore,
          highScore: Math.max(prev.highScore, nextScore),
        };
      });
    },
    [showToast, t.endlessNewRecord]
  );

  const handleStreakChange = useCallback(
    (hadMatch: boolean) => {
      setStreak((prev) => {
        const next = hadMatch ? prev + 1 : 0;
        if (sessionModeRef.current === 'endless' && next > endlessRunBestComboRef.current) {
          endlessRunBestComboRef.current = next;
          setEndlessRunBestCombo(next);
          if (next > endlessRunStartComboRef.current && endlessRunStartComboRef.current > 0) {
            setEndlessIsNewComboRecord(true);
            if (!endlessComboCueShownRef.current) {
              endlessComboCueShownRef.current = true;
              showToast(`🔥 ${t.endlessNewComboRecord} (${next}×)`);
            }
          }
          setProgress((p) => updateEndlessRecord(p, levelScoreRef.current, next));
        }
        return next;
      });
    },
    [showToast, t.endlessNewComboRecord]
  );

  const handleFusionChestBurst = useCallback(() => {
    if (sessionModeRef.current === 'endless' || fusionTokenEarnedRef.current) {
      showToast(t.elementalFusionBanner);
      return;
    }
    fusionTokenEarnedRef.current = true;
    setTokensThisLevel((n) => n + 1);
    setProgress((prev) => ({
      ...prev,
      blueprintTokens: prev.blueprintTokens + 1,
    }));
    showToast(`${t.elementalFusionBanner} +1 ${t.tokens}`);
  }, [showToast, t.elementalFusionBanner, t.tokens]);

  const handleTimeBonus = useCallback((bonusSec: number) => {
    if (bonusSec <= 0) return;
    setSecondsLeft((prev) => {
      const next = prev + bonusSec;
      secondsLeftRef.current = next;
      return next;
    });
    setTimeBonusBanner(bonusSec);
    if (timeBannerTimerRef.current) window.clearTimeout(timeBannerTimerRef.current);
    timeBannerTimerRef.current = window.setTimeout(() => {
      setTimeBonusBanner(null);
    }, 850);
  }, []);

  const handleTurnSettled = useCallback(
    (finalCrates: CrateState[], finalMoves: number) => {
      if (outcomeRef.current !== 'playing') return;
      const activeSession = sessionModeRef.current;
      if (activeSession === 'endless') {
        checkEndlessOutcome();
        const turnsNow = endlessMovesSettledRef.current + 1;
        endlessMovesSettledRef.current = turnsNow;
        setEndlessRunMoves(turnsNow);

        const nextPhaseCfg = getEndlessPhaseInfo(levelScoreRef.current);
        const prevPhase = endlessPhaseRef.current;
        const enteredNewPhase = nextPhaseCfg.phase > prevPhase;
        const waveDue =
          nextPhaseCfg.waveEveryTurns > 0 &&
          turnsNow - endlessLastWaveTurnRef.current >= nextPhaseCfg.waveEveryTurns;

        if (enteredNewPhase || waveDue) {
          const snapshotBefore = {
            grid: gridRef.current,
            crates: cratesRef.current,
            stones: stonesRef.current,
            frostGrid: frostGridRef.current,
            ivyGrid: ivyGridRef.current,
            conveyors: endlessConveyorsRef.current,
          };
          const waveRes = applyEndlessObstacleWave({
            snapshot: snapshotBefore,
            phaseConfig: nextPhaseCfg,
            forcedTypes: enteredNewPhase ? nextPhaseCfg.newlyIntroducedObstacles : undefined,
          });
          if (waveRes.spawned.length > 0 || waveRes.conveyorsChanged) {
            endlessLastWaveTurnRef.current = turnsNow;
            if (waveRes.snapshot.grid !== snapshotBefore.grid) {
              gridRef.current = waveRes.snapshot.grid;
              setGrid(waveRes.snapshot.grid);
            }
            if (waveRes.snapshot.crates !== snapshotBefore.crates) {
              cratesRef.current = waveRes.snapshot.crates;
              setCrates(waveRes.snapshot.crates);
            }
            if (waveRes.snapshot.stones !== snapshotBefore.stones) {
              stonesRef.current = waveRes.snapshot.stones;
              setStones(waveRes.snapshot.stones);
            }
            if (waveRes.snapshot.frostGrid !== snapshotBefore.frostGrid) {
              frostGridRef.current = waveRes.snapshot.frostGrid;
              setFrostGrid(waveRes.snapshot.frostGrid);
            }
            if (waveRes.snapshot.ivyGrid !== snapshotBefore.ivyGrid) {
              ivyGridRef.current = waveRes.snapshot.ivyGrid;
              setIvyGrid(waveRes.snapshot.ivyGrid);
            }
            if (waveRes.conveyorsChanged) {
              endlessConveyorsRef.current = waveRes.snapshot.conveyors;
              setEndlessConveyors(waveRes.snapshot.conveyors);
            }
          }
          if (enteredNewPhase) {
            endlessPhaseRef.current = nextPhaseCfg.phase;
            setEndlessNumColors(nextPhaseCfg.numColors);
            if (nextPhaseCfg.phase > endlessRunStartPhaseRef.current) {
              setEndlessIsNewPhaseRecord(true);
            }
            const firstNewObs = nextPhaseCfg.newlyIntroducedObstacles[0];
            const phaseMsg = formatStr(t.endlessPhaseUpToast, {
              n: nextPhaseCfg.phase,
              name: t[nextPhaseCfg.labelKey],
            });
            showToast(
              firstNewObs
                ? `${phaseMsg} · ${formatStr(t.endlessNewObstacleToast, {
                    name: getEndlessObstacleLabel(firstNewObs),
                  })}`
                : phaseMsg
            );
          }
        }

        setProgress((prev) =>
          updateEndlessStats(prev, {
            phase: endlessPhaseRef.current,
            runMoves: turnsNow,
          })
        );
        return;
      }
      const liveScore = levelScoreRef.current;
      const objCtx = {
        objectives: activeBoardDef.objectives,
        progress: objectiveProgressRef.current,
        ivyRemaining: countIvyCells(ivyGridRef.current),
      };
      const nextOutcome =
        activeSession === 'time_attack'
          ? checkTimeAttackOutcome(
              secondsLeftRef.current,
              finalCrates,
              activeBoardDef.starThresholds,
              liveScore,
              objCtx
            )
          : checkLevelOutcome(finalMoves, finalCrates, activeBoardDef.starThresholds, liveScore, objCtx);

      if (nextOutcome === 'won') {
        finalizeWin(finalCrates, finalMoves, liveScore, secondsLeftRef.current);
      } else if (nextOutcome === 'lost') {
        outcomeRef.current = 'lost';
        setOutcome('lost');
        setActiveModal({ type: 'lost' });
        gameAudio.playOutOfMoves();
      }
    },
    [
      activeBoardDef.objectives,
      activeBoardDef.starThresholds,
      finalizeWin,
      getEndlessObstacleLabel,
      showToast,
      t,
    ]
  );

  // Boosters
  const handleToggleHammer = useCallback(() => {
    if (outcome !== 'playing') return;
    if (progress.boosters.hammer <= 0) {
      gameAudio.playInvalid();
      showToast(t.noHammer);
      return;
    }
    gameAudio.playUiToggle();
    setPaintbrushActive(false);
    setHammerActive((prev) => !prev);
  }, [outcome, progress.boosters.hammer, showToast, t.noHammer]);

  const handleTogglePaintbrush = useCallback(() => {
    if (outcome !== 'playing') return;
    if (progress.boosters.paintbrush <= 0) {
      gameAudio.playInvalid();
      showToast(t.noPaintbrush);
      return;
    }
    gameAudio.playUiToggle();
    setHammerActive(false);
    setPaintbrushActive((prev) => !prev);
  }, [outcome, progress.boosters.paintbrush, showToast, t.noPaintbrush]);

  const handleUseExtraMovesOrTime = useCallback(() => {
    if (sessionModeRef.current === 'endless') {
      showToast(t.endlessBoosterUnused);
      return;
    }
    if (progress.boosters.extraMoves <= 0) {
      gameAudio.playInvalid();
      showToast(t.noExtraMoves);
      return;
    }
    gameAudio.playBooster();
    setProgress((prev) => ({
      ...prev,
      boosters: { ...prev.boosters, extraMoves: Math.max(0, prev.boosters.extraMoves - 1) },
    }));
    if (sessionModeRef.current === 'time_attack') {
      setSecondsLeft((s) => {
        const next = s + 10;
        secondsLeftRef.current = next;
        return next;
      });
      showToast(t.extraTimeAdded);
    } else {
      setMovesLeft((m) => {
        const next = m + 5;
        movesLeftRef.current = next;
        return next;
      });
      showToast(t.extraMovesAdded);
    }
    setBonusFlash(true);
    if (outcome === 'lost') {
      outcomeRef.current = 'playing';
      setOutcome('playing');
      setActiveModal({ type: 'none' });
    }
    scheduleAppTimeout(() => setBonusFlash(false), MOTION_DURATIONS.bonusFlashMs);
  }, [
    progress.boosters.extraMoves,
    outcome,
    scheduleAppTimeout,
    showToast,
    t.extraTimeAdded,
    t.extraMovesAdded,
    t.noExtraMoves,
    t.endlessBoosterUnused,
  ]);

  const handleUseShuffle = useCallback(() => {
    if (outcome !== 'playing' || boardBusy || activeModal.type !== 'none') return;
    if (progress.boosters.shuffle <= 0) {
      gameAudio.playInvalid();
      showToast(t.noShuffle);
      return;
    }
    setHammerActive(false);
    setPaintbrushActive(false);
    setProgress((prev) => ({
      ...prev,
      boosters: { ...prev.boosters, shuffle: Math.max(0, prev.boosters.shuffle - 1) },
    }));
    setShuffleTrigger((n) => n + 1);
  }, [outcome, boardBusy, activeModal.type, progress.boosters.shuffle, showToast, t.noShuffle]);

  const highestReachedLevel = useMemo(
    () => Math.max(progress.normal.maxUnlockedLevel, progress.timeAttack.maxUnlockedLevel),
    [progress.normal.maxUnlockedLevel, progress.timeAttack.maxUnlockedLevel]
  );

  const handleBuyBooster = useCallback(
    (boosterKey: keyof BoosterInventory) => {
      const cfg = BOOSTER_CONFIG[boosterKey];
      if (!isBoosterUnlocked(boosterKey, highestReachedLevel)) {
        gameAudio.playInvalid();
        showToast(formatStr(t.boosterLockedToast, { lvl: cfg.unlockLevel }));
        return;
      }
      if (progressRef.current.blueprintTokens < cfg.cost) {
        gameAudio.playInvalid();
        showToast(t.notEnoughTokens);
        return;
      }
      let purchased = false;
      setProgress((prev) => {
        if (prev.blueprintTokens < cfg.cost) return prev;
        purchased = true;
        return {
          ...prev,
          blueprintTokens: prev.blueprintTokens - cfg.cost,
          boosters: {
            ...prev.boosters,
            [boosterKey]: (prev.boosters[boosterKey] ?? 0) + 1,
          },
        };
      });
      if (purchased) {
        gameAudio.playBooster();
        showToast(t.boosterBought);
      }
    },
    [highestReachedLevel, showToast, t.boosterBought, t.boosterLockedToast, t.notEnoughTokens]
  );

  const handleResetProgress = useCallback((): { ok: boolean; errorMessage?: string } => {
    const resetResult = executeFullGameReset({ preserveLanguage: lang });
    if (!resetResult.ok) {
      showToast(t.progressResetError);
      return { ok: false, errorMessage: t.progressResetError };
    }

    const fresh = resetResult.freshProgress;
    saveProgress(fresh);
    progressRef.current = fresh;
    gameModeRef.current = fresh.preferredMode;
    sessionModeRef.current = fresh.preferredMode;
    setSessionMode(fresh.preferredMode);
    setActiveChallengeSpec(null);
    setChallengeTokensEarned(0);
    endlessRunStartBestRef.current = 0;
    endlessRunStartPhaseRef.current = 1;
    endlessRunStartComboRef.current = 0;
    endlessRecordCueShownRef.current = false;
    endlessComboCueShownRef.current = false;
    endlessRunBestComboRef.current = 0;
    endlessPhaseRef.current = 1;
    endlessMovesSettledRef.current = 0;
    endlessLastWaveTurnRef.current = 0;
    endlessChallengeRef.current = null;
    endlessConveyorsRef.current = [];
    endlessPendingScoreBonusRef.current = 0;
    setEndlessConveyors([]);
    setEndlessNumColors(baseEndlessBoardDef.numColors);
    setEndlessRunBestCombo(0);
    setEndlessIsNewRecord(false);
    setEndlessIsNewPhaseRecord(false);
    setEndlessIsNewComboRecord(false);
    setEndlessChallenge(null);
    setEndlessRunObstacles(0);
    setEndlessRunChallenges(0);
    setEndlessRunSpecials(0);
    setEndlessRunSpecialCombos(0);
    setEndlessRunMoves(0);
    if (unlockNoticeShowTimerRef.current !== null) {
      window.clearTimeout(unlockNoticeShowTimerRef.current);
      unlockNoticeShowTimerRef.current = null;
    }
    if (unlockNoticeDismissTimerRef.current !== null) {
      window.clearTimeout(unlockNoticeDismissTimerRef.current);
      unlockNoticeDismissTimerRef.current = null;
    }
    setPendingUnlockNotice(null);
    prevProgressForUnlockRef.current = fresh;
      notifiedFurnitureIdsRef.current = new Set(deriveUnlockedFurnitureIds(fresh));
    notifiedFreeRoomIdsRef.current = new Set(
      getAvailableFreeHomeMappings(fresh)
        .map((m) => m.freeRoomId)
        .filter((id): id is string => Boolean(id))
    );
    setProgress(fresh);
    setActiveHouseIdx(0);
    setActiveRoomId(HOUSES[0].roomIds[0]);
    setActiveLevelIdx(0);
    const lvl0 = getLevelByIndex(0);
    const dur0 = getTimeAttackDuration(lvl0);
    const initFrost0 = createInitialFrost(lvl0);
    const initIvy0 = createInitialIvy(lvl0);
    const emptyObj0 = createEmptyObjectiveProgress();
    objectiveProgressRef.current = emptyObj0;
    frostGridRef.current = initFrost0;
    ivyGridRef.current = initIvy0;
    setLevelSessionId((s) => s + 1);
    setBoardBusy(false);
    setGrid(createInitialGrid(lvl0));
    setCrates(createInitialCrates(lvl0, new Set(), fresh.preferredMode === 'time_attack'));
    setStones(createInitialStones(lvl0));
    setFrostGrid(initFrost0);
    setIvyGrid(initIvy0);
    setObjectiveProgress(emptyObj0);
    setMovesLeft(lvl0.moves);
    setTurnsTaken(0);
    setSecondsLeft(dur0);
    secondsLeftRef.current = dur0;
    levelScoreRef.current = 0;
    setLevelScore(0);
    setStreak(0);
    setChargedElements([]);
    setTokensThisLevel(0);
    setDiscoveredThisLevel([]);
    claimedSessionIdRef.current = -1;
    replayTokenEarnedRef.current = false;
    fusionTokenEarnedRef.current = false;
    cratesRef.current = [];
    movesLeftRef.current = lvl0.moves;
    outcomeRef.current = 'playing';
    setOutcome('playing');
    resetTutorialState();
    setHammerActive(false);
    setPaintbrushActive(false);
    setFlyingTokens([]);
    setFreeDesignInitialRoomId('free_h1_living');
    pendingFreeDesignLeaveActionRef.current = null;
    setPendingFreeDesignLeaveOpen(false);
    freeDesignDirtyRef.current = { hasUnsavedChanges: false, isPlacingOrDragging: false };
    setFreeDesignResetRevision((rev) => rev + 1);
    setActiveModal({ type: 'none' });
    setViewMode((cur) => (cur === 'free_design' ? cur : 'puzzle'));
    showToast(t.progressReset);
    return { ok: true };
  }, [
    baseEndlessBoardDef.numColors,
    lang,
    resetTutorialState,
    showToast,
    t.progressReset,
    t.progressResetError,
  ]);

  // Strict board-validated tutorial trigger for first-encounter campaign mechanics
  useEffect(() => {
    if (
      screen !== 'playing' ||
      viewMode !== 'puzzle' ||
      sessionMode !== 'normal' ||
      outcome !== 'playing' ||
      activeModal.type !== 'none' ||
      showMechanicGuide ||
      boardBusy
    ) {
      return;
    }
    const mech = getFirstEncounterMechanic(activeBoardDef);
    if (!mech) return;
    if (progress.completedTutorials.includes(mech)) return;
    if (activeTutorialId === mech) return;

    const evalKey = `${levelSessionId}:${activeBoardDef.id}:${mech}`;
    if (evaluatedTutorialSessionRef.current === evalKey) return;

    const timer = window.setTimeout(() => {
      const res = validateTutorialAgainstBoard(mech, {
        level: activeBoardDef,
        grid,
        crates,
        stones,
        frostGrid,
        ivyGrid,
        bossSignature: getBossSignature(activeBoardDef),
      });
      evaluatedTutorialSessionRef.current = evalKey;
      if (!res.valid) {
        logTutorialValidationFailure(mech, activeBoardDef.id, res.reason ?? 'Validation failed');
        setActiveTutorialId(null);
        return;
      }
      setTutorialPhase('explain');
      setActiveTutorialId(mech);
    }, 220);
    return () => window.clearTimeout(timer);
  }, [
    screen,
    viewMode,
    sessionMode,
    outcome,
    activeModal.type,
    showMechanicGuide,
    boardBusy,
    activeBoardDef,
    progress.completedTutorials,
    activeTutorialId,
    levelSessionId,
    grid,
    crates,
    stones,
    frostGrid,
    ivyGrid,
  ]);

  // Live-validated tutorial target cells & suggested swap derived synchronously via useMemo
  const tutorialValidation = useMemo(() => {
    if (!activeTutorialId || tutorialPhase === 'success') return null;
    return validateTutorialAgainstBoard(activeTutorialId, {
      level: activeBoardDef,
      grid,
      crates,
      stones,
      frostGrid,
      ivyGrid,
      bossSignature: sessionMode === 'normal' ? getBossSignature(activeBoardDef) : null,
    });
  }, [
    activeTutorialId,
    tutorialPhase,
    activeBoardDef,
    sessionMode,
    grid,
    crates,
    stones,
    frostGrid,
    ivyGrid,
  ]);

  // If the board ever loses the taught mechanic after animations settle, clear gracefully
  useEffect(() => {
    if (!activeTutorialId || tutorialPhase === 'success' || boardBusy) return;
    if (!tutorialValidation || tutorialValidation.valid) return;
    const failedId = activeTutorialId;
    const reason = tutorialValidation.reason ?? 'Mechanic no longer accessible on board';
    const timer = window.setTimeout(() => {
      logTutorialValidationFailure(failedId, activeBoardDef.id, reason);
      setActiveTutorialId(null);
      setTutorialPhase('explain');
    }, 0);
    return () => window.clearTimeout(timer);
  }, [activeTutorialId, tutorialPhase, boardBusy, tutorialValidation, activeBoardDef.id]);

  const handleTutorialEvent = useCallback(
    (ev: TutorialBoardEvent) => {
      if (!activeTutorialId || tutorialPhase === 'success') return;
      const entry = getMechanicEntry(activeTutorialId);
      const goal: TutorialActionGoal = entry.actionGoal;
      let matched = false;
      switch (goal) {
        case 'crate_hit':
          matched = (ev.cratesDamaged ?? 0) > 0 || (ev.cratesOpened ?? 0) > 0;
          break;
        case 'line_created_or_fired':
          matched = (ev.linesCreated ?? 0) > 0 || (ev.beamsFired ?? 0) > 0;
          break;
        case 'bomb_created_or_fired':
          matched = (ev.bombsCreated ?? 0) > 0 || (ev.bombsFired ?? 0) > 0;
          break;
        case 'chain_broken':
          matched = (ev.chainsBroken ?? 0) > 0;
          break;
        case 'stone_hit':
          matched = (ev.stonesDamaged ?? 0) > 0 || (ev.stonesCleared ?? 0) > 0;
          break;
        case 'special_combo':
          matched = Boolean(ev.specialComboTriggered);
          break;
        case 'rainbow_fired':
          matched = Boolean(ev.rainbowTriggered) || (ev.rainbowsCreated ?? 0) > 0;
          break;
        case 'turn_completed':
          matched = Boolean(ev.turnSettled);
          break;
        case 'frost_hit':
          matched = (ev.frostDamaged ?? 0) > 0 || (ev.frostCleared ?? 0) > 0;
          break;
        case 'ivy_hit':
          matched = (ev.ivyDamaged ?? 0) > 0 || (ev.ivyCleared ?? 0) > 0;
          break;
        case 'delivery_moved':
          matched = (ev.deliveriesMoved ?? 0) > 0 || (ev.deliveriesCompleted ?? 0) > 0;
          break;
        case 'conveyor_shifted':
          matched = Boolean(ev.conveyorShifted);
          break;
      }
      if (!matched) return;

      const completedId = activeTutorialId;
      clearTutorialTimers();
      setSuccessDockContext({
        targetCells: tutorialValidation?.targetCells ?? [],
        focusTarget: tutorialValidation?.focusTarget ?? 'board',
      });
      setProgress((prev) => markTutorialCompleted(prev, completedId));
      setTutorialPhase('success');
      tutorialSuccessTimerRef.current = window.setTimeout(() => {
        setActiveTutorialId(null);
        setTutorialPhase('explain');
        setSuccessDockContext({ targetCells: [], focusTarget: 'board' });
        tutorialSuccessTimerRef.current = null;
      }, 2400);
    },
    [activeTutorialId, tutorialPhase, clearTutorialTimers, tutorialValidation]
  );

  const hasSavedProgress =
    activeModeProgress.completedLevels.length > 0 ||
    activeModeProgress.currentLevel > 1 ||
    activeModeProgress.maxUnlockedLevel > 1 ||
    Object.keys(activeModeProgress.bestScores).length > 0;

  const briefLevelDef =
    activeModal.type === 'brief' ? getLevelByIndex(activeModal.levelIndex) : null;

  const isTimeMode = sessionMode === 'time_attack';
  const isEndlessMode = sessionMode === 'endless';
  const counterUrgent = !isEndlessMode && (isTimeMode ? secondsLeft <= 15 : movesLeft <= 4);
  const endlessPhaseInfo = useMemo(() => getEndlessPhaseInfo(levelScore), [levelScore]);
  const endlessObstacleCounts = useMemo(
    () =>
      isEndlessMode
        ? countEndlessObstacles({
            grid,
            crates,
            stones,
            frostGrid,
            ivyGrid,
            conveyors: endlessConveyors,
          })
        : null,
    [isEndlessMode, grid, crates, stones, frostGrid, ivyGrid, endlessConveyors]
  );
  const endlessEarnedBadgeLabels = useMemo(
    () => getEarnedEndlessBadges(progress).map((b) => t[b.titleKey]),
    [progress, t]
  );
  const endlessChallengeLabel = useMemo(() => {
    if (!endlessChallenge) return '';
    const n = endlessChallenge.target.toLocaleString(lang === 'tr' ? 'tr-TR' : 'en-US');
    switch (endlessChallenge.kind) {
      case 'clear_tiles':
        return formatStr(t.endlessChalClearTiles, { n });
      case 'create_specials':
        return formatStr(t.endlessChalCreateSpecials, { n });
      case 'trigger_combo':
        return formatStr(t.endlessChalTriggerCombo, { n });
      case 'special_combo':
        return formatStr(t.endlessChalSpecialCombo, { n });
      case 'score_burst':
        return formatStr(t.endlessChalScoreBurst, { n });
      case 'clear_obstacles':
        return formatStr(t.endlessChalClearObstacles, { n });
      case 'clear_obstacle_mix':
        return formatStr(t.endlessChalClearObstacleMix, { n });
    }
  }, [endlessChallenge, lang, t]);

  const unclaimedChallengesCount = useMemo(() => {
    const claimableMilestones = getClaimableMilestones(progress).length;
    const dailyTodo = progress.dailyChallenge.completedDates.includes(getUtcDateKey()) ? 0 : 1;
    return claimableMilestones + dailyTodo;
  }, [progress]);

  const extraObjectives = useMemo(
    () => (activeBoardDef.objectives ?? []).filter((o) => o.kind !== 'score' && o.kind !== 'crates'),
    [activeBoardDef.objectives]
  );
  const activeBossSignature = useMemo(
    () => (!isEndlessMode && !isTimeMode ? getBossSignature(activeBoardDef) : null),
    [activeBoardDef, isEndlessMode, isTimeMode]
  );
  const movesUntilBossPulse = useMemo(
    () => getMovesUntilNextBossPulse(activeBossSignature, turnsTaken),
    [activeBossSignature, turnsTaken]
  );
  const totalCampaignStars = useMemo(() => countTotalCampaignStars(progress), [progress]);
  // Primary goal furniture icon for center HUD card
  const primaryGoalCrate = crates.find((c) => !c.opened) ?? crates[0];
  const primaryGoalFurn = primaryGoalCrate ? getFurnitureById(primaryGoalCrate.furnitureId) : null;

  const freeHomeRooms = useMemo(() => getFreeHomeRooms(progress, lang), [progress, lang]);
  const freeDesignUnlockedIds = useMemo(
    () => deriveUnlockedFurnitureIds(progress),
    [progress]
  );
  const freeDesignUnlockNotice = useMemo(
    () =>
      pendingUnlockNotice
        ? buildFreeDesignUnlockNotification({
            id: pendingUnlockNotice.id,
            newlyUnlockedFurniture: pendingUnlockNotice.newlyUnlockedFurniture,
            newlyUnlockedRooms: pendingUnlockNotice.newlyUnlockedRooms,
            lang,
          })
        : null,
    [lang, pendingUnlockNotice]
  );
  const freeDesignDefaultFactory = useCallback(
    (roomId: string) => createFreeHomeLayout(roomId, progress.placedStyles),
    [progress.placedStyles]
  );
  const handleFreeRoomChange = useCallback((id: string) => {
    const legacyId = legacyHomeRoomId(id);
    if (!legacyId) return;
    const room = ROOMS.find((entry) => entry.id === legacyId);
    const house = HOUSES.find((entry) => entry.id === room?.houseId);
    if (!house) return;
    setActiveHouseIdx(house.index);
    setActiveRoomId(legacyId);
    setProgress((prev) => ({ ...prev, currentHouseIndex: house.index, currentRoomId: legacyId }));
  }, []);
  const handleOpenFreeDesign = useCallback((preferredLegacyRoomId?: string, assetId?: string) => {
    setActiveModal({ type: 'none' });
    if (screen === 'playing' && viewMode === 'free_design' && !preferredLegacyRoomId) return;
    const target = resolveFreeHomeRoom(preferredLegacyRoomId ?? activeRoomId, freeHomeRooms.available);
    handleFreeRoomChange(target);
    setFreeDesignInitialRoomId(target);
    setFreeDesignInitialAssetId(assetId);
    setScreen('playing');
    setViewMode('free_design');
  }, [activeRoomId, freeHomeRooms.available, handleFreeRoomChange, screen, viewMode]);

  const isFreeDesignOpen = screen === 'playing' && viewMode === 'free_design';
  const handleClaimDesignGoal = useCallback((id: string, layout: RoomLayoutState) => {
    void import('./game/roomDesignGoals').then(({ claimRoomDesignGoal }) => {
      setProgress((prev) => claimRoomDesignGoal(prev, layout, id));
    }).catch(() => showToast(lang === 'tr' ? 'Görev ödülü yüklenemedi. Tekrar dene.' : 'Could not load the reward. Try again.'));
  }, [lang, showToast]);

  return (
    <div className="app-shell-viewport flex items-center justify-center bg-gradient-to-br from-[#DED2BF] via-[#ECE3D5] to-[#D9CBB5] sm:p-4">
      <main
        className={`relative w-full h-full overflow-hidden overflow-x-clip flex flex-col bg-[#F5EDE1] transition-[max-width] duration-200 sm:shadow-[0_28px_68px_rgba(58,42,28,0.28),0_0_0_3px_#5A4636] ${
          isFreeDesignOpen
            ? 'sm:max-w-[min(1280px,96vw)] sm:h-[min(868px,94dvh)] sm:rounded-[28px]'
            : screen === 'playing'
              ? 'sm:max-w-[min(640px,94vw)] sm:h-[min(868px,96dvh)] sm:rounded-[34px]'
              : 'sm:max-w-[440px] sm:h-[min(868px,96dvh)] sm:rounded-[34px]'
        }`}
      >
        {screen === 'title' ? (
          <TitleScreen
            lang={lang}
            gameMode={gameMode}
            hasProgress={hasSavedProgress}
            totalStars={totalStarsEarned}
            maxStars={maxTotalStars}
            currentHouseName={currentHouse.name[lang]}
            currentRoomName={ROOMS.find((room) => room.id === activeRoomId)?.name[lang] ?? currentHouse.name[lang]}
            unlockedFurnitureCount={freeDesignUnlockedIds.size}
            totalFurnitureCount={FURNITURE_ASSET_CATALOG.length}
            currentLevelNumber={activeModeProgress.currentLevel}
            endlessBestScore={progress.endlessBestScore}
            endlessRunCount={progress.endlessRunCount}
            challengeNotificationCount={unclaimedChallengesCount}
            loginUnclaimed={canClaimLoginToday(progress.loginCalendar, todayDateKey)}
            onToggleLanguage={toggleLanguage}
            onChangeGameMode={handleChangeGameMode}
            onPlay={handleStartFromMenu}
            onOpenChallenges={() => {
              gameAudio.playUiToggle();
              setActiveModal({ type: 'challenges', initialTab: 'daily' });
            }}
            onOpenLoginCalendar={() => {
              gameAudio.playUiToggle();
              setActiveModal({ type: 'loginCalendar' });
            }}
            onOpenMap={() => {
              gameAudio.playUiToggle();
              setActiveModal({ type: 'map' });
            }}
            onOpenHome={() => handleOpenFreeDesign()}
            onOpenShop={() => {
              gameAudio.playUiToggle();
              setActiveModal({ type: 'shop', returnTo: 'none' });
            }}
            onOpenSettings={() => {
              gameAudio.playUiToggle();
              setActiveModal({ type: 'settings', returnTo: 'none' });
            }}
          />
        ) : (
          <>
            {/* Main Play Area (Sunlit Garden-Window Backdrop for Puzzle, or 4-House Interior for My Home) */}
            <section className="relative flex-1 min-h-0 flex flex-col overflow-hidden bg-gradient-to-b from-[#F4ECDF] via-[#EFE5D6] to-[#E6D9C5]">
              {viewMode === 'puzzle' ? (
                <div
                  key="view-puzzle"
                  className="relative w-full h-full flex flex-col items-center justify-between gap-[clamp(4px,1dvh,10px)] safe-top-pad pb-[clamp(12px,2dvh,18px)] overflow-hidden overflow-x-clip anim-view-enter"
                  style={{
                    background:
                      'radial-gradient(circle at 22% 8%, rgba(255,252,243,0.92) 0%, rgba(255,252,243,0) 56%), radial-gradient(circle at 82% 85%, rgba(212,181,138,0.22) 0%, rgba(212,181,138,0) 50%), linear-gradient(180deg, #FBF5EA 0%, #F1E3CE 52%, #E4CFB2 100%)',
                  }}
                >
                  {/* Top Warm Cream Bevelled HUD Card + Floating Level Pill + Tactile 4-Booster Tray */}
                  <div className="relative z-10 w-full max-w-[min(540px,100%)] shrink-0 pt-3.5 flex flex-col items-center">
                    {/* Floating Oak-Rimmed Level / Endless Pill straddling top border */}
                    <div className="ts-hud-pill absolute top-0 left-1/2 -translate-x-1/2 z-20 px-4 h-[29px] rounded-full flex items-center gap-1.5 whitespace-nowrap">
                      {isEndlessMode ? (
                        <>
                          <InfinityIcon className="w-4 h-4 text-[#37784E] stroke-[2.5]" />
                          <span className="font-display text-[14px] font-black text-[#432712] tracking-tight leading-none">
                            {t.endlessMode}
                          </span>
                          {endlessIsNewRecord && (
                            <span
                              data-testid="endless-record-pill"
                              className="px-1.5 py-0.5 rounded-full bg-gradient-to-b from-[#FFE69D] to-[#F0BA45] border border-[#8F5A12] text-[9px] font-black text-[#4E2C04]"
                            >
                              {t.endlessNewRecord}
                            </span>
                          )}
                        </>
                      ) : (
                        <>
                          <span className="font-display text-[15px] font-black text-[#472913] tracking-tight leading-none">
                            {sessionMode === 'daily'
                              ? t.tabDaily
                              : sessionMode === 'weekly' && activeChallengeSpec?.kind === 'weekly'
                                ? formatStr(t.weeklyStageLabel, {
                                    n: activeChallengeSpec.stage.stageIndex + 1,
                                  })
                                : sessionMode === 'bonus' && activeChallengeSpec?.kind === 'bonus'
                                  ? activeChallengeSpec.bonus.title[lang].split(':')[0]
                                  : formatStr(t.levelLabel, { lvl: activeBoardDef.id })}
                          </span>
                          {activeBoardDef.isBoss && (
                            <span className="px-1.5 py-0.5 rounded-full bg-gradient-to-b from-[#FFE69D] to-[#E5A732] border border-[#8F5A12] text-[9px] font-black text-[#4E2C04] inline-flex items-center gap-0.5 shadow-xs">
                              <Crown className="w-2.5 h-2.5" />
                              {t.bossStageBadge}
                            </span>
                          )}
                          {!activeBoardDef.isBoss && activeBoardDef.isMiniBoss && (
                            <span className="px-1.5 py-0.5 rounded-full bg-[#E8DDF5] border border-[#8A63B0] text-[9px] font-black text-[#4A2F66] inline-flex items-center gap-0.5 shadow-xs">
                              <Sparkles className="w-2.5 h-2.5" />
                              {t.miniBossBadge}
                            </span>
                          )}
                          {isTimeMode && (
                            <span className="px-1.5 py-0.5 rounded-full bg-gradient-to-b from-[#69A4D2] to-[#4178A4] border border-[#295070] text-[9px] font-extrabold text-white inline-flex items-center gap-0.5 shadow-xs">
                              <Clock className="w-2.5 h-2.5" />
                              {t.timeAttackMode}
                            </span>
                          )}
                        </>
                      )}
                      <button
                        type="button"
                        data-testid="hud-guide-btn"
                        aria-label={lang === 'tr' ? 'Mekanik Rehberi' : 'Mechanic Guide'}
                        title={lang === 'tr' ? 'Mekanik Rehberi' : 'Mechanic Guide'}
                        onClick={() => setShowMechanicGuide(true)}
                        className="ml-0.5 w-5 h-5 rounded-full bg-[#EFE3CF] hover:bg-[#E4D1B4] border border-[#6E4A2C]/45 flex items-center justify-center text-[#5A3A1E] active:scale-95 shrink-0 cursor-pointer"
                      >
                        <BookOpen className="w-3 h-3" />
                      </button>
                    </div>

                    {/* Warm Cream Bevelled HUD Card */}
                    {isEndlessMode ? (
                      <div className="w-full flex flex-col gap-1.5">
                        <div className="ts-hud-card relative w-full rounded-[22px] sm:rounded-[24px] px-[clamp(10px,3vw,14px)] pt-[clamp(15px,2.1dvh,17px)] pb-[clamp(8px,1.2dvh,10px)] flex items-center gap-[clamp(8px,2.2vw,12px)] overflow-hidden">
                          {/* Left: Live Score + Real Phase Progress Bar */}
                          <div className="w-[clamp(108px,31vw,132px)] shrink-0 flex flex-col">
                            <div className="flex items-center justify-between gap-1">
                              <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#37784E]">
                                {t.score}
                              </span>
                              <span
                                data-testid="endless-phase-badge"
                                className="text-[9.5px] font-black text-[#2A5E3E] tabular-nums"
                              >
                                {formatStr(t.endlessPhaseLabel, { n: endlessPhaseInfo.phase })}
                              </span>
                            </div>
                            <div
                              data-testid="puzzle-score"
                              className="font-display text-[20px] font-black text-[#432712] leading-tight tabular-nums"
                            >
                              {levelScore.toLocaleString(lang === 'tr' ? 'tr-TR' : 'en-US')}
                            </div>
                            <div className="mt-1 h-2 w-full rounded-full bg-[#DCE9DF] border border-[#6E9E7F] overflow-hidden">
                              <div
                                data-testid="endless-phase-bar"
                                className="h-full rounded-full bg-gradient-to-r from-[#559F6B] to-[#37784E] transition-all duration-300"
                                style={{ width: `${endlessPhaseInfo.progressPct}%` }}
                              />
                            </div>
                          </div>

                          <span
                            aria-hidden="true"
                            className="w-[1.5px] self-stretch my-1 bg-[#B6906C]/55 shrink-0 rounded-full"
                          />

                          {/* Center: Best Score, Phase Title, Multiplier & Active Obstacles */}
                          <div className="flex-1 min-w-0 flex flex-col justify-center">
                            <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#8C5B18]">
                              {t.endlessBest}
                            </div>
                            <div
                              data-testid="endless-best-score"
                              className="font-display text-[17px] font-black text-[#8A5410] leading-tight tabular-nums truncate"
                            >
                              {progress.endlessBestScore.toLocaleString(
                                lang === 'tr' ? 'tr-TR' : 'en-US'
                              )}
                            </div>
                            <div className="flex items-center gap-1 mt-0.5 flex-wrap">
                              <span className="text-[10px] font-bold text-[#6C4F37] truncate">
                                {t[endlessPhaseInfo.labelKey]}
                              </span>
                              {streak >= 2 && (
                                <span
                                  data-testid="streak-badge"
                                  className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-gradient-to-b from-[#FFE69D] to-[#F0BA45] border border-[#8F5A12] text-[9px] font-display font-black text-[#4E2C04] tabular-nums"
                                >
                                  <Flame className="w-2.5 h-2.5 fill-[#D96B27] text-[#7A340B]" />
                                  {streakMultiplier}×
                                </span>
                              )}
                              {endlessPhaseInfo.scoreBonusMultiplier > 1 && (
                                <span className="px-1 py-0.5 rounded bg-[#E6F2EA] border border-[#8CB59B] text-[8.5px] font-black text-[#265638] tabular-nums">
                                  ×{endlessPhaseInfo.scoreBonusMultiplier.toFixed(2)}
                                </span>
                              )}
                            </div>
                          </div>

                          {/* Right: Finish & View Summary Button */}
                          <button
                            type="button"
                            data-testid="endless-finish-btn"
                            onClick={() => {
                              gameAudio.playUiToggle();
                              setHammerActive(false);
                              setPaintbrushActive(false);
                              setActiveModal({ type: 'endlessSummary' });
                            }}
                            className="h-[52px] px-3 rounded-2xl bg-gradient-to-b from-[#EAF3EC] to-[#D4E6D9] hover:brightness-98 border-[2px] border-[#37784E] shadow-[0_3px_0_#245235,inset_0_1.5px_0_rgba(255,255,255,0.85)] flex flex-col items-center justify-center shrink-0 cursor-pointer active:translate-y-[1px]"
                          >
                            <InfinityIcon className="w-4 h-4 text-[#245235] stroke-[2.5]" />
                            <span className="font-display text-[11px] font-black text-[#245235] leading-tight mt-0.5">
                              {t.endlessFinishBtn}
                            </span>
                          </button>
                        </div>

                        {/* Compact Live Challenge & Active Obstacles Strip */}
                        {endlessChallenge && (
                          <div
                            data-testid="endless-challenge-card"
                            className="w-full rounded-2xl bg-[#FFFDF8]/92 border-[1.6px] border-[#C9B090] px-2.5 py-1.5 flex items-center gap-2 shadow-[0_2px_0_rgba(92,61,36,0.12)]"
                          >
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center justify-between gap-2 text-[10.5px] leading-tight">
                                <span className="font-display font-extrabold text-[#432712] truncate">
                                  {endlessChallengeLabel}
                                </span>
                                <span
                                  data-testid="endless-challenge-progress"
                                  className="font-display font-black text-[#37784E] shrink-0 tabular-nums"
                                >
                                  {endlessChallenge.progress.toLocaleString(
                                    lang === 'tr' ? 'tr-TR' : 'en-US'
                                  )}
                                  /
                                  {endlessChallenge.target.toLocaleString(
                                    lang === 'tr' ? 'tr-TR' : 'en-US'
                                  )}{' '}
                                  <span className="text-[#9E6B24]">
                                    (+{endlessChallenge.bonusPoints})
                                  </span>
                                </span>
                              </div>
                              <div className="mt-1 h-1.5 w-full rounded-full bg-[#EFE4D4] overflow-hidden">
                                <div
                                  className="h-full rounded-full bg-gradient-to-r from-[#E6B24C] to-[#C88424] transition-all duration-300"
                                  style={{
                                    width: `${Math.min(
                                      100,
                                      Math.round(
                                        (endlessChallenge.progress /
                                          Math.max(1, endlessChallenge.target)) *
                                          100
                                      )
                                    )}%`,
                                  }}
                                />
                              </div>
                            </div>
                            {endlessObstacleCounts && endlessObstacleCounts.total > 0 && (
                              <span
                                data-testid="endless-active-obstacles"
                                className="px-1.5 py-0.5 rounded-lg bg-[#F5ECE0] border border-[#CEB696] text-[9.5px] font-black text-[#5C4128] shrink-0 tabular-nums"
                                title={t.endlessObstaclesCleared}
                              >
                                ◆ {endlessObstacleCounts.total}
                              </span>
                            )}
                            <button
                              type="button"
                              data-testid="endless-challenge-skip-btn"
                              aria-label={t.endlessChallengeSkipLabel}
                              title={t.endlessChallengeSkipLabel}
                              onClick={handleCycleEndlessChallenge}
                              className="w-6 h-6 rounded-lg bg-[#EFE4D4] hover:bg-[#E2D1B8] border border-[#B79A76] text-[#5C3D24] flex items-center justify-center shrink-0 cursor-pointer active:scale-95"
                            >
                              <RefreshCw className="w-3 h-3" />
                            </button>
                          </div>
                        )}
                      </div>
                    ) : (
                    <div className="ts-hud-card relative w-full rounded-[22px] sm:rounded-[24px] px-[clamp(8px,2.8vw,12px)] pt-[clamp(14px,2dvh,16px)] pb-[clamp(8px,1.2dvh,10px)] flex items-center gap-[clamp(6px,2vw,10px)]">
                      {/* Left: Glossy Gold/Amber Star Progress Bar + Dynamic Score */}
                      <div className="w-[clamp(96px,28vw,120px)] shrink-0 flex flex-col items-center">
                        <VerticalStarMeter
                          score={levelScore}
                          thresholds={activeBoardDef.starThresholds}
                          onStarEarned={(idx) => gameAudio.playStarEarned(idx)}
                        />
                        <div className="flex items-center justify-center gap-1 mt-1.5 leading-none text-[11.5px] tabular-nums whitespace-nowrap">
                          <span
                            data-testid="puzzle-score"
                            className={`font-display font-black ${
                              currentStars >= 1 ? 'text-[#2D6E44]' : 'text-[#472913]'
                            }`}
                          >
                            {levelScore.toLocaleString(lang === 'tr' ? 'tr-TR' : 'en-US')}
                          </span>
                          <span className="text-[#9E7E5E] font-bold">/</span>
                          <span
                            data-testid="target-score-label"
                            className="font-bold text-[#614228]"
                          >
                            {activeBoardDef.starThresholds[0].toLocaleString(
                              lang === 'tr' ? 'tr-TR' : 'en-US'
                            )}{' '}
                            {t.scoreUnit}
                          </span>
                        </div>
                      </div>

                      {/* Hairline Warm Walnut Vertical Divider */}
                      <span
                        aria-hidden="true"
                        className="w-[1.5px] self-stretch my-1 bg-[#D2B796] shrink-0 rounded-full"
                      />

                      {/* Center: Dynamic Goal (Furniture in Classic, Bonus Chest in Time Attack, Objectives for new mechanics) */}
                      <div className="flex-1 min-w-0 flex flex-col justify-center">
                        <div className="text-[12px] font-display font-black text-[#472913] leading-tight truncate">
                          {isChallengeSession
                            ? activeBoardDef.archetype
                              ? t.archetypes[activeBoardDef.archetype]
                              : t.targets
                            : `${t.target}: ${
                                isTimeMode
                                  ? t.timeAttackChestLabel
                                  : primaryGoalFurn
                                    ? primaryGoalFurn.name[lang]
                                    : activeBoardDef.archetype
                                      ? t.archetypes[activeBoardDef.archetype]
                                      : t.crates
                              }`}
                        </div>

                        {totalInLevelCount > 0 && (
                          <div className="flex items-center gap-1.5 mt-1">
                            <div className="w-6 h-6 shrink-0 flex items-center justify-center">
                              {!isTimeMode && primaryGoalFurn ? (
                                <FurnitureArt
                                  kind={primaryGoalFurn.kind}
                                  style={primaryGoalFurn.styles[0]}
                                />
                              ) : (
                                <Star className="w-5 h-5 fill-[#FFC940] text-[#7A480B]" />
                              )}
                            </div>

                            {/* Mini Oak Crate Glyph */}
                            <svg viewBox="0 0 28 28" className="w-6 h-6 shrink-0" aria-hidden="true">
                              <rect
                                x="2"
                                y="2"
                                width="24"
                                height="24"
                                rx="3"
                                fill="#E5C294"
                                stroke="#7D532F"
                                strokeWidth="1.7"
                              />
                              <rect
                                x="5.5"
                                y="5.5"
                                width="17"
                                height="17"
                                rx="2"
                                fill="#F6E5CC"
                                stroke="#9E7144"
                                strokeWidth="1.1"
                              />
                              <path
                                d="M9.5 13 C9.5 10.5 11 9.5 14 9.5 C17 9.5 18.5 10.5 18.5 13 L18.5 17 L9.5 17 Z"
                                fill="#C79663"
                                stroke="#6B4423"
                                strokeWidth="1.1"
                              />
                              <rect
                                x="8.2"
                                y="13"
                                width="2.4"
                                height="4.6"
                                rx="1"
                                fill="#B8834E"
                                stroke="#6B4423"
                                strokeWidth="1"
                              />
                              <rect
                                x="17.4"
                                y="13"
                                width="2.4"
                                height="4.6"
                                rx="1"
                                fill="#B8834E"
                                stroke="#6B4423"
                                strokeWidth="1"
                              />
                            </svg>

                            <span
                              data-testid="crates-progress"
                              className="text-[11.5px] font-extrabold text-[#573B23] tabular-nums whitespace-nowrap"
                            >
                              {t.crates}: {foundInLevelCount}/{totalInLevelCount}
                            </span>
                          </div>
                        )}

                        {extraObjectives.length > 0 && (
                          <div className="flex items-center flex-wrap gap-1 mt-1">
                            {extraObjectives.slice(0, 3).map((obj, idx) => {
                              const cur = Math.min(
                                obj.target,
                                getObjectiveCurrentValue(
                                  obj,
                                  objectiveProgress,
                                  levelScore,
                                  currentIvyRemaining
                                )
                              );
                              const done =
                                obj.kind === 'ivy'
                                  ? currentIvyRemaining === 0
                                  : cur >= obj.target;
                              return (
                                <span
                                  key={`${obj.kind}-${idx}`}
                                  data-testid={`hud-obj-${obj.kind}`}
                                  className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full border text-[9.5px] font-display font-black tabular-nums ${
                                    done
                                      ? 'bg-[#EAF5EC] border-[#4A9460] text-[#225C36]'
                                      : obj.kind === 'frost'
                                        ? 'bg-[#E4F0F8] border-[#78A9CA] text-[#1D4E70]'
                                        : obj.kind === 'ivy'
                                          ? 'bg-[#E5F2E0] border-[#78A866] text-[#2F5E24]'
                                          : obj.kind === 'deliver'
                                            ? 'bg-[#FCF2DC] border-[#D49F4F] text-[#7D4F12]'
                                            : 'bg-[#F5EFE4] border-[#C9B7A0] text-[#4B3A2C]'
                                  }`}
                                >
                                  {obj.kind === 'frost' && <Snowflake className="w-2.5 h-2.5" />}
                                  {obj.kind === 'ivy' && <Leaf className="w-2.5 h-2.5" />}
                                  {obj.kind === 'deliver' && <ScrollText className="w-2.5 h-2.5" />}
                                  {obj.kind === 'stones' && <Shield className="w-2.5 h-2.5" />}
                                  {obj.kind === 'chains' && <Link2 className="w-2.5 h-2.5" />}
                                  {obj.kind === 'special' && <Sparkles className="w-2.5 h-2.5" />}
                                  {obj.kind === 'color' && obj.color && (
                                    <span
                                      className="w-2 h-2 rounded-full shrink-0"
                                      style={{ backgroundColor: GEM_META[obj.color].color }}
                                    />
                                  )}
                                  {obj.kind === 'ivy' ? currentIvyRemaining : `${cur}/${obj.target}`}
                                  {done && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                                </span>
                              );
                            })}
                          </div>
                        )}

                        {activeBossSignature && (
                          <div className="flex items-center gap-1 mt-1">
                            <span
                              data-testid="boss-pulse-badge"
                              className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full border text-[9px] font-display font-black tabular-nums transition-shadow ${
                                activeTutorialId === 'boss_pulse' && tutorialPhase !== 'success'
                                  ? 'ring-2 ring-[#FFD452] shadow-[0_0_0_3px_rgba(255,212,82,0.35)] anim-tutorial-spotlight'
                                  : ''
                              }`}
                              style={{
                                backgroundColor:
                                  movesUntilBossPulse <= 1
                                    ? `${activeBossSignature.accentColor}28`
                                    : '#F5EFE4',
                                borderColor: activeBossSignature.accentColor,
                                color: activeBossSignature.accentColor,
                              }}
                            >
                              <Crown className="w-2.5 h-2.5" />
                              {movesUntilBossPulse === 0
                                ? t.bossPulseNow
                                : formatStr(t.bossPulseBadge, { n: movesUntilBossPulse })}
                            </span>
                          </div>
                        )}

                        {(streak >= 2 || canClaimWin) && (
                          <div className="flex items-center gap-1 mt-1 flex-wrap">
                            {streak >= 2 && (
                              <span
                                data-testid="streak-badge"
                                className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-gradient-to-b from-[#FFE69D] to-[#F0BA45] border-[1.5px] border-[#8F5A12] text-[9.5px] font-display font-black text-[#4E2C04] shadow-[0_1.5px_0_#7A4B0C] tabular-nums"
                              >
                                <Flame className="w-2.5 h-2.5 fill-[#D96B27] text-[#7A340B]" />
                                {t.comboWord} {streakMultiplier}×!
                              </span>
                            )}
                            {canClaimWin && (
                              <button
                                type="button"
                                data-testid="claim-win-btn"
                                onClick={() =>
                                  finalizeWin(
                                    cratesRef.current,
                                    movesLeftRef.current,
                                    levelScoreRef.current,
                                    secondsLeftRef.current
                                  )
                                }
                                className="px-2.5 py-0.5 rounded-full bg-gradient-to-b from-[#66BA6E] to-[#3B8249] hover:brightness-105 border-[1.5px] border-[#22522B] text-[#FFFDF8] font-display font-black text-[9.5px] inline-flex items-center gap-1 shadow-[0_1.5px_0_#1A4021] cursor-pointer"
                              >
                                <Trophy className="w-2.5 h-2.5" />
                                {t.claimWinBtn}
                              </button>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Right: Tactile Bevelled Moves / Timer Medallion */}
                      <div
                        className={`relative w-[62px] h-[62px] rounded-full border-[2.2px] flex flex-col items-center justify-center shrink-0 transition-transform duration-200 ${
                          isTimeMode
                            ? counterUrgent
                              ? 'bg-gradient-to-b from-[#FDE2DA] to-[#EA9684] border-[#8F3524] shadow-[0_3px_0_#702516,inset_0_2px_0_rgba(255,255,255,0.85)]'
                              : 'bg-gradient-to-b from-[#DCEEFB] to-[#98C4E5] border-[#38668D] shadow-[0_3px_0_#2A4F6E,inset_0_2px_0_rgba(255,255,255,0.9)]'
                            : counterUrgent
                              ? 'bg-gradient-to-b from-[#FDE2DA] to-[#EA9684] border-[#8F3524] shadow-[0_3px_0_#702516,inset_0_2px_0_rgba(255,255,255,0.85)]'
                              : 'bg-gradient-to-b from-[#FFFDF7] to-[#EBD3B1] border-[#5C3D24] shadow-[0_3px_0_rgba(76,48,25,0.44),inset_0_2px_0_rgba(255,255,255,0.92)]'
                        } ${bonusFlash ? 'scale-110' : ''}`}
                      >
                        <span
                          data-testid="moves-count"
                          className={`font-display text-[24px] font-black leading-none tabular-nums ${
                            counterUrgent
                              ? 'text-[#7F1D11] anim-urgent'
                              : isTimeMode
                                ? 'text-[#1D4466]'
                                : 'text-[#472913]'
                          }`}
                        >
                          {isTimeMode ? secondsLeft : movesLeft}
                        </span>
                        <span
                          className={`text-[10px] font-extrabold leading-none mt-0.5 ${
                            counterUrgent
                              ? 'text-[#7F1D11]'
                              : isTimeMode
                                ? 'text-[#2D5A80]'
                                : 'text-[#6B4A2E]'
                          }`}
                        >
                          {isTimeMode ? t.secondsShort : t.moves}
                        </span>
                        {timeBonusBanner !== null && isTimeMode && (
                          <span className="absolute -bottom-2 px-1.5 py-0.5 rounded-full bg-[#3D7A55] border border-[#FFFDF8] text-white text-[9px] font-display font-black shadow-md anim-modal-pop">
                            +{timeBonusBanner}
                            {t.secondsShort}
                          </span>
                        )}
                      </div>
                    </div>
                    )}

                    {/* Warm Oak & Parchment Tray with 4 Chunky 3D-Lite Studio Booster Buttons */}
                    <div className="ts-booster-tray relative z-20 mt-[clamp(6px,1.2dvh,10px)] inline-flex items-center justify-center gap-[clamp(7px,2.4vw,10px)] px-[clamp(9px,2.8vw,12px)] py-[clamp(6px,0.95dvh,8px)] rounded-[20px]">
                      {/* 1. Shuffle (Sky-Slate 3D-Lite) */}
                      <button
                        type="button"
                        data-testid="booster-shuffle"
                        aria-label={t.shuffle}
                        title={t.shuffle}
                        onClick={handleUseShuffle}
                        className={`relative w-[clamp(48px,14.2vw,58px)] h-[clamp(36px,5.1dvh,42px)] rounded-[13px] border-[2px] flex items-center justify-center cursor-pointer transition-all duration-150 active:translate-y-[2.5px] active:scale-[0.96] ${
                          progress.boosters.shuffle > 0
                            ? 'bg-gradient-to-b from-[#7AAAD0] via-[#598CB4] to-[#3E6E94] border-[#294E6B] text-[#FFFDF9] shadow-[0_4px_0_#21415A,0_5px_10px_rgba(33,65,90,0.22),inset_0_2px_0_rgba(255,255,255,0.52)] hover:brightness-105'
                            : 'bg-gradient-to-b from-[#DDD3C5] to-[#BFB2A0] border-[#8A7863] text-[#5E4E3D] opacity-80 shadow-[0_3px_0_#73624F]'
                        }`}
                      >
                        <Shuffle className="w-[19px] h-[19px] stroke-[2.4] drop-shadow-[0_1px_1px_rgba(24,48,68,0.45)]" />
                        <span className="absolute -top-2 -right-1.5 min-w-[20px] h-[20px] px-1 rounded-full bg-gradient-to-b from-[#FFFDF8] to-[#F2DFC2] border-[1.8px] border-[#5C3D24] text-[#432712] font-display text-[10.5px] font-black flex items-center justify-center shadow-[0_1.5px_0_rgba(76,48,25,0.45)] tabular-nums">
                          {progress.boosters.shuffle}
                        </span>
                      </button>

                      {/* 2. Hammer (Terracotta 3D-Lite) */}
                      <button
                        type="button"
                        data-testid="booster-hammer"
                        aria-label={t.hammer}
                        title={t.hammer}
                        onClick={handleToggleHammer}
                        className={`relative w-[clamp(48px,14.2vw,58px)] h-[clamp(36px,5.1dvh,42px)] rounded-[13px] border-[2px] flex items-center justify-center cursor-pointer transition-all duration-150 active:translate-y-[2.5px] active:scale-[0.96] ${
                          hammerActive
                            ? 'bg-gradient-to-b from-[#F09A84] via-[#D8694F] to-[#B64830] border-[#752919] ring-3 ring-[#F5C542] text-[#FFFDF9] shadow-[0_4px_0_#612013,inset_0_2px_0_rgba(255,255,255,0.62)] scale-105'
                            : progress.boosters.hammer > 0
                              ? 'bg-gradient-to-b from-[#E5836B] via-[#CD6047] to-[#AE452E] border-[#752919] text-[#FFFDF9] shadow-[0_4px_0_#612013,0_5px_10px_rgba(97,32,19,0.24),inset_0_2px_0_rgba(255,255,255,0.5)] hover:brightness-105'
                              : 'bg-gradient-to-b from-[#DDD3C5] to-[#BFB2A0] border-[#8A7863] text-[#5E4E3D] opacity-80 shadow-[0_3px_0_#73624F]'
                        }`}
                      >
                        <Hammer className="w-[19px] h-[19px] stroke-[2.3] drop-shadow-[0_1px_1px_rgba(88,24,14,0.45)]" />
                        <span className="absolute -top-2 -right-1.5 min-w-[20px] h-[20px] px-1 rounded-full bg-gradient-to-b from-[#FFFDF8] to-[#F2DFC2] border-[1.8px] border-[#5C3D24] text-[#432712] font-display text-[10.5px] font-black flex items-center justify-center shadow-[0_1.5px_0_rgba(76,48,25,0.45)] tabular-nums">
                          {progress.boosters.hammer}
                        </span>
                      </button>

                      {/* 3. Paintbrush (Sage Botanical 3D-Lite) */}
                      <button
                        type="button"
                        data-testid="booster-paintbrush"
                        aria-label={t.paintbrush}
                        title={t.paintbrush}
                        onClick={handleTogglePaintbrush}
                        className={`relative w-[clamp(48px,14.2vw,58px)] h-[clamp(36px,5.1dvh,42px)] rounded-[13px] border-[2px] flex items-center justify-center cursor-pointer transition-all duration-150 active:translate-y-[2.5px] active:scale-[0.96] ${
                          paintbrushActive
                            ? 'bg-gradient-to-b from-[#89CB8F] via-[#5BA463] to-[#418249] border-[#234E29] ring-3 ring-[#F5C542] text-[#FFFDF9] shadow-[0_4px_0_#1B3E20,inset_0_2px_0_rgba(255,255,255,0.62)] scale-105'
                            : progress.boosters.paintbrush > 0
                              ? 'bg-gradient-to-b from-[#74B67B] via-[#4F9257] to-[#397341] border-[#234E29] text-[#FFFDF9] shadow-[0_4px_0_#1B3E20,0_5px_10px_rgba(27,62,32,0.24),inset_0_2px_0_rgba(255,255,255,0.5)] hover:brightness-105'
                              : 'bg-gradient-to-b from-[#DDD3C5] to-[#BFB2A0] border-[#8A7863] text-[#5E4E3D] opacity-80 shadow-[0_3px_0_#73624F]'
                        }`}
                      >
                        <Paintbrush className="w-[19px] h-[19px] stroke-[2.3] drop-shadow-[0_1px_1px_rgba(20,54,24,0.45)]" />
                        <span className="absolute -top-2 -right-1.5 min-w-[20px] h-[20px] px-1 rounded-full bg-gradient-to-b from-[#FFFDF8] to-[#F2DFC2] border-[1.8px] border-[#5C3D24] text-[#432712] font-display text-[10.5px] font-black flex items-center justify-center shadow-[0_1.5px_0_rgba(76,48,25,0.45)] tabular-nums">
                          {progress.boosters.paintbrush}
                        </span>
                      </button>

                      {/* 4. +5 Moves / +10s (hidden in Endless Mode where moves/time are unlimited) */}
                      {!isEndlessMode && (
                        <button
                          type="button"
                          data-testid="booster-extra-moves"
                          aria-label={isTimeMode ? t.extraTime : t.extraMoves}
                          title={isTimeMode ? t.extraTime : t.extraMoves}
                          onClick={handleUseExtraMovesOrTime}
                          className={`relative w-[clamp(48px,14.2vw,58px)] h-[clamp(36px,5.1dvh,42px)] rounded-[13px] border-[2px] flex items-center justify-center cursor-pointer transition-all duration-150 active:translate-y-[2.5px] active:scale-[0.96] ${
                            progress.boosters.extraMoves > 0
                              ? 'bg-gradient-to-b from-[#FAD165] via-[#E5A732] to-[#C88218] border-[#7B4B0C] text-[#472705] shadow-[0_4px_0_#663D08,0_5px_10px_rgba(102,61,8,0.24),inset_0_2px_0_rgba(255,255,255,0.68)] hover:brightness-105'
                              : 'bg-gradient-to-b from-[#DDD3C5] to-[#BFB2A0] border-[#8A7863] text-[#5E4E3D] opacity-80 shadow-[0_3px_0_#73624F]'
                          }`}
                        >
                          <span className="font-display text-[15.5px] font-black tracking-tight flex items-center drop-shadow-[0_1px_0_rgba(255,248,215,0.65)]">
                            <Plus className="w-3.5 h-3.5 stroke-[3]" />
                            {isTimeMode ? `10${t.secondsShort}` : '5'}
                          </span>
                          <span className="absolute -top-2 -right-1.5 min-w-[20px] h-[20px] px-1 rounded-full bg-gradient-to-b from-[#FFFDF8] to-[#F2DFC2] border-[1.8px] border-[#5C3D24] text-[#432712] font-display text-[10.5px] font-black flex items-center justify-center shadow-[0_1.5px_0_rgba(76,48,25,0.45)] tabular-nums">
                            {progress.boosters.extraMoves}
                          </span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Natural Oak Wood Match-3 Board */}
                  <div className="relative z-10 w-full max-w-[min(540px,100%)] shrink-0 flex flex-col items-center justify-center">
                    <PuzzleBoard
                      key={`${levelSessionId}-${activeBoardDef.id}-${sessionMode}`}
                      lang={lang}
                      level={activeBoardDef}
                      gameMode={sessionMode}
                      grid={grid}
                      crates={crates}
                      stones={stones}
                      frostGrid={frostGrid}
                      ivyGrid={ivyGrid}
                      disabled={outcome !== 'playing' || activeModal.type !== 'none' ||
                        Boolean(activeTutorialId && tutorialPhase === 'explain' && tutorialValidation?.valid)}
                      onBusyChange={setBoardBusy}
                      hammerActive={hammerActive}
                      paintbrushActive={paintbrushActive}
                      movesLeft={movesLeft}
                      streak={streak}
                      shuffleTrigger={shuffleTrigger}
                      chargedElements={chargedElements}
                      onChargedElementsChange={setChargedElements}
                      onFusionChestBurst={handleFusionChestBurst}
                      onGridChange={(nextGrid) => {
                        gridRef.current = nextGrid;
                        setGrid(nextGrid);
                      }}
                      onCratesChange={(nextCrates) => {
                        cratesRef.current = nextCrates;
                        setCrates(nextCrates);
                      }}
                      onStonesChange={(nextStones) => {
                        stonesRef.current = nextStones;
                        setStones(nextStones);
                      }}
                      onFrostChange={(nextFrost) => {
                        frostGridRef.current = nextFrost;
                        setFrostGrid(nextFrost);
                      }}
                      onIvyChange={(nextIvy) => {
                        ivyGridRef.current = nextIvy;
                        setIvyGrid(nextIvy);
                      }}
                      onIvySpread={() => showToast(t.ivySpreadToast)}
                      onWaveStats={handleWaveStats}
                      onMoveUsed={() =>
                        setMovesLeft((m) => {
                          const next = Math.max(0, m - 1);
                          movesLeftRef.current = next;
                          return next;
                        })
                      }
                      onHammerUsed={() => {
                        setHammerActive(false);
                        setProgress((prev) => ({
                          ...prev,
                          boosters: {
                            ...prev.boosters,
                            hammer: Math.max(0, prev.boosters.hammer - 1),
                          },
                        }));
                      }}
                      onPaintbrushUsed={() => {
                        setPaintbrushActive(false);
                        setProgress((prev) => ({
                          ...prev,
                          boosters: {
                            ...prev.boosters,
                            paintbrush: Math.max(0, prev.boosters.paintbrush - 1),
                          },
                        }));
                      }}
                      onTimeBonus={handleTimeBonus}
                      onScoreAdd={handleScoreAdd}
                      onStreakChange={handleStreakChange}
                      onFurnitureDiscovered={handleFurnitureDiscovered}
                      onTurnSettled={handleTurnSettled}
                      bossSignature={activeBossSignature}
                      onTurnCountChange={setTurnsTaken}
                      tutorialFocus={
                        activeTutorialId &&
                        tutorialValidation?.valid &&
                        activeModal.type === 'none' &&
                        !showMechanicGuide &&
                        tutorialPhase !== 'success'
                          ? {
                              mechanicId: activeTutorialId,
                              targetCells: tutorialValidation.targetCells,
                              suggestedMove: tutorialValidation.suggestedMove,
                              dimOthers: tutorialPhase === 'explain',
                            }
                          : null
                      }
                      onTutorialEvent={handleTutorialEvent}
                    />
                  </div>

                  {/* Clean Subtle Bottom Prompt */}
                  <p className="relative z-10 px-3 pt-0.5 pb-1 text-[11.5px] font-bold text-[#6C4F37] shrink-0 text-center max-w-[94%] leading-snug">
                    {isEndlessMode
                      ? t.boardHintEndless
                      : isTimeMode
                        ? t.boardHintTime
                        : isChallengeSession
                          ? (activeBoardDef.tutorialTip?.[lang] ?? t.boardHintChallenge)
                          : crates.length === 0 && activeBoardDef.tutorialTip?.[lang]
                            ? activeBoardDef.tutorialTip[lang]
                            : t.boardHint}
                  </p>
                </div>
              ) : (
                <div key="view-free-design" className="w-full h-full flex flex-col overflow-hidden anim-view-enter">
                  <LazyBoundary lang={lang} inline onClose={() => setViewMode('puzzle')}>
                    <FreeRoomEditor rooms={freeHomeRooms.available} lockedRooms={freeHomeRooms.locked}
                      initialRoomId={freeDesignInitialRoomId} resetRevision={freeDesignResetRevision}
                      initialAssetId={freeDesignInitialAssetId}
                      claimedDesignGoalIds={progress.claimedDesignGoalIds}
                      onClaimDesignGoal={handleClaimDesignGoal}
                      defaultLayoutFactory={freeDesignDefaultFactory} lang={lang}
                      unlockedAssetIds={freeDesignUnlockedIds} onRoomChange={handleFreeRoomChange}
                      completedLevels={progress.normal.completedLevels}
                      onDirtyStateChange={handleFreeDesignDirtyStateChange} />
                  </LazyBoundary>
                </div>
              )}
              {toastMessage && (
                <div className="pointer-events-none absolute top-[max(3.75rem,calc(env(safe-area-inset-top)+3.25rem))] left-1/2 -translate-x-1/2 z-40 max-w-[calc(100%-2rem)] px-4 py-2 rounded-2xl bg-[#3A2E25] border border-[#FFFDF8]/20 text-[#FFFDF8] text-xs font-extrabold shadow-xl text-center leading-snug anim-modal-pop">
                  {toastMessage}
                </div>
              )}

              {freeDesignUnlockNotice && screen === 'playing' && activeModal.type === 'none' && !activeTutorialId && (
                <div
                  className={`pointer-events-none absolute inset-x-3 z-[60] flex justify-center ${
                    'bottom-[max(4.75rem,calc(env(safe-area-inset-bottom)+4.25rem))]'
                  }`}
                >
                  <div
                    role="status"
                    aria-live="polite"
                    data-testid="free-design-unlock-notice"
                    data-unlock-kind={freeDesignUnlockNotice.kind}
                    className="pointer-events-auto flex w-full max-w-[400px] items-start gap-2.5 rounded-2xl border-[2px] border-[#3D7A55] bg-[#FFFDF8] px-3.5 py-2.5 text-[#3A2E25] shadow-[0_12px_28px_rgba(42,30,18,0.22)] anim-modal-pop"
                  >
                    <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-[#EAF4ED] text-[#2B6441]">
                      <Sparkles className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p
                        data-testid="free-design-unlock-notice-title"
                        className="font-display text-xs font-extrabold leading-tight text-[#24573A]"
                      >
                        {freeDesignUnlockNotice.title}
                      </p>
                      <p
                        data-testid="free-design-unlock-notice-body"
                        className="mt-0.5 text-[11px] font-semibold leading-snug text-[#5C4634]"
                      >
                        {freeDesignUnlockNotice.body}
                      </p>
                    </div>
                    <button
                      type="button"
                      data-testid="free-design-unlock-notice-close"
                      aria-label={t.freeDesignDismissNotice}
                      onClick={dismissUnlockNotice}
                      className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-[#75614F] transition hover:bg-[#F3E8D8] hover:text-[#3A2E25] cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              )}

            </section>

            {/* Unified Warm Cream & Oak 5-Tab Navigation Dock (visible in Puzzle, Free Design, and Classic Decoration) */}
            {isBottomNavVisible(viewMode) && (
            <BottomNavBar
              ariaLabel={t.puzzle}
              items={[
                {
                  id: 'map',
                  label: t.mapNav,
                  icon: MapIcon,
                  iconColorClass: 'text-[#C47B34]',
                  testId: 'tab-map',
                  onClick: () => {
                    gameAudio.playUiToggle();
                    setHammerActive(false);
                    setPaintbrushActive(false);
                    setActiveModal({ type: 'map' });
                  },
                },
                {
                  id: 'home',
                  label: t.myHome,
                  icon: Home,
                  iconColorClass: 'text-[#3B856E]',
                  active: isHomeTabHighlighted(viewMode),
                  ariaCurrent: isHomeTabHighlighted(viewMode) ? 'page' : undefined,
                  badge: unplacedCount,
                  badgeVariant: 'terracotta',
                  badgeTestId: 'unplaced-badge',
                  testId: 'tab-home',
                  buttonRef: homeBtnRef,
                  onClick: () => handleOpenFreeDesign(),
                },
                {
                  id: 'puzzle',
                  label: t.puzzle,
                  icon: Play,
                  iconColorClass: 'text-[#5C3B22]',
                  fillIconWhenActive: true,
                  active: viewMode === 'puzzle',
                  testId: 'tab-puzzle',
                  onClick: () =>
                    runWithFreeDesignGuard(() => {
                      gameAudio.playUiToggle();
                                                                            if (outcomeRef.current === 'won' && sessionModeRef.current !== 'endless') {
                        if (
                          sessionModeRef.current === 'daily' ||
                          sessionModeRef.current === 'weekly' ||
                          sessionModeRef.current === 'bonus'
                        ) {
                          setViewMode('puzzle');
                          setActiveModal({ type: 'win' });
                          return;
                        }
                        const nextIdx = Math.max(0, activeModeProgress.currentLevel - 1);
                        launchLevel(nextIdx);
                        return;
                      }
                      setViewMode('puzzle');
                    }),
                },
                {
                  id: 'shop',
                  label: t.shop,
                  icon: ShoppingBag,
                  iconColorClass: 'text-[#C65848]',
                  badge: progress.blueprintTokens,
                  badgeVariant: 'terracotta',
                  testId: 'tab-shop',
                  onClick: () => {
                    gameAudio.playUiToggle();
                    setHammerActive(false);
                    setPaintbrushActive(false);
                    setActiveModal({ type: 'shop', returnTo: 'none' });
                  },
                },
                {
                  id: 'settings',
                  label: t.settings,
                  icon: Settings,
                  iconColorClass: 'text-[#6A503C]',
                  testId: 'tab-settings',
                  onClick: () => {
                    gameAudio.playUiToggle();
                    setActiveModal({ type: 'settings', returnTo: 'none' });
                  },
                },
              ]}
            />
            )}

            {/* Flying Blueprint Discovery Overlay */}
            <div className="pointer-events-none fixed inset-0 z-[70] overflow-hidden">
              {flyingTokens.map((tok) => {
                const furn = getFurnitureById(tok.furnitureId);
                if (!furn) return null;
                return (
                  <div
                    key={tok.id}
                    style={{
                      left: tok.startX - 24,
                      top: tok.startY - 24,
                      ['--fx' as string]: `${tok.dx}px`,
                      ['--fy' as string]: `${tok.dy}px`,
                    }}
                    className="fixed w-12 h-12 rounded-2xl bg-[#FFFDF8] border-[2px] border-[#D49F4F] shadow-2xl p-1 flex items-center justify-center anim-fly-blueprint"
                  >
                    {tok.isReplayToken ? (
                      <Star className="w-7 h-7 fill-[#E5AA3C] text-[#7F5414]" />
                    ) : (
                      <FurnitureArt kind={furn.kind} style={furn.styles[0]} />
                    )}
                  </div>
                );
              })}
            </div>
          </>
        )}

        {/* Strict Single-Active Modal State Machine */}
        {activeModal.type === 'map' && (
          <LazyBoundary
            lang={lang}
            isGameplayActive={
              screen === 'playing' && outcome === 'playing' && (viewMode === 'puzzle' || turnsTaken > 0)
            }
            onClose={() => setActiveModal({ type: 'none' })}
          >
            <LevelMapModal
              lang={lang}
              gameMode={gameMode}
              highestLevelUnlocked={Math.max(0, activeModeProgress.maxUnlockedLevel - 1)}
              currentLevelIndex={Math.max(0, activeModeProgress.currentLevel - 1)}
              completedLevelIds={activeModeProgress.completedLevels}
              levelStars={activeModeProgress.stars}
              levelBestScores={activeModeProgress.bestScores}
              blueprintTokens={progress.blueprintTokens}
              unclaimedChallengesCount={unclaimedChallengesCount}
              onOpenChallenges={() => setActiveModal({ type: 'challenges', initialTab: 'daily' })}
              onChangeGameMode={handleChangeGameMode}
              onSelectLevel={(idx) => openLevelBrief(idx, 'map')}
              onGoMenu={() =>
                runWithFreeDesignGuard(() => {
                  setActiveModal({ type: 'none' });
                  setScreen('title');
                })
              }
              onOpenHome={() => handleOpenFreeDesign()}
              onOpenShop={() => setActiveModal({ type: 'shop', returnTo: 'map' })}
              onOpenSettings={() => setActiveModal({ type: 'settings', returnTo: 'map' })}
              onClose={() => {
                if (viewMode === 'puzzle' && outcomeRef.current === 'won') {
                  setActiveModal({ type: 'win' });
                  return;
                }
                if (viewMode === 'puzzle' && outcomeRef.current === 'lost') {
                  setActiveModal({ type: 'lost' });
                  return;
                }
                setActiveModal({ type: 'none' });
              }}
            />
          </LazyBoundary>
        )}

        {activeModal.type === 'challenges' && (
          <LazyBoundary
            lang={lang}
            isGameplayActive={
              screen === 'playing' && outcome === 'playing' && (viewMode === 'puzzle' || turnsTaken > 0)
            }
            onClose={() => setActiveModal({ type: 'none' })}
          >
            <ChallengeHubModal
              lang={lang}
              progress={progress}
              initialTab={activeModal.initialTab}
              onStartDaily={(daily) =>
                runWithFreeDesignGuard(() => launchChallengeLevel({ kind: 'daily', daily }))
              }
              onStartWeeklyStage={(stage) =>
                runWithFreeDesignGuard(() => launchChallengeLevel({ kind: 'weekly', stage }))
              }
              onStartBonusLevel={(bonus) =>
                runWithFreeDesignGuard(() => launchChallengeLevel({ kind: 'bonus', bonus }))
              }
              onClaimMilestone={handleClaimMilestone}
              onClose={() => {
              if (viewMode === 'puzzle' && outcomeRef.current === 'won') {
                setActiveModal({ type: 'win' });
                return;
              }
              if (viewMode === 'puzzle' && outcomeRef.current === 'lost') {
                setActiveModal({ type: 'lost' });
                return;
              }
              setActiveModal({ type: 'none' });
            }}
          />
          </LazyBoundary>
        )}

        {activeModal.type === 'brief' && briefLevelDef && (
          <PreLevelBriefModal
            lang={lang}
            gameMode={gameMode}
            level={briefLevelDef}
            bestScore={activeModeProgress.bestScores[briefLevelDef.id] ?? 0}
            earnedStars={getLevelEarnedStars(activeModeProgress.stars, briefLevelDef.id)}
            isReplay={activeModeProgress.completedLevels.includes(briefLevelDef.id)}
            boosters={progress.boosters}
            onChangeGameMode={handleChangeGameMode}
            onStart={() =>
              runWithFreeDesignGuard(() => launchLevel(activeModal.levelIndex))
            }
            onClose={() =>
              setActiveModal(activeModal.returnTo === 'map' ? { type: 'map' } : { type: 'none' })
            }
          />
        )}

        {activeModal.type === 'shop' && (
          <ShopModal
            lang={lang}
            tokens={progress.blueprintTokens}
            boosters={progress.boosters}
            highestReachedLevel={highestReachedLevel}
            onBuyBooster={handleBuyBooster}
            onClose={() =>
              setActiveModal(activeModal.returnTo === 'map' ? { type: 'map' } : { type: 'none' })
            }
          />
        )}

        {activeModal.type === 'win' && (
          <LevelWinModal
            key={`win-${activeBoardDef.id}-${sessionMode}`}
            lang={lang}
            gameMode={gameMode}
            sessionMode={sessionMode}
            customTitle={
              sessionMode === 'daily'
                ? t.dailyCompletedToday
                : sessionMode === 'weekly' && activeChallengeSpec?.kind === 'weekly'
                  ? activeChallengeSpec.stage.title[lang]
                  : sessionMode === 'bonus' && activeChallengeSpec?.kind === 'bonus'
                    ? activeChallengeSpec.bonus.title[lang]
                    : undefined
            }
            bonusTokensGranted={challengeTokensEarned}
            hasNextWeeklyStage={
              sessionMode === 'weekly' &&
              activeChallengeSpec?.kind === 'weekly' &&
              activeChallengeSpec.stage.stageIndex < 4
            }
            onNextWeeklyStage={
              sessionMode === 'weekly' && activeChallengeSpec?.kind === 'weekly'
                ? () => {
                    const nextIdx = activeChallengeSpec.stage.stageIndex + 1;
                    const nextStage = getWeeklyChallengeStages(getIsoWeekKey())[nextIdx];
                    if (nextStage) {
                      launchChallengeLevel({ kind: 'weekly', stage: nextStage });
                    }
                  }
                : undefined
            }
            onBackToHub={() => {
              const tab: ChallengeHubTab =
                sessionMode === 'weekly'
                  ? 'weekly'
                  : sessionMode === 'bonus'
                    ? 'bonus'
                    : 'daily';
              setActiveModal({ type: 'challenges', initialTab: tab });
            }}
            level={activeBoardDef}
            score={levelScore}
            starsEarned={Math.max(1, calculateStars(levelScore, activeBoardDef.starThresholds))}
            bestScore={
              sessionMode === 'daily'
                ? Math.max(progress.dailyChallenge.bestScore, levelScore)
                : sessionMode === 'weekly' && activeChallengeSpec?.kind === 'weekly'
                  ? Math.max(
                      progress.weeklyChallenge.bestScores[activeChallengeSpec.stage.stageIndex] ?? 0,
                      levelScore
                    )
                  : sessionMode === 'bonus' && activeChallengeSpec?.kind === 'bonus'
                    ? Math.max(
                        progress.bonusBestScores[activeChallengeSpec.bonus.bonusId] ?? 0,
                        levelScore
                      )
                    : activeModeProgress.bestScores[currentLevel.id] ?? levelScore
            }
            movesLeft={movesLeft}
            timeLeft={secondsLeft}
            tokensGained={tokensThisLevel}
            discoveredFurnitureIds={discoveredThisLevel}
            earnedAssetIds={earnedAssetIds}
            onPlaceAsset={(id) => handleOpenFreeDesign(currentLevel.roomId, id)}
            hasMoreLevels={!isChallengeSession && activeLevelIdx < LEVELS.length - 1}
            onDecorate={() => {
              handleOpenFreeDesign(currentLevel.roomId);
            }}
            onReplay={() =>
              isChallengeSession && activeChallengeSpec
                ? launchChallengeLevel(activeChallengeSpec)
                : launchLevel(activeLevelIdx)
            }
            onOpenMap={() => {
              setActiveModal({ type: 'map' });
            }}
            onNextLevel={() => {
              launchLevel(activeLevelIdx + 1);
            }}
          />
        )}

        {activeModal.type === 'lost' && (
          <OutOfMovesModal
            lang={lang}
            gameMode={gameMode}
            sessionMode={sessionMode}
            onOpenChallenges={() => {
              const tab: ChallengeHubTab =
                sessionMode === 'weekly'
                  ? 'weekly'
                  : sessionMode === 'bonus'
                    ? 'bonus'
                    : 'daily';
              setActiveModal({ type: 'challenges', initialTab: tab });
            }}
            level={activeBoardDef}
            foundCount={foundInLevelCount}
            totalCount={totalInLevelCount}
            score={levelScore}
            extraMovesCount={progress.boosters.extraMoves}
            onUseExtraMoves={handleUseExtraMovesOrTime}
            onRetry={() =>
              isChallengeSession && activeChallengeSpec
                ? launchChallengeLevel(activeChallengeSpec)
                : launchLevel(activeLevelIdx)
            }
            onOpenMap={() => {
              setActiveModal({ type: 'map' });
            }}
          />
        )}

        {activeModal.type === 'loginCalendar' && (
          <LazyBoundary
            lang={lang}
            isGameplayActive={
              screen === 'playing' && outcome === 'playing' && (viewMode === 'puzzle' || turnsTaken > 0)
            }
            onClose={() => setActiveModal({ type: 'none' })}
          >
            <LoginCalendarModal
              lang={lang}
              calendar={progress.loginCalendar}
              todayKey={todayDateKey}
              yesterdayKey={yesterdayDateKey}
              onClaim={handleClaimLoginReward}
              onClose={() => setActiveModal({ type: 'none' })}
            />
          </LazyBoundary>
        )}

        {activeModal.type === 'endlessSummary' && (
          <EndlessSummaryModal
            lang={lang}
            runScore={levelScore}
            bestScore={progress.endlessBestScore}
            isNewRecord={endlessIsNewRecord}
            isNewPhaseRecord={endlessIsNewPhaseRecord}
            isNewComboRecord={endlessIsNewComboRecord}
            runBestCombo={endlessRunBestCombo}
            allTimeBestCombo={progress.endlessBestCombo}
            runCount={progress.endlessRunCount}
            tierLabel={t[endlessPhaseInfo.labelKey]}
            runPhase={endlessPhaseInfo.phase}
            highestPhase={progress.endlessStats?.highestPhase ?? endlessPhaseInfo.phase}
            runObstaclesCleared={endlessRunObstacles}
            runChallengesCompleted={endlessRunChallenges}
            runSpecialsCreated={endlessRunSpecials}
            runSpecialCombos={endlessRunSpecialCombos}
            runMoves={endlessRunMoves}
            longestRunMoves={progress.endlessStats?.longestRunMoves ?? endlessRunMoves}
            earnedBadgeLabels={endlessEarnedBadgeLabels}
            onPlayAgain={() => launchEndlessRun()}
            onContinue={() => setActiveModal({ type: 'none' })}
            onGoMenu={() => {
              setActiveModal({ type: 'none' });
              setScreen('title');
            }}
          />
        )}

        {activeModal.type === 'settings' && (
          <SettingsModal
            lang={lang}
            progress={progress}
            musicVolume={progress.musicVolume}
            sfxVolume={progress.sfxVolume}
            highScore={isEndlessMode ? progress.endlessBestScore : progress.highScore}
            levelNumber={screen === 'title' ? activeModeProgress.currentLevel : currentLevel.id}
            blueprintTokens={progress.blueprintTokens}
            onToggleLanguage={toggleLanguage}
            onChangeSfxVolume={(volume) =>
              setProgress((prev) => {
                const nextSfx = clampAudioVolume(volume, prev.sfxVolume);
                return {
                  ...prev,
                  sfxVolume: nextSfx,
                  muted: nextSfx === 0 && prev.musicVolume === 0,
                };
              })
            }
            onChangeMusicVolume={(volume) =>
              setProgress((prev) => {
                const nextMusic = clampAudioVolume(volume, prev.musicVolume);
                return {
                  ...prev,
                  musicVolume: nextMusic,
                  musicEnabled: nextMusic > 0,
                  muted: nextMusic === 0 && prev.sfxVolume === 0,
                };
              })
            }
            onGoMenu={() =>
              runWithFreeDesignGuard(() => {
                setActiveModal({ type: 'none' });
                setScreen('title');
              })
            }
            onOpenMechanicGuide={() => {
              setActiveModal({ type: 'none' });
              setShowMechanicGuide(true);
            }}
            onResetProgress={handleResetProgress}
            onClose={() =>
              setActiveModal(activeModal.returnTo === 'map' ? { type: 'map' } : { type: 'none' })
            }
          />
        )}

        {activeTutorialId &&
          (tutorialPhase === 'success' || tutorialValidation?.valid) &&
          activeModal.type === 'none' &&
          !showMechanicGuide && (
            <MechanicTutorialOverlay
              lang={lang}
              mechanicId={activeTutorialId}
              phase={tutorialPhase}
              targetCells={
                tutorialPhase === 'success'
                  ? successDockContext.targetCells
                  : tutorialValidation?.targetCells ?? []
              }
              suggestedMove={tutorialValidation?.suggestedMove}
              boardRows={activeBoardDef.rows}
              focusTarget={
                tutorialPhase === 'success'
                  ? successDockContext.focusTarget
                  : tutorialValidation?.focusTarget ?? 'board'
              }
              onStartPractice={() => setTutorialPhase('practice')}
              onSkip={dismissTutorial}
              onComplete={dismissTutorial}
            />
          )}

        {showMechanicGuide && (
          <MechanicGuideModal
            lang={lang}
            completedTutorials={progress.completedTutorials}
            maxUnlockedLevel={progress.normal.maxUnlockedLevel}
            onClose={() => setShowMechanicGuide(false)}
          />
        )}

        {pendingFreeDesignLeaveOpen && (
          <div
            role="alertdialog"
            aria-modal="true"
            aria-live="assertive"
            data-testid="free-design-nav-guard"
            className="absolute inset-0 z-[65] flex items-center justify-center bg-[#2E2219]/62 p-4 anim-backdrop-in"
          >
            <div className="w-full max-w-[360px] rounded-2xl border-[2px] border-[#b87b1f] bg-[#FFFDF8] p-4 text-[#432712] shadow-2xl anim-modal-pop">
              <div className="flex items-start gap-2.5">
                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-[#b87b1f]" aria-hidden="true" />
                <div className="min-w-0 flex-1">
                  <p className="font-display text-sm font-bold text-[#432712]">
                    {t.freeDesignUnsavedTitle}
                  </p>
                  <div className="mt-3 flex flex-wrap justify-end gap-2">
                    <button
                      type="button"
                      data-testid="free-design-nav-guard-keep"
                      onClick={handleCancelFreeDesignLeave}
                      className="min-h-[38px] rounded-lg border border-[#c7b090] bg-[#fffdf8] px-3 text-xs font-semibold text-[#432712] hover:bg-[#f2e6d4] cursor-pointer"
                    >
                      {t.freeDesignUnsavedKeep}
                    </button>
                    <button
                      type="button"
                      data-testid="free-design-nav-guard-discard"
                      onClick={handleConfirmFreeDesignLeave}
                      className="min-h-[38px] rounded-lg bg-[#c85b47] px-3 text-xs font-semibold text-[#fffdf8] hover:bg-[#b54d3b] cursor-pointer"
                    >
                      {t.freeDesignUnsavedDiscard}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
