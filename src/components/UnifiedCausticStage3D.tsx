import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Fragrance } from '../types/fragrance';
import { buildPerfumeBottleGroup, BuiltBottleResult } from '../three/bottleBuilder';
import {
  CausticPedestalHandle,
  createMonumentalBackdropPlane,
  createObsidianCausticPedestal,
  MonumentalBackdropHandle,
} from '../three/causticPedestalStage';

export interface UnifiedCausticStage3DProps {
  mode: 'solo' | 'dual';
  bottle: Fragrance;
  partnerBottle?: Fragrance | null;
  monumentalText?: string;
  showMonumentalText?: boolean;
  enableOrbit?: boolean;
  enableZoom?: boolean;
  lightingWarmth?: number;
  timeHours?: number;
  capOpen?: boolean;
  activeRoleHighlight?: 'base' | 'top' | null;
  onBottleClick?: (bottleId: string) => void;
  className?: string;
  backdropColorHex?: string;
  textColorHex?: string;
  tiltDeg?: number;
}

function detectSoftwareWebGL(): boolean {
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
    return false;
  }
}

const _rayNdc = new THREE.Vector2();
const _targetAmber = new THREE.Color('#ffcf87');
const _coolWhite = new THREE.Color('#e2ecf8');

export const UnifiedCausticStage3D: React.FC<UnifiedCausticStage3DProps> = ({
  mode,
  bottle,
  partnerBottle = null,
  monumentalText = 'SCENTLAB',
  showMonumentalText = true,
  enableOrbit = true,
  enableZoom = false,
  lightingWarmth = 0.48,
  timeHours = 2.0,
  capOpen = false,
  activeRoleHighlight = null,
  onBottleClick,
  className = 'h-[430px] sm:h-[500px]',
  backdropColorHex = '#0C0C0C',
  textColorHex = '#BBCCD7',
  tiltDeg = 14,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  const modeRef = useRef(mode);
  modeRef.current = mode;
  const bottleRef = useRef(bottle);
  bottleRef.current = bottle;
  const partnerRef = useRef(partnerBottle);
  partnerRef.current = partnerBottle;
  const warmthRef = useRef(lightingWarmth);
  warmthRef.current = lightingWarmth;
  const timeHoursRef = useRef(timeHours);
  timeHoursRef.current = timeHours;
  const capOpenRef = useRef(capOpen);
  capOpenRef.current = capOpen;
  const highlightRef = useRef(activeRoleHighlight);
  highlightRef.current = activeRoleHighlight;
  const tiltRadRef = useRef(THREE.MathUtils.degToRad(tiltDeg));
  tiltRadRef.current = THREE.MathUtils.degToRad(tiltDeg);
  const showTextRef = useRef(showMonumentalText);
  showTextRef.current = showMonumentalText;
  const onBottleClickRef = useRef(onBottleClick);
  onBottleClickRef.current = onBottleClick;

  const syncStageRef = useRef<(() => void) | null>(null);
  const backdropHandleRef = useRef<MonumentalBackdropHandle | null>(null);
  const sceneBgRef = useRef<THREE.Scene | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglUnavailable(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setClearColor(new THREE.Color(backdropColorHex), 1);

    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);
    renderer.setSize(width, height);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(backdropColorHex);
    sceneBgRef.current = scene;

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 1.12;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(30, width / height, 0.1, 35);
    const updateCameraRestPose = (instant: boolean) => {
      const targetPos =
        modeRef.current === 'dual' && partnerRef.current
          ? new THREE.Vector3(0, 1.08, 5.25)
          : new THREE.Vector3(0, 0.98, 4.15);
      if (instant) {
        camera.position.copy(targetPos);
      }
      return targetPos;
    };
    const restCamPos = updateCameraRestPose(true);
    camera.position.copy(restCamPos);

    let controls: OrbitControls | null = null;
    if (enableOrbit) {
      controls = new OrbitControls(camera, renderer.domElement);
      controls.enableDamping = true;
      controls.dampingFactor = 0.06;
      controls.enablePan = false;
      controls.enableZoom = enableZoom;
      controls.minDistance = 2.6;
      controls.maxDistance = 7.2;
      controls.minPolarAngle = Math.PI * 0.25;
      controls.maxPolarAngle = Math.PI * 0.62;
      controls.target.set(0, 0.72, 0);
      controls.update();
    } else {
      camera.lookAt(0, 0.72, 0);
    }

    // Studio obsidian lighting: crisp silver rim left + warm amber rim right + clean top key
    const hemiLight = new THREE.HemisphereLight(0xd7e2ea, 0x0a0a0c, 0.68);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff1dc, 2.25);
    keyLight.position.set(2.3, 4.2, 3.6);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.bias = -0.0004;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    const leftRimLight = new THREE.DirectionalLight(0xdbeafe, 1.85);
    leftRimLight.position.set(-3.4, 2.4, -1.6);
    scene.add(leftRimLight);

    const rightWarmRimLight = new THREE.DirectionalLight(0xffb454, 2.4);
    rightWarmRimLight.position.set(2.9, 1.6, -2.1);
    scene.add(rightWarmRimLight);

    const backUnderLight = new THREE.PointLight(0xff9f3f, 2.2, 6.5);
    backUnderLight.position.set(0.2, 0.35, -1.1);
    scene.add(backUnderLight);

    // Monumental background "SCENTLAB" plane inside Three.js scene for genuine glass refraction occlusion
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const backdropHandle = createMonumentalBackdropPlane({
      text: monumentalText,
      width: 7.4,
      height: 1.95,
      textColor: textColorHex,
      opacity: 0.96,
      maxAnisotropy: maxAniso,
    });
    backdropHandle.mesh.position.set(0, 0.84, -1.65);
    backdropHandle.mesh.visible = showTextRef.current;
    scene.add(backdropHandle.mesh);
    backdropHandleRef.current = backdropHandle;

    // Pedestal + Bottle containers
    const primarySlot = new THREE.Group();
    const secondarySlot = new THREE.Group();
    scene.add(primarySlot);
    scene.add(secondarySlot);

    const primaryPedestal: CausticPedestalHandle = createObsidianCausticPedestal({
      radius: 0.96,
      height: 0.16,
      initialColor: bottleRef.current.tint || '#d97706',
      isSoftwareGl,
      maxAnisotropy: maxAniso,
    });
    primaryPedestal.group.position.set(0, -0.22, 0);
    primarySlot.add(primaryPedestal.group);

    const secondaryPedestal: CausticPedestalHandle = createObsidianCausticPedestal({
      radius: 0.92,
      height: 0.16,
      initialColor: partnerRef.current?.tint || '#38bdf8',
      isSoftwareGl,
      maxAnisotropy: maxAniso,
    });
    secondaryPedestal.group.position.set(0, -0.22, 0);
    secondarySlot.add(secondaryPedestal.group);

    const primaryBottlePivot = new THREE.Group();
    primaryBottlePivot.position.set(0, 0.72, 0);
    primarySlot.add(primaryBottlePivot);

    const secondaryBottlePivot = new THREE.Group();
    secondaryBottlePivot.position.set(0, 0.72, 0);
    secondarySlot.add(secondaryBottlePivot);

    const hitGeo = new THREE.BoxGeometry(1.15, 2.1, 1.15);
    const hitMat = new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    const primaryHitMesh = new THREE.Mesh(hitGeo, hitMat);
    primaryHitMesh.position.set(0, 0.76, 0);
    primarySlot.add(primaryHitMesh);

    const secondaryHitMesh = new THREE.Mesh(hitGeo, hitMat);
    secondaryHitMesh.position.set(0, 0.76, 0);
    secondarySlot.add(secondaryHitMesh);

    let builtPrimary: BuiltBottleResult | null = null;
    let builtSecondary: BuiltBottleResult | null = null;
    let switchSpring = 0;

    const syncStage = () => {
      if (builtPrimary) {
        primaryBottlePivot.remove(builtPrimary.group);
        builtPrimary.dispose();
        builtPrimary = null;
      }
      if (builtSecondary) {
        secondaryBottlePivot.remove(builtSecondary.group);
        builtSecondary.dispose();
        builtSecondary = null;
      }

      const b1 = bottleRef.current;
      builtPrimary = buildPerfumeBottleGroup(b1, {
        isSoftwareGl,
        maxAnisotropy: maxAniso,
        detailLevel: isSoftwareGl ? 'boutique' : 'studio',
      });
      // Center bottle roughly around its optical waist so tilted hover feels balanced
      builtPrimary.group.position.set(0, -0.78, 0);
      primaryBottlePivot.add(builtPrimary.group);
      primaryHitMesh.userData.bottleId = b1.id;

      const isDual = modeRef.current === 'dual' && Boolean(partnerRef.current);
      secondarySlot.visible = isDual;
      secondaryHitMesh.visible = isDual;

      if (isDual && partnerRef.current) {
        const b2 = partnerRef.current;
        builtSecondary = buildPerfumeBottleGroup(b2, {
          isSoftwareGl,
          maxAnisotropy: maxAniso,
          detailLevel: isSoftwareGl ? 'boutique' : 'studio',
        });
        builtSecondary.group.position.set(0, -0.78, 0);
        secondaryBottlePivot.add(builtSecondary.group);
        secondaryHitMesh.userData.bottleId = b2.id;

        primarySlot.position.set(-1.12, 0, 0);
        secondarySlot.position.set(1.12, 0, 0);
      } else {
        primarySlot.position.set(0, 0, 0);
      }

      switchSpring = 0;
    };

    syncStageRef.current = syncStage;
    syncStage();

    const handleResize = () => {
      if (!container) return;
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    const raycaster = new THREE.Raycaster();
    let downX = 0;
    let downY = 0;
    const onPointerDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
    };
    const onPointerClick = (e: MouseEvent) => {
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 6) return;
      if (!onBottleClickRef.current) return;
      const rect = renderer.domElement.getBoundingClientRect();
      _rayNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _rayNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(_rayNdc, camera);
      const targets =
        modeRef.current === 'dual' && partnerRef.current
          ? [primaryHitMesh, secondaryHitMesh]
          : [primaryHitMesh];
      const hits = raycaster.intersectObjects(targets, false);
      if (hits.length > 0) {
        const clickedId = hits[0].object.userData.bottleId as string | undefined;
        if (clickedId) onBottleClickRef.current(clickedId);
      }
    };

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglUnavailable(true);
    };
    const onContextRestored = () => {
      setWebglUnavailable(false);
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('click', onPointerClick);
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    let disposed = false;
    let frameId = 0;
    let lastTime = performance.now();
    let elapsed = 0;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (disposed) return;
      const now = performance.now();
      const delta = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      elapsed += delta;

      switchSpring = Math.min(1, switchSpring + delta * 2.6);
      const springScale = 0.9 + 0.1 * (1 - Math.pow(1 - switchSpring, 3));

      const isDual = modeRef.current === 'dual' && Boolean(partnerRef.current);
      const baseTilt = tiltRadRef.current;

      // Smooth levitating hero pose: tilted 12-16 deg + gentle floating oscillation
      const hoverBoost1 = highlightRef.current === 'base' ? 0.08 : 0;
      const hoverBoost2 = highlightRef.current === 'top' ? 0.08 : 0;

      const float1 = Math.sin(elapsed * 1.15) * 0.042;
      const float2 = Math.cos(elapsed * 1.25) * 0.042;

      primaryBottlePivot.position.y = THREE.MathUtils.damp(
        primaryBottlePivot.position.y,
        0.82 + float1 + hoverBoost1,
        7,
        delta
      );
      const tilt1 = isDual ? -baseTilt * 0.92 : -baseTilt;
      primaryBottlePivot.rotation.set(
        THREE.MathUtils.degToRad(3.5) + Math.sin(elapsed * 0.7) * 0.02,
        0.18 + Math.sin(elapsed * 0.55) * 0.09,
        tilt1 + Math.cos(elapsed * 0.8) * 0.018
      );
      primaryBottlePivot.scale.setScalar(springScale);

      if (builtPrimary) {
        const restY = Number(builtPrimary.capGroup.userData.restY || 1.45);
        const capTarget = restY + (capOpenRef.current ? 0.54 : 0);
        builtPrimary.capGroup.position.y = THREE.MathUtils.damp(
          builtPrimary.capGroup.position.y,
          capTarget,
          8,
          delta
        );
      }

      const warmth = warmthRef.current;
      const timelinePulse = 0.92 + Math.sin(timeHoursRef.current * 0.45) * 0.12;
      primaryPedestal.update({
        elapsed,
        causticColorHex: bottleRef.current.tint || '#d97706',
        intensity: (1.02 + warmth * 0.35 + (highlightRef.current === 'base' ? 0.28 : 0)) * timelinePulse,
        tiltOffsetX: Math.sin(-tilt1) * 0.45,
        tiltOffsetZ: 0.12,
      });

      if (isDual && partnerRef.current) {
        secondaryBottlePivot.position.y = THREE.MathUtils.damp(
          secondaryBottlePivot.position.y,
          0.84 + float2 + hoverBoost2,
          7,
          delta
        );
        const tilt2 = baseTilt * 0.92;
        secondaryBottlePivot.rotation.set(
          THREE.MathUtils.degToRad(3.5) + Math.cos(elapsed * 0.72) * 0.02,
          -0.22 - Math.sin(elapsed * 0.55) * 0.09,
          tilt2 + Math.sin(elapsed * 0.8) * 0.018
        );
        secondaryBottlePivot.scale.setScalar(springScale);

        if (builtSecondary) {
          const restY2 = Number(builtSecondary.capGroup.userData.restY || 1.45);
          const capTarget2 = restY2 + (capOpenRef.current ? 0.48 : 0);
          builtSecondary.capGroup.position.y = THREE.MathUtils.damp(
            builtSecondary.capGroup.position.y,
            capTarget2,
            8,
            delta
          );
        }

        secondaryPedestal.update({
          elapsed: elapsed + 1.4,
          causticColorHex: partnerRef.current.tint || '#38bdf8',
          intensity: (1.0 + warmth * 0.3 + (highlightRef.current === 'top' ? 0.28 : 0)) * timelinePulse,
          tiltOffsetX: Math.sin(-tilt2) * 0.45,
          tiltOffsetZ: 0.12,
        });
      }

      // Dynamic rim light temperature interpolation (warmth + 4D timeline)
      rightWarmRimLight.color.copy(_coolWhite).lerp(_targetAmber, Math.min(1, 0.55 + warmth * 0.45));
      rightWarmRimLight.intensity = THREE.MathUtils.damp(
        rightWarmRimLight.intensity,
        2.0 + warmth * 0.95,
        6,
        delta
      );
      backUnderLight.color.set(bottleRef.current.tint || '#d97706').lerp(_targetAmber, 0.4);
      backdropHandle.mesh.visible = showTextRef.current;

      if (controls) controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    }

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }
    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      if (controls) controls.dispose();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('click', onPointerClick);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);

      if (builtPrimary) builtPrimary.dispose();
      if (builtSecondary) builtSecondary.dispose();
      primaryPedestal.dispose();
      secondaryPedestal.dispose();
      backdropHandle.dispose();
      hitGeo.dispose();
      hitMat.dispose();
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [backdropColorHex, enableOrbit, enableZoom, monumentalText, textColorHex]);

  // Synchronize bottles & mode without recreating WebGL context
  useEffect(() => {
    syncStageRef.current?.();
  }, [
    mode,
    bottle.id,
    bottle.liquidFill,
    bottle.tint,
    bottle.macerationRichness,
    bottle.customLabelStyle,
    bottle.customBottleConfig,
    partnerBottle?.id,
    partnerBottle?.liquidFill,
    partnerBottle?.tint,
    partnerBottle?.macerationRichness,
    partnerBottle?.customLabelStyle,
    partnerBottle?.customBottleConfig,
  ]);

  useEffect(() => {
    if (sceneBgRef.current) {
      sceneBgRef.current.background = new THREE.Color(backdropColorHex);
    }
  }, [backdropColorHex]);

  useEffect(() => {
    backdropHandleRef.current?.updateColor(textColorHex);
  }, [textColorHex]);

  return (
    <div className={`relative w-full overflow-hidden ${className}`}>
      <div
        ref={mountRef}
        className="w-full h-full cursor-grab active:cursor-grabbing"
        aria-label={
          mode === 'dual' && partnerBottle
            ? `Interactieve 3D Caustic Studio met ${bottle.name} en ${partnerBottle.name}`
            : `Interactieve 3D Caustic Studio voor ${bottle.house} ${bottle.name}`
        }
      />
      {webglUnavailable && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#0a0a0c]/92 p-6 text-center">
          <div className="text-xs font-mono text-[#D7E2EA]/80">
            WebGL 3D-context is niet beschikbaar in deze browseromgeving.
          </div>
        </div>
      )}
    </div>
  );
};
