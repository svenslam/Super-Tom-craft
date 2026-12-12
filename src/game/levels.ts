import {
  BUTTON_3D_COL,
  BUTTON_3D_ROW,
  DiamondItem,
  DkConveyor,
  DkHammerItem,
  DkLadder,
  DkRivet,
  DkSpring,
  DkSurpriseItem,
  EnemyEntity,
  GhastBoss,
  LEVEL3_ROWS,
  LEVEL4_COLS,
  LEVEL4_ROWS,
  LEVEL_COLS,
  LEVEL_ROWS,
  LetterItem,
  LetterKey,
  MinecraftChicken,
  PORTAL_2D_COL,
  PickaxeItem,
  PoisonMushroom,
  RedstoneSystem,
  Return2DPortal,
  SecretPipeSystem,
  SlimeballItem,
  SwampBlockEntity,
  TILE,
  ThreeDButton,
} from './types';

export function getLevel3SurfaceRow(c: number): number {
  if (c <= 7) return 48;
  if (c <= 51) return Math.round(48 - ((c - 7) / 45) * 11);
  if (c <= 60) return 37;
  if (c <= 113) return Math.round(37 - ((c - 60) / 54) * 15);
  if (c <= 122) return 22;
  if (c <= 163) return Math.round(22 - ((c - 122) / 42) * 11);
  return 11;
}

export interface BuiltLevel {
  grid: number[][];
  letterBlockMap: Record<string, LetterKey>;
  initialLetterItems: LetterItem[];
  diamonds: DiamondItem[];
  slimeballs: SlimeballItem[];
  swampBlocks: SwampBlockEntity[];
  pickaxeItems: PickaxeItem[];
  enemies: EnemyEntity[];
  chickens: MinecraftChicken[];
  poisonMushrooms: PoisonMushroom[];
  redstoneSystems: RedstoneSystem[];
  secretPipeSystem: SecretPipeSystem | null;
  ghastBoss: GhastBoss | null;
  threeDButton: ThreeDButton | null;
  return2DPortal: Return2DPortal | null;
  dkLadders: DkLadder[];
  dkConveyors: DkConveyor[];
  dkSprings: DkSpring[];
  dkHammers: DkHammerItem[];
  dkRivets: DkRivet[];
  dkSurprises: DkSurpriseItem[];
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
  const numRows =
    levelNum === 4 ? LEVEL4_ROWS : levelNum === 3 ? LEVEL3_ROWS : LEVEL_ROWS;
  const numCols = levelNum === 4 ? LEVEL4_COLS : LEVEL_COLS;
  const grid: number[][] = Array.from({ length: numRows }, () =>
    Array(numCols).fill(0),
  );
  const letterBlockMap: Record<string, LetterKey> = {};
  const initialLetterItems: LetterItem[] = [];
  const diamonds: DiamondItem[] = [];
  const slimeballs: SlimeballItem[] = [];
  const swampBlocks: SwampBlockEntity[] = [];
  let nextSwampBlockId = 1;
  const pickaxeItems: PickaxeItem[] = [];
  const enemies: EnemyEntity[] = [];
  const chickens: MinecraftChicken[] = [];
  let nextChickenId = 1;
  const poisonMushrooms: PoisonMushroom[] = [];
  let nextMushroomId = 1;
  const redstoneSystems: RedstoneSystem[] = [];
  let secretPipeSystem: SecretPipeSystem | null = null;
  let ghastBoss: GhastBoss | null = null;
  let threeDButton: ThreeDButton | null = null;
  let return2DPortal: Return2DPortal | null = null;
  const dkLadders: DkLadder[] = [];
  const dkConveyors: DkConveyor[] = [];
  const dkSprings: DkSpring[] = [];
  const dkHammers: DkHammerItem[] = [];
  const dkRivets: DkRivet[] = [];
  const dkSurprises: DkSurpriseItem[] = [];

  if (levelNum === 3) {
    // Wereld 3: voortdurend schuin omhoog over de Mistbergen (row 48 -> row 11)
    for (let c = 0; c < numCols; c++) {
      const isChasm = (c >= 54 && c <= 57) || (c >= 116 && c <= 119);
      if (isChasm) continue;
      const surf = getLevel3SurfaceRow(c);
      grid[surf][c] = 1;
      for (let r = surf + 1; r < numRows; r++) {
        grid[r][c] = r <= surf + 2 ? 2 : 3;
      }
    }
  } else if (levelNum === 4) {
    // Wereld 4: Donkey Kong Steigertoren (3 beeldschermen hoog = 45 rijen, 44 kolommen breed)
    for (let r = 1; r < numRows; r++) {
      grid[r][0] = 3;
      grid[r][numCols - 1] = 3;
    }
    for (let c = 0; c < numCols; c++) {
      grid[43][c] = 2;
      grid[44][c] = 3;
    }
  } else {
    const pits =
      levelNum === 1
        ? [
            [26, 28],
            [53, 55],
            [138, 141],
          ]
        : [
            [22, 27],
            [48, 51],
            [134, 138],
          ];
    const isPit = (col: number) =>
      pits.some(([start, end]) => col >= start && col <= end);

    for (let c = 0; c < numCols; c++) {
      if (!isPit(c)) {
        grid[13][c] = 1;
        grid[14][c] = 2;
      }
    }
  }

  const setBlock = (c: number, r: number, type: number) => {
    if (r >= 0 && r < numRows && c >= 0 && c < numCols) {
      grid[r][c] = type;
    }
  };

  const setLetterBlock = (c: number, r: number, letter: LetterKey) => {
    setBlock(c, r, 11);
    letterBlockMap[`${c},${r}`] = letter;
  };

  const addFloatingLetter = (
    c: number,
    r: number,
    letter: LetterKey,
    wrapped = false,
  ) => {
    initialLetterItems.push({
      letter,
      x: c * TILE + 4,
      y: r * TILE + 4,
      w: 24,
      h: 24,
      vy: 0,
      collected: false,
      bobOffset: 0,
      wrapped,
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

  const addPipe = (c: number, height: number, groundRow = 13) => {
    const topRow = groundRow - height;
    setBlock(c, topRow, 8);
    for (let r = topRow + 1; r < groundRow; r++) {
      setBlock(c, r, 9);
    }
  };

  const addPoisonMushroom = (c: number, lane: -1 | 0 | 1) => {
    poisonMushrooms.push({
      id: nextMushroomId++,
      col: c,
      row: 12,
      lane,
      hits: 0,
      destroyed: false,
      hitFlash: 0,
    });
  };

  const addSwampBlock = (col: number, row = 12, dir: 1 | -1 = 1) => {
    swampBlocks.push({
      id: nextSwampBlockId++,
      x: col * TILE,
      y: row * TILE,
      z: 0,
      w: TILE,
      h: TILE,
      vx: dir * 1.35,
      vy: 0,
      animTimer: Math.random() * 10,
      bounceFlash: 0,
    });
  };

  const addChicken = (
    col: number,
    minCol: number,
    maxCol: number,
    groundRow = 13,
  ) => {
    const dir = nextChickenId % 2 === 0 ? -1 : 1;
    chickens.push({
      id: nextChickenId++,
      x: col * TILE,
      y: groundRow * TILE - 22,
      vx: dir * 0.65,
      vy: 0,
      minX: minCol * TILE,
      maxX: maxCol * TILE,
      facing: dir as 1 | -1,
      animTimer: Math.random() * 8,
      eggTimer: 90 + Math.floor(Math.random() * 90),
    });
  };

  if (levelNum === 1) {
    // =====================================================================
    // LEVEL 1: OVERWORLD & SINTERKLAAS KASTEEL (+ 3D FIRST-PERSON ZONE)
    // =====================================================================
    addDiamond(7, 12);
    addDiamond(8, 12);
    addDiamond(9, 12);

    // Minecraft planken + vraagblok + letter B als Sinterklaas-cadeautje!
    setBlock(12, 10, 3);
    setBlock(13, 10, 6);
    setBlock(14, 10, 4);
    setLetterBlock(15, 10, 'B');
    setBlock(16, 10, 3);

    addDiamond(13, 9);
    addDiamond(15, 9);

    addPipe(21, 2);
    enemies.push(createEnemy('creeper', 18 * TILE, 11 * TILE));
    enemies.push(createEnemy('slime', 22.5 * TILE, 11 * TILE));

    // REDSTONE #1 IN LEVEL 1: Dubbele Activatie (beneden + hoger niveau) voor Brug & Deur
    redstoneSystems.push({
      id: 'l1_bridge',
      kind: 'bridge_and_door',
      label: '⚡ 1: BENEDEN',
      leverCol: 24,
      leverRow: 12,
      activated: false,
      lever1Activated: false,
      lever2Col: 24,
      lever2Row: 7,
      lever2Label: '⚡ 2: HOGEROP',
      lever2Activated: false,
      wireCols: [24, 25],
      bridgeCols: [26, 27, 28],
      bridgeRow: 13,
      doorCol: 30,
      doorTopRow: 8,
      doorBottomRow: 12,
    });
    // Opstapje en hoger platform voor de tweede Redstone activatie
    setBlock(22, 10, 3);
    setBlock(23, 8, 3);
    setBlock(24, 8, 3);
    setBlock(25, 8, 3);
    addDiamond(23, 7);
    for (let r = 8; r <= 12; r++) setBlock(30, r, 15);
    setBlock(29, 7, 3);
    setBlock(30, 7, 10);
    setBlock(31, 7, 3);
    addDiamond(27, 11);

    // Extra Minecraft blokken: Diamanterts, TNT, Goudblok & vrij bewegend Swampblock!
    setBlock(31, 10, 14);
    setBlock(32, 10, 13);
    setBlock(33, 10, 4);
    setBlock(34, 10, 13);
    setBlock(35, 10, 4);
    addSwampBlock(11, 12, 1);
    addSwampBlock(36, 12, -1);

    // Minecraft planken + steen platform met letter E als cadeautje op oude plek!
    for (let c = 38; c <= 44; c++) {
      setBlock(c, 7, c === 38 || c === 44 ? 3 : 4);
      if (c !== 41) addDiamond(c, 6);
    }
    setLetterBlock(41, 7, 'E');

    setBlock(45, 9, 4);
    setBlock(46, 9, 17);
    setBlock(47, 9, 4);
    setBlock(51, 10, 14);
    setBlock(52, 10, 13);

    enemies.push(createEnemy('slime', 39 * TILE, 11 * TILE));
    enemies.push(createEnemy('creeper', 46 * TILE, 11 * TILE));
    addPipe(49, 3);

    addDiamond(54, 10);

    // Minecraft Mijnplatform, vrij bewegend Swampblock & Schoffel
    for (let c = 58; c <= 62; c++) {
      setBlock(c, 9, c === 58 || c === 62 ? 3 : 4);
    }
    setBlock(63, 9, 14);
    addSwampBlock(64, 12, -1);
    addPickaxeItem(60, 8, 16);
    addDiamond(58, 8);
    addDiamond(62, 8);

    // Hakbare Minecraft Diamant-rotsmuur
    for (let c = 66; c <= 67; c++) {
      for (let r = 0; r <= 12; r++) {
        setBlock(c, r, 14);
      }
    }

    // Minecraft Steen, Planken, Gold, TNT & Redstone hoogtepunt voor de 3D-knop
    for (let c = 70; c <= 74; c++) {
      setBlock(c, 8, c === 70 ? 3 : c === 74 ? 14 : 4);
      addDiamond(c, 7);
    }
    setBlock(72, 8, 6);
    setBlock(75, 10, 13);
    setBlock(76, 10, 17);
    enemies.push(createEnemy('slime', 71 * TILE, 11 * TILE));

    // HALVERWEGE LEVEL 1 (kolom 80): DE 3D KNOP -> FIRST-PERSON 3D SHOWCASE!
    threeDButton = {
      col: BUTTON_3D_COL,
      row: BUTTON_3D_ROW,
      active: true,
      pressed: false,
      pressAnim: 0,
    };

    // Gouden/Kristallen 3D-Loper tussen kolom 82 en 125 (lekker lang 3-blokken breed pad!)
    for (let c = 82; c <= 125; c++) {
      setBlock(c, 13, 17);
    }
    addPickaxeItem(83, 12, 36);
    for (const c of [84, 85, 89, 90, 95, 96, 102, 103, 105, 106, 110, 111, 114, 115, 118, 119, 122, 123]) {
      addDiamond(c, 12);
    }
    // Letter J op oude plek (row 11) en verpakt als Sinterklaas-cadeautje!
    addFloatingLetter(104, 11, 'J', true);

    // Giftige champignons (1 blok groot) op wisselende banen om omheen te lopen!
    addPoisonMushroom(87, 0);
    addPoisonMushroom(91, -1);
    addPoisonMushroom(94, 1);
    addPoisonMushroom(98, 0);
    addPoisonMushroom(101, -1);
    addPoisonMushroom(101, 1);
    addPoisonMushroom(108, 0);
    addPoisonMushroom(112, 1);
    addPoisonMushroom(116, -1);
    addPoisonMushroom(120, 0);

    // 2D Terug-Portaal op kolom 126: terug naar 2D en door met het spel!
    return2DPortal = {
      col: PORTAL_2D_COL,
      row: 12,
    };

    addPipe(128, 2);
    enemies.push(createEnemy('slime', 130 * TILE, 11 * TILE));
    enemies.push(createEnemy('creeper', 134 * TILE, 11 * TILE));

    setBlock(132, 10, 4);
    setBlock(133, 10, 13);
    setBlock(134, 10, 14);
    setBlock(135, 10, 3);
    addDiamond(133, 9);

    addDiamond(139, 9);
    addDiamond(140, 9);

    addSwampBlock(143, 12, 1);

    // Minecraft platform met letter O als cadeautje op oude plek!
    for (let c = 145; c <= 151; c++) {
      setBlock(c, 9, c === 145 || c === 151 ? 3 : 4);
      if (c % 2 === 1 && c !== 148) addDiamond(c, 8);
    }
    setLetterBlock(148, 9, 'O');
    setBlock(152, 10, 14);
    setBlock(153, 10, 13);

    enemies.push(createEnemy('slime', 147 * TILE, 11 * TILE));
    enemies.push(createEnemy('creeper', 152 * TILE, 11 * TILE));

    // REDSTONE #2 IN LEVEL 1: De Kasteelpoort voor de eindtrap!
    redstoneSystems.push({
      id: 'l1_castle_gate',
      kind: 'castle_gate',
      label: '⚡ OPEN KASTEELPOORT',
      leverCol: 155,
      leverRow: 12,
      activated: false,
      wireCols: [155, 156, 157, 158],
      bridgeCols: [],
      bridgeRow: 13,
      doorCol: 159,
      doorTopRow: 8,
      doorBottomRow: 12,
    });
    for (let r = 8; r <= 12; r++) setBlock(159, r, 15);
    setBlock(159, 7, 10);
    setBlock(159, 6, 3);
    setBlock(159, 5, 17);
    setBlock(158, 7, 3);
    setBlock(160, 7, 3);
    setBlock(158, 6, 3);
    setBlock(160, 6, 3);

    // Laatste Minecraft trap (steen met houten/gouden treden)
    const stairHeights1 = [1, 2, 3, 4, 4, 3, 2, 1];
    stairHeights1.forEach((height, idx) => {
      const col = 161 + idx;
      for (let h = 0; h < height; h++) {
        const isTop = h === height - 1;
        setBlock(col, 12 - h, isTop && height === 4 ? 17 : isTop ? 4 : 3);
      }
    });

    setBlock(173, 12, 10);

    for (let c = 177; c <= 181; c++) {
      for (let r = 8; r <= 12; r++) {
        setBlock(c, r, 10);
      }
    }
    setBlock(177, 7, 10);
    setBlock(179, 7, 10);
    setBlock(181, 7, 10);
    setBlock(179, 9, 5);

    addSlimeballItem(43 * TILE + 6, 5 * TILE + 6, 0);
    addSlimeballItem(150 * TILE + 6, 7 * TILE + 6, 0);

    // Minecraft kippen die rondscharrelen en af en toe een ei leggen
    addChicken(9, 6, 13);
    addChicken(33, 31.5, 35);
    addChicken(59, 56, 63);
    addChicken(134, 131, 136.5);
  } else if (levelNum === 2) {
    // =====================================================================
    // LEVEL 2: DE NETHER WERELD & HEFTRUCK-TRAJECT
    // =====================================================================
    addDiamond(6, 12);
    addDiamond(7, 12);
    addPickaxeItem(10, 12, 18);

    for (let r = 0; r <= 12; r++) setBlock(14, r, 14);
    setBlock(16, 10, 6);
    setLetterBlock(17, 10, 'B');
    setBlock(18, 10, 3);

    // REDSTONE #1 IN LEVEL 2: Dubbele Activatie (beneden + hoger niveau) voor Brug & Deur
    redstoneSystems.push({
      id: 'l2_bridge1',
      kind: 'bridge_and_door',
      label: '⚡ 1: BENEDEN',
      leverCol: 20,
      leverRow: 12,
      activated: false,
      lever1Activated: false,
      lever2Col: 20,
      lever2Row: 7,
      lever2Label: '⚡ 2: HOGEROP',
      lever2Activated: false,
      wireCols: [20, 21, 22],
      bridgeCols: [22, 23, 24, 25, 26, 27],
      bridgeRow: 12,
      doorCol: 30,
      doorTopRow: 8,
      doorBottomRow: 12,
    });
    setBlock(19, 8, 3);
    setBlock(20, 8, 3);
    setBlock(21, 8, 3);
    addDiamond(19, 7);
    for (let r = 8; r <= 12; r++) {
      setBlock(30, r, 15);
    }
    setBlock(30, 7, 10);
    setBlock(30, 6, 17);
    addDiamond(24, 11);
    addDiamond(25, 11);

    addSwampBlock(32, 12, 1);
    addSwampBlock(72, 12, -1);
    for (let c = 34; c <= 40; c++) {
      setBlock(c, 7, 3);
      if (c !== 37) addDiamond(c, 6);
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
      addDiamond(c, 7);
    }
    addPipe(66, 3);
    setBlock(64, 8, 6);
    enemies.push(createEnemy('creeper', 70 * TILE, 11 * TILE));
    enemies.push(createEnemy('slime', 74 * TILE, 11 * TILE));

    // HEFTRUCK-TRAJECT IN LEVEL 2 (kolom 80..125): Geen 3D hier, maar met de heftruck de Minecraft-kist in de hoge Hopper plaatsen!
    threeDButton = null;
    return2DPortal = null;

    // Stevige Gouden & Redstone Baan voor de heftruck (kolom 80..126)
    for (let c = 80; c <= 126; c++) {
      setBlock(c, 13, c % 4 === 0 ? 15 : 17);
    }
    // Diamanten laag en hoog om met de heftruck (en omhooggeschoven vork) te pakken!
    for (const c of [85, 86, 87, 97, 98, 111, 112]) {
      addDiamond(c, 12);
    }
    for (const c of [100, 101]) {
      addDiamond(c, 9);
    }
    for (const c of [115, 116]) {
      addDiamond(c, 10);
    }
    // Letter J verpakt als Sinterklaas-cadeautje langs het heftruck-traject!
    addFloatingLetter(104, 11, 'J', true);

    // Na het heftruck-traject wacht de vliegende Nether-Ghast!
    ghastBoss = {
      x: 131 * TILE,
      y: 3.4 * TILE,
      z: 0,
      w: 44,
      h: 44,
      baseY: 3.4 * TILE,
      shootTimer: 90,
      alive: true,
      hp: 2,
    };

    addPipe(128, 2);
    enemies.push(createEnemy('creeper', 130 * TILE, 11 * TILE));

    // REDSTONE #2 IN LEVEL 2: Dubbele Activatie voor Lava-brug (134..138) & Nether Poort (kolom 140)
    redstoneSystems.push({
      id: 'l2_bridge2',
      kind: 'bridge_and_door',
      label: '⚡ 1: BENEDEN',
      leverCol: 132,
      leverRow: 12,
      activated: false,
      lever1Activated: false,
      lever2Col: 132,
      lever2Row: 7,
      lever2Label: '⚡ 2: HOGEROP',
      lever2Activated: false,
      wireCols: [132, 133],
      bridgeCols: [134, 135, 136, 137, 138],
      bridgeRow: 13,
      doorCol: 140,
      doorTopRow: 8,
      doorBottomRow: 12,
    });
    setBlock(129, 10, 3);
    setBlock(130, 10, 3);
    setBlock(131, 8, 3);
    setBlock(132, 8, 3);
    setBlock(133, 8, 3);
    addDiamond(131, 7);
    for (let r = 8; r <= 12; r++) setBlock(140, r, 15);
    setBlock(139, 7, 10);
    setBlock(140, 7, 10);
    setBlock(141, 7, 10);
    setBlock(140, 6, 17);

    addPickaxeItem(141, 12, 14);
    for (let r = 0; r <= 12; r++) setBlock(145, r, 14);
    setBlock(147, 10, 5);
    setLetterBlock(148, 10, 'O');
    setBlock(149, 10, 16);
    for (let r = 0; r <= 12; r++) setBlock(152, r, 14);

    // REDSTONE #3 IN LEVEL 2: De Nether Kasteelpoort voor het eindgevecht!
    redstoneSystems.push({
      id: 'l2_castle_gate',
      kind: 'castle_gate',
      label: '⚡ NETHER KASTEELPOORT',
      leverCol: 154,
      leverRow: 12,
      activated: false,
      wireCols: [154, 155, 156, 157, 158],
      bridgeCols: [],
      bridgeRow: 13,
      doorCol: 159,
      doorTopRow: 8,
      doorBottomRow: 12,
    });
    for (let r = 8; r <= 12; r++) setBlock(159, r, 15);
    setBlock(159, 7, 10);
    setBlock(159, 6, 3);
    setBlock(159, 5, 17);
    setBlock(158, 7, 3);
    setBlock(160, 7, 3);
    setBlock(158, 6, 3);
    setBlock(160, 6, 3);

    enemies.push(createEnemy('slime', 157 * TILE, 11 * TILE));

    // Laatste trap van Level 2 (omhoog én omlaag zodat je nooit vast komt te zitten!)
    const stairHeights2 = [1, 2, 3, 4, 4, 3, 2, 1];
    stairHeights2.forEach((height, idx) => {
      const col = 161 + idx;
      for (let h = 0; h < height; h++) {
        setBlock(col, 12 - h, 3);
      }
    });

    setBlock(173, 12, 10);

    for (let c = 177; c <= 181; c++) {
      for (let r = 8; r <= 12; r++) {
        setBlock(c, r, 10);
      }
    }
    setBlock(177, 7, 10);
    setBlock(179, 7, 10);
    setBlock(181, 7, 10);
    setBlock(179, 9, 6);

    addSlimeballItem(39 * TILE + 6, 5 * TILE + 6, 0);
    addSlimeballItem(147 * TILE + 6, 8 * TILE + 6, 0);

    // Enkele Minecraft kippen op veilige plekken in Level 2
    addChicken(8, 5, 12);
    addChicken(72, 69, 76);
    addChicken(148, 146, 150.5);
  } else if (levelNum === 3) {
    // =====================================================================
    // LEVEL 3: DE MISTBERGEN (SCHUIN OMHOOG NAAR DE WITTE ORK / AZOG)
    // =====================================================================
    const surf = (c: number) => getLevel3SurfaceRow(c);

    addPickaxeItem(5, surf(5) - 1, 20);
    addDiamond(6, surf(6) - 1);
    addDiamond(7, surf(7) - 1);

    // Eerste schuine bergklim (cols 8..53)
    for (const c of [11, 14, 18, 22, 26, 36, 40, 44, 48]) {
      addDiamond(c, surf(c) - 1);
    }
    addChicken(16, 13, 19, surf(16));
    enemies.push(createEnemy('creeper', 19 * TILE, (surf(19) - 2) * TILE));
    addSwampBlock(21, surf(21) - 1, 1);

    // Letter B op bergplatform
    const bRow = surf(29) - 3;
    setBlock(27, bRow, 3);
    setBlock(28, bRow, 6);
    setLetterBlock(29, bRow, 'B');
    setBlock(30, bRow, 4);
    setBlock(31, bRow, 3);

    enemies.push(createEnemy('slime', 34 * TILE, (surf(34) - 2) * TILE));
    setBlock(38, surf(38) - 3, 13);
    setBlock(39, surf(39) - 3, 14);
    setBlock(40, surf(40) - 3, 4);
    enemies.push(createEnemy('creeper', 46 * TILE, (surf(46) - 2) * TILE));

    // REDSTONE / BLAUWE SCHAKELAAR #1: Dubbele activatie bij bergkloof (cols 54..57, row 37)
    setBlock(49, 34, 3);
    for (let c = 50; c <= 53; c++) {
      setBlock(c, 32, 3);
    }
    addDiamond(50, 31);
    addDiamond(51, 31);
    redstoneSystems.push({
      id: 'l3_bridge1',
      kind: 'bridge_and_door',
      label: '⚡ 1: BENEDEN',
      leverCol: 52,
      leverRow: 36,
      activated: false,
      lever1Activated: false,
      lever2Col: 52,
      lever2Row: 31,
      lever2Label: '⚡ 2: HOGEROP',
      lever2Activated: false,
      wireCols: [52, 53],
      wireRow: 37,
      bridgeCols: [54, 55, 56, 57],
      bridgeRow: 37,
      doorCol: 59,
      doorTopRow: 32,
      doorBottomRow: 36,
    });
    for (let r = 32; r <= 36; r++) setBlock(59, r, 15);
    setBlock(58, 31, 10);
    setBlock(59, 31, 10);
    setBlock(60, 31, 10);

    // Tweede schuine bergklim (cols 61..115)
    for (const c of [64, 68, 78, 82, 86, 94, 98, 108]) {
      addDiamond(c, surf(c) - 1);
    }
    addChicken(66, 63, 69, surf(66));
    enemies.push(createEnemy('slime', 69 * TILE, (surf(69) - 2) * TILE));

    // Letter E op houten bergbrug
    const eRow = surf(74) - 3;
    for (let c = 72; c <= 76; c++) {
      setBlock(c, eRow, c === 72 || c === 76 ? 3 : 4);
    }
    setLetterBlock(74, eRow, 'E');
    addSlimeballItem(73 * TILE + 6, (eRow - 1) * TILE + 6, 0);

    addPickaxeItem(84, surf(84) - 1, 20);
    setBlock(86, surf(86) - 3, 4);
    setBlock(87, surf(87) - 3, 4);
    for (let r = surf(88) - 5; r <= surf(88) - 1; r++) {
      setBlock(88, r, 14);
    }
    addSwampBlock(90, surf(90) - 1, -1);
    setBlock(93, surf(93) - 3, 13);
    setBlock(94, surf(94) - 3, 16);
    setBlock(95, surf(95) - 3, 14);
    enemies.push(createEnemy('creeper', 99 * TILE, (surf(99) - 2) * TILE));

    // Letter J zwevend langs de steile bergrug
    addFloatingLetter(104, surf(104) - 2, 'J', true);
    enemies.push(createEnemy('slime', 111 * TILE, (surf(111) - 2) * TILE));

    // REDSTONE / BLAUWE SCHAKELAAR #2: Hoge Bergkloof (cols 116..119, row 22)
    redstoneSystems.push({
      id: 'l3_bridge2',
      kind: 'bridge_and_door',
      label: '⚡ BERGBRUG',
      leverCol: 114,
      leverRow: 21,
      activated: false,
      wireCols: [114, 115],
      wireRow: 22,
      bridgeCols: [116, 117, 118, 119],
      bridgeRow: 22,
      doorCol: 121,
      doorTopRow: 17,
      doorBottomRow: 21,
    });
    for (let r = 17; r <= 21; r++) setBlock(121, r, 15);
    setBlock(120, 16, 10);
    setBlock(121, 16, 10);
    setBlock(122, 16, 10);

    // Derde schuine bergklim naar de top (cols 123..163)
    setBlock(125, surf(125) - 3, 6);
    for (const c of [126, 130, 134, 138, 142, 152, 156]) {
      addDiamond(c, surf(c) - 1);
    }
    addChicken(130, 127, 133, surf(130));
    enemies.push(createEnemy('creeper', 135 * TILE, (surf(135) - 2) * TILE));

    // Letter O voor de bergpoort
    const oRow = surf(146) - 3;
    for (let c = 144; c <= 148; c++) {
      setBlock(c, oRow, c === 144 || c === 148 ? 3 : 4);
    }
    setLetterBlock(146, oRow, 'O');
    addSlimeballItem(147 * TILE + 6, (oRow - 1) * TILE + 6, 0);
    enemies.push(createEnemy('slime', 150 * TILE, (surf(150) - 2) * TILE));

    // Bergpoort voor het Top-plateau (kolom 159)
    const gateGround = surf(159);
    redstoneSystems.push({
      id: 'l3_summit_gate',
      kind: 'castle_gate',
      label: '⚡ BERGPOORT',
      leverCol: 156,
      leverRow: surf(156) - 1,
      activated: false,
      wireCols: [156, 157, 158],
      wireRow: surf(156),
      bridgeCols: [],
      bridgeRow: surf(156),
      doorCol: 159,
      doorTopRow: gateGround - 5,
      doorBottomRow: gateGround - 1,
    });
    for (let r = gateGround - 5; r <= gateGround - 1; r++) {
      setBlock(159, r, 15);
    }
    setBlock(158, gateGround - 6, 10);
    setBlock(159, gateGround - 6, 10);
    setBlock(160, gateGround - 6, 10);

    // Bergtop Vesting aan de rechterkant van de Witte Ork arena (cols 178..182, surf=11)
    for (let c = 178; c <= 182; c++) {
      for (let r = 6; r <= 10; r++) {
        setBlock(c, r, 10);
      }
    }
    setBlock(178, 5, 10);
    setBlock(180, 5, 10);
    setBlock(182, 5, 10);
    setBlock(180, 7, 6);
  } else if (levelNum === 4) {
    // =========================================================================
    // WERELD 4: DONKEY KONG STEIGERTOREN (3 BEELDSCHERMEN HOOG, 3 VERDIEPINGEN)
    // =========================================================================
    const fillGirder = (cStart: number, cEnd: number, row: number, tile = 1) => {
      for (let c = cStart; c <= cEnd; c++) {
        setBlock(c, row, tile);
      }
    };
    let nextLadderId = 1;
    const addLadder = (
      col: number,
      topRow: number,
      bottomRow: number,
      golden = false,
    ) => {
      dkLadders.push({ id: nextLadderId++, col, topRow, bottomRow, golden });
    };
    let nextSpringId = 1;
    const addSpring = (col: number, row: number) => {
      dkSprings.push({ id: nextSpringId++, col, row, bounceAnim: 0 });
    };
    let nextHammerId = 1;
    const addHammer = (col: number, row: number) => {
      dkHammers.push({
        id: nextHammerId++,
        x: col * TILE + 4,
        y: row * TILE + 4,
        collected: false,
        bobOffset: col * 0.6,
      });
    };
    let nextSurpriseId = 1;
    const addSurprise = (
      kind: DkSurpriseItem['kind'],
      col: number,
      row: number,
    ) => {
      dkSurprises.push({
        id: nextSurpriseId++,
        kind,
        x: col * TILE + 4,
        y: row * TILE + 4,
        collected: false,
        bobOffset: col * 0.5,
      });
    };

    // --- VERDIEPING 1 (Onderste Scherm: rijen 30..42) ---
    fillGirder(1, 42, 42, 1); // Begane grond
    fillGirder(2, 39, 38, 1); // Steiger 1 (open rechts 40..42)
    fillGirder(4, 41, 34, 1); // Steiger 2 (open links 1..3)
    fillGirder(2, 39, 30, 1); // Steiger 3 (open rechts 40..42)

    // Ladders Verdieping 1
    addLadder(38, 38, 42);
    addLadder(16, 38, 42);
    addLadder(6, 34, 38);
    addLadder(27, 34, 38);
    addLadder(37, 30, 34);
    addLadder(14, 30, 34);

    // Verrassingen & Items Verdieping 1
    addHammer(29, 41); // Super-Hamer #1
    addSpring(41, 41); // Lanceert recht omhoog langs de rechter rand naar rij 38!
    addSpring(41, 33); // Lanceert omhoog naar rij 30!
    setBlock(11, 39, 5);
    setBlock(12, 39, 6);
    setBlock(13, 39, 5);
    addFloatingLetter(12, 37, 'B', true); // Letter B boven het vraagteken-balkon
    addSurprise('mystery_box', 32, 37);
    addSurprise('umbrella', 11, 33);
    addSurprise('banana', 28, 29);
    addChicken(14, 11, 18, 42);
    enemies.push(createEnemy('creeper', 23 * TILE, 40 * TILE));
    enemies.push(createEnemy('slime', 21 * TILE, 32 * TILE));
    for (const [dc, dr] of [
      [8, 41],
      [21, 41],
      [35, 41],
      [10, 37],
      [24, 37],
      [18, 33],
      [33, 33],
      [9, 29],
      [22, 29],
    ]) {
      addDiamond(dc, dr);
    }

    // --- VERDIEPING 2 (Middelste Scherm: rijen 18..29 — Lopende Banden & Veren) ---
    fillGirder(4, 41, 26, 1); // Steiger 4 (open links 1..3)
    fillGirder(2, 39, 22, 1); // Steiger 5 (open rechts 40..42)
    fillGirder(4, 41, 18, 1); // Steiger 6 (open links 1..3)

    // Lopende Banden
    dkConveyors.push({
      id: 1,
      colStart: 12,
      colEnd: 33,
      row: 26,
      dir: -1,
      speed: 1.45,
    });
    dkConveyors.push({
      id: 2,
      colStart: 9,
      colEnd: 29,
      row: 22,
      dir: 1,
      speed: 1.55,
    });

    // Ladders Verdieping 2
    addLadder(6, 26, 30);
    addLadder(24, 26, 30);
    addLadder(37, 22, 26);
    addLadder(18, 22, 26);
    addLadder(6, 18, 22);
    addLadder(30, 18, 22);

    // Verrassingen & Items Verdieping 2
    addSpring(41, 25); // Lanceert recht omhoog naar rij 22!
    addSpring(41, 17); // Lanceert recht omhoog naar rij 14!
    addHammer(36, 25); // Super-Hamer #2
    addFloatingLetter(22, 24, 'E', true);
    addSurprise('hat', 11, 21);
    addSurprise('mystery_box', 5, 21);
    addFloatingLetter(29, 20, 'J', true);
    addSurprise('crown', 38, 17);
    enemies.push(createEnemy('creeper', 15 * TILE, 20 * TILE));
    enemies.push(createEnemy('slime', 25 * TILE, 16 * TILE));
    setBlock(14, 15, 6);
    setBlock(15, 15, 13);
    setBlock(16, 15, 6);
    for (const [dc, dr] of [
      [15, 25],
      [20, 25],
      [26, 25],
      [14, 21],
      [23, 21],
      [34, 21],
      [11, 17],
      [21, 17],
      [34, 17],
    ]) {
      addDiamond(dc, dr);
    }

    // Geheime Gouden Snel-Ladder via Schakelaar op Verdieping 2
    redstoneSystems.push({
      id: 'l4_secret_ladder',
      kind: 'bridge_and_door',
      label: '⚡ GOUDEN LIFT-LADDER',
      leverCol: 14,
      leverRow: 17,
      activated: false,
      wireCols: [14, 15, 16, 17, 18, 19, 20, 21, 22],
      wireRow: 18,
      bridgeCols: [22],
      bridgeRow: 14,
      doorCol: 22,
      doorTopRow: 15,
      doorBottomRow: 17,
    });
    addLadder(22, 14, 18, true);

    // --- VERDIEPING 3 (Bovenste Scherm: rijen 3..14 — Koning Kong Top Arena) ---
    fillGirder(2, 39, 14, 1); // Top-entree met Herstelpunt & Super-Hamer
    fillGirder(4, 39, 10, 1); // Onder-Arena voor het Boss Gevecht
    fillGirder(8, 35, 6, 17); // Gouden / Stalen Troonbrug van Koning Kong!
    fillGirder(18, 25, 3, 17); // Hoogste Kroonbalkon met Isa/Luigi!

    // Ladders Verdieping 3
    addLadder(37, 14, 18);
    addLadder(6, 10, 14);
    addLadder(36, 10, 14);
    addLadder(10, 6, 10);
    addLadder(33, 6, 10);
    addLadder(19, 3, 6, true); // Kroon-ladder naar Isa/Luigi

    // Spring aan linker rand naar rij 10
    addSpring(2, 13);
    addHammer(24, 13); // Super-Hamer #3 net voor de baas!
    addFloatingLetter(16, 12, 'O', true);
    addSurprise('banana', 21, 9);
    addSurprise('mystery_box', 12, 9);
    addPickaxeItem(30, 13, 18);
    addSlimeballItem(28 * TILE + 6, 12 * TILE + 6, 0);

    // 4 Gouden Klinknagels (Rivets) op de Top Troonbrug (rij 6)
    dkRivets.push(
      { id: 1, col: 13, row: 6, popped: false },
      { id: 2, col: 18, row: 6, popped: false },
      { id: 3, col: 25, row: 6, popped: false },
      { id: 4, col: 30, row: 6, popped: false },
    );

    for (const [dc, dr] of [
      [10, 13],
      [20, 13],
      [33, 13],
      [15, 9],
      [27, 9],
      [15, 5],
      [28, 5],
    ]) {
      addDiamond(dc, dr);
    }
  }

  return {
    grid,
    letterBlockMap,
    initialLetterItems,
    diamonds,
    slimeballs,
    swampBlocks,
    pickaxeItems,
    enemies,
    chickens,
    poisonMushrooms,
    redstoneSystems,
    secretPipeSystem,
    ghastBoss,
    threeDButton,
    return2DPortal,
    dkLadders,
    dkConveyors,
    dkSprings,
    dkHammers,
    dkRivets,
    dkSurprises,
  };
}
