import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { getThemeTextures } from './textures';
import {
  BlockBounce,
  CASTLE_DOOR_COL,
  DiamondItem,
  EnemyEntity,
  FireballEntity,
  GameTheme,
  GhastBoss,
  LEVEL_COLS,
  LEVEL_ROWS,
  LegoHeroId,
  LetterItem,
  LetterKey,
  PORTAL_2D_COL,
  ParticleEntity,
  PickaxeItem,
  PlayableCharacterId,
  PlayerState,
  PoisonMushroom,
  PowerupItem,
  RedstoneSystem,
  Return2DPortal,
  SlimeballItem,
  SwampBlockEntity,
  TILE,
  ThreeDButton,
} from './types';

export interface ThreeWorldSyncState {
  level: number;
  theme: GameTheme;
  legoHero: LegoHeroId;
  playerCharacter: PlayableCharacterId;
  buildId: number;
  worldTime: number;
  viewMode: 'first-person' | 'third-person';
  transitionAlpha: number;
  grid: number[][];
  player: PlayerState;
  diamonds: DiamondItem[];
  slimeballs: SlimeballItem[];
  swampBlocks: SwampBlockEntity[];
  pickaxeItems: PickaxeItem[];
  letterItems: LetterItem[];
  powerups: PowerupItem[];
  enemies: EnemyEntity[];
  poisonMushrooms: PoisonMushroom[];
  fireballs: FireballEntity[];
  ghastBoss: GhastBoss | null;
  redstoneSystems: RedstoneSystem[];
  threeDButton: ThreeDButton | null;
  return2DPortal: Return2DPortal | null;
  checkpoint: { x: number; y: number; activated: boolean };
  flagGoal: {
    x: number;
    blockadeX: number;
    topY: number;
    bottomY: number;
    flagY: number;
    reached: boolean;
  };
  allLettersCollected: boolean;
  blockBounces: BlockBounce[];
  particles: ParticleEntity[];
  screenShake: number;
}

const _dummy = new THREE.Object3D();
const _color = new THREE.Color();
const _camTargetPos = new THREE.Vector3();
const _camLookAt = new THREE.Vector3();

export function detectSoftwareWebGL(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export class ThreeWorldRenderer {
  public readonly renderer: THREE.WebGLRenderer;
  public readonly scene: THREE.Scene;
  public readonly camera: THREE.PerspectiveCamera;
  public readonly isSoftwareGl: boolean;

  private container: HTMLElement;
  private envRenderTarget: THREE.WebGLRenderTarget | null = null;
  private keyLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private showcasePointLight: THREE.PointLight;
  private worldGroup = new THREE.Group();
  private dynamicBlocksGroup = new THREE.Group();
  private entitiesGroup = new THREE.Group();
  private decorGroup = new THREE.Group();

  private materialCache = new Map<string, THREE.MeshStandardMaterial>();
  private textureCache = new Map<string, THREE.CanvasTexture>();
  private letterTextureCache = new Map<LetterKey, THREE.CanvasTexture>();

  private dynamicBlockMeshes = new Map<string, THREE.Mesh[]>();
  private diamondMeshes = new Map<number, THREE.Group>();
  private slimeballMeshes = new Map<number, THREE.Group>();
  private swampBlockMeshes = new Map<number, THREE.Group>();
  private pickaxePickupMeshes = new Map<number, THREE.Group>();
  private letterPickupMeshes = new Map<number, THREE.Group>();
  private powerupMeshes = new Map<number, THREE.Group>();
  private enemyMeshes = new Map<number, THREE.Group>();
  private fireballMeshes = new Map<number, THREE.Mesh>();

  private ghastGroup: THREE.Group | null = null;
  private button3DGroup: THREE.Group | null = null;
  private button3DCap: THREE.Mesh | null = null;
  private return2DGroup: THREE.Group | null = null;
  private return2DPlane: THREE.Mesh | null = null;
  private checkpointFlagMesh: THREE.Mesh | null = null;
  private goalFlagMesh: THREE.Mesh | null = null;
  private blockadeGroup: THREE.Group | null = null;
  private portalPlaneMesh: THREE.Mesh | null = null;
  private redstoneLeverArms = new Map<string, THREE.Group>();
  private redstoneLeverKnobs = new Map<string, THREE.Mesh>();
  private redstoneWireMeshes = new Map<string, THREE.Mesh[]>();
  private poisonMushroomGroups = new Map<
    number,
    { grp: THREE.Group; capMat: THREE.MeshStandardMaterial; groundY: number }
  >();

  private particleInstanced: THREE.InstancedMesh;
  private ambientInstanced: THREE.InstancedMesh;

  // First-person viewmodel attached to camera
  private viewModelGroup = new THREE.Group();
  private viewModelPickaxe = new THREE.Group();
  private viewModelHand = new THREE.Group();

  // Third-person composite Tom / LEGO Hero character model
  private tomGroup = new THREE.Group();
  private tomLeftLeg = new THREE.Group();
  private tomRightLeg = new THREE.Group();
  private tomLeftArm = new THREE.Group();
  private tomRightArm = new THREE.Group();
  private tomTorsoMesh!: THREE.Mesh;
  private tomTorsoBaseColor = 0x5e5b41;
  private tomPickaxeGroup = new THREE.Group();

  private builtLevelSignature = '';
  private currentTheme: GameTheme = 'minecraft';
  private currentLegoHero: LegoHeroId = 'iron_man';
  private currentCharacter: PlayableCharacterId = 'tom';
  private knownRedstoneActiveIds = new Set<string>();
  private walkBobPhase = 0;

  private unitBoxGeo = new THREE.BoxGeometry(1, 1, 1);
  private smallBoxGeo = new THREE.BoxGeometry(0.18, 0.18, 0.18);
  private studGeo = new THREE.CylinderGeometry(0.14, 0.14, 0.1, 10);

  constructor(container: HTMLElement) {
    this.container = container;
    this.isSoftwareGl = detectSoftwareWebGL();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2),
    );
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(
      Math.max(1, container.clientWidth),
      Math.max(1, container.clientHeight),
    );

    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x87ceeb);
    this.scene.fog = new THREE.FogExp2(0x9bdaf7, 0.02);

    this.camera = new THREE.PerspectiveCamera(
      76,
      Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
      0.1,
      160,
    );
    this.camera.rotation.order = 'YXZ';
    this.scene.add(this.camera);

    const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.envRenderTarget = pmremGenerator.fromScene(
      new RoomEnvironment(),
      0.04,
    );
    this.scene.environment = this.envRenderTarget.texture;
    pmremGenerator.dispose();

    this.hemiLight = new THREE.HemisphereLight(0x9be2ff, 0x4b3b2c, 0.8);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xfff1d6, 1.6);
    this.keyLight.position.set(20, 32, 18);
    this.keyLight.castShadow = !this.isSoftwareGl;
    this.keyLight.shadow.mapSize.width = 1024;
    this.keyLight.shadow.mapSize.height = 1024;
    this.keyLight.shadow.camera.near = 2;
    this.keyLight.shadow.camera.far = 90;
    const d = 28;
    this.keyLight.shadow.camera.left = -d;
    this.keyLight.shadow.camera.right = d;
    this.keyLight.shadow.camera.top = d;
    this.keyLight.shadow.camera.bottom = -d;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.02;
    this.scene.add(this.keyLight);
    this.scene.add(this.keyLight.target);

    const rimLight = new THREE.DirectionalLight(0xbae6fd, 0.5);
    rimLight.position.set(-15, 16, -20);
    this.scene.add(rimLight);

    this.showcasePointLight = new THREE.PointLight(0xfde047, 2.2, 24, 1.5);
    this.showcasePointLight.position.set(92, 5, 0);
    this.scene.add(this.showcasePointLight);

    this.scene.add(this.worldGroup);
    this.scene.add(this.dynamicBlocksGroup);
    this.scene.add(this.entitiesGroup);
    this.scene.add(this.decorGroup);

    const particleMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.4,
      metalness: 0.2,
    });
    this.particleInstanced = new THREE.InstancedMesh(
      this.smallBoxGeo,
      particleMat,
      200,
    );
    this.particleInstanced.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.particleInstanced.frustumCulled = false;
    this.particleInstanced.count = 0;
    this.scene.add(this.particleInstanced);

    // Ambient floating 3D starlight / lava embers in showcase zone
    const ambientMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xfde047,
      emissiveIntensity: 0.9,
      roughness: 0.2,
    });
    this.ambientInstanced = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.14, 0.14, 0.14),
      ambientMat,
      140,
    );
    this.ambientInstanced.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.ambientInstanced.frustumCulled = false;
    this.scene.add(this.ambientInstanced);

    this.initTexturesAndMaterials('minecraft');
    this.viewModelGroup.position.set(0.46, -0.4, -0.68);
    this.camera.add(this.viewModelGroup);
    this.scene.add(this.tomGroup);
    this.buildFirstPersonViewModel('minecraft', 'iron_man', 'tom');
    this.buildThirdPersonTomModel('minecraft', 'iron_man', 'tom');

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }
  }

  private makeCanvasTexture(canvas: HTMLCanvasElement): THREE.CanvasTexture {
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    tex.anisotropy = this.renderer.capabilities.getMaxAnisotropy();
    tex.needsUpdate = true;
    return tex;
  }

  private initTexturesAndMaterials(theme: GameTheme = 'minecraft') {
    this.currentTheme = theme;
    this.textureCache.forEach((t) => t.dispose());
    this.materialCache.forEach((m) => m.dispose());
    this.textureCache.clear();
    this.materialCache.clear();

    const px = getThemeTextures(theme);
    const isLego = theme === 'lego';
    const entries: Array<[keyof typeof px, number, number]> = [
      ['grass', isLego ? 0.28 : 0.88, isLego ? 0.08 : 0.02],
      ['dirt', isLego ? 0.3 : 0.94, isLego ? 0.06 : 0.0],
      ['stone', isLego ? 0.28 : 0.9, isLego ? 0.08 : 0.05],
      ['planks', isLego ? 0.3 : 0.82, isLego ? 0.06 : 0.02],
      ['question', isLego ? 0.22 : 0.42, isLego ? 0.18 : 0.35],
      ['emptyBlock', isLego ? 0.32 : 0.85, isLego ? 0.08 : 0.05],
      ['tnt', isLego ? 0.26 : 0.72, isLego ? 0.08 : 0.05],
      ['pipeTop', isLego ? 0.22 : 0.48, isLego ? 0.12 : 0.18],
      ['pipeBody', isLego ? 0.24 : 0.52, isLego ? 0.12 : 0.15],
      ['obsidian', isLego ? 0.22 : 0.36, isLego ? 0.16 : 0.28],
      ['letterChest', isLego ? 0.24 : 0.35, isLego ? 0.22 : 0.42],
      ['slimeBlock', 0.18, 0.05],
      ['mineableRock', isLego ? 0.3 : 0.75, isLego ? 0.15 : 0.22],
      ['netherrack', isLego ? 0.3 : 0.86, isLego ? 0.08 : 0.05],
      ['netherBrick', isLego ? 0.28 : 0.82, isLego ? 0.1 : 0.08],
      ['redstoneBlock', isLego ? 0.22 : 0.32, isLego ? 0.2 : 0.3],
      ['superTnt', isLego ? 0.25 : 0.45, isLego ? 0.15 : 0.25],
      ['goldBrick', 0.2, 0.8],
      ['button3DSign', 0.25, 0.3],
      ['portal2DSign', 0.25, 0.3],
      ['creeperFace', isLego ? 0.28 : 0.78, isLego ? 0.08 : 0.04],
    ];

    for (const [key, roughness, metalness] of entries) {
      const tex = this.makeCanvasTexture(px[key]);
      this.textureCache.set(key, tex);

      const matOpts: THREE.MeshStandardMaterialParameters = {
        map: tex,
        roughness,
        metalness,
      };
      if (key === 'slimeBlock') {
        matOpts.transparent = true;
        matOpts.opacity = 0.82;
      }
      if (key === 'redstoneBlock') {
        matOpts.emissive = new THREE.Color(isLego ? 0x0284c7 : 0x991b1b);
        matOpts.emissiveIntensity = isLego ? 0.95 : 0.7;
      }
      if (key === 'letterChest') {
        matOpts.emissive = new THREE.Color(0x78350f);
        matOpts.emissiveIntensity = 0.28;
      }
      this.materialCache.set(key, new THREE.MeshStandardMaterial(matOpts));
    }

    (['B', 'E', 'J', 'O'] as LetterKey[]).forEach((letter) => {
      const c = document.createElement('canvas');
      c.width = 64;
      c.height = 64;
      const g = c.getContext('2d')!;
      g.fillStyle = '#ca8a04';
      g.fillRect(0, 0, 64, 64);
      g.fillStyle = '#fde047';
      g.fillRect(5, 5, 54, 54);
      g.fillStyle = '#fef9c3';
      g.fillRect(8, 8, 48, 8);
      g.fillStyle = '#7f1d1d';
      g.font = '900 40px "Courier New", monospace';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(letter, 32, 35);
      this.letterTextureCache.set(letter, this.makeCanvasTexture(c));
    });
  }

  private buildMjolnirMeshGroup(scale = 1): THREE.Group {
    const grp = new THREE.Group();
    const gripMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.8 });
    const uruMat = new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      roughness: 0.2,
      metalness: 0.85,
    });
    const darkMetalMat = new THREE.MeshStandardMaterial({
      color: 0x475569,
      roughness: 0.3,
      metalness: 0.75,
    });
    const runeMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 1.1,
      roughness: 0.15,
    });

    const shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.032 * scale, 0.036 * scale, 0.44 * scale, 8),
      gripMat,
    );
    shaft.position.set(0, 0.14 * scale, 0);

    const pommel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.045 * scale, 0.045 * scale, 0.05 * scale, 8),
      uruMat,
    );
    pommel.position.set(0, -0.09 * scale, 0);

    const head = new THREE.Mesh(
      new THREE.BoxGeometry(0.24 * scale, 0.2 * scale, 0.36 * scale),
      uruMat,
    );
    head.position.set(0, 0.4 * scale, 0);

    const trim = new THREE.Mesh(
      new THREE.BoxGeometry(0.26 * scale, 0.15 * scale, 0.26 * scale),
      darkMetalMat,
    );
    trim.position.set(0, 0.4 * scale, 0);

    const rune = new THREE.Mesh(
      new THREE.BoxGeometry(0.27 * scale, 0.05 * scale, 0.1 * scale),
      runeMat,
    );
    rune.position.set(0, 0.4 * scale, 0);

    grp.add(shaft, pommel, head, trim, rune);
    return grp;
  }

  private buildMagicHoeMeshGroup(scale = 1): THREE.Group {
    const grp = new THREE.Group();
    const gripMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.8 });
    const collarMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      roughness: 0.25,
      metalness: 0.75,
    });
    const emeraldBladeMat = new THREE.MeshStandardMaterial({
      color: 0x22c55e,
      emissive: 0x16a34a,
      emissiveIntensity: 1.05,
      roughness: 0.16,
      metalness: 0.45,
    });
    const magicCoreMat = new THREE.MeshStandardMaterial({
      color: 0xbbf7d0,
      emissive: 0x4ade80,
      emissiveIntensity: 1.5,
      roughness: 0.1,
    });

    const shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.028 * scale, 0.032 * scale, 0.56 * scale, 8),
      gripMat,
    );
    shaft.position.set(0, 0.14 * scale, 0);

    const collar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.044 * scale, 0.044 * scale, 0.06 * scale, 8),
      collarMat,
    );
    collar.position.set(0, 0.4 * scale, 0);

    const bladeSpine = new THREE.Mesh(
      new THREE.BoxGeometry(0.08 * scale, 0.08 * scale, 0.26 * scale),
      emeraldBladeMat,
    );
    bladeSpine.position.set(0, 0.44 * scale, -0.09 * scale);

    const bladeTip = new THREE.Mesh(
      new THREE.BoxGeometry(0.065 * scale, 0.14 * scale, 0.08 * scale),
      emeraldBladeMat,
    );
    bladeTip.position.set(0, 0.37 * scale, -0.22 * scale);
    bladeTip.rotation.x = 0.28;

    const magicAura = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.075 * scale, 0),
      magicCoreMat,
    );
    magicAura.position.set(0, 0.44 * scale, -0.15 * scale);

    grp.add(shaft, collar, bladeSpine, bladeTip, magicAura);
    return grp;
  }

  private buildFlowerWandMeshGroup(scale = 1): THREE.Group {
    const grp = new THREE.Group();
    const stemMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      roughness: 0.25,
      metalness: 0.65,
    });
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.6 });
    const pinkMat = new THREE.MeshStandardMaterial({
      color: 0xf472b6,
      emissive: 0xdb2777,
      emissiveIntensity: 0.45,
      roughness: 0.3,
    });
    const cyanMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.4,
      roughness: 0.3,
    });
    const coreMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xfacc15,
      emissiveIntensity: 1.2,
      roughness: 0.15,
    });
    const rod = new THREE.Mesh(
      new THREE.CylinderGeometry(0.025 * scale, 0.03 * scale, 0.54 * scale, 8),
      stemMat,
    );
    rod.position.set(0, 0.14 * scale, 0);
    const leaf1 = new THREE.Mesh(new THREE.BoxGeometry(0.1 * scale, 0.04 * scale, 0.05 * scale), leafMat);
    leaf1.position.set(0.05 * scale, 0.28 * scale, 0);
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.075 * scale, 0), coreMat);
    core.position.set(0, 0.44 * scale, 0);
    grp.add(rod, leaf1, core);
    const petalOffsets: Array<[number, number, number, THREE.Material]> = [
      [0.09, 0.44, 0, pinkMat],
      [-0.09, 0.44, 0, pinkMat],
      [0, 0.44, 0.09, cyanMat],
      [0, 0.44, -0.09, cyanMat],
      [0, 0.52, 0, pinkMat],
    ];
    petalOffsets.forEach(([px, py, pz, mat]) => {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.08 * scale, 0.08 * scale, 0.08 * scale), mat);
      p.position.set(px * scale, py * scale, pz * scale);
      grp.add(p);
    });
    return grp;
  }

  private buildLawBookMeshGroup(scale = 1): THREE.Group {
    const grp = new THREE.Group();
    const coverMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.45 });
    const pagesMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.8 });
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xca8a04,
      emissiveIntensity: 0.45,
      metalness: 0.7,
      roughness: 0.25,
    });
    const cover = new THREE.Mesh(new THREE.BoxGeometry(0.28 * scale, 0.34 * scale, 0.1 * scale), coverMat);
    cover.position.set(0, 0.16 * scale, 0);
    const pages = new THREE.Mesh(new THREE.BoxGeometry(0.24 * scale, 0.3 * scale, 0.085 * scale), pagesMat);
    pages.position.set(0.02 * scale, 0.16 * scale, 0);
    const emblem = new THREE.Mesh(new THREE.BoxGeometry(0.14 * scale, 0.08 * scale, 0.11 * scale), goldMat);
    emblem.position.set(0, 0.2 * scale, 0);
    grp.add(cover, pages, emblem);
    return grp;
  }

  private buildStarStaffMeshGroup(scale = 1): THREE.Group {
    const grp = new THREE.Group();
    const rodMat = new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.35 });
    const starMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xeab308,
      emissiveIntensity: 1.1,
      metalness: 0.65,
      roughness: 0.2,
    });
    const rod = new THREE.Mesh(
      new THREE.CylinderGeometry(0.026 * scale, 0.03 * scale, 0.56 * scale, 8),
      rodMat,
    );
    rod.position.set(0, 0.14 * scale, 0);
    const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.11 * scale, 0), starMat);
    star.position.set(0, 0.45 * scale, 0);
    grp.add(rod, star);
    return grp;
  }

  private buildNurseStaffMeshGroup(scale = 1): THREE.Group {
    const grp = new THREE.Group();
    const shaftMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.35 });
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 });
    const redCrossMat = new THREE.MeshStandardMaterial({
      color: 0xdc2626,
      emissive: 0xef4444,
      emissiveIntensity: 0.65,
      roughness: 0.25,
    });
    const rod = new THREE.Mesh(
      new THREE.CylinderGeometry(0.026 * scale, 0.03 * scale, 0.46 * scale, 8),
      shaftMat,
    );
    rod.position.set(0, 0.1 * scale, 0);
    const medBox = new THREE.Mesh(new THREE.BoxGeometry(0.22 * scale, 0.22 * scale, 0.1 * scale), whiteMat);
    medBox.position.set(0, 0.38 * scale, 0);
    const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.055 * scale, 0.16 * scale, 0.12 * scale), redCrossMat);
    crossV.position.set(0, 0.38 * scale, 0);
    const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.16 * scale, 0.055 * scale, 0.12 * scale), redCrossMat);
    crossH.position.set(0, 0.38 * scale, 0);
    grp.add(rod, medBox, crossV, crossH);
    return grp;
  }

  private buildElectricWeaponMeshGroup(scale = 1): THREE.Group {
    const grp = new THREE.Group();
    const gripMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 });
    const collarMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.35 });
    const coilMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 1.35,
      roughness: 0.15,
    });
    const sparkMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xfacc15,
      emissiveIntensity: 1.6,
      roughness: 0.15,
    });
    const grip = new THREE.Mesh(
      new THREE.CylinderGeometry(0.03 * scale, 0.034 * scale, 0.34 * scale, 8),
      gripMat,
    );
    grip.position.set(0, 0.06 * scale, 0);
    const collar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05 * scale, 0.05 * scale, 0.06 * scale, 8),
      collarMat,
    );
    collar.position.set(0, 0.25 * scale, 0);
    const coil = new THREE.Mesh(
      new THREE.CylinderGeometry(0.036 * scale, 0.036 * scale, 0.24 * scale, 8),
      coilMat,
    );
    coil.position.set(0, 0.38 * scale, 0);
    const tip = new THREE.Mesh(new THREE.OctahedronGeometry(0.095 * scale, 0), sparkMat);
    tip.position.set(0, 0.54 * scale, 0);
    grp.add(grip, collar, coil, tip);
    return grp;
  }

  private buildFirstPersonViewModel(
    theme: GameTheme = 'minecraft',
    legoHero: LegoHeroId = 'iron_man',
    playerCharacter: PlayableCharacterId = 'tom',
  ) {
    this.clearGroup(this.viewModelGroup);
    this.clearGroup(this.viewModelHand);
    this.clearGroup(this.viewModelPickaxe);

    const isLego = theme === 'lego';
    let sleeveHex = 0x5e5b41;
    let handHex = 0xf5b98b;
    if (isLego) {
      handHex = 0xfde047;
      if (legoHero === 'iron_man') {
        sleeveHex = 0xdc2626;
        handHex = 0xfacc15;
      } else if (legoHero === 'captain_america') {
        sleeveHex = 0x1d4ed8;
        handHex = 0xdc2626;
      } else if (legoHero === 'thor') {
        sleeveHex = 0xfde047;
        handHex = 0xfde047;
      } else if (legoHero === 'hulk') {
        sleeveHex = 0x22c55e;
        handHex = 0x16a34a;
      } else if (legoHero === 'tom') {
        sleeveHex = 0x5e5b41;
        handHex = 0xfde047;
      } else if (legoHero === 'doctor_strange') {
        sleeveHex = 0x1d4ed8;
        handHex = 0xfde047;
      }
    } else if (playerCharacter === 'isa') {
      sleeveHex = 0xdb2777;
      handHex = 0xfde0c2;
    } else if (playerCharacter === 'jet') {
      sleeveHex = 0x111827;
      handHex = 0xf5b98b;
    } else if (playerCharacter === 'sylvia') {
      sleeveHex = 0x0d9488;
      handHex = 0xfde0c2;
    } else if (playerCharacter === 'jil') {
      sleeveHex = 0xffffff;
      handHex = 0xfde0c2;
    } else if (playerCharacter === 'sven') {
      sleeveHex = 0x1d4ed8;
      handHex = 0xf5b98b;
    }

    const sleeveMat = new THREE.MeshStandardMaterial({
      color: sleeveHex,
      roughness: isLego ? 0.28 : 0.78,
      metalness: isLego && legoHero === 'iron_man' ? 0.5 : 0.05,
    });
    const skinMat = new THREE.MeshStandardMaterial({
      color: handHex,
      roughness: isLego ? 0.28 : 0.75,
      metalness: isLego && legoHero === 'iron_man' ? 0.5 : 0.02,
    });
    const sleeve = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.14, 0.26),
      sleeveMat,
    );
    sleeve.position.set(0.05, -0.08, 0.14);
    const arm = new THREE.Mesh(
      new THREE.BoxGeometry(0.11, 0.11, 0.24),
      skinMat,
    );
    arm.position.set(0.02, -0.03, -0.02);
    this.viewModelHand.add(sleeve, arm);
    this.viewModelHand.rotation.set(0.35, -0.45, 0.15);
    this.viewModelGroup.add(this.viewModelHand);

    if (isLego && legoHero !== 'tom') {
      const weapon = this.buildMjolnirMeshGroup(0.95);
      weapon.position.set(0, 0.04, -0.1);
      weapon.rotation.x = -0.35;
      this.viewModelPickaxe.add(weapon);
    } else if (!isLego && playerCharacter === 'isa') {
      const wand = this.buildFlowerWandMeshGroup(0.95);
      wand.position.set(0, 0.04, -0.1);
      wand.rotation.x = -0.35;
      this.viewModelPickaxe.add(wand);
    } else if (!isLego && playerCharacter === 'jet') {
      const book = this.buildLawBookMeshGroup(0.95);
      book.position.set(0, 0.04, -0.12);
      book.rotation.set(-0.2, 0.4, 0);
      this.viewModelPickaxe.add(book);
    } else if (!isLego && playerCharacter === 'sylvia') {
      const staff = this.buildStarStaffMeshGroup(0.95);
      staff.position.set(0, 0.04, -0.1);
      staff.rotation.x = -0.35;
      this.viewModelPickaxe.add(staff);
    } else if (!isLego && playerCharacter === 'jil') {
      const nurse = this.buildNurseStaffMeshGroup(0.95);
      nurse.position.set(0, 0.04, -0.1);
      nurse.rotation.x = -0.35;
      this.viewModelPickaxe.add(nurse);
    } else if (!isLego && playerCharacter === 'sven') {
      const baton = this.buildElectricWeaponMeshGroup(0.95);
      baton.position.set(0, 0.04, -0.1);
      baton.rotation.x = -0.35;
      this.viewModelPickaxe.add(baton);
    } else {
      const hoe = this.buildMagicHoeMeshGroup(0.95);
      hoe.position.set(0, 0.04, -0.1);
      hoe.rotation.x = -0.35;
      this.viewModelPickaxe.add(hoe);
    }
    this.viewModelHand.add(this.viewModelPickaxe);
  }

  private buildLegoMinifigComposite(
    heroId: LegoHeroId,
    withMjolnir: boolean,
  ): {
    group: THREE.Group;
    leftLeg: THREE.Group;
    rightLeg: THREE.Group;
    leftArm: THREE.Group;
    rightArm: THREE.Group;
    torsoMesh: THREE.Mesh;
    torsoHex: number;
    weaponGroup: THREE.Group;
  } {
    const group = new THREE.Group();
    const leftLeg = new THREE.Group();
    const rightLeg = new THREE.Group();
    const leftArm = new THREE.Group();
    const rightArm = new THREE.Group();
    const weaponGroup = new THREE.Group();

    const plastic = (color: number, metalness = 0.08, roughness = 0.24) =>
      new THREE.MeshStandardMaterial({ color, metalness, roughness });

    const skinMat = plastic(0xfde047);
    const blackMat = plastic(0x0f172a);
    const whiteMat = plastic(0xf8fafc);
    const goldMat = plastic(0xfacc15, 0.65, 0.2);

    let legColor = 0x1e293b;
    let bootColor = 0x0f172a;
    let torsoColor = 0xdc2626;
    let armColor = 0xdc2626;
    let handColor = 0xfde047;
    let headColor = 0xfde047;

    if (heroId === 'iron_man') {
      legColor = 0xb91c1c;
      bootColor = 0xeab308;
      torsoColor = 0xdc2626;
      armColor = 0xdc2626;
      handColor = 0xfacc15;
      headColor = 0xdc2626;
    } else if (heroId === 'captain_america') {
      legColor = 0x1d4ed8;
      bootColor = 0xdc2626;
      torsoColor = 0x1d4ed8;
      armColor = 0x1d4ed8;
      handColor = 0xdc2626;
    } else if (heroId === 'thor') {
      legColor = 0x1e293b;
      bootColor = 0x334155;
      torsoColor = 0x1e293b;
      armColor = 0xfde047;
      handColor = 0xfde047;
    } else if (heroId === 'hulk') {
      legColor = 0x7e22ce;
      bootColor = 0x16a34a;
      torsoColor = 0x22c55e;
      armColor = 0x22c55e;
      handColor = 0x16a34a;
      headColor = 0x22c55e;
    } else if (heroId === 'tom') {
      legColor = 0x504e37;
      bootColor = 0x27272a;
      torsoColor = 0x5e5b41;
      armColor = 0x5e5b41;
    } else if (heroId === 'doctor_strange') {
      legColor = 0x1e3a8a;
      bootColor = 0x0f172a;
      torsoColor = 0x1d4ed8;
      armColor = 0x1d4ed8;
    }

    const legMat = plastic(legColor);
    const bootMat = plastic(bootColor);
    const torsoMat = plastic(
      torsoColor,
      heroId === 'iron_man' ? 0.55 : 0.1,
      0.24,
    );
    const armMat = plastic(armColor);
    const handMat = plastic(handColor);
    const headMat = plastic(headColor, heroId === 'iron_man' ? 0.45 : 0.08);

    const legGeo = new THREE.BoxGeometry(0.19, 0.28, 0.22);
    const footGeo = new THREE.BoxGeometry(0.2, 0.09, 0.26);

    const lLeg = new THREE.Mesh(legGeo, legMat);
    lLeg.position.y = -0.15;
    const lFoot = new THREE.Mesh(footGeo, bootMat);
    lFoot.position.set(0, -0.33, 0.03);
    leftLeg.position.set(-0.11, 0.37, 0);
    leftLeg.add(lLeg, lFoot);

    const rLeg = new THREE.Mesh(legGeo, legMat);
    rLeg.position.y = -0.15;
    const rFoot = new THREE.Mesh(footGeo, bootMat);
    rFoot.position.set(0, -0.33, 0.03);
    rightLeg.position.set(0.11, 0.37, 0);
    rightLeg.add(rLeg, rFoot);

    const waist = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, 0.24), blackMat);
    waist.position.set(0, 0.38, 0);

    const torsoMesh = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.44, 0.26), torsoMat);
    torsoMesh.position.set(0, 0.62, 0);

    // Chest Emblem details
    if (heroId === 'iron_man') {
      const plate = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.18, 0.03), goldMat);
      plate.position.set(0, 0.69, 0.14);
      const arc = new THREE.Mesh(
        new THREE.CylinderGeometry(0.065, 0.065, 0.04, 12),
        new THREE.MeshStandardMaterial({
          color: 0x38bdf8,
          emissive: 0x38bdf8,
          emissiveIntensity: 1.3,
        }),
      );
      arc.rotation.x = Math.PI / 2;
      arc.position.set(0, 0.68, 0.145);
      group.add(plate, arc);
    } else if (heroId === 'captain_america') {
      const star = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.03), whiteMat);
      star.position.set(0, 0.68, 0.14);
      group.add(star);
    } else if (heroId === 'thor') {
      const discMat = plastic(0xcbd5e1, 0.7, 0.2);
      for (const sx of [-0.11, 0.11]) {
        for (const sy of [0.58, 0.72]) {
          const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.03, 10), discMat);
          disc.rotation.x = Math.PI / 2;
          disc.position.set(sx, sy, 0.14);
          group.add(disc);
        }
      }
    } else if (heroId === 'tom') {
      const zip = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.42, 0.03), blackMat);
      zip.position.set(0, 0.62, 0.14);
      const pull = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.06, 0.04), plastic(0xdc2626));
      pull.position.set(0, 0.77, 0.145);
      group.add(zip, pull);
    } else if (heroId === 'doctor_strange') {
      const eye = new THREE.Mesh(
        new THREE.CylinderGeometry(0.055, 0.055, 0.035, 10),
        new THREE.MeshStandardMaterial({
          color: 0x4ade80,
          emissive: 0x22c55e,
          emissiveIntensity: 1.0,
        }),
      );
      eye.rotation.x = Math.PI / 2;
      eye.position.set(0, 0.69, 0.145);
      group.add(eye);
    }

    if (heroId === 'thor' || heroId === 'doctor_strange') {
      const cape = new THREE.Mesh(
        new THREE.BoxGeometry(0.44, 0.56, 0.05),
        plastic(0xdc2626),
      );
      cape.position.set(0, 0.54, -0.16);
      cape.rotation.x = 0.08;
      group.add(cape);
    }

    // Arms
    const sleeveGeo = new THREE.BoxGeometry(0.15, 0.28, 0.16);
    const handGeo = new THREE.CylinderGeometry(0.06, 0.06, 0.1, 10);

    const lSleeve = new THREE.Mesh(sleeveGeo, armMat);
    lSleeve.position.y = -0.11;
    const lHand = new THREE.Mesh(handGeo, handMat);
    lHand.position.y = -0.27;
    leftArm.position.set(-0.31, 0.79, 0);
    leftArm.add(lSleeve, lHand);

    if (heroId === 'captain_america') {
      const shieldRed = new THREE.Mesh(
        new THREE.CylinderGeometry(0.28, 0.28, 0.05, 18),
        plastic(0xdc2626),
      );
      shieldRed.rotation.z = Math.PI / 2;
      shieldRed.position.set(-0.1, -0.2, 0.05);
      const shieldWhite = new THREE.Mesh(
        new THREE.CylinderGeometry(0.19, 0.19, 0.06, 16),
        whiteMat,
      );
      shieldWhite.rotation.z = Math.PI / 2;
      shieldWhite.position.set(-0.105, -0.2, 0.05);
      const shieldBlue = new THREE.Mesh(
        new THREE.CylinderGeometry(0.1, 0.1, 0.07, 14),
        plastic(0x1d4ed8),
      );
      shieldBlue.rotation.z = Math.PI / 2;
      shieldBlue.position.set(-0.11, -0.2, 0.05);
      leftArm.add(shieldRed, shieldWhite, shieldBlue);
    }

    const rSleeve = new THREE.Mesh(sleeveGeo, armMat);
    rSleeve.position.y = -0.11;
    const rHand = new THREE.Mesh(handGeo, handMat);
    rHand.position.y = -0.27;
    rightArm.position.set(0.31, 0.79, 0);
    rightArm.add(rSleeve, rHand);

    if (withMjolnir || heroId === 'tom') {
      const weapon =
        heroId === 'tom'
          ? this.buildMagicHoeMeshGroup(0.95)
          : this.buildMjolnirMeshGroup(0.95);
      weapon.position.set(0, -0.28, 0.12);
      weapon.rotation.x = Math.PI / 2.2;
      weaponGroup.add(weapon);
      rightArm.add(weaponGroup);
    }

    // Classic cylindrical LEGO head + top stud!
    const head = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.34, 14), headMat);
    head.position.set(0, 1.02, 0);
    const stud = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.08, 12), headMat);
    stud.position.set(0, 1.22, 0);

    // Face / Helmet features
    if (heroId === 'iron_man') {
      const faceplate = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.24, 0.08), goldMat);
      faceplate.position.set(0, 1.01, 0.17);
      const visor = new THREE.Mesh(
        new THREE.BoxGeometry(0.22, 0.05, 0.09),
        new THREE.MeshStandardMaterial({
          color: 0xe0f2fe,
          emissive: 0x38bdf8,
          emissiveIntensity: 1.4,
        }),
      );
      visor.position.set(0, 1.05, 0.18);
      group.add(faceplate, visor);
    } else {
      const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.05, 0.04), blackMat);
      eyeL.position.set(-0.075, 1.04, 0.19);
      const eyeR = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.05, 0.04), blackMat);
      eyeR.position.set(0.075, 1.04, 0.19);
      group.add(eyeL, eyeR);
      if (heroId === 'captain_america') {
        const cowl = new THREE.Mesh(new THREE.CylinderGeometry(0.215, 0.215, 0.2, 14), plastic(0x1d4ed8));
        cowl.position.set(0, 1.11, 0);
        const crest = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.09, 0.04), whiteMat);
        crest.position.set(0, 1.12, 0.21);
        group.add(cowl, crest);
      } else if (heroId === 'thor') {
        const hair = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.24, 0.34), plastic(0xfacc15));
        hair.position.set(0, 1.02, -0.05);
        const helm = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.12, 14), plastic(0x94a3b8, 0.7, 0.25));
        helm.position.set(0, 1.16, 0);
        const wingL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.2, 0.12), whiteMat);
        wingL.position.set(-0.23, 1.19, 0);
        const wingR = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.2, 0.12), whiteMat);
        wingR.position.set(0.23, 1.19, 0);
        group.add(hair, helm, wingL, wingR);
      } else if (heroId === 'hulk') {
        const hair = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.14, 0.4), blackMat);
        hair.position.set(0, 1.2, 0);
        group.add(hair);
      } else if (heroId === 'tom') {
        const beanieBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.11, 14), plastic(0x451822));
        beanieBrim.position.set(0, 1.15, 0);
        const beanieTop = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.21, 0.14, 14), plastic(0x6f2939));
        beanieTop.position.set(0, 1.25, 0);
        const rimTop = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.025, 0.03), plastic(0xcbd5e1, 0.5, 0.2));
        rimTop.position.set(0, 1.08, 0.205);
        const lensMat = new THREE.MeshStandardMaterial({
          color: 0xe0f2fe,
          transparent: true,
          opacity: 0.45,
          roughness: 0.1,
        });
        const lensL = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.08, 0.02), lensMat);
        lensL.position.set(-0.08, 1.04, 0.205);
        const lensR = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.08, 0.02), lensMat);
        lensR.position.set(0.08, 1.04, 0.205);
        group.add(beanieBrim, beanieTop, rimTop, lensL, lensR);
      } else if (heroId === 'doctor_strange') {
        const hair = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.12, 0.42), blackMat);
        hair.position.set(0, 1.19, 0);
        const collar = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.16, 0.16), plastic(0xdc2626));
        collar.position.set(0, 0.9, -0.14);
        group.add(hair, collar);
      }
    }

    group.add(leftLeg, rightLeg, waist, torsoMesh, leftArm, rightArm, head, stud);
    group.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) {
        o.castShadow = !this.isSoftwareGl;
      }
    });

    return {
      group,
      leftLeg,
      rightLeg,
      leftArm,
      rightArm,
      torsoMesh,
      torsoHex: torsoColor,
      weaponGroup,
    };
  }

  private buildThirdPersonTomModel(
    theme: GameTheme = 'minecraft',
    legoHero: LegoHeroId = 'iron_man',
    playerCharacter: PlayableCharacterId = 'tom',
  ) {
    this.clearGroup(this.tomGroup);
    this.clearGroup(this.tomLeftLeg);
    this.clearGroup(this.tomRightLeg);
    this.clearGroup(this.tomLeftArm);
    this.clearGroup(this.tomRightArm);
    this.clearGroup(this.tomPickaxeGroup);
    this.tomGroup.scale.setScalar(1);

    if (theme === 'lego') {
      const built = this.buildLegoMinifigComposite(legoHero, true);
      built.group.children.slice().forEach((child) => {
        if (child === built.leftLeg) {
          this.tomLeftLeg.position.copy(built.leftLeg.position);
          built.leftLeg.children.slice().forEach((c) => this.tomLeftLeg.add(c));
          this.tomGroup.add(this.tomLeftLeg);
        } else if (child === built.rightLeg) {
          this.tomRightLeg.position.copy(built.rightLeg.position);
          built.rightLeg.children.slice().forEach((c) => this.tomRightLeg.add(c));
          this.tomGroup.add(this.tomRightLeg);
        } else if (child === built.leftArm) {
          this.tomLeftArm.position.copy(built.leftArm.position);
          built.leftArm.children.slice().forEach((c) => this.tomLeftArm.add(c));
          this.tomGroup.add(this.tomLeftArm);
        } else if (child === built.rightArm) {
          this.tomRightArm.position.copy(built.rightArm.position);
          built.rightArm.children.slice().forEach((c) => {
            if (c === built.weaponGroup) {
              c.children.slice().forEach((w) => this.tomPickaxeGroup.add(w));
              this.tomRightArm.add(this.tomPickaxeGroup);
            } else {
              this.tomRightArm.add(c);
            }
          });
          this.tomGroup.add(this.tomRightArm);
        } else {
          this.tomGroup.add(child);
        }
      });
      this.tomTorsoMesh = built.torsoMesh;
      this.tomTorsoBaseColor = built.torsoHex;
      return;
    }

    const mat = (color: number, roughness = 0.78) =>
      new THREE.MeshStandardMaterial({ color, roughness });

    const isSven = playerCharacter === 'sven';

    let pantsHex = 0x504e37;
    let bootHex = 0x27272a;
    let jacketHex = 0x5e5b41;
    let skinHex = 0xf5b98b;
    if (playerCharacter === 'isa') {
      pantsHex = 0xdb2777;
      bootHex = 0x9d174d;
      jacketHex = 0xf472b6;
      skinHex = 0xfde0c2;
    } else if (playerCharacter === 'jet') {
      pantsHex = 0x0f172a;
      bootHex = 0x020617;
      jacketHex = 0x111827;
      skinHex = 0xf5b98b;
    } else if (playerCharacter === 'sylvia') {
      pantsHex = 0x1e3a8a;
      bootHex = 0x451a03;
      jacketHex = 0x0d9488;
      skinHex = 0xfde0c2;
    } else if (playerCharacter === 'jil') {
      pantsHex = 0xe0f2fe;
      bootHex = 0xffffff;
      jacketHex = 0xffffff;
      skinHex = 0xfde0c2;
    } else if (playerCharacter === 'sven') {
      pantsHex = 0x1e293b;
      bootHex = 0x0f172a;
      jacketHex = 0x1d4ed8;
      skinHex = 0xf5b98b;
    }

    this.tomTorsoBaseColor = jacketHex;
    const pantsMat = mat(pantsHex, 0.8);
    const bootMat = mat(bootHex, 0.85);
    const jacketMat = mat(jacketHex, 0.75);
    const skinMat = mat(skinHex, 0.75);
    const eyeMat = mat(0x1e293b, 0.4);

    const legGeo = new THREE.BoxGeometry(0.2, 0.3, 0.22);
    const bootGeo = new THREE.BoxGeometry(0.21, 0.09, 0.26);

    const lLeg = new THREE.Mesh(legGeo, pantsMat);
    lLeg.position.y = -0.15;
    const lBoot = new THREE.Mesh(bootGeo, bootMat);
    lBoot.position.set(0, -0.34, 0.02);
    this.tomLeftLeg.position.set(-0.12, 0.38, 0);
    this.tomLeftLeg.add(lLeg, lBoot);

    const rLeg = new THREE.Mesh(legGeo, pantsMat);
    rLeg.position.y = -0.15;
    const rBoot = new THREE.Mesh(bootGeo, bootMat);
    rBoot.position.set(0, -0.34, 0.02);
    this.tomRightLeg.position.set(0.12, 0.38, 0);
    this.tomRightLeg.add(rLeg, rBoot);

    this.tomTorsoMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.44, 0.28),
      jacketMat,
    );
    this.tomTorsoMesh.position.set(0, 0.6, 0);

    const sleeveGeo = new THREE.BoxGeometry(0.15, 0.26, 0.17);
    const handGeo = new THREE.BoxGeometry(0.12, 0.11, 0.13);

    const lSleeve = new THREE.Mesh(sleeveGeo, jacketMat);
    lSleeve.position.y = -0.11;
    const lHand = new THREE.Mesh(handGeo, skinMat);
    lHand.position.y = -0.28;
    this.tomLeftArm.position.set(-0.31, 0.78, 0);
    this.tomLeftArm.add(lSleeve, lHand);

    const rSleeve = new THREE.Mesh(sleeveGeo, jacketMat);
    rSleeve.position.y = -0.11;
    const rHand = new THREE.Mesh(handGeo, skinMat);
    rHand.position.y = -0.28;
    this.tomRightArm.position.set(0.31, 0.78, 0);
    this.tomRightArm.add(rSleeve, rHand);

    let weapon: THREE.Group;
    if (playerCharacter === 'isa') weapon = this.buildFlowerWandMeshGroup(0.95);
    else if (playerCharacter === 'jet') weapon = this.buildLawBookMeshGroup(0.95);
    else if (playerCharacter === 'sylvia') weapon = this.buildStarStaffMeshGroup(0.95);
    else if (playerCharacter === 'jil') weapon = this.buildNurseStaffMeshGroup(0.95);
    else if (isSven) weapon = this.buildElectricWeaponMeshGroup(0.95);
    else weapon = this.buildMagicHoeMeshGroup(0.95);
    weapon.position.set(0, -0.28, 0.12);
    weapon.rotation.x = Math.PI / 2.2;
    this.tomPickaxeGroup.add(weapon);
    this.tomRightArm.add(this.tomPickaxeGroup);

    const head = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.36, 0.4), skinMat);
    head.position.set(0, 1.0, 0);
    const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.03), eyeMat);
    eyeL.position.set(-0.09, 1.03, 0.195);
    const eyeR = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.03), eyeMat);
    eyeR.position.set(0.09, 1.03, 0.195);

    this.tomGroup.add(
      this.tomLeftLeg,
      this.tomRightLeg,
      this.tomTorsoMesh,
      this.tomLeftArm,
      this.tomRightArm,
      head,
      eyeL,
      eyeR,
    );

    if (playerCharacter === 'tom') {
      const kneePadMat = mat(0x1f2937, 0.7);
      const hoodMat = mat(0x45432f, 0.8);
      const zipMat = mat(0x18181b, 0.5);
      const redAccentMat = mat(0xdc2626, 0.5);
      const beanieMat = mat(0x6f2939, 0.75);
      const beanieBrimMat = mat(0x451822, 0.8);
      const lightFrameMat = new THREE.MeshStandardMaterial({
        color: 0xcbd5e1,
        roughness: 0.25,
        metalness: 0.5,
      });
      const lensGlassMat = new THREE.MeshStandardMaterial({
        color: 0xe0f2fe,
        transparent: true,
        opacity: 0.35,
        roughness: 0.1,
      });
      const lKnee = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.11, 0.05), kneePadMat);
      lKnee.position.set(0, -0.18, 0.1);
      this.tomLeftLeg.add(lKnee);
      const rKnee = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.11, 0.05), kneePadMat);
      rKnee.position.set(0, -0.18, 0.1);
      this.tomRightLeg.add(rKnee);
      const zipper = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.42, 0.02), zipMat);
      zipper.position.set(0, 0.6, 0.145);
      const zipPull = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.06, 0.03), redAccentMat);
      zipPull.position.set(0, 0.77, 0.15);
      const hood = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.14, 0.16), hoodMat);
      hood.position.set(0, 0.85, -0.12);
      const lensL = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.08, 0.02), lensGlassMat);
      lensL.position.set(-0.09, 1.03, 0.215);
      const lensR = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.08, 0.02), lensGlassMat);
      lensR.position.set(0.09, 1.03, 0.215);
      const rimTop = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.02, 0.025), lightFrameMat);
      rimTop.position.set(0, 1.075, 0.215);
      const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.02, 0.025), lightFrameMat);
      bridge.position.set(0, 1.04, 0.215);
      const beanieBrim = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.1, 0.44), beanieBrimMat);
      beanieBrim.position.set(0, 1.18, 0);
      const beanieCrown = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.15, 0.38), beanieMat);
      beanieCrown.position.set(0, 1.29, 0);
      this.tomGroup.add(zipper, zipPull, hood, lensL, lensR, rimTop, bridge, beanieBrim, beanieCrown);
    } else if (playerCharacter === 'isa') {
      const hairMat = mat(0xb4833e, 0.7);
      const crownMat = new THREE.MeshStandardMaterial({
        color: 0xfde047,
        emissive: 0xca8a04,
        emissiveIntensity: 0.35,
        metalness: 0.7,
        roughness: 0.2,
      });
      const skirt = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.28, 0.34), mat(0xdb2777));
      skirt.position.set(0, 0.34, 0);
      const hairBack = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.48, 0.16), hairMat);
      hairBack.position.set(0, 0.92, -0.15);
      const hairTop = new THREE.Mesh(new THREE.BoxGeometry(0.43, 0.12, 0.43), hairMat);
      hairTop.position.set(0, 1.2, 0);
      const crown = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.12, 0.24), crownMat);
      crown.position.set(0, 1.32, 0);
      this.tomGroup.add(skirt, hairBack, hairTop, crown);
    } else if (playerCharacter === 'jet') {
      const collar = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.28, 0.04), mat(0xf8fafc));
      collar.position.set(0, 0.67, 0.14);
      const hairTop = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.13, 0.42), mat(0x5c2d16));
      hairTop.position.set(0, 1.2, 0);
      const hairBack = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.32, 0.14), mat(0x451a03));
      hairBack.position.set(0, 0.98, -0.16);
      this.tomGroup.add(collar, hairTop, hairBack);
    } else if (playerCharacter === 'sylvia') {
      const hairMat = mat(0x92400e, 0.72);
      const brooch = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.04), mat(0xfacc15, 0.25));
      brooch.position.set(0, 0.68, 0.145);
      const hairTop = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.13, 0.42), hairMat);
      hairTop.position.set(0, 1.2, 0);
      const hairBack = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.15), hairMat);
      hairBack.position.set(0, 0.94, -0.15);
      this.tomGroup.add(brooch, hairTop, hairBack);
    } else if (playerCharacter === 'jil') {
      const trim = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.12, 0.3), mat(0x38bdf8));
      trim.position.set(0, 0.76, 0);
      const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.14, 0.03), mat(0xdc2626));
      crossV.position.set(0, 0.58, 0.15);
      const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.06, 0.03), mat(0xdc2626));
      crossH.position.set(0, 0.58, 0.15);
      const hairBack = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.32, 0.14), mat(0x854d0e));
      hairBack.position.set(0, 0.98, -0.16);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.14, 0.24), mat(0xffffff));
      cap.position.set(0, 1.24, 0);
      const capCross = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.03), mat(0xdc2626));
      capCross.position.set(0, 1.25, 0.13);
      this.tomGroup.add(trim, crossV, crossH, hairBack, cap, capCross);
    } else if (isSven) {
      const vest = new THREE.Mesh(new THREE.BoxGeometry(0.49, 0.36, 0.31), mat(0xfacc15, 0.45));
      vest.position.set(0, 0.61, 0);
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.08, 0.32), mat(0xf97316, 0.4));
      stripe.position.set(0, 0.54, 0);
      const helmBase = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.12, 0.48), mat(0xeab308, 0.35));
      helmBase.position.set(0, 1.2, 0.02);
      const helmTop = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.1, 0.38), mat(0xfacc15, 0.35));
      helmTop.position.set(0, 1.29, 0);
      const badge = new THREE.Mesh(
        new THREE.BoxGeometry(0.1, 0.1, 0.04),
        new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.9 }),
      );
      badge.position.set(0, 1.24, 0.23);
      const beard = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.08, 0.05), mat(0x92400e));
      beard.position.set(0, 0.87, 0.19);
      this.tomGroup.add(vest, stripe, helmBase, helmTop, badge, beard);
    }

    this.tomGroup.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) {
        o.castShadow = !this.isSoftwareGl;
      }
    });
  }

  private getTileMatKey(tile: number, level: number): string {
    if (tile === 1) return level === 1 ? 'grass' : 'netherrack';
    if (tile === 2) return level === 1 ? 'dirt' : 'netherBrick';
    if (tile === 3) return level === 1 ? 'stone' : 'netherBrick';
    if (tile === 4) return 'planks';
    if (tile === 5 || tile === 6) return 'question';
    if (tile === 7) return 'emptyBlock';
    if (tile === 8) return 'pipeTop';
    if (tile === 9) return 'pipeBody';
    if (tile === 10) return 'obsidian';
    if (tile === 11) return 'letterChest';
    if (tile === 12) return 'slimeBlock';
    if (tile === 13) return 'tnt';
    if (tile === 14) return 'mineableRock';
    if (tile === 15) return 'redstoneBlock';
    if (tile === 16) return 'superTnt';
    if (tile === 17) return 'goldBrick';
    return 'stone';
  }

  private isDynamicTile(tile: number): boolean {
    return (
      tile === 4 ||
      tile === 5 ||
      tile === 6 ||
      tile === 7 ||
      tile === 11 ||
      tile === 12 ||
      tile === 13 ||
      tile === 14 ||
      tile === 15 ||
      tile === 16
    );
  }

  private clearGroup(group: THREE.Group) {
    while (group.children.length > 0) {
      const child = group.children[0];
      group.remove(child);
    }
  }

  private rebuildSceneForLevel(sync: ThreeWorldSyncState) {
    if (this.currentTheme !== sync.theme) {
      this.initTexturesAndMaterials(sync.theme);
    }
    if (
      this.currentTheme !== sync.theme ||
      this.currentLegoHero !== sync.legoHero ||
      this.currentCharacter !== sync.playerCharacter
    ) {
      this.currentLegoHero = sync.legoHero;
      this.currentCharacter = sync.playerCharacter;
      this.buildFirstPersonViewModel(sync.theme, sync.legoHero, sync.playerCharacter);
      this.buildThirdPersonTomModel(sync.theme, sync.legoHero, sync.playerCharacter);
    }
    this.builtLevelSignature = `${sync.level}:${sync.buildId}:${sync.theme}:${sync.legoHero}:${sync.playerCharacter}`;
    this.knownRedstoneActiveIds.clear();
    sync.redstoneSystems.forEach((rs) => {
      if (rs.activated) this.knownRedstoneActiveIds.add(rs.id);
    });

    this.clearGroup(this.worldGroup);
    this.clearGroup(this.dynamicBlocksGroup);
    this.clearGroup(this.entitiesGroup);
    this.clearGroup(this.decorGroup);

    this.dynamicBlockMeshes.clear();
    this.diamondMeshes.clear();
    this.slimeballMeshes.clear();
    this.swampBlockMeshes.clear();
    this.pickaxePickupMeshes.clear();
    this.letterPickupMeshes.clear();
    this.powerupMeshes.clear();
    this.enemyMeshes.clear();
    this.fireballMeshes.clear();
    this.ghastGroup = null;
    this.button3DGroup = null;
    this.button3DCap = null;
    this.return2DGroup = null;
    this.return2DPlane = null;
    this.checkpointFlagMesh = null;
    this.goalFlagMesh = null;
    this.blockadeGroup = null;
    this.portalPlaneMesh = null;
    this.redstoneLeverArms.clear();
    this.redstoneLeverKnobs.clear();
    this.redstoneWireMeshes.clear();
    this.poisonMushroomGroups.clear();

    if (sync.level === 1) {
      this.scene.background = new THREE.Color(0x60a5fa);
      this.scene.fog = new THREE.FogExp2(0x93c5fd, 0.018);
      this.hemiLight.color.setHex(0xbae6fd);
      this.hemiLight.groundColor.setHex(0x4b3b2c);
      this.keyLight.color.setHex(0xfff1d6);
      this.keyLight.intensity = 1.6;
      this.showcasePointLight.color.setHex(0xfde047);
      (this.ambientInstanced.material as THREE.MeshStandardMaterial).emissive.setHex(0xfde047);
    } else {
      this.scene.background = new THREE.Color(0x280710);
      this.scene.fog = new THREE.FogExp2(0x3a0916, 0.022);
      this.hemiLight.color.setHex(0xfb7185);
      this.hemiLight.groundColor.setHex(0x450a0a);
      this.keyLight.color.setHex(0xffedd5);
      this.keyLight.intensity = 1.4;
      this.showcasePointLight.color.setHex(0xf97316);
      (this.ambientInstanced.material as THREE.MeshStandardMaterial).emissive.setHex(0xf97316);
    }

    const staticBuckets = new Map<string, THREE.Matrix4[]>();
    const pushStatic = (
      matKey: string,
      x: number,
      y: number,
      z: number,
      sx = 1,
      sy = 1,
      sz = 1,
    ) => {
      if (!staticBuckets.has(matKey)) staticBuckets.set(matKey, []);
      _dummy.position.set(x, y, z);
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.set(sx, sy, sz);
      _dummy.updateMatrix();
      staticBuckets.get(matKey)!.push(_dummy.matrix.clone());
    };

    for (let r = 0; r < LEVEL_ROWS; r++) {
      const worldY = LEVEL_ROWS - 0.5 - r;
      for (let c = 0; c < LEVEL_COLS; c++) {
        const tile = sync.grid[r][c];
        if (!tile) continue;

        if (this.isDynamicTile(tile)) {
          const mat = this.materialCache.get(this.getTileMatKey(tile, sync.level))!;
          const list: THREE.Mesh[] = [];
          for (const zLane of [-1, 0, 1]) {
            const mesh = new THREE.Mesh(this.unitBoxGeo, mat);
            mesh.position.set(c + 0.5, worldY, zLane);
            mesh.castShadow = !this.isSoftwareGl;
            mesh.receiveShadow = true;
            this.dynamicBlocksGroup.add(mesh);
            list.push(mesh);
          }
          this.dynamicBlockMeshes.set(`${c},${r}`, list);
        } else {
          const matKey = this.getTileMatKey(tile, sync.level);
          for (const zLane of [-1, 0, 1]) {
            pushStatic(matKey, c + 0.5, worldY, zLane);
          }
        }
      }
    }

    const groundMatKey = sync.level === 1 ? 'grass' : 'netherrack';
    const subMatKey = sync.level === 1 ? 'dirt' : 'netherBrick';
    for (let c = -8; c < LEVEL_COLS + 12; c += 1) {
      // Leave dramatic open canyon under the Level 2 Nether bridge (cols 80..PORTAL_2D_COL)
      if (sync.level === 2 && c >= 80 && c <= PORTAL_2D_COL) continue;
      const inBoundsCol = Math.max(0, Math.min(LEVEL_COLS - 1, c));
      const isPitCol =
        sync.grid[13][inBoundsCol] === 0 && sync.grid[14][inBoundsCol] === 0;
      if (isPitCol) continue;

      for (const zSign of [-1, 1]) {
        for (let zDist = 2; zDist <= 12; zDist++) {
          const zPos = zSign * zDist;
          const hillExtra = zDist >= 6 && (c + zDist) % 7 < 3 ? 1 : 0;
          pushStatic(groundMatKey, c + 0.5, 1.5 + hillExtra, zPos);
          if (hillExtra > 0) {
            pushStatic(subMatKey, c + 0.5, 0.5, zPos);
          }
        }
      }
    }

    for (const [matKey, matrices] of staticBuckets.entries()) {
      const mat = this.materialCache.get(matKey)!;
      const inst = new THREE.InstancedMesh(this.unitBoxGeo, mat, matrices.length);
      inst.castShadow = !this.isSoftwareGl;
      inst.receiveShadow = true;
      matrices.forEach((m, idx) => inst.setMatrixAt(idx, m));
      inst.instanceMatrix.needsUpdate = true;
      inst.computeBoundingSphere();
      this.worldGroup.add(inst);
    }

    if (sync.theme === 'lego') {
      const studPositions: Array<{ x: number; y: number; z: number; hex: number }> = [];
      for (let r = 0; r < LEVEL_ROWS; r++) {
        const worldY = LEVEL_ROWS - r;
        for (let c = 0; c < LEVEL_COLS; c++) {
          const tile = sync.grid[r][c];
          if (!tile || (r > 0 && sync.grid[r - 1][c] !== 0) || tile === 9) continue;
          const studHex =
            tile === 1
              ? sync.level === 1
                ? 0x16a34a
                : 0xf59e0b
              : tile === 17
                ? 0xeab308
                : tile === 10
                  ? 0x1e1b4b
                  : sync.level === 1
                    ? 0x94a3b8
                    : 0x581c2b;
          for (const zLane of [-1, 0, 1]) {
            for (const sx of [-0.25, 0.25]) {
              for (const sz of [-0.25, 0.25]) {
                studPositions.push({
                  x: c + 0.5 + sx,
                  y: worldY + 0.05,
                  z: zLane + sz,
                  hex: studHex,
                });
              }
            }
          }
        }
      }
      if (studPositions.length > 0) {
        const studMat = new THREE.MeshStandardMaterial({
          color: 0xffffff,
          roughness: 0.24,
          metalness: 0.08,
        });
        const studInst = new THREE.InstancedMesh(
          this.studGeo,
          studMat,
          studPositions.length,
        );
        studPositions.forEach((sp, i) => {
          _dummy.position.set(sp.x, sp.y, sp.z);
          _dummy.rotation.set(0, 0, 0);
          _dummy.scale.set(1, 1, 1);
          _dummy.updateMatrix();
          studInst.setMatrixAt(i, _dummy.matrix);
          _color.setHex(sp.hex);
          studInst.setColorAt(i, _color);
        });
        studInst.instanceMatrix.needsUpdate = true;
        if (studInst.instanceColor) studInst.instanceColor.needsUpdate = true;
        studInst.computeBoundingSphere();
        this.worldGroup.add(studInst);
      }
    }

    this.buildOutdoorScenery(sync);
    this.buildShowcaseArches(sync);
    if (sync.poisonMushrooms.length > 0) {
      this.buildDangerChampignonsGate();
    }
    this.buildPoisonMushrooms(sync.poisonMushrooms);

    if (sync.level === 2) {
      const lavaMat = new THREE.MeshStandardMaterial({
        color: 0xea580c,
        emissive: 0xf97316,
        emissiveIntensity: 1.0,
        roughness: 0.25,
      });
      const lavaPlane = new THREE.Mesh(
        new THREE.PlaneGeometry(LEVEL_COLS + 20, 32),
        lavaMat,
      );
      lavaPlane.rotation.x = -Math.PI / 2;
      lavaPlane.position.set(LEVEL_COLS / 2, 0.35, 0);
      this.decorGroup.add(lavaPlane);
    }

    if (sync.threeDButton) {
      this.build3DButtonPedestal(sync.threeDButton);
    }
    if (sync.return2DPortal) {
      this.buildReturn2DPortal(sync.return2DPortal);
    }
    this.buildCheckpointAndCastle(sync);

    sync.redstoneSystems.forEach((rs) => {
      this.buildRedstoneObjects(rs, sync.theme);
    });

    if (sync.theme === 'lego') {
      const cameoAllies: LegoHeroId[] = ['captain_america', 'thor', 'hulk', 'tom', 'doctor_strange'];
      [83, 123].forEach((col, i) => {
        const allyId = cameoAllies.find((h, idx) => idx >= i && h !== sync.legoHero) ?? 'thor';
        const ally = this.buildLegoMinifigComposite(allyId, allyId === 'thor' || allyId === 'tom');
        ally.group.position.set(col + 0.5, 2.0, i % 2 === 0 ? -1.85 : 1.85);
        ally.group.rotation.y = i % 2 === 0 ? 0.35 : Math.PI - 0.35;
        ally.leftArm.rotation.x = -0.8;
        this.decorGroup.add(ally.group);
      });
    }

    this.syncDynamicEntities(sync);
  }

  private buildDangerChampignonsGate() {
    // Opvallende 3D waarschuwingspoort bij het begin van het champignonpad (kolom 85)
    const gate = new THREE.Group();
    const darkMat = new THREE.MeshStandardMaterial({
      color: 0x18181b,
      roughness: 0.75,
      metalness: 0.2,
    });
    const hazardMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xca8a04,
      emissiveIntensity: 0.35,
      roughness: 0.35,
      metalness: 0.45,
    });
    const purpleCapMat = new THREE.MeshStandardMaterial({
      color: 0xa855f7,
      emissive: 0x7e22ce,
      emissiveIntensity: 0.45,
      roughness: 0.4,
    });
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.7 });

    for (const zSide of [-1.95, 1.95]) {
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.45, 0.95), darkMat);
      base.position.set(0, 0.225, zSide);
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.65, 3.6, 0.65), darkMat);
      pillar.position.set(0, 2.0, zSide);
      const band1 = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.32, 0.7), hazardMat);
      band1.position.set(0, 1.1, zSide);
      const band2 = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.32, 0.7), hazardMat);
      band2.position.set(0, 2.5, zSide);

      // Klein champignon-icoon bovenop de pilaar
      const miniStalk = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.28, 0.22), whiteMat);
      miniStalk.position.set(0, 4.3, zSide);
      const miniCap = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.22, 0.46), purpleCapMat);
      miniCap.position.set(0, 4.52, zSide);

      gate.add(base, pillar, band1, band2, miniStalk, miniCap);
    }

    const topBeam = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.15, 4.6), darkMat);
    topBeam.position.set(0, 3.65, 0);
    const trimTop = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.16, 4.7), hazardMat);
    trimTop.position.set(0, 4.28, 0);
    const trimBot = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.14, 4.7), hazardMat);
    trimBot.position.set(0, 3.04, 0);

    // Duidelijk "DANGER CHAMPIGNONS" poortbord
    const signCanvas = document.createElement('canvas');
    signCanvas.width = 512;
    signCanvas.height = 128;
    const g = signCanvas.getContext('2d')!;
    g.fillStyle = '#111827';
    g.fillRect(0, 0, 512, 128);
    g.fillStyle = '#facc15';
    for (let sx = 0; sx < 512; sx += 32) {
      g.fillRect(sx, 0, 16, 12);
      g.fillRect(sx + 16, 116, 16, 12);
    }
    g.fillStyle = '#dc2626';
    g.font = '900 34px "Courier New", monospace';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('⚠ DANGER ⚠', 256, 44);
    g.fillStyle = '#fde047';
    g.font = '900 40px "Courier New", monospace';
    g.fillText('CHAMPIGNONS!', 256, 88);

    const signTex = this.makeCanvasTexture(signCanvas);
    const signMat = new THREE.MeshBasicMaterial({ map: signTex });
    const signGeo = new THREE.PlaneGeometry(3.8, 0.96);

    const signFront = new THREE.Mesh(signGeo, signMat);
    signFront.position.set(-0.37, 3.65, 0);
    signFront.rotation.y = -Math.PI / 2;

    const signBack = new THREE.Mesh(signGeo, signMat);
    signBack.position.set(0.37, 3.65, 0);
    signBack.rotation.y = Math.PI / 2;

    gate.add(topBeam, trimTop, trimBot, signFront, signBack);
    gate.position.set(85.2, 2.0, 0);
    this.decorGroup.add(gate);
  }

  private buildShowcaseArches(sync: ThreeWorldSyncState) {
    // Spectacular Triumphal Arches, Glowing Lanterns & Golden Crystal Pedestals along cols 90..125!
    const pillarMat = this.materialCache.get(sync.level === 1 ? 'obsidian' : 'netherBrick')!;
    const trimMat = this.materialCache.get('goldBrick')!;
    const lanternMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: sync.level === 1 ? 0xfacc15 : 0xf97316,
      emissiveIntensity: 1.4,
      roughness: 0.15,
    });
    const crystalMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xeab308,
      emissiveIntensity: 0.75,
      roughness: 0.18,
      metalness: 0.65,
    });

    for (const c of [90, 96, 102, 108, 114, 120, 124]) {
      const arch = new THREE.Group();
      const leftPillar = new THREE.Mesh(new THREE.BoxGeometry(0.9, 5, 0.9), pillarMat);
      leftPillar.position.set(0, 4.5, -2.0);
      const rightPillar = new THREE.Mesh(new THREE.BoxGeometry(0.9, 5, 0.9), pillarMat);
      rightPillar.position.set(0, 4.5, 2.0);
      const topBeam = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.85, 5.2), trimMat);
      topBeam.position.set(0, 7.2, 0);

      const lanternL = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.55, 0.45), lanternMat);
      lanternL.position.set(0, 6.4, -1.35);
      const lanternR = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.55, 0.45), lanternMat);
      lanternR.position.set(0, 6.4, 1.35);

      arch.add(leftPillar, rightPillar, topBeam, lanternL, lanternR);
      arch.position.set(c + 0.5, 0, 0);
      this.decorGroup.add(arch);

      // Decorative golden-stone beacon pillars beside the bridge
      const pedL = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.9, 1.1), pillarMat);
      pedL.position.set(c + 2.5, 2.45, -3.4);
      const crysL = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), crystalMat);
      crysL.position.set(c + 2.5, 3.35, -3.4);
      const pedR = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.9, 1.1), pillarMat);
      pedR.position.set(c + 2.5, 2.45, 3.4);
      const crysR = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), crystalMat);
      crysR.position.set(c + 2.5, 3.35, 3.4);
      this.decorGroup.add(pedL, crysL, pedR, crysR);
    }
  }

  private buildPoisonMushrooms(mushrooms: PoisonMushroom[]) {
    if (mushrooms.length === 0) return;

    const stalkMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.75,
    });
    const rimMat = new THREE.MeshStandardMaterial({
      color: 0x4c1d95,
      roughness: 0.65,
    });
    const spotMat = new THREE.MeshStandardMaterial({
      color: 0xa3e635,
      emissive: 0x84cc16,
      emissiveIntensity: 0.9,
      roughness: 0.25,
    });

    mushrooms.forEach((m) => {
      const grp = new THREE.Group();
      const groundY = LEVEL_ROWS - 1 - m.row; // 2.0 on row 13 bridge

      const stalk = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.48, 0.36), stalkMat);
      stalk.position.set(0, 0.24, 0);

      const underCap = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.12, 0.72), rimMat);
      underCap.position.set(0, 0.48, 0);

      const capMat = new THREE.MeshStandardMaterial({
        color: 0xa855f7,
        emissive: 0x7e22ce,
        emissiveIntensity: 0.55,
        roughness: 0.35,
      });

      const capMain = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.32, 0.84), capMat);
      capMain.position.set(0, 0.68, 0);

      const capTop = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.16, 0.62), capMat);
      capTop.position.set(0, 0.9, 0);

      // Toxic neon-lime spots around the mushroom cap
      const spotPositions: Array<[number, number, number]> = [
        [-0.24, 0.92, -0.18],
        [0.2, 0.92, 0.2],
        [-0.43, 0.68, 0.15],
        [0.43, 0.7, -0.16],
        [0.16, 0.7, 0.43],
        [-0.18, 0.68, -0.43],
      ];
      spotPositions.forEach(([sx, sy, sz]) => {
        const spot = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 0.14), spotMat);
        spot.position.set(sx, sy, sz);
        grp.add(spot);
      });

      grp.add(stalk, underCap, capMain, capTop);
      grp.position.set(m.col + 0.5, groundY, m.lane);
      grp.visible = !m.destroyed;
      grp.traverse((o) => {
        if ((o as THREE.Mesh).isMesh) {
          o.castShadow = !this.isSoftwareGl;
        }
      });
      this.poisonMushroomGroups.set(m.id, { grp, capMat, groundY });
      this.decorGroup.add(grp);
    });
  }

  private buildOutdoorScenery(sync: ThreeWorldSyncState) {
    const trunkMat = new THREE.MeshStandardMaterial({
      color: sync.level === 1 ? 0x6b4423 : 0x3b0764,
      roughness: 0.9,
    });
    const leavesMat = new THREE.MeshStandardMaterial({
      color: sync.level === 1 ? 0x228b22 : 0x991b1b,
      roughness: 0.85,
    });

    const treeCols: Array<{ x: number; z: number; scale: number }> = [];
    for (let c = 2; c < LEVEL_COLS - 4; c += 9) {
      if (sync.level === 2 && c >= 78 && c <= PORTAL_2D_COL + 2) continue;
      const isPitCol = sync.grid[13][c] === 0;
      if (isPitCol) continue;
      treeCols.push({ x: c + 0.5, z: -4.6 - (c % 3) * 1.4, scale: 0.88 + (c % 5) * 0.06 });
      treeCols.push({ x: c + 3.5, z: 4.8 + ((c + 1) % 3) * 1.4, scale: 0.9 + ((c + 2) % 4) * 0.06 });
    }

    if (treeCols.length > 0) {
      const trunkInst = new THREE.InstancedMesh(this.unitBoxGeo, trunkMat, treeCols.length * 3);
      const leavesInst = new THREE.InstancedMesh(this.unitBoxGeo, leavesMat, treeCols.length * 2);
      let tIdx = 0;
      let lIdx = 0;

      treeCols.forEach((t, i) => {
        for (let h = 0; h < 3; h++) {
          _dummy.position.set(t.x, 2.5 + h * t.scale, t.z);
          _dummy.scale.set(0.75 * t.scale, t.scale, 0.75 * t.scale);
          _dummy.updateMatrix();
          trunkInst.setMatrixAt(tIdx++, _dummy.matrix);
        }
        _dummy.position.set(t.x, 2.5 + 3.1 * t.scale, t.z);
        _dummy.scale.set(2.5 * t.scale, 1.5 * t.scale, 2.5 * t.scale);
        _dummy.updateMatrix();
        leavesInst.setMatrixAt(lIdx, _dummy.matrix);
        _color.setHSL(sync.level === 1 ? 0.33 : 0.98, 0.65, 0.32 + (i % 4) * 0.04);
        leavesInst.setColorAt(lIdx++, _color);

        _dummy.position.set(t.x, 2.5 + 4.3 * t.scale, t.z);
        _dummy.scale.set(1.5 * t.scale, 1.1 * t.scale, 1.5 * t.scale);
        _dummy.updateMatrix();
        leavesInst.setMatrixAt(lIdx, _dummy.matrix);
        leavesInst.setColorAt(lIdx++, _color);
      });

      trunkInst.instanceMatrix.needsUpdate = true;
      trunkInst.computeBoundingSphere();
      leavesInst.instanceMatrix.needsUpdate = true;
      if (leavesInst.instanceColor) leavesInst.instanceColor.needsUpdate = true;
      leavesInst.computeBoundingSphere();
      this.decorGroup.add(trunkInst, leavesInst);
    }

    const cloudMat = new THREE.MeshStandardMaterial({
      color: sync.level === 1 ? 0xffffff : 0xfb923c,
      roughness: 0.95,
      transparent: sync.level === 2,
      opacity: sync.level === 2 ? 0.45 : 1,
    });
    const cloudInst = new THREE.InstancedMesh(this.unitBoxGeo, cloudMat, 30);
    for (let i = 0; i < 30; i++) {
      _dummy.position.set(i * 6 + 4, 15.5 + (i % 3) * 1.4, (i % 2 === 0 ? -1 : 1) * (5 + (i % 4) * 2.5));
      _dummy.scale.set(4.5, 0.75, 2.4);
      _dummy.updateMatrix();
      cloudInst.setMatrixAt(i, _dummy.matrix);
    }
    cloudInst.instanceMatrix.needsUpdate = true;
    cloudInst.computeBoundingSphere();
    this.decorGroup.add(cloudInst);

    // Sfeervolle 3D gouden energie-lantaarns langs de rand van de wereld
    const postMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.7 });
    const glowGemMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xeab308,
      emissiveIntensity: 0.9,
      roughness: 0.2,
    });
    const beaconCols = [82, 92, 100, 111, 122, 127];
    beaconCols.forEach((gc, idx) => {
      const sideZ = idx % 2 === 0 ? -1.85 : 1.85;
      const postGrp = new THREE.Group();
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.4, 0.45), postMat);
      base.position.y = 0.2;
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), glowGemMat);
      gem.position.y = 0.62;
      postGrp.add(base, gem);
      postGrp.position.set(gc + 0.5, 2.0, sideZ);
      this.decorGroup.add(postGrp);
    });
  }

  private build3DButtonPedestal(btn: ThreeDButton) {
    const group = new THREE.Group();
    const x = btn.col + 0.5;
    const baseY = LEVEL_ROWS - 1 - btn.row;

    const base = new THREE.Mesh(
      new THREE.BoxGeometry(1.4, 0.3, 1.4),
      this.materialCache.get('stone')!,
    );
    base.position.set(0, 0.15, 0);

    const collar = new THREE.Mesh(
      new THREE.BoxGeometry(1.0, 0.45, 1.0),
      this.materialCache.get('goldBrick')!,
    );
    collar.position.set(0, 0.5, 0);

    const capMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.75,
      roughness: 0.25,
      metalness: 0.35,
    });
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.28, 0.76), capMat);
    cap.position.set(0, 0.85, 0);
    this.button3DCap = cap;

    const sign = new THREE.Mesh(
      new THREE.BoxGeometry(0.75, 0.75, 0.75),
      this.materialCache.get('button3DSign')!,
    );
    sign.position.set(0, 1.85, 0);
    sign.name = 'spinSign';

    group.add(base, collar, cap, sign);
    group.position.set(x, baseY, 0);
    this.button3DGroup = group;
    this.decorGroup.add(group);
  }

  private buildReturn2DPortal(portal: Return2DPortal) {
    const group = new THREE.Group();
    const x = portal.col + 0.5;
    const groundY = 2.0;

    const frameMat = this.materialCache.get('obsidian')!;
    const leftPillar = new THREE.Mesh(new THREE.BoxGeometry(0.65, 3.6, 0.65), frameMat);
    leftPillar.position.set(0, 1.8, -1.45);
    const rightPillar = new THREE.Mesh(new THREE.BoxGeometry(0.65, 3.6, 0.65), frameMat);
    rightPillar.position.set(0, 1.8, 1.45);
    const topBar = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.6, 3.6), frameMat);
    topBar.position.set(0, 3.7, 0);

    const pMat = new THREE.MeshStandardMaterial({
      color: 0x4ade80,
      emissive: 0x16a34a,
      emissiveIntensity: 1.35,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
      roughness: 0.1,
    });
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 3.3), pMat);
    plane.rotation.y = Math.PI / 2;
    plane.position.set(0, 1.75, 0);
    this.return2DPlane = plane;

    const sign = new THREE.Mesh(
      new THREE.BoxGeometry(0.85, 0.85, 0.85),
      this.materialCache.get('portal2DSign')!,
    );
    sign.position.set(0, 4.75, 0);
    sign.name = 'spin2DSign';

    group.add(leftPillar, rightPillar, topBar, plane, sign);
    group.position.set(x, groundY, 0);
    this.return2DGroup = group;
    this.decorGroup.add(group);
  }

  private buildCheckpointAndCastle(sync: ThreeWorldSyncState) {
    const cpX = sync.checkpoint.x / TILE + 0.5;
    const cpY = 2.0;
    const poleMat = new THREE.MeshStandardMaterial({
      color: 0xe5e7eb,
      metalness: 0.7,
      roughness: 0.25,
    });
    const cpPole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.5, 8), poleMat);
    cpPole.position.set(cpX, cpY + 1.25, -1.2);
    const cpFlagMat = new THREE.MeshStandardMaterial({
      color: sync.checkpoint.activated ? 0xef4444 : 0x6b7280,
      roughness: 0.6,
    });
    this.checkpointFlagMesh = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.5, 0.08), cpFlagMat);
    this.checkpointFlagMesh.position.set(cpX + 0.4, cpY + 2.15, -1.2);
    this.decorGroup.add(cpPole, this.checkpointFlagMesh);

    const poleX = sync.flagGoal.x / TILE;
    const goalPole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 10, 10), poleMat);
    goalPole.position.set(poleX, 7.0, 0);
    const finial = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.42, 0.42),
      this.materialCache.get('goldBrick')!,
    );
    finial.position.set(poleX, 12.1, 0);
    const goalFlagMat = new THREE.MeshStandardMaterial({
      color: 0xdc2626,
      emissive: 0x7f1d1d,
      emissiveIntensity: 0.25,
      roughness: 0.5,
    });
    this.goalFlagMesh = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.9, 0.1), goalFlagMat);
    this.goalFlagMesh.position.set(poleX + 0.7, 11.2, 0);
    this.decorGroup.add(goalPole, finial, this.goalFlagMesh);

    const portalMat = new THREE.MeshStandardMaterial({
      color: sync.level === 1 ? 0xa855f7 : 0xfacc15,
      emissive: sync.level === 1 ? 0x9333ea : 0xeab308,
      emissiveIntensity: 1.2,
      roughness: 0.15,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
    });
    this.portalPlaneMesh = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 3.0), portalMat);
    this.portalPlaneMesh.position.set(CASTLE_DOOR_COL + 1.0, 3.5, 1.55);
    const portalSideMesh = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 3.0), portalMat);
    portalSideMesh.rotation.y = Math.PI / 2;
    portalSideMesh.position.set(CASTLE_DOOR_COL - 0.05, 3.5, 0);
    this.decorGroup.add(this.portalPlaneMesh, portalSideMesh);

    if (sync.level === 1) {
      const isLego = sync.theme === 'lego';
      const rescuedIsMario = !isLego && sync.playerCharacter !== 'tom';
      const companionGrp = new THREE.Group();
      const skinMat = new THREE.MeshStandardMaterial({
        color: isLego ? 0xfde047 : 0xfde0c2,
        roughness: isLego ? 0.28 : 0.75,
      });

      if (rescuedIsMario) {
        // 3D Luigi (Mario-karakter vervanging!)
        const overallsMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.6 });
        const greenMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.65 });
        const mustacheMat = new THREE.MeshStandardMaterial({ color: 0x291509, roughness: 0.8 });
        const whiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 });

        const overalls = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.36, 0.3), overallsMat);
        overalls.position.set(0, 0.2, 0);
        const shirt = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.24, 0.3), greenMat);
        shirt.position.set(0, 0.48, 0);
        const head = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.36, 0.38), skinMat);
        head.position.set(0, 0.82, 0);
        const mustache = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.07, 0.06), mustacheMat);
        mustache.position.set(-0.2, 0.74, 0);
        const cap = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.42), greenMat);
        cap.position.set(0, 1.04, 0);
        const brim = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.06, 0.36), greenMat);
        brim.position.set(-0.22, 0.99, 0);
        const emblem = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.1, 0.12), whiteMat);
        emblem.position.set(-0.21, 1.05, 0);
        companionGrp.add(overalls, shirt, head, mustache, cap, brim, emblem);
      } else {
        const dressMat = new THREE.MeshStandardMaterial({ color: 0xec4899, roughness: isLego ? 0.25 : 0.6 });
        const hairMat = new THREE.MeshStandardMaterial({ color: 0xb4833e, roughness: isLego ? 0.35 : 0.7 });
        const crownMat = new THREE.MeshStandardMaterial({
          color: 0xfde047,
          emissive: 0xca8a04,
          emissiveIntensity: 0.35,
          metalness: 0.7,
          roughness: 0.2,
        });

        const skirt = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.56, 0.34), dressMat);
        skirt.position.set(0, 0.36, 0);
        const head = isLego
          ? new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.34, 14), skinMat)
          : new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.36, 0.38), skinMat);
        head.position.set(0, 0.84, 0);
        const hairBack = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.52, 0.42), hairMat);
        hairBack.position.set(0.14, 0.74, 0);
        const hairTop = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.12, 0.42), hairMat);
        hairTop.position.set(0, 1.04, 0);
        const crown = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.12, 0.24), crownMat);
        crown.position.set(0, 1.15, 0);
        companionGrp.add(skirt, head, hairBack, hairTop, crown);
      }
      companionGrp.position.set(CASTLE_DOOR_COL - 2.3, 2.0, 0);
      this.decorGroup.add(companionGrp);
    }

    const bGroup = new THREE.Group();
    const barrierMat = new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0xdc2626,
      emissiveIntensity: 0.75,
      transparent: true,
      opacity: 0.45,
      roughness: 0.2,
      side: THREE.DoubleSide,
    });
    const barrierWall = new THREE.Mesh(new THREE.BoxGeometry(0.35, 12, 3.2), barrierMat);
    barrierWall.position.set(0, 8, 0);
    bGroup.add(barrierWall);
    bGroup.position.set(sync.flagGoal.blockadeX / TILE, 0, 0);
    this.blockadeGroup = bGroup;
    this.decorGroup.add(bGroup);
  }

  private buildRedstoneObjects(rs: RedstoneSystem, theme: GameTheme) {
    const isLego = theme === 'lego';
    const wireMeshes: THREE.Mesh[] = [];
    rs.wireCols.forEach((c) => {
      const mat = new THREE.MeshStandardMaterial({
        color: rs.activated ? (isLego ? 0x38bdf8 : 0xef4444) : isLego ? 0x1e3a8a : 0x7f1d1d,
        emissive: rs.activated ? (isLego ? 0x0284c7 : 0xef4444) : isLego ? 0x0f172a : 0x000000,
        emissiveIntensity: rs.activated ? 0.95 : 0.2,
      });
      const wire = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.08, 0.28), mat);
      wire.position.set(c + 0.5, 2.04, 0);
      wireMeshes.push(wire);
      this.decorGroup.add(wire);
    });
    this.redstoneWireMeshes.set(rs.id, wireMeshes);

    const addLever = (key: string, col: number, row: number, isOn: boolean) => {
      const groundY = LEVEL_ROWS - 1 - row;
      if (isLego) {
        const rimMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35, metalness: 0.6 });
        const plateMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.25, metalness: 0.7 });
        const domeMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.28, metalness: 0.72 });
        const shaftMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.3, metalness: 0.8 });
        const knobMat = new THREE.MeshStandardMaterial({
          color: isOn ? 0x38bdf8 : 0xef4444,
          emissive: isOn ? 0x0284c7 : 0x7f1d1d,
          emissiveIntensity: isOn ? 1.4 : 0.4,
          roughness: 0.2,
          metalness: 0.3,
        });

        const baseRim = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.12, 0.56), rimMat);
        baseRim.position.set(col + 0.5, groundY + 0.06, 0);
        const basePlate = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.16, 0.44), plateMat);
        basePlate.position.set(col + 0.5, groundY + 0.1, 0);
        const dome = new THREE.Mesh(
          new THREE.SphereGeometry(0.2, 12, 10, 0, Math.PI * 2, 0, Math.PI / 2),
          domeMat,
        );
        dome.position.set(col + 0.5, groundY + 0.18, 0);

        const pivot = new THREE.Group();
        pivot.position.set(col + 0.5, groundY + 0.28, 0);
        const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.06, 0.48, 8), shaftMat);
        shaft.position.y = 0.24;
        const knob = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 10), knobMat);
        knob.position.y = 0.52;
        pivot.add(shaft, knob);
        pivot.rotation.z = isOn ? -0.58 : 0.58;

        this.redstoneLeverArms.set(key, pivot);
        this.redstoneLeverKnobs.set(key, knob);
        this.decorGroup.add(baseRim, basePlate, dome, pivot);
      } else {
        const base = new THREE.Mesh(
          new THREE.BoxGeometry(0.5, 0.3, 0.5),
          this.materialCache.get('stone')!,
        );
        base.position.set(col + 0.5, groundY + 0.15, 0);
        const pivot = new THREE.Group();
        pivot.position.set(col + 0.5, groundY + 0.24, 0);
        const armMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.8 });
        const leverMesh = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.6, 0.14), armMat);
        leverMesh.position.y = 0.26;
        pivot.add(leverMesh);
        pivot.rotation.z = isOn ? -0.55 : 0.55;
        this.redstoneLeverArms.set(key, pivot);
        this.decorGroup.add(base, pivot);
      }
    };

    const hasSecond = rs.lever2Col !== undefined && rs.lever2Row !== undefined;
    addLever(rs.id, rs.leverCol, rs.leverRow, hasSecond ? Boolean(rs.lever1Activated) : rs.activated);
    if (hasSecond && rs.lever2Col !== undefined && rs.lever2Row !== undefined) {
      addLever(`${rs.id}:2`, rs.lever2Col, rs.lever2Row, Boolean(rs.lever2Activated));
    }
  }

  private createCreeperGroup(theme: GameTheme): THREE.Group {
    const g = new THREE.Group();
    if (theme === 'lego') {
      // 3D LEGO Green Goblin minifigure
      const purpleMat = new THREE.MeshStandardMaterial({ color: 0x7e22ce, roughness: 0.26 });
      const greenSkinMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.26 });
      const eyeMat = new THREE.MeshStandardMaterial({
        color: 0xfef08a,
        emissive: 0xfacc15,
        emissiveIntensity: 1.2,
      });
      const pumpkinMat = new THREE.MeshStandardMaterial({
        color: 0xf97316,
        emissive: 0xea580c,
        emissiveIntensity: 1.0,
      });
      const legL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.32, 0.2), greenSkinMat);
      legL.position.set(-0.1, 0.16, 0);
      const legR = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.32, 0.2), greenSkinMat);
      legR.position.set(0.1, 0.16, 0);
      const torso = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.42, 0.26), purpleMat);
      torso.position.set(0, 0.53, 0);
      const satchel = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.1, 0.28), new THREE.MeshStandardMaterial({ color: 0x92400e }));
      satchel.position.set(0, 0.45, 0);
      const head = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.32, 12), greenSkinMat);
      head.position.set(0, 0.92, 0);
      const hat = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.28, 10), purpleMat);
      hat.position.set(0, 1.15, -0.04);
      const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.05, 0.04), eyeMat);
      eyeL.position.set(-0.075, 0.93, 0.19);
      const eyeR = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.05, 0.04), eyeMat);
      eyeR.position.set(0.075, 0.93, 0.19);
      const bomb = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), pumpkinMat);
      bomb.position.set(0.28, 0.56, 0.12);
      g.add(legL, legR, torso, satchel, head, hat, eyeL, eyeR, bomb);
    } else {
      const bodyMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.8 });
      const legMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.85 });
      const headMat = this.materialCache.get('creeperFace')!;

      const torso = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.55, 0.35), bodyMat);
      torso.position.set(0, 0.52, 0);
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.45, 0.52), headMat);
      head.position.set(0, 1.0, 0);

      const legFL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.28, 0.18), legMat);
      legFL.position.set(-0.15, 0.14, 0.15);
      const legFR = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.28, 0.18), legMat);
      legFR.position.set(0.15, 0.14, 0.15);
      const legBL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.28, 0.18), legMat);
      legBL.position.set(-0.15, 0.14, -0.15);
      const legBR = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.28, 0.18), legMat);
      legBR.position.set(0.15, 0.14, -0.15);

      g.add(torso, head, legFL, legFR, legBL, legBR);
    }
    g.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) {
        o.castShadow = !this.isSoftwareGl;
      }
    });
    return g;
  }

  private createSlimeGroup(theme: GameTheme): THREE.Group {
    const g = new THREE.Group();
    if (theme === 'lego') {
      // 3D LEGO Doctor Octopus (Doc Ock) met 4 stalen robot-tentakels!
      const suitMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.26 });
      const orangeMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.28 });
      const skinMat = new THREE.MeshStandardMaterial({ color: 0xfde047, roughness: 0.25 });
      const hairMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.4 });
      const steelMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.25, metalness: 0.8 });
      const clawMat = new THREE.MeshStandardMaterial({
        color: 0xef4444,
        emissive: 0xdc2626,
        emissiveIntensity: 0.9,
      });
      const goggleMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.7 });

      const legs = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.3, 0.22), suitMat);
      legs.position.set(0, 0.15, 0);
      const torso = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.42, 0.26), suitMat);
      torso.position.set(0, 0.5, 0);
      const harness = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.26, 0.28), orangeMat);
      harness.position.set(0, 0.52, 0);
      const head = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.3, 12), skinMat);
      head.position.set(0, 0.88, 0);
      const hair = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.38), hairMat);
      hair.position.set(0, 1.03, -0.02);
      const goggleL = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.05, 10), goggleMat);
      goggleL.rotation.x = Math.PI / 2;
      goggleL.position.set(-0.075, 0.89, 0.19);
      const goggleR = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.05, 10), goggleMat);
      goggleR.rotation.x = Math.PI / 2;
      goggleR.position.set(0.075, 0.89, 0.19);
      g.add(legs, torso, harness, head, hair, goggleL, goggleR);

      // 4 stalen tentakels met gloeiende klauwen
      const tentCoords: Array<[number, number, number]> = [
        [-0.36, 0.75, -0.1],
        [0.36, 0.75, -0.1],
        [-0.38, 0.35, -0.12],
        [0.38, 0.35, -0.12],
      ];
      tentCoords.forEach(([tx, ty, tz]) => {
        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, 0.08), steelMat);
        arm.position.set(tx, ty, tz);
        const claw = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.12), clawMat);
        claw.position.set(tx + (tx < 0 ? -0.2 : 0.2), ty, tz + 0.08);
        g.add(arm, claw);
      });
      return g;
    }

    const outerMat = new THREE.MeshStandardMaterial({
      color: 0x4ade80,
      transparent: true,
      opacity: 0.72,
      roughness: 0.18,
    });
    const coreMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.6 });
    const eyeMat = new THREE.MeshStandardMaterial({ color: 0x052e16, roughness: 0.9 });

    const outer = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.72, 0.78), outerMat);
    outer.position.set(0, 0.36, 0);
    const core = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.42, 0.45), coreMat);
    core.position.set(0, 0.34, 0);
    const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.12), eyeMat);
    eyeL.position.set(-0.28, 0.45, -0.16);
    const eyeR = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.12), eyeMat);
    eyeR.position.set(-0.28, 0.45, 0.16);

    g.add(outer, core, eyeL, eyeR);
    return g;
  }

  private createGhastGroup(theme: GameTheme): THREE.Group {
    const g = new THREE.Group();
    if (theme === 'lego') {
      // 3D LEGO Mysterio (zwevende illusieschurk met glazen koepelhelm!)
      const capeMat = new THREE.MeshStandardMaterial({ color: 0x7e22ce, roughness: 0.3 });
      const armorMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.25, metalness: 0.35 });
      const goldMat = this.materialCache.get('goldBrick')!;
      const domeMat = new THREE.MeshStandardMaterial({
        color: 0x99f6e4,
        emissive: 0x14b8a6,
        emissiveIntensity: 1.15,
        roughness: 0.1,
        metalness: 0.25,
        transparent: true,
        opacity: 0.9,
      });

      const torso = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.9, 0.58), armorMat);
      torso.position.set(0, -0.05, 0);
      const cape = new THREE.Mesh(new THREE.BoxGeometry(1.16, 1.35, 0.16), capeMat);
      cape.position.set(0, -0.12, -0.34);
      const claspL = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.1, 10), goldMat);
      claspL.rotation.x = Math.PI / 2;
      claspL.position.set(-0.28, 0.35, 0.32);
      const claspR = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.1, 10), goldMat);
      claspR.rotation.x = Math.PI / 2;
      claspR.position.set(0.28, 0.35, 0.32);
      const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.12, 14), goldMat);
      collar.position.set(0, 0.45, 0);
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.44, 16, 14), domeMat);
      dome.position.set(0, 0.88, 0);

      g.add(torso, cape, claspL, claspR, collar, dome);
    } else {
      const bodyMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.7 });
      const redMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.6 });
      const goldMat = this.materialCache.get('goldBrick')!;

      const body = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.4, 1.4), bodyMat);
      const mijter = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.65, 0.8), redMat);
      mijter.position.set(0, 1.0, 0);
      const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.48, 0.16), goldMat);
      crossV.position.set(0, 1.0, 0);
      g.add(body, mijter, crossV);

      for (let i = 0; i < 4; i++) {
        const tent = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.65, 0.18), bodyMat);
        tent.position.set((i - 1.5) * 0.34, -0.95, 0);
        g.add(tent);
      }
    }
    return g;
  }

  private syncDynamicEntities(sync: ThreeWorldSyncState) {
    const isLego = sync.theme === 'lego';
    for (const [key, meshes] of this.dynamicBlockMeshes.entries()) {
      const [colStr, rowStr] = key.split(',');
      const c = Number(colStr);
      const r = Number(rowStr);
      const tile = sync.grid[r][c];
      const bounce = sync.blockBounces.find((b) => b.col === c && b.row === r);
      const bounceY = bounce ? -bounce.offsetY / TILE : 0;
      const baseY = LEVEL_ROWS - 0.5 - r;

      if (!tile) {
        meshes.forEach((m) => (m.visible = false));
      } else {
        const mat = this.materialCache.get(this.getTileMatKey(tile, sync.level))!;
        meshes.forEach((m) => {
          m.visible = true;
          if (m.material !== mat) m.material = mat;
          m.position.y = baseY + bounceY;
        });
      }
    }

    sync.redstoneSystems.forEach((rs) => {
      const hasSecond = rs.lever2Col !== undefined && rs.lever2Row !== undefined;
      const l1On = hasSecond ? Boolean(rs.lever1Activated) : rs.activated;
      const leverArm1 = this.redstoneLeverArms.get(rs.id);
      if (leverArm1) {
        leverArm1.rotation.z = l1On ? -0.55 : 0.55;
      }
      const knob1 = this.redstoneLeverKnobs.get(rs.id);
      if (knob1 && isLego) {
        const km = knob1.material as THREE.MeshStandardMaterial;
        km.color.setHex(l1On ? 0x38bdf8 : 0xef4444);
        km.emissive.setHex(l1On ? 0x0284c7 : 0x7f1d1d);
        km.emissiveIntensity = l1On ? 1.4 : 0.4;
      }
      const leverArm2 = this.redstoneLeverArms.get(`${rs.id}:2`);
      if (leverArm2) {
        leverArm2.rotation.z = rs.lever2Activated ? -0.55 : 0.55;
      }
      const knob2 = this.redstoneLeverKnobs.get(`${rs.id}:2`);
      if (knob2 && isLego) {
        const km2 = knob2.material as THREE.MeshStandardMaterial;
        const l2On = Boolean(rs.lever2Activated);
        km2.color.setHex(l2On ? 0x38bdf8 : 0xef4444);
        km2.emissive.setHex(l2On ? 0x0284c7 : 0x7f1d1d);
        km2.emissiveIntensity = l2On ? 1.4 : 0.4;
      }

      if (rs.activated && !this.knownRedstoneActiveIds.has(rs.id)) {
        this.knownRedstoneActiveIds.add(rs.id);
        const mat = this.materialCache.get('redstoneBlock')!;
        rs.bridgeCols.forEach((c) => {
          const key = `${c},${rs.bridgeRow}`;
          if (!this.dynamicBlockMeshes.has(key)) {
            const list: THREE.Mesh[] = [];
            const worldY = LEVEL_ROWS - 0.5 - rs.bridgeRow;
            for (const zLane of [-1, 0, 1]) {
              const mesh = new THREE.Mesh(this.unitBoxGeo, mat);
              mesh.position.set(c + 0.5, worldY, zLane);
              this.dynamicBlocksGroup.add(mesh);
              list.push(mesh);
            }
            this.dynamicBlockMeshes.set(key, list);
          }
        });
        const wires = this.redstoneWireMeshes.get(rs.id) ?? [];
        wires.forEach((w) => {
          const m = w.material as THREE.MeshStandardMaterial;
          m.color.setHex(isLego ? 0x38bdf8 : 0xef4444);
          m.emissive.setHex(isLego ? 0x0284c7 : 0xef4444);
          m.emissiveIntensity = isLego ? 1.0 : 0.8;
        });
      }
    });

    sync.poisonMushrooms.forEach((m) => {
      const entry = this.poisonMushroomGroups.get(m.id);
      if (!entry) return;
      entry.grp.visible = !m.destroyed;
      if (!m.destroyed) {
        if (m.hitFlash > 0) {
          entry.grp.scale.set(1.16, 0.82, 1.16);
          entry.capMat.color.setHex(0xfef08a);
          entry.capMat.emissive.setHex(0xf97316);
          entry.capMat.emissiveIntensity = 1.5;
        } else {
          const wobble = m.hits > 0 ? Math.sin(sync.worldTime * 0.2 + m.id) * 0.06 * m.hits : 0;
          entry.grp.scale.set(1, 1, 1);
          entry.grp.rotation.z = wobble;
          if (m.hits >= 2) {
            entry.capMat.color.setHex(0xea580c);
            entry.capMat.emissive.setHex(0xef4444);
            entry.capMat.emissiveIntensity = 0.8 + Math.sin(sync.worldTime * 0.35) * 0.45;
          } else if (m.hits === 1) {
            entry.capMat.color.setHex(0xc026d3);
            entry.capMat.emissive.setHex(0xbe185d);
            entry.capMat.emissiveIntensity = 0.6 + Math.sin(sync.worldTime * 0.16) * 0.25;
          } else {
            entry.capMat.color.setHex(0xa855f7);
            entry.capMat.emissive.setHex(0x7e22ce);
            entry.capMat.emissiveIntensity = 0.45 + Math.sin(sync.worldTime * 0.12) * 0.25;
          }
        }
      }
    });

    sync.diamonds.forEach((d, idx) => {
      let grp = this.diamondMeshes.get(idx);
      if (!grp) {
        grp = new THREE.Group();
        if (isLego) {
          // Goudgeel, gloeiend en magisch Mysterium!
          const mystMat = new THREE.MeshStandardMaterial({
            color: 0xfacc15,
            emissive: 0xeab308,
            emissiveIntensity: 1.05,
            roughness: 0.14,
            metalness: 0.72,
          });
          const ringMat = new THREE.MeshStandardMaterial({
            color: 0xfef9c3,
            emissive: 0xfde047,
            emissiveIntensity: 1.35,
            roughness: 0.12,
          });
          const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), mystMat);
          const halo = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.03, 6, 16), ringMat);
          halo.rotation.x = Math.PI / 3;
          grp.add(core, halo);
        } else {
          const mat = new THREE.MeshStandardMaterial({
            color: 0x38bdf8,
            emissive: 0x0284c7,
            emissiveIntensity: 0.55,
            roughness: 0.12,
            metalness: 0.65,
          });
          const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), mat);
          grp.add(core);
        }
        this.diamondMeshes.set(idx, grp);
        this.entitiesGroup.add(grp);
      }
      grp.visible = !d.collected;
      if (!d.collected) {
        const bob = Math.sin(sync.worldTime * 0.1 + d.bobOffset) * 0.12;
        grp.position.set(
          (d.x + d.w / 2) / TILE,
          LEVEL_ROWS - (d.y + d.h / 2) / TILE + bob,
          0,
        );
        grp.rotation.y = sync.worldTime * 0.05 + d.bobOffset;
      }
    });

    sync.slimeballs.forEach((sb, idx) => {
      let grp = this.slimeballMeshes.get(idx);
      if (!grp) {
        grp = new THREE.Group();
        if (isLego) {
          // Doc Ock Energie-Cel (groene kern + stalen ring)
          const coreMat = new THREE.MeshStandardMaterial({
            color: 0x4ade80,
            emissive: 0x22c55e,
            emissiveIntensity: 0.9,
            roughness: 0.2,
          });
          const ringMat = new THREE.MeshStandardMaterial({
            color: 0x64748b,
            metalness: 0.8,
            roughness: 0.25,
          });
          grp.add(
            new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 10), coreMat),
            new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.04, 6, 12), ringMat),
          );
        } else {
          const mat = new THREE.MeshStandardMaterial({
            color: 0x4ade80,
            emissive: 0x16a34a,
            emissiveIntensity: 0.35,
            roughness: 0.2,
            transparent: true,
            opacity: 0.88,
          });
          grp.add(new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 10), mat));
        }
        this.slimeballMeshes.set(idx, grp);
        this.entitiesGroup.add(grp);
      }
      grp.visible = !sb.collected;
      if (!sb.collected) {
        const bob = Math.sin(sync.worldTime * 0.12 + sb.bobOffset) * 0.1;
        grp.position.set(
          (sb.x + sb.w / 2) / TILE,
          LEVEL_ROWS - (sb.y + sb.h / 2) / TILE + bob,
          0,
        );
      }
    });

    sync.swampBlocks.forEach((sb) => {
      let grp = this.swampBlockMeshes.get(sb.id);
      if (!grp) {
        grp = new THREE.Group();
        const outerMat = this.materialCache.get('slimeBlock')!;
        const outerBox = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), outerMat);
        outerBox.position.set(0, 0.5, 0);
        const coreMat = new THREE.MeshStandardMaterial({
          color: 0x22c55e,
          emissive: 0x16a34a,
          emissiveIntensity: 0.75,
          roughness: 0.25,
        });
        const coreBox = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.56, 0.56), coreMat);
        coreBox.position.set(0, 0.5, 0);
        grp.add(outerBox, coreBox);
        if (isLego) {
          const studMat = new THREE.MeshStandardMaterial({ color: 0x4ade80, roughness: 0.22 });
          for (const sx of [-0.25, 0.25]) {
            for (const sz of [-0.25, 0.25]) {
              const stud = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.1, 10), studMat);
              stud.position.set(sx, 1.05, sz);
              grp.add(stud);
            }
          }
        }
        this.swampBlockMeshes.set(sb.id, grp);
        this.entitiesGroup.add(grp);
      }
      const squish = sb.bounceFlash > 0 ? 0.2 : Math.sin(sb.animTimer * 1.4) * 0.04;
      grp.scale.set(1 + squish * 0.7, Math.max(0.72, 1 - squish), 1 + squish * 0.7);
      grp.position.set(
        (sb.x + sb.w / 2) / TILE,
        LEVEL_ROWS - (sb.y + sb.h) / TILE,
        sb.z / TILE,
      );
    });

    sync.pickaxeItems.forEach((pk, idx) => {
      let grp = this.pickaxePickupMeshes.get(idx);
      if (!grp) {
        if (!isLego || sync.legoHero === 'tom') {
          grp = this.buildMagicHoeMeshGroup(1.1);
        } else {
          grp = this.buildMjolnirMeshGroup(1.1);
        }
        grp.rotation.z = 0.4;
        this.pickaxePickupMeshes.set(idx, grp);
        this.entitiesGroup.add(grp);
      }
      grp.visible = !pk.collected;
      if (!pk.collected) {
        const bob = Math.sin(sync.worldTime * 0.1 + pk.bobOffset) * 0.14;
        grp.position.set(
          (pk.x + pk.w / 2) / TILE,
          LEVEL_ROWS - (pk.y + pk.h / 2) / TILE + bob,
          0,
        );
        grp.rotation.y = sync.worldTime * 0.04;
      }
    });

    sync.letterItems.forEach((item, idx) => {
      let grp = this.letterPickupMeshes.get(idx);
      if (!grp) {
        grp = new THREE.Group();
        if (item.wrapped) {
          const chestMat = this.materialCache.get('letterChest')!;
          const lockMat = new THREE.MeshStandardMaterial({
            color: 0xfde047,
            emissive: 0xca8a04,
            emissiveIntensity: 0.5,
            roughness: 0.2,
            metalness: 0.7,
          });
          const box = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.75, 0.75), chestMat);
          const lock = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.22, 0.8), lockMat);
          lock.position.set(0, -0.04, 0);
          grp.add(box, lock);
        } else {
          const tex = this.letterTextureCache.get(item.letter)!;
          const mat = new THREE.MeshStandardMaterial({
            map: tex,
            emissive: 0xca8a04,
            emissiveIntensity: 0.45,
            roughness: 0.2,
            metalness: 0.55,
          });
          grp.add(new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.75, 0.75), mat));
        }
        this.letterPickupMeshes.set(idx, grp);
        this.entitiesGroup.add(grp);
      }
      grp.visible = !item.collected;
      if (!item.collected) {
        const bob = Math.sin(sync.worldTime * 0.08 + item.bobOffset) * 0.14;
        grp.position.set(
          (item.x + item.w / 2) / TILE,
          LEVEL_ROWS - (item.y + item.h / 2) / TILE + bob,
          0,
        );
        grp.rotation.y = sync.worldTime * 0.05;
      }
    });

    sync.powerups.forEach((p, idx) => {
      let grp = this.powerupMeshes.get(idx);
      if (!grp) {
        grp = new THREE.Group();
        const appleMat = new THREE.MeshStandardMaterial({
          color: 0xfacc15,
          emissive: 0xca8a04,
          emissiveIntensity: 0.4,
          roughness: 0.2,
          metalness: 0.8,
        });
        const stemMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 });
        const body = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.48, 0.5), appleMat);
        const stem = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.18, 0.08), stemMat);
        stem.position.y = 0.32;
        grp.add(body, stem);
        this.powerupMeshes.set(idx, grp);
        this.entitiesGroup.add(grp);
      }
      grp.visible = !p.collected;
      if (!p.collected) {
        grp.position.set(
          (p.x + p.w / 2) / TILE,
          LEVEL_ROWS - (p.y + p.h / 2) / TILE,
          0,
        );
        grp.rotation.y = sync.worldTime * 0.05;
      }
    });

    sync.enemies.forEach((en) => {
      let grp = this.enemyMeshes.get(en.id);
      if (!grp) {
        grp =
          en.type === 'creeper'
            ? this.createCreeperGroup(sync.theme)
            : this.createSlimeGroup(sync.theme);
        this.enemyMeshes.set(en.id, grp);
        this.entitiesGroup.add(grp);
      }
      grp.visible = en.alive || en.squishedTimer > 0;
      if (grp.visible) {
        grp.position.set(
          (en.x + en.w / 2) / TILE,
          LEVEL_ROWS - (en.y + en.h) / TILE,
          en.z / TILE,
        );
        grp.scale.y = en.alive ? 1 : 0.25;
        grp.rotation.y = en.vx >= 0 ? -Math.PI / 2 : Math.PI / 2;
      }
    });

    if (sync.ghastBoss) {
      if (!this.ghastGroup) {
        this.ghastGroup = this.createGhastGroup(sync.theme);
        this.entitiesGroup.add(this.ghastGroup);
      }
      this.ghastGroup.visible = sync.ghastBoss.alive;
      if (sync.ghastBoss.alive) {
        this.ghastGroup.position.set(
          (sync.ghastBoss.x + sync.ghastBoss.w / 2) / TILE,
          LEVEL_ROWS - (sync.ghastBoss.y + sync.ghastBoss.h / 2) / TILE,
          0,
        );
      }
    }

    const activeFireballIds = new Set<number>();
    sync.fireballs.forEach((fb) => {
      activeFireballIds.add(fb.id);
      let mesh = this.fireballMeshes.get(fb.id);
      if (!mesh) {
        const fbColor =
          fb.projectileKind === 'electric'
            ? 0x38bdf8
            : isLego
              ? fb.fromPlayer
                ? 0x0284c7
                : 0x16a34a
              : 0xef4444;
        const fbEmissive =
          fb.projectileKind === 'electric'
            ? 0xfacc15
            : isLego
              ? fb.fromPlayer
                ? 0x38bdf8
                : 0x4ade80
              : 0xfacc15;
        mesh = new THREE.Mesh(
          new THREE.SphereGeometry(0.25, 8, 8),
          new THREE.MeshStandardMaterial({
            color: fbColor,
            emissive: fbEmissive,
            emissiveIntensity: 1.15,
          }),
        );
        this.fireballMeshes.set(fb.id, mesh);
        this.entitiesGroup.add(mesh);
      }
      mesh.visible = true;
      mesh.position.set(fb.x / TILE, LEVEL_ROWS - fb.y / TILE, fb.z / TILE);
    });
    for (const [id, mesh] of this.fireballMeshes.entries()) {
      if (!activeFireballIds.has(id)) {
        mesh.visible = false;
      }
    }
  }

  public syncAndRender(sync: ThreeWorldSyncState) {
    if (
      this.builtLevelSignature !==
      `${sync.level}:${sync.buildId}:${sync.theme}:${sync.legoHero}:${sync.playerCharacter}`
    ) {
      this.rebuildSceneForLevel(sync);
    }

    this.syncDynamicEntities(sync);

    if (this.button3DGroup) {
      const sign = this.button3DGroup.getObjectByName('spinSign');
      if (sign) {
        sign.rotation.y = sync.worldTime * 0.04;
        sign.position.y = 1.85 + Math.sin(sync.worldTime * 0.08) * 0.12;
      }
      if (this.button3DCap && sync.threeDButton) {
        this.button3DCap.position.y = sync.threeDButton.pressed ? 0.74 : 0.85;
      }
    }

    if (this.return2DGroup) {
      const sign2D = this.return2DGroup.getObjectByName('spin2DSign');
      if (sign2D) {
        sign2D.rotation.y = -sync.worldTime * 0.04;
        sign2D.position.y = 4.75 + Math.sin(sync.worldTime * 0.08) * 0.14;
      }
      if (this.return2DPlane) {
        const m = this.return2DPlane.material as THREE.MeshStandardMaterial;
        m.emissiveIntensity = 1.15 + Math.sin(sync.worldTime * 0.14) * 0.4;
      }
    }

    if (this.checkpointFlagMesh) {
      const mat = this.checkpointFlagMesh.material as THREE.MeshStandardMaterial;
      mat.color.setHex(sync.checkpoint.activated ? 0xef4444 : 0x6b7280);
    }

    if (this.goalFlagMesh) {
      this.goalFlagMesh.position.y =
        LEVEL_ROWS - sync.flagGoal.flagY / TILE - 0.45;
    }

    if (this.blockadeGroup) {
      this.blockadeGroup.visible = !sync.allLettersCollected;
    }

    if (this.portalPlaneMesh) {
      const mat = this.portalPlaneMesh.material as THREE.MeshStandardMaterial;
      mat.emissiveIntensity = 1.0 + Math.sin(sync.worldTime * 0.1) * 0.35;
    }

    // (Poison mushroom pulsing & hit animations are handled per-mushroom in syncDynamicEntities)

    // Update ambient floating showcase particles (starlight / lava embers across cols 80..128)
    const isLevel2 = sync.level === 2;
    for (let i = 0; i < 140; i++) {
      const baseCol = 80 + (i % 48);
      const drift = (sync.worldTime * 0.025 + i * 0.7) % 8;
      const px = baseCol + Math.sin(sync.worldTime * 0.02 + i) * 0.6;
      const py = isLevel2 ? 1.0 + drift : 8.5 - drift * 0.75;
      const pz = ((i * 37) % 100) / 10 - 5.0;
      _dummy.position.set(px, py, pz);
      const sc = 0.65 + (i % 4) * 0.25;
      _dummy.scale.set(sc, sc, sc);
      _dummy.rotation.set(sync.worldTime * 0.04 + i, sync.worldTime * 0.03, 0);
      _dummy.updateMatrix();
      this.ambientInstanced.setMatrixAt(i, _dummy.matrix);
    }
    this.ambientInstanced.instanceMatrix.needsUpdate = true;

    const pCount = Math.min(sync.particles.length, 200);
    this.particleInstanced.count = pCount;
    for (let i = 0; i < pCount; i++) {
      const p = sync.particles[i];
      _dummy.position.set(p.x / TILE, LEVEL_ROWS - p.y / TILE, p.z / TILE);
      const s = Math.max(0.4, p.size / 6);
      _dummy.scale.set(s, s, s);
      _dummy.rotation.set(sync.worldTime * 0.1 + i, sync.worldTime * 0.08, 0);
      _dummy.updateMatrix();
      this.particleInstanced.setMatrixAt(i, _dummy.matrix);
      _color.set(p.color);
      this.particleInstanced.setColorAt(i, _color);
    }
    this.particleInstanced.instanceMatrix.needsUpdate = true;
    if (this.particleInstanced.instanceColor) {
      this.particleInstanced.instanceColor.needsUpdate = true;
    }

    // Player & Camera Positioning
    const p = sync.player;
    const playerX = (p.x + p.w / 2) / TILE;
    const playerFeetY = LEVEL_ROWS - (p.y + p.h) / TILE;
    const playerZ = p.z / TILE;

    const speedSq = p.vx * p.vx + p.vz * p.vz;
    if (p.onGround && speedSq > 0.1) {
      this.walkBobPhase += 0.22;
    }

    const shakeX =
      sync.screenShake > 0 ? (Math.random() - 0.5) * (sync.screenShake * 0.012) : 0;
    const shakeY =
      sync.screenShake > 0 ? (Math.random() - 0.5) * (sync.screenShake * 0.012) : 0;

    // Cinematic transition sweep factor (smooth cubic ease-out)
    const t = Math.max(0, Math.min(1, sync.transitionAlpha));
    const ease = 1 - Math.pow(1 - t, 3);

    const eyeHeight = 1.38;

    if (sync.viewMode === 'first-person') {
      this.viewModelGroup.visible = true;
      this.tomGroup.visible = false;

      const bobY =
        p.onGround && speedSq > 0.1 ? Math.sin(this.walkBobPhase) * 0.05 : 0;
      const targetCamX = playerX + shakeX;
      const targetCamY = playerFeetY + eyeHeight + bobY + shakeY;
      const targetCamZ = playerZ;

      const sweepZ = (1 - ease) * 7.5;
      const sweepX = (1 - ease) * -1.2;
      this.camera.position.set(
        targetCamX + sweepX,
        targetCamY + (1 - ease) * 1.4,
        targetCamZ + sweepZ,
      );
      this.camera.rotation.y = THREE.MathUtils.lerp(0, p.yaw, ease);
      this.camera.rotation.x = THREE.MathUtils.lerp(-0.14, 0, ease);

      const showWeapon =
        p.pickaxeUses > 0 || sync.theme === 'minecraft' || sync.legoHero === 'tom';
      this.viewModelPickaxe.visible = showWeapon;
      const swing =
        p.swingTimer > 0 ? Math.sin(((14 - p.swingTimer) / 14) * Math.PI) : 0;
      this.viewModelHand.position.set(
        Math.cos(this.walkBobPhase * 0.5) * 0.018,
        Math.abs(Math.sin(this.walkBobPhase * 0.5)) * -0.025 + swing * 0.08,
        -swing * 0.22,
      );
      this.viewModelHand.rotation.set(
        0.35 - swing * 1.1,
        -0.45 + swing * 0.35,
        0.15 + swing * 0.4,
      );
    } else {
      this.viewModelGroup.visible = false;
      this.tomGroup.visible = true;

      this.tomGroup.position.set(playerX, playerFeetY, playerZ);
      this.tomGroup.rotation.y = Math.PI / 2;
      this.tomPickaxeGroup.visible =
        p.pickaxeUses > 0 || sync.theme === 'minecraft' || sync.legoHero === 'tom';
      const torsoMat = this.tomTorsoMesh.material as THREE.MeshStandardMaterial;
      torsoMat.color.setHex(this.tomTorsoBaseColor);
      torsoMat.emissive.setHex(p.poweredUp ? 0xfacc15 : 0x000000);
      torsoMat.emissiveIntensity = p.poweredUp ? 0.35 : 0;

      const walkSwing = p.onGround && speedSq > 0.1 ? Math.sin(this.walkBobPhase) * 0.55 : 0;
      this.tomLeftLeg.rotation.x = walkSwing;
      this.tomRightLeg.rotation.x = -walkSwing;
      this.tomLeftArm.rotation.x = -walkSwing * 0.85;
      const pickSwing =
        p.swingTimer > 0 ? Math.sin(((14 - p.swingTimer) / 14) * Math.PI) * 1.1 : 0;
      this.tomRightArm.rotation.x = walkSwing * 0.85 - pickSwing;

      const camBack = 4.8;
      const camUp = 2.85;
      _camTargetPos.set(
        playerX - camBack * ease - (1 - ease) * 1.5 + shakeX,
        playerFeetY + camUp + (1 - ease) * 1.0 + shakeY,
        playerZ * 0.55 + (1 - ease) * 7.0,
      );
      _camLookAt.set(playerX + 4.5, playerFeetY + 1.25, playerZ * 0.3);
      this.camera.position.copy(_camTargetPos);
      this.camera.lookAt(_camLookAt);
    }

    this.showcasePointLight.position.set(playerX + 3, 5.2, 0);
    this.keyLight.position.set(playerX + 14, 30, 16);
    this.keyLight.target.position.set(playerX + 4, 2, 0);
    this.keyLight.target.updateMatrixWorld();

    this.renderer.render(this.scene, this.camera);
  }

  public afterDraw(cb: () => void): number {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || !gl.fenceSync) {
      return window.setTimeout(cb, 80);
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        window.setTimeout(cb, 80);
      }
    };
    return window.setTimeout(poll, 5);
  }

  public resize() {
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2),
    );
  }

  public dispose() {
    this.unitBoxGeo.dispose();
    this.smallBoxGeo.dispose();
    this.studGeo.dispose();
    this.envRenderTarget?.dispose();
    this.textureCache.forEach((t) => t.dispose());
    this.letterTextureCache.forEach((t) => t.dispose());
    this.materialCache.forEach((m) => m.dispose());
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
