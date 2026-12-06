import { GameTheme } from './types';

function createPixelTexture(
  size: number,
  drawFn: (c: CanvasRenderingContext2D) => void,
): HTMLCanvasElement {
  const off = document.createElement('canvas');
  off.width = size;
  off.height = size;
  const octx = off.getContext('2d')!;
  octx.imageSmoothingEnabled = false;
  drawFn(octx);
  return off;
}

function drawLegoBrickBase(
  c: CanvasRenderingContext2D,
  mainColor: string,
  highlightColor: string,
  shadowColor: string,
  seamColor: string,
  studTopColor?: string,
) {
  c.fillStyle = mainColor;
  c.fillRect(0, 0, 32, 32);

  // Horizontal & staggered brick seams (2 stacked 2x2 / 1x2 plates)
  c.fillStyle = seamColor;
  c.fillRect(0, 15, 32, 2);
  c.fillRect(0, 30, 32, 2);
  c.fillRect(15, 0, 2, 16);
  c.fillRect(7, 16, 2, 16);
  c.fillRect(23, 16, 2, 16);

  // Glossy ABS plastic top highlights per brick
  c.fillStyle = highlightColor;
  c.fillRect(1, 1, 13, 2);
  c.fillRect(18, 1, 13, 2);
  c.fillRect(1, 18, 5, 2);
  c.fillRect(10, 18, 12, 2);
  c.fillRect(26, 18, 5, 2);

  // Bottom shadow bevel
  c.fillStyle = shadowColor;
  c.fillRect(0, 13, 32, 2);
  c.fillRect(0, 28, 32, 2);

  // Classic top stud strip silhouette baked onto front face
  if (studTopColor) {
    c.fillStyle = studTopColor;
    c.fillRect(4, 3, 8, 3);
    c.fillRect(20, 3, 8, 3);
    c.fillStyle = highlightColor;
    c.fillRect(5, 3, 4, 1);
    c.fillRect(21, 3, 4, 1);
  }
}

export interface PixelTextureSet {
  grass: HTMLCanvasElement;
  dirt: HTMLCanvasElement;
  stone: HTMLCanvasElement;
  planks: HTMLCanvasElement;
  question: HTMLCanvasElement;
  emptyBlock: HTMLCanvasElement;
  tnt: HTMLCanvasElement;
  pipeTop: HTMLCanvasElement;
  pipeBody: HTMLCanvasElement;
  obsidian: HTMLCanvasElement;
  letterChest: HTMLCanvasElement;
  slimeBlock: HTMLCanvasElement;
  mineableRock: HTMLCanvasElement;
  netherrack: HTMLCanvasElement;
  netherBrick: HTMLCanvasElement;
  redstoneBlock: HTMLCanvasElement;
  superTnt: HTMLCanvasElement;
  goldBrick: HTMLCanvasElement;
  button3DSign: HTMLCanvasElement;
  portal2DSign: HTMLCanvasElement;
  creeperFace: HTMLCanvasElement;
}

let cachedTextures: PixelTextureSet | null = null;
let cachedLegoTextures: PixelTextureSet | null = null;

export function getThemeTextures(theme: GameTheme): PixelTextureSet {
  return theme === 'lego' ? getLegoTextures() : getPixelTextures();
}

export function getLegoTextures(): PixelTextureSet {
  if (cachedLegoTextures) return cachedLegoTextures;

  cachedLegoTextures = {
    grass: createPixelTexture(32, (c) => {
      // LEGO Reddish-Brown brick base with Bright Green LEGO top plate + visible studs
      drawLegoBrickBase(c, '#8b4513', '#b5652d', '#5e2c0a', '#421d06');
      c.fillStyle = '#16a34a';
      c.fillRect(0, 0, 32, 10);
      c.fillStyle = '#4ade80';
      c.fillRect(1, 1, 30, 2);
      c.fillStyle = '#15803d';
      c.fillRect(0, 8, 32, 2);
      // Stud highlights on the green plate
      c.fillStyle = '#22c55e';
      c.fillRect(4, 3, 8, 4);
      c.fillRect(20, 3, 8, 4);
      c.fillStyle = '#86efac';
      c.fillRect(5, 3, 4, 2);
      c.fillRect(21, 3, 4, 2);
    }),

    dirt: createPixelTexture(32, (c) => {
      drawLegoBrickBase(c, '#8b4513', '#b5652d', '#5e2c0a', '#421d06', '#9e521b');
    }),

    stone: createPixelTexture(32, (c) => {
      // Classic LEGO Light Bluish Gray bricks
      drawLegoBrickBase(c, '#94a3b8', '#e2e8f0', '#64748b', '#475569', '#cbd5e1');
    }),

    planks: createPixelTexture(32, (c) => {
      // Warm LEGO Tan / Medium Nougat bricks
      drawLegoBrickBase(c, '#d99b52', '#f3c68a', '#b07430', '#7c4d19', '#e6b16e');
    }),

    question: createPixelTexture(32, (c) => {
      // Bright LEGO Yellow 2x2 brick with printed ? tile
      c.fillStyle = '#facc15';
      c.fillRect(0, 0, 32, 32);
      c.fillStyle = '#fef08a';
      c.fillRect(2, 2, 28, 3);
      c.fillRect(2, 2, 3, 28);
      c.fillStyle = '#ca8a04';
      c.fillRect(0, 29, 32, 3);
      c.fillRect(29, 0, 3, 32);
      // Inner LEGO red/white tile frame
      c.fillStyle = '#dc2626';
      c.fillRect(5, 5, 22, 22);
      c.fillStyle = '#facc15';
      c.fillRect(7, 7, 18, 18);
      // Bold ? mark
      c.fillStyle = '#7f1d1d';
      c.fillRect(12, 10, 9, 3);
      c.fillRect(18, 12, 3, 4);
      c.fillRect(14, 15, 5, 3);
      c.fillRect(14, 20, 3, 3);
      c.fillStyle = '#ffffff';
      c.fillRect(11, 9, 9, 3);
      c.fillRect(17, 11, 3, 4);
      c.fillRect(13, 14, 5, 3);
      c.fillRect(13, 19, 3, 3);
    }),

    emptyBlock: createPixelTexture(32, (c) => {
      drawLegoBrickBase(c, '#64748b', '#94a3b8', '#475569', '#334155', '#7b8ba1');
    }),

    tnt: createPixelTexture(32, (c) => {
      c.fillStyle = '#dc2626';
      c.fillRect(0, 0, 32, 32);
      c.fillStyle = '#fca5a5';
      c.fillRect(1, 1, 30, 2);
      c.fillStyle = '#991b1b';
      c.fillRect(0, 29, 32, 3);
      c.fillRect(15, 0, 2, 32);
      // White printed 1x4 LEGO TNT tile
      c.fillStyle = '#ffffff';
      c.fillRect(2, 10, 28, 12);
      c.fillStyle = '#cbd5e1';
      c.fillRect(2, 20, 28, 2);
      c.fillStyle = '#111827';
      c.fillRect(4, 12, 6, 2);
      c.fillRect(6, 14, 2, 5);
      c.fillRect(12, 12, 2, 7);
      c.fillRect(14, 14, 2, 2);
      c.fillRect(16, 16, 2, 3);
      c.fillRect(18, 12, 2, 7);
      c.fillRect(22, 12, 6, 2);
      c.fillRect(24, 14, 2, 5);
    }),

    pipeTop: createPixelTexture(32, (c) => {
      c.fillStyle = '#16a34a';
      c.fillRect(0, 0, 32, 32);
      c.fillStyle = '#4ade80';
      c.fillRect(4, 2, 7, 28);
      c.fillStyle = '#bbf7d0';
      c.fillRect(6, 2, 2, 28);
      c.fillStyle = '#14532d';
      c.fillRect(24, 2, 6, 28);
      c.fillRect(0, 0, 32, 2);
      c.fillRect(0, 29, 32, 3);
    }),

    pipeBody: createPixelTexture(32, (c) => {
      c.fillStyle = '#16a34a';
      c.fillRect(2, 0, 28, 32);
      c.fillStyle = '#4ade80';
      c.fillRect(6, 0, 6, 32);
      c.fillStyle = '#bbf7d0';
      c.fillRect(8, 0, 2, 32);
      c.fillStyle = '#14532d';
      c.fillRect(22, 0, 6, 32);
      // Plastic ring joints
      c.fillStyle = '#15803d';
      c.fillRect(2, 15, 28, 2);
    }),

    obsidian: createPixelTexture(32, (c) => {
      drawLegoBrickBase(c, '#1e1b4b', '#4338ca', '#0f172a', '#020617', '#312e81');
    }),

    letterChest: createPixelTexture(32, (c) => {
      // Golden LEGO Mystery Chest brick with stud lock clasp
      c.fillStyle = '#92400e';
      c.fillRect(0, 0, 32, 32);
      c.fillStyle = '#d97706';
      c.fillRect(2, 2, 28, 28);
      c.fillStyle = '#facc15';
      c.fillRect(0, 0, 32, 3);
      c.fillRect(0, 29, 32, 3);
      c.fillRect(0, 0, 3, 32);
      c.fillRect(29, 0, 3, 32);
      c.fillStyle = '#451a03';
      c.fillRect(2, 11, 28, 3);
      c.fillStyle = '#fde047';
      c.fillRect(12, 9, 8, 8);
      c.fillStyle = '#fef9c3';
      c.fillRect(14, 11, 4, 3);
      c.fillStyle = '#1e293b';
      c.fillRect(15, 14, 2, 2);
    }),

    slimeBlock: createPixelTexture(32, (c) => {
      // Trans-Neon-Green LEGO gel brick with inner tube circles
      c.fillStyle = '#4ade80';
      c.fillRect(0, 0, 32, 32);
      c.fillStyle = '#22c55e';
      c.fillRect(2, 2, 28, 28);
      c.fillStyle = '#bbf7d0';
      c.fillRect(4, 4, 8, 3);
      c.fillRect(4, 4, 3, 8);
      c.fillStyle = '#15803d';
      c.fillRect(9, 9, 14, 14);
      c.fillStyle = '#4ade80';
      c.fillRect(12, 12, 8, 8);
    }),

    mineableRock: createPixelTexture(32, (c) => {
      drawLegoBrickBase(c, '#475569', '#94a3b8', '#1e293b', '#0f172a');
      // Embedded transparent-blue LEGO crystal studs!
      c.fillStyle = '#0284c7';
      c.fillRect(4, 5, 7, 7);
      c.fillRect(20, 18, 7, 7);
      c.fillStyle = '#38bdf8';
      c.fillRect(5, 6, 5, 5);
      c.fillRect(21, 19, 5, 5);
      c.fillStyle = '#e0f2fe';
      c.fillRect(6, 7, 2, 2);
      c.fillRect(22, 20, 2, 2);
    }),

    netherrack: createPixelTexture(32, (c) => {
      drawLegoBrickBase(c, '#991b1b', '#ef4444', '#450a0a', '#2a0404');
      c.fillStyle = '#f59e0b';
      c.fillRect(0, 0, 32, 8);
      c.fillStyle = '#fde047';
      c.fillRect(4, 2, 8, 4);
      c.fillRect(20, 2, 8, 4);
    }),

    netherBrick: createPixelTexture(32, (c) => {
      drawLegoBrickBase(c, '#581c2b', '#9f1239', '#310a14', '#180308', '#7f1d32');
    }),

    redstoneBlock: createPixelTexture(32, (c) => {
      // Glowing Electric-Blue Energy LEGO Brick (Blauwe gloed!)
      c.fillStyle = '#0369a1';
      c.fillRect(0, 0, 32, 32);
      c.fillStyle = '#0ea5e9';
      c.fillRect(3, 3, 26, 26);
      c.fillStyle = '#7dd3fc';
      c.fillRect(6, 6, 8, 8);
      c.fillRect(18, 6, 8, 8);
      c.fillRect(6, 18, 8, 8);
      c.fillRect(18, 18, 8, 8);
      c.fillStyle = '#ffffff';
      c.fillRect(8, 8, 3, 3);
      c.fillRect(20, 8, 3, 3);
      c.fillRect(8, 20, 3, 3);
      c.fillRect(20, 20, 3, 3);
    }),

    superTnt: createPixelTexture(32, (c) => {
      c.fillStyle = '#dc2626';
      c.fillRect(0, 0, 32, 32);
      c.fillStyle = '#facc15';
      c.fillRect(0, 0, 32, 4);
      c.fillRect(0, 28, 32, 4);
      c.fillRect(0, 9, 32, 14);
      c.fillStyle = '#111827';
      c.fillRect(4, 12, 6, 2);
      c.fillRect(6, 14, 2, 6);
      c.fillRect(12, 12, 2, 8);
      c.fillRect(14, 14, 2, 2);
      c.fillRect(16, 16, 2, 4);
      c.fillRect(18, 12, 2, 8);
      c.fillRect(22, 12, 6, 2);
      c.fillRect(24, 14, 2, 6);
    }),

    goldBrick: createPixelTexture(32, (c) => {
      drawLegoBrickBase(c, '#eab308', '#fef9c3', '#a16207', '#713f12', '#fde047');
    }),

    button3DSign: createPixelTexture(64, (c) => {
      c.fillStyle = '#1d4ed8';
      c.fillRect(0, 0, 64, 64);
      c.fillStyle = '#facc15';
      c.fillRect(4, 4, 56, 56);
      c.fillStyle = '#1e3a8a';
      c.fillRect(10, 10, 44, 44);
      c.fillStyle = '#fde047';
      c.font = '900 32px "Courier New", monospace';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText('?', 32, 34);
    }),

    portal2DSign: createPixelTexture(64, (c) => {
      c.fillStyle = '#15803d';
      c.fillRect(0, 0, 64, 64);
      c.fillStyle = '#4ade80';
      c.fillRect(6, 6, 52, 52);
      c.fillStyle = '#052e16';
      c.fillRect(10, 10, 44, 44);
      c.fillStyle = '#ffffff';
      c.font = '900 30px "Courier New", monospace';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText('➔', 32, 34);
    }),

    creeperFace: createPixelTexture(32, (c) => {
      c.fillStyle = '#22c55e';
      c.fillRect(0, 0, 32, 32);
      c.fillStyle = '#4ade80';
      c.fillRect(2, 2, 28, 3);
      c.fillStyle = '#15803d';
      c.fillRect(0, 28, 32, 4);
      // Printed LEGO Creeper face
      c.fillStyle = '#052e16';
      c.fillRect(5, 7, 7, 7);
      c.fillRect(20, 7, 7, 7);
      c.fillRect(12, 14, 8, 6);
      c.fillRect(9, 18, 14, 9);
      c.fillStyle = '#22c55e';
      c.fillRect(13, 23, 6, 4);
    }),
  };

  return cachedLegoTextures;
}

export function getPixelTextures(): PixelTextureSet {
  if (cachedTextures) return cachedTextures;

  cachedTextures = {
    grass: createPixelTexture(16, (c) => {
      c.fillStyle = '#79553a';
      c.fillRect(0, 0, 16, 16);
      c.fillStyle = '#593d29';
      c.fillRect(2, 6, 3, 2);
      c.fillRect(10, 8, 3, 3);
      c.fillRect(5, 12, 4, 2);
      c.fillStyle = '#9c6f4d';
      c.fillRect(7, 5, 2, 2);
      c.fillRect(1, 11, 2, 2);
      c.fillStyle = '#5aa832';
      c.fillRect(0, 0, 16, 4);
      c.fillStyle = '#438522';
      c.fillRect(0, 4, 3, 2);
      c.fillRect(5, 4, 4, 3);
      c.fillRect(11, 4, 5, 2);
      c.fillStyle = '#76c945';
      c.fillRect(1, 1, 4, 1);
      c.fillRect(8, 1, 5, 1);
    }),

    dirt: createPixelTexture(16, (c) => {
      c.fillStyle = '#79553a';
      c.fillRect(0, 0, 16, 16);
      c.fillStyle = '#593d29';
      c.fillRect(1, 2, 3, 3);
      c.fillRect(9, 1, 4, 2);
      c.fillRect(5, 8, 3, 3);
      c.fillRect(12, 11, 3, 3);
      c.fillStyle = '#9c6f4d';
      c.fillRect(6, 3, 2, 2);
      c.fillRect(2, 11, 3, 2);
      c.fillRect(11, 6, 2, 2);
    }),

    stone: createPixelTexture(16, (c) => {
      c.fillStyle = '#7d7d7d';
      c.fillRect(0, 0, 16, 16);
      c.fillStyle = '#636363';
      c.fillRect(0, 0, 16, 1);
      c.fillRect(0, 8, 16, 1);
      c.fillRect(2, 3, 5, 2);
      c.fillRect(9, 11, 5, 2);
      c.fillStyle = '#999999';
      c.fillRect(1, 1, 6, 1);
      c.fillRect(8, 9, 7, 1);
    }),

    planks: createPixelTexture(16, (c) => {
      c.fillStyle = '#b8945f';
      c.fillRect(0, 0, 16, 16);
      c.fillStyle = '#8c6d3f';
      c.fillRect(0, 3, 16, 1);
      c.fillRect(0, 7, 16, 1);
      c.fillRect(0, 11, 16, 1);
      c.fillRect(0, 15, 16, 1);
      c.fillRect(7, 0, 1, 4);
      c.fillRect(13, 4, 1, 4);
      c.fillRect(4, 8, 1, 4);
      c.fillRect(11, 12, 1, 4);
      c.fillStyle = '#cfa972';
      c.fillRect(1, 1, 5, 1);
      c.fillRect(2, 5, 9, 1);
    }),

    question: createPixelTexture(16, (c) => {
      c.fillStyle = '#f59e0b';
      c.fillRect(0, 0, 16, 16);
      c.fillStyle = '#b45309';
      c.fillRect(0, 0, 16, 1);
      c.fillRect(0, 15, 16, 1);
      c.fillRect(0, 0, 1, 16);
      c.fillRect(15, 0, 1, 16);
      c.fillStyle = '#fef08a';
      c.fillRect(1, 1, 14, 1);
      c.fillRect(1, 1, 1, 14);
      c.fillStyle = '#78350f';
      c.fillRect(2, 2, 1, 1);
      c.fillRect(13, 2, 1, 1);
      c.fillRect(2, 13, 1, 1);
      c.fillRect(13, 13, 1, 1);
      c.fillStyle = '#78350f';
      c.fillRect(6, 4, 5, 2);
      c.fillRect(9, 6, 2, 2);
      c.fillRect(7, 8, 3, 2);
      c.fillRect(7, 11, 2, 2);
      c.fillStyle = '#ffffff';
      c.fillRect(5, 3, 5, 2);
      c.fillRect(8, 5, 2, 2);
      c.fillRect(6, 7, 3, 2);
      c.fillRect(6, 10, 2, 2);
    }),

    emptyBlock: createPixelTexture(16, (c) => {
      c.fillStyle = '#6b5b4b';
      c.fillRect(0, 0, 16, 16);
      c.fillStyle = '#4a3f35';
      c.fillRect(0, 0, 16, 1);
      c.fillRect(0, 15, 16, 1);
      c.fillRect(0, 0, 1, 16);
      c.fillRect(15, 0, 1, 16);
      c.fillRect(2, 2, 1, 1);
      c.fillRect(13, 2, 1, 1);
      c.fillRect(2, 13, 1, 1);
      c.fillRect(13, 13, 1, 1);
    }),

    tnt: createPixelTexture(16, (c) => {
      c.fillStyle = '#dc2626';
      c.fillRect(0, 0, 16, 16);
      c.fillStyle = '#991b1b';
      c.fillRect(3, 0, 2, 16);
      c.fillRect(11, 0, 2, 16);
      c.fillStyle = '#f8fafc';
      c.fillRect(0, 5, 16, 6);
      c.fillStyle = '#111827';
      c.fillRect(2, 6, 3, 1);
      c.fillRect(3, 7, 1, 3);
      c.fillRect(6, 6, 1, 4);
      c.fillRect(7, 7, 1, 1);
      c.fillRect(8, 8, 1, 1);
      c.fillRect(9, 6, 1, 4);
      c.fillRect(11, 6, 3, 1);
      c.fillRect(12, 7, 1, 3);
    }),

    pipeTop: createPixelTexture(16, (c) => {
      c.fillStyle = '#15803d';
      c.fillRect(0, 0, 16, 16);
      c.fillStyle = '#22c55e';
      c.fillRect(2, 1, 4, 14);
      c.fillStyle = '#86efac';
      c.fillRect(3, 1, 1, 14);
      c.fillStyle = '#14532d';
      c.fillRect(12, 1, 3, 14);
      c.fillRect(0, 0, 16, 1);
      c.fillRect(0, 15, 16, 1);
    }),

    pipeBody: createPixelTexture(16, (c) => {
      c.fillStyle = '#15803d';
      c.fillRect(1, 0, 14, 16);
      c.fillStyle = '#22c55e';
      c.fillRect(3, 0, 3, 16);
      c.fillStyle = '#86efac';
      c.fillRect(4, 0, 1, 16);
      c.fillStyle = '#14532d';
      c.fillRect(11, 0, 3, 16);
    }),

    obsidian: createPixelTexture(16, (c) => {
      c.fillStyle = '#1e162b';
      c.fillRect(0, 0, 16, 16);
      c.fillStyle = '#3b2854';
      c.fillRect(2, 2, 4, 3);
      c.fillRect(9, 8, 5, 4);
      c.fillStyle = '#583c7d';
      c.fillRect(3, 3, 2, 1);
      c.fillRect(10, 9, 2, 2);
    }),

    letterChest: createPixelTexture(16, (c) => {
      // Classic Minecraft Mystery Chest with golden trim & silver clasp
      c.fillStyle = '#78350f';
      c.fillRect(0, 0, 16, 16);
      c.fillStyle = '#b45309';
      c.fillRect(1, 1, 14, 14);
      c.fillStyle = '#eab308';
      c.fillRect(0, 0, 16, 2);
      c.fillRect(0, 14, 16, 2);
      c.fillRect(0, 0, 2, 16);
      c.fillRect(14, 0, 2, 16);
      c.fillStyle = '#451a03';
      c.fillRect(1, 5, 14, 2);
      c.fillStyle = '#fde047';
      c.fillRect(6, 4, 4, 4);
      c.fillStyle = '#fef9c3';
      c.fillRect(7, 5, 2, 2);
    }),

    slimeBlock: createPixelTexture(16, (c) => {
      c.fillStyle = '#4ade80';
      c.fillRect(0, 0, 16, 16);
      c.fillStyle = '#22c55e';
      c.fillRect(1, 1, 14, 14);
      c.fillStyle = '#15803d';
      c.fillRect(4, 4, 8, 8);
      c.fillStyle = '#bbf7d0';
      c.fillRect(2, 2, 4, 2);
      c.fillRect(2, 2, 2, 4);
      c.fillRect(10, 11, 3, 2);
    }),

    mineableRock: createPixelTexture(16, (c) => {
      c.fillStyle = '#52525b';
      c.fillRect(0, 0, 16, 16);
      c.fillStyle = '#3f3f46';
      c.fillRect(0, 0, 16, 1);
      c.fillRect(0, 15, 16, 1);
      c.fillRect(0, 0, 1, 16);
      c.fillRect(15, 0, 1, 16);
      c.fillStyle = '#27272a';
      c.fillRect(3, 2, 4, 2);
      c.fillRect(5, 4, 2, 3);
      c.fillRect(10, 9, 4, 2);
      c.fillRect(8, 11, 2, 3);
      c.fillStyle = '#38bdf8';
      c.fillRect(2, 8, 3, 3);
      c.fillRect(10, 3, 3, 3);
      c.fillRect(6, 12, 3, 2);
      c.fillStyle = '#e0f2fe';
      c.fillRect(3, 9, 1, 1);
      c.fillRect(11, 4, 1, 1);
    }),

    netherrack: createPixelTexture(16, (c) => {
      c.fillStyle = '#7f1d1d';
      c.fillRect(0, 0, 16, 16);
      c.fillStyle = '#450a0a';
      c.fillRect(2, 3, 3, 3);
      c.fillRect(9, 2, 4, 2);
      c.fillRect(5, 9, 4, 3);
      c.fillRect(11, 11, 3, 3);
      c.fillStyle = '#eab308';
      c.fillRect(0, 0, 16, 3);
      c.fillStyle = '#fde047';
      c.fillRect(2, 1, 4, 1);
      c.fillRect(10, 1, 5, 1);
    }),

    netherBrick: createPixelTexture(16, (c) => {
      c.fillStyle = '#4c0519';
      c.fillRect(0, 0, 16, 16);
      c.fillStyle = '#1f040b';
      c.fillRect(0, 3, 16, 1);
      c.fillRect(0, 7, 16, 1);
      c.fillRect(0, 11, 16, 1);
      c.fillRect(0, 15, 16, 1);
      c.fillRect(6, 0, 1, 4);
      c.fillRect(12, 4, 1, 4);
      c.fillRect(3, 8, 1, 4);
      c.fillRect(10, 12, 1, 4);
    }),

    redstoneBlock: createPixelTexture(16, (c) => {
      c.fillStyle = '#991b1b';
      c.fillRect(0, 0, 16, 16);
      c.fillStyle = '#ef4444';
      c.fillRect(2, 2, 12, 12);
      c.fillStyle = '#fca5a5';
      c.fillRect(4, 4, 8, 8);
      c.fillStyle = '#ffffff';
      c.fillRect(6, 6, 4, 4);
    }),

    superTnt: createPixelTexture(16, (c) => {
      c.fillStyle = '#991b1b';
      c.fillRect(0, 0, 16, 16);
      c.fillStyle = '#facc15';
      c.fillRect(0, 0, 16, 2);
      c.fillRect(0, 14, 16, 2);
      c.fillRect(0, 4, 16, 8);
      c.fillStyle = '#7f1d1d';
      c.fillRect(2, 6, 3, 1);
      c.fillRect(3, 7, 1, 3);
      c.fillRect(6, 6, 1, 4);
      c.fillRect(7, 7, 1, 1);
      c.fillRect(8, 8, 1, 1);
      c.fillRect(9, 6, 1, 4);
      c.fillRect(11, 6, 3, 1);
      c.fillRect(12, 7, 1, 3);
    }),

    goldBrick: createPixelTexture(16, (c) => {
      c.fillStyle = '#ca8a04';
      c.fillRect(0, 0, 16, 16);
      c.fillStyle = '#fde047';
      c.fillRect(1, 1, 14, 6);
      c.fillRect(1, 9, 6, 6);
      c.fillRect(9, 9, 6, 6);
      c.fillStyle = '#fef9c3';
      c.fillRect(2, 2, 4, 2);
      c.fillRect(10, 10, 3, 2);
    }),

    button3DSign: createPixelTexture(64, (c) => {
      c.fillStyle = '#0f172a';
      c.fillRect(0, 0, 64, 64);
      c.fillStyle = '#0284c7';
      c.fillRect(4, 4, 56, 56);
      c.fillStyle = '#38bdf8';
      c.fillRect(6, 6, 52, 52);
      c.fillStyle = '#082f49';
      c.fillRect(10, 10, 44, 44);
      c.fillStyle = '#fde047';
      c.font = '900 32px "Courier New", monospace';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText('?', 32, 34);
    }),

    portal2DSign: createPixelTexture(64, (c) => {
      c.fillStyle = '#052e16';
      c.fillRect(0, 0, 64, 64);
      c.fillStyle = '#16a34a';
      c.fillRect(4, 4, 56, 56);
      c.fillStyle = '#4ade80';
      c.fillRect(6, 6, 52, 52);
      c.fillStyle = '#052e16';
      c.fillRect(10, 10, 44, 44);
      c.fillStyle = '#ffffff';
      c.font = '900 30px "Courier New", monospace';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText('➔', 32, 34);
    }),

    creeperFace: createPixelTexture(16, (c) => {
      c.fillStyle = '#4ade80';
      c.fillRect(0, 0, 16, 16);
      c.fillStyle = '#22c55e';
      c.fillRect(1, 1, 3, 3);
      c.fillRect(11, 2, 4, 2);
      c.fillRect(2, 12, 3, 3);
      c.fillStyle = '#052e16';
      c.fillRect(2, 3, 4, 4);
      c.fillRect(10, 3, 4, 4);
      c.fillRect(6, 7, 4, 3);
      c.fillRect(4, 9, 8, 5);
      c.fillStyle = '#4ade80';
      c.fillRect(6, 12, 4, 2);
    }),
  };

  return cachedTextures;
}
