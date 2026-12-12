import { getThemeTextures } from './textures';
import {
  BabyChick,
  BlockBounce,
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
  FinalBattleState,
  FireballEntity,
  FloatingTextEntity,
  ForkliftState,
  GAME_STATE,
  GameTheme,
  GhastBoss,
  HealCheckpoint,
  IsaCutscene,
  LEVEL_COLS,
  LEVEL_ROWS,
  LegoHeroId,
  LetterItem,
  MinecraftChicken,
  ParticleEntity,
  PickaxeItem,
  PlayableCharacterId,
  PlayerState,
  PoisonMushroom,
  PowerupItem,
  RedstoneSystem,
  Return2DPortal,
  SecretPipeSystem,
  SlimeballItem,
  SwampBlockEntity,
  TILE,
  ThreeDButton,
} from './types';

export interface Render2DState {
  state: GAME_STATE;
  theme: GameTheme;
  legoHero: LegoHeroId;
  playerCharacter: PlayableCharacterId;
  level: number;
  worldTime: number;
  logicalWidth: number;
  logicalHeight: number;
  cameraX: number;
  cameraY?: number;
  screenShake: number;
  grid: number[][];
  player: PlayerState;
  diamonds: DiamondItem[];
  slimeballs: SlimeballItem[];
  swampBlocks: SwampBlockEntity[];
  pickaxeItems: PickaxeItem[];
  letterItems: LetterItem[];
  powerups: PowerupItem[];
  enemies: EnemyEntity[];
  chickens: MinecraftChicken[];
  chickenEggs: ChickenEgg[];
  babyChicks: BabyChick[];
  poisonMushrooms: PoisonMushroom[];
  fireballs: FireballEntity[];
  ghastBoss: GhastBoss | null;
  redstoneSystems: RedstoneSystem[];
  secretPipeSystem: SecretPipeSystem | null;
  threeDButton: ThreeDButton | null;
  return2DPortal: Return2DPortal | null;
  isaCutscene: IsaCutscene | null;
  finalBattle: FinalBattleState | null;
  forklift: ForkliftState | null;
  healPoint: HealCheckpoint | null;
  dkLadders: DkLadder[];
  dkBarrels: DkBarrel[];
  dkConveyors: DkConveyor[];
  dkSprings: DkSpring[];
  dkHammers: DkHammerItem[];
  dkRivets: DkRivet[];
  dkSurprises: DkSurpriseItem[];
  dkHammerTimer: number;
  slowMoIntensity: number;
  checkpoint: { x: number; y: number; activated: boolean };
  flagGoal: {
    x: number;
    blockadeX: number;
    topY: number;
    bottomY: number;
    flagY: number;
    reached: boolean;
    warningTimer: number;
  };
  castleDoor: { x: number; y: number; w: number; h: number };
  allLettersCollected: boolean;
  missingLetters: string[];
  blockBounces: BlockBounce[];
  particles: ParticleEntity[];
  floatingTexts: FloatingTextEntity[];
  confetti: Array<{
    x: number;
    y: number;
    vx: number;
    vy: number;
    size: number;
    color: string;
    rot: number;
  }>;
}

export function get3DButtonScreenRect(
  threeDButton: ThreeDButton | null,
  cameraX: number,
  cameraY = 0,
): { x: number; y: number; w: number; h: number } | null {
  if (!threeDButton) return null;
  const x = Math.floor(threeDButton.col * TILE - cameraX - 10);
  const y = Math.floor(threeDButton.row * TILE - cameraY - 38);
  return { x, y, w: TILE + 20, h: TILE + 38 };
}

function drawMjolnir2D(
  ctx: CanvasRenderingContext2D,
  worldTime: number,
  hx: number,
  hy: number,
  facing: 1 | -1,
  swingOffset = 0,
  withAura = false,
) {
  if (withAura) {
    const pulse = 0.25 + Math.sin(worldTime * 0.22) * 0.12;
    ctx.fillStyle = `rgba(56, 189, 248, ${pulse.toFixed(2)})`;
    ctx.fillRect(hx - 4, hy - 4, 30, 30);
  }
  ctx.save();
  ctx.translate(hx, hy - swingOffset);
  ctx.scale(facing, 1);
  ctx.fillStyle = '#78350f';
  ctx.fillRect(0, -2, 10, 4);
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(-2, -2, 3, 4);
  ctx.fillStyle = '#475569';
  ctx.fillRect(8, -8, 11, 16);
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(9, -7, 9, 13);
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(10, -6, 6, 4);
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(12, -2, 3, 4);
  ctx.restore();
}

function drawMagicHoe2D(
  ctx: CanvasRenderingContext2D,
  worldTime: number,
  hx: number,
  hy: number,
  facing: 1 | -1,
  swingOffset = 0,
  withAura = true,
) {
  const glowPulse = 0.28 + Math.sin(worldTime * 0.22) * 0.14;
  if (withAura) {
    const auraGrad = ctx.createRadialGradient(
      hx + facing * 12,
      hy - swingOffset - 2,
      2,
      hx + facing * 12,
      hy - swingOffset - 2,
      22,
    );
    auraGrad.addColorStop(0, `rgba(74, 222, 128, ${(glowPulse + 0.2).toFixed(2)})`);
    auraGrad.addColorStop(0.55, `rgba(34, 197, 94, ${glowPulse.toFixed(2)})`);
    auraGrad.addColorStop(1, 'rgba(34, 197, 94, 0)');
    ctx.fillStyle = auraGrad;
    ctx.fillRect(hx - 14, hy - swingOffset - 24, 52, 48);
  }
  ctx.save();
  ctx.translate(hx, hy - swingOffset);
  ctx.scale(facing, 1);
  ctx.fillStyle = '#78350f';
  ctx.fillRect(-1, -1.5, 16, 3.5);
  ctx.fillStyle = '#a16207';
  ctx.fillRect(0, -1, 12, 1.5);
  ctx.fillStyle = '#facc15';
  ctx.fillRect(12, -2.5, 3, 5.5);
  ctx.fillStyle = '#15803d';
  ctx.fillRect(14, -9, 5, 13);
  ctx.fillStyle = '#22c55e';
  ctx.fillRect(15, -8, 4, 10);
  ctx.fillStyle = '#4ade80';
  ctx.fillRect(16, -9, 5, 4);
  ctx.fillRect(18, -5, 4, 3);
  ctx.fillStyle = '#bbf7d0';
  ctx.fillRect(17, -8, 3, 2);
  const sp = Math.sin(worldTime * 0.28) * 2;
  ctx.fillStyle = '#dcfce7';
  ctx.fillRect(20, -12 + sp * 0.5, 2, 2);
  ctx.fillRect(13, 6 - sp * 0.5, 2, 2);
  if (swingOffset > 1.2) {
    ctx.strokeStyle = 'rgba(74, 222, 128, 0.85)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(10, -2, 18, -Math.PI * 0.45, Math.PI * 0.35);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(187, 247, 208, 0.9)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(12, -2, 21, -Math.PI * 0.35, Math.PI * 0.25);
    ctx.stroke();
  }
  ctx.restore();
}

function drawFlowerWand2D(
  ctx: CanvasRenderingContext2D,
  worldTime: number,
  hx: number,
  hy: number,
  facing: 1 | -1,
  swingOffset = 0,
) {
  const pulse = 0.28 + Math.sin(worldTime * 0.22) * 0.14;
  const aura = ctx.createRadialGradient(
    hx + facing * 13,
    hy - swingOffset - 3,
    2,
    hx + facing * 13,
    hy - swingOffset - 3,
    20,
  );
  aura.addColorStop(0, `rgba(244, 114, 182, ${(pulse + 0.22).toFixed(2)})`);
  aura.addColorStop(0.6, `rgba(253, 224, 71, ${pulse.toFixed(2)})`);
  aura.addColorStop(1, 'rgba(244, 114, 182, 0)');
  ctx.fillStyle = aura;
  ctx.fillRect(hx - 12, hy - swingOffset - 22, 46, 44);

  ctx.save();
  ctx.translate(hx, hy - swingOffset);
  ctx.scale(facing, 1);
  ctx.fillStyle = '#ca8a04';
  ctx.fillRect(-1, -1.5, 16, 3);
  ctx.fillStyle = '#fde047';
  ctx.fillRect(0, -1, 14, 1.5);
  ctx.fillStyle = '#22c55e';
  ctx.fillRect(7, -4, 4, 3);
  ctx.fillRect(10, 1.5, 4, 3);
  ctx.fillStyle = '#f472b6';
  ctx.fillRect(13, -7, 4, 4);
  ctx.fillRect(13, 3, 4, 4);
  ctx.fillRect(10, -2, 4, 4);
  ctx.fillRect(17, -2, 4, 4);
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(17, -6, 3, 3);
  ctx.fillStyle = '#c084fc';
  ctx.fillRect(17, 3, 3, 3);
  ctx.fillStyle = '#fde047';
  ctx.fillRect(14, -2, 3, 4);
  if (swingOffset > 1.2) {
    ctx.strokeStyle = 'rgba(244, 114, 182, 0.9)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(10, -2, 18, -Math.PI * 0.45, Math.PI * 0.35);
    ctx.stroke();
    ctx.fillStyle = '#fbcfe8';
    ctx.fillRect(21, -10, 3, 3);
    ctx.fillRect(22, 4, 3, 3);
  }
  ctx.restore();
}

function drawLawBook2D(
  ctx: CanvasRenderingContext2D,
  hx: number,
  hy: number,
  facing: 1 | -1,
  swingOffset = 0,
) {
  ctx.save();
  ctx.translate(hx, hy - swingOffset);
  ctx.scale(facing, 1);
  if (swingOffset > 1.2) {
    ctx.fillStyle = 'rgba(250, 204, 21, 0.36)';
    ctx.fillRect(0, -14, 22, 26);
  }
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(2, -7, 13, 14);
  ctx.fillStyle = '#334155';
  ctx.fillRect(2, -7, 3, 14);
  ctx.fillStyle = '#fef3c7';
  ctx.fillRect(5, -5, 9, 10);
  ctx.fillStyle = '#facc15';
  ctx.fillRect(6, -3, 6, 2);
  ctx.fillRect(6, 1, 5, 2);
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(8, 6, 2, 4);
  ctx.restore();
}

function drawSylviaStaff2D(
  ctx: CanvasRenderingContext2D,
  hx: number,
  hy: number,
  facing: 1 | -1,
  swingOffset = 0,
) {
  ctx.save();
  ctx.translate(hx, hy - swingOffset);
  ctx.scale(facing, 1);
  ctx.fillStyle = '#0f766e';
  ctx.fillRect(-1, -1.5, 16, 3);
  ctx.fillStyle = '#99f6e4';
  ctx.fillRect(1, -1, 12, 1.5);
  ctx.fillStyle = '#facc15';
  ctx.fillRect(13, -5, 6, 10);
  ctx.fillRect(11, -3, 10, 6);
  ctx.fillStyle = '#fef9c3';
  ctx.fillRect(14, -2, 4, 4);
  if (swingOffset > 1.2) {
    ctx.strokeStyle = 'rgba(45, 212, 191, 0.9)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(10, -1, 18, -Math.PI * 0.45, Math.PI * 0.35);
    ctx.stroke();
  }
  ctx.restore();
}

function drawNurseTool2D(
  ctx: CanvasRenderingContext2D,
  hx: number,
  hy: number,
  facing: 1 | -1,
  swingOffset = 0,
) {
  ctx.save();
  ctx.translate(hx, hy - swingOffset);
  ctx.scale(facing, 1);
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(-1, -1.5, 13, 3);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(10, -7, 10, 14);
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 1;
  ctx.strokeRect(10, -7, 10, 14);
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(14, -5, 2, 10);
  ctx.fillRect(11, -1, 8, 2);
  if (swingOffset > 1.2) {
    ctx.strokeStyle = 'rgba(248, 113, 113, 0.85)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(10, 0, 17, -Math.PI * 0.4, Math.PI * 0.4);
    ctx.stroke();
  }
  ctx.restore();
}

function drawElectricWeapon2D(
  ctx: CanvasRenderingContext2D,
  worldTime: number,
  hx: number,
  hy: number,
  facing: 1 | -1,
  swingOffset = 0,
) {
  const pulse = 0.28 + Math.sin(worldTime * 0.28) * 0.16;
  const aura = ctx.createRadialGradient(
    hx + facing * 13,
    hy - swingOffset - 2,
    2,
    hx + facing * 13,
    hy - swingOffset - 2,
    21,
  );
  aura.addColorStop(0, `rgba(56, 189, 248, ${(pulse + 0.25).toFixed(2)})`);
  aura.addColorStop(0.6, `rgba(250, 204, 21, ${pulse.toFixed(2)})`);
  aura.addColorStop(1, 'rgba(56, 189, 248, 0)');
  ctx.fillStyle = aura;
  ctx.fillRect(hx - 12, hy - swingOffset - 22, 48, 44);

  ctx.save();
  ctx.translate(hx, hy - swingOffset);
  ctx.scale(facing, 1);
  // Geïsoleerde rubberen elektricien-handgreep + gele veiligheidskraag
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(-1, -2, 11, 4);
  ctx.fillStyle = '#facc15';
  ctx.fillRect(9, -3, 3, 6);
  // Twee koper/stalen hoogspannings-elektroden
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(12, -5, 8, 2.5);
  ctx.fillRect(12, 2.5, 8, 2.5);
  ctx.fillStyle = '#f97316';
  ctx.fillRect(19, -5, 2, 2.5);
  ctx.fillRect(19, 2.5, 2, 2.5);
  // Knetterende blauwe & gele bliksemboog tussen de pennen!
  const zapFlicker = Math.sin(worldTime * 0.8) * 1.6;
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(19, -4);
  ctx.lineTo(23, -1 + zapFlicker);
  ctx.lineTo(18, 1);
  ctx.lineTo(22, 4 - zapFlicker);
  ctx.stroke();
  ctx.fillStyle = '#fef08a';
  ctx.fillRect(20, -2 + zapFlicker * 0.5, 3, 3);

  if (swingOffset > 1.2) {
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.92)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(14, -14);
    ctx.lineTo(25, -4);
    ctx.lineTo(18, 0);
    ctx.lineTo(28, 10);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(253, 224, 71, 0.9)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(11, -1, 19, -Math.PI * 0.42, Math.PI * 0.42);
    ctx.stroke();
  }
  ctx.restore();
}

function drawMinecraftHeroSprite(
  ctx: CanvasRenderingContext2D,
  worldTime: number,
  px: number,
  py: number,
  charId: PlayableCharacterId,
  facing: 1 | -1,
  swing: number,
  poweredUp: boolean,
  swingTimer: number,
) {
  ctx.save();
  ctx.translate(px, py);

  if (poweredUp) {
    ctx.fillStyle = 'rgba(250, 204, 21, 0.32)';
    ctx.fillRect(-2, -4, 28, 36);
  }

  const swingOffset =
    swingTimer > 0 ? Math.sin((14 - swingTimer) * 0.35) * 11 : 0;
  const hx = facing === 1 ? 20 : 4;
  const hy = 15;

  if (charId === 'tom') {
    ctx.fillStyle = '#504e37';
    ctx.fillRect(5, 20 + swing, 6, 8 - swing);
    ctx.fillRect(13, 20 - swing, 6, 8 + swing);
    ctx.fillStyle = '#1f2937';
    ctx.fillRect(5, 22 + swing * 0.6, 6, 3);
    ctx.fillRect(13, 22 - swing * 0.6, 6, 3);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(facing === 1 ? 6 : 16, 20, 2, 2);
    ctx.fillStyle = '#27272a';
    ctx.fillRect(4, 27 + swing * 0.4, 7, 3);
    ctx.fillRect(13, 27 - swing * 0.4, 7, 3);

    ctx.fillStyle = '#3c3a29';
    ctx.fillRect(facing === 1 ? 3 : 15, 8, 6, 5);
    ctx.fillStyle = '#5e5b41';
    ctx.fillRect(4, 11, 16, 10);
    ctx.fillStyle = '#474530';
    ctx.fillRect(4, 14, 16, 2);
    ctx.fillStyle = poweredUp ? '#facc15' : '#18181b';
    const zipX = facing === 1 ? 13 : 9;
    ctx.fillRect(zipX, 11, 2, 10);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(zipX, 12, 2, 2);

    ctx.fillStyle = '#5e5b41';
    ctx.fillRect(1, 12 - swing * 0.5, 3, 6);
    ctx.fillRect(20, 12 + swing * 0.5, 3, 6);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(1, 17 - swing * 0.5, 3, 1);
    ctx.fillStyle = '#f5b98b';
    ctx.fillRect(1, 18 - swing * 0.5, 3, 2);
    ctx.fillRect(20, 18 + swing * 0.5, 3, 2);

    ctx.fillStyle = '#f5b98b';
    ctx.fillRect(5, 3, 14, 9);

    drawMagicHoe2D(ctx, worldTime, hx, hy, facing, swingOffset, true);

    ctx.fillStyle = '#6f2939';
    ctx.fillRect(5, -3, 14, 5);
    ctx.fillStyle = '#8b394c';
    ctx.fillRect(7, -2, 8, 2);
    ctx.fillStyle = '#451822';
    ctx.fillRect(4, 1, 16, 3);

    if (facing === 1) {
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(11, 6, 2, 2);
      ctx.fillRect(16, 6, 2, 2);
      ctx.fillStyle = 'rgba(224, 242, 254, 0.45)';
      ctx.fillRect(10, 5, 4, 4);
      ctx.fillRect(15, 5, 4, 4);
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 1;
      ctx.strokeRect(10, 5, 4, 4);
      ctx.strokeRect(15, 5, 4, 4);
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(14, 6, 1, 1);
      ctx.fillStyle = '#9a5b38';
      ctx.fillRect(13, 9, 4, 1);
    } else {
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(6, 6, 2, 2);
      ctx.fillRect(11, 6, 2, 2);
      ctx.fillStyle = 'rgba(224, 242, 254, 0.45)';
      ctx.fillRect(5, 5, 4, 4);
      ctx.fillRect(10, 5, 4, 4);
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 1;
      ctx.strokeRect(5, 5, 4, 4);
      ctx.strokeRect(10, 5, 4, 4);
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(9, 6, 1, 1);
      ctx.fillStyle = '#9a5b38';
      ctx.fillRect(7, 9, 4, 1);
    }
  } else if (charId === 'isa') {
    ctx.fillStyle = '#9a6b2f';
    ctx.fillRect(2, 3, 20, 17);
    ctx.fillStyle = '#b4833e';
    ctx.fillRect(4, 2, 16, 15);
    ctx.fillStyle = '#9d174d';
    ctx.fillRect(5 + swing * 0.3, 26, 5, 4);
    ctx.fillRect(14 - swing * 0.3, 26, 5, 4);
    ctx.fillStyle = '#db2777';
    ctx.fillRect(4, 13, 16, 13);
    ctx.fillStyle = '#f472b6';
    ctx.fillRect(3, 18, 18, 8);
    ctx.fillStyle = '#fbcfe8';
    ctx.fillRect(9, 13, 6, 12);
    ctx.fillStyle = '#fde0c2';
    ctx.fillRect(1, 12 - swing * 0.4, 3, 8);
    ctx.fillRect(20, 12 + swing * 0.4, 3, 8);
    ctx.fillStyle = '#fde0c2';
    ctx.fillRect(5, 3, 14, 10);
    ctx.fillStyle = '#b4833e';
    ctx.fillRect(4, 1, 16, 4);
    ctx.fillStyle = '#cfa15a';
    ctx.fillRect(6, 1, 12, 2);
    ctx.fillStyle = '#9a6b2f';
    ctx.fillRect(4, 4, 3, 10);
    ctx.fillRect(17, 4, 3, 10);
    ctx.fillStyle = '#fde047';
    ctx.fillRect(8, -2, 8, 3);
    ctx.fillRect(8, -4, 2, 2);
    ctx.fillRect(11, -4, 2, 2);
    ctx.fillRect(14, -4, 2, 2);
    drawFlowerWand2D(ctx, worldTime, hx, hy, facing, swingOffset);
    ctx.fillStyle = '#111827';
    ctx.fillRect(facing === 1 ? 10 : 7, 6, 2, 2);
    ctx.fillRect(facing === 1 ? 15 : 12, 6, 2, 2);
    ctx.fillStyle = '#be185d';
    ctx.fillRect(facing === 1 ? 11 : 9, 9, 4, 2);
  } else if (charId === 'jet') {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(5, 20 + swing, 6, 8 - swing);
    ctx.fillRect(13, 20 - swing, 6, 8 + swing);
    ctx.fillStyle = '#020617';
    ctx.fillRect(4, 27 + swing * 0.4, 7, 3);
    ctx.fillRect(13, 27 - swing * 0.4, 7, 3);
    ctx.fillStyle = '#111827';
    ctx.fillRect(4, 11, 16, 11);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(4, 11, 5, 10);
    ctx.fillRect(15, 11, 5, 10);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(facing === 1 ? 10 : 9, 11, 5, 7);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(facing === 1 ? 11 : 10, 12, 3, 5);
    ctx.fillStyle = '#111827';
    ctx.fillRect(1, 12 - swing * 0.5, 3, 6);
    ctx.fillRect(20, 12 + swing * 0.5, 3, 6);
    ctx.fillStyle = '#f5b98b';
    ctx.fillRect(1, 18 - swing * 0.5, 3, 2);
    ctx.fillRect(20, 18 + swing * 0.5, 3, 2);
    ctx.fillStyle = '#451a03';
    ctx.fillRect(3, 1, 18, 12);
    ctx.fillStyle = '#f5b98b';
    ctx.fillRect(5, 3, 14, 9);
    ctx.fillStyle = '#5c2d16';
    ctx.fillRect(4, 0, 16, 4);
    drawLawBook2D(ctx, hx, hy, facing, swingOffset);
    ctx.fillStyle = '#111827';
    ctx.fillRect(facing === 1 ? 10 : 7, 6, 2, 2);
    ctx.fillRect(facing === 1 ? 15 : 12, 6, 2, 2);
    ctx.fillStyle = '#9a3412';
    ctx.fillRect(facing === 1 ? 11 : 9, 9, 4, 1.5);
  } else if (charId === 'sylvia') {
    ctx.fillStyle = '#1e3a8a';
    ctx.fillRect(5, 20 + swing, 6, 8 - swing);
    ctx.fillRect(13, 20 - swing, 6, 8 + swing);
    ctx.fillStyle = '#451a03';
    ctx.fillRect(4, 27 + swing * 0.4, 7, 3);
    ctx.fillRect(13, 27 - swing * 0.4, 7, 3);
    ctx.fillStyle = '#0d9488';
    ctx.fillRect(4, 11, 16, 10);
    ctx.fillStyle = '#14b8a6';
    ctx.fillRect(6, 12, 12, 6);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(11, 13, 3, 3);
    ctx.fillStyle = '#0d9488';
    ctx.fillRect(1, 12 - swing * 0.5, 3, 6);
    ctx.fillRect(20, 12 + swing * 0.5, 3, 6);
    ctx.fillStyle = '#fde0c2';
    ctx.fillRect(1, 18 - swing * 0.5, 3, 2);
    ctx.fillRect(20, 18 + swing * 0.5, 3, 2);
    ctx.fillStyle = '#78350f';
    ctx.fillRect(3, 2, 18, 13);
    ctx.fillStyle = '#fde0c2';
    ctx.fillRect(5, 3, 14, 9);
    ctx.fillStyle = '#92400e';
    ctx.fillRect(4, 0, 16, 4);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(facing === 1 ? 6 : 15, 2, 3, 2);
    drawSylviaStaff2D(ctx, hx, hy, facing, swingOffset);
    ctx.fillStyle = '#111827';
    ctx.fillRect(facing === 1 ? 10 : 7, 6, 2, 2);
    ctx.fillRect(facing === 1 ? 15 : 12, 6, 2, 2);
    ctx.fillStyle = '#be185d';
    ctx.fillRect(facing === 1 ? 11 : 9, 9, 4, 1.5);
  } else if (charId === 'jil') {
    ctx.fillStyle = '#e0f2fe';
    ctx.fillRect(5, 20 + swing, 6, 8 - swing);
    ctx.fillRect(13, 20 - swing, 6, 8 + swing);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(4, 27 + swing * 0.4, 7, 3);
    ctx.fillRect(13, 27 - swing * 0.4, 7, 3);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(4, 11, 16, 10);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(5, 11, 14, 3);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(10, 15, 4, 2);
    ctx.fillRect(11, 14, 2, 4);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(1, 12 - swing * 0.5, 3, 6);
    ctx.fillRect(20, 12 + swing * 0.5, 3, 6);
    ctx.fillStyle = '#fde0c2';
    ctx.fillRect(1, 18 - swing * 0.5, 3, 2);
    ctx.fillRect(20, 18 + swing * 0.5, 3, 2);
    ctx.fillStyle = '#854d0e';
    ctx.fillRect(3, 2, 18, 11);
    ctx.fillStyle = '#fde0c2';
    ctx.fillRect(5, 3, 14, 9);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(5, -3, 14, 5);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(5, 1, 14, 1.5);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(11, -2, 2, 4);
    ctx.fillRect(10, -1, 4, 2);
    drawNurseTool2D(ctx, hx, hy, facing, swingOffset);
    ctx.fillStyle = '#111827';
    ctx.fillRect(facing === 1 ? 10 : 7, 6, 2, 2);
    ctx.fillRect(facing === 1 ? 15 : 12, 6, 2, 2);
    ctx.fillStyle = '#be185d';
    ctx.fillRect(facing === 1 ? 11 : 9, 9, 4, 1.5);
  } else if (charId === 'sven') {
    // Sven (normale grootte): Elektricien met veiligheidshelm, geel/oranje hesje & Elektriciteit-wapen!
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(5, 20 + swing, 6, 8 - swing);
    ctx.fillRect(13, 20 - swing, 6, 8 + swing);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(4, 27 + swing * 0.4, 7, 3);
    ctx.fillRect(13, 27 - swing * 0.4, 7, 3);
    // Koningsblauw werkshirt + geel veiligheidshesje met reflecterende band
    ctx.fillStyle = '#1d4ed8';
    ctx.fillRect(4, 11, 16, 10);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(5, 11, 14, 9);
    ctx.fillStyle = '#f97316';
    ctx.fillRect(5, 15, 14, 2);
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(6, 13, 12, 1.5);
    // Gereedschapsriem
    ctx.fillStyle = '#78350f';
    ctx.fillRect(4, 19, 16, 2);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(11, 19, 3, 2);
    // Mouwen & handen
    ctx.fillStyle = '#1d4ed8';
    ctx.fillRect(1, 12 - swing * 0.5, 3, 6);
    ctx.fillRect(20, 12 + swing * 0.5, 3, 6);
    ctx.fillStyle = '#f5b98b';
    ctx.fillRect(1, 18 - swing * 0.5, 3, 2);
    ctx.fillRect(20, 18 + swing * 0.5, 3, 2);
    // Elektriciteit wapen!
    drawElectricWeapon2D(ctx, worldTime, hx, hy, facing, swingOffset);
    // Gezicht & kort baardje
    ctx.fillStyle = '#f5b98b';
    ctx.fillRect(5, 3, 14, 9);
    ctx.fillStyle = '#78350f';
    ctx.fillRect(4, 3, 2, 4);
    ctx.fillRect(18, 3, 2, 4);
    ctx.fillStyle = '#92400e';
    ctx.fillRect(facing === 1 ? 10 : 7, 9, 6, 2.5);
    // Gele elektricien-veiligheidshelm + bliksemlogo!
    ctx.fillStyle = '#eab308';
    ctx.fillRect(4, -3, 16, 5);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(6, -4, 12, 4);
    ctx.fillStyle = '#ca8a04';
    ctx.fillRect(facing === 1 ? 4 : 2, 1, 18, 2);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(facing === 1 ? 12 : 9, -2, 3, 3);
    // Ogen
    ctx.fillStyle = '#111827';
    ctx.fillRect(facing === 1 ? 10 : 7, 6, 2, 2);
    ctx.fillRect(facing === 1 ? 15 : 12, 6, 2, 2);
  }

  ctx.restore();
}

function drawLegoHeroSprite(
  ctx: CanvasRenderingContext2D,
  worldTime: number,
  px: number,
  py: number,
  heroId: LegoHeroId,
  facing: 1 | -1,
  swing: number,
  poweredUp: boolean,
  hasWeapon: boolean,
  swingTimer: number,
  withBadge?: string,
) {
  if (poweredUp) {
    ctx.fillStyle = 'rgba(250, 204, 21, 0.34)';
    ctx.fillRect(px - 3, py - 5, 30, 36);
  }

  const skinYellow = '#fde047';
  let legCol = '#1e293b';
  let bootCol = '#0f172a';
  let torsoCol = '#dc2626';
  let torsoShade = '#991b1b';
  let sleeveCol = '#dc2626';
  let handCol = skinYellow;
  let headCol = skinYellow;

  if (heroId === 'iron_man') {
    legCol = '#b91c1c';
    bootCol = '#eab308';
    torsoCol = '#dc2626';
    torsoShade = '#facc15';
    sleeveCol = '#dc2626';
    handCol = '#facc15';
    headCol = '#dc2626';
  } else if (heroId === 'captain_america') {
    legCol = '#1d4ed8';
    bootCol = '#dc2626';
    torsoCol = '#1d4ed8';
    torsoShade = '#dc2626';
    sleeveCol = '#1d4ed8';
    handCol = '#dc2626';
    headCol = skinYellow;
  } else if (heroId === 'thor') {
    legCol = '#1e293b';
    bootCol = '#334155';
    torsoCol = '#1e293b';
    torsoShade = '#64748b';
    sleeveCol = skinYellow;
    handCol = skinYellow;
    headCol = skinYellow;
  } else if (heroId === 'hulk') {
    legCol = '#7e22ce';
    bootCol = '#16a34a';
    torsoCol = '#22c55e';
    torsoShade = '#15803d';
    sleeveCol = '#22c55e';
    handCol = '#16a34a';
    headCol = '#22c55e';
  } else if (heroId === 'tom') {
    legCol = '#504e37';
    bootCol = '#27272a';
    torsoCol = '#5e5b41';
    torsoShade = '#45432f';
    sleeveCol = '#5e5b41';
    handCol = skinYellow;
    headCol = skinYellow;
  } else if (heroId === 'doctor_strange') {
    legCol = '#1e3a8a';
    bootCol = '#0f172a';
    torsoCol = '#1d4ed8';
    torsoShade = '#1e3a8a';
    sleeveCol = '#1d4ed8';
    handCol = skinYellow;
    headCol = skinYellow;
  }

  if (heroId === 'thor' || heroId === 'doctor_strange') {
    const capeX = facing === 1 ? px - 1 : px + 17;
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(capeX, py + 11, 8, 16);
    ctx.fillStyle = heroId === 'doctor_strange' ? '#facc15' : '#991b1b';
    ctx.fillRect(capeX, py + 10, 8, 3);
  }

  ctx.fillStyle = legCol;
  ctx.fillRect(px + 5, py + 20 + swing * 0.7, 6, 8 - swing * 0.5);
  ctx.fillRect(px + 13, py + 20 - swing * 0.7, 6, 8 + swing * 0.5);
  ctx.fillStyle = bootCol;
  ctx.fillRect(px + 4, py + 26 + swing * 0.4, 7, 4);
  ctx.fillRect(px + 13, py + 26 - swing * 0.4, 7, 4);

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(px + 5, py + 19, 14, 2);

  ctx.fillStyle = torsoCol;
  ctx.fillRect(px + 4, py + 10, 16, 10);
  ctx.fillStyle = torsoShade;
  ctx.fillRect(px + 5, py + 15, 14, 4);

  if (heroId === 'iron_man') {
    ctx.fillStyle = '#facc15';
    ctx.fillRect(px + 7, py + 11, 10, 5);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(px + 10, py + 12, 4, 4);
    ctx.fillStyle = '#e0f2fe';
    ctx.fillRect(px + 11, py + 13, 2, 2);
  } else if (heroId === 'captain_america') {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(px + 10, py + 11, 4, 4);
    ctx.fillRect(px + 6, py + 16, 4, 3);
    ctx.fillRect(px + 14, py + 16, 4, 3);
  } else if (heroId === 'thor') {
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(px + 7, py + 11, 3, 3);
    ctx.fillRect(px + 14, py + 11, 3, 3);
    ctx.fillRect(px + 8, py + 15, 3, 3);
    ctx.fillRect(px + 13, py + 15, 3, 3);
  } else if (heroId === 'hulk') {
    ctx.fillStyle = '#15803d';
    ctx.fillRect(px + 6, py + 12, 5, 3);
    ctx.fillRect(px + 13, py + 12, 5, 3);
  } else if (heroId === 'tom') {
    ctx.fillStyle = '#18181b';
    ctx.fillRect(px + 11, py + 10, 2, 9);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(px + 11, py + 11, 2, 2);
  } else if (heroId === 'doctor_strange') {
    ctx.fillStyle = '#facc15';
    ctx.fillRect(px + 10, py + 12, 4, 4);
    ctx.fillStyle = '#4ade80';
    ctx.fillRect(px + 11, py + 13, 2, 2);
  }

  ctx.fillStyle = sleeveCol;
  ctx.fillRect(px + 1, py + 11 - swing * 0.5, 3, 6);
  ctx.fillRect(px + 20, py + 11 + swing * 0.5, 3, 6);
  ctx.fillStyle = handCol;
  ctx.fillRect(px + 1, py + 17 - swing * 0.5, 3, 3);
  ctx.fillRect(px + 20, py + 17 + swing * 0.5, 3, 3);

  if (heroId === 'captain_america') {
    const shX = facing === 1 ? px - 4 : px + 18;
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(shX, py + 11, 9, 9);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(shX + 2, py + 13, 5, 5);
    ctx.fillStyle = '#1d4ed8';
    ctx.fillRect(shX + 3, py + 14, 3, 3);
  }

  if (heroId === 'tom') {
    const swingOffset =
      swingTimer > 0 ? Math.sin((14 - swingTimer) * 0.35) * 10 : 0;
    const hx = facing === 1 ? px + 21 : px + 3;
    const hy = py + 14;
    drawMagicHoe2D(ctx, worldTime, hx, hy, facing, swingOffset, true);
  } else if (hasWeapon || heroId === 'thor') {
    const swingOffset =
      swingTimer > 0 ? Math.sin((14 - swingTimer) * 0.35) * 10 : 0;
    const hx = facing === 1 ? px + 21 : px + 3;
    const hy = py + 14;
    drawMjolnir2D(ctx, worldTime, hx, hy, facing, swingOffset, hasWeapon);
  }

  if (heroId === 'doctor_strange' && !hasWeapon) {
    const spX = facing === 1 ? px + 22 : px - 3;
    ctx.strokeStyle = '#fb923c';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(spX, py + 16, 4 + Math.sin(worldTime * 0.25), 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.fillStyle = headCol;
  ctx.fillRect(px + 5, py + 1, 14, 9);
  const studCol =
    heroId === 'iron_man'
      ? '#dc2626'
      : heroId === 'captain_america'
        ? '#1d4ed8'
        : heroId === 'thor'
          ? '#eab308'
          : heroId === 'hulk'
            ? '#111827'
            : heroId === 'tom'
              ? '#6f2939'
              : '#1e293b';
  ctx.fillStyle = studCol;
  ctx.fillRect(px + 9, py - 4, 6, 3);

  if (heroId === 'iron_man') {
    ctx.fillStyle = '#facc15';
    ctx.fillRect(px + 7, py + 2, 10, 7);
    ctx.fillStyle = '#7dd3fc';
    ctx.fillRect(px + (facing === 1 ? 10 : 8), py + 4, 3, 2);
    ctx.fillRect(px + (facing === 1 ? 14 : 12), py + 4, 3, 2);
  } else if (heroId === 'captain_america') {
    ctx.fillStyle = '#1d4ed8';
    ctx.fillRect(px + 5, py - 1, 14, 6);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(px + 10, py, 4, 3);
    ctx.fillStyle = '#111827';
    ctx.fillRect(px + (facing === 1 ? 10 : 7), py + 5, 2, 2);
    ctx.fillRect(px + (facing === 1 ? 15 : 12), py + 5, 2, 2);
  } else if (heroId === 'thor') {
    ctx.fillStyle = '#eab308';
    ctx.fillRect(px + 4, py - 1, 16, 4);
    ctx.fillRect(px + (facing === 1 ? 4 : 16), py + 2, 4, 7);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(px + 3, py - 2, 3, 4);
    ctx.fillRect(px + 18, py - 2, 3, 4);
    ctx.fillStyle = '#111827';
    ctx.fillRect(px + (facing === 1 ? 10 : 7), py + 4, 2, 2);
    ctx.fillRect(px + (facing === 1 ? 15 : 12), py + 4, 2, 2);
    ctx.fillStyle = '#ca8a04';
    ctx.fillRect(px + (facing === 1 ? 10 : 8), py + 7, 6, 2);
  } else if (heroId === 'hulk') {
    ctx.fillStyle = '#111827';
    ctx.fillRect(px + 4, py - 2, 16, 4);
    ctx.fillRect(px + 6, py + 1, 3, 2);
    ctx.fillRect(px + 15, py + 1, 3, 2);
    ctx.fillStyle = '#111827';
    ctx.fillRect(px + (facing === 1 ? 10 : 7), py + 4, 2, 2);
    ctx.fillRect(px + (facing === 1 ? 15 : 12), py + 4, 2, 2);
    ctx.fillRect(px + (facing === 1 ? 10 : 8), py + 7, 6, 2);
  } else if (heroId === 'tom') {
    ctx.fillStyle = '#6f2939';
    ctx.fillRect(px + 4, py - 2, 16, 4);
    ctx.fillStyle = '#451822';
    ctx.fillRect(px + 3, py, 18, 3);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(px + (facing === 1 ? 10 : 7), py + 4, 2, 2);
    ctx.fillRect(px + (facing === 1 ? 15 : 12), py + 4, 2, 2);
    ctx.fillStyle = 'rgba(224, 242, 254, 0.55)';
    ctx.fillRect(px + (facing === 1 ? 9 : 6), py + 3, 4, 4);
    ctx.fillRect(px + (facing === 1 ? 14 : 11), py + 3, 4, 4);
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1;
    ctx.strokeRect(px + (facing === 1 ? 9 : 6), py + 3, 4, 4);
    ctx.strokeRect(px + (facing === 1 ? 14 : 11), py + 3, 4, 4);
  } else if (heroId === 'doctor_strange') {
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(px + 4, py - 1, 16, 4);
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(px + 4, py + 1, 2, 3);
    ctx.fillRect(px + 18, py + 1, 2, 3);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(px + (facing === 1 ? 2 : 18), py + 6, 4, 6);
    ctx.fillStyle = '#111827';
    ctx.fillRect(px + (facing === 1 ? 10 : 7), py + 4, 2, 2);
    ctx.fillRect(px + (facing === 1 ? 15 : 12), py + 4, 2, 2);
    ctx.fillRect(px + (facing === 1 ? 11 : 9), py + 7, 4, 2);
  }

  if (withBadge) {
    ctx.font = '900 10px "Courier New", monospace';
    ctx.textAlign = 'center';
    const bw = Math.max(48, ctx.measureText(withBadge).width + 10);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
    ctx.fillRect(px + 12 - bw / 2, py - 22, bw, 14);
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(px + 12 - bw / 2, py - 22, bw, 14);
    ctx.fillStyle = '#fde047';
    ctx.fillText(withBadge, px + 12, py - 12);
  }
}

export function renderCharacterPreviewCanvas(
  canvas: HTMLCanvasElement,
  opts: {
    theme: GameTheme;
    playerCharacter: PlayableCharacterId;
    legoHero: LegoHeroId;
    worldTime?: number;
  },
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;
  const wt = opts.worldTime ?? 12;
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, w, h);

  const glow = ctx.createRadialGradient(w / 2, h * 0.56, 2, w / 2, h * 0.56, w * 0.48);
  glow.addColorStop(
    0,
    opts.theme === 'lego' ? 'rgba(250, 204, 21, 0.25)' : 'rgba(56, 189, 248, 0.24)',
  );
  glow.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);

  const scale = Math.min(w / 46, h / 46);
  ctx.save();
  ctx.translate(w / 2 - 14 * scale, h / 2 - 13 * scale);
  ctx.scale(scale, scale);

  if (opts.theme === 'lego') {
    drawLegoHeroSprite(ctx, wt, 0, 0, opts.legoHero, 1, 0, false, true, 0);
  } else {
    drawMinecraftHeroSprite(
      ctx,
      wt,
      0,
      0,
      opts.playerCharacter,
      1,
      0,
      false,
      0,
    );
  }
  ctx.restore();
}

function drawWhiteOrc2D(
  ctx: CanvasRenderingContext2D,
  worldTime: number,
  gx: number,
  gy: number,
  gw: number,
  gh: number,
  hitWhite = false,
) {
  const cx = gx + gw / 2;
  const breath = Math.sin(worldTime * 0.14) * 1.5;
  const dy = gy + breath;

  ctx.fillStyle = hitWhite ? 'rgba(254, 240, 138, 0.48)' : 'rgba(220, 38, 38, 0.22)';
  ctx.fillRect(gx - 6, dy - 6, gw + 12, gh + 12);

  ctx.fillStyle = hitWhite ? '#ffffff' : '#334155';
  ctx.fillRect(gx + 14, dy + gh - 20, 14, 20);
  ctx.fillRect(gx + gw - 28, dy + gh - 20, 14, 20);
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(gx + 12, dy + gh - 6, 17, 6);
  ctx.fillRect(gx + gw - 29, dy + gh - 6, 17, 6);

  ctx.fillStyle = hitWhite ? '#ffffff' : '#cbd5e1';
  ctx.fillRect(gx + 10, dy + 22, gw - 20, gh - 38);
  ctx.fillStyle = hitWhite ? '#fef08a' : '#f1f5f9';
  ctx.fillRect(gx + 14, dy + 24, gw - 28, gh - 44);

  ctx.fillStyle = '#7f1d1d';
  ctx.fillRect(gx + 18, dy + 31, 16, 3);
  ctx.fillRect(gx + 26, dy + 38, 18, 3);
  ctx.fillStyle = '#292524';
  ctx.fillRect(gx + 10, dy + 42, gw - 20, 7);
  ctx.fillStyle = '#64748b';
  ctx.fillRect(cx - 5, dy + 41, 10, 9);

  ctx.fillStyle = '#475569';
  ctx.fillRect(gx + gw - 16, dy + 19, 14, 14);
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(gx + gw - 14, dy + 15, 4, 5);
  ctx.fillRect(gx + gw - 7, dy + 15, 4, 5);

  ctx.fillStyle = hitWhite ? '#ffffff' : '#e2e8f0';
  ctx.fillRect(gx + gw - 10, dy + 31, 9, 18);
  ctx.fillStyle = '#334155';
  ctx.fillRect(gx + gw - 6, dy + 38, 14, 5);
  ctx.fillStyle = '#475569';
  ctx.fillRect(gx + gw + 4, dy + 33, 12, 16);
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(gx + gw + 7, dy + 29, 4, 5);
  ctx.fillRect(gx + gw + 7, dy + 48, 4, 5);
  ctx.fillRect(gx + gw + 15, dy + 38, 4, 5);

  ctx.fillStyle = hitWhite ? '#ffffff' : '#e2e8f0';
  ctx.fillRect(gx + 1, dy + 31, 9, 14);
  ctx.fillStyle = '#475569';
  ctx.fillRect(gx - 5, dy + 42, 10, 6);
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(gx - 12, dy + 41, 9, 3);
  ctx.fillRect(gx - 12, dy + 46, 9, 3);

  ctx.fillStyle = hitWhite ? '#ffffff' : '#e2e8f0';
  ctx.fillRect(cx - 14, dy + 2, 28, 22);
  ctx.fillStyle = hitWhite ? '#fef9c3' : '#f8fafc';
  ctx.fillRect(cx - 11, dy + 4, 22, 16);
  ctx.fillStyle = '#991b1b';
  ctx.fillRect(cx - 8, dy + 4, 3, 12);
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(cx - 18, dy + 7, 5, 7);
  ctx.fillRect(cx + 13, dy + 7, 5, 7);
  ctx.fillStyle = '#111827';
  ctx.fillRect(cx - 10, dy + 9, 7, 4);
  ctx.fillRect(cx + 3, dy + 9, 7, 4);
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(cx - 8, dy + 10, 4, 2);
  ctx.fillRect(cx + 5, dy + 10, 4, 2);
  ctx.fillStyle = '#1f2937';
  ctx.fillRect(cx - 8, dy + 17, 16, 5);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(cx - 7, dy + 15, 3, 4);
  ctx.fillRect(cx + 4, dy + 15, 3, 4);

  ctx.font = '900 11px "Courier New", monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fca5a5';
  ctx.fillText('☠️ WITTE ORK (AZOG)', cx, dy - 10);
}

export function render2DScene(
  ctx: CanvasRenderingContext2D,
  s: Render2DState,
) {
  const isLego = s.theme === 'lego';
  const textures = getThemeTextures(s.theme);
  const { logicalWidth, logicalHeight, cameraX, worldTime } = s;
  const camY = s.cameraY ?? 0;
  const gridRows = s.grid.length || LEVEL_ROWS;

  const drawLuigi2D = (
    lx: number,
    ly: number,
    facing: 1 | -1,
    happyHop = 0,
    reachingLeft = false,
  ) => {
    const dy = Math.floor(ly + happyHop);
    const skin = isLego ? '#fde047' : '#fde0c2';

    ctx.fillStyle = '#78350f';
    ctx.fillRect(lx + 4, dy + 26, 6, 4);
    ctx.fillRect(lx + 14, dy + 26, 6, 4);

    ctx.fillStyle = '#1d4ed8';
    ctx.fillRect(lx + 5, dy + 17, 14, 10);
    ctx.fillRect(lx + 6, dy + 13, 3, 5);
    ctx.fillRect(lx + 15, dy + 13, 3, 5);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(lx + 7, dy + 17, 2, 2);
    ctx.fillRect(lx + 15, dy + 17, 2, 2);

    ctx.fillStyle = '#16a34a';
    ctx.fillRect(lx + 4, dy + 11, 16, 7);
    ctx.fillStyle = '#15803d';
    ctx.fillRect(lx + 1, dy + 12, 3, 6);
    ctx.fillRect(lx + 20, dy + 12, 3, 6);
    ctx.fillStyle = '#ffffff';
    if (reachingLeft) {
      ctx.fillRect(lx - 2, dy + 13, 5, 4);
      ctx.fillRect(lx + 20, dy + 16, 4, 4);
    } else {
      ctx.fillRect(lx, dy + 16, 4, 4);
      ctx.fillRect(lx + 20, dy + 16, 4, 4);
    }

    ctx.fillStyle = '#451a03';
    ctx.fillRect(lx + 4, dy + 3, 16, 8);
    ctx.fillStyle = skin;
    ctx.fillRect(lx + 5, dy + 3, 14, 9);

    ctx.fillStyle = '#16a34a';
    ctx.fillRect(lx + 4, dy - 3, 16, 6);
    ctx.fillStyle = '#15803d';
    ctx.fillRect(facing === 1 ? lx + 12 : lx + 2, dy + 1, 10, 2);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(lx + 9, dy - 2, 6, 4);
    ctx.fillStyle = '#15803d';
    ctx.fillRect(lx + 11, dy - 1.5, 1.5, 3);
    ctx.fillRect(lx + 11, dy + 0.5, 3, 1);

    ctx.fillStyle = '#111827';
    ctx.fillRect(lx + (facing === 1 ? 10 : 7), dy + 5, 2, 2);
    ctx.fillRect(lx + (facing === 1 ? 15 : 12), dy + 5, 2, 2);
    ctx.fillStyle = skin;
    ctx.fillRect(lx + (facing === 1 ? 12 : 9), dy + 7, 3, 2);
    ctx.fillStyle = '#291509';
    ctx.fillRect(lx + (facing === 1 ? 9 : 7), dy + 9, 8, 2);
  };

  const getHeroName = () => {
    if (isLego) {
      switch (s.legoHero) {
        case 'iron_man':
          return 'IRON MAN';
        case 'captain_america':
          return 'CAPTAIN AMERICA';
        case 'thor':
          return 'THOR';
        case 'hulk':
          return 'HULK';
        case 'doctor_strange':
          return 'DR. STRANGE';
        default:
          return 'TOM';
      }
    }
    switch (s.playerCharacter) {
      case 'isa':
        return 'ISA';
      case 'jet':
        return 'JET';
      case 'sylvia':
        return 'SYLVIA';
      case 'jil':
        return 'JIL';
      case 'sven':
        return 'SVEN';
      default:
        return 'TOM';
    }
  };
  const rescuedIsMario = !isLego && s.playerCharacter !== 'tom';
  const rescuedName = rescuedIsMario ? 'Luigi' : 'Isa';

  const drawMysterio2D = (gx: number, gy: number, gw: number, gh: number) => {
    const cx = gx + gw / 2;
    const hover = Math.sin(worldTime * 0.14) * 3;
    const dy = gy + hover;

    ctx.fillStyle = 'rgba(168, 85, 247, 0.22)';
    ctx.fillRect(gx - 6, dy - 6, gw + 12, gh + 12);
    ctx.fillStyle = 'rgba(45, 212, 191, 0.22)';
    ctx.fillRect(gx - 2, dy - 10, gw + 4, 24);

    ctx.fillStyle = '#6b21a8';
    ctx.fillRect(gx + 2, dy + 16, gw - 4, gh - 12);
    ctx.fillStyle = '#9333ea';
    ctx.fillRect(gx + 6, dy + 18, gw - 12, gh - 16);

    ctx.fillStyle = '#15803d';
    ctx.fillRect(gx + 9, dy + 18, gw - 18, gh - 22);
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(gx + 12, dy + 20, gw - 24, 12);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(gx + 7, dy + 16, 7, 7);
    ctx.fillRect(gx + gw - 14, dy + 16, 7, 7);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(gx + 9, dy + 18, 3, 3);
    ctx.fillRect(gx + gw - 12, dy + 18, 3, 3);

    ctx.fillStyle = '#0d9488';
    ctx.fillRect(cx - 12, dy - 2, 24, 20);
    ctx.fillStyle = '#2dd4bf';
    ctx.fillRect(cx - 10, dy - 5, 20, 21);
    ctx.fillStyle = '#99f6e4';
    ctx.fillRect(cx - 7, dy - 3, 14, 14);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(cx - 6, dy - 1, 4, 4);

    ctx.font = '900 10px "Courier New", monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#c084fc';
    ctx.fillText('🔮 MYSTERIO', cx, dy - 12);
  };

  const drawDoctorDoom2D = (
    gx: number,
    gy: number,
    gw: number,
    gh: number,
    hitWhite = false,
    showLabel = true,
  ) => {
    const cx = gx + gw / 2;
    const hover = Math.sin(worldTime * 0.14) * 3;
    const dy = gy + hover;

    ctx.fillStyle = hitWhite ? 'rgba(254, 240, 138, 0.45)' : 'rgba(34, 197, 94, 0.25)';
    ctx.fillRect(gx - 6, dy - 6, gw + 12, gh + 12);

    ctx.fillStyle = hitWhite ? '#bbf7d0' : '#166534';
    ctx.fillRect(gx + 4, dy + 6, gw - 8, gh - 8);
    ctx.fillStyle = hitWhite ? '#dcfce7' : '#15803d';
    ctx.fillRect(gx + 8, dy, gw - 16, 22);
    ctx.fillRect(cx - 6, dy - 5, 12, 5);

    ctx.fillStyle = hitWhite ? '#ffffff' : '#94a3b8';
    ctx.fillRect(gx + 10, dy + 26, gw - 20, gh - 34);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(gx + 6, dy + 24, 12, 10);
    ctx.fillRect(gx + gw - 18, dy + 24, 12, 10);

    ctx.fillStyle = '#facc15';
    ctx.fillRect(gx + 12, dy + 26, 6, 6);
    ctx.fillRect(gx + gw - 18, dy + 26, 6, 6);
    ctx.fillRect(gx + 10, dy + gh - 16, gw - 20, 5);

    const faceW = Math.max(22, gw * 0.44);
    const faceH = Math.max(18, gh * 0.34);
    const fx = cx - faceW / 2;
    const fy = dy + 5;
    ctx.fillStyle = '#14532d';
    ctx.fillRect(fx - 3, fy - 2, faceW + 6, faceH + 4);
    ctx.fillStyle = hitWhite ? '#fef08a' : '#cbd5e1';
    ctx.fillRect(fx, fy, faceW, faceH);
    ctx.fillStyle = '#64748b';
    ctx.fillRect(fx, fy + faceH - 5, faceW, 5);
    ctx.fillStyle = '#052e16';
    ctx.fillRect(fx + 3, fy + 5, 6, 4);
    ctx.fillRect(fx + faceW - 9, fy + 5, 6, 4);
    ctx.fillStyle = '#4ade80';
    ctx.fillRect(fx + 4, fy + 6, 4, 2);
    ctx.fillRect(fx + faceW - 8, fy + 6, 4, 2);
    ctx.fillStyle = '#334155';
    ctx.fillRect(fx + 5, fy + faceH - 4, faceW - 10, 2);

    ctx.fillStyle = '#4ade80';
    ctx.fillRect(gx + 2, dy + gh - 22, 8, 8);
    ctx.fillRect(gx + gw - 10, dy + gh - 22, 8, 8);

    if (showLabel) {
      ctx.font = '900 11px "Courier New", monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#4ade80';
      ctx.fillText('⚡ DOCTOR DOOM', cx, dy - 12);
    }
  };

  const drawKingKong2D = (
    gx: number,
    gy: number,
    gw: number,
    gh: number,
    hitWhite = false,
  ) => {
    const cx = gx + gw / 2;
    const pound = Math.sin(worldTime * 0.22);
    const armBeat = Math.abs(pound) * 6;

    // Aura & dreigende schaduw
    ctx.fillStyle = hitWhite ? 'rgba(254, 240, 138, 0.45)' : 'rgba(234, 88, 12, 0.22)';
    ctx.fillRect(gx - 8, gy - 6, gw + 16, gh + 10);

    // Zware poten
    ctx.fillStyle = hitWhite ? '#fef08a' : '#451a03';
    ctx.fillRect(gx + 10, gy + gh - 16, 16, 16);
    ctx.fillRect(gx + gw - 26, gy + gh - 16, 16, 16);

    // Breed gespierd gorilla-lijf
    ctx.fillStyle = hitWhite ? '#fde68a' : isLego ? '#3f2e21' : '#57280e';
    ctx.fillRect(gx + 6, gy + 20, gw - 12, gh - 32);
    // Lichtere borstplaat
    ctx.fillStyle = hitWhite ? '#ffffff' : isLego ? '#d97706' : '#a16207';
    ctx.fillRect(gx + 16, gy + 24, gw - 32, 24);
    ctx.fillStyle = hitWhite ? '#fef08a' : '#78350f';
    ctx.fillRect(cx - 2, gy + 26, 4, 20);

    // Grote slaande armen
    ctx.fillStyle = hitWhite ? '#fef08a' : '#451a03';
    ctx.fillRect(gx - 6, gy + 22 - armBeat, 14, 34);
    ctx.fillRect(gx + gw - 8, gy + 22 - (6 - armBeat), 14, 34);
    // Knokkel-vuisten
    ctx.fillStyle = hitWhite ? '#ffffff' : '#78350f';
    ctx.fillRect(gx - 8, gy + 50 - armBeat, 16, 12);
    ctx.fillRect(gx + gw - 8, gy + 50 - (6 - armBeat), 16, 12);

    // Gorilla kop & gouden arcade-kroon
    ctx.fillStyle = hitWhite ? '#fef08a' : '#451a03';
    ctx.fillRect(cx - 18, gy + 2, 36, 24);
    ctx.fillStyle = hitWhite ? '#ffffff' : '#b45309';
    ctx.fillRect(cx - 14, gy + 11, 28, 14);
    // Boze rode ogen
    ctx.fillStyle = '#111827';
    ctx.fillRect(cx - 11, gy + 7, 8, 5);
    ctx.fillRect(cx + 3, gy + 7, 8, 5);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(cx - 8, gy + 8, 4, 3);
    ctx.fillRect(cx + 5, gy + 8, 4, 3);
    // Mond met slagtanden
    ctx.fillStyle = '#111827';
    ctx.fillRect(cx - 10, gy + 18, 20, 6);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(cx - 8, gy + 18, 3, 4);
    ctx.fillRect(cx + 5, gy + 18, 3, 4);

    // Kroon bovenop
    ctx.fillStyle = '#facc15';
    ctx.fillRect(cx - 11, gy - 7, 22, 7);
    ctx.fillRect(cx - 11, gy - 12, 4, 5);
    ctx.fillRect(cx - 2, gy - 14, 4, 7);
    ctx.fillRect(cx + 7, gy - 12, 4, 5);

    ctx.font = '900 11px "Courier New", monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#facc15';
    ctx.fillText(isLego ? '🦍 MEGA KONG-BOT' : '🦍 KONING KONG', cx, gy - 20);
  };

  ctx.clearRect(0, 0, logicalWidth, logicalHeight);
  ctx.save();

  if (s.screenShake > 0) {
    const sx = (Math.random() - 0.5) * (s.screenShake * 0.6);
    const sy = (Math.random() - 0.5) * (s.screenShake * 0.6);
    ctx.translate(sx, sy);
  }

  // 1. Background
  const skyGrad = ctx.createLinearGradient(0, 0, 0, logicalHeight);
  if (s.level === 1) {
    skyGrad.addColorStop(0, '#38bdf8');
    skyGrad.addColorStop(0.65, '#bae6fd');
    skyGrad.addColorStop(1, '#e0f2fe');
  } else if (s.level === 3) {
    skyGrad.addColorStop(0, '#0b1120');
    skyGrad.addColorStop(0.45, '#1e293b');
    skyGrad.addColorStop(0.85, '#334155');
    skyGrad.addColorStop(1, '#475569');
  } else if (s.level === 4) {
    skyGrad.addColorStop(0, '#050814');
    skyGrad.addColorStop(0.5, '#111827');
    skyGrad.addColorStop(1, '#1e1b4b');
  } else {
    skyGrad.addColorStop(0, '#1e1b4b');
    skyGrad.addColorStop(0.55, '#4c0519');
    skyGrad.addColorStop(1, '#7f1d1d');
  }
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, logicalWidth, logicalHeight);

  if (s.isaCutscene && s.isaCutscene.skyDarken > 0) {
    ctx.fillStyle = `rgba(30, 6, 52, ${(s.isaCutscene.skyDarken * 0.58).toFixed(2)})`;
    ctx.fillRect(0, 0, logicalWidth, logicalHeight);
  }

  if (s.finalBattle?.started && !s.finalBattle.defeated) {
    ctx.fillStyle =
      s.level === 3 ? 'rgba(15, 23, 42, 0.35)' : 'rgba(28, 4, 24, 0.42)';
    ctx.fillRect(0, 0, logicalWidth, logicalHeight);
  }

  if (s.finalBattle && s.finalBattle.skyHeroGlow > 0) {
    ctx.fillStyle = `rgba(253, 224, 71, ${(s.finalBattle.skyHeroGlow * 0.28).toFixed(2)})`;
    ctx.fillRect(0, 0, logicalWidth, logicalHeight);
  }

  if (s.finalBattle && s.finalBattle.sunsetAlpha > 0) {
    const sa = s.finalBattle.sunsetAlpha;
    ctx.save();
    ctx.globalAlpha = sa;
    const sunsetGrad = ctx.createLinearGradient(0, 0, 0, logicalHeight);
    sunsetGrad.addColorStop(0, '#1e103c');
    sunsetGrad.addColorStop(0.32, '#701a75');
    sunsetGrad.addColorStop(0.62, '#e11d48');
    sunsetGrad.addColorStop(0.84, '#fb923c');
    sunsetGrad.addColorStop(1, '#fde047');
    ctx.fillStyle = sunsetGrad;
    ctx.fillRect(0, 0, logicalWidth, logicalHeight);

    for (let st = 0; st < 26; st++) {
      const sx = (st * 137 + 41) % logicalWidth;
      const sy = 52 + ((st * 73) % 145);
      const twinkle = 0.45 + 0.55 * Math.sin(worldTime * 0.08 + st * 1.7);
      ctx.fillStyle = `rgba(254, 249, 195, ${(twinkle * sa).toFixed(2)})`;
      const size = st % 4 === 0 ? 3 : 2;
      ctx.fillRect(sx, sy, size, size);
    }

    const glowX = logicalWidth - 150;
    const glowY = 175;
    const sunAura = ctx.createRadialGradient(glowX, glowY, 12, glowX, glowY, 155);
    sunAura.addColorStop(0, 'rgba(254, 249, 195, 0.95)');
    sunAura.addColorStop(0.35, 'rgba(253, 224, 71, 0.55)');
    sunAura.addColorStop(0.7, 'rgba(244, 114, 182, 0.22)');
    sunAura.addColorStop(1, 'rgba(244, 114, 182, 0)');
    ctx.fillStyle = sunAura;
    ctx.fillRect(glowX - 160, glowY - 160, 320, 320);
    ctx.restore();
  }

  const sunX = logicalWidth - 110;
  if (s.level === 1) {
    ctx.fillStyle = 'rgba(254, 240, 138, 0.35)';
    ctx.fillRect(sunX - 8, 32, 56, 56);
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(sunX, 40, 40, 40);
  } else if (s.level === 3) {
    // Misty Mountains sterren & bleke wintermaan
    for (let st = 0; st < 24; st++) {
      const sx = (st * 149 + 29) % logicalWidth;
      const sy = 18 + ((st * 61) % 185);
      const twinkle = 0.35 + 0.35 * Math.sin(worldTime * 0.03 + st * 1.4);
      ctx.fillStyle = `rgba(226, 232, 240, ${twinkle.toFixed(2)})`;
      ctx.fillRect(sx, sy, st % 3 === 0 ? 3 : 2, st % 3 === 0 ? 3 : 2);
    }
    const moonX = logicalWidth - 115;
    const moonY = 58;
    const moonGlow = ctx.createRadialGradient(moonX + 18, moonY + 18, 6, moonX + 18, moonY + 18, 56);
    moonGlow.addColorStop(0, 'rgba(248, 250, 252, 0.45)');
    moonGlow.addColorStop(1, 'rgba(148, 163, 184, 0)');
    ctx.fillStyle = moonGlow;
    ctx.fillRect(moonX - 38, moonY - 38, 112, 112);
    ctx.fillStyle = '#f1f5f9';
    ctx.fillRect(moonX, moonY, 36, 36);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(moonX + 6, moonY + 8, 8, 6);
    ctx.fillRect(moonX + 20, moonY + 20, 10, 8);
  } else if (s.level === 4) {
    // Arcade sterrenhemel achter de Donkey Kong toren
    for (let st = 0; st < 28; st++) {
      const sx = (st * 137 + 31) % logicalWidth;
      const sy = 16 + ((st * 53) % 240);
      const twinkle = 0.25 + 0.35 * Math.sin(worldTime * 0.04 + st * 1.3);
      ctx.fillStyle = `rgba(148, 163, 184, ${twinkle.toFixed(2)})`;
      ctx.fillRect(sx, sy, st % 4 === 0 ? 3 : 2, st % 4 === 0 ? 3 : 2);
    }
  } else if (!s.finalBattle || s.finalBattle.sunsetAlpha < 0.5) {
    ctx.fillStyle = 'rgba(253, 224, 71, 0.25)';
    ctx.fillRect(sunX - 8, 32, 56, 56);
    ctx.fillStyle = '#fef9c3';
    ctx.fillRect(sunX, 40, 40, 40);
  }

  if (s.level === 4) {
    // Stalen toren-pilaren & arcade verdiepingsborden op de achtergrond
    const gridCols = s.grid[0]?.length || LEVEL_COLS;
    for (const pc of [6, 18, 25, 37]) {
      const px = Math.floor(pc * TILE - cameraX);
      if (px < -40 || px > logicalWidth + 40) continue;
      ctx.fillStyle = 'rgba(30, 41, 59, 0.72)';
      ctx.fillRect(px + 8, 0, 16, logicalHeight);
      ctx.fillStyle = 'rgba(51, 65, 85, 0.55)';
      for (let py = (-(camY % 32) + 32) % 32; py < logicalHeight; py += 32) {
        ctx.fillRect(px + 10, py + 4, 12, 4);
      }
    }
    const floorSigns = [
      { row: 40, label: 'VERDIEPING 1 · VATEN-STEIGERS', color: '#fb923c' },
      { row: 28, label: 'VERDIEPING 2 · LOPENDE BANDEN & VEREN', color: '#38bdf8' },
      { row: 12, label: 'VERDIEPING 3 · KONING KONG TOP', color: '#facc15' },
    ];
    floorSigns.forEach((fs) => {
      const sy = Math.floor(fs.row * TILE - camY);
      if (sy < -40 || sy > logicalHeight + 40) return;
      const sx = Math.floor((gridCols * TILE) / 2 - cameraX);
      ctx.font = '900 11px "Courier New", monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
      const w = ctx.measureText(fs.label).width + 20;
      ctx.fillRect(sx - w / 2, sy - 14, w, 18);
      ctx.strokeStyle = fs.color;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(sx - w / 2, sy - 14, w, 18);
      ctx.fillStyle = fs.color;
      ctx.fillText(fs.label, sx, sy - 1);
    });
  } else if (s.level === 3) {
    // Rustige parallax Mistbergen met besneeuwde pieken & lichte nevel
    const yParallax = camY * 0.025;
    for (let i = 0; i < 14; i++) {
      const mx =
        (((i * 250 - cameraX * 0.16) % (logicalWidth + 320)) +
          (logicalWidth + 320)) %
          (logicalWidth + 320) -
        160;
      const mh = 135 + (i % 4) * 34;
      const baseBottom = logicalHeight + 36 - yParallax;
      const peakY = baseBottom - mh;
      ctx.fillStyle = i % 2 === 0 ? '#1e293b' : '#334155';
      ctx.beginPath();
      ctx.moveTo(mx - 20, baseBottom);
      ctx.lineTo(mx + 100, peakY);
      ctx.lineTo(mx + 220, baseBottom);
      ctx.closePath();
      ctx.fill();
      // Besneeuwde top
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath();
      ctx.moveTo(mx + 100, peakY);
      ctx.lineTo(mx + 64, peakY + 42);
      ctx.lineTo(mx + 88, peakY + 34);
      ctx.lineTo(mx + 108, peakY + 46);
      ctx.lineTo(mx + 136, peakY + 42);
      ctx.closePath();
      ctx.fill();
    }
    // Lage nevel & rustige sneeuwvlokken
    ctx.fillStyle = 'rgba(203, 213, 225, 0.1)';
    ctx.fillRect(0, logicalHeight - 95, logicalWidth, 95);
    for (let fl = 0; fl < 18; fl++) {
      const fx = ((fl * 127 + worldTime * (0.3 + (fl % 3) * 0.14)) % (logicalWidth + 40)) - 20;
      const fy = ((fl * 83 + worldTime * (0.45 + (fl % 3) * 0.15)) % (logicalHeight + 20)) - 10;
      ctx.fillStyle = 'rgba(248, 250, 252, 0.45)';
      ctx.fillRect(fx, fy, fl % 3 === 0 ? 3 : 2, fl % 3 === 0 ? 3 : 2);
    }
  } else if (isLego) {
    const cloudBody = s.level === 1 ? '#ffffff' : 'rgba(251, 146, 60, 0.35)';
    const cloudShade = s.level === 1 ? '#cbd5e1' : 'rgba(194, 65, 12, 0.35)';
    for (let i = 0; i < 12; i++) {
      const cx =
        (((i * 340 - cameraX * 0.22) % (logicalWidth + 300)) +
          (logicalWidth + 300)) %
          (logicalWidth + 300) -
        150;
      const cy = 50 + (i % 3) * 34;
      ctx.fillStyle = cloudBody;
      ctx.fillRect(cx, cy, 84, 16);
      ctx.fillRect(cx + 16, cy - 10, 48, 10);
      ctx.fillStyle = cloudShade;
      ctx.fillRect(cx, cy + 14, 84, 3);
      ctx.fillStyle = cloudBody;
      for (let st = 0; st < 4; st++) {
        ctx.fillRect(cx + 19 + st * 11, cy - 13, 7, 3);
      }
      ctx.fillRect(cx + 4, cy - 3, 7, 3);
      ctx.fillRect(cx + 71, cy - 3, 7, 3);
    }

    for (let i = 0; i < 18; i++) {
      const hx =
        (((i * 220 - cameraX * 0.4) % (logicalWidth + 260)) +
          (logicalWidth + 260)) %
          (logicalWidth + 260) -
        130;
      const hh = 70 + (i % 4) * 28;
      const hy = logicalHeight - 64 - hh;
      const baseCol =
        s.level === 1
          ? i % 3 === 0
            ? '#16a34a'
            : i % 3 === 1
              ? '#22c55e'
              : '#3b82f6'
          : i % 2 === 0
            ? '#7f1d1d'
            : '#450a0a';
      const topCol =
        s.level === 1
          ? i % 3 === 2
            ? '#60a5fa'
            : '#4ade80'
          : '#f97316';
      ctx.fillStyle = baseCol;
      ctx.fillRect(hx, hy + 20, 140, hh - 20);
      ctx.fillRect(hx + 24, hy, 92, 22);
      ctx.fillStyle = topCol;
      ctx.fillRect(hx, hy + 20, 140, 4);
      ctx.fillRect(hx + 24, hy, 92, 4);
      for (let sx = 4; sx < 134; sx += 16) {
        if (sx < 22 || sx > 114) {
          ctx.fillRect(hx + sx, hy + 16, 8, 4);
        }
      }
      for (let sx = 30; sx < 108; sx += 16) {
        ctx.fillRect(hx + sx, hy - 4, 8, 4);
      }
    }
  } else {
    ctx.fillStyle =
      s.level === 1 ? 'rgba(255, 255, 255, 0.85)' : 'rgba(251, 146, 60, 0.25)';
    for (let i = 0; i < 12; i++) {
      const cx =
        (((i * 340 - cameraX * 0.22) % (logicalWidth + 300)) +
          (logicalWidth + 300)) %
          (logicalWidth + 300) -
        150;
      const cy = 50 + (i % 3) * 34;
      ctx.fillRect(cx, cy, 84, 18);
      ctx.fillRect(cx + 16, cy - 10, 48, 12);
    }

    for (let i = 0; i < 18; i++) {
      const hx =
        (((i * 220 - cameraX * 0.4) % (logicalWidth + 260)) +
          (logicalWidth + 260)) %
          (logicalWidth + 260) -
        130;
      const hh = 70 + (i % 4) * 28;
      const hy = logicalHeight - 64 - hh;
      if (s.level === 1) {
        ctx.fillStyle = i % 2 === 0 ? '#4ade80' : '#22c55e';
        ctx.fillRect(hx, hy, 140, hh);
        ctx.fillStyle = '#16a34a';
        ctx.fillRect(hx, hy, 140, 8);
      } else {
        ctx.fillStyle = i % 2 === 0 ? '#450a0a' : '#2a0404';
        ctx.fillRect(hx, hy, 140, hh);
        ctx.fillStyle = '#ea580c';
        ctx.fillRect(hx, hy, 140, 6);
      }
    }
  }

  // 2. Tiles
  const gridCols = s.grid[0]?.length || LEVEL_COLS;
  const startCol = Math.max(0, Math.floor(cameraX / TILE));
  const endCol = Math.min(
    gridCols - 1,
    Math.ceil((cameraX + logicalWidth) / TILE),
  );
  const startRow = Math.max(0, Math.floor(camY / TILE) - 1);
  const endRow = Math.min(
    gridRows - 1,
    Math.ceil((camY + logicalHeight) / TILE) + 1,
  );

  const getLegoStudColors = (tile: number): [string, string] | null => {
    if (tile === 1) {
      if (s.level === 1) return ['#16a34a', '#86efac'];
      if (s.level === 3) return ['#cbd5e1', '#ffffff'];
      if (s.level === 4) return ['#dc2626', '#fb923c'];
      return ['#f59e0b', '#fef08a'];
    }
    if (tile === 2) {
      if (s.level === 1) return ['#8b4513', '#b5652d'];
      if (s.level === 3) return ['#475569', '#94a3b8'];
      if (s.level === 4) return ['#334155', '#64748b'];
      return ['#581c2b', '#9f1239'];
    }
    if (tile === 3) {
      if (s.level === 1 || s.level === 3) return ['#94a3b8', '#e2e8f0'];
      if (s.level === 4) return ['#1e293b', '#475569'];
      return ['#581c2b', '#9f1239'];
    }
    if (tile === 4) return ['#d99b52', '#f3c68a'];
    if (tile === 5 || tile === 6) return ['#facc15', '#fef9c3'];
    if (tile === 7) return ['#64748b', '#cbd5e1'];
    if (tile === 8) return ['#16a34a', '#86efac'];
    if (tile === 10) return ['#1e1b4b', '#6366f1'];
    if (tile === 11) return ['#dc2626', '#fde047'];
    if (tile === 12) return ['#4ade80', '#dcfce7'];
    if (tile === 13 || tile === 16) return ['#dc2626', '#fca5a5'];
    if (tile === 14) return ['#475569', '#bae6fd'];
    if (tile === 15) return ['#0284c7', '#bae6fd'];
    if (tile === 17) return ['#eab308', '#fef9c3'];
    return null;
  };

  for (let r = startRow; r <= endRow; r++) {
    for (let c = startCol; c <= endCol; c++) {
      const tile = s.grid[r][c];
      if (!tile) continue;

      let bounceY = 0;
      const bounce = s.blockBounces.find((b) => b.col === c && b.row === r);
      if (bounce) bounceY = bounce.offsetY;

      const drawX = Math.floor(c * TILE - cameraX);
      const drawY = Math.floor(r * TILE + bounceY - camY);

      if (s.level === 4 && (tile === 1 || tile === 17)) {
        // Klassieke Donkey Kong rode / gouden stalen traliebalken!
        const isGoldBeam = tile === 17;
        ctx.fillStyle = isGoldBeam ? '#713f12' : '#450a0a';
        ctx.fillRect(drawX, drawY, TILE, TILE);
        ctx.fillStyle = isGoldBeam ? '#eab308' : '#dc2626';
        ctx.fillRect(drawX, drawY, TILE, 6);
        ctx.fillRect(drawX, drawY + TILE - 6, TILE, 6);
        ctx.fillStyle = isGoldBeam ? '#fef08a' : '#fb923c';
        ctx.fillRect(drawX, drawY + 1, TILE, 2);
        // Kruis-spanten binnen de stalen balk
        ctx.strokeStyle = isGoldBeam ? '#ca8a04' : '#ea580c';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(drawX + 2, drawY + 6);
        ctx.lineTo(drawX + TILE - 2, drawY + TILE - 6);
        ctx.moveTo(drawX + TILE - 2, drawY + 6);
        ctx.lineTo(drawX + 2, drawY + TILE - 6);
        ctx.stroke();
        // Klinknagels
        ctx.fillStyle = isGoldBeam ? '#fef9c3' : '#fde047';
        ctx.fillRect(drawX + 4, drawY + 2, 2, 2);
        ctx.fillRect(drawX + TILE - 6, drawY + 2, 2, 2);
      } else if (s.level === 4 && (tile === 2 || tile === 3)) {
        ctx.fillStyle = tile === 2 ? '#1e293b' : '#0f172a';
        ctx.fillRect(drawX, drawY, TILE, TILE);
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 2;
        ctx.strokeRect(drawX + 1, drawY + 1, TILE - 2, TILE - 2);
        ctx.fillStyle = '#475569';
        ctx.fillRect(drawX + 4, drawY + 4, 3, 3);
        ctx.fillRect(drawX + TILE - 7, drawY + 4, 3, 3);
      } else {
        let tex: HTMLCanvasElement = textures.stone;
        if (tile === 1) {
          tex =
            s.level === 1
              ? textures.grass
              : s.level === 3
                ? textures.stone
                : textures.netherrack;
        } else if (tile === 2) {
          tex =
            s.level === 1
              ? textures.dirt
              : s.level === 3
                ? textures.stone
                : textures.netherBrick;
        } else if (tile === 3) {
          tex =
            s.level === 1 || s.level === 3
              ? textures.stone
              : textures.netherBrick;
        } else if (tile === 4) tex = textures.planks;
        else if (tile === 5 || tile === 6) tex = textures.question;
        else if (tile === 7) tex = textures.emptyBlock;
        else if (tile === 8) tex = textures.pipeTop;
        else if (tile === 9) tex = textures.pipeBody;
        else if (tile === 10) tex = textures.obsidian;
        else if (tile === 11) tex = textures.letterChest;
        else if (tile === 12) tex = textures.slimeBlock;
        else if (tile === 13) tex = textures.tnt;
        else if (tile === 14) tex = textures.mineableRock;
        else if (tile === 15) tex = textures.redstoneBlock;
        else if (tile === 16) tex = textures.superTnt;
        else if (tile === 17) tex = textures.goldBrick;

        ctx.drawImage(tex, drawX, drawY, TILE, TILE);
      }

      // Sneeuwkap op bergsteen in Wereld 3
      if (s.level === 3 && tile === 1) {
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(drawX, drawY, TILE, 5);
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(drawX + 4, drawY + 5, 8, 2);
        ctx.fillRect(drawX + 18, drawY + 5, 10, 2);
      } else if (s.level === 3 && tile === 2) {
        ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
        ctx.fillRect(drawX, drawY, TILE, TILE);
      }

      // LEGO noppen (studs) bovenop elk blootgesteld blokoppervlak
      if (isLego && (r === 0 || s.grid[r - 1][c] === 0) && tile !== 9) {
        const studCols = getLegoStudColors(tile);
        if (studCols) {
          const [studBody, studHi] = studCols;
          ctx.fillStyle = studBody;
          ctx.fillRect(drawX + 4, drawY - 4, 8, 4);
          ctx.fillRect(drawX + 20, drawY - 4, 8, 4);
          ctx.fillStyle = studHi;
          ctx.fillRect(drawX + 5, drawY - 4, 5, 1.5);
          ctx.fillRect(drawX + 21, drawY - 4, 5, 1.5);
        }
      }

      if (
        (tile === 5 || tile === 6 || tile === 11 || tile === 16) &&
        Math.floor(worldTime / 14) % 2 === 0
      ) {
        ctx.fillStyle =
          tile === 11 ? 'rgba(253, 224, 71, 0.42)' : 'rgba(255, 255, 255, 0.25)';
        ctx.fillRect(drawX + 2, drawY + 2, TILE - 4, 4);
      }

      if (tile === 11) {
        ctx.fillStyle = '#facc15';
        ctx.fillRect(drawX + 11, drawY - 3, 10, 3);
        ctx.fillStyle = '#fef9c3';
        ctx.fillRect(drawX + 13, drawY - 2, 6, 1.5);
      }
    }
  }

  // Level 2 Lava
  if (s.level === 2) {
    for (let c = startCol; c <= endCol; c++) {
      if (s.grid[13][c] === 0 && s.grid[14][c] === 0) {
        const lx = Math.floor(c * TILE - cameraX);
        const wave = Math.sin(worldTime * 0.12 + c) * 2;
        ctx.fillStyle = '#ea580c';
        ctx.fillRect(lx, 13.4 * TILE + wave - camY, TILE, TILE * 1.6);
        ctx.fillStyle = '#facc15';
        ctx.fillRect(lx + 4, 13.5 * TILE + wave - camY, TILE - 8, 4);
      }
    }
  }

  // 3. Redstone / Blauwe Energie Activatie (Brug, Deur & Kasteelpoort)
  s.redstoneSystems.forEach((rs) => {
    const hasSecond = rs.lever2Col !== undefined && rs.lever2Row !== undefined;
    const l1On = hasSecond ? Boolean(rs.lever1Activated) : rs.activated;
    const l2On = hasSecond ? Boolean(rs.lever2Activated) : rs.activated;
    const anyOn = l1On || l2On;
    const wireRow = rs.wireRow ?? 13;

    rs.wireCols.forEach((c) => {
      const wx = Math.floor(c * TILE - cameraX);
      if (wx < -40 || wx > logicalWidth + 40) return;
      const wy = Math.floor(wireRow * TILE - camY);
      if (isLego) {
        ctx.fillStyle = rs.activated
          ? '#38bdf8'
          : anyOn
            ? '#0ea5e9'
            : '#1e3a8a';
        ctx.fillRect(wx + 2, wy - 4, TILE - 4, 4);
        if (rs.activated || anyOn) {
          ctx.fillStyle = rs.activated ? '#e0f2fe' : '#7dd3fc';
          ctx.fillRect(wx + 6, wy - 5, 20, 2);
        }
      } else {
        ctx.fillStyle = rs.activated ? '#ef4444' : anyOn ? '#dc2626' : '#7f1d1d';
        ctx.fillRect(wx + 2, wy - 4, TILE - 4, 4);
        if (rs.activated || anyOn) {
          ctx.fillStyle = rs.activated ? '#fca5a5' : '#f87171';
          ctx.fillRect(wx + 8, wy - 5, 16, 2);
        }
      }
    });

    // Verticale draad vanaf het hogere niveau naar beneden
    if (hasSecond && rs.lever2Col !== undefined && rs.lever2Row !== undefined) {
      const vwX = Math.floor(rs.lever2Col * TILE - cameraX + TILE - 6);
      if (vwX >= -40 && vwX <= logicalWidth + 40) {
        const topY = (rs.lever2Row + 1) * TILE - camY;
        const botY = wireRow * TILE - camY;
        if (botY > topY) {
          ctx.fillStyle = isLego
            ? l2On
              ? '#38bdf8'
              : '#1e3a8a'
            : l2On
              ? '#ef4444'
              : '#7f1d1d';
          ctx.fillRect(vwX, topY, 4, botY - topY);
          if (l2On) {
            ctx.fillStyle = isLego ? '#bae6fd' : '#fca5a5';
            for (let sy = topY + 6; sy < botY - 4; sy += 16) {
              ctx.fillRect(vwX + 1, sy, 2, 6);
            }
          }
        }
      }
    }

    // Opgetrokken/wachtende brug-omtrek wanneer dubbele activatie nog niet compleet is
    if (!rs.activated && rs.bridgeCols.length > 0) {
      const bStartX = Math.floor(rs.bridgeCols[0] * TILE - cameraX);
      const bEndX = Math.floor(
        (rs.bridgeCols[rs.bridgeCols.length - 1] + 1) * TILE - cameraX,
      );
      if (bEndX >= -40 && bStartX <= logicalWidth + 40) {
        const by = rs.bridgeRow * TILE - camY;
        const bw = bEndX - bStartX;
        ctx.strokeStyle = isLego
          ? anyOn
            ? 'rgba(56, 189, 248, 0.85)'
            : 'rgba(30, 58, 138, 0.7)'
          : anyOn
            ? 'rgba(248, 113, 113, 0.7)'
            : 'rgba(153, 27, 27, 0.6)';
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 4]);
        ctx.strokeRect(bStartX + 2, by + 2, bw - 4, TILE - 4);
        ctx.setLineDash([]);
        if (hasSecond) {
          const doneCount = (l1On ? 1 : 0) + (l2On ? 1 : 0);
          ctx.font = 'bold 10px "Courier New", monospace';
          ctx.textAlign = 'center';
          ctx.fillStyle = isLego
            ? doneCount === 1
              ? '#7dd3fc'
              : '#bae6fd'
            : doneCount === 1
              ? '#fde047'
              : '#fca5a5';
          ctx.fillText(`BRUG ${doneCount}/2`, bStartX + bw / 2, by - 6);
        }
      }
    }

    // Extra visuele kasteelpoort / sluitbalk op gesloten deur
    if (!rs.activated) {
      const dx = Math.floor(rs.doorCol * TILE - cameraX);
      if (dx >= -60 && dx <= logicalWidth + 60) {
        for (let r = rs.doorTopRow; r <= rs.doorBottomRow; r++) {
          const dy = r * TILE - camY;
          ctx.fillStyle = '#1f2937';
          ctx.fillRect(dx + 6, dy, 4, TILE);
          ctx.fillRect(dx + 22, dy, 4, TILE);
          ctx.fillStyle = isLego ? '#38bdf8' : '#fde047';
          ctx.fillRect(dx + 2, dy + 14, TILE - 4, 3);
        }
        if (rs.kind === 'castle_gate') {
          ctx.font = 'bold 10px "Courier New", monospace';
          ctx.textAlign = 'center';
          ctx.fillStyle = '#fde047';
          ctx.fillText('🏰 POORT', dx + 16, (rs.doorTopRow - 2) * TILE - 8 - camY);
        }
      }
    }

    const drawLever = (col: number, row: number, isOn: boolean, txt: string) => {
      const lx = Math.floor(col * TILE - cameraX);
      const ly = Math.floor(row * TILE - camY);
      if (lx < -90 || lx > logicalWidth + 90) return;

      if (isLego) {
        if (isOn) {
          ctx.fillStyle = 'rgba(56, 189, 248, 0.32)';
          ctx.fillRect(lx + 1, ly + 1, 30, 31);
        }
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(lx + 3, ly + 22, 26, 10);
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(lx + 5, ly + 23, 22, 2);
        ctx.fillStyle = '#64748b';
        ctx.fillRect(lx + 5, ly + 25, 22, 5);
        ctx.fillStyle = '#334155';
        ctx.fillRect(lx + 5, ly + 29, 22, 2);
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(lx + 10, ly + 17, 12, 7);
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(lx + 11, ly + 18, 10, 5);
        ctx.fillStyle = '#e2e8f0';
        ctx.fillRect(lx + 12, ly + 19, 4, 2);

        const knobCx = isOn ? lx + 21 : lx + 11;
        const knobCy = ly + 7;
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(lx + 16, ly + 19);
        ctx.lineTo(knobCx, knobCy);
        ctx.stroke();
        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(lx + 16, ly + 19);
        ctx.lineTo(knobCx, knobCy);
        ctx.stroke();

        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.arc(knobCx, knobCy, 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = isOn ? '#38bdf8' : '#ef4444';
        ctx.beginPath();
        ctx.arc(knobCx, knobCy, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = isOn ? '#e0f2fe' : '#fca5a5';
        ctx.fillRect(knobCx - 2, knobCy - 2, 2, 2);

        if (isOn) {
          if (!rs.activated && hasSecond) {
            ctx.font = 'bold 10px "Courier New", monospace';
            ctx.textAlign = 'center';
            ctx.fillStyle = '#7dd3fc';
            ctx.fillText('✓ ACTIEF', lx + 16, ly - 5);
          }
        } else {
          ctx.font = 'bold 10px "Courier New", monospace';
          ctx.textAlign = 'center';
          ctx.fillStyle = '#7dd3fc';
          ctx.fillText(txt, lx + 16, ly - 5);
        }
        return;
      }

      ctx.fillStyle = '#52525b';
      ctx.fillRect(lx + 8, ly + 22, 16, 10);
      ctx.fillStyle = '#92400e';
      if (isOn) {
        ctx.fillRect(lx + 18, ly + 10, 5, 14);
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(lx + 17, ly + 6, 7, 6);
        if (!rs.activated && hasSecond) {
          ctx.font = 'bold 10px "Courier New", monospace';
          ctx.textAlign = 'center';
          ctx.fillStyle = '#4ade80';
          ctx.fillText('✓ ACTIEF', lx + 16, ly - 5);
        }
      } else {
        ctx.fillRect(lx + 9, ly + 10, 5, 14);
        ctx.fillStyle = '#fca5a5';
        ctx.fillRect(lx + 8, ly + 6, 7, 6);
        ctx.font = 'bold 10px "Courier New", monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#fde047';
        ctx.fillText(txt, lx + 16, ly - 5);
      }
    };

    const defaultLabel = isLego ? '⚡ SCHAKELAAR' : rs.label;
    drawLever(
      rs.leverCol,
      rs.leverRow,
      l1On,
      hasSecond && l2On ? '⚡ NOG 1!' : defaultLabel,
    );
    if (hasSecond && rs.lever2Col !== undefined && rs.lever2Row !== undefined) {
      drawLever(
        rs.lever2Col,
        rs.lever2Row,
        l2On,
        l1On ? '⚡ NOG 1!' : rs.lever2Label ?? '⚡ 2: HOGEROP',
      );
    }
  });

  // 3b. Level 2 Secrets (Geheime Buis & Ghast)
  if (s.level === 2) {
    if (s.secretPipeSystem && !s.secretPipeSystem.used) {
      const px = Math.floor(s.secretPipeSystem.entryCol * TILE - cameraX);
      const py = Math.floor(s.secretPipeSystem.entryTopRow * TILE - camY);
      if (px >= -80 && px <= logicalWidth + 80) {
        const bob = Math.sin(worldTime * 0.14) * 3;
        ctx.font = 'bold 11px "Courier New", monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#86efac';
        ctx.fillText('▼ GEHEIM (S / ▼)', px + 16, py - 10 + bob);
      }
    }

    if (s.ghastBoss && s.ghastBoss.alive) {
      const gb = s.ghastBoss;
      const gx = Math.floor(gb.x - cameraX);
      const gy = Math.floor(gb.y - camY);
      if (gx >= -80 && gx <= logicalWidth + 80) {
        if (isLego) {
          drawMysterio2D(gx, gy, gb.w, gb.h);
        } else {
          ctx.fillStyle = '#e5e7eb';
          for (let t = 0; t < 4; t++) {
            const sway = Math.sin(worldTime * 0.15 + t) * 3;
            ctx.fillRect(gx + 6 + t * 9, gy + 42, 5, 12 + sway);
          }
          ctx.fillStyle = '#f8fafc';
          ctx.fillRect(gx, gy, gb.w, gb.h);
          ctx.strokeStyle = '#94a3b8';
          ctx.lineWidth = 2;
          ctx.strokeRect(gx, gy, gb.w, gb.h);
          ctx.fillStyle = '#dc2626';
          ctx.fillRect(gx + 10, gy - 14, 24, 14);
          ctx.fillStyle = '#facc15';
          ctx.fillRect(gx + 20, gy - 12, 4, 10);
          ctx.fillRect(gx + 15, gy - 8, 14, 4);
          ctx.fillStyle = '#dc2626';
          ctx.fillRect(gx + 8, gy + 14, 8, 5);
          ctx.fillRect(gx + 28, gy + 14, 8, 5);
          ctx.fillStyle = '#111827';
          ctx.fillRect(gx + 16, gy + 26, 12, 8);
        }
      }
    }
  }

  // 4. Checkpoint
  const cx = Math.floor(s.checkpoint.x - cameraX);
  const cpy = Math.floor(s.checkpoint.y - camY);
  if (cx >= -50 && cx <= logicalWidth + 50) {
    ctx.fillStyle = '#d1d5db';
    ctx.fillRect(cx + 10, cpy + 4, 4, 60);
    ctx.fillStyle = s.checkpoint.activated ? '#ef4444' : '#6b7280';
    ctx.fillRect(cx + 14, cpy + 6, 22, 16);
    if (s.checkpoint.activated) {
      ctx.fillStyle = '#fde047';
      ctx.fillRect(cx + 22, cpy + 8, 4, 12);
      ctx.fillRect(cx + 18, cpy + 12, 12, 4);
    }
  }

  // 4b. Herstelpunt net voor de eindstrijd
  if (s.healPoint) {
    const hp = s.healPoint;
    const hx = Math.floor(hp.col * TILE - cameraX);
    const hy = Math.floor(hp.row * TILE - camY);
    if (hx >= -90 && hx <= logicalWidth + 90) {
      const pulse = 0.55 + Math.sin(worldTime * 0.14) * 0.25;
      const beamGrad = ctx.createLinearGradient(hx, hy - 140, hx, hy + 32);
      beamGrad.addColorStop(0, 'rgba(74, 222, 128, 0)');
      beamGrad.addColorStop(
        0.5,
        hp.activated
          ? `rgba(74, 222, 128, ${(0.22 * pulse).toFixed(2)})`
          : `rgba(251, 113, 133, ${(0.3 * pulse).toFixed(2)})`,
      );
      beamGrad.addColorStop(1, 'rgba(253, 224, 71, 0.35)');
      ctx.fillStyle = beamGrad;
      ctx.fillRect(hx + 4, hy - 140, 24, 172);

      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(hx - 2, hy + 22, TILE + 4, 10);
      ctx.fillStyle = '#eab308';
      ctx.fillRect(hx + 2, hy + 16, TILE - 4, 6);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(hx + 4, hy + 17, TILE - 8, 3);

      const floatY = hy - 10 + Math.sin(worldTime * 0.12) * 4;
      ctx.fillStyle = hp.activated ? '#4ade80' : '#fb7185';
      ctx.fillRect(hx + 8, floatY, 6, 6);
      ctx.fillRect(hx + 18, floatY, 6, 6);
      ctx.fillRect(hx + 6, floatY + 4, 20, 7);
      ctx.fillRect(hx + 9, floatY + 11, 14, 4);
      ctx.fillRect(hx + 13, floatY + 15, 6, 3);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(hx + 10, floatY + 3, 4, 4);

      const label = hp.activated ? '✅ HERSTELD!' : '❤️ HERSTELPUNT';
      ctx.font = '900 11px "Courier New", monospace';
      const bw = Math.max(94, ctx.measureText(label).width + 14);
      const bx = hx + 16 - bw / 2;
      const by = floatY - 26;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
      ctx.fillRect(bx, by, bw, 18);
      ctx.strokeStyle = hp.activated ? '#4ade80' : '#fb7185';
      ctx.lineWidth = 2;
      ctx.strokeRect(bx, by, bw, 18);
      ctx.fillStyle = hp.activated ? '#86efac' : '#fde047';
      ctx.textAlign = 'center';
      ctx.fillText(label, hx + 16, by + 13);
    }
  }

  // 5. In-world "3D" Knop Pedestal halfway through Level 1!
  if (s.threeDButton) {
    const bx = Math.floor(s.threeDButton.col * TILE - cameraX);
    const by = Math.floor(s.threeDButton.row * TILE - camY);
    if (bx >= -90 && bx <= logicalWidth + 90) {
      const bob = Math.sin(worldTime * 0.1) * 3;
      ctx.fillStyle = '#52525b';
      ctx.fillRect(bx - 2, by + 20, TILE + 4, 12);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(bx + 2, by + 12, TILE - 4, 8);

      const capY = s.threeDButton.pressed ? by + 8 : by + 4;
      ctx.fillStyle = '#0284c7';
      ctx.fillRect(bx + 4, capY, TILE - 8, 8);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(bx + 6, capY, TILE - 12, 4);

      const signX = bx - 6;
      const signY = Math.floor(by - 34 + bob);
      ctx.fillStyle = '#082f49';
      ctx.fillRect(signX, signY, TILE + 12, 26);
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 3;
      ctx.strokeRect(signX, signY, TILE + 12, 26);
      ctx.fillStyle = '#fde047';
      ctx.font = '900 18px "Courier New", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('?', bx + TILE / 2, signY + 19);

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 10px "Courier New", monospace';
      ctx.fillText('VERRASSING!', bx + TILE / 2, signY - 6);
    }
  }

  // 5b. Danger Champignons Poort op kolom 85
  if (s.poisonMushrooms.length > 0) {
    const gx = Math.floor(85 * TILE - cameraX);
    const gy = 13 * TILE - camY;
    if (gx >= -160 && gx <= logicalWidth + 160) {
      ctx.fillStyle = '#111827';
      ctx.fillRect(gx + 8, gy - 110, 14, 110);
      ctx.fillStyle = '#facc15';
      for (let sy = gy - 104; sy < gy; sy += 18) {
        ctx.fillRect(gx + 8, sy, 14, 8);
      }
      const bw = 176;
      const bh = 36;
      const bx = gx + 15 - bw / 2;
      const by = gy - 134;
      ctx.fillStyle = '#111827';
      ctx.fillRect(bx, by, bw, bh);
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 3;
      ctx.strokeRect(bx, by, bw, bh);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(bx + 4, by + 4, bw - 8, 5);
      ctx.fillStyle = '#fde047';
      ctx.font = '900 12px "Courier New", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('⚠ DANGER CHAMPIGNONS ⚠', gx + 15, by + 24);
    }
  }

  // 5c. 2D Terug-Portaal op kolom 126
  if (s.return2DPortal) {
    const px = Math.floor(s.return2DPortal.col * TILE - cameraX);
    const py = Math.floor((s.return2DPortal.row - 2) * TILE - camY);
    if (px >= -90 && px <= logicalWidth + 90) {
      const glow = 0.45 + Math.sin(worldTime * 0.14) * 0.25;
      ctx.fillStyle = '#14532d';
      ctx.fillRect(px - 4, py, TILE + 8, TILE * 3);
      ctx.fillStyle = `rgba(74, 222, 128, ${glow})`;
      ctx.fillRect(px + 2, py + 6, TILE - 4, TILE * 3 - 6);
      ctx.fillStyle = '#052e16';
      ctx.fillRect(px + 2, py - 24, TILE - 4, 20);
      ctx.strokeStyle = '#4ade80';
      ctx.lineWidth = 2;
      ctx.strokeRect(px + 2, py - 24, TILE - 4, 20);
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 14px "Courier New", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('➔', px + TILE / 2, py - 9);
    }
  }

  // 2b. Wereld 4 Donkey Kong Ladders, Lopende Banden, Springveren, Klinknagels & Olievat
  if (s.level === 4) {
    // Lopende Banden (animated chevrons)
    s.dkConveyors.forEach((cv) => {
      const x1 = Math.floor(cv.colStart * TILE - cameraX);
      const x2 = Math.floor((cv.colEnd + 1) * TILE - cameraX);
      const y = Math.floor(cv.row * TILE - camY);
      if (x2 < -40 || x1 > logicalWidth + 40 || y < -40 || y > logicalHeight + 40)
        return;
      const w = x2 - x1;
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(x1, y, w, 10);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(x1, y, w, 3);
      ctx.fillStyle = '#facc15';
      const shift = ((worldTime * cv.dir * 1.8) % 20 + 20) % 20;
      for (let cx = x1 + shift; cx < x2 - 8; cx += 20) {
        ctx.fillRect(cx, y + 4, 8, 3);
        ctx.fillText(cv.dir > 0 ? '▸' : '◂', cx + 4, y - 3);
      }
    });

    // Flaming Oil Drum (Olievat) links onderaan (col 1.5, row 41)
    const drumX = Math.floor(1.5 * TILE - cameraX);
    const drumY = Math.floor(41 * TILE - camY);
    if (drumX > -60 && drumX < logicalWidth + 60) {
      ctx.fillStyle = '#1d4ed8';
      ctx.fillRect(drumX + 4, drumY + 6, 24, 26);
      ctx.fillStyle = '#93c5fd';
      ctx.fillRect(drumX + 3, drumY + 11, 26, 3);
      ctx.fillRect(drumX + 3, drumY + 23, 26, 3);
      ctx.fillStyle = '#f8fafc';
      ctx.font = '900 8px "Courier New", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('OIL', drumX + 16, drumY + 20);
      const fFlick = Math.sin(worldTime * 0.35) * 4;
      ctx.fillStyle = '#f97316';
      ctx.fillRect(drumX + 6, drumY - 6 + fFlick * 0.4, 20, 12);
      ctx.fillStyle = '#fde047';
      ctx.fillRect(drumX + 10, drumY - 10 - fFlick * 0.3, 12, 12);
    }

    // Ladders
    const l4SecretOn = s.redstoneSystems.some(
      (r) => r.id === 'l4_secret_ladder' && r.activated,
    );
    s.dkLadders.forEach((lad) => {
      const lx = Math.floor(lad.col * TILE - cameraX);
      if (lx < -40 || lx > logicalWidth + 40) return;
      const topY = Math.floor(lad.topRow * TILE - camY);
      const botY = Math.floor(lad.bottomRow * TILE - camY);
      const lockedGold = Boolean(lad.golden && lad.topRow === 14 && !l4SecretOn);
      ctx.save();
      if (lockedGold) ctx.globalAlpha = 0.3;
      const railCol = lad.golden ? '#facc15' : '#38bdf8';
      const rungCol = lad.golden ? '#fef08a' : '#bae6fd';
      ctx.fillStyle = railCol;
      ctx.fillRect(lx + 5, topY, 4, botY - topY);
      ctx.fillRect(lx + TILE - 9, topY, 4, botY - topY);
      ctx.fillStyle = rungCol;
      for (let ry = topY + 6; ry < botY; ry += 10) {
        ctx.fillRect(lx + 7, ry, TILE - 14, 3);
      }
      ctx.restore();
    });

    // Springveren (Trampoline Coils)
    s.dkSprings.forEach((sp) => {
      const sx = Math.floor(sp.col * TILE - cameraX);
      const sy = Math.floor(sp.row * TILE - camY);
      if (sx < -40 || sx > logicalWidth + 40 || sy < -40 || sy > logicalHeight + 40)
        return;
      const stretch = sp.bounceAnim > 0 ? Math.sin(sp.bounceAnim * 0.6) * 8 : 0;
      const topY = sy + 12 - Math.max(0, stretch);
      ctx.fillStyle = '#334155';
      ctx.fillRect(sx + 4, sy + 27, 24, 5);
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(sx + 8, sy + 27);
      ctx.lineTo(sx + 24, topY + 10);
      ctx.lineTo(sx + 8, topY + 6);
      ctx.lineTo(sx + 24, topY + 2);
      ctx.stroke();
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(sx + 3, topY - 2, 26, 7);
      ctx.fillStyle = '#fde047';
      ctx.fillRect(sx + 6, topY - 2, 20, 2);
    });

    // 4 Gouden Klinknagels (Rivets) op de Boss Troonbrug (row 6)
    s.dkRivets.forEach((rv) => {
      const rx = Math.floor(rv.col * TILE - cameraX);
      const ry = Math.floor(rv.row * TILE - camY);
      if (rx < -40 || rx > logicalWidth + 40) return;
      if (!rv.popped) {
        const glow = 0.6 + Math.sin(worldTime * 0.2 + rv.id) * 0.3;
        ctx.fillStyle = `rgba(250, 204, 21, ${(glow * 0.4).toFixed(2)})`;
        ctx.fillRect(rx + 2, ry - 12, 28, 18);
        ctx.fillStyle = '#eab308';
        ctx.fillRect(rx + 9, ry - 4, 14, 7);
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(rx + 6, ry - 8, 20, 5);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(rx + 9, ry - 7, 6, 2);
      } else {
        ctx.fillStyle = '#090d1a';
        ctx.fillRect(rx + 10, ry, 12, 6);
      }
    });
  }

  const findSurfaceRow = (col: number): number => {
    for (let r = 0; r < gridRows; r++) {
      const t = s.grid[r]?.[col] ?? 0;
      if (t === 1 || t === 2 || t === 3) return r;
    }
    return 13;
  };

  // 6. Goal Flagpole & Castle (Werelden 1, 2, 3)
  if (s.level !== 4) {
  const poleX = Math.floor(s.flagGoal.x - cameraX);
  if (poleX >= -340 && poleX <= logicalWidth + 340) {
    const poleTopY = s.flagGoal.topY - camY;
    const poleBotY = s.flagGoal.bottomY - camY;
    ctx.fillStyle = '#e5e7eb';
    ctx.fillRect(poleX, poleTopY, 6, poleBotY - poleTopY);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(poleX - 3, poleTopY - 8, 12, 10);

    const fy = Math.floor(s.flagGoal.flagY - camY);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(poleX + 6, fy, 42, 28);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(poleX + 24, fy + 3, 6, 22);
    ctx.fillRect(poleX + 13, fy + 11, 28, 6);

    const castleDoorX = Math.floor(s.castleDoor.x - cameraX);
    const castleDoorY = Math.floor(s.castleDoor.y - camY);
    ctx.fillStyle = '#09060d';
    ctx.fillRect(castleDoorX, castleDoorY, s.castleDoor.w, s.castleDoor.h);
    const portalGlow = 0.4 + Math.sin(worldTime * 0.12) * 0.18;
    ctx.fillStyle =
      s.level === 1
        ? `rgba(168, 85, 247, ${portalGlow})`
        : s.level === 3
          ? `rgba(56, 189, 248, ${portalGlow})`
          : `rgba(250, 204, 21, ${portalGlow})`;
    ctx.fillRect(
      castleDoorX + 4,
      castleDoorY + 4,
      s.castleDoor.w - 8,
      s.castleDoor.h - 4,
    );

    if (!s.allLettersCollected) {
      const bx = Math.floor(s.flagGoal.blockadeX - cameraX);
      const pulse = 0.65 + Math.sin(worldTime * 0.18) * 0.25;
      const beamTop = Math.max(0, poleTopY - 80);
      ctx.fillStyle = `rgba(220, 38, 38, ${pulse * 0.55})`;
      ctx.fillRect(bx, beamTop, 14, poleBotY - beamTop);

      ctx.fillStyle = '#fde047';
      for (let y = beamTop + ((worldTime * 2) % 24); y < poleBotY; y += 24) {
        ctx.fillRect(bx + 2, y, 10, 6);
      }

      const badgeBaseY = s.flagGoal.topY + 3 * TILE - camY;
      ctx.fillStyle = '#1f2937';
      ctx.fillRect(bx - 16, badgeBaseY, 46, 36);
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 3;
      ctx.strokeRect(bx - 16, badgeBaseY, 46, 36);

      ctx.fillStyle = '#fde047';
      ctx.font = '900 12px "Courier New", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('BEJO', bx + 7, badgeBaseY + 22);

      if (
        s.flagGoal.warningTimer > 0 ||
        Math.abs(s.player.x - s.flagGoal.blockadeX) < 195
      ) {
        const missing = s.missingLetters.join(', ');
        const boxW = 330;
        const boxH = 68;
        const boxX = Math.max(
          12,
          Math.min(logicalWidth - boxW - 12, bx - boxW + 25),
        );
        const boxY = Math.max(48, s.flagGoal.topY - TILE * 0.8 - camY);

        ctx.fillStyle = 'rgba(17, 24, 39, 0.95)';
        ctx.fillRect(boxX, boxY, boxW, boxH);
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 3;
        ctx.strokeRect(boxX, boxY, boxW, boxH);

        ctx.textAlign = 'center';
        ctx.fillStyle = '#fde047';
        ctx.font = '900 14px "Courier New", monospace';
        ctx.fillText(
          '⛔ STOP! FINISH GEBLOKKEERD!',
          boxX + boxW / 2,
          boxY + 24,
        );
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 13px "Courier New", monospace';
        ctx.fillText(
          `Zoek eerst nog letter(s): ${missing}`,
          boxX + boxW / 2,
          boxY + 47,
        );
      }
    }
  }

  // 6b. Sfeervolle kristallen / lantaarns langs het avonturenpad
  const decorCols =
    s.level === 1
      ? [5, 19, 31, 57, 77, 127, 158, 170, 175]
      : s.level === 3
        ? [5, 22, 42, 65, 92, 108, 130, 148, 165]
        : [4, 19, 33, 69, 77, 127, 159, 170, 180];
  decorCols.forEach((dc, idx) => {
    const gx = Math.floor(dc * TILE - cameraX);
    if (gx < -40 || gx > logicalWidth + 40) return;
    const surfRow = s.level === 3 ? findSurfaceRow(dc) : 13;
    const gy = Math.floor(surfRow * TILE - camY);
    if (isLego) {
      ctx.fillStyle = '#475569';
      ctx.fillRect(gx + 10, gy - 8, 12, 8);
      ctx.fillStyle = idx % 2 === 0 ? '#facc15' : '#38bdf8';
      ctx.fillRect(gx + 12, gy - 15, 8, 7);
      ctx.fillStyle = '#fef9c3';
      ctx.fillRect(gx + 14, gy - 13, 4, 3);
    } else {
      ctx.fillStyle = '#78350f';
      ctx.fillRect(gx + 13, gy - 14, 6, 14);
      ctx.fillStyle = '#1f2937';
      ctx.fillRect(gx + 11, gy - 20, 10, 7);
      ctx.fillStyle = '#fde047';
      ctx.fillRect(gx + 13, gy - 18, 6, 4);
    }
  });
  }

  // 7. Diamonds (Minecraft) / Goudgeel Magisch Mysterium (LEGO) & Items
  s.diamonds.forEach((d) => {
    if (d.collected) return;
    const dx = Math.floor(d.x - cameraX);
    if (dx < -30 || dx > logicalWidth + 30) return;
    const bob = Math.sin(worldTime * 0.1 + d.bobOffset) * 3;
    const dy = Math.floor(d.y + bob - camY);

    if (isLego) {
      const auraPulse = 0.35 + Math.sin(worldTime * 0.16 + d.bobOffset) * 0.16;
      const mAura = ctx.createRadialGradient(dx + 10, dy + 10, 2, dx + 10, dy + 10, 16);
      mAura.addColorStop(0, `rgba(254, 240, 138, ${(auraPulse + 0.3).toFixed(2)})`);
      mAura.addColorStop(0.55, `rgba(250, 204, 21, ${auraPulse.toFixed(2)})`);
      mAura.addColorStop(1, 'rgba(250, 204, 21, 0)');
      ctx.fillStyle = mAura;
      ctx.fillRect(dx - 7, dy - 7, 34, 34);

      ctx.fillStyle = '#ca8a04';
      ctx.fillRect(dx + 5, dy + 1, 10, 18);
      ctx.fillRect(dx + 2, dy + 5, 16, 10);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(dx + 6, dy + 2, 8, 16);
      ctx.fillRect(dx + 3, dy + 6, 14, 8);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(dx + 7, dy + 4, 6, 10);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(dx + 8, dy + 5, 3, 3);
      const sp = Math.sin(worldTime * 0.2 + d.bobOffset) * 3;
      ctx.fillStyle = '#fef9c3';
      ctx.fillRect(dx + 1 + sp * 0.4, dy + 1, 2, 2);
      ctx.fillRect(dx + 17 - sp * 0.4, dy + 16, 2, 2);
    } else {
      ctx.fillStyle = '#0284c7';
      ctx.fillRect(dx + 4, dy + 2, 12, 16);
      ctx.fillRect(dx + 2, dy + 5, 16, 10);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(dx + 5, dy + 3, 10, 14);
      ctx.fillRect(dx + 3, dy + 6, 14, 8);
      ctx.fillStyle = '#e0f2fe';
      ctx.fillRect(dx + 5, dy + 5, 4, 4);
    }
  });

  s.pickaxeItems.forEach((pk) => {
    if (pk.collected) return;
    const px = Math.floor(pk.x - cameraX);
    if (px < -40 || px > logicalWidth + 40) return;
    const bob = Math.sin(worldTime * 0.1 + pk.bobOffset) * 4;
    const py = Math.floor(pk.y + bob - camY);

    if (!isLego || s.legoHero === 'tom') {
      drawMagicHoe2D(ctx, worldTime, px + 2, py + 12, 1, 0, true);
    } else {
      drawMjolnir2D(ctx, worldTime, px + 2, py + 12, 1, 0, true);
    }
  });

  s.slimeballs.forEach((sb) => {
    if (sb.collected) return;
    const sx = Math.floor(sb.x - cameraX);
    if (sx < -30 || sx > logicalWidth + 30) return;
    const bob = sb.vy === 0 ? Math.sin(sb.bobOffset) * 3 : 0;
    const sy = Math.floor(sb.y + bob - camY);

    if (isLego) {
      ctx.fillStyle = 'rgba(74, 222, 128, 0.3)';
      ctx.fillRect(sx - 1, sy - 1, 22, 22);
      ctx.fillStyle = '#475569';
      ctx.fillRect(sx + 2, sy + 2, 16, 16);
      ctx.fillStyle = '#15803d';
      ctx.fillRect(sx + 4, sy + 4, 12, 12);
      ctx.fillStyle = '#4ade80';
      ctx.fillRect(sx + 5, sy + 5, 10, 10);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(sx + 7, sy + 7, 4, 4);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(sx + 1, sy + 8, 2, 4);
      ctx.fillRect(sx + 17, sy + 8, 2, 4);
    } else {
      ctx.fillStyle = '#15803d';
      ctx.fillRect(sx + 4, sy + 2, 12, 16);
      ctx.fillRect(sx + 2, sy + 4, 16, 12);
      ctx.fillStyle = '#4ade80';
      ctx.fillRect(sx + 4, sy + 4, 12, 12);
      ctx.fillStyle = '#dcfce7';
      ctx.fillRect(sx + 5, sy + 5, 4, 4);
    }
  });

  // 7b. Vrij bewegende Swampblocks (bouncy groene slijmblokken!)
  s.swampBlocks.forEach((sb) => {
    const sx = Math.floor(sb.x - cameraX);
    if (sx < -50 || sx > logicalWidth + 50) return;
    const squish =
      sb.bounceFlash > 0
        ? 4
        : Math.sin(sb.animTimer * 1.4) * 1.5;
    const drawW = Math.round(sb.w + squish * 1.2);
    const drawH = Math.round(sb.h - squish);
    const drawX = Math.floor(sx - (drawW - sb.w) / 2);
    const drawY = Math.floor(sb.y + (sb.h - drawH) - camY);

    ctx.fillStyle =
      sb.bounceFlash > 0
        ? 'rgba(134, 239, 172, 0.45)'
        : 'rgba(74, 222, 128, 0.24)';
    ctx.fillRect(drawX - 3, drawY - 3, drawW + 6, drawH + 6);
    ctx.drawImage(textures.slimeBlock, drawX, drawY, drawW, drawH);

    if (isLego) {
      ctx.fillStyle = '#4ade80';
      ctx.fillRect(drawX + 4, drawY - 4, 8, 4);
      ctx.fillRect(drawX + drawW - 12, drawY - 4, 8, 4);
      ctx.fillStyle = '#dcfce7';
      ctx.fillRect(drawX + 5, drawY - 4, 5, 1.5);
      ctx.fillRect(drawX + drawW - 11, drawY - 4, 5, 1.5);
    }
  });

  s.letterItems.forEach((item) => {
    if (item.collected) return;
    const lx = Math.floor(item.x - cameraX);
    const bob = item.vy === 0 ? Math.sin(item.bobOffset) * 4 : 0;
    const ly = Math.floor(item.y + bob - camY);

    if (item.wrapped) {
      ctx.fillStyle = '#78350f';
      ctx.fillRect(lx, ly, item.w, item.h);
      ctx.fillStyle = '#d97706';
      ctx.fillRect(lx + 2, ly + 2, item.w - 4, item.h - 4);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(lx, ly, item.w, 3);
      ctx.fillRect(lx, ly + item.h - 3, item.w, 3);
      ctx.fillStyle = '#451a03';
      ctx.fillRect(lx + 2, ly + 9, item.w - 4, 2);
      ctx.fillStyle = '#fde047';
      ctx.fillRect(lx + Math.floor(item.w / 2) - 3, ly + 7, 6, 7);
      ctx.fillStyle = '#fef9c3';
      ctx.fillRect(lx + Math.floor(item.w / 2) - 1, ly + 9, 2, 2);
    } else {
      ctx.fillStyle = '#ca8a04';
      ctx.fillRect(lx, ly, item.w, item.h);
      ctx.fillStyle = '#fde047';
      ctx.fillRect(lx + 2, ly + 2, item.w - 4, item.h - 4);
      ctx.fillStyle = '#7f1d1d';
      ctx.font = '900 18px "Courier New", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(item.letter, lx + item.w / 2, ly + item.h - 6);
    }
  });

  // 8. Powerups
  s.powerups.forEach((p) => {
    if (p.collected) return;
    const px = Math.floor(p.x - cameraX);
    const py = Math.floor(p.y - camY);
    ctx.fillStyle = '#78350f';
    ctx.fillRect(px + 10, py, 4, 5);
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(px + 14, py + 1, 5, 3);
    ctx.fillStyle = '#eab308';
    ctx.fillRect(px + 4, py + 5, 16, 17);
    ctx.fillRect(px + 2, py + 7, 20, 12);
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(px + 5, py + 7, 5, 5);
  });

  // 8b. Giftige Champignons (ontploffen bij 3x slaan met de pickaxe!)
  s.poisonMushrooms.forEach((m) => {
    if (m.destroyed || m.lane !== 0) return;
    const mx = Math.floor(m.col * TILE - cameraX);
    const squish = m.hitFlash > 0 ? 3 : 0;
    const my = Math.floor(m.row * TILE - camY) + squish;
    if (mx < -40 || mx > logicalWidth + 40) return;

    const flashing = m.hitFlash > 0 && Math.floor(m.hitFlash / 2) % 2 === 0;
    ctx.fillStyle = flashing ? '#fef08a' : '#e5e7eb';
    ctx.fillRect(mx + 10, my + 16, 12, 16 - squish);
    ctx.fillStyle = flashing
      ? '#ffffff'
      : m.hits >= 2
        ? '#ea580c'
        : m.hits === 1
          ? '#a855f7'
          : '#9333ea';
    ctx.fillRect(mx + 2, my + 4, 28, 13);
    ctx.fillStyle = flashing
      ? '#fde047'
      : m.hits >= 2
        ? '#f97316'
        : '#c026d3';
    ctx.fillRect(mx + 5, my + 1, 22, 6);
    ctx.fillStyle = m.hits >= 2 ? '#fde047' : '#a3e635';
    ctx.fillRect(mx + 6, my + 7, 5, 5);
    ctx.fillRect(mx + 19, my + 6, 5, 5);
    ctx.fillRect(mx + 13, my + 3, 5, 4);

    if (m.hits > 0) {
      for (let h = 0; h < 3; h++) {
        ctx.fillStyle = h < 3 - m.hits ? '#f97316' : '#1f2937';
        ctx.fillRect(mx + 7 + h * 7, my - 7, 5, 4);
      }
    }
  });

  // 9. Enemies
  s.enemies.forEach((en) => {
    if (!en.alive && en.squishedTimer <= 0) return;
    const ex = Math.floor(en.x - cameraX);
    if (ex < -40 || ex > logicalWidth + 40) return;
    const baseY = en.y - camY;

    if (en.type === 'creeper') {
      if (!en.alive) {
        const progress = Math.max(0, Math.min(1, 1 - en.squishedTimer / 22));
        const radius = 12 + progress * 32;
        const alpha = Math.max(0, 1 - progress);
        ctx.save();
        ctx.strokeStyle = `rgba(253, 224, 71, ${alpha.toFixed(2)})`;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(ex + 14, baseY + 15, radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = `rgba(249, 115, 22, ${(alpha * 0.55).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(ex + 14, baseY + 15, radius * 0.65, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = `rgba(255, 255, 255, ${(alpha * 0.7).toFixed(2)})`;
        ctx.fillRect(ex + 8, baseY + 9, 12, 12);
        ctx.restore();
        return;
      }
      const bob = Math.abs(Math.sin(en.animTimer)) * 2;
      const ey = Math.floor(baseY - bob);
      if (isLego) {
        // LEGO Green Goblin minifiguur!
        const legShift = Math.sin(en.animTimer * 1.5) * 2;
        ctx.fillStyle = '#22c55e';
        ctx.fillRect(ex + 5, ey + 21 + legShift * 0.6, 6, 8);
        ctx.fillRect(ex + 17, ey + 21 - legShift * 0.6, 6, 8);
        // Paarse laarzen & tuniek
        ctx.fillStyle = '#7e22ce';
        ctx.fillRect(ex + 4, ey + 26 + legShift * 0.4, 7, 4);
        ctx.fillRect(ex + 17, ey + 26 - legShift * 0.4, 7, 4);
        ctx.fillRect(ex + 4, ey + 11, 20, 10);
        // Schoudertas & groene mouwen
        ctx.fillStyle = '#92400e';
        ctx.fillRect(ex + 9, ey + 12, 10, 3);
        ctx.fillStyle = '#16a34a';
        ctx.fillRect(ex + 1, ey + 12, 4, 7);
        ctx.fillRect(ex + 23, ey + 12, 4, 7);
        // Gloeiende pompoenbom in hand
        ctx.fillStyle = '#f97316';
        ctx.fillRect(ex + (en.vx >= 0 ? 22 : 1), ey + 16, 6, 6);
        ctx.fillStyle = '#fde047';
        ctx.fillRect(ex + (en.vx >= 0 ? 24 : 3), ey + 18, 2, 2);
        // LEGO groene goblin-kop & paarse puntmuts + stud
        ctx.fillStyle = '#22c55e';
        ctx.fillRect(ex + 7, ey + 1, 14, 10);
        ctx.fillStyle = '#7e22ce';
        ctx.fillRect(ex + 6, ey - 3, 16, 5);
        ctx.fillRect(ex + 10, ey - 6, 8, 3);
        // Boze gele ogen & grijns
        ctx.fillStyle = '#fde047';
        ctx.fillRect(ex + 9, ey + 4, 3, 2);
        ctx.fillRect(ex + 16, ey + 4, 3, 2);
        ctx.fillStyle = '#14532d';
        ctx.fillRect(ex + 10, ey + 8, 8, 2);
      } else {
        ctx.fillStyle = '#22c55e';
        ctx.fillRect(ex + 6, ey + 12, 16, 12);
        const legShift = Math.sin(en.animTimer * 1.5) * 2;
        ctx.fillStyle = '#15803d';
        ctx.fillRect(ex + 4, ey + 24 + legShift, 8, 6);
        ctx.fillRect(ex + 16, ey + 24 - legShift, 8, 6);
        ctx.fillStyle = '#4ade80';
        ctx.fillRect(ex + 4, ey, 20, 14);
        ctx.fillStyle = '#052e16';
        ctx.fillRect(ex + 7, ey + 3, 4, 4);
        ctx.fillRect(ex + 17, ey + 3, 4, 4);
        ctx.fillRect(ex + 11, ey + 7, 6, 3);
        ctx.fillRect(ex + 9, ey + 9, 10, 4);
      }
    } else {
      if (!en.alive) {
        if (isLego) {
          ctx.fillStyle = '#64748b';
          ctx.fillRect(ex + 2, baseY + 18, 24, 5);
          ctx.fillStyle = '#15803d';
          ctx.fillRect(ex + 8, baseY + 16, 12, 7);
          ctx.fillStyle = '#ef4444';
          ctx.fillRect(ex + 4, baseY + 16, 4, 4);
          ctx.fillRect(ex + 20, baseY + 16, 4, 4);
        } else {
          ctx.fillStyle = '#22c55e';
          ctx.fillRect(ex, baseY + 16, 28, 8);
          ctx.fillStyle = '#14532d';
          ctx.fillRect(ex + 6, baseY + 18, 4, 3);
          ctx.fillRect(ex + 18, baseY + 18, 4, 3);
        }
        return;
      }
      if (isLego) {
        const ey = Math.floor(baseY);
        const tWave = Math.sin(en.animTimer * 1.4) * 3;
        ctx.fillStyle = '#64748b';
        ctx.fillRect(ex - 4, ey + 4 + tWave, 7, 3);
        ctx.fillRect(ex + 25, ey + 4 - tWave, 7, 3);
        ctx.fillRect(ex - 5, ey + 13 - tWave * 0.7, 8, 3);
        ctx.fillRect(ex + 25, ey + 13 + tWave * 0.7, 8, 3);
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(ex - 2, ey + 7 + tWave, 3, 7);
        ctx.fillRect(ex + 27, ey + 7 - tWave, 3, 7);
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(ex - 6, ey + 2 + tWave, 3, 4);
        ctx.fillRect(ex + 31, ey + 2 - tWave, 3, 4);
        ctx.fillRect(ex - 7, ey + 12 - tWave * 0.7, 3, 4);
        ctx.fillRect(ex + 32, ey + 12 + tWave * 0.7, 3, 4);

        ctx.fillStyle = '#15803d';
        ctx.fillRect(ex + 6, ey + 16, 7, 8);
        ctx.fillRect(ex + 15, ey + 16, 7, 8);
        ctx.fillRect(ex + 5, ey + 8, 18, 10);
        ctx.fillStyle = '#f97316';
        ctx.fillRect(ex + 9, ey + 9, 10, 6);
        ctx.fillStyle = '#fde047';
        ctx.fillRect(ex + 7, ey - 1, 14, 9);
        ctx.fillStyle = '#18181b';
        ctx.fillRect(ex + 6, ey - 4, 16, 4);
        ctx.fillRect(ex + 10, ey - 7, 8, 3);
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(ex + 8, ey + 2, 5, 4);
        ctx.fillRect(ex + 15, ey + 2, 5, 4);
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(ex + 9, ey + 3, 3, 2);
        ctx.fillRect(ex + 16, ey + 3, 3, 2);
      } else {
        const squish = Math.sin(en.animTimer * 1.4) * 2;
        const ey = Math.floor(baseY + squish);
        const eh = Math.floor(en.h - squish);
        ctx.fillStyle = 'rgba(74, 222, 128, 0.85)';
        ctx.fillRect(ex + 2, ey, 24, eh);
        ctx.fillStyle = '#16a34a';
        ctx.fillRect(ex + 5, ey + 4, 18, eh - 7);
        ctx.fillStyle = '#052e16';
        ctx.fillRect(ex + 6, ey + 6, 4, 4);
        ctx.fillRect(ex + 18, ey + 6, 4, 4);
        ctx.fillRect(ex + 12, ey + 12, 4, 3);
      }
    }
  });

  // 9b. Level 2 Heftruck-traject: Hoge Hopper, Minecraft-kist, Heftruck & Bloemen/Confetti
  if (s.forklift && s.forklift.enabled) {
    const fl = s.forklift;

    const drawMinecraftChest = (cx: number, cy: number) => {
      ctx.fillStyle = '#451a03';
      ctx.fillRect(cx, cy, 24, 24);
      ctx.fillStyle = '#b45309';
      ctx.fillRect(cx + 2, cy + 2, 20, 20);
      ctx.fillStyle = '#d97706';
      ctx.fillRect(cx + 3, cy + 3, 18, 6);
      ctx.fillRect(cx + 3, cy + 12, 18, 8);
      // Kist-rand tussen deksel en bak
      ctx.fillStyle = '#290f02';
      ctx.fillRect(cx + 1, cy + 9, 22, 2);
      // Zilveren slotje
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(cx + 10, cy + 7, 4, 6);
      ctx.fillStyle = '#64748b';
      ctx.fillRect(cx + 11, cy + 10, 2, 2);
    };

    // Hindernis 1: Slagboom-poort
    const g1x = Math.floor(fl.barrierCol * TILE - cameraX);
    const groundY = 13 * TILE - camY;
    if (g1x >= -100 && g1x <= logicalWidth + 100) {
      const gateOpen = fl.forkHeight >= 60 && fl.chestState === 'carried';
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(g1x - 4, groundY - 120, 8, 120);
      ctx.fillRect(g1x + 28, groundY - 120, 8, 120);
      ctx.fillStyle = '#334155';
      ctx.fillRect(g1x - 6, groundY - 126, 44, 10);
      ctx.fillStyle = gateOpen ? '#4ade80' : '#ef4444';
      ctx.fillRect(g1x + 10, groundY - 124, 12, 6);

      if (!gateOpen) {
        ctx.fillStyle = '#dc2626';
        ctx.fillRect(g1x - 2, groundY - 58, 36, 12);
        ctx.fillStyle = '#fde047';
        ctx.fillRect(g1x + 2, groundY - 58, 8, 12);
        ctx.fillRect(g1x + 18, groundY - 58, 8, 12);
        ctx.fillStyle = 'rgba(239, 68, 68, 0.25)';
        ctx.fillRect(g1x + 2, groundY - 46, 28, 46);
      } else {
        ctx.fillStyle = '#22c55e';
        ctx.fillRect(g1x + 28, groundY - 98, 10, 42);
      }

      const bob = Math.sin(worldTime * 0.14) * 3;
      ctx.font = '900 11px "Courier New", monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = gateOpen ? '#4ade80' : '#fde047';
      ctx.fillText(
        gateOpen ? '✅ HOOG! RIJD DOOR!' : '⬆️ TIL KIST OMHOOG!',
        g1x + 16,
        groundY - 134 + bob,
      );
    }

    // Hindernis 2: Lage Stalen Tunnelbalk
    const g2x = Math.floor((fl.overheadCol - 1) * TILE - cameraX);
    if (g2x >= -140 && g2x <= logicalWidth + 140) {
      const beamBottom = groundY - 68;
      const lowEnough = fl.forkHeight <= 24;
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(g2x, -camY, TILE * 3, beamBottom + camY);
      ctx.fillStyle = '#334155';
      ctx.fillRect(g2x + 6, 8 - camY, TILE * 3 - 12, beamBottom - 20 + camY);
      ctx.fillStyle = '#eab308';
      ctx.fillRect(g2x, beamBottom - 12, TILE * 3, 12);
      ctx.fillStyle = '#111827';
      for (let sIdx = 0; sIdx < 6; sIdx++) {
        ctx.fillRect(g2x + sIdx * 16, beamBottom - 12, 8, 12);
      }
      ctx.strokeStyle = lowEnough ? '#4ade80' : '#ef4444';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(g2x, beamBottom - 12, TILE * 3, 12);

      ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
      ctx.fillRect(g2x + 6, beamBottom - 40, TILE * 3 - 12, 22);
      ctx.font = '900 11px "Courier New", monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = lowEnough ? '#4ade80' : '#fca5a5';
      ctx.fillText(
        lowEnough ? '✅ PAST ONDERDOOR!' : '⬇️ VORK OMLAAG!',
        g2x + (TILE * 3) / 2,
        beamBottom - 25,
      );
    }

    // Hoge Hopper constructie (kolom 121, hoog boven de grond!)
    const hx = Math.floor(fl.hopperCol * TILE - cameraX);
    const hy = Math.floor(fl.hopperRow * TILE - camY);
    if (hx >= -100 && hx <= logicalWidth + 100) {
      ctx.fillStyle = '#334155';
      ctx.fillRect(hx - 14, -camY, 5, hy + 4 + camY);
      ctx.fillRect(hx + 41, -camY, 5, hy + 4 + camY);
      ctx.fillStyle = '#64748b';
      ctx.fillRect(hx - 18, hy - 6, 68, 7);

      if (fl.chestState === 'in_hopper') {
        drawMinecraftChest(hx + 4, hy - 14);
      }

      ctx.fillStyle = '#1e293b';
      ctx.fillRect(hx - 8, hy, 48, 18);
      ctx.fillStyle = '#475569';
      ctx.fillRect(hx - 5, hy + 2, 42, 14);
      ctx.fillStyle = '#64748b';
      ctx.fillRect(hx - 4, hy + 3, 40, 4);

      ctx.fillStyle = '#1e293b';
      ctx.fillRect(hx + 1, hy + 18, 30, 14);
      ctx.fillStyle = '#334155';
      ctx.fillRect(hx + 4, hy + 18, 24, 12);

      ctx.fillStyle = '#1e293b';
      ctx.fillRect(hx + 8, hy + 32, 16, 14);
      ctx.fillStyle = '#475569';
      ctx.fillRect(hx + 10, hy + 32, 12, 12);

      const bob = Math.sin(worldTime * 0.14) * 4;
      ctx.textAlign = 'center';
      ctx.font = 'bold 11px "Courier New", monospace';
      if (fl.chestState === 'carried') {
        ctx.fillStyle = '#fde047';
        ctx.fillText('⬇ PLAATS KIST HIERIN! (VORK ▲)', hx + 16, hy - 18 + bob);
      } else if (fl.chestState === 'ground') {
        ctx.fillStyle = '#cbd5e1';
        ctx.fillText('HOPPER', hx + 16, hy - 14);
      } else {
        ctx.fillStyle = '#f472b6';
        ctx.fillText('🌸 HOERA! 🌸', hx + 16, hy - 22 + bob);
      }
    }

    if (fl.chestState === 'ground') {
      const cx = Math.floor(fl.chestCol * TILE + 4 - cameraX);
      const cy = Math.floor(fl.chestRow * TILE + 4 - camY);
      if (cx >= -60 && cx <= logicalWidth + 60) {
        ctx.fillStyle = '#78350f';
        ctx.fillRect(cx - 2, cy + 24, 28, 4);
        drawMinecraftChest(cx, cy);

        const bob = Math.sin(worldTime * 0.12) * 3;
        ctx.font = 'bold 10px "Courier New", monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#fde047';
        ctx.fillText(
          fl.active ? '📦 PAK OP (VORK LAAG)' : '📦 MINECRAFT-KIST',
          cx + 12,
          cy - 10 + bob,
        );
      }
    }

    const fx = Math.floor(fl.x - cameraX);
    const fy = Math.floor(fl.y - camY);
    if (fx >= -120 && fx <= logicalWidth + 120) {
      ctx.save();
      ctx.translate(fx + 24, fy);
      ctx.scale(fl.facing, 1);

      const forkBaseY = -10 - fl.forkHeight;
      const mastTopY = Math.min(-52, forkBaseY - 26);
      ctx.fillStyle = '#334155';
      ctx.fillRect(14, mastTopY, 5, -mastTopY - 6);
      ctx.fillStyle = '#64748b';
      ctx.fillRect(15, mastTopY + 2, 2, -mastTopY - 10);

      ctx.fillStyle = '#475569';
      ctx.fillRect(17, forkBaseY - 22, 4, 22);
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(18, forkBaseY - 4, 26, 5);
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(20, forkBaseY - 4, 22, 2);

      if (fl.chestState === 'carried') {
        drawMinecraftChest(19, forkBaseY - 28);
      }

      ctx.fillStyle = '#1f2937';
      ctx.fillRect(-24, -14, 40, 8);
      ctx.fillStyle = '#ca8a04';
      ctx.fillRect(-24, -24, 38, 12);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(-22, -23, 34, 8);
      ctx.fillStyle = '#111827';
      ctx.fillRect(-24, -20, 6, 3);
      ctx.fillRect(-24, -15, 6, 2);

      ctx.fillStyle = '#1e293b';
      ctx.fillRect(-19, -50, 4, 27);
      ctx.fillRect(8, -50, 4, 27);
      ctx.fillRect(-20, -52, 33, 4);

      const beaconOn = !fl.active || Math.floor(worldTime / 10) % 2 === 0;
      ctx.fillStyle = beaconOn ? '#fb923c' : '#9a3412';
      ctx.fillRect(-7, -57, 7, 5);
      if (fl.active && beaconOn) {
        ctx.fillStyle = 'rgba(251, 146, 60, 0.35)';
        ctx.fillRect(-11, -61, 15, 11);
      }

      ctx.fillStyle = '#0f172a';
      ctx.fillRect(4, -34, 3, 11);
      ctx.fillRect(1, -35, 7, 3);

      if (fl.active) {
        if (isLego) {
          ctx.save();
          ctx.translate(-16, -49);
          ctx.scale(0.84, 0.84);
          drawLegoHeroSprite(ctx, worldTime, 0, 0, s.legoHero, 1, 0, s.player.poweredUp, false, 0);
          ctx.restore();
        } else {
          ctx.save();
          ctx.translate(-16, -49);
          ctx.scale(0.86, 0.86);
          drawMinecraftHeroSprite(ctx, worldTime, 0, 0, s.playerCharacter, 1, 0, s.player.poweredUp, 0);
          ctx.restore();
        }
      }

      // Voor- en achterwielen met draaiende spaken
      const drawWheel = (wx: number, wy: number, r: number) => {
        ctx.fillStyle = '#111827';
        ctx.beginPath();
        ctx.arc(wx, wy, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.arc(wx, wy, Math.max(2, r * 0.45), 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#111827';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(wx - Math.cos(fl.wheelAngle) * r * 0.4, wy - Math.sin(fl.wheelAngle) * r * 0.4);
        ctx.lineTo(wx + Math.cos(fl.wheelAngle) * r * 0.4, wy + Math.sin(fl.wheelAngle) * r * 0.4);
        ctx.stroke();
      };
      drawWheel(-15, -7, 7);
      drawWheel(9, -8, 8);

      ctx.restore();

      if (!fl.active && !fl.completed) {
        const bob = Math.sin(worldTime * 0.12) * 3;
        ctx.font = 'bold 11px "Courier New", monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#fde047';
        ctx.fillText('🚜 STAP IN DE HEFTRUCK!', fx + 24, fy - 66 + bob);
      }
    }

    // Vallende bloemen en confetti uit de Hopper!
    fl.flowers.forEach((f) => {
      const fvx = Math.floor(f.x - cameraX);
      const fvy = Math.floor(f.y - camY);
      if (fvx < -30 || fvx > logicalWidth + 30) return;

      ctx.save();
      ctx.translate(fvx, fvy);
      if (f.isConfetti) {
        ctx.rotate(f.rot);
        ctx.fillStyle = f.color;
        ctx.fillRect(-f.size / 2, -f.size / 3, f.size, f.size * 0.65);
      } else {
        ctx.fillStyle = '#22c55e';
        ctx.fillRect(-1, 2, 2, 5);
        ctx.fillStyle = f.color;
        ctx.fillRect(-4, -2, 3, 3);
        ctx.fillRect(1, -2, 3, 3);
        ctx.fillRect(-2, -4, 4, 3);
        ctx.fillRect(-2, 1, 4, 3);
        ctx.fillStyle = '#fde047';
        ctx.fillRect(-1.5, -1.5, 3, 3);
      }
      ctx.restore();
    });
  }

  // 9c. Minecraft Kippen, Eieren & Rennende Kuikens!
  s.chickenEggs.forEach((egg) => {
    if (egg.hatched) return;
    const ex = Math.floor(egg.x - cameraX);
    if (ex < -30 || ex > logicalWidth + 30) return;
    const wobble =
      egg.hatchTimer < 26 ? Math.sin(worldTime * 0.9) * 2.2 : 0;
    const ey = Math.floor(egg.y - camY);
    ctx.save();
    ctx.translate(ex + 5, ey + 6);
    ctx.rotate(wobble * 0.14);
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(-4, -5, 8, 10);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-3, -6, 6, 11);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(-2, 1, 4, 3);
    if (egg.hatchTimer < 22) {
      ctx.fillStyle = '#475569';
      ctx.fillRect(-2, -1, 4, 1);
      ctx.fillRect(0, 0, 2, 2);
    }
    ctx.restore();
  });

  s.chickens.forEach((ch) => {
    const cx = Math.floor(ch.x - cameraX);
    if (cx < -40 || cx > logicalWidth + 40) return;
    const bob = Math.abs(Math.sin(ch.animTimer)) * 1.5;
    const cy = Math.floor(ch.y - bob - camY);
    ctx.save();
    ctx.translate(cx + 12, cy + 11);
    ctx.scale(ch.facing, 1);
    const legMove = Math.sin(ch.animTimer * 1.8) * 2;
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(-4 + legMove, 6, 2, 5);
    ctx.fillRect(2 - legMove, 6, 2, 5);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(-8, -2, 14, 9);
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(-5, 0, 8, 5);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(1, -9, 8, 8);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(3, -11, 4, 2);
    ctx.fillRect(6, -3, 3, 3);
    ctx.fillStyle = '#f97316';
    ctx.fillRect(9, -6, 4, 3);
    ctx.fillStyle = '#111827';
    ctx.fillRect(6, -7, 2, 2);
    ctx.restore();
  });

  s.babyChicks.forEach((chick) => {
    const bx = Math.floor(chick.x - cameraX);
    if (bx < -30 || bx > logicalWidth + 30) return;
    const by = Math.floor(chick.y - camY);
    ctx.save();
    ctx.translate(bx + 7, by + 7);
    ctx.scale(chick.facing, 1);
    const run = Math.sin(chick.animTimer * 2.8) * 2.5;
    ctx.fillStyle = '#ea580c';
    ctx.fillRect(-2 + run, 4, 2, 3);
    ctx.fillRect(1 - run, 4, 2, 3);
    ctx.fillStyle = '#fde047';
    ctx.fillRect(-5, -2, 9, 6);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(-3, -1 + Math.sin(chick.animTimer * 3) * 1.5, 5, 3);
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(0, -7, 6, 6);
    ctx.fillStyle = '#f97316';
    ctx.fillRect(6, -4, 3, 2);
    ctx.fillStyle = '#111827';
    ctx.fillRect(4, -5, 1.5, 1.5);
    ctx.restore();
  });

  // 9d. Vriendelijke LEGO Marvel Avengers langs de route in LEGO thema!
  if (isLego) {
    const allHeroes: Array<{ id: LegoHeroId; name: string }> = [
      { id: 'iron_man', name: 'IRON MAN' },
      { id: 'captain_america', name: 'CAPTAIN AMERICA' },
      { id: 'thor', name: 'THOR' },
      { id: 'hulk', name: 'HULK' },
      { id: 'tom', name: 'TOM' },
      { id: 'doctor_strange', name: 'DR. STRANGE' },
    ];
    const allyList = allHeroes.filter((h) => h.id !== s.legoHero);
    const allyCols =
      s.level === 4
        ? [3, 40, 3, 39, 8]
        : s.level === 3
          ? [13, 39, 77, 134, 165]
          : [13, 39, 77, 137, 166];
    const l4Rows = [42, 34, 22, 14, 10];
    allyList.forEach((ally, idx) => {
      const col = allyCols[idx % allyCols.length];
      const ax = Math.floor(col * TILE - cameraX + 4);
      if (ax < -80 || ax > logicalWidth + 80) return;
      const surfRow =
        s.level === 4
          ? l4Rows[idx % l4Rows.length]
          : s.level === 3
            ? findSurfaceRow(col)
            : 13;
      const ay = Math.floor(
        surfRow * TILE - 30 - Math.abs(Math.sin(worldTime * 0.08 + idx)) * 3 - camY,
      );
      const facingHero: 1 | -1 = s.player.x >= col * TILE ? 1 : -1;
      drawLegoHeroSprite(ctx, worldTime, ax, ay, ally.id, facingHero, 0, false, false, 0, ally.name);
    });
  }

  // 9e. Wereld 4 Super-Hamers, Verrassingsitems & Rollende Vaten
  if (s.level === 4) {
    s.dkHammers.forEach((hm) => {
      if (hm.collected) return;
      const hx = Math.floor(hm.x - cameraX);
      const bob = Math.sin(worldTime * 0.14 + hm.bobOffset) * 3;
      const hy = Math.floor(hm.y + bob - camY);
      if (hx < -40 || hx > logicalWidth + 40) return;
      ctx.fillStyle = 'rgba(250, 204, 21, 0.35)';
      ctx.fillRect(hx - 2, hy - 2, 28, 28);
      ctx.fillStyle = '#92400e';
      ctx.fillRect(hx + 10, hy + 10, 4, 14);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(hx + 2, hy + 1, 20, 11);
      ctx.fillStyle = '#eab308';
      ctx.fillRect(hx + 2, hy + 3, 4, 7);
      ctx.fillRect(hx + 18, hy + 3, 4, 7);
    });

    s.dkSurprises.forEach((sp) => {
      if (sp.collected) return;
      const sx = Math.floor(sp.x - cameraX);
      const bob = Math.sin(worldTime * 0.12 + sp.bobOffset) * 3;
      const sy = Math.floor(sp.y + bob - camY);
      if (sx < -40 || sx > logicalWidth + 40) return;
      ctx.fillStyle = 'rgba(253, 224, 71, 0.25)';
      ctx.fillRect(sx - 2, sy - 2, 28, 28);
      ctx.font = '18px sans-serif';
      ctx.textAlign = 'center';
      const icon =
        sp.kind === 'umbrella'
          ? '☂️'
          : sp.kind === 'hat'
            ? '🎩'
            : sp.kind === 'crown'
              ? '👑'
              : sp.kind === 'banana'
                ? '🍌'
                : '🎁';
      ctx.fillText(icon, sx + 12, sy + 18);
    });

    s.dkBarrels.forEach((b) => {
      if (!b.alive) return;
      const bx = Math.floor(b.x - cameraX);
      const by = Math.floor(b.y - camY);
      if (bx < -40 || bx > logicalWidth + 40 || by < -40 || by > logicalHeight + 40)
        return;
      ctx.save();
      ctx.translate(bx, by);
      ctx.rotate(b.rot);
      ctx.fillStyle = b.isTnt ? '#dc2626' : '#92400e';
      ctx.beginPath();
      ctx.arc(0, 0, b.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = b.isTnt ? '#fde047' : '#451a03';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.fillStyle = b.isTnt ? '#fef08a' : '#d97706';
      ctx.fillRect(-b.r + 3, -4, b.r * 2 - 6, 8);
      ctx.fillStyle = b.isTnt ? '#111827' : '#78350f';
      ctx.fillRect(-3, -b.r + 3, 6, b.r * 2 - 6);
      ctx.restore();
      if (b.isTnt) {
        ctx.fillStyle = '#fde047';
        ctx.fillRect(bx - 2, by - b.r - 4, 4, 4);
      }
    });
  }

  // 10. Player (hidden when driving inside the forklift cab)
  if (s.state !== GAME_STATE.VICTORY && !s.forklift?.active) {
    const p = s.player;
    if (!(p.invulnTimer > 0 && Math.floor(p.invulnTimer / 4) % 2 === 0)) {
      const px = Math.floor(p.x - cameraX);
      const py = Math.floor(p.y - camY);

      if (p.slimeBoostTimer > 0) {
        ctx.fillStyle = 'rgba(74, 222, 128, 0.35)';
        ctx.fillRect(px - 3, py - 3, p.w + 6, p.h + 6);
      }

      if (s.finalBattle?.firePowerUnlocked) {
        const firePulse = 0.25 + Math.sin(worldTime * 0.25) * 0.14;
        ctx.fillStyle = `rgba(249, 115, 22, ${firePulse})`;
        ctx.fillRect(px - 5, py - 5, p.w + 10, p.h + 10);
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 2;
        ctx.strokeRect(px - 3, py - 3, p.w + 6, p.h + 6);
      }

      const swing = p.onGround ? Math.sin(p.walkFrame) * 3 : 3;

      if (isLego) {
        drawLegoHeroSprite(
          ctx,
          worldTime,
          px,
          py,
          s.legoHero,
          p.facing,
          swing,
          p.poweredUp,
          p.pickaxeUses > 0,
          p.swingTimer,
        );
      } else {
        drawMinecraftHeroSprite(
          ctx,
          worldTime,
          px,
          py,
          s.playerCharacter,
          p.facing,
          swing,
          p.poweredUp,
          p.swingTimer,
        );
      }

      // Klassieke Donkey Kong Super-Hamer in de hand wanneer actief!
      if (s.dkHammerTimer > 0) {
        const smashWave = Math.sin(worldTime * 0.55);
        const hPivotX = px + (p.facing > 0 ? p.w + 4 : -4);
        const hPivotY = py + 14;
        ctx.save();
        ctx.translate(hPivotX, hPivotY);
        ctx.rotate(p.facing * (-0.4 + smashWave * 0.85));
        ctx.fillStyle = '#92400e';
        ctx.fillRect(-2, -20, 4, 22);
        ctx.fillStyle = '#1f2937';
        ctx.fillRect(-11, -30, 22, 12);
        ctx.fillStyle = '#facc15';
        ctx.fillRect(-11, -28, 4, 8);
        ctx.fillRect(7, -28, 4, 8);
        ctx.restore();
      }
    }
  }

  // 10b. Isa & Level 1 Einde-Cutscene (Prinses Isa + Minecraft Ghast)
  if (s.isaCutscene && s.isaCutscene.active && s.isaCutscene.phase !== 'done') {
    const ic = s.isaCutscene;
    const ix = Math.floor(ic.isaX - cameraX);
    const iy = Math.floor(ic.isaY - camY);

    if (ic.portalOpen > 0) {
      const px = Math.floor(s.castleDoor.x + 74 - cameraX);
      const py = 58 - camY;
      const pw = Math.floor(54 * ic.portalOpen);
      const ph = Math.floor(72 * ic.portalOpen);
      ctx.fillStyle = '#3b0764';
      ctx.fillRect(px - pw / 2 - 4, py - ph / 2 - 4, pw + 8, ph + 8);
      ctx.fillStyle = `rgba(168, 85, 247, ${0.75 + Math.sin(worldTime * 0.2) * 0.2})`;
      ctx.fillRect(px - pw / 2, py - ph / 2, pw, ph);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(px - pw / 4, py - ph / 4, pw / 2, ph / 2);
    }

    if (ix >= -120 && ix <= logicalWidth + 120) {
      const happyHop =
        ic.phase === 'reunion'
          ? -Math.abs(Math.sin(worldTime * 0.2)) * 5
          : ic.phase === 'waiting'
            ? -Math.abs(Math.sin(worldTime * 0.08)) * 2
            : 0;
      if (rescuedIsMario) {
        drawLuigi2D(ix, iy, ic.isaFacing, happyHop, false);
      } else {
        const dy = Math.floor(iy + happyHop);

        // Lang donkerblond haar (achterkant)
        ctx.fillStyle = '#9a6b2f';
        ctx.fillRect(ix + 2, dy + 3, 20, 17);
        ctx.fillStyle = '#b4833e';
        ctx.fillRect(ix + 4, dy + 2, 16, 15);

        // Schoentjes
        ctx.fillStyle = '#9d174d';
        ctx.fillRect(ix + 5, dy + 26, 5, 4);
        ctx.fillRect(ix + 14, dy + 26, 5, 4);

        // Roze prinsessenjurk
        ctx.fillStyle = '#db2777';
        ctx.fillRect(ix + 4, dy + 13, 16, 13);
        ctx.fillStyle = '#f472b6';
        ctx.fillRect(ix + 3, dy + 18, 18, 8);
        ctx.fillStyle = '#fbcfe8';
        ctx.fillRect(ix + 9, dy + 13, 6, 12);

        // Armen (omhoog zwaaien bij blijdschap of schrik!)
        const isaSkin = isLego ? '#fde047' : '#fde0c2';
        const armUp =
          ic.isaMood === 'shocked' || ic.phase === 'reunion'
            ? -5 + Math.sin(worldTime * 0.3) * 2
            : 0;
        ctx.fillStyle = isaSkin;
        ctx.fillRect(ix + 1, dy + 12 + armUp, 3, 8);
        ctx.fillRect(ix + 20, dy + 12 + armUp, 3, 8);

        // Gezicht
        ctx.fillStyle = isaSkin;
        ctx.fillRect(ix + 5, dy + 3, 14, 10);

        // Donkerblond haar bovenop & lokken aan zijkant
        ctx.fillStyle = '#b4833e';
        ctx.fillRect(ix + 4, dy + 1, 16, 4);
        ctx.fillStyle = '#cfa15a';
        ctx.fillRect(ix + 6, dy + 1, 12, 2);
        ctx.fillStyle = '#9a6b2f';
        ctx.fillRect(ix + 4, dy + 4, 3, 10);
        ctx.fillRect(ix + 17, dy + 4, 3, 10);

        // Klein gouden kroontje / tiara
        ctx.fillStyle = '#fde047';
        ctx.fillRect(ix + 8, dy - 2, 8, 3);
        ctx.fillRect(ix + 8, dy - 4, 2, 2);
        ctx.fillRect(ix + 11, dy - 4, 2, 2);
        ctx.fillRect(ix + 14, dy - 4, 2, 2);

        // Ogen & mond (blij of geschrokken)
        ctx.fillStyle = '#111827';
        if (ic.isaFacing === -1) {
          ctx.fillRect(ix + 7, dy + 6, 2, 2);
          ctx.fillRect(ix + 12, dy + 6, 2, 2);
        } else {
          ctx.fillRect(ix + 10, dy + 6, 2, 2);
          ctx.fillRect(ix + 15, dy + 6, 2, 2);
        }
        ctx.fillStyle = ic.isaMood === 'shocked' ? '#7f1d1d' : '#be185d';
        ctx.fillRect(
          ix + (ic.isaFacing === -1 ? 9 : 11),
          dy + 9,
          ic.isaMood === 'shocked' ? 4 : 5,
          ic.isaMood === 'shocked' ? 3 : 2,
        );
      }
    }

    if (ic.ghastVisible) {
      const gx = Math.floor(ic.ghastX - cameraX);
      const gy = Math.floor(ic.ghastY - camY);
      const gw = ic.ghastW;
      const gh = ic.ghastH;

      if (isLego) {
        drawDoctorDoom2D(gx, gy, gw, gh, false, true);
      } else {
        // Tentakels (grijpen Isa vast tijdens 'abduct')
        ctx.fillStyle = '#e2e8f0';
        for (let t = 0; t < 5; t++) {
          const sway = Math.sin(worldTime * 0.16 + t * 1.1) * 3;
          const tentH = ic.phase === 'abduct' && (t === 1 || t === 3) ? 20 : 14 + sway;
          ctx.fillRect(gx + 5 + t * 9, gy + gh - 2, 5, tentH);
        }

        // Ghast vierkant Minecraft-lijf
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(gx, gy, gw, gh);
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 2;
        ctx.strokeRect(gx, gy, gw, gh);

        // Schaduwblokjes op Minecraft Ghast-huid
        ctx.fillStyle = '#e2e8f0';
        ctx.fillRect(gx + 4, gy + 4, 8, 8);
        ctx.fillRect(gx + gw - 12, gy + 6, 8, 6);

        // Boze rode Nether-ogen & open mond
        ctx.fillStyle = '#dc2626';
        ctx.fillRect(gx + 9, gy + 16, 10, 6);
        ctx.fillRect(gx + gw - 19, gy + 16, 10, 6);
        ctx.fillStyle = '#fca5a5';
        ctx.fillRect(gx + 11, gy + 22, 4, 5);
        ctx.fillRect(gx + gw - 15, gy + 22, 4, 5);
        ctx.fillStyle = '#111827';
        ctx.fillRect(gx + gw / 2 - 7, gy + 30, 14, 10);
        ctx.fillStyle = '#991b1b';
        ctx.fillRect(gx + gw / 2 - 5, gy + 32, 10, 6);
      }
    }
  }

  // 10c. Eindstrijd (Ghast Koning / Doctor DOOM / Witte Ork / Koning Kong!)
  if (s.finalBattle && s.finalBattle.active && s.finalBattle.cutscenePhase !== 'done') {
    const fb = s.finalBattle;
    const isWhiteOrc = fb.bossType === 'white_orc' || s.level === 3;
    const isKingKong = fb.bossType === 'king_kong' || s.level === 4;
    const ix = Math.floor(fb.isaX - cameraX);
    const iy = Math.floor(fb.isaY - camY);

    if ((!isWhiteOrc || isKingKong || fb.defeated) && ix >= -140 && ix <= logicalWidth + 140) {
      const rescueHop =
        fb.cutscenePhase === 'rescue'
          ? -Math.abs(Math.sin(worldTime * 0.22)) * 6
          : !fb.cageBroken
            ? Math.sin(worldTime * 0.12) * 1.2
            : 0;
      const dy = Math.floor(iy + rescueHop);
      const moodHappy = fb.defeated && fb.cageBroken;

      if (fb.cutscenePhase === 'embrace') {
        const px = Math.floor(s.player.x - cameraX);
        const midX = (px + 12 + ix + 12) / 2;
        const midY = dy + 14;
        const pulse = 0.72 + Math.sin(worldTime * 0.1) * 0.14;
        const embraceGlow = ctx.createRadialGradient(midX, midY, 8, midX, midY, 85);
        embraceGlow.addColorStop(0, `rgba(251, 113, 133, ${(0.45 * pulse).toFixed(2)})`);
        embraceGlow.addColorStop(0.55, `rgba(253, 224, 71, ${(0.22 * pulse).toFixed(2)})`);
        embraceGlow.addColorStop(1, 'rgba(244, 114, 182, 0)');
        ctx.fillStyle = embraceGlow;
        ctx.fillRect(midX - 90, midY - 90, 180, 180);
      }

      if (rescuedIsMario) {
        drawLuigi2D(ix, iy, -1, rescueHop, fb.cutscenePhase === 'embrace');
      } else {
        ctx.fillStyle = '#9a6b2f';
        ctx.fillRect(ix + 2, dy + 3, 20, 17);
        ctx.fillStyle = '#b4833e';
        ctx.fillRect(ix + 4, dy + 2, 16, 15);

        ctx.fillStyle = '#9d174d';
        ctx.fillRect(ix + 5, dy + 26, 5, 4);
        ctx.fillRect(ix + 14, dy + 26, 5, 4);

        ctx.fillStyle = '#db2777';
        ctx.fillRect(ix + 4, dy + 13, 16, 13);
        ctx.fillStyle = '#f472b6';
        ctx.fillRect(ix + 3, dy + 18, 18, 8);
        ctx.fillStyle = '#fbcfe8';
        ctx.fillRect(ix + 9, dy + 13, 6, 12);

        const isaBattleSkin = isLego ? '#fde047' : '#fde0c2';
        const armUp =
          fb.cutscenePhase === 'embrace'
            ? 0
            : -4 + Math.sin(worldTime * 0.25) * 2;
        ctx.fillStyle = isaBattleSkin;
        if (fb.cutscenePhase === 'embrace') {
          ctx.fillRect(ix - 2, dy + 14, 6, 4);
          ctx.fillRect(ix + 20, dy + 14, 3, 7);
        } else {
          ctx.fillRect(ix + 1, dy + 12 + armUp, 3, 8);
          ctx.fillRect(ix + 20, dy + 12 + armUp, 3, 8);
        }

        ctx.fillStyle = isaBattleSkin;
        ctx.fillRect(ix + 5, dy + 3, 14, 10);

        ctx.fillStyle = '#b4833e';
        ctx.fillRect(ix + 4, dy + 1, 16, 4);
        ctx.fillStyle = '#cfa15a';
        ctx.fillRect(ix + 6, dy + 1, 12, 2);
        ctx.fillStyle = '#9a6b2f';
        ctx.fillRect(ix + 4, dy + 4, 3, 10);
        ctx.fillRect(ix + 17, dy + 4, 3, 10);

        ctx.fillStyle = '#fde047';
        ctx.fillRect(ix + 8, dy - 2, 8, 3);
        ctx.fillRect(ix + 8, dy - 4, 2, 2);
        ctx.fillRect(ix + 11, dy - 4, 2, 2);
        ctx.fillRect(ix + 14, dy - 4, 2, 2);

        ctx.fillStyle = '#111827';
        ctx.fillRect(ix + 7, dy + 6, 2, 2);
        ctx.fillRect(ix + 12, dy + 6, 2, 2);
        ctx.fillStyle = moodHappy ? '#be185d' : '#7f1d1d';
        ctx.fillRect(ix + 9, dy + 9, moodHappy ? 5 : 4, moodHappy ? 2 : 3);
      }

      if (!fb.cageBroken && !isWhiteOrc && !isKingKong) {
        const cageX = ix - 8;
        const cageY = iy - 10;
        const cageW = 40;
        const cageH = 44;
        const cagePulse = 0.25 + Math.sin(worldTime * 0.16) * 0.14;

        ctx.fillStyle = `rgba(147, 51, 234, ${cagePulse})`;
        ctx.fillRect(cageX, cageY, cageW, cageH);

        ctx.fillStyle = '#3b0764';
        ctx.fillRect(cageX + 5, cageY, 3, cageH);
        ctx.fillRect(cageX + 18, cageY, 3, cageH);
        ctx.fillRect(cageX + 31, cageY, 3, cageH);

        ctx.strokeStyle = '#a855f7';
        ctx.lineWidth = 3;
        ctx.strokeRect(cageX, cageY, cageW, cageH);
        ctx.fillStyle = '#d8b4fe';
        ctx.fillRect(cageX, cageY, cageW, 4);
      }

      if (fb.cutscenePhase === 'embrace') {
        const px = Math.floor(s.player.x - cameraX);
        const hx = Math.floor((px + s.player.w / 2 + ix + 12) / 2);
        const hy = Math.floor(dy - 36 - Math.abs(Math.sin(worldTime * 0.12)) * 5);
        const heartScale = 1 + Math.sin(worldTime * 0.16) * 0.12;
        ctx.save();
        ctx.translate(hx, hy);
        ctx.scale(heartScale, heartScale);
        ctx.font = '900 24px "Courier New", monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = 'rgba(0,0,0,0.45)';
        ctx.fillText(rescuedIsMario ? '★' : '♥', 1.5, 1.5);
        ctx.fillStyle = rescuedIsMario ? '#fde047' : '#fb7185';
        ctx.fillText(rescuedIsMario ? '★' : '♥', 0, 0);
        ctx.restore();
      }
    }

    // Eindbaas (Ghast Koning / Doctor DOOM / De Witte Ork / Koning Kong)
    if (!fb.defeated && (fb.started || isKingKong)) {
      const gx = Math.floor(fb.bossX - cameraX);
      const gy = Math.floor(fb.bossY - camY);
      const gw = fb.bossW;
      const gh = fb.bossH;

      if (gx >= -120 && gx <= logicalWidth + 120 && gy >= -140 && gy <= logicalHeight + 140) {
        const hitWhite = fb.hitFlash > 0 && Math.floor(fb.hitFlash / 2) % 2 === 0;

        if (isKingKong) {
          drawKingKong2D(gx, gy, gw, gh, hitWhite);
        } else if (isWhiteOrc) {
          drawWhiteOrc2D(ctx, worldTime, gx, gy, gw, gh, hitWhite);
        } else if (isLego) {
          drawDoctorDoom2D(gx, gy, gw, gh, hitWhite, true);
        } else {
          ctx.fillStyle = 'rgba(220, 38, 38, 0.25)';
          ctx.fillRect(gx - 6, gy - 6, gw + 12, gh + 12);

          ctx.fillStyle = hitWhite ? '#fef08a' : '#e2e8f0';
          for (let t = 0; t < 5; t++) {
            const sway = Math.sin(worldTime * 0.18 + t * 1.1) * 4;
            ctx.fillRect(gx + 6 + t * 13, gy + gh - 2, 7, 18 + sway);
          }

          ctx.fillStyle = hitWhite ? '#fecaca' : '#f8fafc';
          ctx.fillRect(gx, gy, gw, gh);
          ctx.strokeStyle = hitWhite ? '#ef4444' : '#94a3b8';
          ctx.lineWidth = 3;
          ctx.strokeRect(gx, gy, gw, gh);

          ctx.fillStyle = hitWhite ? '#fca5a5' : '#e2e8f0';
          ctx.fillRect(gx + 6, gy + 6, 12, 10);
          ctx.fillRect(gx + gw - 18, gy + 8, 12, 8);

          ctx.fillStyle = '#facc15';
          ctx.fillRect(gx + 14, gy - 10, gw - 28, 10);
          ctx.fillRect(gx + 14, gy - 18, 7, 8);
          ctx.fillRect(gx + gw / 2 - 4, gy - 20, 8, 10);
          ctx.fillRect(gx + gw - 21, gy - 18, 7, 8);
          ctx.fillStyle = '#dc2626';
          ctx.fillRect(gx + gw / 2 - 3, gy - 8, 6, 6);

          ctx.fillStyle = '#dc2626';
          ctx.fillRect(gx + 12, gy + 22, 14, 8);
          ctx.fillRect(gx + gw - 26, gy + 22, 14, 8);
          ctx.fillStyle = '#fde047';
          ctx.fillRect(gx + 16, gy + 24, 5, 4);
          ctx.fillRect(gx + gw - 21, gy + 24, 5, 4);

          ctx.fillStyle = '#111827';
          ctx.fillRect(gx + gw / 2 - 11, gy + 40, 22, 14);
          ctx.fillStyle = '#f97316';
          ctx.fillRect(gx + gw / 2 - 7, gy + 44, 14, 7);

          ctx.font = '900 11px "Courier New", monospace';
          ctx.textAlign = 'center';
          ctx.fillStyle = '#fde047';
          ctx.fillText('👑 GHAST KONING', gx + gw / 2, gy - 26);
        }
      }
    }
  }

  // 10d. Projectielen (vuurballen, plasma, elektriciteit & ork-bijlen)
  const playerCx = s.player.x + s.player.w / 2;
  const playerCy = s.player.y + s.player.h / 2;
  s.fireballs.forEach((fb) => {
    const fx = Math.floor(fb.x - cameraX);
    const fy = Math.floor(fb.y - camY);
    if (fb.fromPlayer) {
      if (fb.projectileKind === 'electric') {
        const spark = Math.sin(worldTime * 0.6 + fb.id) * 3;
        ctx.fillStyle = 'rgba(56, 189, 248, 0.45)';
        ctx.fillRect(fx - 13, fy - 11, 26, 22);
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(fx - 11, fy);
        ctx.lineTo(fx - 3, fy - 5 + spark * 0.4);
        ctx.lineTo(fx + 3, fy + 5 - spark * 0.4);
        ctx.lineTo(fx + 11, fy);
        ctx.stroke();
        ctx.fillStyle = '#e0f2fe';
        ctx.fillRect(fx - 4, fy - 4, 8, 8);
      } else {
        ctx.fillStyle = isLego ? 'rgba(56, 189, 248, 0.45)' : 'rgba(251, 146, 60, 0.45)';
        ctx.fillRect(fx - 11, fy - 11, 22, 22);
        ctx.fillStyle = isLego ? '#0284c7' : '#f97316';
        ctx.fillRect(fx - 8, fy - 8, 16, 16);
        ctx.fillStyle = isLego ? '#38bdf8' : '#fde047';
        ctx.fillRect(fx - 5, fy - 5, 10, 10);
        ctx.fillStyle = isLego ? '#e0f2fe' : '#fef9c3';
        ctx.fillRect(fx - 2, fy - 2, 4, 4);
      }
    } else {
      if (
        s.slowMoIntensity > 0.08 &&
        Math.hypot(fb.x - playerCx, fb.y - playerCy) < 105
      ) {
        ctx.strokeStyle = `rgba(56, 189, 248, ${(0.55 + Math.sin(worldTime * 0.4) * 0.3).toFixed(2)})`;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(fx, fy, 16 + Math.sin(worldTime * 0.35) * 3, 0, Math.PI * 2);
        ctx.stroke();
      }
      if (fb.projectileKind === 'orc_axe') {
        ctx.save();
        ctx.translate(fx, fy);
        ctx.rotate(worldTime * 0.32);
        ctx.fillStyle = '#78350f';
        ctx.fillRect(-10, -2, 20, 4);
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(2, -9, 8, 18);
        ctx.fillStyle = '#dc2626';
        ctx.fillRect(8, -8, 3, 16);
        ctx.restore();
      } else {
        ctx.fillStyle = isLego ? '#16a34a' : '#ef4444';
        ctx.fillRect(fx - 8, fy - 8, 16, 16);
        ctx.fillStyle = isLego ? '#a3e635' : '#fde047';
        ctx.fillRect(fx - 4, fy - 4, 8, 8);
      }
    }
  });

  // 11. Particles, Floating Texts & Confetti
  s.particles.forEach((p) => {
    ctx.fillStyle = p.color;
    ctx.fillRect(Math.floor(p.x - cameraX), Math.floor(p.y - camY), p.size, p.size);
  });

  s.floatingTexts.forEach((ft) => {
    const fx = Math.floor(ft.x - cameraX);
    const fy = Math.floor(ft.y - camY);
    ctx.font = 'bold 14px "Courier New", monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#000000';
    ctx.fillText(ft.text, fx + 1, fy + 1);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, fx, fy);
  });

  s.confetti.forEach((c) => {
    ctx.fillStyle = c.color;
    ctx.fillRect(Math.floor(c.x), Math.floor(c.y), c.size, c.size);
  });

  // 12. Voorgrond Naamplaatjes, Tekstballonnen & Slot-Banner (altijd boven de Ghast, zwevende teksten en confetti!)
  const drawSpeechBubble = (
    text: string,
    bx: number,
    by: number,
    bw: number,
    bgColor: string,
    borderColor: string,
    textColor: string,
    pointerX?: number,
    pointerDown = true,
  ) => {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.fillRect(bx + 3, by + 3, bw, 26);
    ctx.fillStyle = bgColor;
    ctx.fillRect(bx, by, bw, 26);
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = 3;
    ctx.strokeRect(bx, by, bw, 26);
    if (pointerX !== undefined && pointerDown) {
      const clampedPx = Math.max(bx + 10, Math.min(bx + bw - 10, pointerX));
      ctx.fillStyle = borderColor;
      ctx.beginPath();
      ctx.moveTo(clampedPx - 6, by + 26);
      ctx.lineTo(clampedPx + 6, by + 26);
      ctx.lineTo(clampedPx, by + 33);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = bgColor;
      ctx.beginPath();
      ctx.moveTo(clampedPx - 4, by + 25);
      ctx.lineTo(clampedPx + 4, by + 25);
      ctx.lineTo(clampedPx, by + 30);
      ctx.closePath();
      ctx.fill();
    }
    ctx.font = 'bold 12px "Courier New", monospace';
    ctx.fillStyle = textColor;
    ctx.textAlign = 'center';
    ctx.fillText(text, bx + bw / 2, by + 17);
  };

  if (s.isaCutscene && s.isaCutscene.active && s.isaCutscene.phase !== 'done') {
    const ic = s.isaCutscene;
    const ix = Math.floor(ic.isaX - cameraX);
    const iy = Math.floor(ic.isaY - camY);
    if (ix >= -140 && ix <= logicalWidth + 140) {
      const happyHop =
        ic.phase === 'reunion'
          ? -Math.abs(Math.sin(worldTime * 0.2)) * 5
          : ic.phase === 'waiting'
            ? -Math.abs(Math.sin(worldTime * 0.08)) * 2
            : 0;
      const dy = Math.floor(iy + happyHop);

      const badgeW = Math.max(40, ctx.measureText(rescuedName).width + 18);
      const badgeH = 16;
      const badgeX = ix + 12 - badgeW / 2;
      const badgeY =
        ic.phase === 'abduct' ? dy + 34 : dy - 24;
      ctx.fillStyle = 'rgba(17, 24, 39, 0.94)';
      ctx.fillRect(badgeX, badgeY, badgeW, badgeH);
      ctx.strokeStyle = rescuedIsMario ? '#22c55e' : '#f472b6';
      ctx.lineWidth = 2;
      ctx.strokeRect(badgeX, badgeY, badgeW, badgeH);
      ctx.fillStyle = '#fde047';
      ctx.font = '900 11px "Courier New", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(rescuedName, ix + 12, badgeY + 12);

      if (ic.speechText) {
        ctx.font = 'bold 12px "Courier New", monospace';
        const textW = Math.max(125, ctx.measureText(ic.speechText).width + 22);
        const bx = Math.min(
          logicalWidth - textW - 10,
          Math.max(10, ix + 12 - textW / 2),
        );
        const ghastClearY = ic.ghastVisible
          ? Math.floor(ic.ghastY - camY) - 34
          : badgeY - 34;
        const by =
          ic.phase === 'abduct' || ic.phase === 'ghast_approach'
            ? Math.max(54, Math.min(badgeY - 34, ghastClearY))
            : badgeY - 34;
        drawSpeechBubble(
          ic.speechText,
          bx,
          by,
          textW,
          '#ffffff',
          ic.isaMood === 'shocked' ? '#dc2626' : '#ec4899',
          ic.isaMood === 'shocked' ? '#991b1b' : '#831843',
          ix + 12,
          ic.phase !== 'abduct',
        );
      }
    }
  }

  if (
    s.finalBattle &&
    s.finalBattle.active &&
    s.finalBattle.cutscenePhase !== 'done'
  ) {
    const fb = s.finalBattle;
    const isWhiteOrc = fb.bossType === 'white_orc' || s.level === 3;
    const isKingKong = fb.bossType === 'king_kong' || s.level === 4;
    const ix = Math.floor(fb.isaX - cameraX);
    const iy = Math.floor(fb.isaY - camY);
    if (ix >= -140 && ix <= logicalWidth + 140) {
      const rescueHop =
        fb.cutscenePhase === 'rescue'
          ? -Math.abs(Math.sin(worldTime * 0.22)) * 6
          : !fb.cageBroken
            ? Math.sin(worldTime * 0.12) * 1.2
            : 0;
      const dy = Math.floor(iy + rescueHop);

      const badgeY = (fb.cageBroken ? dy : iy - 10) - 22;
      if (!isWhiteOrc || isKingKong || fb.defeated) {
        const badgeW = Math.max(40, ctx.measureText(rescuedName).width + 18);
        const badgeH = 16;
        const badgeX = ix + 12 - badgeW / 2;
        ctx.fillStyle = 'rgba(17, 24, 39, 0.94)';
        ctx.fillRect(badgeX, badgeY, badgeW, badgeH);
        ctx.strokeStyle = rescuedIsMario ? '#22c55e' : '#f472b6';
        ctx.lineWidth = 2;
        ctx.strokeRect(badgeX, badgeY, badgeW, badgeH);
        ctx.fillStyle = '#fde047';
        ctx.font = '900 11px "Courier New", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(rescuedName, ix + 12, badgeY + 12);
      }

      let isaBox: { x: number; y: number; w: number } | null = null;
      if (fb.speechText && (!isWhiteOrc || isKingKong || fb.defeated)) {
        ctx.font = 'bold 12px "Courier New", monospace';
        const textW = Math.max(130, ctx.measureText(fb.speechText).width + 22);
        const preferredX = fb.tomSpeechText ? ix - 8 : ix + 16 - textW / 2;
        const bx = Math.min(
          logicalWidth - textW - 10,
          Math.max(10, preferredX),
        );
        const by = Math.max(54, badgeY - 34);
        isaBox = { x: bx, y: by, w: textW };
        drawSpeechBubble(
          fb.speechText,
          bx,
          by,
          textW,
          '#ffffff',
          fb.cageBroken ? '#ec4899' : '#a855f7',
          fb.cageBroken ? '#831843' : '#581c87',
          ix + 12,
          true,
        );
      }

      if (fb.tomSpeechText) {
        const px = Math.floor(s.player.x - cameraX);
        ctx.font = 'bold 12px "Courier New", monospace';
        const textW = Math.max(120, ctx.measureText(fb.tomSpeechText).width + 22);
        const bx = Math.min(
          logicalWidth - textW - 10,
          Math.max(10, px + 18 - textW),
        );
        let by = Math.max(54, Math.floor(s.player.y - camY) - 60);
        if (
          isaBox &&
          bx < isaBox.x + isaBox.w + 8 &&
          bx + textW + 8 > isaBox.x &&
          Math.abs(by - isaBox.y) < 32
        ) {
          by = Math.max(54, isaBox.y - 36);
        }
        drawSpeechBubble(
          fb.tomSpeechText,
          bx,
          by,
          textW,
          '#fef9c3',
          '#eab308',
          '#713f12',
          px + s.player.w / 2,
          true,
        );
      }

      if (fb.cutscenePhase === 'embrace' && fb.cutsceneTimer >= 120) {
        const bannerAlpha = Math.min(1, (fb.cutsceneTimer - 120) / 35);
        ctx.save();
        ctx.globalAlpha = bannerAlpha;
        const bw = Math.min(logicalWidth - 40, 440);
        const bx = (logicalWidth - bw) / 2;
        const by = 60;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
        ctx.fillRect(bx, by, bw, 56);
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 2.5;
        ctx.strokeRect(bx, by, bw, 56);
        ctx.textAlign = 'center';
        ctx.font = '900 17px "Courier New", monospace';
        ctx.fillStyle = '#fde047';
        ctx.fillText(
          isKingKong
            ? '🦍 KONING KONG VERSLAGEN! 🦍'
            : isWhiteOrc
              ? '🏔️ DE WITTE ORK VERSLAGEN! 🏔️'
              : rescuedIsMario
                ? `✨ ${getHeroName()} & LUIGI — HELDEN TEAM! ✨`
                : `✨ ${getHeroName()} & ISA — VOOR ALTIJD SAMEN ✨`,
          logicalWidth / 2,
          by + 25,
        );
        ctx.font = 'bold 12px "Courier New", monospace';
        ctx.fillStyle = isKingKong
          ? '#fde047'
          : isWhiteOrc
            ? '#7dd3fc'
            : rescuedIsMario
              ? '#86efac'
              : '#fbcfe8';
        ctx.fillText(
          isKingKong
            ? '★ KAMPIOEN VAN DE DONKEY KONG TOREN ★'
            : isWhiteOrc
              ? '★ MEESTER VAN DE MISTBERGEN ★'
              : rescuedIsMario
                ? '★ EEN SUPER MARIO & MINECRAFT OVERWINNING ★'
                : '♥ EEN HELDHAFTIGE OVERWINNING ♥',
          logicalWidth / 2,
          by + 44,
        );
        ctx.restore();
      }
    }
  }

  // Slow-Motion Bullet-Time vignette & melding tijdens gevaar in de eindstrijd
  if (s.slowMoIntensity > 0.05) {
    const slowGrad = ctx.createRadialGradient(
      logicalWidth / 2,
      logicalHeight / 2,
      logicalHeight * 0.28,
      logicalWidth / 2,
      logicalHeight / 2,
      logicalWidth * 0.7,
    );
    slowGrad.addColorStop(0, 'rgba(14, 165, 233, 0)');
    slowGrad.addColorStop(
      1,
      `rgba(14, 116, 144, ${(0.45 * s.slowMoIntensity).toFixed(2)})`,
    );
    ctx.fillStyle = slowGrad;
    ctx.fillRect(0, 0, logicalWidth, logicalHeight);

    ctx.save();
    ctx.globalAlpha = Math.min(1, s.slowMoIntensity * 1.4);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
    ctx.fillRect(logicalWidth / 2 - 145, 98, 290, 22);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.strokeRect(logicalWidth / 2 - 145, 98, 290, 22);
    ctx.font = '900 11px "Courier New", monospace';
    ctx.fillStyle = '#7dd3fc';
    ctx.textAlign = 'center';
    ctx.fillText(
      '⏱️ SLOW MOTION! ONTWIJK OF SCHIET TERUG!',
      logicalWidth / 2,
      113,
    );
    ctx.restore();
  }

  // Cinema 2.39:1 letterbox balken tijdens eindscènes
  const cinemaLevel2 = s.finalBattle ? s.finalBattle.cinemaBars : 0;
  const cinemaLevel1 =
    s.isaCutscene &&
    s.isaCutscene.active &&
    s.isaCutscene.phase !== 'waiting' &&
    s.isaCutscene.phase !== 'done'
      ? Math.min(0.65, 0.35 + s.isaCutscene.skyDarken * 0.3)
      : 0;
  const barRatio = Math.max(cinemaLevel2, cinemaLevel1);
  if (barRatio > 0) {
    const barH = Math.round(48 * barRatio);
    ctx.fillStyle = '#050508';
    ctx.fillRect(0, 0, logicalWidth, barH);
    ctx.fillRect(0, logicalHeight - barH, logicalWidth, barH);
    ctx.fillStyle = 'rgba(253, 224, 71, 0.4)';
    ctx.fillRect(0, barH, logicalWidth, 1);
    ctx.fillRect(0, logicalHeight - barH - 1, logicalWidth, 1);
  }

  ctx.restore();
}
