import React, { useEffect, useRef, useState } from 'react';
import {
  TD_ALL_PLACEABLES,
  TD_COLS,
  TD_DIFFICULTY_META,
  TD_EXTRA_KEYS,
  TD_HEIGHT,
  TD_HOTBAR_KEYS,
  TD_MAP_META,
  TD_PLACEABLE_MAP,
  TD_ROWS,
  TD_SHOP_OFFERS,
  TD_TILE,
  TD_WIDTH,
  TdDifficulty,
  TdMapId,
  TdPhase,
  TdPlaceableKey,
  TdResourceKey,
  TdRetroAudio,
  TdTileType,
  generateTdMap,
  getTdSprite,
  isMineableOre,
  isPlayerPlaced,
  isSolidForPlayer,
  isWalkableForEnemy,
} from '../game/towerDefense';

interface World5Props {
  playerName: string;
  onBackToMenu: () => void;
  onVictory: (score: number) => void;
}

type EnemyKind = 'zombie' | 'creeper' | 'skeleton' | 'spider_jockey';

interface Enemy {
  id: number;
  kind: EnemyKind;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  speed: number;
  attackTimer: number;
  shootTimer: number;
  hissTimer: number;
  hitFlash: number;
  burnTimer: number;
  reward: number;
}

interface Projectile {
  x: number;
  y: number;
  vx: number;
  vy: number;
  fromPlayerSide: boolean;
  kind: 'arrow' | 'fireball';
  dmg: number;
  life: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  size: number;
  life: number;
}

interface FloatingText {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
}

interface CoinPickup {
  x: number;
  y: number;
  value: number;
  life: number;
}

interface RedstoneBeam {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  life: number;
}

interface TempLavaTile {
  col: number;
  row: number;
  prev: TdTileType;
  timer: number;
}

interface HudSnap {
  phase: TdPhase;
  mapId: TdMapId;
  difficulty: TdDifficulty;
  wave: number;
  maxWaves: number;
  enemiesLeft: number;
  timerSec: number;
  baseHp: number;
  baseMaxHp: number;
  playerHp: number;
  playerMaxHp: number;
  coins: number;
  score: number;
  hasDiamondPickaxe: boolean;
  resources: Record<TdResourceKey, number>;
  inventory: Record<TdPlaceableKey, number>;
  selectedSlot: TdPlaceableKey;
  workshopOpen: boolean;
  muted: boolean;
  banner: string | null;
}

const SpriteIcon: React.FC<{ sprite: string; size?: number; className?: string }> = ({
  sprite,
  size = 28,
  className = '',
}) => {
  const ref = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const img = getTdSprite(sprite);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  }, [sprite]);
  return (
    <canvas
      ref={ref}
      width={32}
      height={32}
      style={{ width: size, height: size, imageRendering: 'pixelated' }}
      className={className}
    />
  );
};

const INITIAL_INVENTORY: Record<TdPlaceableKey, number> = {
  wood_wall: 6,
  stone_wall: 4,
  obsidian_wall: 1,
  dispenser: 1,
  fire_dispenser: 0,
  door_closed: 1,
  spike_trap: 1,
  lever: 1,
  tnt: 1,
  pressure_plate: 1,
  boulder_trap: 1,
  lava_gate: 0,
  super_tnt: 0,
  crafting_table: 0,
};

const INITIAL_RESOURCES: Record<TdResourceKey, number> = {
  wood: 6,
  stone: 6,
  iron: 2,
  redstone: 2,
  diamond: 1,
};

function canAfford(
  resources: Record<TdResourceKey, number>,
  cost: Partial<Record<TdResourceKey, number>>,
): boolean {
  return (Object.keys(cost) as TdResourceKey[]).every(
    (k) => (resources[k] ?? 0) >= (cost[k] ?? 0),
  );
}

export const World5TowerDefense: React.FC<World5Props> = ({
  playerName,
  onBackToMenu,
  onVictory,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioRef = useRef<TdRetroAudio | null>(null);
  const onVictoryRef = useRef(onVictory);
  onVictoryRef.current = onVictory;
  const apiRef = useRef<{
    startMatch: (mapId: TdMapId, diff: TdDifficulty) => void;
    selectItem: (key: TdPlaceableKey) => void;
    startWaveEarly: () => void;
    craftItem: (key: TdPlaceableKey) => void;
    craftDiamondPickaxe: () => void;
    buyOffer: (id: string) => void;
    toggleMute: () => void;
    setWorkshopOpen: (open: boolean) => void;
    restart: () => void;
  } | null>(null);

  const [menuMap, setMenuMap] = useState<TdMapId>('plains');
  const [menuDiff, setMenuDiff] = useState<TdDifficulty>('normal');
  const [workshopTab, setWorkshopTab] = useState<'craft' | 'shop'>('craft');

  const [hud, setHud] = useState<HudSnap>({
    phase: 'menu',
    mapId: 'plains',
    difficulty: 'normal',
    wave: 1,
    maxWaves: 6,
    enemiesLeft: 0,
    timerSec: 45,
    baseHp: 100,
    baseMaxHp: 100,
    playerHp: 100,
    playerMaxHp: 100,
    coins: 80,
    score: 0,
    hasDiamondPickaxe: false,
    resources: { ...INITIAL_RESOURCES },
    inventory: { ...INITIAL_INVENTORY },
    selectedSlot: 'wood_wall',
    workshopOpen: false,
    muted: false,
    banner: null,
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;

    const audio = new TdRetroAudio();
    audioRef.current = audio;

    // Mutable engine state
    let phase: TdPhase = 'menu';
    let mapId: TdMapId = 'plains';
    let difficulty: TdDifficulty = 'normal';
    let groundSprite = 'grass';
    let grid: TdTileType[][] = generateTdMap('plains').grid;
    let spawnPoints: Array<{ col: number; row: number }> = [
      { col: 1, row: 4 },
      { col: 1, row: 11 },
    ];
    let beacon = { col: 23, row: 7 };

    // Tile metadata: hp, cooldowns, lever state, mining progress
    let tileHp: number[][] = [];
    let mineProgress: number[][] = [];
    let leverState: boolean[][] = [];
    let dispenserCooldown: number[][] = [];
    let spikeActive: number[][] = [];
    let plateCooldown: number[][] = [];
    let boulderCooldown: number[][] = [];
    let boulderDropFx: Array<{ col: number; row: number; timer: number }> = [];
    let lavaCooldown: number[][] = [];
    let tempLava: TempLavaTile[] = [];
    let flowField: number[][] = [];

    // Entities
    let player = {
      x: 19 * TD_TILE + 16,
      y: 7 * TD_TILE + 16,
      hp: 100,
      maxHp: 100,
      swingTimer: 0,
      hurtFlash: 0,
      facing: -1 as 1 | -1,
    };
    let enemies: Enemy[] = [];
    let projectiles: Projectile[] = [];
    let particles: Particle[] = [];
    let floats: FloatingText[] = [];
    let coins: CoinPickup[] = [];
    let beams: RedstoneBeam[] = [];

    // Progress & Economy
    let wave = 1;
    let maxWaves = 6;
    let baseHp = 100;
    let baseMaxHp = 100;
    let coinCount = 80;
    let score = 0;
    let hasDiamondPickaxe = false;
    let resources: Record<TdResourceKey, number> = { ...INITIAL_RESOURCES };
    let inventory: Record<TdPlaceableKey, number> = { ...INITIAL_INVENTORY };
    let selectedSlot: TdPlaceableKey = 'wood_wall';
    let workshopOpen = false;
    let banner: string | null = null;
    let bannerTimer = 0;

    // Timers
    let prepTimer = 45;
    let workshopTimer = 60;
    let spawnQueue: EnemyKind[] = [];
    let spawnTimer = 0;
    let nextEnemyId = 1;
    let worldTick = 0;
    let screenShake = 0;
    let hudSyncAcc = 0;
    let victoryNotified = false;

    // Input
    const keys = {
      w: false,
      a: false,
      s: false,
      d: false,
      up: false,
      down: false,
      left: false,
      right: false,
    };
    let hoverTile: { col: number; row: number } | null = null;
    let mouseDown = false;
    let mineHoldTimer = 0;

    const showBanner = (text: string, duration = 2.6) => {
      banner = text;
      bannerTimer = duration;
    };

    const allocGrids = () => {
      tileHp = Array.from({ length: TD_ROWS }, () => Array(TD_COLS).fill(100));
      mineProgress = Array.from({ length: TD_ROWS }, () => Array(TD_COLS).fill(0));
      leverState = Array.from({ length: TD_ROWS }, () => Array(TD_COLS).fill(false));
      dispenserCooldown = Array.from({ length: TD_ROWS }, () => Array(TD_COLS).fill(0));
      spikeActive = Array.from({ length: TD_ROWS }, () => Array(TD_COLS).fill(0));
      plateCooldown = Array.from({ length: TD_ROWS }, () => Array(TD_COLS).fill(0));
      boulderCooldown = Array.from({ length: TD_ROWS }, () => Array(TD_COLS).fill(0));
      lavaCooldown = Array.from({ length: TD_ROWS }, () => Array(TD_COLS).fill(0));

      for (let r = 0; r < TD_ROWS; r++) {
        for (let c = 0; c < TD_COLS; c++) {
          const t = grid[r][c];
          if (t === 'wood_wall') tileHp[r][c] = 65;
          else if (t === 'stone_wall') tileHp[r][c] = 140;
          else if (t === 'obsidian_wall') tileHp[r][c] = 420;
          else if (t === 'door_closed') tileHp[r][c] = 120;
          else if (t === 'dispenser' || t === 'fire_dispenser') tileHp[r][c] = 130;
          else tileHp[r][c] = 100;
        }
      }
    };

    // BFS flow field from Beacon outward so all enemies dynamically pathfind around obstacles
    const recomputeFlowField = () => {
      flowField = Array.from({ length: TD_ROWS }, () => Array(TD_COLS).fill(9999));
      const queue: Array<{ c: number; r: number }> = [];
      flowField[beacon.row][beacon.col] = 0;
      queue.push({ c: beacon.col, r: beacon.row });
      const dirs = [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ];
      let head = 0;
      while (head < queue.length) {
        const cur = queue[head++];
        const d = flowField[cur.r][cur.c];
        for (const [dc, dr] of dirs) {
          const nc = cur.c + dc;
          const nr = cur.r + dr;
          if (nc < 0 || nc >= TD_COLS || nr < 0 || nr >= TD_ROWS) continue;
          if (flowField[nr][nc] <= d + 1) continue;
          const t = grid[nr][nc];
          if (!isWalkableForEnemy(t)) continue;
          const stepCost = t === 'water' ? 2 : t === 'lava' ? 3 : 1;
          if (flowField[nr][nc] > d + stepCost) {
            flowField[nr][nc] = d + stepCost;
            queue.push({ c: nc, r: nr });
          }
        }
      }
    };

    // Initialize tile state grids & pathfinding immediately so frame 0 renders safely
    allocGrids();
    recomputeFlowField();

    const spawnParticles = (x: number, y: number, color: string, count = 8) => {
      for (let i = 0; i < count; i++) {
        particles.push({
          x,
          y,
          vx: (Math.random() - 0.5) * 140,
          vy: (Math.random() - 0.5) * 140,
          color,
          size: Math.random() * 4 + 2,
          life: 0.35 + Math.random() * 0.35,
        });
      }
    };

    const addFloat = (x: number, y: number, text: string, color = '#fde047') => {
      floats.push({ x, y, text, color, life: 1.0 });
    };

    const syncHud = () => {
      setHud({
        phase,
        mapId,
        difficulty,
        wave,
        maxWaves,
        enemiesLeft: enemies.length + spawnQueue.length,
        timerSec: Math.max(
          0,
          Math.ceil(phase === 'prep' ? prepTimer : phase === 'workshop' ? workshopTimer : 0),
        ),
        baseHp: Math.max(0, Math.round(baseHp)),
        baseMaxHp,
        playerHp: Math.max(0, Math.round(player.hp)),
        playerMaxHp: player.maxHp,
        coins: Math.round(coinCount),
        score: Math.round(score),
        hasDiamondPickaxe,
        resources: { ...resources },
        inventory: { ...inventory },
        selectedSlot,
        workshopOpen,
        muted: audio.isMuted(),
        banner: bannerTimer > 0 ? banner : null,
      });
    };

    const buildWaveQueue = (w: number): EnemyKind[] => {
      const diff = TD_DIFFICULTY_META[difficulty];
      const baseCount = 4 + w * 3 + (difficulty === 'hard' ? 2 : 0);
      const q: EnemyKind[] = [];
      for (let i = 0; i < baseCount; i++) {
        const r = Math.random();
        if (w >= 3 && r < 0.22) q.push('spider_jockey');
        else if (w === 2 && r < 0.14) q.push('spider_jockey');
        else if (w >= 2 && r < 0.44) q.push('skeleton');
        else if (w >= 1 && r < (w === 1 ? 0.22 : 0.64)) q.push('creeper');
        else q.push('zombie');
      }
      if (diff.hpMult > 1 && w >= 2) q.push('creeper');
      return q;
    };

    const startWave = (waveNum: number) => {
      wave = waveNum;
      spawnQueue = buildWaveQueue(waveNum);
      spawnTimer = 0.25;
      phase = 'wave';
      workshopOpen = false;
      audio.waveStart();
      showBanner(`⚔️ GOLF ${wave} BEGINT! (${spawnQueue.length} vijanden)`, 2.8);
      syncHud();
    };

    const startMatch = (nextMap: TdMapId, nextDiff: TdDifficulty) => {
      audio.unlock();
      mapId = nextMap;
      difficulty = nextDiff;
      const diffCfg = TD_DIFFICULTY_META[nextDiff];
      const gen = generateTdMap(nextMap);
      grid = gen.grid;
      spawnPoints = gen.spawnPoints;
      beacon = gen.beacon;
      groundSprite = gen.groundSprite;
      allocGrids();
      recomputeFlowField();

      player = {
        x: gen.playerSpawn.col * TD_TILE + TD_TILE / 2,
        y: gen.playerSpawn.row * TD_TILE + TD_TILE / 2,
        hp: 100,
        maxHp: 100,
        swingTimer: 0,
        hurtFlash: 0,
        facing: -1,
      };
      enemies = [];
      projectiles = [];
      particles = [];
      floats = [];
      coins = [];
      beams = [];
      tempLava = [];
      boulderDropFx = [];
      spawnQueue = [];

      wave = 1;
      maxWaves = diffCfg.maxWaves;
      baseHp = 100;
      baseMaxHp = 100;
      coinCount = diffCfg.startCoins;
      score = 0;
      hasDiamondPickaxe = false;
      victoryNotified = false;
      resources =
        nextDiff === 'easy'
          ? { wood: 10, stone: 10, iron: 4, redstone: 4, diamond: 2 }
          : nextDiff === 'normal'
            ? { ...INITIAL_RESOURCES }
            : { wood: 5, stone: 5, iron: 1, redstone: 1, diamond: 1 };
      inventory = { ...INITIAL_INVENTORY };
      selectedSlot = 'wood_wall';
      workshopOpen = false;
      prepTimer = diffCfg.prepSeconds;
      workshopTimer = 60;
      phase = 'prep';
      showBanner(`⛏️ BOUW JE VERDEDIGING! Golf 1 start over ${diffCfg.prepSeconds}s`, 4);
      syncHud();
    };

    const damageEnemy = (en: Enemy, dmg: number, color = '#fca5a5') => {
      en.hp -= dmg;
      en.hitFlash = 0.14;
      if (en.hp <= 0) {
        score += en.reward * 5;
        coins.push({ x: en.x, y: en.y, value: en.reward, life: 14 });
        spawnParticles(
          en.x,
          en.y,
          en.kind === 'creeper' ? '#22c55e' : en.kind === 'skeleton' ? '#f1f5f9' : '#84cc16',
          10,
        );
        addFloat(en.x, en.y - 10, `+${en.reward}g`, color);
      }
    };

    const explodeAt = (cx: number, cy: number, radiusPx: number, dmg: number, destroysWeakWalls: boolean, fromPlayer = true) => {
      audio.explosion(radiusPx > 85);
      screenShake = Math.max(screenShake, radiusPx > 85 ? 11 : 7);
      spawnParticles(cx, cy, '#f97316', 22);
      spawnParticles(cx, cy, '#fde047', 16);
      spawnParticles(cx, cy, '#64748b', 10);

      for (const en of enemies) {
        if (en.hp <= 0) continue;
        const d = Math.hypot(en.x - cx, en.y - cy);
        if (d <= radiusPx) {
          const falloff = 1 - (d / radiusPx) * 0.45;
          damageEnemy(en, dmg * falloff, '#fde047');
        }
      }
      enemies = enemies.filter((e) => e.hp > 0);

      if (!fromPlayer) {
        const pd = Math.hypot(player.x - cx, player.y - cy);
        if (pd <= radiusPx * 0.85) {
          player.hp -= 16;
          player.hurtFlash = 0.35;
          audio.playerHit();
          addFloat(player.x, player.y - 16, '-16 HP', '#f87171');
        }
        const bx = beacon.col * TD_TILE + 16;
        const by = beacon.row * TD_TILE + 16;
        if (Math.hypot(bx - cx, by - cy) <= radiusPx) {
          baseHp -= 14;
          audio.baseHit();
          addFloat(bx, by - 16, '-14 BASIS', '#ef4444');
        }
      }

      if (destroysWeakWalls) {
        const minC = Math.max(1, Math.floor((cx - radiusPx) / TD_TILE));
        const maxC = Math.min(TD_COLS - 2, Math.floor((cx + radiusPx) / TD_TILE));
        const minR = Math.max(1, Math.floor((cy - radiusPx) / TD_TILE));
        const maxR = Math.min(TD_ROWS - 2, Math.floor((cy + radiusPx) / TD_TILE));
        let changed = false;
        for (let r = minR; r <= maxR; r++) {
          for (let c = minC; c <= maxC; c++) {
            const tx = c * TD_TILE + 16;
            const ty = r * TD_TILE + 16;
            if (Math.hypot(tx - cx, ty - cy) > radiusPx * 0.85) continue;
            const t = grid[r][c];
            if (t === 'wood_wall' || t === 'stone_wall' || t === 'door_closed') {
              tileHp[r][c] -= t === 'wood_wall' ? 95 : 55;
              if (tileHp[r][c] <= 0) {
                grid[r][c] = 'empty';
                changed = true;
                spawnParticles(tx, ty, '#94a3b8', 8);
              }
            } else if (t === 'obsidian_wall') {
              addFloat(tx, ty - 8, 'WEERSTAND!', '#38bdf8');
            }
          }
        }
        if (changed) recomputeFlowField();
      }
    };

    const triggerRedstoneAround = (srcCol: number, srcRow: number, radiusTiles = 5) => {
      audio.redstoneClick();
      const sx = srcCol * TD_TILE + 16;
      const sy = srcRow * TD_TILE + 16;
      let pathChanged = false;

      for (let r = Math.max(1, srcRow - radiusTiles); r <= Math.min(TD_ROWS - 2, srcRow + radiusTiles); r++) {
        for (let c = Math.max(1, srcCol - radiusTiles); c <= Math.min(TD_COLS - 2, srcCol + radiusTiles); c++) {
          if (Math.hypot(c - srcCol, r - srcRow) > radiusTiles) continue;
          const t = grid[r][c];
          const tx = c * TD_TILE + 16;
          const ty = r * TD_TILE + 16;

          if (t === 'door_closed' || t === 'door_open') {
            grid[r][c] = t === 'door_closed' ? 'door_open' : 'door_closed';
            beams.push({ x1: sx, y1: sy, x2: tx, y2: ty, life: 0.45 });
            pathChanged = true;
          } else if (t === 'spike_trap') {
            spikeActive[r][c] = 1.6;
            audio.spikeJab();
            beams.push({ x1: sx, y1: sy, x2: tx, y2: ty, life: 0.45 });
            for (const en of enemies) {
              if (Math.hypot(en.x - tx, en.y - ty) <= 30) {
                damageEnemy(en, 34, '#e2e8f0');
              }
            }
            enemies = enemies.filter((e) => e.hp > 0);
          } else if (t === 'boulder_trap' && boulderCooldown[r][c] <= 0) {
            boulderCooldown[r][c] = 5.5;
            boulderDropFx.push({ col: c, row: r, timer: 0.55 });
            audio.boulderCrush();
            screenShake = Math.max(screenShake, 8);
            beams.push({ x1: sx, y1: sy, x2: tx, y2: ty, life: 0.55 });
            spawnParticles(tx, ty, '#94a3b8', 18);
            addFloat(tx, ty - 14, '💥 VERPLETTERD!', '#cbd5e1');
            for (const en of enemies) {
              if (Math.hypot(en.x - tx, en.y - ty) <= TD_TILE * 2.1) {
                damageEnemy(en, 68, '#f8fafc');
              }
            }
            enemies = enemies.filter((e) => e.hp > 0);
          } else if (t === 'lava_gate' && lavaCooldown[r][c] <= 0) {
            lavaCooldown[r][c] = 9.0;
            beams.push({ x1: sx, y1: sy, x2: tx, y2: ty, life: 0.6 });
            const adj = [
              [-1, 0],
              [1, 0],
              [0, -1],
              [0, 1],
              [-2, 0],
              [0, -2],
              [0, 2],
            ];
            let count = 0;
            for (const [dc, dr] of adj) {
              const nc = c + dc;
              const nr = r + dr;
              if (nc < 1 || nc >= TD_COLS - 1 || nr < 1 || nr >= TD_ROWS - 1) continue;
              if (grid[nr][nc] === 'empty' && count < 4) {
                tempLava.push({ col: nc, row: nr, prev: 'empty', timer: 7.0 });
                grid[nr][nc] = 'lava';
                spawnParticles(nc * TD_TILE + 16, nr * TD_TILE + 16, '#f97316', 6);
                count++;
              }
            }
            if (count > 0) {
              pathChanged = true;
              addFloat(tx, ty - 12, '🔥 LAVA VRIJ!', '#fb923c');
            }
          } else if (t === 'tnt') {
            grid[r][c] = 'empty';
            beams.push({ x1: sx, y1: sy, x2: tx, y2: ty, life: 0.4 });
            explodeAt(tx, ty, 92, 95, false, true);
            pathChanged = true;
          } else if (t === 'super_tnt') {
            grid[r][c] = 'empty';
            beams.push({ x1: sx, y1: sy, x2: tx, y2: ty, life: 0.45 });
            explodeAt(tx, ty, 148, 200, false, true);
            pathChanged = true;
          }
        }
      }
      if (pathChanged) recomputeFlowField();
    };

    const mineTile = (col: number, row: number) => {
      if (col < 1 || col >= TD_COLS - 1 || row < 1 || row >= TD_ROWS - 1) return;
      const t = grid[row][col];
      if (!isMineableOre(t) && !isPlayerPlaced(t)) return;
      const tx = col * TD_TILE + 16;
      const ty = row * TD_TILE + 16;
      if (Math.hypot(tx - player.x, ty - player.y) > TD_TILE * 5.8) {
        addFloat(tx, ty - 10, 'Loop dichterbij!', '#fde047');
        return;
      }

      player.swingTimer = 0.18;
      player.facing = tx >= player.x ? 1 : -1;
      const power = hasDiamondPickaxe ? 56 : 30;
      mineProgress[row][col] += power;
      audio.mineHit();
      spawnParticles(
        tx,
        ty,
        t === 'diamond_ore'
          ? '#06b6d4'
          : t === 'redstone_ore'
            ? '#ef4444'
            : t === 'wood_tree'
              ? '#4ade80'
              : t === 'iron_ore'
                ? '#fde68a'
                : '#94a3b8',
        5,
      );

      const needed =
        t === 'diamond_ore' ? 120 : t === 'obsidian_wall' ? 120 : t === 'redstone_ore' || t === 'iron_ore' ? 80 : 50;

      if (mineProgress[row][col] >= needed) {
        mineProgress[row][col] = 0;
        audio.blockBreak();
        grid[row][col] = 'empty';
        if (t === 'wood_tree') {
          resources.wood += 3;
          score += 10;
          addFloat(tx, ty - 8, '+3 Hout', '#4ade80');
        } else if (t === 'stone_ore') {
          resources.stone += 3;
          score += 10;
          addFloat(tx, ty - 8, '+3 Steen', '#cbd5e1');
        } else if (t === 'iron_ore') {
          resources.iron += 2;
          score += 18;
          addFloat(tx, ty - 8, '+2 IJzer', '#fde68a');
        } else if (t === 'redstone_ore') {
          resources.redstone += 2;
          score += 22;
          addFloat(tx, ty - 8, '+2 Redstone', '#fca5a5');
        } else if (t === 'diamond_ore') {
          resources.diamond += 1;
          score += 45;
          addFloat(tx, ty - 8, '+1 DIAMANT!', '#22d3ee');
        } else if (isPlayerPlaced(t)) {
          const invKey = (t === 'door_open' ? 'door_closed' : t) as TdPlaceableKey;
          inventory[invKey] = (inventory[invKey] ?? 0) + 1;
          addFloat(tx, ty - 8, 'Opgepakt!', '#fde047');
        }
        recomputeFlowField();
        syncHud();
      }
    };

    const handleGridClick = (col: number, row: number, isRightClick: boolean) => {
      if (phase !== 'prep' && phase !== 'wave' && phase !== 'workshop') return;
      if (col < 0 || col >= TD_COLS || row < 0 || row >= TD_ROWS) return;
      audio.unlock();

      const t = grid[row][col];
      const tx = col * TD_TILE + 16;
      const ty = row * TD_TILE + 16;

      if (isRightClick) {
        if (isPlayerPlaced(t) || isMineableOre(t)) {
          mineTile(col, row);
        }
        return;
      }

      // Clicking a placed Crafting Table opens the Workshop Crafting tab
      if (t === 'crafting_table') {
        workshopOpen = true;
        setWorkshopTab('craft');
        audio.redstoneClick();
        syncHud();
        return;
      }

      // Clicking a Lever toggles nearby Redstone traps
      if (t === 'lever') {
        leverState[row][col] = !leverState[row][col];
        triggerRedstoneAround(col, row, 5);
        addFloat(tx, ty - 12, leverState[row][col] ? 'REDSTONE AAN!' : 'UIT', leverState[row][col] ? '#4ade80' : '#f87171');
        return;
      }

      // Clicking TNT / Super-TNT detonates it immediately!
      if (t === 'tnt') {
        grid[row][col] = 'empty';
        explodeAt(tx, ty, 96, 100, false, true);
        recomputeFlowField();
        syncHud();
        return;
      }
      if (t === 'super_tnt') {
        grid[row][col] = 'empty';
        explodeAt(tx, ty, 154, 210, false, true);
        recomputeFlowField();
        syncHud();
        return;
      }

      // Smart Click-to-Act: Ore/tree mines automatically!
      if (isMineableOre(t)) {
        mineTile(col, row);
        return;
      }

      // Empty tile -> place currently selected hotbar item
      if (t === 'empty') {
        // Don't trap player inside a solid block
        const pCol = Math.floor(player.x / TD_TILE);
        const pRow = Math.floor(player.y / TD_TILE);
        if (
          isSolidForPlayer(selectedSlot) &&
          col === pCol &&
          row === pRow
        ) {
          addFloat(tx, ty - 10, 'Sta ernaast!', '#fde047');
          return;
        }
        const count = inventory[selectedSlot] ?? 0;
        if (count <= 0) {
          addFloat(tx, ty - 10, 'Op! Maak in Werkbank', '#fca5a5');
          return;
        }
        inventory[selectedSlot] = count - 1;
        grid[row][col] = selectedSlot;
        tileHp[row][col] =
          selectedSlot === 'wood_wall'
            ? 65
            : selectedSlot === 'stone_wall'
              ? 140
              : selectedSlot === 'obsidian_wall'
                ? 420
                : selectedSlot === 'door_closed'
                  ? 120
                  : 130;
        audio.placeBlock();
        spawnParticles(tx, ty, '#e2e8f0', 6);
        recomputeFlowField();
        syncHud();
      }
    };

    const getCanvasTile = (ev: MouseEvent | PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      const sx = ((ev.clientX - rect.left) / Math.max(1, rect.width)) * TD_WIDTH;
      const sy = ((ev.clientY - rect.top) / Math.max(1, rect.height)) * TD_HEIGHT;
      const col = Math.floor(sx / TD_TILE);
      const row = Math.floor(sy / TD_TILE);
      if (col < 0 || col >= TD_COLS || row < 0 || row >= TD_ROWS) return null;
      return { col, row };
    };

    const onPointerDown = (ev: PointerEvent) => {
      const tile = getCanvasTile(ev);
      if (!tile) return;
      if (ev.button === 2) {
        handleGridClick(tile.col, tile.row, true);
        return;
      }
      mouseDown = true;
      mineHoldTimer = 0.24;
      handleGridClick(tile.col, tile.row, false);
    };
    const onPointerMove = (ev: PointerEvent) => {
      hoverTile = getCanvasTile(ev);
    };
    const onPointerUp = () => {
      mouseDown = false;
    };
    const onContextMenu = (ev: MouseEvent) => ev.preventDefault();

    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.target instanceof HTMLInputElement || ev.target instanceof HTMLTextAreaElement) return;
      const k = ev.key.toLowerCase();
      if (k === 'w') keys.w = true;
      if (k === 'a') keys.a = true;
      if (k === 's') keys.s = true;
      if (k === 'd') keys.d = true;
      if (ev.key === 'ArrowUp') {
        keys.up = true;
        ev.preventDefault();
      }
      if (ev.key === 'ArrowDown') {
        keys.down = true;
        ev.preventDefault();
      }
      if (ev.key === 'ArrowLeft') {
        keys.left = true;
        ev.preventDefault();
      }
      if (ev.key === 'ArrowRight') {
        keys.right = true;
        ev.preventDefault();
      }
      if (k >= '1' && k <= '9') {
        const idx = Number(k) - 1;
        selectedSlot = TD_HOTBAR_KEYS[idx];
        audio.redstoneClick();
        syncHud();
      }
      if (k === 'e' || k === 'f') {
        // Trigger nearest lever or open crafting table if close
        const pc = Math.floor(player.x / TD_TILE);
        const pr = Math.floor(player.y / TD_TILE);
        for (let r = Math.max(0, pr - 2); r <= Math.min(TD_ROWS - 1, pr + 2); r++) {
          for (let c = Math.max(0, pc - 2); c <= Math.min(TD_COLS - 1, pc + 2); c++) {
            if (grid[r][c] === 'lever') {
              leverState[r][c] = !leverState[r][c];
              triggerRedstoneAround(c, r, 5);
              return;
            }
            if (grid[r][c] === 'crafting_table') {
              workshopOpen = !workshopOpen;
              syncHud();
              return;
            }
          }
        }
      }
    };

    const onKeyUp = (ev: KeyboardEvent) => {
      const k = ev.key.toLowerCase();
      if (k === 'w') keys.w = false;
      if (k === 'a') keys.a = false;
      if (k === 's') keys.s = false;
      if (k === 'd') keys.d = false;
      if (ev.key === 'ArrowUp') keys.up = false;
      if (ev.key === 'ArrowDown') keys.down = false;
      if (ev.key === 'ArrowLeft') keys.left = false;
      if (ev.key === 'ArrowRight') keys.right = false;
    };

    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    canvas.addEventListener('contextmenu', onContextMenu);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    apiRef.current = {
      startMatch,
      selectItem: (key) => {
        selectedSlot = key;
        audio.redstoneClick();
        syncHud();
      },
      startWaveEarly: () => {
        if (phase === 'prep') {
          coinCount += 15;
          addFloat(player.x, player.y - 18, '+15g Vroege start!', '#fde047');
          startWave(1);
        } else if (phase === 'workshop') {
          coinCount += 15;
          addFloat(player.x, player.y - 18, '+15g Bonus!', '#fde047');
          startWave(wave + 1);
        }
      },
      craftItem: (key) => {
        const meta = TD_PLACEABLE_MAP[key];
        if (!meta || !canAfford(resources, meta.cost)) return;
        (Object.keys(meta.cost) as TdResourceKey[]).forEach((rk) => {
          resources[rk] -= meta.cost[rk] ?? 0;
        });
        inventory[key] = (inventory[key] ?? 0) + meta.amount;
        selectedSlot = key;
        audio.craftItem();
        addFloat(player.x, player.y - 16, `+${meta.amount} ${meta.shortLabel}`, '#4ade80');
        syncHud();
      },
      craftDiamondPickaxe: () => {
        if (hasDiamondPickaxe) return;
        if (resources.wood < 1 || resources.diamond < 2) return;
        resources.wood -= 1;
        resources.diamond -= 2;
        hasDiamondPickaxe = true;
        audio.craftItem();
        showBanner('💎 Diamanten Houweel gemaakt! (2x sneller mijnen!)', 3);
        syncHud();
      },
      buyOffer: (id) => {
        const offer = TD_SHOP_OFFERS.find((o) => o.id === id);
        if (!offer || coinCount < offer.price) return;
        if (offer.healBase && baseHp >= baseMaxHp) return;
        coinCount -= offer.price;
        if (offer.resource) {
          resources[offer.resource] += offer.amount;
        } else if (offer.placeable) {
          inventory[offer.placeable] = (inventory[offer.placeable] ?? 0) + offer.amount;
        } else if (offer.healBase) {
          baseHp = Math.min(baseMaxHp, baseHp + offer.healBase);
        }
        audio.buyItem();
        syncHud();
      },
      toggleMute: () => {
        audio.setMuted(!audio.isMuted());
        syncHud();
      },
      setWorkshopOpen: (open) => {
        workshopOpen = open;
        syncHud();
      },
      restart: () => startMatch(mapId, difficulty),
    };

    // Main loop
    let lastTs = performance.now();
    let rafId = 0;

    const update = (dt: number) => {
      worldTick += dt;
      if (bannerTimer > 0) bannerTimer = Math.max(0, bannerTimer - dt);
      if (screenShake > 0) screenShake = Math.max(0, screenShake - dt * 28);

      if (phase === 'menu' || phase === 'victory' || phase === 'gameover') return;

      // Hold-to-mine while dragging/holding on an ore
      if (mouseDown && hoverTile && isMineableOre(grid[hoverTile.row][hoverTile.col])) {
        mineHoldTimer -= dt;
        if (mineHoldTimer <= 0) {
          mineTile(hoverTile.col, hoverTile.row);
          mineHoldTimer = hasDiamondPickaxe ? 0.14 : 0.24;
        }
      }

      // Player movement
      if (!workshopOpen) {
        let mx = 0;
        let my = 0;
        if (keys.a || keys.left) mx -= 1;
        if (keys.d || keys.right) mx += 1;
        if (keys.w || keys.up) my -= 1;
        if (keys.s || keys.down) my += 1;
        if (mx !== 0 && my !== 0) {
          mx *= 0.7071;
          my *= 0.7071;
        }
        if (mx < 0) player.facing = -1;
        if (mx > 0) player.facing = 1;
        const pTile = grid[Math.floor(player.y / TD_TILE)]?.[Math.floor(player.x / TD_TILE)];
        const speed = pTile === 'water' ? 88 : 148;
        const nx = player.x + mx * speed * dt;
        const ny = player.y + my * speed * dt;
        const pr = 10;

        const canGo = (px: number, py: number) => {
          const corners = [
            [px - pr, py - pr],
            [px + pr, py - pr],
            [px - pr, py + pr],
            [px + pr, py + pr],
          ];
          return corners.every(([cx, cy]) => {
            const c = Math.floor(cx / TD_TILE);
            const r = Math.floor(cy / TD_TILE);
            if (c < 0 || c >= TD_COLS || r < 0 || r >= TD_ROWS) return false;
            return !isSolidForPlayer(grid[r][c]);
          });
        };
        if (canGo(nx, player.y)) player.x = nx;
        if (canGo(player.x, ny)) player.y = ny;

        if (pTile === 'lava' && player.hurtFlash <= 0) {
          player.hp -= 6;
          player.hurtFlash = 0.55;
          audio.playerHit();
          addFloat(player.x, player.y - 16, 'AU! LAVA!', '#fb923c');
        }
      }

      if (player.swingTimer > 0) player.swingTimer -= dt;
      if (player.hurtFlash > 0) player.hurtFlash -= dt;

      // Phase timers
      if (phase === 'prep') {
        prepTimer -= dt;
        if (prepTimer <= 0) {
          startWave(1);
        }
      } else if (phase === 'workshop') {
        workshopTimer -= dt;
        if (workshopTimer <= 0) {
          startWave(wave + 1);
        }
      }

      // Temporary flowing lava revert
      let lavaChanged = false;
      for (let i = tempLava.length - 1; i >= 0; i--) {
        tempLava[i].timer -= dt;
        if (tempLava[i].timer <= 0) {
          if (grid[tempLava[i].row][tempLava[i].col] === 'lava') {
            grid[tempLava[i].row][tempLava[i].col] = tempLava[i].prev;
            lavaChanged = true;
          }
          tempLava.splice(i, 1);
        }
      }
      if (lavaChanged) recomputeFlowField();

      // Trap cooldowns
      for (let r = 0; r < TD_ROWS; r++) {
        for (let c = 0; c < TD_COLS; c++) {
          if (spikeActive[r][c] > 0) spikeActive[r][c] -= dt;
          if (plateCooldown[r][c] > 0) plateCooldown[r][c] -= dt;
          if (boulderCooldown[r][c] > 0) boulderCooldown[r][c] -= dt;
          if (lavaCooldown[r][c] > 0) lavaCooldown[r][c] -= dt;
          if (dispenserCooldown[r][c] > 0) dispenserCooldown[r][c] -= dt;
        }
      }
      boulderDropFx = boulderDropFx.filter((b) => {
        b.timer -= dt;
        return b.timer > 0;
      });

      // Spawn enemies during wave
      if (phase === 'wave' && spawnQueue.length > 0) {
        spawnTimer -= dt;
        if (spawnTimer <= 0) {
          const kind = spawnQueue.shift()!;
          const sp = spawnPoints[Math.floor(Math.random() * spawnPoints.length)];
          const diff = TD_DIFFICULTY_META[difficulty];
          const scale = 1 + (wave - 1) * 0.22;
          const stats: Record<EnemyKind, { hp: number; speed: number; reward: number }> = {
            zombie: { hp: 48 * scale * diff.hpMult, speed: 46 * diff.speedMult, reward: 10 },
            creeper: { hp: 40 * scale * diff.hpMult, speed: 52 * diff.speedMult, reward: 14 },
            skeleton: { hp: 38 * scale * diff.hpMult, speed: 42 * diff.speedMult, reward: 14 },
            spider_jockey: { hp: 58 * scale * diff.hpMult, speed: 78 * diff.speedMult, reward: 22 },
          };
          const st = stats[kind];
          enemies.push({
            id: nextEnemyId++,
            kind,
            x: sp.col * TD_TILE + 16 + (Math.random() - 0.5) * 6,
            y: sp.row * TD_TILE + 16 + (Math.random() - 0.5) * 6,
            hp: st.hp,
            maxHp: st.hp,
            speed: st.speed,
            attackTimer: 0,
            shootTimer: 1.4 + Math.random(),
            hissTimer: 0,
            hitFlash: 0,
            burnTimer: 0,
            reward: st.reward,
          });
          spawnTimer = Math.max(0.45, 1.3 - wave * 0.08);
        }
      }

      // Automated Dispensers & Super-Dispensers
      if (phase === 'wave') {
        for (let r = 1; r < TD_ROWS - 1; r++) {
          for (let c = 1; c < TD_COLS - 1; c++) {
            const t = grid[r][c];
            if ((t !== 'dispenser' && t !== 'fire_dispenser') || dispenserCooldown[r][c] > 0) continue;
            const dx0 = c * TD_TILE + 16;
            const dy0 = r * TD_TILE + 16;
            const range = t === 'fire_dispenser' ? 235 : 190;
            let best: Enemy | null = null;
            let bestDist = range;
            for (const en of enemies) {
              const d = Math.hypot(en.x - dx0, en.y - dy0);
              if (d < bestDist) {
                bestDist = d;
                best = en;
              }
            }
            if (best) {
              const ang = Math.atan2(best.y - dy0, best.x - dx0);
              const spd = t === 'fire_dispenser' ? 250 : 300;
              projectiles.push({
                x: dx0,
                y: dy0,
                vx: Math.cos(ang) * spd,
                vy: Math.sin(ang) * spd,
                fromPlayerSide: true,
                kind: t === 'fire_dispenser' ? 'fireball' : 'arrow',
                dmg: t === 'fire_dispenser' ? 32 : 18,
                life: 1.5,
              });
              dispenserCooldown[r][c] = t === 'fire_dispenser' ? 0.95 : 0.72;
              if (t === 'fire_dispenser') audio.shootFireball();
              else audio.shootArrow();
            }
          }
        }
      }

      // Update enemies
      const bx = beacon.col * TD_TILE + 16;
      const by = beacon.row * TD_TILE + 16;
      for (const en of enemies) {
        if (en.hitFlash > 0) en.hitFlash -= dt;
        if (en.attackTimer > 0) en.attackTimer -= dt;
        if (en.shootTimer > 0) en.shootTimer -= dt;

        const ec = Math.max(0, Math.min(TD_COLS - 1, Math.floor(en.x / TD_TILE)));
        const er = Math.max(0, Math.min(TD_ROWS - 1, Math.floor(en.y / TD_TILE)));
        const curTile = grid[er][ec];

        // Elements: water slows, lava burns
        const waterMult = curTile === 'water' ? 0.45 : 1.0;
        if (curTile === 'lava') {
          en.burnTimer += dt;
          if (en.burnTimer >= 0.25) {
            en.burnTimer = 0;
            damageEnemy(en, 7, '#fb923c');
            spawnParticles(en.x, en.y, '#f97316', 2);
          }
        }
        // Pressure plate auto-triggers nearby Redstone traps
        if (curTile === 'pressure_plate' && plateCooldown[er][ec] <= 0) {
          plateCooldown[er][ec] = 2.6;
          triggerRedstoneAround(ec, er, 3.5);
        }
        // Active spikes deal tick damage
        if (curTile === 'spike_trap' && spikeActive[er][ec] > 0 && en.attackTimer <= 0) {
          damageEnemy(en, 12, '#e2e8f0');
          en.attackTimer = 0.4;
        }

        // Creeper hiss & explode near player or barricade
        if (en.kind === 'creeper') {
          const distP = Math.hypot(player.x - en.x, player.y - en.y);
          const distB = Math.hypot(bx - en.x, by - en.y);
          let nearWall = false;
          for (let dr = -1; dr <= 1; dr++) {
            for (let dc = -1; dc <= 1; dc++) {
              const t = grid[er + dr]?.[ec + dc];
              if (t === 'wood_wall' || t === 'stone_wall' || t === 'door_closed') nearWall = true;
            }
          }
          if (en.hissTimer > 0) {
            en.hissTimer -= dt;
            if (en.hissTimer <= 0) {
              en.hp = 0;
              explodeAt(en.x, en.y, 76, 38, true, false);
              continue;
            }
          } else if (distP < 42 || distB < 46 || (nearWall && flowField[er][ec] >= 9999)) {
            en.hissTimer = 1.05;
            audio.creeperHiss();
            addFloat(en.x, en.y - 14, 'SSSSS...!', '#fde047');
          }
        }

        // Skeleton & Spider Jockey ranged bow attacks
        if ((en.kind === 'skeleton' || en.kind === 'spider_jockey') && en.shootTimer <= 0) {
          const dp = Math.hypot(player.x - en.x, player.y - en.y);
          if (dp < 220) {
            const ang = Math.atan2(player.y - en.y, player.x - en.x);
            projectiles.push({
              x: en.x,
              y: en.y,
              vx: Math.cos(ang) * 185,
              vy: Math.sin(ang) * 185,
              fromPlayerSide: false,
              kind: 'arrow',
              dmg: en.kind === 'spider_jockey' ? 11 : 8,
              life: 1.8,
            });
            audio.shootArrow();
            en.shootTimer = en.kind === 'spider_jockey' ? 1.8 : 2.3;
          }
        }

        // Follow BFS flow field toward Beacon
        if (en.hissTimer <= 0) {
          let tx = bx;
          let ty = by;
          let bestVal = flowField[er][ec];
          const dirs = [
            [1, 0],
            [-1, 0],
            [0, 1],
            [0, -1],
          ];
          for (const [dc, dr] of dirs) {
            const nc = ec + dc;
            const nr = er + dr;
            if (nc < 0 || nc >= TD_COLS || nr < 0 || nr >= TD_ROWS) continue;
            if (flowField[nr][nc] < bestVal) {
              bestVal = flowField[nr][nc];
              tx = nc * TD_TILE + 16;
              ty = nr * TD_TILE + 16;
            }
          }

          if (flowField[er][ec] >= 9999) {
            // Path blocked — move straight toward beacon and chew any blocking wall
            const ang = Math.atan2(by - en.y, bx - en.x);
            const nx = en.x + Math.cos(ang) * en.speed * waterMult * dt;
            const ny = en.y + Math.sin(ang) * en.speed * waterMult * dt;
            const nc = Math.floor(nx / TD_TILE);
            const nr = Math.floor(ny / TD_TILE);
            const block = grid[nr]?.[nc];
            if (block && !isWalkableForEnemy(block)) {
              if (en.attackTimer <= 0 && (block === 'wood_wall' || block === 'stone_wall' || block === 'obsidian_wall' || block === 'door_closed')) {
                tileHp[nr][nc] -= en.kind === 'spider_jockey' ? 20 : 14;
                en.attackTimer = 0.75;
                spawnParticles(nc * TD_TILE + 16, nr * TD_TILE + 16, '#cbd5e1', 3);
                if (tileHp[nr][nc] <= 0) {
                  grid[nr][nc] = 'empty';
                  audio.blockBreak();
                  recomputeFlowField();
                }
              }
            } else {
              en.x = nx;
              en.y = ny;
            }
          } else {
            const dx = tx - en.x;
            const dy = ty - en.y;
            const len = Math.hypot(dx, dy) || 1;
            en.x += (dx / len) * en.speed * waterMult * dt;
            en.y += (dy / len) * en.speed * waterMult * dt;
          }
        }

        // Melee hit on player
        if (Math.hypot(player.x - en.x, player.y - en.y) < 22 && player.hurtFlash <= 0) {
          player.hp -= en.kind === 'spider_jockey' ? 12 : 8;
          player.hurtFlash = 0.65;
          audio.playerHit();
          addFloat(player.x, player.y - 16, `-${en.kind === 'spider_jockey' ? 12 : 8}`, '#f87171');
        }

        // Reached base beacon
        if (Math.hypot(bx - en.x, by - en.y) < 24) {
          const hit = en.kind === 'creeper' ? 18 : en.kind === 'spider_jockey' ? 14 : 10;
          baseHp -= hit;
          en.hp = 0;
          audio.baseHit();
          screenShake = Math.max(screenShake, 8);
          addFloat(bx, by - 18, `-${hit} BASIS`, '#ef4444');
        }
      }
      enemies = enemies.filter((e) => e.hp > 0);

      // Projectiles
      for (const p of projectiles) {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.life -= dt;
        if (p.x < 0 || p.x > TD_WIDTH || p.y < 0 || p.y > TD_HEIGHT) {
          p.life = 0;
          continue;
        }
        const pc = Math.floor(p.x / TD_TILE);
        const pr = Math.floor(p.y / TD_TILE);
        if (grid[pr]?.[pc] === 'rock') {
          p.life = 0;
          continue;
        }
        if (p.fromPlayerSide) {
          for (const en of enemies) {
            if (Math.hypot(en.x - p.x, en.y - p.y) < 16) {
              if (p.kind === 'fireball') {
                explodeAt(p.x, p.y, 48, p.dmg, false, true);
              } else {
                damageEnemy(en, p.dmg);
              }
              p.life = 0;
              break;
            }
          }
        } else {
          if (Math.hypot(player.x - p.x, player.y - p.y) < 14 && player.hurtFlash <= 0) {
            player.hp -= p.dmg;
            player.hurtFlash = 0.5;
            audio.playerHit();
            addFloat(player.x, player.y - 16, `-${p.dmg}`, '#f87171');
            p.life = 0;
          }
        }
      }
      projectiles = projectiles.filter((p) => p.life > 0);
      enemies = enemies.filter((e) => e.hp > 0);

      // Coin pickups (auto-collect when player is near or after brief settle)
      for (let i = coins.length - 1; i >= 0; i--) {
        const c = coins[i];
        c.life -= dt;
        if (Math.hypot(player.x - c.x, player.y - c.y) < 56 || c.life < 12.6) {
          coinCount += c.value;
          audio.coinPickup();
          coins.splice(i, 1);
        }
      }

      // FX updates
      particles = particles.filter((pt) => {
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.life -= dt;
        return pt.life > 0;
      });
      floats = floats.filter((fl) => {
        fl.y -= 28 * dt;
        fl.life -= dt;
        return fl.life > 0;
      });
      beams = beams.filter((b) => {
        b.life -= dt;
        return b.life > 0;
      });

      // Check defeat
      if (baseHp <= 0 || player.hp <= 0) {
        phase = 'gameover';
        workshopOpen = false;
        audio.gameOver();
        syncHud();
        return;
      }

      // Check wave clear -> Workshop Intermission or Victory
      if (phase === 'wave' && spawnQueue.length === 0 && enemies.length === 0) {
        if (wave >= maxWaves) {
          phase = 'victory';
          workshopOpen = false;
          audio.victory();
          score += Math.round(baseHp * 5 + coinCount * 2);
          if (!victoryNotified) {
            victoryNotified = true;
            onVictoryRef.current(score);
          }
          syncHud();
          return;
        }
        phase = 'workshop';
        workshopTimer = 60;
        workshopOpen = true;
        coinCount += 35 + wave * 10;
        score += 120 * wave;
        audio.waveClear();
        showBanner(`🎉 Golf ${wave} gehaald! Werkplaats open (60s)`, 3.5);
        syncHud();
      }

      hudSyncAcc += dt;
      if (hudSyncAcc >= 0.14) {
        hudSyncAcc = 0;
        syncHud();
      }
    };

    const draw = () => {
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      if (screenShake > 0.2) {
        ctx.translate(
          (Math.random() - 0.5) * screenShake,
          (Math.random() - 0.5) * screenShake,
        );
      }

      const gImg = getTdSprite(groundSprite);
      for (let r = 0; r < TD_ROWS; r++) {
        for (let c = 0; c < TD_COLS; c++) {
          const x = c * TD_TILE;
          const y = r * TD_TILE;
          ctx.drawImage(gImg, x, y, TD_TILE, TD_TILE);

          const t = grid[r][c];
          if (t === 'empty') continue;

          if (t === 'lever') {
            ctx.drawImage(
              getTdSprite(leverState[r]?.[c] ? 'lever_on' : 'lever_off'),
              x,
              y,
              TD_TILE,
              TD_TILE,
            );
          } else if (t === 'spike_trap') {
            ctx.drawImage(
              getTdSprite((spikeActive[r]?.[c] ?? 0) > 0 ? 'spike_trap_active' : 'spike_trap'),
              x,
              y,
              TD_TILE,
              TD_TILE,
            );
          } else if (t === 'water' || t === 'lava') {
            ctx.drawImage(getTdSprite(t), x, y, TD_TILE, TD_TILE);
            const shimmer = (Math.sin(worldTick * 4 + c * 0.9 + r * 0.7) + 1) * 0.08;
            ctx.fillStyle =
              t === 'water'
                ? `rgba(191,219,254,${shimmer.toFixed(2)})`
                : `rgba(254,240,138,${(shimmer + 0.05).toFixed(2)})`;
            ctx.fillRect(x, y, TD_TILE, TD_TILE);
          } else if (t === 'spawn' || t === 'beacon') {
            ctx.drawImage(getTdSprite(t), x, y, TD_TILE, TD_TILE);
            const pulse = 0.14 + Math.sin(worldTick * 5) * 0.09;
            ctx.fillStyle =
              t === 'beacon'
                ? `rgba(34,211,238,${pulse.toFixed(2)})`
                : `rgba(192,132,252,${pulse.toFixed(2)})`;
            ctx.fillRect(x - 2, y - 2, TD_TILE + 4, TD_TILE + 4);
          } else {
            ctx.drawImage(getTdSprite(t), x, y, TD_TILE, TD_TILE);
          }

          // Mining crack progress bar
          const mp = mineProgress[r]?.[c] ?? 0;
          if (mp > 0) {
            const pct = Math.min(
              1,
              mp / (t === 'diamond_ore' ? 120 : t === 'iron_ore' || t === 'redstone_ore' ? 80 : 50),
            );
            ctx.fillStyle = 'rgba(0,0,0,0.65)';
            ctx.fillRect(x + 3, y + 25, 26, 5);
            ctx.fillStyle = '#fde047';
            ctx.fillRect(x + 4, y + 26, 24 * pct, 3);
          }
        }
      }

      // Crushing boulder drop FX
      for (const b of boulderDropFx) {
        const bx = b.col * TD_TILE + 16;
        const by = b.row * TD_TILE + 16;
        const rad = TD_TILE * 1.9 * (1 - b.timer * 0.6);
        ctx.fillStyle = `rgba(148,163,184,${Math.min(0.65, b.timer * 1.4).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(bx, by, rad, 0, Math.PI * 2);
        ctx.fill();
      }

      // Redstone signal beams
      for (const b of beams) {
        ctx.strokeStyle = `rgba(239,68,68,${(b.life * 2).toFixed(2)})`;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(b.x1, b.y1);
        ctx.lineTo(b.x2, b.y2);
        ctx.stroke();
      }

      // Hover tile preview
      if (hoverTile && (phase === 'prep' || phase === 'wave' || phase === 'workshop')) {
        const hx = hoverTile.col * TD_TILE;
        const hy = hoverTile.row * TD_TILE;
        const ht = grid[hoverTile.row][hoverTile.col];
        const inRange = Math.hypot(hx + 16 - player.x, hy + 16 - player.y) <= TD_TILE * 5.8;
        ctx.strokeStyle = isMineableOre(ht)
          ? inRange
            ? '#fde047'
            : '#f87171'
          : ht === 'empty'
            ? '#4ade80'
            : '#38bdf8';
        ctx.lineWidth = 2;
        ctx.strokeRect(hx + 1, hy + 1, TD_TILE - 2, TD_TILE - 2);
      }

      // Coin pickups
      const coinImg = getTdSprite('coin');
      for (const c of coins) {
        const bob = Math.sin(worldTick * 7 + c.x) * 2;
        ctx.drawImage(coinImg, Math.floor(c.x - 8), Math.floor(c.y - 8 + bob), 16, 16);
      }

      // Enemies
      for (const en of enemies) {
        const spr =
          en.kind === 'creeper' && en.hissTimer > 0 && Math.floor(worldTick * 14) % 2 === 0
            ? 'creeper_flash'
            : en.kind;
        const img = getTdSprite(spr);
        const size = en.kind === 'spider_jockey' ? 34 : 30;
        ctx.drawImage(img, Math.floor(en.x - size / 2), Math.floor(en.y - size / 2), size, size);
        if (en.hitFlash > 0) {
          ctx.fillStyle = 'rgba(255,255,255,0.55)';
          ctx.fillRect(en.x - 10, en.y - 12, 20, 24);
        }
        // Mini HP bar
        if (en.hp < en.maxHp) {
          ctx.fillStyle = 'rgba(0,0,0,0.7)';
          ctx.fillRect(en.x - 12, en.y - 20, 24, 4);
          ctx.fillStyle = '#ef4444';
          ctx.fillRect(en.x - 11, en.y - 19, Math.max(0, 22 * (en.hp / en.maxHp)), 2);
        }
      }

      // Player character + Pickaxe
      const pImg = getTdSprite('player');
      ctx.save();
      ctx.translate(Math.floor(player.x), Math.floor(player.y));
      if (player.facing < 0) ctx.scale(-1, 1);
      ctx.drawImage(pImg, -15, -16, 30, 30);
      if (player.swingTimer > 0 || hasDiamondPickaxe) {
        const pk = getTdSprite('diamond_pickaxe');
        ctx.save();
        ctx.translate(9, -2);
        ctx.rotate(player.swingTimer > 0 ? Math.sin(player.swingTimer * 28) * 1.1 : 0.2);
        ctx.drawImage(pk, -4, -12, 16, 16);
        ctx.restore();
      }
      ctx.restore();

      if (player.hurtFlash > 0) {
        ctx.fillStyle = 'rgba(239,68,68,0.35)';
        ctx.fillRect(player.x - 14, player.y - 16, 28, 30);
      }

      // Projectiles
      for (const p of projectiles) {
        if (p.kind === 'fireball') {
          ctx.fillStyle = '#f97316';
          ctx.beginPath();
          ctx.arc(p.x, p.y, 6, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#fde047';
          ctx.beginPath();
          ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
          ctx.fill();
        } else {
          const ang = Math.atan2(p.vy, p.vx);
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(ang);
          ctx.fillStyle = p.fromPlayerSide ? '#fef08a' : '#f8fafc';
          ctx.fillRect(-7, -1.5, 14, 3);
          ctx.fillStyle = p.fromPlayerSide ? '#ef4444' : '#cbd5e1';
          ctx.fillRect(4, -2.5, 4, 5);
          ctx.restore();
        }
      }

      // Particles
      for (const pt of particles) {
        ctx.fillStyle = pt.color;
        ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
      }

      // Floating texts
      ctx.font = 'bold 12px monospace';
      ctx.textAlign = 'center';
      for (const fl of floats) {
        ctx.globalAlpha = Math.min(1, fl.life * 1.4);
        ctx.fillStyle = '#000';
        ctx.fillText(fl.text, fl.x + 1, fl.y + 1);
        ctx.fillStyle = fl.color;
        ctx.fillText(fl.text, fl.x, fl.y);
      }
      ctx.globalAlpha = 1;
      ctx.restore();
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      update(dt);
      draw();
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('contextmenu', onContextMenu);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  const activeMeta = TD_PLACEABLE_MAP[hud.selectedSlot];

  return (
    <div className="fixed inset-0 z-40 flex flex-col bg-[#0f172a] text-white select-none overflow-hidden">
      {/* Top HUD Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b-[3px] border-[#334155] bg-[#111827] px-3 py-1.5 text-xs font-black sm:text-sm">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded border-2 border-[#22c55e] bg-[#14532d] px-2 py-0.5 text-[#bbf7d0]">
            W5 · {TD_MAP_META[hud.mapId].name}
          </span>
          <span className="rounded border border-[#475569] bg-[#1e293b] px-2 py-0.5 text-[#fde047] tabular-nums">
            Golf {hud.wave}/{hud.maxWaves}
          </span>
          {hud.phase === 'prep' && (
            <span className="rounded border border-[#38bdf8] bg-[#0c4a6e] px-2 py-0.5 text-[#e0f2fe] tabular-nums">
              ⏱ Bouwtijd: {hud.timerSec}s
            </span>
          )}
          {hud.phase === 'workshop' && (
            <span className="rounded border border-[#facc15] bg-[#78350f] px-2 py-0.5 text-[#fef08a] tabular-nums">
              🛠 Werkplaats: {hud.timerSec}s
            </span>
          )}
          {hud.phase === 'wave' && (
            <span className="rounded border border-[#ef4444] bg-[#7f1d1d] px-2 py-0.5 text-[#fecaca] tabular-nums">
              👾 Vijanden: {hud.enemiesLeft}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 tabular-nums">
          <span className="rounded bg-[#1e293b] px-2 py-0.5 text-[#22d3ee]" title="Basis HP">
            🔷 {hud.baseHp}%
          </span>
          <span className="rounded bg-[#1e293b] px-2 py-0.5 text-[#f87171]" title="Jouw HP">
            ❤️ {hud.playerHp}%
          </span>
          <span className="rounded bg-[#1e293b] px-2 py-0.5 text-[#fde047]">
            🪙 {hud.coins}
          </span>
          {hud.hasDiamondPickaxe && (
            <span className="rounded border border-[#22d3ee] bg-[#083344] px-2 py-0.5 text-[#a5f3fc]">
              ⛏ Diamant
            </span>
          )}
          {(hud.phase === 'prep' || hud.phase === 'workshop') && (
            <button
              type="button"
              onClick={() => apiRef.current?.startWaveEarly()}
              className="cursor-pointer rounded border-2 border-[#4ade80] bg-[#16a34a] px-2.5 py-0.5 text-white hover:bg-[#15803d]"
            >
              ▶ Start Golf {hud.phase === 'prep' ? 1 : hud.wave + 1}
            </button>
          )}
          {(hud.phase === 'prep' || hud.phase === 'workshop' || hud.phase === 'wave') && (
            <button
              type="button"
              onClick={() => apiRef.current?.setWorkshopOpen(!hud.workshopOpen)}
              className="cursor-pointer rounded border-2 border-[#facc15] bg-[#b45309] px-2.5 py-0.5 text-white hover:bg-[#92400e]"
            >
              🛠 Werkplaats
            </button>
          )}
          <button
            type="button"
            onClick={() => apiRef.current?.toggleMute()}
            className="cursor-pointer rounded border-2 border-[#475569] bg-[#334155] px-2 py-0.5 hover:bg-[#475569]"
            aria-label="Geluid aan of uit"
          >
            {hud.muted ? '🔇' : '🔊'}
          </button>
          <button
            type="button"
            onClick={onBackToMenu}
            className="cursor-pointer rounded border-2 border-[#475569] bg-[#334155] px-2 py-0.5 hover:bg-[#475569]"
          >
            🏠 Menu
          </button>
        </div>
      </div>

      {/* Resource Strip */}
      <div className="flex flex-wrap items-center justify-center gap-3 border-b-2 border-[#1e293b] bg-[#0b1220] px-3 py-1 text-[11px] font-bold sm:text-xs">
        <span className="flex items-center gap-1 text-[#86efac]">
          <SpriteIcon sprite="wood_tree" size={16} /> Hout: <strong>{hud.resources.wood}</strong>
        </span>
        <span className="flex items-center gap-1 text-[#cbd5e1]">
          <SpriteIcon sprite="stone_ore" size={16} /> Steen: <strong>{hud.resources.stone}</strong>
        </span>
        <span className="flex items-center gap-1 text-[#fde68a]">
          <SpriteIcon sprite="iron_ore" size={16} /> IJzer: <strong>{hud.resources.iron}</strong>
        </span>
        <span className="flex items-center gap-1 text-[#fca5a5]">
          <SpriteIcon sprite="redstone_ore" size={16} /> Redstone: <strong>{hud.resources.redstone}</strong>
        </span>
        <span className="flex items-center gap-1 text-[#67e8f9]">
          <SpriteIcon sprite="diamond_ore" size={16} /> Diamant: <strong>{hud.resources.diamond}</strong>
        </span>
        <span className="hidden text-slate-400 md:inline">
          · WASD/Pijlen: lopen · Klik erts: mijnen · Klik leeg vak: plaatsen · Rechterklik: opruimen
        </span>
      </div>

      {/* Canvas Arena */}
      <div className="relative flex flex-1 items-center justify-center overflow-hidden bg-[#020617] p-1 sm:p-2">
        <canvas
          ref={canvasRef}
          width={TD_WIDTH}
          height={TD_HEIGHT}
          className="max-h-full max-w-full cursor-crosshair border-[3px] border-[#334155] shadow-2xl"
          style={{
            aspectRatio: `${TD_WIDTH} / ${TD_HEIGHT}`,
            imageRendering: 'pixelated',
          }}
        />

        {hud.banner && (
          <div className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 rounded-md border-[3px] border-[#fde047] bg-[#111827]/95 px-4 py-1.5 text-center text-xs font-black text-[#fde047] shadow-lg sm:text-sm">
            {hud.banner}
          </div>
        )}

        {/* Start / Setup Screen */}
        {hud.phase === 'menu' && (
          <div className="absolute inset-0 flex items-center justify-center bg-slate-950/85 p-3">
            <div className="max-h-[92vh] w-full max-w-[620px] overflow-y-auto rounded-lg border-4 border-[#15803d] bg-[#1e293b] p-5 text-center shadow-2xl">
              <div className="mb-1 text-xs font-black uppercase tracking-widest text-[#4ade80]">
                Wereld 5 · Tower Defense &amp; Survival
              </div>
              <h2 className="mb-3 text-2xl font-black text-[#fde047] sm:text-3xl">
                BLOKKENBURCHT TD
              </h2>
              <p className="mb-4 text-xs font-bold leading-relaxed text-slate-200 sm:text-sm">
                Welkom <strong>{playerName}</strong>! Mijn hout, steen, ijzer, redstone &amp; diamanten, bouw muren, Dispensers en Redstone-vallen, en bescherm de Basis-Baken tegen Zombies, Creepers, Skeletons &amp; Spider Jockeys!
              </p>

              <div className="mb-3 text-left">
                <div className="mb-1.5 text-xs font-black uppercase text-slate-300">
                  Kies kaart:
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {(['plains', 'canyon', 'nether'] as TdMapId[]).map((id) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setMenuMap(id)}
                      className={`cursor-pointer rounded border-[3px] p-2.5 text-left transition-all ${
                        menuMap === id
                          ? 'border-[#fde047] bg-[#0f172a] shadow-[0_3px_0_#ca8a04]'
                          : 'border-[#475569] bg-[#334155] opacity-85 hover:opacity-100'
                      }`}
                    >
                      <div className="flex items-center gap-2 text-xs font-black text-white">
                        <SpriteIcon sprite={TD_MAP_META[id].ground} size={22} />
                        <span>{TD_MAP_META[id].name}</span>
                      </div>
                      <div className="mt-1 text-[11px] font-bold text-slate-300">
                        {TD_MAP_META[id].sub}
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="mb-4 text-left">
                <div className="mb-1.5 text-xs font-black uppercase text-slate-300">
                  Kies moeilijkheidsgraad:
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {(['easy', 'normal', 'hard'] as TdDifficulty[]).map((d) => {
                    const cfg = TD_DIFFICULTY_META[d];
                    return (
                      <button
                        key={d}
                        type="button"
                        onClick={() => setMenuDiff(d)}
                        className={`cursor-pointer rounded border-[3px] px-2 py-2 text-center text-xs font-black transition-all ${
                          menuDiff === d
                            ? 'border-[#fde047] bg-[#0f172a] text-[#fde047]'
                            : 'border-[#475569] bg-[#334155] text-white opacity-85 hover:opacity-100'
                        }`}
                      >
                        <div>{cfg.name}</div>
                        <div className="mt-0.5 text-[10px] font-bold text-slate-300">
                          {cfg.maxWaves} golven · {cfg.prepSeconds}s bouw
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-wrap justify-center gap-3">
                <button
                  type="button"
                  onClick={() => apiRef.current?.startMatch(menuMap, menuDiff)}
                  className="cursor-pointer rounded-lg border-4 border-b-[7px] border-[#14532d] bg-gradient-to-b from-[#4ade80] to-[#16a34a] px-7 py-3 text-lg font-black text-white hover:brightness-105"
                >
                  ▶ START VERDEDIGING
                </button>
                <button
                  type="button"
                  onClick={onBackToMenu}
                  className="cursor-pointer rounded-lg border-4 border-b-[7px] border-[#0f172a] bg-[#475569] px-5 py-3 text-lg font-black text-white hover:bg-[#64748b]"
                >
                  🏠 TERUG
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Workshop / Crafting Table / Shop Intermission Modal */}
        {hud.workshopOpen && (hud.phase === 'prep' || hud.phase === 'wave' || hud.phase === 'workshop') && (
          <div className="absolute inset-0 flex items-center justify-center bg-slate-950/80 p-3">
            <div className="max-h-[90vh] w-full max-w-[760px] overflow-y-auto rounded-lg border-4 border-[#b45309] bg-[#1e293b] p-4 shadow-2xl">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#334155] pb-2">
                <div>
                  <h3 className="text-lg font-black text-[#fde047]">
                    {hud.phase === 'workshop'
                      ? `🛠 WERKPLAATS TUSSENPAUZE (${hud.timerSec}s)`
                      : '🛠 WERKBANK & WINKEL'}
                  </h3>
                  <div className="text-xs font-bold text-slate-300">
                    Munten: <strong className="text-[#fde047]">{hud.coins}</strong> ·
                    Hout {hud.resources.wood} · Steen {hud.resources.stone} · IJzer {hud.resources.iron} · Redstone {hud.resources.redstone} · Diamant {hud.resources.diamond}
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  {hud.phase === 'workshop' && (
                    <button
                      type="button"
                      onClick={() => apiRef.current?.startWaveEarly()}
                      className="cursor-pointer rounded border-2 border-[#4ade80] bg-[#16a34a] px-3 py-1.5 text-xs font-black text-white hover:bg-[#15803d]"
                    >
                      ▶ Start Golf {hud.wave + 1} Vroeger
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => apiRef.current?.setWorkshopOpen(false)}
                    className="cursor-pointer rounded border-2 border-[#64748b] bg-[#334155] px-3 py-1.5 text-xs font-black text-white hover:bg-[#475569]"
                  >
                    ✕ Sluit (Bouw op kaart)
                  </button>
                </div>
              </div>

              <div className="mb-3 flex gap-2">
                <button
                  type="button"
                  onClick={() => setWorkshopTab('craft')}
                  className={`cursor-pointer rounded border-2 px-4 py-1.5 text-xs font-black ${
                    workshopTab === 'craft'
                      ? 'border-[#fde047] bg-[#b45309] text-white'
                      : 'border-[#475569] bg-[#0f172a] text-slate-300'
                  }`}
                >
                  ⚒ Werkbank (Craften)
                </button>
                <button
                  type="button"
                  onClick={() => setWorkshopTab('shop')}
                  className={`cursor-pointer rounded border-2 px-4 py-1.5 text-xs font-black ${
                    workshopTab === 'shop'
                      ? 'border-[#fde047] bg-[#0284c7] text-white'
                      : 'border-[#475569] bg-[#0f172a] text-slate-300'
                  }`}
                >
                  🪙 Winkel (Grondstoffen kopen)
                </button>
              </div>

              {workshopTab === 'craft' ? (
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {/* Diamond Pickaxe upgrade card */}
                  <div className="flex flex-col justify-between rounded border-2 border-[#22d3ee] bg-[#083344] p-2.5">
                    <div>
                      <div className="flex items-center gap-2 text-xs font-black text-[#a5f3fc]">
                        <SpriteIcon sprite="diamond_pickaxe" size={28} />
                        <span>Diamanten Houweel</span>
                      </div>
                      <p className="mt-1 text-[11px] font-bold text-slate-200">
                        Mijnt alle ertsblokken &amp; bomen 2x sneller!
                      </p>
                      <div className="mt-1 text-[10px] font-bold text-[#fde047]">
                        Kost: 1 Hout · 2 Diamant
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={hud.hasDiamondPickaxe || hud.resources.wood < 1 || hud.resources.diamond < 2}
                      onClick={() => apiRef.current?.craftDiamondPickaxe()}
                      className={`mt-2 rounded border-2 px-2 py-1 text-xs font-black ${
                        hud.hasDiamondPickaxe
                          ? 'cursor-default border-[#22c55e] bg-[#14532d] text-[#bbf7d0]'
                          : hud.resources.wood >= 1 && hud.resources.diamond >= 2
                            ? 'cursor-pointer border-[#67e8f9] bg-[#0891b2] text-white hover:bg-[#0e7490]'
                            : 'cursor-not-allowed border-[#334155] bg-[#1e293b] text-slate-500'
                      }`}
                    >
                      {hud.hasDiamondPickaxe ? '✓ Gemaakt' : 'Maak Houweel'}
                    </button>
                  </div>

                  {TD_ALL_PLACEABLES.map((item) => {
                    const affordable = canAfford(hud.resources, item.cost);
                    const costStr = (Object.keys(item.cost) as TdResourceKey[])
                      .map((k) => {
                        const label =
                          k === 'wood'
                            ? 'Hout'
                            : k === 'stone'
                              ? 'Steen'
                              : k === 'iron'
                                ? 'IJzer'
                                : k === 'redstone'
                                  ? 'Redstone'
                                  : 'Diamant';
                        return `${item.cost[k]} ${label}`;
                      })
                      .join(' · ');
                    return (
                      <div
                        key={item.key}
                        className="flex flex-col justify-between rounded border-2 border-[#475569] bg-[#0f172a] p-2.5"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2 text-xs font-black text-white">
                            <span className="flex items-center gap-2">
                              <SpriteIcon sprite={item.sprite} size={26} />
                              <span>{item.label}</span>
                            </span>
                            <span className="rounded bg-[#1e293b] px-1.5 py-0.5 text-[10px] text-[#fde047]">
                              +{item.amount}
                            </span>
                          </div>
                          <p className="mt-1 text-[11px] font-bold text-slate-300">{item.desc}</p>
                          <div className="mt-1 text-[10px] font-bold text-[#93c5fd]">Kost: {costStr}</div>
                        </div>
                        <button
                          type="button"
                          disabled={!affordable}
                          onClick={() => apiRef.current?.craftItem(item.key)}
                          className={`mt-2 rounded border-2 px-2 py-1 text-xs font-black ${
                            affordable
                              ? 'cursor-pointer border-[#4ade80] bg-[#16a34a] text-white hover:bg-[#15803d]'
                              : 'cursor-not-allowed border-[#334155] bg-[#1e293b] text-slate-500'
                          }`}
                        >
                          Craft ({hud.inventory[item.key] ?? 0} in bezit)
                        </button>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
                  {TD_SHOP_OFFERS.map((offer) => {
                    const canBuy = hud.coins >= offer.price && (!offer.healBase || hud.baseHp < hud.baseMaxHp);
                    return (
                      <div
                        key={offer.id}
                        className="flex flex-col items-center justify-between rounded border-2 border-[#475569] bg-[#0f172a] p-3 text-center"
                      >
                        <SpriteIcon sprite={offer.sprite} size={32} />
                        <div className="mt-1.5 text-xs font-black text-white">{offer.label}</div>
                        <div className="mt-0.5 text-[11px] font-black text-[#fde047]">
                          🪙 {offer.price} munten
                        </div>
                        <button
                          type="button"
                          disabled={!canBuy}
                          onClick={() => apiRef.current?.buyOffer(offer.id)}
                          className={`mt-2 w-full rounded border-2 px-2 py-1 text-xs font-black ${
                            canBuy
                              ? 'cursor-pointer border-[#38bdf8] bg-[#0284c7] text-white hover:bg-[#0369a1]'
                              : 'cursor-not-allowed border-[#334155] bg-[#1e293b] text-slate-500'
                          }`}
                        >
                          Koop
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Victory / Game Over Overlays */}
        {(hud.phase === 'victory' || hud.phase === 'gameover') && (
          <div className="absolute inset-0 flex items-center justify-center bg-slate-950/85 p-4">
            <div className="w-full max-w-[460px] rounded-lg border-4 border-[#fde047] bg-[#1e293b] p-6 text-center shadow-2xl">
              <h2
                className={`mb-2 text-3xl font-black ${
                  hud.phase === 'victory' ? 'text-[#4ade80]' : 'text-[#f87171]'
                }`}
              >
                {hud.phase === 'victory' ? '🏆 WERELD 5 GEHAALD!' : '💀 BASIS GEVALLEN'}
              </h2>
              <p className="mb-3 text-sm font-bold text-slate-200">
                {hud.phase === 'victory'
                  ? `Alle ${hud.maxWaves} golven op ${TD_MAP_META[hud.mapId].name} overleefd! Score: ${hud.score}`
                  : `Je haalde Golf ${hud.wave}/${hud.maxWaves}. Score: ${hud.score}`}
              </p>
              {hud.phase === 'victory' && (
                <div className="mb-4 rounded border-2 border-[#22d3ee] bg-[#083344] p-2.5 text-xs font-black text-[#a5f3fc]">
                  🔑 MEESTER-CODE VOOR ALLE 5 WERELDEN:{' '}
                  <span className="ml-1 rounded bg-white px-2 py-0.5 font-mono text-[#0f172a]">
                    MAND-99
                  </span>
                </div>
              )}
              <div className="flex flex-wrap justify-center gap-3">
                <button
                  type="button"
                  onClick={() => apiRef.current?.restart()}
                  className="cursor-pointer rounded-lg border-4 border-b-[6px] border-[#14532d] bg-[#16a34a] px-5 py-2.5 text-base font-black text-white hover:bg-[#15803d]"
                >
                  ↻ OPNIEUW
                </button>
                <button
                  type="button"
                  onClick={onBackToMenu}
                  className="cursor-pointer rounded-lg border-4 border-b-[6px] border-[#0f172a] bg-[#475569] px-5 py-2.5 text-base font-black text-white hover:bg-[#64748b]"
                >
                  🏠 KEUZEMENU
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Visual Hotbar (Slots 1–9) + Extra Redstone Traps */}
      <div className="border-t-[3px] border-[#334155] bg-[#111827] px-2 py-1.5">
        <div className="mx-auto flex max-w-[960px] flex-wrap items-center justify-center gap-1">
          {TD_HOTBAR_KEYS.map((key, idx) => {
            const meta = TD_PLACEABLE_MAP[key];
            const active = hud.selectedSlot === key;
            const count = hud.inventory[key] ?? 0;
            return (
              <button
                key={key}
                type="button"
                onClick={() => apiRef.current?.selectItem(key)}
                title={`${meta.label}: ${meta.desc}`}
                className={`relative flex h-12 w-12 cursor-pointer flex-col items-center justify-center rounded border-[3px] transition-all sm:h-14 sm:w-14 ${
                  active
                    ? 'scale-105 border-[#fde047] bg-[#1e3a8a] shadow-[0_0_12px_rgba(250,204,21,0.75)]'
                    : 'border-[#475569] bg-[#1e293b] hover:border-[#94a3b8]'
                } ${count === 0 ? 'opacity-50' : ''}`}
              >
                <span className="absolute top-0.5 left-1 text-[9px] font-black text-slate-300">
                  {idx + 1}
                </span>
                <SpriteIcon sprite={meta.sprite} size={24} />
                <span className="mt-0.5 text-[9px] font-black text-[#fde047] tabular-nums">
                  {count}
                </span>
              </button>
            );
          })}

          <div className="mx-1 hidden h-10 w-0.5 bg-[#334155] sm:block" />

          {TD_EXTRA_KEYS.map((key) => {
            const meta = TD_PLACEABLE_MAP[key];
            const active = hud.selectedSlot === key;
            const count = hud.inventory[key] ?? 0;
            return (
              <button
                key={key}
                type="button"
                onClick={() => apiRef.current?.selectItem(key)}
                title={`${meta.label}: ${meta.desc}`}
                className={`relative flex h-12 w-11 cursor-pointer flex-col items-center justify-center rounded border-2 transition-all sm:h-14 sm:w-12 ${
                  active
                    ? 'scale-105 border-[#f97316] bg-[#7c2d12] shadow-[0_0_10px_rgba(249,115,22,0.7)]'
                    : 'border-[#475569] bg-[#0f172a] hover:border-[#94a3b8]'
                } ${count === 0 ? 'opacity-50' : ''}`}
              >
                <SpriteIcon sprite={meta.sprite} size={22} />
                <span className="mt-0.5 text-[9px] font-black text-[#fed7aa] tabular-nums">
                  {count}
                </span>
              </button>
            );
          })}
        </div>
        {activeMeta && hud.phase !== 'menu' && (
          <div className="mt-1 text-center text-[10px] font-bold text-slate-300 sm:text-[11px]">
            Geselecteerd: <strong className="text-[#fde047]">{activeMeta.label}</strong> — {activeMeta.desc}
          </div>
        )}
      </div>
    </div>
  );
};
