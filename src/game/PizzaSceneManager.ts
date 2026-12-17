import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  CharacterRig,
  CityCarRig,
  CityPedestrianRig,
  EnvironmentRig,
  FloorPadRig,
  OvenRig,
  ScooterRig,
  createBrickOven,
  createCashDropMesh,
  createCharacter,
  createDeliveryZone,
  createDiningTable,
  createDirtyPlateMesh,
  createFloorMessMesh,
  createFloorPad,
  createPizzaMesh,
  createRestaurantEnvironment,
  createServingCounter,
  createTrashBin,
} from './models';
import {
  MoodEmojiKey,
  ProceduralTextures,
  createProceduralTextures,
  redrawFloorPadCanvas,
  redrawOvenRingCanvas,
} from './textures';
import {
  CarryItemType,
  DayPhase,
  INITIAL_STAFF_COUNTS,
  PAD_DEFINITIONS,
  PadId,
  SpecialEventType,
  StaffCounts,
  StaffRole,
  getBranchTheme,
} from '../types/game';
import { soundEngine } from '../audio/soundEngine';

export interface SceneSyncState {
  money: number;
  unlockedPads: Record<PadId, boolean>;
  padPaid: Record<PadId, number>;
  padLabels: Record<PadId, string>;
  staffCounts: StaffCounts;
  activeEvent: SpecialEventType | null;
  isPlaying: boolean;
  pizzaBaseValue: number;
  rating: number;
  prestigeCount: number;
}

export interface SceneCallbacks {
  onCollectCash: (amount: number, isVip: boolean, isGiantVip: boolean, screenX: number, screenY: number) => void;
  onPadSpend: (padId: PadId, amount: number) => void;
  onPadCompleted: (padId: PadId, screenX: number, screenY: number) => void;
  onRatingChange: (delta: number, mood: 'happy' | 'angry' | 'clean' | 'dirty' | 'vip_angry', screenX: number, screenY: number) => void;
  onCarryChanged: (items: CarryItemType[]) => void;
  onBurnAlert: (screenX: number, screenY: number) => void;
  onTrashCleared: (screenX: number, screenY: number) => void;
  onDirtyCountChanged: (count: number) => void;
  onVipArrived: () => void;
  onVipServed: () => void;
  onTimeUpdate: (dayCount: number, dayTime: number, phase: DayPhase, canSkipNight: boolean, customersInside: number) => void;
  onThiefAlert: () => void;
  onThiefStopped: (bonus: number, screenX: number, screenY: number) => void;
  onThiefEscaped: (screenX: number, screenY: number) => void;
}

interface OvenRuntime {
  id: 1 | 2 | 3;
  rig: OvenRig;
  pos: THREE.Vector3;
  pickupPos: THREE.Vector3;
  state: 'idle' | 'baking' | 'ready' | 'warning' | 'burned';
  chefStarted: boolean;
  timer: number;
  bakeDuration: number;
  bounce: number;
  lastRingKey: string;
}

interface TableRuntime {
  index: number;
  id: string;
  group: THREE.Group;
  servicePos: THREE.Vector3;
  isVip: boolean;
  unlocked: boolean;
  state: 'empty' | 'waiting_food' | 'eating' | 'dirty';
  customer: CustomerActor | null;
  waitTimer: number;
  eatTimer: number;
  greatService: boolean;
  bounce: number;
}

interface CustomerActor {
  rig: CharacterRig;
  isVip: boolean;
  state: 'entering' | 'waiting_seat' | 'walking_to_seat' | 'seated' | 'leaving';
  targetPos: THREE.Vector3;
  tableIndex: number;
  walkPhase: number;
  mood: MoodEmojiKey;
  queuePatience: number;
}

interface CashDrop {
  id: number;
  mesh: THREE.Group;
  amount: number;
  isVip: boolean;
  isGiantVip: boolean;
  magnetTarget: 'none' | 'player' | 'collector';
  magnetWorkerId: string | null;
  bobPhase: number;
}

interface FloorMess {
  id: number;
  mesh: THREE.Group;
  pos: THREE.Vector3;
  cleanProgress: number;
}

interface StaffWorker {
  id: string;
  role: StaffRole;
  slotIndex: number;
  rig: CharacterRig;
  carry: CarryItemType[];
  carryMeshes: THREE.Object3D[];
  homePos: THREE.Vector3;
  targetPos: THREE.Vector3;
  reservedTarget: string | null;
  reservedType: 'oven' | 'table' | 'mess' | 'cash' | 'counter' | null;
  actionTimer: number;
  isSweeping: boolean;
  walkPhase: number;
}

interface ThiefActor {
  id: number;
  rig: CharacterRig;
  state: 'entering' | 'sneaking' | 'grabbing' | 'fleeing' | 'caught_fleeing';
  targetPos: THREE.Vector3;
  hasLoot: boolean;
  lootMeshes: THREE.Object3D[];
  waitTimer: number;
  walkPhase: number;
  escapedPenaltyApplied: boolean;
}

interface Particle {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
  gravity: number;
  spin: number;
  active: boolean;
}

// Pre-allocated math & color helpers (zero GC in render loop)
const _vec3 = new THREE.Vector3();
const _dir = new THREE.Vector3();
const _projVec = new THREE.Vector3();
const _camForward = new THREE.Vector3();
const _camRight = new THREE.Vector3();
const _moveVec = new THREE.Vector3();
const _camTargetDesired = new THREE.Vector3();
const _camPosDesired = new THREE.Vector3();

const _skyColor = new THREE.Color();
const _skyDayColor = new THREE.Color();
const _skySunsetColor = new THREE.Color(0xfb923c);
const _skyNightColor = new THREE.Color(0x162038);
const _keyDayColor = new THREE.Color(0xfff5e4);
const _keyEventColor = new THREE.Color(0xffe4a0);
const _keySunsetColor = new THREE.Color(0xff9f5a);
const _keyNightColor = new THREE.Color(0x93c5fd);
const _hemiDaySky = new THREE.Color(0xdbeafe);
const _hemiNightSky = new THREE.Color(0x3b4d7a);
const _hemiDayGround = new THREE.Color(0xb45309);
const _hemiNightGround = new THREE.Color(0x1e293b);

const DAY_CYCLE_SECONDS = 150;

const TRASH_POS = new THREE.Vector3(-8.2, 0, 4.8);
const TRASH_DROPOFF_POS = new THREE.Vector3(-7.1, 0, 4.8);
const SERVING_COUNTER_POS = new THREE.Vector3(-5.8, 0, 0.5);
const SERVING_COUNTER_NORTH = new THREE.Vector3(-5.8, 0, -0.7);
const SERVING_COUNTER_EAST = new THREE.Vector3(-4.0, 0, 0.5);
const DOOR_INSIDE = new THREE.Vector3(0, 0, 6.2);
const DOOR_OUTSIDE = new THREE.Vector3(0, 0, 9.2);
const STREET_SPAWN_LEFT = new THREE.Vector3(-14.5, 0, 10.2);
const STREET_EXIT_RIGHT = new THREE.Vector3(24.0, 0, 10.2);

const QUEUE_SLOTS = [
  new THREE.Vector3(-1.2, 0, 6.3),
  new THREE.Vector3(-2.3, 0, 6.3),
  new THREE.Vector3(-3.4, 0, 6.3),
  new THREE.Vector3(-4.5, 0, 6.3),
  new THREE.Vector3(-5.6, 0, 6.3),
  new THREE.Vector3(-1.2, 0, 7.25),
];

const CUSTOMER_COLORS = [0x3b82f6, 0x10b981, 0xf97316, 0xec4899, 0x8b5cf6, 0x06b6d4, 0xef4444];

interface TableLayoutDef {
  id: string;
  pad: PadId | null;
  x: number;
  z: number;
  isVip: boolean;
}

const TABLE_LAYOUTS: TableLayoutDef[] = [
  // Base Hall (table1 & table2 active at start)
  { id: 'table1', pad: null, x: 2.0, z: -4.2, isVip: false },
  { id: 'table2', pad: null, x: 2.0, z: 0.0, isVip: false },
  { id: 'table3', pad: 'table3', x: 2.0, z: 4.2, isVip: false },
  { id: 'table4', pad: 'table4', x: 6.6, z: -4.2, isVip: false },
  { id: 'table5', pad: 'table5', x: 6.6, z: 0.0, isVip: false },
  { id: 'table6', pad: 'table6', x: 6.6, z: 4.2, isVip: false },
  // East Salon (Expansion 1)
  { id: 'table7', pad: 'table7', x: 12.2, z: -4.2, isVip: false },
  { id: 'table8', pad: 'table8', x: 12.2, z: 0.0, isVip: false },
  { id: 'table9', pad: 'table9', x: 12.2, z: 4.2, isVip: false },
  { id: 'table10', pad: 'table10', x: 16.8, z: -4.2, isVip: false },
  { id: 'table11', pad: 'table11', x: 16.8, z: 1.5, isVip: true },
  // Grand VIP Lounge (Expansion 2)
  { id: 'table12', pad: 'table12', x: 22.2, z: -4.2, isVip: false },
  { id: 'table13', pad: 'table13', x: 22.2, z: 0.0, isVip: false },
  { id: 'table14', pad: 'table14', x: 22.2, z: 4.2, isVip: false },
  { id: 'table15', pad: 'table15', x: 26.8, z: -3.6, isVip: true },
  { id: 'table16', pad: 'table16', x: 26.8, z: 1.4, isVip: true },
];

export class PizzaSceneManager {
  private container: HTMLElement;
  private callbacks: SceneCallbacks;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private textures: ProceduralTextures;
  private isSoftwareGl: boolean;
  private clock = new THREE.Clock();
  private frameId = 0;
  private disposed = false;

  private keyLight!: THREE.DirectionalLight;
  private hemiLight!: THREE.HemisphereLight;
  private currentThemeIdx = 0;
  private worldRoot = new THREE.Group();

  // World groups & environment night/traffic rigs
  private envRig!: EnvironmentRig;
  private eastWall1Group!: THREE.Group;
  private eastWing1Group!: THREE.Group;
  private eastWall2Group!: THREE.Group;
  private eastWing2Group!: THREE.Group;
  private cityCars: CityCarRig[] = [];
  private cityPedestrians: CityPedestrianRig[] = [];
  private trashBinGroup!: THREE.Group;
  private servingCounterGroup!: THREE.Group;
  private counterStackVisuals: THREE.Group[] = [];
  private counterPizzas = 0;
  private deliveryZone!: THREE.Group;
  private scooter!: ScooterRig;

  // Playable Character
  private playerRig!: CharacterRig;
  private playerPos = new THREE.Vector3(-2.4, 0, 2.2);
  private playerCarry: CarryItemType[] = [];
  private playerCarryVisuals: THREE.Object3D[] = [];
  private maxCarry = 6;
  private trashBounce = 0;
  private trashHoldTimer = 0;
  private counterBounce = 0;

  // Spherical Follow Camera
  private camAzimuth = 0.28;
  private camPolar = 0.82;
  private camDistance = 18.5;
  private cameraPos = new THREE.Vector3();
  private cameraLook = new THREE.Vector3(-2.4, 0.7, 2.2);

  // Runtime Entities
  private heldKeys: Record<string, boolean> = {};
  private joystickVec = { x: 0, y: 0 };
  private activeTouchPointers: Map<number, { x: number; y: number }> = new Map();
  private lastPinchDist: number | null = null;
  private draggingCameraPointer: number | null = null;
  private lastDragPos = { x: 0, y: 0 };

  private ovens: OvenRuntime[] = [];
  private tables: TableRuntime[] = [];
  private customers: CustomerActor[] = [];
  private thief: ThiefActor | null = null;
  private cashDrops: CashDrop[] = [];
  private floorMesses: FloorMess[] = [];
  private lastReportedMessCount = 0;
  private staffWorkers: Map<string, StaffWorker> = new Map();
  private floorPads: Map<PadId, FloorPadRig> = new Map();
  private lastPadKey: Map<PadId, string> = new Map();
  private padDrainAcc: Map<PadId, number> = new Map();
  private padBillTimer = 0;

  // Day/Night state
  private dayCount = 1;
  private dayTime = 0.14;
  private lastTimeEmit = -1;
  private lastEmittedPhase: DayPhase | null = null;
  private lastEmittedCanSkip = false;
  private lastEmittedCustCount = -1;

  // Scooter delivery state
  private scooterState: 'parked' | 'outbound' | 'returning' = 'parked';
  private scooterTimer = 2.5;
  private scooterProgress = 0;

  // Spawning & Event tracking
  private nextEntityId = 1;
  private spawnTimer = 1.6;
  private smokeTimer = 0;
  private messSpawnTimer = 30.0;
  private vipSpawnTimer = 34.0;
  private thiefSpawnTimer = 38.0;
  private prevEvent: SpecialEventType | null = null;
  private burnedServeHoldTimer = 0;
  private staffInitialized = false;

  // Sync State
  private syncState: SceneSyncState = {
    money: 40,
    unlockedPads: {
      table3: false,
      table4: false,
      table5: false,
      table6: false,
      oven2: false,
      expansion1: false,
      oven3: false,
      table7: false,
      table8: false,
      table9: false,
      table10: false,
      table11: false,
      expansion2: false,
      table12: false,
      table13: false,
      table14: false,
      table15: false,
      table16: false,
      delivery: false,
    },
    padPaid: {
      table3: 0,
      table4: 0,
      table5: 0,
      table6: 0,
      oven2: 0,
      expansion1: 0,
      oven3: 0,
      table7: 0,
      table8: 0,
      table9: 0,
      table10: 0,
      table11: 0,
      expansion2: 0,
      table12: 0,
      table13: 0,
      table14: 0,
      table15: 0,
      table16: 0,
      delivery: 0,
    },
    padLabels: {
      table3: 'Mesa 3',
      table4: 'Mesa 4',
      table5: 'Mesa 5',
      table6: 'Mesa 6',
      oven2: 'Horno 2',
      expansion1: 'Salón Este',
      oven3: 'Horno 3',
      table7: 'Mesa 7',
      table8: 'Mesa 8',
      table9: 'Mesa 9',
      table10: 'Mesa 10',
      table11: 'Mesa VIP 11',
      expansion2: 'Salón VIP',
      table12: 'Mesa 12',
      table13: 'Mesa 13',
      table14: 'Mesa 14',
      table15: 'Mesa VIP 15',
      table16: 'Mesa VIP 16',
      delivery: 'Moto Delivery',
    },
    staffCounts: { ...INITIAL_STAFF_COUNTS },
    activeEvent: null,
    isPlaying: false,
    pizzaBaseValue: 16,
    rating: 4.5,
    prestigeCount: 0,
  };

  // Pooled particles
  private particles: Particle[] = [];
  private coinGeo = new THREE.CylinderGeometry(0.14, 0.14, 0.04, 10);
  private coinMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0xd97706,
    emissiveIntensity: 0.35,
    roughness: 0.2,
    metalness: 0.85,
  });
  private billGeo = new THREE.BoxGeometry(0.28, 0.04, 0.15);
  private billMat = new THREE.MeshStandardMaterial({
    color: 0x22c55e,
    emissive: 0x15803d,
    emissiveIntensity: 0.3,
    roughness: 0.45,
  });
  private puffGeo = new THREE.DodecahedronGeometry(0.15, 0);
  private smokeMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, transparent: true, opacity: 0.72, roughness: 0.9 });
  private darkSmokeMat = new THREE.MeshStandardMaterial({ color: 0x27272a, transparent: true, opacity: 0.82, roughness: 0.95 });
  private emberMat = new THREE.MeshStandardMaterial({
    color: 0xff6b00,
    emissive: 0xff5500,
    emissiveIntensity: 1.4,
    roughness: 0.4,
  });

  private cleanupEvents: () => void = () => {};

  constructor(
    container: HTMLElement,
    callbacks: SceneCallbacks,
    initialBranchCount = 0,
    initialDayCount = 1,
    initialDayTime = 0.14
  ) {
    this.container = container;
    this.callbacks = callbacks;
    this.currentThemeIdx = initialBranchCount;
    this.dayCount = Math.max(1, initialDayCount);
    this.dayTime = ((initialDayTime % 1) + 1) % 1;

    this.isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.touchAction = 'none';
    container.appendChild(this.renderer.domElement);

    const theme = getBranchTheme(initialBranchCount);
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(theme.skyHex);
    this.scene.fog = new THREE.Fog(theme.skyHex, 42, 88);
    this.scene.add(this.worldRoot);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(36, w / h, 0.5, 165);
    this.computeDesiredCameraPos(this.cameraPos);
    this.camera.position.copy(this.cameraPos);
    this.camera.lookAt(this.cameraLook);

    this.setupLighting();
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.textures = createProceduralTextures(maxAniso, theme);

    this.buildWorld(initialBranchCount);
    this.initParticlePool();
    this.applyDayNightVisuals(0.016);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();
    this.clock.start();
    this.tick();
  }

  private setupLighting(): void {
    this.hemiLight = new THREE.HemisphereLight(0xdbeafe, 0xb45309, 0.72);
    this.hemiLight.position.set(0, 26, 0);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xfff5e4, 1.65);
    this.keyLight.position.set(22, 32, 18);
    this.keyLight.castShadow = true;
    this.keyLight.shadow.mapSize.width = 1024;
    this.keyLight.shadow.mapSize.height = 1024;
    this.keyLight.shadow.camera.near = 4;
    this.keyLight.shadow.camera.far = 75;
    const d = 28;
    this.keyLight.shadow.camera.left = -d;
    this.keyLight.shadow.camera.right = d;
    this.keyLight.shadow.camera.top = d;
    this.keyLight.shadow.camera.bottom = -d;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.02;
    this.scene.add(this.keyLight);

    const rimLight = new THREE.DirectionalLight(0xbae6fd, 0.5);
    rimLight.position.set(-18, 14, -20);
    this.scene.add(rimLight);
  }

  private clearWorldRoot(): void {
    this.floorPads.forEach((p) => p.texture.dispose());
    this.floorPads.clear();
    this.lastPadKey.clear();
    this.ovens.forEach((o) => o.rig.ringTexture.dispose());
    this.ovens = [];
    this.tables = [];
    this.counterStackVisuals = [];
    this.playerCarryVisuals = [];
    this.cityCars = [];
    this.cityPedestrians = [];
    this.worldRoot.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        if (Array.isArray(obj.material)) {
          obj.material.forEach((m) => m.dispose());
        } else {
          obj.material.dispose();
        }
      }
    });
    while (this.worldRoot.children.length > 0) {
      this.worldRoot.remove(this.worldRoot.children[0]);
    }
  }

  private buildWorld(branchIndex: number): void {
    const theme = getBranchTheme(branchIndex);
    this.scene.background = new THREE.Color(theme.skyHex);
    this.scene.fog = new THREE.Fog(theme.skyHex, 42, 88);

    this.envRig = createRestaurantEnvironment(this.textures, theme);
    this.eastWall1Group = this.envRig.eastWall1Group;
    this.eastWing1Group = this.envRig.eastWing1Group;
    this.eastWall2Group = this.envRig.eastWall2Group;
    this.eastWing2Group = this.envRig.eastWing2Group;
    this.cityCars = this.envRig.cars;
    this.cityPedestrians = this.envRig.pedestrians;
    this.worldRoot.add(this.envRig.env);

    // Trash Bin (-8.2, 0, 4.8)
    this.trashBinGroup = createTrashBin(this.textures);
    this.trashBinGroup.position.copy(TRASH_POS);
    this.worldRoot.add(this.trashBinGroup);

    // Serving Counter (-5.8, 0, 0.5)
    this.servingCounterGroup = createServingCounter(this.textures);
    this.servingCounterGroup.position.copy(SERVING_COUNTER_POS);
    this.worldRoot.add(this.servingCounterGroup);

    for (let i = 0; i < 12; i++) {
      const box = createPizzaMesh(true, this.textures, false);
      const col = i % 2;
      const tier = Math.floor(i / 2);
      box.position.set(-0.5 + col * 0.85, 0.96 + tier * 0.095, 0);
      box.visible = false;
      this.servingCounterGroup.add(box);
      this.counterStackVisuals.push(box);
    }

    // 3 Ovens along kitchen back wall (manual cooking until Chefs hired!)
    const ovenSpecs: Array<{ id: 1 | 2 | 3; x: number; z: number; dur: number; visible: boolean }> = [
      { id: 1, x: -8.0, z: -5.6, dur: 2.2, visible: true },
      { id: 2, x: -4.8, z: -5.6, dur: 1.5, visible: false },
      { id: 3, x: -1.6, z: -5.6, dur: 1.15, visible: false },
    ];
    ovenSpecs.forEach((spec) => {
      const rig = createBrickOven(this.textures, this.isSoftwareGl, spec.id);
      rig.group.position.set(spec.x, 0, spec.z);
      rig.group.visible = spec.visible;
      this.worldRoot.add(rig.group);
      this.ovens.push({
        id: spec.id,
        rig,
        pos: new THREE.Vector3(spec.x, 0, spec.z),
        pickupPos: new THREE.Vector3(spec.x, 0, spec.z + 1.95),
        state: 'idle',
        chefStarted: false,
        timer: 0,
        bakeDuration: spec.dur,
        bounce: 0,
        lastRingKey: '',
      });
    });

    // 16 Spacious Tables across Base Hall, East Salon, & Grand VIP Lounge
    TABLE_LAYOUTS.forEach((cfg, index) => {
      const grp = createDiningTable(this.textures, cfg.isVip);
      grp.position.set(cfg.x, 0, cfg.z);
      const isInitial = cfg.pad === null;
      grp.visible = isInitial;
      this.worldRoot.add(grp);
      this.tables.push({
        index,
        id: cfg.id,
        group: grp,
        // Front aisle service point clear of left/right chairs!
        servicePos: new THREE.Vector3(cfg.x, 0, cfg.z + 1.28),
        isVip: cfg.isVip,
        unlocked: isInitial,
        state: 'empty',
        customer: null,
        waitTimer: 0,
        eatTimer: 0,
        greatService: false,
        bounce: 0,
      });
    });

    // Delivery Zone & Scooter (East Outer Bay x = 30.15, z = 5.0)
    const del = createDeliveryZone(this.textures);
    this.deliveryZone = del.zone;
    this.scooter = del.scooter;
    this.deliveryZone.visible = false;
    this.scooter.group.visible = false;
    this.worldRoot.add(this.deliveryZone);
    this.worldRoot.add(this.scooter.group);

    // Floor Unlock Pads
    PAD_DEFINITIONS.forEach((def) => {
      const rig = createFloorPad(this.textures, this.syncState.padLabels[def.id], def.cost);
      rig.group.position.set(def.x, 0, def.z);
      this.worldRoot.add(rig.group);
      this.floorPads.set(def.id, rig);
    });

    // Playable Character
    this.playerRig = createCharacter('player', 0xdc2626, this.textures);
    this.playerRig.group.position.copy(this.playerPos);
    this.worldRoot.add(this.playerRig.group);
  }

  private initParticlePool(): void {
    for (let i = 0; i < 64; i++) {
      const isCoin = i < 18;
      const isBill = i >= 18 && i < 34;
      const mesh = new THREE.Mesh(
        isCoin ? this.coinGeo : isBill ? this.billGeo : this.puffGeo,
        isCoin ? this.coinMat : isBill ? this.billMat : this.smokeMat
      );
      mesh.visible = false;
      this.scene.add(mesh);
      this.particles.push({
        mesh,
        vel: new THREE.Vector3(),
        life: 0,
        maxLife: 1,
        gravity: -8,
        spin: 6,
        active: false,
      });
    }
  }

  private spawnBurst(
    origin: THREE.Vector3,
    type: 'coin' | 'bill' | 'ember' | 'smoke' | 'dark_smoke',
    count: number,
    targetPos?: THREE.Vector3
  ): void {
    let spawned = 0;
    for (const p of this.particles) {
      if (p.active) continue;
      if (type === 'coin' && p.mesh.geometry !== this.coinGeo) continue;
      if (type === 'bill' && p.mesh.geometry !== this.billGeo) continue;
      if (type !== 'coin' && type !== 'bill' && p.mesh.geometry !== this.puffGeo) continue;

      p.active = true;
      p.mesh.visible = true;
      p.mesh.material =
        type === 'coin'
          ? this.coinMat
          : type === 'bill'
            ? this.billMat
            : type === 'smoke'
              ? this.smokeMat
              : type === 'dark_smoke'
                ? this.darkSmokeMat
                : this.emberMat;

      p.mesh.position.copy(origin);
      p.mesh.position.x += (Math.random() - 0.5) * 0.28;
      p.mesh.position.z += (Math.random() - 0.5) * 0.28;

      if (type === 'bill' && targetPos) {
        _dir.subVectors(targetPos, origin);
        p.vel.set(_dir.x * 2.4, 3.2, _dir.z * 2.4);
        p.gravity = -9.5;
        p.maxLife = 0.42;
        p.spin = 8;
      } else if (type === 'coin') {
        p.vel.set((Math.random() - 0.5) * 2.4, 3.5 + Math.random() * 1.6, (Math.random() - 0.5) * 2.4);
        p.gravity = -10.5;
        p.maxLife = 0.68;
        p.spin = 7;
      } else if (type === 'ember') {
        p.vel.set((Math.random() - 0.5) * 2.0, 2.3 + Math.random() * 1.5, (Math.random() - 0.5) * 2.0);
        p.gravity = -4.5;
        p.maxLife = 0.52;
        p.spin = 3;
      } else {
        p.vel.set((Math.random() - 0.5) * 0.4, 1.4 + Math.random() * 0.6, (Math.random() - 0.5) * 0.4);
        p.gravity = 0.25;
        p.maxLife = 1.25;
        p.spin = 1.2;
      }
      p.life = p.maxLife;
      spawned++;
      if (spawned >= count) break;
    }
  }

  public setJoystickInput(x: number, y: number): void {
    this.joystickVec.x = x;
    this.joystickVec.y = y;
  }

  public rotateCamera(deltaAzimuth: number): void {
    this.camAzimuth += deltaAzimuth;
  }

  public zoomCamera(deltaDistance: number): void {
    this.camDistance = THREE.MathUtils.clamp(this.camDistance + deltaDistance, 11.5, 32);
  }

  public resetCamera(): void {
    this.camAzimuth = 0.28;
    this.camPolar = 0.82;
    this.camDistance = 18.5;
    this.computeDesiredCameraPos(this.cameraPos);
    this.cameraLook.copy(this.playerPos).setY(0.7);
  }

  private computeDesiredCameraPos(out: THREE.Vector3): void {
    const horiz = Math.sin(this.camPolar) * this.camDistance;
    const vert = Math.cos(this.camPolar) * this.camDistance;
    out.set(
      this.playerPos.x + Math.sin(this.camAzimuth) * horiz,
      vert + 0.7,
      this.playerPos.z + Math.cos(this.camAzimuth) * horiz
    );
  }

  public resetForPrestige(newBranchCount?: number): void {
    const targetBranch = newBranchCount !== undefined ? newBranchCount : this.currentThemeIdx + 1;
    this.switchBranch(targetBranch);
  }

  public switchBranch(targetBranchIndex: number): void {
    const clampedBranch = Math.max(0, Math.min(9, Math.floor(targetBranchIndex)));

    this.customers.forEach((c) => this.scene.remove(c.rig.group));
    this.customers = [];
    this.cashDrops.forEach((d) => this.scene.remove(d.mesh));
    this.cashDrops = [];
    this.floorMesses.forEach((m) => this.scene.remove(m.mesh));
    this.floorMesses = [];
    this.callbacks.onDirtyCountChanged(0);
    this.lastReportedMessCount = 0;

    this.staffWorkers.forEach((w) => this.scene.remove(w.rig.group));
    this.staffWorkers.clear();
    this.staffInitialized = false;
    this.padDrainAcc.clear();

    if (this.thief) {
      this.scene.remove(this.thief.rig.group);
      this.thief = null;
    }
    this.thiefSpawnTimer = 38.0;

    this.particles.forEach((p) => {
      p.active = false;
      p.mesh.visible = false;
    });

    this.playerCarry = [];
    this.playerCarryVisuals = [];
    this.callbacks.onCarryChanged([]);
    this.playerPos.set(-2.4, 0, 2.2);
    this.trashHoldTimer = 0;
    this.burnedServeHoldTimer = 0;
    this.trashBounce = 0;
    this.counterBounce = 0;
    this.prevEvent = null;

    this.counterPizzas = 0;
    this.vipSpawnTimer = 34.0;
    this.spawnTimer = 1.6;
    this.messSpawnTimer = 30.0;
    this.scooterState = 'parked';
    this.scooterTimer = 2.5;
    this.scooterProgress = 0;

    const themeChanged = clampedBranch !== this.currentThemeIdx;
    this.currentThemeIdx = clampedBranch;

    if (themeChanged) {
      this.textures.disposeAll();
      this.textures = createProceduralTextures(
        this.renderer.capabilities.getMaxAnisotropy(),
        getBranchTheme(clampedBranch)
      );
      this.clearWorldRoot();
      this.buildWorld(clampedBranch);
    } else {
      this.rebuildCarryVisuals(this.playerRig, this.playerCarry, this.playerCarryVisuals);
      this.playerRig.group.position.copy(this.playerPos);
      this.playerRig.group.rotation.y = 0;
      this.updateCounterVisuals();
      this.ovens.forEach((o, i) => {
        o.rig.group.visible = i === 0;
        o.state = 'idle';
        o.chefStarted = false;
        o.timer = 0;
        o.rig.pizzaPreview.visible = false;
        o.rig.burnedPreview.visible = false;
        this.updateOvenRing(o, 0, 'idle');
      });
      this.tables.forEach((t, idx) => {
        t.unlocked = idx < 2;
        t.group.visible = idx < 2;
        t.state = 'empty';
        t.customer = null;
        this.setTableVisuals(t, false, false);
      });
      this.scooter.group.position.set(31.4, 0, 5.2);
      this.scooter.group.rotation.y = 0;
    }

    this.resetCamera();
    this.applyDayNightVisuals(0.016);
  }

  public skipToNextDay(): void {
    const phase = this.getDayPhase(this.dayTime);
    const customersInside = this.customers.filter((c) => c.state !== 'leaving').length;
    if (phase !== 'night' || customersInside > 0) return;
    this.dayCount += 1;
    this.dayTime = 0.02;
    this.spawnTimer = 1.2;
    this.vipSpawnTimer = Math.min(this.vipSpawnTimer, 22.0);
    this.staffWorkers.forEach((w) => {
      w.reservedType = null;
      w.reservedTarget = null;
      w.actionTimer = 0;
      w.isSweeping = false;
      w.targetPos.copy(w.homePos);
      w.rig.leftLeg.rotation.x = 0;
      w.rig.rightLeg.rotation.x = 0;
      w.rig.bodyGroup.position.y = 0;
      if (w.rig.broomPivot) w.rig.broomPivot.rotation.z = 0;
    });
    soundEngine.playMorningChime();
    this.applyDayNightVisuals(1.0);
    this.emitTimeUpdate(true);
  }

  private getStaffHomePos(role: StaffRole, slotIndex: number): THREE.Vector3 {
    const col = slotIndex % 2;
    const row = Math.floor(slotIndex / 2);
    switch (role) {
      case 'chef':
        return new THREE.Vector3(-6.4 + (slotIndex % 3) * 1.4, 0, -2.0 - Math.floor(slotIndex / 3) * 0.9);
      case 'waiter':
        return new THREE.Vector3(-2.6 + col * 0.95, 0, -0.4 + row * 0.95);
      case 'dishCleaner':
        return new THREE.Vector3(-5.8 + col * 0.95, 0, 2.8 + row * 0.9);
      case 'janitor':
        return new THREE.Vector3(-3.2 + col * 0.95, 0, 4.4 - row * 0.9);
      case 'guard':
        return new THREE.Vector3(-0.4 + col * 0.95, 0, 2.6 + row * 0.9);
      case 'collector':
        return new THREE.Vector3(-0.9 + col * 0.95, 0, 4.4 - row * 0.9);
    }
  }

  public sync(state: SceneSyncState): void {
    this.syncState = state;

    if (state.activeEvent === 'golden_vip' && this.prevEvent !== 'golden_vip') {
      this.spawnCustomer(true);
    }
    this.prevEvent = state.activeEvent;

    // Sync Ovens 2 & 3 visibility
    const showOven2 = Boolean(state.unlockedPads.oven2);
    if (showOven2 && !this.ovens[1].rig.group.visible) {
      this.ovens[1].rig.group.visible = true;
      this.ovens[1].bounce = 1;
    } else if (!showOven2) {
      this.ovens[1].rig.group.visible = false;
    }

    const showOven3 = Boolean(state.unlockedPads.oven3);
    if (showOven3 && !this.ovens[2].rig.group.visible) {
      this.ovens[2].rig.group.visible = true;
      this.ovens[2].bounce = 1;
    } else if (!showOven3) {
      this.ovens[2].rig.group.visible = false;
    }

    // Sync all 16 tables
    TABLE_LAYOUTS.forEach((cfg, idx) => {
      const t = this.tables[idx];
      if (!t) return;
      const shouldShow = cfg.pad === null ? true : Boolean(state.unlockedPads[cfg.pad]);
      if (shouldShow && !t.unlocked) {
        t.unlocked = true;
        t.group.visible = true;
        t.bounce = 1;
      } else if (!shouldShow) {
        t.unlocked = false;
        t.group.visible = false;
      }
    });

    // Dual Expansions visibility
    const exp1 = Boolean(state.unlockedPads.expansion1);
    const exp2 = Boolean(state.unlockedPads.expansion2);
    this.eastWall1Group.visible = !exp1;
    this.eastWing1Group.visible = exp1;
    this.eastWall2Group.visible = exp1 && !exp2;
    this.eastWing2Group.visible = exp2;

    this.deliveryZone.visible = Boolean(state.unlockedPads.delivery);
    this.scooter.group.visible = Boolean(state.unlockedPads.delivery);

    const roleColors: Record<StaffRole, number> = {
      chef: 0xffffff,
      waiter: 0xdc2626,
      dishCleaner: 0x2563eb,
      janitor: 0x16a34a,
      guard: 0x1e3a8a,
      collector: 0xeab308,
    };

    const roles: StaffRole[] = ['chef', 'waiter', 'dishCleaner', 'janitor', 'guard', 'collector'];
    roles.forEach((role) => {
      const desiredCount = Math.max(0, state.staffCounts[role] || 0);
      for (let i = 0; i < desiredCount; i++) {
        const id = `${role}_${i}`;
        if (!this.staffWorkers.has(id)) {
          const homePos = this.getStaffHomePos(role, i);
          const rig = createCharacter(role, roleColors[role], this.textures);
          const spawnAt = this.staffInitialized
            ? DOOR_INSIDE.clone().add(new THREE.Vector3((Math.random() - 0.5) * 1.2, 0, -0.5))
            : homePos;
          rig.group.position.copy(spawnAt);
          this.scene.add(rig.group);
          this.staffWorkers.set(id, {
            id,
            role,
            slotIndex: i,
            rig,
            carry: [],
            carryMeshes: [],
            homePos,
            targetPos: homePos.clone(),
            reservedTarget: null,
            reservedType: null,
            actionTimer: 0,
            isSweeping: false,
            walkPhase: Math.random() * Math.PI * 2,
          });
          if (this.staffInitialized) {
            this.spawnBurst(spawnAt.clone().setY(0.9), 'coin', 10);
          }
        }
      }

      Array.from(this.staffWorkers.values()).forEach((w) => {
        if (w.role === role && w.slotIndex >= desiredCount) {
          this.scene.remove(w.rig.group);
          this.staffWorkers.delete(w.id);
        }
      });
    });

    if (!this.staffInitialized) {
      this.staffInitialized = true;
    }

    PAD_DEFINITIONS.forEach((def) => {
      const rig = this.floorPads.get(def.id);
      if (!rig) return;
      const unlocked = state.unlockedPads[def.id];
      const prereqMet = !def.requires || state.unlockedPads[def.requires];
      rig.group.visible = !unlocked && prereqMet;
      if (rig.group.visible) {
        const paid = state.padPaid[def.id] || 0;
        const remaining = Math.max(0, def.cost - paid);
        const progress = Math.min(1, paid / def.cost);
        const canAfford = state.money >= 1;
        const label = state.padLabels[def.id];
        const key = `${label}_${Math.ceil(remaining)}_${Math.round(progress * 40)}_${canAfford}`;
        if (this.lastPadKey.get(def.id) !== key) {
          this.lastPadKey.set(def.id, key);
          redrawFloorPadCanvas(rig.canvas, label, remaining, progress, canAfford);
          rig.texture.needsUpdate = true;
        }
      }
    });
  }

  private bindEvents(): void {
    const canvas = this.renderer.domElement;

    const onKeyDown = (e: KeyboardEvent) => {
      this.heldKeys[e.code] = true;
    };
    const onKeyUp = (e: KeyboardEvent) => {
      this.heldKeys[e.code] = false;
    };
    const onBlur = () => {
      this.heldKeys = {};
      this.activeTouchPointers.clear();
      this.draggingCameraPointer = null;
      this.lastPinchDist = null;
    };

    const onContextMenu = (e: MouseEvent) => {
      e.preventDefault();
    };

    const onPointerDown = (e: PointerEvent) => {
      if (!this.syncState.isPlaying) return;
      if (e.pointerType === 'touch') {
        this.activeTouchPointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (this.activeTouchPointers.size === 2) {
          const pts = Array.from(this.activeTouchPointers.values());
          this.lastPinchDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        }
      } else {
        this.draggingCameraPointer = e.pointerId;
        this.lastDragPos = { x: e.clientX, y: e.clientY };
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!this.syncState.isPlaying) return;
      if (e.pointerType === 'touch') {
        const prev = this.activeTouchPointers.get(e.pointerId);
        if (!prev) return;
        this.activeTouchPointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (this.activeTouchPointers.size === 1) {
          const dx = e.clientX - prev.x;
          const dy = e.clientY - prev.y;
          this.camAzimuth -= dx * 0.0065;
          this.camPolar = THREE.MathUtils.clamp(this.camPolar - dy * 0.005, 0.42, 1.15);
        } else if (this.activeTouchPointers.size === 2) {
          const pts = Array.from(this.activeTouchPointers.values());
          const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
          if (this.lastPinchDist !== null) {
            const delta = this.lastPinchDist - dist;
            this.camDistance = THREE.MathUtils.clamp(this.camDistance + delta * 0.04, 11.5, 32);
          }
          this.lastPinchDist = dist;
        }
      } else if (this.draggingCameraPointer === e.pointerId) {
        const dx = e.clientX - this.lastDragPos.x;
        const dy = e.clientY - this.lastDragPos.y;
        this.lastDragPos = { x: e.clientX, y: e.clientY };
        this.camAzimuth -= dx * 0.006;
        this.camPolar = THREE.MathUtils.clamp(this.camPolar - dy * 0.0045, 0.42, 1.15);
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      if (e.pointerType === 'touch') {
        this.activeTouchPointers.delete(e.pointerId);
        if (this.activeTouchPointers.size < 2) {
          this.lastPinchDist = null;
        }
      } else if (this.draggingCameraPointer === e.pointerId) {
        this.draggingCameraPointer = null;
      }
    };

    const onWheel = (e: WheelEvent) => {
      if (!this.syncState.isPlaying) return;
      this.camDistance = THREE.MathUtils.clamp(this.camDistance + e.deltaY * 0.012, 11.5, 32);
    };

    const onResize = () => {
      if (this.disposed) return;
      const w = this.container.clientWidth || window.innerWidth;
      const h = this.container.clientHeight || window.innerHeight;
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
      this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    canvas.addEventListener('contextmenu', onContextMenu);
    canvas.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    canvas.addEventListener('wheel', onWheel, { passive: true });
    window.addEventListener('resize', onResize);

    this.cleanupEvents = () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      canvas.removeEventListener('contextmenu', onContextMenu);
      canvas.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      canvas.removeEventListener('wheel', onWheel);
      window.removeEventListener('resize', onResize);
    };
  }

  private worldToScreen(worldPos: THREE.Vector3): { x: number; y: number } {
    _projVec.copy(worldPos).project(this.camera);
    const rect = this.renderer.domElement.getBoundingClientRect();
    return {
      x: rect.left + ((_projVec.x + 1) * 0.5) * rect.width,
      y: rect.top + ((-_projVec.y + 1) * 0.5) * rect.height,
    };
  }

  private rebuildCarryVisuals(rig: CharacterRig, items: CarryItemType[], pool: THREE.Object3D[]): void {
    pool.forEach((m) => rig.carryStackAnchor.remove(m));
    pool.length = 0;

    items.forEach((item, idx) => {
      let mesh: THREE.Object3D;
      if (item === 'fresh_pizza') {
        mesh = createPizzaMesh(true, this.textures, false);
        mesh.scale.setScalar(0.84);
      } else if (item === 'burned_pizza') {
        mesh = createPizzaMesh(false, this.textures, true);
        mesh.scale.setScalar(0.84);
      } else {
        mesh = createDirtyPlateMesh();
      }
      mesh.position.y = idx * 0.125;
      rig.carryStackAnchor.add(mesh);
      pool.push(mesh);
    });
  }

  private updateCounterVisuals(): void {
    this.counterStackVisuals.forEach((m, idx) => {
      m.visible = idx < this.counterPizzas;
    });
  }

  private setTableVisuals(t: TableRuntime, hasPizza: boolean, isDirty: boolean): void {
    const p = t.group.getObjectByName('tablePizza');
    const d = t.group.getObjectByName('dirtyPlates');
    const ds = t.group.getObjectByName('dirtySprite');
    if (p) p.visible = hasPizza;
    if (d) d.visible = isDirty;
    if (ds) ds.visible = isDirty;
  }

  private updatePlayer(dt: number): void {
    if (!this.syncState.isPlaying) return;

    if (this.heldKeys['KeyQ']) this.camAzimuth -= dt * 1.9;
    if (this.heldKeys['KeyE']) this.camAzimuth += dt * 1.9;

    let ix = this.joystickVec.x;
    let iy = this.joystickVec.y;
    if (this.heldKeys['KeyW'] || this.heldKeys['ArrowUp']) iy -= 1;
    if (this.heldKeys['KeyS'] || this.heldKeys['ArrowDown']) iy += 1;
    if (this.heldKeys['KeyA'] || this.heldKeys['ArrowLeft']) ix -= 1;
    if (this.heldKeys['KeyD'] || this.heldKeys['ArrowRight']) ix += 1;

    const len = Math.hypot(ix, iy);
    if (len > 0.05) {
      if (len > 1) {
        ix /= len;
        iy /= len;
      }

      this.camera.getWorldDirection(_camForward);
      _camForward.y = 0;
      _camForward.normalize();
      _camRight.set(-_camForward.z, 0, _camForward.x);

      _moveVec.set(0, 0, 0);
      _moveVec.addScaledVector(_camRight, ix);
      _moveVec.addScaledVector(_camForward, -iy);

      const speed = 6.5;
      this.playerPos.addScaledVector(_moveVec, speed * dt);
      this.applyWorldConstraints(this.playerPos);

      this.playerRig.group.position.copy(this.playerPos);
      this.playerRig.group.rotation.y = Math.atan2(_moveVec.x, _moveVec.z);

      const walkT = this.clock.elapsedTime * 13;
      const swing = Math.sin(walkT) * 0.62;
      this.playerRig.leftLeg.rotation.x = swing;
      this.playerRig.rightLeg.rotation.x = -swing;
      this.playerRig.bodyGroup.position.y = Math.abs(Math.sin(walkT)) * 0.06;
      if (this.playerCarry.length === 0) {
        this.playerRig.leftArm.rotation.x = -swing * 0.6;
        this.playerRig.rightArm.rotation.x = swing * 0.6;
      }
    } else {
      this.playerRig.leftLeg.rotation.x = 0;
      this.playerRig.rightLeg.rotation.x = 0;
      this.playerRig.bodyGroup.position.y = 0;
      if (this.playerCarry.length === 0) {
        this.playerRig.leftArm.rotation.x = 0;
        this.playerRig.rightArm.rotation.x = 0;
      }
    }

    if (this.playerCarry.length > 0) {
      this.playerRig.leftArm.rotation.x = -0.95;
      this.playerRig.rightArm.rotation.x = -0.95;
    }

    const hasTrash = this.playerCarry.some((c) => c === 'burned_pizza' || c === 'dirty_plate');
    const hasFresh = this.playerCarry.some((c) => c === 'fresh_pizza');
    let carryDirty = false;

    // 1. Pick up ready/warning/burned pizzas from Ovens
    this.ovens.forEach((oven) => {
      if (!oven.rig.group.visible) return;
      const d = this.playerPos.distanceTo(oven.pickupPos);
      if (d < 1.85) {
        if ((oven.state === 'ready' || oven.state === 'warning') && !hasTrash && this.playerCarry.length < this.maxCarry) {
          this.playerCarry.push('fresh_pizza');
          oven.state = 'idle';
          oven.timer = 0;
          oven.bounce = 0.85;
          oven.rig.pizzaPreview.visible = false;
          this.updateOvenRing(oven, 0, 'idle');
          this.spawnBurst(oven.pos.clone().setY(1.2), 'ember', 5);
          soundEngine.playPickupStack();
          carryDirty = true;
        } else if (oven.state === 'burned' && !hasFresh && this.playerCarry.length < this.maxCarry) {
          this.playerCarry.push('burned_pizza');
          oven.state = 'idle';
          oven.timer = 0;
          oven.bounce = 0.7;
          oven.rig.burnedPreview.visible = false;
          this.updateOvenRing(oven, 0, 'idle');
          soundEngine.playPickupStack();
          carryDirty = true;
        }
      }
    });

    // 2. Pick up Fresh Pizzas from Serving Counter
    if (!hasTrash && this.counterPizzas > 0 && this.playerCarry.length < this.maxCarry) {
      if (this.playerPos.distanceTo(SERVING_COUNTER_POS) < 2.05) {
        this.counterPizzas--;
        this.updateCounterVisuals();
        this.counterBounce = 0.7;
        this.playerCarry.push('fresh_pizza');
        soundEngine.playPickupStack();
        carryDirty = true;
      }
    }

    // 3. Serve waiting Tables (fresh pizza OR accidental burned pizza) OR Pick up Dirty Plates
    let nearWaitingWithBurned = false;
    this.tables.forEach((t) => {
      if (!t.unlocked) return;
      const d = this.playerPos.distanceTo(t.group.position);
      if (d < 2.15) {
        if (t.state === 'waiting_food') {
          const freshIdx = this.playerCarry.lastIndexOf('fresh_pizza');
          if (freshIdx !== -1) {
            this.playerCarry.splice(freshIdx, 1);
            this.serveTable(t);
            carryDirty = true;
          } else if (d < 1.65) {
            const burnedIdx = this.playerCarry.lastIndexOf('burned_pizza');
            if (burnedIdx !== -1) {
              nearWaitingWithBurned = true;
              this.burnedServeHoldTimer += dt;
              if (this.burnedServeHoldTimer >= 0.45) {
                this.burnedServeHoldTimer = 0;
                this.playerCarry.splice(burnedIdx, 1);
                this.serveTableBurned(t);
                carryDirty = true;
              }
            }
          }
        } else if (t.state === 'dirty' && !hasFresh && this.playerCarry.length < this.maxCarry) {
          this.playerCarry.push('dirty_plate');
          t.state = 'empty';
          t.bounce = 0.6;
          this.setTableVisuals(t, false, false);
          soundEngine.playPickupStack();
          carryDirty = true;
        }
      }
    });
    if (!nearWaitingWithBurned) {
      this.burnedServeHoldTimer = 0;
    }

    // 4. Trash Bin: Instant dump for trash/burned, 0.45s hold to discard extra fresh pizzas
    if (this.playerCarry.length > 0 && this.playerPos.distanceTo(TRASH_POS) < 1.85) {
      if (hasTrash) {
        this.playerCarry = this.playerCarry.filter((item) => item === 'fresh_pizza');
        this.trashBounce = 0.9;
        this.spawnBurst(TRASH_POS.clone().setY(1.1), 'smoke', 5);
        soundEngine.playTrashDump();
        carryDirty = true;
      } else if (hasFresh) {
        this.trashHoldTimer += dt;
        if (this.trashHoldTimer >= 0.45) {
          this.trashHoldTimer = 0;
          this.playerCarry = [];
          this.trashBounce = 0.9;
          this.spawnBurst(TRASH_POS.clone().setY(1.1), 'smoke', 5);
          soundEngine.playTrashDump();
          const sp = this.worldToScreen(TRASH_POS.clone().setY(1.4));
          this.callbacks.onTrashCleared(sp.x, sp.y);
          carryDirty = true;
        }
      }
    } else {
      this.trashHoldTimer = 0;
    }

    // 5. Clean Floor Messes manually by walking over them
    for (let i = this.floorMesses.length - 1; i >= 0; i--) {
      const m = this.floorMesses[i];
      if (this.playerPos.distanceTo(m.pos) < 1.35) {
        m.cleanProgress += dt * 2.2;
        const ring = m.mesh.getObjectByName('cleanRing') as THREE.Mesh | undefined;
        if (ring) {
          const mat = ring.material as THREE.MeshBasicMaterial;
          mat.color.setHex(0x22c55e);
          ring.scale.setScalar(1 - m.cleanProgress * 0.45);
        }
        if (m.cleanProgress >= 1) {
          const sp = this.worldToScreen(m.pos.clone().setY(1.0));
          this.scene.remove(m.mesh);
          this.floorMesses.splice(i, 1);
          soundEngine.playCleanFloor();
          this.spawnBurst(m.pos.clone().setY(0.3), 'coin', 4);
          this.callbacks.onRatingChange(0.03, 'clean', sp.x, sp.y);
        }
      }
    }

    if (carryDirty) {
      this.rebuildCarryVisuals(this.playerRig, this.playerCarry, this.playerCarryVisuals);
      this.callbacks.onCarryChanged([...this.playerCarry]);
    }

    // 6. Floor Unlock Pads
    this.padBillTimer -= dt;
    PAD_DEFINITIONS.forEach((def) => {
      if (this.syncState.unlockedPads[def.id]) return;
      if (def.requires && !this.syncState.unlockedPads[def.requires]) return;

      const dist = Math.hypot(this.playerPos.x - def.x, this.playerPos.z - def.z);
      if (dist < 1.25 && this.syncState.money >= 1) {
        const paid = this.syncState.padPaid[def.id] || 0;
        const remaining = def.cost - paid;
        if (remaining <= 0) return;

        const drainRate = Math.max(48, def.cost * 0.9);
        const acc = (this.padDrainAcc.get(def.id) || 0) + Math.min(remaining, this.syncState.money, drainRate * dt);
        if (acc >= 1) {
          const spendInt = Math.min(Math.floor(acc), Math.floor(this.syncState.money), Math.ceil(remaining));
          if (spendInt >= 1) {
            this.padDrainAcc.set(def.id, acc - spendInt);
            this.callbacks.onPadSpend(def.id, spendInt);
            soundEngine.playPadTick();

            if (this.padBillTimer <= 0) {
              this.padBillTimer = 0.09;
              this.spawnBurst(
                this.playerPos.clone().setY(0.95),
                'bill',
                1,
                new THREE.Vector3(def.x, 0.2, def.z)
              );
            }

            if (paid + spendInt >= def.cost) {
              soundEngine.playBuildZone();
              this.spawnBurst(new THREE.Vector3(def.x, 0.6, def.z), 'coin', 12);
              const sp = this.worldToScreen(new THREE.Vector3(def.x, 1.5, def.z));
              this.callbacks.onPadCompleted(def.id, sp.x, sp.y);
            }
          }
        } else {
          this.padDrainAcc.set(def.id, acc);
        }
      }
    });
  }

  private pushOutCircle(
    ox: number,
    oz: number,
    radius: number,
    targetVec = this.playerPos,
    moveDir?: THREE.Vector3
  ): void {
    const dx = targetVec.x - ox;
    const dz = targetVec.z - oz;
    const dSq = dx * dx + dz * dz;
    if (dSq < radius * radius && dSq > 0.0001) {
      const d = Math.sqrt(dSq);
      const nx = dx / d;
      const nz = dz / d;
      targetVec.x = ox + nx * radius;
      targetVec.z = oz + nz * radius;

      if (moveDir) {
        const dot = moveDir.x * nx + moveDir.z * nz;
        if (dot < -0.1) {
          const cross = moveDir.x * nz - moveDir.z * nx;
          const sign = cross >= 0 ? 1 : -1;
          moveDir.x = -nz * sign;
          moveDir.z = nx * sign;
        }
      }
    }
  }

  private applyWorldConstraints(pos: THREE.Vector3, moveDir?: THREE.Vector3): void {
    const maxX = this.syncState.unlockedPads.expansion2
      ? 29.2
      : this.syncState.unlockedPads.expansion1
        ? 19.2
        : 9.2;
    pos.x = THREE.MathUtils.clamp(pos.x, -9.2, maxX);
    pos.z = THREE.MathUtils.clamp(pos.z, -7.2, 7.2);

    this.ovens.forEach((o) => {
      if (o.rig.group.visible) {
        this.pushOutCircle(o.pos.x, o.pos.z, 1.15, pos, moveDir);
      }
    });
    this.pushOutCircle(SERVING_COUNTER_POS.x, SERVING_COUNTER_POS.z, 1.18, pos, moveDir);
    this.pushOutCircle(TRASH_POS.x, TRASH_POS.z, 0.75, pos, moveDir);
    this.tables.forEach((t) => {
      if (t.unlocked) this.pushOutCircle(t.group.position.x, t.group.position.z, 1.02, pos, moveDir);
    });
  }

  private serveTable(t: TableRuntime): void {
    const restaurantDirty = this.floorMesses.length >= 3;
    const isVipCust = t.customer?.isVip ?? false;

    if (isVipCust && restaurantDirty) {
      this.serveTableBurned(t, true);
      return;
    }

    t.state = 'eating';
    t.eatTimer = 3.4;
    t.bounce = 0.85;
    t.greatService = t.waitTimer < (isVipCust ? 18.0 : 14.0);
    this.setTableVisuals(t, true, false);
    soundEngine.playPickupStack();

    if (t.customer) {
      t.customer.mood = isVipCust ? 'vipHappy' : t.greatService ? 'star' : 'happy';
      if (t.customer.rig.moodSprite) {
        t.customer.rig.moodSprite.material.map = this.textures.emojiSprites[t.customer.mood];
        t.customer.rig.moodSprite.visible = true;
      }
      if (t.customer.rig.patienceGroup) {
        t.customer.rig.patienceGroup.visible = false;
      }
    }

    const sp = this.worldToScreen(t.group.position.clone().setY(1.8));
    this.callbacks.onRatingChange(t.greatService ? (isVipCust ? 0.1 : 0.05) : 0.02, 'happy', sp.x, sp.y);
  }

  private serveTableBurned(t: TableRuntime, fromDirtyFloor = false): void {
    const cust = t.customer;
    const isVip = cust?.isVip ?? false;
    if (cust) {
      cust.mood = fromDirtyFloor ? 'disgust' : 'angry';
      if (cust.rig.moodSprite) {
        cust.rig.moodSprite.material.map = this.textures.emojiSprites[cust.mood];
        cust.rig.moodSprite.visible = true;
      }
      if (cust.rig.patienceGroup) {
        cust.rig.patienceGroup.visible = false;
      }
      cust.state = 'leaving';
      cust.targetPos.copy(DOOR_INSIDE);
      cust.tableIndex = -1;
    }
    t.customer = null;
    t.state = 'empty';
    t.waitTimer = 0;
    t.bounce = 0.7;
    this.setTableVisuals(t, false, false);

    soundEngine.playAngryCustomer();
    const sp = this.worldToScreen(t.group.position.clone().setY(1.85));
    this.callbacks.onRatingChange(isVip ? -0.3 : -0.18, isVip ? 'vip_angry' : 'angry', sp.x, sp.y);
  }

  private updateOvens(dt: number, elapsed: number): void {
    const chefCount = this.syncState.staffCounts.chef || 0;
    const chefBoost = chefCount > 0 ? 1 + Math.min(0.65, (chefCount - 1) * 0.15) : 1.0;

    this.ovens.forEach((oven) => {
      if (!oven.rig.group.visible) return;

      const playerCookingHere = this.syncState.isPlaying && this.playerPos.distanceTo(oven.pickupPos) < 1.85;

      (oven.rig.cookPadRing.material as THREE.MeshBasicMaterial).color.setHex(
        playerCookingHere ? 0x22c55e : 0xf97316
      );

      if (oven.state === 'idle') {
        oven.chefStarted = false;
        this.updateOvenRing(oven, 0, 'idle');
        if (playerCookingHere) {
          oven.state = 'baking';
          oven.timer = 0;
        }
      } else if (oven.state === 'baking') {
        if (playerCookingHere || (oven.chefStarted && chefCount > 0)) {
          const speedMult =
            playerCookingHere && oven.chefStarted ? 1.45 * chefBoost : oven.chefStarted ? chefBoost : 1.0;
          oven.timer += dt * speedMult;
          const p01 = Math.min(1, oven.timer / oven.bakeDuration);
          this.updateOvenRing(oven, p01, 'baking');
          if (Math.random() < dt * 2.5) {
            this.spawnBurst(oven.pos.clone().setY(1.2), 'ember', 1);
          }
          if (oven.timer >= oven.bakeDuration) {
            oven.state = 'ready';
            oven.chefStarted = false;
            oven.timer = 0;
            oven.rig.pizzaPreview.visible = true;
            oven.bounce = 0.65;
          }
        }
      } else if (oven.state === 'ready') {
        oven.timer += dt;
        const p01 = 1 - oven.timer / 5.8;
        this.updateOvenRing(oven, Math.max(0.05, p01), 'ready');
        if (oven.timer >= 5.8) {
          oven.state = 'warning';
          oven.timer = 0;
        }
      } else if (oven.state === 'warning') {
        oven.timer += dt;
        const p01 = 1 - oven.timer / 3.6;
        this.updateOvenRing(oven, Math.max(0.05, p01), 'warning');
        if (this.syncState.isPlaying) {
          soundEngine.playBurnWarning();
        }
        if (Math.random() < dt * 4) {
          this.spawnBurst(oven.pos.clone().setY(1.2), 'dark_smoke', 1);
        }
        if (oven.timer >= 3.6) {
          oven.state = 'burned';
          oven.timer = 0;
          oven.rig.pizzaPreview.visible = false;
          oven.rig.burnedPreview.visible = true;
          this.updateOvenRing(oven, 1, 'burned');
          const sp = this.worldToScreen(oven.pos.clone().setY(2.2));
          this.callbacks.onBurnAlert(sp.x, sp.y);
        }
      } else if (oven.state === 'burned') {
        if (Math.random() < dt * 3.5) {
          this.spawnBurst(oven.pos.clone().setY(1.25), 'dark_smoke', 1);
        }
      }

      const flicker = 0.92 + Math.sin(elapsed * 14 + oven.id) * 0.12;
      oven.rig.flameMesh.scale.set(1, flicker, 1);
      if (oven.rig.glowLight) {
        oven.rig.glowLight.intensity = 2.0 + Math.sin(elapsed * 12) * 0.35;
      }
    });
  }

  private updateOvenRing(
    oven: OvenRuntime,
    progress01: number,
    phase: 'idle' | 'baking' | 'ready' | 'warning' | 'burned'
  ): void {
    const quantized = Math.round(progress01 * 24);
    const key = `${phase}_${quantized}`;
    if (key === oven.lastRingKey) return;
    oven.lastRingKey = key;
    redrawOvenRingCanvas(oven.rig.ringCanvas, progress01, phase);
    oven.rig.ringTexture.needsUpdate = true;
  }

  private spawnFloorMess(nearPos?: THREE.Vector3): void {
    if (this.floorMesses.length >= 5) return;
    const maxX = this.syncState.unlockedPads.expansion2
      ? 26.5
      : this.syncState.unlockedPads.expansion1
        ? 17.0
        : 7.5;
    const x = nearPos
      ? THREE.MathUtils.clamp(nearPos.x + (Math.random() - 0.5) * 2.0, -3.5, maxX)
      : THREE.MathUtils.randFloat(-2.5, maxX);
    const z = nearPos
      ? THREE.MathUtils.clamp(nearPos.z + (Math.random() - 0.5) * 2.0, -5.8, 5.2)
      : THREE.MathUtils.randFloat(-5.5, 5.0);

    const mesh = createFloorMessMesh(this.textures);
    mesh.position.set(x, 0, z);
    this.scene.add(mesh);
    this.floorMesses.push({
      id: this.nextEntityId++,
      mesh,
      pos: new THREE.Vector3(x, 0, z),
      cleanProgress: 0,
    });
  }

  private spawnCustomer(isVip: boolean): void {
    const activeCount = this.customers.filter((c) => c.state !== 'leaving').length;
    const unlockedTables = this.tables.filter((t) => t.unlocked).length;
    const maxQueueAllowance = Math.min(4, 1 + Math.floor(unlockedTables / 4));
    if (!isVip && activeCount >= unlockedTables + maxQueueAllowance) return;
    if (isVip && this.customers.some((c) => c.isVip && c.state !== 'leaving')) return;

    const color = isVip ? 0xfacc15 : CUSTOMER_COLORS[Math.floor(Math.random() * CUSTOMER_COLORS.length)];
    const rig = createCharacter(isVip ? 'vip' : 'customer', color, this.textures);
    rig.group.position.copy(STREET_SPAWN_LEFT);
    this.scene.add(rig.group);

    this.customers.push({
      rig,
      isVip,
      state: 'entering',
      targetPos: DOOR_OUTSIDE.clone(),
      tableIndex: -1,
      walkPhase: Math.random() * Math.PI * 2,
      mood: isVip ? 'vipCrown' : 'wait',
      queuePatience: 0,
    });

    if (isVip && this.syncState.isPlaying) {
      soundEngine.playVipArrival();
      this.callbacks.onVipArrived();
    }
  }

  private findFreeCleanTable(preferVip: boolean): TableRuntime | null {
    if (preferVip) {
      const vipCandidates = this.tables.filter((t) => t.unlocked && t.isVip && t.state === 'empty' && !t.customer);
      if (vipCandidates.length > 0) {
        return vipCandidates[Math.floor(Math.random() * vipCandidates.length)];
      }
    }
    const candidates = this.tables.filter((t) => t.unlocked && t.state === 'empty' && !t.customer);
    if (candidates.length === 0) return null;
    return candidates[Math.floor(Math.random() * candidates.length)];
  }

  private updateTablesAndCustomers(dt: number, elapsed: number): void {
    const isRush = this.syncState.activeEvent === 'rush_hour';
    const isNightClosed = this.dayTime >= 0.66;
    const unlockedCount = this.tables.filter((t) => t.unlocked).length;
    const baseInterval = Math.max(2.6, 6.2 - unlockedCount * 0.24);
    const spawnInterval = isRush ? Math.max(1.9, baseInterval * 0.72) : baseInterval;

    if (!isNightClosed) {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        this.spawnTimer = spawnInterval;
        this.spawnCustomer(false);
      }
    } else {
      this.spawnTimer = Math.min(this.spawnTimer, 1.5);
    }

    // Periodic VIP Guest arrivals & balanced, moderate floor messes
    if (this.syncState.isPlaying) {
      if (!isNightClosed) {
        this.vipSpawnTimer -= dt;
        if (this.vipSpawnTimer <= 0) {
          const ratingBonus = Math.max(0, (this.syncState.rating - 3.0) * 7);
          this.vipSpawnTimer = THREE.MathUtils.clamp(62 - ratingBonus, 36, 66);
          this.spawnCustomer(true);
        }
      }

      this.messSpawnTimer -= dt;
      if (this.messSpawnTimer <= 0) {
        this.messSpawnTimer = 32.0;
        if (this.customers.length > 0 && this.floorMesses.length < 2) {
          this.spawnFloorMess();
        }
      }
    }

    if (this.floorMesses.length !== this.lastReportedMessCount) {
      this.lastReportedMessCount = this.floorMesses.length;
      this.callbacks.onDirtyCountChanged(this.floorMesses.length);
    }

    const restaurantDirty = this.floorMesses.length >= 3;

    // Update tables
    this.tables.forEach((t) => {
      if (!t.unlocked) return;

      if ((t.state === 'waiting_food' || t.state === 'eating') && !t.customer) {
        t.state = 'empty';
        t.waitTimer = 0;
        this.setTableVisuals(t, false, false);
      }

      if (t.state === 'waiting_food') {
        const cust = t.customer;
        const isVip = cust?.isVip ?? false;
        const maxPatience = isVip ? 28 : 42;
        t.waitTimer += dt * (restaurantDirty ? 1.25 : 1.0);

        if (cust) {
          if (cust.rig.patienceGroup && cust.rig.patienceFill) {
            cust.rig.patienceGroup.visible = true;
            cust.rig.patienceGroup.lookAt(this.camera.position);
            const ratio = THREE.MathUtils.clamp(1 - t.waitTimer / maxPatience, 0.02, 1);
            cust.rig.patienceFill.scale.x = ratio;
            const fillMat = cust.rig.patienceFill.material as THREE.MeshBasicMaterial;
            if (ratio > 0.55) fillMat.color.setHex(0x22c55e);
            else if (ratio > 0.28) fillMat.color.setHex(0xf59e0b);
            else fillMat.color.setHex(0xef4444);
          }

          if (cust.rig.moodSprite) {
            let nextMood: MoodEmojiKey = restaurantDirty ? 'disgust' : isVip ? 'vipCrown' : 'pizza';
            if (t.waitTimer > maxPatience * 0.68) nextMood = 'impatient';
            else if (t.waitTimer > maxPatience * 0.36) nextMood = restaurantDirty ? 'disgust' : 'wait';

            if (cust.mood !== nextMood) {
              cust.mood = nextMood;
              cust.rig.moodSprite.material.map = this.textures.emojiSprites[nextMood];
            }
            cust.rig.moodSprite.visible = true;
          }
        }

        if (t.waitTimer > maxPatience && cust) {
          cust.mood = restaurantDirty ? 'disgust' : 'angry';
          if (cust.rig.moodSprite) {
            cust.rig.moodSprite.material.map = this.textures.emojiSprites[cust.mood];
            cust.rig.moodSprite.visible = true;
          }
          if (cust.rig.patienceGroup) cust.rig.patienceGroup.visible = false;
          cust.state = 'leaving';
          cust.targetPos.copy(DOOR_INSIDE);
          cust.tableIndex = -1;
          t.customer = null;
          t.state = 'empty';
          t.waitTimer = 0;
          this.setTableVisuals(t, false, false);

          if (this.syncState.isPlaying) {
            soundEngine.playAngryCustomer();
            const sp = this.worldToScreen(t.group.position.clone().setY(1.8));
            this.callbacks.onRatingChange(isVip ? -0.3 : -0.14, isVip ? 'vip_angry' : 'angry', sp.x, sp.y);
          }
        }
      } else if (t.state === 'eating') {
        t.eatTimer -= dt;
        if (t.eatTimer <= 0) {
          const isVipCust = t.customer?.isVip ?? false;
          const isGiantVip = isVipCust && !restaurantDirty;
          const dropPos = t.servicePos.clone().add(new THREE.Vector3(-0.75, 0.04, -0.35));
          const cashMesh = createCashDropMesh(isGiantVip);
          cashMesh.position.copy(dropPos);
          this.scene.add(cashMesh);

          let amount: number;
          if (isGiantVip) {
            const vipMult = t.greatService ? 5.2 : 4.4;
            amount = Math.round(this.syncState.pizzaBaseValue * vipMult + 25);
            this.callbacks.onVipServed();
          } else {
            const mult = (t.greatService ? 1.4 : 1.0) * (t.isVip ? 2.1 : 1.0);
            amount = Math.max(6, Math.round(this.syncState.pizzaBaseValue * mult));
          }

          this.cashDrops.push({
            id: this.nextEntityId++,
            mesh: cashMesh,
            amount,
            isVip: t.isVip || isVipCust || t.greatService,
            isGiantVip,
            magnetTarget: 'none',
            magnetWorkerId: null,
            bobPhase: Math.random() * Math.PI * 2,
          });

          // Moderate floor mess chance (~18%) from finished dining
          if (Math.random() < 0.18) {
            this.spawnFloorMess(t.group.position);
          }

          if (restaurantDirty && this.syncState.isPlaying) {
            const sp = this.worldToScreen(t.group.position.clone().setY(1.7));
            this.callbacks.onRatingChange(-0.04, 'dirty', sp.x, sp.y);
          }

          t.state = 'dirty';
          this.setTableVisuals(t, false, true);

          if (t.customer) {
            if (t.customer.rig.patienceGroup) t.customer.rig.patienceGroup.visible = false;
            t.customer.state = 'leaving';
            t.customer.targetPos.copy(DOOR_INSIDE);
            t.customer.tableIndex = -1;
            t.customer = null;
          }
        }
      }
    });

    // Track ordered queue positions for waiting customers
    const queuedCustomers = this.customers.filter((c) => c.state === 'waiting_seat');

    for (let i = this.customers.length - 1; i >= 0; i--) {
      const c = this.customers[i];
      const pos = c.rig.group.position;

      if (c.isVip) {
        if (c.rig.crown) c.rig.crown.rotation.y = elapsed * 2.4;
        if (c.rig.vipAura) {
          const pulse = 1 + Math.sin(elapsed * 4.5) * 0.08;
          c.rig.vipAura.scale.set(pulse, pulse, 1);
        }
        if (Math.random() < dt * 2.5) {
          this.spawnBurst(pos.clone().setY(1.1), 'coin', 1);
        }
      }

      if (c.state === 'waiting_seat') {
        c.queuePatience += dt;
        const qIdx = queuedCustomers.indexOf(c);
        const slotPos = QUEUE_SLOTS[Math.min(qIdx, QUEUE_SLOTS.length - 1)];
        c.targetPos.copy(slotPos);

        // Only front of queue (or VIP if VIP table open) takes open tables first so line stays orderly
        const free = qIdx === 0 || c.isVip ? this.findFreeCleanTable(c.isVip) : null;
        if (free) {
          free.customer = c;
          c.tableIndex = free.index;
          c.state = 'walking_to_seat';
          c.targetPos.set(free.group.position.x - 0.88, 0, free.group.position.z);
          if (c.rig.moodSprite && !c.isVip) c.rig.moodSprite.visible = false;
          continue;
        }

        const maxQueueWait = c.isVip ? 34 : 42;
        if (c.queuePatience > maxQueueWait) {
          const anyDirty = this.tables.some((tb) => tb.unlocked && tb.state === 'dirty');
          c.mood = anyDirty || restaurantDirty ? 'disgust' : 'angry';
          if (c.rig.moodSprite) {
            c.rig.moodSprite.material.map = this.textures.emojiSprites[c.mood];
            c.rig.moodSprite.visible = true;
          }
          c.state = 'leaving';
          c.targetPos.copy(DOOR_INSIDE);
          if (this.syncState.isPlaying) {
            soundEngine.playAngryCustomer();
            const sp = this.worldToScreen(pos.clone().setY(1.8));
            this.callbacks.onRatingChange(c.isVip ? -0.25 : -0.1, c.isVip ? 'vip_angry' : 'angry', sp.x, sp.y);
          }
          continue;
        }

        // Slide smoothly toward assigned queue slot
        _dir.subVectors(c.targetPos, pos);
        _dir.y = 0;
        const qDist = _dir.length();
        if (qDist > 0.1) {
          _dir.normalize();
          pos.addScaledVector(_dir, Math.min(qDist, 2.7 * dt));
          c.rig.group.rotation.y = Math.atan2(_dir.x, _dir.z);
          c.walkPhase += dt * 10;
          const swing = Math.sin(c.walkPhase) * 0.45;
          c.rig.leftLeg.rotation.x = swing;
          c.rig.rightLeg.rotation.x = -swing;
          c.rig.bodyGroup.position.y = Math.abs(Math.sin(c.walkPhase)) * 0.04;
        } else {
          c.rig.group.rotation.y = 0;
          c.rig.leftLeg.rotation.x = 0;
          c.rig.rightLeg.rotation.x = 0;
          c.rig.bodyGroup.position.y = 0;
        }
        continue;
      }

      if (c.state === 'seated') {
        c.rig.group.rotation.y = Math.PI / 2;
        c.rig.leftLeg.rotation.x = 0;
        c.rig.rightLeg.rotation.x = 0;
        c.rig.bodyGroup.position.y = 0;
        continue;
      }

      _dir.subVectors(c.targetPos, pos);
      _dir.y = 0;
      const dist = _dir.length();
      if (dist > 0.08) {
        const speed = c.isVip ? 3.5 : 3.0;
        _dir.normalize();
        pos.addScaledVector(_dir, Math.min(dist, speed * dt));
        c.rig.group.rotation.y = Math.atan2(_dir.x, _dir.z);
        c.walkPhase += dt * 11;
        const swing = Math.sin(c.walkPhase) * 0.55;
        c.rig.leftLeg.rotation.x = swing;
        c.rig.rightLeg.rotation.x = -swing;
        c.rig.leftArm.rotation.x = -swing * 0.6;
        c.rig.rightArm.rotation.x = swing * 0.6;
        c.rig.bodyGroup.position.y = Math.abs(Math.sin(c.walkPhase)) * 0.05;
      } else {
        c.rig.leftLeg.rotation.x = 0;
        c.rig.rightLeg.rotation.x = 0;
        c.rig.leftArm.rotation.x = 0;
        c.rig.rightArm.rotation.x = 0;
        c.rig.bodyGroup.position.y = 0;

        if (c.state === 'entering') {
          if (c.targetPos.distanceTo(DOOR_OUTSIDE) < 0.25) {
            c.targetPos.copy(DOOR_INSIDE);
          } else {
            const hasQueueAhead = queuedCustomers.length > 0;
            const free = !hasQueueAhead || c.isVip ? this.findFreeCleanTable(c.isVip) : null;
            if (free) {
              free.customer = c;
              c.tableIndex = free.index;
              c.state = 'walking_to_seat';
              c.targetPos.set(free.group.position.x - 0.88, 0, free.group.position.z);
            } else {
              c.state = 'waiting_seat';
              c.queuePatience = 0;
              if (c.rig.moodSprite) {
                c.rig.moodSprite.material.map = this.textures.emojiSprites[c.isVip ? 'vipCrown' : 'wait'];
                c.rig.moodSprite.visible = true;
              }
            }
          }
        } else if (c.state === 'walking_to_seat') {
          c.state = 'seated';
          const tbl = this.tables[c.tableIndex];
          tbl.state = 'waiting_food';
          tbl.waitTimer = 0;
        } else if (c.state === 'leaving') {
          if (c.targetPos.distanceTo(DOOR_INSIDE) < 0.25) {
            c.targetPos.copy(DOOR_OUTSIDE);
          } else if (c.targetPos.distanceTo(DOOR_OUTSIDE) < 0.25) {
            c.targetPos.copy(STREET_EXIT_RIGHT);
          } else {
            this.scene.remove(c.rig.group);
            this.customers.splice(i, 1);
            continue;
          }
        }
      }
    }
  }

  private updateCashDrops(dt: number, elapsed: number): void {
    for (let i = this.cashDrops.length - 1; i >= 0; i--) {
      const drop = this.cashDrops[i];
      const pos = drop.mesh.position;

      if (drop.magnetTarget === 'none') {
        pos.y = 0.04 + Math.sin(elapsed * 4 + drop.bobPhase) * 0.06;
        drop.mesh.rotation.y = elapsed * 1.4 + drop.bobPhase;

        if (this.syncState.isPlaying && pos.distanceTo(this.playerPos) < 2.5) {
          drop.magnetTarget = 'player';
        } else {
          this.staffWorkers.forEach((w) => {
            if (drop.magnetTarget === 'none' && w.role === 'collector' && pos.distanceTo(w.rig.group.position) < 2.2) {
              drop.magnetTarget = 'collector';
              drop.magnetWorkerId = w.id;
            }
          });
        }
      } else {
        const worker = drop.magnetWorkerId ? this.staffWorkers.get(drop.magnetWorkerId) : undefined;
        const target =
          drop.magnetTarget === 'player' ? this.playerPos : worker ? worker.rig.group.position : this.playerPos;
        _vec3.copy(target).setY(0.85);
        _dir.subVectors(_vec3, pos);
        const d = _dir.length();
        if (d < 0.45) {
          const sp = this.worldToScreen(target.clone().setY(1.6));
          if (drop.isGiantVip) {
            soundEngine.playVipCashRegister();
          } else {
            soundEngine.playCashRegister();
          }
          this.callbacks.onCollectCash(drop.amount, drop.isVip, drop.isGiantVip, sp.x, sp.y);
          this.scene.remove(drop.mesh);
          this.cashDrops.splice(i, 1);
          continue;
        }
        _dir.normalize();
        pos.addScaledVector(_dir, Math.min(d, 14.0 * dt));
      }
    }
  }

  private isReservedBySibling(worker: StaffWorker, type: StaffWorker['reservedType'], key: string): boolean {
    let taken = false;
    this.staffWorkers.forEach((other) => {
      if (other.id !== worker.id && other.role === worker.role && other.reservedType === type && other.reservedTarget === key) {
        taken = true;
      }
    });
    return taken;
  }

  private distXZ(a: THREE.Vector3, b: THREE.Vector3): number {
    return Math.hypot(a.x - b.x, a.z - b.z);
  }

  private moveStaffGhostDirect(
    w: StaffWorker,
    target: THREE.Vector3,
    speed: number,
    dt: number,
    elapsed: number,
    stopThreshold: number
  ): number {
    const pos = w.rig.group.position;
    const dx = target.x - pos.x;
    const dz = target.z - pos.z;
    const dist = Math.hypot(dx, dz);

    if (dist > stopThreshold && !w.isSweeping) {
      const step = Math.min(dist, speed * dt);
      pos.x += (dx / dist) * step;
      pos.z += (dz / dist) * step;
      w.rig.group.rotation.y = Math.atan2(dx, dz);
      w.walkPhase += dt * 11;
      const swing = Math.sin(w.walkPhase) * 0.52;
      w.rig.leftLeg.rotation.x = swing;
      w.rig.rightLeg.rotation.x = -swing;
      w.rig.bodyGroup.position.y = Math.abs(Math.sin(w.walkPhase)) * 0.04;
      if (w.carry.length === 0) {
        w.rig.leftArm.rotation.x = -swing * 0.5;
        w.rig.rightArm.rotation.x = swing * 0.5;
      }
      if (w.rig.broomPivot) {
        w.rig.broomPivot.rotation.z = 0;
      }
      return Math.hypot(target.x - pos.x, target.z - pos.z);
    }

    w.rig.leftLeg.rotation.x = 0;
    w.rig.rightLeg.rotation.x = 0;
    w.rig.bodyGroup.position.y = 0;
    if (w.isSweeping && w.rig.broomPivot) {
      w.rig.rightArm.rotation.x = -0.75;
      w.rig.broomPivot.rotation.z = Math.sin(elapsed * 18) * 0.55;
    } else {
      if (w.carry.length === 0) {
        w.rig.leftArm.rotation.x = 0;
        w.rig.rightArm.rotation.x = 0;
      }
      if (w.rig.broomPivot) {
        w.rig.broomPivot.rotation.z = 0;
      }
    }
    return dist;
  }

  private updateStaff(dt: number, elapsed: number): void {
    const TASK_ARRIVE_RADIUS = 0.35;
    const IDLE_ARRIVE_RADIUS = 0.12;

    this.staffWorkers.forEach((w) => {
      const pos = w.rig.group.position;
      w.isSweeping = false;
      const chasingThief =
        w.role === 'guard' &&
        Boolean(this.thief && this.thief.state !== 'caught_fleeing' && this.thief.rig.group.position.z < 9.5);
      const speed = chasingThief ? 5.45 : w.role === 'collector' ? 4.5 : 3.95;

      if (w.role === 'chef') {
        if (w.carry.length === 0) {
          const availableOvens = this.ovens.filter((o) => o.rig.group.visible);
          const targetOven =
            (this.counterPizzas < 12
              ? availableOvens.find(
                  (o) =>
                    (o.state === 'warning' || o.state === 'ready') &&
                    !this.isReservedBySibling(w, 'oven', `oven_${o.id}`)
                )
              : undefined) ||
            availableOvens.find(
              (o) => o.state === 'idle' && !this.isReservedBySibling(w, 'oven', `oven_${o.id}`)
            ) ||
            availableOvens.find(
              (o) => o.state === 'burned' && !this.isReservedBySibling(w, 'oven', `oven_${o.id}`)
            );

          if (targetOven) {
            w.reservedType = 'oven';
            w.reservedTarget = `oven_${targetOven.id}`;
            w.targetPos.copy(targetOven.pickupPos);
            const dist = this.moveStaffGhostDirect(w, w.targetPos, speed, dt, elapsed, TASK_ARRIVE_RADIUS);
            if (dist <= TASK_ARRIVE_RADIUS) {
              if ((targetOven.state === 'warning' || targetOven.state === 'ready') && this.counterPizzas < 12) {
                w.carry.push('fresh_pizza');
                this.rebuildCarryVisuals(w.rig, w.carry, w.carryMeshes);
                targetOven.state = 'baking';
                targetOven.chefStarted = true;
                targetOven.timer = 0;
                targetOven.rig.pizzaPreview.visible = false;
                targetOven.bounce = 0.6;
              } else if (targetOven.state === 'idle') {
                targetOven.state = 'baking';
                targetOven.chefStarted = true;
                targetOven.timer = 0;
                targetOven.bounce = 0.45;
              } else if (targetOven.state === 'burned') {
                targetOven.state = 'idle';
                targetOven.chefStarted = false;
                targetOven.timer = 0;
                targetOven.rig.burnedPreview.visible = false;
                w.carry.push('burned_pizza');
                this.rebuildCarryVisuals(w.rig, w.carry, w.carryMeshes);
              }
              w.reservedType = null;
              w.reservedTarget = null;
            }
          } else {
            w.reservedType = null;
            w.reservedTarget = null;
            w.targetPos.copy(w.homePos);
            this.moveStaffGhostDirect(w, w.targetPos, speed, dt, elapsed, IDLE_ARRIVE_RADIUS);
          }
        } else if (w.carry[0] === 'burned_pizza') {
          w.reservedType = null;
          w.reservedTarget = null;
          w.targetPos.copy(TRASH_DROPOFF_POS);
          const dist = this.moveStaffGhostDirect(w, w.targetPos, speed, dt, elapsed, TASK_ARRIVE_RADIUS);
          if (dist <= TASK_ARRIVE_RADIUS) {
            w.carry = [];
            this.rebuildCarryVisuals(w.rig, w.carry, w.carryMeshes);
            this.trashBounce = 0.7;
            this.spawnBurst(TRASH_POS.clone().setY(1.1), 'smoke', 4);
            soundEngine.playTrashDump();
          }
        } else {
          w.reservedType = null;
          w.reservedTarget = null;
          w.targetPos.copy(SERVING_COUNTER_NORTH);
          const dist = this.moveStaffGhostDirect(w, w.targetPos, speed, dt, elapsed, TASK_ARRIVE_RADIUS);
          if (dist <= TASK_ARRIVE_RADIUS && this.counterPizzas < 12) {
            w.carry.pop();
            this.rebuildCarryVisuals(w.rig, w.carry, w.carryMeshes);
            this.counterPizzas++;
            this.updateCounterVisuals();
            this.counterBounce = 0.55;
          }
        }
      } else if (w.role === 'waiter') {
        if (w.carry.length === 0) {
          const waitingTables = this.tables
            .filter(
              (t) =>
                t.unlocked &&
                t.state === 'waiting_food' &&
                !this.isReservedBySibling(w, 'table', `table_${t.index}`)
            )
            .sort((a, b) => {
              const av = a.customer?.isVip ? 1 : 0;
              const bv = b.customer?.isVip ? 1 : 0;
              if (av !== bv) return bv - av;
              return b.waitTimer - a.waitTimer;
            });

          const targetTable = waitingTables[0];
          if (targetTable && this.counterPizzas > 0) {
            w.reservedType = 'table';
            w.reservedTarget = `table_${targetTable.index}`;
            w.targetPos.copy(SERVING_COUNTER_EAST);
            const dist = this.moveStaffGhostDirect(w, w.targetPos, speed, dt, elapsed, TASK_ARRIVE_RADIUS);
            if (dist <= TASK_ARRIVE_RADIUS && this.counterPizzas > 0) {
              this.counterPizzas--;
              this.updateCounterVisuals();
              w.carry.push('fresh_pizza');
              this.rebuildCarryVisuals(w.rig, w.carry, w.carryMeshes);
            }
          } else if (targetTable) {
            const readyOven = this.ovens.find(
              (o) =>
                o.rig.group.visible &&
                (o.state === 'ready' || o.state === 'warning') &&
                !this.isReservedBySibling(w, 'oven', `oven_${o.id}`)
            );
            if (readyOven) {
              w.reservedType = 'table';
              w.reservedTarget = `table_${targetTable.index}`;
              w.targetPos.copy(readyOven.pickupPos);
              const dist = this.moveStaffGhostDirect(w, w.targetPos, speed, dt, elapsed, TASK_ARRIVE_RADIUS);
              if (dist <= TASK_ARRIVE_RADIUS && (readyOven.state === 'ready' || readyOven.state === 'warning')) {
                readyOven.state = 'idle';
                readyOven.chefStarted = false;
                readyOven.timer = 0;
                readyOven.rig.pizzaPreview.visible = false;
                w.carry.push('fresh_pizza');
                this.rebuildCarryVisuals(w.rig, w.carry, w.carryMeshes);
              }
            } else {
              w.reservedType = null;
              w.reservedTarget = null;
              w.targetPos.copy(w.homePos);
              this.moveStaffGhostDirect(w, w.targetPos, speed, dt, elapsed, IDLE_ARRIVE_RADIUS);
            }
          } else {
            w.reservedType = null;
            w.reservedTarget = null;
            w.targetPos.copy(w.homePos);
            this.moveStaffGhostDirect(w, w.targetPos, speed, dt, elapsed, IDLE_ARRIVE_RADIUS);
          }
        } else {
          let targetTable =
            w.reservedType === 'table' && w.reservedTarget
              ? this.tables.find((t) => `table_${t.index}` === w.reservedTarget && t.unlocked && t.state === 'waiting_food')
              : undefined;

          if (!targetTable) {
            targetTable = this.tables.find(
              (t) => t.unlocked && t.state === 'waiting_food' && !this.isReservedBySibling(w, 'table', `table_${t.index}`)
            );
            if (targetTable) {
              w.reservedType = 'table';
              w.reservedTarget = `table_${targetTable.index}`;
            } else {
              w.reservedType = null;
              w.reservedTarget = null;
            }
          }

          if (targetTable) {
            w.targetPos.copy(targetTable.servicePos);
            const dist = this.moveStaffGhostDirect(w, w.targetPos, speed, dt, elapsed, TASK_ARRIVE_RADIUS);
            if (dist <= TASK_ARRIVE_RADIUS) {
              w.carry.pop();
              this.rebuildCarryVisuals(w.rig, w.carry, w.carryMeshes);
              this.serveTable(targetTable);
              w.reservedType = null;
              w.reservedTarget = null;
            }
          } else {
            w.targetPos.copy(w.homePos);
            this.moveStaffGhostDirect(w, w.targetPos, speed, dt, elapsed, IDLE_ARRIVE_RADIUS);
          }
        }
      } else if (w.role === 'dishCleaner') {
        if (w.carry.length === 0) {
          const dirtyT = this.tables.find(
            (t) => t.unlocked && t.state === 'dirty' && !this.isReservedBySibling(w, 'table', `dirty_${t.index}`)
          );
          if (dirtyT) {
            w.reservedType = 'table';
            w.reservedTarget = `dirty_${dirtyT.index}`;
            w.targetPos.copy(dirtyT.servicePos);
            const dist = this.moveStaffGhostDirect(w, w.targetPos, speed, dt, elapsed, TASK_ARRIVE_RADIUS);
            if (dist <= TASK_ARRIVE_RADIUS) {
              dirtyT.state = 'empty';
              dirtyT.bounce = 0.5;
              this.setTableVisuals(dirtyT, false, false);
              w.carry.push('dirty_plate');
              this.rebuildCarryVisuals(w.rig, w.carry, w.carryMeshes);
              w.reservedType = null;
              w.reservedTarget = null;
            }
          } else {
            w.reservedType = null;
            w.reservedTarget = null;
            w.targetPos.copy(w.homePos);
            this.moveStaffGhostDirect(w, w.targetPos, speed, dt, elapsed, IDLE_ARRIVE_RADIUS);
          }
        } else {
          w.reservedType = null;
          w.reservedTarget = null;
          w.targetPos.copy(TRASH_DROPOFF_POS);
          const dist = this.moveStaffGhostDirect(w, w.targetPos, speed, dt, elapsed, TASK_ARRIVE_RADIUS);
          if (dist <= TASK_ARRIVE_RADIUS) {
            w.carry = [];
            this.rebuildCarryVisuals(w.rig, w.carry, w.carryMeshes);
            this.trashBounce = 0.7;
            this.spawnBurst(TRASH_POS.clone().setY(1.1), 'smoke', 4);
            soundEngine.playTrashDump();
          }
        }
      } else if (w.role === 'janitor') {
        let targetMess =
          w.reservedType === 'mess' && w.reservedTarget
            ? this.floorMesses.find((m) => `mess_${m.id}` === w.reservedTarget)
            : undefined;

        if (!targetMess) {
          targetMess = this.floorMesses.find((m) => !this.isReservedBySibling(w, 'mess', `mess_${m.id}`));
          if (targetMess) {
            w.reservedType = 'mess';
            w.reservedTarget = `mess_${targetMess.id}`;
          } else {
            w.reservedType = null;
            w.reservedTarget = null;
            w.actionTimer = 0;
          }
        }

        if (targetMess) {
          w.targetPos.copy(targetMess.pos);
          if (this.distXZ(pos, targetMess.pos) <= TASK_ARRIVE_RADIUS) {
            w.isSweeping = true;
          }
          const dist = this.moveStaffGhostDirect(w, w.targetPos, speed, dt, elapsed, TASK_ARRIVE_RADIUS);
          if (dist <= TASK_ARRIVE_RADIUS) {
            w.isSweeping = true;
            w.actionTimer += dt;
            if (w.actionTimer >= 0.42) {
              w.actionTimer = 0;
              const idx = this.floorMesses.indexOf(targetMess);
              if (idx !== -1) {
                this.scene.remove(targetMess.mesh);
                this.floorMesses.splice(idx, 1);
                soundEngine.playCleanFloor();
                this.spawnBurst(targetMess.pos.clone().setY(0.35), 'coin', 4);
              }
              w.reservedType = null;
              w.reservedTarget = null;
            }
          } else {
            w.actionTimer = 0;
          }
        } else {
          w.targetPos.copy(w.homePos);
          this.moveStaffGhostDirect(w, w.targetPos, speed, dt, elapsed, IDLE_ARRIVE_RADIUS);
        }
      } else if (w.role === 'collector') {
        let targetCash =
          w.reservedType === 'cash' && w.reservedTarget
            ? this.cashDrops.find((c) => `cash_${c.id}` === w.reservedTarget && c.magnetTarget === 'none')
            : undefined;

        if (!targetCash) {
          let bestDist = Infinity;
          for (const c of this.cashDrops) {
            if (c.magnetTarget !== 'none') continue;
            if (this.isReservedBySibling(w, 'cash', `cash_${c.id}`)) continue;
            const d = this.distXZ(pos, c.mesh.position);
            if (d < bestDist) {
              bestDist = d;
              targetCash = c;
            }
          }
          if (targetCash) {
            w.reservedType = 'cash';
            w.reservedTarget = `cash_${targetCash.id}`;
          } else {
            w.reservedType = null;
            w.reservedTarget = null;
          }
        }

        if (targetCash) {
          w.targetPos.copy(targetCash.mesh.position);
          const dist = this.moveStaffGhostDirect(w, w.targetPos, speed, dt, elapsed, TASK_ARRIVE_RADIUS);
          if (dist <= TASK_ARRIVE_RADIUS) {
            targetCash.magnetTarget = 'collector';
            targetCash.magnetWorkerId = w.id;
            w.reservedType = null;
            w.reservedTarget = null;
          }
        } else {
          w.targetPos.copy(w.homePos);
          this.moveStaffGhostDirect(w, w.targetPos, speed, dt, elapsed, IDLE_ARRIVE_RADIUS);
        }
      } else if (w.role === 'guard') {
        w.reservedType = null;
        w.reservedTarget = null;
        if (chasingThief && this.thief) {
          w.targetPos.copy(this.thief.rig.group.position);
          const dist = this.moveStaffGhostDirect(w, w.targetPos, speed, dt, elapsed, TASK_ARRIVE_RADIUS);
          if (dist <= 1.35) {
            this.catchThief();
          }
        } else {
          w.targetPos.copy(w.homePos);
          this.moveStaffGhostDirect(w, w.targetPos, speed, dt, elapsed, IDLE_ARRIVE_RADIUS);
        }
      }

      if (w.carry.length > 0) {
        w.rig.leftArm.rotation.x = -0.95;
        w.rig.rightArm.rotation.x = -0.95;
      }
    });
  }

  private updateScooter(dt: number): void {
    if (!this.syncState.unlockedPads.delivery) return;

    if (this.scooterState === 'parked') {
      this.scooterTimer -= dt;
      if (this.scooterTimer <= 0) {
        this.scooterState = 'outbound';
        this.scooterProgress = 0;
      }
    } else if (this.scooterState === 'outbound') {
      this.scooterProgress += dt * 0.42;
      const t = Math.min(this.scooterProgress, 1);
      if (t < 0.42) {
        const p = t / 0.42;
        this.scooter.group.position.set(31.4, 0, THREE.MathUtils.lerp(5.2, 11.2, p));
        this.scooter.group.rotation.y = 0;
      } else {
        const p = (t - 0.42) / 0.58;
        this.scooter.group.position.set(THREE.MathUtils.lerp(31.4, 46.0, p), 0, 11.2);
        this.scooter.group.rotation.y = Math.PI / 2;
      }
      this.scooter.wheelFront.rotation.x += dt * 15;
      this.scooter.wheelRear.rotation.x += dt * 15;
      if (t >= 1) {
        this.scooterState = 'returning';
        this.scooterProgress = 0;
        this.scooter.group.position.set(-22, 0, 12.7);
      }
    } else {
      this.scooterProgress += dt * 0.46;
      const t = Math.min(this.scooterProgress, 1);
      if (t < 0.68) {
        const p = t / 0.68;
        this.scooter.group.position.set(THREE.MathUtils.lerp(-22, 31.4, p), 0, 12.7);
        this.scooter.group.rotation.y = Math.PI / 2;
      } else {
        const p = (t - 0.68) / 0.32;
        this.scooter.group.position.set(31.4, 0, THREE.MathUtils.lerp(12.7, 5.2, p));
        this.scooter.group.rotation.y = Math.PI;
      }
      this.scooter.wheelFront.rotation.x += dt * 15;
      this.scooter.wheelRear.rotation.x += dt * 15;
      if (t >= 1) {
        this.scooterState = 'parked';
        this.scooterTimer = 3.5;
        this.scooter.group.rotation.y = 0;
        this.spawnBurst(new THREE.Vector3(31.4, 1.1, 5.2), 'coin', 8);
        const sp = this.worldToScreen(new THREE.Vector3(31.2, 1.8, 5.2));
        soundEngine.playCashRegister();
        this.callbacks.onCollectCash(Math.round(this.syncState.pizzaBaseValue * 2.2), true, false, sp.x, sp.y);
      }
    }
  }

  private updateParticlesCameraAndEffects(dt: number, elapsed: number): void {
    this.smokeTimer -= dt;
    if (this.smokeTimer <= 0) {
      this.smokeTimer = 0.55;
      this.ovens.forEach((o) => {
        if (o.rig.group.visible) {
          this.spawnBurst(new THREE.Vector3(o.pos.x, 3.1, o.pos.z - 0.2), 'smoke', 1);
        }
      });
    }

    const applyBounce = (obj: THREE.Object3D, val: number): number => {
      if (val > 0.001) {
        const s = 1 + Math.sin(val * Math.PI) * 0.16;
        obj.scale.set(s, 1 / Math.sqrt(s), s);
        return Math.max(0, val - dt * 4.6);
      }
      obj.scale.set(1, 1, 1);
      return 0;
    };
    this.ovens.forEach((o) => {
      o.bounce = applyBounce(o.rig.group, o.bounce);
    });
    this.tables.forEach((t) => {
      t.bounce = applyBounce(t.group, t.bounce);
    });
    this.trashBounce = applyBounce(this.trashBinGroup, this.trashBounce);
    this.counterBounce = applyBounce(this.servingCounterGroup, this.counterBounce);

    for (const p of this.particles) {
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        p.mesh.visible = false;
        continue;
      }
      p.vel.y += p.gravity * dt;
      p.mesh.position.addScaledVector(p.vel, dt);
      p.mesh.rotation.y += p.spin * dt;
      p.mesh.rotation.x += p.spin * 0.5 * dt;
      const ratio = p.life / p.maxLife;
      p.mesh.scale.setScalar(ratio * (p.mesh.geometry === this.puffGeo ? 1.15 : 1));
    }

    if (!this.syncState.isPlaying) {
      const angle = elapsed * 0.18 + Math.PI * 0.25;
      const radius = 23.0;
      this.camera.position.set(Math.cos(angle) * radius, 15.0, Math.sin(angle) * radius);
      this.camera.lookAt(0, 0.8, 0);
    } else {
      const damp = 1 - Math.exp(-7.5 * dt);
      _camTargetDesired.set(this.playerPos.x, 0.7, this.playerPos.z);
      this.computeDesiredCameraPos(_camPosDesired);
      this.cameraLook.lerp(_camTargetDesired, damp);
      this.cameraPos.lerp(_camPosDesired, damp);
      this.camera.position.copy(this.cameraPos);
      this.camera.lookAt(this.cameraLook);
    }
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private getDayPhase(t: number): DayPhase {
    if (t < 0.09) return 'dawn';
    if (t < 0.57) return 'day';
    if (t < 0.68) return 'sunset';
    return 'night';
  }

  private emitTimeUpdate(force = false): void {
    const phase = this.getDayPhase(this.dayTime);
    const customersInside = this.customers.filter((c) => c.state !== 'leaving').length;
    const canSkipNight = phase === 'night' && customersInside === 0;
    const quantized = Math.floor(this.dayTime * 48);
    if (
      force ||
      quantized !== this.lastTimeEmit ||
      phase !== this.lastEmittedPhase ||
      canSkipNight !== this.lastEmittedCanSkip ||
      customersInside !== this.lastEmittedCustCount
    ) {
      this.lastTimeEmit = quantized;
      this.lastEmittedPhase = phase;
      this.lastEmittedCanSkip = canSkipNight;
      this.lastEmittedCustCount = customersInside;
      this.callbacks.onTimeUpdate(this.dayCount, this.dayTime, phase, canSkipNight, customersInside);
    }
  }

  private applyDayNightVisuals(dt: number): void {
    if (!this.envRig) return;
    const t = this.dayTime;

    let nightFactor = 0;
    let sunsetFactor = 0;
    if (t < 0.09) {
      nightFactor = Math.max(0, 1 - t / 0.07);
      sunsetFactor = Math.sin((t / 0.09) * Math.PI) * 0.72;
    } else if (t < 0.57) {
      nightFactor = 0;
      sunsetFactor = 0;
    } else if (t < 0.68) {
      const u = (t - 0.57) / 0.11;
      sunsetFactor = Math.sin(u * Math.PI);
      nightFactor = THREE.MathUtils.smoothstep(t, 0.61, 0.68);
    } else {
      nightFactor = t > 0.92 ? 1 - (t - 0.92) / 0.08 : 1;
      sunsetFactor = t > 0.92 ? ((t - 0.92) / 0.08) * 0.6 : 0;
    }

    const theme = getBranchTheme(this.currentThemeIdx);
    _skyDayColor.setHex(theme.skyHex);
    _skyNightColor.setHex(theme.nightSkyHex);
    _skyColor
      .copy(_skyDayColor)
      .lerp(_skySunsetColor, sunsetFactor * 0.72)
      .lerp(_skyNightColor, nightFactor * 0.92);

    if (this.scene.background instanceof THREE.Color) {
      this.scene.background.copy(_skyColor);
    }
    if (this.scene.fog instanceof THREE.Fog) {
      this.scene.fog.color.copy(_skyColor);
    }

    _vec3.set(
      this.syncState.activeEvent ? _keyEventColor.r : _keyDayColor.r,
      this.syncState.activeEvent ? _keyEventColor.g : _keyDayColor.g,
      this.syncState.activeEvent ? _keyEventColor.b : _keyDayColor.b
    );
    const keyTarget = this.syncState.activeEvent ? _keyEventColor : _keyDayColor;
    _skyDayColor.copy(keyTarget).lerp(_keySunsetColor, sunsetFactor * 0.68).lerp(_keyNightColor, nightFactor * 0.85);
    this.keyLight.color.lerp(_skyDayColor, 1 - Math.exp(-6 * dt));
    this.keyLight.intensity = THREE.MathUtils.lerp(1.65, 0.44, nightFactor);

    const sunAngle = t * Math.PI * 2;
    this.keyLight.position.set(16 + Math.cos(sunAngle) * 14, 22 + Math.sin(sunAngle) * 10, 18);

    this.hemiLight.color.copy(_hemiDaySky).lerp(_hemiNightSky, nightFactor);
    this.hemiLight.groundColor.copy(_hemiDayGround).lerp(_hemiNightGround, nightFactor);
    this.hemiLight.intensity = THREE.MathUtils.lerp(0.72, 0.34, nightFactor);

    const lampGlow = THREE.MathUtils.smoothstep(nightFactor, 0.2, 0.72);
    this.envRig.interiorLampMat.emissiveIntensity = 0.25 + lampGlow * 1.65;
    this.envRig.signMat.emissiveIntensity = 0.28 + lampGlow * 1.35;
    this.envRig.streetLampBulbMat.emissiveIntensity = 0.14 + lampGlow * 2.15;
    this.envRig.buildingWindowMat.emissiveIntensity = 0.06 + lampGlow * 1.18;
    this.envRig.carHeadlightMat.emissiveIntensity = 0.35 + lampGlow * 2.25;
    this.envRig.carTaillightMat.emissiveIntensity = 0.35 + lampGlow * 1.45;
    this.envRig.neonAccentMat.emissiveIntensity = (theme.featureProp === 'neon' ? 1.15 : 0.25) + lampGlow * 1.45;
    this.envRig.nightPoolMat.opacity = lampGlow * 0.24;

    const ptMult = this.isSoftwareGl ? 0 : lampGlow;
    this.envRig.interiorLightMain.intensity = ptMult * 9.5;
    this.envRig.interiorLightWing1.intensity = this.syncState.unlockedPads.expansion1 ? ptMult * 8.0 : 0;
    this.envRig.interiorLightWing2.intensity = this.syncState.unlockedPads.expansion2 ? ptMult * 8.0 : 0;
  }

  private updateDayNight(dt: number): void {
    if (this.syncState.isPlaying) {
      this.dayTime += dt / DAY_CYCLE_SECONDS;
      if (this.dayTime >= 1) {
        this.dayTime -= 1;
        this.dayCount += 1;
        soundEngine.playMorningChime();
      }
    }
    this.applyDayNightVisuals(dt);
    this.emitTimeUpdate(false);
  }

  private updateCityTraffic(dt: number): void {
    for (const car of this.cityCars) {
      car.xPos += car.dir * car.speed * dt;
      if (car.dir === 1 && car.xPos > 58) car.xPos = -42;
      else if (car.dir === -1 && car.xPos < -42) car.xPos = 58;
      car.group.position.x = car.xPos;
      for (const wheel of car.wheelMeshes) {
        wheel.rotation.z -= car.speed * dt * 2.8;
      }
    }

    for (const ped of this.cityPedestrians) {
      ped.xPos += ped.dir * ped.speed * dt;
      if (ped.dir === 1 && ped.xPos > 48) ped.xPos = -34;
      else if (ped.dir === -1 && ped.xPos < -34) ped.xPos = 48;
      ped.rig.group.position.x = ped.xPos;
      ped.rig.group.rotation.y = ped.dir === 1 ? Math.PI / 2 : -Math.PI / 2;
      ped.walkPhase += dt * 9.5;
      const swing = Math.sin(ped.walkPhase) * 0.5;
      ped.rig.leftLeg.rotation.x = swing;
      ped.rig.rightLeg.rotation.x = -swing;
      ped.rig.leftArm.rotation.x = -swing * 0.55;
      ped.rig.rightArm.rotation.x = swing * 0.55;
      ped.rig.bodyGroup.position.y = Math.abs(Math.sin(ped.walkPhase)) * 0.04;
    }
  }

  private catchThief(): void {
    const th = this.thief;
    if (!th || th.state === 'caught_fleeing') return;
    th.state = 'caught_fleeing';

    if (th.rig.moodSprite) {
      th.rig.moodSprite.material.map = this.textures.emojiSprites.thiefCaught;
      th.rig.moodSprite.visible = true;
    }

    if (th.hasLoot) {
      th.hasLoot = false;
      this.rebuildCarryVisuals(th.rig, [], th.lootMeshes);
      if (this.counterPizzas < 12) {
        this.counterPizzas++;
        this.updateCounterVisuals();
        this.counterBounce = 0.6;
      }
    }

    const bonus = Math.max(15, Math.round(this.syncState.pizzaBaseValue * 1.15));
    soundEngine.playThiefCaught();
    this.spawnBurst(th.rig.group.position.clone().setY(1.0), 'coin', 10);
    const sp = this.worldToScreen(th.rig.group.position.clone().setY(1.9));
    this.callbacks.onThiefStopped(bonus, sp.x, sp.y);

    if (th.rig.group.position.z < 7.6) {
      th.targetPos.copy(DOOR_INSIDE);
    } else if (th.rig.group.position.z < 9.3) {
      th.targetPos.copy(DOOR_OUTSIDE);
    } else {
      th.targetPos.copy(STREET_EXIT_RIGHT);
    }
  }

  private updateThieves(dt: number): void {
    if (!this.syncState.isPlaying) return;

    const isNightClosed = this.dayTime >= 0.66;
    if (!this.thief) {
      if (!isNightClosed) {
        this.thiefSpawnTimer -= dt;
        if (this.thiefSpawnTimer <= 0) {
          const readyOvenExists = this.ovens.some(
            (o) => o.rig.group.visible && (o.state === 'ready' || o.state === 'warning')
          );
          if (this.counterPizzas > 0 || readyOvenExists) {
            this.thiefSpawnTimer = 38 + Math.random() * 22;
            const rig = createCharacter('thief', 0x18181b, this.textures);
            rig.group.position.set(-10.5, 0, 9.8);
            this.scene.add(rig.group);
            this.thief = {
              id: this.nextEntityId++,
              rig,
              state: 'entering',
              targetPos: DOOR_OUTSIDE.clone(),
              hasLoot: false,
              lootMeshes: [],
              waitTimer: 0,
              walkPhase: 0,
              escapedPenaltyApplied: false,
            };
            soundEngine.playThiefAlert();
            this.callbacks.onThiefAlert();
          } else {
            this.thiefSpawnTimer = 6.0;
          }
        }
      }
      return;
    }

    const th = this.thief;
    const pos = th.rig.group.position;

    // Player can manually intercept the thief inside or right at the doorway
    if (th.state !== 'caught_fleeing' && pos.z < 9.5 && pos.distanceTo(this.playerPos) < 1.55) {
      this.catchThief();
    }

    // Security Guards can also catch thief automatically
    if (th.state !== 'caught_fleeing' && pos.z < 9.5) {
      this.staffWorkers.forEach((w) => {
        if (th.state !== 'caught_fleeing' && w.role === 'guard' && w.rig.group.position.distanceTo(pos) < 1.45) {
          this.catchThief();
        }
      });
    }

    if (th.state === 'sneaking') {
      if (this.counterPizzas > 0) {
        th.targetPos.copy(SERVING_COUNTER_EAST);
      } else {
        const targetOven = this.ovens.find(
          (o) => o.rig.group.visible && (o.state === 'ready' || o.state === 'warning')
        );
        if (targetOven) {
          th.targetPos.copy(targetOven.pickupPos);
        } else {
          th.waitTimer += dt;
          if (th.waitTimer >= 1.2) {
            th.state = 'fleeing';
            th.targetPos.copy(DOOR_INSIDE);
          }
        }
      }
    }

    _dir.subVectors(th.targetPos, pos);
    _dir.y = 0;
    const dist = _dir.length();
    if (dist > 0.14) {
      const speed = th.state === 'caught_fleeing' ? 5.9 : th.state === 'fleeing' ? 4.35 : 3.85;
      _dir.normalize();
      pos.addScaledVector(_dir, Math.min(dist, speed * dt));
      th.rig.group.rotation.y = Math.atan2(_dir.x, _dir.z);
      th.walkPhase += dt * (th.state === 'caught_fleeing' ? 16 : 12.5);
      const swing = Math.sin(th.walkPhase) * 0.6;
      th.rig.leftLeg.rotation.x = swing;
      th.rig.rightLeg.rotation.x = -swing;
      th.rig.bodyGroup.position.y = Math.abs(Math.sin(th.walkPhase)) * 0.05;
      if (!th.hasLoot) {
        th.rig.leftArm.rotation.x = -swing * 0.6;
        th.rig.rightArm.rotation.x = swing * 0.6;
      } else {
        th.rig.leftArm.rotation.x = -0.95;
        th.rig.rightArm.rotation.x = -0.95;
      }
    } else {
      th.rig.leftLeg.rotation.x = 0;
      th.rig.rightLeg.rotation.x = 0;
      th.rig.bodyGroup.position.y = 0;

      if (th.state === 'entering') {
        if (th.targetPos.distanceTo(DOOR_OUTSIDE) < 0.25) {
          th.targetPos.copy(DOOR_INSIDE);
        } else {
          th.state = 'sneaking';
          th.waitTimer = 0;
        }
      } else if (th.state === 'sneaking') {
        if (this.counterPizzas > 0 && pos.distanceTo(SERVING_COUNTER_EAST) < 0.9) {
          this.counterPizzas--;
          this.updateCounterVisuals();
          this.counterBounce = 0.55;
          th.hasLoot = true;
          this.rebuildCarryVisuals(th.rig, ['fresh_pizza'], th.lootMeshes);
          th.state = 'fleeing';
          th.targetPos.copy(DOOR_INSIDE);
        } else {
          const targetOven = this.ovens.find(
            (o) =>
              o.rig.group.visible &&
              (o.state === 'ready' || o.state === 'warning') &&
              pos.distanceTo(o.pickupPos) < 0.9
          );
          if (targetOven) {
            targetOven.state = 'idle';
            targetOven.chefStarted = false;
            targetOven.timer = 0;
            targetOven.rig.pizzaPreview.visible = false;
            th.hasLoot = true;
            this.rebuildCarryVisuals(th.rig, ['fresh_pizza'], th.lootMeshes);
            th.state = 'fleeing';
            th.targetPos.copy(DOOR_INSIDE);
          }
        }
      } else if (th.state === 'fleeing' || th.state === 'caught_fleeing') {
        if (th.targetPos.distanceTo(DOOR_INSIDE) < 0.25) {
          th.targetPos.copy(DOOR_OUTSIDE);
        } else if (th.targetPos.distanceTo(DOOR_OUTSIDE) < 0.25) {
          if (th.state === 'fleeing' && th.hasLoot && !th.escapedPenaltyApplied) {
            th.escapedPenaltyApplied = true;
            soundEngine.playThiefEscaped();
            const sp = this.worldToScreen(pos.clone().setY(1.8));
            this.callbacks.onThiefEscaped(sp.x, sp.y);
          }
          th.targetPos.copy(STREET_EXIT_RIGHT);
        } else {
          this.scene.remove(th.rig.group);
          this.thief = null;
        }
      }
    }
  }

  private tick = (): void => {
    if (this.disposed) return;
    const rawDt = this.clock.getDelta();
    const dt = Math.min(rawDt, 0.05);
    const elapsed = this.clock.elapsedTime;

    this.updateDayNight(dt);
    this.updateCityTraffic(dt);
    this.updatePlayer(dt);
    this.updateOvens(dt, elapsed);
    this.updateTablesAndCustomers(dt, elapsed);
    this.updateThieves(dt);
    this.updateCashDrops(dt, elapsed);
    this.updateStaff(dt, elapsed);
    this.updateScooter(dt);
    this.updateParticlesCameraAndEffects(dt, elapsed);

    this.renderer.render(this.scene, this.camera);

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this.cleanupEvents();
    this.textures.disposeAll();
    this.floorPads.forEach((p) => p.texture.dispose());
    this.ovens.forEach((o) => o.rig.ringTexture.dispose());
    this.coinGeo.dispose();
    this.coinMat.dispose();
    this.billGeo.dispose();
    this.billMat.dispose();
    this.puffGeo.dispose();
    this.smokeMat.dispose();
    this.darkSmokeMat.dispose();
    this.emberMat.dispose();
    this.scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        if (Array.isArray(obj.material)) {
          obj.material.forEach((m) => m.dispose());
        } else {
          obj.material.dispose();
        }
      }
    });
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
