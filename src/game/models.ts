import * as THREE from 'three';
import { BRANCH_THEMES, BranchTheme } from '../types/game';
import { ProceduralTextures, redrawFloorPadCanvas, redrawOvenRingCanvas } from './textures';

export interface CharacterRig {
  group: THREE.Group;
  bodyGroup: THREE.Group;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  leftArm: THREE.Mesh;
  rightArm: THREE.Mesh;
  carryStackAnchor: THREE.Group;
  broomPivot?: THREE.Group;
  crown?: THREE.Mesh;
  vipAura?: THREE.Mesh;
  moodSprite?: THREE.Sprite;
  patienceGroup?: THREE.Group;
  patienceFill?: THREE.Mesh;
}

export interface OvenRig {
  group: THREE.Group;
  flameMesh: THREE.Mesh;
  glowLight?: THREE.PointLight;
  pizzaPreview: THREE.Group;
  burnedPreview: THREE.Group;
  ringSprite: THREE.Sprite;
  ringCanvas: HTMLCanvasElement;
  ringTexture: THREE.CanvasTexture;
  cookPadRing: THREE.Mesh;
}

export interface FloorPadRig {
  group: THREE.Group;
  mesh: THREE.Mesh;
  canvas: HTMLCanvasElement;
  texture: THREE.CanvasTexture;
}

export interface ScooterRig {
  group: THREE.Group;
  wheelFront: THREE.Mesh;
  wheelRear: THREE.Mesh;
  deliveryBox: THREE.Group;
}

export interface CityCarRig {
  group: THREE.Group;
  wheelMeshes: THREE.Mesh[];
  laneZ: number;
  dir: 1 | -1;
  speed: number;
  xPos: number;
}

export interface CityPedestrianRig {
  rig: CharacterRig;
  sidewalkZ: number;
  dir: 1 | -1;
  speed: number;
  xPos: number;
  walkPhase: number;
}

export interface EnvironmentRig {
  env: THREE.Group;
  eastWall1Group: THREE.Group;
  eastWing1Group: THREE.Group;
  eastWall2Group: THREE.Group;
  eastWing2Group: THREE.Group;
  interiorLampMat: THREE.MeshStandardMaterial;
  signMat: THREE.MeshStandardMaterial;
  streetLampBulbMat: THREE.MeshStandardMaterial;
  buildingWindowMat: THREE.MeshStandardMaterial;
  neonAccentMat: THREE.MeshStandardMaterial;
  carHeadlightMat: THREE.MeshStandardMaterial;
  carTaillightMat: THREE.MeshStandardMaterial;
  nightPoolMat: THREE.MeshBasicMaterial;
  interiorLightMain: THREE.PointLight;
  interiorLightWing1: THREE.PointLight;
  interiorLightWing2: THREE.PointLight;
  cars: CityCarRig[];
  pedestrians: CityPedestrianRig[];
}

export function addContactShadow(
  parent: THREE.Object3D,
  textures: ProceduralTextures,
  radiusX: number,
  radiusZ: number,
  yOffset = 0.025
): THREE.Mesh {
  const mat = new THREE.MeshBasicMaterial({
    map: textures.contactShadow,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(radiusX * 2, radiusZ * 2), mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = yOffset;
  mesh.renderOrder = 1;
  parent.add(mesh);
  return mesh;
}

export function createPizzaMesh(boxed = false, textures?: ProceduralTextures, burned = false): THREE.Group {
  const group = new THREE.Group();
  if (boxed) {
    const boxMat = new THREE.MeshStandardMaterial({
      color: burned ? 0x27272a : 0xf4e7d3,
      roughness: 0.8,
      metalness: 0.0,
    });
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.09, 0.54), boxMat);
    box.position.y = 0.045;
    box.castShadow = true;
    group.add(box);

    if (textures && !burned) {
      const topMat = new THREE.MeshStandardMaterial({
        map: textures.pizzaBoxTop,
        roughness: 0.7,
        metalness: 0.0,
      });
      const label = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.5), topMat);
      label.rotation.x = -Math.PI / 2;
      label.position.y = 0.092;
      group.add(label);
    }
    return group;
  }

  const crust = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.3, 0.04, 16),
    new THREE.MeshStandardMaterial({
      color: burned ? 0x1c1917 : 0xe3a857,
      roughness: burned ? 0.95 : 0.75,
      metalness: 0.0,
    })
  );
  crust.position.y = 0.02;
  crust.castShadow = true;
  group.add(crust);

  const cheese = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.24, 0.02, 16),
    new THREE.MeshStandardMaterial({
      color: burned ? 0x292524 : 0xfacc15,
      roughness: burned ? 0.95 : 0.35,
      metalness: 0.05,
    })
  );
  cheese.position.y = 0.042;
  group.add(cheese);

  const pepMat = new THREE.MeshStandardMaterial({
    color: burned ? 0x09090b : 0xc82323,
    roughness: 0.55,
    metalness: 0.05,
  });
  const pepGeo = new THREE.CylinderGeometry(0.045, 0.045, 0.015, 10);
  const offsets = [
    [0.09, 0.07],
    [-0.1, 0.05],
    [0.02, -0.11],
    [-0.08, -0.09],
    [0.12, -0.05],
  ];
  offsets.forEach(([ox, oz]) => {
    const pep = new THREE.Mesh(pepGeo, pepMat);
    pep.position.set(ox, 0.055, oz);
    group.add(pep);
  });

  return group;
}

export function createDirtyPlateMesh(): THREE.Group {
  const group = new THREE.Group();
  const plateMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.35 });
  const sauceMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.7 });

  const plate1 = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.16, 0.04, 12), plateMat);
  plate1.position.y = 0.02;
  group.add(plate1);

  const plate2 = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.15, 0.04, 12), plateMat);
  plate2.position.set(0.04, 0.06, -0.02);
  plate2.rotation.z = 0.12;
  group.add(plate2);

  const smudge = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.015, 8), sauceMat);
  smudge.position.set(0.03, 0.085, 0.01);
  group.add(smudge);

  return group;
}

export function createFloorMessMesh(textures: ProceduralTextures): THREE.Group {
  const group = new THREE.Group();

  const puddle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.52, 0.58, 0.02, 14),
    new THREE.MeshStandardMaterial({
      color: 0x991b1b,
      roughness: 0.25,
      metalness: 0.05,
    })
  );
  puddle.position.y = 0.068;
  group.add(puddle);

  const paper = new THREE.Mesh(
    new THREE.DodecahedronGeometry(0.13, 0),
    new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.85 })
  );
  paper.position.set(0.2, 0.14, 0.12);
  paper.scale.set(1.2, 0.7, 0.9);
  group.add(paper);

  const crust = new THREE.Mesh(
    new THREE.BoxGeometry(0.22, 0.06, 0.1),
    new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.8 })
  );
  crust.position.set(-0.18, 0.1, -0.14);
  crust.rotation.y = 0.6;
  group.add(crust);

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.68, 0.8, 24),
    new THREE.MeshBasicMaterial({ color: 0xef4444, side: THREE.DoubleSide })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.072;
  ring.name = 'cleanRing';
  group.add(ring);

  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: textures.emojiSprites.disgust, transparent: true, depthTest: false })
  );
  sprite.position.set(0, 0.95, 0);
  sprite.scale.set(0.62, 0.62, 1);
  sprite.renderOrder = 8;
  group.add(sprite);

  return group;
}

export function createCashDropMesh(isGiantVip = false): THREE.Group {
  const group = new THREE.Group();
  const billMat = new THREE.MeshStandardMaterial({
    color: isGiantVip ? 0xfacc15 : 0x22c55e,
    emissive: isGiantVip ? 0xd97706 : 0x15803d,
    emissiveIntensity: isGiantVip ? 0.55 : 0.25,
    roughness: isGiantVip ? 0.25 : 0.45,
    metalness: isGiantVip ? 0.65 : 0.05,
  });
  const bandMat = new THREE.MeshStandardMaterial({
    color: isGiantVip ? 0xffffff : 0xfef08a,
    roughness: 0.35,
  });

  const layers = isGiantVip ? 5 : 3;
  for (let i = 0; i < layers; i++) {
    const bill = new THREE.Mesh(
      new THREE.BoxGeometry(isGiantVip ? 0.58 : 0.42, 0.07, isGiantVip ? 0.3 : 0.22),
      billMat
    );
    bill.position.y = 0.04 + i * 0.072;
    bill.rotation.y = (i - 1) * 0.18;
    bill.castShadow = true;
    group.add(bill);
  }
  const band = new THREE.Mesh(
    new THREE.BoxGeometry(isGiantVip ? 0.14 : 0.1, layers * 0.075, isGiantVip ? 0.32 : 0.24),
    bandMat
  );
  band.position.y = layers * 0.036;
  group.add(band);

  if (isGiantVip) {
    const coinMat = new THREE.MeshStandardMaterial({
      color: 0xfde047,
      emissive: 0xca8a04,
      emissiveIntensity: 0.45,
      roughness: 0.18,
      metalness: 0.9,
    });
    const coinGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.04, 12);
    [
      [-0.24, 0.16],
      [0.24, -0.15],
      [0.0, 0.2],
    ].forEach(([cx, cz]) => {
      for (let c = 0; c < 3; c++) {
        const coin = new THREE.Mesh(coinGeo, coinMat);
        coin.position.set(cx, 0.03 + c * 0.045, cz);
        group.add(coin);
      }
    });
  }

  return group;
}

export function createTrashBin(textures: ProceduralTextures): THREE.Group {
  const group = new THREE.Group();
  const binMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.45, metalness: 0.25 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.25, metalness: 0.8 });

  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.36, 0.96, 12), binMat);
  body.position.y = 0.48;
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.055, 8, 18), rimMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.96;
  group.add(rim);

  const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.46, 0.16, 12), rimMat);
  lid.position.set(0, 1.04, -0.06);
  lid.rotation.x = -0.24;
  lid.castShadow = true;
  group.add(lid);

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.75, 0.88, 24),
    new THREE.MeshBasicMaterial({ color: 0x22c55e, side: THREE.DoubleSide })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.072;
  group.add(ring);

  addContactShadow(group, textures, 0.6, 0.6, 0.04);
  return group;
}

export function createServingCounter(textures: ProceduralTextures): THREE.Group {
  const group = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ map: textures.woodGrain, roughness: 0.55 });
  const marbleMat = new THREE.MeshStandardMaterial({ color: 0xfaf7f2, roughness: 0.22, metalness: 0.08 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.25, metalness: 0.78 });

  const base = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.84, 1.0), woodMat);
  base.position.y = 0.44;
  base.castShadow = true;
  base.receiveShadow = true;
  group.add(base);

  const top = new THREE.Mesh(new THREE.BoxGeometry(2.66, 0.09, 1.14), marbleMat);
  top.position.y = 0.9;
  top.castShadow = true;
  top.receiveShadow = true;
  group.add(top);

  const rail = new THREE.Mesh(new THREE.BoxGeometry(2.58, 0.04, 0.04), brassMat);
  rail.position.set(0, 0.96, 0.52);
  group.add(rail);

  addContactShadow(group, textures, 1.45, 0.75, 0.04);
  return group;
}

export function createFloorPad(textures: ProceduralTextures, label: string, cost: number): FloorPadRig {
  const group = new THREE.Group();
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  redrawFloorPadCanvas(canvas, label, cost, 0, false);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = textures.floorTiles.anisotropy;

  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(1.9, 1.9),
    new THREE.MeshBasicMaterial({
      map: texture,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.068;
  mesh.renderOrder = 2;
  group.add(mesh);

  return { group, mesh, canvas, texture };
}

export function createRestaurantEnvironment(
  textures: ProceduralTextures,
  theme: BranchTheme = BRANCH_THEMES[0]
): EnvironmentRig {
  const env = new THREE.Group();
  const feat = theme.featureProp;

  // Night-responsive shared materials (updated smoothly in tick loop with 0 allocations)
  const interiorLampMat = new THREE.MeshStandardMaterial({
    color: 0xfffbeb,
    emissive: 0xfbbf24,
    emissiveIntensity: 0.15,
    roughness: 0.25,
  });
  const signMat = new THREE.MeshStandardMaterial({
    map: textures.pizzeriaSign,
    emissiveMap: textures.pizzeriaSign,
    emissive: new THREE.Color(0xfff3d6),
    emissiveIntensity: 0.05,
    roughness: 0.32,
    metalness: 0.15,
  });
  const streetLampBulbMat = new THREE.MeshStandardMaterial({
    color: 0xfef9c3,
    emissive: 0xfde047,
    emissiveIntensity: 0.08,
    roughness: 0.2,
  });
  const buildingWindowMat = new THREE.MeshStandardMaterial({
    color: feat === 'neon' || feat === 'downtown' || feat === 'skyline' ? 0x334155 : 0x475569,
    emissive: feat === 'neon' ? 0x38bdf8 : 0xfef08a,
    emissiveIntensity: 0.04,
    roughness: 0.28,
    metalness: 0.35,
  });
  const neonAccentMat = new THREE.MeshStandardMaterial({
    color: feat === 'neon' ? 0x22d3ee : feat === 'luxury' ? 0xfde047 : 0xf472b6,
    emissive: feat === 'neon' ? 0xec4899 : feat === 'skyline' ? 0xfacc15 : 0x22d3ee,
    emissiveIntensity: feat === 'neon' ? 1.2 : 0.35,
    roughness: 0.2,
    metalness: 0.1,
  });
  const carHeadlightMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xfef9c3,
    emissiveIntensity: 0.25,
    roughness: 0.15,
  });
  const carTaillightMat = new THREE.MeshStandardMaterial({
    color: 0x991b1b,
    emissive: 0xef4444,
    emissiveIntensity: 0.25,
    roughness: 0.25,
  });
  const nightPoolMat = new THREE.MeshBasicMaterial({
    map: textures.contactShadow,
    color: feat === 'neon' ? 0x38bdf8 : 0xfde68a,
    transparent: true,
    opacity: 0.0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  // Wide City Block Ground & Cobblestone Sidewalk Apron
  const outerParkGround = new THREE.Mesh(
    new THREE.PlaneGeometry(165, 135),
    new THREE.MeshStandardMaterial({
      color: theme.groundHex,
      roughness: feat === 'skyline' ? 0.55 : 0.92,
      metalness: 0.0,
    })
  );
  outerParkGround.rotation.x = -Math.PI / 2;
  outerParkGround.position.set(10, -0.02, 0);
  outerParkGround.receiveShadow = true;
  env.add(outerParkGround);

  const outerGround = new THREE.Mesh(
    new THREE.PlaneGeometry(132, 34),
    new THREE.MeshStandardMaterial({
      map: textures.cobblestone,
      roughness: feat === 'luxury' ? 0.42 : 0.88,
      metalness: feat === 'luxury' ? 0.1 : 0.02,
    })
  );
  outerGround.rotation.x = -Math.PI / 2;
  outerGround.position.set(10, 0, 5.5);
  outerGround.receiveShadow = true;
  env.add(outerGround);

  // Two-Lane Front Street Road (z = 12.1) running past the city block
  const roadMat = new THREE.MeshStandardMaterial({ color: theme.roadHex, roughness: 0.84, metalness: 0.06 });
  const road = new THREE.Mesh(new THREE.BoxGeometry(136, 0.03, 6.2), roadMat);
  road.position.set(10, 0.015, 12.1);
  road.receiveShadow = true;
  env.add(road);

  const dashMat = new THREE.MeshStandardMaterial({
    color: feat === 'neon' ? 0x38bdf8 : 0xfef3c7,
    roughness: 0.65,
  });
  for (let x = -52; x <= 72; x += 3.8) {
    const dash = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.035, 0.16), dashMat);
    dash.position.set(x, 0.025, 12.1);
    env.add(dash);
  }

  // Zebra Crosswalks near pizzeria entrance & east block
  const zebraGeo = new THREE.BoxGeometry(0.45, 0.032, 4.8);
  [-1.6, 20.5].forEach((zx) => {
    for (let s = -2; s <= 2; s++) {
      const stripe = new THREE.Mesh(zebraGeo, dashMat);
      stripe.position.set(zx + s * 0.7, 0.022, 12.1);
      env.add(stripe);
    }
  });

  // North & South Curbs + South City Sidewalk
  const curbMat = new THREE.MeshStandardMaterial({ color: theme.curbHex, roughness: 0.78 });
  const northCurb = new THREE.Mesh(new THREE.BoxGeometry(136, 0.1, 0.36), curbMat);
  northCurb.position.set(10, 0.05, 9.0);
  northCurb.receiveShadow = true;
  env.add(northCurb);

  const southCurb = new THREE.Mesh(new THREE.BoxGeometry(136, 0.1, 0.36), curbMat);
  southCurb.position.set(10, 0.05, 15.2);
  southCurb.receiveShadow = true;
  env.add(southCurb);

  const southSidewalk = new THREE.Mesh(
    new THREE.BoxGeometry(136, 0.06, 4.2),
    new THREE.MeshStandardMaterial({
      map: feat === 'beach' ? textures.woodGrain : textures.cobblestone,
      roughness: feat === 'luxury' ? 0.38 : 0.85,
    })
  );
  southSidewalk.position.set(10, 0.03, 17.4);
  southSidewalk.receiveShadow = true;
  env.add(southSidewalk);

  // Spacious Base Hall Floor: 20 x 16 (x: -10..+10, z: -8..+8)
  const interiorFloor = new THREE.Mesh(
    new THREE.BoxGeometry(20.2, 0.06, 16.2),
    new THREE.MeshStandardMaterial({
      map: textures.floorTiles,
      roughness: feat === 'luxury' || feat === 'skyline' ? 0.22 : 0.34,
      metalness: feat === 'luxury' ? 0.1 : 0.05,
    })
  );
  interiorFloor.position.set(0, 0.03, 0);
  interiorFloor.receiveShadow = true;
  env.add(interiorFloor);

  const stuccoMat = new THREE.MeshStandardMaterial({ color: theme.stuccoHex, roughness: 0.85, metalness: 0.0 });
  const terracottaMat = new THREE.MeshStandardMaterial({
    color: theme.trimHex,
    roughness: feat === 'luxury' || feat === 'skyline' ? 0.35 : 0.62,
    metalness: feat === 'luxury' || feat === 'skyline' ? 0.35 : 0.06,
  });
  const woodTrimMat = new THREE.MeshStandardMaterial({ map: textures.woodGrain, roughness: 0.56, metalness: 0.04 });
  const glassPaneMat = new THREE.MeshStandardMaterial({
    color: 0xbae6fd,
    emissive: 0xfef3c7,
    emissiveIntensity: 0.15,
    roughness: 0.12,
    metalness: 0.35,
    transparent: true,
    opacity: 0.58,
  });
  const awningMat = new THREE.MeshStandardMaterial({ map: textures.awningStripe, roughness: 0.55 });

  // Back Wall (z = -8.05)
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(20.4, 2.8, 0.28), stuccoMat);
  backWall.position.set(0, 1.42, -8.05);
  backWall.castShadow = true;
  backWall.receiveShadow = true;
  env.add(backWall);

  const backBaseTrim = new THREE.Mesh(new THREE.BoxGeometry(20.48, 0.44, 0.32), terracottaMat);
  backBaseTrim.position.set(0, 0.25, -8.05);
  env.add(backBaseTrim);

  // Left Wall (x = -10.05)
  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.28, 2.8, 16.2), stuccoMat);
  leftWall.position.set(-10.05, 1.42, 0);
  leftWall.castShadow = true;
  leftWall.receiveShadow = true;
  env.add(leftWall);

  const leftBaseTrim = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.44, 16.26), terracottaMat);
  leftBaseTrim.position.set(-10.05, 0.25, 0);
  env.add(leftBaseTrim);

  // Menu board on back wall
  const menuBoard = new THREE.Mesh(
    new THREE.BoxGeometry(3.4, 1.35, 0.08),
    new THREE.MeshStandardMaterial({ color: 0x262626, roughness: 0.6 })
  );
  menuBoard.position.set(3.2, 1.9, -7.88);
  env.add(menuBoard);
  const menuFrame = new THREE.Mesh(new THREE.BoxGeometry(3.62, 1.52, 0.05), woodTrimMat);
  menuFrame.position.set(3.2, 1.9, -7.9);
  env.add(menuFrame);

  // Front Cutaway Half-Walls with Storefront Glass Panes & Striped Window Awnings (doorway at x = -1.4..+1.4)
  const frontLeftWall = new THREE.Mesh(new THREE.BoxGeometry(8.7, 0.85, 0.24), stuccoMat);
  frontLeftWall.position.set(-5.75, 0.45, 8.05);
  frontLeftWall.castShadow = true;
  frontLeftWall.receiveShadow = true;
  env.add(frontLeftWall);

  const frontRightWall = new THREE.Mesh(new THREE.BoxGeometry(8.7, 0.85, 0.24), stuccoMat);
  frontRightWall.position.set(5.75, 0.45, 8.05);
  frontRightWall.castShadow = true;
  frontRightWall.receiveShadow = true;
  env.add(frontRightWall);

  [-5.7, 5.7].forEach((wx) => {
    const sill = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.12, 0.34), terracottaMat);
    sill.position.set(wx, 0.9, 8.05);
    env.add(sill);

    const glass = new THREE.Mesh(new THREE.BoxGeometry(4.1, 0.72, 0.06), glassPaneMat);
    glass.position.set(wx, 1.3, 8.05);
    env.add(glass);

    const winAwning = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.12, 0.95), awningMat);
    winAwning.position.set(wx, 1.72, 8.45);
    winAwning.rotation.x = 0.28;
    winAwning.castShadow = true;
    env.add(winAwning);
  });

  // Wooden sidewalk menu easel right outside the entrance
  const easel = new THREE.Group();
  easel.position.set(2.3, 0, 8.75);
  easel.rotation.y = -0.35;
  const easelBoard = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.85, 0.08), woodTrimMat);
  easelBoard.position.y = 0.56;
  easelBoard.rotation.x = -0.14;
  easelBoard.castShadow = true;
  easel.add(easelBoard);
  const easelSlate = new THREE.Mesh(
    new THREE.BoxGeometry(0.5, 0.66, 0.03),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.75 })
  );
  easelSlate.position.set(0, 0.58, 0.045);
  easelSlate.rotation.x = -0.14;
  easel.add(easelSlate);
  env.add(easel);

  // Front Entrance Pillars + Illuminated Sign + Awning
  const pillarGeo = new THREE.BoxGeometry(0.38, 2.65, 0.38);
  const pLeft = new THREE.Mesh(pillarGeo, terracottaMat);
  pLeft.position.set(-1.45, 1.35, 8.05);
  pLeft.castShadow = true;
  env.add(pLeft);

  const pRight = new THREE.Mesh(pillarGeo, terracottaMat);
  pRight.position.set(1.45, 1.35, 8.05);
  pRight.castShadow = true;
  env.add(pRight);

  const lintel = new THREE.Mesh(new THREE.BoxGeometry(3.3, 0.36, 0.42), woodTrimMat);
  lintel.position.set(0, 2.65, 8.05);
  lintel.castShadow = true;
  env.add(lintel);

  const awning = new THREE.Mesh(new THREE.BoxGeometry(3.7, 0.14, 1.45), awningMat);
  awning.position.set(0, 2.52, 8.78);
  awning.rotation.x = 0.28;
  awning.castShadow = true;
  env.add(awning);

  const signPlaque = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.76, 0.14), signMat);
  signPlaque.position.set(0, 3.12, 8.1);
  signPlaque.castShadow = true;
  env.add(signPlaque);

  // Helper to mount warm interior wall sconces / pendant globes
  const addWallSconce = (parent: THREE.Group, x: number, y: number, z: number) => {
    const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.22, 0.16), terracottaMat);
    bracket.position.set(x, y, z);
    parent.add(bracket);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), interiorLampMat);
    bulb.position.set(x, y + 0.14, z + 0.12);
    parent.add(bulb);
  };

  addWallSconce(env, -6.5, 2.15, -7.84);
  addWallSconce(env, 0.0, 2.15, -7.84);
  addWallSconce(env, 6.5, 2.15, -7.84);
  addWallSconce(env, -9.84, 2.15, -2.5);
  addWallSconce(env, -9.84, 2.15, 2.5);

  const interiorLightMain = new THREE.PointLight(0xffb454, 0, 24, 1.6);
  interiorLightMain.position.set(0, 3.4, 0);
  env.add(interiorLightMain);

  // Removable Right Wall 1 (x = 10.05)
  const eastWall1Group = new THREE.Group();
  const rightWall1 = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.92, 16.2), stuccoMat);
  rightWall1.position.set(10.05, 0.48, 0);
  rightWall1.castShadow = true;
  rightWall1.receiveShadow = true;
  eastWall1Group.add(rightWall1);
  const rightTrim1 = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.26, 16.26), terracottaMat);
  rightTrim1.position.set(10.05, 0.94, 0);
  eastWall1Group.add(rightTrim1);
  env.add(eastWall1Group);

  // Expansion 1: East Salon (x: +10.0 to +20.0, z: -8.0 to +8.0)
  const eastWing1Group = new THREE.Group();
  eastWing1Group.visible = false;

  const wing1Floor = new THREE.Mesh(
    new THREE.BoxGeometry(10.1, 0.06, 16.2),
    new THREE.MeshStandardMaterial({
      map: textures.wingFloorTiles,
      roughness: feat === 'luxury' ? 0.22 : 0.34,
      metalness: feat === 'luxury' ? 0.1 : 0.05,
    })
  );
  wing1Floor.position.set(15.0, 0.03, 0);
  wing1Floor.receiveShadow = true;
  eastWing1Group.add(wing1Floor);

  const wing1BackWall = new THREE.Mesh(new THREE.BoxGeometry(10.1, 2.8, 0.28), stuccoMat);
  wing1BackWall.position.set(15.0, 1.42, -8.05);
  wing1BackWall.castShadow = true;
  eastWing1Group.add(wing1BackWall);

  const wing1BackTrim = new THREE.Mesh(new THREE.BoxGeometry(10.14, 0.44, 0.32), terracottaMat);
  wing1BackTrim.position.set(15.0, 0.25, -8.05);
  eastWing1Group.add(wing1BackTrim);

  const wing1FrontWall = new THREE.Mesh(new THREE.BoxGeometry(10.1, 0.85, 0.24), stuccoMat);
  wing1FrontWall.position.set(15.0, 0.45, 8.05);
  wing1FrontWall.castShadow = true;
  eastWing1Group.add(wing1FrontWall);

  const w1Sill = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.12, 0.34), terracottaMat);
  w1Sill.position.set(15.0, 0.9, 8.05);
  eastWing1Group.add(w1Sill);
  const w1Glass = new THREE.Mesh(new THREE.BoxGeometry(5.3, 0.72, 0.06), glassPaneMat);
  w1Glass.position.set(15.0, 1.3, 8.05);
  eastWing1Group.add(w1Glass);

  const arch1P1 = new THREE.Mesh(new THREE.BoxGeometry(0.4, 2.75, 0.4), terracottaMat);
  arch1P1.position.set(10.05, 1.38, -7.9);
  eastWing1Group.add(arch1P1);
  const arch1P2 = new THREE.Mesh(new THREE.BoxGeometry(0.4, 1.3, 0.4), terracottaMat);
  arch1P2.position.set(10.05, 0.65, 7.9);
  eastWing1Group.add(arch1P2);
  addWallSconce(eastWing1Group, 13.0, 2.15, -7.84);
  addWallSconce(eastWing1Group, 17.0, 2.15, -7.84);

  const interiorLightWing1 = new THREE.PointLight(0xffb454, 0, 18, 1.6);
  interiorLightWing1.position.set(15.0, 3.4, 0);
  eastWing1Group.add(interiorLightWing1);
  env.add(eastWing1Group);

  // Removable Right Wall 2 (x = 20.05)
  const eastWall2Group = new THREE.Group();
  eastWall2Group.visible = false;
  const rightWall2 = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.92, 16.2), stuccoMat);
  rightWall2.position.set(20.05, 0.48, 0);
  rightWall2.castShadow = true;
  eastWall2Group.add(rightWall2);
  const rightTrim2 = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.26, 16.26), terracottaMat);
  rightTrim2.position.set(20.05, 0.94, 0);
  eastWall2Group.add(rightTrim2);
  env.add(eastWall2Group);

  // Expansion 2: Grand VIP Lounge (x: +20.0 to +30.0, z: -8.0 to +8.0)
  const eastWing2Group = new THREE.Group();
  eastWing2Group.visible = false;

  const wing2Floor = new THREE.Mesh(
    new THREE.BoxGeometry(10.1, 0.06, 16.2),
    new THREE.MeshStandardMaterial({
      map: textures.wingFloorTiles,
      roughness: feat === 'luxury' ? 0.22 : 0.34,
      metalness: feat === 'luxury' ? 0.1 : 0.05,
    })
  );
  wing2Floor.position.set(25.0, 0.03, 0);
  wing2Floor.receiveShadow = true;
  eastWing2Group.add(wing2Floor);

  const wing2BackWall = new THREE.Mesh(new THREE.BoxGeometry(10.1, 2.8, 0.28), stuccoMat);
  wing2BackWall.position.set(25.0, 1.42, -8.05);
  wing2BackWall.castShadow = true;
  eastWing2Group.add(wing2BackWall);

  const wing2BackTrim = new THREE.Mesh(new THREE.BoxGeometry(10.14, 0.44, 0.32), terracottaMat);
  wing2BackTrim.position.set(25.0, 0.25, -8.05);
  eastWing2Group.add(wing2BackTrim);

  const wing2FrontWall = new THREE.Mesh(new THREE.BoxGeometry(10.1, 0.85, 0.24), stuccoMat);
  wing2FrontWall.position.set(25.0, 0.45, 8.05);
  wing2FrontWall.castShadow = true;
  eastWing2Group.add(wing2FrontWall);

  const w2Sill = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.12, 0.34), terracottaMat);
  w2Sill.position.set(25.0, 0.9, 8.05);
  eastWing2Group.add(w2Sill);
  const w2Glass = new THREE.Mesh(new THREE.BoxGeometry(5.3, 0.72, 0.06), glassPaneMat);
  w2Glass.position.set(25.0, 1.3, 8.05);
  eastWing2Group.add(w2Glass);

  const wing2RightWall = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.85, 16.2), stuccoMat);
  wing2RightWall.position.set(30.15, 0.45, 0);
  wing2RightWall.castShadow = true;
  eastWing2Group.add(wing2RightWall);

  const arch2P1 = new THREE.Mesh(new THREE.BoxGeometry(0.4, 2.75, 0.4), terracottaMat);
  arch2P1.position.set(20.05, 1.38, -7.9);
  eastWing2Group.add(arch2P1);
  const arch2P2 = new THREE.Mesh(new THREE.BoxGeometry(0.4, 1.3, 0.4), terracottaMat);
  arch2P2.position.set(20.05, 0.65, 7.9);
  eastWing2Group.add(arch2P2);
  addWallSconce(eastWing2Group, 23.0, 2.15, -7.84);
  addWallSconce(eastWing2Group, 27.0, 2.15, -7.84);

  const interiorLightWing2 = new THREE.PointLight(0xffb454, 0, 18, 1.6);
  interiorLightWing2.position.set(25.0, 3.4, 0);
  eastWing2Group.add(interiorLightWing2);
  env.add(eastWing2Group);

  // Planters, Shrubs & Theme-Adapted City Trees
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.9 });
  const leafMats = [
    new THREE.MeshStandardMaterial({
      color: feat === 'park' ? 0x22c55e : feat === 'beach' ? 0x4ade80 : 0x3b8c47,
      roughness: 0.72,
    }),
    new THREE.MeshStandardMaterial({
      color: feat === 'park' ? 0x16a34a : feat === 'beach' ? 0x22c55e : 0x2f7a3d,
      roughness: 0.76,
    }),
    new THREE.MeshStandardMaterial({
      color: feat === 'neon' ? 0x14b8a6 : 0x4ca658,
      roughness: 0.7,
    }),
  ];

  const createPlanter = (px: number, pz: number, withTree = false) => {
    const pGroup = new THREE.Group();
    pGroup.position.set(px, 0, pz);

    const pot = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.58, 1.0), terracottaMat);
    pot.position.y = 0.29;
    pot.castShadow = true;
    pGroup.add(pot);

    if (withTree) {
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 1.1, 8), trunkMat);
      trunk.position.y = 1.05;
      trunk.castShadow = true;
      pGroup.add(trunk);

      const crown1 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.75, 0), leafMats[0]);
      crown1.position.y = 1.95;
      crown1.castShadow = true;
      pGroup.add(crown1);
    } else {
      const b1 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.48, 0), leafMats[2]);
      b1.position.y = 0.85;
      b1.castShadow = true;
      pGroup.add(b1);
    }

    addContactShadow(pGroup, textures, 0.68, 0.68, 0.02);
    env.add(pGroup);
  };

  createPlanter(-3.6, 8.65, false);
  createPlanter(3.6, 8.65, false);
  createPlanter(-11.6, 7.2, true);
  createPlanter(-11.6, -5.2, true);
  createPlanter(31.8, -5.5, true);
  createPlanter(31.8, 0.2, true);

  // ============================================================================
  // DECORATIVE 10-MAP CITY SURROUNDINGS (Non-walkable visual backdrop)
  // ============================================================================

  // 1. Varied City Trees (Oak, Pine, Coastal Palm, Manicured Cypress)
  const createCityTree = (tx: number, tz: number, scale = 1.0, tintIdx = 0) => {
    const tGroup = new THREE.Group();
    tGroup.position.set(tx, 0, tz);
    tGroup.scale.setScalar(scale);
    const cMat = leafMats[tintIdx % leafMats.length];

    if (theme.treeStyle === 'palm') {
      const seg1 = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.21, 1.4, 7), trunkMat);
      seg1.position.set(0, 0.7, 0);
      seg1.rotation.z = 0.08;
      seg1.castShadow = true;
      tGroup.add(seg1);
      const seg2 = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 1.5, 7), trunkMat);
      seg2.position.set(0.14, 2.0, 0);
      seg2.rotation.z = -0.1;
      seg2.castShadow = true;
      tGroup.add(seg2);
      for (let f = 0; f < 5; f++) {
        const frond = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.65, 5), cMat);
        const ang = (f / 5) * Math.PI * 2;
        frond.position.set(0.2 + Math.cos(ang) * 0.65, 2.68, Math.sin(ang) * 0.65);
        frond.rotation.z = -Math.PI / 2.3;
        frond.rotation.y = -ang;
        frond.castShadow = true;
        tGroup.add(frond);
      }
    } else if (theme.treeStyle === 'pine') {
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 1.1, 7), trunkMat);
      trunk.position.y = 0.55;
      trunk.castShadow = true;
      tGroup.add(trunk);
      [0, 1, 2].forEach((tier) => {
        const cone = new THREE.Mesh(new THREE.ConeGeometry(1.05 - tier * 0.22, 1.2, 7), cMat);
        cone.position.y = 1.45 + tier * 0.75;
        cone.castShadow = true;
        tGroup.add(cone);
      });
    } else if (theme.treeStyle === 'cypress') {
      const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.28, 0.45, 8), curbMat);
      pot.position.y = 0.225;
      tGroup.add(pot);
      const body = new THREE.Mesh(new THREE.ConeGeometry(0.56, 2.8, 8), cMat);
      body.position.y = 1.8;
      body.castShadow = true;
      tGroup.add(body);
    } else {
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 1.65, 7), trunkMat);
      trunk.position.y = 0.82;
      trunk.castShadow = true;
      tGroup.add(trunk);
      const crownLow = new THREE.Mesh(new THREE.DodecahedronGeometry(1.05, 0), cMat);
      crownLow.position.y = 2.15;
      crownLow.castShadow = true;
      tGroup.add(crownLow);
      const crownTop = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.72, 0),
        leafMats[(tintIdx + 1) % leafMats.length]
      );
      crownTop.position.set(0.18, 2.95, -0.1);
      tGroup.add(crownTop);
    }

    addContactShadow(tGroup, textures, 0.9, 0.9, 0.03);
    env.add(tGroup);
  };

  [
    [-16.5, 8.4, 1.05, 0],
    [-25.5, 8.4, 1.15, 1],
    [35.5, 8.4, 1.05, 2],
    [-14.0, 16.5, 0.95, 1],
    [-2.5, 18.8, 1.05, 0],
    [13.5, 18.8, 1.1, 2],
    [29.5, 18.8, 0.95, 0],
    [40.0, 16.5, 1.05, 1],
  ].forEach(([x, z, sc, ti]) => createCityTree(x, z, sc, ti));

  // Ornamental shrubs along sidewalks
  [
    [-8.5, 8.6],
    [8.5, 8.6],
    [18.5, 8.6],
    [27.5, 8.6],
    [-7.5, 18.6],
    [8.0, 18.6],
    [22.5, 18.6],
  ].forEach(([sx, sz], i) => {
    const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.42, 0), leafMats[i % leafMats.length]);
    bush.position.set(sx, 0.32, sz);
    bush.scale.set(1.3, 0.85, 1.1);
    bush.castShadow = true;
    env.add(bush);
  });

  // 2. Streetlamps & Crosswalk Traffic Lights (Farolas y Semáforos)
  const lampPostMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.72 });
  const lampPoolGeo = new THREE.PlaneGeometry(4.4, 4.4);
  const createStreetLamp = (lx: number, lz: number, armDirZ: 1 | -1) => {
    const lGroup = new THREE.Group();
    lGroup.position.set(lx, 0, lz);

    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.42, 8), lampPostMat);
    base.position.y = 0.21;
    lGroup.add(base);

    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.09, 3.6, 8), lampPostMat);
    pole.position.y = 2.0;
    pole.castShadow = true;
    lGroup.add(pole);

    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 0.95), lampPostMat);
    arm.position.set(0, 3.78, armDirZ * 0.44);
    lGroup.add(arm);

    const hood = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.28, 0.16, 8), lampPostMat);
    hood.position.set(0, 3.7, armDirZ * 0.88);
    lGroup.add(hood);

    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), streetLampBulbMat);
    bulb.position.set(0, 3.55, armDirZ * 0.88);
    lGroup.add(bulb);

    const lightPool = new THREE.Mesh(lampPoolGeo, nightPoolMat);
    lightPool.rotation.x = -Math.PI / 2;
    lightPool.position.set(0, 0.04, armDirZ * 1.1);
    lightPool.renderOrder = 1;
    lGroup.add(lightPool);

    env.add(lGroup);
  };

  [-14, -5.5, 5.5, 15.0, 24.5, 34.0].forEach((lx) => createStreetLamp(lx, 8.95, 1));
  [-10, 1.0, 11.5, 22.0, 32.5].forEach((lx) => createStreetLamp(lx, 15.35, -1));

  // Crosswalk Traffic Lights (Semáforos)
  const tlGreenMat = new THREE.MeshStandardMaterial({
    color: 0x22c55e,
    emissive: 0x22c55e,
    emissiveIntensity: 0.9,
    roughness: 0.25,
  });
  const tlRedMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xef4444,
    emissiveIntensity: 0.45,
    roughness: 0.25,
  });
  const tlAmberMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.3 });
  [-3.4, 18.6].forEach((tx) => {
    const tl = new THREE.Group();
    tl.position.set(tx, 0, 8.95);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 3.1, 8), lampPostMat);
    pole.position.y = 1.55;
    pole.castShadow = true;
    tl.add(pole);
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.72, 0.24), lampPostMat);
    box.position.y = 3.25;
    tl.add(box);
    [
      [3.46, tlRedMat],
      [3.25, tlAmberMat],
      [3.04, tlGreenMat],
    ].forEach(([ly, mat]) => {
      const lens = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), mat as THREE.Material);
      lens.position.set(0, ly as number, 0.13);
      tl.add(lens);
    });
    env.add(tl);
  });

  // Front doorway warm night welcome pool
  const doorPool = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 4.2), nightPoolMat);
  doorPool.rotation.x = -Math.PI / 2;
  doorPool.position.set(0, 0.04, 8.6);
  doorPool.renderOrder = 1;
  env.add(doorPool);

  // 3. Park Benches along South sidewalk
  const benchMat = new THREE.MeshStandardMaterial({ map: textures.woodGrain, roughness: 0.65 });
  [-4.8, 16.5, 26.5].forEach((bx) => {
    const bench = new THREE.Group();
    bench.position.set(bx, 0, 17.8);
    const seat = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.09, 0.56), benchMat);
    seat.position.y = 0.45;
    seat.castShadow = true;
    bench.add(seat);
    const back = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.42, 0.08), benchMat);
    back.position.set(0, 0.72, 0.24);
    bench.add(back);
    [-0.72, 0.72].forEach((legX) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.45, 0.5), lampPostMat);
      leg.position.set(legX, 0.225, 0);
      bench.add(leg);
    });
    env.add(bench);
  });

  // 4. Map-Specific Iconic Landmarks & Architectural Props
  if (feat === 'park') {
    // Tiered Stone Park Fountain across the street
    const fountain = new THREE.Group();
    fountain.position.set(4.5, 0, 21.4);
    const basin = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.8, 0.55, 16), curbMat);
    basin.position.y = 0.28;
    basin.castShadow = true;
    fountain.add(basin);
    const water = new THREE.Mesh(
      new THREE.CylinderGeometry(2.25, 2.25, 0.12, 16),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.1, metalness: 0.2 })
    );
    water.position.y = 0.52;
    fountain.add(water);
    const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.48, 1.5, 10), curbMat);
    spire.position.y = 1.1;
    fountain.add(spire);
    const topBowl = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.55, 0.28, 12), curbMat);
    topBowl.position.y = 1.85;
    fountain.add(topBowl);
    env.add(fountain);
    createCityTree(0.0, 20.6, 1.25, 0);
    createCityTree(9.2, 20.6, 1.2, 2);
  } else if (feat === 'beach') {
    // Turquoise Ocean Horizon + White Surf Foam Strip beyond South Boardwalk
    const ocean = new THREE.Mesh(
      new THREE.PlaneGeometry(165, 52),
      new THREE.MeshStandardMaterial({ color: 0x06b6d4, roughness: 0.16, metalness: 0.18 })
    );
    ocean.rotation.x = -Math.PI / 2;
    ocean.position.set(10, 0.01, 45.5);
    env.add(ocean);

    const surf = new THREE.Mesh(
      new THREE.BoxGeometry(160, 0.03, 1.1),
      new THREE.MeshStandardMaterial({ color: 0xf0f9ff, roughness: 0.6 })
    );
    surf.position.set(10, 0.025, 20.1);
    env.add(surf);
  } else if (feat === 'market') {
    // Vibrant Gourmet Market Stalls along South Plaza
    [
      [-9.0, 0xdc2626],
      [2.5, 0x16a34a],
      [14.0, 0xea580c],
      [25.5, 0x2563eb],
    ].forEach(([mx, colorHex]) => {
      const stall = new THREE.Group();
      stall.position.set(mx, 0, 18.8);
      const base = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.85, 1.1), woodTrimMat);
      base.position.y = 0.425;
      base.castShadow = true;
      stall.add(base);
      const canopy = new THREE.Mesh(
        new THREE.BoxGeometry(3.1, 0.14, 1.5),
        new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.65 })
      );
      canopy.position.set(0, 2.25, 0);
      canopy.rotation.x = -0.18;
      stall.add(canopy);
      [-1.25, 1.25].forEach((px) => {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.2, 0.1), woodTrimMat);
        post.position.set(px, 1.1, 0);
        stall.add(post);
      });
      env.add(stall);
    });
  } else if (feat === 'station') {
    // Elevated Industrial Steel Viaduct & Sleek Metro Train Silhouette in Backdrop
    const railBed = new THREE.Mesh(new THREE.BoxGeometry(130, 0.55, 3.2), lampPostMat);
    railBed.position.set(10, 4.6, -22.5);
    env.add(railBed);
    for (let px = -30; px <= 50; px += 14) {
      const pier = new THREE.Mesh(new THREE.BoxGeometry(1.1, 4.6, 1.4), lampPostMat);
      pier.position.set(px, 2.3, -22.5);
      env.add(pier);
    }
    const trainMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.3, metalness: 0.45 });
    const metroBody = new THREE.Mesh(new THREE.BoxGeometry(24, 1.65, 2.1), trainMat);
    metroBody.position.set(8, 5.7, -22.5);
    env.add(metroBody);
    const metroStripe = new THREE.Mesh(
      new THREE.BoxGeometry(24.1, 0.32, 2.14),
      new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.35 })
    );
    metroStripe.position.set(8, 5.45, -22.5);
    env.add(metroStripe);
  } else if (feat === 'luxury') {
    // Gold-capped marble street bollards
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.2, metalness: 0.88 });
    for (let bx = -12; bx <= 34; bx += 4.5) {
      const bollard = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.72, 8), curbMat);
      bollard.position.set(bx, 0.36, 9.2);
      env.add(bollard);
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), goldMat);
      cap.position.set(bx, 0.76, 9.2);
      env.add(cap);
    }
  } else if (feat === 'skyline') {
    // Sleek Glass-and-Gold Sky-Terrace Balustrade along South Edge
    const goldRailMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.22, metalness: 0.85 });
    const glassBalustrade = new THREE.Mesh(new THREE.BoxGeometry(120, 0.85, 0.1), glassPaneMat);
    glassBalustrade.position.set(10, 0.45, 19.35);
    env.add(glassBalustrade);
    const railTop = new THREE.Mesh(new THREE.BoxGeometry(120, 0.08, 0.16), goldRailMat);
    railTop.position.set(10, 0.9, 19.35);
    env.add(railTop);
  }

  // 5. Low-Poly City Buildings around the block (themed silhouettes & styles)
  const roofTrimMat = new THREE.MeshStandardMaterial({
    color: feat === 'neon' || feat === 'station' ? 0x334155 : 0xe2e8f0,
    roughness: 0.72,
  });
  const shopDoorMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 });

  const createCityBuilding = (
    bx: number,
    bz: number,
    w: number,
    hRaw: number,
    d: number,
    wallHex: number,
    accentHex: number,
    facingZ: 1 | -1
  ) => {
    const heightBoost =
      feat === 'downtown' ? 1.45 : feat === 'skyline' ? 1.65 : feat === 'neon' ? 1.32 : feat === 'beach' ? 0.65 : 1.0;
    const h = hRaw * heightBoost;

    const bGroup = new THREE.Group();
    bGroup.position.set(bx, feat === 'skyline' ? -3.5 : 0, bz);

    const wallMat = new THREE.MeshStandardMaterial({
      color: wallHex,
      roughness: feat === 'downtown' || feat === 'skyline' ? 0.38 : 0.85,
      metalness: feat === 'downtown' || feat === 'skyline' ? 0.28 : 0.02,
    });
    const accentMat = new THREE.MeshStandardMaterial({ color: accentHex, roughness: 0.6 });

    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
    body.position.y = h * 0.5;
    body.castShadow = true;
    body.receiveShadow = true;
    bGroup.add(body);

    const cornice = new THREE.Mesh(new THREE.BoxGeometry(w + 0.3, 0.34, d + 0.3), roofTrimMat);
    cornice.position.y = h + 0.14;
    bGroup.add(cornice);

    if (feat === 'classic' || feat === 'campus' || feat === 'market') {
      const pitched = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.66, 1.85, 4), accentMat);
      pitched.rotation.y = Math.PI / 4;
      pitched.position.y = h + 1.15;
      bGroup.add(pitched);
    } else {
      const roofBox = new THREE.Mesh(new THREE.BoxGeometry(w * 0.54, 0.85, d * 0.54), accentMat);
      roofBox.position.y = h + 0.68;
      bGroup.add(roofBox);
      if (feat === 'downtown' || feat === 'skyline') {
        const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.14, 2.8, 6), roofTrimMat);
        spire.position.y = h + 2.3;
        bGroup.add(spire);
      }
    }

    if (feat === 'neon') {
      const neonBar = new THREE.Mesh(new THREE.BoxGeometry(w * 0.72, 0.26, 0.14), neonAccentMat);
      neonBar.position.set(0, 2.0, facingZ * (d * 0.5 + 0.09));
      bGroup.add(neonBar);
      const vertNeon = new THREE.Mesh(new THREE.BoxGeometry(0.2, h * 0.68, 0.14), neonAccentMat);
      vertNeon.position.set(w * 0.38, h * 0.56, facingZ * (d * 0.5 + 0.09));
      bGroup.add(vertNeon);
    }

    // Street-level storefront trim
    const shopBase = new THREE.Mesh(new THREE.BoxGeometry(w + 0.08, 1.5, d + 0.08), accentMat);
    shopBase.position.y = 0.75;
    bGroup.add(shopBase);

    const door = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.3, 0.12), shopDoorMat);
    door.position.set(0, 0.68, facingZ * (d * 0.5 + 0.05));
    bGroup.add(door);

    // Emissive window grid
    const floors = Math.max(1, Math.floor((h - 2.0) / 1.8));
    const cols = Math.max(2, Math.floor(w / 1.9));
    for (let fl = 0; fl < floors; fl++) {
      const wy = 2.4 + fl * 1.75;
      for (let c = 0; c < cols; c++) {
        const wx = (c - (cols - 1) * 0.5) * (w / (cols + 0.35));
        const win = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.92, 0.08), buildingWindowMat);
        win.position.set(wx, wy, facingZ * (d * 0.5 + 0.04));
        bGroup.add(win);
      }
    }

    env.add(bGroup);
  };

  const bPalettes: Record<string, Array<[number, number]>> = {
    classic: [
      [0xf3d5b5, 0xb45309],
      [0xfee2e2, 0xb91c1c],
      [0xfef3c7, 0xd97706],
      [0xdcfce7, 0x15803d],
    ],
    downtown: [
      [0x94a3b8, 0x1e293b],
      [0xcbd5e1, 0x1d4ed8],
      [0x64748b, 0x0f172a],
      [0xe2e8f0, 0x334155],
    ],
    park: [
      [0xecfdf5, 0x15803d],
      [0xfefce8, 0x4d7c0f],
      [0xf5ebe0, 0x166534],
      [0xdcfce7, 0x3f6212],
    ],
    beach: [
      [0xfef9c3, 0x0284c7],
      [0xfecdd3, 0xe11d48],
      [0xe0f2fe, 0x0ea5e9],
      [0xffedd5, 0xf97316],
    ],
    neon: [
      [0x1e1b4b, 0x7e22ce],
      [0x0f172a, 0xdb2777],
      [0x172554, 0x0891b2],
      [0x312e81, 0xc026d3],
    ],
    campus: [
      [0xb91c1c, 0x78350f],
      [0xd97706, 0x7f1d1d],
      [0xc2410c, 0x1e293b],
      [0x991b1b, 0xb45309],
    ],
    market: [
      [0xfde68a, 0xc2410c],
      [0xfed7aa, 0x15803d],
      [0xfef3c7, 0xb45309],
      [0xfecaca, 0xd97706],
    ],
    station: [
      [0x78716c, 0x1e293b],
      [0x9a3412, 0x334155],
      [0x57534e, 0x0f172a],
      [0x64748b, 0x475569],
    ],
    luxury: [
      [0xfafaf9, 0xca8a04],
      [0xfef3c7, 0x854d0e],
      [0xf1f5f9, 0xa16207],
      [0xfffbeb, 0x1e293b],
    ],
    skyline: [
      [0x1e293b, 0xca8a04],
      [0x334155, 0x7e22ce],
      [0x0f172a, 0x0284c7],
      [0x312e81, 0xf59e0b],
    ],
  };
  const pal = bPalettes[feat] ?? bPalettes.classic;

  // South Side buildings (omit central blocks on Beach & Park to keep ocean/fountain view open!)
  const southBlocks: Array<[number, number, number, number, number]> = [
    [-22.0, 23.0, 7.2, 8.2, 6.0],
    [-12.5, 22.6, 6.4, 6.4, 5.6],
    [-4.2, 23.4, 5.8, 9.6, 6.2],
    [4.5, 22.8, 6.8, 7.2, 5.6],
    [14.0, 23.6, 6.2, 10.4, 6.4],
    [23.5, 22.8, 7.0, 6.8, 5.8],
    [33.2, 23.2, 6.4, 8.8, 6.0],
    [42.5, 22.6, 6.6, 7.4, 5.6],
  ];
  southBlocks.forEach(([bx, bz, w, h, d], idx) => {
    if (feat === 'beach' && idx >= 1 && idx <= 5) return;
    if (feat === 'park' && (idx === 3 || idx === 4)) return;
    const [wh, ah] = pal[idx % pal.length];
    createCityBuilding(bx, bz, w, h, d, wh, ah, -1);
  });

  // North Backdrop Skyline behind restaurant
  const northBlocks: Array<[number, number, number, number, number]> = [
    [-19.5, -15.5, 7.4, 9.5, 6.2],
    [-9.0, -16.2, 6.8, 11.2, 6.4],
    [0.8, -15.6, 7.6, 8.4, 5.8],
    [11.0, -16.4, 6.8, 12.0, 6.6],
    [21.0, -15.5, 7.2, 9.2, 6.0],
    [31.5, -16.0, 6.8, 10.6, 6.2],
    [41.5, -15.5, 7.0, 8.5, 5.8],
  ];
  northBlocks.forEach(([bx, bz, w, h, d], idx) => {
    const [wh, ah] = pal[(idx + 1) % pal.length];
    createCityBuilding(bx, bz, w, h, d, wh, ah, 1);
  });

  // Flanking East & West City Blocks
  createCityBuilding(-20.5, -1.5, 6.2, 7.2, 11.0, pal[0][0], pal[0][1], 1);
  createCityBuilding(41.0, -1.2, 6.4, 7.6, 11.2, pal[2][0], pal[2][1], 1);

  // 6. Detailed Composite Passing Street Vehicles (Sedan, SUV, Sports, Delivery Van)
  type VehicleKind = 'sedan' | 'suv' | 'sports' | 'van';
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x171717, roughness: 0.88 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xe5e7eb, roughness: 0.22, metalness: 0.88 });
  const bumperMat = new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.45, metalness: 0.35 });
  const carGlassMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.1, metalness: 0.55 });
  const carWheelGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.19, 12);
  carWheelGeo.rotateX(Math.PI / 2);

  const createCityCar = (
    kind: VehicleKind,
    colorHex: number,
    laneZ: number,
    dir: 1 | -1,
    speed: number,
    startX: number
  ): CityCarRig => {
    const cGroup = new THREE.Group();
    const bodyMat = new THREE.MeshStandardMaterial({
      color: colorHex,
      roughness: kind === 'sports' ? 0.18 : 0.28,
      metalness: kind === 'sports' ? 0.45 : 0.24,
    });

    const length = kind === 'van' ? 2.95 : kind === 'suv' ? 2.72 : 2.6;
    const width = kind === 'sports' ? 1.32 : 1.24;
    const chassisH = kind === 'sports' ? 0.42 : kind === 'van' ? 0.52 : 0.5;
    const chassisY = kind === 'sports' ? 0.42 : 0.5;

    const chassis = new THREE.Mesh(new THREE.BoxGeometry(length, chassisH, width), bodyMat);
    chassis.position.y = chassisY;
    chassis.castShadow = true;
    cGroup.add(chassis);

    // Front & Rear bumpers + grille
    const frontBumper = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.2, width + 0.06), bumperMat);
    frontBumper.position.set(length * 0.5 + 0.03, 0.34, 0);
    cGroup.add(frontBumper);
    const rearBumper = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.2, width + 0.06), bumperMat);
    rearBumper.position.set(-length * 0.5 - 0.02, 0.34, 0);
    cGroup.add(rearBumper);

    if (kind === 'van') {
      const cargo = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.85, width - 0.04), bodyMat);
      cargo.position.set(-0.42, 1.15, 0);
      cargo.castShadow = true;
      cGroup.add(cargo);
      const stripe = new THREE.Mesh(
        new THREE.BoxGeometry(1.94, 0.16, width - 0.01),
        new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4 })
      );
      stripe.position.set(-0.42, 1.05, 0);
      cGroup.add(stripe);
      const cab = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.65, width - 0.08), carGlassMat);
      cab.position.set(0.86, 1.02, 0);
      cGroup.add(cab);
    } else if (kind === 'sports') {
      const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.34, width - 0.14), carGlassMat);
      cabin.position.set(-0.1, 0.78, 0);
      cGroup.add(cabin);
      const roof = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.06, width - 0.18), bodyMat);
      roof.position.set(-0.14, 0.96, 0);
      cGroup.add(roof);
      const spoiler = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.06, width - 0.06), bumperMat);
      spoiler.position.set(-1.12, 0.78, 0);
      cGroup.add(spoiler);
      const hoodStripe = new THREE.Mesh(
        new THREE.BoxGeometry(1.0, 0.02, 0.28),
        new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 })
      );
      hoodStripe.position.set(0.72, 0.64, 0);
      cGroup.add(hoodStripe);
    } else if (kind === 'suv') {
      const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.52, width - 0.1), bodyMat);
      cabin.position.set(-0.28, 1.0, 0);
      cabin.castShadow = true;
      cGroup.add(cabin);
      const glass = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.36, width - 0.14), carGlassMat);
      glass.position.set(-0.26, 0.98, 0);
      cGroup.add(glass);
      [-0.4, 0.4].forEach((rz) => {
        const rack = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.06, 0.06), rimMat);
        rack.position.set(-0.3, 1.3, rz);
        cGroup.add(rack);
      });
    } else {
      const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.46, width - 0.12), bodyMat);
      cabin.position.set(-0.12, 0.96, 0);
      cabin.castShadow = true;
      cGroup.add(cabin);
      const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.34, width - 0.18), carGlassMat);
      windshield.position.set(-0.12, 0.95, 0);
      cGroup.add(windshield);
      [-0.58, 0.58].forEach((mz) => {
        const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 0.14), bodyMat);
        mirror.position.set(0.32, 0.78, mz);
        cGroup.add(mirror);
      });
    }

    const wheelMeshes: THREE.Mesh[] = [];
    const wxOffset = kind === 'van' ? 0.9 : 0.78;
    const wzOffset = width * 0.5;
    [
      [-wxOffset, wzOffset],
      [wxOffset, wzOffset],
      [-wxOffset, -wzOffset],
      [wxOffset, -wzOffset],
    ].forEach(([wx, wz]) => {
      const w = new THREE.Mesh(carWheelGeo, tireMat);
      w.position.set(wx, 0.28, wz);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.21, 8), rimMat);
      hub.rotation.x = Math.PI / 2;
      w.add(hub);
      cGroup.add(w);
      wheelMeshes.push(w);
    });

    // Headlights (+X front) & Taillights (-X rear)
    const halfLen = length * 0.5;
    [-0.4, 0.4].forEach((lz) => {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.15, 0.22), carHeadlightMat);
      hl.position.set(halfLen + 0.01, chassisY + 0.02, lz);
      cGroup.add(hl);

      const beam = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 1.45), nightPoolMat);
      beam.rotation.x = -Math.PI / 2;
      beam.position.set(halfLen + 1.4, 0.05, lz * 0.65);
      beam.renderOrder = 1;
      cGroup.add(beam);

      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.14, 0.24), carTaillightMat);
      tl.position.set(-halfLen - 0.01, chassisY + 0.02, lz);
      cGroup.add(tl);
    });

    addContactShadow(cGroup, textures, 1.48, 0.75, 0.03);
    cGroup.position.set(startX, 0, laneZ);
    cGroup.rotation.y = dir === 1 ? 0 : Math.PI;
    env.add(cGroup);

    return { group: cGroup, wheelMeshes, laneZ, dir, speed, xPos: startX };
  };

  const isLuxTraffic = feat === 'luxury' || feat === 'skyline' || feat === 'neon';
  const cars: CityCarRig[] = [
    createCityCar(isLuxTraffic ? 'sports' : 'sedan', 0xfacc15, 13.7, 1, 7.3, -32),
    createCityCar('suv', 0x38bdf8, 13.7, 1, 6.4, 14),
    createCityCar('sports', 0xef4444, 10.45, -1, 7.6, 44),
    createCityCar('van', 0xf97316, 10.45, -1, 6.0, -6),
    createCityCar(isLuxTraffic ? 'sports' : 'sedan', 0xf8fafc, 13.7, 1, 7.4, 48),
  ];

  // 7. Walking Pedestrians on South & Outer Sidewalks
  const pedColors = [0x2563eb, 0xd97706, 0x16a34a, 0xdb2777, 0x7c3aed, 0x0891b2];
  const pedestrians: CityPedestrianRig[] = [
    { side: 16.4, dir: 1 as const, speed: 1.55, x: -24 },
    { side: 17.8, dir: -1 as const, speed: 1.4, x: 18 },
    { side: 16.6, dir: 1 as const, speed: 1.7, x: 4 },
    { side: 17.6, dir: -1 as const, speed: 1.5, x: 36 },
    { side: 16.3, dir: 1 as const, speed: 1.35, x: -8 },
    { side: 17.5, dir: -1 as const, speed: 1.65, x: -18 },
  ].map((cfg, i) => {
    const rig = createCharacter('customer', pedColors[i % pedColors.length], textures);
    if (rig.moodSprite) rig.moodSprite.visible = false;
    rig.group.position.set(cfg.x, 0, cfg.side);
    env.add(rig.group);
    return {
      rig,
      sidewalkZ: cfg.side,
      dir: cfg.dir,
      speed: cfg.speed,
      xPos: cfg.x,
      walkPhase: Math.random() * Math.PI * 2,
    };
  });

  return {
    env,
    eastWall1Group,
    eastWing1Group,
    eastWall2Group,
    eastWing2Group,
    interiorLampMat,
    signMat,
    streetLampBulbMat,
    buildingWindowMat,
    neonAccentMat,
    carHeadlightMat,
    carTaillightMat,
    nightPoolMat,
    interiorLightMain,
    interiorLightWing1,
    interiorLightWing2,
    cars,
    pedestrians,
  };
}

export function createBrickOven(
  textures: ProceduralTextures,
  isSoftwareGl: boolean,
  tier: 1 | 2 | 3 = 1
): OvenRig {
  const group = new THREE.Group();

  const stoneMat = new THREE.MeshStandardMaterial({ color: 0xa89f91, roughness: 0.85, metalness: 0.02 });
  const brickColor = tier === 3 ? 0xfbbf24 : tier === 2 ? 0xfde68a : 0xffffff;
  const brickMat = new THREE.MeshStandardMaterial({
    map: textures.brickOven,
    color: brickColor,
    roughness: 0.75,
    metalness: tier > 1 ? 0.14 : 0.02,
  });
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x262626, roughness: 0.32, metalness: 0.84 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.25, metalness: 0.8 });

  const base = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.85, 1.6), stoneMat);
  base.position.y = 0.44;
  base.castShadow = true;
  base.receiveShadow = true;
  group.add(base);

  const dome = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.88, 1.0, 14), brickMat);
  dome.position.y = 1.35;
  dome.castShadow = true;
  group.add(dome);

  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.75, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), brickMat);
  cap.position.y = 1.85;
  cap.castShadow = true;
  group.add(cap);

  const chimney = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 1.0, 10), ironMat);
  chimney.position.set(0, 2.5, -0.2);
  chimney.castShadow = true;
  group.add(chimney);

  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.1, 10), brassMat);
  collar.position.set(0, 2.95, -0.2);
  group.add(collar);

  const mouthFrame = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.6, 0.24), ironMat);
  mouthFrame.position.set(0, 1.15, 0.78);
  group.add(mouthFrame);

  const flameMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.66, 0.42, 0.12),
    new THREE.MeshStandardMaterial({
      color: 0xff6b00,
      emissive: 0xff5500,
      emissiveIntensity: 1.8,
      roughness: 0.4,
    })
  );
  flameMesh.position.set(0, 1.12, 0.86);
  group.add(flameMesh);

  const shelf = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.08, 0.54), stoneMat);
  shelf.position.set(0, 0.88, 0.98);
  group.add(shelf);

  const pizzaPreview = createPizzaMesh(false, textures, false);
  pizzaPreview.scale.setScalar(0.85);
  pizzaPreview.position.set(0, 0.93, 1.0);
  pizzaPreview.visible = false;
  group.add(pizzaPreview);

  const burnedPreview = createPizzaMesh(false, textures, true);
  burnedPreview.scale.setScalar(0.85);
  burnedPreview.position.set(0, 0.93, 1.0);
  burnedPreview.visible = false;
  group.add(burnedPreview);

  const cookPadRing = new THREE.Mesh(
    new THREE.RingGeometry(0.75, 0.92, 24),
    new THREE.MeshBasicMaterial({ color: 0xf97316, side: THREE.DoubleSide })
  );
  cookPadRing.rotation.x = -Math.PI / 2;
  cookPadRing.position.set(0, 0.072, 1.95);
  group.add(cookPadRing);

  const ringCanvas = document.createElement('canvas');
  ringCanvas.width = 128;
  ringCanvas.height = 128;
  redrawOvenRingCanvas(ringCanvas, 0, 'idle');
  const ringTexture = new THREE.CanvasTexture(ringCanvas);
  ringTexture.colorSpace = THREE.SRGBColorSpace;
  const ringSprite = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: ringTexture, transparent: true, depthTest: false })
  );
  ringSprite.position.set(0, 3.1, 0.45);
  ringSprite.scale.set(1.15, 1.15, 1);
  ringSprite.renderOrder = 10;
  group.add(ringSprite);

  let glowLight: THREE.PointLight | undefined;
  if (!isSoftwareGl && tier === 1) {
    glowLight = new THREE.PointLight(0xff7b29, 2.0, 7.0, 2);
    glowLight.position.set(0, 1.25, 1.35);
    group.add(glowLight);
  }

  addContactShadow(group, textures, 1.05, 0.95, 0.04);

  return { group, flameMesh, glowLight, pizzaPreview, burnedPreview, ringSprite, ringCanvas, ringTexture, cookPadRing };
}

export function createDiningTable(textures: ProceduralTextures, isVip = false): THREE.Group {
  const group = new THREE.Group();

  const legMat = new THREE.MeshStandardMaterial({
    color: isVip ? 0xd97706 : 0x374151,
    roughness: isVip ? 0.22 : 0.45,
    metalness: isVip ? 0.88 : 0.6,
  });

  const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 0.06, 12), legMat);
  foot.position.y = 0.05;
  group.add(foot);

  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.72, 10), legMat);
  stem.position.y = 0.42;
  stem.castShadow = true;
  group.add(stem);

  const topMat = isVip
    ? new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.26, metalness: 0.18 })
    : new THREE.MeshStandardMaterial({ map: textures.gingham, roughness: 0.68, metalness: 0.0 });
  const tabletop = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, 0.09, 16), topMat);
  tabletop.position.y = 0.82;
  tabletop.castShadow = true;
  tabletop.receiveShadow = true;
  group.add(tabletop);

  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(0.72, 0.035, 8, 24),
    isVip ? legMat : new THREE.MeshStandardMaterial({ map: textures.woodGrain, roughness: 0.55 })
  );
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.81;
  group.add(rim);

  const chairMat = new THREE.MeshStandardMaterial({
    color: isVip ? 0x991b1b : 0x8c552d,
    roughness: 0.58,
  });
  [-0.88, 0.88].forEach((cx, idx) => {
    const chair = new THREE.Group();
    chair.position.set(cx, 0, 0);
    chair.rotation.y = idx === 0 ? Math.PI / 2 : -Math.PI / 2;

    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.07, 0.42), chairMat);
    seat.position.y = 0.46;
    seat.castShadow = true;
    chair.add(seat);

    const back = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.48, 0.07), chairMat);
    back.position.set(0, 0.72, -0.175);
    back.castShadow = true;
    chair.add(back);

    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.44, 8), legMat);
    leg.position.y = 0.22;
    chair.add(leg);

    group.add(chair);
  });

  const tablePizza = createPizzaMesh(false, textures, false);
  tablePizza.scale.setScalar(0.84);
  tablePizza.position.set(0, 0.865, 0);
  tablePizza.visible = false;
  tablePizza.name = 'tablePizza';
  group.add(tablePizza);

  const dirtyPlates = createDirtyPlateMesh();
  dirtyPlates.position.set(0, 0.865, 0);
  dirtyPlates.visible = false;
  dirtyPlates.name = 'dirtyPlates';
  group.add(dirtyPlates);

  const dirtySprite = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: textures.emojiSprites.dirty, transparent: true, depthTest: false })
  );
  dirtySprite.position.set(0, 1.55, 0);
  dirtySprite.scale.set(0.75, 0.75, 1);
  dirtySprite.visible = false;
  dirtySprite.name = 'dirtySprite';
  dirtySprite.renderOrder = 9;
  group.add(dirtySprite);

  addContactShadow(group, textures, 1.2, 0.95, 0.04);
  return group;
}

export function createDeliveryZone(textures: ProceduralTextures): { zone: THREE.Group; scooter: ScooterRig } {
  const zone = new THREE.Group();

  // Pickup window & counter on East outer wall (x = 30.15, z = 5.0)
  const counter = new THREE.Mesh(
    new THREE.BoxGeometry(0.85, 1.0, 2.0),
    new THREE.MeshStandardMaterial({ map: textures.woodGrain, roughness: 0.55 })
  );
  counter.position.set(30.15, 0.5, 5.0);
  counter.castShadow = true;
  zone.add(counter);

  const awning = new THREE.Mesh(
    new THREE.BoxGeometry(1.35, 0.12, 2.2),
    new THREE.MeshStandardMaterial({ map: textures.awningStripe, roughness: 0.55 })
  );
  awning.position.set(30.65, 2.15, 5.0);
  awning.rotation.z = -0.28;
  awning.castShadow = true;
  zone.add(awning);

  // Parking bay pad markings outside at (31.4, 0, 5.2)
  const bayMat = new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide });
  const bayPad = new THREE.Mesh(new THREE.RingGeometry(0.95, 1.12, 24), bayMat);
  bayPad.rotation.x = -Math.PI / 2;
  bayPad.position.set(31.4, 0.03, 5.2);
  zone.add(bayPad);

  // Detailed Multi-Part 3D Delivery Scooter
  const scooterGroup = new THREE.Group();
  const redPaint = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.24, metalness: 0.35 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe5e7eb, roughness: 0.16, metalness: 0.92 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x171717, roughness: 0.88, metalness: 0.05 });
  const seatMat = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.72 });
  const lampMat = new THREE.MeshStandardMaterial({
    color: 0xfef9c3,
    emissive: 0xfef08a,
    emissiveIntensity: 1.2,
    roughness: 0.2,
  });

  const wheelGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.15, 16);
  wheelGeo.rotateZ(Math.PI / 2);
  const hubGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.17, 12);
  hubGeo.rotateZ(Math.PI / 2);

  const wheelFront = new THREE.Mesh(wheelGeo, tireMat);
  wheelFront.position.set(0, 0.24, 0.62);
  wheelFront.castShadow = true;
  const frontHub = new THREE.Mesh(hubGeo, chromeMat);
  wheelFront.add(frontHub);
  scooterGroup.add(wheelFront);

  const wheelRear = new THREE.Mesh(wheelGeo, tireMat);
  wheelRear.position.set(0, 0.24, -0.5);
  wheelRear.castShadow = true;
  const rearHub = new THREE.Mesh(hubGeo, chromeMat);
  wheelRear.add(rearHub);
  scooterGroup.add(wheelRear);

  // Floorboard & curved rear body
  const floorboard = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.12, 0.9), redPaint);
  floorboard.position.set(0, 0.32, 0.08);
  floorboard.castShadow = true;
  scooterGroup.add(floorboard);

  const rearBody = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.34, 0.64), redPaint);
  rearBody.position.set(0, 0.46, -0.34);
  rearBody.castShadow = true;
  scooterGroup.add(rearBody);

  // Front mudguard + leg shield
  const mudguard = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.12, 0.38), redPaint);
  mudguard.position.set(0, 0.46, 0.62);
  scooterGroup.add(mudguard);

  const frontShield = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.72, 0.16), redPaint);
  frontShield.position.set(0, 0.72, 0.5);
  frontShield.rotation.x = -0.18;
  frontShield.castShadow = true;
  scooterGroup.add(frontShield);

  // Headlight + handlebar + windshield
  const headlight = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.1, 12), lampMat);
  headlight.rotation.x = Math.PI / 2;
  headlight.position.set(0, 1.04, 0.56);
  scooterGroup.add(headlight);

  const handlebar = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.64, 8), chromeMat);
  handlebar.rotation.z = Math.PI / 2;
  handlebar.position.set(0, 1.08, 0.45);
  scooterGroup.add(handlebar);

  const windshield = new THREE.Mesh(
    new THREE.BoxGeometry(0.38, 0.32, 0.03),
    new THREE.MeshStandardMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.45, roughness: 0.1 })
  );
  windshield.position.set(0, 1.24, 0.48);
  windshield.rotation.x = -0.22;
  scooterGroup.add(windshield);

  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.14, 0.54), seatMat);
  seat.position.set(0, 0.66, -0.14);
  seat.castShadow = true;
  scooterGroup.add(seat);

  const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.055, 0.52, 8), chromeMat);
  exhaust.rotation.x = Math.PI / 2;
  exhaust.position.set(0.24, 0.28, -0.45);
  scooterGroup.add(exhaust);

  // Branded Rear Delivery Box
  const deliveryBox = new THREE.Group();
  deliveryBox.position.set(0, 0.88, -0.58);

  const rack = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.05, 0.42), chromeMat);
  rack.position.y = -0.2;
  deliveryBox.add(rack);

  const boxHull = new THREE.Mesh(
    new THREE.BoxGeometry(0.54, 0.46, 0.54),
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.38, metalness: 0.12 })
  );
  boxHull.castShadow = true;
  deliveryBox.add(boxHull);

  const boxLid = new THREE.Mesh(
    new THREE.BoxGeometry(0.58, 0.07, 0.58),
    new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.4 })
  );
  boxLid.position.y = 0.24;
  deliveryBox.add(boxLid);

  const boxBadge = new THREE.Mesh(
    new THREE.PlaneGeometry(0.34, 0.34),
    new THREE.MeshStandardMaterial({ map: textures.pizzaBoxTop, roughness: 0.6 })
  );
  boxBadge.position.set(0, 0, -0.275);
  boxBadge.rotation.y = Math.PI;
  deliveryBox.add(boxBadge);

  scooterGroup.add(deliveryBox);

  addContactShadow(scooterGroup, textures, 0.58, 1.02, 0.02);
  scooterGroup.position.set(31.4, 0, 5.2);

  return {
    zone,
    scooter: { group: scooterGroup, wheelFront, wheelRear, deliveryBox },
  };
}

export type CharacterRole =
  | 'player'
  | 'chef'
  | 'waiter'
  | 'dishCleaner'
  | 'janitor'
  | 'guard'
  | 'collector'
  | 'customer'
  | 'vip'
  | 'thief';

export function createCharacter(
  role: CharacterRole,
  shirtColor: number,
  textures: ProceduralTextures
): CharacterRig {
  const group = new THREE.Group();
  const bodyGroup = new THREE.Group();
  group.add(bodyGroup);

  const scale = role === 'player' ? 1.12 : role === 'vip' ? 1.08 : role === 'guard' ? 1.06 : 1.0;
  bodyGroup.scale.setScalar(scale);

  const skinPalette = [0xf5cfb0, 0xe8b892, 0xf7d7bd, 0xd49b72];
  const skinColor = role === 'vip' ? 0xf3c89a : skinPalette[Math.abs(shirtColor) % skinPalette.length];
  const skinMat = new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.62 });
  const shirtMat = new THREE.MeshStandardMaterial({
    color: shirtColor,
    roughness: role === 'vip' || role === 'collector' ? 0.28 : 0.62,
    metalness: role === 'vip' ? 0.72 : role === 'collector' ? 0.3 : 0.04,
  });
  const pantsMat = new THREE.MeshStandardMaterial({
    color:
      role === 'vip'
        ? 0xb45309
        : role === 'waiter' || role === 'thief'
          ? 0x09090b
          : role === 'guard'
            ? 0x0f172a
            : 0x1e293b,
    roughness: role === 'vip' ? 0.3 : 0.75,
    metalness: role === 'vip' ? 0.6 : 0.0,
  });
  const shoeMat = new THREE.MeshStandardMaterial({
    color: role === 'vip' ? 0x451a03 : role === 'customer' ? 0xf8fafc : 0x111827,
    roughness: 0.52,
  });

  // Tapered legs + rounded shoes
  const legGeo = new THREE.CylinderGeometry(0.068, 0.056, 0.32, 8);
  legGeo.translate(0, -0.16, 0);
  const shoeGeo = new THREE.BoxGeometry(0.11, 0.075, 0.17);
  const leftLeg = new THREE.Mesh(legGeo, pantsMat);
  leftLeg.position.set(-0.095, 0.38, 0);
  leftLeg.castShadow = true;
  const leftShoe = new THREE.Mesh(shoeGeo, shoeMat);
  leftShoe.position.set(0, -0.34, 0.03);
  leftLeg.add(leftShoe);
  bodyGroup.add(leftLeg);

  const rightLeg = new THREE.Mesh(legGeo, pantsMat);
  rightLeg.position.set(0.095, 0.38, 0);
  rightLeg.castShadow = true;
  const rightShoe = new THREE.Mesh(shoeGeo, shoeMat);
  rightShoe.position.set(0, -0.34, 0.03);
  rightLeg.add(rightShoe);
  bodyGroup.add(rightLeg);

  // Sculpted tapered torso + neckline collar
  const torsoGeo = new THREE.CylinderGeometry(0.21, 0.17, 0.45, 10);
  torsoGeo.scale(1.12, 1, 0.7);
  const torso = new THREE.Mesh(torsoGeo, shirtMat);
  torso.position.y = 0.62;
  torso.castShadow = true;
  bodyGroup.add(torso);

  const collar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.12, 0.14, 0.06, 8),
    new THREE.MeshStandardMaterial({
      color: role === 'thief' ? 0x18181b : 0xffffff,
      roughness: 0.65,
    })
  );
  collar.position.y = 0.85;
  bodyGroup.add(collar);

  // Role-specific aprons, sashes, pockets, or vests
  if (role === 'player' || role === 'chef' || role === 'waiter' || role === 'dishCleaner' || role === 'janitor') {
    const apronColor =
      role === 'dishCleaner'
        ? 0xbae6fd
        : role === 'janitor'
          ? 0xbbf7d0
          : role === 'waiter'
            ? 0x111827
            : 0xffffff;
    const apronMat = new THREE.MeshStandardMaterial({ color: apronColor, roughness: 0.76 });
    const apron = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.4, 0.04), apronMat);
    apron.position.set(0, 0.56, 0.14);
    bodyGroup.add(apron);

    const pocket = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.11, 0.025),
      new THREE.MeshStandardMaterial({ color: role === 'player' ? 0xdc2626 : 0xe2e8f0, roughness: 0.7 })
    );
    pocket.position.set(0, 0.48, 0.165);
    bodyGroup.add(pocket);
  }

  // Articulated cylindrical arms + hands
  const armGeo = new THREE.CylinderGeometry(0.056, 0.048, 0.34, 8);
  armGeo.translate(0, -0.15, 0);
  const handGeo = new THREE.SphereGeometry(0.054, 8, 6);
  const handMat = role === 'dishCleaner' ? new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.45 }) : skinMat;

  const leftArm = new THREE.Mesh(armGeo, shirtMat);
  leftArm.position.set(-0.27, 0.8, 0);
  leftArm.castShadow = true;
  const leftHand = new THREE.Mesh(handGeo, handMat);
  leftHand.position.y = -0.34;
  leftArm.add(leftHand);
  bodyGroup.add(leftArm);

  const rightArm = new THREE.Mesh(armGeo, shirtMat);
  rightArm.position.set(0.27, 0.8, 0);
  rightArm.castShadow = true;
  const rightHand = new THREE.Mesh(handGeo, handMat);
  rightHand.position.y = -0.34;
  rightArm.add(rightHand);
  bodyGroup.add(rightArm);

  // Rounded low-poly head + nose + eyes + eyebrows
  const head = new THREE.Mesh(new THREE.DodecahedronGeometry(0.19, 1), skinMat);
  head.scale.set(0.95, 1.02, 0.94);
  head.position.y = 1.05;
  head.castShadow = true;
  bodyGroup.add(head);

  const nose = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.045, 0.05), skinMat);
  nose.position.set(0, 1.04, 0.185);
  bodyGroup.add(nose);

  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.25 });
  [-0.068, 0.068].forEach((ex) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.028, 6, 6), eyeMat);
    eye.position.set(ex, 1.07, 0.168);
    bodyGroup.add(eye);
  });

  let crown: THREE.Mesh | undefined;
  let vipAura: THREE.Mesh | undefined;
  let broomPivot: THREE.Group | undefined;

  if (role === 'player') {
    const redMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.5 });
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xfffbeb, roughness: 0.68 });
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.185, 0.175, 0.12, 12), redMat);
    cap.position.y = 1.24;
    bodyGroup.add(cap);
    const puff = new THREE.Mesh(new THREE.SphereGeometry(0.21, 10, 8), whiteMat);
    puff.position.y = 1.37;
    bodyGroup.add(puff);
    const neckerchief = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.09, 0.16), redMat);
    neckerchief.position.set(0, 0.82, 0.06);
    bodyGroup.add(neckerchief);
    const mustache = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.04, 0.04),
      new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.8 })
    );
    mustache.position.set(0, 0.99, 0.175);
    bodyGroup.add(mustache);

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.44, 0.54, 24),
      new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.075;
    group.add(ring);
  } else if (role === 'chef') {
    const whiteHatMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.7 });
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.175, 0.175, 0.24, 12), whiteHatMat);
    band.position.y = 1.3;
    bodyGroup.add(band);
    const puff = new THREE.Mesh(new THREE.SphereGeometry(0.23, 10, 8), whiteHatMat);
    puff.position.y = 1.48;
    bodyGroup.add(puff);
    const scarf = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 0.08, 0.15),
      new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.55 })
    );
    scarf.position.set(0, 0.82, 0.06);
    bodyGroup.add(scarf);
  } else if (role === 'waiter') {
    const bowtie = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.07, 0.05),
      new THREE.MeshStandardMaterial({ color: 0x09090b, roughness: 0.5 })
    );
    bowtie.position.set(0, 0.83, 0.15);
    bodyGroup.add(bowtie);
    const hair = new THREE.Mesh(
      new THREE.SphereGeometry(0.19, 10, 8),
      new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.65 })
    );
    hair.scale.set(1.0, 0.65, 1.0);
    hair.position.set(0, 1.18, -0.02);
    bodyGroup.add(hair);
  } else if (role === 'dishCleaner') {
    const cap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.18, 0.1, 10),
      new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.5 })
    );
    cap.position.y = 1.22;
    bodyGroup.add(cap);
    const visor = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.035, 0.14),
      new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.5 })
    );
    visor.position.set(0, 1.18, 0.18);
    bodyGroup.add(visor);
  } else if (role === 'janitor') {
    const cap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.18, 0.1, 10),
      new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.5 })
    );
    cap.position.y = 1.22;
    bodyGroup.add(cap);

    broomPivot = new THREE.Group();
    broomPivot.position.set(0.02, -0.28, 0.12);
    broomPivot.rotation.x = 0.45;
    const stick = new THREE.Mesh(
      new THREE.CylinderGeometry(0.025, 0.025, 0.95, 8),
      new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.75 })
    );
    stick.position.y = -0.15;
    broomPivot.add(stick);
    const broomHead = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.14, 0.09),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.85 })
    );
    broomHead.position.y = -0.62;
    broomPivot.add(broomHead);
    rightArm.add(broomPivot);
  } else if (role === 'guard') {
    const capMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.42 });
    const badgeMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.18, metalness: 0.9 });
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.175, 0.13, 10), capMat);
    cap.position.y = 1.24;
    bodyGroup.add(cap);
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.04, 0.16), capMat);
    visor.position.set(0, 1.19, 0.2);
    bodyGroup.add(visor);
    const hatBadge = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.04), badgeMat);
    hatBadge.position.set(0, 1.25, 0.18);
    bodyGroup.add(hatBadge);
    const chestBadge = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.11, 0.03), badgeMat);
    chestBadge.position.set(0.11, 0.72, 0.15);
    bodyGroup.add(chestBadge);
    const shades = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.06, 0.05), capMat);
    shades.position.set(0, 1.07, 0.17);
    bodyGroup.add(shades);
    const belt = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, 0.28), capMat);
    belt.position.y = 0.41;
    bodyGroup.add(belt);
  } else if (role === 'thief') {
    const maskMat = new THREE.MeshStandardMaterial({ color: 0x09090b, roughness: 0.65 });
    const beanie = new THREE.Mesh(new THREE.SphereGeometry(0.19, 10, 8), maskMat);
    beanie.scale.set(1, 0.85, 1);
    beanie.position.y = 1.18;
    bodyGroup.add(beanie);
    const eyeMask = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.08, 0.06), maskMat);
    eyeMask.position.set(0, 1.07, 0.16);
    bodyGroup.add(eyeMask);
    const lootBag = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.22, 0),
      new THREE.MeshStandardMaterial({ color: 0x3f3f46, roughness: 0.8 })
    );
    lootBag.position.set(0, 0.62, -0.22);
    bodyGroup.add(lootBag);
  } else if (role === 'collector') {
    const cap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.18, 0.11, 10),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.3, metalness: 0.45 })
    );
    cap.position.y = 1.22;
    bodyGroup.add(cap);
    const pouch = new THREE.Mesh(
      new THREE.BoxGeometry(0.44, 0.11, 0.29),
      new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.65 })
    );
    pouch.position.y = 0.44;
    bodyGroup.add(pouch);
  } else if (role === 'vip') {
    const sash = new THREE.Mesh(
      new THREE.BoxGeometry(0.1, 0.46, 0.28),
      new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.4 })
    );
    sash.position.set(0, 0.62, 0.01);
    sash.rotation.z = 0.42;
    bodyGroup.add(sash);
    crown = new THREE.Mesh(
      new THREE.CylinderGeometry(0.2, 0.16, 0.18, 6),
      new THREE.MeshStandardMaterial({
        color: 0xfde047,
        emissive: 0xd97706,
        emissiveIntensity: 0.55,
        roughness: 0.15,
        metalness: 0.92,
      })
    );
    crown.position.y = 1.35;
    bodyGroup.add(crown);

    vipAura = new THREE.Mesh(
      new THREE.RingGeometry(0.46, 0.64, 24),
      new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.85, side: THREE.DoubleSide })
    );
    vipAura.rotation.x = -Math.PI / 2;
    vipAura.position.y = 0.08;
    group.add(vipAura);
  } else {
    const hairColors = [0x3b2f2f, 0x7c2d12, 0xd97706, 0x1e293b];
    const hColor = hairColors[shirtColor % hairColors.length];
    const hairMat = new THREE.MeshStandardMaterial({ color: hColor, roughness: 0.8 });
    const hairStyle = Math.abs(shirtColor) % 3;
    const crownHair = new THREE.Mesh(new THREE.SphereGeometry(0.195, 10, 8), hairMat);
    crownHair.scale.set(1.0, 0.72, 1.0);
    crownHair.position.set(0, 1.16, -0.02);
    bodyGroup.add(crownHair);
    if (hairStyle === 1) {
      const bun = new THREE.Mesh(new THREE.SphereGeometry(0.095, 8, 6), hairMat);
      bun.position.set(0, 1.24, -0.17);
      bodyGroup.add(bun);
    } else if (hairStyle === 2) {
      const visor = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.035, 0.14), hairMat);
      visor.position.set(0, 1.16, 0.17);
      bodyGroup.add(visor);
    }
  }

  const carryStackAnchor = new THREE.Group();
  carryStackAnchor.position.set(0, 0.68, 0.36);
  bodyGroup.add(carryStackAnchor);

  let moodSprite: THREE.Sprite | undefined;
  let patienceGroup: THREE.Group | undefined;
  let patienceFill: THREE.Mesh | undefined;

  if (role === 'customer' || role === 'vip' || role === 'thief') {
    const initialSprite = role === 'thief' ? 'thiefSneak' : role === 'vip' ? 'vipCrown' : 'pizza';
    moodSprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: textures.emojiSprites[initialSprite],
        transparent: true,
        depthTest: false,
      })
    );
    moodSprite.position.set(0, 1.98, 0);
    moodSprite.scale.set(
      role === 'vip' || role === 'thief' ? 0.96 : 0.84,
      role === 'vip' || role === 'thief' ? 0.96 : 0.84,
      1
    );
    moodSprite.visible = role === 'vip' || role === 'thief';
    moodSprite.renderOrder = 11;
    group.add(moodSprite);

    if (role !== 'thief') {
      patienceGroup = new THREE.Group();
      patienceGroup.position.set(0, 1.54, 0);
      patienceGroup.visible = false;

      const bgBar = new THREE.Mesh(
        new THREE.PlaneGeometry(0.76, 0.13),
        new THREE.MeshBasicMaterial({
          color: role === 'vip' ? 0xfacc15 : 0x1e293b,
          side: THREE.DoubleSide,
        })
      );
      patienceGroup.add(bgBar);

      const trackBar = new THREE.Mesh(
        new THREE.PlaneGeometry(0.7, 0.085),
        new THREE.MeshBasicMaterial({ color: 0x0f172a, side: THREE.DoubleSide })
      );
      trackBar.position.z = 0.004;
      patienceGroup.add(trackBar);

      const fillGeo = new THREE.PlaneGeometry(0.68, 0.075);
      fillGeo.translate(0.34, 0, 0);
      patienceFill = new THREE.Mesh(
        fillGeo,
        new THREE.MeshBasicMaterial({ color: 0x22c55e, side: THREE.DoubleSide })
      );
      patienceFill.position.set(-0.34, 0, 0.008);
      patienceGroup.add(patienceFill);

      group.add(patienceGroup);
    }
  }

  addContactShadow(group, textures, 0.34 * scale, 0.34 * scale, 0.03);

  return {
    group,
    bodyGroup,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    carryStackAnchor,
    broomPivot,
    crown,
    vipAura,
    moodSprite,
    patienceGroup,
    patienceFill,
  };
}
