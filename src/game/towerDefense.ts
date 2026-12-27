// Self-contained Minecraft-style 2D Top-Down Tower Defense & Survival Engine Helpers
// 100% procedural pixel-art sprites (off-screen canvases + matrix arrays) & Web Audio synthesizer.

export const TD_COLS = 24;
export const TD_ROWS = 15;
export const TD_TILE = 48; // 1.5x larger blocks with spacious 3-wide S-parcours
export const TD_WIDTH = TD_COLS * TD_TILE; // 1152
export const TD_HEIGHT = TD_ROWS * TD_TILE; // 720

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
  | 'house'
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
  | 'water'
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

export interface TdDispenserLevelMeta {
  level: 1 | 2 | 3;
  name: string;
  sprite: string;
  dmg: number;
  cooldown: number;
  rangeTiles: number;
  speed: number;
  kind: 'arrow' | 'fireball';
  upgradeCost?: Partial<Record<TdResourceKey, number>>;
}

export const TD_DISPENSER_LEVELS: Record<1 | 2 | 3, TdDispenserLevelMeta> = {
  1: {
    level: 1,
    name: 'Lv.1 Pijlenwerper',
    sprite: 'dispenser',
    dmg: 5,
    cooldown: 1.35,
    rangeTiles: 3.2,
    speed: 320,
    kind: 'arrow',
    upgradeCost: { stone: 3, iron: 3, redstone: 2 },
  },
  2: {
    level: 2,
    name: 'Lv.2 IJzeren Dispenser',
    sprite: 'dispenser_lv2',
    dmg: 10,
    cooldown: 1.0,
    rangeTiles: 4.2,
    speed: 410,
    kind: 'arrow',
    upgradeCost: { iron: 2, redstone: 3, diamond: 2 },
  },
  3: {
    level: 3,
    name: 'Lv.3 Vuur-Dispenser',
    sprite: 'fire_dispenser',
    dmg: 18,
    cooldown: 0.9,
    rangeTiles: 5.2,
    speed: 350,
    kind: 'fireball',
  },
};

export const TD_HOTBAR_KEYS: TdPlaceableKey[] = [
  'wood_wall',
  'stone_wall',
  'obsidian_wall',
  'dispenser',
  'spike_trap',
  'tnt',
  'lever',
  'water',
];

export const TD_EXTRA_KEYS: TdPlaceableKey[] = [
  'door_closed',
  'pressure_plate',
  'boulder_trap',
  'lava_gate',
  'super_tnt',
];

export const TD_ALL_PLACEABLES: TdPlaceableMeta[] = [
  {
    key: 'wood_wall',
    label: 'Houten Muur',
    shortLabel: 'Houtmuur',
    desc: 'Snelle barricade om het pad te blokkeren',
    sprite: 'wood_wall',
    cost: { wood: 2 },
    amount: 2,
    hotkey: '1',
  },
  {
    key: 'stone_wall',
    label: 'Stenen Muur',
    shortLabel: 'Steenmuur',
    desc: 'Sterke muur tegen Zombies & Creepers',
    sprite: 'stone_wall',
    cost: { stone: 2 },
    amount: 2,
    hotkey: '2',
  },
  {
    key: 'obsidian_wall',
    label: 'Diamant-Obsidian Muur',
    shortLabel: 'Diamantmuur',
    desc: 'Explosiebestendige muur tegen Creepers',
    sprite: 'obsidian_wall',
    cost: { stone: 2, diamond: 1 },
    amount: 2,
    hotkey: '3',
  },
  {
    key: 'dispenser',
    label: 'Dispenser (Lv.1)',
    shortLabel: 'Dispenser',
    desc: 'Max 1 in het spel! Klik erop om te upgraden naar Lv.2 & Lv.3.',
    sprite: 'dispenser',
    cost: { wood: 4, stone: 4, iron: 2, redstone: 1 },
    amount: 1,
    hotkey: '4',
  },
  {
    key: 'spike_trap',
    label: 'Stekelval',
    shortLabel: 'Stekels',
    desc: 'Werkt automatisch zodra een monster eroverheen loopt!',
    sprite: 'spike_trap',
    cost: { stone: 2, iron: 2, redstone: 1 },
    amount: 1,
    hotkey: '5',
  },
  {
    key: 'tnt',
    label: 'TNT Bom',
    shortLabel: 'TNT',
    desc: 'Ontploft alleen met een Redstone Hendel!',
    sprite: 'tnt',
    cost: { stone: 1, redstone: 2 },
    amount: 1,
    hotkey: '6',
  },
  {
    key: 'lever',
    label: 'Redstone Hendel',
    shortLabel: 'Hendel',
    desc: 'Laat nabije TNT ontploffen & opent/sluit deuren',
    sprite: 'lever_off',
    cost: { wood: 1, redstone: 1 },
    amount: 2,
    hotkey: '7',
  },
  {
    key: 'water',
    label: 'Waterblok (Stroom)',
    shortLabel: 'Water',
    desc: 'Stroomt 1 vakje uit — monsters vermijden water en kunnen verdrinken (max 1)!',
    sprite: 'water',
    cost: { wood: 1, stone: 1 },
    amount: 1,
    hotkey: '8',
  },
  {
    key: 'door_closed',
    label: 'Redstone Deur',
    shortLabel: 'Deur',
    desc: 'Open/sluit via een Redstone Hendel of drukplaat',
    sprite: 'door_closed',
    cost: { wood: 2, iron: 1 },
    amount: 1,
  },
  {
    key: 'pressure_plate',
    label: 'Drukplaat',
    shortLabel: 'Drukplaat',
    desc: 'Opent/sluit nabije deuren automatisch',
    sprite: 'pressure_plate',
    cost: { stone: 2, redstone: 1 },
    amount: 2,
  },
  {
    key: 'boulder_trap',
    label: 'Rolrots-Val',
    shortLabel: 'Rolrots',
    desc: 'Valt automatisch zodra een monster dichtbij komt!',
    sprite: 'boulder_trap',
    cost: { stone: 4, iron: 1, redstone: 1 },
    amount: 1,
  },
  {
    key: 'lava_gate',
    label: 'Lava-Sluis',
    shortLabel: 'Lavapoort',
    desc: 'Laat automatisch lava stromen bij monsters!',
    sprite: 'lava_gate',
    cost: { stone: 2, iron: 2, redstone: 2 },
    amount: 1,
  },
  {
    key: 'super_tnt',
    label: 'Super-TNT',
    shortLabel: 'Super-TNT',
    desc: 'Megabom — ontploft alleen met een Redstone Hendel!',
    sprite: 'super_tnt',
    cost: { redstone: 3, diamond: 1 },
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
  { id: 'buy_water', label: '+1 Water (max 1)', sprite: 'water', price: 20, placeable: 'water', amount: 1 },
  { id: 'buy_tnt', label: '+1 TNT', sprite: 'tnt', price: 50, placeable: 'tnt', amount: 1 },
  { id: 'repair_base', label: '+25% Huis HP', sprite: 'house_icon', price: 45, amount: 25, healBase: 25 },
];

export const TD_MAP_META: Record<
  TdMapId,
  { name: string; sub: string; bg: string; accent: string; ground: string; path: string }
> = {
  plains: {
    name: 'Grasland (Plains)',
    sub: 'S-parcours, bomen & gezellig huisje met vijver',
    bg: '#4d7c2b',
    accent: '#22c55e',
    ground: 'grass',
    path: 'path_dirt',
  },
  canyon: {
    name: 'Kloof (Canyon)',
    sub: 'Slingerend S-dal, rotsen & acacia-huisje',
    bg: '#b45309',
    accent: '#f59e0b',
    ground: 'sand_floor',
    path: 'path_sand',
  },
  nether: {
    name: 'Nether-Rand',
    sub: 'S-brug over lava, veel redstone & diamanten',
    bg: '#450a0a',
    accent: '#ef4444',
    ground: 'nether_floor',
    path: 'path_nether',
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

  megaCreeperHiss() {
    if (this.muted) return;
    this.unlock();
    const ctx = this.ctx;
    if (!ctx) return;
    const now = ctx.currentTime;
    const dur = 2.6;

    // Intense rising white-noise hiss
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1400, now);
    bp.frequency.exponentialRampToValueAtTime(6200, now + dur);
    bp.Q.setValueAtTime(1.4, now);
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.06, now);
    nGain.gain.exponentialRampToValueAtTime(0.28, now + dur - 0.08);
    nGain.gain.linearRampToValueAtTime(0.001, now + dur);
    src.connect(bp);
    bp.connect(nGain);
    nGain.connect(ctx.destination);
    src.start(now);
    src.stop(now + dur + 0.02);

    // Rising ominous charge tone
    const osc = ctx.createOscillator();
    const oGain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(95, now);
    osc.frequency.exponentialRampToValueAtTime(760, now + dur);
    oGain.gain.setValueAtTime(0.03, now);
    oGain.gain.exponentialRampToValueAtTime(0.14, now + dur - 0.06);
    oGain.gain.linearRampToValueAtTime(0.001, now + dur);
    osc.connect(oGain);
    oGain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);

    // Rapid heartbeat rumble pulses
    for (let i = 0; i < 8; i++) {
      const t = i * 0.3;
      this.tone(110 + i * 28, 45, 0.14, 'square', 0.05 + i * 0.01, t);
    }
  }

  megaExplosion() {
    this.noise(1.8, 0.36, 480, 0);
    this.noise(1.1, 0.28, 1200, 0.05);
    this.tone(130, 24, 1.35, 'sawtooth', 0.24, 0);
    this.tone(85, 18, 1.6, 'triangle', 0.22, 0.04);
    this.tone(360, 55, 0.65, 'square', 0.12, 0);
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
    case 'path_dirt':
      return makePatternCanvas('#b58955', [
        { x: 0, y: 0, w: 16, h: 1, c: '#8b6339' },
        { x: 0, y: 15, w: 16, h: 1, c: '#8b6339' },
        { x: 2, y: 2, w: 4, h: 2, c: '#c9a16d' },
        { x: 9, y: 3, w: 3, h: 2, c: '#9e7446' },
        { x: 1, y: 7, w: 3, h: 2, c: '#9c7347' },
        { x: 6, y: 6, w: 5, h: 3, c: '#c49b66' },
        { x: 12, y: 9, w: 3, h: 2, c: '#a67b4b' },
        { x: 3, y: 11, w: 5, h: 2, c: '#cca472' },
        { x: 10, y: 12, w: 2, h: 2, c: '#8f673c' },
        { x: 5, y: 4, w: 1, h: 1, c: '#7c5630' },
        { x: 13, y: 5, w: 2, h: 1, c: '#d8b482' },
      ]);
    case 'path_sand':
      return makePatternCanvas('#d9b675', [
        { x: 0, y: 0, w: 16, h: 1, c: '#a87d41' },
        { x: 0, y: 15, w: 16, h: 1, c: '#a87d41' },
        { x: 1, y: 2, w: 5, h: 3, c: '#e8cb92' },
        { x: 8, y: 2, w: 6, h: 3, c: '#cba362' },
        { x: 2, y: 7, w: 6, h: 3, c: '#caa05f' },
        { x: 10, y: 7, w: 4, h: 3, c: '#edd4a2' },
        { x: 1, y: 11, w: 5, h: 3, c: '#e3c488' },
        { x: 8, y: 11, w: 6, h: 3, c: '#c49a58' },
      ]);
    case 'path_nether':
      return makePatternCanvas('#3b1721', [
        { x: 0, y: 0, w: 16, h: 1, c: '#1f0b11' },
        { x: 0, y: 15, w: 16, h: 1, c: '#1f0b11' },
        { x: 1, y: 1, w: 6, h: 3, c: '#54212e' },
        { x: 8, y: 1, w: 7, h: 3, c: '#4a1c28' },
        { x: 1, y: 5, w: 3, h: 3, c: '#4a1c28' },
        { x: 5, y: 5, w: 6, h: 3, c: '#5e2534' },
        { x: 12, y: 5, w: 3, h: 3, c: '#451924' },
        { x: 1, y: 9, w: 6, h: 3, c: '#54212e' },
        { x: 8, y: 9, w: 7, h: 3, c: '#4a1c28' },
        { x: 3, y: 13, w: 5, h: 2, c: '#592331' },
        { x: 10, y: 13, w: 5, h: 2, c: '#421722' },
      ]);
    case 'house_icon':
      return makeSprite(
        [
          '.......RR.......',
          '......RRRR..CC..',
          '.....RRRRRR.CC..',
          '....RRRRRRRRCC..',
          '...RRRRRRRRRR...',
          '..RRRRRRRRRRRR..',
          '.RRRRRRRRRRRRRR.',
          '..BBBBBBBBBBBB..',
          '..BWWBDDDDbWWB..',
          '..BYYBDDDDbYYB..',
          '..BWWBDDDYbWWB..',
          '..BBBBDDDDbBBB..',
          '..BGGGDDDDbGGB..',
          '..GGGGGGGGGGGG..',
          '.LLLLLLLLLLLLLL.',
          '................',
        ],
        {
          R: '#b91c1c',
          C: '#64748b',
          B: '#b4743b',
          W: '#fef08a',
          Y: '#fde047',
          D: '#78350f',
          b: '#451a03',
          G: '#22c55e',
          L: '#15803d',
        },
      );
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
          'BBBBBBBBBBBBBBBB',
          'BWWWWWWWWWWWWWWB',
          'BWTTTTTTGGTTTTWB',
          'BWTGGGGDDDDGGTWB',
          'BWTGGDbbbbbbGTWB',
          'BWTGGDbBBBBbGTWB',
          'BWTGGDbBBBBbGTWB',
          'BWTGGDbbbbbbGTWB',
          'BWTGGGGDDDDGGTWB',
          'BWTTTTGGGGTTTTWB',
          'BWTGGGGDDGGGGTWB',
          'BWTGGGDbbDGGGTWB',
          'BWTGGGDbbDGGGTWB',
          'BWTGGGGDDGGGGTWB',
          'BWWWWWWWWWWWWWWB',
          'BBBBBBBBBBBBBBBB',
        ],
        { B: '#451a03', W: '#b4743b', T: '#854d27', G: '#6b7280', D: '#1f2937', b: '#111827' },
      );
    case 'dispenser_lv2':
      return makeSprite(
        [
          'DDDDDDDDDDDDDDDD',
          'DIIILLLLLLLLIIID',
          'DIIGGGGGGGGGGIID',
          'DIGGGDDDDDDGGGGD',
          'DIGGDbbbbbbDGGGD',
          'DIGGDbRRRRbDGGGD',
          'DIGGDbBYYBbDGGGD',
          'DIGGDbbbbbbDGGGD',
          'DIGGGDDDDDDGGGGD',
          'DIIGGGGGGGGGGIID',
          'DIGGGGGDDGGGGGGD',
          'DIGGGGDbbDGGGGGD',
          'DIGGGGDbbDGGGGGD',
          'DIGGGGGDDGGGGGGD',
          'DIIILLLLLLLLIIID',
          'DDDDDDDDDDDDDDDD',
        ],
        { D: '#1e293b', I: '#cbd5e1', L: '#f1f5f9', G: '#64748b', b: '#0f172a', R: '#ef4444', B: '#1e293b', Y: '#fde047' },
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
    case 'mega_creeper':
      return makeSprite(
        [
          '..YY..YYYY..YY..',
          '..YYRRYYYYRRYY..',
          '.CYYYYYYYYYYYYC.',
          '.CGLGGGGGGGGDGC.',
          '.CGGGRRGGGRRGGC.',
          '.CGGBBBBBBBBGDC.',
          '.CGGGRRGGGRRGGC.',
          '.CGGGGGBBGGGGDC.',
          '.CGGBBBBBBBBGgC.',
          '.CGGBBBBBBBBGgC.',
          '.CGGBBGGGGBBGGC.',
          '..CGLGGGGGGDGC..',
          '..CGGGGGGGGGGC..',
          '..CGGDGGGGDGGC..',
          '..GGGG....GGGG..',
          '..DDDD....DDDD..',
        ],
        {
          Y: '#facc15',
          R: '#ef4444',
          C: '#38bdf8',
          G: '#16a34a',
          L: '#4ade80',
          D: '#052e16',
          g: '#15803d',
          B: '#020617',
        },
      );
    case 'mega_creeper_flash':
      return makeSprite(
        [
          '..WW..WWWW..WW..',
          '..WWWWWWWWWWWW..',
          '.CWWWWWWWWWWWWC.',
          '.CWWYYYYYYYYWWC.',
          '.CWWWRRWWWRRWWC.',
          '.CWWBBBBBBBBWWC.',
          '.CWWWRRWWWRRWWC.',
          '.CWWWWWBBWWWWWC.',
          '.CWWBBBBBBBBWWC.',
          '.CWWBBBBBBBBWWC.',
          '.CWWBBWWWWBBWWC.',
          '..CWYYYYYYYYWC..',
          '..CWWWWWWWWWWC..',
          '..CWWWWWWWWWWC..',
          '..WWWW....WWWW..',
          '..YYYY....YYYY..',
        ],
        {
          W: '#ffffff',
          Y: '#fef08a',
          C: '#7dd3fc',
          R: '#f97316',
          B: '#111827',
        },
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
// Map Generator: S-Shaped Parcours + Cozy Minecraft House & Garden
// ---------------------------------------------------------------------------
export interface TdGeneratedMap {
  grid: TdTileType[][];
  pathMask: boolean[][];
  spawnPoints: Array<{ col: number; row: number }>;
  beacon: { col: number; row: number };
  houseAnchor: { col: number; row: number };
  groundSprite: string;
  pathSprite: string;
}

function carveWideRect(
  pathMask: boolean[][],
  c1: number,
  r1: number,
  c2: number,
  r2: number,
) {
  const minC = Math.max(0, Math.min(c1, c2));
  const maxC = Math.min(TD_COLS - 1, Math.max(c1, c2));
  const minR = Math.max(0, Math.min(r1, r2));
  const maxR = Math.min(TD_ROWS - 1, Math.max(r1, r2));
  for (let r = minR; r <= maxR; r++) {
    for (let c = minC; c <= maxC; c++) {
      pathMask[r][c] = true;
    }
  }
}

export function generateTdMap(mapId: TdMapId): TdGeneratedMap {
  const grid: TdTileType[][] = Array.from({ length: TD_ROWS }, () =>
    Array.from({ length: TD_COLS }, () => 'empty' as TdTileType),
  );
  const pathMask: boolean[][] = Array.from({ length: TD_ROWS }, () =>
    Array.from({ length: TD_COLS }, () => false),
  );

  // Cozy Minecraft house + fenced garden compound on the right side (cols 19..22, rows 8..12)
  const houseAnchor = { col: 19, row: 8 };
  // Doorstep target centered inside the 3-wide garden entrance!
  const beacon = { col: 20, row: 11 };

  // Outer rock border
  for (let c = 0; c < TD_COLS; c++) {
    grid[0][c] = 'rock';
    grid[TD_ROWS - 1][c] = 'rock';
  }
  for (let r = 0; r < TD_ROWS; r++) {
    grid[r][0] = 'rock';
    grid[r][TD_COLS - 1] = 'rock';
  }

  let spawnPoints: Array<{ col: number; row: number }> = [{ col: 1, row: 3 }];

  if (mapId === 'plains') {
    // Spacious 3-tile-wide horizontal S-shaped parcours:
    // Top lane (rows 2..4) -> down right (cols 15..17) -> mid lane (rows 6..8) -> down left (cols 2..4) -> bottom lane (rows 10..12) -> garden!
    spawnPoints = [{ col: 1, row: 3 }];
    carveWideRect(pathMask, 1, 2, 17, 4);
    carveWideRect(pathMask, 15, 2, 17, 8);
    carveWideRect(pathMask, 2, 6, 17, 8);
    carveWideRect(pathMask, 2, 6, 4, 12);
    carveWideRect(pathMask, 2, 10, 20, 12);

    // Calm, uncluttered ore & tree pockets tucked neatly along borders & meadow above the house
    [[6, 1], [10, 1], [19, 2], [21, 2], [6, 13], [14, 13]].forEach(
      ([c, r]) => (grid[r][c] = 'wood_tree'),
    );
    [[8, 1], [13, 1], [20, 4], [10, 13], [17, 13]].forEach(
      ([c, r]) => (grid[r][c] = 'stone_ore'),
    );
    [[11, 1], [19, 5], [22, 4], [8, 13]].forEach(([c, r]) => (grid[r][c] = 'iron_ore'));
    [[15, 1], [21, 5], [12, 13]].forEach(([c, r]) => (grid[r][c] = 'redstone_ore'));
    [[20, 1], [22, 6], [16, 13]].forEach(([c, r]) => (grid[r][c] = 'diamond_ore'));

    // Starter crafting table right above the cozy garden
    grid[7][19] = 'crafting_table';
  } else if (mapId === 'canyon') {
    // 3-tile-wide vertical serpentine canyon S-curve!
    spawnPoints = [{ col: 2, row: 1 }];
    carveWideRect(pathMask, 1, 1, 3, 12);
    carveWideRect(pathMask, 1, 10, 8, 12);
    carveWideRect(pathMask, 6, 2, 8, 12);
    carveWideRect(pathMask, 6, 2, 13, 4);
    carveWideRect(pathMask, 11, 2, 13, 12);
    carveWideRect(pathMask, 11, 10, 20, 12);

    // Clean mesa walls between lanes
    [[4, 3], [4, 4], [4, 5], [4, 6], [5, 3], [5, 4], [9, 6], [9, 7], [9, 8], [10, 7]].forEach(
      ([c, r]) => (grid[r][c] = 'rock'),
    );

    // Neat ore clusters on top-right meadow & bottom strip
    [[15, 2], [18, 2], [21, 2], [5, 13]].forEach(([c, r]) => (grid[r][c] = 'wood_tree'));
    [[16, 3], [19, 3], [14, 7], [9, 13]].forEach(([c, r]) => (grid[r][c] = 'stone_ore'));
    [[15, 5], [18, 5], [21, 4], [13, 13]].forEach(([c, r]) => (grid[r][c] = 'iron_ore'));
    [[16, 6], [20, 6], [16, 13]].forEach(([c, r]) => (grid[r][c] = 'redstone_ore'));
    [[22, 3], [21, 6], [11, 13]].forEach(([c, r]) => (grid[r][c] = 'diamond_ore'));

    grid[7][19] = 'crafting_table';
  } else {
    // Nether Edge: 3-tile-wide Nether brick S-bridge flanked by calm glowing lava strips!
    spawnPoints = [{ col: 1, row: 3 }];
    carveWideRect(pathMask, 1, 2, 17, 4);
    carveWideRect(pathMask, 15, 2, 17, 8);
    carveWideRect(pathMask, 2, 6, 17, 8);
    carveWideRect(pathMask, 2, 6, 4, 12);
    carveWideRect(pathMask, 2, 10, 20, 12);

    // Clean lava moat strips inside the dividers
    [[7, 5], [8, 5], [9, 5], [10, 5], [7, 9], [8, 9], [9, 9], [10, 9]].forEach(
      ([c, r]) => (grid[r][c] = 'lava'),
    );

    // Tidy ore clusters
    [[5, 1], [11, 1], [19, 2], [6, 13]].forEach(([c, r]) => (grid[r][c] = 'wood_tree'));
    [[8, 1], [14, 1], [20, 4], [10, 13]].forEach(([c, r]) => (grid[r][c] = 'stone_ore'));
    [[13, 1], [19, 5], [22, 4], [14, 13]].forEach(([c, r]) => (grid[r][c] = 'iron_ore'));
    [[16, 1], [21, 5], [12, 13], [17, 13]].forEach(([c, r]) => (grid[r][c] = 'redstone_ore'));
    [[20, 1], [22, 2], [22, 6], [8, 13]].forEach(([c, r]) => (grid[r][c] = 'diamond_ore'));

    grid[7][19] = 'crafting_table';
  }

  // Reserve cozy Minecraft house + garden compound (cols 19..22, rows 8..12)
  for (let r = houseAnchor.row; r <= houseAnchor.row + 4; r++) {
    for (let c = houseAnchor.col; c <= houseAnchor.col + 3; c++) {
      // Leave the 3-wide left garden entrance (col 19, rows 10..12) and doorstep beacon (20, 11) walkable!
      if (c === 19 && r >= 10 && r <= 12) {
        grid[r][c] = 'empty';
        pathMask[r][c] = true;
      } else if (r === beacon.row && c === beacon.col) {
        grid[r][c] = 'beacon';
        pathMask[r][c] = true;
      } else if (c === 20 && (r === 10 || r === 12)) {
        grid[r][c] = 'house';
        pathMask[r][c] = false;
      } else {
        grid[r][c] = 'house';
        pathMask[r][c] = false;
      }
    }
  }

  // Ensure spawns are clear & marked
  for (const sp of spawnPoints) {
    grid[sp.row][sp.col] = 'spawn';
    pathMask[sp.row][sp.col] = true;
  }

  return {
    grid,
    pathMask,
    spawnPoints,
    beacon,
    houseAnchor,
    groundSprite: TD_MAP_META[mapId].ground,
    pathSprite: TD_MAP_META[mapId].path,
  };
}

// ---------------------------------------------------------------------------
// Cozy Minecraft House & Garden Procedural Pixel-Art Renderer (4×5 tiles)
// ---------------------------------------------------------------------------
export function drawCozyHouseCompound(
  ctx: CanvasRenderingContext2D,
  mapId: TdMapId,
  houseCol: number,
  houseRow: number,
  baseHpPct: number,
  worldTick: number,
) {
  const x0 = houseCol * TD_TILE;
  const y0 = houseRow * TD_TILE;
  const W = 4 * TD_TILE; // 192
  const H = 5 * TD_TILE; // 240

  const isPlains = mapId === 'plains';
  const isCanyon = mapId === 'canyon';

  // Theme colors
  const lawnBase = isPlains ? '#599b30' : isCanyon ? '#d49a52' : '#58202c';
  const lawnLight = isPlains ? '#71b841' : isCanyon ? '#e0ad69' : '#7a2b3d';
  const roofMain = isPlains ? '#854d27' : isCanyon ? '#b45309' : '#6b21a8';
  const roofLight = isPlains ? '#a46434' : isCanyon ? '#d97706' : '#9333ea';
  const roofDark = isPlains ? '#542f16' : isCanyon ? '#78350f' : '#3b0764';
  const wallMain = isPlains ? '#c9975a' : isCanyon ? '#e7c896' : '#9f1239';
  const wallStripe = isPlains ? '#b38148' : isCanyon ? '#d4b078' : '#881337';
  const logColor = isPlains ? '#5c3b1e' : isCanyon ? '#6b4226' : '#2e1065';
  const fenceColor = isPlains ? '#92623a' : isCanyon ? '#a4683a' : '#4c1d95';
  const fenceDark = isPlains ? '#5e3c1f' : isCanyon ? '#6b3e1c' : '#2e1065';

  ctx.save();
  ctx.imageSmoothingEnabled = false;

  // 1. Manicured cozy lawn under compound
  ctx.fillStyle = lawnBase;
  ctx.fillRect(x0, y0, W, H);
  // Subtle checkerboard grass/garden texture
  ctx.fillStyle = lawnLight;
  for (let gy = 0; gy < H; gy += 16) {
    for (let gx = (gy / 16) % 2 === 0 ? 0 : 16; gx < W; gx += 32) {
      ctx.fillRect(x0 + gx, y0 + gy, 16, 16);
    }
  }

  // 2. Garden wooden fence perimeter around bottom & right side (wide open entrance on left for 3-wide path!)
  const gardenY = y0 + 3 * TD_TILE - 4;
  // Right vertical fence
  ctx.fillStyle = fenceColor;
  ctx.fillRect(x0 + W - 8, gardenY, 6, H - 3 * TD_TILE + 2);
  // Bottom horizontal fence
  ctx.fillRect(x0 + 2, y0 + H - 8, W - 4, 6);
  // Dark post caps (entrance posts left open cleanly)
  ctx.fillStyle = fenceDark;
  const posts: Array<[number, number]> = [
    [x0 + 1, y0 + H - 9],
    [x0 + 48, y0 + H - 9],
    [x0 + 96, y0 + H - 9],
    [x0 + 144, y0 + H - 9],
    [x0 + W - 9, y0 + H - 9],
    [x0 + W - 9, gardenY + 28],
    [x0 + W - 9, gardenY + 62],
    [x0 + W - 9, gardenY],
  ];
  for (const [px, py] of posts) {
    ctx.fillRect(px, py, 8, 8);
  }
  // Open wooden gate planks at left entrance (row 9)
  ctx.fillStyle = '#b4743b';
  ctx.fillRect(x0 + 2, y0 + 4 * TD_TILE - 8, 12, 5);
  ctx.fillStyle = '#facc15';
  ctx.fillRect(x0 + 3, y0 + 4 * TD_TILE - 7, 3, 3);

  // 3. Stepping stone walkway from gate (15,9) to front door (16.5, 8)
  const stones: Array<[number, number, number, number]> = [
    [x0 + 4, y0 + 4 * TD_TILE + 14, 18, 14],
    [x0 + 28, y0 + 4 * TD_TILE + 18, 18, 14],
    [x0 + 54, y0 + 4 * TD_TILE + 12, 24, 18],
    [x0 + 60, y0 + 3 * TD_TILE + 24, 24, 18],
    [x0 + 64, y0 + 3 * TD_TILE + 4, 24, 16],
  ];
  for (const [sx, sy, sw, sh] of stones) {
    ctx.fillStyle = '#64748b';
    ctx.fillRect(sx, sy, sw, sh);
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(sx + 2, sy + 2, sw - 4, sh - 5);
  }

  // 4. Cozy Tilled Farmland Patch (right side of garden: wheat & carrots!)
  const farmX = x0 + 104;
  const farmY = y0 + 3 * TD_TILE + 14;
  ctx.fillStyle = '#4a2e16';
  ctx.fillRect(farmX, farmY, 72, 34);
  ctx.fillStyle = '#3b2410';
  ctx.fillRect(farmX + 4, farmY + 11, 64, 3);
  ctx.fillRect(farmX + 4, farmY + 24, 64, 3);
  // Water strip inside mini farm
  ctx.fillStyle = isPlains || isCanyon ? '#3b82f6' : '#f97316';
  ctx.fillRect(farmX + 33, farmY + 3, 6, 28);
  // Swaying crops
  const sway = Math.sin(worldTick * 2.8) > 0 ? 1 : 0;
  for (let i = 0; i < 4; i++) {
    // Left row: wheat or nether wart
    const cx = farmX + 6 + i * 7;
    ctx.fillStyle = isPlains ? '#4d7c0f' : isCanyon ? '#65a30d' : '#991b1b';
    ctx.fillRect(cx, farmY + 5, 4, 6);
    ctx.fillStyle = isPlains ? '#fde047' : isCanyon ? '#facc15' : '#ef4444';
    ctx.fillRect(cx + sway, farmY + 2, 4, 5);
    // Right row: carrots / glowing mushrooms
    const cx2 = farmX + 42 + i * 7;
    ctx.fillStyle = isPlains ? '#16a34a' : isCanyon ? '#15803d' : '#dc2626';
    ctx.fillRect(cx2, farmY + 16, 4, 6);
    ctx.fillStyle = isPlains ? '#f97316' : isCanyon ? '#fb923c' : '#fef08a';
    ctx.fillRect(cx2 + sway, farmY + 21, 4, 5);
  }

  // 5. Mini garden pond (bottom-right corner of garden)
  const pondX = x0 + 114;
  const pondY = y0 + 4 * TD_TILE + 10;
  ctx.fillStyle = isPlains || isCanyon ? '#2563eb' : '#ea580c';
  ctx.fillRect(pondX, pondY, 54, 24);
  ctx.fillStyle = isPlains || isCanyon ? '#60a5fa' : '#fde047';
  const ripple = Math.floor(Math.sin(worldTick * 3.5) * 3);
  ctx.fillRect(pondX + 8 + ripple, pondY + 6, 16, 4);
  ctx.fillRect(pondX + 28 - ripple, pondY + 14, 14, 4);
  // Lily pad on pond (Plains/Canyon)
  if (isPlains || isCanyon) {
    ctx.fillStyle = '#15803d';
    ctx.fillRect(pondX + 10, pondY + 10, 10, 8);
    ctx.fillStyle = '#4ade80';
    ctx.fillRect(pondX + 12, pondY + 11, 6, 5);
    ctx.fillStyle = '#f472b6';
    ctx.fillRect(pondX + 14, pondY + 12, 3, 3);
  }

  // 6. Flower bed (left side of garden above the gate)
  const flowers: Array<[number, number, string]> = [
    [x0 + 18, y0 + 3 * TD_TILE + 8, '#ef4444'],
    [x0 + 30, y0 + 3 * TD_TILE + 16, '#fde047'],
    [x0 + 42, y0 + 3 * TD_TILE + 8, '#38bdf8'],
    [x0 + 22, y0 + 3 * TD_TILE + 26, '#f472b6'],
    [x0 + 38, y0 + 3 * TD_TILE + 28, '#ef4444'],
  ];
  for (const [fx, fy, fc] of flowers) {
    ctx.fillStyle = '#15803d';
    ctx.fillRect(fx + 2, fy + 4, 2, 5);
    ctx.fillStyle = isCanyon ? '#22c55e' : fc;
    ctx.fillRect(fx, fy, 6, 5);
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(fx + 2, fy + 1, 2, 2);
  }

  // 7. Adorable animated blocky chicken pecking inside the garden!
  const chkX = Math.round(x0 + 76 + Math.sin(worldTick * 0.9) * 14);
  const chkHop = Math.abs(Math.sin(worldTick * 4.2)) * 3;
  const chkY = Math.round(y0 + 3 * TD_TILE + 28 - chkHop);
  // Shadow
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.fillRect(chkX + 1, y0 + 3 * TD_TILE + 38, 12, 4);
  // Legs
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(chkX + 3, chkY + 8, 2, 4);
  ctx.fillRect(chkX + 8, chkY + 8, 2, 4);
  // White blocky body & head
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(chkX, chkY + 2, 13, 8);
  ctx.fillRect(chkX + 7, chkY - 3, 7, 7);
  // Wing
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(chkX + 2, chkY + 4, 6, 4);
  // Beak & red wattle/comb
  ctx.fillStyle = '#f97316';
  ctx.fillRect(chkX + 14, chkY, 3, 2);
  ctx.fillStyle = '#ef4444';
  ctx.fillRect(chkX + 10, chkY - 5, 3, 2);
  ctx.fillRect(chkX + 14, chkY + 2, 2, 2);
  // Eye
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(chkX + 12, chkY - 1, 2, 2);

  // 8. Soft drop shadow under cottage
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.fillRect(x0 + 18, y0 + 14, W - 26, 3 * TD_TILE - 8);

  // 9. Cottage Cobblestone Foundation & Plank Walls (rows 6..7)
  const wallX = x0 + 22;
  const wallY = y0 + 70;
  const wallW = W - 44;
  const wallH = 74;
  ctx.fillStyle = wallMain;
  ctx.fillRect(wallX, wallY, wallW, wallH);
  // Horizontal plank stripes
  ctx.fillStyle = wallStripe;
  for (let py = wallY + 8; py < wallY + wallH - 10; py += 10) {
    ctx.fillRect(wallX, py, wallW, 2);
  }
  // Cobblestone foundation
  ctx.fillStyle = '#64748b';
  ctx.fillRect(wallX, wallY + wallH - 12, wallW, 12);
  ctx.fillStyle = '#94a3b8';
  for (let cx = wallX + 2; cx < wallX + wallW - 6; cx += 12) {
    ctx.fillRect(cx, wallY + wallH - 10, 8, 4);
    ctx.fillRect(cx + 4, wallY + wallH - 5, 7, 4);
  }
  // Corner Oak Log Pillars
  ctx.fillStyle = logColor;
  ctx.fillRect(wallX, wallY, 12, wallH);
  ctx.fillRect(wallX + wallW - 12, wallY, 12, wallH);

  // 10. Front Door (center, opening onto stepping stones!)
  const doorX = wallX + Math.floor(wallW / 2) - 16;
  const doorY = wallY + 26;
  ctx.fillStyle = '#451a03';
  ctx.fillRect(doorX - 3, doorY - 3, 34, 51);
  ctx.fillStyle = isPlains ? '#7c3f18' : isCanyon ? '#9a3412' : '#581c87';
  ctx.fillRect(doorX, doorY, 28, 48);
  // Upper door glass pane
  ctx.fillStyle = '#fde047';
  ctx.fillRect(doorX + 6, doorY + 6, 16, 12);
  ctx.fillStyle = '#7c3f18';
  ctx.fillRect(doorX + 13, doorY + 6, 2, 12);
  // Doorknob
  ctx.fillStyle = '#facc15';
  ctx.fillRect(doorX + 22, doorY + 26, 4, 4);

  // Warm flickering lanterns flanking the door
  const flicker = 0.22 + Math.sin(worldTick * 7) * 0.08;
  for (const lx of [doorX - 12, doorX + 34]) {
    ctx.fillStyle = `rgba(253,224,71,${flicker.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(lx + 4, doorY + 14, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1f2937';
    ctx.fillRect(lx, doorY + 8, 8, 12);
    ctx.fillStyle = '#fde047';
    ctx.fillRect(lx + 2, doorY + 11, 4, 6);
  }

  // Cozy glowing windows with shutters & flower boxes
  for (const wx of [wallX + 18, wallX + wallW - 44]) {
    const wy = wallY + 22;
    ctx.fillStyle = logColor;
    ctx.fillRect(wx - 2, wy - 2, 30, 26);
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(wx, wy, 26, 22);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(wx + 2, wy + 12, 22, 8);
    ctx.fillStyle = logColor;
    ctx.fillRect(wx + 12, wy, 2, 22);
    ctx.fillRect(wx, wy + 10, 26, 2);
    // Window box with tiny flowers
    ctx.fillStyle = '#78350f';
    ctx.fillRect(wx - 2, wy + 24, 30, 6);
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(wx + 2, wy + 21, 22, 4);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(wx + 4, wy + 20, 4, 4);
    ctx.fillStyle = '#fde047';
    ctx.fillRect(wx + 18, wy + 20, 4, 4);
  }

  // 11. Stepped Pitched Minecraft Stair-Roof (rows 5..6)
  const roofSteps = 6;
  for (let i = 0; i < roofSteps; i++) {
    const inset = (roofSteps - 1 - i) * 10;
    const ry = y0 + 10 + i * 11;
    const rw = W - 16 - inset * 2;
    const rx = x0 + 8 + inset;
    ctx.fillStyle = i === 0 ? roofLight : i % 2 === 0 ? roofMain : roofDark;
    ctx.fillRect(rx, ry, rw, 12);
    // Subtle shingle notches
    ctx.fillStyle = roofLight;
    ctx.fillRect(rx + 2, ry + 1, rw - 4, 3);
  }
  // Eave trim shadow
  ctx.fillStyle = roofDark;
  ctx.fillRect(x0 + 8, y0 + 72, W - 16, 6);

  // 12. Cobblestone Chimney + Animated Rising Pixel Smoke!
  const chimX = x0 + W - 52;
  const chimY = y0 + 2;
  ctx.fillStyle = '#475569';
  ctx.fillRect(chimX, chimY, 22, 34);
  ctx.fillStyle = '#64748b';
  ctx.fillRect(chimX + 2, chimY + 2, 18, 8);
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(chimX - 2, chimY - 2, 26, 6);
  // 3 soft drifting smoke squares
  for (let s = 0; s < 3; s++) {
    const phase = (worldTick * 0.65 + s * 0.33) % 1;
    const sx = chimX + 6 + phase * 18 + Math.sin(worldTick * 2 + s) * 3;
    const sy = chimY - 6 - phase * 28;
    const sz = Math.round(7 + phase * 8);
    ctx.fillStyle =
      baseHpPct < 35
        ? `rgba(71,85,105,${(0.75 * (1 - phase)).toFixed(2)})`
        : `rgba(241,245,249,${(0.78 * (1 - phase)).toFixed(2)})`;
    ctx.fillRect(Math.floor(sx), Math.floor(sy), sz, sz);
  }

  // 13. Mini Cozy Decorative Tree tucked beside top-left of roof
  const treeX = x0 + 2;
  const treeY = y0 + 18;
  ctx.fillStyle = '#5c3b1e';
  ctx.fillRect(treeX + 8, treeY + 22, 8, 18);
  ctx.fillStyle = isPlains ? '#15803d' : isCanyon ? '#4d7c0f' : '#991b1b';
  ctx.fillRect(treeX, treeY + 6, 24, 18);
  ctx.fillStyle = isPlains ? '#4ade80' : isCanyon ? '#84cc16' : '#ef4444';
  ctx.fillRect(treeX + 3, treeY, 18, 10);

  // 14. Visual Damage Cracks when baseHp drops
  if (baseHpPct < 65) {
    ctx.fillStyle = 'rgba(15,23,42,0.75)';
    ctx.fillRect(wallX + 42, wallY + 34, 4, 16);
    ctx.fillRect(wallX + 46, wallY + 46, 8, 3);
    ctx.fillRect(x0 + 70, y0 + 38, 12, 4);
  }
  if (baseHpPct < 35) {
    ctx.fillStyle = 'rgba(239,68,68,0.3)';
    ctx.fillRect(wallX, wallY, wallW, wallH);
    ctx.fillStyle = 'rgba(15,23,42,0.85)';
    ctx.fillRect(wallX + 102, wallY + 18, 4, 22);
    ctx.fillRect(wallX + 94, wallY + 32, 10, 4);
  }

  // 15. Clean Floating House HP Bar right above the roof
  const barW = 110;
  const barH = 12;
  const bx = x0 + Math.floor((W - barW) / 2);
  const by = y0 - 16;
  ctx.fillStyle = 'rgba(15,23,42,0.9)';
  ctx.fillRect(bx - 2, by - 2, barW + 4, barH + 4);
  const pct = Math.max(0, Math.min(1, baseHpPct / 100));
  ctx.fillStyle = pct > 0.55 ? '#22c55e' : pct > 0.25 ? '#f59e0b' : '#ef4444';
  ctx.fillRect(bx, by, Math.round(barW * pct), barH);
  ctx.font = 'bold 9px monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`HUIS ${Math.round(baseHpPct)}%`, bx + barW / 2, by + 9);

  ctx.restore();
}

export function isSolidForPlayer(t: TdTileType): boolean {
  return (
    t === 'rock' ||
    t === 'house' ||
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
