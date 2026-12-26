export type GemColor = 'sapphire' | 'ruby' | 'emerald' | 'amber' | 'amethyst' | 'teal';

export type ElementType = 'fire' | 'water' | 'earth' | 'air' | 'ether';

export type ElementalBoosterKind =
  'fire_blast' | 'water_splash' | 'earth_quake' | 'tornado' | 'fusion_chest';

export interface ElementalFusionResult {
  kind: 'steam' | 'bloom' | 'firestorm' | 'cyclone' | 'magma' | 'nexus';
  titleTr: string;
  titleEn: string;
  bonusPoints: number;
  extraClearKeys: string[];
  accentColor: string;
  elementsInvolved: ElementType[];
  isNexusChest: boolean;
}

export type SpecialType = 'none' | 'line_h' | 'line_v' | 'bomb' | 'rainbow';

export type Language = 'tr' | 'en';

export type IntroMechanic =
  | 'crates'
  | 'lines'
  | 'bomb'
  | 'rainbow'
  | 'chains'
  | 'stones'
  | 'frost'
  | 'conveyor'
  | 'delivery'
  | 'ivy'
  | 'special_combo'
  | 'boss_pulse';

export type LevelArchetype =
  | 'tutorial'
  | 'score_rush'
  | 'crate_hunt'
  | 'stone_breaker'
  | 'frost_clear'
  | 'color_harvest'
  | 'delivery'
  | 'conveyor_flow'
  | 'bomb_craft'
  | 'milestone_boss'
  | 'bonus_puzzle'
  | 'ivy_control'
  | 'chain_break';

export type LevelObjectiveKind =
  | 'score'
  | 'crates'
  | 'frost'
  | 'stones'
  | 'chains'
  | 'color'
  | 'deliver'
  | 'special'
  | 'ivy';

export interface LevelObjective {
  kind: LevelObjectiveKind;
  target: number;
  color?: GemColor;
}

export interface LevelObjectiveProgress {
  score: number;
  cratesOpened: number;
  frostCleared: number;
  stonesCleared: number;
  chainsBroken: number;
  delivered: number;
  specialsCreated: number;
  ivyCleared: number;
  colorCounts: Partial<Record<GemColor, number>>;
}

export interface Tile {
  id: number;
  color: GemColor;
  special: SpecialType;
  isNew?: boolean;
  fallDistance?: number;
  /** Locked/chained tiles cannot be swapped until unlocked by a match or blast */
  chainHp?: number;
  /** Non-matching blueprint scroll / delivery item that exits at bottom deliveryCols */
  isCollectible?: boolean;
}

export interface CellCoord {
  row: number;
  col: number;
}

export interface CrateState {
  id: string;
  furnitureId: string;
  row: number;
  col: number;
  hp: number;
  maxHp: number;
  opened: boolean;
  isReplayToken?: boolean;
}

export interface StoneState {
  id: string;
  row: number;
  col: number;
  hp: number;
  maxHp: number;
  cleared: boolean;
}

export interface ConveyorDef {
  row: number;
  direction: 'left' | 'right';
}

export interface MatchGroup {
  cells: CellCoord[];
  orientation: 'h' | 'v' | 'cluster';
  color: GemColor;
  spawnSpecial: SpecialType;
  anchor: CellCoord;
}

export type BoardShapeName =
  | 'square'
  | 'octagon'
  | 'diamond'
  | 'hourglass'
  | 'u_shape'
  | 'l_shape'
  | 'cross'
  | 'courtyard'
  | 'bridge'
  | 'arena'
  | 'islands'
  | 'corridor'
  | 'terrace'
  | 'twin_islands'
  | 'asymmetric'
  | 'corner_vault';

export interface LevelDef {
  id: number;
  houseId: string;
  roomId: string;
  titleKey: string;
  shape: BoardShapeName;
  rows: number;
  cols: number;
  moves: number;
  numColors: number;
  /** 1-star (minimum win target), 2-star, and 3-star score thresholds */
  starThresholds: [number, number, number];
  holes?: CellCoord[];
  stones?: Array<{ row: number; col: number; hp: number }>;
  chains?: CellCoord[];
  /** Multi-hit chain coordinates (optional overrides with HP 1 or 2) */
  chainSpecs?: Array<{ row: number; col: number; hp: 1 | 2 }>;
  conveyors?: ConveyorDef[];
  crates: Array<{
    furnitureId: string;
    row: number;
    col: number;
    hp: number;
  }>;
  /** Underlying ceramic glaze frost cells (1 or 2 layers) cleared by matching/blasting on them */
  frost?: Array<{ row: number; col: number; hp: 1 | 2 }>;
  /** Initial spreading botanical ivy vine coordinates */
  ivy?: CellCoord[];
  /** Multi-layer flowering rose-ivy vine specs (HP 1 or 2) for Chapter 3–4 & Bosses */
  ivySpecs?: Array<{ row: number; col: number; hp: 1 | 2 }>;
  /** Initial delivery blueprint scroll positions */
  collectibles?: CellCoord[];
  /** Columns whose bottommost playable cell collects delivery items */
  deliveryCols?: number[];
  /** Level archetype tag for UI & variety balancing */
  archetype?: LevelArchetype;
  chapter?: number;
  difficulty?: 1 | 2 | 3 | 4 | 5;
  isBoss?: boolean;
  isMiniBoss?: boolean;
  introMechanic?: IntroMechanic;
  tutorialTip?: { tr: string; en: string };
  objectives?: LevelObjective[];
  rewardTokens?: number;
}

export interface FurnitureStyleOption {
  id: string;
  name: { tr: string; en: string };
  primary: string;
  secondary: string;
  accent: string;
  swatch: string;
}

export type FurnitureKind =
  | 'sofa'
  | 'coffee_table'
  | 'rug'
  | 'floor_lamp'
  | 'platform_bed'
  | 'desk'
  | 'arch_lamp'
  | 'bookshelf'
  | 'plant_monstera'
  | 'sectional_sofa'
  | 'marble_table'
  | 'statement_rug'
  | 'wall_art'
  | 'pendant_light'
  | 'armchair'
  | 'fiddle_tree';

export type FurnitureAnchor = 'floor' | 'rug' | 'wall_left' | 'wall_right' | 'ceiling';
export type FurnitureFacing = 'front_left' | 'front_right' | 'back_left' | 'back_right';
export type SurfaceType = 'floor' | 'wall' | 'tabletop' | 'rug' | 'ceiling';

export interface FurnitureSlotDef {
  /** Unique slot key inside its room (e.g., h1_liv_sofa) */
  id: string;
  houseId: string;
  roomId: string;
  kind: FurnitureKind;
  name: { tr: string; en: string };
  foundInLevel: number;
  /** Explicit architectural anchor plane */
  anchor: FurnitureAnchor;
  /**
   * Normalized coordinate inside the anchor plane:
   * - floor / rug: u ∈ [0,1] (back-left → back-right), v ∈ [0,1] (back-left → front-left)
   * - wall_left / wall_right: u ∈ [0,1] along wall from back corner toward front edge, v ∈ [0,1] height from baseboard to ceiling
   * - ceiling: u ∈ [0,1], v ∈ [0,1] floor coordinate directly beneath the fixture
   */
  anchorU: number;
  anchorV: number;
  widthPct: number;
  heightPct: number;
  /** Optional explicit facing orientation for directional floor seating (default: 'front_left') */
  facing?: FurnitureFacing;
  /** Layer override (0=rug, 1=wall decor, 2=depth-sorted floor items, 3=ceiling) */
  layerOffset?: number;
  styles: [FurnitureStyleOption, FurnitureStyleOption, FurnitureStyleOption];
}

export interface RoomDef {
  id: string;
  houseId: string;
  name: { tr: string; en: string };
  shortName: { tr: string; en: string };
  wallColorA: string;
  wallColorB: string;
  floorColorA: string;
  floorColorB: string;
  trimColor: string;
  accentColor: string;
  archType:
    | 'living'
    | 'kitchen'
    | 'bedroom'
    | 'entry'
    | 'loft'
    | 'studio'
    | 'salon'
    | 'sunroom'
    | 'terrace'
    | 'library';
  slotIds: string[];
}

export interface HouseDef {
  id: string;
  index: number;
  name: { tr: string; en: string };
  subtitle: { tr: string; en: string };
  accentColor: string;
  thumbnail: string;
  roomIds: string[];
  levelRange: [number, number];
}

export interface MapChapterDef {
  id: string;
  index: number;
  name: { tr: string; en: string };
  subtitle: { tr: string; en: string };
  accentColor: string;
  levelRange: [number, number];
  houseId?: string;
}

export type AppScreen = 'title' | 'playing';
export type ViewMode = 'puzzle' | 'free_design';
export type GameOutcome = 'playing' | 'won' | 'lost';
export type GameMode = 'normal' | 'time_attack' | 'endless';
export type ActiveSessionMode = GameMode | 'daily' | 'weekly' | 'bonus';

export interface BoosterInventory {
  hammer: number;
  paintbrush: number;
  extraMoves: number;
  shuffle: number;
}

export interface ModeProgressState {
  currentLevel: number;
  maxUnlockedLevel: number;
  completedLevels: number[];
  bestScores: Record<number, number>;
  stars: Record<number, number>;
}

export interface DailyChallengeState {
  lastCompletedDate: string | null;
  completedDates: string[];
  streak: number;
  bestStreak: number;
  bestScore: number;
}

export interface WeeklyChallengeState {
  weekKey: string;
  completedStages: number[];
  bestScores: Record<number, number>;
  grandRewardClaimed: boolean;
}

export interface RoomSurfacePref {
  wallStyle: number;
  floorStyle: number;
}

export interface LoginCalendarState {
  lastClaimDate: string | null;
  streakDay: number; // 0..7 (count of consecutive claimed days in current 7-day cycle)
  totalDaysClaimed: number;
}

export interface LifetimeStats {
  matchesMade: number;
  bombsTriggered: number;
  rainbowsTriggered: number;
  frostCleared: number;
  ivyCleared: number;
  deliveriesCompleted: number;
  stonesCleared: number;
  chainsBroken: number;
  cratesOpened: number;
  specialCombos: number;
}

export interface EndlessStats {
  highestPhase: number;
  totalObstaclesCleared: number;
  totalChallengesCompleted: number;
  totalSpecialsCreated: number;
  totalSpecialCombos: number;
  longestRunMoves: number;
}

export interface PersistedProgress {
  version: number;
  language: Language;
  preferredMode: GameMode;
  currentHouseIndex: number;
  currentRoomId: string;
  normal: ModeProgressState;
  timeAttack: ModeProgressState;
  score: number;
  highScore: number;
  discoveredFurnitureIds: string[];
  placedStyles: Record<string, number>;
  roomSurfaces: Record<string, RoomSurfacePref>;
  completedHouseIds: string[];
  blueprintTokens: number;
  boosters: BoosterInventory;
  muted: boolean;
  musicEnabled: boolean;
  musicVolume: number;
  sfxVolume: number;
  endlessBestScore: number;
  endlessRunCount: number;
  endlessBestCombo: number;
  endlessStats: EndlessStats;
  dailyChallenge: DailyChallengeState;
  weeklyChallenge: WeeklyChallengeState;
  loginCalendar: LoginCalendarState;
  bonusLevelsCompleted: number[];
  bonusBestScores: Record<number, number>;
  claimedMilestoneIds: string[];
  claimedDesignGoalIds: string[];
  unlockedAchievementIds: string[];
  completedTutorials: string[];
  lifetimeStats: LifetimeStats;
}
