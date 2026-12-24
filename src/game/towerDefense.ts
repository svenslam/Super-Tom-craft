// Self-contained Minecraft-style 2D Top-Down Tower Defense & Survival Engine Helpers
// 100% procedural pixel-art sprites (off-screen canvases + matrix arrays) & Web Audio synthesizer.

export const TD_COLS = 26;
export const TD_ROWS = 16;
export const TD_TILE = 32;
export const TD_WIDTH = TD_COLS * TD_TILE; // 832
export const TD_HEIGHT = TD_ROWS * TD_TILE; // 512

export type TdMapId = 'plains' | 'canyon' | 'nether';
export type TdDifficulty = 'easy' | 'normal' | 'hard';
export type TdPhase = 'menu' | 'prep' | 'wave' | 'workshop' | 'victory' | 'gameover';

export type TdTileType =
  | 'empty'
  | 'water'
  | 'lava'
  | 'rock'
  | 'spawn'
  | 'beacon'
  | 'stone_ore'
  | 'wood_tree'
  | 'iron_ore'
  | 'redstone_ore'
  | 'diamond_ore'
  | 'wood_wall'
  | 'stone_wall'
  | 'obsidian_wall'
  | 'dispenser'
  | 'fire_dispenser'
  | 'door_closed'
  | 'door_open'
  | 'spike_trap'
  | 'boulder_trap'
  | 'lava_gate'
  | 'lever'
  | 'pressure_plate'
  | 'tnt'
  | 'super_tnt'
  | 'crafting_table';

export type TdResourceKey = 'wood' | 'stone' | 'iron' | 'redstone' | 'diamond';

export type TdPlaceableKey =
  | 'wood_wall'
  | 'stone_wall'
  | 'obsidian_wall'
  | 'dispenser'
  | 'fire_dispenser'
  | 'door_closed'
  | 'spike_trap'
  | 'lever'
  | 'tnt'
  | 'pressure_plate'
  | 'boulder_trap'
  | 'lava_gate'
  | 'super_tnt'
  | 'crafting_table';

export interface TdPlaceableMeta {
  key: TdPlaceableKey;
  label: string;
  shortLabel: string;
  desc: string;
  sprite: string;
  cost: Partial<Record<TdResourceKey, number>>;
  amount: number;
  hotkey?: string;
}

export const TD_HOTBAR_KEYS: TdPlaceableKey[] = [
  'wood_wall',
  'stone_wall',
  'obsidian_wall',
  'dispenser',
  'fire_dispenser',
  'door_closed',
  'spike_trap',
  'lever',
  'tnt',
];

export const TD_EXTRA_KEYS: TdPlaceableKey[] = [
  'pressure_plate',
  'boulder_trap',
  'lava_gate',
  'super_tnt',
  'crafting_table',
];

export const TD_ALL_PLACEABLES: TdPlaceableMeta[] = [
  {
    key: 'wood_wall',
    label: 'Houten Muur',
    shortLabel: 'Houtmuur',
    desc: 'Snelle barricade om vijanden om te leiden',
    sprite: 'wood_wall',
    cost: { wood: 2 },
    amount: 2,
    hotkey: '1',
  },
  {
    key: 'stone_wall',
    label: 'Stenen Muur',
    shortLabel: 'Steenmuur',
    desc: 'Sterke verdedigingsmuur tegen Zombies & Creepers',
    sprite: 'stone_wall',
    cost: { stone: 2 },
    amount: 2,
    hotkey: '2',
  },
  {
    key: 'obsidian_wall',
    label: 'Diamant-Obsidian Muur',
    shortLabel: 'Diamantmuur',
    desc: 'Explosiebestendige muur tegen Creepers!',
    sprite: 'obsidian_wall',
    cost: { stone: 2, diamond: 1 },
    amount: 2,
    hotkey: '3',
  },
  {
    key: 'dispenser',
    label: 'Dispenser (Pijlen)',
    shortLabel: 'Dispenser',
    desc: 'Schiet automatisch pijlen naar vijanden',
    sprite: 'dispenser',
    cost: { wood: 2, stone: 3, redstone: 1 },
    amount: 1,
    hotkey: '4',
  },
  {
    key: 'fire_dispenser',
    label: 'Super-Dispenser (Vuur)',
    shortLabel: 'Vuur-Disp.',
    desc: 'Upgrade met diamant: schiet explosieve vuurballen!',
    sprite: 'fire_dispenser',
    cost: { stone: 3, iron: 2, redstone: 2, diamond: 1 },
    amount: 1,
    hotkey: '5',
  },
  {
    key: 'door_closed',
    label: 'Redstone Deur',
    shortLabel: 'Deur',
    desc: 'Open/sluit via hendel of drukplaat om de horde te sturen',
    sprite: 'door_closed',
    cost: { wood: 2, iron: 1 },
    amount: 1,
    hotkey: '6',
  },
  {
    key: 'spike_trap',
    label: 'Stekelval (Speren)',
    shortLabel: 'Stekels',
    desc: 'Redstone vloersperen met hoge schade',
    sprite: 'spike_trap',
    cost: { stone: 1, iron: 2, redstone: 1 },
    amount: 1,
    hotkey: '7',
  },
  {
    key: 'lever',
    label: 'Redstone Hendel',
    shortLabel: 'Hendel',
    desc: 'Klik om nabije deuren, stekels, rotsen & lava te activeren',
    sprite: 'lever_off',
    cost: { wood: 1, redstone: 1 },
    amount: 2,
    hotkey: '8',
  },
  {
    key: 'tnt',
    label: 'TNT Bom',
    shortLabel: 'TNT',
    desc: 'Klik om direct af te laten gaan (grote explosie)',
    sprite: 'tnt',
    cost: { stone: 1, redstone: 2 },
    amount: 1,
    hotkey: '9',
  },
  {
    key: 'pressure_plate',
    label: 'Drukplaat',
    shortLabel: 'Drukplaat',
    desc: 'Activeert automatisch nabije vallen als vijanden erop lopen',
    sprite: 'pressure_plate',
    cost: { stone: 2, redstone: 1 },
    amount: 2,
  },
  {
    key: 'boulder_trap',
    label: 'Rolrots-Val',
    shortLabel: 'Rolrots',
    desc: 'Laat een gigantische steen neerkomen op de horde (3x3)',
    sprite: 'boulder_trap',
    cost: { stone: 4, iron: 1, redstone: 1 },
    amount: 1,
  },
  {
    key: 'lava_gate',
    label: 'Lava-Sluis',
    shortLabel: 'Lavapoort',
    desc: 'Laat stromende lava vrij bij Redstone-signaal!',
    sprite: 'lava_gate',
    cost: { stone: 2, iron: 2, redstone: 2 },
    amount: 1,
  },
  {
    key: 'super_tnt',
    label: 'Super-TNT',
    shortLabel: 'Super-TNT',
    desc: 'Diamanten megabom die bijna elke golf wegvaagt!',
    sprite: 'super_tnt',
    cost: { redstone: 3, diamond: 1 },
    amount: 1,
  },
  {
    key: 'crafting_table',
    label: 'Werkbank',
    shortLabel: 'Werkbank',
    desc: 'Plaats op de kaart en klik erop om direct te craften',
    sprite: 'crafting_table',
    cost: { wood: 4 },
    amount: 1,
  },
];

export const TD_PLACEABLE_MAP: Record<TdPlaceableKey, TdPlaceableMeta> =
  TD_ALL_PLACEABLES.reduce(
    (acc, item) => {
      acc[item.key] = item;
      return acc;
    },
    {} as Record<TdPlaceableKey, TdPlaceableMeta>,
  );

export const TD_SHOP_OFFERS: Array<{
  id: string;
  label: string;
  sprite: string;
  price: number;
  resource?: TdResourceKey;
  placeable?: TdPlaceableKey;
  amount: number;
  healBase?: number;
}> = [
  { id: 'buy_wood', label: '+4 Hout', sprite: 'wood_tree', price: 20, resource: 'wood', amount: 4 },
  { id: 'buy_stone', label: '+4 Steen', sprite: 'stone_ore', price: 25, resource: 'stone', amount: 4 },
  { id: 'buy_iron', label: '+2 IJzer', sprite: 'iron_ore', price: 35, resource: 'iron', amount: 2 },
  { id: 'buy_redstone', label: '+2 Redstone', sprite: 'redstone_ore', price: 40, resource: 'redstone', amount: 2 },
  { id: 'buy_diamond', label: '+1 Diamant', sprite: 'diamond_ore', price: 75, resource: 'diamond', amount: 1 },
  { id: 'buy_tnt', label: '+1 TNT', sprite: 'tnt', price: 50, placeable: 'tnt', amount: 1 },
  { id: 'repair_base', label: '+25% Basis HP', sprite: 'beacon', price: 45, amount: 25, healBase: 25 },
];

export const TD_MAP_META: Record<
  TdMapId,
  { name: string; sub: string; bg: string; accent: string; ground: string }
> = {
  plains: {
    name: 'Grasland (Plains)',
    sub: 'Riviertjes, bomen & veel grondstoffen',
    bg: '#4d7c2b',
    accent: '#22c55e',
    ground: 'grass',
  },
  canyon: {
    name: 'Kloof (Canyon)',
    sub: 'Smalle doorgangen & oases vol erts',
    bg: '#b45309',
    accent: '#f59e0b',
    ground: 'sand_floor',
  },
  nether: {
    name: 'Nether-Rand',
    sub: 'Lavapoelen, veel redstone & diamanten',
    bg: '#450a0a',
    accent: '#ef4444',
    ground: 'nether_floor',
  },
};

export const TD_DIFFICULTY_META: Record<
  TdDifficulty,
  {
    name: string;
    prepSeconds: number;
    hpMult: number;
    speedMult: number;
    startCoins: number;
    maxWaves: number;
    color: string;
  }
> = {
  easy: {
    name: 'Makkelijk',
    prepSeconds: 60,
    hpMult: 0.85,
    speedMult: 0.9,
    startCoins: 110,
    maxWaves: 5,
    color: '#22c55e',
  },
  normal: {
    name: 'Normaal',
    prepSeconds: 45,
    hpMult: 1.0,
    speedMult: 1.0,
    startCoins: 80,
    maxWaves: 6,
    color: '#f59e0b',
  },
  hard: {
    name: 'Moeilijk',
    prepSeconds: 30,
    hpMult: 1.25,
    speedMult: 1.12,
    startCoins: 60,
    maxWaves: 7,
    color: '#ef4444',
  },
};

// ---------------------------------------------------------------------------
// Built-in Retro 8-bit / 16-bit AudioContext Synthesizer (Zero external files)
// ---------------------------------------------------------------------------
export class TdRetroAudio {
  private ctx: AudioContext | null = null;
  private muted = false;

  unlock() {
    if (this.muted) return;
    if (!this.ctx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (AC) {
        this.ctx = new AC();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  setMuted(m: boolean) {
    this.muted = m;
  }

  isMuted(): boolean {
    return this.muted;
  }

  private tone(
    freq: number,
    endFreq: number,
    duration: number,
    type: OscillatorType = 'square',
    gainPeak = 0.08,
    delay = 0,
  ) {
    if (this.muted) return;
    this.unlock();
    const ctx = this.ctx;
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  private noise(duration: number, gainPeak = 0.12, lowpassFreq = 1200, delay = 0) {
    if (this.muted) return;
    this.unlock();
    const ctx = this.ctx;
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const len = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(lowpassFreq, now);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(gainPeak, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
    src.stop(now + duration + 0.02);
  }

  mineHit() {
    this.tone(240, 120, 0.07, 'square', 0.06);
    this.noise(0.04, 0.05, 1800);
  }

  blockBreak() {
    this.noise(0.11, 0.1, 1400);
    this.tone(180, 90, 0.1, 'triangle', 0.08);
  }

  placeBlock() {
    this.tone(160, 260, 0.06, 'triangle', 0.09);
  }

  shootArrow() {
    this.tone(680, 240, 0.08, 'sawtooth', 0.05);
    this.noise(0.05, 0.04, 2400);
  }

  shootFireball() {
    this.tone(280, 110, 0.16, 'sawtooth', 0.08);
    this.noise(0.14, 0.09, 900);
  }

  creeperHiss() {
    this.noise(0.32, 0.09, 3600);
  }

  explosion(big = false) {
    this.noise(big ? 0.55 : 0.32, big ? 0.2 : 0.14, big ? 650 : 900);
    this.tone(big ? 110 : 140, 32, big ? 0.45 : 0.26, 'sawtooth', big ? 0.14 : 0.1);
  }

  redstoneClick() {
    this.tone(920, 620, 0.04, 'square', 0.06);
    this.tone(540, 740, 0.04, 'square', 0.05, 0.04);
  }

  boulderCrush() {
    this.noise(0.28, 0.18, 480);
    this.tone(95, 36, 0.28, 'triangle', 0.14);
  }

  spikeJab() {
    this.tone(480, 980, 0.06, 'square', 0.06);
    this.noise(0.06, 0.06, 2200);
  }

  coinPickup() {
    this.tone(880, 880, 0.05, 'square', 0.05);
    this.tone(1320, 1320, 0.1, 'square', 0.05, 0.05);
  }

  craftItem() {
    this.tone(440, 660, 0.08, 'triangle', 0.08);
    this.tone(660, 880, 0.12, 'triangle', 0.08, 0.07);
  }

  buyItem() {
    this.tone(587, 880, 0.08, 'square', 0.06);
    this.tone(880, 1174, 0.11, 'square', 0.06, 0.07);
  }

  playerHit() {
    this.tone(190, 80, 0.14, 'sawtooth', 0.09);
  }

  baseHit() {
    this.tone(140, 55, 0.22, 'sawtooth', 0.12);
  }

  waveStart() {
    this.tone(330, 330, 0.1, 'square', 0.07);
    this.tone(440, 440, 0.12, 'square', 0.07, 0.11);
    this.tone(554, 659, 0.22, 'square', 0.08, 0.24);
  }

  waveClear() {
    this.tone(523, 523, 0.1, 'triangle', 0.09);
    this.tone(659, 659, 0.1, 'triangle', 0.09, 0.1);
    this.tone(784, 784, 0.14, 'triangle', 0.09, 0.2);
    this.tone(1046, 1046, 0.26, 'triangle', 0.1, 0.34);
  }

  victory() {
    const notes = [523, 659, 784, 1046, 988, 1046];
    notes.forEach((n, i) => {
      this.tone(n, n, i === notes.length - 1 ? 0.35 : 0.12, 'square', 0.08, i * 0.12);
    });
  }

  gameOver() {
    this.tone(330, 290, 0.18, 'sawtooth', 0.08);
    this.tone(260, 190, 0.22, 'sawtooth', 0.08, 0.19);
    this.tone(175, 90, 0.36, 'sawtooth', 0.09, 0.42);
  }
}

// ---------------------------------------------------------------------------
// Procedural Pixel-Art Sprite Generator (Off-Screen Canvases + Matrix Arrays)
// ---------------------------------------------------------------------------
function makeSprite(
  matrix: string[],
  palette: Record<string, string>,
  scale = 2,
): HTMLCanvasElement {
  const h = matrix.length;
  const w = matrix[0].length;
  const c = document.createElement('canvas');
  c.width = w * scale;
  c.height = h * scale;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  for (let y = 0; y < h; y++) {
    const row = matrix[y];
    for (let x = 0; x < w; x++) {
      const ch = row[x];
      if (ch === '.' || ch === ' ') continue;
      const col = palette[ch];
      if (!col) continue;
      ctx.fillStyle = col;
      ctx.fillRect(x * scale, y * scale, scale, scale);
    }
  }
  return c;
}

const spriteCache = new Map<string, HTMLCanvasElement>();

export function getTdSprite(key: string): HTMLCanvasElement {
  const cached = spriteCache.get(key);
  if (cached) return cached;
  const built = buildSprite(key);
  spriteCache.set(key, built);
  return built;
}

function makePatternCanvas(
  base: string,
  accents: Array<{ x: number; y: number; w: number; h: number; c: string }>,
): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 32;
  c.height = 32;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 32, 32);
  for (const a of accents) {
    ctx.fillStyle = a.c;
    ctx.fillRect(a.x * 2, a.y * 2, a.w * 2, a.h * 2);
  }
  return c;
}

function makeOreCanvas(base: string, dark: string, vein: string, shine: string): HTMLCanvasElement {
  return makeSprite(
    [
      'DDDDDDDDDDDDDDDD',
      'DbbbbbbbbbbbbbbD',
      'Db..VV..bbbbVVbD',
      'Db.VSb..bbbbVSbD',
      'Db..bb..bb..bbbD',
      'DbbbbbVVbb..bbbD',
      'DbbbbVVSbbbbbbbD',
      'Db..bbVVbbb..bbD',
      'Db..bbbbbb..VVbD',
      'Dbbbbbbb..bVSbbD',
      'DbbVVbb...bbbbbD',
      'DbVSbbbVVbbbbbbD',
      'DbVbbbVVSb..bbbD',
      'Dbbbbbbbb...bbbD',
      'DbbbbbbbbbbbbbbD',
      'DDDDDDDDDDDDDDDD',
    ].map((r) => r.replace(/\./g, 'b')),
    { D: dark, b: base, V: vein, S: shine },
    2,
  );
}

function buildSprite(key: string): HTMLCanvasElement {
  switch (key) {
    case 'grass':
      return makePatternCanvas('#5a8f33', [
        { x: 1, y: 2, w: 2, h: 1, c: '#6da83f' },
        { x: 9, y: 5, w: 2, h: 1, c: '#4c7a2a' },
        { x: 4, y: 11, w: 2, h: 1, c: '#74b344' },
        { x: 12, y: 12, w: 2, h: 1, c: '#4a7528' },
        { x: 6, y: 3, w: 1, h: 1, c: '#7fc24a' },
        { x: 13, y: 2, w: 1, h: 2, c: '#4f7d2b' },
        { x: 2, y: 8, w: 1, h: 2, c: '#4f7d2b' },
        { x: 10, y: 9, w: 2, h: 1, c: '#6da83f' },
      ]);
    case 'sand_floor':
      return makePatternCanvas('#d49a52', [
        { x: 2, y: 2, w: 3, h: 1, c: '#e0ad69' },
        { x: 8, y: 6, w: 3, h: 1, c: '#bd833e' },
        { x: 1, y: 11, w: 2, h: 1, c: '#c48a44' },
        { x: 10, y: 13, w: 4, h: 1, c: '#e3b576' },
        { x: 5, y: 9, w: 1, h: 1, c: '#b07635' },
        { x: 13, y: 3, w: 2, h: 1, c: '#c78f48' },
      ]);
    case 'nether_floor':
      return makePatternCanvas('#5e2323', [
        { x: 1, y: 1, w: 3, h: 2, c: '#4b1b1b' },
        { x: 7, y: 3, w: 3, h: 2, c: '#702b2b' },
        { x: 3, y: 8, w: 4, h: 2, c: '#471818' },
        { x: 11, y: 9, w: 3, h: 2, c: '#7a2f2f' },
        { x: 6, y: 13, w: 4, h: 1, c: '#3f1515' },
        { x: 12, y: 2, w: 2, h: 2, c: '#6c2929' },
      ]);
    case 'water':
      return makePatternCanvas('#2563eb', [
        { x: 1, y: 3, w: 5, h: 1, c: '#60a5fa' },
        { x: 8, y: 7, w: 6, h: 1, c: '#3b82f6' },
        { x: 2, y: 12, w: 6, h: 1, c: '#93c5fd' },
        { x: 10, y: 2, w: 4, h: 1, c: '#1d4ed8' },
        { x: 4, y: 8, w: 3, h: 1, c: '#1e40af' },
      ]);
    case 'lava':
      return makePatternCanvas('#ea580c', [
        { x: 1, y: 2, w: 5, h: 2, c: '#facc15' },
        { x: 9, y: 1, w: 5, h: 2, c: '#f97316' },
        { x: 4, y: 8, w: 6, h: 2, c: '#fde047' },
        { x: 0, y: 12, w: 4, h: 2, c: '#c2410c' },
        { x: 11, y: 11, w: 4, h: 2, c: '#fb923c' },
        { x: 6, y: 5, w: 3, h: 2, c: '#dc2626' },
      ]);
    case 'rock':
      return makeSprite(
        [
          'DDDDDDDDDDDDDDDD',
          'DGGGGLLLLGGGGGGD',
          'DGLLGLLLLGGDDDDD',
          'DGGGGGGGGDDDDGGD',
          'DGGGGDDGGGGGGGLD',
          'DGDDDDDGGGGGGGLD',
          'DGGGGGGGGGGDDDDD',
          'DGLLGGGGGGGGGGGD',
          'DGLGGGGDDDDGGGGD',
          'DGGGGGGDDDDDGGGD',
          'DGGDDDDGGGGGGGGD',
          'DGGGGGGGGLLGGGGD',
          'DGGGGGGGGLLGGDDD',
          'DGGDDDDDGGGGGGGD',
          'DGGGGGGGGDDDDGGD',
          'DDDDDDDDDDDDDDDD',
        ],
        { D: '#334155', G: '#475569', L: '#64748b' },
      );
    case 'stone_ore':
      return makeOreCanvas('#78716c', '#44403c', '#9ca3af', '#d1d5db');
    case 'iron_ore':
      return makeOreCanvas('#78716c', '#44403c', '#d6b48c', '#fde68a');
    case 'redstone_ore':
      return makeOreCanvas('#737373', '#404040', '#dc2626', '#fca5a5');
    case 'diamond_ore':
      return makeOreCanvas('#6b7280', '#374151', '#06b6d4', '#cffafe');
    case 'wood_tree':
      return makeSprite(
        [
          '....LLLLLLLL....',
          '..LLGGGGGGGGLL..',
          '.LGGLLLLGGGGGGD.',
          'LGGGLLLLGGGDDDD.',
          'LGGGGGGGGGDDDDD.',
          '.LGGGGGGDDDDDD..',
          '..LGGGTTTTTTD...',
          '...GGGBBBBBG....',
          '.....BTTTTB.....',
          '.....BTTTTB.....',
          '.....BTTTTB.....',
          '.....BTtTTB.....',
          '.....BTTTTB.....',
          '....BBTTTTBB....',
          '...BBBBBBBBBB...',
          '................',
        ],
        { L: '#4ade80', G: '#15803d', D: '#14532d', T: '#92400e', t: '#b45309', B: '#451a03' },
      );
    case 'wood_wall':
      return makeSprite(
        [
          'BBBBBBBBBBBBBBBB',
          'BWWWWWWBWWWWWWWB',
          'BWWWWwWBWWwWWWWB',
          'BBBBBBBBBBBBBBBB',
          'BWWWBWWWWWWBWWWB',
          'BWwWBWWwWWWBWWwB',
          'BBBBBBBBBBBBBBBB',
          'BWWWWWWBWWWWWWWB',
          'BWwWWWWBWWWWwWWB',
          'BBBBBBBBBBBBBBBB',
          'BWWWBWWWWWWBWWWB',
          'BWWWBWWwWWWBWwWB',
          'BBBBBBBBBBBBBBBB',
          'BWWWWWWBWWWWWWWB',
          'BWWWWWWBWWWWWWWB',
          'BBBBBBBBBBBBBBBB',
        ],
        { B: '#5c2d0c', W: '#b4743b', w: '#d49558' },
      );
    case 'stone_wall':
      return makeSprite(
        [
          'DDDDDDDDDDDDDDDD',
          'DLLLLLLLDLLLLLLD',
          'DLGGGGGGDLGGGGGD',
          'DLGGGGGGDLGGGGGD',
          'DDDDDDDDDDDDDDDD',
          'DLLLDLLLLLLLDLLD',
          'DLGGDLGGGGGGDLGD',
          'DLGGDLGGGGGGDLGD',
          'DDDDDDDDDDDDDDDD',
          'DLLLLLLLDLLLLLLD',
          'DLGGGGGGDLGGGGGD',
          'DLGGGGGGDLGGGGGD',
          'DDDDDDDDDDDDDDDD',
          'DLLLDLLLLLLLDLLD',
          'DLGGDLGGGGGGDLGD',
          'DDDDDDDDDDDDDDDD',
        ],
        { D: '#334155', G: '#94a3b8', L: '#cbd5e1' },
      );
    case 'obsidian_wall':
      return makeSprite(
        [
          'BBBBBBBBBBBBBBBB',
          'BPCCCCCPPPPCCCCB',
          'BCPPPPCPPPCPPPPB',
          'BCPPPPPPPCPCCCCB',
          'BPPPPPPDDPPPPPPB',
          'BPPPPPDCWDPPPPPB',
          'BPPPDDDCWCDDDPPB',
          'BPPDCWCCCCCWCDPB',
          'BPPDCWCCCCCWCDPB',
          'BPPPDDDCWCDDDPPB',
          'BPPPPPDCWDPPPPPB',
          'BPPPPPPDDPPPPPPB',
          'BCCCCCPPPPCCCCPB',
          'BCPPPPCPPPCPPPPB',
          'BPCCCCPPPPPPCCCB',
          'BBBBBBBBBBBBBBBB',
        ],
        { B: '#090617', P: '#2e1065', C: '#4c1d95', D: '#06b6d4', W: '#cffafe' },
      );
    case 'dispenser':
      return makeSprite(
        [
          'DDDDDDDDDDDDDDDD',
          'DLLLLLLLLLLLLLLD',
          'DLGGGGGGGGGGGGGD',
          'DLGGGDDDDDDGGGGD',
          'DLGGDbbbbbbDGGGD',
          'DLGGDbBBBBbDGGGD',
          'DLGGDbBBBBbDGGGD',
          'DLGGDbbbbbbDGGGD',
          'DLGGGDDDDDDGGGGD',
          'DLGGGGGGGGGGGGGD',
          'DLGGGGGDDGGGGGGD',
          'DLGGGGDbbDGGGGGD',
          'DLGGGGDbbDGGGGGD',
          'DLGGGGGDDGGGGGGD',
          'DLGGGGGGGGGGGGGD',
          'DDDDDDDDDDDDDDDD',
        ],
        { D: '#1f2937', L: '#9ca3af', G: '#6b7280', b: '#111827', B: '#030712' },
      );
    case 'fire_dispenser':
      return makeSprite(
        [
          'DDDDDDDDDDDDDDDD',
          'DCCCCLLLLLLCCCCD',
          'DCGOOOOOOOOOOGCD',
          'DCOOGDDDDDDGOOCD',
          'DCOGDFFFFFFDGOCD',
          'DCOGDYYRRYYDGOCD',
          'DCOGDYRRRRRDGOCD',
          'DCOGDFFFFFFDGOCD',
          'DCOOGDDDDDDGOOCD',
          'DCGOOOOOOOOOOGCD',
          'DGGGGGGDDGGGGGGD',
          'DGGGGGDFFDGGGGGD',
          'DGGGGGDYYDGGGGGD',
          'DGGGGGGDDGGGGGGD',
          'DCCCCGGGGGGCCCCD',
          'DDDDDDDDDDDDDDDD',
        ],
        { D: '#111827', C: '#06b6d4', L: '#cffafe', O: '#ea580c', G: '#475569', F: '#7c2d12', R: '#ef4444', Y: '#fde047' },
      );
    case 'door_closed':
      return makeSprite(
        [
          'DDDDDDDDDDDDDDDD',
          'DWWWWWWWWWWWWWWD',
          'DWBBBBBBBBBBBBWD',
          'DWBIIBBBBBBIIBWD',
          'DWBIIBBBBBBIIBWD',
          'DWBBBBBBBBBBBBWD',
          'DWBBBBBBBBBBBBWD',
          'DWBBBBBBBBBYYBWD',
          'DWBBBBBBBBBYYBWD',
          'DWBBBBBBBBBBBBWD',
          'DWBBBBBBBBBBBBWD',
          'DWBBBBBBBBBBBBWD',
          'DWBBBBBBBBBBBBWD',
          'DWBBBBBBBBBBBBWD',
          'DWWWWWWWWWWWWWWD',
          'DDDDDDDDDDDDDDDD',
        ],
        { D: '#334155', W: '#64748b', B: '#7c2d12', I: '#cbd5e1', Y: '#facc15' },
      );
    case 'door_open':
      return makeSprite(
        [
          'DDDDDDDDDDDDDDDD',
          'DBB..........BBD',
          'DBI..........IBD',
          'DBB..........BBD',
          'D..............D',
          'D..............D',
          'D..............D',
          'D..............D',
          'D..............D',
          'D..............D',
          'D..............D',
          'D..............D',
          'DBB..........BBD',
          'DBI..........IBD',
          'DBB..........BBD',
          'DDDDDDDDDDDDDDDD',
        ],
        { D: '#475569', B: '#7c2d12', I: '#cbd5e1' },
      );
    case 'spike_trap':
      return makeSprite(
        [
          'GGGGGGGGGGGGGGGG',
          'GDDDDRRGGDDRRGGG',
          'GDWWWDGGGDWWWDGG',
          'GDWLLDGGGDWLLDGG',
          'GDDDDDGGGDDDDDGG',
          'GGGGGGGGGGGGGGGG',
          'GGGDDDDGGDDDDGGG',
          'GGGDWWWDGDWWWDGG',
          'GGGDWLLDGDWLLDGG',
          'GGGDDDDDGDDDDDGG',
          'GGGGGGGGGGGGGGGG',
          'GRRGGGGGGGGGGGRR',
          'GDDDDGGGGDDDDGGG',
          'GDWWWDGGGDWWWDGG',
          'GDWLLDGGGDWLLDGG',
          'GGGGGGGGGGGGGGGG',
        ],
        { G: '#4b5563', D: '#1f2937', W: '#cbd5e1', L: '#f8fafc', R: '#dc2626' },
      );
    case 'spike_trap_active':
      return makeSprite(
        [
          'GRRGGGGGGGGGGGRR',
          'GWWGGWGGGGWGGWWG',
          'GWWGWLWGWWLWGWWG',
          'GRRGWLWGWWLWGGRR',
          'GGGGWLWGWWLWGGGG',
          'GGGGDDDDDDDDGGGG',
          'GWGGGGGGGGGGGGWG',
          'GWLWGDWLLWWDGWLW',
          'GWLWGDDDDDDDGWLW',
          'GGGGGWLLLLWWGGGG',
          'GWWGGGGGGGGGGWWG',
          'GWLWGGWLLWGGGWLW',
          'GWLWGGWLLWGGGWLW',
          'GRRGGGDWWWDGGGRR',
          'GGGGGGGGGGGGGGGG',
          'GRRGGGGGGGGGGGRR',
        ],
        { G: '#374151', D: '#111827', W: '#e2e8f0', L: '#ffffff', R: '#ef4444' },
      );
    case 'boulder_trap':
      return makeSprite(
        [
          'DDDDDDDDDDDDDDDD',
          'DGGRRRGGGGGGGRRD',
          'DGGGGLLLLLLGGGGD',
          'DGGLLLLWWLLLLGGD',
          'DGLLLWWWWWWLLLGD',
          'DGLLWWGGGGWWLLGD',
          'DGLLWGGGGGGWLLGD',
          'DGLLWGGGGGGWLLGD',
          'DGLLWWGGGGWWLLGD',
          'DGLLLDDDDDDLLLGD',
          'DGGLLDDDDDDLLGGD',
          'DGGGGDDDDDDGGGGD',
          'DGRRRRRRRRRRRGGD',
          'DGGGGGGGGGGGGGGD',
          'DGRRGGGGGGGGGRRD',
          'DDDDDDDDDDDDDDDD',
        ],
        { D: '#1e293b', G: '#475569', L: '#94a3b8', W: '#e2e8f0', R: '#dc2626' },
      );
    case 'lava_gate':
      return makeSprite(
        [
          'DDDDDDDDDDDDDDDD',
          'DGGGGGRRRRGGGGGD',
          'DGOOOOOOOOOOOOGD',
          'DGOYOOYYYYOOYOGD',
          'DGGGGDDDDDDGGGGD',
          'DGDDDGGGGGGDDGGD',
          'DGDOOYYYYYYOOGGD',
          'DGDOOYYYYYYOOGGD',
          'DGDDDGGGGGGDDGGD',
          'DGGGGDDDDDDGGGGD',
          'DGOYOOYYYYOOYOGD',
          'DGOOOOOOOOOOOOGD',
          'DGGGGGRRRRGGGGGD',
          'DGGRRRRRRRRRRGGD',
          'DGGGGGGGGGGGGGGD',
          'DDDDDDDDDDDDDDDD',
        ],
        { D: '#111827', G: '#475569', O: '#ea580c', Y: '#fde047', R: '#ef4444' },
      );
    case 'lever_off':
      return makeSprite(
        [
          '................',
          '..........RRR...',
          '.........RWWWR..',
          '..........RRR...',
          '.........BB.....',
          '........BB......',
          '.......BB.......',
          '......BB........',
          '....DDDDDDDD....',
          '...DLLLLLLLLD...',
          '...DGGGGGGGGD...',
          '...DGGRRRGGGD...',
          '...DGGGGGGGGD...',
          '....DDDDDDDD....',
          '................',
          '................',
        ],
        { R: '#dc2626', W: '#fca5a5', B: '#78350f', D: '#1f2937', L: '#94a3b8', G: '#475569' },
      );
    case 'lever_on':
      return makeSprite(
        [
          '................',
          '...GGG..........',
          '..GWWWG.........',
          '...GGG..........',
          '.....BB.........',
          '......BB........',
          '.......BB.......',
          '........BB......',
          '....DDDDDDDD....',
          '...DLLLLLLLLD...',
          '...DGGGGGGGGD...',
          '...DGGGGGGGGD...',
          '...DGGGGGGGGD...',
          '....DDDDDDDD....',
          '................',
          '................',
        ],
        { G: '#22c55e', W: '#bbf7d0', B: '#78350f', D: '#1f2937', L: '#94a3b8' },
      );
    case 'pressure_plate':
      return makeSprite(
        [
          '................',
          '................',
          '................',
          '..DDDDDDDDDDDD..',
          '..DLLLLLLLLLLD..',
          '..DLGGGGGGGGLD..',
          '..DLGRRRRRRGLD..',
          '..DLGRWWWWRLGD..',
          '..DLGRRRRRRGLD..',
          '..DLGGGGGGGGLD..',
          '..DLLLLLLLLLLD..',
          '..DDDDDDDDDDDD..',
          '................',
          '................',
          '................',
          '................',
        ],
        { D: '#1f2937', L: '#cbd5e1', G: '#64748b', R: '#dc2626', W: '#fca5a5' },
      );
    case 'tnt':
      return makeSprite(
        [
          'RRRRRRRRRRRRRRRR',
          'RrrRRRRrrRRRRrrR',
          'RRRRRRRRRRRRRRRR',
          'RRRRRRRRRRRRRRRR',
          'RRRRRRRRRRRRRRRR',
          'WWWWWWWWWWWWWWWW',
          'WBBBWBBBWBBWBBBW',
          'WWBWWBWBWWBWWBWW',
          'WWBWWBWWBWBWWBWW',
          'WWBWWBWWBWBWWBWW',
          'WWWWWWWWWWWWWWWW',
          'RRRRRRRRRRRRRRRR',
          'RrrRRRRrrRRRRrrR',
          'RRRRRRRRRRRRRRRR',
          'RRRRRRRRRRRRRRRR',
          'RRRRRRRRRRRRRRRR',
        ],
        { R: '#dc2626', r: '#991b1b', W: '#f8fafc', B: '#111827' },
      );
    case 'super_tnt':
      return makeSprite(
        [
          'CCCCCCCCCCCCCCCC',
          'CRRRRRRRRRRRRRRC',
          'CRYYYYYYYYYYYYRC',
          'CRRRRRRRRRRRRRRC',
          'CCCCCCCCCCCCCCCC',
          'WWWWWWWWWWWWWWWW',
          'WBBBWBBBWBBWBBBW',
          'WWBWWBWBWWBWWBWW',
          'WWBWWBWWBWBWWBWW',
          'WWBWWBWWBWBWWBWW',
          'WWWWWWWWWWWWWWWW',
          'CCCCCCCCCCCCCCCC',
          'CRRRRRRRRRRRRRRC',
          'CRYYYYYYYYYYYYRC',
          'CRRRRRRRRRRRRRRC',
          'CCCCCCCCCCCCCCCC',
        ],
        { C: '#06b6d4', R: '#dc2626', Y: '#fde047', W: '#ecfeff', B: '#0f172a' },
      );
    case 'crafting_table':
      return makeSprite(
        [
          'BBBBBBBBBBBBBBBB',
          'BTTTBBTTTBBTTTBB',
          'BTTTBBTTTBBTTTBB',
          'BBBBBBBBBBBBBBBB',
          'BTTTBBTTTBBTTTBB',
          'BTTTBBTTTBBTTTBB',
          'BBBBBBBBBBBBBBBB',
          'BWWBGGGGGGGBWWWB',
          'BWWBGIIIIIGBWWWB',
          'BWWBGIIIIIWBWWWB',
          'BWWBGGGGGGGBWWWB',
          'BWWBWWWGGWWBWWWB',
          'BWWBWWGWWGWBWWWB',
          'BWWBWWGWWGWBWWWB',
          'BWWWWWWWWWWWWWWB',
          'BBBBBBBBBBBBBBBB',
        ],
        { B: '#451a03', T: '#b45309', W: '#92400e', G: '#475569', I: '#cbd5e1' },
      );
    case 'beacon':
      return makeSprite(
        [
          'OOOOOOOOOOOOOOOO',
          'OCCCCCCCCCCCCCCO',
          'OCWWWWWWWWWWWWCO',
          'OCWYYYYYYYYYYWCO',
          'OCWYCCCCCCCCYWCO',
          'OCWYCWWWWWWCYWCO',
          'OCWYCWYYYYWCYWCO',
          'OCWYCWYWWYWCYWCO',
          'OCWYCWYWWYWCYWCO',
          'OCWYCWYYYYWCYWCO',
          'OCWYCWWWWWWCYWCO',
          'OCWYCCCCCCCCYWCO',
          'OCWYYYYYYYYYYWCO',
          'OCWWWWWWWWWWWWCO',
          'OCCCCCCCCCCCCCCO',
          'OOOOOOOOOOOOOOOO',
        ],
        { O: '#1e1b4b', C: '#06b6d4', W: '#ecfeff', Y: '#fde047' },
      );
    case 'spawn':
      return makeSprite(
        [
          'DDDDDDDDDDDDDDDD',
          'DPPPPPPPPPPPPPPD',
          'DPQQQQQQQQQQQQPD',
          'DPQMMMMMMMMMMQPD',
          'DPQMGGGGGGGGMQPD',
          'DPQMGPPPPPPGMQPD',
          'DPQMGPWWWWPGMQPD',
          'DPQMGPWPPWPGMQPD',
          'DPQMGPWPPWPGMQPD',
          'DPQMGPWWWWPGMQPD',
          'DPQMGPPPPPPGMQPD',
          'DPQMGGGGGGGGMQPD',
          'DPQMMMMMMMMMMQPD',
          'DPQQQQQQQQQQQQPD',
          'DPPPPPPPPPPPPPPD',
          'DDDDDDDDDDDDDDDD',
        ],
        { D: '#110b1c', P: '#6b21a8', Q: '#9333ea', M: '#c084fc', G: '#a855f7', W: '#f3e8ff' },
      );
    case 'player':
      return makeSprite(
        [
          '....HHHHHHHH....',
          '...HHHHHHHHHH...',
          '...HHSSSSSSHH...',
          '...HSSESSESSH...',
          '...HSSSSSSSS...',
          '....SSMMMMSS....',
          '..CCBBBBBBBBCC..',
          '..CCBBBBBBBBCC..',
          '..SSBBBBBBBBSS..',
          '..SSBBBBBBBBSS..',
          '....PPPPP.PP....',
          '....PPPPPPPP....',
          '....PP....PP....',
          '....PP....PP....',
          '...GGG....GGG...',
          '................',
        ],
        { H: '#5c2d0c', S: '#f4c7a1', E: '#1d4ed8', M: '#92400e', C: '#0284c7', B: '#0ea5e9', P: '#1e3a8a', G: '#374151' },
      );
    case 'zombie':
      return makeSprite(
        [
          '....GGGGGGGG....',
          '...GGGGGGGGGG...',
          '...GGLGGLGLGG...',
          '...GGDGGDGGDG...',
          '...GGGGGGGGGG...',
          '....GGMMMMGG....',
          '..GGTTTTTTTTGG..',
          '..GGTTTTTTTTGG..',
          '..GGTTTTTTTTGG..',
          '....TTTTTTTT....',
          '....PPPPPPPP....',
          '....PP....PP....',
          '....PP....PP....',
          '....PP....PP....',
          '...DDD....DDD...',
          '................',
        ],
        { G: '#4d7c0f', L: '#84cc16', D: '#111827', M: '#365314', T: '#0891b2', P: '#312e81' },
      );
    case 'creeper':
      return makeSprite(
        [
          '...GGGGGGGGGG...',
          '...GLGGGGGGDG...',
          '...GGBBGGGBBG...',
          '...GGBBGGGBBG...',
          '...GGGGBBGGGG...',
          '...GGBBBBBBGg...',
          '...GGBBBBBBGg...',
          '...GGBBGGGBBG...',
          '....GLGGGGDG....',
          '....GGGGGGGG....',
          '....GDGGGGDG....',
          '...GGG....GGG...',
          '...GDD....DDG...',
          '...DDD....DDD...',
          '................',
          '................',
        ],
        { G: '#22c55e', L: '#4ade80', D: '#15803d', g: '#16a34a', B: '#052e16' },
      );
    case 'creeper_flash':
      return makeSprite(
        [
          '...WWWWWWWWWW...',
          '...WWYYYYYYWW...',
          '...WWBBWWBBWW...',
          '...WWBBWWBBWW...',
          '...WWWWBBWWWW...',
          '...WWBBBBBBWW...',
          '...WWBBBBBBWW...',
          '...WWBBWWBBWW...',
          '....WWWWWWWW....',
          '....WYYYYYYW....',
          '....WWWWWWWW....',
          '...WWW....WWW...',
          '...WWW....WWW...',
          '...YYY....YYY...',
          '................',
          '................',
        ],
        { W: '#ffffff', Y: '#fef08a', B: '#000000' },
      );
    case 'skeleton':
      return makeSprite(
        [
          '....WWWWWWWW....',
          '...WWGGGGGGWW...',
          '...WGBBWWBBGW...',
          '...WGGGGGGGGW...',
          '...WWGGMMGGWW...',
          '....WWWWWWWW....',
          '...WWW.WW.WWW..B',
          '..W..WWWWWW..WB.',
          '.....W.WW.W..WB.',
          '.....WWWWWW...B.',
          '.....WW..WW.....',
          '.....WW..WW.....',
          '.....WW..WW.....',
          '....GGG..GGG....',
          '................',
          '................',
        ],
        { W: '#f1f5f9', G: '#cbd5e1', B: '#0f172a', M: '#475569' },
      );
    case 'spider_jockey':
      return makeSprite(
        [
          '.....WWWWWW.....',
          '....WGBWWBGW....',
          '....WGGGGGGW....',
          '.D..WWWWWWWW..D.',
          'D.D..BBBBBB..D.D',
          '.D.DBBBRRBBB.D.D',
          '..DBBBBBBBBBBD..',
          'DDDBBRRBBBRRBD..',
          '.D.BBBBBBBBBB.D.',
          'D..BBBBBBBBBB..D',
          'D.D.D.BBBB.D.D.D',
          'D.D...BBBB...D.D',
          '................',
          '................',
          '................',
          '................',
        ],
        { W: '#f1f5f9', G: '#cbd5e1', B: '#1e1b4b', D: '#09090b', R: '#ef4444' },
      );
    case 'diamond_pickaxe':
      return makeSprite(
        [
          '....CCCCCCCCCC..',
          '...CCWWWWWWWWCC.',
          '..CCWWCCCCCCWWCC',
          '.......BBBB..CCC',
          '......BBBB...CC.',
          '.....BBBB.......',
          '....BBBB........',
          '...BBBB.........',
          '..BBBB..........',
          '.BBBB...........',
          '.BB.............',
          '................',
          '................',
          '................',
          '................',
          '................',
        ],
        { C: '#06b6d4', W: '#cffafe', B: '#78350f' },
      );
    case 'coin':
      return makeSprite(
        [
          '................',
          '.....YYYYYY.....',
          '...YYOOOOOOYY...',
          '..YYOWWWWWWOYY..',
          '..YOWYYYYYYWOY..',
          '..YOWYYOOYYWOY..',
          '..YOWYYOOYYWOY..',
          '..YOWYYYYYYWOY..',
          '..YOWYYYYYYWOY..',
          '..YYOYYYYYYOYY..',
          '...YYOOOOOOYY...',
          '.....YYYYYY.....',
          '................',
          '................',
          '................',
          '................',
        ],
        { Y: '#fde047', O: '#ca8a04', W: '#fef9c3' },
      );
    default:
      return makePatternCanvas('#1f2937', []);
  }
}

// ---------------------------------------------------------------------------
// Map Generator: Plains, Canyon, Nether Edge
// ---------------------------------------------------------------------------
export interface TdGeneratedMap {
  grid: TdTileType[][];
  spawnPoints: Array<{ col: number; row: number }>;
  beacon: { col: number; row: number };
  playerSpawn: { col: number; row: number };
  groundSprite: string;
}

export function generateTdMap(mapId: TdMapId): TdGeneratedMap {
  const grid: TdTileType[][] = Array.from({ length: TD_ROWS }, () =>
    Array.from({ length: TD_COLS }, () => 'empty' as TdTileType),
  );

  const beacon = { col: 23, row: 7 };
  const spawnPoints = [
    { col: 1, row: 4 },
    { col: 1, row: 11 },
  ];

  // Outer rock border
  for (let c = 0; c < TD_COLS; c++) {
    grid[0][c] = 'rock';
    grid[TD_ROWS - 1][c] = 'rock';
  }
  for (let r = 0; r < TD_ROWS; r++) {
    grid[r][0] = 'rock';
    grid[r][TD_COLS - 1] = 'rock';
  }

  if (mapId === 'plains') {
    // Water pools (slow enemies)
    const waterPools = [
      [7, 3], [8, 3], [7, 4],
      [9, 10], [10, 10], [10, 11], [11, 10],
      [15, 6], [15, 7],
    ];
    waterPools.forEach(([c, r]) => (grid[r][c] = 'water'));

    // Natural rock boulders
    const rocks = [
      [5, 7], [5, 8], [12, 4], [12, 5], [16, 11], [17, 11], [19, 3],
    ];
    rocks.forEach(([c, r]) => (grid[r][c] = 'rock'));

    // Mineable trees & ores
    const trees = [
      [4, 2], [6, 12], [11, 2], [14, 13], [18, 12], [19, 5], [20, 10], [8, 13],
    ];
    trees.forEach(([c, r]) => (grid[r][c] = 'wood_tree'));

    const stones = [
      [6, 5], [10, 6], [11, 8], [14, 3], [14, 9], [17, 4], [17, 8], [20, 6],
    ];
    stones.forEach(([c, r]) => (grid[r][c] = 'stone_ore'));

    const irons = [
      [9, 2], [13, 11], [18, 7], [16, 2], [20, 12],
    ];
    irons.forEach(([c, r]) => (grid[r][c] = 'iron_ore'));

    const redstones = [
      [8, 8], [13, 6], [16, 13], [21, 3],
    ];
    redstones.forEach(([c, r]) => (grid[r][c] = 'redstone_ore'));

    const diamonds = [
      [12, 13], [18, 2], [21, 13],
    ];
    diamonds.forEach(([c, r]) => (grid[r][c] = 'diamond_ore'));

    // Starter crafting table & door defense hint near beacon
    grid[6][21] = 'crafting_table';
    grid[7][20] = 'wood_wall';
    grid[8][20] = 'wood_wall';
  } else if (mapId === 'canyon') {
    // Winding canyon mesa walls forming choke points
    for (let r = 1; r <= 5; r++) grid[r][7] = 'rock';
    for (let r = 10; r <= 14; r++) grid[r][7] = 'rock';
    for (let r = 4; r <= 11; r++) grid[r][13] = 'rock';
    grid[7][13] = 'empty';
    grid[8][13] = 'empty';

    // Oasis water slowing choke points
    [[9, 7], [10, 7], [10, 8], [17, 5], [17, 10]].forEach(([c, r]) => (grid[r][c] = 'water'));

    // Mineable ores embedded in canyon
    [[5, 2], [5, 13], [11, 2], [11, 13], [16, 2], [16, 13]].forEach(([c, r]) => (grid[r][c] = 'wood_tree'));
    [[8, 5], [8, 10], [12, 6], [12, 9], [15, 7], [15, 8], [19, 4], [19, 11]].forEach(([c, r]) => (grid[r][c] = 'stone_ore'));
    [[6, 3], [6, 12], [14, 4], [14, 11], [18, 6], [18, 9]].forEach(([c, r]) => (grid[r][c] = 'iron_ore'));
    [[9, 2], [9, 13], [16, 7], [16, 8]].forEach(([c, r]) => (grid[r][c] = 'redstone_ore'));
    [[12, 2], [12, 13], [20, 3], [20, 12]].forEach(([c, r]) => (grid[r][c] = 'diamond_ore'));

    grid[6][21] = 'crafting_table';
    grid[7][13] = 'door_closed';
    grid[6][14] = 'lever';
  } else {
    // Nether Edge: lava pools + rich redstone & diamonds
    const lavaPools = [
      [5, 2], [6, 2], [5, 3],
      [5, 12], [6, 12], [5, 13],
      [11, 7], [12, 7], [12, 8],
      [16, 3], [17, 3], [16, 12], [17, 12],
    ];
    lavaPools.forEach(([c, r]) => (grid[r][c] = 'lava'));

    // Ruins walls
    [[8, 5], [8, 6], [8, 9], [8, 10], [15, 6], [15, 9], [19, 5], [19, 10]].forEach(
      ([c, r]) => (grid[r][c] = 'rock'),
    );

    [[4, 7], [4, 8], [10, 3], [10, 12], [18, 13], [19, 2]].forEach(([c, r]) => (grid[r][c] = 'wood_tree'));
    [[7, 7], [7, 8], [13, 3], [13, 12], [17, 7], [17, 8]].forEach(([c, r]) => (grid[r][c] = 'stone_ore'));
    [[9, 4], [9, 11], [14, 5], [14, 10], [20, 5], [20, 10]].forEach(([c, r]) => (grid[r][c] = 'iron_ore'));
    [[6, 6], [6, 9], [11, 4], [11, 11], [15, 2], [15, 13], [21, 4]].forEach(([c, r]) => (grid[r][c] = 'redstone_ore'));
    [[10, 7], [13, 7], [18, 4], [18, 11], [21, 12]].forEach(([c, r]) => (grid[r][c] = 'diamond_ore'));

    grid[6][21] = 'crafting_table';
    grid[7][20] = 'stone_wall';
    grid[8][20] = 'stone_wall';
  }

  // Ensure spawns & beacon clear
  for (const sp of spawnPoints) {
    grid[sp.row][sp.col] = 'spawn';
    if (grid[sp.row][sp.col + 1] === 'rock') grid[sp.row][sp.col + 1] = 'empty';
  }
  grid[beacon.row][beacon.col] = 'beacon';
  grid[beacon.row][beacon.col - 1] = 'empty';
  grid[beacon.row + 1][beacon.col] = 'empty';

  return {
    grid,
    spawnPoints,
    beacon,
    playerSpawn: { col: 19, row: 7 },
    groundSprite: TD_MAP_META[mapId].ground,
  };
}

export function isSolidForPlayer(t: TdTileType): boolean {
  return (
    t === 'rock' ||
    t === 'stone_ore' ||
    t === 'wood_tree' ||
    t === 'iron_ore' ||
    t === 'redstone_ore' ||
    t === 'diamond_ore' ||
    t === 'wood_wall' ||
    t === 'stone_wall' ||
    t === 'obsidian_wall' ||
    t === 'dispenser' ||
    t === 'fire_dispenser' ||
    t === 'door_closed' ||
    t === 'boulder_trap' ||
    t === 'lava_gate' ||
    t === 'crafting_table'
  );
}

export function isMineableOre(t: TdTileType): boolean {
  return (
    t === 'stone_ore' ||
    t === 'wood_tree' ||
    t === 'iron_ore' ||
    t === 'redstone_ore' ||
    t === 'diamond_ore'
  );
}

export function isPlayerPlaced(t: TdTileType): boolean {
  return (
    t === 'wood_wall' ||
    t === 'stone_wall' ||
    t === 'obsidian_wall' ||
    t === 'dispenser' ||
    t === 'fire_dispenser' ||
    t === 'door_closed' ||
    t === 'door_open' ||
    t === 'spike_trap' ||
    t === 'boulder_trap' ||
    t === 'lava_gate' ||
    t === 'lever' ||
    t === 'pressure_plate' ||
    t === 'tnt' ||
    t === 'super_tnt' ||
    t === 'crafting_table'
  );
}

export function isWalkableForEnemy(t: TdTileType): boolean {
  return (
    t === 'empty' ||
    t === 'water' ||
    t === 'lava' ||
    t === 'spawn' ||
    t === 'beacon' ||
    t === 'door_open' ||
    t === 'spike_trap' ||
    t === 'lever' ||
    t === 'pressure_plate' ||
    t === 'tnt' ||
    t === 'super_tnt'
  );
}
