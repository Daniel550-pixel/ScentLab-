import * as THREE from 'three';
import { Fragrance } from '../types/fragrance';
import { buildPerfumeBottleGroup, BuiltBottleResult } from './bottleBuilder';

interface CarouselBottleEntry {
  bottle: Fragrance;
  built: BuiltBottleResult;
  poseGroup: THREE.Group;
  spinGroup: THREE.Group;
  hitMesh: THREE.Mesh;
  dimmableMaterials: Array<{
    material: THREE.Material & {
      color?: THREE.Color;
      emissive?: THREE.Color;
      emissiveIntensity?: number;
      opacity?: number;
    };
    baseColor: THREE.Color | null;
    baseEmissiveIntensity: number;
    baseOpacity: number;
  }>;
  lastUsedTick: number;
}

export interface CarouselStageController {
  rootGroup: THREE.Group;
  hitMeshes: THREE.Mesh[];
  syncLine: (bottles: Fragrance[], centerIndex: number) => void;
  updatePose: (
    continuousPos: number,
    transitionFrac: number,
    spinDir: number,
    elapsed: number,
    hoveredBottleId: string | null,
    viewportAspect: number
  ) => void;
  dispose: () => void;
}

const MAX_WINDOW_RADIUS = 3; // Render up to 7 bottles cleanly (center +-3)
const MAX_CACHED_ENTRIES = 15;
const _tmpColor = new THREE.Color();

function easeOutQuart(t: number): number {
  const u = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - u, 4);
}

function lerpTable(table: number[], t: number): number {
  const clamped = Math.max(0, Math.min(table.length - 1, t));
  const i = Math.floor(clamped);
  const f = clamped - i;
  const a = table[i];
  const b = table[Math.min(i + 1, table.length - 1)];
  return a + (b - a) * f;
}

const SLOT_X_DESKTOP = [0, 2.05, 3.25, 4.25, 5.05, 5.75];
const SLOT_SCALE = [1.0, 0.66, 0.54, 0.44, 0.37, 0.32];

function extractDimmableMaterials(
  root: THREE.Object3D
): CarouselBottleEntry['dimmableMaterials'] {
  const seen = new Set<THREE.Material>();
  const list: CarouselBottleEntry['dimmableMaterials'] = [];

  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh || !mesh.material) return;
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const mat of mats) {
      if (!mat || seen.has(mat)) continue;
      seen.add(mat);
      const typed = mat as THREE.Material & {
        color?: THREE.Color;
        emissive?: THREE.Color;
        emissiveIntensity?: number;
        opacity?: number;
      };
      list.push({
        material: typed,
        baseColor: typed.color ? typed.color.clone() : null,
        baseEmissiveIntensity:
          typeof typed.emissiveIntensity === 'number' ? typed.emissiveIntensity : 0,
        baseOpacity: typeof typed.opacity === 'number' ? typed.opacity : 1,
      });
    }
  });

  return list;
}

export function createCarouselStageController(options: {
  isSoftwareGl: boolean;
  maxAnisotropy: number;
}): CarouselStageController {
  const rootGroup = new THREE.Group();
  const sharedHitGeo = new THREE.BoxGeometry(0.95, 2.05, 0.95);
  const sharedHitMat = new THREE.MeshBasicMaterial({
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });

  const entryCache = new Map<string, CarouselBottleEntry>();
  let activeBottles: Fragrance[] = [];
  let activeHitMeshes: THREE.Mesh[] = [];
  let tickCounter = 0;

  const getOrCreateEntry = (bottle: Fragrance): CarouselBottleEntry => {
    const existing = entryCache.get(bottle.id);
    if (existing) {
      existing.lastUsedTick = ++tickCounter;
      existing.bottle = bottle;
      existing.hitMesh.userData.bottleId = bottle.id;
      return existing;
    }

    // LRU evict oldest cached bottles outside active cache budget
    if (entryCache.size >= MAX_CACHED_ENTRIES) {
      let oldestKey: string | null = null;
      let oldestTick = Infinity;
      for (const [key, item] of entryCache.entries()) {
        if (!item.poseGroup.visible && item.lastUsedTick < oldestTick) {
          oldestTick = item.lastUsedTick;
          oldestKey = key;
        }
      }
      if (!oldestKey) {
        for (const [key, item] of entryCache.entries()) {
          if (item.lastUsedTick < oldestTick) {
            oldestTick = item.lastUsedTick;
            oldestKey = key;
          }
        }
      }
      if (oldestKey) {
        const victim = entryCache.get(oldestKey);
        if (victim) {
          rootGroup.remove(victim.poseGroup);
          victim.built.dispose();
          entryCache.delete(oldestKey);
        }
      }
    }

    const built = buildPerfumeBottleGroup(bottle, {
      isSoftwareGl: options.isSoftwareGl,
      maxAnisotropy: options.maxAnisotropy,
      detailLevel: options.isSoftwareGl ? 'boutique' : 'studio',
    });

    // Align base around vertical center so Z-tilt pivots naturally near bottle waist
    built.group.position.set(0, -0.78, 0);

    const spinGroup = new THREE.Group();
    spinGroup.add(built.group);

    const poseGroup = new THREE.Group();
    poseGroup.add(spinGroup);

    const hitMesh = new THREE.Mesh(sharedHitGeo, sharedHitMat);
    hitMesh.position.set(0, 0.12, 0);
    hitMesh.userData.bottleId = bottle.id;
    hitMesh.userData.isCarouselHit = true;
    poseGroup.add(hitMesh);

    rootGroup.add(poseGroup);

    const entry: CarouselBottleEntry = {
      bottle,
      built,
      poseGroup,
      spinGroup,
      hitMesh,
      dimmableMaterials: extractDimmableMaterials(built.group),
      lastUsedTick: ++tickCounter,
    };

    entryCache.set(bottle.id, entry);
    return entry;
  };

  const syncLine = (bottles: Fragrance[], centerIndex: number) => {
    activeBottles = bottles;
    activeHitMeshes = [];

    for (const item of entryCache.values()) {
      item.poseGroup.visible = false;
    }

    const startIdx = Math.max(0, centerIndex - MAX_WINDOW_RADIUS);
    const endIdx = Math.min(bottles.length - 1, centerIndex + MAX_WINDOW_RADIUS);

    for (let i = startIdx; i <= endIdx; i++) {
      const bottle = bottles[i];
      if (!bottle) continue;
      const entry = getOrCreateEntry(bottle);
      entry.poseGroup.visible = true;
      entry.hitMesh.userData.carouselIndex = i;
      activeHitMeshes.push(entry.hitMesh);
    }
  };

  const updatePose = (
    continuousPos: number,
    transitionFrac: number,
    spinDir: number,
    elapsed: number,
    hoveredBottleId: string | null,
    viewportAspect: number
  ) => {
    if (activeBottles.length === 0) return;

    const roundCenter = Math.round(continuousPos);
    const startIdx = Math.max(0, roundCenter - MAX_WINDOW_RADIUS);
    const endIdx = Math.min(activeBottles.length - 1, roundCenter + MAX_WINDOW_RADIUS);

    // Ensure sliding window covers nearest visible neighbors cleanly during swipe
    for (const item of entryCache.values()) {
      item.poseGroup.visible = false;
    }

    const aspectScale = THREE.MathUtils.clamp(viewportAspect / 2.25, 0.56, 1.15);
    const easeFrac = easeOutQuart(transitionFrac);
    const isGliding = transitionFrac < 0.999;

    const refreshedHits: THREE.Mesh[] = [];

    for (let i = startIdx; i <= endIdx; i++) {
      const bottle = activeBottles[i];
      if (!bottle) continue;
      const entry = getOrCreateEntry(bottle);
      entry.poseGroup.visible = true;
      entry.hitMesh.userData.carouselIndex = i;
      refreshedHits.push(entry.hitMesh);

      const d = i - continuousPos;
      const absD = Math.abs(d);
      const signD = d === 0 ? 0 : d > 0 ? 1 : -1;

      // Slot X position & vertical stepping
      const slotX = signD * lerpTable(SLOT_X_DESKTOP, absD) * aspectScale;
      const scale = lerpTable(SLOT_SCALE, absD);
      const slotY = 0.22 - (1 - scale) * 0.24;
      const slotZ = -absD * 0.38;

      entry.poseGroup.position.set(slotX, slotY, slotZ);
      entry.poseGroup.scale.setScalar(scale);

      // Outward lean: left bottles tilt left (+Z), right bottles tilt right (-Z)
      const baseTiltDeg =
        -signD * (12 * Math.min(absD, 1) + 2 * Math.max(absD - 1, 0));
      let rz = THREE.MathUtils.degToRad(baseTiltDeg);

      // Center settle sway: sin(2π * frac) * (1 - frac) * 5°
      if (absD < 0.5 && isGliding) {
        const swayDeg =
          Math.sin(Math.PI * 2 * transitionFrac) * (1 - transitionFrac) * 5 * (spinDir || 1);
        rz += THREE.MathUtils.degToRad(swayDeg);
      }
      entry.poseGroup.rotation.set(0, 0, rz);

      // 360-degree Y spin while sliding, settling with subtle inward angle
      const glideSpin = isGliding
        ? -Math.PI * 2 * (1 - easeFrac) * (spinDir || 1)
        : 0;
      const settleYaw = -THREE.MathUtils.clamp(d * 0.22, -0.5, 0.5);
      const idleBreath = absD < 0.35 && !isGliding ? Math.sin(elapsed * 0.95) * 0.08 : 0;
      entry.spinGroup.rotation.set(0, glideSpin + settleYaw + idleBreath, 0);

      // Progressive brightness attenuation for flanking bottles
      const hoveredBoost =
        hoveredBottleId === bottle.id && absD > 0.35 ? 0.24 : 0;
      const brightness = Math.min(
        1,
        Math.max(
          0.22,
          THREE.MathUtils.lerp(1.0, 0.36, Math.min(1, absD)) -
            0.04 * Math.max(absD - 1, 0) +
            hoveredBoost
        )
      );

      for (const m of entry.dimmableMaterials) {
        if (m.baseColor && m.material.color) {
          _tmpColor.copy(m.baseColor).multiplyScalar(brightness);
          m.material.color.copy(_tmpColor);
        }
        if (typeof m.material.emissiveIntensity === 'number') {
          m.material.emissiveIntensity = m.baseEmissiveIntensity * brightness;
        }
      }
    }

    activeHitMeshes = refreshedHits;
  };

  const dispose = () => {
    for (const entry of entryCache.values()) {
      rootGroup.remove(entry.poseGroup);
      entry.built.dispose();
    }
    entryCache.clear();
    sharedHitGeo.dispose();
    sharedHitMat.dispose();
    activeBottles = [];
    activeHitMeshes = [];
  };

  return {
    rootGroup,
    get hitMeshes() {
      return activeHitMeshes;
    },
    syncLine,
    updatePose,
    dispose,
  };
}
