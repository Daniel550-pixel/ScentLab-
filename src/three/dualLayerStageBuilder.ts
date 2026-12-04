import * as THREE from 'three';
import { Fragrance } from '../types/fragrance';
import { buildPerfumeBottleGroup, BuiltBottleResult } from './bottleBuilder';
import { getNoteMeta } from '../utils/layeringEngine';

export interface DualLayerStageController {
  rootGroup: THREE.Group;
  hitMeshes: THREE.Mesh[];
  setPair: (base: Fragrance, topLift: Fragrance) => void;
  updateFrame: (params: {
    elapsed: number;
    delta: number;
    pointerX: number;
    pointerY: number;
    hoveredRole: 'base' | 'top' | null;
    timeHours: number;
    baseSprays: number;
    topSprays: number;
  }) => void;
  dispose: () => void;
}

interface IngredientClusterNode {
  object: THREE.Group;
  materials: THREE.MeshPhysicalMaterial[];
  role: 'base' | 'top';
  baseOffset: THREE.Vector3;
  orbitPhase: number;
  rotSpeed: THREE.Vector3;
  baseScale: number;
}

const _tmpVec = new THREE.Vector3();

function buildCompositeIngredientCluster(
  noteName: string,
  noteIndex: number,
  track: <T extends { dispose: () => void }>(item: T) => T
): { group: THREE.Group; materials: THREE.MeshPhysicalMaterial[] } {
  const noteLower = noteName.toLowerCase();
  const meta = getNoteMeta(noteName, noteIndex);
  const group = new THREE.Group();
  const materials: THREE.MeshPhysicalMaterial[] = [];

  const makeMat = (
    colorHex: string,
    opts?: { roughness?: number; metalness?: number; emissiveIntensity?: number; clearcoat?: number }
  ) => {
    const m = track(
      new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(colorHex),
        emissive: new THREE.Color(colorHex),
        emissiveIntensity: opts?.emissiveIntensity ?? 0.24,
        roughness: opts?.roughness ?? 0.34,
        metalness: opts?.metalness ?? 0.08,
        clearcoat: opts?.clearcoat ?? 0.55,
        clearcoatRoughness: 0.22,
      })
    );
    materials.push(m);
    return m;
  };

  // 1. Citrus slices (mandarin, bergamot, citrus, lemon, grapefruit)
  if (
    noteLower.includes('mandarijn') ||
    noteLower.includes('bergamot') ||
    noteLower.includes('citrus') ||
    noteLower.includes('citroen') ||
    noteLower.includes('grapefruit')
  ) {
    const rindColor = noteLower.includes('mandarijn')
      ? '#EA580C'
      : noteLower.includes('bergamot')
      ? '#65A30D'
      : '#F59E0B';
    const pulpColor = noteLower.includes('mandarijn') ? '#FB923C' : '#FACC15';

    const rindMat = makeMat(rindColor, { roughness: 0.45, clearcoat: 0.7 });
    const pithMat = makeMat('#FEF3C7', { roughness: 0.7, clearcoat: 0.15, emissiveIntensity: 0.1 });
    const pulpMat = makeMat(pulpColor, { roughness: 0.18, clearcoat: 0.9 });

    const rind = new THREE.Mesh(
      track(new THREE.TorusGeometry(0.145, 0.022, 10, 24)),
      rindMat
    );
    rind.rotation.x = Math.PI / 2;
    group.add(rind);

    const pith = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.135, 0.135, 0.026, 20)),
      pithMat
    );
    group.add(pith);

    const pulp = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.12, 0.12, 0.032, 16)),
      pulpMat
    );
    group.add(pulp);

    group.rotation.set(0.65, 0.2, 0.25);
    return { group, materials };
  }

  // 2. Ginger root (knobby branched rhizome segments)
  if (noteLower.includes('gember')) {
    const gingerMat = makeMat('#D9B382', { roughness: 0.62, clearcoat: 0.25 });
    const cutMat = makeMat('#FDE68A', { roughness: 0.28, clearcoat: 0.65 });

    const mainSeg = new THREE.Mesh(
      track(new THREE.CapsuleGeometry(0.048, 0.14, 6, 12)),
      gingerMat
    );
    mainSeg.rotation.z = 0.55;
    group.add(mainSeg);

    const branch1 = new THREE.Mesh(
      track(new THREE.CapsuleGeometry(0.038, 0.09, 6, 12)),
      gingerMat
    );
    branch1.position.set(0.065, 0.04, 0.02);
    branch1.rotation.set(0.3, 0.2, -0.45);
    group.add(branch1);

    const sliceTip = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.042, 0.042, 0.02, 14)),
      cutMat
    );
    sliceTip.position.set(-0.075, -0.055, 0);
    sliceTip.rotation.z = 0.55;
    group.add(sliceTip);

    return { group, materials };
  }

  // 3. Coffee beans (twin-lobed roasted Arabica beans)
  if (noteLower.includes('koffie') || noteLower.includes('qahwa') || noteLower.includes('cacao')) {
    const beanMat = makeMat('#3B1D0E', { roughness: 0.3, clearcoat: 0.65 });
    const highlightMat = makeMat('#78350F', { roughness: 0.4, emissiveIntensity: 0.28 });

    for (const side of [-1, 1]) {
      const lobe = new THREE.Mesh(
        track(new THREE.SphereGeometry(0.068, 14, 12)),
        side === -1 ? beanMat : highlightMat
      );
      lobe.scale.set(0.62, 1.35, 0.72);
      lobe.position.set(side * 0.026, 0, 0);
      group.add(lobe);
    }

    const secondBean = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.055, 12, 10)),
      beanMat
    );
    secondBean.scale.set(0.85, 1.25, 0.65);
    secondBean.position.set(0.09, -0.045, -0.04);
    secondBean.rotation.set(0.4, 0.5, 0.7);
    group.add(secondBean);

    return { group, materials };
  }

  // 4. Cinnamon bark (double-scroll rolled spice quill sticks)
  if (noteLower.includes('kaneel') || noteLower.includes('kardemom') || noteLower.includes('peper')) {
    const barkMat = makeMat('#92400E', { roughness: 0.55, clearcoat: 0.2 });
    const innerScrollMat = makeMat('#B45309', { roughness: 0.45, emissiveIntensity: 0.28 });

    for (const offset of [-0.032, 0.032]) {
      const scroll = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.034, 0.036, 0.26, 14, 1, true)),
        offset < 0 ? barkMat : innerScrollMat
      );
      scroll.position.set(offset, 0, 0);
      scroll.rotation.z = offset * 1.4;
      group.add(scroll);
    }

    // Extra spice pod for cardamom / pepper accent
    const pod = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.042, 12, 10)),
      makeMat(meta.color, { roughness: 0.4 })
    );
    pod.scale.set(0.8, 1.3, 0.8);
    pod.position.set(0.07, -0.06, 0.05);
    group.add(pod);

    return { group, materials };
  }

  // 5. Raspberry (drupelet berry cluster + calyx leaves)
  if (noteLower.includes('framboos') || noteLower.includes('kers') || noteLower.includes('mango')) {
    const berryColor = noteLower.includes('mango') ? '#F59E0B' : '#BE123C';
    const berryMat = makeMat(berryColor, { roughness: 0.25, clearcoat: 0.8 });
    const leafMat = makeMat('#15803D', { roughness: 0.5, clearcoat: 0.25 });

    if (noteLower.includes('mango')) {
      const cube1 = new THREE.Mesh(track(new THREE.BoxGeometry(0.11, 0.11, 0.11)), berryMat);
      cube1.rotation.set(0.3, 0.5, 0.2);
      group.add(cube1);
      const cube2 = new THREE.Mesh(track(new THREE.BoxGeometry(0.085, 0.085, 0.085)), berryMat);
      cube2.position.set(0.075, 0.055, -0.02);
      cube2.rotation.set(-0.2, 0.7, 0.4);
      group.add(cube2);
    } else {
      const coords: Array<[number, number, number]> = [
        [0, 0.045, 0],
        [0.04, 0, 0.03],
        [-0.04, 0, 0.03],
        [0.035, -0.045, -0.02],
        [-0.035, -0.045, -0.02],
        [0, -0.05, 0.038],
      ];
      for (const [bx, by, bz] of coords) {
        const drupe = new THREE.Mesh(track(new THREE.SphereGeometry(0.046, 10, 8)), berryMat);
        drupe.position.set(bx, by, bz);
        group.add(drupe);
      }
      const calyx = new THREE.Mesh(track(new THREE.ConeGeometry(0.055, 0.04, 5)), leafMat);
      calyx.position.y = 0.085;
      group.add(calyx);
    }
    return { group, materials };
  }

  // 6. Tea leaves (twisted dark-emerald tea blades)
  if (noteLower.includes('thee') || noteLower.includes('eikenmos')) {
    const leafMat = makeMat('#14532D', { roughness: 0.46, clearcoat: 0.35 });
    const tipMat = makeMat('#22C55E', { roughness: 0.4, emissiveIntensity: 0.22 });

    for (let i = 0; i < 3; i++) {
      const blade = new THREE.Mesh(
        track(new THREE.SphereGeometry(0.09, 12, 10)),
        i === 0 ? tipMat : leafMat
      );
      blade.scale.set(0.38, 1.45, 0.14);
      blade.position.set((i - 1) * 0.045, (i % 2) * 0.03, (i - 1) * 0.02);
      blade.rotation.set(0.3 * i, 0.6 * i, -0.45 + i * 0.4);
      group.add(blade);
    }
    return { group, materials };
  }

  // 7. Sandalwood / Guaiac / Woods (beveled wood blocks)
  if (noteLower.includes('hout') || noteLower.includes('sandel') || noteLower.includes('cognac')) {
    const woodMat = makeMat(noteLower.includes('cognac') ? '#7F1D1D' : '#854D0E', {
      roughness: 0.52,
      clearcoat: 0.3,
    });
    const chip1 = new THREE.Mesh(track(new THREE.BoxGeometry(0.08, 0.22, 0.055)), woodMat);
    chip1.rotation.z = 0.32;
    group.add(chip1);

    const chip2 = new THREE.Mesh(track(new THREE.BoxGeometry(0.065, 0.17, 0.045)), woodMat);
    chip2.position.set(0.06, -0.02, 0.035);
    chip2.rotation.set(0.3, 0.4, -0.5);
    group.add(chip2);

    return { group, materials };
  }

  // 8. Amber resin / Ambroxan / Vanilla pod / Tonka / Praline (faceted crystalline resin cluster)
  const crystalMat = makeMat(meta.color, {
    roughness: 0.16,
    metalness: 0.14,
    clearcoat: 0.9,
    emissiveIntensity: 0.3,
  });
  const shard1 = new THREE.Mesh(track(new THREE.OctahedronGeometry(0.1, 0)), crystalMat);
  shard1.scale.set(0.95, 1.25, 0.85);
  group.add(shard1);

  const shard2 = new THREE.Mesh(track(new THREE.OctahedronGeometry(0.065, 0)), crystalMat);
  shard2.position.set(0.075, -0.04, 0.04);
  shard2.rotation.set(0.6, 0.4, -0.4);
  group.add(shard2);

  return { group, materials };
}

export function createDualLayerStageController(options: {
  isSoftwareGl: boolean;
  maxAnisotropy: number;
}): DualLayerStageController {
  const rootGroup = new THREE.Group();
  const rigGroup = new THREE.Group();
  rootGroup.add(rigGroup);

  const baseAnchorGroup = new THREE.Group();
  baseAnchorGroup.position.set(-0.92, 0, -0.06);
  rigGroup.add(baseAnchorGroup);

  const topLiftGroup = new THREE.Group();
  topLiftGroup.position.set(0.92, 0.04, 0.12);
  rigGroup.add(topLiftGroup);

  const sharedDisposables: Array<{ dispose: () => void }> = [];
  const trackShared = <T extends { dispose: () => void }>(item: T): T => {
    sharedDisposables.push(item);
    return item;
  };

  // Sculpted obsidian-brass dual pedestals for grounded physical optics
  const plinthGeo = trackShared(new THREE.CylinderGeometry(0.62, 0.68, 0.06, 48));
  const plinthMat = trackShared(
    new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#091629'),
      metalness: 0.42,
      roughness: 0.28,
      clearcoat: 0.8,
      clearcoatRoughness: 0.14,
    })
  );

  const rimGeo = trackShared(new THREE.TorusGeometry(0.625, 0.008, 10, 48));
  rimGeo.rotateX(Math.PI / 2);
  const rimMatBase = trackShared(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color('#d4af37'),
      emissive: new THREE.Color('#b45309'),
      emissiveIntensity: 0.35,
      metalness: 0.9,
      roughness: 0.2,
    })
  );
  const rimMatTop = trackShared(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color('#bae6fd'),
      emissive: new THREE.Color('#0ea5e9'),
      emissiveIntensity: 0.35,
      metalness: 0.9,
      roughness: 0.2,
    })
  );

  // Expanding 4D sillage projection rings on stage floor
  const sillageGeo = trackShared(new THREE.RingGeometry(0.68, 0.715, 48));
  sillageGeo.rotateX(-Math.PI / 2);
  const sillageMatBase = trackShared(
    new THREE.MeshBasicMaterial({
      color: new THREE.Color('#d4af37'),
      transparent: true,
      opacity: 0.34,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  const sillageMatTop = trackShared(
    new THREE.MeshBasicMaterial({
      color: new THREE.Color('#7dd3fc'),
      transparent: true,
      opacity: 0.34,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );

  const basePlinth = new THREE.Mesh(plinthGeo, plinthMat);
  basePlinth.position.y = -0.032;
  basePlinth.receiveShadow = !options.isSoftwareGl;
  baseAnchorGroup.add(basePlinth);

  const baseRim = new THREE.Mesh(rimGeo, rimMatBase);
  baseRim.position.y = 0.0;
  baseAnchorGroup.add(baseRim);

  const baseSillageRing = new THREE.Mesh(sillageGeo, sillageMatBase);
  baseSillageRing.position.y = -0.058;
  baseAnchorGroup.add(baseSillageRing);

  const topPlinth = new THREE.Mesh(plinthGeo, plinthMat);
  topPlinth.position.y = -0.032;
  topPlinth.receiveShadow = !options.isSoftwareGl;
  topLiftGroup.add(topPlinth);

  const topRim = new THREE.Mesh(rimGeo, rimMatTop);
  topRim.position.y = 0.0;
  topLiftGroup.add(topRim);

  const topSillageRing = new THREE.Mesh(sillageGeo, sillageMatTop);
  topSillageRing.position.y = -0.058;
  topLiftGroup.add(topSillageRing);

  // Hitboxes for hover & click interaction
  const hitGeo = trackShared(new THREE.BoxGeometry(1.15, 2.1, 1.15));
  const hitMat = trackShared(
    new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      depthWrite: false,
    })
  );
  const baseHitMesh = new THREE.Mesh(hitGeo, hitMat);
  baseHitMesh.position.set(0, 0.9, 0);
  baseHitMesh.userData.layerRole = 'base';
  baseAnchorGroup.add(baseHitMesh);

  const topHitMesh = new THREE.Mesh(hitGeo, hitMat);
  topHitMesh.position.set(0, 0.9, 0);
  topHitMesh.userData.layerRole = 'top';
  topLiftGroup.add(topHitMesh);

  let builtBase: BuiltBottleResult | null = null;
  let builtTop: BuiltBottleResult | null = null;
  const ingredientGroup = new THREE.Group();
  rigGroup.add(ingredientGroup);

  let ingredientNodes: IngredientClusterNode[] = [];
  let ingredientDisposables: Array<{ dispose: () => void }> = [];

  const clearPair = () => {
    if (builtBase) {
      baseAnchorGroup.remove(builtBase.group);
      builtBase.dispose();
      builtBase = null;
    }
    if (builtTop) {
      topLiftGroup.remove(builtTop.group);
      builtTop.dispose();
      builtTop = null;
    }
    while (ingredientGroup.children.length > 0) {
      ingredientGroup.remove(ingredientGroup.children[0]);
    }
    ingredientDisposables.forEach((d) => d.dispose());
    ingredientDisposables = [];
    ingredientNodes = [];
  };

  const spawnIngredientsForBottle = (
    fragrance: Fragrance,
    role: 'base' | 'top',
    anchorX: number,
    anchorZ: number
  ) => {
    const notes = fragrance.notes.slice(0, 5);
    const trackLocal = <T extends { dispose: () => void }>(item: T): T => {
      ingredientDisposables.push(item);
      return item;
    };

    notes.forEach((noteName, idx) => {
      const built = buildCompositeIngredientCluster(noteName, idx, trackLocal);

      // Fan composite ingredient clusters BEHIND and around the bottle base/flanks
      const angle =
        role === 'base'
          ? Math.PI * 0.72 + idx * 0.42
          : Math.PI * 0.28 - idx * 0.42;
      const radius = 0.74 + (idx % 2) * 0.24;
      const x = anchorX + Math.cos(angle) * radius;
      const z = anchorZ - 0.36 - Math.abs(Math.sin(angle)) * 0.34;
      const y = role === 'base' ? 0.28 + idx * 0.22 : 0.46 + idx * 0.22;

      built.group.position.set(x, y, z);
      built.group.rotation.set(idx * 0.45, idx * 0.85, idx * 0.25);
      ingredientGroup.add(built.group);

      ingredientNodes.push({
        object: built.group,
        materials: built.materials,
        role,
        baseOffset: new THREE.Vector3(x, y, z),
        orbitPhase: idx * 1.25 + (role === 'top' ? Math.PI : 0),
        rotSpeed: new THREE.Vector3(0.32 + idx * 0.06, 0.44 + idx * 0.05, 0.2),
        baseScale: role === 'base' ? 1.04 : 0.96,
      });
    });
  };

  const setPair = (base: Fragrance, topLift: Fragrance) => {
    clearPair();

    builtBase = buildPerfumeBottleGroup(base, {
      isSoftwareGl: options.isSoftwareGl,
      maxAnisotropy: options.maxAnisotropy,
      detailLevel: options.isSoftwareGl ? 'boutique' : 'studio',
    });
    builtBase.group.scale.setScalar(1.04);
    builtBase.group.rotation.y = 0.22;
    baseAnchorGroup.add(builtBase.group);

    builtTop = buildPerfumeBottleGroup(topLift, {
      isSoftwareGl: options.isSoftwareGl,
      maxAnisotropy: options.maxAnisotropy,
      detailLevel: options.isSoftwareGl ? 'boutique' : 'studio',
    });
    builtTop.group.scale.setScalar(0.94);
    builtTop.group.rotation.y = -0.24;
    topLiftGroup.add(builtTop.group);

    spawnIngredientsForBottle(base, 'base', -0.92, -0.06);
    spawnIngredientsForBottle(topLift, 'top', 0.92, 0.12);
  };

  const updateFrame: DualLayerStageController['updateFrame'] = ({
    elapsed,
    delta,
    pointerX,
    pointerY,
    hoveredRole,
    timeHours,
    baseSprays,
    topSprays,
  }) => {
    // 1. Subtle physical pointer parallax tilt on stage rig
    const targetRotY = pointerX * 0.15;
    const targetRotX = -pointerY * 0.065;
    rigGroup.rotation.y = THREE.MathUtils.damp(rigGroup.rotation.y, targetRotY, 6, delta);
    rigGroup.rotation.x = THREE.MathUtils.damp(rigGroup.rotation.x, targetRotX, 6, delta);

    // 2. Smooth hover elevation + subtle ratio micro-scale
    const baseElevTarget = hoveredRole === 'base' ? 0.12 : 0;
    const topElevTarget = hoveredRole === 'top' ? 0.16 : 0.04;
    baseAnchorGroup.position.y = THREE.MathUtils.damp(
      baseAnchorGroup.position.y,
      baseElevTarget,
      8,
      delta
    );
    topLiftGroup.position.y = THREE.MathUtils.damp(
      topLiftGroup.position.y,
      topElevTarget,
      8,
      delta
    );

    if (builtBase) {
      const targetScale = 1.02 + baseSprays * 0.025 + (hoveredRole === 'base' ? 0.03 : 0);
      const nextS = THREE.MathUtils.damp(builtBase.group.scale.x, targetScale, 7, delta);
      builtBase.group.scale.setScalar(nextS);
      builtBase.group.rotation.y = 0.22 + Math.sin(elapsed * 0.55) * 0.08;
    }
    if (builtTop) {
      const targetScale = 0.92 + topSprays * 0.022 + (hoveredRole === 'top' ? 0.03 : 0);
      const nextS = THREE.MathUtils.damp(builtTop.group.scale.x, targetScale, 7, delta);
      builtTop.group.scale.setScalar(nextS);
      builtTop.group.rotation.y = -0.24 - Math.sin(elapsed * 0.62) * 0.08;
    }

    // 3. 4D 12-Hour Wear Timeline Progression (0h Opening -> 2h Heart -> 6h Dry-Down -> 10h+ Skin)
    const topDominance =
      timeHours <= 2.0
        ? 1.22 - timeHours * 0.05
        : Math.max(0.5, 1.12 - ((timeHours - 2.0) / 10.0) * 0.62);
    const baseDominance =
      timeHours <= 2.5
        ? 0.84 + (timeHours / 2.5) * 0.32
        : timeHours <= 7.0
        ? 1.22
        : Math.max(0.75, 1.22 - ((timeHours - 7.0) / 5.0) * 0.38);

    for (const node of ingredientNodes) {
      const roleMult = node.role === 'top' ? topDominance : baseDominance;
      const hoverBoost = hoveredRole === node.role ? 0.16 : 0;
      const bobY = Math.sin(elapsed * 1.15 + node.orbitPhase) * 0.065;
      const swayX = Math.cos(elapsed * 0.8 + node.orbitPhase) * 0.04;

      _tmpVec.set(
        node.baseOffset.x + swayX,
        node.baseOffset.y + bobY + hoverBoost,
        node.baseOffset.z + (roleMult - 1) * 0.28
      );
      node.object.position.lerp(_tmpVec, 1 - Math.exp(-7 * delta));
      node.object.rotation.x += node.rotSpeed.x * delta * 0.45;
      node.object.rotation.y += node.rotSpeed.y * delta * 0.45;

      const s = node.baseScale * (0.86 + roleMult * 0.22) + (hoveredRole === node.role ? 0.12 : 0);
      node.object.scale.setScalar(THREE.MathUtils.damp(node.object.scale.x, s, 8, delta));

      const targetGlow =
        (node.role === 'top' ? 0.2 * topDominance : 0.22 * baseDominance) +
        (hoveredRole === node.role ? 0.24 : 0);
      for (const mat of node.materials) {
        mat.emissiveIntensity = THREE.MathUtils.damp(mat.emissiveIntensity, targetGlow, 6, delta);
      }
    }

    // Animate floor sillage projection rings with 12-hour timeline & spray counts
    const baseRingScale = 0.92 + baseDominance * 0.22 + (baseSprays - 2) * 0.06 + Math.sin(elapsed * 1.4) * 0.02;
    const topRingScale = 0.92 + topDominance * 0.24 + (topSprays - 3) * 0.05 + Math.cos(elapsed * 1.6) * 0.02;
    baseSillageRing.scale.setScalar(THREE.MathUtils.damp(baseSillageRing.scale.x, baseRingScale, 6, delta));
    topSillageRing.scale.setScalar(THREE.MathUtils.damp(topSillageRing.scale.x, topRingScale, 6, delta));
    sillageMatBase.opacity = 0.14 + baseDominance * 0.18;
    sillageMatTop.opacity = 0.14 + topDominance * 0.18;

    rimMatBase.emissiveIntensity = THREE.MathUtils.damp(
      rimMatBase.emissiveIntensity,
      0.28 * baseDominance + (hoveredRole === 'base' ? 0.35 : 0),
      6,
      delta
    );
    rimMatTop.emissiveIntensity = THREE.MathUtils.damp(
      rimMatTop.emissiveIntensity,
      0.28 * topDominance + (hoveredRole === 'top' ? 0.35 : 0),
      6,
      delta
    );
  };

  const dispose = () => {
    clearPair();
    sharedDisposables.forEach((d) => d.dispose());
  };

  return {
    rootGroup,
    hitMeshes: [baseHitMesh, topHitMesh],
    setPair,
    updateFrame,
    dispose,
  };
}
