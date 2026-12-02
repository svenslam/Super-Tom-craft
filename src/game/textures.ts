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
      c.fillStyle = '#dc2626';
      c.fillRect(0, 0, 16, 16);
      c.fillStyle = '#991b1b';
      c.fillRect(0, 4, 16, 1);
      c.fillRect(0, 15, 16, 1);
      c.fillStyle = '#facc15';
      c.fillRect(0, 0, 16, 1);
      c.fillRect(0, 0, 1, 16);
      c.fillRect(15, 0, 1, 16);
      c.fillStyle = '#fde047';
      c.fillRect(7, 0, 2, 16);
      c.fillRect(0, 7, 16, 2);
      c.fillStyle = '#fef08a';
      c.fillRect(4, 1, 3, 2);
      c.fillRect(9, 1, 3, 2);
      c.fillStyle = '#ffffff';
      c.fillRect(6, 6, 4, 4);
      c.fillStyle = '#dc2626';
      c.fillRect(7, 7, 2, 2);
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
      c.font = '900 28px "Courier New", monospace';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText('3D', 32, 34);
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
      c.font = '900 28px "Courier New", monospace';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText('2D', 32, 34);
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
