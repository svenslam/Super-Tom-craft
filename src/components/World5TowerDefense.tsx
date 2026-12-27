import React, { useEffect, useRef, useState } from 'react';
import {
  TD_ALL_PLACEABLES,
  TD_COLS,
  TD_DIFFICULTY_META,
  TD_DISPENSER_LEVELS,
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
  drawCozyHouseCompound,
  generateTdMap,
  getTdSprite,
  isMineableOre,
  isPlayerPlaced,
  isWalkableForEnemy,
} from '../game/towerDefense';

interface World5Props {
  playerName: string;
  onBackToMenu: () => void;
  onVictory: (score: number) => void;
}

type EnemyKind = 'zombie' | 'creeper' | 'skeleton' | 'spider_jockey' | 'mega_creeper';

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
  drownTimer: number;
  stuckTimer: number;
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
  coins: number;
  score: number;
  hasDiamondPickaxe: boolean;
  resources: Record<TdResourceKey, number>;
  inventory: Record<TdPlaceableKey, number>;
  selectedSlot: TdPlaceableKey;
  workshopOpen: boolean;
  muted: boolean;
  banner: string | null;
  bossActive: boolean;
  bossHp: number;
  bossMaxHp: number;
  bossSequence: 'none' | 'hissing' | 'whiteout';
  whiteoutAlpha: number;
  selectedDispenser: { col: number; row: number; level: 1 | 2 | 3 } | null;
  waterAcquired: number;
  totalDispensers: number;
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
  obsidian_wall: 0,
  dispenser: 1,
  fire_dispenser: 0,
  door_closed: 0,
  spike_trap: 1,
  lever: 1,
  tnt: 1,
  pressure_plate: 0,
  boulder_trap: 0,
  lava_gate: 0,
  super_tnt: 0,
  water: 1, // Start with 1 water; max 2 per game!
  crafting_table: 0,
};

const INITIAL_RESOURCES: Record<TdResourceKey, number> = {
  wood: 6,
  stone: 6,
  iron: 2,
  redstone: 2,
  diamond: 0,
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
    upgradeDispenser: () => void;
    removeSelectedDispenser: () => void;
    closeDispenserPanel: () => void;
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
    coins: 80,
    score: 0,
    hasDiamondPickaxe: false,
    resources: { ...INITIAL_RESOURCES },
    inventory: { ...INITIAL_INVENTORY },
    selectedSlot: 'wood_wall',
    workshopOpen: false,
    muted: false,
    banner: null,
    bossActive: false,
    bossHp: 0,
    bossMaxHp: 0,
    bossSequence: 'none',
    whiteoutAlpha: 0,
    selectedDispenser: null,
    waterAcquired: 1,
    totalDispensers: 1,
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;

    const audio = new TdRetroAudio();
    audioRef.current = audio;

    const HALF = TD_TILE / 2; // 24

    // Mutable engine state
    let phase: TdPhase = 'menu';
    let mapId: TdMapId = 'plains';
    let difficulty: TdDifficulty = 'normal';
    const initialGen = generateTdMap('plains');
    let groundSprite = initialGen.groundSprite;
    let pathSprite = initialGen.pathSprite;
    let grid: TdTileType[][] = initialGen.grid;
    let pathMask: boolean[][] = initialGen.pathMask;
    let spawnPoints: Array<{ col: number; row: number }> = initialGen.spawnPoints;
    let beacon = initialGen.beacon;
    let houseAnchor = initialGen.houseAnchor;

    // Tile metadata: hp, cooldowns, lever state, mining progress
    let tileHp: number[][] = [];
    let mineProgress: number[][] = [];
    let leverState: boolean[][] = [];
    let dispenserCooldown: number[][] = [];
    let dispenserLevel: number[][] = [];
    let selectedDispenser: { col: number; row: number } | null = null;
    let spikeActive: number[][] = [];
    let spikeCooldown: number[][] = [];
    let plateCooldown: number[][] = [];
    let boulderCooldown: number[][] = [];
    let boulderDropFx: Array<{ col: number; row: number; timer: number }> = [];
    let lavaCooldown: number[][] = [];
    let tempLava: TempLavaTile[] = [];
    let playerWaterSource: boolean[][] = [];
    let waterLevel: number[][] = [];
    let waterFlowX: number[][] = [];
    let waterFlowY: number[][] = [];
    let waterAppearAge: number[][] = [];
    let flowField: number[][] = [];
    let flowNextC: number[][] = [];
    let flowNextR: number[][] = [];
    let pathOnlyFlow: number[][] = [];
    let pathOnlyNextC: number[][] = [];
    let pathOnlyNextR: number[][] = [];

    // Mouse pickaxe swing animation FX
    let pickFx: { x: number; y: number; timer: number } = { x: 0, y: 0, timer: 0 };

    // Entities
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
    let waterAcquired = 1;
    const MAX_WATER_BLOCKS = 1;
    const MAX_DISPENSERS = 1;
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
    let bossSequence: 'none' | 'hissing' | 'whiteout' = 'none';
    let bossSequenceTimer = 0;
    let bossDeathPos = { x: TD_WIDTH / 2, y: TD_HEIGHT / 2 };
    let whiteoutAlpha = 0;

    // Input (pure mouse + 1–9 hotbar keys)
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
      dispenserLevel = Array.from({ length: TD_ROWS }, () => Array(TD_COLS).fill(0));
      selectedDispenser = null;
      spikeActive = Array.from({ length: TD_ROWS }, () => Array(TD_COLS).fill(0));
      spikeCooldown = Array.from({ length: TD_ROWS }, () => Array(TD_COLS).fill(0));
      plateCooldown = Array.from({ length: TD_ROWS }, () => Array(TD_COLS).fill(0));
      boulderCooldown = Array.from({ length: TD_ROWS }, () => Array(TD_COLS).fill(0));
      lavaCooldown = Array.from({ length: TD_ROWS }, () => Array(TD_COLS).fill(0));
      playerWaterSource = Array.from({ length: TD_ROWS }, () => Array(TD_COLS).fill(false));
      waterLevel = Array.from({ length: TD_ROWS }, () => Array(TD_COLS).fill(0));
      waterFlowX = Array.from({ length: TD_ROWS }, () => Array(TD_COLS).fill(0));
      waterFlowY = Array.from({ length: TD_ROWS }, () => Array(TD_COLS).fill(0));
      waterAppearAge = Array.from({ length: TD_ROWS }, () => Array(TD_COLS).fill(1));

      for (let r = 0; r < TD_ROWS; r++) {
        for (let c = 0; c < TD_COLS; c++) {
          const t = grid[r][c];
          if (t === 'wood_wall') tileHp[r][c] = 65;
          else if (t === 'stone_wall') tileHp[r][c] = 140;
          else if (t === 'obsidian_wall') tileHp[r][c] = 420;
          else if (t === 'door_closed') tileHp[r][c] = 120;
          else if (t === 'dispenser' || t === 'fire_dispenser') {
            tileHp[r][c] = 130;
            dispenserLevel[r][c] = t === 'fire_dispenser' ? 3 : 1;
          } else tileHp[r][c] = 100;
        }
      }
    };

    const TD_INF = 99999;

    // Smart easiest-route pathfinding along the S-shaped parcours:
    // - pathOnlyFlow / pathOnlyNext: fallback BFS ignoring player walls (only when a lane is 100% sealed off)
    const isDestructibleTile = (t?: TdTileType) =>
      t === 'wood_wall' ||
      t === 'stone_wall' ||
      t === 'obsidian_wall' ||
      t === 'door_closed' ||
      t === 'dispenser' ||
      t === 'fire_dispenser';

    // Smart unified easiest-route pathfinding along the S-shaped parcours:
    // - Player-destructible walls are traversable in Dijkstra with a HUGE break cost so that even when
    //   a lane is 100% sealed off near the house, monsters ALWAYS walk around single/avoidable blocks
    //   earlier on the path and ONLY break through the weakest tile of the sealed barrier itself!
    const tileStepCostFor = (c: number, r: number): number => {
      const t = grid[r]?.[c];
      if (!t) return TD_INF;
      if (t === 'wood_wall') return 450;
      if (t === 'door_closed') return 500;
      if (t === 'dispenser' || t === 'fire_dispenser') return 700;
      if (t === 'stone_wall') return 900;
      if (t === 'obsidian_wall') return 2200;
      if (!isWalkableForEnemy(t)) return TD_INF;
      if (t === 'lava') return 240;
      if (t === 'water') return 180;
      if (t === 'spike_trap') return 55;
      const wLvl = waterLevel[r]?.[c] ?? 0;
      if (wLvl >= 1) return 95;
      let cost = 10;
      const orthoDirs = [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ];
      // Strong clearance preference so monsters swing wide around player blocks onto the easiest open lane!
      for (const [dc, dr] of orthoDirs) {
        const nc = c + dc;
        const nr = r + dr;
        const nt = grid[nr]?.[nc];
        if (!nt || !isWalkableForEnemy(nt)) {
          cost += pathMask[nr]?.[nc] ? 6 : 2;
        }
      }
      for (const dc of [-1, 1]) {
        for (const dr of [-1, 1]) {
          const nc = c + dc;
          const nr = r + dr;
          const nt = grid[nr]?.[nc];
          if (nt && !isWalkableForEnemy(nt) && pathMask[nr]?.[nc]) {
            cost += 2;
          }
        }
      }
      return cost;
    };

    const recomputeFlowField = () => {
      flowField = Array.from({ length: TD_ROWS }, () => Array(TD_COLS).fill(TD_INF));
      flowNextC = Array.from({ length: TD_ROWS }, () => Array(TD_COLS).fill(-1));
      flowNextR = Array.from({ length: TD_ROWS }, () => Array(TD_COLS).fill(-1));
      pathOnlyFlow = Array.from({ length: TD_ROWS }, () => Array(TD_COLS).fill(9999));
      pathOnlyNextC = Array.from({ length: TD_ROWS }, () => Array(TD_COLS).fill(-1));
      pathOnlyNextR = Array.from({ length: TD_ROWS }, () => Array(TD_COLS).fill(-1));
      const orthoDirs = [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ];
      const allDirs = [
        [1, 0, false],
        [-1, 0, false],
        [0, 1, false],
        [0, -1, false],
        [1, 1, true],
        [1, -1, true],
        [-1, 1, true],
        [-1, -1, true],
      ] as const;

      // 1) Pure S-path distance (ignoring breakable player walls, still dodging indestructible blocks)
      const qAll: Array<{ c: number; r: number }> = [{ c: beacon.col, r: beacon.row }];
      pathOnlyFlow[beacon.row][beacon.col] = 0;
      let h1 = 0;
      while (h1 < qAll.length) {
        const cur = qAll[h1++];
        const d = pathOnlyFlow[cur.r][cur.c];
        for (const [dc, dr] of orthoDirs) {
          const nc = cur.c + dc;
          const nr = cur.r + dr;
          if (nc < 0 || nc >= TD_COLS || nr < 0 || nr >= TD_ROWS) continue;
          if (!pathMask[nr]?.[nc]) continue;
          const nt = grid[nr][nc];
          if (
            nt === 'rock' ||
            nt === 'house' ||
            nt === 'boulder_trap' ||
            nt === 'lava_gate' ||
            nt === 'crafting_table'
          ) {
            continue;
          }
          if (pathOnlyFlow[nr][nc] > d + 1) {
            pathOnlyFlow[nr][nc] = d + 1;
            pathOnlyNextC[nr][nc] = cur.c;
            pathOnlyNextR[nr][nc] = cur.r;
            qAll.push({ c: nc, r: nr });
          }
        }
      }

      // 2) Unified 8-direction weighted Dijkstra:
      //    ALWAYS dodge around blocks, spikes, water & lava via the easiest open dry route!
      //    Player-destructible walls remain reachable orthogonally at HUGE cost (450-2200) so monsters
      //    NEVER stop at an avoidable block — even if a lane is sealed off completely further ahead!
      const visited = Array.from({ length: TD_ROWS }, () => Array(TD_COLS).fill(false));
      flowField[beacon.row][beacon.col] = 0;
      const open: Array<{ c: number; r: number; d: number }> = [
        { c: beacon.col, r: beacon.row, d: 0 },
      ];

      while (open.length > 0) {
        let bestIdx = 0;
        for (let i = 1; i < open.length; i++) {
          if (open[i].d < open[bestIdx].d) bestIdx = i;
        }
        const cur = open.splice(bestIdx, 1)[0];
        if (visited[cur.r][cur.c]) continue;
        visited[cur.r][cur.c] = true;

        const curTile = grid[cur.r][cur.c];
        const curIsWalkable = isWalkableForEnemy(curTile);

        for (const [dc, dr, isDiag] of allDirs) {
          const nc = cur.c + dc;
          const nr = cur.r + dr;
          if (nc < 0 || nc >= TD_COLS || nr < 0 || nr >= TD_ROWS) continue;
          if (visited[nr][nc]) continue;
          if (!pathMask[nr]?.[nc]) continue;
          const t = grid[nr][nc];
          const nWalkable = isWalkableForEnemy(t);
          const nDestructible = isDestructibleTile(t);
          if (!nWalkable && !nDestructible) continue;
          // Only step into or out of a destructible wall orthogonally (never chew diagonally!)
          if (isDiag && (!curIsWalkable || !nWalkable)) continue;
          // Prevent diagonal corner-cutting through solid blocks!
          if (isDiag) {
            const sideA = grid[cur.r]?.[nc];
            const sideB = grid[nr]?.[cur.c];
            if (
              !pathMask[cur.r]?.[nc] ||
              !pathMask[nr]?.[cur.c] ||
              !sideA ||
              !sideB ||
              !isWalkableForEnemy(sideA) ||
              !isWalkableForEnemy(sideB)
            ) {
              continue;
            }
          }
          // Cost to step from (nc, nr) into (cur.c, cur.r)
          const stepCost = tileStepCostFor(cur.c, cur.r);
          if (stepCost >= TD_INF) continue;
          const nd = cur.d + (isDiag ? Math.round(stepCost * 1.42) : stepCost);
          if (nd < flowField[nr][nc]) {
            flowField[nr][nc] = nd;
            flowNextC[nr][nc] = cur.c;
            flowNextR[nr][nc] = cur.r;
            open.push({ c: nc, r: nr, d: nd });
          }
        }
      }
    };

    // BFS flowing water simulation: source + 1 tile of water flow (max 1 block outward!)
    const recomputeWaterFlow = (animateNew = false) => {
      const prevLevel = waterLevel;
      const nextLevel = Array.from({ length: TD_ROWS }, () => Array(TD_COLS).fill(0));
      const nextFx = Array.from({ length: TD_ROWS }, () => Array(TD_COLS).fill(0));
      const nextFy = Array.from({ length: TD_ROWS }, () => Array(TD_COLS).fill(0));
      const queue: Array<{ c: number; r: number; lvl: number; onPath: boolean }> = [];
      for (let r = 0; r < TD_ROWS; r++) {
        for (let c = 0; c < TD_COLS; c++) {
          if (grid[r][c] === 'water') {
            const startLvl = 2; // 2 = source block, 1 = 1 flowing tile outward!
            const onPath = Boolean(pathMask[r]?.[c]);
            nextLevel[r][c] = startLvl;
            queue.push({ c, r, lvl: startLvl, onPath });
          }
        }
      }

      const dirs = [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ];

      let head = 0;
      while (head < queue.length) {
        const cur = queue[head++];
        if (cur.lvl <= 1) continue;
        const nLvl = cur.lvl - 1;
        for (const [dc, dr] of dirs) {
          const nc = cur.c + dc;
          const nr = cur.r + dr;
          if (nc < 1 || nc >= TD_COLS - 1 || nr < 1 || nr >= TD_ROWS - 1) continue;
          if (grid[nr][nc] !== 'empty') continue;
          // Keep path water neatly inside the 3-wide S-parcours, grass water on grass
          if (Boolean(pathMask[nr]?.[nc]) !== cur.onPath) continue;
          if (nextLevel[nr][nc] < nLvl) {
            nextLevel[nr][nc] = nLvl;
            nextFx[nr][nc] = dc;
            nextFy[nr][nc] = dr;
            queue.push({ c: nc, r: nr, lvl: nLvl, onPath: cur.onPath });
          } else if (nextLevel[nr][nc] === nLvl) {
            nextFx[nr][nc] += dc;
            nextFy[nr][nc] += dr;
          }
        }
      }

      // Normalize flow vectors and give source tiles a gentle outward nudge
      for (let r = 0; r < TD_ROWS; r++) {
        for (let c = 0; c < TD_COLS; c++) {
          if (nextLevel[r][c] === 0) {
            waterAppearAge[r][c] = 0;
            continue;
          }
          if (grid[r][c] === 'water') {
            // Bias slightly toward neighboring lower water tiles
            let sx = 0;
            let sy = 0;
            for (const [dc, dr] of dirs) {
              const nc = c + dc;
              const nr = r + dr;
              if (nextLevel[nr]?.[nc] && nextLevel[nr][nc] < nextLevel[r][c]) {
                sx += dc;
                sy += dr;
              }
            }
            nextFx[r][c] = sx;
            nextFy[r][c] = sy;
          }
          const len = Math.hypot(nextFx[r][c], nextFy[r][c]);
          if (len > 0.01) {
            nextFx[r][c] /= len;
            nextFy[r][c] /= len;
          }
          if (animateNew && (prevLevel[r]?.[c] ?? 0) === 0) {
            waterAppearAge[r][c] = -0.2 * (2 - nextLevel[r][c]);
          } else if ((prevLevel[r]?.[c] ?? 0) > 0) {
            waterAppearAge[r][c] = Math.max(waterAppearAge[r][c], 1);
          } else {
            waterAppearAge[r][c] = 1;
          }
        }
      }

      waterLevel = nextLevel;
      waterFlowX = nextFx;
      waterFlowY = nextFy;
    };

    // Initialize tile state grids & pathfinding immediately so frame 0 renders safely
    allocGrids();
    recomputeWaterFlow(false);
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

    const countTotalDispensers = () => {
      let placed = 0;
      for (let r = 0; r < TD_ROWS; r++) {
        for (let c = 0; c < TD_COLS; c++) {
          const t = grid[r]?.[c];
          if (t === 'dispenser' || t === 'fire_dispenser') placed++;
        }
      }
      return (inventory.dispenser ?? 0) + placed;
    };

    const syncHud = () => {
      const boss = enemies.find((e) => e.kind === 'mega_creeper' && e.hp > 0);
      const selDisp =
        selectedDispenser &&
        (grid[selectedDispenser.row]?.[selectedDispenser.col] === 'dispenser' ||
          grid[selectedDispenser.row]?.[selectedDispenser.col] === 'fire_dispenser')
          ? {
              col: selectedDispenser.col,
              row: selectedDispenser.row,
              level: Math.max(
                1,
                Math.min(3, dispenserLevel[selectedDispenser.row]?.[selectedDispenser.col] || 1),
              ) as 1 | 2 | 3,
            }
          : null;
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
        coins: Math.round(coinCount),
        score: Math.round(score),
        hasDiamondPickaxe,
        resources: { ...resources },
        inventory: { ...inventory },
        selectedSlot,
        workshopOpen,
        muted: audio.isMuted(),
        banner: bannerTimer > 0 ? banner : null,
        bossActive: Boolean(boss) || bossSequence === 'hissing',
        bossHp: boss ? Math.max(0, Math.round(boss.hp)) : 0,
        bossMaxHp: boss ? Math.round(boss.maxHp) : 1,
        bossSequence,
        whiteoutAlpha,
        selectedDispenser: selDisp,
        waterAcquired,
        totalDispensers: countTotalDispensers(),
      });
    };

    const buildWaveQueue = (w: number): EnemyKind[] => {
      const diff = TD_DIFFICULTY_META[difficulty];
      const isFinal = w >= maxWaves;
      const baseCount = isFinal
        ? 4 + Math.min(6, w)
        : 4 + w * 3 + (difficulty === 'hard' ? 2 : 0);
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
      if (isFinal) {
        // Mega-Creeper final boss marches in near the start of the final wave!
        q.splice(Math.min(2, q.length), 0, 'mega_creeper');
      }
      return q;
    };

    const startWave = (waveNum: number) => {
      wave = waveNum;
      spawnQueue = buildWaveQueue(waveNum);
      spawnTimer = 0.25;
      phase = 'wave';
      workshopOpen = false;
      audio.waveStart();
      if (waveNum >= maxWaves) {
        showBanner('👑 EINDGOLF! DE MEGA-CREEPER KOMT ERAAN!', 3.8);
      } else {
        showBanner(`⚔️ GOLF ${wave} BEGINT! (${spawnQueue.length} vijanden)`, 2.8);
      }
      syncHud();
    };

    const startMatch = (nextMap: TdMapId, nextDiff: TdDifficulty) => {
      audio.unlock();
      mapId = nextMap;
      difficulty = nextDiff;
      const diffCfg = TD_DIFFICULTY_META[nextDiff];
      const gen = generateTdMap(nextMap);
      grid = gen.grid;
      pathMask = gen.pathMask;
      spawnPoints = gen.spawnPoints;
      beacon = gen.beacon;
      houseAnchor = gen.houseAnchor;
      groundSprite = gen.groundSprite;
      pathSprite = gen.pathSprite;
      allocGrids();
      recomputeWaterFlow(false);
      recomputeFlowField();

      pickFx = { x: 0, y: 0, timer: 0 };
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
      waterAcquired = 1;
      victoryNotified = false;
      bossSequence = 'none';
      bossSequenceTimer = 0;
      whiteoutAlpha = 0;
      resources =
        nextDiff === 'easy'
          ? { wood: 10, stone: 10, iron: 4, redstone: 3, diamond: 1 }
          : nextDiff === 'normal'
            ? { ...INITIAL_RESOURCES }
            : { wood: 5, stone: 5, iron: 1, redstone: 1, diamond: 0 };
      inventory = {
        ...INITIAL_INVENTORY,
        dispenser: 1,
        water: 1,
      };
      selectedDispenser = null;
      selectedSlot = 'wood_wall';
      workshopOpen = false;
      prepTimer = diffCfg.prepSeconds;
      workshopTimer = 60;
      phase = 'prep';
      showBanner(`⛏️ BOUW JE VERDEDIGING! Golf 1 start over ${diffCfg.prepSeconds}s`, 4);
      syncHud();
    };

    const triggerMegaCreeperMeltdown = (x: number, y: number) => {
      if (bossSequence !== 'none') return;
      bossSequence = 'hissing';
      bossSequenceTimer = 2.6;
      bossDeathPos = { x, y };
      spawnQueue = [];
      projectiles = [];
      workshopOpen = false;
      audio.megaCreeperHiss();
      showBanner('⚠️ SSSSSSSSSSSSSS...!!!', 2.6);
      // Clear any remaining normal enemies so the finale focuses purely on the Mega-Creeper
      enemies = [];
      syncHud();
    };

    const damageEnemy = (en: Enemy, dmg: number, color = '#fca5a5') => {
      en.hp -= dmg;
      en.hitFlash = 0.14;
      if (en.hp <= 0) {
        score += en.reward * 5;
        if (en.kind === 'mega_creeper') {
          triggerMegaCreeperMeltdown(en.x, en.y);
          return;
        }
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
        const bx = beacon.col * TD_TILE + HALF;
        const by = beacon.row * TD_TILE + HALF;
        if (Math.hypot(bx - cx, by - cy) <= radiusPx) {
          baseHp -= 14;
          audio.baseHit();
          addFloat(bx, by - 22, '-14 HUIS', '#ef4444');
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
            const tx = c * TD_TILE + HALF;
            const ty = r * TD_TILE + HALF;
            if (Math.hypot(tx - cx, ty - cy) > radiusPx * 0.85) continue;
            const t = grid[r][c];
            if (t === 'wood_wall' || t === 'stone_wall' || t === 'door_closed') {
              tileHp[r][c] -= t === 'wood_wall' ? 95 : 55;
              if (tileHp[r][c] <= 0) {
                grid[r][c] = 'empty';
                changed = true;
                spawnParticles(tx, ty, '#94a3b8', 10);
              }
            } else if (t === 'obsidian_wall') {
              addFloat(tx, ty - 12, 'WEERSTAND!', '#38bdf8');
            }
          }
        }
        if (changed) {
          recomputeWaterFlow(false);
          recomputeFlowField();
        }
      }
    };

    // Lever triggers ONLY TNT/Super-TNT and Doors; pressure plates toggle Doors only.
    // Spike traps, boulders & lava gates all trigger automatically when monsters approach!
    const triggerRedstoneAround = (
      srcCol: number,
      srcRow: number,
      radiusTiles = 5,
      allowTnt = true,
    ) => {
      audio.redstoneClick();
      const baseCol = Math.floor(srcCol);
      const baseRow = Math.floor(srcRow);
      const sx = baseCol * TD_TILE + HALF;
      const sy = baseRow * TD_TILE + HALF;
      let pathChanged = false;
      let tntCount = 0;

      const minR = Math.max(1, Math.floor(baseRow - radiusTiles));
      const maxR = Math.min(TD_ROWS - 2, Math.ceil(baseRow + radiusTiles));
      const minC = Math.max(1, Math.floor(baseCol - radiusTiles));
      const maxC = Math.min(TD_COLS - 2, Math.ceil(baseCol + radiusTiles));

      for (let r = minR; r <= maxR; r++) {
        for (let c = minC; c <= maxC; c++) {
          if (Math.hypot(c - baseCol, r - baseRow) > radiusTiles) continue;
          const t = grid[r]?.[c];
          if (!t) continue;
          const tx = c * TD_TILE + HALF;
          const ty = r * TD_TILE + HALF;

          if (t === 'door_closed' || t === 'door_open') {
            grid[r][c] = t === 'door_closed' ? 'door_open' : 'door_closed';
            beams.push({ x1: sx, y1: sy, x2: tx, y2: ty, life: 0.45 });
            pathChanged = true;
          } else if (allowTnt && t === 'tnt') {
            grid[r][c] = 'empty';
            beams.push({ x1: sx, y1: sy, x2: tx, y2: ty, life: 0.4 });
            explodeAt(tx, ty, TD_TILE * 3.0, 105, false, true);
            pathChanged = true;
            tntCount++;
          } else if (allowTnt && t === 'super_tnt') {
            grid[r][c] = 'empty';
            beams.push({ x1: sx, y1: sy, x2: tx, y2: ty, life: 0.45 });
            explodeAt(tx, ty, TD_TILE * 4.7, 210, false, true);
            pathChanged = true;
            tntCount++;
          }
        }
      }
      if (pathChanged) {
        recomputeWaterFlow(false);
        recomputeFlowField();
      }
      return tntCount;
    };

    const mineTile = (col: number, row: number) => {
      if (col < 1 || col >= TD_COLS - 1 || row < 1 || row >= TD_ROWS - 1) return;
      const t = grid[row][col];
      const isPlacedWater = t === 'water' && Boolean(playerWaterSource[row]?.[col]);
      if (!isMineableOre(t) && !isPlayerPlaced(t) && !isPlacedWater) return;
      const tx = col * TD_TILE + HALF;
      const ty = row * TD_TILE + HALF;

      // Trigger animated swinging pickaxe directly at the mouse-clicked tile
      pickFx = { x: tx, y: ty, timer: 0.22 };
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
                : t === 'water'
                  ? '#60a5fa'
                  : '#94a3b8',
        6,
      );

      const needed =
        t === 'diamond_ore' ? 120 : t === 'obsidian_wall' ? 120 : t === 'redstone_ore' || t === 'iron_ore' ? 80 : 50;

      if (mineProgress[row][col] >= needed) {
        mineProgress[row][col] = 0;
        audio.blockBreak();
        grid[row][col] = 'empty';
        if (isPlacedWater) {
          playerWaterSource[row][col] = false;
          inventory.water = (inventory.water ?? 0) + 1;
          addFloat(tx, ty - 12, 'Water opgepakt!', '#60a5fa');
        } else if (t === 'wood_tree') {
          resources.wood += 3;
          score += 10;
          addFloat(tx, ty - 12, '+3 Hout', '#4ade80');
        } else if (t === 'stone_ore') {
          resources.stone += 3;
          score += 10;
          addFloat(tx, ty - 12, '+3 Steen', '#cbd5e1');
        } else if (t === 'iron_ore') {
          resources.iron += 2;
          score += 18;
          addFloat(tx, ty - 12, '+2 IJzer', '#fde68a');
        } else if (t === 'redstone_ore') {
          resources.redstone += 2;
          score += 22;
          addFloat(tx, ty - 12, '+2 Redstone', '#fca5a5');
        } else if (t === 'diamond_ore') {
          resources.diamond += 1;
          score += 45;
          addFloat(tx, ty - 12, '+1 DIAMANT!', '#22d3ee');
        } else if (isPlayerPlaced(t)) {
          const invKey = (t === 'door_open' ? 'door_closed' : t) as TdPlaceableKey;
          inventory[invKey] = (inventory[invKey] ?? 0) + 1;
          addFloat(tx, ty - 12, 'Opgepakt!', '#fde047');
        }
        recomputeWaterFlow(false);
        recomputeFlowField();
        syncHud();
      }
    };

    const handleGridClick = (col: number, row: number, isRightClick: boolean) => {
      if (phase !== 'prep' && phase !== 'wave' && phase !== 'workshop') return;
      if (bossSequence !== 'none') return;
      if (col < 0 || col >= TD_COLS || row < 0 || row >= TD_ROWS) return;
      audio.unlock();

      const t = grid[row][col];
      const tx = col * TD_TILE + HALF;
      const ty = row * TD_TILE + HALF;

      // Right-click picks up placed defenses (including player-placed water) or mines ores
      if (isRightClick) {
        const isPlacedWater = t === 'water' && Boolean(playerWaterSource[row]?.[col]);
        if (isPlayerPlaced(t) || isMineableOre(t) || isPlacedWater) {
          mineTile(col, row);
        }
        return;
      }

      // Click directly on the Mega-Creeper boss (or enemy) to strike with pickaxe!
      for (const en of enemies) {
        const hitRad = en.kind === 'mega_creeper' ? TD_TILE * 1.15 : TD_TILE * 0.65;
        if (Math.hypot(tx - en.x, ty - en.y) <= hitRad) {
          pickFx = { x: en.x, y: en.y, timer: 0.22 };
          const dmg = hasDiamondPickaxe ? 32 : 20;
          audio.mineHit();
          damageEnemy(en, dmg, '#fde047');
          addFloat(en.x, en.y - 28, `-${dmg}`, '#fde047');
          enemies = enemies.filter((e) => e.hp > 0);
          syncHud();
          return;
        }
      }

      // Clicking a placed Dispenser opens its compact Lv.1 -> Lv.2 -> Lv.3 upgrade popover!
      if (t === 'dispenser' || t === 'fire_dispenser') {
        selectedDispenser = { col, row };
        audio.redstoneClick();
        syncHud();
        return;
      }

      // Clicking the starter Crafting Table opens the Workshop
      if (t === 'crafting_table') {
        selectedDispenser = null;
        workshopOpen = true;
        setWorkshopTab('craft');
        audio.redstoneClick();
        syncHud();
        return;
      }

      // Clicking a Lever detonates nearby TNT / Super-TNT & toggles doors!
      if (t === 'lever') {
        leverState[row][col] = !leverState[row][col];
        const blown = triggerRedstoneAround(col, row, 5, true);
        addFloat(
          tx,
          ty - 18,
          blown > 0 ? '💥 BOEM!' : leverState[row][col] ? 'REDSTONE AAN!' : 'UIT',
          blown > 0 ? '#fde047' : leverState[row][col] ? '#4ade80' : '#f87171',
        );
        return;
      }

      // TNT / Super-TNT ONLY detonates via a Redstone Lever!
      if (t === 'tnt' || t === 'super_tnt') {
        audio.redstoneClick();
        addFloat(tx, ty - 18, 'Gebruik een Hendel!', '#fde047');
        return;
      }

      // Smart Click-to-Act: Ore/tree mines automatically with the mouse!
      if (isMineableOre(t)) {
        mineTile(col, row);
        return;
      }

      // Empty (grass or S-path!) tile -> place selected barricade/trap/block/water
      if (t === 'empty') {
        const count = inventory[selectedSlot] ?? 0;
        if (count <= 0) {
          addFloat(tx, ty - 14, 'Op! Maak in Werkbank', '#fca5a5');
          return;
        }
        // Don't bury a living monster inside a solid block!
        if (!isWalkableForEnemy(selectedSlot)) {
          const occupied = enemies.some(
            (en) => en.hp > 0 && Math.hypot(en.x - tx, en.y - ty) < TD_TILE * 0.52,
          );
          if (occupied) {
            addFloat(tx, ty - 14, 'Monster in de weg!', '#fca5a5');
            return;
          }
        }
        inventory[selectedSlot] = count - 1;
        grid[row][col] = selectedSlot;
        if (selectedSlot === 'water') {
          playerWaterSource[row][col] = true;
          spawnParticles(tx, ty, '#60a5fa', 12);
          addFloat(tx, ty - 14, 'Water stroomt!', '#93c5fd');
        } else if (selectedSlot === 'dispenser') {
          dispenserLevel[row][col] = 1;
        }
        selectedDispenser = null;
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
        if (selectedSlot !== 'water') {
          spawnParticles(tx, ty, '#e2e8f0', 8);
        }
        recomputeWaterFlow(selectedSlot === 'water');
        recomputeFlowField();
        syncHud();
      } else {
        selectedDispenser = null;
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
      if (k >= '1' && k <= '9') {
        const idx = Number(k) - 1;
        if (idx >= 0 && idx < TD_HOTBAR_KEYS.length) {
          selectedSlot = TD_HOTBAR_KEYS[idx];
          audio.redstoneClick();
          syncHud();
        }
      }
      if (k === 'b' || k === 'e') {
        if (phase === 'prep' || phase === 'workshop' || phase === 'wave') {
          workshopOpen = !workshopOpen;
          syncHud();
        }
      }
    };

    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    canvas.addEventListener('contextmenu', onContextMenu);
    window.addEventListener('keydown', onKeyDown);

    apiRef.current = {
      startMatch,
      selectItem: (key) => {
        selectedSlot = key;
        audio.redstoneClick();
        syncHud();
      },
      startWaveEarly: () => {
        const hx = (houseAnchor.col + 2) * TD_TILE;
        const hy = houseAnchor.row * TD_TILE;
        if (phase === 'prep') {
          coinCount += 15;
          addFloat(hx, hy - 22, '+15g Vroege start!', '#fde047');
          startWave(1);
        } else if (phase === 'workshop') {
          coinCount += 15;
          addFloat(hx, hy - 22, '+15g Bonus!', '#fde047');
          startWave(wave + 1);
        }
      },
      craftItem: (key) => {
        const meta = TD_PLACEABLE_MAP[key];
        if (!meta || !canAfford(resources, meta.cost)) return;
        if (key === 'water' && waterAcquired >= MAX_WATER_BLOCKS) return;
        if (key === 'dispenser' && countTotalDispensers() >= MAX_DISPENSERS) return;
        (Object.keys(meta.cost) as TdResourceKey[]).forEach((rk) => {
          resources[rk] -= meta.cost[rk] ?? 0;
        });
        inventory[key] = (inventory[key] ?? 0) + meta.amount;
        if (key === 'water') waterAcquired += meta.amount;
        selectedSlot = key;
        audio.craftItem();
        addFloat(TD_WIDTH / 2, TD_HEIGHT / 2 - 40, `+${meta.amount} ${meta.shortLabel}`, '#4ade80');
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
        if (offer.placeable === 'water' && waterAcquired >= MAX_WATER_BLOCKS) return;
        coinCount -= offer.price;
        if (offer.resource) {
          resources[offer.resource] += offer.amount;
        } else if (offer.placeable) {
          inventory[offer.placeable] = (inventory[offer.placeable] ?? 0) + offer.amount;
          if (offer.placeable === 'water') waterAcquired += offer.amount;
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
        if (open) selectedDispenser = null;
        syncHud();
      },
      upgradeDispenser: () => {
        if (!selectedDispenser) return;
        const { col, row } = selectedDispenser;
        const curLvl = Math.max(1, Math.min(3, dispenserLevel[row]?.[col] || 1)) as 1 | 2 | 3;
        if (curLvl >= 3) return;
        const meta = TD_DISPENSER_LEVELS[curLvl];
        if (!meta.upgradeCost || !canAfford(resources, meta.upgradeCost)) return;
        (Object.keys(meta.upgradeCost) as TdResourceKey[]).forEach((rk) => {
          resources[rk] -= meta.upgradeCost![rk] ?? 0;
        });
        const nextLvl = (curLvl + 1) as 1 | 2 | 3;
        dispenserLevel[row][col] = nextLvl;
        grid[row][col] = nextLvl === 3 ? 'fire_dispenser' : 'dispenser';
        tileHp[row][col] = nextLvl === 3 ? 220 : 170;
        audio.craftItem();
        spawnParticles(col * TD_TILE + HALF, row * TD_TILE + HALF, nextLvl === 3 ? '#22d3ee' : '#fde047', 16);
        addFloat(col * TD_TILE + HALF, row * TD_TILE + HALF - 18, `⬆ Lv.${nextLvl}!`, nextLvl === 3 ? '#67e8f9' : '#fde047');
        syncHud();
      },
      removeSelectedDispenser: () => {
        if (!selectedDispenser) return;
        const { col, row } = selectedDispenser;
        const t = grid[row]?.[col];
        if (t !== 'dispenser' && t !== 'fire_dispenser') return;
        grid[row][col] = 'empty';
        dispenserLevel[row][col] = 0;
        inventory.dispenser = (inventory.dispenser ?? 0) + 1;
        selectedDispenser = null;
        audio.blockBreak();
        recomputeWaterFlow(false);
        recomputeFlowField();
        syncHud();
      },
      closeDispenserPanel: () => {
        selectedDispenser = null;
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

      // Dramatic Mega-Creeper Meltdown -> Huge Explosion -> 3s White Light -> Victory!
      if (bossSequence === 'hissing') {
        bossSequenceTimer -= dt;
        const progress = Math.max(0, Math.min(1, 1 - bossSequenceTimer / 2.6));
        screenShake = 8 + progress * 24;
        if (Math.random() < 0.75) {
          spawnParticles(
            bossDeathPos.x + (Math.random() - 0.5) * 44,
            bossDeathPos.y + (Math.random() - 0.5) * 44,
            Math.random() < 0.4 ? '#ffffff' : Math.random() < 0.7 ? '#4ade80' : '#38bdf8',
            3,
          );
        }
        if (bossSequenceTimer <= 0) {
          audio.megaExplosion();
          screenShake = 32;
          spawnParticles(bossDeathPos.x, bossDeathPos.y, '#ffffff', 42);
          spawnParticles(bossDeathPos.x, bossDeathPos.y, '#fde047', 36);
          spawnParticles(bossDeathPos.x, bossDeathPos.y, '#f97316', 32);
          spawnParticles(bossDeathPos.x, bossDeathPos.y, '#22c55e', 28);
          bossSequence = 'whiteout';
          bossSequenceTimer = 3.0;
          whiteoutAlpha = 1;
          syncHud();
        }
        particles = particles.filter((pt) => {
          pt.x += pt.vx * dt;
          pt.y += pt.vy * dt;
          pt.life -= dt;
          return pt.life > 0;
        });
        return;
      }

      if (bossSequence === 'whiteout') {
        bossSequenceTimer -= dt;
        whiteoutAlpha = 1;
        screenShake = Math.max(0, screenShake - dt * 14);
        if (bossSequenceTimer <= 0) {
          bossSequence = 'none';
          whiteoutAlpha = 0;
          phase = 'victory';
          workshopOpen = false;
          audio.victory();
          score += Math.round(baseHp * 5 + coinCount * 2 + 500);
          if (!victoryNotified) {
            victoryNotified = true;
            onVictoryRef.current(score);
          }
          syncHud();
        }
        return;
      }

      // Hold-to-mine while dragging/holding on an ore
      if (mouseDown && hoverTile && isMineableOre(grid[hoverTile.row][hoverTile.col])) {
        mineHoldTimer -= dt;
        if (mineHoldTimer <= 0) {
          mineTile(hoverTile.col, hoverTile.row);
          mineHoldTimer = hasDiamondPickaxe ? 0.14 : 0.24;
        }
      }

      if (pickFx.timer > 0) pickFx.timer = Math.max(0, pickFx.timer - dt);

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
      if (lavaChanged) {
        recomputeWaterFlow(false);
        recomputeFlowField();
      }

      // Trap cooldowns & animated water spread growth
      for (let r = 0; r < TD_ROWS; r++) {
        for (let c = 0; c < TD_COLS; c++) {
          if (spikeActive[r][c] > 0) spikeActive[r][c] -= dt;
          if (spikeCooldown[r][c] > 0) spikeCooldown[r][c] -= dt;
          if (plateCooldown[r][c] > 0) plateCooldown[r][c] -= dt;
          if (boulderCooldown[r][c] > 0) boulderCooldown[r][c] -= dt;
          if (lavaCooldown[r][c] > 0) lavaCooldown[r][c] -= dt;
          if (dispenserCooldown[r][c] > 0) dispenserCooldown[r][c] -= dt;
          if (waterLevel[r][c] > 0 && waterAppearAge[r][c] < 1) {
            waterAppearAge[r][c] = Math.min(1, waterAppearAge[r][c] + dt * 2.2);
          }
        }
      }
      boulderDropFx = boulderDropFx.filter((b) => {
        b.timer -= dt;
        return b.timer > 0;
      });

      // Auto-triggering Boulder Traps & Lava Gates when monsters approach!
      if (phase === 'wave' && enemies.length > 0) {
        let gateFlowChanged = false;
        for (let r = 1; r < TD_ROWS - 1; r++) {
          for (let c = 1; c < TD_COLS - 1; c++) {
            const t = grid[r][c];
            if (t !== 'boulder_trap' && t !== 'lava_gate') continue;
            const tx = c * TD_TILE + HALF;
            const ty = r * TD_TILE + HALF;
            if (t === 'boulder_trap' && boulderCooldown[r][c] <= 0) {
              const trigger = enemies.some((e) => Math.hypot(e.x - tx, e.y - ty) <= TD_TILE * 1.6);
              if (trigger) {
                boulderCooldown[r][c] = 5.2;
                boulderDropFx.push({ col: c, row: r, timer: 0.55 });
                audio.boulderCrush();
                screenShake = Math.max(screenShake, 9);
                spawnParticles(tx, ty, '#94a3b8', 22);
                addFloat(tx, ty - 20, '💥 VERPLETTERD!', '#cbd5e1');
                for (const en of enemies) {
                  if (Math.hypot(en.x - tx, en.y - ty) <= TD_TILE * 2.15) {
                    damageEnemy(en, 68, '#f8fafc');
                  }
                }
                enemies = enemies.filter((e) => e.hp > 0);
                if (bossSequence !== 'none') break;
              }
            } else if (t === 'lava_gate' && lavaCooldown[r][c] <= 0) {
              const trigger = enemies.some((e) => Math.hypot(e.x - tx, e.y - ty) <= TD_TILE * 1.6);
              if (trigger) {
                lavaCooldown[r][c] = 8.5;
                const adj = [
                  [-1, 0],
                  [1, 0],
                  [0, -1],
                  [0, 1],
                  [-2, 0],
                  [2, 0],
                  [0, -2],
                  [0, 2],
                ];
                let count = 0;
                for (const [dc, dr] of adj) {
                  const nc = c + dc;
                  const nr = r + dr;
                  if (nc < 1 || nc >= TD_COLS - 1 || nr < 1 || nr >= TD_ROWS - 1) continue;
                  if (grid[nr][nc] === 'empty' && count < 4) {
                    tempLava.push({ col: nc, row: nr, prev: 'empty', timer: 6.5 });
                    grid[nr][nc] = 'lava';
                    spawnParticles(nc * TD_TILE + HALF, nr * TD_TILE + HALF, '#f97316', 8);
                    count++;
                  }
                }
                if (count > 0) {
                  gateFlowChanged = true;
                  audio.shootFireball();
                  addFloat(tx, ty - 18, '🔥 LAVA VRIJ!', '#fb923c');
                }
              }
            }
          }
          if (bossSequence !== 'none') break;
        }
        if (gateFlowChanged) {
          recomputeWaterFlow(false);
          recomputeFlowField();
        }
      }

      // Spawn enemies during wave
      if (phase === 'wave' && spawnQueue.length > 0) {
        spawnTimer -= dt;
        if (spawnTimer <= 0) {
          const kind = spawnQueue.shift()!;
          const sp = spawnPoints[Math.floor(Math.random() * spawnPoints.length)];
          const diff = TD_DIFFICULTY_META[difficulty];
          const scale = 1 + (wave - 1) * 0.22;
          const stats: Record<EnemyKind, { hp: number; speed: number; reward: number }> = {
            zombie: { hp: 48 * scale * diff.hpMult, speed: 62 * diff.speedMult, reward: 10 },
            creeper: { hp: 40 * scale * diff.hpMult, speed: 70 * diff.speedMult, reward: 14 },
            skeleton: { hp: 38 * scale * diff.hpMult, speed: 56 * diff.speedMult, reward: 14 },
            spider_jockey: { hp: 58 * scale * diff.hpMult, speed: 104 * diff.speedMult, reward: 22 },
            mega_creeper: {
              hp: 420 * diff.hpMult,
              speed: 44 * diff.speedMult,
              reward: 150,
            },
          };
          const st = stats[kind];
          enemies.push({
            id: nextEnemyId++,
            kind,
            x: sp.col * TD_TILE + HALF + (Math.random() - 0.5) * 6,
            y: sp.row * TD_TILE + HALF + (Math.random() - 0.5) * 6,
            hp: st.hp,
            maxHp: st.hp,
            speed: st.speed,
            attackTimer: 0,
            shootTimer: 1.4 + Math.random(),
            hissTimer: 0,
            hitFlash: 0,
            burnTimer: 0,
            drownTimer: 0,
            stuckTimer: 0,
            reward: st.reward,
          });
          spawnTimer = Math.max(0.45, 1.3 - wave * 0.08);
        }
      }

      // Automated Dispensers (3 balanced upgrade levels!)
      if (phase === 'wave') {
        for (let r = 1; r < TD_ROWS - 1; r++) {
          for (let c = 1; c < TD_COLS - 1; c++) {
            const t = grid[r][c];
            if ((t !== 'dispenser' && t !== 'fire_dispenser') || dispenserCooldown[r][c] > 0) continue;
            const lvl = Math.max(1, Math.min(3, dispenserLevel[r]?.[c] || 1)) as 1 | 2 | 3;
            const cfg = TD_DISPENSER_LEVELS[lvl];
            const dx0 = c * TD_TILE + HALF;
            const dy0 = r * TD_TILE + HALF;
            const range = TD_TILE * cfg.rangeTiles;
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
              projectiles.push({
                x: dx0,
                y: dy0,
                vx: Math.cos(ang) * cfg.speed,
                vy: Math.sin(ang) * cfg.speed,
                fromPlayerSide: true,
                kind: cfg.kind,
                dmg: cfg.dmg,
                life: 1.8,
              });
              dispenserCooldown[r][c] = cfg.cooldown;
              if (cfg.kind === 'fireball') audio.shootFireball();
              else audio.shootArrow();
            }
          }
        }
      }

      // Update enemies
      const bx = beacon.col * TD_TILE + HALF;
      const by = beacon.row * TD_TILE + HALF;
      for (const en of enemies) {
        if (en.hitFlash > 0) en.hitFlash -= dt;
        if (en.attackTimer > 0) en.attackTimer -= dt;
        if (en.shootTimer > 0) en.shootTimer -= dt;

        const ec = Math.max(0, Math.min(TD_COLS - 1, Math.floor(en.x / TD_TILE)));
        const er = Math.max(0, Math.min(TD_ROWS - 1, Math.floor(en.y / TD_TILE)));
        const curTile = grid[er][ec];

        // Elements: water (source + 1 flowing tile) slows slightly & can drown monsters; lava burns!
        const wLvl = waterLevel[er]?.[ec] ?? (curTile === 'water' ? 2 : 0);
        const waterMult = wLvl >= 2 ? 0.76 : wLvl === 1 ? 0.88 : 1.0;
        if (curTile === 'water' || wLvl >= 1) {
          en.drownTimer += dt;
          if (Math.random() < 0.22) {
            spawnParticles(
              en.x + (Math.random() - 0.5) * 14,
              en.y - 4 + (Math.random() - 0.5) * 10,
              '#bfdbfe',
              1,
            );
          }
          const interval = curTile === 'water' ? 0.55 : 0.9;
          if (en.drownTimer >= interval) {
            en.drownTimer = 0;
            const dDmg =
              curTile === 'water'
                ? en.kind === 'mega_creeper'
                  ? 12
                  : 9
                : en.kind === 'mega_creeper'
                  ? 5
                  : 3;
            damageEnemy(en, dDmg, '#60a5fa');
            if (curTile === 'water') {
              addFloat(en.x, en.y - 16, `-${dDmg} 🫧`, '#60a5fa');
            }
            if (bossSequence !== 'none') break;
            if (en.hp <= 0) continue;
          }
        } else {
          en.drownTimer = Math.max(0, en.drownTimer - dt);
        }
        if (curTile === 'lava') {
          en.burnTimer += dt;
          if (en.burnTimer >= 0.25) {
            en.burnTimer = 0;
            damageEnemy(en, 7, '#fb923c');
            spawnParticles(en.x, en.y, '#f97316', 2);
            if (bossSequence !== 'none') break;
            if (en.hp <= 0) continue;
          }
        }
        // Pressure plate auto-toggles nearby doors ONLY (TNT requires a lever!)
        if (curTile === 'pressure_plate' && plateCooldown[er][ec] <= 0) {
          plateCooldown[er][ec] = 2.6;
          triggerRedstoneAround(ec, er, 4, false);
        }
        // Spike traps trigger automatically when a monster steps on them!
        if (curTile === 'spike_trap') {
          if (spikeCooldown[er][ec] <= 0) {
            spikeActive[er][ec] = 1.05;
            spikeCooldown[er][ec] = 1.3;
            audio.spikeJab();
            const tx = ec * TD_TILE + HALF;
            const ty = er * TD_TILE + HALF;
            spawnParticles(tx, ty, '#e2e8f0', 6);
            damageEnemy(en, 24, '#e2e8f0');
            en.attackTimer = 0.4;
            if (bossSequence !== 'none') break;
            if (en.hp <= 0) continue;
          } else if (spikeActive[er][ec] > 0 && en.attackTimer <= 0) {
            damageEnemy(en, 12, '#e2e8f0');
            en.attackTimer = 0.4;
            if (bossSequence !== 'none') break;
            if (en.hp <= 0) continue;
          }
        }

        // Creeper hiss & explode near the cozy house or directly against the sealed barrier blocking its route
        if (en.kind === 'creeper') {
          const distB = Math.hypot(bx - en.x, by - en.y);
          const hopC = flowNextC[er]?.[ec] ?? -1;
          const hopR = flowNextR[er]?.[ec] ?? -1;
          const hopTile = hopC >= 0 && hopR >= 0 ? grid[hopR]?.[hopC] : undefined;
          const facingSealedWall =
            Boolean(hopTile && isDestructibleTile(hopTile)) &&
            Math.hypot(hopC * TD_TILE + HALF - en.x, hopR * TD_TILE + HALF - en.y) < TD_TILE * 1.15;
          if (en.hissTimer > 0) {
            en.hissTimer -= dt;
            if (en.hissTimer <= 0) {
              en.hp = 0;
              explodeAt(en.x, en.y, TD_TILE * 2.2, 38, true, false);
              continue;
            }
          } else if (distB < TD_TILE * 1.4 || facingSealedWall) {
            en.hissTimer = 1.05;
            audio.creeperHiss();
            addFloat(en.x, en.y - 20, 'SSSSS...!', '#fde047');
          }
        }

        // Skeleton & Spider Jockey ranged bow attacks aimed at house doorstep or nearby defense
        if ((en.kind === 'skeleton' || en.kind === 'spider_jockey') && en.shootTimer <= 0) {
          const db = Math.hypot(bx - en.x, by - en.y);
          if (db < TD_TILE * 5.2) {
            const ang = Math.atan2(by - en.y, bx - en.x);
            projectiles.push({
              x: en.x,
              y: en.y,
              vx: Math.cos(ang) * 240,
              vy: Math.sin(ang) * 240,
              fromPlayerSide: false,
              kind: 'arrow',
              dmg: en.kind === 'spider_jockey' ? 6 : 4,
              life: 1.8,
            });
            audio.shootArrow();
            en.shootTimer = en.kind === 'spider_jockey' ? 2.4 : 3.0;
          }
        }

        // Smooth exact next-hop easiest-route navigation around blocks, spikes, water & lava!
        if (en.hissTimer <= 0) {
          const isCellWalkable = (c: number, r: number) => {
            if (c < 0 || c >= TD_COLS || r < 0 || r >= TD_ROWS) return false;
            const t = grid[r]?.[c];
            return Boolean(t && isWalkableForEnemy(t) && pathMask[r]?.[c]);
          };

          const allDirs = [
            [1, 0, false],
            [-1, 0, false],
            [0, 1, false],
            [0, -1, false],
            [1, 1, true],
            [1, -1, true],
            [-1, 1, true],
            [-1, -1, true],
          ] as const;

          const bodyRad = en.kind === 'mega_creeper' ? 14 : 10;
          const prevX = en.x;
          const prevY = en.y;

          // If standing on a non-walkable tile (e.g. a door closed on top of us) or unreachable tile,
          // first check if ANY adjacent walkable tile has a finite easiest-path route out!
          let bestC = ec;
          let bestR = er;
          let blocked = flowField[er][ec] >= TD_INF || !isCellWalkable(ec, er);

          if (!blocked && flowNextC[er][ec] >= 0 && flowNextR[er][ec] >= 0) {
            bestC = flowNextC[er][ec];
            bestR = flowNextR[er][ec];
          } else {
            let bestEscapeVal = TD_INF;
            for (const [dc, dr, isDiag] of allDirs) {
              const nc = ec + dc;
              const nr = er + dr;
              if (!isCellWalkable(nc, nr)) continue;
              if (isDiag && (!isCellWalkable(nc, er) || !isCellWalkable(ec, nr))) continue;
              if (flowField[nr][nc] < bestEscapeVal) {
                bestEscapeVal = flowField[nr][nc];
                bestC = nc;
                bestR = nr;
              }
            }
            if (bestEscapeVal < TD_INF) {
              blocked = false;
            } else if (pathOnlyNextC[er][ec] >= 0 && pathOnlyNextR[er][ec] >= 0) {
              bestC = pathOnlyNextC[er][ec];
              bestR = pathOnlyNextR[er][ec];
            } else {
              let bestPathVal = pathOnlyFlow[er][ec];
              for (const [dc, dr] of allDirs.slice(0, 4)) {
                const nc = ec + dc;
                const nr = er + dr;
                if (nc < 0 || nc >= TD_COLS || nr < 0 || nr >= TD_ROWS) continue;
                if (pathOnlyFlow[nr][nc] < bestPathVal) {
                  bestPathVal = pathOnlyFlow[nr][nc];
                  bestC = nc;
                  bestR = nr;
                }
              }
            }
          }

          const isPointClear = (px: number, py: number, rad: number) => {
            const pts: Array<[number, number]> = [
              [px - rad, py - rad],
              [px + rad, py - rad],
              [px - rad, py + rad],
              [px + rad, py + rad],
            ];
            for (const [qx, qy] of pts) {
              const tc = Math.floor(qx / TD_TILE);
              const tr = Math.floor(qy / TD_TILE);
              if (!isCellWalkable(tc, tr)) return false;
            }
            return true;
          };

          const isLineClearAndSafe = (
            x0: number,
            y0: number,
            x1: number,
            y1: number,
            rad: number,
            maxTileCost: number,
          ) => {
            for (let i = 1; i <= 5; i++) {
              const f = i / 6;
              const px = x0 + (x1 - x0) * f;
              const py = y0 + (y1 - y0) * f;
              if (!isPointClear(px, py, rad)) return false;
              const tc = Math.floor(px / TD_TILE);
              const tr = Math.floor(py / TD_TILE);
              if (tileStepCostFor(tc, tr) > maxTileCost) return false;
            }
            return true;
          };

          const bestCenterX = bestC === ec && bestR === er ? bx : bestC * TD_TILE + HALF;
          const bestCenterY = bestC === ec && bestR === er ? by : bestR * TD_TILE + HALF;
          let tx = bestCenterX;
          let ty = bestCenterY;

          // Follow up to 2 steps ahead along the exact easiest path ONLY when the entire body ray
          // is clear of blocks AND doesn't pull the monster toward water/lava/spikes!
          if (!blocked && (bestC !== ec || bestR !== er)) {
            const curSafeCost = Math.max(24, tileStepCostFor(bestC, bestR));
            let lookC = bestC;
            let lookR = bestR;
            for (let step = 0; step < 2; step++) {
              const nc = flowNextC[lookR]?.[lookC] ?? -1;
              const nr = flowNextR[lookR]?.[lookC] ?? -1;
              if (nc < 0 || nr < 0 || (nc === lookC && nr === lookR)) break;
              const lx = nc * TD_TILE + HALF;
              const ly = nr * TD_TILE + HALF;
              if (isLineClearAndSafe(en.x, en.y, lx, ly, bodyRad + 2, curSafeCost)) {
                tx = lx;
                ty = ly;
                lookC = nc;
                lookR = nr;
              } else {
                break;
              }
            }
          }

          const dx = tx - en.x;
          const dy = ty - en.y;
          const len = Math.hypot(dx, dy) || 1;
          const stepPx = en.speed * waterMult * dt;
          const nx = en.x + (dx / len) * stepPx;
          const ny = en.y + (dy / len) * stepPx;
          const nc = Math.max(0, Math.min(TD_COLS - 1, Math.floor(nx / TD_TILE)));
          const nr = Math.max(0, Math.min(TD_ROWS - 1, Math.floor(ny / TD_TILE)));
          const block = grid[nr]?.[nc];

          const nextHopTile = grid[bestR]?.[bestC];
          const mustBreakNextHop = Boolean(nextHopTile && isDestructibleTile(nextHopTile));

          if (mustBreakNextHop && !blocked) {
            // Walk up to the sealed barrier tile and chew through it ONLY because no open route exists!
            const wallX = bestC * TD_TILE + HALF;
            const wallY = bestR * TD_TILE + HALF;
            const distToWall = Math.hypot(wallX - en.x, wallY - en.y);
            if (distToWall > TD_TILE * 0.78) {
              en.x = nx;
              en.y = ny;
            }
            if (distToWall <= TD_TILE * 1.15 && en.attackTimer <= 0) {
              const chew = en.kind === 'mega_creeper' ? 32 : en.kind === 'spider_jockey' ? 20 : 14;
              tileHp[bestR][bestC] -= chew;
              en.attackTimer = 0.72;
              spawnParticles(wallX, wallY, '#cbd5e1', 4);
              if (tileHp[bestR][bestC] <= 0) {
                grid[bestR][bestC] = 'empty';
                audio.blockBreak();
                recomputeWaterFlow(false);
                recomputeFlowField();
              }
            }
          } else if (blocked && block && !isWalkableForEnemy(block) && isDestructibleTile(block)) {
            if (en.attackTimer <= 0) {
              const chew = en.kind === 'mega_creeper' ? 32 : en.kind === 'spider_jockey' ? 20 : 14;
              tileHp[nr][nc] -= chew;
              en.attackTimer = 0.72;
              spawnParticles(nc * TD_TILE + HALF, nr * TD_TILE + HALF, '#cbd5e1', 4);
              if (tileHp[nr][nc] <= 0) {
                grid[nr][nc] = 'empty';
                audio.blockBreak();
                recomputeWaterFlow(false);
                recomputeFlowField();
              }
            }
          } else if (isCellWalkable(nc, nr) || (blocked && isWalkableForEnemy(block ?? 'rock'))) {
            en.x = nx;
            en.y = ny;
          } else {
            // Slide cleanly around block edges toward the guaranteed-open bestC/bestR center!
            const sdx = bestCenterX - en.x;
            const sdy = bestCenterY - en.y;
            const slen = Math.hypot(sdx, sdy) || 1;
            const snx = en.x + (sdx / slen) * stepPx;
            const sny = en.y + (sdy / slen) * stepPx;
            const snc = Math.max(0, Math.min(TD_COLS - 1, Math.floor(snx / TD_TILE)));
            const snr = Math.max(0, Math.min(TD_ROWS - 1, Math.floor(sny / TD_TILE)));
            if (isCellWalkable(snc, snr)) {
              en.x = snx;
              en.y = sny;
            } else {
              const canX = isCellWalkable(snc, er);
              const canY = isCellWalkable(ec, snr);
              if (canX) en.x = snx;
              if (canY) en.y = sny;
              if (!canX && !canY) {
                // Re-center gently inside the current open tile to round the corner smoothly
                const cx = ec * TD_TILE + HALF;
                const cy = er * TD_TILE + HALF;
                const rdx = cx - en.x;
                const rdy = cy - en.y;
                const rlen = Math.hypot(rdx, rdy) || 1;
                en.x += (rdx / rlen) * stepPx;
                en.y += (rdy / rlen) * stepPx;
              }
            }
          }

          // Gentle water current nudge (always much slower than monster speed!)
          if (wLvl > 0 && curTile !== 'water') {
            let fx = waterFlowX[er]?.[ec] ?? 0;
            let fy = waterFlowY[er]?.[ec] ?? 0;
            if (Math.abs(fx) < 0.05 && Math.abs(fy) < 0.05) {
              const sideSign = en.id % 2 === 0 ? 1 : -1;
              fx = (-dy / len) * sideSign;
              fy = (dx / len) * sideSign;
            }
            const pushSpeed = (en.kind === 'mega_creeper' ? 0.35 : 1.0) * (8 + wLvl * 5);
            const px = en.x + fx * pushSpeed * dt;
            const py = en.y + fy * pushSpeed * dt;
            if (isPointClear(px, en.y, bodyRad)) en.x = px;
            if (isPointClear(en.x, py, bodyRad)) en.y = py;
          }

          // Physical circle-vs-tile separation: keep enemy sprites completely outside solid blocks!
          const curC = Math.max(0, Math.min(TD_COLS - 1, Math.floor(en.x / TD_TILE)));
          const curR = Math.max(0, Math.min(TD_ROWS - 1, Math.floor(en.y / TD_TILE)));
          for (let dr = -1; dr <= 1; dr++) {
            for (let dc = -1; dc <= 1; dc++) {
              const tc = curC + dc;
              const tr = curR + dr;
              if (tc < 0 || tc >= TD_COLS || tr < 0 || tr >= TD_ROWS) continue;
              const st = grid[tr]?.[tc];
              if (!st || isWalkableForEnemy(st)) continue;
              const left = tc * TD_TILE;
              const right = left + TD_TILE;
              const top = tr * TD_TILE;
              const bottom = top + TD_TILE;
              const closestX = Math.max(left, Math.min(en.x, right));
              const closestY = Math.max(top, Math.min(en.y, bottom));
              const diffX = en.x - closestX;
              const diffY = en.y - closestY;
              const dist = Math.hypot(diffX, diffY);
              if (dist < bodyRad) {
                if (dist > 0.001) {
                  const overlap = bodyRad - dist;
                  en.x += (diffX / dist) * overlap;
                  en.y += (diffY / dist) * overlap;
                } else {
                  const escX = bestCenterX - en.x;
                  const escY = bestCenterY - en.y;
                  const elen = Math.hypot(escX, escY) || 1;
                  en.x += (escX / elen) * bodyRad * 0.5;
                  en.y += (escY / elen) * bodyRad * 0.5;
                }
              }
            }
          }

          // Anti-stuck safeguard: monsters can NEVER stall in front of a block corner or inside water!
          const moved = Math.hypot(en.x - prevX, en.y - prevY);
          if (!mustBreakNextHop && moved < 6 * dt) {
            en.stuckTimer += dt;
            if (en.stuckTimer >= 0.45) {
              if (!blocked && (bestC !== ec || bestR !== er)) {
                const ux = bestCenterX - en.x;
                const uy = bestCenterY - en.y;
                const ulen = Math.hypot(ux, uy) || 1;
                en.x += (ux / ulen) * Math.max(5, en.speed * dt * 1.4);
                en.y += (uy / ulen) * Math.max(5, en.speed * dt * 1.4);
                en.stuckTimer = 0.15;
              } else if (en.attackTimer <= 0) {
                // Truly sealed off -> break nearest adjacent player wall so the wave always advances!
                let brokeSearch = false;
                for (let dr = -1; dr <= 1 && !brokeSearch; dr++) {
                  for (let dc = -1; dc <= 1 && !brokeSearch; dc++) {
                    const tc = curC + dc;
                    const tr = curR + dr;
                    const st = grid[tr]?.[tc];
                    if (isDestructibleTile(st)) {
                      tileHp[tr][tc] -= en.kind === 'mega_creeper' ? 35 : 18;
                      en.attackTimer = 0.65;
                      spawnParticles(tc * TD_TILE + HALF, tr * TD_TILE + HALF, '#cbd5e1', 4);
                      if (tileHp[tr][tc] <= 0) {
                        grid[tr][tc] = 'empty';
                        audio.blockBreak();
                        recomputeWaterFlow(false);
                        recomputeFlowField();
                      }
                      brokeSearch = true;
                    }
                  }
                }
                en.stuckTimer = 0.15;
              }
            }
          } else {
            en.stuckTimer = Math.max(0, en.stuckTimer - dt * 2);
          }
        }

        // Reached cozy Minecraft house garden doorstep
        if (Math.hypot(bx - en.x, by - en.y) < (en.kind === 'mega_creeper' ? 48 : 30)) {
          if (en.kind === 'mega_creeper') {
            if (en.attackTimer <= 0) {
              en.attackTimer = 1.9;
              baseHp -= 20;
              audio.baseHit();
              screenShake = Math.max(screenShake, 12);
              addFloat(bx, by - 28, '-20 MEGA!', '#ef4444');
            }
          } else {
            const hit = en.kind === 'creeper' ? 18 : en.kind === 'spider_jockey' ? 14 : 10;
            baseHp -= hit;
            en.hp = 0;
            audio.baseHit();
            screenShake = Math.max(screenShake, 8);
            addFloat(bx, by - 24, `-${hit} HUIS`, '#ef4444');
          }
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
            if (Math.hypot(en.x - p.x, en.y - p.y) < (en.kind === 'mega_creeper' ? 40 : 22)) {
              if (p.kind === 'fireball') {
                explodeAt(p.x, p.y, TD_TILE * 1.5, p.dmg, false, true);
              } else {
                damageEnemy(en, p.dmg);
              }
              p.life = 0;
              break;
            }
          }
        } else {
          // Enemy arrows can chip the house doorstep or a placed barricade
          if (Math.hypot(bx - p.x, by - p.y) < 28) {
            baseHp -= p.dmg;
            audio.baseHit();
            addFloat(bx, by - 22, `-${p.dmg} HUIS`, '#f87171');
            p.life = 0;
          }
        }
      }
      projectiles = projectiles.filter((p) => p.life > 0);
      enemies = enemies.filter((e) => e.hp > 0);

      // Coin pickups (auto-collect nicely since there's no walking avatar)
      for (let i = coins.length - 1; i >= 0; i--) {
        const c = coins[i];
        c.life -= dt;
        if (c.life < 13.0) {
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

      // Check defeat (only when the cozy house falls!)
      if (baseHp <= 0) {
        phase = 'gameover';
        workshopOpen = false;
        audio.gameOver();
        syncHud();
        return;
      }

      // Check wave clear -> Workshop Intermission or Victory
      if (
        phase === 'wave' &&
        bossSequence === 'none' &&
        spawnQueue.length === 0 &&
        enemies.length === 0
      ) {
        if (wave >= maxWaves) {
          // Safety fallback if boss somehow didn't trigger meltdown
          triggerMegaCreeperMeltdown(TD_WIDTH / 2, TD_HEIGHT / 2);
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
      const pImg = getTdSprite(pathSprite);

      // Pass 1: Ground + S-shaped parcours + tiles (skip 'house' tiles, rendered as cozy compound)
      for (let r = 0; r < TD_ROWS; r++) {
        for (let c = 0; c < TD_COLS; c++) {
          const x = c * TD_TILE;
          const y = r * TD_TILE;
          const onPath = pathMask[r]?.[c];
          ctx.drawImage(onPath ? pImg : gImg, x, y, TD_TILE, TD_TILE);

          // Flowing animated water overlay (spreads outward from placed/natural water sources!)
          const wLvl = waterLevel[r]?.[c] ?? 0;
          const t = grid[r][c];
          if (wLvl > 0 && t !== 'water' && t !== 'house') {
            const appear = waterAppearAge[r]?.[c] ?? 1;
            if (appear > 0) {
              const clampedAppear = Math.min(1, appear);
              const alpha = clampedAppear * 0.48;
              ctx.fillStyle = `rgba(37,99,235,${alpha.toFixed(2)})`;
              ctx.fillRect(x, y, TD_TILE, TD_TILE);

              // Moving white/cyan current streaks pointing in the flow direction!
              const fx = waterFlowX[r]?.[c] ?? 0;
              const fy = waterFlowY[r]?.[c] ?? 0;
              ctx.fillStyle = `rgba(191,219,254,${(clampedAppear * (0.45 + wLvl * 0.1)).toFixed(2)})`;
              for (let i = 0; i < 3; i++) {
                const phase = (worldTick * 1.45 + i * 0.33 + c * 0.2 + r * 0.15) % 1;
                const offset = (phase - 0.5) * (TD_TILE - 10);
                const perp = (i - 1) * 12;
                const sx = x + HALF + fx * offset - fy * perp;
                const sy = y + HALF + fy * offset + fx * perp;
                if (Math.abs(fx) >= Math.abs(fy)) {
                  ctx.fillRect(Math.floor(sx - 5), Math.floor(sy - 1), 10, 3);
                } else {
                  ctx.fillRect(Math.floor(sx - 1), Math.floor(sy - 5), 3, 10);
                }
              }
              // Soft leading foam on outermost rim
              if (wLvl === 1) {
                ctx.fillStyle = `rgba(219,234,254,${(clampedAppear * 0.35).toFixed(2)})`;
                ctx.fillRect(x + 2, y + 2, TD_TILE - 4, 3);
                ctx.fillRect(x + 2, y + TD_TILE - 5, TD_TILE - 4, 3);
              }
            }
          }

          // Subtle directional stepping marker on dry S-path
          if (onPath && t === 'empty' && wLvl === 0 && (c + r) % 2 === 0) {
            ctx.fillStyle = 'rgba(255,255,255,0.08)';
            ctx.fillRect(x + 18, y + 18, 12, 12);
          }

          if (t === 'empty' || t === 'house') continue;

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
            if (t === 'water') {
              // Subtle animated source ripple ring
              const rip = (worldTick * 18) % 16;
              ctx.strokeStyle = `rgba(219,234,254,${(0.65 - rip / 26).toFixed(2)})`;
              ctx.lineWidth = 2;
              ctx.strokeRect(x + HALF - rip, y + HALF - rip, rip * 2, rip * 2);
              if (playerWaterSource[r]?.[c]) {
                ctx.fillStyle = '#67e8f9';
                ctx.fillRect(x + TD_TILE - 8, y + 4, 4, 4);
              }
            }
          } else if (t === 'spawn') {
            ctx.drawImage(getTdSprite('spawn'), x, y, TD_TILE, TD_TILE);
            const pulse = 0.14 + Math.sin(worldTick * 5) * 0.09;
            ctx.fillStyle = `rgba(192,132,252,${pulse.toFixed(2)})`;
            ctx.fillRect(x - 2, y - 2, TD_TILE + 4, TD_TILE + 4);
          } else if (t === 'beacon') {
            // Garden doormat target marker drawn lightly on top of the cozy lawn/stepping stones
            // (The cozy house itself renders right after this pass.)
            continue;
          } else if (t === 'dispenser' || t === 'fire_dispenser') {
            const lvl = Math.max(1, Math.min(3, dispenserLevel[r]?.[c] || 1)) as 1 | 2 | 3;
            ctx.drawImage(getTdSprite(TD_DISPENSER_LEVELS[lvl].sprite), x, y, TD_TILE, TD_TILE);
            // Crisp compact level badge (I / II / III)
            ctx.fillStyle = lvl === 3 ? '#0891b2' : lvl === 2 ? '#b45309' : '#334155';
            ctx.fillRect(x + TD_TILE - 16, y + 2, 14, 12);
            ctx.font = 'bold 9px monospace';
            ctx.textAlign = 'center';
            ctx.fillStyle = lvl === 3 ? '#cffafe' : lvl === 2 ? '#fef08a' : '#e2e8f0';
            ctx.fillText(lvl === 3 ? 'III' : lvl === 2 ? 'II' : 'I', x + TD_TILE - 9, y + 11);
          } else {
            ctx.drawImage(getTdSprite(t), x, y, TD_TILE, TD_TILE);
          }

          // Mining crack progress bar (scaled for 48px tiles)
          const mp = mineProgress[r]?.[c] ?? 0;
          if (mp > 0) {
            const pct = Math.min(
              1,
              mp / (t === 'diamond_ore' || t === 'obsidian_wall' ? 120 : t === 'iron_ore' || t === 'redstone_ore' ? 80 : 50),
            );
            ctx.fillStyle = 'rgba(0,0,0,0.7)';
            ctx.fillRect(x + 4, y + TD_TILE - 10, TD_TILE - 8, 7);
            ctx.fillStyle = '#fde047';
            ctx.fillRect(x + 5, y + TD_TILE - 9, (TD_TILE - 10) * pct, 5);
          }
        }
      }

      // Pass 2: Cozy Minecraft House & Fenced Garden Compound!
      drawCozyHouseCompound(
        ctx,
        mapId,
        houseAnchor.col,
        houseAnchor.row,
        Math.max(0, Math.min(100, (baseHp / Math.max(1, baseMaxHp)) * 100)),
        worldTick,
      );

      // Gentle glowing welcome arrow / marker on the doorstep beacon (16, 9)
      const doorBeaconX = beacon.col * TD_TILE + HALF;
      const doorBeaconY = beacon.row * TD_TILE + HALF;
      const pulseMat = 0.18 + Math.sin(worldTick * 4) * 0.1;
      ctx.fillStyle = `rgba(250,204,21,${pulseMat.toFixed(2)})`;
      ctx.fillRect(beacon.col * TD_TILE + 6, beacon.row * TD_TILE + 10, TD_TILE - 12, TD_TILE - 20);

      // Re-draw placed defenses on top of house edge if any (none overlap 'house', safe!)
      // Subtle animated arrow hints along the S-path during bouwtijd (prep/workshop)
      if (phase === 'prep' || phase === 'workshop') {
        ctx.fillStyle = 'rgba(253,224,71,0.5)';
        for (let r = 1; r < TD_ROWS - 1; r++) {
          for (let c = 1; c < TD_COLS - 1; c++) {
            if (!pathMask[r]?.[c] || grid[r][c] !== 'empty') continue;
            if ((c + r) % 3 !== 0) continue;
            const cur = pathOnlyFlow[r]?.[c] ?? 9999;
            if (cur <= 0 || cur >= 9999) continue;
            let dc = 0;
            let dr = 0;
            for (const [ndc, ndr] of [[1,0],[-1,0],[0,1],[0,-1]]) {
              const nv = pathOnlyFlow[r + ndr]?.[c + ndc] ?? 9999;
              if (nv < cur) {
                dc = ndc;
                dr = ndr;
                break;
              }
            }
            if (dc !== 0 || dr !== 0) {
              const cx = c * TD_TILE + HALF;
              const cy = r * TD_TILE + HALF;
              const shift = Math.sin(worldTick * 4 - cur * 0.6) * 3;
              ctx.beginPath();
              const ang = Math.atan2(dr, dc);
              ctx.save();
              ctx.translate(cx + dc * shift, cy + dr * shift);
              ctx.rotate(ang);
              ctx.moveTo(7, 0);
              ctx.lineTo(-5, -6);
              ctx.lineTo(-5, 6);
              ctx.closePath();
              ctx.fill();
              ctx.restore();
            }
          }
        }
      }

      // Crushing boulder drop FX
      for (const b of boulderDropFx) {
        const bx = b.col * TD_TILE + HALF;
        const by = b.row * TD_TILE + HALF;
        const rad = TD_TILE * 1.9 * (1 - b.timer * 0.6);
        ctx.fillStyle = `rgba(148,163,184,${Math.min(0.65, b.timer * 1.4).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(bx, by, rad, 0, Math.PI * 2);
        ctx.fill();
      }

      // Redstone signal beams
      for (const b of beams) {
        ctx.strokeStyle = `rgba(239,68,68,${(b.life * 2).toFixed(2)})`;
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(b.x1, b.y1);
        ctx.lineTo(b.x2, b.y2);
        ctx.stroke();
      }

      // Range circle for hovered or selected Dispenser
      const ringTile =
        selectedDispenser &&
        (grid[selectedDispenser.row]?.[selectedDispenser.col] === 'dispenser' ||
          grid[selectedDispenser.row]?.[selectedDispenser.col] === 'fire_dispenser')
          ? selectedDispenser
          : hoverTile &&
              (grid[hoverTile.row]?.[hoverTile.col] === 'dispenser' ||
                grid[hoverTile.row]?.[hoverTile.col] === 'fire_dispenser')
            ? hoverTile
            : null;
      if (ringTile) {
        const lvl = Math.max(1, Math.min(3, dispenserLevel[ringTile.row]?.[ringTile.col] || 1)) as 1 | 2 | 3;
        const rad = TD_TILE * TD_DISPENSER_LEVELS[lvl].rangeTiles;
        ctx.save();
        ctx.fillStyle = lvl === 3 ? 'rgba(6,182,212,0.12)' : 'rgba(253,224,71,0.10)';
        ctx.strokeStyle = lvl === 3 ? 'rgba(34,211,238,0.65)' : 'rgba(253,224,71,0.55)';
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.arc(ringTile.col * TD_TILE + HALF, ringTile.row * TD_TILE + HALF, rad, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // Redstone Lever <-> TNT connection preview on hover
      if (hoverTile && (phase === 'prep' || phase === 'wave' || phase === 'workshop')) {
        const ht = grid[hoverTile.row]?.[hoverTile.col];
        const hxC = hoverTile.col * TD_TILE + HALF;
        const hyC = hoverTile.row * TD_TILE + HALF;
        if (ht === 'lever' || (ht === 'empty' && selectedSlot === 'lever' && (inventory.lever ?? 0) > 0)) {
          ctx.save();
          ctx.strokeStyle = 'rgba(239,68,68,0.55)';
          ctx.fillStyle = 'rgba(239,68,68,0.06)';
          ctx.lineWidth = 2;
          ctx.setLineDash([6, 4]);
          ctx.beginPath();
          ctx.arc(hxC, hyC, TD_TILE * 5, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.setLineDash([]);
          for (let r = 1; r < TD_ROWS - 1; r++) {
            for (let c = 1; c < TD_COLS - 1; c++) {
              if (Math.hypot(c - hoverTile.col, r - hoverTile.row) > 5) continue;
              const nt = grid[r][c];
              if (nt === 'tnt' || nt === 'super_tnt' || nt === 'door_closed' || nt === 'door_open') {
                ctx.beginPath();
                ctx.moveTo(hxC, hyC);
                ctx.lineTo(c * TD_TILE + HALF, r * TD_TILE + HALF);
                ctx.stroke();
              }
            }
          }
          ctx.restore();
        } else if (ht === 'tnt' || ht === 'super_tnt') {
          ctx.save();
          ctx.strokeStyle = 'rgba(239,68,68,0.75)';
          ctx.lineWidth = 2.5;
          ctx.setLineDash([5, 4]);
          for (let r = 1; r < TD_ROWS - 1; r++) {
            for (let c = 1; c < TD_COLS - 1; c++) {
              if (grid[r][c] === 'lever' && Math.hypot(c - hoverTile.col, r - hoverTile.row) <= 5) {
                ctx.beginPath();
                ctx.moveTo(hxC, hyC);
                ctx.lineTo(c * TD_TILE + HALF, r * TD_TILE + HALF);
                ctx.stroke();
              }
            }
          }
          ctx.restore();
        }
      }

      // Hover tile preview + translucent selected block ghost!
      if (hoverTile && (phase === 'prep' || phase === 'wave' || phase === 'workshop')) {
        const hx = hoverTile.col * TD_TILE;
        const hy = hoverTile.row * TD_TILE;
        const ht = grid[hoverTile.row][hoverTile.col];
        if (ht !== 'house') {
          if (ht === 'empty' && (inventory[selectedSlot] ?? 0) > 0) {
            ctx.save();
            ctx.globalAlpha = 0.55;
            ctx.drawImage(
              getTdSprite(selectedSlot === 'lever' ? 'lever_off' : selectedSlot),
              hx,
              hy,
              TD_TILE,
              TD_TILE,
            );
            ctx.restore();
          }
          ctx.strokeStyle = isMineableOre(ht)
            ? '#fde047'
            : ht === 'empty'
              ? pathMask[hoverTile.row]?.[hoverTile.col]
                ? '#4ade80'
                : '#86efac'
              : '#38bdf8';
          ctx.lineWidth = 3;
          ctx.strokeRect(hx + 2, hy + 2, TD_TILE - 4, TD_TILE - 4);
        }
      }

      // Coin pickups
      const coinImg = getTdSprite('coin');
      for (const c of coins) {
        const bob = Math.sin(worldTick * 7 + c.x) * 3;
        ctx.drawImage(coinImg, Math.floor(c.x - 11), Math.floor(c.y - 11 + bob), 22, 22);
      }

      // Enemies (scaled up for 1.5x larger tiles!)
      for (const en of enemies) {
        const isMega = en.kind === 'mega_creeper';
        const spr =
          isMega
            ? Math.floor(worldTick * 8) % 2 === 0 && en.hitFlash > 0
              ? 'mega_creeper_flash'
              : 'mega_creeper'
            : en.kind === 'creeper' && en.hissTimer > 0 && Math.floor(worldTick * 14) % 2 === 0
              ? 'creeper_flash'
              : en.kind;
        const img = getTdSprite(spr);
        const size = isMega ? 84 : en.kind === 'spider_jockey' ? 48 : 42;
        if (isMega) {
          const glow = 0.25 + Math.sin(worldTick * 8) * 0.14;
          ctx.fillStyle = `rgba(56,189,248,${glow.toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(en.x, en.y, 46, 0, Math.PI * 2);
          ctx.fill();
        }
        // Soft ground shadow
        ctx.fillStyle = 'rgba(0,0,0,0.28)';
        ctx.beginPath();
        ctx.ellipse(en.x, en.y + size * 0.36, size * 0.32, size * 0.14, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.drawImage(img, Math.floor(en.x - size / 2), Math.floor(en.y - size / 2), size, size);
        if (en.hitFlash > 0) {
          ctx.fillStyle = 'rgba(255,255,255,0.55)';
          ctx.fillRect(en.x - size * 0.35, en.y - size * 0.38, size * 0.7, size * 0.76);
        }
        // Mini HP bar
        if (en.hp < en.maxHp && !isMega) {
          ctx.fillStyle = 'rgba(0,0,0,0.75)';
          ctx.fillRect(en.x - 16, en.y - size * 0.56, 32, 5);
          ctx.fillStyle = '#ef4444';
          ctx.fillRect(en.x - 15, en.y - size * 0.56 + 1, Math.max(0, 30 * (en.hp / en.maxHp)), 3);
        }
      }

      // Dramatic Mega-Creeper Meltdown sprite (swelling, flashing wildly, vibrating!)
      if (bossSequence === 'hissing') {
        const progress = Math.max(0, Math.min(1, 1 - bossSequenceTimer / 2.6));
        const swell = 1 + progress * 0.95;
        const sz = Math.round(88 * swell);
        const flashRate = 10 + progress * 26;
        const useFlash = Math.floor(worldTick * flashRate) % 2 === 0;
        const jx = (Math.random() - 0.5) * (8 + progress * 22);
        const jy = (Math.random() - 0.5) * (8 + progress * 22);
        ctx.fillStyle = `rgba(255,255,255,${(0.18 + progress * 0.65).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(bossDeathPos.x + jx, bossDeathPos.y + jy, sz * 0.85, 0, Math.PI * 2);
        ctx.fill();
        ctx.drawImage(
          getTdSprite(useFlash ? 'mega_creeper_flash' : 'mega_creeper'),
          Math.floor(bossDeathPos.x + jx - sz / 2),
          Math.floor(bossDeathPos.y + jy - sz / 2),
          sz,
          sz,
        );
      }

      // Animated Mouse Pickaxe Swing FX when mining or hitting enemies!
      if (pickFx.timer > 0) {
        const pk = getTdSprite('diamond_pickaxe');
        const t = 1 - pickFx.timer / 0.22;
        ctx.save();
        ctx.translate(Math.floor(pickFx.x + 8), Math.floor(pickFx.y - 6));
        ctx.rotate(-0.9 + Math.sin(t * Math.PI) * 1.6);
        ctx.drawImage(pk, -18, -18, 28, 28);
        ctx.restore();
      }

      // Projectiles
      for (const p of projectiles) {
        if (p.kind === 'fireball') {
          ctx.fillStyle = '#f97316';
          ctx.beginPath();
          ctx.arc(p.x, p.y, 8, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#fde047';
          ctx.beginPath();
          ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
          ctx.fill();
        } else {
          const ang = Math.atan2(p.vy, p.vx);
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(ang);
          ctx.fillStyle = p.fromPlayerSide ? '#fef08a' : '#f8fafc';
          ctx.fillRect(-9, -2, 18, 4);
          ctx.fillStyle = p.fromPlayerSide ? '#ef4444' : '#cbd5e1';
          ctx.fillRect(6, -3.5, 5, 7);
          ctx.restore();
        }
      }

      // Particles
      for (const pt of particles) {
        ctx.fillStyle = pt.color;
        ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
      }

      // Floating texts
      ctx.font = 'bold 14px monospace';
      ctx.textAlign = 'center';
      for (const fl of floats) {
        ctx.globalAlpha = Math.min(1, fl.life * 1.4);
        ctx.fillStyle = '#000';
        ctx.fillText(fl.text, fl.x + 1, fl.y + 1);
        ctx.fillStyle = fl.color;
        ctx.fillText(fl.text, fl.x, fl.y);
      }
      ctx.globalAlpha = 1;
      void doorBeaconX;
      void doorBeaconY;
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
          <span className="rounded bg-[#1e293b] px-2 py-0.5 text-[#4ade80]" title="Huis HP">
            🏠 {hud.baseHp}%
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

      {/* Calm, compact Resource Strip */}
      <div className="flex flex-wrap items-center justify-center gap-4 border-b-2 border-[#1e293b] bg-[#0b1220] px-3 py-1 text-xs font-bold">
        <span className="flex items-center gap-1 text-[#86efac]" title="Hout">
          <SpriteIcon sprite="wood_tree" size={16} /> <strong>{hud.resources.wood}</strong>
        </span>
        <span className="flex items-center gap-1 text-[#cbd5e1]" title="Steen">
          <SpriteIcon sprite="stone_ore" size={16} /> <strong>{hud.resources.stone}</strong>
        </span>
        <span className="flex items-center gap-1 text-[#fde68a]" title="IJzer">
          <SpriteIcon sprite="iron_ore" size={16} /> <strong>{hud.resources.iron}</strong>
        </span>
        <span className="flex items-center gap-1 text-[#fca5a5]" title="Redstone">
          <SpriteIcon sprite="redstone_ore" size={16} /> <strong>{hud.resources.redstone}</strong>
        </span>
        <span className="flex items-center gap-1 text-[#67e8f9]" title="Diamant">
          <SpriteIcon sprite="diamond_ore" size={16} /> <strong>{hud.resources.diamond}</strong>
        </span>
        <span className="hidden text-[11px] text-slate-400 md:inline">
          · Klik erts = mijnen · Klik pad = plaatsen · Hendel = TNT · Dispenser = upgrade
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
          <div className="pointer-events-none absolute top-3 left-1/2 z-10 -translate-x-1/2 rounded-md border-[3px] border-[#fde047] bg-[#111827]/95 px-4 py-1.5 text-center text-xs font-black text-[#fde047] shadow-lg sm:text-sm">
            {hud.banner}
          </div>
        )}

        {/* Mega-Creeper Boss Health Bar */}
        {hud.phase === 'wave' && hud.bossActive && hud.bossSequence !== 'whiteout' && (
          <div className="pointer-events-none absolute top-14 left-1/2 z-10 w-[300px] max-w-[90vw] -translate-x-1/2 rounded-md border-[3px] border-[#4ade80] bg-[#052e16]/95 px-3 py-1.5 shadow-xl">
            <div className="mb-1 flex items-center justify-between text-[11px] font-black text-[#fef08a] sm:text-xs">
              <span>👑 MEGA-CREEPER EINDBAAS</span>
              <span className="tabular-nums">
                {hud.bossSequence === 'hissing' ? 'SSSS...!' : `${hud.bossHp}/${hud.bossMaxHp}`}
              </span>
            </div>
            <div className="h-3 w-full overflow-hidden rounded border border-black bg-[#0f172a]">
              <div
                className={`h-full transition-all duration-100 ${
                  hud.bossSequence === 'hissing'
                    ? 'animate-pulse bg-white'
                    : 'bg-gradient-to-r from-[#22c55e] via-[#84cc16] to-[#facc15]'
                }`}
                style={{
                  width: `${
                    hud.bossSequence === 'hissing'
                      ? 100
                      : Math.max(0, Math.min(100, (hud.bossHp / Math.max(1, hud.bossMaxHp)) * 100))
                  }%`,
                }}
              />
            </div>
          </div>
        )}

        {/* 3-Second Blinding White Light Flash After Mega-Creeper Explosion */}
        {hud.bossSequence === 'whiteout' && (
          <div
            className="pointer-events-none fixed inset-0 z-50 bg-white"
            style={{ opacity: hud.whiteoutAlpha }}
          />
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
                Welkom <strong>{playerName}</strong>! Bescherm het gezellige Minecraft-huisje met tuintje aan het einde van het S-parcours. Mijn blokken en bouw muren, Dispensers en Redstone-vallen gewoon met je muis!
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
                    const isWaterMaxed = item.key === 'water' && hud.waterAcquired >= 1;
                    const isDispMaxed = item.key === 'dispenser' && hud.totalDispensers >= 1;
                    const isMaxed = isWaterMaxed || isDispMaxed;
                    const affordable = canAfford(hud.resources, item.cost) && !isMaxed;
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
                              {item.key === 'water'
                                ? `${hud.waterAcquired}/1`
                                : item.key === 'dispenser'
                                  ? `${hud.totalDispensers}/1`
                                  : `+${item.amount}`}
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
                          {isMaxed
                            ? 'Max 1/1 bereikt'
                            : `Craft (${hud.inventory[item.key] ?? 0} in bezit)`}
                        </button>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
                  {TD_SHOP_OFFERS.map((offer) => {
                    const isWaterMaxed = offer.placeable === 'water' && hud.waterAcquired >= 1;
                    const canBuy =
                      hud.coins >= offer.price &&
                      !isWaterMaxed &&
                      (!offer.healBase || hud.baseHp < hud.baseMaxHp);
                    return (
                      <div
                        key={offer.id}
                        className="flex flex-col items-center justify-between rounded border-2 border-[#475569] bg-[#0f172a] p-3 text-center"
                      >
                        <SpriteIcon sprite={offer.sprite} size={32} />
                        <div className="mt-1.5 text-xs font-black text-white">{offer.label}</div>
                        <div className="mt-0.5 text-[11px] font-black text-[#fde047]">
                          {offer.placeable === 'water'
                            ? `🪙 ${offer.price} · ${hud.waterAcquired}/1`
                            : `🪙 ${offer.price} munten`}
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
                          {isWaterMaxed ? 'Max 1/1' : 'Koop'}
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
          <div className="absolute inset-0 z-30 flex items-center justify-center bg-slate-950/85 p-4">
            <div className="w-full max-w-[480px] rounded-lg border-4 border-[#fde047] bg-[#1e293b] p-6 text-center shadow-2xl">
              <h2
                className={`mb-2 text-2xl font-black sm:text-3xl ${
                  hud.phase === 'victory' ? 'text-[#4ade80]' : 'text-[#f87171]'
                }`}
              >
                {hud.phase === 'victory'
                  ? '💥 MEGA-CREEPER VERSLAGEN!'
                  : '💀 HUIS GEVALLEN'}
              </h2>
              <p className="mb-3 text-sm font-bold text-slate-200">
                {hud.phase === 'victory'
                  ? `BOEM!! Je hebt je gezellige huisje met tuintje gered en alle ${hud.maxWaves} golven op ${TD_MAP_META[hud.mapId].name} overleefd! Eindscore: ${hud.score}`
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
                  🏠 BEGINSCHERM
                </button>
              </div>
            </div>
          </div>
        )}
        {/* Compact Dispenser 3-Level Upgrade Card */}
        {hud.selectedDispenser && !hud.workshopOpen && (hud.phase === 'prep' || hud.phase === 'wave' || hud.phase === 'workshop') && (() => {
          const cur = TD_DISPENSER_LEVELS[hud.selectedDispenser.level];
          const nextLvl = hud.selectedDispenser.level < 3 ? ((hud.selectedDispenser.level + 1) as 2 | 3) : null;
          const next = nextLvl ? TD_DISPENSER_LEVELS[nextLvl] : null;
          const canUp = Boolean(cur.upgradeCost && canAfford(hud.resources, cur.upgradeCost));
          const costStr = cur.upgradeCost
            ? (Object.keys(cur.upgradeCost) as TdResourceKey[])
                .map((k) => {
                  const lbl =
                    k === 'wood' ? 'Hout' : k === 'stone' ? 'Steen' : k === 'iron' ? 'IJzer' : k === 'redstone' ? 'Redstone' : 'Diamant';
                  return `${cur.upgradeCost![k]} ${lbl}`;
                })
                .join(' · ')
            : '';
          return (
            <div className="absolute bottom-3 left-1/2 z-20 w-[330px] max-w-[92vw] -translate-x-1/2 rounded-lg border-[3px] border-[#fde047] bg-[#0f172a]/95 p-3 shadow-2xl">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <SpriteIcon sprite={cur.sprite} size={30} />
                  <div>
                    <div className="text-xs font-black text-[#fde047]">{cur.name}</div>
                    <div className="text-[10px] font-bold text-slate-300">
                      Schade {cur.dmg} · Bereik {cur.rangeTiles} · {cur.cooldown.toFixed(2)}s
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => apiRef.current?.closeDispenserPanel()}
                  className="cursor-pointer rounded border border-[#475569] bg-[#1e293b] px-2 py-0.5 text-xs font-black text-slate-200 hover:bg-[#334155]"
                >
                  ✕
                </button>
              </div>
              {next ? (
                <div className="mt-2 rounded border border-[#334155] bg-[#1e293b] p-2">
                  <div className="text-[11px] font-black text-[#a5f3fc]">
                    Volgende: {next.name} (Schade {next.dmg} · Bereik {next.rangeTiles} · {next.kind === 'fireball' ? 'Vuurbal!' : `${next.cooldown.toFixed(2)}s`})
                  </div>
                  <div className="mt-0.5 text-[10px] font-bold text-[#fde68a]">Kost: {costStr}</div>
                  <div className="mt-2 flex gap-2">
                    <button
                      type="button"
                      disabled={!canUp}
                      onClick={() => apiRef.current?.upgradeDispenser()}
                      className={`flex-1 rounded border-2 px-2 py-1 text-xs font-black ${
                        canUp
                          ? 'cursor-pointer border-[#4ade80] bg-[#16a34a] text-white hover:bg-[#15803d]'
                          : 'cursor-not-allowed border-[#334155] bg-[#0f172a] text-slate-500'
                      }`}
                    >
                      ⬆ UPGRADE NAAR LV.{nextLvl}
                    </button>
                    <button
                      type="button"
                      onClick={() => apiRef.current?.removeSelectedDispenser()}
                      className="cursor-pointer rounded border-2 border-[#7f1d1d] bg-[#450a0a] px-2 py-1 text-xs font-black text-[#fecaca] hover:bg-[#7f1d1d]"
                    >
                      Verwijder
                    </button>
                  </div>
                </div>
              ) : (
                <div className="mt-2 flex items-center justify-between gap-2 rounded border border-[#22d3ee] bg-[#083344] px-2 py-1.5">
                  <span className="text-[11px] font-black text-[#a5f3fc]">★ MAX LEVEL (Vuurballen!)</span>
                  <button
                    type="button"
                    onClick={() => apiRef.current?.removeSelectedDispenser()}
                    className="cursor-pointer rounded border border-[#7f1d1d] bg-[#450a0a] px-2 py-0.5 text-[10px] font-black text-[#fecaca] hover:bg-[#7f1d1d]"
                  >
                    Verwijder
                  </button>
                </div>
              )}
            </div>
          );
        })()}
      </div>

      {/* Calm, uncluttered Bottom Visual Hotbar (7 Core Slots + Crafted Extras indicator) */}
      <div className="border-t-[3px] border-[#334155] bg-[#111827] px-2 py-1.5">
        <div className="mx-auto flex max-w-[780px] flex-wrap items-center justify-center gap-1.5">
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

          {/* Only show extra crafted traps when the player actually owns one (keeps bar super calm!) */}
          {TD_EXTRA_KEYS.filter((k) => (hud.inventory[k] ?? 0) > 0).map((key) => {
            const meta = TD_PLACEABLE_MAP[key];
            const active = hud.selectedSlot === key;
            const count = hud.inventory[key] ?? 0;
            return (
              <button
                key={key}
                type="button"
                onClick={() => apiRef.current?.selectItem(key)}
                title={`${meta.label}: ${meta.desc}`}
                className={`relative flex h-12 w-12 cursor-pointer flex-col items-center justify-center rounded border-2 transition-all sm:h-14 sm:w-14 ${
                  active
                    ? 'scale-105 border-[#f97316] bg-[#7c2d12] shadow-[0_0_10px_rgba(249,115,22,0.7)]'
                    : 'border-[#475569] bg-[#0f172a] hover:border-[#94a3b8]'
                }`}
              >
                <SpriteIcon sprite={meta.sprite} size={24} />
                <span className="mt-0.5 text-[9px] font-black text-[#fed7aa] tabular-nums">
                  {count}
                </span>
              </button>
            );
          })}
        </div>
        {activeMeta && hud.phase !== 'menu' && (
          <div className="mt-1 text-center text-[10px] font-bold text-slate-300 sm:text-[11px]">
            <strong className="text-[#fde047]">{activeMeta.label}</strong> — {activeMeta.desc}
          </div>
        )}
      </div>
    </div>
  );
};
