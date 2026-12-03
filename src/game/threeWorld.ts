import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { getPixelTextures } from './textures';
import {
  BlockBounce,
  CASTLE_DOOR_COL,
  DiamondItem,
  EnemyEntity,
  FireballEntity,
  GhastBoss,
  LEVEL_COLS,
  LEVEL_ROWS,
  LetterItem,
  LetterKey,
  PORTAL_2D_COL,
  ParticleEntity,
  PickaxeItem,
  PlayerState,
  PoisonMushroom,
  PowerupItem,
  RedstoneSystem,
  Return2DPortal,
  SlimeballItem,
  TILE,
  ThreeDButton,
} from './types';

export interface ThreeWorldSyncState {
  level: number;
  buildId: number;
  worldTime: number;
  viewMode: 'first-person' | 'third-person';
  transitionAlpha: number;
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
  private redstoneLeverArms = new Map<string, THREE.Mesh>();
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

  // Third-person composite Tom character model
  private tomGroup = new THREE.Group();
  private tomLeftLeg = new THREE.Group();
  private tomRightLeg = new THREE.Group();
  private tomLeftArm = new THREE.Group();
  private tomRightArm = new THREE.Group();
  private tomTorsoMesh!: THREE.Mesh;
  private tomPickaxeGroup = new THREE.Group();

  private builtLevelSignature = '';
  private knownRedstoneActiveIds = new Set<string>();
  private walkBobPhase = 0;

  private unitBoxGeo = new THREE.BoxGeometry(1, 1, 1);
  private smallBoxGeo = new THREE.BoxGeometry(0.18, 0.18, 0.18);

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

    this.initTexturesAndMaterials();
    this.buildFirstPersonViewModel();
    this.buildThirdPersonTomModel();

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

  private initTexturesAndMaterials() {
    const px = getPixelTextures();
    const entries: Array<[keyof typeof px, number, number]> = [
      ['grass', 0.88, 0.02],
      ['dirt', 0.94, 0.0],
      ['stone', 0.9, 0.05],
      ['planks', 0.82, 0.02],
      ['question', 0.42, 0.35],
      ['emptyBlock', 0.85, 0.05],
      ['tnt', 0.72, 0.05],
      ['pipeTop', 0.48, 0.18],
      ['pipeBody', 0.52, 0.15],
      ['obsidian', 0.36, 0.28],
      ['letterChest', 0.35, 0.42],
      ['slimeBlock', 0.2, 0.05],
      ['mineableRock', 0.75, 0.22],
      ['netherrack', 0.86, 0.05],
      ['netherBrick', 0.82, 0.08],
      ['redstoneBlock', 0.32, 0.3],
      ['superTnt', 0.45, 0.25],
      ['goldBrick', 0.22, 0.85],
      ['button3DSign', 0.3, 0.4],
      ['portal2DSign', 0.3, 0.4],
      ['creeperFace', 0.78, 0.04],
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
        matOpts.emissive = new THREE.Color(0x991b1b);
        matOpts.emissiveIntensity = 0.7;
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

  private buildFirstPersonViewModel() {
    this.viewModelGroup.position.set(0.46, -0.4, -0.68);
    this.camera.add(this.viewModelGroup);

    const sleeveMat = new THREE.MeshStandardMaterial({
      color: 0x5e5b41,
      roughness: 0.78,
      metalness: 0.05,
    });
    const skinMat = new THREE.MeshStandardMaterial({
      color: 0xf5b98b,
      roughness: 0.75,
      metalness: 0.02,
    });
    const sleeve = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.26), sleeveMat);
    sleeve.position.set(0.05, -0.08, 0.14);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.11, 0.24), skinMat);
    arm.position.set(0.02, -0.03, -0.02);
    this.viewModelHand.add(sleeve, arm);
    this.viewModelHand.rotation.set(0.35, -0.45, 0.15);
    this.viewModelGroup.add(this.viewModelHand);

    const handleMat = new THREE.MeshStandardMaterial({
      color: 0x78350f,
      roughness: 0.85,
      metalness: 0.05,
    });
    const diamondMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      roughness: 0.16,
      metalness: 0.55,
      emissive: 0x0284c7,
      emissiveIntensity: 0.28,
    });
    const tipMat = new THREE.MeshStandardMaterial({
      color: 0xe0f2fe,
      roughness: 0.1,
      metalness: 0.75,
    });

    const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.42, 0.045), handleMat);
    shaft.position.set(0, 0.18, -0.08);
    shaft.rotation.x = -0.3;

    const headCenter = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.07, 0.26), diamondMat);
    headCenter.position.set(0, 0.36, -0.14);
    headCenter.rotation.x = -0.3;

    const tipFront = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.06, 0.11), tipMat);
    tipFront.position.set(0, 0.31, -0.29);
    tipFront.rotation.x = 0.25;

    const tipBack = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.06, 0.11), tipMat);
    tipBack.position.set(0, 0.37, 0.02);
    tipBack.rotation.x = -0.75;

    this.viewModelPickaxe.add(shaft, headCenter, tipFront, tipBack);
    this.viewModelHand.add(this.viewModelPickaxe);
  }

  private buildThirdPersonTomModel() {
    // Composite 3D voxel Tom matching Tom8bit_7e2458ef.jpg (burgundy beanie, black glasses, olive jacket & cargo pants)
    const pantsMat = new THREE.MeshStandardMaterial({ color: 0x504e37, roughness: 0.8 });
    const kneePadMat = new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.7 });
    const bootMat = new THREE.MeshStandardMaterial({ color: 0x27272a, roughness: 0.85 });
    const jacketMat = new THREE.MeshStandardMaterial({ color: 0x5e5b41, roughness: 0.75 });
    const hoodMat = new THREE.MeshStandardMaterial({ color: 0x45432f, roughness: 0.8 });
    const zipMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.5 });
    const redAccentMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.5 });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xf5b98b, roughness: 0.75 });
    const beanieMat = new THREE.MeshStandardMaterial({ color: 0x6f2939, roughness: 0.75 });
    const beanieBrimMat = new THREE.MeshStandardMaterial({ color: 0x451822, roughness: 0.8 });
    const eyeMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4 });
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
    const handleMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.85 });
    const diamondMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      roughness: 0.15,
      metalness: 0.7,
      emissive: 0x0284c7,
      emissiveIntensity: 0.3,
    });

    // Legs with knee pads & boots (pivoted at hip y = 0.38)
    const legGeo = new THREE.BoxGeometry(0.2, 0.3, 0.22);
    const kneeGeo = new THREE.BoxGeometry(0.18, 0.11, 0.05);
    const bootGeo = new THREE.BoxGeometry(0.21, 0.09, 0.26);

    const lLeg = new THREE.Mesh(legGeo, pantsMat);
    lLeg.position.y = -0.15;
    const lKnee = new THREE.Mesh(kneeGeo, kneePadMat);
    lKnee.position.set(0, -0.18, 0.1);
    const lBoot = new THREE.Mesh(bootGeo, bootMat);
    lBoot.position.set(0, -0.34, 0.02);
    this.tomLeftLeg.position.set(-0.12, 0.38, 0);
    this.tomLeftLeg.add(lLeg, lKnee, lBoot);

    const rLeg = new THREE.Mesh(legGeo, pantsMat);
    rLeg.position.y = -0.15;
    const rKnee = new THREE.Mesh(kneeGeo, kneePadMat);
    rKnee.position.set(0, -0.18, 0.1);
    const rBoot = new THREE.Mesh(bootGeo, bootMat);
    rBoot.position.set(0, -0.34, 0.02);
    this.tomRightLeg.position.set(0.12, 0.38, 0);
    this.tomRightLeg.add(rLeg, rKnee, rBoot);

    // Olive-khaki hooded jacket torso + center zipper + red pull + hood behind neck
    this.tomTorsoMesh = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.44, 0.28), jacketMat);
    this.tomTorsoMesh.position.set(0, 0.6, 0);

    const zipper = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.42, 0.02), zipMat);
    zipper.position.set(0, 0.6, 0.145);
    const zipPull = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.06, 0.03), redAccentMat);
    zipPull.position.set(0, 0.77, 0.15);
    const hood = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.14, 0.16), hoodMat);
    hood.position.set(0, 0.85, -0.12);

    // Arms (olive-khaki sleeves + peach hands, pivoted at shoulder y = 0.78)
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

    // Pickaxe in Tom's right hand
    const pkHandle = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.45, 0.05), handleMat);
    pkHandle.position.set(0, -0.32, 0.16);
    pkHandle.rotation.x = Math.PI / 2.4;
    const pkHead = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.34, 0.07), diamondMat);
    pkHead.position.set(0, -0.36, 0.35);
    this.tomPickaxeGroup.add(pkHandle, pkHead);
    this.tomRightArm.add(this.tomPickaxeGroup);

    // Head, Friendly Eyes, Light Wireframe Glasses & Burgundy Knit Beanie
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.36, 0.4), skinMat);
    head.position.set(0, 1.0, 0);

    const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.03), eyeMat);
    eyeL.position.set(-0.09, 1.03, 0.195);
    const eyeR = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.03), eyeMat);
    eyeR.position.set(0.09, 1.03, 0.195);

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

    this.tomGroup.add(
      this.tomLeftLeg,
      this.tomRightLeg,
      this.tomTorsoMesh,
      zipper,
      zipPull,
      hood,
      this.tomLeftArm,
      this.tomRightArm,
      head,
      eyeL,
      eyeR,
      lensL,
      lensR,
      rimTop,
      bridge,
      beanieBrim,
      beanieCrown,
    );
    this.tomGroup.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) {
        o.castShadow = !this.isSoftwareGl;
      }
    });
    this.scene.add(this.tomGroup);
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
    this.builtLevelSignature = `${sync.level}:${sync.buildId}`;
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
      this.buildRedstoneObjects(rs);
    });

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
    // Spectacular Triumphal Arches, Glowing Lanterns & Giant Sinterklaas Gift Boxes along cols 90..125!
    const pillarMat = this.materialCache.get(sync.level === 1 ? 'obsidian' : 'netherBrick')!;
    const trimMat = this.materialCache.get('goldBrick')!;
    const lanternMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: sync.level === 1 ? 0xfacc15 : 0xf97316,
      emissiveIntensity: 1.4,
      roughness: 0.15,
    });
    const giftMat = this.materialCache.get('letterChest')!;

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

      // Giant decorative Sinterklaas gift towers beside the bridge
      const giftL = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.4, 1.4), giftMat);
      giftL.position.set(c + 2.5, 2.7, -3.4);
      const giftR = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.4, 1.4), giftMat);
      giftR.position.set(c + 2.5, 2.7, 3.4);
      this.decorGroup.add(giftL, giftR);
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

    // Feestelijke 3D Sinterklaas cadeautjes langs de rand van de wereld!
    const giftBoxColors = [0xdc2626, 0x2563eb, 0x16a34a, 0x9333ea];
    const ribbonMat = new THREE.MeshStandardMaterial({
      color: 0xfde047,
      roughness: 0.35,
      metalness: 0.35,
    });
    const giftCols = [82, 92, 100, 111, 122, 127];
    giftCols.forEach((gc, idx) => {
      const sideZ = idx % 2 === 0 ? -1.85 : 1.85;
      const boxMat = new THREE.MeshStandardMaterial({
        color: giftBoxColors[idx % giftBoxColors.length],
        roughness: 0.5,
      });
      const giftGrp = new THREE.Group();
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.5, 0.55), boxMat);
      box.position.y = 0.25;
      const rib1 = new THREE.Mesh(new THREE.BoxGeometry(0.57, 0.52, 0.12), ribbonMat);
      rib1.position.y = 0.26;
      const rib2 = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.52, 0.57), ribbonMat);
      rib2.position.y = 0.26;
      giftGrp.add(box, rib1, rib2);
      giftGrp.position.set(gc + 0.5, 2.0, sideZ);
      this.decorGroup.add(giftGrp);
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
      const isaGrp = new THREE.Group();
      const dressMat = new THREE.MeshStandardMaterial({ color: 0xec4899, roughness: 0.6 });
      const hairMat = new THREE.MeshStandardMaterial({ color: 0xb4833e, roughness: 0.7 });
      const skinMat = new THREE.MeshStandardMaterial({ color: 0xfde0c2, roughness: 0.75 });
      const crownMat = new THREE.MeshStandardMaterial({
        color: 0xfde047,
        emissive: 0xca8a04,
        emissiveIntensity: 0.35,
        metalness: 0.7,
        roughness: 0.2,
      });

      const skirt = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.56, 0.34), dressMat);
      skirt.position.set(0, 0.36, 0);
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.36, 0.38), skinMat);
      head.position.set(0, 0.84, 0);
      const hairBack = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.52, 0.42), hairMat);
      hairBack.position.set(0.14, 0.74, 0);
      const hairTop = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.12, 0.42), hairMat);
      hairTop.position.set(0, 1.04, 0);
      const crown = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.12, 0.24), crownMat);
      crown.position.set(0, 1.15, 0);

      isaGrp.add(skirt, head, hairBack, hairTop, crown);
      isaGrp.position.set(CASTLE_DOOR_COL - 2.3, 2.0, 0);
      this.decorGroup.add(isaGrp);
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

  private buildRedstoneObjects(rs: RedstoneSystem) {
    const wireMeshes: THREE.Mesh[] = [];
    rs.wireCols.forEach((c) => {
      const mat = new THREE.MeshStandardMaterial({
        color: rs.activated ? 0xef4444 : 0x7f1d1d,
        emissive: rs.activated ? 0xef4444 : 0x000000,
        emissiveIntensity: 0.8,
      });
      const wire = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.08, 0.28), mat);
      wire.position.set(c + 0.5, 2.04, 0);
      wireMeshes.push(wire);
      this.decorGroup.add(wire);
    });
    this.redstoneWireMeshes.set(rs.id, wireMeshes);

    const addLever = (key: string, col: number, row: number, isOn: boolean) => {
      const groundY = LEVEL_ROWS - 1 - row;
      const base = new THREE.Mesh(
        new THREE.BoxGeometry(0.5, 0.3, 0.5),
        this.materialCache.get('stone')!,
      );
      base.position.set(col + 0.5, groundY + 0.15, 0);
      const armMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.8 });
      const leverArm = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.65, 0.14), armMat);
      leverArm.position.set(col + 0.5, groundY + 0.5, 0);
      leverArm.rotation.z = isOn ? -0.55 : 0.55;
      this.redstoneLeverArms.set(key, leverArm);
      this.decorGroup.add(base, leverArm);
    };

    const hasSecond = rs.lever2Col !== undefined && rs.lever2Row !== undefined;
    addLever(rs.id, rs.leverCol, rs.leverRow, hasSecond ? Boolean(rs.lever1Activated) : rs.activated);
    if (hasSecond && rs.lever2Col !== undefined && rs.lever2Row !== undefined) {
      addLever(`${rs.id}:2`, rs.lever2Col, rs.lever2Row, Boolean(rs.lever2Activated));
    }
  }

  private createCreeperGroup(): THREE.Group {
    const g = new THREE.Group();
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
    g.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) {
        o.castShadow = !this.isSoftwareGl;
      }
    });
    return g;
  }

  private createSlimeGroup(): THREE.Group {
    const g = new THREE.Group();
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

  private createGhastGroup(): THREE.Group {
    const g = new THREE.Group();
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
    return g;
  }

  private syncDynamicEntities(sync: ThreeWorldSyncState) {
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
      const leverArm1 = this.redstoneLeverArms.get(rs.id);
      if (leverArm1) {
        const l1On = hasSecond ? Boolean(rs.lever1Activated) : rs.activated;
        leverArm1.rotation.z = l1On ? -0.55 : 0.55;
      }
      const leverArm2 = this.redstoneLeverArms.get(`${rs.id}:2`);
      if (leverArm2) {
        leverArm2.rotation.z = rs.lever2Activated ? -0.55 : 0.55;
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
          m.color.setHex(0xef4444);
          m.emissive.setHex(0xef4444);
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
        const mat = new THREE.MeshStandardMaterial({
          color: 0x38bdf8,
          emissive: 0x0284c7,
          emissiveIntensity: 0.55,
          roughness: 0.12,
          metalness: 0.65,
        });
        const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), mat);
        grp.add(core);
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
        const mat = new THREE.MeshStandardMaterial({
          color: 0x4ade80,
          emissive: 0x16a34a,
          emissiveIntensity: 0.35,
          roughness: 0.2,
          transparent: true,
          opacity: 0.88,
        });
        grp.add(new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 10), mat));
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

    sync.pickaxeItems.forEach((pk, idx) => {
      let grp = this.pickaxePickupMeshes.get(idx);
      if (!grp) {
        grp = new THREE.Group();
        const handleMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.85 });
        const headMat = new THREE.MeshStandardMaterial({
          color: 0x38bdf8,
          emissive: 0x0284c7,
          emissiveIntensity: 0.4,
          roughness: 0.15,
          metalness: 0.7,
        });
        const handle = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.65, 0.1), handleMat);
        const head = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.14, 0.12), headMat);
        head.position.y = 0.26;
        grp.add(handle, head);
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
          const giftMat = this.materialCache.get('letterChest')!;
          const bowMat = new THREE.MeshStandardMaterial({
            color: 0xfde047,
            emissive: 0xca8a04,
            emissiveIntensity: 0.4,
            roughness: 0.25,
            metalness: 0.45,
          });
          const box = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.75, 0.75), giftMat);
          const bowL = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.16, 0.18), bowMat);
          bowL.position.set(-0.16, 0.44, 0);
          bowL.rotation.z = 0.25;
          const bowR = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.16, 0.18), bowMat);
          bowR.position.set(0.16, 0.44, 0);
          bowR.rotation.z = -0.25;
          grp.add(box, bowL, bowR);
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
        grp = en.type === 'creeper' ? this.createCreeperGroup() : this.createSlimeGroup();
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
        this.ghastGroup = this.createGhastGroup();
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
        mesh = new THREE.Mesh(
          new THREE.SphereGeometry(0.25, 8, 8),
          new THREE.MeshStandardMaterial({
            color: 0xef4444,
            emissive: 0xfacc15,
            emissiveIntensity: 1.1,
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
    if (this.builtLevelSignature !== `${sync.level}:${sync.buildId}`) {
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

    if (sync.viewMode === 'first-person') {
      this.viewModelGroup.visible = true;
      this.tomGroup.visible = false;

      const bobY =
        p.onGround && speedSq > 0.1 ? Math.sin(this.walkBobPhase) * 0.05 : 0;
      const targetCamX = playerX + shakeX;
      const targetCamY = playerFeetY + 1.38 + bobY + shakeY;
      const targetCamZ = playerZ;

      // Cinematic side-to-first-person sweep on activation
      const sweepZ = (1 - ease) * 7.5;
      const sweepX = (1 - ease) * -1.2;
      this.camera.position.set(
        targetCamX + sweepX,
        targetCamY + (1 - ease) * 1.4,
        targetCamZ + sweepZ,
      );
      this.camera.rotation.y = THREE.MathUtils.lerp(0, p.yaw, ease);
      this.camera.rotation.x = THREE.MathUtils.lerp(-0.14, 0, ease); // Horizon locked at 0!

      this.viewModelPickaxe.visible = p.pickaxeUses > 0;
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
      // LEVEL 2: THIRD-PERSON 3D VIEW (Animated 3D Tom + Smooth Chase Camera)
      this.viewModelGroup.visible = false;
      this.tomGroup.visible = true;

      this.tomGroup.position.set(playerX, playerFeetY, playerZ);
      this.tomGroup.rotation.y = Math.PI / 2; // Facing down the Nether bridge (+X)
      this.tomPickaxeGroup.visible = p.pickaxeUses > 0;
      const torsoMat = this.tomTorsoMesh.material as THREE.MeshStandardMaterial;
      torsoMat.color.setHex(0x5e5b41);
      torsoMat.emissive.setHex(p.poweredUp ? 0xfacc15 : 0x000000);
      torsoMat.emissiveIntensity = p.poweredUp ? 0.35 : 0;

      const walkSwing = p.onGround && speedSq > 0.1 ? Math.sin(this.walkBobPhase) * 0.55 : 0;
      this.tomLeftLeg.rotation.x = walkSwing;
      this.tomRightLeg.rotation.x = -walkSwing;
      this.tomLeftArm.rotation.x = -walkSwing * 0.85;
      const pickSwing =
        p.swingTimer > 0 ? Math.sin(((14 - p.swingTimer) / 14) * Math.PI) * 1.1 : 0;
      this.tomRightArm.rotation.x = walkSwing * 0.85 - pickSwing;

      // Chase camera positioned behind & slightly above Tom
      _camTargetPos.set(
        playerX - 4.8 * ease - (1 - ease) * 1.5 + shakeX,
        playerFeetY + 2.85 + (1 - ease) * 1.0 + shakeY,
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
