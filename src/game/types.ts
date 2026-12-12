export const BASE_HEIGHT = 480;
export const TILE = 32;
export const LEVEL_COLS = 184;
export const LEVEL_ROWS = 15;
export const LEVEL3_ROWS = 54;
export const LEVEL4_COLS = 44;
export const LEVEL4_ROWS = 45;
export const LEVEL_WIDTH = LEVEL_COLS * TILE;
export const SLIME_BOOST_MAX = 480;
export const BUTTON_3D_COL = 80;
export const BUTTON_3D_ROW = 12;
export const PORTAL_2D_COL = 126;
export const BLOCKADE_COL = 171;
export const FLAG_GOAL_COL = 173;
export const CASTLE_DOOR_COL = 178.5;

export type GameTheme = 'minecraft' | 'lego';

export type LegoHeroId =
  | 'iron_man'
  | 'captain_america'
  | 'thor'
  | 'hulk'
  | 'tom'
  | 'doctor_strange';

export type PlayableCharacterId =
  | 'tom'
  | 'isa'
  | 'jet'
  | 'sylvia'
  | 'jil'
  | 'sven';

export interface HighScoreEntry {
  id: string;
  name: string;
  score: number;
  theme: GameTheme;
  level: number;
  createdAt: string;
}

export enum GAME_STATE {
  START = 'START',
  PLAYING = 'PLAYING',
  VICTORY_SLIDE = 'VICTORY_SLIDE',
  ENTER_DOOR = 'ENTER_DOOR',
  VICTORY = 'VICTORY',
  GAMEOVER = 'GAMEOVER',
}

export type LetterKey = 'B' | 'E' | 'J' | 'O';

export interface DiamondItem {
  x: number;
  y: number;
  w: number;
  h: number;
  collected: boolean;
  bobOffset: number;
}

export interface SlimeballItem {
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  collected: boolean;
  bobOffset: number;
}

export interface SwampBlockEntity {
  id: number;
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  animTimer: number;
  bounceFlash: number;
}

export interface PickaxeItem {
  x: number;
  y: number;
  w: number;
  h: number;
  uses: number;
  collected: boolean;
  bobOffset: number;
}

export interface LetterItem {
  letter: LetterKey;
  x: number;
  y: number;
  w: number;
  h: number;
  vy: number;
  collected: boolean;
  bobOffset: number;
  wrapped?: boolean;
}

export interface PowerupItem {
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  collected: boolean;
}

export interface EnemyEntity {
  id: number;
  type: 'creeper' | 'slime';
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  alive: boolean;
  squishedTimer: number;
  animTimer: number;
  hopTimer: number;
}

export interface FireballEntity {
  id: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  r: number;
  life: number;
  fromPlayer?: boolean;
  projectileKind?: 'fire' | 'electric' | 'doom' | 'orc_axe';
}

export interface ParticleEntity {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  size: number;
  color: string;
  life: number;
}

export interface FloatingTextEntity {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
}

export interface BlockBounce {
  col: number;
  row: number;
  offsetY: number;
}

export interface RedstoneSystem {
  id: string;
  kind: 'bridge_and_door' | 'castle_gate';
  label: string;
  leverCol: number;
  leverRow: number;
  activated: boolean;
  lever1Activated?: boolean;
  lever2Col?: number;
  lever2Row?: number;
  lever2Label?: string;
  lever2Activated?: boolean;
  wireCols: number[];
  wireRow?: number;
  bridgeCols: number[];
  bridgeRow: number;
  doorCol: number;
  doorTopRow: number;
  doorBottomRow: number;
}

export interface SecretPipeSystem {
  entryCol: number;
  entryTopRow: number;
  exitCol: number;
  exitTopRow: number;
  chamberX: number;
  chamberY: number;
  inSecretRoom: boolean;
  used: boolean;
}

export interface GhastBoss {
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
  baseY: number;
  shootTimer: number;
  alive: boolean;
  hp: number;
}

export interface ThreeDButton {
  col: number;
  row: number;
  active: boolean;
  pressed: boolean;
  pressAnim: number;
}

export interface Return2DPortal {
  col: number;
  row: number;
}

export interface PoisonMushroom {
  id: number;
  col: number;
  row: number;
  lane: -1 | 0 | 1;
  hits: number;
  destroyed: boolean;
  hitFlash: number;
}

export interface DkLadder {
  id: number;
  col: number;
  topRow: number;
  bottomRow: number;
  golden?: boolean;
}

export interface DkBarrel {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  rot: number;
  isTnt: boolean;
  droppingLadderId: number | null;
  jumpedOver: boolean;
  alive: boolean;
}

export interface DkConveyor {
  id: number;
  colStart: number;
  colEnd: number;
  row: number;
  dir: 1 | -1;
  speed: number;
}

export interface DkSpring {
  id: number;
  col: number;
  row: number;
  bounceAnim: number;
}

export interface DkHammerItem {
  id: number;
  x: number;
  y: number;
  collected: boolean;
  bobOffset: number;
}

export interface DkRivet {
  id: number;
  col: number;
  row: number;
  popped: boolean;
}

export interface DkSurpriseItem {
  id: number;
  kind: 'umbrella' | 'hat' | 'crown' | 'banana' | 'mystery_box';
  x: number;
  y: number;
  collected: boolean;
  bobOffset: number;
}

export interface PlayerState {
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  vz: number;
  yaw: number;
  pitch: number;
  facing: 1 | -1;
  onGround: boolean;
  poweredUp: boolean;
  pickaxeUses: number;
  swingTimer: number;
  slimeBoostTimer: number;
  invulnTimer: number;
  walkFrame: number;
  coyoteTimer: number;
  jumpBuffer: number;
}

export interface IsaCutscene {
  active: boolean;
  phase: 'waiting' | 'slide' | 'reunion' | 'ghast_approach' | 'abduct' | 'done';
  timer: number;
  isaX: number;
  isaY: number;
  isaFacing: 1 | -1;
  isaMood: 'happy' | 'shocked';
  speechText: string | null;
  ghastVisible: boolean;
  ghastX: number;
  ghastY: number;
  ghastW: number;
  ghastH: number;
  skyDarken: number;
  portalOpen: number;
}

export interface FinalBattleState {
  active: boolean;
  started: boolean;
  defeated: boolean;
  bossType?: 'ghast_king' | 'doctor_doom' | 'white_orc' | 'king_kong';
  bossX: number;
  bossY: number;
  bossBaseY: number;
  bossVy?: number;
  bossW: number;
  bossH: number;
  hp: number;
  maxHp: number;
  hitFlash: number;
  shootTimer: number;
  phaseAngle: number;
  isaX: number;
  isaY: number;
  cageBroken: boolean;
  firePowerUnlocked: boolean;
  fireCooldown: number;
  skyHeroGlow: number;
  sunsetAlpha: number;
  cinemaBars: number;
  cutscenePhase: 'none' | 'boss_explode' | 'rescue' | 'embrace' | 'done';
  cutsceneTimer: number;
  speechText: string | null;
  tomSpeechText: string | null;
}

export interface HopperFlower {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vRot: number;
  color: string;
  size: number;
  life: number;
  isConfetti: boolean;
}

export interface ForkliftState {
  enabled: boolean;
  active: boolean;
  completed: boolean;
  x: number;
  y: number;
  vx: number;
  facing: 1 | -1;
  wheelAngle: number;
  forkHeight: number;
  maxForkHeight: number;
  chestCol: number;
  chestRow: number;
  chestState: 'ground' | 'carried' | 'in_hopper';
  barrierCol: number;
  overheadCol: number;
  hopperCol: number;
  hopperRow: number;
  celebrateTimer: number;
  flowers: HopperFlower[];
}

export interface HealCheckpoint {
  col: number;
  row: number;
  activated: boolean;
  pulseTimer: number;
}

export interface MinecraftChicken {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  minX: number;
  maxX: number;
  facing: 1 | -1;
  animTimer: number;
  eggTimer: number;
}

export interface ChickenEgg {
  id: number;
  x: number;
  y: number;
  vy: number;
  hatchTimer: number;
  hatched: boolean;
}

export interface BabyChick {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  life: number;
  animTimer: number;
}

export interface HudSnapshot {
  state: GAME_STATE;
  theme: GameTheme;
  legoHero: LegoHeroId;
  playerCharacter: PlayableCharacterId;
  level: number;
  score: number;
  diamonds: number;
  slimeballs: number;
  lives: number;
  poweredUp: boolean;
  pickaxeUses: number;
  slimeBoostTimer: number;
  dkHammerTimer?: number;
  collectedLetters: Record<LetterKey, boolean>;
  is3DMode: boolean;
  viewMode3D: 'first-person' | 'third-person';
  is3DUnlocked: boolean;
  is3DButtonNearby: boolean;
  pointerLocked: boolean;
  missingLettersWarning: LetterKey[];
  gameoverReason: string;
  fireballUnlocked: boolean;
  cinemaMode: boolean;
  inForklift: boolean;
  forkliftHasChest: boolean;
  bossBattle: {
    active: boolean;
    bossType?: 'ghast_king' | 'doctor_doom' | 'white_orc' | 'king_kong';
    hp: number;
    maxHp: number;
    defeated: boolean;
  } | null;
}
