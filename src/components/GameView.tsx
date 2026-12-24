import React, { useEffect, useRef, useState } from 'react';
import { buildLevelData, getLevel3SurfaceRow } from '../game/levels';
import {
  get3DButtonScreenRect,
  render2DScene,
  renderCharacterPreviewCanvas,
} from '../game/renderer2d';
import { SoundFX } from '../game/sound';
import { ThreeWorldRenderer } from '../game/threeWorld';
import { World5TowerDefense } from './World5TowerDefense';
import {
  BASE_HEIGHT,
  BLOCKADE_COL,
  BabyChick,
  BlockBounce,
  CASTLE_DOOR_COL,
  ChickenEgg,
  DiamondItem,
  DkBarrel,
  DkConveyor,
  DkHammerItem,
  DkLadder,
  DkRivet,
  DkSpring,
  DkSurpriseItem,
  EnemyEntity,
  FLAG_GOAL_COL,
  FinalBattleState,
  FireballEntity,
  FloatingTextEntity,
  ForkliftState,
  GAME_STATE,
  GameTheme,
  GhastBoss,
  HealCheckpoint,
  HighScoreEntry,
  HudSnapshot,
  IsaCutscene,
  LEVEL_COLS,
  LEVEL_ROWS,
  LegoHeroId,
  LetterItem,
  LetterKey,
  MinecraftChicken,
  ParticleEntity,
  PickaxeItem,
  PlayableCharacterId,
  PlayerState,
  PoisonMushroom,
  PowerupItem,
  RedstoneSystem,
  Return2DPortal,
  SLIME_BOOST_MAX,
  SecretPipeSystem,
  SlimeballItem,
  SwampBlockEntity,
  TILE,
  ThreeDButton,
} from '../game/types';

const CHARACTER_OPTIONS: Array<{
  id: PlayableCharacterId;
  name: string;
  shortName: string;
  role: string;
  weaponLabel: string;
  weaponEmoji: string;
  accent: string;
  swatch: string;
}> = [
  {
    id: 'tom',
    name: 'Tom',
    shortName: 'TOM',
    role: 'Magische Schoffel',
    weaponLabel: 'SCHOFFEL',
    weaponEmoji: '✨',
    accent: 'border-[#15803d] bg-[#dcfce7]',
    swatch: '#6f2939',
  },
  {
    id: 'isa',
    name: 'Isa',
    shortName: 'ISA',
    role: 'Prinses · Bloemenstaf',
    weaponLabel: 'BLOEMENSTAF',
    weaponEmoji: '🌸',
    accent: 'border-[#db2777] bg-[#fce7f3]',
    swatch: '#f472b6',
  },
  {
    id: 'jet',
    name: 'Jet',
    shortName: 'JET',
    role: 'Advocaat · Wetboek',
    weaponLabel: 'WETBOEK',
    weaponEmoji: '📖',
    accent: 'border-[#111827] bg-[#e5e7eb]',
    swatch: '#1f2937',
  },
  {
    id: 'sylvia',
    name: 'Sylvia',
    shortName: 'SYLVIA',
    role: 'Avonturier · Sterstaf',
    weaponLabel: 'STERSTAF',
    weaponEmoji: '⭐',
    accent: 'border-[#0f766e] bg-[#ccfbf1]',
    swatch: '#14b8a6',
  },
  {
    id: 'jil',
    name: 'Jil',
    shortName: 'JIL',
    role: 'Verpleegster',
    weaponLabel: 'ZORGSTAF',
    weaponEmoji: '🩺',
    accent: 'border-[#0284c7] bg-[#e0f2fe]',
    swatch: '#ef4444',
  },
  {
    id: 'sven',
    name: 'Sven',
    shortName: 'SVEN',
    role: 'Elektricien · Elektriciteit',
    weaponLabel: 'ELEKTRICITEIT',
    weaponEmoji: '⚡',
    accent: 'border-[#0284c7] bg-[#e0f2fe]',
    swatch: '#facc15',
  },
];

const LEGO_HERO_OPTIONS: Array<{
  id: LegoHeroId;
  name: string;
  shortName: string;
  accent: string;
  swatch: string;
}> = [
  { id: 'iron_man', name: 'Iron Man', shortName: 'IRON MAN', accent: 'border-[#dc2626] bg-[#fee2e2]', swatch: '#dc2626' },
  { id: 'captain_america', name: 'Captain America', shortName: 'CAP AMERICA', accent: 'border-[#1d4ed8] bg-[#dbeafe]', swatch: '#1d4ed8' },
  { id: 'thor', name: 'Thor', shortName: 'THOR', accent: 'border-[#475569] bg-[#f1f5f9]', swatch: '#64748b' },
  { id: 'hulk', name: 'Hulk', shortName: 'HULK', accent: 'border-[#15803d] bg-[#dcfce7]', swatch: '#22c55e' },
  { id: 'tom', name: 'Tom', shortName: 'TOM', accent: 'border-[#15803d] bg-[#dcfce7]', swatch: '#6f2939' },
  { id: 'doctor_strange', name: 'Doctor Strange', shortName: 'DR. STRANGE', accent: 'border-[#7c2d12] bg-[#ffedd5]', swatch: '#b91c1c' },
];

const HIGHSCORE_STORAGE_KEY = 'super_mand_craft_highscores_v1';
const LEGACY_HIGHSCORE_STORAGE_KEY = 'super_tom_craft_highscores_v1';
const PROGRESS_STORAGE_KEY = 'super_mand_craft_unlocked_world_v1';

const WORLD_CODES: Record<2 | 3 | 4 | 5, string> = {
  2: 'GHAST-21',
  3: 'ORK-37',
  4: 'KONG-49',
  5: 'CRAFT-55',
};
const MASTER_WORLD_CODE = 'MAND-99';

function loadUnlockedWorld(): 1 | 2 | 3 | 4 | 5 {
  try {
    const raw = window.localStorage.getItem(PROGRESS_STORAGE_KEY);
    const n = raw ? Number(raw) : 1;
    if (n >= 5) return 5;
    if (n === 4) return 4;
    if (n === 3) return 3;
    if (n === 2) return 2;
    return 1;
  } catch {
    return 1;
  }
}

function saveUnlockedWorld(world: 1 | 2 | 3 | 4 | 5): 1 | 2 | 3 | 4 | 5 {
  const current = loadUnlockedWorld();
  const next = (world > current ? world : current) as 1 | 2 | 3 | 4 | 5;
  try {
    window.localStorage.setItem(PROGRESS_STORAGE_KEY, String(next));
  } catch {
    // Ignore storage errors
  }
  return next;
}

function resolveWorldCode(raw: string): 2 | 3 | 4 | 5 | null {
  const cleaned = raw.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (!cleaned) return null;
  if (cleaned === 'GHAST21') return 2;
  if (cleaned === 'ORK37') return 3;
  if (cleaned === 'KONG49') return 4;
  if (cleaned === 'CRAFT55') return 5;
  if (cleaned === 'MAND99') return 5;
  return null;
}

function getRewardCodeForClearedLevel(level: number): {
  code: string;
  targetLabel: string;
} {
  if (level === 1) return { code: WORLD_CODES[2], targetLabel: 'Wereld 2' };
  if (level === 2) return { code: WORLD_CODES[3], targetLabel: 'Wereld 3' };
  if (level === 3) return { code: WORLD_CODES[4], targetLabel: 'Wereld 4' };
  if (level === 4) return { code: WORLD_CODES[5], targetLabel: 'Wereld 5' };
  return { code: MASTER_WORLD_CODE, targetLabel: 'alle 5 werelden' };
}

function loadHighScores(): HighScoreEntry[] {
  try {
    const raw =
      window.localStorage.getItem(HIGHSCORE_STORAGE_KEY) ??
      window.localStorage.getItem(LEGACY_HIGHSCORE_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is HighScoreEntry =>
          Boolean(item) &&
          typeof item.name === 'string' &&
          typeof item.score === 'number' &&
          Number.isFinite(item.score) &&
          item.score > 0,
      )
      .map(
        (item): HighScoreEntry => ({
          id:
            typeof item.id === 'string'
              ? item.id
              : `${item.score}-${Math.random()}`,
          name: item.name.slice(0, 18),
          score: Math.floor(item.score),
          theme: item.theme === 'lego' ? 'lego' : 'minecraft',
          level:
            item.level === 5
              ? 5
              : item.level === 4
                ? 4
                : item.level === 3
                  ? 3
                  : item.level === 2
                    ? 2
                    : 1,
          createdAt:
            typeof item.createdAt === 'string'
              ? item.createdAt
              : new Date().toISOString(),
        }),
      )
      .sort((a, b) => b.score - a.score)
      .slice(0, 3);
  } catch {
    return [];
  }
}

function saveHighScores(list: HighScoreEntry[]) {
  try {
    window.localStorage.setItem(
      HIGHSCORE_STORAGE_KEY,
      JSON.stringify(list.slice(0, 3)),
    );
  } catch {
    // Ignore storage quota / private-mode errors
  }
}

function qualifiesForTop3(score: number, list: HighScoreEntry[]): boolean {
  if (score <= 0) return false;
  if (list.length < 3) return true;
  return score > list[2].score;
}

const CharacterSpritePreview: React.FC<{
  theme: GameTheme;
  playerCharacter: PlayableCharacterId;
  legoHero: LegoHeroId;
  size?: number;
  className?: string;
}> = ({ theme, playerCharacter, legoHero, size = 40, className = '' }) => {
  const ref = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    renderCharacterPreviewCanvas(canvas, {
      theme,
      playerCharacter,
      legoHero,
      worldTime: 18,
    });
  }, [theme, playerCharacter, legoHero]);
  return (
    <canvas
      ref={ref}
      width={size}
      height={size}
      className={className}
      style={{ imageRendering: 'pixelated' }}
    />
  );
};

export const GameView: React.FC = () => {
  const canvas2DRef = useRef<HTMLCanvasElement | null>(null);
  const threeMountRef = useRef<HTMLDivElement | null>(null);
  const threeRendererRef = useRef<ThreeWorldRenderer | null>(null);

  const [hud, setHud] = useState<HudSnapshot>({
    state: GAME_STATE.START,
    theme: 'minecraft',
    legoHero: 'iron_man',
    playerCharacter: 'tom',
    level: 1,
    score: 0,
    diamonds: 0,
    slimeballs: 0,
    lives: 3,
    poweredUp: false,
    pickaxeUses: 0,
    slimeBoostTimer: 0,
    collectedLetters: { B: false, E: false, J: false, O: false },
    is3DMode: false,
    viewMode3D: 'first-person',
    is3DUnlocked: false,
    is3DButtonNearby: false,
    pointerLocked: false,
    missingLettersWarning: [],
    gameoverReason:
      'Geen zorgen Tom! Probeer het gewoon nog een keer, je bent er bijna!',
    fireballUnlocked: false,
    bossBattle: null,
    cinemaMode: false,
    inForklift: false,
    forkliftHasChest: false,
  });

  const [muted, setMuted] = useState(false);
  const [transitionFlash, setTransitionFlash] = useState(false);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [world5Active, setWorld5Active] = useState(false);
  const [unlockedWorld, setUnlockedWorld] = useState<1 | 2 | 3 | 4 | 5>(() =>
    loadUnlockedWorld(),
  );
  const [startWorld, setStartWorld] = useState<1 | 2 | 3 | 4 | 5>(() =>
    loadUnlockedWorld(),
  );
  const [worldCodeInput, setWorldCodeInput] = useState('');
  const [worldCodeFeedback, setWorldCodeFeedback] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);
  const [codeCopied, setCodeCopied] = useState(false);
  const [highScores, setHighScores] = useState<HighScoreEntry[]>(() =>
    loadHighScores(),
  );
  const [playerNameInput, setPlayerNameInput] = useState('Tom');
  const [scoreSaved, setScoreSaved] = useState(false);

  const onUnlockWorldRef = useRef<(world: 1 | 2 | 3 | 4 | 5) => void>(() => {});
  onUnlockWorldRef.current = (world: 1 | 2 | 3 | 4 | 5) => {
    const updated = saveUnlockedWorld(world);
    setUnlockedWorld(updated);
    setStartWorld((prev) => (updated > prev ? updated : prev));
  };

  const handleRedeemWorldCode = (e: React.FormEvent) => {
    e.preventDefault();
    const target = resolveWorldCode(worldCodeInput);
    if (!target) {
      setWorldCodeFeedback({
        ok: false,
        text: 'Onbekende code. Controleer je wereld-code en probeer opnieuw.',
      });
      return;
    }
    const updated = saveUnlockedWorld(target);
    setUnlockedWorld(updated);
    setStartWorld(target);
    setWorldCodeInput('');
    setWorldCodeFeedback({
      ok: true,
      text: `Wereld ${target} vrijgespeeld! Je kunt nu verder spelen vanaf Wereld ${target}.`,
    });
  };

  const handleCopyRewardCode = (code: string) => {
    try {
      navigator.clipboard?.writeText(code);
    } catch {
      // Ignore clipboard permission restrictions
    }
    setCodeCopied(true);
    window.setTimeout(() => setCodeCopied(false), 2200);
  };

  useEffect(() => {
    if (
      hud.state === GAME_STATE.PLAYING ||
      hud.state === GAME_STATE.START
    ) {
      setScoreSaved(false);
      setCodeCopied(false);
    }
  }, [hud.state]);

  const handleSaveHighScore = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (scoreSaved || !qualifiesForTop3(hud.score, highScores)) return;
    const cleanName = playerNameInput.trim().slice(0, 18) || 'Tom';
    const nextEntry: HighScoreEntry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name: cleanName,
      score: Math.floor(hud.score),
      theme: hud.theme,
      level: hud.level,
      createdAt: new Date().toISOString(),
    };
    const updated = [...highScores, nextEntry]
      .sort((a, b) => b.score - a.score)
      .slice(0, 3);
    setHighScores(updated);
    saveHighScores(updated);
    setScoreSaved(true);
  };

  useEffect(() => {
    if (hud.is3DMode) {
      threeRendererRef.current?.resize();
    }
  }, [hud.is3DMode]);

  const actionsRef = useRef<{
    startNewGame: (worldNum?: 1 | 2 | 3 | 4 | 5) => void;
    goToMenu: () => void;
    setTheme: (theme: GameTheme) => void;
    setLegoHero: (hero: LegoHeroId) => void;
    setPlayerCharacter: (character: PlayableCharacterId) => void;
    retryLevel: () => void;
    nextLevel: () => void;
    toggleMute: () => void;
    toggle3DMode: (forceValue?: boolean) => void;
    usePickaxeOrInteract: () => void;
    shootFireball: () => void;
    setKey: (k: 'left' | 'right' | 'up' | 'down' | 'jump', v: boolean) => void;
  } | null>(null);

  useEffect(() => {
    const canvas2D = canvas2DRef.current;
    const threeMount = threeMountRef.current;
    if (!canvas2D || !threeMount) return;

    const ctx = canvas2D.getContext('2d');
    if (!ctx) return;

    const sfx = new SoundFX();

    let logicalWidth = 854;
    const logicalHeight = BASE_HEIGHT;

    const resizeCanvas = () => {
      const aspect = window.innerWidth / Math.max(1, window.innerHeight);
      logicalWidth = Math.max(480, Math.round(BASE_HEIGHT * aspect));
      canvas2D.width = logicalWidth;
      canvas2D.height = logicalHeight;
      ctx.imageSmoothingEnabled = false;
      threeRendererRef.current?.resize();
    };
    window.addEventListener('resize', resizeCanvas);
    resizeCanvas();

    // Mutable Game Engine State
    let state: GAME_STATE = GAME_STATE.START;
    let theme: GameTheme = 'minecraft';
    let legoHero: LegoHeroId = 'iron_man';
    let playerCharacter: PlayableCharacterId = 'tom';
    sfx.setGameStateGetter(() => state);

    let currentLevel = 1;
    let buildId = 1;
    let score = 0;
    let diamondCount = 0;
    let slimeballCount = 0;
    let lives = 3;
    let cameraX = 0;
    let cameraY = 0;
    let worldTime = 0;
    let screenShake = 0;
    let is3DMode = false;
    let is3DUnlocked = false;
    let button3DCooldown = 0;
    let portal2DCooldown = 0;
    let transitionAlpha = 1;
    let pointerLocked = false;
    let gameoverReason =
      'Geen zorgen Tom! Probeer het gewoon nog een keer, je bent er bijna!';

    let grid: number[][] = [];
    let letterBlockMap: Record<string, LetterKey> = {};
    let letterItems: LetterItem[] = [];
    let collectedLetters: Record<LetterKey, boolean> = {
      B: false,
      E: false,
      J: false,
      O: false,
    };
    let diamonds: DiamondItem[] = [];
    let slimeballs: SlimeballItem[] = [];
    let swampBlocks: SwampBlockEntity[] = [];
    let pickaxeItems: PickaxeItem[] = [];
    let enemies: EnemyEntity[] = [];
    let chickens: MinecraftChicken[] = [];
    let chickenEggs: ChickenEgg[] = [];
    let babyChicks: BabyChick[] = [];
    let nextEggId = 1;
    let nextChickId = 1;
    let poisonMushrooms: PoisonMushroom[] = [];
    let fireballs: FireballEntity[] = [];
    let nextFireballId = 1;
    let powerups: PowerupItem[] = [];
    let particles: ParticleEntity[] = [];
    let floatingTexts: FloatingTextEntity[] = [];
    let blockBounces: BlockBounce[] = [];
    let confetti: Array<{
      x: number;
      y: number;
      vx: number;
      vy: number;
      size: number;
      color: string;
      rot: number;
    }> = [];

    let redstoneSystems: RedstoneSystem[] = [];
    let secretPipeSystem: SecretPipeSystem | null = null;
    let ghastBoss: GhastBoss | null = null;
    let threeDButton: ThreeDButton | null = null;
    let return2DPortal: Return2DPortal | null = null;
    let isaCutscene: IsaCutscene | null = null;
    let finalBattle: FinalBattleState | null = null;
    let forklift: ForkliftState | null = null;
    let healPoint: HealCheckpoint | null = null;
    let bossCheckpointReached = false;
    let slowMoFactor = 1;
    let slowMoStepAcc = 0;
    let slowMoSoundCooldown = 0;
    let svenZapCooldown = 0;
    let dkLadders: DkLadder[] = [];
    let dkBarrels: DkBarrel[] = [];
    let dkConveyors: DkConveyor[] = [];
    let dkSprings: DkSpring[] = [];
    let dkHammers: DkHammerItem[] = [];
    let dkRivets: DkRivet[] = [];
    let dkSurprises: DkSurpriseItem[] = [];
    let dkHammerTimer = 0;
    let dkBarrelSpawnTimer = 50;
    let nextBarrelId = 1;
    let onLadder = false;
    let level4CamAnchorY = 0;

    const checkpoint = {
      x: 78 * TILE,
      y: 11 * TILE,
      activated: false,
    };

    const flagGoal = {
      x: FLAG_GOAL_COL * TILE + 12,
      blockadeX: BLOCKADE_COL * TILE + 8,
      topY: 3 * TILE,
      bottomY: 13 * TILE,
      flagY: 3 * TILE + 8,
      reached: false,
      warningTimer: 0,
    };

    const castleDoor = {
      x: CASTLE_DOOR_COL * TILE,
      y: 10 * TILE,
      w: TILE * 2,
      h: TILE * 3,
    };

    const player: PlayerState = {
      x: 3 * TILE,
      y: 10 * TILE,
      z: 0,
      w: 24,
      h: 30,
      vx: 0,
      vy: 0,
      vz: 0,
      yaw: -Math.PI / 2,
      pitch: 0,
      facing: 1,
      onGround: false,
      poweredUp: false,
      pickaxeUses: 0,
      swingTimer: 0,
      slimeBoostTimer: 0,
      invulnTimer: 0,
      walkFrame: 0,
      coyoteTimer: 0,
      jumpBuffer: 0,
    };

    const keys = {
      left: false,
      right: false,
      up: false,
      down: false,
      strafeLeft: false,
      strafeRight: false,
      jump: false,
      jumpJustPressed: false,
    };

    const allLettersCollected = () =>
      collectedLetters.B &&
      collectedLetters.E &&
      collectedLetters.J &&
      collectedLetters.O;

    const getMissingLettersList = () =>
      (['B', 'E', 'J', 'O'] as LetterKey[]).filter((l) => !collectedLetters[l]);

    const getViewMode3D = (): 'first-person' | 'third-person' =>
      currentLevel === 2 ? 'third-person' : 'first-person';

    const isSvenMode = () =>
      theme === 'minecraft' && playerCharacter === 'sven';

    const isMarioEnding = () =>
      theme === 'minecraft' && playerCharacter !== 'tom';

    const activeHeroName = () => {
      if (theme === 'lego') {
        return (
          LEGO_HERO_OPTIONS.find((h) => h.id === legoHero)?.name ?? 'Tom'
        );
      }
      return (
        CHARACTER_OPTIONS.find((c) => c.id === playerCharacter)?.name ?? 'Tom'
      );
    };

    const activeHeroNameUpper = () => activeHeroName().toUpperCase();

    const syncHud = () => {
      const btnNearby = Boolean(
        threeDButton &&
          Math.abs(player.x / TILE - threeDButton.col) <= 14,
      );
      setHud({
        state,
        theme,
        legoHero,
        playerCharacter,
        level: currentLevel,
        score,
        diamonds: diamondCount,
        slimeballs: slimeballCount,
        lives,
        poweredUp: player.poweredUp,
        pickaxeUses: player.pickaxeUses,
        slimeBoostTimer: player.slimeBoostTimer,
        dkHammerTimer,
        collectedLetters: { ...collectedLetters },
        is3DMode,
        viewMode3D: getViewMode3D(),
        is3DUnlocked,
        is3DButtonNearby: btnNearby,
        pointerLocked,
        missingLettersWarning:
          flagGoal.warningTimer > 0 && !allLettersCollected()
            ? getMissingLettersList()
            : [],
        gameoverReason,
        fireballUnlocked: Boolean(
          finalBattle?.firePowerUnlocked && !finalBattle.defeated,
        ),
        bossBattle: finalBattle
          ? {
              active: finalBattle.started,
              hp: finalBattle.hp,
              maxHp: finalBattle.maxHp,
              defeated: finalBattle.defeated,
              bossType: finalBattle.bossType,
            }
          : null,
        cinemaMode: Boolean(
          state === GAME_STATE.VICTORY_SLIDE &&
            (currentLevel === 2 || currentLevel === 3 || currentLevel === 4) &&
            finalBattle &&
            finalBattle.cutscenePhase !== 'none' &&
            finalBattle.cutscenePhase !== 'done',
        ),
        inForklift: Boolean(forklift?.active),
        forkliftHasChest: forklift?.chestState === 'carried',
      });
    };

    const buildLevel = (levelNum: number) => {
      currentLevel = levelNum;
      buildId++;
      const built = buildLevelData(levelNum);
      grid = built.grid;
      letterBlockMap = built.letterBlockMap;
      diamonds = built.diamonds;
      slimeballs = built.slimeballs;
      swampBlocks = built.swampBlocks;
      pickaxeItems = built.pickaxeItems;
      enemies = built.enemies;
      chickens = built.chickens;
      chickenEggs = [];
      babyChicks = [];
      poisonMushrooms = built.poisonMushrooms;
      redstoneSystems = built.redstoneSystems;
      secretPipeSystem = built.secretPipeSystem;
      ghastBoss = built.ghastBoss;
      threeDButton = built.threeDButton;
      return2DPortal = built.return2DPortal;
      dkLadders = built.dkLadders;
      dkConveyors = built.dkConveyors;
      dkSprings = built.dkSprings;
      dkHammers = built.dkHammers;
      dkRivets = built.dkRivets;
      dkSurprises = built.dkSurprises;
      dkBarrels = [];
      dkHammerTimer = 0;
      dkBarrelSpawnTimer = 50;
      onLadder = false;
      slowMoFactor = 1;
      slowMoStepAcc = 0;
      slowMoSoundCooldown = 0;

      letterItems = built.initialLetterItems;
      collectedLetters = { B: false, E: false, J: false, O: false };
      fireballs = [];
      powerups = [];
      particles = [];
      floatingTexts = [];
      blockBounces = [];
      screenShake = 0;

      checkpoint.x =
        levelNum === 4 ? 6 * TILE : levelNum === 3 ? 82 * TILE : 78 * TILE;
      checkpoint.y =
        levelNum === 4
          ? 12 * TILE
          : levelNum === 3
            ? (getLevel3SurfaceRow(82) - 2) * TILE
            : 11 * TILE;
      checkpoint.activated = false;
      flagGoal.reached = false;
      flagGoal.warningTimer = 0;
      flagGoal.topY = levelNum === 3 ? 2 * TILE : 3 * TILE;
      flagGoal.bottomY = levelNum === 3 ? 11 * TILE : 13 * TILE;
      flagGoal.flagY = flagGoal.topY + 8;
      castleDoor.y = levelNum === 3 ? 8 * TILE : 10 * TILE;

      if (levelNum === 1) {
        isaCutscene = {
          active: true,
          phase: 'waiting',
          timer: 0,
          isaX: (CASTLE_DOOR_COL - 2.2) * TILE,
          isaY: 13 * TILE - 30,
          isaFacing: -1,
          isaMood: 'happy',
          speechText: null,
          ghastVisible: false,
          ghastX: (CASTLE_DOOR_COL + 8) * TILE,
          ghastY: -60,
          ghastW: 48,
          ghastH: 48,
          skyDarken: 0,
          portalOpen: 0,
        };
        finalBattle = null;
      } else if (levelNum === 4) {
        isaCutscene = null;
        finalBattle = {
          active: true,
          started: false,
          defeated: false,
          bossType: 'king_kong',
          bossX: 20 * TILE,
          bossY: 6 * TILE - 76,
          bossBaseY: 6 * TILE - 76,
          bossVy: 0,
          bossW: 68,
          bossH: 76,
          hp: 6,
          maxHp: 6,
          hitFlash: 0,
          shootTimer: 85,
          phaseAngle: 0,
          isaX: 21.5 * TILE,
          isaY: 3 * TILE - 30,
          cageBroken: true,
          firePowerUnlocked: false,
          fireCooldown: 0,
          skyHeroGlow: 0,
          sunsetAlpha: 0,
          cinemaBars: 0,
          cutscenePhase: 'none',
          cutsceneTimer: 0,
          speechText: isMarioEnding()
            ? 'MAMMA MIA! HELP BOVENOP!'
            : `${activeHeroNameUpper()}! KLIM NAAR DE TOP!`,
          tomSpeechText: null,
        };
      } else if (levelNum === 3) {
        isaCutscene = null;
        finalBattle = {
          active: true,
          started: false,
          defeated: false,
          bossType: 'white_orc',
          bossX: 174 * TILE,
          bossY: 11 * TILE - 74,
          bossBaseY: 11 * TILE - 74,
          bossVy: 0,
          bossW: 64,
          bossH: 74,
          hp: 6,
          maxHp: 6,
          hitFlash: 0,
          shootTimer: 75,
          phaseAngle: 0,
          isaX: (CASTLE_DOOR_COL + 0.5) * TILE,
          isaY: 11 * TILE - 30,
          cageBroken: true,
          firePowerUnlocked: false,
          fireCooldown: 0,
          skyHeroGlow: 0,
          sunsetAlpha: 0,
          cinemaBars: 0,
          cutscenePhase: 'none',
          cutsceneTimer: 0,
          speechText: null,
          tomSpeechText: null,
        };
      } else {
        isaCutscene = null;
        finalBattle = {
          active: true,
          started: false,
          defeated: false,
          bossType: theme === 'lego' ? 'doctor_doom' : 'ghast_king',
          bossX: 176.5 * TILE,
          bossY: 5.0 * TILE,
          bossBaseY: 5.0 * TILE,
          bossW: 68,
          bossH: 68,
          hp: 5,
          maxHp: 5,
          hitFlash: 0,
          shootTimer: 70,
          phaseAngle: 0,
          isaX: (CASTLE_DOOR_COL + 0.5) * TILE,
          isaY: 13 * TILE - 30,
          cageBroken: false,
          firePowerUnlocked: false,
          fireCooldown: 0,
          skyHeroGlow: 0,
          sunsetAlpha: 0,
          cinemaBars: 0,
          cutscenePhase: 'none',
          cutsceneTimer: 0,
          speechText: isMarioEnding()
            ? 'MAMMA MIA! HELP ME!!'
            : `${activeHeroNameUpper()}! HELP ME!!`,
          tomSpeechText: null,
        };
      }

      if (levelNum === 2) {
        forklift = {
          enabled: true,
          active: false,
          completed: false,
          x: 80 * TILE,
          y: 13 * TILE,
          vx: 0,
          facing: 1,
          wheelAngle: 0,
          forkHeight: 0,
          maxForkHeight: 148,
          chestCol: 92,
          chestRow: 12,
          chestState: 'ground',
          barrierCol: 100,
          overheadCol: 111,
          hopperCol: 121,
          hopperRow: 7,
          celebrateTimer: 0,
          flowers: [],
        };
        healPoint = {
          col: 169,
          row: 12,
          activated: false,
          pulseTimer: 0,
        };
      } else if (levelNum === 3) {
        forklift = null;
        healPoint = {
          col: 161,
          row: getLevel3SurfaceRow(161) - 1,
          activated: false,
          pulseTimer: 0,
        };
      } else if (levelNum === 4) {
        forklift = null;
        healPoint = {
          col: 6,
          row: 13,
          activated: false,
          pulseTimer: 0,
        };
      } else {
        forklift = null;
        healPoint = null;
      }
      bossCheckpointReached = false;
    };

    const getGridRows = () => grid.length || LEVEL_ROWS;
    const getGridCols = () => grid[0]?.length || LEVEL_COLS;
    const getLevelWidth = () => getGridCols() * TILE;

    const getSmoothLevel3SurfaceY = (worldX: number) => {
      const c = Math.max(0, Math.min(LEVEL_COLS, worldX / TILE));
      let row = 11;
      if (c <= 7) row = 48;
      else if (c <= 51) row = 48 - ((c - 7) / 45) * 11;
      else if (c <= 60) row = 37;
      else if (c <= 113) row = 37 - ((c - 60) / 54) * 15;
      else if (c <= 122) row = 22;
      else if (c <= 163) row = 22 - ((c - 122) / 42) * 11;
      return row * TILE;
    };

    const resetPlayerToSpawn = () => {
      onLadder = false;
      dkBarrels = [];
      dkHammerTimer = 0;
      if (checkpoint.activated) {
        player.x = checkpoint.x;
        player.y = checkpoint.y - 16;
      } else if (currentLevel === 4) {
        player.x = 4 * TILE;
        player.y = 42 * TILE - player.h;
      } else if (currentLevel === 3) {
        player.x = 3 * TILE;
        player.y = getLevel3SurfaceRow(3) * TILE - player.h;
      } else {
        player.x = 3 * TILE;
        player.y = 10 * TILE;
      }
      player.z = 0;
      player.vx = 0;
      player.vy = 0;
      player.vz = 0;
      player.yaw = -Math.PI / 2;
      player.pitch = 0;
      player.onGround = false;
      player.invulnTimer = 90;
      if (forklift && forklift.enabled && !forklift.completed) {
        forklift.active = false;
        forklift.x = 80 * TILE;
        forklift.vx = 0;
        forklift.facing = 1;
        forklift.wheelAngle = 0;
        forklift.forkHeight = 0;
        forklift.chestState = 'ground';
        forklift.celebrateTimer = 0;
        forklift.flowers = [];
      }
      const maxCamX = Math.max(0, getLevelWidth() - logicalWidth);
      cameraX = Math.max(0, Math.min(maxCamX, player.x - logicalWidth * 0.35));
      if (currentLevel === 3) {
        const maxCamY = Math.max(0, getGridRows() * TILE - logicalHeight);
        const slopeGroundY = getSmoothLevel3SurfaceY(player.x + player.w / 2);
        cameraY = Math.max(
          0,
          Math.min(maxCamY, slopeGroundY - logicalHeight * 0.72),
        );
      } else if (currentLevel === 4) {
        const maxCamY = Math.max(0, getGridRows() * TILE - logicalHeight);
        level4CamAnchorY = Math.max(
          0,
          Math.min(maxCamY, player.y + player.h - logicalHeight * 0.78),
        );
        cameraY = level4CamAnchorY;
      } else {
        cameraY = 0;
      }
    };

    const toggle3DMode = (forceValue?: boolean) => {
      const next = typeof forceValue === 'boolean' ? forceValue : !is3DMode;
      if (next === is3DMode) return;

      is3DMode = next;
      if (next) {
        is3DUnlocked = true;
        transitionAlpha = 0;
        if (threeDButton) threeDButton.pressed = true;
        if (!threeRendererRef.current) {
          threeRendererRef.current = new ThreeWorldRenderer(threeMount);
        }
        player.z = 0;
        player.yaw = -Math.PI / 2;
        player.pitch = 0;
        sfx.enter3DMode();
        addFloatingText(
          player.x + 12,
          player.y - 24,
          '✨ VERRASSING!! ✨',
          '#38bdf8',
        );
      } else {
        if (document.pointerLockElement) {
          document.exitPointerLock?.();
        }
        player.z = 0;
        player.pitch = 0;
        sfx.exit3DMode();
      }

      setTransitionFlash(true);
      window.setTimeout(() => setTransitionFlash(false), 320);
      syncHud();
    };

    const startLevel = (levelNum = 1, keepStats = false) => {
      sfx.unlock();
      sfx.startBgm();
      is3DMode = false;
      is3DUnlocked = false;
      button3DCooldown = 0;
      portal2DCooldown = 0;
      svenZapCooldown = 0;
      transitionAlpha = 1;
      if (!keepStats) {
        score = 0;
        diamondCount = 0;
        slimeballCount = 0;
        lives = 3;
        player.poweredUp = false;
      }
      player.pickaxeUses = 0;
      player.swingTimer = 0;
      player.slimeBoostTimer = 0;
      player.w = 24;
      player.h = 30;
      buildLevel(levelNum);
      resetPlayerToSpawn();
      player.invulnTimer = 0;
      confetti = [];
      state = GAME_STATE.PLAYING;
      syncHud();
    };

    const triggerVictory = () => {
      const nextUnlock = (
        currentLevel < 5 ? currentLevel + 1 : 5
      ) as 1 | 2 | 3 | 4 | 5;
      saveUnlockedWorld(nextUnlock);
      onUnlockWorldRef.current(nextUnlock);
      state = GAME_STATE.VICTORY;
      syncHud();
    };

    const startNewGame = (worldNum: 1 | 2 | 3 | 4 | 5 = 1) => {
      const maxUnlocked = loadUnlockedWorld();
      const allowedWorld = (
        worldNum > maxUnlocked ? maxUnlocked : worldNum
      ) as 1 | 2 | 3 | 4 | 5;
      if (allowedWorld === 5) {
        sfx.stopBgm();
        state = GAME_STATE.START;
        syncHud();
        setWorld5Active(true);
        return;
      }
      setWorld5Active(false);
      startLevel(allowedWorld, false);
    };

    const isSolidTile = (col: number, row: number) => {
      if (row < 0 || row >= getGridRows()) return false;
      if (col < 0 || col >= getGridCols()) return true;
      return grid[row][col] !== 0;
    };

    const spawnParticles = (
      x: number,
      y: number,
      color: string,
      count = 10,
      z = 0,
    ) => {
      for (let i = 0; i < count; i++) {
        particles.push({
          x,
          y,
          z: z + (Math.random() - 0.5) * 16,
          vx: (Math.random() - 0.5) * 6,
          vy: (Math.random() - 1.2) * 5,
          vz: (Math.random() - 0.5) * 4,
          size: Math.random() * 4 + 3,
          color,
          life: 25 + Math.random() * 15,
        });
      }
    };

    const addFloatingText = (
      x: number,
      y: number,
      text: string,
      color = '#fde047',
    ) => {
      floatingTexts.push({ x, y, text, color, life: 55 });
    };

    const triggerMegaSuperTnt = (centerCol: number, centerRow: number) => {
      sfx.megaExplosion();
      screenShake = 28;
      let destroyedCount = 0;

      for (
        let r = Math.max(1, centerRow - 7);
        r <= Math.min(getGridRows() - 2, centerRow + 4);
        r++
      ) {
        for (
          let c = Math.max(1, centerCol - 3);
          c <= Math.min(getGridCols() - 2, centerCol + 6);
          c++
        ) {
          const t = grid[r][c];
          if (t === 14 || t === 16 || t === 4 || t === 13) {
            grid[r][c] = 0;
            destroyedCount++;
            spawnParticles(
              c * TILE + 16,
              r * TILE + 16,
              t === 16 ? '#facc15' : '#ef4444',
              6,
            );
            spawnParticles(c * TILE + 16, r * TILE + 16, '#52525b', 4);
            if ((c + r) % 4 === 0) {
              diamonds.push({
                x: c * TILE + 6,
                y: r * TILE + 6,
                w: 20,
                h: 20,
                collected: false,
                bobOffset: c * 0.5,
              });
            }
          }
        }
      }

      enemies.forEach((en) => {
        if (en.alive && Math.abs(en.x - centerCol * TILE) < 7 * TILE) {
          en.alive = false;
          en.squishedTimer = 25;
          score += 150;
        }
      });

      score += 500 + destroyedCount * 15;
      addFloatingText(
        centerCol * TILE + 32,
        centerRow * TILE - 28,
        '💥 MEGA SUPER-TNT! +500',
        '#fde047',
      );
      syncHud();
    };

    const handleBlockHit = (col: number, row: number) => {
      const tileType = grid[row][col];
      if (!tileType) return;

      blockBounces.push({ col, row, offsetY: -8 });

      if (tileType === 11) {
        const key = `${col},${row}`;
        const letter = letterBlockMap[key];
        grid[row][col] = 7;
        if (letter) {
          sfx.powerupSpawn();
          letterItems.push({
            letter,
            x: col * TILE + 4,
            y: (row - 1) * TILE,
            w: 24,
            h: 24,
            vy: -4.2,
            collected: false,
            bobOffset: 0,
          });
          spawnParticles(col * TILE + 16, row * TILE, '#facc15', 16);
          addFloatingText(
            col * TILE + 16,
            row * TILE - 12,
            `LETTER ${letter}!`,
            '#fde047',
          );
        }
      } else if (tileType === 5) {
        grid[row][col] = 7;
        diamondCount++;
        score += 100;
        sfx.diamond();
        spawnParticles(col * TILE + 16, row * TILE, '#38bdf8', 10);
        addFloatingText(col * TILE + 6, row * TILE - 10, '+100', '#38bdf8');
        syncHud();
      } else if (tileType === 6) {
        grid[row][col] = 7;
        sfx.powerupSpawn();
        powerups.push({
          x: col * TILE + 4,
          y: (row - 1) * TILE + 4,
          w: 24,
          h: 24,
          vx: 1.4,
          vy: -2,
          collected: false,
        });
        spawnParticles(col * TILE + 16, row * TILE, '#facc15', 12);
      } else if (tileType === 13) {
        grid[row][col] = 0;
        score += 200;
        sfx.tntExplosion();
        screenShake = 12;
        spawnParticles(col * TILE + 16, row * TILE + 16, '#ef4444', 18);
        spawnParticles(col * TILE + 16, row * TILE + 16, '#facc15', 14);
        addFloatingText(
          col * TILE + 16,
          row * TILE - 12,
          'BOOM! +200',
          '#fca5a5',
        );
        syncHud();
      } else if (tileType === 16) {
        triggerMegaSuperTnt(col, row);
      } else if (tileType === 4 && player.poweredUp) {
        grid[row][col] = 0;
        score += 50;
        sfx.breakBlock();
        spawnParticles(col * TILE + 16, row * TILE + 16, '#b8945f', 14);
        syncHud();
      } else {
        sfx.bumpBlock();
      }
    };

    const shootHeroFireball = () => {
      if (
        state !== GAME_STATE.PLAYING ||
        is3DMode ||
        (currentLevel !== 2 && currentLevel !== 3 && currentLevel !== 4) ||
        !finalBattle?.firePowerUnlocked ||
        finalBattle.defeated ||
        finalBattle.fireCooldown > 0
      ) {
        return;
      }

      const isSven = isSvenMode();
      finalBattle.fireCooldown = 18;
      player.swingTimer = 10;
      if (isSven) {
        sfx.electricZap();
      } else {
        sfx.playerFireball();
      }

      const startX = player.x + player.w / 2 + player.facing * 12;
      const startY = player.y + 12;
      let vx = player.facing * (isSven ? 9.6 : 8.4);
      let vy = isSven ? 0 : -2.2;

      if (finalBattle.started && !finalBattle.defeated) {
        const bossCx = finalBattle.bossX + finalBattle.bossW / 2;
        const bossCy = finalBattle.bossY + finalBattle.bossH / 2;
        const dx = bossCx - startX;
        const dy = bossCy - startY;
        const dist = Math.hypot(dx, dy);
        if (dist > 10 && Math.sign(dx) === player.facing) {
          const speed = isSven ? 9.8 : 8.6;
          vx = (dx / dist) * speed;
          vy = (dy / dist) * speed;
        }
      }

      fireballs.push({
        id: nextFireballId++,
        x: startX,
        y: startY,
        z: 0,
        vx,
        vy,
        r: 9,
        life: 110,
        fromPlayer: true,
        projectileKind: isSven ? 'electric' : 'fire',
      });

      spawnParticles(startX, startY, isSven ? '#38bdf8' : '#fde047', 6);
    };

    const hitPoisonMushroom = (m: PoisonMushroom) => {
      const mx = m.col * TILE + 16;
      const my = m.row * TILE + 12;
      const mz = m.lane * TILE;
      m.hits += 1;
      m.hitFlash = 10;

      if (m.hits >= 3) {
        m.destroyed = true;
        sfx.tntExplosion();
        screenShake = 10;
        score += 150;
        spawnParticles(mx, my, '#a855f7', 18, mz);
        spawnParticles(mx, my, '#a3e635', 14, mz);
        spawnParticles(mx, my, '#f97316', 16, mz);
        spawnParticles(mx, my, '#fde047', 12, mz);
        addFloatingText(mx, my - 22, '💥 BOEM! +150', '#fde047');
      } else {
        sfx.pickaxeMine();
        spawnParticles(mx, my, '#c084fc', 10, mz);
        spawnParticles(mx, my, '#fde047', 6, mz);
        addFloatingText(mx, my - 18, `🔨 ${m.hits}/3`, '#fde047');
      }
    };

    const hasTomMagicHoe = () => theme === 'minecraft' || legoHero === 'tom';

    const smashEnemyWithWeapon = (en: EnemyEntity) => {
      en.alive = false;
      score += 150;
      if (en.type === 'creeper') {
        en.squishedTimer = 22;
        sfx.creeperExplosion();
        screenShake = Math.max(screenShake, 10);
        spawnParticles(en.x + 14, en.y + 14, '#f97316', 14, en.z);
        spawnParticles(en.x + 14, en.y + 14, '#fde047', 12, en.z);
        spawnParticles(en.x + 14, en.y + 14, '#22c55e', 14, en.z);
        addFloatingText(en.x + 14, en.y - 12, '💥 BOEM! +150', '#fde047');
      } else {
        en.squishedTimer = 25;
        sfx.stompEnemy();
        spawnParticles(en.x + 14, en.y + 14, '#4ade80', 14, en.z);
        addFloatingText(
          en.x + 14,
          en.y - 12,
          isSvenMode() ? '⚡ ZAP! +150' : '✨ STUK! +150',
          isSvenMode() ? '#38bdf8' : '#86efac',
        );
        slimeballs.push({
          x: en.x + 4,
          y: en.y,
          w: 20,
          h: 20,
          vx: (Math.random() > 0.5 ? 1 : -1) * 1.4,
          vy: -5.5,
          collected: false,
          bobOffset: 0,
        });
      }
      syncHud();
    };

    const fireSvenElectricBolt = () => {
      if (!isSvenMode() || svenZapCooldown > 0 || is3DMode) return;
      svenZapCooldown = 14;
      sfx.electricZap();
      const bx = player.x + player.w / 2 + player.facing * 14;
      const by = player.y + 13;
      fireballs.push({
        id: nextFireballId++,
        x: bx,
        y: by,
        z: 0,
        vx: player.facing * 9.5,
        vy: 0,
        r: 8,
        life: 52,
        fromPlayer: true,
        projectileKind: 'electric',
      });
      spawnParticles(bx, by, '#38bdf8', 6);
      spawnParticles(bx, by, '#facc15', 4);
    };

    const usePickaxeOrInteract = () => {
      if (state !== GAME_STATE.PLAYING) return;
      if (!is3DMode && currentLevel === 4 && dkHammerTimer > 0) {
        player.swingTimer = 14;
        const pCx = player.x + player.w / 2;
        const pCy = player.y + player.h / 2;
        let smashedBarrel = false;
        for (const b of dkBarrels) {
          if (!b.alive) continue;
          if (Math.hypot(b.x - pCx, b.y - pCy) <= 68) {
            b.alive = false;
            smashedBarrel = true;
            score += 250;
            sfx.barrelSmash();
            screenShake = Math.max(screenShake, 8);
            spawnParticles(b.x, b.y, b.isTnt ? '#ef4444' : '#d97706', 16);
            spawnParticles(b.x, b.y, '#fde047', 10);
            addFloatingText(b.x, b.y - 16, '🔨 KRAK! +250', '#fde047');
          }
        }
        if (smashedBarrel) {
          syncHud();
          return;
        }
      }
      if (
        !is3DMode &&
        (currentLevel === 2 || currentLevel === 3 || currentLevel === 4) &&
        finalBattle?.firePowerUnlocked &&
        !finalBattle.defeated
      ) {
        shootHeroFireball();
        return;
      }
      const isSven = isSvenMode();
      const tomHoe = hasTomMagicHoe();
      const canUseWeapon = tomHoe || player.pickaxeUses > 0 || dkHammerTimer > 0;
      player.swingTimer = 14;

      if (tomHoe) {
        const sparkX = player.x + player.w / 2 + player.facing * 20;
        const sparkColor = isSven
          ? '#38bdf8'
          : theme === 'minecraft' && playerCharacter === 'isa'
            ? '#f472b6'
            : theme === 'minecraft' && playerCharacter === 'jet'
              ? '#facc15'
              : theme === 'minecraft' && playerCharacter === 'sylvia'
                ? '#38bdf8'
                : theme === 'minecraft' && playerCharacter === 'jil'
                  ? '#ef4444'
                  : '#4ade80';
        spawnParticles(
          sparkX,
          player.y + player.h * 0.45,
          sparkColor,
          isSven ? 7 : 5,
          player.z,
        );
      }

      if (is3DMode) {
        const px = (player.x + player.w / 2) / TILE;
        const pz = player.z / TILE;
        const pyFeet = (player.y + player.h) / TILE;
        const viewMode = getViewMode3D();
        const fwdX = viewMode === 'third-person' ? 1 : -Math.sin(player.yaw);
        const fwdZ = viewMode === 'third-person' ? 0 : -Math.cos(player.yaw);

        // 1. Check nearby monsters in 3D mode
        let targetEnemy: EnemyEntity | null = null;
        let bestEnemyDist = Infinity;
        for (const en of enemies) {
          if (!en.alive) continue;
          const dx = (en.x + en.w / 2) / TILE - px;
          const dz = en.z / TILE - pz;
          const dist = Math.hypot(dx, dz);
          const dot = dx * fwdX + dz * fwdZ;
          if (
            dist <= 2.65 &&
            (dot >= -0.35 || dist <= 1.35) &&
            Math.abs(pyFeet - (en.y + en.h) / TILE) <= 1.75 &&
            dist < bestEnemyDist
          ) {
            bestEnemyDist = dist;
            targetEnemy = en;
          }
        }
        if (targetEnemy) {
          if (canUseWeapon) {
            if (isSven) sfx.electricZap();
            smashEnemyWithWeapon(targetEnemy);
            if (!tomHoe && player.pickaxeUses > 0) {
              player.pickaxeUses--;
              syncHud();
            }
          } else {
            sfx.pickaxeSwing();
            addFloatingText(
              player.x + player.w / 2,
              player.y - 12,
              'ZOEK DE HAMER VAN THOR 🔨!',
              '#38bdf8',
            );
          }
          return;
        }

        // 2. Check nearby destructible poison mushrooms in front of hero
        let targetMushroom: PoisonMushroom | null = null;
        let bestDist = Infinity;
        for (const m of poisonMushrooms) {
          if (m.destroyed) continue;
          const dx = m.col + 0.5 - px;
          const dz = m.lane - pz;
          const dist = Math.hypot(dx, dz);
          const dot = dx * fwdX + dz * fwdZ;
          if (
            dist <= 2.45 &&
            (dot >= -0.35 || dist <= 1.25) &&
            Math.abs(pyFeet - (m.row + 1)) <= 1.6 &&
            dist < bestDist
          ) {
            bestDist = dist;
            targetMushroom = m;
          }
        }

        if (targetMushroom) {
          if (canUseWeapon) {
            if (isSven) sfx.electricZap();
            hitPoisonMushroom(targetMushroom);
            if (!tomHoe && player.pickaxeUses > 0) {
              player.pickaxeUses--;
            }
            syncHud();
          } else {
            sfx.pickaxeSwing();
            addFloatingText(
              player.x + player.w / 2,
              player.y - 12,
              'ZOEK DE HAMER VAN THOR 🔨!',
              '#38bdf8',
            );
          }
          return;
        }

        // 3. First-Person / Third-Person Ray Step from Eye in look direction!
        const eyeX = (player.x + player.w / 2) / TILE;
        const eyeY = LEVEL_ROWS - (player.y + player.h) / TILE + 1.38;
        const eyeZ = player.z / TILE;

        const cosPitch = Math.cos(player.pitch);
        const dirX = -Math.sin(player.yaw) * cosPitch;
        const dirY = Math.sin(player.pitch);
        const dirZ = -Math.cos(player.yaw) * cosPitch;

        let minedAny = false;
        let hitInteractive = false;
        const maxStep = 2.9;

        for (let step = 0.4; step <= maxStep; step += 0.2) {
          const rx = eyeX + dirX * step;
          const ry = eyeY + dirY * step;
          const rz = eyeZ + dirZ * step;

          // Check Button Pedestal interaction
          if (
            threeDButton &&
            Math.abs(rx - (threeDButton.col + 0.5)) < 0.85 &&
            Math.abs(rz) < 0.85 &&
            ry >= 2.0 &&
            ry <= 4.2
          ) {
            toggle3DMode(false);
            return;
          }

          if (Math.abs(rz) > 1.55) continue;
          const col = Math.floor(rx);
          const row = Math.floor(LEVEL_ROWS - ry);
          if (row < 0 || row >= LEVEL_ROWS || col < 0 || col >= LEVEL_COLS)
            continue;
          const tile = grid[row][col];
          if (!tile) continue;

          if (tile === 14 || (tile === 4 && row < 13 && tomHoe)) {
            if (canUseWeapon) {
              grid[row][col] = 0;
              minedAny = true;
              score += tile === 14 ? 75 : 50;
              spawnParticles(
                col * TILE + 16,
                row * TILE + 16,
                tile === 14 ? '#52525b' : '#b8945f',
                12,
              );
              spawnParticles(
                col * TILE + 16,
                row * TILE + 16,
                isSven ? '#38bdf8' : tomHoe ? '#4ade80' : '#38bdf8',
                8,
              );
            } else {
              addFloatingText(
                player.x + 12,
                player.y - 12,
                'ZOEK DE HAMER VAN THOR 🔨!',
                '#38bdf8',
              );
            }
            break;
          } else if (tile === 16) {
            minedAny = true;
            triggerMegaSuperTnt(col, row);
            break;
          } else if (tile === 5 || tile === 6 || tile === 11 || tile === 13) {
            handleBlockHit(col, row);
            hitInteractive = true;
            break;
          } else {
            // Solid block stops ray
            break;
          }
        }

        if (minedAny) {
          if (!tomHoe && player.pickaxeUses > 0) player.pickaxeUses--;
          if (isSven) sfx.electricZap();
          else sfx.pickaxeMine();
          syncHud();
        } else if (!hitInteractive) {
          if (isSven) sfx.electricZap();
          else sfx.pickaxeSwing();
        }
        return;
      }

      // 2D Mode Weapon logic
      if (!canUseWeapon) {
        addFloatingText(
          player.x + 12,
          player.y - 12,
          'ZOEK DE HAMER VAN THOR 🔨!',
          '#38bdf8',
        );
        return;
      }

      const pCenterX = player.x + player.w / 2;
      const pCenterY = player.y + player.h / 2;
      const pFeetY = player.y + player.h;

      // 1. Smash monsters (Creepers/Green Goblin, Slimes/Doc Ock) in front of hero!
      let hitEnemy2D: EnemyEntity | null = null;
      let bestEnemyDist2D = Infinity;
      const enemyMaxReach = 66;
      const enemyMinBack = -16;
      for (const en of enemies) {
        if (!en.alive) continue;
        const ex = en.x + en.w / 2;
        const ey = en.y + en.h / 2;
        const dx = ex - pCenterX;
        const inFront =
          player.facing === 1
            ? dx >= enemyMinBack && dx <= enemyMaxReach
            : dx <= -enemyMinBack && dx >= -enemyMaxReach;
        if (inFront && Math.abs(ey - pCenterY) <= 44) {
          if (Math.abs(dx) < bestEnemyDist2D) {
            bestEnemyDist2D = Math.abs(dx);
            hitEnemy2D = en;
          }
        }
      }
      if (hitEnemy2D) {
        if (isSven) sfx.electricZap();
        smashEnemyWithWeapon(hitEnemy2D);
        if (!tomHoe && player.pickaxeUses > 0) {
          player.pickaxeUses = Math.max(0, player.pickaxeUses - 1);
          syncHud();
        }
        return;
      }

      // 2. Hit Level 2 mid-boss (Ghast / Mysterio) if within melee reach!
      if (ghastBoss && ghastBoss.alive) {
        const gx = ghastBoss.x + ghastBoss.w / 2;
        const gy = ghastBoss.y + ghastBoss.h / 2;
        const dx = gx - pCenterX;
        const bossReach = 76;
        const inFront =
          player.facing === 1
            ? dx >= -22 && dx <= bossReach
            : dx <= 22 && dx >= -bossReach;
        if (inFront && Math.abs(gy - pCenterY) <= 68) {
          ghastBoss.hp = Math.max(0, ghastBoss.hp - 1);
          spawnParticles(
            gx,
            gy,
            isSven ? '#38bdf8' : tomHoe ? '#4ade80' : '#f97316',
            18,
          );
          if (ghastBoss.hp <= 0) {
            ghastBoss.alive = false;
            score += 600;
            sfx.megaExplosion();
            screenShake = 16;
            addFloatingText(
              gx,
              ghastBoss.y - 12,
              theme === 'lego'
                ? '🔮 MYSTERIO VERSLAGEN! +600'
                : '👻 GHAST VERSLAGEN! +600',
              '#fde047',
            );
          } else {
            if (isSven) sfx.electricZap();
            else sfx.bossHit();
            addFloatingText(gx, ghastBoss.y - 12, 'RAAK! NOG 1x SLAAN!', '#4ade80');
          }
          if (!tomHoe && player.pickaxeUses > 0) {
            player.pickaxeUses = Math.max(0, player.pickaxeUses - 1);
          }
          syncHud();
          return;
        }
      }

      // 3. Check champignons in 2D mode (lane === 0)
      let hitMushroom2D: PoisonMushroom | null = null;
      let bestDist2D = Infinity;
      const mushReach = 62;
      for (const m of poisonMushrooms) {
        if (m.destroyed || m.lane !== 0) continue;
        const dx = m.col * TILE + 16 - pCenterX;
        const inFront =
          player.facing === 1
            ? dx >= -18 && dx <= mushReach
            : dx <= 18 && dx >= -mushReach;
        if (inFront && Math.abs(pFeetY - (m.row + 1) * TILE) <= 38) {
          if (Math.abs(dx) < bestDist2D) {
            bestDist2D = Math.abs(dx);
            hitMushroom2D = m;
          }
        }
      }
      if (hitMushroom2D) {
        if (isSven) sfx.electricZap();
        hitPoisonMushroom(hitMushroom2D);
        if (!tomHoe && player.pickaxeUses > 0) {
          player.pickaxeUses = Math.max(0, player.pickaxeUses - 1);
        }
        syncHud();
        return;
      }

      // 4. Playful nudge if hitting a free-moving SwampBlock (keeps moving freely!)
      for (const sb of swampBlocks) {
        const dx = sb.x + sb.w / 2 - pCenterX;
        const sbReach = 58;
        const inFront =
          player.facing === 1
            ? dx >= -16 && dx <= sbReach
            : dx <= 16 && dx >= -sbReach;
        if (inFront && Math.abs(sb.y + sb.h / 2 - pCenterY) <= 40) {
          sb.vy = -6.2;
          sb.vx = player.facing * 2.5;
          sb.bounceFlash = 10;
          sfx.slimeBounce();
          spawnParticles(sb.x + sb.w / 2, sb.y + sb.h / 2, '#4ade80', 10, sb.z);
          return;
        }
      }

      // 5. Break blocks in front of hero
      const candidateCols = Array.from(
        new Set([
          Math.floor((pCenterX + player.facing * 26) / TILE),
          Math.floor((pCenterX + player.facing * 42) / TILE),
        ]),
      );
      const topRow = Math.floor((player.y + 2) / TILE);
      const midRow = Math.floor((player.y + player.h / 2) / TILE);
      const botRow = Math.floor((player.y + player.h - 2) / TILE);
      const upperMidRow = Math.floor((player.y + player.h * 0.28) / TILE);
      const lowerMidRow = Math.floor((player.y + player.h * 0.72) / TILE);
      const rowsToCheck = Array.from(
        new Set([midRow, upperMidRow, lowerMidRow, topRow, botRow]),
      );

      let minedAny = false;
      let hitInteractive2D = false;
      const rowsTotal = getGridRows();
      const colsTotal = getGridCols();
      for (const targetCol of candidateCols) {
        if (targetCol < 0 || targetCol >= colsTotal) continue;
        let touchedCol = false;
        for (const r of rowsToCheck) {
          if (r < 0 || r >= rowsTotal) continue;
          const tile = grid[r][targetCol];
          if (!tile) continue;

          if (tile === 14) {
            grid[r][targetCol] = 0;
            minedAny = true;
            touchedCol = true;
            score += 75;
            spawnParticles(
              targetCol * TILE + 16,
              r * TILE + 16,
              '#52525b',
              12,
            );
            spawnParticles(
              targetCol * TILE + 16,
              r * TILE + 16,
              isSven ? '#38bdf8' : tomHoe ? '#4ade80' : '#38bdf8',
              8,
            );
            addFloatingText(
              targetCol * TILE + 16,
              r * TILE - 8,
              'GEHAKT! +75',
              isSven ? '#38bdf8' : tomHoe ? '#4ade80' : '#38bdf8',
            );
          } else if (tile === 16) {
            minedAny = true;
            touchedCol = true;
            triggerMegaSuperTnt(targetCol, r);
          } else if (
            tile === 4 &&
            (currentLevel === 3 || currentLevel === 4 || r < 13)
          ) {
            grid[r][targetCol] = 0;
            minedAny = true;
            touchedCol = true;
            score += 50;
            spawnParticles(
              targetCol * TILE + 16,
              r * TILE + 16,
              '#b8945f',
              12,
            );
            spawnParticles(
              targetCol * TILE + 16,
              r * TILE + 16,
              isSven ? '#38bdf8' : tomHoe ? '#4ade80' : '#fde047',
              6,
            );
            addFloatingText(
              targetCol * TILE + 16,
              r * TILE - 8,
              'STUK! +50',
              isSven ? '#38bdf8' : tomHoe ? '#4ade80' : '#fde047',
            );
          } else if (tile === 13 || tile === 5 || tile === 6 || tile === 11) {
            handleBlockHit(targetCol, r);
            hitInteractive2D = true;
            touchedCol = true;
            break;
          }
        }
        if (touchedCol) break;
      }

      if (minedAny) {
        if (!tomHoe && player.pickaxeUses > 0) {
          player.pickaxeUses = Math.max(0, player.pickaxeUses - 1);
        }
        if (isSven) sfx.electricZap();
        else sfx.pickaxeMine();
        syncHud();
      } else if (!hitInteractive2D) {
        if (isSven) {
          fireSvenElectricBolt();
        } else {
          sfx.pickaxeSwing();
        }
      }
    };

    const hurtPlayer = (reasonText: string) => {
      if (player.invulnTimer > 0) return;

      if (player.poweredUp) {
        player.poweredUp = false;
        player.invulnTimer = 95;
        sfx.hurt();
        spawnParticles(player.x + 12, player.y + 15, '#facc15', 14);
        addFloatingText(player.x, player.y - 10, 'SCHILD GEBROKEN!', '#fca5a5');
        syncHud();
        return;
      }

      lives--;
      sfx.hurt();
      spawnParticles(player.x + 12, player.y + 15, '#ef4444', 16);

      if (lives <= 0) {
        state = GAME_STATE.GAMEOVER;
        gameoverReason = reasonText;
        if (document.pointerLockElement) document.exitPointerLock?.();
        sfx.gameOver();
        syncHud();
      } else {
        resetPlayerToSpawn();
        syncHud();
      }
    };

    const triggerVictorySequence = () => {
      if (is3DMode) {
        toggle3DMode(false);
      }
      state = GAME_STATE.VICTORY_SLIDE;
      flagGoal.reached = true;
      player.vx = 0;
      player.vy = 0;
      player.vz = 0;
      player.x = flagGoal.x - player.w + 4;
      score += 1000;
      if (currentLevel === 1 && isaCutscene) {
        isaCutscene.phase = 'slide';
        isaCutscene.timer = 0;
        isaCutscene.speechText = isMarioEnding()
          ? `WAHOO ${activeHeroNameUpper()}! ★`
          : `JAAA ${activeHeroNameUpper()}! ♥`;
      }
      if (document.pointerLockElement) document.exitPointerLock?.();
      syncHud();
      sfx.victoryFanfare();

      const colors = [
        '#ef4444',
        '#facc15',
        '#38bdf8',
        '#4ade80',
        '#ffffff',
        '#f97316',
      ];
      for (let i = 0; i < 110; i++) {
        confetti.push({
          x: Math.random() * logicalWidth,
          y: -20 - Math.random() * 250,
          vx: (Math.random() - 0.5) * 3,
          vy: 2 + Math.random() * 3.5,
          size: 5 + Math.random() * 6,
          color: colors[Math.floor(Math.random() * colors.length)],
          rot: Math.random() * Math.PI * 2,
        });
      }
    };

    const update = () => {
      worldTime++;
      if (screenShake > 0) screenShake--;
      if (player.swingTimer > 0) player.swingTimer--;
      if (button3DCooldown > 0) button3DCooldown--;
      if (portal2DCooldown > 0) portal2DCooldown--;
      if (slowMoSoundCooldown > 0) slowMoSoundCooldown--;
      if (svenZapCooldown > 0) svenZapCooldown--;
      if (transitionAlpha < 1) {
        transitionAlpha = Math.min(1, transitionAlpha + 0.025);
      }

      if (
        state === GAME_STATE.PLAYING &&
        (currentLevel === 2 || currentLevel === 3 || currentLevel === 4) &&
        finalBattle?.started &&
        !finalBattle.defeated &&
        !forklift?.active
      ) {
        const pCx = player.x + player.w / 2;
        const pCy = player.y + player.h / 2;
        let minDangerDist = Infinity;
        for (const fb of fireballs) {
          if (fb.fromPlayer || fb.life <= 0) continue;
          const d = Math.hypot(fb.x - pCx, fb.y - pCy);
          if (d < minDangerDist) minDangerDist = d;
        }
        if (currentLevel === 4) {
          for (const b of dkBarrels) {
            if (!b.alive) continue;
            const d = Math.hypot(b.x - pCx, b.y - pCy);
            if (d < minDangerDist) minDangerDist = d;
          }
        }
        const targetSlow = minDangerDist < 95 ? 0.3 : 1.0;
        if (targetSlow < 0.5 && slowMoFactor > 0.72 && slowMoSoundCooldown <= 0) {
          sfx.slowMoEnter();
          slowMoSoundCooldown = 45;
        }
        slowMoFactor += (targetSlow - slowMoFactor) * 0.28;
      } else {
        slowMoFactor = 1;
        slowMoStepAcc = 0;
      }

      blockBounces.forEach((b) => {
        b.offsetY += 1.5;
      });
      blockBounces = blockBounces.filter((b) => b.offsetY < 0);

      particles.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;
        p.z += p.vz;
        p.vy += 0.25;
        p.life--;
      });
      particles = particles.filter((p) => p.life > 0);

      floatingTexts.forEach((ft) => {
        ft.y -= 0.7;
        ft.life--;
      });
      floatingTexts = floatingTexts.filter((ft) => ft.life > 0);

      const defeatFinalBoss = () => {
        if (!finalBattle || finalBattle.defeated) return;
        const isWhiteOrc =
          finalBattle.bossType === 'white_orc' || currentLevel === 3;
        const isKingKong =
          finalBattle.bossType === 'king_kong' || currentLevel === 4;
        finalBattle.hp = 0;
        finalBattle.defeated = true;
        finalBattle.cutscenePhase = 'boss_explode';
        finalBattle.cutsceneTimer = 0;
        finalBattle.speechText = isKingKong
          ? isMarioEnding()
            ? 'WAHOO! KONING KONG VERSLAGEN! ★'
            : 'DE TOREN IS VAN ONS! ♥'
          : isWhiteOrc
            ? 'DE MISTBERGEN ZIJN VRIJ! ★'
            : isMarioEnding()
              ? `WAHOO ${activeHeroNameUpper()}!!`
              : `JAAA ${activeHeroNameUpper()}!!`;
        fireballs = [];
        dkBarrels = [];
        dkHammerTimer = 0;
        score += 1500;
        sfx.megaExplosion();
        screenShake = 24;
        const bx = finalBattle.bossX + finalBattle.bossW / 2;
        const by = finalBattle.bossY + finalBattle.bossH / 2;
        spawnParticles(
          bx,
          by,
          isKingKong
            ? '#f59e0b'
            : isWhiteOrc
              ? '#e2e8f0'
              : theme === 'lego'
                ? '#22c55e'
                : '#f97316',
          36,
        );
        spawnParticles(bx, by, '#fde047', 30);
        spawnParticles(bx, by, isWhiteOrc ? '#dc2626' : '#ffffff', 22);
        addFloatingText(
          bx,
          finalBattle.bossY - 16,
          isKingKong
            ? theme === 'lego'
              ? '💥 MEGA KONG-BOT VERSLAGEN! +1500'
              : '💥 KONING KONG VERSLAGEN! +1500'
            : isWhiteOrc
              ? '💥 DE WITTE ORK VERSLAGEN! +1500'
              : theme === 'lego'
                ? '💥 DOCTOR DOOM VERSLAGEN! +1500'
                : '💥 GHAST KONING VERSLAGEN! +1500',
          '#fde047',
        );

        const colors = [
          '#ef4444',
          '#facc15',
          '#38bdf8',
          '#4ade80',
          '#ffffff',
          '#f472b6',
        ];
        for (let i = 0; i < 120; i++) {
          confetti.push({
            x: Math.random() * logicalWidth,
            y: -20 - Math.random() * 250,
            vx: (Math.random() - 0.5) * 3,
            vy: 2 + Math.random() * 3.5,
            size: 5 + Math.random() * 6,
            color: colors[Math.floor(Math.random() * colors.length)],
            rot: Math.random() * Math.PI * 2,
          });
        }
        player.vx = 0;
        player.vy = 0;
        state = GAME_STATE.VICTORY_SLIDE;
        syncHud();
      };

      if (state === GAME_STATE.VICTORY_SLIDE) {
        if (
          (currentLevel === 2 || currentLevel === 3 || currentLevel === 4) &&
          finalBattle &&
          finalBattle.cutscenePhase !== 'none'
        ) {
          finalBattle.cutsceneTimer++;
          finalBattle.cinemaBars = Math.min(1, finalBattle.cinemaBars + 0.038);
          cameraX +=
            (Math.max(0, getLevelWidth() - logicalWidth) - cameraX) * 0.06;
          if (currentLevel === 3 || currentLevel === 4) {
            cameraY += (0 - cameraY) * 0.08;
          }

          confetti.forEach((c) => {
            c.x += c.vx + Math.sin(worldTime * 0.04 + c.rot) * 0.6;
            c.y += c.vy * 0.72;
            if (c.y > logicalHeight + 10) c.y = -10;
          });

          if (currentLevel !== 4) {
            const groundY = (currentLevel === 3 ? 11 : 13) * TILE - player.h;
            if (player.y < groundY) {
              player.vy = Math.min(player.vy + 0.48, 10);
              player.y = Math.min(groundY, player.y + player.vy);
            } else {
              player.y = groundY;
              player.vy = 0;
            }
          }

          if (finalBattle.cutscenePhase === 'boss_explode') {
            if (currentLevel === 4) {
              const targetDeckY =
                (player.y < 8 * TILE ? 6 : 10) * TILE - player.h;
              if (player.y < targetDeckY) {
                player.vy = Math.min(player.vy + 0.48, 10);
                player.y = Math.min(targetDeckY, player.y + player.vy);
              } else {
                player.y = targetDeckY;
                player.vy = 0;
              }
            }
            if (finalBattle.cutsceneTimer % 8 === 0) {
              const bx =
                finalBattle.bossX + Math.random() * finalBattle.bossW;
              const by =
                finalBattle.bossY + Math.random() * finalBattle.bossH;
              spawnParticles(bx, by, '#f97316', 10);
              spawnParticles(bx, by, '#fde047', 8);
            }
            if (finalBattle.cutsceneTimer === 45) {
              finalBattle.cageBroken = true;
              if (currentLevel !== 3 && currentLevel !== 4) {
                sfx.cageShatter();
                screenShake = 12;
                spawnParticles(
                  finalBattle.isaX + 12,
                  finalBattle.isaY + 15,
                  '#a855f7',
                  28,
                );
              }
              spawnParticles(
                finalBattle.isaX + 12,
                finalBattle.isaY + 15,
                '#fde047',
                20,
              );
              finalBattle.speechText =
                currentLevel === 4
                  ? theme === 'lego'
                    ? 'MEGA KONG-BOT IS VERSLAGEN! ★'
                    : 'KONING KONG IS VERSLAGEN! ★'
                  : currentLevel === 3
                    ? 'DE WITTE ORK IS VERSLAGEN! ★'
                    : isMarioEnding()
                      ? 'DE KOOI IS STUK! ★'
                      : 'DE KOOI IS STUK! ♥';
            }
            if (finalBattle.cutsceneTimer >= 82) {
              finalBattle.cutscenePhase = 'rescue';
              finalBattle.cutsceneTimer = 0;
              finalBattle.speechText =
                currentLevel === 4
                  ? isMarioEnding()
                    ? `WAHOO ${activeHeroNameUpper()}! KOM NAAR BOVEN! ★`
                    : `GEWELDIG ${activeHeroNameUpper()}! KOM NAAR DE KROON! ♥`
                  : currentLevel === 3
                    ? isMarioEnding()
                      ? `WAHOO ${activeHeroNameUpper()}! DE TOP IS VRIJ! ★`
                      : `GEWELDIG ${activeHeroNameUpper()}! DE WITTE ORK IS WEG! ♥`
                    : isMarioEnding()
                      ? 'MIJN HELD! MAMMA MIA, DANKJEWEL! ★'
                      : `MIJN HELD ${activeHeroNameUpper()}! JE HEBT ME BEVRIJD! ♥`;
              finalBattle.tomSpeechText = isMarioEnding()
                ? 'IK KOM ERAAN, LUIGI!'
                : 'IK KOM ERAAN, ISA!';
              player.facing = 1;
              sfx.heroicRomanticFinale();
            }
          } else if (finalBattle.cutscenePhase === 'rescue') {
            finalBattle.skyHeroGlow = Math.min(
              1,
              finalBattle.skyHeroGlow + 0.015,
            );
            finalBattle.sunsetAlpha = Math.min(
              1,
              finalBattle.sunsetAlpha + 0.014,
            );
            const stopX = finalBattle.isaX - Math.max(20, player.w - 4);
            if (currentLevel === 4) {
              const crownY = 3 * TILE - player.h;
              const ladderX = 19 * TILE + 4;
              if (player.y > crownY + 1) {
                const dxLad = ladderX - player.x;
                if (Math.abs(dxLad) > 2) {
                  player.facing = dxLad > 0 ? 1 : -1;
                  player.x += Math.sign(dxLad) * Math.min(2.8, Math.abs(dxLad));
                  player.walkFrame += 0.2;
                } else {
                  player.x = ladderX;
                  player.y = Math.max(crownY, player.y - 2.6);
                  player.walkFrame += 0.22;
                }
              } else {
                player.y = crownY;
                player.facing = 1;
                if (player.x < stopX) {
                  player.walkFrame += 0.18;
                  player.x = Math.min(stopX, player.x + 2.0);
                } else {
                  player.walkFrame = 0;
                }
              }
            } else {
              if (player.x < stopX) {
                player.walkFrame += 0.18;
                player.x = Math.min(stopX, player.x + 2.0);
              } else {
                player.walkFrame = 0;
              }
            }
            if (finalBattle.cutsceneTimer % 20 === 8) {
              addFloatingText(
                finalBattle.isaX + 6,
                finalBattle.isaY - 12,
                isMarioEnding() ? '★' : '♥',
                isMarioEnding() ? '#fde047' : '#f472b6',
              );
            }
            if (
              finalBattle.cutsceneTimer >= 120 &&
              player.x >= stopX - 1 &&
              (currentLevel !== 4 || player.y <= 3 * TILE - player.h + 2)
            ) {
              finalBattle.cutscenePhase = 'embrace';
              finalBattle.cutsceneTimer = 0;
              finalBattle.speechText = isMarioEnding()
                ? 'WAHOO! JIJ BENT DE BESTE! ★'
                : 'MIJN HELD! IK HOU VAN JOU! ♥';
              finalBattle.tomSpeechText = isMarioEnding()
                ? 'SAMEN STERK, LUIGI! ★'
                : 'VOOR JOU ALLES, ISA! ♥';
              player.facing = 1;
              player.walkFrame = 0;
              spawnParticles(
                finalBattle.isaX,
                finalBattle.isaY + 10,
                '#fb7185',
                24,
              );
              spawnParticles(
                finalBattle.isaX,
                finalBattle.isaY + 10,
                '#fde047',
                18,
              );
            }
          } else if (finalBattle.cutscenePhase === 'embrace') {
            finalBattle.sunsetAlpha = 1;
            finalBattle.cinemaBars = 1;
            if (finalBattle.cutsceneTimer === 130) {
              finalBattle.speechText = null;
              finalBattle.tomSpeechText = null;
            }
            if (finalBattle.cutsceneTimer % 28 === 10) {
              const midX = (player.x + finalBattle.isaX) / 2 + 10;
              addFloatingText(
                midX + (Math.random() - 0.5) * 26,
                finalBattle.isaY - 14,
                '♥',
                finalBattle.cutsceneTimer % 56 === 10 ? '#fde047' : '#f472b6',
              );
            }
            if (finalBattle.cutsceneTimer % 36 === 16) {
              const fwColors = ['#fde047', '#f472b6', '#38bdf8', '#fb7185'];
              const fx =
                cameraX + 140 + Math.random() * Math.max(200, logicalWidth - 280);
              const fy = 88 + Math.random() * 110;
              const col =
                fwColors[Math.floor(Math.random() * fwColors.length)];
              spawnParticles(fx, fy, col, 22);
              spawnParticles(fx, fy, '#ffffff', 10);
            }
            if (finalBattle.cutsceneTimer >= 310) {
              finalBattle.cutscenePhase = 'done';
              sfx.portalEnter();
              spawnParticles(
                finalBattle.isaX + 12,
                finalBattle.isaY + 12,
                '#fde047',
                26,
              );
              triggerVictory();
            }
          }
          return;
        }
        const slideSpeed = currentLevel === 1 ? 2.2 : 3.5;
        if (flagGoal.flagY < flagGoal.bottomY - 36) {
          flagGoal.flagY += slideSpeed;
        }
        if (currentLevel === 1) {
          cameraX += (Math.max(0, getLevelWidth() - logicalWidth) - cameraX) * 0.05;
        }
        if (player.y + player.h < flagGoal.bottomY) {
          player.y = Math.min(flagGoal.bottomY - player.h, player.y + slideSpeed);
        } else {
          state = GAME_STATE.ENTER_DOOR;
          player.facing = 1;
          player.yaw = -Math.PI / 2;
          if (currentLevel === 1 && isaCutscene) {
            isaCutscene.phase = 'reunion';
            isaCutscene.timer = 0;
            isaCutscene.speechText = isMarioEnding()
              ? `Wahoo ${activeHeroName()}! Je hebt het gehaald! ★`
              : `Hoera ${activeHeroName()}! Je hebt het gehaald! ♥`;
          } else {
            addFloatingText(
              player.x + 20,
              player.y - 16,
              'OP NAAR DE POORT!',
              '#fde047',
            );
          }
        }
        confetti.forEach((c) => {
          c.x += c.vx + Math.sin(worldTime * 0.05 + c.rot) * 0.8;
          c.y += c.vy * (currentLevel === 1 ? 0.7 : 1);
          if (c.y > logicalHeight + 10) c.y = -10;
        });
        return;
      }

      if (state === GAME_STATE.ENTER_DOOR) {
        if (currentLevel === 1 && isaCutscene) {
          isaCutscene.timer++;
          cameraX += (Math.max(0, getLevelWidth() - logicalWidth) - cameraX) * 0.05;

          confetti.forEach((c) => {
            c.x += c.vx + Math.sin(worldTime * 0.04 + c.rot) * 0.6;
            c.y += c.vy * 0.65;
            if (c.y > logicalHeight + 10) c.y = -10;
          });

          if (isaCutscene.phase === 'reunion') {
            const stopX = isaCutscene.isaX - (player.w + 6);
            if (player.x < stopX) {
              player.walkFrame += 0.16;
              player.x = Math.min(stopX, player.x + 1.6);
            } else {
              player.walkFrame = 0;
            }
            if (isaCutscene.timer % 24 === 8) {
              addFloatingText(
                isaCutscene.isaX + 12,
                isaCutscene.isaY - 10,
                isMarioEnding() ? '★' : '♥',
                isMarioEnding() ? '#fde047' : '#f472b6',
              );
            }
            if (isaCutscene.timer >= 145) {
              isaCutscene.phase = 'ghast_approach';
              isaCutscene.timer = 0;
              isaCutscene.ghastVisible = true;
              isaCutscene.ghastX = (CASTLE_DOOR_COL + 8.5) * TILE;
              isaCutscene.ghastY = -56;
              isaCutscene.speechText = isMarioEnding()
                ? 'MAMMA MIA! WAT IS DAT?!'
                : 'HE?! WAT IS DAT?!';
              screenShake = 12;
              sfx.ghastDramaticEntrance();
            }
          } else if (isaCutscene.phase === 'ghast_approach') {
            isaCutscene.skyDarken = Math.min(1, isaCutscene.skyDarken + 0.012);
            const targetGX = isaCutscene.isaX - 12;
            const targetGY = isaCutscene.isaY - 56;
            isaCutscene.ghastX += (targetGX - isaCutscene.ghastX) * 0.042;
            isaCutscene.ghastY += (targetGY - isaCutscene.ghastY) * 0.042;

            if (isaCutscene.timer === 55) {
              isaCutscene.isaMood = 'shocked';
              isaCutscene.speechText =
                theme === 'lego'
                  ? 'OH NEE! DOCTOR DOOM! HELP!!'
                  : 'OH NEE! EEN GHAST! HELP!!';
              screenShake = 8;
              addFloatingText(
                player.x - 10,
                player.y - 24,
                isMarioEnding() ? '❗ LUIGI!!' : '❗ ISA!!',
                '#ef4444',
              );
            }
            if (isaCutscene.timer >= 135) {
              isaCutscene.phase = 'abduct';
              isaCutscene.timer = 0;
              isaCutscene.speechText = `RED ME IN LEVEL 2, ${activeHeroNameUpper()}!!`;
              sfx.ghastAbduct();
            }
          } else if (isaCutscene.phase === 'abduct') {
            isaCutscene.portalOpen = Math.min(1, isaCutscene.portalOpen + 0.025);
            isaCutscene.ghastX += 0.45;
            isaCutscene.ghastY -= 0.92;
            isaCutscene.isaX = isaCutscene.ghastX + 12;
            isaCutscene.isaY = isaCutscene.ghastY + 46;

            if (player.x < castleDoor.x + 8) {
              player.walkFrame += 0.16;
              player.x += 1.5;
            } else {
              player.walkFrame = 0;
            }

            if (isaCutscene.timer % 5 === 0) {
              spawnParticles(
                isaCutscene.ghastX + 24,
                isaCutscene.ghastY + 24,
                '#a855f7',
                3,
              );
              spawnParticles(
                isaCutscene.isaX + 12,
                isaCutscene.isaY + 12,
                '#f472b6',
                2,
              );
            }

            if (isaCutscene.timer >= 195) {
              sfx.portalEnter();
              spawnParticles(
                castleDoor.x + 74,
                58,
                '#a855f7',
                28,
              );
              spawnParticles(
                castleDoor.x + 74,
                58,
                '#fde047',
                18,
              );
              isaCutscene.ghastVisible = false;
              isaCutscene.phase = 'done';
              triggerVictory();
            }
          }
          return;
        }

        const doorCenterX = castleDoor.x + castleDoor.w / 2 - player.w / 2;
        player.walkFrame += 0.25;
        player.x += 2.6;
        cameraX += (Math.max(0, getLevelWidth() - logicalWidth) - cameraX) * 0.1;

        confetti.forEach((c) => {
          c.x += c.vx + Math.sin(worldTime * 0.05 + c.rot) * 0.8;
          c.y += c.vy;
          if (c.y > logicalHeight + 10) c.y = -10;
        });

        if (player.x >= doorCenterX) {
          sfx.portalEnter();
          spawnParticles(
            castleDoor.x + castleDoor.w / 2,
            castleDoor.y + castleDoor.h / 2,
            '#a855f7',
            26,
          );
          spawnParticles(
            castleDoor.x + castleDoor.w / 2,
            castleDoor.y + castleDoor.h / 2,
            '#fde047',
            18,
          );
          triggerVictory();
        }
        return;
      }

      if (state === GAME_STATE.VICTORY) {
        confetti.forEach((c) => {
          c.x += c.vx + Math.sin(worldTime * 0.05 + c.rot) * 0.8;
          c.y += c.vy;
          if (c.y > logicalHeight + 10) c.y = -10;
        });
        return;
      }

      if (state !== GAME_STATE.PLAYING) return;

      if (slowMoFactor < 0.92) {
        slowMoStepAcc += slowMoFactor;
        if (slowMoStepAcc < 1) {
          return;
        }
        slowMoStepAcc -= 1;
      } else {
        slowMoStepAcc = 0;
      }

      // --- PLAYER PHYSICS (Unified 2D + 3D First-Person) ---
      const ACCEL = 0.6;
      const FRICTION = 0.82;
      const MAX_SPEED = 4.6;
      const GRAVITY = 0.48;
      const BASE_JUMP_FORCE = -12.6;
      const jumpForce =
        player.slimeBoostTimer > 0 ? -14.4 : BASE_JUMP_FORCE;

      if (player.slimeBoostTimer > 0) {
        player.slimeBoostTimer--;
        if (player.slimeBoostTimer % 6 === 0 || player.slimeBoostTimer === 0) {
          syncHud();
        }
      }

      // --- LEVEL 2: HEFTRUCK BLOEMEN & CONFETTI UPDATE ---
      if (forklift && forklift.flowers.length > 0) {
        forklift.flowers.forEach((f) => {
          if (f.vy > 0) {
            f.x += f.vx + Math.sin(worldTime * 0.08 + f.rot) * 0.35;
            f.y += f.vy;
            f.rot += f.vRot;
            const floorY = 13 * TILE - (f.isConfetti ? 3 : 5);
            if (f.y >= floorY) {
              f.y = floorY;
              f.vx = 0;
              f.vy = 0;
              f.vRot = 0;
            }
          }
          if (f.life > 0) f.life--;
        });
        forklift.flowers = forklift.flowers.filter((f) => f.life > 0);
      }

      // --- LEVEL 2: HEFTRUCK INSTAPPEN ---
      if (forklift && forklift.enabled && !forklift.active && !forklift.completed) {
        if (
          player.x + player.w > forklift.x &&
          player.x < forklift.x + 56 &&
          player.y + player.h >= forklift.y - 54
        ) {
          forklift.active = true;
          player.vx = 0;
          player.vy = 0;
          player.onGround = true;
          sfx.powerupSpawn();
          spawnParticles(forklift.x + 28, forklift.y - 24, '#facc15', 18);
          addFloatingText(
            forklift.x + 28,
            forklift.y - 68,
            '🚜 HEFTRUCK! PAK DE MINECRAFT-KIST!',
            '#fde047',
          );
          syncHud();
        }
      }

      // --- LEVEL 2: HEFTRUCK RIJDEN & HOPPER ---
      if (forklift && forklift.active) {
        if (forklift.celebrateTimer > 0) {
          forklift.celebrateTimer--;
          forklift.vx *= 0.8;
          if (
            forklift.celebrateTimer > 22 &&
            forklift.celebrateTimer % 2 === 0 &&
            forklift.flowers.length < 180
          ) {
            const flowerColors = [
              '#f472b6',
              '#facc15',
              '#fb7185',
              '#c084fc',
              '#38bdf8',
              '#4ade80',
              '#ffffff',
            ];
            const spoutX = forklift.hopperCol * TILE + 16;
            const spoutY = forklift.hopperRow * TILE + 44;
            for (let i = 0; i < 3; i++) {
              const isConfetti = i === 1;
              forklift.flowers.push({
                x: spoutX + (Math.random() - 0.5) * 18,
                y: spoutY + Math.random() * 6,
                vx: (Math.random() - 0.5) * 2.5,
                vy: 1.5 + Math.random() * 1.9,
                size: isConfetti ? 5 + Math.random() * 4 : 6 + Math.random() * 4,
                color:
                  flowerColors[Math.floor(Math.random() * flowerColors.length)],
                rot: Math.random() * Math.PI * 2,
                vRot: (Math.random() - 0.5) * 0.14,
                life: 900,
                isConfetti,
              });
            }
          }

          if (forklift.celebrateTimer === 0) {
            forklift.active = false;
            forklift.completed = true;
            player.x = Math.min(125 * TILE, forklift.x + 56);
            player.y = 13 * TILE - player.h;
            player.vx = 0;
            player.vy = 0;
            player.facing = 1;
            player.onGround = true;
            sfx.portalEnter();
            spawnParticles(player.x + 12, player.y + 15, '#4ade80', 22);
            addFloatingText(
              player.x + 12,
              player.y - 26,
              '✨ TOP GEDAAN! DOOR MET HET SPEL! ✨',
              '#4ade80',
            );
            syncHud();
          }
        } else {
          if (keys.left) {
            forklift.vx = Math.max(-4.2, forklift.vx - 0.55);
            forklift.facing = -1;
          } else if (keys.right) {
            forklift.vx = Math.min(4.2, forklift.vx + 0.55);
            forklift.facing = 1;
          } else {
            forklift.vx *= 0.82;
            if (Math.abs(forklift.vx) < 0.08) forklift.vx = 0;
          }

          const prevFlX = forklift.x;
          forklift.x = Math.max(
            79 * TILE,
            Math.min(124 * TILE, forklift.x + forklift.vx),
          );
          forklift.wheelAngle += forklift.vx * 0.14;

          if (keys.up || keys.jump) {
            forklift.forkHeight = Math.min(
              forklift.maxForkHeight,
              forklift.forkHeight + 2.5,
            );
          }
          if (keys.down) {
            forklift.forkHeight = Math.max(0, forklift.forkHeight - 2.5);
          }

          // Hindernis 1 (col 100): Kist OMHOOG tillen (> 60) voor de slagboom-sensor!
          const spanLeft =
            forklift.facing === -1 ? forklift.x - 19 : forklift.x;
          const spanRight =
            forklift.facing === 1 ? forklift.x + 67 : forklift.x + 42;
          const barrierX1 = forklift.barrierCol * TILE;
          const barrierX2 = (forklift.barrierCol + 1) * TILE;
          const gate1Open =
            (forklift.chestState === 'carried' && forklift.forkHeight >= 60) ||
            forklift.chestState === 'in_hopper';

          if (!gate1Open && spanRight > barrierX1 && spanLeft < barrierX2) {
            if (prevFlX <= barrierX1 - 20) {
              forklift.x =
                barrierX1 - (forklift.facing === 1 ? 67 : 42);
            } else {
              forklift.x =
                barrierX2 + (forklift.facing === -1 ? 19 : 0);
            }
            forklift.vx = 0;
            if (worldTime % 45 === 0) {
              addFloatingText(
                barrierX1 + 16,
                forklift.y - 110,
                forklift.chestState === 'ground'
                  ? '📦 PAK EERST DE KIST OP!'
                  : '⬆️ TIL DE KIST OMHOOG!',
                '#fde047',
              );
            }
          }

          // Hindernis 2 (cols 110..112): Vork & kist OMLAAG (<= 24) onder de lage stalen tunnelbalk!
          const overheadX1 = (forklift.overheadCol - 1) * TILE;
          const overheadX2 = (forklift.overheadCol + 2) * TILE;
          const curSpanLeft =
            forklift.facing === -1 ? forklift.x - 19 : forklift.x;
          const curSpanRight =
            forklift.facing === 1 ? forklift.x + 67 : forklift.x + 42;
          if (curSpanRight > overheadX1 && curSpanLeft < overheadX2) {
            if (forklift.forkHeight > 24) {
              const prevSpanRight =
                forklift.facing === 1 ? prevFlX + 67 : prevFlX + 42;
              const prevSpanLeft =
                forklift.facing === -1 ? prevFlX - 19 : prevFlX;
              if (prevSpanRight <= overheadX1 + 6) {
                forklift.x =
                  overheadX1 - (forklift.facing === 1 ? 67 : 42);
                forklift.vx = 0;
              } else if (prevSpanLeft >= overheadX2 - 6) {
                forklift.x =
                  overheadX2 + (forklift.facing === -1 ? 19 : 0);
                forklift.vx = 0;
              } else {
                forklift.forkHeight = 24;
              }
              if (worldTime % 45 === 0) {
                addFloatingText(
                  forklift.overheadCol * TILE + 16,
                  forklift.y - 102,
                  '⬇️ LAAT DE KIST & VORK ZAKKEN!',
                  '#fca5a5',
                );
              }
            }
          }

          player.x = forklift.x + 12;
          player.y = forklift.y - 44;
          player.facing = forklift.facing;
          player.vx = forklift.vx;
          player.vy = 0;
          player.onGround = true;

          // 1. Minecraft-kist oppakken vanaf de grond
          if (forklift.chestState === 'ground') {
            const forkTipX =
              forklift.facing === 1 ? forklift.x + 56 : forklift.x - 8;
            const chestCenterX = forklift.chestCol * TILE + 16;
            if (Math.abs(forkTipX - chestCenterX) <= 30) {
              if (forklift.forkHeight <= 24) {
                forklift.chestState = 'carried';
                score += 150;
                sfx.powerupSpawn();
                spawnParticles(
                  chestCenterX,
                  forklift.chestRow * TILE + 16,
                  '#facc15',
                  16,
                );
                addFloatingText(
                  chestCenterX,
                  forklift.chestRow * TILE - 18,
                  '📦 KIST OPGEPAKT! NAAR DE HOPPER!',
                  '#fde047',
                );
                syncHud();
              } else if (worldTime % 45 === 0) {
                addFloatingText(
                  chestCenterX,
                  forklift.chestRow * TILE - 18,
                  '⬇ ZAK DE VORK OM TE PAKKEN!',
                  '#fca5a5',
                );
              }
            }
          }

          // 2. Kist in de hoge Hopper plaatsen
          if (forklift.chestState === 'carried') {
            const carriedCenterX =
              forklift.facing === 1 ? forklift.x + 55 : forklift.x - 7;
            const carriedCenterY =
              forklift.y - 10 - forklift.forkHeight - 16;
            const hopperMouthX = forklift.hopperCol * TILE + 16;
            const hopperMouthY = forklift.hopperRow * TILE + 10;

            if (
              Math.abs(carriedCenterX - hopperMouthX) <= 34 &&
              Math.abs(carriedCenterY - hopperMouthY) <= 30
            ) {
              forklift.chestState = 'in_hopper';
              forklift.celebrateTimer = 170;
              score += 500;
              sfx.forkliftHopperSuccess();
              screenShake = 8;
              spawnParticles(hopperMouthX, hopperMouthY, '#fde047', 26);
              spawnParticles(hopperMouthX, hopperMouthY + 26, '#f472b6', 20);
              addFloatingText(
                hopperMouthX,
                hopperMouthY - 24,
                '🌸🎉 KIST IN DE HOPPER! +500',
                '#4ade80',
              );
              syncHud();
            } else if (
              Math.abs(carriedCenterX - hopperMouthX) <= 52 &&
              forklift.forkHeight < 100 &&
              worldTime % 45 === 0
            ) {
              addFloatingText(
                hopperMouthX,
                hopperMouthY + 34,
                '⬆️ TIL DE VORK OMHOOG!',
                '#fde047',
              );
            }
          }
        }
      }

      if (!forklift?.active) {
      if (is3DMode) {
        player.pitch = 0; // Horizon locked: no up/down camera tilt needed!
        const viewMode = getViewMode3D();

        if (viewMode === 'third-person') {
          // Level 2 Third-Person: Tom faces +X down the golden Nether bridge
          let wishX = 0;
          let wishZ = 0;
          if (keys.up) wishX += 1;
          if (keys.down) wishX -= 1;
          if (keys.left || keys.strafeLeft) wishZ -= 1;
          if (keys.right || keys.strafeRight) wishZ += 1;

          const len = Math.hypot(wishX, wishZ);
          if (len > 0.001) {
            wishX /= len;
            wishZ /= len;
            player.vx += wishX * ACCEL * 1.15;
            player.vz += wishZ * ACCEL * 1.15;
          } else {
            player.vx *= FRICTION;
            player.vz *= FRICTION;
          }
        } else {
          // Level 1 First-Person: smooth left/right strafing across the 3 lanes (locked horizon)
          const fx = -Math.sin(player.yaw);
          const fz = -Math.cos(player.yaw);
          const rx = Math.cos(player.yaw);
          const rz = -Math.sin(player.yaw);

          let moveF = 0;
          let moveR = 0;
          if (keys.up) moveF += 1;
          if (keys.down) moveF -= 1;
          if (keys.right || keys.strafeRight) moveR += 1;
          if (keys.left || keys.strafeLeft) moveR -= 1;

          let wishX = fx * moveF + rx * moveR;
          let wishZ = fz * moveF + rz * moveR;
          const len = Math.hypot(wishX, wishZ);
          if (len > 0.001) {
            wishX /= len;
            wishZ /= len;
            player.vx += wishX * ACCEL * 1.15;
            player.vz += wishZ * ACCEL * 1.15;
          } else {
            player.vx *= FRICTION;
            player.vz *= FRICTION;
          }
        }

        const horizSpeed = Math.hypot(player.vx, player.vz);
        if (horizSpeed > MAX_SPEED) {
          player.vx = (player.vx / horizSpeed) * MAX_SPEED;
          player.vz = (player.vz / horizSpeed) * MAX_SPEED;
        }
        if (Math.abs(player.vx) < 0.05) player.vx = 0;
        if (Math.abs(player.vz) < 0.05) player.vz = 0;
        player.facing = player.vx >= 0 ? 1 : -1;
      } else {
        // Classic 2D Side-View movement
        if (keys.left) {
          player.vx -= ACCEL;
          player.facing = -1;
        } else if (keys.right) {
          player.vx += ACCEL;
          player.facing = 1;
        } else {
          player.vx *= FRICTION;
          if (Math.abs(player.vx) < 0.1) player.vx = 0;
        }

        if (player.vx > MAX_SPEED) player.vx = MAX_SPEED;
        if (player.vx < -MAX_SPEED) player.vx = -MAX_SPEED;
        player.vz = 0;
        player.z = 0;
      }

      if (currentLevel === 4 && dkHammerTimer > 0) {
        dkHammerTimer--;
        if (dkHammerTimer % 15 === 0 || dkHammerTimer === 0) {
          syncHud();
        }
      }

      const isLadderUnlocked = (lad: DkLadder) =>
        !(lad.golden && lad.topRow === 14) ||
        redstoneSystems.some(
          (r) => r.id === 'l4_secret_ladder' && r.activated,
        );

      if (currentLevel === 4 && !is3DMode) {
        const pCenterX = player.x + player.w / 2;
        const pFeetY = player.y + player.h;
        const matchingLadder = dkLadders.find((lad) => {
          if (!isLadderUnlocked(lad)) return false;
          const lx = lad.col * TILE + 16;
          if (Math.abs(pCenterX - lx) > 15) return false;
          const topY = lad.topRow * TILE;
          const botY = lad.bottomRow * TILE;
          if (keys.up) {
            return pFeetY > topY + 2 && pFeetY <= botY + 10;
          }
          if (keys.down) {
            return pFeetY >= topY - 6 && pFeetY < botY - 2;
          }
          return false;
        });
        if (!onLadder && matchingLadder) {
          onLadder = true;
          player.vy = 0;
          player.onGround = false;
          player.coyoteTimer = 0;
          player.jumpBuffer = 0;
          keys.jumpJustPressed = false;
        }
      } else {
        onLadder = false;
      }

      if (onLadder) {
        const activeLad = dkLadders.find(
          (lad) =>
            isLadderUnlocked(lad) &&
            Math.abs(player.x + player.w / 2 - (lad.col * TILE + 16)) <= 18 &&
            player.y + player.h >= lad.topRow * TILE - 8 &&
            player.y + player.h <= lad.bottomRow * TILE + 10,
        );
        if (!activeLad) {
          onLadder = false;
        } else {
          player.vy = 0;
          player.onGround = false;
          player.coyoteTimer = 0;
          player.jumpBuffer = 0;
          if (keys.up || keys.down) {
            player.x += (activeLad.col * TILE + 4 - player.x) * 0.28;
            player.y += keys.up ? -3.1 : 3.1;
            player.walkFrame += 0.25;
          } else {
            player.x += player.vx * 0.45;
            if (Math.abs(player.x + player.w / 2 - (activeLad.col * TILE + 16)) > 16) {
              onLadder = false;
            }
          }
          if (player.x < TILE) player.x = TILE;
          if (player.x > getLevelWidth() - TILE - player.w) {
            player.x = getLevelWidth() - TILE - player.w;
          }
          if (onLadder && player.y + player.h <= activeLad.topRow * TILE) {
            player.y = activeLad.topRow * TILE - player.h;
            onLadder = false;
            player.onGround = true;
            player.vy = 0;
          } else if (
            onLadder &&
            player.y + player.h >= activeLad.bottomRow * TILE
          ) {
            player.y = activeLad.bottomRow * TILE - player.h;
            onLadder = false;
            player.onGround = true;
            player.vy = 0;
          }
          if (keys.jumpJustPressed && !keys.up) {
            onLadder = false;
            player.vy = jumpForce;
            player.jumpBuffer = 0;
            keys.jumpJustPressed = false;
            sfx.jump();
          }
          keys.jumpJustPressed = false;
        }
      }

      if (!onLadder) {
      if (player.onGround) {
        player.coyoteTimer = 8;
      } else if (player.coyoteTimer > 0) {
        player.coyoteTimer--;
      }

      if (keys.jumpJustPressed) {
        player.jumpBuffer = 8;
        keys.jumpJustPressed = false;
      } else if (player.jumpBuffer > 0) {
        player.jumpBuffer--;
      }

      if (player.jumpBuffer > 0 && player.coyoteTimer > 0) {
        player.vy = jumpForce;
        player.onGround = false;
        player.coyoteTimer = 0;
        player.jumpBuffer = 0;
        if (player.slimeBoostTimer > 0) {
          sfx.slimeBounce();
          spawnParticles(player.x + 12, player.y + player.h, '#4ade80', 8, player.z);
        } else {
          sfx.jump();
        }
      }

      if (!keys.jump && player.vy < -4.5) {
        player.vy *= 0.86;
      }

      player.vy = Math.min(player.vy + GRAVITY, 12);

      // Lopende banden in Wereld 4
      if (currentLevel === 4 && player.onGround) {
        const pCx = player.x + player.w / 2;
        const pFootY = player.y + player.h;
        for (const cv of dkConveyors) {
          if (
            Math.abs(pFootY - cv.row * TILE) <= 5 &&
            pCx >= cv.colStart * TILE &&
            pCx <= (cv.colEnd + 1) * TILE
          ) {
            player.x += cv.dir * cv.speed;
          }
        }
      }

      // Horizontal X move & collision
      player.x += player.vx;
      if (player.x < 0) {
        player.x = 0;
        player.vx = 0;
      }

      if (
        (currentLevel === 2 || currentLevel === 3) &&
        finalBattle?.started &&
        !finalBattle.defeated
      ) {
        const arenaMinX = currentLevel === 3 ? 163.5 * TILE : 168.5 * TILE;
        const arenaMaxX = (getGridCols() - 2) * TILE - player.w;
        if (player.x < arenaMinX) {
          player.x = arenaMinX;
          player.vx = 0;
        } else if (player.x > arenaMaxX) {
          player.x = arenaMaxX;
          player.vx = 0;
        }
      }

      // Corridor Z clamp in 3D mode (stays cleanly inside the 3-block playable path)
      if (is3DMode) {
        player.z += player.vz;
        const maxZ = 1.15 * TILE;
        if (player.z < -maxZ) {
          player.z = -maxZ;
          player.vz = 0;
        } else if (player.z > maxZ) {
          player.z = maxZ;
          player.vz = 0;
        }
      }

      if (!allLettersCollected() && player.x + player.w > flagGoal.blockadeX) {
        player.x = flagGoal.blockadeX - player.w;
        player.vx = -2.2;
        if (flagGoal.warningTimer <= 0) {
          sfx.blockadeWarning();
          spawnParticles(flagGoal.blockadeX, player.y + 10, '#ef4444', 12);
        }
        flagGoal.warningTimer = 180;
        syncHud();
      }
      if (flagGoal.warningTimer > 0) flagGoal.warningTimer--;

      const leftCol = Math.floor(player.x / TILE);
      const rightCol = Math.floor((player.x + player.w - 0.01) / TILE);
      const topRow = Math.floor(player.y / TILE);
      const bottomRow = Math.floor((player.y + player.h - 0.01) / TILE);

      const tryLevel3StepUp = (targetCol: number) => {
        if (
          currentLevel !== 3 ||
          !player.onGround ||
          player.vy < 0 ||
          targetCol < 0 ||
          targetCol >= getGridCols()
        ) {
          return false;
        }
        if (bottomRow < 1 || bottomRow >= getGridRows()) return false;
        if (grid[bottomRow][targetCol] !== 1) return false;
        const stepNewY = bottomRow * TILE - player.h;
        const stepTopRow = Math.floor(stepNewY / TILE);
        const stepBottomRow = Math.floor((stepNewY + player.h - 0.01) / TILE);
        for (let sr = stepTopRow; sr <= stepBottomRow; sr++) {
          for (let sc = leftCol; sc <= rightCol; sc++) {
            if (isSolidTile(sc, sr)) {
              return false;
            }
          }
        }
        player.y = stepNewY;
        return true;
      };

      if (player.vx > 0) {
        for (let r = topRow; r <= bottomRow; r++) {
          if (isSolidTile(rightCol, r)) {
            if (r === bottomRow && tryLevel3StepUp(rightCol)) {
              break;
            }
            if (grid[r][rightCol] === 14 && flagGoal.warningTimer <= 0) {
              flagGoal.warningTimer = 110;
              const tomHoe = hasTomMagicHoe();
              addFloatingText(
                rightCol * TILE,
                player.y - 16,
                isSvenMode()
                  ? 'DRUK OP [E] / [SLA] ⚡!'
                  : tomHoe
                    ? 'DRUK OP [E] / [SLA] ✨!'
                    : player.pickaxeUses > 0
                      ? 'DRUK OP [E] / [SLA] 🔨!'
                      : 'HAMER VAN THOR NODIG 🔨!',
                isSvenMode() ? '#38bdf8' : tomHoe ? '#4ade80' : '#38bdf8',
              );
            } else if (grid[r][rightCol] === 15 && flagGoal.warningTimer <= 0) {
              flagGoal.warningTimer = 90;
              addFloatingText(
                rightCol * TILE - 20,
                player.y - 18,
                theme === 'lego'
                  ? '⚡ HAAL EERST DE SCHAKELHENDEL OVER!'
                  : '⚡ HAAL EERST DE REDSTONE HENDEL OVER!',
                '#fde047',
              );
            }
            player.x = rightCol * TILE - player.w;
            player.vx = 0;
            break;
          }
        }
      } else if (player.vx < 0) {
        for (let r = topRow; r <= bottomRow; r++) {
          if (isSolidTile(leftCol, r)) {
            if (r === bottomRow && tryLevel3StepUp(leftCol)) {
              break;
            }
            player.x = (leftCol + 1) * TILE;
            player.vx = 0;
            break;
          }
        }
      }

      // Vertical Y move & collision
      player.y += player.vy;
      player.onGround = false;

      const newLeftCol = Math.floor((player.x + 2) / TILE);
      const newRightCol = Math.floor((player.x + player.w - 2.01) / TILE);
      const newTopRow = Math.floor(player.y / TILE);
      const newBottomRow = Math.floor((player.y + player.h - 0.01) / TILE);

      if (player.vy > 0) {
        for (let c = newLeftCol; c <= newRightCol; c++) {
          if (isSolidTile(c, newBottomRow)) {
            player.y = newBottomRow * TILE - player.h;
            if (grid[newBottomRow][c] === 12) {
              player.vy = -15.8;
              player.onGround = false;
              sfx.slimeBounce();
              spawnParticles(
                c * TILE + 16,
                newBottomRow * TILE,
                '#4ade80',
                14,
                player.z,
              );
              addFloatingText(
                c * TILE + 16,
                newBottomRow * TILE - 12,
                'BOING!',
                '#4ade80',
              );
            } else {
              player.vy = 0;
              player.onGround = true;
            }
            break;
          }
        }
      } else if (player.vy < 0) {
        for (let c = newLeftCol; c <= newRightCol; c++) {
          if (isSolidTile(c, newTopRow)) {
            player.y = (newTopRow + 1) * TILE;
            player.vy = 0;
            const centerCol = Math.floor((player.x + player.w / 2) / TILE);
            const hitCol = isSolidTile(centerCol, newTopRow) ? centerCol : c;
            handleBlockHit(hitCol, newTopRow);
            break;
          }
        }
      }
      }

      // --- WERELD 4 SPRINGVEREN, SUPER-HAMERS, VERRASSINGEN, KLINKNAGELS & TONNEN ---
      if (currentLevel === 4) {
        // Springveren (launch straight up through edge gaps)
        dkSprings.forEach((sp) => {
          if (sp.bounceAnim > 0) sp.bounceAnim--;
          const sx = sp.col * TILE;
          const sy = sp.row * TILE;
          if (
            player.x + player.w > sx + 2 &&
            player.x < sx + TILE - 2 &&
            player.y + player.h >= sy + 6 &&
            player.y + player.h <= sy + TILE + 4 &&
            player.vy >= -2
          ) {
            player.y = sy - player.h;
            player.vy = -14.2;
            player.onGround = false;
            onLadder = false;
            sp.bounceAnim = 18;
            sfx.springBoing();
            spawnParticles(sx + 16, sy + 12, '#fde047', 12);
            addFloatingText(sx + 16, sy - 14, 'BOING!! 🌀', '#fde047');
          }
        });

        // Super-Hamer oppakken
        dkHammers.forEach((hm) => {
          if (hm.collected) return;
          if (
            player.x < hm.x + 24 &&
            player.x + player.w > hm.x &&
            player.y < hm.y + 24 &&
            player.y + player.h > hm.y
          ) {
            hm.collected = true;
            dkHammerTimer = 420;
            score += 200;
            sfx.powerupCollect();
            spawnParticles(hm.x + 12, hm.y + 12, '#facc15', 18);
            addFloatingText(
              hm.x + 12,
              hm.y - 14,
              '🔨 SUPER-HAMER! SLA TONNEN STUK!',
              '#fde047',
            );
            syncHud();
          }
        });

        // Verrassingsitems (Paraplu, Hoed, Kroon, Banaan, Cadeaukist)
        dkSurprises.forEach((sp) => {
          if (sp.collected) return;
          if (
            player.x < sp.x + 24 &&
            player.x + player.w > sp.x &&
            player.y < sp.y + 24 &&
            player.y + player.h > sp.y
          ) {
            sp.collected = true;
            sfx.surpriseBonus();
            spawnParticles(sp.x + 12, sp.y + 12, '#fde047', 18);
            spawnParticles(sp.x + 12, sp.y + 12, '#f472b6', 12);
            if (sp.kind === 'banana') {
              lives = Math.min(3, lives + 1);
              player.poweredUp = true;
              score += 350;
              addFloatingText(
                sp.x + 12,
                sp.y - 16,
                '🍌 BANAAN! +❤️ & SCHILD!',
                '#fde047',
              );
            } else if (sp.kind === 'mystery_box') {
              score += 500;
              for (let k = -2; k <= 2; k++) {
                diamonds.push({
                  x: sp.x + k * 22,
                  y: sp.y - (2 - Math.abs(k)) * 10,
                  w: 20,
                  h: 20,
                  collected: false,
                  bobOffset: k * 0.4,
                });
              }
              addFloatingText(
                sp.x + 12,
                sp.y - 18,
                '🎁 VERRASSINGSKIST! DIAMANTEN!',
                '#38bdf8',
              );
            } else {
              const pts =
                sp.kind === 'crown' ? 600 : sp.kind === 'hat' ? 400 : 300;
              const lbl =
                sp.kind === 'crown'
                  ? `👑 KROON! +${pts}`
                  : sp.kind === 'hat'
                    ? `🎩 HOED! +${pts}`
                    : `☂️ PARAPLU! +${pts}`;
              score += pts;
              addFloatingText(sp.x + 12, sp.y - 16, lbl, '#fde047');
            }
            syncHud();
          }
        });

        // 4 Gouden Klinknagels (Rivets) op de Top Troonbrug (row 6)
        dkRivets.forEach((rv) => {
          if (rv.popped) return;
          const rx = rv.col * TILE;
          const ry = rv.row * TILE;
          if (
            player.x + player.w > rx + 4 &&
            player.x < rx + TILE - 4 &&
            player.y + player.h >= ry - 12 &&
            player.y <= ry + 10
          ) {
            rv.popped = true;
            sfx.rivetPop();
            screenShake = 9;
            score += 350;
            spawnParticles(rx + 16, ry, '#facc15', 18);
            if (finalBattle && !finalBattle.defeated) {
              finalBattle.started = true;
              finalBattle.firePowerUnlocked = true;
              finalBattle.hp = Math.max(0, finalBattle.hp - 1);
              finalBattle.hitFlash = 14;
              addFloatingText(
                rx + 16,
                ry - 20,
                `🔩 NAGEL LOS! (${finalBattle.hp}/${finalBattle.maxHp})`,
                '#fde047',
              );
              if (finalBattle.hp <= 0) {
                defeatFinalBoss();
                return;
              }
            }
            syncHud();
          }
        });

        // Koning Kong Tonnen spawnen & rollen langs de steigers
        if (!finalBattle?.defeated) {
          dkBarrelSpawnTimer--;
          if (dkBarrelSpawnTimer <= 0 && dkBarrels.length < 8) {
            dkBarrelSpawnTimer = finalBattle?.started ? 88 : 128;
            const bOriginX =
              (finalBattle?.bossX ?? 20 * TILE) +
              (finalBattle?.bossW ?? 68) / 2;
            const bOriginY = 6 * TILE - 14;
            const dir: 1 | -1 =
              Math.random() < 0.55
                ? player.x < bOriginX
                  ? -1
                  : 1
                : Math.random() < 0.5
                  ? -1
                  : 1;
            dkBarrels.push({
              id: nextBarrelId++,
              x: bOriginX,
              y: bOriginY,
              vx: dir * (2.5 + Math.random() * 0.7),
              vy: 0,
              r: 11,
              rot: 0,
              isTnt: Math.random() < 0.24,
              droppingLadderId: null,
              jumpedOver: false,
              alive: true,
            });
          }

          dkBarrels.forEach((b) => {
            if (!b.alive) return;
            b.rot += b.vx * 0.14;

            if (b.droppingLadderId !== null) {
              const lad = dkLadders.find((l) => l.id === b.droppingLadderId);
              b.vy = 3.5;
              b.y += b.vy;
              if (!lad || b.y + b.r >= lad.bottomRow * TILE) {
                if (lad) b.y = lad.bottomRow * TILE - b.r;
                b.vy = 0;
                b.droppingLadderId = null;
                b.vx = (Math.random() < 0.5 ? -1 : 1) * (2.5 + Math.random() * 0.6);
              }
            } else {
              b.vy = Math.min(b.vy + 0.44, 9.5);
              b.x += b.vx;
              b.y += b.vy;

              const bCol = Math.floor(b.x / TILE);
              const bBotRow = Math.floor((b.y + b.r) / TILE);
              if (b.vy >= 0 && isSolidTile(bCol, bBotRow)) {
                b.y = bBotRow * TILE - b.r;
                b.vy = 0;
                if (Math.abs(b.vx) < 0.2) {
                  b.vx = (Math.random() < 0.5 ? -1 : 1) * 2.6;
                }
              }

              const bLeftCol = Math.floor((b.x - b.r) / TILE);
              const bRightCol = Math.floor((b.x + b.r) / TILE);
              const bMidRow = Math.floor(b.y / TILE);
              if (b.vx < 0 && (b.x - b.r <= TILE || isSolidTile(bLeftCol, bMidRow))) {
                b.x = Math.max(TILE + b.r, (bLeftCol + 1) * TILE + b.r);
                b.vx = Math.abs(b.vx);
              } else if (
                b.vx > 0 &&
                (b.x + b.r >= (getGridCols() - 1) * TILE ||
                  isSolidTile(bRightCol, bMidRow))
              ) {
                b.x = Math.min(
                  (getGridCols() - 1) * TILE - b.r,
                  bRightCol * TILE - b.r,
                );
                b.vx = -Math.abs(b.vx);
              }

              // Soms rolt een ton via een ladder omlaag
              if (b.vy === 0 && player.y > b.y + 8) {
                for (const lad of dkLadders) {
                  if (!isLadderUnlocked(lad)) continue;
                  const lx = lad.col * TILE + 16;
                  if (
                    Math.abs(b.x - lx) < 3.5 &&
                    Math.abs(b.y + b.r - lad.topRow * TILE) < 5 &&
                    Math.random() < 0.38
                  ) {
                    b.x = lx;
                    b.droppingLadderId = lad.id;
                    break;
                  }
                }
              }
            }

            // Olievat links onderaan verbrandt de ton
            if (b.x < 2.6 * TILE && b.y > 39.5 * TILE) {
              b.alive = false;
              spawnParticles(b.x, b.y, '#f97316', 8);
              return;
            }
            if (b.y > getGridRows() * TILE + 30) {
              b.alive = false;
              return;
            }

            // Spring-bonus over ton (+100)
            const pCx = player.x + player.w / 2;
            const pBot = player.y + player.h;
            if (
              !b.jumpedOver &&
              Math.abs(pCx - b.x) < 16 &&
              pBot < b.y - b.r &&
              pBot > b.y - b.r - 56 &&
              !onLadder
            ) {
              b.jumpedOver = true;
              score += 100;
              sfx.diamond();
              addFloatingText(b.x, b.y - 20, '+100 SPRONG!', '#fde047');
              syncHud();
            }

            // Speler botst met ton (of slaat kapot met Super-Hamer!)
            if (
              player.x < b.x + b.r - 1 &&
              player.x + player.w > b.x - b.r + 1 &&
              player.y < b.y + b.r - 1 &&
              player.y + player.h > b.y - b.r + 1
            ) {
              if (dkHammerTimer > 0) {
                b.alive = false;
                player.swingTimer = 12;
                score += 250;
                sfx.barrelSmash();
                screenShake = Math.max(screenShake, 8);
                spawnParticles(
                  b.x,
                  b.y,
                  b.isTnt ? '#ef4444' : '#d97706',
                  16,
                );
                spawnParticles(b.x, b.y, '#fde047', 10);
                addFloatingText(b.x, b.y - 16, '🔨 KRAK! +250', '#fde047');
                syncHud();
              } else {
                b.alive = false;
                if (b.isTnt) {
                  sfx.tntExplosion();
                  screenShake = 10;
                  spawnParticles(b.x, b.y, '#ef4444', 18);
                } else {
                  spawnParticles(b.x, b.y, '#92400e', 12);
                }
                hurtPlayer(
                  'Geraakt door een ton van Koning Kong! Spring eroverheen of pak de Super-Hamer!',
                );
              }
            }
          });
          dkBarrels = dkBarrels.filter((b) => b.alive);
        }
      }

      if (player.invulnTimer > 0) player.invulnTimer--;
      if (!onLadder) {
        if (Math.abs(player.vx) > 0.2 && player.onGround) {
          player.walkFrame += 0.22;
        } else {
          player.walkFrame = 0;
        }
      }

      const pColClamped = Math.max(
        0,
        Math.min(getGridCols() - 1, Math.floor((player.x + player.w / 2) / TILE)),
      );
      const killY =
        currentLevel === 4
          ? getGridRows() * TILE + 40
          : currentLevel === 3
            ? Math.min(
                getGridRows() * TILE + 40,
                (getLevel3SurfaceRow(pColClamped) + 7) * TILE,
              )
            : logicalHeight + 40;
      if (player.y > killY) {
        hurtPlayer(
          'Je bent in een ravijn gevallen! Spring op tijd over de gaten heen.',
        );
      }

      // --- CHECKPOINT (alleen in Levels 1-3; Level 4 gebruikt healPoint & top-entree) ---
      if (currentLevel !== 4 && !checkpoint.activated && player.x >= checkpoint.x) {
        checkpoint.activated = true;
        sfx.checkpoint();
        spawnParticles(checkpoint.x + 12, checkpoint.y, '#ef4444', 16);
        addFloatingText(
          checkpoint.x - 10,
          checkpoint.y - 20,
          'CHECKPOINT!',
          '#fde047',
        );
      }

      // --- HERSTELPUNT NET VOOR DE EINDSTRIJD (LEVEL 2, 3 & 4) ---
      if (
        (currentLevel === 2 || currentLevel === 3 || currentLevel === 4) &&
        healPoint &&
        !healPoint.activated
      ) {
        const hx = healPoint.col * TILE + 16;
        const hy = healPoint.row * TILE + 16;
        if (
          Math.abs(player.x + player.w / 2 - hx) < 28 &&
          Math.abs(player.y + player.h / 2 - hy) < 40
        ) {
          healPoint.activated = true;
          bossCheckpointReached = true;
          lives = 3;
          player.poweredUp = true;
          checkpoint.x = healPoint.col * TILE;
          checkpoint.y = (healPoint.row - 2) * TILE;
          checkpoint.activated = true;
          sfx.powerupCollect();
          sfx.checkpoint();
          spawnParticles(hx, hy - 8, '#fb7185', 22);
          spawnParticles(hx, hy - 8, '#4ade80', 18);
          addFloatingText(
            hx,
            hy - 44,
            '❤️ HERSTELPUNT! VOLLE HARTJES & SCHILD!',
            '#4ade80',
          );
          syncHud();
        }
      }

      // --- LEVEL 2 & LEVEL 3 EINDSTRIJD TRIGGER ---
      if (
        currentLevel === 2 &&
        finalBattle &&
        !finalBattle.started &&
        allLettersCollected() &&
        player.x >= 170.2 * TILE
      ) {
        finalBattle.started = true;
        finalBattle.firePowerUnlocked = true;
        finalBattle.speechText =
          theme === 'lego'
            ? 'PAS OP! VERSLA DOCTOR DOOM!'
            : isMarioEnding()
              ? `PAS OP ${activeHeroNameUpper()}! SCHIET VUURBALLEN!`
              : 'PAS OP TOM! SCHIET VUURBALLEN!';
        checkpoint.x = 169 * TILE;
        checkpoint.y = 10 * TILE;
        checkpoint.activated = true;
        bossCheckpointReached = true;
        sfx.bossBattleStart();
        screenShake = 14;
        spawnParticles(
          player.x + 12,
          player.y + 15,
          theme === 'lego' ? '#38bdf8' : '#f97316',
          22,
        );
        spawnParticles(player.x + 12, player.y + 15, '#fde047', 16);
        addFloatingText(
          player.x + 12,
          player.y - 26,
          theme === 'lego'
            ? '⚡ EINDSTRIJD! ENERGIEKRACHT ⚡!'
            : '⚔️ EINDSTRIJD! VUURKRACHT 🔥!',
          theme === 'lego' ? '#38bdf8' : '#fde047',
        );
        syncHud();
      } else if (
        currentLevel === 3 &&
        finalBattle &&
        !finalBattle.started &&
        allLettersCollected() &&
        player.x >= 164 * TILE
      ) {
        finalBattle.started = true;
        finalBattle.firePowerUnlocked = true;
        checkpoint.x = 161 * TILE;
        checkpoint.y = (getLevel3SurfaceRow(161) - 2) * TILE;
        checkpoint.activated = true;
        bossCheckpointReached = true;
        sfx.orcRoar();
        screenShake = 16;
        spawnParticles(
          player.x + 12,
          player.y + 15,
          isSvenMode() ? '#38bdf8' : '#f97316',
          22,
        );
        spawnParticles(player.x + 12, player.y + 15, '#fde047', 16);
        addFloatingText(
          player.x + 12,
          player.y - 26,
          isSvenMode()
            ? '⚡ DE WITTE ORK! GEBRUIK ELEKTRICITEIT!'
            : '🐺 DE WITTE ORK! SCHIET MET [F] / [E]!',
          isSvenMode() ? '#38bdf8' : '#f87171',
        );
        syncHud();
      } else if (
        currentLevel === 4 &&
        finalBattle &&
        !finalBattle.started &&
        player.y <= 11.5 * TILE
      ) {
        finalBattle.started = true;
        finalBattle.firePowerUnlocked = true;
        checkpoint.x = 6 * TILE;
        checkpoint.y = 12 * TILE;
        checkpoint.activated = true;
        bossCheckpointReached = true;
        sfx.kongRoar();
        screenShake = 16;
        spawnParticles(player.x + 12, player.y + 15, '#facc15', 22);
        addFloatingText(
          player.x + 12,
          player.y - 26,
          theme === 'lego'
            ? '🦍 MEGA KONG-BOT! POP DE 4 NAGELS OF SCHIET!'
            : '🦍 KONING KONG! POP DE 4 NAGELS OF SCHIET!',
          '#fde047',
        );
        syncHud();
      }

      // --- 3D BUTTON PEDESTAL HALFWAY THROUGH LEVEL 1 & LEVEL 2 ---
      if (threeDButton && button3DCooldown <= 0) {
        const bx = threeDButton.col * TILE;
        const by = threeDButton.row * TILE;
        const overlapsPedestal =
          player.x + player.w > bx - 4 &&
          player.x < bx + TILE + 4 &&
          player.y + player.h > by &&
          player.y < by + TILE + 8 &&
          Math.abs(player.z) < 0.85 * TILE;

        if (overlapsPedestal && !threeDButton.pressed) {
          threeDButton.pressed = true;
          button3DCooldown = 60;
          if (!is3DMode) {
            toggle3DMode(true);
          }
        }
      }

      // --- 2D RETURN PORTAL AT END OF 3D SHOWCASE (COL 104) ---
      if (is3DMode && return2DPortal && portal2DCooldown <= 0) {
        const portalCenterX = return2DPortal.col * TILE + 16;
        if (Math.abs(player.x + player.w / 2 - portalCenterX) < 22) {
          portal2DCooldown = 90;
          button3DCooldown = 90;
          toggle3DMode(false);
          spawnParticles(player.x + 12, player.y + 15, '#4ade80', 22);
          addFloatingText(
            player.x + 12,
            player.y - 24,
            'DOOR MET HET AVONTUUR!',
            '#4ade80',
          );
        }
      }

      // Sync HUD when entering/leaving vicinity of surprise button
      if (worldTime % 15 === 0) {
        syncHud();
      }

      // --- LEVEL 1 & 2: REDSTONE / BLAUWE ENERGIE ACTIVATIE ---
      const completeRedstoneSystem = (
        rs: RedstoneSystem,
        triggerX: number,
        triggerY: number,
        message: string,
      ) => {
        rs.activated = true;
        sfx.redstoneSwitch();
        screenShake = 10;
        score += 350;

        rs.bridgeCols.forEach((c) => {
          grid[rs.bridgeRow][c] = 15;
          spawnParticles(
            c * TILE + 16,
            rs.bridgeRow * TILE + 16,
            theme === 'lego' ? '#38bdf8' : '#ef4444',
            10,
          );
        });

        for (let r = rs.doorTopRow; r <= rs.doorBottomRow; r++) {
          grid[r][rs.doorCol] = 0;
          spawnParticles(
            rs.doorCol * TILE + 16,
            r * TILE + 16,
            theme === 'lego' ? '#bae6fd' : '#fca5a5',
            8,
          );
        }

        if (rs.id === 'l4_secret_ladder') {
          for (const c of [20, 21, 23, 24]) {
            diamonds.push({
              x: c * TILE + 6,
              y: 16 * TILE + 6,
              w: 20,
              h: 20,
              collected: false,
              bobOffset: c * 0.4,
            });
          }
          addFloatingText(
            22 * TILE + 16,
            15 * TILE,
            '🪜 GOUDEN LIFT-LADDER OPEN!',
            '#fde047',
          );
        }

        addFloatingText(
          triggerX + 16,
          triggerY - 24,
          message,
          theme === 'lego' ? '#bae6fd' : '#fca5a5',
        );
        syncHud();
      };

      redstoneSystems.forEach((rs) => {
        if (rs.activated) return;
        const hasSecond = rs.lever2Col !== undefined && rs.lever2Row !== undefined;
        const leverReachX = 26;
        const leverReachY = 32;

        const l1X = rs.leverCol * TILE;
        const l1Y = rs.leverRow * TILE;
        const l1Done = hasSecond ? Boolean(rs.lever1Activated) : rs.activated;
        if (
          !l1Done &&
          Math.abs(player.x + player.w / 2 - (l1X + 16)) < leverReachX &&
          Math.abs(player.y + player.h / 2 - (l1Y + 16)) < leverReachY
        ) {
          rs.lever1Activated = true;
          if (!hasSecond || rs.lever2Activated) {
            completeRedstoneSystem(
              rs,
              l1X,
              l1Y,
              rs.kind === 'castle_gate'
                ? theme === 'lego'
                  ? '⚡ BLAUWE GLOED! KASTEELPOORT OPEN!'
                  : '⚡ REDSTONE GEACTIVEERD! KASTEELPOORT OPEN!'
                : theme === 'lego'
                  ? '⚡ SCHAKELAAR 2/2! BRUG & DEUR OPEN!'
                  : '⚡ REDSTONE 2/2! BRUG & DEUR OPEN!',
            );
            return;
          } else {
            sfx.redstoneSwitch();
            score += 150;
            spawnParticles(
              l1X + 16,
              l1Y + 16,
              theme === 'lego' ? '#38bdf8' : '#ef4444',
              14,
            );
            addFloatingText(
              l1X + 16,
              l1Y - 24,
              '⚡ 1/2! ACTIVEER NU HOGEROP!',
              theme === 'lego' ? '#38bdf8' : '#fde047',
            );
            syncHud();
          }
        }

        if (
          hasSecond &&
          !rs.lever2Activated &&
          rs.lever2Col !== undefined &&
          rs.lever2Row !== undefined
        ) {
          const l2X = rs.lever2Col * TILE;
          const l2Y = rs.lever2Row * TILE;
          if (
            Math.abs(player.x + player.w / 2 - (l2X + 16)) < leverReachX &&
            Math.abs(player.y + player.h / 2 - (l2Y + 16)) < leverReachY
          ) {
            rs.lever2Activated = true;
            if (rs.lever1Activated) {
              completeRedstoneSystem(
                rs,
                l2X,
                l2Y,
                theme === 'lego'
                  ? '⚡ SCHAKELAAR 2/2! BRUG & DEUR OPEN!'
                  : '⚡ REDSTONE 2/2! BRUG & DEUR OPEN!',
              );
            } else {
              sfx.redstoneSwitch();
              score += 150;
              spawnParticles(
                l2X + 16,
                l2Y + 16,
                theme === 'lego' ? '#38bdf8' : '#ef4444',
                14,
              );
              addFloatingText(
                l2X + 16,
                l2Y - 24,
                '⚡ 1/2! ACTIVEER OOK BENEDEN!',
                theme === 'lego' ? '#38bdf8' : '#fde047',
              );
              syncHud();
            }
          }
        }
      });

      // --- LEVEL 2: GEHEIME WARP-BUIS ---
      if (secretPipeSystem && !secretPipeSystem.used) {
        const pipeLeft = secretPipeSystem.entryCol * TILE - 4;
        const pipeRight = (secretPipeSystem.entryCol + 1) * TILE + 4;
        const pipeTop = secretPipeSystem.entryTopRow * TILE;
        if (
          keys.down &&
          player.onGround &&
          player.x + player.w > pipeLeft &&
          player.x < pipeRight &&
          Math.abs(player.y + player.h - pipeTop) < 8
        ) {
          secretPipeSystem.used = true;
          sfx.pipeWarp();
          spawnParticles(player.x + 12, player.y + 15, '#4ade80', 22);
          player.x = 61 * TILE + 8;
          player.y = 5 * TILE;
          player.vy = -4;
          score += 400;
          addFloatingText(
            player.x + 16,
            player.y - 16,
            '✨ GEHEIME SCHATKAMER! +400',
            '#fde047',
          );
          syncHud();
        }
      }

      // --- LEVEL 2: GHAST ---
      if (ghastBoss && ghastBoss.alive) {
        ghastBoss.y = ghastBoss.baseY + Math.sin(worldTime * 0.05) * 26;
        if (Math.abs(ghastBoss.x - player.x) < logicalWidth * 0.85) {
          ghastBoss.shootTimer--;
          if (ghastBoss.shootTimer <= 0) {
            ghastBoss.shootTimer = 115;
            sfx.fireballWhoosh();
            const dir = player.x < ghastBoss.x ? -1 : 1;
            fireballs.push({
              id: nextFireballId++,
              x: ghastBoss.x + 16,
              y: ghastBoss.y + 28,
              z: 0,
              vx: dir * 3.2,
              vy: 1.6,
              r: 8,
              life: 180,
            });
          }
        }

        if (
          player.x + player.w > ghastBoss.x &&
          player.x < ghastBoss.x + ghastBoss.w &&
          player.y + player.h > ghastBoss.y &&
          player.y < ghastBoss.y + ghastBoss.h
        ) {
          if (
            player.vy > 0 &&
            player.y - player.vy + player.h <= ghastBoss.y + 22
          ) {
            ghastBoss.hp--;
            player.vy = -11.5;
            sfx.stompEnemy();
            spawnParticles(ghastBoss.x + 22, ghastBoss.y + 22, '#f97316', 18);
            if (ghastBoss.hp <= 0) {
              ghastBoss.alive = false;
              score += 600;
              sfx.megaExplosion();
              screenShake = 16;
              addFloatingText(
                ghastBoss.x + 22,
                ghastBoss.y - 12,
                theme === 'lego'
                  ? '🔮 MYSTERIO VERSLAGEN! +600'
                  : '👻 GHAST VERSLAGEN! +600',
                '#fde047',
              );
              syncHud();
            } else {
              addFloatingText(
                ghastBoss.x + 22,
                ghastBoss.y - 12,
                'RAAK! NOG 1x SPRINGEN!',
                '#fca5a5',
              );
            }
          } else {
            hurtPlayer(
              theme === 'lego'
                ? 'Pas op voor Mysterio! Spring bovenop hem om hem te verslaan.'
                : 'Pas op voor de vliegende Nether-Ghast! Spring bovenop hem om hem te verslaan.',
            );
          }
        }
      }

      // --- LEVEL 2, 3 & 4 EINDBAAS (GHAST KONING / DOCTOR DOOM / WITTE ORK / KONING KONG) ---
      if (
        (currentLevel === 2 || currentLevel === 3 || currentLevel === 4) &&
        finalBattle &&
        finalBattle.started &&
        !finalBattle.defeated
      ) {
        if (finalBattle.hitFlash > 0) finalBattle.hitFlash--;
        if (finalBattle.fireCooldown > 0) finalBattle.fireCooldown--;

        if (finalBattle.bossType === 'king_kong' || currentLevel === 4) {
          finalBattle.phaseAngle += 0.038;
          const bossPatrolMinX = 11 * TILE;
          const bossPatrolMaxX = 32 * TILE - finalBattle.bossW;
          const centerX = (bossPatrolMinX + bossPatrolMaxX) / 2;
          const spanX = (bossPatrolMaxX - bossPatrolMinX) / 2;
          finalBattle.bossX =
            centerX + Math.sin(finalBattle.phaseAngle) * spanX;
          const bridgeFloorY = 6 * TILE - finalBattle.bossH;
          finalBattle.bossVy = Math.min((finalBattle.bossVy ?? 0) + 0.44, 9.5);
          finalBattle.bossY += finalBattle.bossVy;
          if (finalBattle.bossY >= bridgeFloorY) {
            finalBattle.bossY = bridgeFloorY;
            finalBattle.bossVy = 0;
            if (worldTime % 130 === 0) {
              finalBattle.bossVy = -8.6;
              sfx.kongRoar();
            }
          }

          finalBattle.shootTimer--;
          if (finalBattle.shootTimer <= 0) {
            finalBattle.shootTimer = finalBattle.hp <= 3 ? 68 : 92;
            sfx.fireballWhoosh();
            const originX = finalBattle.bossX + finalBattle.bossW / 2;
            const originY = finalBattle.bossY + 28;
            const dx = player.x + player.w / 2 - originX;
            const dy = player.y + player.h / 2 - originY;
            const dist = Math.max(20, Math.hypot(dx, dy));
            const spd = finalBattle.hp <= 3 ? 4.4 : 3.7;
            fireballs.push({
              id: nextFireballId++,
              x: originX,
              y: originY,
              z: 0,
              vx: (dx / dist) * spd,
              vy: (dy / dist) * spd,
              r: 9,
              life: 200,
            });
          }
        } else if (finalBattle.bossType === 'white_orc' || currentLevel === 3) {
          finalBattle.phaseAngle += 0.045;
          const playerCenterX = player.x + player.w / 2;
          const bossCenterX = finalBattle.bossX + finalBattle.bossW / 2;
          const speed = finalBattle.hp <= 3 ? 2.85 : 2.15;
          const dirToPlayer = playerCenterX >= bossCenterX ? 1 : -1;
          if (Math.abs(playerCenterX - bossCenterX) > 26) {
            finalBattle.bossX += dirToPlayer * speed;
          }
          finalBattle.bossX = Math.max(
            165 * TILE,
            Math.min(176.5 * TILE - finalBattle.bossW, finalBattle.bossX),
          );

          const summitFloorY = 11 * TILE - finalBattle.bossH;
          finalBattle.bossVy = Math.min((finalBattle.bossVy ?? 0) + 0.45, 10);
          finalBattle.bossY += finalBattle.bossVy;
          if (finalBattle.bossY >= summitFloorY) {
            finalBattle.bossY = summitFloorY;
            finalBattle.bossVy = 0;
            if (worldTime % 115 === 0) {
              finalBattle.bossVy = -9.6;
              sfx.orcRoar();
            }
          }

          finalBattle.shootTimer--;
          if (finalBattle.shootTimer <= 0) {
            finalBattle.shootTimer = finalBattle.hp <= 3 ? 62 : 84;
            sfx.fireballWhoosh();
            const originX = finalBattle.bossX + finalBattle.bossW / 2;
            const originY = finalBattle.bossY + 26;
            const dx = player.x + player.w / 2 - originX;
            const dy = player.y + player.h / 2 - originY;
            const dist = Math.max(20, Math.hypot(dx, dy));
            const spd = finalBattle.hp <= 3 ? 4.8 : 4.0;
            fireballs.push({
              id: nextFireballId++,
              x: originX,
              y: originY,
              z: 0,
              vx: (dx / dist) * spd,
              vy: (dy / dist) * spd,
              r: 10,
              life: 210,
              projectileKind: 'orc_axe',
            });
          }
        } else {
          finalBattle.phaseAngle += 0.036;
          const centerArenaX = 175.0 * TILE;
          finalBattle.bossX =
            centerArenaX +
            Math.sin(finalBattle.phaseAngle) * (3.6 * TILE) -
            finalBattle.bossW / 2;
          finalBattle.bossY =
            finalBattle.bossBaseY +
            Math.sin(finalBattle.phaseAngle * 2.1) * (2.2 * TILE);

          finalBattle.shootTimer--;
          if (finalBattle.shootTimer <= 0) {
            finalBattle.shootTimer = finalBattle.hp <= 2 ? 64 : 85;
            sfx.fireballWhoosh();
            const originX = finalBattle.bossX + finalBattle.bossW / 2;
            const originY = finalBattle.bossY + finalBattle.bossH - 12;
            const dx = player.x + player.w / 2 - originX;
            const dy = player.y + player.h / 2 - originY;
            const dist = Math.max(20, Math.hypot(dx, dy));
            const spd = finalBattle.hp <= 2 ? 4.3 : 3.7;
            fireballs.push({
              id: nextFireballId++,
              x: originX,
              y: originY,
              z: 0,
              vx: (dx / dist) * spd,
              vy: (dy / dist) * spd,
              r: 9,
              life: 210,
            });
          }
        }

        if (
          player.x + player.w > finalBattle.bossX + 4 &&
          player.x < finalBattle.bossX + finalBattle.bossW - 4 &&
          player.y + player.h > finalBattle.bossY + 4 &&
          player.y < finalBattle.bossY + finalBattle.bossH - 4
        ) {
          if (
            player.vy > 0 &&
            player.y - player.vy + player.h <= finalBattle.bossY + 26
          ) {
            finalBattle.hp--;
            finalBattle.hitFlash = 10;
            player.vy = -12;
            score += 200;
            sfx.bossHit();
            screenShake = 8;
            spawnParticles(
              finalBattle.bossX + finalBattle.bossW / 2,
              finalBattle.bossY + finalBattle.bossH / 2,
              '#fde047',
              18,
            );
            if (finalBattle.hp <= 0) {
              defeatFinalBoss();
              return;
            }
            addFloatingText(
              finalBattle.bossX + finalBattle.bossW / 2,
              finalBattle.bossY - 12,
              `RAAK! (${finalBattle.hp}/${finalBattle.maxHp})`,
              '#fde047',
            );
            syncHud();
          } else {
            hurtPlayer(
              finalBattle.bossType === 'king_kong' || currentLevel === 4
                ? 'Pas op voor Koning Kong! Loop over de 4 gouden nagels, spring bovenop hem of schiet met [F] / [E]!'
                : finalBattle.bossType === 'white_orc' || currentLevel === 3
                  ? 'Pas op voor de Witte Ork! Spring bovenop hem of schiet met [F] / [E] / [Klik]!'
                  : theme === 'lego'
                    ? 'Pas op voor Doctor DOOM! Schiet bliksemstralen met [F] / [E] / [Klik]!'
                    : 'Pas op voor de Ghast Koning! Schiet vuurballen met [F] / [E] / [Klik]!',
            );
          }
        }
      }

      fireballs.forEach((fb) => {
        if (fb.life <= 0) return;
        fb.x += fb.vx;
        fb.y += fb.vy;
        fb.life--;

        if (fb.fromPlayer) {
          // Heldhaftige vuurbal / bliksemschicht kan vijandelijke projectielen uit de lucht schieten!
          for (const other of fireballs) {
            if (other.fromPlayer || other.life <= 0) continue;
            if (Math.hypot(fb.x - other.x, fb.y - other.y) < fb.r + other.r + 6) {
              fb.life = 0;
              other.life = 0;
              score += 50;
              spawnParticles(
                fb.x,
                fb.y,
                fb.projectileKind === 'electric' ? '#38bdf8' : '#fde047',
                12,
              );
              addFloatingText(fb.x, fb.y - 10, '+50 AFGEWEERD!', '#fde047');
              syncHud();
              return;
            }
          }

          // Raak de eindbaas!
          if (
            finalBattle &&
            finalBattle.started &&
            !finalBattle.defeated &&
            fb.x + fb.r > finalBattle.bossX &&
            fb.x - fb.r < finalBattle.bossX + finalBattle.bossW &&
            fb.y + fb.r > finalBattle.bossY &&
            fb.y - fb.r < finalBattle.bossY + finalBattle.bossH
          ) {
            fb.life = 0;
            finalBattle.hp--;
            finalBattle.hitFlash = 12;
            score += 200;
            screenShake = 9;
            sfx.bossHit();
            spawnParticles(
              fb.x,
              fb.y,
              fb.projectileKind === 'electric' ? '#38bdf8' : '#f97316',
              18,
            );
            spawnParticles(fb.x, fb.y, '#fde047', 12);
            if (finalBattle.hp <= 0) {
              defeatFinalBoss();
              return;
            }
            addFloatingText(
              finalBattle.bossX + finalBattle.bossW / 2,
              finalBattle.bossY - 12,
              `${fb.projectileKind === 'electric' ? '⚡' : '🔥'} RAAK! (${finalBattle.hp}/${finalBattle.maxHp})`,
              fb.projectileKind === 'electric' ? '#38bdf8' : '#fde047',
            );
            syncHud();
            return;
          }

          // Raak Level 2 mid-boss (Ghast / Mysterio) met elektriciteit/vuurbal!
          if (
            ghastBoss &&
            ghastBoss.alive &&
            fb.x + fb.r > ghastBoss.x &&
            fb.x - fb.r < ghastBoss.x + ghastBoss.w &&
            fb.y + fb.r > ghastBoss.y &&
            fb.y - fb.r < ghastBoss.y + ghastBoss.h
          ) {
            fb.life = 0;
            ghastBoss.hp = Math.max(0, ghastBoss.hp - 1);
            spawnParticles(fb.x, fb.y, '#38bdf8', 14);
            if (ghastBoss.hp <= 0) {
              ghastBoss.alive = false;
              score += 600;
              sfx.megaExplosion();
              screenShake = 14;
              addFloatingText(
                ghastBoss.x + 22,
                ghastBoss.y - 12,
                theme === 'lego'
                  ? '🔮 MYSTERIO VERSLAGEN! +600'
                  : '👻 GHAST VERSLAGEN! +600',
                '#fde047',
              );
            } else {
              sfx.bossHit();
            }
            syncHud();
            return;
          }

          // Elektriciteit kan ook champignons in 2D raken!
          if (fb.projectileKind === 'electric') {
            for (const m of poisonMushrooms) {
              if (m.destroyed || m.lane !== 0) continue;
              const mx = m.col * TILE;
              const my = m.row * TILE;
              if (
                fb.x + fb.r > mx &&
                fb.x - fb.r < mx + TILE &&
                fb.y + fb.r > my &&
                fb.y - fb.r < my + TILE
              ) {
                fb.life = 0;
                hitPoisonMushroom(m);
                syncHud();
                return;
              }
            }
          }

          // Raak rollende Donkey Kong-tonnen in Wereld 4!
          if (currentLevel === 4) {
            for (const b of dkBarrels) {
              if (!b.alive || fb.life <= 0) continue;
              const dx = fb.x - (b.x + b.r);
              const dy = fb.y - (b.y + b.r);
              if (dx * dx + dy * dy < (fb.r + b.r + 4) * (fb.r + b.r + 4)) {
                fb.life = 0;
                b.alive = false;
                score += 250;
                sfx.barrelSmash();
                screenShake = Math.max(screenShake, 8);
                spawnParticles(
                  b.x + b.r,
                  b.y + b.r,
                  b.isTnt ? '#ef4444' : '#d97706',
                  16,
                );
                addFloatingText(b.x + b.r, b.y - 10, '💥 TON KAPOT! +250', '#fde047');
                syncHud();
                return;
              }
            }
          }

          // Raak eventuele kleine vijanden (Creepers ontploffen!)
          enemies.forEach((en) => {
            if (!en.alive || fb.life <= 0) return;
            if (
              fb.x + fb.r > en.x &&
              fb.x - fb.r < en.x + en.w &&
              fb.y + fb.r > en.y &&
              fb.y - fb.r < en.y + en.h
            ) {
              fb.life = 0;
              en.alive = false;
              score += 150;
              if (en.type === 'creeper') {
                en.squishedTimer = 22;
                sfx.creeperExplosion();
                screenShake = Math.max(screenShake, 10);
                spawnParticles(en.x + 14, en.y + 14, '#f97316', 14, en.z);
                spawnParticles(en.x + 14, en.y + 14, '#fde047', 12, en.z);
                spawnParticles(en.x + 14, en.y + 14, '#22c55e', 14, en.z);
                addFloatingText(en.x + 14, en.y - 12, '💥 BOEM! +150', '#fde047');
              } else {
                en.squishedTimer = 20;
                sfx.stompEnemy();
                spawnParticles(
                  en.x + 14,
                  en.y + 14,
                  fb.projectileKind === 'electric' ? '#38bdf8' : '#f97316',
                  12,
                  en.z,
                );
                addFloatingText(
                  en.x + 14,
                  en.y - 12,
                  fb.projectileKind === 'electric' ? '⚡ ZAP! +150' : '+150',
                  fb.projectileKind === 'electric' ? '#38bdf8' : '#86efac',
                );
              }
              syncHud();
            }
          });
          return;
        }

        if (
          player.x < fb.x + fb.r &&
          player.x + player.w > fb.x - fb.r &&
          player.y < fb.y + fb.r &&
          player.y + player.h > fb.y - fb.r
        ) {
          fb.life = 0;
          hurtPlayer(
            fb.projectileKind === 'orc_axe'
              ? 'Geraakt door de bijl van de Witte Ork! Ontwijk zijn bijlen of schiet terug met [F] / [E]!'
              : theme === 'lego'
                ? 'Geraakt door Doctor DOOM! Ontwijk zijn energiestralen of schiet terug met [F] / [E]!'
                : 'Geraakt door een Ghast-vuurbal! Ontwijk ze of schiet terug met [F] / [E]!',
          );
        }
      });
      fireballs = fireballs.filter((fb) => fb.life > 0);
      }

      const collectLeft = forklift?.active
        ? Math.min(player.x, forklift.x - 16)
        : player.x;
      const collectRight = forklift?.active
        ? Math.max(player.x + player.w, forklift.x + 74)
        : player.x + player.w;
      const collectTop = forklift?.active
        ? Math.min(player.y, forklift.y - 10 - forklift.forkHeight - 40)
        : player.y;
      const collectBottom = forklift?.active
        ? forklift.y
        : player.y + player.h;

      // --- DIAMONDS ---
      diamonds.forEach((d) => {
        if (d.collected) return;
        if (
          collectLeft < d.x + d.w &&
          collectRight > d.x &&
          collectTop < d.y + d.h &&
          collectBottom > d.y
        ) {
          d.collected = true;
          diamondCount++;
          score += 50;
          sfx.diamond();
          spawnParticles(
            d.x + 10,
            d.y + 10,
            theme === 'lego' ? '#facc15' : '#38bdf8',
            7,
          );
          syncHud();
        }
      });

      // --- PICKAXES / MJOLNIR / MAGISCHE SCHOFFEL ---
      pickaxeItems.forEach((pk) => {
        if (pk.collected) return;
        if (
          player.x < pk.x + pk.w &&
          player.x + player.w > pk.x &&
          player.y < pk.y + pk.h &&
          player.y + player.h > pk.y
        ) {
          pk.collected = true;
          player.pickaxeUses += pk.uses;
          score += 250;
          sfx.powerupCollect();
          const isTomHoe = hasTomMagicHoe();
          spawnParticles(
            pk.x + 12,
            pk.y + 12,
            isTomHoe ? '#4ade80' : '#38bdf8',
            18,
          );
          addFloatingText(
            pk.x + 12,
            pk.y - 14,
            isSvenMode()
              ? '⚡ ELEKTRICITEIT BONUS! +250'
              : isTomHoe
                ? '✨ KRACHT BONUS! +250'
                : '⚡ HAMER VAN THOR! DRUK [E] / [SLA]!',
            isSvenMode() ? '#38bdf8' : isTomHoe ? '#4ade80' : '#38bdf8',
          );
          syncHud();
        }
      });

      // --- LETTERS (B, E, J, O) ---
      letterItems.forEach((item) => {
        if (item.collected) return;
        item.bobOffset += 0.1;
        if (item.vy < 0) {
          item.y += item.vy;
          item.vy += 0.35;
          if (item.vy >= 0) item.vy = 0;
        }
        if (
          collectLeft < item.x + item.w &&
          collectRight > item.x &&
          collectTop < item.y + item.h &&
          collectBottom > item.y
        ) {
          item.collected = true;
          collectedLetters[item.letter] = true;
          score += 300;
          const count = Object.values(collectedLetters).filter(Boolean).length;
          sfx.letterCollect(count);
          spawnParticles(item.x + 12, item.y + 12, '#facc15', 20);
          addFloatingText(
            item.x + 12,
            item.y - 12,
            item.wrapped
              ? `✨ GEHEIME KIST OPEN! LETTER ${item.letter}!`
              : `LETTER ${item.letter}!`,
            '#fde047',
          );
          syncHud();

          if (allLettersCollected()) {
            sfx.allLettersUnlocked();
            addFloatingText(
              player.x + 12,
              player.y - 28,
              'ALLE LETTERS! FINISH OPEN!',
              '#4ade80',
            );
          }
        }
      });

      // --- SLIMEBALLS / OCTO-CELLEN ---
      if (!forklift?.active) {
      slimeballs.forEach((sb) => {
        if (sb.collected) return;
        sb.bobOffset += 0.12;
        if (sb.vy !== 0) {
          sb.vy = Math.min(sb.vy + 0.35, 7);
          sb.x += sb.vx;
          sb.y += sb.vy;

          const sbBottom = Math.floor((sb.y + sb.h) / TILE);
          const sbCol = Math.floor((sb.x + sb.w / 2) / TILE);
          if (sb.vy > 0 && isSolidTile(sbCol, sbBottom)) {
            sb.y = sbBottom * TILE - sb.h;
            sb.vy = -3.8;
          }
          if (isSolidTile(sbCol, Math.floor((sb.y + 8) / TILE))) {
            sb.vx *= -1;
          }
        }

        if (
          player.x < sb.x + sb.w &&
          player.x + player.w > sb.x &&
          player.y < sb.y + sb.h &&
          player.y + player.h > sb.y
        ) {
          sb.collected = true;
          slimeballCount++;
          score += 150;
          player.slimeBoostTimer = SLIME_BOOST_MAX;
          sfx.slimeballCollect();
          spawnParticles(sb.x + 10, sb.y + 10, '#4ade80', 14);
          addFloatingText(
            sb.x + 10,
            sb.y - 12,
            theme === 'lego' ? '⚡ OCTO-SPRONG!' : 'SLIME JUMP!',
            '#4ade80',
          );
          syncHud();
        }
      });

      // --- POWERUPS ---
      powerups.forEach((p) => {
        if (p.collected) return;
        p.vy = Math.min(p.vy + 0.4, 8);
        p.x += p.vx;
        const pCol = Math.floor((p.vx > 0 ? p.x + p.w : p.x) / TILE);
        const pRow = Math.floor((p.y + p.h / 2) / TILE);
        if (isSolidTile(pCol, pRow)) p.vx *= -1;

        p.y += p.vy;
        const pBottom = Math.floor((p.y + p.h) / TILE);
        const pCenterCol = Math.floor((p.x + p.w / 2) / TILE);
        if (p.vy > 0 && isSolidTile(pCenterCol, pBottom)) {
          p.y = pBottom * TILE - p.h;
          p.vy = 0;
        }

        if (
          player.x < p.x + p.w &&
          player.x + player.w > p.x &&
          player.y < p.y + p.h &&
          player.y + player.h > p.y
        ) {
          p.collected = true;
          player.poweredUp = true;
          if (lives < 3) lives++;
          score += 300;
          sfx.powerupCollect();
          spawnParticles(p.x + 12, p.y + 12, '#facc15', 16);
          addFloatingText(p.x, p.y - 12, 'GOUDEN APPEL!', '#fde047');
          syncHud();
        }
      });

      // --- VRIJ BEWEGENDE SWAMPBLOCKS ---
      swampBlocks.forEach((sb) => {
        sb.animTimer += 0.14;
        if (sb.bounceFlash > 0) sb.bounceFlash--;

        const sbGroundCol = Math.floor((sb.x + sb.w / 2) / TILE);
        const sbGroundRow = Math.floor((sb.y + sb.h + 2) / TILE);
        const onFloor =
          sb.vy >= 0 &&
          (isSolidTile(Math.floor((sb.x + 3) / TILE), sbGroundRow) ||
            isSolidTile(Math.floor((sb.x + sb.w - 3) / TILE), sbGroundRow));

        const frontX = sb.vx > 0 ? sb.x + sb.w + 3 : sb.x - 3;
        const frontCol = Math.floor(frontX / TILE);
        const bodyRow = Math.floor((sb.y + sb.h - 6) / TILE);
        const headClearRow = Math.floor((sb.y - TILE) / TILE);
        const floorAheadRow = Math.floor((sb.y + sb.h + 4) / TILE);

        const wallBlocking = isSolidTile(frontCol, bodyRow);
        const tallBarrier =
          wallBlocking && isSolidTile(frontCol, Math.max(0, bodyRow - 2));
        const pitAhead = !isSolidTile(frontCol, floorAheadRow);

        if (onFloor) {
          if (tallBarrier || sb.x <= 2 * TILE || sb.x >= 165 * TILE) {
            sb.vx *= -1;
          } else if (pitAhead || (wallBlocking && !isSolidTile(frontCol, Math.max(0, headClearRow)))) {
            // Spring vrij over kuilen, lava en lage obstakels heen!
            sb.vy = -8.8;
          } else if (Math.random() < 0.012) {
            sb.vy = -4.5;
          }
        }

        sb.vy = Math.min(sb.vy + 0.42, 10);
        sb.x += sb.vx;

        // X-botsing met dichte blokken
        const leftC = Math.floor(sb.x / TILE);
        const rightC = Math.floor((sb.x + sb.w - 0.01) / TILE);
        const topR = Math.floor((sb.y + 4) / TILE);
        const botR = Math.floor((sb.y + sb.h - 4) / TILE);
        if (sb.vx > 0) {
          for (let r = topR; r <= botR; r++) {
            if (isSolidTile(rightC, r)) {
              sb.x = rightC * TILE - sb.w;
              sb.vx = -Math.abs(sb.vx);
              break;
            }
          }
        } else if (sb.vx < 0) {
          for (let r = topR; r <= botR; r++) {
            if (isSolidTile(leftC, r)) {
              sb.x = (leftC + 1) * TILE;
              sb.vx = Math.abs(sb.vx);
              break;
            }
          }
        }
        if (sb.x < 1.5 * TILE) {
          sb.x = 1.5 * TILE;
          sb.vx = Math.abs(sb.vx);
        } else if (sb.x > 165 * TILE) {
          sb.x = 165 * TILE;
          sb.vx = -Math.abs(sb.vx);
        }

        sb.y += sb.vy;
        const newBottom = Math.floor((sb.y + sb.h) / TILE);
        const bLeft = Math.floor((sb.x + 3) / TILE);
        const bRight = Math.floor((sb.x + sb.w - 3) / TILE);
        if (
          sb.vy > 0 &&
          (isSolidTile(bLeft, newBottom) || isSolidTile(bRight, newBottom))
        ) {
          sb.y = newBottom * TILE - sb.h;
          sb.vy = 0;
        }
        const sbFloorRow =
          currentLevel === 3
            ? getLevel3SurfaceRow(Math.max(0, Math.min(LEVEL_COLS - 1, sbGroundCol)))
            : 13;
        if (sb.y > (sbFloorRow + 0.1) * TILE) {
          sb.y = (sbFloorRow + 0.1) * TILE;
          sb.vy = -9.6;
        }
        if (
          !isSolidTile(sbGroundCol, sbFloorRow) &&
          sb.y > (sbFloorRow - 1) * TILE &&
          sb.vy > 0
        ) {
          sb.vy = -8.4;
        }

        sb.z = is3DMode
          ? Math.sin(worldTime * 0.035 + sb.id * 1.7) * (TILE * 0.85)
          : 0;

        // Speler botst / stuitert hoog op het vrij bewegende Swampblock!
        if (
          player.x < sb.x + sb.w - 1 &&
          player.x + player.w > sb.x + 1 &&
          player.y < sb.y + sb.h &&
          player.y + player.h > sb.y &&
          (!is3DMode || Math.abs(player.z - sb.z) < TILE * 0.95)
        ) {
          const prevBottom = player.y - player.vy + player.h;
          if (player.vy >= 0 && prevBottom <= sb.y + 20) {
            player.y = sb.y - player.h;
            player.vy = -15.8;
            player.onGround = false;
            sb.bounceFlash = 10;
            sfx.slimeBounce();
            spawnParticles(sb.x + sb.w / 2, sb.y, '#4ade80', 14, sb.z);
            addFloatingText(sb.x + sb.w / 2, sb.y - 12, 'BOING!', '#4ade80');
          } else {
            // Zacht duwtje omhoog/opzij zodat speler er nooit in vast komt te zitten
            player.vy = Math.min(player.vy, -6.2);
            player.vx = (player.x + player.w / 2 < sb.x + sb.w / 2 ? -1 : 1) * 3.2;
            sb.bounceFlash = 6;
          }
        }
      });

      // --- ENEMIES ---
      enemies.forEach((en) => {
        if (!en.alive) {
          if (en.squishedTimer > 0) en.squishedTimer--;
          return;
        }
        if (Math.abs(en.x - player.x) > logicalWidth * 1.1) return;

        en.animTimer += 0.15;
        en.vy = Math.min(en.vy + 0.5, 10);

        if (en.type === 'slime') {
          en.hopTimer++;
          const onFloor = isSolidTile(
            Math.floor((en.x + 14) / TILE),
            Math.floor((en.y + en.h + 2) / TILE),
          );
          if (onFloor && en.hopTimer > 55) {
            en.vy = -5.8;
            en.hopTimer = 0;
          }
        }

        const frontX = en.vx > 0 ? en.x + en.w + 2 : en.x - 2;
        const frontCol = Math.floor(frontX / TILE);
        const bodyRow = Math.floor((en.y + en.h - 6) / TILE);
        const floorRow = Math.floor((en.y + en.h + 4) / TILE);

        if (isSolidTile(frontCol, bodyRow) || !isSolidTile(frontCol, floorRow)) {
          en.vx *= -1;
        }

        en.x += en.vx;
        en.y += en.vy;

        const eBottom = Math.floor((en.y + en.h) / TILE);
        const eLeft = Math.floor((en.x + 3) / TILE);
        const eRight = Math.floor((en.x + en.w - 3) / TILE);
        if (
          en.vy > 0 &&
          (isSolidTile(eLeft, eBottom) || isSolidTile(eRight, eBottom))
        ) {
          en.y = eBottom * TILE - en.h;
          en.vy = 0;
        }

        if (
          player.x < en.x + en.w - 2 &&
          player.x + player.w > en.x + 2 &&
          player.y < en.y + en.h - 2 &&
          player.y + player.h > en.y + 2 &&
          Math.abs(player.z - en.z) < TILE * 0.9
        ) {
          const playerBottomPrev = player.y - player.vy + player.h;
          if (player.vy > 0 && playerBottomPrev <= en.y + 15) {
            en.alive = false;
            player.vy = -9.2;
            score += 150;
            if (en.type === 'creeper') {
              en.squishedTimer = 22;
              sfx.creeperExplosion();
              screenShake = Math.max(screenShake, 10);
              spawnParticles(en.x + 14, en.y + 14, '#f97316', 14, en.z);
              spawnParticles(en.x + 14, en.y + 14, '#fde047', 12, en.z);
              spawnParticles(en.x + 14, en.y + 14, '#22c55e', 14, en.z);
              addFloatingText(en.x + 14, en.y - 12, '💥 BOEM! +150', '#fde047');
            } else {
              en.squishedTimer = 25;
              sfx.stompEnemy();
              spawnParticles(
                en.x + 14,
                en.y + 14,
                '#4ade80',
                12,
                en.z,
              );
              addFloatingText(en.x, en.y - 10, '+150', '#86efac');

              slimeballs.push({
                x: en.x + 4,
                y: en.y,
                w: 20,
                h: 20,
                vx: (Math.random() > 0.5 ? 1 : -1) * 1.4,
                vy: -5.5,
                collected: false,
                bobOffset: 0,
              });
            }
            syncHud();
          } else {
            hurtPlayer(
              theme === 'lego'
                ? 'Pas op voor Green Goblin en Doc Ock! Spring bovenop ze om ze te verslaan.'
                : 'Een monster heeft je te pakken! Spring bovenop ze om ze te verslaan.',
            );
          }
        }
      });

      // --- GIFTIGE CHAMPIGNONS (1-BLOK OBSTAKELS OP 3-BANEN PAD, 3x SLAAN MET PICKAXE!) ---
      poisonMushrooms.forEach((m) => {
        if (m.hitFlash > 0) m.hitFlash--;
        if (m.destroyed) return;
        if (!is3DMode && m.lane !== 0) return;
        const mx = m.col * TILE;
        const my = m.row * TILE;
        const mz = m.lane * TILE;
        if (
          player.x < mx + TILE - 5 &&
          player.x + player.w > mx + 5 &&
          player.y < my + TILE &&
          player.y + player.h > my + 8 &&
          (!is3DMode || Math.abs(player.z - mz) < 18)
        ) {
          spawnParticles(mx + 16, my + 12, '#a855f7', 12, mz);
          addFloatingText(mx + 16, my - 14, 'BAH! CHAMPIGNON! 🍄', '#e879f9');
          player.vx = -3.2;
          player.vy = -4.2;
          hurtPlayer(
            isSvenMode()
              ? 'Bah, een champignon! Geef hem een stroomstoot of loop eromheen.'
              : hasTomMagicHoe()
                ? 'Bah, een champignon! Sla hem 3x kapot met je wapen of loop eromheen.'
                : 'Bah, een champignon! Sla hem 3x kapot met Mjölnir of loop eromheen.',
          );
        }
      });

      // --- GOAL REACHED ---
      if (
        currentLevel !== 4 &&
        allLettersCollected() &&
        !((currentLevel === 2 || currentLevel === 3) && finalBattle && !finalBattle.defeated) &&
        player.x + player.w >= flagGoal.x &&
        player.y + player.h >= flagGoal.topY
      ) {
        triggerVictorySequence();
      }
      }

      // --- MINECRAFT KIPPEN, EIEREN & RENNENDE KUIKENS ---
      chickens.forEach((ch) => {
        const nearPlayer = Math.abs(ch.x - player.x) < logicalWidth * 1.15;
        ch.animTimer += 0.16;
        ch.x += ch.vx;
        if (ch.x <= ch.minX) {
          ch.x = ch.minX;
          ch.vx = Math.abs(ch.vx);
          ch.facing = 1;
        } else if (ch.x >= ch.maxX) {
          ch.x = ch.maxX;
          ch.vx = -Math.abs(ch.vx);
          ch.facing = -1;
        }

        const chCol = Math.max(
          0,
          Math.min(getGridCols() - 1, Math.floor((ch.x + 12) / TILE)),
        );
        const surfR =
          currentLevel === 4 ? 42 : currentLevel === 3 ? getLevel3SurfaceRow(chCol) : 13;
        const groundTop = surfR * TILE - 22;
        if (ch.y >= groundTop && Math.random() < 0.01) {
          ch.vy = -3.2;
        }
        ch.vy += 0.35;
        ch.y += ch.vy;
        if (ch.y >= groundTop) {
          ch.y = groundTop;
          ch.vy = 0;
        }

        if (nearPlayer) {
          ch.eggTimer--;
          if (ch.eggTimer <= 0) {
            ch.eggTimer = 200 + Math.floor(Math.random() * 140);
            ch.vy = -3.5;
            chickenEggs.push({
              id: nextEggId++,
              x: ch.x + (ch.facing === 1 ? 2 : 14),
              y: ch.y + 10,
              vy: 0,
              hatchTimer: 65,
              hatched: false,
            });
            if (Math.abs(ch.x - player.x) < logicalWidth * 0.85) {
              sfx.chickenEgg();
              spawnParticles(ch.x + 12, ch.y + 14, '#ffffff', 4);
            }
          }
        }
      });

      chickenEggs.forEach((egg) => {
        if (egg.hatched) return;
        egg.vy = Math.min(egg.vy + 0.35, 6);
        egg.y += egg.vy;
        const eggCol = Math.max(
          0,
          Math.min(getGridCols() - 1, Math.floor((egg.x + 5) / TILE)),
        );
        const surfR =
          currentLevel === 4 ? 42 : currentLevel === 3 ? getLevel3SurfaceRow(eggCol) : 13;
        const floorY = surfR * TILE - 11;
        if (egg.y >= floorY) {
          egg.y = floorY;
          egg.vy = 0;
        }
        egg.hatchTimer--;
        if (egg.hatchTimer <= 0) {
          egg.hatched = true;
          const fleeDir: 1 | -1 = egg.x >= player.x ? 1 : -1;
          babyChicks.push({
            id: nextChickId++,
            x: egg.x,
            y: egg.y - 4,
            vx: fleeDir * (2.6 + Math.random() * 0.7),
            vy: -3.6,
            facing: fleeDir,
            life: 230,
            animTimer: 0,
          });
          if (Math.abs(egg.x - player.x) < logicalWidth * 0.9) {
            sfx.chickPeep();
            spawnParticles(egg.x + 5, egg.y + 4, '#fef08a', 7);
            addFloatingText(egg.x + 5, egg.y - 12, '🐣 PIEP!', '#fef08a');
          }
        }
      });
      chickenEggs = chickenEggs.filter((egg) => !egg.hatched);

      babyChicks.forEach((chick) => {
        chick.animTimer += 0.24;
        const col = Math.max(
          0,
          Math.min(getGridCols() - 1, Math.floor((chick.x + 7) / TILE)),
        );
        const surfR =
          currentLevel === 4 ? 42 : currentLevel === 3 ? getLevel3SurfaceRow(col) : 13;
        const frontCol = Math.floor(
          (chick.x + (chick.facing === 1 ? 16 : -2)) / TILE,
        );
        if (isSolidTile(frontCol, surfR - 1)) {
          chick.vx *= -1;
          chick.facing = (chick.facing * -1) as 1 | -1;
        }
        chick.x += chick.vx;
        chick.vy = Math.min(chick.vy + 0.36, 7);
        chick.y += chick.vy;
        if (
          chick.vy >= 0 &&
          chick.y >= surfR * TILE - 14 &&
          chick.y <= surfR * TILE + 8 &&
          isSolidTile(col, surfR)
        ) {
          chick.y = surfR * TILE - 14;
          chick.vy = -(2.7 + Math.random() * 1.3);
        }
        chick.life--;
      });
      babyChicks = babyChicks.filter(
        (c) => c.life > 0 && c.y < getGridRows() * TILE + 40,
      );

      const targetCamX = player.x - logicalWidth * 0.36;
      const maxCamX = Math.max(0, getLevelWidth() - logicalWidth);
      const clampedTarget = Math.max(0, Math.min(maxCamX, targetCamX));
      cameraX += (clampedTarget - cameraX) * 0.14;
      if (currentLevel === 3) {
        const maxCamY = Math.max(0, getGridRows() * TILE - logicalHeight);
        const slopeGroundY = getSmoothLevel3SurfaceY(player.x + player.w / 2);
        let targetCamY = slopeGroundY - logicalHeight * 0.72;
        if (player.onGround && player.y + player.h < slopeGroundY - TILE * 2) {
          targetCamY = player.y + player.h - logicalHeight * 0.72;
        }
        const topSafeMargin = 64;
        if (player.y < targetCamY + topSafeMargin) {
          targetCamY = player.y - topSafeMargin;
        }
        const clampedCamY = Math.max(0, Math.min(maxCamY, targetCamY));
        cameraY += (clampedCamY - cameraY) * 0.055;
      } else if (currentLevel === 4) {
        const maxCamY = Math.max(0, getGridRows() * TILE - logicalHeight);
        if (onLadder || player.onGround) {
          level4CamAnchorY = player.y + player.h - logicalHeight * 0.68;
        } else {
          const topMargin = 72;
          const botMargin = 54;
          if (player.y < level4CamAnchorY + topMargin) {
            level4CamAnchorY = player.y - topMargin;
          } else if (
            player.y + player.h >
            level4CamAnchorY + logicalHeight - botMargin
          ) {
            level4CamAnchorY =
              player.y + player.h - (logicalHeight - botMargin);
          }
        }
        const clampedCamY = Math.max(0, Math.min(maxCamY, level4CamAnchorY));
        cameraY += (clampedCamY - cameraY) * 0.085;
      } else {
        cameraY = 0;
      }
    };

    // Keyboard & Mouse Input
    const onKeyDown = (e: KeyboardEvent) => {
      const targetTag = (e.target as HTMLElement | null)?.tagName;
      if (targetTag === 'INPUT' || targetTag === 'TEXTAREA') {
        return;
      }
      sfx.unlock();
      if (
        ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space', ' '].includes(
          e.key,
        )
      ) {
        e.preventDefault();
      }

      if (e.code === 'ArrowLeft') keys.left = true;
      if (e.code === 'ArrowRight') keys.right = true;
      if (e.code === 'KeyA') {
        keys.left = true;
        keys.strafeLeft = true;
      }
      if (e.code === 'KeyD') {
        keys.right = true;
        keys.strafeRight = true;
      }
      if (e.code === 'ArrowUp' || e.code === 'KeyW') {
        keys.up = true;
        if (!is3DMode) {
          if (!keys.jump) keys.jumpJustPressed = true;
          keys.jump = true;
        }
      }
      if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        keys.down = true;
      }
      if (e.code === 'Space') {
        if (!keys.jump) keys.jumpJustPressed = true;
        keys.jump = true;
      }
      if (e.code === 'KeyE' || e.code === 'KeyX' || e.code === 'Enter') {
        usePickaxeOrInteract();
      }
      if (
        e.code === 'KeyF' ||
        e.code === 'ShiftLeft' ||
        e.code === 'ShiftRight'
      ) {
        shootHeroFireball();
      }
      if (e.code === 'KeyV' && is3DUnlocked && state === GAME_STATE.PLAYING) {
        toggle3DMode();
      }
      if (e.code === 'KeyH' && is3DMode) {
        setDockCollapsed((prev) => !prev);
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'ArrowLeft') keys.left = false;
      if (e.code === 'ArrowRight') keys.right = false;
      if (e.code === 'KeyA') {
        keys.left = false;
        keys.strafeLeft = false;
      }
      if (e.code === 'KeyD') {
        keys.right = false;
        keys.strafeRight = false;
      }
      if (e.code === 'ArrowUp' || e.code === 'KeyW') {
        keys.up = false;
        if (!is3DMode) keys.jump = false;
      }
      if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        keys.down = false;
      }
      if (e.code === 'Space') {
        keys.jump = false;
      }
    };

    // 2D Canvas direct click on the "3D" button pedestal or shoot fireball in final battle!
    const on2DCanvasPointerDown = (e: PointerEvent) => {
      sfx.unlock();
      if (state !== GAME_STATE.PLAYING || is3DMode) return;
      const bounds = canvas2D.getBoundingClientRect();
      const clickX = ((e.clientX - bounds.left) / bounds.width) * logicalWidth;
      const clickY = ((e.clientY - bounds.top) / bounds.height) * logicalHeight;

      const rect = get3DButtonScreenRect(threeDButton, cameraX, cameraY);
      if (
        rect &&
        clickX >= rect.x - 16 &&
        clickX <= rect.x + rect.w + 16 &&
        clickY >= rect.y - 16 &&
        clickY <= rect.y + rect.h + 16
      ) {
        toggle3DMode(true);
        return;
      }

      if (
        (currentLevel === 2 || currentLevel === 3 || currentLevel === 4) &&
        finalBattle?.firePowerUnlocked &&
        !finalBattle.defeated
      ) {
        player.facing =
          clickX + cameraX >= player.x + player.w / 2 ? 1 : -1;
        shootHeroFireball();
        return;
      }

      if (!forklift?.active) {
        player.facing =
          clickX + cameraX >= player.x + player.w / 2 ? 1 : -1;
        usePickaxeOrInteract();
      }
    };

    // Easy 3D Horizontal-Only Drag-to-Look (no vertical pitch, no pointer-lock trap)
    let isDraggingLook = false;
    let dragStartX = 0;
    let dragMoved = false;

    const applyLookDelta = (dx: number) => {
      if (getViewMode3D() !== 'first-person') return;
      const sens = 0.003;
      player.yaw -= dx * sens;
      player.pitch = 0;
    };

    const onThreePointerDown = (e: PointerEvent) => {
      sfx.unlock();
      if (!is3DMode || state !== GAME_STATE.PLAYING) return;
      isDraggingLook = true;
      dragStartX = e.clientX;
      dragMoved = false;
    };

    const onWindowPointerMove = (e: PointerEvent) => {
      if (!is3DMode || state !== GAME_STATE.PLAYING) return;
      if (isDraggingLook) {
        const dx = e.clientX - dragStartX;
        if (Math.abs(dx) > 3) dragMoved = true;
        dragStartX = e.clientX;
        applyLookDelta(dx * 1.3);
      }
    };

    const onWindowPointerUp = () => {
      if (isDraggingLook && !dragMoved && is3DMode && state === GAME_STATE.PLAYING) {
        // Quick tap/click when not pointer-locked also swings/interacts!
        usePickaxeOrInteract();
      }
      isDraggingLook = false;
    };

    const onPointerLockChange = () => {
      pointerLocked = document.pointerLockElement === threeMount;
      syncHud();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    canvas2D.addEventListener('pointerdown', on2DCanvasPointerDown);
    threeMount.addEventListener('pointerdown', onThreePointerDown);
    window.addEventListener('pointermove', onWindowPointerMove);
    window.addEventListener('pointerup', onWindowPointerUp);
    document.addEventListener('pointerlockchange', onPointerLockChange);

    actionsRef.current = {
      startNewGame,
      goToMenu: () => {
        is3DMode = false;
        if (document.pointerLockElement === threeMount) {
          document.exitPointerLock?.();
        }
        sfx.stopBgm();
        keys.left = false;
        keys.right = false;
        keys.up = false;
        keys.down = false;
        keys.jump = false;
        keys.jumpJustPressed = false;
        confetti = [];
        screenShake = 0;
        state = GAME_STATE.START;
        syncHud();
      },
      setTheme: (nextTheme: GameTheme) => {
        theme = nextTheme;
        player.w = 24;
        player.h = 30;
        syncHud();
      },
      setLegoHero: (nextHero: LegoHeroId) => {
        legoHero = nextHero;
        syncHud();
      },
      setPlayerCharacter: (nextChar: PlayableCharacterId) => {
        playerCharacter = nextChar;
        const nextName =
          CHARACTER_OPTIONS.find((c) => c.id === nextChar)?.name ?? 'Tom';
        setPlayerNameInput((prev) => {
          const isDefault =
            prev === 'Tom' || CHARACTER_OPTIONS.some((c) => c.name === prev);
          return isDefault ? nextName : prev;
        });
        player.w = 24;
        player.h = 30;
        syncHud();
      },
      retryLevel: () => {
        is3DMode = false;
        if (
          (currentLevel === 2 || currentLevel === 3 || currentLevel === 4) &&
          bossCheckpointReached &&
          finalBattle &&
          !finalBattle.defeated
        ) {
          sfx.unlock();
          sfx.startBgm();
          lives = 3;
          player.poweredUp = true;
          fireballs = [];
          dkBarrels = [];
          dkHammerTimer = 0;
          onLadder = false;
          finalBattle.started = false;
          finalBattle.hp = finalBattle.maxHp;
          finalBattle.hitFlash = 0;
          finalBattle.shootTimer = 75;
          finalBattle.firePowerUnlocked = false;
          finalBattle.fireCooldown = 0;
          finalBattle.speechText =
            currentLevel === 3
              ? null
              : currentLevel === 4
                ? isMarioEnding()
                  ? 'MAMMA MIA! HELP BOVENOP!'
                  : `${activeHeroNameUpper()}! KLIM NAAR DE TOP!`
                : isMarioEnding()
                  ? 'MAMMA MIA! HELP ME!!'
                  : `${activeHeroNameUpper()}! HELP ME!!`;
          finalBattle.tomSpeechText = null;
          if (currentLevel === 4) {
            checkpoint.x = 6 * TILE;
            checkpoint.y = 12 * TILE;
          } else if (currentLevel === 3) {
            checkpoint.x = 161 * TILE;
            checkpoint.y = (getLevel3SurfaceRow(161) - 2) * TILE;
          } else {
            checkpoint.x = 169 * TILE;
            checkpoint.y = 10 * TILE;
          }
          checkpoint.activated = true;
          state = GAME_STATE.PLAYING;
          resetPlayerToSpawn();
          addFloatingText(
            player.x + 16,
            player.y - 26,
            '❤️ HERSTELPUNT! OPNIEUW KLAAR!',
            '#4ade80',
          );
          syncHud();
          return;
        }
        startLevel(currentLevel, false);
      },
      nextLevel: () => {
        if (currentLevel >= 4) {
          saveUnlockedWorld(5);
          onUnlockWorldRef.current(5);
          sfx.stopBgm();
          state = GAME_STATE.START;
          syncHud();
          setWorld5Active(true);
          return;
        }
        startLevel((currentLevel + 1) as 1 | 2 | 3 | 4, true);
      },
      toggleMute: () => {
        const m = sfx.toggleMute();
        setMuted(m);
      },
      toggle3DMode,
      usePickaxeOrInteract,
      shootFireball: shootHeroFireball,
      setKey: (k, v) => {
        sfx.unlock();
        if (k === 'jump') {
          if (v && !keys.jump) keys.jumpJustPressed = true;
          keys.jump = v;
        } else if (k === 'up') {
          keys.up = v;
        } else if (k === 'down') {
          keys.down = v;
        } else if (k === 'left') {
          keys.left = v;
        } else if (k === 'right') {
          keys.right = v;
        }
      },
    };

    // Initial level setup
    buildLevel(1);
    syncHud();

    let loopHandle = 0;
    let isDisposed = false;

    const tick = () => {
      if (isDisposed) return;

      update();

      if (is3DMode) {
        if (!threeRendererRef.current) {
          threeRendererRef.current = new ThreeWorldRenderer(threeMount);
        }
        threeRendererRef.current.syncAndRender({
          level: currentLevel,
          buildId,
          theme,
          legoHero,
          playerCharacter,
          worldTime,
          viewMode: getViewMode3D(),
          transitionAlpha,
          grid,
          player,
          diamonds,
          slimeballs,
          swampBlocks,
          pickaxeItems,
          letterItems,
          powerups,
          enemies,
          poisonMushrooms,
          fireballs,
          ghastBoss,
          redstoneSystems,
          threeDButton,
          return2DPortal,
          checkpoint,
          flagGoal,
          allLettersCollected: allLettersCollected(),
          blockBounces,
          particles,
          screenShake,
        });

        if (threeRendererRef.current.isSoftwareGl) {
          loopHandle = threeRendererRef.current.afterDraw(tick);
          return;
        }
      } else {
        render2DScene(ctx, {
          state,
          theme,
          legoHero,
          playerCharacter,
          level: currentLevel,
          worldTime,
          logicalWidth,
          logicalHeight,
          cameraX,
          cameraY,
          screenShake,
          grid,
          player,
          diamonds,
          slimeballs,
          swampBlocks,
          pickaxeItems,
          letterItems,
          powerups,
          enemies,
          chickens,
          chickenEggs,
          babyChicks,
          poisonMushrooms,
          fireballs,
          ghastBoss,
          redstoneSystems,
          secretPipeSystem,
          threeDButton,
          return2DPortal,
          isaCutscene,
          finalBattle,
          forklift,
          healPoint,
          dkLadders,
          dkBarrels,
          dkConveyors,
          dkSprings,
          dkHammers,
          dkRivets,
          dkSurprises,
          dkHammerTimer,
          slowMoIntensity:
            slowMoFactor < 0.96
              ? Math.min(1, (1 - slowMoFactor) / 0.7)
              : 0,
          checkpoint,
          flagGoal,
          castleDoor,
          allLettersCollected: allLettersCollected(),
          missingLetters: getMissingLettersList(),
          blockBounces,
          particles,
          floatingTexts,
          confetti,
        });
      }

      loopHandle = requestAnimationFrame(tick);
    };

    loopHandle = requestAnimationFrame(tick);

    return () => {
      isDisposed = true;
      cancelAnimationFrame(loopHandle);
      clearTimeout(loopHandle);
      sfx.stopBgm();
      window.removeEventListener('resize', resizeCanvas);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      canvas2D.removeEventListener('pointerdown', on2DCanvasPointerDown);
      threeMount.removeEventListener('pointerdown', onThreePointerDown);
      window.removeEventListener('pointermove', onWindowPointerMove);
      window.removeEventListener('pointerup', onWindowPointerUp);
      document.removeEventListener('pointerlockchange', onPointerLockChange);
      threeRendererRef.current?.dispose();
      threeRendererRef.current = null;
    };
  }, []);

  const heartsStr = (() => {
    let str = '';
    for (let i = 0; i < hud.lives; i++) str += '❤️';
    if (hud.poweredUp) str += '🛡️';
    return str || '💔';
  })();

  const slimePct = Math.max(
    0,
    Math.min(100, (hud.slimeBoostTimer / SLIME_BOOST_MAX) * 100),
  );

  const show3DToggleBtn =
    hud.state === GAME_STATE.PLAYING && (hud.is3DMode || hud.is3DUnlocked);

  return (
    <div
      id="game-wrapper"
      className="relative w-screen h-screen overflow-hidden bg-[#1e293b] select-none font-mono"
    >
      {world5Active && (
        <World5TowerDefense
          playerName={
            CHARACTER_OPTIONS.find((c) => c.id === hud.playerCharacter)?.name ??
            'Tom'
          }
          onBackToMenu={() => {
            setWorld5Active(false);
            actionsRef.current?.goToMenu();
          }}
          onVictory={(tdScore) => {
            const updated = saveUnlockedWorld(5);
            setUnlockedWorld(updated);
            if (tdScore > 0 && qualifiesForTop3(tdScore, highScores)) {
              const entry: HighScoreEntry = {
                id: `${Date.now()}-w5`,
                name:
                  CHARACTER_OPTIONS.find((c) => c.id === hud.playerCharacter)
                    ?.name ?? 'Tom',
                score: Math.floor(tdScore),
                theme: 'minecraft',
                level: 5,
                createdAt: new Date().toISOString(),
              };
              const nextScores = [...highScores, entry]
                .sort((a, b) => b.score - a.score)
                .slice(0, 3);
              setHighScores(nextScores);
              saveHighScores(nextScores);
            }
          }}
        />
      )}
      {/* 2D Canvas */}
      <canvas
        ref={canvas2DRef}
        className={`block w-full h-full ${hud.is3DMode ? 'hidden' : 'block'}`}
        style={{ imageRendering: 'pixelated' }}
      />

      {/* Dedicated isolated 3D WebGL Mount Container */}
      <div
        ref={threeMountRef}
        className={`absolute inset-0 w-full h-full ${
          hud.is3DMode
            ? 'visible pointer-events-auto'
            : 'invisible pointer-events-none'
        }`}
      />

      {/* 3D Transition Flash */}
      {transitionFlash && (
        <div className="pointer-events-none absolute inset-0 z-40 bg-sky-300/60 transition-opacity duration-300" />
      )}

      {/* First-Person Crosshair when in Level 1 First-Person 3D Mode */}
      {hud.is3DMode &&
        hud.viewMode3D === 'first-person' &&
        hud.state === GAME_STATE.PLAYING && (
          <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
            <div className="relative h-6 w-6">
              <div className="absolute left-1/2 top-0 h-full w-0.5 -translate-x-1/2 bg-white/85 shadow-[0_0_2px_#000]" />
              <div className="absolute top-1/2 left-0 h-0.5 w-full -translate-y-1/2 bg-white/85 shadow-[0_0_2px_#000]" />
            </div>
          </div>
        )}

      {/* HUD Top Bar (Hidden during Cinema Finale, no backdrop-filter over WebGL!) */}
      {!hud.cinemaMode && (
        <div className="pointer-events-none absolute top-0 left-0 right-0 z-20 flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 sm:px-5">
          <div
            className={`flex items-center gap-3 rounded-md border-[3px] px-3 py-1.5 text-sm font-black shadow-[0_4px_0_rgba(0,0,0,0.55)] sm:text-base ${
              hud.theme === 'lego'
                ? 'border-[#111827] bg-[#1e3a8a]/95 text-white'
                : 'border-[#4b5563] bg-[#111827]/90 text-[#f9fafb]'
            }`}
          >
            <div className="text-[#fde047] whitespace-nowrap">
              {hud.theme === 'lego'
                ? `${LEGO_HERO_OPTIONS.find((h) => h.id === hud.legoHero)?.shortName ?? 'AVENGERS'} · LVL ${hud.level}`
                : `${CHARACTER_OPTIONS.find((c) => c.id === hud.playerCharacter)?.shortName ?? 'TOM'} · LVL ${hud.level}`}
            </div>
            <div>{heartsStr}</div>
            {(hud.pickaxeUses > 0 ||
              hud.theme === 'minecraft' ||
              hud.legoHero === 'tom') && (() => {
                const mcChar = CHARACTER_OPTIONS.find(
                  (c) => c.id === hud.playerCharacter,
                );
                const isMcWeapon = hud.theme === 'minecraft' || hud.legoHero === 'tom';
                const emoji =
                  hud.theme === 'minecraft'
                    ? (mcChar?.weaponEmoji ?? '✨')
                    : hud.legoHero === 'tom'
                      ? '✨'
                      : '🔨';
                const label =
                  hud.theme === 'minecraft'
                    ? (mcChar?.weaponLabel ?? 'SCHOFFEL')
                    : hud.legoHero === 'tom'
                      ? 'SCHOFFEL'
                      : String(hud.pickaxeUses);
                const isSvenHud =
                  hud.theme === 'minecraft' && hud.playerCharacter === 'sven';
                return (
                  <div
                    className={`flex items-center gap-1 rounded border-2 px-2 py-0.5 text-xs text-white sm:text-sm ${
                      isSvenHud
                        ? 'border-[#7dd3fc] bg-[#0369a1] shadow-[0_0_12px_rgba(56,189,248,0.75)]'
                        : isMcWeapon
                          ? 'border-[#86efac] bg-[#15803d] shadow-[0_0_12px_rgba(74,222,128,0.65)]'
                          : 'border-[#bae6fd] bg-[#0284c7]'
                    }`}
                    title={
                      isSvenHud
                        ? 'Sven Elektricien · Elektriciteit (Druk op E / X / Sla-knop / Klik)'
                        : isMcWeapon
                          ? 'Speciaal Wapen (Druk op E / X / Sla-knop / Klik)'
                          : 'Hamer van Thor / Mjölnir (Druk op E / X / Sla-knop)'
                    }
                  >
                    {emoji} <span className="tabular-nums">{label}</span>
                  </div>
                );
              })()}
            {(hud.dkHammerTimer ?? 0) > 0 && (
              <div
                className="flex animate-pulse items-center gap-1 rounded border-2 border-[#fde047] bg-[#b45309] px-2 py-0.5 text-xs font-black text-white shadow-[0_0_12px_rgba(250,204,21,0.8)] sm:text-sm"
                title="Donkey Super-Hamer actief! Raak tonnen of druk op [E]!"
              >
                🔨 <span className="tabular-nums">{Math.ceil((hud.dkHammerTimer ?? 0) / 60)}s</span>
              </div>
            )}
          </div>

          {/* Geheime Letters Tracker: B E J O */}
          <div
            className={`flex items-center gap-1.5 rounded-md border-[3px] px-2.5 py-1.5 shadow-[0_4px_0_rgba(0,0,0,0.55)] ${
              hud.theme === 'lego'
                ? 'border-[#111827] bg-[#1e3a8a]/95'
                : 'border-[#4b5563] bg-[#111827]/90'
            }`}
          >
            {(['B', 'E', 'J', 'O'] as LetterKey[]).map((letter) => {
              const got = hud.collectedLetters[letter];
              return (
                <div
                  key={letter}
                  className={`flex h-7 w-7 items-center justify-center rounded font-black text-sm sm:h-8 sm:w-8 sm:text-base transition-transform ${
                    got
                      ? 'scale-110 border-2 border-white bg-gradient-to-b from-[#fde047] to-[#eab308] text-[#7f1d1d]'
                      : 'border-2 border-dashed border-[#6b7280] bg-[#111827]/90 text-[#6b7280]'
                  }`}
                >
                  {letter}
                </div>
              );
            })}
          </div>

          <div
            className={`flex items-center gap-3 rounded-md border-[3px] px-3 py-1.5 text-sm font-black shadow-[0_4px_0_rgba(0,0,0,0.55)] sm:text-base ${
              hud.theme === 'lego'
                ? 'border-[#111827] bg-[#1e3a8a]/95 text-white'
                : 'border-[#4b5563] bg-[#111827]/90 text-[#f9fafb]'
            }`}
          >
            <div
              className="flex items-center gap-1 tabular-nums"
              title={hud.theme === 'lego' ? 'Mysterium' : 'Diamanten'}
            >
              {hud.theme === 'lego' ? (
                <span className="text-[#facc15] drop-shadow-[0_0_6px_rgba(250,204,21,0.85)]">
                  ✦
                </span>
              ) : (
                <span className="text-[#38bdf8]">◆</span>
              )}
              <span>{hud.diamonds}</span>
            </div>
            <div className="flex items-center gap-1 tabular-nums">
              <span className="text-[#4ade80]">●</span>
              <span>{hud.slimeballs}</span>
              {hud.slimeBoostTimer > 0 && (
                <div className="ml-1 h-2.5 w-12 overflow-hidden rounded border-2 border-[#14532d] bg-[#1f2937]">
                  <div
                    className="h-full bg-[#4ade80]"
                    style={{ width: `${slimePct}%` }}
                  />
                </div>
              )}
            </div>
            <div className="flex items-center gap-1 tabular-nums">
              <span className="text-[#a3e635]">SCORE:</span>
              <span>{String(hud.score).padStart(4, '0')}</span>
            </div>
          </div>

          <div className="pointer-events-auto flex items-center gap-2">
            {show3DToggleBtn && (
              <button
                onClick={() => actionsRef.current?.toggle3DMode()}
                className={`cursor-pointer rounded-md border-[3px] border-b-[5px] px-3 py-1.5 text-sm font-black text-white whitespace-nowrap shrink-0 transition-transform active:translate-y-0.5 ${
                  hud.is3DMode
                    ? 'border-[#7c2d12] bg-[#ea580c] hover:bg-[#f97316]'
                    : 'border-[#0c4a6e] bg-[#0284c7] hover:bg-[#0ea5e9]'
                }`}
                title="Wissel van perspectief (Toets V)"
              >
                {hud.is3DMode ? 'ZIJAANZICHT' : 'VERRASSING'}
              </button>
            )}
            <button
              onClick={() => actionsRef.current?.toggleMute()}
              className="cursor-pointer rounded-md border-[3px] border-[#1f2937] border-b-[5px] bg-[#4b5563] px-3 py-1.5 text-sm font-black text-white whitespace-nowrap shrink-0 hover:bg-[#6b7280] active:translate-y-0.5"
              aria-label="Geluid aan of uit"
            >
              {muted ? '🔇 UIT' : '🔊 AAN'}
            </button>
          </div>
        </div>
      )}

      {/* Finish Blockade Warning Banner (visible in 2D and 3D) */}
      {hud.missingLettersWarning.length > 0 &&
        hud.state === GAME_STATE.PLAYING && (
          <div className="pointer-events-none absolute top-16 left-1/2 z-20 -translate-x-1/2 rounded-md border-[3px] border-[#ef4444] bg-[#111827]/95 px-4 py-2 text-center shadow-lg">
            <div className="text-sm font-black text-[#fde047]">
              ⛔ FINISH GEBLOKKEERD!
            </div>
            <div className="text-xs font-bold text-white">
              Loop terug over de trap voor letter(s):{' '}
              <span className="text-[#fde047]">
                {hud.missingLettersWarning.join(', ')}
              </span>
            </div>
          </div>
        )}

      {/* Boss Health Bar in Level 2, 3 & 4 Final Battle */}
      {hud.bossBattle?.active &&
        !hud.bossBattle.defeated &&
        hud.state === GAME_STATE.PLAYING && (
          <div
            className={`pointer-events-none absolute top-16 left-1/2 z-20 flex -translate-x-1/2 flex-col items-center rounded-md border-[3px] bg-[#111827]/95 px-4 py-2 shadow-lg ${
              hud.bossBattle.bossType === 'king_kong' || hud.level === 4
                ? 'border-[#f59e0b]'
                : hud.bossBattle.bossType === 'white_orc' || hud.level === 3
                  ? 'border-[#94a3b8]'
                  : hud.theme === 'lego'
                    ? 'border-[#22c55e]'
                    : 'border-[#ef4444]'
            }`}
          >
            <div className="mb-1 flex items-center gap-2 text-xs font-black tracking-wide text-[#fde047] sm:text-sm">
              <span>
                {hud.bossBattle.bossType === 'king_kong' || hud.level === 4
                  ? hud.theme === 'lego'
                    ? '🤖 MEGA KONG-BOT · DONKEY TOREN'
                    : '🦍 KONING KONG · DONKEY TOREN'
                  : hud.bossBattle.bossType === 'white_orc' || hud.level === 3
                    ? '🐺 DE WITTE ORK · MISTBERGEN'
                    : hud.theme === 'lego'
                      ? '⚡ DOCTOR DOOM · BEVRIJD ISA!'
                      : hud.playerCharacter !== 'tom'
                        ? '👑 GHAST KONING • BEVRIJD LUIGI!'
                        : '👑 GHAST KONING • BEVRIJD ISA!'}
              </span>
              <span className="text-white tabular-nums">
                {hud.bossBattle.hp}/{hud.bossBattle.maxHp}
              </span>
            </div>
            <div className="flex gap-1.5">
              {Array.from({ length: hud.bossBattle.maxHp }).map((_, idx) => (
                <div
                  key={idx}
                  className={`h-3 w-7 rounded-sm border border-black/60 transition-colors sm:w-9 ${
                    idx < hud.bossBattle!.hp
                      ? hud.bossBattle?.bossType === 'king_kong' || hud.level === 4
                        ? 'bg-gradient-to-b from-[#facc15] to-[#b45309]'
                        : hud.bossBattle?.bossType === 'white_orc' || hud.level === 3
                          ? 'bg-gradient-to-b from-[#f1f5f9] to-[#dc2626]'
                          : hud.theme === 'lego'
                            ? 'bg-gradient-to-b from-[#4ade80] to-[#15803d]'
                            : 'bg-gradient-to-b from-[#fb923c] to-[#dc2626]'
                      : 'bg-[#374151]'
                  }`}
                />
              ))}
            </div>
            <div
              className={`mt-1 text-[11px] font-bold ${
                hud.bossBattle.bossType === 'king_kong' || hud.level === 4
                  ? 'text-[#fde68a]'
                  : hud.bossBattle.bossType === 'white_orc' || hud.level === 3
                    ? 'text-[#cbd5e1]'
                    : hud.theme === 'lego'
                      ? 'text-[#bae6fd]'
                      : 'text-[#fed7aa]'
              }`}
            >
              {hud.bossBattle.bossType === 'king_kong' || hud.level === 4
                ? '🔩 Loop over de 4 Gouden Nagels of schiet met [F] / [E] / [Klik]!'
                : hud.theme === 'minecraft' && hud.playerCharacter === 'sven'
                  ? '⚡ [F] / [E] / [Klik]: Schiet Elektriciteit!'
                  : hud.theme === 'lego'
                    ? '⚡ [F] / [E] / [Klik]: Schiet Energiestraal!'
                    : '🔥 [F] / [E] / [Klik]: Schiet Vuurbal!'}
            </div>
          </div>
        )}

      {/* Forklift ("Heftruck") HUD Banner in Level 2 */}
      {hud.inForklift && hud.state === GAME_STATE.PLAYING && (
        <div className="pointer-events-none absolute top-16 left-1/2 z-20 -translate-x-1/2 rounded-md border-[3px] border-[#facc15] bg-[#111827]/95 px-4 py-2 text-center shadow-lg">
          <div className="text-xs font-black tracking-wide text-[#fde047] sm:text-sm">
            {hud.forkliftHasChest
              ? '🚜 HEFTRUCK: TIL DE KIST HOOG IN DE HOPPER!'
              : '🚜 HEFTRUCK: PAK DE MINECRAFT-KIST OP!'}
          </div>
          <div className="mt-0.5 text-[11px] font-bold text-slate-200">
            ◀ ▶ Rijden • ▲ / Spatie: Vork Omhoog • ▼: Vork Omlaag
          </div>
        </div>
      )}

      {/* Collapsible Surprise Controls Bottom Dock (Zero viewport occlusion) */}
      {hud.is3DMode && hud.state === GAME_STATE.PLAYING && (
        <div
          className={`pointer-events-auto fixed bottom-3 left-1/2 z-20 flex -translate-x-1/2 flex-col items-center transition-transform duration-200 ${
            dockCollapsed ? 'translate-y-[calc(100%-26px)]' : 'translate-y-0'
          }`}
        >
          <button
            onClick={() => setDockCollapsed((c) => !c)}
            className="mb-1 cursor-pointer rounded-t border-2 border-[#4b5563] bg-[#111827]/95 px-3 py-0.5 text-[11px] font-bold text-[#fde047]"
          >
            {dockCollapsed ? '▴ Toon Besturing (H)' : '▾ Verberg (H)'}
          </button>
          <div className="flex flex-wrap items-center justify-center gap-3 rounded-lg border-2 border-[#4b5563] bg-[#111827]/95 px-4 py-2 text-xs font-bold text-slate-100 shadow-lg whitespace-nowrap">
            <span className="text-[#38bdf8]">VERRASSINGS-MODUS</span>
            <span className="text-slate-500">·</span>
            <span>
              {hud.viewMode3D === 'third-person'
                ? 'WASD / Pijlen: Loop • E/X: Sla champignons (3x)'
                : 'W/▲ Vooruit • A/D of ◀/▶: Stuur • E/X: Sla champignons (3x)'}
            </span>
            <span className="text-slate-500">·</span>
            <span>Spatie: Springen</span>
            <span className="text-slate-500">·</span>
            <span className="text-[#4ade80]">Groene Poort: Verder met het level</span>
          </div>
        </div>
      )}

      {/* Start Screen Overlay */}
      {hud.state === GAME_STATE.START && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-slate-900/80 p-3 sm:p-4">
          <div
            className={`max-h-[94vh] w-full max-w-[620px] overflow-y-auto rounded-lg border-4 p-4 text-center sm:p-6 ${
              hud.theme === 'lego'
                ? 'border-[#111827] bg-[#fef9c3] text-[#111827] shadow-[inset_0_4px_0_#ffffff,0_14px_35px_rgba(0,0,0,0.75)]'
                : 'border-[#1f2937] bg-[#c6c6c6] text-[#1f2937] shadow-[inset_4px_4px_0_#fff,inset_-4px_-4px_0_#555,0_14px_35px_rgba(0,0,0,0.75)]'
            }`}
          >
            <div
              className={`mb-2 rounded-md border-4 px-4 py-2.5 text-2xl font-black tracking-wider text-[#fde047] sm:text-4xl ${
                hud.theme === 'lego'
                  ? 'border-[#111827] bg-gradient-to-b from-[#ef4444] to-[#b91c1c] shadow-[inset_0_3px_0_#fca5a5,0_4px_0_#111827]'
                  : 'border-[#450a0a] bg-gradient-to-b from-[#dc2626] to-[#991b1b] shadow-[inset_0_3px_0_#fca5a5,0_4px_0_#450a0a]'
              }`}
            >
              {hud.theme === 'lego' ? 'SUPER MAND BRICKS' : 'SUPER MAND CRAFT'}
            </div>
            <div
              className={`mb-3 text-xs font-black uppercase sm:text-base ${
                hud.theme === 'lego' ? 'text-[#1d4ed8]' : 'text-[#15803d]'
              }`}
            >
              5 Werelden vol Avontuur · Minecraft, LEGO, Donkey Toren &amp; TD
            </div>

            {/* Theme Selection: Minecraft vs LEGO */}
            <div className="mb-3 text-left">
              <div className="mb-1.5 text-xs font-black uppercase tracking-wider text-[#374151]">
                Kies je bouwstijl:
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => actionsRef.current?.setTheme('minecraft')}
                  className={`cursor-pointer rounded-md border-[3px] p-2.5 text-left transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111827] ${
                    hud.theme === 'minecraft'
                      ? 'border-[#15803d] bg-[#dcfce7] shadow-[0_3px_0_#15803d]'
                      : 'border-[#6b7280] bg-[#e5e7eb] opacity-80 hover:opacity-100'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-black text-[#111827] whitespace-nowrap">
                      ⛏️ MINECRAFT
                    </span>
                    {hud.theme === 'minecraft' && (
                      <span className="text-xs font-black text-[#15803d]">
                        GEKOZEN
                      </span>
                    )}
                  </div>
                  <div className="mt-1 text-[11px] font-bold leading-snug text-[#374151]">
                    Klassieke pixel-blokken, grasland &amp; Redstone
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => actionsRef.current?.setTheme('lego')}
                  className={`cursor-pointer rounded-md border-[3px] p-2.5 text-left transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111827] ${
                    hud.theme === 'lego'
                      ? 'border-[#b91c1c] bg-[#fee2e2] shadow-[0_3px_0_#b91c1c]'
                      : 'border-[#6b7280] bg-[#e5e7eb] opacity-80 hover:opacity-100'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-black text-[#111827] whitespace-nowrap">
                      🧱 LEGO STIJL
                    </span>
                    {hud.theme === 'lego' && (
                      <span className="text-xs font-black text-[#b91c1c]">
                        GEKOZEN
                      </span>
                    )}
                  </div>
                  <div className="mt-1 text-[11px] font-bold leading-snug text-[#374151]">
                    Glanzende bouwstenen, LEGO Helden, Green Goblin, Doc Ock &amp; DOOM
                  </div>
                </button>
              </div>
            </div>

            {hud.theme === 'lego' ? (
              <div className="mb-3 text-left">
                <div className="mb-1.5 text-xs font-black uppercase tracking-wider text-[#374151]">
                  Kies je LEGO held:
                </div>
                <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                  {LEGO_HERO_OPTIONS.map((hero) => {
                    const active = hud.legoHero === hero.id;
                    return (
                      <button
                        key={hero.id}
                        type="button"
                        onClick={() => actionsRef.current?.setLegoHero(hero.id)}
                        className={`flex cursor-pointer items-center gap-2 rounded border-2 px-2 py-1.5 text-left text-xs font-black text-[#111827] whitespace-nowrap transition-all ${
                          active
                            ? `${hero.accent} shadow-[0_2px_0_#111827]`
                            : 'border-[#9ca3af] bg-white opacity-85 hover:opacity-100'
                        }`}
                      >
                        <CharacterSpritePreview
                          theme="lego"
                          playerCharacter="tom"
                          legoHero={hero.id}
                          size={34}
                          className="h-8 w-8 shrink-0 rounded-sm border border-[#111827] bg-slate-900/90"
                        />
                        <span className="truncate">{hero.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="mb-3 text-left">
                <div className="mb-1.5 text-xs font-black uppercase tracking-wider text-[#374151]">
                  Kies je karakter:
                </div>
                <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                  {CHARACTER_OPTIONS.map((ch) => {
                    const active = hud.playerCharacter === ch.id;
                    return (
                      <button
                        key={ch.id}
                        type="button"
                        onClick={() =>
                          actionsRef.current?.setPlayerCharacter(ch.id)
                        }
                        className={`flex cursor-pointer items-center gap-2 rounded border-2 px-2 py-1.5 text-left transition-all ${
                          active
                            ? `${ch.accent} shadow-[0_2px_0_#111827]`
                            : 'border-[#9ca3af] bg-white opacity-85 hover:opacity-100'
                        }`}
                      >
                        <CharacterSpritePreview
                          theme="minecraft"
                          playerCharacter={ch.id}
                          legoHero="iron_man"
                          size={38}
                          className="h-9 w-9 shrink-0 rounded-sm border border-[#111827] bg-slate-900/90"
                        />
                        <span className="min-w-0 leading-tight">
                          <span className="block truncate text-xs font-black text-[#111827]">
                            {ch.name}
                          </span>
                          <span className="block truncate text-[10px] font-bold text-[#4b5563]">
                            {ch.role}
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* World Selector: Wereld 1 t/m 5 (vrij te spelen) */}
            <div className="mb-3 text-left">
              <div className="mb-1.5 flex items-center justify-between gap-2 text-xs font-black uppercase tracking-wider text-[#374151]">
                <span>Kies startwereld:</span>
                {unlockedWorld > 1 && (
                  <span className="text-[11px] font-bold normal-case text-[#15803d]">
                    Code Wereld {unlockedWorld}:{' '}
                    <strong className="font-mono">
                      {WORLD_CODES[unlockedWorld as 2 | 3 | 4 | 5]}
                    </strong>
                  </span>
                )}
              </div>
              <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-5">
                {[
                  { id: 1 as const, label: 'Wereld 1', sub: 'Grasland' },
                  { id: 2 as const, label: 'Wereld 2', sub: 'Nether & Heftruck' },
                  { id: 3 as const, label: 'Wereld 3', sub: 'Mistbergen · Ork' },
                  { id: 4 as const, label: 'Wereld 4', sub: 'Donkey Toren' },
                  { id: 5 as const, label: 'Wereld 5', sub: 'Blokkenburcht TD' },
                ].map((w) => {
                  const unlocked = w.id <= unlockedWorld;
                  const active = startWorld === w.id && unlocked;
                  return (
                    <button
                      key={w.id}
                      type="button"
                      onClick={() => {
                        if (!unlocked) {
                          setWorldCodeFeedback({
                            ok: false,
                            text: `Wereld ${w.id} is nog op slot! Haal eerst Wereld ${w.id - 1} of vul een wereld-code in.`,
                          });
                          return;
                        }
                        setStartWorld(w.id);
                        setWorldCodeFeedback(null);
                      }}
                      aria-disabled={!unlocked}
                      className={`rounded border-2 px-2 py-1.5 text-left transition-all ${
                        !unlocked
                          ? 'cursor-not-allowed border-[#9ca3af] bg-[#e5e7eb] opacity-60'
                          : active
                            ? 'cursor-pointer border-[#0284c7] bg-[#e0f2fe] shadow-[0_2px_0_#0369a1]'
                            : 'cursor-pointer border-[#9ca3af] bg-white opacity-90 hover:opacity-100'
                      }`}
                    >
                      <span className="flex items-center justify-between gap-1 text-xs font-black text-[#111827]">
                        <span>{w.label}</span>
                        {!unlocked && <span aria-label="Op slot">🔒</span>}
                      </span>
                      <span className="block truncate text-[10px] font-bold text-[#4b5563]">
                        {unlocked ? w.sub : `Haal eerst Wereld ${w.id - 1}`}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Wereld-code invoer om eerder gehaalde werelden te hervatten */}
              <form
                onSubmit={handleRedeemWorldCode}
                className="mt-2 flex flex-wrap items-center gap-1.5 rounded border-2 border-[#9ca3af] bg-white/85 px-2.5 py-1.5"
              >
                <span className="text-[11px] font-black text-[#374151] whitespace-nowrap">
                  🔑 Wereld-code:
                </span>
                <input
                  type="text"
                  maxLength={14}
                  value={worldCodeInput}
                  onChange={(e) => {
                    setWorldCodeInput(e.target.value);
                    if (worldCodeFeedback) setWorldCodeFeedback(null);
                  }}
                  placeholder="Bijv. GHAST-21"
                  className="min-w-[110px] flex-1 rounded border border-[#9ca3af] bg-white px-2 py-1 text-xs font-black uppercase tracking-wider text-[#111827] focus:outline-none focus:ring-2 focus:ring-[#0284c7]"
                />
                <button
                  type="submit"
                  className="cursor-pointer rounded border-2 border-b-[3px] border-[#0c4a6e] bg-[#0284c7] px-3 py-1 text-[11px] font-black text-white whitespace-nowrap shrink-0 hover:bg-[#0369a1]"
                >
                  VRIJSPELEN
                </button>
              </form>
              {worldCodeFeedback && (
                <div
                  className={`mt-1 text-[11px] font-black ${
                    worldCodeFeedback.ok ? 'text-[#15803d]' : 'text-[#b91c1c]'
                  }`}
                >
                  {worldCodeFeedback.ok ? '✅ ' : '🔒 '}
                  {worldCodeFeedback.text}
                </div>
              )}
            </div>

            <div
              className={`mb-3 flex flex-col items-center gap-3 rounded-md border-[3px] p-2.5 text-left sm:flex-row ${
                hud.theme === 'lego'
                  ? 'border-[#ca8a04] bg-white'
                  : 'border-[#6b7280] bg-[#e5e7eb]'
              }`}
            >
              <CharacterSpritePreview
                theme={hud.theme}
                playerCharacter={hud.playerCharacter}
                legoHero={hud.legoHero}
                size={88}
                className="h-24 w-24 shrink-0 rounded border-[3px] border-[#1f2937] bg-slate-900 shadow-inner"
              />
              <p className="text-xs leading-relaxed text-[#111827] sm:text-sm">
                {hud.theme === 'lego' ? (
                  <>
                    Vind de 4 verstopte letters <strong>B - E - J - O</strong>,
                    verzamel gloeiend goudgeel <strong>Mysterium ✦</strong>, sla
                    monsters, rotsblokken en champignons stuk met{' '}
                    {hud.legoHero === 'tom' ? (
                      <strong className="text-[#15803d]">
                        Tom&apos;s Magische Schoffel met groene gloed ✨
                      </strong>
                    ) : (
                      <strong>de Hamer van Thor (Mjölnir) 🔨</strong>
                    )}
                    , versla <strong>Doctor DOOM</strong>, beklim de{' '}
                    <strong>Witte Ork 🐺</strong>, trotseer de{' '}
                    <strong>Donkey Toren 🦍</strong> en verdedig je baken in{' '}
                    <strong>Wereld 5: Blokkenburcht TD 🏰</strong>!
                  </>
                ) : (
                  <>
                    Vind de 4 verstopte letters <strong>B - E - J - O</strong>,
                    {hud.playerCharacter === 'sven' ? (
                      <>
                        {' '}
                        speel als <strong>Elektricien Sven</strong> en schiet{' '}
                        <strong className="text-[#0369a1]">
                          elektrische bliksemschichten ⚡
                        </strong>{' '}
                        op monsters en eindbazen
                      </>
                    ) : hud.playerCharacter === 'isa' ? (
                      <>
                        {' '}
                        speel als <strong>Prinses Isa</strong> met je{' '}
                        <strong className="text-[#be185d]">
                          Bloemen-Toverstaf 🌸
                        </strong>
                        , sla monsters en blokken stuk
                      </>
                    ) : hud.playerCharacter === 'jet' ? (
                      <>
                        {' '}
                        speel als <strong>Advocaat Jet</strong> in zwart pak met
                        het <strong>Wetboek 📖</strong>, sla monsters en blokken
                        stuk
                      </>
                    ) : hud.playerCharacter === 'sylvia' ? (
                      <>
                        {' '}
                        speel als <strong>Sylvia</strong> met haar{' '}
                        <strong className="text-[#0f766e]">Ster-Staf ⭐</strong>
                        , sla monsters en blokken stuk
                      </>
                    ) : hud.playerCharacter === 'jil' ? (
                      <>
                        {' '}
                        speel als <strong>Verpleegster Jil</strong> 🩺, sla
                        monsters en blokken stuk
                      </>
                    ) : (
                      <>
                        {' '}
                        sla monsters, rotsblokken en champignons stuk met je{' '}
                        <strong className="text-[#15803d]">
                          Magische Groene Schoffel ✨
                        </strong>
                      </>
                    )}
                    , versla de <strong>Ghast Koning</strong>, klim naar de{' '}
                    <strong>Witte Ork 🐺</strong>, bereik de top van{' '}
                    <strong>Donkey Toren 🦍</strong> en bouw je fort in{' '}
                    <strong>Wereld 5: Blokkenburcht TD 🏰</strong>!
                  </>
                )}
              </p>
            </div>

            {/* Top 3 High Scores */}
            <div
              className={`mb-3 rounded-md border-[3px] p-2.5 text-left ${
                hud.theme === 'lego'
                  ? 'border-[#1d4ed8] bg-[#eff6ff]'
                  : 'border-[#4b5563] bg-[#d1d5db]'
              }`}
            >
              <div className="mb-1.5 flex items-center justify-between text-xs font-black uppercase tracking-wider text-[#111827]">
                <span>🏆 TOP 3 HIGH SCORES</span>
                <span className="text-[11px] text-[#4b5563]">Lokaal</span>
              </div>
              {highScores.length === 0 ? (
                <div className="text-xs font-bold text-[#4b5563]">
                  Nog geen scores opgeslagen. Speel en zet de eerste topscore!
                </div>
              ) : (
                <div className="space-y-1">
                  {highScores.map((entry, idx) => (
                    <div
                      key={entry.id}
                      className="flex items-center justify-between gap-2 rounded border-2 border-[#9ca3af] bg-white px-2.5 py-1 text-xs font-bold text-[#111827]"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="w-5 shrink-0 font-black text-[#b45309] tabular-nums">
                          #{idx + 1}
                        </span>
                        <span className="truncate font-black">
                          {entry.name}
                        </span>
                        <span className="shrink-0 text-[11px] text-[#4b5563]">
                          {entry.theme === 'lego' ? 'LEGO' : 'Minecraft'} · Lvl{' '}
                          {entry.level}
                        </span>
                      </div>
                      <span className="shrink-0 font-black text-[#15803d] tabular-nums">
                        {String(entry.score).padStart(4, '0')}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="mb-3 text-xs font-bold leading-relaxed text-[#374151]">
              💻 Toetsenbord: Pijltjes / WASD lopen · Spatie springen ·{' '}
              <strong>E / X / Enter / Klik</strong>{' '}
              {hud.theme === 'minecraft'
                ? hud.playerCharacter === 'sven'
                  ? 'elektriciteit schieten'
                  : hud.playerCharacter === 'isa'
                    ? 'zwaaien met Bloemenstaf'
                    : hud.playerCharacter === 'jet'
                      ? 'slaan met Wetboek'
                      : hud.playerCharacter === 'sylvia'
                        ? 'zwaaien met Sterstaf'
                        : hud.playerCharacter === 'jil'
                          ? 'zwaaien met Zorgstaf'
                          : 'slaan met Magische Schoffel'
                : hud.legoHero === 'tom'
                  ? 'slaan met Magische Schoffel'
                  : 'slaan met Mjölnir'}
              <br />
              📱 Telefoon/Tablet: Gebruik de knoppen onderin het scherm
            </div>
            <button
              onClick={() => actionsRef.current?.startNewGame(startWorld)}
              className="cursor-pointer rounded-lg border-4 border-b-[7px] border-[#14532d] bg-gradient-to-b from-[#4ade80] to-[#16a34a] px-8 py-3 text-xl font-black tracking-wide text-white whitespace-nowrap shrink-0 shadow-[inset_0_3px_0_#bbf7d0] hover:brightness-105 active:translate-y-0.5 sm:text-2xl"
            >
              START WERELD {startWorld}
            </button>
          </div>
        </div>
      )}

      {/* Game Over Overlay */}
      {hud.state === GAME_STATE.GAMEOVER && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-slate-900/85 p-4">
          <div
            className={`max-h-[94vh] w-full max-w-[560px] overflow-y-auto rounded-lg border-4 p-5 text-center ${
              hud.theme === 'lego'
                ? 'border-[#111827] bg-[#fef9c3] text-[#111827] shadow-[inset_0_4px_0_#ffffff,0_14px_35px_rgba(0,0,0,0.75)]'
                : 'border-[#1f2937] bg-[#c6c6c6] text-[#1f2937] shadow-[inset_4px_4px_0_#fff,inset_-4px_-4px_0_#555,0_14px_35px_rgba(0,0,0,0.75)]'
            }`}
          >
            <div className="mb-3 rounded-md border-4 border-[#111827] bg-gradient-to-b from-[#374151] to-[#111827] px-4 py-3 text-3xl font-black text-[#f87171]">
              OEPS, AF!
            </div>
            <p className="mb-3 rounded-md border-[3px] border-[#6b7280] bg-white p-3 text-sm font-bold text-[#111827]">
              {hud.gameoverReason}
            </p>
            <div className="mb-3 text-sm font-black text-[#111827] tabular-nums">
              Behaalde score: {String(hud.score).padStart(4, '0')}
            </div>

            {!scoreSaved && qualifiesForTop3(hud.score, highScores) && (
              <form
                onSubmit={handleSaveHighScore}
                className="mb-3 rounded-md border-[3px] border-[#b45309] bg-[#fef08a] p-3 text-left"
              >
                <div className="mb-1.5 text-xs font-black uppercase text-[#92400e]">
                  🏆 Nieuwe Top 3 Score! Vul je naam in:
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    maxLength={18}
                    value={playerNameInput}
                    onChange={(e) => setPlayerNameInput(e.target.value)}
                    placeholder="Jouw naam..."
                    className="min-w-0 flex-1 rounded border-2 border-[#78350f] bg-white px-2.5 py-1.5 text-sm font-bold text-[#111827] focus:outline-none focus:ring-2 focus:ring-[#15803d]"
                  />
                  <button
                    type="submit"
                    className="cursor-pointer rounded border-2 border-b-4 border-[#14532d] bg-[#16a34a] px-4 py-1.5 text-sm font-black text-white whitespace-nowrap shrink-0 hover:bg-[#15803d]"
                  >
                    OPSLAAN
                  </button>
                </div>
              </form>
            )}

            {highScores.length > 0 && (
              <div className="mb-4 rounded-md border-[3px] border-[#4b5563] bg-white/90 p-2.5 text-left">
                <div className="mb-1 text-xs font-black uppercase text-[#111827]">
                  🏆 TOP 3 HIGH SCORES
                </div>
                <div className="space-y-1">
                  {highScores.map((entry, idx) => (
                    <div
                      key={entry.id}
                      className="flex items-center justify-between gap-2 text-xs font-bold text-[#111827]"
                    >
                      <span className="truncate">
                        <span className="font-black text-[#b45309] tabular-nums">
                          #{idx + 1}
                        </span>{' '}
                        {entry.name} ·{' '}
                        <span className="text-[#4b5563]">
                          {entry.theme === 'lego' ? 'LEGO' : 'Minecraft'}
                        </span>
                      </span>
                      <span className="font-black text-[#15803d] tabular-nums">
                        {String(entry.score).padStart(4, '0')}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex flex-wrap justify-center gap-3">
              <button
                onClick={() => actionsRef.current?.retryLevel()}
                className="cursor-pointer rounded-lg border-4 border-b-[7px] border-[#14532d] bg-gradient-to-b from-[#4ade80] to-[#16a34a] px-6 py-3.5 text-lg font-black text-white whitespace-nowrap shrink-0 shadow-[inset_0_3px_0_#bbf7d0] hover:brightness-105 active:translate-y-0.5 sm:text-xl"
              >
                OPNIEUW PROBEREN
              </button>
              <button
                onClick={() => actionsRef.current?.goToMenu()}
                className="cursor-pointer rounded-lg border-4 border-b-[7px] border-[#1e293b] bg-gradient-to-b from-[#64748b] to-[#334155] px-6 py-3.5 text-lg font-black text-white whitespace-nowrap shrink-0 shadow-[inset_0_3px_0_#cbd5e1] hover:brightness-105 active:translate-y-0.5 sm:text-xl"
              >
                🏠 KEUZEMENU
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Victory Overlay */}
      {hud.state === GAME_STATE.VICTORY && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-slate-900/85 p-4">
          <div
            className={`max-h-[94vh] w-full max-w-[580px] overflow-y-auto rounded-lg border-4 p-5 text-center sm:p-6 ${
              hud.theme === 'lego'
                ? 'border-[#111827] bg-[#fef9c3] text-[#111827] shadow-[inset_0_4px_0_#ffffff,0_14px_35px_rgba(0,0,0,0.75)]'
                : 'border-[#1f2937] bg-[#c6c6c6] text-[#1f2937] shadow-[inset_4px_4px_0_#fff,inset_-4px_-4px_0_#555,0_14px_35px_rgba(0,0,0,0.75)]'
            }`}
          >
            <div className="mb-2.5 rounded-md border-4 border-[#450a0a] bg-gradient-to-b from-[#dc2626] to-[#991b1b] px-4 py-3 text-2xl font-black text-[#fde047] sm:text-4xl">
              {hud.level === 1
                ? 'WERELD 1 GEHAALD!'
                : hud.level === 2
                  ? 'WERELD 2 GEHAALD!'
                  : hud.level === 3
                    ? 'WERELD 3 GEHAALD!'
                    : 'WERELD 4 GEHAALD!'}
            </div>
            <div className="mb-3 text-sm font-black uppercase text-[#15803d] sm:text-lg">
              {(() => {
                const mcHeroName =
                  CHARACTER_OPTIONS.find((c) => c.id === hud.playerCharacter)
                    ?.name ?? 'Tom';
                const rescued =
                  hud.theme === 'minecraft' && hud.playerCharacter !== 'tom'
                    ? 'Luigi'
                    : 'Isa';
                if (hud.level === 1) {
                  return hud.theme === 'lego'
                    ? 'Oh nee! Doctor DOOM heeft Isa meegenomen naar Wereld 2!'
                    : `Oh nee! Een Ghast heeft ${rescued} meegenomen naar Wereld 2!`;
                }
                if (hud.level === 4) {
                  return hud.theme === 'lego'
                    ? '🦍 De LEGO Helden hebben Mega Kong-Bot in de Donkey Toren verslagen!'
                    : `🦍 ${mcHeroName} heeft Koning Kong in de Donkey Toren verslagen en ${rescued} gered!`;
                }
                if (hud.level === 3) {
                  return hud.theme === 'lego'
                    ? '🐺 De LEGO Helden hebben de Witte Ork op de Mistbergen verslagen!'
                    : `🐺 ${mcHeroName} heeft de Witte Ork op de top van de Mistbergen verslagen!`;
                }
                if (hud.theme === 'lego') {
                  return hud.legoHero === 'tom'
                    ? '💖 LEGO Tom heeft Doctor DOOM verslagen en Isa bevrijd!'
                    : '💖 De LEGO Helden hebben Doctor DOOM verslagen en Isa bevrijd!';
                }
                return hud.playerCharacter === 'tom'
                  ? '💖 Tom heeft de Ghast Koning verslagen en Isa bevrijd!'
                  : `★ ${mcHeroName} heeft de Ghast Koning verslagen en Luigi bevrijd!`;
              })()}
            </div>
            <div className="my-3 rounded-lg border-4 border-[#b45309] bg-gradient-to-b from-[#fef08a] to-[#facc15] p-3.5 shadow-[inset_0_3px_0_#fef9c3,0_6px_0_#78350f]">
              <div className="mb-1 text-xs font-black uppercase tracking-wider text-[#92400e] sm:text-sm">
                {hud.level === 1
                  ? '🏆 WERELD 1 VOLTOOID!'
                  : hud.level === 2
                    ? '🏆 WERELD 2 VOLTOOID!'
                    : hud.level === 3
                    ? '🏆 WERELD 3 VOLTOOID!'
                    : hud.level === 4
                      ? '🏆 WERELD 4 VOLTOOID!'
                      : '🏆 ALLE 5 WERELDEN VOLTOOID!'}
              </div>
              <div className="text-base font-black leading-snug text-[#991b1b] sm:text-xl">
                {hud.level === 1
                  ? `Geweldig gespeeld! Op naar Wereld 2 om ${
                      hud.theme === 'minecraft' && hud.playerCharacter !== 'tom'
                        ? 'Luigi'
                        : 'Isa'
                    } te redden!`
                  : hud.level === 2
                    ? 'Super! Durf jij nu Wereld 3 aan tegen de Witte Ork?'
                    : hud.level === 3
                      ? 'Fantastisch! Beklim nu de 3-schermen hoge Donkey Toren in Wereld 4!'
                      : hud.level === 4
                        ? 'Geweldig! Speel nu Wereld 5: Blokkenburcht Tower Defense & Survival!'
                        : 'Meesterlijk! Alle 5 werelden zijn voltooid!'}
              </div>
            </div>

            {(() => {
              const reward = getRewardCodeForClearedLevel(hud.level);
              return (
                <div className="mb-3 rounded-lg border-[3px] border-[#0284c7] bg-[#e0f2fe] p-3 text-left shadow-sm">
                  <div className="text-[11px] font-black uppercase tracking-wider text-[#0369a1]">
                    🔑 JOUW CODE VOOR {reward.targetLabel.toUpperCase()}:
                  </div>
                  <div className="mt-1 flex items-center justify-between gap-2">
                    <span className="rounded border-2 border-[#0c4a6e] bg-white px-3 py-1 font-mono text-lg font-black tracking-widest text-[#111827] select-all sm:text-xl">
                      {reward.code}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopyRewardCode(reward.code)}
                      className="cursor-pointer rounded border-2 border-b-4 border-[#0c4a6e] bg-[#0284c7] px-3 py-1.5 text-xs font-black text-white whitespace-nowrap shrink-0 hover:bg-[#0369a1]"
                    >
                      {codeCopied ? '✓ GEKOPIEERD!' : '📋 KOPIEER CODE'}
                    </button>
                  </div>
                  <div className="mt-1 text-[11px] font-bold text-[#1e3a8a]">
                    {hud.level < 5
                      ? `Wereld ${hud.level + 1} is nu vrijgespeeld! Bewaar deze code om later direct bij ${reward.targetLabel} verder te gaan.`
                      : 'Bewaar deze meester-code om later altijd alle 5 werelden vrij te spelen!'}
                  </div>
                </div>
              );
            })()}
            <p className="mb-3 text-sm font-bold text-[#374151] tabular-nums">
              Eindscore: {String(hud.score).padStart(4, '0')} ·{' '}
              {hud.theme === 'lego' ? 'Mysterium' : 'Diamanten'}:{' '}
              {hud.diamonds} ·{' '}
              {hud.theme === 'lego' ? 'Octo-Cellen' : 'Slimeballs'}:{' '}
              {hud.slimeballs}
            </p>

            {!scoreSaved && qualifiesForTop3(hud.score, highScores) && (
              <form
                onSubmit={handleSaveHighScore}
                className="mb-3 rounded-md border-[3px] border-[#b45309] bg-[#fef08a] p-3 text-left"
              >
                <div className="mb-1.5 text-xs font-black uppercase text-[#92400e]">
                  🏆 Nieuwe Top 3 Score! Vul je naam in:
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    maxLength={18}
                    value={playerNameInput}
                    onChange={(e) => setPlayerNameInput(e.target.value)}
                    placeholder="Jouw naam..."
                    className="min-w-0 flex-1 rounded border-2 border-[#78350f] bg-white px-2.5 py-1.5 text-sm font-bold text-[#111827] focus:outline-none focus:ring-2 focus:ring-[#15803d]"
                  />
                  <button
                    type="submit"
                    className="cursor-pointer rounded border-2 border-b-4 border-[#14532d] bg-[#16a34a] px-4 py-1.5 text-sm font-black text-white whitespace-nowrap shrink-0 hover:bg-[#15803d]"
                  >
                    OPSLAAN
                  </button>
                </div>
              </form>
            )}

            {highScores.length > 0 && (
              <div className="mb-4 rounded-md border-[3px] border-[#4b5563] bg-white/90 p-2.5 text-left">
                <div className="mb-1 text-xs font-black uppercase text-[#111827]">
                  🏆 TOP 3 HIGH SCORES
                </div>
                <div className="space-y-1">
                  {highScores.map((entry, idx) => (
                    <div
                      key={entry.id}
                      className="flex items-center justify-between gap-2 text-xs font-bold text-[#111827]"
                    >
                      <span className="truncate">
                        <span className="font-black text-[#b45309] tabular-nums">
                          #{idx + 1}
                        </span>{' '}
                        {entry.name} ·{' '}
                        <span className="text-[#4b5563]">
                          {entry.theme === 'lego' ? 'LEGO' : 'Minecraft'} · Lvl{' '}
                          {entry.level}
                        </span>
                      </span>
                      <span className="font-black text-[#15803d] tabular-nums">
                        {String(entry.score).padStart(4, '0')}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex flex-wrap justify-center gap-3">
              {(hud.level === 1 || hud.level === 2 || hud.level === 3 || hud.level === 4) && (
                <button
                  onClick={() => actionsRef.current?.nextLevel()}
                  className="cursor-pointer rounded-lg border-4 border-b-[7px] border-[#0c4a6e] bg-gradient-to-b from-[#38bdf8] to-[#0284c7] px-6 py-3.5 text-lg font-black text-white whitespace-nowrap shrink-0 hover:brightness-105 active:translate-y-0.5 sm:text-xl"
                >
                  {hud.level === 1
                    ? hud.theme === 'minecraft' && hud.playerCharacter !== 'tom'
                      ? 'RED LUIGI IN WERELD 2 ➔'
                      : 'RED ISA IN WERELD 2 ➔'
                    : hud.level === 2
                      ? 'WERELD 3: DE WITTE ORK ➔'
                      : hud.level === 3
                        ? 'WERELD 4: DONKEY TOREN ➔'
                        : 'WERELD 5: BLOKKENBURCHT TD ➔'}
                </button>
              )}
              <button
                onClick={() => actionsRef.current?.startNewGame(1)}
                className="cursor-pointer rounded-lg border-4 border-b-[7px] border-[#14532d] bg-gradient-to-b from-[#4ade80] to-[#16a34a] px-6 py-3.5 text-lg font-black text-white whitespace-nowrap shrink-0 hover:brightness-105 active:translate-y-0.5 sm:text-xl"
              >
                SPEEL OPNIEUW
              </button>
              <button
                onClick={() => actionsRef.current?.goToMenu()}
                className="cursor-pointer rounded-lg border-4 border-b-[7px] border-[#1e293b] bg-gradient-to-b from-[#64748b] to-[#334155] px-6 py-3.5 text-lg font-black text-white whitespace-nowrap shrink-0 hover:brightness-105 active:translate-y-0.5 sm:text-xl"
              >
                🏠 KEUZEMENU
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Touch Controls for Mobile / Tablet */}
      {hud.state === GAME_STATE.PLAYING && !hud.cinemaMode && (
        <div
          className={`pointer-events-none absolute left-4 right-4 z-20 flex items-end justify-between opacity-50 transition-opacity hover:opacity-95 ${
            hud.is3DMode ? 'bottom-14' : 'bottom-4'
          }`}
        >
          <div className="pointer-events-auto flex items-end gap-2.5">
            <button
              onPointerDown={(e) => {
                e.preventDefault();
                actionsRef.current?.setKey('left', true);
              }}
              onPointerUp={() => actionsRef.current?.setKey('left', false)}
              onPointerLeave={() => actionsRef.current?.setKey('left', false)}
              onPointerCancel={() => actionsRef.current?.setKey('left', false)}
              className="flex h-14 w-14 items-center justify-center rounded-xl border-4 border-b-[6px] border-white/65 bg-gray-800/75 text-2xl font-black text-white active:bg-yellow-400 active:text-gray-900 sm:h-16 sm:w-16"
              aria-label="Links"
            >
              ◀
            </button>
            {hud.is3DMode && (
              <div className="flex flex-col gap-2">
                <button
                  onPointerDown={(e) => {
                    e.preventDefault();
                    actionsRef.current?.setKey('up', true);
                  }}
                  onPointerUp={() => actionsRef.current?.setKey('up', false)}
                  onPointerLeave={() => actionsRef.current?.setKey('up', false)}
                  onPointerCancel={() =>
                    actionsRef.current?.setKey('up', false)
                  }
                  className="flex h-12 w-14 items-center justify-center rounded-xl border-4 border-b-[6px] border-sky-300 bg-sky-800/80 text-xl font-black text-white active:bg-yellow-400 active:text-gray-900"
                  aria-label="Vooruit"
                >
                  ▲
                </button>
                <button
                  onPointerDown={(e) => {
                    e.preventDefault();
                    actionsRef.current?.setKey('down', true);
                  }}
                  onPointerUp={() => actionsRef.current?.setKey('down', false)}
                  onPointerLeave={() =>
                    actionsRef.current?.setKey('down', false)
                  }
                  onPointerCancel={() =>
                    actionsRef.current?.setKey('down', false)
                  }
                  className="flex h-12 w-14 items-center justify-center rounded-xl border-4 border-b-[6px] border-sky-300 bg-sky-800/80 text-xl font-black text-white active:bg-yellow-400 active:text-gray-900"
                  aria-label="Achteruit"
                >
                  ▼
                </button>
              </div>
            )}
            {!hud.is3DMode && hud.level === 4 && (
              <div className="flex flex-col gap-2">
                <button
                  onPointerDown={(e) => {
                    e.preventDefault();
                    actionsRef.current?.setKey('up', true);
                  }}
                  onPointerUp={() => actionsRef.current?.setKey('up', false)}
                  onPointerLeave={() => actionsRef.current?.setKey('up', false)}
                  onPointerCancel={() => actionsRef.current?.setKey('up', false)}
                  className="flex h-12 w-14 items-center justify-center rounded-xl border-4 border-b-[6px] border-[#fde047] bg-[#0284c7]/85 text-xl font-black text-white active:bg-yellow-400 active:text-gray-900"
                  aria-label="Ladder Omhoog"
                >
                  ▲
                </button>
                <button
                  onPointerDown={(e) => {
                    e.preventDefault();
                    actionsRef.current?.setKey('down', true);
                  }}
                  onPointerUp={() => actionsRef.current?.setKey('down', false)}
                  onPointerLeave={() => actionsRef.current?.setKey('down', false)}
                  onPointerCancel={() =>
                    actionsRef.current?.setKey('down', false)
                  }
                  className="flex h-12 w-14 items-center justify-center rounded-xl border-4 border-b-[6px] border-[#fde047] bg-[#0284c7]/85 text-xl font-black text-white active:bg-yellow-400 active:text-gray-900"
                  aria-label="Ladder Omlaag"
                >
                  ▼
                </button>
              </div>
            )}
            {!hud.is3DMode && hud.level === 2 && !hud.inForklift && (
              <button
                onPointerDown={(e) => {
                  e.preventDefault();
                  actionsRef.current?.setKey('down', true);
                }}
                onPointerUp={() => actionsRef.current?.setKey('down', false)}
                onPointerLeave={() => actionsRef.current?.setKey('down', false)}
                onPointerCancel={() =>
                  actionsRef.current?.setKey('down', false)
                }
                className="flex h-14 w-14 items-center justify-center rounded-xl border-4 border-b-[6px] border-[#86efac] bg-[#15803d]/85 text-xl font-black text-white active:bg-yellow-400 active:text-gray-900 sm:h-16 sm:w-16"
                aria-label="Omlaag / Geheime Buis"
              >
                ▼
              </button>
            )}
            <button
              onPointerDown={(e) => {
                e.preventDefault();
                actionsRef.current?.setKey('right', true);
              }}
              onPointerUp={() => actionsRef.current?.setKey('right', false)}
              onPointerLeave={() => actionsRef.current?.setKey('right', false)}
              onPointerCancel={() => actionsRef.current?.setKey('right', false)}
              className="flex h-14 w-14 items-center justify-center rounded-xl border-4 border-b-[6px] border-white/65 bg-gray-800/75 text-2xl font-black text-white active:bg-yellow-400 active:text-gray-900 sm:h-16 sm:w-16"
              aria-label="Rechts"
            >
              ▶
            </button>
          </div>

          <div className="pointer-events-auto flex items-end gap-2.5">
            {hud.inForklift ? (
              <>
                <button
                  onPointerDown={(e) => {
                    e.preventDefault();
                    actionsRef.current?.setKey('down', true);
                  }}
                  onPointerUp={() => actionsRef.current?.setKey('down', false)}
                  onPointerLeave={() =>
                    actionsRef.current?.setKey('down', false)
                  }
                  onPointerCancel={() =>
                    actionsRef.current?.setKey('down', false)
                  }
                  className="flex h-14 px-4 items-center justify-center rounded-xl border-4 border-b-[6px] border-[#fde047] bg-[#475569]/90 text-sm font-black text-white active:bg-yellow-400 active:text-gray-900 sm:h-16 sm:text-base"
                  aria-label="Vork Omlaag"
                >
                  ▼ VORK
                </button>
                <button
                  onPointerDown={(e) => {
                    e.preventDefault();
                    actionsRef.current?.setKey('up', true);
                  }}
                  onPointerUp={() => actionsRef.current?.setKey('up', false)}
                  onPointerLeave={() => actionsRef.current?.setKey('up', false)}
                  onPointerCancel={() =>
                    actionsRef.current?.setKey('up', false)
                  }
                  className="flex h-14 px-4 items-center justify-center rounded-xl border-4 border-b-[6px] border-[#fde047] bg-[#ca8a04]/90 text-sm font-black text-white active:bg-yellow-400 active:text-gray-900 sm:h-16 sm:text-base"
                  aria-label="Vork Omhoog"
                >
                  ▲ VORK
                </button>
              </>
            ) : (
              <>
                {hud.fireballUnlocked && !hud.is3DMode && (
                  <button
                    onPointerDown={(e) => {
                      e.preventDefault();
                      actionsRef.current?.shootFireball();
                    }}
                    className={`flex h-14 px-4 items-center justify-center rounded-xl border-4 border-b-[6px] text-sm font-black text-white active:scale-95 sm:h-16 sm:text-base ${
                      hud.theme === 'lego'
                        ? 'border-[#bae6fd] bg-gradient-to-b from-[#38bdf8] to-[#0284c7]'
                        : 'border-[#fde047] bg-gradient-to-b from-[#f97316] to-[#dc2626]'
                    }`}
                    aria-label="Schiet Vuurbal"
                  >
                    {hud.theme === 'lego' ? '⚡ STRAAL' : '🔥 VUUR'}
                  </button>
                )}
                {(hud.pickaxeUses > 0 ||
                  hud.is3DMode ||
                  hud.theme === 'minecraft' ||
                  hud.legoHero === 'tom') && (() => {
                    const mcChar = CHARACTER_OPTIONS.find(
                      (c) => c.id === hud.playerCharacter,
                    );
                    const isSvenBtn =
                      hud.theme === 'minecraft' && hud.playerCharacter === 'sven';
                    const btnEmoji =
                      hud.theme === 'minecraft'
                        ? (mcChar?.weaponEmoji ?? '✨')
                        : hud.legoHero === 'tom'
                          ? '✨'
                          : '🔨';
                    return (
                      <button
                        onPointerDown={(e) => {
                          e.preventDefault();
                          actionsRef.current?.usePickaxeOrInteract();
                        }}
                        className={`flex h-14 px-4 items-center justify-center rounded-xl border-4 border-b-[6px] text-sm font-black text-white active:bg-yellow-400 active:text-gray-900 sm:h-16 ${
                          isSvenBtn
                            ? 'border-[#7dd3fc] bg-[#0369a1]/90 shadow-[0_0_10px_rgba(56,189,248,0.75)]'
                            : hud.theme === 'minecraft' || hud.legoHero === 'tom'
                              ? 'border-[#86efac] bg-[#15803d]/90 shadow-[0_0_10px_rgba(74,222,128,0.6)]'
                              : 'border-[#bae6fd] bg-[#0284c7]/85'
                        }`}
                        aria-label={
                          isSvenBtn
                            ? 'Schiet Elektriciteit'
                            : hud.theme === 'minecraft' || hud.legoHero === 'tom'
                              ? 'Sla met wapen'
                              : 'Sla met Hamer van Thor'
                        }
                      >
                        {btnEmoji} {isSvenBtn ? 'ZAP' : 'SLA'}
                      </button>
                    );
                  })()}
                <button
                  onPointerDown={(e) => {
                    e.preventDefault();
                    actionsRef.current?.setKey('jump', true);
                  }}
                  onPointerUp={() => actionsRef.current?.setKey('jump', false)}
                  onPointerLeave={() =>
                    actionsRef.current?.setKey('jump', false)
                  }
                  onPointerCancel={() =>
                    actionsRef.current?.setKey('jump', false)
                  }
                  className="flex h-14 px-5 items-center justify-center rounded-xl border-4 border-b-[6px] border-[#fde047] bg-[#dc2626]/85 text-sm font-black text-white active:bg-yellow-400 active:text-gray-900 sm:h-16 sm:text-base"
                  aria-label="Spring"
                >
                  SPRING
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
