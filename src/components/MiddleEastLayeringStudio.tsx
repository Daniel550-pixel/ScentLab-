import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  Clock,
  Droplets,
  Flame,
  Minus,
  Plus,
  Search,
  Sparkles,
  Sun,
  Target,
  ThermometerSnowflake,
  Wind,
} from 'lucide-react';
import {
  Fragrance,
  SkinChemistryProfile,
  SprayZoneAllocation,
} from '../types/fragrance';
import {
  AMBIENT_ENVIRONMENTS,
  AmbientEnvironmentKey,
  BASE_ANCHOR_PROFILES,
  ROTATION_CLASSICS_PROFILES,
  TOP_LIFT_PROFILES,
  evaluateBaseTopLiftSynergy,
  getAmbientEnvironment,
  getProfileForBottle,
} from '../data/middleEastLayeringSystem';
import {
  DEFAULT_SKIN_CHEMISTRY_PROFILE,
  DEFAULT_SPRAY_ZONE_ALLOCATION,
  computeSkinChemistryCompatibility,
  evaluateAnatomicalZoneSprays,
} from '../data/olfactoryEngineering';
import {
  DualLayerStageController,
  DualStageViewMode,
  createDualLayerStageController,
} from '../three/dualLayerStageBuilder';
import { getNoteMeta } from '../utils/layeringEngine';
import { ScentAtmosphereOverlay } from './ScentAtmosphereOverlay';
import { MacerationVaultPanel } from './MacerationVaultPanel';
import { ThermalZoneBodyMap3D } from './ThermalZoneBodyMap3D';
import { SkinChemistryMatrixPanel } from './SkinChemistryMatrixPanel';
import { NicheBenchmarkRadar } from './NicheBenchmarkRadar';
import { ScentToFitWardrobe } from './ScentToFitWardrobe';

type CatalogFilterGroup = 'core_owned' | 'mykonos' | 'afnan' | 'wishlist' | 'all';
type EngineeringModuleTab = 'bodymap' | 'maceration' | 'skin' | 'radar' | 'wardrobe';

interface MiddleEastLayeringStudioProps {
  bottles: Fragrance[];
  firstSprayDates: Record<string, string>;
  purchaseDates?: Record<string, string>;
  skinProfile?: SkinChemistryProfile;
  onSetFirstSprayDate: (bottleId: string, isoDate: string | null) => void;
  onSetPurchaseDate?: (bottleId: string, isoDate: string | null) => void;
  onUpdateSkinProfile?: (next: SkinChemistryProfile) => void;
  onOpenBottleInLab: (bottleId: string) => void;
  onOpenHeritage?: () => void;
  onOpenTargets?: () => void;
  externalPairRequest?: {
    baseId?: string;
    topId?: string;
    baseSprays?: number;
    topSprays?: number;
    targetLabel?: string;
    nonce: number;
  } | null;
  onNotify?: (msg: string) => void;
}

const TEMPORAL_MILESTONES = [
  { hours: 0, label: '0h · Opening' },
  { hours: 2.0, label: '2h · Hart' },
  { hours: 6.0, label: '6h · Dry-Down' },
  { hours: 10.5, label: '10h+ · Basis' },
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
  purchaseDates = {},
  skinProfile: externalSkinProfile,
  onSetFirstSprayDate,
  onSetPurchaseDate,
  onUpdateSkinProfile,
  onOpenBottleInLab,
  onOpenHeritage,
  onOpenTargets,
  externalPairRequest,
  onNotify,
}) => {
  const [catalogGroup, setCatalogGroup] = useState<CatalogFilterGroup>('core_owned');
  const [catalogSearch, setCatalogSearch] = useState('');
  const [activeEngineeringTab, setActiveEngineeringTab] =
    useState<EngineeringModuleTab>('bodymap');

  const [localSkinProfile, setLocalSkinProfile] = useState<SkinChemistryProfile>(
    DEFAULT_SKIN_CHEMISTRY_PROFILE
  );
  const skinProfile = externalSkinProfile ?? localSkinProfile;
  const handleSkinProfileUpdate = (next: SkinChemistryProfile) => {
    if (onUpdateSkinProfile) {
      onUpdateSkinProfile(next);
    } else {
      setLocalSkinProfile(next);
    }
  };

  const [zoneAllocation, setZoneAllocation] = useState<SprayZoneAllocation>(
    DEFAULT_SPRAY_ZONE_ALLOCATION
  );

  const [selectedBaseId, setSelectedBaseId] = useState<string>('fa-liquid-brun');
  const [selectedTopId, setSelectedTopId] = useState<string>('alhambra-jean-lowe-azure');
  const [baseSprays, setBaseSprays] = useState<number>(2);
  const [topSprays, setTopSprays] = useState<number>(3);
  const [timeHours, setTimeHours] = useState<number>(2.0);
  const [environment, setEnvironment] = useState<AmbientEnvironmentKey>('winter_night');
  const [ambientTempC, setAmbientTempC] = useState<number>(5);
  const [hoveredRole, setHoveredRole] = useState<'base' | 'top' | null>(null);
  const [scentAtmosphereEnabled, setScentAtmosphereEnabled] = useState<boolean>(true);
  const [stageViewMode, setStageViewMode] = useState<DualStageViewMode>('dual');
  const [webglUnavailable, setWebglUnavailable] = useState<boolean>(false);

  const filteredCatalog = useMemo(() => {
    const q = catalogSearch.trim().toLowerCase();
    const coreIds = new Set([
      ...BASE_ANCHOR_PROFILES.map((p) => p.id),
      ...TOP_LIFT_PROFILES.map((p) => p.id),
      ...ROTATION_CLASSICS_PROFILES.map((p) => p.id),
    ]);

    return bottles.filter((b) => {
      if (b.isPartnerOnly) return false;
      if (catalogGroup === 'core_owned' && !b.owned && !coreIds.has(b.id)) return false;
      if (catalogGroup === 'mykonos' && !b.house.toLowerCase().includes('mykonos')) return false;
      if (catalogGroup === 'afnan' && !b.house.toLowerCase().includes('afnan')) return false;
      if (catalogGroup === 'wishlist' && b.owned) return false;

      if (q) {
        const hay = `${b.house} ${b.name} ${b.inspiredBy || ''} ${b.notes.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [bottles, catalogGroup, catalogSearch]);

  const baseOptions = useMemo(() => {
    const candidates = filteredCatalog.filter((b) => {
      if (b.id === selectedBaseId) return true;
      if (b.layerRole === 'base_anchor' || b.layerRole === 'bridge') return true;
      if (!b.layerRole && (b.temp !== 'Fris' || (b.heaviness ?? 0) >= 6)) return true;
      return catalogGroup === 'all';
    });

    const list = candidates.length > 0 ? candidates : filteredCatalog.slice(0, 12);
    const activeExact = bottles.find((b) => b.id === selectedBaseId);
    const withActive =
      activeExact && !list.some((b) => b.id === activeExact.id)
        ? [activeExact, ...list]
        : list;

    return withActive.slice(0, 16).map((fragrance) => ({
      fragrance,
      profile: getProfileForBottle(fragrance, 'base_anchor'),
    }));
  }, [filteredCatalog, bottles, selectedBaseId, catalogGroup]);

  const topOptions = useMemo(() => {
    const candidates = filteredCatalog.filter((b) => {
      if (b.id === selectedTopId) return true;
      if (b.layerRole === 'top_lift' || b.layerRole === 'bridge') return true;
      if (!b.layerRole && (b.temp === 'Fris' || (b.heaviness ?? 7) <= 6)) return true;
      return catalogGroup === 'all';
    });

    const list = candidates.length > 0 ? candidates : filteredCatalog.slice(0, 12);
    const activeExact = bottles.find((b) => b.id === selectedTopId);
    const withActive =
      activeExact && !list.some((b) => b.id === activeExact.id)
        ? [activeExact, ...list]
        : list;

    return withActive.slice(0, 16).map((fragrance) => ({
      fragrance,
      profile: getProfileForBottle(fragrance, 'top_lift'),
    }));
  }, [filteredCatalog, bottles, selectedTopId, catalogGroup]);

  const handleEnvironmentChange = (nextEnv: AmbientEnvironmentKey) => {
    setEnvironment(nextEnv);
    setAmbientTempC(nextEnv === 'morning' ? 16 : nextEnv === 'golden' ? 10 : 4);
  };

  useEffect(() => {
    if (!externalPairRequest) return;
    if (externalPairRequest.baseId) {
      setSelectedBaseId(externalPairRequest.baseId);
      const frag = bottles.find((b) => b.id === externalPairRequest.baseId);
      const prof = frag ? getProfileForBottle(frag, 'base_anchor') : null;
      setBaseSprays(externalPairRequest.baseSprays ?? prof?.defaultSprays ?? 2);
    }
    if (externalPairRequest.topId) {
      setSelectedTopId(externalPairRequest.topId);
      const frag = bottles.find((b) => b.id === externalPairRequest.topId);
      const prof = frag ? getProfileForBottle(frag, 'top_lift') : null;
      setTopSprays(externalPairRequest.topSprays ?? prof?.defaultSprays ?? 3);
    }
    if (externalPairRequest.baseId || externalPairRequest.topId) {
      setCatalogGroup('all');
    }
  }, [externalPairRequest, bottles]);

  const activeBase = useMemo(() => {
    const found = bottles.find((b) => b.id === selectedBaseId) || baseOptions[0]?.fragrance;
    if (!found) return null;
    return {
      fragrance: found,
      profile: getProfileForBottle(found, 'base_anchor'),
    };
  }, [bottles, baseOptions, selectedBaseId]);

  const activeTop = useMemo(() => {
    const found = bottles.find((b) => b.id === selectedTopId) || topOptions[0]?.fragrance;
    if (!found) return null;
    return {
      fragrance: found,
      profile: getProfileForBottle(found, 'top_lift'),
    };
  }, [bottles, topOptions, selectedTopId]);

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

  const skinCompat = useMemo(() => {
    if (!activeBase || !activeTop) return null;
    return computeSkinChemistryCompatibility(
      activeBase.fragrance,
      activeTop.fragrance,
      skinProfile
    );
  }, [activeBase, activeTop, skinProfile]);

  const zoneEval = useMemo(() => {
    if (!activeBase || !activeTop) return null;
    return evaluateAnatomicalZoneSprays(
      zoneAllocation,
      activeBase.fragrance,
      activeTop.fragrance,
      ambientTempC
    );
  }, [zoneAllocation, activeBase, activeTop, ambientTempC]);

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

    const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x080c16, 0.92);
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

  useEffect(() => {
    if (!stageCtrlRef.current || !activeBase || !activeTop) return;
    stageCtrlRef.current.setPair(activeBase.fragrance, activeTop.fragrance);
    stageCtrlRef.current.setViewMode(stageViewMode);
  }, [activeBase, activeTop, stageViewMode]);

  const handleSelectBase = (id: string) => {
    setSelectedBaseId(id);
    const frag = bottles.find((b) => b.id === id);
    if (frag) {
      const prof = getProfileForBottle(frag, 'base_anchor');
      setBaseSprays(prof.defaultSprays);
      onNotify?.(`Base Anchor gekozen: ${frag.house} ${frag.name}`);
    }
  };

  const handleSelectTop = (id: string) => {
    setSelectedTopId(id);
    const frag = bottles.find((b) => b.id === id);
    if (frag) {
      const prof = getProfileForBottle(frag, 'top_lift');
      setTopSprays(prof.defaultSprays);
      onNotify?.(`Top-Lift gekozen: ${frag.house} ${frag.name}`);
    }
  };

  if (!activeBase || !activeTop || !synergy || !skinCompat || !zoneEval) {
    return null;
  }

  const baseColor = activeBase.fragrance.tint || '#D4AF37';
  const topColor = activeTop.fragrance.tint || '#38BDF8';

  return (
    <div
      className="min-h-screen transition-[background] duration-700"
      style={{
        background:
          environment === 'morning'
            ? 'radial-gradient(circle at 50% 16%, #132A4A 0%, #080C16 65%, #050811 100%)'
            : environment === 'golden'
            ? 'radial-gradient(circle at 50% 18%, #15213B 0%, #080C16 65%, #050811 100%)'
            : 'radial-gradient(circle at 50% 18%, #0D1322 0%, #080C16 64%, #050811 100%)',
      }}
    >
      <div className="max-w-[1540px] mx-auto px-4 sm:px-8 py-6 sm:py-8 flex flex-col gap-7">
        {/* 1. Calm Studio Header + Ambient Lighting & Quick Links */}
        <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 pb-5 border-b border-white/10">
          <div>
            <p className="text-[11px] font-mono uppercase tracking-[0.24em] text-[#D4AF37] flex items-center gap-2">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Base-Heavy Anchor + Top-Lift · 4D Layering Studio</span>
            </p>
            <h1 className="text-2xl sm:text-4xl font-semibold tracking-tight text-white mt-1.5">
              Olfactory Contrast &amp; Layering Engine
            </h1>
            <p className="text-xs sm:text-sm text-[#9FB2C9] max-w-2xl mt-1.5">
              Combineer een geconcentreerde <strong className="text-[#F4D97C] font-medium">Base Anchor</strong> met een snijdende <strong className="text-[#BAE6FD] font-medium">Top-Lift</strong>. Stuur spray-verhouding, 12-uurs verdamping, huidchemie en zone-projectie in realtime bij.
            </p>
          </div>

          <div className="flex flex-col items-start lg:items-end gap-2 shrink-0">
            <span className="text-[10px] font-mono uppercase tracking-[0.18em] text-[#9FB2C9]/75">
              {envSpec.tempHint} · Studio Warmte {Math.round(synergy.lightingWarmth * 100)}%
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center p-1 rounded-lg optical-well gap-1">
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
                      className={`px-2.5 py-1.5 rounded-md text-xs font-medium flex items-center gap-1.5 transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'bg-white text-[#080C16]'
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
                className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  scentAtmosphereEnabled
                    ? 'bg-white/12 text-white border border-white/20'
                    : 'optical-well text-[#cfd8e3]/65 hover:text-white'
                }`}
              >
                <Wind className="w-3.5 h-3.5 text-[#bae6fd]" />
                <span>{scentAtmosphereEnabled ? 'Mist: Aan' : 'Mist: Uit'}</span>
              </button>

              {onOpenTargets && (
                <button
                  type="button"
                  onClick={onOpenTargets}
                  className="px-3 py-1.5 rounded-lg optical-well text-xs font-medium text-[#D4AF37] hover:text-white transition-all flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Target className="w-3.5 h-3.5" />
                  <span>Niche Style Targets</span>
                </button>
              )}

              {onOpenHeritage && (
                <button
                  type="button"
                  onClick={onOpenHeritage}
                  className="px-3 py-1.5 rounded-lg optical-well text-xs font-medium text-[#BAE6FD] hover:text-white transition-all flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>House Archive</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </header>

        {/* 2. Center 3D Stage + Side Telemetry Dashboard (12-column Core Viewport) */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Left 8 cols: Interactive 3D Dual Stage */}
          <div className="lg:col-span-8 optical-instrument rounded-3xl overflow-hidden flex flex-col justify-between relative">
            <div className="relative h-[400px] sm:h-[460px] w-full overflow-hidden">
              {/* Behind-bottle Dual Scent Aura Pools (z-0) */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 z-0 transition-opacity duration-500"
              >
                <div
                  className="absolute left-[24%] top-[44%] w-[260px] h-[260px] rounded-full transition-all duration-700"
                  style={{
                    background: `radial-gradient(circle, ${baseColor}42 0%, transparent 70%)`,
                    filter: 'blur(34px)',
                    transform: `translate(-50%, -50%) scale(${0.85 + (synergy.baseIntensityPct / 100) * 0.4})`,
                  }}
                />
                <div
                  className="absolute right-[24%] top-[42%] w-[250px] h-[250px] rounded-full transition-all duration-700"
                  style={{
                    background: `radial-gradient(circle, ${topColor}42 0%, transparent 70%)`,
                    filter: 'blur(34px)',
                    transform: `translate(50%, -50%) scale(${0.85 + (synergy.topIntensityPct / 100) * 0.4})`,
                  }}
                />
              </div>

              {/* Dynamic Background Scent-Note Mist Behind Bottles */}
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

              {/* WebGL Canvas */}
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

              {/* Solid-backed header bar inside stage (no backdrop-filter over canvas) */}
              <div className="absolute top-3.5 inset-x-4 sm:inset-x-6 z-20 flex items-start justify-between gap-3 pointer-events-none">
                <div className="bg-[#080C16]/85 border border-white/10 rounded-xl px-3 py-1.5">
                  <span className="text-[10px] font-mono uppercase tracking-[0.18em] text-[#f4d97c]">
                    Base · {activeBase.fragrance.concentration}
                  </span>
                  <div className="text-xs sm:text-sm font-semibold text-white">
                    {activeBase.fragrance.house} {activeBase.fragrance.name}
                  </div>
                </div>

                <div className="pointer-events-auto hidden sm:inline-flex items-center p-0.5 rounded-lg bg-[#080C16]/90 border border-white/15">
                  {(
                    [
                      { key: 'dual', label: 'Dual 3D' },
                      { key: 'solo_base', label: 'Base' },
                      { key: 'solo_top', label: 'Lift' },
                    ] as const
                  ).map((item) => (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => setStageViewMode(item.key)}
                      className={`px-2.5 py-1 rounded-md text-[10px] font-mono uppercase tracking-wider transition cursor-pointer ${
                        stageViewMode === item.key
                          ? 'bg-white text-[#080C16] font-semibold'
                          : 'text-[#cfd8e3]/75 hover:text-white'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>

                <div className="text-right bg-[#080C16]/85 border border-white/10 rounded-xl px-3 py-1.5">
                  <span className="text-[10px] font-mono uppercase tracking-[0.18em] text-[#bae6fd]">
                    Top-Lift · {activeTop.fragrance.concentration}
                  </span>
                  <div className="text-xs sm:text-sm font-semibold text-white">
                    {activeTop.fragrance.house} {activeTop.fragrance.name}
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom Stage Ratio Stepper + 12h Quick Wear Slider */}
            <div className="border-t border-white/10 px-4 sm:px-6 py-3.5 bg-[#080C16]/80 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] font-mono uppercase text-[#f4d97c]">Base</span>
                  <div className="inline-flex items-center optical-well rounded-lg p-0.5">
                    <button
                      type="button"
                      aria-label="Minder basis sprays"
                      onClick={() => setBaseSprays((v) => Math.max(1, v - 1))}
                      className="w-6 h-6 flex items-center justify-center text-[#cfd8e3] hover:text-white cursor-pointer"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="w-6 text-center font-mono text-xs font-semibold text-white tabular-nums">
                      {baseSprays}
                    </span>
                    <button
                      type="button"
                      aria-label="Meer basis sprays"
                      onClick={() => setBaseSprays((v) => Math.min(4, v + 1))}
                      className="w-6 h-6 flex items-center justify-center text-[#cfd8e3] hover:text-white cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>
                </div>

                <span className="text-white/35 font-mono text-xs">+</span>

                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] font-mono uppercase text-[#bae6fd]">Lift</span>
                  <div className="inline-flex items-center optical-well rounded-lg p-0.5">
                    <button
                      type="button"
                      aria-label="Minder top-lift sprays"
                      onClick={() => setTopSprays((v) => Math.max(1, v - 1))}
                      className="w-6 h-6 flex items-center justify-center text-[#cfd8e3] hover:text-white cursor-pointer"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="w-6 text-center font-mono text-xs font-semibold text-white tabular-nums">
                      {topSprays}
                    </span>
                    <button
                      type="button"
                      aria-label="Meer top-lift sprays"
                      onClick={() => setTopSprays((v) => Math.min(5, v + 1))}
                      className="w-6 h-6 flex items-center justify-center text-[#cfd8e3] hover:text-white cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex-1 flex items-center gap-3 max-w-md">
                <Clock className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
                <input
                  type="range"
                  min={0}
                  max={12}
                  step={0.5}
                  value={timeHours}
                  aria-label="Tijd na aanbrengen in uren (0 tot 12 uur)"
                  onChange={(e) => setTimeHours(Number(e.target.value))}
                  className="optical-range flex-1"
                />
                <span className="text-xs font-mono text-white font-semibold tabular-nums shrink-0">
                  {timeHours.toFixed(1)}h / 12h
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onOpenBottleInLab(activeBase.fragrance.id)}
                  className="px-2.5 py-1.5 rounded-lg optical-well text-[11px] font-mono text-[#f4d97c] hover:text-white transition cursor-pointer"
                >
                  Base 3D
                </button>
                <button
                  type="button"
                  onClick={() => onOpenBottleInLab(activeTop.fragrance.id)}
                  className="px-2.5 py-1.5 rounded-lg optical-well text-[11px] font-mono text-[#BAE6FD] hover:text-white transition cursor-pointer"
                >
                  Lift 3D
                </button>
              </div>
            </div>
          </div>

          {/* Right 4 cols: Real-Time Side Telemetry Dashboard */}
          <aside className="lg:col-span-4 optical-instrument rounded-3xl p-5 flex flex-col justify-between gap-4">
            <div className="pb-3 border-b border-white/10 flex items-center justify-between gap-2">
              <div>
                <span className="text-[10px] font-mono uppercase tracking-[0.22em] text-[#BAE6FD]">
                  4D Olfactory Telemetry
                </span>
                <h2 className="text-base font-semibold text-white mt-0.5">
                  Realtime Laag-Analyse
                </h2>
              </div>
              <span className="text-xs font-mono text-[#D4AF37] tabular-nums">
                Fusie {synergy.fusionSynergyPct}%
              </span>
            </div>

            <div className="space-y-3 flex-1">
              {/* 1. Projection Radius */}
              <div className="optical-well rounded-xl p-3">
                <div className="flex items-center justify-between text-xs font-mono mb-1.5">
                  <span className="text-[#9FB2C9]">Projection Radius</span>
                  <span className="text-white font-semibold tabular-nums">
                    {synergy.sillageRadiusMeters.toFixed(2)}m · {synergy.sillageLabel}
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-white/8 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#38BDF8] to-[#D4AF37] transition-all duration-300"
                    style={{
                      width: `${Math.min(100, (synergy.sillageRadiusMeters / 2.6) * 100)}%`,
                    }}
                  />
                </div>
                <div className="mt-1.5 flex items-center justify-between text-[10px] font-mono text-[#9FB2C9]/75">
                  <span>{zoneEval.activeZonesCount} actieve zones ({zoneEval.totalSprays} sprays)</span>
                  <span className={zoneEval.cloyingRiskLevel === 'Hoog' ? 'text-amber-300' : ''}>
                    Cloying: {zoneEval.cloyingRiskLevel}
                  </span>
                </div>
              </div>

              {/* 2. Longevity Curve */}
              <div className="optical-well rounded-xl p-3 space-y-2">
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className="text-[#9FB2C9]">Longevity Curve ({timeHours.toFixed(1)}u)</span>
                  <span className="text-white font-semibold tabular-nums">
                    ~{skinCompat.expectedTotalHours}h op huid
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2 text-[11px] font-mono">
                  <div>
                    <div className="flex justify-between text-[#BAE6FD] mb-1">
                      <span>Top-Lift</span>
                      <span className="tabular-nums">{synergy.topIntensityPct}%</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-white/8 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#38BDF8]"
                        style={{ width: `${synergy.topIntensityPct}%` }}
                      />
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between text-[#F4D97C] mb-1">
                      <span>Base Anchor</span>
                      <span className="tabular-nums">{synergy.baseIntensityPct}%</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-white/8 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#D4AF37]"
                        style={{ width: `${synergy.baseIntensityPct}%` }}
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* 3. Contrast Tension Score & Contrast Rule Guard */}
              <div className="optical-well rounded-xl p-3 space-y-1.5">
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className="text-[#9FB2C9]">Contrast Tension Score</span>
                  <span
                    className={`font-semibold tabular-nums ${
                      synergy.contrastVerdict === 'Zoet-op-Zoet Risico'
                        ? 'text-amber-300'
                        : 'text-emerald-300'
                    }`}
                  >
                    {synergy.contrastBalancePct}% · {synergy.contrastVerdict}
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-white/8 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      synergy.contrastVerdict === 'Zoet-op-Zoet Risico'
                        ? 'bg-amber-400'
                        : 'bg-gradient-to-r from-[#D4AF37] to-[#34D399]'
                    }`}
                    style={{ width: `${synergy.contrastBalancePct}%` }}
                  />
                </div>
              </div>

              {/* 4. Concentration Weight */}
              <div className="optical-well rounded-xl p-3 flex items-center justify-between text-xs font-mono">
                <span className="text-[#9FB2C9]">Concentration Weight</span>
                <span className="text-white tabular-nums">
                  {activeBase.fragrance.concentration} ({activeBase.fragrance.concWeight}/4) +{' '}
                  {activeTop.fragrance.concentration} ({activeTop.fragrance.concWeight}/4)
                </span>
              </div>

              {/* 5. Skin-Chemistry Compatibility */}
              <button
                type="button"
                onClick={() => setActiveEngineeringTab('skin')}
                className="w-full text-left optical-well rounded-xl p-3 border border-white/10 hover:border-[#D4AF37]/40 transition cursor-pointer"
              >
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className="text-[#9FB2C9] flex items-center gap-1.5">
                    <Activity className="w-3.5 h-3.5 text-[#D4AF37]" />
                    <span>Skin-Chemistry Compat</span>
                  </span>
                  <span className="text-[#F4D97C] font-semibold tabular-nums">
                    {skinCompat.compatibilityPct}% ({skinCompat.boostDeltaPct >= 0 ? '+' : ''}
                    {skinCompat.boostDeltaPct}%)
                  </span>
                </div>
                <p className="text-[11px] text-[#9FB2C9]/85 mt-1 leading-snug line-clamp-2">
                  {skinCompat.insight}
                </p>
              </button>

              {/* Cloying / Contrast Rule Alert */}
              {synergy.cloyingRiskAlert && (
                <div className="rounded-xl p-3 bg-amber-950/35 border border-amber-400/35 text-[11px] text-amber-100 leading-relaxed flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
                  <span>{synergy.cloyingRiskAlert}</span>
                </div>
              )}
            </div>

            {/* Milestones footer */}
            <div className="pt-2 border-t border-white/10 flex items-center gap-1 overflow-x-auto">
              {TEMPORAL_MILESTONES.map((m) => {
                const active = Math.abs(timeHours - m.hours) < 0.75;
                return (
                  <button
                    key={m.hours}
                    type="button"
                    onClick={() => setTimeHours(m.hours)}
                    className={`px-2 py-1 rounded-md text-[10px] font-mono whitespace-nowrap shrink-0 transition cursor-pointer ${
                      active
                        ? 'bg-white text-[#080C16] font-semibold'
                        : 'bg-white/[0.04] text-[#cfd8e3]/75 hover:text-white'
                    }`}
                  >
                    {m.label}
                  </button>
                );
              })}
            </div>
          </aside>
        </section>

        {/* 3. Catalog Layer Selector (Core/Owned · Mykonos · Afnan · Wishlist · All) */}
        <section className="optical-instrument rounded-3xl p-5 sm:p-7">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 mb-6 border-b border-white/10">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { key: 'core_owned', label: 'Core & Eigen Bench' },
                  { key: 'mykonos', label: 'Mykonos Extraits (10)' },
                  { key: 'afnan', label: 'Afnan Archive' },
                  { key: 'wishlist', label: 'Wishlist & Designer' },
                  { key: 'all', label: 'Volledige Catalogus' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setCatalogGroup(tab.key)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-mono transition cursor-pointer whitespace-nowrap shrink-0 ${
                    catalogGroup === tab.key
                      ? 'bg-white text-[#080C16] font-semibold'
                      : 'optical-well text-[#cfd8e3]/75 hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#cfd8e3]/55 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={catalogSearch}
                onChange={(e) => setCatalogSearch(e.target.value)}
                placeholder="Filter op parfum, huis, noot of DNA..."
                aria-label="Zoek fles om te layeren"
                className="pl-8 pr-3 py-1.5 rounded-lg bg-[#080C16] border border-white/15 text-xs text-white placeholder:text-[#cfd8e3]/45 focus:outline-none focus:border-[#BAE6FD] w-full sm:w-64"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-start">
            {/* Base-Heavy Anchors */}
            <div className="xl:col-span-6">
              <div className="flex items-baseline justify-between mb-4 pb-2.5 border-b border-white/10">
                <div>
                  <span className="text-[10px] font-mono uppercase tracking-[0.22em] text-[#f4d97c]">
                    Laag 01 · Base-Heavy Anchors
                  </span>
                  <h3 className="text-base font-medium uppercase tracking-wider text-white">
                    Warmte, Hars, Leer &amp; Projectie
                  </h3>
                </div>
                <span className="text-[11px] font-mono text-[#cfd8e3]/60">
                  {baseOptions.length} zichtbaar
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-[340px] overflow-y-auto pr-1">
                {baseOptions.map(({ profile, fragrance }) => {
                  const selected = fragrance.id === activeBase.fragrance.id;
                  const noteColor = fragrance.tint || '#D4AF37';
                  return (
                    <button
                      key={fragrance.id}
                      type="button"
                      onMouseEnter={() => setHoveredRole('base')}
                      onMouseLeave={() => setHoveredRole(null)}
                      onClick={() => handleSelectBase(fragrance.id)}
                      className={`group rounded-xl px-3.5 py-3 text-left flex flex-col justify-between transition border cursor-pointer ${
                        selected
                          ? 'bg-[#D4AF37]/12 border-[#D4AF37]/60'
                          : 'optical-well border-white/8 hover:border-white/25'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-1.5">
                          <span
                            className="w-2 h-2 rounded-full shrink-0"
                            style={{ backgroundColor: noteColor }}
                          />
                          <span className="text-[10px] font-mono uppercase text-[#cfd8e3]/70">
                            {fragrance.concentration}
                          </span>
                        </div>
                        <div className="text-[10px] font-mono uppercase tracking-wider text-[#f4d97c]/85 truncate">
                          {fragrance.house}
                        </div>
                        <div className="text-sm font-semibold text-white mt-0.5 leading-snug line-clamp-1">
                          {fragrance.name}
                        </div>
                        {fragrance.inspiredBy && (
                          <div className="text-[10px] font-mono text-[#BAE6FD]/80 truncate mt-0.5">
                            → {fragrance.inspiredBy}
                          </div>
                        )}
                        <p className="text-[11px] text-[#cfd8e3]/65 mt-1 line-clamp-1">
                          {fragrance.notes.slice(0, 3).join(' · ')}
                        </p>
                      </div>

                      <div className="mt-2.5 pt-2 border-t border-white/8 flex items-center justify-between text-[10px] font-mono">
                        <span className={selected ? 'text-[#f4d97c] font-semibold' : 'text-[#cfd8e3]/55'}>
                          {selected ? 'Actieve Base' : `Base · ${profile.defaultSprays}×`}
                        </span>
                        {fragrance.owned && (
                          <span className="text-emerald-300">Eigen</span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Top-Lifts */}
            <div className="xl:col-span-6 xl:border-l xl:border-white/10 xl:pl-7">
              <div className="flex items-baseline justify-between mb-4 pb-2.5 border-b border-white/10">
                <div>
                  <span className="text-[10px] font-mono uppercase tracking-[0.22em] text-[#bae6fd]">
                    Laag 02 · Top-Lifts
                  </span>
                  <h3 className="text-base font-medium uppercase tracking-wider text-white">
                    Citrus, Gember, Thee, Groen &amp; Contrast
                  </h3>
                </div>
                <span className="text-[11px] font-mono text-[#cfd8e3]/60">
                  {topOptions.length} zichtbaar
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-[340px] overflow-y-auto pr-1">
                {topOptions.map(({ profile, fragrance }) => {
                  const selected = fragrance.id === activeTop.fragrance.id;
                  const noteColor = fragrance.tint || '#38BDF8';
                  return (
                    <button
                      key={fragrance.id}
                      type="button"
                      onMouseEnter={() => setHoveredRole('top')}
                      onMouseLeave={() => setHoveredRole(null)}
                      onClick={() => handleSelectTop(fragrance.id)}
                      className={`group rounded-xl px-3.5 py-3 text-left flex flex-col justify-between transition border cursor-pointer ${
                        selected
                          ? 'bg-[#38BDF8]/12 border-[#38BDF8]/60'
                          : 'optical-well border-white/8 hover:border-white/25'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-1.5">
                          <span
                            className="w-2 h-2 rounded-full shrink-0"
                            style={{ backgroundColor: noteColor }}
                          />
                          <span className="text-[10px] font-mono uppercase text-[#cfd8e3]/70">
                            {fragrance.concentration}
                          </span>
                        </div>
                        <div className="text-[10px] font-mono uppercase tracking-wider text-[#bae6fd]/85 truncate">
                          {fragrance.house}
                        </div>
                        <div className="text-sm font-semibold text-white mt-0.5 leading-snug line-clamp-1">
                          {fragrance.name}
                        </div>
                        {fragrance.inspiredBy && (
                          <div className="text-[10px] font-mono text-[#f4d97c]/80 truncate mt-0.5">
                            → {fragrance.inspiredBy}
                          </div>
                        )}
                        <p className="text-[11px] text-[#cfd8e3]/65 mt-1 line-clamp-1">
                          {fragrance.notes.slice(0, 3).join(' · ')}
                        </p>
                      </div>

                      <div className="mt-2.5 pt-2 border-t border-white/8 flex items-center justify-between text-[10px] font-mono">
                        <span className={selected ? 'text-[#bae6fd] font-semibold' : 'text-[#cfd8e3]/55'}>
                          {selected ? 'Actieve Lift' : `Lift · ${profile.defaultSprays}×`}
                        </span>
                        {fragrance.owned && (
                          <span className="text-emerald-300">Eigen</span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* 4. 3-Column Tactical Spray Placement | Olfactory Blend | Weather */}
        <section className="optical-instrument rounded-3xl p-5 sm:p-7">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-7 lg:gap-0">
            <div className="lg:pr-7 relative lg:after:content-[''] lg:after:absolute lg:after:right-0 lg:after:top-[6%] lg:after:h-[88%] lg:after:w-px lg:after:bg-[linear-gradient(to_bottom,transparent,rgba(255,255,255,0.14)_15%,rgba(255,255,255,0.14)_85%,transparent)]">
              <div className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-[0.22em] text-[#f4d97c] mb-3">
                <Droplets className="w-3.5 h-3.5" />
                <span>Spray Plaatsing · {baseSprays}:{topSprays}</span>
              </div>

              <div className="space-y-3">
                <div className="optical-well rounded-xl p-3.5">
                  <div className="text-[11px] font-mono uppercase tracking-wider text-[#f4d97c]">
                    Laag 1 · Base Anchor ({baseSprays} sprays)
                  </div>
                  <p className="text-xs text-[#cfd8e3]/85 mt-1 leading-relaxed">
                    {synergy.placementBase}
                  </p>
                </div>

                <div className="optical-well rounded-xl p-3.5">
                  <div className="text-[11px] font-mono uppercase tracking-wider text-[#bae6fd]">
                    Laag 2 · Top-Lift ({topSprays} sprays)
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

            <div className="lg:px-7 relative lg:after:content-[''] lg:after:absolute lg:after:right-0 lg:after:top-[6%] lg:after:h-[88%] lg:after:w-px lg:after:bg-[linear-gradient(to_bottom,transparent,rgba(255,255,255,0.14)_15%,rgba(255,255,255,0.14)_85%,transparent)]">
              <div className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-[0.22em] text-[#bae6fd] mb-3">
                <Wind className="w-3.5 h-3.5" />
                <span>Olfactorisch Contrast &amp; Nootverloop</span>
              </div>

              <p className="text-xs text-[#cfd8e3]/90 leading-relaxed mb-3.5">
                {synergy.contrastInsight}
              </p>

              <div className="space-y-2 text-xs">
                <div className="optical-well rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-2">
                  <span className="text-[10px] font-mono uppercase text-[#bae6fd]/80 shrink-0">
                    0–2u Opening
                  </span>
                  <div className="flex flex-wrap justify-end gap-2">
                    {synergy.openingNotes.map((note, idx) => {
                      const meta = getNoteMeta(note, idx);
                      return (
                        <span key={note} className="inline-flex items-center gap-1 text-[11px] text-white">
                          <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: meta.color }} />
                          <span className="capitalize">{note}</span>
                        </span>
                      );
                    })}
                  </div>
                </div>

                <div className="optical-well rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-2">
                  <span className="text-[10px] font-mono uppercase text-white/75 shrink-0">
                    2–6u Hartbrug
                  </span>
                  <div className="flex flex-wrap justify-end gap-2">
                    {synergy.bridgeNotes.map((note, idx) => {
                      const meta = getNoteMeta(note, idx + 2);
                      return (
                        <span key={`${note}-${idx}`} className="inline-flex items-center gap-1 text-[11px] text-white">
                          <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: meta.color }} />
                          <span className="capitalize">{note}</span>
                        </span>
                      );
                    })}
                  </div>
                </div>

                <div className="optical-well rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-2">
                  <span className="text-[10px] font-mono uppercase text-[#f4d97c]/85 shrink-0">
                    6–12u+ Basis
                  </span>
                  <div className="flex flex-wrap justify-end gap-2">
                    {synergy.drydownNotes.map((note, idx) => {
                      const meta = getNoteMeta(note, idx + 4);
                      return (
                        <span key={note} className="inline-flex items-center gap-1 text-[11px] text-white">
                          <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: meta.color }} />
                          <span className="capitalize">{note}</span>
                        </span>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:pl-7 flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-[0.22em] text-white/80 mb-3">
                  <ThermometerSnowflake className="w-3.5 h-3.5 text-[#bae6fd]" />
                  <span>Gelegenheid &amp; Klimaat</span>
                </div>
                <div className="space-y-2">
                  {synergy.occasions.map((occ) => (
                    <div
                      key={occ.name}
                      className={`optical-well rounded-xl px-3.5 py-2 flex items-center justify-between gap-3 border ${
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

              <div className="optical-well rounded-xl p-3 space-y-1">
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

        {/* 5. Calm Tabbed Olfactory Engineering Modules */}
        <section className="optical-instrument rounded-3xl p-5 sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-5 mb-6 border-b border-white/10">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { key: 'bodymap', label: 'Anatomical Spray Map' },
                  { key: 'maceration', label: 'Maceration & Batch Tracker' },
                  { key: 'skin', label: 'Skin-Chemistry Matrix' },
                  { key: 'radar', label: 'Niche DNA Radar' },
                  { key: 'wardrobe', label: 'Scent-to-Fit' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setActiveEngineeringTab(tab.key)}
                  className={`px-3.5 py-2 rounded-lg text-xs font-mono transition cursor-pointer whitespace-nowrap shrink-0 ${
                    activeEngineeringTab === tab.key
                      ? 'bg-white text-[#080C16] font-semibold'
                      : 'optical-well text-[#cfd8e3]/75 hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <span className="text-[11px] font-mono text-[#9FB2C9]/70">
              Actief paar: {activeBase.fragrance.name} + {activeTop.fragrance.name}
            </span>
          </div>

          {activeEngineeringTab === 'bodymap' && (
            <ThermalZoneBodyMap3D
              baseBottle={activeBase.fragrance}
              topBottle={activeTop.fragrance}
              environment={environment}
              ambientTempC={ambientTempC}
              onChangeAmbientTemp={setAmbientTempC}
              zoneAllocation={zoneAllocation}
              onChangeZoneAllocation={setZoneAllocation}
              onApplyRecommendedSprays={(recBase, recTop) => {
                setBaseSprays(recBase);
                setTopSprays(recTop);
              }}
            />
          )}

          {activeEngineeringTab === 'maceration' && (
            <MacerationVaultPanel
              baseBottle={activeBase.fragrance}
              topBottle={activeTop.fragrance}
              firstSprayDates={firstSprayDates}
              purchaseDates={purchaseDates}
              onSetFirstSprayDate={onSetFirstSprayDate}
              onSetPurchaseDate={onSetPurchaseDate}
            />
          )}

          {activeEngineeringTab === 'skin' && (
            <SkinChemistryMatrixPanel
              profile={skinProfile}
              baseBottle={activeBase.fragrance}
              topBottle={activeTop.fragrance}
              onUpdateProfile={handleSkinProfileUpdate}
            />
          )}

          {activeEngineeringTab === 'radar' && (
            <NicheBenchmarkRadar
              baseBottle={activeBase.fragrance}
              topBottle={activeTop.fragrance}
            />
          )}

          {activeEngineeringTab === 'wardrobe' && (
            <ScentToFitWardrobe
              baseBottle={activeBase.fragrance}
              topBottle={activeTop.fragrance}
              baseSprays={baseSprays}
              topSprays={topSprays}
              ambientTempC={ambientTempC}
              environment={environment}
            />
          )}
        </section>
      </div>
    </div>
  );
};
