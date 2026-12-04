import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  ArrowUpRight,
  Clock,
  Droplets,
  Flame,
  Minus,
  Plus,
  Sparkles,
  Sun,
  ThermometerSnowflake,
  Wind,
} from 'lucide-react';
import { Fragrance } from '../types/fragrance';
import {
  AMBIENT_ENVIRONMENTS,
  AmbientEnvironmentKey,
  BASE_ANCHOR_PROFILES,
  CuratedLayeringProfile,
  evaluateBaseTopLiftSynergy,
  getAmbientEnvironment,
  ROTATION_CLASSICS_PROFILES,
  TOP_LIFT_PROFILES,
} from '../data/middleEastLayeringSystem';
import {
  createDualLayerStageController,
  DualLayerStageController,
} from '../three/dualLayerStageBuilder';
import { getNoteMeta } from '../utils/layeringEngine';
import { IngredientArtwork } from './IngredientArtwork';
import { ScentAtmosphereOverlay } from './ScentAtmosphereOverlay';
import { MacerationVaultPanel } from './MacerationVaultPanel';
import { ThermalZoneBodyMap3D } from './ThermalZoneBodyMap3D';
import { NicheBenchmarkRadar } from './NicheBenchmarkRadar';
import { ScentToFitWardrobe } from './ScentToFitWardrobe';

interface MiddleEastLayeringStudioProps {
  bottles: Fragrance[];
  firstSprayDates: Record<string, string>;
  onSetFirstSprayDate: (bottleId: string, isoDate: string | null) => void;
  onOpenBottleInLab: (bottleId: string) => void;
  onOpenHeritage?: () => void;
  externalPairRequest?: { baseId?: string; topId?: string; nonce: number } | null;
  onNotify?: (msg: string) => void;
}

const TEMPORAL_MILESTONES = [
  { hours: 0, label: '0h · Opening Spray' },
  { hours: 2.0, label: '2h · Heart Emergence' },
  { hours: 6.0, label: '6h · Warm Dry-Down' },
  { hours: 10.5, label: '10h+ · Skin & Base' },
];

const _pointerNdc = new THREE.Vector2();
const _targetLightColor = new THREE.Color();
const _warmKeyAmber = new THREE.Color(0xffcfa0);
const _warmRimGold = new THREE.Color(0xf59e0b);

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

export const MiddleEastLayeringStudio: React.FC<MiddleEastLayeringStudioProps> = ({
  bottles,
  firstSprayDates,
  onSetFirstSprayDate,
  onOpenBottleInLab,
  onOpenHeritage,
  externalPairRequest,
  onNotify,
}) => {
  const [showRotationClassics, setShowRotationClassics] = useState<boolean>(false);

  const baseOptions = useMemo(() => {
    const profiles = showRotationClassics
      ? [
          ...BASE_ANCHOR_PROFILES,
          ...ROTATION_CLASSICS_PROFILES.filter((p) => p.role === 'base_anchor'),
        ]
      : BASE_ANCHOR_PROFILES;

    return profiles
      .map((profile) => ({
        profile,
        fragrance: bottles.find((b) => b.id === profile.id),
      }))
      .filter(
        (item): item is { profile: CuratedLayeringProfile; fragrance: Fragrance } =>
          Boolean(item.fragrance)
      );
  }, [bottles, showRotationClassics]);

  const topOptions = useMemo(() => {
    const profiles = showRotationClassics
      ? [
          ...TOP_LIFT_PROFILES,
          ...ROTATION_CLASSICS_PROFILES.filter((p) => p.role === 'top_lift'),
        ]
      : TOP_LIFT_PROFILES;

    return profiles
      .map((profile) => ({
        profile,
        fragrance: bottles.find((b) => b.id === profile.id),
      }))
      .filter(
        (item): item is { profile: CuratedLayeringProfile; fragrance: Fragrance } =>
          Boolean(item.fragrance)
      );
  }, [bottles, showRotationClassics]);

  const [selectedBaseId, setSelectedBaseId] = useState<string>('fa-liquid-brun');
  const [selectedTopId, setSelectedTopId] = useState<string>('alhambra-jean-lowe-azure');
  const [baseSprays, setBaseSprays] = useState<number>(2);
  const [topSprays, setTopSprays] = useState<number>(3);
  const [timeHours, setTimeHours] = useState<number>(2.0);
  const [environment, setEnvironment] = useState<AmbientEnvironmentKey>('winter_night');
  const [ambientTempC, setAmbientTempC] = useState<number>(5);
  const [hoveredRole, setHoveredRole] = useState<'base' | 'top' | null>(null);
  const [scentAtmosphereEnabled, setScentAtmosphereEnabled] = useState<boolean>(true);
  const [webglUnavailable, setWebglUnavailable] = useState<boolean>(false);

  const handleEnvironmentChange = (nextEnv: AmbientEnvironmentKey) => {
    setEnvironment(nextEnv);
    setAmbientTempC(nextEnv === 'morning' ? 16 : nextEnv === 'golden' ? 10 : 4);
  };

  useEffect(() => {
    if (!externalPairRequest) return;
    const isClassicTarget = ROTATION_CLASSICS_PROFILES.some(
      (p) => p.id === externalPairRequest.baseId || p.id === externalPairRequest.topId
    );
    if (isClassicTarget) {
      setShowRotationClassics(true);
    }
    if (externalPairRequest.baseId) {
      setSelectedBaseId(externalPairRequest.baseId);
      const prof = [...BASE_ANCHOR_PROFILES, ...ROTATION_CLASSICS_PROFILES].find(
        (p) => p.id === externalPairRequest.baseId
      );
      if (prof) setBaseSprays(prof.defaultSprays);
    }
    if (externalPairRequest.topId) {
      setSelectedTopId(externalPairRequest.topId);
      const prof = [...TOP_LIFT_PROFILES, ...ROTATION_CLASSICS_PROFILES].find(
        (p) => p.id === externalPairRequest.topId
      );
      if (prof) setTopSprays(prof.defaultSprays);
    }
  }, [externalPairRequest]);

  const activeBase = useMemo(
    () => baseOptions.find((o) => o.fragrance.id === selectedBaseId) || baseOptions[0],
    [baseOptions, selectedBaseId]
  );

  const activeTop = useMemo(
    () => topOptions.find((o) => o.fragrance.id === selectedTopId) || topOptions[0],
    [topOptions, selectedTopId]
  );

  const envSpec = useMemo(() => getAmbientEnvironment(environment), [environment]);

  const synergy = useMemo(() => {
    if (!activeBase || !activeTop) return null;
    return evaluateBaseTopLiftSynergy(
      activeBase.fragrance,
      activeTop.fragrance,
      activeBase.profile,
      activeTop.profile,
      baseSprays,
      topSprays,
      timeHours,
      environment
    );
  }, [activeBase, activeTop, baseSprays, topSprays, timeHours, environment]);

  // Mutable refs for 60fps Three.js stage without recreating WebGL context
  const mountRef = useRef<HTMLDivElement | null>(null);
  const stageCtrlRef = useRef<DualLayerStageController | null>(null);
  const pointerTiltRef = useRef({ x: 0, y: 0 });
  const hoveredRoleRef = useRef<'base' | 'top' | null>(null);
  hoveredRoleRef.current = hoveredRole;
  const timeHoursRef = useRef(timeHours);
  timeHoursRef.current = timeHours;
  const baseSpraysRef = useRef(baseSprays);
  baseSpraysRef.current = baseSprays;
  const topSpraysRef = useRef(topSprays);
  topSpraysRef.current = topSprays;
  const envKeyRef = useRef<AmbientEnvironmentKey>(environment);
  envKeyRef.current = environment;
  const lightingWarmthRef = useRef<number>(synergy?.lightingWarmth ?? 0.4);
  lightingWarmthRef.current = synergy?.lightingWarmth ?? 0.4;
  const activeBaseFragRef = useRef<Fragrance | null>(activeBase?.fragrance || null);
  activeBaseFragRef.current = activeBase?.fragrance || null;
  const activeTopFragRef = useRef<Fragrance | null>(activeTop?.fragrance || null);
  activeTopFragRef.current = activeTop?.fragrance || null;

  // Initialize Three.js WebGL Stage once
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
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setClearColor(0x000000, 0);

    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);
    renderer.setSize(width, height);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 1.05;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(32, width / height, 0.1, 30);
    camera.position.set(0, 1.18, 4.95);
    camera.lookAt(0, 0.84, 0);

    const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x051326, 0.92);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff0db, 2.2);
    keyLight.position.set(2.4, 4.2, 3.8);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0x6f8eb8, 0.85);
    fillLight.position.set(-3.2, 2.2, 2.6);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0xd4af37, 1.85);
    rimLight.position.set(0.1, 2.4, -3.4);
    scene.add(rimLight);

    const stageCtrl = createDualLayerStageController({
      isSoftwareGl,
      maxAnisotropy: renderer.capabilities.getMaxAnisotropy(),
    });
    scene.add(stageCtrl.rootGroup);
    stageCtrlRef.current = stageCtrl;

    if (activeBaseFragRef.current && activeTopFragRef.current) {
      stageCtrl.setPair(activeBaseFragRef.current, activeTopFragRef.current);
    }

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
    let lastRaycastAt = 0;

    const onPointerMove = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      pointerTiltRef.current.x = THREE.MathUtils.clamp(nx, -1, 1);
      pointerTiltRef.current.y = THREE.MathUtils.clamp(ny, -1, 1);

      const now = performance.now();
      if (now - lastRaycastAt < 45) return;
      lastRaycastAt = now;
      _pointerNdc.set(nx, ny);
      raycaster.setFromCamera(_pointerNdc, camera);
      const hits = raycaster.intersectObjects(stageCtrl.hitMeshes, false);
      const role =
        hits.length > 0
          ? ((hits[0].object.userData.layerRole as 'base' | 'top' | undefined) ?? null)
          : null;
      if (role !== hoveredRoleRef.current) {
        setHoveredRole(role);
        renderer.domElement.style.cursor = role ? 'pointer' : 'default';
      }
    };

    const onPointerLeave = () => {
      pointerTiltRef.current.x = 0;
      pointerTiltRef.current.y = 0;
      setHoveredRole(null);
      renderer.domElement.style.cursor = 'default';
    };

    const onPointerClick = (e: MouseEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      _pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(_pointerNdc, camera);
      const hits = raycaster.intersectObjects(stageCtrl.hitMeshes, false);
      if (hits.length > 0) {
        const role = hits[0].object.userData.layerRole as 'base' | 'top' | undefined;
        if (role === 'base' && activeBaseFragRef.current) {
          onOpenBottleInLab(activeBaseFragRef.current.id);
        } else if (role === 'top' && activeTopFragRef.current) {
          onOpenBottleInLab(activeTopFragRef.current.id);
        }
      }
    };

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglUnavailable(true);
    };
    const onContextRestored = () => {
      setWebglUnavailable(false);
    };

    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerleave', onPointerLeave);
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

      const envTargetSpec = getAmbientEnvironment(envKeyRef.current);
      const warmthFactor = lightingWarmthRef.current;
      const alpha = 1 - Math.exp(-6.5 * delta);
      renderer.toneMappingExposure = THREE.MathUtils.lerp(
        renderer.toneMappingExposure,
        envTargetSpec.exposure + warmthFactor * 0.06,
        alpha
      );
      _targetLightColor.setHex(envTargetSpec.keyColor).lerp(_warmKeyAmber, warmthFactor * 0.42);
      keyLight.color.lerp(_targetLightColor, alpha);
      keyLight.intensity = THREE.MathUtils.lerp(
        keyLight.intensity,
        envTargetSpec.keyIntensity + warmthFactor * 0.18,
        alpha
      );

      _targetLightColor.setHex(envTargetSpec.fillColor);
      fillLight.color.lerp(_targetLightColor, alpha);
      fillLight.intensity = THREE.MathUtils.lerp(
        fillLight.intensity,
        envTargetSpec.fillIntensity,
        alpha
      );

      _targetLightColor.setHex(envTargetSpec.rimColor).lerp(_warmRimGold, warmthFactor * 0.55);
      rimLight.color.lerp(_targetLightColor, alpha);
      rimLight.intensity = THREE.MathUtils.lerp(
        rimLight.intensity,
        envTargetSpec.rimIntensity + warmthFactor * 0.28,
        alpha
      );

      stageCtrl.updateFrame({
        elapsed,
        delta,
        pointerX: pointerTiltRef.current.x,
        pointerY: pointerTiltRef.current.y,
        hoveredRole: hoveredRoleRef.current,
        timeHours: timeHoursRef.current,
        baseSprays: baseSpraysRef.current,
        topSprays: topSpraysRef.current,
      });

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
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerleave', onPointerLeave);
      renderer.domElement.removeEventListener('click', onPointerClick);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);

      stageCtrl.dispose();
      stageCtrlRef.current = null;
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [onOpenBottleInLab]);

  // Synchronize 3D bottles whenever Base Anchor or Top-Lift selection changes
  useEffect(() => {
    if (!stageCtrlRef.current || !activeBase || !activeTop) return;
    stageCtrlRef.current.setPair(activeBase.fragrance, activeTop.fragrance);
  }, [activeBase, activeTop]);

  const handleSelectBase = (id: string) => {
    setSelectedBaseId(id);
    const prof = [...BASE_ANCHOR_PROFILES, ...ROTATION_CLASSICS_PROFILES].find((p) => p.id === id);
    if (prof) setBaseSprays(prof.defaultSprays);
    const frag = bottles.find((b) => b.id === id);
    if (frag && onNotify) {
      onNotify(`Base Anchor gekozen: ${frag.name}`);
    }
  };

  const handleSelectTop = (id: string) => {
    setSelectedTopId(id);
    const prof = [...TOP_LIFT_PROFILES, ...ROTATION_CLASSICS_PROFILES].find((p) => p.id === id);
    if (prof) setTopSprays(prof.defaultSprays);
    const frag = bottles.find((b) => b.id === id);
    if (frag && onNotify) {
      onNotify(`Top-Lift gekozen: ${frag.name}`);
    }
  };

  if (!activeBase || !activeTop || !synergy) {
    return null;
  }

  const baseColor = activeBase.fragrance.tint || '#d4af37';
  const topColor = activeTop.fragrance.tint || '#38bdf8';

  return (
    <div
      className="min-h-screen transition-[background] duration-700"
      style={{ background: envSpec.bgGradient }}
    >
      <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-8 sm:py-10 flex flex-col gap-8">
        {/* 1. Calm Luxury Top Instrument Header + Ambient 4D Lighting Switcher */}
        <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-6 border-b border-white/12">
          <div>
            <p className="text-[11px] font-mono uppercase tracking-[0.26em] text-[#bae6fd]/75 flex items-center gap-2">
              <Sparkles className="w-3.5 h-3.5 text-[#d4af37]" />
              <span>Middle Eastern Layering Architecture · Base-Heavy + Top-Lift</span>
            </p>
            <h1 className="text-3xl sm:text-5xl font-medium uppercase tracking-[0.06em] text-white mt-2">
              Explore The Dual-Layer System
            </h1>
            <p className="text-xs sm:text-sm text-[#cfd8e3]/75 max-w-2xl mt-2">
              Selecteer gelijktijdig één diep <strong className="text-[#f4d97c] font-medium">Base Anchor</strong> en één sprankelende{' '}
              <strong className="text-[#bae6fd] font-medium">Top-Lift</strong>. Beweeg over de 3D-flacons of schuif over de 12-uurs tijdlijn om sillage-radius, nootdominantie en lichtwarmte te observeren.
            </p>
          </div>

          {/* Ambient Lighting / Time-of-Day Selector + Mist & Heritage Actions */}
          <div className="flex flex-col items-start lg:items-end gap-2 shrink-0">
            <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-[#cfd8e3]/60">
              4D Omgevingslicht · {envSpec.tempHint} · Warmte-index {Math.round(synergy.lightingWarmth * 100)}%
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center p-1 rounded-full optical-well gap-1">
                {AMBIENT_ENVIRONMENTS.map((env) => {
                  const active = env.key === environment;
                  const Icon =
                    env.key === 'morning'
                      ? Sun
                      : env.key === 'golden'
                      ? Flame
                      : ThermometerSnowflake;
                  return (
                    <button
                      key={env.key}
                      type="button"
                      onClick={() => handleEnvironmentChange(env.key)}
                      className={`px-3 py-1.5 rounded-full text-xs font-medium flex items-center gap-1.5 transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'bg-white text-[#051326] shadow-[0_2px_12px_rgba(255,255,255,0.28)]'
                          : 'text-[#cfd8e3]/75 hover:text-white'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{env.label}</span>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => setScentAtmosphereEnabled((prev) => !prev)}
                aria-pressed={scentAtmosphereEnabled}
                className={`px-3 py-1.5 rounded-full text-xs font-medium flex items-center gap-1.5 transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  scentAtmosphereEnabled
                    ? 'bg-white/15 text-white border border-white/25'
                    : 'optical-well text-[#cfd8e3]/65 hover:text-white'
                }`}
              >
                <Wind className="w-3.5 h-3.5 text-[#bae6fd]" />
                <span>{scentAtmosphereEnabled ? 'Scent Mist: Aan' : 'Scent Mist: Uit'}</span>
              </button>

              {onOpenHeritage && (
                <button
                  type="button"
                  onClick={onOpenHeritage}
                  className="px-3 py-1.5 rounded-full optical-well text-xs font-medium text-[#f4d97c] hover:text-white transition-all flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>House & Heritage</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </header>

        {/* 2. Real-Time 3D Dual-Bottle Optical Stage + Botanical Behind-Bottle Layers */}
        <section className="optical-instrument rounded-3xl overflow-hidden relative">
          {/* Subtle Center Vertical Hairline Divider behind stage */}
          <div
            aria-hidden="true"
            className="hidden lg:block pointer-events-none absolute left-1/2 top-8 bottom-24 w-px hairline-divider-v z-[1]"
          />

          {/* Interactive 3D Stage Container */}
          <div className="relative h-[410px] sm:h-[470px] w-full overflow-hidden">
            {/* Behind-bottle Dual Scent Aura Pools (z-0) */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-0 transition-opacity duration-500"
            >
              <div
                className="absolute left-[22%] top-[44%] -translate-x-1/2 -translate-y-1/2 w-[280px] h-[280px] rounded-full transition-all duration-700"
                style={{
                  background: `radial-gradient(circle, ${baseColor}48 0%, transparent 70%)`,
                  filter: 'blur(36px)',
                  transform: `translate(-50%, -50%) scale(${0.85 + (synergy.baseIntensityPct / 100) * 0.45})`,
                }}
              />
              <div
                className="absolute right-[22%] top-[42%] translate-x-1/2 -translate-y-1/2 w-[260px] h-[260px] rounded-full transition-all duration-700"
                style={{
                  background: `radial-gradient(circle, ${topColor}48 0%, transparent 70%)`,
                  filter: 'blur(36px)',
                  transform: `translate(50%, -50%) scale(${0.85 + (synergy.topIntensityPct / 100) * 0.45})`,
                }}
              />

              {/* Subtle Layered Botanical Artwork Behind Bottles (parallax-calm atmospheric accents) */}
              <div className="hidden md:block absolute left-[10%] bottom-10 w-24 h-24 opacity-30 -rotate-12">
                <IngredientArtwork
                  noteName={activeBase.fragrance.notes[0] || 'vanille'}
                  noteIndex={0}
                  className="w-full h-full"
                />
              </div>
              <div className="hidden md:block absolute left-[34%] bottom-16 w-20 h-20 opacity-25 rotate-12">
                <IngredientArtwork
                  noteName={activeBase.fragrance.notes[1] || 'kaneel'}
                  noteIndex={1}
                  className="w-full h-full"
                />
              </div>
              <div className="hidden md:block absolute right-[34%] bottom-16 w-20 h-20 opacity-25 -rotate-12">
                <IngredientArtwork
                  noteName={activeTop.fragrance.notes[1] || 'gember'}
                  noteIndex={2}
                  className="w-full h-full"
                />
              </div>
              <div className="hidden md:block absolute right-[10%] bottom-10 w-24 h-24 opacity-30 rotate-12">
                <IngredientArtwork
                  noteName={activeTop.fragrance.notes[0] || 'mandarijn'}
                  noteIndex={3}
                  className="w-full h-full"
                />
              </div>
            </div>

            {/* Dual-Plume Physics Scent Atmosphere Mist Behind Bottles (z-[2]) */}
            <ScentAtmosphereOverlay
              bottle={activeBase.fragrance}
              partnerBottle={activeTop.fragrance}
              enabled={scentAtmosphereEnabled}
              layout="dual"
              originY={0.56}
              intensity={0.75 + (synergy.fusionSynergyPct / 100) * 0.4}
              burstKey={`${activeBase.fragrance.id}_${activeTop.fragrance.id}`}
              className="z-[2]"
            />

            {/* Real-Time Three.js WebGL Canvas (z-10) */}
            {!webglUnavailable ? (
              <div ref={mountRef} className="relative z-10 w-full h-full" />
            ) : (
              <div className="relative z-10 w-full h-full flex items-center justify-around px-8">
                <div className="text-center">
                  <div className="text-xs font-mono uppercase tracking-widest text-[#f4d97c]">
                    Base Anchor
                  </div>
                  <div className="text-xl font-semibold text-white mt-1">
                    {activeBase.fragrance.name}
                  </div>
                </div>
                <div className="text-center">
                  <div className="text-xs font-mono uppercase tracking-widest text-[#bae6fd]">
                    Top-Lift
                  </div>
                  <div className="text-xl font-semibold text-white mt-1">
                    {activeTop.fragrance.name}
                  </div>
                </div>
              </div>
            )}

            {/* Minimal Top Stage Readouts (Pointer-Events-None, Zero Clutter) */}
            <div className="pointer-events-none absolute top-4 inset-x-5 sm:inset-x-8 z-20 flex items-start justify-between gap-4">
              <div>
                <span className="text-[10px] font-mono uppercase tracking-[0.22em] text-[#f4d97c]">
                  {activeBase.profile.roleLabel} · {activeBase.fragrance.concentration}
                </span>
                <div className="text-sm sm:text-base font-semibold text-white">
                  {activeBase.fragrance.house} {activeBase.fragrance.name}
                </div>
              </div>

              <div className="text-right">
                <span className="text-[10px] font-mono uppercase tracking-[0.22em] text-[#bae6fd]">
                  {activeTop.profile.roleLabel} · {activeTop.fragrance.concentration}
                </span>
                <div className="text-sm sm:text-base font-semibold text-white">
                  {activeTop.fragrance.house} {activeTop.fragrance.name}
                </div>
              </div>
            </div>
          </div>

          {/* Grounded Stage Telemetry & Layering Ratio Bar */}
          <div className="border-t border-white/12 px-5 sm:px-8 py-4 grid grid-cols-1 md:grid-cols-3 gap-5 items-center bg-[#040f20]/80">
            {/* Base Anchor Quick Summary + Lab Inspect */}
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-[10px] font-mono uppercase tracking-[0.18em] text-[#f4d97c]/85">
                  Anchor Sterkte · {synergy.baseIntensityPct}%
                </div>
                <div className="text-xs text-[#cfd8e3]/80 mt-0.5">
                  {activeBase.profile.longevityLabel} · {activeBase.profile.projectionLabel}
                </div>
              </div>
              <button
                type="button"
                onClick={() => onOpenBottleInLab(activeBase.fragrance.id)}
                className="px-2.5 py-1.5 rounded-lg optical-well text-[11px] font-mono text-[#f4d97c] hover:text-white transition flex items-center gap-1 shrink-0 cursor-pointer"
              >
                <span>3D Lab</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Center Interactive Layering Ratio Stepper */}
            <div className="flex items-center justify-center gap-4 md:border-x md:border-white/10 md:px-4">
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-mono uppercase tracking-wider text-[#f4d97c]">
                  Base
                </span>
                <div className="inline-flex items-center optical-well rounded-lg p-0.5">
                  <button
                    type="button"
                    aria-label="Minder basis sprays"
                    onClick={() => setBaseSprays((v) => Math.max(1, v - 1))}
                    className="w-7 h-7 flex items-center justify-center text-[#cfd8e3] hover:text-white cursor-pointer"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="w-6 text-center font-mono text-sm font-semibold text-white tabular-nums">
                    {baseSprays}
                  </span>
                  <button
                    type="button"
                    aria-label="Meer basis sprays"
                    onClick={() => setBaseSprays((v) => Math.min(4, v + 1))}
                    className="w-7 h-7 flex items-center justify-center text-[#cfd8e3] hover:text-white cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <span className="text-white/40 font-mono text-xs">+</span>

              <div className="flex items-center gap-2">
                <span className="text-[11px] font-mono uppercase tracking-wider text-[#bae6fd]">
                  Lift
                </span>
                <div className="inline-flex items-center optical-well rounded-lg p-0.5">
                  <button
                    type="button"
                    aria-label="Minder top-lift sprays"
                    onClick={() => setTopSprays((v) => Math.max(1, v - 1))}
                    className="w-7 h-7 flex items-center justify-center text-[#cfd8e3] hover:text-white cursor-pointer"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="w-6 text-center font-mono text-sm font-semibold text-white tabular-nums">
                    {topSprays}
                  </span>
                  <button
                    type="button"
                    aria-label="Meer top-lift sprays"
                    onClick={() => setTopSprays((v) => Math.min(5, v + 1))}
                    className="w-7 h-7 flex items-center justify-center text-[#cfd8e3] hover:text-white cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>

            {/* Top-Lift Quick Summary + Lab Inspect */}
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-[10px] font-mono uppercase tracking-[0.18em] text-[#bae6fd]/85">
                  Top-Lift Helderheid · {synergy.topIntensityPct}%
                </div>
                <div className="text-xs text-[#cfd8e3]/80 mt-0.5">
                  {activeTop.profile.longevityLabel} · {activeTop.profile.projectionLabel}
                </div>
              </div>
              <button
                type="button"
                onClick={() => onOpenBottleInLab(activeTop.fragrance.id)}
                className="px-2.5 py-1.5 rounded-lg optical-well text-[11px] font-mono text-[#bae6fd] hover:text-white transition flex items-center gap-1 shrink-0 cursor-pointer"
              >
                <span>3D Lab</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </section>

        {/* 3. 4D Temporal Evolution Timeline (0h -> 12h Wear Progression, Sillage & Contrast Balance) */}
        <section className="optical-instrument rounded-2xl p-5 sm:p-6">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-white/10">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl optical-well flex items-center justify-center text-[#d4af37] shrink-0">
                <Clock className="w-4 h-4" />
              </div>
              <div>
                <div className="text-[10px] font-mono uppercase tracking-[0.2em] text-[#cfd8e3]/65">
                  4e Dimensie · Gesimuleerde 12-uurs Wear Timeline ({timeHours.toFixed(1)}h na spray)
                </div>
                <h2 className="text-base sm:text-lg font-semibold text-white mt-0.5">
                  {synergy.phaseTitle}
                </h2>
              </div>
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              {TEMPORAL_MILESTONES.map((m) => {
                const active = Math.abs(timeHours - m.hours) < 0.75;
                return (
                  <button
                    key={m.hours}
                    type="button"
                    onClick={() => setTimeHours(m.hours)}
                    className={`px-3 py-1.5 rounded-full text-[11px] font-mono whitespace-nowrap shrink-0 transition cursor-pointer ${
                      active
                        ? 'bg-white text-[#051326] font-semibold'
                        : 'optical-well text-[#cfd8e3]/80 hover:text-white'
                    }`}
                  >
                    {m.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pt-5 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-5 flex flex-col gap-3">
              <div className="flex items-center justify-between text-xs font-mono text-[#cfd8e3]/75">
                <span>0h · Opening Spray</span>
                <span className="text-white font-semibold tabular-nums">
                  {timeHours.toFixed(1)}h · Fusie {synergy.fusionSynergyPct}%
                </span>
                <span>12h · Skin Base</span>
              </div>
              <input
                type="range"
                min={0}
                max={12}
                step={0.5}
                value={timeHours}
                aria-label="Tijd na aanbrengen in uren (0 tot 12 uur)"
                onChange={(e) => setTimeHours(Number(e.target.value))}
                className="optical-range w-full"
              />
              <p className="text-xs sm:text-sm text-[#cfd8e3]/85 leading-relaxed">
                {synergy.phaseDescription}
              </p>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              <div className="optical-well rounded-xl p-3.5">
                <div className="flex items-center justify-between text-[11px] font-mono mb-2">
                  <span className="text-[#bae6fd]">Top-Lift Curve</span>
                  <span className="text-white tabular-nums">{synergy.topIntensityPct}%</span>
                </div>
                <div className="h-2 rounded-full bg-black/50 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${synergy.topIntensityPct}%`,
                      background: `linear-gradient(90deg, #38bdf8, ${topColor})`,
                    }}
                  />
                </div>
              </div>

              <div className="optical-well rounded-xl p-3.5">
                <div className="flex items-center justify-between text-[11px] font-mono mb-2">
                  <span className="text-[#f4d97c]">Base Anchor Curve</span>
                  <span className="text-white tabular-nums">{synergy.baseIntensityPct}%</span>
                </div>
                <div className="h-2 rounded-full bg-black/50 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${synergy.baseIntensityPct}%`,
                      background: `linear-gradient(90deg, #d4af37, ${baseColor})`,
                    }}
                  />
                </div>
              </div>

              <div className="optical-well rounded-xl p-3.5">
                <div className="flex items-center justify-between text-[11px] font-mono mb-1.5">
                  <span className="text-[#cfd8e3]/80">Sillage Radius</span>
                  <span className="text-white font-semibold tabular-nums">
                    {synergy.sillageRadiusMeters.toFixed(1)}m
                  </span>
                </div>
                <div className="h-2 rounded-full bg-black/50 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-300 bg-gradient-to-r from-[#38bdf8] via-white to-[#d4af37]"
                    style={{ width: `${Math.min(100, (synergy.sillageRadiusMeters / 2.5) * 100)}%` }}
                  />
                </div>
                <div className="text-[10px] font-mono text-[#cfd8e3]/65 mt-1.5 truncate">
                  {synergy.sillageLabel}
                </div>
              </div>

              <div className="optical-well rounded-xl p-3.5">
                <div className="flex items-center justify-between text-[11px] font-mono mb-1.5">
                  <span className="text-[#cfd8e3]/80">Contrast Balans</span>
                  <span className="text-white font-semibold tabular-nums">
                    {synergy.contrastBalancePct}%
                  </span>
                </div>
                <div className="h-2 rounded-full bg-black/50 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-300 bg-gradient-to-r from-[#d4af37] to-[#34d399]"
                    style={{ width: `${synergy.contrastBalancePct}%` }}
                  />
                </div>
                <div className="text-[10px] font-mono text-[#cfd8e3]/65 mt-1.5 truncate">
                  Warm vs. Fris Evenwicht
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 4. Simultaneous Base-Heavy Anchors + Top-Lifts + Toggleable Everyday Classics Rotation */}
        <section className="optical-instrument rounded-3xl p-5 sm:p-7">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 mb-6 border-b border-white/10">
            <div>
              <span className="text-[10px] font-mono uppercase tracking-[0.22em] text-[#cfd8e3]/65">
                Geurarchitectuur Selector · Midden-Oosterse Kern & Rotatie
              </span>
              <p className="text-xs text-[#cfd8e3]/75 mt-1">
                Kies een Base Anchor en Top-Lift, of schakel <strong className="text-white font-medium">Current Rotation Classics</strong> in (Boss Limited, Coach Green, La Rive Extreme & Heroic).
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowRotationClassics((prev) => !prev)}
              aria-pressed={showRotationClassics}
              className={`px-4 py-2 rounded-full text-xs font-mono uppercase tracking-wider transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                showRotationClassics
                  ? 'bg-white text-[#051326] font-semibold shadow-[0_2px_14px_rgba(255,255,255,0.28)]'
                  : 'optical-well text-[#cfd8e3] hover:text-white'
              }`}
            >
              {showRotationClassics
                ? '✓ Everyday Classics Actief (+4)'
                : '+ Toon Everyday Classics (4)'}
            </button>
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-start">
            {/* Left 7 cols: Base-Heavy Anchors (+ Optional Classics) */}
            <div className="xl:col-span-7">
              <div className="flex items-baseline justify-between mb-4 pb-3 border-b border-white/10">
                <div>
                  <span className="text-[10px] font-mono uppercase tracking-[0.22em] text-[#f4d97c]">
                    Laag 01 · Base-Heavy Anchors
                  </span>
                  <h3 className="text-lg font-medium uppercase tracking-wider text-white">
                    Warmte, Projectie & Duurzaamheid
                  </h3>
                </div>
                <span className="text-[11px] font-mono text-[#cfd8e3]/60">
                  {baseOptions.length} Anchors
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-y-2">
                {baseOptions.map(({ profile, fragrance }, idx) => {
                  const selected = fragrance.id === activeBase.fragrance.id;
                  const noteColor = fragrance.tint || '#d4af37';
                  return (
                    <button
                      key={fragrance.id}
                      type="button"
                      onMouseEnter={() => setHoveredRole('base')}
                      onMouseLeave={() => setHoveredRole(null)}
                      onClick={() => handleSelectBase(fragrance.id)}
                      className={`group relative px-4 py-4 text-left flex flex-col justify-between transition-transform duration-300 hover:-translate-y-1.5 cursor-pointer ${
                        idx < baseOptions.length - 1
                          ? "lg:after:content-[''] lg:after:absolute lg:after:right-0 lg:after:top-[10%] lg:after:h-[80%] lg:after:w-px lg:after:bg-[linear-gradient(to_bottom,transparent,rgba(255,255,255,0.14)_15%,rgba(255,255,255,0.14)_85%,transparent)]"
                          : ''
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-3">
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{
                              backgroundColor: noteColor,
                              boxShadow: selected ? `0 0 12px ${noteColor}` : undefined,
                            }}
                          />
                          <span className="text-[10px] font-mono uppercase tracking-wider text-[#cfd8e3]/65">
                            {fragrance.concentration}
                          </span>
                        </div>

                        {/* Mini Floating Botanical Behind-Card Accent */}
                        <div className="relative h-16 flex items-center justify-center mb-3">
                          <div
                            aria-hidden="true"
                            className="w-16 h-16 rounded-full opacity-55 transition-transform duration-300 group-hover:scale-110"
                            style={{
                              background: `radial-gradient(circle, ${noteColor}55 0%, transparent 72%)`,
                            }}
                          />
                          <IngredientArtwork
                            noteName={fragrance.notes[0] || 'vanille'}
                            noteIndex={idx}
                            className="w-12 h-12 absolute drop-shadow-[0_6px_10px_rgba(0,0,0,0.6)] transition-transform duration-300 group-hover:scale-110"
                          />
                        </div>

                        <div className="text-[10px] font-mono uppercase tracking-[0.16em] text-[#f4d97c]/85">
                          {fragrance.house}
                        </div>
                        <div className="text-sm font-semibold text-white mt-0.5 leading-snug">
                          {fragrance.name}
                        </div>
                        <p className="text-[11px] text-[#cfd8e3]/70 mt-1.5 line-clamp-2 leading-relaxed">
                          {fragrance.notes.slice(0, 4).join(' · ')}
                        </p>
                      </div>

                      <div
                        className={`mt-4 pt-2.5 border-t text-[10px] font-mono uppercase tracking-wider transition-colors ${
                          selected
                            ? 'border-[#d4af37] text-[#f4d97c] font-semibold'
                            : 'border-white/10 text-[#cfd8e3]/55 group-hover:text-white'
                        }`}
                      >
                        {selected ? '● Actieve Base Anchor' : `Selecteer · ${profile.defaultSprays}×`}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Right 5 cols: Top-Lifts (+ Optional Classics) */}
            <div className="xl:col-span-5 xl:border-l xl:border-white/12 xl:pl-7">
              <div className="flex items-baseline justify-between mb-4 pb-3 border-b border-white/10">
                <div>
                  <span className="text-[10px] font-mono uppercase tracking-[0.22em] text-[#bae6fd]">
                    Laag 02 · Top-Lifts
                  </span>
                  <h3 className="text-lg font-medium uppercase tracking-wider text-white">
                    Citrus, Gember, Thee & Contrast
                  </h3>
                </div>
                <span className="text-[11px] font-mono text-[#cfd8e3]/60">
                  {topOptions.length} Lifts
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-y-2">
                {topOptions.map(({ profile, fragrance }, idx) => {
                  const selected = fragrance.id === activeTop.fragrance.id;
                  const noteColor = fragrance.tint || '#38bdf8';
                  return (
                    <button
                      key={fragrance.id}
                      type="button"
                      onMouseEnter={() => setHoveredRole('top')}
                      onMouseLeave={() => setHoveredRole(null)}
                      onClick={() => handleSelectTop(fragrance.id)}
                      className={`group relative px-4 py-4 text-left flex flex-col justify-between transition-transform duration-300 hover:-translate-y-1.5 cursor-pointer ${
                        idx < topOptions.length - 1
                          ? "sm:after:content-[''] sm:after:absolute sm:after:right-0 sm:after:top-[10%] sm:after:h-[80%] sm:after:w-px sm:after:bg-[linear-gradient(to_bottom,transparent,rgba(255,255,255,0.14)_15%,rgba(255,255,255,0.14)_85%,transparent)]"
                          : ''
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-3">
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{
                              backgroundColor: noteColor,
                              boxShadow: selected ? `0 0 12px ${noteColor}` : undefined,
                            }}
                          />
                          <span className="text-[10px] font-mono uppercase tracking-wider text-[#cfd8e3]/65">
                            {fragrance.concentration}
                          </span>
                        </div>

                        <div className="relative h-16 flex items-center justify-center mb-3">
                          <div
                            aria-hidden="true"
                            className="w-16 h-16 rounded-full opacity-55 transition-transform duration-300 group-hover:scale-110"
                            style={{
                              background: `radial-gradient(circle, ${noteColor}55 0%, transparent 72%)`,
                            }}
                          />
                          <IngredientArtwork
                            noteName={fragrance.notes[0] || 'bergamot'}
                            noteIndex={idx + 4}
                            className="w-12 h-12 absolute drop-shadow-[0_6px_10px_rgba(0,0,0,0.6)] transition-transform duration-300 group-hover:scale-110"
                          />
                        </div>

                        <div className="text-[10px] font-mono uppercase tracking-[0.16em] text-[#bae6fd]/85">
                          {fragrance.house}
                        </div>
                        <div className="text-sm font-semibold text-white mt-0.5 leading-snug">
                          {fragrance.name}
                        </div>
                        <p className="text-[11px] text-[#cfd8e3]/70 mt-1.5 line-clamp-2 leading-relaxed">
                          {fragrance.notes.slice(0, 4).join(' · ')}
                        </p>
                      </div>

                      <div
                        className={`mt-4 pt-2.5 border-t text-[10px] font-mono uppercase tracking-wider transition-colors ${
                          selected
                            ? 'border-[#38bdf8] text-[#bae6fd] font-semibold'
                            : 'border-white/10 text-[#cfd8e3]/55 group-hover:text-white'
                        }`}
                      >
                        {selected ? '● Actieve Top-Lift' : `Selecteer · ${profile.defaultSprays}×`}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* 5. Precision 3-Column Tactical Readout (Spray Placement | Olfactory Pyramid | Occasion & Weather) */}
        <section className="optical-instrument rounded-3xl p-5 sm:p-7">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-7 lg:gap-0">
            {/* Column 1: Spray Placement Guide */}
            <div className="lg:pr-7 relative lg:after:content-[''] lg:after:absolute lg:after:right-0 lg:after:top-[6%] lg:after:h-[88%] lg:after:w-px lg:after:bg-[linear-gradient(to_bottom,transparent,rgba(255,255,255,0.14)_15%,rgba(255,255,255,0.14)_85%,transparent)]">
              <div className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-[0.22em] text-[#f4d97c] mb-3">
                <Droplets className="w-3.5 h-3.5" />
                <span>Spray Plaatsingsgids · {baseSprays}:{topSprays}</span>
              </div>

              <div className="space-y-3">
                <div className="optical-well rounded-xl p-3.5">
                  <div className="text-[11px] font-mono uppercase tracking-wider text-[#f4d97c]">
                    Laag 1 · Base Lower / Borst ({baseSprays} sprays)
                  </div>
                  <p className="text-xs text-[#cfd8e3]/85 mt-1 leading-relaxed">
                    {synergy.placementBase}
                  </p>
                </div>

                <div className="optical-well rounded-xl p-3.5">
                  <div className="text-[11px] font-mono uppercase tracking-wider text-[#bae6fd]">
                    Laag 2 · Top-Lift Hals / Kraag ({topSprays} sprays)
                  </div>
                  <p className="text-xs text-[#cfd8e3]/85 mt-1 leading-relaxed">
                    {synergy.placementTop}
                  </p>
                </div>

                {synergy.dosageWarning && (
                  <p className="text-[11px] text-amber-200/90 bg-amber-950/40 border border-amber-400/25 rounded-lg px-3 py-2 leading-relaxed">
                    {synergy.dosageWarning}
                  </p>
                )}
              </div>
            </div>

            {/* Column 2: Olfactory Contrast & Note Pyramid Blend */}
            <div className="lg:px-7 relative lg:after:content-[''] lg:after:absolute lg:after:right-0 lg:after:top-[6%] lg:after:h-[88%] lg:after:w-px lg:after:bg-[linear-gradient(to_bottom,transparent,rgba(255,255,255,0.14)_15%,rgba(255,255,255,0.14)_85%,transparent)]">
              <div className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-[0.22em] text-[#bae6fd] mb-3">
                <Wind className="w-3.5 h-3.5" />
                <span>Olfactorisch Contrast & Piramide-Blend</span>
              </div>

              <p className="text-xs text-[#cfd8e3]/90 leading-relaxed mb-4">
                {synergy.contrastInsight}
              </p>

              <div className="space-y-2.5 text-xs">
                <div className="optical-well rounded-xl px-3.5 py-2.5">
                  <div className="text-[10px] font-mono uppercase tracking-wider text-[#bae6fd]/80 mb-1.5">
                    0–2u · Kinetische Opening (Top-Lift)
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {synergy.openingNotes.map((note, idx) => {
                      const meta = getNoteMeta(note, idx);
                      return (
                        <span
                          key={note}
                          className="inline-flex items-center gap-1.5 text-[11px] text-white"
                        >
                          <span
                            className="w-2 h-2 rounded-full"
                            style={{ backgroundColor: meta.color }}
                          />
                          <span className="capitalize">{note}</span>
                        </span>
                      );
                    })}
                  </div>
                </div>

                <div className="optical-well rounded-xl px-3.5 py-2.5">
                  <div className="text-[10px] font-mono uppercase tracking-wider text-white/75 mb-1.5">
                    2–6u · Gekruiste Hartbrug
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {synergy.bridgeNotes.map((note, idx) => {
                      const meta = getNoteMeta(note, idx + 2);
                      return (
                        <span
                          key={`${note}-${idx}`}
                          className="inline-flex items-center gap-1.5 text-[11px] text-white"
                        >
                          <span
                            className="w-2 h-2 rounded-full"
                            style={{ backgroundColor: meta.color }}
                          />
                          <span className="capitalize">{note}</span>
                        </span>
                      );
                    })}
                  </div>
                </div>

                <div className="optical-well rounded-xl px-3.5 py-2.5">
                  <div className="text-[10px] font-mono uppercase tracking-wider text-[#f4d97c]/85 mb-1.5">
                    6–12u+ · Resineus Base-Fundament
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {synergy.drydownNotes.map((note, idx) => {
                      const meta = getNoteMeta(note, idx + 4);
                      return (
                        <span
                          key={note}
                          className="inline-flex items-center gap-1.5 text-[11px] text-white"
                        >
                          <span
                            className="w-2 h-2 rounded-full"
                            style={{ backgroundColor: meta.color }}
                          />
                          <span className="capitalize">{note}</span>
                        </span>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>

            {/* Column 3: Best Occasion & Weather Profile */}
            <div className="lg:pl-7 flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-[0.22em] text-white/80 mb-3">
                  <ThermometerSnowflake className="w-3.5 h-3.5 text-[#bae6fd]" />
                  <span>Gelegenheid & Weerprofiel</span>
                </div>

                <div className="space-y-2.5">
                  {synergy.occasions.map((occ) => (
                    <div
                      key={occ.name}
                      className={`optical-well rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-3 border transition-colors ${
                        occ.active ? 'border-white/25' : 'border-white/8 opacity-75'
                      }`}
                    >
                      <span className="text-xs font-medium text-white">{occ.name}</span>
                      <span
                        className={`text-[11px] font-mono text-right ${
                          occ.active ? 'text-[#f4d97c]' : 'text-[#cfd8e3]/70'
                        }`}
                      >
                        {occ.fitScore}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="optical-well rounded-xl p-3.5 space-y-1.5">
                <div className="text-[10px] font-mono uppercase tracking-wider text-[#bae6fd]">
                  Optimaal Temperatuurvenster
                </div>
                <div className="text-xs font-medium text-white">{synergy.weatherRange}</div>
                <p className="text-[11px] text-[#cfd8e3]/75 leading-relaxed">
                  {synergy.environmentVerdict}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* 6. Advanced Olfactory Engineering Suite (Row A: Maceration Vault & 3D Thermal Body-Mapping) */}
        <section
          aria-label="Olfactory Engineering Modules — Maceration & Thermal Mapping"
          className="optical-instrument rounded-3xl p-5 sm:p-8"
        >
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 xl:gap-0 items-stretch">
            <div className="xl:col-span-6 xl:pr-8 relative xl:after:content-[''] xl:after:absolute xl:after:right-0 xl:after:top-[2%] xl:after:h-[96%] xl:after:w-px xl:after:bg-[linear-gradient(to_bottom,transparent,rgba(255,255,255,0.14)_12%,rgba(255,255,255,0.14)_88%,transparent)]">
              <MacerationVaultPanel
                baseBottle={activeBase.fragrance}
                topBottle={activeTop.fragrance}
                firstSprayDates={firstSprayDates}
                onSetFirstSprayDate={onSetFirstSprayDate}
              />
            </div>

            <div className="xl:col-span-6 xl:pl-8">
              <ThermalZoneBodyMap3D
                baseBottle={activeBase.fragrance}
                topBottle={activeTop.fragrance}
                environment={environment}
                ambientTempC={ambientTempC}
                onChangeAmbientTemp={setAmbientTempC}
                onApplyRecommendedSprays={(recBase, recTop) => {
                  setBaseSprays(recBase);
                  setTopSprays(recTop);
                  if (onNotify) {
                    onNotify(
                      `Thermisch advies toegepast bij ${ambientTempC}°C: ${recBase}× Base + ${recTop}× Top-Lift.`
                    );
                  }
                }}
              />
            </div>
          </div>
        </section>

        {/* 7. Advanced Olfactory Engineering Suite (Row B: Niche DNA Radar & Scent-to-Fit Wardrobe) */}
        <section
          aria-label="Olfactory Engineering Modules — Niche Radar & Scent-to-Fit"
          className="optical-instrument rounded-3xl p-5 sm:p-8"
        >
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 xl:gap-0 items-stretch">
            <div className="xl:col-span-6 xl:pr-8 relative xl:after:content-[''] xl:after:absolute xl:after:right-0 xl:after:top-[2%] xl:after:h-[96%] xl:after:w-px xl:after:bg-[linear-gradient(to_bottom,transparent,rgba(255,255,255,0.14)_12%,rgba(255,255,255,0.14)_88%,transparent)]">
              <NicheBenchmarkRadar
                baseBottle={activeBase.fragrance}
                topBottle={activeTop.fragrance}
              />
            </div>

            <div className="xl:col-span-6 xl:pl-8">
              <ScentToFitWardrobe
                baseBottle={activeBase.fragrance}
                topBottle={activeTop.fragrance}
                baseSprays={baseSprays}
                topSprays={topSprays}
                ambientTempC={ambientTempC}
                environment={environment}
              />
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
