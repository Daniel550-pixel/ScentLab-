import * as THREE from 'three';
import { Fragrance } from '../types/fragrance';
import { BottleVisualSpec, resolveBottleSpec } from './bottleArchetypes';
import {
  createBottleLabelTexture,
  createLeatherBumpTexture,
  createStripedTorsoTexture,
  createWalnutGrainTexture,
} from './proceduralTextures';
import {
  applyVintageCustomLabelTexture,
  createLaserEtchedGlassTexture,
} from './customLabelTextures';

export interface BuiltBottleResult {
  group: THREE.Group;
  capGroup: THREE.Group;
  spec: BottleVisualSpec;
  dispose: () => void;
}

export interface BuildBottleOptions {
  isSoftwareGl: boolean;
  maxAnisotropy: number;
  detailLevel?: 'studio' | 'boutique';
}

function roundedRectShape(w: number, d: number, r: number): THREE.Shape {
  const hw = w / 2;
  const hd = d / 2;
  const cr = Math.min(r, hw * 0.45, hd * 0.45);
  const shape = new THREE.Shape();
  shape.moveTo(-hw + cr, -hd);
  shape.lineTo(hw - cr, -hd);
  shape.quadraticCurveTo(hw, -hd, hw, -hd + cr);
  shape.lineTo(hw, hd - cr);
  shape.quadraticCurveTo(hw, hd, hw - cr, hd);
  shape.lineTo(-hw + cr, hd);
  shape.quadraticCurveTo(-hw, hd, -hw, hd - cr);
  shape.lineTo(-hw, -hd + cr);
  shape.quadraticCurveTo(-hw, -hd, -hw + cr, -hd);
  return shape;
}

function extrudeCentered(
  shape: THREE.Shape,
  depth: number,
  bevelSize = 0.035,
  bevelThickness = 0.035,
  bevelSegments = 3
): THREE.ExtrudeGeometry {
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: bevelSize > 0,
    bevelSize,
    bevelThickness,
    bevelSegments,
    curveSegments: 20,
  });
  geo.rotateX(-Math.PI / 2);
  geo.computeBoundingBox();
  if (geo.boundingBox) {
    const cx = (geo.boundingBox.min.x + geo.boundingBox.max.x) / 2;
    const cz = (geo.boundingBox.min.z + geo.boundingBox.max.z) / 2;
    const minY = geo.boundingBox.min.y;
    geo.translate(-cx, -minY, -cz);
  }
  geo.computeVertexNormals();
  return geo;
}

export function buildPerfumeBottleGroup(
  bottle: Fragrance,
  options: BuildBottleOptions
): BuiltBottleResult {
  const spec = resolveBottleSpec(bottle);
  const { isSoftwareGl, maxAnisotropy, detailLevel = 'studio' } = options;
  const isBoutique = detailLevel === 'boutique';

  const group = new THREE.Group();
  const capGroup = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];

  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const fill = Math.max(0.22, Math.min(0.92, bottle.liquidFill || 0.76));

  // Shared high-IOR beveled studio glass material factory
  const createGlassMaterial = (colorHex: string, opacity: number, clearcoat = 1) =>
    track(
      new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(colorHex),
        metalness: 0.03,
        roughness: 0.055,
        clearcoat,
        clearcoatRoughness: 0.045,
        ior: 1.56,
        reflectivity: 0.94,
        transparent: true,
        opacity: isSoftwareGl || isBoutique ? Math.max(0.36, Math.min(0.78, opacity)) : opacity,
        transmission: isSoftwareGl || isBoutique ? 0 : opacity < 0.65 ? 0.84 : 0.42,
        dispersion: isSoftwareGl || isBoutique ? 0 : opacity < 0.65 ? 0.42 : 0.18,
        thickness: 0.92,
        attenuationColor: new THREE.Color(colorHex),
        attenuationDistance: 1.65,
        depthWrite: opacity >= 0.85,
      })
    );

  const createSolidBodyMaterial = (
    colorHex: string,
    finish: BottleVisualSpec['finish'],
    mapTex?: THREE.Texture,
    bumpTex?: THREE.Texture
  ) =>
    track(
      new THREE.MeshPhysicalMaterial({
        color: mapTex ? new THREE.Color('#FFFFFF') : new THREE.Color(colorHex),
        map: mapTex || null,
        bumpMap: bumpTex || null,
        bumpScale: bumpTex ? 0.014 : 0,
        metalness: finish === 'metallic' ? 0.88 : finish === 'gloss_lacquer' ? 0.14 : 0.06,
        roughness:
          finish === 'metallic'
            ? 0.22
            : finish === 'matte_lacquer' || finish === 'leather_wrap'
            ? 0.62
            : 0.14,
        clearcoat: finish === 'gloss_lacquer' ? 0.95 : finish === 'matte_lacquer' ? 0.08 : 0.25,
        clearcoatRoughness: 0.12,
        anisotropy: finish === 'metallic' ? 0.75 : 0,
      })
    );

  const createMetalMaterial = (colorHex: string, roughness = 0.18, metalness = 0.94) =>
    track(
      new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(colorHex),
        metalness,
        roughness,
        clearcoat: 0.3,
        anisotropy: 0.8,
      })
    );

  const macerationRichness = Math.max(0, Math.min(1, bottle.macerationRichness ?? 0));

  const createLiquidMaterial = (colorHex: string) => {
    const baseColor = new THREE.Color(colorHex);
    if (macerationRichness > 0) {
      baseColor.offsetHSL(-macerationRichness * 0.015, macerationRichness * 0.14, -macerationRichness * 0.12);
    }
    return track(
      new THREE.MeshPhysicalMaterial({
        color: baseColor,
        metalness: 0.02,
        roughness: 0.08 - macerationRichness * 0.02,
        ior: 1.36 + macerationRichness * 0.04,
        transparent: true,
        opacity: 0.88 + macerationRichness * 0.06,
        clearcoat: 0.6,
        attenuationColor: baseColor.clone(),
        attenuationDistance: 0.9 - macerationRichness * 0.35,
      })
    );
  };

  const labelMat = track(
    new THREE.MeshStandardMaterial({
      roughness: 0.38,
      metalness: 0.18,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );

  if (bottle.customLabelStyle === 'laser_etched') {
    const etchedTex = track(
      createLaserEtchedGlassTexture(
        bottle,
        maxAnisotropy,
        isBoutique ? 256 : 512,
        spec.collarColor
      )
    );
    labelMat.map = etchedTex;
    labelMat.transparent = true;
    labelMat.depthWrite = false;
    labelMat.roughness = 0.16;
    labelMat.metalness = 0.62;
    labelMat.needsUpdate = true;
  } else if (bottle.provenance === 'custom') {
    applyVintageCustomLabelTexture(
      bottle,
      labelMat,
      maxAnisotropy,
      isBoutique ? 512 : 1024,
      track
    );
  } else {
    const labelTex = track(
      createBottleLabelTexture(bottle, spec, maxAnisotropy, isBoutique ? 256 : 512)
    );
    labelMat.map = labelTex;
    labelMat.needsUpdate = true;
  }

  const collarMat = createMetalMaterial(spec.collarColor, 0.16, 0.94);
  const capMat =
    spec.customCapFinish === 'smoked_crystal'
      ? createGlassMaterial(spec.capColor, 0.62, 1)
      : createMetalMaterial(spec.capColor, spec.capRoughness, spec.capMetalness);
  const accentMat = createMetalMaterial(spec.accentColor, 0.2, 0.9);
  const liquidMat = createLiquidMaterial(spec.liquidColor);

  const addShadowMesh = (geo: THREE.BufferGeometry, mat: THREE.Material, parent: THREE.Object3D = group) => {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = !isSoftwareGl && !isBoutique;
    mesh.receiveShadow = !isSoftwareGl && !isBoutique;
    parent.add(mesh);
    return mesh;
  };

  const addLabelPlaque = (
    width: number,
    height: number,
    yCenter: number,
    zPos: number,
    curvedRadius?: number
  ) => {
    if (curvedRadius) {
      const arcAngle = width / curvedRadius;
      const geo = track(
        new THREE.CylinderGeometry(
          curvedRadius,
          curvedRadius,
          height,
          24,
          1,
          true,
          -arcAngle / 2,
          arcAngle
        )
      );
      const plaque = new THREE.Mesh(geo, labelMat);
      plaque.position.set(0, yCenter, 0);
      plaque.renderOrder = 3;
      group.add(plaque);
    } else {
      const geo = track(new THREE.PlaneGeometry(width, height));
      const plaque = new THREE.Mesh(geo, labelMat);
      plaque.position.set(0, yCenter, zPos);
      plaque.renderOrder = 3;
      group.add(plaque);
    }
  };

  const addAtomizerNeck = (neckBaseY: number, radius = 0.13, height = 0.22) => {
    const neckGeo = track(new THREE.CylinderGeometry(radius, radius * 1.12, height * 0.55, 24));
    const neck = addShadowMesh(neckGeo, collarMat);
    neck.position.y = neckBaseY + height * 0.275;

    const nozzleGeo = track(new THREE.CylinderGeometry(radius * 0.68, radius * 0.68, height * 0.52, 20));
    const nozzle = addShadowMesh(nozzleGeo, collarMat);
    nozzle.position.y = neckBaseY + height * 0.72;

    const sprayDotGeo = track(new THREE.CylinderGeometry(0.022, 0.022, 0.02, 12));
    sprayDotGeo.rotateX(Math.PI / 2);
    const sprayDotMat = createMetalMaterial('#090B10', 0.2, 0.4);
    const sprayDot = new THREE.Mesh(sprayDotGeo, sprayDotMat);
    sprayDot.position.set(0, neckBaseY + height * 0.78, radius * 0.68 + 0.004);
    group.add(sprayDot);

    if (spec.isTranslucentBody) {
      const tubeGeo = track(new THREE.CylinderGeometry(spec.hasRedAtomizer ? 0.018 : 0.012, spec.hasRedAtomizer ? 0.018 : 0.012, neckBaseY * 0.88, 10));
      const tubeMat = track(
        new THREE.MeshPhysicalMaterial({
          color: spec.hasRedAtomizer ? 0xdc2626 : 0xe2e8f0,
          transparent: true,
          opacity: spec.hasRedAtomizer ? 0.92 : 0.36,
          roughness: 0.15,
        })
      );
      const tube = new THREE.Mesh(tubeGeo, tubeMat);
      tube.position.y = neckBaseY * 0.46;
      tube.renderOrder = 0;
      group.add(tube);
    }
  };

  // Helper to attach capGroup cleanly at top
  let capRestY = 1.5;

  switch (spec.archetype) {
    case 'dior_sauvage': {
      // Heavy rounded-base dark indigo glass cylinder + ribbed cylindrical cap
      const outerPts = [
        new THREE.Vector2(0, 0),
        new THREE.Vector2(0.36, 0),
        new THREE.Vector2(0.45, 0.08),
        new THREE.Vector2(0.47, 0.24),
        new THREE.Vector2(0.47, 1.32),
        new THREE.Vector2(0.43, 1.44),
        new THREE.Vector2(0.18, 1.49),
        new THREE.Vector2(0.18, 1.54),
        new THREE.Vector2(0, 1.54),
      ];
      const outerGeo = track(new THREE.LatheGeometry(outerPts, 40));
      const outerMat = spec.isTranslucentBody
        ? createGlassMaterial(spec.glassTint, spec.glassOpacity)
        : createSolidBodyMaterial(spec.bodyColor, spec.finish);
      const bodyMesh = addShadowMesh(outerGeo, outerMat);
      bodyMesh.renderOrder = 2;

      // Thick dark glass base slab
      const baseGeo = track(new THREE.CylinderGeometry(0.41, 0.35, 0.16, 36));
      const baseMesh = addShadowMesh(baseGeo, createGlassMaterial('#070B18', 0.85));
      baseMesh.position.y = 0.08;

      if (spec.isTranslucentBody) {
        const liqH = 1.05 * fill;
        const liqGeo = track(new THREE.CylinderGeometry(0.4, 0.39, liqH, 32));
        const liqMesh = new THREE.Mesh(liqGeo, liquidMat);
        liqMesh.position.y = 0.18 + liqH / 2;
        liqMesh.renderOrder = 1;
        group.add(liqMesh);
      }

      addLabelPlaque(0.56, 0.56, 0.84, 0.472, 0.473);
      addAtomizerNeck(1.52, 0.15, 0.22);

      // Ribbed magnetic black cap
      const capMainGeo = track(new THREE.CylinderGeometry(0.25, 0.26, 0.52, 32));
      const capMain = addShadowMesh(capMainGeo, capMat, capGroup);
      capMain.position.y = 0.26;
      for (let i = 0; i < 6; i++) {
        const ribGeo = track(new THREE.TorusGeometry(0.256, 0.011, 8, 32));
        ribGeo.rotateX(Math.PI / 2);
        const rib = new THREE.Mesh(ribGeo, collarMat);
        rib.position.y = 0.11 + i * 0.068;
        capGroup.add(rib);
      }
      const capTopDiscGeo = track(new THREE.CylinderGeometry(0.22, 0.22, 0.025, 28));
      const capTopDisc = new THREE.Mesh(capTopDiscGeo, collarMat);
      capTopDisc.position.y = 0.525;
      capGroup.add(capTopDisc);

      capRestY = 1.48;
      break;
    }

    case 'dior_homme': {
      // Heavy outer rectangular crystal + inner suspended glass chamber
      const outerGeo = track(extrudeCentered(roundedRectShape(0.96, 0.62, 0.06), 1.44, 0.03, 0.03));
      const outerMesh = addShadowMesh(outerGeo, createGlassMaterial('#F8FAFC', 0.34));
      outerMesh.renderOrder = 2;

      const innerH = 1.12;
      const innerGeo = track(extrudeCentered(roundedRectShape(0.72, 0.42, 0.04), innerH, 0.02, 0.02));
      const innerMesh = new THREE.Mesh(innerGeo, createGlassMaterial('#3B2A1E', 0.55));
      innerMesh.position.y = 0.2;
      innerMesh.renderOrder = 1;
      group.add(innerMesh);

      const liqH = 0.92 * fill;
      const liqGeo = track(new THREE.BoxGeometry(0.64, liqH, 0.34));
      const liqMesh = new THREE.Mesh(liqGeo, liquidMat);
      liqMesh.position.y = 0.24 + liqH / 2;
      liqMesh.renderOrder = 1;
      group.add(liqMesh);

      addLabelPlaque(0.54, 0.54, 0.85, 0.342);
      addAtomizerNeck(1.48, 0.12, 0.2);

      // Sleek glossy black cube cap with clear inner frame
      const capGeo = track(extrudeCentered(roundedRectShape(0.36, 0.36, 0.04), 0.46, 0.02, 0.02));
      addShadowMesh(capGeo, capMat, capGroup);
      const ringGeo = track(new THREE.BoxGeometry(0.38, 0.04, 0.38));
      const ring = new THREE.Mesh(ringGeo, collarMat);
      ring.position.y = 0.03;
      capGroup.add(ring);

      capRestY = 1.48;
      break;
    }

    case 'jpg_torso': {
      // Sculpted torso silhouette using LatheGeometry + sculpted shoulders
      const torsoPts = [
        new THREE.Vector2(0, 0),
        new THREE.Vector2(0.32, 0),
        new THREE.Vector2(0.38, 0.16),
        new THREE.Vector2(0.33, 0.45),
        new THREE.Vector2(0.36, 0.72),
        new THREE.Vector2(0.48, 1.05),
        new THREE.Vector2(0.5, 1.26),
        new THREE.Vector2(0.36, 1.44),
        new THREE.Vector2(0.16, 1.52),
        new THREE.Vector2(0.16, 1.62),
        new THREE.Vector2(0, 1.62),
      ];
      const torsoGeo = track(new THREE.LatheGeometry(torsoPts, 36));
      torsoGeo.scale(1.08, 1, 0.74);

      const stripeTex = spec.hasSailorStripes
        ? track(
            createStripedTorsoTexture(
              spec.bodyColor,
              spec.finish === 'metallic' ? '#FDE68A' : 'rgba(226, 232, 240, 0.35)',
              maxAnisotropy
            )
          )
        : undefined;

      const torsoMat = spec.isTranslucentBody
        ? createGlassMaterial(spec.glassTint, spec.glassOpacity, 0.85)
        : createSolidBodyMaterial(spec.bodyColor, spec.finish, stripeTex);

      if (spec.isTranslucentBody && stripeTex) {
        torsoMat.map = stripeTex;
      }

      const torsoMesh = addShadowMesh(torsoGeo, torsoMat);
      torsoMesh.renderOrder = 2;

      if (spec.isTranslucentBody) {
        const liqH = 1.15 * fill;
        const liqGeo = track(new THREE.CylinderGeometry(0.34, 0.29, liqH, 28));
        liqGeo.scale(1.04, 1, 0.72);
        const liqMesh = new THREE.Mesh(liqGeo, liquidMat);
        liqMesh.position.y = 0.14 + liqH / 2;
        liqMesh.renderOrder = 1;
        group.add(liqMesh);
      }

      // Signature bare metal neck ring + pull-tab clip
      const neckRingGeo = track(new THREE.TorusGeometry(0.18, 0.032, 12, 28));
      neckRingGeo.rotateX(Math.PI / 2);
      const neckRing = addShadowMesh(neckRingGeo, collarMat);
      neckRing.position.y = 1.54;

      const clipGeo = track(new THREE.TorusGeometry(0.065, 0.015, 10, 20));
      const clip = addShadowMesh(clipGeo, collarMat);
      clip.position.set(0.2, 1.56, 0);
      clip.rotation.z = 0.35;

      addAtomizerNeck(1.56, 0.13, 0.26);
      addLabelPlaque(0.46, 0.46, 0.92, 0.37, 0.42);

      // Tiny protective travel collar clip as capGroup so toggle still animates cleanly
      const guardGeo = track(new THREE.CylinderGeometry(0.14, 0.16, 0.12, 24));
      const guard = addShadowMesh(guardGeo, collarMat, capGroup);
      guard.position.y = 0.06;
      capRestY = 1.62;
      break;
    }

    case 'armani_swy': {
      // Rounded flask shoulders + warm liquid + interlocking metallic rings cap
      const shape = roundedRectShape(1.06, 0.56, 0.22);
      const bodyGeo = track(extrudeCentered(shape, 1.32, 0.06, 0.06));
      const bodyMat = spec.isTranslucentBody
        ? createGlassMaterial(spec.glassTint, spec.glassOpacity)
        : createSolidBodyMaterial(spec.bodyColor, spec.finish);
      const body = addShadowMesh(bodyGeo, bodyMat);
      body.renderOrder = 2;

      if (spec.isTranslucentBody) {
        const liqH = 1.04 * fill;
        const liqGeo = track(extrudeCentered(roundedRectShape(0.88, 0.4, 0.16), liqH, 0.03, 0.03));
        const liq = new THREE.Mesh(liqGeo, liquidMat);
        liq.position.y = 0.14;
        liq.renderOrder = 1;
        group.add(liq);
      }

      addLabelPlaque(0.62, 0.62, 0.72, 0.344);
      addAtomizerNeck(1.42, 0.14, 0.22);

      // Signature twin interlocking metallic rings + spherical pebble cap
      const sphereCapGeo = track(new THREE.SphereGeometry(0.22, 28, 20));
      const sphereCap = addShadowMesh(sphereCapGeo, capMat, capGroup);
      sphereCap.position.y = 0.26;

      const ring1Geo = track(new THREE.TorusGeometry(0.23, 0.025, 12, 32));
      ring1Geo.rotateX(Math.PI / 2 - 0.22);
      const ring1 = new THREE.Mesh(ring1Geo, collarMat);
      ring1.position.y = 0.1;
      capGroup.add(ring1);

      const ring2Geo = track(new THREE.TorusGeometry(0.23, 0.025, 12, 32));
      ring2Geo.rotateX(Math.PI / 2 + 0.22);
      const ring2 = new THREE.Mesh(ring2Geo, collarMat);
      ring2.position.y = 0.06;
      capGroup.add(ring2);

      capRestY = 1.44;
      break;
    }

    case 'ch_badboy': {
      // Sculpted Z lightning bolt silhouette!
      const boltShape = new THREE.Shape();
      boltShape.moveTo(-0.34, 1.95);
      boltShape.lineTo(0.46, 1.95);
      boltShape.lineTo(0.14, 1.12);
      boltShape.lineTo(0.44, 1.12);
      boltShape.lineTo(-0.26, 0.04);
      boltShape.lineTo(-0.04, 0.9);
      boltShape.lineTo(-0.38, 0.9);
      boltShape.closePath();

      const boltGeo = track(
        new THREE.ExtrudeGeometry(boltShape, {
          depth: 0.44,
          bevelEnabled: true,
          bevelSize: 0.045,
          bevelThickness: 0.045,
          bevelSegments: 3,
        })
      );
      boltGeo.computeBoundingBox();
      if (boltGeo.boundingBox) {
        const cx = (boltGeo.boundingBox.min.x + boltGeo.boundingBox.max.x) / 2;
        const cz = (boltGeo.boundingBox.min.z + boltGeo.boundingBox.max.z) / 2;
        const minY = boltGeo.boundingBox.min.y;
        boltGeo.translate(-cx, -minY, -cz);
      }
      boltGeo.computeVertexNormals();

      const boltMat = createSolidBodyMaterial(spec.bodyColor, spec.finish);
      addShadowMesh(boltGeo, boltMat);

      // Gold metallic heel pedestal
      const heelGeo = track(new THREE.CylinderGeometry(0.28, 0.34, 0.14, 24));
      const heel = addShadowMesh(heelGeo, collarMat);
      heel.position.y = 0.07;

      // Top gold atomizer plate
      const topPlateGeo = track(new THREE.BoxGeometry(0.84, 0.1, 0.48));
      const topPlate = addShadowMesh(topPlateGeo, collarMat, capGroup);
      topPlate.position.set(0.05, 0.05, 0);
      addAtomizerNeck(1.94, 0.1, 0.14);

      addLabelPlaque(0.42, 0.42, 1.18, 0.275);
      capRestY = 2.02;
      break;
    }

    case 'chanel_bleu': {
      // Heavy architectural chamfered midnight-blue slab
      const slabGeo = track(extrudeCentered(roundedRectShape(1.06, 0.56, 0.04), 1.48, 0.045, 0.045));
      const slabMat = createGlassMaterial(spec.glassTint, spec.glassOpacity);
      const slab = addShadowMesh(slabGeo, slabMat);
      slab.renderOrder = 2;

      const liqH = 1.16 * fill;
      const liqGeo = track(new THREE.BoxGeometry(0.88, liqH, 0.38));
      const liq = new THREE.Mesh(liqGeo, liquidMat);
      liq.position.y = 0.18 + liqH / 2;
      liq.renderOrder = 1;
      group.add(liq);

      addLabelPlaque(0.64, 0.64, 0.86, 0.33);
      addAtomizerNeck(1.56, 0.13, 0.2);

      // Heavy square magnetic cap
      const capGeo = track(extrudeCentered(roundedRectShape(0.46, 0.46, 0.03), 0.36, 0.025, 0.025));
      addShadowMesh(capGeo, capMat, capGroup);
      const crestGeo = track(new THREE.CylinderGeometry(0.14, 0.14, 0.02, 24));
      const crest = new THREE.Mesh(crestGeo, collarMat);
      crest.position.y = 0.415;
      capGroup.add(crest);

      capRestY = 1.56;
      break;
    }

    case 'ysl_lanuit': {
      // Smoked cylindrical flacon + oversized hexagonal nut cap
      const bodyGeo = track(new THREE.CylinderGeometry(0.46, 0.46, 1.24, 36));
      const body = addShadowMesh(bodyGeo, createGlassMaterial(spec.glassTint, spec.glassOpacity));
      body.position.y = 0.64;
      body.renderOrder = 2;

      const baseGeo = track(new THREE.CylinderGeometry(0.46, 0.44, 0.14, 36));
      const base = addShadowMesh(baseGeo, createGlassMaterial('#0B0D14', 0.85));
      base.position.y = 0.07;

      const liqH = 0.96 * fill;
      const liqGeo = track(new THREE.CylinderGeometry(0.4, 0.4, liqH, 32));
      const liq = new THREE.Mesh(liqGeo, liquidMat);
      liq.position.y = 0.16 + liqH / 2;
      liq.renderOrder = 1;
      group.add(liq);

      addLabelPlaque(0.56, 0.56, 0.72, 0.462, 0.465);
      addAtomizerNeck(1.26, 0.13, 0.2);

      // Oversized matte-black hexagonal cap
      const hexCapGeo = track(new THREE.CylinderGeometry(0.48, 0.48, 0.64, 6));
      const hexCap = addShadowMesh(hexCapGeo, capMat, capGroup);
      hexCap.position.y = 0.32;
      const bevelGeo = track(new THREE.CylinderGeometry(0.44, 0.48, 0.05, 6));
      const bevel = addShadowMesh(bevelGeo, capMat, capGroup);
      bevel.position.y = 0.665;

      capRestY = 1.26;
      break;
    }

    case 'ysl_y': {
      // Sharp rectangular glass monolith with metallic Y-frame accent
      const bodyGeo = track(extrudeCentered(roundedRectShape(0.96, 0.56, 0.03), 1.48, 0.03, 0.03));
      const bodyMat = spec.isTranslucentBody
        ? createGlassMaterial(spec.glassTint, spec.glassOpacity)
        : createSolidBodyMaterial(spec.bodyColor, spec.finish);
      const body = addShadowMesh(bodyGeo, bodyMat);
      body.renderOrder = 2;

      if (spec.isTranslucentBody) {
        const liqH = 1.15 * fill;
        const liqGeo = track(new THREE.BoxGeometry(0.8, liqH, 0.4));
        const liq = new THREE.Mesh(liqGeo, liquidMat);
        liq.position.y = 0.16 + liqH / 2;
        liq.renderOrder = 1;
        group.add(liq);

        // Signature metallic Y notch arms on front face
        const stemGeo = track(new THREE.BoxGeometry(0.08, 0.78, 0.04));
        const stem = addShadowMesh(stemGeo, collarMat);
        stem.position.set(0.08, 0.46, 0.305);

        const arm1Geo = track(new THREE.BoxGeometry(0.08, 0.62, 0.04));
        const arm1 = addShadowMesh(arm1Geo, collarMat);
        arm1.position.set(-0.1, 1.05, 0.305);
        arm1.rotation.z = 0.56;

        const arm2Geo = track(new THREE.BoxGeometry(0.08, 0.62, 0.04));
        const arm2 = addShadowMesh(arm2Geo, collarMat);
        arm2.position.set(0.26, 1.05, 0.305);
        arm2.rotation.z = -0.56;
      }

      addLabelPlaque(0.56, 0.56, 0.84, 0.326);
      addAtomizerNeck(1.52, 0.14, 0.22);

      const capGeo = track(new THREE.CylinderGeometry(0.28, 0.28, 0.52, 32));
      const cap = addShadowMesh(capGeo, capMat, capGroup);
      cap.position.y = 0.26;
      capRestY = 1.52;
      break;
    }

    case 'prada_lhomme': {
      // D-shaped semi-cylindrical flacon
      const dShape = new THREE.Shape();
      dShape.moveTo(-0.52, -0.18);
      dShape.lineTo(0.52, -0.18);
      dShape.absarc(0, -0.18, 0.52, 0, Math.PI, false);
      dShape.closePath();

      const bodyGeo = track(extrudeCentered(dShape, 1.44, 0.03, 0.03));
      const bodyMat = spec.isTranslucentBody
        ? createGlassMaterial(spec.glassTint, spec.glassOpacity)
        : createSolidBodyMaterial(spec.bodyColor, spec.finish);
      const body = addShadowMesh(bodyGeo, bodyMat);
      body.renderOrder = 2;

      // Textured front shield panel
      const leatherBump = spec.hasLeatherWrap ? track(createLeatherBumpTexture()) : undefined;
      const frontPlateGeo = track(new THREE.BoxGeometry(0.98, 1.38, 0.05));
      const frontPlateMat = createSolidBodyMaterial(
        spec.bodyColor,
        spec.hasLeatherWrap ? 'leather_wrap' : 'metallic',
        undefined,
        leatherBump
      );
      const frontPlate = addShadowMesh(frontPlateGeo, frontPlateMat);
      frontPlate.position.set(0, 0.74, 0.24);

      if (spec.isTranslucentBody) {
        const liqH = 1.06 * fill;
        const liqGeo = track(new THREE.CylinderGeometry(0.42, 0.42, liqH, 24, 1, false, 0, Math.PI));
        liqGeo.rotateY(-Math.PI / 2);
        const liq = new THREE.Mesh(liqGeo, liquidMat);
        liq.position.set(0, 0.16 + liqH / 2, 0.18);
        liq.renderOrder = 1;
        group.add(liq);
      }

      addLabelPlaque(0.58, 0.58, 0.78, 0.272);
      addAtomizerNeck(1.48, 0.13, 0.2);

      // Half-moon cap
      const capGeo = track(new THREE.CylinderGeometry(0.24, 0.24, 0.44, 24));
      const cap = addShadowMesh(capGeo, capMat, capGroup);
      cap.position.y = 0.22;
      capRestY = 1.48;
      break;
    }

    case 'tomford_private': {
      // Iconic chess-piece square apothecary flacon + flared mushroom cap
      const plinthGeo = track(extrudeCentered(roundedRectShape(1.06, 0.66, 0.04), 0.16, 0.025, 0.025));
      addShadowMesh(plinthGeo, createGlassMaterial(spec.glassTint, Math.min(0.9, spec.glassOpacity + 0.12)));

      const bodyGeo = track(extrudeCentered(roundedRectShape(0.92, 0.54, 0.04), 1.18, 0.035, 0.035));
      const body = addShadowMesh(bodyGeo, createGlassMaterial(spec.glassTint, spec.glassOpacity));
      body.position.y = 0.16;
      body.renderOrder = 2;

      const liqH = 0.94 * fill;
      const liqGeo = track(new THREE.BoxGeometry(0.76, liqH, 0.38));
      const liq = new THREE.Mesh(liqGeo, liquidMat);
      liq.position.y = 0.22 + liqH / 2;
      liq.renderOrder = 1;
      group.add(liq);

      // Recessed metallic front plaque
      const frameGeo = track(new THREE.BoxGeometry(0.68, 0.68, 0.025));
      const frame = addShadowMesh(frameGeo, collarMat);
      frame.position.set(0, 0.78, 0.295);
      addLabelPlaque(0.62, 0.62, 0.78, 0.312);

      addAtomizerNeck(1.38, 0.12, 0.22);

      // Flared Tom Ford chess-piece mushroom cap
      const capStemGeo = track(extrudeCentered(roundedRectShape(0.32, 0.32, 0.03), 0.14, 0.015, 0.015));
      addShadowMesh(capStemGeo, capMat, capGroup);

      const capCrownGeo = track(extrudeCentered(roundedRectShape(0.78, 0.5, 0.04), 0.32, 0.035, 0.035));
      const capCrown = addShadowMesh(capCrownGeo, capMat, capGroup);
      capCrown.position.y = 0.14;

      const capBandGeo = track(new THREE.BoxGeometry(0.56, 0.04, 0.36));
      const capBand = new THREE.Mesh(capBandGeo, collarMat);
      capBand.position.y = 0.49;
      capGroup.add(capBand);

      capRestY = 1.38;
      break;
    }

    case 'tomford_ombre': {
      // Matte pebbled leather cylinder + rectangular leather front plaque
      const leatherBump = track(createLeatherBumpTexture());
      const bodyMat = createSolidBodyMaterial(spec.bodyColor, 'matte_lacquer', undefined, leatherBump);

      const bodyGeo = track(new THREE.CylinderGeometry(0.46, 0.46, 1.46, 36));
      const body = addShadowMesh(bodyGeo, bodyMat);
      body.position.y = 0.73;

      const plaqueGeo = track(new THREE.BoxGeometry(0.62, 0.64, 0.05));
      const plaque = addShadowMesh(plaqueGeo, collarMat);
      plaque.position.set(0, 0.78, 0.45);
      addLabelPlaque(0.56, 0.58, 0.78, 0.48);

      addAtomizerNeck(1.46, 0.14, 0.22);

      const capGeo = track(new THREE.CylinderGeometry(0.46, 0.46, 0.44, 36));
      const cap = addShadowMesh(capGeo, bodyMat, capGroup);
      cap.position.y = 0.22;

      const capRingGeo = track(new THREE.CylinderGeometry(0.465, 0.465, 0.03, 36));
      const capRing = new THREE.Mesh(capRingGeo, collarMat);
      capRing.position.y = 0.015;
      capGroup.add(capRing);

      capRestY = 1.46;
      break;
    }

    case 'creed_aventus': {
      // Broad-shouldered hip-flask + pebbled lower leather sleeve + silver medallion + crown cap
      const shape = roundedRectShape(1.18, 0.56, 0.24);
      const bodyGeo = track(extrudeCentered(shape, 1.38, 0.07, 0.07));
      const bodyMat = spec.isTranslucentBody
        ? createGlassMaterial(spec.glassTint, spec.glassOpacity)
        : createSolidBodyMaterial(spec.bodyColor, spec.finish);
      const body = addShadowMesh(bodyGeo, bodyMat);
      body.renderOrder = 2;

      if (spec.isTranslucentBody) {
        const liqH = 1.08 * fill;
        const liqGeo = track(extrudeCentered(roundedRectShape(1.0, 0.4, 0.18), liqH, 0.03, 0.03));
        const liq = new THREE.Mesh(liqGeo, liquidMat);
        liq.position.y = 0.14;
        liq.renderOrder = 1;
        group.add(liq);
      }

      if (spec.hasLeatherWrap) {
        const leatherBump = track(createLeatherBumpTexture());
        const sleeveGeo = track(extrudeCentered(roundedRectShape(1.22, 0.6, 0.24), 0.72, 0.02, 0.02));
        const sleeve = addShadowMesh(
          sleeveGeo,
          createSolidBodyMaterial('#14161D', 'leather_wrap', undefined, leatherBump)
        );
        sleeve.position.y = 0.02;
      }

      // Crest medallion / label plaque
      const crestGeo = track(new THREE.CylinderGeometry(0.32, 0.32, 0.04, 28));
      crestGeo.rotateX(Math.PI / 2);
      const crest = addShadowMesh(crestGeo, collarMat);
      crest.position.set(0, 0.86, 0.34);
      addLabelPlaque(0.56, 0.56, 0.86, 0.365);

      addAtomizerNeck(1.48, 0.14, 0.22);

      // Crown cap
      const capBaseGeo = track(new THREE.CylinderGeometry(0.24, 0.22, 0.32, 24));
      const capBase = addShadowMesh(capBaseGeo, capMat, capGroup);
      capBase.position.y = 0.16;

      const crownGeo = track(new THREE.CylinderGeometry(0.34, 0.23, 0.22, 8));
      const crown = addShadowMesh(crownGeo, collarMat, capGroup);
      crown.position.y = 0.42;

      capRestY = 1.48;
      break;
    }

    case 'pdm_crest': {
      // Regal rounded-belly apothecary bottle + raised crest + twin-sphere cap
      const pts = [
        new THREE.Vector2(0, 0),
        new THREE.Vector2(0.36, 0),
        new THREE.Vector2(0.52, 0.16),
        new THREE.Vector2(0.56, 0.65),
        new THREE.Vector2(0.5, 1.15),
        new THREE.Vector2(0.34, 1.38),
        new THREE.Vector2(0.18, 1.46),
        new THREE.Vector2(0, 1.46),
      ];
      const bodyGeo = track(new THREE.LatheGeometry(pts, 36));
      bodyGeo.scale(1.12, 1, 0.64);
      const body = addShadowMesh(bodyGeo, createSolidBodyMaterial(spec.bodyColor, spec.finish));

      // Raised horse-crest medallion ring
      const crestRingGeo = track(new THREE.TorusGeometry(0.26, 0.024, 12, 32));
      const crestRing = addShadowMesh(crestRingGeo, collarMat);
      crestRing.position.set(0, 0.78, 0.35);

      addLabelPlaque(0.54, 0.54, 0.78, 0.362);
      addAtomizerNeck(1.46, 0.14, 0.22);

      // Stepped collar + iconic PdM spherical dome finial
      const collarRingGeo = track(new THREE.CylinderGeometry(0.24, 0.22, 0.14, 28));
      const collarRing = addShadowMesh(collarRingGeo, collarMat, capGroup);
      collarRing.position.y = 0.07;

      const mainSphereGeo = track(new THREE.SphereGeometry(0.26, 28, 20));
      const mainSphere = addShadowMesh(mainSphereGeo, capMat, capGroup);
      mainSphere.position.y = 0.34;

      const topFinialGeo = track(new THREE.SphereGeometry(0.11, 20, 16));
      const topFinial = addShadowMesh(topFinialGeo, collarMat, capGroup);
      topFinial.position.y = 0.64;

      capRestY = 1.46;
      break;
    }

    case 'lv_apothecary': {
      // Minimalist tall apothecary cylinder + magnetic black & gold cap
      const bodyGeo = track(new THREE.CylinderGeometry(0.42, 0.42, 1.56, 40));
      const body = addShadowMesh(bodyGeo, createGlassMaterial(spec.glassTint, spec.glassOpacity));
      body.position.y = 0.78;
      body.renderOrder = 2;

      const baseGeo = track(new THREE.CylinderGeometry(0.42, 0.4, 0.14, 40));
      const base = addShadowMesh(baseGeo, createGlassMaterial('#E2E8F0', 0.48));
      base.position.y = 0.07;

      const liqH = 1.24 * fill;
      const liqGeo = track(new THREE.CylinderGeometry(0.37, 0.37, liqH, 32));
      const liq = new THREE.Mesh(liqGeo, liquidMat);
      liq.position.y = 0.16 + liqH / 2;
      liq.renderOrder = 1;
      group.add(liq);

      // Shoulder dome curve
      const shoulderGeo = track(new THREE.SphereGeometry(0.42, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2));
      shoulderGeo.scale(1, 0.45, 1);
      const shoulder = addShadowMesh(shoulderGeo, createGlassMaterial(spec.glassTint, spec.glassOpacity));
      shoulder.position.y = 1.56;

      addLabelPlaque(0.56, 0.56, 0.86, 0.422, 0.423);
      addAtomizerNeck(1.7, 0.12, 0.2);

      const capGeo = track(new THREE.CylinderGeometry(0.22, 0.22, 0.46, 32));
      const cap = addShadowMesh(capGeo, capMat, capGroup);
      cap.position.y = 0.23;

      const goldDiscGeo = track(new THREE.CylinderGeometry(0.21, 0.21, 0.025, 32));
      const goldDisc = new THREE.Mesh(goldDiscGeo, collarMat);
      goldDisc.position.y = 0.47;
      capGroup.add(goldDisc);

      capRestY = 1.7;
      break;
    }

    case 'mancera_cylinder': {
      // Heavy thick crystal cylinder + ribbed gold/black screw cap
      const bodyGeo = track(new THREE.CylinderGeometry(0.45, 0.45, 1.42, 36));
      const body = addShadowMesh(bodyGeo, createGlassMaterial(spec.glassTint, spec.glassOpacity));
      body.position.y = 0.71;
      body.renderOrder = 2;

      const baseGeo = track(new THREE.CylinderGeometry(0.45, 0.43, 0.2, 36));
      const base = addShadowMesh(baseGeo, createGlassMaterial('#F8FAFC', 0.44));
      base.position.y = 0.1;

      const liqH = 1.06 * fill;
      const liqGeo = track(new THREE.CylinderGeometry(0.37, 0.37, liqH, 32));
      const liq = new THREE.Mesh(liqGeo, liquidMat);
      liq.position.y = 0.22 + liqH / 2;
      liq.renderOrder = 1;
      group.add(liq);

      addLabelPlaque(0.56, 0.56, 0.84, 0.452, 0.454);
      addAtomizerNeck(1.44, 0.14, 0.22);

      const capGeo = track(new THREE.CylinderGeometry(0.25, 0.25, 0.48, 32));
      const cap = addShadowMesh(capGeo, capMat, capGroup);
      cap.position.y = 0.24;

      const goldRing1 = new THREE.Mesh(track(new THREE.CylinderGeometry(0.26, 0.26, 0.06, 32)), collarMat);
      goldRing1.position.y = 0.04;
      capGroup.add(goldRing1);
      const goldRing2 = new THREE.Mesh(track(new THREE.CylinderGeometry(0.26, 0.26, 0.06, 32)), collarMat);
      goldRing2.position.y = 0.45;
      capGroup.add(goldRing2);

      capRestY = 1.44;
      break;
    }

    case 'nishane_cube': {
      // Squat broad crystal cube + wide flared hammered-gold crown cap
      const bodyGeo = track(extrudeCentered(roundedRectShape(1.16, 0.68, 0.05), 1.12, 0.04, 0.04));
      const body = addShadowMesh(bodyGeo, createGlassMaterial(spec.glassTint, spec.glassOpacity));
      body.renderOrder = 2;

      const liqH = 0.82 * fill;
      const liqGeo = track(new THREE.BoxGeometry(0.96, liqH, 0.5));
      const liq = new THREE.Mesh(liqGeo, liquidMat);
      liq.position.y = 0.18 + liqH / 2;
      liq.renderOrder = 1;
      group.add(liq);

      addLabelPlaque(0.64, 0.64, 0.58, 0.386);
      addAtomizerNeck(1.2, 0.13, 0.2);

      // Wide flared gold crown cap
      const capNeckGeo = track(new THREE.CylinderGeometry(0.2, 0.18, 0.16, 24));
      const capNeck = addShadowMesh(capNeckGeo, capMat, capGroup);
      capNeck.position.y = 0.08;

      const crownFlareGeo = track(extrudeCentered(roundedRectShape(0.84, 0.46, 0.05), 0.36, 0.03, 0.03));
      const crownFlare = addShadowMesh(crownFlareGeo, capMat, capGroup);
      crownFlare.position.y = 0.16;

      capRestY = 1.2;
      break;
    }

    case 'initio_gem': {
      // Matte square flacon + beveled gold diamond emblem + rounded-top cap
      const bodyGeo = track(extrudeCentered(roundedRectShape(1.02, 0.6, 0.05), 1.38, 0.04, 0.04));
      addShadowMesh(bodyGeo, createSolidBodyMaterial(spec.bodyColor, spec.finish));

      // Raised diamond geometric emblem
      const gemGeo = track(new THREE.OctahedronGeometry(0.32, 0));
      gemGeo.scale(1, 1, 0.25);
      const gem = addShadowMesh(gemGeo, collarMat);
      gem.position.set(0, 0.74, 0.34);

      addLabelPlaque(0.56, 0.56, 0.74, 0.35);
      addAtomizerNeck(1.46, 0.13, 0.2);

      const capGeo = track(extrudeCentered(roundedRectShape(0.38, 0.38, 0.08), 0.42, 0.04, 0.04));
      addShadowMesh(capGeo, capMat, capGroup);
      const trimGeo = track(new THREE.BoxGeometry(0.42, 0.045, 0.42));
      const trim = new THREE.Mesh(trimGeo, collarMat);
      trim.position.y = 0.025;
      capGroup.add(trim);

      capRestY = 1.46;
      break;
    }

    case 'xerjoff_crown': {
      // Tapered curved Italian flacon + sweeping Napoleon horn-crest gold cap
      const pts = [
        new THREE.Vector2(0, 0),
        new THREE.Vector2(0.32, 0),
        new THREE.Vector2(0.36, 0.15),
        new THREE.Vector2(0.48, 0.92),
        new THREE.Vector2(0.46, 1.25),
        new THREE.Vector2(0.24, 1.4),
        new THREE.Vector2(0.16, 1.44),
        new THREE.Vector2(0, 1.44),
      ];
      const bodyGeo = track(new THREE.LatheGeometry(pts, 36));
      bodyGeo.scale(1.1, 1, 0.72);
      const bodyMat = spec.isTranslucentBody
        ? createGlassMaterial(spec.glassTint, spec.glassOpacity)
        : createSolidBodyMaterial(spec.bodyColor, spec.finish);
      const body = addShadowMesh(bodyGeo, bodyMat);
      body.renderOrder = 2;

      if (spec.isTranslucentBody) {
        const liqH = 0.98 * fill;
        const liqGeo = track(new THREE.CylinderGeometry(0.4, 0.3, liqH, 28));
        liqGeo.scale(1.04, 1, 0.68);
        const liq = new THREE.Mesh(liqGeo, liquidMat);
        liq.position.y = 0.18 + liqH / 2;
        liq.renderOrder = 1;
        group.add(liq);
      }

      addLabelPlaque(0.54, 0.54, 0.76, 0.352);
      addAtomizerNeck(1.44, 0.13, 0.2);

      // Sweeping flared golden crest cap
      const crestShape = new THREE.Shape();
      crestShape.moveTo(-0.2, 0);
      crestShape.lineTo(0.2, 0);
      crestShape.quadraticCurveTo(0.32, 0.35, 0.58, 0.62);
      crestShape.lineTo(0.46, 0.74);
      crestShape.quadraticCurveTo(0, 0.58, -0.46, 0.74);
      crestShape.lineTo(-0.58, 0.62);
      crestShape.quadraticCurveTo(-0.32, 0.35, -0.2, 0);
      const crestCapGeo = track(
        new THREE.ExtrudeGeometry(crestShape, {
          depth: 0.28,
          bevelEnabled: true,
          bevelSize: 0.025,
          bevelThickness: 0.025,
          bevelSegments: 2,
        })
      );
      crestCapGeo.computeBoundingBox();
      if (crestCapGeo.boundingBox) {
        const cx = (crestCapGeo.boundingBox.min.x + crestCapGeo.boundingBox.max.x) / 2;
        const cz = (crestCapGeo.boundingBox.min.z + crestCapGeo.boundingBox.max.z) / 2;
        crestCapGeo.translate(-cx, -crestCapGeo.boundingBox.min.y, -cz);
      }
      crestCapGeo.computeVertexNormals();
      addShadowMesh(crestCapGeo, capMat, capGroup);

      capRestY = 1.44;
      break;
    }

    case 'nasomatto_block': {
      // Compact thick glass cube + monumental oversized wooden/metal cap taller than the bottle!
      const bodyGeo = track(extrudeCentered(roundedRectShape(0.88, 0.88, 0.05), 0.88, 0.03, 0.03));
      const body = addShadowMesh(bodyGeo, createGlassMaterial(spec.glassTint, spec.glassOpacity));
      body.renderOrder = 2;

      const liqH = 0.64 * fill;
      const liqGeo = track(new THREE.BoxGeometry(0.7, liqH, 0.7));
      const liq = new THREE.Mesh(liqGeo, liquidMat);
      liq.position.y = 0.14 + liqH / 2;
      liq.renderOrder = 1;
      group.add(liq);

      addLabelPlaque(0.56, 0.56, 0.46, 0.472);
      addAtomizerNeck(0.94, 0.13, 0.2);

      // Monumental tall charred-oak / oxidized metal block cap
      const leatherBump = track(createLeatherBumpTexture());
      const bigCapGeo = track(extrudeCentered(roundedRectShape(0.74, 0.74, 0.04), 1.08, 0.02, 0.02));
      const bigCapMat = createSolidBodyMaterial(
        spec.capColor,
        'matte_lacquer',
        undefined,
        leatherBump
      );
      addShadowMesh(bigCapGeo, bigCapMat, capGroup);

      capRestY = 0.94;
      break;
    }

    case 'lattafa_khamrah': {
      // Heavy thick-bottomed square luxury crystal tumbler with geometric prism embossing + espresso-amber liquid + smoked/gold cube cap
      const baseGeo = track(extrudeCentered(roundedRectShape(1.06, 1.06, 0.06), 0.24, 0.03, 0.03));
      const base = addShadowMesh(baseGeo, createGlassMaterial('#FDE68A', 0.42));

      const bodyGeo = track(extrudeCentered(roundedRectShape(1.04, 1.04, 0.05), 1.12, 0.03, 0.03));
      const body = addShadowMesh(bodyGeo, createGlassMaterial(spec.glassTint, spec.glassOpacity));
      body.position.y = 0.2;
      body.renderOrder = 2;

      // Geometric crystal prism embossing on lower half (signature diamond-cut tumbler facets)
      for (let i = 0; i < 8; i++) {
        const angle = (i / 8) * Math.PI * 2;
        const ribGeo = track(new THREE.OctahedronGeometry(0.11, 0));
        ribGeo.scale(1.15, 3.2, 0.48);
        const rib = new THREE.Mesh(ribGeo, createGlassMaterial('#FEF3C7', 0.34));
        rib.position.set(Math.cos(angle) * 0.5, 0.56, Math.sin(angle) * 0.5);
        rib.rotation.y = -angle + Math.PI / 2;
        group.add(rib);
      }

      const liqH = 0.88 * fill;
      const liqGeo = track(extrudeCentered(roundedRectShape(0.86, 0.86, 0.03), liqH, 0.02, 0.02));
      const liq = new THREE.Mesh(liqGeo, liquidMat);
      liq.position.y = 0.24;
      liq.renderOrder = 1;
      group.add(liq);

      // Bronze/black square frame plate + label
      const bronzeMat = createMetalMaterial('#8C5A2B', 0.26, 0.88);
      const plateGeo = track(new THREE.BoxGeometry(0.62, 0.62, 0.03));
      const plate = addShadowMesh(plateGeo, bronzeMat);
      plate.position.set(0, 0.78, 0.53);
      addLabelPlaque(0.56, 0.56, 0.78, 0.548);
      addAtomizerNeck(1.36, 0.14, 0.2);

      // Smoked acrylic & brushed gold cube cap
      const capGeo = track(extrudeCentered(roundedRectShape(0.6, 0.6, 0.04), 0.46, 0.03, 0.03));
      addShadowMesh(capGeo, createGlassMaterial('#1E1B18', 0.76), capGroup);
      const capCoreGeo = track(new THREE.BoxGeometry(0.42, 0.42, 0.42));
      const capCore = addShadowMesh(capCoreGeo, capMat, capGroup);
      capCore.position.y = 0.23;
      const capTrimGeo = track(new THREE.BoxGeometry(0.62, 0.055, 0.62));
      const capTrim = new THREE.Mesh(capTrimGeo, collarMat);
      capTrim.position.y = 0.03;
      capGroup.add(capTrim);

      capRestY = 1.36;
      break;
    }

    case 'lattafa_asad': {
      // Sculpted angular smoked-obsidian / matte-black & amber-gold armored flacon + vertical metallic ribs + matte-black/gold cap
      const bodyGeo = track(new THREE.CylinderGeometry(0.5, 0.45, 1.36, 8));
      bodyGeo.scale(1.12, 1, 0.62);
      const bodyMat = spec.isTranslucentBody
        ? createGlassMaterial(spec.glassTint, spec.glassOpacity)
        : createSolidBodyMaterial(spec.bodyColor, 'matte_lacquer');
      const body = addShadowMesh(bodyGeo, bodyMat);
      body.position.y = 0.68;
      if (spec.isTranslucentBody) {
        body.renderOrder = 2;
        const liqH = 1.02 * fill;
        const liqGeo = track(new THREE.CylinderGeometry(0.41, 0.37, liqH, 8));
        liqGeo.scale(1.06, 1, 0.56);
        const liq = new THREE.Mesh(liqGeo, liquidMat);
        liq.position.y = 0.14 + liqH / 2;
        liq.renderOrder = 1;
        group.add(liq);
      }

      // Amber-gold lower armored plinth + vertical ribbed bronze/gold armor fins
      const baseArmorGeo = track(new THREE.CylinderGeometry(0.47, 0.44, 0.18, 8));
      baseArmorGeo.scale(1.15, 1, 0.65);
      const baseArmor = addShadowMesh(baseArmorGeo, collarMat);
      baseArmor.position.y = 0.09;

      for (const side of [-1, 1]) {
        for (let r = 0; r < 3; r++) {
          const ribGeo = track(new THREE.BoxGeometry(0.042, 1.02 - r * 0.12, 0.12));
          const rib = addShadowMesh(ribGeo, r % 2 === 0 ? accentMat : collarMat);
          rib.position.set(side * (0.34 + r * 0.07), 0.72, 0.22 - r * 0.05);
        }
      }

      // Dark chocolate/bronze crest plate
      const crestPlate = addShadowMesh(
        track(new THREE.BoxGeometry(0.58, 0.62, 0.04)),
        createMetalMaterial('#4A2C18', 0.28, 0.85)
      );
      crestPlate.position.set(0, 0.78, 0.315);
      addLabelPlaque(0.52, 0.56, 0.78, 0.34);
      addAtomizerNeck(1.38, 0.13, 0.2);

      // Geometric black-and-gold octagonal cap
      const capGeo = track(new THREE.CylinderGeometry(0.24, 0.29, 0.4, 8));
      const cap = addShadowMesh(capGeo, capMat, capGroup);
      cap.position.y = 0.2;
      const capCrownGeo = track(new THREE.CylinderGeometry(0.2, 0.25, 0.12, 8));
      const capCrown = addShadowMesh(capCrownGeo, accentMat, capGroup);
      capCrown.position.y = 0.44;

      capRestY = 1.38;
      break;
    }

    case 'armaf_cdnim': {
      // Faceted beveled obsidian octagon flask + silver collar chain & hanging crest medallion + gem square cap
      const bodyGeo = track(new THREE.CylinderGeometry(0.54, 0.5, 1.34, 8));
      bodyGeo.scale(1.1, 1, 0.66);
      const body = addShadowMesh(bodyGeo, createSolidBodyMaterial(spec.bodyColor, spec.finish));
      body.position.y = 0.67;

      const collarBandGeo = track(new THREE.TorusGeometry(0.22, 0.03, 10, 24));
      collarBandGeo.rotateX(Math.PI / 2);
      const collarBand = addShadowMesh(collarBandGeo, collarMat);
      collarBand.position.y = 1.36;

      // Iconic hanging silver neck chain + suspended crest medallion plate
      const chainGeo = track(new THREE.TorusGeometry(0.24, 0.014, 8, 28, Math.PI));
      chainGeo.rotateX(Math.PI * 0.62);
      const chain = addShadowMesh(chainGeo, collarMat);
      chain.position.set(0, 1.28, 0.18);

      const tagGeo = track(new THREE.BoxGeometry(0.26, 0.24, 0.03));
      const tag = addShadowMesh(tagGeo, collarMat);
      tag.position.set(0, 1.06, 0.35);

      addLabelPlaque(0.54, 0.54, 0.62, 0.355);
      addAtomizerNeck(1.36, 0.14, 0.2);

      const capGeo = track(extrudeCentered(roundedRectShape(0.46, 0.46, 0.03), 0.42, 0.04, 0.04));
      addShadowMesh(capGeo, capMat, capGroup);
      const gemGeo = track(new THREE.OctahedronGeometry(0.08, 0));
      const gem = new THREE.Mesh(gemGeo, collarMat);
      gem.position.set(0, 0.24, 0.26);
      capGroup.add(gem);

      capRestY = 1.36;
      break;
    }

    case 'gucci_guilty': {
      // Heavy gunmetal shroud around glass core with front viewing window
      const glassCoreGeo = track(extrudeCentered(roundedRectShape(0.88, 0.46, 0.18), 1.32, 0.04, 0.04));
      const glassCore = addShadowMesh(glassCoreGeo, createGlassMaterial(spec.glassTint, spec.glassOpacity));
      glassCore.renderOrder = 2;

      const liqH = 0.98 * fill;
      const liqGeo = track(new THREE.BoxGeometry(0.72, liqH, 0.34));
      const liq = new THREE.Mesh(liqGeo, liquidMat);
      liq.position.y = 0.18 + liqH / 2;
      liq.renderOrder = 1;
      group.add(liq);

      const shroudLeftGeo = track(extrudeCentered(roundedRectShape(0.34, 0.54, 0.12), 1.36, 0.03, 0.03));
      const shroudLeft = addShadowMesh(shroudLeftGeo, createSolidBodyMaterial(spec.bodyColor, 'metallic'));
      shroudLeft.position.x = -0.34;

      const shroudRight = addShadowMesh(shroudLeftGeo, createSolidBodyMaterial(spec.bodyColor, 'metallic'));
      shroudRight.position.x = 0.34;

      addLabelPlaque(0.52, 0.52, 0.72, 0.285);
      addAtomizerNeck(1.4, 0.13, 0.2);

      const capGeo = track(extrudeCentered(roundedRectShape(0.68, 0.44, 0.12), 0.48, 0.03, 0.03));
      addShadowMesh(capGeo, capMat, capGroup);
      capRestY = 1.4;
      break;
    }

    case 'boss_bottled': {
      // Brushed dark-gunmetal/silver cylindrical flask with signature recessed lower waist + cylindrical brushed cap
      const baseRingGeo = track(new THREE.CylinderGeometry(0.46, 0.46, 0.26, 36));
      const baseRing = addShadowMesh(
        baseRingGeo,
        spec.isTranslucentBody
          ? createGlassMaterial(spec.glassTint, 0.44)
          : createSolidBodyMaterial(spec.bodyColor, 'metallic')
      );
      baseRing.position.y = 0.13;

      const bodyGeo = track(new THREE.CylinderGeometry(0.49, 0.49, 1.08, 36));
      const bodyMat = spec.isTranslucentBody
        ? createGlassMaterial(spec.glassTint, spec.glassOpacity)
        : createSolidBodyMaterial(spec.bodyColor, 'metallic');
      const body = addShadowMesh(bodyGeo, bodyMat);
      body.position.y = 0.8;
      body.renderOrder = 2;

      if (spec.isTranslucentBody) {
        const liqH = 0.95 * fill;
        const liqGeo = track(new THREE.CylinderGeometry(0.42, 0.42, liqH, 32));
        const liq = new THREE.Mesh(liqGeo, liquidMat);
        liq.position.y = 0.32 + liqH / 2;
        liq.renderOrder = 1;
        group.add(liq);
      }

      addLabelPlaque(0.56, 0.56, 0.84, 0.492, 0.495);
      addAtomizerNeck(1.34, 0.15, 0.2);

      const capGeo = track(new THREE.CylinderGeometry(0.32, 0.32, 0.54, 36));
      const cap = addShadowMesh(capGeo, capMat, capGroup);
      cap.position.y = 0.27;
      capRestY = 1.34;
      break;
    }

    case 'coach_pebble': {
      // Translucent forest-green rounded flacon with signature silver turnlock-style spray cap & horse-and-carriage emblem
      const pts = [
        new THREE.Vector2(0, 0),
        new THREE.Vector2(0.32, 0),
        new THREE.Vector2(0.52, 0.3),
        new THREE.Vector2(0.56, 0.72),
        new THREE.Vector2(0.46, 1.15),
        new THREE.Vector2(0.2, 1.36),
        new THREE.Vector2(0.15, 1.44),
        new THREE.Vector2(0, 1.44),
      ];
      const bodyGeo = track(new THREE.LatheGeometry(pts, 36));
      bodyGeo.scale(1.06, 1, 0.62);
      const body = addShadowMesh(bodyGeo, createGlassMaterial(spec.glassTint, spec.glassOpacity));
      body.renderOrder = 2;

      const liqH = 0.94 * fill;
      const liqGeo = track(new THREE.CylinderGeometry(0.42, 0.36, liqH, 28));
      liqGeo.scale(1, 1, 0.56);
      const liq = new THREE.Mesh(liqGeo, liquidMat);
      liq.position.y = 0.14 + liqH / 2;
      liq.renderOrder = 1;
      group.add(liq);

      // Embossed silver horse-and-carriage crest bezel
      const emblemRing = addShadowMesh(track(new THREE.TorusGeometry(0.27, 0.018, 10, 32)), collarMat);
      emblemRing.position.set(0, 0.74, 0.345);
      addLabelPlaque(0.5, 0.5, 0.74, 0.356);
      addAtomizerNeck(1.44, 0.14, 0.22);

      // Iconic Coach Silver Turnlock spray nozzle + oval T-bar lock lever
      const stemGeo = track(new THREE.CylinderGeometry(0.15, 0.16, 0.24, 24));
      const stem = addShadowMesh(stemGeo, collarMat, capGroup);
      stem.position.y = 0.12;
      const turnlockBarGeo = track(extrudeCentered(roundedRectShape(0.42, 0.14, 0.06), 0.14, 0.02, 0.02));
      const turnlockBar = addShadowMesh(turnlockBarGeo, collarMat, capGroup);
      turnlockBar.position.y = 0.2;

      capRestY = 1.44;
      break;
    }

    case 'byredo_bell': {
      // Minimalist rounded-bell apothecary cylinder + glossy black dome cap
      const pts = [
        new THREE.Vector2(0, 0),
        new THREE.Vector2(0.44, 0),
        new THREE.Vector2(0.48, 0.12),
        new THREE.Vector2(0.48, 1.02),
        new THREE.Vector2(0.4, 1.24),
        new THREE.Vector2(0.16, 1.36),
        new THREE.Vector2(0.16, 1.44),
        new THREE.Vector2(0, 1.44),
      ];
      const bodyGeo = track(new THREE.LatheGeometry(pts, 36));
      const body = addShadowMesh(bodyGeo, createGlassMaterial(spec.glassTint, spec.glassOpacity));
      body.renderOrder = 2;

      const liqH = 0.88 * fill;
      const liqGeo = track(new THREE.CylinderGeometry(0.41, 0.41, liqH, 32));
      const liq = new THREE.Mesh(liqGeo, liquidMat);
      liq.position.y = 0.14 + liqH / 2;
      liq.renderOrder = 1;
      group.add(liq);

      addLabelPlaque(0.54, 0.58, 0.62, 0.482, 0.484);
      addAtomizerNeck(1.44, 0.13, 0.2);

      const capCylGeo = track(new THREE.CylinderGeometry(0.28, 0.29, 0.28, 32));
      const capCyl = addShadowMesh(capCylGeo, capMat, capGroup);
      capCyl.position.y = 0.14;
      const capDomeGeo = track(new THREE.SphereGeometry(0.28, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2));
      const capDome = addShadowMesh(capDomeGeo, capMat, capGroup);
      capDome.position.y = 0.28;
      capRestY = 1.42;
      break;
    }

    case 'rasasi_hawas': {
      // Thick ice-blue curved crystal block + chunky brushed steel cap with serpent coil collar
      const bodyGeo = track(extrudeCentered(roundedRectShape(1.0, 0.58, 0.14), 1.36, 0.05, 0.05));
      const body = addShadowMesh(bodyGeo, createGlassMaterial(spec.glassTint, spec.glassOpacity));
      body.renderOrder = 2;

      const liqH = 1.04 * fill;
      const liqGeo = track(new THREE.BoxGeometry(0.8, liqH, 0.4));
      const liq = new THREE.Mesh(liqGeo, liquidMat);
      liq.position.y = 0.16 + liqH / 2;
      liq.renderOrder = 1;
      group.add(liq);

      // Sculpted serpent/python textured neck coil
      const coil1 = new THREE.Mesh(track(new THREE.TorusGeometry(0.24, 0.038, 12, 28)), capMat);
      coil1.rotation.x = Math.PI / 2 + 0.14;
      coil1.position.y = 1.44;
      group.add(coil1);

      const coil2 = new THREE.Mesh(track(new THREE.TorusGeometry(0.23, 0.032, 12, 28)), collarMat);
      coil2.rotation.x = Math.PI / 2 - 0.14;
      coil2.position.y = 1.5;
      group.add(coil2);

      addLabelPlaque(0.56, 0.56, 0.74, 0.344);
      addAtomizerNeck(1.46, 0.14, 0.22);

      const capGeo = track(extrudeCentered(roundedRectShape(0.48, 0.42, 0.08), 0.44, 0.03, 0.03));
      addShadowMesh(capGeo, capMat, capGroup);
      capRestY = 1.48;
      break;
    }

    case 'rasasi_yuqawam': {
      // Sculpted matte dark-leather curved monolith + brushed brass vertical bar + dark cap
      const leatherBump = track(createLeatherBumpTexture());
      const bodyGeo = track(extrudeCentered(roundedRectShape(0.92, 0.52, 0.12), 1.38, 0.04, 0.04));
      addShadowMesh(
        bodyGeo,
        createSolidBodyMaterial(spec.bodyColor, 'leather_wrap', undefined, leatherBump)
      );

      const barGeo = track(new THREE.BoxGeometry(0.1, 1.24, 0.04));
      const bar = addShadowMesh(barGeo, collarMat);
      bar.position.set(-0.28, 0.7, 0.285);

      addLabelPlaque(0.52, 0.54, 0.74, 0.305);
      addAtomizerNeck(1.42, 0.13, 0.2);

      const capGeo = track(extrudeCentered(roundedRectShape(0.68, 0.44, 0.08), 0.38, 0.03, 0.03));
      addShadowMesh(capGeo, capMat, capGroup);
      capRestY = 1.42;
      break;
    }

    case 'chanel_allure': {
      // Architectural brushed pewter-silver slab + lower crystal band + red collar ring
      const bodyGeo = track(extrudeCentered(roundedRectShape(1.04, 0.54, 0.05), 1.38, 0.04, 0.04));
      addShadowMesh(bodyGeo, createSolidBodyMaterial(spec.bodyColor, 'metallic'));

      const glassBandGeo = track(new THREE.BoxGeometry(0.98, 0.2, 0.56));
      const glassBand = new THREE.Mesh(glassBandGeo, createGlassMaterial('#E2E8F0', 0.48));
      glassBand.position.y = 0.12;
      group.add(glassBand);

      const redCollarGeo = track(new THREE.CylinderGeometry(0.18, 0.18, 0.06, 28));
      const redCollar = addShadowMesh(redCollarGeo, collarMat);
      redCollar.position.y = 1.46;

      addLabelPlaque(0.6, 0.6, 0.84, 0.315);
      addAtomizerNeck(1.48, 0.13, 0.2);

      const capGeo = track(extrudeCentered(roundedRectShape(0.46, 0.42, 0.04), 0.38, 0.025, 0.025));
      addShadowMesh(capGeo, capMat, capGroup);
      capRestY = 1.48;
      break;
    }

    case 'prada_lunarossa': {
      // Rounded-capsule oval metallic/glass shield + iconic central vertical crimson stripe
      const bodyGeo = track(extrudeCentered(roundedRectShape(1.06, 0.52, 0.25), 1.4, 0.05, 0.05));
      const bodyMat = spec.isTranslucentBody
        ? createGlassMaterial(spec.glassTint, spec.glassOpacity)
        : createSolidBodyMaterial(spec.bodyColor, spec.finish);
      const body = addShadowMesh(bodyGeo, bodyMat);
      body.renderOrder = 2;

      // Dark metallic upper shield
      const shieldGeo = track(extrudeCentered(roundedRectShape(1.08, 0.55, 0.25), 0.86, 0.03, 0.03));
      const shield = addShadowMesh(shieldGeo, createSolidBodyMaterial(spec.bodyColor, 'metallic'));
      shield.position.y = 0.54;

      if (spec.isTranslucentBody) {
        const liqH = 0.44 * fill;
        const liqGeo = track(new THREE.BoxGeometry(0.84, liqH, 0.34));
        const liq = new THREE.Mesh(liqGeo, liquidMat);
        liq.position.y = 0.1 + liqH / 2;
        liq.renderOrder = 1;
        group.add(liq);
      }

      // Signature Prada Luna Rossa vertical red center stripe
      const stripeGeo = track(new THREE.BoxGeometry(0.11, 1.36, 0.035));
      const stripeMat = createSolidBodyMaterial('#DC2626', 'gloss_lacquer');
      const stripe = addShadowMesh(stripeGeo, stripeMat);
      stripe.position.set(0, 0.74, 0.298);

      addLabelPlaque(0.48, 0.48, 0.92, 0.318);
      addAtomizerNeck(1.48, 0.13, 0.2);

      const capGeo = track(new THREE.CylinderGeometry(0.22, 0.24, 0.38, 28));
      const cap = addShadowMesh(capGeo, capMat, capGroup);
      cap.position.y = 0.19;
      capRestY = 1.48;
      break;
    }

    case 'ortoparisi_megamare': {
      // Heavy round clear glass cylinder + tall oxidized sea-salt tarnished metal cap
      const bodyGeo = track(new THREE.CylinderGeometry(0.46, 0.46, 0.96, 36));
      const body = addShadowMesh(bodyGeo, createGlassMaterial(spec.glassTint, spec.glassOpacity));
      body.position.y = 0.48;
      body.renderOrder = 2;

      const liqH = 0.74 * fill;
      const liqGeo = track(new THREE.CylinderGeometry(0.39, 0.39, liqH, 32));
      const liq = new THREE.Mesh(liqGeo, liquidMat);
      liq.position.y = 0.12 + liqH / 2;
      liq.renderOrder = 1;
      group.add(liq);

      addLabelPlaque(0.54, 0.46, 0.5, 0.464, 0.466);
      addAtomizerNeck(0.96, 0.14, 0.2);

      const leatherBump = track(createLeatherBumpTexture());
      const tallCapGeo = track(new THREE.CylinderGeometry(0.38, 0.38, 0.88, 32));
      const tallCapMat = createSolidBodyMaterial(spec.capColor, 'metallic', undefined, leatherBump);
      const tallCap = addShadowMesh(tallCapGeo, tallCapMat, capGroup);
      tallCap.position.y = 0.44;
      capRestY = 0.96;
      break;
    }

    case 'crivelli_oud': {
      // Heavy pebbled amber-crimson glass cylinder + hammered dark leather cylindrical cap
      const leatherBump = track(createLeatherBumpTexture());
      const bodyGeo = track(new THREE.CylinderGeometry(0.46, 0.46, 1.24, 36));
      const body = addShadowMesh(bodyGeo, createGlassMaterial(spec.glassTint, spec.glassOpacity));
      body.position.y = 0.62;
      body.renderOrder = 2;

      const liqH = 0.94 * fill;
      const liqGeo = track(new THREE.CylinderGeometry(0.39, 0.39, liqH, 32));
      const liq = new THREE.Mesh(liqGeo, liquidMat);
      liq.position.y = 0.14 + liqH / 2;
      liq.renderOrder = 1;
      group.add(liq);

      addLabelPlaque(0.56, 0.54, 0.66, 0.464, 0.466);
      addAtomizerNeck(1.26, 0.14, 0.2);

      const capGeo = track(new THREE.CylinderGeometry(0.3, 0.3, 0.48, 32));
      const cap = addShadowMesh(
        capGeo,
        createSolidBodyMaterial(spec.capColor, 'leather_wrap', undefined, leatherBump),
        capGroup
      );
      cap.position.y = 0.24;
      const goldBand = new THREE.Mesh(track(new THREE.CylinderGeometry(0.305, 0.305, 0.04, 32)), collarMat);
      goldBand.position.y = 0.02;
      capGroup.add(goldBand);
      capRestY = 1.26;
      break;
    }

    case 'lattafa_kingdom': {
      // Brushed gold & ivory regal shield-bust flacon + golden crown collar + fluted gold cap
      const pts = [
        new THREE.Vector2(0, 0),
        new THREE.Vector2(0.36, 0),
        new THREE.Vector2(0.46, 0.18),
        new THREE.Vector2(0.48, 0.72),
        new THREE.Vector2(0.42, 1.22),
        new THREE.Vector2(0.24, 1.42),
        new THREE.Vector2(0, 1.42),
      ];
      const bodyGeo = track(new THREE.LatheGeometry(pts, 32));
      bodyGeo.scale(1.12, 1, 0.68);
      addShadowMesh(bodyGeo, createSolidBodyMaterial(spec.bodyColor, 'metallic'));

      const shieldGeo = track(new THREE.CylinderGeometry(0.3, 0.3, 0.05, 6));
      shieldGeo.rotateX(Math.PI / 2);
      const shield = addShadowMesh(shieldGeo, collarMat);
      shield.position.set(0, 0.78, 0.33);

      addLabelPlaque(0.5, 0.5, 0.78, 0.362);
      addAtomizerNeck(1.42, 0.13, 0.2);

      const crownGeo = track(new THREE.CylinderGeometry(0.32, 0.24, 0.38, 12));
      const crown = addShadowMesh(crownGeo, capMat, capGroup);
      crown.position.y = 0.19;
      capRestY = 1.42;
      break;
    }

    case 'lattafa_his_confession': {
      // Sculpted alabaster-white draped bust & hooded cowl statue silhouette + gold plinth
      const baseGeo = track(new THREE.CylinderGeometry(0.46, 0.5, 0.14, 32));
      const base = addShadowMesh(baseGeo, collarMat);
      base.position.y = 0.07;

      const cloakPts = [
        new THREE.Vector2(0, 0.14),
        new THREE.Vector2(0.45, 0.14),
        new THREE.Vector2(0.48, 0.52),
        new THREE.Vector2(0.42, 1.02),
        new THREE.Vector2(0.28, 1.32),
        new THREE.Vector2(0, 1.32),
      ];
      const cloakGeo = track(new THREE.LatheGeometry(cloakPts, 28));
      cloakGeo.scale(1.08, 1, 0.84);
      const cloakMat = createSolidBodyMaterial(spec.bodyColor, 'matte_lacquer');
      addShadowMesh(cloakGeo, cloakMat);

      addLabelPlaque(0.48, 0.44, 0.62, 0.4);
      addAtomizerNeck(1.32, 0.12, 0.2);

      // Sculpted hooded bust head cap
      const hoodGeo = track(new THREE.SphereGeometry(0.3, 24, 20));
      hoodGeo.scale(0.95, 1.25, 1.05);
      const hood = addShadowMesh(hoodGeo, cloakMat, capGroup);
      hood.position.y = 0.32;
      capRestY = 1.32;
      break;
    }

    case 'lattafa_fakhar': {
      // Heavy architectural obsidian cube wrapped in silver geometric lattice ribs
      const bodyGeo = track(extrudeCentered(roundedRectShape(1.0, 0.64, 0.06), 1.36, 0.04, 0.04));
      addShadowMesh(bodyGeo, createSolidBodyMaterial(spec.bodyColor, spec.finish));

      // Diagonal geometric metallic chevron lattice bars
      for (const ang of [-0.45, 0.45]) {
        const ribGeo = track(new THREE.BoxGeometry(0.08, 1.28, 0.7));
        const rib = addShadowMesh(ribGeo, collarMat);
        rib.position.set(0, 0.72, 0);
        rib.rotation.z = ang;
      }

      addLabelPlaque(0.56, 0.56, 0.74, 0.365);
      addAtomizerNeck(1.44, 0.13, 0.2);

      const capGeo = track(extrudeCentered(roundedRectShape(0.46, 0.46, 0.04), 0.42, 0.03, 0.03));
      addShadowMesh(capGeo, capMat, capGroup);
      capRestY = 1.44;
      break;
    }

    case 'afnan_supremacy': {
      // Sculpted metallic hip-flask with raised round medallion crest & heavy crown ring cap
      const shape = roundedRectShape(1.16, 0.56, 0.24);
      const bodyGeo = track(extrudeCentered(shape, 1.36, 0.06, 0.06));
      addShadowMesh(bodyGeo, createSolidBodyMaterial(spec.bodyColor, spec.finish));

      const ringGeo = track(new THREE.TorusGeometry(0.3, 0.035, 12, 32));
      const ring = addShadowMesh(ringGeo, collarMat);
      ring.position.set(0, 0.78, 0.34);

      addLabelPlaque(0.54, 0.54, 0.78, 0.348);
      addAtomizerNeck(1.44, 0.14, 0.2);

      const capGeo = track(new THREE.CylinderGeometry(0.24, 0.22, 0.36, 28));
      const cap = addShadowMesh(capGeo, capMat, capGroup);
      cap.position.y = 0.18;
      const ringTop = new THREE.Mesh(track(new THREE.TorusGeometry(0.18, 0.025, 10, 24)), collarMat);
      ringTop.position.y = 0.46;
      capGroup.add(ringTop);
      capRestY = 1.44;
      break;
    }

    case 'afnan_9pm': {
      // Heavy thick-bottomed square crystal block with lacquer arch frame + brushed cylinder cap
      const baseGeo = track(extrudeCentered(roundedRectShape(1.06, 0.62, 0.06), 0.22, 0.03, 0.03));
      addShadowMesh(baseGeo, createGlassMaterial('#F8FAFC', 0.48));

      const bodyGeo = track(extrudeCentered(roundedRectShape(1.02, 0.58, 0.06), 1.24, 0.035, 0.035));
      const bodyMat = spec.isTranslucentBody
        ? createGlassMaterial(spec.glassTint, spec.glassOpacity)
        : createSolidBodyMaterial(spec.bodyColor, spec.finish);
      const body = addShadowMesh(bodyGeo, bodyMat);
      body.position.y = 0.18;
      body.renderOrder = 2;

      if (spec.isTranslucentBody) {
        const liqH = 0.96 * fill;
        const liqGeo = track(new THREE.BoxGeometry(0.84, liqH, 0.42));
        const liq = new THREE.Mesh(liqGeo, liquidMat);
        liq.position.y = 0.24 + liqH / 2;
        liq.renderOrder = 1;
        group.add(liq);
      }

      // Signature outer collar frame
      const frameGeo = track(new THREE.BoxGeometry(1.06, 0.06, 0.62));
      const frame = addShadowMesh(frameGeo, collarMat);
      frame.position.y = 1.42;

      addLabelPlaque(0.58, 0.58, 0.84, 0.335);
      addAtomizerNeck(1.48, 0.14, 0.2);

      const capGeo = track(new THREE.CylinderGeometry(0.26, 0.26, 0.46, 32));
      const cap = addShadowMesh(capGeo, capMat, capGroup);
      cap.position.y = 0.23;
      capRestY = 1.48;
      break;
    }

    case 'afnan_turathi': {
      // Sculpted oval arch Art-Deco fluted glass flacon + golden lattice collar
      const pts = [
        new THREE.Vector2(0, 0),
        new THREE.Vector2(0.38, 0),
        new THREE.Vector2(0.52, 0.35),
        new THREE.Vector2(0.5, 0.95),
        new THREE.Vector2(0.36, 1.32),
        new THREE.Vector2(0.18, 1.44),
        new THREE.Vector2(0, 1.44),
      ];
      const bodyGeo = track(new THREE.LatheGeometry(pts, 16));
      bodyGeo.scale(1.12, 1, 0.64);
      const body = addShadowMesh(bodyGeo, createGlassMaterial(spec.glassTint, spec.glassOpacity));
      body.renderOrder = 2;

      const liqH = 0.98 * fill;
      const liqGeo = track(new THREE.CylinderGeometry(0.4, 0.34, liqH, 16));
      liqGeo.scale(1.05, 1, 0.58);
      const liq = new THREE.Mesh(liqGeo, liquidMat);
      liq.position.y = 0.14 + liqH / 2;
      liq.renderOrder = 1;
      group.add(liq);

      // Gold geometric Art-Deco shoulder arch
      const archGeo = track(new THREE.TorusGeometry(0.34, 0.025, 10, 24, Math.PI));
      const arch = addShadowMesh(archGeo, collarMat);
      arch.position.set(0, 1.02, 0.32);

      addLabelPlaque(0.52, 0.52, 0.68, 0.332);
      addAtomizerNeck(1.44, 0.13, 0.2);

      const capGeo = track(new THREE.CylinderGeometry(0.28, 0.2, 0.42, 12));
      const cap = addShadowMesh(capGeo, capMat, capGroup);
      cap.position.y = 0.21;
      capRestY = 1.44;
      break;
    }

    case 'larive_extreme': {
      // Clear rectangular glass flacon, dark smoked liquid tint, matte black cap, silver typography
      const baseGeo = track(extrudeCentered(roundedRectShape(0.98, 0.56, 0.04), 0.16, 0.025, 0.025));
      addShadowMesh(baseGeo, createGlassMaterial('#F8FAFC', 0.44));

      const bodyGeo = track(extrudeCentered(roundedRectShape(0.96, 0.54, 0.04), 1.3, 0.03, 0.03));
      const body = addShadowMesh(bodyGeo, createGlassMaterial(spec.glassTint, spec.glassOpacity));
      body.position.y = 0.12;
      body.renderOrder = 2;

      const liqH = 0.98 * fill;
      const liqGeo = track(new THREE.BoxGeometry(0.8, liqH, 0.38));
      const liq = new THREE.Mesh(liqGeo, liquidMat);
      liq.position.y = 0.18 + liqH / 2;
      liq.renderOrder = 1;
      group.add(liq);

      addLabelPlaque(0.58, 0.58, 0.78, 0.308);
      addAtomizerNeck(1.44, 0.13, 0.2);

      const capGeo = track(extrudeCentered(roundedRectShape(0.48, 0.38, 0.04), 0.4, 0.025, 0.025));
      addShadowMesh(capGeo, createSolidBodyMaterial(spec.capColor, 'matte_lacquer'), capGroup);
      capRestY = 1.44;
      break;
    }

    case 'larive_heroic': {
      // Sculpted angular dark-navy/charcoal flacon with subtle metallic trim & dark ergonomic cap
      const bodyGeo = track(new THREE.CylinderGeometry(0.5, 0.42, 1.38, 6));
      bodyGeo.scale(1.12, 1, 0.62);
      const body = addShadowMesh(bodyGeo, createSolidBodyMaterial(spec.bodyColor, 'matte_lacquer'));
      body.position.y = 0.69;

      const trimGeo = track(new THREE.CylinderGeometry(0.51, 0.49, 0.06, 6));
      trimGeo.scale(1.12, 1, 0.62);
      const trim = addShadowMesh(trimGeo, collarMat);
      trim.position.y = 1.24;

      addLabelPlaque(0.54, 0.54, 0.74, 0.315);
      addAtomizerNeck(1.38, 0.13, 0.2);

      const capGeo = track(new THREE.CylinderGeometry(0.24, 0.3, 0.42, 6));
      capGeo.scale(1.06, 1, 0.78);
      const cap = addShadowMesh(capGeo, createSolidBodyMaterial(spec.capColor, 'matte_lacquer'), capGroup);
      cap.position.y = 0.21;
      capRestY = 1.38;
      break;
    }

    case 'fa_liquid_brun': {
      // Heavy rectangular apothecary flacon, thick glass base, warm cognac-amber tinted glass, raised bronze/copper plaque, dark bronze/wood-grain cylindrical cap
      const thickBaseGeo = track(extrudeCentered(roundedRectShape(1.06, 0.64, 0.08), 0.2, 0.035, 0.035));
      addShadowMesh(thickBaseGeo, createGlassMaterial('#FDE68A', 0.48));

      const bodyGeo = track(extrudeCentered(roundedRectShape(1.04, 0.62, 0.08), 1.32, 0.04, 0.04));
      const body = addShadowMesh(bodyGeo, createGlassMaterial(spec.glassTint, spec.glassOpacity));
      body.position.y = 0.16;
      body.renderOrder = 2;

      const liqH = 0.98 * fill;
      const liqGeo = track(extrudeCentered(roundedRectShape(0.86, 0.46, 0.05), liqH, 0.02, 0.02));
      const liq = new THREE.Mesh(liqGeo, liquidMat);
      liq.position.y = 0.22;
      liq.renderOrder = 1;
      group.add(liq);

      // Raised bronze/copper beveled front plaque
      const copperMat = createMetalMaterial('#B87333', 0.24, 0.88);
      const plaqueFrameGeo = track(extrudeCentered(roundedRectShape(0.66, 0.05, 0.015), 0.72, 0.015, 0.015));
      const plaqueFrame = addShadowMesh(plaqueFrameGeo, copperMat);
      plaqueFrame.position.set(0, 0.44, 0.34);

      addLabelPlaque(0.58, 0.64, 0.8, 0.382);
      addAtomizerNeck(1.5, 0.14, 0.2);

      // Dark bronze / wood-grain cylindrical cap
      const woodTex = track(createWalnutGrainTexture(maxAnisotropy));
      const woodCapMat = createSolidBodyMaterial('#4E2F1A', 'matte_lacquer', woodTex, woodTex);
      const capGeo = track(new THREE.CylinderGeometry(0.28, 0.29, 0.46, 32));
      const cap = addShadowMesh(capGeo, woodCapMat, capGroup);
      cap.position.y = 0.23;
      const capRing = new THREE.Mesh(track(new THREE.CylinderGeometry(0.295, 0.295, 0.05, 32)), copperMat);
      capRing.position.y = 0.025;
      capGroup.add(capRing);

      capRestY = 1.5;
      break;
    }

    case 'fa_royal_blend': {
      // Faceted crystal cognac-carafe decanter, deep ruby-mahogany liquid tint, ornate gold-foil medallion, heavy faceted crystal/gold stopper
      const baseGeo = track(new THREE.CylinderGeometry(0.56, 0.48, 0.2, 12));
      baseGeo.scale(1.12, 1, 0.76);
      const base = addShadowMesh(baseGeo, createGlassMaterial('#FDE68A', 0.44));
      base.position.y = 0.1;

      // Flared cognac carafe silhouette (broad crystal shoulders tapering smoothly to bottleneck)
      const carafePts = [
        new THREE.Vector2(0, 0.2),
        new THREE.Vector2(0.52, 0.2),
        new THREE.Vector2(0.62, 0.56),
        new THREE.Vector2(0.56, 1.02),
        new THREE.Vector2(0.32, 1.3),
        new THREE.Vector2(0.18, 1.44),
        new THREE.Vector2(0, 1.44),
      ];
      const bodyGeo = track(new THREE.LatheGeometry(carafePts, 12));
      bodyGeo.scale(1.12, 1, 0.76);
      const body = addShadowMesh(bodyGeo, createGlassMaterial(spec.glassTint, spec.glassOpacity));
      body.renderOrder = 2;

      const liqH = 0.88 * fill;
      const liqGeo = track(new THREE.CylinderGeometry(0.46, 0.42, liqH, 12));
      liqGeo.scale(1.06, 1, 0.7);
      const liq = new THREE.Mesh(liqGeo, liquidMat);
      liq.position.y = 0.24 + liqH / 2;
      liq.renderOrder = 1;
      group.add(liq);

      // Ornate gold-foil medallion emblem
      const medGeo = track(new THREE.CylinderGeometry(0.33, 0.33, 0.036, 12));
      medGeo.rotateX(Math.PI / 2);
      const med = addShadowMesh(medGeo, collarMat);
      med.position.set(0, 0.74, 0.45);
      addLabelPlaque(0.54, 0.54, 0.74, 0.472);
      addAtomizerNeck(1.44, 0.14, 0.22);

      // Heavy faceted crystal & gold stopper
      const goldStem = addShadowMesh(track(new THREE.CylinderGeometry(0.2, 0.18, 0.14, 12)), collarMat, capGroup);
      goldStem.position.y = 0.07;
      const crystalStopperGeo = track(new THREE.OctahedronGeometry(0.3, 0));
      crystalStopperGeo.scale(1.1, 0.95, 0.9);
      const crystalStopper = addShadowMesh(
        crystalStopperGeo,
        createGlassMaterial('#FEF3C7', 0.55),
        capGroup
      );
      crystalStopper.position.y = 0.34;

      capRestY = 1.44;
      break;
    }

    case 'alhambra_azure': {
      // Tall cylindrical apothecary translucent cobalt-blue glass bottle, clean minimalist white/silver label, black cylindrical cap
      const baseGeo = track(new THREE.CylinderGeometry(0.39, 0.37, 0.16, 40));
      const base = addShadowMesh(baseGeo, createGlassMaterial('#7DD3FC', 0.52));
      base.position.y = 0.08;

      const bodyGeo = track(new THREE.CylinderGeometry(0.39, 0.39, 1.56, 40));
      const body = addShadowMesh(bodyGeo, createGlassMaterial(spec.glassTint, spec.glassOpacity));
      body.position.y = 0.86;
      body.renderOrder = 2;

      const shoulderGeo = track(new THREE.SphereGeometry(0.39, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2));
      shoulderGeo.scale(1, 0.42, 1);
      const shoulder = addShadowMesh(shoulderGeo, createGlassMaterial(spec.glassTint, spec.glassOpacity));
      shoulder.position.y = 1.64;

      const liqH = 1.24 * fill;
      const liqGeo = track(new THREE.CylinderGeometry(0.34, 0.34, liqH, 32));
      const liq = new THREE.Mesh(liqGeo, liquidMat);
      liq.position.y = 0.18 + liqH / 2;
      liq.renderOrder = 1;
      group.add(liq);

      addLabelPlaque(0.54, 0.58, 0.92, 0.392, 0.394);
      addAtomizerNeck(1.76, 0.115, 0.2);

      // Matte black cylindrical cap with thin silver base band
      const capGeo = track(new THREE.CylinderGeometry(0.21, 0.21, 0.44, 32));
      const cap = addShadowMesh(capGeo, createSolidBodyMaterial(spec.capColor, 'matte_lacquer'), capGroup);
      cap.position.y = 0.22;
      const silverRim = new THREE.Mesh(track(new THREE.CylinderGeometry(0.215, 0.215, 0.03, 32)), collarMat);
      silverRim.position.y = 0.015;
      capGroup.add(silverRim);

      capRestY = 1.76;
      break;
    }

    case 'fa_vulcan_feu': {
      // Sculpted dark-obsidian and fiery amber-gradient glass flacon with volcanic/reptilian metallic relief, gold-accented crest, heavy metallic cap
      const bodyGeo = track(extrudeCentered(roundedRectShape(1.06, 0.58, 0.14), 1.38, 0.05, 0.05));
      const body = addShadowMesh(bodyGeo, createGlassMaterial(spec.glassTint, spec.glassOpacity));
      body.renderOrder = 2;

      // Obsidian armored shoulder cap & lower gradient base
      const obsidianShoulder = addShadowMesh(
        track(extrudeCentered(roundedRectShape(1.08, 0.6, 0.14), 0.42, 0.03, 0.03)),
        createSolidBodyMaterial('#141216', 'gloss_lacquer')
      );
      obsidianShoulder.position.y = 0.98;

      const liqH = 0.86 * fill;
      const liqGeo = track(new THREE.BoxGeometry(0.86, liqH, 0.4));
      const liq = new THREE.Mesh(liqGeo, liquidMat);
      liq.position.y = 0.14 + liqH / 2;
      liq.renderOrder = 1;
      group.add(liq);

      // Volcanic / reptilian overlapping metallic relief scales along flanks
      for (const side of [-1, 1]) {
        for (let row = 0; row < 4; row++) {
          const scaleGeo = track(new THREE.OctahedronGeometry(0.095, 0));
          scaleGeo.scale(0.55, 1.35, 1.65);
          const scale = addShadowMesh(scaleGeo, collarMat);
          scale.position.set(side * 0.52, 0.28 + row * 0.23, 0.02);
          scale.rotation.z = side * 0.25;
        }
      }

      const goldCrest = addShadowMesh(track(new THREE.CylinderGeometry(0.29, 0.29, 0.04, 6)), collarMat);
      goldCrest.rotation.x = Math.PI / 2;
      goldCrest.position.set(0, 0.72, 0.33);

      addLabelPlaque(0.54, 0.54, 0.72, 0.352);
      addAtomizerNeck(1.44, 0.14, 0.2);

      // Heavy sculpted volcanic metallic gold cap
      const capGeo = track(new THREE.CylinderGeometry(0.28, 0.24, 0.46, 8));
      const cap = addShadowMesh(capGeo, capMat, capGroup);
      cap.position.y = 0.23;
      capRestY = 1.44;
      break;
    }

    case 'arabiyat_marwa': {
      // Sleek architectural heavy-glass rectangular bottle with brushed silver/champagne-gold collar, subtle glass gradient, minimalist modernist plaque
      const baseGeo = track(extrudeCentered(roundedRectShape(0.98, 0.56, 0.04), 0.22, 0.03, 0.03));
      addShadowMesh(baseGeo, createGlassMaterial('#E0F2FE', 0.45));

      const bodyGeo = track(extrudeCentered(roundedRectShape(0.96, 0.54, 0.04), 1.32, 0.03, 0.03));
      const body = addShadowMesh(bodyGeo, createGlassMaterial(spec.glassTint, spec.glassOpacity));
      body.position.y = 0.16;
      body.renderOrder = 2;

      const liqH = 0.96 * fill;
      const liqGeo = track(new THREE.BoxGeometry(0.8, liqH, 0.38));
      const liq = new THREE.Mesh(liqGeo, liquidMat);
      liq.position.y = 0.22 + liqH / 2;
      liq.renderOrder = 1;
      group.add(liq);

      // Brushed champagne-gold / silver architectural collar band
      const collarBand = addShadowMesh(
        track(extrudeCentered(roundedRectShape(0.98, 0.56, 0.04), 0.09, 0.015, 0.015)),
        collarMat
      );
      collarBand.position.y = 1.42;

      addLabelPlaque(0.56, 0.62, 0.82, 0.305);
      addAtomizerNeck(1.52, 0.13, 0.2);

      // Sleek architectural rectangular metallic cap
      const capGeo = track(extrudeCentered(roundedRectShape(0.46, 0.38, 0.03), 0.4, 0.025, 0.025));
      addShadowMesh(capGeo, capMat, capGroup);
      capRestY = 1.52;
      break;
    }

    case 'larive_flacon': {
      // Tapered architectural smoked-glass wedge / bronze-ribbed flask
      const bodyGeo = track(new THREE.CylinderGeometry(0.5, 0.38, 1.38, 8));
      bodyGeo.scale(1.1, 1, 0.64);
      const body = addShadowMesh(bodyGeo, createGlassMaterial(spec.glassTint, spec.glassOpacity));
      body.position.y = 0.69;
      body.renderOrder = 2;

      const liqH = 0.96 * fill;
      const liqGeo = track(new THREE.CylinderGeometry(0.4, 0.31, liqH, 8));
      liqGeo.scale(1.04, 1, 0.58);
      const liq = new THREE.Mesh(liqGeo, liquidMat);
      liq.position.y = 0.16 + liqH / 2;
      liq.renderOrder = 1;
      group.add(liq);

      addLabelPlaque(0.54, 0.54, 0.78, 0.325);
      addAtomizerNeck(1.38, 0.13, 0.2);

      const capGeo = track(new THREE.CylinderGeometry(0.26, 0.28, 0.44, 16));
      const cap = addShadowMesh(capGeo, capMat, capGroup);
      cap.position.y = 0.22;
      capRestY = 1.38;
      break;
    }

    case 'theom_cherry': {
      // Faceted ruby-cherry jewel decanter with gilded gold crest plate & faceted crystal stopper
      const bodyGeo = track(new THREE.CylinderGeometry(0.54, 0.46, 1.28, 10));
      bodyGeo.scale(1.08, 1, 0.74);
      const body = addShadowMesh(bodyGeo, createGlassMaterial(spec.glassTint, spec.glassOpacity));
      body.position.y = 0.74;
      body.renderOrder = 2;

      const baseGeo = track(new THREE.BoxGeometry(0.96, 0.18, 0.76));
      const base = addShadowMesh(baseGeo, createGlassMaterial('#9F1239', 0.65));
      base.position.y = 0.09;

      const liqH = 0.94 * fill;
      const liqGeo = track(new THREE.CylinderGeometry(0.42, 0.37, liqH, 10));
      liqGeo.scale(1.04, 1, 0.7);
      const liq = new THREE.Mesh(liqGeo, liquidMat);
      liq.position.y = 0.2 + liqH / 2;
      liq.renderOrder = 1;
      group.add(liq);

      const crestPlate = addShadowMesh(track(new THREE.BoxGeometry(0.64, 0.64, 0.03)), collarMat);
      crestPlate.position.set(0, 0.76, 0.39);
      addLabelPlaque(0.56, 0.56, 0.76, 0.408);
      addAtomizerNeck(1.38, 0.13, 0.2);

      const stopperGeo = track(new THREE.OctahedronGeometry(0.28, 0));
      const stopper = addShadowMesh(stopperGeo, capMat, capGroup);
      stopper.position.y = 0.26;
      capRestY = 1.38;
      break;
    }

    case 'versace_eros': {
      // Turquoise square crystal cube with Greek key Greca rim + gold Medusa medallion
      const bodyGeo = track(extrudeCentered(roundedRectShape(1.08, 0.6, 0.05), 1.34, 0.035, 0.035));
      const body = addShadowMesh(bodyGeo, createGlassMaterial(spec.glassTint, spec.glassOpacity));
      body.renderOrder = 2;

      const liqH = 1.02 * fill;
      const liqGeo = track(new THREE.BoxGeometry(0.9, liqH, 0.42));
      const liq = new THREE.Mesh(liqGeo, liquidMat);
      liq.position.y = 0.16 + liqH / 2;
      liq.renderOrder = 1;
      group.add(liq);

      // Gold Medusa center medallion + top Greca trim bar
      const medusaGeo = track(new THREE.CylinderGeometry(0.26, 0.26, 0.04, 24));
      medusaGeo.rotateX(Math.PI / 2);
      const medusa = addShadowMesh(medusaGeo, collarMat);
      medusa.position.set(0, 0.78, 0.335);

      const friezeGeo = track(new THREE.BoxGeometry(1.1, 0.1, 0.64));
      const frieze = addShadowMesh(friezeGeo, collarMat);
      frieze.position.y = 1.34;

      addLabelPlaque(0.5, 0.5, 0.78, 0.358);
      addAtomizerNeck(1.42, 0.13, 0.2);

      const capGeo = track(extrudeCentered(roundedRectShape(0.46, 0.46, 0.04), 0.42, 0.03, 0.03));
      addShadowMesh(capGeo, capMat, capGroup);
      const capGold = new THREE.Mesh(track(new THREE.BoxGeometry(0.48, 0.06, 0.48)), collarMat);
      capGold.position.y = 0.03;
      capGroup.add(capGold);
      capRestY = 1.42;
      break;
    }

    case 'mfk_br540': {
      // Baccarat Rouge 540 crimson crystal monolith + architectural recessed gold plate + heavy gold cap
      const bodyGeo = track(extrudeCentered(roundedRectShape(0.96, 0.66, 0.04), 1.32, 0.03, 0.03));
      const body = addShadowMesh(bodyGeo, createGlassMaterial(spec.glassTint, spec.glassOpacity));
      body.renderOrder = 2;

      const liqH = 0.98 * fill;
      const liqGeo = track(new THREE.BoxGeometry(0.78, liqH, 0.48));
      const liq = new THREE.Mesh(liqGeo, liquidMat);
      liq.position.y = 0.16 + liqH / 2;
      liq.renderOrder = 1;
      group.add(liq);

      const plateGeo = track(new THREE.BoxGeometry(0.68, 0.72, 0.03));
      const plate = addShadowMesh(plateGeo, collarMat);
      plate.position.set(0, 0.7, 0.35);

      addLabelPlaque(0.58, 0.62, 0.7, 0.368);
      addAtomizerNeck(1.38, 0.13, 0.2);

      const capGeo = track(extrudeCentered(roundedRectShape(0.42, 0.42, 0.03), 0.42, 0.025, 0.025));
      addShadowMesh(capGeo, capMat, capGroup);
      capRestY = 1.38;
      break;
    }

    case 'atelier_prism':
    default: {
      const shapeKind = spec.customShape || 'faceted_decanter';
      if (shapeKind === 'rectangular_apothecary') {
        const baseGeo = track(extrudeCentered(roundedRectShape(1.04, 0.62, 0.07), 0.18, 0.03, 0.03));
        addShadowMesh(baseGeo, createGlassMaterial('#F8FAFC', 0.44));

        const bodyGeo = track(extrudeCentered(roundedRectShape(1.02, 0.6, 0.07), 1.32, 0.035, 0.035));
        const body = addShadowMesh(bodyGeo, createGlassMaterial(spec.glassTint, spec.glassOpacity));
        body.position.y = 0.15;
        body.renderOrder = 2;

        const liqH = 0.98 * fill;
        const liqGeo = track(extrudeCentered(roundedRectShape(0.84, 0.44, 0.04), liqH, 0.02, 0.02));
        const liq = new THREE.Mesh(liqGeo, liquidMat);
        liq.position.y = 0.21;
        liq.renderOrder = 1;
        group.add(liq);

        addLabelPlaque(0.58, 0.6, 0.82, 0.34);
        addAtomizerNeck(1.5, 0.135, 0.2);

        const capGeo = track(new THREE.CylinderGeometry(0.25, 0.25, 0.44, 32));
        const cap = addShadowMesh(capGeo, capMat, capGroup);
        cap.position.y = 0.22;
        capRestY = 1.5;
      } else if (shapeKind === 'square_tumbler') {
        const baseGeo = track(extrudeCentered(roundedRectShape(1.04, 1.04, 0.06), 0.22, 0.03, 0.03));
        addShadowMesh(baseGeo, createGlassMaterial('#F8FAFC', 0.46));

        const bodyGeo = track(extrudeCentered(roundedRectShape(1.02, 1.02, 0.06), 1.12, 0.035, 0.035));
        const body = addShadowMesh(bodyGeo, createGlassMaterial(spec.glassTint, spec.glassOpacity));
        body.position.y = 0.18;
        body.renderOrder = 2;

        const liqH = 0.88 * fill;
        const liqGeo = track(extrudeCentered(roundedRectShape(0.84, 0.84, 0.04), liqH, 0.02, 0.02));
        const liq = new THREE.Mesh(liqGeo, liquidMat);
        liq.position.y = 0.24;
        liq.renderOrder = 1;
        group.add(liq);

        addLabelPlaque(0.58, 0.58, 0.78, 0.545);
        addAtomizerNeck(1.34, 0.14, 0.2);

        const capGeo = track(extrudeCentered(roundedRectShape(0.52, 0.52, 0.05), 0.44, 0.03, 0.03));
        addShadowMesh(capGeo, capMat, capGroup);
        capRestY = 1.34;
      } else if (shapeKind === 'cylindrical') {
        const baseGeo = track(new THREE.CylinderGeometry(0.42, 0.4, 0.16, 40));
        const base = addShadowMesh(baseGeo, createGlassMaterial('#F8FAFC', 0.46));
        base.position.y = 0.08;

        const bodyGeo = track(new THREE.CylinderGeometry(0.42, 0.42, 1.48, 40));
        const body = addShadowMesh(bodyGeo, createGlassMaterial(spec.glassTint, spec.glassOpacity));
        body.position.y = 0.84;
        body.renderOrder = 2;

        const shoulderGeo = track(new THREE.SphereGeometry(0.42, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2));
        shoulderGeo.scale(1, 0.4, 1);
        const shoulder = addShadowMesh(shoulderGeo, createGlassMaterial(spec.glassTint, spec.glassOpacity));
        shoulder.position.y = 1.58;

        const liqH = 1.18 * fill;
        const liqGeo = track(new THREE.CylinderGeometry(0.36, 0.36, liqH, 32));
        const liq = new THREE.Mesh(liqGeo, liquidMat);
        liq.position.y = 0.18 + liqH / 2;
        liq.renderOrder = 1;
        group.add(liq);

        addLabelPlaque(0.54, 0.58, 0.88, 0.422, 0.424);
        addAtomizerNeck(1.7, 0.125, 0.2);

        const capGeo = track(new THREE.CylinderGeometry(0.22, 0.22, 0.44, 32));
        const cap = addShadowMesh(capGeo, capMat, capGroup);
        cap.position.y = 0.22;
        capRestY = 1.7;
      } else if (shapeKind === 'sculpted_angular') {
        // Sculpted modern asymmetric crystal flacon matching luxury studio aesthetic
        const asymShape = new THREE.Shape();
        asymShape.moveTo(-0.48, -0.32);
        asymShape.lineTo(0.48, -0.32);
        asymShape.lineTo(0.56, 0.26);
        asymShape.lineTo(-0.42, 0.34);
        asymShape.closePath();

        const baseGeo = track(extrudeCentered(roundedRectShape(1.04, 0.62, 0.06), 0.18, 0.035, 0.035));
        addShadowMesh(baseGeo, createGlassMaterial('#E2E8F0', 0.48));

        const bodyGeo = track(extrudeCentered(roundedRectShape(1.02, 0.6, 0.08), 1.32, 0.05, 0.05));
        const body = addShadowMesh(bodyGeo, createGlassMaterial(spec.glassTint, spec.glassOpacity));
        body.position.y = 0.14;
        body.rotation.z = -0.045;
        body.renderOrder = 2;

        const liqH = 0.96 * fill;
        const liqGeo = track(extrudeCentered(roundedRectShape(0.84, 0.44, 0.05), liqH, 0.02, 0.02));
        const liq = new THREE.Mesh(liqGeo, liquidMat);
        liq.position.y = 0.2;
        liq.rotation.z = -0.045;
        liq.renderOrder = 1;
        group.add(liq);

        addLabelPlaque(0.62, 0.62, 0.84, 0.352);
        addAtomizerNeck(1.48, 0.14, 0.2);

        const capGeo = track(new THREE.CylinderGeometry(0.27, 0.27, 0.46, 36));
        const cap = addShadowMesh(capGeo, capMat, capGroup);
        cap.position.y = 0.23;
        const capBand = new THREE.Mesh(
          track(new THREE.CylinderGeometry(0.276, 0.276, 0.04, 36)),
          collarMat
        );
        capBand.position.y = 0.02;
        capGroup.add(capBand);
        capRestY = 1.48;
      } else {
        // Faceted luxury crystal prism flacon (octagonal bevels + gold collar + octagonal cap)
        const bodyGeo = track(new THREE.CylinderGeometry(0.5, 0.46, 1.38, 8));
        bodyGeo.scale(1.06, 1, 0.72);
        const body = addShadowMesh(bodyGeo, createGlassMaterial(spec.glassTint, spec.glassOpacity));
        body.position.y = 0.74;
        body.renderOrder = 2;

        const baseGeo = track(new THREE.CylinderGeometry(0.46, 0.42, 0.14, 8));
        baseGeo.scale(1.06, 1, 0.72);
        const base = addShadowMesh(baseGeo, createGlassMaterial('#F8FAFC', 0.48));
        base.position.y = 0.07;

        const liqH = 1.08 * fill;
        const liqGeo = track(new THREE.CylinderGeometry(0.4, 0.37, liqH, 8));
        liqGeo.scale(1.04, 1, 0.7);
        const liq = new THREE.Mesh(liqGeo, liquidMat);
        liq.position.y = 0.18 + liqH / 2;
        liq.renderOrder = 1;
        group.add(liq);

        addLabelPlaque(0.56, 0.56, 0.76, 0.345);
        addAtomizerNeck(1.44, 0.13, 0.22);

        const capGeo = track(new THREE.CylinderGeometry(0.24, 0.26, 0.44, 8));
        const cap = addShadowMesh(capGeo, capMat, capGroup);
        cap.position.y = 0.22;
        const capRing = new THREE.Mesh(track(new THREE.CylinderGeometry(0.27, 0.27, 0.04, 8)), accentMat);
        capRing.position.y = 0.025;
        capGroup.add(capRing);

        capRestY = 1.44;
      }
      break;
    }
  }

  // Studio-grade liquid meniscus & suspended air micro-bubbles on all translucent bottles
  if (spec.isTranslucentBody && !isBoutique) {
    const liquidTargets: THREE.Mesh[] = [];
    group.traverse((obj) => {
      const m = obj as THREE.Mesh;
      if (m.isMesh && m.material === liquidMat) {
        liquidTargets.push(m);
      }
    });

    if (liquidTargets.length > 0) {
      const bubbleGeo = track(new THREE.SphereGeometry(0.011, 8, 8));
      const bubbleMat = track(
        new THREE.MeshPhysicalMaterial({
          color: new THREE.Color('#ffffff'),
          roughness: 0.04,
          metalness: 0.0,
          clearcoat: 1.0,
          ior: 1.33,
          transparent: true,
          opacity: 0.58,
          depthWrite: false,
        })
      );
      const meniscusColor = new THREE.Color(spec.liquidColor).lerp(new THREE.Color('#fff5dd'), 0.48);
      const meniscusMat = track(
        new THREE.MeshPhysicalMaterial({
          color: meniscusColor,
          roughness: 0.05,
          metalness: 0.05,
          clearcoat: 1.0,
          transparent: true,
          opacity: 0.72,
          depthWrite: false,
        })
      );

      const dummyObj = new THREE.Object3D();
      liquidTargets.forEach((liqMesh) => {
        liqMesh.geometry.computeBoundingBox();
        const bb = liqMesh.geometry.boundingBox;
        if (!bb) return;

        const sizeX = Math.max(0.2, (bb.max.x - bb.min.x) * 0.94);
        const sizeZ = Math.max(0.16, (bb.max.z - bb.min.z) * 0.94);
        const sizeY = Math.max(0.2, bb.max.y - bb.min.y);
        const cx = (bb.min.x + bb.max.x) * 0.5 + liqMesh.position.x;
        const cz = (bb.min.z + bb.max.z) * 0.5 + liqMesh.position.z;
        const topY = bb.max.y + liqMesh.position.y;
        const minY = bb.min.y + liqMesh.position.y;

        // Meniscus collar ring at liquid surface
        const menGeo = track(new THREE.RingGeometry(0.28, 0.5, 28));
        menGeo.rotateX(-Math.PI / 2);
        const meniscus = new THREE.Mesh(menGeo, meniscusMat);
        meniscus.position.set(cx, topY - 0.004, cz);
        meniscus.scale.set(sizeX, 1, sizeZ);
        meniscus.rotation.z = liqMesh.rotation.z;
        meniscus.renderOrder = 2;
        group.add(meniscus);

        // 8 suspended air micro-bubbles inside the liquid volume
        const bubbleCount = 8;
        const inst = track(new THREE.InstancedMesh(bubbleGeo, bubbleMat, bubbleCount));
        for (let b = 0; b < bubbleCount; b++) {
          const sx = Math.sin(b * 2.17 + 0.4) * (sizeX * 0.34);
          const sz = Math.cos(b * 3.13 + 0.9) * (sizeZ * 0.34);
          const sy = minY + 0.06 + ((b * 0.37) % 1) * Math.max(0.12, sizeY - 0.12);
          dummyObj.position.set(cx + sx, sy, cz + sz);
          const s = 0.72 + (b % 3) * 0.28;
          dummyObj.scale.setScalar(s);
          dummyObj.updateMatrix();
          inst.setMatrixAt(b, dummyObj.matrix);
        }
        inst.instanceMatrix.needsUpdate = true;
        inst.renderOrder = 2;
        group.add(inst);
      });
    }
  }

  capGroup.position.y = capRestY;
  capGroup.userData.restY = capRestY;
  group.add(capGroup);

  const dispose = () => {
    for (const item of disposables) {
      item.dispose();
    }
  };

  return { group, capGroup, spec, dispose };
}
