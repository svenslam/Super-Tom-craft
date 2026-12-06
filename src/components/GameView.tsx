import React, { useEffect, useRef, useState } from 'react';
import { buildLevelData } from '../game/levels';
import { get3DButtonScreenRect, render2DScene } from '../game/renderer2d';
import { SoundFX } from '../game/sound';
import { ThreeWorldRenderer } from '../game/threeWorld';
import {
  BASE_HEIGHT,
  BLOCKADE_COL,
  BabyChick,
  BlockBounce,
  CASTLE_DOOR_COL,
  ChickenEgg,
  DiamondItem,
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
  LEVEL_WIDTH,
  LegoHeroId,
  LetterItem,
  LetterKey,
  MinecraftChicken,
  ParticleEntity,
  PickaxeItem,
  PlayerState,
  PoisonMushroom,
  PowerupItem,
  RedstoneSystem,
  Return2DPortal,
  SLIME_BOOST_MAX,
  SecretPipeSystem,
  SlimeballItem,
  TILE,
  ThreeDButton,
} from '../game/types';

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

const HIGHSCORE_STORAGE_KEY = 'super_tom_craft_highscores_v1';

function loadHighScores(): HighScoreEntry[] {
  try {
    const raw = window.localStorage.getItem(HIGHSCORE_STORAGE_KEY);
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
          level: item.level === 2 ? 2 : 1,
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

export const GameView: React.FC = () => {
  const canvas2DRef = useRef<HTMLCanvasElement | null>(null);
  const threeMountRef = useRef<HTMLDivElement | null>(null);
  const threeRendererRef = useRef<ThreeWorldRenderer | null>(null);

  const [hud, setHud] = useState<HudSnapshot>({
    state: GAME_STATE.START,
    theme: 'minecraft',
    legoHero: 'iron_man',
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
  const [highScores, setHighScores] = useState<HighScoreEntry[]>(() =>
    loadHighScores(),
  );
  const [playerNameInput, setPlayerNameInput] = useState('Tom');
  const [scoreSaved, setScoreSaved] = useState(false);

  useEffect(() => {
    if (
      hud.state === GAME_STATE.PLAYING ||
      hud.state === GAME_STATE.START
    ) {
      setScoreSaved(false);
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
    startNewGame: () => void;
    goToMenu: () => void;
    setTheme: (theme: GameTheme) => void;
    setLegoHero: (hero: LegoHeroId) => void;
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
    sfx.setGameStateGetter(() => state);

    let currentLevel = 1;
    let buildId = 1;
    let score = 0;
    let diamondCount = 0;
    let slimeballCount = 0;
    let lives = 3;
    let cameraX = 0;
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

    const syncHud = () => {
      const btnNearby = Boolean(
        threeDButton &&
          Math.abs(player.x / TILE - threeDButton.col) <= 14,
      );
      setHud({
        state,
        theme,
        legoHero,
        level: currentLevel,
        score,
        diamonds: diamondCount,
        slimeballs: slimeballCount,
        lives,
        poweredUp: player.poweredUp,
        pickaxeUses: player.pickaxeUses,
        slimeBoostTimer: player.slimeBoostTimer,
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
            }
          : null,
        cinemaMode: Boolean(
          state === GAME_STATE.VICTORY_SLIDE &&
            currentLevel === 2 &&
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

      checkpoint.x = 78 * TILE;
      checkpoint.y = 11 * TILE;
      checkpoint.activated = false;
      flagGoal.reached = false;
      flagGoal.warningTimer = 0;
      flagGoal.flagY = flagGoal.topY + 8;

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
      } else {
        isaCutscene = null;
        finalBattle = {
          active: true,
          started: false,
          defeated: false,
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
          speechText: 'TOM! HELP ME!!',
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
      } else {
        forklift = null;
        healPoint = null;
      }
      bossCheckpointReached = false;
    };

    const resetPlayerToSpawn = () => {
      if (checkpoint.activated) {
        player.x = checkpoint.x;
        player.y = checkpoint.y - 16;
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
      cameraX = Math.max(0, player.x - logicalWidth * 0.35);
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
      player.h = 30;
      buildLevel(levelNum);
      resetPlayerToSpawn();
      player.invulnTimer = 0;
      confetti = [];
      state = GAME_STATE.PLAYING;
      syncHud();
    };

    const startNewGame = () => {
      startLevel(1, false);
    };

    const isSolidTile = (col: number, row: number) => {
      if (row < 0 || row >= LEVEL_ROWS) return false;
      if (col < 0 || col >= LEVEL_COLS) return true;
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
        r <= Math.min(12, centerRow + 4);
        r++
      ) {
        for (
          let c = Math.max(1, centerCol - 3);
          c <= Math.min(LEVEL_COLS - 2, centerCol + 6);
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
        currentLevel !== 2 ||
        !finalBattle?.firePowerUnlocked ||
        finalBattle.defeated ||
        finalBattle.fireCooldown > 0
      ) {
        return;
      }

      finalBattle.fireCooldown = 18;
      player.swingTimer = 10;
      sfx.playerFireball();

      const startX = player.x + player.w / 2 + player.facing * 12;
      const startY = player.y + 12;
      let vx = player.facing * 8.4;
      let vy = -2.2;

      if (finalBattle.started && !finalBattle.defeated) {
        const bossCx = finalBattle.bossX + finalBattle.bossW / 2;
        const bossCy = finalBattle.bossY + finalBattle.bossH / 2;
        const dx = bossCx - startX;
        const dy = bossCy - startY;
        const dist = Math.hypot(dx, dy);
        if (dist > 10 && Math.sign(dx) === player.facing) {
          const speed = 8.6;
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
      });

      spawnParticles(startX, startY, '#fde047', 6);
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

    const usePickaxeOrInteract = () => {
      if (state !== GAME_STATE.PLAYING) return;
      if (
        !is3DMode &&
        currentLevel === 2 &&
        finalBattle?.firePowerUnlocked &&
        !finalBattle.defeated
      ) {
        shootHeroFireball();
        return;
      }
      player.swingTimer = 14;

      if (is3DMode) {
        // Check nearby destructible poison mushrooms in front of Tom (works in both 1st & 3rd person)
        const px = (player.x + player.w / 2) / TILE;
        const pz = player.z / TILE;
        const pyFeet = (player.y + player.h) / TILE;
        const viewMode = getViewMode3D();
        const fwdX = viewMode === 'third-person' ? 1 : -Math.sin(player.yaw);
        const fwdZ = viewMode === 'third-person' ? 0 : -Math.cos(player.yaw);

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
          if (player.pickaxeUses > 0) {
            hitPoisonMushroom(targetMushroom);
            player.pickaxeUses--;
            syncHud();
          } else {
            sfx.pickaxeSwing();
            addFloatingText(
              player.x + 12,
              player.y - 12,
              theme === 'lego'
                ? 'ZOEK DE HAMER VAN THOR 🔨!'
                : 'ZOEK EEN PICKAXE ⛏️!',
              '#38bdf8',
            );
          }
          return;
        }

        // First-Person Ray Step from Eye in look direction!
        const eyeX = (player.x + player.w / 2) / TILE;
        const eyeY = LEVEL_ROWS - (player.y + player.h) / TILE + 1.38;
        const eyeZ = player.z / TILE;

        const cosPitch = Math.cos(player.pitch);
        const dirX = -Math.sin(player.yaw) * cosPitch;
        const dirY = Math.sin(player.pitch);
        const dirZ = -Math.cos(player.yaw) * cosPitch;

        let minedAny = false;
        let hitInteractive = false;

        for (let step = 0.4; step <= 2.9; step += 0.2) {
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

          if (tile === 14) {
            if (player.pickaxeUses > 0) {
              grid[row][col] = 0;
              minedAny = true;
              score += 75;
              spawnParticles(col * TILE + 16, row * TILE + 16, '#52525b', 12);
              spawnParticles(col * TILE + 16, row * TILE + 16, '#38bdf8', 8);
            } else {
              addFloatingText(
                player.x + 12,
                player.y - 12,
                theme === 'lego'
                  ? 'ZOEK DE HAMER VAN THOR 🔨!'
                  : 'ZOEK EEN PICKAXE ⛏️!',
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
          if (player.pickaxeUses > 0) player.pickaxeUses--;
          sfx.pickaxeMine();
          syncHud();
        } else if (!hitInteractive) {
          sfx.pickaxeSwing();
        }
        return;
      }

      // 2D Mode Pickaxe / Mjolnir logic
      if (player.pickaxeUses <= 0) {
        addFloatingText(
          player.x + 12,
          player.y - 12,
          theme === 'lego'
            ? 'ZOEK DE HAMER VAN THOR 🔨!'
            : 'ZOEK EEN PICKAXE ⛏️!',
          '#38bdf8',
        );
        return;
      }

      // Check champignons in 2D mode (lane === 0)
      const pCenterX = player.x + player.w / 2;
      const pFeetY = player.y + player.h;
      let hitMushroom2D: PoisonMushroom | null = null;
      let bestDist2D = Infinity;
      for (const m of poisonMushrooms) {
        if (m.destroyed || m.lane !== 0) continue;
        const dx = m.col * TILE + 16 - pCenterX;
        const inFront =
          player.facing === 1 ? dx >= -10 && dx <= 58 : dx <= 10 && dx >= -58;
        if (inFront && Math.abs(pFeetY - (m.row + 1) * TILE) <= 38) {
          if (Math.abs(dx) < bestDist2D) {
            bestDist2D = Math.abs(dx);
            hitMushroom2D = m;
          }
        }
      }
      if (hitMushroom2D) {
        hitPoisonMushroom(hitMushroom2D);
        player.pickaxeUses = Math.max(0, player.pickaxeUses - 1);
        syncHud();
        return;
      }

      const reachX =
        player.facing === 1 ? player.x + player.w + 16 : player.x - 16;
      const targetCol = Math.floor(reachX / TILE);
      const topRow = Math.floor((player.y + 2) / TILE);
      const midRow = Math.floor((player.y + player.h / 2) / TILE);
      const botRow = Math.floor((player.y + player.h - 2) / TILE);

      let minedAny = false;
      for (const r of [midRow, topRow, botRow]) {
        if (
          r >= 0 &&
          r < LEVEL_ROWS &&
          targetCol >= 0 &&
          targetCol < LEVEL_COLS
        ) {
          const tile = grid[r][targetCol];
          if (tile === 14) {
            grid[r][targetCol] = 0;
            minedAny = true;
            score += 75;
            spawnParticles(
              targetCol * TILE + 16,
              r * TILE + 16,
              '#52525b',
              12,
            );
            spawnParticles(targetCol * TILE + 16, r * TILE + 16, '#38bdf8', 8);
            addFloatingText(
              targetCol * TILE + 16,
              r * TILE - 8,
              'GEHAKT! +75',
              '#38bdf8',
            );
          } else if (tile === 16) {
            minedAny = true;
            triggerMegaSuperTnt(targetCol, r);
          }
        }
      }

      if (minedAny) {
        player.pickaxeUses = Math.max(0, player.pickaxeUses - 1);
        sfx.pickaxeMine();
        syncHud();
      } else {
        sfx.pickaxeSwing();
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
        isaCutscene.speechText = 'JAAA TOM! ♥';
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
      if (transitionAlpha < 1) {
        transitionAlpha = Math.min(1, transitionAlpha + 0.025);
      }

      if (
        state === GAME_STATE.PLAYING &&
        currentLevel === 2 &&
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
        finalBattle.hp = 0;
        finalBattle.defeated = true;
        finalBattle.cutscenePhase = 'boss_explode';
        finalBattle.cutsceneTimer = 0;
        finalBattle.speechText = 'JAAA TOM!!';
        fireballs = [];
        score += 1500;
        sfx.megaExplosion();
        screenShake = 24;
        const bx = finalBattle.bossX + finalBattle.bossW / 2;
        const by = finalBattle.bossY + finalBattle.bossH / 2;
        spawnParticles(bx, by, theme === 'lego' ? '#22c55e' : '#f97316', 36);
        spawnParticles(bx, by, '#fde047', 30);
        spawnParticles(bx, by, '#ffffff', 22);
        addFloatingText(
          bx,
          finalBattle.bossY - 16,
          theme === 'lego'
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
          currentLevel === 2 &&
          finalBattle &&
          finalBattle.cutscenePhase !== 'none'
        ) {
          finalBattle.cutsceneTimer++;
          finalBattle.cinemaBars = Math.min(1, finalBattle.cinemaBars + 0.038);
          cameraX += (Math.max(0, LEVEL_WIDTH - logicalWidth) - cameraX) * 0.06;

          confetti.forEach((c) => {
            c.x += c.vx + Math.sin(worldTime * 0.04 + c.rot) * 0.6;
            c.y += c.vy * 0.72;
            if (c.y > logicalHeight + 10) c.y = -10;
          });

          // Zorg dat Tom netjes op de arena-grond landt
          const groundY = 13 * TILE - player.h;
          if (player.y < groundY) {
            player.vy = Math.min(player.vy + 0.48, 10);
            player.y = Math.min(groundY, player.y + player.vy);
          } else {
            player.y = groundY;
            player.vy = 0;
          }

          if (finalBattle.cutscenePhase === 'boss_explode') {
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
              sfx.cageShatter();
              screenShake = 12;
              spawnParticles(
                finalBattle.isaX + 12,
                finalBattle.isaY + 15,
                '#a855f7',
                28,
              );
              spawnParticles(
                finalBattle.isaX + 12,
                finalBattle.isaY + 15,
                '#fde047',
                20,
              );
              finalBattle.speechText = 'DE KOOI IS STUK! ♥';
            }
            if (finalBattle.cutsceneTimer >= 82) {
              finalBattle.cutscenePhase = 'rescue';
              finalBattle.cutsceneTimer = 0;
              finalBattle.speechText =
                'MIJN HELD TOM! JE HEBT ME BEVRIJD! ♥';
              finalBattle.tomSpeechText = 'IK KOM ERAAN, ISA!';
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
            const stopX = finalBattle.isaX - 20;
            if (player.x < stopX) {
              player.walkFrame += 0.18;
              player.x = Math.min(stopX, player.x + 2.0);
            } else {
              player.walkFrame = 0;
            }
            if (finalBattle.cutsceneTimer % 20 === 8) {
              addFloatingText(
                finalBattle.isaX + 6,
                finalBattle.isaY - 12,
                '♥',
                '#f472b6',
              );
            }
            if (finalBattle.cutsceneTimer >= 120 && player.x >= stopX - 1) {
              finalBattle.cutscenePhase = 'embrace';
              finalBattle.cutsceneTimer = 0;
              finalBattle.speechText = 'MIJN HELD! IK HOU VAN JOU! ♥';
              finalBattle.tomSpeechText = 'VOOR JOU ALLES, ISA! ♥';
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
              state = GAME_STATE.VICTORY;
              syncHud();
            }
          }
          return;
        }
        const slideSpeed = currentLevel === 1 ? 2.2 : 3.5;
        if (flagGoal.flagY < flagGoal.bottomY - 36) {
          flagGoal.flagY += slideSpeed;
        }
        if (currentLevel === 1) {
          cameraX += (Math.max(0, LEVEL_WIDTH - logicalWidth) - cameraX) * 0.05;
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
            isaCutscene.speechText = 'Hoera Tom! Je hebt het gehaald! ♥';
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
          cameraX += (Math.max(0, LEVEL_WIDTH - logicalWidth) - cameraX) * 0.05;

          confetti.forEach((c) => {
            c.x += c.vx + Math.sin(worldTime * 0.04 + c.rot) * 0.6;
            c.y += c.vy * 0.65;
            if (c.y > logicalHeight + 10) c.y = -10;
          });

          if (isaCutscene.phase === 'reunion') {
            const stopX = isaCutscene.isaX - 30;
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
                '♥',
                '#f472b6',
              );
            }
            if (isaCutscene.timer >= 145) {
              isaCutscene.phase = 'ghast_approach';
              isaCutscene.timer = 0;
              isaCutscene.ghastVisible = true;
              isaCutscene.ghastX = (CASTLE_DOOR_COL + 8.5) * TILE;
              isaCutscene.ghastY = -56;
              isaCutscene.speechText = 'HE?! WAT IS DAT?!';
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
                '❗ ISA!!',
                '#ef4444',
              );
            }
            if (isaCutscene.timer >= 135) {
              isaCutscene.phase = 'abduct';
              isaCutscene.timer = 0;
              isaCutscene.speechText = 'RED ME IN LEVEL 2, TOM!!';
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
              state = GAME_STATE.VICTORY;
              syncHud();
            }
          }
          return;
        }

        const doorCenterX = castleDoor.x + castleDoor.w / 2 - player.w / 2;
        player.walkFrame += 0.25;
        player.x += 2.6;
        cameraX += (Math.max(0, LEVEL_WIDTH - logicalWidth) - cameraX) * 0.1;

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
          state = GAME_STATE.VICTORY;
          syncHud();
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

      // Horizontal X move & collision
      player.x += player.vx;
      if (player.x < 0) {
        player.x = 0;
        player.vx = 0;
      }

      if (
        currentLevel === 2 &&
        finalBattle?.started &&
        !finalBattle.defeated
      ) {
        const arenaMinX = 168.5 * TILE;
        const arenaMaxX = (LEVEL_COLS - 2) * TILE - player.w;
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

      if (player.vx > 0) {
        for (let r = topRow; r <= bottomRow; r++) {
          if (isSolidTile(rightCol, r)) {
            if (grid[r][rightCol] === 14 && flagGoal.warningTimer <= 0) {
              flagGoal.warningTimer = 110;
              addFloatingText(
                rightCol * TILE,
                player.y - 16,
                player.pickaxeUses > 0
                  ? theme === 'lego'
                    ? legoHero === 'tom'
                      ? 'DRUK OP [E] / [SLA] ✨!'
                      : 'DRUK OP [E] / [SLA] 🔨!'
                    : 'DRUK OP [E] / [HAK] ⛏️!'
                  : theme === 'lego'
                    ? legoHero === 'tom'
                      ? 'MAGISCHE SCHOFFEL NODIG ✨!'
                      : 'HAMER VAN THOR NODIG 🔨!'
                    : 'PICKAXE NODIG ⛏️!',
                theme === 'lego' && legoHero === 'tom' ? '#4ade80' : '#38bdf8',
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

      if (player.invulnTimer > 0) player.invulnTimer--;
      if (Math.abs(player.vx) > 0.2 && player.onGround) {
        player.walkFrame += 0.22;
      } else {
        player.walkFrame = 0;
      }

      if (player.y > logicalHeight + 40) {
        hurtPlayer(
          'Je bent in een ravijn gevallen! Spring op tijd over de gaten heen.',
        );
      }

      // --- CHECKPOINT ---
      if (!checkpoint.activated && player.x >= checkpoint.x) {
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

      // --- LEVEL 2 HERSTELPUNT NET VOOR DE EINDSTRIJD ---
      if (currentLevel === 2 && healPoint && !healPoint.activated) {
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

      // --- LEVEL 2 EINDSTRIJD TRIGGER (OM ISA TE BEVRIJDEN!) ---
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

        const l1X = rs.leverCol * TILE;
        const l1Y = rs.leverRow * TILE;
        const l1Done = hasSecond ? Boolean(rs.lever1Activated) : rs.activated;
        if (
          !l1Done &&
          Math.abs(player.x + player.w / 2 - (l1X + 16)) < 26 &&
          Math.abs(player.y + player.h / 2 - (l1Y + 16)) < 32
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
            Math.abs(player.x + player.w / 2 - (l2X + 16)) < 26 &&
            Math.abs(player.y + player.h / 2 - (l2Y + 16)) < 32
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

      // --- LEVEL 2: GHAST KONING EINDSTRIJD ---
      if (
        currentLevel === 2 &&
        finalBattle &&
        finalBattle.started &&
        !finalBattle.defeated
      ) {
        if (finalBattle.hitFlash > 0) finalBattle.hitFlash--;
        if (finalBattle.fireCooldown > 0) finalBattle.fireCooldown--;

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
              theme === 'lego'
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
          // Heldhaftige vuurbal kan vijandelijke vuurballen uit de lucht schieten!
          for (const other of fireballs) {
            if (other.fromPlayer || other.life <= 0) continue;
            if (Math.hypot(fb.x - other.x, fb.y - other.y) < fb.r + other.r + 6) {
              fb.life = 0;
              other.life = 0;
              score += 50;
              spawnParticles(fb.x, fb.y, '#fde047', 12);
              addFloatingText(fb.x, fb.y - 10, '+50 AFGEWEERD!', '#fde047');
              syncHud();
              return;
            }
          }

          // Raak de Ghast Koning eindbaas!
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
            spawnParticles(fb.x, fb.y, '#f97316', 18);
            spawnParticles(fb.x, fb.y, '#fde047', 12);
            if (finalBattle.hp <= 0) {
              defeatFinalBoss();
              return;
            }
            addFloatingText(
              finalBattle.bossX + finalBattle.bossW / 2,
              finalBattle.bossY - 12,
              `🔥 RAAK! (${finalBattle.hp}/${finalBattle.maxHp})`,
              '#fde047',
            );
            syncHud();
            return;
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
                spawnParticles(en.x + 14, en.y + 14, '#f97316', 12, en.z);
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
            theme === 'lego'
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
          const isTomHoe = theme === 'lego' && legoHero === 'tom';
          spawnParticles(
            pk.x + 12,
            pk.y + 12,
            isTomHoe ? '#4ade80' : '#38bdf8',
            18,
          );
          addFloatingText(
            pk.x + 12,
            pk.y - 14,
            theme === 'lego'
              ? isTomHoe
                ? '✨ MAGISCHE SCHOFFEL! DRUK [E] / [SLA]!'
                : '⚡ HAMER VAN THOR! DRUK [E] / [SLA]!'
              : 'PICKAXE! DRUK [E] / [HAK]!',
            isTomHoe ? '#4ade80' : '#38bdf8',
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
            theme === 'lego'
              ? legoHero === 'tom'
                ? 'Bah, een champignon! Sla hem 3x kapot met je Magische Schoffel of loop eromheen.'
                : 'Bah, een champignon! Sla hem 3x kapot met Mjölnir of loop eromheen.'
              : 'Bah, een champignon! Sla hem 3x kapot met je pickaxe of loop eromheen.',
          );
        }
      });

      // --- GOAL REACHED ---
      if (
        allLettersCollected() &&
        !(currentLevel === 2 && finalBattle && !finalBattle.defeated) &&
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

        const groundTop = 13 * TILE - 22;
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
        const floorY = 13 * TILE - 11;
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
        const frontCol = Math.floor(
          (chick.x + (chick.facing === 1 ? 16 : -2)) / TILE,
        );
        if (isSolidTile(frontCol, 12)) {
          chick.vx *= -1;
          chick.facing = (chick.facing * -1) as 1 | -1;
        }
        chick.x += chick.vx;
        chick.vy = Math.min(chick.vy + 0.36, 7);
        chick.y += chick.vy;
        const col = Math.floor((chick.x + 7) / TILE);
        if (
          chick.vy >= 0 &&
          chick.y >= 13 * TILE - 14 &&
          chick.y <= 13 * TILE + 8 &&
          isSolidTile(col, 13)
        ) {
          chick.y = 13 * TILE - 14;
          chick.vy = -(2.7 + Math.random() * 1.3);
        }
        chick.life--;
      });
      babyChicks = babyChicks.filter(
        (c) => c.life > 0 && c.y < logicalHeight + 40,
      );

      const targetCamX = player.x - logicalWidth * 0.36;
      const maxCamX = Math.max(0, LEVEL_WIDTH - logicalWidth);
      const clampedTarget = Math.max(0, Math.min(maxCamX, targetCamX));
      cameraX += (clampedTarget - cameraX) * 0.14;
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

      const rect = get3DButtonScreenRect(threeDButton, cameraX);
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
        currentLevel === 2 &&
        finalBattle?.firePowerUnlocked &&
        !finalBattle.defeated
      ) {
        player.facing =
          clickX + cameraX >= player.x + player.w / 2 ? 1 : -1;
        shootHeroFireball();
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
        syncHud();
      },
      setLegoHero: (nextHero: LegoHeroId) => {
        legoHero = nextHero;
        syncHud();
      },
      retryLevel: () => {
        is3DMode = false;
        if (
          currentLevel === 2 &&
          bossCheckpointReached &&
          finalBattle &&
          !finalBattle.defeated
        ) {
          sfx.unlock();
          sfx.startBgm();
          lives = 3;
          player.poweredUp = true;
          fireballs = [];
          finalBattle.started = false;
          finalBattle.hp = finalBattle.maxHp;
          finalBattle.hitFlash = 0;
          finalBattle.shootTimer = 70;
          finalBattle.firePowerUnlocked = false;
          finalBattle.fireCooldown = 0;
          finalBattle.speechText = 'TOM! HELP ME!!';
          finalBattle.tomSpeechText = null;
          checkpoint.x = 169 * TILE;
          checkpoint.y = 10 * TILE;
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
        startLevel(2, true);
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
          worldTime,
          viewMode: getViewMode3D(),
          transitionAlpha,
          grid,
          player,
          diamonds,
          slimeballs,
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
          level: currentLevel,
          worldTime,
          logicalWidth,
          logicalHeight,
          cameraX,
          screenShake,
          grid,
          player,
          diamonds,
          slimeballs,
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
                : `TOM · LVL ${hud.level}`}
            </div>
            <div>{heartsStr}</div>
            {hud.pickaxeUses > 0 && (
              <div
                className={`flex items-center gap-1 rounded border-2 px-2 py-0.5 text-xs text-white sm:text-sm ${
                  hud.theme === 'lego' && hud.legoHero === 'tom'
                    ? 'border-[#86efac] bg-[#15803d] shadow-[0_0_12px_rgba(74,222,128,0.65)]'
                    : 'border-[#bae6fd] bg-[#0284c7]'
                }`}
                title={
                  hud.theme === 'lego'
                    ? hud.legoHero === 'tom'
                      ? 'Magische Schoffel met groene gloed (Druk op E / X / Sla-knop)'
                      : 'Hamer van Thor / Mjölnir (Druk op E / X / Sla-knop)'
                    : 'Diamanten Pickaxe (Druk op E / X / Hak-knop)'
                }
              >
                {hud.theme === 'lego'
                  ? hud.legoHero === 'tom'
                    ? '✨'
                    : '🔨'
                  : '⛏️'}{' '}
                <span className="tabular-nums">{hud.pickaxeUses}</span>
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

      {/* Boss Health Bar in Level 2 Final Battle */}
      {hud.bossBattle?.active &&
        !hud.bossBattle.defeated &&
        hud.state === GAME_STATE.PLAYING && (
          <div
            className={`pointer-events-none absolute top-16 left-1/2 z-20 flex -translate-x-1/2 flex-col items-center rounded-md border-[3px] bg-[#111827]/95 px-4 py-2 shadow-lg ${
              hud.theme === 'lego' ? 'border-[#22c55e]' : 'border-[#ef4444]'
            }`}
          >
            <div className="mb-1 flex items-center gap-2 text-xs font-black tracking-wide text-[#fde047] sm:text-sm">
              <span>
                {hud.theme === 'lego'
                  ? '⚡ DOCTOR DOOM · BEVRIJD ISA!'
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
                      ? hud.theme === 'lego'
                        ? 'bg-gradient-to-b from-[#4ade80] to-[#15803d]'
                        : 'bg-gradient-to-b from-[#fb923c] to-[#dc2626]'
                      : 'bg-[#374151]'
                  }`}
                />
              ))}
            </div>
            <div
              className={`mt-1 text-[11px] font-bold ${
                hud.theme === 'lego' ? 'text-[#bae6fd]' : 'text-[#fed7aa]'
              }`}
            >
              {hud.theme === 'lego'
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
              {hud.theme === 'lego' ? 'SUPER TOM BRICKS' : 'SUPER TOM CRAFT'}
            </div>
            <div
              className={`mb-3 text-xs font-black uppercase sm:text-base ${
                hud.theme === 'lego' ? 'text-[#1d4ed8]' : 'text-[#15803d]'
              }`}
            >
              2 Werelden vol Avontuur · Minecraft &amp; LEGO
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

            {hud.theme === 'lego' && (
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
                        className={`flex cursor-pointer items-center gap-2 rounded border-2 px-2.5 py-1.5 text-left text-xs font-black text-[#111827] whitespace-nowrap transition-all ${
                          active
                            ? `${hero.accent} shadow-[0_2px_0_#111827]`
                            : 'border-[#9ca3af] bg-white opacity-80 hover:opacity-100'
                        }`}
                      >
                        <span
                          className="h-3.5 w-3.5 shrink-0 rounded-sm border border-[#111827]"
                          style={{ backgroundColor: hero.swatch }}
                        />
                        <span className="truncate">{hero.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div
              className={`mb-3 flex flex-col items-center gap-3 rounded-md border-[3px] p-2.5 text-left sm:flex-row ${
                hud.theme === 'lego'
                  ? 'border-[#ca8a04] bg-white'
                  : 'border-[#6b7280] bg-[#e5e7eb]'
              }`}
            >
              <img
                src={`${import.meta.env.BASE_URL}assets/aistudio/Tom8bit_7e2458ef.jpg`}
                alt="8-bit Tom"
                className="h-24 w-20 shrink-0 rounded border-[3px] border-[#1f2937] bg-white object-contain p-1"
                style={{ imageRendering: 'pixelated' }}
              />
              <p className="text-xs leading-relaxed text-[#111827] sm:text-sm">
                {hud.theme === 'lego' ? (
                  <>
                    Vind de 4 verstopte letters <strong>B - E - J - O</strong>,
                    verzamel gloeiend goudgeel <strong>Mysterium ✦</strong>, sla
                    rotsblokken en champignons stuk met{' '}
                    {hud.legoHero === 'tom' ? (
                      <strong className="text-[#15803d]">
                        Tom&apos;s Magische Schoffel met groene gloed ✨
                      </strong>
                    ) : (
                      <strong>de Hamer van Thor (Mjölnir) 🔨</strong>
                    )}
                    , versla <strong>Green Goblin, Doc Ock &amp; Mysterio</strong>{' '}
                    en stop <strong>Doctor DOOM</strong> om Isa te redden!
                  </>
                ) : (
                  <>
                    Vind de 4 verstopte letters <strong>B - E - J - O</strong>,
                    hak rotsblokken en champignons met je{' '}
                    <strong>Diamanten Pickaxe ⛏️</strong>, activeer de
                    Redstone-bruggen, bestuur de heftruck en red Isa!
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
              <strong>E / X / Enter</strong>{' '}
              {hud.theme === 'lego'
                ? hud.legoHero === 'tom'
                  ? 'slaan met Magische Schoffel'
                  : 'slaan met Mjölnir'
                : 'hakken'}
              <br />
              📱 Telefoon/Tablet: Gebruik de knoppen onderin het scherm
            </div>
            <button
              onClick={() => actionsRef.current?.startNewGame()}
              className="cursor-pointer rounded-lg border-4 border-b-[7px] border-[#14532d] bg-gradient-to-b from-[#4ade80] to-[#16a34a] px-8 py-3 text-xl font-black tracking-wide text-white whitespace-nowrap shrink-0 shadow-[inset_0_3px_0_#bbf7d0] hover:brightness-105 active:translate-y-0.5 sm:text-2xl"
            >
              START SPEL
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
              {hud.level === 1 ? 'LEVEL 1 GEHAALD!' : 'LEVEL 2 GEHAALD!'}
            </div>
            <div className="mb-3 text-sm font-black uppercase text-[#15803d] sm:text-lg">
              {hud.level === 1
                ? hud.theme === 'lego'
                  ? 'Oh nee! Doctor DOOM heeft Isa meegenomen naar Level 2!'
                  : 'Oh nee! Een Ghast heeft Isa meegenomen naar Level 2!'
                : hud.theme === 'lego'
                  ? hud.legoHero === 'tom'
                    ? '💖 LEGO Tom heeft Doctor DOOM verslagen en Isa voor altijd bevrijd!'
                    : '💖 De LEGO Helden hebben Doctor DOOM verslagen en Isa voor altijd bevrijd!'
                  : '💖 Tom heeft de Ghast Koning verslagen en Isa voor altijd bevrijd!'}
            </div>
            <div className="my-3 rounded-lg border-4 border-[#b45309] bg-gradient-to-b from-[#fef08a] to-[#facc15] p-3.5 shadow-[inset_0_3px_0_#fef9c3,0_6px_0_#78350f]">
              <div className="mb-1 text-xs font-black uppercase tracking-wider text-[#92400e] sm:text-sm">
                {hud.level === 1 ? '🏆 LEVEL 1 VOLTOOID!' : '🏆 MISSIE VOLBRACHT!'}
              </div>
              <div className="text-base font-black leading-snug text-[#991b1b] sm:text-xl">
                {hud.level === 1
                  ? 'Geweldig gespeeld! Op naar Level 2 om Isa te redden!'
                  : 'Super gedaan! Alle avonturen en eindbazen zijn verslagen!'}
              </div>
            </div>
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
              {hud.level === 1 && (
                <button
                  onClick={() => actionsRef.current?.nextLevel()}
                  className="cursor-pointer rounded-lg border-4 border-b-[7px] border-[#0c4a6e] bg-gradient-to-b from-[#38bdf8] to-[#0284c7] px-6 py-3.5 text-lg font-black text-white whitespace-nowrap shrink-0 hover:brightness-105 active:translate-y-0.5 sm:text-xl"
                >
                  RED ISA IN LEVEL 2 ➔
                </button>
              )}
              <button
                onClick={() => actionsRef.current?.startNewGame()}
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
                {(hud.pickaxeUses > 0 || hud.is3DMode) && (
                  <button
                    onPointerDown={(e) => {
                      e.preventDefault();
                      actionsRef.current?.usePickaxeOrInteract();
                    }}
                    className={`flex h-14 px-4 items-center justify-center rounded-xl border-4 border-b-[6px] text-sm font-black text-white active:bg-yellow-400 active:text-gray-900 sm:h-16 ${
                      hud.theme === 'lego' && hud.legoHero === 'tom'
                        ? 'border-[#86efac] bg-[#15803d]/90 shadow-[0_0_10px_rgba(74,222,128,0.6)]'
                        : 'border-[#bae6fd] bg-[#0284c7]/85'
                    }`}
                    aria-label={
                      hud.theme === 'lego'
                        ? hud.legoHero === 'tom'
                          ? 'Sla met Magische Schoffel'
                          : 'Sla met Hamer van Thor'
                        : 'Hak met Pickaxe'
                    }
                  >
                    {hud.theme === 'lego'
                      ? hud.legoHero === 'tom'
                        ? '✨ SLA'
                        : '🔨 SLA'
                      : '⛏️ HAK'}
                  </button>
                )}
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
