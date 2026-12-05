import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import {
  RotateCcw,
  RefreshCw,
  Layers,
  ArrowUpFromLine,
  Store,
  Footprints,
  Eye,
  ChevronUp,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Compass,
  Sun,
  Volume2,
  VolumeX,
  Sparkles,
  Wind,
} from 'lucide-react';
import { AtelierSoundscapeEngine } from '../utils/atelierSoundscape';
import {
  CustomLabelStyle,
  Fragrance,
  LayeringTierResult,
  MoodboardBackdropKey,
} from '../types/fragrance';
import { getNoteMeta } from '../utils/layeringEngine';
import { buildPerfumeLines, resolveBottleVisualPalette } from '../utils/perfumeLines';
import { MOODBOARD_BACKDROPS } from '../utils/moodboardMapper';
import { resolveBottleSpec } from '../three/bottleArchetypes';
import { buildPerfumeBottleGroup, BuiltBottleResult } from '../three/bottleBuilder';
import {
  CarouselStageController,
  createCarouselStageController,
} from '../three/carouselStageBuilder';
import {
  CarouselBehindBottleAura,
  CarouselHudForeground,
} from './CarouselOrbitOverlay';
import { ScentAtmosphereOverlay } from './ScentAtmosphereOverlay';
import {
  BOUTIQUE_CAMERA_PRESETS,
  BoutiquePresetKey,
  BuiltBoutiqueResult,
  buildBoutiqueRoom,
} from '../three/boutiqueRoomBuilder';
import {
  getLightingPreset,
  LIGHTING_STUDIO_PRESETS,
  LightingPresetKey,
} from '../three/lightingStudio';
import {
  resolveCustomLabelPreset,
  VINTAGE_LABEL_PRESETS,
} from '../three/customLabelTextures';
import {
  createContactShadowTexture,
  createWalnutGrainTexture,
} from '../three/proceduralTextures';
import {
  CausticPedestalHandle,
  createMonumentalBackdropPlane,
  createObsidianCausticPedestal,
  MonumentalBackdropHandle,
} from '../three/causticPedestalStage';

const BOUTIQUE_REFERENCE_IMG = '/assets/aistudio/IMG_8779_03d29778.jpeg';

type StageMode = 'carousel' | 'inspector' | 'walkthrough';

interface BottleStage3DProps {
  bottle: Fragrance;
  activePairing: LayeringTierResult | null;
  allBottles: Fragrance[];
  onSelectBottle: (id: string) => void;
  onToggleOwned?: (id: string) => void;
  moodboardBackdropKey: MoodboardBackdropKey;
  showBackdropIn3D: boolean;
  onToggleMoodboardBackdrop?: () => void;
  onUpdateCustomLabelStyle?: (bottleId: string, style: CustomLabelStyle) => void;
}

const _pointer = new THREE.Vector2();
const _targetCamPos = new THREE.Vector3(0.45, 1.42, 3.65);
const _targetCtrl = new THREE.Vector3(0, 0.88, 0);
const _walkForward = new THREE.Vector3();
const _walkRight = new THREE.Vector3();
const _walkMove = new THREE.Vector3();
const _lookTarget = new THREE.Vector3();
const _boutiqueBgColor = new THREE.Color(0x160f0a);
const _targetLightColor = new THREE.Color();

const AISLE_MIN_X = -1.1;
const AISLE_MAX_X = 1.1;
const AISLE_MIN_Z = -3.35;
const AISLE_MAX_Z = 4.65;

function clampAislePosition(pos: THREE.Vector3): void {
  pos.x = THREE.MathUtils.clamp(pos.x, AISLE_MIN_X, AISLE_MAX_X);
  pos.z = THREE.MathUtils.clamp(pos.z, AISLE_MIN_Z, AISLE_MAX_Z);
  pos.y = 1.56;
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

export const BottleStage3D: React.FC<BottleStage3DProps> = ({
  bottle,
  activePairing,
  allBottles,
  onSelectBottle,
  onToggleOwned,
  moodboardBackdropKey,
  showBackdropIn3D,
  onToggleMoodboardBackdrop,
  onUpdateCustomLabelStyle,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [stageMode, setStageMode] = useState<StageMode>('carousel');
  const [autoRotate, setAutoRotate] = useState(true);
  const [showLayerGhost, setShowLayerGhost] = useState(true);
  const [capOpen, setCapOpen] = useState(false);
  const [hoveredNote, setHoveredNote] = useState<string | null>(null);
  const [selectedNote, setSelectedNote] = useState<string | null>(null);
  const [hoveredBoutiqueBottle, setHoveredBoutiqueBottle] = useState<Fragrance | null>(null);
  const [hoveredCarouselBottle, setHoveredCarouselBottle] = useState<Fragrance | null>(null);
  const [carouselSettled, setCarouselSettled] = useState(true);
  const [quickSegment, setQuickSegment] = useState('Alle');
  const [webglUnavailable, setWebglUnavailable] = useState(false);
  const [boutiqueImgFailed, setBoutiqueImgFailed] = useState(false);
  const [lightingStudioOpen, setLightingStudioOpen] = useState(false);
  const [lightingPresetKey, setLightingPresetKey] = useState<LightingPresetKey>('boutique');
  const [exposureBias, setExposureBias] = useState(0);
  const [keyAngleOffsetDeg, setKeyAngleOffsetDeg] = useState(0);
  const [soundscapeEnabled, setSoundscapeEnabled] = useState(false);
  const [soundscapeVolume, setSoundscapeVolume] = useState(0.45);
  const [scentAtmosphereEnabled, setScentAtmosphereEnabled] = useState(true);
  const [causticStudioEnabled, setCausticStudioEnabled] = useState(true);
  const [heroLevitationEnabled, setHeroLevitationEnabled] = useState(true);
  const soundscapeRef = useRef<AtelierSoundscapeEngine | null>(null);

  useEffect(() => {
    const engine = new AtelierSoundscapeEngine();
    soundscapeRef.current = engine;
    return () => {
      engine.dispose();
      soundscapeRef.current = null;
    };
  }, []);

  useEffect(() => {
    soundscapeRef.current?.setVolume(soundscapeVolume);
  }, [soundscapeVolume]);

  const handleToggleSoundscape = () => {
    const engine = soundscapeRef.current;
    if (!engine) return;
    if (soundscapeEnabled) {
      engine.stop();
      setSoundscapeEnabled(false);
    } else {
      const started = engine.start();
      if (started) {
        engine.setVolume(soundscapeVolume);
        setSoundscapeEnabled(true);
      }
    }
  };

  // Mutable refs for animation loop without tearing down WebGL context
  const stageModeRef = useRef<StageMode>(stageMode);
  stageModeRef.current = stageMode;
  const autoRotateRef = useRef(autoRotate);
  autoRotateRef.current = autoRotate;
  const capOpenRef = useRef(capOpen);
  capOpenRef.current = capOpen;
  const lightingPresetKeyRef = useRef<LightingPresetKey>(lightingPresetKey);
  lightingPresetKeyRef.current = lightingPresetKey;
  const exposureBiasRef = useRef(exposureBias);
  exposureBiasRef.current = exposureBias;
  const keyAngleOffsetRef = useRef(keyAngleOffsetDeg);
  keyAngleOffsetRef.current = keyAngleOffsetDeg;
  const hoveredNoteRef = useRef(hoveredNote);
  hoveredNoteRef.current = hoveredNote;
  const selectedNoteRef = useRef(selectedNote);
  selectedNoteRef.current = selectedNote;
  const hoveredBoutiqueIdRef = useRef<string | null>(null);
  const selectedBottleIdRef = useRef(bottle.id);
  selectedBottleIdRef.current = bottle.id;
  const activeBottleTintRef = useRef(bottle.tint);
  activeBottleTintRef.current = bottle.tint;
  const activePartnerTintRef = useRef(activePairing?.partner.tint || null);
  activePartnerTintRef.current = activePairing?.partner.tint || null;
  const causticStudioRef = useRef(causticStudioEnabled);
  causticStudioRef.current = causticStudioEnabled;
  const heroLevitationRef = useRef(heroLevitationEnabled);
  heroLevitationRef.current = heroLevitationEnabled;
  const showBackdropIn3DRef = useRef(showBackdropIn3D);
  showBackdropIn3DRef.current = showBackdropIn3D;
  const onSelectBottleRef = useRef(onSelectBottle);
  onSelectBottleRef.current = onSelectBottle;

  const sceneRef = useRef<THREE.Scene | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const isSoftwareGlRef = useRef(false);
  const resettingCamRef = useRef(false);

  const inspectorRootRef = useRef<THREE.Group | null>(null);
  const boutiqueRootRef = useRef<THREE.Group | null>(null);
  const carouselRootRef = useRef<THREE.Group | null>(null);
  const boutiqueBuiltRef = useRef<BuiltBoutiqueResult | null>(null);
  const carouselCtrlRef = useRef<CarouselStageController | null>(null);
  const causticPedestalRef = useRef<CausticPedestalHandle | null>(null);
  const monumentalBackdropRef = useRef<MonumentalBackdropHandle | null>(null);
  const vitrineGroupRef = useRef<THREE.Group | null>(null);

  const stageGroupRef = useRef<THREE.Group | null>(null);
  const primaryBuiltRef = useRef<BuiltBottleResult | null>(null);
  const partnerBuiltRef = useRef<BuiltBottleResult | null>(null);
  const noteGroupRef = useRef<THREE.Group | null>(null);
  const noteMeshesRef = useRef<THREE.Mesh[]>([]);
  const noteDisposablesRef = useRef<Array<{ dispose: () => void }>>([]);

  // Perfume line grouping & Carousel animation refs
  const perfumeLines = useMemo(() => buildPerfumeLines(allBottles), [allBottles]);
  const [activeLineKey, setActiveLineKey] = useState<string>(() => {
    const houseMatch = perfumeLines.find(
      (l) => l.key !== 'ALL' && l.key.toLowerCase() === bottle.house.trim().toLowerCase()
    );
    return houseMatch && houseMatch.bottles.length >= 2 ? houseMatch.key : 'ALL';
  });

  const activeLine = useMemo(() => {
    return (
      perfumeLines.find((l) => l.key === activeLineKey) ||
      perfumeLines[0] || {
        key: 'ALL',
        label: 'Alle Parfumlijnen',
        segment: 'Volledige Vitrine',
        bottles: allBottles.filter((b) => !b.isPartnerOnly),
        accentTint: '#BBCCD7',
        knownNotesCount: 0,
      }
    );
  }, [perfumeLines, activeLineKey, allBottles]);

  const activeLineBottles = activeLine.bottles;

  // Keep active line synchronized when bottle selection changes outside the carousel
  useEffect(() => {
    if (activeLineBottles.some((b) => b.id === bottle.id)) return;
    const houseGroup = perfumeLines.find(
      (l) => l.key !== 'ALL' && l.key.toLowerCase() === bottle.house.trim().toLowerCase()
    );
    if (houseGroup && houseGroup.bottles.length >= 2) {
      setActiveLineKey(houseGroup.key);
    } else {
      setActiveLineKey('ALL');
    }
  }, [bottle.id, bottle.house, activeLineBottles, perfumeLines]);

  const currentLineIndex = useMemo(() => {
    const idx = activeLineBottles.findIndex((b) => b.id === bottle.id);
    return idx >= 0 ? idx : 0;
  }, [activeLineBottles, bottle.id]);

  const carouselPosRef = useRef(currentLineIndex);
  const carouselStartPosRef = useRef(currentLineIndex);
  const carouselTargetIdxRef = useRef(currentLineIndex);
  const carouselGlideElapsedRef = useRef(1);
  const carouselGlideDurationRef = useRef(0.74);
  const carouselSpinDirRef = useRef(1);
  const carouselSettledRef = useRef(true);
  const hoveredCarouselIdRef = useRef<string | null>(null);
  const activeLineBottlesRef = useRef<Fragrance[]>(activeLineBottles);
  activeLineBottlesRef.current = activeLineBottles;

  const activeBottlePalette = useMemo(
    () => resolveBottleVisualPalette(bottle),
    [bottle]
  );
  const carouselRimTargetHexRef = useRef(activeBottlePalette.primaryGlow);
  carouselRimTargetHexRef.current = activeBottlePalette.primaryGlow;

  // Sync carousel controller & trigger smooth 360-spin glide when active bottle or line changes
  useEffect(() => {
    const ctrl = carouselCtrlRef.current;
    if (ctrl) {
      ctrl.syncLine(activeLineBottles, currentLineIndex);
    }
    const prevTarget = carouselTargetIdxRef.current;
    const dist = Math.abs(currentLineIndex - carouselPosRef.current);
    if (dist > 0.05 || prevTarget !== currentLineIndex) {
      carouselStartPosRef.current = carouselPosRef.current;
      carouselTargetIdxRef.current = currentLineIndex;
      carouselSpinDirRef.current =
        currentLineIndex >= carouselPosRef.current ? 1 : -1;
      const reducedMotion =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      carouselGlideDurationRef.current = reducedMotion ? 0.25 : 0.74;
      carouselGlideElapsedRef.current = 0;
      if (dist >= 0.2) {
        carouselSettledRef.current = false;
        setCarouselSettled(false);
      }
    }
  }, [activeLineKey, activeLineBottles, currentLineIndex]);

  const stepCarousel = (delta: number) => {
    if (activeLineBottles.length <= 1) return;
    const nextIdx =
      (currentLineIndex + delta + activeLineBottles.length) % activeLineBottles.length;
    const target = activeLineBottles[nextIdx];
    if (target) {
      onSelectBottle(target.id);
    }
  };
  const stepCarouselRef = useRef(stepCarousel);
  stepCarouselRef.current = stepCarousel;

  // Walkthrough navigation state refs (smoothly damped inside tick)
  const walkPosRef = useRef(new THREE.Vector3(0, 1.56, 4.15));
  const walkTargetPosRef = useRef(new THREE.Vector3(0, 1.56, 4.15));
  const walkYawRef = useRef(0);
  const walkTargetYawRef = useRef(0);
  const walkPitchRef = useRef(-0.04);
  const walkTargetPitchRef = useRef(-0.04);
  const activeKeysRef = useRef<Set<string>>(new Set());
  const padInputRef = useRef({ forward: 0, strafe: 0, turn: 0 });

  const bottleSpec = useMemo(() => resolveBottleSpec(bottle), [bottle]);
  const partnerSpec = useMemo(
    () => (activePairing ? resolveBottleSpec(activePairing.partner) : null),
    [activePairing]
  );

  const combinedNotes = useMemo(
    () =>
      activePairing
        ? Array.from(new Set([...bottle.notes, ...activePairing.partner.notes])).slice(0, 8)
        : bottle.notes.slice(0, 7),
    [bottle.notes, activePairing]
  );

  useEffect(() => {
    setSelectedNote(null);
    setHoveredNote(null);
  }, [bottle.id, activePairing?.tier]);

  // Apply mode switching to single shared WebGLRenderer/Scene/Camera
  useEffect(() => {
    const scene = sceneRef.current;
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    const inspectorRoot = inspectorRootRef.current;
    const boutiqueRoot = boutiqueRootRef.current;
    const carouselRoot = carouselRootRef.current;
    const renderer = rendererRef.current;
    if (
      !scene ||
      !camera ||
      !controls ||
      !inspectorRoot ||
      !boutiqueRoot ||
      !carouselRoot ||
      !renderer
    )
      return;

    if (stageMode === 'carousel') {
      carouselRoot.visible = true;
      inspectorRoot.visible = false;
      boutiqueRoot.visible = false;
      controls.enabled = false;
      resettingCamRef.current = false;
      scene.background = null;
      scene.fog = null;
      camera.fov = 34;
      camera.position.set(0, 0.08, 6.0);
      camera.lookAt(0, 0.05, 0);
      camera.updateProjectionMatrix();
      renderer.domElement.style.cursor = 'grab';
      carouselCtrlRef.current?.syncLine(activeLineBottlesRef.current, carouselTargetIdxRef.current);
      setHoveredBoutiqueBottle(null);
      hoveredBoutiqueIdRef.current = null;
    } else if (stageMode === 'walkthrough') {
      const activePreset = getLightingPreset(lightingPresetKeyRef.current);
      carouselRoot.visible = false;
      inspectorRoot.visible = false;
      boutiqueRoot.visible = true;
      controls.enabled = false;
      resettingCamRef.current = false;
      _boutiqueBgColor.setHex(activePreset.boutiqueBg);
      scene.background = _boutiqueBgColor;
      scene.fog = new THREE.FogExp2(activePreset.boutiqueBg, activePreset.fogDensity);
      camera.fov = 54;
      camera.updateProjectionMatrix();
      renderer.domElement.style.cursor = 'grab';
      setHoveredCarouselBottle(null);
      hoveredCarouselIdRef.current = null;
    } else {
      carouselRoot.visible = false;
      inspectorRoot.visible = true;
      boutiqueRoot.visible = false;
      scene.background = null;
      scene.fog = null;
      camera.fov = 36;
      camera.position.copy(_targetCamPos);
      camera.updateProjectionMatrix();
      controls.target.copy(_targetCtrl);
      controls.enabled = true;
      controls.update();
      setHoveredBoutiqueBottle(null);
      hoveredBoutiqueIdRef.current = null;
      setHoveredCarouselBottle(null);
      hoveredCarouselIdRef.current = null;
      boutiqueBuiltRef.current?.updateHoveredBottle(null);
    }
  }, [stageMode]);

  // Initialize Three.js WebGLRenderer, Scene, RoomEnvironment & Studio Lighting ONCE
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    isSoftwareGlRef.current = isSoftwareGl;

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
    renderer.setClearColor(0x000000, 0);

    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);
    renderer.setSize(width, height);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    const scene = new THREE.Scene();
    sceneRef.current = scene;

    // Mandatory Studio Reflection Map via RoomEnvironment
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 45);
    camera.position.copy(_targetCamPos);
    cameraRef.current = camera;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.copy(_targetCtrl);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.minDistance = 2.1;
    controls.maxDistance = 6.2;
    controls.minPolarAngle = 0.25;
    controls.maxPolarAngle = Math.PI * 0.52;
    controls.autoRotate = autoRotateRef.current && !isSoftwareGl;
    controls.autoRotateSpeed = 1.35;
    controls.update();
    controlsRef.current = controls;

    const onControlStart = () => {
      resettingCamRef.current = false;
    };
    controls.addEventListener('start', onControlStart);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglUnavailable(true);
    };
    const onContextRestored = () => {
      setWebglUnavailable(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    // Root groups for Carousel, Inspector, and Walkable Boutique
    const carouselRoot = new THREE.Group();
    carouselRoot.visible = stageModeRef.current === 'carousel';
    scene.add(carouselRoot);
    carouselRootRef.current = carouselRoot;

    const carouselHemi = new THREE.HemisphereLight(0xfff1dc, 0x261d17, 1.05);
    carouselRoot.add(carouselHemi);

    const carouselKeyLight = new THREE.DirectionalLight(0xfff2e0, 2.25);
    carouselKeyLight.position.set(2.4, 4.4, 4.2);
    carouselRoot.add(carouselKeyLight);

    const carouselFillLight = new THREE.DirectionalLight(0xd7e2ea, 0.95);
    carouselFillLight.position.set(-3.2, 2.2, 3.0);
    carouselRoot.add(carouselFillLight);

    const carouselRimLight = new THREE.DirectionalLight(0xbbccd7, 1.85);
    carouselRimLight.position.set(0, 1.8, -3.6);
    carouselRoot.add(carouselRimLight);

    const carouselCtrl = createCarouselStageController({
      isSoftwareGl,
      maxAnisotropy: renderer.capabilities.getMaxAnisotropy(),
    });
    carouselRoot.add(carouselCtrl.rootGroup);
    carouselCtrlRef.current = carouselCtrl;
    carouselCtrl.syncLine(activeLineBottlesRef.current, carouselTargetIdxRef.current);

    if (stageModeRef.current === 'carousel') {
      camera.fov = 34;
      camera.position.set(0, 0.08, 6.0);
      camera.lookAt(0, 0.05, 0);
      camera.updateProjectionMatrix();
      controls.enabled = false;
    }

    const inspectorRoot = new THREE.Group();
    inspectorRoot.visible = stageModeRef.current === 'inspector';
    scene.add(inspectorRoot);
    inspectorRootRef.current = inspectorRoot;

    const boutiqueRoot = new THREE.Group();
    boutiqueRoot.visible = stageModeRef.current === 'walkthrough';
    scene.add(boutiqueRoot);
    boutiqueRootRef.current = boutiqueRoot;

    const boutiqueHemi = new THREE.HemisphereLight(0xfff1dc, 0x3b2618, 1.05);
    boutiqueRoot.add(boutiqueHemi);

    // Boutique Track-Spot Lighting Rig for Inspector
    const hemi = new THREE.HemisphereLight(0xfff1dc, 0x3a2416, 0.85);
    inspectorRoot.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xffeed6, 2.35);
    keyLight.position.set(2.8, 4.8, 3.2);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 0.5;
      keyLight.shadow.camera.far = 14;
      keyLight.shadow.camera.left = -2.4;
      keyLight.shadow.camera.right = 2.4;
      keyLight.shadow.camera.top = 2.8;
      keyLight.shadow.camera.bottom = -1.2;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    inspectorRoot.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xeadfce, 0.85);
    fillLight.position.set(-3.2, 2.5, 2.2);
    inspectorRoot.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0xf6c370, 1.25);
    rimLight.position.set(0.2, 2.8, -3.5);
    inspectorRoot.add(rimLight);

    let softbox1: THREE.RectAreaLight | null = null;
    let softbox2: THREE.RectAreaLight | null = null;
    if (!isSoftwareGl) {
      RectAreaLightUniformsLib.init();
      softbox1 = new THREE.RectAreaLight(0xfff2db, 3.4, 1.4, 2.8);
      softbox1.position.set(2.4, 1.9, 1.8);
      softbox1.lookAt(0, 0.9, 0);
      inspectorRoot.add(softbox1);

      softbox2 = new THREE.RectAreaLight(0xffdfad, 2.2, 1.2, 2.6);
      softbox2.position.set(-2.4, 1.6, 1.6);
      softbox2.lookAt(0, 0.9, 0);
      inspectorRoot.add(softbox2);
    }

    // Grounded Boutique Glass-Topped Walnut Vitrine Plinth + Recessed Warm LED Strip
    const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();
    const vitrineGroup = new THREE.Group();
    vitrineGroup.visible = false;
    inspectorRoot.add(vitrineGroup);
    vitrineGroupRef.current = vitrineGroup;

    const walnutTex = createWalnutGrainTexture(maxAnisotropy);

    const plinthGeo = new THREE.CylinderGeometry(1.52, 1.62, 0.085, 64);
    const plinthMat = new THREE.MeshPhysicalMaterial({
      map: walnutTex,
      color: 0xffffff,
      metalness: 0.08,
      roughness: 0.42,
      clearcoat: 0.35,
      clearcoatRoughness: 0.28,
    });
    const plinth = new THREE.Mesh(plinthGeo, plinthMat);
    plinth.position.y = -0.082;
    plinth.receiveShadow = !isSoftwareGl;
    vitrineGroup.add(plinth);

    const ledStripGeo = new THREE.TorusGeometry(1.535, 0.013, 12, 64);
    ledStripGeo.rotateX(Math.PI / 2);
    const ledStripMat = new THREE.MeshStandardMaterial({
      color: 0xffe4b8,
      emissive: 0xffdfa8,
      emissiveIntensity: 1.55,
      roughness: 0.2,
      metalness: 0.1,
    });
    const ledStrip = new THREE.Mesh(ledStripGeo, ledStripMat);
    ledStrip.position.y = -0.034;
    vitrineGroup.add(ledStrip);

    const glassTopGeo = new THREE.CylinderGeometry(1.56, 1.57, 0.036, 64);
    const glassTopMat = new THREE.MeshPhysicalMaterial({
      color: 0xfff8ee,
      metalness: 0,
      roughness: 0.08,
      transmission: isSoftwareGl ? 0 : 0.72,
      thickness: 0.4,
      ior: 1.52,
      transparent: true,
      opacity: isSoftwareGl ? 0.38 : 0.92,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      depthWrite: false,
    });
    const glassTop = new THREE.Mesh(glassTopGeo, glassTopMat);
    glassTop.position.y = -0.018;
    glassTop.receiveShadow = !isSoftwareGl;
    vitrineGroup.add(glassTop);

    const plinthRimGeo = new THREE.TorusGeometry(1.565, 0.009, 10, 64);
    plinthRimGeo.rotateX(Math.PI / 2);
    const plinthRimMat = new THREE.MeshStandardMaterial({
      color: 0xd4a359,
      metalness: 0.88,
      roughness: 0.22,
      transparent: true,
      opacity: 0.75,
    });
    const plinthRim = new THREE.Mesh(plinthRimGeo, plinthRimMat);
    plinthRim.position.y = 0.001;
    vitrineGroup.add(plinthRim);

    const shadowTex = createContactShadowTexture();
    const shadowPlaneGeo = new THREE.PlaneGeometry(2.6, 2.6);
    shadowPlaneGeo.rotateX(-Math.PI / 2);
    const shadowPlaneMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      opacity: 0.56,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const shadowPlane = new THREE.Mesh(shadowPlaneGeo, shadowPlaneMat);
    shadowPlane.position.y = 0.002;
    vitrineGroup.add(shadowPlane);

    // Unified Obsidian Caustic Pedestal & Monumental SCENTLAB Depth Backdrop
    const causticPedestal = createObsidianCausticPedestal({
      radius: 1.06,
      height: 0.16,
      initialColor: activeBottleTintRef.current,
      isSoftwareGl,
      maxAnisotropy,
    });
    causticPedestal.group.position.set(0, -0.02, 0);
    inspectorRoot.add(causticPedestal.group);
    causticPedestalRef.current = causticPedestal;

    const monumentalBackdrop = createMonumentalBackdropPlane({
      text: 'SCENTLAB',
      width: 6.1,
      height: 1.58,
      textColor: '#d0dae4',
      opacity: 0.9,
      maxAnisotropy,
    });
    monumentalBackdrop.mesh.position.set(0, 0.96, -1.78);
    inspectorRoot.add(monumentalBackdrop.mesh);
    monumentalBackdropRef.current = monumentalBackdrop;

    const stageGroup = new THREE.Group();
    inspectorRoot.add(stageGroup);
    stageGroupRef.current = stageGroup;

    const noteGroup = new THREE.Group();
    inspectorRoot.add(noteGroup);
    noteGroupRef.current = noteGroup;

    // Resize observer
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

    // Raycaster & Drag-Look Interaction
    const raycaster = new THREE.Raycaster();
    let lastRaycast = 0;
    let isDraggingLook = false;
    let dragTravelPx = 0;
    let lastClientX = 0;
    let lastClientY = 0;
    let lastTapTime = 0;
    let lastTapBottleId: string | null = null;

    const updatePointer = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      _pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    };

    let carouselDragStartX = 0;
    let isCarouselSwiping = false;

    const onPointerDown = (e: PointerEvent) => {
      if (stageModeRef.current === 'carousel') {
        isCarouselSwiping = true;
        carouselDragStartX = e.clientX;
        return;
      }

      if (stageModeRef.current === 'walkthrough') {
        isDraggingLook = true;
        dragTravelPx = 0;
        lastClientX = e.clientX;
        lastClientY = e.clientY;
        renderer.domElement.style.cursor = 'grabbing';
        try {
          renderer.domElement.setPointerCapture(e.pointerId);
        } catch {
          // Ignore pointer capture restriction
        }
        return;
      }

      if (noteMeshesRef.current.length === 0) return;
      updatePointer(e);
      raycaster.setFromCamera(_pointer, camera);
      const hits = raycaster.intersectObjects(noteMeshesRef.current, false);
      if (hits.length > 0) {
        const note = hits[0].object.userData.note as string;
        setSelectedNote((prev) => (prev === note ? null : note));
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (stageModeRef.current === 'carousel') {
        const now = performance.now();
        if (now - lastRaycast < 45) return;
        lastRaycast = now;
        const ctrl = carouselCtrlRef.current;
        if (!ctrl || ctrl.hitMeshes.length === 0) return;

        updatePointer(e);
        raycaster.setFromCamera(_pointer, camera);
        const hits = raycaster.intersectObjects(ctrl.hitMeshes, false);
        const hitId =
          hits.length > 0 ? (hits[0].object.userData.bottleId as string | undefined) : undefined;
        const hitBottle = hitId
          ? activeLineBottlesRef.current.find((b) => b.id === hitId) || null
          : null;
        const nextId = hitBottle ? hitBottle.id : null;
        if (nextId !== hoveredCarouselIdRef.current) {
          hoveredCarouselIdRef.current = nextId;
          setHoveredCarouselBottle(hitBottle);
          renderer.domElement.style.cursor =
            hitBottle && hitBottle.id !== selectedBottleIdRef.current ? 'pointer' : 'grab';
        }
        return;
      }

      if (stageModeRef.current === 'walkthrough') {
        if (isDraggingLook) {
          const dx = e.clientX - lastClientX;
          const dy = e.clientY - lastClientY;
          lastClientX = e.clientX;
          lastClientY = e.clientY;
          dragTravelPx += Math.hypot(dx, dy);

          walkTargetYawRef.current -= dx * 0.0042;
          walkTargetPitchRef.current = THREE.MathUtils.clamp(
            walkTargetPitchRef.current - dy * 0.0032,
            -0.68,
            0.52
          );
          return;
        }

        const now = performance.now();
        if (now - lastRaycast < 45) return;
        lastRaycast = now;
        const built = boutiqueBuiltRef.current;
        if (!built || built.hitMeshes.length === 0) return;

        updatePointer(e);
        raycaster.setFromCamera(_pointer, camera);
        const hits = raycaster.intersectObjects(built.hitMeshes, false);
        const hitBottle = hits.length > 0 ? (hits[0].object.userData.bottle as Fragrance) : null;
        const nextId = hitBottle ? hitBottle.id : null;
        if (nextId !== hoveredBoutiqueIdRef.current) {
          hoveredBoutiqueIdRef.current = nextId;
          setHoveredBoutiqueBottle(hitBottle);
          built.updateHoveredBottle(nextId);
          renderer.domElement.style.cursor = hitBottle ? 'pointer' : 'grab';
        }
        return;
      }

      const now = performance.now();
      if (now - lastRaycast < 45) return;
      lastRaycast = now;
      if (noteMeshesRef.current.length === 0) return;

      updatePointer(e);
      raycaster.setFromCamera(_pointer, camera);
      const hits = raycaster.intersectObjects(noteMeshesRef.current, false);
      const hitNote = hits.length > 0 ? (hits[0].object.userData.note as string) : null;
      if (hitNote !== hoveredNoteRef.current) {
        setHoveredNote(hitNote);
        renderer.domElement.style.cursor = hitNote ? 'pointer' : 'grab';
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      if (stageModeRef.current === 'carousel' && isCarouselSwiping) {
        isCarouselSwiping = false;
        const swipeDx = e.clientX - carouselDragStartX;
        if (Math.abs(swipeDx) > 48) {
          stepCarouselRef.current(swipeDx < 0 ? 1 : -1);
          return;
        }
        if (Math.abs(swipeDx) <= 8) {
          const ctrl = carouselCtrlRef.current;
          if (!ctrl || ctrl.hitMeshes.length === 0) return;
          updatePointer(e);
          raycaster.setFromCamera(_pointer, camera);
          const hits = raycaster.intersectObjects(ctrl.hitMeshes, false);
          if (hits.length > 0) {
            const hitId = hits[0].object.userData.bottleId as string | undefined;
            if (hitId && hitId !== selectedBottleIdRef.current) {
              onSelectBottleRef.current(hitId);
            }
          }
        }
        return;
      }

      if (stageModeRef.current !== 'walkthrough' || !isDraggingLook) return;
      isDraggingLook = false;
      try {
        if (renderer.domElement.hasPointerCapture(e.pointerId)) {
          renderer.domElement.releasePointerCapture(e.pointerId);
        }
      } catch {
        // Ignore release error
      }
      renderer.domElement.style.cursor = hoveredBoutiqueIdRef.current ? 'pointer' : 'grab';

      if (dragTravelPx <= 6) {
        const built = boutiqueBuiltRef.current;
        if (!built || built.hitMeshes.length === 0) return;
        updatePointer(e);
        raycaster.setFromCamera(_pointer, camera);
        const hits = raycaster.intersectObjects(built.hitMeshes, false);
        if (hits.length > 0) {
          const hitBottle = hits[0].object.userData.bottle as Fragrance | undefined;
          if (hitBottle) {
            onSelectBottleRef.current(hitBottle.id);
            built.updateSelectedBottle(hitBottle.id);

            const now = performance.now();
            if (lastTapBottleId === hitBottle.id && now - lastTapTime < 380) {
              setStageMode('inspector');
            }
            lastTapBottleId = hitBottle.id;
            lastTapTime = now;
          }
        }
      }
    };

    const onWheel = (e: WheelEvent) => {
      if (stageModeRef.current !== 'walkthrough') return;
      e.preventDefault();
      const step = THREE.MathUtils.clamp(-e.deltaY * 0.0028, -0.55, 0.55);
      const yaw = walkTargetYawRef.current;
      _walkForward.set(-Math.sin(yaw), 0, -Math.cos(yaw));
      walkTargetPosRef.current.addScaledVector(_walkForward, step);
      clampAislePosition(walkTargetPosRef.current);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const active = document.activeElement as HTMLElement | null;
      if (
        active &&
        (active.tagName === 'INPUT' ||
          active.tagName === 'TEXTAREA' ||
          active.tagName === 'SELECT' ||
          active.isContentEditable)
      ) {
        return;
      }
      const code = e.code;
      if (stageModeRef.current === 'carousel') {
        if (code === 'ArrowLeft') {
          e.preventDefault();
          stepCarouselRef.current(-1);
        } else if (code === 'ArrowRight') {
          e.preventDefault();
          stepCarouselRef.current(1);
        }
        return;
      }

      if (stageModeRef.current !== 'walkthrough') return;
      if (
        code === 'KeyW' ||
        code === 'KeyA' ||
        code === 'KeyS' ||
        code === 'KeyD' ||
        code === 'ArrowUp' ||
        code === 'ArrowDown' ||
        code === 'ArrowLeft' ||
        code === 'ArrowRight'
      ) {
        e.preventDefault();
        activeKeysRef.current.add(code);
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      activeKeysRef.current.delete(e.code);
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    // Render loop with software-WebGL afterDraw pacing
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

      // Smoothly damp Lighting Studio rig across both Inspector & Boutique modes
      const studioPreset = getLightingPreset(lightingPresetKeyRef.current);
      const lightAlpha = 1 - Math.exp(-7.5 * delta);
      const flickerMult = studioPreset.flicker
        ? 1 + Math.sin(elapsed * 5.3) * 0.055 + Math.sin(elapsed * 11.7) * 0.025
        : 1;

      renderer.toneMappingExposure = THREE.MathUtils.lerp(
        renderer.toneMappingExposure,
        THREE.MathUtils.clamp(studioPreset.exposure + exposureBiasRef.current, 0.6, 1.85),
        lightAlpha
      );
      scene.environmentIntensity = THREE.MathUtils.lerp(
        scene.environmentIntensity,
        studioPreset.envIntensity,
        lightAlpha
      );

      if (stageModeRef.current === 'walkthrough') {
        _targetLightColor.setHex(studioPreset.hemiSky);
        boutiqueHemi.color.lerp(_targetLightColor, lightAlpha);
        _targetLightColor.setHex(studioPreset.hemiGround);
        boutiqueHemi.groundColor.lerp(_targetLightColor, lightAlpha);
        boutiqueHemi.intensity = THREE.MathUtils.lerp(
          boutiqueHemi.intensity,
          Math.max(0.45, studioPreset.hemiIntensity * 1.15),
          lightAlpha
        );

        _targetLightColor.setHex(studioPreset.boutiqueBg);
        _boutiqueBgColor.lerp(_targetLightColor, lightAlpha);
        scene.background = _boutiqueBgColor;
        if (scene.fog instanceof THREE.FogExp2) {
          scene.fog.color.copy(_boutiqueBgColor);
          scene.fog.density = THREE.MathUtils.lerp(
            scene.fog.density,
            studioPreset.fogDensity,
            lightAlpha
          );
        }
        boutiqueBuiltRef.current?.applyLightingPreset(studioPreset, lightAlpha, flickerMult);
      } else {
        _targetLightColor.setHex(studioPreset.hemiSky);
        hemi.color.lerp(_targetLightColor, lightAlpha);
        _targetLightColor.setHex(studioPreset.hemiGround);
        hemi.groundColor.lerp(_targetLightColor, lightAlpha);
        hemi.intensity = THREE.MathUtils.lerp(
          hemi.intensity,
          studioPreset.hemiIntensity,
          lightAlpha
        );

        _targetLightColor.setHex(studioPreset.keyColor);
        keyLight.color.lerp(_targetLightColor, lightAlpha);
        keyLight.intensity = THREE.MathUtils.lerp(
          keyLight.intensity,
          studioPreset.keyIntensity * flickerMult,
          lightAlpha
        );
        const keyAngleRad =
          ((studioPreset.keyBaseAngleDeg + keyAngleOffsetRef.current) * Math.PI) / 180;
        const candleSway = studioPreset.flicker ? Math.sin(elapsed * 4.1) * 0.14 : 0;
        const targetKeyX = Math.sin(keyAngleRad) * studioPreset.keyRadius + candleSway;
        const targetKeyZ = Math.cos(keyAngleRad) * studioPreset.keyRadius;
        keyLight.position.x = THREE.MathUtils.lerp(keyLight.position.x, targetKeyX, lightAlpha);
        keyLight.position.y = THREE.MathUtils.lerp(
          keyLight.position.y,
          studioPreset.keyElevation,
          lightAlpha
        );
        keyLight.position.z = THREE.MathUtils.lerp(keyLight.position.z, targetKeyZ, lightAlpha);

        _targetLightColor.setHex(studioPreset.fillColor);
        fillLight.color.lerp(_targetLightColor, lightAlpha);
        fillLight.intensity = THREE.MathUtils.lerp(
          fillLight.intensity,
          studioPreset.fillIntensity,
          lightAlpha
        );

        _targetLightColor.setHex(studioPreset.rimColor);
        rimLight.color.lerp(_targetLightColor, lightAlpha);
        rimLight.intensity = THREE.MathUtils.lerp(
          rimLight.intensity,
          studioPreset.rimIntensity * (studioPreset.flicker ? flickerMult : 1),
          lightAlpha
        );

        if (softbox1) {
          _targetLightColor.setHex(studioPreset.softbox1Color);
          softbox1.color.lerp(_targetLightColor, lightAlpha);
          softbox1.intensity = THREE.MathUtils.lerp(
            softbox1.intensity,
            studioPreset.softbox1Intensity * flickerMult,
            lightAlpha
          );
        }
        if (softbox2) {
          _targetLightColor.setHex(studioPreset.softbox2Color);
          softbox2.color.lerp(_targetLightColor, lightAlpha);
          softbox2.intensity = THREE.MathUtils.lerp(
            softbox2.intensity,
            studioPreset.softbox2Intensity,
            lightAlpha
          );
        }

        _targetLightColor.setHex(studioPreset.ledColor);
        ledStripMat.emissive.lerp(_targetLightColor, lightAlpha);
        ledStripMat.emissiveIntensity = THREE.MathUtils.lerp(
          ledStripMat.emissiveIntensity,
          studioPreset.ledIntensity,
          lightAlpha
        );
      }

      if (stageModeRef.current === 'carousel') {
        // Tint rim light gently toward active scent coloring so bottle glass edges catch the aura
        _targetLightColor.set(carouselRimTargetHexRef.current);
        carouselRimLight.color.lerp(_targetLightColor, lightAlpha);
        carouselKeyLight.intensity = THREE.MathUtils.lerp(
          carouselKeyLight.intensity,
          studioPreset.keyIntensity * 0.92 * flickerMult,
          lightAlpha
        );

        const duration = Math.max(0.18, carouselGlideDurationRef.current);
        carouselGlideElapsedRef.current = Math.min(
          duration,
          carouselGlideElapsedRef.current + delta
        );
        const frac = THREE.MathUtils.clamp(
          carouselGlideElapsedRef.current / duration,
          0,
          1
        );
        const easedFrac = 1 - Math.pow(1 - frac, 4);
        const contPos = THREE.MathUtils.lerp(
          carouselStartPosRef.current,
          carouselTargetIdxRef.current,
          easedFrac
        );
        carouselPosRef.current = contPos;

        const shouldSettle = frac >= 0.84;
        if (shouldSettle !== carouselSettledRef.current) {
          carouselSettledRef.current = shouldSettle;
          setCarouselSettled(shouldSettle);
        }

        carouselCtrlRef.current?.updatePose(
          contPos,
          frac,
          carouselSpinDirRef.current,
          elapsed,
          hoveredCarouselIdRef.current,
          camera.aspect
        );
      } else if (stageModeRef.current === 'walkthrough') {
        const keys = activeKeysRef.current;
        const pad = padInputRef.current;
        const moveForward =
          (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) -
          (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0) +
          pad.forward;
        const strafe = (keys.has('KeyD') ? 1 : 0) - (keys.has('KeyA') ? 1 : 0) + pad.strafe;
        const keyTurn =
          (keys.has('ArrowLeft') ? 1 : 0) - (keys.has('ArrowRight') ? 1 : 0) + pad.turn;

        if (keyTurn !== 0) {
          walkTargetYawRef.current += keyTurn * 1.55 * delta;
        }

        if (moveForward !== 0 || strafe !== 0) {
          const yaw = walkTargetYawRef.current;
          _walkForward.set(-Math.sin(yaw), 0, -Math.cos(yaw));
          _walkRight.set(Math.cos(yaw), 0, -Math.sin(yaw));
          _walkMove
            .set(0, 0, 0)
            .addScaledVector(_walkForward, moveForward)
            .addScaledVector(_walkRight, strafe);
          if (_walkMove.lengthSq() > 1) _walkMove.normalize();
          walkTargetPosRef.current.addScaledVector(_walkMove, 2.45 * delta);
          clampAislePosition(walkTargetPosRef.current);
        }

        // Smoothly damp position and look angles
        walkPosRef.current.x = THREE.MathUtils.damp(
          walkPosRef.current.x,
          walkTargetPosRef.current.x,
          8.5,
          delta
        );
        walkPosRef.current.z = THREE.MathUtils.damp(
          walkPosRef.current.z,
          walkTargetPosRef.current.z,
          8.5,
          delta
        );
        walkPosRef.current.y = 1.56;
        walkYawRef.current = THREE.MathUtils.damp(
          walkYawRef.current,
          walkTargetYawRef.current,
          10,
          delta
        );
        walkPitchRef.current = THREE.MathUtils.damp(
          walkPitchRef.current,
          walkTargetPitchRef.current,
          10,
          delta
        );

        camera.position.copy(walkPosRef.current);
        const cp = Math.cos(walkPitchRef.current);
        _lookTarget.set(
          walkPosRef.current.x - Math.sin(walkYawRef.current) * cp * 3,
          walkPosRef.current.y + Math.sin(walkPitchRef.current) * 3,
          walkPosRef.current.z - Math.cos(walkYawRef.current) * cp * 3
        );
        camera.lookAt(_lookTarget);
        boutiqueBuiltRef.current?.tick(elapsed);
      } else {
        controls.autoRotate = autoRotateRef.current && !isSoftwareGl;

        const useCausticStage =
          causticStudioRef.current && !showBackdropIn3DRef.current;
        if (causticPedestalRef.current) {
          causticPedestalRef.current.group.visible = useCausticStage;
          if (useCausticStage) {
            const heroLev = heroLevitationRef.current;
            causticPedestalRef.current.update({
              elapsed,
              causticColorHex: activeBottleTintRef.current || '#d97706',
              intensity: heroLev ? 1.18 : 0.92,
              tiltOffsetX: heroLev ? 0.18 + Math.sin(elapsed * 0.9) * 0.03 : 0.0,
              tiltOffsetZ: heroLev ? 0.08 + Math.cos(elapsed * 0.7) * 0.02 : 0.0,
            });
          }
        }
        if (vitrineGroupRef.current) {
          vitrineGroupRef.current.visible = !useCausticStage;
        }
        if (monumentalBackdropRef.current) {
          monumentalBackdropRef.current.mesh.visible = useCausticStage;
        }

        // Smooth hero levitation & 14° signature studio tilt for Inspector bottles
        const targetStageY =
          useCausticStage && heroLevitationRef.current
            ? 0.26 + Math.sin(elapsed * 1.45) * 0.028
            : 0;
        stageGroup.position.y = THREE.MathUtils.damp(
          stageGroup.position.y,
          targetStageY,
          7,
          delta
        );

        const targetTiltZ =
          useCausticStage && heroLevitationRef.current
            ? partnerBuiltRef.current
              ? -0.14
              : -0.24
            : 0;
        const targetTiltX =
          useCausticStage && heroLevitationRef.current ? 0.055 : 0;
        if (primaryBuiltRef.current) {
          primaryBuiltRef.current.group.rotation.z = THREE.MathUtils.damp(
            primaryBuiltRef.current.group.rotation.z,
            targetTiltZ,
            7,
            delta
          );
          primaryBuiltRef.current.group.rotation.x = THREE.MathUtils.damp(
            primaryBuiltRef.current.group.rotation.x,
            targetTiltX,
            7,
            delta
          );
        }
        if (partnerBuiltRef.current) {
          partnerBuiltRef.current.group.rotation.z = THREE.MathUtils.damp(
            partnerBuiltRef.current.group.rotation.z,
            useCausticStage && heroLevitationRef.current ? 0.2 : 0,
            7,
            delta
          );
          partnerBuiltRef.current.group.rotation.x = THREE.MathUtils.damp(
            partnerBuiltRef.current.group.rotation.x,
            targetTiltX,
            7,
            delta
          );
        }

        if (resettingCamRef.current) {
          camera.position.x = THREE.MathUtils.damp(camera.position.x, _targetCamPos.x, 7, delta);
          camera.position.y = THREE.MathUtils.damp(camera.position.y, _targetCamPos.y, 7, delta);
          camera.position.z = THREE.MathUtils.damp(camera.position.z, _targetCamPos.z, 7, delta);
          controls.target.x = THREE.MathUtils.damp(controls.target.x, _targetCtrl.x, 7, delta);
          controls.target.y = THREE.MathUtils.damp(controls.target.y, _targetCtrl.y, 7, delta);
          controls.target.z = THREE.MathUtils.damp(controls.target.z, _targetCtrl.z, 7, delta);
          if (camera.position.distanceTo(_targetCamPos) < 0.015) {
            camera.position.copy(_targetCamPos);
            controls.target.copy(_targetCtrl);
            resettingCamRef.current = false;
          }
        }

        const liftOffset = capOpenRef.current ? 0.56 : 0;
        if (primaryBuiltRef.current) {
          const cg = primaryBuiltRef.current.capGroup;
          const restY = Number(cg.userData.restY || 1.45);
          cg.position.y = THREE.MathUtils.damp(cg.position.y, restY + liftOffset, 8, delta);
        }
        if (partnerBuiltRef.current) {
          const cg = partnerBuiltRef.current.capGroup;
          const restY = Number(cg.userData.restY || 1.45);
          cg.position.y = THREE.MathUtils.damp(cg.position.y, restY + liftOffset * 0.85, 8, delta);
        }

        const meshes = noteMeshesRef.current;
        const total = meshes.length;
        if (total > 0) {
          const orbitRadiusX = partnerBuiltRef.current ? 1.55 : 1.12;
          const orbitRadiusZ = partnerBuiltRef.current ? 1.05 : 0.92;
          meshes.forEach((m, idx) => {
            const angle = (idx / total) * Math.PI * 2 + elapsed * 0.34;
            m.position.x = Math.cos(angle) * orbitRadiusX;
            m.position.z = Math.sin(angle) * orbitRadiusZ;
            m.position.y = 0.85 + Math.sin(elapsed * 1.4 + idx * 1.15) * 0.32;

            const noteName = m.userData.note as string;
            const isAct = hoveredNoteRef.current === noteName || selectedNoteRef.current === noteName;
            const targetScale = isAct ? 1.45 : 1.0;
            const s = THREE.MathUtils.damp(m.scale.x, targetScale, 10, delta);
            m.scale.setScalar(s);
          });
        }

        controls.update();
      }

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
      controls.removeEventListener('start', onControlStart);
      controls.dispose();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('wheel', onWheel);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);

      if (carouselCtrlRef.current) {
        carouselCtrlRef.current.dispose();
        carouselCtrlRef.current = null;
      }
      if (primaryBuiltRef.current) {
        primaryBuiltRef.current.dispose();
        primaryBuiltRef.current = null;
      }
      if (partnerBuiltRef.current) {
        partnerBuiltRef.current.dispose();
        partnerBuiltRef.current = null;
      }
      if (boutiqueBuiltRef.current) {
        boutiqueBuiltRef.current.dispose();
        boutiqueBuiltRef.current = null;
      }
      noteDisposablesRef.current.forEach((d) => d.dispose());
      noteDisposablesRef.current = [];
      if (causticPedestalRef.current) {
        causticPedestalRef.current.dispose();
        causticPedestalRef.current = null;
      }
      if (monumentalBackdropRef.current) {
        monumentalBackdropRef.current.dispose();
        monumentalBackdropRef.current = null;
      }

      walnutTex.dispose();
      plinthGeo.dispose();
      plinthMat.dispose();
      ledStripGeo.dispose();
      ledStripMat.dispose();
      glassTopGeo.dispose();
      glassTopMat.dispose();
      plinthRimGeo.dispose();
      plinthRimMat.dispose();
      shadowTex.dispose();
      shadowPlaneGeo.dispose();
      shadowPlaneMat.dispose();
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  // Build / refresh clickable 3D Boutique Room when catalog changes
  useEffect(() => {
    const boutiqueRoot = boutiqueRootRef.current;
    const renderer = rendererRef.current;
    if (!boutiqueRoot || !renderer) return;

    if (boutiqueBuiltRef.current) {
      boutiqueRoot.remove(boutiqueBuiltRef.current.group);
      boutiqueBuiltRef.current.dispose();
      boutiqueBuiltRef.current = null;
    }

    const built = buildBoutiqueRoom(allBottles, {
      isSoftwareGl: isSoftwareGlRef.current,
      maxAnisotropy: renderer.capabilities.getMaxAnisotropy(),
    });
    built.updateSelectedBottle(selectedBottleIdRef.current);
    boutiqueRoot.add(built.group);
    boutiqueBuiltRef.current = built;
  }, [allBottles]);

  // Update boutique floor selection halo whenever selected bottle changes
  useEffect(() => {
    boutiqueBuiltRef.current?.updateSelectedBottle(bottle.id);
  }, [bottle.id]);

  // Rebuild Primary + Partner 3D bottle models whenever selection changes
  useEffect(() => {
    const stageGroup = stageGroupRef.current;
    const renderer = rendererRef.current;
    if (!stageGroup || !renderer) return;

    if (primaryBuiltRef.current) {
      stageGroup.remove(primaryBuiltRef.current.group);
      primaryBuiltRef.current.dispose();
      primaryBuiltRef.current = null;
    }
    if (partnerBuiltRef.current) {
      stageGroup.remove(partnerBuiltRef.current.group);
      partnerBuiltRef.current.dispose();
      partnerBuiltRef.current = null;
    }

    const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();
    const showDual = Boolean(activePairing && showLayerGhost);

    const primaryBuilt = buildPerfumeBottleGroup(bottle, {
      isSoftwareGl: isSoftwareGlRef.current,
      maxAnisotropy,
    });
    primaryBuilt.group.position.set(showDual ? -0.68 : 0, 0, showDual ? 0.08 : 0);
    primaryBuilt.group.rotation.y = showDual ? 0.22 : 0;
    stageGroup.add(primaryBuilt.group);
    primaryBuiltRef.current = primaryBuilt;

    if (showDual && activePairing) {
      const partnerBuilt = buildPerfumeBottleGroup(activePairing.partner, {
        isSoftwareGl: isSoftwareGlRef.current,
        maxAnisotropy,
      });
      partnerBuilt.group.position.set(0.72, 0, -0.14);
      partnerBuilt.group.rotation.y = -0.26;
      partnerBuilt.group.scale.setScalar(0.88);
      stageGroup.add(partnerBuilt.group);
      partnerBuiltRef.current = partnerBuilt;
    }
  }, [bottle, activePairing, showLayerGhost]);

  // Rebuild 3D orbiting note spheres when notes change
  useEffect(() => {
    const noteGroup = noteGroupRef.current;
    if (!noteGroup) return;

    while (noteGroup.children.length > 0) {
      noteGroup.remove(noteGroup.children[0]);
    }
    noteDisposablesRef.current.forEach((d) => d.dispose());
    noteDisposablesRef.current = [];
    noteMeshesRef.current = [];

    const sphereGeo = new THREE.SphereGeometry(0.068, 18, 14);
    noteDisposablesRef.current.push(sphereGeo);

    combinedNotes.forEach((noteName, idx) => {
      const meta = getNoteMeta(noteName, idx);
      const mat = new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(meta.color),
        emissive: new THREE.Color(meta.color),
        emissiveIntensity: 0.48,
        roughness: 0.18,
        metalness: 0.15,
        clearcoat: 0.9,
      });
      noteDisposablesRef.current.push(mat);

      const sphere = new THREE.Mesh(sphereGeo, mat);
      sphere.userData.note = noteName;
      noteGroup.add(sphere);
      noteMeshesRef.current.push(sphere);
    });
  }, [combinedNotes]);

  const applyPresetCamera = (key: BoutiquePresetKey) => {
    const preset = BOUTIQUE_CAMERA_PRESETS.find((p) => p.key === key);
    if (!preset) return;
    walkTargetPosRef.current.copy(preset.position);
    clampAislePosition(walkTargetPosRef.current);
    walkTargetYawRef.current = preset.yaw;
    walkTargetPitchRef.current = preset.pitch;
  };

  const walkToSelectedBottle = () => {
    const built = boutiqueBuiltRef.current;
    if (!built) return;
    const loc = built.bottleLocations.get(bottle.id);
    if (!loc) return;

    // Stand neatly inside the aisle facing the shelf or vitrine where the bottle rests
    const standPos = new THREE.Vector3(
      THREE.MathUtils.clamp(loc.x * 0.45, AISLE_MIN_X, AISLE_MAX_X),
      1.56,
      THREE.MathUtils.clamp(loc.z + 1.15, AISLE_MIN_Z, AISLE_MAX_Z)
    );
    if (Math.abs(loc.x) > 1.2) {
      standPos.x = loc.x < 0 ? -0.78 : 0.78;
      standPos.z = THREE.MathUtils.clamp(loc.z, AISLE_MIN_Z, AISLE_MAX_Z);
    }
    walkTargetPosRef.current.copy(standPos);

    const dx = loc.x - standPos.x;
    const dz = loc.z - standPos.z;
    const dy = loc.y + 0.14 - standPos.y;
    const horizDist = Math.max(0.25, Math.hypot(dx, dz));
    walkTargetYawRef.current = Math.atan2(-dx, -dz);
    walkTargetPitchRef.current = THREE.MathUtils.clamp(Math.atan2(dy, horizDist), -0.65, 0.45);
  };

  const setPadHold = (axis: 'forward' | 'strafe' | 'turn', val: number) => {
    padInputRef.current[axis] = val;
  };

  const activeNote = hoveredNote || selectedNote;
  const activeMeta = activeNote ? getNoteMeta(activeNote, 0) : null;

  const segments = ['Alle', 'Designer', 'Niche', 'Kleine Niche', 'Arabisch / Dupe'];
  const quickBottles = allBottles
    .filter((b) => !b.isPartnerOnly)
    .filter((b) => (quickSegment === 'Alle' ? true : b.segment.includes(quickSegment)));

  const boutiqueCount = useMemo(
    () => allBottles.filter((b) => !b.isPartnerOnly).length,
    [allBottles]
  );

  return (
    <section className="studio-panel rounded-3xl overflow-hidden flex flex-col">
      {/* Stage Controls Bar */}
      <div className="px-5 py-3 border-b border-[#D7E2EA]/15 flex flex-wrap items-center justify-between gap-2 bg-[#0C0C0C]/85">
        <div className="min-w-0">
          <div className="text-[11px] font-mono uppercase tracking-[0.18em] text-[#BBCCD7]/70 truncate">
            {stageMode === 'carousel'
              ? `01. 3D Parfumlijn Carrousel · ${activeLine.label} (${activeLineBottles.length})`
              : stageMode === 'walkthrough'
              ? `03. 3D Boetiek Rondleiding · ${boutiqueCount} Parfums`
              : `02. 3D Fles-Inspector · ${bottleSpec.modelLabel}`}
          </div>
          <div className="text-sm sm:text-base font-bold uppercase tracking-tight text-[#D7E2EA] truncate">
            {bottle.house} — {bottle.name}
            {activePairing ? (
              <span className="text-[#BBCCD7] font-normal normal-case">
                {' '}
                × {activePairing.partner.name} ({activePairing.tier})
              </span>
            ) : null}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
          {/* Primary Mode Switcher: Line Carousel vs Close-up Inspector vs Walkable 3D Boutique */}
          <div className="inline-flex rounded-full bg-[#0C0C0C] border border-[#D7E2EA]/20 p-0.5">
            <button
              type="button"
              onClick={() => setStageMode('carousel')}
              className={`px-3 py-1 rounded-full text-[11px] font-mono transition flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                stageMode === 'carousel'
                  ? 'bg-[#D7E2EA] text-[#0C0C0C] font-semibold'
                  : 'text-[#D7E2EA]/70 hover:text-[#D7E2EA]'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Lijn-Carrousel</span>
            </button>
            <button
              type="button"
              onClick={() => setStageMode('inspector')}
              className={`px-3 py-1 rounded-full text-[11px] font-mono transition flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                stageMode === 'inspector'
                  ? 'bg-[#D7E2EA] text-[#0C0C0C] font-semibold'
                  : 'text-[#D7E2EA]/70 hover:text-[#D7E2EA]'
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Fles-Inspector</span>
            </button>
            <button
              type="button"
              onClick={() => setStageMode('walkthrough')}
              className={`px-3 py-1 rounded-full text-[11px] font-mono transition flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                stageMode === 'walkthrough'
                  ? 'bg-[#D7E2EA] text-[#0C0C0C] font-semibold'
                  : 'text-[#D7E2EA]/70 hover:text-[#D7E2EA]'
              }`}
            >
              <Footprints className="w-3.5 h-3.5" />
              <span>Boetiek Rondlopen</span>
            </button>
          </div>

          {stageMode === 'carousel' ? null : stageMode === 'inspector' ? (
            <>
              <button
                type="button"
                onClick={() => setCapOpen((prev) => !prev)}
                className={`px-3 py-1 rounded-full text-[11px] font-mono border transition flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                  capOpen
                    ? 'bg-[#D7E2EA] border-[#D7E2EA] text-[#0C0C0C] font-semibold'
                    : 'bg-transparent border-[#D7E2EA]/25 text-[#D7E2EA]/80 hover:text-[#D7E2EA]'
                }`}
              >
                <ArrowUpFromLine className="w-3.5 h-3.5" />
                <span>{capOpen ? 'Dop: Open' : 'Dop: Dicht'}</span>
              </button>

              <button
                type="button"
                onClick={() => setAutoRotate((prev) => !prev)}
                className={`px-3 py-1 rounded-full text-[11px] font-mono border transition flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                  autoRotate
                    ? 'bg-[#D7E2EA]/18 border-[#D7E2EA]/45 text-[#D7E2EA]'
                    : 'bg-transparent border-[#D7E2EA]/25 text-[#D7E2EA]/70 hover:text-[#D7E2EA]'
                }`}
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>{autoRotate ? 'Auto-Draaien: AAN' : 'Auto-Draaien: UIT'}</span>
              </button>

              {activePairing && (
                <button
                  type="button"
                  onClick={() => setShowLayerGhost((prev) => !prev)}
                  className={`px-3 py-1 rounded-full text-[11px] font-mono border transition flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                    showLayerGhost
                      ? 'bg-[#D7E2EA]/18 border-[#D7E2EA]/50 text-[#D7E2EA]'
                      : 'bg-transparent border-[#D7E2EA]/25 text-[#D7E2EA]/70 hover:text-[#D7E2EA]'
                  }`}
                >
                  <Layers className="w-3.5 h-3.5" />
                  <span>{showLayerGhost ? 'Partnerfles: Aan' : 'Partnerfles: Uit'}</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setHeroLevitationEnabled((prev) => !prev)}
                className={`px-3 py-1 rounded-full text-[11px] font-mono border transition flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                  heroLevitationEnabled
                    ? 'bg-[#D7E2EA]/18 border-[#D7E2EA]/50 text-[#D7E2EA]'
                    : 'bg-transparent border-[#D7E2EA]/25 text-[#D7E2EA]/70 hover:text-[#D7E2EA]'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{heroLevitationEnabled ? 'Zweefstand: 14°' : 'Zweefstand: Plat'}</span>
              </button>

              {!showBackdropIn3D && (
                <button
                  type="button"
                  onClick={() => setCausticStudioEnabled((prev) => !prev)}
                  className={`px-3 py-1 rounded-full text-[11px] font-mono border transition flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                    causticStudioEnabled
                      ? 'bg-[#D7E2EA]/18 border-[#D7E2EA]/50 text-[#D7E2EA]'
                      : 'bg-transparent border-[#D7E2EA]/25 text-[#D7E2EA]/70 hover:text-[#D7E2EA]'
                  }`}
                >
                  <Store className="w-3.5 h-3.5" />
                  <span>{causticStudioEnabled ? 'Podium: Caustic' : 'Podium: Vitrine'}</span>
                </button>
              )}

              {onToggleMoodboardBackdrop && (
                <button
                  type="button"
                  onClick={onToggleMoodboardBackdrop}
                  className={`px-3 py-1 rounded-full text-[11px] font-mono border transition flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                    showBackdropIn3D
                      ? 'bg-[#D7E2EA]/18 border-[#D7E2EA]/45 text-[#D7E2EA]'
                      : 'bg-transparent border-[#D7E2EA]/25 text-[#D7E2EA]/80 hover:text-[#D7E2EA]'
                  }`}
                >
                  <Store className="w-3.5 h-3.5" />
                  <span>{showBackdropIn3D ? 'Decor: Moodboard' : 'Decor: Obsidiaan'}</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  resettingCamRef.current = true;
                }}
                className="px-3 py-1 rounded-full text-[11px] font-mono bg-transparent hover:bg-[#D7E2EA]/10 border border-[#D7E2EA]/25 text-[#D7E2EA]/80 transition flex items-center gap-1 whitespace-nowrap cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={walkToSelectedBottle}
                className="px-3 py-1 rounded-full text-[11px] font-mono bg-[#D7E2EA]/15 hover:bg-[#D7E2EA]/25 border border-[#D7E2EA]/40 text-[#D7E2EA] transition flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <Compass className="w-3.5 h-3.5" />
                <span>Loop naar fles</span>
              </button>
              <button
                type="button"
                onClick={() => applyPresetCamera('entrance')}
                className="px-3 py-1 rounded-full text-[11px] font-mono bg-transparent hover:bg-[#D7E2EA]/10 border border-[#D7E2EA]/25 text-[#D7E2EA]/80 transition flex items-center gap-1 whitespace-nowrap cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset Looppositie</span>
              </button>
            </>
          )}

          <button
            type="button"
            onClick={() => setLightingStudioOpen((prev) => !prev)}
            className={`px-3 py-1 rounded-full text-[11px] font-mono border transition flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              lightingStudioOpen
                ? 'bg-[#D7E2EA] border-[#D7E2EA] text-[#0C0C0C] font-semibold'
                : 'bg-transparent border-[#D7E2EA]/25 text-[#D7E2EA]/80 hover:text-[#D7E2EA]'
            }`}
          >
            <Sun className="w-3.5 h-3.5" />
            <span>Lighting Studio</span>
          </button>

          {stageMode !== 'walkthrough' && (
            <button
              type="button"
              onClick={() => setScentAtmosphereEnabled((prev) => !prev)}
              aria-pressed={scentAtmosphereEnabled}
              title="Schakel fysica-gestuurde parfumnevel achter de 3D-flacon"
              className={`px-3 py-1 rounded-full text-[11px] font-mono border transition flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                scentAtmosphereEnabled
                  ? 'bg-[#D7E2EA]/18 border-[#D7E2EA]/50 text-[#D7E2EA]'
                  : 'bg-transparent border-[#D7E2EA]/25 text-[#D7E2EA]/75 hover:text-[#D7E2EA]'
              }`}
            >
              <Wind className="w-3.5 h-3.5" />
              <span>{scentAtmosphereEnabled ? 'Scent Mist: Aan' : 'Scent Mist: Uit'}</span>
            </button>
          )}

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleToggleSoundscape}
              aria-pressed={soundscapeEnabled}
              title="Schakel subtiel atelier-achtergrondgeluid in of uit"
              className={`px-3 py-1 rounded-full text-[11px] font-mono border transition flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                soundscapeEnabled
                  ? 'studio-cta-pill'
                  : 'bg-transparent border-[#D7E2EA]/25 text-[#D7E2EA]/80 hover:text-[#D7E2EA]'
              }`}
            >
              {soundscapeEnabled ? (
                <Volume2 className="w-3.5 h-3.5" />
              ) : (
                <VolumeX className="w-3.5 h-3.5" />
              )}
              <span>{soundscapeEnabled ? 'Atelier Audio: Aan' : 'Atelier Audio'}</span>
            </button>

            {soundscapeEnabled && (
              <input
                type="range"
                min={0.1}
                max={1}
                step={0.05}
                value={soundscapeVolume}
                onChange={(e) => setSoundscapeVolume(Number(e.target.value))}
                aria-label="Volume atelier-achtergrondgeluid"
                className="w-16 accent-[#BBCCD7] cursor-pointer"
              />
            )}
          </div>
        </div>
      </div>

      {/* Collapsible Lighting Studio Control Panel (Zero Canvas Occlusion) */}
      {lightingStudioOpen && (
        <div className="px-5 py-3 border-b border-[#D7E2EA]/15 bg-[#101010] flex flex-col gap-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[10px] font-mono uppercase tracking-wider text-[#BBCCD7]/75 mr-1">
                Lighting Studio
              </span>
              {LIGHTING_STUDIO_PRESETS.map((preset) => {
                const active = lightingPresetKey === preset.key;
                return (
                  <button
                    key={preset.key}
                    type="button"
                    onClick={() => setLightingPresetKey(preset.key)}
                    className={`px-3 py-1 rounded-full text-[11px] font-mono border transition flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                      active
                        ? 'bg-[#D7E2EA] border-[#D7E2EA] text-[#0C0C0C] font-semibold'
                        : 'bg-[#0C0C0C] border-[#D7E2EA]/18 text-[#D7E2EA]/75 hover:border-[#D7E2EA]/45 hover:text-[#D7E2EA]'
                    }`}
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full border border-white/25 shrink-0"
                      style={{ backgroundColor: preset.swatch }}
                    />
                    <span>{preset.label}</span>
                    <span
                      className={`text-[9px] ${
                        active ? 'text-[#0C0C0C]/70' : 'text-[#BBCCD7]/65'
                      }`}
                    >
                      {preset.kelvin}
                    </span>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setLightingStudioOpen(false)}
              className="px-2.5 py-0.5 rounded-full text-[10px] font-mono text-[#BBCCD7]/65 hover:text-[#D7E2EA] transition cursor-pointer"
            >
              Verbergen
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 text-[11px]">
            <span className="text-[#BBCCD7]/75 truncate">
              {getLightingPreset(lightingPresetKey).description}
            </span>

            <div className="flex flex-wrap items-center gap-4 shrink-0">
              <label className="flex items-center gap-2 font-mono text-[10px] text-[#D7E2EA]/85">
                <span>Belichting</span>
                <input
                  type="range"
                  min={-0.35}
                  max={0.4}
                  step={0.05}
                  value={exposureBias}
                  onChange={(e) => setExposureBias(Number(e.target.value))}
                  aria-label="Belichting aanpassen"
                  className="w-20 accent-[#BBCCD7] cursor-pointer"
                />
                <span className="w-9 text-right text-[#D7E2EA] tabular-nums">
                  {(getLightingPreset(lightingPresetKey).exposure + exposureBias).toFixed(2)}
                </span>
              </label>

              {stageMode === 'inspector' && (
                <label className="flex items-center gap-2 font-mono text-[10px] text-[#D7E2EA]/85">
                  <span>Lichthoek</span>
                  <input
                    type="range"
                    min={-150}
                    max={150}
                    step={5}
                    value={keyAngleOffsetDeg}
                    onChange={(e) => setKeyAngleOffsetDeg(Number(e.target.value))}
                    aria-label="Sleutellicht hoek draaien"
                    className="w-20 accent-[#BBCCD7] cursor-pointer"
                  />
                  <span className="w-9 text-right text-[#D7E2EA] tabular-nums">
                    {keyAngleOffsetDeg > 0 ? `+${keyAngleOffsetDeg}°` : `${keyAngleOffsetDeg}°`}
                  </span>
                </label>
              )}

              {(exposureBias !== 0 || keyAngleOffsetDeg !== 0) && (
                <button
                  type="button"
                  onClick={() => {
                    setExposureBias(0);
                    setKeyAngleOffsetDeg(0);
                  }}
                  className="text-[10px] font-mono text-[#D7E2EA]/80 hover:text-white underline cursor-pointer"
                >
                  Reset licht
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Perfume Line Selector Strip (visible directly in Carousel mode) */}
      {stageMode === 'carousel' && (
        <div className="px-5 py-2.5 border-b border-[#D7E2EA]/15 bg-[#101010] flex items-center gap-2 overflow-x-auto">
          <span className="text-[10px] font-mono uppercase tracking-[0.18em] text-[#BBCCD7]/75 whitespace-nowrap shrink-0 mr-1">
            Parfumlijn
          </span>
          {perfumeLines.map((line) => {
            const isSelectedLine = line.key === activeLine.key;
            return (
              <button
                key={line.key}
                type="button"
                onClick={() => {
                  setActiveLineKey(line.key);
                  if (!line.bottles.some((b) => b.id === bottle.id) && line.bottles[0]) {
                    onSelectBottle(line.bottles[0].id);
                  }
                }}
                className={`px-3 py-1 rounded-full text-[11px] font-mono border transition flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
                  isSelectedLine
                    ? 'bg-[#D7E2EA] border-[#D7E2EA] text-[#0C0C0C] font-semibold'
                    : 'bg-[#0C0C0C] border-[#D7E2EA]/18 text-[#D7E2EA]/75 hover:border-[#D7E2EA]/45 hover:text-[#D7E2EA]'
                }`}
              >
                <span
                  className="w-2 h-2 rounded-full shrink-0 border border-white/25"
                  style={{ backgroundColor: line.accentTint }}
                />
                <span>{line.label}</span>
                <span
                  className={`text-[9px] tabular-nums ${
                    isSelectedLine ? 'text-[#0C0C0C]/70' : 'text-[#BBCCD7]/60'
                  }`}
                >
                  {line.bottles.length}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Interactive 3D WebGL Viewport */}
      <div
        className={`relative w-full transition-[height] duration-300 bg-[#0C0C0C] overflow-hidden ${
          stageMode === 'carousel'
            ? 'h-[470px] sm:h-[540px]'
            : stageMode === 'walkthrough'
            ? 'h-[430px] sm:h-[480px]'
            : 'h-[360px] sm:h-[400px]'
        }`}
      >
        {/* Carousel Behind-Bottle Chromatic Scent Coloring & Dotted Orbit Ring */}
        {stageMode === 'carousel' && (
          <CarouselBehindBottleAura
            bottle={bottle}
            activeNote={hoveredNote || selectedNote}
            isSettled={carouselSettled}
          />
        )}

        {stageMode === 'inspector' && (
          <>
            {showBackdropIn3D ? (
              <>
                <img
                  src={MOODBOARD_BACKDROPS[moodboardBackdropKey].imagePath}
                  alt=""
                  aria-hidden="true"
                  referrerPolicy="no-referrer"
                  className="pointer-events-none absolute inset-0 w-full h-full object-cover opacity-35"
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#0C0C0C]/70 via-[#0C0C0C]/45 to-[#0C0C0C]/92" />
              </>
            ) : !causticStudioEnabled ? (
              <>
                {!boutiqueImgFailed && (
                  <img
                    src={BOUTIQUE_REFERENCE_IMG}
                    alt=""
                    aria-hidden="true"
                    referrerPolicy="no-referrer"
                    onError={() => setBoutiqueImgFailed(true)}
                    className="pointer-events-none absolute inset-0 w-full h-full object-cover opacity-45 grayscale-[30%]"
                  />
                )}
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#0C0C0C]/60 via-[#0C0C0C]/35 to-[#0C0C0C]/92" />
              </>
            ) : (
              <div className="pointer-events-none absolute inset-0 bg-[#0a0a0c]" />
            )}

            <div
              className="pointer-events-none absolute inset-0"
              style={{
                background: `radial-gradient(circle at 50% 48%, ${bottle.tint}22 0%, rgba(187, 204, 215, 0.06) 42%, rgba(10, 10, 12, 0) 76%)`,
              }}
            />
          </>
        )}

        {/* Physics-driven Scent Atmosphere mist/vapor overlay strictly behind the 3D bottle */}
        {stageMode !== 'walkthrough' && (
          <ScentAtmosphereOverlay
            bottle={bottle}
            partnerBottle={
              stageMode === 'inspector' && activePairing && showLayerGhost
                ? activePairing.partner
                : null
            }
            enabled={scentAtmosphereEnabled}
            layout={
              stageMode === 'inspector' && activePairing && showLayerGhost
                ? 'dual'
                : 'single'
            }
            originY={stageMode === 'carousel' ? 0.5 : 0.58}
            intensity={stageMode === 'carousel' && !carouselSettled ? 0.65 : 1}
            burstKey={`${bottle.id}-${activePairing?.partner.id || 'solo'}-${stageMode}`}
            className="z-[2]"
          />
        )}

        {/* Dedicated isolated WebGL mount container */}
        <div
          ref={mountRef}
          className="hud-canvas relative z-10 w-full h-full"
          aria-label={
            stageMode === 'carousel'
              ? `Interactieve 3D Parfumlijn Carrousel voor ${activeLine.label} met ${bottle.name}`
              : stageMode === 'walkthrough'
              ? 'Interactieve 3D parfumboetiek waar u doorheen kunt lopen en flessen kunt selecteren'
              : `Interactief 3D flessenmodel voor ${bottle.house} ${bottle.name}`
          }
        />

        {webglUnavailable && (
          <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#0C0C0C]/92 p-6 text-center">
            <div className="text-xs font-mono text-[#D7E2EA]/80">
              WebGL 3D-context is niet beschikbaar in deze browseromgeving.
            </div>
          </div>
        )}

        {/* CAROUSEL FOREGROUND NOTES & CONTROLS */}
        {stageMode === 'carousel' && (
          <CarouselHudForeground
            bottle={bottle}
            activeLine={activeLine}
            currentIndex={currentLineIndex}
            totalInLine={activeLineBottles.length}
            isSettled={carouselSettled}
            hoveredNote={hoveredNote}
            selectedNote={selectedNote}
            hoveredSideBottle={hoveredCarouselBottle}
            onHoverNote={setHoveredNote}
            onToggleSelectNote={(n) => setSelectedNote((prev) => (prev === n ? null : n))}
            onPrev={() => stepCarousel(-1)}
            onNext={() => stepCarousel(1)}
            onInspect3D={() => setStageMode('inspector')}
            onToggleOwned={onToggleOwned}
          />
        )}

        {/* INSPECTOR HUD OVERLAYS */}
        {stageMode === 'inspector' && (
          <>
            <div className="pointer-events-none absolute z-20 top-3 left-3 max-w-[270px] bg-[#0C0C0C]/88 border border-[#D7E2EA]/25 rounded-2xl px-3 py-2">
              <div className="text-[9px] font-mono uppercase tracking-wider text-[#BBCCD7]/75">
                Zwevende Geurnoten · Top · Hart · Basis
              </div>
              <div className="mt-0.5 text-xs font-medium text-[#D7E2EA] truncate">
                {activeMeta
                  ? `${activeMeta.glyph} ${activeMeta.name} (${activeMeta.layer} · ${activeMeta.family})`
                  : combinedNotes.length > 0
                  ? 'Sleep 3D-fles · Scroll zoom · Tik op noot'
                  : 'Geen geurnoten in bronbestand'}
              </div>
            </div>

            <div className="pointer-events-none absolute z-20 top-3 right-3 text-right bg-[#0C0C0C]/88 border border-[#D7E2EA]/25 rounded-2xl px-3 py-2">
              <div className="text-[9px] font-mono uppercase tracking-wider text-[#BBCCD7]/75">
                Concentratie &amp; Vulling
              </div>
              <div className="text-xs font-mono font-bold text-[#D7E2EA] tabular-nums">
                {bottle.concentration} · {Math.round(bottle.liquidFill * 100)}%
              </div>
              {activePairing && showLayerGhost && partnerSpec && (
                <div className="text-[10px] font-mono text-[#BBCCD7]/85 mt-0.5">
                  + {partnerSpec.modelLabel}
                </div>
              )}
            </div>

            {combinedNotes.length > 0 && (
              <div className="absolute z-20 bottom-3 left-3 right-3 flex flex-wrap gap-1.5">
                {combinedNotes.map((n, idx) => {
                  const meta = getNoteMeta(n, idx);
                  const isPartnerNote = Boolean(activePairing && !bottle.notes.includes(n));
                  const isSelected = activeNote === n;
                  return (
                    <button
                      key={n}
                      type="button"
                      onMouseEnter={() => setHoveredNote(n)}
                      onMouseLeave={() => setHoveredNote(null)}
                      onClick={() => setSelectedNote(selectedNote === n ? null : n)}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-mono border transition flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                        isSelected
                          ? 'bg-[#D7E2EA] border-[#D7E2EA] text-[#0C0C0C] font-semibold'
                          : isPartnerNote
                          ? 'bg-[#0C0C0C]/92 border-purple-400/50 text-purple-200 hover:border-purple-300'
                          : 'bg-[#0C0C0C]/90 border-[#D7E2EA]/22 text-[#D7E2EA]/90 hover:border-[#D7E2EA]/50'
                      }`}
                    >
                      <span
                        className="w-1.5 h-1.5 rounded-full shrink-0"
                        style={{ backgroundColor: meta.color }}
                      />
                      <span>
                        {meta.name} · {meta.layer}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </>
        )}

        {/* WALKTHROUGH BOUTIQUE HUD OVERLAYS */}
        {stageMode === 'walkthrough' && (
          <>
            {/* Top-left Walkthrough Instruction + Hovered Bottle Indicator */}
            <div className="pointer-events-none absolute z-20 top-3 left-3 max-w-[310px] bg-[#0C0C0C]/90 border border-[#D7E2EA]/25 rounded-2xl px-3 py-2">
              <div className="text-[9px] font-mono uppercase tracking-wider text-[#BBCCD7]/75 truncate">
                {hoveredBoutiqueBottle
                  ? resolveBottleSpec(hoveredBoutiqueBottle).modelLabel
                  : 'Boetiek Navigatie'}
              </div>
              <div className="mt-0.5 text-xs font-medium text-[#D7E2EA] truncate">
                {hoveredBoutiqueBottle
                  ? `${hoveredBoutiqueBottle.house} — ${hoveredBoutiqueBottle.name} (${hoveredBoutiqueBottle.concentration})`
                  : 'Sleep om rond te kijken · WASD / Pijltjes · Klik op fles'}
              </div>
            </div>

            {/* Top-right Camera Viewpoint Presets */}
            <div className="absolute z-20 top-3 right-3 flex flex-wrap justify-end gap-1 max-w-[300px]">
              {BOUTIQUE_CAMERA_PRESETS.map((preset) => (
                <button
                  key={preset.key}
                  type="button"
                  onClick={() => applyPresetCamera(preset.key)}
                  className="px-2.5 py-1 rounded-full text-[10px] font-mono bg-[#0C0C0C]/90 hover:bg-[#D7E2EA] border border-[#D7E2EA]/25 hover:border-[#D7E2EA] text-[#D7E2EA] hover:text-[#0C0C0C] transition whitespace-nowrap cursor-pointer"
                >
                  {preset.label}
                </button>
              ))}
            </div>

            {/* Bottom-left Compact Holdable Walk Pad */}
            <div className="absolute z-20 bottom-3 left-3 bg-[#0C0C0C]/90 border border-[#D7E2EA]/25 rounded-2xl p-1.5 select-none">
              <div className="grid grid-cols-3 gap-1 w-[108px]">
                <div />
                <button
                  type="button"
                  aria-label="Loop vooruit"
                  onPointerDown={() => setPadHold('forward', 1)}
                  onPointerUp={() => setPadHold('forward', 0)}
                  onPointerLeave={() => setPadHold('forward', 0)}
                  onPointerCancel={() => setPadHold('forward', 0)}
                  className="h-8 rounded-xl bg-white/[0.06] hover:bg-[#D7E2EA] border border-[#D7E2EA]/20 flex items-center justify-center text-[#D7E2EA] hover:text-[#0C0C0C] cursor-pointer transition-colors"
                >
                  <ChevronUp className="w-4 h-4" />
                </button>
                <div />
                <button
                  type="button"
                  aria-label="Draai links"
                  onPointerDown={() => setPadHold('turn', 1)}
                  onPointerUp={() => setPadHold('turn', 0)}
                  onPointerLeave={() => setPadHold('turn', 0)}
                  onPointerCancel={() => setPadHold('turn', 0)}
                  className="h-8 rounded-xl bg-white/[0.06] hover:bg-[#D7E2EA] border border-[#D7E2EA]/20 flex items-center justify-center text-[#D7E2EA] hover:text-[#0C0C0C] cursor-pointer transition-colors"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  aria-label="Loop achteruit"
                  onPointerDown={() => setPadHold('forward', -1)}
                  onPointerUp={() => setPadHold('forward', 0)}
                  onPointerLeave={() => setPadHold('forward', 0)}
                  onPointerCancel={() => setPadHold('forward', 0)}
                  className="h-8 rounded-xl bg-white/[0.06] hover:bg-[#D7E2EA] border border-[#D7E2EA]/20 flex items-center justify-center text-[#D7E2EA] hover:text-[#0C0C0C] cursor-pointer transition-colors"
                >
                  <ChevronDown className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  aria-label="Draai rechts"
                  onPointerDown={() => setPadHold('turn', -1)}
                  onPointerUp={() => setPadHold('turn', 0)}
                  onPointerLeave={() => setPadHold('turn', 0)}
                  onPointerCancel={() => setPadHold('turn', 0)}
                  className="h-8 rounded-xl bg-white/[0.06] hover:bg-[#D7E2EA] border border-[#D7E2EA]/20 flex items-center justify-center text-[#D7E2EA] hover:text-[#0C0C0C] cursor-pointer transition-colors"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Bottom-right Active Selected Bottle Card + Direct 3D Inspect Button */}
            <div className="absolute z-20 bottom-3 right-3 max-w-[270px] bg-[#0C0C0C]/92 border border-[#D7E2EA]/30 rounded-2xl px-3.5 py-2.5 flex flex-col gap-1.5">
              <div className="text-[9px] font-mono uppercase tracking-wider text-[#BBCCD7]/75">
                Geselecteerd in Vitrine
              </div>
              <div className="text-xs font-semibold text-[#D7E2EA] truncate">
                {bottle.house} — {bottle.name}
              </div>
              <div className="text-[10px] font-mono text-[#BBCCD7]/75 truncate">
                {bottle.concentration} · {bottle.segment}
              </div>
              <button
                type="button"
                onClick={() => setStageMode('inspector')}
                className="studio-cta-pill mt-0.5 px-3 py-1.5 rounded-full font-semibold text-[11px] uppercase tracking-wider transition flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Inspecteer 3D-fles</span>
              </button>
            </div>
          </>
        )}
      </div>

      {/* Label & Typography Switcher for Custom User Bottles */}
      {bottle.provenance === 'custom' && onUpdateCustomLabelStyle && (
        <div className="px-4 py-2.5 border-t border-[#D7E2EA]/15 bg-[#101010] flex flex-wrap items-center justify-between gap-2">
          <div className="text-[10px] font-mono uppercase tracking-wider text-[#BBCCD7]/80">
            Etiket &amp; Gravure (Eigen Fles)
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => onUpdateCustomLabelStyle(bottle.id, 'laser_etched')}
              className={`px-3 py-1 rounded-full text-[11px] font-mono border transition flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                bottle.customLabelStyle === 'laser_etched'
                  ? 'bg-[#D7E2EA] border-[#D7E2EA] text-[#0C0C0C] font-semibold'
                  : 'bg-[#0C0C0C] border-[#D7E2EA]/20 text-[#D7E2EA]/80 hover:border-[#D7E2EA]/50'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Laser-Geëtst</span>
            </button>

            {VINTAGE_LABEL_PRESETS.map((preset) => {
              const activeKey =
                bottle.customLabelStyle === 'laser_etched'
                  ? 'laser_etched'
                  : resolveCustomLabelPreset(bottle).key;
              const isSelected = activeKey === preset.key;
              return (
                <button
                  key={preset.key}
                  type="button"
                  onClick={() => onUpdateCustomLabelStyle(bottle.id, preset.key)}
                  className={`px-3 py-1 rounded-full text-[11px] font-mono border transition flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                    isSelected
                      ? 'bg-[#D7E2EA] border-[#D7E2EA] text-[#0C0C0C] font-semibold'
                      : 'bg-[#0C0C0C] border-[#D7E2EA]/20 text-[#D7E2EA]/80 hover:border-[#D7E2EA]/50'
                  }`}
                >
                  <img
                    src={preset.imagePath}
                    alt=""
                    aria-hidden="true"
                    referrerPolicy="no-referrer"
                    className="w-4 h-4 rounded-full object-cover border border-white/25"
                  />
                  <span>{preset.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Quick Segment & Bottle Switcher */}
      <div className="p-4 border-t border-[#D7E2EA]/15 bg-[#0C0C0C]">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
          <span className="text-[11px] font-mono text-[#BBCCD7]/70">
            Snelselectie vitrine {stageMode === 'walkthrough' ? '(of klik in 3D boetiek)' : ''}
          </span>
          <div className="flex flex-wrap gap-1">
            {segments.map((seg) => (
              <button
                key={seg}
                type="button"
                onClick={() => setQuickSegment(seg)}
                className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium transition whitespace-nowrap cursor-pointer ${
                  quickSegment === seg
                    ? 'bg-[#D7E2EA] text-[#0C0C0C] font-semibold'
                    : 'bg-white/[0.04] text-[#D7E2EA]/65 hover:text-[#D7E2EA]'
                }`}
              >
                {seg}
              </button>
            ))}
          </div>
        </div>

        <div className="flex gap-2 overflow-x-auto pb-1">
          {quickBottles.map((b) => {
            const active = b.id === bottle.id;
            return (
              <button
                key={b.id}
                type="button"
                onClick={() => onSelectBottle(b.id)}
                className={`px-3.5 py-2 rounded-2xl text-left border transition shrink-0 cursor-pointer ${
                  active
                    ? 'bg-white border-white text-[#0C0C0C]'
                    : 'bg-[#141414] hover:bg-[#1b1b1b] border-[#D7E2EA]/16 text-[#D7E2EA]'
                }`}
              >
                <div
                  className={`text-[10px] font-mono truncate max-w-[140px] ${
                    active ? 'text-[#0C0C0C]/70' : 'text-[#BBCCD7]/70'
                  }`}
                >
                  {b.house} · {b.concentration}
                </div>
                <div className="text-xs font-semibold truncate max-w-[140px] mt-0.5">
                  {b.name}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
};
