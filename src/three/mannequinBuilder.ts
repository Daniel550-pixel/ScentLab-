import * as THREE from 'three';
import { PulsePointId } from '../utils/sprayProtocolEngine';

export interface PulsePointNode {
  id: PulsePointId;
  beacons: THREE.Mesh[];
  rings: THREE.Mesh[];
  colliders: THREE.Mesh[];
  basePositions: THREE.Vector3[];
}

export interface BuiltMannequinResult {
  group: THREE.Group;
  pulseNodes: Record<PulsePointId, PulsePointNode>;
  allColliders: THREE.Mesh[];
  dispose: () => void;
}

export function buildAtelierMannequin(): BuiltMannequinResult {
  const group = new THREE.Group();
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  // Distinct PBR materials across silhouette scales (roughness varies >= 0.25)
  const formMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#271c15'),
      roughness: 0.62,
      metalness: 0.06,
      clearcoat: 0.14,
      clearcoatRoughness: 0.45,
    })
  );

  const plinthWoodMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color('#180f0a'),
      roughness: 0.72,
      metalness: 0.05,
    })
  );

  const brassMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color('#d4a359'),
      roughness: 0.22,
      metalness: 0.88,
    })
  );

  // 1. Pedestal base & brushed brass collar
  const plinthGeo = trackGeo(new THREE.CylinderGeometry(0.42, 0.48, 0.12, 36));
  const plinth = new THREE.Mesh(plinthGeo, plinthWoodMat);
  plinth.position.y = 0.06;
  plinth.receiveShadow = true;
  group.add(plinth);

  const brassRingGeo = trackGeo(new THREE.TorusGeometry(0.42, 0.014, 14, 48));
  const brassRing = new THREE.Mesh(brassRingGeo, brassMat);
  brassRing.rotation.x = Math.PI / 2;
  brassRing.position.y = 0.122;
  group.add(brassRing);

  const stemGeo = trackGeo(new THREE.CylinderGeometry(0.055, 0.075, 0.24, 24));
  const stem = new THREE.Mesh(stemGeo, brassMat);
  stem.position.y = 0.24;
  stem.castShadow = true;
  group.add(stem);

  // 2. Sculpted upper torso + chest + waist (LatheGeometry)
  const torsoProfile: THREE.Vector2[] = [
    new THREE.Vector2(0.0, 0.34),
    new THREE.Vector2(0.24, 0.36),
    new THREE.Vector2(0.28, 0.56),
    new THREE.Vector2(0.35, 0.84),
    new THREE.Vector2(0.37, 1.04),
    new THREE.Vector2(0.29, 1.19),
    new THREE.Vector2(0.14, 1.27),
    new THREE.Vector2(0.0, 1.28),
  ];
  const torsoGeo = trackGeo(new THREE.LatheGeometry(torsoProfile, 40));
  const torso = new THREE.Mesh(torsoGeo, formMat);
  torso.scale.set(1.06, 1.0, 0.66);
  torso.castShadow = true;
  torso.receiveShadow = true;
  group.add(torso);

  // Brass neck-collar seam accent (tailor bust ring)
  const collarRingGeo = trackGeo(new THREE.TorusGeometry(0.135, 0.01, 12, 36));
  const collarRing = new THREE.Mesh(collarRingGeo, brassMat);
  collarRing.rotation.x = Math.PI / 2;
  collarRing.position.set(0, 1.275, 0.01);
  group.add(collarRing);

  // 3. Neck column
  const neckProfile: THREE.Vector2[] = [
    new THREE.Vector2(0.132, 1.27),
    new THREE.Vector2(0.105, 1.36),
    new THREE.Vector2(0.098, 1.47),
    new THREE.Vector2(0.112, 1.54),
  ];
  const neckGeo = trackGeo(new THREE.LatheGeometry(neckProfile, 32));
  const neck = new THREE.Mesh(neckGeo, formMat);
  neck.scale.set(1.0, 1.0, 0.94);
  neck.castShadow = true;
  group.add(neck);

  // 4. Sculpted Head & Jaw + Ear ridges
  const headProfile: THREE.Vector2[] = [
    new THREE.Vector2(0.0, 1.49),
    new THREE.Vector2(0.095, 1.52),
    new THREE.Vector2(0.145, 1.62),
    new THREE.Vector2(0.16, 1.74),
    new THREE.Vector2(0.148, 1.86),
    new THREE.Vector2(0.095, 1.94),
    new THREE.Vector2(0.0, 1.965),
  ];
  const headGeo = trackGeo(new THREE.LatheGeometry(headProfile, 36));
  const head = new THREE.Mesh(headGeo, formMat);
  head.scale.set(0.92, 1.0, 1.08);
  head.position.set(0, 0, 0.02);
  head.castShadow = true;
  group.add(head);

  // Subtle nose bridge & ear silhouettes so "behind ears" is unmistakably clear
  const earGeo = trackGeo(new THREE.SphereGeometry(0.036, 16, 14));
  [-1, 1].forEach((side) => {
    const ear = new THREE.Mesh(earGeo, formMat);
    ear.scale.set(0.42, 1.25, 0.72);
    ear.position.set(side * 0.146, 1.69, 0.005);
    group.add(ear);
  });

  // 5. Shoulders + Articulated Upper & Forearms showing both wrists cleanly
  const shoulderCapGeo = trackGeo(new THREE.SphereGeometry(0.11, 20, 18));
  const upperArmGeo = trackGeo(new THREE.CylinderGeometry(0.088, 0.068, 0.48, 20));
  const forearmGeo = trackGeo(new THREE.CylinderGeometry(0.066, 0.048, 0.44, 20));
  const handGeo = trackGeo(new THREE.SphereGeometry(0.054, 18, 14));

  const wristPositions: THREE.Vector3[] = [];

  [-1, 1].forEach((side) => {
    const shoulderCap = new THREE.Mesh(shoulderCapGeo, formMat);
    shoulderCap.position.set(side * 0.39, 1.12, 0);
    shoulderCap.castShadow = true;
    group.add(shoulderCap);

    // Shoulder brass seam ring
    const armRingGeo = trackGeo(new THREE.TorusGeometry(0.094, 0.007, 10, 28));
    const armRing = new THREE.Mesh(armRingGeo, brassMat);
    armRing.rotation.y = Math.PI / 2;
    armRing.rotation.x = side * 0.28;
    armRing.position.set(side * 0.36, 1.11, 0);
    group.add(armRing);

    // Upper arm angled slightly outward & down
    const upperArm = new THREE.Mesh(upperArmGeo, formMat);
    upperArm.position.set(side * 0.45, 0.89, 0.03);
    upperArm.rotation.z = side * 0.2;
    upperArm.rotation.x = -0.15;
    upperArm.castShadow = true;
    group.add(upperArm);

    // Elbow joint sphere
    const elbow = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.068, 16, 14)),
      formMat
    );
    elbow.position.set(side * 0.495, 0.66, 0.075);
    group.add(elbow);

    // Forearm bent forward so inner wrist faces viewer cleanly
    const forearm = new THREE.Mesh(forearmGeo, formMat);
    forearm.position.set(side * 0.44, 0.67, 0.27);
    forearm.rotation.x = Math.PI * 0.46;
    forearm.rotation.z = -side * 0.24;
    forearm.castShadow = true;
    group.add(forearm);

    // Hand
    const hand = new THREE.Mesh(handGeo, formMat);
    hand.scale.set(0.75, 0.55, 1.35);
    hand.position.set(side * 0.37, 0.685, 0.51);
    group.add(hand);

    // Inner wrist coordinate slightly atop forearm near hand
    wristPositions.push(new THREE.Vector3(side * 0.395, 0.72, 0.42));
  });

  // 6. Interactive Pulse Point Beacons, Halo Rings & Invisible Raycast Colliders
  const beaconGeo = trackGeo(new THREE.SphereGeometry(0.028, 18, 16));
  const ringGeo = trackGeo(new THREE.TorusGeometry(0.056, 0.007, 12, 32));
  const colliderGeo = trackGeo(new THREE.SphereGeometry(0.115, 12, 10));

  const pointCoords: Record<PulsePointId, { positions: THREE.Vector3[]; ringRotations: THREE.Euler[] }> = {
    neck: {
      positions: [
        new THREE.Vector3(-0.088, 1.38, 0.078),
        new THREE.Vector3(0.088, 1.38, 0.078),
      ],
      ringRotations: [
        new THREE.Euler(0, -0.58, 0),
        new THREE.Euler(0, 0.58, 0),
      ],
    },
    behind_ears: {
      positions: [
        new THREE.Vector3(-0.145, 1.65, -0.055),
        new THREE.Vector3(0.145, 1.65, -0.055),
      ],
      ringRotations: [
        new THREE.Euler(0, -Math.PI * 0.68, 0),
        new THREE.Euler(0, Math.PI * 0.68, 0),
      ],
    },
    wrist: {
      positions: wristPositions,
      ringRotations: [
        new THREE.Euler(-Math.PI / 2, 0, 0),
        new THREE.Euler(-Math.PI / 2, 0, 0),
      ],
    },
    chest: {
      positions: [new THREE.Vector3(0, 1.07, 0.245)],
      ringRotations: [new THREE.Euler(-0.18, 0, 0)],
    },
  };

  const pulseNodes = {} as Record<PulsePointId, PulsePointNode>;
  const allColliders: THREE.Mesh[] = [];

  (Object.keys(pointCoords) as PulsePointId[]).forEach((id) => {
    const spec = pointCoords[id];
    const beacons: THREE.Mesh[] = [];
    const rings: THREE.Mesh[] = [];
    const colliders: THREE.Mesh[] = [];

    spec.positions.forEach((pos, idx) => {
      const beaconMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: new THREE.Color('#fbbf24'),
          emissive: new THREE.Color('#f59e0b'),
          emissiveIntensity: 0.75,
          roughness: 0.25,
          metalness: 0.35,
        })
      );
      const beacon = new THREE.Mesh(beaconGeo, beaconMat);
      beacon.position.copy(pos);
      beacon.userData.pulsePointId = id;
      group.add(beacon);
      beacons.push(beacon);

      const ringMat = trackMat(
        new THREE.MeshBasicMaterial({
          color: new THREE.Color('#fde68a'),
          transparent: true,
          opacity: 0.85,
          side: THREE.DoubleSide,
        })
      );
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.position.copy(pos);
      ring.rotation.copy(spec.ringRotations[idx]);
      group.add(ring);
      rings.push(ring);

      const colliderMat = trackMat(
        new THREE.MeshBasicMaterial({
          visible: false,
        })
      );
      const collider = new THREE.Mesh(colliderGeo, colliderMat);
      collider.position.copy(pos);
      collider.layers.set(1);
      collider.userData.pulsePointId = id;
      group.add(collider);
      colliders.push(collider);
      allColliders.push(collider);
    });

    pulseNodes[id] = {
      id,
      beacons,
      rings,
      colliders,
      basePositions: spec.positions.map((p) => p.clone()),
    };
  });

  // Ground center at y = 0
  group.position.y = 0;

  return {
    group,
    pulseNodes,
    allColliders,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
