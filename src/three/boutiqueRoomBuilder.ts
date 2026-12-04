import * as THREE from 'three';
import { Fragrance } from '../types/fragrance';
import { buildPerfumeBottleGroup, BuiltBottleResult } from './bottleBuilder';
import {
  createHerringboneParquetTexture,
  createHousePlaqueTexture,
  createWalnutGrainTexture,
} from './proceduralTextures';
import { LightingStudioPreset } from './lightingStudio';

const _targetBoutiqueColor = new THREE.Color();

export type BoutiquePresetKey = 'entrance' | 'left' | 'right' | 'back';

export interface BoutiqueCameraPreset {
  key: BoutiquePresetKey;
  label: string;
  position: THREE.Vector3;
  yaw: number;
  pitch: number;
}

export const BOUTIQUE_CAMERA_PRESETS: BoutiqueCameraPreset[] = [
  {
    key: 'entrance',
    label: 'Ingang',
    position: new THREE.Vector3(0, 1.56, 4.15),
    yaw: 0,
    pitch: -0.04,
  },
  {
    key: 'left',
    label: 'Linker Vitrine',
    position: new THREE.Vector3(-0.62, 1.52, 0.75),
    yaw: Math.PI * 0.44,
    pitch: -0.22,
  },
  {
    key: 'right',
    label: 'Rechter Vitrine',
    position: new THREE.Vector3(0.62, 1.52, 0.75),
    yaw: -Math.PI * 0.44,
    pitch: -0.22,
  },
  {
    key: 'back',
    label: 'Achterwand',
    position: new THREE.Vector3(0, 1.56, -2.55),
    yaw: 0,
    pitch: -0.1,
  },
];

export interface BuiltBoutiqueResult {
  group: THREE.Group;
  hitMeshes: THREE.Mesh[];
  bottleLocations: Map<string, THREE.Vector3>;
  updateSelectedBottle: (id: string | null) => void;
  updateHoveredBottle: (id: string | null) => void;
  applyLightingPreset: (
    preset: LightingStudioPreset,
    alpha: number,
    flickerMult?: number
  ) => void;
  tick: (elapsed: number) => void;
  dispose: () => void;
}

interface BuildBoutiqueOptions {
  isSoftwareGl: boolean;
  maxAnisotropy: number;
}

interface PlacementSlot {
  pos: THREE.Vector3;
  rotY: number;
  hasRiser?: boolean;
}

interface VitrineZoneSpec {
  id: string;
  vitrine: 'left' | 'right' | 'back';
  defaultTitle: string;
  matches: (houseLower: string, bottle: Fragrance) => boolean;
  slots: PlacementSlot[];
  plaquePos: THREE.Vector3;
  plaqueRotY: number;
  plaqueWidth: number;
  deckCardPos: THREE.Vector3;
  deckCardWidth: number;
}

interface CabinetBaySpec {
  id: string;
  wall: 'left' | 'right' | 'back';
  cx: number;
  cz: number;
  width: number;
  depth: number;
  rotY: number;
  defaultTitle: string;
  matches: (houseLower: string, bottle: Fragrance) => boolean;
}

function buildVitrineZoneSpecs(): VitrineZoneSpec[] {
  return [
    // --- LEFT VITRINE (x = -1.78, facing +x toward aisle) ---
    {
      id: 'lv-dior',
      vitrine: 'left',
      defaultTitle: 'Dior',
      matches: (h) => h === 'dior',
      slots: [
        { pos: new THREE.Vector3(-1.60, 0.855, 2.86), rotY: Math.PI / 2 },
        { pos: new THREE.Vector3(-1.96, 0.855, 2.52), rotY: Math.PI / 2, hasRiser: true },
        { pos: new THREE.Vector3(-1.60, 0.855, 2.18), rotY: Math.PI / 2 },
        { pos: new THREE.Vector3(-1.96, 0.855, 1.84), rotY: Math.PI / 2, hasRiser: true },
      ],
      plaquePos: new THREE.Vector3(-1.334, 0.69, 2.35),
      plaqueRotY: Math.PI / 2,
      plaqueWidth: 1.24,
      deckCardPos: new THREE.Vector3(-1.43, 0.888, 2.35),
      deckCardWidth: 0.34,
    },
    {
      id: 'lv-jpg',
      vitrine: 'left',
      defaultTitle: 'Jean Paul Gaultier',
      matches: (h) => h.includes('jean paul gaultier'),
      slots: [
        { pos: new THREE.Vector3(-1.60, 0.855, 1.32), rotY: Math.PI / 2 },
        { pos: new THREE.Vector3(-1.96, 0.855, 0.98), rotY: Math.PI / 2, hasRiser: true },
        { pos: new THREE.Vector3(-1.60, 0.855, 0.64), rotY: Math.PI / 2 },
        { pos: new THREE.Vector3(-1.96, 0.855, 0.30), rotY: Math.PI / 2, hasRiser: true },
      ],
      plaquePos: new THREE.Vector3(-1.334, 0.69, 0.81),
      plaqueRotY: Math.PI / 2,
      plaqueWidth: 1.34,
      deckCardPos: new THREE.Vector3(-1.43, 0.888, 0.81),
      deckCardWidth: 0.42,
    },
    {
      id: 'lv-chanel',
      vitrine: 'left',
      defaultTitle: 'Chanel',
      matches: (h) => h === 'chanel',
      slots: [
        { pos: new THREE.Vector3(-1.60, 0.855, -0.26), rotY: Math.PI / 2 },
        { pos: new THREE.Vector3(-1.96, 0.855, -0.66), rotY: Math.PI / 2, hasRiser: true },
        { pos: new THREE.Vector3(-1.60, 0.855, -1.06), rotY: Math.PI / 2 },
      ],
      plaquePos: new THREE.Vector3(-1.334, 0.69, -0.66),
      plaqueRotY: Math.PI / 2,
      plaqueWidth: 1.18,
      deckCardPos: new THREE.Vector3(-1.43, 0.888, -0.66),
      deckCardWidth: 0.34,
    },
    {
      id: 'lv-armani',
      vitrine: 'left',
      defaultTitle: 'Emporio Armani',
      matches: (h) => h.includes('emporio armani'),
      slots: [
        { pos: new THREE.Vector3(-1.60, 0.855, -1.66), rotY: Math.PI / 2 },
        { pos: new THREE.Vector3(-1.96, 0.855, -2.06), rotY: Math.PI / 2, hasRiser: true },
        { pos: new THREE.Vector3(-1.60, 0.855, -2.46), rotY: Math.PI / 2 },
      ],
      plaquePos: new THREE.Vector3(-1.334, 0.69, -2.06),
      plaqueRotY: Math.PI / 2,
      plaqueWidth: 1.28,
      deckCardPos: new THREE.Vector3(-1.43, 0.888, -2.06),
      deckCardWidth: 0.4,
    },

    // --- RIGHT VITRINE (x = +1.78, facing -x toward aisle) ---
    {
      id: 'rv-afnan',
      vitrine: 'right',
      defaultTitle: 'Afnan',
      matches: (h) => h === 'afnan',
      slots: [
        { pos: new THREE.Vector3(1.60, 0.855, 2.90), rotY: -Math.PI / 2 },
        { pos: new THREE.Vector3(1.96, 0.855, 2.52), rotY: -Math.PI / 2, hasRiser: true },
        { pos: new THREE.Vector3(1.60, 0.855, 2.14), rotY: -Math.PI / 2 },
        { pos: new THREE.Vector3(1.96, 0.855, 1.76), rotY: -Math.PI / 2, hasRiser: true },
        { pos: new THREE.Vector3(1.60, 0.855, 1.38), rotY: -Math.PI / 2 },
        { pos: new THREE.Vector3(1.96, 0.855, 1.00), rotY: -Math.PI / 2, hasRiser: true },
        { pos: new THREE.Vector3(1.60, 0.855, 0.62), rotY: -Math.PI / 2 },
      ],
      plaquePos: new THREE.Vector3(1.334, 0.69, 1.76),
      plaqueRotY: -Math.PI / 2,
      plaqueWidth: 1.85,
      deckCardPos: new THREE.Vector3(1.43, 0.888, 1.76),
      deckCardWidth: 0.4,
    },
    {
      id: 'rv-lattafa',
      vitrine: 'right',
      defaultTitle: 'Lattafa',
      matches: (h) => h === 'lattafa',
      slots: [
        { pos: new THREE.Vector3(1.60, 0.855, -0.25), rotY: -Math.PI / 2 },
        { pos: new THREE.Vector3(1.96, 0.855, -0.70), rotY: -Math.PI / 2, hasRiser: true },
        { pos: new THREE.Vector3(1.60, 0.855, -1.15), rotY: -Math.PI / 2 },
        { pos: new THREE.Vector3(1.96, 0.855, -1.60), rotY: -Math.PI / 2, hasRiser: true },
        { pos: new THREE.Vector3(1.60, 0.855, -2.05), rotY: -Math.PI / 2 },
        { pos: new THREE.Vector3(1.96, 0.855, -2.50), rotY: -Math.PI / 2, hasRiser: true },
      ],
      plaquePos: new THREE.Vector3(1.334, 0.69, -1.38),
      plaqueRotY: -Math.PI / 2,
      plaqueWidth: 1.85,
      deckCardPos: new THREE.Vector3(1.43, 0.888, -1.38),
      deckCardWidth: 0.4,
    },

    // --- BACK FOCAL VITRINE (z = -4.25, facing +z toward visitor) ---
    {
      id: 'bv-creed',
      vitrine: 'back',
      defaultTitle: 'Creed',
      matches: (h) => h === 'creed',
      slots: [{ pos: new THREE.Vector3(-1.62, 0.855, -4.22), rotY: 0, hasRiser: true }],
      plaquePos: new THREE.Vector3(-1.58, 0.69, -3.804),
      plaqueRotY: 0,
      plaqueWidth: 0.56,
      deckCardPos: new THREE.Vector3(-1.60, 0.888, -3.91),
      deckCardWidth: 0.28,
    },
    {
      id: 'bv-lv',
      vitrine: 'back',
      defaultTitle: 'Louis Vuitton',
      matches: (h) => h.includes('louis vuitton'),
      slots: [
        { pos: new THREE.Vector3(-1.18, 0.855, -4.16), rotY: 0 },
        { pos: new THREE.Vector3(-0.84, 0.855, -4.36), rotY: 0, hasRiser: true },
        { pos: new THREE.Vector3(-0.50, 0.855, -4.16), rotY: 0 },
      ],
      plaquePos: new THREE.Vector3(-0.84, 0.69, -3.804),
      plaqueRotY: 0,
      plaqueWidth: 0.86,
      deckCardPos: new THREE.Vector3(-0.84, 0.888, -3.91),
      deckCardWidth: 0.36,
    },
    {
      id: 'bv-xerjoff',
      vitrine: 'back',
      defaultTitle: 'Xerjoff',
      matches: (h) => h === 'xerjoff',
      slots: [
        { pos: new THREE.Vector3(-0.02, 0.855, -4.34), rotY: 0, hasRiser: true },
        { pos: new THREE.Vector3(0.34, 0.855, -4.16), rotY: 0 },
      ],
      plaquePos: new THREE.Vector3(0.16, 0.69, -3.804),
      plaqueRotY: 0,
      plaqueWidth: 0.68,
      deckCardPos: new THREE.Vector3(0.16, 0.888, -3.91),
      deckCardWidth: 0.3,
    },
    {
      id: 'bv-pdm',
      vitrine: 'back',
      defaultTitle: 'Parfums de Marly',
      matches: (h) => h.includes('parfums de marly'),
      slots: [
        { pos: new THREE.Vector3(0.76, 0.855, -4.16), rotY: 0 },
        { pos: new THREE.Vector3(1.06, 0.855, -4.36), rotY: 0, hasRiser: true },
        { pos: new THREE.Vector3(1.36, 0.855, -4.16), rotY: 0 },
        { pos: new THREE.Vector3(1.66, 0.855, -4.36), rotY: 0, hasRiser: true },
      ],
      plaquePos: new THREE.Vector3(1.22, 0.69, -3.804),
      plaqueRotY: 0,
      plaqueWidth: 1.14,
      deckCardPos: new THREE.Vector3(1.22, 0.888, -3.91),
      deckCardWidth: 0.4,
    },
  ];
}

function buildCabinetBaySpecs(): CabinetBaySpec[] {
  return [
    // Left Wall Walnut Cabinets (x = -3.58)
    {
      id: 'cab-l1',
      wall: 'left',
      cx: -3.58,
      cz: 2.4,
      width: 1.92,
      depth: 0.52,
      rotY: Math.PI / 2,
      defaultTitle: 'Yves Saint Laurent',
      matches: (h) => h.includes('yves saint laurent'),
    },
    {
      id: 'cab-l2',
      wall: 'left',
      cx: -3.58,
      cz: 0.4,
      width: 1.92,
      depth: 0.52,
      rotY: Math.PI / 2,
      defaultTitle: 'Carolina Herrera',
      matches: (h) => h.includes('carolina herrera'),
    },
    {
      id: 'cab-l3',
      wall: 'left',
      cx: -3.58,
      cz: -1.6,
      width: 1.92,
      depth: 0.52,
      rotY: Math.PI / 2,
      defaultTitle: 'Prada',
      matches: (h) => h === 'prada',
    },
    {
      id: 'cab-l4',
      wall: 'left',
      cx: -3.58,
      cz: -3.6,
      width: 1.92,
      depth: 0.52,
      rotY: Math.PI / 2,
      defaultTitle: 'Gucci · Coach · Hugo Boss',
      matches: (h) => h.includes('gucci') || h.includes('coach') || h.includes('hugo boss'),
    },

    // Back Wall Walnut Cabinets (z = -5.58)
    {
      id: 'cab-b1',
      wall: 'back',
      cx: -2.25,
      cz: -5.58,
      width: 1.44,
      depth: 0.52,
      rotY: 0,
      defaultTitle: 'Tom Ford',
      matches: (h) => h.includes('tom ford'),
    },
    {
      id: 'cab-b2',
      wall: 'back',
      cx: -0.75,
      cz: -5.58,
      width: 1.44,
      depth: 0.52,
      rotY: 0,
      defaultTitle: 'Initio Parfums Privés',
      matches: (h) => h.includes('initio'),
    },
    {
      id: 'cab-b3',
      wall: 'back',
      cx: 0.75,
      cz: -5.58,
      width: 1.44,
      depth: 0.52,
      rotY: 0,
      defaultTitle: 'Nishane',
      matches: (h) => h.includes('nishane'),
    },
    {
      id: 'cab-b4',
      wall: 'back',
      cx: 2.25,
      cz: -5.58,
      width: 1.44,
      depth: 0.52,
      rotY: 0,
      defaultTitle: 'Mancera · Byredo · Crivelli',
      matches: (h) =>
        h.includes('mancera') || h.includes('byredo') || h.includes('crivelli'),
    },

    // Right Wall Walnut Cabinets (x = +3.58)
    {
      id: 'cab-r1',
      wall: 'right',
      cx: 3.58,
      cz: 2.4,
      width: 1.92,
      depth: 0.52,
      rotY: -Math.PI / 2,
      defaultTitle: 'Orto Parisi · Nasomatto',
      matches: (h) => h.includes('orto parisi') || h.includes('nasomatto'),
    },
    {
      id: 'cab-r2',
      wall: 'right',
      cx: 3.58,
      cz: 0.4,
      width: 1.92,
      depth: 0.52,
      rotY: -Math.PI / 2,
      defaultTitle: 'Rasasi · Armaf',
      matches: (h) => h.includes('rasasi') || h.includes('armaf'),
    },
    {
      id: 'cab-r3',
      wall: 'right',
      cx: 3.58,
      cz: -1.6,
      width: 1.92,
      depth: 0.52,
      rotY: -Math.PI / 2,
      defaultTitle: 'House of Thêom · Arabiyat · Jawhara',
      matches: (h) =>
        h.includes('thêom') ||
        h.includes('theom') ||
        h.includes('arabiyat') ||
        h.includes('jawhara'),
    },
    {
      id: 'cab-r4',
      wall: 'right',
      cx: 3.58,
      cz: -3.6,
      width: 1.92,
      depth: 0.52,
      rotY: -Math.PI / 2,
      defaultTitle: 'La Rive · Eigen Collectie',
      matches: (h) => h.includes('la rive'),
    },
  ];
}

function generateCabinetSlots(bay: CabinetBaySpec): PlacementSlot[] {
  const slots: PlacementSlot[] = [];
  const spread = bay.wall === 'back' ? 0.38 : 0.48;
  // Place top eye-level shelf (y = 1.65) first so bottles stay prominent over counter vitrines, then y = 1.05, then upper reserve shelves
  const shelvesY = [1.65, 1.05, 2.25, 2.85];

  for (const y of shelvesY) {
    const offsets = [0, -spread, spread];
    for (const offset of offsets) {
      if (bay.wall === 'left') {
        slots.push({ pos: new THREE.Vector3(-3.44, y, bay.cz + offset), rotY: Math.PI / 2 });
      } else if (bay.wall === 'right') {
        slots.push({ pos: new THREE.Vector3(3.44, y, bay.cz - offset), rotY: -Math.PI / 2 });
      } else {
        slots.push({ pos: new THREE.Vector3(bay.cx + offset, y, -5.44), rotY: 0 });
      }
    }
  }
  return slots;
}

function formatPlaqueHouseTitle(bottlesInZone: Fragrance[], fallbackTitle: string): string {
  if (bottlesInZone.length === 0) return fallbackTitle;

  const rawHouses = Array.from(new Set(bottlesInZone.map((b) => b.house.trim())));
  const normalized: string[] = [];

  const pushUnique = (label: string) => {
    if (!normalized.some((existing) => existing.toLowerCase() === label.toLowerCase())) {
      normalized.push(label);
    }
  };

  const hasCombinedInitio = rawHouses.some((h) => h.toLowerCase().includes('initio'));
  if (hasCombinedInitio && rawHouses.every((h) => h.toLowerCase().includes('initio'))) {
    return 'Initio Parfums Privés';
  }

  for (const h of rawHouses) {
    const lower = h.toLowerCase();
    if (lower === 'coach & hugo boss') {
      pushUnique('Hugo Boss');
      pushUnique('Coach');
    } else if (lower === 'orto parisi / nasomatto') {
      pushUnique('Orto Parisi');
      pushUnique('Nasomatto');
    } else if (lower === 'rasasi / armaf') {
      pushUnique('Rasasi');
      pushUnique('Armaf');
    } else if (lower === 'house of thêom / arabiyat / jawhara') {
      pushUnique('House of Thêom');
      pushUnique('Arabiyat');
      pushUnique('Jawhara');
    } else if (lower === 'byredo / maison crivelli') {
      pushUnique('Byredo');
      pushUnique('Maison Crivelli');
    } else if (lower === 'initio parfums' && rawHouses.some((x) => x.toLowerCase().includes('privés'))) {
      pushUnique('Initio Parfums Privés');
    } else {
      pushUnique(h);
    }
  }

  return normalized.join(' · ');
}

export function buildBoutiqueRoom(
  bottles: Fragrance[],
  options: BuildBoutiqueOptions
): BuiltBoutiqueResult {
  const { isSoftwareGl, maxAnisotropy } = options;
  const group = new THREE.Group();
  const hitMeshes: THREE.Mesh[] = [];
  const bottleLocations = new Map<string, THREE.Vector3>();
  const disposables: Array<{ dispose: () => void }> = [];
  const builtBottles: BuiltBottleResult[] = [];

  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  // Textures
  const walnutTex = track(createWalnutGrainTexture(maxAnisotropy));
  walnutTex.repeat.set(2, 3);
  const parquetTex = track(createHerringboneParquetTexture(maxAnisotropy));
  parquetTex.repeat.set(4.5, 8.5);

  // Core architectural materials
  const floorMat = track(
    new THREE.MeshStandardMaterial({
      map: parquetTex,
      roughness: 0.42,
      metalness: 0.04,
    })
  );

  const ceilingMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xe3d6c4,
      roughness: 0.85,
      metalness: 0.02,
    })
  );

  const wallBackMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x1e1611,
      roughness: 0.72,
      metalness: 0.08,
    })
  );

  const walnutMat = track(
    new THREE.MeshStandardMaterial({
      map: walnutTex,
      color: 0xf4e3cf,
      roughness: 0.46,
      metalness: 0.06,
    })
  );

  const darkTrimMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x151210,
      roughness: 0.35,
      metalness: 0.75,
    })
  );

  const brassMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xd4a359,
      roughness: 0.24,
      metalness: 0.88,
    })
  );

  const ledStripMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xffefd0,
      emissive: 0xffd99b,
      emissiveIntensity: 1.55,
      roughness: 0.2,
    })
  );

  const showcaseSuedeMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xcab8a2,
      roughness: 0.82,
      metalness: 0.02,
    })
  );

  const showcaseGlassMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xfff8ed,
      roughness: 0.06,
      metalness: 0,
      transparent: true,
      opacity: isSoftwareGl ? 0.18 : 0.22,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      depthWrite: false,
    })
  );

  const riserMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x261a12,
      roughness: 0.38,
      metalness: 0.15,
    })
  );

  const mountHousePlaque = (
    parent: THREE.Object3D,
    pos: THREE.Vector3,
    rotY: number,
    tiltX: number,
    width: number,
    height: number,
    houseTitle: string,
    subtitle: string,
    variant: 'cabinet' | 'vitrine',
    linkedBottle?: Fragrance,
    clickable = true
  ) => {
    const tex = track(createHousePlaqueTexture(houseTitle, subtitle, maxAnisotropy, variant));
    const faceMat = track(
      new THREE.MeshStandardMaterial({
        map: tex,
        emissive: 0xffefd0,
        emissiveMap: tex,
        emissiveIntensity: 0.42,
        roughness: 0.32,
        metalness: 0.14,
      })
    );

    const plaqueGroup = new THREE.Group();
    plaqueGroup.position.copy(pos);
    plaqueGroup.rotation.order = 'YXZ';
    plaqueGroup.rotation.y = rotY;
    plaqueGroup.rotation.x = tiltX;

    const frameGeo = track(new THREE.BoxGeometry(width + 0.024, height + 0.024, 0.014));
    const frameMesh = new THREE.Mesh(frameGeo, brassMat);
    frameMesh.position.z = -0.004;
    if (!clickable) frameMesh.raycast = () => {};
    plaqueGroup.add(frameMesh);

    const plateGeo = track(new THREE.PlaneGeometry(width, height));
    const plateMesh = new THREE.Mesh(plateGeo, faceMat);
    plateMesh.position.z = 0.0045;
    if (clickable && linkedBottle) {
      plateMesh.userData = {
        bottleId: linkedBottle.id,
        bottle: linkedBottle,
      };
      hitMeshes.push(plateMesh);
    } else {
      plateMesh.raycast = () => {};
    }
    plaqueGroup.add(plateMesh);

    parent.add(plaqueGroup);
  };

  // --- 1. Floor & Ceiling & Outer Walls ---
  const floorGeo = track(new THREE.PlaneGeometry(8.4, 12.2));
  floorGeo.rotateX(-Math.PI / 2);
  const floorMesh = new THREE.Mesh(floorGeo, floorMat);
  floorMesh.position.set(0, 0, -0.2);
  floorMesh.receiveShadow = !isSoftwareGl;
  group.add(floorMesh);

  const ceilingGeo = track(new THREE.PlaneGeometry(8.4, 12.2));
  ceilingGeo.rotateX(Math.PI / 2);
  const ceilingMesh = new THREE.Mesh(ceilingGeo, ceilingMat);
  ceilingMesh.position.set(0, 3.65, -0.2);
  group.add(ceilingMesh);

  const backWallGeo = track(new THREE.PlaneGeometry(8.4, 3.7));
  const backWall = new THREE.Mesh(backWallGeo, wallBackMat);
  backWall.position.set(0, 1.85, -6.05);
  group.add(backWall);

  const frontWallGeo = track(new THREE.PlaneGeometry(8.4, 3.7));
  const frontWall = new THREE.Mesh(frontWallGeo, wallBackMat);
  frontWall.rotation.y = Math.PI;
  frontWall.position.set(0, 1.85, 5.85);
  group.add(frontWall);

  // Decorative brass-framed boutique entrance door panel behind visitor (z = 5.75)
  const doorFrameGeo = track(new THREE.BoxGeometry(2.2, 2.95, 0.14));
  const doorFrame = new THREE.Mesh(doorFrameGeo, walnutMat);
  doorFrame.position.set(0, 1.48, 5.78);
  group.add(doorFrame);

  const doorGlassGeo = track(new THREE.PlaneGeometry(1.86, 2.65));
  const doorGlass = new THREE.Mesh(doorGlassGeo, showcaseGlassMat);
  doorGlass.rotation.y = Math.PI;
  doorGlass.position.set(0, 1.48, 5.69);
  group.add(doorGlass);

  const sideWallGeo = track(new THREE.PlaneGeometry(12.2, 3.7));
  const leftOuterWall = new THREE.Mesh(sideWallGeo, wallBackMat);
  leftOuterWall.rotation.y = Math.PI / 2;
  leftOuterWall.position.set(-4.08, 1.85, -0.2);
  group.add(leftOuterWall);

  const rightOuterWall = new THREE.Mesh(sideWallGeo, wallBackMat);
  rightOuterWall.rotation.y = -Math.PI / 2;
  rightOuterWall.position.set(4.08, 1.85, -0.2);
  group.add(rightOuterWall);

  // --- 2. Overhead Twin Black Track Lighting Rails & Spotlights ---
  const longRailGeo = track(new THREE.BoxGeometry(0.08, 0.06, 9.6));
  for (const rx of [-1.45, 1.45]) {
    const rail = new THREE.Mesh(longRailGeo, darkTrimMat);
    rail.position.set(rx, 3.52, -0.4);
    group.add(rail);
  }
  const crossRailGeo = track(new THREE.BoxGeometry(2.98, 0.055, 0.08));
  for (const cz of [-4.2, -1.6, 1.0, 3.4]) {
    const cross = new THREE.Mesh(crossRailGeo, darkTrimMat);
    cross.position.set(0, 3.52, cz);
    group.add(cross);
  }

  const spotCanGeo = track(new THREE.CylinderGeometry(0.055, 0.068, 0.18, 14));
  const spotLensGeo = track(new THREE.CircleGeometry(0.052, 12));
  spotLensGeo.rotateX(Math.PI / 2);

  for (const rx of [-1.45, 1.45]) {
    for (const sz of [-4.1, -2.5, -0.9, 0.7, 2.3, 3.6]) {
      const fixture = new THREE.Group();
      fixture.position.set(rx, 3.4, sz);
      fixture.rotation.z = rx < 0 ? 0.36 : -0.36;

      const can = new THREE.Mesh(spotCanGeo, darkTrimMat);
      fixture.add(can);

      const lens = new THREE.Mesh(spotLensGeo, ledStripMat);
      lens.position.y = -0.092;
      fixture.add(lens);

      group.add(fixture);
    }
  }

  // --- 3. House Allocation Across Vitrines & Wall Cabinets ---
  const displayBottles = bottles.filter((b) => !b.isPartnerOnly);
  const vitrineZones = buildVitrineZoneSpecs();
  const cabinetBays = buildCabinetBaySpecs();

  const vitrineAssigned = new Map<string, Fragrance[]>();
  vitrineZones.forEach((z) => vitrineAssigned.set(z.id, []));

  const cabinetAssigned = new Map<string, Fragrance[]>();
  cabinetBays.forEach((c) => cabinetAssigned.set(c.id, []));

  const cabinetSlotsMap = new Map<string, PlacementSlot[]>();
  cabinetBays.forEach((c) => cabinetSlotsMap.set(c.id, generateCabinetSlots(c)));

  const overflowBayId = 'cab-r4';

  for (const bottle of displayBottles) {
    const houseLower = bottle.house.toLowerCase().trim();
    let placed = false;

    for (const zone of vitrineZones) {
      const list = vitrineAssigned.get(zone.id)!;
      if (zone.matches(houseLower, bottle) && list.length < zone.slots.length) {
        list.push(bottle);
        placed = true;
        break;
      }
    }

    if (!placed) {
      for (const bay of cabinetBays) {
        const list = cabinetAssigned.get(bay.id)!;
        const cap = cabinetSlotsMap.get(bay.id)!.length;
        if (bay.matches(houseLower, bottle) && list.length < cap) {
          list.push(bottle);
          placed = true;
          break;
        }
      }
    }

    if (!placed) {
      const fallbackList = cabinetAssigned.get(overflowBayId)!;
      const fallbackCap = cabinetSlotsMap.get(overflowBayId)!.length;
      if (fallbackList.length < fallbackCap) {
        fallbackList.push(bottle);
      } else {
        // If custom bottles exceed R4, allocate to first bay with free capacity
        for (const bay of cabinetBays) {
          const list = cabinetAssigned.get(bay.id)!;
          const cap = cabinetSlotsMap.get(bay.id)!.length;
          if (list.length < cap) {
            list.push(bottle);
            break;
          }
        }
      }
    }
  }

  // --- 4. Floor-to-Ceiling Dark Walnut Shelving Bays (Kasten) with House Nameplates ---
  const buildShelvingBay = (baySpec: CabinetBaySpec) => {
    const { cx, cz, width, depth, rotY } = baySpec;
    const bay = new THREE.Group();
    bay.position.set(cx, 0, cz);
    bay.rotation.y = rotY;

    const lowerCabGeo = track(new THREE.BoxGeometry(width, 0.84, depth + 0.08));
    const lowerCab = new THREE.Mesh(lowerCabGeo, walnutMat);
    lowerCab.position.set(0, 0.42, 0.04);
    bay.add(lowerCab);

    const crownGeo = track(new THREE.BoxGeometry(width + 0.04, 0.14, depth + 0.1));
    const crown = new THREE.Mesh(crownGeo, walnutMat);
    crown.position.set(0, 3.52, 0.04);
    bay.add(crown);

    const stileGeo = track(new THREE.BoxGeometry(0.08, 3.6, depth + 0.06));
    for (const sx of [-width / 2 + 0.04, width / 2 - 0.04]) {
      const stile = new THREE.Mesh(stileGeo, walnutMat);
      stile.position.set(sx, 1.8, 0.02);
      bay.add(stile);
    }

    const shelfGeo = track(new THREE.BoxGeometry(width - 0.1, 0.055, depth));
    const ledGeo = track(new THREE.BoxGeometry(width - 0.16, 0.018, 0.03));
    for (const sy of [1.02, 1.62, 2.22, 2.82]) {
      const shelf = new THREE.Mesh(shelfGeo, walnutMat);
      shelf.position.set(0, sy, 0.02);
      bay.add(shelf);

      const led = new THREE.Mesh(ledGeo, ledStripMat);
      led.position.set(0, sy - 0.036, -depth / 2 + 0.06);
      bay.add(led);
    }

    // Mount House Nameplates (Crown Header + Eye-Level Shelf Gallery Fascia)
    const assigned = cabinetAssigned.get(baySpec.id) || [];
    const houseTitle = formatPlaqueHouseTitle(assigned, baySpec.defaultTitle);
    const countLabel =
      assigned.length === 1 ? '1 PARFUM · KAST' : `${assigned.length} PARFUMS · KAST`;
    const leadBottle = assigned[0];

    // 1. Crown Gallery Plaque (y = 3.46, legible across the entire boutique)
    mountHousePlaque(
      bay,
      new THREE.Vector3(0, 3.46, depth / 2 + 0.102),
      0,
      0.06,
      width * 0.82,
      0.19,
      houseTitle,
      countLabel,
      'cabinet',
      leadBottle,
      true
    );

    // 2. Eye-level Shelf Fascia Plaque (y = 2.13 just below 2.22 shelf, unobscured by counter vitrines)
    mountHousePlaque(
      bay,
      new THREE.Vector3(0, 2.12, depth / 2 + 0.036),
      0,
      0.04,
      width * 0.78,
      0.155,
      houseTitle,
      countLabel,
      'cabinet',
      leadBottle,
      true
    );

    group.add(bay);
  };

  cabinetBays.forEach(buildShelvingBay);

  // --- 5. Foreground & Focal Glass-Topped Walnut Counter Vitrines with House Nameplates ---
  const buildCounterVitrine = (
    cx: number,
    cz: number,
    widthX: number,
    depthZ: number
  ) => {
    const vitrine = new THREE.Group();
    vitrine.position.set(cx, 0, cz);

    const baseGeo = track(new THREE.BoxGeometry(widthX, 0.82, depthZ));
    const baseMesh = new THREE.Mesh(baseGeo, walnutMat);
    baseMesh.position.y = 0.41;
    baseMesh.receiveShadow = !isSoftwareGl;
    vitrine.add(baseMesh);

    const deckGeo = track(new THREE.BoxGeometry(widthX - 0.06, 0.035, depthZ - 0.06));
    const deckMesh = new THREE.Mesh(deckGeo, showcaseSuedeMat);
    deckMesh.position.y = 0.8375;
    vitrine.add(deckMesh);

    const ledLongGeo = track(new THREE.BoxGeometry(0.02, 0.018, depthZ - 0.08));
    for (const lx of [-widthX / 2 + 0.045, widthX / 2 - 0.045]) {
      const strip = new THREE.Mesh(ledLongGeo, ledStripMat);
      strip.position.set(lx, 0.86, 0);
      vitrine.add(strip);
    }
    const ledShortGeo = track(new THREE.BoxGeometry(widthX - 0.08, 0.018, 0.02));
    for (const lz of [-depthZ / 2 + 0.045, depthZ / 2 - 0.045]) {
      const strip = new THREE.Mesh(ledShortGeo, ledStripMat);
      strip.position.set(0, 0.86, lz);
      vitrine.add(strip);
    }

    const collarGeo = track(new THREE.BoxGeometry(widthX + 0.02, 0.025, depthZ + 0.02));
    const collarMesh = new THREE.Mesh(collarGeo, brassMat);
    collarMesh.position.y = 0.822;
    vitrine.add(collarMesh);

    // Tall transparent glass showcase hood (0.84..1.23) — click-through enabled for real-world bottles inside
    const glassGeo = track(new THREE.BoxGeometry(widthX - 0.01, 0.39, depthZ - 0.01));
    const glassMesh = new THREE.Mesh(glassGeo, showcaseGlassMat);
    glassMesh.position.y = 1.035;
    glassMesh.raycast = () => {};
    vitrine.add(glassMesh);

    const postGeo = track(new THREE.CylinderGeometry(0.008, 0.008, 0.39, 8));
    for (const px of [-widthX / 2 + 0.015, widthX / 2 - 0.015]) {
      for (const pz of [-depthZ / 2 + 0.015, depthZ / 2 - 0.015]) {
        const post = new THREE.Mesh(postGeo, brassMat);
        post.position.set(px, 1.035, pz);
        vitrine.add(post);
      }
    }

    group.add(vitrine);
  };

  buildCounterVitrine(-1.78, 0.15, 0.88, 6.75);
  buildCounterVitrine(1.78, 0.15, 0.88, 6.75);
  buildCounterVitrine(0, -4.25, 3.92, 0.88);

  // Mount Vitrine Apron Plaques + Interior Deck Showcase Cards for every house group
  vitrineZones.forEach((zone) => {
    const assigned = vitrineAssigned.get(zone.id) || [];
    const houseTitle = formatPlaqueHouseTitle(assigned, zone.defaultTitle);
    const countLabel =
      assigned.length === 1 ? '1 PARFUM · VITRINE' : `${assigned.length} PARFUMS · VITRINE`;
    const leadBottle = assigned[0];

    // Exterior walnut apron plaque (angled slightly upward toward aisle eye-height)
    mountHousePlaque(
      group,
      zone.plaquePos,
      zone.plaqueRotY,
      -0.14,
      zone.plaqueWidth,
      0.165,
      houseTitle,
      countLabel,
      'vitrine',
      leadBottle,
      true
    );

    // Interior suede-deck miniature display card inside the glass vitrine (non-blocking raycast)
    mountHousePlaque(
      group,
      zone.deckCardPos,
      zone.plaqueRotY,
      -0.68,
      zone.deckCardWidth,
      0.068,
      houseTitle,
      '',
      'vitrine',
      undefined,
      false
    );
  });

  // --- 6. Warm Boutique Interior Lights ---
  const ceilingLight1 = new THREE.PointLight(0xffdfad, 2.25, 11, 1.3);
  ceilingLight1.position.set(0, 3.25, 2.2);
  group.add(ceilingLight1);

  const ceilingLight2 = new THREE.PointLight(0xffe4bc, 2.45, 11, 1.3);
  ceilingLight2.position.set(0, 3.25, -1.6);
  group.add(ceilingLight2);

  const backSpotLight = new THREE.PointLight(0xffd796, 2.6, 9, 1.3);
  backSpotLight.position.set(0, 2.95, -4.4);
  group.add(backSpotLight);

  // --- 7. Real-World 3D Bottle Models Placed by House in Vitrines & Cabinets ---
  const riserGeo = track(new THREE.BoxGeometry(0.2, 0.04, 0.2));
  const hitBoxGeo = track(new THREE.BoxGeometry(0.25, 0.38, 0.25));
  const invisibleHitMat = track(
    new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      depthWrite: false,
    })
  );

  const BOTTLE_WORLD_SCALE = 0.152;

  const placeBottleAtSlot = (bottle: Fragrance, slot: PlacementSlot) => {
    const built = buildPerfumeBottleGroup(bottle, {
      isSoftwareGl,
      maxAnisotropy,
      detailLevel: 'boutique',
    });
    builtBottles.push(built);

    const holder = new THREE.Group();
    holder.position.copy(slot.pos);
    holder.rotation.y = slot.rotY;

    let yBase = 0;
    if (slot.hasRiser) {
      const riser = new THREE.Mesh(riserGeo, riserMat);
      riser.position.y = 0.02;
      holder.add(riser);
      yBase = 0.04;
    }

    built.group.scale.setScalar(BOTTLE_WORLD_SCALE);
    built.group.position.y = yBase;
    holder.add(built.group);

    // Raycast hitbox covering this real-world bottle
    const hitMesh = new THREE.Mesh(hitBoxGeo, invisibleHitMat);
    hitMesh.position.set(0, yBase + 0.17, 0);
    hitMesh.userData = {
      bottleId: bottle.id,
      bottle,
    };
    holder.add(hitMesh);
    hitMeshes.push(hitMesh);

    bottleLocations.set(
      bottle.id,
      new THREE.Vector3(slot.pos.x, slot.pos.y + yBase, slot.pos.z)
    );
    group.add(holder);
  };

  vitrineZones.forEach((zone) => {
    const list = vitrineAssigned.get(zone.id) || [];
    list.forEach((bottle, idx) => {
      const slot = zone.slots[idx];
      if (slot) placeBottleAtSlot(bottle, slot);
    });
  });

  // Architectural reserve apothecary decanters for remaining upper cabinet shelves (y >= 2.2)
  const reserveDecanterGeo = track(new THREE.CylinderGeometry(0.058, 0.056, 0.19, 14));
  const reserveCapGeo = track(new THREE.CylinderGeometry(0.032, 0.034, 0.06, 12));
  const reserveGlassMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xffe4b5,
      roughness: 0.12,
      metalness: 0.05,
      transparent: true,
      opacity: 0.62,
      clearcoat: 0.9,
    })
  );
  const reserveAmberMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x92400e,
      roughness: 0.16,
      metalness: 0.05,
      transparent: true,
      opacity: 0.78,
    })
  );

  cabinetBays.forEach((bay) => {
    const list = cabinetAssigned.get(bay.id) || [];
    const slots = cabinetSlotsMap.get(bay.id) || [];

    list.forEach((bottle, idx) => {
      const slot = slots[idx];
      if (slot) placeBottleAtSlot(bottle, slot);
    });

    // Populate unused upper reserve shelves (y >= 2.2) with warm apothecary decanters linked to this cabinet's house
    for (let idx = list.length; idx < slots.length; idx++) {
      const slot = slots[idx];
      if (slot.pos.y < 2.15) continue;

      const linkedBottle = list.length > 0 ? list[idx % list.length] : displayBottles[0];
      const decGroup = new THREE.Group();
      decGroup.position.copy(slot.pos);
      decGroup.rotation.y = slot.rotY;

      const body = new THREE.Mesh(
        reserveDecanterGeo,
        idx % 2 === 0 ? reserveGlassMat : reserveAmberMat
      );
      body.position.y = 0.095;
      decGroup.add(body);

      const cap = new THREE.Mesh(reserveCapGeo, idx % 3 === 0 ? brassMat : darkTrimMat);
      cap.position.y = 0.22;
      decGroup.add(cap);

      if (linkedBottle) {
        const hitMesh = new THREE.Mesh(hitBoxGeo, invisibleHitMat);
        hitMesh.position.set(0, 0.14, 0);
        hitMesh.userData = {
          bottleId: linkedBottle.id,
          bottle: linkedBottle,
        };
        decGroup.add(hitMesh);
        hitMeshes.push(hitMesh);
      }

      group.add(decGroup);
    }
  });

  // --- 8. Active Selection & Hover Halos ---
  const selectedRingGeo = track(new THREE.RingGeometry(0.115, 0.145, 32));
  selectedRingGeo.rotateX(-Math.PI / 2);
  const selectedRingMat = track(
    new THREE.MeshBasicMaterial({
      color: 0xf6c370,
      transparent: true,
      opacity: 0.95,
      side: THREE.DoubleSide,
    })
  );
  const selectedRing = new THREE.Mesh(selectedRingGeo, selectedRingMat);
  selectedRing.visible = false;
  group.add(selectedRing);

  const selectedPillarGeo = track(new THREE.CylinderGeometry(0.11, 0.135, 0.34, 24, 1, true));
  const selectedPillarMat = track(
    new THREE.MeshBasicMaterial({
      color: 0xf6c370,
      transparent: true,
      opacity: 0.16,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  const selectedPillar = new THREE.Mesh(selectedPillarGeo, selectedPillarMat);
  selectedPillar.visible = false;
  group.add(selectedPillar);

  const hoverRingGeo = track(new THREE.RingGeometry(0.105, 0.128, 28));
  hoverRingGeo.rotateX(-Math.PI / 2);
  const hoverRingMat = track(
    new THREE.MeshBasicMaterial({
      color: 0xfff3d6,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
    })
  );
  const hoverRing = new THREE.Mesh(hoverRingGeo, hoverRingMat);
  hoverRing.visible = false;
  group.add(hoverRing);

  const updateSelectedBottle = (id: string | null) => {
    const loc = id ? bottleLocations.get(id) : undefined;
    if (!loc) {
      selectedRing.visible = false;
      selectedPillar.visible = false;
      return;
    }
    selectedRing.position.set(loc.x, loc.y + 0.005, loc.z);
    selectedRing.visible = true;
    selectedPillar.position.set(loc.x, loc.y + 0.17, loc.z);
    selectedPillar.visible = true;
  };

  const updateHoveredBottle = (id: string | null) => {
    const loc = id ? bottleLocations.get(id) : undefined;
    if (!loc) {
      hoverRing.visible = false;
      return;
    }
    hoverRing.position.set(loc.x, loc.y + 0.007, loc.z);
    hoverRing.visible = true;
  };

  const applyLightingPreset = (
    preset: LightingStudioPreset,
    alpha: number,
    flickerMult = 1
  ) => {
    _targetBoutiqueColor.setHex(preset.boutiqueCeilingColor);
    ceilingLight1.color.lerp(_targetBoutiqueColor, alpha);
    ceilingLight2.color.lerp(_targetBoutiqueColor, alpha);
    ceilingLight1.intensity = THREE.MathUtils.lerp(
      ceilingLight1.intensity,
      preset.boutiqueCeilingIntensity * 0.96 * flickerMult,
      alpha
    );
    ceilingLight2.intensity = THREE.MathUtils.lerp(
      ceilingLight2.intensity,
      preset.boutiqueCeilingIntensity * 1.04 * flickerMult,
      alpha
    );

    _targetBoutiqueColor.setHex(preset.boutiqueBackSpotColor);
    backSpotLight.color.lerp(_targetBoutiqueColor, alpha);
    backSpotLight.intensity = THREE.MathUtils.lerp(
      backSpotLight.intensity,
      preset.boutiqueBackSpotIntensity * flickerMult,
      alpha
    );

    _targetBoutiqueColor.setHex(preset.ledColor);
    ledStripMat.emissive.lerp(_targetBoutiqueColor, alpha);
    ledStripMat.emissiveIntensity = THREE.MathUtils.lerp(
      ledStripMat.emissiveIntensity,
      preset.ledIntensity,
      alpha
    );
  };

  const tick = (elapsed: number) => {
    if (selectedRing.visible) {
      const pulse = 1 + Math.sin(elapsed * 3.4) * 0.07;
      selectedRing.scale.set(pulse, 1, pulse);
      selectedPillarMat.opacity = 0.13 + Math.sin(elapsed * 3.4) * 0.05;
    }
  };

  const dispose = () => {
    builtBottles.forEach((b) => b.dispose());
    builtBottles.length = 0;
    disposables.forEach((d) => d.dispose());
    hitMeshes.length = 0;
    bottleLocations.clear();
  };

  return {
    group,
    hitMeshes,
    bottleLocations,
    updateSelectedBottle,
    updateHoveredBottle,
    applyLightingPreset,
    tick,
    dispose,
  };
}
