import { getPixelTextures } from './textures';
import {
  BabyChick,
  BlockBounce,
  ChickenEgg,
  DiamondItem,
  EnemyEntity,
  FinalBattleState,
  FireballEntity,
  FloatingTextEntity,
  ForkliftState,
  GAME_STATE,
  GhastBoss,
  HealCheckpoint,
  IsaCutscene,
  LEVEL_COLS,
  LEVEL_ROWS,
  LetterItem,
  MinecraftChicken,
  ParticleEntity,
  PickaxeItem,
  PlayerState,
  PoisonMushroom,
  PowerupItem,
  RedstoneSystem,
  Return2DPortal,
  SecretPipeSystem,
  SlimeballItem,
  TILE,
  ThreeDButton,
} from './types';

export interface Render2DState {
  state: GAME_STATE;
  level: number;
  worldTime: number;
  logicalWidth: number;
  logicalHeight: number;
  cameraX: number;
  screenShake: number;
  grid: number[][];
  player: PlayerState;
  diamonds: DiamondItem[];
  slimeballs: SlimeballItem[];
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
): { x: number; y: number; w: number; h: number } | null {
  if (!threeDButton) return null;
  const x = Math.floor(threeDButton.col * TILE - cameraX - 10);
  const y = Math.floor(threeDButton.row * TILE - 38);
  return { x, y, w: TILE + 20, h: TILE + 38 };
}

export function render2DScene(
  ctx: CanvasRenderingContext2D,
  s: Render2DState,
) {
  const textures = getPixelTextures();
  const { logicalWidth, logicalHeight, cameraX, worldTime } = s;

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
    ctx.fillStyle = 'rgba(28, 4, 24, 0.42)';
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

    // Fonkelende sterren hoog aan de romantische avondhemel
    for (let st = 0; st < 26; st++) {
      const sx = ((st * 137 + 41) % logicalWidth);
      const sy = 52 + ((st * 73) % 145);
      const twinkle = 0.45 + 0.55 * Math.sin(worldTime * 0.08 + st * 1.7);
      ctx.fillStyle = `rgba(254, 249, 195, ${(twinkle * sa).toFixed(2)})`;
      const size = st % 4 === 0 ? 3 : 2;
      ctx.fillRect(sx, sy, size, size);
    }

    // Gouden ondergaande zon achter het kasteel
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
  } else if (!s.finalBattle || s.finalBattle.sunsetAlpha < 0.5) {
    ctx.fillStyle = 'rgba(253, 224, 71, 0.25)';
    ctx.fillRect(sunX - 8, 32, 56, 56);
    ctx.fillStyle = '#fef9c3';
    ctx.fillRect(sunX, 40, 40, 40);
  }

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

  // 2. Tiles
  const startCol = Math.max(0, Math.floor(cameraX / TILE));
  const endCol = Math.min(
    LEVEL_COLS - 1,
    Math.ceil((cameraX + logicalWidth) / TILE),
  );

  for (let r = 0; r < LEVEL_ROWS; r++) {
    for (let c = startCol; c <= endCol; c++) {
      const tile = s.grid[r][c];
      if (!tile) continue;

      let bounceY = 0;
      const bounce = s.blockBounces.find((b) => b.col === c && b.row === r);
      if (bounce) bounceY = bounce.offsetY;

      const drawX = Math.floor(c * TILE - cameraX);
      const drawY = Math.floor(r * TILE + bounceY);

      let tex: HTMLCanvasElement = textures.stone;
      if (tile === 1) tex = s.level === 1 ? textures.grass : textures.netherrack;
      else if (tile === 2)
        tex = s.level === 1 ? textures.dirt : textures.netherBrick;
      else if (tile === 3)
        tex = s.level === 1 ? textures.stone : textures.netherBrick;
      else if (tile === 4) tex = textures.planks;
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

      if (
        (tile === 5 || tile === 6 || tile === 11 || tile === 16) &&
        Math.floor(worldTime / 14) % 2 === 0
      ) {
        ctx.fillStyle =
          tile === 11 ? 'rgba(253, 224, 71, 0.42)' : 'rgba(255, 255, 255, 0.25)';
        ctx.fillRect(drawX + 2, drawY + 2, TILE - 4, 4);
      }

      // Cadeautjes-strik bovenop letter-cadeaublokken (B, E, O)
      if (tile === 11) {
        ctx.fillStyle = '#fde047';
        ctx.fillRect(drawX + 7, drawY - 5, 7, 5);
        ctx.fillRect(drawX + 18, drawY - 5, 7, 5);
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(drawX + 13, drawY - 4, 6, 4);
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
        ctx.fillRect(lx, 13.4 * TILE + wave, TILE, TILE * 1.6);
        ctx.fillStyle = '#facc15';
        ctx.fillRect(lx + 4, 13.5 * TILE + wave, TILE - 8, 4);
      }
    }
  }

  // 3. Redstone Activatie (Brug, Deur & Kasteelpoort in Level 1 & Level 2)
  s.redstoneSystems.forEach((rs) => {
    const hasSecond = rs.lever2Col !== undefined && rs.lever2Row !== undefined;
    const l1On = hasSecond ? Boolean(rs.lever1Activated) : rs.activated;
    const l2On = hasSecond ? Boolean(rs.lever2Activated) : rs.activated;
    const anyOn = l1On || l2On;

    rs.wireCols.forEach((c) => {
      const wx = Math.floor(c * TILE - cameraX);
      if (wx < -40 || wx > logicalWidth + 40) return;
      ctx.fillStyle = rs.activated ? '#ef4444' : anyOn ? '#dc2626' : '#7f1d1d';
      ctx.fillRect(wx + 2, 13 * TILE - 4, TILE - 4, 4);
      if (rs.activated || anyOn) {
        ctx.fillStyle = rs.activated ? '#fca5a5' : '#f87171';
        ctx.fillRect(wx + 8, 13 * TILE - 5, 16, 2);
      }
    });

    // Verticale Redstone-draad vanaf het hogere niveau naar beneden
    if (hasSecond && rs.lever2Col !== undefined && rs.lever2Row !== undefined) {
      const vwX = Math.floor(rs.lever2Col * TILE - cameraX + TILE - 6);
      if (vwX >= -40 && vwX <= logicalWidth + 40) {
        const topY = (rs.lever2Row + 1) * TILE;
        const botY = 13 * TILE;
        ctx.fillStyle = l2On ? '#ef4444' : '#7f1d1d';
        ctx.fillRect(vwX, topY, 4, botY - topY);
        if (l2On) {
          ctx.fillStyle = '#fca5a5';
          for (let sy = topY + 6; sy < botY - 4; sy += 16) {
            ctx.fillRect(vwX + 1, sy, 2, 6);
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
        const by = rs.bridgeRow * TILE;
        const bw = bEndX - bStartX;
        // Opgetrokken rode kabels boven de brug om aan te geven dat hij omlaag komt
        ctx.strokeStyle = anyOn ? 'rgba(248, 113, 113, 0.7)' : 'rgba(153, 27, 27, 0.6)';
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 4]);
        ctx.strokeRect(bStartX + 2, by + 2, bw - 4, TILE - 4);
        ctx.setLineDash([]);
        if (hasSecond) {
          const doneCount = (l1On ? 1 : 0) + (l2On ? 1 : 0);
          ctx.font = 'bold 10px "Courier New", monospace';
          ctx.textAlign = 'center';
          ctx.fillStyle = doneCount === 1 ? '#fde047' : '#fca5a5';
          ctx.fillText(`BRUG ${doneCount}/2`, bStartX + bw / 2, by - 6);
        }
      }
    }

    // Extra visuele kasteelpoort / sluitbalk op gesloten deur
    if (!rs.activated) {
      const dx = Math.floor(rs.doorCol * TILE - cameraX);
      if (dx >= -60 && dx <= logicalWidth + 60) {
        for (let r = rs.doorTopRow; r <= rs.doorBottomRow; r++) {
          const dy = r * TILE;
          ctx.fillStyle = '#1f2937';
          ctx.fillRect(dx + 6, dy, 4, TILE);
          ctx.fillRect(dx + 22, dy, 4, TILE);
          ctx.fillStyle = '#fde047';
          ctx.fillRect(dx + 2, dy + 14, TILE - 4, 3);
        }
        if (rs.kind === 'castle_gate') {
          ctx.font = 'bold 10px "Courier New", monospace';
          ctx.textAlign = 'center';
          ctx.fillStyle = '#fde047';
          ctx.fillText('🏰 POORT', dx + 16, (rs.doorTopRow - 2) * TILE - 8);
        }
      }
    }

    const drawLever = (col: number, row: number, isOn: boolean, txt: string) => {
      const lx = Math.floor(col * TILE - cameraX);
      const ly = Math.floor(row * TILE);
      if (lx < -90 || lx > logicalWidth + 90) return;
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

    drawLever(
      rs.leverCol,
      rs.leverRow,
      l1On,
      hasSecond && l2On ? '⚡ NOG 1!' : rs.label,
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
      const py = Math.floor(s.secretPipeSystem.entryTopRow * TILE);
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
      const gy = Math.floor(gb.y);
      if (gx >= -80 && gx <= logicalWidth + 80) {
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

  // 4. Checkpoint
  const cx = Math.floor(s.checkpoint.x - cameraX);
  if (cx >= -50 && cx <= logicalWidth + 50) {
    ctx.fillStyle = '#d1d5db';
    ctx.fillRect(cx + 10, s.checkpoint.y + 4, 4, 60);
    ctx.fillStyle = s.checkpoint.activated ? '#ef4444' : '#6b7280';
    ctx.fillRect(cx + 14, s.checkpoint.y + 6, 22, 16);
    if (s.checkpoint.activated) {
      ctx.fillStyle = '#fde047';
      ctx.fillRect(cx + 22, s.checkpoint.y + 8, 4, 12);
      ctx.fillRect(cx + 18, s.checkpoint.y + 12, 12, 4);
    }
  }

  // 4b. Level 2 Herstelpunt net voor de eindstrijd met de Ghast Koning
  if (s.healPoint) {
    const hp = s.healPoint;
    const hx = Math.floor(hp.col * TILE - cameraX);
    const hy = Math.floor(hp.row * TILE);
    if (hx >= -90 && hx <= logicalWidth + 90) {
      const pulse = 0.55 + Math.sin(worldTime * 0.14) * 0.25;
      // Verticale baken-lichtstraal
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

      // Gouden & Kwarts sokkel
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(hx - 2, hy + 22, TILE + 4, 10);
      ctx.fillStyle = '#eab308';
      ctx.fillRect(hx + 2, hy + 16, TILE - 4, 6);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(hx + 4, hy + 17, TILE - 8, 3);

      // Zwevend hartjes-kristal erboven
      const floatY = hy - 10 + Math.sin(worldTime * 0.12) * 4;
      ctx.fillStyle = hp.activated ? '#4ade80' : '#fb7185';
      ctx.fillRect(hx + 8, floatY, 6, 6);
      ctx.fillRect(hx + 18, floatY, 6, 6);
      ctx.fillRect(hx + 6, floatY + 4, 20, 7);
      ctx.fillRect(hx + 9, floatY + 11, 14, 4);
      ctx.fillRect(hx + 13, floatY + 15, 6, 3);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(hx + 10, floatY + 3, 4, 4);

      // Bordje boven het herstelpunt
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
    const by = Math.floor(s.threeDButton.row * TILE);
    if (bx >= -90 && bx <= logicalWidth + 90) {
      const bob = Math.sin(worldTime * 0.1) * 3;
      // Stone pedestal base
      ctx.fillStyle = '#52525b';
      ctx.fillRect(bx - 2, by + 20, TILE + 4, 12);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(bx + 2, by + 12, TILE - 4, 8);

      // Glowing 3D push button cap
      const capY = s.threeDButton.pressed ? by + 8 : by + 4;
      ctx.fillStyle = '#0284c7';
      ctx.fillRect(bx + 4, capY, TILE - 8, 8);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(bx + 6, capY, TILE - 12, 4);

      // Floating "?" surprise button badge above pedestal (clickable!)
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

      // Helper label
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 10px "Courier New", monospace';
      ctx.fillText('VERRASSING!', bx + TILE / 2, signY - 6);
    }
  }

  // 5b. Danger Champignons Poort op kolom 85 (voor de eerste champignon)
  if (s.poisonMushrooms.length > 0) {
    const gx = Math.floor(85 * TILE - cameraX);
    const gy = 13 * TILE;
    if (gx >= -160 && gx <= logicalWidth + 160) {
      // Geel/zwarte waarschuwingspaal
      ctx.fillStyle = '#111827';
      ctx.fillRect(gx + 8, gy - 110, 14, 110);
      ctx.fillStyle = '#facc15';
      for (let sy = gy - 104; sy < gy; sy += 18) {
        ctx.fillRect(gx + 8, sy, 14, 8);
      }
      // Groot poort-bord erboven: DANGER CHAMPIGNONS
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
    const py = Math.floor((s.return2DPortal.row - 2) * TILE);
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

  // 6. Goal Flagpole & Castle
  const poleX = Math.floor(s.flagGoal.x - cameraX);
  if (poleX >= -340 && poleX <= logicalWidth + 340) {
    ctx.fillStyle = '#e5e7eb';
    ctx.fillRect(poleX, s.flagGoal.topY, 6, s.flagGoal.bottomY - s.flagGoal.topY);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(poleX - 3, s.flagGoal.topY - 8, 12, 10);

    const fy = Math.floor(s.flagGoal.flagY);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(poleX + 6, fy, 42, 28);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(poleX + 24, fy + 3, 6, 22);
    ctx.fillRect(poleX + 13, fy + 11, 28, 6);

    const castleDoorX = Math.floor(s.castleDoor.x - cameraX);
    const castleDoorY = s.castleDoor.y;
    ctx.fillStyle = '#09060d';
    ctx.fillRect(castleDoorX, castleDoorY, s.castleDoor.w, s.castleDoor.h);
    const portalGlow = 0.4 + Math.sin(worldTime * 0.12) * 0.18;
    ctx.fillStyle =
      s.level === 1
        ? `rgba(168, 85, 247, ${portalGlow})`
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
      ctx.fillStyle = `rgba(220, 38, 38, ${pulse * 0.55})`;
      ctx.fillRect(bx, 0, 14, s.flagGoal.bottomY);

      ctx.fillStyle = '#fde047';
      for (let y = (worldTime * 2) % 24; y < s.flagGoal.bottomY; y += 24) {
        ctx.fillRect(bx + 2, y, 10, 6);
      }

      ctx.fillStyle = '#1f2937';
      ctx.fillRect(bx - 16, 7 * TILE, 46, 36);
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 3;
      ctx.strokeRect(bx - 16, 7 * TILE, 46, 36);

      ctx.fillStyle = '#fde047';
      ctx.font = '900 12px "Courier New", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('BEJO', bx + 7, 7 * TILE + 22);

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
        const boxY = 3.2 * TILE;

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

  // 6b. Feestelijke Sinterklaas-cadeautjes als versiering langs het pad
  const giftCols =
    s.level === 1
      ? [5, 19, 31, 57, 77, 127, 158, 170, 175]
      : [4, 19, 33, 69, 77, 127, 159, 170, 180];
  giftCols.forEach((gc, idx) => {
    const gx = Math.floor(gc * TILE - cameraX);
    if (gx < -40 || gx > logicalWidth + 40) return;
    const gy = 13 * TILE;
    const boxColors = ['#dc2626', '#2563eb', '#16a34a', '#9333ea'];
    const ribbonColors = ['#fde047', '#ffffff', '#f472b6', '#fde047'];
    const c1 = boxColors[idx % boxColors.length];
    const r1 = ribbonColors[idx % ribbonColors.length];
    const c2 = boxColors[(idx + 1) % boxColors.length];
    const r2 = ribbonColors[(idx + 1) % ribbonColors.length];

    // Groot cadeautje
    ctx.fillStyle = c1;
    ctx.fillRect(gx + 2, gy - 14, 15, 14);
    ctx.fillStyle = r1;
    ctx.fillRect(gx + 8, gy - 14, 3, 14);
    ctx.fillRect(gx + 2, gy - 8, 15, 3);
    ctx.fillRect(gx + 6, gy - 17, 7, 3);
    // Klein tweede cadeautje ernaast
    ctx.fillStyle = c2;
    ctx.fillRect(gx + 19, gy - 10, 11, 10);
    ctx.fillStyle = r2;
    ctx.fillRect(gx + 23, gy - 10, 3, 10);
    ctx.fillRect(gx + 19, gy - 6, 11, 2);
  });

  // 7. Diamonds & Items
  s.diamonds.forEach((d) => {
    if (d.collected) return;
    const dx = Math.floor(d.x - cameraX);
    if (dx < -30 || dx > logicalWidth + 30) return;
    const bob = Math.sin(worldTime * 0.1 + d.bobOffset) * 3;
    const dy = Math.floor(d.y + bob);

    ctx.fillStyle = '#0284c7';
    ctx.fillRect(dx + 4, dy + 2, 12, 16);
    ctx.fillRect(dx + 2, dy + 5, 16, 10);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(dx + 5, dy + 3, 10, 14);
    ctx.fillRect(dx + 3, dy + 6, 14, 8);
    ctx.fillStyle = '#e0f2fe';
    ctx.fillRect(dx + 5, dy + 5, 4, 4);
  });

  s.pickaxeItems.forEach((pk) => {
    if (pk.collected) return;
    const px = Math.floor(pk.x - cameraX);
    if (px < -40 || px > logicalWidth + 40) return;
    const bob = Math.sin(worldTime * 0.1 + pk.bobOffset) * 4;
    const py = Math.floor(pk.y + bob);

    ctx.fillStyle = 'rgba(56, 189, 248, 0.28)';
    ctx.fillRect(px - 2, py - 2, pk.w + 4, pk.h + 4);
    ctx.fillStyle = '#78350f';
    ctx.fillRect(px + 4, py + 16, 4, 4);
    ctx.fillRect(px + 7, py + 13, 4, 4);
    ctx.fillRect(px + 10, py + 10, 4, 4);
    ctx.fillRect(px + 13, py + 7, 4, 4);
    ctx.fillStyle = '#0284c7';
    ctx.fillRect(px + 7, py + 2, 11, 3);
    ctx.fillRect(px + 17, py + 4, 3, 11);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(px + 8, py + 3, 9, 3);
    ctx.fillRect(px + 16, py + 5, 3, 9);
    ctx.fillStyle = '#e0f2fe';
    ctx.fillRect(px + 15, py + 4, 3, 3);
  });

  s.slimeballs.forEach((sb) => {
    if (sb.collected) return;
    const sx = Math.floor(sb.x - cameraX);
    if (sx < -30 || sx > logicalWidth + 30) return;
    const bob = sb.vy === 0 ? Math.sin(sb.bobOffset) * 3 : 0;
    const sy = Math.floor(sb.y + bob);

    ctx.fillStyle = '#15803d';
    ctx.fillRect(sx + 4, sy + 2, 12, 16);
    ctx.fillRect(sx + 2, sy + 4, 16, 12);
    ctx.fillStyle = '#4ade80';
    ctx.fillRect(sx + 4, sy + 4, 12, 12);
    ctx.fillStyle = '#dcfce7';
    ctx.fillRect(sx + 5, sy + 5, 4, 4);
  });

  s.letterItems.forEach((item) => {
    if (item.collected) return;
    const lx = Math.floor(item.x - cameraX);
    const bob = item.vy === 0 ? Math.sin(item.bobOffset) * 4 : 0;
    const ly = Math.floor(item.y + bob);

    if (item.wrapped) {
      // Letter verpakt als Sinterklaas-cadeautje!
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(lx, ly, item.w, item.h);
      ctx.fillStyle = '#fde047';
      ctx.fillRect(lx + Math.floor(item.w / 2) - 2, ly, 4, item.h);
      ctx.fillRect(lx, ly + Math.floor(item.h / 2) - 2, item.w, 4);
      // Strikje bovenop
      ctx.fillRect(lx + 4, ly - 5, 7, 5);
      ctx.fillRect(lx + item.w - 11, ly - 5, 7, 5);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(lx + 9, ly + 9, 6, 6);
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
    const py = Math.floor(p.y);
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
    const my = Math.floor(m.row * TILE) + squish;
    if (mx < -40 || mx > logicalWidth + 40) return;

    const flashing = m.hitFlash > 0 && Math.floor(m.hitFlash / 2) % 2 === 0;
    // Steel
    ctx.fillStyle = flashing ? '#fef08a' : '#e5e7eb';
    ctx.fillRect(mx + 10, my + 16, 12, 16 - squish);
    // Giftige hoed (kleurt oranje-rood na 2 treffers!)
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
    // Gifgroene stippen
    ctx.fillStyle = m.hits >= 2 ? '#fde047' : '#a3e635';
    ctx.fillRect(mx + 6, my + 7, 5, 5);
    ctx.fillRect(mx + 19, my + 6, 5, 5);
    ctx.fillRect(mx + 13, my + 3, 5, 4);

    // Visuele schade-puntjes alleen nadat je hem minstens 1x hebt geraakt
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

    if (en.type === 'creeper') {
      if (!en.alive) {
        const progress = Math.max(0, Math.min(1, 1 - en.squishedTimer / 22));
        const radius = 12 + progress * 32;
        const alpha = Math.max(0, 1 - progress);
        ctx.save();
        ctx.strokeStyle = `rgba(253, 224, 71, ${alpha.toFixed(2)})`;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(ex + 14, en.y + 15, radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = `rgba(249, 115, 22, ${(alpha * 0.55).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(ex + 14, en.y + 15, radius * 0.65, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = `rgba(255, 255, 255, ${(alpha * 0.7).toFixed(2)})`;
        ctx.fillRect(ex + 8, en.y + 9, 12, 12);
        ctx.restore();
        return;
      }
      const bob = Math.abs(Math.sin(en.animTimer)) * 2;
      const ey = Math.floor(en.y - bob);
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
    } else {
      if (!en.alive) {
        ctx.fillStyle = '#22c55e';
        ctx.fillRect(ex, en.y + 16, 28, 8);
        ctx.fillStyle = '#14532d';
        ctx.fillRect(ex + 6, en.y + 18, 4, 3);
        ctx.fillRect(ex + 18, en.y + 18, 4, 3);
        return;
      }
      const squish = Math.sin(en.animTimer * 1.4) * 2;
      const ey = Math.floor(en.y + squish);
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

    // Hindernis 1: Slagboom-poort (til de kist OMHOOG om de sensor vrij te maken!)
    const g1x = Math.floor(fl.barrierCol * TILE - cameraX);
    const groundY = 13 * TILE;
    if (g1x >= -100 && g1x <= logicalWidth + 100) {
      const gateOpen = fl.forkHeight >= 60 && fl.chestState === 'carried';
      // Stalen poortpalen + hoogtesensor
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(g1x - 4, groundY - 120, 8, 120);
      ctx.fillRect(g1x + 28, groundY - 120, 8, 120);
      ctx.fillStyle = '#334155';
      ctx.fillRect(g1x - 6, groundY - 126, 44, 10);
      // Optische hoogtesensor lamp
      ctx.fillStyle = gateOpen ? '#4ade80' : '#ef4444';
      ctx.fillRect(g1x + 10, groundY - 124, 12, 6);

      if (!gateOpen) {
        // Gesloten slagboom onderin: blokkeert lage kist/heftruck!
        ctx.fillStyle = '#dc2626';
        ctx.fillRect(g1x - 2, groundY - 58, 36, 12);
        ctx.fillStyle = '#fde047';
        ctx.fillRect(g1x + 2, groundY - 58, 8, 12);
        ctx.fillRect(g1x + 18, groundY - 58, 8, 12);
        ctx.fillStyle = 'rgba(239, 68, 68, 0.25)';
        ctx.fillRect(g1x + 2, groundY - 46, 28, 46);
      } else {
        // Slagboom omhooggeklapt!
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

    // Hindernis 2: Lage Stalen Tunnelbalk (laat de kist & vork OMLAAG zakken om eronderdoor te passen!)
    const g2x = Math.floor((fl.overheadCol - 1) * TILE - cameraX);
    if (g2x >= -140 && g2x <= logicalWidth + 140) {
      const beamBottom = groundY - 68; // y = 348 (cabine is 57px hoog, dus 11px ruimte als vork <= 24!)
      const lowEnough = fl.forkHeight <= 24;
      // Stalen dragers vanaf het plafond
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(g2x, 0, TILE * 3, beamBottom);
      ctx.fillStyle = '#334155';
      ctx.fillRect(g2x + 6, 8, TILE * 3 - 12, beamBottom - 20);
      // Geel/zwarte gevarenbalk onderaan
      ctx.fillStyle = '#eab308';
      ctx.fillRect(g2x, beamBottom - 12, TILE * 3, 12);
      ctx.fillStyle = '#111827';
      for (let sIdx = 0; sIdx < 6; sIdx++) {
        ctx.fillRect(g2x + sIdx * 16, beamBottom - 12, 8, 12);
      }
      ctx.strokeStyle = lowEnough ? '#4ade80' : '#ef4444';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(g2x, beamBottom - 12, TILE * 3, 12);

      // Bordje op de balk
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
    const hy = Math.floor(fl.hopperRow * TILE);
    if (hx >= -100 && hx <= logicalWidth + 100) {
      // Stalen ophangbalken & kettingen naar boven
      ctx.fillStyle = '#334155';
      ctx.fillRect(hx - 14, 0, 5, hy + 4);
      ctx.fillRect(hx + 41, 0, 5, hy + 4);
      ctx.fillStyle = '#64748b';
      ctx.fillRect(hx - 18, hy - 6, 68, 7);

      // Als de kist erin zit, piept hij boven uit de Hopper
      if (fl.chestState === 'in_hopper') {
        drawMinecraftChest(hx + 4, hy - 14);
      }

      // Hopper brede trechter boven
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(hx - 8, hy, 48, 18);
      ctx.fillStyle = '#475569';
      ctx.fillRect(hx - 5, hy + 2, 42, 14);
      ctx.fillStyle = '#64748b';
      ctx.fillRect(hx - 4, hy + 3, 40, 4);

      // Hopper middenstuk
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(hx + 1, hy + 18, 30, 14);
      ctx.fillStyle = '#334155';
      ctx.fillRect(hx + 4, hy + 18, 24, 12);

      // Hopper tuit onderaan (waar bloemen & confetti uitkomen!)
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(hx + 8, hy + 32, 16, 14);
      ctx.fillStyle = '#475569';
      ctx.fillRect(hx + 10, hy + 32, 12, 12);

      // Instructie / label boven de Hopper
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

    // Minecraft-kist op de grond (pallet) als nog niet opgepakt
    if (fl.chestState === 'ground') {
      const cx = Math.floor(fl.chestCol * TILE + 4 - cameraX);
      const cy = Math.floor(fl.chestRow * TILE + 4);
      if (cx >= -60 && cx <= logicalWidth + 60) {
        // Houten pallet onder de kist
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

    // De Heftruck (geparkeerd of bestuurd door Tom!)
    const fx = Math.floor(fl.x - cameraX);
    const fy = Math.floor(fl.y);
    if (fx >= -120 && fx <= logicalWidth + 120) {
      ctx.save();
      ctx.translate(fx + 24, fy);
      ctx.scale(fl.facing, 1);

      // Uitschuifbare verticale mast
      const forkBaseY = -10 - fl.forkHeight;
      const mastTopY = Math.min(-52, forkBaseY - 26);
      ctx.fillStyle = '#334155';
      ctx.fillRect(14, mastTopY, 5, -mastTopY - 6);
      ctx.fillStyle = '#64748b';
      ctx.fillRect(15, mastTopY + 2, 2, -mastTopY - 10);

      // Stevige Vork + rugsteun die omhoog/omlaag gaat
      ctx.fillStyle = '#475569';
      ctx.fillRect(17, forkBaseY - 22, 4, 22);
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(18, forkBaseY - 4, 26, 5);
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(20, forkBaseY - 4, 22, 2);

      // Meegedragen Minecraft-kist op de vorken!
      if (fl.chestState === 'carried') {
        drawMinecraftChest(19, forkBaseY - 28);
      }

      // Heftruck carrosserie (geel + donkergrijze bumper)
      ctx.fillStyle = '#1f2937';
      ctx.fillRect(-24, -14, 40, 8);
      ctx.fillStyle = '#ca8a04';
      ctx.fillRect(-24, -24, 38, 12);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(-22, -23, 34, 8);
      // Zwarte contragewicht-strepen achterop
      ctx.fillStyle = '#111827';
      ctx.fillRect(-24, -20, 6, 3);
      ctx.fillRect(-24, -15, 6, 2);

      // Rolkooi / cabine
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(-19, -50, 4, 27);
      ctx.fillRect(8, -50, 4, 27);
      ctx.fillRect(-20, -52, 33, 4);

      // Zwaailicht op dak
      const beaconOn = !fl.active || Math.floor(worldTime / 10) % 2 === 0;
      ctx.fillStyle = beaconOn ? '#fb923c' : '#9a3412';
      ctx.fillRect(-7, -57, 7, 5);
      if (fl.active && beaconOn) {
        ctx.fillStyle = 'rgba(251, 146, 60, 0.35)';
        ctx.fillRect(-11, -61, 15, 11);
      }

      // Stuurwiel in cabine
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(4, -34, 3, 11);
      ctx.fillRect(1, -35, 7, 3);

      // Tom zit in de cabine als hij de heftruck bestuurt!
      if (fl.active) {
        // Olijfgroene jas & lichaam
        ctx.fillStyle = '#5e5b41';
        ctx.fillRect(-13, -36, 13, 13);
        // Arm naar stuur
        ctx.fillStyle = '#f5b98b';
        ctx.fillRect(-2, -33, 6, 3);
        // Hoofd
        ctx.fillStyle = '#f5b98b';
        ctx.fillRect(-12, -45, 12, 9);
        // Bordeauxrode muts
        ctx.fillStyle = '#6f2939';
        ctx.fillRect(-12, -50, 12, 5);
        ctx.fillStyle = '#451822';
        ctx.fillRect(-13, -47, 14, 3);
        // Ogen & lichte bril
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(-4, -42, 2, 2);
        ctx.fillStyle = 'rgba(224, 242, 254, 0.5)';
        ctx.fillRect(-6, -43, 5, 4);
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 1;
        ctx.strokeRect(-6, -43, 5, 4);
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
      const fvy = Math.floor(f.y);
      if (fvx < -30 || fvx > logicalWidth + 30) return;

      ctx.save();
      ctx.translate(fvx, fvy);
      if (f.isConfetti) {
        ctx.rotate(f.rot);
        ctx.fillStyle = f.color;
        ctx.fillRect(-f.size / 2, -f.size / 3, f.size, f.size * 0.65);
      } else {
        // Klein 8-bit bloemetje met steeltje en kleurrijke bloemblaadjes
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
    const ey = Math.floor(egg.y);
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
    const cy = Math.floor(ch.y - bob);
    ctx.save();
    ctx.translate(cx + 12, cy + 11);
    ctx.scale(ch.facing, 1);
    // Pootjes
    const legMove = Math.sin(ch.animTimer * 1.8) * 2;
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(-4 + legMove, 6, 2, 5);
    ctx.fillRect(2 - legMove, 6, 2, 5);
    // Wit bloklijf + vleugel
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(-8, -2, 14, 9);
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(-5, 0, 8, 5);
    // Kop
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(1, -9, 8, 8);
    // Rode kam & lelletje
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(3, -11, 4, 2);
    ctx.fillRect(6, -3, 3, 3);
    // Oranje snavel & oog
    ctx.fillStyle = '#f97316';
    ctx.fillRect(9, -6, 4, 3);
    ctx.fillStyle = '#111827';
    ctx.fillRect(6, -7, 2, 2);
    ctx.restore();
  });

  s.babyChicks.forEach((chick) => {
    const bx = Math.floor(chick.x - cameraX);
    if (bx < -30 || bx > logicalWidth + 30) return;
    const by = Math.floor(chick.y);
    ctx.save();
    ctx.translate(bx + 7, by + 7);
    ctx.scale(chick.facing, 1);
    // Snelle pootjes
    const run = Math.sin(chick.animTimer * 2.8) * 2.5;
    ctx.fillStyle = '#ea580c';
    ctx.fillRect(-2 + run, 4, 2, 3);
    ctx.fillRect(1 - run, 4, 2, 3);
    // Schattig geel kuikenlijf + wapperend vleugeltje
    ctx.fillStyle = '#fde047';
    ctx.fillRect(-5, -2, 9, 6);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(-3, -1 + Math.sin(chick.animTimer * 3) * 1.5, 5, 3);
    // Kopje + snaveltje
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(0, -7, 6, 6);
    ctx.fillStyle = '#f97316';
    ctx.fillRect(6, -4, 3, 2);
    ctx.fillStyle = '#111827';
    ctx.fillRect(4, -5, 1.5, 1.5);
    ctx.restore();
  });

  // 10. Player (hidden when driving inside the forklift cab)
  if (s.state !== GAME_STATE.VICTORY && !s.forklift?.active) {
    const p = s.player;
    if (!(p.invulnTimer > 0 && Math.floor(p.invulnTimer / 4) % 2 === 0)) {
      const px = Math.floor(p.x - cameraX);
      const py = Math.floor(p.y);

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

      // Golden Apple shield aura (preserves Tom's 8-bit look)
      if (p.poweredUp) {
        ctx.fillStyle = 'rgba(250, 204, 21, 0.32)';
        ctx.fillRect(px - 2, py - 4, p.w + 4, p.h + 6);
      }

      // Olijfgroene cargobroek met zwarte kniestukken & donkere werkschoenen
      ctx.fillStyle = '#504e37';
      ctx.fillRect(px + 5, py + 20 + swing, 6, 8 - swing);
      ctx.fillRect(px + 13, py + 20 - swing, 6, 8 + swing);
      // Kniestukken
      ctx.fillStyle = '#1f2937';
      ctx.fillRect(px + 5, py + 22 + swing * 0.6, 6, 3);
      ctx.fillRect(px + 13, py + 22 - swing * 0.6, 6, 3);
      // Rood/wit zaklabel op cargo-broek
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(px + (p.facing === 1 ? 6 : 16), py + 20, 2, 2);
      // Donkere schoenen
      ctx.fillStyle = '#27272a';
      ctx.fillRect(px + 4, py + 27 + swing * 0.4, 7, 3);
      ctx.fillRect(px + 13, py + 27 - swing * 0.4, 7, 3);

      // Capuchonkraag achter hals
      ctx.fillStyle = '#3c3a29';
      ctx.fillRect(px + (p.facing === 1 ? 3 : 15), py + 8, 6, 5);

      // Olijfgroene jas met zwarte rits & rood ritstrekkertje
      ctx.fillStyle = '#5e5b41';
      ctx.fillRect(px + 4, py + 11, 16, 10);
      ctx.fillStyle = '#474530';
      ctx.fillRect(px + 4, py + 14, 16, 2);
      ctx.fillStyle = p.poweredUp ? '#facc15' : '#18181b';
      const zipX = p.facing === 1 ? px + 13 : px + 9;
      ctx.fillRect(zipX, py + 11, 2, 10);
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(zipX, py + 12, 2, 2);

      // Mouwen (olijfgroen + rood manchet-accent + handen)
      ctx.fillStyle = '#5e5b41';
      ctx.fillRect(px + 1, py + 12 - swing * 0.5, 3, 6);
      ctx.fillRect(px + 20, py + 12 + swing * 0.5, 3, 6);
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(px + 1, py + 17 - swing * 0.5, 3, 1);
      ctx.fillStyle = '#f5b98b';
      ctx.fillRect(px + 1, py + 18 - swing * 0.5, 3, 2);
      ctx.fillRect(px + 20, py + 18 + swing * 0.5, 3, 2);

      // Hoofd (huidskleur)
      ctx.fillStyle = '#f5b98b';
      ctx.fillRect(px + 5, py + 3, 14, 9);

      if (p.pickaxeUses > 0) {
        const swingOffset =
          p.swingTimer > 0 ? Math.sin((14 - p.swingTimer) * 0.35) * 10 : 0;
        if (p.facing === 1) {
          const hx = px + 21;
          const hy = py + 11 - swingOffset;
          ctx.fillStyle = '#92400e';
          ctx.fillRect(hx, hy, 8, 3);
          ctx.fillStyle = '#38bdf8';
          ctx.fillRect(hx + 6, hy - 5, 3, 13);
          ctx.fillStyle = '#e0f2fe';
          ctx.fillRect(hx + 7, hy - 4, 2, 3);
        } else {
          const hx = px - 5;
          const hy = py + 11 - swingOffset;
          ctx.fillStyle = '#92400e';
          ctx.fillRect(hx, hy, 8, 3);
          ctx.fillStyle = '#38bdf8';
          ctx.fillRect(hx - 1, hy - 5, 3, 13);
          ctx.fillStyle = '#e0f2fe';
          ctx.fillRect(hx - 1, hy - 4, 2, 3);
        }
      }

      // Bordeauxrode gebreide muts (beanie)
      ctx.fillStyle = '#6f2939';
      ctx.fillRect(px + 5, py - 3, 14, 5);
      ctx.fillStyle = '#8b394c';
      ctx.fillRect(px + 7, py - 2, 8, 2);
      ctx.fillStyle = '#451822';
      ctx.fillRect(px + 4, py + 1, 16, 3);

      // Vriendelijke ogen & lichte montuur-bril (geen donkere boevenrand!)
      if (p.facing === 1) {
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(px + 11, py + 6, 2, 2);
        ctx.fillRect(px + 16, py + 6, 2, 2);
        ctx.fillStyle = 'rgba(224, 242, 254, 0.45)';
        ctx.fillRect(px + 10, py + 5, 4, 4);
        ctx.fillRect(px + 15, py + 5, 4, 4);
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 1;
        ctx.strokeRect(px + 10, py + 5, 4, 4);
        ctx.strokeRect(px + 15, py + 5, 4, 4);
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(px + 14, py + 6, 1, 1);
        ctx.fillStyle = '#9a5b38';
        ctx.fillRect(px + 13, py + 9, 4, 1);
      } else {
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(px + 6, py + 6, 2, 2);
        ctx.fillRect(px + 11, py + 6, 2, 2);
        ctx.fillStyle = 'rgba(224, 242, 254, 0.45)';
        ctx.fillRect(px + 5, py + 5, 4, 4);
        ctx.fillRect(px + 10, py + 5, 4, 4);
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 1;
        ctx.strokeRect(px + 5, py + 5, 4, 4);
        ctx.strokeRect(px + 10, py + 5, 4, 4);
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(px + 9, py + 6, 1, 1);
        ctx.fillStyle = '#9a5b38';
        ctx.fillRect(px + 7, py + 9, 4, 1);
      }
    }
  }

  // 10b. Isa & Level 1 Einde-Cutscene (Prinses Isa + Minecraft Ghast)
  if (s.isaCutscene && s.isaCutscene.active && s.isaCutscene.phase !== 'done') {
    const ic = s.isaCutscene;
    const ix = Math.floor(ic.isaX - cameraX);
    const iy = Math.floor(ic.isaY);

    // Zwart-paars Nether-luchtportaal voor het ontvoeren naar Level 2
    if (ic.portalOpen > 0) {
      const px = Math.floor(s.castleDoor.x + 74 - cameraX);
      const py = 58;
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
      const armUp =
        ic.isaMood === 'shocked' || ic.phase === 'reunion'
          ? -5 + Math.sin(worldTime * 0.3) * 2
          : 0;
      ctx.fillStyle = '#fde0c2';
      ctx.fillRect(ix + 1, dy + 12 + armUp, 3, 8);
      ctx.fillRect(ix + 20, dy + 12 + armUp, 3, 8);

      // Gezicht
      ctx.fillStyle = '#fde0c2';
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

    // Minecraft Nether-Ghast die Isa als een prinses meeneemt!
    if (ic.ghastVisible) {
      const gx = Math.floor(ic.ghastX - cameraX);
      const gy = Math.floor(ic.ghastY);
      const gw = ic.ghastW;
      const gh = ic.ghastH;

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

  // 10c. Level 2 Eindstrijd: Gevangen Isa in Nether-kooi & Ghast Koning Boss
  if (s.finalBattle && s.finalBattle.active && s.finalBattle.cutscenePhase !== 'done') {
    const fb = s.finalBattle;
    const ix = Math.floor(fb.isaX - cameraX);
    const iy = Math.floor(fb.isaY);

    if (ix >= -140 && ix <= logicalWidth + 140) {
      const rescueHop =
        fb.cutscenePhase === 'rescue'
          ? -Math.abs(Math.sin(worldTime * 0.22)) * 6
          : !fb.cageBroken
            ? Math.sin(worldTime * 0.12) * 1.2
            : 0;
      const dy = Math.floor(iy + rescueHop);
      const moodHappy = fb.defeated && fb.cageBroken;

      // Romantisch roze-gouden lichthalo tijdens het samenzijn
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

      // Armen (in embrace reikt Isa lief naar Tom)
      const armUp =
        fb.cutscenePhase === 'embrace'
          ? 0
          : -4 + Math.sin(worldTime * 0.25) * 2;
      ctx.fillStyle = '#fde0c2';
      if (fb.cutscenePhase === 'embrace') {
        ctx.fillRect(ix - 2, dy + 14, 6, 4);
        ctx.fillRect(ix + 20, dy + 14, 3, 7);
      } else {
        ctx.fillRect(ix + 1, dy + 12 + armUp, 3, 8);
        ctx.fillRect(ix + 20, dy + 12 + armUp, 3, 8);
      }

      // Gezicht
      ctx.fillStyle = '#fde0c2';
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

      // Ogen & mond (kijkt links naar Tom)
      ctx.fillStyle = '#111827';
      ctx.fillRect(ix + 7, dy + 6, 2, 2);
      ctx.fillRect(ix + 12, dy + 6, 2, 2);
      ctx.fillStyle = moodHappy ? '#be185d' : '#7f1d1d';
      ctx.fillRect(ix + 9, dy + 9, moodHappy ? 5 : 4, moodHappy ? 2 : 3);

      // Gloeiende Paarse Nether-Kooi om Isa heen zolang baas niet verslagen is
      if (!fb.cageBroken) {
        const cageX = ix - 8;
        const cageY = iy - 10;
        const cageW = 40;
        const cageH = 44;
        const cagePulse = 0.25 + Math.sin(worldTime * 0.16) * 0.14;

        ctx.fillStyle = `rgba(147, 51, 234, ${cagePulse})`;
        ctx.fillRect(cageX, cageY, cageW, cageH);

        // Obsidian tralies
        ctx.fillStyle = '#3b0764';
        ctx.fillRect(cageX + 5, cageY, 3, cageH);
        ctx.fillRect(cageX + 18, cageY, 3, cageH);
        ctx.fillRect(cageX + 31, cageY, 3, cageH);

        // Energie-kooi rand
        ctx.strokeStyle = '#a855f7';
        ctx.lineWidth = 3;
        ctx.strokeRect(cageX, cageY, cageW, cageH);
        ctx.fillStyle = '#d8b4fe';
        ctx.fillRect(cageX, cageY, cageW, 4);
      }

      // Grote kloppende hartjes tussen Tom & Isa tijdens embrace
      if (fb.cutscenePhase === 'embrace') {
        const px = Math.floor(s.player.x - cameraX);
        const hx = Math.floor((px + 12 + ix + 12) / 2);
        const hy = Math.floor(dy - 36 - Math.abs(Math.sin(worldTime * 0.12)) * 5);
        const heartScale = 1 + Math.sin(worldTime * 0.16) * 0.12;
        ctx.save();
        ctx.translate(hx, hy);
        ctx.scale(heartScale, heartScale);
        ctx.font = '900 24px "Courier New", monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = 'rgba(0,0,0,0.45)';
        ctx.fillText('♥', 1.5, 1.5);
        ctx.fillStyle = '#fb7185';
        ctx.fillText('♥', 0, 0);
        ctx.restore();
      }
    }

    // Gekroonde Ghast Koning eindbaas!
    if (fb.started && !fb.defeated) {
      const gx = Math.floor(fb.bossX - cameraX);
      const gy = Math.floor(fb.bossY);
      const gw = fb.bossW;
      const gh = fb.bossH;

      if (gx >= -120 && gx <= logicalWidth + 120) {
        const hitWhite = fb.hitFlash > 0 && Math.floor(fb.hitFlash / 2) % 2 === 0;

        // Rode baas-aura
        ctx.fillStyle = 'rgba(220, 38, 38, 0.25)';
        ctx.fillRect(gx - 6, gy - 6, gw + 12, gh + 12);

        // 5 zwiepende tentakels
        ctx.fillStyle = hitWhite ? '#fef08a' : '#e2e8f0';
        for (let t = 0; t < 5; t++) {
          const sway = Math.sin(worldTime * 0.18 + t * 1.1) * 4;
          ctx.fillRect(gx + 6 + t * 13, gy + gh - 2, 7, 18 + sway);
        }

        // Ghast Koning lijf
        ctx.fillStyle = hitWhite ? '#fecaca' : '#f8fafc';
        ctx.fillRect(gx, gy, gw, gh);
        ctx.strokeStyle = hitWhite ? '#ef4444' : '#94a3b8';
        ctx.lineWidth = 3;
        ctx.strokeRect(gx, gy, gw, gh);

        // Schaduwblokjes
        ctx.fillStyle = hitWhite ? '#fca5a5' : '#e2e8f0';
        ctx.fillRect(gx + 6, gy + 6, 12, 10);
        ctx.fillRect(gx + gw - 18, gy + 8, 12, 8);

        // Gouden & Rode Nether-Kroon bovenop
        ctx.fillStyle = '#facc15';
        ctx.fillRect(gx + 14, gy - 10, gw - 28, 10);
        ctx.fillRect(gx + 14, gy - 18, 7, 8);
        ctx.fillRect(gx + gw / 2 - 4, gy - 20, 8, 10);
        ctx.fillRect(gx + gw - 21, gy - 18, 7, 8);
        ctx.fillStyle = '#dc2626';
        ctx.fillRect(gx + gw / 2 - 3, gy - 8, 6, 6);

        // Boze rode ogen & vurige mond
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

        // Baas label
        ctx.font = '900 11px "Courier New", monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#fde047';
        ctx.fillText('👑 GHAST KONING', gx + gw / 2, gy - 26);
      }
    }
  }

  // 10d. Fireballs (rendered above castle door & characters)
  const playerCx = s.player.x + s.player.w / 2;
  const playerCy = s.player.y + s.player.h / 2;
  s.fireballs.forEach((fb) => {
    const fx = Math.floor(fb.x - cameraX);
    const fy = Math.floor(fb.y);
    if (fb.fromPlayer) {
      ctx.fillStyle = 'rgba(251, 146, 60, 0.45)';
      ctx.fillRect(fx - 11, fy - 11, 22, 22);
      ctx.fillStyle = '#f97316';
      ctx.fillRect(fx - 8, fy - 8, 16, 16);
      ctx.fillStyle = '#fde047';
      ctx.fillRect(fx - 5, fy - 5, 10, 10);
      ctx.fillStyle = '#fef9c3';
      ctx.fillRect(fx - 2, fy - 2, 4, 4);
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
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(fx - 8, fy - 8, 16, 16);
      ctx.fillStyle = '#fde047';
      ctx.fillRect(fx - 4, fy - 4, 8, 8);
    }
  });

  // 11. Particles, Floating Texts & Confetti
  s.particles.forEach((p) => {
    ctx.fillStyle = p.color;
    ctx.fillRect(Math.floor(p.x - cameraX), Math.floor(p.y), p.size, p.size);
  });

  s.floatingTexts.forEach((ft) => {
    const fx = Math.floor(ft.x - cameraX);
    const fy = Math.floor(ft.y);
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
    const iy = Math.floor(ic.isaY);
    if (ix >= -140 && ix <= logicalWidth + 140) {
      const happyHop =
        ic.phase === 'reunion'
          ? -Math.abs(Math.sin(worldTime * 0.2)) * 5
          : ic.phase === 'waiting'
            ? -Math.abs(Math.sin(worldTime * 0.08)) * 2
            : 0;
      const dy = Math.floor(iy + happyHop);

      const badgeW = 40;
      const badgeH = 16;
      const badgeX = ix + 12 - badgeW / 2;
      const badgeY =
        ic.phase === 'abduct' ? dy + 34 : dy - 24;
      ctx.fillStyle = 'rgba(17, 24, 39, 0.94)';
      ctx.fillRect(badgeX, badgeY, badgeW, badgeH);
      ctx.strokeStyle = '#f472b6';
      ctx.lineWidth = 2;
      ctx.strokeRect(badgeX, badgeY, badgeW, badgeH);
      ctx.fillStyle = '#fde047';
      ctx.font = '900 11px "Courier New", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('Isa', ix + 12, badgeY + 12);

      if (ic.speechText) {
        ctx.font = 'bold 12px "Courier New", monospace';
        const textW = Math.max(125, ctx.measureText(ic.speechText).width + 22);
        const bx = Math.min(
          logicalWidth - textW - 10,
          Math.max(10, ix + 12 - textW / 2),
        );
        const ghastClearY = ic.ghastVisible
          ? Math.floor(ic.ghastY) - 34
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
    const ix = Math.floor(fb.isaX - cameraX);
    const iy = Math.floor(fb.isaY);
    if (ix >= -140 && ix <= logicalWidth + 140) {
      const rescueHop =
        fb.cutscenePhase === 'rescue'
          ? -Math.abs(Math.sin(worldTime * 0.22)) * 6
          : !fb.cageBroken
            ? Math.sin(worldTime * 0.12) * 1.2
            : 0;
      const dy = Math.floor(iy + rescueHop);

      const badgeW = 40;
      const badgeH = 16;
      const badgeX = ix + 12 - badgeW / 2;
      const badgeY = (fb.cageBroken ? dy : iy - 10) - 22;
      ctx.fillStyle = 'rgba(17, 24, 39, 0.94)';
      ctx.fillRect(badgeX, badgeY, badgeW, badgeH);
      ctx.strokeStyle = '#f472b6';
      ctx.lineWidth = 2;
      ctx.strokeRect(badgeX, badgeY, badgeW, badgeH);
      ctx.fillStyle = '#fde047';
      ctx.font = '900 11px "Courier New", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('Isa', ix + 12, badgeY + 12);

      let isaBox: { x: number; y: number; w: number } | null = null;
      if (fb.speechText) {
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
        let by = Math.max(54, Math.floor(s.player.y) - 60);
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
          px + 12,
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
          '✨ TOM & ISA — VOOR ALTIJD SAMEN ✨',
          logicalWidth / 2,
          by + 25,
        );
        ctx.font = 'bold 12px "Courier New", monospace';
        ctx.fillStyle = '#fbcfe8';
        ctx.fillText(
          '♥ EEN HELDHAFTIGE OVERWINNING ♥',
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
