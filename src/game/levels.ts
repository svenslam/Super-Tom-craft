import {
  BUTTON_3D_COL,
  BUTTON_3D_ROW,
  DiamondItem,
  EnemyEntity,
  GhastBoss,
  LEVEL_COLS,
  LEVEL_ROWS,
  LetterItem,
  LetterKey,
  PORTAL_2D_COL,
  PickaxeItem,
  RedstoneSystem,
  Return2DPortal,
  SecretPipeSystem,
  SlimeballItem,
  TILE,
  ThreeDButton,
} from './types';

export interface BuiltLevel {
  grid: number[][];
  letterBlockMap: Record<string, LetterKey>;
  initialLetterItems: LetterItem[];
  diamonds: DiamondItem[];
  slimeballs: SlimeballItem[];
  pickaxeItems: PickaxeItem[];
  enemies: EnemyEntity[];
  redstoneSystem: RedstoneSystem | null;
  secretPipeSystem: SecretPipeSystem | null;
  ghastBoss: GhastBoss | null;
  threeDButton: ThreeDButton | null;
  return2DPortal: Return2DPortal | null;
}

let nextEnemyId = 1;

export function createEnemy(
  type: 'creeper' | 'slime',
  x: number,
  y: number,
): EnemyEntity {
  return {
    id: nextEnemyId++,
    type,
    x,
    y,
    z: 0,
    w: 28,
    h: type === 'slime' ? 24 : 30,
    vx: type === 'slime' ? -1.15 : -1.35,
    vy: 0,
    alive: true,
    squishedTimer: 0,
    animTimer: Math.random() * 10,
    hopTimer: Math.floor(Math.random() * 40),
  };
}

export function buildLevelData(levelNum: number): BuiltLevel {
  const grid: number[][] = Array.from({ length: LEVEL_ROWS }, () =>
    Array(LEVEL_COLS).fill(0),
  );
  const letterBlockMap: Record<string, LetterKey> = {};
  const initialLetterItems: LetterItem[] = [];
  const diamonds: DiamondItem[] = [];
  const slimeballs: SlimeballItem[] = [];
  const pickaxeItems: PickaxeItem[] = [];
  const enemies: EnemyEntity[] = [];
  let redstoneSystem: RedstoneSystem | null = null;
  let secretPipeSystem: SecretPipeSystem | null = null;
  let ghastBoss: GhastBoss | null = null;
  let threeDButton: ThreeDButton | null = null;
  let return2DPortal: Return2DPortal | null = null;

  const pits =
    levelNum === 1
      ? [
          [26, 28],
          [53, 55],
          [116, 119],
        ]
      : [
          [22, 27],
          [48, 51],
          [112, 116],
        ];
  const isPit = (col: number) =>
    pits.some(([start, end]) => col >= start && col <= end);

  for (let c = 0; c < LEVEL_COLS; c++) {
    if (!isPit(c)) {
      grid[13][c] = 1;
      grid[14][c] = 2;
    }
  }

  const setBlock = (c: number, r: number, type: number) => {
    if (r >= 0 && r < LEVEL_ROWS && c >= 0 && c < LEVEL_COLS) {
      grid[r][c] = type;
    }
  };

  const setLetterBlock = (c: number, r: number, letter: LetterKey) => {
    setBlock(c, r, 11);
    letterBlockMap[`${c},${r}`] = letter;
  };

  const addFloatingLetter = (c: number, r: number, letter: LetterKey) => {
    initialLetterItems.push({
      letter,
      x: c * TILE + 4,
      y: r * TILE + 4,
      w: 24,
      h: 24,
      vy: 0,
      collected: false,
      bobOffset: 0,
    });
  };

  const addDiamond = (c: number, r: number) => {
    diamonds.push({
      x: c * TILE + 6,
      y: r * TILE + 6,
      w: 20,
      h: 20,
      collected: false,
      bobOffset: c * 0.5,
    });
  };

  const addPickaxeItem = (c: number, r: number, uses = 12) => {
    pickaxeItems.push({
      x: c * TILE + 4,
      y: r * TILE + 4,
      w: 24,
      h: 24,
      uses,
      collected: false,
      bobOffset: c * 0.4,
    });
  };

  const addSlimeballItem = (x: number, y: number, vy = -4) => {
    slimeballs.push({
      x,
      y,
      w: 20,
      h: 20,
      vx: (Math.random() > 0.5 ? 1 : -1) * 1.3,
      vy,
      collected: false,
      bobOffset: Math.random() * 5,
    });
  };

  const addPipe = (c: number, height: number) => {
    const topRow = 13 - height;
    setBlock(c, topRow, 8);
    for (let r = topRow + 1; r < 13; r++) {
      setBlock(c, r, 9);
    }
  };

  if (levelNum === 1) {
    // =====================================================================
    // LEVEL 1: OVERWORLD & SINTERKLAAS KASTEEL (+ 3D FIRST-PERSON ZONE)
    // =====================================================================
    addDiamond(7, 11);
    addDiamond(8, 11);
    addDiamond(9, 11);

    setBlock(12, 10, 4);
    setBlock(13, 10, 6);
    setBlock(14, 10, 4);
    setLetterBlock(15, 10, 'B');
    setBlock(16, 10, 4);

    addDiamond(13, 8);
    addDiamond(15, 8);

    addPipe(21, 2);
    enemies.push(createEnemy('creeper', 18 * TILE, 11 * TILE));
    enemies.push(createEnemy('slime', 23 * TILE, 11 * TILE));

    addDiamond(27, 9);

    setBlock(33, 10, 5);
    setBlock(34, 10, 13);
    setBlock(35, 10, 5);
    setBlock(36, 12, 12);

    for (let c = 38; c <= 44; c++) {
      setBlock(c, 7, 4);
      if (c !== 41) addDiamond(c, 5);
    }
    setLetterBlock(41, 7, 'E');

    enemies.push(createEnemy('slime', 39 * TILE, 11 * TILE));
    enemies.push(createEnemy('creeper', 46 * TILE, 11 * TILE));
    addPipe(49, 3);

    addDiamond(54, 9);

    for (let c = 58; c <= 62; c++) setBlock(c, 9, 4);
    addPickaxeItem(60, 8, 14);
    addDiamond(58, 8);
    addDiamond(62, 8);

    for (let c = 66; c <= 67; c++) {
      for (let r = 0; r <= 12; r++) {
        setBlock(c, r, 14);
      }
    }

    for (let c = 70; c <= 74; c++) {
      setBlock(c, 8, 4);
      addDiamond(c, 6);
    }
    setBlock(72, 8, 6);
    enemies.push(createEnemy('slime', 71 * TILE, 11 * TILE));

    // HALVERWEGE LEVEL 1 (kolom 80): DE 3D KNOP -> FIRST-PERSON 3D SHOWCASE!
    threeDButton = {
      col: BUTTON_3D_COL,
      row: BUTTON_3D_ROW,
      active: true,
      pressed: false,
      pressAnim: 0,
    };

    // Gouden/Kristallen 3D-Loper tussen kolom 82 en 103 (super makkelijk, geen valkuilen!)
    for (let c = 82; c <= 103; c++) {
      setBlock(c, 13, 17);
    }
    for (let c = 84; c <= 90; c++) {
      addDiamond(c, 11);
    }
    // Zwevende Letter J midden op het pad (makkelijk te pakken zonder omhoog te kijken!)
    addFloatingLetter(93, 11, 'J');
    for (let c = 96; c <= 101; c++) {
      addDiamond(c, 11);
    }

    // 2D Terug-Portaal op kolom 104: terug naar 2D en door met het spel!
    return2DPortal = {
      col: PORTAL_2D_COL,
      row: 12,
    };

    addPipe(106, 2);
    enemies.push(createEnemy('slime', 108 * TILE, 11 * TILE));
    enemies.push(createEnemy('creeper', 112 * TILE, 11 * TILE));

    setBlock(110, 10, 4);
    setBlock(111, 10, 13);
    setBlock(112, 10, 4);
    addDiamond(111, 8);

    addDiamond(117, 8);
    addDiamond(118, 8);

    setBlock(121, 12, 12);

    for (let c = 123; c <= 129; c++) {
      setBlock(c, 9, 4);
      if (c % 2 === 1 && c !== 126) addDiamond(c, 7);
    }
    setLetterBlock(126, 9, 'O');

    enemies.push(createEnemy('slime', 125 * TILE, 11 * TILE));
    enemies.push(createEnemy('creeper', 132 * TILE, 11 * TILE));

    // Laatste trap (omhoog én omlaag zodat je nooit vast komt te zitten!)
    const stairHeights1 = [1, 2, 3, 4, 4, 3, 2, 1];
    stairHeights1.forEach((height, idx) => {
      const col = 139 + idx;
      for (let h = 0; h < height; h++) {
        setBlock(col, 12 - h, 3);
      }
    });

    setBlock(151, 12, 10);

    for (let c = 155; c <= 159; c++) {
      for (let r = 8; r <= 12; r++) {
        setBlock(c, r, 10);
      }
    }
    setBlock(155, 7, 10);
    setBlock(157, 7, 10);
    setBlock(159, 7, 10);
    setBlock(157, 9, 5);

    addSlimeballItem(43 * TILE + 6, 5 * TILE + 6, 0);
    addSlimeballItem(128 * TILE + 6, 7 * TILE + 6, 0);
  } else {
    // =====================================================================
    // LEVEL 2: DE NETHER SINTERKLAAS-WERELD (+ 3D THIRD-PERSON ZONE!)
    // =====================================================================
    addDiamond(6, 11);
    addDiamond(7, 11);
    addPickaxeItem(10, 12, 18);

    for (let r = 0; r <= 12; r++) setBlock(14, r, 14);
    setLetterBlock(17, 10, 'B');
    setBlock(16, 10, 6);
    setBlock(18, 10, 4);

    redstoneSystem = {
      leverCol: 20,
      leverRow: 12,
      activated: false,
      wireCols: [20, 21, 22],
      bridgeCols: [22, 23, 24, 25, 26, 27],
      bridgeRow: 12,
      doorCol: 30,
      doorTopRow: 8,
      doorBottomRow: 12,
    };
    for (let r = 8; r <= 12; r++) {
      setBlock(30, r, 15);
    }
    addDiamond(24, 10);
    addDiamond(25, 10);

    setBlock(32, 12, 12);
    for (let c = 34; c <= 40; c++) {
      setBlock(c, 7, 3);
      if (c !== 37) addDiamond(c, 5);
    }
    setLetterBlock(37, 7, 'E');

    enemies.push(createEnemy('slime', 35 * TILE, 11 * TILE));
    enemies.push(createEnemy('creeper', 42 * TILE, 11 * TILE));

    addPipe(45, 3);
    secretPipeSystem = {
      entryCol: 45,
      entryTopRow: 10,
      exitCol: 66,
      exitTopRow: 10,
      chamberX: 60 * TILE,
      chamberY: 2 * TILE,
      inSecretRoom: false,
      used: false,
    };

    for (let c = 55; c <= 58; c++) {
      for (let r = 4; r <= 12; r++) {
        setBlock(c, r, 14);
      }
    }
    setBlock(54, 10, 16);
    setBlock(56, 10, 16);
    setBlock(57, 8, 16);
    addDiamond(53, 8);

    for (let c = 61; c <= 67; c++) {
      setBlock(c, 8, 17);
      addDiamond(c, 6);
    }
    addPipe(66, 3);
    setBlock(64, 8, 6);
    enemies.push(createEnemy('creeper', 70 * TILE, 11 * TILE));
    enemies.push(createEnemy('slime', 74 * TILE, 11 * TILE));

    // HALVERWEGE LEVEL 2 (kolom 80): DE 3D KNOP -> THIRD-PERSON 3D SHOWCASE!
    threeDButton = {
      col: BUTTON_3D_COL,
      row: BUTTON_3D_ROW,
      active: true,
      pressed: false,
      pressAnim: 0,
    };

    // Gouden & Redstone Nether-brug over de gloeiende lava (cols 82..103)
    for (let c = 82; c <= 103; c++) {
      setBlock(c, 13, c % 3 === 0 ? 15 : 17);
    }
    for (let c = 84; c <= 90; c++) {
      addDiamond(c, 11);
    }
    // Zwevende Letter J midden op de gouden Nether-brug!
    addFloatingLetter(93, 11, 'J');
    for (let c = 96; c <= 101; c++) {
      addDiamond(c, 11);
    }

    // 2D Terug-Portaal op kolom 104: terug naar 2D en door met het spel!
    return2DPortal = {
      col: PORTAL_2D_COL,
      row: 12,
    };

    // Na het 2D Terug-Portaal wacht de vliegende Nether-Ghast!
    ghastBoss = {
      x: 109 * TILE,
      y: 3.4 * TILE,
      z: 0,
      w: 44,
      h: 44,
      baseY: 3.4 * TILE,
      shootTimer: 90,
      alive: true,
      hp: 2,
    };

    addPipe(106, 2);
    enemies.push(createEnemy('creeper', 108 * TILE, 11 * TILE));

    addPickaxeItem(119, 12, 14);
    for (let r = 0; r <= 12; r++) setBlock(123, r, 14);
    setLetterBlock(126, 10, 'O');
    setBlock(125, 10, 5);
    setBlock(127, 10, 16);
    for (let r = 0; r <= 12; r++) setBlock(130, r, 14);

    enemies.push(createEnemy('slime', 134 * TILE, 11 * TILE));

    // Laatste trap van Level 2 (omhoog én omlaag zodat je nooit vast komt te zitten!)
    const stairHeights2 = [1, 2, 3, 4, 4, 3, 2, 1];
    stairHeights2.forEach((height, idx) => {
      const col = 139 + idx;
      for (let h = 0; h < height; h++) {
        setBlock(col, 12 - h, 3);
      }
    });

    setBlock(151, 12, 10);

    for (let c = 155; c <= 159; c++) {
      for (let r = 8; r <= 12; r++) {
        setBlock(c, r, 10);
      }
    }
    setBlock(155, 7, 10);
    setBlock(157, 7, 10);
    setBlock(159, 7, 10);
    setBlock(157, 9, 6);

    addSlimeballItem(39 * TILE + 6, 5 * TILE + 6, 0);
    addSlimeballItem(125 * TILE + 6, 8 * TILE + 6, 0);
  }

  return {
    grid,
    letterBlockMap,
    initialLetterItems,
    diamonds,
    slimeballs,
    pickaxeItems,
    enemies,
    redstoneSystem,
    secretPipeSystem,
    ghastBoss,
    threeDButton,
    return2DPortal,
  };
}
