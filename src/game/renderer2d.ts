import { getPixelTextures } from './textures';
import {
  BlockBounce,
  DiamondItem,
  EnemyEntity,
  FireballEntity,
  FloatingTextEntity,
  GAME_STATE,
  GhastBoss,
  IsaCutscene,
  LEVEL_COLS,
  LEVEL_ROWS,
  LetterItem,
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
  poisonMushrooms: PoisonMushroom[];
  fireballs: FireballEntity[];
  ghastBoss: GhastBoss | null;
  redstoneSystem: RedstoneSystem | null;
  secretPipeSystem: SecretPipeSystem | null;
  threeDButton: ThreeDButton | null;
  return2DPortal: Return2DPortal | null;
  isaCutscene: IsaCutscene | null;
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

  const sunX = logicalWidth - 110;
  if (s.level === 1) {
    ctx.fillStyle = 'rgba(254, 240, 138, 0.35)';
    ctx.fillRect(sunX - 8, 32, 56, 56);
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(sunX, 40, 40, 40);
  } else {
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

  // 3. Level 2 Secrets
  if (s.level === 2) {
    if (s.redstoneSystem) {
      const rs = s.redstoneSystem;
      rs.wireCols.forEach((c) => {
        const wx = Math.floor(c * TILE - cameraX);
        if (wx < -40 || wx > logicalWidth + 40) return;
        ctx.fillStyle = rs.activated ? '#ef4444' : '#7f1d1d';
        ctx.fillRect(wx + 2, 13 * TILE - 4, TILE - 4, 4);
        if (rs.activated) {
          ctx.fillStyle = '#fca5a5';
          ctx.fillRect(wx + 8, 13 * TILE - 5, 16, 2);
        }
      });

      const lx = Math.floor(rs.leverCol * TILE - cameraX);
      const ly = Math.floor(rs.leverRow * TILE);
      if (lx >= -50 && lx <= logicalWidth + 50) {
        ctx.fillStyle = '#52525b';
        ctx.fillRect(lx + 8, ly + 22, 16, 10);
        ctx.fillStyle = '#92400e';
        if (rs.activated) {
          ctx.fillRect(lx + 18, ly + 10, 5, 14);
          ctx.fillStyle = '#ef4444';
          ctx.fillRect(lx + 17, ly + 6, 7, 6);
        } else {
          ctx.fillRect(lx + 9, ly + 10, 5, 14);
          ctx.fillStyle = '#fca5a5';
          ctx.fillRect(lx + 8, ly + 6, 7, 6);
          ctx.font = 'bold 11px "Courier New", monospace';
          ctx.textAlign = 'center';
          ctx.fillStyle = '#fde047';
          ctx.fillText('⚡ REDSTONE', lx + 16, ly - 4);
        }
      }
    }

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

    s.fireballs.forEach((fb) => {
      const fx = Math.floor(fb.x - cameraX);
      const fy = Math.floor(fb.y);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(fx - 8, fy - 8, 16, 16);
      ctx.fillStyle = '#fde047';
      ctx.fillRect(fx - 4, fy - 4, 8, 8);
    });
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

      // Floating "3D" button badge above pedestal (clickable!)
      const signX = bx - 6;
      const signY = Math.floor(by - 34 + bob);
      ctx.fillStyle = '#082f49';
      ctx.fillRect(signX, signY, TILE + 12, 26);
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 3;
      ctx.strokeRect(signX, signY, TILE + 12, 26);
      ctx.fillStyle = '#fde047';
      ctx.font = '900 16px "Courier New", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('3D', bx + TILE / 2, signY + 18);

      // Helper label
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 10px "Courier New", monospace';
      ctx.fillText('LOOP OF KLIK!', bx + TILE / 2, signY - 6);
    }
  }

  // 5b. 2D Terug-Portaal op kolom 104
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
      ctx.font = '900 13px "Courier New", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('2D', px + TILE / 2, py - 9);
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

    ctx.fillStyle = '#ca8a04';
    ctx.fillRect(lx, ly, item.w, item.h);
    ctx.fillStyle = '#fde047';
    ctx.fillRect(lx + 2, ly + 2, item.w - 4, item.h - 4);
    ctx.fillStyle = '#7f1d1d';
    ctx.font = '900 18px "Courier New", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(item.letter, lx + item.w / 2, ly + item.h - 6);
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

  // 8b. Giftige Paddestoelen (middenbaan zichtbaar in 2D)
  s.poisonMushrooms.forEach((m) => {
    if (m.lane !== 0) return;
    const mx = Math.floor(m.col * TILE - cameraX);
    const my = Math.floor(m.row * TILE);
    if (mx < -40 || mx > logicalWidth + 40) return;
    // Steel
    ctx.fillStyle = '#e5e7eb';
    ctx.fillRect(mx + 10, my + 16, 12, 16);
    // Giftige paarse hoed
    ctx.fillStyle = '#9333ea';
    ctx.fillRect(mx + 2, my + 4, 28, 13);
    ctx.fillStyle = '#c026d3';
    ctx.fillRect(mx + 5, my + 1, 22, 6);
    // Gifgroene stippen
    ctx.fillStyle = '#a3e635';
    ctx.fillRect(mx + 6, my + 7, 5, 5);
    ctx.fillRect(mx + 19, my + 6, 5, 5);
    ctx.fillRect(mx + 13, my + 3, 5, 4);
  });

  // 9. Enemies
  s.enemies.forEach((en) => {
    if (!en.alive && en.squishedTimer <= 0) return;
    const ex = Math.floor(en.x - cameraX);
    if (ex < -40 || ex > logicalWidth + 40) return;

    if (en.type === 'creeper') {
      if (!en.alive) {
        ctx.fillStyle = '#15803d';
        ctx.fillRect(ex, en.y + 20, 28, 10);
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

  // 10. Player
  if (s.state !== GAME_STATE.VICTORY) {
    const p = s.player;
    if (!(p.invulnTimer > 0 && Math.floor(p.invulnTimer / 4) % 2 === 0)) {
      const px = Math.floor(p.x - cameraX);
      const py = Math.floor(p.y);

      if (p.slimeBoostTimer > 0) {
        ctx.fillStyle = 'rgba(74, 222, 128, 0.35)';
        ctx.fillRect(px - 3, py - 3, p.w + 6, p.h + 6);
      }

      const swing = p.onGround ? Math.sin(p.walkFrame) * 3 : 3;

      ctx.fillStyle = '#1d4ed8';
      ctx.fillRect(px + 5, py + 20 + swing, 6, 10 - swing);
      ctx.fillRect(px + 13, py + 20 - swing, 6, 10 + swing);

      ctx.fillStyle = p.poweredUp ? '#facc15' : '#dc2626';
      ctx.fillRect(px + 4, py + 11, 16, 10);

      ctx.fillStyle = p.poweredUp ? '#ca8a04' : '#2563eb';
      ctx.fillRect(px + 6, py + 11, 3, 9);
      ctx.fillRect(px + 15, py + 11, 3, 9);

      ctx.fillStyle = '#f5cba7';
      ctx.fillRect(px + 1, py + 12 - swing * 0.5, 3, 8);
      ctx.fillRect(px + 20, py + 12 + swing * 0.5, 3, 8);

      ctx.fillStyle = '#f5cba7';
      ctx.fillRect(px + 5, py + 2, 14, 10);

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

      ctx.fillStyle = '#dc2626';
      ctx.fillRect(px + 4, py - 1, 16, 4);
      if (p.facing === 1) {
        ctx.fillRect(px + 12, py + 1, 10, 2);
        ctx.fillStyle = '#111827';
        ctx.fillRect(px + 14, py + 5, 2, 2);
        ctx.fillStyle = '#78350f';
        ctx.fillRect(px + 13, py + 8, 5, 2);
      } else {
        ctx.fillRect(px + 2, py + 1, 10, 2);
        ctx.fillStyle = '#111827';
        ctx.fillRect(px + 8, py + 5, 2, 2);
        ctx.fillStyle = '#78350f';
        ctx.fillRect(px + 6, py + 8, 5, 2);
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

      // Altijd duidelijke aanwijzing / naamplaatje: "Isa"
      const badgeW = 38;
      const badgeH = 16;
      const badgeX = ix + 12 - badgeW / 2;
      const badgeY = dy - 24;
      ctx.fillStyle = 'rgba(17, 24, 39, 0.9)';
      ctx.fillRect(badgeX, badgeY, badgeW, badgeH);
      ctx.strokeStyle = '#f472b6';
      ctx.lineWidth = 2;
      ctx.strokeRect(badgeX, badgeY, badgeW, badgeH);
      ctx.fillStyle = '#fde047';
      ctx.font = '900 11px "Courier New", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('Isa', ix + 12, badgeY + 12);

      // Tekstballon tijdens de eindscène
      if (ic.speechText) {
        ctx.font = 'bold 12px "Courier New", monospace';
        const textW = Math.max(120, ctx.measureText(ic.speechText).width + 20);
        const bx = Math.min(
          logicalWidth - textW - 10,
          Math.max(10, ix + 12 - textW / 2),
        );
        const by = badgeY - 32;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(bx, by, textW, 24);
        ctx.strokeStyle = ic.isaMood === 'shocked' ? '#dc2626' : '#ec4899';
        ctx.lineWidth = 3;
        ctx.strokeRect(bx, by, textW, 24);
        ctx.fillStyle = ic.isaMood === 'shocked' ? '#991b1b' : '#831843';
        ctx.textAlign = 'center';
        ctx.fillText(ic.speechText, bx + textW / 2, by + 16);
      }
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

  ctx.restore();
}
